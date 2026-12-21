/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 6 ออสซิลโลสโคป อ่านจอให้เป็น
   Facts: TestBench/handbook/summary/p06_scope.py (+ standard bench practice: probe setting in the channel menu,
   compensation at the CAL terminal, trigger slope, Measure needs an unclipped trace and a zoomed edge)
   Real computation: the trace is sampled from a signal model through probe gain, compensation and coupling;
   Measure (Max, Vpp, freq, rise 10–90%) is computed from those drawn samples; trigger finds a real crossing
   with level + slope; Auto scale picks V/div and time/div. */
{
const E = TDX.api.esc;
/* ---------- scales ---------- */
const VD = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
const TD = [1e-7, 2e-7, 5e-7, 1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3];
const COLS = 8, ROWS = 6, N = 1000;
const fV = v => v == null ? '--' : Math.abs(v) >= 1 ? v.toFixed(2) + ' V' : (v * 1e3).toFixed(Math.abs(v) < .01 ? 1 : 0) + ' mV';
const fT = t => t == null ? '--' : t >= 1e-3 ? +(t * 1e3).toPrecision(3) + ' ms' : t >= 1e-6 ? +(t * 1e6).toPrecision(3) + ' µs' : +(t * 1e9).toPrecision(3) + ' ns';
const fF = f => f == null ? '--' : f >= 1e3 ? +(f / 1e3).toPrecision(3) + ' kHz' : +f.toPrecision(3) + ' Hz';
const lblV = v => v >= 1 ? v.toFixed(2) + ' V' : (v * 1e3).toFixed(0) + ' mV';
const lblT = t => t >= 1e-3 ? (t * 1e3).toFixed(2) + ' ms' : t >= 1e-6 ? (t * 1e6).toFixed(2) + ' µs' : (t * 1e9).toFixed(0) + ' ns';

/* ---------- signals at the probe tip (ตัวอย่าง) ---------- */
const SIG = {
  A: {n: 'สัญญาณ A', type: 'sine', vpp: 8, off: 0, f: 200},
  B: {n: 'สัญญาณ B', type: 'sine', vpp: 0.8, off: 0, f: 2000},
  CAL: {n: 'ขั้ว CAL', type: 'sq', lo: 0, hi: 5, f: 1000, tr: 0},
  RAIL: {n: 'ราง 12 V', type: 'rail', dc: 12, rip: 0.05, f: 500e3}
};
const SEQ = [{n: '12 V', v: 12, vd: 5, c: '#f2c14e', t0: .7}, {n: '3.3 V', v: 3.3, vd: 1, c: '#6fd3f0', t0: 2.1},
  {n: '0.8 V', v: 0.8, vd: 0.2, c: '#e277c8', t0: 3.5}, {n: '1.8 V', v: 1.8, vd: 0.5, c: '#7ee08a', t0: 4.9}];
const PAT = [['ok', 'ขึ้นตามลำดับ ขึ้นเรียบ', 'ปกติ', 'ok'],
  ['hic', 'ขึ้นแล้วร่วง วนไป (`hiccup`)', 'วงจรป้องกันตัดไฟแล้วลองใหม่ มักมีอะไรดึงกระแสเกิน', 'bad'],
  ['none', 'รางไม่ขึ้นเลย', 'ยังไม่มีสัญญาณสั่งเปิด หรือรางก่อนหน้ายังไม่พร้อม', 'bad'],
  ['over', 'ขอบพุ่งเลยแล้วสั่น `overshoot`', 'เช็กสายกราวด์ก่อน ถ้ายังเกินเกณฑ์ให้แจ้ง', 'may']];

/* ---------- scope state ---------- */
const S = {sig: SIG.A, view: 'sig', vi: 7, ti: 12, lvl: 1, slope: 1, mode: 'auto', cpl: 'DC', probeX: 10, chX: 10, comp: 0,
  at: 'tp', ruler: 0, pat: 0, held: null, lastTc: null, roll: null};
const vdiv = () => VD[S.vi], tdiv = () => TD[S.ti];
const gain = () => S.chX / S.probeX;
function tip(sg, t) {
  if (sg.type === 'sine') return sg.off + sg.vpp / 2 * Math.sin(2 * Math.PI * sg.f * t);
  if (sg.type === 'rail') { const x = ((t * sg.f) % 1 + 1) % 1; return sg.dc + sg.rip * ((x < .72 ? x / .72 : 1 - (x - .72) / .28) - .5); }
  const per = 1 / sg.f, ph = ((t % per) + per) % per, up = ph < per / 2, tt = up ? ph : ph - per / 2;
  const tg = up ? sg.hi : sg.lo, pv = up ? sg.lo : sg.hi;
  if (sg.tr && tt < sg.tr) return pv + (tg - pv) * tt / sg.tr;
  // probe compensation: a 10x probe that is not trimmed adds a decaying step after each edge
  const k = S.probeX === 10 ? .5 * S.comp : 0;
  return tg + (tg - pv) * k * Math.exp(-(tt - (sg.tr || 0)) / (per / 12));
}
const mean = sg => sg.type === 'sine' ? sg.off : sg.type === 'rail' ? sg.dc : (sg.lo + sg.hi) / 2;
const shown = t => gain() * (tip(S.sig, t) - (S.cpl === 'AC' ? mean(S.sig) : 0));
const gnd = () => S.sig.type === 'sine' || S.cpl === 'AC' ? 3 : 5;      // ขีด 0 V บนจอ (ช่องจากบน)
const toV = d => gnd() - d / vdiv();
const per = () => 1 / S.sig.f;

/* trigger: first crossing of the level with the chosen slope, searched over one period */
function trigT() {
  const p = per(), n = 720, L = S.lvl;
  const t0 = p * .0137;
  let a = shown(t0);
  for (let i = 1; i <= n; i++) {
    const t = t0 + i / n * p, b = shown(t);
    if (S.slope > 0 ? a < L && b >= L : a > L && b <= L) return 20 * p + t - (b - L) / (b - a) * p / n;
    a = b;
  }
  return null;
}
function window0() { // time at the left edge, or null when nothing should be drawn
  const tc = trigT();
  if (tc != null) { S.lastTc = tc; if (S.mode === 'single' && S.held == null) S.held = tc; }
  if (S.mode === 'single') return S.held != null ? S.held - 4 * tdiv() : null;
  if (tc != null) return tc - 4 * tdiv();
  if (S.mode === 'normal') return S.lastTc != null ? S.lastTc - 4 * tdiv() : null;
  return 'roll';
}
const trigState = () => trigT() != null ? 'ok' : S.mode === 'auto' ? 'roll' : 'wait';
function samples(t0) {
  const dt = 8 * tdiv() / N, d = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) d[i] = shown(t0 + i * dt);
  return {d, dt};
}
const ptsOf = (d, frac = 1) => { let s = ''; const m = Math.round(N * frac); for (let i = 0; i <= m; i += 2) s += `${(i / N * COLS).toFixed(3)},${Math.max(-.05, Math.min(ROWS + .05, toV(d[i]))).toFixed(3)} `; return s; };
/* Measure: computed from what is on screen (a clipped trace gives clipped numbers, like a real scope) */
function measure(sm) {
  const lo = (gnd() - ROWS) * vdiv(), hi = gnd() * vdiv(), d = Array.from(sm.d, v => Math.max(lo, Math.min(hi, v)));
  const clip = sm.d.some(v => v > hi || v < lo);
  const mx = Math.max(...d), mn = Math.min(...d), pp = mx - mn, mid = (mx + mn) / 2, cr = [];
  if (pp < vdiv() * .2) return {mx, pp, f: null, rise: null, clip, small: true};
  for (let i = 1; i < d.length; i++) if (d[i - 1] < mid && d[i] >= mid) cr.push(i - 1 + (mid - d[i - 1]) / (d[i] - d[i - 1]));
  const f = cr.length >= 2 ? (cr.length - 1) / ((cr.at(-1) - cr[0]) * sm.dt) : null;
  let rise = null, unres = false;
  const l10 = mn + .1 * pp, l90 = mn + .9 * pp;
  for (let i = 1; i < d.length && rise == null; i++) if (d[i - 1] < l10 && d[i] >= l10) {
    const a = i - 1 + (l10 - d[i - 1]) / (d[i] - d[i - 1]);
    for (let j = i; j < d.length; j++) if (d[j - 1] < l90 && d[j] >= l90) { rise = (j - 1 + (l90 - d[j - 1]) / (d[j] - d[j - 1]) - a) * sm.dt; break; }
  }
  if (rise != null && rise < 4 * sm.dt) unres = true;
  return {mx, pp, f, rise, unres, clip, dt: sm.dt};
}

/* ---------- scene ---------- */
let I, F, M = null, CABP = [];
const K = 54, FACE_Y = 2.5, FACE_Z = 6;
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const divXY = (u, v) => [.5 + .75 * u, .45 + .75 * v];
function paint(api, o = {}) {
  const tr = api.q('#x6-tr'), fr = o.frac ?? 1; let s = '';
  M = null;
  if (S.view === 'seq') {
    SEQ.forEach((R, r) => { const k = o.seq ?? 1; s += `<polyline class="x6-w" style="stroke:${R.c}" points="${seqPts(r, Math.max(0, Math.min(1, k * 1.15 - r * .05)))}"/>`; });
    tr.innerHTML = s;
    api.q('#x6-lb').innerHTML = SEQ.map((R, r) => `<tspan style="fill:${R.c}">${r + 1}: ${lblV(R.vd)}</tspan>`).join('  ') + '   1.00 ms';
    api.q('#x6-st').textContent = 'Single · Stop'; api.q('#x6-ms').textContent = ''; return;
  }
  const w = o.roll != null ? o.roll : window0();
  if (w === 'roll') for (const k of [0, 1, 2, 3, 4, 5]) s += `<polyline class="x6-w x6-ghost" points="${ptsOf(samples(per() * k * .173).d, fr)}"/>`;
  else if (w != null) { const sm = samples(w); M = measure(sm); s += `<polyline class="x6-w" points="${ptsOf(sm.d, fr)}"/>`; }
  if (w === 'roll') M = measure(samples(per() * .37));
  const lv = toV(S.lvl);
  if (lv > -.2 && lv < ROWS + .2 && S.view !== 'rail') s += `<polygon class="x6-tl" points="8.32,${(lv - .22).toFixed(2)} 8.02,${lv.toFixed(2)} 8.32,${(lv + .22).toFixed(2)}"/>`;
  s += `<polygon class="x6-gm" points="-.32,${gnd() - .22} -.02,${gnd()} -.32,${gnd() + .22}"/><polygon class="x6-tl" points="3.8,-.02 4.2,-.02 4,.25"/>`;
  if (S.ruler && M) s += ruler();
  tr.innerHTML = s;
  api.q('#x6-lb').innerHTML = `<tspan class="x6-y">1: ${lblV(vdiv())} ${S.cpl}</tspan>   ${lblT(S.view === 'rail' ? 1e-6 : tdiv())}   ${S.slope > 0 ? '↑' : '↓'} ${fV(S.lvl)}   <tspan class="${S.chX !== S.probeX ? 'x6-bad' : ''}">${S.chX}X</tspan>`;
  api.q('#x6-st').textContent = S.mode === 'single' ? (S.held != null ? 'Stop' : 'Single · Ready') : trigState() === 'ok' ? 'Trig’d' : S.mode === 'normal' ? 'Trig?' : 'Auto';
  api.q('#x6-ms').textContent = M ? `Vpp ${fV(M.pp)}  Freq ${fF(M.f)}` : '';
}
function ruler() {
  const a = M.pp / vdiv(), top = toV(M.mx); let s = '';
  if (S.ruler & 1) s += `<line class="x6-rv" x1="7.6" y1="${top.toFixed(2)}" x2="7.6" y2="${(top + a).toFixed(2)}"/>`;
  if (S.ruler & 2 && M.f) { const pd = 1 / M.f / tdiv(), x0 = 4 - pd / 4; s += `<line class="x6-rh" x1="${x0.toFixed(2)}" y1="${(top - .25).toFixed(2)}" x2="${(x0 + pd).toFixed(2)}" y2="${(top - .25).toFixed(2)}"/>`; }
  return s;
}
function seqPts(r, frac) {
  const R = SEQ[r], n = 200, g = 5.7 - r * .12, p = PAT[S.pat][0]; let out = '';
  for (let i = 0; i <= n * frac; i++) {
    const u = i / n * COLS, d = u - R.t0; let V = d > 0 ? R.v * Math.min(1, d / .45) : 0;
    if (p === 'hic' && r === 1 && d > 0) { const c = d % 1.3; V = c < .45 ? R.v * c / .45 : c < .7 ? R.v : 0; }
    if ((p === 'hic' && r > 1) || (p === 'none' && r >= 2)) V = 0;
    if (p === 'over' && r === 1 && d > .45) V += R.v * .35 * Math.exp(-(d - .45) * 3) * Math.cos((d - .45) * 14);
    out += `${u.toFixed(3)},${Math.max(-.05, g - V / R.vd).toFixed(3)} `;
  }
  return out;
}
function knobs(api) {
  const rot = (id, k) => api.q(id)?.setAttribute('transform', `rotate(${(-135 + 270 * k).toFixed(1)})`);
  rot('#x6-kv', S.vi / (VD.length - 1)); rot('#x6-kt', S.ti / (TD.length - 1)); rot('#x6-kl', Math.max(0, Math.min(1, (S.lvl + 6) / 12)));
  api.q('#x6-slope').textContent = S.slope > 0 ? 'SLOPE ↑' : 'SLOPE ↓';
  api.q('#x6-mode').textContent = {auto: 'MODE AUTO', normal: 'MODE NORM', single: 'MODE SINGLE'}[S.mode];
  api.q('#x6-sw').textContent = S.probeX === 10 ? 'x10' : 'x1';
  api.q('#x6-bsingle').classList.toggle('on', S.mode === 'single');
}
const hl = (api, ...ids) => api.qa('.x6-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
/* probe on the bench: tip position, ground clip position, cable to the CH1 BNC */
function placeProbe(api, [x, y], g) {
  api.at('#x6-probe', [x, y]);
  const [bx, by] = F(7.3, 5.55), tx = x, ty = y - 92;
  api.q('#x6-cab').setAttribute('d', `M${bx.toFixed(1)} ${by.toFixed(1)} C${bx.toFixed(1)} ${(by + 90).toFixed(1)} ${tx.toFixed(1)} ${(ty - 60).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`);
  const sx = x - 6, sy = y - 44, [gx, gy] = g;
  api.q('#x6-gl').setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${((sx + gx) / 2).toFixed(1)} ${(Math.max(sy, gy) + 46).toFixed(1)} ${gx.toFixed(1)} ${gy.toFixed(1)}`);
  api.at('#x6-clip', [gx, gy]);
  CABP = [[tx, ty], [tx, ty - 30], [(tx + bx) / 2, by + 40], [bx, by]];
}
const spots = () => ({tp: [I.P(13, -3, .22), I.P(10.9, -2.85, .22)], cal: [F(9.15, 5.6), F(9.8, 5.6)]});
let probeAt = [0, 0];
function probeTo(api, where, ms = 1200) {
  S.at = where;
  const [p1, g1] = spots()[where], p0 = probeAt.slice(), id = ++PM;
  probeAt = p1;
  if (!ms) { placeProbe(api, p1, g1); return Promise.resolve(); }
  return api.tween(ms, e => { if (id === PM) placeProbe(api, [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e - Math.sin(e * Math.PI) * 60], g1); });
}
let PM = 0;   // newest probe move wins

/* ---------- motion that follows the teacher ---------- */
const SC = {amb: 'sweep', ro: 0, cur: false};   // what play() keeps moving; cue() switches it
let CT = 0;                                      // newest cue wins
const talking = () => !!document.querySelector('#teach li.now');
// yellow signal dots ride the probe cable from the tip to the CH1 BNC
function flowDots(api, ms) {
  const ds = api.qa('.x6-dot'); ds.forEach(d => d.style.opacity = 1);
  const cab = api.q('#x6-cab');   // ride the drawn curve itself, tip end first
  return api.tween(ms, (e, k) => { const L = cab.getTotalLength(); ds.forEach((d, j) => { const q = cab.getPointAtLength(L * (1 - (k + j / ds.length) % 1)); api.at(d, [q.x, q.y]); }); });
}
const hideDots = api => api.qa('.x6-dot').forEach(d => d.style.opacity = 0);
// one grid square lights up while the teacher counts squares
function cell(api, x, y, w = 1, h = 1) { const c = api.q('#x6-cell'); if (x == null) { c.style.opacity = 0; return; } c.style.opacity = 1; c.setAttribute('x', x.toFixed(2)); c.setAttribute('y', y.toFixed(2)); c.setAttribute('width', w); c.setAttribute('height', h); }
function press(api, id) { const b = api.q('#' + id); if (!b) return; b.classList.add('on'); setTimeout(() => { if (!(id === 'x6-bsingle' && S.mode === 'single')) b.classList.remove('on'); }, 600); }
function rot(api, id, deg) { api.q(id)?.setAttribute('transform', `rotate(${deg.toFixed(1)})`); }

/* ---------- card B: Measure panel ---------- */
function readout(api, note = '') {
  if (S.view === 'seq') {
    api.cardB('จอบอก', 'Single trigger ที่รางแรก', `<div class="x6-ro">${SEQ.map((R, r) => `<div><i style="background:${R.c}"></i>CH${r + 1} ${R.n}</div><div>${lblV(R.vd)}/div สูง ${(R.v / R.vd).toFixed(1)} ช่อง</div>`).join('')}</div><p class="defnote">เส้น CH3 ของราง 0.8 V อยู่สูงที่สุดบนจอ เพราะช่องนี้ตั้งไว้ ${lblV(SEQ[2].vd)}/div เส้นที่อยู่สูงกว่าจึง<b>ไม่ได้แปลว่าแรงดันสูงกว่า</b></p>`); return;
  }
  const m = M || {}, ts = trigState();
  const warn = [];
  if (S.chX !== S.probeX) warn.push(`โพรบตั้ง ${S.probeX}x แต่เมนูช่องตั้ง ${S.chX}x ตัวเลขทุกค่าจึง<b>${S.chX > S.probeX ? 'มากไป' : 'น้อยไป'}สิบเท่า</b>`);
  if (m.clip) warn.push('<b>เส้นล้นจอ</b> ค่า Max และ Vpp ที่วัดได้จึงเป็นขอบจอ ไม่ใช่ยอดจริงของสัญญาณ');
  if (m.unres) warn.push('ขอบสัญญาณกินพื้นที่บนจอน้อยเกินไป <b>rise time จึงอ่านไม่ได้</b> ควรลด time/div ลง');
  if (S.sig.type === 'sq' && S.comp && S.probeX === 10) warn.push(`โพรบชดเชย${S.comp > 0 ? 'เกินจนมุมพุ่ง' : 'ขาดจนมุมมน'} ทำให้<b>ค่า Vpp และขอบสัญญาณเพี้ยน</b>`);
  if (S.cpl === 'AC') warn.push('ตอนนี้เปิด AC coupling อยู่ <b>ค่า Max จึงไม่ใช่ระดับจริงเมื่อเทียบกับ GND</b>');
  if (ts !== 'ok') warn.push(ts === 'roll' ? 'trigger หาจุดไม่เจอ เส้นจึงวิ่ง' : 'trigger กำลังรอ เพราะยังหาจุดไม่เจอ');
  api.cardB('MEASURE', 'คำนวณจากเส้นบนจอ', `<div class="x6-ro">
    <div>Max</div><div>${fV(m.mx)}</div>
    <div>Vpp</div><div>${fV(m.pp)} <small>= ${m.pp != null ? (m.pp / vdiv()).toFixed(2) : '--'} ช่อง × ${lblV(vdiv())}</small></div>
    <div>Freq</div><div>${m.f ? `${fF(m.f)} <small>คาบ ${fT(1 / m.f)} = ${(1 / m.f / tdiv()).toFixed(2)} ช่อง × ${lblT(tdiv())}</small>` : '-- <small>ต้องเห็นอย่างน้อยหนึ่งรอบเต็มจึงจะวัดได้</small>'}</div>
    <div>Rise 10–90%</div><div>${m.rise == null ? '--' : m.unres ? `< ${fT(4 * m.dt)} <small>อ่านไม่ได้</small>` : fT(m.rise)}</div>
    <div>trigger</div><div>${ts === 'ok' ? api.res('Trig’d เส้นนิ่ง', 'ok') : ts === 'roll' ? api.res('เส้นวิ่ง', 'bad') : api.res('รอจุด', 'may')}</div></div>
    ${warn.length ? `<p class="defnote x6-wn">${warn.join('<br>')}</p>` : ''}${note}`);
}
function railNote() {
  const h = SIG.RAIL.rip / vdiv() * gain();
  return `<p class="defnote">ระลอก 50 mVpp ÷ ${lblV(vdiv())}/div = <b>${h < .1 ? h.toFixed(2) : h.toFixed(1)} ช่อง</b> ${h < .2 ? 'ซึ่งเตี้ยเกินกว่าจะมองเห็น' : h > 6 ? 'ซึ่งล้นจอ' : 'ซึ่งสูงพอให้อ่านได้'}</p>`;
}

/* ---------- card A controls ---------- */
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
const knobRow = () => `<div class="x6-kr"><span>VOLTS/DIV</span><button data-k="v-" aria-label="ลด volts/div">−</button><b>${lblV(vdiv())}</b><button data-k="v+" aria-label="เพิ่ม volts/div">+</button>
  <span>TIME/DIV</span><button data-k="t-" aria-label="ลด time/div">−</button><b>${lblT(tdiv())}</b><button data-k="t+" aria-label="เพิ่ม time/div">+</button></div>`;
const trigRow = () => `<div class="defs">${btns([['auto', 'Auto'], ['normal', 'Normal'], ['single', 'Single']], S.mode, 'm')}${btns([[1, 'ขอบขึ้น ↑'], [-1, 'ขอบลง ↓']], S.slope, 'sl')}</div>
  <label class="x6-sl">LEVEL <input id="x6-lv" type="range" min="-6" max="6" step="0.05" value="${S.lvl}"> <b>${S.lvl.toFixed(2)} V</b></label>`;
const probeRow = () => `<div class="x6-g"><span>สวิตช์ที่ด้ามโพรบ</span><div class="defs">${btns([[1, 'x1'], [10, 'x10']], S.probeX, 'px')}</div>
  <span>เมนูช่อง CH1</span><div class="defs">${btns([[1, '1x'], [10, '10x']], S.chX, 'cx')}</div>
  <span>coupling</span><div class="defs">${btns([['DC', 'DC'], ['AC', 'AC']], S.cpl, 'c')}</div></div>`;
const compRow = () => `<label class="x6-sl">สกรูชดเชย <input id="x6-cp" type="range" min="-1" max="1" step="0.05" value="${S.comp}"> <b>${S.comp > .02 ? 'เกิน' : S.comp < -.02 ? 'ขาด' : 'ตรง'}</b></label>`;
function refresh(api, again) { knobs(api); paint(api); readout(api, S.view === 'rail' ? railNote() : ''); again?.(api); }
function control(api, e, again) {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.k === 'v-') S.vi = Math.max(0, S.vi - 1); if (d.k === 'v+') S.vi = Math.min(VD.length - 1, S.vi + 1);
  if (d.k === 't-') S.ti = Math.max(0, S.ti - 1); if (d.k === 't+') S.ti = Math.min(TD.length - 1, S.ti + 1);
  if (d.k === 'auto') autoScale();
  if (d.m) { S.mode = d.m; S.held = null; }
  if (d.sl) { S.slope = +d.sl; S.held = null; }
  if (d.px) S.probeX = +d.px; if (d.cx) S.chX = +d.cx; if (d.c) S.cpl = d.c;
  if (d.s) setSig(d.s);
  if (d.go) { probeTo(api, d.go).then(() => { setSig(d.go === 'cal' ? 'CAL' : S.tpSig); refresh(api, again); }).catch(() => {}); return; }
  if (d.v) S.view = d.v; if (d.p) S.pat = +d.p; if (d.vi) S.vi = +d.vi;
  refresh(api, again);
}
function inputs(api, e, again) {
  const id = e.target.id; if (id !== 'x6-lv' && id !== 'x6-cp') return;
  if (id === 'x6-lv') { S.lvl = +e.target.value; S.held = null; } else S.comp = +e.target.value;
  refresh(api, again); document.getElementById(id)?.focus();
}
function autoScale() { // ปุ่ม Auto: เส้นเต็มจอ เห็นราว 2 รอบ trigger ที่กลางสัญญาณ
  const g = Math.abs(gain()), pp = S.sig.type === 'sine' ? S.sig.vpp * g : S.sig.type === 'rail' ? S.sig.dc * g : (S.sig.hi - S.sig.lo) * g * (1 + Math.abs(S.comp) * .5);
  const room = S.sig.type === 'sine' || S.cpl === 'AC' ? 5.6 : 4.6;
  S.vi = VD.findIndex(v => pp / v <= room); if (S.vi < 0) S.vi = VD.length - 1;
  S.ti = TD.findIndex(t => 8 * t >= 2 / S.sig.f); if (S.ti < 0) S.ti = TD.length - 1;
  S.lvl = +(gain() * (S.cpl === 'AC' ? 0 : mean(S.sig))).toFixed(2); S.held = null;
}
function setSig(k) { S.sig = SIG[k]; S.view = k === 'RAIL' ? 'rail' : 'sig'; if (k !== 'CAL' && k !== 'RAIL') S.tpSig = k; }

function card0(api) {
  api.cardA('สองสัญญาณ ปุ่ม Auto', 'ค่าตัวอย่าง', `<div class="defs">${btns([['A', 'สัญญาณ A ที่ TP'], ['B', 'สัญญาณ B ที่ TP']], S.tpSig, 's')}<button data-k="auto">กด Auto</button></div>${knobRow()}
    <p class="defnote">ลองกด Auto กับทั้งสองสัญญาณ เส้นจะสูงพอ ๆ กัน แต่ป้าย V/div ต่างกันสิบเท่า ถ้าหมุน VOLTS/DIV เอง เส้นจะเตี้ยลงหรือสูงขึ้น แต่ <b>จำนวนช่อง × V/div ยังได้ Vpp เท่าเดิม</b></p>`);
  api.A.onclick = e => control(api, e, card0);
}
function card1(api) {
  api.cardA('โพรบ 10x และชดเชย', 'ทำทุกครั้งที่เสียบโพรบ', `<div class="defs">${btns([['cal', 'แตะขั้ว CAL'], ['tp', 'แตะ TP บนบอร์ด']], S.at, 'go')}</div>${probeRow()}${compRow()}
    <p class="defnote">แตะขั้ว CAL แล้วไขสกรูจนยอดคลื่นสี่เหลี่ยม <b>แบน</b> จากนั้นเช็กว่าสวิตช์ที่ด้ามกับเมนูช่อง <b>ตั้งตรงกัน</b> แล้วจึงย้ายไปแตะบอร์ด</p>`);
  api.A.onclick = e => control(api, e, card1); api.A.oninput = e => inputs(api, e, card1);
}
function card2(api) {
  const L = S.lvl, ts = trigState();
  api.cardA('trigger', 'เลื่อนระดับ เปลี่ยนขอบ เปลี่ยนโหมด', `${trigRow()}
    <p class="defnote">${ts === 'ok' ? `ระดับ ${L.toFixed(2)} V อยู่ในช่วงที่สัญญาณผ่าน สโคปจึงเริ่มวาดที่<b>ขอบ${S.slope > 0 ? 'ขึ้น' : 'ลง'}จุดเดิมทุกรอบ</b> และเส้นก็นิ่ง` : S.mode === 'auto' ? 'ระดับอยู่นอกช่วงที่สัญญาณผ่าน โหมด Auto หาจุดไม่เจอก็วาดต่อไป <b>เส้นจึงวิ่งซ้อนกันเป็นปื้น</b>' : S.mode === 'normal' ? 'โหมด Normal จะ<b>รอจนกว่าจะเจอจุด</b> ระหว่างนั้นจอค้างภาพล่าสุดไว้' : 'โหมด Single รอจุดแรก พอได้ภาพแล้วก็<b>หยุด</b>'}<br>ถ้า Single ได้ภาพไปแล้ว ให้เลื่อนระดับหรือเปลี่ยนขอบเพื่อให้สโคปรอจับใหม่</p>`);
  api.A.onclick = e => control(api, e, card2); api.A.oninput = e => inputs(api, e, card2);
}
function card3(api) {
  const seq = S.view === 'seq';
  api.cardA(seq ? 'ลำดับเปิดไฟ 4 ราง' : 'ripple ต้องซูม', seq ? 'เลือกภาพที่เห็นบนจอ' : 'ราง 12 V ระลอก 50 mVpp ตัวอย่าง', `<div class="tabs">${btns([['rail', 'ripple'], ['seq', 'ลำดับเปิดไฟ']], S.view, 'v')}</div>` + (seq
    ? `<div class="defs">${PAT.map((p, i) => `<button data-p="${i}" aria-pressed="${i === S.pat}">${api.md(p[1])}</button>`).join('')}</div><p class="defnote">ภาพนี้น่าจะแปลว่า <b>${E(PAT[S.pat][2])}</b><br>ลำดับในภาพเป็นตัวอย่าง ลำดับจริงต้องดูจากแบบของบอร์ดนั้น</p>`
    : `<div class="defs">${btns([['DC', 'DC coupling'], ['AC', 'AC coupling']], S.cpl, 'c')}</div><div class="defs" style="padding-top:0">${btns([[8, '5 V'], [6, '1 V'], [3, '100 mV'], [2, '50 mV'], [1, '20 mV']], S.vi, 'vi')}</div>
      <p class="defnote">${S.cpl === 'DC' && vdiv() < 5 ? 'ตอนนี้เป็น DC coupling พอซูมแล้วระดับ 12 V จึง <b>ล้นจอ</b> ต้องเปิด AC เพื่อตัด DC ออกก่อน' : S.cpl === 'DC' ? 'ที่ 5 V/div เราเห็นระดับ 12 V แต่ระลอกเตี้ยเกินกว่าจะเห็น' : 'AC coupling ตัดระดับ 12 V ออกไป จอจึงเหลือแต่ระลอก <b>อย่าลืมว่ายังเปิด AC อยู่</b>'}</p>`));
  api.A.onclick = e => { control(api, e, card3); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab: measure a board clock like at the bench ---------- */
const LAB = {sig: null, ans: {mx: '', f: '', r: ''}, res: null, faults: []};
const FAULTS = {
  ch: ['เมนูช่องตั้ง 1x ทั้งที่โพรบ x10', () => { S.chX = 1; }],
  comp: ['โพรบยังไม่ได้ชดเชย', () => { S.comp = Math.random() < .5 ? .8 : -.7; }],
  trig: ['ระดับ trigger ค้างไว้นอกช่วง', () => { S.lvl = -4.5; }],
  ac: ['coupling ค้าง AC', () => { S.cpl = 'AC'; }]
};
function newLab(api) {
  const hi = [1.8, 2.5, 3.3, 5][Math.floor(Math.random() * 4)], f = [10e3, 20e3, 25e3, 50e3, 100e3][Math.floor(Math.random() * 5)], tr = [.5e-6, 1e-6, 2e-6][Math.floor(Math.random() * 3)];
  LAB.sig = SIG.LAB = {n: 'TP CLK', type: 'sq', lo: 0, hi, f, tr: Math.min(tr, .1 / f)};
  Object.assign(S, {sig: SIG.LAB, view: 'sig', tpSig: 'LAB', vi: 8, ti: 12, lvl: 0, slope: 1, mode: 'auto', cpl: 'DC', probeX: 10, chX: 10, comp: 0, held: null, lastTc: null, ruler: 0});
  const keys = Object.keys(FAULTS).sort(() => Math.random() - .5).slice(0, 2 + Math.floor(Math.random() * 2));
  keys.forEach(k => FAULTS[k][1]()); LAB.faults = keys; LAB.ans = {mx: '', f: '', r: ''}; LAB.res = null;
  probeTo(api, 'tp', 0); knobs(api); paint(api); readout(api); labCard(api); api.side(labSide(api));
}
function labCard(api) {
  api.cardA('สโคปที่คนก่อนตั้งค้างไว้', 'ตั้งให้ถูกก่อน แล้วจึงจดค่า', `${knobRow()}${trigRow()}${probeRow()}${compRow()}
    <div class="defs" style="padding-top:0">${btns([['cal', 'แตะขั้ว CAL'], ['tp', 'แตะ TP CLK']], S.at, 'go')}<button data-k="auto">Auto</button><button data-new="1">บอร์ดใหม่</button></div>
    <div class="x6-ans"><label>Max (V)<input id="x6-a1" inputmode="decimal" value="${E(LAB.ans.mx)}" autocomplete="off"></label><label>Freq (kHz)<input id="x6-a2" inputmode="decimal" value="${E(LAB.ans.f)}" autocomplete="off"></label><label>Rise (µs)<input id="x6-a3" inputmode="decimal" value="${E(LAB.ans.r)}" autocomplete="off"></label></div>`);
  api.A.onclick = e => { if (e.target.closest('[data-new]')) { newLab(api); return; } control(api, e, labCard); };
  api.A.oninput = e => {
    const m = {'x6-a1': 'mx', 'x6-a2': 'f', 'x6-a3': 'r'}[e.target.id];
    if (m) { LAB.ans[m] = e.target.value; return; }
    inputs(api, e, labCard);
  };
}
function labSide(api) {
  const r = LAB.res, sg = LAB.sig;
  if (!r) return `<div class="blk stepc"><h3><i>?</i>วัด clock บนบอร์ดให้ถูกก่อนจด</h3><p>ใบงานให้จด <b>ค่า Max ความถี่ และ rise time</b> ของ TP CLK (ตัวอย่าง) แต่คนที่ใช้สโคปก่อนหน้าตั้งค่าค้างไว้ผิด ${LAB.faults.length} อย่าง ปุ่ม Measure จะแสดงตัวเลขเสมอ แต่ <b>ตัวเลขจะถูกก็ต่อเมื่อเราตั้งสโคปถูก</b></p></div>
    <div class="blk"><div class="kv"><div>ลำดับที่ควรทำ</div><div>เช็กสวิตช์ด้ามกับเมนูช่อง แล้วชดเชยที่ CAL จากนั้นแตะ TP ตั้ง V/div ให้เส้นไม่ล้น และตั้ง trigger ให้เส้นนิ่ง</div><div>Freq</div><div>ตั้ง time/div ให้เห็นหลายรอบก่อนจด</div><div>Rise</div><div>ลด time/div จนขอบกินหลายช่อง แล้วจึงจด</div><div>Max</div><div>ต้องอ่านตอนเป็น DC coupling</div></div></div>`;
  const row = (n, ok, got, want) => `<div>${n}</div><div>${E(got || '-')} ${api.res(ok ? 'ถูก' : 'คลาด', ok ? 'ok' : 'bad')} <small>ค่าจริง ${want}</small></div>`;
  const why = [];
  if (S.chX !== S.probeX) why.push('สวิตช์ที่ด้ามกับเมนูช่อง <b>ยังตั้งไม่ตรงกัน</b> ตัวเลขแรงดันจึงผิดสิบเท่า');
  if (S.comp && S.probeX === 10) why.push('โพรบ <b>ยังไม่ได้ชดเชย</b> ควรแตะขั้ว CAL แล้วไขสกรูจนยอดแบน');
  if (S.cpl === 'AC') why.push('<b>AC coupling</b> ตัดระดับ DC ออกไป ค่า Max จึงต่ำกว่าความจริง');
  if (trigState() !== 'ok') why.push('trigger <b>ยังจับไม่ได้</b> เส้นจึงวิ่งและค่าที่วัดได้ไม่นิ่ง');
  return `<div class="blk stepc"><h3><i>${r.ok ? '✓' : '✕'}</i>${r.ok ? 'จดถูกทั้งสามค่า' : 'ยังมีค่าที่คลาด'}</h3><p>${r.ok ? 'คุณตั้งสโคปถูก และอ่านแต่ละค่าในสเกลที่เหมาะกับค่านั้น' : 'ลองเทียบกับค่าจริงของ TP CLK แล้วดูว่ายังตั้งอะไรผิดอยู่'}</p></div>
    <div class="blk"><div class="kv">${row('Max', r.mx, LAB.ans.mx + ' V', fV(sg.hi))}${row('Freq', r.f, LAB.ans.f + ' kHz', fF(sg.f))}${row('Rise', r.r, LAB.ans.r + ' µs', fT(.8 * sg.tr))}</div></div>
    ${why.length ? `<div class="blk miss"><h4>ยังตั้งผิด</h4><ul>${why.map(w => `<li>${w}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p class="sample">ยอมให้คลาดไม่เกิน 5% สำหรับ Max และ Freq และไม่เกิน 15% สำหรับ Rise<br>สิ่งที่ตั้งค้างไว้รอบนี้: ${LAB.faults.map(k => FAULTS[k][0]).join(', ')}</p></div>`;
}
const near = (a, b, tol) => isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b);

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-6',
  title: 'ออสซิลโลสโคป อ่านจอให้เป็น',
  sub: 'มิเตอร์บอกเลขได้ตัวเดียว แต่สโคปวาดให้เห็นว่าแรงดันขยับยังไงในเสี้ยววินาที งานที่ไลน์จึงใช้สโคปดู ripple บนรางไฟ ดู **ลำดับเปิดไฟ** และดูขอบสัญญาณ',
  cap: 'สัญญาณ ราง และค่าที่ขั้ว CAL ในภาพเป็นตัวอย่าง สโคปแต่ละรุ่นวางปุ่มไม่เหมือนกัน',
  alt: 'สโคปตั้งโต๊ะ จอแบ่งตาราง ปุ่ม VOLTS/DIV TIME/DIV TRIGGER LEVEL โพรบ 10x แตะบอร์ด สายกราวด์หนีบ GND',
  view: [1040, 672],
  css: `
#scene .x6-face *{vector-effect:non-scaling-stroke}
#scene .x6-body.ft{fill:#eceef0}#scene .x6-body.fl{fill:#d9dcdf}#scene .x6-body.fr{fill:#b9bec2}
#scene .x6-body{stroke:#6b7177}#scene .x6-foot{fill:#3a3e42;stroke:#222}
#scene .x6-bez{fill:#26292d;stroke:#111;stroke-width:1.2}
#scene .x6-scr{fill:#081014;stroke:#000;stroke-width:1}
#scene .x6-cell{fill:rgba(255,213,74,.28);stroke:#ffd54a;stroke-width:1.6}
#scene .x6-cur{stroke:#ffffff;stroke-width:1.6;stroke-dasharray:4 3}
#scene .x6-bring{fill:none;stroke-width:3}#scene .x6-pin{fill:#d8b64a}
#scene .x6-xcab{fill:none;stroke-width:2.6;stroke-linecap:round}#scene .x6-xtip{fill:#c9ccd1;stroke:#333}
#scene .x6-ga{fill:#bfe6c4}
#scene .x6-p1{fill:#d9dcdf}#scene text.x6-icl{font:600 11px var(--mono);fill:#c9ccd1}
#scene .x6-mlcc{fill:#b58b5a;stroke:#6b5030;stroke-width:.8}
#scene text.x6-silk{font:600 12.5px var(--mono);fill:#f4f4ee}
#scene .x6-ptip{fill:#d6d9dd;stroke:#555;stroke-width:1}
#scene .x6-screw{fill:#c9ccd1;stroke:#333;stroke-width:1}#scene .x6-slot{stroke:#222;stroke-width:1.6}
#scene .x6-gd{stroke:#3f5661;stroke-width:1;stroke-dasharray:2 3}
#scene .x6-ax{stroke:#5a7380;stroke-width:1}
#scene .x6-w{fill:none;stroke:#f2c14e;stroke-width:2.4;stroke-linejoin:round}
#scene .x6-ghost{stroke-width:1.3;opacity:.5}
#scene .x6-tl{fill:#ff8a8a}#scene .x6-gm{fill:#f2c14e}
#scene .x6-rv{stroke:#ff6b6b;stroke-width:2.6}#scene .x6-rh{stroke:#6fb8ff;stroke-width:2.6}
#scene .x6-strip{fill:#2b363c}
#scene text.x6-lt{font:600 15px var(--mono);fill:#e8ecef}
#scene text.x6-lt .x6-y{fill:#f2c14e}#scene text.x6-lt .x6-bad{fill:#ff8a8a}
#scene text.x6-st{font:600 14px var(--mono);fill:#a8ecd0}
#scene text.x6-ms{font:600 14px var(--mono);fill:#e8ecef}
#scene text.x6-pl{font:600 14px var(--mono);fill:#2b2f33}
#scene text.x6-sec{font:600 12px var(--mono);fill:#4a5058}
#scene text.x6-bt{font:600 13px var(--mono);fill:#23272b}
#scene .x6-kb{fill:#b9bdc2;stroke:#4a5056;stroke-width:1.6}
#scene .x6-kp{stroke:#23272b;stroke-width:2.6;stroke-linecap:round}
#scene .x6-btn{fill:#f4f5f6;stroke:#7a8086;stroke-width:1.2}
#scene .x6-btn.on{fill:var(--y)}
#scene .x6-ch{fill:#f2c14e;stroke:#7a8086;stroke-width:1.2}
#scene .x6-bnc{fill:#c9ccd1;stroke:#4a5056;stroke-width:1.4}
#scene .x6-cal{fill:#d0d4d8;stroke:#4a5056;stroke-width:1.2}
#scene .x6-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x6-hl.on{opacity:1}
#scene .x6-pcb{fill:#1f6b3a;stroke:#0f4524;stroke-width:1.2}
#scene .x6-ic{fill:#16181b;stroke:#000}
#scene .x6-pad{fill:#d9b44a;stroke:#8a6a10}
#scene .x6-cab{fill:none;stroke:#1d1f22;stroke-width:3.6;stroke-linecap:round}
#scene .x6-gl{fill:none;stroke:#1d1f22;stroke-width:2}
#scene .x6-pb{fill:#2a2d31;stroke:#000;stroke-width:1.4}
#scene .x6-ring{fill:#f2c14e;stroke:var(--fs);stroke-width:1}
#scene .x6-swb{fill:#c8743a;stroke:#5a3010;stroke-width:1}
#scene text.x6-sw{font:700 10px var(--mono);fill:#fff}
#scene .x6-clip{fill:#222;stroke:var(--fs);stroke-width:1}
#scene .x6-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
.x6-kr{display:grid;grid-template-columns:auto 44px 1fr 44px;gap:6px 8px;align-items:center;padding:12px 16px 4px;font:500 13px var(--mono)}
.x6-kr span{color:var(--ink2)}.x6-kr b{text-align:center;font:600 15px var(--mono)}
.x6-kr button{height:44px;border:1px solid var(--line);background:var(--pan);font:600 18px var(--mono)}
.x6-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:0 16px 10px;font:500 13px var(--mono);color:var(--ink2)}
.x6-sl b{color:var(--ink);min-width:64px}
.x6-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x6-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:6px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x6-g .defs{padding:6px 16px 6px 10px}
.x6-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x6-ro div{padding:7px 0;border-bottom:1px dashed var(--line2)}
.x6-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2);display:flex;gap:6px;align-items:center}
.x6-ro small{color:var(--ink2);font-size:12.5px}
.x6-ro i{width:12px;height:12px;display:inline-block}
.x6-wn b{color:var(--r)}
.x6-ans{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:0 16px 14px}
.x6-ans label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x6-ans input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink);width:100%}
`,
  steps: [
    {t: 'อ่านป้าย นับช่อง แล้วคูณ',
      p: 'สโคปวาดกราฟของ **แรงดัน** บนแกนตั้งเทียบกับ **เวลา** บนแกนนอน ปุ่ม `Auto` จะปรับเส้นให้เต็มจอทุกครั้ง **ความสูงของเส้นจึงบอกแรงดันไม่ได้** เราต้องอ่าน `volts/div` กับ `time/div` ที่ป้ายก่อน แล้วนับช่องคูณกับค่าที่ป้าย',
      say: ['เครื่องนี้คือออสซิลโลสโคป หรือที่เรียกสั้น ๆ ว่าสโคป มันวาดกราฟให้เห็นว่าแรงดันขึ้นลงอย่างไรตามเวลา',
        'มิเตอร์บอกเลขได้ตัวเดียว แต่สโคปบอกได้ว่าสัญญาณขยับอย่างไรในเสี้ยววินาที งานที่ไลน์จึงใช้มันดูรางไฟและสัญญาณบนบอร์ด',
        'ดูที่ปลายโพรบซึ่งแตะจุดทดสอบบนบอร์ด จุดสีเหลืองที่วิ่งในสายคือสัญญาณที่ถูกส่งเข้าช่อง CH1',
        'จอแบ่งเป็นตาราง หนึ่งช่องเรียกว่าหนึ่ง div ป้ายแถบล่างของจอบอกว่าหนึ่งช่องตั้งเท่ากับกี่โวลต์ และหนึ่งช่องนอนเท่ากับกี่มิลลิวินาที',
        'ตัวอย่างนี้ตั้งไว้ 2 โวลต์ต่อช่อง เส้นสูงจากยอดล่างถึงยอดบน 4 ช่อง จึงเท่ากับ 8 โวลต์ยอดถึงยอด หรือ 8 Vpp',
        'หนึ่งรอบของคลื่นกินพื้นที่ 5 ช่องนอน ที่ 1 มิลลิวินาทีต่อช่อง คาบจึงเป็น 5 มิลลิวินาที และความถี่คือ 1 หารด้วย 5 มิลลิวินาที ได้ 200 เฮิรตซ์',
        'ปุ่ม Auto จะปรับเส้นให้เต็มจอทุกครั้ง สัญญาณที่เล็กกว่าสิบเท่าจึงดูสูงเท่ากันได้ ต่างกันแค่ตัวเลขบนป้าย',
        'สิ่งที่ต้องจำคือ อ่านป้าย volts ต่อ div กับ time ต่อ div ก่อนดูเส้นทุกครั้ง'],
      kv: [['Vpp', 'จำนวนช่องตั้งจากยอดล่างถึงยอดบน × volts/div เช่น 4 ช่อง × 2 V = 8 Vpp'], ['คาบ', 'จำนวนช่องนอนของหนึ่งรอบ × time/div เช่น 5 ช่อง × 1 ms = 5 ms'], ['ความถี่', '1 ÷ คาบ เช่น 1 ÷ 5 ms = 200 Hz'], ['สีของเส้น', 'แหวนที่หัวโพรบ สีเส้น และสีป้ายจะ **ตรงกัน** ให้อ่านป้ายทีละสี']],
      mis: ['ดูว่าเส้นสูงแค่ไหนแล้วเดาแรงดัน โดย **ไม่ได้อ่านป้าย V/div** ก่อน', 'ใช้ปุ่ม `Measure` แล้วจดเลขโดยไม่ดูหน่วย ทั้งที่ mV กับ V ต่างกันพันเท่า', 'สเปกเขียนเป็น RMS แต่ไปอ่านค่า Vpp มาเทียบ'],
      photos: [{f: 'scr_scope_digital.jpg', t: 'ดูแถบขวาของจอ: CH1 เขียน 2.00 V/div และบนสุดเขียน M 200µs คือค่าต่อช่องที่ต้องอ่านก่อนดูเส้น'}, {f: 'oscilloscope.jpg', t: 'ปุ่มใหญ่ TIME/DIV ตรงกลาง และปุ่ม VOLTS/DIV ของแต่ละช่องด้านล่าง จอแบ่งเป็นตารางให้นับช่อง'}],
      q: {q: 'ตั้งไว้ 0.5 V/div และเส้นสูงจากยอดถึงยอด 6 ช่อง สัญญาณนี้กี่ Vpp', o: ['0.5 V', '3 V', '6 V'], a: 1, w: 'เราเอา 6 ช่องคูณ 0.5 V ต่อช่อง จึงได้ 3 Vpp เพราะความสูงบนจอต้องคูณกับค่าที่ป้ายเสมอ'}},
    {t: 'โพรบ 10x และชดเชยที่ CAL',
      p: 'โพรบส่วนใหญ่เป็นแบบ `10x` ซึ่งหารสัญญาณลงสิบเท่าก่อนเข้าสโคป สวิตช์ที่ด้ามโพรบกับค่าโพรบในเมนูช่องของสโคปจึง **ต้องตั้งให้ตรงกัน** ไม่อย่างนั้นตัวเลขบนจอจะผิดสิบเท่า ทุกครั้งที่เสียบโพรบเข้าช่องใหม่ ให้แตะขั้ว `CAL` แล้วไขสกรูชดเชยจน **ยอดของคลื่นสี่เหลี่ยมแบน** ก่อนเอาไปวัดบอร์ด',
      say: ['โพรบคือสายวัดของสโคป ปลายแหลมใช้แตะจุดที่จะดู และปากคีบสีดำคือสายกราวด์ที่ต้องหนีบกับ GND',
        'โพรบส่วนใหญ่เป็นแบบ 10x หมายความว่ามันหารสัญญาณลงสิบเท่าก่อนส่งเข้าสโคป เพื่อไม่ให้ไปรบกวนวงจรมาก',
        'ก่อนใช้งาน เราแตะโพรบที่ขั้ว CAL บนหน้าเครื่อง ขั้วนี้ส่งคลื่นสี่เหลี่ยมออกมาให้ใช้ปรับโพรบ',
        'ดูที่จอ มุมของคลื่นพุ่งขึ้นเป็นหนาม แปลว่าโพรบชดเชยเกิน ถ้ามุมมนแปลว่าชดเชยขาด',
        'เราไขสกรูเล็กบนโพรบไปเรื่อย ๆ จนยอดของคลื่นแบนราบ ตอนนั้นโพรบจึงพร้อมใช้',
        'อีกเรื่องคือสวิตช์ที่ด้ามโพรบกับค่าในเมนูช่องของสโคปต้องตรงกัน ถ้าโพรบเป็น 10x แต่สโคปตั้ง 1x ตัวเลขทุกค่าจะน้อยไปสิบเท่า',
        'ตัวอย่างเช่นสัญญาณจริง 5 โวลต์ จะถูกอ่านเป็นแค่ 0.5 โวลต์ ซึ่งทำให้เราสรุปผิดทั้งบอร์ด',
        'สิ่งที่ต้องจำคือ ทุกครั้งที่เสียบโพรบ ให้ชดเชยที่ CAL และเช็กว่าตั้ง 10x ตรงกันทั้งสองฝั่ง'],
      kv: [['มุมพุ่งขึ้น', 'โพรบชดเชยเกิน'], ['มุมมน', 'โพรบชดเชยขาด'], ['ยอดแบน', 'โพรบพร้อมใช้งาน'], ['การต่อ', 'ปลายแหลมแตะจุดที่จะดู ส่วนปากคีบกราวด์ต้องหนีบที่ GND']],
      mis: ['โพรบตั้ง 10x แต่สโคปยังตั้ง 1x ทำให้ **ตัวเลขผิดไปสิบเท่า**', 'เสียบโพรบเข้าช่องใหม่แล้ว **ไม่ได้ชดเชย** ขอบสัญญาณและแอมพลิจูดเลยเพี้ยน', 'หนีบปากคีบกราวด์ที่จุดมีไฟ สโคปที่เสียบปลั๊กมีขาดินทำให้ไฟ **ลัดลงดิน** จนเกิดประกายและของเสีย'],
      photos: [{f: 'scope_probe_x1x10.jpg', t: 'ด้ามสีส้มมีสวิตช์เลื่อน X1 กับ X10 ปากคีบดำคือสายกราวด์ และปลายสายอีกข้างเป็นหัว BNC เสียบเข้าช่อง'}, {f: 'scr_scope_square.jpg', t: 'ขั้วเล็กที่เขียน CAL 1kHz .5V ใต้ปุ่ม INTENSITY คือที่แตะโพรบเพื่อชดเชย และเส้นล่างบนจอคือคลื่นสี่เหลี่ยม'}],
      q: {q: 'สวิตช์ที่ด้ามโพรบเป็น x10 แต่เมนูช่องตั้งเป็น 1x จออ่านได้ 0.33 V ค่าจริงคือเท่าไร', o: ['0.033 V', '0.33 V', '3.3 V'], a: 2, w: 'โพรบหารสัญญาณสิบเท่าแต่สโคปไม่ได้คูณกลับ เลขบนจอจึงน้อยไปสิบเท่า ค่าจริงคือ 3.3 V'}},
    {t: 'trigger ทำให้เส้นนิ่ง',
      p: '`trigger` บอกสโคปให้เริ่มวาดที่จุดเดิมของสัญญาณทุกครั้ง เราต้องตั้ง **ระดับให้อยู่ในช่วงที่สัญญาณผ่าน** และเลือกว่าจะจับที่ขอบขึ้นหรือขอบลง ถ้าโหมด `Auto` หาจุดไม่เจอ สโคปก็วาดต่อไปเรื่อย ๆ จนเส้นวิ่ง ส่วน `Normal` จะรอจนเจอจุด และ `Single` จับภาพเดียวแล้วหยุด เหมาะกับการดู **ลำดับเปิดไฟ** ตอนกดเปิดเครื่อง',
      say: ['สัญญาณที่วนซ้ำไปเรื่อย ๆ จะวาดทับกันบนจอ ถ้าสโคปเริ่มวาดคนละจุดในแต่ละรอบ เส้นก็จะวิ่งจนอ่านไม่ได้',
        'trigger คือคำสั่งที่บอกสโคปว่าให้เริ่มวาดเมื่อสัญญาณผ่านระดับที่เราตั้ง ในทิศทางที่เราเลือก',
        'ตอนนี้ระดับ trigger ตั้งไว้ 5 โวลต์ แต่สัญญาณขึ้นไปแค่ 4 โวลต์ สโคปจึงหาจุดไม่เจอ และเส้นวิ่งไปเรื่อย ๆ',
        'ดูลูกศรสีแดงทางขวาของจอ พอเราหมุนปุ่ม LEVEL ลงมาที่ 1 โวลต์ ซึ่งอยู่ในช่วงที่สัญญาณผ่าน เส้นก็หยุดนิ่งทันที',
        'ปุ่ม SLOPE เลือกว่าจะจับตอนสัญญาณกำลังขึ้นหรือกำลังลง ถ้าเปลี่ยนเป็นขอบลง เส้นจะเริ่มที่ช่วงขาลงแทน',
        'โหมด Auto จะวาดต่อไปแม้หาจุดไม่เจอ โหมด Normal จะรอจนเจอ ส่วนโหมด Single จะจับภาพเดียวแล้วหยุด',
        'Single เหมาะกับเหตุการณ์ที่เกิดครั้งเดียว เช่นรางไฟตอนกดเปิดเครื่อง',
        'สิ่งที่ต้องจำคือ ถ้าเส้นวิ่ง ให้เช็ก trigger ก่อนโทษบอร์ด'],
      kv: [['ลูกศรด้านขวาของจอ', 'ระดับ trigger'], ['สามเหลี่ยมด้านซ้าย', 'ขีด 0 V ของเส้นสีนั้น'], ['Trig’d', 'สโคปเจอจุดที่ตั้งไว้แล้ว'], ['ถ้าไม่ได้ตั้ง', 'ภาพหลายรอบซ้อนกันจนเป็นปื้น']],
      mis: ['เห็นเส้นวิ่งแล้วโทษบอร์ด ทั้งที่จริง **trigger ยังจับไม่ได้**', 'ตั้งระดับ trigger ไว้นอกช่วงที่สัญญาณขึ้นลง สโคปเลยหาจุดไม่เจอ', 'ใช้ Auto ดูเหตุการณ์ที่เกิดครั้งเดียว ภาพจึงหายไปก่อนที่จะอ่านทัน'],
      photos: [{f: 'scr_scope_digital.jpg', t: 'หมวด TRIGGER ด้านขวามีปุ่ม Level กับปุ่ม Auto Normal Single และมุมขวาบนของจอบอกว่าจับขอบ (Edge) ที่ระดับ L เท่าไร'}],
      q: {q: 'ถ้าอยากดูรางไฟตอนกดเปิดเครื่องซึ่งเกิดแค่ครั้งเดียว ควรใช้โหมดไหน', o: ['Auto', 'Normal', 'Single'], a: 2, w: 'โหมด Single รอจุดแรกแล้วจับไว้ภาพเดียว ภาพตอนเปิดเครื่องจึงค้างอยู่บนจอให้อ่านได้'}},
    {t: 'ripple และลำดับเปิดไฟ',
      p: 'ripple คือระลอกเล็ก ๆ ที่ขี่อยู่บนรางไฟตรง ถ้าตั้ง 5 V/div ระลอก 50 mV จะสูงแค่ 0.01 ช่อง จึง **มองไม่เห็น** เราต้องเปิด `AC coupling` เพื่อตัดระดับ DC ออกแล้วซูมเป็น mV และต้อง **จำไว้ว่ายังเปิด AC อยู่** ส่วนลำดับเปิดไฟให้ดู 4 ช่องพร้อมกัน โดยตั้ง `Single` trigger ไว้ที่รางแรก',
      say: ['รางไฟตรงบนบอร์ดไม่ได้เรียบสนิท มันมีระลอกเล็ก ๆ ขี่อยู่ เราเรียกระลอกนี้ว่า ripple',
        'ถ้า ripple มากเกินเกณฑ์ ชิปที่ใช้ไฟจากรางนั้นอาจทำงานผิดพลาด จึงต้องวัดให้ได้ค่าจริง',
        'ดูที่จอ ตอนนี้ตั้ง 5 โวลต์ต่อช่อง รางไฟ 12 โวลต์เป็นเส้นแบน และระลอก 50 มิลลิโวลต์สูงแค่ 0.01 ช่อง จึงมองไม่เห็น',
        'เราเปิด AC coupling เพื่อตัดระดับ 12 โวลต์ออก แล้วหมุนลดลงทีละขั้นจนเหลือ 20 มิลลิโวลต์ต่อช่อง',
        'ตอนนี้ระลอกสูง 2.5 ช่อง คูณ 20 มิลลิโวลต์ ได้ 50 มิลลิโวลต์ยอดถึงยอด',
        'อีกงานหนึ่งคือดูลำดับเปิดไฟ เราต่อโพรบสี่ช่องกับสี่ราง ตั้ง Single trigger ที่รางแรก แล้วกดเปิดเครื่อง',
        'อ่านจากซ้ายไปขวาว่ารางไหนขึ้นก่อน และจำไว้ว่าแต่ละสีตั้ง volts ต่อ div ไม่เท่ากัน เส้นที่สูงกว่าจึงไม่ได้แปลว่าแรงดันสูงกว่า',
        'สิ่งที่ต้องจำคือ ถ้าเปิด AC อยู่ ห้ามอ่านระดับ DC จากจอ'],
      kv: [['AC 20 mV/div', 'ระลอกสูง 2.5 ช่อง เท่ากับ 50 mVpp'], ['ถ้าลำดับผิด', 'ชิปอาจไม่เริ่มทำงาน หรือเสียได้'], ['ค่าที่ตั้งและจุดแตะ', 'ให้ทำตามใบงาน'], ['bandwidth', 'ควรเลือกสโคปที่สูงกว่าความถี่สัญญาณ **3–5 เท่า**']],
      mis: ['ลืมว่ายังเปิด AC อยู่ แล้วอ่านระดับ DC จากจอ', 'แต่ละสีตั้ง volts/div ไม่เท่ากัน **เส้นที่อยู่สูงกว่าจึงไม่ได้แปลว่าแรงดันสูงกว่า**', 'เห็นขอบพุ่งแล้วสั่นก็โทษบอร์ดทันที โดยยังไม่ได้เช็กสายกราวด์ของโพรบ'],
      photos: [{f: 'scr_scope_digital.jpg', t: 'แถบ CH2 ขวาของจอเขียน AC 20.0 mV/div คือช่องที่เปิด AC และซูมเป็น mV ส่วนปุ่มกับหัว BNC สี่สีด้านล่างคือสี่ช่อง สีตรงกับเส้นบนจอ'}],
      q: {q: 'ถ้าเห็นรางไฟขึ้นแล้วร่วง วนซ้ำไปเรื่อย ๆ น่าจะเกิดอะไรขึ้น', o: ['ปกติ รางกำลังเข้าที่', 'วงจรป้องกันตัดไฟแล้วลองเปิดใหม่ เพราะมีอะไรดึงกระแสเกิน', 'ตั้ง time/div ผิด'], a: 1, w: 'ภาพแบบนี้เรียกว่า hiccup คือวงจรป้องกันตัดไฟแล้วเปิดใหม่ซ้ำ ๆ ซึ่งมักเกิดจากมีอะไรดึงกระแสเกิน'}}
  ],
  draw(api) {
    I = api.iso(K, 140, 250);
    const {box, text, P} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    F = (u, v) => P(u, FACE_Y, FACE_Z - v);
    let s = I.grid(-2, 16, -7, 6, 2);
    s += box(0, 0, 0, 10.5, 2.5, 6, 'x6-body') + box(.3, 2.5, 0, .6, .2, .2, 'x6-foot') + box(9.6, 2.5, 0, .6, .2, .2, 'x6-foot');
    for (let k = 0; k < 4; k++) s += I.line([10.5, .4 + k * .5, 2], [10.5, .4 + k * .5, 5], 'x6-gd');
    const [ox, oy] = P(0, FACE_Y, FACE_Z);
    let f = `<rect class="x6-bez" x=".2" y=".15" width="6.6" height="5.55" rx=".16"/><rect class="x6-scr" x=".35" y=".3" width="6.3" height="5.25" rx=".08"/><g transform="translate(.5 .45) scale(.75)">`;
    for (let i = 1; i < COLS; i++) f += `<line class="x6-gd" x1="${i}" y1="0" x2="${i}" y2="${ROWS}"/>`;
    for (let j = 1; j < ROWS; j++) f += `<line class="x6-gd" x1="0" y1="${j}" x2="${COLS}" y2="${j}"/>`;
    f += `<line class="x6-ax" x1="4" y1="0" x2="4" y2="${ROWS}"/><line class="x6-ax" x1="0" y1="3" x2="${COLS}" y2="3"/><g id="x6-tr"></g><rect id="x6-cell" class="x6-cell" width="1" height="1" style="opacity:0"/><line id="x6-cur" class="x6-cur" x1="0" y1="0" x2="0" y2="${ROWS}" style="opacity:0"/></g>`;
    f += txt(6.45, .78, '', 'x6-st', 'end', 'x6-st') + txt(.62, .78, '', 'x6-ms', 'start', 'x6-ms');
    f += `<rect class="x6-strip" x=".5" y="5.0" width="6" height=".45"/>` + txt(.6, 5.34, '', 'x6-lt', 'start', 'x6-lb');
    f += `<rect class="x6-hl" id="x6-hstrip" x=".42" y="4.93" width="6.16" height=".6"/><rect class="x6-hl" id="x6-hscr" x=".25" y=".2" width="6.5" height="5.45"/>`;
    // front panel: vertical, horizontal, trigger, channel, probe terminals
    const kn = (id, x, y, r, lab) => `<circle class="x6-kb" cx="${x}" cy="${y}" r="${r}"/><g transform="translate(${x} ${y})"><line class="x6-kp" id="${id}" x1="0" y1="0" x2="0" y2="${-r * .8}"/></g>` + txt(x, y + r + .36, lab, 'x6-pl');
    const bt = (id, x, y, w, lab, cls = 'x6-btn', tid = '') => `<rect class="${cls}" id="${id}" x="${x}" y="${y}" width="${w}" height=".42" rx=".07"/>` + txt(x + w / 2, y + .29, lab, 'x6-bt', 'middle', tid);
    f += txt(7.6, .42, 'VERTICAL', 'x6-sec') + txt(9.4, .42, 'HORIZONTAL', 'x6-sec');
    f += kn('x6-kv', 7.6, 1.15, .45, 'VOLTS/DIV') + kn('x6-kt', 9.4, 1.15, .45, 'TIME/DIV');
    f += bt('x6-bch', 7.15, 2.3, .9, 'CH1', 'x6-ch') + bt('x6-bauto', 8.95, 2.3, .9, 'AUTO', 'x6-btn x6-ga');
    f += `<line class="x6-gd" x1="6.95" y1="2.95" x2="10.2" y2="2.95"/>` + txt(8.55, 3.2, 'TRIGGER', 'x6-sec') + kn('x6-kl', 7.6, 3.75, .32, 'LEVEL');
    f += bt('x6-bslope', 8.75, 3.35, 1.35, 'SLOPE ↑', 'x6-btn', 'x6-slope') + bt('x6-bmode', 8.75, 3.9, 1.35, 'MODE AUTO', 'x6-btn', 'x6-mode') + bt('x6-bsingle', 8.75, 4.45, 1.35, 'SINGLE');
    SEQ.forEach((R, r) => { const x = 7.3 + r * .48; f += `<circle class="x6-bring" style="stroke:${R.c}" cx="${x}" cy="5.55" r=".23"/><circle class="x6-bnc" cx="${x}" cy="5.55" r=".17"/><circle class="x6-pin" cx="${x}" cy="5.55" r=".05"/>` + txt(x, 5.2, String(r + 1), 'x6-pl'); });
    f += `<rect class="x6-hl" id="x6-hbnc" x="7.0" y="5.0" width=".6" height=".85"/><rect class="x6-hl" id="x6-hbnc4" x="7.0" y="5.0" width="1.98" height=".85"/>`;
    f += `<rect class="x6-cal" x="9.05" y="5.35" width=".2" height=".45"/><rect class="x6-cal" x="9.7" y="5.35" width=".2" height=".45"/>` + txt(9.45, 5.2, 'CAL  ⏚', 'x6-pl');
    f += `<rect class="x6-hl" id="x6-hkv" x="7.05" y=".6" width="1.1" height="1.5"/><rect class="x6-hl" id="x6-hkt" x="8.85" y=".6" width="1.1" height="1.5"/><rect class="x6-hl" id="x6-hkl" x="7.15" y="3.33" width=".9" height="1.2"/>`;
    f += `<rect class="x6-hl" id="x6-hauto" x="8.88" y="2.23" width="1.04" height=".56"/><rect class="x6-hl" id="x6-htrig" x="8.68" y="3.28" width="1.49" height="1.66"/><rect class="x6-hl" id="x6-hcal" x="8.9" y="5.25" width="1.2" height=".65"/><rect class="x6-hl" id="x6-hch" x="7.08" y="2.23" width="1.04" height=".56"/>`;
    s += `<g class="x6-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>`;
    s += text(5.2, 0, 6, 'ออสซิลโลสโคป', 'nm', -12);
    // board
    s += box(10.5, -5, 0, 3, 2.5, .2).replace(/class="(ft|fl|fr) "/g, 'class="x6-pcb"') + box(11.1, -4.5, .2, 1.2, 1.2, .3, 'x6-ic');
    { const [px, py] = P(11.3, -4.3, .5); s += `<circle class="x6-p1" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6"/>`; }
    s += text(11.7, -3.9, .5, 'U1', 'x6-icl', 4);
    for (const [x, y] of [[12.7, -4.4], [12.7, -3.95], [10.9, -3.5]]) s += box(x, y, .2, .4, .22, .14, 'x6-mlcc');
    s += text(12.9, -4.6, .2, 'C1', 'x6-silk', 0) + text(12.9, -4.15, .2, 'C2', 'x6-silk', 0);
    s += `<g id="x6-xc" style="opacity:0">${[1, 2, 3].map(r => { const [bx, by] = F(7.3 + r * .48, 5.55), [ex, ey] = I.P(11.2 + r * .55, -2.65, .22); return `<path class="x6-xcab" style="stroke:${SEQ[r].c}" d="M${bx.toFixed(1)} ${by.toFixed(1)} C${bx.toFixed(1)} ${(by + 80).toFixed(1)} ${ex.toFixed(1)} ${(ey - 90).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}"/><circle class="x6-xtip" cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3"/>`; }).join('')}</g>`;
    const pad = (x, y) => I.poly([[x - .25, y - .25, .21], [x + .25, y - .25, .21], [x + .25, y + .25, .21], [x - .25, y + .25, .21]], 'x6-pad');
    s += pad(13, -3) + pad(10.9, -2.85) + text(13, -3, .2, 'TP', 'x6-silk', 24) + text(10.9, -2.85, .2, 'GND', 'x6-silk', 24) + text(12, -5, .2, 'บอร์ด', 'nm', -16);
    s += `<polygon class="x6-hl" id="x6-hgnd" points="${I.pts([[10.45, -3.3, .22], [11.35, -3.3, .22], [11.35, -2.4, .22], [10.45, -2.4, .22]])}"/>`;
    s += `<polygon class="x6-hl" id="x6-htp" points="${I.pts([[12.55, -3.45, .22], [13.45, -3.45, .22], [13.45, -2.55, .22], [12.55, -2.55, .22]])}"/>`;
    // probe: cable, ground lead, body with x1/x10 switch (moves as one group)
    s += `<path class="x6-cab" id="x6-cab"/><path class="x6-gl" id="x6-gl"/><g id="x6-clip"><rect class="x6-clip" x="-5" y="-12" width="10" height="12" rx="2"/></g>`;
    s += `<g id="x6-probe"><polygon class="x6-pb" points="-7,-92 7,-92 5,-16 -5,-16"/><polygon class="x6-ptip" points="-2,-16 2,-16 0,0"/><rect class="x6-ring" x="-7.5" y="-30" width="15" height="5"/><rect class="x6-swb" x="-9" y="-74" width="18" height="24" rx="3"/>${'<text id="x6-sw" class="x6-sw" x="0" y="-64" text-anchor="middle">x10</text>'}<g transform="translate(0 -42)"><circle class="x6-screw" r="4"/><line id="x6-slot" class="x6-slot" x1="-3" y1="0" x2="3" y2="0"/></g></g>`;
    for (let k = 0; k < 4; k++) s += `<circle class="x6-dot" id="x6-d${k}" r="4.5"/>`;
    return s;
  },
  init(api) { probeAt = spots().tp[0]; probeTo(api, 'tp', 0); knobs(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); cell(api, null); api.q('#x6-cur').style.opacity = 0; api.q('#x6-xc').style.opacity = 0; rot(api, '#x6-slot', 0);
    CT++; Object.assign(SC, {amb: k === 2 ? 'roll' : 'sweep', ro: 0, cur: false});
    Object.assign(S, {ruler: 0, held: null, lastTc: null, mode: 'auto', slope: 1, chX: 10, probeX: 10, comp: 0, cpl: 'DC'});
    if (k === 0) { setSig('A'); S.vi = 7; S.ti = 12; S.lvl = 0; S.ruler = 3; }
    if (k === 1) { setSig('CAL'); S.comp = .8; S.vi = 7; S.ti = 11; S.lvl = 2.5; S.tpSig = 'A'; }
    if (k === 2) { setSig('A'); S.vi = 7; S.ti = 12; S.lvl = 1; }
    if (k === 3) { setSig('RAIL'); S.cpl = 'AC'; S.vi = 1; S.pat = 0; S.lvl = 0; }
    probeTo(api, k === 1 ? 'cal' : 'tp', 0);
    knobs(api); paint(api); readout(api, k === 3 ? railNote() : '');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // keeps the scene moving while the teacher talks: the trace sweeps, the signal runs up the probe cable.
    // cue() below changes the settings and what is pointed at for each sentence.
    const t0 = performance.now();
    do {
      const a = SC.amb;
      if (a === 'seq') {
        const cur = api.q('#x6-cur');
        await api.tween(2600, (e, t) => { paint(api, {seq: Math.min(1, t * 1.3)}); if (SC.cur) { cur.style.opacity = 1; cur.setAttribute('x1', (t * COLS).toFixed(2)); cur.setAttribute('x2', (t * COLS).toFixed(2)); } else cur.style.opacity = 0; });
      } else if (a === 'roll') {
        const r0 = SC.ro; SC.ro += 11;
        await Promise.all([api.tween(1500, (e, t) => paint(api, {roll: per() * (r0 + t * 11)})), flowDots(api, 1500)]);
      } else {
        await Promise.all([api.tween(1300, (e, t) => paint(api, {frac: t})), flowDots(api, 1300)]);
      }
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); cell(api, null); api.q('#x6-cur').style.opacity = 0; paint(api); api.chip(null); hl(api, null);
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [sx, sy] = I.P(3.2, FACE_Y, FACE_Z), chip = (t, c) => api.chip(sx - 60, sy - 24, t, c);
    const tchip = (t, c) => api.chip(...I.P(13, -3, 4.4), t, c);
    const upd = () => { knobs(api); paint(api); readout(api, S.view === 'rail' ? railNote() : ''); };
    const wait = ms => api.sleep(ms);
    cell(api, null);
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x6-htp'); tchip('TP CLK บนบอร์ด'); }
      if (i === 1) { hl(api, 'x6-hstrip', 'x6-hscr'); chip('Measure ยังขึ้นเลข แต่เลขอาจผิด', 'bad'); }
      if (i === 2) go(async () => { for (const [h, t] of [['x6-hch', 'สวิตช์ด้ามกับเมนูช่องตรงกันไหม'], ['x6-hcal', 'ชดเชยโพรบที่ขั้ว CAL'], ['x6-hstrip', 'ป้ายต้องเป็น DC ไม่ใช่ AC'], ['x6-hkl', 'ตั้ง LEVEL ให้เส้นนิ่ง']]) { if (!live()) return; hl(api, h); chip(t); await wait(1300); } });
      if (i === 3) go(async () => { hl(api, 'x6-hkt'); chip('Freq: เห็นหลายรอบ'); await wait(1800); if (live()) chip('Rise: ลด time/div จนขอบกินหลายช่อง'); });
      if (i === 4) { hl(api, null); api.chip(null); }
      return;
    }
    if (k === 0) {
      SC.amb = 'sweep';
      if (i === 0) { hl(api, 'x6-hscr'); chip('สโคปวาดแรงดันเทียบกับเวลา'); }
      if (i === 1) go(async () => { hl(api, 'x6-hscr'); chip('มิเตอร์ได้เลขเดียว สโคปเห็นทั้งรูปคลื่น'); await wait(1800); if (live()) { hl(api, 'x6-htp'); tchip('ใช้ดูรางไฟและสัญญาณบนบอร์ด'); } });
      if (i === 2) go(async () => { hl(api, 'x6-htp'); tchip('โพรบแตะ TP สัญญาณวิ่งเข้า CH1'); await wait(1600); if (live()) hl(api, 'x6-htp', 'x6-hbnc'); });
      if (i === 3) go(async () => { hl(api, 'x6-hstrip'); chip(`อ่านป้าย: ${lblV(vdiv())} ต่อช่อง ${lblT(tdiv())} ต่อช่อง`);
        for (let n = 0; n < COLS; n++) { if (!live()) return; cell(api, n, 3); await wait(260); } for (let n = 0; n < ROWS; n++) { if (!live()) return; cell(api, 3, n); await wait(260); } if (live()) cell(api, null); });
      if (i === 4) go(async () => { S.ruler = 1; upd(); hl(api, 'x6-hscr'); if (!M) return; const top = toV(M.mx), n = Math.round(M.pp / vdiv());
        for (let j = 1; j <= n; j++) { if (!live()) return; cell(api, 7.1, top + j - 1); chip(`${j} ช่อง × ${lblV(vdiv())} = ${lblV(j * vdiv())}`); await wait(600); } if (live()) chip('สูง 4 ช่อง × 2 V = 8 Vpp'); });
      if (i === 5) go(async () => { S.ruler = 3; upd(); if (!M?.f) return; const top = toV(M.mx), pd = Math.round(1 / M.f / tdiv()), x0 = 4 - pd / 4;
        for (let j = 1; j <= pd; j++) { if (!live()) return; cell(api, x0 + j - 1, top - .75, 1, .5); chip(`${j} ช่อง × ${lblT(tdiv())}`); await wait(550); } if (live()) chip('หนึ่งรอบ 5 ช่อง × 1 ms = 5 ms → 200 Hz'); });
      if (i === 6) go(async () => { S.ruler = 0; setSig('A'); S.vi = 7; S.ti = 12; S.lvl = 0; upd(); hl(api, 'x6-hstrip'); chip('สัญญาณ A ที่ 2 V/div'); await wait(1500); if (!live()) return;
        setSig('B'); autoScale(); upd(); card0(api); hl(api, 'x6-hauto'); press(api, 'x6-bauto'); chip('สัญญาณ B แล้วกด AUTO'); await wait(1500); if (!live()) return;
        hl(api, 'x6-hstrip'); chip(`สูงพอ ๆ กัน แต่ป้าย ${lblV(vdiv())}/div ต่างกันสิบเท่า`, 'may'); });
      if (i === 7) { setSig('A'); S.vi = 7; S.ti = 12; S.lvl = 0; S.ruler = 3; upd(); card0(api); hl(api, 'x6-hstrip'); chip('อ่านป้ายก่อนดูเส้นทุกครั้ง'); }
    }
    if (k === 1) {
      SC.amb = 'sweep';
      if (i === 0) go(async () => { hl(api, 'x6-htp'); tchip('ปลายแหลมแตะจุดที่จะดู'); await probeTo(api, 'tp', 500); await wait(1300); if (live()) { hl(api, 'x6-hgnd'); tchip('ปากคีบดำหนีบ GND'); } });
      if (i === 1) go(async () => { hl(api, null); tchip('สวิตช์ x10 หารสัญญาณลงสิบเท่า'); const b = api.q('#x6-probe .x6-swb'); await api.tween(1600, (e, t) => b.style.opacity = (.55 + .45 * Math.cos(t * Math.PI * 6)).toFixed(2)); b.style.opacity = 1; });
      if (i === 2) go(async () => { hl(api, 'x6-hcal'); chip('แตะขั้ว CAL คลื่นสี่เหลี่ยมจากสโคปเอง'); await probeTo(api, 'cal'); if (!live()) return; setSig('CAL'); S.comp = .8; S.vi = 7; S.ti = 11; S.lvl = 2.5; upd(); card1(api); });
      if (i === 3) go(async () => { if (S.sig !== SIG.CAL) { await probeTo(api, 'cal', 400); setSig('CAL'); S.vi = 7; S.ti = 11; S.lvl = 2.5; } S.comp = .8; upd(); hl(api, 'x6-hscr'); chip('มุมพุ่ง = ชดเชยเกิน', 'bad'); await wait(1700); if (!live()) return;
        await api.tween(900, e => { S.comp = .8 - 1.4 * e; }); if (!live()) return; upd(); chip('มุมมน = ชดเชยขาด', 'may'); await wait(1700); if (!live()) return; await api.tween(900, e => { S.comp = -.6 + 1.4 * e; }); if (live()) { upd(); chip('กลับมาที่ชดเชยเกิน', 'bad'); } });
      if (i === 4) go(async () => { if (S.sig !== SIG.CAL) { await probeTo(api, 'cal', 400); setSig('CAL'); S.vi = 7; S.ti = 11; S.lvl = 2.5; } const c0 = S.comp || .8; chip('ไขสกรูทีละนิด ดูยอดคลื่น');
        await api.tween(3200, (e, t) => { S.comp = c0 * (1 - e); rot(api, '#x6-slot', t * 900); }); if (!live()) return; S.comp = 0; upd(); card1(api); chip('ยอดแบนแล้ว โพรบพร้อมใช้'); });
      if (i === 5) { if (S.sig === SIG.CAL) S.comp = 0; S.chX = 1; upd(); card1(api); hl(api, 'x6-hch', 'x6-hstrip'); press(api, 'x6-bch'); chip(`โพรบ x10 แต่เมนูช่องตั้ง 1x ป้ายเป็นสีแดง`, 'bad'); }
      if (i === 6) { S.chX = 1; upd(); card1(api); hl(api, 'x6-hscr'); chip(`จริง 5 V จออ่านได้แค่ ${fV(M?.pp)}`, 'bad'); }
      if (i === 7) go(async () => { S.chX = 10; S.comp = 0; upd(); card1(api); hl(api, 'x6-hch'); chip('ตั้ง 10x ตรงกันทั้งสองฝั่ง'); await wait(1600); if (!live()) return; hl(api, 'x6-htp'); await probeTo(api, 'tp'); if (!live()) return; setSig('A'); S.vi = 7; S.ti = 12; S.lvl = 0; upd(); card1(api); chip('ชดเชยแล้ว จึงย้ายไปแตะบอร์ด'); });
    }
    if (k === 2) {
      if (i <= 2) { S.lvl = 5; S.slope = 1; S.mode = 'auto'; SC.amb = 'roll'; upd(); card2(api); }
      if (i === 0) { hl(api, 'x6-hscr'); chip('เริ่มวาดคนละจุดทุกรอบ เส้นจึงวิ่ง', 'bad'); }
      if (i === 1) { hl(api, 'x6-htrig', 'x6-hkl'); chip('trigger: เริ่มวาดเมื่อผ่านระดับที่ตั้ง'); }
      if (i === 2) { hl(api, 'x6-hkl', 'x6-hscr'); chip('ระดับ 5 V สูงกว่ายอด 4 V ไม่เจอจุด', 'bad'); }
      if (i === 3) go(async () => { hl(api, 'x6-hkl', 'x6-hscr'); chip('หมุน LEVEL ลงมาที่ 1 V'); const l0 = S.lvl; await api.tween(1800, e => { S.lvl = l0 + (1 - l0) * e; knobs(api); }); if (!live()) return; S.lvl = 1; SC.amb = 'sweep'; upd(); card2(api); chip('ระดับ 1 V อยู่ในช่วงสัญญาณ เส้นนิ่งทันที'); });
      if (i === 4) go(async () => { S.lvl = 1; S.mode = 'auto'; SC.amb = 'sweep'; hl(api, 'x6-htrig'); press(api, 'x6-bslope'); S.slope = -1; upd(); card2(api); chip('ขอบลง: เส้นเริ่มที่ช่วงขาลง'); await wait(2400); if (!live()) return; press(api, 'x6-bslope'); S.slope = 1; upd(); card2(api); chip('ขอบขึ้น: เส้นเริ่มที่ช่วงขาขึ้น'); });
      if (i === 5) go(async () => { S.lvl = 1; S.slope = 1; SC.amb = 'sweep'; hl(api, 'x6-htrig'); for (const [m, t] of [['auto', 'Auto วาดต่อแม้หาจุดไม่เจอ'], ['normal', 'Normal รอจนเจอจุด'], ['single', 'Single จับภาพเดียวแล้วหยุด']]) { if (!live()) return; press(api, m === 'single' ? 'x6-bsingle' : 'x6-bmode'); S.mode = m; S.held = null; upd(); card2(api); chip(t); await wait(1500); } });
      if (i === 6) { S.view = 'seq'; S.pat = 0; SC.amb = 'seq'; SC.cur = false; api.q('#x6-xc').style.opacity = 1; readout(api); hl(api, 'x6-hscr', 'x6-hbnc4'); press(api, 'x6-bsingle'); chip('Single จับรางไฟตอนกดเปิดเครื่อง'); }
      if (i === 7) { api.q('#x6-xc').style.opacity = 0; setSig('A'); S.lvl = 1; S.slope = 1; S.mode = 'auto'; S.held = null; SC.amb = 'sweep'; upd(); card2(api); hl(api, 'x6-hkl'); chip('เส้นวิ่ง เช็ก trigger ก่อนโทษบอร์ด', 'may'); }
    }
    if (k === 3) {
      if (i <= 4 || i === 7) { if (S.view === 'seq') { setSig('RAIL'); api.q('#x6-xc').style.opacity = 0; } SC.amb = 'sweep'; SC.cur = false; }
      if (i === 0) { S.cpl = 'DC'; S.vi = 8; S.ruler = 0; upd(); card3(api); hl(api, 'x6-htp'); tchip('โพรบแตะรางไฟ 12 V'); }
      if (i === 1) { hl(api, 'x6-hscr'); chip('ripple เกินเกณฑ์ ชิปที่ใช้รางนี้อาจทำงานผิด', 'may'); }
      if (i === 2) { S.cpl = 'DC'; S.vi = 8; upd(); card3(api); hl(api, 'x6-hkv', 'x6-hscr'); chip('5 V/div DC: 12 V เป็นเส้นแบน ระลอกสูง 0.01 ช่อง'); }
      if (i === 3) go(async () => { S.cpl = 'AC'; upd(); card3(api); hl(api, 'x6-hstrip'); chip('เปิด AC coupling ตัด 12 V ออก'); await wait(1200);
        for (const vi of [6, 3, 2, 1]) { if (!live()) return; S.vi = vi; hl(api, 'x6-hkv', 'x6-hscr'); upd(); card3(api); chip(`หมุน VOLTS/DIV เหลือ ${lblV(vdiv())}`); await wait(800); } });
      if (i === 4) go(async () => { S.cpl = 'AC'; S.vi = 1; S.ruler = 1; upd(); card3(api); hl(api, 'x6-hscr'); if (!M) return; const top = toV(M.mx);
        for (let j = 1; j <= 3; j++) { if (!live()) return; cell(api, 7.1, top + j - 1, 1, j < 3 ? 1 : .5); chip(`${j < 3 ? j : 2.5} ช่อง × 20 mV`); await wait(650); } if (live()) chip('2.5 ช่อง × 20 mV = 50 mVpp'); });
      if (i === 5) { S.ruler = 0; S.view = 'seq'; S.pat = 0; SC.amb = 'seq'; SC.cur = false; api.q('#x6-xc').style.opacity = 1; card3(api); readout(api); hl(api, 'x6-hbnc4', 'x6-htrig'); press(api, 'x6-bsingle'); chip('โพรบสี่ช่องต่อสี่ราง Single trigger ที่รางแรก'); }
      if (i === 6) go(async () => { S.view = 'seq'; SC.amb = 'seq'; SC.cur = true; api.q('#x6-xc').style.opacity = 1; hl(api, 'x6-hscr'); for (const R of SEQ) { if (!live()) return; chip(`อ่านซ้ายไปขวา: ${R.n} ขึ้น`); await wait(1000); } if (live()) chip('CH3 อยู่สูงสุด เพราะตั้ง 200 mV/div ไม่ใช่แรงดันสูงสุด', 'may'); });
      if (i === 7) { S.view = 'rail'; S.cpl = 'AC'; S.vi = 1; S.ruler = 0; upd(); card3(api); hl(api, 'x6-hstrip'); chip('ป้ายยังเขียน AC ห้ามอ่านระดับ DC จากจอ', 'may'); }
    }
  },
  lab: {
    name: 'วัด clock บนบอร์ด', run: 'ส่งค่าที่จด',
    photos: [{f: 'scope_probe_x1x10.jpg', t: 'ก่อนวัด ดูสวิตช์ X1 X10 บนด้ามสีส้มก่อน แล้วตั้งเมนูช่องให้ตรงกัน'}, {f: 'bnc_connector.jpg', t: 'หัว BNC ของสายโพรบ เสียบแล้วบิดวงแหวนที่มีร่องจนล็อก ขาทองตรงกลางคือสัญญาณ'}],
    say: ['ในแล็บนี้เราจะวัดสัญญาณ clock บนบอร์ดตามใบงาน และต้องจดค่า Max ความถี่ และ rise time',
      'คนที่ใช้สโคปก่อนหน้าตั้งค่าค้างไว้ผิดสองถึงสามอย่าง ปุ่ม Measure จะยังแสดงตัวเลข แต่ตัวเลขนั้นผิด',
      'ให้เช็กสวิตช์ที่ด้ามโพรบกับเมนูช่อง ชดเชยโพรบที่ขั้ว CAL ปิด AC coupling และตั้ง trigger ให้เส้นนิ่ง',
      'ความถี่ต้องอ่านตอนที่จอเห็นหลายรอบ ส่วน rise time ต้องลด time ต่อ div จนขอบกินหลายช่อง',
      'พิมพ์ค่าที่อ่านได้ลงช่อง แล้วกดปุ่มส่งค่าที่จดด้านล่าง'],
    enter(api) { CT++; api.chip(null); hl(api, null); hideDots(api); cell(api, null); api.q('#x6-cur').style.opacity = 0; api.q('#x6-xc').style.opacity = 0; newLab(api); },
    async go(api) {
      hl(api, 'x6-hscr');
      await api.tween(600, (e, t) => paint(api, {frac: t}));
      const sg = LAB.sig, a = LAB.ans;
      LAB.res = {mx: near(parseFloat(a.mx), sg.hi, .05), f: near(parseFloat(a.f) * 1e3, sg.f, .05), r: near(parseFloat(a.r) * 1e-6, .8 * sg.tr, .15)};
      LAB.res.ok = LAB.res.mx && LAB.res.f && LAB.res.r;
      readout(api); api.side(labSide(api)); hl(api, null);
      const [sx, sy] = I.P(3.2, FACE_Y, FACE_Z);
      api.chip(sx - 60, sy - 24, LAB.res.ok ? 'จดถูกทั้งสามค่า' : 'ยังคลาด ดูว่าตั้งอะไรผิด', LAB.res.ok ? '' : 'bad');
    }
  }
});
}
