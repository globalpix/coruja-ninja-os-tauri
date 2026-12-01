# OpenJarvis — o que o projeto oficial é de verdade

Pesquisa feita em 2026-12-01 clonando o repositório oficial
(`github.com/open-jarvis/OpenJarvis`, commit `ac4feda` de 2026-11-30) e lendo o
código. Não é resumo de marketing.

## 1. Identidade

- **Origem:** projeto de Stanford (`openjarvis.stanford.edu`), com paper no
  arXiv (`2605.17172`). Apache 2.0.
- **Tese:** "Personal AI, On Personal Devices" — agente de voz **local-first**,
  sem rotear inteligência pela nuvem de terceiros.
- **Não é** o mesmo que os clones de Iron Man que aparecem na busca. Existem
  vários "OpenJarvis" no GitHub (LiaqatEagle, 1nsaneeee, dmrr35/Open.Jarvis,
  ChrisMan4000/IronMan-JARVIS). **Só o `open-jarvis/` é o oficial.** O IronMan
  JARVIS é um fork com HUD cinematográfico, de terceiro.

## 2. Windows: suporte é de primeira classe

| Caminho | Como | O que faz |
|---|---|---|
| Nativo Windows | `irm https://open-jarvis.github.io/OpenJarvis/install.ps1 \| iex` | instala uv, venv, Ollama e modelo inicial (~3 min) |
| GUI desktop | `OpenJarvis_x64-setup.exe` (e `arm64`) | app de janela nativa |
| WSL2 | `install.sh` | funciona, mas é o caminho Linux |
| Serviço | tarefa agendada do Windows | roda em segundo plano |

Ponto importante: **o instalador Windows é nativo**, não "funciona no WSL". Ele
cuida de uv, ambiente Python, Ollama e modelo. Depois `jarvis` para conversar.

## 3. Interface de janela — o que é, medido no código

- **Tauri 2**, não Electron. `frontend/src-tauri/tauri.conf.json`:
  `productName: OpenJarvis`, versão **1.0.1**, identificador
  `com.openjarvis.desktop`.
- Janela: **1280×800**, mínimo 900×600, redimensionável, com decoração (barra de
  título do Windows), não transparente, não fullscreen.
- **Frontend React** (Vite) servido dentro da janela.
- **O app é só a casca:** toda inferência acontece num backend local que roda na
  máquina. O app conecta nele (`get_api_base` via comando Tauri).

## 4. A descoberta que muda o nosso desenho

O frontend do OpenJarvis fala com o backend por **duas rotas que são o padrão
OpenAI**:

```
POST {base}/v1/chat/completions     (streaming, SSE — lib/sse.ts)
POST {base}/api/research            (pesquisa)
GET  {base}/v1/connectors/...       (fontes de dados)
```

Ou seja: **ele é um cliente OpenAI-compatible com frontend Tauri.** O backend é
plugável — e o Hermes tem exatamente um servidor OpenAI-compatible local
(`hermes proxy`).

Consequência prática, e é o caminho mais curto que eu encontrei até agora:

> **Apontar o frontend do OpenJarvis para o Hermes** em vez de para o backend
> dele. A janela bonita, o HUD e o chat já existem e são Apache 2.0; a máquina
> por trás passa a ser o Hermes.

Isso é bem menos trabalho do que escrever um app do zero, e menos invasivo do que
mexer no Hermes Desktop.

## 5. O que ele tem e o que não tem

**Tem:** wake word local (openWakeWord, ~3% de um núcleo), VAD por energia,
transcrição local (faster-whisper), TTS local (Kokoro/Chatterbox nos forks),
loop de ferramentas com política de segurança (safe / caution / dangerous →
pergunta), frontend completo com páginas de configuração, fontes de dados, agentes
gerenciados.

**Não tem (verificado):** nada de "harness" — não há descoberta de Claude Code,
Codex, OpenCode. Cota de provider não existe como conceito. Projetos/kanban não
existem. Ou seja: **o painel de harnesses que o Fabricio quer é nosso**, não vem
de graça.

## 6. Comparação honesta com a alternativa Hermes Desktop

| Critério | OpenJarvis (Tauri, frontend pronto) | Hermes Desktop (Electron, código local) |
|---|---|---|
| Licença | Apache 2.0, código de terceiro | nosso, já na máquina |
| Janela pronta | sim, com HUD e chat | sim, com chat, terminal, editor |
| Backend | plugável via `/v1/chat/completions` | é o próprio Hermes |
| Integração com kanban/harness | **não tem**, teríamos que escrever | já nasce dentro |
| Controle do código | fork de terceiro | nosso |
| Esforço para o MVP | baixo (apontar o endpoint) | médio (mexer no desktop) |

Duas rotas reais, e a decisão é do Fabricio:
- **Rota A (rápida):** OpenJarvis como janela, Hermes como cérebro.
- **Rota B (coesa):** modo Coruja dentro do Hermes Desktop.

## 7. O que NÃO verifiquei

- Se o frontend aceita base URL arbitrária pela tela de configuração, ou se só
  pelo backend (não abri a página de settings rodando).
- Se o streaming SSE do OpenJarvis é compatível byte a byte com o `hermes proxy`
  (não rodei os dois juntos).
- Se a licença Apache 2.0 permite a marca "OpenJarvis" ser usada na nossa
  distribuição (marca não é licenciada pelo Apache; precisaria checar NOTICE).
- Tempo real de instalação do `install.ps1` nesta máquina.
