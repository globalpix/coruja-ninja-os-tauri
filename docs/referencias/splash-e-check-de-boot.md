# Splash screen do Coruja — o que é possível sem tocar no código

Medido em 2026-12-01 em `apps/desktop/src`.

## Não existe uma tela de abertura separada

Procurei por `splash` no código: **não há componente de splash de boot**. O que
existe é o **Intro Splash** — o wordmark e a frase que aparecem no chat vazio
(`src/components/chat/intro.tsx`, `data-slot="aui_intro"`, ligado/desligado em
Aparência → "Intro Splash").

O "Connecting…" que você vê ao abrir não é uma tela: é um **item da barra de
status** (`use-statusbar-items.tsx:413`, `gatewayState === 'connecting'`), com
toque de âmbar e ponto de estado (`StatusDot`, 6 px). Ele muda sozinho quando o
gateway abre.

Conclusão: não dá para trocar "a tela de abertura" por skin porque ela não
existe. O que dá é **estilizar o que está lá** e usar a primeira mensagem para a
fala de voz.

## O que o CSS do skin alcança (testado onde é)
### 1. Wordmark — sim
```
[data-slot='aui_intro'] .wordmark   /* o "HERMES AGENT" em letra grande */
```
Dá para: trocar a fonte, cor, animação de entrada, brilho pulsante, e revelar
letra por letra com `clip-path`.

**Não dá** para trocar o texto: `WORDMARK = 'HERMES AGENT'` está no código
(`intro.tsx:149`).

### 2. "Connecting…" — sim, cor e ânimo
O item da barra de status herda `text-amber-600` quando conectando. Com CSS dá
para trocar por verde (`#90EE90`) e adicionar um pulso. Continua sendo 11 px
dentro de uma barra de 20 px de altura — é onde ele mora, não é o que o CSS
escolhe.

### 3. Animação de abertura — sim, mas sem som
CSS cobre `@keyframes` + `transition` (transform/opacity, que são baratos).
**Tocar som na abertura não é possível por CSS.** Isso exige plugin.

## O "sistema online, chefe" por voz — o caminho certo

Três opções, da mais barata à mais completa:

**A. Fala automática no primeiro turno (recomendada).**
O agente já tem voz automática (`voice.auto_tts: all`). A primeira resposta da
sessão pode ser a saudação: "Sistema online, chefe" + o que está no ar e o que
não está. Custo: nenhuma linha de código de interface. Efeito: o texto aparece
na tela e a voz fala na hora.

**B. Plugin de desktop.**
Um painel que, quando o gateway fica `open`, chama
`/api/plugins/<id>` → seu script → `hermes` TTS e toca o áudio. Dá som + animação
sincronizados. Custo: o plugin inteiro.

**C. App mínimo em Rust (depois).**
Só isso permite som antes da janela existir.

## Check de boot ("o que está rodando")

O gateway já expõe status: `getStatus()` em `@/hermes` devolve
`gateway_running`, `gateway_state` e `gateway_platforms`
(`gateway-menu-panel.tsx:121`). Somando os serviços do Coruja (Obsidian, Honcho,
gbrain, Ollama), o check é uma chamada e uma frase.

Um script `check-boot.sh` que imprime uma linha por serviço, chamado no
primeiro turno, responde exatamente à sua premissa: **conferir o que está no ar
antes de começar**.

## Recomendação

1. Skin: animar o wordmark, trocar "Connecting" para verde com pulso.
2. Primeiro turno: áudio "Sistema online, chefe" + status dos serviços.
3. Plugin só quando formos montar o painel — aí a animação ganha som.

## Não verificado

- Se `--fit-min` permite o wordmark crescer (a unicidade do `fit-text` é por
  container query; não rodei o app).
- Se o CSS injetado alcança `.wordmark` — a folha é escopada, e `wordmark` está
  em `styles.css` global; plausível, não testado.
