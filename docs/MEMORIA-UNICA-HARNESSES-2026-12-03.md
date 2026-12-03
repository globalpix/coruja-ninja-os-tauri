---
type: pesquisa
title: Memória única para todos os harnesses + escolha de embedding — 2026-12-03
projeto: coruja-ninja-os
status: aguardando aprovação
tags:
  - memoria
  - gbrain
  - honcho
  - embedding
---

# Memória única para todos os harnesses + escolha de embedding

Só pesquisa e medição. **Nada foi instalado, configurado ou migrado.**

## A resposta em uma linha

O **cofre Obsidian é a fonte**; o **gbrain é o único índice** que todos leem por
MCP em `127.0.0.1:3131`; o **Honcho continua sendo memória de conversa** e ganha
o MCP oficial dele; **Neo4j não entra**; e o **embedding sai do Gemini e vai para
o Ollama local** — porque o que está travando o Honcho hoje é cota do Gemini, não
dinheiro.

## 1. O que cada harness lê hoje — medido nesta máquina

| Ferramenta | MCP remoto | Estado medido hoje | O que falta |
|---|---|---|---|
| Hermes | sim | conectado, token `hermes` | nada |
| Codex CLI/Desktop | sim | configurado em `~/.codex/config.toml` | nada (token em texto puro) |
| OpenCode 2.4.3 | sim | `opencode mcp list` → **"No MCP servers configured"** | 1 bloco + restart |
| DeepSeek Harness (`dsh`) | via plugin | instalado (`~/.dsh/settings.yaml`), **zero MCP** | 1 bloco YAML |
| OpenBot (nightly-labs) | sim, pela UI | instalado em `AppData\Local\Programs\OpenBot` | cadastro manual |

Tokens por cliente **já existem**: `~/.gbrain/tokens/{hermes,codex,opencode}.token`
(permissão 600). Testado agora, um por um: `initialize` com `opencode.token` → **200**;
com `codex.token` → **200**; **sem** token → **401**. O token do Hermes está em uso
nesta própria sessão — as ferramentas `gbrain_*` do Hermes responderam normalmente
(`list_pages` trouxe as notas do cofre). Ou seja, o lado do cérebro está pronto;
falta só o lado de cada ferramenta.

Correção de um boato: `sources_list` mostra só o source `default` (2 páginas) e
isso já pareceu "cérebro vazio". Não está. O `whoami` do token explica: ele tem
`read_sources: ["default", "segundo-cerebro"]`, e o `list_pages` com o token do
Hermes devolve as notas de `segundo-cerebro` (156 arquivos `.md` no cofre, páginas
atualizadas hoje). `sources_list` é uma listagem parcial por escopo; **não** é o
inventário do cérebro.

## 2. Quatro camadas, quatro trabalhos — não fundir

| Camada | Guarda | Fonte da verdade? |
|---|---|---|
| Cofre (Obsidian) | notas em texto | **sim** |
| gbrain | índice, vetores, links | não (derivado do cofre) |
| Honcho | fatos de conversa por pessoa | sim, para diálogo |
| Kanban | estado de trabalho | sim, para tarefa |

"Não fundir" não é preciosismo: o gbrain pode ser apagado e reimportado em
segundos. O cofre não. Se o Honcho fosse o mesmo banco, um `reimport` mataria a
memória de conversa.

## 3. Snippets exatos (o que eu faria — se ele aprovar)

### OpenCode — `~/.config/opencode/opencode.json`

```bash
export GBRAIN_TOKEN="$(cat ~/.gbrain/tokens/opencode.token)"   # antes de abrir o OpenCode
```

```json
{
  "mcp": {
    "servers": {
      "gbrain": {
        "type": "remote",
        "url": "http://127.0.0.1:3131/mcp",
        "oauth": false,
        "headers": { "Authorization": "Bearer {env:GBRAIN_TOKEN}" }
      }
    }
  }
}
```

Sem o `export`, o header vai vazio e o servidor responde **401** (medido). Hoje
esse arquivo tem só `plugins` e `provider` — não há bloco `mcp`. `oauth: false` é
obrigatório, senão ele entra em descoberta OAuth e mostra "needs authentication".
Depois: `opencode service restart` e conferir com `opencode mcp list` (tem que
aparecer `gbrain`). Formato de doc oficial, **não testado aqui**.

### DeepSeek Harness — criar `~/.dsh/cordis.patch.yml`

(O `~/.dsh/settings.yaml` é o arquivo de instalação dele; o MCP entra num
`cordis.patch.yml` ao lado, que **ainda não existe** nesta máquina.)

```yaml
- insert:
    - id: mcp-gbrain
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: gbrain
        transport: streamable-http
        url: 'http://127.0.0.1:3131/mcp'
        headers:
          Authorization: 'Bearer ${process.env.GBRAIN_TOKEN}'
```

Não existe `dsh mcp add`; o plugin já vem no dsh. `failOnStartupError` é `false`
por padrão — **config errada falha em silêncio**, então: exportar o token no
ambiente do dsh (`export GBRAIN_TOKEN="$(cat ~/.gbrain/tokens/hermes.token)"`, no
mesmo shell que abre o dsh), conferir `dsh --dump-config | grep -A4 mcp-gbrain` e,
numa sessão, **pedir uma tool `gbrain` de verdade** — se ela não aparecer na lista,
não conectou. (Ou o token entra literal no YAML, como já está no Codex; pior para
segredo, mais simples de rodar.) Não testado.

### OpenBot — só pela UI

`Server settings → MCP servers → Add` → transporte **Streamable HTTP**, URL
`http://127.0.0.1:3131/mcp`, header `Authorization` + token. Sem arquivo de config.
Existem dois produtos com esse nome; o instalado é o da nightly-labs (Electron).

### Honcho — MCP oficial (existe, não é pacote npm)

Fica dentro do repo, em `mcp/`. O `honcho start` **não** sobe MCP. O repo **não
está clonado nesta máquina** — primeiro passo é `git clone --depth 1
https://github.com/plastic-labs/honcho ~/honcho` e `cd ~/honcho/mcp && bun install`.

```json
// entra no mcpServers do cliente (Codex: ~/.codex/config.toml usa TOML; Claude Desktop: claude_desktop_config.json)
{"mcpServers":{"honcho":{"command":"bun","args":["--cwd","/home/fabri/honcho/mcp","src/stdio.ts"],
"env":{"HONCHO_API_KEY":"hch-...","HONCHO_API_URL":"http://127.0.0.1:8000","HONCHO_WORKSPACE_ID":"hermes"}}}}
```

Depois de configurar, a verificação é a mesma dos outros: listar as tools e chamar
uma. O `HONCHO_API_KEY` real sai de `honcho keys create` (com `AUTH_USE_AUTH=true`,
qualquer valor não serve — medido antes: sem auth a API responde 401).

Alternativa de um endpoint só para vários clientes: `HOST=127.0.0.1 HONCHO_API_URL=http://127.0.0.1:8000 bun run http`
→ serve em `:3000` (`/health` **sem auth**). O `HOST` é obrigatório aqui: o padrão
é `0.0.0.0`, que abriria a memória dele na rede sem autenticação. O
`docker-compose.yml.example` já traz um serviço `mcp` com o bind em `127.0.0.1`.

## 4. Neo4j e alternativas: não agora

- Medido: **7,6 GB de RAM, 3,6 GB livres, swap já em 1,5 GB**. Neo4j é JVM e
  pede 1–2 GB só para respirar, ao lado de Honcho (4 contêineres) e Ollama.
- O gbrain **já tem grafo**: links tipados, `traverse_graph`, `rank_entities` e
  até grafo de código. Um Neo4j ao lado seria **segunda verdade** com job de sync.
- Se um dia precisar de Cypher de verdade: **Kùzu** (embutido, sem servidor) ou
  **Apache AGE** (extensão do Postgres) — nenhum dos dois custa um serviço novo.

## 5. Embedding: o problema real é cota, não preço

### 5.1 Medido agora (o que está quebrado)

Log do deriver do Honcho, nesta hora:

```
429 RESOURCE_EXHAUSTED
generativelanguage.googleapis.com/embed_content_free_tier_requests
limit: 1000   model: gemini-embedding-2
retry in 16h19m
```

O Honcho está de pé (4 contêineres, 10 h) e **parado no tempo**: nada entra na
memória derivada. E o gbrain usa **o mesmo modelo e a mesma chave**: comparado por
hash, `LLM_GEMINI_API_KEY` do contêiner e `google_api_key` do `~/.gbrain/config.json`
são **a mesma chave** (13e93733), e o Honcho embede com `gemini-embedding-2`
(`EMBEDDING_MODEL_CONFIG__MODEL`). A cota de 1000/dia é **literalmente dividida**:
tirar o gbrain do Gemini devolve a cota inteira para o Honcho — é isso que o P0 faz.

### 5.2 Custo em dinheiro é irrelevante

| Provedor | Preço/1M tok | Cérebro inteiro (140k tok) |
|---|---|---|
| Ollama local | $0 | **$0** |
| OpenAI `3-small` | $0,02 | $0,003 |
| Voyage `voyage-4` | $0,06 | $0,008 |
| Gemini `embedding-2` | $0,20 | $0,028 |

Base do cálculo: 156 arquivos `.md`, ~563 mil caracteres ≈ 140 mil tokens (medido
no cofre em 03/12). Preços vêm da tabela interna do gbrain
(`src/core/embedding-pricing.ts`, com data de verificação) — são estes quatro
provedores, não "qualquer nuvem". **Não é conta, é limite de requisição por dia.**

### 5.3 NVIDIA NIM — testado com a chave real, não funciona hoje

| Teste | Resultado |
|---|---|
| `GET /v1/models` com `NVIDIA_API_KEY` | 200 |
| Modelos de embedding listados | 7 |
| `POST /v1/embeddings` (3 modelos) | **401 Unauthorized access** |
| `llama-nemotron-embed-1b-v2` | **410** (fim de vida em 25/08/2026) |

Modelos vivos: `nemotron-3.5-embed-1b`, `nemotron-3.5-embed-8b`, `embed-qa-4`,
`nv-embedqa-mistral-7b-v2`, `arctic-embed-l`, `nemoretriever` (VLM).

O gbrain tem provider `nvidia` e a chave está setada, mas o teste isolado do
próprio gbrain respondeu "provider not configured or not ready". Conclusão
honesta: **a chave lista modelos e não autoriza embeddings** — provavelmente falta
ativar acesso por modelo no portal. Não serve como base de decisão hoje.

### 5.4 Recomendação: Ollama local, `qwen3-embedding:0.6b`

Já instalado (639 MB), 1024 dimensões, ~1 s por chamada, $0, sem cota, sem cartão.
Qualidade em português: **não medi** — é exatamente o que o critério de aceite do
P0 decide. O pior caso é busca semântica pior; a busca por palavra-chave não
depende de modelo nenhum.

### 5.5 A pegadinha medida

`gbrain migrate embeddings --to ollama:...` **recusa**: não há preço tabelado para
provedor local e o portão de consentimento não despacha sem preço. O caminho que
funciona (o cérebro é derivado, então é barato):

1. **Parar** o serve e copiar o cérebro atual, com nome único (não use só a data:
   duas execuções no mesmo dia aninham a cópia dentro da anterior):
   `systemctl --user stop gbrain.service` e
   `cp -a "$(grep -o '"database_path": *"[^"]*"' ~/.gbrain/config.json | cut -d'"' -f4)" \
   ~/.gbrain/brain.pglite.bak-$(date +%Y%m%d-%H%M%S)`
2. `gbrain init --pglite --path <novo> --embedding-model ollama:qwen3-embedding:0.6b --embedding-dimensions 1024`
3. `gbrain import` do cofre no cérebro novo
4. **Antes de trocar o config**, rodar as 5 perguntas **no cérebro velho** e anotar
   o top-3 de cada uma (depois do passo 5 o serve só lê o cérebro novo; a ordem
   importa). **Coincidir = a mesma página aparecer no top-3**, não o mesmo texto.
   Perguntas fixas (escritas antes de medir): "regra de Docker do cofre",
   "senha/segredo", "decisão sobre Supabase", "chefe de projeto Coruja",
   "atalho global do acionamento".
5. **Trocar as DUAS chaves** em `~/.gbrain/config.json`, não só uma:
   `database_path`, `embedding_model` (`ollama:qwen3-embedding:0.6b`) e
   `embedding_dimensions: 1024`; e remover/ignorar `google_api_key` daí.
   Só `database_path` deixa o cérebro embebendo no Gemini e a cota **nunca** é liberada —
   falha invisível.
6. Subir de novo e conferir com `gbrain whoami` (ou a tool `whoami`): a linha
   `embeddings` tem que dizer **ollama**, e não `google:gemini-embedding-2`.
7. Repetir as 5 perguntas e comparar com a anotação do passo 4.
   Aceite: **4 de 5** iguais ou melhor. Se piorar em 2 ou mais, **voltar**:
   parar o serve e restaurar no config as três chaves antigas (`database_path`,
   `embedding_model`, `embedding_dimensions`) — sim, as três; esquecer a dimensão
   deixa o cérebro velho ilegível (1536 ≠ 1024).

Não dá para rodar com o `gbrain serve` de pé: ele segura o PGLite (`pglite_busy`,
medido hoje de novo). O cérebro atual **não é perdido** em nenhum passo: o caminho
antigo continua lá, e a volta é trocar as duas linhas do config de novo.

**Custo em disco:** o índice novo nasce com ~130–150 MB (mesma ordem do atual).
Com 883 GB livres isso é irrelevante; os dois podem conviver durante o teste.

## 6. Plano em ordem, quando ele autorizar

| Fase | O que muda | Custo | Reversível? |
|---|---|---|---|
| P0 | gbrain embebe no Ollama local (cérebro novo) | $0, ~15 min | sim, o antigo fica |
| P0b | gbrain escuta só em 127.0.0.1 | $0, 2 min | sim |
| P1 | Honcho embebe no Ollama se a cota ainda estourar | $0 | sim |
| P2 | OpenCode + dsh + OpenBot no gbrain | $0, 3 edições | sim |
| P3 | Nota de protocolo no cofre + ponteiro por harness | $0 | sim |

P0 é o que **libera a cota do Gemini** para o Honcho — exatamente o que ele pediu
("cota Gemini reservada ao Honcho"). P3 é a única peça que o vídeo do Julian
Goldie tem e nós não: uma nota de protocolo e um ponteiro por agente dizendo
onde o cérebro mora.

## 7. Segredos e exposição — medido, com um achado

`ss -ltnp` agora:

| Porta | Escuta em | Serviço |
|---|---|---|
| 3131 | **0.0.0.0** | gbrain (bun, pid 239826) |
| 8000 | 127.0.0.1 | Honcho |
| 11434 | 127.0.0.1 | Ollama |

**Achado:** o gbrain escuta em **todas as interfaces**, não só no loopback. A
autenticação segura (401 medido sem token), mas qualquer aparelho da rede de casa
alcança o endpoint. E não precisa: o Windows já enxerga o loopback do WSL2 (foi
medido no card do Codex Desktop, sem portproxy). Recomendo `127.0.0.1:3131` no
serve — some a exposição e nada quebra.

O token do gbrain está em **texto puro** em `~/.codex/config.toml` (`http_headers`).
Os arquivos em `~/.gbrain/tokens/` estão com permissão 600 (conferido), mas o
`config.toml` do Codex é lido e copiado com facilidade. Opções, **nenhuma aplicada**:

- deixar o Codex ler o token de variável de ambiente (`env` em vez de `http_headers`),
  igual ao snippet do OpenCode;
- dar ao dsh um token próprio (`gbrain auth create`, ver `gbrain auth --help`) em vez
  de reaproveitar o do Hermes — hoje ele usaria o mesmo, e aí "um por vez" mexe em
  dois clientes de uma vez;
- rotacionar **um token por vez** (`gbrain auth list` → `gbrain auth revoke`),
  reconfigurando o cliente antes de passar ao próximo — rotacionar os três de uma
  vez derruba os três até reconfigurar.

## 8. O que preciso dele

1. Autoriza **P0** (embedding local no gbrain)?
2. Autoriza **P2** (OpenCode, dsh e OpenBot lendo o gbrain)?
3. **P1** agora ou só se a cota estourar de novo?
4. Autoriza **fechar o gbrain no 127.0.0.1** (hoje escuta em 0.0.0.0)?
5. Autoriza **tirar o token do `config.toml` do Codex** e rotacionar um por vez?

## 9. Não verificado

- OpenCode: formato vem da doc oficial; `opencode mcp list` hoje diz que **não há
  MCP configurado** (um relatório anterior afirmou "conectado" — era falso).
- `dsh` e OpenBot: nenhum MCP configurado, nada testado ponta a ponta.
- NIM: 401 pode ser ativação por modelo no portal; não abri o portal.
- Tempo de reembedar 156 notas na CPU: estimativa (uma chamada levou ~1 s).
- Qualidade do qwen3-embedding:0.6b em português contra o Gemini: **não medi**; é
  exatamente o que o critério de aceite do P0 existe para decidir.
- Não parei o gbrain, não copiei o cérebro, não clonei o Honcho: nada foi executado.

