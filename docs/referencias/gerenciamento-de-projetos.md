> **Nome do projeto**: Coruja Ninja OS. Repositório:
> https://github.com/globalpix/coruja-ninja-os (renomeado em 2026-12-01;
> o endereço antigo `coruja-jarvis` redireciona).

# Gerenciamento de projetos: o que já existe, e o OpenProject

Pesquisado em 2026-12-01.

## 1. Já existe plugin de projetos para o Hermes Desktop?

**Não achei nenhum.** A doc oficial (`llms.txt`) lista Git Worktrees, Context
Files, Webhooks (incluindo GitHub), Checkpoints — e **nenhum plugin de
gerenciamento de projetos ou painel GitHub**.

O que existe é o **Projetos nativo** (já mapeado em
`projetos-hermes-vs-codex.md`): pasta(s) + git + worktree + menu no estilo
GitHub Desktop. Falta vincular a repositório remoto e o painel de commit.

## 2. OpenProject — o que ele é de verdade

Medido: `github.com/opf/openproject`, **GPL-3.0**, escrito em **Ruby**,
17.793 estrelas, versão **17.8.3** (19/nov/2026). É software maduro: 30 milhões
de downloads, 425 contribuidores, 331 releases.

O que ele tem: planejamento clássico, ágil e híbrido; Gantt; Kanban; Scrum;
SAFe; linha de base; rastreio de tempo e custo; wiki, fórum, notícias; reuniões
com ata; e **API REST HATEOAS**.

Preço: a **edição Community é grátis, para sempre, com usuários e projetos
ilimitados**, auto-hospedada (confirmado no site deles). Edições pagas existem
para recursos corporativos.

Instalação: **Docker Compose** (recomendado) ou contêiner único. Limitação
declarada na doc do Docker: **não integra repositórios de código dentro do
OpenProject** — para isso é preciso a instalação por pacote.

## 3. Comparação honesta com o que o Hermes já tem

| | Hermes nativo | OpenProject |
|---|---|---|
| Pasta/repo como projeto | sim | não é esse o modelo |
| Kanban | sim (`/kanban`) | sim, com mais |
| Gantt / linha de base / custo | não | sim |
| Ata de reunião, wiki | não | sim |
| API para o agente ler e escrever | RPC do gateway | REST HATEOAS |
| Custo | zero | zero (Community) |
| Peso | já instalado | um servidor Ruby + Postgres |

## 4. O ponto que decide

O OpenProject é **outro sistema**, com outra interface. Integrá-lo "dentro" do
Hermes não é encaixar uma tela: é ou (a) embutir a interface web dele num painel
do desktop, ou (b) ler e escrever pela API dele por meio do agente.

A opção (b) é a barata e a que combina com o resto: o agente conversa com a API
REST e o painel do Coruja mostra o que importa em alto contraste. A interface
completa do OpenProject fica no navegador, para quando ele quiser o Gantt.

A opção (a) é possível (painel que carrega página web), mas colocar uma interface
de baixo contraste, cheia de tabelas, dentro de um app de alto contraste **piora**
a acessibilidade — que é justamente o motivo do projeto.

## 5. Recomendação

1. **Agora**: usar o **Kanban e os Projetos nativos** do Hermes. Zero instalação.
2. **Depois**: subir o OpenProject em Docker e ligar por **API**, não por tela.
3. **Se** o Fabricio quiser Gantt, custo e ata de reunião — aí sim vale o
   OpenProject, porque não temos isso e não vamos reescrever em Rust.

## 6. Alternativa que ele talvez prefira

Leantime (`v3.17.0`, AGPL-3.0, PHP, 12k estrelas) é descrito pelos próprios
autores como construído **em torno de TDAH, dislexia e autismo**. Isso é
diretamente relevante ao Coruja. Não testei, mas está registrado como
candidato a avaliar antes de fechar o OpenProject.

## Não verificado

- Se o OpenProject roda bem em Docker no WSL desta máquina (não instalei).
- Se a API dele permite criar/atualizar itens de trabalho com token simples.
- Qualidade real do Leantime.
- Se existe plugin de terceiro de projetos para o Hermes fora do catálogo.
