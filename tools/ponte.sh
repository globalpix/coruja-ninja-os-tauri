#!/usr/bin/env bash
# Ponte Coruja: expoe um backend OpenAI-compativel em 127.0.0.1:8645.
# Hoje fala com o OpenCode Go (assinatura) e adiciona o header x-opencode-session.
set -euo pipefail
exec python3 - "${PORT:-8645}" <<'PY'
import json, os, sys, httpx
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.environ.get("CORUJA_BASE", "https://opencode.ai/zen/go").rstrip("/")
KEY_ENV = os.environ.get("CORUJA_KEY_ENV", "OPENCODE_GO_API_KEY")
PORT = int(sys.argv[1])
MODELS = [m.strip() for m in os.environ.get("CORUJA_MODELS", "deepseek-v4.1-flash").split(",") if m.strip()]

def key():
    for line in open(os.path.expanduser("~/.hermes/.env"), encoding="utf-8", errors="replace"):
        if line.startswith(KEY_ENV + "="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("chave nao encontrada em ~/.hermes/.env")

class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _proxy(self, method):
        n = int(self.headers.get("content-length") or 0)
        body = self.rfile.read(n) if n else None
        h = {"Authorization": "Bearer " + key(),
             "x-opencode-session": "coruja-ponte",
             "Content-Type": "application/json"}
        with httpx.stream(method, BASE + self.path, headers=h, content=body, timeout=300) as r:
            self.send_response(r.status_code)
            for k, v in r.headers.items():
                if k.lower() not in ("content-length", "transfer-encoding", "connection",
                                "content-encoding"):  # httpx ja entrega decodificado
                    self.send_header(k, v)
            self.send_header("Transfer-Encoding", "chunked")
            self.end_headers()
            for chunk in r.iter_bytes():
                if chunk:
                    self.wfile.write(b"%x\r\n%s\r\n" % (len(chunk), chunk))
                    self.wfile.flush()
            self.wfile.write(b"0\r\n\r\n")

    def do_GET(self):
        # O upstream (OpenCode Go) nao expoe /v1/models; o OpenJarvis exige 200
        # no health check, entao respondemos a lista localmente.
        if self.path.rstrip("/").endswith("/models"):
            body = json.dumps({"object": "list", "data": [{"id": m, "object": "model"}
                                                          for m in MODELS]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        self._proxy("GET")
    def do_POST(self): self._proxy("POST")
    def log_message(self, *a): pass

print("ponte coruja ->", BASE, "porta", PORT, flush=True)
ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
PY
