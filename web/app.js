/* CaixaEzz — interface (JavaScript puro, sem internet) */
'use strict';

// ============================================================ utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = (c) => ((c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const D2 = (c) => ((c || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FORMAS = { dinheiro: 'Dinheiro', pix: 'PIX', debito: 'Débito', credito: 'Crédito', fiado: 'Fiado' };

function centavos(s) {
  s = String(s ?? '').replace(/[^\d,.-]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : Math.round(n * 100);
}
const dataBR = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}${s.length > 10 ? ' ' + s.slice(11, 16) : ''}` : '');
const diaMes = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
function hojeISO() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function addDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function fone(t) {
  t = String(t || '');
  if (t.length === 11) return `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}`;
  if (t.length === 10) return `(${t.slice(0, 2)}) ${t.slice(2, 6)}-${t.slice(6)}`;
  return t;
}
function mascaraFone(inp) {
  inp.addEventListener('input', () => {
    let d = inp.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 6) d = d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    else if (d.length > 2) d = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    inp.value = d;
  });
}
function linkWhats(tel, msg) { return `https://wa.me/55${tel}${msg ? '?text=' + encodeURIComponent(msg) : ''}`; }
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

const ICONES = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  vender: '<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  caixa: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 12h18M8 7V4h8v3"/>',
  vendas: '<path d="M7 3h10l2 3v15l-3-2-3 2-3-2-3 2V6z"/><path d="M9 9h6M9 13h6"/>',
  produtos: '<path d="M8 3l-5 4 3 3 2-1v12h8V9l2 1 3-3-5-4c-1 2-2.5 3-4 3s-3-1-4-3z"/>',
  clientes: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.6"/>',
  relatorios: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  whats: '<path d="M20.5 3.5A11 11 0 0 0 3.6 17.3L2 22l4.8-1.6A11 11 0 1 0 20.5 3.5z"/><path d="M8.5 7.5c.3-.6.6-.6 1-.6h.6c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.2.4 0 .6a8 8 0 0 0 3.8 3.3c.2.1.4 0 .5-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.3.4.5 0 .6-.3 1.5-1.4 2-1 .4-2.4.3-4.6-.8a12 12 0 0 1-4.7-4.8c-.6-1.2-.4-2.6.2-3.6z" fill="currentColor" stroke="none"/>',
  fone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  lixo: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  editar: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  imprimir: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  baixar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  caixaEst: '<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] || ''}</svg>`;

// ============================================================ estado e API
const S = { usuario: null, loja: '', config: {}, maquininhas: [], categorias: [], venda: null, teclas: null };
const admin = () => S.usuario && S.usuario.papel === 'admin';

async function api(metodo, caminho, corpo) {
  const r = await fetch(caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-CaixaEzz': '1' },
    body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    credentials: 'same-origin',
  });
  let dados = null;
  try { dados = await r.json(); } catch { /* sem corpo */ }
  if (r.status === 401 && !caminho.startsWith('/api/login') && S.usuario) {
    S.usuario = null; telaLogin();
    throw new Error('Sua sessão expirou. Entre novamente.');
  }
  if (!r.ok) throw new Error((dados && dados.erro) || `Erro ${r.status}`);
  return dados;
}
const GET = (c) => api('GET', c);
const POST = (c, b) => api('POST', c, b || {});
const PUT = (c, b) => api('PUT', c, b || {});

function toast(msg, tipo = '') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.textContent = msg;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), tipo === 'erro' ? 6000 : 3500);
}
async function tentar(fn) {
  try { return await fn(); } catch (e) { toast(e.message, 'erro'); return undefined; }
}

// ============================================================ modal
function modal({ titulo, corpo, acoes = [], largo = false, aoFechar }) {
  fecharModal();
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.innerHTML = `<div class="modal ${largo ? 'largo' : ''}" role="dialog" aria-modal="true">
      <div class="modal-cab"><h2>${esc(titulo)}</h2><button class="btn-icone" data-fechar aria-label="Fechar">${ic('x')}</button></div>
      <div class="modal-corpo">${corpo}</div>
      ${acoes.length ? '<div class="modal-acoes"></div>' : ''}
    </div>`;
  const box = $('.modal-acoes', fundo);
  acoes.forEach((a) => {
    const b = document.createElement('button');
    b.className = `btn ${a.classe || ''}`;
    b.innerHTML = a.texto;
    if (a.id) b.id = a.id;
    b.addEventListener('click', async () => {
      if (!a.fn) return fecharModal();
      b.disabled = true;
      try { await a.fn(fundo); } catch (e) { toast(e.message, 'erro'); } finally { b.disabled = false; }
    });
    box.appendChild(b);
  });
  fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) fecharModal(); });
  $('[data-fechar]', fundo).addEventListener('click', fecharModal);
  fundo._aoFechar = aoFechar;
  $('#modal-root').appendChild(fundo);
  const foco = $('input:not([type=hidden]), select, textarea', $('.modal-corpo', fundo));
  if (foco) setTimeout(() => foco.focus(), 30);
  return fundo;
}
function fecharModal() {
  $$('#modal-root .modal-fundo').forEach((m) => { m.remove(); if (m._aoFechar) m._aoFechar(); });
}
function confirmar(titulo, texto, rotulo = 'Confirmar', perigo = false) {
  return new Promise((ok) => {
    modal({
      titulo, corpo: `<p>${texto}</p>`, aoFechar: () => ok(false),
      acoes: [{ texto: 'Voltar' }, { texto: rotulo, classe: perigo ? 'perigo' : 'primario', fn: (m) => { m._aoFechar = null; fecharModal(); ok(true); } }],
    });
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#modal-root .modal-fundo')) { fecharModal(); return; }
  if (S.teclas) S.teclas(e);
});

// tooltip global (data-tip)
const tip = $('#tooltip');
document.addEventListener('mouseover', (e) => {
  const alvo = e.target.closest('[data-tip]');
  if (!alvo) { tip.hidden = true; return; }
  tip.innerHTML = alvo.getAttribute('data-tip');
  tip.hidden = false;
});
document.addEventListener('mousemove', (e) => {
  if (tip.hidden) return;
  const w = tip.offsetWidth;
  tip.style.left = Math.min(e.clientX + 14, window.innerWidth - w - 8) + 'px';
  tip.style.top = (e.clientY + 16) + 'px';
});

// impressão de um trecho (cupom, extrato, fechamento)
function imprimir(html) {
  $('#print-area').innerHTML = html;
  document.body.classList.add('imprimir-area');
  const limpar = () => { document.body.classList.remove('imprimir-area'); window.removeEventListener('afterprint', limpar); };
  window.addEventListener('afterprint', limpar);
  setTimeout(() => window.print(), 50);
}

// ============================================================ gráficos (SVG simples, sem internet)
function graficoColunas(el, dados, { rotulo, valor, dica }) {
  const W = Math.max(el.clientWidth || 600, 320), H = 220, mE = 54, mB = 24, mT = 8;
  const max = Math.max(1, ...dados.map(valor));
  const passo = escalaBonita(max);
  const topo = Math.ceil(max / passo) * passo;
  const aw = W - mE, ah = H - mB - mT;
  const bw = aw / dados.length;
  const larg = Math.max(2, Math.min(28, bw - 2));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de colunas">`;
  for (let v = 0; v <= topo; v += passo) {
    const y = mT + ah - (v / topo) * ah;
    s += `<line class="${v === 0 ? 'base' : 'grade'}" x1="${mE}" x2="${W}" y1="${y}" y2="${y}"/>`;
    s += `<text class="eixo" x="${mE - 6}" y="${y + 4}" text-anchor="end">${esc(curto(v))}</text>`;
  }
  const cada = Math.ceil(dados.length / Math.floor(aw / 46));
  dados.forEach((d, i) => {
    const v = valor(d), h = (v / topo) * ah;
    const x = mE + i * bw + (bw - larg) / 2, y = mT + ah - h;
    const r = Math.min(4, larg / 2, h);
    s += `<g class="col" data-tip="${esc(dica(d))}"><rect class="hit" x="${mE + i * bw}" y="${mT}" width="${bw}" height="${ah}"/>`;
    if (h > 0) s += `<path class="barra" d="M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + larg - r} Q${x + larg},${y} ${x + larg},${y + r} V${y + h} Z"/>`;
    s += '</g>';
    if (i % cada === 0 || i === dados.length - 1) s += `<text class="eixo" x="${mE + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(rotulo(d))}</text>`;
  });
  el.innerHTML = `<div class="grafico">${s}</svg></div>`;
}
function escalaBonita(max) {
  const bruto = max / 4, mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const n = bruto / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
function curto(c) {
  const v = c / 100;
  if (v >= 1000) return 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
  return 'R$ ' + v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}
function barrasH(lista, { nome, valor, fmt = R, extra }) {
  if (!lista.length) return '<div class="vazio">Sem dados no período</div>';
  const max = Math.max(1, ...lista.map(valor));
  return `<div class="hbars">${lista.map((d) => `
    <div class="hbar" data-tip="${esc(`<b>${esc(nome(d))}</b><br>${fmt(valor(d))}${extra ? '<br>' + extra(d) : ''}`)}">
      <span class="nome">${esc(nome(d))}</span>
      <span class="trilho"><span class="preenche" style="width:${(valor(d) / max) * 100}%"></span></span>
      <span class="val">${fmt(valor(d))}</span>
    </div>`).join('')}</div>`;
}

// ============================================================ inicialização / login
async function iniciar() {
  try {
    const e = await GET('/api/estado');
    S.loja = e.loja;
    if (e.precisa_setup) return telaSetup();
    if (!e.usuario) return telaLogin();
    S.usuario = e.usuario;
    await carregarBase();
    montarShell();
  } catch (err) {
    $('#app').innerHTML = `<div class="carregando">Não consegui falar com o sistema. Ele está aberto?<br><small>${esc(err.message)}</small></div>`;
  }
}
async function carregarBase() {
  const [cfg, maq, cats] = await Promise.all([GET('/api/config'), GET('/api/maquininhas'), GET('/api/categorias')]);
  S.config = cfg; S.loja = cfg.nome_loja; S.maquininhas = maq; S.categorias = cats;
}

function telaLogin() {
  S.teclas = null;
  fecharModal();
  $('#app').innerHTML = `<div class="login-fundo"><form class="login" id="f-login">
      <div class="logo"><img src="icone.svg" alt=""><div>CaixaEzz<small>${esc(S.loja)}</small></div></div>
      <label class="campo">Usuário<input name="login" autocomplete="username" required></label>
      <label class="campo">Senha<input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="btn primario grande">Entrar</button>
    </form></div>`;
  $('#f-login [name=login]').focus();
  $('#f-login').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    tentar(async () => {
      await POST('/api/login', { login: f.get('login'), senha: f.get('senha') });
      await iniciar();
    });
  });
}

function telaSetup() {
  $('#app').innerHTML = `<div class="login-fundo"><form class="login" id="f-setup">
      <div class="logo"><img src="icone.svg" alt=""><div>CaixaEzz<small>Primeiro acesso</small></div></div>
      <p class="muted small" style="margin:0">Vamos configurar o sistema. Esse será o usuário <b>administrador</b> (dono da loja).</p>
      <label class="campo">Nome da loja<input name="loja" placeholder="Ex.: Loja da Maria" required></label>
      <label class="campo">Seu nome<input name="nome" required></label>
      <label class="campo">Usuário (para entrar)<input name="login" placeholder="Ex.: maria" required></label>
      <label class="campo">Senha<input name="senha" type="password" minlength="4" required></label>
      <label class="campo">Repita a senha<input name="senha2" type="password" minlength="4" required></label>
      <button class="btn primario grande">Começar</button>
    </form></div>`;
  $('#f-setup').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (f.senha !== f.senha2) return toast('As senhas não são iguais', 'erro');
    tentar(async () => { await POST('/api/setup', f); await iniciar(); toast('Tudo pronto! Bem-vinda ao CaixaEzz.', 'ok'); });
  });
}

const PAGINAS = [
  ['vender', 'Vender', 'vender'],
  ['inicio', 'Início', 'inicio'],
  ['caixa', 'Caixa', 'caixa'],
  ['vendas', 'Vendas', 'vendas'],
  ['clientes', 'Clientes e fiado', 'clientes'],
  ['produtos', 'Produtos', 'produtos'],
  ['relatorios', 'Relatórios', 'relatorios'],
  ['config', 'Configurações', 'config'],
];

function montarShell() {
  $('#app').innerHTML = `<div class="shell">
      <aside class="sidebar">
        <div class="logo"><img src="icone.svg" alt=""><div>CaixaEzz<small>${esc(S.loja)}</small></div></div>
        <nav class="nav">${PAGINAS.map(([r, t, i]) => `<a href="#/${r}" data-rota="${r}" class="${r === 'vender' ? 'destaque' : ''}">${ic(i)}${t}</a>`).join('')}</nav>
        <div class="rodape">${esc(S.usuario.nome)} · ${S.usuario.papel === 'admin' ? 'Administrador' : 'Operador'}<br>
          <button class="btn link" id="sair" style="color:#9cc5c0;padding:4px 0">${ic('sair')} Sair</button></div>
      </aside>
      <div class="main">
        <header class="topbar"><h1 id="titulo"></h1><span class="spacer"></span><span id="status-caixa"></span></header>
        <main class="conteudo" id="pagina"></main>
      </div></div>`;
  $('#sair').addEventListener('click', async () => { await tentar(() => POST('/api/logout')); S.usuario = null; telaLogin(); });
  if (!location.hash) location.hash = '#/inicio';
  navegar();
}

async function atualizarStatusCaixa() {
  const el = $('#status-caixa');
  if (!el) return null;
  const r = await GET('/api/caixa/atual').catch(() => null);
  const cx = r && r.caixa;
  el.innerHTML = cx
    ? `<a class="pill ok" href="#/caixa">Caixa aberto desde ${cx.aberto_em.slice(0, 10) === hojeISO() ? cx.aberto_em.slice(11, 16) : dataBR(cx.aberto_em)}</a>`
    : '<a class="pill off" href="#/caixa">Caixa fechado</a>';
  return cx;
}

const ROTAS = {};
async function navegar() {
  if (!S.usuario) return;
  const [nome, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const rota = ROTAS[nome] ? nome : 'inicio';
  S.teclas = null;
  fecharModal();
  $$('.nav a').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === rota || (rota === 'cliente' && a.dataset.rota === 'clientes')));
  const pg = $('#pagina');
  if (!pg) return;
  pg.innerHTML = '<div class="carregando">Carregando…</div>';
  atualizarStatusCaixa();
  try {
    await ROTAS[rota](pg, arg);
  } catch (e) {
    pg.innerHTML = `<div class="aviso erro">${esc(e.message)}</div>`;
  }
}
window.addEventListener('hashchange', navegar);
const titulo = (t) => { $('#titulo').textContent = t; document.title = `${t} · CaixaEzz`; };

// ============================================================ INÍCIO (dashboard)
ROTAS.inicio = async (pg) => {
  titulo('Início');
  const d = await GET('/api/dashboard');
  const varia = d.ontem.faturamento ? Math.round(((d.hoje.faturamento - d.ontem.faturamento) / d.ontem.faturamento) * 100) : null;
  const formas = Object.entries(d.mes_por_forma).map(([k, v]) => ({ nome: FORMAS[k], valor: v })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor);
  pg.innerHTML = `
    ${d.caixa ? '' : `<div class="aviso" style="margin-bottom:16px">O caixa está <b>fechado</b>. Para começar a vender, <a href="#/caixa">abra o caixa</a>.</div>`}
    <div class="grid g4">
      <div class="card kpi"><span class="rotulo">Vendido hoje</span><span class="valor">${R(d.hoje.faturamento)}</span>
        <span class="sub">${varia === null ? 'Ontem: ' + R(d.ontem.faturamento) : `${varia >= 0 ? '▲' : '▼'} ${Math.abs(varia)}% em relação a ontem (${R(d.ontem.faturamento)})`}</span></div>
      <div class="card kpi"><span class="rotulo">Vendas hoje</span><span class="valor">${d.hoje.vendas}</span>
        <span class="sub">Ticket médio ${R(d.hoje.ticket_medio)}</span></div>
      <div class="card kpi"><span class="rotulo">Vendido no mês</span><span class="valor">${R(d.mes.faturamento)}</span>
        <span class="sub">${d.mes.vendas} vendas · lucro bruto est. ${R(d.mes.lucro_bruto)}</span></div>
      <div class="card kpi"><span class="rotulo">Fiado a receber</span><span class="valor ${d.fiado.total > 0 ? 'neg' : ''}">${R(d.fiado.total)}</span>
        <span class="sub">${d.fiado.clientes} cliente(s) devendo · <a href="#/clientes">ver</a></span></div>
    </div>
    <div class="grid g3" style="margin-top:16px">
      <div class="card span2"><h2>Vendas dos últimos 30 dias</h2><div id="g-dias"></div></div>
      <div class="card"><h2>Formas de pagamento (mês)</h2>${barrasH(formas, { nome: (x) => x.nome, valor: (x) => x.valor })}</div>
      <div class="card"><h2>Por categoria (mês)</h2>${barrasH(d.mes_por_categoria, { nome: (x) => x.nome, valor: (x) => x.valor, extra: (x) => `${x.qtd} itens` })}</div>
      <div class="card"><h2>Mais vendidos (mês)</h2>${barrasH(d.mes_top, { nome: (x) => x.nome, valor: (x) => x.valor, extra: (x) => `${x.qtd} unid.` })}</div>
      <div class="card"><h2>Quem mais deve</h2>${d.devedores.length ? `<table><tbody>${d.devedores.map((c) => `
          <tr><td><a href="#/cliente/${c.id}">${esc(c.nome)}</a></td><td class="num neg">${R(c.saldo)}</td>
          <td class="right">${c.telefone ? `<a class="btn-icone" title="Cobrar no WhatsApp" target="_blank" rel="noopener" href="${esc(linkWhats(c.telefone, msgCobranca(c.nome, c.saldo)))}" style="color:var(--whats)">${ic('whats')}</a>` : ''}</td></tr>`).join('')}</tbody></table>`
          : '<div class="vazio">Ninguém devendo 🎉</div>'}</div>
      ${d.estoque_baixo.length ? `<div class="card span2"><h2>Estoque baixo</h2><div class="row">${d.estoque_baixo.map((v) =>
        `<a class="chip baixo" href="#/produtos" >${esc(v.produto)}${v.variacao ? ' · ' + esc(v.variacao) : ''}: ${v.estoque}</a>`).join('')}</div></div>` : ''}
    </div>`;
  graficoColunas($('#g-dias'), d.dias, {
    rotulo: (x) => diaMes(x.dia), valor: (x) => x.valor,
    dica: (x) => `<b>${dataBR(x.dia)}</b><br>${R(x.valor)} · ${x.vendas} venda(s)`,
  });
};

// "Dona Cida" -> "Dona Cida"; "Ana Paula Souza" -> "Ana"
function primeiroNome(nome) {
  const p = String(nome || '').trim().split(/\s+/);
  return /^(dona|seu|sr\.?|sra\.?|tia|tio)$/i.test(p[0]) && p[1] ? `${p[0]} ${p[1]}` : p[0];
}
function msgCobranca(nome, saldo) {
  const cfg = S.config;
  const pix = cfg.chave_pix ? ` (chave PIX: ${cfg.chave_pix})` : '';
  return (cfg.msg_cobranca || '')
    .replaceAll('{nome}', primeiroNome(nome))
    .replaceAll('{loja}', cfg.nome_loja || '')
    .replaceAll('{valor}', R(saldo))
    .replaceAll('{pix}', pix);
}

// ============================================================ VENDER (PDV)
function novaVenda() { S.venda = { itens: [], cliente: null, desconto: 0 }; }

ROTAS.vender = async (pg) => {
  titulo('Vender');
  if (!S.venda) novaVenda();
  const cx = (await GET('/api/caixa/atual')).caixa;
  if (!cx) {
    pg.innerHTML = `<div class="card" style="max-width:480px">
        <h2>O caixa está fechado</h2><p class="muted">Para vender, primeiro abra o caixa informando quanto tem de troco na gaveta.</p>
        ${formAbrirCaixa()}</div>`;
    ligarAbrirCaixa(pg, () => navegar());
    return;
  }
  pg.innerHTML = `<div class="pdv">
      <section class="card">
        <input id="busca" class="busca-grande" placeholder="Buscar produto, código ou serviço…  (F2)" autocomplete="off">
        <div id="resultados" class="grade-produtos"></div>
      </section>
      <section class="card carrinho">
        <div id="cli-area"></div>
        <div class="itens-carrinho" id="itens"></div>
        <div class="totais" id="totais"></div>
        <button class="btn primario grande" id="finalizar">Receber pagamento (F9)</button>
        <button class="btn link" id="limpar">Limpar venda</button>
      </section></div>`;
  const busca = $('#busca');
  let resultados = [];
  const buscar = debounce(async () => {
    resultados = await GET('/api/pdv/busca?q=' + encodeURIComponent(busca.value)).catch(() => []);
    if (!$('#resultados')) return; // saiu da tela de vendas
    $('#resultados').innerHTML = resultados.length ? resultados.map((v, i) => `
      <button class="prod-card" data-i="${i}">
        <span class="nome">${esc(v.produto)}</span>
        ${v.variacao ? `<span class="var">${esc(v.variacao)}</span>` : ''}
        <span class="preco">${R(v.preco)}</span>
        ${v.controla_estoque ? `<span class="est ${v.estoque <= 0 ? 'zero' : ''}">Estoque: ${v.estoque}</span>` : `<span class="est">${v.tipo === 'servico' ? 'Serviço' : ''}</span>`}
      </button>`).join('') : `<div class="vazio">Nada encontrado. ${admin() ? '<a href="#/produtos">Cadastrar produto</a>' : ''}</div>`;
  }, 180);
  busca.addEventListener('input', buscar);
  busca.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && resultados[0]) { e.preventDefault(); adicionar(resultados[0]); busca.select(); }
  });
  $('#resultados').addEventListener('click', (e) => {
    const b = e.target.closest('.prod-card');
    if (b) { adicionar(resultados[+b.dataset.i]); busca.focus(); busca.select(); }
  });
  $('#finalizar').addEventListener('click', abrirPagamento);
  $('#limpar').addEventListener('click', async () => {
    if (S.venda.itens.length && !(await confirmar('Limpar venda', 'Tirar todos os itens desta venda?', 'Limpar'))) return;
    novaVenda(); desenharCarrinho();
  });
  S.teclas = (e) => {
    if ($('#modal-root .modal-fundo')) return;
    if (e.key === 'F2') { e.preventDefault(); busca.focus(); busca.select(); }
    if (e.key === 'F9') { e.preventDefault(); abrirPagamento(); }
  };
  buscar();
  desenharCarrinho();
  busca.focus();

  function adicionar(v) {
    const ja = S.venda.itens.find((i) => i.variante_id === v.id);
    if (ja) ja.qtd += 1;
    else S.venda.itens.push({ variante_id: v.id, descricao: v.produto + (v.variacao ? ' - ' + v.variacao : ''), qtd: 1, preco_unit: v.preco, estoque: v.controla_estoque ? v.estoque : null });
    const item = ja || S.venda.itens[S.venda.itens.length - 1];
    if (item.estoque !== null && item.qtd > item.estoque) toast(`Atenção: estoque de "${item.descricao}" é ${item.estoque}`, '');
    desenharCarrinho();
  }
};

function subtotalVenda() { return S.venda.itens.reduce((s, i) => s + i.qtd * i.preco_unit, 0); }
function totalVenda() { return Math.max(0, subtotalVenda() - S.venda.desconto); }

function desenharCarrinho() {
  const v = S.venda;
  seletorCliente($('#cli-area'), v.cliente, (c) => { v.cliente = c; desenharCarrinho(); });
  const box = $('#itens');
  box.innerHTML = v.itens.length ? v.itens.map((i, n) => `
    <div class="item" data-n="${n}">
      <span class="desc">${esc(i.descricao)}</span><span></span>
      <button class="btn-icone" data-acao="rem" title="Tirar item">${ic('x')}</button>
      <div class="controles">
        <button class="btn-icone" data-acao="menos">${ic('menos')}</button>
        <input class="qtd" type="number" min="1" value="${i.qtd}" data-campo="qtd">
        <button class="btn-icone" data-acao="mais">${ic('mais')}</button>
        <span class="muted small">×</span>
        <input class="preco-unit input-dinheiro" value="${D2(i.preco_unit)}" data-campo="preco" title="Pode mudar o preço">
      </div>
      <span class="tot">${R(i.qtd * i.preco_unit)}</span>
    </div>`).join('') : '<div class="vazio">Nenhum item ainda.<br>Busque e clique no produto ao lado.</div>';
  box.onclick = (e) => {
    const b = e.target.closest('[data-acao]');
    if (!b) return;
    const it = v.itens[+b.closest('.item').dataset.n];
    if (b.dataset.acao === 'mais') it.qtd++;
    if (b.dataset.acao === 'menos') it.qtd = Math.max(1, it.qtd - 1);
    if (b.dataset.acao === 'rem') v.itens.splice(v.itens.indexOf(it), 1);
    desenharCarrinho();
  };
  box.onchange = (e) => {
    const inp = e.target, it = v.itens[+inp.closest('.item').dataset.n];
    if (inp.dataset.campo === 'qtd') it.qtd = Math.max(1, parseInt(inp.value, 10) || 1);
    if (inp.dataset.campo === 'preco') it.preco_unit = centavos(inp.value);
    desenharCarrinho();
  };
  const sub = subtotalVenda();
  if (v.desconto > sub) v.desconto = sub;
  $('#totais').innerHTML = `
    <div class="linha"><span class="muted">Subtotal (${v.itens.reduce((s, i) => s + i.qtd, 0)} itens)</span><span class="num">${R(sub)}</span></div>
    <div class="linha"><span class="muted">Desconto</span><input id="desconto" class="input-dinheiro" value="${v.desconto ? D2(v.desconto) : ''}" placeholder="0,00"></div>
    <div class="linha"><span>Total</span><span class="total num">${R(totalVenda())}</span></div>`;
  $('#desconto').addEventListener('change', (e) => { v.desconto = centavos(e.target.value); desenharCarrinho(); });
  $('#finalizar').disabled = !v.itens.length;
}

// Campo de cliente com busca + cadastro rápido
function seletorCliente(el, atual, aoEscolher, rotulo = 'Cliente (opcional, obrigatório no fiado)') {
  if (atual) {
    el.innerHTML = `<div class="cliente-escolhido">${ic('clientes')}<strong>${esc(atual.nome)}</strong>
      ${atual.saldo > 0 ? `<span class="pill bad sem-ponto">deve ${R(atual.saldo)}</span>` : ''}
      <button class="btn-icone" title="Trocar cliente">${ic('x')}</button></div>`;
    $('button', el).addEventListener('click', () => aoEscolher(null));
    return;
  }
  el.innerHTML = `<label class="campo">${esc(rotulo)}<div class="seletor-cliente">
      <input placeholder="Buscar cliente pelo nome ou telefone" autocomplete="off">
      <div class="sugestoes hidden"></div></div></label>`;
  const inp = $('input', el), sug = $('.sugestoes', el);
  let lista = [];
  const procurar = debounce(async () => {
    const q = inp.value.trim();
    if (!q) { sug.classList.add('hidden'); return; }
    lista = await GET('/api/clientes?q=' + encodeURIComponent(q)).catch(() => []);
    sug.innerHTML = lista.slice(0, 8).map((c, i) => `<button type="button" data-i="${i}"><span>${esc(c.nome)} <span class="muted small">${esc(fone(c.telefone))}</span></span>${c.saldo > 0 ? `<span class="neg small">deve ${R(c.saldo)}</span>` : ''}</button>`).join('')
      + `<button type="button" data-novo><span>➕ Cadastrar “${esc(q)}”</span></button>`;
    sug.classList.remove('hidden');
  }, 200);
  inp.addEventListener('input', procurar);
  inp.addEventListener('blur', () => setTimeout(() => sug.classList.add('hidden'), 200));
  sug.addEventListener('mousedown', (e) => e.preventDefault());
  sug.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.novo !== undefined) {
      const nome = inp.value.trim();
      const tel = prompt(`Telefone de ${nome} com DDD (pode deixar vazio):`, '');
      if (tel === null) return;
      const r = await tentar(() => POST('/api/clientes', { nome, telefone: tel }));
      if (r) { toast('Cliente cadastrado', 'ok'); aoEscolher({ id: r.id, nome, saldo: 0 }); }
      return;
    }
    aoEscolher(lista[+b.dataset.i]);
  });
}

function abrirPagamento() {
  const v = S.venda;
  if (!v.itens.length) return toast('Adicione itens na venda', 'erro');
  const total = totalVenda();
  const pags = [];
  let forma = 'dinheiro';
  const maqs = S.maquininhas.filter((m) => m.ativo);
  const m = modal({
    titulo: 'Receber pagamento',
    largo: false,
    corpo: `
      <div class="destaque-valor">${R(total)}</div>
      <div class="formas">${Object.entries(FORMAS).map(([k, t]) => `<button type="button" data-forma="${k}">${t}</button>`).join('')}</div>
      <div id="pg-extra" class="stack"></div>
      <div class="row"><label class="campo" style="flex:1">Valor<input id="pg-valor" class="input-dinheiro busca-grande" inputmode="decimal"></label>
        <button class="btn" id="pg-add" style="align-self:flex-end">Adicionar</button></div>
      <div id="pg-linhas" class="stack" style="gap:6px"></div>
      <div id="pg-status"></div>`,
    acoes: [{ texto: 'Voltar' }, { texto: 'Concluir venda (Enter)', classe: 'primario', id: 'pg-ok', fn: concluir }],
  });
  const valorInp = $('#pg-valor', m);
  const pago = () => pags.reduce((s, p) => s + p.valor, 0);

  function desenhar() {
    $$('.formas button', m).forEach((b) => b.classList.toggle('sel', b.dataset.forma === forma));
    const extra = $('#pg-extra', m);
    if (forma === 'debito' || forma === 'credito') {
      extra.innerHTML = maqs.length ? `<div class="row">
          <label class="campo" style="flex:1">Maquininha<select id="pg-maq">${maqs.map((q) => `<option value="${q.id}">${esc(q.nome)}</option>`).join('')}</select></label>
          ${forma === 'credito' ? `<label class="campo" style="width:120px">Parcelas<select id="pg-parc">${Array.from({ length: 12 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>` : ''}
        </div>` : '<div class="ajuda">Dica: cadastre suas maquininhas em Configurações para acompanhar as taxas.</div>';
    } else if (forma === 'fiado') {
      extra.innerHTML = '<div id="pg-cli"></div>';
      seletorCliente($('#pg-cli', m), v.cliente, (c) => { v.cliente = c; desenhar(); }, 'Cliente do fiado');
    } else extra.innerHTML = '';
    $('#pg-linhas', m).innerHTML = pags.map((p, i) => `<div class="pag-linha"><span>${FORMAS[p.forma]}${p.maqNome ? ' · ' + esc(p.maqNome) : ''}${p.parcelas > 1 ? ` · ${p.parcelas}x` : ''}</span>
        <span class="row"><b class="num">${R(p.valor)}</b><button class="btn-icone" data-rem="${i}">${ic('x')}</button></span></div>`).join('');
    const falta = total - pago();
    $('#pg-status', m).innerHTML = falta > 0
      ? `<div class="aviso">Falta receber <b>${R(falta)}</b></div>`
      : `<div class="aviso ok">Tudo certo!${falta < 0 ? ` <b>Troco: ${R(-falta)}</b>` : ''}</div>`;
    if (!valorInp.value || document.activeElement !== valorInp) valorInp.value = falta > 0 ? D2(falta) : '';
  }
  function adicionarPag() {
    const valor = centavos(valorInp.value);
    if (valor <= 0) return false;
    const p = { forma, valor, parcelas: 1 };
    if (forma === 'debito' || forma === 'credito') {
      const sel = $('#pg-maq', m);
      if (sel) { p.maquininha_id = +sel.value; p.maqNome = sel.selectedOptions[0].text; }
      if (forma === 'credito' && $('#pg-parc', m)) p.parcelas = +$('#pg-parc', m).value;
    }
    if (forma === 'fiado' && !v.cliente) { toast('Escolha o cliente do fiado', 'erro'); return false; }
    if (forma !== 'dinheiro' && valor > total - pago()) { toast('Só dá troco em dinheiro. Diminua o valor.', 'erro'); return false; }
    pags.push(p);
    valorInp.value = '';
    desenhar();
    return true;
  }
  $('.formas', m).addEventListener('click', (e) => {
    const b = e.target.closest('[data-forma]');
    if (b) { forma = b.dataset.forma; desenhar(); valorInp.focus(); valorInp.select(); }
  });
  $('#pg-linhas', m).addEventListener('click', (e) => {
    const b = e.target.closest('[data-rem]');
    if (b) { pags.splice(+b.dataset.rem, 1); valorInp.value = ''; desenhar(); }
  });
  $('#pg-add', m).addEventListener('click', () => { adicionarPag(); valorInp.focus(); });
  valorInp.addEventListener('input', () => {  // mostra o troco enquanto digita
    const falta = total - pago(), digitado = centavos(valorInp.value);
    if (forma === 'dinheiro' && falta > 0 && digitado > falta) {
      $('#pg-status', m).innerHTML = `<div class="aviso ok">Troco: <b>${R(digitado - falta)}</b></div>`;
    } else if (falta > 0) {
      $('#pg-status', m).innerHTML = `<div class="aviso">Falta receber <b>${R(falta)}</b></div>`;
    }
  });
  valorInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('#pg-ok', m).click(); }
  });

  async function concluir() {
    if (pago() < total && centavos(valorInp.value) > 0 && !adicionarPag()) return;
    if (pago() < total) { toast(`Falta receber ${R(total - pago())}`, 'erro'); return; }
    if (pags.some((p) => p.forma === 'fiado') && !v.cliente) { toast('Escolha o cliente do fiado', 'erro'); return; }
    const venda = await POST('/api/vendas', {
      cliente_id: v.cliente ? v.cliente.id : null,
      desconto: v.desconto,
      itens: v.itens.map((i) => ({ variante_id: i.variante_id, qtd: i.qtd, preco_unit: i.preco_unit })),
      pagamentos: pags.map((p) => ({ forma: p.forma, valor: p.valor, maquininha_id: p.maquininha_id, parcelas: p.parcelas })),
    });
    novaVenda();
    vendaConcluida(venda);
  }
  desenhar();
  valorInp.focus();
  valorInp.select();
}

function vendaConcluida(venda) {
  modal({
    titulo: `Venda nº ${venda.id} concluída`,
    corpo: `<div class="aviso ok" style="text-align:center"><div class="destaque-valor">${R(venda.total)}</div>
      ${venda.troco ? `<div style="font-size:1.3rem">Troco: <b>${R(venda.troco)}</b></div>` : ''}
      ${venda.cliente && venda.pagamentos.some((p) => p.forma === 'fiado') ? `<div>Anotado no fiado de <b>${esc(venda.cliente)}</b></div>` : ''}</div>`,
    acoes: [
      { texto: `${ic('imprimir')} Imprimir comprovante`, fn: () => imprimir(cupomHTML(venda)) },
      ...(venda.cliente_telefone ? [{ texto: `${ic('whats')} Enviar no WhatsApp`, classe: 'whats', fn: () => window.open(linkWhats(venda.cliente_telefone, cupomTexto(venda)), '_blank', 'noopener') }] : []),
      { texto: 'Nova venda', classe: 'primario', fn: () => fecharModal() },
    ],
    aoFechar: () => { if (location.hash.startsWith('#/vender')) navegar(); },
  });
}

function cupomHTML(v) {
  const c = S.config;
  return `<div class="cupom">
    <h3>${esc(c.nome_loja)}</h3>
    ${c.endereco_loja ? `<div class="c">${esc(c.endereco_loja)}</div>` : ''}
    ${c.telefone_loja ? `<div class="c">${esc(c.telefone_loja)}</div>` : ''}
    <hr><div>Venda nº ${v.id} · ${dataBR(v.criado_em)}</div>
    ${v.cliente ? `<div>Cliente: ${esc(v.cliente)}</div>` : ''}
    ${v.status === 'cancelada' ? '<div class="c"><b>*** VENDA CANCELADA ***</b></div>' : ''}
    <hr><table style="width:100%">${v.itens.map((i) => `<tr><td colspan="2">${esc(i.descricao)}</td></tr>
      <tr><td>${i.qtd} x ${D2(i.preco_unit)}</td><td class="num">${D2(i.total)}</td></tr>`).join('')}</table>
    <hr><table style="width:100%">
      ${v.desconto ? `<tr><td>Subtotal</td><td class="num">${D2(v.subtotal)}</td></tr><tr><td>Desconto</td><td class="num">-${D2(v.desconto)}</td></tr>` : ''}
      <tr class="tot"><td>TOTAL</td><td class="num">${R(v.total)}</td></tr>
      ${v.pagamentos.map((p) => `<tr><td>${FORMAS[p.forma]}${p.parcelas > 1 ? ` ${p.parcelas}x` : ''}</td><td class="num">${D2(p.valor)}</td></tr>`).join('')}
      ${v.troco ? `<tr><td>Troco</td><td class="num">${D2(v.troco)}</td></tr>` : ''}
    </table><hr>
    <div class="c">${esc(c.rodape_cupom || '')}</div>
    <div class="c" style="font-size:10px;margin-top:4px">Não é documento fiscal</div></div>`;
}
function cupomTexto(v) {
  return `*${S.config.nome_loja}* — Compra nº ${v.id} (${dataBR(v.criado_em)})\n`
    + v.itens.map((i) => `• ${i.qtd}x ${i.descricao} — ${R(i.total)}`).join('\n')
    + (v.desconto ? `\nDesconto: -${R(v.desconto)}` : '')
    + `\n*Total: ${R(v.total)}*\n`
    + v.pagamentos.map((p) => `${FORMAS[p.forma]}: ${R(p.valor)}`).join('\n')
    + `\n\n${S.config.rodape_cupom || ''}`;
}

// ============================================================ CAIXA
function formAbrirCaixa() {
  return `<form id="f-abrir" class="stack">
    <label class="campo">Troco inicial na gaveta (R$)<input name="valor" class="input-dinheiro busca-grande" inputmode="decimal" placeholder="0,00"></label>
    <button class="btn primario grande">Abrir caixa</button></form>`;
}
function ligarAbrirCaixa(el, depois) {
  const f = $('#f-abrir', el);
  $('input', f).focus();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    tentar(async () => {
      await POST('/api/caixa/abrir', { valor_inicial: centavos(f.valor.value) });
      toast('Caixa aberto. Boas vendas!', 'ok');
      depois();
    });
  });
}

ROTAS.caixa = async (pg) => {
  titulo('Caixa');
  const [{ caixa: cx }, hist] = await Promise.all([GET('/api/caixa/atual'), GET('/api/caixas')]);
  const historico = `<div class="card" style="margin-top:16px"><div class="card-titulo"><h2>Caixas anteriores</h2><span class="spacer"></span>
      <a class="btn pequeno" href="/api/exportar/caixas" download>${ic('baixar')} Exportar (Excel)</a></div>
    <div class="tabela-wrap"><table><thead><tr><th>Nº</th><th>Aberto</th><th>Fechado</th><th>Por</th><th class="num">Vendido</th><th class="num">Dinheiro esperado</th><th class="num">Contado</th><th class="num">Diferença</th></tr></thead><tbody>
    ${hist.filter((c) => c.status === 'fechado').map((c) => {
      const dif = c.valor_contado - c.valor_esperado;
      return `<tr class="clicavel" data-id="${c.id}"><td>${c.id}</td><td>${dataBR(c.aberto_em)}</td><td>${dataBR(c.fechado_em)}</td><td>${esc(c.aberto_por_nome)}</td>
        <td class="num">${R(c.vendas_total)}</td><td class="num">${R(c.valor_esperado)}</td><td class="num">${R(c.valor_contado)}</td>
        <td class="num ${dif < 0 ? 'neg' : dif > 0 ? 'pos' : ''}">${dif === 0 ? 'certinho' : (dif > 0 ? 'sobrou ' : 'faltou ') + R(Math.abs(dif))}</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="vazio">Nenhum caixa fechado ainda</td></tr>'}</tbody></table></div></div>`;

  if (!cx) {
    pg.innerHTML = `<div class="card" style="max-width:480px"><h2>Abrir o caixa</h2>
      <p class="muted">Conte o dinheiro que está na gaveta para troco e informe abaixo.</p>${formAbrirCaixa()}</div>${historico}`;
    ligarAbrirCaixa(pg, () => navegar());
  } else {
    const r = cx.resumo;
    const linhaForma = (k) => `<tr><td>${FORMAS[k]}</td><td class="num">${R(r.por_forma[k])}</td><td class="num">${k === 'fiado' ? '—' : R(r.fiado_recebido[k])}</td></tr>`;
    pg.innerHTML = `
      <div class="grid g4">
        <div class="card kpi"><span class="rotulo">Vendas neste caixa</span><span class="valor">${R(r.vendas_total)}</span><span class="sub">${r.vendas_qtd} vendas${r.canceladas ? ` · ${r.canceladas} cancelada(s)` : ''}</span></div>
        <div class="card kpi"><span class="rotulo">Dinheiro que deve ter na gaveta</span><span class="valor">${R(r.dinheiro_esperado)}</span><span class="sub">Troco inicial ${R(cx.valor_inicial)}</span></div>
        <div class="card kpi"><span class="rotulo">Entrou de verdade</span><span class="valor">${R(r.total_entradas)}</span><span class="sub">Sem contar o fiado</span></div>
        <div class="card kpi"><span class="rotulo">Aberto</span><span class="valor" style="font-size:1.2rem">${dataBR(cx.aberto_em)}</span><span class="sub">por ${esc(cx.aberto_por_nome)}</span></div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><h2>Por forma de pagamento</h2><table><thead><tr><th></th><th class="num">Vendas</th><th class="num">Fiado recebido</th></tr></thead>
          <tbody>${Object.keys(FORMAS).map(linhaForma).join('')}</tbody></table>
          ${r.por_maquininha.length ? `<h3 style="margin:14px 0 6px">Maquininhas</h3><table><tbody>${r.por_maquininha.map((q) => `<tr><td>${esc(q.nome)} · ${FORMAS[q.forma]}</td><td class="num">${R(q.valor)}</td><td class="num muted small">taxa ${R(q.taxa)}</td></tr>`).join('')}</tbody></table>` : ''}
        </div>
        <div class="card"><div class="card-titulo"><h2>Retiradas e reforços</h2></div>
          <div class="row" style="margin-bottom:10px">
            <button class="btn" data-mov="sangria">${ic('menos')} Retirar dinheiro</button>
            <button class="btn" data-mov="suprimento">${ic('mais')} Colocar dinheiro</button></div>
          ${r.movimentos.length ? `<table><tbody>${r.movimentos.map((m) => `<tr><td>${dataBR(m.criado_em).slice(11)}</td><td>${m.tipo === 'sangria' ? 'Retirada' : 'Reforço'}: ${esc(m.motivo)}</td><td class="num ${m.tipo === 'sangria' ? 'neg' : 'pos'}">${m.tipo === 'sangria' ? '-' : '+'}${R(m.valor)}</td></tr>`).join('')}</tbody></table>` : '<div class="vazio">Nenhuma retirada ou reforço</div>'}
          <div class="row end" style="margin-top:20px"><button class="btn" id="imp-parcial">${ic('imprimir')} Imprimir parcial</button>
            <button class="btn primario" id="fechar-caixa">Fechar o caixa</button></div>
        </div>
      </div>${historico}`;
    $$('[data-mov]', pg).forEach((b) => b.addEventListener('click', () => movimentoCaixa(b.dataset.mov)));
    $('#imp-parcial').addEventListener('click', () => imprimir(relCaixaHTML(cx)));
    $('#fechar-caixa').addEventListener('click', () => fecharCaixa(cx));
  }
  $$('tr[data-id]', pg).forEach((tr) => tr.addEventListener('click', async () => {
    const c = await tentar(() => GET('/api/caixas/' + tr.dataset.id));
    if (c) modal({ titulo: `Caixa nº ${c.id}`, largo: true, corpo: relCaixaHTML(c), acoes: [{ texto: `${ic('imprimir')} Imprimir`, fn: () => imprimir(relCaixaHTML(c)) }, { texto: 'Fechar', classe: 'primario' }] });
  }));
};

function movimentoCaixa(tipo) {
  modal({
    titulo: tipo === 'sangria' ? 'Retirar dinheiro do caixa' : 'Colocar dinheiro no caixa',
    corpo: `<label class="campo">Valor (R$)<input id="mv-valor" class="input-dinheiro" inputmode="decimal"></label>
      <label class="campo">Motivo<input id="mv-motivo" placeholder="${tipo === 'sangria' ? 'Ex.: pagamento de fornecedor, depósito' : 'Ex.: mais troco'}"></label>`,
    acoes: [{ texto: 'Voltar' }, {
      texto: 'Confirmar', classe: 'primario', fn: async (m) => {
        await POST('/api/caixa/movimento', { tipo, valor: centavos($('#mv-valor', m).value), motivo: $('#mv-motivo', m).value });
        fecharModal(); toast('Registrado', 'ok'); navegar();
      },
    }],
  });
}

function fecharCaixa(cx) {
  const esperado = cx.resumo.dinheiro_esperado;
  const m = modal({
    titulo: 'Fechar o caixa',
    corpo: `<p>Conte o dinheiro da gaveta (incluindo o troco) e digite o total.</p>
      <div class="aviso">O sistema calcula que deveria ter <b>${R(esperado)}</b> em dinheiro.</div>
      <label class="campo">Dinheiro contado (R$)<input id="fc-contado" class="input-dinheiro busca-grande" inputmode="decimal"></label>
      <div id="fc-dif"></div>
      <label class="campo">Observação (opcional)<textarea id="fc-obs"></textarea></label>`,
    acoes: [{ texto: 'Voltar' }, {
      texto: 'Fechar caixa', classe: 'primario', fn: async (mm) => {
        const contado = $('#fc-contado', mm).value;
        if (!contado.trim()) throw new Error('Digite quanto dinheiro tem na gaveta');
        await POST('/api/caixa/fechar', { valor_contado: centavos(contado), obs: $('#fc-obs', mm).value });
        const c = await GET('/api/caixas/' + cx.id);
        modal({ titulo: 'Caixa fechado ✔', largo: true, corpo: relCaixaHTML(c), acoes: [{ texto: `${ic('imprimir')} Imprimir`, fn: () => imprimir(relCaixaHTML(c)) }, { texto: 'OK', classe: 'primario' }], aoFechar: navegar });
        toast('Caixa fechado e backup feito', 'ok');
      },
    }],
  });
  $('#fc-contado', m).addEventListener('input', (e) => {
    const dif = centavos(e.target.value) - esperado;
    $('#fc-dif', m).innerHTML = !e.target.value ? '' : dif === 0 ? '<div class="aviso ok">Bateu certinho!</div>'
      : `<div class="aviso ${dif < 0 ? 'erro' : 'ok'}">${dif < 0 ? 'Está faltando' : 'Está sobrando'} <b>${R(Math.abs(dif))}</b></div>`;
  });
}

function relCaixaHTML(c) {
  const r = c.resumo;
  const dif = c.valor_contado != null ? c.valor_contado - c.valor_esperado : null;
  return `<div class="doc-a4"><h2>${esc(S.config.nome_loja)} — Caixa nº ${c.id}</h2>
    <p>Aberto em ${dataBR(c.aberto_em)} por ${esc(c.aberto_por_nome || '')}${c.fechado_em ? ` · Fechado em ${dataBR(c.fechado_em)} por ${esc(c.fechado_por_nome || '')}` : ' · <b>(ainda aberto)</b>'}</p>
    <table><tbody>
      <tr><td>Vendas (${r.vendas_qtd})</td><td class="num">${R(r.vendas_total)}</td></tr>
      <tr><td>Descontos dados</td><td class="num">${R(r.descontos)}</td></tr>
      ${Object.keys(FORMAS).map((k) => `<tr><td>&nbsp;&nbsp;${FORMAS[k]}</td><td class="num">${R(r.por_forma[k])}</td></tr>`).join('')}
      <tr><td>Fiado recebido</td><td class="num">${R(Object.values(r.fiado_recebido).reduce((a, b) => a + b, 0))}</td></tr>
      ${Object.entries(r.fiado_recebido).filter(([, v]) => v).map(([k, v]) => `<tr><td>&nbsp;&nbsp;${FORMAS[k]}</td><td class="num">${R(v)}</td></tr>`).join('')}
      <tr><td>Vendas canceladas</td><td class="num">${r.canceladas}</td></tr>
    </tbody></table>
    <h3 style="margin:14px 0 6px">Dinheiro na gaveta</h3>
    <table><tbody>
      <tr><td>Troco inicial</td><td class="num">${R(c.valor_inicial)}</td></tr>
      <tr><td>+ Vendas em dinheiro</td><td class="num">${R(r.por_forma.dinheiro)}</td></tr>
      <tr><td>+ Fiado recebido em dinheiro</td><td class="num">${R(r.fiado_recebido.dinheiro)}</td></tr>
      <tr><td>+ Reforços</td><td class="num">${R(r.suprimentos)}</td></tr>
      <tr><td>− Retiradas</td><td class="num">${R(r.sangrias)}</td></tr>
      <tr><td><b>Esperado</b></td><td class="num"><b>${R(r.dinheiro_esperado)}</b></td></tr>
      ${dif !== null ? `<tr><td><b>Contado</b></td><td class="num"><b>${R(c.valor_contado)}</b></td></tr>
      <tr><td><b>Diferença</b></td><td class="num ${dif < 0 ? 'neg' : dif > 0 ? 'pos' : ''}"><b>${dif === 0 ? 'certinho' : (dif > 0 ? 'sobrou ' : 'faltou ') + R(Math.abs(dif))}</b></td></tr>` : ''}
    </tbody></table>
    ${r.movimentos.length ? `<h3 style="margin:14px 0 6px">Retiradas e reforços</h3><table><tbody>${r.movimentos.map((m) => `<tr><td>${dataBR(m.criado_em)}</td><td>${m.tipo === 'sangria' ? 'Retirada' : 'Reforço'} — ${esc(m.motivo)} (${esc(m.usuario)})</td><td class="num">${R(m.valor)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${c.obs ? `<p><b>Obs.:</b> ${esc(c.obs)}</p>` : ''}</div>`;
}

// ============================================================ VENDAS
ROTAS.vendas = async (pg) => {
  titulo('Vendas');
  const p = S.filtroVendas || (S.filtroVendas = { de: hojeISO(), ate: hojeISO() });
  const lista = await GET(`/api/vendas?de=${p.de}&ate=${p.ate}`);
  const ok = lista.filter((v) => v.status === 'concluida');
  pg.innerHTML = `<div class="card">
    <div class="row" style="margin-bottom:12px">
      <label class="campo">De<input type="date" id="v-de" value="${p.de}"></label>
      <label class="campo">Até<input type="date" id="v-ate" value="${p.ate}"></label>
      <button class="btn" id="v-filtrar" style="align-self:flex-end">Filtrar</button>
      <span class="spacer"></span>
      <div class="kpi right"><span class="rotulo">${ok.length} vendas</span><span class="valor" style="font-size:1.3rem">${R(ok.reduce((s, v) => s + v.total, 0))}</span></div>
    </div>
    <div class="tabela-wrap"><table><thead><tr><th>Nº</th><th>Data</th><th>Itens</th><th>Cliente</th><th>Pagamento</th><th class="num">Total</th></tr></thead><tbody>
    ${lista.map((v) => `<tr class="clicavel ${v.status === 'cancelada' ? 'cancelada' : ''}" data-id="${v.id}"><td>${v.id}</td><td>${dataBR(v.criado_em)}</td>
      <td class="small" style="max-width:340px">${esc(v.itens || '')}</td><td>${esc(v.cliente || '')}</td>
      <td>${[...new Set((v.formas || '').split(',').filter(Boolean))].map((f) => `<span class="chip">${FORMAS[f]}</span>`).join('')}</td>
      <td class="num">${R(v.total)}</td></tr>`).join('') || '<tr><td colspan="6" class="vazio">Nenhuma venda no período</td></tr>'}
    </tbody></table></div></div>`;
  $('#v-filtrar').addEventListener('click', () => { S.filtroVendas = { de: $('#v-de').value, ate: $('#v-ate').value }; navegar(); });
  $$('tr[data-id]', pg).forEach((tr) => tr.addEventListener('click', () => verVenda(+tr.dataset.id)));
};

async function verVenda(id) {
  const v = await tentar(() => GET('/api/vendas/' + id));
  if (!v) return;
  modal({
    titulo: `Venda nº ${v.id}`,
    largo: true,
    corpo: `${v.status === 'cancelada' ? `<div class="aviso erro">Cancelada em ${dataBR(v.cancelada_em)} por ${esc(v.cancelada_por_nome)} — ${esc(v.cancel_motivo)}</div>` : ''}
      <div class="row muted small"><span>${dataBR(v.criado_em)}</span><span>· Vendedor: ${esc(v.usuario)}</span>${v.cliente ? `<span>· Cliente: <a href="#/cliente/${v.cliente_id}">${esc(v.cliente)}</a></span>` : ''}</div>
      <table><thead><tr><th>Item</th><th class="num">Qtd</th><th class="num">Preço</th><th class="num">Total</th></tr></thead><tbody>
      ${v.itens.map((i) => `<tr><td>${esc(i.descricao)}</td><td class="num">${i.qtd}</td><td class="num">${R(i.preco_unit)}</td><td class="num">${R(i.total)}</td></tr>`).join('')}
      ${v.desconto ? `<tr><td colspan="3">Desconto</td><td class="num">-${R(v.desconto)}</td></tr>` : ''}
      <tr><td colspan="3"><b>Total</b></td><td class="num"><b>${R(v.total)}</b></td></tr></tbody></table>
      <div>${v.pagamentos.map((p) => `<span class="chip">${FORMAS[p.forma]}${p.maquininha ? ' · ' + esc(p.maquininha) : ''}${p.parcelas > 1 ? ` ${p.parcelas}x` : ''}: ${R(p.valor)}</span>`).join(' ')}
      ${v.troco ? `<span class="chip">Troco: ${R(v.troco)}</span>` : ''}</div>`,
    acoes: [
      ...(admin() && v.status === 'concluida' ? [{ texto: 'Cancelar venda', classe: 'perigo', fn: () => cancelarVenda(v) }] : []),
      { texto: `${ic('imprimir')} Imprimir`, fn: () => imprimir(cupomHTML(v)) },
      { texto: 'Fechar', classe: 'primario' },
    ],
  });
}

function cancelarVenda(v) {
  modal({
    titulo: `Cancelar venda nº ${v.id}`,
    corpo: `<p>O estoque volta e, se foi no fiado, a dívida do cliente é retirada. A venda continua no histórico como <b>cancelada</b>.</p>
      <label class="campo">Motivo<input id="cv-motivo" placeholder="Ex.: cliente desistiu, lançado errado"></label>`,
    acoes: [{ texto: 'Voltar' }, {
      texto: 'Cancelar venda', classe: 'perigo', fn: async (m) => {
        await POST(`/api/vendas/${v.id}/cancelar`, { motivo: $('#cv-motivo', m).value });
        fecharModal(); toast('Venda cancelada', 'ok'); navegar();
      },
    }],
  });
}

// ============================================================ PRODUTOS
ROTAS.produtos = async (pg) => {
  titulo('Produtos e serviços');
  const f = S.filtroProd || (S.filtroProd = { q: '', categoria: '', baixo: false });
  pg.innerHTML = `<div class="card">
    <div class="row" style="margin-bottom:12px">
      <input id="p-q" placeholder="Buscar por nome ou código" value="${esc(f.q)}" style="max-width:300px">
      <select id="p-cat" style="max-width:240px"><option value="">Todas as categorias</option>${S.categorias.filter((c) => c.ativo).map((c) => `<option value="${c.id}" ${String(c.id) === String(f.categoria) ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
      <label class="checkbox"><input type="checkbox" id="p-baixo" ${f.baixo ? 'checked' : ''}> Só estoque baixo</label>
      <span class="spacer"></span>
      <a class="btn" href="/api/exportar/produtos" download>${ic('baixar')} Exportar</a>
      ${admin() ? `<button class="btn primario" id="p-novo">${ic('mais')} Novo produto</button>` : ''}
    </div><div id="p-lista" class="tabela-wrap"></div></div>`;
  const carregar = async () => {
    const qs = new URLSearchParams({ q: f.q, categoria: f.categoria, ...(f.baixo ? { estoque_baixo: 1 } : {}) });
    const lista = await GET('/api/produtos?' + qs);
    $('#p-lista').innerHTML = `<table><thead><tr><th>Produto</th><th>Categoria</th><th>Variações / estoque</th><th class="num">Preço</th></tr></thead><tbody>
      ${lista.map((p) => {
        const precos = p.variantes.map((v) => v.preco);
        const faixa = precos.length ? (Math.min(...precos) === Math.max(...precos) ? R(precos[0]) : `${R(Math.min(...precos))} a ${R(Math.max(...precos))}`) : '';
        return `<tr class="${admin() ? 'clicavel' : ''}" data-id="${p.id}"><td><b>${esc(p.nome)}</b>${p.tipo === 'servico' ? ' <span class="chip">serviço</span>' : ''}</td>
          <td>${esc(p.categoria || '')}</td>
          <td>${p.variantes.map((v) => `<span class="chip ${v.controla_estoque && v.estoque <= v.estoque_minimo ? 'baixo' : ''}">${esc(v.nome || 'Único')}${v.controla_estoque ? ': ' + v.estoque : ''}</span>`).join('')}</td>
          <td class="num">${faixa}</td></tr>`;
      }).join('') || '<tr><td colspan="4" class="vazio">Nenhum produto encontrado</td></tr>'}</tbody></table>`;
    if (admin()) $$('#p-lista tr[data-id]').forEach((tr) => tr.addEventListener('click', async () => formProduto(await GET('/api/produtos/' + tr.dataset.id))));
  };
  $('#p-q').addEventListener('input', debounce((e) => { f.q = e.target.value; carregar(); }, 250));
  $('#p-cat').addEventListener('change', (e) => { f.categoria = e.target.value; carregar(); });
  $('#p-baixo').addEventListener('change', (e) => { f.baixo = e.target.checked; carregar(); });
  if ($('#p-novo')) $('#p-novo').addEventListener('click', () => formProduto(null));
  await carregar();
};

function formProduto(p) {
  const novo = !p;
  p = p || { nome: '', tipo: 'produto', categoria_id: '', descricao: '', ativo: 1, variantes: [{ nome: '', codigo: '', preco: 0, custo: 0, estoque: 0, estoque_minimo: 0, controla_estoque: 1 }] };
  const vars = p.variantes.filter((v) => v.ativo !== 0).map((v) => ({ ...v }));
  const m = modal({
    titulo: novo ? 'Novo produto ou serviço' : `Editar: ${p.nome}`,
    largo: true,
    corpo: `<div class="form-grid">
        <label class="campo full">Nome<input id="fp-nome" value="${esc(p.nome)}" placeholder="Ex.: Blusa canelada, Perfume Kaiak, Xerox"></label>
        <label class="campo">Tipo<select id="fp-tipo"><option value="produto">Produto (tem estoque)</option><option value="servico" ${p.tipo === 'servico' ? 'selected' : ''}>Serviço (impressão, xerox...)</option></select></label>
        <label class="campo">Categoria<select id="fp-cat"><option value="">— sem categoria —</option>${S.categorias.filter((c) => c.ativo || c.id === p.categoria_id).map((c) => `<option value="${c.id}" ${c.id === p.categoria_id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
        <label class="campo full">Descrição (opcional)<input id="fp-desc" value="${esc(p.descricao)}"></label>
      </div>
      <div>
        <div class="row" style="margin-bottom:6px"><h3>Variações (tamanho, cor, fragrância…) e preços</h3><span class="spacer"></span>
          <input id="fp-grade" placeholder="Gerar: P, M, G, GG" style="max-width:200px"><button class="btn pequeno" id="fp-gerar">Gerar grade</button></div>
        <p class="ajuda" style="margin:0 0 6px">Se o produto não tem variação, deixe o nome da variação em branco. Código é opcional (código de barras ou referência).</p>
        <div class="tabela-wrap"><table class="variantes-tabela"><thead><tr><th>Variação</th><th>Código</th><th>Preço venda</th><th>Custo</th><th class="col-est">Estoque</th><th class="col-est">Mínimo</th><th></th></tr></thead><tbody id="fp-vars"></tbody></table></div>
        <button class="btn pequeno" id="fp-addvar" style="margin-top:8px">${ic('mais')} Adicionar variação</button>
      </div>
      ${!novo ? `<label class="checkbox"><input type="checkbox" id="fp-ativo" ${p.ativo ? 'checked' : ''}> Produto ativo (desmarque para esconder do caixa)</label>` : ''}`,
    acoes: [{ texto: 'Cancelar' }, { texto: 'Salvar', classe: 'primario', fn: salvar }],
  });
  const tipoSel = $('#fp-tipo', m);
  function lerLinhas() {
    $$('#fp-vars tr', m).forEach((tr, i) => {
      const v = vars[i];
      v.nome = $('[data-c=nome]', tr).value; v.codigo = $('[data-c=codigo]', tr).value;
      v.preco = centavos($('[data-c=preco]', tr).value); v.custo = centavos($('[data-c=custo]', tr).value);
      v.estoque = parseInt($('[data-c=estoque]', tr).value, 10) || 0; v.estoque_minimo = parseInt($('[data-c=minimo]', tr).value, 10) || 0;
    });
  }
  function desenhar() {
    const serv = tipoSel.value === 'servico';
    $$('.col-est', m).forEach((th) => th.classList.toggle('hidden', serv));
    $('#fp-vars', m).innerHTML = vars.map((v, i) => `<tr>
      <td><input data-c="nome" value="${esc(v.nome)}" placeholder="Único"></td>
      <td><input data-c="codigo" value="${esc(v.codigo || '')}"></td>
      <td><input data-c="preco" class="input-dinheiro" value="${D2(v.preco)}"></td>
      <td><input data-c="custo" class="input-dinheiro" value="${D2(v.custo)}"></td>
      <td class="${serv ? 'hidden' : ''}"><input data-c="estoque" type="number" value="${v.estoque}" style="width:80px"></td>
      <td class="${serv ? 'hidden' : ''}"><input data-c="minimo" type="number" min="0" value="${v.estoque_minimo}" style="width:70px"></td>
      <td>${v.id && !serv ? `<button class="btn-icone" data-entrada="${i}" title="Entrada de mercadoria">${ic('caixaEst')}</button>` : ''}
        ${vars.length > 1 ? `<button class="btn-icone" data-rem="${i}" title="Remover">${ic('lixo')}</button>` : ''}</td></tr>`).join('');
  }
  tipoSel.addEventListener('change', () => { lerLinhas(); desenhar(); });
  $('#fp-addvar', m).addEventListener('click', () => {
    lerLinhas();
    const base = vars[vars.length - 1] || {};
    vars.push({ nome: '', codigo: '', preco: base.preco || 0, custo: base.custo || 0, estoque: 0, estoque_minimo: base.estoque_minimo || 0, controla_estoque: 1 });
    desenhar();
  });
  $('#fp-gerar', m).addEventListener('click', () => {
    lerLinhas();
    const nomes = $('#fp-grade', m).value.split(',').map((s) => s.trim()).filter(Boolean);
    if (!nomes.length) return toast('Digite as variações separadas por vírgula. Ex.: P, M, G', 'erro');
    const base = vars[0] || {};
    if (vars.length === 1 && !vars[0].nome && !vars[0].id) vars.length = 0;
    nomes.forEach((n) => vars.push({ nome: n, codigo: '', preco: base.preco || 0, custo: base.custo || 0, estoque: 0, estoque_minimo: base.estoque_minimo || 0, controla_estoque: 1 }));
    $('#fp-grade', m).value = '';
    desenhar();
  });
  $('#fp-vars', m).addEventListener('click', (e) => {
    const rem = e.target.closest('[data-rem]');
    const ent = e.target.closest('[data-entrada]');
    if (rem) { lerLinhas(); vars.splice(+rem.dataset.rem, 1); desenhar(); }
    if (ent) {
      lerLinhas();
      const v = vars[+ent.dataset.entrada];
      const qtd = prompt(`Quantas peças chegaram de "${p.nome}${v.nome ? ' - ' + v.nome : ''}"?\n(use número negativo para dar baixa: perda, defeito, uso próprio)`, '');
      if (!qtd || !parseInt(qtd, 10)) return;
      tentar(async () => {
        await POST(`/api/variantes/${v.id}/estoque`, { qtd: parseInt(qtd, 10), obs: 'Entrada pela tela de produtos' });
        v.estoque += parseInt(qtd, 10);
        desenhar();
        toast('Estoque atualizado', 'ok');
      });
    }
  });
  async function salvar() {
    lerLinhas();
    const serv = tipoSel.value === 'servico';
    await (novo ? POST('/api/produtos', corpo()) : PUT('/api/produtos/' + p.id, corpo()));
    fecharModal();
    toast('Produto salvo', 'ok');
    navegar();
    function corpo() {
      return {
        nome: $('#fp-nome', m).value, tipo: tipoSel.value, categoria_id: $('#fp-cat', m).value || null, descricao: $('#fp-desc', m).value,
        ativo: $('#fp-ativo', m) ? $('#fp-ativo', m).checked : true,
        variantes: vars.map((v) => ({ ...v, controla_estoque: serv ? 0 : 1 })),
      };
    }
  }
  desenhar();
}

// ============================================================ CLIENTES / FIADO
ROTAS.clientes = async (pg) => {
  titulo('Clientes e fiado');
  const f = S.filtroCli || (S.filtroCli = { q: '', devendo: false });
  pg.innerHTML = `<div class="card">
    <div class="row" style="margin-bottom:12px">
      <input id="c-q" placeholder="Buscar por nome ou telefone" value="${esc(f.q)}" style="max-width:300px">
      <label class="checkbox"><input type="checkbox" id="c-dev" ${f.devendo ? 'checked' : ''}> Só quem está devendo</label>
      <span class="spacer"></span>
      <a class="btn" href="/api/exportar/fiado" download>${ic('baixar')} Exportar fiado</a>
      <button class="btn primario" id="c-novo">${ic('mais')} Novo cliente</button>
    </div><div id="c-lista" class="tabela-wrap"></div></div>`;
  const carregar = async () => {
    const lista = await GET('/api/clientes?' + new URLSearchParams({ q: f.q, ...(f.devendo ? { devendo: 1 } : {}) }));
    const total = lista.reduce((s, c) => s + Math.max(0, c.saldo), 0);
    $('#c-lista').innerHTML = `${f.devendo ? `<div class="aviso" style="margin-bottom:10px">Total a receber: <b>${R(total)}</b> de ${lista.length} cliente(s)</div>` : ''}
      <table><thead><tr><th>Nome</th><th>Telefone</th><th class="num">Fiado</th><th>Último pagamento</th><th></th></tr></thead><tbody>
      ${lista.map((c) => `<tr class="clicavel" data-id="${c.id}"><td><b>${esc(c.nome)}</b></td><td>${esc(fone(c.telefone))}</td>
        <td class="num ${c.saldo > 0 ? 'neg' : c.saldo < 0 ? 'pos' : 'muted'}">${c.saldo > 0 ? R(c.saldo) : c.saldo < 0 ? 'crédito ' + R(-c.saldo) : '—'}</td>
        <td class="small muted">${c.ultimo_pagamento ? dataBR(c.ultimo_pagamento).slice(0, 10) : ''}</td>
        <td class="right" style="white-space:nowrap">${c.telefone ? `
          <a class="btn-icone" href="${esc(linkWhats(c.telefone, c.saldo > 0 ? msgCobranca(c.nome, c.saldo) : ''))}" target="_blank" rel="noopener" title="${c.saldo > 0 ? 'Cobrar' : 'Chamar'} no WhatsApp" style="color:var(--whats)">${ic('whats')}</a>
          <a class="btn-icone" href="tel:+55${esc(c.telefone)}" title="Ligar">${ic('fone')}</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Nenhum cliente</td></tr>'}
      </tbody></table>`;
    $$('#c-lista tr[data-id]').forEach((tr) => tr.addEventListener('click', (e) => { if (!e.target.closest('a')) location.hash = '#/cliente/' + tr.dataset.id; }));
  };
  $('#c-q').addEventListener('input', debounce((e) => { f.q = e.target.value; carregar(); }, 250));
  $('#c-dev').addEventListener('change', (e) => { f.devendo = e.target.checked; carregar(); });
  $('#c-novo').addEventListener('click', () => formCliente(null));
  await carregar();
};

function formCliente(c) {
  const m = modal({
    titulo: c ? 'Editar cliente' : 'Novo cliente',
    corpo: `<label class="campo">Nome<input id="fc-nome" value="${esc(c ? c.nome : '')}"></label>
      <label class="campo">Telefone / WhatsApp (com DDD)<input id="fc-tel" type="tel" value="${esc(c ? fone(c.telefone) : '')}" placeholder="(11) 91234-5678"></label>
      <label class="campo">Observação<textarea id="fc-obs" placeholder="Ex.: mora na rua tal, filha da dona X">${esc(c ? c.obs : '')}</textarea></label>
      ${c ? `<label class="checkbox"><input type="checkbox" id="fc-ativo" ${c.ativo ? 'checked' : ''}> Cliente ativo</label>` : ''}`,
    acoes: [{ texto: 'Cancelar' }, {
      texto: 'Salvar', classe: 'primario', fn: async (mm) => {
        const dados = { nome: $('#fc-nome', mm).value, telefone: $('#fc-tel', mm).value, obs: $('#fc-obs', mm).value, ativo: $('#fc-ativo', mm) ? $('#fc-ativo', mm).checked : true };
        if (c) await PUT('/api/clientes/' + c.id, dados);
        else { const r = await POST('/api/clientes', dados); location.hash = '#/cliente/' + r.id; }
        fecharModal(); toast('Cliente salvo', 'ok'); navegar();
      },
    }],
  });
  mascaraFone($('#fc-tel', m));
}

ROTAS.cliente = async (pg, id) => {
  const c = await GET('/api/clientes/' + id);
  titulo(c.nome);
  const tel = c.telefone;
  const TIPOS = { compra: 'Compra no fiado', pagamento: 'Pagamento', ajuste: 'Ajuste / saldo anterior' };
  pg.innerHTML = `<p style="margin:0 0 12px"><a href="#/clientes">← Voltar para clientes</a></p>
    <div class="grid g3">
      <div class="card">
        <span class="muted">Saldo do fiado</span>
        <div class="saldo-grande ${c.saldo > 0 ? 'neg' : c.saldo < 0 ? 'pos' : ''}">${c.saldo < 0 ? 'crédito ' + R(-c.saldo) : R(c.saldo)}</div>
        <div class="stack" style="margin-top:12px">
          <button class="btn primario" id="cl-receber" ${c.saldo > 0 ? '' : 'disabled'}>Receber pagamento</button>
          ${admin() ? '<button class="btn" id="cl-ajuste">Lançar saldo antigo / ajuste</button>' : ''}
        </div>
      </div>
      <div class="card span2">
        <div class="card-titulo"><h2>${esc(c.nome)}</h2>${c.ativo ? '' : '<span class="pill neutro">inativo</span>'}<span class="spacer"></span><button class="btn pequeno" id="cl-editar">${ic('editar')} Editar</button></div>
        <p style="margin:0 0 8px">${tel ? `📱 <b>${esc(fone(tel))}</b>` : '<span class="muted">Sem telefone cadastrado</span>'}</p>
        ${c.obs ? `<p class="muted" style="margin:0 0 8px">${esc(c.obs)}</p>` : ''}
        <div class="row">
          ${tel ? `<a class="btn whats" target="_blank" rel="noopener" href="${esc(linkWhats(tel, c.saldo > 0 ? msgCobranca(c.nome, c.saldo) : ''))}">${ic('whats')} ${c.saldo > 0 ? 'Cobrar no WhatsApp' : 'Chamar no WhatsApp'}</a>
            ${c.saldo > 0 ? `<a class="btn" target="_blank" rel="noopener" href="${esc(linkWhats(tel, extratoTexto(c)))}">${ic('whats')} Enviar extrato</a>` : ''}
            <a class="btn" href="tel:+55${esc(tel)}">${ic('fone')} Ligar</a>
            <button class="btn" id="cl-copiar">Copiar número</button>` : ''}
          <button class="btn" id="cl-imprimir">${ic('imprimir')} Imprimir extrato</button>
        </div>
      </div>
    </div>
    <div class="card" style="margin-top:16px"><h2>Extrato do fiado</h2><div class="tabela-wrap"><table>
      <thead><tr><th>Data</th><th>O quê</th><th>Detalhes</th><th class="num">Valor</th></tr></thead><tbody>
      ${c.extrato.map((mv) => `<tr class="${mv.estornado ? 'cancelada' : ''}"><td>${dataBR(mv.criado_em)}</td><td>${TIPOS[mv.tipo]}${mv.estornado ? ' (venda cancelada)' : ''}</td>
        <td class="small">${mv.venda_id ? `<a href="#" data-venda="${mv.venda_id}">Venda ${mv.venda_id}</a>: ${esc(mv.itens || '')}` : ''}${mv.forma ? FORMAS[mv.forma] + (mv.maquininha ? ' · ' + esc(mv.maquininha) : '') : ''}${mv.obs ? ' — ' + esc(mv.obs) : ''}</td>
        <td class="num ${mv.tipo === 'pagamento' ? 'pos' : 'neg'}">${mv.tipo === 'pagamento' ? '−' : '+'}${R(Math.abs(mv.valor))}${mv.tipo === 'ajuste' && mv.valor < 0 ? ' (abatido)' : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="vazio">Sem movimentações</td></tr>'}
      </tbody></table></div></div>`;
  $('#cl-editar').addEventListener('click', () => formCliente(c));
  $('#cl-imprimir').addEventListener('click', () => imprimir(extratoHTML(c, TIPOS)));
  if ($('#cl-copiar')) $('#cl-copiar').addEventListener('click', () => { navigator.clipboard.writeText(fone(tel)).then(() => toast('Número copiado', 'ok')); });
  $$('[data-venda]', pg).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); verVenda(+a.dataset.venda); }));
  $('#cl-receber').addEventListener('click', () => receberFiado(c));
  if ($('#cl-ajuste')) $('#cl-ajuste').addEventListener('click', () => ajusteFiado(c));
};

function extratoTexto(c) {
  const compras = c.extrato.filter((m) => !m.estornado).slice(0, 15).reverse();
  return `Olá, ${primeiroNome(c.nome)}! Segue seu extrato na *${S.config.nome_loja}*:\n\n`
    + compras.map((m) => `${dataBR(m.criado_em).slice(0, 10)} — ${m.tipo === 'pagamento' ? 'Pagamento' : m.tipo === 'compra' ? 'Compra' : 'Saldo anterior'}: ${m.tipo === 'pagamento' ? '-' : ''}${R(Math.abs(m.valor))}${m.itens ? ` (${m.itens})` : ''}`).join('\n')
    + `\n\n*Saldo em aberto: ${R(c.saldo)}*${S.config.chave_pix ? `\nChave PIX: ${S.config.chave_pix}` : ''}`;
}
function extratoHTML(c, TIPOS) {
  return `<div class="doc-a4"><h2>${esc(S.config.nome_loja)} — Extrato do fiado</h2>
    <p>Cliente: <b>${esc(c.nome)}</b> ${c.telefone ? '· ' + esc(fone(c.telefone)) : ''} · Emitido em ${dataBR(hojeISO())}</p>
    <table><thead><tr><th>Data</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>
    ${c.extrato.filter((m) => !m.estornado).map((m) => `<tr><td>${dataBR(m.criado_em)}</td><td>${TIPOS[m.tipo]}${m.itens ? ': ' + esc(m.itens) : ''}${m.obs ? ' — ' + esc(m.obs) : ''}</td><td class="num">${m.tipo === 'pagamento' ? '−' : ''}${R(Math.abs(m.valor))}</td></tr>`).join('')}
    </tbody></table><h2 style="margin-top:14px">Saldo em aberto: ${R(c.saldo)}</h2>
    ${S.config.chave_pix ? `<p>Chave PIX: ${esc(S.config.chave_pix)}</p>` : ''}</div>`;
}

function receberFiado(c) {
  let forma = 'dinheiro';
  const maqs = S.maquininhas.filter((q) => q.ativo);
  const m = modal({
    titulo: `Receber de ${c.nome}`,
    corpo: `<div class="aviso">Deve <b>${R(c.saldo)}</b></div>
      <div class="formas" style="grid-template-columns:repeat(4,1fr)">${['dinheiro', 'pix', 'debito', 'credito'].map((k) => `<button type="button" data-forma="${k}">${FORMAS[k]}</button>`).join('')}</div>
      <div id="rf-maq"></div>
      <label class="campo">Valor recebido (R$)<input id="rf-valor" class="input-dinheiro busca-grande" value="${D2(c.saldo)}" inputmode="decimal"></label>
      <label class="campo">Observação (opcional)<input id="rf-obs"></label>`,
    acoes: [{ texto: 'Voltar' }, {
      texto: 'Confirmar recebimento', classe: 'primario', fn: async (mm) => {
        const sel = $('#rf-maq select', mm);
        const r = await POST(`/api/clientes/${c.id}/pagamento`, { valor: centavos($('#rf-valor', mm).value), forma, maquininha_id: sel ? +sel.value : null, obs: $('#rf-obs', mm).value });
        fecharModal();
        toast(r.saldo > 0 ? `Recebido! Ainda deve ${R(r.saldo)}` : 'Recebido! Conta quitada 🎉', 'ok');
        navegar();
      },
    }],
  });
  const desenhar = () => {
    $$('.formas button', m).forEach((b) => b.classList.toggle('sel', b.dataset.forma === forma));
    $('#rf-maq', m).innerHTML = (forma === 'debito' || forma === 'credito') && maqs.length
      ? `<label class="campo">Maquininha<select>${maqs.map((q) => `<option value="${q.id}">${esc(q.nome)}</option>`).join('')}</select></label>` : '';
  };
  $('.formas', m).addEventListener('click', (e) => { const b = e.target.closest('[data-forma]'); if (b) { forma = b.dataset.forma; desenhar(); } });
  desenhar();
}

function ajusteFiado(c) {
  modal({
    titulo: 'Lançar saldo antigo / ajuste',
    corpo: `<p class="muted" style="margin:0">Use para passar as dívidas do caderninho para o sistema, ou corrigir um valor.
        Valor <b>positivo</b> aumenta a dívida; <b>negativo</b> (ex.: -10,00) diminui.</p>
      <label class="campo">Valor (R$)<input id="aj-valor" class="input-dinheiro"></label>
      <label class="campo">Motivo<input id="aj-obs" placeholder="Ex.: saldo do caderno até 10/12"></label>`,
    acoes: [{ texto: 'Voltar' }, {
      texto: 'Lançar', classe: 'primario', fn: async (m) => {
        const txt = $('#aj-valor', m).value.trim();
        const v = centavos(txt.replace('-', '')) * (txt.startsWith('-') ? -1 : 1);
        await POST(`/api/clientes/${c.id}/ajuste`, { valor: v, obs: $('#aj-obs', m).value });
        fecharModal(); toast('Lançado', 'ok'); navegar();
      },
    }],
  });
}

// ============================================================ RELATÓRIOS
ROTAS.relatorios = async (pg) => {
  titulo('Relatórios');
  const hoje = hojeISO();
  const ini = hoje.slice(0, 8) + '01';
  const mesPassadoFim = addDias(ini, -1);
  const PRESETS = {
    hoje: ['Hoje', hoje, hoje], ontem: ['Ontem', addDias(hoje, -1), addDias(hoje, -1)], d7: ['7 dias', addDias(hoje, -6), hoje],
    mes: ['Este mês', ini, hoje], passado: ['Mês passado', mesPassadoFim.slice(0, 8) + '01', mesPassadoFim], d90: ['90 dias', addDias(hoje, -89), hoje],
  };
  const p = S.filtroRel || (S.filtroRel = { de: ini, ate: hoje, preset: 'mes' });
  const d = await GET(`/api/relatorio?de=${p.de}&ate=${p.ate}`);
  const r = d.resumo;
  const qs = `de=${p.de}&ate=${p.ate}`;
  const formas = Object.entries(d.por_forma).map(([k, v]) => ({ nome: FORMAS[k], valor: v })).filter((x) => x.valor).sort((a, b) => b.valor - a.valor);
  // série diária completa (dias sem venda = 0)
  const mapa = Object.fromEntries(d.por_dia.map((x) => [x.dia, x]));
  const dias = [];
  for (let x = p.de; x <= p.ate && dias.length < 400; x = addDias(x, 1)) dias.push(mapa[x] || { dia: x, valor: 0, vendas: 0 });
  pg.innerHTML = `
    <div class="card nao-imprimir"><div class="row">
      ${Object.entries(PRESETS).map(([k, [t]]) => `<button class="btn pequeno ${p.preset === k ? 'primario' : ''}" data-preset="${k}">${t}</button>`).join('')}
      <span class="spacer"></span>
      <label class="campo">De<input type="date" id="r-de" value="${p.de}"></label>
      <label class="campo">Até<input type="date" id="r-ate" value="${p.ate}"></label>
      <button class="btn" id="r-ok" style="align-self:flex-end">Ver</button>
    </div></div>
    <h2 style="margin:16px 0 10px">${esc(S.config.nome_loja)} — ${dataBR(p.de)} a ${dataBR(p.ate)}</h2>
    <div class="grid g4">
      <div class="card kpi"><span class="rotulo">Faturamento</span><span class="valor">${R(r.faturamento)}</span><span class="sub">${r.vendas} vendas · ticket médio ${R(r.ticket_medio)}</span></div>
      <div class="card kpi"><span class="rotulo">Lucro bruto estimado</span><span class="valor">${R(r.lucro_bruto)}</span><span class="sub">Faturamento − custo dos produtos − taxas</span></div>
      <div class="card kpi"><span class="rotulo">Custo dos produtos / taxas</span><span class="valor" style="font-size:1.25rem">${R(r.custo)} / ${R(r.taxas)}</span><span class="sub">Descontos dados: ${R(r.descontos)}</span></div>
      <div class="card kpi"><span class="rotulo">Fiado</span><span class="valor" style="font-size:1.25rem">vendeu ${R(d.por_forma.fiado)}</span><span class="sub">Recebeu de fiado: ${R(d.fiado_recebido)}</span></div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card span2"><h2>Vendas por dia</h2><div id="g-rel"></div></div>
      <div class="card"><h2>Formas de pagamento</h2>${barrasH(formas, { nome: (x) => x.nome, valor: (x) => x.valor })}</div>
      <div class="card"><h2>Por categoria</h2>${barrasH(d.por_categoria, { nome: (x) => x.nome, valor: (x) => x.valor, extra: (x) => `${x.qtd} itens` })}</div>
      <div class="card"><h2>Produtos mais vendidos</h2>${barrasH(d.top_produtos, { nome: (x) => x.nome, valor: (x) => x.valor, extra: (x) => `${x.qtd} unid.` })}</div>
      <div class="card"><h2>Horário das vendas</h2>${barrasH(d.por_hora, { nome: (x) => `${String(x.hora).padStart(2, '0')}h`, valor: (x) => x.vendas, fmt: (n) => `${n} venda${n === 1 ? '' : 's'}`, extra: (x) => R(x.valor) })}</div>
    </div>
    <div class="card nao-imprimir" style="margin-top:16px"><h2>Exportar para Excel (CSV)</h2>
      <p class="muted small" style="margin-top:0">Os arquivos abrem direto no Excel ou no Google Planilhas.</p>
      <div class="row">
        <a class="btn" href="/api/exportar/vendas?${qs}" download>${ic('baixar')} Vendas do período</a>
        <a class="btn" href="/api/exportar/itens?${qs}" download>${ic('baixar')} Itens vendidos</a>
        <a class="btn" href="/api/exportar/fiado" download>${ic('baixar')} Fiado em aberto</a>
        <a class="btn" href="/api/exportar/produtos" download>${ic('baixar')} Produtos e estoque</a>
        <a class="btn" href="/api/exportar/caixas" download>${ic('baixar')} Caixas</a>
        <span class="spacer"></span>
        <button class="btn primario" id="r-print">${ic('imprimir')} Imprimir / salvar PDF</button>
      </div></div>`;
  graficoColunas($('#g-rel'), dias, { rotulo: (x) => diaMes(x.dia), valor: (x) => x.valor, dica: (x) => `<b>${dataBR(x.dia)}</b><br>${R(x.valor)} · ${x.vendas} venda(s)` });
  $$('[data-preset]', pg).forEach((b) => b.addEventListener('click', () => {
    const [, de, ate] = PRESETS[b.dataset.preset];
    S.filtroRel = { de, ate, preset: b.dataset.preset }; navegar();
  }));
  $('#r-ok').addEventListener('click', () => { S.filtroRel = { de: $('#r-de').value, ate: $('#r-ate').value, preset: '' }; navegar(); });
  $('#r-print').addEventListener('click', () => window.print());
};

// ============================================================ CONFIGURAÇÕES
ROTAS.config = async (pg) => {
  titulo('Configurações');
  const abas = admin()
    ? [['loja', 'Loja e WhatsApp'], ['maq', 'Maquininhas'], ['cat', 'Categorias'], ['usu', 'Usuários'], ['bkp', 'Backup'], ['log', 'Registro de ações'], ['senha', 'Minha senha']]
    : [['senha', 'Minha senha']];
  S.abaCfg = abas.find((a) => a[0] === S.abaCfg) ? S.abaCfg : abas[0][0];
  pg.innerHTML = `<div class="abas">${abas.map(([k, t]) => `<button data-aba="${k}" class="${k === S.abaCfg ? 'ativa' : ''}">${t}</button>`).join('')}</div><div id="cfg"></div>`;
  $$('[data-aba]', pg).forEach((b) => b.addEventListener('click', () => { S.abaCfg = b.dataset.aba; navegar(); }));
  await CFG[S.abaCfg]($('#cfg'));
};

const CFG = {
  async loja(el) {
    const c = S.config = await GET('/api/config');
    el.innerHTML = `<div class="card" style="max-width:760px"><div class="form-grid">
      <label class="campo">Nome da loja<input name="nome_loja" value="${esc(c.nome_loja)}"></label>
      <label class="campo">Telefone da loja<input name="telefone_loja" value="${esc(c.telefone_loja)}"></label>
      <label class="campo full">Endereço (sai no comprovante)<input name="endereco_loja" value="${esc(c.endereco_loja)}"></label>
      <label class="campo full">Chave PIX (vai na mensagem de cobrança)<input name="chave_pix" value="${esc(c.chave_pix)}"></label>
      <label class="campo full">Mensagem de cobrança no WhatsApp
        <textarea name="msg_cobranca" rows="4">${esc(c.msg_cobranca)}</textarea>
        <span class="ajuda">Use {nome}, {loja}, {valor} e {pix} — o sistema troca pelos dados do cliente.</span></label>
      <label class="campo full">Rodapé do comprovante<input name="rodape_cupom" value="${esc(c.rodape_cupom)}"></label>
      <label class="campo full">Pasta extra para backup (opcional)<input name="pasta_backup_extra" value="${esc(c.pasta_backup_extra)}" placeholder="Ex.: E:\\ (pen drive) ou C:\\Users\\Loja\\Google Drive\\CaixaEzz">
        <span class="ajuda">Se preencher, cada backup também é copiado para lá. Uma pasta do Google Drive/OneDrive manda o backup para a nuvem.</span></label>
    </div><div class="row end" style="margin-top:14px"><button class="btn primario" id="cfg-salvar">Salvar</button></div></div>`;
    $('#cfg-salvar').addEventListener('click', () => tentar(async () => {
      const dados = Object.fromEntries($$('[name]', el).map((i) => [i.name, i.value]));
      S.config = await PUT('/api/config', dados);
      S.loja = S.config.nome_loja;
      toast('Configurações salvas', 'ok');
    }));
  },

  async maq(el) {
    const lista = S.maquininhas = await GET('/api/maquininhas');
    el.innerHTML = `<div class="card" style="max-width:900px"><div class="card-titulo"><h2>Maquininhas de cartão</h2><span class="spacer"></span><button class="btn primario" id="mq-nova">${ic('mais')} Nova maquininha</button></div>
      <p class="muted small" style="margin-top:0">As taxas servem para o relatório mostrar quanto realmente sobra de cada venda no cartão.</p>
      <table><thead><tr><th>Nome</th><th class="num">Débito</th><th class="num">Crédito à vista</th><th class="num">Crédito parcelado</th><th></th></tr></thead><tbody>
      ${lista.map((q, i) => `<tr class="clicavel" data-i="${i}"><td><b>${esc(q.nome)}</b> ${q.ativo ? '' : '<span class="pill neutro">desativada</span>'}</td><td class="num">${q.taxa_debito}%</td><td class="num">${q.taxa_credito}%</td><td class="num">${q.taxa_credito_parcelado}%</td><td class="right">${ic('editar')}</td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Nenhuma maquininha cadastrada</td></tr>'}
      </tbody></table></div>`;
    const form = (q) => {
      modal({
        titulo: q ? 'Editar maquininha' : 'Nova maquininha',
        corpo: `<label class="campo">Nome<input id="mq-nome" value="${esc(q ? q.nome : '')}" placeholder="Ex.: Moderninha, Stone, Mercado Pago"></label>
          <div class="form-grid"><label class="campo">Taxa débito (%)<input id="mq-deb" value="${q ? q.taxa_debito : ''}" inputmode="decimal"></label>
          <label class="campo">Taxa crédito à vista (%)<input id="mq-cre" value="${q ? q.taxa_credito : ''}" inputmode="decimal"></label>
          <label class="campo">Taxa crédito parcelado (%)<input id="mq-par" value="${q ? q.taxa_credito_parcelado : ''}" inputmode="decimal"></label></div>
          ${q ? `<label class="checkbox"><input type="checkbox" id="mq-ativo" ${q.ativo ? 'checked' : ''}> Ativa</label>` : ''}`,
        acoes: [{ texto: 'Cancelar' }, {
          texto: 'Salvar', classe: 'primario', fn: async (m) => {
            const pct = (s) => parseFloat(String($(s, m).value).replace(',', '.')) || 0;
            const dados = { nome: $('#mq-nome', m).value, taxa_debito: pct('#mq-deb'), taxa_credito: pct('#mq-cre'), taxa_credito_parcelado: pct('#mq-par'), ativo: $('#mq-ativo', m) ? $('#mq-ativo', m).checked : true };
            await (q ? PUT('/api/maquininhas/' + q.id, dados) : POST('/api/maquininhas', dados));
            fecharModal(); toast('Salvo', 'ok'); navegar();
          },
        }],
      });
    };
    $('#mq-nova').addEventListener('click', () => form(null));
    $$('tr[data-i]', el).forEach((tr) => tr.addEventListener('click', () => form(lista[+tr.dataset.i])));
  },

  async cat(el) {
    const lista = S.categorias = await GET('/api/categorias');
    el.innerHTML = `<div class="card" style="max-width:640px"><div class="card-titulo"><h2>Categorias</h2></div>
      <div class="row" style="margin-bottom:12px"><input id="ct-nome" placeholder="Nova categoria (ex.: Calçados, Infantil)" style="flex:1"><button class="btn primario" id="ct-add">Adicionar</button></div>
      <table><tbody>${lista.map((c, i) => `<tr><td>${esc(c.nome)} ${c.ativo ? '' : '<span class="pill neutro">desativada</span>'}</td><td class="muted small">${c.produtos} produto(s)</td>
        <td class="right"><button class="btn pequeno" data-ren="${i}">Renomear</button> <button class="btn pequeno" data-tog="${i}">${c.ativo ? 'Desativar' : 'Ativar'}</button></td></tr>`).join('')}</tbody></table></div>`;
    $('#ct-add').addEventListener('click', () => tentar(async () => { await POST('/api/categorias', { nome: $('#ct-nome').value }); toast('Categoria criada', 'ok'); navegar(); }));
    el.addEventListener('click', (e) => {
      const ren = e.target.closest('[data-ren]'), tog = e.target.closest('[data-tog]');
      if (ren) {
        const c = lista[+ren.dataset.ren];
        const nome = prompt('Novo nome da categoria:', c.nome);
        if (nome) tentar(async () => { await PUT('/api/categorias/' + c.id, { nome, ativo: c.ativo }); navegar(); });
      }
      if (tog) {
        const c = lista[+tog.dataset.tog];
        tentar(async () => { await PUT('/api/categorias/' + c.id, { nome: c.nome, ativo: !c.ativo }); navegar(); });
      }
    });
  },

  async usu(el) {
    const lista = await GET('/api/usuarios');
    el.innerHTML = `<div class="card" style="max-width:760px"><div class="card-titulo"><h2>Usuários</h2><span class="spacer"></span><button class="btn primario" id="us-novo">${ic('mais')} Novo usuário</button></div>
      <p class="muted small" style="margin-top:0"><b>Administrador</b> pode tudo. <b>Operador</b> pode vender, abrir/fechar caixa e receber fiado, mas não mexe em produtos, preços, cancelamentos e configurações.</p>
      <table><thead><tr><th>Nome</th><th>Usuário</th><th>Tipo</th><th></th></tr></thead><tbody>
      ${lista.map((u, i) => `<tr class="clicavel" data-i="${i}"><td>${esc(u.nome)}</td><td>${esc(u.login)}</td><td>${u.papel === 'admin' ? 'Administrador' : 'Operador'} ${u.ativo ? '' : '<span class="pill neutro">bloqueado</span>'}</td><td class="right">${ic('editar')}</td></tr>`).join('')}
      </tbody></table></div>`;
    const form = (u) => modal({
      titulo: u ? `Editar ${u.nome}` : 'Novo usuário',
      corpo: `<label class="campo">Nome<input id="us-nome" value="${esc(u ? u.nome : '')}"></label>
        ${u ? '' : '<label class="campo">Usuário (para entrar)<input id="us-login"></label>'}
        <label class="campo">Tipo<select id="us-papel"><option value="operador">Operador</option><option value="admin" ${u && u.papel === 'admin' ? 'selected' : ''}>Administrador</option></select></label>
        <label class="campo">${u ? 'Nova senha (deixe vazio para manter)' : 'Senha'}<input id="us-senha" type="password"></label>
        ${u ? `<label class="checkbox"><input type="checkbox" id="us-ativo" ${u.ativo ? 'checked' : ''}> Pode entrar no sistema</label>` : ''}`,
      acoes: [{ texto: 'Cancelar' }, {
        texto: 'Salvar', classe: 'primario', fn: async (m) => {
          const dados = { nome: $('#us-nome', m).value, papel: $('#us-papel', m).value, senha: $('#us-senha', m).value };
          if (u) await PUT('/api/usuarios/' + u.id, { ...dados, ativo: $('#us-ativo', m).checked });
          else await POST('/api/usuarios', { ...dados, login: $('#us-login', m).value });
          fecharModal(); toast('Usuário salvo', 'ok'); navegar();
        },
      }],
    });
    $('#us-novo').addEventListener('click', () => form(null));
    $$('tr[data-i]', el).forEach((tr) => tr.addEventListener('click', () => form(lista[+tr.dataset.i])));
  },

  async bkp(el) {
    const b = await GET('/api/backups');
    el.innerHTML = `<div class="card" style="max-width:760px"><div class="card-titulo"><h2>Backup (cópia de segurança)</h2><span class="spacer"></span><button class="btn primario" id="bk-agora">Fazer backup agora</button></div>
      <div class="aviso ok" style="margin-bottom:12px">O sistema faz backup <b>sozinho</b>: uma vez por dia ao abrir e toda vez que o caixa é fechado. Guarda os últimos 60.</div>
      <p class="small">Pasta dos backups: <code>${esc(b.pasta)}</code></p>
      <p class="small muted">Dica: de vez em quando copie essa pasta para um pen drive, ou configure a "Pasta extra para backup" na aba Loja.</p>
      <table><thead><tr><th>Arquivo</th><th>Data</th><th class="num">Tamanho</th></tr></thead><tbody>
      ${b.arquivos.map((a) => `<tr><td class="small">${esc(a.arquivo)}</td><td>${dataBR(a.data)}</td><td class="num">${a.tamanho_kb} KB</td></tr>`).join('') || '<tr><td colspan="3" class="vazio">Nenhum backup ainda</td></tr>'}
      </tbody></table></div>`;
    $('#bk-agora').addEventListener('click', () => tentar(async () => {
      const r = await POST('/api/backups');
      toast(r.extra_ok === false ? 'Backup feito, mas a pasta extra não foi encontrada' : 'Backup feito!', r.extra_ok === false ? 'erro' : 'ok');
      navegar();
    }));
  },

  async log(el) {
    const lista = await GET('/api/log');
    el.innerHTML = `<div class="card"><h2>Registro de ações (últimas 300)</h2><div class="tabela-wrap"><table><thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Detalhe</th></tr></thead><tbody>
      ${lista.map((l) => `<tr><td class="small">${dataBR(l.criado_em)}</td><td>${esc(l.usuario || '')}</td><td>${esc(l.acao)}</td><td class="small muted">${esc(l.detalhe)}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  },

  async senha(el) {
    el.innerHTML = `<div class="card stack" style="max-width:420px"><h2>Trocar minha senha</h2>
      <label class="campo">Senha atual<input type="password" id="ms-atual"></label>
      <label class="campo">Nova senha<input type="password" id="ms-nova"></label>
      <label class="campo">Repita a nova senha<input type="password" id="ms-nova2"></label>
      <button class="btn primario" id="ms-ok">Trocar senha</button></div>`;
    $('#ms-ok').addEventListener('click', () => tentar(async () => {
      if ($('#ms-nova').value !== $('#ms-nova2').value) throw new Error('As senhas novas não são iguais');
      await POST('/api/minha-senha', { atual: $('#ms-atual').value, nova: $('#ms-nova').value });
      toast('Senha trocada', 'ok');
      $$('input', el).forEach((i) => { i.value = ''; });
    }));
  },
};

iniciar();
