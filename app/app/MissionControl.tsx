"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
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

export default function MissionControl({
  inicial,
  children,
}: {
  inicial: Painel;
  children?: ReactNode;
}) {
  const [painel, setPainel] = useState<Painel>(inicial);
  const [atualizando, setAtualizando] = useState(false);
  const [aguardandoParada, setAguardandoParada] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const [previa, setPrevia] = useState<{ alvos: { tipo: string; nome: string }[]; avisos: string[] } | null>(null);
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

  type Resultado = { id: string; ok: boolean; detalhe: string };

  const executa = useCallback(
    async (acao: "parar" | "retomar", ids: string[]) => {
      setOcupado(true);
      try {
        const resp = await fetch("/api/painel/acao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ acao, ids }),
        });
        const dados = (await resp.json()) as { resultados?: Resultado[]; erro?: string };
        if (!resp.ok || !dados.resultados) throw new Error(dados.erro ?? String(resp.status));
        await recarregar();
        const falhas = dados.resultados.filter((r) => !r.ok);
        const feitas = dados.resultados.length - falhas.length;
        setAnuncio(
          `${feitas} de ${dados.resultados.length} tarefas ${acao === "parar" ? "paradas" : "retomadas"}.` +
            (falhas.length ? ` Falhou em: ${falhas.map((f) => f.id).join(", ")}.` : ""),
        );
      } catch (erro) {
        setAnuncio(`Não consegui ${acao === "parar" ? "parar" : "retomar"}: ${String(erro)}`);
      } finally {
        setOcupado(false);
      }
    },
    [recarregar],
  );

  const paraTudo = async () => {
    if (!aguardandoParada) {
      setAguardandoParada(true);
      setAnuncio("Buscando o que seria parado. Escape cancela.");
      try {
        const resp = await fetch("/api/parar", { method: "POST" });
        const dados = await resp.json();
        setPrevia({ alvos: dados.alvos ?? [], avisos: dados.avisos ?? [] });
        setAnuncio(
          `Confirmar: ${dados.alvos?.length ?? 0} tarefas seriam paradas. ` +
            "Aperte de novo para parar de verdade, ou Escape para cancelar.",
        );
      } catch {
        setAnuncio("Não consegui listar o que seria parado.");
      }
      return;
    }

    setAguardandoParada(false);
    setOcupado(true);
    try {
      const resp = await fetch("/api/parar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmar: true }),
      });
      const dados = (await resp.json()) as { resultados?: Resultado[] };
      const resultados = dados.resultados ?? [];
      await recarregar();
      const falhas = resultados.filter((r) => !r.ok);
      setAnuncio(
        resultados.length === 0
          ? "Nada estava rodando. Nenhum agente foi parado."
          : `${resultados.length - falhas.length} de ${resultados.length} tarefas paradas e travadas.` +
              (falhas.length ? ` Falhou em: ${falhas.map((f) => f.id).join(", ")}.` : ""),
      );
    } catch {
      setAnuncio("Não consegui parar as tarefas.");
    } finally {
      setOcupado(false);
    }
  };

  const temErro = painel.resumo.erro > 0;

  return (
    <>
      <main id="conteudo" tabIndex={-1}>
        <div className="barra-topo">
          <h1 id="inicio" tabIndex={-1} style={{ margin: 0 }}>
            Coruja — Mission Control
          </h1>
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
            disabled={ocupado}
            aria-busy={ocupado}
            data-aguardando={aguardandoParada ? "sim" : "nao"}
            aria-describedby="explica-parada"
          >
            {aguardandoParada ? "Confirmar (Escape cancela)" : "Parar tudo"}
          </button>
          <button
            type="button"
            className="botao"
            onClick={recarregar}
            disabled={atualizando || ocupado}
            aria-busy={atualizando}
          >
            {atualizando ? "Atualizando…" : "Atualizar painel"}
          </button>
        </div>
        <p id="explica-parada" className="muted">
          Parar encerra o agente de cada tarefa (SIGTERM e, se preciso, SIGKILL) e trava a
          tarefa para não ser reenviada. O gateway, este painel e os serviços continuam no ar.
        </p>

        {previa && aguardandoParada && (
          <section className="cartao" data-estado="aviso" aria-labelledby="titulo-previa">
            <h3 id="titulo-previa">Seriam paradas ({previa.alvos.length})</h3>
            {previa.alvos.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>Nada no momento.</p>
            ) : (
              <ul className="tarefas">
                {previa.alvos.map((a) => (
                  <li key={`${a.tipo}-${a.nome}`}>
                    <span className="status">{a.tipo}</span>
                    <span>{a.nome}</span>
                  </li>
                ))}
              </ul>
            )}
            {previa.avisos.map((a) => (
              <p key={a} className="muted" style={{ margin: "var(--xs) 0 0" }}>
                {a}
              </p>
            ))}
          </section>
        )}

        {children}

        <h2 id="tarefas" tabIndex={-1}>Tarefas ({painel.tarefas.length})</h2>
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
                <span className="titulo-tarefa">{t.titulo}</span>
                {t.status === "blocked" ? (
                  <button
                    type="button"
                    className="botao botao-mini"
                    onClick={() => void executa("retomar", [t.id])}
                    disabled={ocupado}
                    aria-label={`Retomar tarefa: ${t.titulo}`}
                  >
                    Retomar
                  </button>
                ) : t.status === "done" ? null : (
                  <button
                    type="button"
                    className="botao botao-mini botao-perigo"
                    onClick={() => void executa("parar", [t.id])}
                    disabled={ocupado}
                    aria-label={`Parar tarefa: ${t.titulo}`}
                  >
                    Parar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <h2 id="sistema" tabIndex={-1}>Sistema</h2>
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
