/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 1 แรงดัน กระแส ความต้านทาน และกำลังไฟฟ้า
   Facts: TestBench/handbook/summary/p01_basics.py
   Real computation: V(แดง) − V(ดำ), KCL รวมกระแสที่จุดแยก, I = V ÷ R, P = V × I, P = I × I × R,
   คำนำหน้าหน่วย (m k M), รหัส BOM/SMD (4k7 4R7 331) และช่วง ±1% */
{
const E = TDX.api.esc;
let I;
const f2 = v => v.toFixed(2);
const D = ms => ms * 2.6; // play pacing, so the scene keeps moving while the teacher talks
const RV = {v12: 12, v33: 3.3, gnd: 0};
const RN = {v12: 'ราง 12 V', v33: 'ราง 3V3', gnd: 'GND', none: 'ไม่ได้แตะ'};
const FX = [6.6, 9, 11.4], RX = 14.4;
// probe touch points (3D) and rest spots
const TIP = {v12: [2.2, 1.2, .36], v33: [3.4, 3, .36], gnd: [4.6, 7.6, .36], none: [8.6, 9.6, 0], r1: [RX, 2.7, .42], r2: [RX, 6.3, .42],
  restR: [7.4, 11.2, 0], restB: [7.8, 12.6, 0]};
const S = {red: 'v12', blk: 'v33', fans: [1, 1, 1], cut: false, V: 12, R: 6, pinI: 10, mode: 'v', psu: true,
  code: '4k7', rd: '4.70', unit: 'k', heat: 1};
const tipNow = {r: [0, 0], b: [0, 0]};

/* ---------- maths ---------- */
const branchI = b => {
  if (S.cut || !S.psu) return 0;
  if (b < 3) return S.mode === 'fan' && S.fans[b] ? 0.5 : 0;
  return S.mode === 'r' ? S.V / S.R : 0;
};
const totalI = () => [0, 1, 2, 3].reduce((a, b) => a + branchI(b), 0);
const psuV = () => S.mode === 'r' ? S.V : 12;
const UNIT = {m: [1e-3, 'mΩ'], '': [1, 'Ω'], k: [1e3, 'kΩ'], M: [1e6, 'MΩ']};
function parseCode(s) { // BOM: 4k7 4R7 10k 1M; SMD 3 digits: 331 = 33 + one zero
  s = String(s).trim();
  let m = s.match(/^(\d*)([RrKkM])(\d*)$/);
  if (m && (m[1] || m[3])) return +(`${m[1] || 0}.${m[3] || 0}`) * ({R: 1, r: 1, K: 1e3, k: 1e3, M: 1e6}[m[2]]);
  m = s.match(/^(\d\d)(\d)$/);
  if (m) return +m[1] * 10 ** +m[2];
  return null;
}
const grp = v => v.toLocaleString('en', {maximumFractionDigits: 3});

/* ---------- path helpers ---------- */
function mkPath(pts) {
  const seg = [], cum = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; cum.push(L); }
  const at = s => { s = ((s % L) + L) % L; let i = 0; while (i < seg.length - 1 && cum[i + 1] < s) i++; const t = seg[i] ? (s - cum[i]) / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
  return {L, at};
}
const P3 = a => a.map(p => I.P(...p));
const branchPts = b => {
  const x = b < 3 ? FX[b] : RX, y0 = b < 3 ? 2.5 : 3.2, y1 = b < 3 ? 4.1 : 5.8, z = b < 3 ? 1.1 : 1.2;
  return P3([[-3.5, 1.2, .6], [-1.5, 1.2, .2], [0, 1.2, .36], [x, 1.2, .36], [x, y0, z], [x, y1, z], [x, 7.6, .36], [0, 7.6, .36], [-1.5, 7.6, .2], [-1.5, 2.8, .2], [-3.5, 2.8, .6]]);
};
let PATHS = [];
const ph = [0, 0, 0, 0], ang = [0, 0, 0], ND = 12;

function drawDots(api) {
  for (let b = 0; b < 4; b++) {
    const g = api.q('#x1-d' + b), on = b < 3 ? S.mode === 'fan' && S.fans[b] : S.mode === 'r';
    g.style.opacity = on ? 1 : 0;
    if (!on) continue;
    [...g.children].forEach((c, i) => api.at(c, PATHS[b].at(ph[b] + i * PATHS[b].L / ND)));
  }
  FX.forEach((x, b) => {
    for (let j = 0; j < 3; j++) {
      const a = ang[b] + j * 2.094, [x1, y1] = I.P(x, 3.3, 1.03), [x2, y2] = I.P(x + .6 * Math.cos(a), 3.3 + .6 * Math.sin(a), 1.03);
      const l = api.q(`#x1-fb${b}${j}`); l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1)); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
    }
  });
}
async function flow(api, ms) {
  let last = 0;
  await api.tween(ms, (e, k) => {
    const t = k * ms, dt = (t - last) / 1000; last = t;
    for (let b = 0; b < 4; b++) { const i = branchI(b); ph[b] += Math.min(650, i * 70) * dt; if (b < 3) ang[b] += i * 14 * dt; }
    drawDots(api); scene(api);
  });
}

/* ---------- scene state ---------- */
function scene(api) {
  const it = totalI();
  api.q('#x1-pv').textContent = S.psu ? f2(psuV()) + ' V' : 'OFF';
  api.q('#x1-pa').textContent = S.psu ? f2(it) + ' A' : '';
  api.q('#x1-gap').style.opacity = S.cut ? 0 : 1;
  api.q('#x1-cutm').style.opacity = S.cut ? 1 : 0;
  FX.forEach((x, b) => api.q('#x1-fan' + b).classList.toggle('x1-off', !(S.mode === 'fan' && S.fans[b])));
  api.q('#x1-res').classList.toggle('x1-off', S.mode !== 'r' && S.mode !== 'lab');
  const p = S.mode === 'r' && !S.cut ? S.V * S.V / S.R : 0;
  api.q('#x1-glow').style.opacity = (Math.min(.85, p / 60) * S.heat).toFixed(2);
}
function lead(api, w) {
  const t = api.q(w === 'r' ? '#x1-tr' : '#x1-tb'), j = I.P(...(w === 'r' ? [4.8, 13.9, .71] : [3.6, 13.9, .71]));
  const p = tipNow[w], top = [p[0] + 10, p[1] - 34];
  api.at(t, p);
  api.q(w === 'r' ? '#x1-lr' : '#x1-lb').setAttribute('d', `M${j[0].toFixed(1)},${j[1].toFixed(1)} Q${((j[0] + top[0]) / 2).toFixed(1)},${(Math.max(j[1], top[1]) + 50).toFixed(1)} ${top[0].toFixed(1)},${top[1].toFixed(1)}`);
}
function setTip(api, w, key) { tipNow[w] = I.P(...TIP[key]); lead(api, w); }
async function moveTip(api, w, key, ms = 700) {
  const a = tipNow[w], b = I.P(...TIP[key]);
  await api.tween(ms, e => { tipNow[w] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 30]; lead(api, w); });
}
const meter = (api, s) => { api.q('#x1-mv').textContent = s; };
const hl = (api, sel) => { api.qa('.x1-hl').forEach(e => e.classList.remove('on')); if (sel) api.qa(sel).forEach(e => e.classList.add('on')); };
const reading = () => S.blk === 'none' ? (0.2 + Math.random() * 1.6).toFixed(2) : f2(RV[S.red] - RV[S.blk]);
let nlog = 0;
const LOG = (api, cells) => api.log([++nlog, ...cells]);
const logReset = (api, empty) => (nlog = 0, api.cardB('บันทึกการวัด', 'อัปเดตพร้อมภาพ', api.logTable(['#', 'สิ่งที่ทำ', 'ค่า'], empty)));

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
const pulse = (api, sel, t) => api.qa(sel).forEach(e => { e.style.strokeOpacity = (.5 + .5 * Math.sin(t * 6)).toFixed(2); });
let PG = 0, MF = 0; // pin glow level, last time the floating reading changed
function tick(api, t, dt) {
  for (let b = 0; b < 4; b++) { const i = branchI(b); ph[b] += Math.min(650, i * 70) * dt; if (b < 3) ang[b] += i * 14 * dt; }
  drawDots(api); scene(api);
  pulse(api, '.x1-hl.on', t);
  // contact ripples where the probes touch a rail
  [['r', S.red], ['b', S.blk]].forEach(([w, key], j) => {
    const c = api.q(w === 'r' ? '#x1-rr' : '#x1-rb'), on = S.mode === 'v' && key !== 'none', k = (t * .9 + j * .5) % 1;
    c.setAttribute('cx', tipNow[w][0].toFixed(1)); c.setAttribute('cy', tipNow[w][1].toFixed(1));
    c.setAttribute('r', (4 + k * 12).toFixed(1)); c.style.opacity = on ? (1 - k).toFixed(2) : 0;
  });
  if (S.mode === 'v' && S.blk === 'none' && t - MF > .35) { MF = t; meter(api, reading()); }
  if (PG) api.q('#x1-pglow').style.opacity = (PG * (.8 + .2 * Math.sin(t * 9))).toFixed(2);
}
// chip next to a 3D point
const say = (api, p, text, cls = '', dx = -60, dy = -60) => { const [x, y] = I.P(...p); api.pan(x); api.chip(x + dx, y + dy, text, cls); };
const P_PSU = [-3.5, 2, 2.4], P_MET = [4.2, 10.95, .71], P_RES = [RX, 3.2, 1.2], P_PIN = [-2.4, 1.2, .5];
async function tracer(api, b, ms) { // one marked charge runs the whole loop of branch b
  const c = api.q('#x1-trace'); c.style.opacity = 1;
  await api.tween(ms, (e, k) => api.at(c, PATHS[b].at(k * PATHS[b].L * .999)));
  c.style.opacity = 0;
}
const SEG = [
  [ // step 1: voltage
    async api => { S.red = 'v12'; S.blk = 'v33'; S.mode = 'v0'; setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, '0.00'); cardVolt(api); hl(api, '#x1-hmet'); say(api, P_MET, 'แรงดัน มีหน่วยเป็นโวลต์ (V)', '', 40, -40); },
    async api => { hl(api, '#x1-hr12, #x1-hgnd'); say(api, [8, 1.2, .4], 'แรงดันคือความต่างระหว่างสองจุด เหมือนระดับน้ำสองถัง', '', -120, -70); },
    async api => { hl(api, '#x1-hmet'); say(api, P_MET, 'วัดทุกวันเพื่อดูว่ารางไฟได้ค่าตามแบบ', '', 40, -40); },
    async api => {
      for (const [id, p, t] of [['#x1-hr12', [3.4, .45, .33], 'รางสีแดง 12 V'], ['#x1-hr33', [1.6, 3.9, .33], 'รางสีเหลือง 3.3 V'], ['#x1-hgnd', [2.6, 8.6, .33], 'รางสีดำ GND = 0 V']]) { hl(api, id); say(api, p, t, '', -40, -50); await api.sleep(1300); }
    },
    async api => {
      hl(api, '#x1-hr12, #x1-hr33'); S.mode = 'v';
      await moveTip(api, 'b', 'v33'); await moveTip(api, 'r', 'v12');
      meter(api, '8.70'); cardVolt(api); say(api, TIP.v12, 'แดง 12 V ดำ 3.3 V ได้ 12 − 3.3 = 8.7 V', '', 30, -60);
      LOG(api, ['แดงแตะราง 12 V ดำแตะราง 3V3', '<b>8.70 V</b>']);
    },
    async api => {
      hl(api, '#x1-hr12, #x1-hgnd'); S.blk = 'gnd'; await moveTip(api, 'b', 'gnd', 900);
      meter(api, '12.00'); cardVolt(api); say(api, TIP.v12, 'ย้ายสายดำไปที่ GND จึงได้ 12 V', '', 30, -60);
      LOG(api, ['แดงแตะราง 12 V ดำแตะ GND', '<b>12.00 V</b>']);
    },
    async api => {
      hl(api, '#x1-hmet'); S.blk = 'none'; await moveTip(api, 'b', 'none', 900); cardVolt(api);
      say(api, P_MET, 'สายดำไม่ได้แตะอะไร ตัวเลขลอยไปมา เชื่อไม่ได้', 'bad', 40, -40);
      LOG(api, ['แดงแตะราง 12 V ดำไม่ได้แตะ', '<b class="x1-hot">เลขลอย</b>']);
    },
    async api => {
      S.blk = 'gnd'; await moveTip(api, 'b', 'gnd', 900); meter(api, '12.00'); cardVolt(api); hl(api, '#x1-hr12, #x1-hgnd');
      say(api, TIP.v12, 'จดว่า "ราง 12 V เทียบกับ GND"', '', 30, -60);
    }
  ],
  [ // step 2: current
    async api => { S.fans = [1, 1, 1]; S.cut = false; cardFans(api); hl(api, '#x1-hpsu'); say(api, P_PSU, 'กระแส มีหน่วยเป็นแอมแปร์ (A) ใช้ตัว I', '', 20, -60); },
    async api => { hl(api); say(api, [-1.5, 1.2, .2], 'กระแสคือไฟฟ้าที่ไหลผ่านจุดหนึ่งในหนึ่งวินาที', '', -20, -70); },
    async api => { hl(api, '#x1-hfan'); say(api, [-3.5, 1.2, .6], 'จุดสีเหลืองวิ่งออกจากขั้วบวก ผ่านพัดลม แล้ววนกลับ', '', 10, -70); await tracer(api, 0, 4200); },
    async api => {
      hl(api, '#x1-hfan');
      for (const [f, t] of [[[0, 0, 0], 'ยังไม่ต่อพัดลม 0 A'], [[1, 0, 0], 'พัดลม 1 ตัว 0.5 A'], [[1, 1, 0], '0.5 + 0.5 = 1.0 A'], [[1, 1, 1], '0.5 + 0.5 + 0.5 = 1.5 A']]) {
        S.fans = f; cardFans(api); say(api, [9, 1.2, .4], t, '', -60, -70); await api.sleep(1200);
      }
      LOG(api, ['จ่าย 12 V ให้พัดลม 3 ตัว', '<b>1.50 A</b>']);
    },
    async api => { hl(api, '#x1-hpsu'); say(api, P_PSU, 'จอแหล่งจ่ายขึ้น 1.50 A ตรงกับที่คิด', '', 20, -60); },
    async api => { hl(api); S.cut = true; cardFans(api); say(api, [-.9, 1.2, .2], 'สายขาดจุดเดียว กระแสหยุดทั้งวง', 'bad', -20, -54); LOG(api, ['ตัดสายหลัก 1 จุด', '<b class="x1-hot">0.00 A</b>']); },
    async api => { S.cut = false; S.fans = [0, 0, 0]; cardFans(api); hl(api, '#x1-hpsu'); say(api, P_PSU, 'ยังไม่ได้ต่อโหลด จอขึ้น 0.00 A เป็นเรื่องปกติ', 'may', 20, -60); LOG(api, ['ต่อสายกลับ แต่ยังไม่ต่อพัดลม', '<b>0.00 A</b>']); },
    async api => { S.fans = [1, 1, 1]; cardFans(api); hl(api, '#x1-hfan'); say(api, [9, 1.2, .4], 'ครบวงจึงไหล สายหลักรับกระแสรวม 1.5 A', '', -60, -70); LOG(api, ['ต่อพัดลมครบ 3 ตัว', '<b>1.50 A</b>']); }
  ],
  [ // step 3: Ohm's law
    async api => { S.V = 6; S.R = 6; cardOhm(api); hl(api, '#x1-hres'); say(api, P_RES, 'ความต้านทาน มีหน่วยเป็นโอห์ม (Ω) ใช้ตัว R', '', -230, -60); },
    async api => {
      say(api, P_RES, 'R มากขึ้นเหมือนท่อแคบลง กระแสไหลได้น้อยลง', '', -230, -60);
      await api.tween(1500, e => { S.R = Math.round(6 + 6 * e); }); cardOhm(api); await api.sleep(1500);
      await api.tween(1000, e => { S.R = Math.round(12 - 6 * e); }); S.R = 6; cardOhm(api);
    },
    async api => { say(api, P_RES, 'V = I × R รู้สองค่าก็หาค่าที่สามได้', '', -230, -60); },
    async api => { hl(api, '#x1-hres, #x1-hpsu'); say(api, P_RES, '6 V ÷ 6 Ω = 1 A', '', -230, -60); LOG(api, ['ตั้ง 6 V โหลด 6 Ω', '<b>1.00 A</b>']); },
    async api => { hl(api, '#x1-hres'); say(api, P_RES, 'ก่อนเพิ่มเป็น 12 V คิดก่อนว่า 12 ÷ 6 = 2 A', 'may', -230, -60); },
    async api => {
      hl(api, '#x1-hres, #x1-hpsu');
      await api.tween(1400, e => { S.V = Math.round((6 + 6 * e) * 2) / 2; }); S.V = 12; cardOhm(api);
      say(api, P_RES, 'แรงดัน 2 เท่า จุดสีเหลืองวิ่งเร็วขึ้น 2 เท่า กระแส 2 A', '', -230, -60); LOG(api, ['เพิ่มเป็น 12 V', '<b>2.00 A</b>']);
    },
    async api => { hl(api, '#x1-hpin, #x1-hpsu'); say(api, P_PIN, 'เช็กสาย ฟิวส์ และ current limit ก่อน', 'may', 0, -70); },
    async api => { hl(api, '#x1-hres'); say(api, P_RES, 'พี่สั่งเปลี่ยนแรงดัน ให้คิด I = V ÷ R ก่อนทุกครั้ง', '', -230, -60); }
  ],
  [ // step 4: power and heat
    async api => { S.V = 12; S.R = 6; S.heat = 0; PG = 0; api.q('#x1-pglow').style.opacity = 0; cardPow(api); hl(api, '#x1-hres'); say(api, P_RES, 'กำลังไฟฟ้า มีหน่วยเป็นวัตต์ (W)', '', -230, -60); },
    async api => { hl(api, '#x1-hpsu'); say(api, P_PSU, 'P = V × I แรงดันคูณกระแส', '', 20, -60); },
    async api => {
      hl(api, '#x1-hres'); say(api, P_RES, 'P = 12 V × 2 A = 24 W ตัวต้านทานค่อย ๆ ร้อน', '', -230, -60);
      LOG(api, ['ตัวต้านทาน 12 V × 2 A', '<b>24.0 W</b>']);
      await api.tween(3000, e => { S.heat = e; });
    },
    async api => { S.heat = 1; say(api, P_RES, 'วัตต์ทั้งหมดกลายเป็นความร้อน ชิ้นส่วนจึงมีพิกัด', 'may', -230, -60); },
    async api => { hl(api, '#x1-hpin'); say(api, P_PIN, 'พินหลวมหรือสกปรก มีความต้านทานมากกว่าพินปกติ', '', 0, -70); },
    async api => {
      hl(api, '#x1-hpin'); S.pinI = 10; cardPow(api);
      say(api, P_PIN, 'ที่ 10 A พินดีร้อน 0.2 W พินหลวมร้อน 2 W', 'bad', 0, -70);
      LOG(api, ['พินดี 2 mΩ ที่ 10 A', '0.2 W']); LOG(api, ['พินหลวม 20 mΩ ที่ 10 A', '<b class="x1-hot">2 W</b>']);
      await api.tween(1800, e => { PG = .6 * e; });
    },
    async api => {
      say(api, P_PIN, 'I × I × R กระแส 2 เท่า ความร้อน 4 เท่า', 'bad', 0, -70);
      await api.tween(1800, e => { S.pinI = Math.round(10 + 10 * e); PG = Math.min(.9, S.pinI * S.pinI * .02 / 3); }); cardPow(api);
      LOG(api, ['พินหลวมที่ 20 A', '<b class="x1-hot">8 W</b>']);
    },
    async api => { S.pinI = 10; PG = .6; cardPow(api); hl(api, '#x1-hpin'); say(api, P_PIN, 'จุดที่ต่อไม่แน่นคือจุดที่ร้อนก่อน', '', 0, -70); }
  ]
];
const LABSEG = [
  async api => { hl(api, '#x1-hres'); say(api, P_RES, 'ลองตัดสินว่าตัวต้านทานผ่านหรือตก', '', -230, -60); },
  async api => { hl(api, '#x1-hres'); say(api, P_RES, '4k7 = 4.7 kΩ และ 331 = 330 Ω', '', -230, -60); },
  async api => { hl(api, '#x1-hmet'); say(api, P_MET, 'ใส่ค่าที่มิเตอร์อ่านได้และหน่วย แล้วกดวัด', '', 40, -40); },
  async api => { hl(api, '#x1-hmet'); say(api, P_MET, 'แปลงเป็น Ω ก่อน แล้วเทียบช่วง ±1%', '', 40, -40); },
  async api => { hl(api, '#x1-hres'); say(api, P_RES, 'ลอง 4.70 kΩ แล้วเปลี่ยนเป็น 4.60 kΩ', 'may', -230, -60); }
];

/* ---------- step cards ---------- */
function cardVolt(api) {
  const row = (w, keys) => keys.map(k => `<button data-${w}="${k}" aria-pressed="${S[w === 'r' ? 'red' : 'blk'] === k}">${RN[k]}</button>`).join('');
  const r = reading(), bad = S.blk === 'none';
  api.cardA('มิเตอร์อ่านความต่างสองจุด', 'กดเลือกจุดแตะ', `<div class="x1-lab">สายแดงแตะ</div><div class="defs">${row('r', ['v12', 'v33', 'gnd'])}</div>
   <div class="x1-lab">สายดำแตะ</div><div class="defs">${row('b', ['gnd', 'v33', 'v12', 'none'])}</div>
   <div class="x1-big">${r} <small>V</small> ${bad ? api.res('เลขแปลก เชื่อไม่ได้', 'bad') : ''}</div>
   <p class="defnote">${bad ? 'สายดำไม่ได้แตะจุดไหนเลย มิเตอร์จึงไม่มีจุดอ้างอิงและตัวเลขลอยไปมา ห้ามเอาเลขนี้ไปรายงานว่า<b>รางไฟตก</b>' : `${RV[S.red]} − ${RV[S.blk]} = <b>${r} V</b> เวลาจดให้เขียนว่า "${RN[S.red]} เทียบกับ ${RN[S.blk]}"${+r < 0 ? '<br>ค่าติดลบแปลว่าจุดที่สายแดงแตะมีแรงดันต่ำกว่าจุดที่สายดำแตะ' : ''}`}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-r],[data-b]'); if (!b) return;
    if (b.dataset.r) S.red = b.dataset.r; else S.blk = b.dataset.b;
    setTip(api, 'r', S.red); setTip(api, 'b', S.blk); const r2 = reading(); meter(api, r2); cardVolt(api);
    LOG(api, [`แดงแตะ${RN[S.red]} ดำแตะ${RN[S.blk]}`, `<b>${r2} V</b>`]);
  };
}
function cardFans(api) {
  const n = S.fans.filter(Boolean).length, it = totalI();
  api.cardA('กระแสที่จุดแยก (KCL)', 'เปิดปิดพัดลม หรือตัดสาย', `<div class="defs">${S.fans.map((f, i) => `<button data-f="${i}" aria-pressed="${!!f}">พัดลม ${i + 1} (0.5 A)</button>`).join('')}<button data-cut="1" aria-pressed="${S.cut}">ตัดสาย 1 จุด</button></div>
   <div class="x1-big">${f2(it)} <small>A ในสายหลัก</small></div>
   <p class="defnote">${S.cut ? 'สายขาดเพียงจุดเดียวก็ทำให้กระแส<b>หยุดทั้งวง</b> ทุกจุดเป็น 0 A และพัดลมหยุดทุกตัว' : n ? `${Array(n).fill('0.5').join(' + ')} = <b>${f2(it)} A</b> เพราะกระแสที่เข้าจุดแยกมีเท่าไร กระแสที่ออกก็มีเท่านั้น` : 'ยังไม่ได้ต่อโหลด วงจรจึงไม่ครบวง และจอ CURRENT ขึ้น <b>0.00 A</b>'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-f],[data-cut]'); if (!b) return;
    if (b.dataset.f) S.fans[+b.dataset.f] ^= 1; else S.cut = !S.cut;
    scene(api); drawDots(api); cardFans(api);
    LOG(api, [S.cut ? 'ตัดสายหลักหนึ่งจุด' : `ต่อพัดลม ${S.fans.filter(Boolean).length} ตัว`, `<b>${f2(totalI())} A</b>`]);
  };
}
function cardOhm(api) {
  const i = S.V / S.R;
  api.cardA('กฎของโอห์ม', 'เลื่อนแรงดันและความต้านทาน', `<label class="x1-sl">V <input id="x1v" type="range" min="0" max="24" step="0.5" value="${S.V}"> <b>${S.V.toFixed(1)} V</b></label>
   <label class="x1-sl">R <input id="x1r" type="range" min="1" max="24" step="1" value="${S.R}"> <b>${S.R} Ω</b></label>
   <div class="x1-tri"><span class="v">V = ${S.V.toFixed(1)} V</span><span class="i">I = ${f2(i)} A</span><span class="r">R = ${S.R} Ω</span></div>
   <p class="defnote">I = V ÷ R = ${S.V.toFixed(1)} ÷ ${S.R} = <b>${f2(i)} A</b><br>ถ้าเพิ่มแรงดันเป็น ${(S.V * 2).toFixed(1)} V กระแสจะเป็น <b>${f2(i * 2)} A</b> จึงควรคิดก่อนกดทุกครั้ง</p>`);
  api.A.oninput = e => {
    if (e.target.id !== 'x1v' && e.target.id !== 'x1r') return;
    const id = e.target.id; S[id === 'x1v' ? 'V' : 'R'] = +e.target.value;
    scene(api); cardOhm(api); document.getElementById(id).focus();
  };
}
function cardPow(api) {
  const p = S.V * S.V / S.R, i = S.pinI, a = i * i * .002, b = i * i * .02;
  api.cardA('กำลังไฟฟ้าและความร้อน', 'คำนวณจริง', `<div class="kv x1-kv"><div>ตัวต้านทาน</div><div>P = V × I = ${S.V.toFixed(1)} × ${f2(S.V / S.R)} = <b>${p.toFixed(1)} W</b></div></div>
   <label class="x1-sl">กระแสผ่านพิน <input id="x1i" type="range" min="0" max="20" step="1" value="${i}"> <b>${i} A</b></label>
   <div class="x1-pins"><div><i style="--h:${Math.min(1, a / 2).toFixed(2)}"></i><b>พินดี 2 mΩ</b><span>${i} × ${i} × 0.002 = <b>${grp(a)} W</b></span></div>
   <div><i style="--h:${Math.min(1, b / 2).toFixed(2)}"></i><b>พินหลวม 20 mΩ</b><span>${i} × ${i} × 0.02 = <b>${grp(b)} W</b></span></div></div>
   <p class="defnote">ที่กระแสเท่ากัน พินหลวมร้อนกว่าพินดี <b>10 เท่า</b> และถ้ากระแสเพิ่มเป็น ${i * 2} A พินหลวมจะร้อนถึง ${grp(4 * b)} W ซึ่งเป็น 4 เท่าของเดิม</p>`);
  api.A.oninput = e => { if (e.target.id === 'x1i') { S.pinI = +e.target.value; cardPow(api); PG = Math.min(.9, S.pinI * S.pinI * .02 / 3); api.q('#x1-pglow').style.opacity = PG.toFixed(2); document.getElementById('x1i').focus(); } };
}
const CARDS = [cardVolt, cardFans, cardOhm, cardPow];
const MODES = ['v', 'fan', 'r', 'r'];

/* ---------- lab: tolerance and units ---------- */
function judge() {
  const nom = parseCode(S.code), v = parseFloat(S.rd), u = UNIT[S.unit];
  if (nom == null || !(nom > 0)) return {err: 'อ่านรหัสนี้ไม่ออก ลองใส่แบบ 4k7, 4R7, 10k หรือ 331'};
  if (!isFinite(v)) return {err: 'ช่องค่าที่อ่านได้ต้องเป็นตัวเลข'};
  const ohms = v * u[0], lo = nom * .99, hi = nom * 1.01;
  return {nom, v, u: u[1], ohms, lo, hi, ok: ohms >= lo && ohms <= hi};
}
function labCard(api) {
  const j = judge();
  api.cardA('ตัวต้านทานบนบอร์ด', 'ใส่รหัสใน BOM และค่าที่อ่าน', `<div class="x1-fin">
   <label>รหัสใน BOM หรือบนตัว<input id="x1code" value="${E(S.code)}" autocomplete="off"></label>
   <label>ค่าที่มิเตอร์อ่าน<input id="x1rd" value="${E(S.rd)}" inputmode="decimal" autocomplete="off"></label>
   <label>หน่วยบนจอ<select id="x1u">${Object.entries(UNIT).map(([k, u]) => `<option value="${k}" ${k === S.unit ? 'selected' : ''}>${u[1]}</option>`).join('')}</select></label></div>
   ${j.err ? `<p class="defnote"><b class="x1-hot">${E(j.err)}</b></p>` : `<p class="defnote">รหัส <code>${E(S.code)}</code> = <b>${grp(j.nom)} Ω</b> ช่วงผ่าน ±1% คือ ${grp(j.lo)}–${grp(j.hi)} Ω<br>ค่าที่อ่านได้ ${E(S.rd)} ${j.u} เท่ากับ <b>${grp(j.ohms)} Ω</b> ต้องแปลงเป็น Ω ก่อนแล้วค่อยเทียบ</p>`}`);
  api.A.oninput = e => {
    const id = e.target.id;
    if (id === 'x1code') S.code = e.target.value; else if (id === 'x1rd') S.rd = e.target.value; else return;
    const pos = e.target.selectionStart; labCard(api); api.side(labSide(api)); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos);
  };
  api.A.onchange = e => { if (e.target.id === 'x1u') { S.unit = e.target.value; labCard(api); api.side(labSide(api)); } };
}
function labSide(api, done) {
  const j = judge();
  return `<div class="blk stepc"><h3><i>Ω</i>แปลงหน่วยก่อน แล้วค่อยตัดสิน</h3><p>การตัดสินผ่านตกดูว่าค่าที่อ่านได้<b>อยู่ในช่วง tolerance</b> หรือไม่ ค่าไม่จำเป็นต้องตรงกับแบบทุกหลัก ให้ใส่รหัสจาก BOM ค่าที่อ่านได้ และหน่วยบนจอ แล้วกด <b>วัด</b> หน้านี้จะปิดไฟให้ก่อนวัด Ω</p></div>
   ${done && !j.err ? `<div class="blk"><div class="kv"><div>ค่าตามแบบ</div><div>${grp(j.nom)} Ω ±1%</div><div>ช่วงผ่าน</div><div>${grp(j.lo)}–${grp(j.hi)} Ω</div><div>อ่านได้</div><div>${E(S.rd)} ${j.u} = ${grp(j.ohms)} Ω</div><div>ผล</div><div>${api.res(j.ok ? 'ผ่าน' : 'ตก', j.ok ? 'ok' : 'bad')}</div></div></div>` : ''}
   <div class="blk"><div class="mes" style="padding:0"><table><thead><tr><th>ตัวย่อ</th><th>อ่านว่า</th><th>เท่ากับ</th></tr></thead><tbody>
   <tr><td>M</td><td>เมกะ</td><td>× 1,000,000</td></tr><tr><td>k</td><td>กิโล</td><td>× 1,000</td></tr><tr><td>m</td><td>มิลลิ</td><td>÷ 1,000</td></tr><tr><td>µ (u)</td><td>ไมโคร</td><td>÷ 1,000,000</td></tr></tbody></table></div>
   <p class="sample" style="margin-top:8px">เมื่อเปลี่ยนไปหน่วยที่เล็กลงหนึ่งขั้นให้คูณ 1,000 และเมื่อเปลี่ยนไปหน่วยที่ใหญ่ขึ้นหนึ่งขั้นให้หาร 1,000<br><code>4k7</code> = 4.7 kΩ <code>4R7</code> = 4.7 Ω <code>331</code> = 33 เติมศูนย์ 1 ตัว = 330 Ω</p></div>
   <div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>เอา 4.70 kΩ ไปเทียบกับเกณฑ์ 4,653 Ω ตรง ๆ ซึ่งผิด ต้อง<b>แปลงเป็น 4,700 Ω ก่อน</b> แล้วจะเห็นว่าผ่าน</li><li>วัด Ω ตอนวงจรยังมีไฟ ทั้งที่มิเตอร์ต้องปล่อยกระแสของตัวเองออกไปวัด จึงต้อง<b>ปิดไฟก่อน</b>ทุกครั้ง</li></ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-1',
  title: 'แรงดัน กระแส ความต้านทาน และกำลังไฟฟ้า',
  sub: 'ตัวเลขเกือบทุกตัวที่อ่านในไลน์ทดสอบคือแรงดัน กระแส ความต้านทาน หรือกำลังไฟฟ้า ถ้ารู้สองค่าก็หาค่าที่เหลือได้ และต้อง**แปลงหน่วยให้ตรงกันก่อนตัดสินผ่านตก**',
  cap: 'ภาพตัวอย่าง จุดเล็กสีเหลืองแทนกระแส ยิ่งวิ่งเร็วแปลว่ากระแสยิ่งมาก',
  alt: 'แหล่งจ่ายไฟตั้งโต๊ะต่อสายเข้าบอร์ดที่มีราง 12 V ราง 3V3 และ GND พัดลมสามตัว ตัวต้านทานหนึ่งตัว และมัลติมิเตอร์',
  view: [1040, 600],
  css: `
#scene .x1-pcb{fill:#2f8a57!important;stroke:#165c35!important}
#scene .x1-r12{fill:var(--r)}#scene .x1-r33{fill:var(--y)}#scene .x1-rg{fill:#1d2433}
#scene .x1-wr{fill:none;stroke:var(--r);stroke-width:3.2;stroke-linejoin:round}
#scene .x1-wb{fill:none;stroke:var(--ink);stroke-width:3.2;stroke-linejoin:round}
#scene .x1-ld{stroke:var(--ink2);stroke-width:2}
#scene .x1-rl{font:600 12.5px var(--mono);fill:#fff;paint-order:stroke;stroke:#12301f;stroke-width:3.5px;stroke-linejoin:round}
#scene .x1-lcd{fill:var(--gsoft);stroke:var(--fs);stroke-width:1}
#scene .x1-lt{font:700 12.5px var(--mono);fill:var(--ink)}
#scene .x1-mt{font:700 17px var(--mono);fill:var(--ink)}
#scene .x1-fanb{fill:var(--fs)}
#scene .x1-blade{stroke:#e3e8ff;stroke-width:3;stroke-linecap:round}
#scene .x1-ring{fill:#222a3a;stroke:var(--fs)}
#scene .x1-off{opacity:.45}
#scene .x1-band{fill:var(--fs);stroke:none}
#scene .x1-band.y{fill:var(--y)}#scene .x1-band.r{fill:var(--r)}
#scene #x1-glow,#scene #x1-pglow{fill:var(--r);stroke:none;opacity:0;transition:opacity .2s}
#scene .x1-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x1-prb line{stroke-width:5;stroke-linecap:round}
#scene .x1-prb.red line{stroke:var(--r)}#scene .x1-prb.blk line{stroke:var(--ink)}
#scene .x1-prb circle{fill:#c9ced6;stroke:var(--fs)}
#scene .x1-lead{fill:none;stroke-width:3}
#scene #x1-lr{stroke:var(--r)}#scene #x1-lb{stroke:var(--ink)}
#scene .x1-jk{stroke:var(--fs);stroke-width:1.5}
#scene .x1-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x1-hl.on{opacity:1}
#scene #x1-cutm{font:700 14px var(--sans);fill:var(--r);opacity:0}
#scene .x1-pin{fill:#c9a227;stroke:#6b5200}
#scene .x1-gry.ft{fill:#eceef0!important}#scene .x1-gry.fl{fill:#d3d7db!important}#scene .x1-gry.fr{fill:#b7bdc3!important}#scene .x1-gry{stroke:#5c636a!important}
#scene .x1-dmm.ft{fill:#f2c230!important}#scene .x1-dmm.fl{fill:#dba91c!important}#scene .x1-dmm.fr{fill:#b98a10!important}#scene .x1-dmm{stroke:#7a5a08!important}
#scene .x1-gold{fill:#d9b54a;stroke:#8a6a12;stroke-width:.6}
#scene .x1-silk{font:600 10px var(--mono);fill:#f4f4f4}
#scene .x1-rip{fill:none;stroke:var(--y);stroke-width:2.5}
#scene #x1-trace{fill:none;stroke:#e8590c;stroke-width:3}#scene .x1-pin.dirty{fill:#6b4a1c}
.x1-lab{padding:12px 16px 0;font-size:13px;color:var(--ink2)}
.x1-lab+.defs{padding-top:6px}
.x1-big{font:600 30px/1.2 var(--mono);padding:4px 16px 8px;color:var(--blue);display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.x1-big small{font:500 14px var(--sans);color:var(--ink2)}
.x1-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.x1-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x1-sl b{font:600 14px var(--mono);min-width:64px}
.x1-tri{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:4px 16px 12px;max-width:300px;font:600 15px var(--mono);text-align:center}
.x1-tri span{padding:8px;border:1.5px solid var(--line)}
.x1-tri .v{grid-column:1/-1;color:var(--r);border-color:var(--r)}.x1-tri .i{color:var(--blue);border-color:var(--blue)}.x1-tri .r{color:var(--g);border-color:var(--g)}
.x1-kv{padding:12px 16px 0}
.x1-pins{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:4px 16px 12px}
.x1-pins div{border:1px solid var(--line);padding:10px;display:flex;flex-direction:column;gap:4px;font-size:13.5px}
.x1-pins span{font-family:var(--mono)}
.x1-pins i{height:10px;background:var(--line2);position:relative}
.x1-pins i::after{content:"";position:absolute;inset:0;background:var(--r);opacity:var(--h)}
.x1-hot{color:var(--r)}
.x1-fin{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:12px 16px}
.x1-fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x1-fin input,.x1-fin select{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
@media(max-width:560px){.x1-fin{grid-template-columns:1fr 1fr}.x1-pins{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'แรงดัน วัดระหว่างสองจุดเสมอ',
      photos: [{f: 'multimeter_probes.jpg', t: 'โพรบสีแดงกับสีดำแตะคนละจุดบนบอร์ดทดลอง มิเตอร์จึงอ่านความต่างของแรงดันระหว่างสองจุดนั้น'}, {f: 'dmm.jpg', t: 'แถวล่างมีช่อง COM สำหรับสายดำ และช่อง VΩHz ทางขวาสุดสำหรับสายแดงเวลาวัดแรงดัน'}],
      p: 'แรงดัน (`V`) คือความต่างของระดับไฟระหว่าง**สองจุด** จึงต้องมีสองจุดมาเทียบกันเสมอ มิเตอร์บอกว่าจุดที่สายแดงแตะสูงกว่าจุดที่สายดำแตะกี่โวลต์ ส่วน `GND` คือจุดที่ทั้งบอร์ดตกลงกันว่าเป็น 0 V และค่ารางในเอกสารวัดเทียบกับ GND',
      say: ['เริ่มจากค่าแรกที่ต้องรู้ คือแรงดัน มีหน่วยเป็นโวลต์ เขียนย่อว่า V',
        'ให้นึกถึงแรงดันเป็นความต่างของระดับไฟระหว่างสองจุด คล้ายความสูงของน้ำที่ต่างกันระหว่างถังสองใบ',
        'ในงานทดสอบ เราวัดแรงดันทุกวัน เพื่อดูว่ารางไฟบนบอร์ดได้ค่าตามแบบไหม',
        'ดูที่บอร์ดสีเขียว มีรางสีแดงคือ 12 โวลต์ รางสีเหลืองคือ 3.3 โวลต์ และรางสีดำคือ GND ซึ่งทั้งบอร์ดตกลงกันว่าเป็นศูนย์โวลต์',
        'ตอนนี้สายแดงแตะราง 12 โวลต์ และสายดำแตะราง 3.3 โวลต์ จอมิเตอร์จึงขึ้น 8.7 โวลต์ เพราะ 12 ลบ 3.3 ได้ 8.7',
        'พอย้ายสายดำไปแตะ GND จอก็ขึ้น 12 โวลต์ เพราะคราวนี้เราเทียบกับศูนย์โวลต์',
        'ถ้าสายดำไม่ได้แตะจุดไหนเลย ตัวเลขจะลอยไปมาและเชื่อไม่ได้',
        'จำไว้ว่าแรงดันต้องวัดระหว่างสองจุดเสมอ และทุกครั้งที่จดค่า ต้องเขียนด้วยว่าวัดเทียบกับจุดไหน'],
      kv: [['แดง 12 V ดำ 3V3', 'มิเตอร์ขึ้น 12 − 3.3 = 8.7 V'], ['แดง 12 V ดำ GND', 'มิเตอร์ขึ้น 12 V'], ['GND ของวงจร', 'เป็นคนละอย่างกับสายดินของปลั๊กไฟ'], ['เวลาจดค่า', 'ต้องเขียนด้วยว่า**วัดเทียบกับจุดไหน**']],
      mis: ['สายดำไม่ได้แตะ GND จึงได้เลขแปลก ๆ แล้วไปรายงานว่า**รางไฟตก** ทั้งที่รางไม่ได้เสีย'],
      q: {q: 'สายแดงแตะราง 12 V สายดำแตะราง 3V3 มิเตอร์จะขึ้นเท่าไร', o: ['12 V', '8.7 V', '3.3 V'], a: 1, w: 'มิเตอร์อ่านความต่างของสองจุด จึงได้ 12 − 3.3 = 8.7 V'}},
    {t: 'กระแส ไหลได้เมื่อวงจรครบวง',
      photos: [{f: 'bench_psu.jpg', t: 'จอขวาขึ้น 11.9 V แต่จอซ้าย CURRENT ขึ้น 0.00 A เพราะยังไม่ได้ต่อโหลด วงจรจึงยังไม่ครบวง'}],
      p: 'กระแส (`A`) คือปริมาณไฟฟ้าที่ไหลผ่านจุดหนึ่งในหนึ่งวินาที ในสูตรใช้ตัว `I` กระแสไหลได้ก็ต่อเมื่อวงจร**ครบวง** และที่จุดแยก กระแสที่ไหลเข้ามีเท่าไร กระแสที่ไหลออกก็มีเท่านั้น (KCL) สายหลักจึงรับกระแสรวมของทุกทาง',
      say: ['ค่าที่สองคือกระแส มีหน่วยเป็นแอมแปร์ เขียนย่อว่า A และในสูตรใช้ตัว I',
        'กระแสคือปริมาณไฟฟ้าที่ไหลผ่านจุดหนึ่งในหนึ่งวินาที ถ้าเทียบกับน้ำ ก็คือปริมาณน้ำที่ไหลผ่านท่อ',
        'ดูจุดสีเหลืองที่วิ่งออกจากขั้วบวกของแหล่งจ่าย ผ่านรางแดง เข้าพัดลม แล้ววนกลับทางรางดำ จุดพวกนี้คือกระแส',
        'พัดลมแต่ละตัวกินกระแส 0.5 แอมแปร์ ที่จุดแยก กระแสเข้าเท่าไรก็ออกเท่านั้น สายหลักจึงต้องรับ 0.5 บวก 0.5 บวก 0.5 เท่ากับ 1.5 แอมแปร์',
        'ดูจอแหล่งจ่ายด้านซ้าย ช่องกระแสขึ้น 1.50 แอมแปร์ตรงกับที่คิดไว้',
        'ทีนี้ลองตัดสายหลักหนึ่งจุด จุดสีเหลืองหยุดทุกจุดและพัดลมหยุดหมุนทุกตัว เพราะกระแสไหลได้ต้องครบวง',
        'ด้วยเหตุนี้ ถ้าตั้งแหล่งจ่ายไว้แต่ยังไม่ได้ต่ออะไร จอกระแสจะขึ้น 0.00 แอมแปร์ ซึ่งเป็นเรื่องปกติ',
        'จำไว้ว่ากระแสต้องไหลครบวง และสายหลักรับกระแสรวมของทุกทางแยก'],
      kv: [['พัดลม 3 ตัว ตัวละ 0.5 A', 'สายหลักรับ 1.5 A และขากลับก็ 1.5 A'], ['สายขาด 1 จุด', 'กระแสหยุดทั้งวง ทุกจุดเป็น 0 A'], ['ยังไม่ได้ต่อโหลด', 'จอ CURRENT ของแหล่งจ่ายขึ้น 0.00 A']],
      mis: ['ตั้งแหล่งจ่ายไว้ 11.9 V แต่ยังไม่ได้ต่ออะไร แล้วสงสัยว่าทำไมจอขึ้น 0.00 A ที่จริงเป็นเพราะ**วงจรยังไม่ครบวง** กระแสจึงเป็นศูนย์'],
      q: {q: 'พัดลม 3 ตัวต่อจากราง 12 V ตัวละ 0.5 A สายหลักจากแหล่งจ่ายมีกระแสเท่าไร', o: ['0.5 A', '1.5 A', '12 A'], a: 1, w: 'ที่จุดแยก กระแสเข้าเท่าไรก็ออกเท่านั้น สายหลักจึงรับ 0.5 × 3 = 1.5 A'}},
    {t: 'ความต้านทานกับกฎของโอห์ม',
      photos: [{f: 'resistor_axial_560r.jpg', t: 'ตัวต้านทานจริงบอกค่าด้วยแถบสี ตัวนี้อ่านจากซ้ายได้เขียว ฟ้า น้ำตาล คือ 560 โอห์ม และแถบสีทองทางขวาบอกค่าคลาดเคลื่อน'}, {f: 'bench_psu.jpg', t: 'ปุ่มกลุ่ม CURRENT ทางซ้ายใช้ตั้ง current limit ควรตั้งก่อนเพิ่มแรงดันด้วยปุ่มกลุ่ม VOLTAGE ทางขวา'}],
      p: 'ความต้านทาน (`Ω`) คือสิ่งที่ต้านไม่ให้กระแสไหลง่าย ในสูตรใช้ตัว `R` ทั้งสามค่าผูกกันด้วย **V = I × R** ถ้า R คงที่ แรงดันเพิ่ม 2 เท่า กระแสก็เพิ่ม 2 เท่า',
      say: ['ค่าที่สามคือความต้านทาน มีหน่วยเป็นโอห์ม และในสูตรใช้ตัว R',
        'ความต้านทานคือสิ่งที่ต้านไม่ให้กระแสไหลง่าย เหมือนท่อน้ำที่แคบลง น้ำก็ไหลได้น้อยลง',
        'แรงดัน กระแส และความต้านทาน ผูกกันด้วยกฎของโอห์ม คือ V เท่ากับ I คูณ R ถ้ารู้สองค่า เราก็หาค่าที่สามได้',
        'ดูตัวต้านทานด้านขวาของบอร์ด ตอนนี้แหล่งจ่ายตั้งไว้ 6 โวลต์ และตัวต้านทานมีค่า 6 โอห์ม กระแสจึงเท่ากับ 6 หาร 6 ได้ 1 แอมแปร์',
        'สมมติพี่สั่งให้เพิ่มแรงดันเป็น 12 โวลต์ เราต้องคิดกระแสใหม่ก่อนกด คือ 12 หาร 6 ได้ 2 แอมแปร์',
        'ดูจุดสีเหลืองตอนแรงดันขึ้นเป็น 12 โวลต์ มันวิ่งเร็วขึ้นเป็นสองเท่า เพราะกระแสเพิ่มจาก 1 เป็น 2 แอมแปร์',
        'ก่อนเพิ่มแรงดันจริง ต้องเช็กด้วยว่าสาย ฟิวส์ และค่า current limit ของแหล่งจ่ายรับกระแสใหม่ได้',
        'จำไว้ว่า ถ้าพี่สั่งเปลี่ยนแรงดัน ให้คิดกระแสใหม่ด้วย V หาร R ก่อนทุกครั้ง'],
      kv: [['12 V ÷ 6 Ω', 'ได้กระแส 2 A'], ['เมื่อพี่สั่งเพิ่มแรงดัน', 'ให้**คิดกระแสใหม่ก่อน** แล้วเช็กสาย ฟิวส์ และ current limit'], ['ใช้สูตรนี้ตรง ๆ ได้กับ', 'ของที่ R คงที่ ส่วนไดโอดกับชิปไม่มี R ค่าเดียว'], ['ทองแดงที่ร้อนขึ้น', 'มี R เพิ่มราว 0.4% ต่อ 1 °C']],
      mis: ['เพิ่มแรงดันจาก 6 V เป็น 12 V บนโหลด 6 Ω ทำให้กระแสกลายเป็น 2 A **โดยไม่ได้เช็กก่อน**'],
      q: {q: 'โหลด 6 Ω ต่อไฟ 6 V แล้วพี่สั่งเพิ่มเป็น 12 V กระแสจะเป็นเท่าไร', o: ['1 A', '2 A', '4 A'], a: 1, w: 'I = V ÷ R = 12 ÷ 6 = 2 A เพราะเมื่อ R คงที่ แรงดัน 2 เท่าก็ได้กระแส 2 เท่า'}},
    {t: 'กำลังไฟฟ้ากลายเป็นความร้อน',
      photos: [{f: 'server_psu_pcb.jpg', t: 'แผ่นครีบอะลูมิเนียมสีเงินบนบอร์ด PSU คือ heatsink ที่ช่วยระบายความร้อนจากชิ้นส่วนที่กินกำลังไฟฟ้ามาก'}],
      p: 'กำลังไฟฟ้า (`W`) หาได้จาก **P = V × I** ในตัวต้านทาน กำลังไฟฟ้าจะกลายเป็นความร้อนตาม P = I × I × R ถ้ากระแสเพิ่ม 2 เท่า **ความร้อนจะเพิ่ม 4 เท่า**',
      say: ['ค่าสุดท้ายคือกำลังไฟฟ้า มีหน่วยเป็นวัตต์ เขียนย่อว่า W',
        'กำลังไฟฟ้าบอกว่าไฟฟ้าทำงานได้มากแค่ไหนในหนึ่งวินาที หาได้จากแรงดันคูณกระแส',
        'ดูตัวต้านทานที่ค่อย ๆ แดงขึ้น ตอนนี้ได้ 12 โวลต์และกระแส 2 แอมแปร์ กำลังไฟฟ้าจึงเท่ากับ 12 คูณ 2 ได้ 24 วัตต์',
        'ในตัวต้านทาน วัตต์ทั้งหมดกลายเป็นความร้อน ชิ้นส่วนแต่ละตัวจึงมีพิกัดว่าทนความร้อนได้เท่าไร',
        'ต่อไปดูขั้วต่อทางซ้าย พินที่หลวมหรือสกปรกจะมีความต้านทานมากกว่าพินปกติ',
        'ที่กระแส 10 แอมแปร์ พินดี 2 มิลลิโอห์มร้อน 0.2 วัตต์ แต่พินหลวม 20 มิลลิโอห์มร้อนถึง 2 วัตต์ ซึ่งมากกว่าสิบเท่า จนพินคล้ำได้',
        'ความร้อนคิดจาก I คูณ I คูณ R ถ้ากระแสเพิ่มเป็นสองเท่า ความร้อนจะเพิ่มเป็นสี่เท่า',
        'จำไว้ว่ากระแสยิ่งมาก ความร้อนยิ่งเพิ่มเร็ว และจุดที่ต่อไม่แน่นคือจุดที่ร้อนก่อน'],
      kv: [['12 V × 2 A', '24 W'], ['พินดี 2 mΩ ที่ 10 A', 'ร้อน 0.2 W'], ['พินหลวม 20 mΩ ที่ 10 A', 'ร้อน 2 W ซึ่งมากกว่า 10 เท่าจนพินคล้ำ'], ['พิกัดของชิ้นส่วน', 'ถ้ารอบตัวร้อน ชิ้นส่วนจะทนได้น้อยลง (derating)']],
      mis: ['อ่าน `m` ตัวเล็ก (มิลลิ) เป็น `M` ตัวใหญ่ (เมกะ) ทำให้ค่าต่างกัน**พันล้านเท่า**'],
      q: {q: 'กระแสผ่านพินเพิ่มจาก 5 A เป็น 10 A พินจะร้อนขึ้นกี่เท่า', o: ['2 เท่า', '4 เท่า', '10 เท่า'], a: 1, w: 'ความร้อนคิดจาก P = I × I × R เมื่อกระแสเพิ่ม 2 เท่า ความร้อนจึงเพิ่ม 2 × 2 = 4 เท่า'}}
  ],
  draw(api) {
    I = api.iso(27, 505, 196);
    const {box, fx, top, poly, text, P} = I;
    const at = (p, dy = 0) => { const [a, b] = P(...p); return `x="${a.toFixed(1)}" y="${(b + dy).toFixed(1)}"`; };
    let s = I.grid(-10, 18, -2, 16);
    // bench power supply, front panel faces +x
    s += box(-7.5, 0, 0, 4, 4, 3.2, 'x1-gry') + fx(-3.5, .3, 3.7, 1.5, 2.9, 'x1-lcd');
    const onLcd = (p, id, t) => { const [a, b] = P(...p); return `<text id="${id}" class="x1-lt" transform="matrix(.866 -.5 0 1 ${a.toFixed(1)} ${b.toFixed(1)})" text-anchor="middle">${t}</text>`; };
    s += onLcd([-3.5, 2.0, 2.35], 'x1-pv', '12.00 V') + onLcd([-3.5, 2.0, 1.72], 'x1-pa', '0.00 A');
    s += `<circle ${at([-3.5, 1.2, .6]).replace('x=', 'cx=').replace('y=', 'cy=')} r="6" fill="var(--r)" stroke="var(--fs)"/><circle ${at([-3.5, 2.8, .6]).replace('x=', 'cx=').replace('y=', 'cy=')} r="6" fill="var(--ink)" stroke="var(--fs)"/>`;
    s += text(-5.5, 0, 3.2, 'แหล่งจ่ายไฟตั้งโต๊ะ', 'nm', -12);
    s += `<polygon class="x1-hl" id="x1-hpsu" points="${I.pts([[-3.5, .1, 1.3], [-3.5, 3.9, 1.3], [-3.5, 3.9, 3.1], [-3.5, .1, 3.1]])}"/>`;
    // board and rails
    s += box(0, 0, 0, 16, 9, .32, 'x1-pcb');
    s += top(.33, 0, 15.6, 1.02, 1.38, 'x1-r12') + top(.33, 0, 5.2, 2.82, 3.18, 'x1-r33') + top(.33, 0, 15.6, 7.42, 7.78, 'x1-rg');
    s += text(3.6, .62, .33, 'ราง 12 V', 'x1-rl', 2) + text(1.6, 3.9, .33, 'ราง 3V3', 'x1-rl', 2) + text(2.6, 8.6, .33, 'GND = 0 V', 'x1-rl', 2);
    s += `<polygon class="x1-hl" id="x1-hr12" points="${I.pts([[0, .9, .34], [15.6, .9, .34], [15.6, 1.5, .34], [0, 1.5, .34]])}"/><polygon class="x1-hl" id="x1-hr33" points="${I.pts([[0, 2.7, .34], [5.2, 2.7, .34], [5.2, 3.3, .34], [0, 3.3, .34]])}"/><polygon class="x1-hl" id="x1-hgnd" points="${I.pts([[0, 7.3, .34], [15.6, 7.3, .34], [15.6, 7.9, .34], [0, 7.9, .34]])}"/>`;
    // silkscreen marks and gold pads like a real board
    for (const [x, y] of [[1, 5], [1.6, 5], [13, .4], [13.6, .4], [6.2, 6], [8.6, 6], [11, 6]]) s += top(.33, x, x + .35, y, y + .35, 'x1-gold');
    // supply wires; the + wire has a gap piece that disappears when cut
    s += `<polyline class="x1-wr" points="${I.pts([[-3.5, 1.2, .6], [-2.4, 1.2, .2], [-1.2, 1.2, .2]])}"/><polyline id="x1-gap" class="x1-wr" points="${I.pts([[-1.2, 1.2, .2], [-.7, 1.2, .2]])}"/><polyline class="x1-wr" points="${I.pts([[-.7, 1.2, .2], [0, 1.2, .36]])}"/>`;
    s += `<polyline class="x1-wb" points="${I.pts([[-3.5, 2.8, .6], [-1.5, 2.8, .2], [-1.5, 7.6, .2], [0, 7.6, .36]])}"/>`;
    s += `<text id="x1-cutm" ${at([-.9, 1.2, .2], -14)} text-anchor="middle">ขาด</text>`;
    // connector pins on the supply wires (step 4)
    s += box(-2.8, .7, 0, .8, 2.6, .5);
    s += poly([[-2.6, 1, .52], [-2.2, 1, .52], [-2.2, 1.4, .52], [-2.6, 1.4, .52]], 'x1-pin dirty') + poly([[-2.6, 2.6, .52], [-2.2, 2.6, .52], [-2.2, 3, .52], [-2.6, 3, .52]], 'x1-pin');
    s += `<polygon id="x1-pglow" points="${I.pts([[-2.75, .85, .52], [-2.05, .85, .52], [-2.05, 1.55, .52], [-2.75, 1.55, .52]])}"/>`;
    s += `<polygon class="x1-hl" id="x1-hpin" points="${I.pts([[-3, .5, .5], [-1.8, .5, .5], [-1.8, 3.5, .5], [-3, 3.5, .5]])}"/>`;
    s += text(-2.4, -.6, .5, 'ขั้วต่อ', 'sb', -4);
    // fans: leads, body, ring, blades
    FX.forEach((x, b) => {
      s += I.line([x, 1.2, .36], [x, 2.5, .5], 'x1-ld') + I.line([x, 4.1, .5], [x, 7.6, .36], 'x1-ld');
      const ring = r => Array.from({length: 24}, (_, k) => [x + r * Math.cos(k / 24 * 6.283), 3.3 + r * Math.sin(k / 24 * 6.283), 1.03]);
      s += `<g id="x1-fan${b}">${box(x - .8, 2.5, .32, 1.6, 1.6, .7)}${poly(ring(.72), 'x1-ring')}`;
      for (let j = 0; j < 3; j++) s += `<line class="x1-blade" id="x1-fb${b}${j}"/>`;
      s += `<circle class="x1-fanb" ${at([x, 3.3, 1.03]).replace('x=', 'cx=').replace('y=', 'cy=')} r="4"/></g>`;
      s += text(x + 1.2, 5.2, .33, `พัดลม ${b + 1}`, 'x1-rl', 4);
    });
    s += `<polygon class="x1-hl" id="x1-hfan" points="${I.pts([[5.5, 2.2, .34], [12.5, 2.2, .34], [12.5, 4.4, .34], [5.5, 4.4, .34]])}"/>`;
    // power resistor with colour bands
    // a 6 Ω power resistor (blue black gold gold) standing off the board; IB has z=0 on the board top
    const IB = api.iso(27, 505, 196 - .32 * 27 * .72);
    s += IB.axialR(RX, 3.2, .4, IB.bandsFor(6), {along: 'y', L: 2.6, D: .8, lead: 1.9, id: 'x1-res'});
    { const [a, b] = IB.P(RX, 3.55, .4), [c, d] = IB.P(RX, 5.45, .4); s += `<line id="x1-glow" x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" style="stroke:var(--r);stroke-width:${(.8 * 27 * .9).toFixed(1)};stroke-linecap:round"/>`; }
    s += `<polygon class="x1-hl" id="x1-hres" points="${I.pts([[RX - .8, 2.9, 1.1], [RX + .8, 2.9, 1.1], [RX + .8, 6.1, 1.1], [RX - .8, 6.1, 1.1]])}"/>`;
    s += text(17.4, 4.6, 0, 'ตัวต้านทาน', 'sb', 4);
    // multimeter lying on the bench
    s += box(2.4, 10, 0, 3.6, 4.4, .7, 'x1-dmm') + top(.71, 2.8, 5.6, 10.3, 11.6, 'x1-lcd');
    s += `<text id="x1-mv" class="x1-mt" ${at([4.2, 10.95, .71], 6)} text-anchor="middle">0.00</text>`;
    s += poly(Array.from({length: 24}, (_, k) => [4.2 + .7 * Math.cos(k / 24 * 6.283), 12.6 + .7 * Math.sin(k / 24 * 6.283), .71]), 'x1-ring');
    s += `<circle class="x1-jk" ${at([3.6, 13.9, .71]).replace('x=', 'cx=').replace('y=', 'cy=')} r="5" fill="var(--ink)"/><circle class="x1-jk" ${at([4.8, 13.9, .71]).replace('x=', 'cx=').replace('y=', 'cy=')} r="5" fill="var(--r)"/>`;
    s += text(6, 14.4, 0, 'มัลติมิเตอร์', 'nm', 22);
    s += `<polygon class="x1-hl" id="x1-hmet" points="${I.pts([[2.2, 9.8, .72], [6.2, 9.8, .72], [6.2, 14.6, .72], [2.2, 14.6, .72]])}"/>`;
    // probes and leads, then current dots on top
    s += `<path id="x1-lb" class="x1-lead"/><path id="x1-lr" class="x1-lead"/>`;
    s += `<g id="x1-tb" class="x1-prb blk"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g><g id="x1-tr" class="x1-prb red"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g>`;
    PATHS = [0, 1, 2, 3].map(b => mkPath(branchPts(b)));
    s += '<circle id="x1-rr" class="x1-rip" r="4" style="opacity:0"/><circle id="x1-rb" class="x1-rip" r="4" style="opacity:0"/>';
    for (let b = 0; b < 4; b++) s += `<g id="x1-d${b}">${Array.from({length: ND}, () => '<circle class="x1-dot" r="4"/>').join('')}</g>`;
    s += '<circle id="x1-trace" r="8" style="opacity:0"/>';
    return s;
  },
  before(api, k) {
    api.chip(null); hl(api);
    S.mode = MODES[k]; S.psu = true; S.cut = false;
    if (k === 1) S.fans = [1, 1, 1];
    if (k >= 2) { S.V = 12; S.R = 6; }
    setTip(api, 'r', k === 0 ? S.red : 'restR'); setTip(api, 'b', k === 0 ? S.blk : 'restB');
    meter(api, k === 0 ? reading() : '0.00');
    api.q('#x1-pglow').style.opacity = 0; PG = 0; S.heat = 1;
    scene(api); drawDots(api);
    logReset(api, 'กด PLAY แล้วดูค่าที่ขึ้นพร้อมภาพ');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    api.pan(k === 0 ? I.P(3, 3)[0] : k === 1 ? I.P(6, 1.2)[0] : I.P(RX, 3)[0]);
    await drive(api, tick);
    api.chip(null); hl(api);
  },
  cue(api, k, i) {
    const f = k === 'lab' ? LABSEG[i] : SEG[k]?.[i];
    if (!f) return;
    if (k === 'lab') bg(f(api)); else CQ.push(() => f(api));
  },
  lab: {
    name: 'ตัดสินผ่านตก', run: 'วัด',
    photos: [{f: 'smd_resistor.jpg', t: 'ตัวต้านทาน SMD ตัวนี้พิมพ์รหัส 331 แปลว่า 33 เติมศูนย์หนึ่งตัว เท่ากับ 330 โอห์ม'}, {f: 'resistor_axial_560r.jpg', t: 'ตัวต้านทานแบบมีขาอ่านค่าจากแถบสี ตัวนี้คือ 560 โอห์ม และแถบสีทองคือช่วงคลาดเคลื่อน'}],
    say: ['ในแบบฝึกนี้ คุณจะได้ลองตัดสินว่าตัวต้านทานผ่านหรือตก',
      'ช่องแรกใส่รหัสจาก BOM เช่น 4k7 แปลว่า 4.7 กิโลโอห์ม หรือ 331 แปลว่า 330 โอห์ม',
      'ช่องที่สองกับช่องที่สามใส่ค่าที่มิเตอร์อ่านได้และหน่วยบนจอ แล้วกดวัด',
      'ดูว่าระบบแปลงค่าเป็นโอห์มก่อน แล้วจึงเทียบกับช่วงผ่านบวกลบหนึ่งเปอร์เซ็นต์',
      'ลองใส่ 4.70 กิโลโอห์ม แล้วเปลี่ยนเป็น 4.60 กิโลโอห์ม เพื่อดูว่าค่าไหนผ่านและค่าไหนตก'],
    enter(api) {
      api.chip(null); hl(api); S.mode = 'lab'; S.psu = true; S.cut = false;
      setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, '0.00'); scene(api); drawDots(api);
      logReset(api, 'ใส่ค่าแล้วกดวัด'); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      const j = judge(); api.side(labSide(api)); hl(api, '#x1-hres');
      const [x, y] = I.P(RX, 3.2, 1.2); api.pan(x);
      if (S.psu) { S.psu = false; scene(api); const [px, py] = I.P(-3.5, 2, 3); api.chip(px + 20, py - 30, 'ปิดไฟก่อนวัดความต้านทาน', 'may'); LOG(api, ['ปิดแหล่งจ่าย', 'OFF']); await api.sleep(1100); }
      setTip(api, 'r', 'restR'); setTip(api, 'b', 'restB'); meter(api, 'OL');
      await Promise.all([moveTip(api, 'b', 'r2'), moveTip(api, 'r', 'r1')]);
      if (j.err) { api.chip(x - 220, y - 60, j.err, 'may'); return; }
      meter(api, `${S.rd} ${j.u}`);
      api.chip(x - 260, y - 60, `${S.rd} ${j.u} = ${grp(j.ohms)} Ω ${j.ok ? 'อยู่ในช่วง ผ่าน' : 'หลุดช่วง ตก'}`, j.ok ? '' : 'bad');
      LOG(api, [`${E(S.code)} ช่วงผ่าน ${grp(j.lo)}–${grp(j.hi)} Ω`, `${E(S.rd)} ${j.u} ${api.res(j.ok ? 'ผ่าน' : 'ตก', j.ok ? 'ok' : 'bad')}`]);
      api.side(labSide(api, true));
    }
  }
});
}
