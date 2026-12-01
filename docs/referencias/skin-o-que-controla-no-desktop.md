# O que o skin realmente controla no desktop — medido no código

Data: 2026-12-01. Lido em `apps/desktop/src/themes/skin.ts`, `themes/backend-sync.ts`
e `electron/local-skin.ts`. Isso decide **o que dá para fazer por skin** antes de
eu escrever CSS.

## O mapa `skin.colors → desktop`

`skinToDesktopTheme` (`src/themes/skin.ts:47`) monta o tema assim:

| token do desktop | vem de (em ordem) |
|---|---|
| `background` | `background` → `status_bar_bg` → preto |
| `foreground` | `ui_text` → `banner_text` → `status_bar_text` |
| `accent` / `primary` / `ring` / `midground` / `composerRing` | `ui_accent` → `banner_accent` → `banner_title` |
| `border` | `ui_border` → `banner_border` |
| `mutedForeground` | `banner_dim` → `session_border` |
| `destructive` | `ui_error` |
| `input` | `completion_menu_bg` |
| `card`, `muted`, `popover` | **calculados** (mistura de fundo e texto) |
| `sidebar` | **calculado** |

Consequência direta: **`ui_primary`, `ui_text_light`, `ui_tool`, `ui_thinking`,
`syntax_*` e `status_bar_good/warn/bad/critical` não são lidos pelo desktop.**
Eles existem no TUI/CLI. No desktop quem manda são os tokens da tabela acima
(ou o `customCSS`).

`selection_bg`, `completion_menu_current_bg`, `voice_status_bg` e `shell_dollar`
também **não aparecem em `skin.ts`** — são do TUI.

Isso explica o "verde": cor de estado no desktop só chega por `customCSS`.

## A animação de abertura — o que é possível de verdade

`banner_logo` e `banner_hero` são do **banner do terminal**; o desktop não lê
nenhum dos dois (`grep` em `apps/desktop/src` = 0 resultados).

`customCSS` é injetado como `<style>` escopado no desktop
(`skin.ts:114`, até 32 KiB). Com CSS puro dá para:

- `@keyframes` em elementos existentes (`[data-conversation-scaffold]`,
  `[data-slot='pane-tab']`, a barra de status);
- transição/surgimento (fade, deslize, "varredura") na primeira pintura;
- realce pulsante no microfone (útil para baixa visão: mostra que está gravando).

**Não dá** com CSS puro: tocar som, gerar arte ASCII como no terminal, ou montar
uma página própria. Isso exige plugin (área `routes`).

## O "review e files" empilhados na direita

O rótulo em pé é `[writing-mode:vertical-rl]` em
`src/components/ui/pane-tab.tsx:29` (`TAB_VERTICAL`), aplicado quando o grupo de
painéis está **minimizado em faixa** (`tree-group.tsx:690`, comentário: "Minimized
in a ROW: a narrow vertical rail — same PaneTab shell").

O componente já emite `data-vertical` e `data-active` no elemento, então o CSS do
skin pode agir sem tocar no app:

- aumentar fonte do rótulo vertical (hoje `text-[0.6875rem]` = 11 px);
- trocar a cor do rótulo ativo (hoje só a borda muda);
- dar altura mínima ao trilho.

O que o CSS **não** consegue: transformar rótulo vertical em ícone. Isso exige
mudar o componente (upstream) ou um plugin com painel próprio.

## Ideias de JS/CSS para os próximos passos

1. **Skin (CSS)** — hoje: legibilidade do trilho vertical, cor de estado ativa,
   animação de entrada. É o caminho que não quebra em atualização.
2. **Plugin (JS)** — a "página de início" no estilo VS Code: sidebar de ícones
   (outline → filled), accordion igual ao explorer, projetos com logo e ícone
   por linguagem, e o painel de chat no meio. O SDK dá `routes`, `placement:
   'bottom'` e `icons.*`; o resto é React.
3. **Tema de ícones por linguagem** (Material Icons): o desktop já usa `Codicon`;
   trocar a família de ícones exige plugin/upstream, não skin.

## Notas de desempenho

- CSS no skin é uma folha só, escopada, carregada uma vez — custo desprezível.
- `@keyframes` em elemento de fundo é barato; evite animar `box-shadow` grande
  ou `filter: blur` em área grande (repaint por frame em tela grande).
- Prefira `transform`/`opacity` (compositor) a `width`/`height`/`top`.
