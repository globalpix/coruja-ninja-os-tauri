---
type: estudo
projeto: coruja
data: 2026-12-03
status: pesquisa-concluida
pedido: Fabricio, 03/12/2026 — "avaliar se Laravel Rust ou Laravel Go cabem no futuro do Coruja"
regra: honesto — nao migrar nada agora, e separar o que medi do que me disseram
---

# Laravel Rust e Laravel Go — cabem no Coruja?

Um CRUD pequeno foi construido e rodado de verdade (Laravel Go). Nada do projeto foi
migrado ou alterado. Os numeros abaixo sairam desta maquina; o que nao medi esta marcado
como **nao verificado**.

---

## Veredito curto

| Pergunta | Resposta |
|---|---|
| Os dois existem? | **Sim.** Confirmado direto no GitHub, nao no video. |
| O Laravel Go funciona hoje? | **Sim.** Instala com um comando, builda e roda um CRUD completo. |
| O Laravel Rust funciona hoje? | **Provavelmente sim, mas nao testei.** Esta no crates.io; o esqueleto oficial depende de um workspaces privado. |
| Cabe no Coruja agora? | **Nao.** Nao existe problema no Coruja que Go ou Rust resolvam. |
| Cabe no futuro? | **Um cenario so:** quando houver um produto com backend proprio. E mesmo la, o Ganho e do Go — nao do Laravel Go. |
| Migrar algo? | **Nada.** |

---

## O que eu medi

Pronto para o teste: Go 1.27.3, Rust 1.99.1, Node 26.12.1, 889 GB livres. PostgreSQL nao
esta instalado — usei SQLite (o framework tem driver SQLite em Go puro, sem compilador C).

**Instalacao.** O caminho que a documentacao manda nao funciona. O `go.mod` do esqueleto
declara `github.com/laravel/go-framework`, mas o modulo de verdade se chama
`go.laravel.com` — o `go get` pelo nome da doc quebra com erro de modulo. Pelo nome certo:

```
go get go.laravel.com@v0.1.1     -> funcionou
```

O esqueleto oficial (`laravel/go`) tambem nao builda sozinho: depende de um workspace
(`laravel/omega-workspace`) que responde **404** — nao e publico. Ou seja: seguir a
documentacao ao pe da letra trava. Escrever a aplicacao na mao, usando o framework como
biblioteca, funciona.

**O CRUD.** 82 linhas de Go: uma tabela, criar, listar, ler, apagar e validacao.

| Medida | Valor |
|---|---|
| Build (incremental, com cache) | 2,8 s |
| Build (primeira vez, baixando dependencias) | ~15 s |
| Binario final | 51,7 MB, estatico |
| Tempo ate a primeira resposta (cold start) | 18 ms |
| Memoria residente (RSS) | 33,8 MB, 12 threads |
| Latencia p50 / p95 do GET | 1,12 ms / 1,33 ms |
| Teste funcional | criar 201, listar 200, ler 200, titulo vazio 422, apagar 200, id inexistente 404 |

A latencia e de um endpoint trivial com poucas linhas, medida por cima do `curl`: e um
piso, nao um benchmark.

**Duas fricoes que custam tempo de quem esta comecando:**

1. `migrate` recusa rodar e diz "The application is in production. Command cancelled."
   Sem `.env`, o padrao e producao. Precisa `APP_ENV=local`.
2. Toda escrita na pilha web devolve **419 Page Expired** (protecao CSRF). Isso esta
   *certo*: e o comportamento do Laravel. Para um CRUD de API, as rotas vao na pilha `API`.

---

## O que eu nao verifiquei

- **O ganho de "ordem de grandeza" sobre Laravel PHP.** Nao rodei a mesma aplicacao nos
  dois para comparar. O que medi nao diz nada sobre isso. Trate como propaganda ate alguem
  medir os dois lado a lado.
- **Laravel Rust.** Nao buildou nada. Sei que o crate `laravel-rust` esta publicado no
  crates.io (versao mais recente empacotada hoje), que o framework esta em v0.1.5 e que a
  doc dele diz, com essas palavras, que "uma copia isolada nao vai buildar ate voce mudar
  as dependencias".
- **Os posts do blog.** O card diz 01/12 e 02/12 assinados pelo Taylor Otwell. Nao reconferi
  o blog; conferi os repositorios, que e evidencia mais forte.
- **Goravel**, a alternativa da comunidade: 4.957 estrelas, desde 2021, ativo. Nao testei.

---

## Onde caberia no Coruja — e onde nao

**Painel (Next.js): nao.** Nenhum problema do painel e de runtime ou de latencia. Trocar de
linguagem nao conserta nada e custa meses.

**Assistente: nao.** O Coruja nao e um servico web. E voz local + Hermes. Go nao entra.

**Backend de produto: talvez, e so isso.** Se um dia existir um produto servindo gente de
fora, um binario unico tem uma vantagem que nao e performance: **distribuicao**. Mandar um
`.exe` de 52 MB para o Windows de um usuario cego e muito mais simples do que pedir que ele
instale Node ou Python. Essa e a vantagem real — e ela e do **Go**, nao do Laravel Go.

So que hoje nao existe esse produto. O estudo de renda de 03/12 mostra que a hipotese nem
foi escolhida, e que abrir MEI suspende o BPC. Nao ha backend para hospedar.

---

## O risco honesto

1. **Beta.** v0.1.1 no Go, v0.1.5 no Rust. A documentacao ja estava defasada em tres pontos
   no dia seguinte ao lancamento (nome do modulo, caminho de instalacao, existencia de tags).
2. **Esqueleto oficial inacessivel.** O repositorio de workspace que a doc manda clonar nao e
   publico. Quem nao sabe escrever a aplicacao na mao nao sai do lugar.
3. **Terceira linguagem.** O Coruja ja tem TypeScript e Python. Go ou Rust seria a terceira,
   num projeto de uma pessoa que nao programa.
4. **Ecossistema jovem.** O framework tem 15 dependencias diretas e nasceu em outubro.

---

## Decisao

**Nao migrar. Nao adotar agora.** O teste fica registrado como prova de que funciona, nao
como convite para usar.

**Reabrir esta avaliacao quando acontecer uma destas tres:**

- existir um produto do Coruja com backend proprio servindo gente de fora;
- Laravel Go chegar a v1.0, ou o Goravel (estavel desde 2021) virar a escolha obvia;
- aparecer a necessidade concreta de entregar um `.exe` unico para o usuario final.

**Se reabrir, comece pelo Go.** E o unico dos dois com caminho provado nesta maquina:
instala com um comando, SQLite sem compilador C, CRUD verde em 82 linhas. O Rust exige
toolchain propria, build muito mais lento e o mesmo problema de workspace.

---

## Reproduzir

O teste vive fora do repositorio, em `~/.hermes/cache/scratch/lg-probe/`
(`main.go` + `measure2.sh`). Nao foi para o Coruja de proposito: e descartavel.
