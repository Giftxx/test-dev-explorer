/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 5 มัลติมิเตอร์ วัดอะไร ต่อยังไง
   Facts: TestBench/handbook/summary/p05_meter.py (+ general DMM practice that holds for any meter:
   auto/manual range, resolution per range, check the meter on a known source first).
   Real computation: every reading comes from the circuit (V = I × R, divider with 10 MΩ input, shunt in the loop,
   PSU current limit, fuse rating, R in parallel, ohmmeter test current), then is formatted by the chosen range. */
{
const E = TDX.api.esc;
let I, TP = {};
const D = ms => ms * 1.0;
/* sample values: marked ตัวอย่าง on screen */
const RAIL = 3.302, RAIL_RS = 0.01, PSU_V = 12, PSU_LIM = 3, LAMP_R = 48, R1 = 220, R45 = 1000, R46 = 1000;
const RIN = 10e6, SH_MA = 1, SH_A = 0.01, FUSE_MA = 0.5, FUSE_A = 10, ITEST = 0.5e-3, BEEP = 30, LEADS = 0.1, JOINT = 0.02, DIODE = 0.62;
const DIAL = {off: [-90, 'OFF'], vdc: [-130, 'V⎓'], vac: [-170, 'V~'], ohm: [-50, 'Ω'], cont: [-12, '·)))'], diode: [25, '▷|'], ma: [172, 'mA'], a: [142, 'A']};
const JX = {a: 68, ma: 132, com: 196, v: 260}, JN = {a: '10A', ma: 'mA µA', com: 'COM', v: 'VΩHz'};
const FUNC = {vdc: 'V', vac: 'V', ohm: 'Ω', cont: 'Ω', diode: 'D', ma: 'mA', a: 'A', off: null};
const RANGES = {
  V: [{m: .6, u: 'mV', s: 1e3, d: 1, n: '600 mV'}, {m: 6, u: 'V', s: 1, d: 3, n: '6 V'}, {m: 60, u: 'V', s: 1, d: 2, n: '60 V'}, {m: 600, u: 'V', s: 1, d: 1, n: '600 V'}],
  'Ω': [{m: 600, u: 'Ω', s: 1, d: 1, n: '600 Ω'}, {m: 6e3, u: 'kΩ', s: 1e-3, d: 3, n: '6 kΩ'}, {m: 6e4, u: 'kΩ', s: 1e-3, d: 2, n: '60 kΩ'}, {m: 6e5, u: 'kΩ', s: 1e-3, d: 1, n: '600 kΩ'}, {m: 6e6, u: 'MΩ', s: 1e-6, d: 3, n: '6 MΩ'}],
  mA: [{m: .06, u: 'mA', s: 1e3, d: 2, n: '60 mA'}, {m: .6, u: 'mA', s: 1e3, d: 1, n: '600 mA'}],
  A: [{m: 10, u: 'A', s: 1, d: 3, n: '10 A'}],
  D: [{m: 3, u: 'V', s: 1, d: 3, n: '3 V'}]
};
const M = {dial: 'off', red: 'v', range: -1, fuseMA: true, fuseA: true, ang: -90, rx: JX.v};
const S = {rp: null, bp: null, pw: true, psu: true, open: false, checked: false, swap: false, vt: 'rail', ri: -1, aj: 'ma', ac: 'series', ot: 'r1', opw: false,
  task: 'rail', cdial: 'vdc', cred: 'v', conn: 'across', cpw: 'on'};

/* ---------- maths ---------- */
function fmt(func, v, ri = -1) {
  if (!func) return {t: '', u: ''};
  const L = RANGES[func];
  if (v == null || !isFinite(v)) return {t: 'OL', u: (ri >= 0 ? L[Math.min(ri, L.length - 1)] : L[L.length - 1]).u};
  const r = ri >= 0 ? L[Math.min(ri, L.length - 1)] : v === 0 && func === 'V' ? L[1] : L.find(x => Math.abs(v) < x.m);
  if (!r || Math.abs(v) >= r.m) return {t: 'OL', u: (r || L[L.length - 1]).u};
  return {t: (v * r.s).toFixed(r.d), u: r.u, res: 10 ** -r.d / r.s, r};
}
const par = (a, b) => a * b / (a + b);
const nice = v => v >= 1 ? `${+v.toFixed(3)} A` : v >= 1e-3 ? `${+(v * 1e3).toFixed(1)} mA` : `${+(v * 1e6).toFixed(2)} µA`;
function meterPath(dial, red) {
  if (red === 'ma') return M.fuseMA ? {k: 'sh', R: SH_MA, j: 'ma'} : {k: 'open', blown: 'ma'};
  if (red === 'a') return M.fuseA ? {k: 'sh', R: SH_A, j: 'a'} : {k: 'open', blown: 'a'};
  if (dial === 'vdc' || dial === 'vac') return {k: 'v', R: RIN};
  if (dial === 'ohm' || dial === 'cont' || dial === 'diode') return {k: 'ohm'};
  return {k: 'open'};
}
/* one measurement on the lab bench. task: rail | r1 | lamp | psu, conn: across | series, pw: power while connecting */
function measure(task, dial, red, conn, pw) {
  const p = meterPath(dial, red), f = FUNC[dial], o = {f, val: null, lampI: 0, Im: 0, blow: null, spark: false, extV: 0};
  const shownCurrent = () => (f === 'mA' && p.j === 'ma') || (f === 'A' && p.j === 'a');
  if (task === 'lamp' && conn === 'series') {
    o.spark = pw === 'on'; // breaking a live loop
    if (p.k === 'v') { o.Im = PSU_V / (LAMP_R + RIN); o.val = PSU_V * RIN / (RIN + LAMP_R); }
    else if (p.k === 'sh') { o.Im = Math.min(PSU_V / (LAMP_R + p.R), PSU_LIM); o.val = shownCurrent() ? o.Im : f === 'V' ? 0 : f ? null : null; if (f === 'mA' || f === 'A') o.val = shownCurrent() ? o.Im : 0; }
    else if (p.k === 'ohm') { o.extV = PSU_V; o.val = f === 'D' ? null : (PSU_V + ITEST * LAMP_R) / ITEST; }
    else { o.val = f === 'Ω' || f === 'D' ? null : 0; }
    o.lampI = o.Im;
  } else if (task === 'rail' || task === 'r1' || task === 'psu' || task === 'lamp') {
    if (conn === 'series') return {...o, bad: 'noseries'};
    const lamp = task === 'lamp', src = task === 'psu' || lamp;
    const Vs = src ? PSU_V : (pw === 'on' ? RAIL : 0), Rs = src ? 0 : RAIL_RS;
    o.lampI = lamp ? PSU_V / LAMP_R : 0;
    if (p.k === 'sh') {
      o.Im = src ? Math.min(PSU_V / p.R, PSU_LIM) : Vs / (Rs + p.R);
      if (lamp) o.lampI = o.Im * p.R / LAMP_R;
      o.spark = o.Im > 1;
      o.val = (f === 'mA' || f === 'A') ? (shownCurrent() ? o.Im : 0) : f === 'V' ? 0 : null;
    } else if (p.k === 'v') { o.val = dial === 'vac' ? .01 + Math.random() * .4 : Vs * p.R / (p.R + Rs); o.Im = Vs / (p.R + Rs); }
    else if (p.k === 'ohm') {
      const R = lamp ? LAMP_R : task === 'psu' ? null : R1;
      o.extV = Vs;
      if (Vs > .05) o.val = f === 'D' ? Vs : (Vs + ITEST * (R || 0)) / ITEST;
      else o.val = f === 'D' ? (R && ITEST * R < 3 ? ITEST * R : null) : R;
    } else o.val = (f === 'Ω' || f === 'D') ? null : 0;
  }
  const lim = p.j === 'ma' ? FUSE_MA : FUSE_A;
  if (p.k === 'sh' && o.Im > lim) { o.blow = p.j; if (shownCurrent()) o.val = 0; if (task === 'lamp' && conn === 'series') o.lampI = 0; if (task === 'lamp' && conn === 'across') o.lampI = PSU_V / LAMP_R; }
  o.path = p;
  return o;
}

/* ---------- scene helpers ---------- */
const q = (api, s) => api.q(s);
function disp(api, f, opt = {}) {
  q(api, '#x5-dig').textContent = f.t;
  q(api, '#x5-unit').textContent = f.u || '';
  q(api, '#x5-auto').style.opacity = opt.auto ? 1 : 0;
  q(api, '#x5-hold').style.opacity = opt.hold ? 1 : 0;
  q(api, '#x5-dc').textContent = opt.mode || '';
  q(api, '#x5-bp').classList.toggle('on', !!opt.beep);
}
const showF = (api, func, v, ri = -1, extra = {}) => { const f = fmt(func, v, ri); disp(api, f, {auto: ri < 0 && func, mode: M.dial === 'vac' ? 'AC' : M.dial === 'vdc' ? 'DC' : '', ...extra}); return f; };
function knob(api, a) { M.ang = a; q(api, '#x5-knob').setAttribute('transform', `rotate(${(a + 90).toFixed(1)} 166 300)`); }
function plugX(api, x) { M.rx = x; q(api, '#x5-rplug').setAttribute('transform', `translate(${(x - JX.v).toFixed(1)} 0)`); leads(api); }
function setDial(api, d) { M.dial = d; knob(api, DIAL[d][0]); api.qa('.x5-dl').forEach(e => e.classList.toggle('on', e.dataset.d === d)); }
function setRed(api, j) { M.red = j; plugX(api, JX[j]); }
async function turn(api, d, ms = 900) { const a0 = M.ang, a1 = DIAL[d][0]; api.qa('.x5-dl').forEach(e => e.classList.remove('on')); await api.tween(ms, e => knob(api, a0 + (a1 - a0) * e)); setDial(api, d); }
async function movePlug(api, j, ms = 1100) {
  const x0 = M.rx, x1 = JX[j], g = q(api, '#x5-rplug');
  await api.tween(ms, (e, k) => { M.rx = x0 + (x1 - x0) * e; const lift = Math.sin(Math.PI * k) * -34; g.setAttribute('transform', `translate(${(M.rx - JX.v).toFixed(1)} ${lift.toFixed(1)})`); leads(api); });
  setRed(api, j);
}
function leadD(jx, p) {
  const ax = p[0] - 20, ay = p[1] - 80;
  return `M${jx},528 C${jx},612 ${(ax - 70).toFixed(1)},${(ay + 150).toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`;
}
function leads(api) {
  q(api, '#x5-lr').setAttribute('d', leadD(M.rx, S.rp)); q(api, '#x5-lb').setAttribute('d', leadD(JX.com, S.bp));
  q(api, '#x5-pr').setAttribute('transform', `translate(${S.rp[0].toFixed(1)} ${S.rp[1].toFixed(1)})`);
  q(api, '#x5-pb').setAttribute('transform', `translate(${S.bp[0].toFixed(1)} ${S.bp[1].toFixed(1)})`);
}
function setProbes(api, r, b) { S.rp = TP[r].slice(); S.bp = TP[b].slice(); leads(api); }
async function probes(api, r, b, ms = 1300) {
  const r0 = S.rp.slice(), b0 = S.bp.slice(), r1 = TP[r], b1 = TP[b];
  await api.tween(ms, (e, k) => { const lift = Math.sin(Math.PI * k) * 40; S.rp = [r0[0] + (r1[0] - r0[0]) * e, r0[1] + (r1[1] - r0[1]) * e - lift]; S.bp = [b0[0] + (b1[0] - b0[0]) * e, b0[1] + (b1[1] - b0[1]) * e - lift]; leads(api); });
  setProbes(api, r, b);
}
async function probeOne(api, which, to, ms = 1100) {
  const key = which === 'r' ? 'rp' : 'bp', p0 = S[key].slice(), p1 = TP[to];
  await api.tween(ms, (e, k) => { S[key] = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e - Math.sin(Math.PI * k) * 40]; leads(api); });
  S[key] = p1.slice(); leads(api);
}
function lamp(api, i) { const k = Math.max(0, Math.min(1, i / .25)); q(api, '#x5-glow').style.opacity = (k * k * .85).toFixed(2); q(api, '#x5-bulb').classList.toggle('on', k > .2); }
function boardPw(api, on) { S.pw = on; q(api, '#x5-bled').classList.toggle('on', on); q(api, '#x5-bsw').textContent = on ? 'ไฟบอร์ด: เปิด' : 'ไฟบอร์ด: ปิด'; }
function psuPw(api, on) { S.psu = on; q(api, '#x5-psuv').textContent = on ? '12.0 V' : 'OFF'; q(api, '#x5-psul').classList.toggle('on', on); }
function gap(api, open) {
  S.open = open; const dx = .4 * I.CX, dy = .4 * I.CY;
  q(api, '#x5-jl').setAttribute('transform', open ? `translate(${(-dx).toFixed(1)} ${(-dy).toFixed(1)})` : '');
  q(api, '#x5-jr').setAttribute('transform', open ? `translate(${dx.toFixed(1)} ${dy.toFixed(1)})` : '');
}
function fuses(api) { q(api, '#x5-fma').classList.toggle('blown', !M.fuseMA); q(api, '#x5-fa').classList.toggle('blown', !M.fuseA); }
async function spark(api, at, big = true) {
  const s = q(api, '#x5-spark'); s.setAttribute('transform', `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) scale(${big ? 1.2 : .7})`);
  for (let i = 0; i < 3; i++) { s.style.opacity = 1; await api.sleep(140); s.style.opacity = 0; await api.sleep(90); }
}
const hl = (api, sel) => { api.qa('.x5-hl').forEach(e => e.classList.remove('on')); if (sel) api.qa(sel).forEach(e => e.classList.add('on')); };
function chipAt(api, p, t, c, dx = -90, dy = -70) { api.pan(p[0]); api.chip(p[0] + dx, p[1] + dy, t, c); }
function sceneReset(api) {
  api.chip(null); hl(api);
  M.fuseMA = true; M.fuseA = true; fuses(api); M.range = -1;
  setProbes(api, 'restR', 'restB'); setDial(api, 'off'); setRed(api, 'v');
  boardPw(api, true); psuPw(api, true); gap(api, false); lamp(api, .25);
  disp(api, {t: '', u: ''});
  q(api, '#x5-spark').style.opacity = 0;
}
let nlog = 0;
const LOG = (api, cells) => api.log([++nlog, ...cells]);
const logReset = (api, empty) => { nlog = 0; api.cardB('บันทึก', 'อัปเดตพร้อมภาพ', api.logTable(['#', 'การวัด', 'จอแสดง'], empty)); };
const shown = f => f.t ? `<b>${E(f.t)} ${E(f.u || '')}</b>` : '<b>(จอดับ)</b>';

/* ---------- motion that follows the teacher ----------
   play() runs drive(): a frame loop that keeps the scene moving while the teacher talks,
   and runs, one after another, the segment that cue() queues for each sentence. */
const CQ = [];
const talking = () => !!document.querySelector('#teach li.now');
const bg = p => Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); });
async function drive(api, tick) {
  CQ.length = 0; let seen = false, n = 0, busy = false, last = performance.now(), t = 0;
  for (;;) {
    if (!busy && CQ.length) { busy = true; const fn = CQ.shift(); bg(Promise.resolve().then(fn)).then(() => { busy = false; }); }
    const on = talking(); if (on) seen = true;
    if (!on && !busy && !CQ.length && (seen || n > 90)) break;
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000) * api.speed; last = now; t += dt;
    tick(api, t, dt); n++;
    await api.sleep(33 * api.speed);
  }
}
function mkPath(pts) {
  const seg = [], cum = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; cum.push(L); }
  const at = s => { s = ((s % L) + L) % L; let i = 0; while (i < seg.length - 1 && cum[i + 1] < s) i++; const t = seg[i] ? (s - cum[i]) / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
  return {L, at};
}
// F.loop: current in the lamp loop (A) and its route; F.test: the meter's own test current in Ω / ·))) / diode
const F = {I: .25, via: 'loop', test: 0, ph: 0, tph: 0};
const LOOP_A = [[4.5, 9.6, .6], [5, 9.6, .05], [5, 9.8, .05], [5.6, 9.8, .05]];
const LOOP_B = [[6.4, 9.8, .05], [9.4, 9.8, .05], [9.4, 10.1, .05], [9.4, 10.4, .45], [9.4, 10.7, .05], [9.4, 11, .05], [5, 11, .05], [5, 10.6, .05], [4.5, 10.6, .6]];
function leadPts(id, rev) { const e = document.querySelector(id), L = e.getTotalLength(), out = []; for (let i = 0; i <= 14; i++) { const p = e.getPointAtLength(L * i / 14); out.push([p.x, p.y]); } return rev ? out.reverse() : out; }
const hand = p => [p[0] - 20, p[1] - 80];
function loopPath() {
  const a = LOOP_A.map(p => I.P(...p)), b = LOOP_B.map(p => I.P(...p));
  if (F.via !== 'meter') return mkPath([...a, ...b]);
  return mkPath([...a, S.rp, hand(S.rp), ...leadPts('#x5-lr', true), [M.rx, 484], [JX.com, 484], ...leadPts('#x5-lb'), hand(S.bp), S.bp, ...b]);
}
function testPath() { return mkPath([[M.rx, 484], ...leadPts('#x5-lr'), hand(S.rp), S.rp, S.bp, hand(S.bp), ...leadPts('#x5-lb', true), [JX.com, 484]]); }
function tick(api, t, dt) {
  const ld = q(api, '#x5-ld'), on = S.psu && F.I > 0.001 && F.via !== 'none';
  ld.style.opacity = on ? 1 : 0;
  if (on) { const p = loopPath(); F.ph += (30 + F.I * 420) * dt; [...ld.children].forEach((c, i) => api.at(c, p.at(F.ph + i * p.L / ld.children.length))); }
  const td = q(api, '#x5-td'); td.style.opacity = F.test ? 1 : 0;
  if (F.test) { const p = testPath(); F.tph += 70 * dt; [...td.children].forEach((c, i) => api.at(c, p.at(F.tph + i * p.L / td.children.length))); }
  api.qa('.x5-hl.on').forEach(e => { e.style.strokeOpacity = (.5 + .5 * Math.sin(t * 6)).toFixed(2); });
  const bp = q(api, '#x5-bp'); if (bp.classList.contains('on')) bp.style.opacity = Math.sin(t * 14) > 0 ? 1 : .35; else bp.style.opacity = '';
}
const SEG = [
  [ // 1: dial and jacks
    async api => { F.via = 'loop'; F.I = .25; chipAt(api, [166, 200], 'วัดได้ทั้งแรงดัน กระแส และความต้านทาน', '', 40, -150); },
    async api => { hl(api, '#x5-hdisp'); await turn(api, 'vdc'); await probes(api, 'v33', 'gnd', 1000); showF(api, 'V', RAIL, -1); chipAt(api, [166, 150], 'อ่านเลขพร้อมหน่วยเสมอ', '', 140, -60); LOG(api, ['จอแสดงตัวเลขพร้อมหน่วย', '<b>3.302 V</b>']); },
    async api => {
      hl(api, '#x5-hdial'); await probes(api, 'restR', 'restB', 800);
      for (const d of ['vdc', 'vac']) { await turn(api, d, 700); disp(api, fmt('V', 0), {auto: true, mode: d === 'vdc' ? 'DC' : 'AC'}); chipAt(api, [166, 300], d === 'vdc' ? 'V⎓ วัดแรงดันไฟตรง' : 'V~ วัดแรงดันไฟสลับ', '', 120, -40); LOG(api, [DIAL[d][1], ROW[d][0]]); await api.sleep(1300); }
    },
    async api => {
      hl(api, '#x5-hdial');
      for (const d of ['ohm', 'cont', 'diode', 'ma', 'a']) { await turn(api, d, 600); const f = FUNC[d]; disp(api, fmt(f, f === 'Ω' || f === 'D' ? null : 0), {auto: true}); chipAt(api, [166, 300], `${DIAL[d][1]} ${ROW[d][0]}`, d === 'ma' || d === 'a' ? 'may' : '', 120, -40); LOG(api, [DIAL[d][1], ROW[d][0]]); await api.sleep(700); }
    },
    async api => {
      await turn(api, 'vdc', 600); disp(api, fmt('V', RAIL), {auto: true, mode: 'DC'}); hl(api, '#x5-hjack');
      chipAt(api, [JX.com, 484], 'สายดำเสียบ COM ไว้ตลอด', '', 150, -40); LOG(api, ['สายดำ', 'ช่อง COM เสมอ']); await api.sleep(1800);
      chipAt(api, [JX.v, 484], 'สายแดงเสียบ VΩHz เป็นปกติ', '', 90, -40); LOG(api, ['สายแดง', 'ช่อง VΩHz เป็นปกติ']);
    },
    async api => {
      hl(api, '#x5-hjack'); await turn(api, 'ma', 600); await movePlug(api, 'ma'); chipAt(api, [JX.ma, 484], 'วัดกระแสเท่านั้นจึงย้ายไป mA', 'may', 150, -40); await api.sleep(1200);
      await turn(api, 'a', 500); await movePlug(api, 'a'); chipAt(api, [JX.a, 484], 'หรือ 10A ถ้ากระแสมาก มีฟิวส์กันไว้', 'may', 150, -40); LOG(api, ['วัดกระแส', 'ย้ายสายแดงไป mA หรือ 10A']);
    },
    async api => {
      hl(api, '#x5-hjack'); await probes(api, 'v33', 'gnd', 1100); await spark(api, TP.v33);
      M.fuseA = false; fuses(api); chipAt(api, TP.v33, 'สายแดงค้างช่อง A แล้วแตะราง ฟิวส์ขาด', 'bad'); LOG(api, ['สายแดงค้างช่อง A แตะราง', api.res('ลัดวงจร ฟิวส์ขาด', 'bad')]);
    },
    async api => {
      await probes(api, 'restR', 'restB', 900); M.fuseA = true; fuses(api);
      hl(api, '#x5-hkey'); chipAt(api, [166, 174], 'RANGE เลือกช่วงเอง HOLD ค้างตัวเลข', '', 140, -50); await api.sleep(1500);
      hl(api, '#x5-hjack'); await turn(api, 'vdc', 600); await movePlug(api, 'v'); chipAt(api, [JX.v, 484], 'วัดกระแสเสร็จ ย้ายสายแดงกลับทันที', '', 90, -40); LOG(api, ['วัดกระแสเสร็จ', 'สายแดงกลับช่อง VΩHz']);
    }
  ],
  [ // 2: voltage across two points
    async api => { F.via = 'loop'; F.I = .25; await turn(api, 'vdc'); disp(api, fmt('V', 0), {auto: true, mode: 'DC'}); chipAt(api, TP.gnd, 'แตะคร่อมสองจุด ไม่ต้องตัดสาย', '', -347, -130); },
    async api => { await probes(api, 'psuP', 'psuN'); const f = showF(api, 'V', PSU_V); S.checked = true; chipAt(api, TP.psuP, 'ตรวจกับ PSU 12 V ก่อน ได้ 12.00 V', '', -40, -80); LOG(api, ['ตรวจกับ PSU 12 V ที่รู้ค่า', shown(f)]); },
    async api => {
      disp(api, fmt('V', 0), {auto: true, mode: 'DC'});
      await probeOne(api, 'b', 'gnd'); chipAt(api, TP.gnd, 'สายดำแตะ GND ก่อน', '', -60, -90); await api.sleep(1000);
      await probeOne(api, 'r', 'v33'); const f = showF(api, 'V', RAIL); chipAt(api, TP.v33, 'แล้วจึงแตะสายแดงที่ราง 3.3 V', '', -60, -90); LOG(api, ['ราง 3.3 V แบบ AUTO', shown(f)]);
    },
    async api => { hl(api, '#x5-hdisp'); chipAt(api, [166, 150], 'AUTO คือมิเตอร์เลือกช่วงให้เอง', '', 140, -60); await api.sleep(1600); hl(api, '#x5-hkey'); chipAt(api, [102, 174], 'กด RANGE เพื่อเลือกช่วงเอง', '', 120, -60); },
    async api => {
      hl(api, '#x5-hkey, #x5-hdisp');
      for (const i of [1, 3, 0]) { S.ri = i; const f = showF(api, 'V', RAIL, i); chipAt(api, [102, 174], `RANGE ${RANGES.V[i].n} ได้ ${f.t} ${f.u}`, f.t === 'OL' ? 'may' : '', 120, -60); LOG(api, [`RANGE ${RANGES.V[i].n}`, shown(f)]); await api.sleep(1500); }
      S.ri = -1; showF(api, 'V', RAIL);
    },
    async api => { hl(api); await probes(api, 'gnd', 'v33'); const f = showF(api, 'V', -RAIL); chipAt(api, TP.v33, 'สลับสายได้เลขติดลบ มิเตอร์ไม่พัง', 'may', -60, -90); LOG(api, ['สลับสายแดงกับสายดำ', shown(f)]); },
    async api => { await probes(api, 'v33', 'gnd'); showF(api, 'V', RAIL); F.test = 0; chipAt(api, TP.v33, `มิเตอร์ดึงกระแสเพียง ${(RAIL / RIN * 1e6).toFixed(2)} µA`, '', -60, -90); LOG(api, ['3.302 V ÷ 10 MΩ', `<b>${(RAIL / RIN * 1e6).toFixed(2)} µA</b>`]); },
    async api => { hl(api, '#x5-hdial, #x5-hjack'); chipAt(api, TP.v33, 'หมุนโหมด ก้มดูช่อง ดำแตะ GND ก่อน อ่านเลขพร้อมหน่วย', '', -60, -90); }
  ],
  [ // 3: current, open the loop and insert the meter
    async api => { F.via = 'loop'; F.I = .25; lamp(api, .25); hl(api); chipAt(api, TP.lA, 'มิเตอร์ต้องอยู่ในทางที่กระแสไหลผ่าน', '', 20, -60); },
    async api => { chipAt(api, TP.lA, `หลอด ${PSU_V} V กิน 0.25 A จึงมี ${LAMP_R} Ω`, '', 20, -60); LOG(api, ['12 V ÷ 0.25 A', `<b>${LAMP_R} Ω</b>`]); },
    async api => {
      psuPw(api, false); lamp(api, 0); chipAt(api, TP.psuP, 'ปิดไฟ PSU ก่อน', '', -40, -80); await api.sleep(1000);
      gap(api, true); F.via = 'none'; chipAt(api, TP.jA, 'เปิดวงตรงขั้วต่อ', '', -40, -80); await api.sleep(900);
      hl(api, '#x5-hjack'); await turn(api, 'ma'); await movePlug(api, 'ma'); disp(api, fmt('mA', 0), {auto: true}); chipAt(api, [JX.ma, 484], 'หมุนไป mA และย้ายสายแดงไปช่อง mA', 'may', 150, -40);
    },
    async api => {
      hl(api); await probes(api, 'jA', 'jB'); chipAt(api, TP.jA, 'แดงฝั่ง PSU ดำฝั่งหลอด', '', -40, -80); await api.sleep(800);
      psuPw(api, true); const o = measure('lamp', 'ma', 'ma', 'series', 'off'); F.via = 'meter'; F.I = o.Im;
      await api.tween(1200, e => lamp(api, o.lampI * e)); const f = showF(api, 'mA', o.val);
      chipAt(api, TP.jA, 'เปิดไฟ กระแสวิ่งผ่านมิเตอร์ หลอดติด', '', -40, -80); LOG(api, ['แทรกในวง ช่อง mA', shown(f)]);
    },
    async api => { const o = measure('lamp', 'ma', 'ma', 'series', 'off'); hl(api, '#x5-hdisp'); chipAt(api, [166, 100], `${PSU_V} ÷ (${LAMP_R} + ${SH_MA}) Ω = ${(o.Im * 1e3).toFixed(1)} mA`, '', 150, -40); LOG(api, [`${PSU_V} ÷ (${LAMP_R} + ${SH_MA} Ω ในช่อง mA)`, `<b>${nice(o.Im)}</b>`]); },
    async api => {
      hl(api); psuPw(api, false); lamp(api, 0); gap(api, false); F.via = 'loop'; disp(api, fmt('mA', 0), {auto: true});
      await probes(api, 'lA', 'lB'); psuPw(api, true); lamp(api, .25); F.I = .25;
      chipAt(api, TP.lA, 'ความผิดพลาดที่เจอบ่อย แตะคร่อมหลอด', 'may', 20, -60); await api.sleep(1200);
      F.I = PSU_LIM; lamp(api, 0); await spark(api, TP.lA); M.fuseMA = false; fuses(api); F.I = .25; lamp(api, .25); showF(api, 'mA', 0);
      chipAt(api, TP.lA, `PSU จ่าย ${PSU_LIM} A เกินฟิวส์ ${FUSE_MA} A ฟิวส์ mA ขาด`, 'bad', 20, -60); LOG(api, ['สาย mA แตะคร่อมหลอด', api.res('ฟิวส์ mA ขาด', 'bad')]);
    },
    async api => {
      psuPw(api, false); lamp(api, 0); gap(api, true); F.via = 'none'; await probes(api, 'jA', 'jB'); psuPw(api, true);
      const o = measure('lamp', 'ma', 'ma', 'series', 'off'), f = showF(api, 'mA', o.val); lamp(api, o.lampI);
      chipAt(api, TP.jA, 'ฟิวส์ขาด วงจึงขาด จออ่านได้ 0 ตลอด', 'bad', -40, -80); LOG(api, ['แทรกในวงอีกครั้ง', shown(f) + ' ' + api.res('สงสัยฟิวส์', 'may')]);
      await api.sleep(1800); chipAt(api, TP.jA, 'แจ้งพี่เลี้ยง ห้ามใช้ลวดแทนฟิวส์', 'may', -40, -80);
    },
    async api => {
      M.fuseMA = true; fuses(api); psuPw(api, false); gap(api, false); lamp(api, 0);
      await probes(api, 'restR', 'restB', 900); psuPw(api, true); lamp(api, .25); F.via = 'loop'; F.I = .25;
      hl(api, '#x5-hjack'); await turn(api, 'vdc', 600); await movePlug(api, 'v'); disp(api, fmt('V', 0), {auto: true, mode: 'DC'});
      chipAt(api, [JX.v, 484], 'วัดเสร็จ ย้ายสายแดงกลับช่อง VΩHz', '', 90, -40); LOG(api, ['วัดกระแสเสร็จ', 'สายแดงกลับช่อง VΩHz']);
    }
  ],
  [ // 4: Ω, beep and diode
    async api => { F.via = 'loop'; F.I = .25; await turn(api, 'ohm'); await probes(api, 'tipR', 'tipB'); F.test = 1; showF(api, 'Ω', LEADS); chipAt(api, [166, 420], 'โหมด Ω มิเตอร์ปล่อยกระแสของมันเองออกมาวัด', '', 140, -40); },
    async api => {
      F.test = 0; boardPw(api, false); await turn(api, 'vdc'); await probes(api, 'v33', 'gnd'); const f = showF(api, 'V', 0);
      chipAt(api, TP.v33, 'ปิดไฟแล้ววัดให้ได้ 0 V ก่อน', '', -60, -90); LOG(api, ['ปิดไฟบอร์ดแล้ววัดราง', shown(f)]);
    },
    async api => { await turn(api, 'ohm'); await probes(api, 'tipR', 'tipB'); F.test = 1; const f = showF(api, 'Ω', LEADS); chipAt(api, TP.tipR, 'แตะปลายสายเข้าหากันต้องใกล้ศูนย์', '', -60, -60); LOG(api, ['ปลายสายแตะกัน (ตัวอย่าง)', shown(f)]); },
    async api => {
      await probes(api, 'r1a', 'r1b'); let f = showF(api, 'Ω', R1); chipAt(api, TP.r1a, 'R1 ได้ 220.0 Ω', '', -60, -90); LOG(api, ['R1', shown(f)]); await api.sleep(1600);
      F.test = 0; await probes(api, 'brkA', 'brkB'); f = showF(api, 'Ω', null); chipAt(api, TP.brkA, 'ลายขาดได้ OL คือทางขาด', 'may', -60, -90); LOG(api, ['ลายวงจรที่ขาด', shown(f)]);
    },
    async api => { await probes(api, 'r45a', 'r45b'); F.test = 1; const f = showF(api, 'Ω', par(R45, R46)); chipAt(api, TP.r45a, '1 kΩ ขนาน 1 kΩ อ่านได้ 500 Ω', 'may', -60, -90); LOG(api, ['R45 ที่มี R46 ขนาน', shown(f)]); },
    async api => {
      await turn(api, 'cont'); await probes(api, 'gnd', 'gnd2'); let f = fmt('Ω', JOINT, 0); disp(api, f, {beep: true});
      chipAt(api, TP.gnd2, 'ต่อถึงกันดี ต่ำกว่า 1 Ω มาก ปี๊บ', '', -60, -90); LOG(api, ['สองปลายราง GND', shown(f) + ' ' + api.res('ปี๊บ', 'ok')]); await api.sleep(1800);
      f = fmt('Ω', 10, 0); disp(api, f, {beep: true}); chipAt(api, TP.gnd2, `10 Ω ยังปี๊บ (เกณฑ์ตัวอย่าง ${BEEP} Ω) แต่ผิดปกติแล้ว`, 'may', -60, -90); LOG(api, ['จุดบัดกรีที่มี 10 Ω', shown(f) + ' ' + api.res('ยังปี๊บ', 'may')]);
    },
    async api => {
      await turn(api, 'diode'); await probes(api, 'd1a', 'd1k'); F.test = 1; let f = showF(api, 'D', DIODE); chipAt(api, TP.d1a, 'แดงแอโนด ดำแคโทด ได้ราว 0.5–0.7 V', '', -60, -90); LOG(api, ['D1 ทางที่กระแสผ่านได้', shown(f)]); await api.sleep(1800);
      await probes(api, 'd1k', 'd1a'); F.test = 0; f = showF(api, 'D', null); chipAt(api, TP.d1a, 'กลับสายได้ OL', '', -60, -90); LOG(api, ['D1 กลับสาย', shown(f)]);
    },
    async api => { hl(api, '#x5-hdial'); chipAt(api, TP.r1a, 'Ω ปี๊บ และไดโอด ต้องปิดไฟทุกครั้ง', '', -60, -90); }
  ]
];
const LABSEG = [
  async api => { hl(api); chipAt(api, TP.v33, 'ราง 3.3 V ตัวต้านทาน R1 และกระแสของหลอด', '', -60, -90); },
  async api => { hl(api, '#x5-hdial, #x5-hjack'); chipAt(api, [166, 300], 'หมุนปุ่ม เลือกช่อง วิธีต่อ และไฟตอนต่อสาย', '', 120, -40); },
  async api => { hl(api, '#x5-hjack'); chipAt(api, [234, 401], 'ฟิวส์ที่ขาดจะขาดค้างไว้จนพี่เปลี่ยนให้', 'may', 60, -40); },
  async api => { hl(api); chipAt(api, TP.psuP, 'ตรวจมิเตอร์กับ PSU 12 V ก่อนเริ่ม', '', -40, -80); }
];

/* ---------- step cards ---------- */
const ROW = {
  off: ['ปิดเครื่อง', '-', '-', '-'],
  vdc: ['แรงดันไฟตรง', 'VΩHz', 'แตะคร่อมสองจุด', 'เปิดอยู่ได้'],
  vac: ['แรงดันไฟสลับ', 'VΩHz', 'แตะคร่อมสองจุด', 'ไฟบ้าน มือใหม่ห้ามวัด'],
  ohm: ['ความต้านทาน', 'VΩHz', 'แตะคร่อมชิ้นส่วน', 'ต้องปิด'],
  cont: ['เสียงปี๊บ (continuity)', 'VΩHz', 'แตะสองปลายที่ควรต่อกัน', 'ต้องปิด'],
  diode: ['ไดโอด', 'VΩHz', 'แดงขาแอโนด ดำขาแคโทด', 'ต้องปิด'],
  ma: ['กระแสน้อย', 'mA µA', 'เปิดวงแล้วแทรกมิเตอร์', 'ปิดก่อนต่อสาย'],
  a: ['กระแสมาก', '10A', 'เปิดวงแล้วแทรกมิเตอร์', 'ปิดก่อนต่อสาย']
};
function cardDial(api) {
  const r = ROW[M.dial];
  api.cardA('ปุ่มหมุนและช่องเสียบ', 'กดเพื่อหมุนปุ่ม', `<div class="x5-dbtn">${Object.keys(DIAL).map(d => `<button data-d="${d}" aria-pressed="${M.dial === d}">${DIAL[d][1]}</button>`).join('')}</div>
   <dl class="kv" style="padding:4px 16px 12px"><dt>วัดอะไร</dt><dd>${r[0]}</dd><dt>สายแดง</dt><dd>${r[1]}</dd><dt>สายดำ</dt><dd>COM เสมอ</dd><dt>ต่อแบบไหน</dt><dd>${r[2]}</dd><dt>ไฟของวงจร</dt><dd>${M.dial === 'vac' ? `<b class="x5-hot">${r[3]}</b>` : r[3]}</dd></dl>
   <p class="defnote">${M.dial === 'ma' || M.dial === 'a' ? 'สายแดงย้ายไปช่องวัดกระแสแล้ว เมื่อวัดเสร็จต้องย้ายกลับช่อง VΩHz ทันที' : 'สายแดงอยู่ช่อง VΩHz ซึ่งเป็นช่องที่ใช้เป็นปกติ'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    const d = b.dataset.d; setDial(api, d); setRed(api, d === 'ma' ? 'ma' : d === 'a' ? 'a' : 'v');
    disp(api, d === 'off' ? {t: '', u: ''} : fmt(FUNC[d], d === 'vdc' ? 0 : d === 'ohm' || d === 'cont' || d === 'diode' ? null : 0), {auto: d !== 'off', mode: d === 'vdc' ? 'DC' : d === 'vac' ? 'AC' : ''});
    cardDial(api);
  };
}
function cardVolt(api) {
  const V = S.vt === 'psu' ? PSU_V : RAIL, v = S.swap ? -V : V, f = fmt('V', v, S.ri);
  const L = RANGES.V.map((r, i) => { const g = fmt('V', v, i); return `<tr${i === S.ri ? ' class="on"' : ''}><td>${r.n}</td><td><b>${g.t} ${g.u}</b></td><td>${g.t === 'OL' ? 'เกินช่วง' : `ละเอียดถึง ${+(g.res * (g.u === 'mV' ? 1e3 : 1)).toPrecision(1)} ${g.u}`}</td></tr>`; }).join('');
  api.cardA('วัดแรงดันและช่วงวัด', 'ช่วงวัดเป็นตัวอย่าง', `<div class="defs" style="padding-top:12px"><button data-t="psu" aria-pressed="${S.vt === 'psu'}">PSU 12 V ที่รู้ค่า</button><button data-t="rail" aria-pressed="${S.vt === 'rail'}">ราง 3.3 V</button><button data-s="1" aria-pressed="${S.swap}">สลับสาย</button></div>
   <div class="defs" style="padding-top:0"><button data-r="-1" aria-pressed="${S.ri < 0}">AUTO</button>${RANGES.V.map((r, i) => `<button data-r="${i}" aria-pressed="${S.ri === i}">${r.n}</button>`).join('')}</div>
   <div class="x5-big">${f.t} <small>${f.u}</small></div>
   <table class="x5-rt"><tr><th>ช่วง</th><th>จอแสดง</th><th>ความละเอียด</th></tr>${L}</table>
   <p class="defnote">มิเตอร์ดึงกระแสจากจุดที่วัดเพียง ${V} ÷ 10 MΩ = <b>${(V / RIN * 1e6).toFixed(2)} µA</b> วงจรจึงไม่เพี้ยน${S.swap ? '<br>เลขติดลบแปลว่าสลับสาย และมิเตอร์ไม่พัง' : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) S.vt = b.dataset.t; if (b.dataset.s) S.swap = !S.swap; if (b.dataset.r) S.ri = +b.dataset.r;
    setDial(api, 'vdc'); setRed(api, 'v');
    const [hi, lo] = S.vt === 'psu' ? ['psuP', 'psuN'] : ['v33', 'gnd'];
    S.swap ? setProbes(api, lo, hi) : setProbes(api, hi, lo);
    showF(api, 'V', (S.vt === 'psu' ? PSU_V : RAIL) * (S.swap ? -1 : 1), S.ri);
    cardVolt(api);
  };
}
function ampCalc() { M.fuseMA = true; M.fuseA = true; const o = measure('lamp', S.aj === 'ma' ? 'ma' : 'a', S.aj, S.ac, 'off'); return o; }
function cardAmp(api) {
  const o = ampCalc(), f = fmt(S.aj === 'ma' ? 'mA' : 'A', o.val);
  const msg = S.ac === 'series'
    ? `กระแสไหลผ่านหลอดและมิเตอร์เป็นวงเดียวกัน ${PSU_V} ÷ (${LAMP_R} + ${S.aj === 'ma' ? SH_MA : SH_A}) Ω = <b>${nice(o.Im)}</b>`
    : `มิเตอร์ที่แตะคร่อมหลอดกลายเป็นทางลัด PSU จ่ายเต็มที่ ${PSU_LIM} A (ตัวอย่าง) ${o.blow ? `จนฟิวส์ช่อง ${S.aj === 'ma' ? 'mA' : '10A'} ขาด` : 'และจอแสดงกระแสลัดวงจร ไม่ใช่กระแสของหลอด'}`;
  api.cardA('วัดกระแสหลอด 12 V', 'คำนวณจริง', `<div class="defs" style="padding-top:12px"><button data-j="ma" aria-pressed="${S.aj === 'ma'}">ช่อง mA</button><button data-j="a" aria-pressed="${S.aj === 'a'}">ช่อง 10A</button></div>
   <div class="defs" style="padding-top:0"><button data-c="series" aria-pressed="${S.ac === 'series'}">เปิดวงแล้วแทรก</button><button data-c="across" aria-pressed="${S.ac === 'across'}">แตะคร่อมหลอด</button></div>
   <div class="x5-big">${f.t} <small>${f.u}</small> ${o.blow ? api.res('ฟิวส์ขาด', 'bad') : S.ac === 'series' ? api.res('วัดถูกวิธี', 'ok') : api.res('ค่าผิด', 'bad')}</div>
   <p class="defnote">${msg}<br>หลอด ${PSU_V} V กินกระแส 0.25 A จึงมีความต้านทาน ${PSU_V} ÷ 0.25 = ${LAMP_R} Ω<br>ความต้านทานในช่อง mA ${SH_MA} Ω ช่อง 10A ${SH_A} Ω ฟิวส์ ${FUSE_MA} A และ ${FUSE_A} A เป็นค่าตัวอย่าง</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.j) S.aj = b.dataset.j; if (b.dataset.c) S.ac = b.dataset.c;
    const o2 = ampCalc(); setDial(api, S.aj); setRed(api, S.aj); M.fuseMA = !(o2.blow === 'ma'); M.fuseA = !(o2.blow === 'a'); fuses(api);
    gap(api, S.ac === 'series'); S.ac === 'series' ? setProbes(api, 'jA', 'jB') : setProbes(api, 'lA', 'lB');
    lamp(api, o2.lampI); showF(api, S.aj === 'ma' ? 'mA' : 'A', o2.val);
    cardAmp(api);
  };
}
const OT = {
  leads: ['ปลายสายแตะกัน', 'ohm', 'tipR', 'tipB', () => LEADS],
  r1: ['R1 220 Ω', 'ohm', 'r1a', 'r1b', () => R1],
  r45: ['R45 ที่มี R46 ขนาน', 'ohm', 'r45a', 'r45b', () => par(R45, R46)],
  brk: ['ลายวงจรที่ขาด', 'ohm', 'brkA', 'brkB', () => null],
  joint: ['สองปลายราง GND', 'cont', 'gnd', 'gnd2', () => JOINT],
  j10: ['จุดบัดกรีที่มี 10 Ω', 'cont', 'gnd', 'gnd2', () => 10],
  df: ['ไดโอด แดงที่แอโนด', 'diode', 'd1a', 'd1k', () => DIODE],
  dr: ['ไดโอด กลับสาย', 'diode', 'd1k', 'd1a', () => null]
};
function ohmRead(key, powered) {
  const [, mode, , , fn] = OT[key], v = fn();
  if (powered && (key === 'r1' || key === 'joint' || key === 'j10')) return {mode, v: key === 'r1' ? (RAIL + ITEST * R1) / ITEST : (RAIL + ITEST * v) / ITEST, bad: true};
  return {mode, v};
}
function cardOhm(api) {
  const o = ohmRead(S.ot, S.opw), func = o.mode === 'diode' ? 'D' : 'Ω', f = fmt(func, o.v, o.mode === 'cont' ? 0 : -1), beep = o.mode === 'cont' && o.v != null && o.v < BEEP && !o.bad;
  const note = o.bad ? `<b class="x5-hot">วงจรยังมีไฟ</b> ไฟของราง 3.3 V ไปปนกับกระแส ${ITEST * 1e3} mA (ตัวอย่าง) ที่มิเตอร์ปล่อยออกมา เลขจึงเพี้ยนเป็น ${f.t} ${f.u} และมิเตอร์หรือบอร์ดอาจเสีย`
    : S.ot === 'r45' ? `1 kΩ ขนาน 1 kΩ = (1000 × 1000) ÷ (1000 + 1000) = <b>500 Ω</b> ค่าจึงต่ำกว่าจริง ต้องเทียบกับแบบวงจร`
    : S.ot === 'brk' ? '<b>OL</b> ในโหมด Ω แปลว่าทางขาด ไม่ใช่มิเตอร์เสีย'
    : S.ot === 'j10' ? `10 Ω ยังต่ำกว่าเกณฑ์ปี๊บ ${BEEP} Ω (ตัวอย่าง) มิเตอร์จึง<b>ยังปี๊บ</b> ทั้งที่จุดบัดกรีที่ดีควรต่ำกว่า 1 Ω มาก`
    : S.ot === 'joint' ? 'จุดที่ต่อถึงกันดีมีความต้านทานต่ำกว่า 1 Ω มาก มิเตอร์จึงปี๊บ'
    : S.ot === 'df' ? 'ไดโอดซิลิคอนทางที่กระแสผ่านได้อ่านราว 0.5–0.7 V (ค่าในภาพเป็นตัวอย่าง)'
    : S.ot === 'dr' ? 'กลับสายแล้วกระแสผ่านไม่ได้ จอจึงขึ้น OL ซึ่งเป็นค่าที่ถูกต้อง'
    : S.ot === 'leads' ? 'ปลายสายแตะกันต้องได้ใกล้ศูนย์ ถ้าไม่ใกล้ศูนย์ สายหรือมิเตอร์มีปัญหา' : 'ชิ้นส่วนดีและไม่มีตัวอื่นต่อขนาน จึงอ่านได้ค่าจริง';
  api.cardA('Ω ปี๊บ และไดโอด', 'เลือกจุดที่จะแตะ', `<div class="x5-dbtn">${Object.keys(OT).map(k => `<button data-o="${k}" aria-pressed="${S.ot === k}">${OT[k][0]}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button data-p="0" aria-pressed="${!S.opw}">ไฟบอร์ดปิด</button><button data-p="1" aria-pressed="${S.opw}">ไฟบอร์ดเปิด</button></div>
   <div class="x5-big">${f.t} <small>${f.u}</small> ${beep ? api.res('ปี๊บ', S.ot === 'j10' ? 'may' : 'ok') : ''}</div>
   <p class="defnote">${note}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.o) S.ot = b.dataset.o; if (b.dataset.p) S.opw = b.dataset.p === '1';
    const o2 = ohmRead(S.ot, S.opw); setDial(api, o2.mode); setRed(api, 'v'); boardPw(api, S.opw);
    setProbes(api, OT[S.ot][2], OT[S.ot][3]);
    const f2 = fmt(o2.mode === 'diode' ? 'D' : 'Ω', o2.v, o2.mode === 'cont' ? 0 : -1);
    disp(api, f2, {auto: o2.mode === 'ohm', beep: o2.mode === 'cont' && o2.v != null && o2.v < BEEP && !o2.bad});
    cardOhm(api);
  };
}
const CARDS = [cardDial, cardVolt, cardAmp, cardOhm];

/* ---------- lab ---------- */
const TASKS = {rail: 'วัดราง 3.3 V บนบอร์ด', r1: 'วัดค่าตัวต้านทาน R1', lamp: 'วัดกระแสของหลอด 12 V'};
const TP_OF = {rail: ['v33', 'gnd'], r1: ['r1a', 'r1b'], lamp: ['lA', 'lB']};
function judge(task, o, cfg) {
  const f = FUNC[cfg.dial], p = o.path;
  if (o.bad === 'noseries') return ['may', task === 'r1' ? 'ตัวต้านทานบนบอร์ดไม่มีจุดให้เปิดวง โจทย์นี้ต้องแตะคร่อมขาทั้งสองข้าง' : 'รางไฟบนบอร์ดไม่มีจุดให้เปิดวง การวัดแรงดันต้องแตะคร่อมสองจุด'];
  if (o.blow) return ['bad', `สายแดงอยู่ช่อง ${o.blow === 'ma' ? 'mA' : '10A'} ซึ่งข้างในมีความต้านทานต่ำมาก มิเตอร์จึงกลายเป็นทางลัด กระแสพุ่งถึง ${nice(o.Im)} จนฟิวส์ขาด`];
  if (p.k === 'sh' && o.spark) return ['bad', `สายแดงอยู่ช่องวัดกระแสแล้วแตะคร่อมแหล่งจ่าย มิเตอร์จึงลัดวงจร PSU จ่าย ${nice(o.Im)} และค่าที่เห็นไม่ใช่สิ่งที่โจทย์ถาม`];
  if (p.blown) return ['bad', `ฟิวส์ช่อง ${p.blown === 'ma' ? 'mA' : '10A'} ขาดอยู่ มิเตอร์จึงอ่านกระแสได้ 0 ตลอด ต้องแจ้งพี่เลี้ยงให้เปลี่ยนฟิวส์ชนิดที่ถูกต้อง`];
  if (p.k === 'ohm' && o.extV > .05) return ['bad', 'ตั้งโหมด Ω ทั้งที่วงจรมีไฟ ไฟของวงจรจึงปนกับกระแสของมิเตอร์ เลขเพี้ยน และมิเตอร์หรือบอร์ดอาจเสีย'];
  if (cfg.dial === 'vac' && task !== 'lamp') return ['bad', 'ตั้ง V~ ไปวัดไฟตรง จอจึงขึ้นเลขแปลก ๆ ที่ไม่ใช่ค่าจริง ต้องหมุนไป V⎓'];
  if (cfg.dial === 'off') return ['may', 'ปุ่มหมุนยังอยู่ที่ OFF จอจึงดับ ต้องหมุนโหมดก่อนแตะ'];
  const ol = fmt(f, o.val, M.range).t === 'OL' && o.val != null && M.range >= 0;
  if (ol) return ['may', `ช่วง ${RANGES[f][Math.min(M.range, RANGES[f].length - 1)].n} เล็กกว่าค่าจริง จอจึงขึ้น OL ให้กด RANGE เลือกช่วงที่ใหญ่ขึ้น หรือกลับไป AUTO`];
  if (task === 'rail') {
    if (f !== 'V') return ['may', 'โจทย์ให้วัดแรงดัน ต้องหมุนไป V⎓ และแตะคร่อมราง 3.3 V กับ GND'];
    if (cfg.pw === 'off') return ['may', 'ปิดไฟบอร์ดอยู่ จอจึงขึ้นศูนย์ การวัดแรงดันต้องเปิดไฟไว้'];
    return ['ok', `ได้ ${fmt('V', o.val, M.range).t} V ตรงกับราง 3.3 V เพราะมิเตอร์ดึงกระแสเพียง ${(RAIL / RIN * 1e6).toFixed(2)} µA`];
  }
  if (task === 'r1') {
    if (f === 'V') return ['may', 'โหมดนี้วัดแรงดัน ไม่ใช่ความต้านทาน ต้องปิดไฟบอร์ดแล้วหมุนไป Ω'];
    if (f === 'D' || cfg.dial === 'cont') return ['may', 'โหมดนี้ไม่ได้ให้ค่าความต้านทานที่อ่านง่าย ให้หมุนไป Ω'];
    if (f !== 'Ω') return ['may', 'โจทย์ให้วัดความต้านทาน ต้องหมุนไป Ω และสายแดงอยู่ช่อง VΩHz'];
    return ['ok', `ได้ ${R1} Ω ตรงกับค่าของ R1 เพราะปิดไฟบอร์ดแล้วและไม่มีตัวอื่นต่อขนาน`];
  }
  // lamp current
  if (cfg.conn === 'across') {
    if (f === 'V') return ['may', 'แตะคร่อมหลอดได้แรงดันคร่อมหลอด ไม่ใช่กระแส การวัดกระแสต้องเปิดวงแล้วแทรกมิเตอร์'];
    return ['may', 'การแตะคร่อมหลอดไม่ได้ค่ากระแส ต้องเปิดวงแล้วแทรกมิเตอร์'];
  }
  if (p.k === 'v') return ['bad', `ใส่มิเตอร์โหมด V ไว้ในวง ความต้านทาน 10 MΩ ขวางกระแสจนเหลือ ${nice(o.Im)} หลอดดับ และจอขึ้นเกือบ ${PSU_V} V`];
  if (p.k === 'open') return ['may', 'สายแดงอยู่ช่อง VΩHz ซึ่งไม่มีทางให้กระแสผ่านในโหมดนี้ วงจึงขาดและหลอดดับ ต้องย้ายสายแดงไปช่อง mA หรือ 10A'];
  if (!((f === 'mA' && p.j === 'ma') || (f === 'A' && p.j === 'a'))) return ['may', 'หลอดติดเพราะกระแสผ่านช่องที่เสียบอยู่ แต่ปุ่มหมุนไม่ตรงกับช่อง จอจึงไม่แสดงกระแส'];
  const extra = p.j === 'a' ? ' ช่อง mA จะอ่านได้ละเอียดกว่าสำหรับกระแสระดับนี้' : '';
  if (cfg.pw === 'on') return ['may', `อ่านได้ ${nice(o.Im)} แต่ต่อสายตอนไฟเปิดจนเกิดประกายที่ขั้วต่อ ควรปิดไฟก่อนต่อสาย แล้วจึงเปิดอ่าน${extra}`];
  return ['ok', `ได้ ${nice(o.Im)} ตรงกับ ${PSU_V} ÷ (${LAMP_R} + ${p.R}) Ω${extra}`];
}
function labCard(api) {
  const btn = (k, v, t, on) => `<button data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
  const fn = FUNC[M.dial], L = fn ? RANGES[fn] : null;
  api.cardA('ตั้งมิเตอร์แล้ววัด', 'ตั้งก่อน แตะทีหลัง', `<div class="x5-lab">
   <div><span>โจทย์</span>${Object.keys(TASKS).map(k => btn('task', k, TASKS[k], S.task === k)).join('')}</div>
   <div><span>ปุ่มหมุน</span>${Object.keys(DIAL).map(d => btn('dial', d, DIAL[d][1], M.dial === d)).join('')}</div>
   <div><span>สายแดง</span>${['a', 'ma', 'v'].map(j => btn('red', j, JN[j], M.red === j)).join('')}</div>
   <div><span>วิธีต่อ</span>${btn('conn', 'across', 'แตะคร่อมสองจุด', S.conn === 'across')}${btn('conn', 'series', 'เปิดวงแล้วแทรก', S.conn === 'series')}</div>
   <div><span>ไฟตอนต่อสาย</span>${btn('pw', 'on', 'เปิด', S.cpw === 'on')}${btn('pw', 'off', 'ปิด', S.cpw === 'off')}</div>
   <div><span>RANGE</span><button data-rng="1">${M.range < 0 || !L ? 'AUTO' : L[Math.min(M.range, L.length - 1)].n}</button><button data-chk="1">ตรวจมิเตอร์กับ PSU 12 V</button>${!M.fuseMA || !M.fuseA ? '<button data-fix="1">ให้พี่เปลี่ยนฟิวส์</button>' : ''}</div></div>
   <p class="defnote">ตั้งค่าให้ครบแล้วกดปุ่ม <b>วัด</b> ค่าในเครื่องเป็นตัวอย่าง</p>`);
  api.A.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.task) S.task = d.task;
    if (d.dial) { setDial(api, d.dial); M.range = -1; disp(api, {t: '', u: ''}); }
    if (d.red) setRed(api, d.red);
    if (d.conn) S.conn = d.conn;
    if (d.pw) S.cpw = d.pw;
    if (d.rng && fn) { M.range = M.range + 1 >= RANGES[fn].length ? -1 : M.range + 1; }
    if (d.fix) { M.fuseMA = true; M.fuseA = true; fuses(api); LOG(api, ['พี่เลี้ยงเปลี่ยนฟิวส์ชนิดที่ถูกต้อง', api.res('ใช้ได้', 'ok')]); }
    if (d.chk) { await checkKnown(api); }
    labCard(api); api.side(labSide(api));
  };
}
async function checkKnown(api) {
  const o = measure('psu', M.dial, M.red, 'across', 'on');
  setProbes(api, 'psuP', 'psuN');
  if (o.blow) { M[o.blow === 'ma' ? 'fuseMA' : 'fuseA'] = false; fuses(api); }
  const f = showF(api, FUNC[M.dial], o.val, M.range);
  const ok = M.dial === 'vdc' && M.red === 'v' && Math.abs(o.val - PSU_V) < .1;
  if (ok) S.checked = true;
  LOG(api, ['ตรวจกับ PSU 12 V', shown(f) + ' ' + api.res(ok ? 'มิเตอร์ใช้ได้' : o.blow ? 'ฟิวส์ขาด' : 'ยังไม่ได้ 12 V', ok ? 'ok' : 'bad')]);
  if (o.spark) await spark(api, TP.psuP);
  chipAt(api, TP.psuP, ok ? 'ได้ 12.00 V จึงเชื่อมิเตอร์ได้' : 'ตั้ง V⎓ และสายแดงช่อง VΩHz ก่อนตรวจ', ok ? '' : 'may');
}
let lastV = null;
function labSide(api) {
  const warn = M.red !== 'v' ? `<p class="x5-warn">สายแดงยังอยู่ช่อง ${JN[M.red]} ถ้าวัดอย่างอื่นต่อ มิเตอร์จะลัดวงจร</p>` : '';
  return `<div class="blk stepc"><h3><i>!</i>${E(TASKS[S.task])}</h3><p>ตั้งปุ่มหมุน ช่องเสียบ วิธีต่อ และไฟตอนต่อสาย แล้วกด <b>วัด</b></p>${warn}</div>
   ${lastV ? `<div class="blk"><div class="x5-res ${lastV[0]}"><b>${lastV[0] === 'ok' ? 'วัดถูกวิธี' : lastV[0] === 'may' ? 'ยังไม่ใช่ค่าที่โจทย์ถาม' : 'เกิดความเสียหาย'}</b><p>${E(lastV[1])}</p></div></div>` : ''}
   <div class="blk"><h4>สถานะมิเตอร์</h4><ul class="x5-st"><li>ฟิวส์ mA: ${M.fuseMA ? api.res('ดี', 'ok') : api.res('ขาด', 'bad')}</li><li>ฟิวส์ 10A: ${M.fuseA ? api.res('ดี', 'ok') : api.res('ขาด', 'bad')}</li><li>ตรวจกับแหล่งที่รู้ค่า: ${S.checked ? api.res('แล้ว', 'ok') : api.res('ยัง', 'may')}</li></ul></div>
   <div class="blk miss"><h4>ตารางจำ</h4><ul><li>แรงดัน: V⎓ สายแดง VΩHz แตะคร่อม เปิดไฟได้</li><li>กระแส: mA หรือ A สายแดงช่อง mA หรือ 10A เปิดวงแล้วแทรก ปิดไฟก่อนต่อ</li><li>ความต้านทาน: Ω สายแดง VΩHz แตะคร่อม ต้องปิดไฟ</li></ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-5',
  title: 'มัลติมิเตอร์ วัดอะไร ต่อยังไง',
  sub: 'มัลติมิเตอร์เป็นเครื่องมือที่ใช้ทุกวัน และวัดได้สามอย่างซึ่งต่อสายไม่เหมือนกัน **แรงดันแตะคร่อม กระแสเปิดวงแล้วแทรก และความต้านทานต้องปิดไฟก่อน**',
  cap: 'ภาพตัวอย่างของมัลติมิเตอร์แบบทั่วไป ช่วงวัด ฟิวส์ และค่าความต้านทานในเครื่องเป็นตัวอย่าง',
  alt: 'มัลติมิเตอร์มีจอ ปุ่ม RANGE และ HOLD ปุ่มหมุนแปดตำแหน่ง ช่องเสียบสี่ช่อง สายแดงและสายดำต่อไปยังบอร์ดที่มีราง 3.3 V และหลอด 12 V ที่ต่อกับ PSU',
  view: [1040, 620],
  css: `
#scene .x5-hol{fill:#e9b93c;stroke:#8a6a12;stroke-width:2}
#scene .x5-body{fill:#353b41;stroke:#15191c;stroke-width:2}
#scene .x5-lcd{fill:#cfe6d6;stroke:#8fb5a0;stroke-width:2}
#scene #x5-dig{font:700 46px var(--mono);fill:#1b3a2c}
#scene #x5-unit{font:700 17px var(--mono);fill:#1b3a2c}
#scene .x5-ind{font:700 11px var(--mono);fill:#1b3a2c}
#scene #x5-bp{opacity:.12}#scene #x5-bp.on{opacity:1}
#scene .x5-key{fill:#4a5157;stroke:#15191c;stroke-width:1.5}
#scene .x5-kt{font:700 12px var(--mono);fill:#e6e9ec}
#scene .x5-ring{fill:#2a2f33;stroke:#8a8f95;stroke-width:1.6}
#scene .x5-knobc{fill:#4a5056;stroke:#8a8f95;stroke-width:1.4}
#scene .x5-ptr{stroke:#f4c64e;stroke-width:6;stroke-linecap:round}
#scene .x5-dl{font:700 13px var(--sans);fill:#c9ced3;transition:fill .2s}
#scene .x5-dl.v{fill:#ffe680}#scene .x5-dl.o{fill:#a8ecd0}#scene .x5-dl.a{fill:#ffb3b3}
#scene .x5-dl.on{fill:#fff;text-decoration:underline}
#scene .x5-jk{fill:#111;stroke:#8a8f95;stroke-width:2}
#scene .x5-jl{font:700 11px var(--sans);fill:#d0d4d8}
#scene .x5-jl.a{fill:#ffb3b3}#scene .x5-jl.v{fill:#ffe680}
#scene .x5-sm{font:600 9.5px var(--sans);fill:#9aa1a8}
#scene .x5-fz rect{fill:#e8e2d0;stroke:#9aa1a8}
#scene .x5-fz line{stroke:#6b7177;stroke-width:2}
#scene .x5-fz.blown rect{fill:var(--rsoft);stroke:var(--r)}
#scene .x5-fz.blown line{stroke:var(--r);stroke-dasharray:6 6}
#scene .x5-plug{stroke:#15191c;stroke-width:1.5}
#scene .x5-red{fill:#d23a3a}#scene .x5-blk{fill:#22272b}
#scene .x5-lead{fill:none;stroke-width:4.5;stroke-linecap:round}
#scene #x5-lr{stroke:#d23a3a}#scene #x5-lb{stroke:#22272b}
#scene .x5-hand{stroke-width:9;stroke-linecap:round}
#scene .x5-tipl{stroke:#9aa3ad;stroke-width:2.6;stroke-linecap:round}
#scene .x5-pcb{fill:#2f8a57!important;stroke:#165c35!important}
#scene .x5-r33{fill:var(--r)}#scene .x5-gnd{fill:#1d2433}
#scene .x5-pad{fill:#e2c26b;stroke:#8a6a12}
#scene .x5-tr{stroke:#e2c26b;stroke-width:3}
#scene .x5-leg{stroke:#b9c0c7;stroke-width:2.4}
#scene .x5-res{fill:#e8d5a8!important;stroke:#8a6a12!important}
#scene .x5-wire{fill:none;stroke-width:4;stroke-linejoin:round}
#scene .x5-wr{stroke:var(--r)}#scene .x5-wb{stroke:#22272b}
#scene .x5-con{fill:#9aa1a8!important;stroke:#4a5056!important}
#scene #x5-bulb{fill:#f4f6f8;stroke:#8a8f95;stroke-width:1.5}#scene #x5-bulb.on{fill:#fff3b0}
#scene #x5-glow{fill:var(--y);opacity:0}
#scene #x5-bled,#scene #x5-psul{fill:#555}#scene #x5-bled.on,#scene #x5-psul.on{fill:var(--g)}
#scene .x5-gry.ft{fill:#eceef0!important}#scene .x5-gry.fl{fill:#d3d7db!important}#scene .x5-gry.fr{fill:#b7bdc3!important}#scene .x5-gry{stroke:#5c636a!important}
#scene #x5-psuv{font:700 12px var(--mono);fill:#1b3a2c}
#scene .x5-lb{font:600 12.5px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x5-lw{font:600 11.5px var(--mono);fill:#fff}
#scene #x5-spark{fill:#ffe680;stroke:#c27a00;stroke-width:1.5;opacity:0}
#scene .x5-hl{fill:none;stroke:var(--y);stroke-width:3.5;opacity:0;transition:opacity .25s}
#scene .x5-hl.on{opacity:1}
#scene .x5-dots circle{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x5-tdots circle{fill:#6cc5ff;stroke:#1d5f8a;stroke-width:1}
.x5-big{font:600 28px/1.2 var(--mono);padding:4px 16px 8px;color:var(--blue);display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.x5-big small{font:500 15px var(--mono);color:var(--ink2)}
.x5-hot{color:var(--r)}
.x5-dbtn{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:12px 16px 8px}
.x5-dbtn button{border:1px solid var(--line);background:var(--pan);min-height:44px;padding:6px;font-size:14px}
.x5-dbtn button[aria-pressed=true]{border-color:var(--blue);background:var(--bsoft);color:var(--blue);font-weight:600}
.x5-rt{width:calc(100% - 32px);margin:0 16px 8px;border-collapse:collapse;font-size:13.5px}
.x5-rt th,.x5-rt td{border-bottom:1px solid var(--line2);padding:5px 6px;text-align:left}
.x5-rt th{color:var(--ink2);font-weight:500}.x5-rt td:nth-child(2){font-family:var(--mono)}
.x5-rt tr.on td{background:var(--bsoft)}
.x5-lab{display:grid;gap:8px;padding:12px 16px 4px}
.x5-lab>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.x5-lab span{width:96px;font-size:13px;color:var(--ink2)}
.x5-lab button{border:1px solid var(--line);background:var(--pan);min-height:40px;padding:4px 10px;font-size:14px}
.x5-lab button[aria-pressed=true]{border-color:var(--blue);background:var(--bsoft);color:var(--blue);font-weight:600}
.x5-res{padding:10px 12px;border-left:4px solid}.x5-res.ok{border-color:var(--g);background:var(--gsoft)}.x5-res.may{border-color:var(--y);background:var(--ysoft)}.x5-res.bad{border-color:var(--r);background:var(--rsoft)}
.x5-res p{color:var(--ink);margin-top:4px}
.x5-warn{margin-top:8px;padding:8px 10px;background:var(--rsoft);color:var(--ink);font-size:14px}
.x5-st{list-style:none;padding:0;display:grid;gap:6px;margin-top:6px}
@media(max-width:560px){.x5-dbtn{grid-template-columns:repeat(2,minmax(0,1fr))}.x5-lab span{width:100%}}
`,
  steps: [
    {t: 'หน้าปัดและช่องเสียบ',
      photos: [{f: 'dmm.jpg', t: 'มิเตอร์จริงมีปุ่มหมุนตรงกลางและช่องเสียบสี่ช่องด้านล่าง ดูป้าย 10A MAX, mA µA, COM และ VΩHz และคำว่า FUSED ที่บอกว่าช่องกระแสมีฟิวส์'}],
      p: 'ปุ่มหมุนเลือกว่าจะวัดอะไร ส่วนช่องเสียบเลือกว่ากระแสจะไหลผ่านทางไหนในเครื่อง สายดำเสียบ `COM` ไว้ตลอด สายแดงเสียบ `VΩHz` เป็นปกติ และ**ช่อง A ใช้เฉพาะตอนวัดกระแส**',
      say: ['มัลติมิเตอร์เป็นเครื่องมือที่ช่างทดสอบใช้ทุกวัน เครื่องเดียววัดได้ทั้งแรงดัน กระแส และความต้านทาน',
        'ดูที่จอด้านบนก่อน ตัวเลขบนจอต้องอ่านพร้อมหน่วยเสมอ เพราะมิเตอร์สลับระหว่างมิลลิโวลต์กับโวลต์ให้เองได้',
        'ปุ่มหมุนตรงกลางใช้เลือกว่าจะวัดอะไร ตำแหน่ง V ขีดตรงใช้วัดไฟตรง และตำแหน่ง V คลื่นใช้วัดไฟสลับ',
        'ฝั่งขวาคือโอห์มสำหรับความต้านทาน โหมดปี๊บสำหรับเช็กว่าสองจุดต่อถึงกัน และโหมดไดโอด ส่วนด้านล่างซ้ายคือ mA กับ A สำหรับวัดกระแส',
        'ดูช่องเสียบสี่ช่องด้านล่าง สายดำเสียบช่อง COM ไว้ตลอด และสายแดงเสียบช่อง VΩHz เป็นปกติ',
        'เวลาวัดกระแสเท่านั้น สายแดงจึงย้ายไปช่อง mA หรือช่อง 10A ซึ่งข้างในมีฟิวส์กันไว้',
        'ข้างในช่องวัดกระแสมีความต้านทานต่ำมาก ถ้าสายแดงค้างอยู่ช่องนี้แล้วไปแตะรางไฟ มิเตอร์จะกลายเป็นทางลัดและฟิวส์จะขาด',
        'ปุ่ม RANGE ใช้เลือกช่วงวัดเอง และปุ่ม HOLD ใช้ค้างตัวเลขไว้ จำไว้ว่าวัดกระแสเสร็จแล้วต้องย้ายสายแดงกลับช่อง VΩHz ทันที'],
      kv: [['V⎓ และ V~', 'วัดแรงดันไฟตรงและไฟสลับ'], ['Ω ·))) ▷|', 'วัดความต้านทาน เสียงปี๊บ และไดโอด ทั้งหมดต้องปิดไฟวงจร'], ['mA และ A', 'วัดกระแส โดยย้ายสายแดงไปช่อง mA หรือ 10A'], ['จอ', 'อ่านเลขพร้อมหน่วย เพราะมิเตอร์สลับ mV กับ V เองได้']],
      mis: ['สายแดง**ค้างช่อง A** แล้วไปแตะราง ทำให้ลัดวงจรและฟิวส์ขาด'],
      q: {q: 'วัดกระแสเสร็จแล้ว ต้องทำอะไรกับสายแดงก่อนวัดอย่างอื่น', o: ['ปล่อยไว้ช่องเดิม', 'ย้ายกลับช่อง VΩHz ทันที', 'ย้ายไปช่อง COM'], a: 1, w: 'ถ้าสายแดงค้างช่อง A แล้วไปแตะราง มิเตอร์จะกลายเป็นทางลัดและฟิวส์จะขาด'}},
    {t: 'วัดแรงดัน แตะคร่อมสองจุด',
      photos: [{f: 'multimeter_probes.jpg', t: 'สายวัดจริงมีสีแดงและสีดำ ปลายแหลมใช้แตะจุดวัด อีกฝั่งเป็นปลั๊กกล้วยที่มีปลอกหุ้มไว้เสียบช่องของมิเตอร์'}, {f: 'bench_psu.jpg', t: 'PSU บนโต๊ะคือแหล่งไฟที่รู้ค่า ดูตัวเลขแรงดันบนจอและขั้วสีแดงกับสีดำด้านหน้า ใช้ตรวจมิเตอร์ก่อนเริ่มงาน'}],
      p: 'หมุนไป `V⎓` แล้ว**ให้สายดำแตะ GND ก่อน** จึงแตะสายแดงที่จุดที่ต้องการวัด การวัดแรงดันไม่ต้องตัดสาย และโหมด V มีความต้านทานราว `10 MΩ` จึงดึงกระแสน้อยมากจนวงจรไม่เพี้ยน',
      say: ['แรงดันคือความต่างของไฟระหว่างสองจุด การวัดจึงใช้สายสองเส้นแตะคร่อมสองจุดนั้นโดยไม่ต้องตัดสายใด ๆ',
        'ช่างที่ดีจะตรวจมิเตอร์กับแหล่งไฟที่รู้ค่าก่อน ดูที่มิเตอร์วัด PSU ที่ตั้งไว้ 12 โวลต์ แล้วจอขึ้น 12.00 ก็แปลว่ามิเตอร์ใช้ได้',
        'จากนั้นให้สายดำแตะ GND ก่อน แล้วจึงแตะสายแดงที่ราง 3.3 โวลต์ จอขึ้น 3.302 โวลต์',
        'คำว่า AUTO บนจอแปลว่ามิเตอร์เลือกช่วงวัดให้เอง ถ้ากดปุ่ม RANGE เราจะเลือกช่วงเองได้ แต่จำนวนทศนิยมจะเปลี่ยนตามช่วง',
        'ในมิเตอร์ตัวอย่างนี้ ช่วง 6 โวลต์อ่านได้ละเอียดถึงหนึ่งมิลลิโวลต์ ช่วง 600 โวลต์อ่านได้แค่ 3.3 และถ้าเลือกช่วง 600 มิลลิโวลต์ซึ่งเล็กกว่าค่าจริง จอจะขึ้น OL ซึ่งแปลว่าเกินช่วง',
        'ถ้าสลับสาย จอจะขึ้นเลขติดลบ ซึ่งแปลว่าสายสลับขั้วกัน และมิเตอร์ไม่พัง',
        'โหมดวัดแรงดันมีความต้านทานในตัวราว 10 เมกะโอห์ม มิเตอร์จึงดึงกระแสจากราง 3.3 โวลต์เพียงราว 0.33 ไมโครแอมป์ ซึ่งน้อยมากจนวงจรไม่เพี้ยน',
        'จำไว้ว่าต้องตั้งก่อนแล้วจึงแตะทีหลัง คือหมุนโหมด ก้มดูช่อง ให้สายดำแตะ GND ก่อน แล้วอ่านเลขพร้อมหน่วยและเครื่องหมาย'],
      kv: [['ต่อแบบไหน', 'แตะคร่อมสองจุดโดยไม่ต้องตัดสาย'], ['ไฟของวงจร', 'เปิดไว้ได้'], ['เลขติดลบ', 'แปลว่าสลับสาย และมิเตอร์ไม่พัง'], ['ตั้งก่อน แตะทีหลัง', 'หมุนโหมด ก้มดูช่อง ดำแตะ GND ก่อน แล้วอ่านเลขพร้อมหน่วยและเครื่องหมาย']],
      mis: ['ตั้ง `V~` ไปวัดไฟตรง จึงได้เลขแปลก ๆ'],
      q: {q: 'วัดราง 3.3 V แล้วจอขึ้น -3.302 V แปลว่าอะไร', o: ['มิเตอร์พัง', 'สลับสายแดงกับสายดำ', 'รางมีไฟสลับ'], a: 1, w: 'เลขติดลบแปลว่าสลับสาย ค่าจริงคือ 3.302 V และมิเตอร์ไม่พัง'}},
    {t: 'วัดกระแส เปิดวงแล้วแทรก',
      photos: [{f: 'fuse_glass_cartridge.jpg', t: 'ฟิวส์หลอดแก้วแบบนี้อยู่ในช่องวัดกระแส ดูลวดเส้นเล็กในหลอด ถ้าลวดยังต่อกันคือฟิวส์ดี ถ้าลวดขาดมิเตอร์จะอ่านกระแสได้ศูนย์'}],
      p: 'กระแสต้องไหลผ่านมิเตอร์ จึงต้อง**ปิดไฟ เปิดวง แล้วแทรกมิเตอร์เข้าไป** และย้ายสายแดงไปช่อง `mA` หรือ `10A` ตามกระแสที่คาดไว้ ข้างในช่อง A คือ `shunt` ที่มีความต้านทานต่ำมาก ถ้าไปแตะคร่อมแหล่งจ่ายจะลัดวงจรทันที',
      say: ['กระแสคือปริมาณไฟที่ไหลผ่านสาย มิเตอร์จึงต้องอยู่ในทางที่กระแสไหลผ่าน ไม่ใช่แตะคร่อมจากข้างนอก',
        'ดูหลอด 12 โวลต์ที่ติดอยู่ หลอดตัวอย่างนี้กินกระแส 0.25 แอมแปร์ จึงมีความต้านทาน 12 หาร 0.25 เท่ากับ 48 โอห์ม',
        'ขั้นแรกให้ปิดไฟ PSU แล้วเปิดวงตรงขั้วต่อสีเทา จากนั้นหมุนไปที่ mA และย้ายสายแดงไปช่อง mA',
        'แตะสายแดงฝั่ง PSU และสายดำฝั่งหลอด แล้วเปิดไฟ กระแสจะไหลผ่านมิเตอร์ และหลอดติดอีกครั้ง',
        'จอขึ้นราว 245 มิลลิแอมป์ ซึ่งต่ำกว่า 250 นิดหนึ่ง เพราะข้างในช่อง mA มีความต้านทานเล็กน้อย',
        'ทีนี้ดูความผิดพลาดที่เจอบ่อย ถ้าเอาสายที่เสียบช่อง mA ไปแตะคร่อมหลอด มิเตอร์จะกลายเป็นทางลัด PSU จ่ายกระแสเต็มที่ และฟิวส์ช่อง mA ขาดทันที',
        'หลังจากนั้นมิเตอร์จะอ่านกระแสได้ศูนย์ตลอด ถ้าเจออาการนี้ให้สงสัยฟิวส์และแจ้งพี่เลี้ยง และห้ามเปลี่ยนฟิวส์ด้วยลวดหรือฟิวส์ผิดชนิด',
        'จำไว้ว่าวัดกระแสต้องปิดไฟ เปิดวง แล้วแทรกมิเตอร์ และวัดเสร็จแล้วต้องย้ายสายแดงกลับช่อง VΩHz ทันที'],
      kv: [['หลอด 12 V (ตัวอย่าง)', 'กินกระแส 0.25 A จึงมีความต้านทาน 12 ÷ 0.25 = 48 Ω'], ['เลือกช่อง', 'คาดว่ากระแสน้อยใช้ mA ถ้ามากใช้ 10A'], ['ช่อง 10A', 'วัดได้นานไม่เกินเวลาที่ป้ายเขียนไว้ ถ้าเกิน มิเตอร์จะร้อนเกิน'], ['อ่านได้ 0 ตลอด', 'ให้สงสัยฟิวส์ช่อง mA แล้วแจ้งพี่เลี้ยง']],
      mis: ['สายแดงค้างช่อง A แล้วแตะคร่อมแหล่งจ่าย ทำให้**ลัดวงจรและฟิวส์ขาด**', 'เปลี่ยนฟิวส์ด้วยลวดหรือฟิวส์ผิดชนิด ซึ่ง**อันตรายมาก**', 'วัดช่อง 10A นานเกินที่ป้ายเขียนไว้ จนมิเตอร์ร้อนเกิน'],
      q: {q: 'จะวัดกระแสของหลอด ควรต่อมิเตอร์อย่างไร', o: ['แตะคร่อมขั้วหลอดสองข้าง', 'ปิดไฟ เปิดวง แล้วแทรกมิเตอร์ในวง', 'แตะสายแดงที่ขั้วบวกของ PSU อย่างเดียว'], a: 1, w: 'กระแสต้องไหลผ่านมิเตอร์ ถ้าแตะคร่อมหลอด มิเตอร์จะกลายเป็นทางลัดแทน'}},
    {t: 'ความต้านทาน เสียงปี๊บ และไดโอด',
      photos: [{f: 'diode_1n4007_band.jpg', t: 'ไดโอด 1N4007 ตัวสีดำ ดูแถบสีเทาที่ปลายด้านหนึ่ง ฝั่งนั้นคือแคโทด ให้สายดำแตะฝั่งแถบ'}],
      p: 'มิเตอร์ปล่อยกระแสของมันเองออกมาวัด จึงต้อง**ปิดไฟและวัด V ให้เป็นศูนย์ก่อน** ถ้าจอขึ้น `OL` ในโหมด Ω แปลว่าทางขาด ไม่ใช่มิเตอร์เสีย และค่าที่วัดบนบอร์ดอาจต่ำกว่าจริงเพราะมีชิ้นส่วนต่อขนานอยู่',
      say: ['โหมดโอห์มต่างจากโหมดแรงดัน เพราะมิเตอร์ปล่อยกระแสเล็ก ๆ ของมันเองออกมาเพื่อวัด',
        'ถ้าวงจรยังมีไฟ ไฟของวงจรจะไปปนกับกระแสของมิเตอร์ จึงต้องปิดไฟ แล้ววัดแรงดันให้ได้ศูนย์ก่อน ดูที่จอซึ่งขึ้น 0.000 โวลต์',
        'หมุนไปที่โอห์ม แล้วแตะปลายสายเข้าหากันก่อน จอต้องขึ้นใกล้ศูนย์ ถ้าไม่ใกล้ศูนย์แปลว่าสายหรือมิเตอร์มีปัญหา',
        'แตะคร่อม R1 ซึ่งเป็นตัวต้านทาน 220 โอห์ม จอขึ้น 220.0 โอห์ม ส่วนถ้าแตะคร่อมลายวงจรที่ขาด จอจะขึ้น OL ซึ่งแปลว่าทางขาด ไม่ใช่มิเตอร์เสีย',
        'ดู R45 ซึ่งเป็น 1 กิโลโอห์ม และมี R46 อีก 1 กิโลโอห์มต่อขนานอยู่ จอขึ้นแค่ 500 โอห์ม เพราะกระแสจากมิเตอร์ไหลผ่านทั้งสองตัว จึงต้องเทียบกับแบบวงจรทุกครั้ง',
        'โหมดปี๊บใช้เช็กว่าสองจุดต่อถึงกันไหม จุดที่ต่อกันดีมีความต้านทานต่ำกว่าหนึ่งโอห์มมาก มิเตอร์จึงปี๊บ แต่บางรุ่นยังปี๊บที่ 30 ถึง 50 โอห์ม จุดที่มี 10 โอห์มซึ่งผิดปกติแล้วก็อาจยังปี๊บได้',
        'โหมดไดโอดใช้ให้สายแดงแตะขาแอโนดและสายดำแตะขาแคโทด ไดโอดซิลิคอนจะอ่านได้ราว 0.5 ถึง 0.7 โวลต์ และถ้ากลับสายควรได้ OL',
        'จำไว้ว่าโหมดโอห์ม ปี๊บ และไดโอด ต้องปิดไฟวงจรทุกครั้ง และค่าบนบอร์ดต้องเทียบกับแบบวงจรก่อนสรุปว่าชิ้นส่วนเสีย'],
      kv: [['ปลายสายแตะกัน', 'ต้องได้ใกล้ศูนย์ก่อนเริ่มวัด'], ['R45 1 kΩ ขนาน 1 kΩ', 'อ่านได้ 500 Ω จึงต้องเทียบกับแบบวงจร ส่วน ICT แก้ด้วยเข็ม `guard`'], ['เสียงปี๊บ', 'บางรุ่นยังปี๊บที่ราว 30–50 Ω แต่จุดบัดกรีดีควรต่ำกว่า 1 Ω มาก'], ['ไดโอดซิลิคอน', 'ทางที่กระแสผ่านได้อ่านราว 0.5–0.7 V และกลับสายควรได้ OL']],
      mis: ['วัด Ω ตอนวงจรมีไฟ ทำให้**เลขเพี้ยน** และมิเตอร์หรือบอร์ดเสียได้'],
      q: {q: 'วัด R45 ซึ่งเป็น 1 kΩ บนบอร์ดแล้วได้ 500 Ω ควรสรุปอย่างไร', o: ['R45 เสีย', 'ดูแบบวงจรก่อน เพราะอาจมีตัวต้านทานต่อขนานอยู่', 'มิเตอร์เสีย'], a: 1, w: 'กระแสจากมิเตอร์ไหลผ่านตัวที่ต่อขนานด้วย 1 kΩ ขนาน 1 kΩ จึงอ่านได้ 500 Ω แม้ R45 จะดี'}}
  ],
  draw(api) {
    I = api.iso(34, 662, 84);
    I.CX = 34 * .866; I.CY = 34 * .5;
    const {box, top, text, line, P, pts} = I;
    const at = (x, y, z) => P(x, y, z);
    const circ = (c, r, cls, id = '') => `<polygon ${id ? `id="${id}"` : ''} class="${cls}" points="${pts(Array.from({length: 14}, (_, k) => [c[0] + r * Math.cos(k / 14 * 6.283), c[1] + r * Math.sin(k / 14 * 6.283), c[2]]))}"/>`;
    let s = I.grid(-1, 13, -1, 13);
    /* --- board: 3.3 V rail, GND, R1, broken trace, D1, R45 with R46 in parallel --- */
    s += box(0, 0, 0, 12, 6, .35, 'x5-pcb');
    s += top(.36, .5, 11.5, .6, 1, 'x5-r33') + top(.36, .5, 11.5, 5, 5.4, 'x5-gnd');
    s += text(1.4, .8, .36, 'ราง 3.3 V', 'x5-lw', 4) + text(1.4, 5.2, .36, 'GND', 'x5-lw', 4);
    s += circ([6, .8, .37], .28, 'x5-pad') + circ([6, 5.2, .37], .28, 'x5-pad') + circ([11, 5.2, .37], .28, 'x5-pad');
    // through-hole parts sit on the board top (z .37): draw them with an iso whose z=0 is the board surface
    const IB = api.iso(34, 662, 84 - .37 * 34 * .72);
    s += IB.axialR(3, 2.2, .32, IB.bandsFor(R1), {along: 'y', L: 1.6, D: .58, lead: 1.2});
    s += text(4, 3, .4, 'R1 220 Ω', 'x5-lw', 4);
    s += line([5.2, 2, .37], [5.2, 2.85, .37], 'x5-tr') + line([5.2, 3.15, .37], [5.2, 4, .37], 'x5-tr') + circ([5.2, 2, .37], .2, 'x5-pad') + circ([5.2, 4, .37], .2, 'x5-pad');
    s += text(4.5, 4.5, .4, 'ลายขาด', 'x5-lw', 4);
    s += line([7, 1.8, .37], [7, 2.3, .37], 'x5-leg') + line([7, 3.7, .37], [7, 4.2, .37], 'x5-leg') + box(6.8, 2.3, .37, .4, 1.4, .35, 'dk') + top(.73, 6.8, 7.2, 3.45, 3.62, 'x5-pad');
    s += text(7.7, 3, .4, 'D1', 'x5-lw', 4);
    for (const x of [9.2, 10.4]) s += IB.axialR(x, 2.3, .3, IB.bandsFor(R45), {along: 'y', L: 1.4, D: .5, lead: .5});
    s += line([9.2, 1.8, .37], [10.4, 1.8, .37], 'x5-tr') + line([9.2, 4.2, .37], [10.4, 4.2, .37], 'x5-tr');
    s += text(9.2, 3, .9, 'R45', 'x5-lw', -6) + text(10.4, 3, .9, 'R46', 'x5-lw', -6) + text(9.8, 4.6, .4, 'ตัวละ 1 kΩ', 'x5-lw', 4);
    s += circ([1, 3, .4], .2, '', 'x5-bled');
    s += `<text id="x5-bsw" class="x5-lb" x="${P(.5, 3, .4)[0].toFixed(1)}" y="${(P(.5, 3, .4)[1] - 20).toFixed(1)}" text-anchor="middle">ไฟบอร์ด: เปิด</text>`;
    /* --- lamp loop: bench PSU, wires, connector that can open, lamp --- */
    s += box(1, 9, 0, 3.5, 2.2, 2, 'x5-gry');
    s += I.fy(11.2, 1.3, 3.3, 1, 1.7, 'x5-lcd');
    const pv = P(2.3, 11.2, 1.35);
    s += `<text id="x5-psuv" x="${pv[0].toFixed(1)}" y="${(pv[1] + 4).toFixed(1)}" text-anchor="middle">12.0 V</text>`;
    s += circ([3.9, 11.2, 1.35], .15, '', 'x5-psul').replace('<polygon', '<polygon');
    s += text(2.7, 9, 2, 'PSU', 'x5-lb', -8);
    s += `<polyline class="x5-wire x5-wr" points="${pts([[4.5, 9.6, .6], [5, 9.6, .05], [5, 9.8, .05], [5.6, 9.8, .05]])}"/>`;
    s += `<polyline class="x5-wire x5-wr" points="${pts([[6.4, 9.8, .05], [9.4, 9.8, .05], [9.4, 10.1, .05]])}"/>`;
    s += `<polyline class="x5-wire x5-wb" points="${pts([[9.4, 10.7, .05], [9.4, 11, .05], [5, 11, .05], [5, 10.6, .05], [4.5, 10.6, .6]])}"/>`;
    s += circ([4.5, 9.6, .6], .16, 'x5-red') + circ([4.5, 10.6, .6], .16, 'x5-blk');
    s += `<g id="x5-jl">${box(5.5, 9.65, 0, .5, .3, .32, 'x5-con')}</g><g id="x5-jr">${box(6, 9.65, 0, .5, .3, .32, 'x5-con')}</g>`;
    s += text(6, 9.2, .3, 'ขั้วต่อ', 'x5-lb', -6);
    s += box(9.1, 10.1, 0, .6, .6, .45, 'dk');
    const bc = P(9.4, 10.4, 1.25);
    s += `<circle id="x5-glow" cx="${bc[0].toFixed(1)}" cy="${bc[1].toFixed(1)}" r="34"/><circle id="x5-bulb" cx="${bc[0].toFixed(1)}" cy="${bc[1].toFixed(1)}" r="15"/>`;
    s += `<text class="x5-lb" x="${(bc[0] + 34).toFixed(1)}" y="${(bc[1] + 4).toFixed(1)}">หลอด 12 V</text>`;
    /* highlight outlines in the scene */
    s += `<rect class="x5-hl" id="x5-hdisp" x="44" y="32" width="244" height="120" rx="8"/><rect class="x5-hl" id="x5-hdial" x="66" y="200" width="200" height="186" rx="12"/><rect class="x5-hl" id="x5-hjack" x="42" y="438" width="248" height="70" rx="8"/><rect class="x5-hl" id="x5-hkey" x="44" y="154" width="244" height="40" rx="8"/>`;
    /* --- the multimeter (front view) --- */
    s += `<rect class="x5-hol" x="24" y="14" width="284" height="572" rx="24"/><rect class="x5-body" x="38" y="28" width="256" height="544" rx="14"/>`;
    s += `<rect class="x5-lcd" x="52" y="40" width="228" height="104" rx="6"/>`;
    s += `<text id="x5-auto" class="x5-ind" x="62" y="58" style="opacity:0">AUTO</text><text id="x5-hold" class="x5-ind" x="104" y="58" style="opacity:0">HOLD</text><text id="x5-dc" class="x5-ind" x="148" y="58"></text>`;
    s += `<g id="x5-bp" class="x5-ind"><text class="x5-ind" x="236" y="58">·)))</text></g>`;
    s += `<text id="x5-dig" x="236" y="122" text-anchor="end"></text><text id="x5-unit" x="241" y="122"></text>`;
    s += `<rect class="x5-key" x="52" y="158" width="100" height="32" rx="6"/><text class="x5-kt" x="102" y="179" text-anchor="middle">RANGE</text>`;
    s += `<rect class="x5-key" x="180" y="158" width="100" height="32" rx="6"/><text class="x5-kt" x="230" y="179" text-anchor="middle">HOLD</text>`;
    const cx = 166, cy = 300;
    s += `<circle class="x5-ring" cx="${cx}" cy="${cy}" r="62"/><g id="x5-knob"><circle class="x5-knobc" cx="${cx}" cy="${cy}" r="46"/><rect x="${cx - 9}" y="${cy - 46}" width="18" height="92" rx="6" fill="#5c636a" stroke="#8a8f95"/><line class="x5-ptr" x1="${cx}" y1="${cy - 10}" x2="${cx}" y2="${cy - 52}"/></g>`;
    for (const [d, [a, lab]] of Object.entries(DIAL)) {
      const r = a * Math.PI / 180, cls = d === 'vdc' || d === 'vac' ? 'v' : d === 'ma' || d === 'a' ? 'a' : d === 'off' ? '' : 'o';
      s += `<text class="x5-dl ${cls}" data-d="${d}" x="${(cx + 86 * Math.cos(r)).toFixed(1)}" y="${(cy + 86 * Math.sin(r) + 5).toFixed(1)}" text-anchor="middle">${E(lab)}</text>`;
    }
    s += `<text class="x5-sm" x="52" y="404">ฟิวส์ข้างในเครื่อง</text>`;
    s += `<g id="x5-fma" class="x5-fz"><rect x="150" y="394" width="40" height="14" rx="4"/><line x1="150" y1="401" x2="190" y2="401"/></g><text class="x5-sm" x="170" y="422" text-anchor="middle">mA</text>`;
    s += `<g id="x5-fa" class="x5-fz"><rect x="214" y="394" width="40" height="14" rx="4"/><line x1="214" y1="401" x2="254" y2="401"/></g><text class="x5-sm" x="234" y="422" text-anchor="middle">10A</text>`;
    for (const j of ['a', 'ma', 'com', 'v']) {
      const x = JX[j], cls = j === 'a' || j === 'ma' ? 'a' : j === 'v' ? 'v' : '';
      if (j === 'a' || j === 'ma') s += `<text class="x5-sm" x="${x}" y="446" text-anchor="middle">FUSED</text>`;
      s += `<text class="x5-jl ${cls}" x="${x}" y="462" text-anchor="middle">${E(JN[j])}</text><circle class="x5-jk" cx="${x}" cy="484" r="15"/><circle cx="${x}" cy="484" r="5" fill="#555"/>`;
    }
    s += `<text class="x5-sm" x="166" y="560" text-anchor="middle">CAT III 300V  CAT II 600V</text>`;
    /* plugs, leads, probes */
    const plug = (x, c) => `<rect class="x5-plug ${c}" x="${x - 10}" y="472" width="20" height="56" rx="6"/><circle class="x5-plug ${c}" cx="${x}" cy="484" r="12"/>`;
    s += `<path id="x5-lb" class="x5-lead"/><path id="x5-lr" class="x5-lead"/>`;
    s += plug(JX.com, 'x5-blk') + `<g id="x5-rplug">${plug(JX.v, 'x5-red')}</g>`;
    const probe = (id, c) => `<g id="${id}"><line class="x5-tipl" x1="0" y1="0" x2="-5" y2="-22"/><line class="x5-hand" stroke="${c}" x1="-5" y1="-22" x2="-20" y2="-80"/><line stroke="${c}" stroke-width="3" stroke-linecap="round" x1="-14" y1="-30" x2="2" y2="-34"/></g>`;
    s += probe('x5-pb', '#22272b') + probe('x5-pr', '#d23a3a');
    s += `<g id="x5-ld" class="x5-dots" style="opacity:0">${'<circle r="3.6"/>'.repeat(16)}</g><g id="x5-td" class="x5-tdots" style="opacity:0">${'<circle r="3.2"/>'.repeat(7)}</g>`;
    s += `<polygon id="x5-spark" points="${Array.from({length: 10}, (_, k) => { const r = k % 2 ? 6 : 17, a = k / 10 * 6.283; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`;
    /* probe target points (screen) */
    const T = (x, y, z) => at(x, y, z);
    Object.assign(TP, {
      v33: T(6, .8, .37), gnd: T(6, 5.2, .37), gnd2: T(11, 5.2, .37), r1a: T(3, 1.5, .37), r1b: T(3, 4.5, .37),
      brkA: T(5.2, 2, .37), brkB: T(5.2, 4, .37), d1a: T(7, 1.9, .37), d1k: T(7, 4.1, .37), r45a: T(9.2, 1.8, .37), r45b: T(9.2, 4.2, .37),
      psuP: T(4.5, 9.6, .6), psuN: T(4.5, 10.6, .6), jA: T(5.6, 9.8, .3), jB: T(6.4, 9.8, .3), lA: T(9.4, 9.9, .05), lB: T(9.4, 10.9, .05),
      restR: [400, 560], restB: [372, 590], tipR: [470, 470], tipB: [474, 472]
    });
    // series probes sit on the opened connector halves
    TP.jA = [TP.jA[0] - .4 * I.CX, TP.jA[1] - .4 * I.CY]; TP.jB = [TP.jB[0] + .4 * I.CX, TP.jB[1] + .4 * I.CY];
    return s;
  },
  before(api, k) {
    sceneReset(api);
    if (k === 1) { S.vt = 'rail'; S.ri = -1; S.swap = false; }
    if (k === 2) { S.aj = 'ma'; S.ac = 'series'; }
    if (k === 3) { S.ot = 'r1'; S.opw = false; }
    logReset(api, 'กด PLAY แล้วดูตัวเลขบนจอพร้อมภาพ');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    Object.assign(F, {I: .25, via: 'loop', test: 0});
    await drive(api, tick);
    F.test = 0; api.chip(null); hl(api);
  },
  cue(api, k, i) {
    const f = k === 'lab' ? LABSEG[i] : SEG[k]?.[i];
    if (!f) return;
    if (k === 'lab') bg(f(api)); else CQ.push(() => f(api));
  },
  lab: {
    name: 'ตั้งมิเตอร์แล้ววัดจริง', run: 'วัด',
    photos: [{f: 'dmm.jpg', t: 'ก่อนกดวัด ให้ดูว่าสายแดงเสียบช่องไหน ช่อง VΩHz สำหรับแรงดันและโอห์ม ช่อง mA µA หรือ 10A สำหรับกระแส'}, {f: 'multimeter_probes.jpg', t: 'สายดำเสียบ COM ไว้ตลอด เปลี่ยนแค่ช่องของสายแดง'}],
    say: ['แบบฝึกนี้ให้ลองตั้งมิเตอร์เองแล้ววัดของจริงสามอย่าง คือราง 3.3 โวลต์ ตัวต้านทาน R1 และกระแสของหลอด',
      'เลือกโจทย์ หมุนปุ่ม เลือกช่องเสียบของสายแดง เลือกวิธีต่อ และเลือกว่าจะเปิดหรือปิดไฟตอนต่อสาย แล้วกดปุ่มวัด',
      'ถ้าตั้งผิด ภาพจะแสดงผลที่เกิดขึ้นจริง เช่น ฟิวส์ขาด เลขเพี้ยน หรือจอขึ้น OL และฟิวส์ที่ขาดจะขาดค้างไว้จนกว่าพี่จะเปลี่ยนให้',
      'ก่อนเริ่ม ควรกดตรวจมิเตอร์กับ PSU 12 โวลต์ และเมื่อวัดกระแสเสร็จต้องย้ายสายแดงกลับช่อง VΩHz'],
    enter(api) {
      sceneReset(api); S.checked = false; lastV = null; S.task = 'rail'; S.conn = 'across'; S.cpw = 'on';
      setDial(api, 'off'); setRed(api, 'v');
      logReset(api, 'ตั้งมิเตอร์ แล้วกดวัด'); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      const cfg = {dial: M.dial, red: M.red, conn: S.conn, pw: S.cpw}, task = S.task;
      const o = measure(task, cfg.dial, cfg.red, cfg.conn, cfg.pw);
      api.chip(null);
      // power state while connecting
      if (task === 'lamp') { psuPw(api, cfg.pw === 'on'); boardPw(api, true); if (cfg.pw === 'off') lamp(api, 0); }
      else boardPw(api, cfg.pw === 'on');
      const series = task === 'lamp' && cfg.conn === 'series';
      gap(api, series); if (series) lamp(api, 0);
      const [r, b] = series ? ['jA', 'jB'] : TP_OF[task];
      disp(api, {t: '', u: ''});
      await probes(api, r, b, 1200);
      if (o.spark && series) await spark(api, TP.jA, false);
      if (task === 'lamp') psuPw(api, true);
      if (o.blow) { await spark(api, TP[r]); M[o.blow === 'ma' ? 'fuseMA' : 'fuseA'] = false; fuses(api); }
      else if (o.spark && !series) await spark(api, TP[r]);
      if (task === 'lamp') await api.tween(600, e => lamp(api, o.lampI * e));
      const f = cfg.dial === 'off' ? {t: '', u: ''} : fmt(FUNC[cfg.dial], o.val, cfg.dial === 'cont' ? 0 : M.range);
      disp(api, f, {auto: M.range < 0 && cfg.dial !== 'off', mode: cfg.dial === 'vdc' ? 'DC' : cfg.dial === 'vac' ? 'AC' : '', beep: cfg.dial === 'cont' && o.val != null && o.val < BEEP && o.extV < .05});
      lastV = judge(task, o, cfg);
      if (!S.checked && lastV[0] === 'ok') lastV = [lastV[0], lastV[1] + ' ครั้งหน้าให้ตรวจมิเตอร์กับแหล่งที่รู้ค่าก่อน'];
      LOG(api, [`${E(TASKS[task])} (${DIAL[cfg.dial][1]} สายแดง ${JN[cfg.red]})`, shown(f) + ' ' + api.res(lastV[0] === 'ok' ? 'ถูก' : lastV[0] === 'may' ? 'ยังไม่ใช่' : 'เสียหาย', lastV[0])]);
      chipAt(api, TP[r], lastV[0] === 'ok' ? 'วัดถูกวิธี' : lastV[0] === 'may' ? 'ยังไม่ใช่ค่าที่โจทย์ถาม' : 'เกิดความเสียหาย', lastV[0] === 'ok' ? '' : lastV[0], -60, -90);
      if (lastV[0] === 'ok' && cfg.red !== 'v') { await api.sleep(1500); chipAt(api, [JX[cfg.red], 484], 'วัดกระแสเสร็จ ย้ายสายแดงกลับช่อง VΩHz', 'may', 120, -40); }
      labCard(api); api.side(labSide(api));
    }
  }
});
}
