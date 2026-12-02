import type { Painel } from "@/lib/painel";

// O painel responde sem clique; a palavra do estado vem antes da cor, e o selo
// muda de forma (sólido, tracejado, duplo) para quem não distingue cor.
const PALAVRA: Record<string, string> = { ok: "Sim", aviso: "Em parte", erro: "Não" };

function Linha({ estado, valor, texto }: { estado: string; valor: string; texto: string }) {
  return (
    <li>
      <span className="selo" data-estado={estado}>
        {valor}
      </span>
      <span>{texto}</span>
    </li>
  );
}

function horasDesde(horas: number | null): string {
  if (horas === null) return "sem dado";
  if (horas < 1) return `${Math.round(horas * 60)} min`;
  return `${horas.toFixed(1).replace(".", ",")} h`;
}

function duracao(segundos: number | null): string {
  if (segundos === null) return "sem medida";
  if (segundos < 60) return `${Math.round(segundos)} s`;
  const minutos = Math.floor(segundos / 60);
  return `${minutos} min ${Math.round(segundos - minutos * 60)} s`;
}

function nomePagina(caminho: string): string {
  return (caminho.split("/").pop() ?? caminho).replace(/\.md$/i, "");
}

/* O nome completo cabe na coluna de contexto; no cartão, o primeiro pedaço. */
function nomeCurto(nome: string): string {
  return nome.split(" (")[0];
}

/* Esqueleto com a FORMA do que vem: cinco cartões, três linhas cada. */
export function InicioEsqueleto() {
  return (
    <section className="dashboard" aria-hidden="true">
      <div className="grade">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="cartao" key={i}>
            <ul className="esqueleto">
              <li />
              <li />
              <li />
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Inicio({ painel }: { painel: Painel }) {
  const travadas = painel.tarefas.filter((t) => t.status === "blocked");
  const rodando = painel.tarefas.filter((t) => t.status === "running");
  const { memoria, ritmo } = painel;
  const syncVelho = memoria.horasDesdeSync === null || memoria.horasDesdeSync > 24;

  return (
    <section id="dashboard" className="dashboard" tabIndex={-1} aria-labelledby="titulo-inicio">
      <h2 id="titulo-inicio">Início</h2>

      {painel.resumo.erro > 0 && (
        <div className="regiao-erro" role="alert">
          <strong>Não consegui ler {painel.resumo.erro} fonte(s) de estado.</strong>{" "}
          Os números abaixo podem estar incompletos. O que aparece como{" "}
          <span className="selo" data-estado="erro">Não</span> é o que falhou.
          Atualize com Alt+R para tentar de novo.
        </div>
      )}

      <div className="grade">
        {/* 1. Quatro perguntas: Honcho? gbrain? cofre? gateway? */}
        <section className="cartao" aria-labelledby="painel-estado" data-perguntas="4">
          <h3 id="painel-estado">Estado agora</h3>
          <div className="cartao-dados">
            <ul className="estado-lista">
              {painel.servicos.map((s) => (
                <Linha key={s.id} estado={s.estado} valor={PALAVRA[s.estado]} texto={nomeCurto(s.nome)} />
              ))}
            </ul>
          </div>
        </section>

        {/* 2. Três perguntas: quantas travadas? quantas rodando? quais esperam você? */}
        <section
          className="cartao"
          data-estado={travadas.length > 0 ? "aviso" : undefined}
          aria-labelledby="painel-tarefas"
          data-perguntas="3"
        >
          <h3 id="painel-tarefas">Tarefas</h3>
          <div className="cartao-dados">
            <ul className="estado-lista">
              <Linha
                estado={travadas.length > 0 ? "aviso" : "ok"}
                valor={String(travadas.length)}
                texto="travadas"
              />
              <Linha estado="ok" valor={String(rodando.length)} texto="rodando" />
            </ul>
            <p className="muted nota">
              {travadas.length === 0
                ? "Nada esperando sua decisão."
                : `Espera: ${travadas[0].titulo}${travadas.length > 1 ? ` (+${travadas.length - 1})` : ""}`}
            </p>
          </div>
        </section>

        {/* 3. Três perguntas: quando foi o último sync? o que entrou hoje? o que é recente? */}
        <section className="cartao" aria-labelledby="painel-memoria" data-perguntas="3">
          <h3 id="painel-memoria">Memória</h3>
          <div className="cartao-dados">
            <ul className="estado-lista">
              <Linha
                estado={syncVelho ? "aviso" : "ok"}
                valor={horasDesde(memoria.horasDesdeSync)}
                texto="desde o sync"
              />
              <Linha
                estado="ok"
                valor={String(memoria.entraramHoje)}
                texto={memoria.entraramHoje === 1 ? "página hoje" : "páginas hoje"}
              />
            </ul>
            {memoria.paginasRecentes.length > 0 && (
              <p className="muted nota">Última: {nomePagina(memoria.paginasRecentes[0])}</p>
            )}
          </div>
        </section>

        {/* 4. Três perguntas: quantos turnos? quão rápido? quantos agentes vivos? */}
        <section className="cartao" aria-labelledby="painel-ritmo" data-perguntas="3">
          <h3 id="painel-ritmo">Custo e ritmo</h3>
          <div className="cartao-dados">
            <ul className="estado-lista">
              <Linha estado="ok" valor={String(ritmo.turnos)} texto="turnos" />
              <Linha estado="ok" valor={duracao(ritmo.mediaSegundos)} texto="resposta" />
            </ul>
            <p className="muted nota">
              {ritmo.custoUSD > 0
                ? `Custo: US$ ${ritmo.custoUSD.toFixed(2).replace(".", ",")}`
                : "Custo: US$ 0,00"}
            </p>
          </div>
        </section>

        {/* 5. Toda ação tem tecla, e a tecla está na tela. */}
        <section className="cartao" aria-labelledby="painel-atalhos" data-perguntas="7">
          <h3 id="painel-atalhos">Atalhos</h3>
          <div className="cartao-dados">
            <ul className="atalhos-lista">
              {[
                ["Alt+1", "ícones"],
                ["Alt+2", "navegação"],
                ["Alt+3", "conversa"],
                ["Alt+4", "registro"],
                ["Alt+5", "contexto"],
                ["Alt+I", "início"],
                ["Alt+R", "atualizar"],
              ].map(([tecla, acao]) => (
                <li key={tecla}>
                  <kbd>{tecla}</kbd> {acao}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </section>
  );
}
