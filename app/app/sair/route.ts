import { NextResponse } from "next/server";
import { autenticacaoLigada, clienteServidor } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Sair por link (GET) e não por formulário: a URL é o que sobra para quem navega
// por atalho, favorito ou leitor de tela.
export async function GET(pedido: Request) {
  if (autenticacaoLigada()) {
    const sb = await clienteServidor();
    await sb.auth.signOut();
  }
  // Host da requisição, não o do servidor: pelo celular na LAN, "localhost"
  // seria o próprio celular e a saída cairia em página nenhuma.
  const alvo = new URL("/entrar", pedido.url);
  alvo.host = pedido.headers.get("host") ?? alvo.host;
  return NextResponse.redirect(alvo);
}
