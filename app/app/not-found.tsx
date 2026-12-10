"use client";

import Link from "next/link";

export const dynamic = "force-static";

const CAMPO_BOTAO = {
  minHeight: "var(--alvo)",
  padding: "0 var(--lg)",
  fontFamily: "inherit",
  fontSize: "1.125rem",
  fontWeight: 600,
  color: "var(--bg)",
  background: "var(--primary)",
  border: "none",
  borderRadius: "var(--raio)",
  cursor: "pointer",
  display: "inline-block",
  textDecoration: "none",
} as const;

export default function NotFound() {
  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem", textAlign: "center" }}>
      <h1 style={{ font: "var(--tipo-titulo)", marginBottom: "var(--md)" }}>
        Página não encontrada
      </h1>
      <p style={{ marginBottom: "var(--lg)", color: "var(--muted)" }}>
        O endereço que você tentou acessar não existe no painel do Coruja.
      </p>
      <Link
        href="/"
        style={CAMPO_BOTAO}
      >
        Voltar ao início
      </Link>
    </main>
  );
}