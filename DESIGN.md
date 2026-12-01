---
version: alpha
name: Coruja Alto Contraste
description: Interface de voz para quem usa a lupa do Windows — contraste AAA, texto grande, estado sempre escrito.
colors:
  bg: "#000000"
  surface: "#10151C"
  border: "#5A6B80"
  text: "#FFFFFF"
  text-muted: "#C8D2DE"
  primary: "#7DE3FF"
  ok: "#5BE07A"
  warn: "#FFC24B"
  broken: "#FF7A7A"
  unknown: "#C8D2DE"
  focus-inner: "#0B0F14"
  focus-outer: "#FFD400"
  light-bg: "#FFFFFF"
  light-surface: "#F2F5F9"
  light-border: "#6B7A8C"
  light-text: "#0B0F14"
  light-text-muted: "#3D4A5C"
  light-primary: "#00556B"
  light-ok: "#0F5D2A"
  light-warn: "#6B4400"
  light-broken: "#8A1010"
typography:
  panel-title:
    fontFamily: Segoe UI
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
  card-title:
    fontFamily: Segoe UI
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
  state-word:
    fontFamily: Segoe UI
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.01em"
  body:
    fontFamily: Segoe UI
    fontSize: 1.25rem
    fontWeight: 500
    lineHeight: 1.6
    letterSpacing: "0em"
  caption:
    fontFamily: Segoe UI
    fontSize: 1.125rem
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: 6px
  md: 12px
  lg: 20px
spacing:
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
components:
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 24px
  state-ok:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ok}"
    typography: "{typography.state-word}"
    rounded: "{rounded.sm}"
    padding: 8px
  state-warn:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.warn}"
    typography: "{typography.state-word}"
    rounded: "{rounded.sm}"
    padding: 8px
  state-broken:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.broken}"
    typography: "{typography.state-word}"
    rounded: "{rounded.sm}"
    padding: 8px
  state-unknown:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.unknown}"
    typography: "{typography.state-word}"
    rounded: "{rounded.sm}"
    padding: 8px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 16px
  button-danger:
    backgroundColor: "{colors.broken}"
    textColor: "{colors.bg}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 16px
---

## Overview

Uma pessoa com 18% da visão esquerda e 1% da direita lê esta interface através
da **Lupa do Windows**, em 200% a 400%. O alvo não é leitor de tela: é
**legibilidade ampliada**. Duas regras mandam no resto:

1. Nenhum estado existe só na cor. Todo estado tem **palavra escrita** e uma
   **forma** (chip com borda grossa + texto) que sobrevive a preto e branco,
   a daltonismo e a `forced-colors`.
2. Se a informação não cabe sem rolar, ela não é mostrada — é **falada**. O
   painel mostra no máximo cinco cartões; o resto responde por voz.

## Colors

- **bg / surface (#000000 / #10151C):** preto puro no fundo, cartão um degrau
  acima. A separação nunca depende de sombra.
- **text (#FFFFFF) / text-muted (#C8D2DE):** 21:1 e 13,7:1 sobre o fundo.
- **ok (#5BE07A), warn (#FFC24B), broken (#FF7A7A), unknown (#C8D2DE):** as
  quatro cores de estado, todas acima de 7:1 sobre surface (AAA). `unknown` é
  cinza de propósito: "não consegui verificar" não pode parecer verde.
- **primary (#7DE3FF):** a única cor de ação. Nunca usada como estado.
- **focus-outer (#FFD400) + focus-inner (#0B0F14):** anel duplo, porque amarelo
  tem 14,7:1 no preto e 1,4:1 no branco — um anel só não funciona nos dois temas.
- **Tema claro:** tokens `light-*`, mesmos papéis, todos ≥ 7:1. Segue
  `prefers-color-scheme`; não há troca manual de tema no MVP.

Ratios medidos com a fórmula WCAG 2.x (script em `docs/design/acessibilidade.md`).

## Typography

Segoe UI, porque é a fonte que a Lupa já conhece e o Windows renderiza nítida em
DPI alto. Corpo em 20px, estado em 24px, título de cartão em 24px, título do
painel em 32px — tamanhos em `rem`, então o zoom do sistema e da lupa ampliam
tudo junto. Peso mínimo 500: nada de `font-weight: 300` e nada de itálico em
texto que carrega estado. Linha de até 60 caracteres, sem justificar.

## Layout

Espaçamento em degraus de 8px. Alvo de clique/foco mínimo 48×48px. Largura de
leitura máxima 60ch. Abaixo de 700px CSS a grade de cartões vira **uma coluna**;
abaixo de 640px nada de rolagem horizontal. A janela mínima é 900×600, mas o
conteúdo tem que sobreviver a 1280px de largura em 400% de zoom — que é 320px
CSS, então a coluna única é o caso real, não a exceção.

## Elevation & Depth

Sem sombras. Profundidade é só diferença de superfície mais borda de 2px
(`border`) — sombra some com contraste forçado e com zoom alto.

## Shapes

Cantos de 6px (chip, botão) a 12px (cartão). Forma do chip de estado: retângulo
com borda de 3px na cor do estado **mais** a palavra escrita dentro. A forma é o
que distingue os estados quando a cor desaparece.

## Components

- **surface-card** — um cartão do painel. Título (`card-title`) e estado.
- **state-ok / state-warn / state-broken / state-unknown** — o chip de estado.
  Sempre com a palavra: `ok`, `atenção`, `quebrado`, `desconhecido`.
- **button-primary** — "parar selecionado". **button-danger** — "parar tudo".
  Os dois com 48px de altura e foco visível.

## Do's and Don'ts

- **Faça** escrever o estado em palavra, sempre, ao lado da cor.
- **Faça** manter o anel de foco duplo em qualquer elemento focável, inclusive
  nos que só existem para teclado.
- **Não** use vermelho/verde como única diferença entre quebrado e ok.
- **Não** anime nada que carregue estado; `prefers-reduced-motion` é o padrão e
  a animação é o extra.
- **Não** use texto sobre imagem, gradiente ou transparência — o contraste
  medido tem que ser o contraste real.
- **Não** coloque informação só em ícone: o ícone da bandeja muda de forma e
  tem tooltip escrito, mas nunca é o único portador do estado.
