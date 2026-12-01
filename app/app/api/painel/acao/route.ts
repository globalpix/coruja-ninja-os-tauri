import { NextResponse } from "next/server";
import { executaAcao } from "@/lib/painel";

export const dynamic = "force-dynamic";

export async function POST(pedido: Request) {
  let corpo: { acao?: unknown; ids?: unknown };
  try {
    corpo = await pedido.json();
  } catch {
    return NextResponse.json({ erro: "corpo não é JSON" }, { status: 400 });
  }

  const { acao, ids } = corpo ?? {};
  if (acao !== "parar" && acao !== "retomar") {
    return NextResponse.json({ erro: "acao precisa ser parar ou retomar" }, { status: 400 });
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.some((i) => typeof i !== "string")) {
    return NextResponse.json({ erro: "ids precisa ser uma lista de ids" }, { status: 400 });
  }

  return NextResponse.json({ resultados: await executaAcao(ids as string[], acao) });
}
