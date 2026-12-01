# Motion design — plugins, skills e repositórios (referência)

Referência guardada em 2026-12-01, a partir do vídeo
<https://youtube.com/shorts/fH2nGGzeSPc> — "3 Open Source Projects for your
Claude Videos", canal **Jack Roberts**.

> Pedido do Fabricio: **anotar como referência, não baixar agora.** Isto aqui é
> catálogo, não instalação mas nenhuma. Nada foi clonado.

## Os três repositórios do vídeo

| nome | repo | para que serve (palavras do autor) |
|---|---|---|
| **Vox Explainer** | `CK42BB/vox-explainer-skill` | monta um explicador completo, **com narração e música** |
| **Claude Drawing Skill** | `cloveric/claude-drawing-skill` | "pinta cada quadro em código" — gera frames sem gastar crédito de imagem |
| **Bang Motion** | `bangtutorial/bang-motion` | constrói a **abertura**; movimento de câmera "como filmagem real" |

A frase que resume o vídeo: "todo vídeo de IA parece igual — isso é a
denúncia". Os três existem para dar três estilos de editor diferentes, e você
escolhe o estilo por vídeo.

## Por que isto interessa ao Coruja Ninja OS

1. **Abertura (splash):** Bang Motion é exatamente a linguagem de movimento que
   falta na tela de abertura — movimento de câmera, não só fade.
2. **Narração:** Vox Explainer encaixa no canal do YouTube com a Major falando.
3. **Sem custo de imagem por frame:** desenhar por código conversa com a ideia
   de gerar a interface/animação em SVG ou canvas, sem depender de gerador.
4. **É tudo skill/plugin de agente** — o mesmo padrão que a gente usa, então dá
   para ler o código e aprender a estrutura antes de instalar.

## Status

- **Guardado como referência.** Não clonado, não instalado, licença não lida.
- Próximo passo, quando for a hora: ler os três READMEs, ver licença, e só então
  testar em ambiente isolado (a instância de laboratório no Docker).
