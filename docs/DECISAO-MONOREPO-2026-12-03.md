# Decisão: o repositório é um monorepo com `apps/`

Data: 2026-12-03 · Card: `t_e111717b`

## A decisão

O `coruja-ninja-os` passa a ter uma pasta `apps/`, e cada programa do Coruja mora
nela, com **um trabalho só** e um contrato escrito antes do código.

```
coruja-ninja-os/
├── apps/
│   ├── harness-adapter/   # descobre e monitora os harnesses da máquina
│   ├── kanban/            # a única porta para o quadro do Hermes
│   └── bibliotecario/     # lê e escreve no segundo cérebro
├── docs/                  # decisões, pesquisas e o cofre de referência
│   ├── spec/              # especificação por seção (1 acionamento, 2 abertura, 3 painel)
│   ├── design/            # tokens, ícones, tema
│   └── referencias/       # o que foi medido em cada ferramenta
├── app/                   # Mission Control (Next.js, 3901) — o painel
├── mobile/                # app Expo de teste
├── painel/                # protótipo antigo em Python
├── supabase/              # migrations e funções
└── tools/                 # scripts soltos
```

`docs/spec` **não mudou de lugar**: já estava onde devia. O que faltava era o lugar
dos programas.

## Por que `apps/` e não `packages/`

`packages/` é para código compartilhado por importação. Nada aqui é compartilhado
por importação: cada app é um processo que fala por arquivo ou HTTP local. Regra da
casa, uma fonte de verdade por dado — se dois apps importam o mesmo módulo, os dois
passam a decidir a mesma coisa, que é o que queremos evitar.

## As três fronteiras

| App | Trabalho | Não faz |
|---|---|---|
| `harness-adapter` | varre o PATH, roda `--version`, escreve `~/.coruja/harnesses.json` | não desenha, não instala, não lê credencial |
| `kanban` | lista cards e executa parar/retomar pela CLI do Hermes | não tem banco, não desenha, não decide |
| `bibliotecario` | lê o cofre, diz onde está, escreve quando pedido | não fala (quem fala é o painel), não lê segredo |

## O que NÃO foi movido, e por quê

`app/` (painel) e `mobile/` continuam na raiz. Mover é mecânico, mas:

- `app/coruja-painel.service` aponta para o caminho atual, e o serviço está **ativo**
  (verificado: `active`, escutando em 3901);
- os docs e o `proxy-web.py` citam `app/...`;
- há arquivos dessas pastas com alteração não commitada de outro trabalho no mesmo
  momento — mover agora é colisão garantida.

Isso é um card só dele: mover `app/` → `apps/painel`, `mobile/` → `apps/mobile`,
atualizar o `.service` e rodar `systemctl --user daemon-reload` com o painel de pé.

## Medido nesta sessão (2026-12-03)

| O que | Resultado |
|---|---|
| `hermes kanban ... ls --json` dentro de um worker | **recusado**: `delegate_task child contexts cannot mutate Kanban tasks or boards` |
| `GET /api/painel` (systemd, fora do worker) | **200 em 4,3 s**, com 4 serviços e a lista de tarefas |
| `hermes --version` | v0.23.6 (2026.9.24), stable |

Consequência de desenho: app que mexe em Kanban **não pode** ser chamado de dentro de
um card — roda como serviço, igual ao painel.

## O que não foi verificado

- Se `hermes kanban ls --json` sozinho cabe no orçamento de 1 s do painel (não medi
  isolado; medi o endpoint inteiro).
- Se o schema do `kanban.db` é estável entre versões — por isso o contrato é a CLI,
  não o banco.
- Se o MCP do gbrain aguenta uso concorrente com o `gbrain sync` do cofre.
