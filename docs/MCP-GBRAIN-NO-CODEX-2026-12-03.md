# gbrain no Codex (Desktop e CLI) — 2026-12-03

Card: `t_ba746b81`. Objetivo: Codex Desktop (Windows) lendo o cofre Obsidian pelo gbrain.

## Estado: feito e medido

O caminho **não** precisou de portproxy nem de mudar o bind do gbrain.

O `gbrain serve` escuta em `127.0.0.1:3131` dentro do WSL e o WSL2 já encaminha
`localhost` do Windows para esse loopback (`localhostForwarding`, ligado por padrão).

Medições (03/12, com `curl.exe` do Windows, de dentro de `/mnt/c`):

| Teste | Resultado |
|---|---|
| `GET http://127.0.0.1:3131/mcp` a partir do Windows | `405` (servidor responde — alcançável) |
| `POST initialize` com o bearer token | `200` + `serverInfo: gbrain 0.60.781.0` |
| `tools/list` | `153` ferramentas |
| `tools/call search "Coruja Ninja OS"` | 3 páginas do source `segundo-cerebro` (ex.: `01_projetos/coruja-ninja-os-ferramentas-de-video-por-codigo`) |
| `curl` para o IP do WSL (`172.23.204.11:3131`) | `000` — o IP do WSL não serve; usar `localhost` |

Conclusão: o Windows chega no gbrain pelo `localhost`. Nada de portproxy.

## Configuração (já aplicada nos dois lados)

Windows: `C:\Users\fabri\.codex\config.toml`
WSL: `/home/fabri/.codex/config.toml`

```toml
[mcp_servers.gbrain]
url = "http://127.0.0.1:3131/mcp"
http_headers = { Authorization = "Bearer gbrain_ac3d47fa0aa765d63dcefb3dc70c091cf32d445639d94e043d66225a2d69d022" }
startup_timeout_sec = 15
tool_timeout_sec = 60
```

Token = `/home/fabri/.gbrain/tokens/codex.token`. Se o token mudar, atualizar as duas configs.

No WSL, `codex mcp list` mostra: `gbrain enabled / Bearer token`.

## Como usar

1. Fechar e abrir o Codex Desktop (ele lê o `config.toml` na inicialização).
2. Pedir em linguagem natural: "busque no meu cérebro o que tenho sobre Coruja Ninja OS".
3. As ferramentas aparecem com prefixo do servidor (`gbrain` → `search`, `get_page`, `list_pages`...).

## Limites conhecidos

- **Busca degradada**: no teste, o embedding do Gemini deu timeout (`embed_timeout`) e a
  busca caiu para palavra-chave (`vector_enabled: false`). Funciona, mas busca semântica
  fica pior. Diagnóstico: `gbrain doctor --json`. Não corrigido neste card.
- **Honcho**: `127.0.0.1:8000/mcp` responde `404` — não há endpoint MCP na API. Segunda
  etapa: subir o servidor MCP do Honcho (stdio) e registrar como servidor `stdio` no Codex.
  O bloco no fim do config do Windows (`# >>> codex-honcho (honcho mcp) >>>`) é só um
  marcador de comentário, sem configuração — não quebra nada.
- **Dependência**: o gbrain precisa estar de pé (`systemctl --user status gbrain.service`).
  Se o WSL reiniciar, o localhostForwarding volta sozinho na próxima subida do serviço.
