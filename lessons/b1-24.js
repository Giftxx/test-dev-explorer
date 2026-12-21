/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 24 yield, RTY, escape, Cpk และ GR&R
   Facts: TestBench/handbook/summary/p24_quality.py
   Real computation: FPY and final yield, RTY as the product of station FPYs, false fail / escape counts from
   limit width (normal model, sample populations), escape ppm, Cp / Cpk / expected out-of-spec share,
   and Cpk from a measured sample with measurement wobble added. */
{
/* ---------- maths ---------- */
const erf = x => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + .3275911 * a);
  return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-a * a)); };
const Phi = z => .5 * (1 + erf(z / Math.SQRT2));
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
const LSL = 3.15, USL = 3.45;
const cpk = (m, s) => ({cp: (USL - LSL) / (6 * s), cpk: Math.min(USL - m, m - LSL) / (3 * s), out: Phi((LSL - m) / s) + 1 - Phi((USL - m) / s)});
const stats = a => { const n = a.length, m = a.reduce((x, y) => x + y, 0) / n, s = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1)); return {n, m, s}; };

/* ---------- state ---------- */
const F = {n: 500, p1: 460, p2: 38};
const SNAME = ['AOI', 'AXI', 'ICT', 'FCT'];
let Y = [98, 99, 96, 95], multN = 10, multY = 99;
const NIN = 500;
const E = {lim: .15, ship: 20000, cust: 3};
const GOOD = {n: 980, m: 3.30, s: .03}, BAD = {n: 20, m: 3.50, s: .04};   // ตัวอย่าง
const C = {m: 3.30, s: .03, sm: 0};
const LABN = 120;
let data = [];

/* ---------- layout ---------- */
let I;
const SX = [1, 6, 11, 16], PX = 548, PY = 28, PW = 476, PH = 392;
const bp = (x, y = 0, z = .25) => I.P(x, y, z);
const ENT = -3.2, EXT = 20.6;

/* ---------- panel (flat chart on the right) ---------- */
const px = v => 40 + (v - 3.10) / .40 * (PW - 70);
function bell(m, s, h, base, cls) {
  let p = ''; for (let i = -40; i <= 40; i++) { const v = m + s * i / 10; if (v < 3.08 || v > 3.52) continue; p += `${px(v).toFixed(1)},${(base - h * Math.exp(-.5 * (i / 10) ** 2)).toFixed(1)} `; }
  return `<polyline class="${cls}" points="${p}"/>`;
}
function axis(base) {
  let g = `<line class="x24-ax" x1="20" y1="${base}" x2="${PW - 14}" y2="${base}"/>`;
  for (const v of [3.15, 3.20, 3.25, 3.30, 3.35, 3.40, 3.45]) g += `<line class="x24-ax" x1="${px(v)}" y1="${base}" x2="${px(v)}" y2="${base + 5}"/><text class="x24-tx" x="${px(v)}" y="${base + 20}" text-anchor="middle">${v.toFixed(2)}</text>`;
  return g;
}
function panel(api, k) {
  const g = api.q('#x24-pan'); let s = '';
  if (k === 0) {
    const box = (x, y, w, id, l, c = '') => `<rect class="x24-bx ${c}" x="${x}" y="${y}" width="${w}" height="58" rx="8"/><text class="x24-big ${c}" id="${id}" x="${x + w / 2}" y="${y + 27}" text-anchor="middle">0</text><text class="x24-tx" x="${x + w / 2}" y="${y + 47}" text-anchor="middle">${l}</text>`;
    s += `<text class="x24-hd" x="14" y="24">บอร์ดที่ผ่านสถานี ICT หนึ่งสถานี</text>`;
    s += box(14, 120, 110, 'pv-n', 'เข้าสถานี') + `<path class="x24-ar g" d="M124 140 C160 100 180 76 214 76"/><path class="x24-ar y" d="M124 160 C160 200 180 216 214 216"/>`;
    s += box(216, 46, 150, 'pv-p1', 'ผ่านรอบแรก', 'g') + box(216, 188, 120, 'pv-f', 'fail แล้วไปซ่อม', 'y');
    s += `<path class="x24-ar y" d="M336 216 L350 216"/>` + box(352, 188, 112, 'pv-p2', 'ผ่านรอบสอง', 'y');
    s += `<text class="x24-eq g" id="pv-fpy" x="14" y="300"></text><text class="x24-eq y" id="pv-fin" x="14" y="330"></text><text class="x24-eq r" id="pv-gap" x="14" y="360"></text>`;
  }
  if (k === 1) s += `<text class="x24-hd" x="14" y="24">เหลือกี่แผ่นที่ไม่ตกเลยสักสถานี</text><g id="pv-bars"></g><text class="x24-eq v" id="pv-rty" x="14" y="372"></text>`;
  if (k === 2) {
    const base = 300;
    s += `<text class="x24-hd" x="14" y="24">บอร์ดดีกับบอร์ดเสียวัดได้กี่โวลต์ (ตัวอย่าง)</text>` + axis(base);
    s += `<g id="pv-shade"></g>` + bell(GOOD.m, GOOD.s, 200, base, 'x24-cv b') + bell(BAD.m, BAD.s, 110, base, 'x24-cv r');
    s += `<text class="x24-tx b" x="${px(3.30)}" y="${base - 208}" text-anchor="middle">บอร์ดดี ${GOOD.n} แผ่น</text><text class="x24-tx r" x="${px(3.43)}" y="${base - 118}" text-anchor="end">บอร์ดเสีย ${BAD.n} แผ่น</text>`;
    s += `<g id="pv-lim"></g><text class="x24-tx" x="14" y="${base + 46}">ความสูงของสองโค้งไม่ได้วาดตามสัดส่วนจำนวน</text><text class="x24-tx" id="pv-ee" x="14" y="${base + 68}"></text>`;
  }
  if (k === 3 || k === 4) {
    const base = 300;
    s += `<text class="x24-hd" x="14" y="24">${k === 3 ? 'histogram ของราง 3.3 V' : 'ค่าที่วัดจริง ' + LABN + ' บอร์ด'}</text>` + axis(base);
    for (const [v, l] of [[LSL, 'LSL'], [USL, 'USL']]) s += `<line class="x24-sp" x1="${px(v)}" y1="44" x2="${px(v)}" y2="${base}"/><text class="x24-tx r" x="${px(v)}" y="40" text-anchor="middle">${l}</text>`;
    s += `<g id="pv-hist"></g><g id="pv-bell"></g><g id="pv-mk"></g><text class="x24-eq v" id="pv-cpk" x="14" y="${base + 50}"></text><text class="x24-tx" id="pv-cpk2" x="14" y="${base + 74}"></text>`;
  }
  g.innerHTML = s;
}
function pvFpy(api, e1, e2) {
  const T = (id, v) => { const el = api.q('#' + id); if (el) el.textContent = v; };
  T('pv-n', Math.round(F.n * Math.min(1, e1 * 1.001))); T('pv-p1', Math.round(F.p1 * e1)); T('pv-f', Math.round((F.n - F.p1) * e1)); T('pv-p2', Math.round(F.p2 * e2));
  T('pv-fpy', e1 >= 1 ? `FPY = ${F.p1} ÷ ${F.n} = ${pct(F.p1 / F.n)}` : '');
  T('pv-fin', e2 >= 1 ? `yield สุดท้าย = ${F.p1 + F.p2} ÷ ${F.n} = ${pct((F.p1 + F.p2) / F.n)}` : e1 >= 1 ? 'yield สุดท้าย รอบอร์ดที่ซ่อมก่อน' : '');
  T('pv-gap', e2 >= 1 ? `ส่วนต่าง ${(F.p2 / F.n * 100).toFixed(1)} จุด คืองานซ่อมที่มองไม่เห็น` : '');
}
const remain = () => { let r = NIN; return [NIN, ...Y.map(y => (r *= y / 100))]; };
function pvBars(api, upto, frac) {
  const g = api.q('#pv-bars'); if (!g) return;
  const R = remain(), lo = Math.max(0, Math.floor((Math.min(...R) - 60) / 100) * 100), base = 300, H = 230;
  let s = `<line class="x24-ax" x1="14" y1="${base}" x2="${PW - 14}" y2="${base}"/>${lo ? `<text class="x24-tx" x="14" y="44">แกนตั้งเริ่มที่ ${lo} ไม่ใช่ 0</text>` : ''}`;
  R.forEach((v, i) => {
    const show = i < upto ? 1 : i === upto ? frac : 0, x = 24 + i * 86, hh = (v - lo) / (NIN - lo) * H * show, c = i === 0 ? 'b' : i === 4 ? 'r' : 'g';
    s += `<rect class="x24-bar ${c}" x="${x}" y="${(base - hh).toFixed(1)}" width="60" height="${Math.max(0, hh).toFixed(1)}"/>`;
    if (show >= 1) s += `<text class="x24-tx ${c}" x="${x + 30}" y="${(base - hh - 8).toFixed(1)}" text-anchor="middle" font-weight="600">${i ? '≈' + Math.round(v) : v}</text>`;
    s += `<text class="x24-tx" x="${x + 30}" y="${base + 20}" text-anchor="middle">${i ? SNAME[i - 1] + ' ' + Y[i - 1] + '%' : 'เข้า'}</text>`;
  });
  g.innerHTML = s;
  const t = api.q('#pv-rty');
  if (t) t.textContent = upto >= 4 && frac >= 1 ? `RTY = ${Y.map(y => +(y / 100).toFixed(3)).join(' × ')} ≈ ${(R[4] / NIN).toFixed(3)}` : '';
}
const eeCalc = (lim = E.lim) => {
  const lo = 3.30 - lim, hi = 3.30 + lim;
  const ff = GOOD.n * (Phi((lo - GOOD.m) / GOOD.s) + 1 - Phi((hi - GOOD.m) / GOOD.s));
  const es = BAD.n * (Phi((hi - BAD.m) / BAD.s) - Phi((lo - BAD.m) / BAD.s));
  return {lo, hi, ff, es};
};
function pvLim(api, lim = E.lim) {
  const g = api.q('#pv-lim'); if (!g) return;
  const {lo, hi, ff, es} = eeCalc(lim), base = 300;
  g.innerHTML = [lo, hi].map(v => `<line class="x24-sp" x1="${px(v)}" y1="48" x2="${px(v)}" y2="${base}"/><text class="x24-tx r" x="${px(v)}" y="44" text-anchor="middle">${v.toFixed(2)}</text>`).join('');
  let s = '';
  for (let v = 3.10; v <= 3.50; v += .004) {
    const yg = 200 * Math.exp(-.5 * ((v - GOOD.m) / GOOD.s) ** 2), yb = 110 * Math.exp(-.5 * ((v - BAD.m) / BAD.s) ** 2), out = v < lo || v > hi;
    if (out && yg > .5) s += `<rect class="x24-ff" x="${px(v).toFixed(1)}" y="${(base - yg).toFixed(1)}" width="4.6" height="${yg.toFixed(1)}"/>`;
    if (!out && yb > .5) s += `<rect class="x24-es" x="${px(v).toFixed(1)}" y="${(base - yb).toFixed(1)}" width="4.6" height="${yb.toFixed(1)}"/>`;
  }
  api.q('#pv-shade').innerHTML = s;
  api.q('#pv-ee').innerHTML = `<tspan class="y">สีเหลือง false fail ราว ${ff.toFixed(1)} แผ่น</tspan>   <tspan class="r">สีแดง escape ราว ${es.toFixed(1)} แผ่น</tspan>`;
}
function pvCpk(api, m, s, note) {
  const b = api.q('#pv-bell'); if (!b) return;
  const r = cpk(m, s), near = m >= (LSL + USL) / 2 ? USL : LSL, y = 120;
  b.innerHTML = bell(m, s, 190, 300, 'x24-cv b') + `<line class="x24-mn" x1="${px(m)}" y1="96" x2="${px(m)}" y2="300"/><text class="x24-tx b" x="${px(m)}" y="90" text-anchor="middle">mean ${m.toFixed(3)}</text>`;
  api.q('#pv-mk').innerHTML = `<line class="x24-gap" x1="${px(m)}" y1="${y}" x2="${px(near)}" y2="${y}"/><text class="x24-tx r" x="${(px(m) + px(near)) / 2}" y="${y - 6}" text-anchor="middle">${Math.abs(near - m).toFixed(3)} V = ${(Math.abs(near - m) / s).toFixed(2)}σ</text>`;
  api.q('#pv-cpk').textContent = `Cp ${r.cp.toFixed(2)}   Cpk ${r.cpk.toFixed(2)}`;
  api.q('#pv-cpk2').textContent = note || `ถ้าค่ากระจายแบบปกติ จะหลุด spec ราว ${r.out < 1e-4 ? (r.out * 1e6).toFixed(1) + ' ppm' : pct(r.out, 2)}`;
}
function pvHist(api, arr) {
  const g = api.q('#pv-hist'); if (!g) return;
  const bins = {}; for (const v of arr) { const k = (Math.round(v / .01) * .01).toFixed(2); bins[k] = (bins[k] || 0) + 1; }
  const mx = Math.max(4, ...Object.values(bins)), w = px(3.11) - px(3.10) - 1;
  g.innerHTML = Object.entries(bins).filter(([b]) => +b >= 3.08 && +b <= 3.52).map(([b, c]) => { const h = c / mx * 170; return `<rect class="x24-hb ${+b < LSL || +b > USL ? 'out' : ''}" x="${(px(+b) - w / 2).toFixed(1)}" y="${(300 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`; }).join('');
}

/* ---------- belt tokens ---------- */
const POOL = 30;
let tkI = 0;
function token(api, cls) { const t = api.q('#tk' + (tkI++ % POOL)); t.setAttribute('class', 'x24-tk ' + (cls || '')); t.style.opacity = 1; return t; }
const hide = t => { t.style.opacity = 0; };
function stOn(api, i) { api.qa('.x24-st').forEach((g, k) => g.classList.toggle('on', k === i)); }
function scr(api, i, t, c) { const e = api.q('#sc' + i); e.textContent = t; e.setAttribute('class', 'x24-scr ' + (c || '')); }
const cnt = (api, i, t) => { api.q('#ct' + i).textContent = t; };
const bin = (api, i, t) => { api.q('#bn' + i).textContent = t; };
function clearScene(api) {
  api.chip(null); stOn(api, -1); api.qa('.x24-tk').forEach(hide);
  for (let i = 0; i < 4; i++) { scr(api, i, ''); cnt(api, i, ''); bin(api, i, ''); }
  api.q('#rp').textContent = ''; api.q('#ex').textContent = '';
}
const reading = v => v.toFixed(3) + ' V';

/* ---------- cards ---------- */
const num = (id, v, lab, step = 1) => `<label>${lab}<input id="${id}" type="number" min="0" step="${step}" value="${v}"></label>`;
function cardFpy(api) {
  const ok = F.p1 <= F.n && F.p2 <= F.n - F.p1;
  api.cardA('FPY กับ yield สุดท้าย', 'แก้ตัวเลขได้', `<div class="x24-in">${num('f-n', F.n, 'เข้าสถานี')}${num('f-p1', F.p1, 'ผ่านรอบแรก')}${num('f-p2', F.p2, 'ซ่อมแล้วผ่านรอบสอง')}</div>
   ${ok ? `<div class="x24-res"><div><span>FPY</span><b class="g">${pct(F.p1 / F.n)}</b><small>${F.p1} ÷ ${F.n}</small></div><div><span>yield สุดท้าย</span><b class="y">${pct((F.p1 + F.p2) / F.n)}</b><small>(${F.p1} + ${F.p2}) ÷ ${F.n}</small></div><div><span>งานซ่อมที่ซ่อนอยู่</span><b class="r">${F.p2} แผ่น</b><small>รวมอยู่ใน yield สุดท้าย</small></div></div>
   <p class="defnote">มีบอร์ด fail ${F.n - F.p1} แผ่น ซ่อมแล้วผ่าน ${F.p2} แผ่น ที่เหลือ ${F.n - F.p1 - F.p2} แผ่นยังไม่ผ่าน ถ้าดูแค่ yield สุดท้ายจะไม่เห็นงานซ่อมก้อนนี้เลย</p>` : `<p class="defnote">${api.res('ตัวเลขไม่เข้ากัน', 'bad')} ผ่านรอบแรกรวมกับผ่านรอบสองต้องไม่เกินจำนวนที่เข้าสถานี</p>`}`);
  api.A.onchange = e => { const m = {'f-n': 'n', 'f-p1': 'p1', 'f-p2': 'p2'}[e.target.id]; if (!m) return; F[m] = Math.max(m === 'n' ? 1 : 0, Math.round(+e.target.value || 0)); cardFpy(api); if (api.q('#pv-n')) pvFpy(api, 1, 1); };
}
function cardRty(api) {
  const R = remain(), rty = R[4] / NIN, worst = Math.min(...Y), m = (multY / 100) ** multN;
  api.cardA('RTY ทั้งไลน์', 'เลื่อน FPY ของแต่ละสถานี', `${Y.map((y, i) => `<label class="x24-sl">${SNAME[i]} <input data-y="${i}" type="range" min="80" max="100" step="0.5" value="${y}"> <b>${y}%</b></label>`).join('')}
   <div class="x24-res"><div><span>RTY</span><b class="v">${pct(rty)}</b><small>${Y.map(y => +(y / 100).toFixed(3)).join(' × ')}</small></div><div><span>${NIN} แผ่นที่ไม่ตกเลย</span><b class="g">≈${Math.round(R[4])}</b><small>ไม่ใช่ ${Math.round(NIN * worst / 100)} ที่คิดจากสถานีแย่สุด ${worst}%</small></div></div>
   <p class="defnote">ลองคิดเอง: ไลน์มี <input class="x24-mini" id="m-n" type="number" min="1" max="50" value="${multN}"> สถานี แต่ละสถานีได้ <input class="x24-mini" id="m-y" type="number" min="50" max="100" step="0.1" value="${multY}">% RTY จะเท่ากับ ${+(multY / 100).toFixed(3)}<sup>${multN}</sup> ≈ <b>${pct(m)}</b></p>`);
  api.A.oninput = e => { const i = e.target.dataset.y; if (i == null) return; Y[+i] = +e.target.value; cardRty(api); pvBars(api, 5, 1); document.querySelector(`#aB [data-y="${i}"]`)?.focus(); };
  api.A.onchange = e => { if (e.target.id === 'm-n') multN = Math.max(1, Math.min(50, Math.round(+e.target.value || 1))); else if (e.target.id === 'm-y') multY = Math.max(50, Math.min(100, +e.target.value || 99)); else return; cardRty(api); };
}
function cardEsc(api) {
  const {lo, hi, ff, es} = eeCalc(), ppm = E.cust / E.ship * 1e6;
  api.cardA('เกณฑ์แคบหรือกว้าง', 'เลื่อนเกณฑ์แล้วดูความพลาดทั้งสองทาง', `<label class="x24-sl">เกณฑ์ 3.30 ± <input id="e-lim" type="range" min="0.04" max="0.25" step="0.005" value="${E.lim}"> <b>${E.lim.toFixed(3)} V</b></label>
   <table class="x24-mx"><thead><tr><th></th><th>ผลทดสอบ ผ่าน</th><th>ผลทดสอบ ตก</th></tr></thead><tbody>
   <tr><th>บอร์ดดีจริง ${GOOD.n}</th><td class="g">${(GOOD.n - ff).toFixed(1)}</td><td class="y"><b>false fail ${ff.toFixed(1)}</b><small>ต้องรื้อซ่อมของดี</small></td></tr>
   <tr><th>บอร์ดเสียจริง ${BAD.n}</th><td class="r"><b>escape ${es.toFixed(1)}</b><small>ของเสียหลุดไปต่อ</small></td><td class="g">${(BAD.n - es).toFixed(1)}</td></tr></tbody></table>
   <p class="defnote">เกณฑ์ตอนนี้คือ ${lo.toFixed(3)} ถึง ${hi.toFixed(3)} V จำนวนในตารางคิดจากโค้งตัวอย่าง บอร์ดดีมี σ ${GOOD.s} V ส่วนบอร์ดเสียวัดได้ราว ${BAD.m.toFixed(2)} V</p>
   <div class="x24-in">${num('e-ship', E.ship, 'เครื่องที่ส่งในช่วงนั้น')}${num('e-cust', E.cust, 'เครื่องที่ยืนยันว่าเสีย')}</div>
   <p class="defnote">escape ppm = ${E.cust} ÷ ${E.ship.toLocaleString()} × 1,000,000 = <b>${(Math.round(ppm * 10) / 10).toLocaleString()} ppm</b> ให้นับเป็นจำนวนเครื่อง ไม่นับอาการที่ซ้ำกัน</p>`);
  api.A.oninput = e => { if (e.target.id !== 'e-lim') return; E.lim = +e.target.value; cardEsc(api); pvLim(api); document.getElementById('e-lim').focus(); };
  api.A.onchange = e => { if (e.target.id === 'e-ship') E.ship = Math.max(1, Math.round(+e.target.value || 1)); else if (e.target.id === 'e-cust') E.cust = Math.max(0, Math.round(+e.target.value || 0)); else return; cardEsc(api); };
}
function cardCpk(api) {
  const so = Math.hypot(C.s, C.sm), r = cpk(C.m, so), r0 = cpk(C.m, C.s);
  const wide = r.cp < 1.33, off = r.cp - r.cpk > .3;
  const why = wide && off ? 'ค่ากระจายกว้างเกินไป และยังเยื้องเข้าหาขอบด้วย' : wide ? 'ค่ากระจายกว้างเกินไป' : off ? 'ค่าเยื้องไปชิดขอบด้านหนึ่ง' : '';
  api.cardA('Cp กับ Cpk', 'spec 3.15 ถึง 3.45 V', `<label class="x24-sl">mean <input id="c-m" type="range" min="3.18" max="3.42" step="0.005" value="${C.m}"> <b>${C.m.toFixed(3)} V</b></label>
   <label class="x24-sl">σ ของบอร์ด <input id="c-s" type="range" min="0.01" max="0.08" step="0.001" value="${C.s}"> <b>${C.s.toFixed(3)} V</b></label>
   <label class="x24-sl">เครื่องวัดแกว่ง <input id="c-sm" type="range" min="0" max="0.04" step="0.001" value="${C.sm}"> <b>${C.sm.toFixed(3)} V</b></label>
   <div class="x24-res"><div><span>Cp</span><b class="b">${r.cp.toFixed(2)}</b><small>0.30 ÷ (6 × ${so.toFixed(3)})</small></div><div><span>Cpk</span><b class="v">${r.cpk.toFixed(2)}</b><small>${Math.min(USL - C.m, C.m - LSL).toFixed(3)} ÷ (3 × ${so.toFixed(3)})</small></div></div>
   <p class="defnote">${C.sm ? `σ ที่เห็นคือ ${so.toFixed(3)} V เพราะความต่างจริงของบอร์ด (${C.s.toFixed(3)}) ถูกรวมกับการแกว่งของเครื่องวัด (${C.sm.toFixed(3)}) แบบรากที่สองของผลบวกกำลังสอง ถ้าเครื่องวัดไม่แกว่ง Cpk จะเป็น ${r0.cpk.toFixed(2)} จึงต้อง <b>เช็ก GR&R ก่อนเชื่อ Cpk</b><br>` : ''}${why ? `ตอนนี้ Cpk ต่ำเพราะ <b>${why}</b> สองสาเหตุนี้ต้องแก้คนละวิธี` : 'ถ้าได้ยินว่า Cpk ต่ำ ให้ถามต่อว่าค่ากระจายกว้างเกินไป หรือเยื้องไปชิดขอบ เพราะสองสาเหตุนี้แก้คนละวิธี'}</p>`);
  api.A.oninput = e => { const k = {'c-m': 'm', 'c-s': 's', 'c-sm': 'sm'}[e.target.id]; if (!k) return; C[k] = +e.target.value; cardCpk(api); pvCpk(api, C.m, Math.hypot(C.s, C.sm)); document.getElementById(e.target.id).focus(); };
}
const CARDS = [cardFpy, cardRty, cardEsc, cardCpk];

/* ---------- motion that follows the teacher ----------
   play() runs an emitter: boards keep flowing down the belt for the whole step (route depends on the step and
   on what the teacher is saying). cue() changes the route, highlights and the chart for each sentence.
   ep changes when a step starts; cu changes with every sentence. Stale motion stops instead of fighting. */
const G = {ep: 0, cu: 0};
const talking = () => !!document.querySelector('#teach li.now');
const D = {mode: 'first', force: [], m: 3.30, s: .03, sm: 0, arr: [], pass: 0, fail: 0, fixN: 0};
function tw(api, ms, fn, cue) {
  const e0 = G.ep, c0 = G.cu, ok = () => e0 === G.ep && (!cue || c0 === G.cu);
  return api.tween(ms, (e, k) => { if (ok()) fn(e, k); }).then(() => { if (!ok()) throw 'cut'; });
}
const zz = (api, ms, cue) => { const e0 = G.ep, c0 = G.cu; return api.sleep(ms).then(() => { if (e0 !== G.ep || (cue && c0 !== G.cu)) throw 'cut'; }); };
function go(api, el, pts, ms, cue) {   // move along points at a steady pace
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  const at = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; };
  return tw(api, ms, (e, k) => api.at(el, at(k * tot)), cue);
}
const quiet = p => p.catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
function pulse(api, sel, n = 3) { const el = api.q(sel); if (!el) return Promise.resolve(); return tw(api, 600 * n, e => { el.style.opacity = (.35 + .65 * Math.abs(Math.cos(e * Math.PI * n))).toFixed(2); }, true).then(() => { el.style.opacity = 1; }, x => { el.style.opacity = 1; throw x; }); }
function blinkSt(api, i, n = 4) { return (async () => { for (let r = 0; r < n; r++) { stOn(api, r % 2 ? -1 : i); await zz(api, 260, true); } stOn(api, i); })(); }

// one board through the line for step k
async function trip(api, k) {
  const t = token(api), f = D.force.shift();
  if (k === 0 && D.mode === 'repair') {
    t.setAttribute('class', 'x24-tk fx');
    await go(api, t, [bp(11.5, 5.6, .75), bp(8.5, 4), bp(8.5, 0), bp(SX[2])], 900);
    scr(api, 2, 'PASS', 'ok'); D.fixN++; api.q('#rp').textContent = `ซ่อมแล้วผ่าน ${Math.min(F.p2, D.fixN * 4)}`;
    await go(api, t, [bp(SX[2]), bp(EXT)], 600); hide(t); return;
  }
  if (k === 0) {
    const fail = f ? f.fail : Math.random() < (F.n - F.p1) / F.n;
    await go(api, t, [bp(ENT), bp(SX[2])], 760);
    scr(api, 2, fail ? 'FAIL' : 'PASS', fail ? 'bad' : 'ok');
    if (!fail) { D.pass++; cnt(api, 2, `ผ่านรอบแรก ${D.pass}`); await go(api, t, [bp(SX[2]), bp(EXT)], 620); hide(t); return; }
    t.setAttribute('class', 'x24-tk bad'); D.fail++; api.q('#rp').textContent = `รอซ่อม ${D.fail}`;
    await go(api, t, [bp(SX[2]), bp(SX[2], 2.2), bp(11.5, 5.6, .75)], 700); await zz(api, 500); hide(t); return;
  }
  if (k === 1) {
    let x = ENT;
    for (let st = 0; st < 4; st++) {
      await go(api, t, [bp(x), bp(SX[st])], 420); x = SX[st];
      if (Math.random() > Y[st] / 100 * .97) { t.setAttribute('class', 'x24-tk bad'); scr(api, st, 'FAIL', 'bad'); await go(api, t, [bp(x), bp(x, 2.4, .3)], 400); hide(t); return; }
      scr(api, st, 'PASS', 'ok');
    }
    await go(api, t, [bp(x), bp(EXT)], 420); hide(t); return;
  }
  if (k === 2) {
    const b = f || (Math.random() < .08 ? {bad: 1, v: BAD.m + BAD.s * gauss(Math.random)} : {bad: 0, v: GOOD.m + GOOD.s * gauss(Math.random) * 1.6});
    const {lo, hi} = eeCalc(), out = b.v < lo || b.v > hi;
    await go(api, t, [bp(SX[2] + 1.5), bp(SX[3])], 460);
    scr(api, 3, reading(b.v), out ? 'bad' : 'ok');
    if (out) {
      t.setAttribute('class', 'x24-tk ' + (b.bad ? 'bad' : 'warn')); if (!b.bad) D.fail++; else D.pass++;
      await go(api, t, [bp(SX[3]), bp(SX[3], 2.4, .3)], 380); bin(api, 3, `ตก ${D.fail + D.pass}`);
    } else {
      await go(api, t, [bp(SX[3]), bp(EXT)], 420);
      if (b.bad) { t.setAttribute('class', 'x24-tk bad'); D.fixN++; api.q('#ex').textContent = `escape ${D.fixN}`; await zz(api, 700); }
    }
    hide(t); return;
  }
  // k === 3 (and lab): measured at FCT, then the value drops into the histogram
  const v = f ? f.v : D.m + D.s * gauss(Math.random) + D.sm * gauss(Math.random), out = v < LSL || v > USL;
  if (out) t.setAttribute('class', 'x24-tk bad');
  await go(api, t, [bp(SX[2] + 2), bp(SX[3])], 440);
  scr(api, 3, reading(v), out ? 'bad' : 'ok');
  const [x0, y0] = bp(SX[3], -1.8, 2.6);
  await go(api, t, [[x0, y0], [PX + px(v), PY + 60], [PX + px(v), PY + 290]], 560);
  hide(t); D.arr.push(v); if (D.arr.length > 160) D.arr.splice(0, 40); pvHist(api, D.arr);
  if (D.arr.length > 2) cardBStats(api, stats(D.arr), D.arr);
}
function spawn(api, k) { quiet(trip(api, k)); }
const GAP = [300, 260, 520, 170];

// a short animation for each teacher sentence
function fire(api, fn) { G.cu++; quiet(fn()); }
function bandG(api, m, s) {   // mean ± 3 sigma band on the chart
  let g = api.q('#pv-band'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); g.id = 'pv-band'; g.setAttribute('class', 'x24-band'); api.q('#pv-bell')?.before(g); }
  return g;
}
const CUE = [
  [ // step 0 FPY
    async api => { stOn(api, 2); api.chip(...bp(11, -2, 3.4), 'yield = บอร์ดที่ผ่าน ÷ บอร์ดที่เข้า'); await tw(api, 1400, e => pvFpy(api, Math.min(.999, e), 0), true); },
    async api => { stOn(api, 2); api.chip(...bp(11, -2, 3.4), 'FPY นับเฉพาะบอร์ดที่ผ่านตั้งแต่รอบแรก'); await pulse(api, '#pv-p1'); },
    async api => { D.mode = 'first'; D.force.push({fail: 0}, {fail: 1}, {fail: 0}, {fail: 1}); api.chip(...bp(11, 2.6, 2), 'เขียวผ่านไปทางขวา แดงไปรอโต๊ะซ่อม', 'may'); await blinkSt(api, 2); },
    async api => { await tw(api, 1500, e => pvFpy(api, Math.min(.999, e), 0), true); pvFpy(api, 1, 0); api.chip(...bp(11, -2, 3.4), `FPY = ${F.p1} ÷ ${F.n} = ${pct(F.p1 / F.n)}`); await pulse(api, '#pv-fpy'); },
    async api => { D.mode = 'repair'; D.fixN = 0; pvFpy(api, 1, 0); api.chip(...bp(10, 5, 2.4), `ซ่อมแล้วผ่านรอบสอง ${F.p2} แผ่น: ก้อนเหลืองวิ่งกลับเข้า ICT`, 'may'); await tw(api, 2400, e => pvFpy(api, 1, Math.min(.999, e)), true); },
    async api => { pvFpy(api, 1, 1); api.q('#ex').textContent = `ออก ${F.p1 + F.p2}`; api.chip(...bp(11, -2, 3.4), `yield สุดท้าย = ${F.p1 + F.p2} ÷ ${F.n} = ${pct((F.p1 + F.p2) / F.n)}`, 'may'); await pulse(api, '#pv-fin'); },
    async api => { D.mode = 'first'; pvFpy(api, 1, 1); api.chip(...bp(10, 5, 2.4), `ส่วนต่าง ${(F.p2 / F.n * 100).toFixed(1)} จุด = งานซ่อมที่มองไม่เห็น`, 'bad'); await pulse(api, '#pv-gap', 4); }
  ],
  [ // step 1 RTY
    async api => { for (let st = 0; st < 4; st++) { stOn(api, st); scr(api, st, `${Y[st]}%`, 'ok'); api.chip(...bp(SX[st], -2, 3.4), `${SNAME[st]} FPY ${Y[st]}%`); await zz(api, 650, true); } },
    async api => { stOn(api, -1); api.chip(...bp(10, -2, 3.4), 'RTY: กี่แผ่นที่ผ่านทั้งไลน์โดยไม่ตกเลย'); pvBars(api, 0, 1); await pulse(api, '#pv-bars rect'); },
    async api => { api.chip(...bp(8, 2.6, 2), 'ทุกสถานีมีก้อนตกลงกล่องแดง แท่งเตี้ยลงทีละสถานี', 'may'); await tw(api, 3600, e => pvBars(api, Math.floor(e * 4.999), (e * 4.999) % 1 + .001), true); pvBars(api, 4, 1); },
    async api => { pvBars(api, 4, 1); for (let st = 0; st < 4; st++) { stOn(api, st); scr(api, st, `${Y[st]}%`, 'ok'); cnt(api, st, `FPY ${Y[st]}%`); await zz(api, 700, true); } },
    async api => { stOn(api, -1); pvBars(api, 5, 1); api.chip(...bp(10, -2, 3.4), `${Y.map(y => +(y / 100).toFixed(2)).join(' × ')} ≈ ${(remain()[4] / NIN).toFixed(3)}`); await pulse(api, '#pv-rty', 4); },
    async api => { pvBars(api, 5, 1); const R = remain(); api.q('#ex').textContent = `≈${Math.round(R[4])} ไม่ตกเลย`; R.slice(1).forEach((v, i) => cnt(api, i, `≈${Math.round(v)}`)); api.chip(...bp(14, -2, 3.4), `≈${Math.round(R[4])} แผ่น ไม่ใช่ ${Math.round(NIN * Math.min(...Y) / 100)} ที่คิดจากสถานีแย่สุด`, 'may'); await pulse(api, '#pv-bars rect:last-of-type', 4); },
    async api => { api.chip(...bp(10, -2, 3.4), 'คูณทุกสถานี ยิ่งมีสถานีมาก RTY ยิ่งต่ำ', 'may'); for (let r = 0; r < 2; r++) for (let st = 0; st < 4; st++) { stOn(api, st); await zz(api, 300, true); } stOn(api, -1); }
  ],
  [ // step 2 false fail and escape
    async api => { stOn(api, 3); api.chip(...bp(16, -2, 3.4), 'การทดสอบพลาดได้สองทาง'); await pulse(api, '#pv-shade', 3); },
    async api => { const {lo} = eeCalc(); D.force.push({bad: 0, v: lo - .006}); api.chip(...bp(16, 2.4, 2), 'false fail: บอร์ดดีแต่ตก ต้องรื้อซ่อมของดี', 'may'); await pulse(api, '#pv-shade', 3); },
    async api => { D.force.push({bad: 1, v: 3.44}); api.chip(...bp(19, -1, 2.4), 'escape: บอร์ดเสียแต่ผ่าน หลุดไปถึงลูกค้า', 'bad'); await pulse(api, '#pv-shade', 3); },
    async api => { stOn(api, 3); api.chip(...bp(16, -2, 3.4), 'ดูจอ FCT: นอกเกณฑ์ตกลงกล่อง ในเกณฑ์ผ่านไป'); await blinkSt(api, 3, 6); },
    async api => { D.force.unshift({bad: 1, v: 3.43}); api.chip(...bp(19, -1, 2.4), 'บอร์ดเสียวัดได้ 3.430 V ยังในเกณฑ์ จึงหลุดไป = escape', 'bad'); await pulse(api, '#pv-lim', 4); },
    async api => {
      const L0 = E.lim; api.chip(PX + 20, PY + 64, 'เกณฑ์แคบ: false fail เพิ่ม');
      await tw(api, 1600, e => pvLim(api, L0 + (.06 - L0) * e), true); api.chip(PX + 20, PY + 64, 'เกณฑ์กว้าง: escape เพิ่ม', 'bad');
      await tw(api, 2000, e => pvLim(api, .06 + (.22 - .06) * e), true); await tw(api, 1000, e => pvLim(api, .22 + (L0 - .22) * e), true); pvLim(api);
    },
    async api => { pvLim(api); api.chip(...bp(18, -1, 2.4), `escape ppm = ${E.cust} ÷ ${E.ship.toLocaleString()} × 1,000,000 = ${Math.round(E.cust / E.ship * 1e6)} ppm`, 'bad'); await pulse(api, '#ex', 4); }
  ],
  [ // step 3 Cp Cpk GR&R
    async api => { stOn(api, 3); api.chip(PX + 20, PY + 64, 'Cp Cpk: ค่าที่วัดอยู่ห่างขอบ spec แค่ไหน'); await pulse(api, '#pv-bell', 3); },
    async api => { api.chip(PX + 20, PY + 64, 'เส้นแดง: LSL 3.15 V และ USL 3.45 V', 'bad'); for (let r = 0; r < 6; r++) { api.qa('.x24-sp').forEach(l => l.style.strokeWidth = r % 2 ? 2.2 : 6); await zz(api, 300, true); } api.qa('.x24-sp').forEach(l => l.style.strokeWidth = ''); },
    async api => { stOn(api, 3); api.chip(...bp(16, -2, 3.4), 'วัดทีละก้อน ค่าตกลงเป็นแท่งในกราฟ'); await blinkSt(api, 3, 4); },
    async api => {
      const g = bandG(api), y = 96;
      await tw(api, 1600, e => { const w = 3 * D.s * e; g.setAttribute('x', px(D.m - w).toFixed(1)); g.setAttribute('width', (px(D.m + w) - px(D.m - w)).toFixed(1)); g.setAttribute('y', y); g.setAttribute('height', 300 - y); }, true);
      api.chip(PX + 20, PY + 64, 'เกือบทั้งหมดอยู่ใน mean ± 3σ');
    },
    async api => { D.m = 3.30; D.s = .03; D.sm = 0; pvCpk(api, D.m, D.s); api.q('#pv-band')?.remove(); api.chip(PX + 20, PY + 64, '(3.45 − 3.30) ÷ (3 × 0.03) ≈ 1.67'); await pulse(api, '#pv-mk', 4); },
    async api => { const m0 = D.m; D.arr = []; api.chip(PX + 20, PY + 64, 'mean เลื่อนไป 3.36: Cpk เหลือ 1.00', 'may'); await tw(api, 2200, e => { D.m = m0 + (3.36 - m0) * e; pvCpk(api, D.m, D.s); }, true); D.m = 3.36; pvCpk(api, D.m, D.s); },
    async api => { D.arr = []; api.chip(PX + 20, PY + 64, 'เครื่องวัดแกว่ง: โค้งกว้างขึ้น ต้องเช็ก GR&R ก่อน', 'bad'); await tw(api, 2200, e => { D.sm = .02 * e; pvCpk(api, D.m, Math.hypot(D.s, D.sm)); }, true); }
  ],
  [ // lab
    async api => { stOn(api, 3); api.chip(...bp(16, -2, 3.4), `ตั้งไลน์เอง แล้ววัดจริง ${LABN} บอร์ด`); await blinkSt(api, 3, 4); },
    async api => { api.chip(PX + 20, PY + 64, 'ตั้ง mean σ และการแกว่งของเครื่องวัด แล้วกด วัด'); await pulse(api, '#pv-bell', 3); },
    async api => { const s0 = LBS.s; api.chip(PX + 20, PY + 64, 'เครื่องวัดแกว่งมาก โค้งที่เห็นก็กว้าง Cpk ต่ำลง', 'may'); await tw(api, 2400, e => pvCpk(api, LBS.m, Math.hypot(s0, LBS.sm + .03 * Math.sin(e * Math.PI)), LABNOTE), true); pvCpk(api, LBS.m, Math.hypot(LBS.s, LBS.sm), LABNOTE); },
    async api => {
      const t0 = LBS.m; api.chip(...bp(16, -2, 3.4), 'วัดบอร์ดเดิมซ้ำ: ได้เลขเดิมไหม'); stOn(api, 3);
      for (let r = 0; r < 5; r++) { const v = t0 + LBS.sm * gauss(Math.random); scr(api, 3, reading(v), 'ok'); await zz(api, 500, true); }
    }
  ]
];
async function cpkRun(api, n, m, s, sm, seed) {
  const r = seed ? rng(seed) : Math.random, arr = [];
  stOn(api, 3); api.pan(800);
  await Promise.all(Array.from({length: n}, async (_, i) => {
    await api.sleep(i * (n > 60 ? 70 : 130));
    const v = m + s * gauss(r) + sm * gauss(r), out = v < LSL || v > USL, t = token(api, out ? 'bad' : '');
    await api.along(t, [bp(SX[2] + 2), bp(SX[3])], 420, true);
    scr(api, 3, reading(v), out ? 'bad' : 'ok');
    const [x0, y0] = bp(SX[3], -1.8, 2.6);
    await api.along(t, [[x0, y0], [PX + px(v), PY + 60], [PX + px(v), PY + 290]], 520);
    hide(t); arr.push(v); data = arr; pvHist(api, arr);
    if (arr.length > 2) cardBStats(api, stats(arr), arr);
  }));
  return arr;
}
function cardBStats(api, st, arr) {
  const r = cpk(st.m, st.s), out = arr.filter(v => v < LSL || v > USL).length;
  api.cardB('คำนวณจากค่าที่วัดได้', `${st.n} บอร์ด ค่าสุ่มตัวอย่าง`, `<div class="kv" style="padding:4px 16px 12px"><div>mean</div><div>${st.m.toFixed(4)} V</div><div>σ ที่เห็น</div><div>${st.s.toFixed(4)} V</div><div>Cp</div><div>${r.cp.toFixed(2)}</div><div>Cpk</div><div><b>${r.cpk.toFixed(2)}</b></div><div>หลุด spec จริง</div><div>${out} บอร์ด</div></div>`);
}

/* ---------- lab ---------- */
const LBS = {m: 3.33, s: .025, sm: .015, rep: null};
const LABNOTE = 'โค้งคือค่าที่คาดจากที่ตั้งไว้ แท่งคือค่าที่วัดได้จริง';
function labCard(api) {
  const rp = LBS.rep;
  api.cardA('ตั้งไลน์ แล้ววัดจริง', `${LABN} บอร์ด ค่าสุ่ม`, `<label class="x24-sl">mean จริง <input id="l-m" type="range" min="3.2" max="3.4" step="0.005" value="${LBS.m}"> <b>${LBS.m.toFixed(3)}</b></label>
   <label class="x24-sl">σ ของบอร์ดจริง <input id="l-s" type="range" min="0.01" max="0.06" step="0.001" value="${LBS.s}"> <b>${LBS.s.toFixed(3)}</b></label>
   <label class="x24-sl">เครื่องวัดแกว่ง <input id="l-sm" type="range" min="0" max="0.04" step="0.001" value="${LBS.sm}"> <b>${LBS.sm.toFixed(3)}</b></label>
   <div class="defs" style="padding-top:0"><button id="l-rep">วัดบอร์ดเดิมซ้ำ 10 ครั้ง</button></div>
   ${rp ? `<div class="x24-dots">${rp.v.map(v => `<i style="left:${((v - 3.10) / .4 * 100).toFixed(1)}%"></i>`).join('')}<u style="left:${((rp.t - 3.10) / .4 * 100).toFixed(1)}%"></u></div><p class="defnote">นี่คือ repeatability: วัดบอร์ดเดิมบนสถานีเดิม 10 ครั้ง ได้ค่ากว้าง ${(Math.max(...rp.v) - Math.min(...rp.v)).toFixed(3)} V (ค่าสูงสุดลบค่าต่ำสุด) เส้นตั้งคือค่าจริงของบอร์ด ถ้าเครื่องวัดดี จุดควรเกาะอยู่ใกล้เส้นนี้</p>` : ''}`);
  api.A.oninput = e => { const k = {'l-m': 'm', 'l-s': 's', 'l-sm': 'sm'}[e.target.id]; if (!k) return; LBS[k] = +e.target.value; LBS.rep = null; labCard(api); pvCpk(api, LBS.m, Math.hypot(LBS.s, LBS.sm), LABNOTE); api.side(labSide(api)); document.getElementById(e.target.id).focus(); };
  api.A.onclick = e => { if (!e.target.closest('#l-rep')) return; const t = LBS.m + LBS.s * gauss(Math.random); LBS.rep = {t, v: Array.from({length: 10}, () => t + LBS.sm * gauss(Math.random))}; labCard(api); };
}
function labSide(api, st) {
  const r0 = cpk(LBS.m, LBS.s);
  let s = `<div class="blk stepc"><h3><i>σ</i>คำนวณ Cpk จากข้อมูลจริง</h3><p>ค่าที่เห็นกระจายมาจากสองอย่างรวมกัน คือ <b>บอร์ดต่างกันจริง และเครื่องวัดแกว่ง</b> ลองตั้งทั้งสองค่า แล้วกด <b>วัด</b> เพื่อดูว่า Cpk ที่คำนวณจากข้อมูลต่างจาก Cpk ของบอร์ดจริงแค่ไหน</p></div>
   <div class="blk"><div class="kv"><div>Cpk ของบอร์ดจริง</div><div>${r0.cpk.toFixed(2)} ถ้าเครื่องวัดไม่แกว่งเลย</div>${st ? `<div>Cpk จากข้อมูล</div><div><b>${cpk(st.m, st.s).cpk.toFixed(2)}</b> คำนวณจาก ${st.n} บอร์ด</div>` : ''}</div></div>
   <div class="blk"><div class="kv"><div>repeatability</div><div>วัดบอร์ดเดิมบนสถานีเดิมซ้ำ แล้วดูว่าได้เลขเดิมไหม</div><div>reproducibility</div><div>ใน AIAG หมายถึงความต่างระหว่างคนวัด งานทดสอบอัตโนมัติมักเทียบข้ามสถานีหรือ fixture แทน และเรียกว่า <code>station correlation</code></div></div></div>`;
  if (st && LBS.sm > 0 && cpk(st.m, st.s).cpk < r0.cpk - .1) s += `<div class="blk miss"><h4>สิ่งที่เห็น</h4><ul><li>Cpk จากข้อมูลต่ำกว่าของจริง เพราะ <b>เครื่องวัดแกว่ง</b> ไม่ใช่เพราะบอร์ด</li><li>ถ้ายังไม่เคยทำ GR&R ก็ยังเชื่อตัวเลข Cpk ได้ไม่เต็มร้อย</li></ul></div>`;
  return s;
}

/* ---------- scene ---------- */
function station(i) {
  const x = SX[i], {box, fy, P} = I, f = v => v.toFixed(1), x0 = x - 1.2;
  let g = `<polygon class="x24-hl" points="${I.pts([[x0 - .4, -2.2, 0], [x0 + 2.8, -2.2, 0], [x0 + 2.8, 1.5, 0], [x0 - .4, 1.5, 0]])}"/>`;
  g += box(x0, -2, 0, 2.4, 1.3, 1.2) + box(x0, -2, 1.2, 2.4, 3, .75);
  g += fy(1, x0 + .25, x0 + 2.15, 1.3, 1.85, 'scr');
  if (i === 0) g += box(x - .3, -1.2, 1.95, .6, .6, .4);
  if (i === 1) g += box(x0 + .2, -1.9, 1.95, .5, .5, .5, 'x24-lampb');
  if (i === 2) for (let k = 0; k < 4; k++) g += box(x0 + .25 + k * .55, -1.6, 1.95, .2, .2, .35);
  if (i === 3) for (let k = 0; k < 3; k++) g += fy(-.7, x0 + .3, x0 + 2.1, .2 + k * .32, .42 + k * .32, 'lt');
  const [sx, sy] = P(x, 1, 1.57), [lx, ly] = P(x, -2, 1.95), [cx, cy] = P(x + 1.3, -2, 1.95);
  g += `<text class="x24-scr" id="sc${i}" x="${f(sx)}" y="${f(sy + 4)}" text-anchor="middle"></text>`;
  g += `<text class="nm" x="${f(lx)}" y="${f(ly - 16)}" text-anchor="middle">${SNAME[i]}</text>`;
  g += `<text class="x24-cnt" id="ct${i}" x="${f(cx + 6)}" y="${f(cy - 2)}"></text>`;
  return `<g class="x24-st">${g}</g>`;
}
function binG(i) {
  const x = SX[i], {box, P} = I, [bx, by] = P(x, 3.2, 0);
  return box(x - .6, 2.1, 0, 1.2, 1, .35, 'x24-bin') + `<text class="x24-bn" id="bn${i}" x="${(bx + 6).toFixed(1)}" y="${(by + 16).toFixed(1)}" text-anchor="middle"></text>`;
}

TDX.add({
  id: 'b1-24',
  title: 'yield, RTY, escape, Cpk และ GR&R',
  sub: 'ตัวเลขเหล่านี้คือสิ่งที่ได้ยินทุกเช้าในประชุมไลน์ ใช้บอกว่า **ไลน์ดีแค่ไหน** และ **เราเชื่อเครื่องวัดได้หรือเปล่า**',
  cap: 'จำนวนบอร์ดและค่าที่วัดเป็นตัวอย่าง ก้อนหนึ่งบนสายพานแทนบอร์ดหลายแผ่น',
  alt: 'ไลน์ AOI AXI ICT FCT บนสายพาน มีกล่องของตก โต๊ะซ่อม และกราฟทางขวา',
  view: [1040, 490],
  css: `
#scene .x24-hl{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x24-st.on .x24-hl{opacity:1}
#scene .x24-st.on .ft,#scene .x24-st.on .fl,#scene .x24-st.on .fr{stroke:var(--y);stroke-width:2}
#scene .x24-scr{font:600 12px var(--mono);fill:var(--onb)}
#scene .x24-scr.bad{fill:#ffd0d0}
#scene .x24-cnt,#scene .x24-lb{font:600 12.5px var(--mono);fill:var(--ink)}
#scene .x24-bn{font:600 12.5px var(--mono);fill:var(--r)}
#scene .x24-bin{fill:var(--rsoft)!important;stroke:var(--r)!important}
#scene .x24-lampb{fill:var(--y)!important}
#scene .x24-tk rect{fill:var(--g);stroke:var(--pan);stroke-width:1.2}
#scene .x24-tk.bad rect{fill:var(--r)}#scene .x24-tk.fx rect,#scene .x24-tk.warn rect{fill:var(--y)}
#scene .x24-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x24-hd{font:600 14px var(--sans);fill:var(--ink)}
#scene .x24-tx{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x24-big{font:700 22px var(--mono);fill:var(--blue)}
#scene .x24-eq{font:600 14.5px var(--mono);fill:var(--ink)}
#scene .x24-bx{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.6}
#scene .x24-bx.g{fill:var(--gsoft);stroke:var(--g)}#scene .x24-bx.y{fill:var(--ysoft);stroke:var(--y)}
#scene text.g,#scene tspan.g{fill:var(--g)}#scene text.y,#scene tspan.y{fill:var(--yink)}#scene text.r,#scene tspan.r{fill:var(--r)}#scene text.b,#scene text.v{fill:var(--blue)}
#scene .x24-ar{fill:none;stroke-width:2.4}#scene .x24-ar.g{stroke:var(--g)}#scene .x24-ar.y{stroke:var(--y)}
#scene .x24-ax{stroke:var(--ink);stroke-width:1.6}
#scene .x24-bar{stroke-width:2;fill:var(--pan)}#scene .x24-bar.b{stroke:var(--blue)}#scene .x24-bar.g{stroke:var(--g)}#scene .x24-bar.r{stroke:var(--r)}
#scene .x24-cv{fill:none;stroke-width:2.4}#scene .x24-cv.b{stroke:var(--blue)}#scene .x24-cv.r{stroke:var(--r);stroke-dasharray:6 4}
#scene .x24-sp{stroke:var(--r);stroke-width:2.2}
#scene .x24-ff{fill:var(--y);opacity:.55}#scene .x24-es{fill:var(--r);opacity:.45}
#scene .x24-mn{stroke:var(--blue);stroke-width:1.4;stroke-dasharray:4 4}
#scene .x24-gap{stroke:var(--r);stroke-width:1.8}
#scene .x24-band{fill:var(--bsoft);opacity:.6}
#scene .x24-hb{fill:var(--bsoft);stroke:var(--blue);stroke-width:1}#scene .x24-hb.out{fill:var(--rsoft);stroke:var(--r)}
#scene .x24-rp{fill:var(--ysoft)!important;stroke:var(--y)!important}
.x24-in{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:12px 16px 4px}
.x24-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x24-in input,.x24-mini{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x24-mini{width:76px;height:34px}
.x24-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:10px 16px}
.x24-res div{border:1px solid var(--line2);padding:8px 10px;display:flex;flex-direction:column}
.x24-res span{font:500 12.5px var(--mono);color:var(--ink2)}.x24-res b{font:700 24px var(--mono)}.x24-res small{font:400 12.5px var(--mono);color:var(--ink2)}
.x24-res .g{color:var(--g)}.x24-res .y{color:var(--yink)}.x24-res .r{color:var(--r)}.x24-res .v,.x24-res .b{color:var(--blue)}
.x24-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x24-sl input{flex:1;min-width:140px;accent-color:var(--blue)}.x24-sl b{font:600 14px var(--mono);min-width:64px}
.x24-mx{border-collapse:collapse;margin:8px 16px 10px;font-size:14px;width:calc(100% - 32px)}
.x24-mx th{font:500 12.5px var(--mono);color:var(--ink2);padding:6px;text-align:left}
.x24-mx td{padding:8px;border:1px solid var(--line2);font:600 14px var(--mono)}
.x24-mx td small{display:block;font:400 12px var(--sans)}
.x24-mx .g{background:var(--gsoft);color:var(--g)}.x24-mx .y{background:var(--ysoft);color:var(--yink)}.x24-mx .r{background:var(--rsoft);color:var(--r)}
.x24-dots{position:relative;height:26px;margin:0 16px 6px;background:var(--line2)}
.x24-dots i{position:absolute;top:8px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--blue);opacity:.7}
.x24-dots u{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed var(--ink)}
`,
  steps: [
    {t: 'FPY กับ yield สุดท้าย',
      p: '`yield` คือจำนวนแผ่นที่ผ่านหารด้วยจำนวนแผ่นที่เข้า ส่วน `FPY` (first pass yield) จะนับเฉพาะแผ่นที่ **ผ่านตั้งแต่รอบแรก** แผ่นที่ต้องซ่อมก่อนถึงผ่านจะไม่ถูกนับ ไลน์จึงดู FPY เป็นหลัก เพราะ yield สุดท้ายดูดีเกินจริงจากการที่งานซ่อมถูกซ่อนไว้',
      kv: [['ตัวอย่างในหน้า', 'เข้า 500 แผ่น ผ่านรอบแรก 460 แผ่น fail 40 แผ่น และซ่อมแล้วผ่านอีก 38 แผ่น'], ['FPY', '460 ÷ 500 = 92%'], ['yield สุดท้าย', '498 ÷ 500 = 99.6%'], ['ส่วนต่างของสองค่า', 'คืองานซ่อมที่มองไม่เห็นถ้าดูแค่ yield สุดท้าย']],
      mis: ['พอ yield ตกก็โทษบอร์ดทันที ทั้งที่ fail อาจ **กระจุกอยู่ที่ fixture ตัวเดียว**'],
      q: {q: 'เข้า 200 แผ่น ผ่านรอบแรก 180 แผ่น ซ่อมแล้วผ่านอีก 15 แผ่น FPY เท่ากับเท่าไร', o: ['90%', '97.5%', '7.5%'], a: 0, w: 'FPY = 180 ÷ 200 = 90% เพราะแผ่นที่ซ่อมแล้วผ่านไม่นับรวมใน FPY'},
      say: ['yield คือเปอร์เซ็นต์ของบอร์ดที่ผ่าน เทียบกับบอร์ดที่เข้าสถานี',
        'ไลน์จะดูค่าที่เรียกว่า FPY ซึ่งนับเฉพาะบอร์ดที่ผ่านตั้งแต่รอบแรก',
        'ดูที่ก้อนสีเขียวบนสายพาน ก้อนที่ผ่าน ICT รอบแรกจะวิ่งต่อไปทางขวา ส่วนก้อนสีแดงที่ fail จะไปรอที่โต๊ะซ่อม',
        'ในตัวอย่าง เข้าห้าร้อยแผ่น ผ่านรอบแรกสี่ร้อยหกสิบแผ่น FPY จึงเท่ากับเก้าสิบสองเปอร์เซ็นต์',
        'บอร์ดที่ fail สี่สิบแผ่นถูกซ่อม แล้วผ่านในรอบที่สองอีกสามสิบแปดแผ่น ดูที่ก้อนสีเหลืองที่วิ่งกลับเข้า ICT',
        'ถ้านับรวมบอร์ดที่ซ่อมแล้ว yield สุดท้ายจะเป็นเก้าสิบเก้าจุดหกเปอร์เซ็นต์ ซึ่งดูดีมาก',
        'แต่ส่วนต่างระหว่างสองตัวเลขนี้คืองานซ่อมที่มองไม่เห็น ไลน์จึงดู FPY เป็นหลัก'],
      photos: [{f: 'pcb_test_fixture.jpg', t: 'ภาพวาด fixture แบบเตียงเข็มที่สถานีทดสอบอย่าง ICT ใช้ ฝาบนกดบอร์ดสีเขียวลงให้ปลายเข็มสีทองแตะพร้อมกัน'}]},
    {t: 'RTY คือ FPY ทุกสถานีคูณกัน',
      p: '`RTY` (rolled throughput yield) ตอบคำถามว่ามีกี่แผ่นที่ผ่าน **ทั้งไลน์โดยไม่ตกเลยสักสถานี** ให้เปลี่ยน % เป็นทศนิยมก่อน แล้วคูณ FPY ของทุกสถานีเข้าด้วยกัน ไลน์ที่มีสถานีมากขึ้นจึงมี RTY ต่ำลงเรื่อย ๆ',
      kv: [['ตัวอย่างในหน้า', '0.98 × 0.99 × 0.96 × 0.95 ≈ 0.885'], ['ถ้าเข้า 500 แผ่น', 'จะเหลือแผ่นที่ไม่ตกเลยราว 442 แผ่น ไม่ใช่ 475 แผ่น'], ['ไลน์ 10 สถานี', 'ถ้าแต่ละสถานีได้ 99% RTY จะเหลือราว 90%']],
      mis: ['ตอบ yield ของทั้งไลน์ด้วยตัวเลขของสถานีที่แย่ที่สุด ซึ่งผิด เพราะต้อง **คูณทุกสถานีเข้าด้วยกัน**'],
      q: {q: 'ไลน์มีสองสถานี แต่ละสถานีมี FPY 90% RTY เท่ากับเท่าไร', o: ['90%', '81%', '180%'], a: 1, w: 'RTY = 0.90 × 0.90 = 0.81 หรือ 81%'},
      say: ['ไลน์จริงมีหลายสถานีต่อกัน และแต่ละสถานีมี FPY ของตัวเอง',
        'ค่าที่เรียกว่า RTY ตอบว่ามีกี่แผ่นที่ผ่านทั้งไลน์โดยไม่ตกเลยสักสถานี',
        'ดูที่ก้อนบนสายพาน ทุกสถานีจะมีบางก้อนตกลงกล่องสีแดง และแท่งในกราฟทางขวาจะเตี้ยลงทีละสถานี',
        'ในตัวอย่าง AOI ได้เก้าสิบแปด AXI ได้เก้าสิบเก้า ICT ได้เก้าสิบหก และ FCT ได้เก้าสิบห้าเปอร์เซ็นต์',
        'วิธีคิดคือเปลี่ยนเป็นทศนิยมแล้วคูณกันทั้งหมด จะได้ประมาณศูนย์จุดแปดแปดห้า',
        'ถ้าเข้าห้าร้อยแผ่น จะเหลือแผ่นที่ไม่ตกเลยราวสี่ร้อยสี่สิบสองแผ่น ไม่ใช่สี่ร้อยเจ็ดสิบห้าแผ่นที่คิดจากสถานีแย่สุด',
        'จำไว้ว่าต้องคูณทุกสถานี และยิ่งไลน์มีสถานีมาก RTY ก็ยิ่งต่ำ'],
      photos: [{f: 'aoi_machine.jpg', t: 'ภาพวาดเครื่อง AOI: กล้อง CCD เรียงเป็นแถวอยู่เหนือบอร์ดที่วิ่งผ่านบนสายพาน คอยหาชิ้นส่วนที่หายหรือเลื่อน'},
        {f: 'xray_bga_joint.jpg', t: 'ภาพเอกซเรย์แบบที่ AXI เห็น: จุดเทาแต่ละจุดคือลูกบัดกรีหนึ่งลูกใต้ชิป ต้องกลม ขนาดเท่ากัน และเรียงห่างเท่ากัน'}]},
    {t: 'false fail กับ escape',
      p: 'การทดสอบพลาดได้สองทาง `false fail` คือบอร์ดดีแต่ตก ทำให้เสียเวลาและต้องรื้อซ่อมของดี ส่วน `escape` คือบอร์ดเสียแต่ผ่าน ทำให้ของเสียหลุดไปสถานีหลังหรือถึงมือลูกค้า ถ้าตั้งเกณฑ์ (limit) **แคบไป false fail จะเพิ่ม แต่ถ้ากว้างไป escape จะเพิ่ม**',
      kv: [['escape ppm', 'เครื่องที่ยืนยันว่าเสีย ÷ เครื่องที่ส่งในช่วงเดียวกัน × 1,000,000 โดยนับเป็นเครื่อง ไม่นับอาการที่ซ้ำกัน'], ['ตัวอย่างในหน้า', 'ส่งไป 20,000 เครื่อง ลูกค้าเจอเสีย 3 เครื่อง เท่ากับ `150 ppm`'], ['เมื่อเจอ escape', 'ยืนยันก่อนว่าเสียจริง แล้วหาสถานีที่ **ควร** จับได้ จากนั้นใช้ MES หาบอร์ดที่อาจเสียแบบเดียวกันมากันไว้ (`containment`) และแก้ที่สถานีนั้น'], ['ทำไมต้องหาสถานี', 'เพราะ escape แปลว่ามีสถานีหนึ่งที่ควรจับได้แต่จับไม่ได้']],
      mis: ['ขยายเกณฑ์ให้กว้างขึ้นเพื่อลด false fail แต่ลืมไปว่า **escape จะเพิ่มขึ้นตามมา**'],
      q: {q: 'ส่งไป 50,000 เครื่อง ลูกค้ายืนยันว่าเสีย 5 เครื่อง escape เท่ากับกี่ ppm', o: ['10 ppm', '100 ppm', '1,000 ppm'], a: 1, w: '5 ÷ 50,000 × 1,000,000 = 100 ppm'},
      say: ['การทดสอบไม่ได้ถูกเสมอ มันพลาดได้สองทาง',
        'ทางแรกเรียกว่า false fail คือบอร์ดดีแต่ตก ทำให้เสียเวลาและต้องรื้อซ่อมของดี',
        'ทางที่สองเรียกว่า escape คือบอร์ดเสียแต่ผ่าน ทำให้ของเสียหลุดไปสถานีหลังหรือถึงมือลูกค้า',
        'ดูที่จอของ FCT ค่าที่วัดได้ของแต่ละก้อนจะขึ้นบนจอ ก้อนที่ค่าอยู่นอกเกณฑ์จะตกลงกล่อง ส่วนก้อนที่อยู่ในเกณฑ์จะผ่านไป',
        'มีก้อนหนึ่งที่เป็นบอร์ดเสียแต่วัดได้ 3.43 โวลต์ ซึ่งยังอยู่ในเกณฑ์ มันจึงหลุดออกไป นี่คือ escape',
        'ถ้าตั้งเกณฑ์แคบไป false fail จะเพิ่ม แต่ถ้ากว้างไป escape จะเพิ่ม ลองเลื่อนเกณฑ์ในการ์ดด้านล่างดู',
        'escape ที่ลูกค้าเจอนับเป็น ppm เช่นส่งไปสองหมื่นเครื่อง ลูกค้าเจอเสียสามเครื่อง เท่ากับหนึ่งร้อยห้าสิบ ppm']},
    {t: 'Cp Cpk และ GR&R',
      p: '`Cp` = (USL − LSL) ÷ 6σ ดูแค่ว่าข้อมูลกระจายกว้างแค่ไหน ส่วน `Cpk` = ระยะจาก mean ถึงขอบ spec ที่ **ใกล้กว่า** ÷ 3σ จึงดูทั้งความกว้างและการเยื้อง ค่าที่เห็นกระจายมาจากบอร์ดที่ต่างกันจริงรวมกับเครื่องวัดที่แกว่ง เราจึงต้องเช็ก `GR&R` ก่อนจะเชื่อ Cpk',
      kv: [['Cpk 1.00', 'ขอบที่ใกล้สุดห่างจาก mean 3σ พอดี ถ้าค่าอยู่กลางและกระจายแบบปกติ จะหลุดราว 0.27%'], ['Cpk 1.33', 'หลายอุตสาหกรรมใช้เป็นขั้นต่ำของสินค้าที่ผลิตอยู่แล้ว'], ['Cpk 1.67', 'มักใช้กับของใหม่ หรือของที่สำคัญต่อความปลอดภัย'], ['%GRR', 'ต่ำกว่า 10% ใช้ได้ 10–30% อาจรับได้ และเกิน 30% ใช้ไม่ได้ (แนวทาง AIAG) แต่ลูกค้าและโรงงานมักตั้งเกณฑ์เอง จึงควร **ใช้เกณฑ์ของโรงงาน**']],
      mis: ['เห็น Cpk ดีแล้วเชื่อเลย ทั้งที่ยังไม่เคยทำ GR&R ตัวเลขนี้จึง **ยังเชื่อได้ไม่เต็มร้อย**'],
      q: {q: 'spec คือ 3.15 ถึง 3.45 V ค่า σ เท่ากับ 0.03 และ mean อยู่ที่ 3.36 Cpk เท่ากับเท่าไร', o: ['1.67', '1.00', '0.50'], a: 1, w: 'ขอบที่ใกล้กว่าคือ 3.45 ซึ่งห่างจาก mean 0.09 เมื่อหารด้วย 3 × 0.03 จะได้ 1.00'},
      say: ['Cp กับ Cpk เป็นตัวเลขที่บอกว่าค่าที่วัดได้อยู่ห่างจากขอบ spec แค่ไหน',
        'ดูที่กราฟทางขวา เส้นแดงสองเส้นคือขอบล่างกับขอบบนของ spec คือ 3.15 กับ 3.45 โวลต์',
        'แต่ละก้อนที่ผ่าน FCT จะถูกวัด แล้วค่าของมันจะตกลงไปเป็นแท่งในกราฟ เมื่อสะสมมากขึ้นก็จะเห็นรูปทรงระฆัง',
        'ค่าซิกมาบอกว่าข้อมูลกระจายกว้างแค่ไหน ถ้ากระจายแบบปกติ เกือบทั้งหมดจะอยู่ในช่วงค่าเฉลี่ยบวกลบสามซิกมา',
        'Cpk คิดจากระยะระหว่างค่าเฉลี่ยกับขอบที่ใกล้กว่า หารด้วยสามซิกมา ถ้าค่าเฉลี่ยอยู่ที่ 3.30 และซิกมาเท่ากับ 0.03 จะได้ Cpk ประมาณ 1.67',
        'ถ้าค่าเฉลี่ยเลื่อนไปที่ 3.36 โดยซิกมาเท่าเดิม Cpk จะเหลือ 1.00 ทั้งที่ความกว้างยังเท่าเดิม',
        'ค่าที่เห็นกระจายมาจากบอร์ดที่ต่างกันจริง รวมกับเครื่องวัดที่แกว่ง เราจึงต้องเช็ก GR&R ก่อนจะเชื่อ Cpk'],
      photos: [{f: 'scr_control_chart.jpg', t: 'กราฟคุมกระบวนการแบบที่เจอในโรงงาน: แถบเขียวตรงกลางคือปกติ แถบแดงคือเกินขอบ และจุดสีแดงด้านบนคือค่าที่หลุดขอบ'}]}
  ],
  draw(api) {
    I = api.iso(21, 114, 112);
    const {poly, box, P} = I, f = v => v.toFixed(1), w = .45;
    let s = I.grid(-5, 22, -3, 8);
    s += poly([[ENT - .6, -w, 0], [EXT + .6, -w, 0], [EXT + .6, w, 0], [ENT - .6, w, 0]], 'belt');
    s += `<polyline class="rail" points="${[[ENT, 0], [EXT, 0]].map(([a, b]) => P(a, b).map(f).join(',')).join(' ')}"/>`;
    s += box(ENT - 1.4, -.8, 0, 1.2, 1.6, .5, 'lt') + box(EXT + .3, -.8, 0, 1.2, 1.6, .5, 'lt');
    const [ex, ey] = P(EXT + .9, .8, 0), [nx, ny] = P(ENT - .8, .8, 0);
    s += `<text class="x24-lb" x="${f(nx)}" y="${f(ny + 18)}" text-anchor="middle">เข้า</text><text class="x24-lb" id="ex" x="${f(ex)}" y="${f(ey + 18)}" text-anchor="middle"></text>`;
    s += [0, 1, 2, 3].map(binG).join('');
    s += box(10.2, 4.9, 0, 2.8, 1.5, .9, 'x24-rp') + box(10.6, 5.2, .9, .9, .7, .08) + box(12.1, 5.3, .9, .15, .15, .6);
    const [rx, ry] = P(11.6, 6.4, 0);
    s += `<text class="x24-lb" x="${f(rx)}" y="${f(ry + 18)}" text-anchor="middle">โต๊ะซ่อม</text><text class="x24-bn" id="rp" x="${f(rx)}" y="${f(ry + 36)}" text-anchor="middle"></text>`;
    s += [0, 1, 2, 3].map(station).join('');
    for (let k = 0; k < POOL; k++) s += `<g class="x24-tk" id="tk${k}" style="opacity:0"><rect x="-8" y="-6" width="16" height="9" rx="2"/></g>`;
    s += `<g transform="translate(${PX},${PY})"><rect class="x24-frame" x="0" y="0" width="${PW}" height="${PH}"/><g id="x24-pan"></g></g>`;
    return s;
  },
  before(api, k) {
    G.ep++; G.cu++; Object.assign(D, {mode: 'first', force: [], m: C.m, s: C.s, sm: C.sm, arr: [], pass: 0, fail: 0, fixN: 0});
    clearScene(api); panel(api, k);
    api.cardB('ตัวนับ', '', '<p class="defnote" style="margin-top:14px">กด PLAY เพื่อให้บอร์ดเริ่มวิ่ง</p>');
    if (k === 0) pvFpy(api, 0, 0);
    if (k === 1) pvBars(api, -1, 0);
    if (k === 2) pvLim(api);
    if (k === 3) { pvCpk(api, C.m, Math.hypot(C.s, C.sm)); pvHist(api, []); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  // boards keep flowing for the whole time the teacher talks; cue() steers what they show
  async play(api, k) {
    if (k === 0) api.cardB('ตัวนับ', 'ICT', '<p class="defnote" style="margin-top:14px">ตัวเลขในกราฟทางขวาจะนับตามที่ครูอธิบาย</p>');
    if (k === 1) api.cardB('ตัวนับ', 'ทั้งไลน์', `<div class="mes"><table><thead><tr><th>สถานี</th><th>FPY</th><th>เหลือ</th></tr></thead><tbody>${remain().slice(1).map((v, i) => `<tr><td>${SNAME[i]}</td><td>${Y[i]}%</td><td>≈${Math.round(v)}</td></tr>`).join('')}</tbody></table></div>`);
    if (k === 2) api.cardB('ผลเทียบกับความจริง', 'ค่าเป็นตัวอย่าง', '<p class="defnote" style="margin-top:14px">ก้อนเหลือง = false fail · ก้อนแดงที่หลุดออกขวา = escape</p>');
    api.pan(bp(k === 0 ? 11 : k === 1 ? 8 : 16)[0]);
    let n = 0;
    for (;;) {
      spawn(api, k); n++;
      await api.sleep(GAP[k]);
      if (!talking() && n > 8) break;
    }
    await api.sleep(1200);
  },
  cue(api, k, i) {
    const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api));
  },
  lab: {
    name: 'วัดจริงแล้วหา Cpk', run: 'วัด',
    say: ['ห้องนี้ให้ลองตั้งไลน์เอง แล้ววัดจริงหนึ่งร้อยยี่สิบบอร์ด',
      'ตั้งค่าเฉลี่ยและการกระจายของบอร์ด แล้วตั้งว่าเครื่องวัดแกว่งมากแค่ไหน จากนั้นกดวัด',
      'ดูว่า Cpk ที่คำนวณจากข้อมูลต่ำกว่า Cpk ของบอร์ดจริงแค่ไหน เมื่อเครื่องวัดแกว่งมากขึ้น',
      'ลองกดวัดบอร์ดเดิมซ้ำสิบครั้ง เพื่อดูว่าเครื่องวัดให้เลขเดิมหรือเปล่า'],
    photos: [{f: 'scr_control_chart.jpg', t: 'ค่าที่วัดจริงจะแกว่งขึ้นลงแบบเส้นสีน้ำเงินนี้ ถ้าแกว่งกว้างจนแตะแถบแดง ให้สงสัยทั้งบอร์ดและเครื่องวัด'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; Object.assign(D, {force: [], arr: []});
      clearScene(api); panel(api, 4); pvHist(api, []); pvCpk(api, LBS.m, Math.hypot(LBS.s, LBS.sm), LABNOTE);
      api.cardB('คำนวณจากค่าที่วัดได้', '', '<p class="defnote" style="margin-top:14px">กด วัด เพื่อเริ่ม</p>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      G.ep++; G.cu++; clearScene(api); pvHist(api, []);
      const arr = await cpkRun(api, LABN, LBS.m, LBS.s, LBS.sm, 0), st = stats(arr);
      stOn(api, -1);
      api.chip(PX + 20, PY + 64, `Cpk จากข้อมูลได้ ${cpk(st.m, st.s).cpk.toFixed(2)} ส่วนของบอร์ดจริงคือ ${cpk(LBS.m, LBS.s).cpk.toFixed(2)}`);
      api.side(labSide(api, st));
    }
  }
});
}
