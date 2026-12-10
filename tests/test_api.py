"""Testes do fluxo principal. Rodar:  python -m unittest discover -s tests"""
import http.cookiejar
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

TMP = tempfile.mkdtemp(prefix="caixaezz-teste-")
os.environ["CAIXAEZZ_DADOS"] = TMP
os.environ["CAIXAEZZ_PORTA"] = "5099"
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import db  # noqa: E402
import server  # noqa: E402

BASE = "http://127.0.0.1:5099"


class Cliente:
    def __init__(self):
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def req(self, metodo, caminho, dados=None, cabecalho=True):
        corpo = json.dumps(dados).encode() if dados is not None else None
        r = urllib.request.Request(BASE + caminho, data=corpo, method=metodo)
        r.add_header("Content-Type", "application/json")
        if cabecalho:
            r.add_header("X-CaixaEzz", "1")
        try:
            with self.op.open(r) as resp:
                bruto = resp.read()
                return resp.status, (json.loads(bruto) if resp.headers.get_content_type() == "application/json" else bruto)
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())


class FluxoCompleto(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        db.inicializar()
        cls.srv = server.Servidor(("127.0.0.1", 5099), server.Handler)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.c = Cliente()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def ok(self, metodo, caminho, dados=None):
        st, r = self.c.req(metodo, caminho, dados)
        self.assertEqual(st, 200, r)
        return r

    def test_fluxo(self):
        c = self.c
        # sem login
        self.assertEqual(c.req("GET", "/api/produtos")[0], 401)
        self.ok("POST", "/api/setup", {"nome": "Mãe", "login": "admin", "senha": "1234", "loja": "Loja Teste"})
        self.assertEqual(c.req("POST", "/api/setup", {"nome": "x", "login": "y", "senha": "1234"})[0], 403)
        # sem cabeçalho anti-CSRF
        self.assertEqual(c.req("POST", "/api/categorias", {"nome": "X"}, cabecalho=False)[0], 403)

        maq = self.ok("POST", "/api/maquininhas", {"nome": "Azul", "taxa_debito": 1.5, "taxa_credito": 3, "taxa_credito_parcelado": 5})["id"]
        cats = self.ok("GET", "/api/categorias")
        roupas = next(x["id"] for x in cats if x["nome"] == "Roupas")
        p = self.ok("POST", "/api/produtos", {"nome": "Blusa", "categoria_id": roupas, "variantes": [
            {"nome": "P", "codigo": "B1", "preco": 5000, "custo": 2000, "estoque": 3, "estoque_minimo": 1},
            {"nome": "M", "codigo": "B2", "preco": 5000, "custo": 2000, "estoque": 1, "estoque_minimo": 1}]})
        vp, vm = p["variantes"][0]["id"], p["variantes"][1]["id"]
        # código repetido
        self.assertEqual(c.req("POST", "/api/produtos", {"nome": "Outra", "variantes": [{"codigo": "B1", "preco": 1}]})[0], 400)
        self.assertEqual(self.ok("GET", "/api/pdv/busca?q=B2")[0]["id"], vm)

        cli = self.ok("POST", "/api/clientes", {"nome": "Joana", "telefone": "(11) 98888-7777"})["id"]
        # vender sem caixa aberto
        self.assertEqual(c.req("POST", "/api/vendas", {"itens": [{"variante_id": vp, "qtd": 1}], "pagamentos": [{"forma": "pix", "valor": 5000}]})[0], 400)
        self.ok("POST", "/api/caixa/abrir", {"valor_inicial": 10000})
        self.assertEqual(c.req("POST", "/api/caixa/abrir", {"valor_inicial": 0})[0], 400)

        # venda com troco: 2 blusas, desconto 10, paga 100 em dinheiro -> troco 10
        v1 = self.ok("POST", "/api/vendas", {"itens": [{"variante_id": vp, "qtd": 2}], "desconto": 1000,
                                             "pagamentos": [{"forma": "dinheiro", "valor": 10000}]})
        self.assertEqual((v1["total"], v1["troco"], v1["pagamentos"][0]["valor"]), (9000, 1000, 9000))
        # fiado sem cliente
        self.assertEqual(c.req("POST", "/api/vendas", {"itens": [{"variante_id": vm, "qtd": 1}], "pagamentos": [{"forma": "fiado", "valor": 5000}]})[0], 400)
        # cartão sem maquininha
        self.assertEqual(c.req("POST", "/api/vendas", {"itens": [{"variante_id": vm, "qtd": 1}], "pagamentos": [{"forma": "credito", "valor": 5000}]})[0], 400)
        # pagamento dividido: 20 no cartão + 30 fiado
        v2 = self.ok("POST", "/api/vendas", {"cliente_id": cli, "itens": [{"variante_id": vm, "qtd": 1}], "pagamentos": [
            {"forma": "credito", "valor": 2000, "maquininha_id": maq}, {"forma": "fiado", "valor": 3000}]})
        self.assertEqual(v2["pagamentos"][0]["taxa"], 60)
        self.assertEqual(self.ok("GET", f"/api/clientes/{cli}")["saldo"], 3000)
        # pagamento insuficiente
        self.assertEqual(c.req("POST", "/api/vendas", {"itens": [{"variante_id": vp, "qtd": 1}], "pagamentos": [{"forma": "pix", "valor": 100}]})[0], 400)

        # recebe 10 do fiado em dinheiro; não pode receber mais que a dívida
        self.assertEqual(c.req("POST", f"/api/clientes/{cli}/pagamento", {"valor": 9999, "forma": "pix"})[0], 400)
        self.assertEqual(self.ok("POST", f"/api/clientes/{cli}/pagamento", {"valor": 1000, "forma": "dinheiro"})["saldo"], 2000)
        devendo = self.ok("GET", "/api/clientes?devendo=1")
        self.assertEqual(devendo[0]["saldo"], 2000)

        # estoque: P 3-2=1, M 1-1=0
        prod = self.ok("GET", f"/api/produtos/{p['id']}")
        self.assertEqual([v["estoque"] for v in prod["variantes"]], [1, 0])

        # sangria e resumo do caixa
        self.ok("POST", "/api/caixa/movimento", {"tipo": "sangria", "valor": 500, "motivo": "lanche"})
        cx = self.ok("GET", "/api/caixa/atual")["caixa"]
        # 100 inicial + 90 venda + 10 fiado - 5 sangria = 195
        self.assertEqual(cx["resumo"]["dinheiro_esperado"], 19500)
        self.assertEqual(cx["resumo"]["por_forma"]["fiado"], 3000)

        # cancelar venda 2 devolve estoque e estorna fiado
        self.ok("POST", f"/api/vendas/{v2['id']}/cancelar", {"motivo": "teste"})
        self.assertEqual(self.ok("GET", f"/api/clientes/{cli}")["saldo"], -1000)
        self.assertEqual(self.ok("GET", f"/api/produtos/{p['id']}")["variantes"][1]["estoque"], 1)

        rel = self.ok("GET", "/api/relatorio")
        self.assertEqual(rel["resumo"]["faturamento"], 9000)
        self.assertEqual(rel["resumo"]["lucro_bruto"], 9000 - 4000)
        dash = self.ok("GET", "/api/dashboard")
        self.assertEqual(dash["hoje"]["vendas"], 1)
        self.assertEqual(len(dash["dias"]), 30)

        st, csv_ = c.req("GET", "/api/exportar/vendas")
        self.assertEqual(st, 200)
        self.assertIn("Venda;Data", csv_.decode("utf-8-sig"))
        for t in ("itens", "fiado", "produtos", "caixas"):
            self.assertEqual(c.req("GET", f"/api/exportar/{t}")[0], 200)

        fech = self.ok("POST", "/api/caixa/fechar", {"valor_contado": 19000})
        self.assertTrue(fech["backup"]["arquivo"].endswith(".db"))
        cxs = self.ok("GET", "/api/caixas")
        self.assertEqual(cxs[0]["valor_contado"] - cxs[0]["valor_esperado"], -500)
        self.assertIsNone(self.ok("GET", "/api/caixa/atual")["caixa"])

        # operador não pode mexer em produtos
        self.ok("POST", "/api/usuarios", {"nome": "Ajudante", "login": "ajud", "senha": "1111", "papel": "operador"})
        op = Cliente()
        self.assertEqual(op.req("POST", "/api/login", {"login": "ajud", "senha": "errada"})[0], 401)
        self.assertEqual(op.req("POST", "/api/login", {"login": "ajud", "senha": "1111"})[0], 200)
        self.assertEqual(op.req("POST", "/api/produtos", {"nome": "x", "variantes": [{"preco": 1}]})[0], 403)
        self.assertEqual(op.req("GET", "/api/pdv/busca")[0], 200)


if __name__ == "__main__":
    unittest.main()
