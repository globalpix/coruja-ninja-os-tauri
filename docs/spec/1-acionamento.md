# 1 — Acionamento

Status: revisada (1 rodada de revisor cego, 12 apontamentos, todos tratados).
Aguardando aprovação do Fabricio.
Escopo: só features. Nada aqui descreve como é feito, só o que se observa.

## 1.1 O que esta seção decide

Como o Fabricio chama a Major. Três caminhos: a **tecla**, o **ícone** e a
**voz**. Esta seção define o que cada um faz, o que acontece quando o sistema já
está ocupado, e o que acontece quando o acionamento falha.

## 1.2 O princípio que manda em tudo

O acionamento tem de funcionar **sem olhar a tela e sem usar o mouse**. Se
depender de ver o ícone, falhou. Se depender de acertar o lugar certo da tela,
falhou.

Disto decorre a regra mais importante da seção: **todo acionamento produz
retorno sonoro**. Um acionamento silencioso é indistinguível de um acionamento
que não funcionou. O retorno muda conforme o caso (1.3.4), mas nunca é silêncio.

## 1.3 Definições (para não haver duas leituras)

- **1.3.1 Sem janela** — o Coruja está rodando, vive na bandeja, e nenhuma janela
  está visível. É o estado normal de repouso.
- **1.3.2 Encerrado** — nenhum processo do Coruja está rodando.
- **1.3.3 Escuta ativa** — o microfone está aberto e a fala do Fabricio está
  sendo aceita. É um estado com início observável (o Coruja registra o momento).
- **1.3.4 Tipos de retorno sonoro** — são três, e são diferentes entre si:
  - **Abertura**: dois tons ascendentes, cerca de 120 ms. Usado quando o
    acionamento muda o estado para escuta.
  - **Estado**: um tom único e grave, cerca de 60 ms, mais baixo que os outros.
    Usado quando o acionamento não muda nada, só confirma que a tecla funcionou.
  - **Erro**: três tons descendentes, cerca de 300 ms.
- **1.3.5 Travada** — janela aberta que não responde a comando em 3 segundos:
  não fala, não muda de estado, não registra.
- **1.3.6 Atalho em conflito** — outro programa já captura a mesma combinação, de
  modo que o Coruja não a recebe.

## 1.4 Os três caminhos

### A. Tecla de atalho global (principal, no MVP)

- **RF-1.1** Funciona com qualquer programa em primeiro plano, e funciona tanto
  com o Coruja **sem janela** quanto **encerrado**. O Fabricio não precisa
  trazer nada para frente antes de apertar.
- **RF-1.2** Atalho padrão `Ctrl+Alt+M`, trocável por ele sem reinstalar nada.
- **RF-1.3** O som de abertura começa em até **300 ms** contados do instante em
  que o Coruja registra a tecla. A escuta ativa em até **1 s**.
- **RF-1.4** Com a janela aberta e ociosa, a tecla **não abre uma segunda**. Ela
  põe a existente em escuta.
- **RF-1.5** Com o Coruja já **ouvindo**, a tecla não reinicia a escuta nem
  apaga o que já foi dito: dá o retorno de **estado** e segue ouvindo.
- **RF-1.6** Com a Major **falando**, a tecla **corta a fala e abre escuta** —
  tecla é intenção explícita. O trecho não ouvido fica registrado e pode ser
  repetido com um pedido curto. Cortar sem abrir escuta é regra da seção 8.
- **RF-1.7** Com o Coruja **executando** tarefa, a tecla não abre outra janela:
  informa em uma frase que está executando, e aceita comando novo.

### B. Ícone na barra (secundário, no MVP)

- **RF-1.8** Clicar no ícone faz o mesmo que a tecla: mesmo som, mesmo tempo,
  mesma janela, e as mesmas regras RF-1.4 a RF-1.7 em cada estado.
- **RF-1.9** O ícone mostra o estado atual: sem janela, ouvindo, executando,
  falando, com erro. A diferença de estado **nunca** é só cor — muda também a
  forma do ícone e o texto que aparece ao passar por cima.
- **RF-1.10** O ícone é o caminho de quem vê. Ele **não substitui** a tecla, não
  é pré-requisito de nada, e nenhum comportamento essencial depende dele.

### C. Wake word "e aí, Major" (fase 2, fora do MVP)

- **RF-1.11** Não entra no MVP. O MVP entrega com tecla e ícone. A wake word é o
  passo seguinte, quando a versão estável do OpenJarvis tiver o recurso.
- **RF-1.12** Quando entrar, é **opt-in**: ligada só se ele ligar, desligável a
  qualquer momento, e **todo ligar e desligar é confirmado em voz** — ele precisa
  saber pelo ouvido se o microfone está aberto.
- **RF-1.13** No modo wake word o microfone fica aberto continuamente, e o áudio
  pode ser processado **apenas para reconhecer a frase**. Nada é gravado,
  guardado, transcrito ou enviado antes da confirmação sonora.
- **RF-1.14** O som de confirmação vem **antes** de qualquer gravação. Um falso
  positivo (TV, conversa, barulho) resulta em um som e nada mais.
- **RF-1.15** Antes de entrar, medir o custo: microfone sempre aberto consome
  processamento. Se estourar o orçamento de desempenho, o recurso não entra.

## 1.5 O que acontece em cada estado

| Estado | Tecla | Ícone | Retorno sonoro |
|---|---|---|---|
| Encerrado | Sobe, abre, escuta | Sobe, abre, escuta | Abertura |
| Sem janela | Abre, escuta | Abre, escuta | Abertura |
| Sem janela, executando | Abre, informa em uma frase que está executando, aceita comando | Reflete estado | Abertura, e a frase de ocupado |
| Ouvindo | Nada muda; segue ouvindo | Reflete estado | Estado |
| Executando, com janela | Não abre outra; informa em uma frase | Reflete estado | Estado, e a frase de ocupado |
| Falando | Corta a fala, abre escuta | Reflete estado | Abertura |
| Travada | Tenta reativar (1.6) | Reflete estado | Erro |

## 1.6 Conflitos e falhas de acionamento

- **RF-1.16** Se o atalho estiver em conflito, o Coruja avisa **em voz** no
  momento em que ele tenta usar, e conduz a escolha de outra combinação por voz
  ("aperte a combinação que você quer"). Nunca fica em silêncio esperando que ele
  descubra sozinho.
- **RF-1.17** Se o Windows bloquear a tecla global, o Coruja diz em voz e oferece,
  na hora, trocar de combinação — a saída é outra tecla, nunca o mouse. O ícone
  continua existindo, mas não é a saída.
- **RF-1.18** Se o microfone estiver ocupado ou indisponível, o Coruja **diz**
  que não conseguiu ouvir. Nunca abre em silêncio como se estivesse ouvindo.
- **RF-1.19** Se a janela estiver **travada**, a tecla tenta reativá-la. Se não
  conseguir em até 3 segundos, o Coruja **oferece reiniciar em voz**, espera
  resposta, e **não reinicia sozinho**.
- **RF-1.20** Se ele abrir o Coruja pelo menu do Windows enquanto já existe uma
  instância, a segunda tentativa foca a existente. Nunca nasce uma segunda
  instância, nem órfã.
- **RF-1.21** Existe uma **tecla de socorro**: abre escuta mesmo quando o atalho
  principal está em conflito, bloqueado ou foi esquecido. Uma tecla só, também
  trocável. **Nunca** usa a mesma família do principal — se a principal for
  `Ctrl+Alt+...`, a de socorro não é `Ctrl+Alt+...`.
- **RF-1.21.1** Os dois papéis nunca usam a mesma modificadora inicial. A de
  abrir, a de socorro e a de segurar-para-falar ficam em **famílias diferentes**
  (por exemplo: uma com `Win`, uma só com tecla de função, uma com `Ctrl+Alt`),
  para que a queda de uma não derrube a outra.
- **RF-1.22** Antes de o Coruja entrar no ar, ele **testa** as três combinações
  contra os programas que já capturam teclas no Windows. Se alguma estiver
  ocupada, **diz isso em voz na primeira abertura** e propõe outra. Nunca
  entrega um atalho que não funciona.
- **RF-1.22.1** A **primeira abertura** fala o esquema inteiro em voz, uma vez,
  em ordem: "abrir é X, socorro é Y, segurar para falar é Z". Depois disso não
  repete, só quando o esquema mudar.

### D. Microfone clicável na janela (novo, entra no MVP)

Duas manias de uso, e as duas valem: **segurar** e **tocar**. O mesmo botão faz
as duas, porque o sistema distingue um toque curto de uma pressão longa.

- **RF-1.23** **Segurar** o botão do microfone abre escuta imediatamente, com o
  som de abertura. **Soltar** encerra a fala e manda o que foi dito.
- **RF-1.24** **Tocar e soltar** abre escuta **travada**: ela continua ouvindo
  até a fala terminar sozinha ou até um segundo toque no mesmo botão.
- **RF-1.25** O segundo toque **encerra a fala e manda o dito** — nunca descarta.
  Existe comando separado de descartar (seção 8).
- **RF-1.26** O limiar entre toque e pressão longa é **300 ms**. Abaixo disso é
  toque; acima, é segurar. O limiar é ajustável por ele, porque quem tem tremor
  ou dificuldade motora segura por mais tempo sem querer.
- **RF-1.27** O botão é grande, com borda grossa, e o estado (parado, ouvindo,
  travado) muda de **forma**, não só de cor. É para ser visto com a lupa, não
  para o dedo acertar por tentativa.
- **RF-1.28** O botão **não** depende do microfone ter sido aberto pela tecla. Ele
  é entrada independente, com as mesmas regras de som.

### E. Teclas do modo "segurar para falar" (acessibilidade sem mouse)

- **RF-1.29** Uma tecla única, **segurar para falar**: segurar abre escuta,
  soltar manda. Funciona igual ao botão segurado, sem mouse.
- **RF-1.30** Ela **não** é a mesma do atalho principal. Uma abre e trava; a outra
  só fala enquanto está apertada. Os nomes ficam distintos na configuração e a
  diferença é dita em voz na primeira vez.
- **RF-1.31** A escolhida não pode ser uma combinação que o Windows reserve para
  o próprio sistema. Se for, o Coruja recusa, diz por quê e sugere outra.

## 1.6.1 Combinações proibidas (reservadas pelo Windows)

Estas nunca são aceitas silenciosamente: `Ctrl+Alt+Del` (o sistema não entrega a
nenhum programa), `Alt+Tab`, `Alt+F4`, `Ctrl+Esc`, `Win+L`, `Ctrl+Shift+Esc`, e
as combinações `Ctrl+Alt` com as **setas** (reservadas pelo driver de vídeo em
muitas máquinas Windows). Se ele escolher uma destas, o Coruja explica e pede
outra.

## 1.6.2 Teste real nesta máquina (verificado em 2026-11-30)

Não é suposição: cada combinação abaixo foi **registrada de fato** no Windows do
Fabricio e depois liberada. "Ocupada" é medida, não teoria (erro 1409 = outra
aplicação já usa).

| Combinação | Estado medido |
|---|---|
| `Ctrl+Alt+M` | **OCUPADA** |
| `Ctrl+Alt+Space` | **OCUPADA** |
| `Win+Alt+M` | OCUPADA |
| `Win+Shift+Space` | OCUPADA |
| `Win+Shift+C` | OCUPADA |
| `Ctrl+Win+Space` | OCUPADA |
| `Win+Alt+Space` | **LIVRE** |
| `Win+Alt+J` | **LIVRE** |
| `Win+Alt+V` | **LIVRE** |
| `Ctrl+Alt+J` | LIVRE |
| `F9` | LIVRE |
| `F8` | LIVRE |

**Consequência dura:** a combinação sugerida antes (`Ctrl+Alt+M`) e a preferida
dele (`Ctrl+Alt+Space`) estão **as duas ocupadas** nesta máquina. Não dá para
especificar nenhuma das duas como padrão.

**Atribuição (hipótese, não confirmada):** nesta máquina rodam Alienware Command
Center, NVIDIA GeForce Overlay e o VoiceStudio — os três capturam atalhos. Qual
dos três segura qual combinação ainda não foi medido. Isso não muda a conclusão:
ocupado é ocupado.

**Regra que sai disto:** a especificação **não fixa** combinação padrão. Ela fixa
que (a) o padrão proposto é medido em cada máquina com o mesmo teste acima, (b) a
escolha final é dita em voz na primeira abertura, e (c) se a escolhida estiver
ocupada, ele ouve o motivo e escolhe outra na hora — nunca descobre pelo silêncio.

## 1.6.3 Riscos de "pânico" do Windows conhecidos

- **Tecla que sumiu.** Outro programa captura a combinação depois que o Coruja já
  a registrou. Ele não recebe aviso: simplesmente para de responder. Por isso
  RF-1.22: o teste acontece antes de entrar no ar, e de novo a cada abertura.
- **Driver de vídeo.** Em máquinas Windows com driver Intel, `Ctrl+Alt` mais
  setas pode ficar preso ao driver, e liberar no painel nem sempre funciona.
  Evitar essa família, não brigar com ela.
- **Modo elevado.** Quando outro programa roda como administrador, ele pode
  "engolir" a tecla antes do Coruja. Se o Coruja estiver no nível normal, a tecla
  pode falhar em janelas elevadas. Isso é limitação do Windows e o Coruja deve
  dizer quando acontece, não fingir que funcionou.
- **Jogos e tela cheia.** Alguns programas em tela cheia capturam tudo. A saída
  continua sendo a tecla de socorro e o botão do microfone.


## 1.7 Regras duras

1. Nenhum acionamento termina em silêncio total.
2. Nenhum áudio é guardado, transcrito ou enviado antes do som de confirmação.
3. Nunca existe mais de uma janela nem mais de uma instância.
4. Nenhum comportamento essencial depende do mouse, do ícone ou da visão.
5. Abertura, Estado e Erro soam diferentes entre si. Se soarem parecidos, a regra
   1 vira mentira.

## 1.8 Como se mede (para os critérios não serem opinião)

- **Tempo** — t0 é o registro da tecla pelo Coruja; t1 é o primeiro som audível;
  t2 é a escuta ativa registrada. Medir **20 repetições**: todas as 20 com t1
  abaixo de 300 ms e t2 abaixo de 1 s, e a mediana de t1 abaixo de 150 ms.
- **Sons distintos** — de tela coberta, o Fabricio ouve os três retornos em ordem
  embaralhada, 10 vezes, e diz qual ouviu. Acerto em **10 de 10**; abaixo disso o
  desenho do som volta para a mesa.

## 1.9 Critérios de aceite
- **CA-1.1** Com o Coruja **sem janela** e outro programa em primeiro plano, a
  tecla produz som em menos de 300 ms e escuta ativa em menos de 1 s.
- **CA-1.2** Com o Coruja **encerrado**, o mesmo critério de CA-1.1.
- **CA-1.3** Apertar a tecla duas vezes seguidas não produz duas janelas.
- **CA-1.4** Abrir o Coruja pelo menu do Windows com ele já rodando não cria
  segunda instância nem janela extra.
- **CA-1.5** Apertar a tecla enquanto ela fala corta a fala, abre escuta, e o
  trecho cortado pode ser repetido por um pedido curto.
- **CA-1.6** Apertar a tecla enquanto ela já ouve não apaga a fala em andamento e
  produz o retorno de estado.
- **CA-1.7** Clicar no ícone, em qualquer estado da tabela 1.5, produz o mesmo
  resultado da tecla no mesmo estado.
- **CA-1.8** Com o microfone desligado no Windows, ela fala que não conseguiu
  ouvir — não fica muda e não finge estar ouvindo.
- **CA-1.9** Com o Coruja executando, a tecla não abre outra janela e informa a
  ocupação em uma frase.
- **CA-1.10** Trocar o atalho sem reinstalar: a **primeira** pressão do novo
  atalho já funciona, sem fechar e abrir o Coruja e sem reiniciar o computador.
- **CA-1.11** Com outro programa ocupando `Ctrl+Alt+M`, o Coruja avisa em voz e
  aceita uma combinação nova escolhida por ele.
- **CA-1.12** Os três retornos sonoros passam no teste de 10 acertos em 10.
- **CA-1.13** Segurar o botão do microfone e soltar depois de 2 segundos: a
  escuta abre no apertar com som, e o dito é enviado no soltar.
- **CA-1.14** Tocar e soltar rápido (abaixo de 300 ms): a escuta fica travada e
  continua depois de a mão sair. Um segundo toque encerra e **envia** o dito.
- **CA-1.15** Segurar 10 segundos sem falar e soltar: ela não envia vazio e diz
  que não ouviu nada.
- **CA-1.16** Com o atalho principal ocupado por outro programa, a **tecla de
  socorro** abre escuta no primeiro toque.
- **CA-1.17** Escolher `Ctrl+Alt+Del` ou `Win+L` na configuração: o Coruja
  recusa, explica por quê em voz e mantém a combinação anterior funcionando.
- **CA-1.18** Na primeira abertura em uma máquina onde o atalho principal já
  está ocupado, ela avisa em voz antes de ele tentar usar.
- **CA-1.19** Segurar a tecla de falar, falar uma frase e soltar: a frase é
  enviada no soltar, sem precisar de segunda tecla.
- **CA-1.20** Na primeira abertura, ela fala os três — abrir, socorro, segurar
  para falar — na ordem, e não repete na segunda abertura.
- **CA-1.21** As três combinações em uso pertencem a famílias diferentes: nenhuma
  das três começa com a mesma modificadora das outras duas.
- **CA-1.22** Forçar a combinação de socorro para a mesma família da principal:
  o Coruja recusa e explica.

## 1.10 Fora de escopo desta seção

- Palma ou qualquer acionamento por gesto.
- Wake word no MVP (fica para a fase 2, com as regras 1.11 a 1.15).
- Acionamento pelo celular.
- Acionamento por outro programa ou por linha de comando.
- Ligar o Coruja junto com o Windows (decidir depois; não é requisito do
  acionamento).

## 1.11 O que preciso decidir com o Fabricio

Medido na máquina dele, então sem "acho":

1. **Abrir:** `Ctrl+Alt+M` e `Ctrl+Alt+Space` estão **ocupados**. Proposta:
   `Win+Alt+Space` (medido livre). Aceita?
2. **Segurar para falar:** `F9` (medido livre) — tecla única, sem modificadora,
   é o que menos briga. Aceita?
3. **Socorro:** `Win+Alt+J` (medido livre e em família diferente da principal).
   Aceita?
4. O ícone fica na bandeja do sistema (canto) ou flutuando sobre a tela?
5. O retorno de abertura é só bipe, ou ele quer a voz dizendo "oi"?

## 1.12 Uma decisão que tomei nesta revisão e ele pode derrubar

**Tecla durante a fala corta e abre escuta** (RF-1.6). Escolhi isso porque tecla
é intenção explícita, e quem não enxerga a tela não tem como "esperar a resposta
terminar" sem ficar preso. Se ele preferir que a tecla só corte, sem abrir
escuta, muda em uma linha.

## Histórico de revisão

- 2026-11-30 — revisão cega 1: 12 apontamentos. Tratados: definição de estados e
  de escuta ativa, protocolo de medição, separação dos três sons, contradição do
  silêncio na tabela, saída do atalho bloqueado sem mouse, instância única,
  áudio antes da confirmação no modo wake word, janela travada, e três perguntas
  que reabriam decisão já tomada (removidas).
- 2026-11-30 — decisão do Fabricio por voz: entra **microfone clicável** (segurar
  e tocar) e **tecla segurar-para-falar** (RF-1.23 a RF-1.31, CA-1.13 a CA-1.19).
  Entram também tecla de socorro, teste de conflito antes de entrar no ar, lista
  de combinações reservadas pelo Windows e os riscos conhecidos de captura de
  tecla (1.6.1 e 1.6.3).
- 2026-11-30 — **teste real de registro de atalho** no Windows do Fabricio
  (1.6.2). Resultado: `Ctrl+Alt+M` e `Ctrl+Alt+Space` **ocupados**; `Win+Alt+Space`,
  `Win+Alt+J`, `Win+Alt+V`, `Ctrl+Alt+J`, `F9` e `F8` livres. A especificação
  deixa de fixar combinação e passa a exigir famílias diferentes para os três
  papéis (RF-1.21.1) e anúncio do esquema na primeira abertura (RF-1.22.1).
