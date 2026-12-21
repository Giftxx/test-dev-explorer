/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 4 ความปลอดภัยที่หน้างานทดสอบ
   Facts: TestBench/handbook/summary/p04_safety.py
   Real computation: กระแสผ่านตัวเมื่อผิวเปียก (× 100) เทียบขั้น NIOSH, พลังงานตัวเก็บประจุ ½ × C × V × V,
   แรงดันคายประจุ V × e^(−t/τ), I = P ÷ V ของ PSU, ความร้อน I × I × R, ลำดับ LOTO หกขั้น และสถานการณ์หยุด/ทำต่อ */
{
const E = TDX.api.esc;
let I;
const D = ms => ms * 2.6; // play pacing, so the scene keeps moving while the teacher talks
const S = {idry: .3, wet: false, C: 1000, V: 390, bleed: true, tmin: 10, ring: 200, psuW: 3000, loto: 0, lotoMsg: '', sc: 0, ans: null, order: []};
const TAU_OK = 30, TAU_BAD = 3600; // seconds, sample values only
const LOTO = ['นับทางเข้าไฟ', 'ปิดเครื่อง', 'ตัดไฟทุกทาง', 'ล็อกและติดป้าย', 'ปล่อยไฟค้าง', 'วัดยืนยัน'];
const RUNG = i => i < 1 ? ['ต่ำกว่าระดับที่เริ่มรู้สึก', 'ok'] : i < 6 ? ['เริ่มรู้สึก', 'may'] : i <= 30 ? ['ปล่อยมือไม่ได้', 'bad'] : i < 50 ? ['เกินช่วงปล่อยมือไม่ได้แล้ว', 'bad'] : ['หยุดหายใจได้', 'bad'];
const ANS = ['ทำต่อได้', 'ต้องทำบางอย่างก่อน', 'หยุด แล้วเรียกหัวหน้า'];
const SCN = [
  {t: 'ได้กลิ่นไหม้และเห็นควันลอยขึ้นจากบอร์ดระหว่างทดสอบ', a: 2, fx: 'smoke', w: 'กลิ่นไหม้ ควัน ประกายไฟ และเสียงเป๊าะ เป็นสัญญาณให้หยุดทันทีแล้วเรียกหัวหน้า'},
  {t: 'แตะโครงเครื่องแล้วรู้สึกจี๊ดที่มือ', a: 2, fx: 'jolt', w: 'อาการจี๊ดที่โครงเครื่องอาจแปลว่าสายดินหลุด จึงต้องหยุดแล้วเรียกหัวหน้า'},
  {t: 'ประตูกรง Hi-pot ปิดไม่สนิท แต่เครื่องยังกดเริ่มทดสอบได้', a: 2, fx: 'door', w: 'แปลว่า interlock เสีย ห้ามข้ามหรือดัดแปลง ต้องหยุดแล้วเรียกหัวหน้า'},
  {t: 'เจอกุญแจและป้ายของคนอื่นคล้องอยู่ที่เบรกเกอร์', a: 2, fx: 'otherlock', w: 'ล็อกของใคร คนนั้นเป็นคนปลด ถ้าเจอล็อกของคนอื่นห้ามแตะ และควรถามหัวหน้า'},
  {t: 'จะวัดราง 12 V บนบอร์ด แต่ยังใส่แหวนและนาฬิกาอยู่', a: 1, first: 'ถอดแหวนและนาฬิกา แล้วหนีบโพรบให้มั่น', fx: 'ring', w: 'แหวนที่พาดคร่อมราง 12 V กับ GND กลายเป็นทางลัด และร้อนได้ถึงราว 40 W ที่นิ้ว'},
  {t: 'ล็อกเบรกเกอร์ของ PSU A แล้ว แต่ไฟสถานะของเครื่องยังติดอยู่', a: 1, first: 'นับทางเข้าไฟให้ครบ แล้วตัดและล็อก PSU B ด้วย', fx: 'psub', w: 'เครื่องนี้มี PSU สองตัว จึงรับไฟได้สองทาง ถ้าล็อกแค่ฝั่ง A เครื่องก็ยังมีไฟ'},
  {t: 'PSU รอซ่อมมาสิบนาทีแล้ว และกำลังจะเปิดฝาจับข้างใน', a: 2, fx: 'cap', w: 'ถ้า bleeder ขาด ตัวเก็บประจุยังค้างไฟได้กว่า 300 V มือใหม่ไม่ควรเปิด PSU และการคายประจุต้องให้คนที่ได้รับมอบหมายทำ'},
  {t: 'โพรบลื่นจนมีประกายไฟและเสียงเป๊าะ', a: 2, fx: 'spark', w: 'ให้ปิดไฟ ถ่ายภาพ บันทึก และแจ้งหัวหน้า ห้ามเปิดไฟใหม่เพื่อลองดู เพราะอาจไหม้ซ้ำ'},
  {t: 'พี่บอกว่ากด E-stop ไว้แล้ว ให้เริ่มงานในเครื่องได้เลย', a: 1, first: 'ทำ LOTO ให้ครบ เพราะ E-stop ไม่ได้ตัดทุกทางและไม่มีล็อก', fx: 'estop', w: 'E-stop ไม่ได้แทน LOTO เพราะไม่ได้ตัดไฟทุกทางและไม่มีกุญแจล็อก'},
  {t: 'Hi-pot ทดสอบเสร็จแล้ว และอยากเปิดประตูกรงทันที', a: 1, first: 'รอให้เครื่องแจ้งว่าคายประจุแล้วจึงเปิดประตู', fx: 'hipot', w: 'ชิ้นงานยังมีแรงดันค้างจากการทดสอบ ต้องรอให้เครื่องแจ้งว่าคายประจุแล้ว'},
  {t: 'ล็อกและติดป้ายครบทุกทางแล้ว วัดแบบ live-dead-live ได้ 230 V, 0.0 V และ 230 V', a: 0, fx: 'ldl', w: 'ตัดไฟครบ ล็อกครบ และการวัดครั้งที่หนึ่งกับครั้งที่สามพิสูจน์ว่ามิเตอร์ยังใช้ได้ จึงทำงานต่อได้'},
  {t: 'เพื่อนโดนไฟดูดและมือยังติดอยู่กับเครื่อง', a: 1, first: 'ห้ามแตะตัวเขา แล้วตัดไฟด้วย E-stop หรือเบรกเกอร์ก่อน', fx: 'rescue', w: 'ถ้าดึงตัวเขาตอนไฟยังไม่ตัด กระแสจะผ่านเราด้วย ลำดับคือห้ามแตะตัว ตัดไฟ โทร 1669 และ CPR หรือ AED ถ้าเขาไม่หายใจ'},
  {t: 'ไขควงที่จะใช้มีด้ามแตกและฉนวนปริ', a: 2, fx: 'tool', w: 'สายไฟ ฉนวน หรือเครื่องมือที่ชำรุด เป็นเหตุให้ต้องหยุดและแจ้งหัวหน้า'}
];

/* ---------- maths ---------- */
const energy = (C, V) => .5 * C * 1e-6 * V * V;
const vcap = t => S.V * Math.exp(-t / (S.bleed ? TAU_OK : TAU_BAD));

/* ---------- scene helpers ---------- */
const hl = (api, sel) => { api.qa('.x4-hl').forEach(e => e.classList.remove('on')); if (sel) api.qa(sel).forEach(e => e.classList.add('on')); };
const zone = (api, z) => api.qa('.x4-z').forEach(e => e.classList.toggle('on', e.dataset.z === String(z)));
const show = (api, id, v) => { const e = api.q('#' + id); if (e) e.style.opacity = v ? 1 : 0; };
const capTxt = (api, v) => { api.q('#x4-cv').textContent = `${Math.round(v)} V`; api.q('#x4-cv').classList.toggle('hot', v > 60); };
const meter = (api, t) => { api.q('#x4-mv').textContent = t; };
function setBreakers(api, a, b) {
  api.q('#x4-bkA').setAttribute('transform', a ? '' : 'translate(0,9)');
  api.q('#x4-bkB').setAttribute('transform', b ? '' : 'translate(0,9)');
  M.ac = [a ? 1 : 0, b ? 1 : 0];
}
function sceneReset(api) {
  api.chip(null); hl(api); zone(api, 0);
  ['x4-lkA', 'x4-lkB', 'x4-lkX', 'x4-ringg', 'x4-smoke', 'x4-spark', 'x4-dooro', 'x4-unplug', 'x4-jolt', 'x4-crack'].forEach(i => show(api, i, 0));
  show(api, 'x4-doorc', 1); show(api, 'x4-plug', 1);
  api.q('#x4-ringg').setAttribute('transform', 'translate(0,-80)');
  setBreakers(api, 1, 1); api.q('#x4-led').classList.add('on'); capTxt(api, 390); meter(api, '0.0');
  api.q('#x4-glow').style.opacity = 0;
  stateReset(api);
}
let nlog = 0;
const LOG = (api, cells) => api.log([++nlog, ...cells]);
const logReset = (api, empty) => { nlog = 0; api.cardB('บันทึก', 'อัปเดตพร้อมภาพ', api.logTable(['#', 'สิ่งที่เกิดขึ้น', 'ค่าหรือผล'], empty)); };
async function puff(api, ms) { // smoke rising over the board
  const cs = api.qa('#x4-smoke circle'), [x0, y0] = I.P(4.5, 3, 1.6);
  await api.tween(ms, (e, k) => cs.forEach((c, i) => { const p = (k * 3 + i / cs.length) % 1; c.setAttribute('cx', (x0 + Math.sin(p * 6 + i) * 10).toFixed(1)); c.setAttribute('cy', (y0 - p * 90).toFixed(1)); c.setAttribute('r', (5 + p * 12).toFixed(1)); c.style.opacity = (1 - p) * .7; }));
}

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
let PA = {}; // screen paths, filled in draw()
// live state the frame loop draws from
const M = {ac: [1, 1], bus: 1, short: 0, hover: 0, arc: 0, smoke: 0, body: 0, mA: 0, cap: null, capMeter: false, ph: 0, zcyc: false};
function capRun(v0, tau, simPerSec, end) { M.cap = {v0, tau, rate: simPerSec, sim: 0, end, v: v0}; }
const dotsOn = (api, id, on) => { const g = api.q(id); if (g) g.style.opacity = on ? 1 : 0; return g; };
function place(api, id, path, s0, gap) { const g = api.q(id); [...g.children].forEach((c, i) => api.at(c, path.at(s0 + i * gap))); }
function tick(api, t, dt) {
  M.ph += dt;
  // mains: charges rock back and forth on each live cord (AC)
  ['A', 'B'].forEach((w, j) => {
    const live = M.ac[j] && !(j === 0 && S.unplugged);
    if (dotsOn(api, '#x4-ac' + w, live) && live) { const p = PA['cord' + w]; place(api, '#x4-ac' + w, p, p.L * .06 * Math.sin(t * 7) + p.L * .1, p.L * .17); }
  });
  // board: DC charges stream along the 54 V and 12 V bars, faster when shorted
  if (dotsOn(api, '#x4-dc', M.bus)) { const p = PA.bus; place(api, '#x4-dc', p, t * (M.short ? 260 : 70), p.L / 10); }
  if (dotsOn(api, '#x4-sh', M.short)) { const p = PA.short; place(api, '#x4-sh', p, t * 120, p.L / 4); }
  // capacitor: voltage decays through the bleeder while time runs
  if (M.cap) {
    const c = M.cap; if (c.sim < c.end) c.sim = Math.min(c.end, c.sim + dt * c.rate);
    c.v = c.v0 * Math.exp(-c.sim / c.tau); capTxt(api, c.v); capBar(api, c.v);
    api.q('#x4-clk').textContent = c.end > 0 ? `ผ่านไป ${Math.floor(c.sim / 60)} นาที` : '';
    if (M.capMeter) meter(api, c.v.toFixed(1));
    const flow = !S.brokeBleed && c.sim < c.end && c.v > 5;
    if (dotsOn(api, '#x4-bd', flow) && flow) place(api, '#x4-bd', PA.bleed, t * (20 + c.v / 6), PA.bleed.L / 4);
  } else dotsOn(api, '#x4-bd', 0);
  // the person: current path through the chest, heart pulses
  if (dotsOn(api, '#x4-bdy', M.body) && M.body) { const p = M.body === 2 ? PA.hf : PA.hh; place(api, '#x4-bdy', p, t * (25 + Math.min(200, M.mA * 4)), p.L / 6); }
  api.q('#x4-heart').setAttribute('r', (5 + (M.body ? 2.5 * Math.abs(Math.sin(t * (4 + Math.min(10, M.mA / 6)))) : 0)).toFixed(1));
  // ring hovering, arc flicker, glow, smoke
  if (M.hover) api.q('#x4-ringg').setAttribute('transform', `translate(0,${(-80 + 6 * Math.sin(t * 3)).toFixed(1)})`);
  if (M.arc) api.q('#x4-spark').style.opacity = Math.sin(t * 41) * Math.sin(t * 17) > -.2 ? 1 : .15;
  if (M.short) api.q('#x4-glow').style.opacity = (.55 + .3 * Math.sin(t * 13)).toFixed(2);
  if (M.cspark) api.q('#x4-cspark').style.opacity = Math.sin(t * 33) > 0 ? 1 : 0;
  if (M.smoke) { const cs = api.qa('#x4-smoke circle'), [x0, y0] = I.P(4.5, 3, 1.6); cs.forEach((c, i) => { const p = (t * .5 + i / cs.length) % 1; c.setAttribute('cx', (x0 + Math.sin(p * 6 + i) * 10).toFixed(1)); c.setAttribute('cy', (y0 - p * 90).toFixed(1)); c.setAttribute('r', (5 + p * 12).toFixed(1)); c.style.opacity = ((1 - p) * .7).toFixed(2); }); }
  // zones: marching outline; the highlight breathes
  api.qa('.x4-z.on').forEach(e => { e.style.strokeDashoffset = (-t * 30).toFixed(1); });
  if (M.zcyc) zone(api, 1 + Math.floor(t * 1.2) % 3);
  api.qa('.x4-hl.on').forEach(e => { e.style.strokeOpacity = (.5 + .5 * Math.sin(t * 6)).toFixed(2); });
  api.q('#x4-led').style.opacity = api.q('#x4-led').classList.contains('on') ? (.75 + .25 * Math.sin(t * 5)).toFixed(2) : 1;
}
function capBar(api, v) { const f = api.q('#x4-cbf'), h = 46 * Math.max(0, Math.min(1, v / 400)); f.setAttribute('height', h.toFixed(1)); f.setAttribute('y', (+f.dataset.y0 + 46 - h).toFixed(1)); f.classList.toggle('hot', v > 60); }
const say = (api, p, text, cls = '', dx = -80, dy = -70) => { const [x, y] = I.P(...p); api.pan(x); api.chip(x + dx, y + dy, text, cls); };
async function throwBk(api, w, up) { const g = api.q(w === 'A' ? '#x4-bkA' : '#x4-bkB'); await api.tween(500, e => g.setAttribute('transform', `translate(0,${(up ? 9 * (1 - e) : 9 * e).toFixed(1)})`)); M.ac[w === 'A' ? 0 : 1] = up ? 1 : 0; }
async function hangLock(api, id) { const g = api.q('#' + id); g.style.transition = 'none'; await api.tween(700, e => { g.style.opacity = e; g.setAttribute('transform', `translate(0,${(-30 * (1 - e)).toFixed(1)})`); }); g.style.transition = ''; }
// live-dead-live probes from the bench meter
const PT = {};
function probeDraw(api) {
  ['r', 'b'].forEach(w => {
    const p = PT[w], j = PT['j' + w], top = [p[0] + 10, p[1] - 34];
    api.at('#x4-p' + w, p);
    api.q('#x4-l' + w).setAttribute('d', `M${j[0].toFixed(1)},${j[1].toFixed(1)} Q${((j[0] + top[0]) / 2).toFixed(1)},${(Math.max(j[1], top[1]) + 60).toFixed(1)} ${top[0].toFixed(1)},${top[1].toFixed(1)}`);
  });
}
async function probeTo(api, w, key, ms = 900) { const a = PT[w].slice(), b = PT[key]; await api.tween(ms, e => { PT[w] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 40]; probeDraw(api); }); PT[w] = b.slice(); probeDraw(api); }
function probesShow(api, on) { ['#x4-pr', '#x4-pb', '#x4-lr', '#x4-lb'].forEach(s => { api.q(s).style.opacity = on ? 1 : 0; }); }
function stateReset(api) {
  Object.assign(M, {ac: [1, 1], bus: 1, short: 0, hover: 0, arc: 0, smoke: 0, body: 0, mA: 0, cap: null, capMeter: false, cspark: 0, zcyc: false});
  S.unplugged = false; S.brokeBleed = false;
  ['#x4-man', '#x4-bldx', '#x4-cspark', '#x4-cbar'].forEach(s => { api.q(s).style.opacity = 0; });
  api.q('#x4-clk').textContent = ''; api.q('#x4-ma').textContent = '';
  api.q('#x4-edome').setAttribute('transform', '');
  PT.r = PT.restR.slice(); PT.b = PT.restB.slice(); probeDraw(api); probesShow(api, 0);
  ['x4-lkA', 'x4-lkB', 'x4-lkX'].forEach(i => api.q('#' + i).setAttribute('transform', ''));
}
const P_CAP = [-2.5, 1.4, 3], P_RAIL = [2.8, 4.95, 1.3], P_BK = [-10.4, 1.6, 3.4], P_MET = [2.7, 10.95, .7], P_MAN = [-8.6, 10.6, 3], P_ES = [-7.2, 6.6, 1];
const SEG = [
  [ // 1: three zones
    async api => { M.zcyc = true; say(api, [2, 3, 1.3], 'ไฟในสวิตช์ทำร้ายเราได้สามแบบ', '', -100, -90); },
    async api => { M.zcyc = false; zone(api, 1); hl(api, '#x4-hcap'); say(api, [-6, 2, 3], 'โซนแรก ไฟบ้าน 230 V และตัวเก็บประจุค้างราว 400 V', 'bad', -100, -70); LOG(api, ['โซนไฟบ้าน', 'ดูดคนได้']); },
    async api => {
      zone(api, 0); hl(api); api.q('#x4-man').style.opacity = 1; M.body = 1; M.mA = 10;
      say(api, P_MAN, 'กระแสวิ่งจากมือถึงมือ ผ่านหน้าอก อันตรายที่สุด', 'bad', 20, -40);
      await api.sleep(2600); M.body = 2; say(api, P_MAN, 'มือถึงเท้าก็ผ่านหน้าอกเหมือนกัน', 'bad', 20, -40);
    },
    async api => {
      M.body = 1;
      for (const [m, t, c] of [[1, '1 mA เริ่มรู้สึก', 'may'], [6, '6–30 mA ปล่อยมือไม่ได้', 'bad'], [30, '30 mA ยังปล่อยมือไม่ได้', 'bad'], [50, '50 mA ขึ้นไป หยุดหายใจได้', 'bad']]) {
        const m0 = M.mA; await api.tween(500, e => { M.mA = m0 + (m - m0) * e; api.q('#x4-ma').textContent = `${M.mA < 10 ? M.mA.toFixed(1) : M.mA.toFixed(0)} mA ผ่านตัว`; });
        say(api, P_MAN, t, c, 20, -40); await api.sleep(900);
      }
    },
    async api => {
      S.idry = .3; S.wet = false; cardBody(api); M.mA = .3; api.q('#x4-ma').textContent = '0.30 mA ผิวแห้ง'; say(api, P_MAN, 'ผิวแห้ง 0.3 mA (ตัวอย่าง)', '', 20, -40);
      await api.sleep(1400); S.wet = true; cardBody(api);
      await api.tween(900, e => { M.mA = .3 + 29.7 * e; api.q('#x4-ma').textContent = `${M.mA.toFixed(M.mA < 10 ? 1 : 0)} mA ผิวเปียก`; });
      say(api, P_MAN, 'ผิวเปียกหรือมีแผล กระแสเพิ่มราว 100 เท่า', 'bad', 20, -40); LOG(api, ['ผิวเปียก 0.3 × 100', '<b class="x4-hot">30 mA</b>']);
    },
    async api => { M.body = 0; api.q('#x4-man').style.opacity = 0; zone(api, 2); hl(api, '#x4-hrail'); say(api, [4, 4.5, 1.3], 'โซนที่สอง ราง 54 V และ 12 V ถ้าลัดแล้วไหม้', 'may', -100, -80); LOG(api, ['โซนรางไฟบนบอร์ด', 'ลัดแล้วไหม้']); },
    async api => { zone(api, 3); hl(api, '#x4-hboard'); say(api, [5, 2.9, 1.6], 'โซนที่สาม ชิป 0.8 V แต่กินกระแสหลายร้อย A', '', -100, -80); LOG(api, ['โซนชิป', 'กระแสเผานิ้ว']); },
    async api => { zone(api, 0); hl(api, '#x4-hcord'); S.wet = false; cardBody(api); say(api, [-6, 3, 1], 'ฟิวส์หลายแอมแปร์ไม่ได้กันคน มือใหม่ไม่วัดไฟบ้านเอง', 'bad', -100, -70); }
  ],
  [ // 2: stored charge
    async api => { capRun(390, TAU_OK, 0, 0); api.q('#x4-cbar').style.opacity = 1; hl(api, '#x4-hcord'); say(api, [-6, 1.2, .3], 'ถอดปลั๊กแล้ว ปลอดภัยจริงไหม', 'may', -80, -70); },
    async api => { hl(api, '#x4-hcap'); say(api, P_CAP, 'bulk capacitor เก็บไฟไว้คล้ายแบตเตอรี่ ราว 390–400 V', 'bad', 30, -60); },
    async api => {
      const g = api.q('#x4-plug'); g.style.transition = 'none';
      await api.tween(900, e => { g.setAttribute('transform', `translate(${(-40 * e).toFixed(1)},${(-12 * e).toFixed(1)})`); g.style.opacity = 1 - e; });
      g.setAttribute('transform', ''); g.style.transition = ''; show(api, 'x4-unplug', 1); S.unplugged = true;
      hl(api, '#x4-hcap'); say(api, P_CAP, 'เพิ่งถอดปลั๊ก ตัวเลขยังอยู่ที่ 390 V', 'bad', 30, -60); LOG(api, ['ถอดปลั๊ก PSU A', '<b>390 V</b>']);
    },
    async api => {
      S.bleed = true; S.brokeBleed = false; capRun(390, TAU_OK, 60, 180); hl(api, '#x4-hbld');
      say(api, P_CAP, 'bleeder ค่อย ๆ คายไฟออก ตัวเลขลดลงเรื่อย ๆ', '', 30, -60);
      await api.sleep(3200); LOG(api, ['bleeder ปกติ ผ่านไป 3 นาที', `<b>${Math.round(vcap(180))} V</b>`]);
    },
    async api => {
      S.bleed = false; S.brokeBleed = true; api.q('#x4-bldx').style.opacity = 1; capRun(390, TAU_BAD, 150, 600); S.tmin = 10; cardCap(api);
      say(api, P_CAP, 'bleeder ขาด ผ่านไป 10 นาทียังเหลือกว่า 300 V', 'bad', 30, -60);
      await api.sleep(4200); LOG(api, ['bleeder ขาด ผ่านไป 10 นาที', `<b class="x4-hot">${Math.round(vcap(600))} V</b>`]);
    },
    async api => { M.cspark = 1; say(api, P_CAP, `½ × 1,000 µF × 390 × 390 ≈ ${energy(1000, 390).toFixed(0)} J พอให้เกิดประกายไฟ`, 'bad', 30, -60); LOG(api, ['½ × 1,000 µF × 390 × 390', `<b>${energy(1000, 390).toFixed(0)} J</b>`]); await api.sleep(2600); M.cspark = 0; api.q('#x4-cspark').style.opacity = 0; },
    async api => { hl(api, '#x4-hsd'); say(api, [7.5, 11.2, .3], 'ห้ามเอาไขควงลัดขั้ว ให้คนที่ได้รับมอบหมายคายประจุ', 'bad', -120, -70); },
    async api => { hl(api, '#x4-hmet'); M.capMeter = true; say(api, P_MET, 'รอเฉย ๆ ไม่พอ ต้องวัดก่อนแตะทุกครั้ง', '', -60, -60); }
  ],
  [ // 3: low voltage, high current
    async api => { hl(api, '#x4-hrail'); say(api, P_RAIL, '12 V ไม่ดูดคน แต่ไม่ได้แปลว่าปลอดภัย', '', -140, -100); },
    async api => { hl(api, '#x4-hcord'); M.bus = 1; say(api, [-2, 5.4, 2.1], 'PSU 3,000 W ÷ 12 V ≈ 250 A', '', -60, -70); LOG(api, ['PSU 3,000 W ที่ 12 V', '<b>250 A</b>']); },
    async api => { hl(api, '#x4-hsd, #x4-hrail'); show(api, 'x4-ringg', 1); M.hover = 1; say(api, P_RAIL, 'แหวน นาฬิกา ไขควง ปลายโพรบ แทบไม่มีความต้านทาน', 'may', -140, -100); },
    async api => {
      hl(api, '#x4-hrail'); M.hover = 0; const g = api.q('#x4-ringg');
      await api.tween(900, e => g.setAttribute('transform', `translate(0,${(-74 * (1 - e * e)).toFixed(1)})`));
      M.short = 1; M.arc = 1; show(api, 'x4-spark', 1);
      say(api, P_RAIL, 'แหวนพาด 12 V กับ GND กลายเป็นทางลัด 200 A', 'bad', -140, -100); LOG(api, ['แหวนพาดราง 12 V กับ GND', '<b class="x4-hot">200 A</b>']);
      await api.sleep(900); M.arc = 0; show(api, 'x4-spark', 0);
    },
    async api => { say(api, P_RAIL, '200 × 200 × 0.001 Ω = 40 W ร้อนเท่าหัวแร้งหนึ่งตัว', 'bad', -140, -100); LOG(api, ['200 × 200 × 0.001 Ω', '<b class="x4-hot">40 W</b>']); },
    async api => { M.arc = 1; show(api, 'x4-spark', 1); say(api, P_RAIL, 'ไฟตรงไม่ผ่านศูนย์โวลต์ ประกายไฟจึงดับยาก', 'bad', -140, -100); await api.sleep(2600); M.arc = 0; show(api, 'x4-spark', 0); },
    async api => {
      M.short = 0; api.q('#x4-glow').style.opacity = 0; const g = api.q('#x4-ringg');
      await api.tween(900, e => { g.setAttribute('transform', `translate(0,${(-80 * e).toFixed(1)})`); g.style.opacity = 1 - e; });
      g.style.opacity = ''; show(api, 'x4-ringg', 0);
      say(api, P_RAIL, 'ถอดแหวนและนาฬิกา หนีบโพรบให้มั่น ตั้ง current limit', '', -140, -100);
    },
    async api => { hl(api, '#x4-hrail'); say(api, P_RAIL, 'แรงดันต่ำ กระแสสูง ก็ไหม้ได้', 'may', -140, -100); }
  ],
  [ // 4: LOTO
    async api => { S.loto = 0; cardLoto(api); hl(api, '#x4-hbk'); say(api, P_BK, 'LOTO คือ ตัดไฟ ล็อก และติดป้าย', '', 40, 30); },
    async api => {
      hl(api, '#x4-hcord'); say(api, [-6, 3, 1], 'ขั้นที่ 1: นับได้สองทาง คือ PSU A และ PSU B', '', -100, -70);
      await api.sleep(1400); await throwBk(api, 'A', 0); hl(api, '#x4-hbk');
      say(api, [8.5, 7.2, .6], 'ตัดแค่ A ไฟสถานะยังติด เพราะ B ยังจ่าย', 'may', -200, -50); await api.sleep(1800); await throwBk(api, 'A', 1);
      S.loto = 1; cardLoto(api); LOG(api, ['ขั้นที่ 1 นับทางเข้าไฟ', api.res('ทำแล้ว', 'ok')]);
    },
    async api => {
      api.q('#x4-led').classList.remove('on'); say(api, [8.5, 7.2, .6], 'ขั้นที่ 2: ปิดเครื่อง ไฟสถานะดับ', '', -200, -50);
      S.loto = 2; cardLoto(api); LOG(api, ['ขั้นที่ 2 ปิดเครื่อง', api.res('ทำแล้ว', 'ok')]); await api.sleep(1300);
      hl(api, '#x4-hbk'); say(api, P_BK, 'ขั้นที่ 3: โยกเบรกเกอร์ลงทั้งสองตัว', '', 40, 30);
      await throwBk(api, 'A', 0); await throwBk(api, 'B', 0); S.loto = 3; cardLoto(api); LOG(api, ['ขั้นที่ 3 ตัดไฟทุกทาง', api.res('ทำแล้ว', 'ok')]);
    },
    async api => {
      hl(api, '#x4-hbk'); say(api, P_BK, 'ขั้นที่ 4: คล้องกุญแจและป้าย DANGER ทั้งสองตัว', '', 40, 30);
      await hangLock(api, 'x4-lkA'); await hangLock(api, 'x4-lkB'); S.loto = 4; cardLoto(api); LOG(api, ['ขั้นที่ 4 ล็อกและติดป้าย', api.res('ทำแล้ว', 'ok')]);
      await api.sleep(600); say(api, P_BK, 'ล็อกของใคร คนนั้นเป็นคนปลด', 'may', 40, 30);
    },
    async api => {
      hl(api, '#x4-hcap'); api.q('#x4-cbar').style.opacity = 1; capRun(390, 25, 60, 200);
      say(api, P_CAP, 'ขั้นที่ 5: ปล่อยไฟค้างในตัวเก็บประจุ', '', 30, -60);
      await api.sleep(2500); S.loto = 5; cardLoto(api); LOG(api, ['ขั้นที่ 5 ปล่อยไฟค้าง', api.res('ทำแล้ว', 'ok')]);
    },
    async api => {
      hl(api, '#x4-hmet'); probesShow(api, 1); probeDraw(api);
      for (const [key, v, n] of [['live', '230', 'จุดที่มีไฟ'], ['dead', '0.0', 'จุดที่จะทำงาน'], ['live', '230', 'จุดที่มีไฟอีกครั้ง']]) {
        await probeTo(api, 'r', key, 1000); meter(api, v); { const [x, y] = PT[key]; api.pan(x); api.chip(x + 20, y + (key === 'live' ? 30 : -40), `วัด${n} ได้ ${v} V`, v === '0.0' ? '' : 'may'); } LOG(api, [`วัด${n}`, `<b>${v} V</b>`]); await api.sleep(900);
      }
      S.loto = 6; cardLoto(api); LOG(api, ['ขั้นที่ 6 วัดยืนยัน', api.res('ทำแล้ว', 'ok')]);
    },
    async api => { hl(api, '#x4-hmet'); say(api, P_MET, 'ครั้งที่ 1 กับ 3 พิสูจน์ว่ามิเตอร์ยังใช้ได้', '', -60, -60); await probeTo(api, 'r', 'restR', 900); probesShow(api, 0); },
    async api => {
      hl(api, '#x4-hes'); const d = api.q('#x4-edome');
      await api.tween(400, e => d.setAttribute('transform', `translate(0,${(5 * e).toFixed(1)})`));
      say(api, P_ES, 'E-stop ไม่ได้แทน LOTO เพราะไม่ได้ตัดทุกทางและไม่มีล็อก', 'bad', -40, -70);
      await api.sleep(1500); await api.tween(400, e => d.setAttribute('transform', `translate(0,${(5 * (1 - e)).toFixed(1)})`));
    }
  ]
];
const LABSEG = [
  async api => { hl(api, '#x4-hbk'); say(api, P_BK, 'สถานการณ์จริงหน้าโต๊ะทดสอบ', '', 40, 30); },
  async api => { hl(api); say(api, [2, 3, 1.3], 'อ่านการ์ด แล้วเลือกหนึ่งข้อ', '', -100, -90); },
  async api => { hl(api, '#x4-hboard, #x4-hhp, #x4-hbk'); say(api, [6, 4, 1.3], 'ภาพจะชี้ส่วนที่เกี่ยวข้อง', '', -100, -90); },
  async api => { hl(api); say(api, [2, 3, 1.3], 'ไม่แน่ใจ ให้หยุดแล้วถาม', 'may', -100, -90); },
  async api => { hl(api); api.chip(null); }
];

/* ---------- step cards ---------- */
function cardBody(api) {
  const i = S.idry * (S.wet ? 100 : 1), [rn, rc] = RUNG(i), pos = v => Math.min(100, Math.log10(Math.max(v, .1) / .1) / 3 * 100);
  api.cardA('กระแสผ่านตัว', 'ค่าคร่าว ๆ จาก NIOSH', `<label class="x4-sl">กระแสตอนผิวแห้ง (ตัวอย่าง) <input id="x4i" type="range" min="0.05" max="1" step="0.05" value="${S.idry}"> <b>${S.idry.toFixed(2)} mA</b></label>
   <div class="defs" style="padding-top:0"><button data-w="0" aria-pressed="${!S.wet}">ผิวแห้ง</button><button data-w="1" aria-pressed="${S.wet}">ผิวเปียกหรือมีแผล</button></div>
   <div class="x4-lad"><u class="y" style="left:${pos(1)}%"></u><u class="r" style="left:${pos(6)}%"></u><i style="left:${pos(1)}%"></i><i style="left:${pos(6)}%"></i><i style="left:${pos(30)}%"></i><i style="left:${pos(50)}%"></i><b style="left:${pos(i)}%"></b>
   <span style="left:${pos(1)}%">1</span><span style="left:${pos(6)}%">6</span><span style="left:${pos(30)}%">30</span><span style="left:${pos(50)}%">50 mA</span></div>
   <div class="x4-big">${i < 10 ? i.toFixed(2) : i.toFixed(0)} <small>mA ผ่านตัว</small> ${api.res(rn, rc)}</div>
   <p class="defnote">${S.wet ? `ผิวเปียกหรือมีแผลทำให้ความต้านทานลดลงราว 100 เท่า กระแสจึงเพิ่มจาก ${S.idry.toFixed(2)} เป็น <b>${i.toFixed(0)} mA</b>` : 'ลองกดผิวเปียก แล้วดูว่ากระแสเดิมเพิ่มขึ้นเท่าไร'}<br>1 mA เริ่มรู้สึก 6–30 mA ปล่อยมือไม่ได้ และตั้งแต่ 50 mA หยุดหายใจได้</p>`);
  api.A.oninput = e => { if (e.target.id === 'x4i') { S.idry = +e.target.value; cardBody(api); document.getElementById('x4i').focus(); } };
  api.A.onclick = e => { const b = e.target.closest('[data-w]'); if (b) { S.wet = b.dataset.w === '1'; cardBody(api); } };
}
function curve() {
  const W = 300, H = 90, pts = [];
  for (let m = 0; m <= 60; m++) pts.push(`${(m / 60 * W).toFixed(1)},${(H - vcap(m * 60) / 400 * H).toFixed(1)}`);
  const x = S.tmin / 60 * W, y = H - vcap(S.tmin * 60) / 400 * H;
  return `<svg class="x4-cv" viewBox="-30 -8 ${W + 40} ${H + 26}"><line x1="0" y1="${H}" x2="${W}" y2="${H}"/><line x1="0" y1="0" x2="0" y2="${H}"/><line class="t" x1="0" y1="${(H - 60 / 400 * H).toFixed(1)}" x2="${W}" y2="${(H - 60 / 400 * H).toFixed(1)}"/><polyline points="${pts.join(' ')}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/><text x="-4" y="4" text-anchor="end">400 V</text><text x="-4" y="${H}" text-anchor="end">0</text><text x="${W}" y="${H + 16}" text-anchor="end">60 นาที</text><text x="${W}" y="${(H - 60 / 400 * H - 4).toFixed(1)}" text-anchor="end">60 V</text></svg>`;
}
function cardCap(api) {
  const e = energy(S.C, S.V), v = vcap(S.tmin * 60);
  api.cardA('ตัวเก็บประจุใน PSU', 'คำนวณจริง', `<label class="x4-sl">C <input id="x4c" type="range" min="100" max="2000" step="100" value="${S.C}"> <b>${S.C} µF</b></label>
   <label class="x4-sl">V <input id="x4v" type="range" min="50" max="400" step="10" value="${S.V}"> <b>${S.V} V</b></label>
   <div class="x4-big">${e.toFixed(0)} <small>J</small></div>
   <p class="defnote">½ × ${S.C} µF × ${S.V} × ${S.V} = <b>${e.toFixed(1)} J</b> ถ้าแรงดันเพิ่มเป็น 2 เท่า พลังงานจะเพิ่มเป็น 4 เท่า</p>
   <div class="defs" style="padding-top:0"><button data-b="1" aria-pressed="${S.bleed}">bleeder ปกติ</button><button data-b="0" aria-pressed="${!S.bleed}">bleeder ขาด</button></div>
   <label class="x4-sl">ถอดปลั๊กมาแล้ว <input id="x4t" type="range" min="0" max="60" step="1" value="${S.tmin}"> <b>${S.tmin} นาที</b></label>
   ${curve()}<p class="defnote">หลังถอดปลั๊ก ${S.tmin} นาที ตัวเก็บประจุยังเหลือ <b>${v.toFixed(0)} V</b> ${v > 60 ? api.res('ยังอันตราย', 'bad') : api.res('ต่ำแล้ว แต่ยังต้องวัด', 'may')}<br>ค่าเวลาคายประจุในกราฟเป็นตัวอย่าง ของจริงต้องวัดทุกครั้ง</p>`);
  api.A.oninput = e => { const id = e.target.id; if (!['x4c', 'x4v', 'x4t'].includes(id)) return; S[{x4c: 'C', x4v: 'V', x4t: 'tmin'}[id]] = +e.target.value; capTxt(api, vcap(S.tmin * 60)); cardCap(api); document.getElementById(id).focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-b]'); if (b) { S.bleed = b.dataset.b === '1'; capTxt(api, vcap(S.tmin * 60)); cardCap(api); } };
}
function cardRing(api) {
  const p = S.ring * S.ring * .001, ia = S.psuW / 12;
  api.cardA('ไฟต่ำแต่กระแสสูง', 'คำนวณจริง', `<label class="x4-sl">PSU <input id="x4w" type="range" min="500" max="3000" step="100" value="${S.psuW}"> <b>${S.psuW} W</b></label>
   <p class="defnote">ที่ 12 V จ่ายได้ ${S.psuW} ÷ 12 = <b>${ia.toFixed(0)} A</b></p>
   <label class="x4-sl">กระแสผ่านแหวน <input id="x4r" type="range" min="0" max="300" step="10" value="${S.ring}"> <b>${S.ring} A</b></label>
   <div class="x4-big">${p.toFixed(1)} <small>W ที่นิ้ว</small></div>
   <p class="defnote">${S.ring} × ${S.ring} × 0.001 Ω = <b>${p.toFixed(1)} W</b> (ตัวเลขสมมติ) ถ้ากระแสเพิ่ม 2 เท่า ความร้อนจะเพิ่ม 4 เท่าเป็น ${(p * 4).toFixed(0)} W</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x4w' && id !== 'x4r') return; S[id === 'x4w' ? 'psuW' : 'ring'] = +e.target.value; api.q('#x4-glow').style.opacity = Math.min(.9, S.ring * S.ring * .001 / 60).toFixed(2); cardRing(api); document.getElementById(id).focus(); };
}
function lotoScene(api) {
  const n = S.loto;
  hl(api, n === 0 ? '#x4-hcord' : null);
  api.q('#x4-led').classList.toggle('on', n < 2);
  setBreakers(api, n < 3, n < 3);
  show(api, 'x4-lkA', n >= 4); show(api, 'x4-lkB', n >= 4);
  capTxt(api, n >= 5 ? 0 : 390);
}
function cardLoto(api) {
  api.cardA('LOTO หกขั้น', 'กดตามลำดับ', `<div class="x4-loto">${LOTO.map((t, i) => `<button data-l="${i}" class="${i < S.loto ? 'done' : ''}"><i>${i < S.loto ? '✓' : i + 1}</i>${t}</button>`).join('')}</div>
   <p class="defnote">${S.lotoMsg || (S.loto >= 6 ? '<b>ครบหกขั้นแล้ว</b> วัดยืนยันได้ 230 V, 0.0 V และ 230 V จึงเริ่มงานได้' : `ขั้นถัดไปคือ <b>${LOTO[S.loto]}</b>`)}<br>ขั้นจริงของไลน์ให้ถามพี่ที่หน้างาน</p>
   <div class="defs" style="padding-top:0"><button data-reset="1">เริ่มใหม่</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-l],[data-reset]'); if (!b) return;
    if (b.dataset.reset) { S.loto = 0; S.lotoMsg = ''; }
    else {
      const i = +b.dataset.l;
      if (i === S.loto) { S.loto++; S.lotoMsg = ''; LOG(api, [`ขั้นที่ ${i + 1} ${LOTO[i]}`, api.res('ทำแล้ว', 'ok')]); if (S.loto === 6) meter(api, '0.0'); }
      else if (i > S.loto) { S.lotoMsg = `<b class="x4-hot">ยังข้ามไม่ได้</b> ต้องทำขั้น "${LOTO[S.loto]}" ก่อน ${i === 5 ? 'ถ้าวัดก่อนตัดไฟและล็อกครบ ผลที่ได้ยังไม่ปลอดภัย' : ''}`; LOG(api, [`กดข้ามไปขั้น ${i + 1}`, api.res('ผิดลำดับ', 'bad')]); }
    }
    lotoScene(api); cardLoto(api);
  };
}
const CARDS = [cardBody, cardCap, cardRing, cardLoto];

/* ---------- lab: stop or proceed ---------- */
function labCard(api) {
  const s = SCN[S.sc];
  api.cardA(`สถานการณ์ที่ ${S.order.length || 1}`, 'อ่านแล้วเลือกหนึ่งข้อ', `<div class="x4-sc">${E(s.t)}</div>
   <div class="x4-ans">${ANS.map((a, i) => `<button data-a="${i}" class="${S.ans != null ? (i === s.a ? 'right' : i === S.ans ? 'wrong' : '') : ''}">${a}</button>`).join('')}</div>
   ${S.ans != null ? `<p class="defnote">${S.ans === s.a ? '<b>ถูกต้อง</b>' : '<b class="x4-hot">ยังไม่ใช่</b>'} ${s.first ? `ต้องทำก่อนคือ <b>${E(s.first)}</b> ` : ''}${E(s.w)}</p>` : '<p class="defnote">กดปุ่ม สถานการณ์ถัดไป เพื่อเปลี่ยนข้อ</p>'}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || S.ans != null) return;
    S.ans = +b.dataset.a; const ok = S.ans === s.a;
    LOG(api, [E(s.t), api.res(ok ? 'ถูก' : 'ผิด', ok ? 'ok' : 'bad')]);
    labCard(api); api.side(labSide(api));
  };
}
function labSide(api) {
  const s = SCN[S.sc];
  return `<div class="blk stepc"><h3><i>!</i>หยุด หรือทำต่อ</h3><p>อ่านสถานการณ์ แล้วเลือกว่า<b>ทำต่อได้</b> <b>ต้องทำบางอย่างก่อน</b> หรือ<b>หยุดแล้วเรียกหัวหน้า</b> ถ้าไม่แน่ใจ ให้หยุดแล้วถาม</p></div>
   ${S.ans != null ? `<div class="blk"><div class="x4-res ${S.ans === s.a ? 'ok' : 'bad'}"><b>คำตอบ: ${ANS[s.a]}</b><p>${s.first ? E(s.first) + ' ' : ''}${E(s.w)}</p></div></div>` : ''}
   <div class="blk miss"><h4>หยุดทันที แล้วเรียกหัวหน้า เมื่อ</h4><ul><li>ได้กลิ่นไหม้ เห็นควัน ประกายไฟ หรือได้ยินเสียงเป๊าะ</li><li>แตะโครงเครื่องแล้วรู้สึกจี๊ด เพราะสายดินอาจหลุด</li><li>interlock เสีย หรือประตูกรงปิดไม่สนิท</li><li>ไม่แน่ใจว่าตัดไฟครบ หรือเจอล็อกของคนอื่น</li><li>สายไฟ ฉนวน หรือเครื่องมือชำรุด</li></ul><p class="sample" style="margin-top:8px">โรงงานทั่วไปให้ทุกคนหยุดงานที่ไม่ปลอดภัยได้ (stop work)</p></div>`;
}
async function playScn(api) {
  const s = SCN[S.sc]; sceneReset(api);
  const at = p => I.P(...p), chip = (p, t, c) => { const [x, y] = at(p); api.pan(x); api.chip(x - 80, y - 70, t, c); };
  if (s.fx === 'smoke') { hl(api, '#x4-hboard'); chip([4.5, 3, 1.6], 'มีควันจากบอร์ด', 'bad'); show(api, 'x4-smoke', 1); await puff(api, 2600); }
  if (s.fx === 'jolt') { show(api, 'x4-jolt', 1); chip([-2, 7, 1.4], 'โครงเครื่องจี๊ด', 'bad'); await api.sleep(2000); }
  if (s.fx === 'door' || s.fx === 'hipot') { hl(api, '#x4-hhp'); show(api, 'x4-doorc', 0); show(api, 'x4-dooro', 1); chip([14, 5, 3], s.fx === 'door' ? 'ประตูกรงเปิดอยู่' : 'ทดสอบเสร็จแล้ว ชิ้นงานยังมีไฟค้าง', s.fx === 'door' ? 'bad' : 'may'); await api.sleep(2000); }
  if (s.fx === 'otherlock') { hl(api, '#x4-hbk'); show(api, 'x4-lkX', 1); chip([-10.4, 1.5, 3.4], 'ล็อกของคนอื่น', 'bad'); await api.sleep(2000); }
  if (s.fx === 'ring') { hl(api, '#x4-hrail'); show(api, 'x4-ringg', 1); const g = api.q('#x4-ringg'); await api.tween(900, e => g.setAttribute('transform', `translate(0,${(-80 * (1 - e)).toFixed(1)})`)); api.q('#x4-glow').style.opacity = .7; chip([2, 4.6, 1.5], 'แหวนพาดราง 12 V กับ GND', 'bad'); await api.sleep(1600); }
  if (s.fx === 'psub') { setBreakers(api, 0, 1); show(api, 'x4-lkA', 1); hl(api, '#x4-hcord'); chip([-6, 5, 1], 'PSU B ยังจ่ายไฟอยู่', 'may'); await api.sleep(2200); }
  if (s.fx === 'cap') { hl(api, '#x4-hcap'); show(api, 'x4-unplug', 1); show(api, 'x4-plug', 0); S.bleed = false; capTxt(api, vcap(600)); chip([-2.6, 1.2, 2.6], `ผ่านไป 10 นาที ยังเหลือ ${Math.round(vcap(600))} V`, 'bad'); S.bleed = true; await api.sleep(2200); }
  if (s.fx === 'spark') { hl(api, '#x4-hrail'); show(api, 'x4-spark', 1); chip([2, 4.6, 1.5], 'ประกายไฟ', 'bad'); await api.sleep(400); show(api, 'x4-spark', 0); await api.sleep(250); show(api, 'x4-spark', 1); await api.sleep(1400); }
  if (s.fx === 'estop') { hl(api, '#x4-hes, #x4-hcord'); chip([-6, 5, 1], 'E-stop ไม่ได้ล็อกเบรกเกอร์', 'may'); await api.sleep(2200); }
  if (s.fx === 'ldl') { setBreakers(api, 0, 0); show(api, 'x4-lkA', 1); show(api, 'x4-lkB', 1); capTxt(api, 0); api.q('#x4-led').classList.remove('on'); for (const v of ['230', '0.0', '230']) { meter(api, v); await api.sleep(800); } chip([2, 11, 1], 'live-dead-live ได้ 230, 0.0, 230'); await api.sleep(1200); }
  if (s.fx === 'rescue') { show(api, 'x4-jolt', 1); show(api, 'x4-man', 1); M.body = 1; hl(api, '#x4-hbk, #x4-hes'); chip([-10.4, 1.5, 3.4], 'ตัดไฟที่เบรกเกอร์หรือ E-stop ก่อน', 'bad'); await api.sleep(2200); }
  if (s.fx === 'tool') { show(api, 'x4-crack', 1); chip([6, 11.5, .3], 'ด้ามไขควงแตก', 'bad'); await api.sleep(2000); }
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-4',
  title: 'ความปลอดภัยที่หน้างานทดสอบ',
  sub: 'ไฟที่มองไม่เห็นมีสามแบบ คือไฟบ้านที่ดูดคน ตัวเก็บประจุที่ค้างไฟ และไฟต่ำที่จ่ายกระแสมหาศาล ถ้าไม่แน่ใจ ให้**หยุดแล้วถาม**',
  cap: 'ภาพตัวอย่างของโต๊ะทดสอบ ค่าแรงดันและเวลาคายประจุเป็นตัวอย่าง',
  alt: 'ตู้เบรกเกอร์ต่อสายไฟสองเส้นเข้า PSU สองตัวของสวิตช์ที่เปิดฝา มีกรง Hi-pot และมัลติมิเตอร์',
  view: [1040, 666],
  css: `
#scene .x4-pcb{fill:#2f8a57!important;stroke:#165c35!important}
#scene .x4-cord{fill:none;stroke:var(--ink2);stroke-width:5;stroke-linejoin:round}
#scene .x4-bus{stroke:var(--fs);stroke-width:1}
#scene .x4-b54{fill:#c27a00}#scene .x4-b12{fill:var(--r)}#scene .x4-bg{fill:#1d2433}
#scene .x4-cap{fill:#1d2433!important;stroke:#000!important}
#scene .x4-capt{fill:#3a4456;stroke:#000}
#scene #x4-cv{font:700 14px var(--mono);fill:var(--g)}#scene #x4-cv.hot{fill:var(--r)}
#scene .x4-lbl{font:600 12px var(--mono);fill:#fff;paint-order:stroke;stroke:#12301f;stroke-width:3.5px;stroke-linejoin:round}#scene .x4-sbh{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x4-lcd{fill:var(--gsoft);stroke:var(--fs);stroke-width:1}
#scene .x4-mt{font:700 17px var(--mono);fill:var(--ink)}
#scene .x4-bk{fill:#e3e8ff;stroke:var(--fs)}
#scene .x4-lock rect{fill:var(--r);stroke:#7a1d1d}#scene .x4-lock path{fill:none;stroke:#9aa3ad;stroke-width:3}#scene .x4-lock text{font:700 9px var(--sans);fill:#fff}
#scene .x4-lock.o rect{fill:#c27a00}
#scene #x4-led{fill:#555}#scene #x4-led.on{fill:var(--g)}
#scene .x4-cage{fill:none;stroke:var(--ink2);stroke-width:1.4}
#scene .x4-door{fill:var(--bsoft);fill-opacity:.55;stroke:var(--fs);stroke-width:1.6}
#scene #x4-ring{fill:none;stroke:#d9b54a;stroke-width:6}
#scene #x4-glow{fill:var(--r);opacity:0}
#scene #x4-smoke circle{fill:#8a8f95}
#scene #x4-spark{fill:#ffe680;stroke:#c27a00}
#scene #x4-jolt{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:6 4}
#scene #x4-crack{stroke:var(--r);stroke-width:2.5;fill:none}
#scene .x4-z{fill:none;stroke-width:3;stroke-dasharray:8 5;opacity:0;transition:opacity .3s}
#scene .x4-z.on{opacity:1}
#scene .x4-z[data-z="1"]{stroke:var(--r);fill:var(--rsoft);fill-opacity:.35}#scene .x4-z[data-z="2"]{stroke:#c27a00;fill:var(--ysoft);fill-opacity:.35}#scene .x4-z[data-z="3"]{stroke:#7a4fd0;fill:#ece2ff;fill-opacity:.35}
#scene .x4-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x4-hl.on{opacity:1}
#scene .x4-prb{stroke-width:3;fill:none}
#scene .x4-gry.ft{fill:#eceef0!important}#scene .x4-gry.fl{fill:#d3d7db!important}#scene .x4-gry.fr{fill:#b7bdc3!important}#scene .x4-gry{stroke:#5c636a!important}
#scene .x4-mtl.ft{fill:#9aa1a8!important}#scene .x4-mtl.fl{fill:#7d858d!important}#scene .x4-mtl.fr{fill:#656d75!important}#scene .x4-mtl{stroke:#3a4046!important}
#scene .x4-dmm.ft{fill:#f2c230!important}#scene .x4-dmm.fl{fill:#dba91c!important}#scene .x4-dmm.fr{fill:#b98a10!important}#scene .x4-dmm{stroke:#7a5a08!important}
#scene .x4-ey.ft{fill:#f2c230!important}#scene .x4-ey.fl{fill:#dba91c!important}#scene .x4-ey.fr{fill:#b98a10!important}#scene .x4-ey{stroke:#7a5a08!important}
#scene .x4-ed{fill:#d23a3a;stroke:#7a1d1d;stroke-width:1.5}
#scene .x4-bld{fill:#d8c49a!important;stroke:#7a5a2a!important}
#scene .x4-x{stroke:var(--r);stroke-width:3}
#scene .x4-cbb{fill:var(--pan);stroke:var(--fs);stroke-width:1}#scene .x4-cbf{fill:var(--g)}#scene .x4-cbf.hot{fill:var(--r)}
#scene .x4-clk{font:600 11px var(--mono);fill:var(--ink2)}
#scene #x4-cspark{fill:#ffe680;stroke:#c27a00}
#scene .x4-limb{fill:none;stroke:var(--ink2);stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
#scene .x4-head{fill:var(--ink2)}#scene #x4-heart{fill:var(--r)}
#scene .x4-mat{font:700 14px var(--mono);fill:var(--r)}
#scene .x4-acd circle{fill:#7a4fd0;stroke:#3d2470;stroke-width:1}
#scene .x4-dcd circle{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x4-bdd circle{fill:var(--y);stroke:var(--r);stroke-width:1.5}
#scene .x4-lead{fill:none;stroke-width:3}
#scene .x4-pro line{stroke-width:5;stroke-linecap:round}#scene .x4-pro.red line{stroke:var(--r)}#scene .x4-pro.blk line{stroke:var(--ink)}#scene .x4-pro circle{fill:#c9ced6;stroke:var(--fs)}
#scene .x4-jk{stroke:var(--fs);stroke-width:1.5}
#scene [id^="x4-"]{transition:opacity .3s}
.x4-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x4-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x4-sl b{font:600 14px var(--mono);min-width:64px}
.x4-big{font:600 28px/1.2 var(--mono);padding:4px 16px 8px;color:var(--blue);display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.x4-big small{font:500 14px var(--sans);color:var(--ink2)}
.x4-hot{color:var(--r)}
.x4-lad{position:relative;height:40px;margin:10px 24px 4px;background:var(--gsoft)}
.x4-lad u{position:absolute;top:0;bottom:12px;right:0}.x4-lad u.y{background:var(--ysoft)}.x4-lad u.r{background:var(--rsoft)}
.x4-lad i{position:absolute;top:0;bottom:12px;border-left:2px dashed var(--ink2)}
.x4-lad b{position:absolute;top:2px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--blue);border:2px solid var(--pan)}
.x4-lad span{position:absolute;bottom:-4px;transform:translateX(-50%);font:500 11.5px var(--mono);color:var(--ink2)}
svg.x4-cv{display:block;width:calc(100% - 32px);margin:0 16px 4px;height:auto}
svg.x4-cv line{stroke:var(--line);stroke-width:1}svg.x4-cv line.t{stroke:var(--r);stroke-dasharray:4 3}
svg.x4-cv polyline{fill:none;stroke:var(--blue);stroke-width:2.4}svg.x4-cv circle{fill:var(--r)}
svg.x4-cv text{font:500 10px var(--mono);fill:var(--ink2)}
.x4-loto{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:12px 16px}
.x4-loto button{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--pan);padding:8px;min-height:44px;font-size:13.5px;text-align:left}
.x4-loto i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x4-loto .done{border-color:var(--g)}.x4-loto .done i{background:var(--g);color:#fff}
.x4-sc{margin:12px 16px 4px;padding:12px;border:1.5px solid var(--line);font-size:16px;font-weight:600;background:var(--soft)}
.x4-ans{display:grid;gap:6px;padding:8px 16px}
.x4-ans button{border:1px solid var(--line);background:var(--pan);min-height:44px;padding:8px 12px;text-align:left;font-size:14.5px}
.x4-ans .right{border-color:var(--g);background:var(--gsoft)}.x4-ans .wrong{border-color:var(--r);background:var(--rsoft)}
.x4-res{padding:10px 12px;border-left:4px solid}.x4-res.ok{border-color:var(--g);background:var(--gsoft)}.x4-res.bad{border-color:var(--r);background:var(--rsoft)}
.x4-res p{color:var(--ink);margin-top:4px}
@media(max-width:560px){.x4-loto{grid-template-columns:1fr 1fr}}
`,
  steps: [
    {t: 'อันตรายสามโซน',
      photos: [{f: 'power_cord_c19.jpg', t: 'หัวสายไฟ C19 มีช่องเสียบสามช่องขนาดใหญ่ ใช้กับเครื่องที่กินกระแสสูง สายเส้นนี้อยู่ในโซนไฟบ้าน'}, {f: 'fuse_glass_cartridge.jpg', t: 'ในหลอดแก้วของฟิวส์มีลวดเส้นบางที่จะขาดเมื่อกระแสเกิน ฟิวส์ของเครื่องตัดที่หลายแอมแปร์ จึงไม่ได้มีไว้กันคน'}],
      p: 'สิ่งที่ทำร้ายคนคือ**กระแสที่ไหลผ่านตัว** และทางที่ผ่านหน้าอก เช่น มือถึงมือหรือมือถึงเท้า อันตรายที่สุด ไฟบ้าน 230 V อยู่แค่ในสายไฟ ขั้วเสียบ และกล่อง PSU มือใหม่จึงไม่วัดวงจรที่มีไฟบ้านเอง',
      say: ['ก่อนจับเครื่องจริง ต้องรู้ก่อนว่าไฟในสวิตช์ทำร้ายเราได้สามแบบ และแต่ละโซนอันตรายคนละอย่าง',
        'โซนแรกคือปลั๊ก สายไฟ และกล่อง PSU ที่ขึ้นกรอบสีแดง ตรงนี้มีไฟบ้าน 230 โวลต์ และตัวเก็บประจุข้างใน PSU ค้างไฟได้ราว 400 โวลต์',
        'สิ่งที่ทำร้ายคนคือกระแสที่ไหลผ่านตัว ถ้ากระแสวิ่งจากมือถึงมือหรือจากมือถึงเท้า มันจะผ่านหน้าอก ซึ่งอันตรายที่สุด',
        'กระแสแค่ราว 1 มิลลิแอมป์ก็เริ่มรู้สึกแล้ว ช่วง 6 ถึง 30 มิลลิแอมป์ทำให้ปล่อยมือไม่ได้ และตั้งแต่ 50 มิลลิแอมป์ขึ้นไปทำให้หยุดหายใจได้',
        'ถ้าผิวเปียกหรือมีแผล ความต้านทานของผิวลดลงราว 100 เท่า กระแสจึงผ่านได้มากขึ้นราว 100 เท่า',
        'โซนที่สองคือรางไฟบนบอร์ดที่ขึ้นกรอบสีส้ม เช่น 54 โวลต์และ 12 โวลต์ แรงดันระดับนี้ไม่ค่อยดูดคน แต่ถ้าลัดวงจรจะไหม้ได้',
        'โซนที่สามคือชิปที่ขึ้นกรอบสีม่วง ชิปใช้ไฟแค่ 0.8 โวลต์ แต่กินกระแสหลายร้อยแอมแปร์ แรงดันไม่ดูด แต่กระแสเผานิ้วได้',
        'ฟิวส์ที่ตัดที่หลายแอมแปร์ไม่ได้มีไว้กันคน และไฟตรงที่ไม่เกิน 60 โวลต์ก็ไม่ใช่ใบอนุญาตให้แตะ จำไว้ว่ามือใหม่ไม่วัดไฟบ้านเอง'],
      kv: [['โซนไฟบ้าน', 'ปลั๊ก สายไฟ และกล่อง PSU มีไฟ 230 V และตัวเก็บประจุค้างได้ราว 400 V'], ['โซนบอร์ด', 'ราง 54 V และ 12 V ถ้าลัดแล้วไหม้'], ['โซนชิป', 'ไฟ 0.8 V แต่หลายร้อย A จึงเผานิ้วได้'], ['ไฟตรงไม่เกิน 60 V', 'IEC 62368-1 จัดว่าอันตรายต่ำสุดตอนออกแบบ แต่**ไม่ใช่ใบอนุญาตให้แตะ**']],
      mis: [],
      q: {q: 'ฟิวส์ของเครื่องที่ตัดที่หลายแอมแปร์ ช่วยกันคนจากไฟดูดได้ไหม', o: ['ได้ เพราะฟิวส์ตัดไฟทันที', 'ไม่ได้ เพราะกระแสหลักสิบมิลลิแอมป์ก็อันตรายแล้ว', 'ได้ ถ้าเป็นไฟตรง'], a: 1, w: 'กระแสเพียงหลักสิบมิลลิแอมป์ก็ทำให้ปล่อยมือไม่ได้ ซึ่งต่ำกว่าจุดที่ฟิวส์หลายแอมแปร์จะตัดมาก'}},
    {t: 'ถอดปลั๊กแล้วยังมีไฟค้าง',
      photos: [{f: 'server_psu_pcb.jpg', t: 'ตัวเก็บประจุทรงกระบอกสีดำตัวใหญ่ที่ขอบบนของบอร์ด PSU คือ bulk capacitor ที่ยังค้างไฟได้หลังถอดปลั๊ก'}, {f: 'ecap_minus_stripe.jpg', t: 'ตัวเก็บประจุตัวนี้พิมพ์ว่า 47 µF 400V แปลว่าออกแบบมาให้เก็บไฟแรงดันสูงระดับร้อยโวลต์'}],
      p: '`bulk capacitor` ใน PSU มีแรงดันราว **390–400 V DC** และยังค้างอยู่หลังถอดปลั๊ก ตัวต้านทานคายประจุ (`bleeder resistor`) ค่อย ๆ ปล่อยไฟออก แต่ถ้ามันเสีย ไฟจะค้างได้เป็นชั่วโมง การรอเฉย ๆ จึงไม่พอ **ต้องวัดก่อนแตะ**',
      say: ['หลายคนคิดว่าถอดปลั๊กแล้วเครื่องก็ปลอดภัย แต่ใน PSU มีชิ้นส่วนที่ยังเก็บไฟไว้ได้',
        'ชิ้นส่วนนั้นคือตัวเก็บประจุ ซึ่งเก็บไฟไว้ได้คล้ายแบตเตอรี่ขนาดเล็ก ตัวใหญ่ใน PSU เรียกว่า bulk capacitor และมีแรงดันราว 390 ถึง 400 โวลต์',
        'ดูตัวเลขเหนือตัวเก็บประจุใน PSU ตอนเพิ่งถอดปลั๊ก มันยังอยู่ที่ราว 390 โวลต์',
        'ปกติจะมีตัวต้านทานที่เรียกว่า bleeder ค่อย ๆ คายไฟออก ตัวเลขจึงลดลงเรื่อย ๆ',
        'แต่ถ้า bleeder ขาด ไฟจะค้างได้เป็นชั่วโมง เคยมีกรณีที่ PSU รอซ่อมมาสิบนาที แต่วัดจริงยังได้กว่า 300 โวลต์',
        'พลังงานในตัวเก็บประจุคิดจาก ครึ่งหนึ่ง คูณ C คูณ V คูณ V ตัวเก็บประจุ 1,000 ไมโครฟารัดที่ 390 โวลต์เก็บพลังงานได้ราว 76 จูล ซึ่งพอให้เกิดประกายไฟและไหม้ผิวได้',
        'การคายประจุต้องให้คนที่ได้รับมอบหมายทำ และห้ามเอาไขควงไปลัดขั้วเด็ดขาด',
        'จำไว้ว่ารอเฉย ๆ ไม่พอ ต้องวัดก่อนแตะทุกครั้ง'],
      kv: [['แรงดันใน PSU', 'ราว 390–400 V DC'], ['1,000 µF ที่ 390 V', '½ × C × V × V ≈ **76 J** พอให้เกิดประกายและไหม้ผิว'], ['แรงดัน 2 เท่า', 'พลังงานเพิ่มเป็น 4 เท่า'], ['ใครคายประจุ', 'คนที่ได้รับมอบหมาย และห้ามใช้ไขควงลัดขั้ว']],
      mis: ['PSU รอซ่อมมาสิบนาทีแล้วคิดว่าไฟหมด แต่วัดจริงได้**กว่า 300 V** เพราะ bleeder ขาด'],
      q: {q: 'PSU ถอดปลั๊กมาสิบนาทีแล้ว ก่อนแตะตัวเก็บประจุควรทำอะไร', o: ['แตะได้เลยเพราะนานพอแล้ว', 'วัดแรงดันก่อน และให้คนที่ได้รับมอบหมายคายประจุ', 'เอาไขควงลัดขั้วให้หมดไฟ'], a: 1, w: 'ถ้า bleeder ขาด ไฟจะค้างได้เป็นชั่วโมง จึงต้องวัดก่อน และให้คนที่ได้รับมอบหมายคายประจุ'}},
    {t: 'ไฟต่ำ แต่กระแสสูง',
      photos: [{f: 'psu_module_pulled.jpg', t: 'ป้ายบน PSU เขียนว่า OUTPUT +12V 45.8A แรงดันแค่ 12 โวลต์ แต่จ่ายกระแสได้หลายสิบแอมแปร์'}],
      p: 'PSU 3,000 W ที่ 12 V จ่ายกระแสได้ราว **250 A** แหวน นาฬิกา ไขควง และปลายโพรบแทบไม่มีความต้านทาน ถ้าไปพาดคร่อมขั้วก็กลายเป็นทางลัด และความร้อนคิดจาก I × I × R จึง**ต้องถอดแหวนและนาฬิกา**ก่อนทำงาน',
      say: ['ไฟ 12 โวลต์ไม่ดูดคน แต่ไม่ได้แปลว่าปลอดภัย',
        'PSU ในเครื่องตัวหนึ่งจ่ายได้ 3,000 วัตต์ที่ 12 โวลต์ ถ้าเอา 3,000 หาร 12 จะได้กระแสราว 250 แอมแปร์',
        'แหวน นาฬิกา ไขควง และปลายโพรบ เป็นโลหะที่แทบไม่มีความต้านทาน',
        'ดูแหวนที่กำลังหล่นลงไปพาดระหว่างรางไฟ 12 โวลต์กับ GND มันกลายเป็นทางลัดทันที และกระแสวิ่งผ่านแหวนได้ราว 200 แอมแปร์',
        'ความร้อนคิดจาก I คูณ I คูณ R คือ 200 คูณ 200 คูณ 0.001 โอห์ม ได้ 40 วัตต์ ซึ่งร้อนพอ ๆ กับหัวแร้งหนึ่งตัวที่ติดอยู่กับนิ้ว',
        'ไฟตรงไม่ผ่านศูนย์โวลต์เหมือนไฟสลับ ประกายไฟจึงดับยากกว่า ห้ามถอดขั้วต่อไฟหลักตอนมีโหลด ยกเว้นคู่มือบอกว่าทำได้',
        'ก่อนทำงานจึงต้องถอดแหวนและนาฬิกา หนีบโพรบให้มั่น และตั้ง current limit ทุกครั้ง',
        'จำไว้ว่าแรงดันต่ำไม่ได้แปลว่าปลอดภัย เพราะกระแสสูงทำให้ไหม้ได้'],
      kv: [['PSU 3,000 W ที่ 12 V', 'จ่ายได้ราว 250 A'], ['แหวนพาดสองขั้ว', '200 × 200 × 0.001 Ω = 40 W ที่นิ้ว (ตัวเลขสมมติ)'], ['ไฟตรงกับประกายไฟ', 'ไฟตรงไม่ผ่านศูนย์โวลต์ ประกายจึงดับยากกว่าไฟสลับ'], ['ขั้วต่อไฟหลัก', 'ห้ามถอดตอนมีโหลด ยกเว้นคู่มือบอกว่าทำได้ (`hot-swap`)']],
      mis: ['คิดว่า 12 V ปลอดภัย เลย**ไม่ถอดแหวน**', 'โพรบลื่นจนมีเสียงเป๊าะ แล้ว**เปิดไฟใหม่ลองดู** จนไหม้ซ้ำ ที่ถูกคือปิดไฟ ถ่ายภาพ บันทึก และแจ้งหัวหน้า'],
      q: {q: 'แหวนพาดระหว่างราง 12 V กับ GND มีกระแส 200 A และแหวนมีความต้านทาน 0.001 Ω แหวนจะร้อนกี่วัตต์', o: ['0.2 W', '2.4 W', '40 W'], a: 2, w: 'ความร้อนเท่ากับ I × I × R = 200 × 200 × 0.001 = 40 W'}},
    {t: 'LOTO ล็อกแล้วต้องวัด',
      photos: [{f: 'lockout.jpg', t: 'กุญแจสีเหลืองคล้องคันโยกไว้ที่ตำแหน่ง OFF และมีป้าย DANGER LOCKED OUT ส่วนลูกกุญแจที่เสียบค้างไว้เป็นสิ่งที่ไม่ควรทำ'}, {f: 'multimeter_probes.jpg', t: 'การวัดยืนยันใช้โพรบสีแดงกับสีดำแตะคร่อมสองจุด แบบเดียวกับในภาพนี้'}],
      p: '`LOTO` (lockout tagout) คือการตัดไฟ แล้วล็อกพร้อมติดป้าย เพื่อไม่ให้ใครเปิดไฟระหว่างที่เราทำงาน หลักการมีหกขั้นตาม OSHA 1910.147 ส่วนขั้นจริงของไลน์ให้**ถามพี่ที่หน้างาน** และ**ล็อกของใคร คนนั้นเป็นคนปลด**',
      say: ['ถ้าต้องทำงานกับเครื่องที่ต่อไฟบ้าน คนที่ได้รับมอบหมายต้องทำ LOTO ก่อน ซึ่งย่อมาจาก lockout tagout คือตัดไฟ ล็อก และติดป้าย',
        'ขั้นแรกคือนับทางเข้าไฟให้ครบ เครื่องนี้มี PSU สองตัว จึงมีสายไฟเข้าสองเส้น ถ้าล็อกแค่ฝั่ง A เครื่องก็ยังติดอยู่',
        'ขั้นที่สองปิดเครื่อง และขั้นที่สามตัดไฟทุกทาง ดูคันโยกเบรกเกอร์ทั้งสองตัวที่ถูกโยกลง',
        'ขั้นที่สี่คือล็อกและติดป้าย ดูกุญแจกับป้ายสีแดงที่คล้องเบรกเกอร์ทั้งสองตัว ล็อกของใคร คนนั้นเป็นคนปลด และถ้าเจอล็อกของคนอื่น ห้ามแตะ',
        'ขั้นที่ห้าคือปล่อยไฟที่ค้าง เช่น ตัวเก็บประจุใน PSU ตัวเลขบนตัวเก็บประจุจึงลดลงจนเป็นศูนย์',
        'ขั้นสุดท้ายคือวัดยืนยันแบบ live dead live คือวัดจุดที่มีไฟแน่ ๆ ได้ 230 โวลต์ วัดจุดที่จะทำงานได้ศูนย์ แล้ววัดจุดที่มีไฟอีกครั้งได้ 230 โวลต์',
        'การวัดครั้งแรกกับครั้งที่สามพิสูจน์ว่ามิเตอร์ยังใช้ได้ ถ้าไม่วัดซ้ำ มิเตอร์ที่เสียอาจหลอกให้เราเห็นศูนย์',
        'จำไว้ว่า E-stop ไม่ได้แทน LOTO เพราะไม่ได้ตัดทุกทางและไม่มีล็อก ขั้นจริงของไลน์ให้ถามพี่ที่หน้างาน'],
      kv: [['หกขั้น', 'นับทางเข้าไฟ ปิดเครื่อง ตัดไฟทุกทาง ล็อกและติดป้าย ปล่อยไฟค้าง และวัดยืนยัน'], ['live-dead-live', 'วัดจุดที่มีไฟ วัดจุดที่จะทำ แล้ววัดจุดที่มีไฟซ้ำ เพื่อพิสูจน์ว่ามิเตอร์ยังใช้ได้'], ['PSU สองตัว', 'ล็อกฝั่ง A แล้วเครื่องยังติด ต้อง**นับทางเข้าไฟให้ครบ**'], ['สถานี Hi-pot', 'PSU มักใช้ราว 1,500 V AC หรือ ~2,100 V DC ห้ามข้าม พันเทป หรือดัดแปลง interlock']],
      mis: ['ใช้ `E-stop` แทน LOTO ทั้งที่ E-stop ไม่ได้ตัดทุกทางและไม่มีล็อก'],
      q: {q: 'ล็อกเบรกเกอร์ของ PSU A แล้ว แต่ไฟสถานะของเครื่องยังติด ควรทำอะไร', o: ['เริ่มงานได้ เพราะล็อกแล้ว', 'หยุด แล้วนับทางเข้าไฟให้ครบ เพราะยังมีอีกทาง', 'ถอดฝาเครื่องดูว่าไฟมาจากไหน'], a: 1, w: 'เครื่องที่มี PSU สองตัวรับไฟได้สองทาง ถ้าล็อกแค่ฝั่งเดียว เครื่องก็ยังมีไฟอยู่'}}
  ],
  draw(api) {
    I = api.iso(28, 545, 278);
    const {box, fx, fy, top, poly, text, P} = I;
    const at = (p, dy = 0) => { const [a, b] = P(...p); return `x="${a.toFixed(1)}" y="${(b + dy).toFixed(1)}"`; };
    const zp = (id, z, a) => `<polygon class="x4-z" data-z="${z}" points="${I.pts(a)}"/>`;
    let s = I.grid(-12, 18, -2, 15);
    // breaker panel with two breakers and lock spots
    s += box(-11, -1, 0, .6, 5, 4.2, 'x4-gry') + fx(-10.4, -.6, 3.6, .4, 3.9, 'lt');
    const bk = (y, id, lab) => { const [x0, y0] = P(-10.4, y, 3.1); return `<g id="${id}">${fx(-10.4, y - .35, y + .35, 2.5, 3.3, 'x4-bk')}${fx(-10.4, y - .15, y + .15, 2.9, 3.25, 'dk')}</g><text class="sb" x="${x0.toFixed(1)}" y="${(y0 - 22).toFixed(1)}" text-anchor="middle">${lab}</text>`; };
    s += bk(.6, 'x4-bkA', 'A') + bk(2.6, 'x4-bkB', 'B');
    const lock = (y, id, other) => { const [x0, y0] = P(-10.4, y, 2.3); return `<g id="${id}" class="x4-lock ${other ? 'o' : ''}" style="opacity:0"><path d="M${(x0 - 5).toFixed(1)},${(y0 - 4).toFixed(1)} v-6 a5,5 0 0 1 10,0 v6"/><rect x="${(x0 - 8).toFixed(1)}" y="${(y0 - 4).toFixed(1)}" width="16" height="13" rx="2"/><rect x="${(x0 - 12).toFixed(1)}" y="${(y0 + 12).toFixed(1)}" width="24" height="16"/><text x="${x0.toFixed(1)}" y="${(y0 + 23).toFixed(1)}" text-anchor="middle">${other ? 'คนอื่น' : 'DANGER'}</text></g>`; };
    s += lock(.6, 'x4-lkA') + lock(2.6, 'x4-lkB') + lock(.6, 'x4-lkX', true);
    s += text(-10.7, -1, 4.2, 'ตู้เบรกเกอร์', 'sb', -8);
    s += `<polygon class="x4-hl" id="x4-hbk" points="${I.pts([[-10.4, -.8, .3], [-10.4, 3.8, .3], [-10.4, 3.8, 4], [-10.4, -.8, 4]])}"/>`;
    // two cords into PSU A and PSU B of the switch
    const cordA = [[-10.4, .6, 1.4], [-9.6, .6, .05], [-9.6, 1.2, .05], [-4, 1.2, .05], [-3.6, 1.6, .7]];
    const cordB = [[-10.4, 2.6, 1.4], [-9.2, 2.6, .05], [-9.2, 5, .05], [-4, 5, .05], [-3.6, 5, .7]];
    s += `<g id="x4-plug"><polyline class="x4-cord" points="${I.pts(cordA)}"/></g><polyline id="x4-unplug" class="x4-cord" style="opacity:0" points="${I.pts([[-10.4, .6, 1.4], [-9.6, .6, .05], [-9.6, 1.2, .05], [-6.5, 1.2, .05]])}"/>`;
    s += `<polyline class="x4-cord" points="${I.pts(cordB)}"/>`;
    s += `<polygon class="x4-hl" id="x4-hcord" points="${I.pts([[-10, .6, .06], [-3.6, .6, .06], [-3.6, 5.6, .06], [-10, 5.6, .06]])}"/>`;
    // switch chassis, lid off: PSU A (open, bulk capacitor), PSU B, board with bus bars and a chip
    s += box(-4, 0, 0, 13, 7.2, 1.2, 'x4-mtl');
    s += box(-3.6, .3, 1.2, 3, 3, .9, 'x4-gry') + box(-3.6, 3.9, 1.2, 3, 3, .9, 'x4-gry');
    s += box(-3, .9, 2.1, 1, 1, .9, 'x4-cap') + poly(Array.from({length: 16}, (_, k) => [-2.5 + .45 * Math.cos(k / 16 * 6.283), 1.4 + .45 * Math.sin(k / 16 * 6.283), 3.01]), 'x4-capt');
    s += `<text id="x4-cv" ${at([-2.5, 1.4, 3], -14)} text-anchor="middle">390 V</text>`;
    s += text(-1.4, 3.3, 2.1, 'PSU A', 'sb', -2) + text(-1.4, 6.9, 2.1, 'PSU B', 'sb', -2);
    s += `<polygon class="x4-hl" id="x4-hcap" points="${I.pts([[-3.3, .6, 3.02], [-1.7, .6, 3.02], [-1.7, 2.2, 3.02], [-3.3, 2.2, 3.02]])}"/>`;
    s += top(1.21, 0, 8.6, .3, 6.9, 'x4-pcb');
    s += top(1.23, .3, 8.2, .8, 1.2, 'x4-b54 x4-bus') + top(1.23, .3, 8.2, 4.3, 4.7, 'x4-b12 x4-bus') + top(1.23, .3, 8.2, 5.2, 5.6, 'x4-bg x4-bus');
    s += text(1.4, 1, 1.24, '54 V', 'x4-lbl', 4) + text(2.8, 4.5, 1.24, '12 V', 'x4-lbl', 4) + text(1.0, 5.4, 1.24, 'GND', 'x4-lbl', 4);
    s += box(4, 2, 1.22, 2, 1.8, .35, 'dk');
    for (let k = 0; k < 5; k++) s += I.line([4.2 + k * .4, 2.1, 1.6], [4.2 + k * .4, 3.7, 1.6], 'x4-bus');
    s += text(5, 2.9, 1.6, 'ชิป 0.8 V', 'x4-lbl', 4);
    s += `<circle id="x4-led" class="on" ${at([8.5, 7.2, .6]).replace('x=', 'cx=').replace('y=', 'cy=')} r="4"/>`;
    s += `<polygon class="x4-hl" id="x4-hboard" points="${I.pts([[3.6, 1.6, 1.6], [6.4, 1.6, 1.6], [6.4, 4.2, 1.6], [3.6, 4.2, 1.6]])}"/>`;
    s += `<polygon class="x4-hl" id="x4-hrail" points="${I.pts([[.2, 4.1, 1.24], [8.3, 4.1, 1.24], [8.3, 5.8, 1.24], [.2, 5.8, 1.24]])}"/>`;
    s += `<polygon id="x4-jolt" style="opacity:0" points="${I.pts([[-4.3, -.3, 0], [9.3, -.3, 0], [9.3, 7.5, 0], [-4.3, 7.5, 0]])}"/>`;
    // ring over the 12 V / GND bars, glow, smoke, spark
    s += `<polygon id="x4-glow" points="${I.pts([[2.2, 4.3, 1.25], [3.4, 4.3, 1.25], [3.4, 5.6, 1.25], [2.2, 5.6, 1.25]])}"/>`;
    s += `<g id="x4-ringg" style="opacity:0" transform="translate(0,-80)"><polygon id="x4-ring" points="${I.pts(Array.from({length: 20}, (_, k) => [2.8 + .5 * Math.cos(k / 20 * 6.283), 4.95 + .75 * Math.sin(k / 20 * 6.283), 1.3]))}"/></g>`;
    s += `<g id="x4-smoke" style="opacity:0">${'<circle/>'.repeat(7)}</g>`;
    const [sx, sy] = P(2.8, 4.95, 1.3);
    s += `<polygon id="x4-spark" style="opacity:0" points="${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => { const r = k % 2 ? 7 : 18, a = k / 10 * 6.283; return `${(sx + r * Math.cos(a)).toFixed(1)},${(sy + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`;
    // zones for step 1
    s += zp('z1', 1, [[-10.6, -1.2, .02], [-.4, -1.2, .02], [-.4, 7.4, .02], [-10.6, 7.4, .02]]);
    s += zp('z2', 2, [[0, .3, 1.25], [8.6, .3, 1.25], [8.6, 6.9, 1.25], [0, 6.9, 1.25]]);
    s += zp('z3', 3, [[3.7, 1.7, 1.6], [6.3, 1.7, 1.6], [6.3, 4.1, 1.6], [3.7, 4.1, 1.6]]);
    // hi-pot station: tester + cage with door and interlock
    s += box(10.2, 6.4, 0, 2.4, 1.8, 1.6, 'x4-gry') + fy(8.2, 10.5, 12.3, .8, 1.3, 'x4-lcd');
    { const [a, b] = P(11.4, 8.2, .93); s += `<text class="x4-lbl" style="fill:var(--ink);stroke:none;font-size:10.5px" transform="matrix(.866 .5 0 1 ${a.toFixed(1)} ${b.toFixed(1)})" text-anchor="middle">1500 V</text>`; }
    const cg = (a) => `<polyline class="x4-cage" points="${I.pts(a)}"/>`;
    s += cg([[13, 0, 0], [18, 0, 0], [18, 5, 0], [13, 5, 0], [13, 0, 0]]) + cg([[13, 0, 3], [18, 0, 3], [18, 5, 3], [13, 5, 3], [13, 0, 3]]);
    for (const [x, y] of [[13, 0], [18, 0], [18, 5], [13, 5]]) s += cg([[x, y, 0], [x, y, 3]]);
    s += box(14.6, 1.8, 0, 2, 1.6, 1);
    s += text(15.6, 2.6, 1, 'ชิ้นงาน', 'sb', -4);
    s += `<polygon id="x4-doorc" class="x4-door" points="${I.pts([[13.6, 5, 0], [17.4, 5, 0], [17.4, 5, 2.8], [13.6, 5, 2.8]])}"/>`;
    s += `<polygon id="x4-dooro" class="x4-door" style="opacity:0" points="${I.pts([[13.6, 5, 0], [13.6, 8.6, 0], [13.6, 8.6, 2.8], [13.6, 5, 2.8]])}"/>`;
    s += `<polyline class="x4-cord" style="stroke-width:3;stroke:var(--r)" points="${I.pts([[12.6, 7, .8], [13.2, 6, .05], [13.2, 4, .05], [14.6, 3, .5]])}"/>`;
    s += text(15.5, 0, 3, 'กรง Hi-pot', 'nm', -8);
    s += `<polygon class="x4-hl" id="x4-hhp" points="${I.pts([[12.8, -.2, .02], [18.2, -.2, .02], [18.2, 5.2, .02], [12.8, 5.2, .02]])}"/>`;
    // multimeter and a screwdriver on the bench
    s += box(1, 10, 0, 3.4, 4.2, .7, 'x4-dmm') + top(.71, 1.4, 4, 10.3, 11.6, 'x4-lcd');
    s += `<text id="x4-mv" class="x4-mt" ${at([2.7, 10.95, .71], 6)} text-anchor="middle">0.0</text>`;
    s += text(4.4, 14.4, 0, 'มัลติมิเตอร์', 'nm', 18);
    s += box(6, 11, 0, 3.2, .4, .3, 'x4-b54') + box(9.2, 11.1, .05, 1.8, .2, .2, 'lt');
    s += `<polyline id="x4-crack" style="opacity:0" points="${I.pts([[6.8, 11, .32], [7.2, 11.4, .32], [7.5, 11.05, .32], [7.9, 11.4, .32]])}"/>`;
    s += text(8, 11.8, 0, 'ไขควง', 'sb', 16);
    // bleeder resistor beside the bulk capacitor, with a break mark
    s += box(-1.75, .95, 2.1, .3, .9, .25, 'x4-bld');
    s += `<g id="x4-bldx" style="opacity:0">${I.line([-1.95, 1.1, 2.4], [-1.3, 1.7, 2.4], 'x4-x')}${I.line([-1.95, 1.7, 2.4], [-1.3, 1.1, 2.4], 'x4-x')}</g>`;
    s += text(-.9, 1.4, 2.4, 'bleeder', 'sb x4-sbh', 4);
    s += `<polygon class="x4-hl" id="x4-hbld" points="${I.pts([[-1.95, .8, 2.36], [-1.3, .8, 2.36], [-1.3, 2, 2.36], [-1.95, 2, 2.36]])}"/>`;
    PA.bleed = mkPath([[-2.5, 1.4, 3], [-2, 1.4, 2.7], [-1.6, 1.2, 2.36], [-1.6, 1.8, 2.36]].map(p => P(...p)));
    { const [cx, cy] = P(-2.5, 1.4, 3), bx = cx - 44, by = cy - 64;
      s += `<g id="x4-cbar" style="opacity:0"><rect class="x4-cbb" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="9" height="46"/><rect id="x4-cbf" class="x4-cbf" data-y0="${by.toFixed(1)}" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="9" height="46"/></g>`;
      s += `<text id="x4-clk" class="x4-clk" x="${cx.toFixed(1)}" y="${(cy - 34).toFixed(1)}" text-anchor="middle"></text>`;
      s += `<polygon id="x4-cspark" style="opacity:0" points="${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => { const r = k % 2 ? 5 : 14, a = k / 10 * 6.283; return `${(cx + 14 + r * Math.cos(a)).toFixed(1)},${(cy - 4 + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}"/>`; }
    // E-stop on the bench
    s += box(-7.6, 6.2, 0, .9, .9, .8, 'x4-ey');
    { const [ex, ey] = P(-7.15, 6.65, .8); s += `<g id="x4-edome"><ellipse class="x4-ed" cx="${ex.toFixed(1)}" cy="${(ey - 3).toFixed(1)}" rx="12" ry="6.5"/></g>`; }
    s += text(-7.15, 7.4, 0, 'E-stop', 'sb', 18);
    s += `<polygon class="x4-hl" id="x4-hes" points="${I.pts([[-7.9, 5.9, .82], [-6.4, 5.9, .82], [-6.4, 7.4, .82], [-7.9, 7.4, .82]])}"/>`;
    s += `<polygon class="x4-hl" id="x4-hsd" points="${I.pts([[5.8, 10.8, .35], [11.2, 10.8, .35], [11.2, 11.6, .35], [5.8, 11.6, .35]])}"/>`;
    s += `<polygon class="x4-hl" id="x4-hmet" points="${I.pts([[.8, 9.8, .72], [4.6, 9.8, .72], [4.6, 14.4, .72], [.8, 14.4, .72]])}"/>`;
    // a person, to show the path of current through the chest
    { const [bx, by] = P(-7.5, 10.5, 0), f = v => v.toFixed(1);
      s += `<g id="x4-man" style="opacity:0"><path class="x4-limb" d="M${f(bx - 36)},${f(by - 64)} L${f(bx)},${f(by - 84)} L${f(bx + 36)},${f(by - 64)} M${f(bx)},${f(by - 90)} L${f(bx)},${f(by - 46)} M${f(bx - 13)},${f(by)} L${f(bx)},${f(by - 46)} L${f(bx + 13)},${f(by)}"/><circle class="x4-head" cx="${f(bx)}" cy="${f(by - 104)}" r="11"/><circle id="x4-heart" cx="${f(bx - 2)}" cy="${f(by - 72)}" r="5"/><text id="x4-ma" class="x4-mat" x="${f(bx + 24)}" y="${f(by - 112)}"></text></g>`;
      PA.hh = mkPath([[bx - 36, by - 64], [bx - 2, by - 74], [bx + 36, by - 64]]);
      PA.hf = mkPath([[bx - 36, by - 64], [bx - 2, by - 74], [bx, by - 46], [bx + 13, by]]); }
    // paths for moving charges
    PA.cordA = mkPath(cordA.map(p => P(...p))); PA.cordB = mkPath(cordB.map(p => P(...p)));
    PA.bus = mkPath([[.3, 4.5, 1.25], [8.2, 4.5, 1.25], [8.2, 5.4, 1.25], [.3, 5.4, 1.25], [.3, 4.5, 1.25]].map(p => P(...p)));
    PA.short = mkPath([[2.8, 4.45, 1.32], [2.8, 5.45, 1.32]].map(p => P(...p)));
    // bench-meter probes for live-dead-live
    Object.assign(PT, {jr: P(3.2, 13.4, .71), jb: P(2, 13.4, .71), restR: P(4.8, 12.6, 0), restB: P(5.1, 13.6, 0), live: P(-10.4, -.4, 3.4), dead: P(-3.6, 1.6, .7)});
    s += `<circle class="x4-jk" cx="${PT.jb[0].toFixed(1)}" cy="${PT.jb[1].toFixed(1)}" r="5" fill="var(--ink)"/><circle class="x4-jk" cx="${PT.jr[0].toFixed(1)}" cy="${PT.jr[1].toFixed(1)}" r="5" fill="var(--r)"/>`;
    s += `<path id="x4-lb" class="x4-lead" style="opacity:0;stroke:var(--ink)"/><path id="x4-lr" class="x4-lead" style="opacity:0;stroke:var(--r)"/>`;
    s += `<g id="x4-pb" class="x4-pro blk" style="opacity:0"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g><g id="x4-pr" class="x4-pro red" style="opacity:0"><line x1="0" y1="0" x2="10" y2="-34"/><circle r="3.5"/></g>`;
    const dots = (id, n, c) => `<g id="${id}" class="${c}" style="opacity:0">${'<circle r="3.6"/>'.repeat(n)}</g>`;
    s += dots('x4-acA', 6, 'x4-acd') + dots('x4-acB', 6, 'x4-acd') + dots('x4-dc', 10, 'x4-dcd') + dots('x4-sh', 4, 'x4-dcd') + dots('x4-bd', 4, 'x4-dcd') + dots('x4-bdy', 6, 'x4-bdd');
    return s;
  },
  before(api, k) {
    sceneReset(api);
    S.loto = k === 3 ? 0 : S.loto; S.lotoMsg = '';
    if (k === 1) { S.C = 1000; S.V = 390; S.bleed = true; S.tmin = 0; }
    if (k === 2) { S.ring = 200; S.psuW = 3000; }
    if (k === 3) lotoScene(api);
    logReset(api, 'กด PLAY แล้วดูสิ่งที่เกิดขึ้นพร้อมภาพ');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    api.pan(I.P(...[[-2, 3, 1], P_CAP, P_RAIL, P_BK][k])[0]);
    await drive(api, tick);
    api.chip(null); hl(api);
  },
  cue(api, k, i) {
    const f = k === 'lab' ? LABSEG[i] : SEG[k]?.[i];
    if (!f) return;
    if (k === 'lab') bg(f(api)); else CQ.push(() => f(api));
  },
  lab: {
    name: 'หยุด หรือทำต่อ', run: 'สถานการณ์ถัดไป',
    photos: [{f: 'lockout.jpg', t: 'ป้ายบนกุญแจเขียนว่า DANGER LOCKED OUT DO NOT REMOVE ถ้าเจอล็อกแบบนี้ของคนอื่นที่เบรกเกอร์ ห้ามแตะและห้ามปลด'}],
    say: ['แบบฝึกนี้มีสถานการณ์ที่หน้างานให้ตัดสินใจทีละข้อ',
      'อ่านสถานการณ์ในการ์ดด้านล่าง แล้วเลือกว่าทำต่อได้ ต้องทำบางอย่างก่อน หรือต้องหยุดแล้วเรียกหัวหน้า',
      'ภาพด้านบนจะชี้ว่าเรื่องนั้นเกิดขึ้นที่ส่วนไหนของโต๊ะทดสอบ',
      'ถ้าไม่แน่ใจ คำตอบที่ปลอดภัยคือหยุดแล้วถาม เพราะโรงงานทั่วไปให้ทุกคนหยุดงานที่ไม่ปลอดภัยได้',
      'กดปุ่มสถานการณ์ถัดไปเพื่อเล่นข้อต่อไป'],
    enter(api) {
      sceneReset(api); S.order = []; S.ans = null; S.sc = 0;
      logReset(api, 'กดสถานการณ์ถัดไปเพื่อเริ่ม'); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      if (S.order.length >= SCN.length) S.order = [];
      const left = SCN.map((_, i) => i).filter(i => !S.order.includes(i));
      S.sc = left[Math.floor(Math.random() * left.length)]; S.order.push(S.sc); S.ans = null;
      labCard(api); api.side(labSide(api));
      await playScn(api);
    }
  }
});
}
