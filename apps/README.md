# apps/ — os programas do Coruja

Cada pasta em `apps/` é **um programa**, com um trabalho só. Regra da casa:
**uma fonte de verdade por dado** (ver `docs/MEMORIA-UNICA-HARNESSES-2026-12-03.md`).

| App | Trabalho | Fonte da verdade que ele lê |
|---|---|---|
| `harness-adapter/` | descobrir e monitorar os harnesses da máquina (Hermes, Claude Code, Codex, OpenCode, Crush) | o PATH e o `--version` de cada binário |
| `kanban/` | ler o quadro do Hermes e executar *parar* / *retomar* | a CLI `hermes kanban` (o `kanban.db` é detalhe interno) |
| `bibliotecario/` | ler e escrever no segundo cérebro | o cofre (Obsidian) |

## Regras de convivência

1. **Nada de estado escondido.** Quem precisa de dado de outro app pede por arquivo
   ou HTTP local; não importa o módulo do vizinho.
2. **Contrato antes de código.** Cada app tem um `README.md` com o contrato. Se o
   contrato não fecha, o código não começa (método EGM).
3. **Porta declarada no README**, nunca sorteada.
4. **O que é medido é mostrado; o que não é, aparece como desconhecido** — vale para
   cota de harness, estado de serviço e versão.

## O que ainda está na raiz (e por quê)

| Pasta | O que é | Por que não mudou |
|---|---|---|
| `app/` | Mission Control (Next.js, porta 3901), o painel desenhado | `app/coruja-painel.service` (systemd) e caminhos nos docs apontam para `app/`; mover exige card próprio, com o serviço e os caminhos juntos |
| `mobile/` | app Expo de teste | idem: caminhos de build e `app.json` |
| `painel/` | protótipo antigo em Python (`parada.py`) | é o que o `app/` substituiu; sai quando o `app/` cobrir tudo |
| `supabase/` | migrations e funções | ferramenta, não app |
| `tools/` | scripts soltos de apoio | não é programa com contrato |

Mover `app/` e `mobile/` para `apps/` é uma mudança mecânica, mas mexe em serviço
rodando e em arquivos que outros cards estão editando ao mesmo tempo. Fica para um
card só disso.
