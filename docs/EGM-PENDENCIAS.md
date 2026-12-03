# EGM — pendências

Registro do que impediu fechar uma seção com aprovação. Uma entrada por motivo;
não apague — resolvida, marque como resolvida com data.

## 2026-12-01 13:30 — barra lateral: suíte publicada vermelha (2 de 73)

**Estado:** a seção da barra lateral está fechada e verificada. O que impede
dizer "100% no commit publicado" é outra coisa.

**O que está vermelho:** no commit `7afa56c`, um build limpo roda o autoteste em
`71/73`. As duas falhas são da seção `confirmação por voz antes de parar`:

```
FALHA o painel diz em que pé está a confirmação por voz — None
FALHA o aviso de voz é lido, não só colorido — None
```

**Por que:** as checagens entraram no `app/autoteste.py` antes do código da
confirmação por voz ser commitado. `app/app/Inicio.tsx`, `app/lib/confirma-voz.ts`,
`app/lib/ritmo.py` e `app/test/confirmacao-voz.test.ts` estão na árvore de
trabalho como não rastreados/modificados. Com a árvore de trabalho (o painel que
roda em 127.0.0.1:3900), a mesma suíte dá **73/73**.

**O que resolve:** commitar a confirmação por voz (ou remover as duas checagens
até o código entrar). Nenhuma das duas é da barra lateral.

**Por que não resolvi aqui:** o código em questão é de outro worker, estava pela
metade durante esta sessão (o build chegou a falhar em `lib/painel.ts`: o tipo
`Painel` ganhou `memoria` e `ritmo` antes do objeto). Commitar trabalho de outra
sessão pela metade é pior que deixar vermelho e dizer que está vermelho.

## 2026-12-01 13:30 — colisão de agentes no mesmo worktree

Cinco commits de outra sessão entraram em `feat/mission-control-next` durante
esta rodada (`5dc10b5`, `99eea2f`, `e968822`, `6f0b77c`, `7afa56c`) e
`app/autoteste.py` foi reescrito por baixo duas vezes, inclusive durante uma
revisão cega. Sem trabalho por worktree limpo e congelamento por `sha256`, a
revisão teria aprovado um arquivo que não existia mais.

**Regra que fica:** antes de revisar ou medir, `git rev-parse HEAD` + `sha256sum`
dos arquivos, e conferir de novo no fim. Se mudou, o parecer não vale.

## 2026-12-01 13:55 — atualização da medição (o número mudou)

Depois do commit `e9e439a` (que levou junto o código da confirmação por voz), um
build limpo do commit publicado, servido na 3999, dá **70/73**:

```
FALHA o painel diz em que pé está a confirmação por voz — None
FALHA o aviso de voz é lido, não só colorido — None
FALHA depois do primeiro clique ele pede confirmação — Parar tudo
```

A **árvore de trabalho** (o painel que roda em 127.0.0.1:3900) dá **73/73**. A
diferença é `app/app/Inicio.tsx`, que está modificado e não commitado: a
confirmação por voz continua sendo editada por outra sessão. Ou seja, o
publicado está atrás do que roda, e a seção vermelha é a de voz — não a barra.

**Fecha quando:** o próximo commit da confirmação por voz entrar. A barra
lateral (barra de ícones decorativa, espessura da borda no item atual, Tab em 5
paradas, 420px de verdade) está verde nas duas medições.

## 2026-12-01 14:10 — estado final medido desta rodada

- Painel em produção (127.0.0.1:3900, árvore de trabalho): **73/73**. Todas as
  checagens da barra lateral verdes: coluna de ícones decorativa (`aria-hidden`
  + `tabindex=-1` nos 4), Tab em 5 paradas na ordem Início/Conversa/Tarefas/
  Sistema, aria-current em `location`, 420px real (`innerWidth=420`, 1 coluna de
  372px, sem rolagem lateral).
- Commit publicado `e9e439a`: **70/73**, com 2 falhas da confirmação por voz
  (`Inicio.tsx` está modificado e não commitado) — não é a barra.
- Uma checagem estava presa ao texto exato do botão ("Parar tudo"); o worker
  renomeou para "Parar tudo (destrutivo)" e a checagem virou robusta (contém
  "Parar tudo" e não contém "Confirmar"). Era falso negativo, não defeito de UI.
- O painel chegou a servir HTML com CSS 500 no meio da rodada (builds
  concorrentes de duas sessões na mesma pasta). Recomposto: CSS 200, página 200.

**Fica pendente:** commitar `Inicio.tsx` (confirmação por voz) para o publicado
ficar igual ao que roda. Enquanto isso, o número do commit publicado muda a cada
commit de outra sessão.

## 2026-12-03 04:20 — app Expo do painel: a revisão cega não rodou

**Estado do artefato:** `mobile/` no repo. `tsc --noEmit` limpo, `npm test` com
6 verdes (as chamadas de rede vão no painel de verdade em 127.0.0.1:3901),
`expo export --platform ios` gerando o bundle (625 módulos), `expo-doctor`
20/20. Um turno real em `/api/major` passou em 58 s pelo mesmo código que a
tela usa.

**O que impede o EGM:** as duas rotas de subagente estão sem cota —
Codex/OpenAI devolveu 429 (volta às 05:39) e o OpenCode free devolveu
`FreeUsageLimitError`. Sem revisor cego não existe aprovação, por definição.

**O que fiz no lugar (não substitui):** passe adversarial com entradas hostis
executadas nos testes. Duas falhas reais apareceram e foram corrigidas:

1. Salvar um endereço inválido caía calado no `127.0.0.1:3901` e anunciava
   "endereço salvo" — mentia. Agora `enderecoValido()` recusa e o app fala o
   erro.
2. A tela Falar ficava ~60 s em silêncio durante o turno do agente; para quem
   não vê a tela isso é indistinguível de travamento. Agora avisa "pensando"
   antes de esperar (e o envio de link idem).

**O que resolve:** rodar a revisão cega sobre o commit do app depois das 05:39,
ou com outro provedor configurado.

