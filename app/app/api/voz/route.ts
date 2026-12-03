import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
// Whisper local no CPU leva ~35 s por áudio (carrega o modelo a cada chamada).
export const maxDuration = 120;

const exec = promisify(execFile);

// O serviço do systemd não traz ~/.local/bin no PATH; o python do Hermes mora em tools/.
const PYTHON =
  process.env.HERMES_PYTHON ?? `${process.env.HOME}/.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3`;

// O Next roda com cwd = app/ (WorkingDirectory do serviço) e o .py não entra no build.
const SCRIPT =
  [join(process.cwd(), "scripts", "transcreve.py"), join(process.cwd(), "app", "scripts", "transcreve.py")].find(
    existsSync,
  ) ?? join(process.cwd(), "scripts", "transcreve.py");

const LIMITE = 20 * 1024 * 1024;

/**
 * Áudio curto do celular vira texto para a Major.
 *
 * Só aceita o que o smartphone manda (multipart com um campo `audio`); o
 * arquivo temporário some sempre, mesmo quando o whisper falha.
 */
export async function POST(pedido: Request) {
  let arquivo: File | null = null;
  try {
    const form = await pedido.formData();
    const campo = form.get("audio");
    if (campo instanceof File) arquivo = campo;
  } catch {
    return NextResponse.json({ erro: "Corpo inválido: mande o áudio no campo 'audio'." }, { status: 400 });
  }

  if (!arquivo || arquivo.size === 0) {
    return NextResponse.json({ erro: "Áudio vazio." }, { status: 400 });
  }
  if (arquivo.size > LIMITE) {
    return NextResponse.json({ erro: "Áudio muito grande (máximo 20 MB)." }, { status: 413 });
  }

  const sufixo = extname(arquivo.name || "").toLowerCase() || ".m4a";
  const pasta = await mkdtemp(join(tmpdir(), "coruja-voz-"));
  const caminho = join(pasta, `fala${sufixo}`);

  try {
    await writeFile(caminho, Buffer.from(await arquivo.arrayBuffer()));
    const { stdout } = await exec(PYTHON, [SCRIPT, caminho], {
      timeout: 110_000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const r = JSON.parse(stdout.trim().split("\n").pop() || "{}") as {
      ok?: boolean;
      texto?: string;
      erro?: string | null;
    };
    if (!r.ok) {
      return NextResponse.json(
        { erro: "Não entendi o áudio.", detalhe: r.erro ?? "o whisper não devolveu texto" },
        { status: 422 },
      );
    }
    return NextResponse.json({ texto: r.texto }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const detalhe = e instanceof Error ? e.message.slice(0, 300) : String(e).slice(0, 300);
    return NextResponse.json(
      { erro: "O transcritor local não respondeu. O Hermes está instalado nesta máquina?", detalhe },
      { status: 503 },
    );
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
}
