# Memória sem Gemini: Honcho e GBrain podem usar o modelo local?

Medido em 2026-12-01 nesta máquina. Isto é diagnóstico, não decisão.

## O que está quebrado de verdade

O Honcho **não** está parado. Os quatro contêineres estão no ar há dois dias:

- `honcho-api-1` — healthy, `/health` responde `ok`
- `honcho-database-1` — pgvector/pgvector:pg15, healthy
- `honcho-redis-1` — healthy
- `honcho-deriver-1` — **rodando, mas falhando**

O erro real, lido no log do deriver (não deduzido):

```
google.genai.errors.ClientError: 429 RESOURCE_EXHAUSTED
... generate_content_free_tier_requests, limit: 20, model: gemini-3.8-flash
... "Please retry in 13h59m..."
```

Traduzindo: o **deriver** estourou a cota **gratuita** do Gemini — 20 requisições
por dia no `gemini-3.8-flash`. Não é limite mensal, é diário, e reinicia em ~14h.

O deriver é quem transforma conversa em memória durável (é o "Roncho pensando").
Sem ele, a memória para de aprender.

## O que NÃO está quebrado

**O embedding não é o problema.** No log, o 429 é de `generate_content` (geração de
texto), não de embedding. E o banco tem o `vector` instalado (0.8.7, hnsw), com
**10 documentos e 304 mensagens** já gravados.

Consequência: a minha resposta anterior, de que trocar o embedding resolveria,
estava **errada**. Trocaria uma peça que não falhou.

## Os dois modelos de embedding têm que casar com o índice

| | Honcho | GBrain |
|---|---|---|
| Modelo atual | `gemini-embedding-2` | `google:gemini-embedding-2` |
| Dimensões | 1536 | 1536 |
| Índice | pgvector hnsw, 1536 | pglite, 1536 |

Para trocar para o Ollama local, os dois lados precisam gravar a **mesma** dimensão
e o **mesmo** modelo. O `qwen3-embedding:0.6b` instalado devolve **1024**
(medido). Ou seja: 1024 não entra num índice de 1536 sem reindexar.

E não é só dimensão: o `qdrant`/`pgvector` compara vetores de modelos diferentes
como se fosse a mesma língua, e **não é** — a busca degrada em silêncio. Migrar
exige reindexar, não só trocar a variável.

## Respostas diretas às perguntas do Fabricio

### "Dá para o Ollama fazer o embedding que o Honcho pede?"

**Não com o que está instalado.** O Honcho usa Gemini para gerar texto e para
embedding. Colocar o Ollama exige:

1. um provedor compatível no Honcho (ele aceita OpenAI-compatible; o Ollama
   expõe `/v1` — é o mesmo caminho da ponte que já fizemos);
2. apagar o índice e reindexar os 10 documentos e 304 mensagens em 1024;
3. aceitar que a busca passa a comparar com um modelo pior.

É viável, mas é **migração com reindex**, não é configurar uma variável.

### "E o GBrain?"

O GBrain está com **memory mode desligado** (`effective_mode: off`, definido pelo
operador). Ou seja: ele já não escreve memória sozinho. Ele é usado sob demanda.
Hoje isso significa que a resposta dele é **independente** da cota do Google: ele
não chama embedding se ninguém escreve.

E a config dele tem `embedding_model: google:gemini-embedding-2` e
`embedding_dimensions: 1536` — mesma armadilha do Honcho se for migrado.

### "O nome certo é embedding, não 'Muin Badging'"

Confirmando o que ele suspeitava: é **embedding**. O que o Honcho precisa para
aprender não é embedding, é **modelo de geração** — o deriver chama um LLM para
pensar sobre a conversa. O embedding só é usado na busca.

## O caminho mais barato agora

1. **Não mexer em embedding.** Não foi ele que falhou.
2. O deriver volta sozinho em ~14h quando a cota diária reinicia.
3. Se a cota diária de 20 não bastar, o conserto é apontar o **deriver** (o modelo
   de texto) para um provedor que já pagamos — OpenCode — em vez de migrar
   embedding. Isso é uma variável de ambiente no contêiner, não uma migração.
4. Migrar embedding para o Ollama fica como decisão separada, só se ele quiser
   independência total do Google. O custo é reindexar tudo.

## O que não verifiquei

- Se a versão do Honcho em uso expõe `LLM_*_API_KEY` genérico o bastante para
  apontar o deriver ao OpenCode sem editar imagem. Só vi `LLM_GEMINI_API_KEY`.
- Se o GBrain aceita `openai:` como provedor de embedding (não procurei no código).
- Qual é o limite diário do Gemini para embedding (pode ser outro número, e é o
  que decidiria se a migração é urgente ou não).
