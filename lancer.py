"""Lance le site en local : python lancer.py puis http://localhost:8000"""
import functools, http.server, os, webbrowser

class Serveur(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".js": "text/javascript", ".wasm": "application/wasm"}

dossier = os.path.dirname(os.path.abspath(__file__))
with http.server.ThreadingHTTPServer(("127.0.0.1", 8000), functools.partial(Serveur, directory=dossier)) as s:
    print("Site disponible sur http://localhost:8000 (Ctrl+C pour arrêter)")
    webbrowser.open("http://localhost:8000")
    s.serve_forever()
