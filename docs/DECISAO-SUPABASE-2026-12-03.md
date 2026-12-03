# Decisão: o que migra para o Supabase e o que fica (2026-12-03)

## A decisão, em uma linha

**Nenhuma das três camadas de memória migra.** Supabase não guarda Honcho,
gbrain nem Obsidian — ele guarda o login do painel e, só se o painel precisar
funcionar com o PC desligado, um espelho de leitura do status.

## O que cada camada é hoje — medido nesta máquina

| Camada | O que é | Tamanho real | Se apagar, perco? |
|---|---|---|---|
| Obsidian | 140 notas, é a fonte da verdade | 836 KB de texto (93 MB com anexos) | **Sim.** É o original |
| gbrain | índice de busca dessas notas | 130 páginas, 135 MB (pglite) | Não. Reimporta do cofre |
| Honcho | memória de conversa (fatos, perfis) | 60 MB, 1.129 mensagens, 9 peers, 61 sessões | **Sim.** Não existe em arquivo |

Medido com `pg_database_size`, contagem de arquivos no cofre e log do import.

## Por que cada uma fica onde está

- **Obsidian fica.** São arquivos dele, editáveis offline, versionados em git. Jogar
  no Supabase transforma nota em linha de banco: ele não edita mais, não abre no
  celular sem rede, e perde o histórico do git. Ganho zero, perda concreta.
- **gbrain fica.** É dado derivado — sai inteiro do cofre em ~15 segundos de
  import. Guardar cópia na nuvem é guardar o que já se refaz.
- **Honcho fica.** O agente que escreve e lê memória roda nesta máquina. Memória
  na nuvem com o agente desligado não responde nada. Mover não aumenta
  disponibilidade, só adiciona uma peça que pode falhar.

## O que o Supabase faz de verdade aqui

1. **Login do painel** — já escrito em `app/lib/supabase.ts` e `app/middleware.ts`,
   desligado por falta das duas variáveis. Não mexe em memória.
2. **Espelho de status (talvez)** — se um dia ele quiser abrir o painel pelo
   celular com o PC desligado, aí vão para lá só os cartões de estado (kilobytes).
   Hoje não precisa: o painel roda nesta máquina.

## Os limites do plano grátis que decidem isso

- **500 MB de banco por projeto** e disco fixo de 2 GB. Honcho (60) + gbrain (135)
  caberiam — mas só o primeiro mês.
- **Projeto grátis pausa depois de 7 dias de pouco uso.** Memória que pausa quando
  ele viaja ou passa uma semana sem conversar é pior que memória local.
- **Sem backup automático e sem point-in-time recovery no grátis.** Para o único
  dado que não tem cópia, isso é o oposto de seguro.
- **Pro custa US$ 25/mês** (~R$ 135). Isso é 12% da renda dele. Não entra.

Conclusão: o Supabase grátis é bom para login e estado pequeno, ruim para ser
dono do único exemplar de alguma coisa.

## O que realmente falta (e não é migração)

1. **Uma cópia do Honcho fora desta máquina.** 60 MB, sem backup hoje. Um dump
   noturno (`pg_dump`) comprimido dá poucos MB e cabe em qualquer lugar — inclusive
   no Storage grátis do Supabase (1 GB), que é exatamente o uso certo: arquivo
   parado, não banco vivo.
2. **O deriver está travado agora.** Medido às 08:53 de hoje: fila com **883 itens**
   e o log batendo `429 RESOURCE_EXHAUSTED` na cota grátis do Gemini
   (`embed_content`, 100/min). Ele grava conversa mas não aprende. Isso é o
   problema de memória do dia — e nenhuma troca de banco resolve.
3. **O gbrain lê o git, não o disco.** Há 2 notas não commitadas no cofre; elas não
   existem para a busca até o commit.

## O que mudaria esta decisão

- Ele querer o painel funcionando **com o PC desligado** → aí sim, espelho de
  status no Supabase (nunca a memória).
- Honcho virar multiusuário ou multi-máquina → o Postgres dele teria que sair daqui.
- Renda mudar e sobrar US$ 25/mês → o argumento de custo some, o de pausa não.

## Não verificado

- Não criei projeto no Supabase nem testei conexão: não existe credencial nesta
  máquina (`SUPABASE_*` ausente, MCP `supabase` desligado no Hermes).
- Não medi latência de memória remota — não há o que medir sem projeto.
