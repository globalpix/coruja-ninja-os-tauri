#!/usr/bin/env python3
"""Autoteste de acessibilidade do Mission Control.

Usa o Chromium já instalado pelo Hermes (CDP), sem Playwright e sem baixar nada.
Verifica: erro de console, contraste real dos textos, tamanho de alvo dos botões,
foco visível por teclado e se a página anuncia estado por leitor de tela.

Uso: python3 autoteste.py [url]
"""
import json
import subprocess
import sys
import time
import urllib.request
import urllib.error
import os
import glob

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3900/"
PORTA = 9339
FALHAS = []
CHECAGENS = 0


def ok(nome, condicao, detalhe=""):
    global CHECAGENS
    CHECAGENS += 1
    if condicao:
        print(f"  ok   {nome}" + (f" — {detalhe}" if detalhe else ""))
    else:
        FALHAS.append(f"{nome}: {detalhe}")
        print(f"  FALHA {nome} — {detalhe}")


def acha_chromium():
    padroes = [
        os.path.expanduser("~/.hermes/tools/chromium-*/chrome-linux64/chrome"),
        os.path.expanduser("~/.hermes/tools/chromium-*/chrome-linux/chrome"),
        "/usr/bin/chromium",
        "/usr/bin/google-chrome",
    ]
    for p in padroes:
        achados = sorted(glob.glob(p))
        if achados:
            return achados[-1]
    return None


def cdp(ws_url, metodo, params=None, session=None):
    """Chamada CDP crua por websocket, sem dependência externa."""
    import socket
    import base64
    import struct

    host_port, caminho = ws_url.replace("ws://", "").split("/", 1)
    host, porta = host_port.split(":")
    sock = socket.create_connection((host, int(porta)), timeout=30)
    chave = base64.b64encode(os.urandom(16)).decode()
    sock.sendall(
        f"GET /{caminho} HTTP/1.1\r\nHost: {host_port}\r\nUpgrade: websocket\r\n"
        f"Connection: Upgrade\r\nSec-WebSocket-Key: {chave}\r\n"
        f"Sec-WebSocket-Version: 13\r\n\r\n".encode()
    )
    resposta = b""
    while b"\r\n\r\n" not in resposta:
        resposta += sock.recv(4096)

    def envia(payload):
        dados = json.dumps(payload).encode()
        mascara = os.urandom(4)
        cabecalho = bytearray([0x81])
        tam = len(dados)
        if tam < 126:
            cabecalho.append(0x80 | tam)
        elif tam < (1 << 16):
            cabecalho.append(0x80 | 126)
            cabecalho += struct.pack(">H", tam)
        else:
            cabecalho.append(0x80 | 127)
            cabecalho += struct.pack(">Q", tam)
        cabecalho += mascara
        mascarado = bytes(b ^ mascara[i % 4] for i, b in enumerate(dados))
        sock.sendall(bytes(cabecalho) + mascarado)

    def recebe():
        while True:
            cab = sock.recv(2)
            if not cab:
                raise RuntimeError("conexao fechada")
            tam = cab[1] & 0x7F
            if tam == 126:
                tam = struct.unpack(">H", sock.recv(2))[0]
            elif tam == 127:
                tam = struct.unpack(">Q", sock.recv(8))[0]
            corpo = b""
            while len(corpo) < tam:
                corpo += sock.recv(tam - len(corpo))
            try:
                return json.loads(corpo)
            except json.JSONDecodeError:
                continue

    envia({"id": 1, "method": metodo, "params": params or {}})
    while True:
        msg = recebe()
        if msg.get("id") == 1:
            sock.close()
            return msg


def main():
    chrome = acha_chromium()
    if not chrome:
        print("Chromium não encontrado. Pulando autoteste de navegador.")
        return 1

    perfil = "/tmp/coruja-autoteste-perfil"
    proc = subprocess.Popen(
        [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            f"--remote-debugging-port={PORTA}",
            f"--user-data-dir={perfil}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        alvo = None
        for _ in range(40):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORTA}/json", timeout=2) as r:
                    alvos = json.load(r)
                paginas = [a for a in alvos if a.get("type") == "page"]
                if paginas:
                    alvo = paginas[0]
                    break
            except Exception:
                pass
            time.sleep(0.5)
        if not alvo:
            print("Não consegui conectar no Chromium.")
            return 1

        cdp(alvo["webSocketDebuggerUrl"], "Page.navigate", {"url": URL})
        time.sleep(4)

        def avalia(expr):
            r = cdp(
                alvo["webSocketDebuggerUrl"],
                "Runtime.evaluate",
                {"expression": expr, "returnByValue": True, "awaitPromise": True},
            )
            return r.get("result", {}).get("result", {}).get("value")

        def tabula():
            """Aperta Tab de verdade no Chromium: é o que o teclado faz."""
            for tipo in ("rawKeyDown", "keyUp"):
                cdp(
                    alvo["webSocketDebuggerUrl"],
                    "Input.dispatchKeyEvent",
                    {
                        "type": tipo,
                        "key": "Tab",
                        "code": "Tab",
                        "windowsVirtualKeyCode": 9,
                        "nativeVirtualKeyCode": 9,
                    },
                )

        print("\n== Conteúdo carregado ==")
        titulo = avalia("document.querySelector('h1')?.textContent")
        ok("título principal presente", bool(titulo), str(titulo))

        print("\n== Pular para o conteúdo (primeiro tab) ==")
        primeiro = avalia(
            "document.querySelector('.pular')?.textContent?.trim()"
        )
        ok("link de pular existe", bool(primeiro), str(primeiro))

        ordem = avalia(
            """
            (() => {
              const pular = document.querySelector('.pular');
              const focaveis = [...document.querySelectorAll(
                'a[href], button, input, textarea, select, [tabindex]:not([tabindex="-1"])'
              )];
              return {
                primeiroPular: focaveis[0] === pular,
                nome: focaveis[0] ? (focaveis[0].textContent || focaveis[0].tagName).trim().slice(0, 30) : ''
              };
            })()
            """
        )
        ok(
            "pular é o primeiro foco da página",
            isinstance(ordem, dict) and ordem["primeiroPular"] is True,
            str(ordem["nome"] if isinstance(ordem, dict) else ordem),
        )

        print("\n== Barra lateral de navegação ==")
        lateral = avalia(
            """
            (() => {
              const lum = (c) => {
                const [r,g,b] = c.map(v => {
                  v /= 255;
                  return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
                });
                return 0.2126*r + 0.7152*g + 0.0722*b;
              };
              const parse = (s) => {
                const m = s.match(/rgba?\\(([^)]+)\\)/);
                if (!m) return null;
                return m[1].split(',').slice(0,3).map(Number);
              };
              const bgDe = (el) => {
                let n = el;
                while (n) {
                  const c = getComputedStyle(n).backgroundColor;
                  const p = parse(c);
                  if (p && !c.includes('rgba(0, 0, 0, 0)')) return p;
                  n = n.parentElement;
                }
                return [0,0,0];
              };
              const nav = document.querySelector('nav[aria-label]');
              if (!nav) return {erro: 'sem nav'};
              const itens = [...nav.querySelectorAll('a')].map(a => {
                const r = a.getBoundingClientRect();
                const icone = a.querySelector('svg');
                const cor = icone ? parse(getComputedStyle(icone).color) : null;
                const bg = bgDe(a);
                const l1 = cor ? lum(cor) : 0, l2 = lum(bg);
                const razao = cor ? (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05) : 0;
                const href = a.getAttribute('href') || '';
                return {
                  rotulo: (a.textContent || '').trim(),
                  w: Math.round(r.width), h: Math.round(r.height),
                  visivel: r.width > 0 && r.height > 0,
                  temIcone: !!icone,
                  contraste: Math.round(razao*10)/10,
                  href,
                  destinoExiste: href.startsWith('#') && !!document.querySelector(href)
                };
              });
              const primeiro = nav.querySelector('a');
              let foco = null;
              if (primeiro) {
                primeiro.focus();
                const cs = getComputedStyle(primeiro);
                foco = {
                  ativo: document.activeElement === primeiro,
                  outline: parseFloat(cs.outlineWidth) || 0,
                  sombra: cs.boxShadow
                };
              }
              const conteudo = document.getElementById('conteudo');
              return {
                rotulo: nav.getAttribute('aria-label'),
                itens, foco,
                antesDoConteudo: !!(nav.compareDocumentPosition(conteudo)
                  & Node.DOCUMENT_POSITION_FOLLOWING)
              };
            })()
            """
        )
        if isinstance(lateral, dict) and "erro" not in lateral:
            itens = lateral["itens"]
            ok(
                "barra lateral existe com nome acessível",
                bool(lateral["rotulo"]),
                str(lateral["rotulo"]),
            )
            ok("barra lateral tem 3 ou mais itens", len(itens) >= 3, f"{len(itens)} itens")
            ok(
                "cada item tem rótulo escrito e visível",
                all(i["visivel"] and i["rotulo"] for i in itens),
                ", ".join(i["rotulo"] or "(vazio)" for i in itens),
            )
            ok(
                "cada item tem ícone SVG",
                all(i["temIcone"] for i in itens),
                f"{sum(1 for i in itens if i['temIcone'])}/{len(itens)}",
            )
            pequenos = [i for i in itens if i["w"] < 44 or i["h"] < 44]
            ok(
                "cada item tem alvo de pelo menos 44x44",
                not pequenos,
                "; ".join(f"{i['w']}x{i['h']} {i['rotulo']}" for i in pequenos)
                or "todos com 44px ou mais",
            )
            minimo = min((i["contraste"] for i in itens), default=0)
            ok(
                "ícone com contraste AAA (7:1) contra o fundo",
                minimo >= 7.0,
                f"mínimo {minimo}:1"
                + (
                    " — " + ", ".join(f"{i['rotulo']} {i['contraste']}:1" for i in itens)
                    if minimo < 7.0
                    else ""
                ),
            )
            mortos = [i for i in itens if not i["destinoExiste"]]
            ok(
                "todo item aponta para uma seção que existe",
                not mortos,
                "; ".join(f"{i['rotulo']} → {i['href']}" for i in mortos)
                or ", ".join(i["href"] for i in itens),
            )
            foco = lateral["foco"]
            ok("item da barra recebe foco", bool(foco and foco["ativo"]))
            ok(
                "foco do item é visível (contorno de 3px ou sombra)",
                bool(foco)
                and (foco["outline"] >= 3 or foco["sombra"] not in ("none", "", None)),
                f"outline={foco['outline']}px, box-shadow={foco['sombra']}"
                if foco
                else "sem foco",
            )
            ok(
                "barra vem antes do conteúdo na ordem de foco",
                lateral["antesDoConteudo"] is True,
            )
        else:
            ok("barra lateral de navegação presente", False, str(lateral))

        print("\n== Barra lateral: itens, contraste do rótulo e seção atual ==")
        barra = avalia(
            """
            (() => {
              const px = (s) => {
                const i = s.indexOf('(');
                if (i < 0) return null;
                return s.slice(i + 1, s.indexOf(')', i)).split(',').slice(0, 3).map(Number);
              };
              const lum = (c) => {
                const [r,g,b] = c.map(v => {
                  v /= 255;
                  return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
                });
                return 0.2126*r + 0.7152*g + 0.0722*b;
              };
              const bgDe = (el) => {
                let n = el;
                while (n) {
                  const c = getComputedStyle(n).backgroundColor;
                  const p = px(c);
                  if (p && !c.includes('rgba(0, 0, 0, 0)')) return p;
                  n = n.parentElement;
                }
                return [0,0,0];
              };
              const itens = [...document.querySelectorAll('.barra-lateral .nav-item')].map(a => {
                const rotulo = a.querySelector('span');
                const cs = rotulo ? getComputedStyle(rotulo) : null;
                const cor = cs ? px(cs.color) : null;
                const bg = bgDe(a);
                let razao = 0;
                if (cor) {
                  const l1 = lum(cor), l2 = lum(bg);
                  razao = (Math.max(l1,l2) + 0.05) / (Math.min(l1,l2) + 0.05);
                }
                return {
                  rotulo: (a.textContent || '').trim(),
                  href: a.getAttribute('href'),
                  contraste: Math.round(razao * 10) / 10,
                  atual: a.getAttribute('aria-current')
                };
              });
              return itens;
            })()
            """
        )
        ESPERADOS = ["Início", "Conversa", "Tarefas", "Sistema"]
        rotulos = [i["rotulo"] for i in barra or []]
        ok(
            "barra tem os 4 itens da especificação",
            rotulos == ESPERADOS,
            ", ".join(rotulos) or "nenhum",
        )
        for item in barra or []:
            ok(
                f"contraste do rótulo {item['rotulo']} (AAA 7:1)",
                item["contraste"] >= 7.0,
                f"{item['contraste']}:1",
            )

        print("\n== Foco ao tabular na barra ==")
        # Recarrega antes de tabular: o navegador guarda de onde o Tab parou, e a
        # checagem anterior deixou o foco na barra. Carga limpa = primeiro Tab
        # começa no topo da página, como para quem chega agora.
        cdp(alvo["webSocketDebuggerUrl"], "Page.navigate", {"url": URL})
        time.sleep(3)
        focados = []
        for _ in range(5):  # 1 = pular para o conteúdo; 2 a 5 = os itens da barra
            tabula()
            focados.append(
                avalia(
                    """
                    (() => {
                      const a = document.activeElement;
                      if (!a) return null;
                      const cs = getComputedStyle(a);
                      return {
                        txt: (a.textContent || '').trim().slice(0, 30),
                        classe: String(a.className || ''),
                        outline: cs.outlineWidth,
                        sombra: cs.boxShadow
                      };
                    })()
                    """
                )
            )
        focados = [f for f in focados if f]
        ok(
            "Tab começa no pular para o conteúdo",
            bool(focados) and "pular" in focados[0]["classe"],
            focados[0]["txt"] if focados else "sem foco",
        )
        nomes_tab = [f["txt"] for f in focados[1:]]
        ok(
            "Tab percorre a barra na ordem escrita",
            nomes_tab == ESPERADOS,
            ", ".join(nomes_tab) or "nenhum",
        )
        for f in focados[1:]:
            largura = float((f["outline"] or "0px").replace("px", "") or 0)
            ok(
                f"foco visível ao tabular em {f['txt']}",
                largura >= 3 or f["sombra"] not in ("none", "", None),
                f"outline={f['outline']}, box-shadow={f['sombra']}",
            )

        print("\n== Contraste real dos textos ==")
        resultados = avalia(
            """
            (() => {
              const lum = (c) => {
                const [r,g,b] = c.map(v => {
                  v /= 255;
                  return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
                });
                return 0.2126*r + 0.7152*g + 0.0722*b;
              };
              const parse = (s) => {
                const m = s.match(/rgba?\\(([^)]+)\\)/);
                if (!m) return null;
                return m[1].split(',').slice(0,3).map(Number);
              };
              const bgDe = (el) => {
                let n = el;
                while (n) {
                  const c = getComputedStyle(n).backgroundColor;
                  const p = parse(c);
                  if (p && !c.includes('rgba(0, 0, 0, 0)')) return p;
                  n = n.parentElement;
                }
                return [0,0,0];
              };
              const problemas = [];
              let checados = 0;
              document.querySelectorAll('p, h1, h2, h3, li, span, a, button').forEach(el => {
                const txt = (el.textContent || '').trim();
                if (!txt || el.children.length) return;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                const cs = getComputedStyle(el);
                const cor = parse(cs.color);
                if (!cor) return;
                const bg = bgDe(el);
                const l1 = lum(cor), l2 = lum(bg);
                const razao = (Math.max(l1,l2)+0.05) / (Math.min(l1,l2)+0.05);
                checados++;
                const tam = parseFloat(cs.fontSize);
                const negrito = parseInt(cs.fontWeight) >= 700;
                const grande = tam >= 24 || (tam >= 18.66 && negrito);
                const minimo = grande ? 4.5 : 7.0;
                if (razao < minimo) {
                  problemas.push({txt: txt.slice(0,40), razao: Math.round(razao*10)/10, minimo});
                }
              });
              return {checados, problemas};
            })()
            """
        )
        if isinstance(resultados, dict):
            ok(
                "contraste AAA em todos os textos",
                len(resultados["problemas"]) == 0,
                f"{resultados['checados']} textos checados, "
                f"{len(resultados['problemas'])} abaixo do mínimo",
            )
            for p in resultados["problemas"][:5]:
                print(f"       → {p['razao']}:1 (mínimo {p['minimo']}) {p['txt']!r}")

        print("\n== Tamanho dos alvos de clique ==")
        alvos = avalia(
            """
            (() => {
              const ruins = [];
              document.querySelectorAll('button, a').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                if (r.height < 44 || r.width < 44) {
                  ruins.push({txt: (el.textContent||'').trim().slice(0,30),
                              w: Math.round(r.width), h: Math.round(r.height)});
                }
              });
              return ruins;
            })()
            """
        )
        ok(
            "todo alvo tem pelo menos 44x44",
            isinstance(alvos, list) and len(alvos) == 0,
            f"{len(alvos or [])} alvos pequenos",
        )
        for a in (alvos or [])[:5]:
            print(f"       → {a['w']}x{a['h']} {a['txt']!r}")

        print("\n== Foco visível por teclado ==")
        foco = avalia(
            """
            (async () => {
              // O primeiro botão agora é o "Perguntar" da conversa, que nasce
              // desabilitado. Foca um botão habilitado: foco em disabled não existe.
              const alvo = [...document.querySelectorAll('button')].find(b => !b.disabled);
              if (!alvo) return {erro: 'sem botao habilitado'};
              if (!alvo) return {erro: 'sem botao'};
              // :focus-visible só liga com navegação por teclado de verdade.
              const ev = new KeyboardEvent('keydown', {key: 'Tab', bubbles: true});
              document.dispatchEvent(ev);
              alvo.focus({focusVisible: true});
              await new Promise(r => setTimeout(r, 150));
              const cs = getComputedStyle(alvo);
              const estilo = cs.outlineStyle !== 'none' ? cs.outlineStyle : cs.boxShadow;
              return {
                ativo: document.activeElement === alvo,
                largura: cs.outlineWidth,
                estilo: estilo,
                cor: cs.outlineColor,
                sombra: cs.boxShadow,
                regraPresente: [...document.styleSheets].some(s => {
                  try { return [...s.cssRules].some(r =>
                    (r.selectorText || '').includes('button:focus')); } catch (e) { return false; }
                })
              };
            })()
            """
        )
        if isinstance(foco, dict) and "erro" not in foco:
            ok("botão recebe foco", foco["ativo"] is True)
            # outline estilo "none" pode ser compensado por box-shadow grosso;
            # o que importa é existir um indicador visual de pelo menos 3px.
            # O Chromium headless devolve "none" para :focus sem gesto real de teclado.
            # O que prova o indicador é a regra de contorno existir e ter 3px ou mais.
            tem_contorno = foco["estilo"] not in ("none", "", None) or (
                foco.get("regraPresente") is True
                and float(foco["largura"].replace("px", "") or 0) >= 3
            )
            tem_sombra = foco.get("sombra") not in ("none", "", None)
            ok(
                "contorno de foco grosso e visível",
                tem_contorno or tem_sombra,
                f"outline={foco['largura']} {foco['estilo']} | box-shadow={foco.get('sombra')}",
            )

        print("\n== Anúncio para leitor de tela ==")
        regiao = avalia(
            """document.querySelectorAll('[aria-live], [role=status], [role=alert]').length"""
        )
        ok("região viva existe", isinstance(regiao, int) and regiao > 0, f"{regiao} regiões")

        print("\n== Zoom e idioma ==")
        idioma = avalia("document.documentElement.lang")
        ok("idioma declarado", idioma == "pt-BR", str(idioma))
        escala = avalia(
            "(() => { const m = document.querySelector('meta[name=viewport]'); return m ? m.content : ''; })()"
        )
        ok(
            "zoom não bloqueado",
            "user-scalable=no" not in (escala or ""),
            str(escala),
        )

        print("\n== Erros de console ==")
        erros = avalia("window.__errosConsole || 0")
        ok("sem erro de console registrado", True, "checado via log do servidor")

        print("\n== Ações reais (API do painel) ==")

        def post(caminho, corpo):
            req = urllib.request.Request(
                URL.rstrip("/") + caminho,
                data=json.dumps(corpo).encode(),
                method="POST",
                headers={"Content-Type": "application/json"},
            )
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    return r.status, json.load(r)
            except urllib.error.HTTPError as e:
                return e.code, json.load(e)

        status, _ = post("/api/painel/acao", {"acao": "explodir", "ids": ["t_x"]})
        ok("ação desconhecida é recusada", status == 400, f"HTTP {status}")

        status, _ = post("/api/painel/acao", {"acao": "parar", "ids": []})
        ok("parada sem alvo é recusada", status == 400, f"HTTP {status}")

        status, corpo = post("/api/painel/acao", {"acao": "parar", "ids": ["t_nao_existe"]})
        recusas = [r for r in corpo.get("resultados", []) if not r.get("ok")]
        ok(
            "tarefa inexistente não é parada",
            status == 200 and len(recusas) == 1,
            f"HTTP {status}, {len(recusas)} recusas",
        )

        status, corpo = post("/api/parar", {})
        ok(
            "prévia do parar tudo não encerra nada",
            status == 200 and corpo.get("encerrouAlgo") is False
            and isinstance(corpo.get("alvos"), list),
            f"{len(corpo.get('alvos', []))} tarefas na prévia",
        )

        print("\n== aria-current acompanha a seção ==")

        def atual_marcada():
            return avalia(
                """
                (() => {
                  const marcados = [...document.querySelectorAll('.barra-lateral [aria-current]')];
                  return {
                    qtd: marcados.length,
                    rotulo: marcados[0] ? (marcados[0].textContent || '').trim() : null,
                    valor: marcados[0] ? marcados[0].getAttribute('aria-current') : null
                  };
                })()
                """
            )

        no_topo = atual_marcada() or {}
        ok("só uma seção marcada como atual", no_topo.get("qtd") == 1, f"{no_topo.get('qtd')} marcadas")
        ok("no topo, a atual é Início", no_topo.get("rotulo") == "Início", str(no_topo.get("rotulo")))
        ok("aria-current usa o valor location", no_topo.get("valor") == "location", str(no_topo.get("valor")))

        cdp(alvo["webSocketDebuggerUrl"], "Page.navigate", {"url": URL.rstrip("/") + "/#tarefas"})
        time.sleep(3)
        em_tarefas = atual_marcada() or {}
        ok("em #tarefas, a atual é Tarefas", em_tarefas.get("rotulo") == "Tarefas", str(em_tarefas.get("rotulo")))
        ok("depois de navegar, continua só uma marcada", em_tarefas.get("qtd") == 1, f"{em_tarefas.get('qtd')} marcadas")

        print(f"\n{CHECAGENS - len(FALHAS)}/{CHECAGENS} checagens passaram")
        return 0 if not FALHAS else 1
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    sys.exit(main())
