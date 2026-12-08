// Gerador estático do Blog CASA FORT. Sem dependências: `node build.mjs`.
// Lê posts/*.html (front matter JSON entre linhas "---" + corpo HTML) e gera _site/.
// O visual das páginas fica em src/template.mjs (o mesmo arquivo usado na prévia do painel).
// BASE_PATH (opcional) prefixa links internos, ex.: "/casafort-blog" quando o site
// roda sem domínio próprio. Com o domínio blog.casafortsp.com.br fica vazio.
import fs from 'node:fs';
import path from 'node:path';
import { SITE, REQUIRED, setBase, todayBR, esc, parsePost, withDefaults, order, page, home, postPage } from './src/template.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, '_site');
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
setBase(BASE);
const TODAY_BR = todayBR();

// ---------- leitura dos posts ----------
function readPosts() {
  const dir = path.join(ROOT, 'posts');
  const posts = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort()) {
    const { fm, body } = parsePost(fs.readFileSync(path.join(dir, f), 'utf8'), f);
    for (const k of REQUIRED) if (!fm[k]) throw new Error(`${f}: campo obrigatório "${k}" ausente`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) throw new Error(`${f}: date deve ser AAAA-MM-DD`);
    if (fm.draft) continue;
    if (fm.date > TODAY_BR) { console.log(`agendado (não publicado ainda): ${f} para ${fm.date}`); continue; }
    if (/\bcompr(ar|a)\b/i.test(fm.title + ' ' + fm.seo + ' ' + fm.desc)) console.warn(`aviso ${f}: use "adquirir" em vez de "comprar" no título/descrição`);
    const id = f.replace(/\.html$/, '');
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`${f}: nome do arquivo (slug) só pode ter a-z, 0-9 e hífen`);
    if (fm.img && !fs.existsSync(path.join(ROOT, 'static/img', fm.img))) throw new Error(`${f}: imagem static/img/${fm.img} não existe`);
    posts.push(withDefaults(id, fm, body));
  }
  return posts;
}

// ---------- build ----------
const posts = order(readPosts());
// Link para post que não está no ar (rascunho ou agendado) vira texto simples,
// para não dar 404. Quando o post for publicado, o link volta sozinho no próximo build.
{
  const live = new Set(posts.map(p => p.id));
  const all = new Set(fs.readdirSync(path.join(ROOT, 'posts')).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, '')));
  for (const p of posts) p.body = p.body.replace(/<a\s[^>]*href="\/([a-z0-9-]+)\/(?:#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g,
    (m, slug, text) => all.has(slug) && !live.has(slug) ? text : m);
}
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src/site.css'), path.join(OUT, 'assets/site.css'));
fs.copyFileSync(path.join(ROOT, 'src/blog.css'), path.join(OUT, 'assets/blog.css'));
fs.copyFileSync(path.join(ROOT, 'src/blog.js'), path.join(OUT, 'assets/blog.js'));
// painel de revisão dos posts (/painel/) e o modelo das páginas que ele usa na prévia
fs.copyFileSync(path.join(ROOT, 'src/template.mjs'), path.join(OUT, 'assets/template.mjs'));
fs.cpSync(path.join(ROOT, 'painel'), path.join(OUT, 'painel'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), home(posts));
for (const p of posts) {
  fs.mkdirSync(path.join(OUT, p.id), { recursive: true });
  fs.writeFileSync(path.join(OUT, p.id, 'index.html'), postPage(p, posts));
}
fs.writeFileSync(path.join(OUT, '404.html'), page({
  title: 'Página não encontrada | Blog CASA FORT', desc: 'Esta página não existe.', noindex: true,
  body: `<section class="hero post-hero blog-hero"><picture class="hero-picture active"><img class="hero-image" src="/img/hero-peruibe.webp" alt=""></picture><div class="hero-content"><div class="hero-slide-content"><p class="eyebrow light">Erro 404</p><h1><span class="hero-title-main">Página não encontrada.</span></h1></div><a class="button primary" href="/">Ir para o blog</a></div></section>`
}));
const today = new Date().toISOString().slice(0, 10);
const newest = posts.reduce((m, p) => (p.updated || p.date) > m ? (p.updated || p.date) : m, '');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}/</loc><lastmod>${newest || today}</lastmod></url>
${posts.map(p => `<url><loc>${SITE}/${p.id}/</loc><lastmod>${p.updated || p.date}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /painel/\n\nSitemap: ${SITE}/sitemap.xml\n`);
const byDate = [...posts].sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Blog CASA FORT</title><link>${SITE}/</link><description>Notícias e guias da CASA FORT Cooperativa Habitacional</description><language>pt-br</language>
${byDate.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/${p.id}/</link><guid>${SITE}/${p.id}/</guid><pubDate>${new Date(p.date + 'T12:00:00-03:00').toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`).join('\n')}
</channel></rss>
`);
if (!BASE) fs.writeFileSync(path.join(OUT, 'CNAME'), 'blog.casafortsp.com.br\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`OK: ${posts.length} posts gerados em _site/ (BASE_PATH="${BASE}")`);
