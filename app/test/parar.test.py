#!/usr/bin/env python3
"""Prova que o "Parar tudo" do painel encerra o agente de verdade.

Isola tudo num quadro temporário e num worker falso (`sleep 300`), então
nenhuma tarefa real é tocada:

1. cria o quadro e uma tarefa com assignee inexistente (o dispatcher nunca a pega);
2. sobe um processo `sleep` e o registra como worker da tarefa, com o mesmo
   fingerprint que o dispatcher grava (pid reciclado nunca é sinalizado);
3. sobe o painel apontado para esse quadro e chama POST /api/parar;
4. exige: tarefa travada no banco e processo do worker morto;
5. chama POST /api/painel/acao (retomar) e exige a tarefa de volta em ready.

Uso: PYTHONPATH=~/.hermes/hermes-agent python3 app/test/parar.test.py
"""
import json
import os
import shutil
import socket
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SLUG = "teste-parar-painel"
PORTA = 3901
BASE = f"http://127.0.0.1:{PORTA}"
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../app
DB = os.path.expanduser(f"~/.hermes/kanban/boards/{SLUG}/kanban.db")

falhas = []
checagens = 0


def ok(nome, condicao, detalhe=""):
    global checagens
    checagens += 1
    print(("  ok   " if condicao else "  FALHA ") + nome + (f" — {detalhe}" if detalhe else ""))
    if not condicao:
        falhas.append(nome)


def ambiente_limpo():
    env = {**os.environ}
    # Dentro de uma sessão de agente o CLI do Kanban recusa mutações, e a
    # variável de banco prende o CLI ao quadro do worker, não ao do teste.
    for chave in ("HERMES_DELEGATED_CHILD_CONTEXT", "HERMES_KANBAN_DB", "HERMES_KANBAN_BOARD"):
        env.pop(chave, None)
    return env


def inicio_processo(pid):
    """Campo 22 de /proc/<pid>/stat: ticks desde o boot."""
    resto = Path(f"/proc/{pid}/stat").read_text(encoding="utf-8").rsplit(")", 1)[1].split()
    return int(resto[19])


def fingerprint(pid):
    """Mesmo formato que o dispatcher grava: <época da máquina>|<início do pid>.

    Sem o par exato o reclaim trata o pid como reciclado e não sinaliza nada,
    então este é o ponto que faz o teste valer alguma coisa.
    """
    boot = Path("/proc/sys/kernel/random/boot_id").read_text(encoding="utf-8").strip()
    return f"{boot}:{inicio_processo(1)}|{inicio_processo(pid)}"


def claim_lock_local():
    return f"{socket.gethostname()}:{os.getpid()}"


def hermes(*args, timeout=120):
    return subprocess.run(
        ["hermes", *args], capture_output=True, text=True, timeout=timeout, env=ambiente_limpo()
    )


def posta(caminho, corpo):
    req = urllib.request.Request(
        BASE + caminho,
        data=json.dumps(corpo).encode(),
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


def status_no_banco(task_id):
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        linha = con.execute("SELECT status FROM tasks WHERE id = ?", (task_id,)).fetchone()
        return linha[0] if linha else None
    finally:
        con.close()


def espera_painel():
    for _ in range(40):
        try:
            with urllib.request.urlopen(BASE + "/api/painel", timeout=25) as r:
                if r.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(1)
    return False


def main():
    if not shutil.which("hermes"):
        print("hermes não está no PATH.")
        return 1

    hermes("kanban", "boards", "rm", SLUG, "--delete")
    criado = hermes("kanban", "boards", "create", SLUG)
    if criado.returncode != 0:
        print("Não consegui criar o quadro de teste:", criado.stderr.strip())
        return 1

    tarefa = hermes(
        "kanban",
        "--board",
        SLUG,
        "create",
        "tarefa alvo do teste",
        "--assignee",
        "perfil-que-nao-existe",
        "--json",
    )
    if tarefa.returncode != 0:
        print("Não consegui criar a tarefa:", tarefa.stderr.strip())
        hermes("kanban", "boards", "rm", SLUG, "--delete")
        return 1
    task_id = json.loads(tarefa.stdout)["id"]

    worker = subprocess.Popen(["sleep", "300"])
    agora = int(time.time())
    con = sqlite3.connect(DB)
    try:
        con.execute(
            "UPDATE tasks SET status='running', claim_lock=?, claim_expires=?, worker_pid=?, "
            "worker_started_at=?, started_at=? WHERE id=?",
            (
                claim_lock_local(),
                agora + 3600,
                worker.pid,
                fingerprint(worker.pid),
                agora,
                task_id,
            ),
        )
        con.commit()
    finally:
        con.close()

    painel = subprocess.Popen(
        ["npx", "next", "start", "-H", "127.0.0.1", "-p", str(PORTA)],
        cwd=RAIZ,
        env={**ambiente_limpo(), "PAINEL_BOARD": SLUG},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,  # npx deixa filho órfão; o grupo inteiro morre no finally
    )

    try:
        print("\n== Prévia ==")
        if not espera_painel():
            print("O painel não subiu.")
            return 1
        status, corpo = posta("/api/parar", {})
        ok("prévia não encerra nada", corpo.get("encerrouAlgo") is False, f"HTTP {status}")
        ok("prévia lista a tarefa", len(corpo.get("alvos") or []) == 1, str(corpo.get("alvos")))
        ok("worker ainda vivo depois da prévia", worker.poll() is None)

        print("\n== Parar tudo (confirmado) ==")
        status, corpo = posta("/api/parar", {"confirmar": True})
        resultados = corpo.get("resultados") or []
        ok("respondeu com resultado", status == 200 and len(resultados) == 1, f"HTTP {status}")
        ok("painel reportou parada", bool(resultados) and resultados[0].get("ok") is True,
           json.dumps(resultados[:1]))
        try:
            worker.wait(timeout=15)
            morto = True
        except subprocess.TimeoutExpired:
            morto = False
        ok("processo do worker foi encerrado de verdade", morto,
           f"pid {worker.pid} poll={worker.poll()}")
        ok("tarefa ficou travada no quadro", status_no_banco(task_id) == "blocked",
           str(status_no_banco(task_id)))

        print("\n== Retomar uma tarefa ==")
        status, corpo = posta("/api/painel/acao", {"acao": "retomar", "ids": [task_id]})
        resultados = corpo.get("resultados") or []
        ok("retomada aceita", status == 200 and bool(resultados) and resultados[0].get("ok") is True,
           json.dumps(resultados[:1]))
        ok("tarefa voltou para ready", status_no_banco(task_id) == "ready",
           str(status_no_banco(task_id)))

        print(f"\n{checagens - len(falhas)}/{checagens} checagens passaram")
        return 0 if not falhas else 1
    finally:
        if worker.poll() is None:
            worker.kill()
        try:
            os.killpg(os.getpgid(painel.pid), 15)
        except (ProcessLookupError, PermissionError):
            painel.terminate()
        try:
            painel.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(os.getpgid(painel.pid), 9)
        hermes("kanban", "boards", "rm", SLUG, "--delete")


if __name__ == "__main__":
    sys.exit(main())
