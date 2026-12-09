---
type: estudo
projeto: coruja
data: 2026-12-03
status: pesquisa-concluida
pedido: Fabricio, 03/12/2026 — "comparar Axum, Actix, Rocket, Loco e Laravel Rust para o Coruja"
regra: honesto — o que foi medido esta medido; o que veio de fora esta marcado
---

# Frameworks web em Rust — algum deles serve o Coruja?

Cinco candidatos comparados em cinco eixos: maturidade, versao atual, auth/ORM/filas,
licenca e custo de migrar o painel Next que existe hoje. Nada do Coruja foi alterado.
Compilei os tres roteadores e medi o binario; gerei e subi um app Loco; compilei o
Laravel Rust como dependencia.

---

## Veredito curto

| Pergunta | Resposta |
|---|---|
| Algum deles deve substituir o Next do painel? | **Nao.** Nenhum problema do painel e de framework. |
| Qual e o padrao de facto para API em Rust hoje? | **Axum.** Loco e Laravel Rust (e tonic, tower-http) estao em cima dele. |
| Qual entrega mais pronto (auth, ORM, filas)? | **Loco** — os tres ja vem ligados e testados, Apache-2.0. O Laravel Rust promete mais, mas e beta. |
| Laravel Rust ja da para usar? | **Nao sem risco.** Beta publicado em 01/12/2026 — 2 dias de vida. |
| Rocket ainda vale? | **Nao para projeto novo.** 0.6 esta em release candidate desde 21/11. |
| Migrar algo agora? | **Nada.** |

---

## O que eu medi

Quatro dos cinco: tres hello-world e o app Loco completo, build `--release`, nesta
maquina (Rust 1.99.1, 16 nucleos, 3,9 GB livres). Binario "bruto" e depois de `strip`.

| Framework | Build | Binario | Depois do strip |
|---|---|---|---|
| axum 0.8.9 | 26 s | 1,7 MB | **1,2 MB** |
| actix-web 4.20.0 | 79 s | 6,2 MB | **4,2 MB** |
| rocket 0.5.2 | 62 s | 5,1 MB | **3,6 MB** |
| Loco 1.4.0 (app inteiro: SQLite + fila + auth + mailer) | 430 s | 25,9 MB | **19,4 MB** |

O numero do Loco nao e comparavel aos outros: ele ja vem com ORM, auth, fila,
mailer e CLI. Os tres primeiros sao so roteador. O app gerado subiu e respondeu
`/_ping` em **326 ms** (modo desenvolvimento, migracao rodando no boot).

**Laravel Rust nao entrou nessa tabela** porque medir o binario exige o esqueleto
proprio dele, que nao gerei. Medi outra coisa: o crate `laravel-rust` 0.1.5 como
dependencia compila nesta maquina — **13 min 31 s** de build a frio. Nao e o mesmo
tipo de medida (nao e um app), mas ja diz o custo de iterar nele. A propria Laravel
publicou 3 min de build a frio no Laravel Cloud; aqui deu 4,5x isso.

**O que isso quer dizer de verdade:** o tamanho do hello-world nao decide nada.
Assim que qualquer um deles ganha banco de dados e login, todos convergem para a
casa das dezenas de MB. A diferenca real nao e o byte final, e quantas pecas voce
precisa montar e manter.

---

## Versao, licenca, maturidade

Conferido em 03/12/2026 nas fontes (crates.io, GitHub, site oficial).

| Framework | Versao | Publicada | Licenca | Situacao |
|---|---|---|---|---|
| axum | 0.8.9 | 2026-04-14 | MIT | Padrao do ecossistema Tokio; ainda 0.x (mudanca quebra em minor) |
| actix-web | 4.20.0 | 2026-11-17 | MIT ou Apache-2.0 | 4 anos sem major quebrar; pilha HTTP propria, fora do Tower |
| rocket | 0.5.2 estavel / 0.6.0-rc.1 | 2026-10-23 / 2026-11-21 | MIT ou Apache-2.0 | Ficou ~2,5 anos sem release (05/2024 a 10/2026) |
| Loco | 1.4.0 | 2026-11-30 | **Apache-2.0** | 1.0 estavel em 07/2026; "Rails em Rust", por cima do Axum |
| Laravel Rust | 0.1.5 (a que compilei) | 2026-12-01 | **MIT** | Beta oficial da Laravel; estavel prometido em 6-8 semanas |

---

## Auth, ORM e filas: o que vem na caixa

| | Auth | ORM | Filas / jobs |
|---|---|---|---|
| axum | nao; `axum-login` 0.19 + `tower-sessions` | nao; `sqlx`, `SeaORM` 2.0 ou `Diesel` | nao; `apalis` 1.0 (Redis/Postgres/SQLite) |
| actix-web | sessao/cookie first-party, sem login pronto | nao; os mesmos tres | nao; `apalis` |
| rocket | request guards; sem crate de login maduro | `rocket_db_pools` (pool, sem ORM) | nao |
| Loco | **JWT + API key embutidos** | **SeaORM 2.0 + migracoes** | **Redis/Postgres/SQLite, com prioridade, retry e cron** |
| Laravel Rust | **login, registro, verificacao, policies, OAuth** | **ORM tipado, migracoes, seed** | **filas, workflows duraveis, scheduler, broadcast** |

Traduzindo: Axum, Actix e Rocket sao roteadores — o resto e decisao sua. Loco e
Laravel Rust sao pilhas completas.

---

## Custo de migrar o painel Next atual

O que existe hoje, medido no repositorio:

- 2.340 linhas de TypeScript no app, das quais **379** sao as rotas de API (6 rotas).
- A interface e React 19 dentro do Next 16.4.6 — **ela nao mudaria** numa migracao.
- **Zero banco de dados, zero login, zero fila.** O painel le o Kanban e o estado do
  sistema chamando o CLI do Hermes, le o cofre e roda um script Python de
  transcricao. As tres rotas pesadas sao proxy (`major` -> API do Hermes, `voz` ->
  whisper, `link` -> classificacao).
- Roda como servico systemd no WSL, exposto por tunel. Nao ha Vercel no caminho.

Ou seja: **um dos cinco eixos pedidos — auth, ORM, filas — simplesmente nao existe
no painel.** Comparar frameworks por ele e comparar o que o Coruja nao usa. Sobram
maturidade, versao e licenca, que qualquer framework do ecossistema entrega.

Migrar custaria reescrever ~380 linhas de rotas em Rust (fetch -> reqwest,
`execFile` -> `tokio::process`, JSON -> serde), mais trocar o servico, o proxy do
tunel e o build do PWA. Estimativa honesta: 1 a 2 dias de trabalho meu, e a partir
dai toda mudanca no painel passa a custar compilacao — 26 a 79 s nos hello-world,
430 s no app Loco, 13 min no Laravel Rust — em vez de recarga instantanea.

**O ganho medido nesse caminho: zero.** As duas rotas que o Fabricio sente na pele
esperam **~29 s** (um turno do agente) e **~35 s** (whisper no CPU). Esses tempos
sao do modelo e do audio, nao do framework. Trocar de linguagem nao tira um segundo.

---

## Onde Rust ganharia — e nao e aqui

O unico ganho real continua sendo o mesmo que o estudo do Go registrou
(`docs/LARAVEL-RUST-GO-2026-12-03.md`): **binario unico**. Um `.exe` que o usuario
cego abre com dois cliques vale mais que pedir para instalar Node ou Docker. Isso
so importa quando existir um produto servindo gente de fora, e esse produto ainda
nao foi escolhido.

Se esse dia chegar, a ordem de teste e:

1. **Axum** — o padrao; todo o resto (Loco, Laravel Rust, tonic, tower-http) esta
   em cima dele. Aprender Axum nao e tempo perdido.
2. **Loco** — se a pressa for maior que o controle: auth, ORM e fila prontos, Apache-2.0.
3. **Laravel Rust** — a proposta mais completa (filas, workflows duraveis, Inertia),
   MIT, mas beta de 2 dias e sem Blade. Esperar a 1.0.
4. **Actix** — so com um benchmark real que prove necessidade. Fora do Tower.
5. **Rocket** — fora. Cadencia lenta e 0.6 ainda RC.

---

## Risco honesto

1. **Terceira linguagem.** O Coruja ja tem TypeScript e Python. Rust seria a
   terceira, num projeto mantido por uma pessoa que nao programa e por mim.
2. **Tempo de compilacao domina o ciclo.** Cada ajuste paga de 30 s a 13 min antes
   de rodar. Para iteracao com agente, isso e imposto.
3. **Beta e 0.x.** Axum ainda e 0.x (quebra em minor); Laravel Rust tem 2 dias de
   vida; Rocket tem RC no ar. So Actix e Loco tem major estavel.
4. **Os numeros de binario sao de hello-world** (Loco e a excecao: app inteiro).
   Nao escrevi nenhuma rota de negocio em nenhum dos cinco; quem decidir por tamanho
   precisa medir o app de verdade.

---

## Decisao

**Nao migrar. Nao adotar agora.** O painel fica em Next. O teste fica registrado
como prova de que os cinco compilam nesta maquina e de que o Loco roda de verdade,
nao como convite.

**Reabrir esta avaliacao quando acontecer uma destas tres:**

- existir um produto do Coruja com backend proprio servindo gente de fora;
- for preciso entregar um executavel unico para o usuario final;
- Laravel Rust chegar a 1.0 (ou o Loco virar a escolha obvia por uso).

**Se reabrir, comece pelo Axum** — pelo ecossistema, nao pela velocidade. **E
lembre do estudo anterior: o Go ja provou o caminho nesta maquina com menos
friccao.** Rust so se pagar quando o ganho for de seguranca de memoria ou de
distribuicao, e nenhum dos dois e problema do Coruja hoje.

---

## Reproduzir

Probes fora do repositorio, em `~/.hermes/cache/scratch/rustfw/`:
`medir.sh` (axum), `medir2.sh` (actix, rocket), `locoapp/` (app gerado por
`loco new -n locoapp --db sqlite --bg queue-sqlite --assets none`) e `lvrust/`
(crate `laravel-rust` como dependencia).
