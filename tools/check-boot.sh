#!/usr/bin/env bash
# Check de boot do Coruja Ninja OS: uma linha por serviço, "no ar" ou "fora".
# Uso: bash tools/check-boot.sh   (sai 0 sempre; o texto é o resultado)
set -u
ok() { printf '%-22s no ar\n' "$1"; }
no() { printf '%-22s FORA  %s\n' "$1" "${2:-}"; }
probe() { curl -fsS -m "${3:-3}" -o /dev/null "$2" 2>/dev/null; }

probe x http://127.0.0.1:8000/health && ok "honcho (memoria)" || no "honcho (memoria)"
probe x http://127.0.0.1:11434/api/tags && ok "ollama (modelos locais)" || no "ollama (modelos locais)"
probe x http://127.0.0.1:8645/ && ok "ponte openjarvis" || no "ponte openjarvis" "opcional"

# Hermes: o gateway é o que o desktop usa; a porta vem do config, não chutamos.
gw_port=$(python3 - <<'PY' 2>/dev/null
import re,pathlib
p = pathlib.Path.home()/".hermes/config.yaml"
if p.exists():
    m = re.search(r"^\s*gateway:\s*$", p.read_text(), re.M)
    if m:
        tail = p.read_text()[m.end():][:400]
        q = re.search(r"^\s*port:\s*(\d+)", tail, re.M)
        if q: print(q.group(1))
PY
)
if [ -n "${gw_port:-}" ]; then
  probe x "http://127.0.0.1:$gw_port/" && ok "hermes gateway :$gw_port" || no "hermes gateway :$gw_port"
else
  printf '%-22s %s\n' "hermes gateway" "porta nao encontrada no config (normal em WSL)"
fi

# Cofre Obsidian (mount do Windows; pode nao existir fora do WSL)
vault=/mnt/c/Users/fabri/SegundoCerebro
[ -d "$vault" ] && ok "cofre obsidian" || no "cofre obsidian" "sem mount"
