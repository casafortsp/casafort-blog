// Servidor de login do painel do Blog CASA FORT (Cloudflare Worker, plano gratuito).
//
// O painel (/painel/) é uma página estática. Para "Entrar com GitHub" ele precisa trocar o
// código que o GitHub devolve por uma chave de acesso, e essa troca exige um segredo
// (CLIENT_SECRET) que não pode ficar no navegador. Este Worker só faz essa troca:
//   GET  .../config   -> { client_id }                      (o painel descobre se o login está ligado)
//   POST .../token    { code, code_verifier, redirect_uri } -> chave de acesso do GitHub
//   POST .../refresh  { refresh_token }                     -> chave nova (a chave vale 8 horas)
// Ele não guarda nada: a chave volta para o navegador de quem entrou, como no login por token.
// Quem pode mexer no blog continua sendo decidido pelo GitHub (colaboradores do repositório).
//
// Variáveis no Cloudflare (Settings > Variables and Secrets):
//   CLIENT_ID      texto   Client ID do GitHub App "Painel do blog CASA FORT"
//   CLIENT_SECRET  secreto Client secret do mesmo GitHub App
//   ALLOWED_ORIGINS texto  opcional; padrão: https://blog.casafortsp.com.br,https://casafortsp.github.io

const DEFAULT_ORIGINS = 'https://blog.casafortsp.com.br,https://casafortsp.github.io';
const GH_TOKEN_URL = 'https://github.com/login/oauth/access_token';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const cors = allowed.includes(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
      : {};
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
      status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
    });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    // funciona em https://<nome>.workers.dev/token e também numa rota do domínio, como /painel/auth/token
    const action = url.pathname.replace(/\/+$/, '').split('/').pop();

    if (!env.CLIENT_ID || !env.CLIENT_SECRET) return json({ error: 'Login não configurado: faltam CLIENT_ID e CLIENT_SECRET no Worker.' }, 500);

    if (req.method === 'GET' && action === 'config') return json({ client_id: env.CLIENT_ID });

    if (req.method === 'POST' && (action === 'token' || action === 'refresh')) {
      // só aceita chamadas vindas do painel (navegador). Isso não é a única proteção:
      // o código do GitHub só vale uma vez, por 10 minutos, e está preso ao code_verifier.
      if (!cors['Access-Control-Allow-Origin']) return json({ error: 'Origem não permitida.' }, 403);
      let body;
      try { body = await req.json(); } catch { return json({ error: 'Pedido inválido.' }, 400); }
      const params = { client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET };
      if (action === 'token') {
        if (typeof body.code !== 'string' || !body.code) return json({ error: 'Faltou o código do GitHub.' }, 400);
        params.code = body.code;
        if (typeof body.code_verifier === 'string') params.code_verifier = body.code_verifier;
        if (typeof body.redirect_uri === 'string') params.redirect_uri = body.redirect_uri;
      } else {
        if (typeof body.refresh_token !== 'string' || !body.refresh_token) return json({ error: 'Faltou a chave de renovação.' }, 400);
        params.grant_type = 'refresh_token';
        params.refresh_token = body.refresh_token;
      }
      const r = await fetch(GH_TOKEN_URL, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'casafort-painel-login' },
        body: JSON.stringify(params)
      });
      const data = await r.json().catch(() => ({ error: 'github_error' }));
      if (data.error) return json({ error: data.error, error_description: data.error_description || '' }, 400);
      const { access_token, expires_in, refresh_token, refresh_token_expires_in, token_type } = data;
      return json({ access_token, expires_in, refresh_token, refresh_token_expires_in, token_type });
    }

    return json({ error: 'Não encontrado.' }, 404);
  }
};
