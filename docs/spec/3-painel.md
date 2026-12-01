# 3 — Painel de controle

Status: escrita — aguardando revisão.
Escopo: só features. Nada aqui descreve como é feito, só o que se observa.

Antes desta seção vem a abertura (seção 2): ela verifica, narra em paralelo, diz
o último commit e quem está sincronizado, e então **abre o painel**. Esta seção
começa exatamente onde a 2 termina.

## 3.1 O que esta seção decide

- O painel abre sozinho no fim da abertura, ou só quando ele pede?
- O que aparece primeiro, e em que ordem, para quem enxerga pouco.
- O que **não** depende de olhar: o que o painel fala sem ele perguntar.
- Como perguntar dentro do painel e receber por voz: status de projeto, saúde do
  banco de dados, estado das memórias, estado das tarefas.
- O que o painel **não** mostra nunca.

Não decide: o layout fino, cor, fonte exata (isso é a seção transversal de
acessibilidade), nem como consultar o banco por dentro.

## 3.2 O princípio que manda em tudo

**Acessibilidade primeiro, beleza depois.** O painel serve para quem tem 18% da
visão esquerda e 1% da direita. Isso significa, em regra dura:

1. Nada de informação que só exista em cor, em gráfico ou em posição na tela.
2. Toda informação mostrada tem **equivalente falado**, e o caminho para ouvir é
   o mesmo de pedir: um comando de voz, não um clique.
3. O que está quebrado aparece **primeiro**, nunca no fim de uma lista bonita.
4. Se ele não conseguiu ler, o painel falhou — mesmo que esteja "correto".

## 3.3 Definições (para não haver duas leituras)

- **3.3.1 Painel** — a janela principal do Coruja, aberta no fim da abertura.
- **3.3.2 Cartão** — uma informação do painel: um título curto e um estado.
- **3.3.3 Estado** — um de quatro: **ok**, **atenção**, **quebrado**,
  **desconhecido**. Desconhecido é diferente de ok e também é diferente de
  quebrado: é "não consegui verificar".
- **3.3.4 Saúde** — o resumo de estados do painel inteiro: o **pior** estado
  presente. Se algum cartão está quebrado, a saúde é quebrada.
- **3.3.5 Pergunta** — fala dele dentro do painel, como "status do projeto" ou
  "saúde do banco".
- **3.3.6 Resposta curta** — a resposta falada a uma pergunta: uma frase de
  estado mais o dado que importa. Nunca um relatório.

## 3.4 O que aparece no painel, e em que ordem

A ordem é por **urgência**, não por importância estratégica:

| # | Cartão | Estado possível | Por que nesta posição |
|---|---|---|---|
| 3.4.1 | O que está **quebrado** | quebrado | é a única coisa que exige ação dele hoje |
| 3.4.2 | O que está **em atenção** | atenção | ainda funciona, vai quebrar |
| 3.4.3 | **Sincronia dos dados** | ok / atenção / quebrado | último commit, o que foi enviado, quem está sincronizado (vem da 2.6.6) |
| 3.4.4 | **Projetos ativos** | ok / atenção | nome e estado, um por projeto, no máximo cinco na tela |
| 3.4.5 | **Tarefas em andamento** | ok / atenção | o que a Major está fazendo agora, e desde quando |
| 3.4.6 | **Memória** | ok / atenção / quebrado | as três camadas: cofre, busca documental, memória de conversa |
| 3.4.7 | **Banco de dados** | ok / atenção / quebrado | só saúde: responde, espaço, tamanho |
| 3.4.8 | **Harnesses** | ok / atenção / quebrado | os que existem na máquina, versão, e qual LLM usa cada um (ver `docs/referencias/harnesses.md`) |
| 3.4.9 | **Última abertura** | informativo | quando foi, quanto demorou |

- **RF-3.1** Cartão quebrado ou em atenção sobe para o topo, sempre, mesmo que
  seja o menos importante em teoria. A ordem da tabela é a ordem **base**; o
  painel reordena pelo estado.
- **RF-3.2** No máximo **cinco** cartões visíveis sem rolar. O resto existe e é
  alcançável por pergunta, não por rolagem.
- **RF-3.3** Nenhum cartão usa vermelho/verde como única marca de estado: cada um
  tem **palavra** ("ok", "atenção", "quebrado", "desconhecido") escrita.
- **RF-3.4** Se a saúde do painel é **quebrada**, o painel abre com **foco** no
  cartão quebrado. Foco visível de 3 px, conforme a regra transversal.

## 3.5 O que o painel fala sem ser perguntado

- **RF-3.5** Ao abrir, o painel **não** repete o atestado — a seção 2 já falou.
  Se algum cartão estiver **quebrado** ou em **atenção** e a seção 2 não o
  mencionou (porque ele entrou no painel e não na verificação), ela fala **uma**
  linha: "tem um item em atenção: tarefas". Uma linha, não uma lista.
- **RF-3.6** Se tudo está ok, o painel abre em **silêncio**. Silêncio é a
  recompensa; falar "tudo bem" de novo é ruído.
- **RF-3.7** O painel nunca fala mais de uma linha espontânea por abertura.

## 3.5.1 Microfone na tela (decisão do Fabricio, 2026-12-01)

O painel tem, na **lateral direita**, um bloco de microfone: um botão grande, do
tamanho de um botão de ligar celular, com o ícone de microfone no meio.

- **RF-3.22** Apertar o botão **abre a escuta** e falar depois é o padrão
  (apertar, soltar, falar). Não é "segurar para falar": segurar dói e falha com
  uma mão só, e a seção 1 já tem teclas para segurar quando ele quiser.
- **RF-3.23** O mesmo botão **acende** enquanto escuta e **fala de volta** pelo
  lado da Major: estado audível de "estou ouvindo" antes de qualquer
  processamento.
- **RF-3.24** Dentro do painel ele pode dizer **"Major"** e falar em seguida, sem
  tocar em nada — o painel já está com a escuta aberta. Wake word aqui é dentro
  da janela, não é a de sistema (seção 1, fase 2).
- **RF-3.25** O microfone tem equivalente de teclado e área de clique de 44 px
  (regra de acessibilidade 3.8), e nunca depende de cor para dizer que está
  ouvindo: palavra ("ouvindo") ao lado.
- **RF-3.26** Se o microfone não está disponível, o botão aparece como
  **quebrado** com motivo em uma palavra ("sem microfone"), não desaparece. Botão
  que some não ensina nada.

## 3.5.2 Harnesses: primeira carga e cargas seguintes

Requisito do Fabricio (2026-12-01): o painel descobre os harnesses na **primeira**
carga, e nas seguintes só verifica o status.

- **RF-3.27 Na primeira carga**, o painel descobre quais harnesses existem
  (Hermes, Claude Code, Codex, OpenCode, Crush, Harness²), guarda nome, caminho,
  versão e a hora da descoberta. O que não responde aparece como **quebrado** com
  motivo — nunca desaparece da lista.
- **RF-3.28 Nas cargas seguintes**, ele mostra o estado guardado de imediato e
  reconfere em paralelo. Enquanto reconfere, o cartão mostra a **hora** do dado
  antigo ("visto há 2 min"). Nunca finge que é agora.
- **RF-3.29 Versão mudou** = estado **atenção** com a palavra "atualizado" e as
  duas versões. Não é "ok" mudo.
- **RF-3.30 Cota só quando é medida.** Hoje só o Hermes expõe cota (três janelas:
  curta, semanal, mensal). Para os demais, o cartão diz **cota desconhecida** —
  nunca um número inventado.
- **RF-3.31 Qual LLM** cada harness usa: mostrado quando a config é legível
  (Codex: provider no `config.toml`; Hermes: `config.yaml`). Quando não for
  legível, "modelo desconhecido", e o motivo.
- **RF-3.32 Nenhuma credencial** de harness aparece no cartão nem em log, nem
  truncada (mesma regra da RF-3.13).
- **RF-3.33 Primeira etapa integra só o Hermes.** Os outros harnesses aparecem no
  cartão como **inventário** (existem, versão), não como fonte de tarefa.

## 3.6 Perguntas dentro do painel

- **RF-3.8** Cada cartão tem um nome falável. Com o painel aberto, ele pode
  perguntar pelo nome: "saúde do banco", "status dos projetos", "memória",
  "sincronia", "tarefas".
- **RF-3.9** A resposta é **curta** (3.3.6): uma frase de estado e o dado que
  importa. Se ele quiser detalhe, pergunta de novo com "detalha" — e aí a
  resposta pode ter até três frases.
- **RF-3.10** Se o painel não tem o dado, ele diz **que não tem**, e não inventa:
  "não verifico isso aqui". Perguntar sobre algo fora do painel é redirecionado
  para a seção 4 (comando), não respondido por adivinhação.
- **RF-3.11** Toda resposta falada cita **de quando é o dado**: "banco ok, visto
  agora", ou "projetos, de cinco minutos atrás". Dado sem hora não é dado.
- **RF-3.12** Se o dado está **desconhecido**, a resposta diz "não sei" e o
  motivo em uma palavra ("timeout", "sem rede", "sem cota"). Nunca "ok" por
  omissão — a mesma regra de verdade da seção 2.

## 3.7 O que o painel nunca faz

- **RF-3.13** Nunca mostra segredo: token, chave, senha, caminho com credencial.
  Nem borrado, nem no título, nem em log na tela.
- **RF-3.14** Nunca promete o que não verificou. Cartão sem checagem é
  **desconhecido**, não "ok".
- **RF-3.15** Nunca esconde falha atrás de animação, ícone bonito ou cor. Se a
  animação atrasa o estado, a animação sai.
- **RF-3.16** Nunca muda sozinho de tela enquanto ele lê ou ouve. Atualização de
  dado não rouba o foco.

## 3.8 Acessibilidade (regra dura, não sugestão)

- **RF-3.17** Contraste mínimo de **7:1** para texto (AAA), fundo preto, texto
  branco; tamanho base **20 px**, escalável até 200% sem quebrar layout.
- **RF-3.18** Foco sempre visível, **3 px**, e navegável **só por teclado**, com
  ordem lógica de cima para baixo.
- **RF-3.19** Todo cartão tem **equivalente em áudio** alcançável pela mesma
  pergunta falada. Nenhuma informação existe só na tela.
- **RF-3.20** Nada pisca mais de três vezes por segundo; nada usa movimento como
  única pista de estado.
- **RF-3.21** Espaçamento de linha **1,7** e área de clique mínima de 44 px.

## 3.9 Como se mede (para os critérios não serem opinião)

- **Tempo até o painel utilizável** — t0 é o fim da frase padrão da seção 2; t1 é
  o painel **pronto para pergunta** (aceitando voz). Teto: **1 s**, mediana
  **500 ms**. Medir 20 repetições.
- **Tempo de resposta a pergunta** — t0 é o fim da pergunta; t1 é o início
  audível da resposta. Teto: **1 s**, mediana **600 ms**. 20 repetições, em três
  perguntas diferentes.
- **Legibilidade** — teste com tela coberta: cada cartão tem que ser recuperável
  por voz, **8 de 8 cartões**, sem olhar a tela.
- **Verdade do estado** — sabotar um cartão (banco desligado) e perguntar:
  **10 em 10** respostas dizem "quebrado", nunca "ok".

## 3.10 Critérios de aceite

- **CA-3.1** Da abertura, o painel aparece utilizável em até 1 s depois da frase
  padrão e aceita pergunta por voz sem clique.
- **CA-3.2** Com um item quebrado, ele é o primeiro cartão e abre com foco.
- **CA-3.3** Com tudo ok, o painel abre em silêncio (nenhuma fala espontânea).
- **CA-3.4** Com a tela coberta, perguntar "saúde do banco" devolve resposta
  audível em até 1 s, com hora do dado ("visto agora").
- **CA-3.5** Desligar o banco e perguntar: "quebrado", 10 em 10; nunca "ok".
- **CA-3.6** Perguntar algo que o painel não verifica: a resposta diz que não
  verifica, e não inventa número.
- **CA-3.7** Nenhum cartão depende de cor: com a tela em preto e branco, os quatro
  estados continuam distinguíveis pela palavra.
- **CA-3.8** Foco visível de 3 px em todos os cartões, navegável só por teclado,
  ordem de cima para baixo.
- **CA-3.9** Aumentar para 200% não corta texto nem esconde cartão.
- **CA-3.10** Nenhum token, chave ou senha aparece em nenhum cartão, nem em log
  visível.
- **CA-3.11** Chegada de dado novo durante uma fala não rouba foco nem troca de
  tela.
- **CA-3.12** A pergunta "sincronia" responde o último commit real; com alteração
  não commitada, diz "não enviado" (mesma sabotagem da CA-2.23).
- **CA-3.13** O painel não repete o atestado da seção 2: com tudo ok, nenhuma
  fala da Major entre a frase padrão e a primeira pergunta dele.

## 3.11 Fora de escopo desta seção

- Layout fino, paleta além do preto/branco, tipografia exata.
- Gráficos, séries temporais, histórico de métricas.
- Edição de qualquer coisa pelo painel (isso é seção 4).
- Notificação fora da janela (bandeja, toast) — seção 1 e 6.

## 3.12 O que preciso decidir com o Fabricio

1. O painel abre **sozinho** no fim da abertura, ou ele pede ("abre o painel")?
   A seção assume que abre sozinho; a janela já está sendo criada na seção 2.
2. Cinco cartões na tela é o certo, ou ele quer menos (três)?
3. Ele quer o cartão de **banco de dados** mesmo no MVP, ou isso é fase 2?

## 3.13 Duas decisões que tomei e ele pode derrubar

- **Silêncio quando está tudo ok** (RF-3.6), em vez de repetir "tudo certo".
  Escolhi assim porque a seção 2 já atestou; repetir ensina a ignorar a voz.
- **Ordem por urgência, não por importância estratégica** (3.4/RF-3.1). Escolhi
  assim porque, para quem enxerga pouco e opera por voz, a lista precisa começar
  pelo que exige ação hoje.

## Histórico de revisão

- 2026-12-01 — seção escrita. Pendente de revisão e de aprovação por voz.
