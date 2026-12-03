import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CORTE_RESPOSTA,
  LIMIAR_DB,
  decideFim,
  mede,
  montaPergunta,
  type Escuta,
} from "../lib/escuta.ts";

const inicio: Escuta = { inicio: 0, ultimaFala: null };

test("mede marca fala quando o nível passa do limiar", () => {
  const e = mede(inicio, 700, LIMIAR_DB + 5);
  assert.equal(e.ultimaFala, 700);
  assert.equal(mede(e, 900, LIMIAR_DB - 20).ultimaFala, 700);
  assert.equal(mede(e, 900, undefined).ultimaFala, 700);
});

test("silêncio depois da fala fecha o turno", () => {
  const e = mede(inicio, 1000, -20);
  assert.equal(decideFim(e, 1800, true), null);
  assert.equal(decideFim(e, 2200, true), "silencio");
});

test("fala contínua não é cortada pelo silêncio", () => {
  let e = mede(inicio, 1000, -20);
  for (let t = 1200; t <= 20_000; t += 1000) e = mede(e, t, -20);
  assert.equal(decideFim(e, 20_000, true), null);
});

test("quem fala sem parar é cortado no teto do turno", () => {
  const e = mede(inicio, 29_900, -20);
  assert.equal(decideFim(e, 30_000, true), "longo");
});

test("ninguém falou: a ligação encerra em vez de gravar o vazio", () => {
  assert.equal(decideFim(inicio, 14_000, true), null);
  assert.equal(decideFim(inicio, 15_000, true), "mudo");
});

test("sem medidor o turno fecha por tempo e o áudio vai", () => {
  assert.equal(decideFim(inicio, 14_000, false), null);
  assert.equal(decideFim(inicio, 15_000, false), "silencio");
});

test("a primeira pergunta vai crua", () => {
  assert.equal(montaPergunta([], "que horas são?"), "que horas são?");
});

test("as trocas anteriores viajam junto, cortadas", () => {
  const texto = montaPergunta(
    [
      { pergunta: "e o painel?", resposta: "x".repeat(CORTE_RESPOSTA + 50) },
      { pergunta: "e o gbrain?", resposta: "no ar" },
    ],
    "e o honcho?",
  );
  assert.match(texto, /Eu perguntei: e o painel\?/);
  assert.match(texto, /Eu perguntei: e o gbrain\?/);
  assert.ok(!texto.includes("x".repeat(CORTE_RESPOSTA + 1)));
  assert.match(texto, /Agora eu digo: e o honcho\?$/);
});

test("pergunta gigante vai sozinha: o histórico não empurra a rota acima de 4000", () => {
  const frase = "a".repeat(3990);
  assert.equal(montaPergunta([{ pergunta: "p", resposta: "r" }], frase), frase);
});
