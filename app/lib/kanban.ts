import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export type ColunaKanban = "captura" | "organizacao" | "reflexao" | "execucao";

export interface FichaTarefa {
  origem: string;
  porque: string;
  acertos: string;
  errosSolucao: string;
}

export interface CardKanban {
  id: string;
  titulo: string;
  coluna: ColunaKanban;
  ordem: number;
  ficha?: FichaTarefa;
  criadoEm: string;
  atualizadoEm: string;
}

export interface KanbanBoard {
  cards: CardKanban[];
}

const COLUNAS: ColunaKanban[] = ["captura", "organizacao", "reflexao", "execucao"];
const NOMES_COLUNAS: Record<ColunaKanban, string> = {
  captura: "Captura",
  organizacao: "Organização",
  reflexao: "Reflexão",
  execucao: "Execução",
};

async function clienteSupabase() {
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
            // Server Component não pode escrever cookie
          }
        },
      },
    }
  );
}

export async function leQuadro(): Promise<CardKanban[]> {
  const supabase = await clienteSupabase();
  const { data, error } = await supabase
    .from("kanban_cards")
    .select("*")
    .order("coluna", { ascending: true })
    .order("ordem", { ascending: true });

  if (error) {
    console.error("Erro ao ler quadro Kanban:", error);
    return [];
  }

  return (data ?? []) as CardKanban[];
}

export async function criaCard(card: Omit<CardKanban, "id" | "criadoEm" | "atualizadoEm">): Promise<CardKanban | null> {
  const supabase = await clienteSupabase();
  const agora = new Date().toISOString();
  const { data, error } = await supabase
    .from("kanban_cards")
    .insert({
      ...card,
      criado_em: agora,
      atualizado_em: agora,
    })
    .select()
    .single();

  if (error) {
    console.error("Erro ao criar card:", error);
    return null;
  }

  return data as CardKanban;
}

export async function atualizaCard(id: string, updates: Partial<CardKanban>): Promise<CardKanban | null> {
  const supabase = await clienteSupabase();
  const { data, error } = await supabase
    .from("kanban_cards")
    .update({
      ...updates,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Erro ao atualizar card:", error);
    return null;
  }

  return data as CardKanban;
}

export async function removeCard(id: string): Promise<boolean> {
  const supabase = await clienteSupabase();
  const { error } = await supabase.from("kanban_cards").delete().eq("id", id);

  if (error) {
    console.error("Erro ao remover card:", error);
    return false;
  }

  return true;
}

export async function reordenaCards(cards: CardKanban[]): Promise<boolean> {
  const supabase = await clienteSupabase();
  const agora = new Date().toISOString();

  for (const card of cards) {
    const { error } = await supabase
      .from("kanban_cards")
      .update({
        coluna: card.coluna,
        ordem: card.ordem,
        atualizado_em: agora,
      })
      .eq("id", card.id);

    if (error) {
      console.error("Erro ao reordenar card:", error);
      return false;
    }
  }

  return true;
}

export { COLUNAS, NOMES_COLUNAS };