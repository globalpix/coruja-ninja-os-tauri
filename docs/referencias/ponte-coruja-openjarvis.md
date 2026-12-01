# Ponte Coruja: OpenJarvis falando com o nosso cérebro

**Estado: funcionando (medido em 2026-12-01 03h10).**

## O que foi feito

1. Clone oficial em `/home/fabri/coruja-jarvis-upstream` (commit `ac4feda`, 30/11).
2. Ambiente Python instalado com `uv sync --frozen` (exit 0).
3. `~/.openjarvis/config.toml` apontado para o adaptador OpenAI:
   ```
   [engine]
   default = "vllm"          # é só o nome do adaptador /v1 da OpenAI
   [engine.vllm]
   host = "http://127.0.0.1:8645"
   [intelligence]
   default_model = "deepseek-v4.1-flash"
   ```
4. `tools/ponte.sh` — ponte local de ~60 linhas que:
   - fala com o OpenCode Go (assinatura), não com o portal Nous (sem crédito);
   - adiciona o header `x-opencode-session` que o upstream exige;
   - responde `/v1/models` localmente (o upstream não tem esse endpoint, e o
     OpenJarvis usa ele no health check);
   - remove `content-encoding` ao repassar, senão o cliente tenta descomprimir
     duas vezes (`httpx.DecodingError`).

## Prova

```
$ jarvis ask -e vllm -m deepseek-v4.1-flash "Em uma frase: quem e a Major?"
Não tenho nenhuma informação sobre quem seja "a Major" — não há nada no meu
contexto ou memória sobre essa pessoa/personagem...
```
Exit 0, resposta real do modelo. Ou seja: o agente do OpenJarvis usa o nosso
cérebro.

## O que ainda NÃO está feito

- A janela: `npm install` do frontend exige Node >= 22.22 (a máquina tem 26 por
  padrão, mas o projeto fixa 20.19). Rodando com Node 26.
- Nada de harness/cota/kanban dentro dele (é código nosso, ainda inexistente).
- Sem voz: wake word e TTS do OpenJarvis não foram testados.

## Como subir

```
cd /home/fabri/coruja-jarvis && { ./tools/ponte.sh & } ;      # porta 8645
cd /home/fabri/coruja-jarvis-upstream && .venv/bin/jarvis ask -e vllm -m deepseek-v4.1-flash "oi"
```

`shortcut: um único upstream fixo em BASE, troque por env var quando houver mais de um.`
