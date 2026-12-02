# Escala tipográfica do painel — papéis, não tamanhos

Base: `html { font-size: 20px }`. Tudo em `rem`, para a Lupa e o zoom escalarem juntos.
Fonte: Segoe UI (já instalada). Mono só onde o alinhamento carrega informação.

## Os sete papéis

| Papel | Serve para | O que o distingue |
|---|---|---|
| **Título da tela** (`h1`) | "Coruja — Mission Control" | maior + peso 700 + `balance` |
| **Seção** (`h2`) | "Registro do painel", "Contexto" | 1 degrau abaixo do título, peso 700 |
| **Subtítulo** (`h3`) | nome de tarefa, cabeçalho de cartão | peso 600, sem caixa alta |
| **Corpo** | frase de estado, aviso, conversa | peso 500, medida 45–75ch |
| **Rótulo** | "Regiões:", "Alt+1" | peso 700 + caixa alta + tracking largo |
| **Dado** | contadores: 11 tarefas, 4 contêineres | peso 700 + `tabular-nums` |
| **Metadado** | "verificado às 12:02", rodapé | menor da escala, peso 500, nunca abaixo de 7:1 |

## Variações de componente (também são papéis)

Três tamanhos que o componente precisa por conta própria não ficam soltos no CSS:
existem como token, para a trava do autoteste cobrir.

| Papel | Serve para | Por que não usa o papel vizinho |
|---|---|---|
| **Ação** (`--tipo-acao`) | texto de `.botao` | é rótulo, mas com corpo 25px: o botão é o alvo, não a etiqueta |
| **Ação forte** (`--tipo-acao-forte`) | `.botao-perigo` (Parar tudo) | a ação destrutiva é maior; mesma forma, um degrau acima |
| **Seção lateral** (`--tipo-secao-lateral`) | `h2` nas colunas Conversa e Registro | 22,5px porque a coluna tem 270px: 30px quebraria o título |

## Por que peso, não só tamanho

Com base em 20px, tamanhos adjacentes ficam a 3–4px de distância — o olho não separa.
O contraste tem que vir do **peso** junto com o tamanho:

- Corpo 500 → Rótulo 700: separação por peso, sem mudar tamanho.
- Dado 700 + tabular → Rótulo 700 + caixa alta: separação por caixa e medida, não por cor.
- Metadado: o único papel que pode ser menor, e mesmo assim com 500 e 14.5:1 de contraste.

## Medida de leitura

- Corpo: `max-width: 65ch` (dentro de 45–75ch). Em coluna estreita, deixar o container mandar.
- Conversa do chat: `max-width: 70ch`.
- Sem `ch` em tabela de tarefas — o dado manda.

## Texto claro em fundo escuro

Texto branco sobre preto "engorda" óptico e perde definição nas hastes finas:

- +1 degrau de peso em relação ao equivalente em fundo claro: nenhum papel do painel fica em 400. Corpo, metadado e código estão em **500**; título, seção, rótulo e dado em 700.
- O peso mora no token, não numa regra depois dele: o shorthand `font` reseta `font-weight`, então um `font-weight` separado fora do papel seria apagado pelo próprio papel no próximo seletor.
- `letter-spacing: 0.01em` no corpo e `0.02em` no metadado.
- `line-height` um pouco maior que o habitual: 1.65 no corpo.

## O que NÃO fazer com base de 20px

1. **Não usar `0.75rem` para texto de verdade** — dá 15px, abaixo do confortável com baixa visão. O mínimo aqui é `0.85rem` (17px) e só em metadado.
2. **Não usar `clamp()` com `vw` no corpo.** A Lupa do Windows redimensiona a janela; o texto passaria a mudar de tamanho sozinho.
3. **Não confiar em tamanho sozinho** para separar dois papéis. Sempre peso ou caixa junto.
4. **Não usar `text-transform: uppercase` no corpo** — só em rótulo curto; caixa alta em frase longa atrapalha leitura.
5. **Não colocar `font-size` em `px`** em lugar nenhum. Quebra a escala do usuário.

## Tokens

```css
:root {
  /* papéis — o nome diz o trabalho, não o valor */
  --tipo-titulo: 700 2rem/1.15 "Segoe UI", "Segoe UI Variable Display", system-ui, sans-serif;
  --tipo-secao: 700 1.5rem/1.25 "Segoe UI", "Segoe UI Variable Text", system-ui, sans-serif;
  --tipo-subtitulo: 600 1.25rem/1.35 "Segoe UI", system-ui, sans-serif;
  --tipo-corpo: 500 1.15rem/1.65 "Segoe UI", "Segoe UI Variable Text", system-ui, sans-serif;
  --tipo-rotulo: 700 0.9rem/1.4 "Segoe UI", system-ui, sans-serif;
  --tipo-dado: 700 1.35rem/1.2 "Segoe UI", system-ui, sans-serif;
  --tipo-metadado: 500 0.85rem/1.5 "Segoe UI", system-ui, sans-serif;
  --tipo-codigo: 500 0.95rem/1.55 Consolas, "Cascadia Mono", monospace;
  --tipo-acao: 700 1.25rem/1.3 "Segoe UI", system-ui, sans-serif;
  --tipo-acao-forte: 700 1.5rem/1.25 "Segoe UI", system-ui, sans-serif;
  --tipo-secao-lateral: 700 1.125rem/1.3 "Segoe UI", system-ui, sans-serif;

  /* rastreamento */
  --tracking-corpo: 0.01em;
  --tracking-rotulo: 0.06em;
  --tracking-metadado: 0.02em;
}

h1 { font: var(--tipo-titulo); margin: 0 0 var(--sm); text-wrap: balance; }
h2 { font: var(--tipo-secao); margin: 0 0 var(--sm); text-wrap: balance; }
h3 { font: var(--tipo-subtitulo); margin: 0 0 var(--xs); }
body {
  font: var(--tipo-corpo);
  letter-spacing: var(--tracking-corpo);
}
p { max-width: 65ch; margin: 0 0 var(--sm); text-wrap: pretty; }

/* rótulo: peso + caixa alta + tracking. Nunca em frase longa. */
.rotulo {
  font: var(--tipo-rotulo);
  text-transform: uppercase;
  letter-spacing: var(--tracking-rotulo);
}

/* dado: alinhado em coluna, números de largura fixa */
.dado, .tarefas .status, .contador {
  font: var(--tipo-dado);
  font-variant-numeric: tabular-nums;
}

/* metadado: o menor papel, ainda assim 14.5:1 */
.muted, .metadado, footer {
  font: var(--tipo-metadado);
  letter-spacing: var(--tracking-metadado);
  color: var(--muted);
}

/* código e registro: mono só onde alinhamento carrega informação */
.registro, .atalhos, code, pre, kbd {
  font: var(--tipo-codigo);
}
```

## Verificação — o que o autoteste mede

`python3 autoteste.py <url>` — bloco "Escala tipográfica". Resultado de 02/12/2026, build local:

| Checagem | Medido |
|---|---|
| Papéis declarados em `:root` | 11 |
| Texto fora da escala | 0 de 108 textos |
| Menor tamanho da tela | 17px (metadado) |
| Hierarquia real | 11 combinações tamanho/peso, 3 pesos (500/600/700) |
| Medida declarada do corpo | 64ch (regra: 45–75) |
| Contadores com `tabular-nums` | 10 de 10 |
| Contraste AAA | 101 textos, 0 abaixo do mínimo |
| Suíte inteira | 82/82 |

O que **não** é mecânico: "reconhecer sem ler". A medida é a tabela de cima; o julgamento
final é do olho, com a Lupa em 200%.

A linha mais larga que o layout do Início entrega hoje tem 30ch: os parágrafos daquela
tela são notas de uma linha (papel metadado), não prosa. A medida de 64ch vale onde há
texto corrido — Conversa e Registro; não é violação que o cartão seja estreito.
