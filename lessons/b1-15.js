/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 15 อ่าน datasheet และวงจรบน fixture
   Facts: TestBench/handbook/summary/p15_datasheet.py
   Real computation: LM358 supply zones (3–30 V recommended, 32 V abs max), 2N3904 derating
   625 mW − 5 mW/°C, tempco ±100 ppm/°C, MLCC losses, VOUT = Vref(1 + R1/R2) with sensitivity,
   worst-case and RSS plus a 200-board run, BJT base resistor and saturation check, shunt amp offset. */
{
const E = TDX.api.esc;
let I;
const K = 30, Z = .3;
const f = v => v.toFixed(1);

/* ---------- maths ---------- */
let vcc = 12;
const zone = v => v > 32 ? {c: 'bad', t: 'เกิน Absolute Max 32 V ชิปอาจพังถาวร'} : v > 30 ? {c: 'may', t: 'เกินช่วง Recommended แต่ยังไม่ถึง 32 V ชิปยังไม่พัง แต่ไม่รับประกันสเปก'} : v >= 3 ? {c: 'ok', t: 'อยู่ในช่วง Recommended 3–30 V'} : {c: 'may', t: 'ต่ำกว่าช่วง Recommended 3 V จึงไม่รับประกันว่าทำงานตามสเปก'};
let T = 75, mTol = true, mHot = true, mBias = true;
const pMax = t => Math.max(0, 625 - 5 * Math.max(0, t - 25));
const rShift = t => 10000 * 100e-6 * (t - 25);
function capChain() { // 22 → −10% → −15% hot → ×0.5 DC bias, each step from the previous value as on the page
  const out = [['ค่าที่ระบุ', 22]]; let v = 22;
  if (mTol) { v *= .9; out.push(['ผลิตคลาด −10%', v]); }
  if (mHot) { v = mTol ? 16.8 : v * (16.8 / 19.8); out.push(['ร้อน −15%', v]); }
  if (mBias) { v *= .5; out.push(['DC bias ×0.5', v]); }
  return out;
}
// tolerance stack
const VREF = .6, R1 = 20000, R2 = 10000;
let tol = 1, crit = 1;
const SENS = R1 / (R1 + R2);
const wc = t => t + 2 * SENS * t, rss = t => Math.sqrt(t * t + 2 * (SENS * t) ** 2);
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function boards(t) { // ±t% taken as 3 sigma, clipped at the limit (assumption, not from the page)
  const r = rng(8), g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const e = () => Math.max(-1, Math.min(1, g() / 3)) * t / 100;
  return Array.from({length: 200}, () => VREF * (1 + e()) * (1 + R1 * (1 + e()) / (R2 * (1 + e()))));
}
const nom = VREF * (1 + R1 / R2);
// BJT relay driver
const IC = 70, VBE = .95, GPIO = 3.3, RCOIL = 5 / .07;
const E24 = [220, 270, 330, 390, 470, 680, 1000, 2200, 3300];
let rb = 330, beta = 30;
const ib = r => (GPIO - VBE) / r * 1000;
function drive(r, b) {
  const i = ib(r), cap = b * i, ratio = IC / i;
  if (cap < IC) { const ic = cap, vce = 5 - ic / 1000 * RCOIL; return {i, cap, ratio, ic, vce, c: 'bad', t: 'เปิดไม่สุด ทรานซิสเตอร์ร้อน รีเลย์ดูดบ้างไม่ดูดบ้าง'}; }
  return {i, cap, ratio, ic: IC, vce: .2, c: ratio <= 10.5 ? 'ok' : 'may', t: ratio <= 10.5 ? 'อิ่มตัวแน่น และ overdrive ราว IC ÷ 10' : 'อิ่มตัวกับตัวนี้ แต่เผื่อน้อย ตัวที่ β ต่ำกว่าอาจไม่ดูด'};
}
const fmtR = r => r >= 1000 ? (r / 1000) + 'k' : String(r);
// shunt amp
const OFF = [['LM358 ค่า TYP', 3e-3], ['LM358 ค่า MAX', 7e-3], ['INA240', 25e-6]];
let off = 0, amps = 0, tab = 0;
const reading = (i, o) => i + o / 1e-3;

/* ---------- layout ---------- */
const GP = [[.6, 7.6], [3.3, 7.6]], RBQ = [[4.5, 7.6], [5.9, 7.6], [5.9, 7.3]];
const COIL_IN = [[12.6, 5.6], [9.6, 5.6], [9.6, 6.2]], COIL_OUT = [[7.6, 8.4], [6.4, 8.4], [6.4, 7.5]], EM = [[6.0, 7.5], [6.0, 9.5]];
const VOUT = [[3.6, 1.9], [8.6, 1.9]], FB = [[5.8, 2.6], [4.2, 2.6], [3.4, 2.1]];
const FAN = [[18.4, 1.4], [15.0, 1.4], [15.0, 2.0], [12.6, 2.0], [11.4, 2.0], [11.4, 3.2]];
const KEL = [[[12.9, 2.5], [12.9, 3.8]], [[14.7, 2.5], [14.7, 3.8]]], AOUT = [[15.0, 4.6], [16.4, 5.9]];
const TP1 = [8.0, 1.9], QC = [6.4, 7.6], VCCP = [13.3, 3.5];
const DS = {x: 676, y: 10, w: 356, h: 236};
const DM = {x: 16, y: 336, w: 150, h: 180};
const S2 = (a, z = Z + .05) => a.map(([x, y]) => I.P(x, y, z));
const hl = (api, id) => api.qa('.hlp').forEach(h => h.classList.toggle('on', h.id === 'h' + id));
async function token(api, el, pts, text, ms, cls = '') {
  el.querySelector('text').textContent = text; el.setAttribute('class', 'tok ' + cls); el.style.opacity = 1;
  await api.along(el, pts, ms, true); el.style.opacity = 0;
}
function probeTo(api, at) {
  const [x, y] = I.P(at[0], at[1], Z + .1), jx = DM.x + DM.w - 30, jy = DM.y + DM.h - 22;
  api.at('#pr', [x, y]);
  api.q('#ld').setAttribute('d', `M${jx} ${jy} Q ${f((jx + x) / 2)} ${f(Math.max(jy, y) + 70)} ${f(x + 12)} ${f(y - 36)}`);
}
async function probeMove(api, from, to, ms = 1400) { await api.tween(ms, e => probeTo(api, [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e])); }
const meter = (api, v, unit, mode) => { api.q('#dmmv').textContent = v; api.q('#dmmu').textContent = unit; api.q('#dmmm').textContent = mode; };

/* ---------- datasheet panel ---------- */
function ds(api, title, inner) { api.q('#dsT').textContent = title; api.q('#dsIn').innerHTML = inner; }
const PX = v => DS.x + 18 + v / 36 * (DS.w - 36);
function panelV(v) {
  const y = DS.y + 70;
  let s = `<rect class="z-ok" x="${f(PX(3))}" y="${y}" width="${f(PX(30) - PX(3))}" height="26"/><rect class="z-may" x="${f(PX(30))}" y="${y}" width="${f(PX(32) - PX(30))}" height="26"/>`;
  s += `<line class="z-max" x1="${f(PX(32))}" y1="${y - 26}" x2="${f(PX(32))}" y2="${y + 40}"/><text class="dsr" x="${f(PX(32) - 4)}" y="${y - 30}" text-anchor="end">Absolute Max 32 V</text>`;
  s += `<text class="dsg" x="${f((PX(3) + PX(30)) / 2)}" y="${y + 18}" text-anchor="middle">Recommended 3–30 V</text>`;
  s += `<line class="dsax" x1="${f(PX(0))}" y1="${y + 40}" x2="${f(PX(36))}" y2="${y + 40}"/>`;
  for (const t of [0, 5, 10, 20, 30]) s += `<text class="dsk" x="${f(PX(t))}" y="${y + 56}" text-anchor="middle">${t}</text>`;
  s += `<line class="dsb" x1="${f(PX(5))}" y1="${y + 40}" x2="${f(PX(5))}" y2="${y + 76}"/><text class="dsb2" x="${f(PX(5) + 4)}" y="${y + 90}">ตาราง Electrical วัดที่ 5 V 25 °C</text>`;
  if (v != null) { const z = zone(v); s += `<g class="vmk ${z.c}"><path d="M${f(PX(Math.min(v, 36)))} ${y - 4} l -7 -12 h 14 z"/><text x="${f(PX(Math.min(v, 36)))}" y="${y - 20}" text-anchor="middle">${v.toFixed(1)} V</text></g>`; }
  s += `<text class="dsk" x="${DS.x + 18}" y="${DS.y + DS.h - 14}">แรงดันเลี้ยงของ LM358 (V)</text>`;
  return s;
}
const ROWS = [['VOS offset LM358', '5 V 25 °C', '', '3 mV', '7 mV', 4], ['hFE 2N3904', 'IC 10 mA', '100', '', '300', -1], ['hFE 2N3904', 'IC 100 mA', '30', '', '', 2]];
function panelRows(n) {
  const xs = [DS.x + 12, DS.x + 140, DS.x + 230, DS.x + 276, DS.x + 322];
  let s = ['พารามิเตอร์', 'เงื่อนไข', 'MIN', 'TYP', 'MAX'].map((h, j) => `<text class="dsh" x="${xs[j]}" y="${DS.y + 50}" text-anchor="${j < 2 ? 'start' : 'middle'}">${h}</text>`).join('');
  s += `<line class="dsax" x1="${DS.x + 10}" y1="${DS.y + 58}" x2="${DS.x + DS.w - 10}" y2="${DS.y + 58}"/>`;
  ROWS.slice(0, n).forEach((r, i) => {
    const y = DS.y + 82 + i * 30;
    r.slice(0, 5).forEach((c, j) => { s += `<text class="${j === r[5] && c ? 'dsr' : j === 3 ? 'dsk' : ''}" x="${xs[j]}" y="${y}" text-anchor="${j < 2 ? 'start' : 'middle'}">${E(c)}</text>`; });
    if (r[5] > 0) s += `<ellipse class="dsring" cx="${xs[r[5]]}" cy="${y - 5}" rx="24" ry="13"/>`;
  });
  if (n >= 3) s += `<text class="dsr" x="${DS.x + 12}" y="${DS.y + 190}">TYP ไม่รับประกัน ให้ใช้ MIN หรือ MAX</text><text class="dsr" x="${DS.x + 12}" y="${DS.y + 212}">กระแสเปลี่ยน ค่าต่ำสุดก็เปลี่ยนจาก 100 เป็น 30</text>`;
  return s;
}
function panelDerate(t) {
  const X = c => DS.x + 46 + (c - 25) / 125 * (DS.w - 70), Y = p => DS.y + DS.h - 44 - p / 625 * (DS.h - 96);
  let s = `<line class="dsax" x1="${X(25)}" y1="${Y(0)}" x2="${X(150) + 8}" y2="${Y(0)}"/><line class="dsax" x1="${X(25)}" y1="${Y(0)}" x2="${X(25)}" y2="${Y(625) - 12}"/>`;
  s += `<polyline class="dsline" points="${f(X(25))},${f(Y(625))} ${f(X(150))},${f(Y(0))}"/>`;
  for (const c of [25, 75, 150]) s += `<text class="dsk" x="${f(X(c))}" y="${f(Y(0) + 16)}" text-anchor="middle">${c}</text>`;
  s += `<text class="dsk" x="${f(X(25) - 6)}" y="${f(Y(625) + 4)}" text-anchor="end">625</text><text class="dsk" x="${f(X(150) + 6)}" y="${f(Y(0) - 6)}">°C</text><text class="dsk" x="${f(X(25) + 6)}" y="${f(Y(625) - 14)}">mW</text>`;
  const p = pMax(t), tt = Math.min(150, Math.max(25, t));
  s += `<line class="dsg2" x1="${f(X(tt))}" y1="${f(Y(0))}" x2="${f(X(tt))}" y2="${f(Y(p))}"/><line class="dsg2" x1="${f(X(25))}" y1="${f(Y(p))}" x2="${f(X(tt))}" y2="${f(Y(p))}"/>`;
  s += `<circle class="dsdot" cx="${f(X(tt))}" cy="${f(Y(p))}" r="5"/><text class="dsr" x="${f(X(tt) + 8)}" y="${f(Y(p) - 8)}">${t.toFixed(0)} °C ทนได้ ${p.toFixed(0)} mW</text>`;
  s += `<text class="dsk" x="${DS.x + 14}" y="${DS.y + DS.h - 10}">2N3904 หัก 5 mW ทุก 1 °C ที่เกิน 25 °C</text>`;
  return s;
}
const LX = v => DS.x + 14 + (v - 1.74) / .12 * (DS.w - 28);
function panelLine(list, n) {
  const w = wc(tol) / 100, r = rss(tol) / 100, c = crit / 100;
  const band = (a, z, cls, lab, y) => { const x0 = LX(nom * (1 - a)), x1 = LX(nom * (1 + a)), inside = x1 - x0 >= lab.length * 6.4 + 10; return `<rect class="${cls}" x="${f(x0)}" y="${DS.y + y}" width="${f(x1 - x0)}" height="14"/><text class="dsk" x="${f(inside ? (x0 + x1) / 2 : Math.min(DS.x + DS.w - 70, x1 + 4))}" y="${DS.y + y + 11}"${inside ? ' text-anchor="middle"' : ''}>${lab}</text>`; };
  let s = band(.03, 0, 'b-chip', 'ชิปรับได้ ±3% (ตัวอย่าง)', 36) + band(w, 0, 'b-wc', `worst-case ±${(w * 100).toFixed(2)}%`, 54) + band(r, 0, 'b-rss', `RSS ±${(r * 100).toFixed(2)}%`, 72) + band(c, 0, 'b-crit', `เกณฑ์ ±${crit}%`, 90);
  const base = DS.y + DS.h - 40;
  s += `<line class="dsax" x1="${DS.x + 10}" y1="${base}" x2="${DS.x + DS.w - 10}" y2="${base}"/>`;
  for (const v of [1.75, 1.8, 1.85]) s += `<text class="dsk" x="${f(LX(v))}" y="${base + 16}" text-anchor="middle">${v.toFixed(2)}</text>`;
  const bins = {};
  list.slice(0, n).forEach(v => { const b = Math.round((v - 1.74) / .002); bins[b] = (bins[b] || 0) + 1; const out = Math.abs(v / nom - 1) > c; s += `<rect class="bd ${out ? 'out' : ''}" x="${f(LX(1.74 + b * .002) - 2)}" y="${f(base - bins[b] * 3.2)}" width="4" height="2.6"/>`; });
  s += `<text class="dsk" x="${DS.x + 14}" y="${DS.y + DS.h - 8}">VOUT ของบอร์ด ${Math.min(n, list.length)} แผ่น (V)</text>`;
  return s;
}
function panelDrive(d) {
  const row = (k, v, c = '', i = 0) => `<text class="dsk" x="${DS.x + 14}" y="${DS.y + 56 + i * 30}">${k}</text><text class="${c}" x="${DS.x + 180}" y="${DS.y + 56 + i * 30}">${E(v)}</text>`;
  return row('Rb', `${fmtR(rb)} Ω`, '', 0) + row('IB = (3.3 − 0.95) ÷ Rb', `${d.i.toFixed(1)} mA`, '', 1) + row(`β × IB (β = ${beta})`, `${d.cap.toFixed(0)} mA`, d.cap < IC ? 'dsr' : 'dsg', 2) + row('รีเลย์ต้องการ', '70 mA', '', 3) + row('IC ÷ IB', d.ratio.toFixed(1), d.ratio <= 10.5 ? 'dsg' : 'dsr', 4) +
    `<text class="${d.c === 'bad' ? 'dsr' : 'dsg'}" x="${DS.x + 14}" y="${DS.y + 212}">${E(d.t)}</text>`;
}
function panelAmp(i) {
  const o = OFF[off][1], v = 50 * (i * 1e-3 + o);
  const row = (k, val, c = '', n = 0) => `<text class="dsk" x="${DS.x + 14}" y="${DS.y + 56 + n * 30}">${k}</text><text class="${c}" x="${DS.x + 200}" y="${DS.y + 56 + n * 30}">${E(val)}</text>`;
  return row('กระแสจริง', `${i.toFixed(2)} A`, '', 0) + row('แรงดันบน shunt 1 mΩ', `${(i).toFixed(2)} mV`, '', 1) + row(`offset (${OFF[off][0]})`, o >= 1e-3 ? `${(o * 1e3).toFixed(0)} mV` : `${(o * 1e6).toFixed(0)} µV`, o > 1e-4 ? 'dsr' : '', 2) +
    row('ขาออก ×50', `${(v * 1000).toFixed(1)} mV`, '', 3) + row('fixture อ่านได้', `${reading(i, o).toFixed(2)} A`, Math.abs(reading(i, o) - i) > .1 ? 'dsr' : 'dsg', 4) +
    `<text class="dsk" x="${DS.x + 14}" y="${DS.y + 212}">GBW 0.7 MHz ÷ 50 เหลือราว 14 kHz ต้องรอขาออกนิ่งก่อนอ่าน</text>`;
}

/* ---------- scene state ---------- */
function relay(api, on) { api.q('#arm').setAttribute('transform', on ? `rotate(-9 ${api.q('#arm').dataset.x} ${api.q('#arm').dataset.y})` : ''); api.q('#kled').classList.toggle('on', !!on); }
function heat(api, t) { api.q('#heat').style.opacity = Math.max(0, Math.min(.4, (t - 25) / 125 * .4)); api.q('#thv').textContent = `${t.toFixed(0)} °C`; }
function heatTags(api, t) {
  api.q('#tagQ').textContent = `Q1 ทนได้ ${pMax(t).toFixed(0)} mW`;
  api.q('#tagR').textContent = `R1 10 kΩ ${rShift(t) >= 0 ? '+' : ''}${rShift(t).toFixed(0)} Ω`;
  const ch = capChain(); api.q('#tagC').textContent = `C5 เหลือ ${ch[ch.length - 1][1].toFixed(1)} µF`;
}
const seg = (api, t, cls = '') => { const el = api.q('#seg'); el.textContent = t; el.setAttribute('class', 'seg ' + cls); };

/* ---------- cards ---------- */
function cardTables(api) {
  const z = zone(vcc);
  api.cardA('สามตารางใน datasheet', 'LM358 ป้อนไฟเท่าไรได้', `<label class="x15-sl">แรงดันเลี้ยง <input id="x15v" type="range" min="0" max="36" step="0.5" value="${vcc}"> <b>${vcc.toFixed(1)} V</b></label>
    <p class="defnote">${api.res(z.c === 'ok' ? 'ใช้ได้' : z.c === 'bad' ? 'อันตราย' : 'ไม่รับประกัน', z.c)} ${E(z.t)}</p>
    <div class="mes"><table><thead><tr><th>ตาราง</th><th>แปลว่า</th></tr></thead><tbody>
    <tr><td><code>Absolute Maximum Ratings</code></td><td>ห้ามเกิน เพราะชิปอาจพังถาวร</td></tr>
    <tr><td><code>Recommended Operating Conditions</code></td><td>ช่วงที่ผู้ผลิตให้ใช้งาน</td></tr>
    <tr><td><code>Electrical Characteristics</code></td><td>ตัวเลขที่วัดภายใต้เงื่อนไขในแถวนั้น</td></tr></tbody></table></div>
    <p class="defnote">ต้องเช็กชื่อรุ่นเต็มให้ตรง BOM ก่อน เพราะ LM358 กับ LM358B มีตัวเลขไม่เท่ากัน</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x15v') return; vcc = +e.target.value; cardTables(api); ds(api, 'LM358 ช่วงแรงดันสามตาราง', panelV(vcc)); meter(api, vcc.toFixed(2), 'V', 'DC V'); document.getElementById('x15v').focus(); };
}
function cardHeat(api) {
  const ch = capChain(), sh = rShift(T);
  api.cardA('ชิ้นส่วนเปลี่ยนตามความร้อน', 'อุณหภูมิใน fixture', `<label class="x15-sl">อุณหภูมิ <input id="x15t" type="range" min="25" max="150" step="5" value="${T}"> <b>${T} °C</b></label>
    <div class="x15-kv"><span>2N3904 ทนได้</span><b>625 − 5 × (${T} − 25) = ${pMax(T).toFixed(0)} mW</b>
    <span>R 10 kΩ ±100 ppm/°C</span><b>10 kΩ × 100 ppm × ${T - 25} °C = ${sh.toFixed(0)} Ω (${(sh / 100).toFixed(1)}%)</b>
    <span>ตัว ±1% จึงคลาดได้</span><b>ราว ${(1 + sh / 100).toFixed(1)}%</b></div>
    <div class="defs" style="padding-top:0"><button data-m="tol" aria-pressed="${mTol}">ผลิตคลาด −10%</button><button data-m="hot" aria-pressed="${mHot}">ร้อน −15%</button><button data-m="bias" aria-pressed="${mBias}">มีไฟคร่อม (DC bias)</button></div>
    <div class="x15-bars">${ch.map(([k, v], i) => `<div><i style="height:${f(v / 22 * 70)}px" class="${i === ch.length - 1 && i ? 'last' : ''}"></i><b>${v.toFixed(1)}</b><small>${k}</small></div>`).join('')}</div>
    <p class="defnote">ICT วัดตอนไม่มีไฟ ค่าที่อ่านได้จึงไม่ใช่ค่าตอนบอร์ดทำงาน ส่วน C0G แทบไม่หด แต่ทำค่าสูงในตัวเล็กไม่ได้</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x15t') return; T = +e.target.value; cardHeat(api); heat(api, T); heatTags(api, T); ds(api, '2N3904 derating', panelDerate(T)); document.getElementById('x15t').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; if (m === 'tol') mTol = !mTol; if (m === 'hot') mHot = !mHot; if (m === 'bias') mBias = !mBias; cardHeat(api); heatTags(api, T); };
}
function cardStack(api) {
  const list = boards(tol), fails = list.filter(v => Math.abs(v / nom - 1) > crit / 100).length, w = wc(tol);
  api.cardA('รวมความคลาดทั้งวง', 'R1 20k และ R2 10k', `<div class="x15-two"><div><small>Vref R1 R2 คลาดตัวละ</small><div class="defs">${[.5, 1, 2].map(t => `<button data-t="${t}" aria-pressed="${t === tol}">±${t}%</button>`).join('')}</div></div>
    <div><small>เกณฑ์ทดสอบ</small><div class="defs">${[1, 2, 3].map(t => `<button data-c="${t}" aria-pressed="${t === crit}">±${t}%</button>`).join('')}</div></div></div>
    <div class="x15-kv"><span>VOUT</span><b>0.6 × (1 + 20k ÷ 10k) = ${nom.toFixed(2)} V</b><span>sensitivity</span><b>20k ÷ (20k + 10k) = ${SENS.toFixed(2)}</b>
    <span>worst-case</span><b>${tol} + ${(SENS * tol).toFixed(2)} + ${(SENS * tol).toFixed(2)} = ±${w.toFixed(2)}%</b><span>RSS</span><b>√(${tol}² + ${(SENS * tol).toFixed(2)}² + ${(SENS * tol).toFixed(2)}²) = ±${rss(tol).toFixed(2)}%</b>
    <span>บอร์ด 200 แผ่น</span><b>ตก ${fails} แผ่น ${api.res(crit < w && crit < 3 ? 'เกณฑ์แคบกว่าที่วงจรทำได้' : 'เกณฑ์ครอบช่วงของวงจร', crit < w && crit < 3 ? 'may' : 'ok')}</b></div>
    <p class="defnote">บอร์ด 200 แผ่นเป็นการสุ่มตัวอย่าง โดยสมมุติให้ค่าคลาดของแต่ละตัวเป็นระฆังคว่ำที่ปลายช่วงพอดี 3σ ถ้าจะแก้เกณฑ์ต้องผ่านขั้นตอนอนุมัติเท่านั้น</p>`);
  api.A.onclick = e => { const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'); if (t) tol = +t.dataset.t; else if (c) crit = +c.dataset.c; else return; cardStack(api); ds(api, 'เส้นตัวเลขของราง 1.8 V', panelLine(boards(tol), 200)); };
}
function cardDrive(api) {
  const tabs = ['BJT ขับรีเลย์', 'op-amp วัดกระแส'];
  let body;
  if (tab === 0) {
    const d = drive(rb, beta);
    body = `<div class="defs">${E24.map(r => `<button data-r="${r}" aria-pressed="${r === rb}">${fmtR(r)} Ω</button>`).join('')}</div>
      <label class="x15-sl">β ของตัวนี้ <input id="x15b" type="range" min="30" max="300" step="10" value="${beta}"> <b>${beta}</b></label>
      <div class="x15-kv"><span>IB</span><b>(3.3 − 0.95) ÷ ${fmtR(rb)} Ω = ${d.i.toFixed(1)} mA</b><span>β × IB</span><b>${beta} × ${d.i.toFixed(1)} = ${d.cap.toFixed(0)} mA เทียบ 70 mA</b>
      <span>VCE</span><b>${d.vce.toFixed(2)} V ${api.res(d.c === 'bad' ? 'เปิดไม่สุด' : d.c === 'ok' ? 'อิ่มตัวแน่น' : 'เผื่อน้อย', d.c)}</b></div>
      <p class="defnote">ออกแบบจาก β ต่ำสุด 30 ได้ IB ขั้นต่ำ 2.3 mA แล้วให้ overdrive ราว IC ÷ 10 ≈ 7 mA จึงได้ Rb ≈ 336 Ω แล้วเลือก 330 Ω จากชุด E24 ค่า VCE ตอนเปิดไม่สุดคิดจากขดลวดราว 71 Ω (5 V ÷ 70 mA)</p>`;
  } else {
    const o = OFF[off][1];
    body = `<div class="defs">${OFF.map((x, i) => `<button data-o="${i}" aria-pressed="${i === off}">${E(x[0])}</button>`).join('')}</div>
      <label class="x15-sl">กระแสพัดลมจริง <input id="x15i" type="range" min="0" max="10" step="0.5" value="${amps}"> <b>${amps.toFixed(1)} A</b></label>
      <div class="x15-big">fixture อ่านได้ ${reading(amps, o).toFixed(2)} A <small>(${amps.toFixed(1)} A × 1 mΩ + offset) × 50 แล้วแปลงกลับเป็นแอมป์ offset จึงกลายเป็น ${(o / 1e-3).toFixed(o > 1e-4 ? 0 : 3)} A ปลอม</small></div>
      <p class="defnote">op-amp ที่มี feedback ลบจะปรับขาออกจนขา + กับ − เท่ากัน สาย sense ต้องแตะที่ขา shunt เอง (Kelvin) และ op-amp ที่เลี้ยง 5 V ใช้วัด shunt ฝั่งราง 12 V ไม่ได้</p>`;
  }
  api.cardA('BJT และ op-amp บน fixture', 'เลือกวงจร', `<div class="tabs">${tabs.map((t, i) => `<button data-tab="${i}" aria-pressed="${i === tab}">${t}</button>`).join('')}</div>${body}`);
  api.A.onclick = e => {
    const tb = e.target.closest('[data-tab]'), r = e.target.closest('[data-r]'), o = e.target.closest('[data-o]');
    if (tb) tab = +tb.dataset.tab; else if (r) rb = +r.dataset.r; else if (o) off = +o.dataset.o; else return;
    cardDrive(api); syncDrive(api);
  };
  api.A.oninput = e => {
    if (e.target.id === 'x15b') beta = +e.target.value; else if (e.target.id === 'x15i') amps = +e.target.value; else return;
    const id = e.target.id; cardDrive(api); syncDrive(api); document.getElementById(id).focus();
  };
}
function syncDrive(api) {
  if (tab === 0) { const d = drive(rb, beta); ds(api, 'คำนวณตัวขับรีเลย์', panelDrive(d)); relay(api, d.c !== 'bad'); meter(api, d.vce.toFixed(2), 'V', 'VCE'); }
  else { ds(api, 'วงขยาย shunt ×50', panelAmp(amps)); seg(api, reading(amps, OFF[off][1]).toFixed(2) + ' A', Math.abs(reading(amps, OFF[off][1]) - amps) > .1 ? 'bad' : ''); }
}
const CARDS = [cardTables, cardHeat, cardStack, cardDrive];

/* ---------- lab: relay lots ---------- */
const LOTS = [['ล็อต A', 80, 200], ['ล็อต B', 50, 120], ['ล็อต C', 30, 70]];
let lrb = 2200, lres = null;
function runLots(r) {
  const g = rng(7 + r);
  return LOTS.map(([n, lo, hi]) => ({n, lo, hi, units: Array.from({length: 12}, () => { const b = Math.round(lo + g() * (hi - lo)); return {b, d: drive(r, b)}; })}));
}
function panelLots(res, upto = 99) {
  let s = '';
  res.forEach((L, i) => {
    const y = DS.y + 46 + i * 58;
    s += `<text class="dsh" x="${DS.x + 12}" y="${y}">${L.n}</text><text class="dsk" x="${DS.x + 70}" y="${y}">β ${L.lo}–${L.hi} (ตัวอย่าง)</text>`;
    L.units.forEach((u, j) => { const k = i * 12 + j; if (k >= upto) return; s += `<rect class="lu ${u.d.c}" x="${DS.x + 12 + j * 27}" y="${y + 8}" width="22" height="22" rx="3"/><text class="lut" x="${DS.x + 23 + j * 27}" y="${y + 23}" text-anchor="middle">${u.b}</text>`; });
  });
  return s;
}
function labCard(api) {
  const d = drive(lrb, 30);
  api.cardA('เลือก Rb แล้วปล่อย fixture ไปใช้กับสามล็อต', 'β ของแต่ละล็อตต่างกัน', `<div class="defs">${E24.map(r => `<button data-r="${r}" aria-pressed="${r === lrb}">${fmtR(r)} Ω</button>`).join('')}</div>
    <div class="x15-kv"><span>IB</span><b>(3.3 − 0.95) ÷ ${fmtR(lrb)} Ω = ${d.i.toFixed(2)} mA</b><span>ต้องใช้ β อย่างน้อย</span><b>70 ÷ ${d.i.toFixed(2)} = ${(IC / d.i).toFixed(0)}</b></div>
    <p class="defnote">ช่องสีเขียวคือรีเลย์ที่ดูดแน่น สีเหลืองคือดูดแต่เผื่อน้อย และสีแดงคือทรานซิสเตอร์เปิดไม่สุดจนรีเลย์ไม่ดูด ตัวเลขในช่องคือ β ของตัวนั้น</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; lrb = +b.dataset.r; lres = null; labCard(api); api.side(labSide(api)); };
}
function labSide(api) {
  const head = `<div class="blk stepc"><h3><i>?</i>รีเลย์บางล็อตไม่ดูด</h3><p>fixture เดิมใช้ได้กับล็อตแรก แต่พอเปลี่ยนล็อตทรานซิสเตอร์ รีเลย์บางตัวกลับไม่ดูด ลองเลือก Rb แล้วกด <b>ปล่อยล็อต</b></p></div>`;
  if (!lres) return head;
  const all = lres.flatMap(L => L.units), bad = all.filter(u => u.d.c === 'bad').length, may = all.filter(u => u.d.c === 'may').length;
  return head + `<div class="blk"><div class="kv"><div>Rb</div><div>${fmtR(lrb)} Ω</div><div>ไม่ดูด</div><div>${api.res(bad + ' จาก 36 ตัว', bad ? 'bad' : 'ok')}</div><div>ดูดแต่เผื่อน้อย</div><div>${may} ตัว</div></div></div>
    <div class="blk miss"><h4>อ่านผล</h4><ul>${bad ? `<li>Rb ${fmtR(lrb)} Ω ให้กระแสเบสน้อยเกินไป จึงใช้ได้เฉพาะตัวที่ β สูง ซึ่งเป็นการออกแบบจากค่า TYP</li>` : ''}${!bad && may ? '<li>ทุกตัวดูด แต่ตัวที่ β ต่ำยังเผื่อน้อย ถ้าเจอล็อตที่ β ต่ำสุด 30 จะเริ่มไม่ดูด</li>' : ''}${!bad && !may ? '<li>ทุกตัวอิ่มตัวแน่น เพราะคิดจาก β ต่ำสุด 30 แล้ว overdrive ราว IC ÷ 10</li>' : ''}<li>หลังเปลี่ยนค่า ควรวัด VCE จริงว่าอยู่ราว 0.2–0.3 V</li></ul></div>`;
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

const AMB = {
  0: () => [[S2([[12.6, 5.6], [13.3, 4.9], [13.3, 3.6]]), S2(AOUT)], {n: 3, per: 2}],
  1: () => [[S2(VOUT), S2(COIL_IN), S2(FAN)], {n: 2, per: 4, cls: 'r'}],
  2: () => [[S2(VOUT), S2(FB)], {n: 3, per: 2.4}],
  3: () => [[S2([...GP, ...RBQ]), S2([...COIL_IN, [8.6, 7.2], ...COIL_OUT, ...EM])], {n: 3, per: 2.4}],
  drv: () => [[S2([...GP, ...RBQ]), S2([...COIL_IN, [8.6, 7.2], ...COIL_OUT, ...EM])], {n: 3, per: 2.4}],
  amp: () => [[S2(FAN), S2(KEL[0]), S2(KEL[1]), S2(AOUT)], {n: 3, per: 2.2, cls: 'b'}],
  lab: () => [[S2([...GP, ...RBQ]), S2([...COIL_IN, [8.6, 7.2], ...COIL_OUT, ...EM])], {n: 3, per: 2.4}]
};
const DSP = (dx, dy) => ({s: [DS.x + dx, DS.y + dy]});
const Q1C = [6.25, 7.2, Z + 1.0], K1C = [8.9, 7.3, Z + 1.3], RBC = [3.75, 7.6, Z + .15], U3C = [13.8, 4.3, Z + .35], C5C = [5.45, .85, Z + .45];
const CUE = {
  0: [DSP(70, 14), DSP(178, 120), DSP(150, 83), [13.3, 3.5, Z + .35], DSP(325, 83), DSP(260, 82), Q1C, DSP(178, 120)],
  1: [[10, 5, Z], {s: [DS.x + 65, DS.y + DS.h + 23]}, DSP(178, 130), {s: [DS.x + 65, DS.y + DS.h + 23]}, Q1C, C5C, C5C, C5C],
  2: [[2.8, 1.9, Z + .3], [8.0, 1.9, Z], [2.8, 1.9, Z + .3], [8.0, 1.9, Z], [6.25, 2.6, Z + .15], DSP(178, 160), DSP(178, 180), DSP(178, 100)],
  3: [Q1C, K1C, {at: RBC, flow: 'drv'}, RBC, Q1C, {at: [13.8, 2.0, Z + .12], flow: 'amp'}, [17.7, 6.35, Z + .7], U3C],
  lab: [RBC, Q1C, DSP(178, 120), K1C]
};

TDX.add({
  id: 'b1-15',
  title: 'อ่าน datasheet และวงจรบน fixture',
  sub: 'ตัวเลขจริงของชิ้นส่วนอยู่ในตาราง ไม่ได้อยู่ในหน้าแรก ถ้าคิดเกณฑ์ทดสอบหรือออกแบบวงจรบน fixture ต้องใช้ **ค่า MIN หรือ MAX** ภายใต้เงื่อนไขที่ตรงกับงานจริง',
  cap: 'บอร์ด fixture ตัวอย่าง ตัวเลขบนแผ่น datasheet และมิเตอร์คำนวณจากค่าที่เลือก',
  alt: 'บอร์ด fixture ที่มี regulator พร้อมตัวแบ่งแรงดัน ทรานซิสเตอร์ขับรีเลย์ ตัวต้านทาน shunt กับ op-amp และหน้าจอตัวเลข มีแผ่น datasheet และมัลติมิเตอร์อยู่ข้างบอร์ด',
  view: [1040, 610],
  css: `${KITCSS}#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

#scene .ft.pcb{fill:#1f6b3a}#scene .fl.pcb{fill:#14502b}#scene .fr.pcb{fill:#103f22}
#scene .smb{fill:#26282b!important;stroke:#111!important}
#scene .res{fill:#2b2b2b!important;stroke:#111!important}
#scene .mlcc{fill:#b48a5a!important;stroke:#6b4f2e!important}
#scene .mtl{fill:#c9ccd0!important;stroke:#8a8f95!important}
#scene .rly{fill:#f4f4f0!important;stroke:#8a8f95!important}
#scene .conn{fill:#f2f2ee!important;stroke:#8a8f95!important}
#scene .disp{fill:#1b1d20!important;stroke:#000!important}
#scene .wt{font:700 11px var(--mono);fill:#fff}
#scene .silk{font:600 11.5px var(--sans);fill:#f4f6f0;paint-order:stroke;stroke:#0d2a17;stroke-width:3px;stroke-linejoin:round}
#scene .tr{fill:none;stroke:#d6b25a;stroke-width:2.4;stroke-linejoin:round}
#scene .tr.on{stroke:var(--y);stroke-width:3.4}
#scene .tr.k{stroke:#e8892b}
#scene .hlp{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:.5}
#scene #heat{fill:#ff5a2a;opacity:0;transition:opacity .3s;pointer-events:none}
#scene .tag{font:600 12.5px var(--sans);fill:#fff;paint-order:stroke;stroke:#14205e;stroke-width:3.5px}
#scene .tok rect{fill:var(--y);stroke:#7a5200}#scene .tok text{font:700 12px var(--mono);fill:#3a2900}
#scene .tok.z rect{fill:var(--blue);stroke:#0b1a5e}#scene .tok.z text{fill:#fff}
#scene .tok.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .tok.bad text{fill:#fff}
#scene #kled{fill:#3a3f45}#scene #kled.on{fill:#4fd18b}
#scene .seg{font:700 22px var(--mono);fill:#ff5a3a}#scene .seg.bad{fill:#ffb02e}
#scene .paper{fill:#fbfaf6;stroke:#b9b2a0;stroke-width:1.2}
#scene .paperh{fill:#e9e4d6}
#scene #dsT{font:700 13px var(--sans);fill:#2a2a2a}
#scene #dsIn text{font:500 12px var(--sans);fill:#2a2a2a}
#scene #dsIn .dsh{font-weight:700;fill:#1d4fd6}#scene #dsIn .dsk{fill:#6b6f75}
#scene #dsIn .dsr{fill:#c62828;font-weight:700}#scene #dsIn .dsg{fill:#1d7a45;font-weight:700}#scene #dsIn .dsb2{fill:#1d4fd6}
#scene .dsax{stroke:#2a2a2a;stroke-width:1.4}#scene .dsb{stroke:#1d4fd6;stroke-width:1.4;stroke-dasharray:3 3}
#scene .dsline{fill:none;stroke:#c62828;stroke-width:2.6}#scene .dsg2{stroke:#6b6f75;stroke-dasharray:3 3}#scene .dsdot{fill:#c62828}
#scene .dsring{fill:none;stroke:#c62828;stroke-width:1.8}
#scene .z-ok{fill:#dff2e6;stroke:#1d7a45}#scene .z-may{fill:#fdf0d6;stroke:#c98a12}#scene .z-max{stroke:#c62828;stroke-width:2.6}
#scene .vmk path{fill:#1d4fd6}#scene .vmk text{font-weight:700!important;fill:#1d4fd6!important}
#scene .vmk.bad path{fill:#c62828}#scene .vmk.bad text{fill:#c62828!important}#scene .vmk.may path{fill:#c98a12}#scene .vmk.may text{fill:#a06a00!important}
#scene .b-chip{fill:#dff2e6;stroke:#1d7a45}#scene .b-wc{fill:#fdf0d6;stroke:#c98a12}#scene .b-rss{fill:#e4ecfd;stroke:#1d4fd6}#scene .b-crit{fill:#fde4e4;stroke:#c62828}
#scene .bd{fill:#1d4fd6}#scene .bd.out{fill:#e8892b}
#scene .lu.ok{fill:#dff2e6;stroke:#1d7a45}#scene .lu.may{fill:#fdf0d6;stroke:#c98a12}#scene .lu.bad{fill:#fde4e4;stroke:#c62828}
#scene #dsIn .lut{font:600 10.5px var(--mono)}
#scene .dmb{fill:#f0b323;stroke:#6b4a00;stroke-width:1.5}#scene .dmf{fill:#2b2e33}#scene .dml{fill:#c7d3bf;stroke:#111}
#scene #dmmv{font:700 30px var(--mono);fill:#1b1d20}#scene #dmmu,#scene #dmmm{font:600 12px var(--mono);fill:#1b1d20}
#scene .dmk{fill:#55595f;stroke:#111}#scene .jack{fill:#111;stroke:#888}#scene .jack.r{fill:#b3261e}
#scene #ld{fill:none;stroke:#b3261e;stroke-width:3}
#scene .prb{fill:#b3261e;stroke:#5a0f0a}#scene .tip{stroke:#c9ccd0;stroke-width:2.4}
.x15-two{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;padding:8px 16px 0}
.x15-two small{color:var(--ink2);font-size:12.5px}.x15-two .defs{padding:4px 0 8px}
.x15-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;padding:6px 16px 10px;font-size:14px}
.x15-kv span{font:500 12.5px var(--sans);color:var(--ink2)}.x15-kv b{font:600 14px var(--mono)}
.x15-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x15-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x15-big{font:600 21px/1.35 var(--mono);padding:8px 16px 2px;color:var(--blue)}
.x15-big small{display:block;font:500 13.5px var(--sans);color:var(--ink2)}
.x15-bars{display:flex;gap:10px;align-items:end;padding:4px 16px 6px;min-height:110px}
.x15-bars div{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1}
.x15-bars i{display:block;width:34px;background:var(--bsoft);border:1.5px solid var(--blue)}.x15-bars i.last{background:var(--rsoft);border-color:var(--r)}
.x15-bars b{font:600 13px var(--mono)}.x15-bars small{font-size:11.5px;color:var(--ink2);text-align:center}
`,
  steps: [
    {t: 'datasheet มีสามตาราง',
      p: 'หน้าแรกของ datasheet เป็นหน้าโฆษณา ส่วนตัวเลขจริงอยู่ในตาราง `Absolute Maximum Ratings` คือขีดที่ห้ามเกิน `Recommended Operating Conditions` คือช่วงที่ให้ใช้งาน และ `Electrical Characteristics` คือตัวเลขภายใต้เงื่อนไขทดสอบ ค่า **TYP ไม่รับประกัน** จึงต้องใช้ MIN หรือ MAX',
      kv: [['LM358', 'Recommended 3–30 V และ Absolute Max 32 V'], ['30–32 V', 'ชิปยังไม่พัง แต่ **ไม่รับประกันสเปก**'], ['ตาราง Electrical', 'วัดที่ 5 V และ 25 °C'], ['hFE ของ 2N3904', '100–300 ที่ 10 mA แต่ต่ำสุดเหลือ **30 ที่ 100 mA**']],
      mis: ['ใช้ค่า **TYP** คิดเกณฑ์ จนบอร์ดดีที่อยู่ปลายช่วงตก', 'เอา hFE ที่ 10 mA ไปใช้ที่ 100 mA ทำให้ได้เลขดีเกินจริงสามเท่า'],
      q: {q: 'ป้อนไฟ LM358 ที่ 31 V จะเป็นอย่างไร', o: ['ใช้งานได้ตามสเปกทุกข้อ', 'ชิปยังไม่พัง แต่ไม่รับประกันสเปก', 'ชิปพังทันที'], a: 1, w: '31 V เกินช่วง Recommended 3–30 V แต่ยังไม่ถึง Absolute Max 32 V ชิปจึงยังไม่พัง แต่ผู้ผลิตไม่รับประกันตัวเลขในตาราง Electrical'},
      photos: [{"f": "to220_mosfet.jpg", "t": "ชื่อรุ่น IRF630 พิมพ์อยู่บนตัว จึงต้องเปิด datasheet ให้ตรงกับชื่อนี้และชื่อใน BOM"}, {"f": "breadboard_opamp.jpg", "t": "ชิป 8 ขาสีดำที่คร่อมร่องกลางบอร์ดทดลองคือ op-amp และชื่อรุ่นเต็มบนตัวต้องตรงกับ BOM"}],
      say: ['datasheet คือเอกสารที่ผู้ผลิตบอกว่าชิ้นส่วนตัวนี้ทำอะไรได้ และทนได้แค่ไหน',
        'เวลาเราตั้งเกณฑ์ทดสอบหรือออกแบบวงจรบน fixture ทุกตัวเลขต้องมาจากตารางในนี้ ไม่ได้มาจากหน้าแรกที่เป็นหน้าโฆษณา',
        'ดูแผ่น datasheet มุมขวาบน แถบเขียวคือช่วง Recommended ของ LM358 ตั้งแต่ 3 ถึง 30 โวลต์ ส่วนเส้นแดงคือ Absolute Max ที่ 32 โวลต์',
        'ตอนนี้แรงดันเลี้ยงกำลังไต่ขึ้น และมัลติมิเตอร์ที่แตะขาไฟเลี้ยงของชิปก็อ่านค่าตามไปด้วย',
        'ถ้าแรงดันอยู่ระหว่าง 30 ถึง 32 โวลต์ ชิปยังไม่พัง แต่ผู้ผลิตไม่รับประกันสเปกแล้ว และถ้าเกิน 32 โวลต์ ชิปอาจพังถาวร',
        'ในตาราง Electrical ทุกแถวมีเงื่อนไขทดสอบ ตามด้วยค่า MIN TYP และ MAX เช่น offset ของ LM358 มีค่า TYP 3 มิลลิโวลต์ แต่ MAX ถึง 7 มิลลิโวลต์',
        'อัตราขยายของ 2N3904 ได้ 100 ถึง 300 ที่กระแส 10 มิลลิแอมป์ แต่ที่ 100 มิลลิแอมป์ ค่าต่ำสุดเหลือแค่ 30',
        'สิ่งที่ต้องจำคือ ค่า TYP ไม่รับประกัน เวลาคิดเกณฑ์ให้ใช้ MIN หรือ MAX ภายใต้เงื่อนไขที่ตรงกับงานจริง']},
    {t: 'ชิ้นส่วนเปลี่ยนตามความร้อน',
      p: 'ยิ่งร้อน ชิ้นส่วนยิ่งทนกำลังได้น้อยลง จึงต้อง `derating` คือใช้ต่ำกว่าพิกัดเต็ม ค่าของตัวต้านทานก็เลื่อนตาม `tempco` และตัวเก็บประจุ MLCC อาจเหลือ **ไม่ถึงครึ่ง** ของค่าที่เขียนไว้',
      kv: [['2N3904', '625 mW ที่ 25 °C แล้วหัก 5 mW ทุก 1 °C จึงเหลือ **375 mW ที่ 75 °C**'], ['±100 ppm/°C', '10 kΩ ที่ร้อนจาก 25 ถึง 85 °C เลื่อน 60 Ω ตัว ±1% จึงคลาดได้ราว 1.6%'], ['X7R 22 µF', 'คลาด −10% ร้อน −15% และ DC bias ×0.5 จึงเหลือราว **8.4 µF**'], ['C0G', 'แทบไม่หด แต่ทำค่าสูงในตัวเล็กไม่ได้']],
      mis: ['เชื่อค่าที่ ICT วัดตอนไม่มีไฟ ว่าเป็นค่าตอนบอร์ดทำงาน', 'ใช้พิกัดเต็มที่ 25 °C กับชิ้นส่วนที่อยู่ใน fixture ร้อน ๆ ทั้งที่กฎ derating ของโรงงานต้อง **ถามพี่ที่หน้างาน**'],
      q: {q: '2N3904 อยู่ใน fixture ที่ร้อน 75 °C ทนกำลังได้เท่าไร', o: ['625 mW', '375 mW', '0 mW'], a: 1, w: '625 − 5 × (75 − 25) = 375 mW'},
      photos: [{"f": "mlcc_on_pcb.jpg", "t": "MLCC สีน้ำตาลแบบนี้ไม่มีตัวเลขบนตัว และค่าตอนมีไฟอาจเหลือไม่ถึงครึ่งของค่าใน BOM"}],
      say: ['ชิ้นส่วนอิเล็กทรอนิกส์ไม่ได้มีค่าคงที่ตลอด ค่าของมันเปลี่ยนไปตามความร้อนและแรงดันที่คร่อมอยู่',
        'งานของเราต้องรู้เรื่องนี้ เพราะใน fixture ที่ปิดฝาและทำงานต่อเนื่อง อุณหภูมิอาจขึ้นไปถึง 75 องศา',
        'ดูกราฟบนแผ่น datasheet ทรานซิสเตอร์ 2N3904 ทนกำลังได้ 625 มิลลิวัตต์ที่ 25 องศา แต่ทุกหนึ่งองศาที่เกินจะหักออก 5 มิลลิวัตต์',
        'ตอนนี้บอร์ดกำลังร้อนขึ้น สีส้มบนบอร์ดเข้มขึ้นตามอุณหภูมิ และป้ายของแต่ละชิ้นก็เปลี่ยนตามไปด้วย',
        'ที่ 75 องศา ทรานซิสเตอร์จะทนได้เหลือ 375 มิลลิวัตต์ ส่วนตัวต้านทาน 10 กิโลโอห์มที่มี tempco 100 ppm ต่อองศา จะเลื่อนไป 60 โอห์มเมื่อร้อนจาก 25 ถึง 85 องศา',
        'ตัวเก็บประจุ X7R ที่เขียนว่า 22 ไมโครฟารัด หายได้สามทาง คือความคลาดตอนผลิต ความร้อน และแรงดันที่คร่อมอยู่ จนเหลือราว 8.4 ไมโครฟารัด',
        'เครื่อง ICT วัดค่าตอนบอร์ดไม่มีไฟ ค่าที่อ่านได้จึงไม่ใช่ค่าตอนบอร์ดทำงานจริง',
        'สิ่งที่ต้องจำคือ ให้คิดค่าที่อุณหภูมิและแรงดันตอนใช้งานจริงเสมอ']},
    {t: 'รวมความคลาดทั้งวง',
      p: 'ราง 1.8 V ตั้งด้วย `VOUT = Vref × (1 + R1 ÷ R2)` ถ้า R1 เพิ่ม 1% ขาออกเพิ่มแค่ราว 2/3 ของ 1% เรียกว่า `sensitivity` การรวมแบบ **worst-case** บวกตรงได้ ±2.33% ส่วน **RSS** ได้ราว ±1.37% ถ้าเกณฑ์แคบกว่าช่วงที่วงจรทำได้ บอร์ดดีจะตก',
      kv: [['VOUT', '0.6 × (1 + 20k ÷ 10k) = 1.8 V'], ['worst-case', '1 + 0.67 + 0.67 = ±2.33%'], ['RSS', '√(1² + 0.67² + 0.67²) ≈ ±1.37%'], ['เกณฑ์ ±1%', 'บอร์ดตก 6 จาก 200 แต่ชิปรับได้ ±3% (ตัวอย่าง) จึง **เกณฑ์แคบเกิน**']],
      mis: ['สรุปว่าบอร์ดเสีย ทั้งที่ค่าอยู่ในช่วงที่วงจรทำได้', 'แก้เกณฑ์เองโดยไม่ผ่าน **ขั้นตอนอนุมัติ**'],
      q: {q: 'Vref R1 R2 คลาดตัวละ ±1% แต่เกณฑ์ทดสอบคือ ±1% บอร์ดที่ตกควรสรุปอย่างไร', o: ['บอร์ดเสียทุกแผ่น', 'เกณฑ์แคบกว่าที่วงจรทำได้ ต้องเสนอแก้ผ่านขั้นตอนอนุมัติ', 'เปลี่ยนเกณฑ์เป็น ±3% เองได้เลย'], a: 1, w: 'วงจรนี้คลาดได้ถึง ±2.33% แบบ worst-case เกณฑ์ ±1% จึงแคบเกิน แต่การแก้เกณฑ์ต้องผ่านขั้นตอนอนุมัติ'},
      photos: [{"f": "test_pad.jpg", "t": "วงแดงชี้แผ่นกลมเปล่าบนบอร์ด ซึ่งเป็นจุดทดสอบแบบ TP1 ที่ใช้แตะสายวัด"}],
      say: ['บนบอร์ดมีหลายชิ้นที่คลาดพร้อมกัน ค่าที่วัดได้ตอนท้ายจึงเป็นผลรวมของความคลาดทุกตัว',
        'เรื่องนี้สำคัญเพราะถ้าเกณฑ์ทดสอบแคบกว่าที่วงจรทำได้ บอร์ดที่ดีจะถูกตีตก',
        'ดู regulator มุมซ้ายบนของบอร์ด ราง 1.8 โวลต์ตั้งด้วยแรงดันอ้างอิง 0.6 โวลต์ กับตัวต้านทาน R1 20 กิโล และ R2 10 กิโล',
        'มัลติมิเตอร์กำลังวัดจุดทดสอบ TP1 ทีละแผ่น แล้วแต่ละค่าจะไปตกบนเส้นตัวเลขของแผ่น datasheet',
        'ถ้า R1 เพิ่มหนึ่งเปอร์เซ็นต์ ขาออกจะเพิ่มแค่ราวสองในสามของหนึ่งเปอร์เซ็นต์ เมื่อบวกตรงแบบ worst-case จะได้บวกลบ 2.33 เปอร์เซ็นต์ แต่ถ้ารวมแบบ RSS จะได้ราว 1.37 เปอร์เซ็นต์',
        'ในหนังสือ เกณฑ์บวกลบหนึ่งเปอร์เซ็นต์ทำให้บอร์ดตก 6 จาก 200 แผ่น ทั้งที่ค่ายังอยู่ในช่วงที่วงจรทำได้ และชิปรับได้ถึงสามเปอร์เซ็นต์',
        'แท่งสีส้มบนเส้นตัวเลขคือบอร์ดที่หลุดเกณฑ์ ซึ่งยังอยู่ในแถบ worst-case ทั้งหมด',
        'สิ่งที่ต้องจำคือ บอร์ดแบบนี้ไม่ได้เสีย แต่เกณฑ์แคบเกิน และการแก้เกณฑ์ต้องผ่านขั้นตอนอนุมัติเท่านั้น']},
    {t: 'BJT ขับรีเลย์ และ op-amp วัดกระแส',
      p: 'GPIO จ่ายกระแสได้นิดเดียว แต่รีเลย์ต้องการราว 70 mA จึงใช้ BJT เป็นสวิตช์ ซึ่งต้อง **อิ่มตัว** ให้คิดจาก β ต่ำสุด 30 แล้ว overdrive ให้ IB ≈ IC ÷ 10 ส่วนการวัดกระแสด้วย `shunt` และ op-amp ต้องดู **offset** เพราะมันถูกขยายไปพร้อมสัญญาณ',
      kv: [['Rb', '(3.3 − 0.95) ÷ 0.007 ≈ 336 Ω จึงเลือก 330 Ω จาก E24'], ['VCE ตอนอิ่มตัว', 'ราว 0.2–0.3 V และมี 10 kΩ ดึงเบสลงกราวด์'], ['offset LM358', '3 mV × 50 = 150 mV จึงอ่านได้ 3 A ทั้งที่พัดลมไม่หมุน'], ['INA240', 'offset 25 µV เหลือแค่ 0.025 A']],
      mis: ['คิดกระแสเบสจาก β ค่า TYP ทำให้ fixture **ทำงานดีบ้างไม่ดีบ้างตามล็อต**', 'แตะสาย sense ห่างจากขา shunt จนค่ากระแสเพี้ยนเป็นสิบเปอร์เซ็นต์', 'เอา op-amp ที่เลี้ยง 5 V ไปวัด shunt ฝั่งราง 12 V จนค่าเพี้ยนหรือชิปพัง'],
      q: {q: 'fixture อ่านกระแสพัดลมได้ 3 A ทั้งที่พัดลมไม่หมุน วงขยาย ×50 ใช้ LM358 สาเหตุน่าจะเป็นอะไร', o: ['พัดลมกินไฟจริง 3 A', 'offset 3 mV × 50 = 150 mV ถูกอ่านเป็น 3 A', 'shunt ขาด'], a: 1, w: 'บน shunt 1 mΩ แรงดัน 3 mV เท่ากับ 3 A offset ของ LM358 จึงกลายเป็นกระแสปลอม ควรใช้ชิปที่ offset ต่ำ เช่น INA240'},
      photos: [{"f": "shunt_resistor.jpg", "t": "shunt จริงมีขั้วทองแดงหนาสองข้างและแถบโลหะตรงกลาง ส่วน R0002 บนตัวคือ 0.2 มิลลิโอห์ม"}],
      say: ['บน fixture มีวงจรเล็ก ๆ สองแบบที่เจอบ่อย คือทรานซิสเตอร์ที่ขับรีเลย์ และ op-amp ที่ใช้วัดกระแส',
        'ถ้าคิดสองวงจรนี้ผิด fixture จะทำงานดีบ้างไม่ดีบ้าง และเราจะเสียเวลาไปไล่หาที่บอร์ดของลูกค้า',
        'ดูสัญญาณจาก GPIO ที่วิ่งผ่าน Rb เข้าขาเบสของ Q1 เมื่อทรานซิสเตอร์อิ่มตัว กระแส 70 มิลลิแอมป์จะไหลผ่านขดลวด และหน้าสัมผัสของรีเลย์จะดูดลง',
        'GPIO 3.3 โวลต์ หักแรงดันเบส 0.95 โวลต์ แล้วหารด้วยกระแสเบส 7 มิลลิแอมป์ จะได้ราว 336 โอห์ม จึงเลือก 330 โอห์มจากชุด E24',
        'กระแสเบส 7 มิลลิแอมป์มาจากการให้ overdrive ราวหนึ่งในสิบของกระแสคอลเลกเตอร์ ซึ่งมากกว่าขั้นต่ำ 2.3 มิลลิแอมป์ที่คิดจาก β ต่ำสุด 30',
        'ต่อมาดูตัวต้านทาน shunt ทางขวา กระแสพัดลมไหลผ่านมันแล้ว op-amp ขยายแรงดัน 50 เท่าไปขึ้นที่หน้าจอ',
        'ถ้าใช้ LM358 ที่มี offset 3 มิลลิโวลต์ หน้าจอจะอ่านได้ 3 แอมป์ทั้งที่พัดลมไม่หมุน แต่ถ้าใช้ INA240 ที่มี offset 25 ไมโครโวลต์ จะเหลือแค่ 0.025 แอมป์',
        'สิ่งที่ต้องจำคือ ทรานซิสเตอร์ให้คิดจาก β ต่ำสุด และ op-amp ให้ดู offset ค่า MAX ก่อนเชื่อตัวเลขบนหน้าจอ']}
  ],
  draw(api) {
    I = api.iso(K, 340, 122);
    const {box, text, P, pts} = I;
    let s = I.grid(-2, 22, -2, 12);
    s += box(0, 0, 0, 20, 10, Z, 'pcb');
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="hlp" id="h${id}" points="${pts([[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]])}"/>`;
    const tr = (id, a, c = '') => `<polyline class="tr ${c}" id="${id}" points="${pts(a.map(([x, y]) => [x, y, Z + .02]))}"/>`;
    s += hlp('reg', 1.6, .4, 9, 3.8) + hlp('drv', .2, 4.6, 12.8, 9.8) + hlp('amp', 10.8, .4, 19.6, 7.4);
    s += `<polygon id="heat" points="${pts([[0, 0, Z + .01], [20, 0, Z + .01], [20, 10, Z + .01], [0, 10, Z + .01]])}"/>`;
    s += tr('gp', GP) + tr('rbq', RBQ) + tr('cin', COIL_IN) + tr('cout', COIL_OUT) + tr('em', EM) + tr('vout', VOUT) + tr('fb', FB) + tr('fan', FAN) + tr('k1', KEL[0], 'k') + tr('k2', KEL[1], 'k') + tr('aout', AOUT);
    s += tr('pd', [[5.2, 7.6], [5.2, 8.6]]) + tr('vcc', [[13.3, 3.6], [13.3, 4.9], [12.6, 5.6]]);
    // regulator block
    s += I.ic(2.0, 1.3, 1.6, 1.2, '', {z: Z, H: .3, pins: 4, pl: .22}) + text(2.8, 3.1, Z, 'U2 regulator', 'silk', 8);
    s += I.smdR(5.8, 2.4, Z, '203', {L: .9, W: .45, H: .15, fs: 7}) + I.smdR(5.8, 3.2, Z, '103', {L: .9, W: .45, H: .15, fs: 7}) + text(7.2, 2.7, Z, 'R1', 'silk', 4) + text(7.2, 3.5, Z, 'R2', 'silk', 4);
    s += I.mlcc(5.0, .6, Z, {L: .9, W: .5, H: .45}) + text(5.4, .6, Z + .45, 'C5 22 µF', 'sb', -10);
    { const [a, b] = P(...TP1, Z + .02); s += `<ellipse cx="${f(a)}" cy="${f(b)}" rx="9" ry="5" fill="#d6b25a" stroke="#7a5a10"/>`; } s += text(8.4, 1.2, Z, 'TP1', 'silk', -2);
    s += text(5.4, .6, Z + .45, '', 'tag', -30).replace('<text', '<text id="tagC"') + text(3.2, 4.4, Z, '', 'tag', 0).replace('<text', '<text id="tagR"');
    // driver block
    s += box(.2, 7.1, Z, .5, 1.0, .9, 'conn') + text(.4, 6.9, Z + .9, 'J1 GPIO', 'sb', -10);
    s += I.smdR(3.3, 7.4, Z, '331', {L: .9, W: .45, H: .15, fs: 7}) + text(3.8, 8.3, Z, 'Rb', 'silk', 10) + I.smdR(5.0, 8.6, Z, '103', {along: 'y', L: .9, W: .45, H: .15, fs: 7}) + text(4.4, 9.6, Z, '10k', 'silk', 8);
    s += box(5.8, 7.0, Z, .9, .45, 1.0, 'smb') + text(6.2, 7.2, Z + 1.0, 'Q1', 'wt', -6);
    s += box(7.4, 6.2, Z, 3.0, 2.2, 1.3, 'rly') + text(8.9, 7.3, Z + 1.3, 'K1 5 V', 'nm', 4);
    { const [a, b] = P(8.0, 7.6, Z + 1.32), [c, d] = P(10.0, 6.8, Z + 1.32); s += `<line id="arm" data-x="${f(a)}" data-y="${f(b)}" x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="#8a8f95" stroke-width="4" stroke-linecap="round"/>`; const [lx, ly] = P(10.2, 8.2, Z + 1.32); s += `<circle id="kled" cx="${f(lx)}" cy="${f(ly)}" r="5"/>`; }
    s += box(9.3, 4.9, Z, 1.0, .4, .3, 'smb') + box(10.05, 4.9, Z + .001, .15, .4, .302, 'mtl') + text(9.4, 4.4, Z, 'D1 คร่อมขดลวด', 'silk', -4);
    s += text(6.2, 9.6, Z, '', 'tag', 16).replace('<text', '<text id="tagQ"');
    // shunt + amp
    s += box(18.2, .9, Z, 1.2, 1.0, .8, 'conn') + text(18.8, .9, Z + .8, 'J3 พัดลม', 'sb', -10);
    s += I.smdR(12.6, 1.6, Z, 'R001', {L: 2.4, W: .9, H: .14, fs: 10}) + text(13.8, 1.2, Z, 'shunt 1 mΩ', 'silk', -4);
    s += I.ic(12.6, 3.8, 2.4, 1.0, '', {z: Z, H: .35, pins: 4, pl: .22}) + text(13.8, 4.3, Z + .35, 'U3 LM358', 'wt', 4);
    s += box(16.2, 5.6, Z, 3.0, 1.5, .7, 'disp') + text(17.7, 4.9, Z + .7, 'หน้าจอ fixture', 'silk', -10);
    { const [a, b] = P(17.7, 6.35, Z + .7); s += `<text class="seg" id="seg" x="${f(a)}" y="${f(b + 8)}" text-anchor="middle">0.00 A</text>`; }
    // datasheet sheet
    s += `<g id="dsg"><rect class="paper" x="${DS.x}" y="${DS.y}" width="${DS.w}" height="${DS.h}"/><rect class="paperh" x="${DS.x}" y="${DS.y}" width="${DS.w}" height="26"/><text id="dsT" x="${DS.x + 10}" y="${DS.y + 18}">datasheet</text><g id="dsIn"></g></g>`;
    // thermometer readout
    s += `<g><rect x="${DS.x}" y="${DS.y + DS.h + 8}" width="130" height="30" rx="4" class="disp"/><text class="seg" id="thv" x="${DS.x + 65}" y="${DS.y + DS.h + 31}" text-anchor="middle" style="font-size:18px">25 °C</text><text class="sb" x="${DS.x + 140}" y="${DS.y + DS.h + 28}">อุณหภูมิใน fixture</text></g>`;
    // DMM
    const {x, y, w, h} = DM;
    s += `<g id="dmm"><rect class="dmb" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/><rect class="dmf" x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="8"/><rect class="dml" x="${x + 18}" y="${y + 18}" width="${w - 36}" height="56" rx="4"/>
      <text id="dmmv" x="${x + w - 26}" y="${y + 58}" text-anchor="end">0.00</text><text id="dmmu" x="${x + w - 24}" y="${y + 70}" text-anchor="end">V</text><text id="dmmm" x="${x + 24}" y="${y + 32}">DC V</text>
      <circle class="dmk" cx="${x + w / 2}" cy="${y + 118}" r="26"/><line x1="${x + w / 2}" y1="${y + 118}" x2="${x + w / 2 + 14}" y2="${y + 100}" stroke="#fff" stroke-width="3"/>
      <circle class="jack" cx="${x + 30}" cy="${y + h - 22}" r="7"/><circle class="jack r" cx="${x + w - 30}" cy="${y + h - 22}" r="7"/></g>`;
    s += `<path id="ld" d=""/><g id="pr"><path class="prb" d="M 12 -36 l 10 -40 l 8 2 l -10 40 z"/><line class="tip" x1="12" y1="-36" x2="0" y2="0"/></g>`;
    for (let k = 0; k < 4; k++) s += `<g class="tok" id="tk${k}" style="opacity:0"><rect x="-18" y="-30" width="36" height="20" rx="4"/><text x="0" y="-15" text-anchor="middle">1</text></g>`;
    return s + kitSVG();
  },
  init(api) { api.svg.onclick = null; },
  before(api, k) { calm(api);
    api.chip(null); hl(api, ''); api.qa('.tok').forEach(t => { t.style.opacity = 0; }); api.qa('.tr').forEach(t => t.classList.remove('on'));
    heat(api, 25); ['#tagQ', '#tagR', '#tagC'].forEach(s => { api.q(s).textContent = ''; }); relay(api, false); seg(api, '0.00 A');
    if (k === 0) { ds(api, 'LM358 ช่วงแรงดันสามตาราง', panelV(vcc)); probeTo(api, VCCP); meter(api, vcc.toFixed(2), 'V', 'DC V'); }
    if (k === 1) { ds(api, '2N3904 derating', panelDerate(T)); heat(api, T); heatTags(api, T); probeTo(api, [-1.5, 6]); meter(api, '----', '', 'OFF'); }
    if (k === 2) { ds(api, 'เส้นตัวเลขของราง 1.8 V', panelLine(boards(tol), 200)); probeTo(api, TP1); meter(api, nom.toFixed(3), 'V', 'DC V'); }
    if (k === 3) { tab = 0; syncDrive(api); probeTo(api, QC); }
    api.cardB(['ค่าที่อ่านจากมิเตอร์', 'ค่าที่คำนวณ', 'บอร์ดที่วัด', 'ค่าที่อ่านได้'][k], 'ตัวอย่าง', api.logTable(['#', 'รายการ', 'ค่า'], 'ยังไม่มีค่า กด PLAY'));
  },
  step(api, k) { CARDS[k](api); },
  cue(api, step, i) { kitCue(api, step, i, CUE, AMB); },
  async play(api, k) { startAmb(api, k, AMB);
    const P = (x, y, z = Z) => I.P(x, y, z), tk = j => api.q('#tk' + j);
    let n = 0;
    if (k === 0) {
      hl(api, 'amp'); api.pan(P(13, 4)[0]); probeTo(api, VCCP);
      const [x, y] = P(13.3, 3.5, Z + .4); api.chip(x - 60, y - 90, 'มิเตอร์แตะขาไฟเลี้ยงของ LM358'); await api.sleep(8000);
      for (const v of [0, 3, 5, 12, 30, 31, 33]) {
        const from = vcc; await api.tween(2600, e => { const w = from + (v - from) * e; ds(api, 'LM358 ช่วงแรงดันสามตาราง', panelV(w)); meter(api, w.toFixed(2), 'V', 'DC V'); });
        vcc = v; const z = zone(v); api.chip(x - 60, y - 90, `${v} V ${z.t}`, z.c === 'ok' ? '' : z.c); api.log([++n, `แรงดันเลี้ยง ${v} V`, api.res(z.c === 'ok' ? 'ใช้ได้' : z.c === 'bad' ? 'อันตราย' : 'ไม่รับประกัน', z.c)]);
        await api.sleep(2400);
      }
      vcc = 12; cardTables(api); ds(api, 'LM358 ช่วงแรงดันสามตาราง', panelV(12)); meter(api, '12.00', 'V', 'DC V');
      api.chip(x - 60, y - 90, 'ตาราง Electrical วัดที่ 5 V 25 °C'); await api.sleep(5000);
      for (let r = 1; r <= 3; r++) { ds(api, 'แถวในตาราง Electrical Characteristics', panelRows(r)); await api.sleep(3600); }
      api.chip(x - 60, y - 90, 'ใช้ MIN หรือ MAX ห้ามใช้ TYP คิดเกณฑ์', 'may'); await api.sleep(9000);
    }
    if (k === 1) {
      hl(api, ''); api.pan(P(8, 5)[0]); const t0 = 25;
      const [x, y] = P(6.2, 7.0, Z + 1); api.chip(x - 40, y - 80, 'fixture ปิดฝาและทำงานต่อเนื่อง บอร์ดจึงร้อนขึ้น'); await api.sleep(7000);
      for (const [a, b, ms] of [[t0, 75, 9000], [75, 85, 4000]]) {
        await api.tween(ms, e => { const t = a + (b - a) * e; heat(api, t); heatTags(api, t); ds(api, '2N3904 derating', panelDerate(t)); });
        api.log([++n, `${b} °C`, `Q1 ${pMax(b)} mW และ R1 เลื่อน ${rShift(b).toFixed(0)} Ω`]);
        api.chip(x - 40, y - 80, b === 75 ? 'ที่ 75 °C Q1 ทนได้เหลือ 375 mW' : 'ที่ 85 °C ตัวต้านทาน 10 kΩ เลื่อนไป 60 Ω', 'may'); await api.sleep(7000);
      }
      const [cx, cy] = P(5.4, .8, Z + .5); api.chip(cx + 20, cy - 70, 'C5 22 µF ค่อย ๆ หด');
      const save = [mTol, mHot, mBias]; mTol = mHot = mBias = false; heatTags(api, 85);
      for (const m of ['tol', 'hot', 'bias']) { if (m === 'tol') mTol = true; if (m === 'hot') mHot = true; if (m === 'bias') mBias = true; heatTags(api, 85); const ch = capChain(); api.log([++n, ch[ch.length - 1][0], `${ch[ch.length - 1][1].toFixed(1)} µF`]); api.chip(cx + 20, cy - 70, `${ch[ch.length - 1][0]} เหลือ ${ch[ch.length - 1][1].toFixed(1)} µF`, m === 'bias' ? 'bad' : ''); await api.sleep(4500); }
      [mTol, mHot, mBias] = save; T = 75;
      api.chip(cx + 20, cy - 70, 'ICT วัดตอนไม่มีไฟ จึงไม่เห็นค่าที่หายไปนี้', 'bad'); await api.sleep(9000);
    }
    if (k === 2) {
      hl(api, 'reg'); api.pan(P(5, 2)[0]); probeTo(api, TP1);
      const list = boards(tol), [x, y] = P(...TP1, Z + .1);
      api.chip(x + 20, y - 90, 'VOUT = 0.6 × (1 + 20k ÷ 10k) = 1.80 V'); await api.sleep(7000);
      api.q('#fb').classList.add('on'); await token(api, tk(0), S2(FB), 'FB', 2600, 'z'); api.q('#fb').classList.remove('on');
      api.chip(x + 20, y - 90, 'มิเตอร์วัด TP1 ทีละแผ่น'); let fails = 0;
      for (let i = 0; i < 200; i += 4) {
        const v = list[i]; meter(api, v.toFixed(3), 'V', 'DC V'); ds(api, 'เส้นตัวเลขของราง 1.8 V', panelLine(list, i + 4));
        for (let j = i; j < i + 4; j++) if (Math.abs(list[j] / nom - 1) > crit / 100) { fails++; api.log([j + 1, `แผ่นที่ ${j + 1}`, api.res(`${list[j].toFixed(3)} V หลุดเกณฑ์`, 'may')]); }
        await api.sleep(560);
      }
      api.chip(x + 20, y - 90, `ตก ${fails} จาก 200 แผ่น แต่ทุกแผ่นอยู่ในแถบ worst-case`, 'may'); await api.sleep(10000);
      api.chip(x + 20, y - 90, 'เกณฑ์แคบเกิน ต้องเสนอแก้ผ่านขั้นตอนอนุมัติ'); await api.sleep(6000);
    }
    if (k === 3) {
      hl(api, 'drv'); api.pan(P(6, 7)[0]); tab = 0; cardDrive(api); probeTo(api, QC);
      const [x, y] = P(5.8, 7.0, Z + 1); api.chip(x - 40, y - 90, 'GPIO สั่งเปิดรีเลย์'); await api.sleep(5000);
      for (const r of [3300, 330]) {
        rb = r; const d = drive(rb, 30); cardDrive(api); ds(api, 'คำนวณตัวขับรีเลย์', panelDrive(d)); relay(api, false); meter(api, '5.00', 'V', 'VCE');
        api.q('#gp').classList.add('on'); await token(api, tk(0), S2([...GP, ...RBQ]), `${d.i.toFixed(1)} mA`, 3000); api.q('#gp').classList.remove('on');
        api.q('#cin').classList.add('on'); api.q('#cout').classList.add('on');
        await token(api, tk(1), S2([...COIL_IN, [8.6, 7.2], ...COIL_OUT]), `${d.ic.toFixed(0)} mA`, 3200, d.c === 'bad' ? 'bad' : '');
        relay(api, d.c !== 'bad'); meter(api, d.vce.toFixed(2), 'V', 'VCE');
        api.chip(x - 40, y - 90, `Rb ${fmtR(r)} Ω กับ β 30 ${d.c === 'bad' ? 'เปิดไม่สุด รีเลย์ไม่ดูด' : 'อิ่มตัว รีเลย์ดูด'}`, d.c === 'bad' ? 'bad' : '');
        api.log([++n, `Rb ${fmtR(r)} Ω β 30`, api.res(`VCE ${d.vce.toFixed(2)} V`, d.c === 'bad' ? 'bad' : 'ok')]);
        await api.sleep(6000); api.q('#cin').classList.remove('on'); api.q('#cout').classList.remove('on');
      }
      hl(api, 'amp'); api.pan(P(15, 3)[0]); tab = 1; off = 0; amps = 0; cardDrive(api); syncDrive(api);
      const [sx, sy] = P(13.8, 1.6, Z + .2); api.chip(sx - 80, sy - 70, 'พัดลมไม่หมุน กระแสจริง 0 A');
      await token(api, tk(2), S2(KEL[0]), 'offset', 2400, 'bad'); seg(api, '3.00 A', 'bad'); api.log([++n, 'LM358 กระแสจริง 0 A', api.res('อ่านได้ 3.00 A', 'bad')]);
      api.chip(sx - 80, sy - 70, 'offset 3 mV × 50 = 150 mV หน้าจอจึงขึ้น 3 A', 'bad'); await api.sleep(9000);
      off = 2; cardDrive(api); syncDrive(api); api.log([++n, 'INA240 กระแสจริง 0 A', api.res('อ่านได้ 0.03 A', 'ok')]);
      api.chip(sx - 80, sy - 70, 'เปลี่ยนเป็น INA240 offset 25 µV เหลือ 0.025 A'); await api.sleep(7000);
      amps = 2; cardDrive(api); syncDrive(api);
      await token(api, tk(3), S2(FAN), '2 A', 4000, 'z'); api.chip(sx - 80, sy - 70, 'สาย sense แตะที่ขา shunt เอง ค่าจึงไม่เพี้ยน'); await api.sleep(8000);
    }
    api.chip(null); hl(api, '');
  },
  lab: {
    name: 'รีเลย์ไม่ดูดบางล็อต', run: 'ปล่อยล็อต',
    say: ['ในโหมดนี้ เราจะเลือกตัวต้านทาน Rb ให้ทรานซิสเตอร์ที่ขับรีเลย์บน fixture',
      'ทรานซิสเตอร์แต่ละล็อตมี β ไม่เท่ากัน ล็อตแรกสูง แต่ล็อตสุดท้ายต่ำจนถึง 30',
      'กดปล่อยล็อต แล้วดูช่องบนแผ่น datasheet สีแดงคือตัวที่เปิดไม่สุดจนรีเลย์ไม่ดูด',
      'ถ้าคิด Rb จาก β ต่ำสุด 30 แล้วให้ overdrive ราว IC หารสิบ รีเลย์จะดูดแน่นทุกล็อต'],
    enter(api) { calm(api);
      api.chip(null); hl(api, 'drv'); api.qa('.tok').forEach(t => { t.style.opacity = 0; }); api.pan(I.P(6, 7)[0]); relay(api, false); heat(api, 25); seg(api, '0.00 A');
      ['#tagQ', '#tagR', '#tagC'].forEach(s => { api.q(s).textContent = ''; }); probeTo(api, QC); meter(api, '----', 'V', 'VCE');
      lres = null; ds(api, 'ทรานซิสเตอร์สามล็อต', panelLots(runLots(lrb), 0));
      api.cardB('ผลแต่ละล็อต', 'ตัวอย่าง', api.logTable(['ล็อต', 'ดูดแน่น', 'เผื่อน้อย', 'ไม่ดูด'], 'ยังไม่ได้ปล่อยล็อต'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) { startAmb(api, 'lab', AMB);
      const res = runLots(lrb); lres = null; api.side(labSide(api));
      api.cardB('ผลแต่ละล็อต', 'ตัวอย่าง', api.logTable(['ล็อต', 'ดูดแน่น', 'เผื่อน้อย', 'ไม่ดูด'], 'กำลังทดสอบ'));
      const [x, y] = I.P(8.9, 7.3, Z + 1.4);
      for (let k = 0; k < 36; k++) {
        const u = res[Math.floor(k / 12)].units[k % 12];
        relay(api, false); meter(api, '5.00', 'V', 'VCE'); await api.sleep(120);
        relay(api, u.d.c !== 'bad'); meter(api, u.d.vce.toFixed(2), 'V', 'VCE'); ds(api, 'ทรานซิสเตอร์สามล็อต', panelLots(res, k + 1));
        api.chip(x, y - 60, `β = ${u.b} จึงได้ β × IB = ${u.d.cap.toFixed(0)} mA`, u.d.c === 'bad' ? 'bad' : u.d.c === 'may' ? 'may' : '');
        if (k % 12 === 11) { const L = res[Math.floor(k / 12)], c = s => L.units.filter(q => q.d.c === s).length; api.log([L.n, c('ok'), c('may'), api.res(String(c('bad')), c('bad') ? 'bad' : 'ok')]); }
        await api.sleep(380);
      }
      lres = res; api.side(labSide(api)); api.chip(null);
    }
  }
});
}
