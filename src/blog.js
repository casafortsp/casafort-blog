// Blog CASA FORT: menu, filtro da home, voltar ao topo e formulário (abre o WhatsApp).
(() => {
  const $ = s => document.querySelector(s);
  const nav = $('#main-nav'), mb = $('#menu-button');
  mb.addEventListener('click', () => { const o = !nav.classList.contains('open'); nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });

  const btt = $('#back-to-top');
  addEventListener('scroll', () => btt.classList.toggle('visible', scrollY > 600), { passive: true });
  btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#cadastro"],a[href="#todos"]');
    if (!a) return;
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
  });

  // filtro por assunto na home
  const filter = $('.blog-filter');
  if (filter) filter.addEventListener('click', e => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    const cat = b.dataset.filter;
    filter.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
    let n = 0;
    document.querySelectorAll('#todos .post-card').forEach(c => { const show = cat === 'Todos' || c.dataset.cat === cat; c.hidden = !show; if (show) n++; });
    $('#posts-eyebrow').textContent = cat === 'Todos' ? 'Todos os assuntos' : cat;
    $('#posts-title').textContent = cat === 'Todos' ? 'Todos os posts' : cat;
  });

  // cadastro: abre conversa no WhatsApp com os dados preenchidos
  const form = $('#lead-form'), ok = $('#lead-ok');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.name.value.trim(), phone = form.whatsapp.value.trim();
    const msg = t => { ok.textContent = t; ok.hidden = false; };
    if (!name || phone.replace(/\D/g, '').length < 10) return msg('Preencha seu nome e um telefone com DDD.');
    if (!form.consent.checked) return msg('Marque a autorização de contato para continuar.');
    const text = `Olá! Vim pelo blog da CASA FORT e quero receber informações. Nome: ${name}. Telefone: ${phone}.`;
    window.open('https://api.whatsapp.com/send/?phone=551122344411&text=' + encodeURIComponent(text), '_blank', 'noopener');
    msg('Abrimos o WhatsApp para você falar com a equipe da CASA FORT.');
  });
})();
