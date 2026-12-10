"use client";

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

const CAMPO = {
  minHeight: "var(--alvo)",
  padding: "0 var(--sm)",
  fontFamily: "inherit",
  fontSize: "1.125rem",
  color: "var(--text)",
  background: "var(--bg)",
  border: "2px solid var(--border)",
  borderRadius: "var(--raio)",
  width: "100%",
} as const;

export default function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; de?: string }>;
}) {
  const [carregando, setCarregando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCarregando(true);
    setErroLocal(null);

    const form = new FormData(evento.currentTarget as HTMLFormElement);
    const email = String(form.get("email") ?? "").trim();
    const senha = String(form.get("senha") ?? "");
    const de = String(form.get("de") ?? "/");

    if (!email || !senha) {
      setErroLocal("Preencha e-mail e senha.");
      setCarregando(false);
      return;
    }

    try {
      await invoke("auth_entrar", { email, senha });
      window.location.href = de;
    } catch (e) {
      setErroLocal(e instanceof Error ? e.message : "Falha ao entrar");
      setCarregando(false);
    }
  }

  const { erro: erroUrl } = { erro: null } as { erro?: string };

  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem" }}>
      <h1 style={{ font: "var(--tipo-titulo)" }}>Entrar no Coruja</h1>
      <p>
        O painel agora pede a sua conta. É o mesmo e-mail e senha que guardam as
        suas coisas no Supabase.
      </p>

      {(erroUrl || erroLocal) && (
        <p
          className="cartao"
          data-estado="erro"
          role="alert"
          style={{ marginBottom: "var(--md)" }}
        >
          {erroUrl || erroLocal}
        </p>
      )}

      <form onSubmit={aoEnviar} style={{ display: "grid", gap: "var(--md)" }}>
        <input type="hidden" name="de" value="/" />

        <div style={{ display: "grid", gap: "var(--xs)" }}>
          <label htmlFor="email" style={{ font: "var(--tipo-subtitulo)" }}>
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoFocus
            required
            disabled={carregando}
            style={CAMPO}
          />
        </div>

        <div style={{ display: "grid", gap: "var(--xs)" }}>
          <label htmlFor="senha" style={{ font: "var(--tipo-subtitulo)" }}>
            Senha
          </label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            disabled={carregando}
            style={CAMPO}
          />
        </div>

        <button
          type="submit"
          disabled={carregando}
          style={{
            ...CAMPO,
            font: "var(--tipo-subtitulo)",
            fontWeight: 600,
            cursor: carregando ? "not-allowed" : "pointer",
            opacity: carregando ? 0.7 : 1,
          }}
        >
          {carregando ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <p style={{ marginTop: "var(--md)" }}>
        Não tem conta? A conta é criada pelo administrador no painel do Supabase —
        o cadastro aberto fica desligado de propósito.
      </p>
    </main>
  );
}