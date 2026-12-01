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
