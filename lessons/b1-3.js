/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 3 อนุกรม ขนาน ตัวแบ่งแรงดัน และวงจรเปิด/ลัด
   Facts: TestBench/handbook/summary/p03_circuits.py
   Real computation: R อนุกรม/ขนาน, I = V ÷ R, Vout = Vin × R2 ÷ (R1 + R2), R2 ขนานกับโหลด,
   I และ P ของจุดลัด, ค่า Ω ระหว่างสองจุดคำนวณจากวงจรจริงด้วย nodal analysis (lab) */
{
const E = TDX.api.esc;
let I;
const D = ms => ms * 2.6; // play pacing, so the scene keeps moving while the teacher talks
const S = {mode: 'ser', ra: 12, rb: 12, cut: false, psu: true, vin: 12, r1: 30, r2: 10, load: 'none', pogo: false, bridge: false,
  fault: 'none', pair: 0, guess: null, seen: {}};
const f2 = v => v.toFixed(2);
const par = (a, b) => a * b / (a + b);
const LOADS = {none: ['ไม่มีอะไรแตะ', Infinity], meter: ['มิเตอร์โหมด V (10 MΩ)', 1e4], fix: ['ขาวัด fixture 10 kΩ ลง GND', 10]}; // kΩ
const fmtR = r => r == null ? 'OL' : r < 10 ? `${r.toFixed(2)} Ω` : r < 1000 ? `${r.toFixed(1)} Ω` : r < 1e6 ? `${(r / 1e3).toFixed(2)} kΩ` : `${(r / 1e6).toFixed(2)} MΩ`;

/* ---------- maths: resistance between two nodes of a real network ---------- */
function req(edges, a, b) {
  const adj = {}; for (const [u, v] of edges) { (adj[u] ||= []).push(v); (adj[v] ||= []).push(u); }
  const seen = new Set([b]), st = [b];
  while (st.length) { const n = st.pop(); for (const m of adj[n] || []) if (!seen.has(m)) { seen.add(m); st.push(m); } }
  if (!seen.has(a)) return null; // no path: the meter shows OL
  const nodes = [...seen].filter(n => n !== b), ix = Object.fromEntries(nodes.map((n, i) => [n, i])), N = nodes.length;
  const G = Array.from({length: N}, () => new Array(N + 1).fill(0));
  for (const [u, v, R] of edges) {
    if (!seen.has(u) || !seen.has(v)) continue;
    const g = 1 / R;
    if (u !== b) G[ix[u]][ix[u]] += g; if (v !== b) G[ix[v]][ix[v]] += g;
    if (u !== b && v !== b) { G[ix[u]][ix[v]] -= g; G[ix[v]][ix[u]] -= g; }
  }
  G[ix[a]][N] = 1; // inject 1 A at a, b is the reference
  for (let c = 0; c < N; c++) {
    let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(G[r][c]) > Math.abs(G[p][c])) p = r;
    [G[c], G[p]] = [G[p], G[c]];
    for (let r = 0; r < N; r++) if (r !== c) { const k = G[r][c] / G[c][c]; for (let j = c; j <= N; j++) G[r][j] -= k * G[c][j]; }
  }
  return G[ix[a]][N] / G[ix[a]][ix[a]];
}
const BASE = [['n12', 'mid', 30000], ['mid', 'gnd', 10000], ['v33', 'gnd', 1000], ['n12', 'gnd', 24]];
const FAULTS = {
  none: ['บอร์ดดี ไม่มีของเสีย', e => e],
  r2open: ['R2 ขาไม่ติดตะกั่ว (ทางขาด)', e => e.filter(x => !(x[0] === 'mid' && x[1] === 'gnd'))],
  r1open: ['R1 ขาด (ทางขาด)', e => e.filter(x => !(x[0] === 'n12' && x[1] === 'mid'))],
  bridge: ['ตะกั่วเชื่อมขา 3V3 กับ GND (ทางลัด)', e => [...e, ['v33', 'gnd', .4]]]
};
const PAIRS = [['n12', 'mid', 'ราง 12 V กับจุดกลาง', 'r12', 'mid'], ['mid', 'gnd', 'จุดกลางกับ GND', 'mid', 'gnd'], ['v33', 'gnd', 'ขา 3V3 กับขา GND ของชิป', 'v33', 'gndc'], ['n12', 'gnd', 'ราง 12 V กับ GND', 'r12', 'gnd']];
const measure = (fault, p) => req(FAULTS[fault][1](BASE), PAIRS[p][0], PAIRS[p][1]);

/* ---------- scene geometry ---------- */
const RAX = [0, 3];
const PLUS = [[-6.4, 1, .6], [-5, 1, .05], [-3, 1, .36]], MINUS = [[-3, 8.5, .36], [-5, 8.5, .05], [-5, 2.6, .05], [-6.4, 2.6, .6]];
const SER = [...PLUS, [0, 1, .36], [0, 3, .5], [0, 5.4, 1], [0, 6.6, .4], [3, 6.6, .4], [3, 5.4, 1], [3, 3, .5], [3, 2.2, .4], [5, 2.2, .4], [5, 8.5, .36], ...MINUS];
const PARB = x => [...PLUS, [x, 1, .36], [x, 3, .5], [x, 5.4, 1], [x, 8.5, .36], ...MINUS];
const TIP = {mid: [9, 4.8, .45], gnd: [10.4, 8.5, .36], r12: [10, 1, .36], v33: [14.2, 5.9, .36], gndc: [14.9, 7, .36], ga: [3.5, 2.2, .4], gb: [4.5, 2.2, .4], restR: [12.8, 12.6, 0], restB: [13.2, 13.8, 0]};
function mkPath(pts) {
  const seg = [], cum = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; cum.push(L); }
  const at = s => { s = ((s % L) + L) % L; let i = 0; while (i < seg.length - 1 && cum[i + 1] < s) i++; const t = seg[i] ? (s - cum[i]) / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
  return {L, at};
}
let PS, PP;
const ph = [0, 0, 0], ND = 14;
const curA = () => {
  if (!S.psu) return [0, 0, 0];
  if (S.mode === 'ser') return [S.cut ? 0 : S.vin / (S.ra + S.rb), 0, 0];
  return [0, S.vin / S.ra, S.vin / S.rb];
};
const tipNow = {r: [0, 0], b: [0, 0]};

/* ---------- scene state ---------- */
function drawDots(api) {
  const c = curA();
  api.q('#x3-ds').style.opacity = S.mode === 'ser' ? 1 : 0;
  api.q('#x3-dp0').style.opacity = api.q('#x3-dp1').style.opacity = S.mode === 'par' ? 1 : 0;
  if (S.mode === 'ser') [...api.q('#x3-ds').children].forEach((e, i) => api.at(e, PS.at(ph[0] + i * PS.L / ND)));
  else [0, 1].forEach(b => [...api.q('#x3-dp' + b).children].forEach((e, i) => api.at(e, PP[b].at(ph[b + 1] + i * PP[b].L / ND))));
  void c;
}
function scene(api) {
  const c = curA(), it = c[0] + c[1] + c[2];
  api.q('#x3-pv').textContent = S.psu ? `${f2(S.vin)} V` : 'OFF';
  api.q('#x3-pa').textContent = S.psu ? `${f2(it)} A` : '';
  api.q('#x3-ser').style.opacity = S.mode === 'ser' ? 1 : 0;
  api.q('#x3-par').style.opacity = S.mode === 'par' ? 1 : 0;
  api.q('#x3-gap').style.opacity = S.mode === 'ser' && !S.cut ? 1 : 0;
  api.q('#x3-cutm').style.opacity = S.cut ? 1 : 0;
  api.q('#x3-bridge').style.opacity = S.bridge ? 1 : 0;
  api.q('#x3-pogo').setAttribute('transform', `translate(0,${S.pogo ? 0 : -70})`);
  paintRes(api);
}
async function flow(api, ms) {
  let last = 0;
  await api.tween(ms, (e, k) => {
    const t = k * ms, dt = (t - last) / 1000; last = t;
    curA().forEach((i, b) => { ph[b] += Math.min(600, i * 110) * dt; });
    drawDots(api);
  });
}
function lead(api, w) {
  const j = I.P(...(w === 'r' ? [10.8, 14.6, .71] : [9.6, 14.6, .71])), p = tipNow[w], top = [p[0] + 10, p[1] - 34];
  api.at(api.q(w === 'r' ? '#x3-tr' : '#x3-tb'), p);
  api.q(w === 'r' ? '#x3-lr' : '#x3-lb').setAttribute('d', `M${j[0].toFixed(1)},${j[1].toFixed(1)} Q${((j[0] + top[0]) / 2).toFixed(1)},${(Math.max(j[1], top[1]) + 50).toFixed(1)} ${top[0].toFixed(1)},${top[1].toFixed(1)}`);
}
const setTip = (api, w, k) => { tipNow[w] = I.P(...TIP[k]); lead(api, w); };
async function moveTip(api, w, k, ms = 800) {
  const a = tipNow[w], b = I.P(...TIP[k]);
  await api.tween(ms, e => { tipNow[w] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 30]; lead(api, w); });
}
const meter = (api, mode, txt) => { api.q('#x3-mm').textContent = mode; api.q('#x3-mv').textContent = txt; };
const hl = (api, sel) => { api.qa('.x3-hl').forEach(e => e.classList.remove('on')); if (sel) api.qa(sel).forEach(e => e.classList.add('on')); };
const r2eff = () => { const rl = LOADS[S.load][1]; return isFinite(rl) ? par(S.r2, rl) : S.r2; }; // R2 with whatever touches the mid point
const vout = () => S.vin * r2eff() / (S.r1 + r2eff());
let nlog = 0;
const LOG = (api, cells) => api.log([++nlog, ...cells]);
const logReset = (api, empty) => { nlog = 0; api.cardB('บันทึกการวัด', 'อัปเดตพร้อมภาพ', api.logTable(['#', 'สิ่งที่ทำ', 'ค่า'], empty)); };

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
let PD = null, PQ = [0, 0], phD = 0, HOT = 0;
/* real through-hole resistors whose colour bands follow the values in S */
let IB = null;
const RPOS = [['ra', 0, 3, 5.4], ['rb', 3, 3, 5.4], ['r1', 9, 2, 4], ['r2', 9, 5.6, 7.6]];
const ohmsOf = k => k === 'ra' || k === 'rb' ? S[k] : S[k] * 1000;
const resAx = ([k, x, y0, y1], ohms) => IB.axialR(x, y0 + .3, .42, IB.bandsFor(ohms), {along: 'y', L: y1 - y0 - .6, D: .62, lead: .3, id: 'x3-' + k}).replace('<g ', `<g data-v="${ohms}" `);
function paintRes(api) {
  if (!IB) return;
  for (const r of RPOS) { const el = api.q('#x3-' + r[0]), v = ohmsOf(r[0]); if (el && el.dataset.v !== String(v)) el.outerHTML = resAx(r, v); }
  const t = (id, s) => { const el = api.q(id); if (el) el.textContent = s; };
  t('#x3-rat', `${S.ra} Ω`); t('#x3-rbt', `${S.rb} Ω`); t('#x3-r1t', `R1 ${S.r1} kΩ`); t('#x3-r2t', `R2 ${S.r2} kΩ`);
}
const divI = () => S.psu ? S.vin / (S.r1 + r2eff()) : 0; // mA, R in kΩ
function tick(api, t, dt) {
  curA().forEach((i, b) => { ph[b] += Math.min(600, i * 110) * dt; });
  drawDots(api);
  // divider current: R1 then R2 (and, with the fixture down, part of it goes up the pogo pin)
  const id = divI(), dd = api.q('#x3-dd');
  phD += Math.min(160, id / .3 * 30 + 6) * dt * (id > 0 ? 1 : 0);
  dd.style.opacity = id > 0 ? 1 : 0;
  [...dd.children].forEach((c, i) => api.at(c, PD.at(phD + i * PD.L / 6)));
  const dq = api.q('#x3-dq'), fixOn = S.load === 'fix' && S.pogo && S.psu;
  dq.style.opacity = fixOn ? 1 : 0;
  if (fixOn) [...dq.children].forEach((c, i) => api.at(c, [PQ[0], PQ[1] - 8 - ((t * 40 + i * 30) % 120)]));
  api.qa('.x3-hl.on').forEach(e => { e.style.strokeOpacity = (.5 + .5 * Math.sin(t * 6)).toFixed(2); });
  api.q('#x3-bridge').style.fill = HOT ? (Math.sin(t * 12) > 0 ? '#ff7a3a' : '#ffd23a') : '';
}
const say = (api, p, text, cls = '', dx = -60, dy = -70) => { const [x, y] = I.P(...p); api.pan(x); api.chip(x + dx, y + dy, text, cls); };
const P_A = [1.5, 3, 1], P_B = [9, 4.8, .5], P_C = [14.5, 5.2, .4], P_PSU = [-6.4, 1.8, 2.6];
const SEG = [
  [ // 1: series and parallel
    async api => { S.mode = 'ser'; S.cut = false; S.psu = true; scene(api); cardSP(api); hl(api, '#x3-ha'); say(api, P_A, 'ต่อตัวต้านทานได้สองแบบ อนุกรมกับขนาน', '', -40, -80); },
    async api => { hl(api, '#x3-ha'); say(api, P_A, 'อนุกรม จุดเหลืองผ่านตัวแรกก่อน แล้วจึงผ่านตัวที่สอง', '', -40, -80); },
    async api => { say(api, P_A, '12 + 12 = 24 Ω กระแสเท่ากันทุกตัว', '', -40, -80); LOG(api, ['ต่ออนุกรม 24 Ω', '<b>0.50 A</b>']); },
    async api => { hl(api, '#x3-hpsu'); say(api, P_PSU, '12 V ÷ 24 Ω = 0.5 A ตรงกับจอ', '', 20, -60); },
    async api => { S.mode = 'par'; scene(api); cardSP(api); hl(api, '#x3-ha'); say(api, P_A, 'ขนาน กระแสแยกเดินสองทาง แต่ละทางได้ 12 V', '', -40, -80); LOG(api, ['ต่อขนาน 6 Ω', '<b>2.00 A</b>']); },
    async api => { hl(api, '#x3-hpsu'); say(api, P_PSU, '12 ขนาน 12 = 6 Ω กระแสรวม 2 A', '', 20, -60); },
    async api => {
      hl(api, '#x3-ha, #x3-hpsu');
      for (const m of ['ser', 'par', 'ser', 'par']) { S.mode = m; scene(api); say(api, P_A, m === 'ser' ? 'อนุกรม 0.5 A' : 'ขนาน 2 A มากกว่า 4 เท่า', m === 'ser' ? '' : 'may', -40, -80); await api.sleep(1300); }
      cardSP(api);
    },
    async api => { hl(api, '#x3-ha'); say(api, P_A, 'R ขนานต่ำกว่าตัวที่เล็กที่สุด เปลี่ยนวิธีต่อต้องคิดกระแสใหม่', 'may', -40, -80); }
  ],
  [ // 2: divider
    async api => { hl(api, '#x3-hb'); setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, 'V⎓', '0.00'); cardDiv(api); say(api, P_B, 'R1 กับ R2 ต่ออนุกรม เอาแรงดันจากจุดกลาง', '', 30, -70); },
    async api => { say(api, P_B, 'ใช้ลดแรงดันให้ชิปเฝ้าแรงดันอ่าน หรือตั้งแรงดันขาออก', '', 30, -70); },
    async api => {
      hl(api, '#x3-hr1'); say(api, [9, 3, .8], 'R1 30 kΩ ด้านบน', '', 30, -70); await api.sleep(1500);
      hl(api, '#x3-hr2'); say(api, [9, 6.6, .8], 'R2 10 kΩ ด้านล่าง ต่อลง GND', '', 30, -70);
    },
    async api => { hl(api, '#x3-hb'); say(api, P_B, 'Vout = Vin × R2 ÷ (R1 + R2)', '', 30, -70); },
    async api => {
      await moveTip(api, 'b', 'gnd'); await moveTip(api, 'r', 'mid'); meter(api, 'V⎓', '3.00');
      say(api, P_B, '12 × 10 ÷ 40 = 3 V มิเตอร์อ่าน 3.00 V', '', 30, -70); LOG(api, ['แตะจุดกลางกับ GND', '<b>3.00 V</b>']);
    },
    async api => {
      S.r1 = 300; S.r2 = 100; api.q('#x3-r1t').textContent = 'R1 300 kΩ'; api.q('#x3-r2t').textContent = 'R2 100 kΩ'; cardDiv(api);
      say(api, P_B, '300 kΩ กับ 100 kΩ กระแสน้อยลง แต่ยังได้ 3 V', '', 30, -70); LOG(api, ['ถ้าเป็น 300 kΩ กับ 100 kΩ', '<b>3.00 V</b>']);
    },
    async api => { say(api, P_B, 'ตัวแบ่งแรงดันส่งแรงดันให้วงจรอ่าน ไม่ได้จ่ายไฟให้โหลด', 'may', 30, -70); },
    async api => { S.r1 = 30; S.r2 = 10; api.q('#x3-r1t').textContent = 'R1 30 kΩ'; api.q('#x3-r2t').textContent = 'R2 10 kΩ'; cardDiv(api); hl(api, '#x3-hr2'); say(api, P_B, 'แรงดันจุดกลางขึ้นกับสัดส่วน R2 ÷ (R1 + R2)', '', 30, -70); }
  ],
  [ // 3: fixture load
    async api => { hl(api, '#x3-hb'); S.load = 'none'; S.pogo = false; scene(api); say(api, P_B, 'วัดบนโต๊ะได้ค่าหนึ่ง ใส่ fixture ได้อีกค่าหนึ่ง', '', 30, -40); },
    async api => { const g = api.q('#x3-pogo'); g.setAttribute('transform', 'translate(0,-30)'); await api.sleep(900); g.setAttribute('transform', 'translate(0,-70)'); say(api, P_B, 'fixture คือแท่นที่มีเข็มลงมาแตะจุดวัด', '', 30, -40); },
    async api => { S.load = 'meter'; cardLoad(api); meter(api, 'V⎓', f2(vout())); say(api, P_B, 'มิเตอร์ 10 MΩ แทบไม่ดึงกระแส จึงอ่าน 3.00 V', '', 30, -40); LOG(api, ['วัดบนโต๊ะด้วยมิเตอร์', `<b>${f2(vout())} V</b>`]); },
    async api => {
      S.load = 'fix'; S.pogo = true; scene(api); cardLoad(api); say(api, P_B, 'เข็ม fixture กดลงมา ต่อลง GND ผ่าน 10 kΩ', 'may', 30, -40);
      const v0 = 3, v1 = vout(); await api.sleep(600); await api.tween(1400, e => meter(api, 'V⎓', f2(v0 + (v1 - v0) * e)));
      LOG(api, ['เข็ม fixture กดลงที่จุดกลาง', `<b>${f2(v1)} V</b>`]);
    },
    async api => { hl(api, '#x3-hr2'); say(api, [9, 6.6, .8], '10 kΩ ขนานกับ R2 10 kΩ เหลือ 5 kΩ', 'may', 30, -70); },
    async api => { hl(api, '#x3-hb'); say(api, P_B, '12 × 5 ÷ 35 ≈ 1.71 V ตรงกับที่โปรแกรมอ่าน', 'may', 30, -40); LOG(api, ['12 × 5 ÷ 35', `<b>${f2(vout())} V</b>`]); },
    async api => { say(api, P_B, 'บอร์ดไม่ได้เสีย ค่าตกเพราะโหลดของ fixture', '', 30, -40); },
    async api => { hl(api, '#x3-hr2'); say(api, P_B, 'อะไรที่ต่อจุดกลางลง GND จะขนานกับ R2', 'may', 30, -40); }
  ],
  [ // 4: open and short
    async api => { HOT = 0; S.psu = true; S.mode = 'ser'; S.cut = false; S.bridge = false; scene(api); hl(api, '#x3-ha'); say(api, [4, 2.2, .4], 'อาการเสียที่พบบ่อย ทางขาดกับทางลัด', '', -40, -60); },
    async api => { say(api, [4, 2.2, .4], 'ทางขาด เช่น ขาไม่ติดตะกั่ว หรือลายทองแดงขาด', '', -40, -60); },
    async api => { S.cut = true; scene(api); cardOS(api); hl(api, '#x3-ha, #x3-hpsu'); say(api, [4, 2.2, .4], 'ขาดจุดเดียว จุดเหลืองหยุดทั้งวง จอ 0 A', 'bad', -40, -60); LOG(api, ['สายหลุดหนึ่งจุด', '<b>0.00 A</b>']); },
    async api => {
      S.psu = false; scene(api); hl(api, '#x3-ha'); meter(api, 'Ω', '----');
      await Promise.all([moveTip(api, 'r', 'ga'), moveTip(api, 'b', 'gb')]); meter(api, 'Ω', 'OL');
      say(api, [4, 2.2, .4], 'ปิดไฟแล้ววัดคร่อมจุดขาด ได้ OL ไม่ใช่ศูนย์', 'bad', -40, -60); LOG(api, ['วัด Ω คร่อมจุดที่ขาด', '<b>OL</b>']);
    },
    async api => { hl(api, '#x3-hc'); say(api, P_C, 'ทางลัด เช่น ตะกั่วเชื่อมขาชิปติดกัน', '', -260, -70); },
    async api => {
      S.bridge = true; scene(api); await Promise.all([moveTip(api, 'r', 'v33'), moveTip(api, 'b', 'gndc')]);
      meter(api, 'Ω', '0.40'); cardOS(api); say(api, P_C, 'ตะกั่วเชื่อม 3V3 กับ GND อ่านได้ 0.4 Ω คือทางลัด', 'bad', -260, -70); LOG(api, ['วัดขา 3V3 กับ GND', '<b>0.40 Ω</b>']);
    },
    async api => { HOT = 1; say(api, P_C, 'ถ้าจ่ายไฟ 3.3 ÷ 0.4 = 8.25 A ร้อนราว 27 W', 'bad', -260, -70); LOG(api, ['ถ้าเผลอจ่ายไฟ', '<b>8.25 A, 27 W</b>']); },
    async api => { HOT = 0; say(api, P_C, 'OL คือทางขาด ค่าเกือบ 0 คือทางลัด สงสัยลัดห้ามจ่ายไฟ', 'may', -260, -70); }
  ]
];
const LABSEG = [
  async api => { hl(api, '#x3-ha, #x3-hb, #x3-hc'); say(api, [9, 4.8, .5], 'บอร์ดนี้ปิดไฟแล้ว อาจมีของเสียหนึ่งจุด', '', 30, -70); },
  async api => { hl(api); say(api, [10.4, 11.95, .71], 'เลือกคู่จุด แล้วกดวัด', '', 40, -40); },
  async api => { say(api, [10.4, 11.95, .71], 'เทียบกับค่าของบอร์ดดีทางขวา', '', 40, -40); },
  async api => { hl(api, '#x3-hc'); say(api, P_C, 'OL = ทางขาด เกือบ 0 = ทางลัด', 'may', -260, -70); },
  async api => { hl(api); api.chip(null); }
];

/* ---------- step cards ---------- */
function cardSP(api) {
  const rs = S.ra + S.rb, rp = par(S.ra, S.rb), is = S.vin / rs, ip = S.vin / rp;
  api.cardA('อนุกรมกับขนาน', 'เลือกวิธีต่อ แล้วเลื่อนค่า', `<div class="defs"><button data-m="ser" aria-pressed="${S.mode === 'ser'}">ต่ออนุกรม</button><button data-m="par" aria-pressed="${S.mode === 'par'}">ต่อขนาน</button></div>
   <label class="x3-sl">R ตัวที่ 1 <input id="x3ra" type="range" min="2" max="48" step="1" value="${S.ra}"> <b>${S.ra} Ω</b></label>
   <label class="x3-sl">R ตัวที่ 2 <input id="x3rb" type="range" min="2" max="48" step="1" value="${S.rb}"> <b>${S.rb} Ω</b></label>
   <div class="kv x3-kv"><div>อนุกรม</div><div>${S.ra} + ${S.rb} = <b>${rs} Ω</b> กระแส 12 ÷ ${rs} = <b>${f2(is)} A</b> เท่ากันทุกตัว</div>
   <div>ขนาน</div><div>${S.ra} × ${S.rb} ÷ (${S.ra} + ${S.rb}) = <b>${f2(rp)} Ω</b> กระแสรวม <b>${f2(ip)} A</b> (ตัวที่ 1 ได้ ${f2(S.vin / S.ra)} A ตัวที่ 2 ได้ ${f2(S.vin / S.rb)} A)</div></div>
   <p class="defnote">ชิ้นส่วนชุดเดิมต่อคนละแบบ กระแสต่างกัน <b>${(ip / is).toFixed(1)} เท่า</b> และ R ขนาน ${f2(rp)} Ω ต่ำกว่าตัวที่เล็กที่สุด (${Math.min(S.ra, S.rb)} Ω)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { S.mode = b.dataset.m; S.cut = false; scene(api); drawDots(api); cardSP(api); LOG(api, [S.mode === 'ser' ? 'ต่ออนุกรม' : 'ต่อขนาน', `<b>${api.q('#x3-pa').textContent}</b>`]); } };
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x3ra' && id !== 'x3rb') return; S[id === 'x3ra' ? 'ra' : 'rb'] = +e.target.value; scene(api); cardSP(api); document.getElementById(id).focus(); };
}
function cardDiv(api) {
  paintRes(api);
  const v = S.vin * S.r2 / (S.r1 + S.r2);
  api.cardA('ตัวแบ่งแรงดัน', 'เลื่อน R1 และ R2', `<label class="x3-sl">R1 <input id="x3r1" type="range" min="1" max="100" step="1" value="${S.r1}"> <b>${S.r1} kΩ</b></label>
   <label class="x3-sl">R2 <input id="x3r2" type="range" min="1" max="100" step="1" value="${S.r2}"> <b>${S.r2} kΩ</b></label>
   <div class="x3-big">${f2(v)} <small>V ที่จุดกลาง</small></div>
   <p class="defnote">Vout = ${S.vin} × ${S.r2} ÷ (${S.r1} + ${S.r2}) = <b>${f2(v)} V</b><br>ถ้าคูณทั้งสองตัวด้วย 10 เป็น ${S.r1 * 10} kΩ กับ ${S.r2 * 10} kΩ ก็ยังได้ ${f2(v)} V เพราะผลขึ้นกับสัดส่วน ไม่ได้ขึ้นกับขนาด</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x3r1' && id !== 'x3r2') return; S[id === 'x3r1' ? 'r1' : 'r2'] = +e.target.value; meter(api, 'V⎓', f2(S.vin * S.r2 / (S.r1 + S.r2))); cardDiv(api); document.getElementById(id).focus(); };
}
function cardLoad(api) {
  const rl = LOADS[S.load][1], r2e = par(S.r2, rl), v = vout();
  api.cardA('ของที่แตะจุดกลาง', 'เลือกสิ่งที่ต่อจากจุดกลางลง GND', `<div class="defs">${Object.entries(LOADS).map(([k, l]) => `<button data-l="${k}" aria-pressed="${S.load === k}">${l[0]}</button>`).join('')}</div>
   <div class="x3-big">${f2(v)} <small>V ที่จุดกลาง</small></div>
   <p class="defnote">${S.load === 'none' ? `ไม่มีอะไรขนานกับ R2 จึงได้ ${S.vin} × ${S.r2} ÷ ${S.r1 + S.r2} = <b>${f2(v)} V</b>` : `R2 ${S.r2} kΩ ขนานกับ ${rl >= 1000 ? rl / 1000 + ' MΩ' : rl + ' kΩ'} เหลือ <b>${r2e < 9.99 ? f2(r2e) : r2e.toFixed(3)} kΩ</b><br>${S.vin} × ${r2e.toFixed(3)} ÷ (${S.r1} + ${r2e.toFixed(3)}) = <b>${f2(v)} V</b> ${S.load === 'fix' ? 'แรงดันตกเพราะโหลดของ fixture บอร์ดไม่ได้เสีย' : 'มิเตอร์ 10 MΩ แทบไม่ดึงกระแส ค่าจึงแทบไม่เปลี่ยน'}`}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; S.load = b.dataset.l; S.pogo = S.load === 'fix'; scene(api); meter(api, 'V⎓', f2(vout())); cardLoad(api); LOG(api, [LOADS[S.load][0], `<b>${f2(vout())} V</b>`]); };
}
function cardOS(api) {
  const f = S.cut ? 'open' : S.bridge ? 'short' : 'ok', i = 3.3 / .4, p = i * i * .4;
  const T = {ok: ['ปกติ', 'ok', 'ยังไม่ได้ใส่อาการเสีย ลองเลือกทางขาดหรือทางลัด'],
    open: ['OL', 'bad', 'มิเตอร์ขึ้น <b>OL</b> ระหว่างจุดที่ควรต่อกัน แปลว่า<b>ทางขาด</b> ให้ดูตะกั่ว ขาชิ้นส่วน และขั้วต่อ'],
    short: ['0.40 Ω', 'bad', `ค่าเกือบ 0 Ω ระหว่างจุดที่ไม่ควรต่อกัน แปลว่า<b>ทางลัด</b> ถ้าเผลอจ่ายไฟ กระแสจะเป็น 3.3 ÷ 0.4 = <b>${f2(i)} A</b> และจุดลัดร้อนราว <b>${p.toFixed(0)} W</b> ห้ามจ่ายไฟเต็มและควรแจ้งพี่`]}[f];
  api.cardA('ทางขาดกับทางลัด', 'เลือกอาการ แล้วดูค่าที่อ่านได้', `<div class="defs"><button data-o="open" aria-pressed="${S.cut}">ขาไม่ติดตะกั่ว (ทางขาด)</button><button data-o="short" aria-pressed="${S.bridge}">ตะกั่วเชื่อมขา 3V3 กับ GND (ทางลัด)</button><button data-o="ok">บอร์ดปกติ</button></div>
   <div class="x3-big">${T[0]} ${api.res(f === 'ok' ? 'ไม่มีของเสีย' : f === 'open' ? 'ทางขาด' : 'ทางลัด', T[1] === 'ok' ? 'ok' : 'bad')}</div><p class="defnote">${T[2]}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    S.cut = b.dataset.o === 'open'; S.bridge = b.dataset.o === 'short'; S.psu = false; scene(api); drawDots(api);
    if (S.cut) { setTip(api, 'r', 'ga'); setTip(api, 'b', 'gb'); meter(api, 'Ω', 'OL'); } else if (S.bridge) { setTip(api, 'r', 'v33'); setTip(api, 'b', 'gndc'); meter(api, 'Ω', '0.40'); } else { setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, 'Ω', 'OL'); }
    cardOS(api); LOG(api, [S.cut ? 'วัดคร่อมจุดที่ขาด' : S.bridge ? 'วัดขา 3V3 กับ GND' : 'บอร์ดปกติ', `<b>${api.q('#x3-mv').textContent}</b>`]);
  };
}
const CARDS = [cardSP, cardDiv, cardLoad, cardOS];

/* ---------- lab: find the fault with the Ω range ---------- */
const good = p => measure('none', p);
function labCard(api) {
  api.cardA('วัด Ω บนบอร์ดที่ปิดไฟแล้ว', 'เลือกคู่จุด แล้วกดวัด', `<div class="x3-lab">คู่จุดที่จะวัด</div><div class="defs">${PAIRS.map((p, i) => `<button data-p="${i}" aria-pressed="${S.pair === i}">${p[2]}</button>`).join('')}</div>
   <div class="x3-lab">บอร์ดนี้เป็นอะไร</div><div class="defs">${Object.entries(FAULTS).map(([k, f]) => `<button data-g="${k}" aria-pressed="${S.guess === k}">${f[0]}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button data-new="1">หยิบบอร์ดใหม่</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-p],[data-g],[data-new]'); if (!b) return;
    if (b.dataset.p) { S.pair = +b.dataset.p; setTip(api, 'r', PAIRS[S.pair][3]); setTip(api, 'b', PAIRS[S.pair][4]); }
    if (b.dataset.g) S.guess = b.dataset.g;
    if (b.dataset.new) newBoard(api);
    labCard(api); api.side(labSide(api));
  };
}
function newBoard(api) {
  const ks = Object.keys(FAULTS); let f; do f = ks[Math.floor(Math.random() * ks.length)]; while (f === S.fault && Math.random() < .7);
  S.fault = f; S.guess = null; S.seen = {};
  S.bridge = false; S.cut = false; scene(api); meter(api, 'Ω', 'OL');
  logReset(api, 'บอร์ดใหม่ ยังไม่ได้วัด');
}
function labSide(api) {
  const g = S.guess ? (S.guess === S.fault ? ['ok', 'ตอบถูก', `บอร์ดนี้คือ "${FAULTS[S.fault][0]}"`] : ['bad', 'ยังไม่ใช่', 'ลองวัดคู่จุดที่เหลือแล้วเทียบกับค่าของบอร์ดดีอีกครั้ง']) : null;
  return `<div class="blk stepc"><h3><i>Ω</i>ไล่หาทางขาดทางลัด</h3><p>บอร์ดนี้ปิดไฟแล้ว และอาจมีของเสียหนึ่งจุดหรือไม่มีเลย ให้วัด Ω ทีละคู่ แล้ว<b>เทียบกับค่าของบอร์ดดี</b> ซึ่งคำนวณจากวงจรเดียวกัน</p></div>
   <div class="blk"><div class="mes" style="padding:0"><table><thead><tr><th>คู่จุด</th><th>บอร์ดดี</th><th>อ่านได้</th></tr></thead><tbody>${PAIRS.map((p, i) => `<tr class="${i === S.pair ? 'x3-cur' : ''}"><td style="width:auto">${p[2]}</td><td>${fmtR(good(i))}</td><td>${i in S.seen ? `<b>${fmtR(S.seen[i])}</b>` : '–'}</td></tr>`).join('')}</tbody></table></div>
   <p class="sample" style="margin-top:8px">วงจรตัวอย่าง: R1 30 kΩ, R2 10 kΩ, ตัวต้านทานด้านซ้ายต่ออนุกรมรวม 24 Ω และชิปที่ราง 3V3 ใช้ค่าสมมติ 1 kΩ</p></div>
   ${g ? `<div class="blk"><div class="x3-res ${g[0]}"><b>${g[1]}</b><p>${E(g[2])}</p></div></div>` : ''}
   <div class="blk miss"><h4>อ่านค่า Ω ให้ถูก</h4><ul><li><code>OL</code> ระหว่างจุดที่ควรต่อกันแปลว่า<b>ทางขาด</b></li><li>ค่าเกือบ 0 Ω ระหว่างจุดที่ไม่ควรต่อกันแปลว่า<b>ทางลัด</b> ห้ามจ่ายไฟเต็ม</li><li>ค่าต่ำแต่ไม่ 0 ระหว่างรางกับ GND อาจปกติ ให้เทียบกับบอร์ดดีรุ่นเดียวกัน</li></ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-3',
  title: 'อนุกรม ขนาน ตัวแบ่งแรงดัน และวงจรเปิด/ลัด',
  sub: 'วงจรบนบอร์ดคือชิ้นส่วนที่ต่ออนุกรมและขนานกัน และอาการเสียที่เจอบ่อยที่สุดคือ**ทางขาดกับทางลัด**',
  cap: 'ภาพตัวอย่าง ค่าตัวต้านทานมาจากตัวอย่างในหน้าสรุป ส่วนชิปที่ราง 3V3 ใช้ค่าสมมติ',
  alt: 'แหล่งจ่ายต่อเข้าบอร์ดที่มีตัวต้านทานสองตัว ตัวแบ่งแรงดัน เข็มของ fixture ชิปหนึ่งตัว และมัลติมิเตอร์',
  view: [1040, 600],
  css: `
#scene .x3-pcb{fill:#2f8a57!important;stroke:#165c35!important}
#scene .x3-r12{fill:var(--r)}#scene .x3-rg{fill:#1d2433}
#scene .x3-wr{fill:none;stroke:var(--r);stroke-width:3.2;stroke-linejoin:round}
#scene .x3-wb{fill:none;stroke:var(--ink);stroke-width:3.2;stroke-linejoin:round}
#scene .x3-w{fill:none;stroke:#e8e2c8;stroke-width:2.6;stroke-linejoin:round}
#scene .x3-res{fill:#d8c49a!important;stroke:#7a5a2a!important}
#scene .x3-band{stroke:none}
#scene .x3-lcd{fill:var(--gsoft);stroke:var(--fs);stroke-width:1}
#scene .x3-lt{font:700 11px var(--mono);fill:var(--ink)}
#scene .x3-mt{font:700 17px var(--mono);fill:var(--ink)}
#scene .x3-mm{font:700 12px var(--mono);fill:var(--blue)}
#scene .x3-rl{font:600 12px var(--mono);fill:#fff;paint-order:stroke;stroke:#12301f;stroke-width:3.5px;stroke-linejoin:round}
#scene .x3-pad{fill:#d9b54a;stroke:#6b5200}
#scene .x3-gry.ft{fill:#eceef0!important}#scene .x3-gry.fl{fill:#d3d7db!important}#scene .x3-gry.fr{fill:#b7bdc3!important}#scene .x3-gry{stroke:#5c636a!important}
#scene .x3-dmm.ft{fill:#f2c230!important}#scene .x3-dmm.fl{fill:#dba91c!important}#scene .x3-dmm.fr{fill:#b98a10!important}#scene .x3-dmm{stroke:#7a5a08!important}
#scene #x3-bridge{fill:#c9ced6;stroke:#555;opacity:0;transition:opacity .3s}
#scene .x3-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x3-prb line{stroke-width:5;stroke-linecap:round}
#scene .x3-prb.red line{stroke:var(--r)}#scene .x3-prb.blk line{stroke:var(--ink)}
#scene .x3-prb circle{fill:#c9ced6;stroke:var(--fs)}
#scene .x3-lead{fill:none;stroke-width:3}
#scene #x3-lr{stroke:var(--r)}#scene #x3-lb{stroke:var(--ink)}
#scene .x3-fix{fill:var(--bsoft);stroke:var(--fs);stroke-width:1.4}
#scene .x3-pin{stroke:#9aa3ad;stroke-width:4}
#scene #x3-pogo{transition:transform .5s}
#scene #x3-cutm{font:700 13px var(--sans);fill:var(--r);opacity:0}
#scene .x3-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x3-hl.on{opacity:1}
#scene #x3-ser,#scene #x3-par{transition:opacity .3s}
.x3-lab{padding:12px 16px 0;font-size:13px;color:var(--ink2)}
.x3-lab+.defs{padding-top:6px}
.x3-big{font:600 28px/1.2 var(--mono);padding:4px 16px 8px;color:var(--blue);display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.x3-big small{font:500 14px var(--sans);color:var(--ink2)}
.x3-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x3-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x3-sl b{font:600 14px var(--mono);min-width:64px}
.x3-kv{padding:4px 16px 8px}
tr.x3-cur td{background:var(--ysoft)}
.x3-res{padding:10px 12px;border-left:4px solid}.x3-res.ok{border-color:var(--g);background:var(--gsoft)}.x3-res.bad{border-color:var(--r);background:var(--rsoft)}
.x3-res p{color:var(--ink);margin-top:4px}
`,
  steps: [
    {t: 'อนุกรมกับขนาน',
      photos: [{f: 'breadboard_opamp.jpg', t: 'ตัวต้านทานแถบสีหลายตัวเสียบบนบอร์ดทดลอง ขาที่เสียบแถวเดียวกันต่อถึงกัน จึงจัดให้ต่ออนุกรมหรือขนานได้'}],
      p: 'ต่อ**อนุกรม**คือเรียงเป็นทางเดียว กระแสเท่ากันทุกตัว และความต้านทานรวมเท่ากับ R1 + R2 ส่วนต่อ**ขนาน**คือคร่อมสองจุดเดียวกัน ทุกทางได้แรงดันเท่ากัน กระแสแบ่งกันไหล และความต้านทานรวม**ต่ำกว่าตัวที่เล็กที่สุดเสมอ**',
      say: ['เวลาเอาตัวต้านทานหลายตัวมาต่อกัน มีวิธีต่ออยู่สองแบบ คืออนุกรมกับขนาน',
        'อนุกรมคือต่อเรียงกันเป็นทางเดียว ดูจุดสีเหลืองตอนนี้ มันต้องวิ่งผ่านตัวต้านทานตัวแรกก่อน แล้วจึงผ่านตัวที่สอง',
        'ในแบบอนุกรม กระแสเท่ากันทุกตัว และความต้านทานรวมได้จากการบวกกัน 12 บวก 12 ได้ 24 โอห์ม',
        'ไฟ 12 โวลต์หารด้วย 24 โอห์ม จึงได้กระแส 0.5 แอมแปร์ ตรงกับจอของแหล่งจ่ายด้านซ้าย',
        'ทีนี้เปลี่ยนเป็นแบบขนาน คือต่อคร่อมสองจุดเดียวกัน กระแสแยกเดินได้สองทาง และแต่ละทางได้แรงดันเต็ม 12 โวลต์',
        'ตัวต้านทาน 12 โอห์มสองตัวต่อขนานกัน เหลือความต้านทานรวมแค่ 6 โอห์ม กระแสรวมจึงเป็น 2 แอมแปร์',
        'สังเกตว่าเป็นตัวต้านทานชุดเดิม แค่ต่อคนละแบบ กระแสก็ต่างกันถึง 4 เท่า',
        'จำไว้ว่าความต้านทานที่ต่อขนานจะต่ำกว่าตัวที่เล็กที่สุดเสมอ และถ้าเปลี่ยนวิธีต่อ ต้องคิดกระแสใหม่ก่อนจ่ายไฟ'],
      kv: [['อนุกรม 12 Ω กับ 12 Ω', 'รวมเป็น 24 Ω ที่ 12 V ได้ 0.5 A'], ['ขนาน 12 Ω กับ 12 Ω', 'เหลือ 6 Ω ที่ 12 V ได้ 2 A'], ['สูตรขนาน', '1/R รวม = 1/R1 + 1/R2 ถ้าสองตัวมีค่าเท่ากันจะเหลือครึ่งเดียว'], ['ชิ้นส่วนระหว่าง 3V3 กับ GND', 'ตัวที่ต่อตรง ๆ ระหว่างสองรางนี้ขนานกันทั้งหมด']],
      mis: ['เปลี่ยนวิธีต่อโหลดจากอนุกรมเป็นขนาน แล้ว**ไม่ได้คิดกระแสใหม่** ทั้งที่กระแสต่างกันได้ถึง 4 เท่า'],
      q: {q: 'ตัวต้านทาน 12 Ω สองตัวต่อขนานกัน ความต้านทานรวมเป็นเท่าไร', o: ['24 Ω', '12 Ω', '6 Ω'], a: 2, w: 'สองตัวที่มีค่าเท่ากันต่อขนานกันจะเหลือครึ่งเดียว คือ 6 Ω ซึ่งต่ำกว่าตัวที่เล็กที่สุด'}},
    {t: 'ตัวแบ่งแรงดัน',
      photos: [{f: 'resistor_axial_560r.jpg', t: 'ค่าของ R1 และ R2 อ่านได้จากแถบสีบนตัว ตัวนี้อ่านจากซ้ายได้เขียว ฟ้า น้ำตาล คือ 560 โอห์ม'}],
      p: 'ตัวต้านทาน R1 กับ R2 ต่ออนุกรมกัน แล้วเอาแรงดันจากจุดกลางไปใช้ โดย **Vout = Vin × R2 ÷ (R1 + R2)** ค่าที่ได้ขึ้นกับสัดส่วนของตัวต้านทาน ไม่ได้ขึ้นกับขนาด',
      say: ['ตัวแบ่งแรงดันคือตัวต้านทานสองตัวที่ต่ออนุกรมกัน แล้วเอาแรงดันจากจุดกลางไปใช้',
        'บนบอร์ดเราเจอวงจรนี้บ่อย เช่น ใช้ลดแรงดันให้ชิปที่เฝ้าแรงดันอ่านได้ หรือใช้ตั้งแรงดันขาออกของตัวแปลงไฟ',
        'ดูวงจรตรงกลางบอร์ด R1 มีค่า 30 กิโลโอห์มอยู่ด้านบน และ R2 มีค่า 10 กิโลโอห์มอยู่ด้านล่างต่อลง GND',
        'แรงดันที่จุดกลางหาได้จาก แรงดันเข้า คูณ R2 แล้วหารด้วย R1 บวก R2',
        'แทนค่าได้ 12 คูณ 10 หาร 40 เท่ากับ 3 โวลต์ และมิเตอร์ที่แตะจุดกลางกับ GND ก็อ่านได้ 3.00 โวลต์',
        'ผลนี้ขึ้นกับสัดส่วนของ R1 กับ R2 ไม่ได้ขึ้นกับขนาด ถ้าใช้ 300 กิโลโอห์มกับ 100 กิโลโอห์มก็ยังได้ 3 โวลต์',
        'ตัวแบ่งแรงดันมีไว้ส่งแรงดันให้วงจรอ่านเท่านั้น ไม่ได้มีไว้จ่ายไฟให้โหลด',
        'จำไว้ว่าแรงดันที่จุดกลางขึ้นกับสัดส่วนของ R2 เทียบกับผลรวมของ R1 และ R2'],
      kv: [['12 V, R1 30 kΩ, R2 10 kΩ', '12 × 10 ÷ 40 = 3 V'], ['ใช้ทำอะไร', 'ลดแรงดันให้ชิปเฝ้าแรงดันอ่าน และตั้งแรงดันขาออกของตัวแปลงไฟ'], ['ไม่ได้มีไว้ทำอะไร', '**ไม่ใช้จ่ายไฟให้โหลด**']],
      mis: [],
      q: {q: 'ราง 12 V, R1 30 kΩ, R2 10 kΩ แรงดันที่จุดกลางเป็นเท่าไร', o: ['3 V', '4 V', '9 V'], a: 0, w: 'Vout = 12 × 10 ÷ (30 + 10) = 3 V'}},
    {t: 'fixture ทำให้แรงดันตก',
      photos: [{f: 'pogo_pins.jpg', t: 'เข็มสปริงสีทองแบบนี้ (pogo pin) คือเข็มที่ fixture กดลงมาแตะจุดวัดบนบอร์ด'}],
      p: 'อะไรก็ตามที่ต่อระหว่างจุดกลางกับ GND จะ**ขนานกับ R2** แรงดันที่จุดกลางจึงตก ขาวัดของ fixture ที่ลง GND ผ่าน 10 kΩ ทำให้ 3.0 V เหลือราว 1.71 V ทั้งที่บอร์ดไม่ได้เสีย',
      say: ['ต่อจากตัวแบ่งแรงดัน มีเรื่องที่เจอจริงที่หน้างานบ่อย คือวัดบนโต๊ะได้ค่าหนึ่ง แต่พอใส่ fixture แล้วได้อีกค่าหนึ่ง',
        'fixture คือแท่นทดสอบที่มีเข็มลงมาแตะจุดวัดบนบอร์ด',
        'ตอนนี้มิเตอร์แตะจุดกลางอยู่และอ่านได้ 3.00 โวลต์ เพราะมิเตอร์ในโหมดวัดแรงดันมีความต้านทานสูงราว 10 เมกะโอห์ม จึงแทบไม่ดึงกระแส',
        'ดูเข็มของ fixture ที่กำลังกดลงมาแตะจุดกลาง ขาวัดนี้ต่อลง GND ผ่านตัวต้านทาน 10 กิโลโอห์ม',
        'ตัวต้านทานนี้ไปขนานกับ R2 ทำให้ด้านล่างเหลือ 5 กิโลโอห์ม',
        'แรงดันจึงกลายเป็น 12 คูณ 5 หาร 35 ได้ราว 1.71 โวลต์ ตรงกับที่โปรแกรมทดสอบอ่านได้',
        'แปลว่าบอร์ดไม่ได้เสีย ค่าที่ตกลงมาเกิดจากโหลดของ fixture เอง',
        'จำไว้ว่าอะไรที่ต่อระหว่างจุดกลางกับ GND จะขนานกับ R2 และทำให้แรงดันตก ให้นึกถึงโหลดของ fixture ก่อนสรุปว่าบอร์ดเสีย'],
      kv: [['วัดบนโต๊ะ', 'ได้ 3.0 V'], ['ใส่ fixture', 'R2 ขนานกับ 10 kΩ เหลือ 5 kΩ และ 12 × 5 ÷ 35 ≈ **1.71 V**'], ['มิเตอร์โหมด V', 'มีความต้านทานราว **10 MΩ** จึงแทบไม่ดึงกระแส'], ['ถ้า R ในวงจรเป็นหลัก MΩ', 'มิเตอร์เองก็ทำให้ค่าเพี้ยนได้']],
      mis: ['ใส่ fixture แล้วแรงดันตก จึงสรุปทันทีว่าบอร์ดเสีย ทั้งที่ควรนึกถึง**โหลดของ fixture** ก่อน'],
      q: {q: 'วัดบนโต๊ะได้ 3.0 V แต่ใน fixture อ่านได้ 1.71 V ควรนึกถึงอะไรก่อน', o: ['บอร์ดเสีย', 'โหลดของ fixture ที่ขนานกับ R2', 'มิเตอร์เสีย'], a: 1, w: 'ขาวัดของ fixture ลง GND ผ่าน 10 kΩ จึงขนานกับ R2 และทำให้แรงดันจุดกลางตกเหลือราว 1.71 V'}},
    {t: 'ทางขาดกับทางลัด',
      photos: [{f: 'multimeter_probes.jpg', t: 'ไล่หาทางขาดทางลัดด้วยการแตะโพรบแดงและดำคร่อมสองจุดแบบในภาพ และต้องปิดไฟก่อนวัดโอห์ม'}],
      p: '**ทางขาด** (open) คือทางที่ควรต่อกันแต่ขาด กระแสจึงเป็น 0 และโหมด Ω ขึ้น `OL` ส่วน**ทางลัด** (short) คือสองจุดที่ไม่ควรต่อกันแต่ต่อถึงกันด้วยความต้านทานเกือบ 0 พอจ่ายไฟ กระแสจะพุ่งจนร้อนและไหม้ได้',
      say: ['อาการเสียที่เจอบ่อยที่สุดบนบอร์ดมีสองแบบ คือทางขาดกับทางลัด',
        'ทางขาด หรือ open คือทางที่ควรต่อกันแต่ขาดออกจากกัน เช่น ขาไม่ติดตะกั่ว หรือลายทองแดงขาด',
        'ดูวงจรด้านซ้าย พอสายหลุดไปหนึ่งจุด จุดสีเหลืองก็หยุดทั้งวง และจอแหล่งจ่ายขึ้น 0 แอมแปร์ เพราะวงอนุกรมขาดจุดเดียวก็หยุดทั้งวง',
        'พอปิดไฟแล้ววัดโอห์มคร่อมจุดที่ขาด มิเตอร์ขึ้น OL ซึ่งแปลว่าเกินช่วงที่วัดได้ ไม่ใช่ศูนย์',
        'ทางลัด หรือ short คือสองจุดที่ไม่ควรต่อกันแต่กลับต่อถึงกัน เช่น ตะกั่วเชื่อมขาชิปติดกัน',
        'ดูขาชิปด้านขวา ตะกั่วเชื่อมขา 3.3 โวลต์กับขา GND ไว้ มิเตอร์จึงอ่านได้แค่ 0.4 โอห์ม',
        'ถ้าเผลอจ่ายไฟ กระแสจะเป็น 3.3 หาร 0.4 ได้ 8.25 แอมแปร์ และจุดลัดจะร้อนราว 27 วัตต์จนไหม้ได้',
        'จำไว้ว่า OL คือทางขาด และค่าเกือบศูนย์ระหว่างจุดที่ไม่ควรต่อกันคือทางลัด ถ้าสงสัยว่าลัด ห้ามจ่ายไฟลองดู'],
      kv: [['ทางขาดเกิดจาก', 'ขาไม่ติดตะกั่ว ชิ้นส่วนหาย ลายทองแดงขาด หรือขั้วต่อไม่แน่น'], ['ทางลัดเกิดจาก', 'ตะกั่วเชื่อมขา (bridge) เศษโลหะ หรือชิ้นส่วนที่พังจนลัด'], ['3V3 ลัด 0.4 Ω ถ้าจ่ายไฟ', '3.3 ÷ 0.4 = **8.25 A** และร้อนราว **27 W** (สมมติว่าแหล่งจ่ายจ่ายได้ไม่จำกัด)'], ['ค่าต่ำแต่ไม่ 0 ระหว่างรางกับ GND', 'อาจปกติ เพราะชิปกับตัวเก็บประจุทำให้ค่าต่ำ ให้เทียบกับบอร์ดดีรุ่นเดียวกัน']],
      mis: ['เขียนรายงานรวม `OL` กับ 0.4 Ω ว่า "ขาดสองจุด" ทั้งที่จุดหนึ่งขาดและอีกจุดลัด จึงต้อง**แยกเป็นสองข้อ**', 'สงสัยว่าลัดแล้ว**ลองจ่ายไฟดู** ที่ถูกคือหาจุดลัดตอนปิดไฟให้เจอก่อน และตั้ง current limit ทุกครั้ง'],
      q: {q: 'วัด Ω ระหว่างสองจุดที่ควรต่อถึงกัน แล้วมิเตอร์ขึ้น OL แปลว่าอะไร', o: ['ลัดวงจร', 'ทางขาด', 'ค่าเป็นศูนย์'], a: 1, w: 'OL คือเกินช่วงที่วัดได้ ถ้าเกิดระหว่างจุดที่ควรต่อกันจึงแปลว่าทางขาด ไม่ใช่ศูนย์'}}
  ],
  draw(api) {
    I = api.iso(23, 455, 178);
    const {box, fx, top, poly, text, P} = I;
    const at = (p, dy = 0) => { const [a, b] = P(...p); return `x="${a.toFixed(1)}" y="${(b + dy).toFixed(1)}"`; };
    const cat = p => { const [a, b] = P(...p); return `cx="${a.toFixed(1)}" cy="${b.toFixed(1)}"`; };
    let s = I.grid(-11, 19, -2, 16);
    // bench supply
    s += box(-10, 0, 0, 3.6, 3.6, 2.8, 'x3-gry') + fx(-6.4, .3, 3.3, 1.4, 2.5, 'x3-lcd');
    const onLcd = (p, id, t) => { const [a, b] = P(...p); return `<text id="${id}" class="x3-lt" transform="matrix(.866 -.5 0 1 ${a.toFixed(1)} ${b.toFixed(1)})" text-anchor="middle">${t}</text>`; };
    s += onLcd([-6.4, 1.8, 2.02], 'x3-pv', '12.00 V') + onLcd([-6.4, 1.8, 1.5], 'x3-pa', '0.00 A');
    s += `<circle ${cat([-6.4, 1, .6])} r="6" fill="var(--r)" stroke="var(--fs)"/><circle ${cat([-6.4, 2.6, .6])} r="6" fill="var(--ink)" stroke="var(--fs)"/>`;
    s += text(-8.2, 0, 2.8, 'แหล่งจ่ายไฟตั้งโต๊ะ', 'nm', -12);
    s += `<polygon class="x3-hl" id="x3-hpsu" points="${I.pts([[-6.4, .1, 1.2], [-6.4, 3.5, 1.2], [-6.4, 3.5, 2.7], [-6.4, .1, 2.7]])}"/>`;
    s += `<polyline class="x3-wr" points="${I.pts(PLUS)}"/><polyline class="x3-wb" points="${I.pts(MINUS)}"/>`;
    // board with + rail and GND rail
    s += box(-3, -.5, 0, 20.5, 10, .3, 'x3-pcb');
    s += top(.31, -3, 10.4, .85, 1.15, 'x3-r12') + top(.31, -3, 15.6, 8.35, 8.65, 'x3-rg');
    s += text(-1.4, .2, .31, 'ราง 12 V', 'x3-rl', 2) + text(-.6, 9.4, .31, 'GND', 'x3-rl', 2);
    // section A: two 12 Ω resistors, series or parallel wiring
    IB = api.iso(23, 455, 178 - .3 * 23 * .72); // z=0 on the board top, for through-hole parts
    s += `<g id="x3-ser"><polyline class="x3-w" points="${I.pts([[0, 1, .36], [0, 3, .4]])}"/><polyline class="x3-w" points="${I.pts([[0, 5.4, .4], [0, 6.6, .4], [3, 6.6, .4], [3, 5.4, .4]])}"/><polyline class="x3-w" points="${I.pts([[3, 3, .4], [3, 2.2, .4], [3.5, 2.2, .4]])}"/><polyline id="x3-gap" class="x3-w" points="${I.pts([[3.5, 2.2, .4], [4.5, 2.2, .4]])}"/><polyline class="x3-w" points="${I.pts([[4.5, 2.2, .4], [5, 2.2, .4], [5, 8.5, .36]])}"/></g>`;
    s += `<g id="x3-par">${RAX.map(x => `<polyline class="x3-w" points="${I.pts([[x, 1, .36], [x, 3, .4]])}"/><polyline class="x3-w" points="${I.pts([[x, 5.4, .4], [x, 8.5, .36]])}"/>`).join('')}</g>`;
    s += RPOS.map(r => resAx(r, ohmsOf(r[0]))).join('');
    s += text(-1.2, 4.2, .3, '12 Ω', 'x3-rl', 4).replace('<text', '<text id="x3-rat"') + text(1.8, 4.2, .3, '12 Ω', 'x3-rl', 4).replace('<text', '<text id="x3-rbt"');
    s += `<text id="x3-cutm" ${at([4, 2.2, .4], -12)} text-anchor="middle">ขาด</text>`;
    s += `<polygon class="x3-hl" id="x3-ha" points="${I.pts([[-1, 2.4, .32], [5.6, 2.4, .32], [5.6, 7, .32], [-1, 7, .32]])}"/>`;
    // section B: divider R1 30k / R2 10k with a test pad at the mid point
    s += `<polyline class="x3-w" points="${I.pts([[9, 1, .36], [9, 2, .4]])}"/><polyline class="x3-w" points="${I.pts([[9, 4, .4], [9, 5.6, .4]])}"/><polyline class="x3-w" points="${I.pts([[9, 7.6, .4], [9, 8.5, .36]])}"/>`;
    s += poly([[8.7, 4.55, .42], [9.3, 4.55, .42], [9.3, 5.05, .42], [8.7, 5.05, .42]], 'x3-pad');
    s += text(10.9, 3, .3, 'R1 30 kΩ', 'x3-rl', 4).replace('<text', '<text id="x3-r1t"') + text(10.9, 6.6, .3, 'R2 10 kΩ', 'x3-rl', 4).replace('<text', '<text id="x3-r2t"') + text(10.4, 4.9, .3, 'จุดกลาง', 'x3-rl', 4);
    s += `<polygon class="x3-hl" id="x3-hr1" points="${I.pts([[8.4, 1.8, 1.02], [9.6, 1.8, 1.02], [9.6, 4.2, 1.02], [8.4, 4.2, 1.02]])}"/><polygon class="x3-hl" id="x3-hr2" points="${I.pts([[8.4, 5.4, 1.02], [9.6, 5.4, 1.02], [9.6, 7.8, 1.02], [8.4, 7.8, 1.02]])}"/>`;
    PD = mkPath([[9, 1, .36], [9, 2, .4], [9, 2, 1.1], [9, 4, 1.1], [9, 4, .4], [9, 5.6, .4], [9, 5.6, 1.1], [9, 7.6, 1.1], [9, 7.6, .4], [9, 8.5, .36]].map(p => P(...p)));
    s += `<polygon class="x3-hl" id="x3-hb" points="${I.pts([[8.2, 1.6, .32], [9.8, 1.6, .32], [9.8, 8, .32], [8.2, 8, .32]])}"/>`;
    // section C: a chip with 3V3 and GND pins next to each other
    s += I.ic(13.6, 2.6, 2.4, 2.2, '', {z: .3, H: .45, pins: 4, pl: .2});
    s += poly([[14, 4.8, .32], [14.4, 4.8, .32], [14.4, 5.6, .32], [14, 5.6, .32]], 'x3-pad') + poly([[14.7, 4.8, .32], [15.1, 4.8, .32], [15.1, 5.6, .32], [14.7, 5.6, .32]], 'x3-pad');
    s += `<polyline class="x3-wr" style="stroke-width:2.4" points="${I.pts([[14.2, 5.6, .32], [14.2, 6.3, .32], [12.6, 6.3, .32]])}"/><polyline class="x3-wb" style="stroke-width:2.4" points="${I.pts([[14.9, 5.6, .32], [14.9, 8.5, .32]])}"/>`;
    s += `<polygon id="x3-bridge" points="${I.pts([[14.3, 5.0, .4], [14.8, 5.0, .4], [14.8, 5.45, .4], [14.3, 5.45, .4]])}"/>`;
    s += text(12.2, 6.8, .3, '3V3', 'x3-rl', 4) + text(14.8, 2.6, .75, 'ชิป', 'x3-rl', 4);
    s += `<polygon class="x3-hl" id="x3-hc" points="${I.pts([[13.4, 4.4, .33], [15.6, 4.4, .33], [15.6, 6, .33], [13.4, 6, .33]])}"/>`;
    // meter
    s += box(8.6, 11, 0, 3.6, 4.4, .7, 'x3-dmm') + top(.71, 9, 11.8, 11.3, 12.6, 'x3-lcd');
    s += `<text id="x3-mv" class="x3-mt" ${at([10.4, 11.95, .71], 6)} text-anchor="middle">0.00</text><text id="x3-mm" class="x3-mm" ${at([10.4, 13.3, .71], 4)} text-anchor="middle">V⎓</text>`;
    s += `<circle ${cat([9.6, 14.6, .71])} r="5" fill="var(--ink)" stroke="var(--fs)"/><circle ${cat([10.8, 14.6, .71])} r="5" fill="var(--r)" stroke="var(--fs)"/>`;
    s += text(12.6, 15.4, 0, 'มัลติมิเตอร์', 'nm', 20);
    // fixture pogo pin over the mid point
    const [px, py] = P(9, 4.8, .42);
    s += `<g id="x3-pogo" transform="translate(0,-70)"><rect class="x3-fix" x="${(px - 64).toFixed(1)}" y="${(py - 150).toFixed(1)}" width="128" height="18" rx="3"/><line class="x3-pin" x1="${px.toFixed(1)}" y1="${(py - 132).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(py - 4).toFixed(1)}"/><circle cx="${px.toFixed(1)}" cy="${(py - 3).toFixed(1)}" r="3.5" fill="#c9ced6" stroke="var(--fs)"/><text class="sb" x="${px.toFixed(1)}" y="${(py - 156).toFixed(1)}" text-anchor="middle">fixture: เข็มต่อ 10 kΩ ลง GND</text><g id="x3-dq" style="opacity:0">${'<circle class="x3-dot" r="3.4"/>'.repeat(4)}</g></g>`;
    PQ = [px, py];
    // probes and current dots
    s += `<path id="x3-lb" class="x3-lead"/><path id="x3-lr" class="x3-lead"/>`;
    s += `<g id="x3-tb" class="x3-prb blk"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g><g id="x3-tr" class="x3-prb red"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g>`;
    PS = mkPath(SER.map(p => P(...p))); PP = RAX.map(x => mkPath(PARB(x).map(p => P(...p))));
    const dots = id => `<g id="${id}">${'<circle class="x3-dot" r="4"/>'.repeat(ND)}</g>`;
    s += dots('x3-ds') + dots('x3-dp0') + dots('x3-dp1') + `<g id="x3-dd">${'<circle class="x3-dot" r="3.4"/>'.repeat(6)}</g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hl(api);
    Object.assign(S, {mode: 'ser', ra: 12, rb: 12, cut: false, psu: k < 3, vin: 12, r1: 30, r2: 10, load: 'none', pogo: false, bridge: false});
    if (k === 0) { setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, 'V⎓', '0.00'); }
    if (k === 1 || k === 2) { setTip(api, 'r', 'mid'); setTip(api, 'b', 'gnd'); meter(api, 'V⎓', '3.00'); }
    if (k === 3) { setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, 'Ω', 'OL'); }
    HOT = 0; api.q('#x3-r1t').textContent = 'R1 30 kΩ'; api.q('#x3-r2t').textContent = 'R2 10 kΩ';
    scene(api); drawDots(api);
    logReset(api, 'กด PLAY แล้วดูค่าที่ขึ้นพร้อมภาพ');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    api.pan(I.P(...[P_A, P_B, P_B, P_A][k])[0]);
    await drive(api, tick);
    api.chip(null); hl(api);
  },
  cue(api, k, i) {
    const f = k === 'lab' ? LABSEG[i] : SEG[k]?.[i];
    if (!f) return;
    if (k === 'lab') bg(f(api)); else CQ.push(() => f(api));
  },
  lab: {
    name: 'ไล่หาทางขาดทางลัด', run: 'วัด',
    photos: [{f: 'dmm.jpg', t: 'วัดโอห์มให้หมุนปุ่มไปที่ Ω และเสียบสายแดงช่อง VΩHz สายดำช่อง COM'}],
    say: ['แบบฝึกนี้เป็นบอร์ดที่ปิดไฟแล้ว และอาจมีของเสียซ่อนอยู่หนึ่งจุด หรืออาจไม่มีเลย',
      'เลือกคู่จุดที่จะวัด แล้วกดวัด มิเตอร์จะแสดงค่าโอห์มที่คำนวณจากวงจรบนบอร์ดจริง',
      'เทียบค่าที่อ่านได้กับคอลัมน์ค่าของบอร์ดดีทางด้านขวา',
      'ถ้าได้ OL ระหว่างจุดที่ควรต่อกัน ให้นึกถึงทางขาด และถ้าได้ค่าเกือบศูนย์ระหว่างจุดที่ไม่ควรต่อกัน ให้นึกถึงทางลัด',
      'เมื่อมั่นใจแล้ว ให้กดเลือกว่าบอร์ดนี้เป็นอะไร แล้วลองหยิบบอร์ดใหม่'],
    enter(api) {
      api.chip(null); hl(api);
      Object.assign(S, {mode: 'ser', cut: false, psu: false, pogo: false, bridge: false, pair: 0});
      setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); scene(api); drawDots(api);
      newBoard(api); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      const p = PAIRS[S.pair], r = measure(S.fault, S.pair);
      meter(api, 'Ω', '----');
      const [x, y] = I.P(...TIP[p[3]]); api.pan(x);
      await Promise.all([moveTip(api, 'r', p[3]), moveTip(api, 'b', p[4])]);
      meter(api, 'Ω', r == null ? 'OL' : fmtR(r).replace(' ', ' '));
      S.seen[S.pair] = r;
      const g = good(S.pair), same = (r == null) === (g == null) && (r == null || Math.abs(r - g) / g < .02);
      api.chip(Math.min(x, 760), y - 60, `${p[2]} อ่านได้ ${fmtR(r)} ${same ? 'เท่ากับบอร์ดดี' : 'ไม่เท่ากับบอร์ดดี'}`, same ? '' : 'bad');
      LOG(api, [p[2], `<b>${fmtR(r)}</b> ${api.res(same ? 'ตรงกับบอร์ดดี' : 'ต่างจากบอร์ดดี', same ? 'ok' : 'bad')}`]);
      api.side(labSide(api));
    }
  }
});
}
