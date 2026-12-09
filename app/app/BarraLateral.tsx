"use client";

import { useEffect, useState } from "react";
import {
  InicioIcon,
  InicioIconFilled,
  ConversaIcon,
  ConversaIconFilled,
  TarefasIcon,
  TarefasIconFilled,
  SistemaIcon,
  SistemaIconFilled,
} from "./icons";

const ITENS = [
  {
    href: "#inicio",
    rotulo: "Início",
    Icon: InicioIcon,
    IconFilled: InicioIconFilled,
  },
  {
    href: "#conversa",
    rotulo: "Conversa",
    Icon: ConversaIcon,
    IconFilled: ConversaIconFilled,
  },
  {
    href: "#tarefas",
    rotulo: "Tarefas",
    Icon: TarefasIcon,
    IconFilled: TarefasIconFilled,
  },
  {
    href: "#sistema",
    rotulo: "Sistema",
    Icon: SistemaIcon,
    IconFilled: SistemaIconFilled,
  },
];

function Icone({ Icon, IconFilled, preenchido }: { Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; IconFilled: React.ComponentType<React.SVGProps<SVGSVGElement>>; preenchido: boolean }) {
  const Comp = preenchido ? IconFilled : Icon;
  return <Comp className="nav-icone" data-preenchido={preenchido ? "sim" : "nao"} />;
}

export default function BarraLateral() {
  const [ativa, setAtiva] = useState(ITENS[0].href);

  useEffect(() => {
    const le = () => {
      const h = window.location.hash;
      const alvo = ITENS.find((i) => i.href === h);
      setAtiva(alvo ? alvo.href : ITENS[0].href);
    };
    le();
    window.addEventListener("hashchange", le);
    return () => window.removeEventListener("hashchange", le);
  }, []);

  return (
    <>
      <nav id="navegacao" className="barra-nomes" aria-label="Navegação do painel" tabIndex={-1}>
        {ITENS.map((item) => (
          <a
            key={item.href}
            className="nav-item"
            href={item.href}
            aria-current={ativa === item.href ? "location" : undefined}
          >
            <Icone
              Icon={item.Icon}
              IconFilled={item.IconFilled}
              preenchido={ativa === item.href}
            />
            <span>{item.rotulo}</span>
          </a>
        ))}
      </nav>
    </>
  );
}