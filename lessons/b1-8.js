/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 8 วัด 2 สาย 4 สาย และเครื่องวัดแม่นแค่ไหน
   Facts: TestBench/handbook/summary/p08_accuracy.py (+ standard bench practice: bench meters have separate
   INPUT and SENSE terminal pairs for 4-wire ohms; a reading band is reading ± spec error)
   Real computation: 2-wire reading = R + both lead/needle/contact paths, 4-wire = R; REL leaves the contact
   change; spec ±(% reading + % range) and ±(% reading + counts) into a min–max band; counts and auto-range
   display; loading by 10 MΩ and burden voltage; TUR = tolerance span ÷ (2 × U) and pass / fail / cannot decide
   with or without a guard band. */
{
const E = TDX.api.esc;
/* ---------- maths ---------- */
const fO = r => r >= 1e3 ? +(r / 1e3).toPrecision(4) + ' kΩ' : r >= 1 ? +r.toPrecision(4) + ' Ω' : +(r * 1e3).toFixed(1) + ' mΩ';
const fmV = v => Math.abs(v) >= 1 ? v.toFixed(3) + ' V' : (v * 1e3).toFixed(2) + ' mV';
const par = (a, b) => a * b / (a + b);
function countsShow(v, counts) { // auto range: smallest range that can show v
  const rs = [0.6, 6, 60, 600].map(r => r * counts / 6000);
  const rg = rs.find(r => Math.abs(v) < r * (counts - 1) / counts) || rs.at(-1), res = rg / counts;
  const dec = Math.max(0, -Math.round(Math.log10(res)));
  return {txt: (Math.round(v / res) * res).toFixed(dec), rg, res};
}
const M = {dut: 0.010, lead: 0.080, mode: '2W', rel: 0, contact: 0.004, jaws: 2, worn: false};
const DUTS = [[0.010, 'R12 10 mΩ'], [1, '1 Ω'], [10e3, '10 kΩ']];
const pathR = () => M.lead + M.contact + (M.worn ? 0.025 : 0);          // ต่อหนึ่งฝั่ง: สาย + เข็ม + จุดแตะ
function reading() {
  const four = M.mode === '4W' && M.jaws === 2;
  return four ? M.dut : M.dut + 2 * pathR() - M.rel;
}

/* ---------- scene ---------- */
let I, F;
const K = 56, FY = 3, FZ = 3.2, P_ = {};
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 22) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
const hl = (api, id) => api.qa('.x8-hl').forEach(e => e.classList.toggle('on', !!id && e.id === id));
function meter(api, txtv, unit, mode, flick) {
  if (!flick) SC.base = [txtv, unit, mode];
  api.q('#x8-rd').textContent = txtv; api.q('#x8-un').textContent = unit; api.q('#x8-md').textContent = mode;
  const cur = mode === 'DCV' ? 'dcv' : mode === 'Ω 4W' ? 'o4' : 'o2';
  ['dcv', 'o2', 'o4', 'rel'].forEach(k => api.q('#x8-b' + k).classList.toggle('on', k === cur || (k === 'rel' && M.rel > 0 && mode !== 'DCV')));
}
function scene(api) {
  const four = M.mode === '4W';
  api.q('#x8-sh').style.opacity = four ? 1 : 0; api.q('#x8-sl').style.opacity = four ? (M.jaws === 2 ? 1 : .25) : 0;
  api.qa('.x8-rl').forEach(e => e.style.opacity = four ? 0 : 1);
  api.q('#x8-dut').textContent = DUTS.find(d => d[0] === M.dut)?.[1] || fO(M.dut);
  api.q('#x8-flux').style.opacity = M.worn ? 1 : 0;
  api.qa('.x8-jw').forEach(e => { e.style.opacity = four ? 1 : 0; api.at(e, [0, four && M.jaws === 1 ? -16 : 0]); });
  api.qa('.x8-rlt').forEach(e => e.textContent = fO(pathR()));
  const r = reading();
  meter(api, M.mode === 'DCV' ? '5.71400' : r < 1 ? (r * 1e3).toFixed(3) : r < 1e3 ? r.toFixed(5) : (r / 1e3).toFixed(4), M.mode === 'DCV' ? 'V' : r < 1 ? 'mΩ' : r < 1e3 ? 'Ω' : 'kΩ', M.mode === 'DCV' ? 'DCV' : four ? 'Ω 4W' : 'Ω 2W');
}
/* ---------- motion: play() keeps it running, cue() switches it per sentence ---------- */
const SC = {amb: 'still', v: 0, base: null, busy: false, poke: false};
let CT = 0, MS = 0, GT = 0;
const talking = () => !!document.querySelector('#teach li.now');   // the teacher is still on a sentence
const FP = () => [...P_.fh, ...P_.dut, ...P_.fl.slice().reverse()];  // force path: red jack → R12 → black jack
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
function dots(api, pts, ms) { // six current dots ride the path, evenly spaced, one lap
  const ds = api.qa('.x8-dot'); ds.forEach(d => d.style.opacity = 1);
  return api.tween(ms, (e, k) => ds.forEach((d, j) => api.at(d, ptAt(pts, (k + j / ds.length) % 1))));
}
const hideDots = api => api.qa('.x8-dot').forEach(d => d.style.opacity = 0);
async function flow(api, ms) { const t0 = performance.now(); while (performance.now() - t0 < ms) await dots(api, FP(), 1500); hideDots(api); }
const fmtR = r => r < 1 ? [(r * 1e3).toFixed(3), 'mΩ'] : r < 1e3 ? [r.toFixed(5), 'Ω'] : [(r / 1e3).toFixed(4), 'kΩ'];
const fmtV = d => v => [v.toFixed(d), 'V'];
const modeNow = () => M.mode === 'DCV' ? 'DCV' : M.mode === '4W' ? 'Ω 4W' : 'Ω 2W';
// the reading runs to its new value and wobbles before it settles, like a real meter
function settle(api, to, ms = 1100, f = fmtR, mode = modeNow(), from = SC.v) {
  const id = ++MS; SC.v = to; SC.busy = true;
  return api.tween(ms, (e, k) => {
    if (id !== MS) return;
    let v = k < 1 ? from + (to - from) * e + (1 - k) * Math.sin(k * 22) * Math.abs(to - from) * .06 : to;
    if (from >= 0 && to >= 0) v = Math.max(0, v);
    const [t, u] = f(v); meter(api, t, u, mode); if (k >= 1) SC.busy = false;
  });
}
function flick(api) { // the last digit of a real meter never sits still
  if (SC.busy || !SC.base) return;
  const [t, u, m] = SC.base, dec = (t.split('.')[1] || '').length, n = parseFloat(t);
  if (isNaN(n) || Math.random() < .4) { meter(api, t, u, m, 1); return; }
  meter(api, (n + (Math.random() < .5 ? -1 : 1) * 10 ** -dec).toFixed(dec), u, m, 1);
}
// yellow ring that glides to whatever the teacher names
let RP = null;
function ring(api, p, ms = 600) {
  const g = api.q('#x8-ring');
  if (!p) { g.style.opacity = 0; RP = null; return Promise.resolve(); }
  g.style.opacity = 1; const p0 = RP || p; RP = p;
  return api.along(g, [p0, p], ms);
}
/* the "where is the true value" gauge (top right) */
const GX0 = 600, GX1 = 990, GY = 92;
const G = {c: 11.97, hs: .0015, U: 0, r: 11.97, on: 0, win: null, gb: null, dec: 4, ghost: 0, lo: null, hi: null};
function gDraw(api) {
  api.q('#x8-g').style.opacity = G.on.toFixed(2);
  const X = v => GX0 + (v - (G.c - G.hs)) / (2 * G.hs) * (GX1 - GX0), cl = x => Math.max(GX0, Math.min(GX1, x));
  const rect = (id, ab) => { const el = api.q(id); if (!ab) { el.setAttribute('width', 0); return; } const x0 = cl(X(ab[0])), x1 = cl(X(ab[1])); el.setAttribute('x', x0.toFixed(1)); el.setAttribute('width', Math.max(0, x1 - x0).toFixed(1)); };
  rect('#x8-gw', G.win); rect('#x8-gg', G.gb && G.gb[1] > G.gb[0] ? G.gb : null); rect('#x8-gb', [G.r - G.U, G.r + G.U]);
  const mx = cl(X(G.r)); api.q('#x8-gm').setAttribute('transform', `translate(${mx.toFixed(1)},0)`);
  api.q('#x8-gml').textContent = G.r.toFixed(G.dec);
  api.q('#x8-gt').setAttribute('cx', cl(X(G.r + G.U * G.ghost)).toFixed(1));
  api.q('#x8-gl').textContent = (G.c - G.hs).toFixed(G.dec); api.q('#x8-gr').textContent = (G.c + G.hs).toFixed(G.dec);
  const lab = (id, v) => { const el = api.q(id); if (v == null) { el.textContent = ''; return; } el.textContent = v.toFixed(G.dec); el.setAttribute('x', cl(X(v)).toFixed(1)); };
  lab('#x8-gwl', G.win ? G.win[0] : G.lo); lab('#x8-gwr', G.win ? G.win[1] : G.hi);
  const st = G.win && G.U > 0 ? decide(G.r, G.U, 11.94, 12.06, false) : 'no';
  api.q('#x8-gb').setAttribute('class', 'x8-gbd ' + DEC[st][1]);
}
function gTo(api, patch, ms = 900) {
  const id = ++GT, a = {...G}, b = {...G, ...patch};
  if (patch.dec != null) G.dec = patch.dec;
  ['lo', 'hi'].forEach(k => { if (k in patch) G[k] = patch[k]; });
  return api.tween(ms, e => {
    if (id !== GT) return;
    for (const k of ['c', 'hs', 'U', 'r', 'on']) G[k] = a[k] + (b[k] - a[k]) * e;
    for (const k of ['win', 'gb']) G[k] = b[k] && a[k] ? a[k].map((v, j) => v + (b[k][j] - v) * e) : b[k];
    gDraw(api);
  });
}
const quiet = p => p && p.catch(() => {});

/* ---------- card B ---------- */
function readout(api, extra = '') {
  const r = reading(), four = M.mode === '4W' && M.jaws === 2, err = r - M.dut;
  api.cardB('มิเตอร์อ่านได้', four ? 'วัด 4 สาย' : 'วัด 2 สาย', `<div class="x8-ro">
    <div>ค่าจริงของชิ้น</div><div>${fO(M.dut)}</div>
    <div>สายและจุดแตะต่อฝั่ง</div><div>${fO(pathR())} <small>สาย ${fO(M.lead)} จุดแตะ ${fO(M.contact)}${M.worn ? ' เข็มสึกและ flux 25 mΩ' : ''}</small></div>
    <div>มิเตอร์อ่าน</div><div><b>${fO(r)}</b> ${four ? '' : `<small>= ${fO(M.dut)} + 2 × ${fO(pathR())}${M.rel ? ' − REL ' + fO(M.rel) : ''}</small>`}</div>
    <div>คลาดจากค่าจริง</div><div>${Math.abs(err) < 1e-9 ? api.res('ตรง', 'ok') : `${fO(Math.abs(err))} = ${(() => { const pc = Math.abs(err) / M.dut * 100; return pc >= 100 ? Math.round(pc).toLocaleString('en') : pc.toPrecision(3); })()}% ` + api.res(Math.abs(err) / M.dut > .01 ? 'กลบค่าจริง' : 'ไม่มีผล', Math.abs(err) / M.dut > .01 ? 'bad' : 'ok')}</div></div>${extra}`);
}

/* ---------- cards ---------- */
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
const sl = (id, lab, min, max, step, val, show) => `<label class="x8-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
function redraw(api, card) { scene(api); readout(api); card(api); }
function card0(api) {
  api.cardA('2 สาย หรือ 4 สาย', 'ค่าตัวอย่าง', `<div class="defs">${btns(DUTS.map(d => [d[0], d[1]]), M.dut, 'dut')}</div>
    <div class="defs" style="padding-top:0">${btns([['2W', 'วัด 2 สาย'], ['4W', 'วัด 4 สาย']], M.mode, 'm')}<button data-rel="1">กด REL ตอนแตะสายชนกัน</button><button data-poke="1">จิ้มใหม่</button></div>
    ${sl('x8-ld', 'สายต่อฝั่ง', 0, .15, .005, M.lead, fO(M.lead))}
    <p class="defnote">${M.mode === '2W' ? `ชิ้น ${fO(M.dut)} แต่สายและจุดแตะรวมสองฝั่ง ${fO(2 * pathR())} ${M.dut < 1 ? '<b>ค่าสายจึงกลบค่าจริงเกือบหมด</b>' : 'ซึ่งน้อยมากเมื่อเทียบกับค่าชิ้น 2 สายจึงใช้ได้'}${M.rel ? `<br>REL ลบค่าสายตอนแตะชนกันไปแล้ว ${fO(M.rel)} แต่จุดแตะเปลี่ยนทุกครั้งที่จิ้ม จึงยังเหลือคลาด ${fO(Math.abs(reading() - M.dut))}` : ''}` : 'วัด 4 สาย คู่ force จ่ายกระแส ส่วนคู่ sense แตะขาชิ้นแล้ววัดแรงดัน <b>ค่าสายจึงไม่เข้ามาในผล</b>'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x8-ld') return; M.lead = +e.target.value; redraw(api, card0); document.getElementById('x8-ld')?.focus(); };
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.dut) M.dut = +d.dut; if (d.m) { M.mode = d.m; M.rel = 0; }
    if (d.rel && M.mode === '2W') M.rel = 2 * (M.lead + .004);              // แตะสายชนกัน: สายสองเส้น + จุดแตะตอนชน
    if (d.poke) M.contact = .002 + Math.random() * .03;
    redraw(api, card0);
  };
}
function card1(api) {
  const r = reading(), lo = .0095, hi = .0105, ok = r >= lo && r <= hi;
  api.cardA('วัด shunt 10 mΩ แบบ ICT', 'เกณฑ์ 9.5–10.5 mΩ ตัวอย่าง', `<div class="x8-g"><span>วิธีวัด</span><div class="defs">${btns([['2W', '2 สาย'], ['4W', '4 สาย']], M.mode, 'm')}</div>
    <span>Kelvin clip</span><div class="defs">${btns([[2, 'แตะทั้งสองปาก'], [1, 'แตะปากเดียว']], M.jaws, 'j')}</div>
    <span>เข็ม</span><div class="defs">${btns([[0, 'เข็มใหม่ สะอาด'], [1, 'เข็มสึก มีคราบ flux']], +M.worn, 'w')}</div></div>
    <p class="defnote">มิเตอร์อ่าน <b>${fO(r)}</b> ${api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')} ${M.mode === '4W' && M.jaws === 1 ? '<br>Kelvin clip แตะปากเดียว คู่ sense ไม่ได้แตะขาชิ้น <b>ผลจึงกลายเป็นวัด 2 สาย</b>' : M.mode === '2W' && M.worn ? '<br>เข็มสึกและคราบ flux เพิ่มค่าที่จุดแตะ <b>ค่า 2 สายจึงสูงขึ้นอีก</b>' : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.m) M.mode = d.m; if (d.j) M.jaws = +d.j; if (d.w) M.worn = d.w === '1';
    redraw(api, card1);
  };
}
/* step 3: spec → band, counts, loading/burden */
const SP = {kind: 'bench', rdg: 11.97, prd: .0035, prg: .0005, rng: 10, hpr: .1, hc: 4, cnt: 6000, tab: 'spec'};
function specErr() {
  if (SP.kind === 'bench') return {e: SP.rdg * SP.prd / 100 + SP.rng * SP.prg / 100, how: `${SP.rdg} × ${SP.prd}% + ${SP.rng} × ${SP.prg}%`};
  const c = countsShow(SP.rdg, SP.cnt);
  return {e: SP.rdg * SP.hpr / 100 + SP.hc * c.res, how: `${SP.rdg} × ${SP.hpr}% + ${SP.hc} counts × ${c.res.toPrecision(1)} V`, c};
}
const num = (id, lab, v, step) => `<label>${lab}<input id="${id}" type="number" step="${step}" value="${v}" inputmode="decimal"></label>`;
function card2(api) {
  let body;
  if (SP.tab === 'spec') {
    const {e, how, c} = specErr();
    body = `<div class="defs" style="padding-top:8px">${btns([['bench', 'ตั้งโต๊ะ ±(% ค่าอ่าน + % ช่วง)'], ['hand', 'มือถือ ±(% ค่าอ่าน + counts)']], SP.kind, 'k')}</div>
      <div class="x8-in">${num('x8-rdg', 'ค่าที่อ่านได้ (V)', SP.rdg, .01)}${SP.kind === 'bench' ? num('x8-prd', '% ค่าอ่าน', SP.prd, .0005) + num('x8-prg', '% ช่วง', SP.prg, .0001) + num('x8-rng', 'ช่วง (V)', SP.rng, 1) : num('x8-hpr', '% ค่าอ่าน', SP.hpr, .05) + num('x8-hc', 'counts', SP.hc, 1) + num('x8-cnt', 'จอนับได้ (counts)', SP.cnt, 1000)}</div>
      ${SP.kind === 'hand' ? `<p class="defnote">จอ ${SP.cnt} counts วัด ${SP.rdg} V ต้องขึ้นช่วง ${c.rg} V จึงแสดง <b>${c.txt}</b> และ 1 count = ${c.res.toPrecision(1)} V</p>` : ''}
      <div class="x8-band"><div>คลาดได้ ${how} = <b>±${fmV(e)}</b></div><div>ค่าจริงอยู่ระหว่าง <b>${fmV(SP.rdg - e)}</b> ถึง <b>${fmV(SP.rdg + e)}</b></div></div>
      <p class="defnote">${SP.kind === 'bench' ? 'ใช้ตาราง 1 ปี ได้เมื่ออุ่นเครื่องครบ และห้องอยู่ใน TCAL ±5 °C ถ้าเกินนั้นต้องบวก tempco เพิ่ม' : 'ค่า % และ counts ของมิเตอร์มือถือในการ์ดนี้เป็นตัวอย่าง ค่าจริงดูจากคู่มือของรุ่นนั้น'}</p>`;
  } else {
    const v = 12 * par(1e6, 10e6) / (1e6 + par(1e6, 10e6)), vg = 12 * par(1e6, 10e9) / (1e6 + par(1e6, 10e9));
    body = `<div class="x8-band" style="margin-top:12px"><div><b>loading โหมด V</b> ตัวแบ่ง 1 MΩ กับ 1 MΩ จาก 12 V ควรได้ 6.000 V</div><div>มิเตอร์ 10 MΩ ขนานตัวล่าง เหลือ ${(par(1e6, 10e6) / 1e3).toFixed(0)} kΩ อ่านได้ <b>${v.toFixed(3)} V</b> ต่ำไป ${((6 - v) / 6 * 100).toFixed(1)}%</div><div>ถ้าตั้งเครื่องตั้งโต๊ะให้เกิน 10 GΩ จะอ่านได้ ${vg.toFixed(3)} V</div></div>
      <div class="x8-band"><div><b>burden โหมด A</b> มิเตอร์ตกคร่อม 1.8 mV ต่อ mA (Fluke 87V ช่วง mA)</div><div>บอร์ดกิน 50 mA ตกคร่อมมิเตอร์ 1.8 × 50 = <b>90 mV</b> บอร์ดเหลือ <b>${(3.3 - .09).toFixed(2)} V</b> จาก 3.30 V</div></div>`;
  }
  api.cardA('สเปกความแม่นและผลของมิเตอร์', 'ตัวเลขตามหน้า 8', `<div class="tabs">${btns([['spec', 'อ่านตารางสเปก'], ['load', 'มิเตอร์ไปเปลี่ยนวงจร']], SP.tab, 't')}</div>${body}`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) SP.kind = b.dataset.k; if (b.dataset.t) SP.tab = b.dataset.t; card2(api); };
  api.A.onchange = e => {
    const m = {'x8-rdg': 'rdg', 'x8-prd': 'prd', 'x8-prg': 'prg', 'x8-rng': 'rng', 'x8-hpr': 'hpr', 'x8-hc': 'hc', 'x8-cnt': 'cnt'}[e.target.id];
    if (!m || !isFinite(+e.target.value) || e.target.value === '') return; SP[m] = Math.abs(+e.target.value) || SP[m]; card2(api);
    if (m === 'rdg') { meter(api, SP.rdg.toFixed(5), 'V', 'DCV'); }
  };
  api.A.oninput = null;
}
/* step 4: decide inside the uncertainty */
const MET = [['มิเตอร์รุ่นเล็ก (ตัวอย่าง)', .08], ['Fluke 87V ช่วง 60 V', .016], ['ตั้งโต๊ะ 6½ หลัก', .0005]];
const D = {r: 11.97, m: 0, gb: false};
function decide(r, U, lo, hi, gb) {
  if (gb) return r >= lo + U && r <= hi - U ? 'pass' : r < lo - U || r > hi + U ? 'fail' : 'no';
  return r - U >= lo && r + U <= hi ? 'pass' : r + U < lo || r - U > hi ? 'fail' : 'no';
}
const DEC = {pass: ['ผ่าน', 'ok'], fail: ['ไม่ผ่าน', 'bad'], no: ['ตัดสินไม่ได้', 'may']};
function card3(api) {
  const lo = 11.94, hi = 12.06, U = MET[D.m][1], tur = (hi - lo) / (2 * U), d = decide(D.r, U, lo, hi, D.gb);
  const X = v => ((v - 11.82) / .36 * 100).toFixed(2) + '%';
  api.cardA('ผ่านหรือไม่ผ่าน เมื่อเครื่องวัดมีความคลาด', 'เกณฑ์ 12 V ±0.5% = 11.94–12.06 V', `<div class="defs">${MET.map((m, i) => `<button data-mi="${i}" aria-pressed="${i === D.m}">${m[0]} ±${m[1]} V</button>`).join('')}</div>
    ${sl('x8-r', 'อ่านได้', 11.86, 12.14, .005, D.r, D.r.toFixed(3) + ' V')}
    <div class="x8-bar"><i class="win" style="left:${X(lo)};width:calc(${X(hi)} - ${X(lo)})"></i>${D.gb ? `<i class="gb" style="left:${X(lo + U)};width:calc(${X(hi - U)} - ${X(lo + U)})"></i>` : ''}<i class="unc ${DEC[d][1]}" style="left:${X(Math.max(11.82, D.r - U))};width:calc(${X(Math.min(12.18, D.r + U))} - ${X(Math.max(11.82, D.r - U))})"></i><b style="left:${X(D.r)}"></b><span style="left:${X(lo)}">11.94</span><span style="left:${X(hi)}">12.06</span></div>
    <div class="defs" style="padding-top:0">${btns([[0, 'ไม่ใช้ guard band'], [1, 'ใช้ guard band']], +D.gb, 'gb')}</div>
    <div class="x8-band"><div>TUR = 0.12 ÷ (2 × ${U}) = <b>${tur < 10 ? tur.toFixed(2) : tur.toFixed(0)}</b> ${tur >= 4 ? api.res('ถึง 4:1', 'ok') : api.res('ต่ำกว่า 4:1', 'may')}</div><div>ค่าจริงอยู่ระหว่าง ${(D.r - U).toFixed(4)} ถึง ${(D.r + U).toFixed(4)} V</div><div>ตัดสิน ${api.res(DEC[d][0], DEC[d][1])}${d === 'no' ? ' ช่วงความคลาดคร่อมขอบเกณฑ์ จึงต้องวัดด้วยเครื่องที่แม่นกว่า' : d === 'pass' && tur < 4 ? ' แต่ TUR ต่ำกว่า 4 เกณฑ์ภายในควรถามทีมคุณภาพ' : ''}</div></div>`);
  api.A.oninput = e => { if (e.target.id !== 'x8-r') return; D.r = +e.target.value; meter(api, D.r.toFixed(MET[D.m][1] < .01 ? 4 : 2), 'V', 'DCV'); card3(api); document.getElementById('x8-r')?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mi) D.m = +b.dataset.mi; if (b.dataset.gb) D.gb = b.dataset.gb === '1'; meter(api, D.r.toFixed(MET[D.m][1] < .01 ? 4 : 2), 'V', 'DCV'); card3(api); };
  api.A.onchange = null;
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab: check shunt R12 like at the bench ---------- */
const LAB = {true: .0101, reads: [], ans: null, meter: 0, U: .0001};
const METERS = [['DMM-07 ตั้งโต๊ะ Due 03/2027', true], ['DMM-03 ตั้งโต๊ะ Due 06/2026', false]];
function labNew() { LAB.true = [.0093, .0097, .0099, .0101, .01045, .0106][Math.floor(Math.random() * 6)]; LAB.reads = []; LAB.ans = null; }
function labRight() {
  const mean = LAB.reads.reduce((a, b) => a + b, 0) / LAB.reads.length;
  return decide(mean, LAB.U, .0095, .0105, false);
}
function labCard(api) {
  const n = LAB.reads.length, mean = n ? LAB.reads.reduce((a, b) => a + b, 0) / n : null, sd = n > 1 ? Math.sqrt(LAB.reads.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : null;
  api.cardA('ใบงาน: วัด R12 shunt 10 mΩ', 'เกณฑ์ 9.5–10.5 mΩ ตัวอย่าง', `<div class="x8-g"><span>มิเตอร์</span><div class="defs">${METERS.map((m, i) => `<button data-mt="${i}" aria-pressed="${i === LAB.meter}">${m[0]}</button>`).join('')}</div>
    <span>วิธีวัด</span><div class="defs">${btns([['2W', '2 สาย'], ['4W', '4 สาย']], M.mode, 'm')}</div>
    <span>Kelvin clip</span><div class="defs">${btns([[2, 'แตะทั้งสองปาก'], [1, 'แตะปากเดียว']], M.jaws, 'j')}</div>
    <span>เข็ม</span><div class="defs">${btns([[0, 'เข็มใหม่'], [1, 'เข็มสึก มี flux']], +M.worn, 'w')}</div></div>
    <p class="defnote">กดปุ่ม <b>จิ้มวัด 1 ครั้ง</b> ด้านล่างอย่างน้อย 3 ครั้ง แล้วเลือกผลตัดสิน มิเตอร์ตัวนี้คลาดได้ ±0.1 mΩ ที่ช่วงนี้ (ตัวอย่าง)</p>
    <div class="x8-band"><div>อ่านได้ ${n ? LAB.reads.map(r => (r * 1e3).toFixed(2)).join(', ') + ' mΩ' : 'ยังไม่ได้วัด'}</div>${n ? `<div>ค่าเฉลี่ย <b>${(mean * 1e3).toFixed(3)} mΩ</b>${sd != null ? ` และกระจาย ±${(sd * 1e3).toFixed(3)} mΩ` : ''}</div>` : ''}</div>
    <div class="defs" style="padding-top:0">${btns([['pass', 'ตัดสินว่าผ่าน'], ['fail', 'ตัดสินว่าไม่ผ่าน'], ['no', 'ตัดสินไม่ได้ แจ้งพี่']], LAB.ans, 'ans')}<button data-clr="1">ล้างค่าที่วัด</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.mt) LAB.meter = +d.mt; if (d.m) M.mode = d.m; if (d.j) M.jaws = +d.j; if (d.w) M.worn = d.w === '1';
    if (d.mt || d.m || d.j || d.w || d.clr) { LAB.reads = []; LAB.ans = null; }
    if (d.ans) { LAB.ans = d.ans; api.side(labSide(api)); }
    scene(api); labCard(api);
  };
  api.A.oninput = api.A.onchange = null;
}
function labSide(api) {
  if (!LAB.ans) return `<div class="blk stepc"><h3><i>?</i>R12 ผ่านเกณฑ์ไหม</h3><p>ใบงานตัวอย่างให้วัด shunt R12 ค่า 10 mΩ เกณฑ์ 9.5 ถึง 10.5 mΩ ให้เลือกมิเตอร์ที่ยังอยู่ในรอบสอบเทียบ เลือกวิธีวัดที่เหมาะกับค่า mΩ แล้วจิ้มวัดหลายครั้งก่อนตัดสิน</p></div>
    <div class="blk"><div class="kv"><div>ค่าระดับ mΩ</div><div>ต้องวัด 4 สาย</div><div>ป้ายสอบเทียบ</div><div>เลย Due แล้วห้ามใช้วัดผลจริง</div><div>ผลชิดขอบ</div><div>ถ้าช่วงคลาดคร่อมขอบเกณฑ์ ให้แจ้งพี่</div></div></div>`;
  const why = [];
  if (!METERS[LAB.meter][1]) why.push('มิเตอร์ DMM-03 <b>เลย Due สอบเทียบแล้ว</b> สเปกของมันใช้ไม่ได้ ผลที่วัดจึงใช้ตัดสินไม่ได้');
  if (M.mode === '2W') why.push('ค่าระดับ mΩ วัด 2 สาย <b>ค่าสายกลบค่าจริง</b> ต้องวัด 4 สาย');
  else if (M.jaws === 1) why.push('Kelvin clip แตะปากเดียว <b>ผลกลายเป็นวัด 2 สาย</b>');
  if (M.worn && (M.mode === '2W' || M.jaws === 1)) why.push('เข็มสึกและคราบ flux เพิ่มค่าที่จุดแตะ');
  if (LAB.reads.length < 3) why.push('ควร <b>จิ้มวัดซ้ำหลายครั้ง</b> ก่อนตัดสิน เพราะจุดแตะเปลี่ยนทุกครั้ง');
  const right = why.length ? null : labRight(), ok = !why.length && LAB.ans === right;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตัดสินถูก' : why.length ? 'ยังตัดสินไม่ได้ เพราะวิธีวัดยังไม่ถูก' : 'ผลตัดสินยังไม่ตรง'}</h3>
    <p>ค่าจริงของ R12 แผ่นนี้คือ <b>${(LAB.true * 1e3).toFixed(2)} mΩ</b>${right ? ` ค่าเฉลี่ยบวกลบความคลาด ±0.1 mΩ จึงให้ผลว่า <b>${DEC[right][0]}</b>` : ''}</p></div>
    ${why.length ? `<div class="blk miss"><h4>ต้องแก้ก่อน</h4><ul>${why.map(w => `<li>${w}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p class="sample">กด <b>ล้างค่าที่วัด</b> เพื่อวัดใหม่ หรือออกจากแล็บแล้วเข้าใหม่เพื่อสุ่มบอร์ดแผ่นใหม่</p></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-8',
  title: 'วัด 2 สาย 4 สาย และเครื่องวัดแม่นแค่ไหน',
  sub: 'ตัวเลขบนจอมิเตอร์คลาดได้ทั้งจากวิธีต่อสายและจากตัวเครื่องเอง ถ้าค่าชิดเกณฑ์ เราต้องรู้ว่าวัดด้วยอะไร **แม่นแค่ไหน** ก่อนตัดสินว่าบอร์ดผ่านหรือไม่ผ่าน',
  cap: 'ค่าสาย จุดแตะ และเกณฑ์ในภาพเป็นตัวอย่าง แต่ละรุ่นวางขั้วไม่เหมือนกัน',
  alt: 'มิเตอร์ตั้งโต๊ะ ขั้ว INPUT และ SENSE ต่อสายไปตัวต้านทาน shunt บนบอร์ด',
  view: [1040, 560],
  css: `
#scene .x8-face *{vector-effect:non-scaling-stroke}
#scene .x8-body.ft{fill:#6a6f78;stroke:#2a2d33}#scene .x8-body.fl{fill:#3b3f46;stroke:#202328}#scene .x8-body.fr{fill:#2b2e34;stroke:#1a1c20}
#scene .x8-panel{fill:#2a2d33;stroke:#15171a;stroke-width:1}
#scene .x8-face text.x8-pl{fill:#e9ebee}
#scene .x8-btn.on + text.x8-pl{fill:#2a1d00}
#scene .x8-tin{fill:#c9ccd1;stroke:#8a8d92}
#scene text.x8-mk{font:700 11px var(--mono);fill:#3a2a12}#scene text.x8-silk{font:700 12px var(--mono);fill:#f4f4f0}
#scene .x8-via{fill:#d9b44a;stroke:#8a6a10}
#scene .x8-jf{stroke:#111;stroke-width:1.2}#scene .x8-jfr{fill:#d23a3a}#scene .x8-jfb{fill:#222}
#scene .x8-js{fill:#3b6fd8;stroke:#1b3c8a;stroke-width:1.2}#scene .x8-jw{transition:opacity .3s}
#scene .x8-ring{fill:none;stroke:var(--y);stroke-width:3.4}
#scene .x8-gbg{fill:var(--soft);stroke:var(--line2)}#scene .x8-gax{stroke:var(--ink2);stroke-width:1.5}
#scene .x8-gw{fill:var(--gsoft);stroke:var(--g);stroke-width:2}#scene .x8-gg{fill:none;stroke:var(--g);stroke-width:2;stroke-dasharray:5 4}
#scene .x8-gbd{opacity:.9}#scene .x8-gbd.may{fill:var(--y)}#scene .x8-gbd.ok{fill:var(--g)}#scene .x8-gbd.bad{fill:var(--r)}
#scene .x8-gmk{stroke:var(--ink);stroke-width:3}#scene .x8-gt{fill:#fff;stroke:var(--ink);stroke-width:1.6}
#scene text.x8-gtt{font:600 15px var(--sans);fill:var(--ink)}#scene text.x8-gv{font:700 16px var(--mono);fill:var(--ink)}
#scene text.x8-gs{font:500 14px var(--mono);fill:var(--ink2)}#scene text.x8-gwt{font:700 14px var(--mono);fill:var(--g)}
#scene .x8-lcd{fill:#d7f0e3;stroke:var(--fs);stroke-width:1.4}
#scene text.x8-rd{font:700 34px var(--mono);fill:#1b3a2c}
#scene text.x8-un{font:700 20px var(--mono);fill:#1b3a2c}
#scene text.x8-md{font:700 14px var(--mono);fill:#2f6a50}
#scene text.x8-pl{font:600 13px var(--mono);fill:var(--ink)}
#scene .x8-btn{fill:#4b5059;stroke:#15171a;stroke-width:1.2}#scene .x8-btn.on{fill:var(--y)}
#scene .x8-jr{fill:#d23a3a;stroke:#c9ccd1;stroke-width:2.2}#scene .x8-jb{fill:#111;stroke:#c9ccd1;stroke-width:2.2}
#scene .x8-pcb{fill:#1f6b3a;stroke:#0f4424;stroke-width:1.2}
#scene .x8-met{fill:#a8946c;stroke:#5e4c2c}#scene .x8-pad{fill:#c0703f;stroke:#7a3f1c}
#scene .x8-f{fill:none;stroke-width:4;stroke-linecap:round}#scene .x8-fh{stroke:#d23a3a}#scene .x8-fl{stroke:#222}
#scene .x8-s{fill:none;stroke-width:2.4;stroke-dasharray:7 4;stroke-linecap:round;transition:opacity .3s}#scene .x8-sh{stroke:#3b6fd8}#scene .x8-sl2{stroke:#3b6fd8}
#scene .x8-rl{transition:opacity .3s}
#scene .x8-rl rect{fill:var(--rsoft);stroke:var(--r)}#scene .x8-rl text{font:600 12px var(--mono);fill:var(--r)}
#scene #x8-sz{opacity:0;transition:opacity .3s}#scene #x8-sz text{font:600 12.5px var(--sans);fill:#3b6fd8}
#scene #x8-flux{fill:#c9a24a;opacity:0;transition:opacity .3s}
#scene .x8-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .x8-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x8-hl.on{opacity:1}
#scene .x8-stk{fill:#fff;stroke:var(--fs)}#scene text.x8-stt{font:600 11px var(--mono);fill:#1d6a3a}
#scene .nm{font:600 14px var(--sans);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .x8-halo{font-weight:600;paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x8-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x8-ro div{padding:7px 0;border-bottom:1px dashed var(--line2)}
.x8-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x8-ro small{color:var(--ink2);font-size:12.5px}
.x8-sl{display:grid;grid-template-columns:76px 1fr 80px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x8-sl input{accent-color:var(--blue);width:100%}.x8-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x8-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:6px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x8-g .defs{padding:6px 16px 6px 10px}
.x8-in{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px 10px}
.x8-in label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x8-in input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink);width:100%}
.x8-band{margin:0 16px 12px;padding:10px 12px;background:var(--soft);border:1px solid var(--line2);font-size:14px;display:grid;gap:4px}
.x8-bar{position:relative;height:56px;margin:8px 16px 10px;background:var(--line2)}
.x8-bar i{position:absolute;display:block}
.x8-bar .win{top:0;bottom:0;background:var(--gsoft);border-left:2px solid var(--g);border-right:2px solid var(--g)}
.x8-bar .gb{top:10px;bottom:10px;border:2px dashed var(--g)}
.x8-bar .unc{top:20px;height:12px;opacity:.85}.x8-bar .unc.ok{background:var(--g)}.x8-bar .unc.bad{background:var(--r)}.x8-bar .unc.may{background:var(--y)}
.x8-bar b{position:absolute;top:14px;width:3px;height:24px;background:var(--ink);margin-left:-1px}
.x8-bar span{position:absolute;bottom:-1px;transform:translateX(-50%);font:500 11.5px var(--mono);color:var(--ink2)}
`,
  steps: [
    {t: 'วัด 2 สาย ค่าสายเข้ามาปน',
      p: 'การวัด **2 สาย** จ่ายกระแสและวัดแรงดันผ่านสายคู่เดียวกัน ค่าที่ได้จึงเป็นค่าชิ้นส่วนบวกสาย เข็ม และจุดแตะ ถ้าชิ้นมีค่าหลักโอห์มขึ้นไปก็ไม่เป็นไร แต่ค่าระดับ `mΩ` สายจะ **กลบค่าจริงเกือบหมด** ปุ่ม `REL` ลบค่าสายได้ แต่ค่าจุดแตะเปลี่ยนทุกครั้งที่จิ้มจึงลบไม่ได้',
      say: ['มิเตอร์วัดความต้านทานโดยปล่อยกระแสเล็ก ๆ ผ่านชิ้นส่วน แล้ววัดแรงดันที่เกิดขึ้น จากนั้นคำนวณเป็นโอห์ม',
        'ในการวัดแบบ 2 สาย กระแสและแรงดันใช้สายคู่เดียวกัน ดูจุดสีเหลืองที่วิ่งจากขั้วแดงผ่านชิ้นส่วนแล้วกลับทางสายดำ',
        'ปัญหาคือสาย เข็ม และจุดที่ปลายเข็มแตะ ก็มีความต้านทานของมันเอง มิเตอร์แยกไม่ออกว่าส่วนไหนเป็นของชิ้น',
        'ตัวอย่างนี้ชิ้นส่วนคือ R12 ค่า 10 มิลลิโอห์ม แต่สายและจุดแตะกินไปฝั่งละ 80 มิลลิโอห์ม',
        'มิเตอร์จึงอ่านได้ 10 บวก 80 บวก 80 เท่ากับ 170 มิลลิโอห์ม ซึ่งคลาดไปถึงสิบเจ็ดเท่า',
        'ถ้าชิ้นมีค่า 10 กิโลโอห์ม ค่าสายเพียง 160 มิลลิโอห์มก็แทบไม่มีผล 2 สายจึงใช้ได้กับค่าสูง',
        'ปุ่ม REL ลบค่าสายตอนที่เราแตะสายชนกันได้ แต่จุดแตะเปลี่ยนไปทุกครั้งที่จิ้ม จึงยังเหลือความคลาด',
        'สิ่งที่ต้องจำคือ ค่าระดับมิลลิโอห์มวัด 2 สายไม่ได้'],
      kv: [['2 สาย', 'ค่าที่ได้ = ชิ้นส่วน + สาย + เข็ม + จุดแตะ'], ['ตัวอย่างหน้า 8', '10 + 80 + 80 = 170 mΩ'], ['ค่าหลักโอห์มขึ้นไป', 'วัด 2 สายได้ เพราะค่าสายน้อยมากเมื่อเทียบกัน'], ['REL', 'ลบค่าสายได้ แต่ลบค่าจุดแตะที่เปลี่ยนทุกครั้งไม่ได้']],
      mis: ['วัดตัวต้านทานค่า mΩ ด้วย 2 สาย แล้วโทษว่าชิ้นส่วนผิดค่า', '**เข็มสึก** หรือคราบ `flux` ทำให้ค่า 2 สายสูงขึ้น จนหลายแผ่น fail เฉียดขอบ ควรสงสัยเข็มหรือ fixture ก่อน'],
      photos: [{f: 'multimeter_probes.jpg', t: 'ปลายเข็มแดงกับดำแตะคนละข้างของชิ้น ทั้งสาย ตัวเข็ม และจุดที่ปลายเข็มแตะ ล้วนมีความต้านทานของมันเอง'}, {f: 'dmm.jpg', t: 'ปุ่ม REL Δ แถวบนใต้จอ คือปุ่มที่ใช้ลบค่าสายตอนแตะสายชนกัน'}],
      q: {q: 'ชิ้น 10 mΩ วัด 2 สาย สายและจุดแตะฝั่งละ 80 mΩ มิเตอร์อ่านได้เท่าไร', o: ['10 mΩ', '90 mΩ', '170 mΩ'], a: 2, w: 'ค่าสองฝั่งเข้ามาปนทั้งคู่ จึงได้ 10 + 80 + 80 = 170 mΩ'}},
    {t: 'วัด 4 สาย แยก force กับ sense',
      p: 'การวัด **4 สาย** หรือ `Kelvin` ใช้คู่ `force` จ่ายกระแส และคู่ `sense` แตะขาชิ้นส่วนเพื่อวัดแรงดัน คู่ sense **แทบไม่มีกระแสไหล** แรงดันจึงไม่ตกในสาย ผลที่ได้จึงเป็นค่าจริงของชิ้น ICT วัด shunt และตัวต้านทานค่าต่ำแบบนี้ และ remote sense ของแหล่งจ่ายก็ใช้หลักเดียวกัน',
      say: ['การวัด 4 สายแก้ปัญหาค่าสายได้ โดยแยกสายออกเป็นสองคู่ที่ทำงานคนละหน้าที่',
        'คู่แรกเรียกว่า force ดูจุดสีเหลือง คู่นี้มีหน้าที่จ่ายกระแสผ่านชิ้นส่วนอย่างเดียว',
        'คู่ที่สองคือเส้นประสีฟ้า เรียกว่า sense ปลายของมันแตะที่ขาชิ้นส่วนโดยตรง แล้ววัดแรงดันตรงนั้น',
        'มิเตอร์วัดแรงดันโดยดึงกระแสน้อยมาก จึงแทบไม่มีกระแสในสาย sense และไม่มีแรงดันตกในสายเส้นนี้',
        'ตอนนี้จอมิเตอร์จึงอ่านได้ 10 มิลลิโอห์ม ตรงกับค่าจริงของ R12',
        'เครื่องมือที่ใช้วิธีนี้คือ Kelvin clip ซึ่งปากบนกับปากล่างแยกสายกัน ต้องแตะชิ้นทั้งสองปาก ถ้าแตะปากเดียวก็จะกลายเป็นวัด 2 สาย',
        'ถ้า ICT fail ที่ตัวต้านทานค่าต่ำ ให้ดูก่อนว่าวัด 2 สายหรือ 4 สาย แล้วจึงดูเข็ม',
        'สิ่งที่ต้องจำคือ ค่าระดับมิลลิโอห์มต้องวัด 4 สาย และ sense ต้องแตะที่ขาชิ้น'],
      kv: [['force', 'คู่สายที่จ่ายกระแส'], ['sense', 'คู่สายที่แตะขาชิ้นส่วนเพื่อวัดแรงดัน'], ['เจอที่ไหน', '`Kelvin clip` ICT และ `remote sense` ของแหล่งจ่าย'], ['ICT fail ค่าต่ำ', 'ดูก่อนว่าวัด 2 หรือ 4 สาย แล้วจึงดูเข็ม']],
      mis: ['Kelvin clip **แตะปากเดียว** ผลจึงกลายเป็นวัด 2 สาย', 'หลายแผ่น fail เฉียดขอบ แล้วโทษบอร์ด ทั้งที่ควรสงสัยเข็มหรือ fixture ก่อน'],
      photos: [{f: 'shunt_resistor.jpg', t: 'shunt จริงพิมพ์ว่า R0002 คือ 0.2 มิลลิโอห์ม ขั้วทองแดงหนาสองข้าง ตรงกลางเป็นแถบโลหะผสมที่ให้ค่า ค่าระดับนี้ต้องวัด 4 สาย'}, {f: 'alligator_clips.jpg', t: 'คลิปปากจระเข้ธรรมดามีสายเส้นเดียวต่อหนึ่งตัว จึงเป็นการต่อแบบ 2 สาย ต่างจาก Kelvin clip ที่ปากบนกับปากล่างแยกสายกัน'}],
      q: {q: 'ทำไมสาย sense ถึงไม่ทำให้ค่าเพี้ยน', o: ['เพราะสาย sense เส้นใหญ่กว่า', 'เพราะแทบไม่มีกระแสไหลในสาย sense แรงดันจึงไม่ตกในสาย', 'เพราะมิเตอร์ลบค่าสายให้เอง'], a: 1, w: 'แรงดันตกในสายเท่ากับกระแสคูณความต้านทานสาย เมื่อกระแสแทบเป็นศูนย์ แรงดันที่ตกในสาย sense ก็แทบเป็นศูนย์'}},
    {t: 'อ่านตารางสเปกให้เป็น',
      p: 'จอ 6 หลัก **ไม่ได้แปลว่าแม่น** `resolution` คือความละเอียดของจอ `accuracy` คือความใกล้ค่าจริง และ `precision` คือวัดซ้ำได้เลขเดิม สเปกตั้งโต๊ะเขียนเป็น ±(% ของค่าที่อ่าน + % ของช่วง) ส่วนมือถือเป็น ±(% ของค่าที่อ่าน + counts) เช่นอ่าน 11.97 V ช่วง 10 V คลาดได้ราว ±0.47 mV นอกจากนี้มิเตอร์ยังไปเปลี่ยนวงจรได้ด้วย `loading` และ `burden`',
      say: ['มิเตอร์ทุกเครื่องมีความคลาด ตัวเลขบนจอจึงไม่ใช่ค่าจริงเป๊ะ แต่เป็นค่าที่บอกว่าค่าจริงอยู่ในช่วงไหน',
        'มีสามคำที่คนมักใช้ปนกัน resolution คือจอแสดงละเอียดแค่ไหน accuracy คือใกล้ค่าจริงแค่ไหน และ precision คือวัดซ้ำแล้วได้เลขเดิมแค่ไหน',
        'มิเตอร์ตั้งโต๊ะเขียนสเปกเป็นเปอร์เซ็นต์ของค่าที่อ่าน บวกเปอร์เซ็นต์ของช่วงที่ใช้',
        'ตัวอย่างนี้อ่านได้ 11.97 โวลต์ในช่วง 10 โวลต์ สเปกหนึ่งปีคือ 0.0035 เปอร์เซ็นต์ของค่าอ่าน บวก 0.0005 เปอร์เซ็นต์ของช่วง',
        'คิดออกมาได้ราวบวกลบ 0.47 มิลลิโวลต์ ค่าจริงจึงอยู่ระหว่าง 11.9695 ถึง 11.9705 โวลต์',
        'มิเตอร์มือถือเขียนเป็นเปอร์เซ็นต์บวกจำนวน counts โดยหนึ่ง count คือหลักสุดท้ายของจอในช่วงนั้น',
        'อีกเรื่องคือมิเตอร์ไปเปลี่ยนวงจรได้ ในโหมดโวลต์มันมีความต้านทาน 10 เมกะโอห์ม วัดตัวแบ่งแรงดันค่าสูงแล้วจะอ่านได้ต่ำลง',
        'สิ่งที่ต้องจำคือ สเปกใช้ได้เมื่ออุ่นเครื่องครบ ห้องอยู่ในช่วงอุณหภูมิที่กำหนด และเครื่องยังอยู่ในรอบสอบเทียบ'],
      kv: [['6½ หลัก', 'หลักหน้าสุดแสดงไม่ครบ 0 ถึง 9 จึงนับเป็นครึ่งหลัก'], ['counts', 'เลขสูงสุดที่จอนับได้ เช่น 6000 counts นับได้ถึง 5999'], ['TCAL ±5 °C', 'ถ้าห้องเกินช่วงนี้ต้องบวก `tempco` เพิ่ม'], ['loading', 'ตัวแบ่ง 1 MΩ กับ 1 MΩ จาก 12 V ควรได้ 6.000 V แต่อ่านได้ราว 5.714 V']],
      mis: ['ดูแค่ **จำนวนหลักบนจอ** แล้วคิดว่าแม่น', 'ใช้ตาราง 1 ปี กับเครื่องที่ **เพิ่งเปิดได้ 5 นาที**', 'วัดตัวแบ่งค่าสูงด้วยมิเตอร์ 10 MΩ แล้วโทษบอร์ด'],
      photos: [{f: 'dmm.jpg', t: 'ใต้จอเขียนว่า 6000 Counts DMM แปลว่าจอนับได้ถึง 5999 สเปกของมิเตอร์มือถือแบบนี้จึงเขียนเป็น % บวก counts'}],
      q: {q: 'อ่าน 11.97 V ช่วง 10 V สเปก ±(0.0035% ค่าอ่าน + 0.0005% ช่วง) คลาดได้ราวเท่าไร', o: ['±0.47 mV', '±4.7 mV', '±0.047 V'], a: 0, w: '11.97 × 0.0035% ได้ 0.42 mV บวก 10 × 0.0005% ได้ 0.05 mV รวมราว 0.47 mV'}},
    {t: 'ผ่านหรือไม่ผ่าน เมื่อวัดมีความคลาด',
      p: '`TUR` คือช่วงเกณฑ์ทั้งหมดหารด้วย 2 เท่าของความคลาดของการวัด มาตรฐานสอบเทียบ Z540.3 ใช้ **4:1** ถ้าช่วงความคลาดของค่าที่อ่าน **คร่อมขอบเกณฑ์** เราจะตัดสินไม่ได้ ถ้า TUR ไม่ถึง ให้หดเกณฑ์เข้าด้วย `guard band` ส่วนวิธีที่โรงงานใช้จริงให้ถามทีมคุณภาพ',
      say: ['เวลาตัดสินว่าบอร์ดผ่านเกณฑ์หรือไม่ เราต้องคิดถึงความคลาดของเครื่องวัดด้วย',
        'ตัวอย่างนี้เกณฑ์คือ 12 โวลต์บวกลบ 0.5 เปอร์เซ็นต์ หรือ 11.94 ถึง 12.06 โวลต์ แถบสีเขียวคือช่วงที่ยอมรับ',
        'เราอ่านได้ 11.97 โวลต์ ด้วยมิเตอร์รุ่นเล็กที่คลาดได้บวกลบ 0.08 โวลต์ แถบสีเหลืองคือช่วงที่ค่าจริงอาจอยู่',
        'แถบเหลืองยื่นออกนอกขอบล่างของเกณฑ์ เราจึงตัดสินไม่ได้ว่าผ่าน ต้องวัดใหม่ด้วยเครื่องที่แม่นกว่า',
        'ตัวเลขที่ใช้ดูว่าเครื่องแม่นพอหรือไม่เรียกว่า TUR คือช่วงเกณฑ์ 0.12 โวลต์ หารด้วยสองเท่าของความคลาด',
        'มิเตอร์รุ่นเล็กได้ TUR 0.75 มิเตอร์ Fluke 87V ได้ 3.8 และมิเตอร์ตั้งโต๊ะหกหลักครึ่งได้ 120',
        'มาตรฐานสอบเทียบใช้ TUR สี่ต่อหนึ่ง ถ้าไม่ถึง ให้หดเกณฑ์เข้ามาด้วย guard band เท่ากับความคลาด',
        'สิ่งที่ต้องจำคือ ค่าที่ชิดเกณฑ์ ต้องถามก่อนว่าวัดด้วยเครื่องอะไร สเปกเท่าไร และยังอยู่ในรอบสอบเทียบไหม'],
      kv: [['TUR', 'ช่วงเกณฑ์ทั้งหมด ÷ (2 × U) โดย U คือความคลาดของการวัด'], ['รุ่นเล็ก ±0.08 V', 'TUR 0.75 จึงตัดสินไม่ได้'], ['Fluke 87V ±0.016 V', 'TUR 3.8 ผ่าน แต่ต่ำกว่า 4'], ['ตั้งโต๊ะ 6½ หลัก ±0.0005 V', 'TUR 120 ผ่าน']],
      mis: ['เห็นค่าอยู่ในเกณฑ์นิดเดียวแล้วกดผ่าน โดย **ไม่ได้คิดความคลาดของเครื่อง**', 'ใช้มิเตอร์ที่ **เลย Due สอบเทียบ** วัดผลจริง ซึ่งโรงงานทั่วไปมักแยกเครื่องแบบนี้ออก ของที่นี่ให้ถามพี่ที่หน้างาน'],
      q: {q: 'เกณฑ์ 11.94–12.06 V อ่านได้ 11.97 V ด้วยมิเตอร์ที่คลาดได้ ±0.08 V ควรตัดสินอย่างไร', o: ['ผ่าน', 'ไม่ผ่าน', 'ตัดสินไม่ได้ ต้องวัดด้วยเครื่องที่แม่นกว่า'], a: 2, w: 'ค่าจริงอาจอยู่ระหว่าง 11.89 ถึง 12.05 V ซึ่งคร่อมขอบล่าง 11.94 V จึงยังสรุปไม่ได้'}}
  ],
  draw(api) {
    I = api.iso(K, 150, 176);
    const {box, text, P, poly} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    F = (u, v) => P(u, FY, FZ - v);
    let s = I.grid(-2, 15, -5, 8, 2);
    s += box(0, 0, 0, 7.4, 3, 3.2, 'x8-body') + box(.25, 3, 0, .5, .15, .15, 'x8-body') + box(6.65, 3, 0, .5, .15, .15, 'x8-body');
    s += poly([[4.5, .3, 3.205], [6.5, .3, 3.205], [6.5, 1.6, 3.205], [4.5, 1.6, 3.205]], 'x8-hl x8-hstk').replace('<polygon', '<polygon id="x8-hstk"');
    s += poly([[4.6, .4, 3.21], [6.4, .4, 3.21], [6.4, 1.5, 3.21], [4.6, 1.5, 3.21]], 'x8-stk');
    const [tx, ty] = P(5.5, .95, 3.2);
    s += `<text class="x8-stt" x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle">CAL Due 03/2027</text>`;
    const [ox, oy] = P(0, FY, FZ);
    let f = `<rect class="x8-panel" x=".08" y=".08" width="7.24" height="3.04" rx=".1"/><rect class="x8-lcd" x=".3" y=".3" width="4.5" height="1.15" rx=".08"/>` + txt(3.9, 1.12, '170.000', 'x8-rd', 'end', 'x8-rd') + txt(4.6, 1.12, 'mΩ', 'x8-un', 'end', 'x8-un') + txt(.45, .58, 'Ω 2W', 'x8-md', 'start', 'x8-md');
    const bt = (id, x, lab) => `<rect class="x8-btn" id="${id}" x="${x}" y="1.85" width=".95" height=".42" rx=".06"/>` + txt(x + .475, 2.13, lab, 'x8-pl');
    f += bt('x8-bdcv', .3, 'DCV') + bt('x8-bo2', 1.4, 'Ω 2W') + bt('x8-bo4', 2.5, 'Ω 4W') + bt('x8-brel', 3.6, 'REL');
    f += txt(5.55, .42, 'SENSE', 'x8-pl') + txt(6.65, .42, 'INPUT', 'x8-pl') + txt(5.55, .7, 'Ω 4W', 'x8-pl') + txt(6.65, .7, 'V Ω', 'x8-pl');
    f += `<circle class="x8-jr" cx="5.55" cy="1.15" r=".24"/><circle class="x8-jb" cx="5.55" cy="2.05" r=".24"/><circle class="x8-jr" cx="6.65" cy="1.15" r=".24"/><circle class="x8-jb" cx="6.65" cy="2.05" r=".24"/>` + txt(6.1, 1.2, 'HI', 'x8-pl') + txt(6.1, 2.1, 'LO', 'x8-pl');
    f += `<rect class="x8-hl" id="x8-hlcd" x=".2" y=".2" width="4.7" height="1.35"/><rect class="x8-hl" id="x8-hin" x="6.3" y=".85" width=".7" height="1.5"/><rect class="x8-hl" id="x8-hse" x="5.2" y=".85" width=".7" height="1.5"/><rect class="x8-hl" id="x8-hbt" x=".2" y="1.75" width="4.45" height=".62"/>`;
    s += `<g class="x8-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>`;
    s += text(3.7, 0, 3.2, 'มิเตอร์ตั้งโต๊ะ 6½ หลัก', 'nm', -12);
    // board with the shunt R12
    s += box(9, -2.4, 0, 3.6, 3, .2).replace(/class="(ft|fl|fr) "/g, 'class="x8-pcb"');
      s += box(9.55, -1.4, .2, .8, 1, .03, 'x8-tin') + box(11.25, -1.4, .2, .8, 1, .03, 'x8-tin');
    s += I.smdR(9.75, -1.4, .23, 'R010', {L: 2.1, W: 1, H: .26, fs: 14}) + text(10.8, -.1, .2, 'R12', 'x8-silk', 14);
    for (const [x, y] of [[9.4, -2.1], [12.2, -2.1], [9.4, .3], [12.2, .3]]) s += `<polygon class="x8-via" points="${I.pts([[x - .08, y - .08, .21], [x + .08, y - .08, .21], [x + .08, y + .08, .21], [x - .08, y + .08, .21]])}"/>`;
    const [fx, fy] = P(10.8, -.9, .52);
    s += `<ellipse id="x8-flux" cx="${(fx - 30).toFixed(1)}" cy="${(fy + 8).toFixed(1)}" rx="12" ry="6"/>`;
    s += `<text class="sb x8-halo" id="x8-dut" x="${(fx - 62).toFixed(1)}" y="${(fy - 46).toFixed(1)}" text-anchor="middle">R12 10 mΩ</text>` + text(10.8, -2.4, .2, 'บอร์ด', 'nm', -16);
    const a = (u, v) => F(u, v);
    const FH = P(9.85, -.9, .3), FL = P(11.75, -.9, .3), SH = P(10.1, -.75, .45), SL = P(11.5, -.75, .45);
    P_.fh = bez(a(6.65, 1.15), [a(6.65, 1.15)[0], a(6.65, 1.15)[1] + 70], [FH[0] - 120, FH[1] + 40], FH);
    P_.fl = bez(a(6.65, 2.05), [a(6.65, 2.05)[0] + 30, a(6.65, 2.05)[1] + 80], [FL[0] - 40, FL[1] + 60], FL);
    P_.dut = [FH, FL];
    const sh = bez(a(5.55, 1.15), [a(5.55, 1.15)[0] - 10, a(5.55, 1.15)[1] + 100], [SH[0] - 150, SH[1] + 55], SH);
    const slp = bez(a(5.55, 2.05), [a(5.55, 2.05)[0] + 10, a(5.55, 2.05)[1] + 110], [SL[0] - 60, SL[1] + 75], SL);
    s += `<path class="x8-f x8-fh" d="${dpath(P_.fh)}"/><path class="x8-f x8-fl" d="${dpath(P_.fl)}"/>`;
    s += `<path class="x8-s x8-sh" id="x8-sh" d="${dpath(sh)}"/><path class="x8-s x8-sl2" id="x8-sl" d="${dpath(slp)}"/>`;
    const mid = (pts, dy) => { const p = pts[Math.floor(pts.length * .55)]; return `<g class="x8-rl"><rect x="${(p[0] - 30).toFixed(1)}" y="${(p[1] + dy - 13).toFixed(1)}" width="60" height="18" rx="3"/><text class="x8-rlt" x="${p[0].toFixed(1)}" y="${(p[1] + dy).toFixed(1)}" text-anchor="middle">80 mΩ</text></g>`; };
    s += mid(P_.fh, -10) + mid(P_.fl, -10);
    const sp = sh[Math.floor(sh.length * .5)];
    s += `<g id="x8-sz"><text x="${(sp[0] - 10).toFixed(1)}" y="${(sp[1] + 24).toFixed(1)}" text-anchor="middle">sense แทบไม่มีกระแส</text></g>`;
    s += `<polygon class="x8-hl" id="x8-hdut" points="${I.pts([[9.5, -1.5, .22], [12.1, -1.5, .22], [12.1, -.3, .22], [9.5, -.3, .22]])}"/>`;
    // clip jaws: force jaw (red / black) on each pad, sense jaw (blue) on top of it
    const jaw = (p, c) => `<polygon class="${c}" points="${[[-9, -4], [9, -4], [12, 4], [-12, 4]].map(([x, y]) => (p[0] + x).toFixed(1) + ',' + (p[1] + y).toFixed(1)).join(' ')}"/>`;
    s += jaw(FH, 'x8-jf x8-jfr') + jaw(FL, 'x8-jf x8-jfb');
    s += `<g class="x8-jw">${jaw(SH, 'x8-js')}</g><g class="x8-jw">${jaw(SL, 'x8-js')}</g>`;
    for (let k = 0; k < 6; k++) s += `<circle class="x8-dot" id="x8-d${k}" r="5"/>`;
    s += `<g id="x8-ring" style="opacity:0"><ellipse class="x8-ring" rx="30" ry="17"/></g>`;
    s += `<g id="x8-g" style="opacity:0"><rect class="x8-gbg" x="${GX0 - 34}" y="30" width="${GX1 - GX0 + 68}" height="122" rx="6"/>
      <text class="x8-gtt" id="x8-gtt" x="${(GX0 + GX1) / 2}" y="47" text-anchor="middle">ค่าจริงอยู่ในช่วงไหน</text>
      <line class="x8-gax" x1="${GX0}" y1="${GY}" x2="${GX1}" y2="${GY}"/>
      <rect id="x8-gw" class="x8-gw" y="${GY - 17}" height="34" width="0"/><rect id="x8-gg" class="x8-gg" y="${GY - 11}" height="22" width="0"/>
      <rect id="x8-gb" class="x8-gbd may" y="${GY - 6}" height="12" width="0"/>
      <g id="x8-gm"><line class="x8-gmk" x1="0" y1="${GY - 20}" x2="0" y2="${GY + 20}"/><text class="x8-gv" id="x8-gml" x="0" y="${GY - 25}" text-anchor="middle"></text></g>
      <circle id="x8-gt" class="x8-gt" cy="${GY}" r="5"/>
      <text class="x8-gs" id="x8-gl" x="${GX0}" y="${GY + 50}" text-anchor="middle"></text><text class="x8-gs" id="x8-gr" x="${GX1}" y="${GY + 50}" text-anchor="middle"></text>
      <text class="x8-gwt" id="x8-gwl" x="0" y="${GY + 33}" text-anchor="middle"></text><text class="x8-gwt" id="x8-gwr" x="0" y="${GY + 33}" text-anchor="middle"></text></g>`;
    return s;
  },
  init(api) { scene(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); api.q('#x8-sz').style.opacity = 0; ring(api, null);
    CT++; MS++; GT++; Object.assign(SC, {amb: 'still', busy: false, poke: false}); Object.assign(G, {on: 0, U: 0, win: null, gb: null, lo: null, hi: null}); gDraw(api);
    api.qa('.x8-s').forEach(el => el.style.strokeWidth = '');
    Object.assign(M, {dut: .010, lead: .080, mode: k === 1 ? '4W' : '2W', rel: 0, contact: 0, jaws: 2, worn: false});
    if (k >= 2) M.mode = 'DCV';
    scene(api); SC.v = reading();
    if (k === 2) { SP.tab = 'spec'; meter(api, '11.97000', 'V', 'DCV'); api.cardB('ค่าที่อ่าน', '', `<div class="x8-ro"><div>จอ</div><div>11.97000 V</div><div>ช่วง</div><div>10 V</div><div>สเปก 1 ปี</div><div>±(0.0035% ค่าอ่าน + 0.0005% ช่วง)</div><div>คลาดได้</div><div><b>±0.47 mV</b></div></div>`); }
    else if (k === 3) { D.r = 11.97; D.m = 0; D.gb = false; meter(api, '11.97', 'V', 'DCV'); api.cardB('ป้ายสอบเทียบ', 'ป้ายตัวอย่าง', `<div class="x8-ro"><div>ID</div><div>DMM-07</div><div>Cal</div><div>03/2026</div><div>Due</div><div><b>03/2027</b></div><div>ถ้าเลย Due</div><div>ห้ามใช้วัดผลจริง และจดเลขเครื่องลง log ทุกครั้ง</div></div>`); }
    else readout(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // keeps the scene moving while the teacher talks; cue() below decides what moves for each sentence
    const t0 = performance.now();
    do {
      let tick = -1;
      const pulse = (e, kk) => {
        const w = Math.sin(kk * Math.PI * 2);
        if (api.q('#x8-ring').style.opacity === '1') { const r = api.q('#x8-ring ellipse'); r.setAttribute('rx', (30 + 4 * w).toFixed(1)); r.setAttribute('ry', (17 + 2.3 * w).toFixed(1)); }
        if (M.mode === '4W' && SC.amb === 'flow') api.qa('.x8-s').forEach(el => el.style.strokeWidth = (2.6 + .9 * w).toFixed(2));
        if (G.on > .5) { G.ghost = Math.sin(kk * Math.PI * 2 + 1); gDraw(api); }
        const t = Math.floor(kk * 5); if (t !== tick) { tick = t; flick(api); }
      };
      const job = [api.tween(1600, pulse)];
      if (SC.amb === 'flow') job.push(dots(api, FP(), 1600)); else hideDots(api);
      await Promise.all(job);
      if (SC.poke && M.mode === '2W') { M.contact = .002 + Math.random() * .03; const from = SC.v; scene(api); readout(api); settle(api, reading(), 700, fmtR, 'Ω 2W', from); }
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null); ring(api, null);
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = I.P(2.4, FY, FZ), chip = (t, c) => api.chip(cx - 40, cy - 26, t, c);
    const [dx, dy] = I.P(10.8, -.9, 1.6), dchip = (t, c) => api.chip(dx - 70, dy - 30, t, c);
    const gchip = (t, c) => api.chip(GX0 - 10, 182, t, c);
    const at = (u, v) => F(u, v), LCD = at(2.5, .9), DUT = I.P(10.8, -.9, .5), STK = I.P(5.5, .95, 3.2);
    const redo = (card, ms = 1100) => { const from = SC.v; scene(api); readout(api); card(api); return settle(api, reading(), ms, fmtR, modeNow(), from); };
    SC.poke = false;
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x8-hdut'); ring(api, DUT); dchip('R12 shunt 10 mΩ บนบอร์ด'); quiet(flow(api, 3000)); }
      if (i === 1) { hl(api, 'x8-hstk'); ring(api, STK); chip('ดูป้าย CAL Due ก่อนใช้เครื่อง'); }
      if (i === 2) { hl(api, 'x8-hse'); ring(api, at(5.55, 1.6)); chip('ค่า mΩ ใช้ขั้ว SENSE ด้วย และแตะทั้งสองปาก'); }
      if (i === 3) { hl(api, 'x8-hlcd'); ring(api, LCD); chip('จิ้มหลายครั้ง ดูค่าเฉลี่ยก่อนตัดสิน', 'may'); }
      return;
    }
    if (k === 0) {
      SC.amb = 'flow';
      if (i === 0) { hl(api, 'x8-hin'); ring(api, at(6.65, 1.6)); M.dut = .010; settle(api, reading(), 1400, fmtR, 'Ω 2W', 0); chip('ปล่อยกระแสเล็ก ๆ วัดแรงดัน แล้วคิดเป็นโอห์ม'); }
      if (i === 1) { hl(api, 'x8-hin'); ring(api, at(6.65, 1.15)); chip('2 สาย: กระแสและแรงดันใช้สายคู่เดียวกัน'); }
      if (i === 2) go(async () => { hl(api, null); chip('สาย เข็ม และจุดแตะ ก็มีความต้านทาน', 'may'); for (const p of [P_.fh[11], P_.dut[0], P_.fl[11], P_.dut[1]]) { if (!live()) return; await ring(api, p, 600); await api.sleep(500); } });
      if (i === 3) { hl(api, 'x8-hdut'); ring(api, DUT); dchip('ชิ้นจริง 10 mΩ สายและจุดแตะฝั่งละ 80 mΩ', 'bad'); }
      if (i === 4) go(async () => { hl(api, 'x8-hlcd'); ring(api, LCD); chip('10 + 80 + 80 = 170 mΩ คลาดสิบเจ็ดเท่า', 'bad'); await settle(api, .010, 700, fmtR, 'Ω 2W', 0); for (const v of [.090, .170]) { await api.sleep(500); if (!live()) return; await settle(api, v, 800); } });
      if (i === 5) { M.dut = 10e3; ring(api, DUT); hl(api, 'x8-hdut'); redo(card0, 1500); dchip('ชิ้น 10 kΩ ค่าสาย 160 mΩ แทบไม่มีผล'); }
      if (i === 6) go(async () => { M.dut = .010; M.rel = 2 * .084; M.contact = .019; hl(api, 'x8-hbt'); ring(api, at(4.1, 2.06)); chip('REL ลบค่าสาย แต่จุดแตะเปลี่ยนทุกครั้งที่จิ้ม', 'may'); await redo(card0, 1300); if (live()) SC.poke = true; });
      if (i === 7) { M.dut = .010; M.rel = 0; M.contact = 0; hl(api, 'x8-hlcd'); ring(api, LCD); redo(card0); chip('ค่าระดับ mΩ วัด 2 สายไม่ได้', 'bad'); }
    }
    if (k === 1) {
      SC.amb = 'flow';
      if (i === 0) go(async () => { hl(api, 'x8-hin'); ring(api, at(6.65, 1.6)); chip('4 สาย: สายสองคู่ ทำงานคนละหน้าที่'); await api.sleep(1600); if (!live()) return; hl(api, 'x8-hse'); ring(api, at(5.55, 1.6)); });
      if (i === 1) { hl(api, 'x8-hin'); ring(api, at(6.65, 1.15)); dchip('force จ่ายกระแสผ่านชิ้น'); }
      if (i === 2) go(async () => { hl(api, 'x8-hse'); dchip('sense เส้นประฟ้า แตะขาชิ้นแล้ววัดแรงดัน'); for (const p of [at(5.55, 1.15), I.P(10.1, -.75, .45), I.P(11.5, -.75, .45)]) { if (!live()) return; await ring(api, p, 650); await api.sleep(600); } });
      if (i === 3) { hl(api, 'x8-hse'); ring(api, I.P(10.1, -.75, .45)); api.q('#x8-sz').style.opacity = 1; chip('sense แทบไม่มีกระแส แรงดันจึงไม่ตกในสาย'); }
      if (i === 4) { hl(api, 'x8-hlcd'); ring(api, LCD); settle(api, reading(), 1300, fmtR, 'Ω 4W', .170); chip('จออ่าน 10.000 mΩ ตรงค่าจริง'); }
      if (i === 5) go(async () => { hl(api, 'x8-hdut'); ring(api, DUT); dchip('Kelvin clip ต้องแตะทั้งสองปาก'); await api.sleep(1400); if (!live()) return; M.jaws = 1; dchip('แตะปากเดียว กลายเป็นวัด 2 สาย', 'bad'); await redo(card1, 1200); });
      if (i === 6) go(async () => { M.jaws = 2; hl(api, 'x8-hbt'); ring(api, at(2.4, 2.06)); chip('ICT fail ค่าต่ำ ดูก่อนว่า 2 หรือ 4 สาย'); await redo(card1, 1000); await api.sleep(1600); if (!live()) return; M.worn = true; hl(api, 'x8-hdut'); ring(api, DUT); scene(api); readout(api); card1(api); dchip('แล้วจึงดูเข็ม สึกไหม มีคราบ flux ไหม', 'may'); });
      if (i === 7) { M.worn = false; M.jaws = 2; redo(card1, 800); hl(api, 'x8-hse'); ring(api, I.P(11.5, -.75, .45)); chip('ค่า mΩ ต้องวัด 4 สาย sense แตะที่ขาชิ้น'); }
    }
    if (k === 2) {
      SC.amb = 'still';
      const g = (t) => { api.q('#x8-gtt').textContent = t; };
      if (i === 0) { g('ค่าจริงอยู่ในช่วงไหน (V)'); hl(api, 'x8-hlcd'); ring(api, LCD); Object.assign(G, {c: 11.97, hs: .0015, U: 0, r: 11.97, win: null, gb: null, dec: 4}); gDraw(api); gTo(api, {on: 1, U: .00047}, 1400); chip('จอบอกช่วงที่ค่าจริงอยู่ ไม่ใช่ค่าจริงเป๊ะ'); }
      if (i === 1) go(async () => {
        for (const [t, f] of [['resolution: จอแสดงละเอียดแค่ไหน', () => { hl(api, 'x8-hlcd'); ring(api, LCD); }], ['accuracy: ใกล้ค่าจริงแค่ไหน', () => { hl(api, null); ring(api, [(GX0 + GX1) / 2, GY]); gTo(api, {U: .00047}, 600); }], ['precision: วัดซ้ำได้เลขเดิมแค่ไหน', () => { ring(api, LCD); hl(api, 'x8-hlcd'); }]]) {
          if (!live()) return; f(); chip(t); await api.sleep(1500);
        } });
      if (i === 2) { hl(api, 'x8-hlcd'); ring(api, LCD); chip('ตั้งโต๊ะ: ±(% ค่าที่อ่าน + % ช่วง)'); }
      if (i === 3) { ring(api, LCD); settle(api, 11.97, 1000, fmtV(5), 'DCV', 0); chip('อ่าน 11.97 V ช่วง 10 V สเปก 0.0035% + 0.0005%'); }
      if (i === 4) go(async () => { hl(api, null); ring(api, [(GX0 + GX1) / 2, GY]); gTo(api, {U: 0, hs: .0015, c: 11.97, r: 11.97, dec: 4, lo: null, hi: null}, 300); await api.sleep(350); if (!live()) return; G.lo = 11.97 - .00047; G.hi = 11.97 + .00047; await gTo(api, {U: .00047, lo: 11.9695, hi: 11.9705}, 1400); gchip('±0.47 mV ค่าจริงอยู่ 11.9695 ถึง 11.9705 V'); });
      if (i === 5) go(async () => { const c = countsShow(11.97, 6000); hl(api, 'x8-hlcd'); ring(api, LCD); settle(api, +c.txt, 900, fmtV(2), 'DCV', 11.97); chip(`มือถือ 6000 counts แสดง ${c.txt} V หนึ่ง count = 0.01 V`); await gTo(api, {hs: .09, U: 11.97 * .001 + 4 * c.res, dec: 2, lo: null, hi: null}, 1400); });
      if (i === 6) go(async () => { SP.tab = 'load'; card2(api); gTo(api, {on: 0}, 500); ring(api, LCD); hl(api, 'x8-hlcd'); await settle(api, 6, 900, fmtV(5), 'DCV', 11.97); if (!live()) return; chip('ตัวแบ่ง 1 MΩ กับ 1 MΩ ควรได้ 6.000 V', 'may'); await api.sleep(900); if (!live()) return; await settle(api, 5.714, 1600, fmtV(5), 'DCV'); chip('มิเตอร์ 10 MΩ ขนานเข้าไป อ่านได้ 5.714 V', 'may'); });
      if (i === 7) { SP.tab = 'spec'; card2(api); settle(api, 11.97, 1000, fmtV(5), 'DCV'); hl(api, 'x8-hstk'); ring(api, STK); chip('สเปกใช้ได้เมื่ออุ่นเครื่องครบ อยู่ใน TCAL และยังไม่เลย Due'); }
    }
    if (k === 3) {
      SC.amb = 'still';
      const U = m => MET[m][1], fm = m => fmtV(U(m) < .01 ? 4 : 2);
      if (i === 0) { api.q('#x8-gtt').textContent = 'เกณฑ์ 12 V ±0.5%'; Object.assign(G, {c: 12, hs: .18, U: 0, r: 11.97, win: null, gb: null, dec: 2, lo: null, hi: null}); gDraw(api); gTo(api, {on: 1}, 700); hl(api, 'x8-hlcd'); ring(api, LCD); settle(api, 11.97, 1000, fmtV(2), 'DCV', 0); chip('ตัดสินผ่านไม่ผ่าน ต้องคิดความคลาดของเครื่องด้วย'); }
      if (i === 1) { G.win = [12, 12]; G.on = 1; gTo(api, {win: [11.94, 12.06]}, 1300); hl(api, null); ring(api, [(GX0 + GX1) / 2, GY]); gchip('แถบเขียว 11.94 ถึง 12.06 V คือช่วงที่ยอมรับ'); }
      if (i === 2) { D.m = 0; D.gb = false; card3(api); G.win = [11.94, 12.06]; G.on = 1; gTo(api, {U: U(0), gb: null}, 1500); ring(api, [GX0 + (11.97 - 11.82) / .36 * (GX1 - GX0), GY]); gchip('อ่าน 11.97 V คลาดได้ ±0.08 V แถบนี้คือที่ค่าจริงอาจอยู่', 'may'); }
      if (i === 3) { ring(api, [GX0 + (11.92 - 11.82) / .36 * (GX1 - GX0), GY]); gchip('แถบยื่นออกนอกขอบล่าง 11.94 ตัดสินไม่ได้', 'may'); }
      if (i === 4) { ring(api, [(GX0 + GX1) / 2, GY]); gchip('TUR = 0.12 ÷ (2 × 0.08) = 0.75'); }
      if (i === 5) go(async () => { for (const [m, t] of [[0, 'รุ่นเล็ก TUR 0.75'], [1, 'Fluke 87V TUR 3.8'], [2, 'ตั้งโต๊ะ 6½ หลัก TUR 120']]) {
        if (!live()) return; D.m = m; card3(api); ring(api, LCD); hl(api, 'x8-hlcd'); settle(api, 11.97, 800, fm(m), 'DCV', 11.97); gchip(t, m === 0 ? 'may' : ''); await gTo(api, {U: U(m)}, 1100); await api.sleep(900); } });
      if (i === 6) go(async () => { D.m = 1; D.gb = true; card3(api); hl(api, null); ring(api, [(GX0 + GX1) / 2, GY]); await gTo(api, {U: U(1), gb: [11.94, 12.06]}, 300); if (!live()) return; gchip('TUR ไม่ถึง 4 หดเกณฑ์เข้ามาด้วย guard band เท่ากับความคลาด', 'may'); await gTo(api, {gb: [11.94 + U(1), 12.06 - U(1)]}, 1500); });
      if (i === 7) { hl(api, 'x8-hstk'); ring(api, STK); chip('ค่าชิดเกณฑ์: วัดด้วยอะไร สเปกเท่าไร ยังอยู่ในรอบสอบเทียบไหม'); }
    }
  },
  lab: {
    name: 'วัด shunt R12 ตามใบงาน', run: 'จิ้มวัด 1 ครั้ง',
    photos: [{f: 'shunt_resistor.jpg', t: 'shunt บนบอร์ดจริง ขั้วทองแดงสองข้างคือจุดที่ Kelvin clip ต้องหนีบให้ครบทั้งสองปาก'}],
    say: ['ในแล็บนี้เราจะวัดตัวต้านทาน shunt R12 ค่า 10 มิลลิโอห์ม แล้วตัดสินว่าผ่านเกณฑ์หรือไม่',
      'ก่อนวัด ให้ดูป้ายสอบเทียบของมิเตอร์ เลือกเครื่องที่ยังไม่เลย Due',
      'เลือกวิธีวัดให้เหมาะกับค่าระดับมิลลิโอห์ม และให้ Kelvin clip แตะทั้งสองปาก',
      'กดจิ้มวัดหลายครั้ง แล้วดูค่าเฉลี่ยกับความคลาดก่อนตัดสิน ถ้าช่วงคลาดคร่อมขอบเกณฑ์ให้แจ้งพี่'],
    enter(api) {
      CT++; MS++; GT++; Object.assign(SC, {amb: 'still', busy: false, poke: false}); Object.assign(G, {on: 0, U: 0, win: null, gb: null, lo: null, hi: null}); gDraw(api); ring(api, null); hideDots(api);
      api.chip(null); hl(api, null); Object.assign(M, {dut: .010, lead: .080, mode: '2W', rel: 0, contact: .004, jaws: 2, worn: false});
      labNew(); M.dut = LAB.true; scene(api); readout(api); labCard(api); api.side(labSide(api));
      api.cardB('มิเตอร์อ่านได้', 'ค่าจริงซ่อนไว้', '<p class="defnote" style="margin-top:14px">ยังไม่ได้วัด เลือกมิเตอร์และวิธีวัด แล้วกดจิ้มวัด</p>');
    },
    async go(api) {
      M.dut = LAB.true; M.contact = .002 + Math.random() * .03;
      hl(api, 'x8-hdut'); await flow(api, 1600);
      const four = M.mode === '4W' && M.jaws === 2, noise = (Math.random() - .5) * 2 * .00004;
      const r = (four ? LAB.true : LAB.true + 2 * pathR()) + noise;
      LAB.reads.push(r); if (LAB.reads.length > 8) LAB.reads.shift();
      await settle(api, r, 700, fmtR, four ? 'Ω 4W' : 'Ω 2W');
      api.cardB('มิเตอร์อ่านได้', four ? 'วัด 4 สาย' : 'วัด 2 สาย', `<div class="x8-ro"><div>ครั้งล่าสุด</div><div><b>${(r * 1e3).toFixed(3)} mΩ</b></div><div>วัดไปแล้ว</div><div>${LAB.reads.length} ครั้ง</div><div>มิเตอร์</div><div>${E(METERS[LAB.meter][0])} ${METERS[LAB.meter][1] ? api.res('ยังอยู่ในรอบ', 'ok') : api.res('เลย Due', 'bad')}</div></div>`);
      labCard(api); hl(api, null);
      if (LAB.ans) api.side(labSide(api));
    }
  }
});
}
