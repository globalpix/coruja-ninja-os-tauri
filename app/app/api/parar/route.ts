import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);

export const dynamic = "force-dynamic";

/**
 * Prévia do que "Parar tudo" encerraria. Somente leitura: este endpoint
 * NÃO mata nada. O desligamento real precisa de decisão explícita do dono,
 * porque o gateway do Hermes roda no mesmo host e morreria junto.
 */
export async function POST() {
  const alvos: { tipo: string; nome: string }[] = [];
  const avisos: string[] = [];

  try {
    const { stdout } = await exec(
      "docker",
      ["ps", "--format", "{{.Names}}"],
      { timeout: 8000 },
    );
    for (const nome of stdout.split("\n").map((l) => l.trim()).filter(Boolean)) {
      if (nome.startsWith("honcho-") || nome.startsWith("coruja-")) {
        alvos.push({ tipo: "contêiner", nome });
      }
    }
  } catch {
    avisos.push("Docker não respondeu; a lista de contêineres pode estar incompleta.");
  }

  try {
    const { stdout } = await exec(
      "pgrep",
      ["-af", "next-server"],
      { timeout: 5000 },
    );
    for (const linha of stdout.split("\n").filter(Boolean)) {
      const pid = linha.split(" ")[0];
      alvos.push({ tipo: "processo do painel", nome: `pid ${pid}` });
    }
  } catch {
    // Sem processo do painel rodando, nada a listar.
  }

  avisos.push(
    "O gateway do Hermes NÃO entra nesta lista: parar ele corta a conversa.",
  );

  return NextResponse.json(
    {
      previa: true,
      // Deixa explícito para a tela e para quem ler o JSON.
      encerrouAlgo: false,
      alvos,
      avisos,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
