// Gerador estático do Blog CASA FORT. Sem dependências: `node build.mjs`.
// Lê posts/*.html (front matter JSON entre linhas "---" + corpo HTML) e gera _site/.
// BASE_PATH (opcional) prefixa links internos, ex.: "/casafort-blog" quando o site
// roda sem domínio próprio. Com o domínio blog.casafortsp.com.br fica vazio.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, '_site');
const SITE = 'https://blog.casafortsp.com.br';
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
const MAIN = 'https://casafortsp.com.br';
const WHATS = 'https://api.whatsapp.com/send/?phone=551122344411';
const LEFT = 'Núcleo Leste SP'; // categoria da Zona Leste (cards tipográficos)
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
// Data de hoje em Brasília: posts com data futura ficam guardados até o dia.
const TODAY_BR = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const REQUIRED = ['title', 'seo', 'desc', 'ex', 'date', 'cat', 'kind'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const u = p => BASE + p; // URL interna
const fmtDate = iso => { const [y, m, d] = iso.split('-'); return `${d} ${MESES[+m - 1]} ${y}`; };
const fixBase = html => BASE ? html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`) : html;

// ---------- leitura dos posts ----------
function readPosts() {
  const dir = path.join(ROOT, 'posts');
  const posts = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
    if (!m) throw new Error(`${f}: front matter ausente (bloco JSON entre linhas ---)`);
    let fm;
    try { fm = JSON.parse(m[1]); } catch (e) { throw new Error(`${f}: front matter não é JSON válido: ${e.message}`); }
    for (const k of REQUIRED) if (!fm[k]) throw new Error(`${f}: campo obrigatório "${k}" ausente`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) throw new Error(`${f}: date deve ser AAAA-MM-DD`);
    if (fm.draft) continue;
    if (fm.date > TODAY_BR) { console.log(`agendado (não publicado ainda): ${f} para ${fm.date}`); continue; }
    if (/\bcompr(ar|a)\b/i.test(fm.title + ' ' + fm.seo + ' ' + fm.desc)) console.warn(`aviso ${f}: use "adquirir" em vez de "comprar" no título/descrição`);
    const id = f.replace(/\.html$/, '');
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`${f}: nome do arquivo (slug) só pode ter a-z, 0-9 e hífen`);
    if (fm.img && !fs.existsSync(path.join(ROOT, 'static/img', fm.img))) throw new Error(`${f}: imagem static/img/${fm.img} não existe`);
    posts.push({ id, pos: 'center', min: 5, faq: [], src: [], ...fm, body: m[2].trim() });
  }
  return posts;
}

// Ordem da home (regra do Luiz): os 3 primeiros são do litoral/cooperativa (o 1º vira destaque),
// depois alterna Zona Leste e litoral. Dentro de cada grupo: mais recente primeiro;
// "rank" (opcional) fixa a ordem dos posts antigos e fica depois dos que não têm rank.
function order(posts) {
  const key = (a, b) => ((a.rank ?? 0) === 0) !== ((b.rank ?? 0) === 0)
    ? ((a.rank ?? 0) === 0 ? -1 : 1)
    : (a.rank ?? 0) === 0 ? b.date.localeCompare(a.date) : a.rank - b.rank;
  const A = posts.filter(p => p.cat !== LEFT).sort(key);
  const B = posts.filter(p => p.cat === LEFT).sort(key);
  const out = A.splice(0, 3);
  while (A.length || B.length) { if (B.length) out.push(B.shift()); if (A.length) out.push(A.shift()); }
  return out;
}

// ---------- partes comuns ----------
const header = current => `<header class="site-header">
  <a class="brand" href="${u('/')}" aria-label="Blog CASA FORT - início"><img src="${u('/img/logo-casa-fort.png')}" alt="CASA FORT Cooperativa Habitacional" width="142" height="102"></a>
  <button class="menu-button" id="menu-button" type="button" aria-expanded="false" aria-controls="main-nav"><span></span><span></span><span class="sr-only">Abrir menu</span></button>
  <nav id="main-nav" class="nav" aria-label="Navegação principal">
    <a href="${MAIN}/#programa">O PROGRAMA</a>
    <a href="${MAIN}/#nucleos">NÚCLEO</a>
    <a href="${MAIN}/#arredores">LOCALIZAÇÃO</a>
    <a href="${MAIN}/#apartamentos">APARTAMENTOS</a>
    <a href="${MAIN}/#como-funciona">COMO FUNCIONA</a>
    <a href="${u('/')}" class="is-current"${current ? ' aria-current="page"' : ''}>BLOG</a>
    <a class="nav-cta" href="https://canal.fortleste.com.br/" target="_blank" rel="noopener noreferrer">CANAL DO COOPERADO</a>
  </nav>
</header>`;

const leadAndFooter = () => `<section class="lead-section" id="cadastro">
  <div class="lead-copy">
    <p class="eyebrow light">Cadastro de interesse</p>
    <h2 class="lead-heading"><span>Agora é a sua vez!</span><span>Dê o primeiro passo para conquistar seu apê na praia!</span></h2>
    <p>Preencha seus dados e converse com um orientador para conhecer o programa, tirar suas dúvidas e entender como participar.</p>
    <div class="lead-stamp"><strong>Cadastro de interesse</strong><span>Rápido, gratuito e sem compromisso.</span></div>
  </div>
  <form class="lead-form" id="lead-form" novalidate>
    <label for="lead-name">Nome completo<input id="lead-name" type="text" autocomplete="name" placeholder="Como podemos chamar você?" name="name"></label>
    <label for="lead-phone">Tel. ou WhatsApp<input id="lead-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(00) 0 0000-0000" name="whatsapp"></label>
    <label class="consent" for="lead-consent"><input id="lead-consent" type="checkbox" name="consent"><span>Autorizo o contato da equipe da CASA FORT pelos canais informados e concordo com o uso dos meus dados para este atendimento.</span></label>
    <button class="submit-button" type="submit">Quero receber informações</button>
    <small>Ao enviar, abrimos uma conversa no WhatsApp com a equipe da CASA FORT. Seus dados serão usados exclusivamente para este atendimento.</small>
    <p class="lead-ok" id="lead-ok" hidden></p>
  </form>
</section>

<footer class="main-footer">
  <div class="footer-grid">
    <div class="footer-brand"><img src="${u('/img/logo-casa-fort-branco.png')}" alt="CASA FORT Cooperativa Habitacional" width="142" height="102" loading="lazy"></div>
    <div class="footer-block">
      <img class="footer-icon" src="${u('/img/icon-telefone.png')}" alt="" aria-hidden="true" loading="lazy">
      <h3>Telefones:</h3>
      <p><strong>INTERESSADOS</strong><br><a class="footer-contact-link" href="${WHATS}&amp;text&amp;type=phone_number&amp;app_absent=0" target="_blank" rel="noopener noreferrer">(11) 2234-4411</a></p>
      <p><strong>COOPERADOS</strong><br>(11) 2234-4410</p>
      <a class="cooperado-link" href="https://canal.fortleste.com.br/" target="_blank" rel="noopener noreferrer">Acessar Canal do Cooperado</a>
    </div>
    <div class="footer-block">
      <img class="footer-icon" src="${u('/img/icon-localizacao.png')}" alt="" aria-hidden="true" loading="lazy">
      <h3>Endereço:</h3>
      <p><strong>SÃO PAULO</strong><br>Alameda Campinas, 463 - 2º andar<br>Jardim Paulista<br><span class="address-service">Atendimento: seg. a sex. · 9h às 18h</span></p>
    </div>
    <div class="footer-block">
      <h3 class="social-title">CASA FORT nas redes:</h3>
      <div class="social-icons" aria-label="Redes sociais da CASA FORT">
        <a href="https://www.facebook.com/casafortsp/" target="_blank" rel="noopener noreferrer" aria-label="CASA FORT no Facebook"><img src="${u('/img/icon-facebook.png')}" alt="" loading="lazy"></a>
        <a href="https://www.instagram.com/casafortsp/" target="_blank" rel="noopener noreferrer" aria-label="CASA FORT no Instagram"><img src="${u('/img/icon-instagram.png')}" alt="" loading="lazy"></a>
      </div>
    </div>
  </div>
  <div class="footer-legal">
    <p>© ${new Date().getFullYear()} CASA FORT Cooperativa Habitacional</p>
    <small>Todos os direitos reservados. Aquisição da unidade habitacional na forma da lei nº 5764 de 16 de dezembro de 1971, do Regimento Interno e Estatuto Social da Cooperativa registrado na JUCESP NIRE nº 35400190094. RAZÃO SOCIAL: CASA FORT COOPERATIVA HABITACIONAL CNPJ: 40.997.709/0001-28</small>
  </div>
</footer>

<a class="whatsapp-floating" href="${WHATS}&amp;text&amp;type=phone_number&amp;app_absent=0" target="_blank" rel="noopener noreferrer" aria-label="Falar com a CASA FORT pelo WhatsApp"><img src="${u('/img/whatsapp.png')}" alt="" aria-hidden="true"></a>
<button class="back-to-top" id="back-to-top" type="button" aria-label="Voltar ao topo da página" title="Voltar ao topo"><span aria-hidden="true">↑</span></button>
<script src="${u('/assets/blog.js')}" defer></script>`;

function page({ title, desc, canonical, image, type = 'website', ld, body, current = false, noindex = false }) {
  const img = SITE + '/img/' + (image || 'hero-casa-fort-peruibe-desktop-03-1920.webp');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Blog CASA FORT">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${canonical ? `<meta property="og:url" content="${canonical}">` : ''}
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#123765">
<link rel="icon" href="${u('/img/logo-casa-fort.png')}">
<link rel="alternate" type="application/rss+xml" title="Blog CASA FORT" href="${u('/feed.xml')}">
<link rel="stylesheet" href="${u('/assets/site.css')}">
<link rel="stylesheet" href="${u('/assets/blog.css')}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
${header(current)}
<main id="view">
${fixBase(body)}
</main>
${leadAndFooter()}
</body>
</html>
`;
}

const isNews = p => !p.img || p.cat === LEFT;
const card = p => `<a class="post-card${isNews(p) ? ' news' : ''}" href="/${p.id}/" data-cat="${esc(p.cat)}">${isNews(p) ? '' : `<img src="/img/${p.img}" alt="" loading="lazy" style="object-position:${esc(p.pos)}">`}<div class="news-top"><span>${esc(p.kind)} · ${esc(p.cat)}</span></div><div class="cap"><h3>${esc(p.title)}</h3><p>${esc(p.ex)}</p><div class="card-foot"><span class="go">${p.kind === 'Notícia' ? 'Ler notícia' : 'Ler guia'} →</span><b>${fmtDate(p.date)}</b></div></div></a>`;

// ---------- home ----------
function home(posts) {
  const [f, ...rest] = posts;
  const cats = ['Todos', ...new Set(posts.map(p => p.cat))];
  const body = `<section class="hero blog-hero" id="blog">
  <picture class="hero-picture active"><img class="hero-image" src="/img/hero-casa-fort-peruibe-desktop-03-1920.webp" srcset="/img/hero-casa-fort-peruibe-desktop-03-960.webp 960w, /img/hero-casa-fort-peruibe-desktop-03-1920.webp 1920w" sizes="100vw" width="1920" height="1080" alt="Vista do Condomínio CASA FORT Peruíbe próximo à praia" style="object-position:66% center" fetchpriority="high"></picture>
  <div class="hero-content"><div class="hero-slide-content">
   <p class="eyebrow light">Blog CASA FORT</p>
   <h1><span class="hero-title-main">Seu apto na praia,</span><span class="hero-title-support">passo a passo.</span><span class="hero-tagline">Dicas, novidades do programa e tudo sobre o Condomínio CASA FORT Peruíbe I para você tomar sua decisão com segurança.</span></h1>
  </div><a class="button primary" href="#todos">Ver todos os posts</a></div>
 </section>
 <section class="steps-section featured">
  <a class="steps-visual" href="/${f.id}/"><img src="/img/${f.img || 'hero-peruibe.webp'}" alt="" style="object-position:${esc(f.pos)}"><div class="steps-visual-copy"><p class="eyebrow light">Em destaque · ${esc(f.cat)}</p><h2>${esc(f.title)}</h2><p>${esc(f.ex)}</p><span class="button primary">Ler post</span></div></a>
  <div class="steps-list"><p class="list-title">Últimos posts</p>
   ${rest.slice(0, 4).map((p, i) => `<a class="step-link" href="/${p.id}/"><span>0${i + 1}</span><div><h3>${esc(p.title)}</h3><p>${esc(p.ex)}</p><small>${esc(p.cat)} · ${fmtDate(p.date)}</small></div></a>`).join('')}
  </div>
 </section>
 <div class="blog-filter-band"><div class="blog-filter" role="group" aria-label="Filtrar posts por assunto">${cats.map((c, i) => `<button type="button" data-filter="${esc(c)}" aria-pressed="${i === 0}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(c)}</button>`).join('')}</div></div>
 <section class="posts-section" id="todos">
  <div class="posts-head"><div><p class="eyebrow" id="posts-eyebrow">Todos os assuntos</p><h2 id="posts-title">Todos os posts</h2></div><p>Notícias e guias sobre o Programa Habitacional CASA FORT, o Núcleo Peruíbe e o Núcleo Leste SP.</p></div>
  <div class="posts-grid">${posts.map(card).join('')}</div>
 </section>`;
  return page({
    title: 'Blog CASA FORT | Cooperativa habitacional e apê na praia',
    desc: 'Notícias e guias sobre cooperativa habitacional, o Programa Habitacional CASA FORT, o Núcleo Peruíbe e a Zona Leste de São Paulo.',
    canonical: SITE + '/', current: true, body,
    ld: { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog CASA FORT', url: SITE + '/', inLanguage: 'pt-BR', publisher: { '@type': 'Organization', name: 'CASA FORT Cooperativa Habitacional', url: MAIN + '/', logo: SITE + '/img/logo-casa-fort.png' }, blogPost: posts.map(p => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}/${p.id}/`, datePublished: p.date })) }
  });
}

// ---------- post ----------
function postPage(p, posts) {
  const url = `${SITE}/${p.id}/`;
  const faq = p.faq.length ? `<h2>Perguntas frequentes</h2><div class="faq-list post-faq">${p.faq.map(q => `<details class="faq-item"><summary class="faq-question">${esc(q[0])}<span aria-hidden="true">+</span></summary><p class="faq-answer">${esc(q[1])}</p></details>`).join('')}</div>` : '';
  const src = p.src.length ? `<div class="sources"><strong>Fontes</strong><ul>${p.src.map(s => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer nofollow">${esc(s[0])}</a></li>`).join('')}</ul></div>` : '';
  // "Leia também": primeiro do mesmo núcleo, depois os demais, na ordem da home
  const others = posts.filter(x => x.id !== p.id);
  const rel = [...others.filter(x => x.cat === p.cat), ...others.filter(x => x.cat !== p.cat)].slice(0, 3);
  const hero = p.img || 'hero-peruibe.webp';
  const body = `<section class="hero post-hero blog-hero">
  <picture class="hero-picture active"><img class="hero-image" src="/img/${hero}" alt="" style="object-position:${esc(p.pos)}" fetchpriority="high"></picture>
  <div class="hero-content"><div class="hero-slide-content">
   <p class="crumb"><a href="/">Blog</a><span aria-hidden="true">/</span>${esc(p.cat)}</p>
   <h1><span class="hero-title-main">${esc(p.title)}</span></h1>
   <p class="post-meta"><span><b><time datetime="${p.date}">${fmtDate(p.date)}</time></b></span><span>${p.min} min de leitura</span><span>Equipe CASA FORT</span></p>
  </div></div>
 </section>
 <section class="article-section"><div class="article-layout">
  <article class="article">${p.body}${faq}${src}
   <div class="share"><a class="button dark" href="/">← Voltar para o blog</a></div>
  </article>
  <aside class="article-aside"><div class="aside-box"><p class="eyebrow light">Ainda tem dúvidas?</p><h3>Fale com um orientador <span>sem compromisso.</span></h3><p>Conheça o programa, tire suas dúvidas e entenda como participar.</p><a class="button primary" href="#cadastro">Quero receber informações</a><span class="phone">Interessados: (11) 2234-4411</span></div></aside>
 </div></section>
 <section class="related"><div class="posts-head"><div><p class="eyebrow">Continue lendo</p><h2>Leia também</h2></div></div><div class="posts-grid">${rel.map(card).join('')}</div></section>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, datePublished: p.date, dateModified: p.updated || p.date, inLanguage: 'pt-BR', image: `${SITE}/img/${hero}`, mainEntityOfPage: url, keywords: p.kw, author: { '@type': 'Organization', name: 'Equipe CASA FORT', url: MAIN + '/' }, publisher: { '@type': 'Organization', name: 'CASA FORT Cooperativa Habitacional', url: MAIN + '/', logo: { '@type': 'ImageObject', url: SITE + '/img/logo-casa-fort.png' } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: p.title, item: url }] }
  ];
  if (p.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) });
  return page({ title: p.seo, desc: p.desc, canonical: url, image: hero, type: 'article', ld, body });
}

// ---------- build ----------
const posts = order(readPosts());
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src/site.css'), path.join(OUT, 'assets/site.css'));
fs.copyFileSync(path.join(ROOT, 'src/blog.css'), path.join(OUT, 'assets/blog.css'));
fs.copyFileSync(path.join(ROOT, 'src/blog.js'), path.join(OUT, 'assets/blog.js'));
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
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
const byDate = [...posts].sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Blog CASA FORT</title><link>${SITE}/</link><description>Notícias e guias da CASA FORT Cooperativa Habitacional</description><language>pt-br</language>
${byDate.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/${p.id}/</link><guid>${SITE}/${p.id}/</guid><pubDate>${new Date(p.date + 'T12:00:00-03:00').toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`).join('\n')}
</channel></rss>
`);
if (!BASE) fs.writeFileSync(path.join(OUT, 'CNAME'), 'blog.casafortsp.com.br\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`OK: ${posts.length} posts gerados em _site/ (BASE_PATH="${BASE}")`);
