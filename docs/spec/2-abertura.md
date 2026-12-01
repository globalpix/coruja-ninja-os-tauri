# 2 — Abertura

Status: escrita e revisada (revisão adversarial, NÃO cega — ver Histórico).
Aguardando aprovação do Fabricio.
Escopo: só features. Nada aqui descreve como é feito, só o que se observa.

## 2.1 O que esta seção decide

O que acontece **entre o acionamento da seção 1 e a primeira fala sua**. A seção
1 termina com o Coruja ouvindo. Esta começa exatamente ali e responde quatro
perguntas: ela fala o quê, quando, depois de verificar o quê, e em quanto tempo.

## 2.2 O princípio que manda em tudo

**Ela nunca diz que está pronta antes de saber que está.** "Sistemas online" é
uma afirmação, e afirmação falsa em voz é pior que silêncio — quem não vê a tela
não tem como desconfiar dela. A frase de abertura é um **atestado**, não um
cumprimento.

Daí a regra: a abertura é **medida** (teto de 1,5 s, 2.9) e quando uma peça está
quebrada ela diz **qual**. Nunca anuncia o conjunto como bom quando uma peça está
ruim.

## 2.3 Definições (para não haver duas leituras)

- **2.3.1 Abertura** — o intervalo entre a escuta ativa (1.3.3) e o fim da
  primeira fala do Coruja.
- **2.3.2 Verificação** — o conjunto de checagens de 2.6, feitas dentro da
  abertura, antes de qualquer palavra.
- **2.3.3 Pronta** — todas as checagens obrigatórias passaram.
- **2.3.4 Pronta com ressalva** — uma ou mais checagens **não obrigatórias**
  falharam. Ela funciona, e diz o que está faltando.
- **2.3.5 Degradada** — uma checagem **obrigatória** falhou. Ela fala a frase de
  degradada (2.7.3) e não obedece comando que dependa da peça quebrada (o que ela
  responde nesse caso é regra da seção 4).
- **2.3.6 Frase de abertura** — a fala única que o Fabricio ouve por padrão.
- **2.3.7 Resultado desconhecido** — quando uma checagem **não termina** no teto
  da 2.9, ou termina em **erro** em vez de resposta, o resultado dela é
  **desconhecido**. Desconhecido nunca é tratado como "ok".

## 2.4 Quando a abertura acontece

- **RF-2.1** A abertura acontece **a cada acionamento vindo do estado sem janela
  ou encerrado** (seção 1, tabela 1.5). É a primeira coisa que ela faz depois do
  som de abertura.
- **RF-2.2** A abertura **não** acontece quando o acionamento veio do estado
  **ouvindo** ou **falando** — ali a seção 1 já define o que acontece e repetir o
  atestado seria ruído.
- **RF-2.3** A abertura **não** acontece na inicialização automática com o
  Windows. Ela sobe em silêncio (RF-1.33). Quem chama é o Fabricio, é ele que
  recebe o atestado.
- **RF-2.4** Com a janela **já aberta e ociosa**, acionar de novo faz a abertura
  **completa**, igual a primeira (decisão do Fabricio por voz em 2026-11-30:
  "atestado completo toda vez"). O atestado é sempre sobre o estado de agora, e
  estado de agora ele não sabe sem ouvir.
- **RF-2.5** A verificação roda **em paralelo**; a fala acompanha o que vai
  terminando, em vez de esperar o conjunto (decisão do Fabricio por voz em
  2026-11-30). Ela **não** começa pelo "um instante". Três regras:
  (a) o que passa é dito no mesmo instante em que passa, curto, um nome por vez;
  (b) o que falha é dito **na hora** e interrompe a narração dos aprovados — não
  se continua a lista feliz depois da primeira falha;
  (c) a frase padrão só sai **depois que a última checagem terminar**, e só se
  for verdadeira (RF-2.6.1). Nunca antes, porque antes é palpite.

## 2.5 A frase de abertura

- **RF-2.6** Existe **uma frase padrão**, trocável por ele na configuração. A de
  fábrica é: **"Senhor, todos os sistemas online."** Uma frase, uma vez.
- **RF-2.6.1 (a regra do Fabricio, por voz em 2026-11-30)** A frase só pode ser
  dita quando for **verdadeira**. Isso significa duas coisas, e as duas valem:
  (a) "todos os sistemas" quer dizer **o conjunto que ela verifica e que o
  Fabricio pode usar naquele momento** — não é uma lista fixa inventada na
  fábrica; (b) se qualquer coisa verificada estiver fora, ela **não** diz
  "todos". Preferir uma frase menor e verdadeira a uma frase maior e falsa é a
  regra, não a exceção.
- **RF-2.6.2** Se uma peça nova entrar no conjunto verificado depois desta
  seção, ela passa a valer automaticamente: a frase deixa de ser dita enquanto
  essa peça estiver fora. Nenhuma peça verificada fica de fora por esquecimento
  do texto.
- **RF-2.7** A frase **não** repete o que já foi dito, não cumprimenta por
  horário, e não faz pergunta. Ela informa estado e para — quem quiser conversa
  abre conversa (seção 3).
- **RF-2.8** A frase padrão **só é usada** quando a verificação passou inteira
  (2.3.3). Nos outros dois resultados existem frases próprias (2.7.3 e 2.7.4), e
  elas **não podem** ser confundidas com a padrão pelo ouvido (mesmo critério da
  1.8.5: se soarem parecidas, a regra vira mentira).
- **RF-2.9** A frase é dita em **voz principal** (a mesma das respostas). Voz de
  reserva só se a principal não estiver disponível, e nesse caso ela **diz que é
  reserva** antes de qualquer atestado (mesma regra do CA-1.24).
- **RF-2.10** Trocar a frase é opção de configuração, aceita por voz ou por
  texto, e vale a partir da abertura seguinte. Trocar não exige reiniciar (mesmo
  espírito do CA-1.10).

## 2.6 O que ela verifica (e o que cada resultado significa)

Três classes: **obrigatória**, **não obrigatória**, **informativa**. Obrigatória
quebrada degrada; não obrigatória quebrada ressalva; informativa nunca muda a
frase.

| # | Peça | Classe | Se falhar |
|---|---|---|---|
| 2.6.1 | Cérebro (a pasta de notas do segundo cérebro existe, é legível, e a nota de entrada `AGENTS.md` abre) | obrigatória | degradada |
| 2.6.2 | Ouvido (microfone disponível — já aberto pela seção 1, aqui só confirma) | obrigatória | degradada |
| 2.6.3 | Boca (voz principal alcançável) | obrigatória | se **nenhuma** voz responde: degradada. Se só a **de reserva** responde: ressalva anunciada antes do atestado (RF-2.9) |
| 2.6.4 | Tecla de abrir ainda registrada no Windows (mesma checagem do RF-1.37) | não obrigatória | ressalva |
| 2.6.5 | Modelo de linguagem alcançável (uma resposta curta de teste) | não obrigatória | ressalva |
| 2.6.6 | **Sincronia dos dados** — o último commit do cofre (data e se está enviado ao GitHub), quem está sincronizado e quem não está | **obrigatória** | ressalva. É a **última** checagem da abertura (2.6.7) |
| 2.6.7 | Tarefas pendentes ou que falharam desde a última abertura | informativa | nunca muda a frase |

**A última checagem é a de sincronia** (2.6.6), por decisão do Fabricio: ela é a
mais lenta (git, rede) e é a que ele mais quer saber antes de entrar no painel.
Ela fecha a abertura e libera a frase padrão, o sino e a Major.

- **RF-2.11** A ordem da tabela é só de leitura. A verificação pode ser feita em
  paralelo, desde que a fala respeite a prioridade de 2.7.1.
- **RF-2.12** A verificação **não** escreve nada no cérebro, não altera nota, não
  marca tarefa como vista. É leitura pura.
- **RF-2.13** A checagem 2.6.5 tem custo. Se ela estourar o teto da 2.9 ou o
  orçamento de abertura, o resultado é **desconhecido**, e desconhecido em peça
  não obrigatória **conta como ressalva** (ela diz "não confirmei o modelo"), não
  como ok.
- **RF-2.13.1 Bloqueio na abertura é impedimento, não ressalva.** Se a checagem
  2.6.5 encontrar um bloqueio conhecido — sem crédito, cota estourada, chave
  inválida, conta suspensa — ela **não** diz "todos online" nem "menos o
  modelo". Ela diz a frase de degradada e o motivo em uma palavra ("sem cota",
  "sem crédito"). Diferente de rede fora, que é transitória: rede fora é
  ressalva, porque volta sozinha; bloqueio não volta sozinho e fingir que é
  ressalva esconde um problema que só ele pode resolver.
- **RF-2.14** Nenhuma checagem exige que o Fabricio faça algo, clique, ou espere
  com a tela ligada.

## 2.7 O que ela diz em cada resultado

- **2.7.1 Prioridade de fala** — se houver mais de uma coisa a dizer, a ordem é:
  degradada, ressalva, frase padrão. A pendência **não entra** nesta lista porque
  não é falada na abertura (2.7.5). Ela **não fala duas frases completas**: uma
  abertura, uma frase principal, e no máximo uma linha curta de detalhe se ele
  pedir ("o que faltou?").
- **RF-2.16 Uma frase principal por abertura** — as frases de 2.7.3 e 2.7.4
  **substituem** a padrão; nunca convivem competindo com ela. A única exceção é a
  ressalva, que por definição (2.7.4) é a padrão **mais** a ressalva juntas, e
  ainda assim conta como uma fala só.
- **2.7.2 Abertura curta** — **[revogada em 2026-11-30]** O Fabricio decidiu por
  voz que a abertura é **completa toda vez** (RF-2.4). A "abertura curta" deixa
  de existir: nenhuma palavra isolada substitui o atestado. O número fica aqui
  para não abrir buraco na sequência.
- **2.7.3 Frase de degradada** — diz o que quebrou e o que ainda funciona, em uma
  frase: por exemplo "estou sem o cérebro, mas falo e escuto". Não finge
  normalidade e não abre com a frase padrão.
- **2.7.4 Frase de ressalva** — é a padrão **seguida** da ressalva, porque o
  essencial está de pé: "todos os sistemas online, menos a tecla de abrir". A
  ordem é esta, e não o contrário — **desde que** a ressalva venha na mesma
  respiração, sem pausa longa entre a afirmação e a negação. Ressalva que chega
  depois de uma pausa não corrige nada: quem parou de ouvir já ouviu "online".
- **2.7.5 Pendência** (2.6.7) — **não** é falada na abertura. Ela existe para a
  seção 3, quando ele perguntar "e aí, o que tem?". Falar pendência na abertura
  atrasa o atestado e enterra o recado.
- **2.7.6 Narração em paralelo** (RF-2.5) — a fala sai conforme a checagem
  termina, não em bloco no fim. Regra de ritmo, para caber no orçamento da 2.9:
  **um nome por checagem**, sem adjetivo, sem repetir o nome duas vezes, e sem
  frase de ligação ("agora vou verificar"). Exemplo de forma, não de texto final:
  "memória ok. cérebro ok. sincronia: commit de hoje, enviado."
- **2.7.7 Uma falha muda o tom.** Depois da primeira falha, a narração dos
  aprovados **para** (RF-2.5b). Ela diz a falha e, se o Fabricio não interromper,
  termina com a frase de ressalva ou de degradada. Continuar listando sucessos
  depois do problema é o jeito mais rápido de ensinar alguém a não ouvir.
- **RF-2.15** Nenhuma dessas frases usa tom de humor ou deboche. O registro seco
  do `persona-tom.md` é para quando ele fala besteira, não para informar estado.

## 2.8 O que ela não faz na abertura

- **RF-2.17** Não pergunta nada. Se precisar de decisão dele, espera ele falar.
- **RF-2.18** Não lista tudo que verificou. Fala o resultado, não o relatório.
- **RF-2.19** Não inicia tarefa, não abre arquivo, não sincroniza nada. A
  abertura é atestado, não trabalho.
- **RF-2.20** Não pede confirmação para continuar. Terminada a fala, ela já está
  em escuta e obedece ao próximo comando sem passo intermediário.

## 2.9 Como se mede (para os critérios não serem opinião)

- **Tempo de abertura** — t0 é a escuta ativa (fim da seção 1); t1 é o **início
  audível da primeira palavra**. Medir **20 repetições**: todas as 20 com t1
  abaixo de **1,5 s**, e a mediana abaixo de **800 ms**. Esse é o orçamento de
  abertura; é ele que a RF-2.13 usa.
- **Tempo até o atestado** (obrigatório desde a narração em paralelo) — t2 é o
  **fim audível da frase padrão**, com a última checagem incluída. Medir **20
  repetições**: todas as 20 com t2 abaixo de **5 s**, mediana abaixo de **3 s**.
  Até 5 s porque a checagem de sincronia depende de git e de rede (2.6.6); acima
  disso ela para de narrar, fala o que já sabe e diz que a sincronia não veio —
  mentir pressa é pior que demorar.
- **Teto de verificação** — nenhuma checagem isolada pode passar de **600 ms**.
  Estourou, o resultado é desconhecido (2.3.7).
- **Verdade do atestado** — teste de mentira deliberada: desligar uma peça
  obrigatória e ouvir. Ela **nunca** pode dizer a frase padrão. **10 em 10** com
  a tela coberta; uma única frase padrão com peça quebrada reprova o desenho.

## 2.10 Critérios de aceite

- **CA-2.1** Com tudo no lugar, acionar a partir de **encerrado**: som de
  abertura (seção 1), depois a frase padrão, com o início audível dentro de
  1,5 s.
- **CA-2.2** O mesmo a partir de **sem janela**, mesmo critério.
- **CA-2.3** Acionar com a janela aberta e ociosa: ouve a **mesma** abertura
  completa de CA-2.1, mesmo som, mesma frase, mesmo tempo — **não** uma palavra
  curta.
- **CA-2.4** Acionar enquanto ela **fala**: ouve o corte da seção 1, **nenhum**
  atestado.
- **CA-2.5** Acionar com ela **executando**: ouve a frase de ocupação da seção 1,
  sem atestado por cima.
- **CA-2.6** Iniciar o Windows com autoinício ligado: **nenhum som**, nenhum
  atestado; o atestado só quando ele chama.
- **CA-2.7** Desligar a pasta do cérebro (renomear) e acionar: ouve a frase de
  degradada, **nunca** a frase padrão.
- **CA-2.8** Desligar o microfone no Windows e acionar: ouve a frase de
  degradada dizendo o ouvido, não a padrão.
- **CA-2.9** Fechar o VoiceStudio e acionar: ouve, **antes** de qualquer
  atestado, que a voz é de reserva e por quê.
- **CA-2.10** Capturar a tecla de abrir em outro programa e acionar pelo socorro
  (seção 1): ouve a ressalva sobre a tecla, porque o essencial está de pé.
- **CA-2.11** Tirar a rede e acionar: o modelo não responde ao teste; ela diz que
  não confirmou o modelo e **não** trava a abertura até o teto.
- **CA-2.12** Com uma tarefa que falhou desde a última abertura, acionar: a
  abertura **não** fala da tarefa; perguntar "o que tem?" em seguida faz ela
  dizer.
- **CA-2.13** Falar por cima dela durante a abertura: ela para e escuta (regra
  da seção 3), sem repetir o atestado ao terminar a fala dele.
- **CA-2.14** Trocar a frase padrão na configuração e acionar de novo: ouve a
  nova frase, sem reiniciar o Coruja.
- **CA-2.15** Verificação lenta de propósito (cérebro em disco lento/remoto): a
  abertura **não** passa do teto; ela fala o que sabe e depois completa.
- **CA-2.16** Tela coberta em todos os critérios acima: nada depende de ver.
- **CA-2.17** Derrubar a voz principal **e** a de reserva e acionar: ouve a frase
  de degradada, **nunca** a padrão — e não há silêncio total (regra dura 1 da
  seção 1).
- **CA-2.18** Acionar duas vezes em menos de 2 segundos: **duas** aberturas
  completas, porque é o que ele pediu (RF-2.4) — e nunca duas janelas (regra
  dura 3 da seção 1). Se o segundo atestado travar o comando, ele pode falar por
  cima (CA-2.13).
- **CA-2.19** Com a cota do Google estourada (hoje, neste Honcho) e acionar: ouve
  a frase de degradada com o motivo ("sem cota"), **nunca** "todos online".
- **CA-2.20** Desligar de propósito uma peça **não obrigatória** (a tecla) e
  acionar: ouve a frase com "menos a tecla", sem a palavra "todos" sozinha e
  sem pausa entre a afirmação e a negação.
- **CA-2.21** Adicionar uma peça nova ao conjunto de verificação (simulada como
  fora do ar): a frase padrão **para de sair** sem precisar editar a seção.
- **CA-2.22** A primeira palavra sai antes da verificação terminar: soltar uma
  checagem lenta de propósito (sincronia) e medir — a fala começa antes, e a
  primeira coisa ouvida é **estado**, não "um instante".
- **CA-2.23** Checagem de sincronia relata o último commit **real**: sabotar o
  cofre com uma alteração não commitada e acionar — a fala diz "não enviado", e
  não "enviado". 10 em 10.
- **CA-2.24** Falha no meio da narração: derrubar a rede durante a abertura —
  os aprovados param de ser listados no instante da falha (2.7.7); a fala
  **não** continua "cérebro ok, tecla ok" depois do erro.
- **CA-2.25** Tempo até o atestado: 20 acionamentos com sincronia lenta — todas
  com t2 abaixo de 5 s, mediana abaixo de 3 s.

## 2.11 Fora de escopo desta seção

- O que ela faz quando ele fala por cima (barge-in): seção 3.
- Quais comandos ela aceita e quais confirma: seção 4.
- Escrita no cérebro: seção 5.
- Como tarefa longa reporta progresso: seção 6.
- O que aparece no painel: seção 9.

## 2.12 O que preciso decidir com o Fabricio

0. ~~**Narração por grupos**~~ — **fechado por voz em 2026-11-30**: narração
   **em paralelo**, dizendo o que vai passando, com a sincronia dos dados como
   última checagem (2.6.6), e a janela abrindo depois do atestado. Virou RF-2.5
   reescrita, 2.7.6, 2.7.7 e o teto novo de t2 (2.9).
1. ~~**A frase padrão**~~ — **fechado por voz em 2026-11-30**: fica "Senhor,
   todos os sistemas online", **desde que seja verdadeira** (RF-2.6.1). Se não
   for, ela não é dita.
2. ~~**Abertura curta**~~ — **fechado por voz em 2026-11-30**: atestado
   **completo toda vez** (RF-2.4). A abertura curta foi revogada (2.7.2).
3. **Ressalva**: ele prefere ouvir a ressalva **antes** da frase ("menos a tecla
   de abrir, o resto online") ou **depois** ("todos online, menos a tecla de
   abrir")? A 2.7.4 escolheu depois, na mesma respiração; é uma linha para mudar.
4. **Pendência** (2.7.5): fica fora da abertura, na seção 3, ou ele quer um
   "tem três pendências" no fim da abertura?

## 2.13 Duas decisões que tomei e ele pode derrubar

Ver `docs/referencias/som-da-major.md` para o som de "a Major aparece" e para a
contradição entre a narração por grupos que o Fabricio descreveu e o teto de
1,5 s da 2.9 (opções 2.9-A e 2.9-B).

- **Verificar antes de falar** (RF-2.5), em vez de falar "um instante" e depois
  corrigir. Escolhi o atestado único porque frase corrigida ensina a desconfiar
  dela — e desconfiança de voz é caro para quem depende do ouvido.
- **Pendência fora da abertura** (2.7.5). Escolhi porque a abertura tem um teto
  de 1,5 s e a pendência não é atestado; ela é conteúdo, e conteúdo tem lugar
  na conversa. Se ele quiser na abertura, muda em uma linha.

## Histórico de revisão

- 2026-11-30 — seção escrita. Pendente de aprovação por voz.
- 2026-11-30 — **revisão adversarial feita pela própria Major** (o revisor cego
  externo não recebeu o texto; ver nota abaixo). Cinco correções:
  1. **RF-2.16 x 2.7.4** — a regra dizia que as frases "substituem" a padrão, e a
     ressalva por definição é a padrão **mais** a ressalva. Corrigido: exceção
     explícita da ressalva.
  2. **2.7.4** — a ressalva podia chegar depois de pausa longa, o que anula o
     aviso. Passou a exigir mesma respiração.
  3. **2.6.3 (boca)** — dizia "obrigatória, se falhar degrada", mas RF-2.9 manda
     usar a voz de reserva e só avisar. Duas leituras. Separado: só a reserva =
     ressalva; nenhuma voz = degradada.
  4. **2.3.7** — só cobria estouro de tempo, não erro. Erro agora também é
     desconhecido.
  5. **2.6.1** — "tem o índice" era ambíguo. Virou "a nota de entrada AGENTS.md
     abre".
  Entraram CA-2.17 (nenhuma voz) e CA-2.18 (dois acionamentos seguidos).
  2.7.1 perdeu a pendência da lista de prioridade, que a contradizia.

**Nota de método, para não maquiar o resultado:** a etapa 2 do método pede
revisor **cego** (subagente sem contexto). Nesta rodada o texto não chegou até
ele, e a revisão foi feita por mim, que escrevi a seção — portanto **não é
cega**. Vale como revisão adversarial, não como validação independente. Se ele
quiser o rigor do método, a seção deve passar por um revisor externo antes da
aprovação.
- 2026-11-30 — **regra do Fabricio, por voz:** "quando tiver tudo online mesmo,
  tem que ser verdadeiro". Entrou RF-2.6.1 (a frase é verdadeira ou não é dita;
  "todos os sistemas" = o conjunto verificado e utilizável naquele momento) e
  RF-2.6.2 (peça nova passa a valer sem editar o texto). Entrou RF-2.13.1:
  **bloqueio** — cota estourada, sem crédito, chave inválida — é degradada, não
  ressalva; rede fora continua ressalva, porque volta sozinha. CA-2.19, CA-2.20
  e CA-2.21 cobrem os três. Pergunta 1 de 2.12 fechada.
  Este parágrafo é sobre o caso real de hoje: o Honcho está com a cota do Google
  estourada desde 29/11. Com esta regra, a abertura diria "sem cota", não
  "todos online".
- 2026-11-30 — **decisão do Fabricio por voz: "atestado completo toda vez".**
  RF-2.4 invertida: com a janela já aberta e ociosa, a abertura é **completa**,
  não curta. 2.7.2 revogada (número mantido para não abrir buraco). CA-2.3 e
  CA-2.18 reescritos. Pergunta 2 de 2.12 fechada.
  Consequência registrada, que ele aceitou: o atestado passa a custar a mesma
  verificação e o mesmo tempo a cada acionamento (teto 1,5 s), em vez de ser
  instantâneo. A saída se ele se cansar é a CA-2.13 (falar por cima corta).
- 2026-11-30 — **decisão do Fabricio por voz: narração em paralelo + sincronia no
  fim.** RF-2.5 reescrita (fala acompanha a verificação; falha interrompe a lista;
  frase padrão só no fim e só se verdadeira). Nova checagem 2.6.6, obrigatória,
  **última** e a mais lenta: último commit do cofre, o que está enviado e o que
  não. 2.7.6 (ritmo) e 2.7.7 (uma falha muda o tom) criados. Teto novo: t2 até
  5 s, mediana até 3 s — o 1,5 s antigo virou t1 (primeira palavra), não t2.
  CA-2.22 a CA-2.25 entram. Painel e perguntas de status/banco ficam fora desta
  seção, na aplicação.
