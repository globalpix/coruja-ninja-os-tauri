import test from "node:test";
import assert from "node:assert/strict";
import { confirmaPorVoz, negaPorVoz } from "../lib/confirma-voz.ts";

test("confirma com o que a pessoa fala de verdade", () => {
  for (const dito of [
    "pode parar",
    "parar tudo",
    "PÁRA",
    "confirmo",
    "sim, pode",
    "manda ver, para tudo",
  ]) {
    assert.equal(confirmaPorVoz(dito), true, dito);
  }
});

test("nega vence a confirmação", () => {
  for (const dito of ["não pare", "nao para", "cancelar", "espera", "não, deixa"]) {
    assert.equal(negaPorVoz(dito), true, dito);
    assert.equal(confirmaPorVoz(dito), false, dito);
  }
});

test("frase sem palavra de comando não confirma nem nega", () => {
  for (const dito of ["", "tudo bem obrigado", "o painel está parado", "vamos partir"]) {
    assert.equal(confirmaPorVoz(dito), false, dito);
    assert.equal(negaPorVoz(dito), false, dito);
  }
});
