import { NextResponse } from "next/server";
import { autenticacaoLigada, clienteServidor } from "@/lib/supabase";

export const dynamic = "force-static";

// Sair por link (GET) - redirect relativo para compatibilidade com static export
export async function GET() {
  if (autenticacaoLigada()) {
    const sb = await clienteServidor();
    await sb.auth.signOut();
  }
  // Redirect relativo - compatível com static export
  return NextResponse.redirect("/entrar");
}