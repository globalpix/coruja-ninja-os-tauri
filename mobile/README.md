# Coruja no iPhone (Expo)

App mínimo do painel, para o celular: quatro telas — Falar, Telefone, Colar link
e Status — falando com o Mission Control (`app/`, porta 3901). Roda no **Expo Go**,
sem build nativo e sem conta Apple Developer.

## Rodar

```bash
cd mobile
npm install
npx expo start
```

Abra o **Expo Go** no iPhone e aponte a câmera para o QR do terminal. O celular
**não precisa estar na mesma rede**: o app fala com o painel pela tailnet.

## Endereço do painel — caminho escolhido: Tailscale

O padrão já vem preenchido e não precisa ser digitado:

```
https://alien-gpx.amarok-sargas.ts.net
```

O celular precisa do **Tailscale ligado** (app no iPhone, mesma conta da
tailnet `amarok-sargas`). Nada fica aberto na rede local e não existe token
novo.

### Como isso está montado

1. O painel escuta em `0.0.0.0:3901` dentro do WSL (`coruja-painel.service`).
   O Windows alcança esse endereço por `localhost:3901` (encaminhamento do WSL).
2. O Tailscale do Windows publica o painel só para a tailnet:

```powershell
tailscale serve --bg --https=443 http://127.0.0.1:3901
tailscale serve status
```

Para desfazer: `tailscale serve --https=443 off`.

3. O certificado é real (Let's Encrypt, emitido pelo Tailscale), então é
   `https://`, sem aviso de site inseguro e sem exceção de ATS no iOS.

### Conferir de fora

No Windows, apontando o nome para o IP da tailnet (o `curl` do Windows não
resolve o nome sozinho — ver limites):

```powershell
curl.exe --resolve alien-gpx.amarok-sargas.ts.net:443:100.83.168.87 https://alien-gpx.amarok-sargas.ts.net/api/painel
```

Deve devolver o JSON com `servicos[]`. Medido: 200, painel inteiro em ~0,1 s.

### Por que não é a porta aberta na LAN

O painel não tem token. Qualquer aparelho que alcance a porta consegue
"Parar tudo" e gastar turnos do agente. A tailnet resolve isso sem token: só
quem está na conta chega. Se um dia a LAN for necessária, o token vem antes.

## Botão de microfone

O botão grava áudio de verdade (`expo-audio`) e manda para `POST /api/voz` do
painel. A rota salva o arquivo num temporário, chama o whisper local do Hermes
(`app/scripts/transcreve.py`) e devolve o texto; o app põe o texto no campo,
pergunta para a Major e fala a resposta.

```
[Falar] → grava .m4a → POST /api/voz (multipart campo `audio`) → whisper local
        → texto → POST /api/major → resposta falada em pt-BR
```

O CLI do Hermes não tem subcomando de transcrição e o API server (8642) não tem
`/v1/audio/transcriptions`. Por isso a ponte é um script Python que importa
`transcribe_audio_local_fallback` de `tools/transcription_tools.py` — o caminho
passivo, que não instala nada, não muda config e nunca cai para a nuvem.

Custo: o whisper carrega o modelo a cada áudio, **~25 a 35 s no CPU** (medido
24,9 s para 10 s de fala). O app avisa por som antes de esperar.

## Modo telefone (mãos livres)

Uma ligação para a Major. Toca uma vez em **Ligar** e não toca mais em nada:

```
escuta (medidor) → silêncio de 1,2 s fecha o turno → POST /api/voz
                 → "Você disse: …" → POST /api/major → resposta falada
                 → abre a escuta de novo
```

O que decidir o turno mora em `lib/escuta.ts`, puro e testado (`npm test`): o
medidor do gravador (`isMeteringEnabled`) diz quando há fala; 1,2 s de silêncio
fecha; 30 s corta quem fala sem parar; 15 s sem ninguém falar encerra a ligação
em vez de gravar o vazio. Aparelho que não entrega o medidor cai para turno fixo
de 15 s — pior, mas a ligação não morre.

A conversa continua: as duas últimas trocas viajam dentro da pergunta
(`montaPergunta`), porque `/api/major` aceita uma mensagem só. Pergunta acima de
4000 caracteres vai sozinha (a rota recusa o resto).

Limites medidos e sabidos:

- **A espera é o whisper local**: ~70 s para transcrever mais ~30 s do turno.
  Por isso a tela fala "Só um instante" ao fechar o turno e repete o transcrito.
- **Sem barge-in**: enquanto a Major fala o microfone fica fechado, senão ela
  gravaria a própria voz.
- **Limiar em −40 dB ainda não calibrado no aparelho**: medido em código, não em
  campo. Sala barulhenta pode precisar de −35; ajuste em `LIMIAR_DB`.
- **A tela não fica acesa** (`expo-keep-awake` não está instalado): se o iPhone
  bloquear sozinho no meio da ligação, o iOS suspende o app. Segure o aparelho
  ou aumente o tempo de bloqueio nos ajustes.

## O que o app faz

| Tela | O que faz | O que não faz |
|---|---|---|
| Falar | grava sua voz, transcreve no painel, pergunta para a Major (`POST /api/major`) e fala a resposta em voz alta | não corrige a transcrição sozinho: o texto fica no campo para editar antes de perguntar |
| Telefone | ligação de mãos livres: escuta, fecha o turno no silêncio, transcreve, pergunta e fala a resposta — e abre a escuta de novo | não interrompe a Major falando por cima (barge-in): enquanto ela fala o microfone fica fechado |
| Colar link | lê a área de transferência (`expo-clipboard`) e classifica o link (`POST /api/link`) | não baixa nem resume o link: a rota só classifica |
| Status | estado dos serviços e tarefas (`GET /api/painel`), resumo falado, endereço do painel | não para tarefas: a ação destrutiva ficou fora do celular |

Câmera e leitura de QR ficaram de fora: nada no MVP precisa delas.

Todos os alvos têm 64 px ou mais, o texto é grande, e **toda resposta sai por
som** (`expo-speech`, pt-BR), porque o canal do Fabricio é o ouvido.

## Testes

```bash
npm test                                   # normalização, resumo falado, turno do telefone, painel, /api/voz
CORUJA_E2E_VOZ=/caminho/fala.ogg npm test   # inclui transcrição de um áudio real (~1 min)
CORUJA_E2E_LLM=1 npm test                   # inclui um turno de verdade em /api/major (~1 min)
```

Os testes de rede pulam sozinhos se o painel não estiver no ar. `tsc --noEmit`
passa.

## Limites conhecidos

- **DNS do nome da tailnet no Windows**: este computador está com "Use Tailscale
  DNS" desligado (`tailscale set --accept-dns=true` para ligar), então ele não
  resolve o próprio nome. Não muda nada para o iPhone, que aceita DNS do
  Tailscale por padrão — mas se o nome não abrir no celular, é aí que se olha.
- **Não dá para alcançar por IP**: o `tailscale serve` roteia pelo nome (SNI),
  não pelo IP. `https://100.83.168.87` não funciona; use o nome.
- **iOS 16+**: ao colar, a Apple pergunta "colou do …". Se negar, a área de
  transferência volta vazia e é **impossível** distinguir vazio de negado — a
  tela avisa isso em vez de fingir que está vazia.
- **Expo Go** usa as permissões padrão do Expo; não dá para personalizar
  `NSMicrophoneUsageDescription`. O iOS mostra o texto padrão do Expo Go ao
  pedir o microfone.
- App na App Store exige conta Apple Developer (US$ 99/ano): fora do orçamento.
