(() => {
  const nav = document.querySelector('.topnav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      burger.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      menu.hidden = open;
      nav.classList.toggle('menu-open', !open);
    });
  }

  // dropdowns: click/keyboard support (hover handled in CSS)
  document.querySelectorAll('.nav-group').forEach(group => {
    const btn = group.querySelector('.nav-trigger');
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = !group.classList.contains('open');
      document.querySelectorAll('.nav-group.open').forEach(g => { g.classList.remove('open'); g.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false'); });
      group.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', () => document.querySelectorAll('.nav-group.open').forEach(g => g.classList.remove('open')));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.nav-group.open').forEach(g => g.classList.remove('open'));
    closeLightbox();
  });

  // reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('in'));

  // lightbox for bookshelf
  const lb = document.getElementById('lightbox');
  const lbImg = lb && lb.querySelector('img');
  function closeLightbox() { if (lb && !lb.hidden) { lb.hidden = true; document.body.style.overflow = ''; } }
  document.querySelectorAll('[data-lightbox]').forEach(btn => {
    btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
      lb.hidden = false; document.body.style.overflow = 'hidden';
      lb.querySelector('.lightbox-close').focus();
    });
  });
  if (lb) lb.addEventListener('click', closeLightbox);
})();

// blog filters
(() => {
  const btns = document.querySelectorAll('.post-filters .filter');
  if (!btns.length) return;
  const sections = document.querySelectorAll('.post-section');
  btns.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    btns.forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    sections.forEach(s => {
      s.hidden = f !== 'all' && s.dataset.section !== f;
      if (!s.hidden) s.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    });
    const first = [...sections].find(s => !s.hidden);
    if (f !== 'all' && first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
})();

// portfolio search on the home page
(() => {
  const data = document.getElementById('finder-data');
  if (!data) return;
  const items = JSON.parse(data.textContent);
  const box = document.querySelector('.finder');
  const input = box.querySelector('input');
  const list = box.querySelector('.finder-results');
  const meta = box.querySelector('.finder-meta');
  const tabs = [...box.querySelectorAll('.finder-tabs button')];
  let kind = 'all';
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mark = (s, words) => {
    if (!words.length) return esc(s);
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    return s.split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
  };
  const render = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    const hits = items
      .filter(i => kind === 'all' || i.k === kind)
      .map(i => {
        const t = i.t.toLowerCase(), all = (i.t + ' ' + i.d + ' ' + i.x + ' ' + i.k).toLowerCase();
        const score = words.every(w => all.includes(w)) ? words.reduce((n, w) => n + (t.includes(w) ? 2 : 1), 1) : 0;
        return { i, score };
      })
      .filter(h => h.score).sort((a, b) => b.score - a.score).map(h => h.i);
    meta.textContent = hits.length + (hits.length === 1 ? ' result' : ' results');
    list.innerHTML = hits.map(i => `<li><a href="${esc(i.u)}"><span class="k">${i.k}</span><span class="t">${mark(i.t, words)}</span><span class="arr" aria-hidden="true">→</span><span class="d">${mark(i.d, words)}</span></a></li>`).join('')
      || '<li class="finder-empty">Nothing matches that. Try “retrieval”, “finance” or “evals”, or switch tabs.</li>';
    list.scrollTop = 0;
  };
  const open = () => { const a = list.querySelector('a'); if (a) a.click(); };
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  box.querySelector('.clear').addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  box.querySelector('.go').addEventListener('click', open);
  tabs.forEach(b => b.addEventListener('click', () => {
    kind = b.dataset.k;
    tabs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
})();

// hero: pages drifting up the two walls of a room
(() => {
  const cv = document.querySelector('.hero canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, seed = 7, visible = true;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pages = Array.from({ length: 64 }, (_, n) => ({ side: n % 2 ? 1 : -1, x: .04 + rnd() * .9, y: rnd(), v: .006 + rnd() * .012, a: .12 + rnd() * .6 }));
  const size = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const draw = t => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.28)';
    const floor = H * .74;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, 108);
    ctx.moveTo(W / 2, floor); ctx.lineTo(0, floor + W * .17); ctx.moveTo(W / 2, floor); ctx.lineTo(W, floor + W * .17); ctx.stroke();
    const clear = W < 900 ? .8 : .5;
    for (const p of pages) {
      const near = clear + p.x * (1 - clear), w = 9 + near * 12, h = w * 1.35;
      const y = ((p.y - t * p.v) % 1 + 1) % 1;
      const top = floor + near * W * .085 - h;
      ctx.save();
      ctx.transform(1, -p.side * -.34, 0, 1, W / 2 + p.side * near * W / 2, y * top);
      ctx.globalAlpha = (W < 900 ? .35 : 1) * p.a * Math.min(1, y * 6, (1 - y) * 6);
      ctx.strokeStyle = '#fff'; ctx.strokeRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (let l = 0; l < 4; l++) ctx.fillRect(2, 3 + l * h / 5, (w - 4) * (l === 3 ? .5 : 1), 1);
      ctx.restore();
    }
  };
  size(); draw(0);
  addEventListener('resize', () => { size(); draw(performance.now() / 1000); });
  if (still) return;
  new IntersectionObserver(e => { const was = visible; visible = e[0].isIntersecting; if (visible && !was) requestAnimationFrame(loop); }).observe(cv);
  const loop = now => { draw(now / 1000); if (visible) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();

// home: the training and architecture drawings play once when they come into view
(() => {
  const figs = document.querySelectorAll('.build');
  if (!figs.length || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.replace('wait', 'play');
    io.unobserve(en.target);
  }), { threshold: .4 });
  figs.forEach(f => { f.classList.add('wait'); io.observe(f); });
})();
