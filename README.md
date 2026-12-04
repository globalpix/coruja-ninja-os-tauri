# Coruja Jarvis

> Sua voz, seu agente, seu cérebro. Interface de voz acessível que une
> **OpenJarvis** (voz local) + **Hermes Agent** (orquestração) +
> **Segundo Cérebro** (Obsidian).

## O problema

Achar o botão de microfone do Telegram é lento para quem depende de ampliação
de tela. A voz existe no computador, mas não está onde a mão chega.

## O que este projeto faz

Falar **"e aí, Major"** e conversar. Ela responde por voz com o clone da Major,
verifica o estado do sistema **antes** de dizer que está tudo bem, e anota no
segundo cérebro quando você pede.

## Estado

**Planejamento.** Brief fechado, especificação em andamento.

## Documentos

- [`docs/concepts_brief.md`](docs/concepts_brief.md) — brief do conceito,
  com as decisões e o que ficou fora do MVP

## Estrutura

Monorepo: cada programa **novo** mora em `apps/`, com um trabalho só. `app/` e
`mobile/` ficam na raiz até o card que os move (motivo em [`apps/README.md`](apps/README.md)).

- [`apps/`](apps/README.md) — `harness-adapter`, `kanban`, `bibliotecario`
- [`docs/spec/`](docs/spec/) — a especificação, seção por seção
- [`docs/DECISAO-MONOREPO-2026-12-03.md`](docs/DECISAO-MONOREPO-2026-12-03.md) —
  por que a estrutura é esta
- `app/` — Mission Control, o painel (Next.js, porta 3901)

## Pilares

1. **Performance** — o critério mais importante
2. **Usabilidade**
3. **Customização**
4. **Resultado**

## Princípios de acessibilidade neste projeto

- **Não usa leitor de tela — usa a lupa (Zoom) do Windows.** O critério é ser
  **legível e ampliável**, não navegável por leitor.
- **Acessibilidade é primordial, mas não é o diferencial. O diferencial é ser
  modular.**
- Nunca transmitir informação apenas por cor, posição ou imagem.

## Licença

A decidir.
