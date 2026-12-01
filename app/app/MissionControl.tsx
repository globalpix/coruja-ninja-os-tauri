"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { Painel } from "@/lib/painel";
import { confirmaPorVoz, negaPorVoz } from "@/lib/confirma-voz";
import Inicio from "./Inicio";

// A Web Speech API não está nos tipos do lib.dom (só existe com prefixo webkit).
type Escuta = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
};
type ConstrutorEscuta = new () => Escuta;

function construtorEscuta(): ConstrutorEscuta | undefined {
  const janela = window as unknown as {
    SpeechRecognition?: ConstrutorEscuta;
    webkitSpeechRecognition?: ConstrutorEscuta;
  };
  return janela.SpeechRecognition ?? janela.webkitSpeechRecognition;
}

function falar(texto: string): boolean {
  if (!("speechSynthesis" in window)) return false;
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = "pt-BR";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(fala);
  return true;
}

const ESCUTA_MS = 20000;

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
  { tecla: "3", id: "conversa", nome: "conversa" },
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
  const [altura, setAltura] = useState(120);
  const [recolhido, setRecolhido] = useState(false);
  // A conversa é região própria e fecha por padrão: a primeira tela é do Início.
  const [conversaRecolhida, setConversaRecolhida] = useState(true);
  const [previa, setPrevia] = useState<{ alvos: { tipo: string; nome: string }[]; avisos: string[] } | null>(null);
  const botaoParar = useRef<HTMLButtonElement>(null);
  const escuta = useRef<Escuta | null>(null);
  const relogioVoz = useRef<number | null>(null);
  const [voz, setVoz] = useState<"calada" | "ouvindo" | "sem-voz" | "sem-resposta">("calada");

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

  // "Parar tudo" só vale depois de uma confirmação. A voz repete a prévia em
  // áudio e escuta "pode parar" (ou "cancelar"); o teclado continua valendo.
  const fechaMic = useCallback(() => {
    if (relogioVoz.current !== null) {
      window.clearTimeout(relogioVoz.current);
      relogioVoz.current = null;
    }
    escuta.current?.abort();
    escuta.current = null;
  }, []);

  const cancela = useCallback(() => {
    fechaMic();
    setVoz("calada");
    setAguardandoParada(false);
    anota("Parada cancelada.");
    botaoParar.current?.focus();
  }, [anota, fechaMic]);

  const confirmaTudo = useCallback(async () => {
    fechaMic();
    setVoz("calada");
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
  }, [recarregar, anota, fechaMic]);

  const ouveConfirmacao = useCallback(
    (quantos: number) => {
      const semAlvo = quantos === 0;
      falar(
        semAlvo
          ? "Nada está rodando. Diga cancelar para fechar."
          : `${quantos} ${quantos === 1 ? "tarefa será parada" : "tarefas serão paradas"}. Diga pode parar para confirmar, ou cancelar.`,
      );

      const Ctor = construtorEscuta();
      if (!Ctor) {
        setVoz("sem-voz");
        anota("Este navegador não escuta voz. Aperte Confirmar de novo, ou Escape.");
        return;
      }

      fechaMic();
      const nova = new Ctor();
      nova.lang = "pt-BR";
      nova.interimResults = true;
      nova.maxAlternatives = 1;
      nova.continuous = true;
      nova.onresult = (evento) => {
        const dito = Array.from(
          { length: evento.results.length },
          (_, i) => evento.results[i][0]?.transcript ?? "",
        ).join(" ");
        if (negaPorVoz(dito)) {
          cancela();
        } else if (confirmaPorVoz(dito)) {
          void confirmaTudo();
        }
      };
      nova.onerror = () => {
        fechaMic();
        setVoz("sem-voz");
        anota("Não consegui ouvir o microfone. Aperte Confirmar de novo, ou Escape.");
      };

      escuta.current = nova;
      try {
        nova.start();
        setVoz("ouvindo");
      } catch {
        fechaMic();
        setVoz("sem-voz");
        anota("O microfone não abriu. Aperte Confirmar de novo, ou Escape.");
        return;
      }

      relogioVoz.current = window.setTimeout(() => {
        fechaMic();
        setVoz("sem-resposta");
        anota("Não ouvi confirmação. Aperte Confirmar, ou Ouvir de novo.");
      }, ESCUTA_MS);
    },
    [anota, cancela, confirmaTudo, fechaMic],
  );

  useEffect(() => fechaMic, [fechaMic]);

  // Escape cancela a parada — quem aperta por engano consegue voltar.
  useEffect(() => {
    if (!aguardandoParada) return;
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancela();
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [aguardandoParada, cancela]);

  // Alt+1..5 move o foco para a coluna. Sem isso, cinco colunas custam até 9
  // tabs para atravessar. Alt+I e Alt+R estão na lista de atalhos do Início.
  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === "KeyR" || e.key.toLowerCase() === "r") {
        e.preventDefault();
        void recarregar();
        return;
      }
      if (e.code === "KeyI" || e.key.toLowerCase() === "i") {
        e.preventDefault();
        document.getElementById("dashboard")?.focus();
        anota("Foco na região: início.");
        return;
      }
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
  }, [anota, recarregar]);

  // Altura do registro e coluna de contexto ficam salvas: quem ajusta uma vez
  // não ajusta de novo a cada abertura.
  useEffect(() => {
    const salva = Number(window.localStorage.getItem("coruja-registro-altura"));
    if (salva >= ALTURA_MIN && salva <= ALTURA_MAX) setAltura(salva);
    setRecolhido(window.localStorage.getItem("coruja-contexto") === "recolhido");
    setConversaRecolhida(window.localStorage.getItem("coruja-conversa") !== "aberta");
  }, []);

  const alternaConversa = () => {
    setConversaRecolhida((v) => {
      const novo = !v;
      window.localStorage.setItem("coruja-conversa", novo ? "recolhida" : "aberta");
      return novo;
    });
  };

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
    if (aguardandoParada) {
      void confirmaTudo();
      return;
    }

    setAguardandoParada(true);
    anota("Buscando o que seria parado. Escape cancela.");
    falar("Buscando o que seria parado.");
    try {
      const resp = await fetch("/api/parar", { method: "POST" });
      const dados = await resp.json();
      setPrevia({ alvos: dados.alvos ?? [], avisos: dados.avisos ?? [] });
      const quantos = dados.alvos?.length ?? 0;
      anota(
        `Confirmar: ${quantos} tarefas seriam paradas. ` +
          "Diga “pode parar”, aperte de novo, ou Escape para cancelar.",
      );
      ouveConfirmacao(quantos);
    } catch {
      anota("Não consegui listar o que seria parado.");
    }
  };

  const temErro = painel.resumo.erro > 0;

  return (
    <>
      {/* Coluna 3: o meio. O Início é o conteúdo; conversa e registro são
          regiões próprias, cada uma com a sua rolagem. */}
      <main id="conteudo" tabIndex={-1} aria-labelledby="inicio">
        <div className="barra-topo">
          <h1 id="inicio" tabIndex={-1} style={{ margin: 0 }}>
            Coruja: Mission Control
          </h1>
          <span
            className="selo"
            role="status"
            data-estado={temErro ? "erro" : painel.resumo.aviso > 0 ? "aviso" : "ok"}
          >
            {temErro
              ? `${painel.resumo.erro} quebrado${painel.resumo.erro > 1 ? "s" : ""}`
              : painel.resumo.aviso > 0
                ? "atenção"
                : "tudo no ar"}
          </span>
        </div>

        <Inicio painel={painel} />

        <section
          id="conversa"
          className="conversa"
          tabIndex={-1}
          aria-labelledby="titulo-conversa"
          data-recolhido={conversaRecolhida ? "sim" : "nao"}
        >
          <div className="conversa-topo">
            <h2 id="titulo-conversa">Conversa</h2>
            <button
              type="button"
              className="botao botao-mini"
              onClick={alternaConversa}
              aria-expanded={!conversaRecolhida}
              aria-controls="conversa-corpo"
            >
              {conversaRecolhida ? "Mostrar" : "Recolher"}
            </button>
          </div>
          <div id="conversa-corpo" className="area-conversa" hidden={conversaRecolhida}>
            {children}
          </div>
        </section>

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
                  {l.hora}: {l.texto}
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
              {aguardandoParada ? "Confirmar (Escape cancela)" : "Parar tudo (destrutivo)"}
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

          {aguardandoParada && (
            <p
              className="muted"
              role="status"
              aria-live="polite"
              data-voz={voz}
              style={{ margin: 0 }}
            >
              {voz === "ouvindo"
                ? "Ouvindo: diga “pode parar” para confirmar, ou “cancelar”."
                : voz === "sem-voz"
                  ? "Sem voz neste navegador: aperte Confirmar de novo, ou Escape."
                  : voz === "sem-resposta"
                    ? "Não ouvi nada. Aperte Confirmar, ou Ouvir de novo."
                    : "Confirmando por voz…"}
            </p>
          )}

          {voz === "sem-resposta" && aguardandoParada && (
            <button
              type="button"
              className="botao botao-mini"
              onClick={() => ouveConfirmacao(previa?.alvos.length ?? 0)}
              aria-label="Ouvir a confirmação por voz de novo"
            >
              Ouvir de novo
            </button>
          )}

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
