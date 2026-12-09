// Prova do porteiro sem Supabase e sem túnel: uma casa falsa responde no
// lugar do painel e do /auth/v1/user. O que se mede aqui é o contrato:
// quem entra, o que passa, o que é barrado e o que o telefone recebe quando
// a casa está fora do ar.
//
//   deno test --allow-net --allow-env supabase/functions/porteiro/index_test.ts

let visto: { caminho: string; cookie: string; tipo: string } | null = null;

Deno.test("porteiro do Coruja", async (t) => {
  // O servidor falso nasce dentro do teste: criado no topo do arquivo, o
  // sanitizador do `deno test` o fecha antes do primeiro caso rodar.
  const casa = Deno.serve({ port: 0, hostname: "127.0.0.1", handler: (pedido) => {
    const url = new URL(pedido.url);
    if (url.pathname === "/auth/v1/user") {
      return pedido.headers.get("authorization") === "Bearer bom"
        ? Response.json({ id: "usuario-de-teste" })
        : Response.json({ erro: "sem sessão" }, { status: 401 });
    }
    visto = {
      caminho: url.pathname + url.search,
      cookie: pedido.headers.get("cookie") ?? "",
      tipo: pedido.headers.get("content-type") ?? "",
    };
    if (url.pathname === "/api/painel") return Response.json({ servicos: [], tarefas: [] });
    if (url.pathname === "/api/voz" && pedido.method === "POST") return Response.json({ id: "abc" }, { status: 202 });
    return Response.json({ erro: "rota falsa" }, { status: 404 });
  } });
  const BASE = `http://127.0.0.1:${casa.addr.port}`;

  Deno.env.set("CORUJA_CASA", BASE);
  Deno.env.set("CORUJA_SEGREDO", "s3gredo");
  Deno.env.set("SUPABASE_URL", BASE);
  Deno.env.set("SUPABASE_ANON_KEY", "anon");
  const { default: porteiro } = await import("./index.ts");

  const chama = (caminho: string, init: RequestInit = {}) =>
    porteiro.fetch(new Request(`https://x.supabase.co/functions/v1/porteiro/${caminho}`, init));
  const comUsuario = (caminho: string, init: RequestInit = {}) =>
    chama(caminho, { ...init, headers: { ...(init.headers ?? {}), authorization: "Bearer bom" } });

  await t.step("sem token não entra", async () => {
    const r = await chama("painel");
    if (r.status !== 401) throw new Error(`esperava 401, veio ${r.status}`);
  });

  await t.step("chave anônima (JWT válido, sem usuário) não entra", async () => {
    const r = await chama("painel", { headers: { authorization: "Bearer anon" } });
    if (r.status !== 401) throw new Error(`esperava 401, veio ${r.status}`);
  });

  await t.step("caminho fora da lista é 403 — Parar tudo fica só na casa", async () => {
    const r = await comUsuario("parar", { method: "POST", body: "{}" });
    if (r.status !== 403) throw new Error(`esperava 403, veio ${r.status}`);
    const m = await comUsuario("painel", { method: "POST", body: "{}" });
    if (m.status !== 405) throw new Error(`esperava 405, veio ${m.status}`);
  });

  await t.step("leitura do painel passa e volta igual", async () => {
    const r = await comUsuario("painel");
    if (r.status !== 200) throw new Error(`esperava 200, veio ${r.status}`);
    const corpo = await r.json();
    if (!Array.isArray(corpo.servicos)) throw new Error("corpo não veio da casa");
    if (visto?.cookie !== "coruja=s3gredo") throw new Error(`cookie da casa não foi injetado: ${visto?.cookie}`);
  });

  await t.step("áudio vai em fluxo, com a fechadura da casca", async () => {
    const forma = new FormData();
    forma.append("audio", new Blob([new Uint8Array([1, 2, 3])], { type: "audio/m4a" }), "fala.m4a");
    const r = await comUsuario("voz", { method: "POST", body: forma });
    if (r.status !== 202) throw new Error(`esperava 202, veio ${r.status}`);
    if ((await r.json()).id !== "abc") throw new Error("id da casa não voltou");
    if (visto?.caminho !== "/api/voz") throw new Error(`caminho errado: ${visto?.caminho}`);
    if (!visto?.tipo.startsWith("multipart/form-data")) throw new Error(`tipo perdido: ${visto?.tipo}`);
  });

  await t.step("consulta da transcrição preserva o id", async () => {
    const r = await comUsuario("voz?id=abc");
    if (visto?.caminho !== "/api/voz?id=abc") throw new Error(`consulta perdida: ${visto?.caminho}`);
    if (r.status !== 404) throw new Error("a casa falsa devia responder 404 aqui");
  });

  await t.step("áudio acima de 20 MB é recusado antes de sair", async () => {
    const grande = new Uint8Array(21 * 1024 * 1024);
    visto = null;
    const r = await comUsuario("voz", { method: "POST", body: grande });
    if (r.status !== 413) throw new Error(`esperava 413, veio ${r.status}`);
    if (visto) throw new Error("o áudio grande saiu para a casa");
  });

  await t.step("casa desligada vira 503 honesto", async () => {
    Deno.env.set("CORUJA_CASA", "http://127.0.0.1:9"); // porta fechada
    const { default: outro } = await import("./index.ts?casa=morta");
    const r = await outro.fetch(
      new Request("https://x.supabase.co/functions/v1/porteiro/painel", { headers: { authorization: "Bearer bom" } }),
    );
    const corpo = await r.json();
    if (r.status !== 503) throw new Error(`esperava 503, veio ${r.status}`);
    if (!String(corpo.erro).includes("desligada")) throw new Error(`mensagem sem verdade: ${corpo.erro}`);
  });

  await casa.shutdown();
});
