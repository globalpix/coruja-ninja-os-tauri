# EGM — microfone, "e aí Major" e publicação na Vercel

Planejamento feito em 2026-12-01. Método: EGM à mão (elefante escreve, peixinho
dourado cego revisa o artefato pronto).

## O que o Fabricio pediu, palavra por palavra

1. Frase de ativação: **"e aí Marjorie"** ou **"e aí Major"**.
2. **Ícone de microfone grande**, botão, na interface.
3. A interface tem que funcionar **online**, possivelmente na **Vercel**, atrás
   de **login**, porque ele vai usar **como app de página no iPhone**.
4. Sair do Telegram para essa interface.
5. **Campo de entrada largo** para colar links (YouTube, qualquer coisa) e enviar.

## A restrição técnica que decide tudo

`getUserMedia` (microfone no navegador) **só funciona em contexto seguro**:
HTTPS ou `localhost`. No iPhone, abrindo pelo IP da máquina, **não funciona**.
Logo: para o microfone existir no celular, **precisa de domínio com HTTPS**.

## As três peças, separadas (não confundir)

| Peça | Onde roda | Por quê |
|---|---|---|
| **Interface** (HTML/Next) | Vercel, atrás de login | Acessível de qualquer lugar, HTTPS pronto |
| **Estado do sistema** (Docker, Kanban, git) | Máquina do Fabricio | Só existe aqui |
| **Cérebro** (Hermes, ferramentas) | Máquina do Fabricio | API Server em `127.0.0.1:8642` |

**Medido agora**: `API_SERVER_ENABLED=true`, chave presente, escutando em
`127.0.0.1:8642`. Hoje o painel conversa com ele por dentro do próprio Next
(`/api/major`), porque os dois estão na mesma máquina. **Na Vercel isso não
existe**: o servidor de lá não alcança `127.0.0.1` daqui.

## A ponte que falta (e o risco dela)

Publicar o `:8642` na internet resolveria, e é **a coisa mais perigosa do
projeto**: essa porta dá acesso ao agente com as ferramentas todas — terminal,
arquivo, git — na máquina do Fabricio. Um token vazado é a máquina inteira.

Três caminhos, do mais seguro ao mais arriscado:

- **A. Túnel privado com autenticação** (Cloudflare Tunnel com Access, ou
  Tailscale): a Vercel chama o túnel, o túnel exige identidade. O `:8642` nunca
  fica público. **Recomendado.**
- **B. Interface rodando na própria máquina, exposta por túnel** (sem Vercel):
  menos peças, mesma segurança de túnel. Perde o CDN da Vercel, o que para um
  painel pessoal não importa.
- **C. `:8642` público com token**: **não recomendo**. Superfície de ataque
  enorme, e o token viaja no navegador.

## O microfone, em etapas (cada uma verificável sozinha)

**Etapa 1 — gravar e transcrever, local.** Botão grande que grava, manda o áudio
para `/api/transcrever`, o servidor transcreve (whisper local já instalado),
devolve o texto no campo. Sem "e aí Major" ainda. Testável no `localhost`.

**Etapa 2 — a frase de ativação.** Reconhecer "e aí Major"/"e aí Marjorie" no
texto transcrito, ignorando o resto antes dela. Local, sem serviço pago.

**Etapa 3 — escuta contínua.** `MediaRecorder` em pedaços + VAD, para não
depender de apertar botão. Só depois das etapas 1 e 2 estarem boas.

**Etapa 4 — HTTPS de verdade.** Túnel, login, e o botão funcionando no iPhone.
Aqui o microfone sai do `localhost` e vira uso real.

## Campo de link (independente do resto)

Input largo, cola o link, botão "enviar". O servidor decide o que fazer:
link do YouTube vira transcrição (skill `youtube-content` já existe), link
qualquer vira fetch e resumo. **Regra de segurança:** só `http`/`https`,
bloquear IP privado (evitar SSRF), limite de tamanho.

## O que o peixinho dourado vai ter que responder

1. O microfone funciona no iPhone se o login for por cookie e a página vier de
   um túnel, e não da Vercel? (provável que sim; precisa prova)
2. Um turno de 30 s do agente cabe numa função da Vercel, ou precisa de
   streaming/edge? (limite de tempo é o risco)
3. Se o túnel cair, o que a interface mostra? (não pode fingir "tudo ok")

## Ordem de execução

1. Campo de link (não depende de HTTPS, entrega valor hoje)
2. Etapa 1 do microfone em localhost
3. Etapa 2 (frase de ativação)
4. Decidir túnel (A ou B) — **é decisão de segurança, precisa do Fabricio**
5. Etapa 3 e 4
