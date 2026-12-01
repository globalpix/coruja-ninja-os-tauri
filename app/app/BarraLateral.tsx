// Barra lateral de navegação (linguagem da activity bar do VS Code).
// Âncoras comuns, sem JavaScript: teclado, leitor e lupa funcionam de fábrica.
const ITENS = [
  {
    href: "#conversa",
    rotulo: "Conversa",
    // Balão de fala: mesmo traço de 2.5px e cantos retos dos ícones de docs/design.
    icone: <path d="M4 4 H20 V16 H11 L6 20 V16 H4 Z" />,
  },
  {
    href: "#servicos",
    rotulo: "Serviços",
    // Grade 2x2, como o explorador de arquivos.
    icone: (
      <>
        <rect x="4" y="4" width="7" height="7" />
        <rect x="13" y="4" width="7" height="7" />
        <rect x="4" y="13" width="7" height="7" />
        <rect x="13" y="13" width="7" height="7" />
      </>
    ),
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
];

export default function BarraLateral() {
  return (
    <nav className="barra-lateral" aria-label="Navegação do painel">
      {ITENS.map((item) => (
        <a key={item.href} className="nav-item" href={item.href}>
          <svg
            className="nav-icone"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="miter"
          >
            {item.icone}
          </svg>
          <span>{item.rotulo}</span>
        </a>
      ))}
    </nav>
  );
}
