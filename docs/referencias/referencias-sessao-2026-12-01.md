# Referências e ideias registradas — sessão 2026-12-01 (madrugada)

Consolidado do que o Fabricio ditou por áudio nesta sessão. Cada item marcado
com o que está **medido** e o que está só **anotado**.

## 1. Sandeco — pessoa a seguir

- Autor brasileiro, criador do plugin **REVERSAL** para Hermes (engenharia
  reversa) e do **Craft Anything** (que usa a engenharia reversa).
- Pedido: instalar o plugin, marcar ele como **pessoa** no segundo cérebro
  (Obsidian + gbrain) e ir catalogando as referências dele.
- Pendente: achar o repositório oficial (nome exato e licença) antes de instalar.
  **Não instalar plugin de terceiro sem revisar** — mesma regra do Hermes Mod.

## 2. Engenharia reversa como método de projeto

A ideia: usar o método do REVERSAL para analisar os front-ends e harnesses
alheios (OpenJarvis, Orca, OpenBot, DeepSeek Harness, Hermes HUD), extrair as
funcionalidades boas e escrever um **PRD** nosso.

Isso conversa com o que já foi feito aqui: `hermes-mod-testado.md`,
`frontends-alternativos-hermes.md` e `projetos-hermes-vs-codex.md` são, na
prática, o começo desse PRD.

## 3. Aplicativo nativo em Rust ou Zig

- Um app leve no Windows, falando com a API do Hermes, para o que o desktop não
  faz: som antes da janela, atalho global, bandeja, abertura instantânea.
- Fabricio citou que gosta do Zig pela velocidade, mas apontou o problema de
  vazamento de memória e que o Rust resolve isso. Observação honesta: os dois
  são seguros em memória — o Zig exige disciplina manual do programador e não
  tem a mesma checagem em tempo de compilação que o Rust. A escolha prática vai
  depender de biblioteca pronta para Windows (áudio, bandeja, notificação).
- Anotado como **depois** do painel web funcionar.

## 4. Sequência declarada do projeto

1. **Hermes** como interação (o que está funcionando hoje).
2. **Painel próprio** sobre a API Server (em andamento — API já ligada).
3. **App nativo** (Rust/Zig) para voz e bandeja.
4. **Alpine Linux** bootável, com a interface de alto contraste — o sonho do
   "SO agêntico". Alpine pesa pouquíssimo e é rápido; é a escolha certa para
   isso quando chegar a hora.

## 5. Pessoas e ferramentas para o segundo cérebro

- **Sandeco** (plugin REVERSAL).
- **joeynyc** (Hermes HUD UI, 1.867★) — já mapeado.
- **outsourc-e** (hermes-workspace), **JPeetz** (Hermes Studio) — candidatos.

## 6. Pencil MCP — diagnóstico

Medido em 2026-12-01:

- **Não está no Hermes**: `hermes mcp list` mostra só supabase, context7,
  prisma-postgres, treg, gbrain.
- **Está no VS Code**: o registro existe em
  `AppData/Roaming/Code/User/globalStorage/state.vscdb`, chave
  `mcp.config.usrlocal.pencil`, com `serverName: pencil` e a descrição
  "editor for .pen design files (web/mobile apps and websites)… read, generate
  and validate designs". Os `.pen` são criptografados e só acessíveis pelas
  ferramentas do MCP.
- O Claude Desktop está com `mcpServers: {}` — vazio.

**Causa provável do "não funciona"**: o servidor MCP do Pencil provavelmente
executa o aplicativo Pencil (é assim que ele lê/gera `.pen`), e ele foi
desinstalado. Sem o app, o servidor não sobe.

**O que fazer**: reinstalar o aplicativo Pencil; depois, se quisermos usar pelo
Hermes (e não só pelo VS Code), registrar o mesmo comando na config de MCP do
Hermes. Não fiz nenhuma das duas coisas — não instalei nada.

## Não verificado

- Repositório oficial do REVERSAL/Craft Anything e licença.
- Comando exato que o Pencil MCP usa para subir.
- Se o Pencil roda no Windows fora do VS Code.
