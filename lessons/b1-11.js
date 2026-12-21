/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 11 อ่านค่า R C L แถบสี และรหัส SMD
   Facts: TestBench/handbook/summary/p11_parts.py
   Real computation: colour bands -> value (4 and 5 band, reversed reading), SMD code -> value
   by part type (R Ω, C pF, L µH), RC discharge V = V0·e^(-t/RC), L·ΔI/Δt spike, BOM check. */
{
const E = TDX.api.esc;
const CC = [['ดำ', '#26282b'], ['น้ำตาล', '#7a4a22'], ['แดง', '#d23a35'], ['ส้ม', '#ef8a25'], ['เหลือง', '#f1cf35'],
  ['เขียว', '#2e9b4e'], ['น้ำเงิน', '#2f5fd0'], ['ม่วง', '#8a4fc4'], ['เทา', '#9a9ea3'], ['ขาว', '#ffffff']];
const GOLD = '#c9a23a';

/* ---------- maths ---------- */
const PRE = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
function si(v, u, p = 3) {
  if (!v) return '0 ' + u;
  for (const [m, s] of PRE) if (Math.abs(v) >= m * 0.9999) return `${(+(v / m).toPrecision(p)).toLocaleString('en-US')} ${s}${u}`;
  return v.toExponential(2) + ' ' + u;
}
const KIND = {R: {b: 1, u: 'Ω', bu: 'Ω', n: 'ตัวต้านทาน'}, C: {b: 1e-12, u: 'F', bu: 'pF', n: 'ตัวเก็บประจุ'}, L: {b: 1e-6, u: 'H', bu: 'µH', n: 'ตัวเหนี่ยวนำ (บางผู้ผลิต)'}};
function decode(raw, k) {
  const c = String(raw).trim().toUpperCase(), K = KIND[k];
  if (!c) return {ok: 0, how: 'พิมพ์รหัสบนตัวชิ้น'};
  if (/^0+$/.test(c)) return k === 'R' ? {ok: 1, v: 0, how: 'ศูนย์ล้วน = 0 Ω แทนสายต่อ'} : {ok: 0, how: 'รหัสศูนย์ล้วนใช้กับตัวต้านทาน 0 Ω'};
  if (/^(\d+R\d*|R\d+)$/.test(c)) { const n = parseFloat(c.replace('R', '.')); return {ok: 1, v: n * K.b, how: `R คือจุดทศนิยม = ${n} ${K.bu}`}; }
  if (/^\d{3,4}$/.test(c)) {
    const d = c.slice(0, -1), z = +c.slice(-1), n = +d * 10 ** z;
    return {ok: 1, v: n * K.b, how: `${+d} เติมศูนย์ ${z} ตัว = ${n.toLocaleString('en-US')} ${K.bu}`};
  }
  return {ok: 0, how: 'ใช้ตัวเลข 3 หรือ 4 หลัก หรือมี R เป็นจุดทศนิยม'};
}
// value (Ω) -> 3-digit code, for the bleed resistor label
const enc = v => { const e = Math.floor(Math.log10(v)) - 1; return String(Math.round(v / 10 ** e)) + e; };
// colour bands -> value
let mode = 4, b4 = [5, 6, 1], b5 = [1, 0, 0, 1, 1];
function bandVal(bs, nd) { const d = bs.slice(0, nd).join(''); return {d, z: bs[nd], v: +d * 10 ** bs[nd]}; }
function readBands() {
  if (mode === 4) { const r = bandVal(b4, 2); return {...r, tol: '±5%', rev: null}; }
  const r = bandVal(b5, 3), rv = bandVal([...b5].reverse(), 3);
  return {...r, tol: 'ดู datasheet', rev: rv};
}
const tauOf = () => RS[ri] * CS[ci] * 1e-6;
const RS = [1e3, 4.7e3, 10e3, 47e3, 100e3], CS = [100, 470, 1000, 2200];
let ri = 2, ci = 2, tFrac = .2;
const LS = [1, 10, 100], IS = [.1, .5, 1], TS = [1, 10, 100];
let li = 1, ii = 2, ti = 1, diode = false;
const spike = () => LS[li] * 1e-3 * IS[ii] / (TS[ti] * 1e-6);

/* ---------- layout ---------- */
let I;
const K = 30, Z = .35;
const SMD = [{r: 'R27', x: 1.4, c: '102'}, {r: 'R23', x: 4.1, c: '152'}, {r: 'R8', x: 6.8, c: '4R7'}, {r: 'R5', x: 9.5, c: '000'}];
const SY = 5.3;
const BAND4 = [3.35, 3.75, 4.15, 5.45], BAND5 = [3.3, 3.65, 4.0, 4.35, 5.45];
const LOOP_C = [[13.0, 3.95], [13.0, 5.6], [16.0, 5.6], [16.0, 1.4], [13.5, 1.4], [13.5, 2.05]];
const COIL = [[10.3, 11.4], [10.3, 9.4], [11.8, 9.4], [12.1, 8.3], [13.1, 8.3], [13.4, 9.4]];
const SWP = [[13.4, 9.4], [14.8, 9.4], [14.8, 10.3]], GNDP = [[14.8, 10.9], [14.8, 11.4], [16.6, 11.4]];
const DLOOP = [[13.4, 9.4], [13.4, 10.6], [11.8, 10.6], [11.8, 9.4], [12.1, 8.3], [13.1, 8.3], [13.4, 9.4]];

const mk = pts => {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  return {L, at(d) { d = ((d % L) + L) % L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; }};
};
const S2 = (a, z = Z + .05) => a.map(([x, y]) => I.P(x, y, z));
function dotsOff(api) { api.qa('.dot').forEach(d => { d.style.opacity = 0; }); }
async function flow(api, pts, n, ms, rate = () => 1, cls = '') {
  const p = mk(pts), ds = api.qa('.dot').slice(0, n); let off = 0, last = 0;
  ds.forEach(d => { d.setAttribute('class', 'dot ' + cls); d.style.opacity = 1; });
  await api.tween(ms, (e, k) => { off += (k - last) * ms * .11 * rate(k); last = k; ds.forEach((d, i) => api.at(d, p.at(off + i * p.L / n))); });
}

/* probes */
let PR = null, JACK, IB;
const lerp = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
function probes(api, a, b) {
  PR = [a, b];
  [a, b].forEach((p, i) => {
    api.at('#pr' + i, p);
    const [jx, jy] = JACK[i], ex = p[0] + 9, ey = p[1] - 34;
    api.q('#ld' + i).setAttribute('d', `M${jx.toFixed(1)},${jy.toFixed(1)} Q${((jx + ex) / 2).toFixed(1)},${(Math.max(jy, ey) + 70).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`);
  });
}
const home = () => [[JACK[0][0] + 80, JACK[0][1] - 10], [JACK[1][0] + 90, JACK[1][1] + 12]];
function moveProbes(api, a, b, ms = 650) { const A = PR.map(p => p.slice()); return api.tween(ms, e => probes(api, lerp(A[0], a, e), lerp(A[1], b, e))); }
const dmm = (api, t) => { api.q('#dmm').textContent = t; };
const hl = (api, id) => api.qa('.hlp').forEach(h => h.classList.toggle('on', h.id === 'h' + id));
function bandsSVG() {
  const xs = mode === 4 ? BAND4 : BAND5, cols = mode === 4 ? [...b4.map(i => CC[i][1]), GOLD] : b5.map(i => CC[i][1]);
  // the whole R1 is redrawn as a real axial resistor carrying the chosen bands (IB: z=0 is the board top)
  return IB.axialR(3, 2.4, .55, cols, {along: 'x', L: 3, D: .8, lead: .85});
}
function drawBands(api) { api.q('#bands').innerHTML = bandsSVG(); }
function setCode(api, ref, code) { const t = api.q('#cd' + ref); if (t) t.textContent = code; }
// slot 2 (R23) doubles as the part the learner types a code for in step 2
function setSlot(api, c, k) { setCode(api, 'R23', c); api.q('#sk1').textContent = k + '23'; }
const ohm = v => v < 1 ? v.toFixed(2) + ' Ω' : si(v, 'Ω', 3);

/* ---------- cards ---------- */
function logReset(api, empty) { api.cardB('สิ่งที่อ่านได้', 'ค่า DMM เป็นตัวอย่าง', api.logTable(['ชิ้น', 'บนตัว', 'แปลได้', 'DMM'], empty)); }
function cardBands(api) {
  const r = readBands(), nb = mode, labels = mode === 4 ? ['เลขตัวที่ 1', 'เลขตัวที่ 2', 'จำนวนศูนย์'] : ['เลขตัวที่ 1', 'เลขตัวที่ 2', 'เลขตัวที่ 3', 'จำนวนศูนย์', 'แถบท้าย'];
  const arr = mode === 4 ? b4 : b5;
  const rowsH = labels.map((lab, j) => `<div class="x11-br"><span>แถบ ${j + 1} <small>${lab}</small></span><div>${CC.map(([n, c], v) => `<button data-j="${j}" data-v="${v}" title="${n}" aria-label="${n}" aria-pressed="${arr[j] === v}" style="--c:${c}"></button>`).join('')}</div><b>${CC[arr[j]][0]}</b></div>`).join('');
  const lo = r.v * .95, hi = r.v * 1.05;
  api.cardA('อ่านแถบสี R1', 'กดสีของแต่ละแถบ', `<div class="defs"><button data-m="4" aria-pressed="${mode === 4}">4 แถบ + ทอง</button><button data-m="5" aria-pressed="${mode === 5}">5 แถบ ตัวละเอียด</button></div>
    ${rowsH}${mode === 4 ? '<div class="x11-br"><span>แถบ 4 <small>tolerance</small></span><div><i class="x11-gold"></i></div><b>ทอง ±5%</b></div>' : ''}
    <div class="x11-big">${r.d} เติมศูนย์ ${r.z} ตัว = ${si(r.v, 'Ω')} <small>${E(r.tol)}</small></div>
    <p class="defnote">${mode === 4 ? `±5% แปลว่าค่าจริงของตัวนี้อยู่ได้ตั้งแต่ ${si(lo, 'Ω')} ถึง ${si(hi, 'Ω')}` : `ตัวนี้ไม่มีแถบทองหรือเงิน ถ้าเผลออ่านจากอีกปลาย จะได้ ${r.rev.d} เติมศูนย์ ${r.rev.z} ตัว = <b class="x11-hot">${si(r.rev.v, 'Ω')}</b> ${r.rev.v === r.v ? 'ซึ่งบังเอิญเท่ากัน' : 'ซึ่งเป็นคนละค่า'} จึงต้องยืนยันด้วย datasheet หรือวัดค่าจริง`}</p>`);
  api.A.onclick = e => {
    const m = e.target.closest('[data-m]'); if (m) { mode = +m.dataset.m; drawBands(api); cardBands(api); return; }
    const b = e.target.closest('[data-j]'); if (!b) return;
    (mode === 4 ? b4 : b5)[+b.dataset.j] = +b.dataset.v; drawBands(api); cardBands(api);
  };
}
let code = '473', kind = 'C';
function cardSmd(api) {
  const r = decode(code, kind);
  api.cardA('แปลรหัส SMD', 'พิมพ์รหัส แล้วเลือกชนิด', `<div class="x11-in"><label>รหัสบนตัว<input id="x11code" value="${E(code)}" maxlength="5" autocomplete="off" spellcheck="false"></label>
    <div class="defs" style="padding:0">${Object.keys(KIND).map(k => `<button data-k="${k}" aria-pressed="${k === kind}">${k} ${KIND[k].n.split(' ')[0]}</button>`).join('')}</div></div>
    <div class="x11-big">${r.ok ? si(r.v, KIND[kind].u) : '—'} <small>${E(r.how)}</small></div>
    <div class="defs">${[['331', 'R'], ['103', 'R'], ['000', 'R'], ['473', 'C'], ['104', 'C'], ['100', 'L'], ['4R7', 'R'], ['1002', 'R']].map(([c, k]) => `<button data-c="${c}" data-ck="${k}">${c} บน ${k}</button>`).join('')}</div>
    <p class="defnote">หน่วยตั้งต้นของตัวต้านทานคือ Ω ตัวเก็บประจุคือ pF และตัวเหนี่ยวนำ (บางผู้ผลิต) คือ µH รหัสพวกนี้เป็นระบบที่ใช้กันทั่วไป ถ้าไม่แน่ใจให้ดู datasheet</p>`);
  api.A.onclick = e => {
    const k = e.target.closest('[data-k]'), c = e.target.closest('[data-c]');
    if (k) kind = k.dataset.k; else if (c) { code = c.dataset.c; kind = c.dataset.ck; } else return;
    cardSmd(api); setSlot(api, code, kind);
  };
  api.A.oninput = e => { if (e.target.id !== 'x11code') return; code = e.target.value; const pos = e.target.selectionStart; cardSmd(api); setSlot(api, code, kind); const el = document.getElementById('x11code'); el.focus(); el.setSelectionRange(pos, pos); };
}
function curve(tau, frac) {
  const W = 280, H = 90, pts = [];
  for (let i = 0; i <= 60; i++) { const x = i / 60; pts.push(`${(20 + x * W).toFixed(1)},${(10 + H - H * Math.exp(-5 * x)).toFixed(1)}`); }
  const mx = 20 + frac * W, my = 10 + H - H * Math.exp(-5 * frac);
  let tk = ''; for (let n = 1; n <= 5; n++) { const x = 20 + n / 5 * W; tk += `<line x1="${x}" y1="${10 + H}" x2="${x}" y2="${16 + H}"/><text x="${x}" y="${30 + H}">${n}τ</text>`; }
  return `<svg class="x11-plot" viewBox="0 0 320 ${H + 36}"><line x1="20" y1="${10 + H}" x2="${20 + W}" y2="${10 + H}"/><line x1="20" y1="10" x2="20" y2="${10 + H}"/>${tk}<text x="16" y="16" text-anchor="end">12</text><polyline points="${pts.join(' ')}"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5"/></svg>`;
}
function cardTau(api) {
  const tau = tauOf(), t = tFrac * 5 * tau, v = 12 * Math.exp(-t / tau);
  api.cardA('ตัวเก็บประจุคายประจุ', 'C1 ชาร์จ 12 V แล้วถอดไฟ', `<div class="defs">${RS.map((r, i) => `<button data-r="${i}" aria-pressed="${i === ri}">R ${si(r, 'Ω')}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${CS.map((c, i) => `<button data-c="${i}" aria-pressed="${i === ci}">C ${c.toLocaleString('en-US')} µF</button>`).join('')}</div>
    <div class="x11-big">τ = R × C = ${+tau.toPrecision(3)} วินาที</div>
    ${curve(tau, tFrac)}
    <label class="x11-sl">เวลาหลังถอดไฟ <input id="x11t" type="range" min="0" max="1" step="0.01" value="${tFrac}"> <b>${+t.toPrecision(3)} s → ${v.toFixed(2)} V (${(v / 12 * 100).toFixed(1)}%)</b></label>
    <p class="defnote">ทุก 1τ แรงดันจะเหลือราว 37% และต้องรอ 5τ = ${+(5 * tau).toPrecision(3)} วินาที จึงเหลือไม่ถึง 1% ${v > 1 ? api.res('ยังไม่ศูนย์ ต้องวัดก่อนแตะ', 'bad') : api.res('ต่ำแล้ว แต่ยังต้องวัดยืนยัน', 'may')}</p>`);
  api.A.onclick = e => { const r = e.target.closest('[data-r]'), c = e.target.closest('[data-c]'); if (r) ri = +r.dataset.r; else if (c) ci = +c.dataset.c; else return; cardTau(api); setCode(api, 'R50', enc(RS[ri])); };
  api.A.oninput = e => { if (e.target.id === 'x11t') { tFrac = +e.target.value; cardTau(api); document.getElementById('x11t').focus(); } };
}
function cardL(api) {
  const v = spike();
  api.cardA('ตัดกระแสขดลวดรีเลย์', 'V ≈ L × ΔI ÷ Δt', `<div class="defs">${LS.map((x, i) => `<button data-l="${i}" aria-pressed="${i === li}">L ${x} mH</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${IS.map((x, i) => `<button data-i="${i}" aria-pressed="${i === ii}">ΔI ${x} A</button>`).join('')}${TS.map((x, i) => `<button data-t="${i}" aria-pressed="${i === ti}">Δt ${x} µs</button>`).join('')}</div>
    <div class="x11-big">${diode ? 'มีไดโอดคร่อม' : `≈ ${Math.round(v).toLocaleString('en-US')} V`} <small>${diode ? 'กระแสของขดไหลวนผ่านไดโอดแล้วค่อย ๆ หมดไป แรงดันจึงไม่พุ่งคร่อมสวิตช์' : `แรงดันนี้คร่อมสวิตช์ที่ทนได้ 30 V ${v > 30 ? 'จึงเกินพิกัดราว ' + (v / 30).toFixed(0) + ' เท่า' : 'ยังไม่เกินพิกัด'}`}</small></div>
    <div class="defs"><button id="x11d" aria-pressed="${diode}">${diode ? 'ถอด flyback diode' : 'ใส่ flyback diode'}</button></div>
    <p class="defnote">${E(LS[li])} mH × ${IS[ii]} A ÷ ${TS[ti]} µs ${diode ? '' : `= ${Math.round(v).toLocaleString('en-US')} V`}<br>ตอนใส่ไดโอด ให้หันด้านที่มีแถบเข้าหาราง +12 V</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) li = +b.dataset.l; else if (b.dataset.i) ii = +b.dataset.i; else if (b.dataset.t) ti = +b.dataset.t; else if (b.id === 'x11d') { diode = !diode; showDiode(api); } else return;
    cardL(api);
  };
}
const showDiode = api => { api.q('#gD5').style.opacity = diode ? 1 : .18; };
const CARDS = [cardBands, cardSmd, cardTau, cardL];

/* ---------- lab: BOM check ---------- */
const BOM = [{r: 'R27', bom: '10 kΩ', v: 10e3, code: '102', x: 1.4}, {r: 'R23', bom: '1.5 kΩ', v: 1.5e3, code: '152', x: 4.1}, {r: 'R8', bom: '4.7 Ω', v: 4.7, code: '4R7', x: 6.8}, {r: 'R5', bom: '0 Ω', v: 0, code: '000', x: 9.5}];
let boards = 3;
function labCard(api) {
  api.cardA('BOM กับรหัสบนตัวชิ้น', 'ลองแก้รหัสของชิ้นที่ถูกวางลงบอร์ด', `<div class="x11-bom"><div class="h">ชิ้น</div><div class="h">BOM</div><div class="h">รหัสบนตัว</div><div class="h">แปลได้</div>
    ${BOM.map((b, i) => { const r = decode(b.code, 'R'); const ok = r.ok && (b.v ? Math.abs(r.v - b.v) / b.v <= .05 : r.v === 0); return `<div><b>${b.r}</b></div><div>${b.bom}</div><div><input data-i="${i}" value="${E(b.code)}" maxlength="5" autocomplete="off" spellcheck="false"></div><div>${r.ok ? si(r.v, 'Ω') : '—'} ${api.res(ok ? 'ตรง' : 'ไม่ตรง', ok ? 'ok' : 'bad')}</div>`; }).join('')}</div>
    <div class="defs">${[1, 3].map(n => `<button data-n="${n}" aria-pressed="${n === boards}">ปล่อย ${n} แผ่น</button>`).join('')}</div>
    <p class="defnote">ICT วัดทีละชิ้นแล้วเทียบกับ BOM โดยใช้เกณฑ์ ±5% (ตัวอย่าง) ค่าตั้งต้นของ R27 มาจากกรณีในหนังสือ คือ BOM เขียนไว้ 10 kΩ แต่ตัวที่ใส่ลงไปพิมพ์ว่า 102</p>`);
  api.A.oninput = e => { const i = e.target.dataset.i; if (i == null) return; BOM[+i].code = e.target.value; setCode(api, BOM[+i].r, e.target.value); const pos = e.target.selectionStart; labCard(api); const el = api.A.querySelector(`input[data-i="${i}"]`); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { boards = +b.dataset.n; labCard(api); } };
}
function labSide(api, res) {
  if (!res) return `<div class="blk stepc"><h3><i>?</i>ICT ฟ้อง R27 ต่ำไป ทุกแผ่น</h3><p>บอร์ดเข้า ICT ทีละแผ่น แล้วเข็มจะวัดตัวต้านทานทีละตัวเพื่อเทียบกับ <b>BOM</b> ลองแก้รหัสบนตัวชิ้นในการ์ด แล้วกด <b>ปล่อยบอร์ด</b></p></div>
    <div class="blk"><p>ถ้าชิ้นไหนตก ให้อ่านรหัสบนตัวชิ้นแล้วแปลเป็นค่า จากนั้นดูว่า <b>ผิดเหมือนกันทุกแผ่น</b> หรือผิดแค่แผ่นเดียว</p></div>`;
  const bad = res.filter(r => !r.ok), refs = [...new Set(bad.map(r => r.r))];
  return `<div class="blk stepc"><h3><i>${bad.length ? '✕' : '✓'}</i>${bad.length ? `ตก ${bad.length} ครั้ง ที่ ${E(refs.join(' '))}` : 'ทุกชิ้นตรง BOM'}</h3>
    <p>${bad.length ? refs.map(r => { const b = BOM.find(x => x.r === r), d = decode(b.code, 'R'); return `${E(r)} ใน BOM คือ ${E(b.bom)} แต่บนตัวพิมพ์ว่า <b>${E(b.code)}</b> ซึ่งแปลได้ ${d.ok ? si(d.v, 'Ω') : 'ไม่ออก'}`; }).join('<br>') : 'ค่าที่วัดได้อยู่ในเกณฑ์ทุกชิ้น'}</p></div>
    ${bad.length ? `<div class="blk miss"><h4>ไล่ต่อยังไง</h4><ul>${boards > 1 ? '<li>ชิ้นนี้ผิด <b>เหมือนกันทุกแผ่น</b> จึงสงสัยว่าใส่ม้วนชิ้นส่วนผิด ให้แจ้งทีมเครื่องวางชิ้นส่วน</li>' : '<li>ลองปล่อย 3 แผ่น เพื่อดูว่าผิดซ้ำที่จุดเดิมหรือไม่</li>'}<li>ขั้นตอนกักล็อตให้ <b>ถามพี่ที่หน้างาน</b></li></ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
/* ---------- motion that follows the teacher: ambient flow + cue ring ---------- */
let GEN = 0, RING = null, AMBP = [], AMBO = {};
const kitPath = pts => {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  return {L, at(d) { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; }};
};
const kitPt = p => !p ? null : p.s ? p.s : I.P(p[0], p[1], p[2] ?? Z);
// keep relevant dots moving along screen paths for as long as the step plays (stops when the step changes)
function ambient(api, paths, opt = {}) {
  const g = ++GEN, els = api.qa('.amb'), t0 = performance.now();
  AMBP = paths.filter(p => p && p.length > 1).map(kitPath); AMBO = {n: 4, per: 2.8, ...opt};
  els.forEach(e => e.setAttribute('class', 'amb ' + (AMBO.cls || '')));
  (async () => {
    try {
      while (g === GEN) {
        const t = (performance.now() - t0) / 1000 * api.speed, np = AMBP.length;
        els.forEach((el, j) => {
          const p = np ? AMBP[j % np] : null, k = np ? Math.floor(j / np) : 0;
          if (!p || k >= AMBO.n) { el.setAttribute('opacity', 0); return; }
          const [x, y] = p.at(((t / AMBO.per + k / AMBO.n) % 1) * p.L);
          el.setAttribute('cx', x.toFixed(1)); el.setAttribute('cy', y.toFixed(1)); el.setAttribute('opacity', 1);
        });
        const r = api.q('#cring'), r2 = api.q('#cring2');
        if (RING && r) { const u = (t * .9) % 1; r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); r.setAttribute('opacity', 1);
          r2.setAttribute('cx', RING[0].toFixed(1)); r2.setAttribute('cy', RING[1].toFixed(1)); r2.setAttribute('r', (RING[2] + u * 22).toFixed(1)); r2.setAttribute('opacity', (1 - u).toFixed(2)); }
        await api.sleep(40);
      }
    } catch (e) { /* stopped */ }
  })();
}
function calm(api) { GEN++; RING = null; api.qa('.amb').forEach(e => e.setAttribute('opacity', 0)); ['#cring', '#cring2'].forEach(s => api.q(s)?.setAttribute('opacity', 0)); }
function ringAt(api, p, r = 18) { const q = kitPt(p); RING = q ? [q[0], q[1], r] : null; if (!q) ['#cring', '#cring2'].forEach(s => api.q(s)?.setAttribute('opacity', 0)); else api.q('#cring').setAttribute('r', r); }
const kitSVG = () => { let s = ''; for (let k = 0; k < 24; k++) s += '<circle class="amb" r="4.6" opacity="0"/>'; return s + '<circle id="cring2" class="cring2" r="18" opacity="0"/><circle id="cring" class="cring" r="18" opacity="0"/>'; };
const KITCSS = `#scene .amb{fill:#ffd23a;stroke:#7a5200;stroke-width:1;pointer-events:none}#scene .amb.b{fill:#4d8dff;stroke:#0b1a5e}#scene .amb.g{fill:#4fd18b;stroke:#0b3a1e}#scene .amb.r{fill:#ff6a5a;stroke:#7a1d1d}
#scene .cring{fill:none;stroke:#f0ac18;stroke-width:3.5;pointer-events:none}#scene .cring2{fill:none;stroke:#f0ac18;stroke-width:2;pointer-events:none}
`;
// called by the engine right before sentence i is read: point at what the sentence is about, and switch the flow to it
function kitCue(api, step, i, CUE, AMB) {
  const c = CUE[step]?.[i];
  if (c === undefined) return;
  const o = c && !Array.isArray(c) && !c.s ? c : {at: c};
  if ('at' in o) ringAt(api, o.at, o.r);
  if (o.flow) { const a = AMB[o.flow]; if (a) { const [paths, opt] = a(); AMBP = paths.filter(p => p && p.length > 1).map(kitPath); AMBO = {n: 4, per: 2.8, ...opt}; api.qa('.amb').forEach(e => e.setAttribute('class', 'amb ' + (AMBO.cls || ''))); } }
  if (o.pan) api.pan(kitPt(o.at)[0]);
  if (o.do) o.do(api);
}
function startAmb(api, key, AMB) { const a = AMB[key]; const [paths, opt] = a ? a() : [[], {}]; ambient(api, paths, opt); }

const P3 = (x, y, z = Z + .05) => I.P(x, y, z);
const rowP = (a, z) => a.map(([x, y]) => P3(x, y, z));
const AMB = {
  0: () => [[rowP([[2.15, 2.4], [2.15, 2.4], [6.85, 2.4]], Z + .55)], {n: 3, per: 2.2}],
  1: () => [[rowP([[1, SY + .4], [11.4, SY + .4]], Z + .42)], {n: 3, per: 3.4, cls: 'b'}],
  2: () => [[S2(LOOP_C)], {n: 3, per: 6}],
  3: () => [[S2([...COIL, ...SWP]), S2(GNDP)], {n: 3, per: 2.4}],
  dl: () => [[S2(DLOOP)], {n: 4, per: 2.4}],
  fuse: () => [[rowP([[17.2, 7.25], [19.9, 7.25]], Z + .45)], {n: 3, per: 2}],
  lab: () => [[rowP([[1, SY + .4], [11.4, SY + .4]], Z + .42)], {n: 3, per: 2.6, cls: 'b'}]
};
const R1C = [4.5, 2.4, Z + .9], DMMS = [-3.9, 5.2, 2.3], SMDP = i => [SMD[i].x + .8, SY + .4, Z + .4];
const CUE = {
  0: [R1C, R1C, [5.45, 2.4, Z + .9], [3.35, 2.4, Z + .9], [3.75, 2.4, Z + .9], [5.45, 2.4, Z + .9], DMMS, [5.45, 2.4, Z + .9]],
  1: [SMDP(0), SMDP(1), SMDP(0), SMDP(2), SMDP(3), [7.8, 8.6, Z + 1.5], [3.5, 8.4, Z + .5], [SMD[0].x + .8, SY + 1.5, Z]],
  2: [[13.2, 3.0, Z + 1.6], [13.2, 3.0, Z + 1.6], [13.2, 3.0, Z + 1.6], DMMS, [16.3, 3.6, Z + .3], [16.3, 3.6, Z + .3], DMMS, [13.2, 3.0, Z + 1.6]],
  3: [[18.25, 2.15, Z + 1], [12.65, 8.15, Z + 1.5], [12.65, 8.15, Z + 1.5], [15.0, 10.6, Z + .5], [15.0, 10.6, Z + .5], {at: [12.6, 10.6, Z + .3], flow: 'dl'}, {at: [18.45, 7.2, Z + .4], flow: 'fuse'}, [18.45, 7.2, Z + .4]],
  lab: [SMDP(0), SMDP(0), DMMS, SMDP(0), SMDP(0)]
};

TDX.add({
  id: 'b1-11',
  title: 'อ่านค่า R C L แถบสี และรหัส SMD',
  sub: 'ตัวต้านทาน ตัวเก็บประจุ ตัวเหนี่ยวนำ และฟิวส์ไม่มีขั้ว จะใส่ด้านไหนก็ได้ แต่ต้องอ่านค่าให้ถูก และ **ค่าที่อ่านได้ต้องตรงกับ `BOM`** เพราะ ICT จะฟ้องทันทีถ้าใส่ชิ้นผิดค่า',
  cap: 'บอร์ดตัวอย่าง ชื่อชิ้นและค่าที่มิเตอร์อ่านได้เป็นค่าตัวอย่าง',
  alt: 'บอร์ดที่มีตัวต้านทานแถบสี ชิป SMD ตัวเก็บประจุ รีเลย์ ฟิวส์ และมัลติมิเตอร์',
  view: [1040, 618],
  css: `${KITCSS}#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

#scene .ft.pcb{fill:#1f6b3a}#scene .fl.pcb{fill:#14502b}#scene .fr.pcb{fill:#103f22}
#scene .silk{font:600 11.5px var(--mono);fill:#f4f6f0;paint-order:stroke;stroke:#0d2a17;stroke-width:3px;stroke-linejoin:round}
#scene .pad{fill:#c9ccd0;stroke:#8a8f95;stroke-width:1}
#scene .trace{fill:none;stroke:#c08a3a;stroke-width:3;stroke-linejoin:round;opacity:.8}
#scene .rbody{fill:#e9d2b0!important;stroke:#a88a62!important}
#scene .bnd{stroke:#5a4a30;stroke-width:.8}
#scene .lead{stroke:#8a8f95;stroke-width:2.4}
#scene .smb{fill:#26282b!important;stroke:#111!important}
#scene .cap{fill:#c9ccd0!important;stroke:#8a8f95!important}
#scene .mlcc{fill:#b47a45!important;stroke:#7a4a22!important}
#scene .code{font:700 11px var(--mono);fill:#fff}
#scene .disc{fill:#e8a75a;stroke:#b9782f;stroke-width:2}
#scene .dtx{font:700 12px var(--mono);fill:#4a2e10}
#scene .ecap{fill:#2b4c8c;stroke:#14205e;stroke-width:1.3}
#scene .ecap.ct{fill:#c7d2e8}
#scene .estr{fill:#c7d2e8;stroke:#14205e;stroke-width:1}
#scene .ind{fill:#2f3439!important;stroke:#111!important}
#scene .relay{fill:#f1f1ea!important;stroke:#6b6b5a!important}
#scene .ft.relay.on{fill:var(--ysoft)!important;stroke:var(--y)!important}
#scene .fuse{fill:#eef5fb!important;stroke:#8a8f95!important}
#scene .dmm{fill:#f0c419!important;stroke:#7a5200!important}
#scene .lcd{font:600 14px var(--mono);fill:var(--onb)}
#scene .jack{stroke:#111;stroke-width:1.5}
#scene .lead0{fill:none;stroke:var(--r);stroke-width:2.2}#scene .lead1{fill:none;stroke:#26282b;stroke-width:2.2}
#scene .pb0{stroke:var(--r);stroke-width:5;stroke-linecap:round}#scene .pb1{stroke:#26282b;stroke-width:5;stroke-linecap:round}
#scene .tip{stroke:#8a8f95;stroke-width:2}
#scene .hlp{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:.9}
#scene .lens{fill:none;stroke:var(--blue);stroke-width:3;opacity:0;transition:opacity .2s}
#scene .dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .dot.d{fill:var(--g);stroke:#0b4a2a}
#scene #spike circle{fill:none;stroke:var(--r);stroke-width:3}
#scene #spike text{font:700 14px var(--mono);fill:var(--r)}
.x11-br{display:grid;grid-template-columns:92px 1fr 58px;align-items:center;gap:8px;padding:3px 16px;font-size:13.5px}
.x11-br small{display:block;color:var(--ink2);font-size:12px}
.x11-br>div{display:flex;flex-wrap:wrap;gap:3px}
.x11-br button{width:24px;height:28px;border:1px solid var(--line);background:var(--c);padding:0}
.x11-br button[aria-pressed=true]{outline:3px solid var(--blue);outline-offset:1px}
.x11-gold{display:block;width:24px;height:28px;background:#c9a23a;border:1px solid var(--line)}
.x11-big{font:600 24px/1.3 var(--mono);padding:10px 16px 4px;color:var(--blue)}
.x11-big small{display:block;font:500 13.5px var(--sans);color:var(--ink2)}
.x11-hot{color:var(--r)}
.x11-in{display:flex;flex-wrap:wrap;align-items:end;gap:10px;padding:12px 16px 0}
.x11-in label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x11-in input,.x11-bom input{height:42px;width:110px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:600 17px var(--mono);color:var(--ink)}
.x11-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:6px 16px;font-size:14px}
.x11-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x11-plot{display:block;width:100%;max-width:360px;margin:0 16px;height:auto}
.x11-plot line{stroke:var(--ink2);stroke-width:1.2}.x11-plot polyline{fill:none;stroke:var(--blue);stroke-width:2.6}
.x11-plot circle{fill:var(--r)}.x11-plot text{font:500 11px var(--mono);fill:var(--ink2);text-anchor:middle}
.x11-bom{display:grid;grid-template-columns:auto auto auto 1fr;gap:6px 12px;align-items:center;padding:12px 16px 0;font-size:14px}
.x11-bom .h{font:500 12.5px var(--mono);color:var(--ink2)}
.x11-bom input{width:90px;height:38px}
`,
  steps: [
    {t: 'อ่านแถบสีตัวต้านทาน',
      p: 'ก่อนอ่านแถบสี ให้หาแถบ **สีทองหรือสีเงิน** (tolerance) ให้เจอก่อน แล้วหันแถบนั้นไว้ทางขวา จากนั้นจึงอ่านจากปลายซ้าย ถ้าเป็นแบบ 4 แถบ สองแถบแรกคือตัวเลข และแถบที่สามบอกว่าต้องเติมศูนย์กี่ตัว ส่วนแบบ 5 แถบ สามแถบแรกคือตัวเลข',
      kv: [['สีแทนตัวเลข', 'ดำ 0 น้ำตาล 1 แดง 2 ส้ม 3 เหลือง 4 เขียว 5 น้ำเงิน 6 ม่วง 7 เทา 8 ขาว 9'], ['ตัวอย่างในหนังสือ', 'เขียว น้ำเงิน น้ำตาล ทอง อ่านได้ 56 แล้วเติมศูนย์ 1 ตัว จึงเป็น **560 Ω ±5%**'], ['ตัวต้านทานแบบละเอียด', 'หลายรุ่น **ไม่มีแถบทองหรือเงิน** จึงควรนับแถบ แล้วยืนยันค่าด้วย datasheet หรือวัดด้วยมิเตอร์']],
      mis: ['อ่านแถบสีกลับด้านแล้วได้ค่าอื่นออกมา จึงควร **หาแถบ tolerance ก่อนทุกครั้ง**'],
      q: {q: 'ตัวต้านทานแถบ แดง แดง ส้ม ทอง มีค่าเท่าไร', o: ['223 Ω', '22 kΩ ±5%', '2.2 kΩ ±5%'], a: 1, w: 'แดงคือ 2 แดงคือ 2 และส้มบอกให้เติมศูนย์ 3 ตัว จึงได้ 22,000 Ω หรือ 22 kΩ ส่วนแถบทองคือ ±5%'},
      photos: [{"f": "resistor_axial_560r.jpg", "t": "ตัวต้านทานจริงตัวนี้มีแถบเขียว น้ำเงิน น้ำตาล และแถบทองอยู่ทางขวา จึงอ่านจากซ้ายได้ 560 โอห์ม ±5%"}],
      say: ['ตัวต้านทานแบบมีขาไม่ได้พิมพ์ค่าไว้เป็นตัวเลข แต่ใช้แถบสีที่พันรอบตัวบอกค่าแทน',
        'งานแรกที่ต้องทำได้คืออ่านแถบสีให้ตรงกับ BOM เพราะถ้าใส่ผิดค่า เครื่อง ICT จะฟ้องทันที',
        'ดูที่วงกลมสีน้ำเงินในภาพ วงนี้หาแถบสีทองก่อน แล้วเราจะหันแถบทองไว้ทางขวาเสมอ',
        'จากนั้นวงจะเลื่อนไปอ่านจากปลายซ้ายทีละแถบ และป้ายด้านบนจะบอกว่าแต่ละสีคือเลขอะไร',
        'ค่าตั้งต้นในภาพคือ เขียว น้ำเงิน น้ำตาล ทอง เขียวคือห้า น้ำเงินคือหก และน้ำตาลบอกให้เติมศูนย์หนึ่งตัว',
        'จึงได้ 560 โอห์ม ส่วนแถบทองบอกว่าค่าจริงคลาดได้บวกลบห้าเปอร์เซ็นต์',
        'ตอนนี้มิเตอร์แตะขาทั้งสองข้างแล้ว และตัวเลขบนจอใกล้กับ 560 โอห์ม จึงยืนยันได้ว่าอ่านถูก',
        'สิ่งที่ต้องจำคือหาแถบ tolerance ให้เจอก่อนทุกครั้ง เพราะถ้าอ่านกลับด้านจะได้ค่าอื่น']},
    {t: 'รหัสบนชิ้น SMD',
      p: 'ชิ้น SMD ใช้รหัสตัวเลขแทนแถบสี ถ้ามี 3 หลัก สองหลักแรกคือตัวเลข และหลักที่สามบอกว่าต้องเติมศูนย์กี่ตัว ถ้ามี 4 หลักก็คิดแบบเดียวกัน เช่น `1002` คือ 10 kΩ สิ่งที่ต้องระวังคือ **รหัสเดียวกันให้ค่าต่างกันตามชนิดของชิ้น** จึงต้องดูชื่อบนบอร์ดก่อนว่าเป็น `R` `C` หรือ `L`',
      kv: [['`103` บนตัวต้านทาน', '10 แล้วเติมศูนย์ 3 ตัว ได้ 10 kΩ'], ['`4R7`', 'ตัว R ใช้แทนจุดทศนิยม จึงเป็น 4.7 Ω'], ['`0` หรือ `000`', 'ตัวต้านทาน 0 Ω ที่ใช้แทนสายต่อ'], ['`473` บนตัวเก็บประจุ', 'หน่วยตั้งต้นเป็น pF จึงได้ 47,000 pF หรือ 47 nF']],
      mis: ['เห็น `473` แล้วอ่านเป็นค่าเดียวกันทุกชิ้น ทั้งที่บนตัวต้านทานคือ 47 kΩ แต่บนตัวเก็บประจุคือ 47 nF จึงต้อง **ดูชื่อชิ้นก่อน**', 'คิดว่าชิ้นที่ไม่มีขั้วใส่ตัวไหนก็ได้ ทั้งที่ MLCC ต่างค่ากันหน้าตาเหมือนกันและแทบทุกตัวไม่พิมพ์ค่า จึงต้อง **ดูค่าจาก BOM**'],
      q: {q: 'ตัวเก็บประจุพิมพ์รหัส `104` มีค่าเท่าไร', o: ['100 kΩ', '100 nF', '104 pF'], a: 1, w: 'บนตัวเก็บประจุหน่วยตั้งต้นเป็น pF จึงได้ 10 แล้วเติมศูนย์ 4 ตัว เท่ากับ 100,000 pF หรือ 100 nF'},
      photos: [{"f": "smd_resistor.jpg", "t": "ตัวต้านทาน SMD ตัวนี้พิมพ์ว่า 331 คือ 33 แล้วเติมศูนย์หนึ่งตัว จึงได้ 330 โอห์ม"}, {"f": "mlcc_on_pcb.jpg", "t": "ก้อนสีน้ำตาลข้างป้าย C8 C9 C10 คือ MLCC ที่ไม่มีตัวเลข ส่วนก้อนดำที่พิมพ์ 152 และ 473 คือตัวต้านทาน"}],
      say: ['ชิ้น SMD ตัวเล็กเกินกว่าจะทาแถบสี ผู้ผลิตจึงพิมพ์รหัสตัวเลขไว้บนตัวแทน',
        'รหัสสามหลักอ่านแบบเดียวกับแถบสี คือสองหลักแรกเป็นตัวเลข และหลักที่สามบอกว่าต้องเติมศูนย์กี่ตัว',
        'ดูที่ R27 ที่วงกลมชี้อยู่ บนตัวพิมพ์ว่า 102 คือสิบแล้วเติมศูนย์สองตัว ได้หนึ่งพันโอห์ม หรือหนึ่งกิโลโอห์ม',
        'ถัดมาคือ R8 ที่พิมพ์ว่า 4R7 ตัว R ตรงกลางใช้แทนจุดทศนิยม จึงเป็นสี่จุดเจ็ดโอห์ม',
        'ส่วน R5 ที่พิมพ์ศูนย์สามตัว คือตัวต้านทานศูนย์โอห์มที่ใส่ไว้แทนสายต่อ',
        'รหัสเดียวกันอาจมีค่าต่างกันตามชนิดของชิ้น เช่น 473 บนตัวต้านทานคือ 47 กิโลโอห์ม แต่บนตัวเก็บประจุคือ 47 นาโนฟารัด เพราะหน่วยตั้งต้นของตัวเก็บประจุคือพิโคฟารัด',
        'ตัวเก็บประจุชนิด MLCC ก้อนสีน้ำตาลไม่มีตัวเลขพิมพ์ไว้เลย จึงต้องดูค่าจาก BOM อย่างเดียว',
        'สิ่งที่ต้องจำคือดูชื่อบนบอร์ดก่อนว่าเป็น R C หรือ L แล้วค่อยแปลรหัส']},
    {t: 'ตัวเก็บประจุค้างแรงดัน',
      p: 'ตัวเก็บประจุคือแผ่นโลหะสองแผ่นที่มีฉนวนคั่นไว้ และเก็บประจุได้ตาม **Q = C × V** เมื่อชาร์จเต็มแล้วจะกั้นไฟตรง แต่ยังให้ไฟสลับผ่านได้ หลังถอดไฟ แรงดันยังค้างอยู่และค่อย ๆ ลดลง ทุกช่วงเวลา **τ = R × C** แรงดันจะเหลือราว 37% และต้องผ่านไป 5τ จึงเหลือไม่ถึง 1%',
      kv: [['หน่วย', 'ฟารัด (F) บนบอร์ดมักเจอเป็น pF nF และ µF'], ['`decoupling`', 'ตัวเก็บประจุจ่ายกระแสให้ชิปได้ทันเวลา และช่วยลด ripple บนราง'], ['bulk capacitor ใน PSU', 'อาจค้างแรงดันไว้ได้หลายร้อยโวลต์'], ['10 kΩ กับ 1,000 µF', 'ได้ τ = 10 วินาที']],
      mis: ['ถอดไฟแล้วแตะรางทันที ทั้งที่ **ตัวเก็บประจุยังค้างแรงดันอยู่** จึงควรวัดก่อนแตะทุกครั้ง'],
      q: {q: 'R 10 kΩ กับ C 1,000 µF ชาร์จไว้ 12 V แล้วถอดไฟ ผ่านไป 10 วินาทีจะเหลือราวเท่าไร', o: ['0 V', 'ราว 4.4 V', 'ราว 11 V'], a: 1, w: '10 วินาทีเท่ากับ 1τ แรงดันจึงเหลือราว 37% ของ 12 V คือ 4.4 V ซึ่งยังไม่ใช่ศูนย์ ต้องวัดก่อนแตะ'},
      photos: [{"f": "ecap_minus_stripe.jpg", "t": "ตัวเก็บประจุ 47 µF 400 V ตัวนี้มีแถบสีเทาที่มีขีดดำบอกขาลบ ตัวที่ทนแรงดันสูงแบบนี้ต้องวัดก่อนแตะทุกครั้ง"}, {"f": "server_psu_pcb.jpg", "t": "ทรงกระบอกสีดำใหญ่ด้านบนของแผงชุดจ่ายไฟคือตัวเก็บประจุ bulk ซึ่งเป็นตัวที่ค้างแรงดันหลังถอดปลั๊ก"}],
      say: ['ตัวเก็บประจุคือแผ่นโลหะสองแผ่นที่มีฉนวนคั่นไว้ มันเก็บประจุไฟฟ้าได้คล้ายถังเก็บน้ำใบเล็ก',
        'บนบอร์ดมีตัวเก็บประจุหลายร้อยตัว เพื่อจ่ายกระแสให้ชิปได้ทันเวลา และช่วยให้แรงดันบนรางนิ่ง',
        'เรื่องที่อันตรายคือ หลังถอดไฟแล้ว ตัวเก็บประจุยังค้างแรงดันอยู่',
        'ดูที่ C1 ทรงกระบอกสีน้ำเงิน ตอนนี้ถอดไฟแล้ว แต่มิเตอร์ยังอ่านได้ 12 โวลต์',
        'จุดสีเหลืองคือกระแสที่ไหลออกผ่านตัวต้านทาน R50 จุดจะวิ่งช้าลงเรื่อย ๆ เพราะแรงดันที่เหลือลดลง',
        'ความเร็วในการคายประจุดูจากค่าทาว ซึ่งเท่ากับ R คูณ C ถ้า R เป็น 10 กิโลโอห์ม และ C เป็น 1,000 ไมโครฟารัด ค่าทาวจะเท่ากับ 10 วินาที',
        'ทุก ๆ หนึ่งทาว แรงดันจะเหลือราว 37 เปอร์เซ็นต์ หลัง 10 วินาที 12 โวลต์จึงเหลือราว 4.4 โวลต์ ซึ่งยังไม่ใช่ศูนย์',
        'สิ่งที่ต้องจำคือ ต้องรอราวห้าทาว แรงดันจึงเหลือไม่ถึงหนึ่งเปอร์เซ็นต์ และต้องวัดก่อนแตะทุกครั้ง']},
    {t: 'ตัวเหนี่ยวนำ รีเลย์ และฟิวส์',
      p: 'ตัวเหนี่ยวนำคือลวดที่พันเป็นขด และ **ไม่ยอมให้กระแสเปลี่ยนเร็ว** ถ้าตัดกระแสฉับพลัน แรงดันจะพุ่งขึ้นราว L × ΔI ÷ Δt รีเลย์บน fixture ของ FCT มีขดลวดอยู่ข้างใน จึงต้องมี `flyback diode` คร่อมขดไว้ทุกตัว',
      kv: [['10 mH ตัด 1 A ใน 10 µs', 'แรงดันพุ่งราว **1,000 V** คร่อมสวิตช์ที่ทนได้แค่ 30 V'], ['ตัวเหนี่ยวนำกำลัง', 'ก้อนดำเหลี่ยมรอบชิป ถ้าวัด Ω ได้ค่าต่ำถือว่าปกติ (ค่า DCR ดูใน datasheet) แต่ถ้าขึ้น `OL` แปลว่าลวดขาด'], ['ฟิวส์ (F)', 'ปิดไฟแล้ววัด Ω ถ้าได้ราว **0 Ω แปลว่าดี** ถ้าขึ้น `OL` แปลว่าขาด'], ['ไฟตรงที่นิ่งแล้ว', 'ตัวเหนี่ยวนำทำตัวเหมือนลวดเส้นหนึ่ง']],
      mis: ['เปลี่ยนฟิวส์ที่ขาดแล้วจ่ายไฟทันที ทั้งที่ฟิวส์ขาดมีสาเหตุเสมอ เช่นมีจุดลัดอยู่หลังฟิวส์ จึง **ต้องหาสาเหตุก่อนจ่ายไฟ**'],
      q: {q: 'ฟิวส์ขาด เปลี่ยนตัวใหม่แล้ว ควรทำอะไรก่อนจ่ายไฟ', o: ['จ่ายไฟทันทีเพื่อดูว่าติดไหม', 'หาสาเหตุก่อน เช่นจุดลัดหลังฟิวส์', 'เปลี่ยนเป็นฟิวส์ค่าสูงขึ้น'], a: 1, w: 'ฟิวส์ขาดมีสาเหตุเสมอ ถ้าจุดลัดยังอยู่ ฟิวส์ตัวใหม่ก็จะขาดอีก'},
      photos: [{"f": "fuse_glass_cartridge.jpg", "t": "ฟิวส์หลอดแก้วสองตัวนี้ยังมีลวดเส้นเล็กพาดอยู่ข้างใน แปลว่ายังไม่ขาด"}, {"f": "inductor_toroid.jpg", "t": "ตัวเหนี่ยวนำตัวนี้คือลวดทองแดงที่พันรอบแกนรูปวงแหวน"}],
      say: ['ตัวเหนี่ยวนำคือลวดที่พันเป็นขด และมันไม่ยอมให้กระแสเปลี่ยนเร็ว',
        'รีเลย์บน fixture ของ FCT ใช้ขดลวดแบบนี้ดูดหน้าสัมผัส เพื่อสลับสายวัดไปมา',
        'ดูที่ K1 ในภาพ ตอนนี้ Q1 เปิดอยู่ จุดสีเหลืองคือกระแสที่ไหลจาก 12 โวลต์ ผ่านขดลวด ลงกราวด์',
        'เมื่อ Q1 ตัดกระแสทันที ขดลวดจะพยายามรักษากระแสไว้ จนแรงดันพุ่งขึ้นตาม L คูณกระแสที่เปลี่ยน หารด้วยเวลาที่ใช้ตัด',
        'ตัวอย่างในหนังสือคือ 10 มิลลิเฮนรี ตัดกระแส 1 แอมป์ภายใน 10 ไมโครวินาที จะได้แรงดันราว 1,000 โวลต์ คร่อมสวิตช์ที่ทนได้แค่ 30 โวลต์',
        'flyback diode ที่คร่อมขดไว้จะให้กระแสไหลวนต่อแล้วค่อย ๆ หมด ลองกดใส่ไดโอดในการ์ดด้านล่าง แล้วกดเล่นใหม่',
        'ต่อมามิเตอร์วัดฟิวส์ F1 หลังปิดไฟ ถ้าได้ราวศูนย์โอห์มแปลว่าฟิวส์ดี ถ้าขึ้น OL แปลว่าฟิวส์ขาด',
        'สิ่งที่ต้องจำคือฟิวส์ขาดมีสาเหตุเสมอ ต้องหาจุดลัดให้เจอก่อน อย่าเปลี่ยนแล้วจ่ายไฟทันที']}
  ],
  draw(api) {
    I = api.iso(K, 400, 113);
    const {box, fy, fx, top, text, line, P, pts} = I, f = v => v.toFixed(1);
    let s = I.grid(-2, 26, -2, 15);
    s += box(0, 0, 0, 20, 12.2, Z, 'pcb');
    // traces
    for (const p of [LOOP_C, COIL.slice(0, 3), SWP, GNDP, [[13.4, 9.4], [13.4, 10.6]], [[11.8, 9.4], [11.8, 10.6]]]) s += `<polyline class="trace" points="${pts(p.map(([x, y]) => [x, y, Z]))}"/>`;
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="hlp" id="h${id}" points="${pts([[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]])}"/>`;
    // R1 axial
    s += hlp('R1', 1.6, 1.5, 7.4, 3.3);
    s += top(Z + .01, 1.9, 2.4, 2.15, 2.65, 'pad') + top(Z + .01, 6.6, 7.1, 2.15, 2.65, 'pad');
    IB = api.iso(K, 400, 113 - Z * K * .72);
    s += '<g id="bands"></g>';
    s += text(4.5, 2, Z + 1, 'R1 แถบสี', 'nm', -12);
    // SMD row
    SMD.forEach((c, i) => {
      const ref = c.r, cd = c.c;
      s += hlp(ref, c.x - .3, SY - .3, c.x + 1.9, SY + 1.1);
      s += I.smdR(c.x, SY, Z, '', {L: 1.6, W: .8, H: .35}); // code is the live text below, so the lab can change it
      const [tx, ty] = P(c.x + .8, SY + .4, Z + .35);
      s += `<text class="code" id="cd${ref}" x="${f(tx)}" y="${f(ty + 4)}" text-anchor="middle">${cd}</text>`;
      s += (ref === 'R5' ? text(c.x - .5, SY + .7, Z, ref, 'silk', 6) : text(c.x + .8, SY + 1.5, Z, ref, 'silk', 6)).replace('<text ', `<text id="sk${i}" `);
    });
    // MLCC
    [['C8', 1.4], ['C9', 3.1], ['C10', 4.8]].forEach(([r, x]) => { s += I.mlcc(x, 8.1, Z, {L: 1.2, W: .6, H: .5}) + text(x + .6, 9.1, Z, r, 'silk', 6); });
    s += hlp('MLCC', 1.1, 7.8, 6.3, 9.2);
    // disc cap C20 "473"
    const [dx, dy] = P(7.8, 8.6, Z + 1.5), [lx1, ly1] = P(7.6, 8.6, Z), [lx2, ly2] = P(8.0, 8.6, Z);
    s += hlp('C20', 7, 7.9, 8.7, 9.4);
    s += `<line class="lead" x1="${f(lx1)}" y1="${f(ly1)}" x2="${f(dx - 6)}" y2="${f(dy + 14)}"/><line class="lead" x1="${f(lx2)}" y1="${f(ly2)}" x2="${f(dx + 6)}" y2="${f(dy + 14)}"/><ellipse class="disc" cx="${f(dx)}" cy="${f(dy)}" rx="19" ry="20"/><text class="dtx" x="${f(dx)}" y="${f(dy + 4)}" text-anchor="middle">473</text>`;
    s += text(8.6, 9.6, Z, 'C20', 'silk', 6);
    s += text(3.1, 9.7, Z, 'MLCC ไม่พิมพ์ค่า', 'sb', 24);
    // bulk cap C1 + bleed resistor R50
    s += hlp('C1', 11.9, .9, 16.8, 6.1);
    s += I.smdR(15.6, 3.0, Z, '', {along: 'y', L: 1.6, W: .8, H: .35});
    { const [tx, ty] = P(16, 3.8, Z + .35); s += `<text class="code" id="cdR50" x="${f(tx)}" y="${f(ty + 4)}" text-anchor="middle">103</text>`; }
    s += text(16.9, 3.8, Z, 'R50', 'silk', 4);
    { const [cx, cy] = P(13.2, 3.0, Z + 2.4), [, by] = P(13.2, 3.0, Z), rx = .95 * K * 1.2247, ry = .95 * K * .7071, sx = (u, y) => [cx + u, y + ry * Math.sqrt(Math.max(0, 1 - (u / rx) ** 2))];
      s += `<path class="ecap" d="M${f(cx - rx)},${f(cy)} L${f(cx - rx)},${f(by)} A${f(rx)},${f(ry)} 0 0 0 ${f(cx + rx)},${f(by)} L${f(cx + rx)},${f(cy)} Z"/>`;
      const u1 = rx * .4, u2 = rx * .78, a = sx(u1, cy), b = sx(u2, cy), c = sx(u2, by), d = sx(u1, by);
      s += `<polygon class="estr" points="${[a, d, c, b].map(p => p.map(f).join(',')).join(' ')}"/><text class="code" style="fill:#14205e;font-size:16px" x="${f(cx + rx * .59)}" y="${f((cy + by) / 2 + 12)}" text-anchor="middle">−</text>`;
      s += `<ellipse class="ecap ct" cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"/><line class="jack" x1="${f(cx - 12)}" y1="${f(cy)}" x2="${f(cx + 12)}" y2="${f(cy)}"/><line class="jack" x1="${f(cx)}" y1="${f(cy - 7)}" x2="${f(cx)}" y2="${f(cy + 7)}"/>`; }
    s += text(13.2, 3.0, Z + 2.4, 'C1 1,000 µF', 'nm', -30);
    // L1 + F1
    s += hlp('L1', 17, .9, 19.6, 3.6) + box(17.3, 1.2, Z, 1.9, 1.9, 1.0, 'ind') + text(18.25, 2.15, Z + 1, 'L1', 'code', 4) + text(18.4, 3.2, Z, 'ตัวเหนี่ยวนำกำลัง', 'silk', 18);
    s += hlp('F1', 16.9, 6.6, 19.8, 7.9) + box(17.2, 6.9, Z, .45, .7, .5, 'cap') + box(17.65, 6.9, Z, 1.6, .7, .5, 'fuse') + box(19.25, 6.9, Z, .45, .7, .5, 'cap') + line([17.65, 7.25, Z + .5], [19.25, 7.25, Z + .5], 'trace');
    s += text(18.45, 7.6, Z, 'F1 ฟิวส์', 'silk', 8);
    // relay K1, D5, Q1
    s += hlp('K1', 9.8, 7.0, 17, 11.9);
    s += `<g id="gD5">${box(12.1, 10.4, Z + .05, .9, .4, .35, 'smb')}${box(12.1, 10.4, Z + .05, .18, .4, .36, 'cap')}</g>`;
    s += text(12.6, 10.9, Z, 'D5', 'silk', 6);
    s += box(11.5, 7.3, Z, 2.3, 1.7, 1.5, 'relay').replace('class="ft relay"', 'class="ft relay" id="k1top"') + text(12.65, 8.15, Z + 1.5, 'K1 รีเลย์', 'nm', 4);
    s += box(14.5, 10.3, Z, .7, .55, .3, 'smb') + text(15.6, 10.6, Z, 'Q1', 'silk', 4);
    s += top(Z + .01, 10, 10.6, 11.1, 11.7, 'pad') + text(10.3, 11.4, Z, '+12 V', 'silk', 18) + top(Z + .01, 16.3, 16.9, 11.1, 11.7, 'pad') + text(16.6, 11.4, Z, 'GND', 'silk', 18);
    // multimeter
    s += box(-5.4, 3.4, 0, 3, 1.8, 3.4, 'dmm') + fy(5.2, -5.1, -2.7, 2.1, 3.1, 'scr') + fy(5.2, -4.7, -3.1, .9, 1.7, 'lt');
    const [mx, my] = P(-3.9, 5.2, 2.42); s += `<text class="lcd" id="dmm" transform="matrix(.866 .5 0 1 ${f(mx)} ${f(my)})" text-anchor="middle">----</text>`;
    JACK = [P(-4.5, 5.2, .45), P(-3.3, 5.2, .45)];
    s += JACK.map(([x, y]) => `<circle class="jack" cx="${f(x)}" cy="${f(y)}" r="4" fill="#111"/>`).join('');
    s += text(-3.9, 4.3, 3.4, 'มัลติมิเตอร์', 'nm', -14);
    // dots, spike, lens, probes
    for (let k = 0; k < 10; k++) s += `<circle class="dot" r="4.5"/>`;
    const [qx, qy] = P(14.85, 10.55, Z + .3);
    s += `<g id="spike" transform="translate(${f(qx)},${f(qy)})" style="opacity:0"><circle r="16"/><circle r="28"/></g>`;
    s += `<circle class="lens" id="lens" r="30"/>`;
    s += [0, 1].map(i => `<path class="lead${i}" id="ld${i}"/><g id="pr${i}"><line class="tip" x1="0" y1="0" x2="3" y2="-10"/><line class="pb${i}" x1="3" y1="-10" x2="9" y2="-34"/></g>`).join('');
    return s + kitSVG();
  },
  init(api) { probes(api, ...home()); drawBands(api); },
  before(api, k) { calm(api);
    if (k === 0) { mode = 4; b4 = [5, 6, 1]; }
    api.chip(null); hl(api, ''); dotsOff(api); api.q('#lens').style.opacity = 0; api.q('#spike').style.opacity = 0;
    api.q('#k1top').classList.remove('on'); probes(api, ...home()); dmm(api, '----'); showDiode(api);
    drawBands(api); SMD.forEach(c => setCode(api, c.r, c.c)); setSlot(api, k === 1 ? code : '152', k === 1 ? kind : 'R'); setCode(api, 'R50', enc(RS[ri]));
    logReset(api, 'กด PLAY ให้มัลติมิเตอร์เริ่มวัด');
  },
  step(api, k) { CARDS[k](api); },
  cue(api, step, i) { kitCue(api, step, i, CUE, AMB); },
  async play(api, k) { startAmb(api, k, AMB);
    const ctr = (x, y, z = Z) => I.P(x, y, z);
    if (k === 0) {
      hl(api, 'R1'); api.pan(ctr(4.5, 2.4)[0]);
      const xs = mode === 4 ? BAND4 : BAND5, lens = api.q('#lens'), arr = mode === 4 ? [...b4, -1] : b5, r = readBands();
      lens.style.opacity = 1;
      const [gx, gy] = ctr(xs.at(-1) + .12, 2.8, Z + .9); api.at(lens, [gx, gy]);
      api.chip(gx + 30, gy - 40, 'หาแถบ tolerance ก่อน แล้วหันไว้ทางขวา', 'may'); await api.sleep(6000);
      for (let j = 0; j < arr.length - 1; j++) {
        const p = ctr(xs[j] + .12, 2.8, Z + .9); await api.along(lens, [PRv(lens), p], 380);
        const lab = mode === 4 ? (j < 2 ? `เลข ${arr[j]}` : `เติมศูนย์ ${arr[j]} ตัว`) : (j < 3 ? `เลข ${arr[j]}` : `เติมศูนย์ ${arr[j]} ตัว`);
        api.chip(p[0] + 30, p[1] - 40, `${CC[arr[j]][0]} → ${lab}`); await api.sleep(2600);
      }
      lens.style.opacity = 0;
      api.chip(gx + 30, gy - 40, `= ${si(r.v, 'Ω')} ${r.tol}`);
      await moveProbes(api, ctr(2.15, 2.4), ctr(6.85, 2.4));
      const meas = r.v * 1.004; dmm(api, si(meas, 'Ω', 4).replace(' ', ''));
      api.log([`R1`, mode === 4 ? 'แถบสี 4 + ทอง' : 'แถบสี 5', si(r.v, 'Ω'), si(meas, 'Ω', 4)]);
      await api.sleep(5000);
    }
    if (k === 1) {
      const lens = api.q('#lens'); lens.style.opacity = 1;
      const seq = [['R27', 1.4, '102', 'R'], ['R8', 6.8, '4R7', 'R'], ['R5', 9.5, '000', 'R'], ['R23', 4.1, code, kind]];
      for (const [ref, x, c, kd] of seq) {
        hl(api, ref); const p = ctr(x + .8, SY + .4, Z + .35); await api.along(lens, [PRv(lens), p], 500);
        const d = decode(c, kd); api.chip(p[0] + 34, p[1] - 44, `${c} บน ${kd} → ${d.ok ? si(d.v, KIND[kd].u) : '?'}`);
        if (kd === 'R' && d.ok) { await moveProbes(api, ctr(x + .15, SY + .4), ctr(x + 1.45, SY + .4), 500); const m = d.v ? d.v * 1.003 : .02; dmm(api, ohm(m).replace(' ', '')); api.log([ref, E(c), si(d.v, 'Ω'), ohm(m)]); }
        else api.log([ref, E(c), d.ok ? si(d.v, KIND[kd].u) : '—', '—']);
        await api.sleep(4500);
      }
      hl(api, 'C20'); { const p = ctr(7.8, 8.6, Z + 1.5); await api.along(lens, [PRv(lens), p], 500); api.chip(p[0] + 34, p[1] - 44, '473 บนตัวเก็บประจุ = 47 nF'); api.log(['C20', '473', '47 nF', '—']); await api.sleep(3500); }
      hl(api, 'MLCC'); { const p = ctr(3.7, 8.4, Z + .5); await api.along(lens, [PRv(lens), p], 500); api.chip(p[0] + 34, p[1] - 44, 'MLCC ไม่พิมพ์ค่าไว้ ต้องดูจาก BOM', 'may'); api.log(['C8–C10', 'ไม่มี', 'ดู BOM', '—']); await api.sleep(4000); }
      lens.style.opacity = 0;
    }
    if (k === 2) {
      hl(api, 'C1'); const [cx, cy] = ctr(13.2, 3, Z + 2.4); api.pan(cx);
      await moveProbes(api, ctr(13.0, 3.95), ctr(13.5, 2.05));
      dmm(api, '12.00V'); api.chip(cx + 40, cy - 30, 'ถอดไฟแล้ว แต่ C1 ยังค้าง 12 V', 'bad'); await api.sleep(9000);
      const tau = tauOf(), T = 5 * tau, pts = S2(LOOP_C.concat([LOOP_C[0]]));
      let last = -1;
      await flow(api, pts, 8, 22000, k2 => {
        const t = k2 * T, v = 12 * Math.exp(-t / tau);
        if (Math.floor(k2 * 50) !== last) { last = Math.floor(k2 * 50); dmm(api, v.toFixed(2) + 'V'); api.chip(cx + 40, cy - 30, `t = ${t.toFixed(t < 10 ? 1 : 0)} s เหลือ ${(v / 12 * 100).toFixed(0)}%`, v > 1 ? 'bad' : 'may'); }
        return Math.max(.05, v / 12) * 1.4;
      });
      dotsOff(api);
      api.log(['C1', `${si(RS[ri], 'Ω')} × ${CS[ci]} µF`, `τ = ${+tau.toPrecision(3)} s`, `5τ → ${(12 * Math.exp(-5)).toFixed(2)} V`]);
      api.chip(cx + 40, cy - 30, `ผ่านไป 5τ = ${+T.toPrecision(3)} s จึงเหลือไม่ถึง 1%`); await api.sleep(1500);
    }
    if (k === 3) {
      hl(api, 'K1'); const [qx, qy] = ctr(14.85, 10.55, Z + .3); api.pan(qx);
      api.chip(qx + 20, qy - 70, 'Q1 เปิด กระแสจึงไหลผ่านขดของ K1'); api.q('#k1top').classList.add('on');
      const main = S2([...COIL, ...SWP.slice(1), ...GNDP]);
      for (let r = 0; r < 6; r++) await flow(api, main, 9, 2000, () => 1.2);
      api.chip(qx + 20, qy - 70, 'Q1 ตัดกระแสฉับพลัน'); api.q('#k1top').classList.remove('on');
      if (diode) {
        await flow(api, S2(DLOOP), 7, 6000, k2 => 1.6 * (1 - k2) + .05, 'd');
        api.chip(qx + 20, qy - 70, 'กระแสวนผ่าน D5 แล้วค่อย ๆ หมด Q1 จึงปลอดภัย'); api.log(['K1', 'มี D5', 'ไม่พุ่ง', '—']);
      } else {
        dotsOff(api); const sp = api.q('#spike'), v = spike();
        await api.tween(900, e => { sp.style.opacity = 1 - e * .6; sp.querySelectorAll('circle').forEach((c, i) => c.setAttribute('r', (12 + i * 14) * (1 + e))); });
        api.chip(qx + 20, qy - 70, `แรงดันพุ่ง ≈ ${Math.round(v).toLocaleString('en-US')} V คร่อม Q1 ที่ทนได้ 30 V`, 'bad'); api.log(['K1', 'ไม่มี D5', `≈ ${Math.round(v).toLocaleString('en-US')} V`, '—']);
      }
      dotsOff(api); await api.sleep(6000); api.q('#spike').style.opacity = 0;
      hl(api, 'F1'); const [fx2, fy2] = ctr(18.4, 7.25, Z + .5);
      api.chip(fx2 + 20, fy2 - 60, 'ปิดไฟก่อน แล้ววัดฟิวส์ด้วยโหมด Ω');
      await moveProbes(api, ctr(17.4, 7.25, Z + .5), ctr(19.45, 7.25, Z + .5)); dmm(api, '0.0Ω');
      api.chip(fx2 + 20, fy2 - 60, 'ได้ 0.0 Ω แปลว่าฟิวส์ดี ถ้าขึ้น OL แปลว่าขาด'); api.log(['F1', 'ฟิวส์', 'ดี', '0.0 Ω']);
      await api.sleep(5000);
      hl(api, 'L1'); await moveProbes(api, ctr(17.3, 2.1), ctr(19.2, 2.2)); dmm(api, '0.2Ω');
      { const [lx, ly] = ctr(18.25, 2.15, Z + 1); api.chip(lx + 20, ly - 50, 'L1 วัดได้ค่าต่ำ แปลว่าลวดไม่ขาด (DCR ดูใน datasheet)'); api.log(['L1', 'ตัวเหนี่ยวนำ', 'ลวดไม่ขาด', '0.2 Ω']); }
      await api.sleep(1400);
    }
    api.chip(null); hl(api, '');
  },
  lab: {
    name: 'ICT ฟ้อง R27', run: 'ปล่อยบอร์ด',
    photos: [{"f": "mlcc_on_pcb.jpg", "t": "ตัวต้านทาน R23 บนบอร์ดจริงพิมพ์ว่า 152 แบบเดียวกับ R23 ในบทนี้"}],
    say: ['ในโหมดนี้ บอร์ดจะเข้าเครื่อง ICT แล้วเข็มจะวัดตัวต้านทานสี่ตัวเพื่อเทียบกับ BOM', 'ค่าตั้งต้นมาจากกรณีในหนังสือ คือ R27 ใน BOM เป็น 10 กิโลโอห์ม แต่ตัวที่ใส่ลงไปพิมพ์ว่า 102', 'กดปล่อยบอร์ด แล้วดูว่าชิ้นไหนตก และมิเตอร์วัดได้เท่าไร', 'ลองปล่อยสามแผ่น ถ้าตกที่จุดเดิมทุกแผ่น ให้สงสัยว่าใส่ม้วนชิ้นส่วนผิด', 'จากนั้นลองแก้รหัสของ R27 เป็น 103 แล้วปล่อยใหม่ ดูว่าผ่านหรือไม่'],
    enter(api) { calm(api);
      api.chip(null); hl(api, ''); dotsOff(api); api.q('#lens').style.opacity = 0; api.q('#spike').style.opacity = 0;
      probes(api, ...home()); dmm(api, '----'); setSlot(api, '152', 'R'); BOM.forEach(b => setCode(api, b.r, b.code));
      api.cardB('ICT log', 'SN และค่าเป็นตัวอย่าง', api.logTable(['แผ่น', 'ชิ้น', 'BOM', 'วัดได้', 'ผล'], 'กดปล่อยบอร์ด'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) { startAmb(api, 'lab', AMB);
      api.cardB('ICT log', 'SN และค่าเป็นตัวอย่าง', api.logTable(['แผ่น', 'ชิ้น', 'BOM', 'วัดได้', 'ผล'], ''));
      api.side(labSide(api)); const res = [], ctr = (x, y, z = Z) => I.P(x, y, z);
      for (let n = 1; n <= boards; n++) {
        const sn = 'TB-0' + (140 + n);
        for (const b of BOM) {
          hl(api, b.r); await moveProbes(api, ctr(b.x + .15, SY + .4), ctr(b.x + 1.45, SY + .4), 420);
          const d = decode(b.code, 'R'), m = d.ok ? (d.v ? d.v * (1 + (Math.random() - .5) * .01) : .02) : NaN;
          const ok = d.ok && (b.v ? Math.abs(m - b.v) / b.v <= .05 : m < .5);
          dmm(api, d.ok ? ohm(m).replace(' ', '') : 'OL');
          api.log([sn, b.r, b.bom, d.ok ? ohm(m) : 'อ่านไม่ได้', api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')], ok ? '' : 'bad');
          res.push({r: b.r, ok, n});
          if (!ok) { const p = ctr(b.x + .8, SY + .4, Z + .35); api.chip(p[0] + 30, p[1] - 70, `${b.r} BOM ${b.bom} วัดได้ ${d.ok ? ohm(m) : 'OL'}`, 'bad'); }
          await api.sleep(ok ? 250 : 900);
        }
      }
      hl(api, ''); probes(api, ...home());
      api.side(labSide(api, res));
    }
  }
});
function PRv(el) { const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(el.getAttribute('transform') || ''); return m ? [+m[1], +m[2]] : [0, 0]; }
}
