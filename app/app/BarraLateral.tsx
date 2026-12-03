"use client";

import { useEffect, useState } from "react";

// Duas colunas de navegação, como no VS Code: 64px só de ícone (atalho visual),
// 240px com ícone e rótulo escrito. Âncoras comuns, sem roteador: teclado,
// leitor de tela e lupa funcionam de fábrica.
const ITENS = [
  {
    href: "#inicio",
    rotulo: "Início",
    // Casa: o topo do painel.
    icone: <path d="M3 11 L12 4 L21 11 V20 H14 V15 H10 V20 H3 Z" />,
  },
  {
    href: "#conversa",
    rotulo: "Conversa",
    // Balão de fala, mesmo traço de 2.5px e cantos retos dos ícones de docs/design.
    icone: <path d="M4 4 H20 V16 H11 L6 20 V16 H4 Z" />,
  },
  {
    href: "#tarefas",
    rotulo: "Tarefas",
    // Lista com caixas: quadro Kanban.
    icone: (
      <>
        <rect x="3" y="4" width="4" height="4" />
        <path d="M10 6 H21" />
        <rect x="3" y="10" width="4" height="4" />
        <path d="M10 12 H21" />
        <rect x="3" y="16" width="4" height="4" />
        <path d="M10 18 H21" />
      </>
    ),
  },
  {
    href: "#sistema",
    rotulo: "Sistema",
    // Dois servidores empilhados, com as luzes de estado.
    icone: (
      <>
        <rect x="3" y="4" width="18" height="7" />
        <rect x="3" y="13" width="18" height="7" />
        <path d="M7 7.5 h.01 M7 16.5 h.01" />
      </>
    ),
  },
];

function Icone({ children }: { children: React.ReactNode }) {
  return (
    <svg
      className="nav-icone"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="miter"
      strokeLinecap="round"
    >
      {children}
    </svg>
  );
}

export default function BarraLateral() {
  const [ativa, setAtiva] = useState(ITENS[0].href);

  // Com painéis lado a lado não existe mais "seção que rolou até aqui": a marca
  // segue o último destino pedido. A âncora já muda o hash; só escutamos.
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
      {/* Uma navegação só. Antes eram duas colunas com os mesmos quatro
          destinos (ícone + nome), o que dobrava as paradas do Tab e deixava
          dois landmarks iguais. O ícone agora vive dentro do item com rótulo. */}
      <nav id="navegacao" className="barra-nomes" aria-label="Navegação do painel" tabIndex={-1}>
        {ITENS.map((item) => (
          <a
            key={item.href}
            className="nav-item"
            href={item.href}
            aria-current={ativa === item.href ? "location" : undefined}
          >
            <Icone>{item.icone}</Icone>
            <span>{item.rotulo}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
