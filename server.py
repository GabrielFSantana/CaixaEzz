"""CaixaEzz - servidor local (só Python, sem instalar nada).

Uso:  python server.py            -> abre o navegador em http://127.0.0.1:5055
      python server.py --sem-navegador
"""
import json
import mimetypes
import os
import secrets
import sys
import threading
import time
import traceback
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import api
import db

for _ext, _tipo in ((".js", "application/javascript"), (".css", "text/css"), (".svg", "image/svg+xml"), (".html", "text/html")):
    mimetypes.add_type(_tipo, _ext)

PORTA = int(os.environ.get("CAIXAEZZ_PORTA", "5055"))
WEB = os.path.join(db.BASE, "web")
URL = f"http://127.0.0.1:{PORTA}/"
HOSTS_OK = {f"127.0.0.1:{PORTA}", f"localhost:{PORTA}"}
SESSAO_MAX_OCIOSA = 12 * 3600
LOG_ARQ = os.path.join(db.DADOS, "caixaezz.log")

_sessoes = {}          # token -> {"uid", "visto"}
_tentativas = {}       # login -> (falhas, bloqueado_ate)
_trava = threading.Lock()


def log(msg):
    try:
        with open(LOG_ARQ, "a", encoding="utf-8") as f:
            f.write(f"{db.agora()} {msg}\n")
    except OSError:
        pass


class Ctx:
    def __init__(self, handler, conn, query, body, params):
        self.h, self.conn, self.query, self.body, self.params = handler, conn, query, body, params
        self.usuario = None
        self.set_cookie = None

    def iniciar_sessao(self, uid):
        token = secrets.token_urlsafe(32)
        with _trava:
            _sessoes[token] = {"uid": uid, "visto": time.time()}
        self.set_cookie = f"ezz={token}; HttpOnly; SameSite=Strict; Path=/"

    def encerrar_sessao(self):
        token = self.h.cookie_token()
        with _trava:
            _sessoes.pop(token, None)
        self.set_cookie = "ezz=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"

    def checar_tentativas(self, login):
        falhas, ate = _tentativas.get(login, (0, 0))
        if ate > time.time():
            raise api.ApiErro(f"Muitas tentativas. Aguarde {int(ate - time.time())} segundos.", 429)

    def falhou_login(self, login):
        falhas, _ = _tentativas.get(login, (0, 0))
        falhas += 1
        _tentativas[login] = (falhas, time.time() + 30 if falhas >= 5 else 0)

    def limpar_tentativas(self, login):
        _tentativas.pop(login, None)


class Handler(BaseHTTPRequestHandler):
    server_version = "CaixaEzz"
    sys_version = ""

    def log_message(self, fmt, *args):  # silencioso; erros vão para o arquivo de log
        pass

    def cookie_token(self):
        for parte in (self.headers.get("Cookie") or "").split(";"):
            k, _, v = parte.strip().partition("=")
            if k == "ezz":
                return v
        return None

    def usuario_logado(self, conn):
        token = self.cookie_token()
        if not token:
            return None
        with _trava:
            s = _sessoes.get(token)
            if not s or time.time() - s["visto"] > SESSAO_MAX_OCIOSA:
                _sessoes.pop(token, None)
                return None
            s["visto"] = time.time()
        u = conn.execute("SELECT * FROM usuarios WHERE id=? AND ativo=1", (s["uid"],)).fetchone()
        return dict(u) if u else None

    # ---------------------------------------------------------- resposta
    def responder(self, status, corpo, tipo="application/json; charset=utf-8", extra=None):
        if isinstance(corpo, str):
            corpo = corpo.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(corpo)

    def json(self, status, obj, extra=None):
        self.responder(status, json.dumps(obj, ensure_ascii=False), extra=extra)

    # ---------------------------------------------------------- métodos
    def do_GET(self):
        self.tratar("GET")

    def do_POST(self):
        self.tratar("POST")

    def do_PUT(self):
        self.tratar("PUT")

    def tratar(self, metodo):
        # Protege contra sites maliciosos tentando falar com o sistema (DNS rebinding).
        if (self.headers.get("Host") or "") not in HOSTS_OK:
            return self.responder(403, "Acesso negado", "text/plain; charset=utf-8")
        url = urllib.parse.urlsplit(self.path)
        if url.path.startswith("/api/"):
            return self.tratar_api(metodo, url)
        if metodo != "GET":
            return self.responder(405, "Método não permitido", "text/plain; charset=utf-8")
        return self.estatico(url.path)

    def estatico(self, caminho):
        if caminho in ("/", ""):
            caminho = "/index.html"
        arq = os.path.realpath(os.path.join(WEB, urllib.parse.unquote(caminho).lstrip("/")))
        if not arq.startswith(os.path.realpath(WEB) + os.sep) or not os.path.isfile(arq):
            return self.responder(404, "Não encontrado", "text/plain; charset=utf-8")
        tipo = mimetypes.guess_type(arq)[0] or "application/octet-stream"
        if tipo.startswith("text/") or tipo in ("application/javascript", "image/svg+xml"):
            tipo += "; charset=utf-8"
        with open(arq, "rb") as f:
            self.responder(200, f.read(), tipo, {
                "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
                                           "connect-src 'self'; frame-ancestors 'none'"})

    def tratar_api(self, metodo, url):
        # Toda alteração precisa deste cabeçalho (sites de fora não conseguem enviá-lo).
        if metodo != "GET" and self.headers.get("X-CaixaEzz") != "1":
            return self.json(403, {"erro": "Requisição bloqueada"})
        alvo = None
        for m, rx, fn, papel, publica in api.ROTAS:
            if m == metodo:
                achou = rx.match(url.path)
                if achou:
                    alvo = (fn, papel, publica, achou.groupdict())
                    break
        if not alvo:
            return self.json(404, {"erro": "Rota não encontrada"})
        fn, papel, publica, params = alvo

        body = {}
        if metodo in ("POST", "PUT"):
            tam = int(self.headers.get("Content-Length") or 0)
            if tam > 2_000_000:
                return self.json(413, {"erro": "Dados grandes demais"})
            bruto = self.rfile.read(tam) if tam else b""
            try:
                body = json.loads(bruto.decode("utf-8")) if bruto else {}
            except ValueError:
                return self.json(400, {"erro": "JSON inválido"})
            if not isinstance(body, dict):
                return self.json(400, {"erro": "JSON inválido"})
        query = {k: v[-1] for k, v in urllib.parse.parse_qs(url.query).items()}

        conn = db.conectar()
        try:
            ctx = Ctx(self, conn, query, body, params)
            ctx.usuario = self.usuario_logado(conn)
            if not publica and not ctx.usuario:
                return self.json(401, {"erro": "Faça login novamente"})
            if papel == "admin" and ctx.usuario["papel"] != "admin":
                return self.json(403, {"erro": "Somente o administrador pode fazer isso"})
            res = fn(ctx)
            extra = {"Set-Cookie": ctx.set_cookie} if ctx.set_cookie else None
            if isinstance(res, api.Arquivo):
                nome = urllib.parse.quote(res.nome)
                return self.responder(200, res.conteudo, res.tipo,
                                      {"Content-Disposition": f"attachment; filename*=UTF-8''{nome}"})
            return self.json(200, res, extra)
        except api.ApiErro as e:
            return self.json(e.status, {"erro": e.msg})
        except Exception:
            log(f"ERRO {metodo} {url.path}\n{traceback.format_exc()}")
            return self.json(500, {"erro": "Erro interno. Os detalhes foram salvos em dados/caixaezz.log"})
        finally:
            conn.close()


class Servidor(ThreadingHTTPServer):
    allow_reuse_address = False   # no Windows, True deixaria abrir dois sistemas na mesma porta
    daemon_threads = True


def ja_rodando():
    try:
        with urllib.request.urlopen(URL + "api/estado", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def main():
    abrir = "--sem-navegador" not in sys.argv
    if ja_rodando():
        print("O CaixaEzz já está aberto. Abrindo o navegador...")
        if abrir:
            webbrowser.open(URL)
        return
    verif = db.inicializar()
    if verif != "ok":
        log(f"ATENÇÃO: verificação do banco retornou: {verif}")
        print("ATENÇÃO: o banco de dados pode estar com problema. Veja o README (restaurar backup).")
    try:
        db.backup_diario()
    except Exception:
        log("Falha no backup diário\n" + traceback.format_exc())
    srv = Servidor(("127.0.0.1", PORTA), Handler)
    log(f"Servidor iniciado em {URL}")
    print(f"CaixaEzz rodando em {URL}  (não feche esta janela enquanto estiver usando)")
    if abrir:
        threading.Timer(0.8, webbrowser.open, [URL]).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        os.makedirs(db.DADOS, exist_ok=True)
        log("Falha ao iniciar: " + traceback.format_exc())
        raise
