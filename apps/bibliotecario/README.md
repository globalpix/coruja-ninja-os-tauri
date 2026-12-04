# bibliotecario

**Trabalho:** ser a boca e os olhos do segundo cérebro. Ler o cofre inteiro, dizer
onde está cada coisa e escrever — **só quando pedido**.

## Fonte da verdade: o cofre

| Camada | Guarda | Fonte da verdade? |
|---|---|---|
| Cofre (Obsidian, `/mnt/c/Users/fabri/SegundoCerebro`) | notas em texto | **sim** |
| gbrain (índice vetorial, porta 3131) | derivado do cofre | não |

O gbrain é reimportável a partir do cofre (tempo não medido); o cofre, não. Toda
escrita acontece em arquivo `.md` no cofre. O índice é consequência.

## Dois modos de escrita (do brief, item 4)

1. **Caixa de entrada** — o padrão: a nota vai para a caixa e o Fabricio decide
   depois. É o modo seguro.
2. **Escrita direta** — só quando ele pedir explicitamente ("anota em tal lugar").

Nenhum dos dois sobrescreve nota existente sem mostrar o que vai mudar antes.

## Regras

- Toda resposta em pt-BR, curta, com o **caminho do arquivo** que foi lido/escrito.
- Nunca ler credencial, `.env`, token nem chave do cofre para "resumir".
- Nota nova tem frontmatter com data; nada de nota sem data.
- `01_Projetos/` é para resultado com prazo — o resto não entra ali.

## Não é trabalho deste app

- Memória de conversa (Honcho) e estado de trabalho (Kanban) — camadas separadas,
  não fundir.
- Voz: o bibliotecário devolve texto; quem fala é o painel com o VoiceStudio.

## Estado

Sem código ainda. Decisão pendente: usar o **MCP do gbrain** (testado em 2026-12-03:
`list_pages` e `whoami` respondem) ou chamar o CLI `gbrain`. O MCP ganha se o app
rodar como processo de longa duração; o CLI ganha se for script de uma vez. Fica
para o card deste app, com a medição dos dois.
