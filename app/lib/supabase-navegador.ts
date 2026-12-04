"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Cliente do navegador, um só por aba: o @supabase/ssr avisa quando nascem
// vários, e cada um sobrescreveria o cookie do outro. Guarda a sessão em cookie
// (não em localStorage) para o middleware do Next conseguir lê-la.
//
// Fica em arquivo separado de lib/supabase.ts de propósito: aquele importa
// next/headers, que não existe no navegador.
let cliente: SupabaseClient | null = null;

export function clienteNavegador(): SupabaseClient {
  cliente ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  );
  return cliente;
}
