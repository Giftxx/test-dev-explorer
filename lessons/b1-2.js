/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 2 ไฟตรง (DC) กับไฟสลับ (AC)
   Facts: TestBench/handbook/summary/p02_dcac.py (+ p05_meter.py แถว "ตั้ง V~ ไปวัดไฟตรง ได้เลขแปลก ๆ")
   Real computation: คาบ = 1 ÷ ความถี่, ยอด = RMS × √2, RMS = √(ค่าเฉลี่ยของ v²) จากจุดตัวอย่างจริง,
   โหมด V⎓ = ค่าเฉลี่ย, มิเตอร์แบบเฉลี่ย = 1.11 × ค่าเฉลี่ยของ |v|, true RMS = RMS จริง */
{
const E = TDX.api.esc;
let I;
const SQ2 = Math.SQRT2;
const S = {w: 'sine', a: 12, f: 50, dial: 'ac', type: 'trms', task: 0, last: null};
const WN = {dc: 'ไฟตรง DC', sine: 'คลื่นไซน์', sq: 'คลื่นสี่เหลี่ยม'};
const TASKS = [
  {n: 'หม้อแปลงทดลอง 12 V AC', w: 'sine', a: 12},
  {n: 'แหล่งจ่าย 12 V DC', w: 'dc', a: 12},
  {n: 'วงจรคลื่นสี่เหลี่ยม ±10 V', w: 'sq', a: 10},
  {n: 'ปลั๊กไฟบ้าน 230 V', w: 'mains', a: 230}
];
const D = ms => ms * 2.4; // play pacing, so the scene keeps moving while the teacher talks

/* ---------- maths ---------- */
const peakOf = (w, a) => w === 'sine' ? a * SQ2 : a;
const wave = (w, a, f, t) => w === 'dc' ? a : w === 'sq' ? (Math.sin(2 * Math.PI * f * t) >= 0 ? a : -a) : a * SQ2 * Math.sin(2 * Math.PI * f * t);
function stats(w, a, f) { // sample one whole period (DC: any window)
  const N = 1000, T = 1 / f; let s = 0, sa = 0, s2 = 0;
  for (let i = 0; i < N; i++) { const v = wave(w, a, f, (i + .5) / N * T); s += v; sa += Math.abs(v); s2 += v * v; }
  return {mean: s / N, mabs: sa / N, rms: Math.sqrt(s2 / N), peak: peakOf(w, a)};
}
// what the meter shows: dial V⎓ = average; V~ average-responding = 1.11 × mean|v|; V~ true RMS = rms
function meterRead(w, a, f, dial, type) {
  const st = stats(w, a, f);
  if (dial === 'dc') return {v: st.mean, st};
  if (w === 'dc') return {v: null, st}; // V~ on DC: odd number (p05)
  return {v: type === 'avg' ? 1.11 * st.mabs : st.rms, st};
}
const fmt = v => Math.abs(v) < .005 ? '0.00' : Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(2);
const DN = d => d === 'dc' ? 'V⎓' : d === 'ac' ? 'V~' : 'ไม่วัด';
const TN = t => t === 'trms' ? 'true RMS' : 'แบบเฉลี่ย';

/* ---------- scene: geometry ---------- */
const PX = 628, PY = 30, PW = 392, PH = 210, MS = 40; // scope screen panel, 40 ms across
const ACC = [[-10.5, -.9, 1.4], [-10, -.9, .05], [-10, 1.3, .05], [-6.2, 1.3, .05], [-6.2, .6, .7]];
const DCL = [[-2.5, -1.1, .7], [-1.5, -1.1, .05], [1, -1.1, .05], [1, -1.1, .36], [7.4, -1.1, .36], [7.4, -.1, .36], [1, -.1, .36], [1, -.1, .05], [-1.5, -.1, .05], [-2.5, -.1, .7]];
function mkPath(pts) {
  const seg = [], cum = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; cum.push(L); }
  const at = s => { s = Math.max(0, Math.min(L, s)); let i = 0; while (i < seg.length - 1 && cum[i + 1] < s) i++; const t = seg[i] ? (s - cum[i]) / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
  return {L, at};
}
let PAC, PDC;
const clock = {t: 0, dc: 0};

/* ---------- scene: drawing state ---------- */
const scaleOf = pk => [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => s * 4 >= pk * 1.1) || 500; // V per division, 4 div up
function trace(api, frac = 1) {
  const n = 400, vdiv = scaleOf(peakOf(S.w, S.a)), mid = PY + PH / 2, ky = (PH / 8) / vdiv;
  const pts = [];
  for (let i = 0; i <= n * frac; i++) { const t = i / n * MS / 1000; pts.push(`${(PX + i / n * PW).toFixed(1)},${(mid - wave(S.w, S.a, S.f, t) * ky).toFixed(1)}`); }
  api.q('#x2-tr').setAttribute('points', pts.join(' '));
  const st = stats(S.w, S.a, S.f), yl = v => (mid - v * ky).toFixed(1);
  const ln = (id, v, show) => { const e = api.q(id); e.setAttribute('y1', yl(v)); e.setAttribute('y2', yl(v)); e.style.opacity = show ? 1 : 0; };
  ln('#x2-pk', st.peak, S.w !== 'dc'); ln('#x2-rm', st.rms, S.w === 'sine');
  api.q('#x2-pkt').setAttribute('y', +yl(st.peak) - 5); api.q('#x2-pkt').textContent = S.w !== 'dc' ? `ยอด ${fmt(st.peak)} V` : '';
  api.q('#x2-rmt').setAttribute('y', +yl(st.rms) + 15); api.q('#x2-rmt').textContent = S.w === 'sine' ? `RMS ${fmt(st.rms)} V` : '';
  const T = 1000 / S.f, bx = PX + Math.min(1, T / MS) * PW, br = api.q('#x2-br');
  br.setAttribute('d', `M${PX},${PY + PH - 16} v8 H${bx.toFixed(1)} v-8`); br.style.opacity = S.w === 'dc' ? 0 : 1;
  api.q('#x2-brt').setAttribute('x', ((PX + bx) / 2).toFixed(1)); api.q('#x2-brt').textContent = S.w === 'dc' ? '' : `คาบ 1 รอบ = ${T.toFixed(1)} ms`;
  api.q('#x2-ro').textContent = `${vdiv} V/div   4 ms/div   ${S.w === 'dc' ? 'DC' : S.f + ' Hz'}`;
  api.q('#x2-src').textContent = S.w === 'dc' ? `${S.a} V DC` : S.w === 'sq' ? `±${S.a} V` : `${S.a} V AC`;
}
const DIALA = {off: -90, dc: -135, ac: -180};
function meterUI(api, txt) {
  const [cx, cy] = I.P(3.2, 13.2, .76), a = DIALA[S.dial === 'skip' ? 'off' : S.dial] * Math.PI / 180;
  const [tx, ty] = I.P(3.2 + .55 * Math.cos(a), 13.2 + .55 * Math.sin(a), .76);
  const p = api.q('#x2-ptr'); p.setAttribute('x1', cx.toFixed(1)); p.setAttribute('y1', cy.toFixed(1)); p.setAttribute('x2', tx.toFixed(1)); p.setAttribute('y2', ty.toFixed(1));
  api.q('#x2-typ').textContent = TN(S.type);
  if (txt != null) api.q('#x2-mv').textContent = txt;
  api.qa('.x2-dl').forEach(e => e.classList.toggle('on', e.dataset.d === S.dial));
}
const curRead = () => { const r = meterRead(S.w, S.a, S.f, S.dial, S.type); return r.v == null ? (0.3 + Math.random() * 2).toFixed(2) : fmt(r.v); };
function dots(api) {
  const acA = 22, fv = 2; // AC drawn slowed to 2 Hz
  api.qa('#x2-ac circle').forEach((c, i) => api.at(c, PAC.at(i * PAC.L / 9 + acA + acA * Math.sin(2 * Math.PI * fv * clock.t))));
  api.qa('#x2-dc circle').forEach((c, i) => api.at(c, PDC.at(((clock.dc + i * PDC.L / 14) % PDC.L + PDC.L) % PDC.L)));
}
async function anim(api, ms, sweep) {
  let last = 0;
  await api.tween(ms, (e, k) => {
    const t = k * ms, dt = (t - last) / 1000; last = t;
    clock.t += dt; clock.dc += 80 * dt; dots(api);
    if (sweep) trace(api, Math.min(1, k * 4));
  });
  trace(api, 1);
}
const hl = (api, sel) => { api.qa('.x2-hl').forEach(e => e.classList.remove('on')); if (sel) api.qa(sel).forEach(e => e.classList.add('on')); };
let nlog = 0;
const LOG = (api, cells) => api.log([++nlog, ...cells]);
const logReset = (api, empty) => { nlog = 0; api.cardB('บันทึก', 'อัปเดตพร้อมภาพ', api.logTable(['#', 'สิ่งที่เกิดขึ้น', 'ค่า'], empty)); };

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
const FX = {sw: 1, br: 0, pk: 0, rm: 0, mid: 0}; // trace sweep progress and which marks pulse
const sweep = () => { FX.sw = 0; };
function tick(api, t, dt) {
  clock.t += dt; clock.dc += 80 * dt; dots(api);
  if (FX.sw < 1) { FX.sw = Math.min(1, FX.sw + dt / .9); trace(api, FX.sw); }
  // the scope beam keeps redrawing the trace from left to right
  const k = (t * .7) % 1, vdiv = scaleOf(peakOf(S.w, S.a)), ky = (PH / 8) / vdiv, b = api.q('#x2-beam');
  b.setAttribute('cx', (PX + k * PW * Math.min(1, FX.sw)).toFixed(1));
  b.setAttribute('cy', (PY + PH / 2 - wave(S.w, S.a, S.f, k * Math.min(1, FX.sw) * MS / 1000) * ky).toFixed(1));
  const pu = (.45 + .55 * Math.abs(Math.sin(t * 4))).toFixed(2);
  api.q('#x2-br').style.strokeWidth = FX.br ? (2 + 2.5 * Math.abs(Math.sin(t * 4))).toFixed(1) : '';
  api.q('#x2-pk').style.strokeOpacity = FX.pk ? pu : '';
  api.q('#x2-rm').style.strokeOpacity = FX.rm ? pu : '';
  api.q('#x2-mid').style.opacity = FX.mid ? pu : 0;
  api.qa('.x2-hl.on').forEach(e => { e.style.strokeOpacity = (.5 + .5 * Math.sin(t * 6)).toFixed(2); });
}
function ptr(api, deg) {
  const [cx, cy] = I.P(3.2, 13.2, .76), a = deg * Math.PI / 180, [tx, ty] = I.P(3.2 + .55 * Math.cos(a), 13.2 + .55 * Math.sin(a), .76), p = api.q('#x2-ptr');
  p.setAttribute('x1', cx.toFixed(1)); p.setAttribute('y1', cy.toFixed(1)); p.setAttribute('x2', tx.toFixed(1)); p.setAttribute('y2', ty.toFixed(1));
}
async function dialTo(api, d) { const a0 = DIALA[S.dial] ?? -90, a1 = DIALA[d]; await api.tween(700, e => ptr(api, a0 + (a1 - a0) * e)); S.dial = d; meterUI(api); }
const say = (api, p, text, cls = '', dx = -60, dy = -60) => { const [x, y] = I.P(...p); api.pan(x); api.chip(x + dx, y + dy, text, cls); };
const scr = (api, text, cls = '') => { api.pan(PX + PW / 2); api.chip(PX + 20, PY + 26, text, cls); };
const P_MET = [3.2, 10.95, .76], P_PSU = [-4.75, -.7, 1.4];
const SEG = [
  [ // 1: DC and AC
    async api => { FX.mid = 0; hl(api, '#x2-hsrc'); scr(api, 'ไฟที่เจอในงานมีสองแบบ ไฟตรงกับไฟสลับ'); },
    async api => { S.w = 'dc'; S.dial = 'dc'; cardKind(api); meterUI(api, '12.00'); sweep(); scr(api, 'ไฟตรง DC เส้นนิ่ง ไหลทางเดียว ค่าคงที่'); LOG(api, ['แหล่งจ่ายทดลองจ่ายไฟตรง', '<b>12.00 V</b>']); },
    async api => { hl(api, '#x2-hsrc, #x2-hpsu, #x2-hdc'); scr(api, 'แบตเตอรี่ แหล่งจ่าย และรางไฟบนบอร์ด เป็นไฟตรง'); },
    async api => { hl(api, '#x2-hsrc'); S.w = 'sine'; S.dial = 'ac'; cardKind(api); meterUI(api, '12.00'); sweep(); scr(api, 'ไฟสลับ AC ขึ้นบวกแล้วลงลบ กลับทิศเป็นจังหวะ'); LOG(api, ['เปลี่ยนเป็นไฟสลับ', '<b>12.00 V</b> (RMS)']); },
    async api => { hl(api, '#x2-hac'); say(api, [-8.5, .3, .1], 'จุดสีม่วงบนสายไฟบ้าน ขยับไปแล้วขยับกลับ', '', -60, -70); LOG(api, ['ปลั๊กไฟบ้านเข้า PSU', 'AC 230 V']); },
    async api => { hl(api, '#x2-hdc'); say(api, [4, -1.1, .4], 'จุดเหลืองหลัง PSU วิ่งทางเดียว PSU แปลงเป็นไฟตรง 12 V', '', -120, -70); LOG(api, ['PSU จ่ายให้บอร์ด', 'DC 12 V']); },
    async api => { hl(api, '#x2-hpsu'); say(api, P_PSU, 'ไฟสลับเข้าแค่ถึง PSU หลังจากนั้นเป็นไฟตรง', '', -60, -50); },
    async api => { hl(api, '#x2-hac'); say(api, [-8.5, .3, .1], 'ไฟบ้านดูดคนได้ มือใหม่ไม่วัดเอง ถามพี่ก่อน', 'bad', -60, -70); }
  ],
  [ // 2: frequency and period
    async api => { S.f = 50; cardFreq(api); sweep(); scr(api, 'ไฟสลับขึ้นลงเป็นรอบ ๆ'); },
    async api => { scr(api, 'ความถี่ = จำนวนรอบใน 1 วินาที หน่วย Hz'); },
    async api => { scr(api, 'ไฟบ้านไทย 50 Hz คือ 50 รอบต่อวินาที'); LOG(api, ['ความถี่ 50 Hz', '50 รอบต่อวินาที']); },
    async api => { scr(api, 'คาบ = 1 ÷ ความถี่'); },
    async api => { FX.br = 1; scr(api, 'วงเล็บสีฟ้าครอบ 1 รอบ: 1 ÷ 50 = 20 ms'); LOG(api, ['คาบที่ 50 Hz', '<b>20.0 ms</b>']); },
    async api => { FX.br = 0; sweep(); scr(api, 'จอกว้าง 40 ms จึงเห็น 2 รอบเต็ม'); },
    async api => { S.f = 60; cardFreq(api); sweep(); FX.br = 1; scr(api, '60 Hz คาบสั้นลงเหลือราว 16.7 ms'); LOG(api, ['ความถี่ 60 Hz', '<b>16.7 ms</b>']); },
    async api => {
      FX.br = 1; scr(api, 'ความถี่สูงขึ้น คาบสั้นลง');
      await api.tween(3000, e => { S.f = Math.round(25 + 75 * e); trace(api); }); await api.sleep(700);
      await api.tween(1200, e => { S.f = Math.round(100 - 50 * e); trace(api); }); S.f = 50; cardFreq(api); trace(api); FX.br = 0;
    }
  ],
  [ // 3: peak and RMS
    async api => { S.w = 'sine'; S.a = 12; cardRms(api); meterUI(api, '12.00'); sweep(); hl(api, '#x2-hsrc'); scr(api, 'ป้าย 12 V AC ไม่ใช่จุดสูงสุดของคลื่น'); },
    async api => { scr(api, 'เลขบนป้ายคือ RMS ร้อนเท่าไฟตรงกี่โวลต์'); },
    async api => { FX.rm = 1; hl(api, '#x2-hmet'); scr(api, 'เส้นประเขียว RMS 12 V มิเตอร์ก็อ่าน 12 V'); },
    async api => { FX.rm = 0; FX.pk = 1; hl(api); scr(api, 'เส้นประแดง ยอดคลื่น = RMS × 1.414'); },
    async api => { scr(api, '12 × 1.414 ≈ 17 V สูงกว่าเลขบนป้าย'); LOG(api, ['ยอดคลื่นของ 12 V AC', '<b>16.97 V</b>']); },
    async api => { S.a = 230; cardRms(api); meterUI(api, '230.0'); sweep(); scr(api, 'ไฟบ้าน 230 V ยอดคลื่นราว 325 V', 'bad'); LOG(api, ['ยอดคลื่นของไฟบ้าน 230 V', '<b>325.3 V</b>']); },
    async api => { FX.pk = 0; FX.mid = 1; S.a = 12; cardRms(api); meterUI(api, '12.00'); sweep(); scr(api, 'ค่าเฉลี่ยตรง ๆ = 0 ครึ่งบวกหักล้างครึ่งลบ'); },
    async api => { FX.mid = 0; FX.rm = 1; FX.pk = 1; scr(api, 'ป้ายคือ RMS ยอดจริงสูงกว่าราว 1.4 เท่า'); }
  ],
  [ // 4: reading AC on a meter
    async api => { S.w = 'sine'; S.a = 12; S.type = 'trms'; cardMeter(api); hl(api, '#x2-hmet'); say(api, P_MET, 'มือใหม่วัดไฟสลับแล้วได้ศูนย์', 'may', 40, -50); },
    async api => { await dialTo(api, 'dc'); meterUI(api, '0.00'); say(api, P_MET, 'ปุ่มหมุนชี้ V ขีดตรง คือโหมดไฟตรง', '', 40, -50); },
    async api => { cardMeter(api); say(api, P_MET, 'V⎓ แสดงค่าเฉลี่ย ไฟสลับจึงขึ้น 0.00 V', 'bad', 40, -50); LOG(api, ['วัด 12 V AC ด้วยโหมด V⎓', '<b>0.00 V</b>']); },
    async api => { await dialTo(api, 'ac'); meterUI(api, '12.00'); cardMeter(api); say(api, P_MET, 'หมุนไปที่ V~ ได้ 12.00 V', '', 40, -50); LOG(api, ['วัด 12 V AC ด้วยโหมด V~', '<b>12.00 V</b>']); },
    async api => { S.w = 'sq'; S.a = 10; S.type = 'avg'; sweep(); meterUI(api, '11.10'); cardMeter(api); say(api, P_MET, 'คลื่นสี่เหลี่ยม มิเตอร์แบบเฉลี่ยได้ 11.1 V สูงไป', 'may', 40, -50); LOG(api, ['คลื่นสี่เหลี่ยม ±10 V มิเตอร์แบบเฉลี่ย', '<b>11.10 V</b>']); },
    async api => { S.type = 'trms'; meterUI(api, '10.00'); cardMeter(api); say(api, P_MET, 'true RMS คิดจากรูปคลื่นจริง ได้ 10.0 V', '', 40, -50); LOG(api, ['คลื่นสี่เหลี่ยม ±10 V มิเตอร์ true RMS', '<b>10.00 V</b>']); },
    async api => { say(api, P_MET, 'สองเครื่องอ่านไม่ตรงกัน ถามก่อนว่าเครื่องไหน true RMS', 'may', 40, -50); },
    async api => { hl(api, '#x2-hsrc, #x2-hmet'); say(api, P_MET, 'ดูป้ายก่อน แล้วตั้งปุ่มหมุนให้ตรงกับไฟ', '', 40, -50); }
  ]
];
const LABSEG = [
  async api => { hl(api, '#x2-hsrc'); say(api, [-5.4, 11.1, 1.25], 'ป้ายบนชิ้นงานบอกชนิดของไฟ', '', -40, -60); },
  async api => { hl(api, '#x2-hmet'); say(api, P_MET, 'ตั้งปุ่มหมุนให้ตรงกับไฟนั้น', '', 40, -50); },
  async api => { hl(api); scr(api, 'คลื่นที่ไม่ใช่ไซน์ ลองเทียบแบบเฉลี่ยกับ true RMS'); },
  async api => { hl(api, '#x2-hsrc'); say(api, [-5.4, 11.1, 1.25], 'ไฟบ้าน คำตอบคือไม่วัด แล้วเรียกพี่', 'bad', -40, -60); },
  async api => { hl(api, '#x2-hmet'); say(api, P_MET, 'กดวัด แล้วดูตัวเลขบนจอ', '', 40, -50); }
];

/* ---------- step cards ---------- */
function refresh(api) { trace(api); meterUI(api, curRead()); }
function cardKind(api) {
  api.cardA('ไฟสองแบบ', 'กดเลือก แล้วดูจอสโคป', `<div class="defs"><button data-w="dc" aria-pressed="${S.w === 'dc'}">ไฟตรง DC 12 V</button><button data-w="sine" aria-pressed="${S.w === 'sine'}">ไฟสลับ AC 12 V</button></div>
   <p class="defnote">${S.w === 'dc' ? 'ไฟตรงเป็นเส้นนิ่งบนจอ เพราะไหลไปทางเดียวตลอด ตัวอย่างคือไฟจากแบตเตอรี่ แหล่งจ่าย และรางไฟบนบอร์ด' : 'ไฟสลับขึ้นไปฝั่งบวกแล้วลงมาฝั่งลบเป็นจังหวะ เพราะกลับทิศไปมาตลอด ตัวอย่างคือไฟบ้าน'}<br>ในสวิตช์ AI ไฟสลับเข้ามา<b>แค่ถึง PSU</b> ส่วนที่เหลือในเครื่องใช้ไฟตรง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-w]'); if (b) { S.w = b.dataset.w; S.dial = S.w === 'dc' ? 'dc' : 'ac'; refresh(api); cardKind(api); } };
}
function cardFreq(api) {
  const T = 1000 / S.f;
  api.cardA('ความถี่กับคาบ', 'เลื่อนความถี่', `<label class="x2-sl">ความถี่ <input id="x2f" type="range" min="10" max="100" step="1" value="${S.f}"> <b>${S.f} Hz</b></label>
   <div class="defs" style="padding-top:0"><button data-f="50" aria-pressed="${S.f === 50}">50 Hz ไฟบ้านไทย</button><button data-f="60" aria-pressed="${S.f === 60}">60 Hz</button></div>
   <div class="x2-big">${T.toFixed(1)} <small>ms ต่อ 1 รอบ</small></div>
   <p class="defnote">คาบเท่ากับ 1 ÷ ${S.f} = ${(1 / S.f).toFixed(4)} วินาที หรือ <b>${T.toFixed(1)} ms</b> จอสโคปนี้กว้าง 40 ms จึงเห็นคลื่น ${(MS / T).toFixed(1)} รอบ</p>`);
  const set = v => { S.f = v; refresh(api); cardFreq(api); };
  api.A.oninput = e => { if (e.target.id === 'x2f') { set(+e.target.value); document.getElementById('x2f').focus(); } };
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (b) set(+b.dataset.f); };
}
function cardRms(api) {
  const st = stats('sine', S.a, S.f), mains = S.a >= 200;
  api.cardA('ยอดคลื่นกับค่า RMS', 'คลื่นไซน์ คำนวณจากจุดจริง 1,000 จุด', `<label class="x2-sl">RMS <input id="x2a" type="range" min="1" max="30" step="0.5" value="${Math.min(S.a, 30)}"> <b>${S.a} V</b></label>
   <div class="defs" style="padding-top:0"><button data-a="12" aria-pressed="${S.a === 12}">12 V AC</button><button data-a="230" aria-pressed="${S.a === 230}">ไฟบ้าน 230 V</button></div>
   <div class="kv x2-kv"><div>ยอดคลื่น</div><div>${S.a} × 1.414 = <b>${fmt(st.peak)} V</b></div><div>√(ค่าเฉลี่ยของ v²)</div><div><b>${fmt(st.rms)} V</b> ตรงกับเลขบนป้าย</div><div>ค่าเฉลี่ยตรง ๆ</div><div>${fmt(st.mean)} V เพราะครึ่งบวกกับครึ่งลบหักล้างกัน</div></div>
   ${mains ? `<p class="defnote">${api.res('ไฟบ้าน', 'bad')} ยอดคลื่นขึ้นไปถึงราว <b>325 V</b> ไฟนี้ดูดคนได้ มือใหม่จึง<b>ไม่วัดไฟบ้าน</b></p>` : `<p class="defnote">ไฟ ${S.a} V AC ทำให้ตัวต้านทานร้อนได้เท่ากับไฟตรง ${S.a} V</p>`}`);
  const set = v => { S.a = v; S.w = 'sine'; refresh(api); cardRms(api); };
  api.A.oninput = e => { if (e.target.id === 'x2a') { set(+e.target.value); document.getElementById('x2a').focus(); } };
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (b) set(+b.dataset.a); };
}
function cardMeter(api) {
  const r = meterRead(S.w, S.a, S.f, S.dial, S.type), st = r.st, shown = curRead();
  const right = S.dial === 'ac' && (S.w === 'sine' || S.type === 'trms');
  let note;
  if (S.dial === 'dc') note = `โหมด V⎓ แสดง<b>ค่าเฉลี่ย</b> ไฟสลับขึ้นบวกเท่าไรก็ลงลบเท่านั้น มิเตอร์จึงขึ้น ${fmt(st.mean)} V ซึ่งไม่ได้แปลว่าไม่มีไฟ`;
  else if (S.type === 'avg') note = `มิเตอร์แบบเฉลี่ยคำนวณ 1.11 × ค่าเฉลี่ยของ |v| = 1.11 × ${fmt(st.mabs)} = <b>${fmt(r.v)} V</b> ${S.w === 'sine' ? 'ค่านี้ถูกเพราะเป็นคลื่นไซน์' : `แต่ค่าจริงคือ ${fmt(st.rms)} V มิเตอร์จึงอ่าน<b>สูงไปราว ${Math.round((r.v / st.rms - 1) * 100)}%</b>`}`;
  else note = `มิเตอร์ true RMS คิดจากรูปคลื่นจริง จึงได้ <b>${fmt(st.rms)} V</b>`;
  api.cardA('มิเตอร์อ่านไฟสลับ', 'ตั้งปุ่มหมุนและชนิดมิเตอร์', `<div class="x2-lab">รูปคลื่น</div><div class="defs">${[['sine', 'ไซน์ 12 V AC'], ['sq', 'สี่เหลี่ยม ±10 V']].map(([k, n]) => `<button data-w="${k}" aria-pressed="${S.w === k}">${n}</button>`).join('')}</div>
   <div class="x2-lab">ปุ่มหมุนและชนิดมิเตอร์</div><div class="defs">${[['dc', 'V⎓'], ['ac', 'V~']].map(([k, n]) => `<button data-d="${k}" aria-pressed="${S.dial === k}">${n}</button>`).join('')}${[['avg', 'แบบเฉลี่ย'], ['trms', 'true RMS']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${S.type === k}">${n}</button>`).join('')}</div>
   <div class="x2-big">${shown} <small>V</small> ${api.res(right ? 'อ่านถูก' : 'อ่านผิด', right ? 'ok' : 'bad')}</div><p class="defnote">${note}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-w],[data-d],[data-t]'); if (!b) return;
    if (b.dataset.w) { S.w = b.dataset.w; S.a = S.w === 'sq' ? 10 : 12; } if (b.dataset.d) S.dial = b.dataset.d; if (b.dataset.t) S.type = b.dataset.t;
    refresh(api); cardMeter(api); LOG(api, [`${WN[S.w]} ตั้ง ${DN(S.dial)} มิเตอร์${TN(S.type)}`, `<b>${api.q('#x2-mv').textContent} V</b>`]);
  };
}
const CARDS = [cardKind, cardFreq, cardRms, cardMeter];

/* ---------- lab ---------- */
function labCard(api) {
  const t = TASKS[S.task];
  api.cardA('งานวัดที่ได้รับ', 'อ่านป้าย แล้วตั้งมิเตอร์', `<div class="x2-task"><small>ป้ายบนชิ้นงาน (ตัวอย่าง)</small><b>${E(t.n)}</b></div>
   <div class="x2-lab">ปุ่มหมุน</div><div class="defs">${[['dc', 'V⎓'], ['ac', 'V~'], ['skip', 'ไม่วัด แล้วเรียกพี่']].map(([k, n]) => `<button data-d="${k}" aria-pressed="${S.dial === k}">${n}</button>`).join('')}</div>
   <div class="x2-lab">มิเตอร์ที่หยิบมา</div><div class="defs">${[['avg', 'แบบเฉลี่ย'], ['trms', 'true RMS']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${S.type === k}">${n}</button>`).join('')}<button data-new="1">สุ่มงานใหม่</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-d],[data-t],[data-new]'); if (!b) return;
    if (b.dataset.d) S.dial = b.dataset.d; if (b.dataset.t) S.type = b.dataset.t;
    if (b.dataset.new) { S.task = (S.task + 1 + Math.floor(Math.random() * 3)) % TASKS.length; labTask(api); }
    meterUI(api); labCard(api);
  };
}
function labTask(api) {
  const t = TASKS[S.task]; S.last = null;
  S.w = t.w === 'mains' ? 'sine' : t.w; S.a = t.a; S.f = 50;
  api.q('#x2-srcn').textContent = t.n; trace(api); meterUI(api, '0.00');
  api.side(labSide(api));
}
function judge() {
  const t = TASKS[S.task];
  if (t.w === 'mains') return S.dial === 'skip' ? {ok: true, h: 'ถูกแล้ว งานนี้ไม่วัด', m: 'ไฟบ้าน 230 V มียอดคลื่นราว 325 V และดูดคนได้ มือใหม่จึงไม่วัดเอง งานแบบนี้ให้คนที่ได้รับอนุญาตทำ และควรถามพี่ที่หน้างานก่อน'} : {ok: false, stop: true, h: 'หยุดก่อน ห้ามแตะ', m: 'ป้ายบอกว่าเป็นไฟบ้าน 230 V มือใหม่ไม่วัดไฟบ้านและไม่เปิด PSU งานนี้ต้องให้คนที่ได้รับอนุญาตทำ'};
  if (S.dial === 'skip') return {ok: false, h: 'งานนี้วัดได้', m: 'ป้ายนี้ไม่ใช่ไฟบ้าน จึงฝึกวัดตามขั้นตอนได้ ให้อ่านป้ายว่าเป็น AC หรือ DC แล้วตั้งปุ่มหมุนให้ตรงกับไฟนั้น'};
  const r = meterRead(S.w, S.a, S.f, S.dial, S.type);
  if (t.w === 'dc') return S.dial === 'dc' ? {ok: true, r, h: 'ถูกต้อง', m: 'ไฟตรงต้องวัดด้วยโหมด V⎓ มิเตอร์จึงขึ้นค่าจริง'} : {ok: false, r, h: 'ตั้ง V~ ไปวัดไฟตรง', m: 'การตั้ง V~ ไปวัดไฟตรงทำให้ได้เลขแปลก ๆ ป้ายบอกว่าเป็น DC จึงต้องตั้ง V⎓'};
  if (S.dial === 'dc') return {ok: false, r, h: 'โหมด V DC อ่านไฟสลับได้ 0', m: 'ห้ามรายงานว่าไม่มีไฟ เพราะแค่ตั้งโหมดผิด ไฟสลับต้องวัดด้วย V~'};
  if (t.w === 'sq' && S.type === 'avg') return {ok: false, r, h: 'มิเตอร์แบบเฉลี่ยอ่านคลื่นสี่เหลี่ยมสูงไป', m: `มิเตอร์ขึ้น ${fmt(r.v)} V แต่ค่าจริงคือ ${fmt(r.st.rms)} V เพราะมิเตอร์แบบเฉลี่ยอ่านถูกเฉพาะคลื่นไซน์ งานนี้ควรใช้ true RMS`};
  return {ok: true, r, h: 'ถูกต้อง', m: `มิเตอร์ขึ้น ${fmt(r.v)} V ${t.w === 'sq' ? 'เพราะ true RMS คิดจากรูปคลื่นจริง' : 'เพราะเป็นคลื่นไซน์ มิเตอร์ทั้งสองแบบจึงอ่านได้เท่ากัน'}`};
}
function labSide(api) {
  const j = S.last;
  return `<div class="blk stepc"><h3><i>~</i>อ่านป้าย ตั้งมิเตอร์ แล้ววัด</h3><p>อ่านป้ายบนชิ้นงานก่อนว่าเป็น <b>AC หรือ DC</b> แล้วตั้งปุ่มหมุนให้ตรงกับไฟนั้น จากนั้นกด <b>วัด</b> ถ้าป้ายบอกว่าเป็นไฟบ้าน มือใหม่<b>ไม่วัดเอง</b></p></div>
   ${j ? `<div class="blk"><div class="x2-res ${j.ok ? 'ok' : 'bad'}"><b>${E(j.h)}</b><p>${E(j.m)}</p></div></div>` : ''}
   <div class="blk"><h4 class="x2-h4">ถ้าอ่านได้ 0 V ควรเช็กอะไรก่อน</h4><ul class="x2-ul"><li>ดูป้ายว่าไฟที่จะวัดเป็น AC หรือ DC</li><li>ดูว่าปุ่มหมุนอยู่ที่ <code>V⎓</code> หรือ <code>V~</code> ตรงกับไฟนั้นไหม</li><li>ถ้าไฟสลับมีรูปคลื่นที่ไม่ใช่ไซน์ ให้ใช้มิเตอร์ <b>true RMS</b></li></ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-2',
  title: 'ไฟตรง (DC) กับไฟสลับ (AC)',
  sub: 'ไฟสองแบบนี้อ่านตัวเลขและตั้งมิเตอร์ไม่เหมือนกัน ถ้าตั้งโหมดผิด มิเตอร์อาจขึ้น **0 V ทั้งที่มีไฟอยู่จริง**',
  cap: 'ภาพตัวอย่าง จุดสีม่วงบนสายไฟบ้านขยับไปกลับช้ากว่าของจริงมาก เพราะไฟจริงกลับทิศ 50 รอบต่อวินาที',
  alt: 'ปลั๊กไฟบ้านต่อสายเข้า PSU แล้ว PSU จ่ายไฟตรงให้บอร์ด ด้านหน้ามีแหล่งจ่ายทดลอง สโคป และมัลติมิเตอร์',
  view: [1040, 580],
  css: `
#scene .x2-pcb{fill:#2f8a57!important;stroke:#165c35!important}
#scene .x2-gry.ft{fill:#eceef0!important}#scene .x2-gry.fl{fill:#d3d7db!important}#scene .x2-gry.fr{fill:#b7bdc3!important}#scene .x2-gry{stroke:#5c636a!important}
#scene .x2-bei.ft{fill:#e8dcb8!important}#scene .x2-bei.fl{fill:#d6c79a!important}#scene .x2-bei.fr{fill:#bfae7c!important}#scene .x2-bei{stroke:#6b5a2a!important}
#scene .x2-dmm.ft{fill:#f2c230!important}#scene .x2-dmm.fl{fill:#dba91c!important}#scene .x2-dmm.fr{fill:#b98a10!important}#scene .x2-dmm{stroke:#7a5a08!important}
#scene #x2-beam{fill:#eaffd0;stroke:var(--y);stroke-width:2}
#scene .x2-midl{stroke:#6cc5ff;stroke-width:2;stroke-dasharray:6 4}
#scene .x2-rail{fill:var(--r)}
#scene .x2-cord{fill:none;stroke:var(--ink2);stroke-width:5;stroke-linejoin:round}
#scene .x2-wr{fill:none;stroke:var(--r);stroke-width:3;stroke-linejoin:round}
#scene .x2-wb{fill:none;stroke:var(--ink);stroke-width:3;stroke-linejoin:round}
#scene .x2-ac circle{fill:#b98cff;stroke:#4b2a8a}
#scene .x2-dc circle{fill:var(--y);stroke:#8a6200}
#scene .x2-lcd{fill:var(--gsoft);stroke:var(--fs);stroke-width:1}
#scene .x2-mt{font:700 17px var(--mono);fill:var(--ink)}
#scene .x2-st{font:600 11px var(--mono);fill:var(--ink)}
#scene .x2-ring{fill:#222a3a;stroke:var(--fs)}
#scene #x2-ptr{stroke:var(--y);stroke-width:4;stroke-linecap:round}
#scene .x2-dl{font:700 12px var(--mono);fill:var(--ink2)}#scene .x2-dl.on{fill:var(--blue)}
#scene .x2-typ{font:600 11px var(--mono);fill:var(--blue)}
#scene .x2-lead{fill:none;stroke-width:3}
#scene .x2-panel{fill:#0d1b2a;stroke:var(--fs);stroke-width:1.5}
#scene .x2-g{stroke:#2a4058;stroke-width:1}#scene .x2-g.c{stroke:#3d5a7a}
#scene #x2-tr{fill:none;stroke:#f5d33a;stroke-width:2.6;stroke-linejoin:round}
#scene #x2-pk{stroke:#ff8080;stroke-width:1.6;stroke-dasharray:6 4}#scene #x2-rm{stroke:#5fe39a;stroke-width:1.6;stroke-dasharray:6 4}
#scene #x2-pkt{font:600 12px var(--mono);fill:#ff9a9a}#scene #x2-rmt{font:600 12px var(--mono);fill:#7af0b0}
#scene #x2-br{fill:none;stroke:#8fb8ff;stroke-width:2}#scene #x2-brt{font:600 12px var(--mono);fill:#a9c8ff;paint-order:stroke;stroke:#0e1726;stroke-width:4px;stroke-linejoin:round}
#scene #x2-ro{font:500 11.5px var(--mono);fill:#9fb3c8;white-space:pre}
#scene .x2-leader{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene .x2-bnc{fill:#c9ced6;stroke:var(--fs)}
#scene .x2-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x2-hl.on{opacity:1}
#scene .x2-tag{font:600 12.5px var(--sans);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}#scene .x2-halo{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x2-tag.ac{fill:#7a4fd0}#scene .x2-tag.dc{fill:var(--r)}
.x2-lab{padding:12px 16px 0;font-size:13px;color:var(--ink2)}
.x2-lab+.defs{padding-top:6px}
.x2-big{font:600 30px/1.2 var(--mono);padding:4px 16px 8px;color:var(--blue);display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.x2-big small{font:500 14px var(--sans);color:var(--ink2)}
.x2-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 16px;font-size:14px}
.x2-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x2-sl b{font:600 14px var(--mono);min-width:64px}
.x2-kv{padding:0 16px 8px}
.x2-task{margin:12px 16px 0;padding:10px 12px;border:1.5px dashed var(--line);display:flex;flex-direction:column}
.x2-task small{color:var(--ink2);font-size:12.5px}.x2-task b{font-size:17px}
.x2-res{padding:10px 12px;border-left:4px solid}.x2-res.ok{border-color:var(--g);background:var(--gsoft)}.x2-res.bad{border-color:var(--r);background:var(--rsoft)}
.x2-res p{color:var(--ink);margin-top:4px}
.x2-h4{margin:0 0 8px;font:600 13.5px var(--sans);color:var(--ink2)}
.x2-ul{margin:0;padding-left:18px;font-size:14.5px}
`,
  steps: [
    {t: 'DC ไหลทางเดียว AC กลับทิศ',
      photos: [{f: 'power_cord_c13.jpg', t: 'สายไฟ AC ของเครื่อง ปลายหนึ่งเป็นปลั๊กเสียบผนัง อีกปลายเป็นหัว C13 ที่เสียบเข้า PSU ไฟในสายนี้เป็นไฟสลับ'}, {f: 'psu_module_pulled.jpg', t: 'ป้ายของ PSU เขียน INPUT 100-240V 50/60Hz คือไฟสลับขาเข้า และ OUTPUT +12V คือไฟตรงขาออก'}],
      p: 'ไฟตรง (`DC`) ไหลไปทางเดียวและมีค่านิ่ง เช่น ไฟจากแบตเตอรี่ แหล่งจ่ายตั้งโต๊ะ และรางไฟบนบอร์ด ส่วนไฟสลับ (`AC`) กลับทิศไปมาเป็นจังหวะ เช่น ไฟบ้าน ในสวิตช์ AI **ไฟสลับเข้ามาแค่ถึง PSU** หลังจากนั้นทั้งเครื่องใช้ไฟตรง',
      say: ['ไฟฟ้าที่เราเจอในงานมีสองแบบ คือไฟตรงกับไฟสลับ',
        'ดูที่จอสโคปด้านขวาบน ตอนนี้เส้นสีเหลืองเป็นเส้นนิ่ง นี่คือไฟตรงหรือ DC ซึ่งไหลไปทางเดียวและมีค่าคงที่',
        'แบตเตอรี่ แหล่งจ่ายตั้งโต๊ะ และรางไฟบนบอร์ด ล้วนเป็นไฟตรง',
        'ต่อมาเส้นบนจอเปลี่ยนเป็นคลื่นที่ขึ้นไปฝั่งบวกแล้วลงมาฝั่งลบ นี่คือไฟสลับหรือ AC ซึ่งกลับทิศไปมาเป็นจังหวะ',
        'ไฟบ้านที่ออกจากปลั๊กเป็นไฟสลับ ลองดูจุดสีม่วงบนสายไฟบ้าน มันขยับไปแล้วขยับกลับ ไม่ได้วิ่งไปทางเดียว',
        'ส่วนจุดสีเหลืองบนสายแดงหลัง PSU วิ่งไปทางเดียว เพราะ PSU แปลงไฟสลับเป็นไฟตรง 12 โวลต์ให้บอร์ด',
        'ในสวิตช์ AI ไฟสลับเข้ามาแค่ถึง PSU เท่านั้น ส่วนอื่นในเครื่องเป็นไฟตรงทั้งหมด',
        'ไฟบ้านดูดคนได้ มือใหม่จึงไม่วัดไฟบ้านเอง ถ้างานไหนต้องยุ่งกับไฟบ้าน ให้ถามพี่ที่หน้างานก่อนเสมอ'],
      kv: [['DC บนจอสโคป', 'เป็นเส้นนิ่งที่ไม่ข้ามศูนย์'], ['AC บนจอสโคป', 'ขึ้นไปฝั่งบวกแล้วลงมาฝั่งลบสลับกันเป็นจังหวะ'], ['หลังเครื่องสวิตช์', 'ไฟสลับเข้าที่ช่องเสียบสายไฟของ PSU แล้ว PSU แปลงเป็นไฟตรงอยู่ข้างใน']],
      mis: ['ไฟบ้าน **230 V** เป็นไฟที่ดูดคนได้ มือใหม่จึงไม่ควรวัดไฟบ้านและไม่ควรเปิด PSU งานแบบนี้ให้คนที่ได้รับอนุญาตทำตามขั้นตอนของหน้างาน'],
      q: {q: 'ในสวิตช์ AI ไฟสลับเดินทางไปถึงตรงไหน', o: ['ไปถึงชิปทุกตัว', 'ไปแค่ถึง PSU', 'ไปถึงพัดลมทุกตัว'], a: 1, w: 'ไฟสลับเข้ามาที่ PSU แล้ว PSU แปลงเป็นไฟตรง ส่วนอื่นในเครื่องจึงใช้ไฟตรงทั้งหมด'}},
    {t: 'ความถี่กับคาบ',
      photos: [{f: 'oscilloscope.jpg', t: 'จอสโคปแสดงคลื่นเป็นรอบ ๆ และปุ่ม TIME/DIV ตรงกลางใช้ตั้งเวลาต่อช่อง จึงนับได้ว่าหนึ่งรอบกินเวลากี่ช่อง'}],
      p: '**ความถี่** คือจำนวนรอบที่คลื่นขึ้นลงครบในหนึ่งวินาที มีหน่วยเป็น `Hz` ไฟบ้านในไทยใช้ **50 Hz** ส่วน**คาบ**คือเวลาที่คลื่นใช้ในหนึ่งรอบ ซึ่งหาได้จาก 1 ÷ ความถี่',
      say: ['ไฟสลับขึ้นลงเป็นรอบ ๆ เราจึงต้องรู้ว่ามันขึ้นลงเร็วแค่ไหน',
        'ความถี่คือจำนวนรอบที่คลื่นขึ้นลงครบในหนึ่งวินาที มีหน่วยเป็นเฮิรตซ์ เขียนว่า Hz',
        'ไฟบ้านในไทยเป็น 50 เฮิรตซ์ แปลว่าคลื่นขึ้นลงครบ 50 รอบในหนึ่งวินาที',
        'คาบคือเวลาของหนึ่งรอบ ซึ่งหาได้จาก 1 หารด้วยความถี่',
        'ดูวงเล็บสีฟ้าใต้จอสโคป มันครอบคลื่นหนึ่งรอบพอดี ที่ 50 เฮิรตซ์ คาบคือ 1 หาร 50 ได้ 0.02 วินาที หรือ 20 มิลลิวินาที',
        'จอนี้กว้าง 40 มิลลิวินาที เราจึงเห็นคลื่นสองรอบเต็ม',
        'พอเปลี่ยนเป็น 60 เฮิรตซ์ คาบจะสั้นลงเหลือราว 16.7 มิลลิวินาที และจอเดิมจะเห็นคลื่นมากขึ้น',
        'จำไว้ว่าความถี่ยิ่งสูง คาบก็ยิ่งสั้น เพราะคาบเท่ากับ 1 หารด้วยความถี่'],
      kv: [['50 Hz', 'คาบเท่ากับ 1 ÷ 50 = 0.02 วินาที หรือ 20 ms'], ['60 Hz', 'คาบสั้นลงเหลือราว 16.7 ms'], ['ความถี่สูงขึ้น', 'คาบจะสั้นลง จอเดิมจึงเห็นจำนวนรอบมากขึ้น']],
      mis: [],
      q: {q: 'ไฟ 50 Hz หนึ่งรอบใช้เวลาเท่าไร', o: ['50 ms', '20 ms', '2 ms'], a: 1, w: 'คาบเท่ากับ 1 ÷ 50 = 0.02 วินาที ซึ่งเท่ากับ 20 ms'}},
    {t: 'ค่า RMS ไม่ใช่ยอดคลื่น',
      photos: [{f: 'scr_scope_square.jpg', t: 'คลื่นไซน์ด้านบนขึ้นไปถึงยอดแล้วลงมาฝั่งลบ ระยะจากเส้นกลางถึงยอดคือยอดคลื่น ซึ่งสูงกว่าค่า RMS'}],
      p: 'ป้าย 12 V AC **ไม่ได้แปลว่ายอดคลื่นสูง 12 V** แต่แปลว่าไฟนี้ทำให้ตัวต้านทานร้อนได้เท่ากับไฟตรง 12 V ตัวเลขแบบนี้เรียกว่า `RMS` สำหรับคลื่นไซน์ ยอดคลื่นจะเท่ากับ RMS × √2 หรือราว 1.414 เท่า',
      say: ['ป้ายของไฟสลับมักเขียนว่า 12 V AC แต่ตัวเลขนี้ไม่ใช่จุดสูงสุดของคลื่น',
        'ตัวเลขบนป้ายคือค่า RMS ซึ่งบอกว่าไฟนี้ทำให้ตัวต้านทานร้อนได้เท่ากับไฟตรงกี่โวลต์',
        'ดูเส้นประสีเขียวบนจอสโคป นั่นคือระดับ RMS 12 โวลต์ และมิเตอร์ก็อ่านได้ 12 โวลต์ตรงกัน',
        'ส่วนเส้นประสีแดงคือยอดคลื่น สำหรับคลื่นไซน์ ยอดคลื่นเท่ากับค่า RMS คูณ 1.414',
        'ตัวอย่างเช่น 12 คูณ 1.414 ได้ราว 17 โวลต์ ยอดคลื่นจึงสูงกว่าเลขบนป้ายพอสมควร',
        'ไฟบ้าน 230 โวลต์ก็เป็นแบบเดียวกัน ยอดคลื่นของมันขึ้นไปถึงราว 325 โวลต์',
        'ถ้าเอาค่าของคลื่นมาเฉลี่ยตรง ๆ จะได้ศูนย์ เพราะครึ่งบวกกับครึ่งลบหักล้างกัน',
        'จำไว้ว่าเลขบนป้ายไฟสลับคือค่า RMS และยอดคลื่นจริงสูงกว่านั้นราว 1.4 เท่า'],
      kv: [['12 V AC', 'ยอดคลื่นสูงราว 17 V'], ['ไฟบ้าน 230 V', 'ยอดคลื่นสูงถึงราว **325 V**'], ['ค่าเฉลี่ยตรง ๆ', 'ได้ 0 เพราะครึ่งบวกกับครึ่งลบหักล้างกัน']],
      mis: ['ไฟบ้าน 230 V ไม่ได้สูงสุดแค่ 230 V เพราะยอดคลื่นขึ้นไปถึงราว **325 V** ไฟนี้ดูดคนได้ มือใหม่จึงไม่ควรวัด'],
      q: {q: 'คลื่นไซน์ 12 V AC (ค่า RMS) มียอดคลื่นราวเท่าไร', o: ['12 V', '17 V', '24 V'], a: 1, w: 'ยอดคลื่นเท่ากับ RMS × 1.414 คือ 12 × 1.414 ได้ราว 17 V'}},
    {t: 'ตั้งมิเตอร์ให้ตรงกับไฟ',
      photos: [{f: 'dmm.jpg', t: 'หน้าปัดมีตำแหน่ง V ขีดตรงกับ V คลื่นแยกกัน และใต้จอเขียนว่า True RMS Multimeters'}, {f: 'scr_scope_square.jpg', t: 'คลื่นสี่เหลี่ยมด้านล่างไม่ใช่คลื่นไซน์ มิเตอร์แบบเฉลี่ยจึงอ่านคลื่นแบบนี้คลาดเคลื่อน'}],
      p: 'โหมด `V⎓` แสดง**ค่าเฉลี่ย** และไฟสลับขึ้นบวกเท่าไรก็ลงลบเท่านั้น โหมดนี้จึงอ่านไฟสลับได้ 0 ถ้าจะวัดไฟสลับต้องหมุนไปที่ `V~` มิเตอร์**แบบเฉลี่ย**หาค่าเฉลี่ยแล้วคูณ 1.11 จึงอ่านถูกเฉพาะคลื่นไซน์ ถ้าคลื่นเป็นรูปอื่นต้องใช้ **true RMS** ที่คิดจากรูปคลื่นจริง',
      say: ['เรื่องนี้เกิดกับมือใหม่บ่อยที่สุด คือวัดไฟสลับแล้วมิเตอร์ขึ้นศูนย์',
        'ดูที่ปุ่มหมุนของมิเตอร์ ตอนนี้ชี้อยู่ที่ V ขีดตรง ซึ่งเป็นโหมดวัดไฟตรง',
        'โหมดไฟตรงแสดงค่าเฉลี่ย และไฟสลับมีครึ่งบวกกับครึ่งลบหักล้างกัน จอจึงขึ้น 0.00 โวลต์ ทั้งที่ไฟมีอยู่จริง',
        'พอหมุนไปที่ V ที่มีรูปคลื่น ซึ่งเป็นโหมดวัดไฟสลับ จอก็ขึ้น 12 โวลต์ถูกต้อง',
        'ต่อไปเป็นคลื่นสี่เหลี่ยมบวกลบ 10 โวลต์ มิเตอร์แบบเฉลี่ยหาค่าเฉลี่ยแล้วคูณ 1.11 จึงได้ 11.1 โวลต์ ซึ่งสูงไปราว 10 เปอร์เซ็นต์',
        'มิเตอร์แบบ true RMS คิดจากรูปคลื่นจริง จึงอ่านได้ 10 โวลต์ถูกต้อง',
        'ถ้ามิเตอร์สองเครื่องอ่านไฟสลับได้ไม่ตรงกัน ให้ถามก่อนว่าเครื่องไหนเป็น true RMS',
        'จำไว้ว่าก่อนวัด ต้องดูป้ายว่าเป็นไฟตรงหรือไฟสลับ แล้วตั้งปุ่มหมุนให้ตรงกับไฟนั้น'],
      kv: [['คลื่นไซน์', 'มิเตอร์ทั้งสองแบบอ่านได้ถูก'], ['คลื่นสี่เหลี่ยม', 'มิเตอร์แบบเฉลี่ยอ่าน**สูงไปราว 10%**'], ['กระแสที่มียอดแหลม', 'มิเตอร์แบบเฉลี่ยอ่านต่ำไปได้ราว 40% (ตัวเลขจากตารางตัวอย่างของ Fluke ไม่ใช่ค่าตายตัวทุกเครื่อง)'], ['ripple หรือแรงดันตอนเปิดเครื่อง', 'มิเตอร์แสดงได้แค่เลขตัวเดียว จึงต้องใช้สโคปดูเป็นภาพ']],
      mis: ['วัดแหล่งจ่าย 12 V AC ด้วยโหมด V DC แล้วได้ 0.00 V จึงรายงานว่า**ไม่มีไฟ** ทั้งที่จริงแค่ตั้งโหมดผิด', 'เมื่อมิเตอร์สองเครื่องอ่านไฟสลับได้ไม่ตรงกัน ควรถามก่อนว่า**เครื่องไหนเป็น true RMS**'],
      q: {q: 'ถ้าวัดไฟ 12 V AC ด้วยโหมด V⎓ มิเตอร์จะขึ้นประมาณเท่าไร', o: ['0 V', '12 V', '17 V'], a: 0, w: 'โหมด V⎓ แสดงค่าเฉลี่ย และไฟสลับมีครึ่งบวกกับครึ่งลบที่หักล้างกัน ค่าเฉลี่ยจึงเป็น 0'}}
  ],
  draw(api) {
    I = api.iso(24, 430, 228);
    const {box, fx, fy, top, poly, text, P} = I, c = (p, r, attrs) => { const [x, y] = P(...p); return `<circle ${attrs} cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`; };
    const at = (p, dy = 0) => { const [a, b] = P(...p); return `x="${a.toFixed(1)}" y="${(b + dy).toFixed(1)}"`; };
    let s = I.grid(-12, 10, -3, 15);
    // back row: wall outlet -> cord -> PSU -> DC to board
    s += box(-11, -2, 0, .5, 2.2, 2.6) + fx(-10.5, -1.7, -.1, 1, 2.2, 'lt') + fx(-10.5, -1.3, -1.1, 1.4, 1.9, 'dk') + fx(-10.5, -.7, -.5, 1.4, 1.9, 'dk');
    s += text(-10.7, -2, 2.6, 'ปลั๊กไฟบ้าน', 'sb', -10);
    s += `<polyline class="x2-cord" points="${I.pts(ACC)}"/>`;
    s += text(-11.2, 3.2, 0, 'ไฟสลับ AC 230 V 50 Hz', 'x2-tag ac', 20);
    s += box(-7, -2, 0, 4.5, 2.6, 1.4, 'x2-gry') + fy(.6, -6.6, -5.8, .4, 1, 'dk') + fx(-2.5, -1.5, .3, .3, 1.1, 'dk');
    s += text(-4.75, -.7, 1.4, 'PSU', 'nm', 5);
    s += `<polygon class="x2-hl" id="x2-hac" points="${I.pts([[-10.8, -1.4, .06], [-5.9, -1.4, .06], [-5.9, 1.7, .06], [-10.8, 1.7, .06]])}"/><polygon class="x2-hl" id="x2-hdc" points="${I.pts([[.8, -2.2, .34], [8.2, -2.2, .34], [8.2, 1, .34], [.8, 1, .34]])}"/>`;
    s += `<polygon class="x2-hl" id="x2-hpsu" points="${I.pts([[-7.3, -2.3, 1.42], [-2.2, -2.3, 1.42], [-2.2, .9, 1.42], [-7.3, .9, 1.42]])}"/>`;
    s += `<polyline class="x2-wr" points="${I.pts(DCL.slice(0, 4))}"/><polyline class="x2-wb" points="${I.pts(DCL.slice(6))}"/>`;
    s += box(1, -2, 0, 7, 2.8, .32, 'x2-pcb') + top(.33, 1, 7.6, -1.25, -.95, 'x2-rail') + top(.33, 1, 7.6, -.25, .05, 'dk');
    s += I.ic(3.4, -1.7, 1.6, 1, '', {z: .32, H: .35, pins: 4, pl: .2}) + I.ic(5.6, -1.7, 1, .7, '', {z: .32, H: .3, pins: 3, pl: .2});
    s += text(7.4, 2.4, 0, 'ไฟตรง DC 12 V บนบอร์ด', 'x2-tag dc', 18);
    // front row: test source with label, BNC to scope, terminals to meter
    s += box(-7, 8.5, 0, 3.8, 2.6, 1.8, 'x2-gry') + fy(11.1, -6.6, -4.2, 1, 1.5, 'x2-lcd') + fx(-3.2, 8.9, 10.7, 1.15, 1.55, 'x2-lcd');
    s += `<text id="x2-srcn" class="x2-st x2-halo" ${at([-5.1, 11.1, 0], 24)} text-anchor="middle">แหล่งจ่ายทดลอง</text>`;
    { const [a, b] = P(-3.2, 9.8, 1.27); s += `<text id="x2-src" class="x2-st" transform="matrix(.866 -.5 0 1 ${a.toFixed(1)} ${b.toFixed(1)})" text-anchor="middle">12 V AC</text>`; }
    s += c([-3.2, 9.3, .6], 5.5, 'fill="var(--r)" stroke="var(--fs)"') + c([-3.2, 10.3, .6], 5.5, 'fill="var(--ink)" stroke="var(--fs)"');
    s += c([-3.2, 8.9, .3], 4, 'class="x2-bnc"');
    s += `<polygon class="x2-hl" id="x2-hsrc" points="${I.pts([[-7.3, 8.2, 1.82], [-2.9, 8.2, 1.82], [-2.9, 11.4, 1.82], [-7.3, 11.4, 1.82]])}"/>`;
    // scope (small iso body) + zoomed screen panel
    s += box(0, 4.6, 0, 5.4, 1.8, 3, 'x2-bei') + fy(6.4, .3, 3.9, .5, 2.7, 'x2-panel') + fy(6.4, 4.2, 5.1, .5, .9, 'dk');
    for (let k = 0; k < 3; k++) s += c([4.65, 6.4, 1.4 + k * .5], 4, 'class="x2-bnc"');
    s += `<polyline class="x2-wb" points="${I.pts([[-3.2, 8.9, .3], [-1.5, 8.9, .05], [-1.5, 7.2, .05], [4.65, 7.2, .05], [4.65, 6.4, .6]])}"/>`;
    s += text(2.7, 6.4, 3, 'สโคป', 'nm', -8);
    const [sx, sy] = P(3.9, 6.4, 2.7); s += `<path class="x2-leader" d="M${sx.toFixed(1)},${sy.toFixed(1)} L${PX},${PY + PH}"/>`;
    s += `<rect class="x2-panel" x="${PX - 8}" y="${PY - 8}" width="${PW + 16}" height="${PH + 36}" rx="6"/>`;
    for (let i = 0; i <= 10; i++) s += `<line class="x2-g ${i === 5 ? 'c' : ''}" x1="${PX + i * PW / 10}" y1="${PY}" x2="${PX + i * PW / 10}" y2="${PY + PH}"/>`;
    for (let i = 0; i <= 8; i++) s += `<line class="x2-g ${i === 4 ? 'c' : ''}" x1="${PX}" y1="${PY + i * PH / 8}" x2="${PX + PW}" y2="${PY + i * PH / 8}"/>`;
    s += `<line id="x2-pk" x1="${PX}" x2="${PX + PW}"/><line id="x2-rm" x1="${PX}" x2="${PX + PW}"/><text id="x2-pkt" x="${PX + PW - 6}" text-anchor="end"></text><text id="x2-rmt" x="${PX + PW - 6}" text-anchor="end"></text>`;
    s += `<line id="x2-mid" class="x2-midl" x1="${PX}" x2="${PX + PW}" y1="${PY + PH / 2}" y2="${PY + PH / 2}" style="opacity:0"/>`;
    s += `<polyline id="x2-tr"/><path id="x2-br"/><text id="x2-brt" y="${PY + PH - 20}" text-anchor="middle"></text><text id="x2-ro" x="${PX}" y="${PY + PH + 20}"></text><circle id="x2-beam" r="4.5"/>`;
    // multimeter with dial V⎓ / V~ / OFF
    s += box(1.2, 10, 0, 4, 5.6, .75, 'x2-dmm') + top(.76, 1.6, 4.8, 10.3, 11.6, 'x2-lcd');
    s += `<text id="x2-mv" class="x2-mt" ${at([3.2, 10.95, .76], 6)} text-anchor="middle">0.00</text>`;
    s += poly(Array.from({length: 24}, (_, k) => [3.2 + .62 * Math.cos(k / 24 * 6.283), 13.2 + .62 * Math.sin(k / 24 * 6.283), .76]), 'x2-ring') + '<line id="x2-ptr"/>';
    for (const [d, n] of [['off', 'OFF'], ['dc', 'V⎓'], ['ac', 'V~']]) { const a = DIALA[d] * Math.PI / 180; s += `<text class="x2-dl" data-d="${d}" ${at([3.2 + 1.05 * Math.cos(a), 13.2 + 1.05 * Math.sin(a), .76], 4)} text-anchor="middle">${n}</text>`; }
    s += `<text id="x2-typ" class="x2-typ" ${at([4.3, 15.25, .76], 4)} text-anchor="middle">true RMS</text>`;
    s += c([2.6, 14.7, .76], 5, 'fill="var(--ink)" stroke="var(--fs)"') + c([3.6, 14.7, .76], 5, 'fill="var(--r)" stroke="var(--fs)"');
    const lead = (a, b, col) => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<path class="x2-lead" stroke="${col}" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${((x1 + x2) / 2).toFixed(1)},${(Math.max(y1, y2) + 46).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}"/>`; };
    s += lead([2.6, 14.7, .76], [-3.2, 10.3, .6], 'var(--ink)') + lead([3.6, 14.7, .76], [-3.2, 9.3, .6], 'var(--r)');
    s += text(5.6, 15.6, 0, 'มัลติมิเตอร์', 'nm', 18);
    s += `<polygon class="x2-hl" id="x2-hmet" points="${I.pts([[.9, 9.7, .77], [5.5, 9.7, .77], [5.5, 15.9, .77], [.9, 15.9, .77]])}"/>`;
    // moving charges on top
    PAC = mkPath(ACC.map(p => P(...p))); PDC = mkPath(DCL.map(p => P(...p)));
    s += `<g id="x2-ac" class="x2-ac">${'<circle r="4"/>'.repeat(9)}</g><g id="x2-dc" class="x2-dc">${'<circle r="4"/>'.repeat(14)}</g>`;
    return s;
  },
  init(api) { dots(api); },
  before(api, k) {
    api.chip(null); hl(api);
    S.f = 50; S.type = 'trms'; S.w = 'sine'; S.a = 12; S.dial = 'ac';
    api.q('#x2-srcn').textContent = 'แหล่งจ่ายทดลอง';
    Object.assign(FX, {sw: 1, br: 0, pk: 0, rm: 0, mid: 0});
    refresh(api); dots(api);
    logReset(api, 'กด PLAY แล้วดูค่าที่ขึ้นพร้อมภาพ');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    api.pan(k === 3 ? I.P(...P_MET)[0] : PX + PW / 2);
    await drive(api, tick);
    api.chip(null); hl(api);
    Object.assign(FX, {br: 0, pk: 0, rm: 0, mid: 0});
  },
  cue(api, k, i) {
    const f = k === 'lab' ? LABSEG[i] : SEG[k]?.[i];
    if (!f) return;
    if (k === 'lab') bg(f(api)); else CQ.push(() => f(api));
  },
  lab: {
    name: 'ตั้งมิเตอร์ตามป้าย', run: 'วัด',
    photos: [{f: 'dmm.jpg', t: 'ก่อนแตะสายให้ดูปุ่มหมุนว่าชี้ V ขีดตรงหรือ V คลื่น ให้ตรงกับไฟบนป้าย'}],
    say: ['ในแบบฝึกนี้ คุณจะได้งานวัดหนึ่งงานที่มีป้ายบอกชนิดของไฟ',
      'อ่านป้ายก่อนว่าเป็นไฟตรงหรือไฟสลับ แล้วเลือกปุ่มหมุนให้ตรงกับไฟนั้น',
      'ถ้าเป็นคลื่นที่ไม่ใช่ไซน์ ให้ลองเทียบมิเตอร์แบบเฉลี่ยกับมิเตอร์ true RMS',
      'ถ้าป้ายบอกว่าเป็นไฟบ้าน คำตอบที่ถูกคือไม่วัด แล้วเรียกพี่',
      'กดปุ่มวัด แล้วดูตัวเลขบนจอมิเตอร์กับผลที่ขึ้นทางด้านขวา'],
    enter(api) {
      api.chip(null); hl(api); S.dial = 'dc'; S.type = 'avg';
      labTask(api); labCard(api); logReset(api, 'อ่านป้าย ตั้งมิเตอร์ แล้วกดวัด');
    },
    async go(api) {
      const t = TASKS[S.task], j = judge(); S.last = null; api.side(labSide(api));
      hl(api, '#x2-hsrc'); const [mx, my] = I.P(3.2, 10.95, .76); api.pan(mx);
      if (j.stop || S.dial === 'skip') {
        api.chip(mx + 40, my - 50, j.h, j.ok ? '' : j.stop ? 'bad' : 'may');
        LOG(api, [E(t.n), j.ok ? api.res('ไม่วัด ถูกแล้ว', 'ok') : api.res(j.stop ? 'หยุด' : 'วัดได้', j.stop ? 'bad' : 'may')]);
      } else {
        meterUI(api, '----'); trace(api, 0);
        await anim(api, 1600, true);
        const shown = j.r.v == null ? (0.3 + Math.random() * 2).toFixed(2) : fmt(j.r.v);
        meterUI(api, shown); hl(api, '#x2-hmet');
        api.chip(mx + 40, my - 50, `${shown} V ${j.h}`, j.ok ? '' : 'bad');
        LOG(api, [`${E(t.n)} ตั้ง ${DN(S.dial)} มิเตอร์${TN(S.type)}`, `<b>${shown} V</b> ${api.res(j.ok ? 'ถูก' : 'ผิด', j.ok ? 'ok' : 'bad')}`]);
        await anim(api, 1200);
      }
      S.last = j; api.side(labSide(api));
    }
  }
});
}
