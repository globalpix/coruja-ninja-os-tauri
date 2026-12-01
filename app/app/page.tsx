import CampoDeLink from "./CampoDeLink";
import ConversaComMajor from "./ConversaComMajor";
import MissionControl from "./MissionControl";
import { lePainel } from "@/lib/painel";

// Sem cache: o painel precisa mostrar o estado de agora, não o de cinco minutos atrás.
export const dynamic = "force-dynamic";

export default async function Page() {
  const painel = await lePainel();
  // O Início virou o conteúdo da coluna do meio (MissionControl o renderiza);
  // aqui entram só as duas partes da região de conversa.
  return (
    <MissionControl inicial={painel}>
      <CampoDeLink />
      <ConversaComMajor />
    </MissionControl>
  );
}
