import { NextResponse } from "next/server";
import { executaAcao, leTarefas } from "@/lib/painel";

export const dynamic = "force-static";


const A_PARA = new Set(["running", "ready"]);

/**
 * "Parar tudo" do painel. Sem `confirmar: true` devolve a prévia do que seria
 * parado; com `confirmar: true` encerra os agentes das tarefas em execução
 * (`reclaim` = SIGTERM, depois SIGKILL) e trava as tarefas para não voltarem.
 *
 * Não desliga o gateway, este painel nem os contêineres do Honcho: isso
 * cortaria a conversa, não o trabalho.
 */
export async function POST(pedido: Request) {
  let corpo: { confirmar?: unknown } = {};
  try {
    corpo = (await pedido.json()) ?? {};
  } catch {
    // Corpo vazio conta como prévia.
  }

  const todas = await leTarefas(500);
  const alvos = todas.filter((t) => A_PARA.has(t.status));

  if (corpo.confirmar !== true) {
    return NextResponse.json(
      {
        previa: true,
        encerrouAlgo: false,
        alvos: alvos.map((t) => ({ tipo: "tarefa", nome: t.titulo })),
        avisos: [
          "O gateway, este painel e os contêineres do Honcho continuam no ar.",
          alvos.length === 0 ? "Nenhuma tarefa em execução agora." : "",
        ].filter(Boolean),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const resultados = await executaAcao(alvos.map((t) => t.id), "parar");
  return NextResponse.json(
    { previa: false, resultados },
    { headers: { "Cache-Control": "no-store" } },
  );
}
