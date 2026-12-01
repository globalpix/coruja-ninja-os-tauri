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
