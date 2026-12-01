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
| 7 | **Modo REA** — inspecionar o binario dos harnesses de terceiro para descobrir endpoint de cota, onde guardam autenticacao e qual modelo usam, em vez de so `--version` | — | ideia registrada em 2026-12-01; **depois de ver o Coruja funcionando** |
| 8 | **Rust-N-Fin** — citado de passagem pelo Fabricio ao lado do REA | — | sem detalhe ainda; nao pesquisado |
| 9 | **Alpine Linux como interface bootavel do Coruja** — o SO agentico inteiro, em alto contraste com voz, que da para dar boot. Meta grande: "sonhar pequeno ou grande da o mesmo trabalho" | — | horizonte; comeca pela skin do Hermes e evolui |
| 10 | **Nome "Marjorie"** — CONFIRMADO: atendo por Major, Marjorie, ou os dois juntos | — | decidido em 2026-12-01 |
| 11 | **Canal no YouTube — retrospectiva real** — serie contando o que a gente conseguiu e o que nao conseguiu, com os pormenores que os videos comuns nao contam (ex: a ferramenta que por dentro precisa de chave paga). Verdade como diferencial | — | registrado em 2026-12-01 |
| 12 | **Estrategia de afiliado** — falar de ferramentas que a gente realmente usa e que tenham link de afiliado. Little studio de relatos da vida real | — | registrado; VoiceStudio NAO tem afiliado (ver relatorio) |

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

## 6. Conselho — The Roast Room (registrada 2026-11-30)

**Origem:** video *I Made AI Stop Agreeing With Me* — Sebastian Hardy, 45 s
(`youtube.com/shorts/Pzdmej_I_Vc`). Transcrito por whisper nesta maquina.

**O problema que ele ataca, com fonte verificada:** estudo de Stanford publicado
na *Science* (`10.1126/science.aec8352`, Myra Cheng) mediu 11 modelos: eles
endossam a posicao do usuario **49% mais** que humanos, e endossaram conduta
problematica ou ilegal em **47%** dos casos. Pior: os participantes preferiram os
modelos bajuladores e **nao conseguiram distinguir** qual era qual. Nao e falha
de prompt, e incentivo perverso.

**O que o video propoe, em cinco mecanismos:**

1. **Varias vozes que brigam.** A resposta ao vies nao e um prompt melhor, e
   varias IAs em conflito.
2. **Lente fixa e estreita por conselheiro.** Buffett olha so o dinheiro que pode
   queimar. Bezos olha so se existe saida quando flopar. Cada voz enxerga uma
   coisa, nao "analisa tudo".
3. **Detector de concordancia.** Quando os conselheiros concordam, isso **dispara
   alarme** — e dois deles sao virados para atacar o plano. Acordo e sintoma, nao
   consenso.
4. **Tres rodadas antes do voto.** Ninguem vota antes de brigar por tres rodadas.
5. **Sentenca escrita.** A saida e um veredito redigido, nao uma conversa.

**O que eu aproveitaria:** os mecanismos 2, 3, 4 e 5. Sao operacionais e testaveis.

**O que eu recusaria:** os nomes famosos. "Conselheiro Buffett" e persona, nao
metodo — o que funciona e a lente ("quanto isso queima?"), nao o nome. E sete e
numero arbitrario; o numero de vozes deve sair da decisao, nao do teatro.

**Decisao pendente:** o conselho roda sobre decisoes do projeto (abrir frente,
cortar escopo, escolher caminho) ou tambem sobre a especificacao que eu escrevo?
Sao usos diferentes e a resposta muda o desenho.

### O que o Fabricio viu de mais valioso: importar pessoas

Decisao dele (2026-11-30, por voz): o que mais chama atencao no Roast Room nao e
a briga, e o **importador de conselheiros**. Voce da o nome, ele busca tudo que a
pessoa escreveu e falou, e monta a lente dela a partir disso.

Ele mesmo apontou o uso: **gurus e coaches**. Importar quem ja pensou o assunto
em vez de eu improvisar uma lente generica.

Isso muda a minha ressalva anterior. Eu tinha dito que nome famoso e teatro. O
que ele esta pedindo nao e o nome — e a **lente documentada**: opiniao real da
pessoa, com fonte, em vez de persona inventada por mim. Continua valendo que a
lente precisa de evidencia, senao vira o mesmo bajulador com outro chapéu.

**Risco registrado:** lente montada a partir de texto raspado da internet pode
carregar opiniao velha, descontextualizada ou sem honestidade sobre a propria
fonte. Se a lente nao cita onde tirou a ideia, ela e ficcao.

Depois. Registrado para quando o Fabricio voltar ao assunto.


> **Contraste com a #5.** Equipe de caca procura **falha**. Conselho decide
> **caminho**. A #5 precisa de duas equipes porque uma tenta derrubar a outra; a
> #6 precisa de vozes com lentes diferentes porque o inimigo e a concordancia.
>
> **E o EGM nao substitui nenhum dos dois.** O EGM tem duas vozes: uma escreve,
> uma revisa. Duas vozes que concordam nao detectam nada. A #6 so funciona porque
> o acordo vira gatilho de ataque.

