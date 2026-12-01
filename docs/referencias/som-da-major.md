---
type: referencia
projeto: coruja-jarvis
criado: 2026-11-30
tags: [referencia, som, design, major, gits]
---

# O som da Major saindo da invisibilidade

Pesquisa para a abertura do Coruja Jarvis (seção 2). Pedido do Fabricio: "tem um
barulho que faz com que ela fique invisível" — quer o mesmo efeito sonoro para
marcar o fim da verificação e o surgimento da Major.

## 1. O que a obra realmente tem (verificado em fonte)

- **Tecnologia:** *thermoptic camouflage* — camuflagem ativa que projeta o
  ambiente sobre o corpo. Some à vista, mas **deixa uma distorção translúcida**:
  o sistema não é perfeito e não cobre impacto físico nem movimento brusco
  (Fandom Ghost in the Shell, "Thermoptic camouflage").
- **No mangá**, o ato de ativar aparece como onomatopeia "pi-pi-pi" (dispositivo
  na armadura) e o guarda descreve "sem forma, sem som, sem calor" — a camuflagem
  é, por definição, **silenciosa**.
- **No filme de 1995**, a primeira aparição da Major: ela desaparece com a
  camuflagem **quando soa um sino de trenó / sinos**, na abertura, sobre o tema
  "Making of a Cyborg" (Kenji Kawai) — coro grave, canto de casamento japonês
  com harmonia búlgara (análise acadêmica da trilha, ZHdK; Wikipedia do filme).
- **No filme de 2017**, a equipe de som (Per Hallberg, Karen Baker Landers) diz
  que tratou o traje termo-óptico como peça de som própria, sem "clank" de servo:
  tudo muito agudo, sem ruído mecânico barato (entrevista A Sound Effect).

## 2. A conclusão que interessa

**Não existe um "som de invisibilidade" canônico e único.** O que existe é:

| Versão | Marca sonora |
|---|---|
| Mangá | nada — é silenciosa por regra |
| Filme 1995 | **sinos** sobre coro grave (é trilha, não efeito) |
| Filme 2017 | desenho de som do traje, agudo, sem servo |
| Série SAC | distorção visual, som próprio por episódio |

Ou seja: o "barulho" que o Fabricio lembra é, muito provavelmente, **os sinos da
abertura de 1995** — e não um efeito de camuflagem. Isso importa, porque muda o
que a gente desenha.

## 3. O que faz sentido para a gente

Duas opções reais, e uma terceira que eu não recomendo:

**A — Sinal de presença, não de ausência (recomendado).**
A Major não "some e volta": ela é **verificada** e então **aparece**. O som deve
marcar presença. Um sino curto, uma nota só, no fim da verificação, seguido de
silêncio antes da fala. É a leitura de 1995, sem copiar a trilha.

- Por que é bom: acessibilidade. Sino é reconhecível, curto (menos de 300 ms) e
  não compete com a voz. Não é música.
- Custo: precisa ser gravado/licenciado. Sino sintetizado é trivial e livre.

**B — Textura de "camada se fechando".**
Ruído agudo curto com filtro passando (tipo vidro/cristal), 200–400 ms, sumindo.
Evoca a distorção translúcida da camuflagem. Mais literal, mais fácil de
sintetizar com ffmpeg.

**C — Copiar o som da franquia.** Não. É trilha protegida, e o efeito perde
sentido fora do filme.

## 4. Regra que caiu junto (importante para a seção 2)

O Fabricio descreveu a abertura como **narrada em grupos**, com a janela abrindo
só no fim:

```
"Analisando sistemas."
   memória — ok
   versionamento — ok
   rede — ok
"Todos os sistemas online."
   [sino]
   [Major aparece]
```

Isso **contradiz o teto de 1,5 s** da seção 2 (2.9) e a RF-2.5 (fala uma vez, com
o resultado na mão). Não é detalhe: narração por grupo audível leva 3–6 s. A
seção precisa escolher:

- **2.9-A** Narração completa (o que ele descreveu) e o teto sobe para ~6 s.
- **2.9-B** Narração só quando algo falha; quando tudo passa, sai direto o
  atestado + sino (mantém 1,5 s e mantém a regra da verdade).

Eu recomendo **2.9-B**: narrar o que deu certo é ruído; narrar o que falhou é
informação. E o sino já marca "acabou de verificar".

## 5. O que NÃO verifiquei

- Se o som da abertura de 1995 é de fato o que ele lembra (não ouvi o vídeo que
  ele mencionou; ele não mandou link nesta mensagem).
- Se existe banco de sinos livre com licença compatível (CC0) pronto para embarcar.
- Qual é o vídeo/trecho exato que ele quer que eu assista — a skill de YouTube
  está carregada e pronta, falta o link.

## 6. Pendências que esta pesquisa deixou

1. Link do vídeo para eu assistir e extrair o tom exato do som.
2. Decidir 2.9-A ou 2.9-B.
3. Escolher A ou B para o som (sino vs textura).
4. Animar/ilustrar "Major aparecendo" é da camada de UI (seção 8?), não da
   abertura falada — mas o ícone grande e a animação entram como requisito de
   acessibilidade (contraste, sem depender de cor).
