# Vídeo do Harry: skins do Hermes e o caminho do Coruja

Fonte: https://youtu.be/axsCvofEhTw (2min18, 60 segmentos de legenda).
Transcrição completa obtida; **não** houve revisão audiovisual.

## O que o vídeo ensina, de fato

O autor troca o tema padrão do Hermes por um personalizado, e mostra o caminho
real:

1. **Skins são arquivos YAML** numa pasta do Hermes. Escolheu um de um projeto do
   GitHub, colou na pasta, e ele virou uma opção no menu de skins.
2. **Mudar cor não basta para acessibilidade.** Ele diz, literalmente, que o
   problema do skin que usou era a **barra de status**: "é muito difícil ver
   coisas como o contexto e a duração da sessão". Ele precisou mexer nas cores da
   barra de status e testar.
3. **Cor como informação de estado:** ele queria que o contexto alto ficasse
   **vermelho** em vez de acinzentado. Como não tinha como gerar contexto alto de
   verdade, forçou um contexto baixo só para conferir a cor.
4. **Há um editor visual** (projeto "hermes mod"), mas ele **apaga as
   configurações da barra de status**. Nas palavras dele: "isso é algo a se
   observar se você decidir usar esse método".
5. Editar o YAML na mão funciona; editores prontos têm perda de configuração.

## Por que isso importa para o Coruja

Isto é uma **confirmação medida** do que o Fabricio pediu, vinda de um terceiro
que não sabe do nosso projeto:

- a barra de status é o ponto onde a informação fica ilegível para quem tem baixa
  visão;
- cor precisa carregar **estado** (vermelho = contexto alto), não estética;
- ferramenta pronta de tema pode destruir justamente o que mais importa.

## O que nós já temos, e que é mais avançado

Já existe nesta máquina `~/.hermes/skins/dark-alto-contraste.yaml`, e ele já está
ativo (`display.skin` no `config.yaml`). Ele foi escrito para baixa visão: fundo
escuro, texto claro, foco amarelo, bordas visíveis, e cores de estado distintas
(verde ok, amarelo atenção, vermelho erro).

O vídeo demonstra o problema; nós já temos a solução escrita. O que falta é o
passo seguinte, que o vídeo não cobre: **a interface conversacional com microfone
dentro do Hermes**.

## Decisão que sai daqui

Não precisamos copiar skin de ninguém. O caminho é evoluir o nosso YAML e, se
preciso, o desktop — nunca usar editor de tema de terceiro que apague a barra de
status.

## O que NÃO foi verificado

- Se o editor "hermes mod" do vídeo existe e continua funcionando (não pesquisei).
- Se o nosso skin cobre todos os tokens que o desktop usa hoje (o vídeo mostra que
  a barra de status tem tokens próprios; o nosso arquivo tem, mas não comparei
  token a token com o `skin_engine.py`).
- A aparência visual: não vi o vídeo, só a legenda.

---

# Segunda busca: o que mais existe sobre skins do Hermes (2026-12-01)

Pesquisa no YouTube e na web, com as legendas dos vídeos lidas de verdade.

## O achado principal: documentação oficial lista o que o nosso skin NÃO tem

A página oficial `/docs/user-guide/features/skins` enumera **mais tokens** do que
o nosso arquivo usa. Os que faltam no nosso:

- `voice_status_bg` — fundo do selo do modo de voz. Relevante direto: é o
  indicador que aparece quando o microfone está ativo.
- `selection_bg` — fundo da seleção de texto do mouse.
- `completion_menu_meta_bg` e `completion_menu_meta_current_bg`.
- `status_bar_strong` e `status_bar_dim`.
- `diff_added`, `diff_removed`, `diff_added_word`, `diff_removed_word`.
- `syntax_*` (nós temos quatro; a doc cita como grupo).

E dois recursos que não usamos e que são **de acessibilidade**:

1. **`customCSS`** — CSS cru injetado no desktop e no dashboard, até 32 KiB,
   sobrevive a atualização do app. É onde se conserta opacidade herdada de
   `--ui-text-tertiary/quaternary`, foco, seleção e tooltip. (Já mapeado na
   referência `themes.md` do skill.)
2. **`branding`** completo: `agent_name`, `welcome`, `goodbye`, `response_label`,
   `prompt_symbol`, `help_header`. Ou seja: o Coruja pode **se apresentar pelo
   nome** na abertura do terminal, sem plugin.

## O que os vídeos realmente ensinam

- **Muse Glimmer + Hermes** (`cmENEolUtM4`, 13min58): o autor começa o vídeo
  trocando o skin para `slate` e diz que isso "muda um pouco a UI". Fim da parte
  de skin. O resto é modelo local. **Não agrega.**
- **Tutorial Windows em francês** (`7V4K677znSI`, 24min18): troca para modo
  escuro porque estava "ofuscado pela interface" e ajusta o layout. **O detalhe
  útil**: o motivo da troca é conforto visual, não estética — o mesmo motivo do
  Fabricio.
- **`hermes-Custom-CLI-Themes`** (GitHub, Sahil-SS9): um pacote de skins com
  `SCHEMA.md`, `template.yaml` e `CONTRIBUTING.md`. É o único lugar que vi com
  **esquema documentado** para quem quer publicar skin.
- **hermesskins.io**: site de terceiro que coleta skins e tem guia passo a passo.
- **Hermes Mod** (cocktailpeanut): editor visual, instala com `npx -y hermes-mod`,
  converte imagem em ASCII art para `banner_hero`, e salva em `~/.hermes/skins/`.
  O vídeo do Harry já avisou: ele **apaga a configuração da barra de status**.

## Conclusão para o Coruja

Nada aqui muda a direção, mas mudam **três coisas concretas**:

1. Nosso skin está **incompleto** — falta `voice_status_bg`, que é justamente o
   indicador do microfone. Isso é bug de acessibilidade no nosso arquivo.
2. `customCSS` é a alavanca certa para o que cor não resolve (foco, seleção,
   opacidade herdada). Não precisamos de plugin para isso.
3. `branding.agent_name` permite o Coruja/Marjorie se apresentar sem código.

## O que NÃO foi verificado

- Se o `dark-alto-contraste.yaml` atual passa nos testes de contraste que a doc
  exige (7:1) — não calculei ainda.
- Se o Hermes Mod ainda funciona (não instalei; e o vídeo avisa que ele apaga
  configuração).
- Se `voice_status_bg` realmente afeta o desktop ou só o CLI/TUI.

