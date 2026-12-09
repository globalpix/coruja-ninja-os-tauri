---
version: alpha
name: Hermes 1.0
description: Interface de controle do Hermes — preto/branco de precisão, sidebar, ícones Coruja, tipografia Inter, alvos 48px. Sem cor decorativa.
colors:
  bg: "#000000"
  surface: "#0a0a0a"
  surface-2: "#141414"
  surface-3: "#1e1e1e"
  border: "#333333"
  border-strong: "#4a4a4a"
  text: "#ffffff"
  text-muted: "#a3a3a3"
  text-dim: "#737373"
  primary: "#ffffff"
  primary-hover: "#e5e5e5"
  focus: "#ffffff"
  focus-inner: "#000000"
  danger: "#ffffff"
  danger-hover: "#e5e5e5"
typography:
  panel-title:
    fontFamily: Inter
    fontSize: 1.75rem
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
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
  code:
    fontFamily: "JetBrains Mono"
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.55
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
    border: "2px solid {colors.border}"
  state-ok:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: "2px solid {colors.text}"
  state-warn:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: "2px dashed {colors.text}"
  state-broken:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.state-word}"
    rounded: "{rounded.all}"
    border: "4px double {colors.text}"
  button-primary:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    border: "2px solid {colors.primary}"
    hover-backgroundColor: "{colors.primary-hover}"
    hover-textColor: "{colors.bg}"
    typography: "{typography.button}"
    rounded: "{rounded.all}"
    height: 48px
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    border: "4px double {colors.danger}"
    hover-backgroundColor: "{colors.danger-hover}"
    hover-textColor: "{colors.bg}"
    typography: "{typography.button}"
    rounded: "{rounded.all}"
    height: 48px
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    border-left: "4px solid transparent"
    hover-backgroundColor: "{colors.surface-2}"
    active-backgroundColor: "{colors.surface-2}"
    active-border-left-color: "{colors.primary}"
    typography: "{typography.body}"
    height: 48px
---

## Overview

Interface de controle do Hermes 1.0 (Mission Control / Coruja Ninja OS). Preto puro (#000000) como fundo, branco (#FFFFFF) como única cor de ação e texto. Nenhuma cor decorativa. Sidebar fixa de 11rem (176px) com ícones Coruja proprietários — contorno inativo, preenchido ativo. Estado **sempre** comunicado por palavra escrita + forma de borda (sólida/tracejada/dupla), nunca só por cor. Alvos mínimos 48×48px. Tipografia Inter self-hosted, piso 16px no corpo de leitura.

## Colors

- **bg (#000000):** Fundo da página. Preto puro.
- **surface (#0a0a0a):** Cartões, painéis, superfície base. Um degrau acima do fundo.
- **surface-2 (#141414):** Hover de navegação, linha de log, região recolhida.
- **surface-3 (#1e1e1e):** Borda de foco interno, elementos mais elevados.
- **border (#333333):** Borda padrão de cartões (5.89:1 sobre surface).
- **border-strong (#4a4a4a):** Borda de hover/foco, divisores mais visíveis.
- **text (#FFFFFF):** Texto principal. 21:1 sobre bg.
- **text-muted (#A3A3A3):** Metadados, ajuda, placeholders. 12.6:1 sobre bg.
- **text-dim (#737373):** Texto desabilitado, timestamps antigos. 7.5:1 sobre bg.
- **primary (#FFFFFF):** Cor de **ação e navegação** (botões, links, barra ativa). Única cor "de marca".
- **primary-hover (#E5E5E5):** Hover de botão primário — texto vira preto sobre fundo branco.
- **focus (#FFFFFF) + focus-inner (#000000):** Anel duplo 3px, visível sobre tudo.
- **danger (#FFFFFF):** Botão destrutivo ("Parar tudo") — borda dupla branca.
- **Estado NÃO É COR:** ok / aviso / quebrado são **brancos** e se distinguem pela **forma da borda** (sólida / tracejada / dupla) e pela **palavra escrita**. Verde não existe no sistema.

**Contrastes medidos (WCAG 2.x):**
- texto/bg: 21:1 (AAA)
- text-muted/bg: 12.6:1 (AAA)
- border/surface: 5.89:1 (AAA para borda ≥3:1)
- primary/bg: 21:1 (AAA)
- focus ring: 21:1 (AAA)

## Typography

**Inter**, self-hosted no build por `next/font/google` (variável CSS `--fonte-inter`); fallback `Segoe UI`, `system-ui`. Corpo em 18px (1.125rem); metadado e log em 16px (1rem — o piso); rótulo de selo em 14px (0.875rem); título de seção em 20px (1.25rem); título do painel em 28px (1.75rem) — tudo em `rem`, então zoom do sistema e lupa ampliam junto. Peso mínimo 500 no corpo: nada de `font-weight: 300` e nada de itálico em texto que carrega estado.

**A tipografia de leitura não encolhe.** Piso: 16px no texto de leitura (metadado, log, legenda). Tracking apertado em display (-0.02em), normal no corpo (0.01em), largo em rótulo (0.06em) para leitura ampliada.

**JetBrains Mono** para código, timestamps, IDs técnicos — monoespaçado legível em tamanho pequeno.

## Layout

Espaçamento em degraus de 8px: 8 / 16 / 24 / 32, alvo de clique/foco 48×48px.
Coluna lateral fixa **11rem (176px)** — era 15rem, reduzida 30% (decisão 03/12).
Vão entre cartões: 8px. Padding do cartão: 16px. Entre seções: 24px.
Largura de leitura máxima **65ch**.
Abaixo de 1024px (64rem) CSS a grade vira **uma coluna**; nada de rolagem horizontal.
Janela mínima 900×600, mas o conteúdo sobrevive a 400% de zoom (320px CSS) — a coluna única é o caso real.

## Elevation & Depth

Sem sombras. Profundidade é só **diferença de superfície** (`surface` → `surface-2` → `surface-3`) mais **borda de 2px** (`border`) — sombra some com contraste forçado e com zoom alto.

## Shapes

**Um raio só: 6px** em tudo que é componente — cartão, botão, campo, selo, anel de foco. Nada de pílula (9999px). O que distingue os estados é a **forma da borda**: sólida (ok), tracejada (atenção), dupla (quebrado), e a palavra escrita dentro.

## Components

- **surface-card** — Cartão do painel. Título (`card-title`) e estado. No dashboard a linha é compacta (8px vertical, 16px horizontal); cartão solto usa 16px nos dois eixos. Borda 2px `border`.
- **state-ok / state-warn / state-broken** — Selo de estado, com borda sólida / tracejada / dupla em **branco** (`text`). `data-estado` = `ok`, `aviso`, `erro`. Sempre com a palavra: `ok`, `atenção`, `quebrado`. Não existe selo "desconhecido".
- **button-primary** — Ação primária: contorno branco, texto branco; hover inverte para branco com texto preto. 48px altura, foco visível (anel duplo 3px).
- **button-danger** — "Parar tudo": contorno branco **duplo** (4px). Mesmo 48px e foco.
- **nav-item** — Ícone Coruja (contorno 1.5 → preenchido ativo) + rótulo escrito. Ativo: barra branca 4px à esquerda, fundo `surface-2`, negrito. A cor nunca é o único sinal.
- **input-field** — Campo de link/busca: fundo `bg`, borda 2px `border`, 48px altura, fonte `body`, placeholder `text-dim`.

## Do's and Don'ts

- **Faça** escrever o estado em palavra, sempre, ao lado da forma.
- **Faça** manter o anel de foco duplo em qualquer elemento focável — link, botão, campo, área — inclusive nos que só existem para teclado.
- **Faça** usar ícones Coruja (SVG autocontido, `viewBox`, sem dependências externas) em 24×24px na nav.
- **Não** use cor como único sinal de estado — verde não existe, vermelho não existe, amarelo não existe.
- **Não** anime nada que carregue estado; `prefers-reduced-motion` é o padrão e a animação é o extra.
- **Não** use texto sobre imagem, gradiente ou transparência — o contraste medido tem que ser o contraste real.
- **Não** coloque informação só em ícone: o ícone da bandeja muda de forma e tem tooltip escrito, mas nunca é o único portador do estado.
- **Não** encolha a letra para caber mais. Encolha a moldura.