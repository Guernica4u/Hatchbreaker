# Test server for the mech game:  python tools/serve.py   (from mech/), then open http://127.0.0.1:8137/game.html
# Never caches, and saves pictures the test helpers send to /shot/<name>.jpg into mech/shots/ (not in git).
import http.server, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SHOTS = os.path.join(ROOT, 'shots')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(s):
        n = os.path.basename(s.path); os.makedirs(SHOTS, exist_ok=True)
        if not s.path.startswith('/shot/') or not n.endswith('.jpg'): return s.send_error(404)
        with open(os.path.join(SHOTS, n), 'wb') as f: f.write(s.rfile.read(int(s.headers['Content-Length'])))
        s.send_response(200); s.end_headers()
    def log_message(s, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', 8137), H).serve_forever()
