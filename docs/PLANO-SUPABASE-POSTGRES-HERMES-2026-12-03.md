# Hermes + Postgres do Supabase — análise e plano

Data: 2026-12-03 · Card: t_3d9dd887 · Status: **aguardando senha do banco e decisão**

## 1. Qual banco o Hermes usa de fato (verificado)

| Camada | O que é | Onde vive | Suporta Postgres? |
|---|---|---|---|
| Núcleo do Hermes (sessões, kanban, cron, FTS) | SQLite `state.db` | `~/.hermes/state.db` (480 MB) | **Não.** O pacote só tem `persistence/sqlite/`. Não existe `DATABASE_URL`. |
| Memória (Honcho) | API HTTP + Postgres 15 + Redis | Docker `honcho-stack`, `127.0.0.1:8000`, DB 65 MB | **Sim, nativo** (`DB_CONNECTION_URI`, `DB_SCHEMA`, `DB_POOLER_MODE`) |
| Segundo cérebro (gbrain) | pglite local | `~/.gbrain/brain.pglite` | Sim (integração oficial `--supabase`), trabalho separado |

Conclusão: "tirar do Docker local" alcança a **memória (Honcho)** e o **gbrain**. O núcleo do Hermes continua SQLite — isso não é configurável.

## 2. O Honcho suporta Postgres remoto? (verificado no código da imagem)

`src/config.py → class DBSettings`:

- `DB_CONNECTION_URI` — URI do Postgres.
- `DB_SCHEMA` (default `public`) — roda tudo num schema próprio; `migrations/env.py` faz `CREATE SCHEMA IF NOT EXISTS`.
- `DB_POOLER_MODE` = `session|transaction|statement` (default `session`) — feito exatamente para poolers (Supabase).
- Migrations rodam sozinhas no boot do container (`docker/entrypoint.sh` → `scripts/provision_db.py` → alembic), 47 revisões.
- Extensões: `vector` é obrigatória (`CREATE EXTENSION IF NOT EXISTS vector`); `pg_trgm`/`btree_gin` são opcionais com aviso.

Ou seja: apontar o banco para o Supabase é **2 linhas** no `docker-compose.yml` (nada de código novo).

## 3. Estado do projeto Supabase (verificado via API)

`pyzlldjnnhfynsencfzh` — Coruja Ninja OS, `ACTIVE_HEALTHY`, Postgres **17.12**, região **sa-east-1** (São Paulo).

- Tabelas existentes: `perfis`, `mensagens`, `audios`, `achados` (0 linhas, RLS ligado).
- Extensões: `vector` 0.8.2, `pg_trgm`, `btree_gin` **disponíveis mas não instaladas**.
- Honcho usa nomes em inglês (`peers`, `sessions`, `messages`, `documents`) → **sem colisão** com as tabelas do Coruja. Ainda assim, usar `DB_SCHEMA=honcho` isola de vez.

## 4. Latência e rede (medido)

- Pooler `aws-0-sa-east-1.pooler.supabase.com:5432` → **11–15 ms** de connect (3 amostras: 13.1 / 11.8 / 23.5 ms). Google como referência: 70 ms.
- **`*.supabase.co` não resolve nesta WSL** (`db.` e `api.` → *No address associated with hostname*), enquanto `*.pooler.supabase.com` resolve normal. Não é firewall: é DNS. Por isso a conexão **tem** que ser pelo pooler, modo `session` (porta 5432), que é justamente a string "Connection pooling" do dashboard.
- Efeito colateral: cada query da memória passa a custar ~10–20 ms de rede em vez de ~1 ms local. Aceitável para memória, mas o Honcho faz várias por turno — o ganho é "dados na nuvem", não velocidade.

## 5. Custo e risco (docs oficiais, hoje)

- Free: **500 MB** de banco (temos 65 MB), 2 projetos ativos, **pausa após 1 semana sem atividade**, **sem backup automático**, disco fixo 2 GB (read-only em 95%).
- Pro: US$ 25/mês → sem pausa, backup diário de 7 dias.
- Risco real: no free, se o projeto pausar (semana sem uso) a memória para até alguém acordar o projeto pelo dashboard; e não há backup gerenciado — o backup tem que ser nosso (`pg_dump` agendado).

## 6. Backup (feito)

`~/honcho-stack/backups/honcho-local-20261203-1134.dump` — 23 MB, `pg_dump -Fc`, íntegro.

## 7. Migração de dados — o detalhe chato

Local: PG **15.20**, `vector` **0.8.7**. Supabase: PG **17.12**, `vector` **0.8.2**.
Restore direto de dump 15→17 com extensão mais nova → mais velha é o ponto frágil.
Caminho seguro: deixar o alembic criar o schema novo no Supabase e copiar só os **dados** (2 workspaces, 9 peers, 76 sessions, 1246 messages, 1673 documents).
Caminho barato: começar a memória vazia e perder o histórico — o backup acima permite voltar atrás.

## 8. Plano proposto (não executado)

1. `DB_SCHEMA=honcho`, `DB_POOLER_MODE=session`, `DB_CONNECTION_URI` = string do pooler (senha do projeto).
2. Subir `honcho-api` e `honcho-deriver` apontando para o Supabase → alembic cria o schema.
3. Conferir `/health` e uma chamada real de memória pelo Hermes.
4. Copiar os dados (ou começar vazio, decisão do Fabricio).
5. Rodar as duas stacks em paralelo uma semana, com o local como fallback (`git`-style: troca de uma linha).
6. Só então parar o container `honcho-database-1`.

## 9. Bloqueios

1. **Senha do banco do projeto** não está em lugar nenhum da máquina. Precisa vir do dashboard (Settings → Database) ou autorização para resetá-la pela Management API.
2. Decidir: migrar o histórico (passo 7) ou começar memória limpa.
3. Aceitar o risco do free tier: memória para se o projeto pausar; sem backup gerenciado.
