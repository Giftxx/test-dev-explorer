/* Test Dev Explorer engine.
   A lesson file calls TDX.add({...}); see lessons/b1-16.js for the full shape:
   id, title, sub, steps[4] {t, p, kv, mis, q:{q,o,a,w}}, view [w,h], cap,
   draw(api) -> svg string, before(api,k), play(api,k) async, step(api,k) (cards),
   lab {name, run, enter(api), run(api) async, side(api) -> html}, css. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const BOOKS = window.TDX_BOOKS, READY = window.TDX_READY, PATH = window.TDX_PATH, ORDER = PATH.flatMap(s => s.ids);
const titleOf = id => { const [b, n] = id.slice(1).split('-').map(Number); return BOOKS[b - 1].l[n - 1]; };
const stageOf = id => PATH.find(s => s.ids.includes(id));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const speed = () => +$('#spd').value;

let L = null, run = 0, playing = false, want = null;
const S = {mode: 'step', step: 0, done: [], book: -1};
const store = {
  get: id => { try { return JSON.parse(localStorage.getItem('tdx:' + id) || '[]'); } catch (e) { return []; } },
  set: (id, v) => { try { localStorage.setItem('tdx:' + id, JSON.stringify(v)); } catch (e) {} }
};
// legacy progress from the single-file sample
try { const old = JSON.parse(localStorage.getItem('tdx16') || 'null'); if (old && !localStorage.getItem('tdx:b1-16')) store.set('b1-16', old.done || []); } catch (e) {}

/* ---------- isometric helpers ---------- */
function iso(K, OX, OY, ZK = 0.72) {
  const CX = K * 0.866, CY = K * 0.5, CZ = K * ZK, f = v => v.toFixed(1);
  const P = (x, y, z = 0) => [OX + (x - y) * CX, OY + (x + y) * CY - z * CZ];
  const pts = a => a.map(p => P(...p).map(f).join(',')).join(' ');
  const poly = (a, c = '') => `<polygon class="${c}" points="${pts(a)}"/>`;
  const box = (x, y, z, w, d, h, c = '') =>
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], 'fl ' + c) +
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], 'fr ' + c) +
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], 'ft ' + c);
  const fy = (yF, x0, x1, z0, z1, c) => poly([[x0, yF, z0], [x1, yF, z0], [x1, yF, z1], [x0, yF, z1]], c);
  const fx = (xF, y0, y1, z0, z1, c) => poly([[xF, y0, z0], [xF, y1, z0], [xF, y1, z1], [xF, y0, z1]], c);
  const top = (z, x0, x1, y0, y1, c) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c);
  const text = (x, y, z, s, c = '', dy = 0) => { const [a, b] = P(x, y, z); return `<text class="${c}" x="${f(a)}" y="${f(b + dy)}" text-anchor="middle">${esc(s)}</text>`; };
  const line = (a, b, c = '') => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line class="${c}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`; };
  const path = (a, c = '') => `<polyline class="${c}" points="${pts(a)}"/>`;
  const grid = (x0, x1, y0, y1, step = 2) => {
    let g = '';
    for (let k = x0; k <= x1; k += step) g += line([k, y0], [k, y1], 'gl');
    for (let k = y0; k <= y1; k += step) g += line([x0, k], [x1, k], 'gl');
    return `<g>${g}</g>`;
  };
  /* ---- real-looking parts (fixed real colours, same in light and dark mode) ---- */
  const dk = (hex, k) => '#' + hex.slice(1).match(/../g).map(h => Math.round(parseInt(h, 16) * k).toString(16).padStart(2, '0')).join('');
  const face = (a, col) => `<polygon points="${pts(a)}" style="fill:${col};stroke:#00000055;stroke-width:.5"/>`;
  // a solid box with real colours: left face darker, right face a little darker, top as given
  const cbox = (x, y, z, w, d, h, col) =>
    face([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], dk(col, .62)) +
    face([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], dk(col, .8)) +
    face([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], col);
  const g = (o, inner) => `<g class="part ${o.c || ''}"${o.id ? ` id="${o.id}"` : ''}>${inner}</g>`;
  const mark = (x, y, z, s, fs, col) => { if (!s) return ''; const [a, b] = P(x, y, z); return `<text x="${f(a)}" y="${f(b + fs * .35)}" text-anchor="middle" style="font:700 ${fs}px var(--mono);fill:${col};paint-order:normal;stroke:none">${esc(s)}</text>`; };
  /** SMD chip resistor: black body, tinned end caps, white value code on top (e.g. '221' = 220 Ω). along 'x' or 'y'. */
  const smdR = (x, y, z = 0, code = '', o = {}) => {
    const L = o.L || 1.6, W = o.W || .8, H = o.H || .3, cap = L * .17, ax = o.along !== 'y';
    const [w, d] = ax ? [L, W] : [W, L];
    const seg = (t0, t1, col) => ax ? cbox(x + t0, y, z, t1 - t0, d, H, col) : cbox(x, y + t0, z, w, t1 - t0, H, col);
    return g(o, seg(0, cap, '#c9ced6') + seg(cap, L - cap, '#1c1c1e') + seg(L - cap, L, '#c9ced6') + mark(x + w / 2, y + d / 2, z + H, code, o.fs || 7.5, '#f2f2f2'));
  };
  /** SMD ceramic capacitor (MLCC): tan/brown body, silver ends, no marking (real MLCCs are unmarked). */
  const mlcc = (x, y, z = 0, o = {}) => {
    const L = o.L || 1.4, W = o.W || .75, H = o.H || .6, cap = L * .2, ax = o.along !== 'y';
    const [w, d] = ax ? [L, W] : [W, L];
    const seg = (t0, t1, col) => ax ? cbox(x + t0, y, z, t1 - t0, d, H, col) : cbox(x, y + t0, z, w, t1 - t0, H, col);
    return g(o, seg(0, cap, '#c9ced6') + seg(cap, L - cap, o.body || '#b08458') + seg(L - cap, L, '#c9ced6'));
  };
  const BAND = {black: '#151515', brown: '#7b4a22', red: '#d22f2a', orange: '#ee7d22', yellow: '#f2d02f', green: '#2f9d4b', blue: '#2e6fd8', violet: '#8a4fc6', grey: '#8e8e8e', white: '#f4f4f4', gold: '#c9a23a', silver: '#c4c6ca'};
  const DIG = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  /** Colour bands for a value in ohms: 4-band (2 digits + multiplier + tolerance) or 5-band with three digits. */
  const bandsFor = (ohms, tol = 'gold', five = false) => {
    const n = five ? 3 : 2; let e = Math.floor(Math.log10(ohms)) - (n - 1); let m = Math.round(ohms / 10 ** e);
    if (m >= 10 ** n) { m /= 10; e += 1; }
    const ds = String(m).padStart(n, '0').split('').map(c => DIG[+c]);
    const mult = e >= 0 ? DIG[e] : e === -1 ? 'gold' : 'silver';
    return [...ds, mult, tol];
  };
  /** Through-hole (axial) resistor: beige body (blue for 1 % metal film), real colour bands, tinned leads to z=0. */
  const axialR = (x, y, z = .45, bands = ['red', 'red', 'brown', 'gold'], o = {}) => {
    const L = o.L || 2.4, D = o.D || .7, lead = o.lead ?? .9, ax = o.along !== 'y', body = o.body || (bands.length > 4 ? '#7fa8d8' : '#dcc596');
    const at = (t, zz = z) => P(...(ax ? [x + t, y] : [x, y + t]), zz).map(f);
    const px = D * K * .95, seg = (t0, t1, col, w, dy = 0, extra = '') => { const [a, b] = at(t0), [c, d] = at(t1); return `<line x1="${a}" y1="${+b + dy}" x2="${c}" y2="${+d + dy}" style="stroke:${col};stroke-width:${w.toFixed(1)};${extra}"/>`; };
    const leg = (t, t2) => `<polyline points="${[at(t, 0), at(t), at(t2)].map(q => q.join(',')).join(' ')}" style="fill:none;stroke:#b4b9c0;stroke-width:${Math.max(1.6, K * .07).toFixed(1)};stroke-linecap:round;stroke-linejoin:round"/>`;
    const pos = bands.length > 4 ? [.2, .32, .44, .56, .8] : [.24, .36, .48, .78], bw = L * .075;
    return g(o, leg(-lead, .1) + leg(L + lead, L - .1)
      + seg(.12 * L, .88 * L, dk(body, .78), px, 1.2, 'stroke-linecap:round')                       // shadow side
      + seg(.1 * L, .9 * L, body, px * .92, 0, 'stroke-linecap:round')                             // body
      + seg(0.02 * L, .2 * L, body, px * 1.08, 0, 'stroke-linecap:round') + seg(.8 * L, .98 * L, body, px * 1.08, 0, 'stroke-linecap:round') // bulging end caps
      + bands.map((c, i) => seg(L * pos[i], L * pos[i] + bw, BAND[c] || c, px * (pos[i] < .21 || pos[i] > .79 ? 1.06 : .92))).join('')
      + seg(.08 * L, .92 * L, '#ffffff', px * .18, -px * .24, 'stroke-linecap:round;opacity:.45'));  // shine
  };
  /** IC package: black body, light leads on two (SOIC) or four (QFP) sides, pin-1 dot, white marking. */
  const ic = (x, y, w, d, label = '', o = {}) => {
    const z = o.z || 0, H = o.H || .45, n = o.pins ?? 4, sides = o.quad ? 4 : 2, pl = o.pl || .35, pw = Math.min(w, d) / (n * 2.2);
    let pins = '';
    for (let i = 0; i < n; i++) {
      const tx = x + w * (i + .5) / n - pw / 2, ty = y + d * (i + .5) / n - pw / 2;
      pins += cbox(tx, y + d, z, pw, pl, H * .25, '#c3c7cd') + cbox(tx, y - pl, z, pw, pl, H * .25, '#c3c7cd');
      if (sides === 4) pins += cbox(x - pl, ty, z, pl, pw, H * .25, '#c3c7cd') + cbox(x + w, ty, z, pl, pw, H * .25, '#c3c7cd');
    }
    const [dx, dy] = P(x + Math.min(w, d) * .2, y + Math.min(w, d) * .2, z + H);
    return g(o, pins + cbox(x, y, z, w, d, H, '#202124') + `<ellipse cx="${f(dx)}" cy="${f(dy)}" rx="2.4" ry="1.4" style="fill:#d9d9d9"/>` + mark(x + w / 2, y + d / 2, z + H, label, o.fs || 9, '#e8e8e8'));
  };
  return {P, pts, poly, box, fy, fx, top, text, line, path, grid, cbox, smdR, mlcc, axialR, ic, bandsFor, BAND};
}

/* ---------- api handed to lessons ---------- */
const api = {
  esc, md, iso,
  get svg() { return $('#scene'); },
  q: s => $('#scene').querySelector(s),
  qa: s => [...$('#scene').querySelectorAll(s)],
  get speed() { return speed(); },
  sleep(ms) { const r = run; return new Promise((ok, no) => setTimeout(() => r === run ? ok() : no('stop'), ms / speed())); },
  tween(ms, fn) {
    const r = run, dur = ms / speed(), t0 = performance.now();
    if (reduced()) { fn(1, 1); return Promise.resolve(); }
    return new Promise((ok, no) => {
      const f = now => {
        if (r !== run) return no('stop');
        const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        fn(e, k); k < 1 ? requestAnimationFrame(f) : ok();
      };
      requestAnimationFrame(f);
    });
  },
  at(el, [x, y]) { if (typeof el === 'string') el = api.q(el); el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); },
  // move an element along screen points at a steady pace (ms optional)
  along(el, pts, ms, linear) {
    if (typeof el === 'string') el = api.q(el);
    const seg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    const pointAt = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; };
    if (!tot) { api.at(el, pts[0]); return Promise.resolve(); }
    return api.tween(ms ?? Math.max(380, tot * 2.4), (e, k) => api.at(el, pointAt((linear ? k : e) * tot)));
  },
  chip(x, y, text, cls = '') {
    const c = $('#chip');
    if (x == null) { c.setAttribute('opacity', 0); return; }
    c.setAttribute('class', cls);
    const t = c.querySelector('text'); t.textContent = text;
    const w = t.getComputedTextLength() + 24, vb = api.svg.viewBox.baseVal;
    c.querySelector('rect').setAttribute('width', w); t.setAttribute('x', 12);
    c.setAttribute('transform', `translate(${Math.max(4, Math.min(vb.width - w - 4, x)).toFixed(1)},${(y - 14).toFixed(1)})`);
    c.setAttribute('opacity', 1);
  },
  pan(x) { // keep x (svg units) in view when the stage scrolls on phones
    const st = $('.stage');
    if (st.scrollWidth > st.clientWidth + 4) st.scrollTo({left: x / api.svg.viewBox.baseVal.width * st.scrollWidth - st.clientWidth / 2, behavior: 'smooth'});
  },
  cardA(title, hint, html) { $('#aT').textContent = title; $('#aH').textContent = hint || ''; if (html != null) $('#aB').innerHTML = html; return $('#aB'); },
  cardB(title, hint, html) { $('#bT').textContent = title; $('#bH').textContent = hint || ''; if (html != null) $('#bB').innerHTML = html; return $('#bB'); },
  get A() { return $('#aB'); }, get B() { return $('#bB'); },
  res: (t, c) => `<span class="res ${c}">${esc(t)}</span>`,
  log(cells, cls) { // append a row to a .log table inside card B
    const tb = $('#bB tbody'); if (!tb) return;
    tb.querySelector('.empty')?.remove();
    const tr = document.createElement('tr'); tr.className = 'new ' + (cls || '');
    tr.innerHTML = cells.map(c => `<td>${c}</td>`).join('');
    tb.appendChild(tr); const box = tb.closest('.mes'); if (box) box.scrollTop = box.scrollHeight;
  },
  logTable(cols, empty) { return `<div class="mes"><table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody><tr class="empty"><td colspan="${cols.length}">${esc(empty)}</td></tr></tbody></table></div>`; },
  side(html) { const el = $('#labside'); if (el) el.innerHTML = html; },
  setRunLabel(t) { if (S.mode === 'lab' && !playing) $('#plabel').textContent = t; },
  get mode() { return S.mode; }, get step() { return S.step; }
};
window.TDX = {
  add(l) { lessons[l.id] = l; if (want === l.id) open(l.id); },
  audio(id, map) { AUD[id] = map; renderVoiceBtn(); },
  api
};
const lessons = {}, AUD = {};

/* ---------- lesson loading ---------- */
function open(id) {
  if (!READY.includes(id)) id = READY[0];
  want = id; try { localStorage.setItem('tdx:last', id); } catch (e) {}
  if (!lessons[id]) {
    $('#where').textContent = 'กำลังโหลดบทเรียน…';
    const a = document.createElement('script'); a.src = `audio/${id}/map.js`; a.onerror = () => a.remove(); document.head.appendChild(a);
    const s = document.createElement('script'); s.src = `lessons/${id}.js`; s.onerror = () => { $('#where').textContent = 'โหลดบทเรียนไม่ได้'; };
    document.head.appendChild(s); return;
  }
  stopRun();
  L = lessons[id];
  const [b, n] = id.slice(1).split('-').map(Number);
  if (S.book >= 0) S.book = b - 1;
  S.step = 0; S.mode = 'step'; S.done = store.get(id);
  $('#where').textContent = S.book < 0 ? `บทที่ ${ORDER.indexOf(id) + 1} / ${ORDER.length} · ${stageOf(id).t}` : `กำลังเรียน · ${n} / ${BOOKS[S.book].l.length}`;
  document.body.classList.remove('navopen');
  $('#ltitle').textContent = L.title;
  $('#cap').textContent = L.cap || '';
  $('#cap').hidden = !L.cap;
  document.title = L.title + ' · Test Dev Explorer';
  let st = $('#lesson-css'); if (!st) { st = document.createElement('style'); st.id = 'lesson-css'; document.head.appendChild(st); }
  st.textContent = L.css || '';
  const [w, h] = L.view || [1040, 610];
  const svg = $('#scene'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.aspectRatio = `${w}/${h}`; svg.style.setProperty('--ar', w / h);
  svg.setAttribute('aria-label', L.alt || L.title);
  svg.innerHTML = L.draw(api) + '<g id="chip" opacity="0"><rect rx="5" height="28"/><text y="19"></text></g>';
  $('#seg').hidden = !L.lab;
  if (L.lab) $('#mLab').textContent = 'ลองเอง';
  setModeUI();
  L.init?.(api);
  renderNav(); goStep(0, false);
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
}

/* ---------- step mode ---------- */
function stopRun() { run++; playing = false; setPlay(); hush(); }

/* ---------- teacher: script under the scene, read aloud with the device's own Thai voice (free, offline) ---------- */
// Test browsers (navigator.webdriver) stay silent so checks never talk over the learner.
const MUTE = navigator.webdriver || /mute/.test(location.search); // test runs open index.html?mute
const V = {on: !MUTE && localStorage.getItem('tdx:voice') !== '0', voice: null, ok: 'speechSynthesis' in window && !MUTE};
function pickVoice() {
  if (!V.ok) return;
  const vs = speechSynthesis.getVoices().filter(v => /^th/i.test(v.lang));
  V.voice = vs.find(v => /premwadee|narisa|niwat|kanya/i.test(v.name)) || vs[0] || null;
  renderVoiceBtn();
}
if (V.ok) { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); }
// Speech queued by an earlier page keeps talking after a reload: clear it on load and when leaving.
if (V.ok) speechSynthesis.cancel();
addEventListener('pagehide', () => hush());
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stopRun(); });
function hush() { V.audio?.pause(); if (V.ok) speechSynthesis.cancel(); document.querySelectorAll('#teach li.now').forEach(e => e.classList.remove('now')); }
const spoken = t => t.replace(/<[^>]+>/g, '').replace(/\*\*|`/g, '').replace(/×/g, ' คูณ ').replace(/≈/g, ' ประมาณ ').replace(/≤/g, ' ไม่เกิน ').replace(/≥/g, ' อย่างน้อย ').replace(/→/g, ' ไปที่ ');
const hasFiles = () => !!(L && AUD[L.id]);
const canSpeak = () => V.on && (hasFiles() || (V.ok && V.voice));
function playFile(src, r) {
  return new Promise((ok, no) => {
    const a = V.audio || (V.audio = new Audio());
    let tm;
    const done = () => { clearTimeout(tm); a.onended = a.onerror = null; r === run ? ok() : no('stop'); };
    a.onended = a.onerror = done;
    a.src = src; a.playbackRate = speed();
    tm = setTimeout(done, 90000);
    a.play().catch(done);
  });
}
function speakOne(t, r) {
  const f = !MUTE && AUD[L.id]?.[t];
  if (f) return playFile(`audio/${f}`, r);
  if (!(V.ok && V.voice)) return Promise.resolve();
  return new Promise((ok, no) => {
    const u = new SpeechSynthesisUtterance(spoken(t));
    u.voice = V.voice; u.lang = V.voice.lang; u.rate = Math.min(1.5, Math.max(.7, speed() * .95));
    let tm;
    const done = () => { clearTimeout(tm); r === run ? ok() : no('stop'); };
    u.onend = u.onerror = done;
    tm = setTimeout(done, (3000 + t.length * 160) / speed());
    speechSynthesis.speak(u);
  });
}
// Walks the teacher's sentences: highlights each one, lets the lesson move the scene for it (L.cue), then speaks it,
// or, with the voice off, waits about as long as it takes to read it.
async function teach(lines, r) {
  const items = () => document.querySelectorAll('#teach li');
  const voice = canSpeak(), at = S.mode === 'lab' ? 'lab' : S.step;
  for (let i = 0; i < lines.length; i++) {
    if (r !== run) throw 'stop';
    if (i >= TEACH_SHOW && !MORE.open) openMore();
    items().forEach((e, j) => e.classList.toggle('now', j === i));
    try { L.cue?.(api, at, i); } catch (e) { console.error(e); }
    if (voice) await speakOne(lines[i], r);
    else await api.sleep(1200 + lines[i].length * 55);
  }
  items().forEach(e => e.classList.remove('now'));
}
/* real photos: step.photos / lab.photos = [{f: 'bench_psu.jpg', t: 'what to look at'}] (photos/CATALOG.md) */
const PH = window.TDX_PHOTOS || {};
const stepPhotos = () => (S.mode === 'lab' ? L.lab.photos : L.steps[S.step].photos) || [];
const credit = f => PH[f] ? `ภาพ: ${esc(PH[f].by)} · ${esc(PH[f].lic)}` : '';
function realHTML() {
  const ps = stepPhotos(); if (!ps.length) return '';
  return `<div class="real"><b>ของจริงหน้าตาแบบนี้</b>${ps.map((p, k) => `<figure><button class="ph" data-k="${k}" aria-label="ขยายภาพ: ${esc(p.t)}"><img src="photos/${esc(p.f)}" alt="${esc(p.t)}" loading="lazy"></button><figcaption>${md(p.t)}<small>${credit(p.f)}</small></figcaption></figure>`).join('')}</div>`;
}
function zoom(k) {
  const p = stepPhotos()[k]; if (!p) return;
  const d = document.createElement('div'); d.className = 'zoom'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', p.t);
  d.innerHTML = `<figure><img src="photos/${esc(p.f)}" alt="${esc(p.t)}"><figcaption>${md(p.t)}<small>${credit(p.f)} · แตะที่ไหนก็ได้เพื่อปิด</small></figcaption></figure>`;
  const close = () => { d.remove(); removeEventListener('keydown', esc1); };
  const esc1 = e => { if (e.key === 'Escape') close(); };
  d.onclick = close; addEventListener('keydown', esc1);
  document.body.appendChild(d);
}
const teachLines = () => S.mode === 'lab' ? (L.lab.say || []) : (L.steps[S.step].say || [L.steps[S.step].p]);
let TEACH_SHUT = localStorage.getItem('tdx:teachshut') === '1';
// The teacher's script is long: show the first sentences, keep the rest one tap away (it opens by itself when the voice reaches it).
const TEACH_SHOW = 4;
let MORE = {key: '', open: false};
function openMore() {
  MORE.open = true;
  const ol = document.querySelector('#teach ol'), b = $('#trest');
  ol?.classList.remove('fold'); b?.remove();
}
function renderTeach() {
  const lines = teachLines(), first = S.mode === 'step' && !S.done.length && !playing;
  const key = `${L.id}:${S.mode}:${S.step}`; if (MORE.key !== key) MORE = {key, open: false};
  const fold = !MORE.open && lines.length > TEACH_SHOW + 1, hidden = lines.length - TEACH_SHOW;
  $('#teach').innerHTML = `<div class="th"><b>${S.mode === 'lab' ? `ลองเอง · ${esc(L.lab.name)}` : `ครูอธิบาย ขั้นที่ ${S.step + 1}`}</b><span class="thr"><button class="vbtn" id="vbtn" aria-pressed="${V.on}"></button><button class="vbtn" id="tfold" aria-expanded="${!TEACH_SHUT}">${TEACH_SHUT ? 'แสดงคำอธิบาย' : 'ซ่อนคำอธิบาย'}</button></span></div>
    ${first ? `<p class="howto">เรียนบทนี้ยังไง: กด <b>PLAY</b> แล้วฟังครูอธิบายไปพร้อมกับดูภาพ จากนั้นลองเล่นการ์ดด้านล่าง แล้วตอบคำถามท้ายขั้นทางด้านขวา</p>` : ''}
    <div class="tb"><div class="tx"><ol class="${fold ? 'fold' : ''}">${lines.map((t, i) => `<li${i >= TEACH_SHOW ? ' class="more"' : ''}>${md(t)}</li>`).join('')}</ol>${fold ? `<button class="vbtn" id="trest" aria-expanded="false">อ่านต่ออีก ${hidden} ข้อ</button>` : ''}</div>${realHTML()}</div>`;
  $('#teach').classList.toggle('shut', TEACH_SHUT);
  renderVoiceBtn();
}
function renderVoiceBtn() {
  const b = $('#vbtn'); if (!b) return;
  const has = hasFiles() || (V.ok && V.voice);
  b.setAttribute('aria-pressed', V.on);
  b.textContent = !has ? 'เครื่องนี้ไม่มีเสียงภาษาไทย' : V.on ? 'เสียงครู: เปิด' : 'เสียงครู: ปิด';
  b.disabled = !has;
}
function setPlay() {
  $('#plabel').textContent = playing ? 'PAUSE' : S.mode === 'lab' ? (L?.lab?.run || 'เริ่ม') : 'PLAY';
  $('#pico').setAttribute('d', playing ? 'M6 4v12M14 4v12' : 'M5 3l12 7-12 7z');
}
async function goStep(k, auto = true, chain = false) {
  stopRun(); const r = run;
  S.step = k; renderSteps(); renderSide(); renderNav();
  api.chip(null);
  L.before(api, k); L.step?.(api, k);
  renderTeach();
  if (!auto) return;
  playing = true; setPlay(); renderTeach();
  try {
    for (;;) {
      await Promise.all([L.play(api, S.step), teach(teachLines(), r)]);
      if (!S.done.includes(S.step)) { S.done.push(S.step); store.set(L.id, S.done); }
      renderSteps(); renderNav();
      if (!chain || S.step >= L.steps.length - 1) break;
      await api.sleep(700);
      S.step++; renderSteps(); renderSide(); renderNav(); renderTeach(); api.chip(null); L.before(api, S.step); L.step?.(api, S.step);
    }
  } catch (e) { if (e !== 'stop') console.error(e); return; }
  if (r === run) { playing = false; setPlay(); }
}
function renderSteps() {
  const n = L.steps.length, d = j => S.done.includes(j) && j !== S.step;
  $('#steps').innerHTML = L.steps.map((s, k) => `<button data-k="${k}" title="${esc(s.t)}" aria-label="ขั้นที่ ${k + 1}: ${esc(s.t)}" class="${k === S.step ? 'on' : ''} ${d(k) ? 'ok' : ''}"><i>${d(k) ? '✓' : k + 1}</i><span>${esc(s.t)}</span></button>`).join('');
  $('#cnt').textContent = `${S.step + 1} / ${n}`;
  $('#prev').disabled = S.step === 0; $('#next').disabled = S.step === n - 1;
  $('#pnum').textContent = `${S.done.length}/${n}`; $('#pbar').style.width = S.done.length / n * 100 + '%';
}
function headHTML() {
  const [b, n] = L.id.slice(1).split('-').map(Number);
  return `<div class="blk"><div class="eyb"><span>บทที่ ${ORDER.indexOf(L.id) + 1} ในเส้นทาง</span><span class="free">${esc(stageOf(L.id).t)}</span></div><h2>${esc(L.title)}</h2><p>${md(L.sub)}</p></div>`;
}
function renderSide() {
  if (S.mode === 'lab') { $('#side').innerHTML = headHTML() + '<div id="labside"></div>'; api.side(L.lab.side ? L.lab.side(api) : ''); return; }
  const s = L.steps[S.step], last = S.step === L.steps.length - 1, nx = nextReady();
  $('#side').innerHTML = headHTML() + `<div class="blk stepc"><h3><i>${S.step + 1}</i>${esc(s.t)}</h3><p>${md(s.p)}</p></div>
    ${s.kv?.length ? `<div class="blk"><div class="kv">${s.kv.map(([a, b]) => `<div>${esc(a)}</div><div>${md(b)}</div>`).join('')}</div></div>` : ''}
    ${glossHTML(s)}
    ${s.mis?.length ? `<div class="blk miss"><h4>พลาดบ่อย</h4><ul>${s.mis.map(m => `<li>${md(m)}</li>`).join('')}</ul></div>` : ''}
    ${s.q ? `<div class="blk quiz"><h4>ลองตอบ</h4><q>${esc(s.q.q)}</q>${s.q.o.map((o, k) => `<button data-k="${k}"><i>${'ABCD'[k]}</i>${md(o)}</button>`).join('')}<div class="why">${md(s.q.w)}</div></div>` : ''}
    ${last && nx ? `<div class="blk"><a class="nextl" href="#${nx}">บทถัดไป: ${esc(titleOf(nx))} →</a></div>` : ''}`;
  $('#side .quiz')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = +b.dataset.k;
    b.classList.add(k === s.q.a ? 'right' : 'wrong');
    if (k === s.q.a) $('#side .why').classList.add('show');
  });
}
const GLOSS = [['3V3', 'ชื่อเรียกราง 3.3 โวลต์ ตัว V ทำหน้าที่เป็นจุดทศนิยม จึงอ่านว่า "สามโวลต์สาม"']];
const glossHTML = s => { const txt = JSON.stringify([s, L.sub]); const g = GLOSS.filter(([t]) => txt.includes(t)); return g.length ? `<div class="blk gloss"><h4>คำที่เจอในขั้นนี้</h4>${g.map(([t, d]) => `<p><b>${t}</b> ${d}</p>`).join('')}</div>` : ''; };
const nextReady = () => ORDER.slice(ORDER.indexOf(L.id) + 1).find(id => READY.includes(id));

/* ---------- lab mode ---------- */
function setModeUI() {
  const lab = S.mode === 'lab';
  $('#mStep').setAttribute('aria-pressed', !lab); $('#mLab').setAttribute('aria-pressed', lab);
  ['#prev', '#next', '#steps', '#cnt'].forEach(s => $(s).hidden = lab);
}
function setMode(m) {
  if (S.mode === m || !L) return;
  S.mode = m; stopRun(); setModeUI(); api.chip(null);
  if (m === 'lab') { renderSide(); L.lab.enter(api); renderTeach(); const r = run; teach(teachLines(), r).catch(() => {}); }
  else { goStep(S.step, false); }
  renderNav(); setPlay();
}
async function labRun() {
  stopRun(); const r = run; playing = true; setPlay();
  try { await L.lab.go(api); } catch (e) { if (e !== 'stop') console.error(e); return; }
  if (r === run) { playing = false; setPlay(); }
}

/* ---------- nav ---------- */
function navItem(id, num) {
  const t = titleOf(id), ready = READY.includes(id), cur = L && L.id === id;
  const done = ready ? store.get(id) : [];
  const sub = cur && S.mode === 'step' ? `<ul class="sub">${L.steps.map((s, j) => `<li data-k="${j}" class="${j === S.step ? 'on' : done.includes(j) ? 'ok' : ''}"><i>${done.includes(j) && j !== S.step ? '✓' : j + 1}</i>${esc(s.t)}</li>`).join('')}</ul>` : '';
  const note = cur ? 'กำลังเรียน' : !ready ? 'ยังไม่ทำ' : done.length ? `ทำแล้ว ${done.length}/4` : 'พร้อมเรียน';
  return `<li class="${cur ? 'cur' : ready ? '' : 'dim'}"><a href="#${id}" ${cur ? 'aria-current="page"' : ''}><span class="no">${String(num).padStart(2, '0')}</span><span><b>${esc(t)}</b><small>${note}</small></span></a>${sub}</li>`;
}
const SHUT = new Set(JSON.parse(localStorage.getItem('tdx:shut') || '[]'));
function renderNav() {
  const f = $('#find').value.trim().toLowerCase(), hit = id => !f || titleOf(id).toLowerCase().includes(f);
  if (S.book < 0) {
    $('#cname').textContent = 'เส้นทางเรียน'; $('#ccount').textContent = ORDER.length + ' บท';
    $('#les').innerHTML = PATH.map((st, k) => {
      const items = st.ids.filter(hit).map(id => navItem(id, ORDER.indexOf(id) + 1)).join('');
      const shut = !f && SHUT.has(k) && !(L && st.ids.includes(L.id));
      return items ? `<li class="stg" data-g="${k}"><button aria-expanded="${!shut}"><b>ช่วง ${k + 1} · ${esc(st.t)}</b><small>${esc(st.w)}</small></button></li>${shut ? '' : items}` : '';
    }).join('');
  } else {
    const bk = BOOKS[S.book];
    $('#cname').textContent = bk.n; $('#ccount').textContent = bk.l.length + ' บท';
    $('#les').innerHTML = bk.l.map((t, k) => `b${S.book + 1}-${k + 1}`).map((id, k) => hit(id) ? navItem(id, k + 1) : '').join('');
  }
  const cur = $('#les .cur'), box = $('#les');
  if (cur) { const d = cur.getBoundingClientRect().top - box.getBoundingClientRect().top; if (d < 0 || d > box.clientHeight - 60) box.scrollTop += d - 80; }
}

/* ---------- events ---------- */
const NAVW = matchMedia('(min-width:1261px)');
const syncNavBtn = () => $('#navbtn').setAttribute('aria-expanded', String(NAVW.matches ? !document.body.classList.contains('navhide') : document.body.classList.contains('navopen')));
if (localStorage.getItem('tdx:navhide') === '1') document.body.classList.add('navhide');
syncNavBtn();
NAVW.addEventListener('change', syncNavBtn);
$('#navbtn').addEventListener('click', () => {
  if (NAVW.matches) { const h = document.body.classList.toggle('navhide'); localStorage.setItem('tdx:navhide', h ? '1' : '0'); if (!h) renderNav(); }
  else { document.body.classList.toggle('navopen'); renderNav(); }
  syncNavBtn();
});
const syncZoom = () => { const z = document.body.classList.contains('zoomscene'); $('#zbtn').setAttribute('aria-pressed', String(z)); $('#zbtn').textContent = z ? 'ย่อให้เห็นทั้งภาพ' : 'ขยายภาพเพื่ออ่านป้าย'; };
if (localStorage.getItem('tdx:zoom') === '1') document.body.classList.add('zoomscene');
syncZoom();
const syncBig = () => { const z = document.body.classList.contains('bigscene'); $('#bbtn').setAttribute('aria-pressed', String(z)); $('#bbtn').textContent = z ? 'กลับมาแสดงแผงข้าง' : 'ขยายภาพให้ใหญ่'; };
if (localStorage.getItem('tdx:big') === '1') document.body.classList.add('bigscene');
syncBig();
$('#bbtn').addEventListener('click', () => { const z = document.body.classList.toggle('bigscene'); localStorage.setItem('tdx:big', z ? '1' : '0'); syncBig(); });
$('#zbtn').addEventListener('click', () => { const z = document.body.classList.toggle('zoomscene'); localStorage.setItem('tdx:zoom', z ? '1' : '0'); syncZoom(); $('.stage').scrollTo({left: 0}); });
$('#navshade').addEventListener('click', () => document.body.classList.remove('navopen'));
$('#find').addEventListener('input', renderNav);
$('#les').addEventListener('click', e => {
  const gb = e.target.closest('.stg button');
  if (gb) { const k = +gb.parentNode.dataset.g; SHUT.has(k) ? SHUT.delete(k) : SHUT.add(k); localStorage.setItem('tdx:shut', JSON.stringify([...SHUT])); renderNav(); return; }
  const li = e.target.closest('.sub li'); if (li) { e.preventDefault(); goStep(+li.dataset.k); return; }
  if (e.target.closest('.dim a')) { e.preventDefault(); return; }
  if (e.target.closest('a')) document.body.classList.remove('navopen');
});
$('#steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goStep(+b.dataset.k); });
$('#teach').addEventListener('click', e => {
  const ph = e.target.closest('.ph'); if (ph) { zoom(+ph.dataset.k); return; }
  if (e.target.closest('#trest')) { openMore(); return; }
  if (e.target.closest('#tfold')) { TEACH_SHUT = !TEACH_SHUT; localStorage.setItem('tdx:teachshut', TEACH_SHUT ? '1' : '0'); renderTeach(); return; }
  if (!e.target.closest('#vbtn')) return;
  V.on = !V.on; localStorage.setItem('tdx:voice', V.on ? '1' : '0'); if (!V.on) hush(); renderVoiceBtn();
});
$('#mStep').addEventListener('click', () => setMode('step'));
$('#mLab').addEventListener('click', () => setMode('lab'));
$('#play').addEventListener('click', () => {
  if (!L) return;
  if (playing) { stopRun(); return; }
  S.mode === 'lab' ? labRun() : goStep(S.step, true, true);
});
$('#prev').addEventListener('click', () => S.step > 0 && goStep(S.step - 1));
$('#next').addEventListener('click', () => S.step < L.steps.length - 1 && goStep(S.step + 1));
$('#reset').addEventListener('click', () => { if (!L) return; if (S.mode === 'lab') { stopRun(); L.lab.enter(api); renderSide(); } else goStep(0, false); });
addEventListener('keydown', e => {
  if (!L || e.target.closest('input,select,textarea')) return;
  if (e.key === ' ' && !e.target.closest('button,[role=button]')) { e.preventDefault(); $('#play').click(); }
  if (S.mode === 'step' && e.key === 'ArrowRight' && S.step < L.steps.length - 1) goStep(S.step + 1);
  if (S.mode === 'step' && e.key === 'ArrowLeft' && S.step > 0) goStep(S.step - 1);
  if (e.key === ']' || e.key === '[') {
    const i = ORDER.indexOf(L.id), pool = e.key === ']' ? ORDER.slice(i + 1) : ORDER.slice(0, i).reverse();
    const t = pool.find(id => READY.includes(id)); if (t) location.hash = t;
  }
});
addEventListener('hashchange', () => open(location.hash.slice(1)));
window.claude?.hot?.snapshot?.(() => ({id: L?.id}));
const boot = d => open((d && d.id) || location.hash.slice(1) || localStorage.getItem('tdx:last') || READY[0]);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
