# MCPs de componentes/animação para Hermes (card t_09efba1e)

Data: 2026-12-03. Ambiente: WSL, Hermes profile `default` (unico profile instalado).

## Resultado em uma linha

Watermelon UI: **instalado e testado com chamada real**. 21st MCP: **endpoint e autenticacao
verificados**, instalacao travada porque exige a conta do Fabricio (chave de API ou consentimento
no navegador).

## 1. Watermelon UI

### Nome

O nome que chegou por voz foi "Watermallow". O produto real e **Watermelon UI**
(`watermelon.sh`), confirmado ao vivo: o catalogo responde e tem categoria
`animated-components`. Nao ha produto chamado "Watermallow".

### Endpoint (o do card estava errado)

- `https://ui.watermelon.sh/developers/mcp` e a **pagina de documentacao** (devolve HTML).
- O endpoint MCP real e `https://mcp.watermelon.sh/mcp` (Streamable HTTP, sem chave).
- Servidor: `watermelon-mcp` v2.0.0, protocolo `2025-06-18`.

### Instalado

```
hermes mcp add watermelon-ui --url https://mcp.watermelon.sh/mcp
```

Entrada gravada em `~/.hermes/config.yaml`:

```yaml
  watermelon-ui:
    url: https://mcp.watermelon.sh/mcp
    connect_timeout: 40.0
    enabled: true
```

### Ferramentas (8)

`search`, `get_component`, `get_inspiration`, `compose_page`, `list_categories`,
`catalog_summary`, `list_catalog_entries`, `get_catalog_entry`.
Todas de leitura (readOnlyHint=true), idempotentes.

### Cobertura de animacao: sim

`search(query, kinds=["animated-components"])` e um tipo proprio de entrada. Chamada real
(`search "animation"`, 6 resultados) devolveu, por exemplo, `activities-card` (spring + header 3D),
`command-search`, `continuous-pagination`, todos com `dependencies: ["motion/react", ...]` e
comando de instalacao `npx shadcn@latest add https://registry.watermelon.sh/r/<slug>.json`.

Logo nao precisa de alternativa para animacao.

### Teste real feito

- `hermes mcp test watermelon-ui` → conexao 1404 ms, 8 tools.
- `tools/call search {"query":"animation"}` → 6 entradas reais do catalogo.

### Detalhe operacional

O Cloudflare de `mcp.watermelon.sh` bloqueia clientes com assinatura de script
(python-urllib cru recebeu `403 Error 1010 browser_signature_banned`; curl com User-Agent de
navegador passou). O cliente do Hermes conecta normalmente, mas qualquer script futuro que
chame esse endpoint direto precisa mandar User-Agent de navegador.

## 2. 21st MCP (21st.dev)

### O que foi verificado

- `https://21st.dev/api/mcp`, protocolo `2025-06-18`, Streamable HTTP.
- Sem credencial: `401` com a mensagem oficial — "your API key is missing or was reset. Get a
  fresh key at https://21st.dev/mcp and update your MCP config (x-api-key / Bearer)".
- Aceita `x-api-key` **ou** `Authorization: Bearer`.
- Tambem expoe OAuth: `/.well-known/oauth-protected-resource/api/mcp` aponta para
  `https://clerk.21st.dev` (Clerk), com registro dinamico de cliente (DCR) e PKCE S256.
  Testado: o registro dinamico funciona e o `authorize` leva a
  `accounts.21st.dev/sign-in` -> `oauth-consent` -> callback `http://127.0.0.1:<porta>/callback`.
- **Device code nao serve**: o Clerk do 21st devolve o cliente registrado apenas com
  `authorization_code` + `refresh_token`, sem `urn:ietf:params:oauth:grant-type:device_code`.
  Portanto `hermes mcp login <nome> --flow device` vai falhar.

### Caminho A — chave de API (documentado pelo 21st)

1. Fabricio abre `https://21st.dev/mcp`, cria a chave.
2. Config:

```yaml
  21st:
    url: https://21st.dev/api/mcp
    headers:
      x-api-key: <CHAVE>
    enabled: true
```

3. Teste: `hermes mcp test 21st`.

### Caminho B — OAuth no navegador (sem digitar chave)

```
hermes mcp add 21st --url https://21st.dev/api/mcp --auth oauth
hermes mcp login 21st --flow browser
```

O Hermes imprime a URL; abrir no navegador do Windows (o WSL2 encaminha `127.0.0.1`), entrar na
conta 21st e clicar em autorizar. Melhor caminho para Fabricio (so clicar, nao digitar), mas
exige ele presente para o consentimento.

### O que trava

Nenhuma das duas rotas roda sem a conta dele. Nada foi instalado para o 21st — de proposito,
para nao deixar servidor habilitado sem autenticacao.

## 3. Fora do escopo deste card

- Instalacao no Codex CLI (opcional no card; nao feito).
- Skills de design propriamente ditas.
- Profile de agente de design: hoje so existe o profile `default`; quando o agente de design
  existir, o bloco `watermelon-ui` precisa ser copiado para o `config.yaml` dele.
