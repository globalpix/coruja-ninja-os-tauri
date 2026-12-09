// Porteiro do Coruja no edge (Supabase Edge Function).
//
// O telefone recebe uma URL fixa; a casa (túnel para o painel) nunca aparece
// no cliente. O segredo da casa vive só aqui, como secret do projeto.
//
// Contrato (o que o app pode chamar):
//   /porteiro/painel        GET
//   /porteiro/major         POST  { pergunta }        -> { resposta, ms }
//   /porteiro/voz           POST  multipart `audio`  -> { id } e depois GET ?id=
//   /porteiro/link          POST  { link }
// Qualquer outro caminho é 403: /api/parar (Parar tudo) fica só na casa.
//
// A identidade é conferida em duas camadas: o runtime do Supabase já recusa
// JWT inválido (verify_jwt), e aqui a chave anônima — que é pública — não passa,
// porque só um usuário logado responde 200 em /auth/v1/user.

const CASA = (Deno.env.get("CORUJA_CASA") ?? "").replace(/\/+$/, "");
const SEGREDO = Deno.env.get("CORUJA_SEGREDO") ?? "";
const SB = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";

const ROTAS: Record<string, string[]> = {
  painel: ["GET"],
  major: ["POST"],
  voz: ["GET", "POST"],
  link: ["POST"],
};

const LIMITE = 20 * 1024 * 1024; // mesmo teto da rota: um áudio de fala não passa disso
const TETO_MS = 120_000; // o plano do Supabase corta em 150 s; margem para responder honestamente

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

function json(corpo: unknown, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
  });
}

async function usuarioValido(pedido: Request): Promise<boolean> {
  const auth = pedido.headers.get("authorization") ?? "";
  if (!/^Bearer\s+\S+$/i.test(auth) || !SB) return false;
  try {
    const r = await fetch(`${SB}/auth/v1/user`, {
      headers: { Authorization: auth, apikey: ANON },
      signal: AbortSignal.timeout(8000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export default {
  async fetch(pedido: Request): Promise<Response> {
    if (pedido.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    // O gateway entrega /functions/v1/porteiro/<resto>; o teste local entrega /porteiro/<resto>.
    const caminho = new URL(pedido.url).pathname;
    const resto = caminho.split("/porteiro")[1]?.replace(/^\/+/, "") ?? "";
    const [nome, ...cauda] = resto.split("/");
    const consulta = new URL(pedido.url).search;

    if (!nome) return json({ ok: true, casa: CASA ? "ligada" : "sem endereço" }, 200);

    const metodos = ROTAS[nome];
    if (!metodos) return json({ erro: "Caminho fora do porteiro." }, 403);
    if (!metodos.includes(pedido.method)) return json({ erro: "Método não permitido." }, 405);

    // Caminho rápido pelo tamanho declarado; quem envia em fluxo é barrado enquanto passa.
    const tamanho = Number(pedido.headers.get("content-length") ?? "");
    if (Number.isFinite(tamanho) && tamanho > LIMITE) return json({ erro: "Áudio muito grande (máximo 20 MB)." }, 413);

    if (!(await usuarioValido(pedido))) return json({ erro: "Entre no Coruja para falar com ele." }, 401);
    if (!CASA) return json({ erro: "O porteiro está sem o endereço da casa." }, 500);

    const cabecalhos: Record<string, string> = { "cache-control": "no-store" };
    const tipo = pedido.headers.get("content-type");
    if (tipo) cabecalhos["content-type"] = tipo;
    if (SEGREDO) cabecalhos["cookie"] = `coruja=${SEGREDO}`; // a fechadura do proxy da casca

    let estourou = false;
    let conta = 0;
    // O corpo vai em fluxo (nada de carregar 20 MB na memória do edge), e o teto
    // é aplicado pedaço por pedaço — inclusive quando o cliente não declara tamanho.
    const corpo = pedido.method === "GET" || !pedido.body ? undefined : pedido.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(pedaco, controle) {
          if ((conta += pedaco.byteLength) > LIMITE) {
            estourou = true;
            controle.error(new Error("áudio grande demais"));
          } else {
            controle.enqueue(pedaco);
          }
        },
      }),
    );

    try {
      const resposta = await fetch(`${CASA}/api/${nome}${cauda.length ? "/" + cauda.join("/") : ""}${consulta}`, {
        method: pedido.method,
        headers: cabecalhos,
        body: corpo,
        signal: AbortSignal.timeout(TETO_MS),
        ...(corpo ? { duplex: "half" } : {}),
      } as RequestInit);

      return new Response(resposta.body, {
        status: resposta.status,
        headers: {
          "content-type": resposta.headers.get("content-type") ?? "application/json",
          "cache-control": "no-store",
          ...CORS,
        },
      });
    } catch (e) {
      if (estourou) return json({ erro: "Áudio muito grande (máximo 20 MB)." }, 413);
      const demorou = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return json(
        demorou
          ? { erro: "O Coruja demorou demais para responder." }
          : { erro: "A casa do Coruja não respondeu: ela pode estar desligada." },
        demorou ? 504 : 503,
      );
    }
  },
};
