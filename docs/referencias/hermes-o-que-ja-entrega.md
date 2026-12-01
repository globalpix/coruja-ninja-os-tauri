# Coruja no Hermes — o que o Hermes JÁ entrega (medido na documentação, 2026-12-01)

Fonte: https://hermes-agent.nousresearch.com/docs/llms.txt e as páginas de
Wake Word, Voice Mode e Hermes Desktop. `web_extract` está desligado neste
ambiente (backend só de busca), então o texto foi lido via `curl` + extração do
HTML. Tudo aqui é **texto de documentação**, não teste na máquina — o que foi
provado rodando está marcado à parte.

## O que já existe, e muda o plano

### 1. Wake word nativa, no desktop, de graça, e em português pode ser customizada

A documentação do Wake Word diz, textualmente:

- roda no **CLI, TUI e app de desktop**;
- detecção é **100% no dispositivo** — "nenhum áudio sai da sua máquina" até você
  falar um comando;
- ao ouvir a frase, pausa o detector, **abre um novo sessão**, grava uma fala com
  detecção de silêncio do voice mode, transcreve e manda;
- na versão de desktop, dá para **encerrar a conversa falando "stop"**;
- engines: **openWakeWord é grátis e sem API key**, já vem com o modelo "hey
  hermes"; **modelos customizados exigem um arquivo `.tflite`**.

Consequência direta: o "falar Major e você me responde" que o Fabricio pediu
**não precisa ser construído do zero**. Precisa de: um modelo `.tflite` com a
palavra de ativação, e a config ligada.

### 2. Captura no cliente quando o backend não tem microfone

O caso WSL×Windows está resolvido pela própria arquitetura:

- `wake_word.capture: auto` — o desktop arma com `client_capture: true`;
- o motor de detecção roda **no backend**, mas o **microfone é do PC**
  (o desktop abre o mic, reamostra para 16 kHz mono int16 e manda por
  `wake.feed`);
- o PCM passa pelo WebSocket autenticado do desktop↔backend.

Ou seja: Hermes no WSL, Desktop no Windows, **microfone do Windows**. É
exatamente o que já temos instalado.

### 3. Desktop plugins: dá para construir painel sem tocar no app

`references/desktop-plugins.md` descreve um SDK completo:

- plugin = **um arquivo JavaScript** em `~/.hermes/desktop-plugins/<id>/plugin.js`;
- hot reload (salvar já recarrega), sem build;
- áreas: `panes` (layout), `statusBar.left/right`, `PALETTE_AREA` (⌘K),
  `KEYBINDS_AREA`, `THEMES_AREA`, `ROUTES_AREA` (páginas inteiras),
  `SIDEBAR_NAV_AREA` (linha na barra lateral), `TRANSCRIPT_DIRECTIVE_AREA`;
- `ctx.storage`, `ctx.rest`/`ctx.socket` para backend Python próprio,
  `host.request` para o gateway;
- **regra dura:** nunca cor fixa, só variáveis de tema.

Isto é o "plugin do Coruja" que o Fabricio imaginou, e ele já existe como
mecanismo.

### 4. Skins: um YAML pinta CLI, TUI e desktop ao mesmo tempo

Confirmado em `references/themes.md`. Regras que importam:

- `hermes config set display.skin <nome>` aplica em todas as superfícies em ~1 s;
- `hermes skin set <chave> <hex>` muda **uma** cor sem quebrar o resto;
- nunca editar `config.yaml` na mão;
- existe bloco `customCSS` no skin para casos de baixa visão (texto terciário,
  foco, seleção, scaffolding da conversa).

## O que o vídeo do Harry acrescenta

Já registrado em `video-skins-hermes.md`. Resumo: a barra de status é o ponto
cego da baixa visão, e cor precisa carregar estado. Nós já temos skin de alto
contraste ativo.

## O que NÃO está provado ainda

- Que o wake word esteja instalado/funcionando **nesta** máquina (não rodei).
- Que exista modelo `.tflite` pronto para "Major" — provavelmente **não** existe;
  exigiria treinar ou usar a frase padrão enquanto isso.
- Que o app de desktop do Windows fale com o backend do WSL com microfone — a
  documentação promete, não testei.
- Que o OpenJarvis valha mais do que o Hermes para esse fim. Pelo contrário: tudo
  acima já existe no Hermes e nada disso existe no OpenJarvis pronto.

## Conclusão operacional

O caminho barato e verificável é: **skin (feito) → painel-plugin no desktop →
wake word com modelo próprio**. Nada de app novo até isso estar na frente dele.

## Nota sobre o nome

O Fabricio sugeriu "Marjorie" como nome meu. Não é decisão técnica, está
registrado em `docs/IDEIAS.md` para ele confirmar.
