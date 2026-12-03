import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  BASE_PADRAO,
  enderecoValido,
  lePainel,
  mandaLink,
  mandaVoz,
  normalizaBase,
  pergunta,
  resumeEmVoz,
} from "../lib/api.ts";

// Os testes falam com o painel local, não com a tailnet (o WSL não resolve o nome).
const BASE = process.env.CORUJA_PAINEL ?? "http://127.0.0.1:3901";

test("normalizaBase aceita as formas que a pessoa digita", () => {
  assert.equal(normalizaBase(""), BASE_PADRAO);
  assert.equal(normalizaBase("  http://127.0.0.1:3901/  "), "http://127.0.0.1:3901");
  assert.equal(normalizaBase("192.168.0.10:3901"), "http://192.168.0.10:3901");
  assert.equal(normalizaBase("https://coruja.local"), "https://coruja.local");
  assert.equal(normalizaBase("isso não é endereço"), BASE_PADRAO);
});

test("enderecoValido recusa o que não é endereço", () => {
  assert.equal(enderecoValido("192.168.0.10:3901"), true);
  assert.equal(enderecoValido("https://coruja.local"), true);
  assert.equal(enderecoValido(""), false);
  assert.equal(enderecoValido("nada aqui"), false);
});

test("resumeEmVoz diz o que interessa de ouvido", () => {
  const frase = resumeEmVoz({
    servicos: [
      { id: "honcho", nome: "Honcho", estado: "ok" },
      { id: "gbrain", nome: "gbrain", estado: "ok" },
    ],
    tarefas: [
      { id: "a", titulo: "A", status: "running" },
      { id: "b", titulo: "B", status: "blocked" },
      { id: "c", titulo: "C", status: "done" },
    ],
    memoria: { horasDesdeSync: 0.5 },
  });
  assert.match(frase, /Todos os 2 serviços estão no ar/);
  assert.match(frase, /1 tarefa rodando/);
  assert.match(frase, /1 travada/);
  assert.match(frase, /menos de uma hora/);
});

test("resumeEmVoz nomeia o serviço fora do ar", () => {
  const frase = resumeEmVoz({
    servicos: [
      { id: "honcho", nome: "Honcho", estado: "ok" },
      { id: "gateway", nome: "Gateway", estado: "erro" },
    ],
  });
  assert.match(frase, /Fora do ar: Gateway/);
});

test("o painel responde de verdade em /api/painel", async (t) => {
  try {
    await lePainel(BASE);
  } catch {
    t.skip(`painel não está em ${BASE}; pulei os testes de rede`);
    return;
  }
  const painel = await lePainel(BASE);
  assert.ok(Array.isArray(painel.servicos), "esperava servicos[]");
  assert.ok(painel.servicos!.length > 0);
});

test("/api/link classifica YouTube e recusa rede interna", async (t) => {
  try {
    await lePainel(BASE);
  } catch {
    t.skip(`painel não está em ${BASE}`);
    return;
  }
  const yt = await mandaLink(BASE, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(yt.tipo, "youtube");
  assert.equal(yt.host, "youtube.com");

  await assert.rejects(() => mandaLink(BASE, "http://192.168.0.1/x"), /rede interna/i);
  await assert.rejects(() => mandaLink(BASE, "nada disso"), /link/i);
});

// Custa um turno do agente: só roda quando alguém pede.
test("um turno de verdade em /api/major", { skip: !process.env.CORUJA_E2E_LLM }, async () => {
  const r = await pergunta(BASE, "responda só: ok");
  assert.ok(r.resposta.length > 0);
});

test("/api/voz recusa áudio vazio", async (t) => {
  try {
    await lePainel(BASE);
  } catch {
    t.skip(`painel não está em ${BASE}`);
    return;
  }
  await assert.rejects(() => mandaVoz(BASE, new Blob([])), /vazio/i);
});

// Whisper local leva ~30 s por áudio: só roda com um arquivo apontado.
test("áudio vira texto em /api/voz", { skip: !process.env.CORUJA_E2E_VOZ }, async () => {
  const bytes = await readFile(process.env.CORUJA_E2E_VOZ!);
  const frase = await mandaVoz(BASE, new Blob([bytes], { type: "audio/ogg" }), "fala.ogg");
  assert.ok(frase.length > 0, "esperava texto transcrito");
});
