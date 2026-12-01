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

// Uma tecla por coluna, documentada na tela. Alt em vez de Ctrl: Ctrl+1..5
// troca de aba no navegador. Ordem = ordem de leitura das regiões.
const REGIOES = [
  { tecla: "1", id: "atalhos", nome: "barra de ícones" },
  { tecla: "2", id: "navegacao", nome: "navegação" },
  { tecla: "3", id: "conteudo", nome: "conversa" },
  { tecla: "4", id: "registro", nome: "registro" },
  { tecla: "5", id: "contexto", nome: "contexto" },
];

const ALTURA_MIN = 120;
const ALTURA_MAX = 600;
const ALTURA_PASSO = 60;

type Linha = { hora: string; texto: string };

function horaLocal(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function horaAgora(): string {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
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
  const [registro, setRegistro] = useState<Linha[]>([]);
  const [altura, setAltura] = useState(240);
  const [recolhido, setRecolhido] = useState(false);
  const [previa, setPrevia] = useState<{ alvos: { tipo: string; nome: string }[]; avisos: string[] } | null>(null);
  const botaoParar = useRef<HTMLButtonElement>(null);

  // O registro é a memória do que o painel fez: mais novo no topo, sem rolagem
  // automática e sem precisar de estado de servidor.
  const anota = useCallback((texto: string) => {
    setRegistro((r) => [{ hora: horaAgora(), texto }, ...r].slice(0, 200));
  }, []);

  const anuncio = registro[0]?.texto ?? "";

  const recarregar = useCallback(async () => {
    setAtualizando(true);
    try {
      const resp = await fetch("/api/painel", { cache: "no-store" });
      if (!resp.ok) throw new Error(String(resp.status));
      const novo = (await resp.json()) as Painel;
      setPainel(novo);
      anota(
        `Painel atualizado às ${horaLocal(novo.verificadoEm)}. ` +
          `${novo.resumo.erro} serviços quebrados, ${novo.resumo.aviso} em atenção.`,
      );
    } catch {
      anota("Não consegui atualizar o painel.");
    } finally {
      setAtualizando(false);
    }
  }, [anota]);

  // Escape cancela a parada — quem aperta por engano consegue voltar.
  useEffect(() => {
    if (!aguardandoParada) return;
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAguardandoParada(false);
        anota("Parada cancelada.");
        botaoParar.current?.focus();
      }
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [aguardandoParada, anota]);

  // Alt+1..5 move o foco para a coluna. Sem isso, cinco colunas custam até 9
  // tabs para atravessar.
  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const regiao = REGIOES.find(
        (r) => e.code === `Digit${r.tecla}` || e.key === r.tecla,
      );
      if (!regiao) return;
      const alvo = document.getElementById(regiao.id);
      if (!alvo) return;
      e.preventDefault();
      alvo.focus();
      anota(`Foco na região: ${regiao.nome}.`);
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [anota]);

  // Altura do registro e coluna de contexto ficam salvas: quem ajusta uma vez
  // não ajusta de novo a cada abertura.
  useEffect(() => {
    const salva = Number(window.localStorage.getItem("coruja-registro-altura"));
    if (salva >= ALTURA_MIN && salva <= ALTURA_MAX) setAltura(salva);
    setRecolhido(window.localStorage.getItem("coruja-contexto") === "recolhido");
  }, []);

  const mudaAltura = (delta: number) => {
    setAltura((a) => {
      const nova = Math.min(ALTURA_MAX, Math.max(ALTURA_MIN, a + delta));
      window.localStorage.setItem("coruja-registro-altura", String(nova));
      return nova;
    });
  };

  const alternaContexto = () => {
    setRecolhido((v) => {
      const novo = !v;
      window.localStorage.setItem("coruja-contexto", novo ? "recolhido" : "aberto");
      return novo;
    });
  };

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
        anota(
          `${feitas} de ${dados.resultados.length} tarefas ${acao === "parar" ? "paradas" : "retomadas"}.` +
            (falhas.length ? ` Falhou em: ${falhas.map((f) => f.id).join(", ")}.` : ""),
        );
      } catch (erro) {
        anota(`Não consegui ${acao === "parar" ? "parar" : "retomar"}: ${String(erro)}`);
      } finally {
        setOcupado(false);
      }
    },
    [recarregar, anota],
  );

  const paraTudo = async () => {
    if (!aguardandoParada) {
      setAguardandoParada(true);
      anota("Buscando o que seria parado. Escape cancela.");
      try {
        const resp = await fetch("/api/parar", { method: "POST" });
        const dados = await resp.json();
        setPrevia({ alvos: dados.alvos ?? [], avisos: dados.avisos ?? [] });
        anota(
          `Confirmar: ${dados.alvos?.length ?? 0} tarefas seriam paradas. ` +
            "Aperte de novo para parar de verdade, ou Escape para cancelar.",
        );
      } catch {
        anota("Não consegui listar o que seria parado.");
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
      anota(
        resultados.length === 0
          ? "Nada estava rodando. Nenhum agente foi parado."
          : `${resultados.length - falhas.length} de ${resultados.length} tarefas paradas e travadas.` +
              (falhas.length ? ` Falhou em: ${falhas.map((f) => f.id).join(", ")}.` : ""),
      );
    } catch {
      anota("Não consegui parar as tarefas.");
    } finally {
      setOcupado(false);
    }
  };

  const temErro = painel.resumo.erro > 0;

  return (
    <>
      {/* Coluna 3: o meio. Chat em cima (rola), registro embaixo (altura fixa). */}
      <main id="conteudo" tabIndex={-1} aria-labelledby="inicio">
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

        <p className="muted atalhos" id="ajuda-regioes">
          Regiões: <kbd>Alt+1</kbd> ícones · <kbd>Alt+2</kbd> navegação ·{" "}
          <kbd>Alt+3</kbd> conversa · <kbd>Alt+4</kbd> registro · <kbd>Alt+5</kbd> contexto
        </p>

        <div className="area-conversa">{children}</div>

        <section
          id="registro"
          className="registro"
          tabIndex={-1}
          aria-labelledby="titulo-registro"
          style={{ height: altura }}
        >
          <div className="registro-topo">
            <h2 id="titulo-registro">Registro do painel</h2>
            <div className="registro-botoes">
              <button
                type="button"
                className="botao botao-mini"
                onClick={() => mudaAltura(-ALTURA_PASSO)}
                disabled={altura <= ALTURA_MIN}
                aria-label="Diminuir a altura do registro"
              >
                Menor
              </button>
              <button
                type="button"
                className="botao botao-mini"
                onClick={() => mudaAltura(ALTURA_PASSO)}
                disabled={altura >= ALTURA_MAX}
                aria-label="Aumentar a altura do registro"
              >
                Maior
              </button>
            </div>
          </div>
          <ol className="registro-linhas" tabIndex={0} aria-label="Linhas do registro">
            {registro.length === 0 ? (
              <li className="muted">Sem eventos ainda.</li>
            ) : (
              registro.map((l, i) => (
                <li key={`${l.hora}-${i}`}>
                  {l.hora} — {l.texto}
                </li>
              ))
            )}
          </ol>
        </section>

        <div aria-live="polite" className="oculto-visual">
          {anuncio}
        </div>
      </main>

      {/* Coluna 4: contexto. Recolhe para uma faixa e o estado fica salvo. */}
      <aside
        id="contexto"
        tabIndex={-1}
        aria-labelledby="titulo-contexto"
        data-recolhido={recolhido ? "sim" : "nao"}
      >
        <div className="contexto-topo">
          <h2 id="titulo-contexto" className={recolhido ? "oculto-visual" : undefined}>
            Contexto
          </h2>
          <button
            type="button"
            className="botao botao-mini"
            onClick={alternaContexto}
            aria-expanded={!recolhido}
            aria-controls="contexto-corpo"
          >
            {recolhido ? "Mostrar" : "Recolher"}
          </button>
        </div>

        <div id="contexto-corpo" className="contexto-corpo" hidden={recolhido}>
          <div style={{ display: "flex", gap: "var(--xs)", flexWrap: "wrap" }}>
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
              {atualizando ? "Atualizando…" : "Atualizar"}
            </button>
          </div>
          <p id="explica-parada" className="muted" style={{ margin: 0 }}>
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

          <h2 id="tarefas" tabIndex={-1}>
            Tarefas ({painel.tarefas.length})
          </h2>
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

          <p className="muted" style={{ margin: 0 }}>
            Verificado às {horaLocal(painel.verificadoEm)}. Os dados vêm do Docker, do systemd
            e do Git desta máquina.
          </p>
        </div>
      </aside>
    </>
  );
}
