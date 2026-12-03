#!/usr/bin/env bash
# Prova do login do painel, ponta a ponta, sem navegador: usa o mesmo POST que
# o formulário faz sem JavaScript (campo $ACTION_ID_), e depois confere que a
# sessão abre o painel, que /sair derruba a sessão e que senha errada volta
# com a mensagem em português.
#
# Uso:
#   supabase start          # pilha local (localhost:54321)
#   npm run build && npx next start -p 3902   # com NEXT_PUBLIC_SUPABASE_URL e
#                                             # NEXT_PUBLIC_SUPABASE_ANON_KEY
#   bash test/login-e2e.sh http://127.0.0.1:3902 alice@teste.local senha-forte-123
set -euo pipefail

PAINEL="${1:-http://127.0.0.1:3902}"
EMAIL="${2:?uso: login-e2e.sh <url> <email> <senha>}"
SENHA="${3:?falta a senha}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

falhou=0
confere() { # $1 = o que, $2 = esperado, $3 = obtido
  if [ "$2" = "$3" ]; then
    echo "ok   $1"
  else
    echo "FALHA $1: esperado $2, veio $3"
    falhou=1
  fi
}

sem_sessao=$(curl -s -o /dev/null -w '%{http_code}' "$PAINEL/")
confere "sem sessão cai na entrada" 307 "$sem_sessao"

curl -s -c "$TMP/jar" -o "$TMP/entrar.html" "$PAINEL/entrar"
AID=$(grep -o '\$ACTION_ID_[a-f0-9]*' "$TMP/entrar.html" | head -1)
[ -n "$AID" ] || { echo "FALHA: o formulário de entrada não trouxe o id da ação"; exit 1; }

errado=$(curl -s -o /dev/null -w '%{redirect_url}' -X POST "$PAINEL/entrar" \
  -H "Origin: $PAINEL" -F "$AID=" -F "de=/" -F "email=$EMAIL" -F "senha=errada")
case "$errado" in
  *erro=*) echo "ok   senha errada volta com erro" ;;
  *) echo "FALHA senha errada foi para $errado"; falhou=1 ;;
esac

certo=$(curl -s -o /dev/null -w '%{redirect_url}' -c "$TMP/jar2" -X POST "$PAINEL/entrar" \
  -H "Origin: $PAINEL" -F "$AID=" -F "de=/" -F "email=$EMAIL" -F "senha=$SENHA")
confere "senha certa entra" "$PAINEL/" "$certo"

depois=$(curl -s -b "$TMP/jar2" -o "$TMP/painel.html" -w '%{http_code}' "$PAINEL/")
confere "com sessão abre o painel" 200 "$depois"
grep -q "Mission Control" "$TMP/painel.html" && echo "ok   o painel é o Mission Control" || {
  echo "FALHA: a página aberta não tem o Mission Control"
  falhou=1
}

curl -s -b "$TMP/jar2" -c "$TMP/jar3" -o /dev/null "$PAINEL/sair"
fora=$(curl -s -b "$TMP/jar3" -o /dev/null -w '%{http_code}' "$PAINEL/")
confere "depois de sair cai na entrada" 307 "$fora"

exit "$falhou"
