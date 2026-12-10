"""Regras de negócio e rotas da API do CaixaEzz."""
import csv
import datetime
import io
import re

import db
from db import agora, transacao

FORMAS = ("dinheiro", "pix", "debito", "credito", "fiado")
FORMAS_NOME = {"dinheiro": "Dinheiro", "pix": "PIX", "debito": "Cartão débito", "credito": "Cartão crédito", "fiado": "Fiado"}


class ApiErro(Exception):
    def __init__(self, msg, status=400):
        super().__init__(msg)
        self.msg = msg
        self.status = status


class Arquivo:
    def __init__(self, nome, conteudo, tipo="text/csv; charset=utf-8"):
        self.nome, self.conteudo, self.tipo = nome, conteudo, tipo


ROTAS = []


def rota(metodo, padrao, papel=None, publica=False):
    rx = re.compile("^" + re.sub(r"<(\w+)>", r"(?P<\1>\\d+)", padrao) + "$")

    def deco(fn):
        ROTAS.append((metodo, rx, fn, papel, publica))
        return fn
    return deco


# ---------------------------------------------------------------- helpers
def linhas(cur):
    return [dict(r) for r in cur.fetchall()]


def uma(cur):
    r = cur.fetchone()
    return dict(r) if r else None


def texto(d, k, obrigatorio=False, maximo=200):
    v = d.get(k)
    v = "" if v is None else str(v).strip()
    if obrigatorio and not v:
        raise ApiErro(f"Preencha o campo: {k.replace('_', ' ')}")
    return v[:maximo]


def inteiro(d, k, padrao=0, minimo=None):
    v = d.get(k, padrao)
    if v in (None, ""):
        v = padrao
    try:
        v = int(v)
    except (TypeError, ValueError):
        raise ApiErro(f"Valor inválido em: {k.replace('_', ' ')}")
    if minimo is not None and v < minimo:
        raise ApiErro(f"O campo {k.replace('_', ' ')} não pode ser menor que {minimo}")
    return v


def decimal(d, k, padrao=0.0):
    try:
        v = float(d.get(k, padrao) or 0)
    except (TypeError, ValueError):
        raise ApiErro(f"Valor inválido em: {k}")
    if v < 0 or v > 100:
        raise ApiErro("Taxa deve estar entre 0 e 100%")
    return v


def so_digitos(s):
    return re.sub(r"\D", "", s or "")


def periodo(q):
    hoje = datetime.date.today().isoformat()
    de = q.get("de") or hoje
    ate = q.get("ate") or de
    for v in (de, ate):
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
            raise ApiErro("Data inválida")
    if de > ate:
        de, ate = ate, de
    return de + " 00:00:00", ate + " 23:59:59"


def registrar(conn, ctx, acao, detalhe=""):
    conn.execute(
        "INSERT INTO log(usuario_id, acao, detalhe, criado_em) VALUES (?,?,?,?)",
        (ctx.usuario["id"] if ctx.usuario else None, acao, detalhe[:500], agora()),
    )


def config(conn):
    return {r["chave"]: r["valor"] for r in conn.execute("SELECT chave, valor FROM config")}


def reais(c):
    c = int(c or 0)
    sinal = "-" if c < 0 else ""
    c = abs(c)
    inteiro_, cent = divmod(c, 100)
    return f"{sinal}R$ {inteiro_:,}".replace(",", ".") + f",{cent:02d}"


def caixa_aberto(conn):
    return uma(conn.execute("SELECT * FROM caixas WHERE status='aberto'"))


def exige_caixa(conn):
    cx = caixa_aberto(conn)
    if not cx:
        raise ApiErro("O caixa está fechado. Abra o caixa antes de continuar.")
    return cx


def calc_taxa(conn, forma, maquininha_id, parcelas, valor):
    if forma not in ("debito", "credito") or not maquininha_id:
        return 0
    m = uma(conn.execute("SELECT * FROM maquininhas WHERE id=?", (maquininha_id,)))
    if not m:
        raise ApiErro("Maquininha não encontrada")
    if forma == "debito":
        pct = m["taxa_debito"]
    elif parcelas and parcelas > 1:
        pct = m["taxa_credito_parcelado"]
    else:
        pct = m["taxa_credito"]
    return round(valor * pct / 100)


def saldo_cliente(conn, cliente_id):
    r = conn.execute(
        """SELECT COALESCE(SUM(CASE WHEN tipo='pagamento' THEN -valor ELSE valor END),0)
           FROM fiado_movimentos WHERE cliente_id=? AND estornado=0""",
        (cliente_id,),
    ).fetchone()
    return r[0]


SQL_SALDO = """COALESCE((SELECT SUM(CASE WHEN f.tipo='pagamento' THEN -f.valor ELSE f.valor END)
                FROM fiado_movimentos f WHERE f.cliente_id=c.id AND f.estornado=0),0)"""


# ================================================================ AUTENTICAÇÃO
@rota("GET", "/api/estado", publica=True)
def estado(ctx):
    conn = ctx.conn
    tem_usuario = conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0] > 0
    cfg = config(conn)
    return {
        "precisa_setup": not tem_usuario,
        "usuario": ctx.usuario and {k: ctx.usuario[k] for k in ("id", "nome", "login", "papel")},
        "loja": cfg.get("nome_loja", ""),
    }


@rota("POST", "/api/setup", publica=True)
def setup(ctx):
    conn, d = ctx.conn, ctx.body
    with transacao(conn):
        if conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0] > 0:
            raise ApiErro("O sistema já foi configurado", 403)
        nome = texto(d, "nome", True, 80)
        login = texto(d, "login", True, 40).lower()
        senha = str(d.get("senha") or "")
        if len(senha) < 4:
            raise ApiErro("A senha precisa ter pelo menos 4 caracteres")
        loja = texto(d, "loja", False, 80)
        uid = conn.execute(
            "INSERT INTO usuarios(nome, login, senha_hash, papel, criado_em) VALUES (?,?,?,?,?)",
            (nome, login, db.hash_senha(senha), "admin", agora()),
        ).lastrowid
        if loja:
            conn.execute("UPDATE config SET valor=? WHERE chave='nome_loja'", (loja,))
        conn.execute("INSERT INTO log(usuario_id, acao, criado_em) VALUES (?, 'Sistema configurado', ?)", (uid, agora()))
    ctx.iniciar_sessao(uid)
    return {"ok": True}


@rota("POST", "/api/login", publica=True)
def login(ctx):
    conn, d = ctx.conn, ctx.body
    lg = texto(d, "login", True, 40).lower()
    ctx.checar_tentativas(lg)
    u = uma(conn.execute("SELECT * FROM usuarios WHERE login=? AND ativo=1", (lg,)))
    if not u or not db.confere_senha(str(d.get("senha") or ""), u["senha_hash"]):
        ctx.falhou_login(lg)
        raise ApiErro("Usuário ou senha incorretos", 401)
    ctx.limpar_tentativas(lg)
    ctx.iniciar_sessao(u["id"])
    conn.execute("INSERT INTO log(usuario_id, acao, criado_em) VALUES (?, 'Entrou no sistema', ?)", (u["id"], agora()))
    return {"ok": True}


@rota("POST", "/api/logout", publica=True)
def logout(ctx):
    ctx.encerrar_sessao()
    return {"ok": True}


@rota("POST", "/api/minha-senha")
def minha_senha(ctx):
    d = ctx.body
    if not db.confere_senha(str(d.get("atual") or ""), ctx.usuario["senha_hash"]):
        raise ApiErro("Senha atual incorreta")
    nova = str(d.get("nova") or "")
    if len(nova) < 4:
        raise ApiErro("A nova senha precisa ter pelo menos 4 caracteres")
    with transacao(ctx.conn):
        ctx.conn.execute("UPDATE usuarios SET senha_hash=? WHERE id=?", (db.hash_senha(nova), ctx.usuario["id"]))
        registrar(ctx.conn, ctx, "Trocou a própria senha")
    return {"ok": True}


# ================================================================ CONFIGURAÇÕES
@rota("GET", "/api/config")
def ver_config(ctx):
    return config(ctx.conn)


@rota("PUT", "/api/config", papel="admin")
def salvar_config(ctx):
    d = ctx.body
    with transacao(ctx.conn):
        for k in db.CONFIG_PADRAO:
            if k in d:
                ctx.conn.execute(
                    "INSERT INTO config(chave, valor) VALUES (?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor",
                    (k, texto(d, k, False, 1000)),
                )
        registrar(ctx.conn, ctx, "Alterou configurações")
    return config(ctx.conn)


@rota("GET", "/api/usuarios", papel="admin")
def usuarios(ctx):
    return linhas(ctx.conn.execute("SELECT id, nome, login, papel, ativo, criado_em FROM usuarios ORDER BY nome"))


@rota("POST", "/api/usuarios", papel="admin")
def criar_usuario(ctx):
    d = ctx.body
    senha = str(d.get("senha") or "")
    if len(senha) < 4:
        raise ApiErro("A senha precisa ter pelo menos 4 caracteres")
    papel = d.get("papel") if d.get("papel") in ("admin", "operador") else "operador"
    with transacao(ctx.conn):
        lg = texto(d, "login", True, 40).lower()
        if ctx.conn.execute("SELECT 1 FROM usuarios WHERE login=?", (lg,)).fetchone():
            raise ApiErro("Já existe um usuário com esse login")
        uid = ctx.conn.execute(
            "INSERT INTO usuarios(nome, login, senha_hash, papel, criado_em) VALUES (?,?,?,?,?)",
            (texto(d, "nome", True, 80), lg, db.hash_senha(senha), papel, agora()),
        ).lastrowid
        registrar(ctx.conn, ctx, "Criou usuário", lg)
    return {"id": uid}


@rota("PUT", "/api/usuarios/<id>", papel="admin")
def editar_usuario(ctx):
    d, uid = ctx.body, int(ctx.params["id"])
    with transacao(ctx.conn):
        u = uma(ctx.conn.execute("SELECT * FROM usuarios WHERE id=?", (uid,)))
        if not u:
            raise ApiErro("Usuário não encontrado", 404)
        papel = d.get("papel") if d.get("papel") in ("admin", "operador") else u["papel"]
        ativo = 1 if d.get("ativo", u["ativo"]) else 0
        if uid == ctx.usuario["id"] and (papel != "admin" or not ativo):
            raise ApiErro("Você não pode tirar o seu próprio acesso de administrador")
        ctx.conn.execute(
            "UPDATE usuarios SET nome=?, papel=?, ativo=? WHERE id=?",
            (texto(d, "nome", False, 80) or u["nome"], papel, ativo, uid),
        )
        if d.get("senha"):
            if len(str(d["senha"])) < 4:
                raise ApiErro("A senha precisa ter pelo menos 4 caracteres")
            ctx.conn.execute("UPDATE usuarios SET senha_hash=? WHERE id=?", (db.hash_senha(str(d["senha"])), uid))
        registrar(ctx.conn, ctx, "Editou usuário", u["login"])
    return {"ok": True}


@rota("GET", "/api/log", papel="admin")
def ver_log(ctx):
    return linhas(ctx.conn.execute(
        """SELECT l.*, u.nome AS usuario FROM log l LEFT JOIN usuarios u ON u.id=l.usuario_id
           ORDER BY l.id DESC LIMIT 300"""))


@rota("GET", "/api/backups", papel="admin")
def backups(ctx):
    return {"pasta": db.BACKUP_DIR, "arquivos": db.listar_backups()}


@rota("POST", "/api/backups", papel="admin")
def backup_agora(ctx):
    r = db.fazer_backup("manual")
    registrar(ctx.conn, ctx, "Fez backup", r["arquivo"])
    return r


# ================================================================ CATEGORIAS
@rota("GET", "/api/categorias")
def categorias(ctx):
    return linhas(ctx.conn.execute(
        """SELECT c.*, (SELECT COUNT(*) FROM produtos p WHERE p.categoria_id=c.id AND p.ativo=1) AS produtos
           FROM categorias c ORDER BY c.ativo DESC, c.nome"""))


@rota("POST", "/api/categorias", papel="admin")
def criar_categoria(ctx):
    nome = texto(ctx.body, "nome", True, 60)
    with transacao(ctx.conn):
        if ctx.conn.execute("SELECT 1 FROM categorias WHERE nome=?", (nome,)).fetchone():
            raise ApiErro("Essa categoria já existe")
        cid = ctx.conn.execute("INSERT INTO categorias(nome) VALUES (?)", (nome,)).lastrowid
        registrar(ctx.conn, ctx, "Criou categoria", nome)
    return {"id": cid}


@rota("PUT", "/api/categorias/<id>", papel="admin")
def editar_categoria(ctx):
    nome = texto(ctx.body, "nome", True, 60)
    with transacao(ctx.conn):
        if ctx.conn.execute("SELECT 1 FROM categorias WHERE nome=? AND id<>?", (nome, ctx.params["id"])).fetchone():
            raise ApiErro("Já existe outra categoria com esse nome")
        ctx.conn.execute("UPDATE categorias SET nome=?, ativo=? WHERE id=?",
                         (nome, 1 if ctx.body.get("ativo", 1) else 0, ctx.params["id"]))
        registrar(ctx.conn, ctx, "Editou categoria", nome)
    return {"ok": True}


# ================================================================ MAQUININHAS
@rota("GET", "/api/maquininhas")
def maquininhas(ctx):
    return linhas(ctx.conn.execute("SELECT * FROM maquininhas ORDER BY ativo DESC, nome"))


def _dados_maquininha(d):
    return (texto(d, "nome", True, 60), decimal(d, "taxa_debito"), decimal(d, "taxa_credito"),
            decimal(d, "taxa_credito_parcelado"), 1 if d.get("ativo", 1) else 0)


@rota("POST", "/api/maquininhas", papel="admin")
def criar_maquininha(ctx):
    with transacao(ctx.conn):
        mid = ctx.conn.execute(
            "INSERT INTO maquininhas(nome, taxa_debito, taxa_credito, taxa_credito_parcelado, ativo) VALUES (?,?,?,?,?)",
            _dados_maquininha(ctx.body)).lastrowid
        registrar(ctx.conn, ctx, "Cadastrou maquininha", ctx.body.get("nome", ""))
    return {"id": mid}


@rota("PUT", "/api/maquininhas/<id>", papel="admin")
def editar_maquininha(ctx):
    with transacao(ctx.conn):
        ctx.conn.execute(
            "UPDATE maquininhas SET nome=?, taxa_debito=?, taxa_credito=?, taxa_credito_parcelado=?, ativo=? WHERE id=?",
            _dados_maquininha(ctx.body) + (ctx.params["id"],))
        registrar(ctx.conn, ctx, "Editou maquininha", ctx.body.get("nome", ""))
    return {"ok": True}


# ================================================================ PRODUTOS
def _produto(conn, pid):
    p = uma(conn.execute(
        """SELECT p.*, c.nome AS categoria FROM produtos p LEFT JOIN categorias c ON c.id=p.categoria_id
           WHERE p.id=?""", (pid,)))
    if not p:
        raise ApiErro("Produto não encontrado", 404)
    p["variantes"] = linhas(conn.execute(
        "SELECT * FROM variantes WHERE produto_id=? ORDER BY ativo DESC, id", (pid,)))
    return p


@rota("GET", "/api/produtos")
def produtos(ctx):
    q = ctx.query
    where, args = ["1=1"], []
    if not q.get("inativos"):
        where.append("p.ativo=1")
    if q.get("categoria"):
        where.append("p.categoria_id=?")
        args.append(q["categoria"])
    if q.get("q"):
        termo = f"%{q['q'].strip()}%"
        where.append("(p.nome LIKE ? OR EXISTS (SELECT 1 FROM variantes v WHERE v.produto_id=p.id AND (v.codigo LIKE ? OR v.nome LIKE ?)))")
        args += [termo, termo, termo]
    if q.get("estoque_baixo"):
        where.append("""EXISTS (SELECT 1 FROM variantes v WHERE v.produto_id=p.id AND v.ativo=1
                        AND v.controla_estoque=1 AND v.estoque <= v.estoque_minimo)""")
    prods = linhas(ctx.conn.execute(
        f"""SELECT p.*, c.nome AS categoria FROM produtos p LEFT JOIN categorias c ON c.id=p.categoria_id
            WHERE {' AND '.join(where)} ORDER BY p.nome LIMIT 1000""", args))
    if prods:
        ids = [p["id"] for p in prods]
        vs = linhas(ctx.conn.execute(
            f"SELECT * FROM variantes WHERE ativo=1 AND produto_id IN ({','.join('?' * len(ids))}) ORDER BY id", ids))
        por = {}
        for v in vs:
            por.setdefault(v["produto_id"], []).append(v)
        for p in prods:
            p["variantes"] = por.get(p["id"], [])
    return prods


@rota("GET", "/api/produtos/<id>")
def produto(ctx):
    return _produto(ctx.conn, int(ctx.params["id"]))


def _salvar_produto(ctx, pid=None):
    conn, d = ctx.conn, ctx.body
    nome = texto(d, "nome", True, 120)
    tipo = "servico" if d.get("tipo") == "servico" else "produto"
    cat = d.get("categoria_id") or None
    if cat and not conn.execute("SELECT 1 FROM categorias WHERE id=?", (cat,)).fetchone():
        raise ApiErro("Categoria inválida")
    variantes = d.get("variantes") or []
    if not isinstance(variantes, list) or not variantes:
        raise ApiErro("Informe pelo menos um preço (variação)")
    if pid is None:
        pid = conn.execute(
            "INSERT INTO produtos(nome, categoria_id, tipo, descricao, criado_em) VALUES (?,?,?,?,?)",
            (nome, cat, tipo, texto(d, "descricao", False, 500), agora())).lastrowid
        acao = "Cadastrou produto"
    else:
        if not conn.execute("SELECT 1 FROM produtos WHERE id=?", (pid,)).fetchone():
            raise ApiErro("Produto não encontrado", 404)
        conn.execute("UPDATE produtos SET nome=?, categoria_id=?, tipo=?, descricao=?, ativo=? WHERE id=?",
                     (nome, cat, tipo, texto(d, "descricao", False, 500), 1 if d.get("ativo", 1) else 0, pid))
        acao = "Editou produto"

    mantidos = []
    for v in variantes:
        vnome = texto(v, "nome", False, 80)
        codigo = texto(v, "codigo", False, 60) or None
        if codigo and conn.execute("SELECT 1 FROM variantes WHERE codigo=? AND id<>?", (codigo, v.get("id") or 0)).fetchone():
            raise ApiErro(f"O código {codigo} já está em uso por outro produto")
        preco = inteiro(v, "preco", 0, 0)
        custo = inteiro(v, "custo", 0, 0)
        controla = 0 if tipo == "servico" else (1 if v.get("controla_estoque", 1) else 0)
        estoque = inteiro(v, "estoque", 0)
        minimo = inteiro(v, "estoque_minimo", 0, 0)
        if v.get("id"):
            atual = uma(conn.execute("SELECT * FROM variantes WHERE id=? AND produto_id=?", (v["id"], pid)))
            if not atual:
                raise ApiErro("Variação inválida")
            conn.execute(
                """UPDATE variantes SET nome=?, codigo=?, preco=?, custo=?, controla_estoque=?, estoque=?,
                   estoque_minimo=?, ativo=1 WHERE id=?""",
                (vnome, codigo, preco, custo, controla, estoque, minimo, v["id"]))
            if controla and estoque != atual["estoque"]:
                conn.execute(
                    "INSERT INTO estoque_movimentos(variante_id, tipo, qtd, obs, usuario_id, criado_em) VALUES (?,?,?,?,?,?)",
                    (v["id"], "ajuste", estoque - atual["estoque"], "Ajuste no cadastro", ctx.usuario["id"], agora()))
            mantidos.append(v["id"])
        else:
            vid = conn.execute(
                """INSERT INTO variantes(produto_id, nome, codigo, preco, custo, controla_estoque, estoque, estoque_minimo)
                   VALUES (?,?,?,?,?,?,?,?)""",
                (pid, vnome, codigo, preco, custo, controla, estoque, minimo)).lastrowid
            if controla and estoque:
                conn.execute(
                    "INSERT INTO estoque_movimentos(variante_id, tipo, qtd, obs, usuario_id, criado_em) VALUES (?,?,?,?,?,?)",
                    (vid, "entrada", estoque, "Estoque inicial", ctx.usuario["id"], agora()))
            mantidos.append(vid)
    # variações removidas da tela são desativadas (não apagadas: vendas antigas apontam para elas)
    conn.execute(
        f"UPDATE variantes SET ativo=0 WHERE produto_id=? AND id NOT IN ({','.join('?' * len(mantidos))})",
        [pid] + mantidos)
    registrar(conn, ctx, acao, nome)
    return pid


@rota("POST", "/api/produtos", papel="admin")
def criar_produto(ctx):
    with transacao(ctx.conn):
        pid = _salvar_produto(ctx)
    return _produto(ctx.conn, pid)


@rota("PUT", "/api/produtos/<id>", papel="admin")
def editar_produto(ctx):
    with transacao(ctx.conn):
        pid = _salvar_produto(ctx, int(ctx.params["id"]))
    return _produto(ctx.conn, pid)


@rota("POST", "/api/variantes/<id>/estoque", papel="admin")
def entrada_estoque(ctx):
    d, vid = ctx.body, int(ctx.params["id"])
    qtd = inteiro(d, "qtd")
    if qtd == 0:
        raise ApiErro("Informe a quantidade")
    with transacao(ctx.conn):
        v = uma(ctx.conn.execute("SELECT * FROM variantes WHERE id=?", (vid,)))
        if not v:
            raise ApiErro("Variação não encontrada", 404)
        ctx.conn.execute("UPDATE variantes SET estoque=estoque+? WHERE id=?", (qtd, vid))
        ctx.conn.execute(
            "INSERT INTO estoque_movimentos(variante_id, tipo, qtd, obs, usuario_id, criado_em) VALUES (?,?,?,?,?,?)",
            (vid, "entrada" if qtd > 0 else "ajuste", qtd, texto(d, "obs", False, 200), ctx.usuario["id"], agora()))
        registrar(ctx.conn, ctx, "Movimentou estoque", f"variação {vid}: {qtd:+d}")
    return {"ok": True}


@rota("GET", "/api/pdv/busca")
def busca_pdv(ctx):
    q = (ctx.query.get("q") or "").strip()
    base = """SELECT v.id, v.nome AS variacao, v.codigo, v.preco, v.estoque, v.controla_estoque,
                     p.nome AS produto, p.tipo, c.nome AS categoria
              FROM variantes v JOIN produtos p ON p.id=v.produto_id LEFT JOIN categorias c ON c.id=p.categoria_id
              WHERE v.ativo=1 AND p.ativo=1"""
    if not q:
        return linhas(ctx.conn.execute(base + " ORDER BY p.tipo DESC, p.nome LIMIT 40"))
    exato = linhas(ctx.conn.execute(base + " AND v.codigo = ?", (q,)))
    if exato:
        return exato
    args = []
    cond = ""
    for palavra in q.split()[:5]:
        cond += " AND (p.nome LIKE ? OR v.nome LIKE ? OR v.codigo LIKE ? OR c.nome LIKE ?)"
        args += [f"%{palavra}%"] * 4
    # quem tem o termo no NOME aparece primeiro (ex.: "xerox" antes de "Impressão" da categoria Serviços)
    ordem = " ORDER BY CASE WHEN p.nome LIKE ? THEN 0 WHEN p.nome LIKE ? THEN 1 ELSE 2 END, p.nome, v.id LIMIT 40"
    return linhas(ctx.conn.execute(base + cond + ordem, args + [f"{q}%", f"%{q}%"]))


# ================================================================ CLIENTES / FIADO
@rota("GET", "/api/clientes")
def clientes(ctx):
    q = ctx.query
    where, args = ["c.ativo=1"] if not q.get("inativos") else ["1=1"], []
    if q.get("q"):
        where.append("(c.nome LIKE ? OR c.telefone LIKE ?)")
        args += [f"%{q['q'].strip()}%", f"%{so_digitos(q['q']) or q['q'].strip()}%"]
    sql = f"""SELECT * FROM (SELECT c.*, {SQL_SALDO} AS saldo,
                (SELECT MAX(f.criado_em) FROM fiado_movimentos f WHERE f.cliente_id=c.id AND f.tipo='pagamento' AND f.estornado=0) AS ultimo_pagamento,
                (SELECT MIN(f.criado_em) FROM fiado_movimentos f WHERE f.cliente_id=c.id AND f.tipo<>'pagamento' AND f.estornado=0) AS primeira_compra
              FROM clientes c WHERE {' AND '.join(where)}) t"""
    if q.get("devendo"):
        sql += " WHERE saldo > 0 ORDER BY saldo DESC"
    else:
        sql += " ORDER BY nome"
    return linhas(ctx.conn.execute(sql + " LIMIT 2000", args))


@rota("GET", "/api/clientes/<id>")
def cliente(ctx):
    cid = int(ctx.params["id"])
    c = uma(ctx.conn.execute("SELECT * FROM clientes WHERE id=?", (cid,)))
    if not c:
        raise ApiErro("Cliente não encontrado", 404)
    c["saldo"] = saldo_cliente(ctx.conn, cid)
    c["extrato"] = linhas(ctx.conn.execute(
        """SELECT f.*, u.nome AS usuario, m.nome AS maquininha FROM fiado_movimentos f
           LEFT JOIN usuarios u ON u.id=f.usuario_id LEFT JOIN maquininhas m ON m.id=f.maquininha_id
           WHERE f.cliente_id=? ORDER BY f.criado_em DESC, f.id DESC LIMIT 500""", (cid,)))
    for mv in c["extrato"]:
        if mv["venda_id"]:
            mv["itens"] = ", ".join(
                f"{r['qtd']}x {r['descricao']}" for r in ctx.conn.execute(
                    "SELECT qtd, descricao FROM venda_itens WHERE venda_id=?", (mv["venda_id"],)))
    c["compras"] = linhas(ctx.conn.execute(
        "SELECT id, criado_em, total, status FROM vendas WHERE cliente_id=? ORDER BY id DESC LIMIT 50", (cid,)))
    return c


def _dados_cliente(d):
    tel = so_digitos(d.get("telefone"))
    if tel.startswith("55") and len(tel) in (12, 13):
        tel = tel[2:]
    if tel and len(tel) not in (10, 11):
        raise ApiErro("Telefone deve ter DDD + número, ex.: (11) 91234-5678")
    return texto(d, "nome", True, 100), tel, texto(d, "obs", False, 500)


@rota("POST", "/api/clientes")
def criar_cliente(ctx):
    with transacao(ctx.conn):
        cid = ctx.conn.execute("INSERT INTO clientes(nome, telefone, obs, criado_em) VALUES (?,?,?,?)",
                               _dados_cliente(ctx.body) + (agora(),)).lastrowid
        registrar(ctx.conn, ctx, "Cadastrou cliente", ctx.body.get("nome", ""))
    return {"id": cid}


@rota("PUT", "/api/clientes/<id>")
def editar_cliente(ctx):
    with transacao(ctx.conn):
        ativo = 1 if ctx.body.get("ativo", 1) else 0
        ctx.conn.execute("UPDATE clientes SET nome=?, telefone=?, obs=?, ativo=? WHERE id=?",
                         _dados_cliente(ctx.body) + (ativo, ctx.params["id"]))
        registrar(ctx.conn, ctx, "Editou cliente", ctx.body.get("nome", ""))
    return {"ok": True}


@rota("POST", "/api/clientes/<id>/pagamento")
def receber_fiado(ctx):
    d, cid = ctx.body, int(ctx.params["id"])
    valor = inteiro(d, "valor", 0, 1)
    forma = d.get("forma")
    if forma not in ("dinheiro", "pix", "debito", "credito"):
        raise ApiErro("Escolha a forma de pagamento")
    maq = d.get("maquininha_id") or None
    with transacao(ctx.conn):
        cx = exige_caixa(ctx.conn)
        if not ctx.conn.execute("SELECT 1 FROM clientes WHERE id=?", (cid,)).fetchone():
            raise ApiErro("Cliente não encontrado", 404)
        saldo = saldo_cliente(ctx.conn, cid)
        if valor > saldo:
            raise ApiErro(f"O valor é maior que a dívida ({reais(saldo)})")
        taxa = calc_taxa(ctx.conn, forma, maq, 1, valor)
        mid = ctx.conn.execute(
            """INSERT INTO fiado_movimentos(cliente_id, tipo, valor, caixa_id, forma, maquininha_id, taxa, obs, usuario_id, criado_em)
               VALUES (?, 'pagamento', ?, ?, ?, ?, ?, ?, ?, ?)""",
            (cid, valor, cx["id"], forma, maq if forma in ("debito", "credito") else None, taxa,
             texto(d, "obs", False, 200), ctx.usuario["id"], agora())).lastrowid
        registrar(ctx.conn, ctx, "Recebeu fiado", f"cliente {cid}: {reais(valor)} ({FORMAS_NOME[forma]})")
    return {"id": mid, "saldo": saldo_cliente(ctx.conn, cid)}


@rota("POST", "/api/clientes/<id>/ajuste", papel="admin")
def ajuste_fiado(ctx):
    """Para lançar dívida antiga do caderninho ou corrigir um saldo."""
    d, cid = ctx.body, int(ctx.params["id"])
    valor = inteiro(d, "valor")
    if valor == 0:
        raise ApiErro("Informe o valor")
    obs = texto(d, "obs", True, 200)
    with transacao(ctx.conn):
        if not ctx.conn.execute("SELECT 1 FROM clientes WHERE id=?", (cid,)).fetchone():
            raise ApiErro("Cliente não encontrado", 404)
        ctx.conn.execute(
            """INSERT INTO fiado_movimentos(cliente_id, tipo, valor, obs, usuario_id, criado_em)
               VALUES (?, 'ajuste', ?, ?, ?, ?)""", (cid, valor, obs, ctx.usuario["id"], agora()))
        registrar(ctx.conn, ctx, "Ajustou fiado", f"cliente {cid}: {reais(valor)} - {obs}")
    return {"saldo": saldo_cliente(ctx.conn, cid)}


# ================================================================ CAIXA
def resumo_caixa(conn, cx):
    cid = cx["id"]
    vendas = uma(conn.execute(
        """SELECT COUNT(*) AS qtd, COALESCE(SUM(total),0) AS total, COALESCE(SUM(desconto),0) AS descontos
           FROM vendas WHERE caixa_id=? AND status='concluida'""", (cid,)))
    canceladas = conn.execute("SELECT COUNT(*) FROM vendas WHERE caixa_id=? AND status='cancelada'", (cid,)).fetchone()[0]
    por_forma = {f: 0 for f in FORMAS}
    for r in conn.execute(
            """SELECT p.forma, SUM(p.valor) AS v FROM venda_pagamentos p JOIN vendas v ON v.id=p.venda_id
               WHERE v.caixa_id=? AND v.status='concluida' GROUP BY p.forma""", (cid,)):
        por_forma[r["forma"]] = r["v"]
    fiado_rec = {f: 0 for f in ("dinheiro", "pix", "debito", "credito")}
    for r in conn.execute(
            """SELECT forma, SUM(valor) AS v FROM fiado_movimentos
               WHERE caixa_id=? AND tipo='pagamento' AND estornado=0 GROUP BY forma""", (cid,)):
        fiado_rec[r["forma"]] = r["v"]
    mov = {"sangria": 0, "suprimento": 0}
    for r in conn.execute("SELECT tipo, SUM(valor) AS v FROM caixa_movimentos WHERE caixa_id=? GROUP BY tipo", (cid,)):
        mov[r["tipo"]] = r["v"]
    por_maquininha = linhas(conn.execute(
        """SELECT COALESCE(m.nome,'Sem maquininha') AS nome, forma, SUM(valor) AS valor, SUM(taxa) AS taxa FROM (
             SELECT p.maquininha_id, p.forma, p.valor, p.taxa FROM venda_pagamentos p JOIN vendas v ON v.id=p.venda_id
             WHERE v.caixa_id=? AND v.status='concluida' AND p.forma IN ('debito','credito')
             UNION ALL
             SELECT maquininha_id, forma, valor, taxa FROM fiado_movimentos
             WHERE caixa_id=? AND tipo='pagamento' AND estornado=0 AND forma IN ('debito','credito')
           ) x LEFT JOIN maquininhas m ON m.id=x.maquininha_id GROUP BY m.nome, forma ORDER BY nome""", (cid, cid)))
    dinheiro_esperado = (cx["valor_inicial"] + mov["suprimento"] - mov["sangria"]
                         + por_forma["dinheiro"] + fiado_rec["dinheiro"])
    movimentos = linhas(conn.execute(
        """SELECT m.*, u.nome AS usuario FROM caixa_movimentos m JOIN usuarios u ON u.id=m.usuario_id
           WHERE caixa_id=? ORDER BY m.id""", (cid,)))
    return {
        "vendas_qtd": vendas["qtd"], "vendas_total": vendas["total"], "descontos": vendas["descontos"],
        "canceladas": canceladas, "por_forma": por_forma, "fiado_recebido": fiado_rec,
        "sangrias": mov["sangria"], "suprimentos": mov["suprimento"], "por_maquininha": por_maquininha,
        "dinheiro_esperado": dinheiro_esperado, "movimentos": movimentos,
        "total_entradas": sum(v for k, v in por_forma.items() if k != "fiado") + sum(fiado_rec.values()),
    }


def _caixa_completo(conn, cx):
    cx = dict(cx)
    for campo in ("aberto_por", "fechado_por"):
        if cx.get(campo):
            r = conn.execute("SELECT nome FROM usuarios WHERE id=?", (cx[campo],)).fetchone()
            cx[campo + "_nome"] = r[0] if r else ""
    cx["resumo"] = resumo_caixa(conn, cx)
    return cx


@rota("GET", "/api/caixa/atual")
def caixa_atual(ctx):
    cx = caixa_aberto(ctx.conn)
    return {"caixa": _caixa_completo(ctx.conn, cx) if cx else None}


@rota("POST", "/api/caixa/abrir")
def abrir_caixa(ctx):
    valor = inteiro(ctx.body, "valor_inicial", 0, 0)
    with transacao(ctx.conn):
        if caixa_aberto(ctx.conn):
            raise ApiErro("Já existe um caixa aberto")
        cid = ctx.conn.execute(
            "INSERT INTO caixas(status, aberto_em, aberto_por, valor_inicial) VALUES ('aberto',?,?,?)",
            (agora(), ctx.usuario["id"], valor)).lastrowid
        registrar(ctx.conn, ctx, "Abriu o caixa", f"#{cid} troco inicial {reais(valor)}")
    return {"id": cid}


@rota("POST", "/api/caixa/movimento")
def movimento_caixa(ctx):
    d = ctx.body
    tipo = d.get("tipo")
    if tipo not in ("sangria", "suprimento"):
        raise ApiErro("Tipo inválido")
    valor = inteiro(d, "valor", 0, 1)
    motivo = texto(d, "motivo", True, 200)
    with transacao(ctx.conn):
        cx = exige_caixa(ctx.conn)
        if tipo == "sangria" and valor > resumo_caixa(ctx.conn, cx)["dinheiro_esperado"]:
            raise ApiErro("A retirada é maior que o dinheiro que deveria haver no caixa")
        ctx.conn.execute(
            "INSERT INTO caixa_movimentos(caixa_id, tipo, valor, motivo, usuario_id, criado_em) VALUES (?,?,?,?,?,?)",
            (cx["id"], tipo, valor, motivo, ctx.usuario["id"], agora()))
        registrar(ctx.conn, ctx, "Retirada do caixa" if tipo == "sangria" else "Reforço no caixa", f"{reais(valor)} - {motivo}")
    return {"ok": True}


@rota("POST", "/api/caixa/fechar")
def fechar_caixa(ctx):
    d = ctx.body
    contado = inteiro(d, "valor_contado", None, 0) if d.get("valor_contado") not in (None, "") else None
    if contado is None:
        raise ApiErro("Conte o dinheiro da gaveta e informe o valor")
    with transacao(ctx.conn):
        cx = exige_caixa(ctx.conn)
        esperado = resumo_caixa(ctx.conn, cx)["dinheiro_esperado"]
        ctx.conn.execute(
            """UPDATE caixas SET status='fechado', fechado_em=?, fechado_por=?, valor_esperado=?, valor_contado=?, obs=?
               WHERE id=?""", (agora(), ctx.usuario["id"], esperado, contado, texto(d, "obs", False, 500), cx["id"]))
        registrar(ctx.conn, ctx, "Fechou o caixa",
                  f"#{cx['id']} esperado {reais(esperado)}, contado {reais(contado)}, diferença {reais(contado - esperado)}")
    bk = None
    try:
        bk = db.fazer_backup("fechamento")
    except Exception as e:  # o fechamento já foi gravado; backup é extra
        bk = {"erro": str(e)}
    return {"id": cx["id"], "backup": bk}


@rota("GET", "/api/caixas")
def listar_caixas(ctx):
    de, ate = periodo(ctx.query) if ctx.query.get("de") else ("0000", "9999")
    cxs = linhas(ctx.conn.execute(
        """SELECT c.*, ua.nome AS aberto_por_nome, uf.nome AS fechado_por_nome,
             (SELECT COALESCE(SUM(total),0) FROM vendas v WHERE v.caixa_id=c.id AND v.status='concluida') AS vendas_total,
             (SELECT COUNT(*) FROM vendas v WHERE v.caixa_id=c.id AND v.status='concluida') AS vendas_qtd
           FROM caixas c JOIN usuarios ua ON ua.id=c.aberto_por LEFT JOIN usuarios uf ON uf.id=c.fechado_por
           WHERE c.aberto_em BETWEEN ? AND ? ORDER BY c.id DESC LIMIT 400""", (de, ate)))
    return cxs


@rota("GET", "/api/caixas/<id>")
def ver_caixa(ctx):
    cx = uma(ctx.conn.execute("SELECT * FROM caixas WHERE id=?", (ctx.params["id"],)))
    if not cx:
        raise ApiErro("Caixa não encontrado", 404)
    return _caixa_completo(ctx.conn, cx)


# ================================================================ VENDAS
@rota("POST", "/api/vendas")
def criar_venda(ctx):
    conn, d = ctx.conn, ctx.body
    itens = d.get("itens") or []
    pags = d.get("pagamentos") or []
    if not isinstance(itens, list) or not itens:
        raise ApiErro("Adicione pelo menos um item")
    if not isinstance(pags, list) or not pags:
        raise ApiErro("Informe a forma de pagamento")
    cliente_id = d.get("cliente_id") or None
    desconto = inteiro(d, "desconto", 0, 0)

    with transacao(conn):
        cx = exige_caixa(conn)
        if cliente_id and not conn.execute("SELECT 1 FROM clientes WHERE id=?", (cliente_id,)).fetchone():
            raise ApiErro("Cliente não encontrado")

        linhas_itens, subtotal = [], 0
        for it in itens:
            v = uma(conn.execute(
                """SELECT v.*, p.nome AS produto, c.nome AS categoria FROM variantes v
                   JOIN produtos p ON p.id=v.produto_id LEFT JOIN categorias c ON c.id=p.categoria_id
                   WHERE v.id=?""", (it.get("variante_id"),)))
            if not v:
                raise ApiErro("Produto não encontrado")
            qtd = inteiro(it, "qtd", 1, 1)
            preco = inteiro(it, "preco_unit", v["preco"], 0)
            desc = v["produto"] + (f" - {v['nome']}" if v["nome"] else "")
            linhas_itens.append((v, qtd, preco, desc))
            subtotal += qtd * preco
        if desconto > subtotal:
            raise ApiErro("O desconto é maior que o valor da venda")
        total = subtotal - desconto

        # pagamentos: soma tem que fechar; excesso só pode ser troco em dinheiro
        limpos, soma, dinheiro = [], 0, 0
        for p in pags:
            forma = p.get("forma")
            if forma not in FORMAS:
                raise ApiErro("Forma de pagamento inválida")
            valor = inteiro(p, "valor", 0, 0)
            if valor == 0:
                continue
            maq = p.get("maquininha_id") or None
            parcelas = inteiro(p, "parcelas", 1, 1) if forma == "credito" else 1
            if forma in ("debito", "credito"):
                tem_maq = conn.execute("SELECT COUNT(*) FROM maquininhas WHERE ativo=1").fetchone()[0]
                if tem_maq and not maq:
                    raise ApiErro("Escolha a maquininha do cartão")
            else:
                maq = None
            if forma == "fiado" and not cliente_id:
                raise ApiErro("Para vender no fiado, escolha o cliente")
            if forma == "dinheiro":
                dinheiro += valor
            soma += valor
            limpos.append([forma, maq, parcelas, valor])
        if soma < total:
            raise ApiErro(f"Falta receber {reais(total - soma)}")
        troco = soma - total
        if troco > dinheiro:
            raise ApiErro("O valor pago passou do total (só dá troco em dinheiro)")
        if troco:
            resto = troco
            for p in limpos:  # desconta o troco do dinheiro recebido
                if p[0] == "dinheiro" and resto:
                    tira = min(p[3], resto)
                    p[3] -= tira
                    resto -= tira
            limpos = [p for p in limpos if p[3] > 0]

        venda_id = conn.execute(
            """INSERT INTO vendas(caixa_id, cliente_id, usuario_id, criado_em, subtotal, desconto, total, troco, obs)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (cx["id"], cliente_id, ctx.usuario["id"], agora(), subtotal, desconto, total, troco,
             texto(d, "obs", False, 300))).lastrowid
        for v, qtd, preco, desc in linhas_itens:
            conn.execute(
                """INSERT INTO venda_itens(venda_id, variante_id, descricao, categoria, qtd, preco_unit, custo_unit, total)
                   VALUES (?,?,?,?,?,?,?,?)""",
                (venda_id, v["id"], desc, v["categoria"] or "", qtd, preco, v["custo"], qtd * preco))
            if v["controla_estoque"]:
                conn.execute("UPDATE variantes SET estoque=estoque-? WHERE id=?", (qtd, v["id"]))
                conn.execute(
                    """INSERT INTO estoque_movimentos(variante_id, tipo, qtd, venda_id, usuario_id, criado_em)
                       VALUES (?, 'venda', ?, ?, ?, ?)""", (v["id"], -qtd, venda_id, ctx.usuario["id"], agora()))
        fiado_total = 0
        for forma, maq, parcelas, valor in limpos:
            conn.execute(
                "INSERT INTO venda_pagamentos(venda_id, forma, maquininha_id, parcelas, valor, taxa) VALUES (?,?,?,?,?,?)",
                (venda_id, forma, maq, parcelas, valor, calc_taxa(conn, forma, maq, parcelas, valor)))
            if forma == "fiado":
                fiado_total += valor
        if fiado_total:
            conn.execute(
                """INSERT INTO fiado_movimentos(cliente_id, tipo, valor, venda_id, caixa_id, usuario_id, criado_em)
                   VALUES (?, 'compra', ?, ?, ?, ?, ?)""",
                (cliente_id, fiado_total, venda_id, cx["id"], ctx.usuario["id"], agora()))
        registrar(conn, ctx, "Venda", f"#{venda_id} {reais(total)}")
    return _venda(conn, venda_id)


def _venda(conn, vid):
    v = uma(conn.execute(
        """SELECT v.*, c.nome AS cliente, c.telefone AS cliente_telefone, u.nome AS usuario, uc.nome AS cancelada_por_nome
           FROM vendas v LEFT JOIN clientes c ON c.id=v.cliente_id JOIN usuarios u ON u.id=v.usuario_id
           LEFT JOIN usuarios uc ON uc.id=v.cancelada_por WHERE v.id=?""", (vid,)))
    if not v:
        raise ApiErro("Venda não encontrada", 404)
    v["itens"] = linhas(conn.execute("SELECT * FROM venda_itens WHERE venda_id=? ORDER BY id", (vid,)))
    v["pagamentos"] = linhas(conn.execute(
        """SELECT p.*, m.nome AS maquininha FROM venda_pagamentos p LEFT JOIN maquininhas m ON m.id=p.maquininha_id
           WHERE venda_id=? ORDER BY p.id""", (vid,)))
    return v


@rota("GET", "/api/vendas")
def listar_vendas(ctx):
    de, ate = periodo(ctx.query)
    vendas = linhas(ctx.conn.execute(
        """SELECT v.id, v.criado_em, v.total, v.desconto, v.status, v.caixa_id, c.nome AS cliente, u.nome AS usuario,
             (SELECT GROUP_CONCAT(forma, ',') FROM venda_pagamentos p WHERE p.venda_id=v.id) AS formas,
             (SELECT GROUP_CONCAT(qtd || 'x ' || descricao, '; ') FROM venda_itens i WHERE i.venda_id=v.id) AS itens
           FROM vendas v LEFT JOIN clientes c ON c.id=v.cliente_id JOIN usuarios u ON u.id=v.usuario_id
           WHERE v.criado_em BETWEEN ? AND ? ORDER BY v.id DESC LIMIT 2000""", (de, ate)))
    return vendas


@rota("GET", "/api/vendas/<id>")
def ver_venda(ctx):
    return _venda(ctx.conn, int(ctx.params["id"]))


@rota("POST", "/api/vendas/<id>/cancelar", papel="admin")
def cancelar_venda(ctx):
    vid = int(ctx.params["id"])
    motivo = texto(ctx.body, "motivo", True, 200)
    with transacao(ctx.conn):
        v = uma(ctx.conn.execute("SELECT v.*, c.status AS caixa_status FROM vendas v JOIN caixas c ON c.id=v.caixa_id WHERE v.id=?", (vid,)))
        if not v:
            raise ApiErro("Venda não encontrada", 404)
        if v["status"] == "cancelada":
            raise ApiErro("Essa venda já foi cancelada")
        if v["caixa_status"] != "aberto":
            raise ApiErro("Só dá para cancelar vendas do caixa que está aberto. Para vendas antigas, faça um ajuste no fiado/estoque.")
        ctx.conn.execute("UPDATE vendas SET status='cancelada', cancelada_em=?, cancelada_por=?, cancel_motivo=? WHERE id=?",
                         (agora(), ctx.usuario["id"], motivo, vid))
        for it in ctx.conn.execute(
                """SELECT i.variante_id, i.qtd, v.controla_estoque FROM venda_itens i JOIN variantes v ON v.id=i.variante_id
                   WHERE i.venda_id=?""", (vid,)).fetchall():
            if it["controla_estoque"]:
                ctx.conn.execute("UPDATE variantes SET estoque=estoque+? WHERE id=?", (it["qtd"], it["variante_id"]))
                ctx.conn.execute(
                    """INSERT INTO estoque_movimentos(variante_id, tipo, qtd, venda_id, usuario_id, criado_em)
                       VALUES (?, 'cancelamento', ?, ?, ?, ?)""", (it["variante_id"], it["qtd"], vid, ctx.usuario["id"], agora()))
        ctx.conn.execute("UPDATE fiado_movimentos SET estornado=1 WHERE venda_id=?", (vid,))
        registrar(ctx.conn, ctx, "Cancelou venda", f"#{vid} - {motivo}")
    return _venda(ctx.conn, vid)


# ================================================================ RELATÓRIOS / DASHBOARD
def _relatorio(conn, de, ate):
    r = uma(conn.execute(
        """SELECT COUNT(*) AS vendas, COALESCE(SUM(total),0) AS faturamento, COALESCE(SUM(desconto),0) AS descontos
           FROM vendas WHERE status='concluida' AND criado_em BETWEEN ? AND ?""", (de, ate)))
    custo = conn.execute(
        """SELECT COALESCE(SUM(i.qtd*i.custo_unit),0) FROM venda_itens i JOIN vendas v ON v.id=i.venda_id
           WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ?""", (de, ate)).fetchone()[0]
    taxas = conn.execute(
        """SELECT COALESCE(SUM(p.taxa),0) FROM venda_pagamentos p JOIN vendas v ON v.id=p.venda_id
           WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ?""", (de, ate)).fetchone()[0]
    taxas += conn.execute(
        """SELECT COALESCE(SUM(taxa),0) FROM fiado_movimentos WHERE tipo='pagamento' AND estornado=0
           AND criado_em BETWEEN ? AND ?""", (de, ate)).fetchone()[0]
    r["custo"], r["taxas"] = custo, taxas
    r["lucro_bruto"] = r["faturamento"] - custo - taxas
    r["ticket_medio"] = round(r["faturamento"] / r["vendas"]) if r["vendas"] else 0

    por_forma = {f: 0 for f in FORMAS}
    for x in conn.execute(
            """SELECT p.forma, SUM(p.valor) AS v FROM venda_pagamentos p JOIN vendas v ON v.id=p.venda_id
               WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ? GROUP BY p.forma""", (de, ate)):
        por_forma[x["forma"]] = x["v"]
    fiado_recebido = conn.execute(
        """SELECT COALESCE(SUM(valor),0) FROM fiado_movimentos WHERE tipo='pagamento' AND estornado=0
           AND criado_em BETWEEN ? AND ?""", (de, ate)).fetchone()[0]
    por_categoria = linhas(conn.execute(
        """SELECT COALESCE(NULLIF(i.categoria,''),'Sem categoria') AS nome, SUM(i.total) AS valor, SUM(i.qtd) AS qtd
           FROM venda_itens i JOIN vendas v ON v.id=i.venda_id
           WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ? GROUP BY 1 ORDER BY valor DESC""", (de, ate)))
    top = linhas(conn.execute(
        """SELECT i.descricao AS nome, SUM(i.qtd) AS qtd, SUM(i.total) AS valor
           FROM venda_itens i JOIN vendas v ON v.id=i.venda_id
           WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ? GROUP BY i.descricao
           ORDER BY valor DESC LIMIT 10""", (de, ate)))
    por_dia = linhas(conn.execute(
        """SELECT substr(criado_em,1,10) AS dia, COUNT(*) AS vendas, SUM(total) AS valor
           FROM vendas WHERE status='concluida' AND criado_em BETWEEN ? AND ? GROUP BY dia ORDER BY dia""", (de, ate)))
    por_hora = linhas(conn.execute(
        """SELECT CAST(substr(criado_em,12,2) AS INTEGER) AS hora, COUNT(*) AS vendas, SUM(total) AS valor
           FROM vendas WHERE status='concluida' AND criado_em BETWEEN ? AND ? GROUP BY hora ORDER BY hora""", (de, ate)))
    return {"resumo": r, "por_forma": por_forma, "fiado_recebido": fiado_recebido, "por_categoria": por_categoria,
            "top_produtos": top, "por_dia": por_dia, "por_hora": por_hora}


@rota("GET", "/api/relatorio")
def relatorio(ctx):
    de, ate = periodo(ctx.query)
    return _relatorio(ctx.conn, de, ate)


@rota("GET", "/api/dashboard")
def dashboard(ctx):
    conn = ctx.conn
    hoje = datetime.date.today()
    h = hoje.isoformat()
    ini_mes = hoje.replace(day=1).isoformat()
    ini_30 = (hoje - datetime.timedelta(days=29)).isoformat()
    ontem = (hoje - datetime.timedelta(days=1)).isoformat()
    dia = _relatorio(conn, h + " 00:00:00", h + " 23:59:59")
    mes = _relatorio(conn, ini_mes + " 00:00:00", h + " 23:59:59")
    ont = _relatorio(conn, ontem + " 00:00:00", ontem + " 23:59:59")["resumo"]
    serie = {r["dia"]: r for r in _relatorio(conn, ini_30 + " 00:00:00", h + " 23:59:59")["por_dia"]}
    dias = []
    for i in range(30):
        d = (hoje - datetime.timedelta(days=29 - i)).isoformat()
        dias.append({"dia": d, "valor": serie.get(d, {}).get("valor", 0) or 0, "vendas": serie.get(d, {}).get("vendas", 0) or 0})
    fiado = uma(conn.execute(
        f"""SELECT COUNT(*) AS clientes, COALESCE(SUM(saldo),0) AS total FROM
            (SELECT {SQL_SALDO} AS saldo FROM clientes c) WHERE saldo > 0"""))
    devedores = linhas(conn.execute(
        f"""SELECT * FROM (SELECT c.id, c.nome, c.telefone, {SQL_SALDO} AS saldo FROM clientes c)
            WHERE saldo > 0 ORDER BY saldo DESC LIMIT 5"""))
    estoque_baixo = linhas(conn.execute(
        """SELECT v.id, p.id AS produto_id, p.nome AS produto, v.nome AS variacao, v.estoque, v.estoque_minimo
           FROM variantes v JOIN produtos p ON p.id=v.produto_id
           WHERE v.ativo=1 AND p.ativo=1 AND v.controla_estoque=1 AND v.estoque <= v.estoque_minimo
           ORDER BY v.estoque LIMIT 10"""))
    cx = caixa_aberto(conn)
    return {"hoje": dia["resumo"], "ontem": ont, "mes": mes["resumo"], "mes_por_forma": mes["por_forma"],
            "mes_por_categoria": mes["por_categoria"], "mes_top": mes["top_produtos"][:5], "dias": dias,
            "fiado": fiado, "devedores": devedores, "estoque_baixo": estoque_baixo,
            "caixa": _caixa_completo(conn, cx) if cx else None}


# ================================================================ EXPORTAÇÃO (CSV p/ Excel)
def _csv(nome, cabecalho, rows):
    buf = io.StringIO()
    buf.write("﻿")  # BOM: o Excel abre acentos certinho
    w = csv.writer(buf, delimiter=";", lineterminator="\r\n")
    w.writerow(cabecalho)
    for r in rows:
        w.writerow(r)
    return Arquivo(nome, buf.getvalue().encode("utf-8"))


def _num(c):
    return f"{(c or 0) / 100:.2f}".replace(".", ",")


def exportar(ctx, tipo):
    conn, q = ctx.conn, ctx.query
    sufixo = f"{(q.get('de') or '')}_{(q.get('ate') or '')}".strip("_")
    if tipo == "vendas":
        de, ate = periodo(q)
        rows = conn.execute(
            """SELECT v.id, v.criado_em, v.status, c.nome, u.nome, v.subtotal, v.desconto, v.total,
                 (SELECT GROUP_CONCAT(forma || ':' || printf('%.2f', valor/100.0), ' | ') FROM venda_pagamentos p WHERE p.venda_id=v.id),
                 v.cancel_motivo
               FROM vendas v LEFT JOIN clientes c ON c.id=v.cliente_id JOIN usuarios u ON u.id=v.usuario_id
               WHERE v.criado_em BETWEEN ? AND ? ORDER BY v.id""", (de, ate)).fetchall()
        return _csv(f"vendas_{sufixo}.csv",
                    ["Venda", "Data", "Situação", "Cliente", "Vendedor", "Subtotal", "Desconto", "Total", "Pagamentos", "Motivo cancelamento"],
                    [[r[0], r[1], r[2], r[3] or "", r[4], _num(r[5]), _num(r[6]), _num(r[7]), r[8] or "", r[9] or ""] for r in rows])
    if tipo == "itens":
        de, ate = periodo(q)
        rows = conn.execute(
            """SELECT v.id, v.criado_em, i.categoria, i.descricao, i.qtd, i.preco_unit, i.total, i.custo_unit
               FROM venda_itens i JOIN vendas v ON v.id=i.venda_id
               WHERE v.status='concluida' AND v.criado_em BETWEEN ? AND ? ORDER BY v.id""", (de, ate)).fetchall()
        return _csv(f"itens_vendidos_{sufixo}.csv",
                    ["Venda", "Data", "Categoria", "Produto", "Qtd", "Preço unit.", "Total", "Custo unit."],
                    [[r[0], r[1], r[2], r[3], r[4], _num(r[5]), _num(r[6]), _num(r[7])] for r in rows])
    if tipo == "fiado":
        rows = conn.execute(
            f"""SELECT * FROM (SELECT c.id, c.nome, c.telefone, {SQL_SALDO} AS saldo FROM clientes c)
                WHERE saldo <> 0 ORDER BY saldo DESC""").fetchall()
        return _csv("fiado_em_aberto.csv", ["Cliente", "Nome", "Telefone", "Saldo devedor"],
                    [[r[0], r[1], r[2], _num(r[3])] for r in rows])
    if tipo == "produtos":
        rows = conn.execute(
            """SELECT p.id, p.nome, v.nome, c.nome, p.tipo, v.codigo, v.preco, v.custo, v.estoque, v.estoque_minimo
               FROM variantes v JOIN produtos p ON p.id=v.produto_id LEFT JOIN categorias c ON c.id=p.categoria_id
               WHERE v.ativo=1 AND p.ativo=1 ORDER BY p.nome""").fetchall()
        return _csv("produtos_estoque.csv",
                    ["Produto", "Nome", "Variação", "Categoria", "Tipo", "Código", "Preço", "Custo", "Estoque", "Estoque mínimo"],
                    [[r[0], r[1], r[2], r[3] or "", r[4], r[5] or "", _num(r[6]), _num(r[7]), r[8], r[9]] for r in rows])
    if tipo == "caixas":
        rows = conn.execute(
            """SELECT c.id, c.aberto_em, c.fechado_em, ua.nome, c.valor_inicial, c.valor_esperado, c.valor_contado,
                 (SELECT COALESCE(SUM(total),0) FROM vendas v WHERE v.caixa_id=c.id AND v.status='concluida'), c.obs
               FROM caixas c JOIN usuarios ua ON ua.id=c.aberto_por ORDER BY c.id""").fetchall()
        return _csv("caixas.csv",
                    ["Caixa", "Aberto em", "Fechado em", "Aberto por", "Troco inicial", "Dinheiro esperado", "Dinheiro contado",
                     "Diferença", "Total vendido", "Observação"],
                    [[r[0], r[1], r[2] or "", r[3], _num(r[4]), _num(r[5]), _num(r[6]),
                      _num((r[6] or 0) - (r[5] or 0)) if r[6] is not None else "", _num(r[7]), r[8]] for r in rows])
    raise ApiErro("Tipo de exportação inválido", 404)


# rotas de exportação com nome (vendas, itens, fiado, produtos, caixas)
for _t in ("vendas", "itens", "fiado", "produtos", "caixas"):
    ROTAS.append(("GET", re.compile(f"^/api/exportar/{_t}$"), (lambda t: (lambda ctx: exportar(ctx, t)))(_t), None, False))
