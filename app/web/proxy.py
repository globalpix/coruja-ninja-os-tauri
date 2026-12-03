import http.server, socketserver, urllib.request, os, urllib.parse
TOKEN = open("/home/fabri/coruja-ninja-os/app/web/.segredo").read().strip()
UP="http://127.0.0.1:8081"; PAINEL="http://127.0.0.1:3901"; ROOT=os.environ.get("CORUJA_WEB", "/home/fabri/coruja-ninja-os/app/web")
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def _liberado(s):
        """Porta aberta na internet: sem o segredo, ninguém entra."""
        q = urllib.parse.parse_qs(urllib.parse.urlparse(s.path).query)
        if q.get("k", [""])[0] == TOKEN:
            return "novo"
        for parte in (s.headers.get("Cookie") or "").split(";"):
            nome, _, valor = parte.strip().partition("=")
            if nome == "coruja" and valor == TOKEN:
                return "ok"
        return ""
    def _portao(s):
        estado = s._liberado()
        if estado == "ok":
            return True
        if estado == "novo":
            # Sem redirecionamento: o Safari às vezes engole o 303 e fica em loop sem cookie.
            s._cookie = f"coruja={TOKEN}; Path=/; Max-Age=31536000; SameSite=Lax"
            return True
        corpo = b"403 - sem acesso"
        s.send_response(403); s.send_header("Content-Type","text/plain; charset=utf-8")
        s.send_header("Content-Length",str(len(corpo))); s.end_headers(); s.wfile.write(corpo)
        return False
    def _api(s, metodo):
        try:
            corpo = None
            if metodo == "POST":
                n = int(s.headers.get("Content-Length") or 0)
                corpo = s.rfile.read(n) if n else b""
            rq = urllib.request.Request(PAINEL+s.path, data=corpo, method=metodo)
            for h in ("content-type",):
                if s.headers.get(h): rq.add_header(h, s.headers[h])
            with urllib.request.urlopen(rq, timeout=300) as r:
                data = r.read(); ct = r.headers.get("Content-Type","application/json")
            s.send_response(200); s.send_header("Content-Type",ct)
            s.send_header("Content-Length",str(len(data))); s.end_headers(); s.wfile.write(data)
        except Exception as e:
            msg = ('{"erro":"%s"}' % str(e).replace('"',"'")).encode()
            s.send_response(502); s.send_header("Content-Type","application/json")
            s.send_header("Content-Length",str(len(msg))); s.end_headers(); s.wfile.write(msg)
    def do_POST(s):
        if not s._portao(): return
        s._api("POST")
    def do_GET(s):
        if not s._portao(): return
        if s.path.startswith("/api/"):
            return s._api("GET")
        if s.path.startswith("/index.ts.bundle"):
            try:
                rq=urllib.request.Request(UP+s.path,headers={"expo-platform":"web","Accept":"*/*"})
                with urllib.request.urlopen(rq,timeout=300) as r: data=r.read()
                s.send_response(200); s.send_header("Content-Type","application/javascript")
                s.send_header("Content-Length",str(len(data))); s.end_headers(); s.wfile.write(data)
            except Exception as e:
                s.send_error(502,str(e))
        else: super().do_GET()
    def end_headers(s):
        if getattr(s, "_cookie", None):
            s.send_header("Set-Cookie", s._cookie)
            s._cookie = None
        super().end_headers()
    def log_message(s, fmt, *a):
        import datetime
        with open("/home/fabri/.hermes/cache/scratch/proxy_acessos.log","a") as f:
            f.write(datetime.datetime.now().strftime("%H:%M:%S ") + (fmt % a) + "\n")
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(("0.0.0.0",8082),H).serve_forever()
