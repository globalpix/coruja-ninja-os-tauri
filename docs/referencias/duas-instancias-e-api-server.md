# Duas instâncias do Hermes (WSL + Docker) — mudanças pendentes

Data: 2026-12-01.

## O que foi pedido

1. Backup do MCP/centro de ferramentas ("mstool do AI" — entendido como as
   ferramentas e o MCP do Hermes).
2. Uma **segunda instância** em Docker Desktop para testar sem risco.
3. Ligar a **API Server** e fazer o teste de fumaça.

## Já feito

- **Backup:** `~/.hermes/backups/env.20261201-bak` (o `.env`, onde ficam as
  chaves) + `~/.hermes/backups/{config,dark-alto-contraste}.yaml.20261201-bak`.
- **API Server ligada** em `.env`:
  `API_SERVER_ENABLED=true` e `API_SERVER_KEY` gerada localmente (não vai para
  o chat).
- **Reinício agendado:** o agente não pode reiniciar o próprio gateway (o
  processo pai morre junto). Deixei um cron com um minuto de atraso que roda
  `restart-gw.sh` e se remove.

## O conflito real que a segunda instância resolve

O `docker-compose.yml` oficial do Hermes faz:

```
volumes: ~/.hermes:/opt/data
network_mode: host
container_name: hermes
```

Ou seja: se subir como está, ele **usa o mesmo `~/.hermes` e as mesmas portas**
da instância do WSL. Duas instâncias brigando pelo mesmo diretório e pela mesma
porta é corrupção de dados esperando acontecer.

A solução é uma pasta separada e portas próprias:

```yaml
services:
  gateway:
    image: hermes-agent
    container_name: hermes-lab
    volumes: [ ~/.hermes-lab:/opt/data ]
    ports: [ "18642:8642" ]
    command: ["gateway", "run"]
  dashboard:
    image: hermes-agent
    container_name: hermes-lab-dashboard
    volumes: [ ~/.hermes-lab:/opt/data ]
    ports: [ "19119:9119" ]
    command: ["dashboard", "--host", "0.0.0.0", "--no-open"]
```

(`ports` em vez de `network_mode: host`, senão não tem como remapear.)

## Sobre "essa instância tem login"

O compose oficial **não tem login**: dashboard escuta em 127.0.0.1 e o aviso é
"não exponha sem autenticação". No Docker Desktop do Windows, para o navegador
alcançar o container você publica a porta — e aí **qualquer processo da máquina
entra**. Mitigação: publicar só em `127.0.0.1` do host e usar a
`API_SERVER_KEY`.

## Ordem para não quebrar nada

1. Esperar o gateway do WSL voltar com a API Server (porta 8642).
2. Teste de fumaça: `GET /v1/models` e um `POST /v1/chat/completions` curto.
3. Só depois subir o `hermes-lab` no Docker Desktop.

## Não verificado

- Se a imagem `hermes-agent` já está construída/baixada nesta máquina.
- Se o Docker Desktop está instalado e rodando no Windows (o `docker ps` daqui
  mostra Honcho, então há um daemon — mas pode ser o do WSL, não o Desktop).
- Se a porta 8642 já está ocupada por outro processo.
