// Painel de revisão do Blog CASA FORT.
// Roda só no navegador. Duas formas de entrar:
//  - Nome e senha: o painel fala com o servidor de login (login-worker/, um Cloudflare Worker),
//    que guarda a chave do GitHub e repassa só as ações do painel. Ninguém precisa de conta no GitHub.
//  - Chave de acesso do GitHub (fine-grained token) colada à mão: fala direto com a API do GitHub.
// Sessão e chave ficam no localStorage. O blog continua 100% estático.
//  - Posts aguardando revisão = pull requests abertos que trazem arquivos posts/*.html.
//  - Salvar = commit na branch do PR (ou na main, para posts já publicados).
//  - Aprovar e publicar = merge do PR; o GitHub Actions publica o blog em 1 a 2 minutos.
//  - Pedir ajuste = comentário no PR. Descartar = fecha o PR (dá para reabrir no GitHub).
import { setBase, parsePost, serializePost, withDefaults, postPage, order, todayBR, fmtDate, esc, CATS, KINDS, REQUIRED, LEFT, promptImagem, imagensPadrao, IMG_CAPA_W, IMG_CORPO_W } from '../assets/template.mjs';

const OWNER = 'casafortsp', REPO = 'casafort-blog', MAIN = 'main';
const R = `/repos/${OWNER}/${REPO}`;
const BASE = location.pathname.replace(/\/painel(\/.*)?$/, '');
setBase(BASE);
const IMG_RE = new RegExp('(["\'(])' + BASE.replace(/[.*+?^$|()[\]{}\\/]/g, '\\$&') + '/img/([^"\')\\s]+)', 'g');
const TOKEN_KEY = 'cf-painel-token';
const SESSION_KEY = 'cf-painel-sessao'; // { sessao, nome, exp } quando a entrada foi por senha
// Endereço do servidor de login (login-worker/), na conta Cloudflare do blog (fortleste.oficial).
// Se um dia ele passar para uma rota do domínio, use: location.origin + BASE + '/painel/auth'
const AUTH_URL = 'https://casafort-painel-login.fortleste-oficial.workers.dev';
const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({
  name: 'Painel do blog CASA FORT', description: 'Revisar, editar e publicar posts do blog pelo painel /painel/',
  target_name: OWNER, expires_in: '365', contents: 'write', pull_requests: 'write'
});

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let token = localStorage.getItem(TOKEN_KEY) || '';
let sess = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
const S = { posts: [], pending: [], others: [], pautaPR: null, images: [], allImages: [], cur: null };

// ---------- GitHub ----------
async function gh(path, { method = 'GET', body } = {}) {
  const r = await fetch((sess ? AUTH_URL + '/api' : 'https://api.github.com') + path, {
    method, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + (sess ? sess.sessao : token), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401) logout(sess ? 'Sua sessão expirou. Entre de novo com seu nome e senha.' : 'Sua chave de acesso expirou ou foi apagada. Crie outra e entre de novo.');
    const e = new Error(j?.message || r.statusText); e.status = r.status; throw e;
  }
  return j;
}
const b64ToText = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
const bytesToB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const textToB64 = t => bytesToB64(new TextEncoder().encode(t));
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const getFile = (path, ref) => gh(`${R}/contents/${enc(path)}?ref=${encodeURIComponent(ref)}`);
const putFile = (path, b64, message, branch, sha) => gh(`${R}/contents/${enc(path)}`, { method: 'PUT', body: { message, content: b64, branch, ...(sha ? { sha } : {}) } });

// ---------- avisos ----------
const loading = (msg) => { $('#loading-msg').textContent = msg || 'Carregando...'; $('#loading').hidden = !msg; };
let toastT;
function toast(msg, err = false) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, err ? 9000 : 5000); }
function modal({ title, html = '', ok = 'OK', text = null, placeholder = '', danger = false }) {
  const d = $('#modal');
  $('#m-title').textContent = title; $('#m-body').innerHTML = html;
  const ta = $('#m-text'); ta.hidden = text === null; ta.value = text || ''; ta.placeholder = placeholder;
  const okB = $('#m-ok'); okB.textContent = ok; okB.className = 'button ' + (danger ? 'danger-text' : 'primary');
  d.showModal(); if (text !== null) ta.focus();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? (text !== null ? ta.value.trim() : true) : null), { once: true }));
}
const fail = e => { loading(); console.error(e); toast('Não deu certo: ' + (e.message || e), true); };
const show = v => { for (const id of ['v-login', 'v-list', 'v-edit', 'v-pauta']) $('#' + id).hidden = id !== v; scrollTo(0, 0); };

// ---------- entrada ----------
function logout(msg) {
  token = ''; sess = null; localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(SESSION_KEY);
  $('#top-user').hidden = true; show('v-login');
  const e = $('#login-error'); e.hidden = !msg; e.textContent = msg || '';
}
async function login(t) {
  token = sess ? '' : t.trim();
  loading(sess ? 'Entrando...' : 'Conferindo a chave...');
  try {
    const repo = await gh(R);
    if (!repo.permissions?.push) throw new Error(sess ? 'A chave do GitHub guardada no servidor de login não tem permissão para alterar o blog. Avise o administrador do blog.' : 'Essa chave não tem permissão para alterar o blog. Crie a chave de novo marcando o repositório casafort-blog.');
    if (!sess) localStorage.setItem(TOKEN_KEY, token);
    const me = await gh('/user').catch(() => null);
    $('#user-name').textContent = me ? 'Olá, ' + (me.name || me.login).split(' ')[0] : '';
    $('#top-user').hidden = false;
    await loadAll();
  } catch (e) {
    loading();
    if (!sess && (e.status === 404 || e.status === 403)) e.message = 'Essa chave não dá acesso ao repositório casafort-blog. Na criação, escolha "Only select repositories" e marque casafort-blog.';
    logout(e.message);
  }
}

// ---------- entrar com nome e senha ----------
async function passwordLogin(nome, senha) {
  loading('Entrando...');
  try {
    const r = await fetch(`${AUTH_URL}/login`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, senha }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.sessao) throw new Error(j.message || 'O servidor de login não respondeu.');
    sess = j; localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); localStorage.removeItem(TOKEN_KEY);
    await login('');
  } catch (e) { loading(); logout(e.message); }
}
// mostra o login por senha só se o servidor de login estiver no ar
async function setupPasswordLogin() {
  try {
    const r = await fetch(`${AUTH_URL}/config`, { cache: 'no-store' });
    if (!(r.ok && (await r.json())?.senha)) return;
    $('#pw-box').hidden = false;
    $('#token-box').open = false;
    $('#token-box').classList.add('alt');
  } catch { /* sem servidor de login: fica só a chave de acesso */ }
}

// ---------- dados ----------
async function readPostFile(path, ref) {
  const f = await getFile(path, ref);
  const raw = b64ToText(f.content);
  const id = path.replace(/^posts\//, '').replace(/\.html$/, '');
  let fm = {}, body = '', error = null;
  try { ({ fm, body } = parsePost(raw, path)); } catch (e) { error = e.message; }
  return { id, path, sha: f.sha, raw, fm, body, error };
}
async function loadAll() {
  loading('Buscando os posts...');
  const [dir, imgs, pulls] = await Promise.all([
    gh(`${R}/contents/posts?ref=${MAIN}`),
    gh(`${R}/contents/static/img?ref=${MAIN}`),
    gh(`${R}/pulls?state=open&per_page=100`)
  ]);
  S.allImages = imgs.map(f => f.name);
  S.images = imgs.filter(f => /\.(webp|jpe?g|png)$/i.test(f.name) && !/^(icon-|logo-|whatsapp)/.test(f.name)).map(f => f.name);
  S.posts = await Promise.all(dir.filter(f => f.name.endsWith('.html')).map(f => readPostFile(f.path, MAIN)));
  S.posts.forEach(p => { p.mode = 'main'; p.branch = MAIN; });
  S.pending = []; S.others = []; S.pautaPR = null;
  await Promise.all(pulls.map(async pr => {
    const files = await gh(`${R}/pulls/${pr.number}/files?per_page=100`);
    const posts = files.filter(f => /^posts\/[^/]+\.html$/.test(f.filename) && f.status !== 'removed');
    if (!posts.length) { if (files.some(f => f.filename === 'PAUTA.md' && f.status !== 'removed')) S.pautaPR = pr; else S.others.push(pr); return; }
    const newImgs = files.filter(f => /^static\/img\//.test(f.filename) && f.status !== 'removed').map(f => f.filename.slice(11));
    for (const f of posts) {
      const p = await readPostFile(f.filename, pr.head.ref);
      Object.assign(p, { mode: 'pr', pr, branch: pr.head.ref, isNew: f.status === 'added', branchImgs: newImgs });
      S.pending.push(p);
    }
  }));
  S.pending.sort((a, b) => a.pr.number - b.pr.number);
  loading(); renderList(); show('v-list');
}

// ---------- checagem (regras do blog) ----------
const plain = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
function checks(p) {
  const fm = p.fm, out = [];
  const add = (lvl, txt, sub) => out.push({ lvl, txt, sub });
  if (p.error) { add('err', 'Arquivo com erro', p.error); return out; }
  const miss = REQUIRED.filter(k => !String(fm[k] ?? '').trim());
  const names = { title: 'título', seo: 'título do Google', desc: 'descrição do Google', ex: 'resumo do card', date: 'data', cat: 'núcleo', kind: 'tipo' };
  if (miss.length) add('err', 'Falta preencher: ' + miss.map(k => names[k]).join(', '));
  const seo = String(fm.seo || ''), desc = String(fm.desc || '');
  if (seo) add(seo.length <= 60 ? 'ok' : 'warn', `Título do Google com ${seo.length} de 60 letras`, seo.length > 60 ? 'O Google corta o que passar de 60.' : '');
  if (desc) add(desc.length <= 160 && desc.length >= 70 ? 'ok' : 'warn', `Descrição do Google com ${desc.length} de 160 letras`, desc.length > 160 ? 'O Google corta o que passar de 160.' : desc.length < 70 ? 'Está curta: aproveite para explicar melhor o post.' : '');
  const all = [fm.title, fm.seo, fm.desc, fm.ex, plain(p.body), ...(fm.faq || []).flat()].join(' ');
  add(/casa\s*fort/i.test(all) ? 'ok' : 'warn', 'Cita “Casa Fort”', /casa\s*fort/i.test(all) ? '' : 'Todo post deve citar a Casa Fort para ajudar nas buscas pela marca.');
  add(/cooperativa habitacional/i.test(all) ? 'ok' : 'warn', 'Cita “cooperativa habitacional”', /cooperativa habitacional/i.test(all) ? '' : 'Inclua a expressão “Casa Fort cooperativa habitacional” no texto.');
  const buy = all.match(/\bcompr(ar|a|as|ou|e|em|ando|ado|ada|adores?)\b/gi);
  add(buy ? 'warn' : 'ok', buy ? `Aparece “${buy[0]}” ${buy.length > 1 ? `(${buy.length} vezes)` : ''}` : 'Usa “adquirir”, não “comprar”', buy ? 'Troque por “adquirir” ou “aquisição” (compras da própria cooperativa, como terreno, podem ficar).' : '');
  const figs = (String(p.body).match(/<figure[\s>]/g) || []).length;
  const noAlt = (String(p.body).match(/<img(?![^>]*\balt="[^"]+")[^>]*>/g) || []).length;
  add(figs ? (noAlt ? 'warn' : 'ok') : 'warn', figs ? `${figs} imagem(ns) no corpo do post` : 'Sem imagens no corpo do post',
    !figs ? 'Todo post precisa de pelo menos 1 imagem no texto (foto do empreendimento, infográfico ou mapa). Veja o README.' : noAlt ? 'Há imagem sem texto alternativo (alt).' : '');
  if (!(fm.src || []).length) add('warn', 'Sem fontes', 'Posts de notícia precisam citar de onde veio a informação.');
  else add('ok', `${fm.src.length} fonte(s) citada(s)`);
  if (fm.cat !== LEFT && !fm.img) add('warn', 'Sem foto de capa');
  const iaFalta = (fm.imagens || []).filter(it => !it.arquivo).length;
  if (iaFalta) add('info', `${iaFalta} imagem(ns) do ChatGPT por fazer`, 'Veja o quadro “Imagens com o ChatGPT”, mais abaixo nesta coluna.');
  if (fm.draft) add('info', 'Marcado como rascunho', 'Não aparece no blog enquanto estiver marcado.');
  else if (fm.date > todayBR()) add('info', `Agendado para ${fmtDate(fm.date)}`, 'Entra no ar nesse dia, às 6h, depois de aprovado.');
  return out;
}
const level = cs => cs.some(c => c.lvl === 'err') ? 'err' : cs.some(c => c.lvl === 'warn') ? 'warn' : 'ok';

// ---------- lista ----------
const imgUrl = (name, p) => !name ? '' : p?.localImgs?.[name] ? p.localImgs[name]
  : (p && p.branch !== MAIN && !S.allImages.includes(name)) ? `https://raw.githubusercontent.com/${OWNER}/${REPO}/${enc(p.branch)}/static/img/${encPath(name)}`
  : `${BASE}/img/${encPath(name)}`;
function encPath(name) { return name.split('/').map(encodeURIComponent).join('/'); }
function alertsLabel(cs) {
  const n = cs.filter(c => c.lvl === 'warn' || c.lvl === 'err').length;
  return `<span class="alerts ${level(cs)}">${n ? `${n} ponto(s) para conferir` : '✓ Tudo certo'}</span>`;
}
function renderList() {
  const today = todayBR();
  $('#list-title').textContent = S.pending.length ? (S.pending.length === 1 ? '1 post aguardando você' : `${S.pending.length} posts aguardando você`) : 'Nenhum post aguardando';
  $('#pending').innerHTML = S.pending.length ? S.pending.map((p, i) => {
    const cs = checks(p);
    return `<article class="card"><div class="card-img" style="background-image:url('${esc(imgUrl(p.fm.img, p))}')"><span class="pill">${esc(p.fm.kind || '')} · ${esc(p.fm.cat || '')}</span></div>
      <div class="card-body"><h3>${esc(p.fm.title || p.id)}</h3><p>${esc(p.fm.ex || '')}</p>
      <div class="card-meta"><span>${p.fm.date ? (p.fm.date > today ? 'Agendado para ' : 'Data: ') + fmtDate(p.fm.date) : ''}</span><span>· ${p.isNew ? 'Post novo' : 'Alteração'}</span></div>
      <div class="card-foot">${alertsLabel(cs)}<button class="button primary small" data-open="pending:${i}">Revisar →</button></div></div></article>`;
  }).join('') : `<div class="empty"><strong>Tudo em dia!</strong>Quando um post novo for escrito, ele aparece aqui para você revisar.</div>`;
  $('#others').innerHTML = (S.pautaPR ? `<div class="others"><b>Pauta de posts aguardando aprovação:</b> ${esc(S.pautaPR.title)} <button class="button primary small" data-pauta>Abrir pauta</button></div>` : '')
    + (S.others.length ? `<div class="others"><b>Outras propostas abertas</b> (abrem no GitHub):<ul>${S.others.map(pr => `<li><a href="${esc(pr.html_url)}" target="_blank" rel="noopener">${esc(pr.title)}</a></li>`).join('')}</ul></div>` : '');
  const pub = S.posts.filter(p => !p.error).map(p => ({ ...withDefaults(p.id, p.fm, ''), _p: p })).sort((a, b) => b.date.localeCompare(a.date));
  const row = p => `<div class="row"><span class="date">${fmtDate(p.date)}</span><div><div class="t">${esc(p.title)}</div><div class="c">${esc(p.kind)} · ${esc(p.cat)}${p.draft ? ' · rascunho' : ''}</div></div>${alertsLabel(checks(p._p))}<div class="acts"><button class="button ghost small" data-open="post:${esc(p.id)}">Editar</button><button class="button small danger-text" data-del="${esc(p.id)}">Excluir</button></div></div>`;
  const sched = pub.filter(p => p.date > today || p.draft), live = pub.filter(p => !(p.date > today || p.draft));
  $('#scheduled').innerHTML = sched.length ? sched.map(row).join('') : '<div class="row"><span></span><div class="c">Nenhum post agendado ou em rascunho.</div></div>';
  $('#published').innerHTML = live.map(row).join('');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open]'); if (!b) return;
  const [k, v] = b.dataset.open.split(':');
  openEditor(k === 'pending' ? S.pending[+v] : S.posts.find(p => p.id === v));
});

// ---------- editor ----------
const frame = $('#frame');
let firstRender = false, renderT, bodyDirty = false, fieldsDirty = false, codeMode = false;
const dirty = () => bodyDirty || fieldsDirty;

function openEditor(p) {
  if (!p) return;
  if (p.error) return toast(p.error, true);
  S.cur = p;
  p.work = structuredClone(p.fm); p.workBody = p.body; p.localImgs ||= {};
  bodyDirty = fieldsDirty = false; setCode(false);
  const pr = p.mode === 'pr';
  $('#ed-status').textContent = pr ? 'Aguardando revisão' : (p.fm.date > todayBR() || p.fm.draft) ? 'Agendado' : 'Publicado';
  $('#ed-status').className = 'pill' + (pr ? '' : ' green');
  $('#ed-name').textContent = p.fm.title || p.id;
  $('#btn-ask').hidden = !pr;
  $('#btn-reject').textContent = pr ? 'Descartar' : 'Excluir';
  $('#btn-publish').textContent = pr ? 'Aprovar e publicar' : 'Salvar e publicar';
  $('#btn-save').hidden = !pr;
  $('#saved-msg').textContent = '';
  firstRender = true; fillFields(); renderSide(); renderPreview(); show('v-edit'); $('#ed-side').scrollTop = 0;
}
function fillFields() {
  const w = S.cur.work;
  $$('[data-f]').forEach(el => {
    const k = el.dataset.f;
    if (el.type === 'checkbox') el.checked = !!w[k];
    else el.value = w[k] ?? (k === 'pos' ? 'center' : k === 'min' ? 5 : '');
  });
  renderPairs('faq'); renderPairs('src'); renderGallery(); renderIA();
}
$('select[data-f=cat]').innerHTML = CATS.map(c => `<option>${esc(c)}</option>`).join('');
$('select[data-f=kind]').innerHTML = KINDS.map(c => `<option>${esc(c)}</option>`).join('');
$$('[data-f]').forEach(el => el.addEventListener('input', () => {
  const w = S.cur.work, k = el.dataset.f;
  if (el.type === 'checkbox') { if (el.checked) w[k] = true; else delete w[k]; }
  else if (k === 'min') w[k] = Math.max(1, parseInt(el.value, 10) || 1);
  else if (k === 'kw' && !el.value.trim()) delete w[k];
  else w[k] = el.value;
  touched();
}));
function touched() { fieldsDirty = true; $('#saved-msg').textContent = 'Alterações não salvas'; renderSide(); clearTimeout(renderT); renderT = setTimeout(renderPreview, 350); }

function renderSide() {
  const p = S.cur, w = p.work;
  $('#checks').innerHTML = checks({ ...p, fm: w, body: currentBody() }).map(c => `<li class="${c.lvl}"><span>${esc(c.txt)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></li>`).join('');
  $$('[data-count]').forEach(el => { const n = String(w[el.dataset.count] || '').length, max = +el.dataset.max; el.textContent = `${n}/${max}`; el.classList.toggle('over', n > max); });
  $('#serp-url').textContent = `blog.casafortsp.com.br › ${p.id}`;
  $('#serp-title').textContent = w.seo || w.title || '';
  $('#serp-desc').textContent = (w.desc || '').length > 160 ? w.desc.slice(0, 157) + '...' : (w.desc || '');
  const today = todayBR();
  $('#date-hint').textContent = w.draft ? 'Rascunho: não vai aparecer no blog.' : !w.date ? '' : w.date > today
    ? `Agendado: entra no ar em ${fmtDate(w.date)}, às 6h.` : (p.mode === 'pr' ? 'Entra no ar logo depois que você aprovar.' : 'Já está no ar.');
  $('#cover-img').src = imgUrl(w.img, p) || `${BASE}/img/hero-peruibe.webp`;
  $('#cover-name').textContent = w.img ? w.img : (w.cat === LEFT ? 'Sem foto (cards da Zona Leste usam só texto). No topo do post entra a foto padrão.' : 'Sem foto: entra a foto padrão.');
}

// perguntas frequentes e fontes
function renderPairs(k) {
  const list = S.cur.work[k] ||= [];
  const [a, b] = k === 'faq' ? ['Pergunta', 'Resposta'] : ['Nome da fonte (dd/mm/aaaa)', 'https://...'];
  $('#' + k).innerHTML = list.map((it, i) => `<div class="pair"><button type="button" class="rm" data-rm="${k}:${i}" title="Remover">×</button>
    <input data-pair="${k}:${i}:0" placeholder="${a}" value="${esc(it[0])}">
    ${k === 'faq' ? `<textarea data-pair="${k}:${i}:1" rows="2" placeholder="${b}">${esc(it[1])}</textarea>` : `<input data-pair="${k}:${i}:1" type="url" placeholder="${b}" value="${esc(it[1])}">`}</div>`).join('') || `<p class="hint">Nenhuma.</p>`;
}
for (const k of ['faq', 'src']) {
  $('#' + k).addEventListener('input', e => { const t = e.target.dataset.pair; if (!t) return; const [, i, j] = t.split(':'); S.cur.work[k][+i][+j] = e.target.value; touched(); });
  $('#' + k).addEventListener('click', e => { const t = e.target.dataset.rm; if (!t) return; S.cur.work[k].splice(+t.split(':')[1], 1); renderPairs(k); touched(); });
  $('#add-' + k).addEventListener('click', () => { S.cur.work[k].push(['', '']); renderPairs(k); touched(); $(`#${k} .pair:last-child input`).focus(); });
}

// foto de capa
function renderGallery() {
  const p = S.cur, names = [...new Set([...(p.branchImgs || []), ...Object.keys(p.localImgs), ...S.images])];
  $('#gallery').innerHTML = `<button type="button" data-img="" aria-pressed="${!p.work.img}"><span class="none">Sem foto</span></button>` +
    names.map(n => `<button type="button" data-img="${esc(n)}" aria-pressed="${p.work.img === n}" title="${esc(n)}"><img src="${esc(imgUrl(n, p))}" alt="" loading="lazy"></button>`).join('');
}
$('#gallery').addEventListener('click', e => {
  const b = e.target.closest('[data-img]'); if (!b) return;
  if (b.dataset.img) S.cur.work.img = b.dataset.img; else delete S.cur.work.img;
  renderGallery(); touched();
});
$('#upload').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const p = S.cur;
  try {
    const base = (file.name.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'foto').slice(0, 50);
    const { name } = await uploadImage(file, IMG_CAPA_W, base);
    p.work.img = name; loading(); renderGallery(); touched();
    toast('Foto enviada e escolhida como capa. Lembre de salvar o post.');
  } catch (err) { fail(err); }
});

// converte para WebP (largura máxima maxW), escolhe um nome livre e grava em static/img/ na branch do post
const imgTaken = (p, name) => S.allImages.includes(name) || (p.branchImgs || []).includes(name) || p.localImgs[name];
async function uploadImage(file, maxW, base) {
  const p = S.cur;
  loading('Preparando a imagem...');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL('image/webp', 0.82);
  let name = `${base}.webp`, n = 2;
  while (imgTaken(p, name)) name = `${base}-${n++}.webp`;
  loading('Enviando a imagem...');
  await putFile(`static/img/${name}`, dataUrl.split(',')[1], `Painel: nova imagem ${name}`, p.branch);
  p.localImgs[name] = dataUrl;
  if (p.branch === MAIN) { S.images.unshift(name); S.allImages.push(name); } else (p.branchImgs ||= []).unshift(name);
  return { name, width: c.width, height: c.height };
}

// ---------- imagens com o ChatGPT ----------
// A lista fica em "imagens" no front matter. Posts sem lista ganham uma sugestão de capa,
// que só é gravada no post se alguém mexer nela.
const iaItems = () => S.cur.work.imagens || (S.cur.iaDefault ||= imagensPadrao(S.cur.work));
const iaKeep = () => { if (!S.cur.work.imagens) S.cur.work.imagens = iaItems(); return S.cur.work.imagens; };
const CHATGPT = 'https://chatgpt.com/?q=';
const h2List = () => { const d = document.createElement('div'); d.innerHTML = currentBody(); return [...d.querySelectorAll(':scope > h2')].map(h => h.textContent.trim()); };
const iaPrompt = it => promptImagem(it, S.cur.work);
function renderIA() {
  const p = S.cur, items = iaItems(), heads = h2List();
  $('#ia-list').innerHTML = items.length ? items.map((it, i) => {
    const capa = it.onde === 'capa';
    const opts = [...new Set([...(it.depois ? [it.depois] : []), ...heads])];
    return `<div class="ia-item${it.arquivo ? ' done' : ''}">
      <div class="ia-head"><b>${capa ? 'Capa do post' : `Imagem no corpo ${items.filter(x => x.onde !== 'capa').indexOf(it) + 1}`}</b>${it.arquivo ? '<span class="ok">✓ imagem enviada</span>' : ''}<button type="button" class="rm" data-ia-rm="${i}" title="Remover esta sugestão">×</button></div>
      ${it.arquivo ? `<img class="ia-thumb" src="${esc(imgUrl(it.arquivo, p))}" alt="">` : ''}
      ${capa ? '' : `<label>Entra depois do intertítulo<select data-ia="${i}:depois">${opts.map(h => `<option${h === it.depois ? ' selected' : ''}>${esc(h)}</option>`).join('')}<option value=""${!it.depois ? ' selected' : ''}>No fim do texto</option></select></label>`}
      <label>O que a imagem mostra<textarea data-ia="${i}:cena" rows="4">${esc(it.cena || '')}</textarea></label>
      <div class="two"><label>Estilo<select data-ia="${i}:estilo"><option value="foto"${(it.estilo || (capa ? 'foto' : 'ilustração')) === 'foto' ? ' selected' : ''}>Foto realista</option><option value="ilustração"${(it.estilo || (capa ? 'foto' : 'ilustração')) === 'ilustração' ? ' selected' : ''}>Ilustração</option></select></label>
      ${capa ? '' : `<label>Legenda<input data-ia="${i}:legenda" value="${esc(it.legenda || '')}"></label>`}</div>
      ${capa ? '' : `<label>Descrição da imagem (para o Google e leitores de tela)<input data-ia="${i}:alt" value="${esc(it.alt || '')}"></label>`}
      <div class="ia-acts"><button type="button" class="button primary small" data-ia-copy="${i}">Copiar prompt</button><button type="button" class="button ghost small" data-ia-open="${i}">Abrir no ChatGPT ↗</button><button type="button" class="button ghost small" data-ia-up="${i}">${it.arquivo ? 'Trocar imagem' : 'Enviar imagem'}</button></div>
      <details><summary>Ver o prompt completo</summary><pre id="ia-pre-${i}">${esc(iaPrompt(it))}</pre></details>
    </div>`;
  }).join('') : '<p class="hint">Nenhuma imagem sugerida.</p>';
}
$('#ia-list').addEventListener('input', e => {
  const t = e.target.dataset.ia; if (!t) return;
  const [i, k] = t.split(':'), it = iaKeep()[+i];
  if (e.target.value.trim() || k === 'cena') it[k] = e.target.value; else delete it[k];
  const pre = $('#ia-pre-' + i); if (pre) pre.textContent = iaPrompt(it);
  touched();
});
$('#ia-list').addEventListener('change', e => { if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; }
}
let iaUpIdx = -1;
$('#ia-list').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const items = iaItems();
  if (b.dataset.iaRm !== undefined) {
    if (!(await modal({ title: 'Remover esta sugestão de imagem?', html: '<p>Só some daqui. Se a imagem já foi enviada, ela continua no post.</p>', ok: 'Remover', danger: true }))) return;
    iaKeep().splice(+b.dataset.iaRm, 1); renderIA(); touched();
  } else if (b.dataset.iaCopy !== undefined) {
    toast(await copyText(iaPrompt(items[+b.dataset.iaCopy])) ? 'Prompt copiado. Abra o ChatGPT, cole (Ctrl+V) e envie.' : 'Não consegui copiar. Abra “Ver o prompt completo” e copie à mão.', false);
  } else if (b.dataset.iaOpen !== undefined) {
    const txt = iaPrompt(items[+b.dataset.iaOpen]);
    await copyText(txt);
    open(CHATGPT + encodeURIComponent(txt), '_blank', 'noopener');
    toast('Abri o ChatGPT com o pedido. Se ele não aparecer escrito lá, cole com Ctrl+V (o prompt já está copiado).');
  } else if (b.dataset.iaUp !== undefined) {
    iaUpIdx = +b.dataset.iaUp; $('#ia-file').click();
  }
});
$('#ia-add').addEventListener('click', () => {
  const heads = h2List();
  iaKeep().push({ onde: 'corpo', estilo: 'ilustração', depois: heads[0] || '', cena: '', alt: '', legenda: '' });
  renderIA(); touched();
  $('#ia-list .ia-item:last-child textarea').focus();
});
$('#ia-file').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file || iaUpIdx < 0) return;
  const p = S.cur, it = iaKeep()[iaUpIdx], capa = it.onde === 'capa';
  try {
    const n = capa ? 'capa' : String(p.work.imagens.filter(x => x.onde !== 'capa').indexOf(it) + 1);
    const img = await uploadImage(file, capa ? IMG_CAPA_W : IMG_CORPO_W, `ia-${p.id}-${n}`.slice(0, 60));
    if (capa) { p.work.img = img.name; p.work.pos = 'center'; }
    else placeFigure(it, img);
    it.arquivo = img.name;
    loading(); fillFields(); touched(); if (!capa) renderPreview();
    toast(capa ? 'Imagem enviada e escolhida como capa. Lembre de salvar o post.' : 'Imagem enviada e colocada no texto. Confira na prévia e salve o post.');
  } catch (err) { fail(err); }
});
// põe (ou troca) a figura no corpo: logo depois do 1º parágrafo do intertítulo escolhido
function placeFigure(it, img) {
  const d = document.createElement('div'); d.innerHTML = currentBody();
  const html = `<figure class="ia"><img src="/img/${img.name}" alt="${esc(it.alt || it.legenda || '')}" width="${img.width}" height="${img.height}" loading="lazy">${it.legenda ? `<figcaption><span>${esc(it.legenda)}</span><b>Imagem ilustrativa</b></figcaption>` : '<figcaption><b>Imagem ilustrativa</b></figcaption>'}</figure>`;
  const t = document.createElement('div'); t.innerHTML = html; const fig = t.firstElementChild;
  const old = it.arquivo && [...d.querySelectorAll('figure')].find(f => f.querySelector('img')?.getAttribute('src') === '/img/' + it.arquivo);
  if (old) old.replaceWith(fig);
  else {
    const h = it.depois && [...d.querySelectorAll(':scope > h2')].find(x => x.textContent.trim().toLowerCase() === it.depois.trim().toLowerCase());
    if (!h) d.append(fig);
    else {
      let at = h, n = h.nextElementSibling;
      if (n && n.tagName === 'P') at = n;
      at.after(fig);
    }
  }
  setBody(d.innerHTML.replace(/<\/(p|h2|h3|ul|figure|div)>(?!\n)/g, '</$1>\n').trim());
}
// troca o corpo inteiro (por código), sem perder o que foi digitado na prévia
let freshBody = false;
function setBody(html) {
  bodyDirty = true;
  if (codeMode) { $('#code').value = html; return; }
  S.cur.workBody = html; freshBody = true;
}

// ---------- prévia editável ----------
function currentBody() {
  if (codeMode) return $('#code').value;
  if (!bodyDirty || freshBody) return S.cur.workBody;
  const art = frame.contentDocument?.getElementById('cf-edit');
  return art ? cleanBody(art) : S.cur.workBody;
}
function cleanBody(art) {
  const root = art.cloneNode(true);
  root.querySelectorAll('[data-cf-fixed]').forEach(n => n.remove());
  // fotos mostradas a partir da proposta ou do envio voltam para o endereço do blog (/img/nome)
  root.querySelectorAll('img[data-cf-src]').forEach(n => { n.setAttribute('src', n.dataset.cfSrc); n.removeAttribute('data-cf-src'); });
  root.querySelectorAll('font').forEach(unwrap);
  root.querySelectorAll('b').forEach(n => rename(n, 'strong'));
  root.querySelectorAll('i').forEach(n => rename(n, 'em'));
  root.querySelectorAll('span[style]').forEach(n => { if (!n.closest('.lead-stamp,figcaption')) unwrap(n); });
  root.querySelectorAll('[style]').forEach(n => { if (n.tagName !== 'IMG') n.removeAttribute('style'); });
  root.querySelectorAll('[contenteditable],[spellcheck]').forEach(n => { n.removeAttribute('contenteditable'); n.removeAttribute('spellcheck'); });
  // blocos soltos no nível de cima viram parágrafos
  for (const n of [...root.childNodes]) {
    if (n.nodeType === 3) { if (n.textContent.trim()) { const p = document.createElement('p'); p.textContent = n.textContent.trim(); n.replaceWith(p); } else n.remove(); }
    else if (n.nodeType === 1 && n.tagName === 'DIV' && !n.className) rename(n, 'p');
    else if (n.nodeType === 1 && ['STRONG', 'A', 'EM', 'SPAN', 'BR'].includes(n.tagName)) { const p = document.createElement('p'); n.replaceWith(p); p.append(n); }
    else if (n.nodeType === 8) n.remove();
  }
  root.querySelectorAll('p,h2,h3,li').forEach(n => { if (!n.textContent.trim() && !n.querySelector('img')) n.remove(); });
  root.querySelectorAll('p > br:last-child, h2 > br:last-child, h3 > br:last-child, li > br:last-child').forEach(n => n.remove());
  return [...root.children].map(n => n.outerHTML).join('\n');
}
function unwrap(n) { n.replaceWith(...n.childNodes); }
function rename(n, tag) { const m = document.createElement(tag); for (const a of n.attributes) m.setAttribute(a.name, a.value); m.append(...n.childNodes); n.replaceWith(m); return m; }

function renderPreview() {
  const p = S.cur; if (!p) return;
  if (bodyDirty && !codeMode && !freshBody) { p.workBody = currentBody(); }
  const others = order(S.posts.filter(x => !x.error && x.id !== p.id && !x.fm.draft && x.fm.date <= todayBR()).map(x => withDefaults(x.id, x.fm, x.body)));
  const post = withDefaults(p.id, p.work, p.workBody);
  let html = postPage(post, others, { edit: true });
  // fotos que ainda não estão no blog (só na proposta ou recém-enviadas)
  html = html.replace(IMG_RE, (m, q, n) => q + imgUrl(decodeURIComponent(n), p));
  // no corpo editável, guarda o endereço original da foto para gravar certo
  html = html.replace(/<img ([^>]*?)src="([^"]+)"/g, (m, a, src) => {
    const name = Object.entries(p.localImgs).find(([, v]) => v === src)?.[0] || (src.match(/\/static\/img\/([^/"?]+)$/) || [])[1];
    return name && !/data-cf-src/.test(a) ? `<img ${a}data-cf-src="/img/${decodeURIComponent(name)}" src="${src}"` : m;
  });
  html = html.replace('</head>', `<style>#cf-edit:focus{outline:none}#cf-edit [data-cf-fixed]{opacity:.85}#cf-edit>*:not([data-cf-fixed]):hover{outline:2px dashed rgba(255,154,22,.6);outline-offset:4px}</style></head>`);
  const y = firstRender ? 0 : frame.contentWindow?.scrollY || 0; firstRender = false;
  frame.onload = () => {
    const d = frame.contentDocument, w = frame.contentWindow;
    freshBody = false;
    w.scrollTo(0, y);
    d.addEventListener('click', e => { const a = e.target.closest('a'); if (a) e.preventDefault(); }, true);
    d.addEventListener('submit', e => e.preventDefault(), true);
    try { d.execCommand('defaultParagraphSeparator', false, 'p'); d.execCommand('styleWithCSS', false, false); } catch { }
    const art = d.getElementById('cf-edit');
    art.addEventListener('input', () => { bodyDirty = true; $('#saved-msg').textContent = 'Alterações não salvas'; clearTimeout(renderT); renderT = setTimeout(renderSide, 500); });
    art.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData || w.clipboardData).getData('text/plain'); d.execCommand('insertText', false, t); });
  };
  frame.srcdoc = html;
}

// barra de ferramentas do texto
$('#toolbar').addEventListener('mousedown', e => { if (e.target.closest('[data-cmd]')) e.preventDefault(); });
$('#toolbar').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) return setView(b.dataset.view);
  const d = frame.contentDocument, cmd = b.dataset.cmd; if (!d) return;
  const art = d.getElementById('cf-edit');
  const sel = d.getSelection();
  if (!sel.rangeCount || !art.contains(sel.anchorNode)) { if (!['undo', 'redo'].includes(cmd)) return toast('Clique primeiro no trecho do texto que quer mudar.'); }
  if (cmd === 'p' || cmd === 'h2' || cmd === 'h3') d.execCommand('formatBlock', false, cmd);
  else if (cmd === 'bold') d.execCommand('bold');
  else if (cmd === 'ul') d.execCommand('insertUnorderedList');
  else if (cmd === 'unlink') d.execCommand('unlink');
  else if (cmd === 'undo' || cmd === 'redo') d.execCommand(cmd);
  else if (cmd === 'stamp') d.execCommand('insertHTML', false, '<div class="lead-stamp"><strong>Título do destaque</strong><span>Texto do destaque.</span></div><p><br></p>');
  else if (cmd === 'link') {
    if (sel.isCollapsed) return toast('Selecione primeiro as palavras que vão virar link.');
    const range = sel.getRangeAt(0).cloneRange();
    const url = await modal({ title: 'Pôr link', html: '<p>Cole o endereço. Para outro post do blog, use só o final, ex.: <code>/morar-em-peruibe/</code></p>', text: 'https://', ok: 'Pôr link' });
    if (!url || url === 'https://') return;
    sel.removeAllRanges(); sel.addRange(range);
    d.execCommand('createLink', false, url);
  }
  bodyDirty = true; $('#saved-msg').textContent = 'Alterações não salvas'; renderSide();
});
function setCode(on) {
  if (on === codeMode) return;
  if (on) { $('#code').value = currentBody(); codeMode = true; }
  else if (codeMode) { codeMode = false; S.cur.workBody = $('#code').value; bodyDirty = true; }
  $('#code').hidden = !on; $('#frame-wrap').hidden = on; $('#toolbar').classList.toggle('code-mode', on);
}
$('#code').addEventListener('input', () => { bodyDirty = true; $('#saved-msg').textContent = 'Alterações não salvas'; });
function setView(v) {
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  if (v === 'code') return setCode(true);
  const wasCode = codeMode; setCode(false);
  $('#frame-wrap').classList.toggle('mobile', v === 'mobile');
  if (wasCode) renderPreview();
}

// ---------- salvar / publicar ----------
function fileText() {
  const p = S.cur;
  const body = bodyDirty || codeMode ? currentBody() : p.body;
  const fm = { ...p.work };
  if (fieldsDirty || bodyDirty) for (const k of ['faq', 'src']) fm[k] = (fm[k] || []).filter(x => String(x[0]).trim() || String(x[1]).trim());
  return serializePost(fm, body);
}
async function save(quiet = false) {
  const p = S.cur;
  if (!dirty() && !codeMode) { if (!quiet) toast('Nada mudou desde o último salvamento.'); return true; }
  const txt = fileText();
  let parsed; try { parsed = parsePost(txt); } catch (e) { toast(e.message, true); return false; }
  loading(p.mode === 'pr' ? 'Salvando...' : 'Salvando e publicando...');
  try {
    let res;
    try { res = await putFile(p.path, textToB64(txt), `Painel: ajustes em ${p.id}`, p.branch, p.sha); }
    catch (e) {
      if (e.status !== 409 && e.status !== 422) throw e;
      // alguém (ou o robô) mudou o arquivo enquanto você editava: busca a versão nova
      const latest = await getFile(p.path, p.branch);
      if (b64ToText(latest.content) !== p.raw) {
        loading();
        const go = await modal({ title: 'O arquivo mudou enquanto você editava', html: '<p>Outra pessoa (ou o assistente) alterou este post depois que você abriu. Quer gravar a sua versão por cima?</p>', ok: 'Gravar a minha versão', danger: true });
        if (!go) return false;
        loading('Salvando...');
      }
      res = await putFile(p.path, textToB64(txt), `Painel: ajustes em ${p.id}`, p.branch, latest.sha);
    }
    Object.assign(p, { sha: res.content.sha, raw: txt, fm: parsed.fm, body: parsed.body });
    p.work = structuredClone(parsed.fm); p.workBody = parsed.body;
    bodyDirty = fieldsDirty = false;
    if (codeMode) $('#code').value = parsed.body;
    $('#ed-name').textContent = p.fm.title || p.id;
    $('#saved-msg').textContent = 'Salvo ✓';
    loading(); if (!quiet) toast(p.mode === 'pr' ? 'Salvo. O post ainda não foi publicado.' : 'Salvo! O blog atualiza em 1 a 2 minutos.');
    return true;
  } catch (e) { fail(e); return false; }
}
$('#btn-save').addEventListener('click', () => save());

$('#btn-publish').addEventListener('click', async () => {
  const p = S.cur;
  const cs = checks({ ...p, fm: p.work, body: currentBody() });
  if (cs.some(c => c.lvl === 'err')) return toast('Corrija os itens em vermelho da checagem antes de publicar.', true);
  if (p.mode === 'main') return save();
  const warns = cs.filter(c => c.lvl === 'warn');
  const others = S.pending.filter(x => x.pr.number === p.pr.number && x !== p);
  const when = p.work.draft ? 'Ele está marcado como <b>rascunho</b> e não vai aparecer no blog.' : p.work.date > todayBR() ? `Ele entra no ar em <b>${fmtDate(p.work.date)}</b>, às 6h.` : 'Ele entra no ar em 1 a 2 minutos.';
  const ok = await modal({
    title: 'Aprovar e publicar este post?',
    html: `<p>${when}</p>${warns.length ? `<p>Ainda há ${warns.length} ponto(s) para conferir na checagem. Pode publicar assim mesmo.</p>` : ''}${others.length ? `<p>Esta proposta também traz: ${others.map(o => `<b>${esc(o.fm.title || o.id)}</b>`).join(', ')}. Tudo será publicado junto.</p>` : ''}`,
    ok: 'Publicar'
  });
  if (!ok) return;
  if (!(await save(true))) return;
  loading('Publicando...');
  try {
    try { await gh(`${R}/pulls/${p.pr.number}/merge`, { method: 'PUT', body: { merge_method: 'squash', commit_title: `${p.pr.title} (#${p.pr.number})` } }); }
    catch (e) {
      if (e.status === 405 && /squash/i.test(e.message)) await gh(`${R}/pulls/${p.pr.number}/merge`, { method: 'PUT', body: { merge_method: 'merge' } });
      else if (e.status === 405 || e.status === 409) throw new Error('O GitHub ainda está processando esta proposta. Espere uns segundos e clique de novo. Detalhe: ' + e.message);
      else throw e;
    }
    if (p.pr.head.repo?.full_name === `${OWNER}/${REPO}`) gh(`${R}/git/refs/heads/${enc(p.branch)}`, { method: 'DELETE' }).catch(() => { });
    const url = `${location.origin}${BASE}/${p.id}/`;
    loading();
    await modal({ title: 'Publicado! 🎉', html: `<p>${when}</p><p>Endereço: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a></p>`, ok: 'Voltar para a lista' });
    S.cur = null; await loadAll();
  } catch (e) { fail(e); }
});

$('#btn-ask').addEventListener('click', async () => {
  const p = S.cur;
  const txt = await modal({ title: 'Pedir ajuste', html: '<p>Escreva o que precisa mudar. O pedido fica registrado na proposta do post para quem escreveu fazer a correção.</p>', text: '', placeholder: 'Ex.: troque a foto, explique melhor o prazo de entrega, cite a fonte do número de famílias...', ok: 'Enviar pedido' });
  if (!txt) return;
  if (dirty() && !(await save(true))) return;
  loading('Enviando...');
  try {
    await gh(`${R}/issues/${p.pr.number}/comments`, { method: 'POST', body: { body: `**Pedido de ajuste** (enviado pelo painel do blog) no post \`${p.path}\`:\n\n${txt}` } });
    loading(); toast('Pedido enviado. O post continua na fila até você aprovar.');
  } catch (e) { fail(e); }
});

$('#btn-reject').addEventListener('click', async () => {
  const p = S.cur;
  if (p.mode === 'main') return deletePost(p);
  const why = await modal({ title: 'Descartar este post?', html: '<p>A proposta é fechada e o post não é publicado. Se mudar de ideia, dá para reabrir no GitHub. Se quiser, diga o motivo:</p>', text: '', placeholder: 'Motivo (opcional)', ok: 'Descartar', danger: true });
  if (why === null) return;
  loading('Descartando...');
  try {
    await gh(`${R}/issues/${p.pr.number}/comments`, { method: 'POST', body: { body: `**Post descartado** pelo painel do blog.${why ? `\n\nMotivo: ${why}` : ''}` } });
    await gh(`${R}/pulls/${p.pr.number}`, { method: 'PATCH', body: { state: 'closed' } });
    bodyDirty = fieldsDirty = false; S.cur = null;
    toast('Post descartado.'); await loadAll();
  } catch (e) { fail(e); }
});

// excluir post já publicado ou agendado (apaga o arquivo na main; o blog atualiza em 1 a 2 minutos)
async function deletePost(p) {
  const ok = await modal({ title: 'Excluir este post?', html: `<p><b>${esc(p.fm.title || p.id)}</b></p><p>O post sai do blog em 1 a 2 minutos e o endereço dele deixa de funcionar. O texto fica guardado no histórico do GitHub e pode ser recuperado se você pedir.</p>`, ok: 'Excluir post', danger: true });
  if (!ok) return;
  loading('Excluindo...');
  try {
    await gh(`${R}/contents/${enc(p.path)}`, { method: 'DELETE', body: { message: `Painel: exclui o post ${p.id}`, sha: p.sha, branch: MAIN } });
    bodyDirty = fieldsDirty = false; S.cur = null;
    toast('Post excluído. O blog atualiza em 1 a 2 minutos.'); await loadAll();
  } catch (e) { fail(e); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  const p = S.posts.find(x => x.id === b.dataset.del); if (p) deletePost(p);
});

// ---------- pauta de posts (PAUTA.md) ----------
function md(src) {
  const inline = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, x, u) => /^https?:/.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${x}</a>` : x);
  const lines = src.replace(/\r\n/g, '\n').split('\n'), out = [], today = todayBR();
  let nextMarked = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if (l.trim().startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
      i--;
      const [head, , ...body] = rows;
      out.push(`<div class="tbl"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => {
        const d = /^\d{4}-\d{2}-\d{2}$/.test(r[0]) ? r[0] : '';
        let cls = d && d < today ? 'past' : '';
        if (d && d >= today && !nextMarked) { cls = 'next'; nextMarked = true; }
        if (d) r[0] = fmtDate(d);
        return `<tr class="${cls}">${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l), items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      i--;
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    out.push(`<p>${inline(l)}</p>`);
  }
  return out.join('\n');
}
async function openPauta() {
  loading('Abrindo a pauta...');
  try {
    let f = null, pending = false;
    try { f = await getFile('PAUTA.md', MAIN); } catch (e) { if (e.status !== 404) throw e; }
    if (!f && S.pautaPR) { f = await getFile('PAUTA.md', S.pautaPR.head.ref); pending = true; }
    loading();
    if (!f) return toast('Ainda não existe uma pauta de posts.', true);
    $('#pauta-body').innerHTML = md(b64ToText(f.content));
    $('#pauta-status').textContent = pending ? 'Aguardando aprovação' : 'Aprovada';
    $('#pauta-status').className = 'pill' + (pending ? '' : ' green');
    $('#pauta-approve').hidden = !pending;
    $('#pauta-note').hidden = !pending;
    $('#pauta-note').innerHTML = pending ? 'Esta pauta ainda <b>não foi aprovada</b>. Enquanto isso, a tarefa que escreve os posts não segue esta lista. Confira os temas e clique em <b>Aprovar pauta</b>. A linha em laranja é o próximo post.' : '';
    show('v-pauta');
    document.querySelector('#pauta-body tr.next')?.scrollIntoView({ block: 'center' });
  } catch (e) { fail(e); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-pauta]')) openPauta(); });
$('#open-pauta').addEventListener('click', openPauta);
$('#pauta-back').addEventListener('click', () => { renderList(); show('v-list'); });
$('#pauta-approve').addEventListener('click', async () => {
  const pr = S.pautaPR; if (!pr) return;
  if (!(await modal({ title: 'Aprovar a pauta?', html: '<p>A partir do próximo post, a tarefa automática passa a seguir os temas e as datas desta pauta. Você pode pedir mudanças na pauta quando quiser.</p>', ok: 'Aprovar pauta' }))) return;
  loading('Aprovando...');
  try {
    await gh(`${R}/pulls/${pr.number}/merge`, { method: 'PUT', body: { merge_method: 'squash', commit_title: `${pr.title} (#${pr.number})` } });
    if (pr.head.repo?.full_name === `${OWNER}/${REPO}`) gh(`${R}/git/refs/heads/${enc(pr.head.ref)}`, { method: 'DELETE' }).catch(() => { });
    toast('Pauta aprovada!'); await loadAll(); await openPauta();
  } catch (e) { fail(e); }
});

$('#back').addEventListener('click', async () => {
  if (dirty() && !(await modal({ title: 'Sair sem salvar?', html: '<p>As alterações que você fez neste post vão se perder.</p>', ok: 'Sair sem salvar', danger: true }))) return;
  bodyDirty = fieldsDirty = false; setCode(false); S.cur = null; renderList(); show('v-list');
});
addEventListener('beforeunload', e => { if (S.cur && dirty()) { e.preventDefault(); e.returnValue = ''; } });

// ---------- início ----------
$('#token-link').href = TOKEN_URL;
$('#blog-link').href = `${BASE}/`;
$('#login-form').addEventListener('submit', e => { e.preventDefault(); sess = null; localStorage.removeItem(SESSION_KEY); login($('#token').value); });
$('#pw-form').addEventListener('submit', e => { e.preventDefault(); passwordLogin($('#pw-name').value, $('#pw-pass').value); $('#pw-pass').value = ''; });
$('#logout').addEventListener('click', () => logout());
$('#reload').addEventListener('click', () => loadAll().catch(fail));
setupPasswordLogin();
if (sess && sess.exp > Date.now()) login('');
else if (token) { sess = null; login(token); } else logout();
