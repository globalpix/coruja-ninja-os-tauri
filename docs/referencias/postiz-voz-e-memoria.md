# Postiz, TikTok, voz da Major e o estado real da memória (2026-12-01)

## 1. Postiz — o que é (medido)

`gitroomhq/postiz-app` — **42.765 estrelas**, **AGPL-3.0**, descrito pelos
próprios autores como "the ultimate agentic social media scheduling tool".

- É uma plataforma **open source, auto-hospedável**, para agendar e publicar em
  várias redes sociais a partir de um só lugar.
- Tem um companheiro: `gitroomhq/postiz-agent` (600★), uma CLI de agentes para
  conectar ao Claude/OpenClaw e agendar posts. **É esse que conversa com o
  Hermes**, porque é CLI.
- Existe também `SamurAIGPT/postiz-cheap` (MIT, 1.436★), alternativa mais
  enxuta — não avaliada.

Encaixe no Coruja: o Hermes escreve, o `postiz-agent` agenda, o Postiz publica.
Nenhum deles muda o Hermes.

## 2. TikTok Ads — o crédito

Existe programa de crédito para anunciante novo, mas os valores mudam por
região, por período e por convite. **Não confirmo "tantos mil reais" sem ver a
página da conta dele.** Verificar em: TikTok Ads Manager → Promoções/Créditos,
ou o e-mail de onboarding da conta.

Entregabilidade boa, como ele disse, é consenso de mercado; o que decide é o
criativo e a otimização, não a plataforma sozinha.

## 3. A voz da Major — quem é a dubladora brasileira

**Samira Fernandes** (Cicera Samira Fernandes Rolim), nascida em 25/05/1984 em
Assaré, Ceará; atriz, dubladora, locutora e diretora de dublagem.

- É a voz brasileira da Major Motoko Kusanagi em *SAC_2045* (2020), nos dois
  filmes de compilação (*The Laughing Man*, *Individual Eleven*) e em *Arise* /
  *The New Movie* — nesses últimos, sobre a Maaya Sakamoto.
- Antes dela: **Noeli Santisteban** (filme de 1995) e **Flora Paulita**
  (Stand Alone Complex, Dublavideo).

Registrada como pessoa no gbrain: `people/samira-fernandes`.

### Jurídico — o ponto que precisa ficar claro

Voz é identificável e protegida. Clonar para uso **pessoal e privado** é uma
coisa; usar a identidade vocal de uma pessoa real **publicamente** (YouTube,
anúncios, produto) é outra. Antes de monetizar:

1. direito de imagem e voz (e o contrato do estúdio de dublagem);
2. os termos da ferramenta de clone (o VoiceStudio já tem os dele);
3. não anunciar como "a voz de X" — isso vira uso de marca/pessoa.

O caminho seguro para o canal: a voz da Major que já usamos é um **clone**, não
a pessoa; para publicação, o certo é uma voz própria, treinada, declarada como
sintética. Registro isso como recomendação, não como parecer jurídico.

## 4. Memória — estado medido hoje

### Honcho

- Contêineres: deriver, API, database, redis — todos de pé; `/health` ok.
- Banco: **10 documentos**, **304 mensagens**.
- Embedding configurado: `gemini-embedding-2`, **1536 dimensões**.
- Deriver: **429 até ~14h depois do erro** — e o erro é de **geração de texto**
  (`gemini-3.8-flash`, 20 requisições por dia no plano grátis), **não** de
  embedding. Já corrigi essa conclusão antes; vale repetir porque muda o
  diagnóstico: trocar o embedding não devolve o deriver.
- Último log: limpeza de fila normal (deletou 18 e 2 itens). Sem erro novo.

### gbrain

- Engine **pglite**; embedding `google:gemini-embedding-2`, **1536** também.
- Está funcionando: acabei de gravar a página da Samira Fernandes.
- Aviso real: **24 páginas ainda não foram varridas** para nomes de entidades —
  por isso busca por pessoa pode voltar vazia. Correção (grátis, sem modelo):
  `gbrain extract --stale --catch-up --source-id default`.

### Conclusão honesta sobre "usar o embedding local"

| sistema | pode trocar para o qwen local (1024)? |
|---|---|
| Honcho | **sim**, com reindexação — e com 10 documentos/304 mensagens agora é barato |
| gbrain | **sim**, está vazio o bastante para reindexar barato (24 páginas) |

Mas: **o deriver do Honcho continuaria parado**, porque o que falta é texto, não
vetor. Para destravar o deriver sem Gemini, a troca necessária é
`*_MODEL_CONFIG__TRANSPORT=openai` + `OPENAI_BASE_URL` apontando para um modelo
de conversa local — e **não temos nenhum modelo de conversa instalado** no
Ollama (só `lfm3-audio`, que é voz, e `qwen3-embedding`).

Então a ordem certa é: **baixar um modelo de conversa pequeno no Ollama** →
apontar o Honcho para ele por transporte OpenAI → deixar o Gemini só para
embedding (ou trocar o embedding também, com reindexação).

## Não verificado

- Valor real do crédito do TikTok na conta do Fabricio.
- Se o `qwen3-embedding:0.6b` tem qualidade suficiente em português para
  substituir o Gemini (não medido).
- Licença/estado do `postiz-cheap`.
- Se o gbrain aceita transporte Ollama para embedding (a config atual usa
  `google:`; precisa trocar o provedor e reindexar).
