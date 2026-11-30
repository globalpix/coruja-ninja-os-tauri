---
type: ideias
projeto: coruja-jarvis
atualizado: 2026-11-30
tags:
  - ideias
  - coruja-jarvis
---

# Ideias registradas (fora do MVP)

Ideias que o Fabricio aprovou e que vao se construindo, mas que nao entram no
primeiro MVP. Cada uma tem uma issue quando amadurece.

| # | Ideia | Issue | Estado |
|---|---|---|---|
| 1 | **Paisagem sonora** — a "Cidade" de clientes como audio, nao como torres 3D. Acessibilidade primeira, beleza depois. | #10 | aberta |
| 2 | **Voz em modo radio de capacete** — a voz da Major muda de textura conforme o que ela esta fazendo (estudio / radio / alerta). Audio como informacao de estado. | #11 | aberta |
| 3 | **Discord como segundo Mission Control** | #8 | aberta |
| 4 | **Deteccao de tela para Captcha** — o agente le e descreve, o Fabricio executa | #7 | aberta |
| 5 | **Equipe de caca** — auditoria adversarial do proprio Coruja Jarvis | — | registrada em 2026-11-30 |
| 6 | **Conselho** — decisao por varias vozes independentes, a partir de ideia do Karpathy | — | aguardando o video |

## A filosofia por tras das duas primeiras

As duas usam **audio para carregar estado** que o visual carregaria para quem
enxerga. Nao e enfeite: e a interface funcionando sem tela.

Ordem definida pelo Fabricio: **acessibilidade primeiro, beleza depois.**
Quem comeca pelo acessivel chega no bonito. Quem comeca pelo bonito nunca chega
no acessivel.

## 5. Equipe de caca (registrada 2026-11-30)

**Origem:** video *This Free Skill Finds The Holes In Your App* — Sebastian Hardy,
38 s (`youtube.com/shorts/TuElsoZHNNg`). Transcrito por whisper nesta maquina.

O que o video descreve, em quatro mecanismos:

1. **Duas equipes.** A primeira tenta todas as portas e janelas, como um time de
   ladroes contratados. A segunda existe so para chamar a primeira de mentirosa.
2. **So o que ninguem consegue contestar entra na lista.** O filtro nao e "achou
   um bug", e "achou um bug que a segunda equipe tentou derrubar e nao conseguiu".
3. **Memoria entre execucoes.** Roda de novo na semana seguinte e lembra o que ja
   checou, entao vai direto no que faltou.
4. **Origem real:** a Cloudflare construiu isso para cacar bugs nos proprios
   sistemas e liberou de graca.

**Por que interessa aqui:** e exatamente o EGM (elefante escreve, peixinho
revisa) virado ferramenta, mais uma terceira voz que tenta derrubar a segunda.
O projeto ja usa isso a mao em cada secao da especificacao; a ideia e ter o
mesmo processo rodando sobre o codigo do proprio Coruja, com memoria do que ja
foi auditado.

**Decisao pendente:** se vira ferramenta do projeto ou se fica dentro do
processo de revisao que ja roda aqui.

## 6. Conselho (aguardando o video)

**Origem:** o Fabricio mencionou em 2026-11-30 que e "uma ideia de outro", do
Karpathy, e que vai mandar o video para depois vermos o que pode ser feito.
Sem o video, nao ha conteudo para especificar.

**Nao confundir com a #5.** A equipe de caca procura falha. O conselho decide
entre caminhos. Sao processos diferentes, mesmo que os dois usem varias vozes.

**O que ja existe nesta maquina antes de escrever codigo:** as skills `council`
(quatro vozes para decisao ambigua), `council-multi-model` (adiciona uma critica
externa) e `santa-method` (verificacao adversarial por dois independentes).
Antes de construir, medir se alguma delas ja resolve.
