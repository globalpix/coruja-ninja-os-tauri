# Projetos no Hermes Desktop × Projetos no Codex Desktop

Medido em 2026-12-01 lendo o código do desktop em
`~/.hermes/hermes-agent/apps/desktop` (não abri a janela; ele não está na frente
do PC). Nada aqui é impressão.

## O que o Hermes Desktop JÁ tem de projeto

Existe, e é mais completo do que eu esperava. Arquivo:
`src/store/projects.ts`, ~1700 linhas.

**Projeto = uma ou mais pastas.** Não é só um nome:

- `pickProjectFolder()` escolhe uma pasta; `pickProjectFolders()` escolhe
  **várias** e `addProjectFolders()` coloca todas no mesmo projeto. Ou seja: um
  projeto pode agrupar `coruja-jarvis`, `coruja-jarvis-upstream` e o que mais você
  quiser.
- `openFolderAsProject()` — atalho `⌘O` / comando "Open folder…": abre a pasta
  já como projeto, criando se não existir.
- O comentário no código diz que o menu do projeto foi **modelado nos GUIs de
  git**, citando GitHub Desktop e GitKraken: revelar no gerenciador de arquivos,
  copiar caminho, renomear, adicionar pasta, definir como ativo, remover da barra
  (sem apagar arquivo) e desfazer.
- Dois tipos de projeto: **explícitos** (você criou) e **automáticos** (o desktop
  descobre sozinho uma pasta que é repositório git e cria o projeto dela).

**Suporte a git de verdade**, no mesmo arquivo:

- lista de branches locais **e** de rastreamento remoto (`origin/…`), com a
  branch padrão do remoto (`origin/HEAD`) marcada para pré-selecionar;
- `BrowserWindow` de worktree: dá para abrir uma sessão numa **worktree** isolada
  da mesma branch (é o modo `-w` do agente, agora com UI);
- `desktopGit`/`desktopGitFor` — a camada que executa git no backend.

## O que ele NÃO tem (e o Codex tem)

Procurei "github" em `projects.ts` e no menu de projeto: **nenhuma ocorrência de
criar/clonar repositório, nem de vincular projeto a repositório remoto**.

Concretamente, no Hermes Desktop:

- **não existe "conectar ao GitHub"** — não há OAuth do GitHub no diálogo de
  projeto, nem campo de URL de repositório;
- **não existe clonar** a partir de um projeto na UI;
- **não existe painel de commit/push** — commit e push são **ação do agente**
  (ele roda `git` pelo terminal), não botão no app.

O que o Codex Desktop faz de diferente: vincular o projeto a um repositório, com
opção remota, e comitar pelo app. O Hermes faz isso **pela boca do agente**, não
pela interface.

## Por que isso é uma diferença pequena no Hermes

Como o projeto é **pasta(s) + git + agente**, "vincular ao GitHub" é só:

1. a pasta já é o clone (ou `git remote add origin …`);
2. o agente faz commit e push quando você manda.

Ou seja: **a funcionalidade existe, o botão não.** É exatamente o caso do plugin
de desktop: um painel que mostra o repositório do projeto, o estado (limpo,
alterado, à frente/atrás), e botões de commit e push. Tudo isso fala com o
`desktopGit` que já existe.

## O que eu NÃO verifiquei

- Se há OAuth do GitHub em outro lugar do app (só procurei em `projects.ts` e no
  menu do projeto).
- Como o Codex Desktop faz hoje (não abri; é documentação de terceiro).
- Se o painel de projeto aparece no modo remoto (o código tem caminhos
  `isDesktopFsRemoteMode` que sugerem suporte, mas não testei).
