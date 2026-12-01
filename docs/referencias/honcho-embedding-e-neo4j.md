# Honcho travado, embedding e a migração para Neo4j + LightRAG (2026-12-01)

## 1. O que está travando o Honcho — medido, não deduzido

Variáveis reais do contêiner `honcho-api-1`:

```
EMBEDDING_MODEL_CONFIG__TRANSPORT=gemini
EMBEDDING_MODEL_CONFIG__MODEL=gemini-embedding-2
DERIVER_MODEL_CONFIG__TRANSPORT=gemini
DERIVER_MODEL_CONFIG__MODEL=gemini-3.8-flash
SUMMARY_MODEL_CONFIG__MODEL=gemini-3.8-flash
DREAM_INDUCTION/DEDUCTION__MODEL=gemini-3.8-flash
DIALECTIC_LEVELS__{minimal,low,medium,high,max}__MODEL=gemini-3.8-flash
```

O erro no log do deriver:

> 429 RESOURCE_EXHAUSTED — `generate_content_free_tier_requests`,
> `limit: 20`, `model: gemini-3.8-flash`.

**Resposta direta à pergunta "é o embedding ou o modelo?": é o modelo de
texto, não o embedding.** A cota que estourou é a de **geração de conteúdo**
(20 por dia, plano grátis), do `gemini-3.8-flash`. O embedding é outro endpoint
e outra cota (`gemini-embedding-2`) — ele pode até estar funcionando.

Consequência prática: **trocar o embedding para local não destrava nada.** Só
destrava trocar os modelos de **texto** (`DERIVER`, `SUMMARY`, `DREAM_*`,
`DIALECTIC_*`) para um provedor local via transporte OpenAI.

### Custo disso

Todos esses níveis apontam hoje para o mesmo `gemini-3.8-flash`, e cada um faz
chamadas diferentes. Com cota grátis de 20 por dia, o deriver sozinho come a
cota e os outros ficam sem. **A causa raiz é a cota grátis, não o Honcho.**

## 2. Quem usa embedding do Google — medido

| sistema | engine | embedding | dimensões |
|---|---|---|---|
| **Honcho** | Postgres em Docker | `gemini-embedding-2` | 1536 |
| **gbrain** | **pglite** | `google:gemini-embedding-2` | 1536 |

Os dois usam Gemini. O gbrain usa **pglite** (arquivo local, sem servidor
Postgres), confirmado em `~/.gbrain/config.json`.

**Para usar embedding local nos dois:** instalar/ter o modelo no Ollama e trocar
o provedor, depois **reindexar** — vetor de modelo diferente não se compara com
o antigo. Honcho: 10 documentos, 304 mensagens. gbrain: 24 páginas pendentes.
Volume é pequeno, então a reindexação é barata **agora**; fica caro depois.

### O buraco na configuração atual

O Ollama desta máquina tem só:

```
lfm3-audio:latest        1.67 GB   (voz)
qwen3-embedding:0.6b     0.64 GB   (embedding)
```

**Não existe modelo de conversa.** Ou seja: hoje não há para onde apontar os
modelos de texto do Honcho. Primeiro baixar um chat model pequeno (3–8 GB),
depois apontar.

## 3. O container "Cérebro" — Neo4j + LightRAG

Dois contêineres existem e estão **parados desde 3 dias** (`Exited (137)` — 137
é SIGKILL, normalmente falta de memória ou desligamento):

```
cerebro-neo4j       neo4j:5.26-community
cerebro-lightrag    ghcr.io/hkuds/lightrag:latest
```

Quando ele ligar no Docker Desktop, é aqui que entramos para ver as
configurações (senha do Neo4j, porta, variáveis do LightRAG).

## 4. O que precisamos fazer (anotado como tarefa)

1. **Destravar o Honcho**: baixar um modelo de conversa no Ollama e apontar
   `DERIVER/SUMMARY/DREAM/DIALECTIC` para ele (transporte OpenAI). O embedding
   pode continuar no Gemini por enquanto.
2. **Decidir o embedding**: local (`qwen3-embedding:0.6b`, 1024 dims) em Honcho
   **e** gbrain, com reindexação. Barato agora.
3. **Ligar o Cérebro** no Docker Desktop e levantar: versão do Neo4j, senha,
   porta, config do LightRAG.
4. **Migrar o segundo cérebro para grafo**: Obsidian (fonte de verdade, em
   arquivos) → Neo4j via LightRAG, mantendo o Obsidian como entrada de texto.
   O gbrain fica com busca por página; o grafo responde "quem se relaciona com
   quem".
5. **Só depois** o painel consome isso.

## Riscos

- **Neo4j + LightRAG + Ollama + Honcho no mesmo WSL**: os dois contêineres
  morreram com 137. Antes de subir tudo junto, checar memória disponível —
  senão o Cérebro cai o tempo todo.
- Migrar para grafo **duplica** a verdade se o Obsidian continuar sendo editado
  à mão. Precisamos de um sentido único de escrita (Obsidian escreve, grafo
  lê) ou perde-se a fonte de verdade.

## Não verificado

- Se o LightRAG está configurado com qual LLM (Gemini? Ollama?) — precisa do
  contêiner de pé para ler.
- Se o `qwen3-embedding:0.6b` tem qualidade suficiente em português.
- Causa exata do `137`.
