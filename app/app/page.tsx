import CampoDeLink from "./CampoDeLink";
import Inicio from "./Inicio";
import ConversaComMajor from "./ConversaComMajor";
import MissionControl from "./MissionControl";
import { lePainel } from "@/lib/painel";

// Sem cache: o painel precisa mostrar o estado de agora, não o de cinco minutos atrás.
export const dynamic = "force-dynamic";

export default async function Page() {
  const painel = await lePainel();
  // A conversa entra como filho para o painel manter a ordem da barra lateral:
  // estado primeiro, conversa, tarefas, sistema.
  return (
    <MissionControl inicial={painel}>
      <Inicio painel={painel} />
      <CampoDeLink />
      <ConversaComMajor />
    </MissionControl>
  );
}
