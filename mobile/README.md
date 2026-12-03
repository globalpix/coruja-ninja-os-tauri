# Coruja no iPhone (Expo)

App mínimo do painel, para o celular: três telas — Falar, Colar link, Status —
falando com o Mission Control (`app/`, porta 3901). Roda no **Expo Go**, sem
build nativo e sem conta Apple Developer.

## Rodar

```bash
cd mobile
npm install
npx expo start
```

Abra o **Expo Go** no iPhone e aponte a câmera para o QR do terminal. O celular
precisa estar na mesma rede do computador.

## Endereço do painel

O padrão é `http://127.0.0.1:3901`, que só funciona em quem roda o painel. Na
tela **Status** há um campo para trocar e salvar o endereço; o app guarda.

**O painel escuta só em loopback** (`coruja-painel.service` sobe com
`-H 127.0.0.1`), então o iPhone não alcança o WSL por conta própria. Duas
saídas, e nenhuma delas está feita ainda:

- **Tailscale** (recomendado): instalar no Windows e no iPhone e usar o IP da
  tailnet. Nada fica aberto na rede local.
- Porta aberta: publicar o painel em `0.0.0.0` e criar proxy no Windows
  (`netsh interface portproxy`). Só faz sentido **depois** de o painel ter
  token: hoje qualquer um que alcance a porta consegue parar tarefas e gastar
  turnos do agente.

## O que o app faz

| Tela | O que faz | O que não faz |
|---|---|---|
| Falar | pergunta para a Major (`POST /api/major`) e fala a resposta em voz alta | não grava áudio próprio: a fala entra pela ditadura do teclado do iOS |
| Colar link | lê a área de transferência (`expo-clipboard`) e classifica o link (`POST /api/link`) | não baixa nem resume o link: a rota só classifica |
| Status | estado dos serviços e tarefas (`GET /api/painel`), resumo falado, endereço do painel | não para tarefas: a ação destrutiva ficou fora do celular |

Câmera e leitura de QR ficaram de fora: nada no MVP precisa delas, e
`expo-camera` no Expo Go não muda o que já funciona.

Todos os alvos têm 64 px ou mais, o texto é grande, e **toda resposta sai por
som** (`expo-speech`, pt-BR), porque o canal do Fabricio é o ouvido.

## Testes

```bash
npm test                      # normalização, resumo falado e chamadas reais no painel
CORUJA_E2E_LLM=1 npm test     # inclui um turno de verdade em /api/major (~1 min)
```

Os testes de rede pulam sozinhos se o painel não estiver no ar. `tsc --noEmit`
e `npx expo export --platform ios` passam.

## Limites conhecidos

- **iOS 16+**: ao colar, a Apple pergunta "colou do …". Se negar, a área de
  transferência volta vazia e é **impossível** distinguir vazio de negado — a
  tela avisa isso em vez de fingir que está vazia.
- **Expo Go** usa as permissões padrão do Expo; não dá para personalizar
  `NSMicrophoneUsageDescription`/`NSCameraUsageDescription`. Só importa se um
  dia o app gravar som ou usar a câmera.
- App na App Store exige conta Apple Developer (US$ 99/ano): fora do orçamento.
