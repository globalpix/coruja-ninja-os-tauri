# Relatório autônomo — painel Mission Control

Registro do que foi feito sem supervisão, com a evidência medida e o que ficou
fora. Acrescente uma seção nova por sessão; não apague as anteriores.

## 2026-12-01 12:41 — barra lateral de navegação (feat/mission-control-next)

Feito:
- `app/app/BarraLateral.tsx`: barra lateral no estilo activity bar do VS Code,
  com ícones SVG na linguagem de `docs/design/icone-*.svg` (traço 2.5px,
  `currentColor`, cantos retos). Cada item tem rótulo escrito, alvo de 48px,
  `<nav aria-label>` e âncoras comuns — teclado, lupa e leitor funcionam sem JS.
  Coluna em tela larga; vira faixa horizontal abaixo de 900px (400% de zoom não
  cria rolagem horizontal). Em `forced-colors`, borda `CanvasText`.
- Link "Pular para o conteúdo" movido para o layout: continua sendo o primeiro
  foco da página, antes da navegação.
- Âncoras com destino focável: `#conversa`, `#servicos`, `#tarefas`
  (`tabIndex=-1`), depois estendidas para `#inicio`/`#sistema` na versão de 4 itens.
- `app/autoteste.py`: seção "Barra lateral de navegação" com 10 checagens —
  nome acessível, quantidade, rótulo escrito e visível, ícone presente, alvo
  >=44x44, contraste do ícone medido pelo `currentColor`, destino de cada âncora
  existindo no DOM, foco visível e barra antes do conteúdo na ordem de foco.

Medido (não estimado):
- Checkout limpo do commit `15a3a0e` em worktree separado: `npm run build` ok,
  `next start` na porta 3905, autoteste **25/25**; ícone em **21:1**; 49 textos
  checados, nenhum abaixo do mínimo.
- Produção (127.0.0.1:3900, o que o Fabricio usa): autoteste **41/41**, com as
  checagens da barra e as de `aria-current` passando.

Ressalvas honestas:
- `systemctl --user restart coruja-painel` foi **recusado** pelo gate de
  segurança do harness (modo de consulta única, sem ninguém para aprovar). O
  serviço acabou reiniciado pelo worker do Kanban no mesmo minuto e está ativo
  desde 12:31:06 servindo o build com a barra. Para reiniciar à mão:
  `systemctl --user restart coruja-painel`.
- **Colisão de agentes:** o card `t_1c810fa8` ("Mission Control Next.js: PR #17
  e ajustes finais") estava rodando no mesmo worktree. Ele absorveu minhas
  edições no commit `5dc10b5` (com o tema oficial Mono Contrast) e evoluiu a
  barra para 4 itens com `aria-current` em `99eea2f`. Nada foi sobrescrito por
  mim: parei de escrever ao detectar o worker e passei a verificar o que estava
  commitado.
- **Não verificado:** Lupa do Windows em 200% e 400%, NVDA/Narrator e
  `forced-colors` em Windows real. Não alegar conformidade WCAG completa.
