# Pesquisa: gbrain + Supabase (integração/sync) e onde roda o embedding (2026-12-03)

Só pesquisa. Nada foi migrado, nada foi criado.

## A resposta em uma linha

**Sim, o gbrain tem integração oficial com Supabase — e ela não serve para o seu caso.**
gbrain fica em PGLite local, o embedding sai do Gemini e vai para o Ollama local,
e o Supabase fica só com os dados do Coruja. O cofre já "só sincroniza" hoje; isso
não muda com banco nenhum.

## 1. Existe integração? Sim, duas portas

O gbrain trata Supabase/Postgres como motor de primeira classe, não como gambiarra:

- `gbrain init --supabase` — cérebro novo direto no Supabase (o próprio `--help` diz
  "Supabase Postgres (recommended for 1000+ files)").
- `gbrain migrate --to supabase` (alias de `--to postgres`) — leva o cérebro atual,
  com histórico, de forma verificada. Doc: `docs/guides/move-to-postgres.md`.
- Topologia que a doc manda usar: **transaction pooler na porta 6543** como URL
  principal, mais uma conexão direta (session pooler, 5432) para DDL, porque
  `db.<projeto>.supabase.co:5432` é IPv6-only.

Não é integração de "sincronizar o Supabase para dentro do gbrain": Supabase vira
*o banco do gbrain*. São coisas diferentes, e é aí que a ideia original se desfaz.

## 2. Três paredes concretas

### Parede 1 — o banco do Coruja não está vazio, e a checagem olha só `public`

A verificação de "alvo vazio" percorre **todas as tabelas do schema `public`**
(`src/core/persistence/graduation-target.ts:124-147`) e recusa com
`graduation_target_not_empty` se alguma tiver dados que não sejam do gbrain.

O projeto `pyzlldjnnhfynsencfzh` já tem as quatro tabelas do Coruja em `public`
(perfis, mensagens, audios, achados — card t_5987893e). Ou seja: mover o cérebro
para *esse* projeto pararia na primeira checagem. O único jeito de furar é
`--force`, que é justamente o caminho que **lista o que vai apagar** e apaga
(`docs/guides/move-to-postgres.md#target-not-empty`). Não é opção.

Conclusão parcial: gbrain no Supabase só em **projeto separado**. Nunca no mesmo
projeto dos dados do Coruja.

### Parede 2 — o plano grátis não comporta um segundo banco vivo

Medido hoje com `supabase projects list` na conta dele, e conferido na página de
preços da Supabase (lida hoje):

| Fato | Número |
|---|---|
| Projetos na conta | 4 — 1 ativo (Coruja Ninja OS) e **3 INACTIVE** |
| Projetos ativos permitidos no grátis | **2** |
| Banco no grátis | 500 MB |
| Pausa | **automática após 1 semana de inatividade** |
| Backup / point-in-time | **não existe no grátis** |
| Pro | US$ 25/mês |

Um projeto gbrain ocuparia a última vaga ativa e ficaria sujeito à pausa — memória
que pausa quando ele passa uma semana sem conversar é pior que memória local. E os
três projetos já pausados na conta dele são a prova de que a pausa acontece de fato,
não é teoria de documentação.

### Parede 3 — o tamanho dele está 7x abaixo do limiar que o próprio gbrain define

`docs/INSTALL.md:84`: o init detecta o tamanho do repositório e sugere Supabase
**para cérebros acima de 1000 arquivos markdown**. Medido no cofre:

- 148 arquivos `.md`
- 563.271 caracteres (~140 mil tokens)

135 MB de PGLite para 130 páginas parecem muito, mas quase tudo é índice HNSW e WAL,
não dado. Postgres não reduz esse número, só põe ele atrás de uma rede.

### E o ganho imaginado não existe

Com Postgres, o `gbrain sync` **continua rodando nesta máquina** (`docs/guides/live-sync.md`):
quem lê o git, compara a árvore e publica as páginas é o processo local. O cofre já
"apenas sincroniza" hoje, pelo gancho de commit + `gbrain sync --source segundo-cerebro`.
Trocar de banco não tira nenhum trabalho daqui — só acrescenta uma peça que pode
pausar, cair ou estourar os 500 MB.

## 3. O que já está certo e não muda

- **Dados do Coruja no Supabase**: projeto `pyzlldjnnhfynsencfzh`, Postgres 17.12,
  `ACTIVE_HEALTHY`. É o lugar certo — login e estado de aplicação.
- **Cofre (Obsidian) local**, versionado em git, sincronizando para o gbrain local.
  É a fonte da verdade; não vira linha de banco.
- **gbrain em PGLite local**, que é dado derivado — reimporta do cofre em segundos.

As duas coisas não se tocam, e é assim que deve continuar. A única regra nova que
sai daqui: **se um dia o gbrain for para o Supabase, projeto separado, nunca o
mesmo dos dados do Coruja.**

## 4. Onde roda o embedding — e por que hoje está no lugar errado

### O que está configurado agora (lido de `~/.gbrain/config.json`)

```
embedding_model      = google:gemini-embedding-2
embedding_dimensions = 1536
google_api_key       = (presente no arquivo)
```

Ou seja: **o gbrain está gastando a mesma cota grátis do Gemini que o Honcho** —
aquele cujo deriver está travado com 883 itens na fila batendo `429 RESOURCE_EXHAUSTED`
(medido às 08:53 de hoje, registrado na decisão do Supabase). E não é só na importação:
**toda busca semântica embute a consulta**, gastando mais uma chamada na mesma cota.

Se o objetivo é "cota Gemini reservada ao Honcho", hoje ele está sendo dividida com o
gbrain. Esse é o problema real — não o dinheiro.

### Dinheiro é irrelevante aqui (medido)

140 mil tokens para reembedar o cofre inteiro:

| Provedor | Preço/1M tok | Custo do cofre inteiro |
|---|---|---|
| Ollama local | $0 | **$0** |
| OpenRouter (text-embedding-3-small) | $0,02 | $0,0028 |
| Voyage `voyage-4` | $0,06 | $0,0084 |
| OpenAI `text-embedding-3-small` | $0,02 | $0,0028 |
| Gemini `gemini-embedding-2` | $0,20 | $0,028 |

Preços da tabela interna do gbrain (`src/core/embedding-pricing.ts`, com data de
verificação). **O cérebro inteiro custa menos de 3 centavos de dólar em qualquer
provedor.** O que estoura não é a conta, é o limite de requisições por minuto.

### Recomendação: Ollama local com qwen3-embedding:0.6b

Medido nesta máquina agora:

```
ollama list          → qwen3-embedding:0.6b (639 MB, já baixado)
POST /api/embed      → 1024 dimensões, ~1s por chamada
gbrain providers     → ollama: ✓ ready (openai-compat, $0/1M)
```

Zero cota, zero cartão, zero dependência de nuvem. O Gemini fica 100% para o Honcho.
Custo de qualidade: qwen3-embedding:0.6b é pequeno; para 148 notas em português é
suficiente, e o pior caso é busca semântica um pouco pior — a busca por palavra-chave
continua funcionando igual e não depende de modelo nenhum.

### A pegadinha que economiza uma tentativa perdida

`gbrain migrate embeddings --to ollama:...` **vai recusar**: não existe preço tabelado
para provedor local, e o portão de consentimento recusa despachar sem preço
(`src/commands/migrate-embeddings.ts:184-188` — "paid dispatch refuses until priced").

O caminho que funciona, e que é barato porque o cérebro é derivado:

1. `gbrain init --pglite --path <novo-caminho> --embedding-model ollama:qwen3-embedding:0.6b --embedding-dimensions 1024`
2. `gbrain import` do cofre no cérebro novo (~15s, já medido em outra tarefa)
3. conferir uma busca conhecida nos dois cérebros
4. só então apontar o `database_path` para o novo e reiniciar o serve

Não dá para rodar agora: o `gbrain serve` segura o PGLite e todo comando de CLI morre
com `pglite_busy` (medido nesta pesquisa). É trabalho para quando ele puder reiniciar
o gateway.

Alternativas, para o registro:
- **Manter Gemini** e aceitar a disputa de cota com o Honcho. Custa $0,028 por
  reembede completo, mas mantém o deriver travado. Ruim.
- **Voyage** ($0,06/1M + reranker no mesmo cartão). Melhor qualidade, exige cartão
  e US$ — fora da realidade de renda hoje.

## 5. O que mudaria esta decisão

- Cérebro passar de **~1000 notas** → aí sim Postgres (projeto separado) passa a ter
  razão de existir.
- Ele querer consultar o cérebro **do celular com o PC desligado** → Postgres, ou MCP
  exposto num host que fique de pé.
- Renda mudar e sobrar US$ 25/mês → a parede 2 (pausa, backup) some.

## 6. Não verificado

- Não rodei migração nenhuma: o `gbrain serve` segura o banco (`pglite_busy`).
- Não medi o tempo de embutir os 140k tokens no CPU com o qwen3 — só uma chamada
  curta (~1s). Um cérebro de 148 notas deve levar poucos minutos, mas é estimativa.
- Não confirmei a versão do pgvector no projeto do Coruja (só o Postgres 17.12 vem
  no `projects list`). Para a recomendação isso é irrelevante, porque não vamos usar
  Postgres; vira pré-requisito só se a decisão mudar.
- Não criei projeto, não gastei cota, não toquei em chave nenhuma.
