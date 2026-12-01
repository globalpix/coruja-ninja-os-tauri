#!/usr/bin/env python3
"""Parada do painel — lista o que está rodando, e para tudo ou o selecionado.

Uma fonte por dado: os boards do Kanban do Hermes (lidos direto, somente
leitura) e o sentinela ESTOP do `hermes pause` (nada novo começa).

Parar um agente = bloquear a tarefa pelo CLI do Kanban (é ele que move o
estado e grava o evento) e então encerrar o worker — só depois de conferir no
/proc que o pid é mesmo daquela tarefa, porque pid é reciclado.

Uso:  python3 painel/parada.py          # abre http://127.0.0.1:8765
"""

from __future__ import annotations

import json
import os
import signal
import sqlite3
import subprocess
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERMES = Path(os.environ.get("HERMES_HOME") or Path.home() / ".hermes")
AQUI = Path(__file__).resolve().parent
ESTOP = HERMES / "ESTOP"
PORTA = int(os.environ.get("PAINEL_PORTA", "8765"))
RAIZ = AQUI
print_ = print


def boards() -> list[tuple[str, Path]]:
    """(slug, db) de cada board, sem seguir os atalhos como `current`."""
    vistos, saida = set(), []
    for p in sorted((HERMES / "kanban" / "boards").glob("*/kanban.db")):
        real = p.resolve()
        if p.parent.is_symlink() or real in vistos:  # atalho não é board
            continue
        vistos.add(real)
        saida.append((p.parent.name, p))
    global_db = HERMES / "kanban.db"
    if global_db.exists():
        saida.append(("default", global_db))
    return saida


def _rows(db_path: Path, sql: str, campos: tuple[str, ...]) -> list[dict]:
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=2)
    try:
        db.row_factory = sqlite3.Row
        return [{c: r[c] for c in campos} for r in db.execute(sql)]
    finally:
        db.close()


def estado() -> dict:
    rodando, historico, ilegiveis = [], [], []
    for slug, db in boards():
        try:
            for r in _rows(db, "select id, title, assignee, worker_pid, started_at, created_at "
                               "from tasks where status = 'running'", ("id", "title", "assignee", "worker_pid", "started_at", "created_at")):
                rodando.append({
                    "board": slug, "id": r["id"], "titulo": r["title"] or r["id"],
                    "quem": r["assignee"] or "sem assignee", "pid": r["worker_pid"],
                    "desde": int(r["started_at"] or r["created_at"] or 0),
                })
            for r in _rows(db, "select id, title, status, completed_at, last_failure_error from tasks "
                               "where completed_at is not null order by completed_at desc limit 6",
                           ("id", "title", "status", "completed_at", "last_failure_error")):
                historico.append({
                    "board": slug, "id": r["id"], "titulo": r["title"] or r["id"],
                    "estado": r["status"], "quando": int(r["completed_at"] or 0),
                    "falhou": bool(r["last_failure_error"]),
                })
        except sqlite3.Error as e:
            ilegiveis.append(f"board {slug}: {e}")
    rodando.sort(key=lambda a: a["desde"])
    historico.sort(key=lambda h: h["quando"], reverse=True)
    return {
        "agora": int(time.time()),
        "parado": ESTOP.exists(),
        "rodando": rodando,
        "historico": historico[:6],
        "ilegiveis": ilegiveis,
        "fala_curta": _fala_curta(rodando, ESTOP.exists()),
        "fala_lista": _fala_lista(rodando),
    }


def _tempo(seg: int) -> str:
    if seg < 60:
        return f"{seg} segundos"
    if seg < 3600:
        return f"{seg // 60} minutos"
    return f"{seg // 3600} horas e {(seg % 3600) // 60} minutos"


def _fala_curta(rodando: list, parado: bool) -> str:
    prefixo = "Parado: nada novo começa. " if parado else ""
    if not rodando:
        return prefixo + "Nada rodando."
    if len(rodando) == 1:
        a = rodando[0]
        return prefixo + f"Um agente rodando: {a['titulo']}, de {a['quem']}, há {_tempo(int(time.time()) - a['desde'])}."
    return prefixo + f"{len(rodando)} agentes rodando."


def _fala_lista(rodando: list) -> str:
    if not rodando:
        return "Nada rodando agora."
    agora = int(time.time())
    partes = [f"{i}. {a['titulo']}, de {a['quem']}, há {_tempo(agora - a['desde'])}." for i, a in enumerate(rodando, 1)]
    return f"{len(rodando)} agentes rodando. " + " ".join(partes)


def _worker_da_tarefa(pid: int, tid: str) -> bool:
    """O pid é mesmo o worker desta tarefa? /proc é a única prova barata."""
    try:
        env = Path(f"/proc/{pid}/environ").read_bytes().split(b"\0")
    except OSError:
        return False
    return f"HERMES_KANBAN_TASK={tid}".encode() in env


def _cli(slug: str, *args: str) -> tuple[bool, str]:
    # Var de worker faz o CLI recusar ("workers must hand off"); HERMES_KANBAN_DB
    # fica, porque é ele que aponta o board quando não há `--board`.
    env = {k: v for k, v in os.environ.items()
           if not (k.startswith("HERMES_KANBAN_") and k != "HERMES_KANBAN_DB")}

    cmd = ["hermes", "kanban"] + (["--board", slug] if slug != "default" else []) + list(args)
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=60, env=env)
    except (OSError, subprocess.TimeoutExpired) as e:
        return False, str(e)
    return r.returncode == 0, (r.stdout or r.stderr).strip()


def _status(db_path: Path, tid: str) -> str | None:
    try:
        db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=2)
        try:
            linha = db.execute("select status from tasks where id = ?", (tid,)).fetchone()
        finally:
            db.close()
        return linha[0] if linha else None
    except sqlite3.Error:
        return None


def _encerrar(pid: int | None, tid: str) -> tuple[bool, str]:
    if not pid:
        return True, "sem pid registrado"
    if not _worker_da_tarefa(pid, tid):
        return False, f"pid {pid} não é o worker desta tarefa (não matei)"
    try:
        os.kill(pid, signal.SIGTERM)
    except ProcessLookupError:
        return True, "já não existia"
    for _ in range(50):
        time.sleep(0.1)
        try:
            os.kill(pid, 0)
        except ProcessLookupError:
            return True, "encerrado"
    try:
        os.kill(pid, signal.SIGKILL)
        return True, "encerrado à força"
    except ProcessLookupError:
        return True, "encerrado"


def parar(ids: list[str] | None = None) -> dict:
    """Bloqueia e encerra os agentes pedidos (ou todos, com ids None/[])."""
    alvos = [a for a in estado()["rodando"] if ids is None or a["id"] in ids]
    por_board = {slug: db for slug, db in boards()}
    feitos = []
    for a in alvos:
        db = por_board.get(a["board"])
        ok, msg = _cli(a["board"], "block", a["id"], "painel: parar")
        bloqueou = ok or (_status(db, a["id"]) == "blocked" if db else False)
        if not bloqueou:
            feitos.append({"id": a["id"], "titulo": a["titulo"], "parou": False, "motivo": msg or "não consegui bloquear"})
            continue
        encerrou, motivo = _encerrar(a["pid"], a["id"])
        feitos.append({"id": a["id"], "titulo": a["titulo"], "parou": encerrou, "motivo": motivo})
    return {"feitos": feitos, "fala": _fala_parada(feitos, len(alvos))}


def _fala_parada(feitos: list, pedidos: int) -> str:
    bons = [f for f in feitos if f["parou"]]
    ruins = [f for f in feitos if not f["parou"]]
    if not pedidos:
        return "Nada rodando para parar."
    fala = f"Parei {len(bons)} de {pedidos}."
    if ruins:
        fala += " Não consegui parar: " + "; ".join(f"{f['titulo']}, {f['motivo']}" for f in ruins) + "."
    return fala


def parar_tudo() -> dict:
    ESTOP.write_text(json.dumps({"reason": "painel: parar tudo", "engaged_at": int(time.time())}))
    r = parar(None)
    return {"feitos": r["feitos"], "parado": True,
            "fala": r["fala"] + " Nada novo começa até retomar."}


def retomar() -> dict:
    ESTOP.unlink(missing_ok=True)
    return {"parado": False, "fala": "Retomado. Volta a aceitar trabalho novo."}


class _Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):  # log de servidor local não serve a ninguém
        pass

    def _json(self, obj: dict, code: int = 200) -> None:
        corpo = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def _arquivo(self, nome: str) -> None:
        alvo = (RAIZ / nome).resolve()
        if RAIZ not in alvo.parents or not alvo.is_file():
            self.send_error(404)
            return
        corpo = alvo.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if self.path.startswith("/api/estado"):
            self._json(estado())
        elif self.path in ("/", "/index.html", "/parada.html"):
            self._arquivo("parada.html")
        else:
            self.send_error(404)

    def do_POST(self):
        # Header próprio: página de fora não consegue mandar sem preflight.
        if self.headers.get("X-Painel") != "1":
            self._json({"erro": "sem X-Painel"}, 403)
            return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            corpo = json.loads(self.rfile.read(n) or b"{}") if n else {}
        except ValueError:
            corpo = {}
        if self.path == "/api/parar":
            self._json(parar(corpo.get("ids") or None))
        elif self.path == "/api/parar-tudo":
            self._json(parar_tudo())
        elif self.path == "/api/retomar":
            self._json(retomar())
        else:
            self.send_error(404)


def main() -> None:
    srv = ThreadingHTTPServer(("127.0.0.1", PORTA), _Handler)
    url = f"http://127.0.0.1:{PORTA}/"
    print_(f"Painel de parada em {url} — Ctrl+C para fechar.")
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
