// Gera os prints do README a partir do MODO TREINO (dados fictícios).
// Uso:  1) python demo.py --sem-navegador      (em outro terminal)
//       2) node tools/gerar_prints.mjs
// Requer Node 22+ (WebSocket nativo) e Microsoft Edge ou Chrome instalado.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const NAVEGADOR = process.env.NAVEGADOR || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.CAIXAEZZ_URL || 'http://127.0.0.1:5056';
const SAIDA = fileURLToPath(new URL('../docs/imagens/', import.meta.url));
const PORTA = 9333;
const LARGURA = 1440, ALTURA = 900;
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(SAIDA, { recursive: true });
const perfil = mkdtempSync(join(tmpdir(), 'caixaezz-prints-'));
const nav = spawn(NAVEGADOR, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });

async function alvo() {
  for (let i = 0; i < 60; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
      const p = lista.find((t) => t.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch { /* ainda abrindo */ }
    await dorme(250);
  }
  throw new Error('O navegador não abriu');
}

const ws = new WebSocket(await alvo());
await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
let seq = 0;
const pendentes = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendentes.has(m.id)) {
    const { ok, erro } = pendentes.get(m.id);
    pendentes.delete(m.id);
    m.error ? erro(new Error(m.error.message)) : ok(m.result);
  }
};
const cdp = (method, params = {}) => new Promise((ok, erro) => {
  const id = ++seq;
  pendentes.set(id, { ok, erro });
  ws.send(JSON.stringify({ id, method, params }));
});
async function js(codigo) {
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${codigo} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function abrir(url) { await cdp('Page.navigate', { url }); await dorme(1200); }
async function rota(hash) { await js(`location.hash = '${hash}'`); await dorme(900); }
async function print(nome, inteira = false) {
  const params = { format: 'png' };
  if (inteira) {
    const { cssContentSize: c } = await cdp('Page.getLayoutMetrics');
    params.clip = { x: 0, y: 0, width: LARGURA, height: Math.ceil(c.height), scale: 1 };
    params.captureBeyondViewport = true;
  }
  const { data } = await cdp('Page.captureScreenshot', params);
  writeFileSync(join(SAIDA, nome), Buffer.from(data, 'base64'));
  console.log('ok', nome);
}

try {
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: LARGURA, height: ALTURA, deviceScaleFactor: 1, mobile: false });

  await abrir(BASE);
  await js(`await fetch('/api/logout', { method: 'POST', headers: { 'X-CaixaEzz': '1' } })`);
  await cdp('Page.reload');
  await dorme(1200);
  await print('01-login.png');

  await js(`await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CaixaEzz': '1' },
            body: JSON.stringify({ login: 'demo', senha: 'demo' }) })`);
  await js(`location.hash = '#/inicio'`);
  await cdp('Page.reload');
  await dorme(1500);
  await print('02-inicio.png', true);

  // ---- venda: monta o carrinho digitando na busca, como no balcão
  await rota('#/vender');
  for (const [termo, vezes] of [['vestido', 1], ['kaiak', 1], ['xerox', 10]]) {
    await js(`const b = document.querySelector('#busca'); b.value = '${termo}'; b.dispatchEvent(new Event('input'))`);
    await dorme(500);
    for (let i = 0; i < vezes; i++) await js(`document.querySelector('#busca').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))`);
  }
  await js(`const b = document.querySelector('#busca'); b.value = 'blusa'; b.dispatchEvent(new Event('input'))`);
  await dorme(600);
  await print('03-vender.png');
  await js(`abrirPagamento(); const v = document.querySelector('#pg-valor'); v.value = '300,00'; v.dispatchEvent(new Event('input'))`);
  await dorme(300);
  await print('04-pagamento.png');
  await js('fecharModal(); novaVenda()');

  // ---- fiado
  await js(`S.filtroCli = { q: '', devendo: true }`);
  await rota('#/clientes');
  await print('05-clientes-fiado.png');
  const devedor = await js(`return (await GET('/api/clientes?devendo=1'))[0].id`);
  await rota('#/cliente/' + devedor);
  await print('06-cliente-whatsapp.png');

  // ---- caixa
  await rota('#/caixa');
  await print('07-caixa.png');
  await js(`const cx = (await GET('/api/caixa/atual')).caixa; fecharCaixa(cx);
            const i = document.querySelector('#fc-contado'); i.value = ((cx.resumo.dinheiro_esperado - 200) / 100).toFixed(2).replace('.', ',');
            i.dispatchEvent(new Event('input'))`);
  await dorme(300);
  await print('08-fechar-caixa.png');
  await js('fecharModal()');

  // ---- relatórios
  await rota('#/relatorios');
  await print('09-relatorios.png', true);

  // ---- produtos
  await rota('#/produtos');
  await print('10-produtos.png');
  await js(`const p = (await GET('/api/produtos?q=cal%C3%A7a'))[0]; formProduto(await GET('/api/produtos/' + p.id))`);
  await dorme(400);
  await print('11-produto-grade.png');
  await js('fecharModal()');

  // ---- configurações
  await js(`S.abaCfg = 'maq'`);
  await rota('#/config');
  await print('12-maquininhas.png');
  await js(`S.abaCfg = 'loja'`);
  await rota('#/inicio');
  await rota('#/config');
  await print('13-config-whatsapp.png');
} finally {
  // pede ao próprio navegador para fechar (no Windows o Edge sai da árvore de processos do launcher)
  await Promise.race([cdp('Browser.close').catch(() => {}), dorme(3000)]);
  ws.close();
  nav.kill();
  await dorme(1000);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o navegador ainda pode estar soltando a pasta */ }
}
