# Diário de design — erros e acertos

Registro do que funcionou e do que não funcionou no desenho do painel. Serve para não
repetir erro e para não "descobrir" de novo o que já foi aprendido. Uma linha por
acontecimento, com o que foi medido.

## Erros — custaram tempo ou quase passaram batido

### O teste passando pelo motivo errado
O autoteste abria o Chromium headless em 800px. O layout de 5 colunas só existe acima de
1100px, então o teste caía no modo empilhado e **13 checagens falhavam** sem o layout ter
culpa — e a conclusão errada seria "a barra lateral está quebrada".
**Aprendido:** antes de confiar numa falha de layout, confirmar em que largura o navegador
realmente abriu. `--ozone-override-screen-size` manda na tela virtual do headless; o
`--window-size` sozinho é ignorado quando ela existe.

### Item de grid que não encolhe
`#contexto { overflow-y: auto }` sem `min-height: 0` virou uma coluna de **3.800px** de
altura, arrastando a página inteira. O sintoma ("a página rola por fora") não aponta para
a causa.
**Aprendido:** em grid ou flex com filho rolável, `min-height: 0` (ou `min-width: 0`) é
obrigatório. Sem ele o item respeita o conteúdo, não a caixa.

### Elemento para leitor de tela somando rolagem
O aviso `.oculto-visual`, absoluto no fim do fluxo, somava ~150px de rolagem ao documento.
Visível para ninguém, sentido por todo mundo que usa teclado.
**Aprendido:** classe de ocultar visualmente precisa de `top`/`left` fixos, não só de
`clip`.

### Seletor de teste que não existe no código
O teste procurava `.barra-lateral [aria-current]`; a classe real é `.barra-nomes`. Resultado:
"0 marcadas" — que parece bug do `aria-current` e é bug do teste.
**Aprendido:** seletor de teste é contrato. Ao renomear classe, grep no autoteste junto.

### `npm run build` apagando o `.next` que o serviço usava
Rodei o build enquanto o painel servia em produção. O Next apaga o `.next` antes de
recriar, o serviço reiniciou no meio, não achou o build e morreu. O autoteste então abriu
uma **página de erro do Chrome**, e as falhas de contraste, idioma e região viva eram todas
sintoma disso — 5 falhas que pareciam de acessibilidade e eram servidor fora do ar.
**Aprendido:** antes de investigar falha de layout, conferir `systemctl --user is-active` e
um `curl` no endereço. Página de erro tem `lang=en` e nenhum landmark.

### Perfil de navegador reaproveitado entre execuções
O autoteste usava `/tmp/coruja-autoteste-perfil` fixo. Depois de uma execução interrompida,
o Chromium antigo continuava com a porta 9339 e o perfil travado, e a execução seguinte
falhava com "Connection refused" ou "conexao fechada" — sem relação com o painel.
**Aprendido:** limpar perfil e porta antes de rodar; e nunca usar `pkill -f` com um padrão
que também casa com a linha de comando do próprio shell.

## Acertos — valem repetir

### Cor nunca sozinha
Estado por borda (dupla = erro, tracejada = atenção) além da cor. Funciona em
`forced-colors` e para quem não distingue cores.

### Medir contraste, não declarar
Cada cor com razão calculada: texto #ffffff a 21:1, secundário #d6d6d6 a 14.5:1. "AAA
aprovado" só depois da conta, nunca por impressão.

### Base 20px
A Lupa do Windows parte do `font-size` do `html`. 20px de base dá folga para ampliar sem
estourar o layout.

### Um print depois de cada bloco, não a cada ajuste
Screenshot a cada mexida gasta tempo e não mostra nada de novo. Um por bloco, olhando o
resultado renderizado no tamanho em que ele é usado.

### Escala de papéis, não de tamanhos
Tamanho sozinho não separa nada com base em 20px (3–4px de diferença não é visível). Peso,
caixa e `tabular-nums` carregam a hierarquia. Ver `docs/EGM-TIPOGRAFIA.md`.

## Erros de instalação e terceiros

### Conferir premissa de instalação antes de instalar
O pedido dizia "já tem tudo lá no Codex". Medido: `impeccable` existia no Hermes, `hallmark`
não existia em lugar nenhum e o MCP do 21st.dev não estava registrado.
**Aprendido:** olhar o filesystem antes de instalar, e dizer a diferença em áudio em vez de
fingir que instalou.
