<p align="center">
  <img src="docs/imagens/banner.svg" alt="CaixaEzz — caixa simples, offline e seguro para a loja do bairro" width="100%">
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-arquivo%20%C3%BAnico-003B57?logo=sqlite&logoColor=white">
  <img alt="Sem dependências" src="https://img.shields.io/badge/depend%C3%AAncias-zero-0f766e">
  <img alt="Offline" src="https://img.shields.io/badge/funciona-sem%20internet-0f766e">
  <img alt="Windows" src="https://img.shields.io/badge/Windows-pronto%20para%20usar-0078D6?logo=windows&logoColor=white">
</p>

<p align="center">
  <b>Sistema de caixa para loja de bairro</b> — roupas, acessórios, Natura e serviços de impressão/xerox.<br>
  Vendas, abertura e fechamento de caixa, <b>fiado com cobrança pelo WhatsApp</b>, relatórios e dashboard.<br>
  Roda no próprio computador da loja, pelo navegador, <b>sem internet e sem instalar nada além do Python</b>.
</p>

<p align="center">
  <img src="docs/imagens/02-inicio.png" alt="Painel inicial do CaixaEzz" width="92%">
</p>

---

## ✨ Por que o CaixaEzz?

| | |
|---|---|
| 🪶 **Leve de verdade** | Só Python + SQLite. Nenhum servidor de banco, nenhum `pip install`, nada da internet. Roda bem em computador velho. |
| 📴 **Offline** | Tudo funciona sem internet. Só o WhatsApp (claro) precisa dela. |
| 🔒 **Seguro e confiável** | Login com senha, só abre no próprio computador, nada é apagado (vendas são *canceladas* com motivo), registro de todas as ações e backup automático. |
| 🧾 **Feito para o balcão** | Busca rápida, atalhos de teclado, pagamento dividido, troco calculado na hora. |
| 📲 **Fiado sem dor de cabeça** | Saldo de cada cliente, extrato, e um clique para **cobrar no WhatsApp** com a mensagem pronta. |

---

## 📸 Telas

### 🛒 Vender
Busca por nome, código ou categoria, carrinho com quantidade e preço editáveis, desconto. Atalhos: **F2** busca · **Enter** adiciona · **F9** receber.

<img src="docs/imagens/03-vender.png" alt="Tela de vendas" width="100%">

### 💳 Pagamento — dinheiro, PIX, cartão e fiado
Aceita **dinheiro (com troco)**, **PIX**, **débito**, **crédito parcelado** (escolhendo a maquininha) e **fiado**. Dá para **dividir**: R$ 40 no dinheiro + o resto no fiado, por exemplo.

<img src="docs/imagens/04-pagamento.png" alt="Receber pagamento com troco" width="100%">

### 📒 Fiado + WhatsApp
Lista de quem deve, total a receber e atalhos para WhatsApp e ligação.

<img src="docs/imagens/05-clientes-fiado.png" alt="Clientes que estão devendo" width="100%">

Na ficha da cliente: saldo, extrato completo e os botões **Cobrar no WhatsApp**, **Enviar extrato**, **Ligar** e **Copiar número**.

<img src="docs/imagens/06-cliente-whatsapp.png" alt="Ficha da cliente com botões de WhatsApp" width="100%">

O botão abre a conversa (WhatsApp Web ou app) já com a mensagem escrita — é só apertar enviar:

> Olá, Dona Cida! Tudo bem? Aqui é da Loja Treino. Passando para lembrar que há um saldo de **R$ 1.458,30** em aberto na sua conta. Quando puder, é só passar na loja ou fazer um PIX (chave PIX: lojatreino@pix.com). Obrigada!

A mensagem é editável em *Configurações* (`{nome}`, `{loja}`, `{valor}`, `{pix}`). Também dá para **lançar o saldo do caderninho** antigo de cada cliente.

### 🗃️ Caixa — abertura, retiradas e fechamento
Abre com o troco da gaveta, registra retiradas e reforços, e mostra quanto entrou por forma de pagamento e por maquininha.

<img src="docs/imagens/07-caixa.png" alt="Caixa aberto" width="100%">

No fechamento, você conta o dinheiro e o sistema diz se **bateu, sobrou ou faltou**. O relatório pode ser impresso e um backup é feito na hora.

<img src="docs/imagens/08-fechar-caixa.png" alt="Fechamento de caixa" width="100%">

### 📊 Relatórios
Qualquer período (hoje, 7 dias, mês, mês passado, personalizado): faturamento, ticket médio, **lucro bruto estimado** (descontando custo e taxas das maquininhas), vendas por dia, por forma de pagamento, por categoria, produtos mais vendidos e horário de pico. **Exporta para Excel** e **imprime / salva em PDF**.

<img src="docs/imagens/09-relatorios.png" alt="Relatórios" width="100%">

### 👕 Produtos com variações (subprodutos)
Tamanho, cor, fragrância… cada variação com preço, custo e estoque. O botão **Gerar grade** cria `P, M, G, GG` de uma vez. Serviços (xerox, impressão) não controlam estoque.

<img src="docs/imagens/10-produtos.png" alt="Lista de produtos" width="100%">
<img src="docs/imagens/11-produto-grade.png" alt="Cadastro de produto com grade de tamanhos" width="100%">

### ⚙️ Configurações
Maquininhas de cartão com taxas, dados da loja, chave PIX, mensagem de cobrança, categorias, usuários, backup e registro de ações.

<p>
  <img src="docs/imagens/12-maquininhas.png" alt="Maquininhas cadastradas" width="49%">
  <img src="docs/imagens/13-config-whatsapp.png" alt="Configurações da loja e WhatsApp" width="49%">
</p>

<details>
<summary>Tela de login</summary>
<img src="docs/imagens/01-login.png" alt="Login" width="100%">
</details>

> Todas as imagens usam o **modo treino**, com nomes e valores **fictícios**.

---

## 🚀 Instalar na loja (Windows)

1. Instale o **[Python](https://www.python.org/downloads/)** 3.10 ou mais novo — **marque "Add python.exe to PATH"**.
2. Baixe este projeto (**Code → Download ZIP**) e extraia, por exemplo, em `C:\CaixaEzz`.
3. Dê dois cliques em **`CRIAR_ATALHO.bat`** → aparece o ícone **CaixaEzz** na Área de Trabalho.
4. Abra pelo atalho. Na primeira vez ele pede o nome da loja e cria o usuário administrador.

O sistema abre no navegador em `http://127.0.0.1:5055`.

### 🎓 Modo treino
Abra **`TREINAR.bat`**: uma loja de mentira com 45 dias de vendas, clientes e fiado, totalmente separada dos dados reais.
Usuário **`demo`**, senha **`demo`** → `http://127.0.0.1:5056`. Ótimo para aprender sem medo.

### 🗓️ Dia a dia
1. **Caixa → Abrir caixa** (informar o troco da gaveta).
2. Vender pela tela **Vender**.
3. No fim do dia: **Caixa → Fechar o caixa**, contar o dinheiro e digitar. O backup é feito sozinho.

### ✅ Primeiros passos
- **Configurações → Loja e WhatsApp**: nome, endereço, chave PIX e mensagem de cobrança.
- **Configurações → Maquininhas**: cada máquina com suas taxas.
- **Produtos**: confira os preços de exemplo dos serviços (xerox/impressão) e cadastre o resto.
- **Clientes e fiado**: cadastre quem compra fiado e use **"Lançar saldo antigo"** para passar o caderninho.

---

## 💾 Backup

- **Automático**: uma vez por dia ao abrir e **toda vez que o caixa é fechado**. Guarda os 60 últimos em `dados\backups`.
- **Pasta extra** (opcional, em *Configurações → Loja*): pen drive ou pasta do **Google Drive / OneDrive** para ter uma cópia fora do computador.

<details>
<summary><b>Como restaurar um backup</b></summary>

1. Feche o CaixaEzz (no Gerenciador de Tarefas, finalize `pythonw.exe`).
2. Renomeie `dados\caixaezz.db` para `caixaezz-velho.db` (e apague `caixaezz.db-wal` e `caixaezz.db-shm`, se existirem).
3. Copie o backup escolhido de `dados\backups` para `dados\` e renomeie para `caixaezz.db`.
4. Abra o CaixaEzz de novo.
</details>

---

## 🔐 Segurança

- Servidor escuta **apenas em `127.0.0.1`** — ninguém da rede acessa.
- Confere o cabeçalho `Host` (contra *DNS rebinding*) e exige um cabeçalho próprio em toda alteração (contra sites maliciosos tentando enviar comandos).
- Senhas com **PBKDF2-SHA256** (200 mil iterações); bloqueio de 30 s após 5 tentativas erradas.
- Perfis **Administrador** (tudo) e **Operador** (vende, caixa e fiado; não mexe em preços, cancelamentos nem configurações).
- `Content-Security-Policy` rígida, sem scripts de terceiros.
- **Registro de ações**: quem fez o quê e quando (vendas, cancelamentos, fechamentos, ajustes de fiado…).

---

## 🧱 Como é feito

```mermaid
flowchart LR
    N["Navegador<br/>(HTML + CSS + JS puro)"] -- "JSON /api" --> S["server.py<br/>http.server do Python"]
    S --> A["api.py<br/>regras de negócio"]
    A --> D[("caixaezz.db<br/>SQLite · WAL")]
    D -. "backup diário e<br/>no fechamento" .-> B["dados/backups<br/>+ pasta extra"]
```

| Arquivo | O que faz |
|---|---|
| `server.py` | Servidor HTTP (só biblioteca padrão), sessões, login e proteções. |
| `api.py` | Rotas `/api/...`: vendas, caixa, fiado, produtos, relatórios, exportação CSV. |
| `db.py` | Esquema SQLite, senhas e backup. |
| `web/` | Interface: `index.html`, `app.js`, `style.css` — gráficos em SVG próprio, sem CDN. |
| `demo.py` | Modo treino com dados fictícios. |
| `tests/` | Testes do fluxo completo da API. |
| `tools/gerar_prints.mjs` | Gera os prints deste README (Edge headless via DevTools Protocol). |

Decisões que garantem confiabilidade:
- 💰 Dinheiro sempre em **centavos (inteiro)** — zero erro de arredondamento.
- ⚡ SQLite em `WAL` com `synchronous=FULL` — aguenta queda de energia.
- 🔁 Cada venda é gravada numa **transação única** (itens, pagamentos, estoque e fiado juntos — ou nada).
- 🚪 Só **um caixa aberto** por vez, garantido pelo próprio banco.
- 🗂️ Nada se perde: vendas canceladas, produtos e clientes desativados continuam no histórico.

### Rodando para desenvolver

```powershell
python server.py --sem-navegador          # sistema real em http://127.0.0.1:5055
python demo.py                            # modo treino em http://127.0.0.1:5056
python -m unittest discover -s tests      # testes
node tools/gerar_prints.mjs               # regenera os prints (com o modo treino aberto)
```

---

## ❓ Perguntas comuns

- **O botão Ligar funciona no computador?** No Windows ele abre o *Vincular ao Celular* (Phone Link), que liga pelo seu celular. Se não tiver, use **Copiar número**.
- **Esqueci a senha.** Outro administrador troca em *Configurações → Usuários*.
- **Deu erro.** Os detalhes ficam em `dados\caixaezz.log`. Para ver mensagens, rode `python server.py` num terminal.
- **Emite nota fiscal?** Não. O comprovante é um recibo simples ("não é documento fiscal").

---

<p align="center">Feito com carinho para uma loja de bairro de verdade 💚</p>
