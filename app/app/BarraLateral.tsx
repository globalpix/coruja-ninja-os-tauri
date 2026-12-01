"use client";

import { useEffect, useState } from "react";

// Barra lateral de navegação (linguagem da activity bar do VS Code).
// Âncoras comuns, sem roteador: teclado, leitor de tela e lupa funcionam de fábrica.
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

// A seção ativa é a última cujo topo já cruzou a linha de 25% da janela.
function medeSecaoAtiva(): string {
  const linha = window.innerHeight * 0.25;
  let ativa = ITENS[0].href;
  for (const { href } of ITENS) {
    const alvo = document.querySelector(href);
    if (alvo && alvo.getBoundingClientRect().top <= linha) ativa = href;
  }
  return ativa;
}

export default function BarraLateral() {
  const [ativa, setAtiva] = useState(ITENS[0].href);

  useEffect(() => {
    // rAF: recalcula uma vez por quadro, não a cada pixel de rolagem.
    let pendente = 0;
    const aoRolar = () => {
      if (pendente) return;
      pendente = requestAnimationFrame(() => {
        pendente = 0;
        setAtiva(medeSecaoAtiva());
      });
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      cancelAnimationFrame(pendente);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
    };
  }, []);

  return (
    <nav className="barra-lateral" aria-label="Navegação do painel">
      {ITENS.map((item) => (
        <a
          key={item.href}
          className="nav-item"
          href={item.href}
          aria-current={ativa === item.href ? "location" : undefined}
        >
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
            {item.icone}
          </svg>
          <span>{item.rotulo}</span>
        </a>
      ))}
    </nav>
  );
}
