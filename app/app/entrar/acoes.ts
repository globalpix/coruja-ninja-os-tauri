"use server";

import { redirect } from "next/navigation";
import { autenticacaoLigada, clienteServidor } from "@/lib/supabase";

// Mensagens do GoTrue em inglês não ajudam quem está entrando; estas são as que
// aparecem de verdade no uso do painel.
function emPortugues(mensagem: string): string {
  if (/invalid login credentials/i.test(mensagem)) return "E-mail ou senha não conferem.";
  if (/email not confirmed/i.test(mensagem)) return "Confirme o e-mail antes de entrar.";
  if (/rate limit|too many/i.test(mensagem)) return "Muitas tentativas. Espere um minuto.";
  return mensagem;
}

export async function entrar(dados: FormData) {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  const pedido = String(dados.get("de") ?? "");
  const de = pedido.startsWith("/") && !pedido.startsWith("//") ? pedido : "/";

  if (!autenticacaoLigada()) redirect("/entrar?erro=O+login+n%C3%A3o+est%C3%A1+configurado.");
  if (!email || !senha) {
    redirect(`/entrar?erro=Preencha+e-mail+e+senha.&de=${encodeURIComponent(de)}`);
  }

  const sb = await clienteServidor();
  const { error } = await sb.auth.signInWithPassword({ email, password: senha });

  if (error) {
    redirect(
      `/entrar?erro=${encodeURIComponent(emPortugues(error.message))}&de=${encodeURIComponent(de)}`,
    );
  }

  redirect(de);
}
