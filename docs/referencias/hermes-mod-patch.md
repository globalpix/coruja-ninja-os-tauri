# Hermes Mod — patch medido: o que ele conserta e o que ainda quebra

Medido em 2026-12-01. Fork temporário em `/tmp/hm` a partir de
`cocktailpeanut/hermes-mod` (`9662ac9`, v0.2.0).

## Duas correções minhas ao relatório anterior

| eu disse | medido |
|---|---|
| "apaga o `customCSS`" | ele **não lê** `customCSS`, então o YAML gravado sai sem a chave e o CSS desaparece do arquivo. Efeito igual, causa diferente: não é apagado, é omitido na regravação |
| "Hermes Mod é oficial da Nous" (você falou) | **não é** — autor `cocktailpeanut`, e-mail pessoal, nenhum vínculo declarado com a Nous |

## O patch

`tools/hermes-mod-patch.js` — duas mudanças no `server.js` do Mod:

1. `COLOR_KEYS` deixa de ser lista fixa de 15 e passa a ser lida da skin
   `default` do Hermes instalado (**28 cores**).
2. `customCSS` entra na saída (cortado em 32 KiB, como o Hermes lê).
   As cores passam a iterar as chaves que vierem em vez da lista.

Idempotente, faz backup `server.js.bak-<ts>` antes de tocar.

## O que o patch conserta — teste real, servidor rodando

GET do skin pelo servidor do Mod → **21 cores** (antes eram 15, e as
`status_bar_*` agora estão lá) e **`customCSS` de 3.519 caracteres preservado**.

Isso é o que você precisa: o CSS de acessibilidade sobrevive a uma regravação.

## O que ele NÃO conserta, e é o mais grave

Fiz o teste honesto: GET do skin e PUT do **mesmo conteúdo**. O arquivo voltou
com **62 linhas de diferença**, e as que desapareceram são:

```
background: "#101010"
ui_primary: "#FFFFFF"
ui_text: "#F5F5F5"
ui_border: "#AAAAAA"
ui_tool: "#80E5FF"
ui_thinking: "#DDDDDD"
```

Ou seja: **as cores que o nosso skin realmente usa no desktop não estão no
`default` do Hermes**. O `default` tem 28 (paleta de terminal + barra de status);
o nosso skin usa nomes de tema do desktop (`background`, `ui_primary`, `ui_text`,
`ui_border`, `ui_tool`, `ui_thinking`, `syntax_*`) que nem aparecem nela.

Nenhuma lista fixa resolve isso. A correção certa seria o patch iterar
`Object.keys(colors)` — está escrito no script — **mas o `server.js` do Mod já
agrupa os campos por lista em outro ponto antes**, e o PUT grava pelo caminho
normalizado. Por isso o arquivo ainda perde essas 6 cores.

### Conclusão prática

**Hermes Mod, mesmo com patch, não serve para salvar o `dark-alto-contraste`.**

Serve para:
- **criar skin novo do zero** (aí não há nada a perder);
- **ver e comparar** skins;
- `figlet`/`jimp` para gerar `banner_logo` e `banner_hero`.

O skin restaurado do backup, `diff -q` idêntico, 6 cores do desktop de volta,
Mod parado.

## E a animação de abertura?

**`banner_logo` e `banner_hero` são do banner do terminal.** O desktop não lê
esses campos — `grep` em `apps/desktop/src` não acha nenhuma referência. Então:

- no terminal: arte ASCII animada, pronto para usar;
- no desktop: precisa ser **plugin** (área `routes`, página inteira no painel de
  trabalho) ou CSS puro no `customCSS`. Não é configuração de skin.

## Não verificado

- O caminho exato pelo qual o `server.js` regrava as cores (onde a lista entra
  antes do `normalizeSkin`) — não fui atrás porque o veredito já está fechado.
- Se a área `routes` do SDK aceita `/` (raiz) como caminho da página de início.
