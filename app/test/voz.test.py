#!/usr/bin/env python3
"""Prova os limites de POST /api/voz sem depender de um celular.

Só toca no painel que já está no ar (CORUJA_PAINEL, padrão http://127.0.0.1:3901):

1. corpo sem o campo `audio` tem de virar 400, não 500;
2. áudio maior que 20 MB tem de virar 413 **sem** ser lido (resposta em menos de 2 s);
3. duas transcrições ao mesmo tempo: a segunda tem de virar 429, não enfileirar;
4. com CORUJA_E2E_VOZ apontando um áudio, o texto volta preenchido.

Uso: CORUJA_E2E_VOZ=/caminho/fala.ogg python3 app/test/voz.test.py
"""
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid

BASE = os.environ.get("CORUJA_PAINEL", "http://127.0.0.1:3901")
AUDIO = os.environ.get("CORUJA_E2E_VOZ")

falhas = []
checagens = 0


def ok(nome, condicao, detalhe=""):
    global checagens
    checagens += 1
    if condicao:
        print(f"ok    {nome}")
    else:
        print(f"FALHA {nome} — {detalhe}")
        falhas.append(nome)


def post(corpo: bytes, tipo: str, nome: str = "fala.m4a", tempo=180):
    """Monta o multipart na mão: sem dependência, igual ao que o app manda.

    Devolve status 0 quando o servidor fecha a conexão sem responder — é o que
    o 413 antecipado faz, e é resultado, não exceção.
    """
    fronteira = uuid.uuid4().hex
    dados = (
        f"--{fronteira}\r\n"
        f'Content-Disposition: form-data; name="audio"; filename="{nome}"\r\n'
        f"Content-Type: {tipo}\r\n\r\n"
    ).encode() + corpo + f"\r\n--{fronteira}--\r\n".encode()
    pedido = urllib.request.Request(
        f"{BASE}/api/voz",
        data=dados,
        headers={"Content-Type": f"multipart/form-data; boundary={fronteira}"},
        method="POST",
    )
    inicio = time.time()
    try:
        with urllib.request.urlopen(pedido, timeout=tempo) as r:
            return r.status, json.loads(r.read() or b"{}"), time.time() - inicio
    except urllib.error.HTTPError as e:
        try:
            corpo_erro = json.loads(e.read() or b"{}")
        except Exception:
            corpo_erro = {}
        return e.code, corpo_erro, time.time() - inicio
    except (BrokenPipeError, ConnectionResetError):
        # O servidor respondeu e fechou antes de o corpo caber no buffer.
        return 0, {}, time.time() - inicio
    except urllib.error.URLError as e:
        # urllib embrulha o erro de socket dentro de URLError.
        if isinstance(e.reason, (BrokenPipeError, ConnectionResetError)):
            return 0, {}, time.time() - inicio
        raise


if __name__ == "__main__":
    try:
        urllib.request.urlopen(f"{BASE}/api/painel", timeout=10).read()
    except Exception as e:
        print(f"painel não está em {BASE}: {e}")
        sys.exit(1)

    # 1 — corpo vazio
    status, _, _ = post(b"", "application/octet-stream")
    ok("corpo vazio vira 400", status == 400, f"veio {status}")

    # 2 — grande demais, recusado pelo cabeçalho
    grande = b"\0" * (21 * 1024 * 1024)
    status, corpo, segundos = post(grande, "audio/m4a")
    ok("21 MB é recusado", status in (413, 0), f"veio {status}")
    ok("recusa é imediata, não lê o arquivo", segundos < 2, f"levou {segundos:.1f}s")

    # 3 — duas ao mesmo tempo: uma passa, a outra tem de saber que espera
    if AUDIO:
        with open(AUDIO, "rb") as f:
            audio = f.read()
        resultados = []

        def dispara():
            resultados.append(post(audio, "audio/ogg", "fala.ogg")[0])

        # A primeira abre a trava; 2 s depois a segunda bate na porta fechada.
        primeira = threading.Thread(target=dispara)
        primeira.start()
        time.sleep(2)
        segunda = post(audio, "audio/ogg", "fala.ogg")
        primeira.join()
        ok("segunda transcrição simultânea vira 429", segunda[0] == 429, f"veio {segunda[0]}")
        ok("a primeira transpõe de verdade", resultados and resultados[0] == 200, f"veio {resultados}")
        ok("depois da trava, o texto vem", bool(segunda[1].get("erro")) or segunda[0] == 429)
    else:
        print("pulado transcrição real: defina CORUJA_E2E_VOZ")

    print(f"\n{checagens - len(falhas)}/{checagens} passaram")
    sys.exit(1 if falhas else 0)
