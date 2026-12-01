import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";

const exec = promisify(execFile);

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
}

const BOARD = "coruja-interface";

async function roda(cmd: string, args: string[], timeout = 6000): Promise<string> {
  const { stdout } = await exec(cmd, args, { timeout, maxBuffer: 4 * 1024 * 1024 });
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
  const caminho = "/mnt/c/Users/fabri/SegundoCerebro";
  try {
    const pendentes = await roda("git", ["-C", caminho, "status", "--porcelain"]);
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

async function leTarefas(): Promise<Tarefa[]> {
  try {
    const saida = await roda("hermes", [
      "kanban",
      "--board",
      BOARD,
      "ls",
      "--json",
    ], 15000);
    const lista = JSON.parse(saida) as Array<{ id: string; title: string; status: string }>;
    return lista
      .slice(0, 12)
      .map((t) => ({ id: t.id, titulo: t.title, status: t.status }));
  } catch {
    return [];
  }
}

export async function lePainel(): Promise<Painel> {
  const [honcho, gbrain, cofre, tarefas] = await Promise.all([
    checaHoncho(),
    checaGbrain(),
    checaCofre(),
    leTarefas(),
  ]);
  const servicos = [honcho, gbrain, cofre];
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
  };
}

// Mantido para leitura humana no terminal durante o desenvolvimento.
export async function leArquivoTexto(p: string): Promise<string> {
  return readFile(p, "utf8");
}
