#!/usr/bin/env python3
"""Ponte mínima entre o painel e o STT local do Hermes.

Usa ``transcribe_audio_local_fallback``: o caminho passivo, que não instala
nada, não muda config e nunca cai para nuvem. Imprime um JSON de uma linha.

Uso: transcreve.py <arquivo de áudio>
"""
import json
import os
import sys

HERMES_AGENT = os.environ.get("HERMES_AGENT_DIR", "/home/fabri/.hermes/hermes-agent")


def main() -> int:
    if len(sys.argv) != 2:
        print(json.dumps({"ok": False, "erro": "uso: transcreve.py <arquivo de audio>"}))
        return 2
    caminho = sys.argv[1]
    if not os.path.isfile(caminho):
        print(json.dumps({"ok": False, "erro": "arquivo de audio nao encontrado"}))
        return 2

    sys.path.insert(0, HERMES_AGENT)
    import hermes_bootstrap  # noqa: F401 — prepara o venv do Hermes (sys.path) como o CLI faz

    from tools.transcription_tools import transcribe_audio_local_fallback

    r = transcribe_audio_local_fallback(caminho)
    texto = (r.get("transcript") or "").strip()
    print(
        json.dumps(
            {"ok": bool(r.get("success")) and bool(texto), "texto": texto, "erro": r.get("error")},
            ensure_ascii=False,
        )
    )
    return 0 if r.get("success") else 1


if __name__ == "__main__":
    sys.exit(main())
