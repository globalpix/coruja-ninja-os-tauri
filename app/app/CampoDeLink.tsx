"use client";

import { useRef, useState } from "react";

interface Resposta {
  tipo?: string;
  host?: string;
  oQueVaiAcontecer?: string;
  erro?: string;
}

export default function CampoDeLink() {
  const [link, setLink] = useState("");
  const [resultado, setResultado] = useState<Resposta | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  async function enviar() {
    const valor = link.trim();
    if (!valor || enviando) return;
    setEnviando(true);
    setResultado(null);
    try {
      const resp = await fetch("/api/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: valor }),
      });
      setResultado(await resp.json());
    } catch {
      setResultado({ erro: "Falha de rede ao enviar o link." });
    } finally {
      setEnviando(false);
      campo.current?.focus();
    }
  }

  return (
    <section aria-labelledby="titulo-link" style={{ marginBottom: "var(--lg)" }}>
      <h2 id="titulo-link">Mandar um link</h2>
      <p className="muted" id="ajuda-link">
        Cole qualquer link: vídeo do YouTube, página, repositório. Aperte Enter
        ou o botão Enviar.
      </p>

      <div style={{ display: "flex", gap: "var(--sm)", flexWrap: "wrap" }}>
        <label htmlFor="campo-link" className="oculto-visual">
          Link para enviar
        </label>
        <input
          id="campo-link"
          ref={campo}
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void enviar();
            }
          }}
          placeholder="https://"
          aria-describedby="ajuda-link"
          style={{
            flex: "1 1 320px",
            minHeight: "var(--alvo)",
            padding: "0 var(--sm)",
            fontFamily: "inherit",
            fontSize: "1.125rem",
            color: "var(--text)",
            background: "var(--bg)",
            border: "2px solid var(--border)",
            borderRadius: "var(--raio)",
          }}
        />
        <button
          type="button"
          className="botao"
          onClick={() => void enviar()}
          disabled={enviando || !link.trim()}
          aria-busy={enviando}
        >
          {enviando ? "Enviando…" : "Enviar"}
        </button>
      </div>

      {resultado && (
        <p
          className="cartao"
          data-estado={resultado.erro ? "erro" : "ok"}
          style={{ marginTop: "var(--sm)" }}
          role="status"
        >
          {resultado.erro ??
            `${resultado.oQueVaiAcontecer} (${resultado.host})`}
        </p>
      )}
    </section>
  );
}
