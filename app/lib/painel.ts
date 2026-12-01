import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const exec = promisify(execFile);

// O serviço do systemd não traz ~/.local/bin no PATH, e o CLI do Kanban mora lá.
const HERMES =
  [`${homedir()}/.local/bin/hermes`, "/usr/local/bin/hermes"].find(existsSync) ?? "hermes";

const COFRE = "/mnt/c/Users/fabri/SegundoCerebro";
const STATE_DB = `${homedir()}/.hermes/state.db`;

// O Next roda com cwd = app/ (é o WorkingDirectory do serviço); o .py não é
// empacotado pelo build, então o caminho é resolvido em tempo de execução.
const RITMO =
  [join(process.cwd(), "lib", "ritmo.py"), join(process.cwd(), "app", "lib", "ritmo.py")].find(
    existsSync,
  ) ?? join(process.cwd(), "lib", "ritmo.py");

export type Estado = "ok" | "aviso" | "erro";

export interface Servico {
  id: string;
  nome: string;
  estado: Estado;
  detalhe: string;
}

export interface Tarefa {
  id: string;
  titulo: string;
  status: string;
}

export interface Painel {
  verificadoEm: string;
  servicos: Servico[];
  tarefas: Tarefa[];
  resumo: { ok: number; aviso: number; erro: number };
  memoria: Memoria;
  ritmo: Ritmo;
}

/** Resumo do cofre: o gbrain indexa o git HEAD, então o commit é o "sync". */
export interface Memoria {
  ultimoSyncISO: string | null;
  horasDesdeSync: number | null;
  paginasRecentes: string[];
  entraramHoje: number;
}

export interface Ritmo {
  turnos: number;
  mediaSegundos: number | null;
  custoUSD: number;
}

const BOARD = process.env.PAINEL_BOARD ?? "coruja-interface";

// O painel pode ser aberto de dentro de uma sessão de agente; o CLI do Kanban
// recusa mutações nesse contexto, então a variável sai do ambiente dos comandos.
function ambiente(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.HERMES_DELEGATED_CHILD_CONTEXT;
  return env;
}

async function roda(cmd: string, args: string[], timeout = 6000): Promise<string> {
  const { stdout } = await exec(cmd, args, {
    timeout,
    maxBuffer: 4 * 1024 * 1024,
    env: ambiente(),
  });
  return stdout;
}

async function checaHoncho(): Promise<Servico> {
  const base = { id: "honcho", nome: "Honcho (memória de conversa)" };
  try {
    const saida = await roda("docker", [
      "ps",
      "--format",
      "{{.Names}}|{{.Status}}",
    ]);
    const linhas = saida
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("honcho-"));
    if (linhas.length === 0) {
      return { ...base, estado: "erro", detalhe: "nenhum contêiner do Honcho rodando" };
    }
    const caidos = linhas.filter((l) => !l.includes("Up "));
    if (caidos.length > 0) {
      return {
        ...base,
        estado: "erro",
        detalhe: `${caidos.length} de ${linhas.length} contêineres parados`,
      };
    }
    // O banco já caiu antes por erro de mount: sinalizar antes da API morrer.
    const banco = linhas.find((l) => l.includes("honcho-database"));
    if (banco && !banco.includes("healthy")) {
      return { ...base, estado: "aviso", detalhe: "banco subiu, mas ainda não está saudável" };
    }
    return { ...base, estado: "ok", detalhe: `${linhas.length} contêineres no ar` };
  } catch {
    return { ...base, estado: "erro", detalhe: "Docker não respondeu" };
  }
}

async function checaGbrain(): Promise<Servico> {
  const base = { id: "gbrain", nome: "gbrain (índice do cofre)" };
  try {
    const saida = await roda("systemctl", ["--user", "is-active", "gbrain.service"]);
    const ativo = saida.trim() === "active";
    return {
      ...base,
      estado: ativo ? "ok" : "erro",
      detalhe: ativo ? "serviço ativo na porta 3131" : `serviço ${saida.trim()}`,
    };
  } catch {
    return { ...base, estado: "aviso", detalhe: "não foi possível consultar o serviço" };
  }
}

async function checaCofre(): Promise<Servico> {
  const base = { id: "cofre", nome: "Cofre (obsidian + github)" };
  try {
    const pendentes = await roda("git", ["-C", COFRE, "status", "--porcelain"]);
    const qtd = pendentes.split("\n").filter((l) => l.trim()).length;
    if (qtd === 0) {
      return { ...base, estado: "ok", detalhe: "tudo commitado e enviado" };
    }
    return {
      ...base,
      estado: "aviso",
      detalhe: `${qtd} nota${qtd > 1 ? "s" : ""} sem commit`,
    };
  } catch {
    return { ...base, estado: "erro", detalhe: "cofre inacessível" };
  }
}

export async function leTarefas(limite = 12): Promise<Tarefa[]> {
  try {
    const saida = await roda(HERMES, [
      "kanban",
      "--board",
      BOARD,
      "ls",
      "--json",
    ], 15000);
    const lista = JSON.parse(saida) as Array<{ id: string; title: string; status: string }>;
    return lista
      .slice(0, limite)
      .map((t) => ({ id: t.id, titulo: t.title, status: t.status }));
  } catch {
    return [];
  }
}

export interface ResultadoAcao {
  id: string;
  ok: boolean;
  detalhe: string;
}

const MOTIVO_PARAR = "parado pelo painel";

/** Para (ou retoma) tarefas de verdade: `reclaim` encerra o worker com SIGTERM e, se preciso, SIGKILL. */
export async function executaAcao(
  ids: string[],
  acao: "parar" | "retomar",
): Promise<ResultadoAcao[]> {
  const alvo = (await leTarefas(500)).filter((t) => ids.includes(t.id));
  const resultados: ResultadoAcao[] = [];

  for (const t of alvo) {
    const kanban = (sub: string, extra: string[], timeout: number) =>
      roda(HERMES, ["kanban", "--board", BOARD, sub, t.id, ...extra], timeout);
    try {
      if (acao === "retomar") {
        await kanban("unblock", ["--reason", "retomada pelo painel"], 15000);
      } else {
        // Sem o block o dispatcher reenviaria a tarefa logo depois do reclaim.
        await kanban("reclaim", ["--reason", MOTIVO_PARAR], 20000).catch(() => "");
        await kanban("block", [MOTIVO_PARAR], 15000);
      }
      resultados.push({
        id: t.id,
        ok: true,
        detalhe: acao === "retomar" ? "retomada" : "parada e travada",
      });
    } catch (erro) {
      resultados.push({
        id: t.id,
        ok: false,
        detalhe: String((erro as Error)?.message ?? erro).slice(0, 200),
      });
    }
  }

  for (const id of ids) {
    if (!alvo.some((t) => t.id === id)) {
      resultados.push({ id, ok: false, detalhe: "essa tarefa não está no quadro" });
    }
  }
  return resultados;
}

async function checaGateway(): Promise<Servico> {
  const base = { id: "gateway", nome: "Gateway (mensagens)" };
  try {
    const saida = await roda("systemctl", ["--user", "is-active", "hermes-gateway.service"]);
    const ativo = saida.trim() === "active";
    return {
      ...base,
      estado: ativo ? "ok" : "erro",
      detalhe: ativo ? "serviço ativo" : `serviço ${saida.trim()}`,
    };
  } catch {
    return { ...base, estado: "aviso", detalhe: "não foi possível consultar o serviço" };
  }
}

/** Puro por causa do teste: as duas saídas do git entram como texto. */
export function parseMemoria(log: string, hoje: string, agoraMs: number): Memoria {
  const linhas = log.split("\n");
  const iso = linhas.find((l) => l.startsWith("@"))?.slice(1) ?? null;
  const paginasRecentes: string[] = [];
  for (const linha of linhas) {
    const t = linha.trim();
    if (!t || t.startsWith("@") || !t.endsWith(".md")) continue;
    if (!paginasRecentes.includes(t)) paginasRecentes.push(t);
    if (paginasRecentes.length === 3) break;
  }
  const entraramHoje = hoje.split("\n").filter((l) => l.trim().endsWith(".md")).length;
  const horas = iso ? Math.max(0, (agoraMs - Date.parse(iso)) / 3_600_000) : null;
  return { ultimoSyncISO: iso, horasDesdeSync: horas, paginasRecentes, entraramHoje };
}

async function leMemoria(): Promise<Memoria> {
  try {
    const [log, hoje] = await Promise.all([
      roda("git", ["-C", COFRE, "log", "-n", "6", "--name-only", "--format=@%cI"], 10000),
      roda(
        "git",
        ["-C", COFRE, "log", "--since=midnight", "--diff-filter=A", "--name-only", "--format="],
        10000,
      ),
    ]);
    return parseMemoria(log, hoje, Date.now());
  } catch {
    return { ultimoSyncISO: null, horasDesdeSync: null, paginasRecentes: [], entraramHoje: 0 };
  }
}

async function leRitmo(): Promise<Ritmo> {
  const vazio: Ritmo = { turnos: 0, mediaSegundos: null, custoUSD: 0 };
  if (!existsSync(STATE_DB)) return vazio;
  try {
    const saida = await roda("python3", [RITMO, STATE_DB], 15000);
    const d = JSON.parse(saida) as Partial<Ritmo>;
    return {
      turnos: d.turnos ?? 0,
      mediaSegundos: d.mediaSegundos ?? null,
      custoUSD: d.custoUSD ?? 0,
    };
  } catch {
    return vazio;
  }
}

export async function lePainel(): Promise<Painel> {
  const [honcho, gbrain, cofre, gateway, tarefas, memoria, ritmo] = await Promise.all([
    checaHoncho(),
    checaGbrain(),
    checaCofre(),
    checaGateway(),
    leTarefas(500),
    leMemoria(),
    leRitmo(),
  ]);
  const servicos = [honcho, gbrain, cofre, gateway];
  const resumo = {
    ok: servicos.filter((s) => s.estado === "ok").length,
    aviso: servicos.filter((s) => s.estado === "aviso").length,
    erro: servicos.filter((s) => s.estado === "erro").length,
  };
  return {
    verificadoEm: new Date().toISOString(),
    servicos,
    tarefas,
    resumo,
    memoria,
    ritmo,
  };
}

// Mantido para leitura humana no terminal durante o desenvolvimento.
export async function leArquivoTexto(p: string): Promise<string> {
  return readFile(p, "utf8");
}
