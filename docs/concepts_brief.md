---
type: brief
projeto: coruja-jarvis
criado: 2026-11-30
status: brief-fechado
metodo: EGM (Elephant-Goldfish) aplicado à mão
tags:
  - brief
  - coruja-jarvis
  - mvp
---

# Concepts Brief — Coruja Jarvis MVP

Documento de conceito, primeira metade do método EGM. As cinco decisões abaixo
foram **ditadas pelo Fabricio** em 2026-11-30, uma pergunta por vez. Nada aqui é
suposição minha.

## O problema, em uma frase

O Fabricio dita por voz, e achar o botão de microfone do Telegram no iPhone é
lento e irritante. Ele quer falar com a Major — a voz que ele afinou por uma
madrugada inteira — sem depender de app de terceiro.

## As cinco decisões (verbatim do Fabricio)

| # | Pergunta | Decisão |
|---|---|---|
| 1 | Como abre | **Tecla de atalho** + **ícone na barra de tarefas**. Sem palma. |
| 2 | O que o painel mostra | **Ao vivo** + **botão de parar tudo** ou **parar selecionando** |
| 3 | Voz | **Manter o VoiceStudio aberto**. Solução sem ele fica como tarefa futura. |
| 4 | Segundo cérebro | **Lê tudo**, e **escreve na caixa** (`00_Inbox`). Mas quando ele **pede**, ela escreve direto, como nós fazemos aqui. |
| 5 | Wake word | **Frase curta** ("tô aqui"), **depois abre a janela**, e ao abrir ela **verifica o estado do sistema** e anuncia ("Senhor, todos os sistemas estão online"), depois fica pronta para comando. |

### A decisão 5, detalhada

Sequência completa ao dizer **"e aí, Major"**:

1. Responde com **frase curta** por voz — não abre nada ainda
2. **Abre a janela**
3. **Verifica o estado real** do sistema (VoiceStudio no ar? Hermes no ar? Jarvis
   no ar? cofre acessível?)
4. **Anuncia** o resultado em voz: "Senhor, todos os sistemas estão online" — e se
   algo estiver fora, **diz o que está fora**
5. **Fica pronta para comando**

O ponto 4 é o mais importante: ela **não pode dizer "todos online" sem verificar**.
Se o VoiceStudio estiver fechado, ela tem que dizer que está fechado. Um sistema
que mente sobre o próprio estado é pior que um sistema que não fala.

### A decisão 4, refinada

Duas rotas de escrita, e a diferença importa:

- **Escrita pedida** → direta, no lugar que o Fabricio indicar. É o uso normal,
  igual à conversa entre ele e Hermes.
- **Escrita espontânea** → sempre em `00_Inbox`, para aprovação. Ela pode propor,
  não pode decidir sozinha o que entra no cérebro.

## Decisões que o Fabricio cortou (e por quê)

| Cortado | Motivo |
|---|---|
| **Linear** | Risco de segurança: qualquer pessoa que rotule/comente numa issue fornece texto que os workers executam. Fora do MVP. |
| **Palma** | Falso positivo com barulho. Tecla é melhor. |
| **EGM plugin oficial** | Só roda em Codex (proibido por limite de token) ou exige porta para o Hermes (1–2 dias). Método aplicado à mão. |
| **Neo4j agora** | Só depois. O MVP usa o cofre que já existe. |

## Correções que o Fabricio fez em mim (registradas para não repetir)

1. **Não é leitor de tela — é a lupa (Zoom) do Windows.** Critério de
   acessibilidade: **legível e ampliável**, não navegável por leitor.
2. **Acessibilidade é primordial, mas não é o diferencial. O diferencial é ser
   modular.**
3. **Não é "Elefante Gold Model" — é Elephant-Goldfish Model.**
4. **Uma pergunta por vez** (TDAH).

## O que está verificado na máquina (não é hipótese)

- **OpenJarvis:** `open-jarvis/OpenJarvis`, **19.609 estrelas**, Apache 2.0,
  instalador **nativo Windows** (`.exe`), GUI por navegador, e **já importa skills
  do Hermes** com `jarvis skill sync hermes`.
- **OpenJarvis NÃO tem:** acessibilidade (0 menções), captura de voz
  conversacional (0 menções a voz de entrada), nem wake word na versão estável.
  Tem **saída** de voz (TTS) e **entrada** por faster-whisper.
- **Wake word em desenvolvimento:** PR #1352 (+1.911 linhas, aberto), PR #1289
  (wake gating + streaming TTS + **barge-in** + memória semântica, aberto),
  Issue #901 (pedido desde agosto).
- **Kanban do Hermes:** já existe e já está ligado (`~/.hermes/kanban.db`, dois
  quadros: `coruja-ninja-init`, `current`).
- **Servidor web do Hermes:** `hermes serve` na porta **9119**, responde HTTP 200.
  Webapp desligado (`webapp.enabled: false`).
- **Voz da Major:** VoiceStudio perfil `1d6f4710`, medido hoje em **F0 179 Hz**
  (feminina), via ponte PowerShell porque o VoiceStudio escuta só em 127.0.0.1 do
  Windows.
- **Cofre:** `/mnt/c/Users/fabri/SegundoCerebro` (Obsidian, fonte de verdade).

## Escopo do MVP — o que entra

1. Abrir por tecla + ícone na barra de tarefas
2. Painel ao vivo com botão de parar (tudo ou selecionado)
3. Voz da Major via VoiceStudio
4. Segundo cérebro: lê tudo, escreve na caixa, escreve direto quando pedido
5. Wake word "Major": frase curta → abre janela → verifica → anuncia → pronta
6. Kanban do Hermes como quadro de trabalho

## Escopo do MVP — o que NÃO entra

- Linear ou qualquer ferramenta externa de gestão
- Neo4j
- Acesso pelo iPhone
- Porta própria do EGM para o Hermes
- Solução de voz sem VoiceStudio aberto
- Tema Ghost in the Shell completo (só o necessário para legibilidade agora)
