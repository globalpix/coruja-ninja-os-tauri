/**
 * Cliente do painel do Coruja (Mission Control, porta 3901).
 * Sem imports de React Native: dá para rodar no node com `npm test`.
 */

export type Servico = {
  id: string;
  nome: string;
  estado: string;
  detalhe?: string;
};

export type Tarefa = { id: string; titulo: string; status: string };

export type Painel = {
  verificadoEm?: string;
  servicos?: Servico[];
  tarefas?: Tarefa[];
  resumo?: { ok?: number; aviso?: number; erro?: number };
  memoria?: { horasDesdeSync?: number; entraramHoje?: number };
  ritmo?: { turnos?: number; custoUSD?: number };
};

export type LinkClassificado = {
  tipo: string;
  host: string;
  url: string;
  oQueVaiAcontecer: string;
};

/** Endereço da tailnet: o painel escuta no WSL e o `tailscale serve` publica aqui. */
export const BASE_PADRAO =
  typeof window !== "undefined" && window.location
    ? window.location.origin
    : "https://alien-gpx.amarok-sargas.ts.net";

/** Aceita "192.168.0.10:3901", "http://x", com ou sem barra no fim. */
export function enderecoValido(bruto: string): boolean {
  const b = (bruto ?? "").trim();
  if (!b || /\s/.test(b)) return false;
  try {
    new URL(/^https?:\/\//i.test(b) ? b : `http://${b}`);
    return true;
  } catch {
    return false;
  }
}

export function normalizaBase(bruto: string): string {
  if (!enderecoValido(bruto)) return BASE_PADRAO;
  const base = bruto.trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(base) ? base : `http://${base}`;
}

async function pede<T>(
  base: string,
  caminho: string,
  init: RequestInit = {},
  ms = 20000,
): Promise<T> {
  const url = `${normalizaBase(base)}${caminho}`;
  let resp: Response;
  try {
    resp = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(ms),
    });
  } catch {
    throw new Error(
      "Não consegui falar com o painel. Confira o endereço e se o painel está no ar.",
    );
  }
  const dados: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(dados?.erro || `O painel respondeu ${resp.status}.`);
  }
  return dados as T;
}

export const lePainel = (base: string) => pede<Painel>(base, "/api/painel");

export const mandaLink = (base: string, link: string) =>
  pede<LinkClassificado>(base, "/api/link", {
    method: "POST",
    body: JSON.stringify({ link }),
  });

/** Um turno do agente leva ~29 s medidos: o teto aqui acompanha o da rota. */
export const pergunta = (base: string, texto: string) =>
  pede<{ resposta: string; ms: number }>(
    base,
    "/api/major",
    { method: "POST", body: JSON.stringify({ pergunta: texto }) },
    290000,
  );

/**
 * Manda um áudio gravado e recebe o texto. No celular vai `{ uri }` (o arquivo
 * do gravador); nos testes vai um Blob, e o caminho é o mesmo.
 * O whisper no CPU leva ~35 s, então o teto aqui é maior que o das outras rotas.
 */
export async function mandaVoz(
  base: string,
  audio: { uri: string } | Blob,
  nome = "fala.m4a",
  ms = 120000,
): Promise<string> {
  const corpo = new FormData();
  if (audio instanceof Blob) {
    corpo.append("audio", audio, nome);
  } else {
    // React Native aceita {uri,name,type} no FormData; o DOM não conhece esse formato.
    corpo.append("audio", { uri: audio.uri, name: nome, type: "audio/m4a" } as unknown as Blob);
  }

  let resp: Response;
  try {
    // Sem Content-Type manual: o fetch põe o boundary do multipart.
    resp = await fetch(`${normalizaBase(base)}/api/voz`, {
      method: "POST",
      body: corpo,
      signal: AbortSignal.timeout(ms),
    });
  } catch {
    throw new Error("Não consegui mandar o áudio. Confira o endereço e se o painel está no ar.");
  }

  const dados: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(dados?.erro || `O painel respondeu ${resp.status}.`);
  }
  // O painel devolve um id na hora (a transcrição leva ~70 s e o túnel corta em 60 s):
  // daqui para frente cada consulta é rápida e nenhuma é cortada.
  if (dados?.texto) return String(dados.texto).trim();
  const id = String(dados?.id ?? "");
  if (!id) throw new Error("O painel não devolveu nem texto nem identificador.");

  const fim = Date.now() + ms;
  while (Date.now() < fim) {
    await new Promise((r) => setTimeout(r, 3000));
    let r: Response;
    try {
      r = await fetch(`${normalizaBase(base)}/api/voz?id=${encodeURIComponent(id)}`, {
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      continue; // rede oscilou: tenta de novo até o prazo
    }
    const d: any = await r.json().catch(() => ({}));
    if (d?.texto) {
      const t = String(d.texto).trim();
      if (!t) throw new Error("O painel transcreveu e não sobrou texto. Fale de novo.");
      return t;
    }
    if (!r.ok && r.status !== 404) throw new Error(d?.erro || `O painel respondeu ${r.status}.`);
    if (r.status === 404) throw new Error("A transcrição expirou. Fale de novo.");
  }
  throw new Error("A transcrição demorou demais. Tente de novo.");
}


const numero = (n: number | undefined, singular: string, plural: string) =>
  `${n ?? 0} ${n === 1 ? singular : plural}`;

/** Frase curta para o VoiceOver e para o alto-falante: o painel inteiro não cabe de ouvido. */
export function resumeEmVoz(p: Painel): string {
  const partes: string[] = [];
  const servicos = p.servicos ?? [];
  if (servicos.length) {
    const fora = servicos.filter((s) => s.estado !== "ok");
    partes.push(
      fora.length === 0
        ? `Todos os ${servicos.length} serviços estão no ar.`
        : `Fora do ar: ${fora.map((s) => s.nome).join(", ")}.`,
    );
  }
  const tarefas = p.tarefas ?? [];
  if (tarefas.length) {
    const conta = (status: string) =>
      tarefas.filter((t) => t.status === status).length;
    const rodando = conta("running") + conta("ready");
    const travadas = conta("blocked");
    const prontas = conta("done");
    partes.push(
      `${numero(rodando, "tarefa rodando", "tarefas rodando")}, ` +
        `${numero(travadas, "travada", "travadas")} e ` +
        `${numero(prontas, "concluída", "concluídas")}.`,
    );
  }
  const horas = p.memoria?.horasDesdeSync;
  if (typeof horas === "number") {
    partes.push(
      horas < 1
        ? "A memória sincronizou faz menos de uma hora."
        : `A memória sincronizou há ${Math.round(horas)} horas.`,
    );
  }
  return partes.join(" ") || "O painel respondeu, mas sem dados para ler.";
}
