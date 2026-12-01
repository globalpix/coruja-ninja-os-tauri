"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Painel } from "@/lib/painel";

const ROTULOS: Record<string, string> = {
  ok: "funcionando",
  aviso: "atenção",
  erro: "quebrado",
};

const STATUS_TAREFA: Record<string, string> = {
  done: "concluída",
  ready: "pronta",
  blocked: "travada",
  running: "rodando",
  review: "em revisão",
};

function horaLocal(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MissionControl({ inicial }: { inicial: Painel }) {
  const [painel, setPainel] = useState<Painel>(inicial);
  const [atualizando, setAtualizando] = useState(false);
  const [aguardandoParada, setAguardandoParada] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const botaoParar = useRef<HTMLButtonElement>(null);

  const recarregar = useCallback(async () => {
    setAtualizando(true);
    try {
      const resp = await fetch("/api/painel", { cache: "no-store" });
      if (!resp.ok) throw new Error(String(resp.status));
      const novo = (await resp.json()) as Painel;
      setPainel(novo);
      setAnuncio(
        `Painel atualizado às ${horaLocal(novo.verificadoEm)}. ` +
          `${novo.resumo.erro} serviços quebrados, ${novo.resumo.aviso} em atenção.`,
      );
    } catch {
      setAnuncio("Não consegui atualizar o painel.");
    } finally {
      setAtualizando(false);
    }
  }, []);

  // Escape cancela a parada — quem aperta por engano consegue voltar.
  useEffect(() => {
    if (!aguardandoParada) return;
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAguardandoParada(false);
        setAnuncio("Parada cancelada.");
        botaoParar.current?.focus();
      }
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [aguardandoParada]);

  const paraTudo = () => {
    if (!aguardandoParada) {
      setAguardandoParada(true);
      setAnuncio(
        "Confirmar parada. Aperte de novo para parar tudo, ou Escape para cancelar.",
      );
      return;
    }
    setAguardandoParada(false);
    setAnuncio(
      "Parada confirmada. Este é um protótipo: nenhum processo foi encerrado.",
    );
  };

  const temErro = painel.resumo.erro > 0;

  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>

      <div className="barra-topo">
        <h1 style={{ margin: 0 }}>Coruja — Mission Control</h1>
        <span
          className="selo"
          data-estado={temErro ? "erro" : painel.resumo.aviso > 0 ? "aviso" : "ok"}
        >
          {temErro
            ? `${painel.resumo.erro} quebrado${painel.resumo.erro > 1 ? "s" : ""}`
            : painel.resumo.aviso > 0
              ? "atenção"
              : "tudo no ar"}
        </span>
      </div>

      <div className="aviso" role="status" aria-live="polite">
        {temErro
          ? "Tem serviço quebrado. Resolva antes de continuar."
          : "Sistema no ar. Pode trabalhar."}
      </div>

      <div style={{ display: "flex", gap: "var(--sm)", flexWrap: "wrap", marginBottom: "var(--md)" }}>
        <button
          ref={botaoParar}
          type="button"
          className="botao botao-perigo"
          onClick={paraTudo}
          data-aguardando={aguardandoParada ? "sim" : "nao"}
          aria-describedby="explica-parada"
        >
          {aguardandoParada ? "Confirmar parada (Escape cancela)" : "Parar tudo"}
        </button>
        <button
          type="button"
          className="botao"
          onClick={recarregar}
          disabled={atualizando}
          aria-busy={atualizando}
        >
          {atualizando ? "Atualizando…" : "Atualizar painel"}
        </button>
      </div>
      <p id="explica-parada" className="muted">
        Protótipo de tela: o botão não encerra nenhum processo de verdade.
      </p>

      <main id="conteudo" tabIndex={-1}>
        <h2>Serviços</h2>
        <div className="grade">
          {painel.servicos.map((s) => (
            <section
              key={s.id}
              className="cartao"
              data-estado={s.estado}
              aria-labelledby={`servico-${s.id}`}
            >
              <h3 id={`servico-${s.id}`}>{s.nome}</h3>
              <p style={{ margin: 0 }}>
                <span className="selo" data-estado={s.estado}>
                  {ROTULOS[s.estado]}
                </span>
              </p>
              <p className="muted" style={{ margin: "var(--xs) 0 0" }}>
                {s.detalhe}
              </p>
            </section>
          ))}
        </div>

        <h2>Tarefas ({painel.tarefas.length})</h2>
        {painel.tarefas.length === 0 ? (
          <p className="muted">
            Não consegui ler o quadro Kanban agora. O resto do painel continua funcionando.
          </p>
        ) : (
          <ul className="tarefas">
            {painel.tarefas.map((t) => (
              <li key={t.id}>
                <span className="status" data-estado={t.status === "done" ? "ok" : undefined}>
                  {STATUS_TAREFA[t.status] ?? t.status}
                </span>
                <span>{t.titulo}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="muted" style={{ marginTop: "var(--lg)" }}>
          Verificado às {horaLocal(painel.verificadoEm)}. Os dados vêm do Docker, do
          systemd e do Git desta máquina.
        </p>
      </main>

      <div aria-live="polite" className="oculto-visual">
        {anuncio}
      </div>
    </>
  );
}
