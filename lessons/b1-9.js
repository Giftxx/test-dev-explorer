/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 9 จิ้มโพรบและหนีบคลิปบนบอร์ด
   Facts: TestBench/handbook/summary/p09_probing.py (+ standard bench practice: rise ≈ 0.35 ÷ bandwidth,
   tip reactance Xc = 1 ÷ (2πfC), lead inductance ≈ 1 nH per mm, LC ringing f = 1 ÷ (2π√LC))
   Real computation: the trace is sampled from a tip-signal model through probe gain (switch vs channel menu),
   system bandwidth (scope, 1x probe 15 MHz, 20 MHz limit), compensation and coupling; Measure (Max, Vpp,
   ringing frequency and overshoot) is computed from the drawn samples; ground-lead L with the tip C gives
   the ringing frequency (15 cm ≈ 150 nH with 8.6 pF ≈ 140 MHz as on the page). Ripple Vpp in the lab comes
   from the same model with the learner's setup. */
{
const E = TDX.api.esc;
const COLS = 8, ROWS = 6, N = 800;
const K = 50, FY = 2, FZ = 5, CTIP = 8.6e-12, NH_MM = 1e-9;
const fV = v => v == null ? '--' : Math.abs(v) >= 1 ? v.toFixed(2) + ' V' : (v * 1e3).toFixed(Math.abs(v) < .1 ? 1 : 0) + ' mV';
const fT = t => t >= 1e-6 ? +(t * 1e6).toPrecision(3) + ' µs' : +(t * 1e9).toPrecision(3) + ' ns';
const fHz = f => f >= 1e6 ? +(f / 1e6).toPrecision(3) + ' MHz' : f >= 1e3 ? +(f / 1e3).toPrecision(3) + ' kHz' : +f.toPrecision(3) + ' Hz';
const fOhm = r => r >= 1e3 ? +(r / 1e3).toPrecision(3) + ' kΩ' : +r.toPrecision(3) + ' Ω';
const lblV = v => v >= 1 ? v.toFixed(2) + ' V' : (v * 1e3).toFixed(0) + ' mV';
const lblT = t => t >= 1e-6 ? (t * 1e6).toFixed(2) + ' µs' : (t * 1e9).toFixed(0) + ' ns';
const fRing = mm => 1 / (2 * Math.PI * Math.sqrt(mm * NH_MM * CTIP));

/* ---------- probe + scope model ---------- */
const S = {view: 'clk', probeX: 10, chX: 10, comp: 0, gnd: 'long', lead: 150, bw: 200e6, bwl: false, cpl: 'DC', diff: false, dead: false, why: '', rip: .030, seed: 3};
const bwSys = () => Math.min(S.bw, S.probeX === 1 ? 15e6 : Infinity, S.bwl ? 20e6 : Infinity);
const H = f => 1 / Math.sqrt(1 + Math.pow(f / bwSys(), 8));       // scope response, flat then steep (model)
const leadMM = () => S.gnd === 'spring' ? 10 : S.lead;
const VIEW = {
  clk: {td: 50e-9, vd: 1, off: 2, n: 'TP5 สัญญาณนาฬิกา 3.3 V 5 MHz'},
  cal: {td: 250e-6, vd: 1, off: 2.5, n: 'ขั้ว CAL คลื่นสี่เหลี่ยม 1 kHz'},
  ring: {td: 10e-9, vd: 1, off: 2, n: 'ขอบขาขึ้นที่ TP5'},
  rip: {td: 1e-6, vd: .01, off: 0, n: 'ราง 12 V ที่ C40'}
};
function noise(i) { let s = 0; for (let k = 0; k < 3; k++) { const x = Math.sin((i + 1) * (12.9898 + k * 7.13) + S.seed) * 43758.5453; s += x - Math.floor(x); } return (s - 1.5) * 2; }
function tipV(t, i) {
  if (S.dead) return .0004 * noise(i);
  const v = S.view, tau = 1 / (2 * Math.PI * bwSys());
  if (v === 'clk' || v === 'cal') {
    const per = v === 'clk' ? 200e-9 : 1e-3, hi = v === 'clk' ? 3.3 : 5, tq = t + per * .3, k = Math.floor(tq / (per / 2)), tt = tq - k * per / 2;
    const tg = k % 2 === 0 ? hi : 0, pv = hi - tg;
    let x = pv + (tg - pv) * (1 - Math.exp(-tt / tau));
    if (S.probeX === 10) x += (tg - pv) * .5 * S.comp * Math.exp(-tt / (per / 12));
    return x;
  }
  if (v === 'ring') {
    const t0 = 15e-9; if (t < t0) return 0;
    const tt = t - t0, f = fRing(leadMM());
    return 3.3 * (1 - Math.exp(-tt / tau)) + 3.3 * .45 * H(f) * Math.exp(-tt * f / 2.5) * Math.sin(2 * Math.PI * f * tt);
  }
  // ราง 12 V: ripple สามเหลี่ยม 500 kHz + หนามจากสายกราวด์ + สัญญาณที่สายยาวเก็บมา + noise ของสโคป (แบบจำลอง)
  const Ts = 2e-6, ph = (t % Ts) / Ts, dt = t % (Ts / 2), sgn = ph < .5 ? -1 : 1, long = S.gnd !== 'spring', f = fRing(leadMM());
  let x = (S.cpl === 'DC' ? 12 : 0) + S.rip * (ph < .5 ? ph * 2 - .5 : 1.5 - ph * 2);
  x += .08 * H(f) * Math.exp(-dt * f / 2.5) * (i % 2 ? 1 : -1);
  x += (long ? .010 : .0003) * Math.exp(-dt / 150e-9) * sgn;
  x += (S.probeX === 10 ? 2.5e-3 : .15e-3) * noise(i);
  return x;
}
let MS = null;
function ringMeas(arr, td) {
  const lv = 3.3 * S.chX / S.probeX, dt = COLS * td / N; let i0 = arr.findIndex(x => x > lv * .9); if (i0 < 0) return null;
  const mx = Math.max(...arr.slice(i0)), os = (mx - lv) / lv, cr = [];
  for (let i = i0 + 1; i < arr.length; i++) if ((arr[i - 1] - lv) * (arr[i] - lv) < 0) cr.push(i * dt);
  if (os < .03 || cr.length < 3) return {os: Math.max(0, os), f: null};
  return {os, f: (cr.length - 1) / (2 * (cr.at(-1) - cr[0]))};
}
function paint(api, o = {}) {
  const V = VIEW[S.view], fr = o.frac ?? 1, g = S.diff ? 1 : S.chX / S.probeX, n = Math.round(N * fr), arr = [];
  let pts = '', mx = -1e9, mn = 1e9, clip = false;
  for (let i = 0; i <= n; i++) {
    const x = tipV(i / N * COLS * V.td, i) * g; arr.push(x);
    let y = 3 - (x - V.off) / V.vd; if (y < 0 || y > ROWS) { clip = true; y = Math.max(-.06, Math.min(ROWS + .06, y)); }
    pts += `${(i / N * COLS).toFixed(3)},${y.toFixed(3)} `; mx = Math.max(mx, x); mn = Math.min(mn, x);
  }
  const keep = o.keep && fr < 1;   // ambient sweep: redraw the beam but keep the last Measure numbers
  if (!keep) MS = fr >= 1 ? {pp: clip ? null : mx - mn, mx: clip ? null : mx, clip} : null;
  if (!keep && MS && S.view === 'ring') MS.ring = ringMeas(arr, V.td);
  const gy = 3 + V.off / V.vd;
  api.q('#x9-tr').innerHTML = `<polyline class="x9-w" points="${pts}"/>` + (gy > 0 && gy < ROWS ? `<polygon class="x9-gm" points="-.3,${(gy - .2).toFixed(2)} -.02,${gy.toFixed(2)} -.3,${(gy + .2).toFixed(2)}"/>` : '');
  api.q('#x9-lb').innerHTML = `<tspan class="x9-y">1: ${lblV(V.vd)} ${S.view === 'rip' ? S.cpl : 'DC'}</tspan>   ${lblT(V.td)}   <tspan class="${!S.diff && S.chX !== S.probeX ? 'x9-bad' : ''}">${S.diff ? 'DIFF' : S.chX + 'X'}</tspan>${S.bwl ? '   BW 20M' : ''}`;
  if (!keep) api.q('#x9-ms').textContent = !MS ? '' : MS.clip ? 'เส้นล้นจอ' : S.view === 'rip' ? `Vpp ${fV(MS.pp)}` : S.view === 'ring' && MS.ring?.f ? `Max ${fV(MS.mx)}  Ring ${fHz(MS.ring.f)}` : `Max ${fV(MS.mx)}  Vpp ${fV(MS.pp)}`;
  api.q('#x9-bwt').textContent = (S.bw / 1e6) + ' MHz';
  api.q('#x9-sw').textContent = S.diff ? 'DIF' : 'x' + S.probeX;
  api.q('#x9-ch').textContent = 'CH1 ' + S.chX + 'X'; api.q('#x9-cp').textContent = S.cpl;
  api.q('#x9-bbw').classList.toggle('on', S.bwl);
  api.q('#x9-probe').classList.toggle('x9-dif', S.diff);
}

/* ---------- probe on the board ---------- */
let I, F, probeAt = [0, 0], probeSpot = ['tp', 'post', 'long'], GLP = [], CABP = [], CORD = [];
const bez = (a, c1, c2, b, n = 22) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = p => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join(' L');
const SPOT = () => ({
  tp: I.P(12.6, -4.0, .24), tpg: I.P(12.95, -3.55, .22), pin5g: I.P(11.45, -2.85, .22), pin8: I.P(9.85, -3.24, .26), pin7: I.P(10.25, -3.24, .26), pin6: I.P(10.65, -3.24, .26), pin5: I.P(11.05, -3.24, .26),
  cap: I.P(12.07, -1.8, .5), capg: I.P(12.82, -1.8, .5), post: I.P(9.0, -.9, .7), v12: I.P(10.6, -.9, .7), cal: F(6.55, 4.05), calg: F(6.95, 4.05)
});
function placeProbe(api, [x, y], g, mode) {
  api.at('#x9-probe', [x, y]);
  const [bx, by] = F(5.65, 3.9), tx = x, ty = y - 92;
  CABP = bez([tx, ty], [tx, ty - 70], [bx + 10, by + 110], [bx, by]);
  api.q('#x9-cab').setAttribute('d', dpath(CABP));
  if (mode === 'spring') {
    const a = [x + 3, y - 10], n = 9, dx = g[0] - a[0], dy = g[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    GLP = [a]; for (let k = 1; k < n; k++) GLP.push([a[0] + dx * k / n + nx * (k % 2 ? 4 : -4), a[1] + dy * k / n + ny * (k % 2 ? 4 : -4)]); GLP.push(g);
    api.q('#x9-gl').setAttribute('d', dpath(GLP)); api.q('#x9-gl').classList.add('x9-spr'); api.q('#x9-clip').style.opacity = 0;
  } else {
    const sx = x - 6, sy = y - 44;
    GLP = bez([sx, sy], [sx - 20, sy + 70], [g[0] + 30, Math.max(sy, g[1]) + 70], g);
    api.q('#x9-gl').setAttribute('d', dpath(GLP)); api.q('#x9-gl').classList.remove('x9-spr'); api.q('#x9-clip').style.opacity = 1; api.at('#x9-clip', g);
  }
}
let PM = 0;   // newest probe move wins, so cue and play never fight over the probe
function probeTo(api, tip, gk, mode, ms = 1100) {
  const sp = SPOT(), p1 = sp[tip], p0 = probeAt.slice(), g = sp[gk], id = ++PM;
  probeAt = p1; probeSpot = [tip, gk, mode];
  if (!ms) { placeProbe(api, p1, g, mode); return Promise.resolve(); }
  return api.tween(ms, e => { if (id === PM) placeProbe(api, [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e - Math.sin(e * Math.PI) * 50], g, mode); });
}
// needle tap: lift the tip off the spot and put it back, n times
function tap(api, n = 2, ms = 1400) {
  const id = ++PM, [x, y] = probeAt, sp = SPOT(), g = sp[probeSpot[1]], m = probeSpot[2];
  return api.tween(ms, (e, k) => { if (id === PM) placeProbe(api, [x, y - 34 * Math.abs(Math.sin(k * Math.PI * n))], g, m); });
}
// ground clip slides from the far GND post toward the pad while the lead shrinks, then the short spring goes on
async function shorten(api, tip, gTo, ms = 1600) {
  const id = ++PM, sp = SPOT(), a = sp.post, b = sp[gTo], p = probeAt;
  await api.tween(ms, e => { if (id !== PM) return; placeProbe(api, p, [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], 'long'); S.lead = Math.round(150 - 140 * e); });
  S.lead = 150; S.gnd = 'spring'; if (id === PM) await probeTo(api, tip, gTo, 'spring', 300);
}
const hl = (api, id) => api.qa('.x9-hl').forEach(e => e.classList.toggle('on', !!id && e.id === id));
async function spark(api, pt, ms = 1400) {
  const s = api.q('#x9-spk'); api.at(s, pt);
  await api.tween(ms, (e, k) => { s.style.opacity = k < 1 ? (Math.sin(k * 40) > -.2 ? 1 : .2) : 0; });
}
async function earthFlow(api, ms) {
  const path = [...GLP.slice().reverse(), [probeAt[0], probeAt[1] - 92], ...CABP, ...CORD], t0 = performance.now();
  await Promise.all([0, 1, 2].map(async j => {
    const d = api.q('#x9-d' + j); await api.sleep(j * 500); d.style.opacity = 1;
    while (performance.now() - t0 < ms) await api.along(d, path, 2200, true);
    d.style.opacity = 0;
  }));
}
async function slip(api, from, to) {
  const sp = SPOT(), a = sp[from], b = sp[to], id = ++PM;
  await api.tween(500, e => id === PM && placeProbe(api, [a[0] + (b[0] - a[0]) * e * .55, a[1] + (b[1] - a[1]) * e * .55], sp[probeSpot[1]], probeSpot[2]));
  probeAt = [a[0] + (b[0] - a[0]) * .55, a[1] + (b[1] - a[1]) * .55];
}

/* ---------- motion that follows the teacher ---------- */
const SC = {dots: 'none', sw: true, fast: false};   // what play() keeps moving; cue() switches it
let CT = 0;                                           // newest cue wins
const talking = () => !!document.querySelector('#teach li.now');
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
function dotPath(m) {
  const top = [probeAt[0], probeAt[1] - 92];
  if (m === 'sig') return [probeAt, top, ...CABP];
  if (m === 'earth') return [...GLP.slice().reverse(), top, ...CABP, ...CORD];
  if (m === 'lead') return [...GLP.slice().reverse(), top];
  if (m === 'cu') return [[12.35, -4.0], [11.7, -4.0], [11.7, -2.75], [9.85, -2.75], [9.85, -3.05]].map(p => I.P(p[0], p[1], .22));
  if (m === 'clamp') return [I.P(10.6, -.9, .7), I.P(14.9, -3.0, .9)];
  return null;
}
// six dots ride one path, evenly spaced, for one lap of ms
function dots(api, m, ms) {
  const ds = api.qa('.x9-dot'), pts = dotPath(m);
  if (!pts) { ds.forEach(d => d.style.opacity = 0); return api.sleep(ms); }
  ds.forEach(d => { d.style.opacity = 1; d.classList.toggle('sig', m === 'sig' || m === 'cu'); });
  return api.tween(ms, (e, k) => ds.forEach((d, j) => api.at(d, ptAt(pts, (k + j / ds.length) % 1))));
}
const hideDots = api => api.qa('.x9-dot').forEach(d => d.style.opacity = 0);
let RP = null;   // yellow ring that glides to what the teacher names (screen points)
function ring(api, p, ms = 600) {
  const g = api.q('#x9-rg');
  if (!p) { g.style.opacity = 0; RP = null; return Promise.resolve(); }
  g.style.opacity = 1; const p0 = RP || p; RP = p;
  return api.along(g, [p0, p], ms);
}
const sweep = (api, ms) => api.tween(ms, (e, t) => paint(api, {frac: t}));
const upd = (api, card) => { paint(api); readout(api); card(api); };

/* ---------- card B ---------- */
function readout(api, extra = '') {
  const m = MS || {}, V = VIEW[S.view], warn = [];
  if (S.dead) { api.cardB('จอบอก', 'เกิดการลัด', `<div class="x9-ro"><div>สัญญาณ</div><div>${api.res('หายไป', 'bad')}</div><div>สาเหตุ</div><div>${S.why}</div></div>${extra}`); return; }
  if (!S.diff && S.chX !== S.probeX) warn.push(`สวิตช์ที่ด้ามเป็น ${S.probeX}x แต่เมนูช่องตั้ง ${S.chX}x ตัวเลขทุกค่าจึง<b>${S.chX > S.probeX ? 'มากไป' : 'น้อยไป'}สิบเท่า</b>`);
  if (m.clip) warn.push('<b>เส้นล้นจอ</b> สโคปจึงวัด Vpp ไม่ได้');
  if (S.view === 'cal' && S.comp && S.probeX === 10) warn.push(`โพรบชดเชย${S.comp > 0 ? 'เกินจนมุมพุ่ง' : 'ขาดจนมุมมน'} ขอบและแอมพลิจูดจึงเพี้ยน`);
  const ring = S.view === 'ring' && m.ring ? `<div>ขอบสั่น</div><div>${m.ring.f ? `${fHz(m.ring.f)} <small>คาบ ${fT(1 / m.ring.f)}</small>` : 'มองไม่เห็นการสั่น'}</div><div>พุ่งเกิน</div><div>${(m.ring.os * 100).toFixed(0)}%</div>` : '';
  api.cardB('MEASURE', 'คำนวณจากเส้นบนจอ', `<div class="x9-ro"><div>จุดที่วัด</div><div>${V.n}</div>
    <div>${S.view === 'rip' ? 'Vpp' : 'Max'}</div><div><b>${fV(S.view === 'rip' ? m.pp : m.mx)}</b></div>${ring}
    <div>ย่านความถี่รวม</div><div>${fHz(bwSys())} <small>${S.probeX === 1 ? 'ถูกโพรบ 1x จำกัดไว้' : S.bwl ? 'เปิด BW limit' : 'ตามสโคป'}</small></div></div>
    ${warn.length ? `<p class="defnote x9-warn">${warn.join('<br>')}</p>` : ''}${extra}`);
}

/* ---------- cards ---------- */
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
const row = (lab, html) => `<span>${lab}</span><div class="defs">${html}</div>`;
const quiet = p => p && p.catch(() => {});
function redraw(api, card) { paint(api); readout(api); card(api); }

const TASKS = [['ดูสัญญาณแป๊บเดียวแล้วยกออก', 'needle'], ['ค้างไว้ระหว่างปรับวงจร', 'hook'], ['หนีบสายไฟหรือขั้วใหญ่', 'gator'],
  ['คร่อมขาชิปทั้งแถวตามใบงานเขียนโปรแกรม', 'ic'], ['วัดค่า mΩ แบบ 4 สาย', 'kelvin'], ['เสียบสายเข้ามิเตอร์หรือสโคป', 'bnc']];
const TIPS = [['needle', 'ปลายเข็ม'], ['hook', 'ตะขอ'], ['gator', 'ปากจระเข้'], ['ic', 'คลิปชิป'], ['kelvin', 'Kelvin clip'], ['bnc', 'banana หรือ BNC']];
const TIPWHY = {needle: 'ปลายเข็มเหมาะกับการแตะดูแป๊บเดียวแล้วยกออก', hook: 'ตะขอเกี่ยวขาหรือ test point ค้างไว้ได้ มือจึงว่างไปปรับวงจร',
  gator: 'ปากจระเข้ปากกว้างและหลุดง่าย จึงใช้กับสายหรือขั้วใหญ่เท่านั้น ห้ามหนีบขาชิป', ic: 'คลิปชิปคร่อมขาชิปได้ทั้งแถว ใช้เมื่อใบงานบอก',
  kelvin: 'Kelvin clip แยกสาย force กับ sense ไว้คนละปาก จึงวัด 4 สายได้', bnc: 'banana เสียบมิเตอร์และแหล่งจ่าย ส่วน BNC บิดล็อกที่สโคป'};
const C0 = {task: 0, pick: {}, at: 'tp'};
function card0(api) {
  const t = TASKS[C0.task], p = C0.pick[C0.task];
  api.cardA('เลือกหัวให้ตรงงาน', 'ตามหน้า 9', `<div class="defs">${TASKS.map((x, i) => `<button data-task="${i}" aria-pressed="${i === C0.task}">${i + 1}. ${x[0]}${C0.pick[i] ? (C0.pick[i] === x[1] ? ' ✓' : ' ✕') : ''}</button>`).join('')}</div>
    <p class="defnote">งานที่ ${C0.task + 1}: <b>${t[0]}</b> ควรใช้หัวแบบไหน</p>
    <div class="defs" style="padding-top:0">${btns(TIPS, p, 'tip')}</div>
    ${p ? `<p class="defnote">${p === t[1] ? api.res('ถูก', 'ok') : api.res('ยังไม่ใช่', 'bad') + ` งานนี้ใช้ ${TIPS.find(x => x[0] === t[1])[1]}`} ${TIPWHY[t[1]]}</p>` : ''}
    <div class="x9-g">${row('จิ้มที่', btns([['tp', 'TP5 แผ่นโล่ง'], ['pin8', 'ขา 8 ของ U3']], C0.at, 'at'))}</div>
    <p class="defnote">${C0.at === 'pin8' ? (S.dead ? 'ปลายเข็มลื่นไปแตะขา 7 ด้วย <b>สองขาจึงลัดกัน</b> สัญญาณบนจอหายไป' : 'ครั้งนี้ปลายเข็มไม่ลื่น แต่ขาชิปเรียงถี่ จิ้มซ้ำหลายครั้งก็มีโอกาสลื่นไปโดนขาข้าง ๆ') : 'TP5 ต่ออยู่บนเส้นเดียวกับขา 8 จึงได้สัญญาณเดียวกัน แต่แผ่นโล่งกว้างกว่า ปลายเข็มจึงไม่ลื่นไปโดนขาอื่น'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.task) C0.task = +d.task;
    if (d.tip) C0.pick[C0.task] = d.tip;
    if (d.at) {
      C0.at = d.at; S.dead = false;
      if (d.at === 'tp') { quiet(probeTo(api, 'tp', 'post', 'long', 700).then(() => redraw(api, card0))); return; }
      quiet(probeTo(api, 'pin8', 'post', 'long', 700).then(async () => {
        if (Math.random() < .5) { await slip(api, 'pin8', 'pin7'); S.dead = true; S.why = 'ปลายเข็มลื่นจากขา 8 ไปแตะขา 7 สองขาจึงลัดกัน'; quiet(spark(api, probeAt)); }
        redraw(api, card0);
      }));
      return;
    }
    card0(api);
  };
  api.A.oninput = api.A.onchange = null;
}
const C1 = {f: 5e6, at: 'tp'};
function card1(api) {
  const xc = c => 1 / (2 * Math.PI * C1.f * c), shown = 3.3 * S.chX / S.probeX;
  api.cardA('1x กับ 10x และการชดเชย', 'ค่าโพรบตามหน้า 9', `<div class="x9-g">${row('สวิตช์ที่ด้าม', btns([[1, 'x1'], [10, 'x10']], S.probeX, 'px'))}${row('เมนูช่อง CH1', btns([[1, '1x'], [10, '10x']], S.chX, 'cx'))}${row('แตะที่', btns([['tp', 'TP5 บนบอร์ด'], ['cal', 'ขั้ว CAL']], C1.at, 'at'))}</div>
    ${C1.at === 'cal' ? `<label class="x9-sl"><span>สกรูชดเชย</span><input id="x9-comp" type="range" min="-1" max="1" step=".05" value="${S.comp}"><b>${S.comp > .05 ? 'เกิน' : S.comp < -.05 ? 'ขาด' : 'พอดี'}</b></label>
      <p class="defnote">${S.probeX === 1 ? 'โหมด 1x ไม่ผ่านตัวปรับชดเชย ให้สลับเป็น x10 ก่อนปรับ' : 'มุมพุ่งแปลว่าชดเชยเกิน มุมมนแปลว่าชดเชยขาด ให้ไขสกรูจน<b>ยอดแบน</b>'}</p>`
    : `<div class="x9-band"><div>TP5 มีจริง 3.3 V จอแสดง 3.3 ÷ ${S.probeX} × ${S.chX} = <b>${shown.toFixed(2)} V</b> ${shown === 3.3 ? api.res('ตรง', 'ok') : api.res('ผิดสิบเท่า', 'bad')}</div></div>
      <div class="defs" style="padding-top:0">${btns([[1e3, '1 kHz'], [5e6, '5 MHz'], [50e6, '50 MHz']], C1.f, 'f')}</div>
      <div class="x9-band"><div>ตัวเก็บประจุที่ปลายโพรบมีค่าต้านไฟสลับ Xc = 1 ÷ (2π × f × C)</div>
      <div>โพรบ 10x ราว 10 pF ที่ ${fHz(C1.f)} ได้ <b>${fOhm(xc(10e-12))}</b></div><div>โพรบ 1x ราว 100 pF ที่ ${fHz(C1.f)} ได้ <b>${fOhm(xc(100e-12))}</b> จึงดึงสัญญาณมากกว่าสิบเท่า</div>
      <div>โพรบ 1x รับได้ราว 15 MHz ขอบเร็วสุดที่เห็นราว 0.35 ÷ 15 MHz = <b>23 ns</b></div></div>`}`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.px) S.probeX = +d.px; if (d.cx) S.chX = +d.cx; if (d.f) C1.f = +d.f;
    if (d.at && d.at !== C1.at) {
      C1.at = d.at; S.view = d.at === 'cal' ? 'cal' : 'clk'; if (d.at === 'cal' && !S.comp) S.comp = .7;
      quiet(probeTo(api, d.at === 'cal' ? 'cal' : 'tp', d.at === 'cal' ? 'calg' : 'post', d.at === 'cal' ? 'spring' : 'long', 900).then(() => redraw(api, card1)));
      return;
    }
    redraw(api, card1);
  };
  api.A.oninput = e => { if (e.target.id !== 'x9-comp') return; S.comp = +e.target.value; paint(api); readout(api); card1(api); document.getElementById('x9-comp')?.focus(); };
  api.A.onchange = null;
}
const C2 = {tab: 'edge'};
function card2(api) {
  let body;
  if (C2.tab === 'edge') {
    const mm = leadMM(), L = mm * NH_MM, f = fRing(mm), h = H(f);
    body = `<div class="x9-g">${row('กราวด์', btns([['long', 'สายยาว'], ['spring', 'สปริงสั้น']], S.gnd, 'g'))}${row('สโคป', btns([[100e6, '100 MHz'], [200e6, '200 MHz']], S.bw, 'bw'))}${row('BW limit', btns([[0, 'ปิด'], [1, '20 MHz']], +S.bwl, 'bl'))}</div>
      ${S.gnd === 'long' ? `<label class="x9-sl"><span>สายยาว</span><input id="x9-len" type="range" min="30" max="200" step="10" value="${S.lead}"><b>${S.lead / 10} ซม.</b></label>` : ''}
      <div class="x9-band"><div>สาย ${mm} มม. มีค่าเหนี่ยวนำราว ${mm} × 1 nH = <b>${mm} nH</b></div>
      <div>สั่นที่ f = 1 ÷ (2π√(L × ${CTIP * 1e12} pF)) = <b>${fHz(f)}</b> หนึ่งรอบ ${fT(1 / f)}</div>
      <div>สโคปรับความถี่นี้ได้ ${(h * 100).toFixed(0)}% ${h > .5 ? api.res('เห็นการสั่นชัด', 'bad') : h > .15 ? api.res('เห็นจาง ๆ', 'may') : api.res('แทบไม่เห็น', 'ok')}</div></div>
      <p class="defnote">ถ้าย่อสายกราวด์แล้วการสั่นเปลี่ยน <b>แปลว่าการสั่นมาจากสายกราวด์</b> ไม่ได้มาจากบอร์ด</p>`;
  } else {
    body = `<div class="x9-g">${row('กราวด์', btns([['long', 'สายยาว 15 ซม.'], ['spring', 'สปริงสั้น']], S.gnd, 'g'))}${row('BW limit', btns([[0, 'ปิด'], [1, '20 MHz']], +S.bwl, 'bl'))}</div>
      <div class="x9-band"><div>ripple จริงที่ C40 คือ <b>${fV(S.rip)}</b> (ตัวอย่าง)</div><div>สโคปวัดได้ <b>${fV(MS?.pp)}</b> ${MS?.pp != null ? (Math.abs(MS.pp - S.rip) / S.rip < .15 ? api.res('ใกล้ค่าจริง', 'ok') : api.res(`เกินจริง ${((MS.pp / S.rip - 1) * 100).toFixed(0)}%`, 'bad')) : ''}</div></div>
      <p class="defnote">ตั้ง AC coupling โพรบ 1x และจิ้มที่ C40 ไว้แล้ว สายกราวด์ยาวเก็บสัญญาณรบกวนจากวงจรสวิตชิ่งเหมือนเสาอากาศ ค่า ripple ที่อ่านได้จึงสูงเกินจริง</p>`;
  }
  api.cardA('สายกราวด์ยาวทำให้ขอบสั่น', 'สายยาวราว 1 nH ต่อมม. (ค่าประมาณ)', `<div class="tabs">${btns([['edge', 'ขอบสัญญาณ'], ['rip', 'ripple ราง 12 V']], C2.tab, 't')}</div>${body}`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) { C2.tab = d.t; setView2(api); }
    if (d.bw) S.bw = +d.bw; if (d.bl) S.bwl = d.bl === '1';
    if (d.g) { S.gnd = d.g; quiet(placeView2(api, 600).then(() => redraw(api, card2))); return; }
    redraw(api, card2);
  };
  api.A.oninput = e => { if (e.target.id !== 'x9-len') return; S.lead = +e.target.value; paint(api); readout(api); card2(api); document.getElementById('x9-len')?.focus(); };
  api.A.onchange = null;
}
function setView2(api) {
  if (C2.tab === 'rip') { S.view = 'rip'; S.cpl = 'AC'; S.probeX = S.chX = 1; } else { S.view = 'ring'; S.probeX = S.chX = 10; }
  quiet(placeView2(api, 0));
}
function placeView2(api, ms) {
  const rip = S.view === 'rip';
  return S.gnd === 'spring' ? probeTo(api, rip ? 'cap' : 'tp', rip ? 'capg' : 'tpg', 'spring', ms) : probeTo(api, rip ? 'cap' : 'tp', 'post', 'long', ms);
}
const C3 = {clip: 'gnd', con: [], dis: [], tried: false};
const CON = ['เสียบโพรบเข้าสโคป', 'หนีบปากคีบกราวด์', 'แตะปลายโพรบ'], DIS = ['ยกปลายโพรบออก', 'ปลดปากคีบกราวด์'];
function card3(api) {
  const ok = S.diff || C3.clip === 'gnd';
  const seq = (arr, want, key, lab) => `<div class="x9-g">${row(lab, [2, 0, 1].filter(i => i < want.length).map(i => `<button data-${key}="${i}" aria-pressed="${arr.includes(i)}">${arr.includes(i) ? arr.indexOf(i) + 1 + '. ' : ''}${want[i]}</button>`).join(''))}</div>`;
  const chk = (arr, want) => arr.length < want.length ? '' : arr.every((v, i) => v === i) ? api.res('ลำดับถูก', 'ok') : api.res('ลำดับผิด', 'bad');
  api.cardA('กราวด์สโคปต่อถึงสายดิน', 'สโคปตั้งโต๊ะเสียบปลั๊กที่มีขาดิน', `<div class="x9-g">${row('โพรบ', btns([[0, 'โพรบธรรมดา'], [1, 'โพรบ differential']], +S.diff, 'df'))}${row(S.diff ? 'ปลายลบหนีบที่' : 'ปากคีบกราวด์', btns([['gnd', 'GND ของบอร์ด'], ['v12', 'ราง 12 V']], C3.clip, 'cl'))}</div>
    <div class="defs" style="padding-top:0"><button data-try="1">ลองหนีบ</button></div>
    ${C3.tried ? `<p class="defnote">${ok ? api.res('ปลอดภัย', 'ok') + (S.diff ? ' โพรบ differential ลบสัญญาณสองปลายกันเอง และไม่มีปากไหนต่อลงดิน จึงหนีบจุดที่ไม่ใช่กราวด์ได้' : ' ปากคีบหนีบที่ GND ซึ่งเป็นจุดเดียวที่หนีบได้') : api.res('ลัดลงดิน', 'bad') + ' ปากคีบกราวด์ต่อถึงดินผ่านสายไฟของสโคป <b>ราง 12 V จึงถูกลัดลงดินผ่านสโคป</b> และเกิดประกาย'}</p>` : ''}
    <p class="defnote">กดตามลำดับที่ถูก ตอนต่อ ${chk(C3.con, CON)} และตอนถอด ${chk(C3.dis, DIS)}</p>
    ${seq(C3.con, CON, 'cn', 'ตอนต่อ')}${seq(C3.dis, DIS, 'ds', 'ตอนถอด')}<div class="defs" style="padding-top:0"><button data-clr="1">เริ่มลำดับใหม่</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.df) { S.diff = d.df === '1'; C3.tried = false; }
    if (d.cl) { C3.clip = d.cl; C3.tried = false; }
    if (d.cn && !C3.con.includes(+d.cn)) C3.con.push(+d.cn);
    if (d.ds && !C3.dis.includes(+d.ds)) C3.dis.push(+d.ds);
    if (d.clr) { C3.con = []; C3.dis = []; }
    if (d.try) { tryClip(api).catch(() => {}); return; }
    S.dead = false; paint(api); readout(api); card3(api);
  };
  api.A.oninput = api.A.onchange = null;
}
async function tryClip(api) {
  S.dead = false; paint(api);
  await probeTo(api, 'tp', C3.clip === 'v12' ? 'v12' : 'post', 'long', 800);
  C3.tried = true;
  if (!S.diff && C3.clip === 'v12') {
    S.dead = true; S.why = 'ปากคีบกราวด์หนีบราง 12 V ซึ่งต่อถึงดินผ่านสายไฟของสโคป รางจึงถูกลัดลงดิน';
    quiet(spark(api, SPOT().v12, 2200)); card3(api); paint(api); readout(api); await earthFlow(api, 4000);
  } else { paint(api); readout(api); card3(api); }
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab: ripple on the 12 V rail ---------- */
const LB = {pt: 'cap', g: 'long', px: 10, cpl: 'DC', bwl: false, R: .03, ans: null, last: null};
const LIM = .050;
function labApply() { Object.assign(S, {view: 'rip', gnd: LB.g === 'spring' ? 'spring' : 'long', lead: 150, probeX: LB.px, chX: LB.px, cpl: LB.cpl, bwl: LB.bwl, bw: 200e6, rip: LB.R, diff: false, comp: 0}); }
function labIssues(c) {
  const w = [];
  if (c.g === 'long12') w.push('ปากคีบกราวด์หนีบราง 12 V <b>รางจึงถูกลัดลงดินผ่านสโคป</b> ปากคีบกราวด์หนีบได้เฉพาะ GND');
  if (c.pt === 'pin5') w.push('จิ้มขา VIN ของชิปที่ขาเรียงถี่ <b>ปลายเข็มลื่นนิดเดียวก็ลัดสองขา</b> ripple ต้องวัดที่ตัวเก็บประจุขาออก C40');
  if (c.cpl === 'DC') w.push('ตั้ง DC coupling ที่ 10 mV ต่อช่อง ไฟ 12 V จึงพาเส้น<b>ล้นจอ</b> ต้องตั้ง AC coupling');
  if (c.g === 'long') w.push('สายกราวด์ยาวเก็บสัญญาณรบกวนจากวงจรสวิตชิ่ง<b>เหมือนเสาอากาศ</b> ต้องใช้สปริงสั้นข้าง C40');
  if (!c.bwl) w.push('ไม่ได้เปิด bandwidth limit 20 MHz <b>หนามความถี่สูงจึงเข้ามาในค่า Vpp</b>');
  if (c.px === 10) w.push('โพรบ 10x หาร ripple ไม่กี่ mV <b>จนจมในสัญญาณรบกวนของสโคป</b> Tektronix แนะนำ 1x หรือ 2x สำหรับงานนี้');
  return w;
}
function labCard(api) {
  api.cardA('ใบงาน: วัด ripple ราง 12 V', `เกณฑ์ไม่เกิน ${LIM * 1e3} mVpp ตัวอย่าง`, `<div class="x9-g">
    ${row('จุดจิ้ม', btns([['cap', 'C40 ตัวเก็บประจุขาออก'], ['pin5', 'ขา 5 (VIN) ของ U3']], LB.pt, 'pt'))}
    ${row('กราวด์', btns([['spring', 'สปริงสั้นที่ขา GND ของ C40'], ['long', 'สายยาว 15 ซม. หนีบ GND'], ['long12', 'สายยาว หนีบราง 12 V']], LB.g, 'g'))}
    ${row('โพรบ', btns([[1, '1x'], [10, '10x']], LB.px, 'px'))}${row('coupling', btns([['DC', 'DC'], ['AC', 'AC']], LB.cpl, 'cp'))}${row('BW limit', btns([[0, 'ปิด'], [1, '20 MHz']], +LB.bwl, 'bl'))}</div>
    <p class="defnote">ตั้งค่าแล้วกดปุ่ม <b>วัด ripple</b> ด้านล่าง อ่าน Vpp จากจอ แล้วตัดสินว่าบอร์ดผ่านเกณฑ์หรือไม่ สโคปตั้ง 10 mV ต่อช่องไว้แล้ว</p>
    ${LB.last ? `<div class="x9-band"><div>${LB.last.short ? 'วัดไม่ได้ เพราะเกิดการลัด' : LB.last.pp == null ? 'อ่าน Vpp ไม่ได้ เพราะเส้นล้นจอ' : `จออ่าน Vpp <b>${fV(LB.last.pp)}</b>`}</div></div>
    <div class="defs" style="padding-top:0">${btns([['pass', 'ตัดสินว่าผ่าน'], ['fail', 'ตัดสินว่าไม่ผ่าน'], ['setup', 'ยังตัดสินไม่ได้ ต้องตั้งใหม่']], LB.ans, 'ans')}</div>` : ''}`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ans) { LB.ans = d.ans; api.side(labSide(api)); labCard(api); return; }
    if (d.pt) LB.pt = d.pt; if (d.g) LB.g = d.g; if (d.px) LB.px = +d.px; if (d.cp) LB.cpl = d.cp; if (d.bl) LB.bwl = d.bl === '1';
    LB.last = null; LB.ans = null; S.dead = false; labApply(); paint(api); readout(api); labCard(api); api.side(labSide(api));
  };
  api.A.oninput = api.A.onchange = null;
}
function labSide(api) {
  if (!LB.ans) return `<div class="blk stepc"><h3><i>?</i>ripple ราง 12 V ผ่านเกณฑ์ไหม</h3><p>ใบงานตัวอย่างให้วัด ripple ของราง 12 V ที่ตัวเก็บประจุขาออก C40 เกณฑ์ไม่เกิน 50 mVpp ให้ตั้งโพรบและสโคปให้ได้ค่าจริงก่อน แล้วจึงตัดสิน</p></div>
    <div class="blk"><div class="kv"><div>จุดจิ้ม</div><div>ตัวเก็บประจุขาออก</div><div>กราวด์</div><div>สปริงสั้นข้างจุดนั้น หนีบได้เฉพาะ GND</div><div>สโคป</div><div>AC coupling และ BW limit 20 MHz ตามใบงาน</div><div>เทียบ</div><div>บอร์ดดีที่วัดวิธีเดียวกัน</div></div></div>`;
  const c = LB.last.cfg, w = labIssues(c), truth = LB.R <= LIM ? 'pass' : 'fail';
  const ok = w.length ? LB.ans === 'setup' : LB.ans === truth;
  const head = ok ? (w.length ? 'ถูกแล้ว ค่าจากการตั้งแบบนี้ยังเชื่อไม่ได้' : 'ตัดสินถูก') : w.length ? 'ยังตัดสินจากค่านี้ไม่ได้' : 'ผลตัดสินยังไม่ตรง';
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${head}</h3>
    <p>ripple จริงของบอร์ดแผ่นนี้คือ <b>${fV(LB.R)}</b> จึง${truth === 'pass' ? 'ผ่าน' : 'ไม่ผ่าน'}เกณฑ์ 50 mVpp${LB.last.pp != null ? ` ส่วนจออ่านได้ ${fV(LB.last.pp)} ${Math.abs(LB.last.pp - LB.R) / LB.R < .15 ? 'ซึ่งใกล้ค่าจริง' : `ซึ่ง${LB.last.pp > LB.R ? 'สูง' : 'ต่ำ'}กว่าค่าจริง ${Math.abs((LB.last.pp / LB.R - 1) * 100).toFixed(0)}%`}` : ''}</p></div>
    ${w.length ? `<div class="blk miss"><h4>ต้องแก้ก่อนวัดใหม่</h4><ul>${w.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p class="sample">เปลี่ยนการตั้งค่าแล้วกดวัดใหม่ได้ หรือออกจากแล็บแล้วเข้าใหม่เพื่อสุ่มบอร์ดแผ่นใหม่</p></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-9',
  title: 'จิ้มโพรบและหนีบคลิปบนบอร์ด',
  sub: 'ค่าที่เห็นบนจอดีได้เพียงเท่ากับวิธีจิ้มที่ปลายโพรบ เราจึงต้อง **เลือกหัวให้ถูก ตั้งโพรบให้ตรง และหนีบกราวด์ให้สั้นที่จุด GND** เพื่อให้ได้ค่าจริงและไม่ทำบอร์ดลัด',
  cap: 'บอร์ด ชื่อชิ้นส่วน สัญญาณ และขนาดสัญญาณรบกวนในภาพเป็นแบบจำลองตัวอย่าง',
  alt: 'ออสซิลโลสโคปต่อโพรบไปที่บอร์ดซึ่งมีชิป U3 จุดทดสอบ TP5 ตัวเก็บประจุ C40 และหลัก GND กับ 12 V',
  view: [1040, 580],
  css: `
#scene .x9-face *{vector-effect:non-scaling-stroke}
#scene .x9-scr{fill:#0c1114;stroke:var(--fs);stroke-width:1.4}
#scene .x9-gd{stroke:#3f5661;stroke-width:1;stroke-dasharray:2 3}
#scene .x9-ax{stroke:#5a7380;stroke-width:1}
#scene .x9-w{fill:none;stroke:#f2c14e;stroke-width:2.2;stroke-linejoin:round}
#scene .x9-gm{fill:#f2c14e}
#scene .x9-strip{fill:#2b363c}
#scene text.x9-lt{font:600 14px var(--mono);fill:#e8ecef}
#scene text.x9-lt .x9-y{fill:#f2c14e}#scene text.x9-lt .x9-bad{fill:#ff8a8a}
#scene text.x9-ms{font:600 14px var(--mono);fill:#e8ecef}
#scene text.x9-pl{font:600 13px var(--mono);fill:var(--ink)}#scene text.x9-kl{font-size:10.5px}#scene text.x9-bl{font-size:11px}
#scene text.x9-bw{font:700 13px var(--mono);fill:var(--ink2)}
#scene .x9-kb{fill:var(--ft);stroke:var(--fs);stroke-width:1.6}
#scene .x9-kp{stroke:var(--fs);stroke-width:2.6;stroke-linecap:round}
#scene .x9-btn{fill:var(--bsoft);stroke:var(--fs);stroke-width:1.2}#scene .x9-btn.on{fill:var(--y)}
#scene .x9-chb{fill:#f2c14e;stroke:var(--fs);stroke-width:1.2}
#scene .x9-bnc{fill:#c9b26a;stroke:var(--fs);stroke-width:1.4}
#scene .x9-cal{fill:#d0d4d8;stroke:var(--fs);stroke-width:1.2}
#scene .x9-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x9-hl.on{opacity:1}
#scene .x9-pcb{fill:#1f6b3a;stroke:#0f4423;stroke-width:1.2}
#scene .x9-body.ft{fill:#dfe2e5}#scene .x9-body.fl{fill:#c9cdd1}#scene .x9-body.fr{fill:#b4b9be}
#scene text.x9-silk{font:600 12.5px var(--mono);fill:#f4f4f0;paint-order:stroke;stroke:#0f2a1a;stroke-width:3.5px;stroke-linejoin:round}
#scene .x9-p1{fill:#8a8f95}
#scene .x9-bncr{fill:none;stroke:#f2c14e;stroke-width:2}
#scene .x9-pn2{fill:#1c1f22;stroke:#000;stroke-width:1}#scene .x9-pc{fill:#1c1f22}
#scene .x9-tipm{stroke:#c9ccd1;stroke-width:2.4}#scene .x9-tipb{fill:#c8743f;stroke:#5a2e10}#scene .x9-tipk{fill:#1c1f22;stroke:#000}
#scene .x9-hook{fill:none;stroke:#c9ccd1;stroke-width:2.6}
#scene .x9-gb{fill:#d23a3a;stroke:#7a1010}#scene .x9-gj{fill:#c9ccd1;stroke:#6a6f76}
#scene .x9-wire{stroke:#d23a3a;stroke-width:3.4;stroke-linecap:round}
#scene .x9-cpjaw{fill:none;stroke:#1c1f22;stroke-width:6}#scene .x9-cpbody{fill:#2f3439;stroke:#000}
#scene #x9-cpb{transition:opacity .3s}
#scene .x9-rgl{fill:none;stroke:var(--y);stroke-width:3.4}
#scene .x9-dot.sig{fill:#f2c14e;stroke:#8a6200}
#scene .x9-ic{fill:#1d2433;stroke:#0d1018}
#scene .x9-pin{fill:#c9ccd1;stroke:#6a6f76}
#scene .x9-pad{fill:#d9b44a;stroke:#8a6a10}
#scene .x9-cap{fill:#c8a77a;stroke:#6b5530}#scene .x9-met{fill:#c9ccd1;stroke:#555}
#scene .x9-gp{fill:#222;stroke:#000}#scene .x9-vp{fill:#d23a3a;stroke:#7a1010}
#scene .x9-cu{fill:none;stroke:#7fc79a;stroke-width:3;stroke-linejoin:round;opacity:.8}
#scene .x9-cab{fill:none;stroke:#1c1f22;stroke-width:3.6;stroke-linecap:round}
#scene .x9-gl{fill:none;stroke:#222;stroke-width:2}#scene .x9-gl.x9-spr{stroke:#8a8f95;stroke-width:2.2}
#scene .x9-cord{fill:none;stroke:#2f3439;stroke-width:3.4;stroke-linecap:round}
#scene .x9-earth{stroke:#2e8b57;stroke-width:3;fill:none}
#scene .x9-sock{fill:#f4f1ea;stroke:var(--fs);stroke-width:1.2}
#scene .x9-pb{fill:#c8743f;stroke:#5a2e10;stroke-width:1.4}
#scene #x9-probe.x9-dif .x9-pb{fill:#b9d0f2}
#scene .x9-ring{fill:#1c1f22;stroke:#000;stroke-width:1}
#scene .x9-swb{fill:#f4f1ea;stroke:#5a2e10;stroke-width:1}
#scene text.x9-sw{font:700 10px var(--mono);fill:#1c1f22}
#scene .x9-clip{fill:#222;stroke:var(--fs);stroke-width:1}
#scene .x9-dot{fill:var(--r);stroke:#7a1010;opacity:0}
#scene .x9-spk{fill:#ffd54a;stroke:#d23a3a;stroke-width:2}
#scene #x9-spk{opacity:0}
#scene text.x9-pn{font:600 10.5px var(--mono);fill:#e8ecef}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .sbw{font:600 12.5px var(--sans);fill:#fff}#scene .x9-halo{font-weight:600;paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x9-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x9-ro div{padding:7px 0;border-bottom:1px dashed var(--line2)}
.x9-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x9-ro small{color:var(--ink2);font-size:12.5px}
.x9-warn{color:var(--r)}
.x9-sl{display:grid;grid-template-columns:86px 1fr 70px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x9-sl input{accent-color:var(--blue);width:100%}.x9-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x9-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:6px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x9-g .defs{padding:6px 16px 6px 10px}
.x9-band{margin:0 16px 12px;padding:10px 12px;background:var(--soft);border:1px solid var(--line2);font-size:14px;display:grid;gap:4px}
`,
  steps: [
    {t: 'เลือกหัวให้ตรงงาน และจิ้มให้โดนจุดเดียว',
      p: 'หัวจิ้มแต่ละแบบเหมาะกับงานต่างกัน **ปลายเข็ม** ใช้แตะแล้วยก **ตะขอ** ใช้เกี่ยวค้างไว้ **ปากจระเข้** ใช้กับสายหรือขั้วใหญ่เท่านั้น ส่วนการจิ้มบนบอร์ดให้เลือก `test pad` หรือปลายชิ้นส่วน เพราะขาชิปเรียงถี่ ปลายเข็มลื่นนิดเดียวก็ลัดสองขา',
      say: ['โพรบคือสายที่พาสัญญาณจากจุดบนบอร์ดเข้าเครื่องวัด และหัวของมันมีหลายแบบให้เลือกตามงาน',
        'ปลายเข็มใช้แตะดูแป๊บเดียวแล้วยกออก ถ้าต้องค้างไว้ระหว่างปรับวงจร ให้ใช้ตะขอเกี่ยวขาหรือจุดทดสอบไว้',
        'ปากจระเข้ปากกว้างและหลุดง่าย จึงใช้กับสายหรือขั้วใหญ่เท่านั้น และห้ามหนีบขาชิป',
        'ดูภาพ ตอนนี้ปลายเข็มแตะ TP5 ซึ่งเป็นแผ่นทองแดงโล่งที่ทำไว้ให้จิ้ม จอจึงเห็นสัญญาณนาฬิกาสูง 3.3 โวลต์',
        'TP5 ต่ออยู่บนเส้นเดียวกับขา 8 ของชิป U3 ต่อไปเราจะลองย้ายไปจิ้มที่ขา 8 โดยตรง',
        'ขาชิปแบบนี้เรียงถี่ ช่องว่างระหว่างขาแคบพอ ๆ กับตัวขาเอง ปลายเข็มลื่นไปนิดเดียวก็แตะขา 7 ด้วย',
        'เมื่อสองขาลัดกัน สัญญาณบนจอก็หายไป และวงจรอาจเสียหายได้',
        'สิ่งที่ต้องจำคือ ให้จิ้ม test pad หรือปลายชิ้นส่วนเสมอ โรงงานทั่วไปมักให้หนีบคลิปตอนปิดไฟ ส่วนจุดไหนจิ้มตอนมีไฟได้ให้ถามพี่ที่หน้างาน'],
      photos: [{f: 'test_pad.jpg', t: 'วงแดงคือ test pad แผ่นกลมโล่งที่ไม่มีชิ้นวางอยู่ ใช้จิ้มแทนขาชิปที่เรียงถี่ด้านบนขวาของภาพ'}, {f: 'alligator_clips.jpg', t: 'ปากจระเข้มีปลอกยางแดงดำหุ้มและปากโลหะมีฟันกว้าง จึงเหมาะกับสายหรือขั้วใหญ่ ไม่ใช่ขาชิป'}],
      kv: [['ปลายเข็ม', 'แตะดูแป๊บเดียวแล้วยกออก'], ['ตะขอ', 'เกี่ยวค้างไว้ระหว่างปรับวงจร'], ['ปากจระเข้', 'ใช้กับสายหรือขั้วใหญ่เท่านั้น'], ['คลิปชิป', 'คร่อมขาชิปทั้งแถว ใช้เมื่อใบงานบอก'], ['Kelvin clip', 'แยกสาย force กับ sense ไว้คนละปาก ใช้วัด 4 สาย'], ['banana และ BNC', 'banana เสียบมิเตอร์และแหล่งจ่าย ส่วน BNC บิดล็อกที่สโคป']],
      mis: ['หนีบ **ปากจระเข้ที่ขาชิป** ซึ่งปากกว้างและหลุดง่าย', 'จิ้มขาชิปที่เรียงถี่ ทั้งที่มี `test pad` บนเส้นเดียวกันให้จิ้มได้ ปลายเข็มลื่นนิดเดียวก็ **ลัดสองขา**'],
      q: {q: 'ต้องดูสัญญาณค้างไว้ขณะปรับวงจร ควรใช้หัวแบบไหน', o: ['ปลายเข็ม', 'ตะขอเกี่ยวขาหรือ test point', 'ปากจระเข้หนีบขาชิป'], a: 1, w: 'ตะขอเกี่ยวค้างไว้ได้ มือจึงว่างไปปรับวงจร ส่วนปลายเข็มเหมาะกับแตะแล้วยก และปากจระเข้ห้ามหนีบขาชิป'}},
    {t: '1x กับ 10x และการชดเชยโพรบ',
      p: 'โพรบ `10x` หารสัญญาณสิบเท่า มีความต้านทานเข้าราว 10 MΩ และตัวเก็บประจุที่ปลายราว 8–13 pF จึง **รบกวนวงจรน้อย** และใช้เป็นค่าตั้งต้น ส่วน `1x` ราว 1 MΩ กับ 100 pF และรับความถี่ได้ราว 15 MHz สวิตช์ที่ด้ามกับเมนูช่องของสโคป **ต้องตรงกัน** และโพรบ 10x ต้อง **ชดเชย** ที่ขั้ว `CAL` ทุกครั้งที่เสียบเข้าช่องใหม่',
      say: ['โพรบสโคปส่วนใหญ่มีสวิตช์บนด้าม ให้เลือกระหว่าง 1x กับ 10x',
        'โหมด 10x หารสัญญาณลงสิบเท่าก่อนเข้าสโคป และมีความต้านทานเข้าราว 10 เมกะโอห์ม จึงรบกวนวงจรน้อย',
        'ตัวเก็บประจุที่ปลายโพรบก็สำคัญ ที่ความถี่ 5 เมกะเฮิรตซ์ โพรบ 10x ราว 10 พิโคฟารัดมีค่าต้านไฟสลับราว 3.2 กิโลโอห์ม ส่วนโพรบ 1x ราว 100 พิโคฟารัดเหลือเพียงราว 320 โอห์ม',
        'ดูจอ เมื่อสลับเป็น 1x ขอบสัญญาณช้าลงจนมน เพราะโพรบ 1x มักรับความถี่ได้แค่ราว 15 เมกะเฮิรตซ์',
        'สวิตช์ที่ด้ามกับเมนูช่องของสโคปต้องตรงกัน ถ้าด้ามเป็น 10x แต่เมนูตั้ง 1x จอจะอ่าน 3.3 โวลต์เป็น 0.33 โวลต์ ซึ่งผิดไปสิบเท่า',
        'โพรบ 10x ต้องชดเชยก่อนใช้ โดยแตะขั้ว CAL ของสโคป ซึ่งปล่อยคลื่นสี่เหลี่ยมออกมาให้ดู',
        'ถ้ามุมคลื่นพุ่งขึ้นแปลว่าชดเชยเกิน ถ้ามุมมนแปลว่าชดเชยขาด ให้ไขสกรูเล็กบนโพรบจนยอดแบน',
        'สิ่งที่ต้องจำคือ ใช้ 10x เป็นค่าตั้งต้น ตั้งเมนูให้ตรงกับด้าม และชดเชยทุกครั้งที่เสียบโพรบเข้าช่องใหม่'],
      photos: [{f: 'scope_probe_x1x10.jpg', t: 'สวิตช์เลื่อน X1 กับ X10 อยู่บนด้ามสีส้ม ปลายเข็มอยู่ด้านซ้าย และหัว BNC อยู่สุดปลายสายอีกด้าน'}, {f: 'scr_scope_digital.jpg', t: 'แถบด้านขวาของจอเขียน CH1 1X และ CH2 100X ค่านี้ต้องตั้งให้ตรงกับสวิตช์บนด้ามโพรบ'}],
      kv: [['10x', 'ราว 10 MΩ ปลายราว 8–13 pF รบกวนวงจรน้อย'], ['1x', 'ราว 1 MΩ ปลายราว 100 pF รับได้ราว 15 MHz'], ['Xc', 'ค่าต้านไฟสลับของตัวเก็บประจุ = 1 ÷ (2π × f × C)'], ['มุมพุ่ง', 'ชดเชยเกิน'], ['มุมมน', 'ชดเชยขาด'], ['ยอดแบน', 'พร้อมใช้']],
      mis: ['สวิตช์ที่ด้ามเป็น 10x แต่เมนูช่องตั้ง 1x **ตัวเลขทุกค่าจึงผิดสิบเท่า**', 'เสียบโพรบเข้าช่องใหม่แล้ว **ไม่ได้ชดเชย** ขอบและแอมพลิจูดจึงเพี้ยน'],
      q: {q: 'สวิตช์ที่ด้ามเป็น x10 แต่เมนูช่องตั้ง 1x จุดที่มีจริง 3.3 V จอจะแสดงเท่าไร', o: ['0.33 V', '3.3 V', '33 V'], a: 0, w: 'โพรบหารสิบเท่าแล้ว แต่สโคปไม่ได้คูณกลับ จอจึงแสดง 3.3 ÷ 10 × 1 = 0.33 V'}},
    {t: 'สายกราวด์ยาวทำให้ขอบสั่น',
      p: 'สายกราวด์ของโพรบเป็นขดลวด ยิ่งยาวยิ่งมีค่าเหนี่ยวนำมาก ค่านี้รวมกับตัวเก็บประจุที่ปลายโพรบจนขอบเร็ว **สั่น** (`ringing`) สาย 15 ซม. สั่นราว 140 MHz สโคป 100 MHz อาจไม่เห็น แต่สโคป 200 MHz เห็นชัด ถ้า **ย่อสายแล้วการสั่นเปลี่ยน แปลว่ามาจากสายกราวด์** งานวัด `ripple` จึงใช้สปริงสั้นที่ตัวเก็บประจุขาออก',
      say: ['สายกราวด์ของโพรบเป็นขดลวดเส้นหนึ่ง และยิ่งยาวก็ยิ่งมีค่าเหนี่ยวนำมาก',
        'ค่าเหนี่ยวนำของสายกับตัวเก็บประจุที่ปลายโพรบรวมกันเป็นวงจรที่สั่นได้ เมื่อขอบสัญญาณขึ้นเร็ว มันจึงสั่นต่ออีกหลายรอบ เรียกว่า ringing',
        'สายยาว 15 เซนติเมตรมีค่าเหนี่ยวนำราว 150 นาโนเฮนรี เมื่อรวมกับปลายโพรบราว 8.6 พิโคฟารัด จะสั่นที่ราว 140 เมกะเฮิรตซ์ หนึ่งรอบยาวราว 7 นาโนวินาที',
        'ดูจอ สโคป 100 เมกะเฮิรตซ์กรองการสั่นนี้จนเห็นเพียงจาง ๆ แต่พอเป็นสโคป 200 เมกะเฮิรตซ์ การสั่นก็เห็นชัด',
        'พอเปลี่ยนเป็นสปริงกราวด์สั้นราว 1 เซนติเมตร การสั่นย้ายไปสูงกว่า 400 เมกะเฮิรตซ์ และเล็กจนแทบมองไม่เห็น',
        'วิธีเช็กคือ ถ้าย่อสายกราวด์แล้วการสั่นเปลี่ยน แปลว่าการสั่นมาจากสายกราวด์ ไม่ได้มาจากบอร์ด',
        'งานวัด ripple บนรางไฟก็ใช้หลักเดียวกัน คือจิ้มที่ตัวเก็บประจุขาออก ใช้สปริงกราวด์สั้น ตั้ง AC coupling และเปิด bandwidth limit 20 เมกะเฮิรตซ์ตามใบงาน',
        'สิ่งที่ต้องจำคือ สายกราวด์ยิ่งสั้นยิ่งดี เพราะสายยาวทั้งทำให้ขอบสั่น และเก็บสัญญาณรบกวนเหมือนเสาอากาศ'],
      photos: [{f: 'scope_probe_x1x10.jpg', t: 'สายกราวด์สีดำกับปากคีบสีดำที่ห้อยจากด้ามโพรบยาวหลายเซนติเมตร สายเส้นนี้คือขดลวดที่ทำให้ขอบสั่น'}],
      kv: [['ringing', 'ขอบสัญญาณสั่นต่อหลายรอบหลังขึ้นหรือลง'], ['สาย 15 ซม.', 'สั่นราว 140 MHz ตามตัวอย่างของ Tektronix'], ['f', '1 ÷ (2π√(L × C)) โดย L ราว 1 nH ต่อมม. (ค่าประมาณ)'], ['ripple', 'AC coupling, BW limit 20 MHz, จิ้มตัวเก็บประจุขาออก, สปริงสั้น']],
      mis: ['เห็นขอบสั่นแล้วโทษบอร์ด ทั้งที่ **ยังไม่ได้ลองย่อสายกราวด์**', 'วัด ripple ด้วยสายกราวด์ยาว ค่าที่อ่านได้จึง **สูงเกินจริง** จนบอร์ดดี fail'],
      q: {q: 'ย่อสายกราวด์จาก 15 ซม. เป็นสปริงสั้นแล้ว การสั่นที่ขอบหายไป แปลว่าอะไร', o: ['บอร์ดเสีย', 'การสั่นมาจากสายกราวด์ของโพรบ', 'สโคปเสีย'], a: 1, w: 'ถ้าย่อสายแล้วการสั่นเปลี่ยน แปลว่าการสั่นมาจากสายกราวด์ ไม่ได้มาจากบอร์ด'}},
    {t: 'กราวด์สโคปต่อถึงสายดิน',
      p: 'สโคปตั้งโต๊ะเสียบปลั๊กที่มีขาดิน ปากคีบกราวด์ของโพรบจึง **ต่อถึงสายดินผ่านสายไฟสโคป** และหนีบได้เฉพาะ GND ถ้าต้องวัดจุดที่ไม่ใช่กราวด์ ให้ใช้โพรบ `differential` **ห้ามตัดขาดินของปลั๊กสโคป** ตอนต่อให้เสียบโพรบ หนีบกราวด์ แล้วค่อยแตะปลาย ตอนถอดให้ยกปลายก่อนแล้วค่อยปลดกราวด์',
      say: ['สโคปตั้งโต๊ะเสียบปลั๊กที่มีขาดิน และปากคีบกราวด์ของโพรบต่อถึงสายดินนั้นผ่านตัวสโคป',
        'ดูจุดสีแดงที่วิ่งจากปากคีบ ผ่านสายโพรบ เข้าตัวสโคป แล้วลงดินทางสายไฟ นี่คือทางที่ปากคีบกราวด์ต่ออยู่เสมอ',
        'ปากคีบกราวด์จึงหนีบได้เฉพาะจุด GND ของบอร์ดเท่านั้น',
        'ถ้าหนีบที่ราง 12 โวลต์ ไฟจากรางจะวิ่งผ่านสายกราวด์ของโพรบลงดินผ่านสโคป รางนั้นจึงถูกลัดลงดินและเกิดประกาย',
        'ถ้าต้องวัดจุดที่ไม่ใช่กราวด์เทียบกัน ให้ใช้โพรบ differential ซึ่งลบสัญญาณสองปลายกันเอง และไม่มีปากไหนต่อลงดิน',
        'ห้ามตัดขาดินของปลั๊กสโคปเพื่อให้ตัวเครื่องลอย เพราะตัวเครื่องอาจมีไฟดูดคนที่จับ',
        'ลำดับตอนต่อคือ เสียบโพรบเข้าสโคป หนีบกราวด์ แล้วค่อยแตะปลาย ส่วนตอนถอดให้ยกปลายออกก่อน แล้วค่อยปลดกราวด์',
        'ถ้าต้องวัดกระแส ให้ใช้ current probe คล้องรอบสายโดยไม่ต้องตัดวงจร สิ่งที่ต้องจำคือ ปากคีบกราวด์ของโพรบธรรมดาหนีบได้เฉพาะ GND'],
      photos: [{f: 'power_cord_c13.jpg', t: 'ปลั๊กสายไฟเครื่องมีสามขา ขากลมคือขาดิน ซึ่งต่อตัวสโคปและปากคีบกราวด์ของโพรบลงดิน ห้ามตัดทิ้ง'}],
      kv: [['ปากคีบกราวด์', 'ต่อถึงดินผ่านสายไฟสโคป หนีบได้เฉพาะ GND'], ['differential', 'ลบสองปลายกันเอง ไม่มีปากไหนต่อลงดิน'], ['ตอนต่อ', 'เสียบโพรบเข้าสโคป หนีบกราวด์ แล้วแตะปลาย'], ['ตอนถอด', 'ยกปลายก่อน แล้วปลดกราวด์'], ['current probe', 'คล้องรอบสาย แบบ AC ใช้หลักหม้อแปลง แบบ AC/DC ใช้ Hall effect และต้องจ่ายไฟให้โพรบ']],
      mis: ['หนีบปากคีบกราวด์ที่ **จุดที่ไม่ใช่ GND** รางนั้นจึงลัดลงดินผ่านสโคป', '**ตัดขาดินของปลั๊กสโคป** เพื่อให้ลอย ซึ่งทำให้ตัวเครื่องอาจมีไฟดูด'],
      q: {q: 'ต้องวัดแรงดันคร่อมจุดสองจุดที่ไม่มีจุดไหนเป็น GND ควรทำอย่างไร', o: ['หนีบปากคีบกราวด์ที่จุดหนึ่งแล้วจิ้มอีกจุด', 'ใช้โพรบ differential', 'ตัดขาดินปลั๊กสโคปให้ลอย'], a: 1, w: 'ปากคีบกราวด์ของโพรบธรรมดาต่อถึงดิน หนีบจุดที่ไม่ใช่ GND จะลัดลงดิน โพรบ differential ไม่มีปากไหนต่อลงดิน'}}
  ],
  draw(api) {
    I = api.iso(K, 110, 196);
    const {box, text, P} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    F = (u, v) => P(u, FY, FZ - v);
    const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
    let s = I.grid(-2, 16, -6, 6, 2);
    // wall socket with earth, power cord from the back of the scope
    s += I.poly([[6.7, -4.1, 0], [7.4, -4.1, 0], [7.4, -4.1, .9], [6.7, -4.1, .9]], 'x9-sock');
    const [ex, ey] = P(7.05, -4.1, 0);
    s += `<path class="x9-earth" d="M${ex} ${ey} v14 M${ex - 14} ${ey + 14} h28 M${ex - 9} ${ey + 20} h18 M${ex - 4} ${ey + 26} h8"/>` + text(7.05, -4.1, .9, 'ปลั๊กมีขาดิน', 'sb', -8);
    CORD = bez(P(7.5, .4, .5), P(8.3, .2, .2), P(7.3, -3.4, .1), P(7.05, -4.1, .4));
    s += `<path class="x9-cord" d="${dpath(CORD)}"/>`;
    // scope
    s += box(0, 0, 0, 7.5, 2, 5, 'x9-body') + box(.3, 2, 0, .5, .15, .15) + box(6.7, 2, 0, .5, .15, .15);
    const [ox, oy] = P(0, FY, FZ);
    let f = `<rect class="x9-scr" x=".3" y=".3" width="4.6" height="3.85" rx=".1"/><g transform="translate(.4 .38) scale(.55)">`;
    for (let i = 1; i < COLS; i++) f += `<line class="x9-gd" x1="${i}" y1="0" x2="${i}" y2="${ROWS}"/>`;
    for (let j = 1; j < ROWS; j++) f += `<line class="x9-gd" x1="0" y1="${j}" x2="${COLS}" y2="${j}"/>`;
    f += `<line class="x9-ax" x1="4" y1="0" x2="4" y2="${ROWS}"/><line class="x9-ax" x1="0" y1="3" x2="${COLS}" y2="3"/><g id="x9-tr"></g></g>`;
    f += txt(.48, .62, '', 'x9-ms', 'start', 'x9-ms');
    f += `<rect class="x9-strip" x=".4" y="3.72" width="4.4" height=".36"/>` + txt(.48, 3.98, '', 'x9-lt', 'start', 'x9-lb');
    f += `<rect class="x9-hl" id="x9-hscr" x=".22" y=".22" width="4.76" height="4.0"/><rect class="x9-hl" id="x9-hstrip" x=".34" y="3.66" width="4.52" height=".48"/>`;
    const kn = (x, y, lab) => `<circle class="x9-kb" cx="${x}" cy="${y}" r=".34"/><line class="x9-kp" x1="${x}" y1="${y}" x2="${x + .18}" y2="${y - .22}"/>` + txt(x, y + .62, lab, 'x9-pl x9-kl');
    const bt = (id, x, y, w, lab, cls = 'x9-btn', tid = '') => `<rect class="${cls}" id="${id}" x="${x}" y="${y}" width="${w}" height=".4" rx=".06"/>` + txt(x + w / 2, y + .28, lab, 'x9-pl x9-bl', 'middle', tid);
    f += txt(7.25, .5, '200 MHz', 'x9-bw', 'end', 'x9-bwt');
    f += kn(5.65, 1.05, 'VOLTS/DIV') + kn(6.8, 1.05, 'TIME/DIV');
    f += bt('x9-bch', 5.15, 2.05, 1.0, 'CH1 10X', 'x9-chb', 'x9-ch') + bt('x9-bbw', 6.3, 2.05, 1.0, 'BW 20M') + bt('x9-bcp', 5.15, 2.6, 1.0, 'DC', 'x9-btn', 'x9-cp') + bt('x9-bau', 6.3, 2.6, 1.0, 'AUTO');
    f += `<circle class="x9-bncr" cx="5.65" cy="3.9" r=".38"/><circle class="x9-bnc" cx="5.65" cy="3.9" r=".3"/><circle class="x9-cal" cx="5.65" cy="3.9" r=".1"/>` + txt(5.65, 3.45, 'CH1', 'x9-pl');
    f += `<rect class="x9-cal" x="6.47" y="3.85" width=".16" height=".4"/><rect class="x9-cal" x="6.87" y="3.85" width=".16" height=".4"/>` + txt(6.75, 3.65, 'CAL ⏚', 'x9-pl');
    f += `<rect class="x9-hl" id="x9-hch" x="5.08" y="1.98" width="1.14" height=".54"/><rect class="x9-hl" id="x9-hbw" x="6.23" y="1.98" width="1.14" height=".54"/><rect class="x9-hl" id="x9-hcal" x="6.35" y="3.4" width=".8" height=".95"/><rect class="x9-hl" id="x9-hbwt" x="6.1" y=".2" width="1.2" height=".42"/>`;
    s += `<g class="x9-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>`;
    s += text(3.75, 0, 5, 'ออสซิลโลสโคป', 'nm', -12);
    // board
    s += box(8.5, -5, 0, 5.5, 4.5, .2).replace(/class="(ft|fl|fr) "/g, 'class="x9-pcb"');
    s += `<polyline class="x9-cu" points="${I.pts([[12.35, -4.0, .21], [11.7, -4.0, .21], [11.7, -2.75, .21], [9.85, -2.75, .21], [9.85, -3.05, .21]])}"/>`;
    s += `<polyline class="x9-cu" points="${I.pts([[10.6, -.9, .21], [11.6, -.9, .21], [11.6, -1.8, .21], [12.05, -1.8, .21]])}"/><polyline class="x9-cu" points="${I.pts([[12.85, -1.8, .21], [13.5, -1.8, .21], [13.5, -.6, .21], [9.0, -.6, .21], [9.0, -.9, .21]])}"/>`;
    s += box(9.6, -4.3, .2, 1.6, .9, .22, 'x9-ic');
    for (let k = 0; k < 4; k++) { const x = 9.75 + k * .4; s += box(x, -3.4, .2, .2, .32, .05, 'x9-pin') + box(x, -4.62, .2, .2, .32, .05, 'x9-pin'); }
    for (let k = 0; k < 4; k++) s += text(9.85 + k * .4, -2.95, .2, String(8 - k), 'x9-pn', 4);
    s += text(10.4, -3.85, .42, 'U3', 'sbw', 4) + `<circle class="x9-p1" cx="${P(9.8, -4.18, .42)[0].toFixed(1)}" cy="${P(9.8, -4.18, .42)[1].toFixed(1)}" r="2.6"/>`;
    s += box(12.35, -4.25, .2, .5, .5, .04, 'x9-pad') + text(12.6, -4.6, .2, 'TP5', 'x9-silk', -4);
    s += box(9.2, -2.4, .2, .9, .8, .35, 'x9-ic') + text(9.65, -2.0, .55, 'Q1', 'sbw', 4);
    s += box(12.0, -2.0, .2, .9, .4, .3, 'x9-cap') + box(12.0, -2.0, .2, .15, .4, .3, 'x9-met') + box(12.75, -2.0, .2, .15, .4, .3, 'x9-met') + text(12.45, -2.1, .55, 'C40', 'x9-silk', -6);
    s += box(8.9, -1.0, .2, .2, .2, .5, 'x9-gp') + text(8.55, -1.35, .7, 'GND', 'x9-silk', -8) + box(10.5, -1.0, .2, .2, .2, .5, 'x9-vp') + text(10.6, -.9, .7, '12 V', 'x9-silk', -8);
    s += text(13.2, -5, .2, 'บอร์ด', 'nm', -14);
    const hp = (id, x0, y0, x1, y1, z = .25) => `<polygon class="x9-hl" id="${id}" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    s += hp('x9-htp', 12.25, -4.35, 12.95, -3.65) + hp('x9-hpin', 9.65, -3.45, 10.45, -3.0) + hp('x9-hcap', 11.9, -2.1, 13.0, -1.5, .5) + hp('x9-hv12', 10.35, -1.15, 10.85, -.65, .7) + hp('x9-hgnd', 8.75, -1.15, 9.25, -.65, .7);
    // probe: cable, ground lead + clip, body with switch
    s += `<path class="x9-cab" id="x9-cab"/><path class="x9-gl" id="x9-gl"/><g id="x9-clip"><rect class="x9-clip" x="-5" y="-12" width="10" height="12" rx="2"/></g>`;
    s += `<g id="x9-probe"><polygon class="x9-pb" points="-7,-92 7,-92 6,-34 -6,-34"/><polygon class="x9-pn2" points="-4,-34 4,-34 3,-14 0,0 -3,-14"/><rect class="x9-ring" x="-8" y="-38" width="16" height="6" rx="2"/><rect class="x9-pc" x="-6" y="-104" width="12" height="13" rx="2"/><rect class="x9-swb" x="-10" y="-70" width="20" height="12" rx="2"/><text id="x9-sw" class="x9-sw" x="0" y="-60.5" text-anchor="middle">x10</text></g>`;
    s += `<g id="x9-spk"><polygon class="x9-spk" points="0,-16 4,-5 15,-7 6,1 11,12 0,5 -11,12 -6,1 -15,-7 -4,-5"/></g>`;
    // tip tray on the bench: needle, hook, alligator clip (what the teacher names in step 1)
    const at = (x, y, z, inner) => { const [a, b] = P(x, y, z); return `<g transform="translate(${a.toFixed(1)},${b.toFixed(1)})">${inner}</g>`; };
    s += at(9.0, .7, 0, `<line class="x9-tipm" x1="0" y1="0" x2="0" y2="-16"/><rect class="x9-tipb" x="-4.5" y="-50" width="9" height="34" rx="2"/><rect class="x9-hl" id="x9-hneedle" x="-14" y="-58" width="28" height="66"/>`) + I.text(9.0, .7, 0, 'ปลายเข็ม', 'sb', 22);
    s += at(10.2, .7, 0, `<path class="x9-hook" d="M0 -16 V-4 a5 5 0 0 0 10 0"/><rect class="x9-tipk" x="-4.5" y="-50" width="9" height="34" rx="2"/><rect class="x9-hl" id="x9-hhook" x="-14" y="-58" width="34" height="66"/>`) + I.text(10.2, .7, 0, 'ตะขอ', 'sb', 22);
    s += at(11.5, .7, 0, `<polygon class="x9-gj" points="8,-6 26,-11 27,-8 13,-4 27,-1 26,2 8,-1"/><polygon class="x9-gb" points="-22,-8 4,-11 10,-6 9,-1 4,2 -22,-1"/><rect class="x9-hl" id="x9-hgator" x="-28" y="-20" width="62" height="28"/>`) + I.text(11.5, .7, 0, 'ปากจระเข้', 'sb', 22);
    // current probe clamped round a wire from the 12 V post (shown in step 4)
    const [w0, w1] = [P(10.6, -.9, .7), P(14.9, -3.0, .9)], [cx0, cy0] = P(14.2, -2.66, .87);
    s += `<g id="x9-cpb" style="opacity:0"><line class="x9-wire" x1="${w0[0].toFixed(1)}" y1="${w0[1].toFixed(1)}" x2="${w1[0].toFixed(1)}" y2="${w1[1].toFixed(1)}"/><g transform="translate(${cx0.toFixed(1)},${cy0.toFixed(1)})"><rect class="x9-cpbody" x="-7" y="8" width="14" height="40" rx="3"/><ellipse class="x9-cpjaw" rx="11" ry="14"/></g>${I.text(14.2, -2.66, .87, 'current probe', 'sb x9-halo', -22)}</g>`;
    for (let k = 0; k < 6; k++) s += `<circle class="x9-dot" id="x9-d${k}" r="5"/>`;
    s += `<g id="x9-rg" style="opacity:0"><ellipse class="x9-rgl" rx="26" ry="15"/></g>`;
    return s;
  },
  init(api) { probeAt = SPOT().tp; probeTo(api, 'tp', 'post', 'long', 0); paint(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); api.q('#x9-spk').style.opacity = 0; api.q('#x9-cpb').style.opacity = 0; ring(api, null);
    CT++; PM++; Object.assign(SC, {dots: 'none', sw: true, fast: false}); api.q('#x9-sw').textContent = 'x10';
    Object.assign(S, {view: k === 2 ? 'ring' : 'clk', probeX: 10, chX: 10, comp: 0, gnd: 'long', lead: 150, bw: 200e6, bwl: false, cpl: 'DC', diff: false, dead: false, rip: .030, seed: 3});
    Object.assign(C0, {at: 'tp'}); Object.assign(C1, {at: 'tp', f: 5e6}); C2.tab = 'edge'; Object.assign(C3, {clip: 'gnd', tried: false, con: [], dis: []});
    probeTo(api, 'tp', 'post', 'long', 0);
    paint(api); readout(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // keeps the scene moving while the teacher talks: the beam sweeps the screen and the dots ride the path cue() chose
    const t0 = performance.now();
    do {
      const ms = SC.fast ? 1100 : 2000;
      await Promise.all([SC.sw ? sweep(api, 1500) : api.sleep(300), dots(api, SC.dots, ms)]);
      if (SC.sw) paint(api);
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); ring(api, null); api.chip(null); hl(api, null);
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [sx, sy] = I.P(2.2, FY, FZ), chip = (t, c) => api.chip(sx - 40, sy - 22, t, c);
    const bchip = (x, y, z, t, c) => { const [a, b] = I.P(x, y, z); api.chip(a - 70, b - 30, t, c); };
    const sp = SPOT(), top = () => [probeAt[0], probeAt[1] - 64], scr = I.P(1.3, FY, FZ - 2.1);
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x9-hcap'); ring(api, sp.cap); bchip(12.4, -1.8, 1.4, 'ripple ราง 12 V ที่ C40 เกณฑ์ 50 mV'); }
      if (i === 1) go(async () => { ring(api, null); hl(api, 'x9-hstrip'); chip('ตั้งต้น: 10x สายกราวด์ยาว DC ยังไม่เปิด BW limit', 'may'); await sweep(api, 1400); if (live()) paint(api); });
      if (i === 2) go(async () => { for (const [h, p, t] of [['x9-hcap', sp.cap, 'จุดจิ้ม'], ['x9-hgnd', sp.post, 'ชนิดกราวด์'], ['x9-hch', null, 'โพรบ 1x หรือ 10x'], ['x9-hstrip', null, 'coupling'], ['x9-hbw', null, 'bandwidth limit']]) { if (!live()) return; hl(api, h); ring(api, p); chip(t); await api.sleep(900); } });
      if (i === 3) { ring(api, null); hl(api, 'x9-hscr'); chip('ค่าจากการตั้งผิด: ยังตัดสินไม่ได้ ตั้งใหม่ก่อน', 'may'); }
      return;
    }
    if (k === 0) {
      SC.sw = true; SC.fast = false; SC.dots = S.dead ? 'none' : 'sig';
      if (i === 0) { hl(api, null); ring(api, top()); chip('โพรบพาสัญญาณจากบอร์ดเข้าสโคป'); }
      if (i === 1) go(async () => { ring(api, null); C0.task = 0; card0(api); hl(api, 'x9-hneedle'); bchip(12.6, -4, 1.6, 'ปลายเข็ม แตะแล้วยกออก'); await tap(api, 2, 1800); if (!live()) return; C0.task = 1; card0(api); hl(api, 'x9-hhook'); bchip(12.6, -4, 1.6, 'ค้างไว้นาน ๆ ใช้ตะขอเกี่ยว'); });
      if (i === 2) { C0.task = 2; card0(api); hl(api, 'x9-hgator'); bchip(12.6, -4, 1.6, 'ปากจระเข้: สายหรือขั้วใหญ่ ห้ามหนีบขาชิป', 'may'); }
      if (i === 3) go(async () => { S.dead = false; C0.at = 'tp'; hl(api, 'x9-htp'); ring(api, sp.tp); await probeTo(api, 'tp', 'post', 'long', 700); if (!live()) return; upd(api, card0); bchip(12.6, -4, 1.6, 'ปลายเข็มแตะ TP5 แผ่นโล่ง'); await api.sleep(1500); if (live()) { hl(api, 'x9-hscr'); chip(`จอเห็นนาฬิกา Max ${fV(MS?.mx)}`); } });
      if (i === 4) go(async () => { SC.dots = 'cu'; hl(api, 'x9-hpin'); ring(api, sp.tp); bchip(11.2, -3, 1.6, 'TP5 ต่อเส้นเดียวกับขา 8 ของ U3'); await api.sleep(1600); if (!live()) return; ring(api, sp.pin8); C0.at = 'pin8'; await probeTo(api, 'pin8', 'post', 'long'); if (!live()) return; card0(api); SC.dots = 'sig'; bchip(10, -3.2, 1.6, 'ย้ายไปจิ้มขา 8 ของ U3'); });
      if (i === 5) go(async () => { hl(api, 'x9-hpin'); if (probeSpot[0] !== 'pin8') await probeTo(api, 'pin8', 'post', 'long', 600); if (!live()) return; ring(api, [(sp.pin8[0] + sp.pin7[0]) / 2, (sp.pin8[1] + sp.pin7[1]) / 2]); bchip(10, -3.2, 1.6, 'ขาเรียงถี่ ช่องว่างแคบพอ ๆ กับตัวขา', 'may'); await api.sleep(1800); if (!live()) return; await slip(api, 'pin8', 'pin7'); });
      if (i === 6) go(async () => { S.dead = true; SC.dots = 'none'; S.why = 'ปลายเข็มลื่นจากขา 8 ไปแตะขา 7 สองขาจึงลัดกัน'; bchip(10, -3.2, 1.6, 'ลื่นไปแตะขา 7 สองขาลัดกัน', 'bad'); upd(api, card0); await spark(api, probeAt); if (live()) { hl(api, 'x9-hscr'); ring(api, scr); chip('สัญญาณบนจอหายไป', 'bad'); } });
      if (i === 7) go(async () => { S.dead = false; C0.at = 'tp'; hl(api, 'x9-htp'); ring(api, sp.tp); await probeTo(api, 'tp', 'post', 'long'); if (!live()) return; SC.dots = 'sig'; upd(api, card0); bchip(12.6, -4, 1.6, 'จิ้ม test pad หรือปลายชิ้นส่วนเสมอ'); });
    }
    if (k === 1) {
      SC.dots = 'sig'; SC.sw = i !== 6; SC.fast = false;
      if (i === 0) go(async () => { hl(api, null); ring(api, [probeAt[0], probeAt[1] - 64]); bchip(12.6, -4, 2.6, 'สวิตช์ x1 / x10 อยู่บนด้ามโพรบ'); const t = api.q('#x9-sw'); for (let n = 0; n < 4; n++) { await api.sleep(450); if (!live()) return; t.textContent = n % 2 ? 'x10' : 'x1'; } t.textContent = 'x' + S.probeX; });
      if (i === 1) { S.probeX = 10; S.chX = 10; upd(api, card1); ring(api, null); hl(api, 'x9-hscr'); chip('10x: หารสิบ ราว 10 MΩ รบกวนวงจรน้อย'); }
      if (i === 2) { C1.f = 5e6; card1(api); hl(api, null); ring(api, probeAt); bchip(12.6, -4, 1.6, '5 MHz: 10 pF ≈ 3.2 kΩ แต่ 100 pF ≈ 320 Ω', 'may'); }
      if (i === 3) { S.probeX = 1; S.chX = 1; upd(api, card1); ring(api, null); hl(api, 'x9-hscr'); chip('1x รับได้ราว 15 MHz ขอบจึงมน', 'may'); }
      if (i === 4) { S.probeX = 10; S.chX = 1; upd(api, card1); hl(api, 'x9-hch'); ring(api, [probeAt[0], probeAt[1] - 64]); chip('ด้าม x10 แต่เมนู 1x จออ่าน 0.33 V', 'bad'); }
      if (i === 5) go(async () => { S.chX = 10; C1.at = 'cal'; hl(api, 'x9-hcal'); ring(api, sp.cal); chip('แตะขั้ว CAL เพื่อชดเชย'); await probeTo(api, 'cal', 'calg', 'spring'); if (!live()) return; S.view = 'cal'; S.comp = .7; upd(api, card1); });
      if (i === 6) go(async () => {
        if (S.view !== 'cal') { S.chX = 10; S.probeX = 10; C1.at = 'cal'; S.view = 'cal'; await probeTo(api, 'cal', 'calg', 'spring', 500); }
        hl(api, 'x9-hscr'); ring(api, [probeAt[0], probeAt[1] - 50]); S.comp = .7; chip('มุมพุ่ง = ชดเชยเกิน', 'bad');
        await api.tween(2200, e => { if (live()) { S.comp = .7 - 1.2 * e; paint(api); } }); if (!live()) return; chip('มุมมน = ชดเชยขาด', 'may'); upd(api, card1);
        await api.tween(1800, e => { if (live()) { S.comp = -.5 * (1 - e); paint(api); } }); if (!live()) return; S.comp = 0; upd(api, card1); chip('ไขสกรูจนยอดแบน พร้อมใช้'); });
      if (i === 7) { S.comp = 0; if (S.view !== 'cal') { S.view = 'cal'; C1.at = 'cal'; quiet(probeTo(api, 'cal', 'calg', 'spring', 600)); } upd(api, card1); hl(api, 'x9-hch'); ring(api, null); chip('10x ตั้งต้น ตั้งเมนูให้ตรง ชดเชยทุกครั้งที่เสียบช่องใหม่'); }
    }
    if (k === 2) {
      SC.sw = true; SC.fast = false; SC.dots = i <= 2 ? 'lead' : 'sig';
      const mid = () => GLP[Math.floor(GLP.length / 2)];
      if (i === 0) { hl(api, 'x9-hgnd'); ring(api, mid()); bchip(9, -.9, 1.6, 'สายกราวด์ยาว 15 ซม. คือขดลวด'); }
      if (i === 1) { hl(api, 'x9-hscr'); ring(api, scr); chip('ขอบขึ้นเร็วแล้วสั่นต่อหลายรอบ', 'bad'); }
      if (i === 2) { hl(api, 'x9-hgnd'); ring(api, mid()); chip(`150 nH กับ 8.6 pF สั่น ${fHz(fRing(150))} คาบ ${fT(1 / fRing(150))}`); }
      if (i === 3) go(async () => { S.bw = 100e6; upd(api, card2); hl(api, 'x9-hbwt'); ring(api, null); chip('สโคป 100 MHz เห็นการสั่นจาง ๆ', 'may'); await api.sleep(2600); if (!live()) return; S.bw = 200e6; upd(api, card2); hl(api, 'x9-hscr'); chip('สโคป 200 MHz เห็นชัด', 'bad'); });
      if (i === 4) go(async () => { if (S.view !== 'ring') { C2.tab = 'edge'; setView2(api); } S.gnd = 'long'; hl(api, 'x9-htp'); ring(api, sp.tpg); bchip(12.6, -4, 1.6, 'ย่อสายกราวด์ลงเหลือสปริงสั้น'); await shorten(api, 'tp', 'tpg'); if (!live()) return; upd(api, card2); bchip(12.6, -4, 1.6, `สปริงสั้น สั่นที่ ${fHz(fRing(10))} แทบไม่เห็น`); });
      if (i === 5) go(async () => { hl(api, 'x9-hscr'); chip('ลองสลับสายยาวกับสปริงสั้น ดูการสั่นบนจอ'); for (const g of ['long', 'spring', 'long', 'spring']) { if (!live()) return; S.gnd = g; await placeView2(api, 700); if (!live()) return; upd(api, card2); await api.sleep(900); } if (live()) chip('ย่อสายแล้วการสั่นเปลี่ยน = มาจากสายกราวด์'); });
      if (i === 6) go(async () => { C2.tab = 'rip'; S.gnd = 'long'; S.bwl = false; setView2(api); upd(api, card2); hl(api, 'x9-hcap'); ring(api, sp.cap); await api.sleep(1200); if (!live()) return; chip(`ripple ด้วยสายยาว อ่านได้ ${fV(MS?.pp)}`, 'bad'); await api.sleep(1800); if (!live()) return; S.gnd = 'spring'; S.bwl = true; await placeView2(api, 800); if (!live()) return; upd(api, card2); hl(api, 'x9-hbw'); chip(`สปริงสั้น + AC + BW 20 MHz อ่านได้ ${fV(MS?.pp)}`); });
      if (i === 7) { hl(api, 'x9-hcap'); ring(api, probeAt); chip('สายกราวด์ยิ่งสั้นยิ่งดี'); }
    }
    if (k === 3) {
      SC.sw = true; SC.fast = false; SC.dots = 'earth';
      if (i === 0) { hl(api, 'x9-hgnd'); ring(api, I.P(7.05, -4.1, .5)); api.q('#x9-cpb').style.opacity = 0; bchip(7.05, -4.1, 1.2, 'ปลั๊กสโคปมีขาดิน'); }
      if (i === 1) go(async () => { hl(api, null); chip('ปากคีบกราวด์ → สายโพรบ → สโคป → สายไฟ → ดิน'); for (const p of [GLP.at(-1), CABP[Math.floor(CABP.length / 2)], I.P(5.65, FY, FZ - 3.9), CORD[Math.floor(CORD.length / 2)], I.P(7.05, -4.1, .5)]) { if (!live()) return; await ring(api, p, 650); await api.sleep(450); } });
      if (i === 2) { hl(api, 'x9-hgnd'); ring(api, sp.post); bchip(9, -.9, 1.6, 'หนีบได้เฉพาะ GND'); }
      if (i === 3) go(async () => { C3.clip = 'v12'; card3(api); hl(api, 'x9-hv12'); ring(api, sp.v12); await probeTo(api, 'tp', 'v12', 'long'); if (!live()) return; C3.tried = true; S.dead = true; SC.fast = true; S.why = 'ปากคีบกราวด์หนีบราง 12 V ซึ่งต่อถึงดินผ่านสายไฟของสโคป รางจึงถูกลัดลงดิน'; upd(api, card3); bchip(10.6, -.9, 1.6, 'หนีบ 12 V = ลัดลงดินผ่านสโคป', 'bad'); await spark(api, sp.v12, 2500); });
      if (i === 4) go(async () => { SC.dots = 'sig'; S.diff = true; S.dead = false; C3.clip = 'gnd'; C3.tried = true; hl(api, null); await probeTo(api, 'tp', 'post', 'long', 800); if (!live()) return; upd(api, card3); ring(api, [probeAt[0], probeAt[1] - 64]); chip('differential ไม่มีปากไหนต่อลงดิน'); });
      if (i === 5) { S.diff = false; upd(api, card3); ring(api, I.P(7.05, -4.1, .5)); bchip(7.05, -4.1, 1.2, 'ห้ามตัดขาดินของปลั๊กสโคป', 'bad'); }
      if (i === 6) go(async () => {
        S.diff = false; S.dead = false; C3.clip = 'gnd'; C3.tried = false; C3.con = []; C3.dis = []; card3(api); ring(api, null);
        const step = async (arr, j, t, f) => { if (!live()) throw 'stop'; arr.push(j); card3(api); chip(t); await f(); await api.sleep(500); };
        await step(C3.con, 0, CON[0], () => ring(api, I.P(5.65, FY, FZ - 3.9)));
        await step(C3.con, 1, CON[1], () => probeTo(api, 'tp', 'post', 'long', 700));
        await step(C3.con, 2, CON[2], () => tap(api, 1, 700));
        await step(C3.dis, 0, DIS[0], () => tap(api, .5, 500));
        await step(C3.dis, 1, DIS[1], () => ring(api, sp.post));
      });
      if (i === 7) { SC.dots = 'clamp'; hl(api, 'x9-hv12'); api.q('#x9-cpb').style.opacity = 1; ring(api, I.P(14.2, -2.66, .87)); paint(api); readout(api); bchip(13.6, -2.4, 1.9, 'current probe คล้องรอบสาย ไม่ต้องตัดวงจร'); }
    }
  },
  lab: {
    name: 'วัด ripple ราง 12 V ตามใบงาน', run: 'วัด ripple',
    photos: [{f: 'scr_scope_digital.jpg', t: 'แถบ CH2 ด้านขวาของจอเขียน AC คือ AC coupling แบบที่ใช้วัด ripple และปุ่ม Coupling อยู่ที่แถบล่างของจอ'}],
    say: ['ในแล็บนี้เราจะวัด ripple ของราง 12 โวลต์ แล้วตัดสินว่าไม่เกินเกณฑ์ 50 มิลลิโวลต์หรือไม่',
      'สโคปตั้งต้นมาแบบที่มักเจอบนโต๊ะ คือโพรบ 10x สายกราวด์ยาว DC coupling และยังไม่เปิด bandwidth limit',
      'ให้เลือกจุดจิ้ม ชนิดกราวด์ โพรบ coupling และ bandwidth limit แล้วกดวัด',
      'ถ้าค่าที่ได้มาจากการตั้งที่ผิด ให้เลือกว่ายังตัดสินไม่ได้ แล้วตั้งใหม่ก่อน'],
    enter(api) {
      CT++; PM++; api.chip(null); hl(api, null); hideDots(api); ring(api, null); api.q('#x9-spk').style.opacity = 0; api.q('#x9-cpb').style.opacity = 0;
      Object.assign(LB, {pt: 'cap', g: 'long', px: 10, cpl: 'DC', bwl: false, ans: null, last: null, R: [.022, .030, .038, .044, .058, .066][Math.floor(Math.random() * 6)]});
      S.dead = false; S.seed = 3; labApply(); probeTo(api, 'cap', 'post', 'long', 0); paint(api);
      api.cardB('MEASURE', 'ค่าจริงซ่อนไว้', '<p class="defnote" style="margin-top:14px">ยังไม่ได้วัด ตั้งค่าแล้วกดวัด ripple</p>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      LB.ans = null; S.dead = false; labApply(); S.seed = Math.random() * 100;
      const cfg = {...LB}, tip = LB.pt === 'cap' ? 'cap' : 'pin5', gk = LB.g === 'spring' ? (tip === 'cap' ? 'capg' : 'pin5g') : LB.g === 'long12' ? 'v12' : 'post';
      await probeTo(api, tip, gk, LB.g === 'spring' ? 'spring' : 'long', 900);
      if (LB.g === 'long12') {
        S.dead = true; S.why = 'ปากคีบกราวด์หนีบราง 12 V รางจึงถูกลัดลงดินผ่านสโคป';
        hl(api, 'x9-hv12'); quiet(spark(api, SPOT().v12, 2000)); await earthFlow(api, 2600); hl(api, null);
        LB.last = {short: true, pp: null, cfg};
      } else if (tip === 'pin5' && Math.random() < .5) {
        await slip(api, 'pin5', 'pin6'); S.dead = true; S.why = 'ปลายเข็มลื่นจากขา 5 ไปแตะขา 6 สองขาจึงลัดกัน';
        await spark(api, probeAt); LB.last = {short: true, pp: null, cfg};
      } else {
        await api.tween(1200, (e, t) => paint(api, {frac: t}));
        LB.last = {short: false, pp: MS?.pp ?? null, cfg};
      }
      paint(api); readout(api); labCard(api); api.side(labSide(api));
    }
  }
});
}
