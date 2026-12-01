#!/usr/bin/env python3
"""Autoteste da parada: board temporário, worker falso, nada do board real.

Roda fora de ~/.hermes de propósito: o Hermes fecha mutação de Kanban para
contexto delegado dentro do home, e um teste precisa escrever.

    python3 painel/autoteste.py
"""

from __future__ import annotations

import os
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
HOME = Path(tempfile.mkdtemp(prefix="painel-parada-", dir="/tmp"))
REAL = Path(os.environ.get("HERMES_REAL_HOME") or Path.home()) / ".hermes"


def _conta_reais() -> dict[str, int]:
    """Quantas tarefas há nos boards de verdade — o teste não pode mudar isso."""
    total = {}
    for p in [*REAL.glob("kanban/boards/*/kanban.db"), REAL / "kanban.db"]:
        try:
            db = sqlite3.connect(f"file:{p}?mode=ro", uri=True)
            total[str(p)] = db.execute("select count(*) from tasks").fetchone()[0]
            db.close()
        except sqlite3.Error:
            pass
    return total


ANTES = _conta_reais()
# O worker que roda este teste está cercado e o CLI do Kanban resolve o home
# real: sem limpar e sem pinçar o DB, o teste escreveria no board de verdade.
for _k in [k for k in os.environ if k.startswith("HERMES_KANBAN_") or k == "HERMES_DELEGATED_CHILD_CONTEXT"]:
    del os.environ[_k]
os.environ["HERMES_HOME"] = str(HOME)
os.environ["HERMES_KANBAN_DB"] = str(HOME / "kanban.db")  # todo CLI daqui cai no temporário
ENV = dict(os.environ)
sys.path.insert(0, str(AQUI))

import parada  # noqa: E402  (depende do HERMES_HOME acima)


def cli(*args: str) -> str:
    r = subprocess.run(["hermes", "kanban", *args], capture_output=True, text=True, env=ENV, timeout=120)
    assert r.returncode == 0, f"cli falhou: {args} -> {r.stdout}{r.stderr}"
    return r.stdout


def db_do_board() -> Path:
    dbs = sorted((HOME / "kanban" / "boards").glob("*/kanban.db"))
    if not dbs:  # home novo: o init cria o board default na raiz legada
        dbs = [HOME / "kanban.db"]
    assert dbs[0].exists(), "board temporário não foi criado"
    return dbs[0]


def escreve(sql: str, *params) -> None:
    db = sqlite3.connect(db_do_board())
    try:
        db.execute(sql, params)
        db.commit()
    finally:
        db.close()


def status(tid: str) -> str:
    db = sqlite3.connect(f"file:{db_do_board()}?mode=ro", uri=True)
    try:
        return db.execute("select status from tasks where id = ?", (tid,)).fetchone()[0]
    finally:
        db.close()


def worker_falso(tid: str) -> subprocess.Popen:
    """Processo que se passa pelo worker da tarefa (env é a prova que a parada exige)."""
    return subprocess.Popen(["sleep", "120"], env={**ENV, "HERMES_KANBAN_TASK": tid})


def main() -> int:
    cli("init")
    criada = cli("create", "tarefa de teste da parada", "--assignee", "default")
    tid = [t for t in criada.split() if t.startswith("t_")][0]

    # 1. Estoque parado não entra na lista de rodando.
    assert parada.estado()["rodando"] == [], "tarefa 'ready' não é agente rodando"

    # 2. Rodando: vira 'running' com pid vivo.
    pid = worker_falso(tid)
    try:
        escreve("update tasks set status='running', worker_pid=?, started_at=? where id=?", pid.pid, int(time.time()), tid)
        estado = parada.estado()
        assert [a["id"] for a in estado["rodando"]] == [tid], estado["rodando"]
        assert "Um agente rodando" in estado["fala_curta"], estado["fala_curta"]
        assert "tarefa de teste da parada" in estado["fala_lista"], estado["fala_lista"]

        # 3. Parar o selecionado: bloqueia no board e encerra o worker.
        r = parada.parar([tid])
        assert r["feitos"][0]["parou"] is True, r
        assert status(tid) == "blocked", status(tid)
        assert pid.wait(timeout=5) is not None, "worker continuou vivo"
        assert "Parei 1 de 1" in r["fala"], r["fala"]
    finally:
        if pid.poll() is None:
            pid.kill()

    # 4. Pid reciclado/estranho: recusa matar e diz por quê.
    outra = [t for t in cli("create", "outra tarefa", "--assignee", "default").split() if t.startswith("t_")][0]
    estranho = worker_falso("t_nao_e_essa")
    try:
        escreve("update tasks set status='running', worker_pid=? where id=?", estranho.pid, outra)
        r = parada.parar([outra])
        assert r["feitos"][0]["parou"] is False, r
        assert "não é o worker" in r["feitos"][0]["motivo"], r
        assert estranho.poll() is None, "matou processo que não era o worker"
    finally:
        estranho.kill()
        estranho.wait(timeout=5)

    # 5. Parar tudo: sentinela ESTOP + nada rodando; retomar tira o sentinela.
    terceira = [t for t in cli("create", "terceira", "--assignee", "default").split() if t.startswith("t_")][0]
    p3 = worker_falso(terceira)
    try:
        escreve("update tasks set status='running', worker_pid=? where id=?", p3.pid, terceira)
        r = parada.parar_tudo()
        assert parada.ESTOP.exists(), "parar tudo não engatou o ESTOP"
        assert r["parado"] is True and "retomar" in r["fala"], r
        assert status(terceira) == "blocked", status(terceira)
        assert parada.estado()["rodando"] == [], "ainda lista agente rodando depois de parar tudo"
        assert p3.wait(timeout=5) is not None, "worker da terceira continuou vivo"
    finally:
        if p3.poll() is None:
            p3.kill()

    assert parada.retomar()["parado"] is False
    assert not parada.ESTOP.exists(), "retomar não removeu o ESTOP"

    # 6. Sem agente: a fala não inventa.
    assert parada.estado()["fala_curta"] == "Nada rodando."
    assert parada.parar(None)["fala"] == "Nada rodando para parar."

    # 7. boards(): acha board de pasta e o global, sem seguir atalho nem repetir.
    pasta = HOME / "kanban" / "boards" / "teste"
    pasta.mkdir(parents=True)
    (pasta / "kanban.db").write_bytes((HOME / "kanban.db").read_bytes())
    (HOME / "kanban" / "boards" / "atalho").symlink_to(pasta, target_is_directory=True)
    achados = [slug for slug, _ in parada.boards()]
    assert achados.count("teste") == 1 and "default" in achados, achados

    # 8. Nada vazou para os boards de verdade.
    assert _conta_reais() == ANTES, f"o teste mexeu no board real: {ANTES} -> {_conta_reais()}"

    print(f"ok — 8 verificações em {HOME}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
