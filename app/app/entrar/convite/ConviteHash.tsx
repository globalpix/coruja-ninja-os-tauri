"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { invoke } from "@tauri-apps/api/core";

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

// Mock version - no Supabase hash handling for now
export default function ConviteHash({ estiloCampo }: { estiloCampo: CSSProperties }) {
  const [erro, setErro] = useState<string>();
  const [carregando, setCarregando] = useState(false);
  const router = useRouter();

  async function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const senha = String(dados.get("senha") ?? "");
    const repetida = String(dados.get("senha2") ?? "");

    if (senha.length < 8) return setErro("A senha precisa de pelo menos 8 caracteres.");
    if (senha !== repetida) return setErro("As duas senhas não são iguais.");

    try {
      await invoke("auth_aceitar_convite", { token: "mock", senha });
      router.replace("/");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao aceitar convite");
    }
  }

  return (
    <>
      <p className="muted">
        A sua conta já existe. Falta escolher a senha que vai abrir o painel — no
        mínimo 8 caracteres.
      </p>

      {false && (
        <p className="muted">
          A sua conta já existe. Falta escolher a senha que vai abrir o painel — no
          mínimo 8 caracteres.
        </p>
      )}

      <form onSubmit={async (e) => { e.preventDefault(); }} style={{ display: "grid", gap: "var(--md)", marginTop: "var(--md)" }}>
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
            style={estiloCampo}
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
            style={estiloCampo}
          />
        </div>

        <button type="submit" className="botao" style={{ justifySelf: "start" }}>
          Salvar senha e entrar
        </button>
      </form>
    </>
  );
}