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

// home hero: the search box and the RAG globe, over the same index
(() => {
  const data = document.getElementById('finder-data');
  if (!data) return;
  const items = JSON.parse(data.textContent);
  const box = document.querySelector('.finder');
  const input = box.querySelector('input');
  const list = box.querySelector('.finder-results');
  const count = box.querySelector('.finder-meta .count');
  const clear = box.querySelector('.clear');
  const tabs = [...box.querySelectorAll('.finder-tabs button')];
  const tries = [...box.querySelectorAll('.finder-suggest button')];
  const listeners = [], watchers = [];
  let kind = 'all', links = [], active = -1;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mark = (s, words) => {
    if (!words.length) return esc(s);
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    return s.split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
  };
  const hay = items.map(i => [i.t, i.d, i.x, i.k, ...(i.c || [])].join(' ').toLowerCase());
  const setActive = (i, fromKeys) => {
    if (links[active]) links[active].classList.remove('is-active');
    active = i < 0 || !links.length ? -1 : Math.min(i, links.length - 1);
    const a = links[active];
    if (a) {
      a.classList.add('is-active');
      if (fromKeys) a.scrollIntoView({ block: 'nearest' });
    }
    watchers.forEach(f => f(fromKeys && a ? +a.dataset.n : -1));
  };
  const render = () => {
    const q = input.value.trim();
    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    const matches = items.map((i, n) => words.every(w => hay[n].includes(w)));
    tabs.forEach(b => {
      const k = b.dataset.k, n = items.filter((i, j) => matches[j] && (k === 'all' || i.k === k)).length;
      b.querySelector('.ct').textContent = n;
      b.classList.toggle('empty', n === 0);
    });
    const hits = items
      .map((i, n) => {
        const t = i.t.toLowerCase();
        const ok = matches[n] && (kind === 'all' || i.k === kind);
        return { n, score: ok ? words.reduce((s, w) => s + (t.includes(w) ? 2 : 1), 1) : 0 };
      })
      .filter(h => h.score).sort((a, b) => b.score - a.score).map(h => h.n);
    count.textContent = (hits.length === 1 ? '1 result' : hits.length + ' results') + (q ? ` for “${q}”` : '');
    clear.hidden = !q;
    tries.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q.toLowerCase() === q.toLowerCase())));
    list.innerHTML = hits.map(n => { const i = items[n]; return `<li><a href="${esc(i.u)}" data-n="${n}"><span class="k">${i.k}</span><span class="t">${mark(i.t, words)}</span><span class="arr" aria-hidden="true">→</span><span class="d">${mark(i.d, words)}</span></a></li>`; }).join('')
      || `<li class="finder-empty">Nothing matches that${kind !== 'all' ? ' in this tab' : ''}. ${kind !== 'all' ? '<button type="button" data-all>Search all tabs</button> or try' : 'Try'} “retrieval”, “finance” or “evals”.</li>`;
    list.scrollTop = 0;
    links = [...list.querySelectorAll('a')];
    active = -1;
    setActive(q ? 0 : -1, false);
    const state = { hits, active: words.length > 0 || kind !== 'all' };
    listeners.forEach(f => f(state));
  };
  const open = () => { const a = links[active] || links[0]; if (a) a.click(); };
  const setKind = k => {
    kind = k;
    tabs.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === k)));
    render();
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active < 0 ? 0 : active + (e.key === 'ArrowDown' ? 1 : -1), true);
    } else if (e.key === 'Enter') { e.preventDefault(); open(); }
    else if (e.key === 'Escape') { if (input.value) { input.value = ''; render(); } else input.blur(); }
  });
  input.addEventListener('blur', () => watchers.forEach(f => f(-1)));
  clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  box.querySelector('.go').addEventListener('click', open);
  tabs.forEach(b => b.addEventListener('click', () => setKind(b.dataset.k)));
  tries.forEach(b => b.addEventListener('click', () => {
    input.value = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.q;
    render(); input.focus();
  }));
  list.addEventListener('click', e => { if (e.target.closest('[data-all]')) { setKind('all'); input.focus(); } });
  // press / anywhere to search
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  ragGlobe({
    items, list,
    onResults: f => listeners.push(f),
    onActive: f => watchers.push(f),
    search: q => { input.value = q; render(); },
  });
  render();
})();

// The globe: every searchable document is a page on the sphere, every concept a dot,
// and an arc joins each document to its concepts. All of them answer to the pointer.
function ragGlobe(engine) {
  const fig = document.querySelector('.globe');
  if (!fig) return;
  const cv = fig.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const tip = fig.querySelector('.globe-tip');
  const tipK = tip.querySelector('.k'), tipT = tip.querySelector('.t'), tipD = tip.querySelector('.d'), tipH = tip.querySelector('.hint');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GREEN = '#83FF89', TAU = Math.PI * 2;
  const { items } = engine;

  // ---- graph
  const nodes = items.map((it, n) => ({ doc: true, n, it, links: [] }));
  const edges = [], byName = new Map();
  items.forEach((it, n) => (it.c || []).forEach(name => {
    let ci = byName.get(name);
    if (ci === undefined) { ci = nodes.length; byName.set(name, ci); nodes.push({ doc: false, name, links: [] }); }
    edges.push({ a: n, b: ci });
    nodes[n].links.push(ci); nodes[ci].links.push(n);
  }));

  // ---- layout: documents on a Fibonacci sphere, concepts among their documents, then relaxed
  const norm = p => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const D = items.length, golden = Math.PI * (3 - Math.sqrt(5));
  nodes.forEach((nd, i) => {
    if (!nd.doc) return;
    const y = 1 - 2 * (i + .5) / D, r = Math.sqrt(1 - y * y), a = i * golden;
    nd.p = [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  nodes.forEach(nd => {
    if (nd.doc) return;
    const s = [(rnd() - .5) * .5, (rnd() - .5) * .5, (rnd() - .5) * .5];
    nd.links.forEach(l => { const p = nodes[l].p; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
    nd.p = norm(s);
  });
  for (let k = 0; k < 220; k++) {
    const f = nodes.map(() => [0, 0, 0]);
    for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) {
      const pa = nodes[a].p, pb = nodes[b].p;
      const dx = pa[0] - pb[0], dy = pa[1] - pb[1], dz = pa[2] - pb[2];
      const q = .0022 / (dx * dx + dy * dy + dz * dz + .004);
      f[a][0] += dx * q; f[a][1] += dy * q; f[a][2] += dz * q;
      f[b][0] -= dx * q; f[b][1] -= dy * q; f[b][2] -= dz * q;
    }
    edges.forEach(({ a, b }) => {
      const pa = nodes[a].p, pb = nodes[b].p;
      for (let j = 0; j < 3; j++) { const d = (pb[j] - pa[j]) * .03; f[a][j] += d * .25; f[b][j] -= d; }
    });
    nodes.forEach((nd, i) => { nd.p = norm([nd.p[0] + f[i][0], nd.p[1] + f[i][1], nd.p[2] + f[i][2]]); });
  }

  // arcs along the surface, lifted a little so they read as links, not grid
  const slerp = (a, b, t) => {
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const om = Math.acos(dot);
    if (om < 1e-3) return a.slice();
    const sa = Math.sin((1 - t) * om) / Math.sin(om), sb = Math.sin(t * om) / Math.sin(om);
    const lift = 1 + .035 * Math.sin(Math.PI * t) * Math.min(om, 1.6);
    return [(a[0] * sa + b[0] * sb) * lift, (a[1] * sa + b[1] * sb) * lift, (a[2] * sa + b[2] * sb) * lift];
  };
  edges.forEach(e => { e.pts = Array.from({ length: 11 }, (_, i) => slerp(nodes[e.a].p, nodes[e.b].p, i / 10)); });

  // the globe's own grid: parallels and meridians
  const grid = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = Math.sin(lat * Math.PI / 180), r = Math.cos(lat * Math.PI / 180);
    grid.push(Array.from({ length: 73 }, (_, i) => [Math.cos(i / 72 * TAU) * r, y, Math.sin(i / 72 * TAU) * r]));
  }
  for (let lon = 0; lon < 180; lon += 30) {
    const c = Math.cos(lon * Math.PI / 180), s = Math.sin(lon * Math.PI / 180);
    grid.push(Array.from({ length: 73 }, (_, i) => { const a = i / 72 * TAU; return [Math.cos(a) * c, Math.sin(a), Math.cos(a) * s]; }));
  }

  // ---- view
  let W = 0, H = 0, R = 0, CX = 0, CY = 0;
  let yaw = .4, pitch = -.32, speed = still ? 0 : .16;
  const spin = still ? 0 : .16;
  const size = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    R = Math.min(W, H) * .39; CX = W / 2; CY = H / 2;
  };
  const P = { x: 0, y: 0, z: 0, s: 1 };
  const project = (p, out = P) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
    const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
    const s = 3.4 / (3.4 - z2);
    out.x = CX + x1 * R * s; out.y = CY - y2 * R * s; out.z = z2; out.s = s;
    return out;
  };
  const scr = nodes.map(() => ({ x: 0, y: 0, z: 0, s: 1 }));

  // ---- what is lit
  let hover = -1, hits = new Set(), active = false, focus = -1, listFocus = -1, drag = null, touchy = false;
  engine.onResults(st => {
    active = st.active;
    hits = new Set(active ? st.hits : []);
    focus = active && st.hits.length ? st.hits[0] : -1;
    if (hover >= 0) setHover(-1);
  });
  engine.list.addEventListener('mouseover', e => { const a = e.target.closest('a[data-n]'); listFocus = a ? +a.dataset.n : -1; });
  engine.list.addEventListener('mouseleave', () => { listFocus = -1; });
  engine.onActive(n => { listFocus = n; });
  engine.list.addEventListener('focusin', e => { const a = e.target.closest('a[data-n]'); if (a) listFocus = +a.dataset.n; });
  engine.list.addEventListener('focusout', () => { listFocus = -1; });

  const level = i => {           // 0 dim, 1 normal, 2 lit, 3 hovered
    const spot = hover >= 0 ? hover : listFocus;
    if (spot >= 0) return i === spot ? 3 : nodes[spot].links.includes(i) ? 2 : 0;
    if (!active) return 1;
    if (hits.has(i)) return 2;
    return nodes[i].doc ? 0 : nodes[i].links.some(l => hits.has(l)) ? 1 : 0;
  };
  const edgeLevel = e => {
    const spot = hover >= 0 ? hover : listFocus;
    if (spot >= 0) return e.a === spot || e.b === spot ? 2 : 0;
    if (!active) return 1;
    return hits.has(e.a) ? 2 : 0;
  };

  // ---- drawing
  const trunc = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const label = (text, x, y, alpha) => {
    ctx.font = '500 12px Geist, "Helvetica Neue", Arial, sans-serif';
    const w = ctx.measureText(text).width + 12;
    let lx = x + 12;
    if (lx + w > W - 2) lx = x - 12 - w;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff'; ctx.fillRect(lx, y - 10, w, 20);
    ctx.fillStyle = '#0F0F0F'; ctx.fillText(text, lx + 6, y + 4);
  };
  const drawNode = (i, lv) => {
    const q = scr[i], nd = nodes[i], front = q.z > 0;
    const depth = front ? .6 + .4 * q.z : .16 + .14 * (1 + q.z);
    const a = depth * (lv === 0 ? .28 : 1);
    const lit = lv >= 2;
    ctx.globalAlpha = a;
    if (nd.doc) {
      const w = (lv === 3 ? 14 : lit ? 12 : 10) * q.s, h = w * 1.3, x = q.x - w / 2, y = q.y - h / 2;
      ctx.fillStyle = lit ? GREEN : 'rgba(255,255,255,.2)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = lit ? GREEN : '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
      ctx.fillStyle = lit ? '#0615C8' : 'rgba(255,255,255,.85)';
      for (let l = 0; l < 3; l++) ctx.fillRect(x + 2, y + 3 + l * h / 4.2, (w - 4) * (l === 2 ? .55 : 1), 1);
    } else {
      const r = (1.5 + Math.min(nd.links.length, 6) * .34) * q.s * (lv === 3 ? 1.6 : lit ? 1.25 : 1);
      ctx.fillStyle = lit ? GREEN : '#fff';
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill();
    }
    if (lv === 3) {
      ctx.globalAlpha = 1; ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(q.x, q.y, (nd.doc ? 14 : 9) * q.s, 0, TAU); ctx.stroke();
    }
  };
  const drawGrid = front => {
    ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.globalAlpha = front ? .14 : .05;
    ctx.beginPath();
    const a = { x: 0, y: 0, z: 0, s: 1 }, b = { x: 0, y: 0, z: 0, s: 1 };
    for (const line of grid) for (let i = 1; i < line.length; i++) {
      project(line[i - 1], a); project(line[i], b);
      if ((a.z + b.z > 0) === front) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    }
    ctx.stroke();
  };
  const drawEdges = front => {
    const q = { x: 0, y: 0, z: 0, s: 1 };
    for (const e of edges) {
      const mid = project(e.pts[5], q).z;
      if ((mid > 0) !== front) continue;
      const lv = edgeLevel(e);
      ctx.globalAlpha = lv === 2 ? (front ? .9 : .35) : lv === 0 ? (front ? .06 : .02) : (front ? .3 : .07);
      ctx.strokeStyle = lv === 2 ? GREEN : '#fff'; ctx.lineWidth = lv === 2 ? 1.4 : 1;
      ctx.beginPath();
      e.pts.forEach((p, i) => { project(p, q); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
      ctx.stroke();
    }
  };
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    const d = cv.width / W; ctx.setTransform(d, 0, 0, d, 0, 0);
    nodes.forEach((nd, i) => project(nd.p, scr[i]));
    const order = nodes.map((_, i) => i).sort((a, b) => scr[a].z - scr[b].z);
    const lv = nodes.map((_, i) => level(i));

    // body of the globe: a soft disc that quiets what is behind it
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(CX - R * .35, CY - R * .4, R * .1, CX, CY, R * 1.08);
    g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(.6, 'rgba(10,18,210,.55)'); g.addColorStop(1, 'rgba(5,8,107,.5)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, R * 1.035, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; ctx.stroke();

    drawGrid(false); drawEdges(false);
    order.forEach(i => { if (scr[i].z <= 0) drawNode(i, lv[i]); });
    drawGrid(true); drawEdges(true);
    order.forEach(i => { if (scr[i].z > 0) drawNode(i, lv[i]); });

    // labels: retrieved documents when searching, otherwise the pages turning past the front
    const spot = hover >= 0 ? hover : listFocus;
    const labelled = order.filter(i => nodes[i].doc && scr[i].z > 0 && i !== hover && (
      spot >= 0 ? i === spot || nodes[spot].links.includes(i) : active ? hits.has(i) : scr[i].z > .8)).slice(-5);
    labelled.forEach(i => {
      const alpha = spot >= 0 || active ? Math.min(1, .6 + scr[i].z) : Math.min(1, .35 + (scr[i].z - .8) / .2);
      label(trunc(nodes[i].it.t, 30), scr[i].x, scr[i].y, alpha);
    });
    if (spot >= 0 && !nodes[spot].doc && scr[spot].z > 0 && spot !== hover) label(nodes[spot].name, scr[spot].x, scr[spot].y, 1);
    ctx.globalAlpha = 1;
    if (hover >= 0) placeTip();
  };

  // ---- motion: drift, ease to a target, or follow the pointer
  const turnTo = (i, k) => {
    const p = nodes[i].p, rho = Math.hypot(p[0], p[2]);
    const ty = Math.atan2(-p[0], p[2]), tp = Math.max(-1, Math.min(1, Math.atan2(p[1], rho)));
    let dy = ty - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    yaw += dy * k; pitch += (tp - pitch) * k;
  };
  const step = dt => {
    if (drag) return;
    const target = listFocus >= 0 ? listFocus : focus;
    const k = still ? 1 : 1 - Math.exp(-dt * 4);
    if (target >= 0) { turnTo(target, k); speed = 0; return; }
    speed += ((hover >= 0 ? 0 : spin) - speed) * (1 - Math.exp(-dt * 2));
    yaw += speed * dt;
    if (!still) pitch += (-.32 - pitch) * (1 - Math.exp(-dt * .6));
  };

  // ---- pointer
  const pick = (mx, my) => {
    let best = -1, bd = Infinity;
    scr.forEach((q, i) => {
      if (q.z < -.15) return;
      const d = Math.hypot(q.x - mx, q.y - my);
      if (d > (nodes[i].doc ? 13 : 10) * q.s) return;
      const sc = d - q.z * 6;
      if (sc < bd) { bd = sc; best = i; }
    });
    return best;
  };
  const setHover = i => {
    hover = i;
    cv.classList.toggle('over', i >= 0);
    if (i < 0) { tip.hidden = true; return; }
    const nd = nodes[i];
    if (nd.doc) {
      tipK.textContent = nd.it.k; tipT.textContent = nd.it.t; tipD.textContent = nd.it.d;
      tipH.textContent = touchy ? 'Tap again to open →' : 'Click to open →';
    } else {
      const docs = nd.links.map(l => nodes[l].it.t);
      tipK.textContent = 'Concept';
      tipT.textContent = nd.name;
      tipD.textContent = `In ${docs.length} document${docs.length > 1 ? 's' : ''}: ${docs.slice(0, 4).join('; ')}${docs.length > 4 ? '; …' : ''}`;
      tipH.textContent = touchy ? 'Tap again to search for it' : 'Click to search for it';
    }
    tip.hidden = false;
    placeTip();
  };
  const placeTip = () => {
    const q = scr[hover], tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = q.x + 18, y = q.y - th / 2;
    if (x + tw > W) x = q.x - 18 - tw;
    x = Math.max(-40, Math.min(x, W - tw + 40));
    y = Math.max(0, Math.min(y, H - th));
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const activate = i => {
    if (i < 0) { setHover(-1); return; }
    if (touchy && hover !== i) { setHover(i); return; }
    const nd = nodes[i];
    if (nd.doc) location.assign(nd.it.u);
    else { setHover(-1); engine.search(nd.name); }
  };
  cv.addEventListener('pointerdown', e => {
    touchy = e.pointerType !== 'mouse';
    const [x, y] = at(e);
    drag = { x, y, x0: x, y0: y, moved: false, t: performance.now() };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = at(e);
    if (drag) {
      const dx = x - drag.x, dy = y - drag.y, now = performance.now();
      if (Math.abs(x - drag.x0) + Math.abs(y - drag.y0) > 4) {
        if (!drag.moved) { drag.moved = true; cv.classList.add('dragging'); setHover(-1); focus = -1; }
        yaw += dx * .008; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .006));
        speed = dx * .008 / Math.max(.008, (now - drag.t) / 1000);
      }
      drag.x = x; drag.y = y; drag.t = now;
      return;
    }
    if (e.pointerType === 'mouse') { const i = pick(x, y); if (i !== hover) setHover(i); }
  });
  const end = e => {
    const was = drag; drag = null; cv.classList.remove('dragging');
    if (!was) return;
    if (was.moved) { speed = Math.max(-2, Math.min(2, speed)); return; }
    if (e.type === 'pointerup') { const [x, y] = at(e); activate(pick(x, y)); }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse') setHover(-1); });

  // ---- run while on screen
  let visible = true, last = 0, running = false;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    step(dt); draw();
    if (visible) requestAnimationFrame(loop); else running = false;
  };
  const start = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  size();
  addEventListener('resize', () => { size(); draw(); });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }).observe(cv);
  start();
}

// home: the RAG engine diagram. A packet rides the arrows once when the diagram
// comes into view (a document into the index, then a query out to an answer);
// hovering a stage or a note traces it.
(() => {
  const fig = document.querySelector('.rag');
  if (!fig) return;
  const svg = fig.querySelector('svg');
  const notes = [...document.querySelectorAll('.rag-notes li')];
  const stages = [...svg.querySelectorAll('.st')];
  const route = JSON.parse(svg.dataset.route);
  const pkt = svg.querySelector('.pkt');
  const stage = k => svg.querySelector(`.st[data-node="${k}"]`);
  const timers = [];
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const place = s => { pkt.style.transform = `translate(${s.x}px, ${s.y}px)`; };
  const jump = s => {
    pkt.style.transition = 'none'; place(s); pkt.dataset.form = s.form;
    pkt.getBoundingClientRect();
    pkt.style.transition = '';
  };
  const unlight = () => svg.querySelectorAll('.flow.on').forEach(e => e.classList.remove('on'));

  const reset = () => {
    timers.splice(0).forEach(clearTimeout);
    fig.classList.add('run');
    svg.querySelectorAll('.in, .past, .now, .live, .on').forEach(el => el.classList.remove('in', 'past', 'now', 'live', 'on'));
    jump(route[0]);
  };
  const play = () => {
    reset();
    let t = 80;
    route.forEach((s, i) => {
      const g = s.node && stage(s.node);
      const start = t;
      if (i === 0) later(start, () => pkt.classList.add('live'));
      else if (s.jump) {
        later(start, () => { unlight(); pkt.classList.remove('live'); });
        later(start + 280, () => { jump(s); pkt.classList.add('live'); });
      } else {
        later(start, () => {
          unlight();
          pkt.dataset.form = s.form;
          if (s.e) svg.querySelector(`.flow[data-e="${s.e}"]`).classList.add('on');
          place(s);
        });
      }
      const arrive = start + (i === 0 || s.jump ? 280 : 500);
      if (g) later(arrive, () => { g.classList.remove('past'); g.classList.add('now'); });
      if (s.show) later(arrive + 120, () => svg.querySelectorAll(`[data-at="${s.show}"]`).forEach(el => el.classList.add('in')));
      t += s.ms || 760;
      if (g) later(t - 40, () => { g.classList.remove('now'); g.classList.add('past'); });
    });
    later(t, () => { unlight(); pkt.classList.remove('live'); });
    later(t + 300, () => fig.classList.remove('run'));
  };

  // hover: a stage lights its note, a note lights its stages
  const trace = k => {
    const on = k != null;
    fig.classList.toggle('trace', on);
    notes[0].parentElement.classList.toggle('trace', on);
    stages.forEach(g => g.classList.toggle('lit', g.dataset.note === k));
    notes.forEach(li => li.classList.toggle('lit', li.dataset.note === k));
  };
  [...stages, ...notes].forEach(el => {
    el.addEventListener('mouseenter', () => trace(el.dataset.note));
    el.addEventListener('mouseleave', () => trace(null));
  });

  const replay = fig.querySelector('.rag-replay');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { replay.hidden = true; return; }
  replay.addEventListener('click', play);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(en => { if (en[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 });
  io.observe(svg);
})();

// hero: pages drifting up the two walls of a room
(() => {
  const cv = document.querySelector('.hero > canvas');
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
