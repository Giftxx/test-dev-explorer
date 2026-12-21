/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 14 สัญญาณและบัส จาก 0/1 ถึง PCIe
   Facts: TestBench/handbook/summary/p14_buses.py
   Real computation: logic levels and noise margin (JEDEC numbers on the page), I2C pull-up window
   Rmin = (VDD − VOL) ÷ IOL and Rmax = tr ÷ (0.8473 × Cb) with parallel pull-ups, reflection
   Γ = (ZL − Z0) ÷ (ZL + Z0), skew in ps and % of UI, TDR distance, UART 8N1 framing and a real
   receiver that samples mid-bit at its own baud (lab), PCIe bandwidth after downgrade. */
{
const E = TDX.api.esc;
let I;
const K = 30, Z = .3;
const f = v => v.toFixed(1);

/* ---------- maths ---------- */
const FAM = {
  '3.3': {vdd: 3.3, voh: 2.4, vih: 2.0, vil: 0.8, vol: 0.4},
  '1.8': {vdd: 1.8, voh: 1.35, vih: 1.17, vil: 0.63, vol: 0.45}};
let drv = '1.8', rcv = '3.3';
function levelCheck() {
  const d = FAM[drv], r = FAM[rcv];
  if (drv === '3.3' && rcv === '1.8') return {c: 'bad', t: 'ขาออก 3.3 V เกินแรงดันที่ขา 1.8 V ทนได้ (ราว 2.1 V) ชิปเสียได้ ต้องใช้ level shifter', hi: d.voh, lo: d.vol};
  const mh = d.voh - r.vih, ml = r.vil - d.vol;
  if (mh < 0) return {c: 'bad', t: `ขาออกส่ง 1 ได้ ${d.voh} V แต่ขาเข้าต้องได้อย่างน้อย ${r.vih} V จึงตกโซนไม่แน่นอน ต้องใช้ level shifter`, hi: d.voh, lo: d.vol, mh, ml};
  return {c: 'ok', t: `noise margin ฝั่ง 1 = ${d.voh} − ${r.vih} = ${mh.toFixed(2)} V และฝั่ง 0 = ${r.vil} − ${d.vol} = ${ml.toFixed(2)} V`, hi: d.voh, lo: d.vol, mh, ml};
}
// I2C pull-up window: 3.3 V, 400 kHz (tr ≤ 300 ns), VOL 0.4 V, IOL 3 mA
const VDD = 3.3, VOL = 0.4, IOL = 3e-3, TRMAX = 300e-9;
let cb = 200, cards = 2;
const rEff = () => 2200 / cards;
const rMin = () => (VDD - VOL) / IOL, rMax = () => TRMAX / (0.8473 * cb * 1e-12);
const trOf = r => 0.8473 * r * cb * 1e-12;
// transmission line
let z0 = 50, zl = 60, skew = 1;
const gamma = (zL, z) => zL === Infinity ? 1 : (zL - z) / (zL + z);
const UI800 = 18.8, UI400 = 37.6, PSMM = 6.7;
// UART
let ch = 'A';
const frame = c => { const b = c.charCodeAt(0) & 255, bits = [0]; for (let i = 0; i < 8; i++) bits.push((b >> i) & 1); bits.push(1); return {b, bits}; };
let bus = 0;
// PCIe
const GT = {1: 2.5, 2: 5, 3: 8, 4: 16, 5: 32};
let capG = 4, capW = 4, staG = 3, staW = 2;
const bwPct = () => (GT[staG] * staW) / (GT[capG] * capW) * 100;

/* ---------- layout ---------- */
const SDA = [[5, 4.2], [19.6, 4.2]], SCL = [[5, 4.8], [19.6, 4.8]];
const LVL = [[1.4, 8.6], [3.2, 8.6]];
const LANE = (i, pn) => [[5, 6.0 + i * .55 + pn * .18], [8.2, 6.0 + i * .55 + pn * .18], [9.6, 7.4 + i * .55 + pn * .18], [14.2, 7.4 + i * .55 + pn * .18]];
const TX = [[2.4, 2.0], [2.4, 1.0], [1.4, 1.0], [1.4, .6]];
const SPI = k => [[5, 2.4 + k * .3], [6.6, 2.4 + k * .3], [6.6, 1.6 + k * .1]];
const S2 = (a, z = Z + .05) => a.map(([x, y]) => I.P(x, y, z));
const hl = (api, id) => api.qa('.hlp').forEach(h => h.classList.toggle('on', h.id === 'h' + id));
const SC = {x: 700, y: 12, w: 330, h: 178};
function scope(api, title, inner) { api.q('#scT').textContent = title; api.q('#scIn').innerHTML = inner; api.q('#scope').style.opacity = 1; }
const scX = t => SC.x + 14 + t * (SC.w - 28), scY = v => SC.y + 40 + (1 - v) * (SC.h - 60);
async function token(api, el, pts, text, ms, cls = '') {
  el.querySelector('text').textContent = text; el.setAttribute('class', 'tok ' + cls); el.style.opacity = 1;
  await api.along(el, pts, ms, true); el.style.opacity = 0;
}

/* ---------- scope pictures ---------- */
function gauge(v, fam) {
  const r = FAM[fam], top = SC.y + 40, H = SC.h - 60, y = x => top + (1 - x / 3.6) * H, X0 = SC.x + 70, W = 70;
  const zone = (a, b, c) => `<rect x="${X0}" y="${f(y(b))}" width="${W}" height="${f(y(a) - y(b))}" class="${c}"/>`;
  return zone(r.vih, r.vdd, 'z1') + zone(r.vil, r.vih, 'zx') + zone(0, r.vil, 'z0') +
    `<text x="${X0 + W + 6}" y="${f(y(r.vih) + 4)}">VIH ${r.vih}</text><text x="${X0 + W + 6}" y="${f(y(r.vil) + 4)}">VIL ${r.vil}</text><text x="${X0 + W / 2}" y="${f(y(r.vdd) - 4)}" text-anchor="middle">ขาเข้า ${fam} V</text>` +
    (v == null ? '' : `<line class="mk" x1="${X0 - 30}" y1="${f(y(v))}" x2="${X0 + W + 4}" y2="${f(y(v))}"/><text class="mkt" x="${X0 - 34}" y="${f(y(v) + 4)}" text-anchor="end">${v} V</text>`);
}
function rcCurves(r) {
  const tau = r * cb * 1e-12, T = 900e-9; let s = '';
  s += `<line class="gl2" x1="${scX(0)}" y1="${f(scY(.7))}" x2="${scX(1)}" y2="${f(scY(.7))}"/><line class="gl2" x1="${scX(0)}" y1="${f(scY(.3))}" x2="${scX(1)}" y2="${f(scY(.3))}"/>`;
  const pts = []; for (let i = 0; i <= 80; i++) { const t = i / 80 * T; pts.push(`${f(scX(i / 80))},${f(scY(1 - Math.exp(-t / tau)))}`); }
  const tr = trOf(r), ok = r >= rMin() && r <= rMax();
  s += `<polyline class="wv ${ok ? '' : 'bad'}" points="${pts.join(' ')}"/>`;
  const t3 = -tau * Math.log(.7), t7 = -tau * Math.log(.3);
  if (t7 < T) s += `<line class="mk" x1="${f(scX(t3 / T))}" y1="${f(scY(.3))}" x2="${f(scX(t7 / T))}" y2="${f(scY(.7))}"/>`;
  s += `<text x="${SC.x + 16}" y="${SC.y + SC.h - 6}">tr 30→70% = ${(tr * 1e9).toFixed(0)} ns (เกณฑ์ไม่เกิน 300 ns)</text><text x="${SC.x + SC.w - 14}" y="${SC.y + SC.h - 24}" text-anchor="end">จอกว้าง 900 ns</text>`;
  return s;
}
function tdr(g, z) {
  const lvl = v => scY(.5 + v * .42); const a = .45;
  return `<polyline class="wv" points="${scX(0)},${f(lvl(0))} ${scX(a)},${f(lvl(0))} ${scX(a + .02)},${f(lvl(g))} ${scX(1)},${f(lvl(g))}"/><line class="gl2" x1="${scX(0)}" y1="${f(lvl(0))}" x2="${scX(1)}" y2="${f(lvl(0))}"/>` +
    `<text x="${SC.x + 16}" y="${SC.y + SC.h - 6}">เส้นแบน = สาย ${z} Ω  ${g > 0 ? 'นูนขึ้น = Z0 สูง' : g < 0 ? 'ยุบลง = Z0 ต่ำ' : 'ไม่สะท้อน'}  Γ = ${g === 1 ? '+1' : g.toFixed(2)}</text>`;
}
function uartWave(bits, upto, marks) {
  const n = bits.length + 1, w = 1 / n, lv = b => scY(b ? .85 : .15);
  let p = `${scX(0)},${f(lv(1))}`;
  bits.forEach((b, i) => { if (i < upto) p += ` ${f(scX((i + 1) * w))},${f(lv(1 * (i ? bits[i - 1] : 1)))} ${f(scX((i + 1) * w))},${f(lv(b))} ${f(scX((i + 2) * w))},${f(lv(b))}`; });
  let lab = ['start', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'stop'].map((t, i) => `<text x="${f(scX((i + 1.5) * w))}" y="${SC.y + SC.h - 6}" text-anchor="middle" class="${i === 0 || i === 9 ? 'or' : ''}">${t}</text>`).join('');
  return `<polyline class="wv" points="${p}"/>${lab}${marks || ''}`;
}

/* ---------- cards ---------- */
function cardLevels(api) {
  const r = levelCheck();
  api.cardA('ขาเข้าอ่าน 0 กับ 1 จากช่วงแรงดัน', 'เลือกไฟเลี้ยงของสองฝั่ง', `<div class="x14-two"><div><small>ชิปที่ส่ง (ขาออก)</small><div class="defs">${['1.8', '3.3'].map(v => `<button data-d="${v}" aria-pressed="${v === drv}">${v} V</button>`).join('')}</div></div>
    <div><small>ชิปที่รับ (ขาเข้า)</small><div class="defs">${['1.8', '3.3'].map(v => `<button data-r="${v}" aria-pressed="${v === rcv}">${v} V</button>`).join('')}</div></div></div>
    <div class="x14-kv"><span>ขาออกส่ง 1 / 0</span><b>VOH ${FAM[drv].voh} V / VOL ${FAM[drv].vol} V</b><span>ขาเข้ายอมรับ</span><b>1 ≥ VIH ${FAM[rcv].vih} V และ 0 ≤ VIL ${FAM[rcv].vil} V</b></div>
    <p class="defnote">${api.res(r.c === 'ok' ? 'ใช้ได้' : 'ใช้ไม่ได้', r.c)} ${E(r.t)}<br>ตัวเลขเป็นค่า JEDEC ที่ 2 mA ตามหนังสือ</p>`);
  api.A.onclick = e => { const d = e.target.closest('[data-d]'), q = e.target.closest('[data-r]'); if (d) drv = d.dataset.d; else if (q) rcv = q.dataset.r; else return; cardLevels(api); scope(api, 'แรงดันที่ขาเข้า', gauge(levelCheck().hi, rcv)); setLvlLabels(api); };
}
function setLvlLabels(api) { api.q('#lvA').textContent = `ชิป ${drv} V`; api.q('#lvB').textContent = `ชิป ${rcv} V`; }
function cardPull(api) {
  const r = rEff(), lo = rMin(), hi = rMax(), ok = r >= lo && r <= hi;
  api.cardA('pull-up ต้องอยู่ในกรอบ', 'บัส 3.3 V 400 kHz', `<label class="x14-sl">Cb ของบัส <input id="x14cb" type="range" min="50" max="400" step="10" value="${cb}"> <b>${cb} pF</b></label>
    <div class="defs" style="padding-top:0">${[1, 2, 3].map(n => `<button data-n="${n}" aria-pressed="${n === cards}">${n} การ์ดมี pull-up 2.2 kΩ</button>`).join('')}</div>
    <div class="x14-kv"><span>Rmin</span><b>(3.3 − 0.4) ÷ 3 mA = ${lo.toFixed(0)} Ω</b><span>Rmax</span><b>300 ns ÷ (0.8473 × ${cb} pF) = ${(hi / 1000).toFixed(2)} kΩ</b>
    <span>R ที่ได้จริง</span><b>2.2 kΩ ÷ ${cards} = ${r.toFixed(0)} Ω ${api.res(r < lo ? 'ต่ำกว่า Rmin' : r > hi ? 'สูงกว่า Rmax' : 'อยู่ในกรอบ', ok ? 'ok' : 'bad')}</b></div>
    <p class="defnote">${r < lo ? 'R ต่ำไป ชิปจะดึงสายลงเป็น 0 ไม่ไหว' : r > hi ? 'R สูงไป ขาขึ้นจะช้าเกินแบบครีบฉลาม ทำให้อ่านบิตพลาดเป็นบางรอบ' : 'R อยู่ระหว่าง Rmin กับ Rmax บัสจึงทำงานได้'} IOL 3 mA ในที่นี้คิดย้อนจากตัวเลข 967 Ω ในหนังสือ</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x14cb') return; cb = +e.target.value; cardPull(api); pullScene(api); document.getElementById('x14cb').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; cards = +b.dataset.n; cardPull(api); pullScene(api); };
}
function pullScene(api) { api.qa('.fcard').forEach((g, i) => { g.style.opacity = i < cards ? 1 : .15; }); scope(api, 'ขาขึ้นของ SDA', rcCurves(rEff())); }
function cardLine(api) {
  const g = gamma(zl, z0), crit = 5 * 1; // 5 cm per 1 ns of rise time
  const ZLS = [0, 40, 50, 60, 85, 100, Infinity];
  api.cardA('เร็วขึ้น ลายกลายเป็นสายส่งคลื่น', 'Γ = (ZL − Z0) ÷ (ZL + Z0)', `<div class="defs">${[50, 85, 100].map(z => `<button data-z="${z}" aria-pressed="${z === z0}">Z0 ${z} Ω</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${ZLS.map(z => `<button data-l="${z}" aria-pressed="${z === zl}">${z === 0 ? 'ปลายลัด' : z === Infinity ? 'ปลายเปิด' : 'ZL ' + z + ' Ω'}</button>`).join('')}</div>
    <div class="x14-big">Γ = ${zl === Infinity ? '+1 สะท้อนเท่าเดิม' : `(${zl} − ${z0}) ÷ (${zl} + ${z0}) = ${g.toFixed(3)}`} <small>${g === 0 ? 'ไม่สะท้อนเลย' : `คลื่นสะท้อนกลับ ${Math.abs(g * 100).toFixed(0)}%${g < 0 ? ' แบบกลับหัว' : ''}`}</small></div>
    <label class="x14-sl">P กับ N ยาวต่างกัน <input id="x14sk" type="range" min="0" max="3" step="0.1" value="${skew}"> <b>${skew.toFixed(1)} mm = ${(skew * PSMM).toFixed(1)} ps</b></label>
    <p class="defnote">${(skew * PSMM).toFixed(1)} ps กิน ${(skew * PSMM / UI800 * 100).toFixed(0)}% ของ UI ที่ 800G (18.8 ps) และ ${(skew * PSMM / UI400 * 100).toFixed(0)}% ที่ 400G<br>สัญญาณวิ่งบน FR-4 ราว 15 cm ต่อ ns ถ้า rise time 1 ns ลายที่ยาวเกินราว ${crit} cm ต้องคิดแบบสายส่งคลื่น</p>`);
  api.A.onclick = e => { const z = e.target.closest('[data-z]'), l = e.target.closest('[data-l]'); if (z) z0 = +z.dataset.z; else if (l) zl = l.dataset.l === 'Infinity' ? Infinity : +l.dataset.l; else return; cardLine(api); scope(api, 'TDR ของลาย', tdr(gamma(zl, z0), z0)); };
  api.A.oninput = e => { if (e.target.id !== 'x14sk') return; skew = +e.target.value; cardLine(api); document.getElementById('x14sk').focus(); };
}
function cardSlow(api) {
  const tabs = ['UART', 'SPI', 'PCIe'];
  let body = '';
  if (bus === 0) {
    const {b, bits} = frame(ch || 'A');
    body = `<div class="x14-in"><label>ตัวอักษร<input id="x14ch" value="${E(ch)}" maxlength="1" autocomplete="off"></label><div><small>รหัส</small><b>0x${b.toString(16).toUpperCase().padStart(2, '0')}</b></div></div>
      <div class="x14-bits">${bits.map((v, i) => `<span class="${i === 0 || i === 9 ? 'or' : ''}"><small>${i === 0 ? 'start' : i === 9 ? 'stop' : 'b' + (i - 1)}</small>${v}</span>`).join('')}</div>
      <p class="defnote">8N1 ส่ง b0 ก่อน ที่ 115200 บิตละ ${(1e6 / 115200).toFixed(2)} µs ตัวอักษรหนึ่งตัวใช้ 10 บิต = ${(10e6 / 115200).toFixed(1)} µs</p>`;
  } else if (bus === 1) {
    body = `<div class="x14-kv"><span>ส่งคำสั่ง</span><b>9F (อ่าน JEDEC ID)</b><span>flash ตอบ</span><b>EF 70 18 (ตัวอย่างรหัสรุ่น)</b><span>ถ้าได้ FF FF FF หรือ 00 00 00</span><b>แปลว่าไม่มีชิปตอบ</b></div>
      <p class="defnote">สายบน fixture ยาวราว 1 m ที่ 50 MHz ครึ่งรอบนาฬิกาคือ 10 ns แต่สัญญาณไปกลับใช้รวม 16 ns จึงไม่ทัน ส่วนที่ 12.5 MHz ครึ่งรอบคือ 40 ns จึงทัน</p>`;
  } else {
    const p = bwPct();
    body = `<div class="x14-two"><div><small>LnkCap ทำได้</small><div class="defs">${[3, 4, 5].map(g => `<button data-cg="${g}" aria-pressed="${g === capG}">Gen${g}</button>`).join('')}${[4, 8, 16].map(w => `<button data-cw="${w}" aria-pressed="${w === capW}">x${w}</button>`).join('')}</div></div>
      <div><small>LnkSta ได้จริง</small><div class="defs">${[2, 3, 4, 5].filter(g => g <= capG).map(g => `<button data-sg="${g}" aria-pressed="${g === staG}">Gen${g}</button>`).join('')}${[1, 2, 4, 8, 16].filter(w => w <= capW).map(w => `<button data-sw="${w}" aria-pressed="${w === staW}">x${w}</button>`).join('')}</div></div></div>
      <div class="x14-big">แบนด์วิดท์เหลือ ${p.toFixed(0)}% <small>(${GT[staG]} GT/s × ${staW}) ÷ (${GT[capG]} GT/s × ${capW}) ${p < 100 ? 'เครื่องยังบูตได้ แต่ลิงก์ downgraded' : 'ได้เต็มสเปก'}</small></div>`;
  }
  api.cardA('UART SPI และ PCIe', 'เลือกบัส', `<div class="tabs">${tabs.map((t, i) => `<button data-b="${i}" aria-pressed="${i === bus}">${t}</button>`).join('')}</div>${body}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-b]'), x = e.target.closest('[data-cg],[data-cw],[data-sg],[data-sw]');
    if (b) bus = +b.dataset.b;
    else if (x) { const d = x.dataset; if (d.cg) capG = +d.cg; if (d.cw) capW = +d.cw; if (d.sg) staG = +d.sg; if (d.sw) staW = +d.sw; staG = Math.min(staG, capG); staW = Math.min(staW, capW); }
    else return;
    cardSlow(api); if (bus === 0) scope(api, 'TX ของ UART', uartWave(frame(ch || 'A').bits, 10));
  };
  api.A.oninput = e => { if (e.target.id !== 'x14ch') return; ch = e.target.value.slice(-1) || ''; cardSlow(api); scope(api, 'TX ของ UART', uartWave(frame(ch || 'A').bits, 10)); const el = document.getElementById('x14ch'); el.focus(); };
}
const CARDS = [cardLevels, cardPull, cardLine, cardSlow];
function term(api, title, hint) { api.cardB(title, hint || '', `<pre class="x14-term" id="x14term"></pre>`); }
const tline = (api, t, cls) => { const el = document.getElementById('x14term'); if (el) { el.innerHTML += `<span class="${cls || ''}">${E(t)}</span>\n`; el.scrollTop = el.scrollHeight; } };

/* ---------- lab: UART receiver at its own baud ---------- */
const BAUDS = [[115200, 'บอร์ดได้ 115200 ตรง'], [111111, 'บอร์ดได้ 111111 (−3.5% ตามหนังสือ)'], [57600, 'บอร์ดตั้ง 57600'], [9600, 'บอร์ดตั้ง 9600']];
let txt = 'boot ok', bi = 1;
// sender sends 8N1 frames back to back at rate tx; PC samples at 115200: wait for a falling edge, then sample at (k+0.5) bit
function receive(text, tx, rx = 115200) {
  const bytes = [...new TextEncoder().encode(text)], Ts = 1 / tx, Tr = 1 / rx, wave = [];
  bytes.forEach(b => { wave.push(0); for (let i = 0; i < 8; i++) wave.push((b >> i) & 1); wave.push(1); });
  const end = wave.length * Ts, level = t => t < 0 || t >= end ? 1 : wave[Math.floor(t / Ts)];
  const out = []; let t = 0, firstMarks = null; const step = Ts / 64;
  while (t < end) {
    while (t < end && !(level(t - step) === 1 && level(t) === 0)) t += step;
    if (t >= end) break;
    const t0 = t; let v = 0; const smp = [];
    const st = level(t0 + .5 * Tr);
    for (let k = 0; k < 8; k++) { const s = t0 + (k + 1.5) * Tr; smp.push(s); v |= level(s) << k; }
    const stopT = t0 + 9.5 * Tr, stop = level(stopT); smp.unshift(t0 + .5 * Tr); smp.push(stopT);
    if (!firstMarks) firstMarks = {t0, smp, Ts};
    out.push({v, ok: st === 0 && stop === 1}); t = stopT;
  }
  const want = bytes, got = out.map(o => o.v), drift = Math.abs(1 - tx / rx) * 9.5;
  return {out, want, got, drift, firstMarks};
}
const show = v => v >= 32 && v < 127 ? String.fromCharCode(v) : '·';
function labCard(api) {
  api.cardA('ส่งข้อความผ่าน UART', 'PC ตั้ง 115200 8N1', `<div class="x14-in"><label class="w">ข้อความที่บอร์ดส่ง<input id="x14tx" value="${E(txt)}" maxlength="16" autocomplete="off"></label></div>
    <div class="defs">${BAUDS.map((b, i) => `<button data-i="${i}" aria-pressed="${i === bi}">${E(b[1])}</button>`).join('')}</div>
    <p class="defnote">PC เห็นขอบลงของ start bit แล้วสุ่มอ่านกลางบิตตามนาฬิกาของตัวเอง ถ้านาฬิกาสองฝั่งต่างกัน จุดอ่านจะค่อย ๆ เลื่อนออกจากกลางบิต</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x14tx') return; txt = e.target.value; const pos = e.target.selectionStart; labCard(api); const el = document.getElementById('x14tx'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { bi = +b.dataset.i; labCard(api); } };
}
function labSide(api, r) {
  const head = `<div class="blk stepc"><h3><i>⇄</i>baud ไม่ตรงกัน ตัวอักษรเพี้ยน</h3><p>บอร์ดส่งข้อความด้วยนาฬิกาของตัวเอง ส่วน PC อ่านที่ 115200 ลองเปลี่ยนความเร็วของบอร์ด แล้วกด <b>ส่ง</b></p></div>`;
  if (!r) return head;
  const bad = r.got.filter((v, i) => v !== r.want[i]).length + Math.abs(r.got.length - r.want.length);
  return head + `<div class="blk"><div class="kv"><div>ส่ง</div><div><code>${E(txt)}</code></div><div>PC ได้</div><div><code>${E(r.got.map(show).join(''))}</code> ${api.res(bad ? `ผิด ${bad} ตัว` : 'ตรงทุกตัว', bad ? 'bad' : 'ok')}</div>
    <div>จุดอ่าน stop bit</div><div>เลื่อนจากกลางบิต ${(r.drift * 100).toFixed(0)}% ของหนึ่งบิต</div></div></div>
    <div class="blk miss"><h4>อ่านผล</h4><ul>${BAUDS[bi][0] === 111111 ? '<li>ในภาพจำลองนี้ไม่มีสัญญาณรบกวน ตัวอักษรจึงยังตรง แต่จุดอ่านเลื่อนไปมากแล้ว หนังสือบอกว่านาฬิกาสองฝั่งคลาดรวมได้ราว 2–3.3% เมื่อคลาด −3.5% บนบอร์ดจริงจะเพี้ยนบางตัว</li>' : bad ? '<li>baud ผิดไปมาก ตัวอักษรจึงเพี้ยนแทบทุกตัว ให้เช็กว่าตั้ง baud ตรงกันก่อนสงสัยอย่างอื่น</li>' : '<li>baud ตรงกัน จุดอ่านอยู่กลางบิตทุกบิต</li>'}<li>เสียบสาย USB-serial รุ่น 5 V หรือตัวแปลง 3.3 V เข้าบัส 1.8 V ไม่ได้ เพราะขาของชิปเสียได้</li></ul></div>`;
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
  0: () => [[S2(LVL)], {n: 2, per: 1.6}],
  1: () => [[S2(SDA), S2(SCL)], {n: 3, per: 3}],
  2: () => [[S2(LANE(0, 0)), S2(LANE(1, 0)), S2(LANE(3, 0))], {n: 3, per: 1.6}],
  3: () => [[S2(TX)], {n: 3, per: 2.2}],
  spi: () => [[S2(SPI(1)), S2(SPI(2)).reverse()], {n: 3, per: 1.8, cls: 'b'}],
  pcie: () => [[0, 1, 3].map(i => S2(LANE(i, 0))), {n: 3, per: 1.6, cls: 'b'}],
  lab: () => [[S2(TX)], {n: 3, per: 2.2}]
};
const SCP = (dx, dy) => ({s: [SC.x + dx, SC.y + dy]});
const CUE = {
  0: [[.85, 8.6, Z + .3], [3.75, 8.6, Z + .3], SCP(105, 95), [2.3, 8.6, Z], SCP(60, 95), [3.75, 8.6, Z + .3], [.85, 8.6, Z + .3]],
  1: [[3.3, 4.2, Z + .45], [7.9, 3.4, Z + .3], SCP(165, 100), SCP(165, 100), SCP(165, 100), [20.0, 4.4, Z + 1.5], [12, 4.2, Z]],
  2: [[11, 7.4, Z], [11, 7.4, Z], [11, 7.6, Z], [12.5, 7.6, Z], SCP(165, 100), SCP(165, 100), [9.6, 8.0, Z], [11, 7.6, Z]],
  3: [[1.5, .4, Z + .5], [1.5, .4, Z + .5], SCP(165, 100), {at: [7.0, 1.25, Z + .35], flow: 'spi'}, {at: [11, 7.9, Z], flow: 'pcie'}, [11.5, 8.5, Z], [17.4, 8.3, Z + .3]],
  lab: [[1.5, .4, Z + .5], null, SCP(165, 40), [1.5, .4, Z + .5]]
};

TDX.add({
  id: 'b1-14',
  title: 'สัญญาณและบัส จาก 0/1 ถึง PCIe',
  sub: 'บิตไม่ได้หายไปเฉย ๆ แต่มันมาช้าไป สะท้อนกลับ หรือโดนรบกวน fail ที่เป็น ๆ หาย ๆ มักมาจาก **ค่าที่เฉียดขอบ** งาน TD จึงต้องรู้ว่าแต่ละบัสควรเช็กอะไรก่อน',
  cap: 'บอร์ดตัวอย่าง ค่าบนจอสโคปคำนวณจากค่าที่เลือก ชื่อชิ้นเป็นตัวอย่าง',
  alt: 'บอร์ดที่มี controller บัส I2C พร้อม pull-up และการ์ด fixture คู่สาย PCIe ไป SSD หัว UART และ SPI flash พร้อมจอสโคป',
  view: [1040, 610],
  css: `${KITCSS}#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

#scene .ft.pcb{fill:#1f6b3a}#scene .fl.pcb{fill:#14502b}#scene .fr.pcb{fill:#103f22}
#scene .smb{fill:#26282b!important;stroke:#111!important}
#scene .ssd{fill:#1d6a3a!important;stroke:#0b3a1e!important}
#scene .card{fill:#1d6a3a!important;stroke:#0b3a1e!important}
#scene .conn{fill:#3a3f45!important;stroke:#111!important}
#scene .dongle{fill:#e3e6ea!important;stroke:#6b6f75!important}
#scene .mtl{fill:#c9ccd0!important;stroke:#8a8f95!important}
#scene .wt{font:700 11.5px var(--mono);fill:#fff}
#scene .silk{font:600 11.5px var(--mono);fill:#f4f6f0;paint-order:stroke;stroke:#0d2a17;stroke-width:3px;stroke-linejoin:round}
#scene .tr{fill:none;stroke:#c08a3a;stroke-width:2.6;stroke-linejoin:round}
#scene .tr.p{stroke:var(--r)}#scene .tr.n{stroke:#26282b}
#scene .tr.cut{stroke-dasharray:4 5;opacity:.5}
#scene .tr.on{stroke:var(--y);stroke-width:3.4}
#scene .cable{fill:none;stroke:#6b6f75;stroke-width:5}
#scene .hlp{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:.85}
#scene .tok rect{fill:var(--y);stroke:#7a5200}#scene .tok text{font:700 12px var(--mono);fill:#3a2900}
#scene .tok.z rect{fill:var(--blue);stroke:#0b1a5e}#scene .tok.z text{fill:#fff}
#scene .tok.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .tok.bad text{fill:#fff}
#scene .fcard{transition:opacity .3s}
#scene .scb{fill:#2f3439;stroke:#111;stroke-width:1.5}
#scene .scs{fill:#0f1a14;stroke:#4a5560;stroke-width:1}
#scene .scg{stroke:#24402f;stroke-width:1}
#scene #scope text{font:500 11px var(--mono);fill:#9fe0b4}
#scene #scope .or{fill:#ffb366}
#scene #scT{font:600 12px var(--sans)!important;fill:#fff!important}
#scene .wv{fill:none;stroke:#ffe14d;stroke-width:2.2}#scene .wv.bad{stroke:#ff7a7a}
#scene .gl2{stroke:#4a7a5a;stroke-width:1;stroke-dasharray:4 4}
#scene .mk{stroke:#ff7a7a;stroke-width:2.4}#scene .mkt{fill:#ff9a9a!important;font-weight:700}
#scene .smp{fill:#4fd18b}#scene .smp.off{fill:#ff7a7a}
#scene .z1{fill:#1d6a3a;opacity:.8}#scene .zx{fill:#7a1d1d;opacity:.8}#scene .z0{fill:#1d3a7a;opacity:.8}
.x14-two{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;padding:8px 16px 0}
.x14-two small{color:var(--ink2);font-size:12.5px}.x14-two .defs{padding:4px 0 8px}
.x14-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;padding:6px 16px 10px;font-size:14px}
.x14-kv span{font:500 12.5px var(--mono);color:var(--ink2)}.x14-kv b{font:600 14px var(--mono)}
.x14-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x14-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x14-big{font:600 21px/1.35 var(--mono);padding:8px 16px 2px;color:var(--blue)}
.x14-big small{display:block;font:500 13.5px var(--sans);color:var(--ink2)}
.x14-in{display:flex;flex-wrap:wrap;align-items:end;gap:14px;padding:12px 16px 4px}
.x14-in label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}.x14-in label.w{flex:1}
.x14-in input{height:42px;min-width:64px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:600 17px var(--mono);color:var(--ink)}
.x14-in small{display:block;color:var(--ink2);font-size:12.5px}.x14-in b{font:600 22px var(--mono);color:var(--blue)}
.x14-bits{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;padding:8px 16px}
.x14-bits span{border:1.5px solid var(--blue);text-align:center;font:700 16px var(--mono);padding:2px 0}
.x14-bits span.or{border-color:#e8892b}.x14-bits small{display:block;font:500 10.5px var(--mono);color:var(--ink2)}
.x14-term{margin:0 16px 14px;padding:10px 12px;min-height:150px;max-height:260px;overflow:auto;background:#0f1a14;color:#9fe0b4;font:500 13px/1.5 var(--mono);white-space:pre-wrap}
.x14-term .bad{color:#ff9a9a}.x14-term .ok{color:#7be3a3}.x14-term .dim{color:#6a8a74}
`,
  steps: [
    {t: 'ระดับแรงดันของ 0 กับ 1',
      p: 'ขาเข้าของชิปตัดสินว่าเป็น 0 หรือ 1 จากช่วงแรงดัน ถ้าได้อย่างน้อย `VIH` จะอ่านเป็น 1 ถ้าไม่เกิน `VIL` จะอ่านเป็น 0 และช่วงระหว่างกลางคือ **โซนไม่แน่นอน** ส่วน `VOH` กับ `VOL` คือค่าที่ขาออกรับประกัน ระยะห่างระหว่างสองชุดนี้เรียกว่า `noise margin`',
      kv: [['3.3 V', 'VOH 2.4 VIH 2.0 VIL 0.8 VOL 0.4 จึงเผื่อไว้ 0.4 V'], ['1.8 V', 'VOH 1.35 VIH 1.17 VIL 0.63 VOL 0.45 จึงเผื่อเหลือแค่ 0.18 V'], ['1.8 V เข้า 3.3 V', 'ส่ง 1 ได้ 1.35 V จึง **ตกโซนกลาง**'], ['3.3 V เข้าขา 1.8 V', 'ขาที่ทนราว 2.1 V **เสียได้** ต้องใช้ `level shifter`']],
      mis: ['ปล่อยขาเข้าลอยไว้ ทำให้อ่านได้ 0 บ้าง 1 บ้าง', 'เสียบสาย USB-serial รุ่น 5 V หรือตัวแปลง 3.3 V เข้าบัส 1.8 V จนขาชิปเสีย'],
      q: {q: 'ชิป 1.8 V ส่ง 1 ออกมาได้ 1.35 V เข้าขาของชิป 3.3 V ที่ VIH 2.0 V จะเกิดอะไร', o: ['อ่านเป็น 1 ได้ปกติ', 'ตกโซนไม่แน่นอน อ่านพลาดได้', 'ชิป 3.3 V เสีย'], a: 1, w: '1.35 V ต่ำกว่า VIH 2.0 V แต่สูงกว่า VIL 0.8 V จึงอยู่ในโซนไม่แน่นอน ต้องใช้ level shifter'},
      say: ['ในวงจรดิจิทัล บิตหนึ่งก็คือแรงดันบนสายเส้นหนึ่ง ขาเข้าของชิปจะดูแรงดันนั้นแล้วตัดสินว่าเป็นศูนย์หรือหนึ่ง',
        'ถ้าแรงดันสูงอย่างน้อยเท่า VIH ชิปจะอ่านเป็นหนึ่ง ถ้าไม่เกิน VIL จะอ่านเป็นศูนย์ ส่วนช่วงระหว่างกลางคือโซนไม่แน่นอน',
        'ดูจอสโคปมุมขวาบน แถบสีเขียวคือช่วงที่อ่านเป็นหนึ่ง แถบแดงคือโซนไม่แน่นอน และแถบน้ำเงินคือช่วงที่อ่านเป็นศูนย์',
        'บิตที่วิ่งบนสายตอนนี้ส่งมาจากชิปไฟเลี้ยง 1.8 โวลต์ ไปเข้าชิปไฟเลี้ยง 3.3 โวลต์',
        'ชิป 1.8 โวลต์รับประกันว่าส่งหนึ่งได้อย่างน้อย 1.35 โวลต์ แต่ชิป 3.3 โวลต์ต้องการอย่างน้อย 2.0 โวลต์ เส้นสีแดงบนจอจึงตกอยู่ในโซนไม่แน่นอน',
        'ถ้ากลับกัน ชิป 3.3 โวลต์ส่งเข้าขาของชิป 1.8 โวลต์ที่ทนได้ราว 2.1 โวลต์ ขานั้นอาจเสีย ทั้งสองกรณีจึงต้องใช้ level shifter',
        'สิ่งที่ต้องจำคือ ก่อนต่อสายสัญญาณสองฝั่ง ให้เช็กไฟเลี้ยงของทั้งสองฝั่งให้ตรงกันเสมอ']},
    {t: 'pull-up ของ I2C',
      p: 'สาย I2C ถูกชิปดึงลงได้อย่างเดียว ส่วนขาขึ้นอาศัยตัวต้านทาน pull-up ค่า R ต้องอยู่ในกรอบสองฝั่ง ถ้าน้อยกว่า `Rmin = (VDD − VOL) ÷ IOL` ชิปจะดึงลงไม่ไหว ถ้ามากกว่า `Rmax = tr ÷ (0.8473 × Cb)` ขาขึ้นจะช้าเกิน บัส 3.3 V 400 kHz ที่ Cb 200 pF ใช้ได้ **967 Ω ถึง 1.77 kΩ**',
      kv: [['tr', 'วัดระหว่าง 30% ถึง 70% และต้องไม่เกิน 300 ns ที่ 400 kHz'], ['Cb', 'มาจากขาชิป ลาย และ **สายกับการ์ดของ fixture**'], ['2.2 kΩ สามตัวขนาน', 'ได้ 733 Ω จึง **ต่ำกว่า Rmin**'], ['R มากไป', 'ขาขึ้นช้าเป็นรูปครีบฉลาม']],
      mis: ['ลดนาฬิกา I2C จนผ่านแล้วปิดเรื่อง ทั้งที่ **ต้นเหตุยังอยู่**', 'ใส่ pull-up ซ้ำไว้ทุกการ์ด จนค่าที่ขนานกันต่ำกว่า Rmin'],
      q: {q: 'บัส 3.3 V มีการ์ดสามใบ แต่ละใบมี pull-up 2.2 kΩ ค่ารวมเป็นอย่างไร', o: ['6.6 kΩ สูงกว่า Rmax', '733 Ω ต่ำกว่า Rmin', '2.2 kΩ เท่าเดิม'], a: 1, w: 'ตัวต้านทานที่ขนานกันสามตัวเหลือ 2.2 kΩ ÷ 3 = 733 Ω ซึ่งต่ำกว่า Rmin 967 Ω ชิปจึงดึงสายลงไม่ไหว'},
      say: ['I2C คือบัสสองเส้นที่ใช้คุยกับชิปเล็ก ๆ บนบอร์ด เช่นเซนเซอร์อุณหภูมิ เส้นหนึ่งคือ SDA สำหรับข้อมูล อีกเส้นคือ SCL สำหรับนาฬิกา',
        'ชิปบนบัสนี้ดึงสายลงเป็นศูนย์ได้อย่างเดียว ส่วนการขึ้นเป็นหนึ่งต้องอาศัยตัวต้านทาน pull-up ที่ต่อไปยังไฟเลี้ยง',
        'ดูจอสโคป เส้นสีเหลืองคือขาขึ้นของ SDA มันโค้งเพราะ pull-up ต้องชาร์จความจุของสายที่เรียกว่า Cb',
        'ถ้า R มากไป ขาขึ้นจะช้าจนเป็นรูปครีบฉลาม ที่ 400 กิโลเฮิรตซ์ เวลาขึ้นจาก 30 ถึง 70 เปอร์เซ็นต์ต้องไม่เกิน 300 นาโนวินาที',
        'ถ้า R น้อยไป ชิปจะดึงสายลงไม่ไหว ตัวอย่างในหนังสือคือบัส 3.3 โวลต์ Cb 200 พิโคฟารัด ใช้ได้ตั้งแต่ 967 โอห์มถึง 1.77 กิโลโอห์ม',
        'การ์ดสีเขียวที่เสียบบน fixture ตอนนี้แต่ละใบมี pull-up 2.2 กิโลโอห์ม ถ้าเสียบสามใบ ค่าที่ขนานกันจะเหลือ 733 โอห์ม ซึ่งต่ำกว่าขั้นต่ำ',
        'สิ่งที่ต้องจำคือ ถ้า I2C หายเป็นบางรอบ ให้เช็ก pull-up กับเวลาขาขึ้นก่อน และอย่าแก้ด้วยการลดนาฬิกาแล้วปิดเรื่อง']},
    {t: 'สัญญาณเร็ว ลายกลายเป็นสายส่ง',
      p: 'บน FR-4 สัญญาณวิ่งราว **15 cm ต่อ ns** ลายที่ยาวเกินราว 5 cm × rise time (ns) ต้องคิดแบบสายส่งคลื่น ซึ่งมี `Z0` ที่ขึ้นกับรูปหน้าตัด ถ้า ZL ปลายทางไม่เท่า Z0 คลื่นจะสะท้อนกลับตาม `Γ = (ZL − Z0) ÷ (ZL + Z0)` คู่สาย P กับ N ต้อง **ยาวเท่ากันและวิ่งชิดกัน**',
      kv: [['Z0 ที่ใช้บ่อย', 'สายเดี่ยว 50 Ω คู่ 100 Ω และ PCIe Gen4 Gen5 บนการ์ด 85 Ω'], ['ช่วง 60 Ω บนลาย 50 Ω', 'สะท้อนราว 9%'], ['TDR', 'นูนขึ้น = Z0 สูง ยุบลง = Z0 ต่ำ และระยะ = ความเร็ว × เวลา ÷ 2'], ['skew 1 mm', '6.7 ps กิน 35% ของ UI ที่ 800G แต่ที่ 400G แค่ 18%']],
      mis: ['ต่อสายเครื่องวัดสลับ P กับ N จนผลกลับหัว', 'ลายเดิมที่ผ่าน 400G แต่ตก 800G แล้วไม่สงสัยเรื่องที่ขึ้นกับความถี่ เช่น loss หรือ `via stub`'],
      q: {q: 'ลาย 50 Ω มีช่วงหนึ่งเป็น 60 Ω คลื่นจะสะท้อนกลับราวเท่าไร', o: ['ไม่สะท้อน', 'ราว 9%', 'ราว 50%'], a: 1, w: 'Γ = (60 − 50) ÷ (60 + 50) ≈ 0.09 คือสะท้อนกลับราว 9%'},
      photos: [{"f": "scr_tdr_trace.jpg", "t": "บนจอ TDR จริง เส้นแบนคือสาย และจุดที่ยุบลงทางขวาคือปลายสายที่มีตัวเก็บประจุต่ออยู่"}],
      say: ['พอสัญญาณเร็วขึ้นมาก ลายทองแดงบนบอร์ดไม่ได้เป็นแค่สายต่อ แต่ทำตัวเหมือนท่อที่คลื่นวิ่งผ่าน',
        'บนแผ่น FR-4 สัญญาณวิ่งราว 15 เซนติเมตรต่อนาโนวินาที ถ้าลายยาวเกินราว 5 เซนติเมตรต่อหนึ่งนาโนวินาทีของ rise time ต้องคิดแบบสายส่งคลื่น',
        'ลายแบบนี้มีค่าที่เรียกว่า Z0 ซึ่งขึ้นกับรูปหน้าตัด ไม่ได้ขึ้นกับความยาว คู่สายของ PCIe บนการ์ดใช้ 85 โอห์ม',
        'ดูคลื่นสีเหลืองที่วิ่งบนคู่สายไปทาง SSD เมื่อเจอจุดที่ค่าไม่เท่า Z0 คลื่นส่วนหนึ่งจะสะท้อนกลับมา',
        'ขนาดของคลื่นสะท้อนคำนวณจาก ZL ลบ Z0 หารด้วย ZL บวก Z0 ตัวอย่างในหนังสือคือช่วง 60 โอห์มบนลาย 50 โอห์ม จะสะท้อนราว 9 เปอร์เซ็นต์',
        'จอสโคปตอนนี้ทำหน้าที่เป็น TDR ถ้าเส้นนูนขึ้นแปลว่า Z0 สูง เช่นขาช่องเสียบ ถ้ายุบลงแปลว่า Z0 ต่ำ เช่น via หรือแผ่นบัดกรีใหญ่',
        'เส้นสีแดงกับสีดำคือคู่สาย P กับ N ตัวรับอ่านผลต่างของสองเส้น สัญญาณรบกวนที่โดนทั้งสองเส้นเท่ากันจึงหักล้างกันหาย แต่ถ้ายาวต่างกันแค่ 1 มิลลิเมตร ที่ 800G ก็กินเวลาไปถึง 35 เปอร์เซ็นต์ของหนึ่งบิต',
        'สิ่งที่ต้องจำคือ สัญญาณเร็วให้ดู Z0 การสะท้อน skew และ loss']},
    {t: 'UART SPI และ PCIe',
      p: '`UART` ไม่มีสายนาฬิกา สองฝั่งจึงต้องตกลง `baud` ไว้ก่อน แต่ละตัวอักษรเริ่มด้วย start 0 ตามด้วยข้อมูล 8 บิต และปิดด้วย stop 1 เรียกว่า `8N1` `SPI` ใช้ `CS#` เลือกชิปและไม่มี ACK ส่วน `PCIe` นับเป็น lane ถ้า lane ขาด **ความกว้างลด** ถ้าสัญญาณไม่ดี **ความเร็วลด** แต่เครื่องยังบูตได้',
      kv: [['UART', 'นาฬิกาสองฝั่งคลาดรวมได้ราว 2–3.3% และ 111,111 แทน 115200 คือคลาด −3.5% จะเพี้ยนบางตัว'], ['SPI', 'ส่ง `9F` แล้ว flash ตอบรหัสรุ่น เช่น EF 70 18 ถ้าได้ FF FF FF หรือ 00 00 00 แปลว่าไม่มีชิปตอบ'], ['SPI บน fixture', 'verify ได้ 0x2E แทน 0x5C คือเลื่อนหนึ่งบิต ถ้าลดนาฬิกาแล้วผ่าน ต้นเหตุคือ **จังหวะ** ไม่ใช่ไฟล์'], ['PCIe', 'Gen4 x4 ที่เหลือ Gen3 x2 ได้แบนด์วิดท์แค่ **25%**']],
      mis: ['ดูแค่ว่า `lspci` **เจออุปกรณ์** แต่ไม่เทียบ `LnkSta` กับสเปก', 'ตั้ง `mode` ของ SPI ไม่ตรงกับชิป ทำให้อ่านเหลื่อมไปครึ่งจังหวะ'],
      q: {q: 'lspci เจอ SSD แต่ LnkSta บอก 8GT/s Width x2 ทั้งที่ LnkCap คือ 16GT/s x4 แปลว่าอะไร', o: ['ลิงก์ปกติ เพราะเจออุปกรณ์แล้ว', 'ลิงก์ downgraded เหลือแบนด์วิดท์ 25%', 'SSD เสียทั้งตัว'], a: 1, w: '(8 × 2) ÷ (16 × 4) = 25% เครื่องยังใช้ได้ แต่ทั้งความเร็วและความกว้างลดลง จึงต้องเทียบ LnkSta กับสเปกทุกครั้ง'},
      photos: [{"f": "uart_cable.jpg", "t": "สาย USB-serial มีหัว USB ด้านหนึ่ง และมีสายหกเส้นสีต่างกันอีกด้าน ต้องเช็กก่อนว่าเส้นไหนคือ GND TX และ RX"}, {"f": "spi_flash_soic8.jpg", "t": "SPI flash รุ่น 25Q80 ในภาพเป็นตัวถัง SOIC-8 และมีจุดบอกขา 1 ที่มุมซ้ายล่าง"}],
      say: ['บัสที่เจอบ่อยบน fixture มีสามแบบ แบบแรกคือ UART ซึ่งใช้ต่อ console ของบอร์ด',
        'UART ไม่มีสายนาฬิกา สองฝั่งจึงต้องตกลงความเร็วหรือ baud ไว้ก่อน เช่น 115200',
        'ดูจอสโคป ตัวอักษร A คือ 0x41 เริ่มด้วย start bit ที่เป็นศูนย์ แล้วส่งบิต b0 ก่อนไปจนถึง b7 และปิดด้วย stop bit ที่เป็นหนึ่ง ที่ 115200 แต่ละบิตกินเวลา 8.68 ไมโครวินาที',
        'แบบที่สองคือ SPI ที่ใช้อ่าน flash เส้น CS# ดึงลงเพื่อเลือกชิป เราส่งคำสั่ง 9F แล้ว flash ควรตอบรหัสรุ่นกลับมา เช่น EF 70 18 ถ้าได้ FF ล้วนหรือศูนย์ล้วน แปลว่าไม่มีชิปตอบ',
        'แบบที่สามคือ PCIe ที่นับเป็น lane หนึ่ง lane คือคู่ส่งกับคู่รับ ดูคู่สายไป SSD ในภาพ lane 2 ขาดอยู่',
        'ลิงก์ยังขึ้นได้แต่ความกว้างลดจาก x4 เหลือ x2 และถ้าสัญญาณไม่ดี ความเร็วก็ลดด้วย Gen4 x4 ที่เหลือ Gen3 x2 ได้แบนด์วิดท์แค่ 25 เปอร์เซ็นต์',
        'สิ่งที่ต้องจำคือ อย่าดูแค่ว่า lspci เจออุปกรณ์ ต้องเทียบ LnkSta กับ LnkCap และสเปกทุกครั้ง']}
  ],
  draw(api) {
    I = api.iso(K, 330, 110);
    const {box, fy, top, text, P, pts} = I;
    let s = I.grid(-3, 24, -3, 12);
    s += box(0, 0, 0, 22, 10, Z, 'pcb');
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="hlp" id="h${id}" points="${pts([[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]])}"/>`;
    const tr = (id, a, c = '') => `<polyline class="tr ${c}" id="${id}" points="${pts(a.map(([x, y]) => [x, y, Z + .02]))}"/>`;
    s += hlp('lvl', .1, 7.7, 4.7, 9.8) + hlp('i2c', 4.8, 3.6, 21.6, 6.0) + hlp('hs', 4.8, 5.6, 15, 9.8) + hlp('slow', 0, 0, 8.4, 3.4);
    // traces
    s += tr('sda', SDA) + tr('scl', SCL) + tr('lvl', LVL) + tr('tx', TX);
    for (let k = 0; k < 4; k++) s += tr('spi' + k, SPI(k));
    for (let i = 0; i < 4; i++) s += tr(`ln${i}p`, LANE(i, 0), 'p' + (i === 2 ? ' cut' : '')) + tr(`ln${i}n`, LANE(i, 1), 'n' + (i === 2 ? ' cut' : ''));
    // controller
    s += box(1.6, 2.0, Z, 3.4, 4.4, .45, 'smb') + text(3.3, 4.2, Z + .45, 'controller', 'wt', 4);
    // level demo chip
    s += box(.3, 8.1, Z, 1.1, 1.0, .3, 'smb') + box(3.2, 8.1, Z, 1.1, 1.0, .3, 'smb');
    { const [a, b] = P(.85, 9.1, Z); s += `<text class="silk" id="lvA" x="${f(a)}" y="${f(b + 18)}" text-anchor="middle">ชิป 1.8 V</text>`; }
    { const [a, b] = P(3.75, 9.1, Z); s += `<text class="silk" id="lvB" x="${f(a)}" y="${f(b + 18)}" text-anchor="middle">ชิป 3.3 V</text>`; }
    // I2C devices, pull-ups, fixture connector + cards
    s += box(9.8, 3.0, Z, 1.6, 1.0, .3, 'smb') + text(10.6, 2.4, Z, 'เซนเซอร์', 'silk', -2) + box(13.4, 3.0, Z, 1.6, 1.0, .3, 'smb') + text(14.2, 2.4, Z, 'EEPROM', 'silk', -2);
    s += box(7.6, 3.1, Z, .7, .35, .25, 'mtl') + box(7.6, 3.6, Z, .7, .35, .25, 'mtl') + text(8.6, 3.1, Z, 'pull-up', 'silk', -10);
    s += box(17.5, 3.6, Z, 1.2, 1.6, .5, 'conn') + text(15.6, 5.6, Z, 'J9 ไป fixture', 'silk', 12);
    for (let c = 0; c < 3; c++) s += `<g class="fcard">${box(19.0 + c * .9, 3.7, Z, .15, 1.4, 2.0, 'card')}${box(19.0 + c * .9, 3.9, Z + 1.2, .17, .5, .22, 'mtl')}</g>`;
    s += text(20.6, 3.4, Z + 2.1, 'การ์ด fixture', 'silk', -24);
    s += text(12, 4.5, Z, 'SDA  SCL', 'silk', 22);
    // SSD (M.2)
    s += box(14.2, 7.0, Z + .05, 6.4, 2.6, .12, 'ssd'); for (let k = 0; k < 3; k++) s += box(15.2 + k * 1.6, 7.4, Z + .17, 1.2, 1.6, .18, 'smb');
    s += text(17.4, 8.3, Z + .35, 'SSD (PCIe x4)', 'wt', 4) + text(11, 7.0, Z, 'lane 0 ถึง 3', 'silk', -6);
    // UART header + dongle, SPI flash
    s += box(.9, .1, Z, 1.2, .6, .5, 'conn') + text(1.5, .4, Z + .5, 'TX RX GND', 'silk', -10);
    s += `<polyline class="cable" points="${pts([[1.5, .2, Z + .6], [1.5, -1.5, Z + .6], [-1.6, -1.5, Z + .6]])}"/>` + box(-3.4, -2.1, Z, 1.8, 1.2, .5, 'dongle') + text(-2.5, -1.5, Z + .5, 'USB-serial', 'silk', -8);
    s += box(6.2, .7, Z, 1.6, 1.1, .35, 'smb') + text(7.0, 1.25, Z + .35, 'flash', 'wt', 4) + text(7.0, .7, Z + .35, 'SPI flash', 'silk', -8);
    // scope (front panel)
    s += `<g id="scope"><rect class="scb" x="${SC.x - 6}" y="${SC.y - 6}" width="${SC.w + 12}" height="${SC.h + 12}" rx="8"/><rect class="scs" x="${SC.x}" y="${SC.y + 24}" width="${SC.w}" height="${SC.h - 24}"/>`;
    for (let k = 1; k < 10; k++) s += `<line class="scg" x1="${SC.x + k * SC.w / 10}" y1="${SC.y + 24}" x2="${SC.x + k * SC.w / 10}" y2="${SC.y + SC.h}"/>`;
    for (let k = 1; k < 5; k++) s += `<line class="scg" x1="${SC.x}" y1="${SC.y + 24 + k * (SC.h - 24) / 5}" x2="${SC.x + SC.w}" y2="${SC.y + 24 + k * (SC.h - 24) / 5}"/>`;
    s += `<text id="scT" x="${SC.x + 8}" y="${SC.y + 16}">สโคป</text><g id="scIn"></g></g>`;
    // tokens
    for (let k = 0; k < 6; k++) s += `<g class="tok" id="tk${k}" style="opacity:0"><rect x="-16" y="-30" width="32" height="20" rx="4"/><text x="0" y="-15" text-anchor="middle">1</text></g>`;
    return s + kitSVG();
  },
  init(api) { api.svg.onclick = null; },
  before(api, k) { calm(api);
    api.chip(null); hl(api, ''); api.qa('.tok').forEach(t => { t.style.opacity = 0; }); api.qa('.tr').forEach(t => t.classList.remove('on'));
    setLvlLabels(api);
    if (k === 0) scope(api, 'แรงดันที่ขาเข้า', gauge(null, rcv));
    if (k === 1) pullScene(api); else api.qa('.fcard').forEach(g => { g.style.opacity = 1; });
    if (k === 2) scope(api, 'TDR ของลาย', tdr(gamma(zl, z0), z0));
    if (k === 3) scope(api, 'TX ของ UART', uartWave(frame(ch || 'A').bits, 0));
    term(api, ['ขาเข้าอ่านได้', 'I2C log', 'สิ่งที่ตัวรับเห็น', 'console ของ fixture'][k], 'ตัวอย่าง');
  },
  step(api, k) { CARDS[k](api); },
  cue(api, step, i) { kitCue(api, step, i, CUE, AMB); },
  async play(api, k) { startAmb(api, k, AMB);
    const P = (x, y, z = Z) => I.P(x, y, z), tk = j => api.q('#tk' + j);
    if (k === 0) {
      hl(api, 'lvl'); api.pan(P(2.3, 8.6)[0]); const r = levelCheck(), rr = FAM[rcv];
      const [cx, cy] = P(2.3, 8.6, Z + .35);
      api.chip(cx + 30, cy - 70, `ชิป ${drv} V ส่งบิตไปชิป ${rcv} V`); await api.sleep(9000);
      for (const b of [1, 0, 1, 1, 0, 1]) {
        const v = b ? r.hi : r.lo, read = v >= rr.vih ? '1' : v <= rr.vil ? '0' : '?';
        api.q('#lvl').classList.add('on');
        await token(api, tk(0), S2(LVL), String(b), 1400, read === '?' ? 'bad' : b ? '' : 'z');
        scope(api, 'แรงดันที่ขาเข้า', gauge(v, rcv));
        tline(api, `ส่ง ${b} = ${v} V → อ่านได้ ${read === '?' ? 'ไม่แน่นอน' : read}`, read === '?' ? 'bad' : 'ok');
        api.chip(cx + 30, cy - 70, read === '?' ? `${v} V อยู่ระหว่าง VIL ${rr.vil} กับ VIH ${rr.vih} อ่านไม่แน่นอน` : `${v} V อ่านเป็น ${read}`, read === '?' ? 'bad' : '');
        await api.sleep(3200);
      }
      api.chip(cx + 30, cy - 70, r.c === 'ok' ? 'ใช้ได้ มี noise margin เหลือ' : 'ต้องใช้ level shifter', r.c === 'ok' ? '' : 'bad'); await api.sleep(6000);
    }
    if (k === 1) {
      hl(api, 'i2c'); api.pan(P(14, 4.5)[0]); pullScene(api);
      const [x, y] = P(18.1, 4.4, Z + .5);
      api.chip(x - 120, y - 80, 'controller ดึง SDA ลง แล้ว pull-up ยกขึ้น'); await api.sleep(8000);
      const r = rEff(), lo = rMin(), hi = rMax();
      for (let n = 0; n < 5; n++) {
        api.q('#sda').classList.add('on'); await token(api, tk(0), S2(SDA), n % 2 ? '0' : '1', 1800, n % 2 ? 'z' : (r > hi ? 'bad' : ''));
        api.q('#sda').classList.remove('on');
        tline(api, `R = ${r.toFixed(0)} Ω  tr = ${(trOf(r) * 1e9).toFixed(0)} ns  ${r < lo ? 'ต่ำกว่า Rmin ดึงลงไม่ไหว' : r > hi ? 'tr เกิน 300 ns' : 'ผ่าน'}`, r < lo || r > hi ? 'bad' : 'ok');
        await api.sleep(2600);
      }
      api.chip(x - 120, y - 80, `${cards} การ์ด → R = ${r.toFixed(0)} Ω ${r < lo ? 'ต่ำกว่า Rmin' : r > hi ? 'สูงกว่า Rmax' : 'อยู่ในกรอบ'}`, r < lo || r > hi ? 'bad' : ''); await api.sleep(9000);
    }
    if (k === 2) {
      hl(api, 'hs'); api.pan(P(10, 7.5)[0]);
      const g = gamma(zl, z0), lane = S2(LANE(0, 0)), back = lane.slice().reverse();
      const [x, y] = P(9.6, 7.4, Z); api.chip(x + 20, y - 70, `คลื่นวิ่งราว 15 cm ต่อ ns บนลาย Z0 ${z0} Ω`); await api.sleep(9000);
      for (let n = 0; n < 3; n++) {
        api.q('#ln0p').classList.add('on');
        await token(api, tk(0), lane, 'คลื่น', 2200);
        api.q('#ln0p').classList.remove('on');
        tline(api, `ไปถึงจุด ZL ${zl === Infinity ? 'เปิด' : zl + ' Ω'} → สะท้อน Γ = ${g === 1 ? '+1' : g.toFixed(3)}`, g ? 'bad' : 'ok');
        if (g) await token(api, tk(1), back, `${g > 0 ? '+' : '−'}${Math.abs(g * 100).toFixed(0)}%`, 2200, g < 0 ? 'z' : 'bad');
        else await api.sleep(1500);
        scope(api, 'TDR ของลาย', tdr(g, z0)); await api.sleep(2500);
      }
      api.chip(x + 20, y - 70, `P กับ N ยาวต่าง ${skew.toFixed(1)} mm = ${(skew * PSMM).toFixed(1)} ps = ${(skew * PSMM / UI800 * 100).toFixed(0)}% ของ UI ที่ 800G`, 'may');
      await Promise.all([token(api, tk(2), S2(LANE(1, 0)), 'P', 3000), (async () => { await api.sleep(300 * skew); await token(api, tk(3), S2(LANE(1, 1)), 'N', 3000, 'z'); })()]);
      await api.sleep(9000);
    }
    if (k === 3) {
      hl(api, 'slow'); api.pan(P(3, 1)[0]); bus = 0; cardSlow(api);
      const {b, bits} = frame(ch || 'A'); const [x, y] = P(1.5, .4, Z + .5);
      api.chip(x + 30, y - 60, `UART 8N1 ตัว ${ch || 'A'} = 0x${b.toString(16).toUpperCase()}`); await api.sleep(6000);
      for (let i = 0; i < bits.length; i++) {
        scope(api, 'TX ของ UART', uartWave(bits, i + 1)); api.q('#tx').classList.add('on');
        await token(api, tk(0), S2(TX), String(bits[i]), 900, i === 0 || i === 9 ? 'bad' : bits[i] ? '' : 'z');
      }
      tline(api, `[115200 8N1] ${ch || 'A'}`, 'ok'); api.q('#tx').classList.remove('on'); await api.sleep(6000);
      bus = 1; cardSlow(api); const [fx, fy] = P(7.0, 1.2, Z + .35);
      api.chip(fx + 30, fy - 60, 'SPI: CS# ลง แล้วส่ง 9F'); tline(api, '$ flashrom --flash-name   (ตัวอย่าง)', 'dim');
      await token(api, tk(0), S2(SPI(1)), '9F', 2400); await token(api, tk(1), S2(SPI(2)).reverse(), 'EF 70 18', 2600, 'z');
      tline(api, 'JEDEC ID: EF 70 18', 'ok'); api.chip(fx + 30, fy - 60, 'flash ตอบรหัสรุ่น EF 70 18'); await api.sleep(9000);
      bus = 2; cardSlow(api); hl(api, 'hs'); api.pan(P(10, 7.5)[0]);
      const [px, py] = P(11, 8.5, Z); api.chip(px + 20, py - 80, 'lane 2 ขาด ลิงก์ยังขึ้นแต่เหลือ x2', 'bad');
      await Promise.all([0, 1, 3].map((i, j) => token(api, tk(j), S2(LANE(i, 0)), 'lane ' + i, 3200, 'z')));
      tline(api, '$ sudo lspci -s 01:00.0 -vv', 'dim'); tline(api, 'LnkCap: Speed 16GT/s, Width x4'); tline(api, 'LnkSta: Speed 8GT/s (downgraded), Width x2 (downgraded)', 'bad');
      api.chip(px + 20, py - 80, `แบนด์วิดท์เหลือ ${bwPct().toFixed(0)}% ของสเปก`, 'bad'); await api.sleep(10000);
    }
    api.chip(null); hl(api, '');
  },
  lab: {
    name: 'baud ไม่ตรง', run: 'ส่ง',
    photos: [{"f": "uart_cable.jpg", "t": "สายเส้นนี้คือสายที่ใช้ต่อ console ของบอร์ดเข้ากับ PC"}],
    say: ['ในโหมดนี้ บอร์ดจะส่งข้อความออกทาง UART ส่วน PC ตั้งไว้ที่ 115200',
      'ลองเลือกความเร็วของบอร์ดในการ์ด แล้วกดส่ง',
      'ดูจุดสีเขียวบนจอสโคป จุดเหล่านี้คือตำแหน่งที่ PC อ่านแต่ละบิต ถ้าความเร็วสองฝั่งไม่ตรงกัน จุดจะค่อย ๆ เลื่อนออกจากกลางบิต',
      'ช่อง console ด้านล่างจะแสดงข้อความที่ PC ได้รับจริง ให้เทียบกับข้อความที่บอร์ดส่ง'],
    enter(api) { calm(api);
      api.chip(null); hl(api, 'slow'); api.qa('.tok').forEach(t => { t.style.opacity = 0; }); api.pan(I.P(3, 1)[0]);
      scope(api, 'TX ของบอร์ด และจุดที่ PC อ่าน', uartWave(frame('b').bits, 10));
      term(api, 'console บน PC (115200 8N1)', ''); labCard(api); api.side(labSide(api));
    },
    async go(api) { startAmb(api, 'lab', AMB);
      const tx = BAUDS[bi][0], r = receive(txt || ' ', tx);
      term(api, 'console บน PC (115200 8N1)', `บอร์ดส่งที่ ${tx}`);
      const fm = r.firstMarks;
      if (fm) {
        const bits = frame(txt[0] || ' ').bits, total = 11 * fm.Ts;
        const marks = fm.smp.map((t, i) => { const x = SC.x + 14 + (t + fm.Ts) / total * (SC.w - 28), c = Math.floor(t / fm.Ts + 1e-9); const mid = Math.abs((t / fm.Ts) - (c + .5)) < .35; return `<circle class="smp ${mid ? '' : 'off'}" cx="${f(x)}" cy="${f(SC.y + 34)}" r="4"/>`; }).join('');
        scope(api, 'TX ของบอร์ด และจุดที่ PC อ่าน', uartWave(bits, 10, marks));
      }
      const [x, y] = I.P(1.5, .4, Z + .5); let line = '';
      for (let i = 0; i < r.got.length; i++) {
        api.q('#tx').classList.add('on');
        await token(api, api.q('#tk0'), S2(TX), show(r.want[i] ?? 32), 500);
        line += show(r.got[i]); const el = document.getElementById('x14term'); if (el) el.innerHTML = `<span class="dim">${E('> ')}</span><span class="${r.got[i] === r.want[i] ? 'ok' : 'bad'}">${E(line)}</span>`;
      }
      api.q('#tx').classList.remove('on');
      const bad = r.got.filter((v, i) => v !== r.want[i]).length + Math.abs(r.got.length - r.want.length);
      api.chip(x + 30, y - 60, bad ? `PC ได้ผิด ${bad} ตัว` : 'PC ได้ตรงทุกตัว', bad ? 'bad' : '');
      api.side(labSide(api, r));
    }
  }
});
}
