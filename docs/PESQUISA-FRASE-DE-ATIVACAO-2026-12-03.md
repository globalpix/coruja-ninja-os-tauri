---
type: estudo
projeto: coruja
data: 2026-12-03
status: pesquisa-concluida
pedido: card t_21a9a3dd — "frase de ativacao por voz (ei Major / ei Marjorie) para abrir conversa"
regra: honesto — separar o que confirmei em fonte oficial ou neste repo do que so testa no iPhone dele
---

# Frase de ativacao por voz — da para dizer so "ei Major" e a Major responder?

## Veredito curto

| Pergunta | Resposta |
|---|---|
| Da para dizer **so** "ei Major", sem toque e sem falar "Siri" antes? | **Sim, no iPhone, de graca** — pelo recurso de acessibilidade **Atalhos Vocais** (iOS 18+). Nao precisa de app novo nem de programar nada. |
| Funciona em portugues? | **Sim para os Atalhos Vocais** (ele aprende a *sua* pronuncia, nao depende de idioma). **Nao** para o "Controle por Voz", que nao tem portugues. |
| Precisa de app nativo / motor de wake word (Porcupine etc.)? | **Nao.** E esse caminho esta fechado de qualquer forma: o plano gratis do Porcupine morreu em 30/06/2026 e instalar app proprio no iPhone custa US$ 99/ano. |
| Precisa de codigo novo no Coruja? | **Nao.** O painel ja tem a rota que o atalho precisa: `POST /api/major`. |
| O que falta | Treinar no aparelho e **medir 10 vezes** — a taxa de acerto depende da voz e do ambiente, e isso nao da para verificar daqui. |

## O que verifiquei de verdade

- **Painel no ar agora**: `coruja-painel.service` ativo, `next-server` escutando em `0.0.0.0:3901`; `GET /api/painel` respondeu `200` com JSON valido.
- **Contrato da rota** (lido em `app/app/api/major/route.ts`): `POST /api/major` com `{"pergunta": "..."}` devolve `{"resposta": "...", "ms": 12345}`; erro vem como `{"erro": "..."}` com 400/502/504. Teto interno de 290 s; um turno medido leva ~29 s.
- **A API fica fora do porteiro de login** (`app/middleware.ts`, comentario "shortcut"): o atalho do iPhone consegue chamar sem cookie. E o que torna o atalho possivel hoje.
- **Rota estavel para o celular**: `BASE_PADRAO` em `mobile/lib/api.ts` = `https://alien-gpx.amarok-sargas.ts.net` (Tailscale serve). O tunel Cloudflare **nao** serve: o link muda a cada reinicio e o atalho guardaria um endereco morto.
- **Atalhos Vocais** (fonte: guia da Apple em pt-BR, `support.apple.com/pt-br/guide/iphone/iph7f242ea2c/ios`): Ajustes > Acessibilidade > Atalhos Vocais > Configurar > escolher acao (pode ser um atalho do app Atalhos) > digitar a frase > repetir a frase em voz alta. Audio processado no aparelho. Aparece o ponto laranja do microfone na barra de status.
- **Controle por Voz nao tem portugues** (fonte: `apple.com/br/ios/feature-availability`, secao "Acessibilidade: Controle por Voz"): alemao, arabe, cantones, coreano, espanhol, frances, ingles, italiano, japones, mandarim, russo, turco. Portugues nao esta na lista. **Este e o motivo de a rota "Controle por Voz" estar descartada** — ela seria a mais direta.
- **Porcupine/Picovoice gratis acabou** (fonte: FAQ oficial da Picovoice — "no dedicated free or paid plans for personal or non-commercial use" — e o e-mail reproduzido na comunidade do Home Assistant: AccessKeys do plano gratis desativadas em 30/06/2026, sem plano nao-comercial previsto).
- **Siri executa atalho pelo nome** (fonte: suporte Apple, "Use a Siri para executar atalhos com sua voz"): o **nome do atalho e a frase**. Ou seja: atalho chamado `Ei Major` roda com "E ai Siri, ei Major".

## O que NAO verifiquei (precisa do iPhone dele na mao)

1. Se o atalho disparado por Atalho Vocal **executa com a tela bloqueada**. Ha relato de que o gatilho e ouvido com o telefone bloqueado, mas acoes do app Atalhos podem pedir desbloqueio. Teste: bloquear e falar.
2. Taxa de acerto do "ei Major" treinado na voz dele. Um revisor de beta relatou ~30% de acerto no iOS 18 inicial; o recurso amadureceu desde entao, mas **nao da para prometer**.
3. Consumo de bateria com Atalhos Vocais ligado (relatos: de "nenhum impacto" a "consome, desligue quando nao usar").
4. Se o Ditado dentro do atalho convive bem com Atalhos Vocais ligados (a Apple diz que, com **Controle por Voz** ligado, o Ditado padrao do iOS sai de cena; para Atalhos Vocais isso nao esta documentado).

## Caminho 1 — hoje, 5 minutos, sem codigo: Siri + atalho com o nome da frase

O jeito mais barato e o que menos pode dar errado. Custo: uma palavra a mais na frente ("E ai Siri").

1. App **Atalhos** > novo atalho > nome: `Ei Major`.
2. Acoes, nesta ordem:
   - **Ditar texto** (idioma Portugues (Brasil)).
   - **Obter conteudo do URL**: `https://alien-gpx.amarok-sargas.ts.net/api/major`, metodo `POST`, cabecalho `Content-Type: application/json`, corpo JSON: `{"pergunta": <Texto ditado>}`.
   - **Obter valor do dicionario**: chave `resposta`, do resultado anterior.
   - **Falar texto**: o valor obtido.
3. Duplicar o atalho e renomear a copia para `Ei Marjorie` (as duas pronunciacoes caem no mesmo fluxo; o Whisper/Siri pode transcrever uma pela outra e nao tem problema).
4. Usar: **"E ai Siri, ei Major"** e falar a pergunta.

Detalhe que importa para quem nao ve: entre parar de falar e a resposta ha ~29 s de silencio. Colocar uma acao **Falar texto** com "Um instante" antes do "Obter conteudo do URL" — senao parece que morreu.

## Caminho 2 — a frase sozinha: Atalhos Vocais apontando para o mesmo atalho

1. Ajustes > Acessibilidade > Atalhos Vocais > Configurar > Continuar.
2. Acao: **Atalhos** > escolher `Ei Major`.
3. Frase: `ei Major` (digitar) e repetir 3x em voz alta, no tom normal, sem pressa.
4. Repetir para `ei Marjorie`.
5. Teste obrigatorio: 10 tentativas falando de longe e de perto, com a tela ligada e bloqueada. **Aprovar se acertar 8 de 10.** Abaixo disso, desligar e ficar no Caminho 1 (que e chato mas confiavel).

Custo escondido: enquanto estiver ligado, o iPhone fica ouvindo o tempo todo (ponto laranja na barra). Nao ha como alternar por Atalho de Acessibilidade — so em Ajustes. Vale a pena se a taxa de acerto for boa.

## Caminho 3 — motor de wake word em app proprio: parado, e por que

Seria a unica forma de ter "ei Major" com o app fechado e sem depender de acessibilidade. Nao vale agora:

- App nao-Expo-Go no iPhone exige conta Apple Developer (**US$ 99/ano**) para instalar no aparelho dele; sem isso, so simulador.
- Motor: Porcupine (Picovoice) morreu o plano gratis; openWakeWord/sherpa-onnx exigem treinar modelo com amostras da frase e escrever Swift com `AVAudioEngine` + modo de audio em segundo plano no `Info.plist` — e a revisao da App Store olha isso com lupa.
- Compilar para iOS nao acontece nesta maquina (WSL): precisaria de Mac ou EAS Build.

Se um dia virar prioridade, o caminho e: treinar openWakeWord para "ei major", app Expo com dev build, e publicar so para ele (ad hoc). Guardar para depois.

## Descartado com motivo

- **PWA / Safari**: com a aba em segundo plano o iOS corta o microfone; "sempre ouvindo" na web nao existe no iPhone. O shell PWA do Coruja continua bom para "tocar e falar", nao para frase de ativacao.
- **Controle por Voz**: sem portugues (fonte acima).
- **Botao de Acao / Toque na parte de tras**: funcionam, mas sao toque — nao e o que ele pediu; ficam como reserva se a voz falhar.
- **Falar "E ai Siri" e mandar a pergunta inteira para a Siri**: a Siri responderia com ela mesma, nao com a Major. Por isso o atalho.

## Riscos que ficam

- **Voz da resposta**: no atalho, quem fala e a voz do sistema (Siri/Voz do iOS), nao o clone da Major. Para a resposta sair na voz dela, o painel precisa de uma rota que devolva audio (hoje so devolve texto). Isso e card separado, nao este.
- **Endereco**: se o Tailscale mudar de nome ou o `serve` cair, o atalho para de funcionar em silencio. Um teste de 10 s: abrir `https://alien-gpx.amarok-sargas.ts.net/api/painel` no Safari do celular; se nao abrir, o problema e a rede, nao a frase.
- **Timeouts**: o atalho espera a resposta inteira (turno de ~29 s). Se o iOS cortar antes, a resposta se perde; o app do painel ja usa espera longa, o atalho nao tem esse controle.

## Proximo passo concreto (para o dono do celular)

1. Criar o atalho `Ei Major` (Caminho 1) e testar uma vez com "E ai Siri, ei Major".
2. Se funcionar, treinar os dois Atalhos Vocais e medir 8/10.
3. Se nao passar de 8/10, ficar no Caminho 1 e registrar a medicao neste arquivo.
