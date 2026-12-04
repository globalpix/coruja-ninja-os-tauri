# EGM — Layout do painel (barra de ícones, chat, terminal, painel direito)

Planejado em 2026-12-01, a partir da descrição literal do Fabricio.
Método EGM: elefante escreve, peixinho dourado cego revisa o artefato pronto.

> **Paleta atualizada em 03/12/2026:** o painel não usa mais "Mono Contrast"
> (preto/branco) e sim o verde `#02110b` / `#3ecf8e` — ver
> `docs/DECISOES-2026-12-03-DESIGN-E-LOGIN.md` e `DESIGN.md`. Onde este
> documento diz "Mono Contrast", leia "os tokens do painel"; o argumento
> (tokens próprios, sem shadcn/Tailwind) não mudou.

## O que o Fabricio descreveu, na ordem

1. **Sidebar de ícones à esquerda** — estreito, só ícones.
2. **Sidebar um pouco maior** logo depois — a navegação com nome.
3. **Parte grande no meio** — o chat de texto, com informações.
4. **Terminal embaixo do chat** — dentro da mesma coluna do meio.
5. **À direita**, algumas coisas (a definir depois).

Isso é o arranjo do VS Code: activity bar → primary sidebar → editor → panel →
auxiliary sidebar. Cinco colunas. Não é um layout de dashboard.

## Referências que o Fabricio mandou usar

| Referência | O que aproveitar | O que **não** copiar |
|---|---|---|
| **VS Code** | activity bar, painel inferior, densidade, atalhos | cores e densidade baixa de contraste |
| **Skill `hallmark`** | variedade de resultados, não repetir o mesmo layout | depende de skill externa; não instalar sem revisar |
| **Skill `impeccable`** | crítica de design, hierarquia, tipografia | idem |
| **MCP do 21st.dev** | componentes reais em vez de inventar | **é shadcn + Tailwind**; nosso CSS é um arquivo só |

## A decisão de design que vem antes do código

O 21st.dev entrega componentes **shadcn/Tailwind**. O painel hoje é **um arquivo
de CSS com tokens Mono Contrast**. Misturar os dois significa:

- trazer Tailwind inteiro (dependência grande, e o CSS deixa de ser legível);
- os componentes virem com a paleta deles, brigando com Mono Contrast.

**Decisão**: usar o 21st.dev como **referência visual e de estrutura**
(proporções, espaçamento, estados), e **não** instalar os componentes.
Se um componente específico for indispensável, ele é reescrito com os nossos
tokens — a mesma lógica já usada no painel.

## Estrutura, com medidas

```
┌──────┬────────────┬──────────────────────────────┬────────────┐
│ 64px │   240px    │           flexível            │  280px     │
│icons │ nav+labels │  chat (topo) + terminal (baixo)│ contexto  │
└──────┴────────────┴──────────────────────────────┴────────────┘
```

- **64 px**: alvo de 48 px com margem — cabe o foco de 3 px sem cortar.
- **240 px**: rótulos escritos, nunca só ícone.
- **280 px**: auxiliar, colapsável. Fecha com um botão de 48 px.
- Colunas laterais **colapsam** e o estado fica salvo; teclado tem que bastar.

## Acessibilidade — os pontos que o layout novo pode quebrar

1. **Ordem de tabulação.** Cinco colunas convidam a ordem errada. A ordem
   precisa ser: barra de ícones → navegação → conteúdo → terminal → auxiliar.
2. **Landmarks.** Cada coluna vira `<nav>`, `<main>`, `<complementary>` com
   rótulo. Sem isso, o leitor de tela não sabe pular entre as regiões.
3. **Atalhos de região.** VS Code usa Ctrl+1/2/3. Aqui: um atalho por coluna
   para mover o foco, documentado na tela.
4. **Terminal embaixo tem que ter contraste próprio.** Terminal costuma usar
   cinza baixo; Mono Contrast exige 21:1 no texto principal.
5. **Redimensionar com teclado.** Quem não usa mouse precisa ajustar a altura do
   terminal sem arrastar divisória.
6. **Rolar dentro de rolar.** Chat rolável dentro de coluna rolável é armadilha
   de teclado. Só uma região rola por vez.

## O que o peixinho dourado vai ter que responder

1. Se o chat e o terminal dividem a coluna do meio, qual rola? (a resposta muda
   toda a ergonomia)
2. Com o iPhone, cinco colunas não cabem: qual coluna some primeiro, e como o
   usuário recupera ela?
3. O terminal embaixo do chat é o terminal do Hermes ou um eco de log? Se for
   terminal de verdade, é acesso a shell na máquina e muda a conversa de
   segurança inteira.

## Ordem de execução

1. Estrutura de 5 colunas com landmarks e ordem de tabulação correta
2. Terminal embaixo (primeiro como leitura de log; shell depois, com decisão)
3. Coluna direita (conteúdo a definir com o Fabricio)
4. Colapso e persistência de estado
5. Revisão do peixinho dourado e medição no autoteste

## Referência adicional (2026-12-01, 15:40): Omarchy, do DHH

Sistema operacional do DHH (base Arch) que o Fabricio quer como inspiração.
O que interessa dele para o painel:

- **Tema único e opinativo.** Omarchy não oferece dez temas: escolhe um bom e
  deixa consistente. Casa direto com Mono Contrast — um tema, aplicado em tudo.
- **Atalhos de teclado como cidadão de primeira classe.** Toda ação tem tecla,
  e as teclas aparecem na tela. É exatamente o que um usuário de baixa visão
  precisa: não depender de procura visual.
- **Poucas superfícies, bem feitas.** Em vez de muitos painéis, poucos com papel
  claro. No nosso caso: cinco colunas, não quinze.
- **Aparência "terminal-first"** — tipografia densa, bordas visíveis, nada de
  sombra ou gradiente. É a mesma régua que já adotamos.

**O que não copiar:** a frieza de produto de terminal puro. O painel é para o
Fabricio usar todo dia, então precisa de rótulo escrito e de mensagem humana,
não de erro cru de programa.
