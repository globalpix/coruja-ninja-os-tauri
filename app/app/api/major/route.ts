import { NextResponse } from "next/server";

export const dynamic = "force-static";

// Um turno completo do agente leva ~29 s medidos aqui: o teto tem que caber.
export const maxDuration = 300;

const API = "http://127.0.0.1:8642/v1/chat/completions";

export async function POST(req: Request) {
  const chave = process.env.API_SERVER_KEY;
  if (!chave) {
    return NextResponse.json(
      {
        erro:
          "API_SERVER_KEY não está no ambiente do painel. Coloque a chave em app/.env.local.",
      },
      { status: 500 },
    );
  }

  let pergunta = "";
  try {
    const corpo = await req.json();
    pergunta = String(corpo?.pergunta ?? "").trim();
  } catch {
    return NextResponse.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  if (!pergunta) {
    return NextResponse.json({ erro: "Pergunta vazia." }, { status: 400 });
  }
  if (pergunta.length > 4000) {
    return NextResponse.json(
      { erro: "Pergunta muito longa (máximo 4000 caracteres)." },
      { status: 400 },
    );
  }

  const inicio = Date.now();
  try {
    const resp = await fetch(API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "hermes-agent",
        messages: [{ role: "user", content: pergunta }],
        stream: false,
      }),
      // Sem cache: cada pergunta é um turno novo.
      cache: "no-store",
      signal: AbortSignal.timeout(290_000),
    });

    if (!resp.ok) {
      const texto = await resp.text();
      return NextResponse.json(
        {
          erro: `O Hermes respondeu ${resp.status}.`,
          detalhe: texto.slice(0, 300),
          ms: Date.now() - inicio,
        },
        { status: 502 },
      );
    }

    const dados = await resp.json();
    const resposta =
      dados?.choices?.[0]?.message?.content?.trim() ||
      "O Hermes respondeu sem texto.";

    return NextResponse.json(
      { resposta, ms: Date.now() - inicio },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    const abortado = e instanceof Error && e.name === "TimeoutError";
    return NextResponse.json(
      {
        erro: abortado
          ? "O Hermes demorou mais de quatro minutos e foi interrompido."
          : "Não consegui falar com o Hermes. Ele está rodando?",
        ms: Date.now() - inicio,
      },
      { status: 504 },
    );
  }
}
