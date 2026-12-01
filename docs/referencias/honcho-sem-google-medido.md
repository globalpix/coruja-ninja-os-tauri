# Honcho sem Google: o que dá e o que não dá (medido no código-fonte, 2026-12-01)

Li o código dentro do contêiner `honcho-deriver-1`. Isto é leitura, não teste
executado com a configuração nova.

## A pergunta: "a LLM do Ollama resolve o problema do Roncho?"

Resposta direta: **resolve o problema errado.** O que estourou foi a cota de
**texto** do Gemini, não o embedding.

Log real (não deduzido), do deriver:

```
429 RESOURCE_EXHAUSTED
Generate content requests per day limit exceeded on Free Tier
model: gemini-3.8-flash, quotaValue: 20
Please retry in 13h59m...
```

`generate_content` é geração de texto. Se o embedding tivesse estourado, a
mensagem seria `embed_content`.

## O que o código do Honcho permite — medido

### Modelo de texto (o que falhou)

`/app/src/llm/backends/` tem **três** back-ends: `openai.py`, `gemini.py`,
`anthropic.py`. Cada componente escolhe o seu por variável:

```
DERIVER_MODEL_CONFIG__TRANSPORT      = gemini
DIALECTIC_LEVELS__<nível>__MODEL_CONFIG__TRANSPORT = gemini
DREAM_INDUCTION_MODEL_CONFIG__TRANSPORT = gemini
DREAM_DEDUCTION_MODEL_CONFIG__TRANSPORT = gemini
SUMMARY_MODEL_CONFIG__TRANSPORT      = gemini
```

E `OPENAI_BASE_URL` existe (`/app/src/config.py:844`). Ou seja: **dá para apontar
todo o texto para um endpoint compatível com OpenAI**, incluindo o Ollama local
(`http://127.0.0.1:11434/v1`) ou a ponte do OpenCode. É troca de variável de
ambiente no contêiner, mais `LLM_OPENAI_API_KEY`.

### Embedding (o que NÃO falhou)

`embedding_client.py` só tem **dois** transportes: `gemini` e `openai`. Não há
`ollama` nativo — mas `openai` aceita `base_url` (`embedding_client.py:259`).

Mesma armadilha de sempre, agora medida:

```python
def _validate_embedding_dimensions(self, embedding):
    if len(embedding) != self.vector_dimensions:
        raise ValueError(f"Embedding dimension mismatch ... Expected {dims}, got {len}")
```

Com `EMBEDDING_VECTOR_DIMENSIONS=1536` e o `qwen3-embedding:0.6b` devolvendo
**1024**, o próprio Honcho recusa o vetor. Ele **não** degrada em silêncio: ele
levanta erro. Isso é melhor do que eu supus antes — o guarda existe.

## O que isso significa na prática

| Trocar | Resolve a falha de hoje? | Custo |
|---|---|---|
| Texto do deriver → Ollama/OpenCode | **Sim**, é o que estourou | Baixo: variáveis + reiniciar contêiner |
| Embedding → Ollama | Não | Alto: reindexar 10 documentos + 304 mensagens, e aceitar busca pior |
| Nada, esperar | Sim, em ~14h | Zero |

## Honestidade sobre a qualidade

O Ollama daqui tem `qwen3.5:4b` e `lfm3-audio`. Um modelo de 4 bilhões fazendo o
trabalho do deriver (extrair fatos, decidir o que vira memória, redigir perfis)
vai produzir memória **pior** que o Gemini flash. Não é equivalente — é barato.

Existe campo de granularidade/frequência no Honcho, mas eu **não localizei** a
configuração dele no código com o tempo que tive. Não vou afirmar que existe
ajuste de "quanto ele pensa por memória".

## Recomendação

1. **Não mexer no embedding.** Não foi ele.
2. Esperar a cota reiniciar (~14h) e ver se 20 requisições por dia bastam.
3. Se não bastarem, aposentar o Gemini **no texto** e apontar para o OpenCode,
   que já está pago — mesma arquitetura da ponte que fizemos para o OpenJarvis.
4. Migrar embedding só se ele quiser independência total do Google, e isso é
   projeto separado, com reindexação.

## Não verificado

- Se o Honcho lê as variáveis `__MODEL_CONFIG__` de um `.env` do compose ou só
  da imagem (não olhei o `docker-compose.yml` dele).
- Se `qwen3.5:4b` sabe produzir o JSON estruturado que o deriver exige.
- Qual é a cota diária de **embedding** do Gemini (pode ser outro número).
