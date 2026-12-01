# Transversal — acessibilidade visual

Status: escrita — aguardando aprovação por voz.
Escopo: o que a seção 3 chamou de "seção transversal de acessibilidade" — cor,
fonte, foco e contraste. **Não** decide fluxo, ordem nem conteúdo (isso é 1, 2 e 3).

O Fabricio não usa leitor de tela: usa a **Lupa do Windows**. O critério não é
"navegável por NVDA", é **legível a 200–400% de ampliação, com uma mão no
teclado**. Toda regra abaixo sai daí.

## 1. Fonte única de verdade

`DESIGN.md` na raiz do repositório (spec Google Design.md, Apache-2.0): tokens
em YAML + justificativa em prosa. Este documento não repete os valores — ele
diz **como verificar**.

```bash
npx -y @google/design.md lint DESIGN.md        # 0 erros hoje; 13 avisos esperados
npx -y @google/design.md export --format css-tailwind DESIGN.md > theme.css
npx -y @google/design.md export --format dtcg        DESIGN.md > tokens.json
```

Os 13 avisos são `orphaned-tokens`: os tokens `light-*` existem para o tema
claro e nenhum componente do YAML os referencia, porque componente não tem
tema. Não são erro — são a paleta alternativa.

## 2. Contraste medido (fórmula WCAG 2.x)

| Par | Ratio | Alvo | Resultado |
|---|---|---|---|
| `text` #FFFFFF sobre `bg` #000000 | 21,00 | AAA texto normal (7:1) | passa |
| `text` sobre `surface` #10151C | 18,32 | 7:1 | passa |
| `text-muted` #C8D2DE sobre `surface` | 11,98 | 7:1 | passa |
| `ok` #5BE07A sobre `surface` | 10,81 | 7:1 | passa |
| `warn` #FFC24B sobre `surface` | 11,40 | 7:1 | passa |
| `broken` #FF7A7A sobre `surface` | 7,26 | 7:1 | passa (no limite) |
| `unknown` #C8D2DE sobre `surface` | 11,98 | 7:1 | passa |
| `primary` #7DE3FF sobre `surface` | 12,48 | 7:1 | passa |
| `bg` #000000 sobre `primary` (botão) | 14,30 | 4,5:1 AA | passa AAA |
| `light-text` #0B0F14 sobre `light-bg` #FFFFFF | 19,22 | 7:1 | passa |
| `light-broken` #8A1010 sobre `light-surface` | 8,88 | 7:1 | passa |

`broken` é o mais apertado de propósito: vermelho vivo no preto. Se um dia o
`surface` clarear, o par cai abaixo de 7:1 — **recalcular antes de mudar**.

Script de conferência (roda com `python3`, sem dependência):

```python
def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lum(h):
    h = h.lstrip("#")
    r, g, b = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
def ratio(a, b):
    la, lb = lum(a), lum(b)
    return round((max(la, lb) + 0.05) / (min(la, lb) + 0.05), 2)
```

## 3. Regras duras

- **R-A1 Estado = palavra + forma + cor.** O chip tem borda de 3px na cor do
  estado **e** a palavra escrita (`ok`, `atenção`, `quebrado`, `desconhecido`).
  Em preto e branco, em daltonismo e em `forced-colors` continua legível.
- **R-A2 Tamanho mínimo de texto: 20px** (1,25rem). Nada abaixo, nem em
  legenda, nem em tooltip, nem em mensagem de erro.
- **R-A3 Alvo de foco/clique: 48×48px** com 8px de folga.
- **R-A4 Foco sempre visível: anel duplo** — 3px de `focus-inner` colados ao
  elemento e 3px de `focus-outer` por fora, `outline-offset: 2px`. Um anel só
  falha em um dos dois temas (amarelo dá 1,4:1 no branco).
- **R-A5 Nunca `outline: none`.** Se o elemento é focável, ele mostra foco; se
  não deve mostrar, não deve ser focável.
- **R-A6 Tema segue o sistema** (`prefers-color-scheme`), sem troca manual no
  MVP, e em `forced-colors: active` as cores do sistema vencem — a forma e a
  palavra é que carregam o estado.
- **R-A7 Zoom nunca é bloqueado.** Sem `user-scalable=no`, sem `maximum-scale`,
  sem largura fixa em px que force rolagem horizontal abaixo de 320px CSS.
- **R-A8 Sem informação sobre imagem, gradiente ou transparência.** O contraste
  medido tem que ser o contraste real.
- **R-A9 Movimento é opcional.** `prefers-reduced-motion` desliga tudo; nada
  que carregue estado depende de animação. Chegada de dado não rouba foco.
- **R-A10 Erro e validação:** a mensagem fica **ao lado do controle**, é
  anunciada em região viva e é **removida quando o erro é corrigido** — anúncio
  velho engana quem usa áudio ou leitor.

## 4. Critérios de aceite (o que conta como aprovado)

- **CA-A1** Captura do painel em P&B (filtro de escala de cinza) com os quatro
  estados ainda distinguíveis só pela palavra e pela borda.
- **CA-A2** Captura em 200% e 400% de zoom do Windows, sem sobreposição de
  texto, sem corte e sem rolagem horizontal em 400%.
- **CA-A3** Navegação só de teclado: tab percorre todos os controles, o anel de
  foco aparece em cada um, e a ordem visual coincide com a ordem de foco.
- **CA-A4** Cada par de cor usado em tela confere com a tabela da seção 2 —
  medido no CSS final, não no token.
- **CA-A5** `forced-colors: active` simulando alto contraste do Windows: nenhum
  estado se perde.

## 5. O que NÃO foi testado (não alegar conformidade)

- **Leitor de tela** (NVDA, Narrator): não é o canal do Fabricio, não foi
  testado, e este documento **não** afirma conformidade WCAG completa.
- **Lupa real do Windows em DPI alto**: só será verificável no app rodando. Os
  critérios CA-A2/A3 são para medir lá, não aqui.
- **`forced-colors` real**: CA-A5 é simulação no navegador; o modo de alto
  contraste do Windows se mede na máquina.
- Automatizado (lint) não prova nada disso: `lint` verifica estrutura e
  contraste de par declarado, não a tela.
