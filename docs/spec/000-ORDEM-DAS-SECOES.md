# Especificação — ordem das seções

Decisão do Fabricio (2026-11-30): a especificação começa pelo **fluxo**, vai até
o **painel de controle**, e é feita **só com features** (sem implementação),
usando o **EGM à mão** (elefante escreve, peixinho dourado cego revisa).

| # | Seção | Estado |
|---|---|---|
| 1 | Acionamento — tecla, ícone, wake word "e aí Major" | revisada — **aprovada por voz em 2026-11-30** (seção 2 liberada) |
| 2 | Abertura — verifica em paralelo, narra, sincronia no fim, abre janela | **revisada (adversarial) — aguardando aprovação por voz** |
| 3 | Painel de controle — o que aparece, em que ordem, o que fala, perguntas (status, banco, memória) | **escrita — aguardando revisão** |
| 4 | Conversa — fala, pausa, responde; barge-in | pendente |
| 5 | Comando — o que pode pedir, o que confirma, o que é proibido | pendente |
| 6 | Escrita no cérebro — pedida (direta) vs espontânea (00_Inbox) | pendente |
| 7 | Execução visível — tarefa longa, voz rádio, progresso por áudio | pendente |
| 8 | Falha — como reporta, o que nunca esconde | pendente |
| 9 | Parada — parar tudo, parar selecionado, destino do trabalho | pendente |
| 10 | Onboarding — primeira execução, o que ele vê e ouve antes de tudo funcionar | pendente |

## Transversal (não é seção)

| Documento | O que decide |
|---|---|
| `docs/persona-tom.md` | Registro **seco** para quando o Fabricio fala besteira (7 mecanismos tirados de um vídeo). Vale em todas as seções. |
| `DESIGN.md` + `docs/design/acessibilidade.md` | Cor, tipografia, foco e contraste (a "seção transversal de acessibilidade" citada em 3.1). Tokens em `DESIGN.md`, verificação em `acessibilidade.md`. |

## Método por seção
1. Escrever `docs/spec/<n>-<nome>.md` com a seção
2. Rodar um revisor **cego** (subagente sem contexto, só o texto da seção)
3. Corrigir o que ele apontar
4. Mandar áudio curto: decisão + o que o revisor achou + o que mudei
5. Fabricio aprova ou corrige, e segue
