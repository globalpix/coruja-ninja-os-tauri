"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { autenticacaoLigada, clienteServidor } from "@/lib/supabase";

export default function Sair() {
  const router = useRouter();

  useEffect(() => {
    async function sair() {
      if (autenticacaoLigada()) {
        const sb = await clienteServidor();
        await sb.auth.signOut();
      }
      router.push("/entrar");
    }
    sair();
  }, [router]);

  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem", textAlign: "center" }}>
      <h1 style={{ font: "var(--tipo-titulo)", marginBottom: "var(--md)" }}>
        Saindo...
      </h1>
      <p style={{ color: "var(--muted)" }}>
        Redirecionando para a tela de entrada...
      </p>
    </main>
  );
}