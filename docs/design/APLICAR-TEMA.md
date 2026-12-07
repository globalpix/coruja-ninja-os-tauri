# TEMA DE ACESSIBILIDADE — CORUJA NINJA OS / EKKO STUDIO

## Arquivo criado
`/home/fabri/coruja-ninja-os/docs/design/tema-acessibilidade.css`

## Especificações aplicadas

| Especificação | Valor |
|---|---|
| Fundo | #000000 (preto) |
| Superfície | #10151c |
| Texto | #ffffff (branco) |
| Primário | #7de3ff (ciano) |
| Ok | #5be07a (verde) |
| Border input | #ffffff (branco) |
| Largura do contorno input | 3px (entre 2 e 4px, conforme pedido) |
| Padding input | 12px (para respirar) |
| Raio borda input | 6px |
| Tipografia | Segoe UI |
| Glasmorfismo | Leve (backdrop-filter blur 10px, borda rgba 255,255,255,0.15) |
| Contraste | AAA (7:1 ou mais em todos os pares) |
| Redução de movimento | Respeita prefers-reduced-motion |

## Onde aplicar no código fonte do Ekko Studio

O código fonte está em `/home/fabri/coruja-ninja-os/ekko-studio-source/`.

### 1. Incluir o CSS
Adicionar `<link rel="stylesheet" href=".../tema-acessibilidade.css">` no `index.html` do cliente Vue, ou importar no `main.ts` / `App.vue`.

### 2. Aplicar classes nos componentes
Componentes Vue do cliente em `packages/client/src/components/`:
- `common/` — inputs, botões, ícones
- `layout/` — navegação, sidebar, header
- `hermes/` — painéis do Hermes
- `plugins/` — ícones de plugins

### 3. Componentes-chave para modificar primeiro (prioridade de acessibilidade)
- `components/common/PluginIcon.vue` — ícones de plugin
- `components/layout/NavigationEntryIcon.vue` — navegação
- `components/hermes/settings/` — configurações (muitos inputs)
- `components/common/FolderIcon.vue`, `ExternalLinkIcon.vue`, `ChevronRightIcon.vue`, `PinIcon.vue`, `BroomIcon.vue`, `StarIcon.vue`, `SessionTaskIcon.vue`

### 4. O que NÃO foi feito (precisa de acesso visual)
- Não foi possível editar arquivos .vue diretamente
- Não foi possível recompilar o projeto Vue/Vite
- Não foi possível verificar visualmente o resultado

## Próximos passos (usuário)
1. Aplicar o CSS no `index.html` ou `main.ts` do cliente Vue
2. Adicionar classes `glass`, `card`, `panel`, `button.primary`, etc. nos componentes
3. Verificar que todos os `input`, `textarea`, `select` têm a classe/input styles aplicados
4. Testar com Lupa do Windows em 200-400% de ampliação

## Servidor Ekko Studio
Rodando em http://172.23.204.11:8648 — login admin / 123456 (trocar a senha imediatamente)

## Pasta do Codex Desktop
Não foi possível verificar a pasta do Codex Desktop (Coruja Ninja OS Cloud / Coruja Ninja Cloud OS) no Windows — a busca excedeu o tempo. Se souber o caminho exato, me informe.