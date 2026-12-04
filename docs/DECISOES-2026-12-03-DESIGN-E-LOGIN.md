# Decisões fechadas — design Supabase e login com RLS (03/12/2026)

Origem: card `t_e12bdd15` ("liberar os travados"). Aprovação do Fabricio em 03/12.
Destino: `t_67925f19` (design) e `t_6036ddc3` (login). Este documento fecha as
decisões; a implementação é dos dois cards. O checklist da seção 4 é a lista de
trabalho deles.

Contrastes medidos aqui com a fórmula WCAG 2.x, valores reais (não estimados).

---

## 1. Paleta — fechada

| Papel | Token | Valor | Contraste |
|---|---|---|---|
| Fundo | `--bg` | `#02110b` | — |
| Superfície de cartão | `--surface` | `#02110b` (igual ao fundo; separa por borda, não por sombra) | — |
| Superfície 2 (hover, linha de log) | `--surface-2` | `#0a2419` | 1,18:1 sobre o fundo — degrau sutil; branco sobre ela rende 16,4:1 |
| Texto | `--text` | `#ffffff` | **19,31:1** (AAA) |
| Texto secundário | `--muted` | `#d6d6d6` | **13,29:1** (AAA) |
| Borda | `--border` | `#8c8c8c` | **5,74:1** (borda: mínimo 3:1) |
| Ação / navegação | `--primary` | `#3ecf8e` | **9,67:1** (AAA) |
| Realce, hover, foco de ação | `--accent` | `#5ef0a8` | **13,34:1** (AAA) |
| Texto sobre botão verde | — | `#02110b` | **9,67:1** |

Regras que vêm junto (não são decoração, são o que impede o painel de quebrar):

1. **Texto sobre verde nunca é branco.** Branco sobre `#3ecf8e` dá **2,0:1** —
   reprovado em qualquer nível. Botão preenchido = texto `#02110b`.
2. **Verde não é estado.** Verde significa ação e navegação. Os estados
   (ok / atenção / quebrado / desconhecido) continuam em **palavra escrita +
   forma de borda** (sólida / tracejada / dupla) e em branco. Senão o verde do
   botão passa a parecer "está tudo bem".
3. `#5ef0a8` sobre `#3ecf8e` dá 1,38:1: os dois verdes **nunca** encostam um no
   outro como texto e fundo. `#5ef0a8` é para hover/realce sobre o fundo escuro.
4. Nenhum par de texto abaixo de 7:1. A paleta anterior (preto puro, branco)
   tinha 21:1; a nova perde 1,7 ponto e continua AAA com folga.

## 2. Tipografia, forma e densidade — fechado

| Item | Antes | Depois |
|---|---|---|
| Fonte | Segoe UI | **Inter** via `next/font/google` (self-hosted no build), fallback `system-ui` |
| Raio | 6/8/12px e selo em pílula | **6px em tudo** que é componente: cartão, botão, campo, selo, foco |
| Escala de espaço | 6/12/16/32 | **8 pura**: 8 / 16 / 24 / 32 / 48 |
| Entre seções | 16px (`--md`) | **24px** dentro da seção, **32px** entre blocos maiores |
| Alvo de clique | 48px (`--alvo`) | **48px — não encolhe** |
| Ícones | traço 2,5 desenhado à mão | **Lucide**, traço 1,5; ativo = mesmo ícone **preenchido** |

**O que "-30%" significa.** Encolhe a *moldura*, não a letra:

- coluna lateral 15rem → **11rem** (−27%)
- padding vertical da janela 24px → **16px**
- vão entre cartões 16px → **8px**
- padding do cartão 16px (fica; 12px sai da escala de 8)
- ícone da navegação 1.75rem → **1.5rem**
- linha da lista do dashboard 6px → **4px** de padding vertical

**Tipografia de leitura não encolhe**: corpo 1.125rem (18px), título 1.75rem
(28px), rótulo 0.875rem (14px). Cortar 30% da letra daria corpo de 12,6px — a
18% de visão e com a lupa em 200%, isso é ilegível. A área total do painel cai
~30% com a moldura acima. **Se o Fabricio quiser a letra menor também, ele diz
uma frase e eu desço** — mas o piso de 16px no texto de leitura fica.

**Ícones Lucide sem dependência nova.** `BarraLateral.tsx` já faz contorno →
preenchido (`fill="currentColor"`, `strokeWidth` 1 quando ativo) — o mecanismo
existe. Troca-se só o *path* dos 4 ícones pelos do Lucide (mesmo `viewBox`
24×24), copiados inline. Não instalar `lucide-react` por 4 ícones.

**Regra do cofre superada.** `99_Sistema/Regras - Docker, seguranca e interface.md`
item 3 fixa o tema "Mono Contrast" (preto `#000000` / branco). Esta decisão
substitui o item 3 para o painel; se o cofre não for atualizado, a próxima
sessão desfaz a paleta em nome da regra antiga. Atualizar o cofre é passo do
card de design (não fiz: é edição no segundo cérebro, fora do escopo daqui).

## 3. Login — fechado

1. **Uma conta só**: `fabricio.dupin@gmail.com`, dona do painel. Projeto
   `pyzlldjnnhfynsencfzh` (org Hive Weaver Studio, sa-east-1, ACTIVE_HEALTHY).
2. **Convite, não senha minha.** Nenhuma senha criada por mim, nenhuma conta
   deixada "não confirmada" pendurada. O e-mail sai do Supabase, ele define a
   senha, e o gatilho cria a linha em `perfis` no mesmo instante.
3. **Cadastro aberto desligado.** Hoje `disable_signup = false`, ou seja,
   qualquer um com a chave anônima cria conta. Vira `true`.
4. **RLS já está certo — não mexe.** `perfis`, `mensagens`, `audios`, `achados`
   com política `dono` (`perfil_id = auth.uid()`, em `perfis` `id = auth.uid()`),
   as quatro com RLS ligado, zero linhas. Bucket `audios` privado, pasta `<uid>/`.
5. **Ordem obrigatória, e é o ponto do card:**
   **rota que aceita o convite → e-mail → variáveis de ambiente → reiniciar.**
   Ligar as variáveis antes de existir conta confirmada tranca o Fabricio fora
   do próprio painel, porque o middleware manda todo mundo para `/entrar`.

## 4. Checklist do que muda no código

### Design (`t_67925f19`)

- [x] `app/app/globals.css`: trocar o bloco `:root` (paleta, escala 8, raio 6,
      papéis tipográficos em Inter). Atualizar o comentário do topo — ele hoje
      declara Mono Contrast como tema oficial e preto puro como regra do cofre.
- [x] `app/app/globals.css`: `--surface-2`, `--accent`; `.selo` de pílula
      (`62.4375rem`) para 6px; `.cartao` de 8px para 6px; `.botao` de 8px para 6px.
- [x] `app/app/globals.css`: coluna lateral `15rem` → `11rem` (duas ocorrências:
      `.estrutura` e `.estrutura:has(...)`, e a faixa recolhida de `6rem`).
- [x] `app/app/globals.css`: `h2 { margin-bottom }` e gaps para 24/32px.
- [x] `app/app/layout.tsx`: `themeColor: "#000000"` → `"#02110b"`; carregar Inter
      com `next/font/google` e aplicar no `<body>`.
- [x] `app/app/entrar/page.tsx`: `borderRadius: "12px"` e `fontSize: "1.25rem"`
      estão escritos na mão (linhas 14-15) — trocar por 6px e por token.
- [x] `app/app/BarraLateral.tsx`: 4 paths → paths do Lucide, mesma assinatura
      `Icone`.
- [x] `DESIGN.md`: reescrever a seção Colors/Shapes/Components com a paleta nova
      e os contrastes desta tabela (hoje ele descreve preto puro + ciano).
- [x] Cofre: atualizar o item 3 de `99_Sistema/Regras - Docker, seguranca e interface.md`.
- [x] Prova: `npm run build` + varrer o painel com a lupa não é automatizável;
      o que dá para medir é o contraste — roda o script de
      `docs/design/acessibilidade.md` na paleta nova (esta tabela já é o resultado).

**Feito em 04/12** (`1489dcb` + `b85416f`, roda 2 do peixinho). Prova executada:
`npm run build` = 0 erro; `python3 autoteste.py http://127.0.0.1:3901/` = **83/83**
(nav 11rem, alvo ≥44px, foco duplo 3px + anel `rgb(2,17,11)`, ícone preenchido
acompanha a seção, `/entrar` sem barra lateral e sem rolagem horizontal).
Pendente só o `git push` (branch com 5 commits à frente) — o ambiente pede
confirmação interativa, que não existe em execução sem tela.

### Login (`t_6036ddc3`)

- [ ] **Falta uma tela, e é o que trava tudo.** O link do convite chega em
      `/entrar` com um token, mas `/entrar` só tem formulário de e-mail + senha:
      não há rota que troque o token por sessão nem campo para definir a senha.
      Criar `app/app/entrar/convite/page.tsx` (+ server action): `verifyOtp`
      (`type: "invite"`) → campo de senha → `updateUser({ password })` → `/`.
      Sem isso, mandar o e-mail é mandar o Fabricio para uma página que não faz
      nada. **Por isso não enviei o convite ainda.**
- [ ] Painel de Auth do projeto: `site_url` hoje é `http://localhost:3000` e
      `uri_allow_list` está **vazia** — o link do convite cairia em localhost:3000.
      Definir `site_url = https://alien-gpx.amarok-sargas.ts.net` e allow list
      com esse endereço + `http://localhost:3901` (dev).
- [ ] `disable_signup = true` (hoje está `false`).
- [ ] Aplicar `supabase/migrations/20261203120000_auth_perfil_no_signup.sql`
      (função `cria_perfil` + gatilho em `auth.users`). **Ainda não aplicada** —
      conferi: nenhum gatilho em `auth.users` no projeto.
- [ ] Só depois de a conta estar confirmada: `app/.env.local` recebe
      `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (hoje o arquivo
      tem só `API_SERVER_KEY`, então `autenticacaoLigada()` é `false` e o painel
      está em modo local) e `systemctl --user restart coruja-painel`.
- [ ] Prova de ponta a ponta: `bash app/test/login-e2e.sh http://127.0.0.1:3901 <email> <senha>`.
- [ ] `app/middleware.ts` deixa `/api/*` fora do porteiro (o app do celular chama
      sem cookie). Fica como está, mas é buraco conhecido — card próprio.
- [ ] **Drift de migração**: `list_migrations` do projeto volta vazio, embora as
      quatro tabelas existam (foram criadas fora do histórico). Um `supabase db
      push` tentaria recriar o schema. Marcar as migrações antigas como aplicadas
      antes de qualquer push.

## 5. Riscos que ficam

- Trocar a paleta e encolher a moldura mexe em **todo** o painel de uma vez. Se
  o Fabricio não gostar, o revert é um commit (`git revert`), porque a mudança
  fica concentrada em `globals.css` + `layout.tsx`.
- Sem a tela de convite, o login não fecha. É uma tela pequena, mas é código —
  não é configuração no painel do Supabase.
- A conta confirmada e as variáveis de ambiente têm que entrar na mesma sessão
  de trabalho; separadas, o painel volta a pedir login sem ter como entrar.

## 6. Correção de 04/12 — o plano gratuito não deixa trocar o modelo de e-mail

Medido no projeto real: `PATCH /v1/projects/{ref}/config/auth` mandando
`mailer_templates_invite_content` devolve **400 `entitlement_required`** — "Email
template modification is not available for free tier projects using the default
email provider". Então a ideia de pôr `{{ .TokenHash }}` no e-mail de convite é
**impossível sem SMTP próprio**.

Consequência prática, e é a ordem que vale daqui para frente:

1. O convite sai por um de dois caminhos, com código diferente para cada um:
   - **link direto** (`admin/generate_link` → `?token_hash=...`), resolvido no
     servidor — **provado ponta a ponta** em 04/12;
   - **e-mail do Supabase** (modelo padrão), que volta do `/auth/v1/verify` com a
     sessão no fragmento `#access_token` — tratado pelo `ConviteHash` no
     navegador, **não exercitado em navegador** nesta sessão.
2. Enquanto não houver SMTP próprio, usar o **link direto**. E não chamar
   `inviteUserByEmail` para `fabricio.dupin@gmail.com`: a conta já existe (não
   confirmada) e o convite tende a responder "já registrado". `generate_link`
   reemite o token sem erro.
3. A tela do convite **precisa** das duas `NEXT_PUBLIC_*` no `.env.local`: o
   server action fala com o GoTrue. Como a presença dessas variáveis é também o
   que liga o porteiro do middleware, **a virada e a entrega do link acontecem
   juntas** — e o token vale 1 hora (`mailer_otp_exp`).

