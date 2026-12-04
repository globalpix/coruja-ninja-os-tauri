"use client";

import { useEffect, useRef, useState } from "react";

interface Turno {
  pergunta: string;
  resposta: string;
  erro?: string;
  ms: number;
}

export default function ConversaComMajor() {
  const [pergunta, setPergunta] = useState("");
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const campo = useRef<HTMLTextAreaElement>(null);
  const fim = useRef<HTMLDivElement>(null);

  // Contador visível: esperar 29 s em silêncio é pior do que esperar contando.
  useEffect(() => {
    if (!enviando) {
      setSegundos(0);
      return;
    }
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [enviando]);

  useEffect(() => {
    // Rola só a caixa da conversa, e só quando há turno: rolar no primeiro
    // desenho empurrava o Início para fora da tela (o painel abria no fim).
    if (turnos.length === 0) return;
    const caixa = fim.current?.closest(".area-conversa");
    if (caixa) caixa.scrollTop = caixa.scrollHeight;
  }, [turnos]);

  async function enviar() {
    const texto = pergunta.trim();
    if (!texto || enviando) return;
    setEnviando(true);
    setPergunta("");
    try {
      const resp = await fetch("/api/major", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta: texto }),
      });
      const dados = await resp.json();
      setTurnos((t) => [
        ...t,
        {
          pergunta: texto,
          resposta: dados.resposta ?? "",
          erro: dados.erro,
          ms: dados.ms ?? 0,
        },
      ]);
    } catch {
      setTurnos((t) => [
        ...t,
        {
          pergunta: texto,
          resposta: "",
          erro: "Falha de rede ao falar com o painel.",
          ms: 0,
        },
      ]);
    } finally {
      setEnviando(false);
      campo.current?.focus();
    }
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter envia, Shift+Enter quebra linha — igual editor de código.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void enviar();
    }
  }

  return (
    <section aria-labelledby="titulo-major" style={{ marginBottom: "var(--sm)" }}>
      <h3 id="titulo-major">Falar com a Major</h3>
      <p className="muted" id="ajuda-major">
        Escreva e aperte Enter. Shift mais Enter quebra linha. A resposta sai do
        mesmo cérebro do Hermes, com as ferramentas dele.
      </p>

      <label htmlFor="campo-major" className="oculto-visual">
        Sua pergunta para a Major
      </label>
      <textarea
        id="campo-major"
        ref={campo}
        value={pergunta}
        onChange={(e) => setPergunta(e.target.value)}
        onKeyDown={aoTeclar}
        rows={3}
        maxLength={4000}
        aria-describedby="ajuda-major"
        placeholder="Pergunte alguma coisa…"
        style={{
          width: "100%",
          minHeight: "var(--alvo)",
          padding: "var(--sm)",
          fontFamily: "inherit",
          fontSize: "1.125rem",
          lineHeight: 1.6,
          color: "var(--text)",
          background: "var(--surface)",
          border: "2px solid var(--border)",
          borderRadius: "var(--raio)",
          resize: "vertical",
        }}
      />

      <div style={{ display: "flex", gap: "var(--sm)", alignItems: "center", flexWrap: "wrap", marginTop: "var(--sm)" }}>
        <button
          type="button"
          className="botao"
          onClick={() => void enviar()}
          disabled={enviando || !pergunta.trim()}
          aria-busy={enviando}
        >
          {enviando ? `Pensando… ${segundos}s` : "Perguntar"}
        </button>
        {enviando && (
          <span className="muted" role="status" aria-live="polite">
            A Major está trabalhando. Um turno completo leva cerca de meio minuto.
          </span>
        )}
      </div>

      <div aria-live="polite" className="oculto-visual">
        {enviando ? "Aguardando a Major." : turnos.at(-1)?.resposta ?? ""}
      </div>

      {turnos.map((t, i) => (
        <article
          key={`${i}-${t.pergunta.slice(0, 12)}`}
          className="cartao"
          data-estado={t.erro ? "erro" : "ok"}
          style={{ marginTop: "var(--sm)" }}
        >
          <h3>Você perguntou</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{t.pergunta}</p>
          <h3>{t.erro ? "Não deu" : "Major respondeu"}</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>
            {t.erro ?? t.resposta}
          </p>
          {t.ms > 0 && (
            <p className="muted" style={{ margin: "var(--xs) 0 0" }}>
              {(t.ms / 1000).toFixed(1)} segundos
            </p>
          )}
        </article>
      ))}
      <div ref={fim} />
    </section>
  );
}
