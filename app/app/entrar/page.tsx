import { redirect } from "next/navigation";
import { entrar } from "./acoes";

export const dynamic = "force-dynamic";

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

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; de?: string }>;
}) {
  const { erro, de } = await searchParams;

  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem" }}>
      <h1 style={{ font: "var(--tipo-titulo)" }}>Entrar no Coruja</h1>
      <p className="muted">
        O painel agora pede a sua conta. É o mesmo e-mail e senha que guardam as
        suas coisas no Supabase.
      </p>

      {erro && (
        <p
          className="cartao"
          data-estado="erro"
          role="alert"
          style={{ marginBottom: "var(--md)" }}
        >
          {erro}
        </p>
      )}

      <form action={entrar} style={{ display: "grid", gap: "var(--md)" }}>
        <input type="hidden" name="de" value={de ?? "/"} />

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
            style={CAMPO}
          />
        </div>

        <button type="submit" className="botao" style={{ justifySelf: "start" }}>
          Entrar
        </button>
      </form>

      <p className="muted" style={{ marginTop: "var(--md)" }}>
        Não tem conta? A conta é criada pelo administrador no painel do Supabase —
        o cadastro aberto fica desligado de propósito.
      </p>
    </main>
  );
}
