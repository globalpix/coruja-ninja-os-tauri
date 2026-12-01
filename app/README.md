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
- **Tarefas**: os cards do Kanban (`coruja-interface`), no máximo 12.
- **Parar tudo**: em dois passos, com Escape para cancelar. É protótipo de tela:
  não encerra processo nenhum, e a própria página diz isso.

## Acessibilidade (tudo medido pelo `autoteste.py`)

| Critério | Meta | Medido |
|---|---|---|
| Contraste de texto | AAA (7:1 normal, 4.5:1 grande) | 38 textos, 0 abaixo |
| Alvo de clique | 44×44 px mínimo | 0 alvos pequenos |
| Foco visível | contorno ≥ 3 px | regra presente em `button:focus` |
| Região viva para leitor de trama | ≥ 1 | 2 |
| Idioma | `pt-BR` | ok |
| Zoom | não bloqueado | `user-scalable=yes` |

Rode o teste:

```bash
cd app
python3 autoteste.py
```

Ele usa o Chromium que o Hermes já tem instalado, via CDP. Não baixa nada.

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

- O botão **Parar tudo** não para nada de verdade — é tela, não integração.
- A lista de tarefas é somente leitura; não há ação por tarefa ainda.
- O painel escuta só em `127.0.0.1`: não é exposto na rede.
