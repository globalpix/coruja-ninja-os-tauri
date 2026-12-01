# Hermes Mod — relatório medido, e o teste que acabou de rodar

Data: 2026-12-01. Clone raso de `github.com/cocktailpeanut/hermes-mod`
(commit `9662ac9`, 2026-03-31, versão `0.2.0`). Instalei e **rodei** na porta 3299.
Não li só o README.

## Backup feito antes de qualquer coisa

```
~/.hermes/backups/dark-alto-contraste.yaml.20261201-bak
~/.hermes/backups/config.yaml.20261201-bak
```

## O que ele é

Servidor Express (Node) com interface web: `server.js`, 967 linhas, na porta
**3210** por padrão. Dependências: `express`, `figlet`, `jimp`, `js-yaml`.
Ele lê e escreve direto em `~/.hermes/skins/` e em `~/.hermes/config.yaml`.

Testei: `/` responde 200, `/api/status` reconhece o nosso skin
(`dark-alto-contraste`) e conta 4 skins embutidos.

## O defeito, medido — não é boato

Fiz o teste mais honesto possível: peguei o nosso skin pelo próprio servidor dele
e devolvi **o mesmo conteúdo**, intacto, por PUT. Se ele fosse inocente, o arquivo
não mudaria.

Resultado: `PUT` respondeu 200 e o arquivo foi **destruído**. O `diff` contra o
backup mostrou:

```
colors: {}          ← todas as cores apagadas
banner_logo: ""     ← logo apagado
banner_hero: ""     ← arte apagada
```

A causa está no código dele, e é explícita:

```js
const COLOR_KEYS = ['banner_border','banner_title','banner_accent','banner_dim',
  'banner_text','ui_accent','ui_label','ui_ok','ui_error','ui_warn','prompt',
  'input_rule','response_border','session_label','session_border']
```

São **15 cores**. O nosso skin usa `background`, `ui_primary`, `ui_text`,
`ui_border`, `ui_tool`, `ui_thinking`, `status_bar_*`, `selection_bg`, `syntax_*`.
Nenhuma está na lista. Ele filtra por lista fixa e descarta o resto — inclusive a
chave `customCSS`, que nem aparece no `normalizeSkin`.

Ou seja: **não é o editor gráfico que apaga a barra de status por bug de UI. É o
`normalizeSkin` que joga fora qualquer chave fora da lista dele.** Qualquer skin
escrito para baixa visão perde tudo o que importa.

## Recuperado

Restaurei do backup e conferi: `diff -q` contra o backup = **idêntico**;
`customCSS` presente; `hermes config get display.skin` = `dark-alto-contraste`.

O processo do Hermes Mod está rodando na porta 3299 e vou derrubá-lo.

## Veredito

| Uso | Estado |
|---|---|
| Ver e comparar skins | ok |
| Editar as 15 cores dele | ok |
| **Salvar o NOSSO skin** | **destrói** — não usar |
| Publicar skin de terceiro | perde o que não está na lista dele |

Conclusão: serve como **inspetor** (ou para começar um skin do zero com as 15
cores dele), nunca como editor do `dark-alto-contraste`.

## O que ainda vale copiar dele

- `figlet` para gerar `banner_logo` a partir de texto.
- `jimp` para converter imagem em `banner_hero` (braille, rampa ASCII, blocos,
  pontos). Isso é bonito e não destrutivo — dá para gerar o texto com ele e colar
  no nosso YAML à mão.

## Terminal embaixo: ele já é embaixo

Medido no código (`src/app/right-sidebar/terminal/reveal-focus.test.ts`): o painel
`terminal` já está registrado com

```js
data: { placement: 'bottom', lifecycleKeepAlive: true }
```

e o layout é `split('column', [grupo workspace, grupo terminal])`. Ou seja: **o
terminal já mora embaixo**, na coluna, com a conversa em cima.

O que incomoda o Fabricio é que ele aparece como **aba** no grupo de baixo, e não
como faixa própria. Isso é ajuste de layout do desktop, não plugin: o SDK de
plugin permite `placement: 'bottom'` e `dock: { pane: 'workspace', pos: 'bottom' }`,
que é exatamente "abaixo da conversa". Um plugin pode fazer **um terminal novo**
nessa posição; mudar a posição do terminal nativo exige mexer no layout do app.

## Não verificado

- Se o terminal nativo pode ser re-docado por plugin (`ctx.runAction` lista só
  ações de view/navegação).
- A faixa de versão do cliente/backend: não localizei o componente no código.
