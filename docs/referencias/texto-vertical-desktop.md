# Texto "em pé" no Hermes Desktop — causa medida e o seu pedido de ícones

Medido em 2026-12-01 lendo o código do app. Não é bug: é decisão de design.

## Não foi você que mexeu

O texto vertical está escrito no código, de propósito:

`src/components/ui/pane-tab.tsx:28-29`

```js
const TAB_VERTICAL =
  'w-full max-h-48 justify-center not-first:border-t ... [writing-mode:vertical-rl]'
```

E no Kanban, `src/plugins/kanban/board.tsx:448`:

```jsx
<span className="... [writing-mode:vertical-rl]">{label}</span>
```

`writing-mode: vertical-rl` é a instrução que gira o texto. Ele aparece quando a
**barra de abas está na vertical** (trilho lateral) e nas colunas do Kanban
quando estão estreitas. Nenhuma configuração sua causa isso.

## Por que existe

Letra de 11 pixels ("0.6875rem") girada é a forma que o app encontrou de caber
muitas abas numa faixa estreita. Para quem enxerga bem, funciona. Para baixa
visão, é ruim de três jeitos:

- texto girado perde familiaridade de leitura;
- 11 px é pequeno demais para você;
- "em pé" quebra a varredura visual que você faz naturalmente.

## O que você pediu, e é a solução certa

**Ícone em vez de texto**, com `outline` quando inativo e `preenchido` quando
selecionado, tamanho decente, alto contraste.

Isso é exatamente o padrão do VS Code e resolve os três problemas de uma vez:

| Antes | Depois |
|---|---|
| palavra girada a 11 px | ícone de 20–24 px na vertical |
| ocupa 48 px de altura de texto | ícone é quadrado, cabe igual |
| precisa ler | reconhece pela forma |
| seleção = cor do texto | seleção = ícone preenchido + barra de destaque |

O app **já tem** um componente de ícone (`Codicon`, `icons.*`) e o SDK de plugin
expõe `icons.*` — não precisa desenhar nada.

## Onde isso pode ser feito — e o limite honesto

- **Pane-tab e Kanban são componentes do app**, não do plugin. Para trocar texto
  por ícone **neles**, é mudança no código do Hermes Desktop (ou um tema com
  `customCSS` que esconda o rótulo — mas aí perde a informação, o que é pior).
- **O painel do Coruja, feito como plugin, já nasce com ícones** — é escolha
  nossa, e é a hora certa de fazer.
- Alternativa sem tocar no app: usar `customCSS` para **aumentar** a fonte das
  abas verticais e dar mais contraste. Não resolve o texto girado, mas melhora a
  legibilidade hoje.

## Recomendação

1. Curto prazo (hoje, sem mexer no app): `customCSS` no nosso skin —
   aumento de fonte das abas verticais e cor mais forte. Melhora sem risco.
2. O painel do Coruja, quando eu fizer o plugin, já com ícones outline/filled.
3. Trocar o componente nativo por ícones: é contribuição para o projeto
   (upstream), não configuração. Precisa de PR, e é o tipo de coisa que vale
   mandar para eles porque serve a qualquer usuário de baixa visão.

## Não verificado

- Se o Hermes tem chave de skin para tamanho de fonte das abas (não achei; o
  `customCSS` cobre).
- Se as abas verticais aparecem no seu layout atual ou se é o Kanban apenas —
  não vi a tela.
