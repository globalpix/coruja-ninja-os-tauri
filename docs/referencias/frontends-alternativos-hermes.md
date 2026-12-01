# Front-ends alternativos do Hermes — o que existe de verdade

Pesquisado em 2026-12-01 (GitHub API + README de cada um). Isto responde ao
"aquele cara que fez um front-end diferente, logo H com asas".

## Sobre o logo H com asas

**☤** — caduceu. É o símbolo do **Hermes HUD** (`joeynyc`), e aparece também no
emblema do Hermes Agent. O do cara que "instalar é chato, mas a interface é
bonita" provavelmente é o **Hermes HUD UI**: 1.867 estrelas, Python + Node,
**MIT**, atualizado **hoje** (2026-12-01).

## A lista real, por estrelas

| Repo | ★ | Stack | Licença | Último push | Nota |
|---|---|---|---|---|---|
| `joeynyc/hermes-hudui` | 1867 | Python + Node | MIT | 2026-12-01 | 19 abas, WebSocket, local-only, "verificado contra v0.20.3" |
| `awizemann/scarf` | 927 | — | — | — | app macOS/iOS nativo |
| `xaspx/hermes-control-interface` | 903 | — | — | — | painel self-hosted |
| `JPeetz/Hermes-Studio` | 427 | TypeScript | NOASSERTION | 2026-07-03 | Web UI + terminal + aprovações |
| `pyrate-llama/hermes-ui` | 205 | HTML | MIT | 2026-06-30 | MIT, zero build |
| `outsourc-e/hermes-workspace` | — | React | — | — | zero-fork v2, chat+terminal+memória |
| `gary-the-ai/hermes-web-console-gui` | — | React | MIT | — | instalador `uv`, dashboard de CPU/RAM/cron |
| `liamsmith86/talaria-webui` | — | — | — | — | fala com a **API remota**, tem plugin |
| `JarvisLuca/jarvis-frontend` | — | Python + HTML | — | — | **HUD com voz** (mic → STT → Hermes CLI → TTS), porta 8730 |

## O ponto que importa: como todos falam com o Hermes

Dois caminhos, e os dois **não tocam no código-fonte**:

**1. API Server (o oficial).** O Hermes traz um servidor HTTP
**compatível com OpenAI**: qualquer front-end que fale o formato OpenAI
(Open WebUI, LobeChat, LibreChat) usa o agente como backend, com todas as
ferramentas. Ligar é uma chave e um comando; a doc está em
`/docs/user-guide/features/api-server`.

Estado aqui: `config.yaml` já tem `api_server:` (com
`max_concurrent_runs: 10`), mas **não está habilitado** — `hermes config get
api_server` devolve "not set".

**2. Dashboard API (`hermes dashboard`, :9119).** Sessões, skills, memória,
kanban, jobs, config. Vários front-ends usam as duas coisas.

## A resposta direta à sua pergunta

"Se a gente conversar direto com a API, a gente pode criar um dashboard novo?"
**Sim, e é exatamente o que essa gente faz.** Nenhum deles mexeu no código do
Hermes:

- falam com o API Server (OpenAI-compatible);
- leem `~/.hermes/` para dados;
- às vezes usam `hermes dashboard` para o resto.

Nenhum "briga" com o CSS do desktop porque **não é o desktop**: é uma página web
própria.

## O que isso significa para o Coruja

| caminho | custa | ganha | perde |
|---|---|---|---|
| Skin/CSS no desktop | barato | cara nova no app existente | limitado ao que existe |
| **Plugin de desktop** | médio | painel dentro do app, ícones, rotas | só roda no desktop |
| **Front-end próprio (API)** | alto | liberdade total, voz, HUD, mobile | tem que reescrever chat, sessões, terminal |

O `jarvis-frontend` é a prova de conceito do que você quer: HUD com microfone,
STT, TTS e persona — e ele faz isso com um servidor Python de 4 arquivos +
HTML sem dependências. **Não precisamos inventar**: dá para ler como referência.

## Recomendação

1. **Não instalar nenhum agora.** Primeiro ligar a API Server e ver se ela
   responde — é a fundação de qualquer front-end.
2. **Ler o `jarvis-frontend`** (HUD de voz) e o `hermes-hudui` (19 abas) como
   referência de arquitetura, não como dependência.
3. **Construir o nosso HUD** sobre a API, com alto contraste desde o primeiro
   pixel, e usar o desktop como o "programa completo" quando precisar dele.

## Não verificado

- Não clonei nem rodei nenhum desses. Os dados são do repositório (estrelas,
  licença, data), não de teste em execução.
- Não confirmei se o API Server já está exposto na porta padrão nesta máquina.
- `scarf` (macOS/iOS) não serve no Windows.

## Fila de trabalho anotada (2026-12-01, madrugada)

Prioridade declarada pelo Fabricio — resolver nesta ordem:

1. **Honcho (memória)** — destravar o modelo de **texto**. Medido: o deriver
   estoura a cota grátis do Gemini (20 gerações/dia); o embedding está
   preenchido (304 mensagens + 10 documentos). Preços do OpenCode Zen Go para a
   parte de texto: `hy4-flash` US$ 0,07/0,281 por milhão (entrada/saída),
   `glm-5.3-flash` e `qwen3.8-flash` US$ 0,15 e US$ 0,47/0,50. Os dois primeiros
   foram testados com **tool calling real** e respondem.
2. **Pencil** — é prioridade. O MCP está no VS Code
   (`mcp.config.usrlocal.pencil`); o **programa** Pencil não está instalado.
   Reinstalar o programa primeiro; o MCP do VS Code já está configurado.
3. **BMAD** — `bmad-code-org/BMAD-METHOD`, ~56k★. Não instalado no Hermes, mas
   `story-lifecycle` e `dev-team` já declaram `inspired-by: bmad-method`.
4. **Hermes HUD UI no Docker de teste** — ver seção abaixo.

## Hermes HUD no Docker como bancada de teste

Pedido: usar a segunda instância do Hermes (Docker) para rodar o front-end de
logo **H com asas** e servir de ambiente de teste.

O candidato continua sendo `joeynyc/hermes-hudui` (1.867★, MIT, 19 abas). O que
já sabemos: instalação Python + Node via `./install.sh`, sobe em
`localhost:3001`, é local-only por padrão (exige `--unsafe-allow-remote` para
expor).

**Por que a instância de laboratório resolve isto:** o HUD fala com o Hermes
por arquivos/estado locais; rodando dentro do contêiner de laboratório (volume
`~/.hermes-lab`), ele não encosta na instância de produção. Se quebrar, apaga a
pasta e sobe de novo.

**Não verificado:** se o `install.sh` do HUD funciona dentro de um contêiner
sem Node/Python do host, e se ele aceita apontar para uma API remota. Ler o
`install.sh` antes de tentar.
