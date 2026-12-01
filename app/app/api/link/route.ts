import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Classifica um link colado no campo largo, sem buscar nada ainda.
 * Só http/https, e nada de IP privado: o painel não pode virar SSRF.
 */
const PRIVADOS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^localhost$/i,
];

function ehPrivado(host: string): boolean {
  return PRIVADOS.some((r) => r.test(host));
}

export async function POST(req: Request) {
  let link = "";
  try {
    const corpo = await req.json();
    link = String(corpo?.link ?? "").trim();
  } catch {
    return NextResponse.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  if (!link) {
    return NextResponse.json({ erro: "Cole um link." }, { status: 400 });
  }
  if (link.length > 2000) {
    return NextResponse.json({ erro: "Link muito longo." }, { status: 400 });
  }

  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return NextResponse.json(
      { erro: "Isso não parece um link. Precisa começar com http ou https." },
      { status: 400 },
    );
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return NextResponse.json(
      { erro: `Protocolo ${url.protocol} não é permitido. Só http e https.` },
      { status: 400 },
    );
  }

  if (ehPrivado(url.hostname)) {
    return NextResponse.json(
      { erro: "Endereço de rede interna não é permitido." },
      { status: 403 },
    );
  }

  const host = url.hostname.replace(/^www\./, "");
  let tipo: string;
  let oQueVaiAcontecer: string;

  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    tipo = "youtube";
    oQueVaiAcontecer =
      "Link do YouTube: vou pegar a transcrição do vídeo e resumir.";
  } else if (host === "github.com") {
    tipo = "github";
    oQueVaiAcontecer = "Link do GitHub: leio o repositório ou a issue.";
  } else {
    tipo = "pagina";
    oQueVaiAcontecer = "Página comum: leio o texto e resumo.";
  }

  return NextResponse.json(
    {
      tipo,
      host,
      url: url.toString(),
      oQueVaiAcontecer,
      // Ainda não busca nada: esta rota só classifica. Buscar é o passo com o agente.
      processado: false,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
