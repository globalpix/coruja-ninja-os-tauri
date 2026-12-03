/**
 * As duas decisões do modo telefone que não precisam de tela nem de aparelho:
 * quando a pessoa acabou de falar e o que vai junto na pergunta para a conversa
 * não recomeçar do zero a cada fala. Puro de propósito: `npm test` roda isto.
 */

/** Medidor do celular em dB: fala fica entre -30 e -10; sala quieta, abaixo de -50. */
export const LIMIAR_DB = -40;
/** Depois de ouvir voz, este tanto de silêncio fecha o turno. */
export const SILENCIO_MS = 1200;
/** Ninguém falou desde que a escuta abriu: encerra a ligação em vez de gravar vazio. */
export const SEM_FALA_MS = 15_000;
/** Teto de um turno: quem fala sem parar é cortado aqui, e o áudio vai assim. */
export const TURNO_MAX_MS = 30_000;
/** Aparelho sem medidor (web e parte do Android): o turno fecha por tempo. */
export const TURNO_SEM_MEDIDOR_MS = 15_000;

export type Escuta = { inicio: number; ultimaFala: number | null };

/** "silencio" e "longo" têm áudio para mandar; "mudo" quer dizer que a ligação acabou. */
export type Fim = "silencio" | "longo" | "mudo";

/** Marca a fala quando o nível passa do limiar. */
export function mede(e: Escuta, agora: number, db: number | undefined): Escuta {
  return typeof db === "number" && db >= LIMIAR_DB
    ? { inicio: e.inicio, ultimaFala: agora }
    : e;
}

/**
 * Sem medidor não dá para ouvir silêncio, então o turno fecha em
 * TURNO_SEM_MEDIDOR_MS e o áudio vai do mesmo jeito — a ligação não morre.
 */
export function decideFim(e: Escuta, agora: number, comMedidor: boolean): Fim | null {
  const decorrido = agora - e.inicio;
  if (!comMedidor) return decorrido >= TURNO_SEM_MEDIDOR_MS ? "silencio" : null;
  if (e.ultimaFala === null) return decorrido >= SEM_FALA_MS ? "mudo" : null;
  if (agora - e.ultimaFala >= SILENCIO_MS) return "silencio";
  return decorrido >= TURNO_MAX_MS ? "longo" : null;
}

export type Troca = { pergunta: string; resposta: string };

/** Quantas trocas viajam junto: contexto curto, turno mais rápido. */
export const HISTORICO_MAX = 2;
/** Resposta antiga entra cortada: o que importa é o assunto, não o texto inteiro. */
export const CORTE_RESPOSTA = 400;
/** /api/major recusa acima disso. */
export const LIMITE_PERGUNTA = 4000;

/** A rota manda uma mensagem só: a conversa anterior viaja dentro dela. */
export function montaPergunta(trocas: Troca[], frase: string): string {
  if (!trocas.length) return frase;
  const corpo = trocas
    .map(
      (t) =>
        `Eu perguntei: ${t.pergunta}\nVocê respondeu: ${t.resposta.slice(0, CORTE_RESPOSTA)}`,
    )
    .join("\n\n");
  const texto = `Conversa de voz em andamento, continua daqui:\n${corpo}\n\nAgora eu digo: ${frase}`;
  return texto.length > LIMITE_PERGUNTA ? frase : texto;
}
