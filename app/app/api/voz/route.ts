import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const dynamic = "force-static";

// Whisper local no CPU leva ~35 s por áudio (carrega o modelo a cada chamada).
export const maxDuration = 120;

const roda = promisify(execFile);

// O serviço do systemd não traz ~/.local/bin no PATH; o python do Hermes mora em tools/.
const PYTHON =
  process.env.HERMES_PYTHON ?? `${process.env.HOME}/.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3`;

// O Next roda com cwd = app/ (WorkingDirectory do serviço) e o .py não entra no build.
const SCRIPT =
  [join(process.cwd(), "scripts", "transcreve.py"), join(process.cwd(), "app", "scripts", "transcreve.py")].find(
    existsSync,
  ) ?? join(process.cwd(), "scripts", "transcreve.py");

const LIMITE = 20 * 1024 * 1024;

// A transcrição leva ~70 s e o túnel corta em 60 s: quem manda recebe um id e busca o
// resultado em /api/voz?id=… — cada consulta é rápida, então nenhuma é cortada.
// Nada de arquivo: o mapa morre com o processo, e um mapa em memória basta para um áudio por vez.
type Trabalho = { texto?: string; erro?: string; em?: number };
const trabalhos = new Map<string, Trabalho>();
const VALIDADE = 10 * 60_000;

function guarda(id: string, t: Trabalho) {
  const agora = Date.now();
  for (const [k, v] of trabalhos) if (agora - (v.em ?? agora) > VALIDADE) trabalhos.delete(k);
  t.em = agora;
  trabalhos.set(id, t);
}

/**
 * Um whisper por vez: cada áudio ocupa o CPU inteiro por ~30 s, e a trava tem
 * de ser tomada antes de qualquer `await`, senão duas requisições passam juntas.
 */
export async function GET(pedido: Request) {
  const id = new URL(pedido.url).searchParams.get("id") ?? "";
  const t = trabalhos.get(id);
  if (!t) return NextResponse.json({ erro: "Transcrição não encontrada ou expirada." }, { status: 404 });
  if (t.texto !== undefined) {
    trabalhos.delete(id);
    return NextResponse.json({ texto: t.texto }, { headers: { "Cache-Control": "no-store" } });
  }
  if (t.erro !== undefined) {
    trabalhos.delete(id);
    return NextResponse.json({ erro: t.erro }, { status: 422 });
  }
  return NextResponse.json({ estado: "transcrevendo" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(pedido: Request) {
  if (Number(pedido.headers.get("content-length") ?? 0) > LIMITE + 1_000_000) {
    return NextResponse.json({ erro: "Áudio muito grande (máximo 20 MB)." }, { status: 413 });
  }
  // O corpo é lido aqui, e a transcrição segue depois da resposta.
  let arquivo: File | null = null;
  try {
    const form = await pedido.formData();
    const campo = form.get("audio");
    if (campo instanceof File) arquivo = campo;
  } catch {
    return NextResponse.json({ erro: "Corpo inválido: mande o áudio no campo 'audio'." }, { status: 400 });
  }
  if (!arquivo || arquivo.size === 0) return NextResponse.json({ erro: "Áudio vazio." }, { status: 400 });
  if (arquivo.size > LIMITE) return NextResponse.json({ erro: "Áudio muito grande (máximo 20 MB)." }, { status: 413 });

  const id = crypto.randomUUID();
  guarda(id, {});
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const nome = arquivo.name || "";
  // Sem await: a resposta com o id sai em milissegundos.
  void transcreve(bytes, nome)
    .then((texto) => guarda(id, { texto }))
    .catch((e: unknown) => guarda(id, { erro: e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200) }));
  return NextResponse.json({ id }, { status: 202 });
}

/**
 * Áudio curto do celular vira texto para a Major.
 *
 * Só aceita o que o smartphone manda (multipart com um campo `audio`); o
 * arquivo temporário some sempre, mesmo quando o whisper falha.
 */
async function transcreve(bytes: Buffer, nome: string): Promise<string> {
  // Extensão vem do cliente: só passa o que o whisper entende, nada de caminho.
  const ext = extname(nome).toLowerCase();
  const sufixo = /^\.(m4a|mp3|ogg|wav|aac|caf|webm)$/.test(ext) ? ext : ".m4a";
  let pasta: string | null = null;

  try {
    pasta = await mkdtemp(join(tmpdir(), "coruja-voz-"));
    const caminho = join(pasta, `fala${sufixo}`);
    await writeFile(caminho, bytes);
    const { stdout } = await roda(PYTHON, [SCRIPT, caminho], {
      timeout: 110_000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const r = JSON.parse(stdout.trim().split("\n").pop() || "{}") as {
      ok?: boolean;
      texto?: string;
      erro?: string | null;
    };
    if (!r.ok) throw new Error(`não entendi o áudio: ${r.erro ?? "sem texto"}`);
    return r.texto ?? "";
  } finally {
    if (pasta) await rm(pasta, { recursive: true, force: true });
  }
}
