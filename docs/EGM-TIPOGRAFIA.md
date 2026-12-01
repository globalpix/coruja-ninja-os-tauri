# Escala tipográfica do painel — papéis, não tamanhos

Base: `html { font-size: 20px }`. Tudo em `rem`, para a Lupa e o zoom escalarem juntos.
Fonte: Segoe UI (já instalada). Mono só onde o alinhamento carrega informação.

## Os sete papéis

| Papel | Serve para | O que o distingue |
|---|---|---|
| **Título da tela** (`h1`) | "Coruja — Mission Control" | maior + peso 700 + `balance` |
| **Seção** (`h2`) | "Registro do painel", "Contexto" | 1 degrau abaixo do título, peso 700 |
| **Subtítulo** (`h3`) | nome de tarefa, cabeçalho de cartão | peso 600, sem caixa alta |
| **Corpo** | frase de estado, aviso, conversa | peso 400, medida 45–75ch |
| **Rótulo** | "Regiões:", "Alt+1" | peso 700 + caixa alta + tracking largo |
| **Dado** | contadores: 11 tarefas, 4 contêineres | peso 700 + `tabular-nums` |
| **Metadado** | "verificado às 12:02", rodapé | menor da escala, peso 400, nunca abaixo de 7:1 |

## Por que peso, não só tamanho

Com base em 20px, tamanhos adjacentes ficam a 3–4px de distância — o olho não separa.
O contraste tem que vir do **peso** junto com o tamanho:

- Corpo 400 → Rótulo 700: separação por peso, sem mudar tamanho.
- Dado 700 + tabular → Rótulo 700 + caixa alta: separação por caixa e medida, não por cor.
- Metadado: o único papel que pode ser menor, e mesmo assim com 400 e 14.5:1 de contraste.

## Medida de leitura

- Corpo: `max-width: 65ch` (dentro de 45–75ch). Em coluna estreita, deixar o container mandar.
- Conversa do chat: `max-width: 70ch`.
- Sem `ch` em tabela de tarefas — o dado manda.

## Texto claro em fundo escuro

Texto branco sobre preto "engorda" óptico e perde definição nas hastes finas:

- +1 degrau de peso em relação ao equivalente em fundo claro (corpo 400 → já em 400 com Segoe UI é aceitável; nos matizes menores, 500).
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
  --tipo-corpo: 400 1.15rem/1.65 "Segoe UI", "Segoe UI Variable Text", system-ui, sans-serif;
  --tipo-rotulo: 700 0.9rem/1.4 "Segoe UI", system-ui, sans-serif;
  --tipo-dado: 700 1.35rem/1.2 "Segoe UI", system-ui, sans-serif;
  --tipo-metadado: 400 0.85rem/1.5 "Segoe UI", system-ui, sans-serif;
  --tipo-codigo: 400 0.95rem/1.55 Consolas, "Cascadia Mono", monospace;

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

## Verificação (o que medir depois de aplicar)

- [ ] Os sete papéis reconhecíveis **sem ler** o texto (olhar de longe, com a Lupa em 200%).
- [ ] Nenhum `font-size` abaixo de 17px.
- [ ] Corpo entre 45 e 75 caracteres por linha no chat e no texto de estado.
- [ ] Nenhum contraste abaixo de 7:1 (autoteste cobre).
- [ ] Zoom do navegador em 200% sem quebra de layout.
