"use server";

import { redirect } from "next/navigation";
import { autenticacaoLigada, clienteServidor } from "@/lib/supabase";

// Aceita o convite em um só passo: o token do e-mail confirma a conta, e a
// senha nasce aqui. Ordem importa — verificar antes de validar a senha
// queimaria o link (verifyOtp consome o token) e deixaria a conta sem senha.
export async function aceitarConvite(dados: FormData) {
  const token = String(dados.get("token_hash") ?? "");
  const senha = String(dados.get("senha") ?? "");
  const repetida = String(dados.get("senha2") ?? "");

  // Volta para a mesma tela com o token ainda na URL: o link só é gasto no
  // verifyOtp, então um erro de digitação não custa um convite novo.
  const volta = (erro: string) =>
    `/entrar/convite?type=invite&token_hash=${encodeURIComponent(token)}&erro=${encodeURIComponent(erro)}`;

  if (!autenticacaoLigada()) redirect("/entrar?erro=O+login+n%C3%A3o+est%C3%A1+configurado.");
  if (!token) redirect("/entrar/convite");

  if (senha.length < 8) redirect(volta("A senha precisa de pelo menos 8 caracteres."));
  if (senha !== repetida) redirect(volta("As duas senhas não são iguais."));

  const sb = await clienteServidor();

  const { error: erroConvite } = await sb.auth.verifyOtp({ type: "invite", token_hash: token });
  if (erroConvite) {
    redirect(volta("Este convite venceu ou já foi usado. Peça um convite novo."));
  }

  const { error: erroSenha } = await sb.auth.updateUser({ password: senha });
  if (erroSenha) {
    // A conta já está confirmada e com sessão; o que falta é só a senha.
    redirect(`/entrar?erro=${encodeURIComponent(`A senha não foi aceita: ${erroSenha.message}`)}`);
  }

  redirect("/");
}
