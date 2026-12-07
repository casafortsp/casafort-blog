// Servidor de login do painel do Blog CASA FORT (Cloudflare Worker, plano gratuito).
//
// Deixa a equipe entrar no painel (/painel/) com nome e senha, sem conta no GitHub.
// A chave do GitHub fica guardada só aqui, como segredo da Cloudflare; o navegador nunca a vê.
// Depois do login, o painel manda os pedidos para este Worker, que confere a sessão e repassa
// ao GitHub apenas as ações que o painel usa, só no repositório casafort-blog.
//
//   GET  .../config  -> { senha: true }           (o painel descobre se o login por senha está ligado)
//   POST .../login   { nome, senha } -> { sessao, nome, exp }
//   *    .../api/... -> repassa para api.github.com (precisa do cabeçalho Authorization: Bearer <sessao>)
//
// Segredos na Cloudflare (Settings > Variables and Secrets, tipo Secret):
//   GITHUB_TOKEN  chave fine-grained só do repositório casafort-blog, Contents + Pull requests: Read and write
//   SENHAS        pessoas e senhas, assim: luiz:senha-do-luiz;maria:senha-da-maria
//                 (nome sem espaço, maiúsculas e acentos não importam; a senha não pode ter ";"). Trocar uma senha derruba as sessões abertas.
// Opcional (texto): ALLOWED_ORIGINS, padrão https://blog.casafortsp.com.br,https://casafortsp.github.io

const OWNER = 'casafortsp', REPO = 'casafort-blog', MAIN = 'main';
const DEFAULT_ORIGINS = 'https://blog.casafortsp.com.br,https://casafortsp.github.io';
const SESSION_DAYS = 30;

// ações permitidas (caminho depois de /repos/casafortsp/casafort-blog)
const ALLOWED = [
  ['GET', /^$/],
  ['GET', /^\/contents(\/[^?]*)?(\?ref=[\w./%-]+)?$/],
  ['PUT', /^\/contents\/[^?]+$/],
  ['DELETE', /^\/contents\/[^?]+$/],
  ['GET', /^\/pulls(\?[\w=&]*)?$/],
  ['GET', /^\/pulls\/\d+\/files(\?[\w=&]*)?$/],
  ['PUT', /^\/pulls\/\d+\/merge$/],
  ['PATCH', /^\/pulls\/\d+$/],
  ['POST', /^\/issues\/\d+\/comments$/],
  ['DELETE', /^\/git\/refs\/heads\/(?!main$)[^?]+$/]
];

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// nome sem maiúsculas e sem acento: "Comunicação" = "comunicacao"
const normName = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function users(env) {
  const m = new Map();
  for (const item of (env.SENHAS || '').split(';')) {
    const i = item.indexOf(':');
    if (i > 0) m.set(normName(item.slice(0, i)), item.slice(i + 1).trim());
  }
  return m;
}
// chave de assinatura das sessões: muda sozinha quando a chave do GitHub ou as senhas mudam
async function hmacKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('casafort-painel|' + env.GITHUB_TOKEN + '|' + env.SENHAS));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function sameText(a, b) { // comparação em tempo constante
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = 0; for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}
async function makeSession(env, nome) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const body = b64u(enc.encode(JSON.stringify({ nome, exp })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body));
  return { sessao: body + '.' + b64u(sig), nome, exp };
}
async function readSession(env, req) {
  const m = /^Bearer ([\w-]+)\.([\w-]+)$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  try {
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(m[2]), enc.encode(m[1])))) return null;
    const s = JSON.parse(new TextDecoder().decode(unb64u(m[1])));
    return s.exp > Date.now() && users(env).has(s.nome) ? s : null;
  } catch { return null; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = okOrigin ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    // funciona numa rota do domínio (/painel/auth/...) e também em https://<nome>.workers.dev/...
    const m = /^(?:.*?)\/(config|login|api)(\/.*)?$/.exec(url.pathname.replace(/^\/painel\/auth/, ''));
    if (!m) return json({ message: 'Não encontrado.' }, 404);
    const [, action, rest = ''] = m;

    if (!env.GITHUB_TOKEN || !env.SENHAS) return json({ message: 'Login não configurado: faltam GITHUB_TOKEN e SENHAS no Worker.' }, 500);
    if (action === 'config' && req.method === 'GET') return json({ senha: true });
    // navegadores só podem chamar a partir do próprio painel (pedidos do mesmo endereço não mandam Origin)
    if (origin && !okOrigin) return json({ message: 'Origem não permitida.' }, 403);

    if (action === 'login' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch { return json({ message: 'Pedido inválido.' }, 400); }
      const nome = normName(b.nome), senha = String(b.senha || '');
      const certa = users(env).get(nome);
      if (!(await sameText(senha, certa ?? '\u0000' + senha)) || !certa) { await sleep(800); return json({ message: 'Nome ou senha errados.' }, 401); }
      return json(await makeSession(env, nome));
    }

    if (action === 'api') {
      const s = await readSession(env, req);
      if (!s) return json({ message: 'Sessão expirada. Entre de novo.' }, 401);
      if (rest === '/user' && req.method === 'GET') return json({ login: s.nome, name: s.nome.charAt(0).toUpperCase() + s.nome.slice(1) });
      const prefix = `/repos/${OWNER}/${REPO}`;
      const full = rest + url.search;
      const sub = full.startsWith(prefix) ? full.slice(prefix.length) : null;
      if (sub === null || !ALLOWED.some(([meth, re]) => meth === req.method && re.test(sub))) return json({ message: 'Ação não permitida pelo painel.' }, 403);

      let body;
      if (!['GET', 'HEAD'].includes(req.method)) {
        let b; try { b = await req.json(); } catch { b = {}; }
        // registra quem fez a mudança
        if (typeof b.message === 'string' && /^\/contents\//.test(sub)) b.message += `\n\nFeito no painel por ${s.nome}`;
        if (typeof b.body === 'string' && /\/comments$/.test(sub)) b.body += `\n\n_Enviado pelo painel por ${s.nome}_`;
        if (typeof b.commit_title === 'string') b.commit_message = `Aprovado no painel por ${s.nome}`;
        body = JSON.stringify(b);
      }
      const r = await fetch('https://api.github.com' + full, {
        method: req.method, body,
        headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'casafort-painel', ...(body ? { 'Content-Type': 'application/json' } : {}) }
      });
      // 401 do GitHub = a chave guardada no Worker venceu: não confundir com a sessão da pessoa
      if (r.status === 401) return json({ message: 'A chave do GitHub guardada no servidor de login venceu. Avise o administrador do blog.' }, 502);
      return new Response(r.status === 204 ? null : r.body, { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store', ...cors } });
    }
    return json({ message: 'Não encontrado.' }, 404);
  }
};
