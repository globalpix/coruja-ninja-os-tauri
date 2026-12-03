import http.server, socketserver, urllib.request, os
UP="http://127.0.0.1:8081"; ROOT=os.environ.get("CORUJA_WEB","/tmp/coruja-web")
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def do_GET(s):
        if s.path.startswith("/index.ts.bundle"):
            try:
                rq=urllib.request.Request(UP+s.path,headers={"expo-platform":"web","Accept":"*/*"})
                with urllib.request.urlopen(rq,timeout=300) as r: data=r.read()
                s.send_response(200); s.send_header("Content-Type","application/javascript")
                s.send_header("Content-Length",str(len(data))); s.end_headers(); s.wfile.write(data)
            except Exception as e:
                s.send_error(502,str(e))
        else: super().do_GET()
    def log_message(s,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(("0.0.0.0",8082),H).serve_forever()
