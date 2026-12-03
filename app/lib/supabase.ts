import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Sem as duas variáveis o painel roda em modo local, sem login: é assim que ele
// funciona hoje na LAN, e ligar o Supabase não pode quebrar quem já usa.
export function autenticacaoLigada(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

// Cliente de servidor com os cookies da requisição: é ele que enxerga o usuário
// logado, e o RLS do Postgres recebe o token dele — não a chave anônima solta.
export async function clienteServidor() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (novos) => {
          try {
            novos.forEach(({ name, value, options }) => jar.set(name, value, options));
          } catch {
            // Server Component não pode escrever cookie; o middleware já renovou a sessão.
          }
        },
      },
    },
  );
}
