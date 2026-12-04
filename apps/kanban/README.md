# kanban

**Trabalho:** ser a única porta entre o Coruja e o quadro de tarefas do Hermes —
listar cards e executar duas ações: **parar** e **retomar**.

A tarefa **mora** no kanban do Hermes. Este app não tem banco próprio, não cria
quadro paralelo e não copia estado: ele pergunta e obedece.

## Interface: a CLI do Hermes, não o banco

O contrato é o comando, não o SQLite. `~/.hermes/kanban.db` é detalhe interno e o
schema não é garantia entre versões.

```
hermes kanban --board <board> ls --json          # lista
hermes kanban --board <board> reclaim <id> --reason "<motivo>"   # SIGTERM, depois SIGKILL
hermes kanban --board <board> block <id> "<motivo>"              # trava o card
hermes kanban --board <board> unblock <id> --reason "<motivo>"   # devolve à fila
```

Ordem importa ao parar: `reclaim` **e depois** `block`. Só `reclaim` faz o dispatcher
reenviar a tarefa no minuto seguinte — foi medido, não é teoria. Retomar é só
`unblock`: o card volta para a fila e o dispatcher o pega na passagem seguinte; não
há segundo comando.

**Medido em 2026-12-03:** a CLI **recusa** rodar dentro de um worker do Kanban
(`kanban: delegate_task child contexts cannot mutate Kanban tasks or boards`), até
para `ls`. Ou seja: este app tem que rodar **fora** de um card — como serviço, do
mesmo jeito que o painel roda hoje. O painel (systemd, fora do worker) respondeu
`/api/painel` em **4,3 s** com tudo junto (docker + systemctl + git + kanban); o
`ls` sozinho é uma fração disso e ainda não foi medido isolado.

## Saída

```json
[{ "id": "t_e111717b", "titulo": "Monorepo...", "status": "running" }]
```

Sem tradução de status, sem campo derivado. Quem desenha é o painel.

## Não é trabalho deste app

- Desenhar (painel).
- Decidir o que fazer com a tarefa (é do agente que trabalha nela).
- Escrever no banco direto.

## Estado

O código vive hoje em `app/lib/painel.ts` (`leTarefas`, `executaAcao`) e em três
rotas: `app/app/api/painel/route.ts` (leitura), `app/app/api/painel/acao/route.ts`
(parar/retomar um card) e `app/app/api/parar/route.ts` (parar tudo). Quando este app
existir, o painel fica só com o desenho e passa a chamar a mesma função por HTTP
local — nada muda no comportamento, só o endereço.
Porta: **não definida ainda**; declarar aqui antes de subir.
