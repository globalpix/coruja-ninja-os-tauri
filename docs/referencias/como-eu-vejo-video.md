# O que eu realmente tenho para "ver vídeo"

Levantado em 2026-12-01, para o Fabricio saber o que é possível e o que é conversa.

## O que existe hoje nesta máquina

| Recurso | Estado | Serve para |
|---|---|---|
| `youtube-content` (skill) | **instalada** | **legenda** de vídeo do YouTube (texto do que é falado). Não vê imagem. |
| `ffmpeg` + `ffprobe` (9.0.1) | instalados | extrair áudio, quadros (PNG) e metadados de qualquer vídeo local |
| `faster-whisper` (small) | instalado | transcrever o áudio de um vídeo local em pt-BR |
| `vision_analyze` | disponível | eu **olho** um quadro extraído e descrevo |
| `tesseract` (OCR) | **não instalado** | ler texto na tela do quadro |
| `opencv` (cv2) | **não instalado** | cortar/detectar emoção, cena, corte automático |

## Conclusão honesta

- **Vídeo do YouTube**: eu leio a legenda e entendo o que é falado. **Não vejo a
  imagem.** Se o que importa é como o traje aparece, legenda não resolve.
- **Vídeo local (arquivo no PC)**: eu consigo, de verdade, extrair quadros em
  pontos escolhidos, olhar cada quadro e transcrever o áudio. Isso é o mais perto
  de "ver o vídeo" que existe aqui — e é o caminho para o traje da Major.
- **"Skill do Claude Code que vê vídeo"**: não existe como recurso pronto aqui.
  O que existe é a combinação acima. Não vou inventar que tenho.

## O que falta para fechar o som e o visual da Major

1. **O vídeo em arquivo** (ou o link do YouTube, para a legenda) — o Fabricio não
   mandou o link nesta mensagem e nenhum vídeo chegou ao diretório de entradas.
2. Decidir a janela de tempo do trecho do traje (1–2 s antes e depois do som) —
   não precisa assistir o filme inteiro para isso, só o trecho.
3. Se tiver legenda que descreve o som ("sino", "sons"), me serve de pista, mas
   **trilha não está na legenda**; som só se ouve o áudio.

## Caminho proposto (triagem em 3 passos, barato)

1. Legenda (se YouTube) ou transcrição do áudio (se arquivo) → o que é falado e
   quando.
2. Extrair 8–12 quadros do trecho do traje e olhar → o que se vê (distorção,
   silhueta, ícone).
3. Recortar o áudio do exato segundo do som e analisar (espectro, duração,
   ataque) → dá para **sintetizar** um equivalente sem copiar a trilha.

Isso é factível e não gasta API paga: ffmpeg + whisper locais.
