"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { clienteNavegador } from "@/lib/supabase-navegador";

// O plano gratuito não deixa trocar o modelo do e-mail de convite, então o link
// passa pelo /auth/v1/verify do Supabase e chega aqui com a sessão no fragmento
// da URL (#access_token=...). Fragmento não é enviado ao servidor: quem lê é
// este componente, e o cliente do @supabase/ssr grava a sessão em cookie — é
// isso que faz o middleware enxergar o login na navegação seguinte.
export default function ConviteHash({ estiloCampo }: { estiloCampo: CSSProperties }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"lendo" | "pronto" | "invalido">("lendo");
  const [erro, setErro] = useState<string>();

  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const access = h.get("access_token");
    const refresh = h.get("refresh_token");
    if (!access || !refresh) {
      setEstado("invalido");
      return;
    }
    void clienteNavegador()
      .auth.setSession({ access_token: access, refresh_token: refresh })
      .then(({ error }) => {
        if (error) {
          setErro("Não consegui abrir a sua sessão: " + error.message);
          setEstado("invalido");
          return;
        }
        // Tira os tokens do endereço: não sobram no histórico nem no favorito.
        window.history.replaceState(null, "", window.location.pathname);
        setEstado("pronto");
      });
  }, []);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const senha = String(dados.get("senha") ?? "");
    const repetida = String(dados.get("senha2") ?? "");

    if (senha.length < 8) return setErro("A senha precisa de pelo menos 8 caracteres.");
    if (senha !== repetida) return setErro("As duas senhas não são iguais.");
    setErro(undefined);

    const { error } = await clienteNavegador().auth.updateUser({ password: senha });
    if (error) return setErro("A senha não foi aceita: " + error.message);

    router.replace("/");
  }

  if (estado === "lendo") {
    return <p className="muted">Abrindo o seu convite…</p>;
  }

  if (estado === "invalido") {
    return (
      <>
        {erro && (
          <p className="cartao" data-estado="erro" role="alert" style={{ marginBottom: "var(--md)" }}>
            {erro}
          </p>
        )}
        <p className="muted">
          Este endereço de convite está incompleto ou venceu. Um convite novo chega
          por e-mail, com um link que serve uma vez só.
        </p>
        <p style={{ marginTop: "var(--md)" }}>
          <a href="/entrar">Ir para a entrada</a>
        </p>
      </>
    );
  }

  return (
    <>
      <p className="muted">
        A sua conta já existe. Falta escolher a senha que vai abrir o painel — no
        mínimo 8 caracteres.
      </p>

      {erro && (
        <p className="cartao" data-estado="erro" role="alert" style={{ margin: "var(--md) 0" }}>
          {erro}
        </p>
      )}

      <form onSubmit={salvar} style={{ display: "grid", gap: "var(--md)", marginTop: "var(--md)" }}>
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
