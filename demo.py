"""Modo TREINO: sobe o CaixaEzz com dados de exemplo, separado dos dados reais.

    python demo.py      (usuário: demo / senha: demo)  ->  http://127.0.0.1:5056

Os dados de treino ficam em dados-treino/ e podem ser apagados à vontade.
"""
import os
import random
import sys
import datetime

BASE = os.path.dirname(os.path.abspath(__file__))
os.environ["CAIXAEZZ_DADOS"] = os.path.join(BASE, "dados-treino")
os.environ.setdefault("CAIXAEZZ_PORTA", "5056")
sys.path.insert(0, BASE)

import db  # noqa: E402
import server  # noqa: E402


def popular():
    conn = db.conectar()
    if conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0]:
        conn.close()
        return
    rnd = random.Random(7)
    with db.transacao(conn):
        conn.execute("UPDATE config SET valor='Loja Treino' WHERE chave='nome_loja'")
        conn.execute("UPDATE config SET valor='lojatreino@pix.com' WHERE chave='chave_pix'")
        uid = conn.execute("INSERT INTO usuarios(nome, login, senha_hash, papel, criado_em) VALUES ('Demonstração','demo',?,'admin',?)",
                           (db.hash_senha("demo"), db.agora())).lastrowid
        maqs = [conn.execute("INSERT INTO maquininhas(nome, taxa_debito, taxa_credito, taxa_credito_parcelado) VALUES (?,?,?,?)", m).lastrowid
                for m in (("Moderninha", 1.99, 4.98, 8.5), ("Mercado Pago", 1.99, 4.98, 9.9))]
        cat = {r["nome"]: r["id"] for r in conn.execute("SELECT id, nome FROM categorias")}
        catalogo = [
            ("Blusa canelada", "Roupas", ["P", "M", "G"], 4990, 2200),
            ("Calça jeans feminina", "Roupas", ["36", "38", "40", "42"], 12990, 6500),
            ("Vestido floral", "Roupas", ["P", "M", "G"], 8990, 4000),
            ("Camiseta básica", "Roupas", ["P", "M", "G", "GG"], 2990, 1200),
            ("Brinco argola", "Acessórios", [""], 1990, 600),
            ("Bolsa transversal", "Acessórios", ["Preta", "Caramelo"], 7990, 3500),
            ("Kaiak Masculino 100ml", "Natura", [""], 15990, 11000),
            ("Hidratante Tododia", "Natura", ["Algodão", "Ameixa"], 5490, 3800),
            ("Sabonete Ekos (caixa)", "Natura", [""], 3990, 2700),
        ]
        variantes = []
        for nome, c, vars_, preco, custo in catalogo:
            pid = conn.execute("INSERT INTO produtos(nome, categoria_id, criado_em) VALUES (?,?,?)", (nome, cat[c], db.agora())).lastrowid
            for v in vars_:
                est = rnd.randint(0, 12)
                vid = conn.execute("INSERT INTO variantes(produto_id, nome, preco, custo, estoque, estoque_minimo) VALUES (?,?,?,?,?,2)",
                                   (pid, v, preco, custo, est + 20)).lastrowid
                variantes.append((vid, f"{nome}{' - ' + v if v else ''}", c, preco, custo, True))
        for r in conn.execute("SELECT v.id, p.nome, v.preco FROM variantes v JOIN produtos p ON p.id=v.produto_id WHERE p.tipo='servico'").fetchall():
            variantes.append((r[0], r[1], "Serviços (impressão/xerox)", r[2], 0, False))
        clientes = []
        for nome, tel in (("Ana Paula Souza", "11987654321"), ("Joana Lima", "11991234567"), ("Marcos Oliveira", "11976543210"),
                          ("Dona Cida", "1134567890"), ("Fernanda Reis", "11999887766"), ("Paulo Henrique", "")):
            clientes.append(conn.execute("INSERT INTO clientes(nome, telefone, criado_em) VALUES (?,?,?)", (nome, tel, db.agora())).lastrowid)

        hoje = datetime.date.today()
        for d in range(45, -1, -1):
            dia = hoje - datetime.timedelta(days=d)
            if dia.weekday() == 6:
                continue
            ab = f"{dia} 08:{rnd.randint(30, 59):02d}:00"
            cx = conn.execute("INSERT INTO caixas(status, aberto_em, aberto_por, valor_inicial) VALUES ('aberto',?,?,10000)", (ab, uid)).lastrowid
            dinheiro = 0
            for _ in range(rnd.randint(3, 11)):
                t = f"{dia} {rnd.randint(9, 18):02d}:{rnd.randint(0, 59):02d}:{rnd.randint(0, 59):02d}"
                itens = rnd.sample(variantes, rnd.choice([1, 1, 1, 2, 3]))
                linhas_, subtotal = [], 0
                for vid, desc, c, preco, custo, estq in itens:
                    q = rnd.randint(5, 40) if not estq else rnd.choice([1, 1, 2])
                    linhas_.append((vid, desc, c, q, preco, custo))
                    subtotal += q * preco
                forma = rnd.choices(["dinheiro", "pix", "debito", "credito", "fiado"], [3, 5, 2, 2, 1.2])[0]
                cli = rnd.choice(clientes) if forma == "fiado" or rnd.random() < .3 else None
                vid_ = conn.execute("""INSERT INTO vendas(caixa_id, cliente_id, usuario_id, criado_em, subtotal, total)
                                       VALUES (?,?,?,?,?,?)""", (cx, cli, uid, t, subtotal, subtotal)).lastrowid
                for vid, desc, c, q, preco, custo in linhas_:
                    conn.execute("""INSERT INTO venda_itens(venda_id, variante_id, descricao, categoria, qtd, preco_unit, custo_unit, total)
                                    VALUES (?,?,?,?,?,?,?,?)""", (vid_, vid, desc, c, q, preco, custo, q * preco))
                maq = rnd.choice(maqs) if forma in ("debito", "credito") else None
                taxa = round(subtotal * (1.99 if forma == "debito" else 4.98) / 100) if maq else 0
                conn.execute("INSERT INTO venda_pagamentos(venda_id, forma, maquininha_id, valor, taxa) VALUES (?,?,?,?,?)",
                             (vid_, forma, maq, subtotal, taxa))
                if forma == "fiado":
                    conn.execute("""INSERT INTO fiado_movimentos(cliente_id, tipo, valor, venda_id, caixa_id, usuario_id, criado_em)
                                    VALUES (?, 'compra', ?, ?, ?, ?, ?)""", (cli, subtotal, vid_, cx, uid, t))
                if forma == "dinheiro":
                    dinheiro += subtotal
            if rnd.random() < .25:
                c = rnd.choice(clientes)
                saldo = conn.execute(
                    "SELECT COALESCE(SUM(CASE WHEN tipo='pagamento' THEN -valor ELSE valor END),0) FROM fiado_movimentos WHERE cliente_id=?", (c,)).fetchone()[0]
                if saldo > 0:
                    v = min(saldo, rnd.choice([2000, 5000, 10000]))
                    conn.execute("""INSERT INTO fiado_movimentos(cliente_id, tipo, valor, caixa_id, forma, usuario_id, criado_em)
                                    VALUES (?, 'pagamento', ?, ?, 'pix', ?, ?)""", (c, v, cx, uid, f"{dia} 17:00:00"))
            if d > 0:
                esperado = 10000 + dinheiro
                conn.execute("""UPDATE caixas SET status='fechado', fechado_em=?, fechado_por=?, valor_esperado=?, valor_contado=? WHERE id=?""",
                             (f"{dia} 19:05:00", uid, esperado, esperado + rnd.choice([0, 0, 0, -500, 200]), cx))
    conn.close()


if __name__ == "__main__":
    db.inicializar()
    popular()
    server.main()
