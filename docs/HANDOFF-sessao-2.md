---
type: handoff
criado: 2026-11-30
atualizado: 2026-11-30 18:03 (horario de Brasilia)
projeto: coruja-jarvis
sessao: 2 (especificacao, secao 1)
tags:
  - handoff
  - coruja-jarvis
  - retomada
  - especificacao
---

# HANDOFF — Coruja Jarvis, seção 1 concluída (2026-11-30, 18:03)

Documento de retomada. A próxima sessão começa por aqui.

Antes dele: `Coruja Ninja OS - HANDOFF 2026-11-30.md` descreve o brief, as 11
issues e as decisões travadas. **Este aqui é o que aconteceu depois**, na sessão
que escreveu a seção 1 da especificação.

## Onde paramos (uma frase)

**Seção 1 (acionamento) escrita, revisada por revisor cego e aprovada por voz
pelo Fabricio.** O repositório está limpo e enviado. O plugin `harness2` está
instalado e **desligado**. A próxima coisa é reiniciar o Hermes, ativar o plugin
e rodar o teste pequeno.

## Estado verificado agora (não é memória)

| Item | Estado |
|---|---|
| Repositório | `globalpix/coruja-jarvis`, branch `main`, HEAD **`a594908`**, sincronizado com origin |
| Seção 1 | `docs/spec/1-acionamento.md` — **401 linhas, 40 requisitos, 28 critérios** |
| Ordem das seções | `docs/spec/000-ORDEM-DAS-SECOES.md` marca a 1 como "revisada — aguardando aprovação" |
| Issues | **11 abertas** (#1 a #11), nenhuma foi implementada |
| `harness2` | **instalado** em `~/.hermes/plugins/harness2`, v1.0.0, `not enabled` |
| Hermes | v0.23.5 (2026.9.24) · stable · local `a428f5344f77` |

## Os cinco commits desta sessão

1. **`ae800f1`** — seção 1 escrita e revisada. O revisor cego achou **12
   problemas**, e **3 eram falhas reais**: (a) eu escrevi "todo acionamento
   responde com som" e a tabela dizia "nenhum som" em dois estados; (b) escrevi
   "nada depende do mouse" e, na falha da tecla, mandava clicar no ícone; (c) abri
   três perguntas que reabriam decisão já tomada pelo Fabricio.
2. **`c6ffb0f`** — entra **microfone clicável** (segurar e tocar) e **tecla
   segurar-para-falar**, mais tecla de socorro e os riscos de captura de tecla.
3. **`3c3c19d`** — **teste real de atalho** no Windows do Fabricio. `Ctrl+Alt+M`
   e `Ctrl+Alt+Space` **ocupados**. Especificação deixa de fixar combinação.
4. **`a594908`** — esquema de atalhos fechado, autoinício com o Windows e a
   escada de saída quando as teclas falham.

## Decisões do Fabricio nesta sessão (por voz)

| # | Decisão |
|---|---|
| 1 | Se as teclas derem problema, **não usar teclas**: abrir o programa resolve. |
| 2 | Microfone clicável: **segurar** (solta e manda) e **tocar** (trava; segundo toque encerra e envia). |
| 3 | Pode **abrir junto com o Windows**, mas "ver o que é melhor". |
| 4 | Aceitou `Win+Alt+Space` (abrir), `Win+Alt+J` (socorro), `F9` (segurar para falar). |
| 5 | Cofre **fechado**, só um perfil (`default`) — então o teste do Harness² não toca no cofre. |
| 6 | Confia na estratégia que eu escolher para o Harness². |

## Medição de atalhos nesta máquina (feita, não suposta)

Registrei cada combinação com `RegisterHotKey` e liberei em seguida.

**OCUPADAS:** `Ctrl+Alt+M`, `Ctrl+Alt+Space`, `Win+Alt+M`, `Win+Shift+Space`,
`Win+Shift+C`, `Ctrl+Win+Space`.
**LIVRES:** `Win+Alt+Space`, `Win+Alt+J`, `Win+Alt+V`, `Ctrl+Alt+J`, `F9`, `F8`.

Hipótese de quem ocupa: Alienware Command Center, NVIDIA GeForce Overlay e
VoiceStudio rodam nesta máquina. Qual segura qual **não foi medido**.

**Esquema fechado:** abrir = `Win+Alt+Space` · socorro = `Win+Alt+J` ·
segurar para falar = `F9`.

**Exceção registrada, com consciência:** socorro e abrir estão na mesma família
(`Win+Alt`), o que **contradiz** RF-1.21.1 e CA-1.21. Compensado exigindo que
`F9` e o botão do microfone também sirvam de socorro. Se `Win+Alt` cair inteira,
a troca para `Ctrl+Alt+J` (livre) restaura a regra.

## O que a seção 1 contém (mapa rápido)

- **1.3** definições: sem janela, encerrado, escuta ativa, três sons (abertura,
  estado, erro), travada, atalho em conflito
- **1.4** os caminhos: tecla (RF-1.1 a 1.7), ícone (1.8 a 1.10), wake word fase 2
  (1.11 a 1.15), microfone clicável (1.23 a 1.28), segurar-para-falar (1.29 a 1.31)
- **1.5** tabela de estado × ação × som
- **1.6** conflitos e falhas, incluindo tecla de socorro (1.21) e teste antes de
  entrar no ar (1.22)
- **1.6.1** combinações reservadas pelo Windows · **1.6.2** medição real ·
  **1.6.3** riscos de captura
- **1.7.1** autoinício com o Windows (RF-1.32 a 1.36): sobe **em silêncio**, sem
  janela; detecção de VoiceStudio; recuperação após 3 falhas; desligável por voz
- **1.7.2** escada de saída quando as teclas falham, 5 degraus, 4 deles sem tela
- **1.9** protocolo de medição (t0/t1/t2, 20 repetições, mediana < 150 ms)
- **1.12** três perguntas abertas, nenhuma bloqueia a seção 2

## Perguntas abertas (todas pequenas, nenhuma bloqueia)

1. Ícone na bandeja ou flutuando sobre a tela?
2. Retorno de abertura: só bipe, ou a voz dizendo "oi"?
3. Autoinício com o Windows: ligado ou desligado **de fábrica**?

## Estratégia do Harness² (decidida, é a vez dela)

O Fabricio pediu que eu decidisse e confiou. Decidi:

1. **Instalar** (feito) e **habilitar** com `hermes plugins enable harness2`,
   depois de reiniciar o Hermes.
2. **Testar sobre o próprio `coruja-jarvis`**, não sobre o cofre. O cofre está
   fechado, com um perfil só; o projeto é pequeno, versionado e descartável —
   falha não machuca nada.
3. **Modelo barato** em cada probe (`deepseek-v4.1-flash`), porque cada probe é
   sessão completa paga.
4. **Nunca aplicar o relatório de melhorias no perfil vivo** sem ler em voz para o
   Fabricio o que muda e o que não muda. O plugin escreve relatório, não perfil:
   quem aplica é ele, comigo informando.

Ordem de execução, quando ele disser "segue":

```
1. confirmar que o handoff está salvo (este arquivo)
2. reiniciar o Gateway/Hermes
3. conferir que subiu: rtk init --show mostra o hook; voz da Major responde
4. hermes plugins enable harness2
5. confirmar as 9 ferramentas harness2_* aparecendo
6. rodar UM probe pequeno sobre coruja-jarvis, medindo tempo e custo
7. relatar em voz: o que rodou, quanto custou, o que o relatório propôs
```

## Avisos para a próxima sessão

- **Não mudar de assunto para o painel.** A ordem dele é o fluxo até o painel,
  seção por seção. Próxima é a **seção 2 (abertura)**.
- **Ele está em boa janela.** Não frear a rajada; uma pergunta por vez; escolha
  binária; fechar o ciclo visível (cada ideia vira commit ou issue).
- **A voz da Major é o canal.** Áudio puro, sem legenda. Frases de abertura com
  cinco ou mais palavras antes de chamá-lo, senão a frequência cai.
- **Não dar conselho médico.** Regra antiga, continua valendo.

## Frase para copiar e colar na próxima sessão

> Lê `/mnt/c/Users/fabri/SegundoCerebro/01_Projetos/Coruja Jarvis - HANDOFF 2026-11-30 (secao 1).md`.
> A seção 1 está fechada. Confirma o estado do Harness² e segue: habilita o plugin,
> roda o probe pequeno e me diz o que custou. Depois a gente faz a seção 2.
