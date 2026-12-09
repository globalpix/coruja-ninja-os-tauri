import { aceitarConvite } from "./acoes";
import ConviteHash from "./ConviteHash";

export const dynamic = "force-dynamic";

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

// Dois caminhos de propósito, porque o e-mail de convite do plano gratuito não
// aceita modelo próprio: o padrão volta do /auth/v1/verify com a sessão no
// fragmento da URL (tratado no ConviteHash, no navegador), e o caminho
// ?token_hash= é o que serve quando houver SMTP próprio, resolvido no servidor.
export default async function Convite({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; erro?: string }>;
}) {
  const { token_hash, type, erro } = await searchParams;
  const token = type === "invite" ? token_hash : undefined;

  return (
    <main id="conteudo" style={{ padding: "var(--lg)", maxWidth: "34rem" }}>
      <h1 style={{ font: "var(--tipo-titulo)" }}>Definir a senha do Coruja</h1>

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

      {!token ? (
        <ConviteHash estiloCampo={CAMPO} />
      ) : (
        <>
          <p className="muted">
            A sua conta já existe. Falta escolher a senha que vai abrir o painel — no
            mínimo 8 caracteres.
          </p>

          <form
            action={aceitarConvite}
            style={{ display: "grid", gap: "var(--md)", marginTop: "var(--md)" }}
          >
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
                style={CAMPO}
              />
            </div>

            <button type="submit" className="botao" style={{ justifySelf: "start" }}>
              Salvar senha e entrar
            </button>
          </form>
        </>
      )}
    </main>
  );
}
