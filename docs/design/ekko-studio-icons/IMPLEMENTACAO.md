# Plano de aplicação — ícones e Design System no Ekko Studio

Escopo: `/home/fabri/coruja-ninja-os/ekko-studio-source/packages/client/src/`.
Este é um mapa de implementação baseado no código-fonte e nos SVGs locais; não
é uma afirmação de que os ícones já foram aplicados ou validados visualmente.

## Base existente

- Ícones fornecidos: `docs/design/ekko-studio-icons/ekko-{agent,chat,device,file,kanban,memory,settings,terminal,voice,workflow}.svg`.
- Tokens/estilos existentes: `styles/variables.scss`, `styles/global.scss`,
  `styles/theme-appearance.ts`, `styles/theme.ts` e `styles/_theme-surfaces.scss`.
- Navegação principal dinâmica: `utils/navigation-entries.ts`,
  `stores/navigation.ts`, `components/layout/NavigationEntryIcon.vue`.

## Arquivos Vue prioritários

| Prioridade | Arquivo | Alteração prevista |
|---|---|---|
| P0 | `components/layout/StudioNavigationRail.vue` | Aplicar o mapa de ícones às entradas da navegação; refletir ativo/inativo e manter nome acessível/rótulo conforme comportamento atual. |
| P0 | `components/layout/NavigationEntryIcon.vue` | Resolver novos ícones para entradas padrão sem quebrar ícones de plugins e fallback atual. |
| P0 | `utils/navigation-entries.ts` | Associar cada id/entrada à chave do ícone correspondente; conferir lista real antes de mapear. |
| P0 | `components/layout/AppSidebar.vue` | Revisar ícones da navegação lateral expandida/colapsada e consistência com o rail. |
| P1 | `components/layout/NavigationSettingsModal.vue` | Usar os mesmos ícones e estados na configuração/preview da navegação. |
| P1 | `components/layout/MobileNavigationDrawer.vue` | Reutiliza o rail; verificar abertura/fechamento e dimensões em viewport estreita. |
| P1 | `components/layout/HermesConfigSidebar.vue`, `EkkoConfigSidebar.vue`, `CodingAgentConfigSidebar.vue` | Harmonizar ícones de subnavegação (MCP, skills, memória, settings, presets) apenas se essas áreas fizerem parte do escopo visual aprovado. |
| P1 | `components/layout/ThemeAppearanceEditor.vue`, `views/hermes/ThemeView.vue` | Ajustar controles/painel para tokens do Design System, se a intenção inclui tema completo, não só ícones. |
| P2 | `components/layout/PageHeader.vue`, `PageSidebarNav.vue`, `SidebarAccountControls.vue`, `HeaderActionOverflow.vue` | Auditar ações e ícones auxiliares para coerência; não substituir indiscriminadamente ícones funcionais. |

P0 é o mínimo para aplicar os ícones à navegação global. P1/P2 só devem ser
incluídos se o pedido abranger também subnavegação, configurações ou toda a
interface. Os nomes são caminhos relativos a `packages/client/src/`.

## Componentes/infraestrutura a considerar

- Destino provável dos SVGs: um diretório de assets do cliente (confirmar padrão
  vigente no repo antes de copiar); não editar os originais em `docs/design`.
- Se forem importados como SVG, verificar o pipeline atual do Vite e o uso de
  `currentColor`; os SVGs atuais incluem partes com cores fixas que podem não
  respeitar tema/contraste sem adaptação deliberada.
- `PluginNavigationIcon.vue` e `components/common/PluginIcon.vue` são caminhos
  existentes de ícones customizados: preservar compatibilidade e fallback.
- Design System: mapear valores aprovados para tokens em `styles/variables.scss`
  ou mecanismo de tema existente, e aplicar via SCSS/estilos compartilhados em
  vez de duplicar estilos em cada `.vue`. Não sobrescrever o sistema de temas
  dinâmicos sem validar sua relação com os presets e customizações do Studio.

## Critérios de aceitação para a implementação posterior

1. Navegação padrão continua funcional, com ícones corretos para cada entrada;
   plugins e entradas desconhecidas preservam fallback.
2. Ícones ativos/inativos são distinguíveis sem depender apenas da cor e mantêm
   rótulos/nome acessível. Não criar controles sem rótulo acessível.
3. Não há SVG quebrado, import inválido, erro de console, clipping ou layout
   quebrado na navegação desktop e drawer móvel.
4. Tema claro/escuro e tema personalizado continuam funcionando; cores fixas dos
   SVGs não podem reduzir contraste ou contradizer estado sem decisão explícita.
5. Rodar testes/lint/build apropriados do pacote client e registrar os comandos e
   resultados reais.
6. Revisão visual no Ekko Studio: estados ativo/inativo, rail, sidebar expandida,
   configurações de navegação, tema claro/escuro/personalizado e viewport móvel.
   Inspeção apenas de código não substitui essa etapa visual.

## Limite desta documentação

O inventário acima foi feito por leitura do repositório. A tarefa não alterou
componentes nem tokens; a mudança visual precisa ser implementada e conferida
no Ekko Studio com acesso visual antes de ser considerada concluída.
