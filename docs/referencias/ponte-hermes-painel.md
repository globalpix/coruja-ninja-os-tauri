# Ponte entre o painel do Coruja e o Hermes (o HUD)

Levantado em 2026-12-01, com medição nesta máquina. Objetivo: o painel é nosso
(interface), a máquina por trás é o Hermes. Como as duas coisas conversam.

## 1. O que o Hermes já tem, e o que dá para ler

Medido agora, não de memória.

| Fonte | Onde | O que tem | Serve ao painel? |
|---|---|---|---|
| **Kanban** | `~/.hermes/kanban.db` | `tasks` (13 hoje, todas `done`), `task_runs`, `task_events`, `task_comments`, `task_links`, `task_attachments` | **sim** — cartão de tarefas em andamento, prioridade, falhas |
| **Projetos** | `~/.hermes/projects.db` | `projects`, `project_folders`, `discovered_repos` | **sim** — cartão de projetos ativos |
| **Cron** | `~/.hermes/cron/jobs.json` + `executions.db` | jobs, última execução, status, erro | **sim** — cartão de rotinas e "quebrado/atenção" |
| **Sessões** | `~/.hermes/state.db` (46 tabelas) | `sessions`, `messages`, `session_model_usage`, `worker_executions` | parcial — histórico, custo, última conversa |
| **Serviços** | `hermes status` | gateway, cron, kanban, plugins | **sim** — saúde do próprio Hermes |

Tudo isso é **SQLite legível a qualquer momento**. Não precisa de API, não precisa
de agente. É a maior descoberta desta pesquisa: o painel pode ler direto.

## 2. O que o painel NÃO pode fazer por SQLite

- **Executar comando** (seção 5). Isso é `hermes chat` / `-z`, e é o caminho caro
  e lento.
- **Falar** com um agente vivo (a Major em execução). Não há barramento de eventos
  público; o que existe é o gateway de mensagens.
- **Receber notificação em tempo real** de tarefa terminando. Não há socket para
  terceiros; há logs, e há cron.

## 3. As três pontes possíveis (da mais barata à mais cara)

**Ponte A — leitura direta do estado (recomendada para o MVP).**
O painel lê `kanban.db`, `projects.db`, `cron/jobs.json` e `hermes status` em modo
somente leitura (`?mode=ro`). Atualiza a cada N segundos ou quando o Fabricio
pergunta. **Sem gastar token, sem depender de agente.**

- Custo: uma linha de SQLite por cartão.
- Risco: schema muda quando o Hermes atualiza → o painel precisa falhar como
  **desconhecido**, não como ok (regra da seção 3, RF-3.14).
- Isto já entrega: projetos, tarefas, rotinas, saúde.

**Ponte B — comando (para pedir, não para mostrar).**
Quando ele fala "cria uma tarefa" ou "roda o diagnóstico", o painel chama
`hermes -z "<prompt>"` (ou `hermes kanban`) e lê a saída. É a seção 5.
- Custo: um turno de modelo por comando. É o único lugar onde gasto API faz
  sentido, porque é ele pedindo.

**Ponte C — o agente vivo (fase 2).**
Um processo do Hermes com gateway aberto, e o painel falando com ele como se
fosse mais um canal (tipo Telegram). É o que permite "Major, e aí?" dentro do
painel com resposta do mesmo cérebro que já responde no celular.
- Custo: alto; precisa de um canal local e de cuidado para não abrir dois
  gateways no mesmo perfil.

## 4. A parte que você descreveu e que ainda não existe

Você quer o **microfone no meio do painel**, como um celular, apertar e falar, e
também dizer "Major" e ela escutar. Isso é a interface — não é Hermes.

O caminho realista:

1. **Painel = nosso** (janela). Ele desenha, ele recebe o clique do microfone.
2. **Captura de voz = local**, no painel, não no Hermes.
3. **Transcrição = local** (faster-whisper, já instalado, roda offline).
4. **Resposta = Hermes** (Ponte B no MVP, Ponte C na fase 2).
5. **Voz de volta = VoiceStudio** (o clone da Major, que já funciona).

Ou seja: o painel é um **controle remoto de voz do Hermes**, não um segundo
agente. Ele não pensa; ele pergunta e mostra.

## 5. O que descobri que muda o desenho

- O Hermes **já tem** um board de tarefas (`hermes kanban`) e um cron com estado.
  Não faz sentido o Coruja inventar outro kanban: ele é o **HUD** de cima. Regra:
  uma fonte de verdade por dado, e a tarefa mora no kanban do Hermes.
- `hermes status` já é o atestado de saúde do próprio Hermes — ou seja, o cartão
  "Major" da seção 3 pode ler isso em vez de reinventar a checagem.
- `hermes pause` / `hermes resume` existem: é o "parar tudo" da seção 9, pronto.

## 6. O que eu NÃO verifiquei

- MEDIDO: `hermes status` leva **7,4 s** aqui. Ou seja, ele **não** cabe no
  orçamento de 1 s do painel. O painel não pode chamar `hermes status` na
  abertura; tem que ler o estado direto (Ponte A) e deixar o `status` só para o
  comando "diagnóstico completo".
- Se o `state.db` pode ser lido com o gateway rodando sem travar (SQLite em modo
  leitura costuma poder, mas não testei escrita concorrente).
- Se existe algum endpoint HTTP local do gateway que evite subir um processo por
  comando.
- Se o schema do kanban é estável entre versões (não li o código de migração).
