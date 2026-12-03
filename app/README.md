# Mission Control — painel acessível do Coruja

Protótipo funcional em **Next.js 16.4.6** (versão estável) que lê o estado real da máquina.

## Rodar

```bash
cd app
npm install
npm run build
npm run start      # http://127.0.0.1:3900
```

## O que ele mostra

- **Serviços**: Honcho (contêineres Docker), gbrain (systemd, porta 3131) e cofre
  (pendências de git no Obsidian). Cada um com estado `funcionando`, `atenção` ou
  `quebrado` — sempre escrito, nunca só cor.
- **Tarefas**: os cards do Kanban (`coruja-interface`), no máximo 12, com ação por
  tarefa: **Parar** (encerra o agente e trava o card) ou **Retomar** (devolve o card
  para a fila).
- **Parar tudo**: em dois passos, com Escape para cancelar. A prévia lista as tarefas
  que seriam paradas; o segundo clique encerra os agentes de verdade
  (`hermes kanban reclaim` = SIGTERM, depois SIGKILL) e trava as tarefas para não
  voltarem. Gateway, painel e serviços continuam no ar.

## Acessibilidade (tudo medido pelo `autoteste.py`)

| Critério | Meta | Medido |
|---|---|---|
| Contraste de texto | AAA (7:1 normal, 4.5:1 grande) | 53 textos, 0 abaixo |
| Alvo de clique | 44×44 px mínimo | 0 alvos pequenos |
| Foco visível | contorno ≥ 3 px | regra presente em `button:focus` |
| Região viva para leitor de trama | ≥ 1 | 3 |
| Idioma | `pt-BR` | ok |
| Zoom | não bloqueado | `user-scalable=yes` |

Rode o teste:

```bash
cd app
python3 autoteste.py
```

Ele usa o Chromium que o Hermes já tem instalado, via CDP. Não baixa nada.

## Login (Supabase)

O painel pede conta. Duas variáveis ligam o login; **sem elas** ele segue em modo
local, sem porteiro, como era antes:

```bash
cp .env.example .env.local   # e preencha:
# NEXT_PUBLIC_SUPABASE_URL=
# NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

- `middleware.ts` valida a sessão no servidor (`getUser`, não `getSession`) e manda
  quem não entrou para `/entrar`; `/sair` derruba a sessão.
- `/entrar` é formulário comum (funciona sem JavaScript): e-mail e senha, erro em
  português, `role="alert"`.
- Quem cria conta é o administrador — cadastro aberto fica desligado.
- Cada conta enxerga só as próprias linhas: política `dono` (`auth.uid()`) nas
  tabelas e o perfil criado por gatilho em `supabase/migrations`.

Prova sem navegador (sobe o Supabase local, uma conta de teste e o painel na 3902):

```bash
supabase start
bash test/login-e2e.sh http://127.0.0.1:3902 alice@teste.local senha-forte-123
```

## Decisões

- **Sem Tailwind, sem biblioteca de componentes.** O CSS é um arquivo só, com tokens
  nomeados. Menos dependência = menos superfície de ataque e CSS previsível para o
  leitor de tela.
- **Versões fixas e estáveis**: Next 16.4.6, React 19.3.1. Nada de canary/nightly.
- **`npm audit`: 0 vulnerabilidades** no momento da instalação.
- **Dados lidos por `execFile` com array de argumentos**, nunca por string de shell:
  não há entrada do usuário chegando em comando.
- **Cabeçalhos de segurança** em todas as rotas: `nosniff`, `no-referrer`,
  `X-Frame-Options: DENY`.

## Limitações conhecidas

- **Parar** interrompe o agente imediatamente: o trabalho em andamento naquela tarefa
  é perdido (não há checkpoint).
- Parar tudo só alcança tarefas do quadro do painel; o gateway e os serviços ficam no ar.
- O painel escuta só em `127.0.0.1`: não é exposto na rede.

## Teste do "parar" de verdade

```bash
python3 app/test/parar.test.py
```

Isola um quadro temporário, registra um processo `sleep` como worker de uma tarefa e
confere que o painel o encerra e trava o card — depois que **Retomar** devolve o card
para a fila. Nenhuma tarefa real é tocada.
