#!/usr/bin/env python3
"""Turnos, tempo médio de resposta e custo de hoje, lidos do state.db do Hermes.

O painel chama este arquivo com o caminho do banco. As datas são epoch em ponto
flutuante: comparar com data em texto devolve zero linhas.
"""

import json
import sqlite3
import sys

db = sys.argv[1]
c = sqlite3.connect(f"file:{db}?mode=ro", uri=True)

# Turno = resposta final: a próxima mensagem não é tool nem outro assistant.
# A espera conta do último pedido do usuário e ignora pausas acima de 30 min.
turnos, media = c.execute(
    f"""
    with hoje as (
      select id, session_id, role, timestamp from messages
      where date(timestamp,'unixepoch','localtime')=date('now','localtime')
    ), seq as (
      select id, session_id, role, timestamp,
             lead(role) over (partition by session_id order by id) prox,
             max(case when role='user' then timestamp end) over (
               partition by session_id order by id
               rows between unbounded preceding and current row) ultimo
      from hoje
    )
    select count(*), avg(timestamp - ultimo) from seq
    where role='assistant'
      and coalesce(prox,'') not in ('assistant','tool')
      and ultimo is not null
      and timestamp between ultimo and ultimo + 1800
    """
).fetchone()

custo = c.execute(
    """
    select coalesce(sum(estimated_cost_usd), 0) from sessions
    where last_activity_at is not null
      and date(last_activity_at,'unixepoch','localtime')=date('now','localtime')
    """
).fetchone()[0]

print(
    json.dumps(
        {
            "turnos": turnos or 0,
            "mediaSegundos": round(media, 1) if media else None,
            "custoUSD": round(custo or 0, 4),
        }
    )
)
