---
version: alpha
name: Coruja Alto Contraste
description: Interface de voz para quem usa a lupa do Windows — contraste AAA, texto grande, verde só em ação, estado sempre escrito.
colors:
  bg: "#02110B"
  surface: "#02110B"
  surface-2: "#0A2419"
  border: "#8C8C8C"
  text: "#FFFFFF"
  text-muted: "#D6D6D6"
  primary: "#3ECF8E"
  accent: "#5EF0A8"
  ok: "#FFFFFF"
  warn: "#FFFFFF"
  broken: "#FFFFFF"
  focus-inner: "#02110B"
  focus-outer: "#FFFFFF"
typography:
  panel-title:
    fontFamily: Inter
    fontSize: 1.75rem
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.01em"
  card-title:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.01em"
  state-word:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.06em"
  body:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: 500
    lineHeight: 1.65
    letterSpacing: "0.01em"
  button:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.01em"
  caption:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0.02em"
rounded:
  all: 6px
spacing:
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
  target: 48px
components:
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.all}"
    padding: 16px
    border: 2px solid {colors.border}
  state-ok:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: 2px solid {colors.text}
  state-warn:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: 2px dashed {colors.text}
  state-broken:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: 4px double {colors.text}
  button-primary:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    border: 2px solid {colors.primary}
    hover-backgroundColor: "{colors.accent}"
    hover-textColor: "{colors.bg}"
    typography: "{typography.button}"
    rounded: "{rounded.all}"
    height: 48px
  button-danger:
    backgroundColor: transparent
    textColor: "{colors.text}"
    border: 4px double {colors.text}
    hover-backgroundColor: "{colors.text}"
    hover-textColor: "{colors.bg}"
    typography: "{typography.button}"
    rounded: "{rounded.all}"
    height: 48px
---

## Overview

Uma pessoa com 18% da visão esquerda e 1% da direita lê esta interface através
da **Lupa do Windows**, em 200% a 400%. O alvo não é leitor de tela: é
**legibilidade ampliada**. Duas regras mandam no resto:

1. Nenhum estado existe só na cor. Todo estado tem **palavra escrita** e uma
   **forma** de borda (sólida / tracejada / dupla) que sobrevive a preto e
   branco, a daltonismo e a `forced-colors`.
2. Se a informação não cabe sem rolar, ela não é mostrada — é **falada**. O
   painel mostra no máximo cinco cartões; o resto responde por voz.

Este documento reflete a decisão de 03/12/2026
(`docs/DECISOES-2026-12-03-DESIGN-E-LOGIN.md`), que **substitui** o tema
"Mono Contrast" (preto puro / branco) antes fixado no item 3 de
`99_Sistema/Regras - Docker, seguranca e interface.md` do cofre.

## Colors

- **bg / surface (#02110B):** um verde quase preto. Cartão e fundo são o mesmo
  valor; a separação é a borda de 2px, nunca sombra.
- **surface-2 (#0A2419):** hover de item e linha de log — degrau sutil sobre o
  fundo (1,18:1); branco sobre ela rende 16,4:1.
- **text (#FFFFFF) / text-muted (#D6D6D6):** 19,31:1 e 13,29:1 sobre o fundo.
- **border (#8C8C8C):** 5,74:1 — borda precisa de 3:1 e tem quase o dobro.
- **primary (#3ECF8E):** 9,67:1. A única cor de **ação e navegação**.
- **accent (#5EF0A8):** 13,34:1, para hover e realce de ação sobre o fundo (é o
  fundo do botão quando o mouse passa).
- **Estado não é verde.** ok / atenção / quebrado / desconhecido são **brancos**
  e se distinguem pela forma da borda e pela palavra. Se o verde também fosse
  estado, o botão passaria a dizer "está tudo bem".
- **Texto sobre verde nunca é branco:** branco em `#3ECF8E` dá 2,0:1. Botão
  verde tem fundo verde e texto `#02110B`. Os dois verdes nunca encostam um no
  outro (1,38:1).
- **focus-outer (#FFFFFF) + focus-inner (#02110B):** anel duplo de 3px, visível
  sobre fundo escuro e sobre botão verde preenchido.
- **Tema claro:** não existe no painel. `forced-colors` do Windows é tratado à
  parte, com `CanvasText` e `Highlight`.

Ratios medidos com a fórmula WCAG 2.x (script em `docs/design/acessibilidade.md`).

## Typography

**Inter**, self-hosted no build por `next/font/google`; fallback `Segoe UI` e
`system-ui`. Corpo em 18px; metadado, legenda e log em 16px (o piso);
rótulo de selo em 14px; título de seção em 20px; título do painel em 28px —
tudo em `rem`, então o zoom do sistema e a lupa ampliam junto. Peso mínimo 500:
nada de `font-weight: 300` e nada de itálico em texto que carrega estado.

**A tipografia de leitura não encolhe.** O corte de ~30% da moldura (03/12)
mexeu em coluna lateral, vãos e paddings, não na letra: 30% no corpo daria
12,6px, ilegível a 18% de visão. Piso: 16px no texto de leitura.

## Layout

Espaçamento em degraus de 8px: 8 / 16 / 24 / 32, alvo de clique/foco 48×48px.
Coluna lateral de 11rem (era 15rem), vão entre cartões de 8px, padding do
cartão de 16px, 24px entre seções. Largura de leitura máxima 65ch. Abaixo de
1024px CSS a grade vira **uma coluna**; nada de rolagem horizontal. A janela
mínima é 900×600, mas o conteúdo tem que sobreviver a 400% de zoom — que é
320px CSS, então a coluna única é o caso real, não a exceção.

## Elevation & Depth

Sem sombras. Profundidade é só diferença de superfície mais borda de 2px
(`border`) — sombra some com contraste forçado e com zoom alto.

## Shapes

**Um raio só: 6px** em tudo que é componente — cartão, botão, campo, selo, anel
de foco. Nada de pílula. O que distingue os estados é a **forma da borda**:
sólida (ok), tracejada (atenção), dupla (quebrado), e a palavra escrita dentro.

## Components

- **surface-card** — um cartão do painel. Título (`card-title`) e estado. No
  dashboard a linha é compacta (8px na vertical, 16px na horizontal); o cartão
  solto usa 16px nos dois eixos.
- **state-ok / state-warn / state-broken** — o selo de estado, com borda
  sólida / tracejada / dupla em branco (no código os valores de
  `data-estado` são `ok`, `aviso` e `erro`). Sempre com a palavra: `ok`,
  `atenção`, `quebrado`. Não existe selo "desconhecido": o que não foi
  verificado aparece com a palavra escrita na própria lista, não como estado
  inventado.
- **button-primary** — "parar selecionado": contorno verde, texto verde; hover
  inverte para o realce `#5EF0A8` com texto `#02110B`. **button-danger** —
  "parar tudo": contorno branco duplo. Os dois com 48px de altura e foco
  visível.
- **nav-item** — ícone Lucide (traço 1,5) + rótulo escrito. Ativo: mesmo ícone
  **preenchido**, barra verde à esquerda e negrito. A cor nunca é o único sinal.

## Do's and Don'ts

- **Faça** escrever o estado em palavra, sempre, ao lado da forma.
- **Faça** manter o anel de foco duplo em qualquer elemento focável — link,
  botão, campo de texto, área de texto — inclusive nos que só existem para
  teclado.
- **Não** use verde como estado, e nunca texto branco sobre verde.
- **Não** anime nada que carregue estado; `prefers-reduced-motion` é o padrão e
  a animação é o extra.
- **Não** use texto sobre imagem, gradiente ou transparência — o contraste
  medido tem que ser o contraste real.
- **Não** coloque informação só em ícone: o ícone da bandeja muda de forma e
  tem tooltip escrito, mas nunca é o único portador do estado.
- **Não** encolha a letra para caber mais. Encolha a moldura.
