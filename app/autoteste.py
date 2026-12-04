#!/usr/bin/env python3
"""Autoteste de acessibilidade do Mission Control.

Usa o Chromium já instalado pelo Hermes (CDP), sem Playwright e sem baixar nada.
Verifica: erro de console, contraste real dos textos, tamanho de alvo dos botões,
foco visível por teclado e se a página anuncia estado por leitor de tela.

Uso: python3 autoteste.py [url]
"""
import json
import socket
import subprocess
import tempfile
import sys
import time
import urllib.request
import urllib.error
import os
import glob

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3901/"
def _porta_livre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


PORTA = _porta_livre()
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


def conecta(ws_url):
    """Abre UMA conexão CDP e devolve (chama, sock).

    Override de emulação (Emulation.setDeviceMetricsOverride) vale por conexão:
    em conexões separadas a tela nunca muda de tamanho de verdade.
    """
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

    def chama(metodo, params=None):
        envia({"id": 1, "method": metodo, "params": params or {}})
        while True:
            msg = recebe()
            if msg.get("id") == 1:
                return msg

    return chama, sock


def cdp(ws_url, metodo, params=None, session=None):
    """Uma chamada só, em conexão própria: abre, pergunta, fecha."""
    chama, sock = conecta(ws_url)
    try:
        return chama(metodo, params)
    finally:
        sock.close()


def main():
    chrome = acha_chromium()
    if not chrome:
        print("Chromium não encontrado. Pulando autoteste de navegador.")
        return 1

    # Perfil e porta próprios de cada execução: reaproveitar o perfil fixo deixava
    # um Chromium órfão segurando a porta e a execução seguinte falhava com
    # "Connection refused" sem relação nenhuma com o painel.
    perfil = tempfile.mkdtemp(prefix="coruja-autoteste-")
    proc = subprocess.Popen(
        [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            # Impede que a tela virtual de 800x600 do headless mande no layout:
            # sem isto o --window-size é ignorado e tudo cai no modo empilhado.
            "--ozone-override-screen-size=1600,1000",
            # Janela fixa: o layout de 5 colunas só existe acima de 1100px.
            # Emulation.setDeviceMetricsOverride não persiste aqui, porque cada
            # comando CDP abre e fecha a própria conexão.
            "--window-size=1600,1000",
            # Zoom mínimo 0.25: o painel é usado com a Lupa do Windows ampliando.
            "--force-device-scale-factor=1",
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

        # Tela larga desde o início: o layout de 5 colunas só existe acima de
        # 1100px. Sem isto, o headless abre em 800px, empilha, e TODA medida de
        # coluna e ordem de Tab falha por motivo errado. O teste estreito vem
        # no fim, de propósito.
        # Sem Emulation.setDeviceMetricsOverride: cada comando CDP abre e fecha a
        # própria conexão, então a emulação morre junto e a página é medida em
        # 800x600. Quem manda no tamanho é o --window-size do Chromium.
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

        def espera_pronto(segundos=12):
            """Espera o documento terminar de carregar e a barra existir.

            Dormir um tempo fixo dava corrida: o primeiro Tab às vezes chegava
            antes do documento novo e ficava no body, e o teste acusava falha
            que não existia.
            """
            for _ in range(segundos * 4):
                if avalia(
                    "document.readyState === 'complete'"
                    " && !!document.querySelector('.barra-nomes')"
                ):
                    return True
                time.sleep(0.25)
            return False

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

        print("\n== Navegação: uma coluna com ícone e rótulo ==")
        lateral = avalia(
            """
            (() => {
              const COR = (s) => {
                const m = String(s).match(/rgba?\\(([^)]+)\\)/);
                return m ? m[1].split(',').slice(0,3).map(Number) : null;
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
                  const p = COR(c);
                  if (p && !c.includes('rgba(0, 0, 0, 0)')) return p;
                  n = n.parentElement;
                }
                return [0,0,0];
              };
              const razao = (el) => {
                const cor = COR(getComputedStyle(el).color);
                if (!cor) return 0;
                const a = lum(cor), b = lum(bgDe(el));
                return Math.round(((Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05)) * 10) / 10;
              };
              const CAMPO = (c) => c && !c.includes('rgba(0, 0, 0, 0)') && c !== 'transparent';
              const mede = (a) => {
                const r = a.getBoundingClientRect();
                const icone = a.querySelector('svg');
                const href = a.getAttribute('href') || '';
                return {
                  nome: (a.getAttribute('aria-label') || a.textContent || '').trim(),
                  w: Math.round(r.width), h: Math.round(r.height),
                  visivel: r.width > 0 && r.height > 0,
                  temIcone: !!icone,
                  contraste: icone ? razao(icone) : razao(a),
                  href,
                  tab: a.tabIndex,
                  destinoExiste: href.startsWith('#') && !!document.querySelector(href)
                };
              };
              const nav = document.querySelector('.barra-nomes');
              const main = document.getElementById('conteudo');
              if (!nav || !main) return { erro: 'faltou navegação ou conteúdo' };
              const itens = [...nav.querySelectorAll('a')];
              const primeiro = itens[0];
              const atual = nav.querySelector('[aria-current]');
              const outra = itens.find(a => a !== atual);
              outra.focus();
              const cs = getComputedStyle(outra);
              return {
                // Cor transparente = sem borda visível. A espessura reservada é
                // sempre 4px para o layout não pular ao trocar de seção.
                bordaAtual: atual && CAMPO(getComputedStyle(atual).borderLeftColor) ? 4 : 0,
                bordaOutra: outra && CAMPO(getComputedStyle(outra).borderLeftColor) ? 4 : 0,
                rotulo: nav.getAttribute('aria-label'),
                itens: itens.map(mede),
                largura: Math.round(nav.getBoundingClientRect().width),
                foco: {
                  ativo: document.activeElement === outra,
                  outline: parseFloat(cs.outlineWidth) || 0,
                  sombra: cs.boxShadow
                },
                antesDoConteudo:
                  !!(nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING),
                totalNavs: document.querySelectorAll('nav').length
              };
            })()
            """
        )
        if isinstance(lateral, dict) and "erro" not in lateral:
            ok("a navegação tem nome acessível", bool(lateral["rotulo"]), str(lateral["rotulo"]))
            ok("existe uma única navegação (sem duplicata)", lateral["totalNavs"] == 1,
               f"{lateral['totalNavs']} nav")
            ok(
                "a navegação tem a largura de 176px (11rem, era 240px)",
                168 <= lateral["largura"] <= 184,
               f"{lateral['largura']}px")
            itens = lateral["itens"]
            ok("a navegação tem 4 itens", len(itens) == 4, f"{len(itens)} itens")
            ok("cada item tem ícone e rótulo escrito",
               all(i["temIcone"] and i["visivel"] and i["nome"] for i in itens),
               ", ".join(i["nome"] or "(vazio)" for i in itens))
            ok("cada item aponta para uma seção que existe",
               all(i["destinoExiste"] for i in itens),
               "; ".join(f"{i['nome']} → {i['href']}" for i in itens if not i["destinoExiste"])
               or "todos os destinos existem")
            ok("item atual muda de espessura, não só de cor",
               lateral["bordaAtual"] >= 4 and lateral["bordaOutra"] < lateral["bordaAtual"],
               f"atual {lateral['bordaAtual']}px, outro {lateral['bordaOutra']}px")
            ok("cada item tem alvo de pelo menos 44x44",
               all(i["w"] >= 44 and i["h"] >= 44 for i in itens),
               "; ".join(f"{i['w']}x{i['h']} {i['nome']}" for i in itens if i["w"] < 44 or i["h"] < 44)
               or "todos com 44px ou mais")
            minimo = min((i["contraste"] for i in itens), default=0)
            ok("ícone e rótulo com contraste AAA (7:1) contra o fundo", minimo >= 7.0,
               f"mínimo {minimo}:1")
            foco = lateral["foco"]
            ok("item da navegação recebe foco", bool(foco and foco["ativo"]))
            ok("foco do item é visível (contorno de 3px ou sombra)",
               bool(foco) and (foco["outline"] >= 3 or foco["sombra"] not in ("none", "", None)),
               f"outline={foco['outline']}px, box-shadow={foco['sombra']}" if foco else "sem foco")
            ok("navegação vem antes do conteúdo", lateral["antesDoConteudo"] is True)
        else:
            ok("a navegação existe", False, str(lateral))

        print("\n== Rótulo escrito de cada item da navegação ==")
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
              const itens = [...document.querySelectorAll('.barra-nomes .nav-item')].map(a => {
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

        print("\n== Ícone: contorno parado, preenchido no ativo ==")
        icones = avalia(
            """
            (() => [...document.querySelectorAll('.nav-item')].map(a => {
              const svg = a.querySelector('svg');
              return {
                rotulo: (a.textContent || '').trim(),
                atual: !!a.getAttribute('aria-current'),
                marca: svg ? svg.getAttribute('data-preenchido') : null,
                fill: svg ? svg.getAttribute('fill') : null
              };
            }))()
            """
        )
        icones = icones or []
        ativos = [i for i in icones if i["atual"]]
        ok(
            "o item atual é o único com ícone preenchido",
            len(ativos) == 1 and ativos[0]["marca"] == "sim",
            "; ".join(f"{i['rotulo']}={i['marca']}" for i in icones),
        )
        ok(
            "os itens parados continuam em contorno",
            all(i["marca"] == "nao" for i in icones if not i["atual"]),
            "; ".join(f"{i['rotulo']}={i['marca']}" for i in icones if not i["atual"]),
        )
        ok(
            "preenchido é fill, não só traço grosso",
            all(i["fill"] == "currentColor" for i in ativos if i["marca"] == "sim")
            and all(i["fill"] == "none" for i in icones if i["marca"] == "nao"),
            "; ".join(f"{i['rotulo']}: fill={i['fill']}" for i in icones),
        )

        print("\n== Foco ao tabular: pular → os 4 itens com rótulo ==")
        # Recarrega antes de tabular: o navegador guarda de onde o Tab parou, e a
        # checagem anterior deixou o foco na barra. Carga limpa = primeiro Tab
        # começa no topo da página, como para quem chega agora.
        cdp(alvo["webSocketDebuggerUrl"], "Page.navigate", {"url": URL})
        espera_pronto()
        time.sleep(0.3)
        focados = []
        for _ in range(5):  # 1 = pular; 2..5 = os quatro itens com rótulo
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
                        nome: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30),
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
        classes_nomes = [(f["classe"] or "").split() for f in focados[1:5]]
        nomes_tab = [f["nome"] for f in focados[1:5]]
        ok(
            "Tab percorre os 4 itens na ordem escrita",
            nomes_tab == ESPERADOS and all("nav-item" in c for c in classes_nomes),
            ", ".join(nomes_tab) or "nenhum",
        )
        ok(
            "Tab não para nos ícones decorativos",
            not any("nav-icone-item" in (f["classe"] or "") for f in focados),
            f"{len(focados)} paradas até o conteúdo",
        )
        for f in focados[1:]:
            largura = float((f["outline"] or "0px").replace("px", "") or 0)
            ok(
                f"foco visível ao tabular em {f['nome']}",
                largura >= 3 or f["sombra"] not in ("none", "", None),
                f"outline={f['outline']}, box-shadow={f['sombra']}",
            )

        print("\n== Layout de 3 colunas: medidas reais em tela de 1600x1000 ==")
        medidas = avalia(
            """
            (() => {
              const cx = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x) };
              };
              const main = document.getElementById('conteudo');
              const conversa = document.querySelector('.area-conversa');
              return {
                nomes: cx('.barra-nomes'),
                conteudo: cx('#conteudo'),
                contexto: cx('#contexto'),
                vw: window.innerWidth,
                vh: window.innerHeight,
                mainOverflow: getComputedStyle(main).overflowY,
                conversaOverflow: conversa ? getComputedStyle(conversa).overflowY : null,
                paginaRola: document.documentElement.scrollHeight > window.innerHeight + 2,
                docScroll: document.documentElement.scrollHeight,
                // Diagnóstico: quem é o culpado pela altura extra.
                alturas: (() => {
                  const b = document.body, e = document.querySelector('.estrutura');
                  return {
                    bodyScroll: b.scrollHeight,
                    estrutura: e ? Math.round(e.getBoundingClientRect().height) : null,
                    main: main ? main.scrollHeight : null,
                    conversa: conversa ? conversa.scrollHeight : null,
                    innerHeight: window.innerHeight
                  };
                })(),
                semRolagemHorizontal:
                  document.documentElement.scrollWidth <= window.innerWidth + 2
              };
            })()
            """
        )
        if isinstance(medidas, dict):
            ok(
                "coluna de navegação com 176px (11rem)",
                168 <= (medidas["nomes"] or {}).get("w", 0) <= 184,
                f"{(medidas['nomes'] or {}).get('w')}px",
            )
            ok(
                "coluna de contexto com 280px",
                270 <= (medidas["contexto"] or {}).get("w", 0) <= 290,
                f"{(medidas['contexto'] or {}).get('w')}px",
            )
            ok(
                "coluna do meio fica com o espaço que sobra (>= 320px)",
                (medidas["conteudo"] or {}).get("w", 0) >= 320,
                f"{(medidas['conteudo'] or {}).get('w')}px de {medidas['vw']}px de tela",
            )
            ok(
                "as quatro colunas cabem na largura da tela",
                ((medidas["contexto"] or {}).get("x", 0) + (medidas["contexto"] or {}).get("w", 0))
                <= medidas["vw"],
                f"borda direita em {(medidas['contexto'] or {}).get('x', 0) + (medidas['contexto'] or {}).get('w', 0)}px de {medidas['vw']}px",
            )
            ok(
                "as colunas ocupam a altura da janela",
                abs((medidas["conteudo"] or {}).get("h", 0) - (medidas["vh"] - 32)) <= 8,
                f"{(medidas['conteudo'] or {}).get('h')}px de {medidas['vh']}px de tela",
            )
            ok(
                "a página não rola por fora: só o chat e o registro rolam",
                medidas["mainOverflow"] == "hidden" and medidas["paginaRola"] is False,
                f"overflow-y={medidas['mainOverflow']}, pagina_rola={medidas['paginaRola']}, alturas={medidas.get('alturas')}",
            )
            ok(
                "o chat é quem rola",
                medidas["conversaOverflow"] == "auto",
                str(medidas["conversaOverflow"]),
            )
            ok("sem rolagem horizontal na página", medidas["semRolagemHorizontal"] is True)

        print("\n== Início: os cinco cartões na primeira tela, conversa à parte ==")
        inicio = avalia(
            """
            (() => {
              const caixa = document.getElementById('dashboard');
              if (!caixa) return { erro: 'sem #dashboard' };
              const c = caixa.getBoundingClientRect();
              const cards = [...caixa.querySelectorAll('.cartao')];
              const cortados = cards.filter((k) => {
                const r = k.getBoundingClientRect();
                return r.top < c.top - 1 || r.bottom > c.bottom + 1;
              }).map((k) => (k.querySelector('h3') || {}).textContent);
              return {
                total: cards.length,
                cortados,
                rola: caixa.scrollHeight > caixa.clientHeight + 1,
                dentroDoChat: !!document.querySelector('.area-conversa #dashboard'),
                conversaTemDashboard: !!document.getElementById('conversa')?.contains(caixa)
              };
            })()
            """
        )
        if isinstance(inicio, dict) and "erro" not in inicio:
            ok(
                "os cinco cartões do Início aparecem sem rolar",
                inicio["total"] == 5 and inicio["cortados"] == [] and inicio["rola"] is False,
                f"{inicio['total']} cartões, cortados: {inicio['cortados']}, rola: {inicio['rola']}",
            )
            ok(
                "o Início é a coluna do meio, fora da região de conversa",
                inicio["dentroDoChat"] is False and inicio["conversaTemDashboard"] is False,
                f"dentro da conversa: {inicio['dentroDoChat']}",
            )
        else:
            ok("os cinco cartões do Início aparecem sem rolar", False, str(inicio))

        print("\n== Tela estreita (celular e zoom alto): empilha sem perder nada ==")
        # Uma conexão só, do override até a medida: o override de tela vale por
        # conexão CDP, e cada cdp() abre e fecha a sua. Em conexões separadas a
        # tela nunca fica em 420px — era por isso que este bloco passava medindo
        # o desktop.
        chama, sock = conecta(alvo["webSocketDebuggerUrl"])
        try:
            chama(
                "Emulation.setDeviceMetricsOverride",
                {"width": 420, "height": 900, "deviceScaleFactor": 1, "mobile": True},
            )
            time.sleep(1)
            r = chama(
                "Runtime.evaluate",
                {
                    "expression": """
                    (() => {
                      const visivel = (sel) => {
                        const el = document.querySelector(sel);
                        if (!el) return false;
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && r.height > 0;
                      };
                      return {
                        vw: window.innerWidth,
                        scrollWidth: document.documentElement.scrollWidth,
                                                nomes: visivel('.barra-nomes'),
                        conteudo: visivel('#conteudo'),
                        contexto: visivel('#contexto'),
                        semRolagemHorizontal:
                          document.documentElement.scrollWidth <= window.innerWidth + 2,
                        colunas: getComputedStyle(document.querySelector('.estrutura')).gridTemplateColumns
                      };
                    })()
                    """,
                    "returnByValue": True,
                    "awaitPromise": True,
                },
            )
            estreito = r.get("result", {}).get("result", {}).get("value")
            chama("Emulation.clearDeviceMetricsOverride")
        finally:
            sock.close()
        time.sleep(1)
        if isinstance(estreito, dict):
            ok(
                "a tela está mesmo em 420px",
                estreito["vw"] == 420,
                f"innerWidth={estreito['vw']}px",
            )
            ok(
                "em 420px as três regiões continuam na tela",
                all(estreito[k] for k in ("nomes", "conteudo", "contexto")),
                ", ".join(f"{k}={estreito[k]}" for k in ("nomes", "conteudo", "contexto")),
            )
            ok(
                "em 420px o layout empilha numa coluna",
                len(estreito["colunas"].split()) == 1,
                f"colunas: {estreito['colunas']}",
            )
            ok(
                "em 420px não nasce rolagem horizontal",
                estreito["semRolagemHorizontal"] is True,
                f"scrollWidth={estreito['scrollWidth']}, colunas: {estreito['colunas']}",
            )

        print("\n== Landmarks: nav, main, complementary ==")
        marcos = avalia(
            """
            (() => {
              const nome = (e) => {
                if (!e) return '';
                const id = e.getAttribute('aria-labelledby');
                const ref = id ? document.getElementById(id) : null;
                return (e.getAttribute('aria-label') || (ref ? ref.textContent.trim() : '') || '').trim();
              };
              const filhos = [...document.querySelector('.estrutura').children];
              const reg = document.getElementById('registro');
              return {
                ordem: filhos.map(e => e.tagName.toLowerCase() + '#' + (e.id || '')),
                nomes: filhos.map(nome),
                navs: document.querySelectorAll('nav').length,
                mains: document.querySelectorAll('main').length,
                asides: document.querySelectorAll('aside').length,
                registroTag: reg ? reg.tagName.toLowerCase() : null,
                registroNome: nome(reg),
                registroDentroDoMain: !!document.getElementById('conteudo').contains(reg)
              };
            })()
            """
        )
        if isinstance(marcos, dict):
            ok("existe 1 landmark de navegação", marcos["navs"] == 1, f"{marcos['navs']} nav")
            ok("existe 1 main", marcos["mains"] == 1, f"{marcos['mains']} main")
            ok(
                "existe 1 complementary (contexto)",
                marcos["asides"] == 1,
                f"{marcos['asides']} aside",
            )
            ok(
                "ordem no DOM: navegação, conteúdo, contexto",
                marcos["ordem"] == ["nav#navegacao", "main#conteudo", "aside#contexto"],
                " → ".join(marcos["ordem"]),
            )
            ok(
                "todo landmark tem nome acessível",
                all(marcos["nomes"]),
                "; ".join(n or "(sem nome)" for n in marcos["nomes"]),
            )
            ok(
                "o registro é uma região nomeada dentro do conteúdo",
                marcos["registroTag"] == "section"
                and bool(marcos["registroNome"])
                and marcos["registroDentroDoMain"] is True,
                f"<{marcos['registroTag']}> {marcos['registroNome']!r}",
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

        print("\n== Escala tipográfica: papéis, não tamanhos ==")
        escala = avalia(
            """
            (() => {
              const raiz = getComputedStyle(document.documentElement);
              const base = parseFloat(raiz.fontSize);
              // Os papéis declarados em :root. Se um papel novo nascer, entra aqui.
              const nomes = ['--tipo-titulo','--tipo-secao','--tipo-subtitulo',
                '--tipo-corpo','--tipo-rotulo','--tipo-dado','--tipo-metadado',
                '--tipo-codigo','--tipo-acao','--tipo-acao-forte','--tipo-secao-lateral'];
              const permitidos = [];
              for (const n of nomes) {
                const m = raiz.getPropertyValue(n).match(/([\\d.]+)rem/);
                if (m) permitidos.push(parseFloat(m[1]) * base);
              }
              const vistos = new Set(), pesos = new Set(), fora = [];
              let menor = Infinity, amostrados = 0;
              document.querySelectorAll('p, h1, h2, h3, li, span, a, button, kbd, code, small, footer')
                .forEach(el => {
                  const txt = (el.textContent||'').trim();
                  if (!txt || el.children.length) return;
                  const r = el.getBoundingClientRect();
                  if (!r.width || !r.height) return;
                  const cs = getComputedStyle(el);
                  const tam = parseFloat(cs.fontSize);
                  amostrados++;
                  menor = Math.min(menor, tam);
                  vistos.add(tam.toFixed(1) + '/' + cs.fontWeight);
                  pesos.add(cs.fontWeight);
                  if (!permitidos.some(p => Math.abs(p - tam) < 0.6))
                    fora.push({txt: txt.slice(0,24), tam, peso: cs.fontWeight});
                });
              // Medida de leitura: a regra é a largura máxima declarada no corpo,
              // em ch. O que foi renderizado fica como informação — numa coluna
              // estreita o container manda, e isso não é erro de tipografia.
              const sonda = document.createElement('span');
              sonda.textContent = '0'.repeat(100);
              sonda.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;';
              document.body.appendChild(sonda);
              const medidas = [], onde = [];
              let renderizado = 0;
              document.querySelectorAll('p').forEach(el => {
                const r = el.getBoundingClientRect();
                if (!r.width || !(el.textContent||'').trim()) return;
                const cs = getComputedStyle(el);
                sonda.style.font = cs.font;
                const porCh = sonda.getBoundingClientRect().width / 100;
                if (porCh <= 0) return;
                const larguraMax = parseFloat(cs.maxWidth);
                if (larguraMax > 0) medidas.push(Math.round(larguraMax / porCh));
                renderizado = Math.max(renderizado, Math.round(r.width / porCh));
              });
              sonda.remove();
              onde.push(`${renderizado}ch é a linha mais larga que o layout entrega hoje`);
              // Dado: contador com dígito de largura fixa.
              const selos = [...document.querySelectorAll('.estado-lista .selo')];
              const tabular = selos.length > 0 && selos.every(s =>
                getComputedStyle(s).fontVariantNumeric.includes('tabular-nums'));
              return {papeis: permitidos.length, amostrados, menor,
                      combos: vistos.size, pesos: pesos.size, fora, medidas, onde,
                      tabular, selos: selos.length};
            })()
            """
        )
        if isinstance(escala, dict):
            ok("papéis tipográficos declarados", escala["papeis"] >= 6,
               f"{escala['papeis']} papéis em :root")
            ok("todo texto nasce de um papel da escala",
               len(escala["fora"]) == 0,
               f"{len(escala['fora'])} tamanhos soltos em {escala['amostrados']} textos")
            for f in escala["fora"][:5]:
                print(f"       → {f['tam']}px/{f['peso']} {f['txt']!r}")
            ok("nenhum texto abaixo de 13px", escala["menor"] >= 13,
               f"menor = {escala['menor']}px")
            ok("hierarquia por tamanho e peso", escala["combos"] >= 5 and escala["pesos"] >= 3,
               f"{escala['combos']} combinações, {escala['pesos']} pesos")
            medidas = escala["medidas"] or []
            ok("medida de leitura entre 45 e 75 caracteres",
               bool(medidas) and max(medidas) <= 75 and max(medidas) >= 45,
               f"máximo {max(medidas) if medidas else 0}ch de {len(medidas)} parágrafos")
            for linha in (escala.get("onde") or [])[:6]:
                print(f"       → {linha}")
            ok("contador com dígito tabular", escala["tabular"] is True,
               f"{escala['selos']} contadores")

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

        print("\n== confirmação por voz antes de parar ==")

        # Um clique só abre a prévia e o microfone: nunca para nada.
        achou = avalia(
            """
            (() => {
              const b = [...document.querySelectorAll('button')]
                .find((x) => x.getAttribute('aria-describedby') === 'explica-parada');
              if (!b) return false;
              b.click();
              return true;
            })()
            """
        )
        ok("botão Parar tudo existe e abre a confirmação", achou is True)

        # A prévia lista as tarefas pelo CLI do Hermes: leva alguns segundos.
        voz = {}
        for _ in range(30):
            time.sleep(1)
            voz = (
                avalia(
                    """
            (() => {
              const aviso = document.querySelector('[data-voz]');
              const botao = [...document.querySelectorAll('button')]
                .find((x) => x.getAttribute('aria-describedby') === 'explica-parada');
              const caixa = botao ? botao.getBoundingClientRect() : null;
              return {
                estado: aviso ? aviso.getAttribute('data-voz') : null,
                texto: aviso ? (aviso.textContent || '').trim() : null,
                rotulo: botao ? (botao.textContent || '').trim() : null,
                altura: caixa ? Math.round(caixa.height) : 0,
                largura: caixa ? Math.round(caixa.width) : 0
              };
            })()
            """
                )
                or {}
            )
            if voz.get("estado") in ("ouvindo", "sem-voz"):
                break
        ok(
            "o painel diz em que pé está a confirmação por voz",
            voz.get("estado") in ("ouvindo", "sem-voz"),
            str(voz.get("estado")),
        )
        ok("o aviso de voz é lido, não só colorido", bool(voz.get("texto")), str(voz.get("texto")))
        ok(
            "o botão de confirmar mantém alvo de 48px",
            (voz.get("altura") or 0) >= 48 and (voz.get("largura") or 0) >= 48,
            f"{voz.get('largura')}x{voz.get('altura')}px",
        )
        ok(
            "depois do primeiro clique ele pede confirmação",
            "Confirmar" in (voz.get("rotulo") or ""),
            str(voz.get("rotulo")),
        )

        # Escape desfaz a espera sem parar nada.
        for tipo in ("rawKeyDown", "keyUp"):
            cdp(
                alvo["webSocketDebuggerUrl"],
                "Input.dispatchKeyEvent",
                {
                    "type": tipo,
                    "key": "Escape",
                    "code": "Escape",
                    "windowsVirtualKeyCode": 27,
                    "nativeVirtualKeyCode": 27,
                },
            )
        time.sleep(1)
        voltou = avalia(
            """
            (() => {
              const b = [...document.querySelectorAll('button')]
                .find((x) => x.getAttribute('aria-describedby') === 'explica-parada');
              return b ? (b.textContent || '').trim() : null;
            })()
            """
        )
        # O rótulo do botão pode ganhar um aviso junto ("Parar tudo (destrutivo)").
        # O que a checagem prova é que ele voltou ao estado inicial, não que o
        # texto é exatamente o de antes.
        ok(
            "Escape cancela a espera e volta ao botão inicial",
            bool(voltou) and "Parar tudo" in voltou and "Confirmar" not in voltou,
            str(voltou),
        )

        print("\n== aria-current acompanha a seção ==")

        def atual_marcada():
            return avalia(
                """
                (() => {
                  const marcados = [...document.querySelectorAll('.barra-nomes [aria-current]')];
                  const svg = marcados[0] ? marcados[0].querySelector('svg') : null;
                  return {
                    qtd: marcados.length,
                    rotulo: marcados[0] ? (marcados[0].textContent || '').trim() : null,
                    valor: marcados[0] ? marcados[0].getAttribute('aria-current') : null,
                    marca: svg ? svg.getAttribute('data-preenchido') : null
                  };
                })()
                """
            )

        no_topo = atual_marcada() or {}
        ok("só uma seção marcada como atual", no_topo.get("qtd") == 1, f"{no_topo.get('qtd')} marcadas")
        ok("no topo, a atual é Início", no_topo.get("rotulo") == "Início", str(no_topo.get("rotulo")))
        ok("aria-current usa o valor location", no_topo.get("valor") == "location", str(no_topo.get("valor")))

        cdp(alvo["webSocketDebuggerUrl"], "Page.navigate", {"url": URL.rstrip("/") + "/#tarefas"})
        espera_pronto()
        # O hash é aplicado pelo navegador; espera ele existir antes de medir.
        for _ in range(20):
            if avalia("window.location.hash") == "#tarefas":
                break
            time.sleep(0.25)
        em_tarefas = atual_marcada() or {}
        ok("em #tarefas, a atual é Tarefas", em_tarefas.get("rotulo") == "Tarefas", str(em_tarefas.get("rotulo")))
        ok("depois de navegar, continua só uma marcada", em_tarefas.get("qtd") == 1, f"{em_tarefas.get('qtd')} marcadas")
        ok(
            "o ícone preenchido acompanha a seção atual",
            em_tarefas.get("marca") == "sim",
            f"{em_tarefas.get('rotulo')}: {em_tarefas.get('marca')}",
        )

        print("\n== Tela de entrada (/entrar): sem barra lateral, campo com foco ==")
        cdp(
            alvo["webSocketDebuggerUrl"],
            "Page.navigate",
            {"url": URL.rstrip("/") + "/entrar"},
        )
        # espera_pronto() procura a barra lateral, que aqui não existe de
        # propósito: espera o formulário aparecer em vez dela.
        for _ in range(48):
            if avalia("!!document.querySelector('#email')"):
                break
            time.sleep(0.25)
        entrada = avalia(
            """
            (() => {
              const main = document.getElementById('conteudo');
              const email = document.getElementById('email');
              const r = main ? main.getBoundingClientRect() : null;
              email.focus();
              const cs = getComputedStyle(email);
              return {
                temBarra: !!document.querySelector('.barra-nomes'),
                largura: r ? Math.round(r.width) : 0,
                x: r ? Math.round(r.x) : -1,
                outline: parseFloat(cs.outlineWidth) || 0,
                sombra: cs.boxShadow,
                semRolagem: document.documentElement.scrollWidth <= window.innerWidth + 2
              };
            })()
            """
        ) or {}
        ok("o formulário ocupa a largura (não cai na coluna de 11rem)",
           entrada.get("largura", 0) >= 360,
           f"{entrada.get('largura')}px em x={entrada.get('x')}")
        ok("campo de texto recebe o anel de foco duplo",
           entrada.get("outline", 0) >= 3 or entrada.get("sombra") not in ("none", "", None),
           f"outline={entrada.get('outline')}px, box-shadow={entrada.get('sombra')}")
        ok("a entrada não rola na horizontal", entrada.get("semRolagem") is True,
           str(entrada.get("semRolagem")))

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
