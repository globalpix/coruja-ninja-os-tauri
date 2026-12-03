# Analise: "Hermes Obsidian Just Changed EVERYTHING!" (Julian Goldie SEO)

- Fonte: https://youtu.be/S6KjljX_-mM
- Autor: Julian Goldie SEO | 10min26s | publicado 2026-12-03
- Como foi obtido: audio baixado com yt-dlp, transcrito localmente (faster-whisper large-v3-turbo, CPU int8). Legenda automatica do YouTube deu erro 429, entao a transcricao e nossa, nao do autor.
- Natureza: ~70% mecanismo, ~30% venda (o zip do "AgentOS" e as quatro chamadas de coaching). O que presta e o mecanismo.

## O mecanismo, em 5 pecas

1. **Um cofre Obsidian para todos os agentes.** Notas sao arquivos de texto simples numa pasta comum; qualquer agente (Hermes, Claude Code, Codex, OpenClaw) le e escreve.
2. **Organizacao PARA:** Projects, Areas, Resources, Archive, mais inbox, daily, memories e uma pasta so dos agentes.
3. **Uma nota de protocolo** com as regras, e em cada agente um "ponteiro": "o cofre fica aqui, leia antes de agir". Mudou a regra? Edita uma nota e todos seguem no dia seguinte.
4. **Diario noturno:** cada agente escreve, sem ser pedido, UM resumo curto por dia: no que trabalhou, o que aprendeu, o que ficou decidido, o que ficou aberto. A linha mais importante e "aprendeu" — a licao que so um agente tinha passa a valer para todos.
5. **Um agente orquestrador** (Claude Code ou Codex) monta tudo com um "mega prompt": cria pastas, escreve o protocolo, edita as instrucoes de cada agente e testa cada um.

Prompts que ele recomenda depois: resumo da manha (le os logs de ontem, 5 bullets, 3 focos), checagem antes da tarefa (le os ultimos 3 dias antes de escrever), fechamento semanal (7 logs viram 1) e health check (cada tarefa agendada rodou? o log de ontem tem a secao do agente? conserta o que falhou).

## O erro que ele denuncia

Despejar tudo no cofre ("milhoes de memorias"). Cada nota lida custa token e tempo; o cofre gigante faz o agente vadear lixo e enterra o que importa. A defesa dele e manter o diario pequeno de proposito: um resumo curto por agente por dia basta.

## Comparacao com o Coruja

| Peca do video | Nos | Veredito |
|---|---|---|
| Cofre unico, texto simples, dono e o usuario | `SegundoCerebro`, com AGENTS.md mandando pt-BR curto | igual, e ja em producao |
| Nota de protocolo com regras | `AGENTS.md` do cofre | igual, mas so vale para quem le o cofre — Codex/OpenCode de fora nao tem o ponteiro |
| "Memory galaxy" (notas ligadas) | gbrain: grafo com busca por significado e link tipado, alimentado pelo cofre a cada commit (`gbrain-sync-obsidian.sh`) | **melhor**: eles clicam em link, nos buscamos por sentido e atravessamos o grafo |
| Diario noturno por agente | **nao temos** | eles estao na frente |
| Memoria de conversa | Honcho (fatos por pessoa, deriver, dream) | **melhor**: eles tem so o arquivo |
| Tarefa aberta sobrevive a sessao | Kanban com cartao, dependencia e historico | **melhor**: eles tem prosa num log |
| Revisao de qualidade | EGM: revisor cego julga o artefato, 3 falhas seguidas param | **melhor**: eles nao tem porteiro |
| Voz | Major clonada, Telegram, audio nos dois sentidos, pensado para quem nao ve | **melhor**: o agente de voz deles e para quem ve |
| Camada de app (perfis, mensagens, audios, achados) | Supabase com RLS | **melhor**: eles tem so arquivo |

## Onde estamos melhores, em uma frase

O video ensina a **compartilhar arquivo**; o Coruja ja tem **memoria com significado (gbrain), memoria de conversa (Honcho), estado de trabalho (Kanban) e porteiro (EGM)** — quatro coisas que ele nao tem. O que falta e a mais barata delas: o resumo diario curto que faz a licao de um agente chegar nos outros.

## O que vale aproveitar (na ordem, do mais barato)

1. **Diario noturno no cofre.** Uma nota por dia, uma secao por agente, quatro linhas: fiz / aprendi / decidi / ficou aberto. Tarefa agendada, sem intervencao. Custo: uma nota por dia e uma tarefa.
2. **Ponteiro nos agentes de fora.** Uma linha no AGENTS.md e uma no perfil do OpenCode/Codex dizendo onde o cofre mora e que se le antes de agir. Sem isso, a memoria compartilhada so existe para o Hermes.
3. **Resumo da manha em audio.** Le o diario de ontem e entrega 5 bullets e 3 focos. Resolve o "acordei e nao sei onde parei", e para o Fabricio isso tem que chegar em voz, nao em nota.

Nao vale copiar: o zip do AgentOS, o "milhoes de memorias" e a ideia de que nota lida e de graca — token custa, e o proprio autor admite.

## Honestidade

- Nao assisti ao video: li a transcricao inteira (182 trechos, 626 s). O que ele mostra na tela (pastas, prompt, relatorio) eu nao vi.
- A transcricao e automatica: nomes proprios podem ter saido tortos ("NuResearch" e Nous Research; "Opus 5.5" pode ser outro modelo).
- Nao testei nada do que ele propoe. O diario noturno nao esta implementado no Coruja hoje.
