import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE_SB = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Porteiro do painel: sem sessão, toda página cai em /entrar.
 *
 * Sem as duas variáveis do Supabase o middleware não faz nada — modo local,
 * como era antes. É o que mantém o painel de pé numa máquina sem login.
 *
 * shortcut: a API (/api/*) fica de fora do porteiro, porque o app do celular
 * chama sem cookie; protegê-la é card próprio.
 */
export async function middleware(pedido: NextRequest) {
  if (!URL_SB || !CHAVE_SB) return NextResponse.next();

  // x-caminho: o layout usa para saber se está na tela de entrada.
  const cabecalhos = new Headers(pedido.headers);
  cabecalhos.set("x-caminho", pedido.nextUrl.pathname);

  let resposta = NextResponse.next({ request: { headers: cabecalhos } });

  const sb = createServerClient(URL_SB, CHAVE_SB, {
    cookies: {
      getAll: () => pedido.cookies.getAll(),
      setAll: (novos) => {
        novos.forEach(({ name, value }) => pedido.cookies.set(name, value));
        resposta = NextResponse.next({ request: { headers: cabecalhos } });
        novos.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
      },
    },
  });

  // getUser (e não getSession) porque valida o token no servidor de auth.
  const {
    data: { user },
  } = await sb.auth.getUser();

  const caminho = pedido.nextUrl.pathname;
  const naEntrada = caminho.startsWith("/entrar");

  if (!user && !naEntrada) {
    const destino = pedido.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = caminho === "/" ? "" : `?de=${encodeURIComponent(caminho)}`;
    return NextResponse.redirect(destino);
  }

  if (user && naEntrada) {
    const destino = pedido.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return resposta;
}

export const config = {
  // Fora: estáticos, ícone e a API (ver shortcut acima).
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icone.svg|manifest.webmanifest).*)"],
};
