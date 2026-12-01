# Harnesses na máquina — descoberta e monitoramento

Requisito do Fabricio (2026-12-01): **na primeira carga**, o painel descobre quais
harnesses existem na máquina; **nas cargas seguintes**, só verifica o status de
cada um — precisa atualizar, como está a cota (semanal, 5 horas) e qual LLM está
usando. Primeira etapa integra só o Hermes; os outros vêm depois.

## 1. Medido nesta máquina (2026-12-01)

| Harness | Binário | Versão | Config / credencial |
|---|---|---|---|
| Hermes Agent | `hermes` | (em uso) | `~/.hermes/config.yaml` |
| Claude Code | `~/.local/bin/claude` | **2.1.318** | `~/.claude/`, `~/.claude.json` |
| Codex CLI | `mise shims/codex` | **0.166.0** | `~/.codex/config.toml` (provider `vercel`, `model_provider`, hooks) |
| OpenCode | `~/.local/bin/opencode` | **2.4.3** | `~/.local/share/opencode/opencode.db` |
| Crush | `mise shims/crush` | **0.100.0** | (não inspecionado) |
| Harness² (plugin) | — | plugin do Hermes | `~/.hermes/plugins/harness2` |

Não achados: `agy`, `kimi`, `cursor`, `gemini`, `aider`.

## 2. O levantamento da versão é barato

Cada um responde `--version` em menos de 1 s. Isso permite a primeira carga sem
gastar token: descobrir harness = **existir no PATH + responder a versão**.

## 3. Cota: o que é real e o que é enfeite

- **Hermes**: `hermes usage` dá cota de verdade, em três janelas. Medido agora:
  rolling window **99% restante** (reset em 4h17), semanal **86%** (reset em
  5d22h), mensal **43%**. Leva ~2 s.
- **Claude Code / Codex / OpenCode / Crush**: **não há comando padronizado de cota**
  que eu tenha verificado. O que existe é o estado de autenticação na config de
  cada um (`auth.json`, `config.toml`, `opencode.db`), e mesmo assim a leitura é
  frágil e pode expor credencial.
- Regra que cai disso: **cota só é mostrada quando é medida.** Para os harnesses
  sem medição, o cartão mostra `cota: desconhecida` — nunca um número inventado.
  Isso é a mesma regra de verdade da seção 2.

## 4. Qual LLM está usando, por harness

| Harness | Como saber | Confiável? |
|---|---|---|
| Hermes | `hermes status` (mostra modelo e provider) | sim, mas **7,4 s** (não cabe no painel; ler `config.yaml`) |
| Codex | `~/.codex/config.toml` → `model_provider` + tabela `model_providers` | sim para o provider; o **modelo** pode vir por flag/`-m` |
| Claude Code | `~/.claude.json` (+ env `ANTHROPIC_MODEL`) | parcial |
| OpenCode | `opencode.db` / config local | parcial |
| Crush | config própria | não verificado |

## 5. Desenho da primeira carga (o que o Fabricio pediu)

**Carga 1 (descoberta):**
1. Varre uma lista fixa de nomes de harness + o PATH.
2. Para cada um que responde, grava um registro: nome, caminho, versão, data/hora.
3. Escreve tudo em **um JSON** (`~/.coruja/harnesses.json`), que é o que o painel lê.
4. O que não responde entra como **quebrado** com motivo, não some da lista.

**Cargas seguintes (verificação):**
1. Lê o JSON (instantâneo) e mostra o estado antigo imediatamente.
2. Em paralelo, confere versão de novo e vê se mudou ("atualizar disponível").
3. Cota só do que se mede (Hermes, hoje).
4. Estado novo substitui o antigo **depois** de medido; enquanto mede, mostra o
   antigo com a hora ("visto há 2 min"), nunca fingindo que é agora.

Tempo alvo: JSON em < 100 ms; verificação completa em < 3 s, sem bloquear a tela.

## 6. O que NÃO verifiquei

- Se Claude Code, Codex, OpenCode e Crush têm algum endpoint local de cota (não li
  os fontes deles).
- Se `hermes usage` continua rápido com o gateway ocupado.
- Se o Codex mantém a versão em `mise` ou atualiza por fora (o `--version` vem do
  shim).
- Se vale a pena checar atualização de cada harness (cada um usa um gerenciador
  diferente: npm, mise, binário solto).
