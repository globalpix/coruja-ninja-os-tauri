import ConversaComMajor from "./ConversaComMajor";
import MissionControl from "./MissionControl";
import { lePainel } from "@/lib/painel";

// Sem cache: o painel precisa mostrar o estado de agora, não o de cinco minutos atrás.
export const dynamic = "force-dynamic";

export default async function Page() {
  const painel = await lePainel();
  return (
    <>
      <ConversaComMajor />
      <MissionControl inicial={painel} />
    </>
  );
}
