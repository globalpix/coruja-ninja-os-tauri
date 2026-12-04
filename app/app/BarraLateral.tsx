"use client";

import { useEffect, useState } from "react";

// Duas colunas de navegação, como no VS Code: 64px só de ícone (atalho visual),
// 11rem com ícone e rótulo escrito. Âncoras comuns, sem roteador: teclado,
// leitor de tela e lupa funcionam de fábrica.
// Ícones: paths do Lucide 1.87 (ISC), copiados inline — quatro ícones não
// justificam a dependência lucide-react (decisão de 03/12).
const ITENS = [
  {
    href: "#inicio",
    rotulo: "Início",
    // lucide/house. Preenchido, a porta some (mesma cor do corpo) — a silhueta
    // de casa continua sendo a informação.
    icone: (
      <>
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </>
    ),
  },
  {
    href: "#conversa",
    rotulo: "Conversa",
    // lucide/message-square: balão fechado, então fica sólido quando ativo.
    icone: (
      <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
    ),
  },
  {
    href: "#tarefas",
    rotulo: "Tarefas",
    // lucide/clipboard-list: corpo fechado vira bloco sólido com a prancheta.
    icone: (
      <>
        <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <path d="M12 11h4" />
        <path d="M12 16h4" />
        <path d="M8 11h.01" />
        <path d="M8 16h.01" />
      </>
    ),
  },
  {
    href: "#sistema",
    rotulo: "Sistema",
    // lucide/server: dois servidores empilhados; preenchidos viram duas barras.
    icone: (
      <>
        <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
        <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
        <path d="M6 6h.01" />
        <path d="M6 18h.01" />
      </>
    ),
  },
];

function Icone({ children, preenchido }: { children: React.ReactNode; preenchido: boolean }) {
  // Contorno parado (traço 1,5 do Lucide), preenchido quando ativo: a diferença
  // de FORMA carrega o estado junto com a barra à esquerda e o negrito, nunca só
  // a cor.
  return (
    <svg
      className="nav-icone"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill={preenchido ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={preenchido ? 1 : 1.5}
      strokeLinejoin="round"
      strokeLinecap="round"
      data-preenchido={preenchido ? "sim" : "nao"}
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
            <Icone preenchido={ativa === item.href}>{item.icone}</Icone>
            <span>{item.rotulo}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
