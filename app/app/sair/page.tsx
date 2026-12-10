"use client";

import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

export default function Sair() {
  useEffect(() => {
    async function sair() {
      try {
        await invoke("auth_sair");
      } catch (e) {
        console.error("Erro ao sair:", e);
      }
      window.location.href = "/entrar";
    }
    sair();
  }, []);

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