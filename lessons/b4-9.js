/* เครื่องมือทดสอบสวิตช์ · หน้า 9 โหลดอิเล็กทรอนิกส์: โหมด CC CV CR CP
   Facts: TestBench/handbook/summary5/p09_eload.py (B&K 8600 manual, Chroma 63600 datasheet, Keysight N3300A guide as cited there)
   + standard bench practice for any e-load: input off while wiring, keep vents clear.
   Real computation: the current each mode draws from the DUT (CC: I = set, CR: I = V ÷ R, CP: I = P ÷ V,
   CV against a current-limited source: the source's limit at the set voltage), heat P = V × I, Von,
   short ≈ 110 % of the selected range, the load's own CURR:PROT trip. */
{
const E = TDX.api.esc;
let CT = 0, LIVE = false;
/* ---------- model ---------- */
// src 'psu' = regulated 12 V PSU (vdut), src 'lim' = current-limited source (charger), open-circuit 12 V, limit lim (ตัวอย่าง)
const S = {mode: 'CC', cc: 50, cv: 5, cr: .24, cp: 600, vdut: 12, src: 'psu', lim: 20, on: true, prot: 60, protOn: true, von: 0, short: false, range: 60, wired: true, trip: false, fight: 0};
const MODE = {
  CC: {n: 'กระแสคงที่', u: 'A', key: 'cc', f: 'I = ค่าที่ตั้ง', cmd: 'FUNC CURR', set: 'CURR'},
  CV: {n: 'แรงดันคงที่', u: 'V', key: 'cv', f: 'ดึงเท่าที่ต้องใช้กด V', cmd: 'FUNC VOLT', set: 'VOLT'},
  CR: {n: 'ความต้านทานคงที่', u: 'Ω', key: 'cr', f: 'I = V ÷ R', cmd: 'FUNC RES', set: 'RES'},
  CP: {n: 'กำลังคงที่', u: 'W', key: 'cp', f: 'I = P ÷ V', cmd: 'FUNC POW', set: 'POW'}
};
const setOf = (s = S) => s[MODE[s.mode].key];
function op(s = S) {
  const off = {i: 0, v: s.src === 'psu' ? s.vdut : 12, p: 0, note: ''};
  if (!s.wired || !s.on || s.trip) return off;
  let i = 0, v = s.src === 'psu' ? s.vdut : 12, note = '';
  if (v <= s.von) return {...off, note: 'แรงดันยังไม่เกิน Von โหลดจึงยังไม่ดึง'};
  if (s.short) {
    if (s.mode === 'CV') { v = 0; i = s.src === 'lim' ? s.lim : 1.1 * s.range; note = 'โหมด CV ลัดด้วยการตั้ง 0 V'; }
    else { i = 1.1 * s.range; note = 'ลัด ดึงราว 110% ของช่วงกระแส'; }
    if (s.src === 'lim' && i > s.lim) { i = s.lim; v = 0; }
    return {i, v: s.src === 'psu' && s.mode !== 'CV' ? v : v, p: i * v, note};
  }
  if (s.src === 'psu') {
    if (s.mode === 'CC') i = s.cc;
    if (s.mode === 'CR') i = v / s.cr;
    if (s.mode === 'CP') i = s.cp / v;
    if (s.mode === 'CV') { if (s.cv < v) { i = 30 + 25 * Math.abs(Math.sin(s.fight)); note = 'PSU กับโหลดแย่งกันคุมแรงดัน ค่าแกว่ง'; } else i = 0; }
  } else {
    const L = s.lim, V0 = 12;
    if (s.mode === 'CC') { if (s.cc <= L) i = s.cc; else { i = L; v = .3; note = 'ดึงเกินขีดของแหล่งจ่าย แรงดันจึงยุบ'; } }
    if (s.mode === 'CV') { if (s.cv < V0) { i = L; v = s.cv; note = 'แหล่งจ่ายชนขีดจำกัดกระแส จออ่านค่าขีดนั้น'; } }
    if (s.mode === 'CR') { i = Math.min(V0 / s.cr, L); v = i * s.cr; }
    if (s.mode === 'CP') { if (s.cp / V0 <= L) i = s.cp / V0; else { i = L; v = s.cp / L; note = 'แหล่งจ่ายให้ได้ไม่พอ แรงดันจึงตก'; } }
  }
  return {i, v, p: i * v, note};
}
const f2 = v => (+v).toFixed(2), f1 = v => (+v).toFixed(1);
const fset = (m, x) => m === 'CR' ? (+x).toFixed(3) + ' Ω' : m === 'CP' ? (+x).toFixed(0) + ' W' : f2(x) + ' ' + MODE[m].u;

/* ---------- scene geometry ---------- */
let I;
const K = 50, X0 = 2, FY = 1.4, W = 6.5, H = 3.4, D0 = -2;      // e-load box: x 2..8.5, y -2..1.4, h 3.4
const LOOPS = {};
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 26) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
let FP;                                                             // front-panel point (u, v) -> screen
let SCPI = [];                                                       // lines on the laptop screen

function panel(api) {
  const o = op(), on = S.on && S.wired && !S.trip;
  api.q('#x49-lv').textContent = f2(Math.max(0, o.v)) + ' V';
  api.q('#x49-li').textContent = f2(o.i) + ' A';
  api.q('#x49-lm').textContent = `${S.mode} ${fset(S.mode, setOf())}`;
  api.q('#x49-lp').textContent = S.trip ? 'PROT' : on ? f1(o.p) + ' W' : 'OFF';
  Object.keys(MODE).forEach(m => api.q('#x49-k' + m).classList.toggle('on', S.mode === m));
  api.q('#x49-inl').classList.toggle('on', on);
  api.q('#x49-dutl').textContent = S.src === 'psu' ? 'PSU 12 V (DUT)' : 'แหล่งจำกัดกระแส 20 A';
  api.qa('.x49-wire').forEach(w => w.classList.toggle('off', !S.wired));
  api.q('#x49-shortb').style.opacity = S.short ? 1 : 0;
  // heat waves grow with the watts the load is burning
  const heat = Math.min(1, o.p / 700);
  api.qa('.x49-heat').forEach(h => h.style.opacity = on ? (.15 + .85 * heat).toFixed(2) : 0);
  api.q('#x49-scr').innerHTML = SCPI.slice(-6).map((l, k) => txt(.16, .4 + k * .34, E(l), 'x49-code' + (l.startsWith('#') ? ' cm' : ''), 'start')).join('');
}
const hl = (api, id) => api.qa('.x49-hl').forEach(e => e.classList.toggle('on', !!id && (Array.isArray(id) ? id.includes(e.id) : e.id === id)));
const hideDots = api => api.qa('.x49-dot').forEach(d => d.style.opacity = 0);
const talking = () => !!document.querySelector('#teach li.now');
let PH = 0;                                                         // phase for fan and heat waves
function lap(api, glow) {
  const o = op(), ds = api.qa('.x49-dot'), pts = LOOPS.loop;
  const n = o.i > .05 ? ds.length : 0, ms = o.i > .05 ? Math.max(700, 5200 / Math.sqrt(o.i + 1)) : 1400;
  ds.forEach((d, j) => d.style.opacity = j < n ? 1 : 0);
  const waves = api.qa('.x49-heat'), fan = api.q('#x49-fan');
  return api.tween(ms, (e, k) => {
    for (let j = 0; j < n; j++) api.at(ds[j], ptAt(pts, (k + j / n) % 1));
    PH += .04 + Math.min(.25, o.p / 3000);
    fan.setAttribute('transform', `translate(1.7 1.7) rotate(${(PH * 40 % 360).toFixed(1)})`);
    waves.forEach((w, j) => { const t = (PH * .12 + j / waves.length) % 1; w.setAttribute('transform', `translate(${(Math.sin(PH + j) * 3).toFixed(1)} ${(-t * 34).toFixed(1)})`); });
    glow?.(e, k);
  });
}
const KT = {};
async function turn(api, key, to, ms = 900, after) { const from = S[key], id = KT[key] = (KT[key] || 0) + 1; await api.tween(ms, e => { if (KT[key] === id) { S[key] = from + (to - from) * e; panel(api); after?.(); } }); if (KT[key] === id) { S[key] = to; panel(api); after?.(); } }
let DS = 0;
function settle(api, sel, from, to, ms = 1100, d = 2, unit = '') {
  const id = ++DS, el = api.q(sel);
  return api.tween(ms, (e, k) => { if (id === DS) el.textContent = (k < 1 ? from + (to - from) * e + (1 - k) * Math.sin(k * 20) * Math.abs(to - from) * .06 : to).toFixed(d) + unit; });
}
// SCPI lines typed onto the laptop, one character group at a time
async function typeLine(api, line) {
  SCPI.push(''); const k = SCPI.length - 1;
  for (let c = 1; c <= line.length; c += 2) { SCPI[k] = line.slice(0, c); panel(api); await api.sleep(45); }
  SCPI[k] = line; panel(api);
}

/* ---------- card B: the load's own readout ---------- */
function readout(api, extra = '') {
  const o = op(), on = S.on && S.wired && !S.trip;
  api.cardB('จอของโหลดตอนนี้', 'ค่าที่โหลดวัดได้', `<div class="x49-ro">
    <div>โหมด</div><div><b>${S.mode}</b> ${MODE[S.mode].n}</div>
    <div>ค่าที่ตั้ง</div><div>${fset(S.mode, setOf())}</div>
    <div>สูตรกระแส</div><div>${MODE[S.mode].f}</div>
    <div>แรงดันที่ DUT</div><div>${f2(Math.max(0, o.v))} V</div>
    <div>กระแสที่ดึง</div><div><b>${f2(o.i)} A</b></div>
    <div>ความร้อนในโหลด</div><div>${f1(o.p)} W</div>
    <div>อินพุต</div><div>${S.trip ? api.res('ตัดเพราะเกิน CURR:PROT', 'bad') : on ? api.res('INP 1 กำลังดึง', 'ok') : api.res('INP 0 ปิดอยู่', 'done')}</div></div>
    ${o.note ? `<p class="defnote x49-note">${E(o.note)}</p>` : ''}${extra}`);
}

/* ---------- card A: one interactive per step ---------- */
const sl = (id, lab, min, max, step, val, show) => `<label class="x49-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
function chart(modes, pt) {                                         // V–I plane like the page: x = DUT voltage, y = current
  const Wc = 300, Hc = 160, vm = 14, im = 70, X = v => 34 + v / vm * (Wc - 44), Y = i => Hc - 24 - Math.min(i, im) / im * (Hc - 36);
  let s = `<svg class="x49-ch" viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="กราฟกระแสที่โหลดดึงเทียบกับแรงดันของ DUT"><line class="ax" x1="34" y1="${Hc - 24}" x2="${Wc - 6}" y2="${Hc - 24}"/><line class="ax" x1="34" y1="${Hc - 24}" x2="34" y2="8"/>
    <text x="${Wc - 8}" y="${Hc - 30}" text-anchor="end">แรงดัน DUT (V)</text><text x="30" y="16" text-anchor="end">A</text>`;
  [0, 4, 8, 12].forEach(v => s += `<text x="${X(v)}" y="${Hc - 12}" text-anchor="middle">${v}</text>`);
  [25, 50].forEach(i => s += `<text x="30" y="${Y(i) + 4}" text-anchor="end">${i}</text>`);
  for (const m of modes) {
    if (m === 'CC') s += `<line class="m CC" x1="${X(.5)}" y1="${Y(S.cc)}" x2="${X(13.5)}" y2="${Y(S.cc)}"/>`;
    if (m === 'CV') s += `<line class="m CV" x1="${X(S.cv)}" y1="${Y(0)}" x2="${X(S.cv)}" y2="${Y(im)}"/>`;
    if (m === 'CR') s += `<line class="m CR" x1="${X(0)}" y1="${Y(0)}" x2="${X(Math.min(vm, im * S.cr))}" y2="${Y(Math.min(im, vm / S.cr))}"/>`;
    if (m === 'CP') s += `<polyline class="m CP" points="${Array.from({length: 40}, (_, k) => { const v = S.cp / im + (vm - S.cp / im) * k / 39; return `${X(v).toFixed(1)},${Y(S.cp / v).toFixed(1)}`; }).join(' ')}"/>`;
  }
  if (S.protOn && modes.length > 1) s += `<line class="prot" x1="${X(0)}" y1="${Y(S.prot)}" x2="${X(vm)}" y2="${Y(S.prot)}"/><text x="${Wc - 8}" y="${Y(S.prot) - 4}" text-anchor="end">CURR:PROT</text>`;
  for (const [v, i, c] of pt) s += `<circle class="pt ${c}" cx="${X(v).toFixed(1)}" cy="${Y(i).toFixed(1)}" r="6"/>`;
  return s + '</svg>';
}
function card0(api) {
  const o = op();
  api.cardA('ไฟที่ดึงมากลายเป็นความร้อน', 'ลากแรงดันและกระแส', `${sl('x49-v0', 'แรงดัน', 1, 54, .5, S.vdut, f1(S.vdut) + ' V')}${sl('x49-i0', 'กระแส', 0, 60, 1, S.cc, S.cc.toFixed(0) + ' A')}
    <div class="x49-ro"><div>ความร้อนในโหลด</div><div>${f1(S.vdut)} V × ${S.cc.toFixed(0)} A = <b>${f1(o.p)} W</b></div></div>
    <div class="x49-heatbar"><i style="width:${Math.min(100, o.p / 30)}%"></i></div>
    <p class="defnote">ไฟทุกวัตต์ที่โหลดดึงมาจะกลายเป็นความร้อนในตัวโหลด ${o.p >= 500 ? '<b>ตอนนี้ร้อนหลายร้อยวัตต์</b> ช่องลมต้องโล่งและห้ามมีสายกองทับ' : 'ยิ่งดึงมาก โหลดก็ยิ่งร้อน พัดลมจึงต้องทำงานตลอด'}</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x49-v0') S.vdut = +e.target.value; else if (id === 'x49-i0') S.cc = +e.target.value; else return;
    panel(api); readout(api); card0(api); document.getElementById(id)?.focus();
  };
}
function card1(api) {
  const o = op(), cc = S.mode === 'CC';
  api.cardA('CC กับ CV ดึงต่างกันอย่างไร', 'เลือกโหมดแล้วลากดู', `<div class="defs" style="padding-bottom:0">${btns([['CC', 'CC กระแสคงที่'], ['CV', 'CV แรงดันคงที่']], S.mode, 'm1')}</div>
    ${chart([S.mode], [[Math.max(0, o.v), o.i, S.mode]])}
    ${cc ? sl('x49-c1', 'ตั้ง CC', 0, 60, 1, S.cc, S.cc.toFixed(0) + ' A') + sl('x49-d1', 'V ของ DUT', 10, 12.5, .05, S.vdut, f2(S.vdut) + ' V')
      : `<div class="defs" style="padding:6px 16px 0">${btns([['lim', 'แหล่งจำกัดกระแส 20 A'], ['psu', 'PSU คุมแรงดัน 12 V']], S.src, 's1')}</div>` + sl('x49-c1v', 'ตั้ง CV', 1, 11, .5, S.cv, f2(S.cv) + ' V')}
    <p class="defnote">${cc ? `โหมด CC ดึง <b>${S.cc.toFixed(0)} A</b> ไม่ว่าแรงดันของ DUT จะเป็น ${f2(S.vdut)} V หรือเท่าไรก็ตาม จุดสีจึงเลื่อนไปตามแนวนอนเท่านั้น`
      : S.src === 'lim' ? `โหลดดึงจนแหล่งจ่ายชนขีด 20 A แรงดันจึงลงมาอยู่ที่ <b>${f2(S.cv)} V</b> และจอบอกกระแสที่ขีดจำกัดคือ <b>${f2(o.i)} A</b>` : '<b>PSU คุมแรงดันอยู่แล้ว</b> โหลด CV จึงแย่งคุมแรงดันกับ PSU กระแสแกว่งไปมา ห้ามใช้คู่นี้'}</p>`);
  api.A.oninput = e => {
    const id = e.target.id, v = +e.target.value;
    if (id === 'x49-c1') S.cc = v; else if (id === 'x49-d1') S.vdut = v; else if (id === 'x49-c1v') S.cv = v; else return;
    panel(api); readout(api); card1(api); document.getElementById(id)?.focus();
  };
  api.A.onclick = e => {
    const m = e.target.closest('[data-m1]'), s = e.target.closest('[data-s1]');
    if (m) { S.mode = m.dataset.m1; S.src = S.mode === 'CV' ? 'lim' : 'psu'; S.vdut = 12; }
    else if (s) S.src = s.dataset.s1; else return;
    panel(api); readout(api); card1(api);
  };
}
function card2(api) {
  const v = S.vdut, cc = S.cc, cr = v / S.cr, cp = S.cp / v, mx = 70, row = (n, a, cls) => `<div class="x49-bar ${cls}"><span>${n}</span><i style="width:${Math.min(100, a / mx * 100)}%"></i><b>${f1(a)} A</b></div>`;
  api.cardA('แรงดันตก แต่ละโหมดดึงเท่าไร', 'ค่าตั้งเป็นตัวอย่าง', `${sl('x49-d2', 'V ของ DUT', 10, 12.5, .05, v, f2(v) + ' V')}
    <div class="x49-bars">${row('CC 50 A', cc, 'CC')}${row(`CR ${S.cr.toFixed(2)} Ω`, cr, 'CR')}${row(`CP ${S.cp.toFixed(0)} W`, cp, 'CP')}
    <div class="x49-protl" style="left:calc(100px + (100% - 182px) * ${Math.min(1, S.prot / mx).toFixed(3)})"><em>CURR:PROT ${S.prot.toFixed(0)} A</em></div></div>
    ${sl('x49-p2', 'CURR:PROT', 40, 70, 1, S.prot, S.prot.toFixed(0) + ' A')}
    <p class="defnote">ที่ ${f2(v)} V โหมด CR ดึง ${f2(v)} ÷ ${S.cr.toFixed(2)} = <b>${f1(cr)} A</b> ส่วนโหมด CP ดึง ${S.cp.toFixed(0)} ÷ ${f2(v)} = <b>${f1(cp)} A</b> ${cp > S.prot ? '<b class="x49-bad">ซึ่งเกินขีดป้องกันที่ตั้งไว้ โหลดจะตัดอินพุตเอง</b>' : v < 12 ? 'แรงดันยิ่งตก CP ยิ่งดึงเพิ่ม จึงต้องตั้งขีดป้องกันกันไว้' : ''}</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x49-d2') S.vdut = +e.target.value; else if (id === 'x49-p2') S.prot = +e.target.value; else return;
    S.trip = S.mode === 'CP' && S.protOn && op({...S, trip: false}).i > S.prot;
    panel(api); readout(api); card2(api); document.getElementById(id)?.focus();
  };
}
const C3 = {mode: 'CC', val: 5, von: 0, latch: false, short: false, range: 'ต่ำ'};
function card3(api) {
  const m = MODE[C3.mode], unit = {CC: 'A', CV: 'V', CR: 'Ω', CP: 'W'}[C3.mode], rng = C3.range === 'ต่ำ' ? 6 : 60;
  const lines = ['*RST', m.cmd, `${m.set} ${C3.val}`, ...(C3.von ? [`VOLT:ON ${C3.von}`] : []), ...(C3.latch ? ['VOLT:LATC 1'] : []), 'INP 1', ...(C3.short ? ['INP:SHOR 1'] : [])];
  const shortTxt = C3.short ? (C3.mode === 'CV' ? 'ในโหมด CV การลัดคือการตั้งแรงดันเป็น 0 V' : C3.mode === 'CP' ? 'คู่มือ B&K ใช้ INP:SHOR ในโหมด CC หรือ CR' : `ช่วงกระแส ${rng} A (ตัวอย่าง) โหลดจะดึงราว 1.1 × ${rng} = <b>${(1.1 * rng).toFixed(1)} A</b>`) : '';
  api.cardA('สั่งโหลดด้วย SCPI (คู่มือ B&K 8600)', 'เลข 5 คือตัวอย่างในคู่มือ', `<div class="defs" style="padding-bottom:4px">${btns(Object.keys(MODE).map(k => [k, k]), C3.mode, 'm3')}</div>
    <pre class="x49-pre">${lines.map(l => E(l)).join('\n')}</pre>
    ${sl('x49-von', 'Von', 0, 11, .5, C3.von, C3.von ? C3.von.toFixed(1) + ' V' : 'ไม่ตั้ง')}
    <div class="defs" style="padding-top:4px">${btns([[1, 'ดึงต่อแม้ V ตก (LATC)']], C3.latch ? 1 : 0, 'lt')}${btns([[1, 'จำลองลัด']], C3.short ? 1 : 0, 'sh')}${C3.short && C3.mode !== 'CV' ? btns([['ต่ำ', 'ช่วง 6 A'], ['สูง', 'ช่วง 60 A']], C3.range, 'rg') : ''}</div>
    <p class="defnote">โหมด ${C3.mode} ตั้ง ${C3.val} ${unit} ${C3.von ? `โหลดจะรอจนแรงดันเกิน ${C3.von.toFixed(1)} V ก่อนเริ่มดึง${C3.latch ? ' และดึงต่อแม้แรงดันตกลงภายหลัง' : ''}` : 'และไม่ได้ตั้ง Von โหลดจึงดึงทันทีที่สั่ง INP 1'} ${shortTxt}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m3) C3.mode = b.dataset.m3; else if (b.dataset.lt) C3.latch = !C3.latch; else if (b.dataset.sh) C3.short = !C3.short; else if (b.dataset.rg) C3.range = b.dataset.rg; else return;
    card3(api);
  };
  api.A.oninput = e => { if (e.target.id !== 'x49-von') return; C3.von = +e.target.value; card3(api); document.getElementById('x49-von')?.focus(); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab: pick the right mode for the job ---------- */
const TASKS = [
  {n: 'วัด load regulation ของ PSU 12 V ที่กระแส 50 A', mode: 'CC', val: 50, src: 'psu', why: 'load regulation ต้องดึงกระแสคงที่ แล้วดูว่าแรงดันขยับเท่าไร'},
  {n: 'ทดสอบจุด current limit ของ charger ที่จำกัดกระแส โดยกดแรงดันไว้ที่ 5 V', mode: 'CV', val: 5, src: 'lim', why: 'แหล่งที่จำกัดกระแสต้องคู่กับโหลด CV แล้วอ่านกระแสที่ขีดจำกัด'},
  {n: 'ดูช่วง soft start ของ PSU โดยให้โหลดทำตัวเหมือนตัวต้านทาน 0.24 Ω', mode: 'CR', val: .24, src: 'psu', why: 'โหมด CR ทำตัวเหมือนตัวต้านทาน กระแสจึงขึ้นตามแรงดันตอน PSU เริ่มจ่าย'},
  {n: 'เก็บจุดกราฟประสิทธิภาพที่กำลัง 600 W', mode: 'CP', val: 600, src: 'psu', why: 'กราฟประสิทธิภาพใช้โหมด CP ดึงกำลังให้คงที่ และต้องตั้ง CURR:PROT กันไว้'}
];
const LAB = {t: 0, ran: false, flags: [], trace: [], res: null, live: false};
const RANGE = {CC: [0, 60, 1], CV: [1, 11, .5], CR: [.1, 1, .01], CP: [100, 700, 10]};
function labCard(api) {
  const t = TASKS[LAB.t], [mn, mx, st] = RANGE[S.mode], v = setOf();
  api.cardA('ใบงาน: ' + t.n, 'แหล่งจ่ายและค่าเป็นตัวอย่าง', `<div class="defs" style="padding-bottom:0">${btns(Object.keys(MODE).map(k => [k, k + ' ' + MODE[k].n]), S.mode, 'lm')}</div>
    ${sl('x49-lv', 'ค่าที่ตั้ง', mn, mx, st, v, fset(S.mode, v))}
    <div class="x49-g"><span>CURR:PROT</span><div class="defs">${btns([[0, 'ไม่ตั้ง'], [1, 'ตั้ง']], +S.protOn, 'pr')}</div></div>
    ${S.protOn ? sl('x49-lp', 'ขีดกัน', 10, 70, 1, S.prot, S.prot.toFixed(0) + ' A') : ''}
    <div class="x49-g"><span>สาย</span><div class="defs">${btns([[0, 'ยังไม่ต่อ'], [1, 'ต่อแล้ว']], +S.wired, 'lw')}</div><span>INP</span><div class="defs">${btns([[0, 'ปิด'], [1, 'เปิด']], +S.on, 'li')}</div></div>
    <p class="defnote">ตั้งค่าและต่อสายตอนที่อินพุตยังปิด แล้วกดปุ่ม <b>เริ่มดึงตามใบงาน</b> ด้านล่าง ระหว่างทดสอบ แรงดันของ PSU จะตกจาก 12 V ลงไป 11 V (ตัวอย่าง)</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x49-lv') S[MODE[S.mode].key] = +e.target.value; else if (id === 'x49-lp') S.prot = +e.target.value; else return;
    if (S.on && S.wired) LAB.flags.push('เปลี่ยนค่าที่ตั้งตอนที่โหลดกำลังดึงอยู่');
    panel(api); readout(api, traceSvg()); labCard(api); document.getElementById(id)?.focus();
  };
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b || LAB.live) return;
    if (b.dataset.lm) { S.mode = b.dataset.lm; if (S.on && S.wired) LAB.flags.push('เปลี่ยนโหมดตอนที่โหลดกำลังดึงอยู่'); }
    else if (b.dataset.pr != null) S.protOn = b.dataset.pr === '1';
    else if (b.dataset.lw != null) { if (S.on) LAB.flags.push('ต่อหรือถอดสายตอนที่อินพุตของโหลดยังเปิดอยู่ ทำให้เกิดประกายที่ขั้ว'); S.wired = b.dataset.lw === '1'; }
    else if (b.dataset.li != null) { S.on = b.dataset.li === '1'; S.trip = false; }
    else return;
    panel(api); readout(api, traceSvg()); labCard(api);
  };
}
function traceSvg() {
  if (!LAB.trace.length) return '';
  const Wc = 300, Hc = 110, top = 70, X = t => 30 + t / 4 * (Wc - 40), Y = i => Hc - 18 - Math.min(i, top) / top * (Hc - 30), Yv = v => Hc - 18 - v / 24 * (Hc - 30);
  return `<svg class="x49-ch" viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="กระแสและแรงดันระหว่างทดสอบ"><line class="ax" x1="30" y1="${Hc - 18}" x2="${Wc - 6}" y2="${Hc - 18}"/><line class="ax" x1="30" y1="${Hc - 18}" x2="30" y2="6"/>
    ${S.protOn ? `<line class="prot" x1="30" y1="${Y(S.prot)}" x2="${Wc - 6}" y2="${Y(S.prot)}"/>` : ''}<text x="${Wc - 8}" y="${Hc - 4}" text-anchor="end">4 วินาที</text><text x="26" y="14" text-anchor="end">A</text>
    <polyline class="tv" points="${LAB.trace.map(([t, , v]) => `${X(t).toFixed(1)},${Yv(v).toFixed(1)}`).join(' ')}"/>
    <polyline class="tr" points="${LAB.trace.map(([t, i]) => `${X(t).toFixed(1)},${Y(i).toFixed(1)}`).join(' ')}"/>
    <text x="${Wc - 8}" y="16" text-anchor="end" class="lg">น้ำเงิน = กระแส เทา = แรงดัน</text></svg>`;
}
function labSide(api) {
  const t = TASKS[LAB.t];
  if (!LAB.res) return `<div class="blk stepc"><h3><i>?</i>เลือกโหมดให้ตรงงาน</h3><p>ใบงานนี้คือ <b>${E(t.n)}</b> ให้เลือกโหมดของโหลด ตั้งค่า ตั้งขีดป้องกันกระแส แล้วเริ่มดึง</p></div>
    <div class="blk"><div class="kv"><div>CC</div><div>คุมกระแส</div><div>CV</div><div>คุมแรงดัน ใช้กับแหล่งจำกัดกระแส</div><div>CR</div><div>คุมความต้านทาน</div><div>CP</div><div>คุมกำลัง</div></div></div>`;
  const flags = LAB.flags.length ? `<div class="blk miss"><h4>สิ่งที่พลาดในรอบนี้</h4><ul>${[...new Set(LAB.flags)].map(f => `<li>${E(f)}</li>`).join('')}</ul></div>` : '';
  const ok = LAB.res.ok;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'เลือกโหมดถูกงาน' : 'ยังไม่ตรงงาน'}</h3><p>งานนี้ใช้โหมด <b>${t.mode}</b> ตั้ง ${fset(t.mode, t.val)} เพราะ${E(t.why)}</p><p style="margin-top:8px">${E(LAB.res.msg)}</p></div>${flags}
    <div class="blk"><p class="sample">กดปุ่ม <b>เริ่มดึงตามใบงาน</b> อีกครั้งเพื่อรับใบงานใหม่</p></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-9',
  title: 'โหลดอิเล็กทรอนิกส์: โหมด CC CV CR CP',
  sub: 'โหลดอิเล็กทรอนิกส์ (`e-load`) คือเครื่องที่ทำตัวเป็นภาระให้ PSU โดยดึงไฟตามค่าที่เราตั้ง ถ้า **เลือกโหมดผิด ผลทดสอบก็ผิด** ไปด้วย',
  cap: 'เครื่อง แหล่งจ่าย และตัวเลขในภาพเป็นตัวอย่าง คำสั่งมาจากคู่มือ B&K 8600',
  alt: 'PSU ที่ทดสอบต่อสายเส้นใหญ่เข้าโหลดอิเล็กทรอนิกส์ หน้าเครื่องมีจอ ปุ่มโหมด CC CV CR CP ปุ่ม INPUT และขั้วต่อ คอมพิวเตอร์ส่งคำสั่ง SCPI',
  view: [1040, 590],
  css: `
#scene .x49-face *{vector-effect:non-scaling-stroke}
#scene .x49-case.ft{fill:#4a5157}#scene .x49-case.fl{fill:#3a4045}#scene .x49-case.fr{fill:#2c3135}#scene .x49-case{stroke:#1b1f22}
#scene .x49-pnl{fill:#3a4045;stroke:#1b1f22}
#scene text.x49-brand{font:700 11px var(--mono);fill:#d9dee2}
#scene .x49-bez{fill:#1f2427;stroke:#111}#scene .x49-lcd{fill:#d7f0e3;stroke:#9cc9b5}
#scene text.x49-seg{font:700 24px var(--mono);fill:#1b3a2c}#scene text.x49-sm{font:600 12px var(--mono);fill:#1b3a2c}
#scene .x49-key{fill:#2a2f33;stroke:#111;transition:fill .25s}#scene text.x49-kt{font:700 12px var(--mono);fill:#cfd6db}
#scene #x49-kCC.on{fill:#ffe680}#scene #x49-kCV.on{fill:#a8ecd0}#scene #x49-kCR.on{fill:#ffb3b3}#scene #x49-kCP.on{fill:#b9d3ff}
#scene .x49-key.on + text{fill:#1f2328}
#scene .x49-pad{fill:#5b636a;stroke:#222}#scene .x49-knob{fill:#c9ccd1;stroke:#555}#scene .x49-kp{stroke:#333;stroke-width:2.4;stroke-linecap:round}
#scene .x49-slit{stroke:#16191b;stroke-width:3;stroke-linecap:round}
#scene .x49-inb{fill:#e8e2c9;stroke:#222}#scene text.x49-dk{font:700 11px var(--mono);fill:#1f2328}
#scene .x49-lamp{fill:#4a3a1a;stroke:#111}#scene .x49-lamp.on{fill:#ffd23a}
#scene text.x49-lb{font:600 11px var(--mono);fill:#d9dee2}
#scene .x49-pr{fill:#d23a3a;stroke:#5a1010}#scene .x49-pb{fill:#202020;stroke:#000}#scene .x49-nut{fill:#c9a23a;stroke:#6a5210}
#scene .x49-psu.ft{fill:#d5d8dc}#scene .x49-psu.fl{fill:#b4b8bd}#scene .x49-psu.fr{fill:#9ca1a7}#scene .x49-psu{stroke:#5d6166}
#scene .x49-grille{stroke:#4d5257;stroke-width:1.2}
#scene .x49-label{fill:#fbfbf8;stroke:#888}#scene text.x49-lt{font:700 11px var(--mono);fill:#222}
#scene .x49-pcb{fill:#1f6b3a;stroke:#0f3d20}
#scene .x49-lug{fill:#d39b56;stroke:#7a5420}
#scene .x49-wire{fill:none;stroke-width:8;stroke-linecap:round;stroke-linejoin:round;transition:opacity .3s}
#scene #x49-wr{stroke:#c42f2f}#scene #x49-wb{stroke:#1d1d1d}
#scene .x49-wire.off{opacity:.15;stroke-dasharray:8 8}
#scene .x49-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .x49-heat{fill:none;stroke:#ff7a2a;stroke-width:2.6;stroke-linecap:round;opacity:0}
#scene .x49-fanr{fill:#1b1f22;stroke:#000}#scene .x49-blade{fill:#59616a}
#scene .x49-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x49-hl.on{opacity:1}
#scene .x49-lap.ft{fill:#c9ccd1}#scene .x49-lap.fl{fill:#a9adb3}#scene .x49-lap.fr{fill:#8f949a}#scene .x49-lap{stroke:#555}
#scene .x49-lscr{fill:#14202b;stroke:#555}
#scene text.x49-code{font:600 13.5px var(--mono);fill:#9fe3b5}#scene text.x49-code.cm{fill:#f4c64e}
#scene .x49-usb{fill:none;stroke:#7d848b;stroke-width:2.4}
#scene #x49-shortb{fill:none;stroke:#ff3b3b;stroke-width:3;opacity:0}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x49-tag{font:600 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x49-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x49-ro div{padding:6px 0;border-bottom:1px dashed var(--line2)}
.x49-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x49-note{margin-top:4px}.x49-bad{color:var(--r)}
.x49-sl{display:grid;grid-template-columns:84px 1fr 84px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x49-sl input{accent-color:var(--blue);width:100%}.x49-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x49-ch{display:block;width:calc(100% - 32px);margin:10px 16px 0;height:auto}
.x49-ch .ax{stroke:var(--ink2);stroke-width:1.2}.x49-ch text{font:500 11px var(--mono);fill:var(--ink2)}
.x49-ch .m{fill:none;stroke-width:3}.x49-ch .CC{stroke:#d4a106}.x49-ch .CV{stroke:var(--g)}.x49-ch .CR{stroke:#d9534f}.x49-ch .CP{stroke:var(--blue)}
.x49-ch .prot{stroke:var(--r);stroke-width:1.6;stroke-dasharray:5 4}
.x49-ch .pt{stroke:var(--pan);stroke-width:2}.x49-ch .pt.CC{fill:#d4a106}.x49-ch .pt.CV{fill:var(--g)}.x49-ch .pt.CR{fill:#d9534f}.x49-ch .pt.CP{fill:var(--blue)}
.x49-ch .tr{fill:none;stroke:var(--blue);stroke-width:2.4}.x49-ch .tv{fill:none;stroke:var(--ink2);stroke-width:1.6;stroke-dasharray:4 3}.x49-ch .lg{font-size:10px}
.x49-heatbar{margin:2px 16px 10px;height:10px;background:var(--line2)}.x49-heatbar i{display:block;height:100%;background:#ff7a2a;transition:width .2s}
.x49-bars{position:relative;padding:20px 16px 4px}
.x49-bar{display:grid;grid-template-columns:84px 1fr 66px;align-items:center;gap:0;margin:6px 0;font:500 12.5px var(--mono)}
.x49-bar span{color:var(--ink2)}.x49-bar i{display:block;height:14px}.x49-bar b{text-align:right;font:600 13px var(--mono)}
.x49-bar.CC i{background:#e9bf3a}.x49-bar.CR i{background:#e07a76}.x49-bar.CP i{background:var(--blue)}
.x49-protl{position:absolute;top:4px;bottom:0;border-left:2px dashed var(--r)}
.x49-protl em{position:absolute;top:-14px;left:-40px;font:500 10.5px var(--mono);color:var(--r);font-style:normal;white-space:nowrap}
.x49-pre{margin:8px 16px;padding:8px 12px;background:#20262b;color:#9fe3b5;font:500 13px/1.5 var(--mono);white-space:pre-wrap}
.x49-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:2px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x49-g .defs{padding:6px 16px 6px 10px}
`,
  steps: [
    {t: 'e-load ดึงไฟ แล้วกลายเป็นความร้อน',
      p: 'โหลดอิเล็กทรอนิกส์ (`e-load`) คือเครื่องที่ **ดึงไฟ** จาก PSU หรือบอร์ดตามค่าที่เราตั้ง แทนการต่อตัวต้านทานจริง ปรับค่าได้ และวัด V I P ไปพร้อมกัน ไฟที่ดึงมาทั้งหมด **กลายเป็นความร้อนในตัวโหลด** เช่น 12 V × 50 A = 600 W',
      say: ['เครื่องสีเทาเข้มทางขวาคือโหลดอิเล็กทรอนิกส์ ที่หน้างานมักเรียกสั้น ๆ ว่า e-load',
        'หน้าที่ของมันคือดึงไฟจาก PSU ที่เรากำลังทดสอบ ซึ่งเราเรียกตัวที่ถูกทดสอบว่า DUT โหลดจึงทำตัวเหมือนภาระที่บอร์ดจริงจะดึง',
        'ข้อดีคือเราตั้งค่าที่จะดึงได้จากหน้าเครื่อง ไม่ต้องหาตัวต้านทานขนาดใหญ่มาต่อ และเครื่องวัดแรงดัน กระแส และกำลังให้ไปพร้อมกัน',
        'ดูจุดสีเหลืองที่วิ่งในสายเส้นใหญ่ นั่นคือกระแส 50 แอมป์ที่ไหลจาก PSU เข้าขั้วบวกของโหลด แล้วไหลกลับทางขั้วลบ',
        'จอของโหลดบอกว่าแรงดันที่ PSU จ่ายอยู่คือ 12 โวลต์ และกระแสที่โหลดดึงคือ 50 แอมป์',
        'ไฟทั้งหมดที่โหลดดึงมาจะกลายเป็นความร้อนในตัวโหลด 12 โวลต์คูณ 50 แอมป์ จึงเป็นความร้อน 600 วัตต์',
        'ความร้อนนี้ถูกพัดลมเป่าออกทางช่องลม คู่มือของ B&K จึงบอกว่าห้ามบังทางลม และให้ปิดเครื่องก่อนต่อสายทุกครั้ง',
        'สิ่งที่ต้องจำคือ โหลดดึงไฟตามค่าที่ตั้ง และทุกวัตต์ที่ดึงมาจะกลายเป็นความร้อน'],
      kv: [['e-load', 'เครื่องที่ดึงไฟตามค่าที่ตั้ง แทนตัวต้านทานจริง'], ['วัดพร้อมกัน', 'แรงดัน กระแส และกำลัง'], ['ความร้อน', 'P = V × I เช่น 12 V × 50 A = 600 W'], ['ก่อนต่อสาย', 'ปิดเครื่องหรือปิดอินพุต และอย่าบังช่องลม']],
      mis: ['ต่อสายตอนที่โหลดยังเปิด `INP` อยู่ ต้อง **ปิดก่อนเสมอ**', 'ลืมว่าโหลดร้อน จน **ช่องลมโดนบัง** หรือมีสายกองทับ'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'PSU เซิร์ฟเวอร์แบบถอดเปลี่ยนได้คือ DUT แบบหนึ่งที่ต้องทดสอบด้วยโหลด ดูป้ายด้านบนที่เขียน OUTPUT +12V 45.8A ซึ่งเป็นพิกัดกระแสของราง 12 V'}],
      q: {q: 'โหลดดึง 50 A จาก PSU 12 V โหลดต้องระบายความร้อนกี่วัตต์', o: ['50 W', '600 W', '12 W'], a: 1, w: 'ไฟที่ดึงมากลายเป็นความร้อนทั้งหมด P = V × I = 12 × 50 = 600 W'}},
    {t: 'CC คุมกระแส CV คุมแรงดัน',
      p: 'โหมด `CC` ดึงกระแสตามที่ตั้ง **ไม่ว่าแรงดันจะเป็นเท่าไร** และเป็นโหมดที่ใช้บ่อยที่สุด เช่นวัด load regulation ส่วนโหมด `CV` ดึงกระแสมากหรือน้อยเพื่อ **กดแรงดันให้เท่าค่าที่ตั้ง** จึงเหมาะกับแหล่งที่จำกัดกระแส เช่น charger และการทดสอบจุด current limit',
      say: ['โหลดอิเล็กทรอนิกส์มีสี่โหมด ดูที่ปุ่มสี่ปุ่มบนหน้าเครื่อง คือ CC CV CR และ CP',
        'โหมดแรกคือ CC ย่อมาจากกระแสคงที่ ตอนนี้เราตั้งไว้ 50 แอมป์ โหลดจึงดึง 50 แอมป์',
        'ดูที่จอโหลด แรงดันของ PSU กำลังค่อย ๆ ตกจาก 12 โวลต์ลงไป 11 โวลต์ แต่กระแสยังอยู่ที่ 50 แอมป์เท่าเดิม',
        'เพราะโหมด CC ไม่สนแรงดัน งานทดสอบ PSU ส่วนใหญ่จึงเริ่มที่โหมดนี้ เช่นการวัด load regulation ที่จะเรียนในบทถัดไป',
        'โหมดที่สองคือ CV ย่อมาจากแรงดันคงที่ โหลดจะดึงกระแสมากหรือน้อย เพื่อกดแรงดันของแหล่งจ่ายให้เท่ากับค่าที่ตั้ง',
        'โหมด CV เหมาะกับแหล่งที่จำกัดกระแส เช่น charger ตอนนี้เราเปลี่ยนแหล่งจ่ายเป็นแบบที่จำกัดกระแสไว้ 20 แอมป์ แล้วตั้งโหลด CV ไว้ 5 โวลต์',
        'โหลดดึงกระแสเพิ่มจนแหล่งจ่ายชนขีด 20 แอมป์ แรงดันจึงลงมาอยู่ที่ 5 โวลต์ และจอบอกกระแสที่ขีดจำกัดให้เราอ่านได้',
        'แต่ถ้าใช้ CV กับ PSU ที่คุมแรงดันอยู่แล้ว สองเครื่องจะแย่งกันคุมแรงดันจนตัวเลขแกว่ง ถ้าไม่แน่ใจว่าคู่ไหนใช้ได้ให้ถามพี่ที่หน้างาน'],
      kv: [['CC', 'I = ค่าที่ตั้ง ไม่ว่าแรงดันเป็นเท่าไร'], ['ใช้ CC กับ', 'load regulation, ripple และการคายประจุแบตเตอรี่'], ['CV', 'ดึงกระแสเท่าที่ต้องใช้เพื่อกดแรงดันให้เท่าค่าที่ตั้ง'], ['ใช้ CV กับ', 'charger และการทดสอบจุด current limit']],
      mis: ['ใช้ CV กับ PSU ที่คุมแรงดันอยู่แล้ว **สองเครื่องแย่งกันคุม** ค่าจึงแกว่ง ถ้าไม่แน่ใจให้ถามพี่ที่หน้างาน'],
      photos: [{f: 'bench_psu.jpg', t: 'ไฟเขียวข้าง C.V. ที่ติดอยู่บอกว่าแหล่งจ่ายตัวนี้กำลังคุมแรงดัน แหล่งจ่ายแบบนี้ต้องใช้คู่กับโหลดโหมด CC ไม่ใช่ CV'}],
      q: {q: 'ตั้งโหลด CC 50 A แล้วแรงดัน PSU ตกจาก 12 V เป็น 11 V โหลดดึงกี่แอมป์', o: ['50 A', '45.8 A', '54.5 A'], a: 0, w: 'โหมด CC ดึงกระแสตามที่ตั้งไม่ว่าแรงดันจะเป็นเท่าไร กระแสจึงยังเป็น 50 A'}},
    {t: 'CR ตามแรงดัน CP กำลังคงที่',
      p: 'โหมด `CR` ทำตัวเหมือนตัวต้านทาน กระแสคือ **I = V ÷ R** แรงดันตก กระแสก็ลด ส่วนโหมด `CP` (B&K เรียกว่า `CW`) ดึงกำลังให้คงที่ **I = P ÷ V** แรงดันตก กระแสกลับเพิ่ม จึงต้องตั้งขีด `CURR:PROT` ของโหลดกันไว้ก่อน',
      say: ['โหมดที่สามคือ CR หรือความต้านทานคงที่ ในโหมดนี้โหลดจะทำตัวเหมือนตัวต้านทานหนึ่งตัว',
        'ตอนนี้ตั้งไว้ 0.24 โอห์ม ตอนที่ PSU จ่าย 12 โวลต์ กระแสคือ 12 หารด้วย 0.24 ได้ 50 แอมป์',
        'ดูจอโหลดตอนที่แรงดันตกเหลือ 11 โวลต์ กระแสลดลงเหลือราว 45.8 แอมป์ เพราะในโหมดนี้กระแสขึ้นลงตามแรงดัน',
        'Chroma ใช้โหมด CR ดูจุด current limit และช่วง soft start ซึ่งเป็นช่วงที่ PSU เพิ่งเริ่มจ่ายไฟ',
        'โหมดที่สี่คือ CP หรือกำลังคงที่ ยี่ห้อ B&K เรียกโหมดนี้ว่า CW โหลดจะดึงกำลังให้เท่ากับค่าที่ตั้งเสมอ',
        'ตั้งไว้ 600 วัตต์ ตอน 12 โวลต์จึงดึง 50 แอมป์ แต่พอแรงดันตกเหลือ 11 โวลต์ กระแสกลับเพิ่มเป็นราว 54.5 แอมป์',
        'ถ้า PSU กำลังแรงดันตกอยู่แล้ว โหมด CP จะยิ่งดึงกระแสเพิ่ม เราจึงต้องตั้งขีดป้องกันกระแสของโหลดที่เรียกว่า CURR:PROT ไว้ก่อนทุกครั้ง',
        'สรุปคือ CC คุมกระแส CV คุมแรงดัน CR คุมความต้านทาน และ CP คุมกำลัง'],
      kv: [['CR', 'I = V ÷ R เช่น 12 ÷ 0.24 = 50 A'], ['CP (CW)', 'I = P ÷ V เช่น 600 ÷ 11 ≈ 54.5 A'], ['V ตกจาก 12 เป็น 11 V', 'CC 50 A, CR 45.8 A และ CP 54.5 A'], ['ใช้ CP กับ', 'กราฟประสิทธิภาพ และความจุแบตเตอรี่']],
      mis: ['ใช้ CP กับ PSU ที่แรงดันกำลังตก กระแสยิ่งพุ่ง ต้อง **ตั้ง `CURR:PROT` ของโหลดกันไว้ก่อน**'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'ป้าย OUTPUT +12V 45.8A คือพิกัดของ PSU ตัวนี้ ถ้าโหลดโหมด CP ดึงกระแสเพิ่มตอนแรงดันตก กระแสก็อาจเกินพิกัดนี้ได้'}],
      q: {q: 'ตั้งโหลด CP 600 W แล้วแรงดัน PSU ตกจาก 12 V เป็น 11 V กระแสจะเป็นอย่างไร', o: ['ลดลงเหลือราว 45.8 A', 'เท่าเดิมที่ 50 A', 'เพิ่มเป็นราว 54.5 A'], a: 2, w: 'โหมด CP คุมกำลังให้คงที่ I = P ÷ V = 600 ÷ 11 ≈ 54.5 A แรงดันตก กระแสจึงเพิ่ม'}},
    {t: 'สั่งด้วย SCPI, Von และจำลองลัด',
      p: 'คู่มือ B&K 8600 เลือกโหมดด้วย `FUNC CURR` `FUNC VOLT` `FUNC RES` `FUNC POW` แล้วสั่ง `INP 1` เพื่อเริ่มดึงจริง ค่า `VOLT:ON` (Von) ทำให้ **โหลดเริ่มดึงเมื่อแรงดันเกินค่านี้** และ `INP:SHOR 1` ใช้จำลองลัดวงจร **คำสั่งของยี่ห้ออื่นเขียนต่างได้** จึงต้องเปิดคู่มือของรุ่นที่อยู่บนโต๊ะ',
      say: ['โปรแกรมทดสอบสั่งงานโหลดจากคอมพิวเตอร์ได้ ด้วยภาษาคำสั่งที่เรียกว่า SCPI แทนการกดปุ่มหน้าเครื่อง',
        'ดูที่จอคอมพิวเตอร์ คำสั่งรีเซ็ต *RST ของ B&K ทำให้โหลดกลับไปอยู่โหมด CC และปิดอินพุตไว้ก่อน',
        'จากนั้นสั่ง FUNC CURR เพื่อเลือกโหมด CC แล้วสั่ง CURR 5 เพื่อตั้ง 5 แอมป์ ซึ่งเป็นตัวอย่างที่อยู่ในคู่มือ',
        'คำสั่ง INP 1 คือการเปิดอินพุตให้โหลดเริ่มดึงจริง ก่อนหน้านั้นโหลดยังไม่ดึงกระแสเลย',
        'ค่า Von ตั้งด้วยคำสั่ง VOLT:ON โหลดจะรอจนแรงดันของ PSU สูงกว่าค่านี้ก่อน แล้วจึงเริ่มดึง ดูจอโหลด กระแสขึ้นหลังแรงดันข้าม Von',
        'ถ้าสั่ง VOLT:LATC 1 ด้วย โหลดจะดึงต่อไป แม้แรงดันจะตกลงต่ำกว่า Von ในภายหลัง',
        'คำสั่ง INP:SHOR 1 ใช้จำลองการลัดวงจรในโหมด CC หรือ CR โหลดจะดึงกระแสราว 110 เปอร์เซ็นต์ของช่วงกระแสที่เลือกอยู่ ส่วนในโหมด CV การลัดคือการตั้งแรงดันเป็นศูนย์',
        'คำสั่งเหล่านี้มาจากคู่มือ B&K 8600 ยี่ห้ออื่นเขียนต่างได้ เช่น Keysight N3300A รุ่นเก่าไม่มีโหมด CP จึงต้องเปิดคู่มือของรุ่นที่อยู่บนโต๊ะทุกครั้ง'],
      kv: [['*RST (B&K)', 'ได้ `FUNC CURR` และ `INP OFF`'], ['เริ่มดึงจริง', '`INP 1`'], ['Von', '`VOLT:ON` และ `VOLT:LATC 1` ให้ดึงต่อแม้ V ตก'], ['จำลองลัด', '`INP:SHOR 1` ราว 110% ของช่วงกระแส ส่วนโหมด CV คือตั้ง 0 V']],
      mis: ['คิดว่า **ทุกยี่ห้อใช้คำสั่งเดียวกัน** ต้องเปิดคู่มือของรุ่นบนโต๊ะ', 'ตั้งช่วงกระแส (range) สูงเกิน ทำให้ **ค่าที่อ่านได้ละเอียดน้อยลง**'],
      q: {q: 'ตั้ง VOLT:ON ไว้ 10 V แล้วเปิด PSU ที่แรงดันกำลังไต่ขึ้นจาก 0 V โหลดจะเริ่มดึงเมื่อไร', o: ['ทันทีที่สั่ง INP 1', 'เมื่อแรงดันเกิน 10 V', 'เมื่อแรงดันถึง 12 V พอดี'], a: 1, w: 'Von คือแรงดันที่โหลดรอ แรงดันต้องเกินค่านี้ก่อน โหลดจึงเริ่มดึง'}}
  ],
  draw(api) {
    I = api.iso(K, 565, 150);
    const {box, text, P, cbox} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    let s = I.grid(-6, 13, -4, 8, 2);
    /* the e-load: dark grey case, front panel drawn flat then mapped onto the front face */
    s += box(X0, D0, 0, W, FY - D0, H, 'x49-case');
    s += cbox(X0 + .3, FY - .2, -.0, .5, .2, .12, '#1b1f22') + cbox(X0 + W - .8, FY - .2, 0, .5, .2, .12, '#1b1f22');
    // fan on the right side face (x = X0 + W)
    const [rx, ry] = P(X0 + W, FY, H);
    s += `<g transform="matrix(${CX.toFixed(3)} ${(-CY).toFixed(3)} 0 ${CZ.toFixed(3)} ${rx.toFixed(1)} ${ry.toFixed(1)})" class="x49-face"><g>
      <circle class="x49-fanr" cx="1.7" cy="1.7" r="1.15"/><g id="x49-fan" transform="translate(1.7 1.7)">${[0, 72, 144, 216, 288].map(a => `<path class="x49-blade" transform="rotate(${a})" d="M0 0 C .3 -.3 .9 -.4 1.0 -.1 C .8 .1 .4 .1 0 0"/>`).join('')}<circle r=".22" fill="#2b3035"/></g>
      ${[0, 1, 2, 3, 4, 5, 6].map(k => `<line stroke="#1b1f22" stroke-width="2" x1=".55" y1="${.62 + k * .36}" x2="2.85" y2="${.62 + k * .36}" style="opacity:.55"/>`).join('')}</g></g>`;
    const [ox, oy] = P(X0, FY, H);
    FP = (u, v) => P(X0 + u, FY, H - v);
    let f = `<rect class="x49-pnl" x="0" y="0" width="${W}" height="${H}"/>` + txt(.22, .3, 'DC ELECTRONIC LOAD', 'x49-brand', 'start');
    f += `<rect class="x49-bez" x=".2" y=".45" width="3.3" height="1.5" rx=".06"/><rect class="x49-lcd" x=".3" y=".55" width="3.1" height="1.3" rx=".04"/>`;
    f += txt(3.25, 1.0, '12.00 V', 'x49-seg', 'end', 'x49-lv') + txt(3.25, 1.48, '50.00 A', 'x49-seg', 'end', 'x49-li');
    f += txt(.42, 1.75, 'CC 50.00 A', 'x49-sm', 'start', 'x49-lm') + txt(3.25, 1.75, '600.0 W', 'x49-sm', 'end', 'x49-lp');
    Object.keys(MODE).forEach((m, i) => { f += `<rect class="x49-key" id="x49-k${m}" x="${3.75 + i * .66}" y=".52" width=".56" height=".42" rx=".05"/>` + txt(4.03 + i * .66, .8, m, 'x49-kt'); });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) f += `<rect class="x49-pad" x="${3.75 + c * .44}" y="${1.15 + r * .38}" width=".36" height=".3" rx=".04"/>`;
    f += `<circle class="x49-knob" cx="5.75" cy="1.45" r=".36"/><circle class="x49-knob" cx="5.75" cy="1.45" r=".22"/><line class="x49-kp" x1="5.75" y1="1.45" x2="5.75" y2="1.15"/>`;
    for (let k = 0; k < 8; k++) f += `<line class="x49-slit" x1=".35" y1="${2.2 + k * .14}" x2="3.35" y2="${2.2 + k * .14}"/>`;
    f += `<rect class="x49-inb" x="3.75" y="2.15" width="1.0" height=".46" rx=".06"/>` + txt(4.25, 2.46, 'INPUT', 'x49-dk') + `<circle class="x49-lamp" id="x49-inl" cx="4.25" cy="2.85" r=".1"/>` + txt(4.25, 3.2, 'ON', 'x49-lb');
    f += `<circle class="x49-pr" cx="5.2" cy="2.3" r=".09"/><circle class="x49-pb" cx="5.6" cy="2.3" r=".09"/>` + txt(5.2, 2.13, 'S+', 'x49-lb') + txt(5.6, 2.13, 'S−', 'x49-lb');
    f += `<circle class="x49-pr" cx="5.3" cy="2.88" r=".27"/><circle class="x49-nut" cx="5.3" cy="2.88" r=".1"/><circle class="x49-pb" cx="6.05" cy="2.88" r=".27"/><circle class="x49-nut" cx="6.05" cy="2.88" r=".1"/>` + txt(5.68, 2.95, '+   −', 'x49-lb');
    f += `<rect class="x49-hl" id="x49-hlcd" x=".14" y=".4" width="3.42" height="1.6"/><rect class="x49-hl" id="x49-hv" x=".26" y=".56" width="3.18" height=".55"/><rect class="x49-hl" id="x49-hi" x=".26" y="1.06" width="3.18" height=".5"/><rect class="x49-hl" id="x49-hkeys" x="3.68" y=".46" width="2.7" height=".55"/><rect class="x49-hl" id="x49-hin" x="3.68" y="2.08" width="1.14" height="1.2"/><rect class="x49-hl" id="x49-hpost" x="4.92" y="2.0" width="1.5" height="1.25"/><rect class="x49-hl" id="x49-hvent" x=".25" y="2.08" width="3.2" height="1.18"/><rect class="x49-hl" id="x49-hload" x=".05" y=".05" width="${W - .1}" height="${H - .1}"/>`;
    s += `<g class="x49-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>`;
    // heat waves rising off the top vents
    for (let k = 0; k < 5; k++) { const [hx, hy] = P(X0 + 1.2 + k * 1.05, D0 + 1.6, H); s += `<path class="x49-heat" d="M${hx.toFixed(1)} ${(hy - 4).toFixed(1)} c -6 -6, 6 -10, 0 -16 c -6 -6, 6 -10, 0 -16"/>`; }
    s += text(X0 + W / 2, D0, H, 'โหลดอิเล็กทรอนิกส์ (e-load)', 'nm', -46);
    /* the DUT: silver hot-swap PSU on a green adapter board with copper output lugs */
    s += box(-1.0, 3.6, 0, 3.8, 2.4, .14, 'x49-pcb').replace(/class="(ft|fl|fr) x49-pcb"/g, 'class="x49-pcb"');
    s += box(-5.2, 4.1, .14, 4.4, 1.4, .9, 'x49-psu');
    for (let k = 0; k < 6; k++) s += I.line([-5.2, 4.25 + k * .2, .3], [-5.2, 4.25 + k * .2, .9], 'x49-grille');
    s += cbox(-5.6, 4.5, .35, .4, .2, .35, '#e8eef4') + cbox(-5.5, 5.15, .3, .3, .12, .3, '#e2702a');
    s += I.poly([[-4.4, 4.3, 1.04], [-2.0, 4.3, 1.04], [-2.0, 5.3, 1.04], [-4.4, 5.3, 1.04]], 'x49-label');
    s += text(-3.2, 4.8, 1.04, 'PSU 12 V (DUT)', 'x49-lt', 4).replace('<text', '<text id="x49-dutl"');
    s += cbox(-.8, 4.35, .14, .5, .9, .12, '#d4af37');
    const lug = (x, y) => cbox(x - .3, y - .3, .14, .6, .6, .22, '#d39b56');
    s += lug(2.2, 4.1) + lug(2.2, 5.4) + text(1.6, 3.75, .4, '+12V', 'x49-tag', -8) + text(1.5, 6.0, .3, 'GND', 'x49-tag', 14);
    s += text(-3.6, 4.1, .9, 'PSU ที่ทดสอบ (DUT)', 'nm', -34);
    s += `<polygon class="x49-hl" id="x49-hdut" points="${I.pts([[-5.4, 3.95, 1.1], [-.6, 3.95, 1.1], [-.6, 5.65, 1.1], [-5.4, 5.65, 1.1]])}"/>`;
    /* thick load wires: + lug → + post, − post → GND lug */
    const a = P(2.2, 4.1, .4), b = P(2.2, 5.4, .4), pp = FP(5.3, 2.88), pn = FP(6.05, 2.88);
    LOOPS.red = bez(a, [a[0] + 60, a[1] + 70], [pp[0] - 90, pp[1] + 60], pp);
    LOOPS.black = bez(pn, [pn[0] - 40, pn[1] + 110], [b[0] + 140, b[1] + 60], b);
    LOOPS.loop = [...LOOPS.red, ...LOOPS.black];
    s += `<path class="x49-wire" id="x49-wr" d="${dpath(LOOPS.red)}"/><path class="x49-wire" id="x49-wb" d="${dpath(LOOPS.black)}"/>`;
    s += `<path class="x49-hl" id="x49-hwire" style="fill:none" d="${dpath(LOOPS.red)} ${dpath(LOOPS.black)}"/>`;
    s += `<path id="x49-shortb" d="M${(pp[0] + 4).toFixed(1)} ${(pp[1] + 14).toFixed(1)} l10 -8 l4 10 l12 -10 l4 10 l10 -8"/>`;
    /* laptop running the test program (SCPI) */
    s += box(-.4, 9.4, 0, 3.9, 1.7, .1, 'x49-lap');
    const [lx, ly] = P(-.25, 9.4, 2.35);
    s += `<g class="x49-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${lx.toFixed(1)} ${ly.toFixed(1)})"><rect class="x49-lap" style="fill:#2b2f33" x="-.1" y="-.1" width="3.8" height="2.4" rx=".06"/><rect class="x49-lscr" x="0" y="0" width="3.6" height="2.2"/><g id="x49-scr"></g><rect class="x49-hl" id="x49-hpc" x="-.14" y="-.14" width="3.88" height="2.48"/></g>`;
    const u0 = P(X0 + .4, FY, .15), u1 = P(3.4, 9.7, .05);
    s += `<path class="x49-usb" d="M${u0[0].toFixed(1)} ${u0[1].toFixed(1)} C ${(u0[0] - 20).toFixed(1)} ${(u0[1] + 160).toFixed(1)}, ${(u1[0] + 160).toFixed(1)} ${(u1[1] + 10).toFixed(1)}, ${u1[0].toFixed(1)} ${u1[1].toFixed(1)}"/>`;
    s += text(5.6, 8.6, 0, 'คอมพิวเตอร์ส่งคำสั่ง SCPI', 'sb', -6) + text(5.6, 8.6, 0, 'ผ่านสาย USB', 'sb', 10);
    for (let k = 0; k < 6; k++) s += `<circle class="x49-dot" r="5.5"/>`;
    return s;
  },
  init(api) { panel(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); DS++; Object.keys(KT).forEach(k2 => KT[k2]++);
    Object.assign(S, {mode: 'CC', cc: 50, cv: 5, cr: .24, cp: 600, vdut: 12, src: 'psu', lim: 20, on: true, prot: 60, protOn: true, von: 0, short: false, range: 60, wired: true, trip: false});
    if (k === 2) S.mode = 'CR';
    SCPI = k === 3 ? ['# test.py', '*RST', 'FUNC CURR', 'CURR 5', 'INP 1'] : ['# test.py', '# รอคำสั่ง'];
    if (k === 3) Object.assign(S, {cc: 5});
    panel(api); readout(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const t0 = performance.now();
    do {
      const on = api.qa('.x49-hl.on');
      await lap(api, (e, kk) => { const w = Math.sin(kk * Math.PI * 2); on.forEach(h => h.style.strokeWidth = (3 + 1.6 * w).toFixed(2)); });
      const o = op();
      if (S.on && S.wired && !S.trip && o.i > .05 && !LIVE) api.q('#x49-li').textContent = f2(Math.max(0, o.i + (Math.random() - .5) * .04)) + ' A';
      if (S.mode === 'CV' && S.src === 'psu' && S.on) { S.fight += 1.7; panel(api); readout(api); }
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null);
    api.qa('.x49-hl').forEach(h => h.style.strokeWidth = '');
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = FP(1.8, 0), chip = (t, c) => api.chip(cx - 90, cy - 30, t, c);
    const [dx, dy] = I.P(-3.2, 4.8, 1.1), dchip = (t, c) => api.chip(dx - 70, dy - 44, t, c);
    const [px, py] = I.P(2.7, 9.4, 2.5), pchip = (t, c) => api.chip(px - 60, py - 30, t, c);
    const after = (ms, f) => go(async () => { await api.sleep(ms); if (live()) f(); });
    const re = () => { panel(api); readout(api); };
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x49-hkeys'); chip('เลือกโหมดให้ตรงกับใบงาน'); go(async () => { while (api.mode === 'lab' && !LAB.live) { await lap(api); if (!talking()) break; } }); }
      if (i === 1) { hl(api, 'x49-hin'); chip('ตั้งค่าและขีดกันตอน INP ปิด'); }
      if (i === 2) { hl(api, 'x49-hlcd'); chip('ดูกระแสตอนแรงดัน PSU ตก'); }
      if (i === 3) { hl(api, null); chip('เลือกผิดหรือลืมขีดกัน ระบบจะบอก', 'may'); }
      return;
    }
    if (k === 0) {
      if (i === 0) { hl(api, 'x49-hload'); chip('โหลดอิเล็กทรอนิกส์ (e-load)'); }
      if (i === 1) { hl(api, 'x49-hdut'); dchip('DUT คือตัวที่ถูกทดสอบ'); after(2600, () => { hl(api, 'x49-hwire'); chip('โหลดดึงไฟจาก DUT'); }); }
      if (i === 2) go(async () => { hl(api, 'x49-hkeys'); chip('ตั้งค่าที่จะดึงจากหน้าเครื่อง'); S.cc = 10; re(); card0(api); await turn(api, 'cc', 50, 2600, () => readout(api)); if (live()) { hl(api, 'x49-hlcd'); chip('วัด V I P ไปพร้อมกัน'); card0(api); } });
      if (i === 3) { S.cc = 50; re(); hl(api, 'x49-hwire'); chip('กระแส 50 A ไหลเข้าขั้วบวก กลับทางขั้วลบ'); after(2400, () => hl(api, 'x49-hpost')); }
      if (i === 4) go(async () => { hl(api, 'x49-hv'); chip('แรงดันที่ PSU จ่าย 12.00 V'); await settle(api, '#x49-lv', 11.2, 12, 1400, 2, ' V'); if (!live()) return; hl(api, 'x49-hi'); chip('กระแสที่ดึง 50.00 A'); await settle(api, '#x49-li', 44, 50, 1400, 2, ' A'); });
      if (i === 5) { hl(api, 'x49-hlcd'); chip('12 V × 50 A = 600 W กลายเป็นความร้อน', 'may'); }
      if (i === 6) { hl(api, 'x49-hvent'); chip('ห้ามบังช่องลม ปิดเครื่องก่อนต่อสาย', 'may'); }
      if (i === 7) { hl(api, 'x49-hload'); chip('ทุกวัตต์ที่ดึงมาคือความร้อน'); }
    }
    if (k === 1) {
      if (i === 0) go(async () => { hl(api, 'x49-hkeys'); for (const m of ['CC', 'CV', 'CR', 'CP', 'CC']) { if (!live()) return; S.mode = m; panel(api); chip('ปุ่มโหมด ' + m); await api.sleep(900); } if (live()) { readout(api); card1(api); } });
      if (i === 1) { S.mode = 'CC'; S.src = 'psu'; S.vdut = 12; re(); card1(api); hl(api, 'x49-hkeys'); chip('CC ตั้ง 50 A โหลดดึง 50 A'); }
      if (i === 2) go(async () => { hl(api, 'x49-hlcd'); chip('V ตกจาก 12 เป็น 11 V แต่ I ยัง 50 A'); await turn(api, 'vdut', 11, 4200, () => readout(api)); if (live()) card1(api); });
      if (i === 3) { hl(api, 'x49-hi'); chip('CC ไม่สนแรงดัน ใช้บ่อยที่สุด'); }
      if (i === 4) { S.vdut = 12; S.mode = 'CV'; S.src = 'lim'; S.cv = 11.5; re(); card1(api); hl(api, 'x49-hkeys'); chip('CV กดแรงดันให้เท่าค่าที่ตั้ง'); }
      if (i === 5) { hl(api, 'x49-hdut'); dchip('แหล่งจ่ายจำกัดกระแส 20 A (ตัวอย่าง)'); after(2600, () => { hl(api, 'x49-hkeys'); chip('ตั้งโหลด CV 5 V'); }); }
      if (i === 6) go(async () => { hl(api, 'x49-hlcd'); chip('V ลงมาที่ 5 V จออ่านขีด 20 A'); await turn(api, 'cv', 5, 3000, () => readout(api)); if (live()) card1(api); });
      if (i === 7) { S.src = 'psu'; S.vdut = 12; re(); card1(api); hl(api, 'x49-hlcd'); chip('CV กับ PSU คุมแรงดัน แย่งกันคุม ค่าแกว่ง', 'bad'); }
    }
    if (k === 2) {
      if (i === 0) { S.mode = 'CR'; S.vdut = 12; re(); card2(api); hl(api, 'x49-hkeys'); chip('CR ทำตัวเหมือนตัวต้านทาน'); }
      if (i === 1) { hl(api, 'x49-hlcd'); chip('12 V ÷ 0.24 Ω = 50 A'); }
      if (i === 2) go(async () => { hl(api, 'x49-hi'); chip('V ตกเหลือ 11 V กระแสลดเหลือ 45.8 A'); await turn(api, 'vdut', 11, 3600, () => readout(api)); if (live()) card2(api); });
      if (i === 3) go(async () => { hl(api, 'x49-hdut'); dchip('ดู current limit และ soft start'); S.vdut = 0; re(); await turn(api, 'vdut', 12, 3600, () => readout(api)); if (live()) card2(api); });
      if (i === 4) { S.mode = 'CP'; S.vdut = 12; re(); card2(api); hl(api, 'x49-hkeys'); chip('CP คุมกำลัง (B&K เรียก CW)'); }
      if (i === 5) go(async () => { hl(api, 'x49-hi'); chip('600 W ÷ 11 V ≈ 54.5 A กระแสกลับเพิ่ม', 'may'); await turn(api, 'vdut', 11, 3600, () => readout(api)); if (live()) card2(api); });
      if (i === 6) go(async () => { hl(api, 'x49-hlcd'); chip('ตั้ง CURR:PROT กันไว้ก่อนทุกครั้ง', 'bad'); S.prot = 52; card2(api); await turn(api, 'vdut', 10.8, 1600, () => readout(api)); if (!live()) return; S.trip = true; re(); card2(api); chip('เกินขีดกัน โหลดตัดอินพุตเอง', 'bad'); });
      if (i === 7) go(async () => { S.trip = false; S.prot = 60; hl(api, 'x49-hkeys'); for (const m of ['CC', 'CV', 'CR', 'CP']) { if (!live()) return; S.mode = m; S.src = m === 'CV' ? 'lim' : 'psu'; S.vdut = 12; re(); chip(`${m} คุม${{CC: 'กระแส', CV: 'แรงดัน', CR: 'ความต้านทาน', CP: 'กำลัง'}[m]}`); await api.sleep(1400); } });
    }
    if (k === 3) {
      if (i === 0) go(async () => { hl(api, 'x49-hpc'); pchip('โปรแกรมสั่งโหลดด้วย SCPI'); SCPI = ['# test.py']; S.on = false; re(); await typeLine(api, 'pyvisa: open load'); });
      if (i === 1) go(async () => { hl(api, 'x49-hpc'); pchip('*RST ได้ CC และ INP OFF'); await typeLine(api, '*RST'); if (!live()) return; S.mode = 'CC'; S.on = false; re(); hl(api, ['x49-hpc', 'x49-hkeys']); });
      if (i === 2) go(async () => { await typeLine(api, 'FUNC CURR'); if (!live()) return; hl(api, 'x49-hkeys'); chip('FUNC CURR เลือกโหมด CC'); await typeLine(api, 'CURR 5'); if (!live()) return; S.cc = 5; re(); hl(api, 'x49-hlcd'); chip('CURR 5 ตั้ง 5 A ตัวอย่างในคู่มือ'); });
      if (i === 3) go(async () => { hl(api, 'x49-hpc'); await typeLine(api, 'INP 1'); if (!live()) return; S.on = true; re(); hl(api, 'x49-hin'); chip('INP 1 โหลดเริ่มดึงจริง'); });
      if (i === 4) go(async () => { await typeLine(api, 'VOLT:ON 10'); if (!live()) return; S.von = 10; S.vdut = 0; re(); hl(api, 'x49-hlcd'); chip('Von 10 V รอแรงดันเกินก่อนจึงดึง'); await turn(api, 'vdut', 12, 4200, () => readout(api)); });
      if (i === 5) go(async () => { await typeLine(api, 'VOLT:LATC 1'); if (!live()) return; hl(api, 'x49-hlcd'); chip('LATC 1 ดึงต่อแม้ V ตกต่ำกว่า Von'); S.von = 0; re(); });
      if (i === 6) go(async () => { await typeLine(api, 'INP:SHOR 1'); if (!live()) return; S.short = true; re(); hl(api, 'x49-hpost'); chip('จำลองลัด ราว 110% ของช่วง 60 A ตัวอย่าง', 'bad'); await api.sleep(3600); if (!live()) return; await typeLine(api, 'INP:SHOR 0'); if (!live()) return; S.short = false; re(); });
      if (i === 7) { S.short = false; re(); hl(api, 'x49-hpc'); pchip('คำสั่งต่างยี่ห้อ เปิดคู่มือรุ่นบนโต๊ะ', 'may'); }
    }
  },
  lab: {
    name: 'เลือกโหมดให้ตรงงาน', run: 'เริ่มดึงตามใบงาน',
    say: ['ในแล็บนี้เครื่องจะสุ่มใบงานมาหนึ่งงาน ให้เลือกโหมดของโหลดให้ตรงกับงานนั้น',
      'ตั้งค่าที่จะดึง และตั้งขีดป้องกันกระแสของโหลดก่อน โดยที่อินพุตยังปิดอยู่ แล้วต่อสาย',
      'กดปุ่มเริ่มดึงตามใบงาน แล้วดูว่าระหว่างที่แรงดันของ PSU ตกลง กระแสของโหลดเปลี่ยนไปอย่างไร',
      'ถ้าเลือกโหมดผิด ตั้งค่าไม่ตรง หรือลืมตั้งขีดป้องกัน ระบบจะบอกว่าพลาดตรงไหน'],
    photos: [{f: 'bench_psu.jpg', t: 'ไฟ C.V. สีเขียวบอกว่าแหล่งจ่ายตัวนี้คุมแรงดันอยู่ ถ้าใบงานใช้แหล่งแบบนี้ โหลดต้องไม่อยู่โหมด CV'}],
    enter(api) {
      api.chip(null); hl(api, null); hideDots(api); CT++; DS++;
      Object.assign(LAB, {t: Math.floor(Math.random() * TASKS.length), ran: false, flags: [], trace: [], res: null, live: false});
      Object.assign(S, {mode: 'CC', cc: 10, cv: 8, cr: .5, cp: 300, vdut: 12, src: TASKS[LAB.t].src, lim: 20, on: false, prot: 60, protOn: false, von: 0, short: false, wired: false, trip: false});
      SCPI = []; panel(api); readout(api); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      if (LAB.res) { Object.assign(LAB, {t: (LAB.t + 1 + Math.floor(Math.random() * 3)) % TASKS.length, flags: [], trace: [], res: null}); Object.assign(S, {src: TASKS[LAB.t].src, on: false, wired: false, trip: false, vdut: 12}); panel(api); readout(api); labCard(api); api.side(labSide(api)); return; }
      const t = TASKS[LAB.t], [cx, cy] = FP(1.8, 0);
      if (!S.wired) { api.chip(cx - 90, cy - 30, 'ยังไม่ได้ต่อสาย', 'may'); return; }
      if (S.on) LAB.flags.push('เปิดอินพุตไว้ก่อนกดเริ่ม ควรตั้งค่าทุกอย่างให้ครบตอนอินพุตปิด');
      if (!S.protOn) LAB.flags.push('ไม่ได้ตั้ง CURR:PROT ของโหลดก่อนสั่ง INP 1');
      S.src = t.src; S.vdut = 12; S.trip = false; S.on = true; LAB.trace = []; LAB.live = true; LIVE = true; labCard(api);
      api.chip(cx - 90, cy - 30, 'INP 1 เริ่มดึง');
      let maxI = 0;
      const t0 = performance.now(), dur = 4000;
      const bg = (async () => { while (LAB.live) await lap(api); })(); bg.catch(() => {});
      try {
        for (;;) {
          const el = Math.min(1, (performance.now() - t0) * api.speed / dur), tt = el * 4;
          if (S.src === 'psu') S.vdut = 12 - Math.max(0, Math.min(1, (tt - 1) / 2));
          if (S.mode === 'CV' && S.src === 'psu') S.fight += .5;
          let o = op();
          if (S.protOn && o.i > S.prot && !S.trip) { S.trip = true; o = op(); api.chip(cx - 90, cy - 30, 'เกิน CURR:PROT โหลดตัดอินพุต', 'bad'); }
          maxI = Math.max(maxI, o.i);
          LAB.trace.push([tt, o.i, Math.max(0, o.v)]); panel(api);
          if (LAB.trace.length % 5 === 0) readout(api, traceSvg());
          if (el >= 1) break;
          await api.sleep(60);
        }
      } finally { LAB.live = false; LIVE = false; }
      const o = op(), val = setOf(), want = t.val, close = Math.abs(val - want) <= Math.max(.02, want * .03);
      let ok = S.mode === t.mode && close && !S.trip, msg;
      if (S.mode !== t.mode) msg = S.mode === 'CV' && t.src === 'psu' ? 'โหมด CV ใช้กับ PSU ที่คุมแรงดันอยู่แล้ว สองเครื่องแย่งกันคุม กระแสจึงแกว่งไปมาและผลวัดใช้ไม่ได้' : `โหมด ${S.mode} คุม${{CC: 'กระแส', CV: 'แรงดัน', CR: 'ความต้านทาน', CP: 'กำลัง'}[S.mode]} ซึ่งไม่ใช่สิ่งที่งานนี้ต้องคุม กระแสระหว่างทดสอบจึงไม่เป็นไปตามใบงาน`;
      else if (!close) msg = `โหมดถูกแล้ว แต่ตั้ง ${fset(S.mode, val)} ไม่ตรงกับใบงานที่ให้ ${fset(t.mode, want)}`;
      else if (S.trip) msg = `ขีดป้องกัน ${S.prot.toFixed(0)} A ต่ำกว่ากระแสที่งานนี้ต้องใช้ (สูงสุด ${f1(maxI)} A) โหลดจึงตัดอินพุตกลางทาง`;
      else msg = `ระหว่างที่แรงดันตก โหลดดึงกระแสสูงสุด ${f1(maxI)} A และจบที่ ${f2(o.i)} A ที่ ${f2(Math.max(0, o.v))} V ตรงกับพฤติกรรมของโหมด ${S.mode}`;
      if (S.mode === 'CP' && !S.protOn) LAB.flags.push(`โหมด CP ดึงกระแสเพิ่มถึง ${f1(maxI)} A ตอนแรงดันตก ถ้าไม่ตั้งขีดกันไว้ กระแสจะพุ่งต่อไปได้`);
      LAB.res = {ok, msg};
      readout(api, traceSvg()); labCard(api); api.side(labSide(api));
      api.chip(cx - 90, cy - 30, ok ? 'ผลตรงใบงาน' : 'ดูผลด้านข้าง', ok ? '' : 'may');
    },
    side: api => labSide(api)
  }
});
}
