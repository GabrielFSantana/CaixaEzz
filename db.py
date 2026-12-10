"""Banco de dados do CaixaEzz (SQLite, um arquivo só).

- Valores em dinheiro são guardados em CENTAVOS (inteiro), para não haver erro de arredondamento.
- Nada importante é apagado: vendas são "canceladas", produtos/clientes são "desativados".
- synchronous=FULL + WAL: mais seguro contra queda de energia.
"""
import datetime
import glob
import hashlib
import os
import secrets
import shutil
import sqlite3
from contextlib import contextmanager

BASE = os.path.dirname(os.path.abspath(__file__))
DADOS = os.environ.get("CAIXAEZZ_DADOS") or os.path.join(BASE, "dados")
DB_PATH = os.path.join(DADOS, "caixaezz.db")
BACKUP_DIR = os.path.join(DADOS, "backups")
MANTER_BACKUPS = 60

SCHEMA_VERSAO = 1

SCHEMA = """
CREATE TABLE IF NOT EXISTS config (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    login TEXT NOT NULL UNIQUE COLLATE NOCASE,
    senha_hash TEXT NOT NULL,
    papel TEXT NOT NULL CHECK (papel IN ('admin','operador')),
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL UNIQUE COLLATE NOCASE,
    ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    categoria_id INTEGER REFERENCES categorias(id),
    tipo TEXT NOT NULL DEFAULT 'produto' CHECK (tipo IN ('produto','servico')),
    descricao TEXT NOT NULL DEFAULT '',
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL
);

-- Subprodutos / variações (tamanho, cor, fragrância...). Todo produto tem ao menos uma.
CREATE TABLE IF NOT EXISTS variantes (
    id INTEGER PRIMARY KEY,
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    nome TEXT NOT NULL DEFAULT '',
    codigo TEXT,
    preco INTEGER NOT NULL DEFAULT 0 CHECK (preco >= 0),
    custo INTEGER NOT NULL DEFAULT 0 CHECK (custo >= 0),
    controla_estoque INTEGER NOT NULL DEFAULT 1,
    estoque INTEGER NOT NULL DEFAULT 0,
    estoque_minimo INTEGER NOT NULL DEFAULT 0,
    ativo INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_variantes_codigo ON variantes(codigo) WHERE codigo IS NOT NULL AND codigo <> '';
CREATE INDEX IF NOT EXISTS ix_variantes_produto ON variantes(produto_id);

CREATE TABLE IF NOT EXISTS estoque_movimentos (
    id INTEGER PRIMARY KEY,
    variante_id INTEGER NOT NULL REFERENCES variantes(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada','ajuste','venda','cancelamento')),
    qtd INTEGER NOT NULL,
    venda_id INTEGER,
    obs TEXT NOT NULL DEFAULT '',
    usuario_id INTEGER,
    criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS maquininhas (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    taxa_debito REAL NOT NULL DEFAULT 0,
    taxa_credito REAL NOT NULL DEFAULT 0,
    taxa_credito_parcelado REAL NOT NULL DEFAULT 0,
    ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL DEFAULT '',
    obs TEXT NOT NULL DEFAULT '',
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS caixas (
    id INTEGER PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('aberto','fechado')),
    aberto_em TEXT NOT NULL,
    aberto_por INTEGER NOT NULL REFERENCES usuarios(id),
    valor_inicial INTEGER NOT NULL DEFAULT 0,
    fechado_em TEXT,
    fechado_por INTEGER REFERENCES usuarios(id),
    valor_esperado INTEGER,
    valor_contado INTEGER,
    obs TEXT NOT NULL DEFAULT ''
);
-- Só pode existir UM caixa aberto por vez.
CREATE UNIQUE INDEX IF NOT EXISTS ux_um_caixa_aberto ON caixas(status) WHERE status = 'aberto';

CREATE TABLE IF NOT EXISTS caixa_movimentos (
    id INTEGER PRIMARY KEY,
    caixa_id INTEGER NOT NULL REFERENCES caixas(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('sangria','suprimento')),
    valor INTEGER NOT NULL CHECK (valor > 0),
    motivo TEXT NOT NULL DEFAULT '',
    usuario_id INTEGER NOT NULL,
    criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vendas (
    id INTEGER PRIMARY KEY,
    caixa_id INTEGER NOT NULL REFERENCES caixas(id),
    cliente_id INTEGER REFERENCES clientes(id),
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    criado_em TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    desconto INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    troco INTEGER NOT NULL DEFAULT 0,
    obs TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'concluida' CHECK (status IN ('concluida','cancelada')),
    cancelada_em TEXT,
    cancelada_por INTEGER,
    cancel_motivo TEXT
);
CREATE INDEX IF NOT EXISTS ix_vendas_data ON vendas(criado_em);
CREATE INDEX IF NOT EXISTS ix_vendas_caixa ON vendas(caixa_id);

CREATE TABLE IF NOT EXISTS venda_itens (
    id INTEGER PRIMARY KEY,
    venda_id INTEGER NOT NULL REFERENCES vendas(id),
    variante_id INTEGER NOT NULL REFERENCES variantes(id),
    descricao TEXT NOT NULL,
    categoria TEXT NOT NULL DEFAULT '',
    qtd INTEGER NOT NULL CHECK (qtd > 0),
    preco_unit INTEGER NOT NULL,
    custo_unit INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_itens_venda ON venda_itens(venda_id);

CREATE TABLE IF NOT EXISTS venda_pagamentos (
    id INTEGER PRIMARY KEY,
    venda_id INTEGER NOT NULL REFERENCES vendas(id),
    forma TEXT NOT NULL CHECK (forma IN ('dinheiro','pix','debito','credito','fiado')),
    maquininha_id INTEGER REFERENCES maquininhas(id),
    parcelas INTEGER NOT NULL DEFAULT 1,
    valor INTEGER NOT NULL CHECK (valor > 0),
    taxa INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_pag_venda ON venda_pagamentos(venda_id);

-- Conta do fiado: 'compra' aumenta a dívida, 'pagamento' diminui, 'ajuste' (+/-) p/ saldo antigo/correções.
CREATE TABLE IF NOT EXISTS fiado_movimentos (
    id INTEGER PRIMARY KEY,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('compra','pagamento','ajuste')),
    valor INTEGER NOT NULL,
    venda_id INTEGER REFERENCES vendas(id),
    caixa_id INTEGER REFERENCES caixas(id),
    forma TEXT,
    maquininha_id INTEGER REFERENCES maquininhas(id),
    taxa INTEGER NOT NULL DEFAULT 0,
    obs TEXT NOT NULL DEFAULT '',
    estornado INTEGER NOT NULL DEFAULT 0,
    usuario_id INTEGER NOT NULL,
    criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_fiado_cliente ON fiado_movimentos(cliente_id);

CREATE TABLE IF NOT EXISTS log (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER,
    acao TEXT NOT NULL,
    detalhe TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
);
"""

CONFIG_PADRAO = {
    "nome_loja": "Minha Loja",
    "telefone_loja": "",
    "endereco_loja": "",
    "chave_pix": "",
    "msg_cobranca": (
        "Olá, {nome}! Tudo bem? Aqui é da {loja}. "
        "Passando para lembrar que há um saldo de {valor} em aberto na sua conta. "
        "Quando puder, é só passar na loja ou fazer um PIX{pix}. Obrigada!"
    ),
    "pasta_backup_extra": "",
    "rodape_cupom": "Obrigada pela preferência! Volte sempre.",
}

CATEGORIAS_PADRAO = ["Roupas", "Acessórios", "Natura", "Serviços (impressão/xerox)"]


def agora():
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def conectar():
    conn = sqlite3.connect(DB_PATH, timeout=15, isolation_level=None, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 15000")
    conn.execute("PRAGMA synchronous = FULL")
    return conn


@contextmanager
def transacao(conn):
    """Tudo dentro do bloco é gravado junto, ou nada é gravado."""
    conn.execute("BEGIN IMMEDIATE")
    try:
        yield conn
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    else:
        conn.execute("COMMIT")


# ---------------------------------------------------------------- senha
def hash_senha(senha):
    sal = secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", senha.encode("utf-8"), bytes.fromhex(sal), 200_000).hex()
    return f"pbkdf2$200000${sal}${h}"


def confere_senha(senha, guardado):
    try:
        _, it, sal, h = guardado.split("$")
        calc = hashlib.pbkdf2_hmac("sha256", senha.encode("utf-8"), bytes.fromhex(sal), int(it)).hex()
        return secrets.compare_digest(calc, h)
    except Exception:
        return False


# ---------------------------------------------------------------- inicialização
def inicializar():
    os.makedirs(DADOS, exist_ok=True)
    os.makedirs(BACKUP_DIR, exist_ok=True)
    conn = conectar()
    try:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(SCHEMA)
        versao = conn.execute("PRAGMA user_version").fetchone()[0]
        if versao == 0:
            with transacao(conn):
                for k, v in CONFIG_PADRAO.items():
                    conn.execute("INSERT OR IGNORE INTO config(chave, valor) VALUES (?, ?)", (k, v))
                for nome in CATEGORIAS_PADRAO:
                    conn.execute("INSERT OR IGNORE INTO categorias(nome) VALUES (?)", (nome,))
                cat = conn.execute("SELECT id FROM categorias WHERE nome = ?", (CATEGORIAS_PADRAO[3],)).fetchone()[0]
                # Serviços de exemplo (preços editáveis na tela de Produtos).
                for nome, preco in (("Xerox preto e branco", 50), ("Impressão preto e branco", 100), ("Impressão colorida", 200)):
                    pid = conn.execute(
                        "INSERT INTO produtos(nome, categoria_id, tipo, criado_em) VALUES (?,?,'servico',?)",
                        (nome, cat, agora()),
                    ).lastrowid
                    conn.execute(
                        "INSERT INTO variantes(produto_id, nome, preco, controla_estoque) VALUES (?, '', ?, 0)",
                        (pid, preco),
                    )
                conn.execute(f"PRAGMA user_version = {SCHEMA_VERSAO}")
        else:
            # garante chaves de config novas em versões futuras
            for k, v in CONFIG_PADRAO.items():
                conn.execute("INSERT OR IGNORE INTO config(chave, valor) VALUES (?, ?)", (k, v))
        ok = conn.execute("PRAGMA quick_check").fetchone()[0]
        return ok
    finally:
        conn.close()


# ---------------------------------------------------------------- backup
def fazer_backup(motivo="manual"):
    """Copia o banco com a API de backup do SQLite (segura mesmo com o sistema aberto)."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    nome = f"caixaezz-{datetime.datetime.now():%Y%m%d-%H%M%S}-{motivo}.db"
    destino = os.path.join(BACKUP_DIR, nome)
    origem = conectar()
    try:
        alvo = sqlite3.connect(destino)
        with alvo:
            origem.backup(alvo)
        alvo.close()
    finally:
        origem.close()

    # cópia extra (pen drive, pasta do Google Drive/OneDrive...)
    extra_ok = None
    try:
        c = conectar()
        row = c.execute("SELECT valor FROM config WHERE chave='pasta_backup_extra'").fetchone()
        c.close()
        extra = (row[0] if row else "").strip()
        if extra:
            if os.path.isdir(extra):
                shutil.copy2(destino, os.path.join(extra, nome))
                extra_ok = True
            else:
                extra_ok = False
    except Exception:
        extra_ok = False

    # mantém só os mais recentes
    arquivos = sorted(glob.glob(os.path.join(BACKUP_DIR, "caixaezz-*.db")))
    for velho in arquivos[:-MANTER_BACKUPS]:
        try:
            os.remove(velho)
        except OSError:
            pass
    return {"arquivo": nome, "extra_ok": extra_ok}


def backup_diario():
    hoje = datetime.datetime.now().strftime("%Y%m%d")
    if not glob.glob(os.path.join(BACKUP_DIR, f"caixaezz-{hoje}-*.db")):
        return fazer_backup("diario")
    return None


def listar_backups():
    out = []
    for p in sorted(glob.glob(os.path.join(BACKUP_DIR, "caixaezz-*.db")), reverse=True):
        st = os.stat(p)
        out.append({
            "arquivo": os.path.basename(p),
            "tamanho_kb": round(st.st_size / 1024, 1),
            "data": datetime.datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
        })
    return out
