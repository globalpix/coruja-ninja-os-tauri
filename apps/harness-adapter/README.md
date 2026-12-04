# harness-adapter

**Trabalho:** descobrir quais harnesses existem na máquina e dizer o estado de cada
um — versão, se atualizou, qual LLM usa e, **só quando é medido**, a cota.

Contrato completo em `docs/referencias/harnesses.md`. Este arquivo resume o que o
código tem que cumprir.

## Entrada

Nada. Ele varre uma lista fixa de nomes (`hermes`, `claude`, `codex`, `opencode`,
`crush`) no `PATH` e roda `--version`.

**Carga** = uma execução do app. Dois gatilhos: o painel chama ao abrir (orçamento
de 1 s) e um timer de 5 min chama de novo.

## Saída

Um arquivo só: `~/.coruja/harnesses.json` (o arquivo ainda não existe; é este o
contrato). Exemplo ilustrativo — os valores são fictícios:

```json
{
  "gerado_em": "2026-12-03T12:00:00-03:00",
  "harnesses": [
    {
      "nome": "hermes",
      "caminho": "/home/fabri/.local/bin/hermes",
      "versao": "0.23.6",
      "estado": "ok",
      "motivo": null,
      "llm": "deepseek-v4.1-flash",
      "cota": null,
      "medido_em": "2026-12-03T12:00:00-03:00",
      "anterior": { "versao": "0.23.5", "medido_em": "2026-12-02T09:00:00-03:00" }
    }
  ]
}
```

- `estado`: `ok` · `quebrado` (existe e não responde) · `ausente` (não está no PATH).
- `motivo`: texto quando `estado` não é `ok`; `null` quando é.
- Em `ausente`, `caminho`, `versao`, `llm` e `cota` são `null`.
- `cota`: `null` enquanto não houver medição. Hoje só o Hermes mede (`hermes usage`),
  e ele **não** cabe no orçamento de 1 s — fica para o diagnóstico completo.
  **Nunca número inventado.**
- `llm`: vem de `hermes status` (medido: 7,4 s, não cabe na abertura) ou de config
  não-sensível do harness. Sem medição, `null` — `--version` não informa modelo.
- `anterior`: última medição conhecida, para o painel mostrar "atualizar
  disponível" sem esperar. `null` na primeira carga.
- Harness que falha **não some da lista**: entra como `quebrado` com o motivo.

## Regras que valem mais que a funcionalidade

- Carga 1 = descoberta (varre tudo e grava). Cargas seguintes = verificação
  (compara com `anterior` e mostra o antigo na hora).
- Orçamento do painel: **1 s**. `hermes status` leva 7,4 s medidos — só no
  diagnóstico completo.
- Não ler `auth.json`, `config.toml` de credencial nem `opencode.db` para "tirar
  cota". Não há comando padronizado de cota fora do Hermes, e ler credencial é
  risco sem ganho.

## Não é trabalho deste app

- Desenhar cartão (é do painel).
- Falar com o Hermes para perguntar qualquer outra coisa.
- Instalar ou atualizar harness nenhum — só **avisar** que há atualização.

## Estado

Sem código ainda. Contrato primeiro; o código nasce com teste do formato do JSON.
