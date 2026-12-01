# Por que o OpenJarvis é Python (e por que Rust não substitui)

Reflexão pedida pelo Fabricio em 2026-12-01. Base: código do repositório oficial
lido nesta sessão + o que a indústria de fato usa hoje.

## 1. O que no OpenJarvis é Python, e o que já é Rust

Isto é a parte que quase ninguém nota, e é a chave de tudo:

- **Interface: já é Rust.** A janela é Tauri 2, cujo backend é Rust. O diretório
  `rust/` e `frontend/src-tauri/` são Rust de verdade.
- **Frontend: React/TypeScript**, dentro da janela.
- **Backend/agente: Python** (`src/openjarvis/`).

Ou seja: o Fabricio já tem metade do projeto em Rust sem saber. O que é Python é
**a camada de agente** — laço de ferramentas, transcrição, wake word, VAD,
roteamento de modelos, conectores.

## 2. Por que essa camada é Python e não Rust

Não é gosto, é acoplamento de biblioteca. Cada peça do agente aponta para um
ecossistema:

| Função | Biblioteca | Alternativa em Rust existe? |
|---|---|---|
| Transcrição | faster-whisper (CTranslate2) | sim: `whisper-rs` (bindings de whisper.cpp) — mas reimplementa o pipeline |
| Wake word | openWakeWord (ONNX) | parcial: `ort` (ONNX Runtime em Rust) roda o modelo, sem o pré-processamento |
| VAD | Silero/energia | sim, mas nada empacotado |
| Modelos locais | Ollama / llama.cpp | Ollama tem API; llama.cpp tem bindings Rust |
| Orquestração de LLM | SDKs Python | misto |

Regra que cai disso: **o que é inferência de rede neural já é C++ por baixo.** O
Python só cola as peças. Trocar Python por Rust nessa camada economiza o
"cola", não a conta pesada. Ganho de velocidade: quase nenhum. Ganho de memória:
algum. Custo: meses, e refazer o tratamento de cada caso esquisito de áudio.

## 3. A pergunta boa: e o PyTorch?

Ele disse "se fosse possível converter o PyTorch para Rust ou Zig, seria lindo".
É a pergunta certa, e a resposta é melhor do que parece:

- **Não se converte o PyTorch.** Ele é a biblioteca, e o núcleo dele é C++
  (ATen). O Python é só a fachada.
- **O que existe de verdade:** `tch-rs` (bindings Rust do libtorch), `burn`
  (framework Rust nativo, com backend de GPU), `candle` (da Hugging Face,
  escrito em Rust), `ort` (ONNX Runtime). A Hugging Face, que é quem mais treina
  modelo no mundo, escreveu o Candle em Rust. Isso não é hobby.
- **Zig:** tem binding de ONNX e de llama.cpp, mas nenhum framework de treino
  maduro. Para *inferência* dá; para treinar, hoje, não.
- **E o mais importante:** o nosso caso **não precisa treinar nada**. A gente
  consome modelos prontos. Onde há peso de conta (transcrição), já existe
  `whisper.cpp`, que é C++ puro e roda até em celular.

## 4. Onde Rust ganharia de verdade no nosso projeto

Não é reescrever o OpenJarvis. São três lugares específicos:

1. **O daemon do Coruja** — descoberta de harness, leitura dos SQLite do Hermes,
   verificação de cota, JSON de estado. Isso é I/O e processo; Rust brilha.
   É justamente o que o OpenJarvis **não tem**.
2. **O atalho global e o áudio do sistema no Windows** — hook de teclado,
   captura de microfone com baixa latência. Rust tem crate bom (`global-hotkey`,
   `cpal`).
3. **A ponte com o Hermes** — cliente HTTP leve, sempre ligado.

## 5. Decisão recomendada

- **Interface e agente: ficam como estão** (Tauri/Rust + React + Python do
  OpenJarvis). Mexer ali é pagar caro para perder tempo.
- **O que escrevemos: em Rust.** O daemon de harness/cota/estado e o atalho
  global. É código nosso, pequeno, e Rust faz sentido de verdade.
- **Python só onde já é do upstream.** Nenhuma linha nova nossa em Python.

Assim ele não paga o preço de "gostar de Rust" no lugar errado, e paga no lugar
onde Rust economiza bug.

## 6. O que eu não verifiquei

- Se `openWakeWord` em Rust (`ort`) reproduz o pré-processamento exato — não
  testei latência nem acurácia.
- Se o Candle roda o modelo de wake word no Windows sem dor.
- Custo real de portar o laço de agente (não estimei em horas; não medi).
