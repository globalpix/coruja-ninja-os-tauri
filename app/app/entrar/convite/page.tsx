"use client";

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import ConviteHash from "./ConviteHash";

const CAMPO = {
  minHeight: "var(--alvo)",
  padding: "0 var(--sm)",
  fontFamily: "inherit",
  fontSize: "1.25rem",
  color: "var(--text)",
  background: "var(--bg)",
  border: "2px solid var(--border)",
  borderRadius: "var(--raio)",
  width: "100%",
} as const;

export default async function Convite({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; erro?: string }>;
}) {
  const { erro: erroUrl, token_hash, type } = await searchParams;
  const token = type === "invite" ? token_hash : undefined;
  const [carregando, setCarregando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCarregando(true);
    setErroLocal(null);

    const form = new FormData(evento.currentTarget as HTMLFormElement);
    const token = String(form.get("token_hash") ?? "");
    const senha = String(form.get("senha") ?? "");
    const senha2 = String(form.get("senha2") ?? "");

    if (senha.length < 8) {
      setErroLocal("A senha precisa de pelo menos 8 caracteres.");
      setCarregando(false);
      return;
    }
    if (senha !== senha2) {
      setErroLocal("As duas senhas não são iguais.");
      setCarregando(false);
      return;
    }

    try {
      await invoke("auth_aceitar_convite", { token, senha });
      window.location.href = "/";
    } catch (e) {
      setErroLocal(e instanceof Error ? e.message : "Falha ao aceitar convite");
      setCarregando(false);
    }
  }

  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem" }}>
      <h1 style={{ font: "var(--tipo-titulo)" }}>Definir a senha do Coruja</h1>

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

      {!token ? (
        <ConviteHash estiloCampo={CAMPO} />
      ) : (
        <form onSubmit={aoEnviar} style={{ display: "grid", gap: "var(--md)", marginTop: "var(--md)" }}>
          <input type="hidden" name="token_hash" value={token} />

          <div style={{ display: "grid", gap: "var(--xs)" }}>
            <label htmlFor="senha" style={{ font: "var(--tipo-subtitulo)" }}>
              Senha nova
            </label>
            <input
              id="senha"
              name="senha"
              type="password"
              autoComplete="new-password"
              autoFocus
              required
              disabled={carregando}
              style={CAMPO}
            />
          </div>

          <div style={{ display: "grid", gap: "var(--xs)" }}>
            <label htmlFor="senha2" style={{ font: "var(--tipo-subtitulo)" }}>
              Repita a senha
            </label>
            <input
              id="senha2"
              name="senha2"
              type="password"
              autoComplete="new-password"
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
            {carregando ? "Salvando…" : "Salvar senha e entrar"}
          </button>
        </form>
      )}
    </main>
  );
}