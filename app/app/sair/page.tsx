"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { invoke } from "@tauri-apps/api/core";

export default function Sair() {
  const router = useRouter();

  useEffect(() => {
    async function sair() {
      try {
        await invoke("auth_sair");
      } catch (e) {
        console.error("Erro ao sair:", e);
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