/* สรุป Linux หน้างาน (เล่ม 3) · หน้า 10 I2C, mux, i2cdetect และเซนเซอร์ hwmon
   Facts: TestBench/handbook/summary4/p10_i2c.py (deeper: handbook-linux/src)
   Real computation: hex address <-> 7-bit binary and address clash without a mux, i2cdetect -l list and
   normal-diff header against golden, i2cdetect -y grid (row + column = address, UU / -- / number) and what
   i2cget then returns, hwmon unit conversion (milli, power in micro, fan RPM), limit check, find hwmon by name. */
{
const E = TDX.api.esc;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let I;
const K = 31, Z = .3;
/* routes on the board (x, y): bus pair from CPU, then per mux channel */
const ROUTES = {
  main: [[3.4, 4.3], [5.4, 4.3]],
  c0: [[6.6, 3.8], [7.1, 3.8], [7.1, 1.6], [8.4, 1.6]],
  c1: [[6.6, 4.0], [7.3, 4.0], [7.3, 3.6], [7.6, 3.6]],
  c2: [[6.6, 4.4], [7.2, 4.4], [7.2, 5.1], [7.6, 5.1]],
  c3: [[6.6, 4.7], [6.9, 4.7], [6.9, 6.4], [10.3, 6.4], [10.3, 5.8]],
  psu1: [[9.4, 1.4], [10.2, 1.4]],
  psu2: [[9.4, 1.8], [9.8, 1.8], [9.8, 2.7], [13.6, 2.7], [13.6, 2.4]]
};
for (let i = 0; i < 4; i++) ROUTES['c' + (4 + i)] = [[5.6 + i * .25, 5.0], [5.6 + i * .25, 7.5 - i * .2], [7.9 + i * 2.2, 7.5 - i * .2], [7.9 + i * 2.2, 7.7]];
const hx = (n, w = 2) => '0x' + n.toString(16).padStart(w, '0');

/* ---------- the sample I2C map of SW-800 (from the page) ---------- */
// mux 0x70 on i2c-0: ch0 -> i2c-1 (mux 0x71), ch1 -> i2c-2 lm75, ch2 -> i2c-3 EEPROM, ch3 -> i2c-4 CPLD, ch4..7 -> i2c-5..8 ports
const CH = [
  {bus: 1, what: 'mux ชั้น 2 (0x71)', dev: [[0x71, 'mux ชั้น 2']]},
  {bus: 2, what: 'เซนเซอร์ lm75', dev: [[0x48, 'lm75'], [0x49, 'lm75']]},
  {bus: 3, what: 'EEPROM ของระบบ', dev: [[0x56, 'EEPROM']]},
  {bus: 4, what: 'CPLD', dev: [[0x60, 'CPLD']]},
  {bus: 5, what: 'พอร์ต 1', dev: [[0x50, 'โมดูลพอร์ต']]},
  {bus: 6, what: 'พอร์ต 2', dev: [[0x50, 'โมดูลพอร์ต']]},
  {bus: 7, what: 'พอร์ต 3', dev: [[0x50, 'โมดูลพอร์ต']]},
  {bus: 8, what: 'พอร์ต 4', dev: [[0x50, 'โมดูลพอร์ต']]}
];
function devices(bus, st) {
  if (bus === 0) return {0x70: '70'};
  if (bus === 9 || bus === 10) {
    const psu = bus - 8;
    if (st.mux2 || (psu === 2 && st.unseated)) return null;
    return {0x50: 'UU', 0x58: '58'};
  }
  if (bus > 10) return st.mux2 ? null : {};
  const c = CH[bus - 1]; if (!c) return null;
  const m = {}; c.dev.forEach(([a]) => { m[a] = a.toString(16); }); return m;
}
const busExists = (bus, st) => bus <= 8 || (!st.mux2 && bus <= 16);
function busList(st) {
  const out = [['i2c-0', 'smbus', 'SMBus I801 adapter']];
  for (let b = 1; b <= 8; b++) out.push([`i2c-${b}`, 'i2c', `i2c-0-mux (chan_id ${b - 1})`]);
  if (!st.mux2) for (let b = 9; b <= 16; b++) out.push([`i2c-${b}`, 'i2c', `i2c-1-mux (chan_id ${b - 9})`]);
  return out.map(r => `${r[0].padEnd(7)}${r[1].padEnd(6)}${r[2]}`);
}
// "normal" diff for one deleted block, like diff golden now
function normalDiff(a, b) {
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && a.length === b.length) return [];
  let j = 0; while (j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const del = a.slice(i, a.length - j), add = b.slice(i, b.length - j);
  const r = (s, e) => s === e ? `${s}` : `${s},${e}`;
  if (!add.length) return [`${r(i + 1, a.length - j)}d${i}`, ...del.map(l => '< ' + l)];
  if (!del.length) return [`${i}a${r(i + 1, b.length - j)}`, ...add.map(l => '> ' + l)];
  return [`${r(i + 1, a.length - j)}c${r(i + 1, b.length - j)}`, ...del.map(l => '< ' + l), '---', ...add.map(l => '> ' + l)];
}
function i2cget(bus, addr, st) {
  if (!busExists(bus, st)) return `Error: Could not open file /dev/i2c-${bus}`;
  const d = devices(bus, st) || {};
  if (d[addr] === 'UU') return `Error: Could not set address to ${hx(addr)}: Device or resource busy`;
  if (!d[addr]) return 'Error: Read failed';
  if ((bus === 9 || bus === 10) && addr === 0x58) return '0xf845';
  return null;
}
const HW = [
  {f: 'temp1_input', raw: 34500, k: 'temp'}, {f: 'in2_input', raw: 12050, k: 'in'}, {f: 'curr2_input', raw: 45500, k: 'curr'},
  {f: 'power2_input', raw: 546000000, k: 'power'}, {f: 'fan1_input', raw: 9600, k: 'fan'}
];
const UNIT = {temp: ['°C', 1e3], in: ['V', 1e3], curr: ['A', 1e3], power: ['W', 1e6], fan: ['RPM', 1]};
const fmt = v => Number.isInteger(v) ? v.toLocaleString('en-US') : (+v.toFixed(3)).toLocaleString('en-US', {maximumFractionDigits: 3});

/* ---------- state ---------- */
let st = {mux2: false, unseated: false}, ch = 1, scanBus = 9, cell = 0x58, milliPower = false, hwRaw = HW.map(h => h.raw);
let t2 = 83500, t2max = 80000, hwOrder = ['coretemp', 'lm75', 'pmbus', 'lm75'], scen = 'unseated', labRes = null;

/* ---------- motion ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
let R = {}, FLOWS = [], DOTS = [], ph = 0, SCAN = false, scanA = 8;
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
function frame(api, dt) {
  ph += dt * .0004;
  let u = 0;
  for (const [r, n, sp, c] of FLOWS) {
    const pts = R[r]; if (!pts) continue;
    for (let k = 0; k < n && u < DOTS.length; k++) { const e = DOTS[u++]; e.setAttribute('class', 'x310-dot ' + (c || '')); api.at(e, ptAt(pts, (ph * sp + k / n) % 1)); }
  }
  for (; u < DOTS.length; u++) DOTS[u].setAttribute('class', 'x310-dot off');
  const cur = api.q('#tcur'); if (cur) cur.style.opacity = (ph * 9) % 1 < .5 ? 1 : 0;
  const g = api.q('#gcur');
  if (g) {
    if (SCAN) { scanA = 8 + Math.floor((ph * 60) % 112); const [x, y] = cellXY(scanA); g.setAttribute('x', x - 10); g.setAttribute('y', y - 13); g.style.opacity = 1; }
    else g.style.opacity = 0;
  }
  api.qa('.x310-led').forEach((e, i) => { e.style.opacity = (ph * 7 + i * .3) % 1 < .6 ? 1 : .35; });
}
async function ambient(api) {
  do {
    let last = 0;
    await api.tween(1400, (e, k) => { const d = (k - last) * 1400; last = k; frame(api, d); });
    if (reduced()) await api.sleep(700);
  } while (talking());
}
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }

/* ---------- terminal ---------- */
const TX = 728, TY = 14, TW = 306, LH = 17.5, NL = 16, T0 = TY + 46;
let tTok = 0, tLines = [];
function tShow(api, i, s, c) { const e = api.q('#tl' + i); if (!e) return; e.textContent = s; e.setAttribute('class', 'x310-tl ' + (c || '')); }
function tCur(api, i, n) { const c = api.q('#tcur'); if (c) { c.setAttribute('x', (TX + 12 + n * 7.53).toFixed(1)); c.setAttribute('y', (T0 + Math.min(i, NL - 1) * LH - 11).toFixed(1)); } }
function term(api, lines, type = true) {
  const tok = ++tTok; tLines = lines.slice(-NL);
  for (let i = 0; i < NL; i++) tShow(api, i, '', '');
  if (!type || reduced()) { tLines.forEach((l, i) => tShow(api, i, l[0], l[1])); tCur(api, tLines.length, 0); return Promise.resolve(); }
  return (async () => {
    for (let i = 0; i < tLines.length; i++) {
      const [s, c] = tLines[i];
      if (c === 'cmd') {
        for (let k = 1; k <= s.length; k += 2) { if (tok !== tTok) return; tShow(api, i, s.slice(0, k), c); tCur(api, i, k); await api.sleep(26); }
        tShow(api, i, s, c); await api.sleep(240);
      } else { if (tok !== tTok) return; tShow(api, i, s, c); tCur(api, i + 1, 0); await api.sleep(70); }
    }
    if (tok === tTok) tCur(api, tLines.length, 0);
  })();
}
const tMark = (api, i, c) => { const e = api.q('#tl' + i); if (e && tLines[i]) e.setAttribute('class', 'x310-tl ' + (tLines[i][1] || '') + ' ' + c); };
const cmd = s => ['$ ' + s, 'cmd'];
const LIST = s => [cmd('sudo i2cdetect -l'), ...busList(s).map(l => [l, ''])];
const SENS = s => [cmd('sensors'), ['lm75-i2c-2-48', 'b'], ['temp1:   +34.5°C  (high = +80.0°C)'], ['pmbus-i2c-9-58', 'b'], ['vin:     230.00 V'], ['vout1:    12.05 V'], ['pout1:   546.00 W'],
  ...(s.mux2 || s.unseated ? [] : [['pmbus-i2c-10-58', 'b'], ['vin:     230.00 V'], ['vout1:    12.04 V']])];

/* ---------- grid panel ---------- */
const GX = TX + 44, GY = 404, CW = 16.4, RH = 18.4;
const cellXY = a => [GX + (a % 16) * CW, GY + Math.floor(a / 16) * RH];
function drawGrid(api, bus) {
  const ex = busExists(bus, st), d = ex ? (devices(bus, st) || {}) : {};
  api.q('#gtitle').textContent = ex ? `$ sudo i2cdetect -y ${bus}   (ตัวอย่าง)` : `$ sudo i2cdetect -y ${bus}   ไม่มีบัสนี้`;
  for (let a = 0; a < 128; a++) {
    const e = api.q('#g' + a); if (!e) continue;
    const inRange = a >= 8 && a <= 0x77;
    const v = !ex ? '' : !inRange ? '' : d[a] || '--';
    e.textContent = v;
    e.setAttribute('class', 'x310-gc ' + (v === 'UU' ? 'uu' : v && v !== '--' ? 'hit' : '') + (a === cell ? ' sel' : ''));
  }
}

/* ---------- scene helpers ---------- */
const on = (api, ids) => { api.qa('.x310-h').forEach(e => e.classList.remove('on')); ids.forEach(i => api.q('#h' + i)?.classList.add('on')); };
const lit = (api, ids) => api.qa('.x310-tr').forEach(e => e.classList.toggle('lit', ids.includes(e.dataset.r)));
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function muxShow(api, c) { const t = api.q('#muxch'); if (t) t.textContent = c == null ? '' : 'ch ' + c; }
function sceneState(api) {
  api.q('#psu2g')?.setAttribute('transform', st.unseated ? `translate(${(.9 * K * .866).toFixed(1)},${(-.9 * K * .5).toFixed(1)})` : '');
  api.q('#hmux2')?.classList.toggle('bad', st.mux2);
  api.qa('.x310-psu').forEach(e => e.classList.toggle('dim', st.mux2));
}
const P3 = a => a.map(p => I.P(p[0], p[1], p[2] ?? Z + .03));
const SPOT = {CPU: [2.1, 4.3, Z + .6], MUX: [6.0, 4.3, Z + .5], MUX2: [8.9, 1.6, Z + .5], LM: [8.0, 3.6, Z + .4], EE: [8.0, 5.1, Z + .4], CPLD: [10.3, 5.1, Z + .5], PSU1: [11.3, 1.3, Z + 1.4], PSU2: [14.1, 1.3, Z + 1.4], PORT: [9.6, 8.3, Z + .9]};

/* ---------- cards ---------- */
function cardMux(api) {
  const c = CH[ch];
  api.cardA('mux 0x70 เปิดทีละช่อง', 'กดเลือกช่องของ mux', `<div class="defs">${CH.map((x, i) => `<button data-c="${i}" aria-pressed="${i === ch}">ch ${i}</button>`).join('')}</div>
   <p class="defnote">ช่อง ${ch} ของ mux กลายเป็นบัส <b>i2c-${c.bus}</b> ต่อกับ${E(c.what)} (แผนที่ตัวอย่างของ SW-800)</p>
   <div class="mes"><table><thead><tr><th>ชิป</th><th>address</th><th>7 บิต</th></tr></thead><tbody>${c.dev.map(([a, n]) => `<tr><td>${E(n)}</td><td><code>${hx(a)}</code></td><td><code>${a.toString(2).padStart(7, '0').replace(/^(...)/, '$1 ')}</code></td></tr>`).join('')}</tbody></table></div>
   <div class="defs" style="padding-top:6px"><button id="nomux">ถ้าไม่มี mux: ต่อทุกพอร์ตบนสายเดียว</button></div><div id="clash"></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-c]');
    if (b) { ch = +b.dataset.c; cardMux(api); FLOWS = [['c' + ch, 4, 1.1]]; lit(api, ['main', 'c' + ch]); muxShow(api, ch); return; }
    if (e.target.closest('#nomux')) {
      const addrs = CH.slice(4).map(c => c.dev[0][0]), same = addrs.filter(a => a === 0x50).length;
      document.getElementById('clash').innerHTML = `<p class="defnote">CPU ส่ง address ${hx(0x50)} ออกไปบนสายเดียว มีชิป <b>${same}</b> ตัวที่ตอบพร้อมกัน ${api.res('ชนกัน แยกไม่ได้ว่าตัวไหน', 'bad')} บนสวิตช์จริงมีพอร์ต 64 ตัวที่ใช้ 0x50 เหมือนกันหมด</p>`;
      FLOWS = [['c4', 2, 1.1], ['c5', 2, 1.1], ['c6', 2, 1.1], ['c7', 2, 1.1]]; lit(api, ['main', 'c4', 'c5', 'c6', 'c7']); on(api, ['PORT']);
    }
  };
}
function cardList(api) {
  const g = busList({}), n = busList(st), d = normalDiff(g, n);
  api.cardA('i2cdetect -l เทียบกับ golden', 'สลับให้ mux ชั้น 2 เสีย แล้วดู diff', `<div class="defs"><button id="m2" aria-pressed="${st.mux2}">${st.mux2 ? 'mux ชั้น 2 เสีย' : 'mux ชั้น 2 ปกติ'}</button></div>
   <p class="defnote">golden มี <b>${g.length}</b> บัส เครื่องนี้เห็น <b>${n.length}</b> บัส</p>
   <pre class="x310-pre">$ diff golden/sw800-i2c.txt now.txt\n${d.length ? d.map(l => `<span class="${l[0] === '<' ? 'm' : l[0] === '>' ? 'p' : 'h'}">${E(l)}</span>`).join('\n') : '(ไม่มีอะไรออก)'}</pre>
   <p class="defnote">${d.length ? `หาย ${g.length - n.length} บัสพร้อมกัน ซึ่งเท่ากับทุกช่องของ mux ชั้น 2 ${api.res('สงสัย mux ชั้น 2 ตัวเดียว', 'bad')} ขั้นต่อไปคือ <code>dmesg | grep -i -e i2c -e pca954</code>` : api.res('บัสครบเหมือน golden', 'ok')}</p>
   <label class="x310-in"><span>สคริปต์หาบัสจากชื่อ adapter</span><select id="adp">${['i2c-1-mux (chan_id 0)', 'i2c-1-mux (chan_id 1)', 'i2c-0-mux (chan_id 1)'].map(a => `<option>${a}</option>`).join('')}</select></label><p class="defnote" id="adpr"></p>`);
  const find = () => { const a = document.getElementById('adp').value, hit = busList(st).find(l => l.endsWith(a)); document.getElementById('adpr').innerHTML = hit ? `เจอบรรทัด <code>${E(hit.split(' ')[0])}</code> จึงใช้บัสนี้ ไม่ว่าเลขจะเปลี่ยนไปเท่าไรหลังบูต` : api.res('ไม่เจอบัสที่มีชื่อนี้ สคริปต์ควรหยุดและรายงาน', 'bad'); };
  find();
  api.A.onclick = e => { if (!e.target.closest('#m2')) return; st.mux2 = !st.mux2; sceneState(api); cardList(api); fire(term(api, st.mux2 ? [cmd('diff golden/sw800-i2c.txt now.txt'), ...d2t(normalDiff(busList({}), busList(st)))] : LIST(st), false)); };
  api.A.onchange = e => { if (e.target.id === 'adp') find(); };
}
const d2t = d => d.map(l => [l, l[0] === '<' ? 'm' : l[0] === '>' ? 'p' : '']);
function cardScan(api) {
  const ex = busExists(scanBus, st), d = ex ? devices(scanBus, st) || {} : {}, v = d[cell] || '--';
  const get = i2cget(scanBus, cell, st);
  api.cardA('i2cdetect -y แล้ว i2cget', 'เลือกบัส แล้วแตะช่องในตาราง', `<div class="defs">${[0, 2, 3, 4, 5, 9, 10].map(b => `<button data-b="${b}" aria-pressed="${b === scanBus}">i2c-${b}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button id="seat" aria-pressed="${st.unseated}">${st.unseated ? 'PSU2 เสียบไม่สุด' : 'PSU2 เสียบสุด'}</button></div>
   <div class="x310-grid">${['', ...'0123456789abcdef'].map(c => `<b>${c}</b>`).join('')}${[0, 1, 2, 3, 4, 5, 6, 7].map(r => `<b>${r}0:</b>` + Array.from({length: 16}, (_, c) => { const a = r * 16 + c, inR = a >= 8 && a <= 0x77, x = !ex || !inR ? '' : d[a] || '--'; return `<i data-a="${a}" class="${x === 'UU' ? 'uu' : x && x !== '--' ? 'hit' : ''} ${a === cell ? 'sel' : ''}">${x}</i>`; }).join('')).join('')}</div>
   <p class="defnote">${ex ? `ช่องแถว <b>${Math.floor(cell / 16)}0</b> คอลัมน์ <b>${(cell % 16).toString(16)}</b> คือ address <b>${hx(cell)}</b> ขึ้นว่า <code>${v}</code> ${v === 'UU' ? 'แปลว่า driver จับอยู่' : v === '--' ? 'แปลว่าไม่มีชิปตอบ' : 'แปลว่ามีชิปตอบ'}` : api.res('ไม่มีบัสนี้', 'bad')}<br><code>sudo i2cget -y ${scanBus} ${hx(cell)} 0x8d w</code> ได้ <code>${E(get || '(ค่าของ register นั้น)')}</code></p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-b]'), c = e.target.closest('[data-a]');
    if (b) scanBus = +b.dataset.b; else if (c) cell = +c.dataset.a; else if (e.target.closest('#seat')) { st.unseated = !st.unseated; sceneState(api); } else return;
    cardScan(api); drawGrid(api, scanBus); scanFlows(api);
  };
}
function scanFlows(api) {
  const r = scanBus === 9 ? 'psu1' : scanBus === 10 ? 'psu2' : scanBus === 0 ? 'main' : scanBus <= 8 ? 'c' + (scanBus - 1) : null;
  FLOWS = r ? [[r, 4, 1.1]] : []; lit(api, r ? ['main', r === 'psu1' || r === 'psu2' ? 'c0' : r, r] : []);
}
function cardHw(api) {
  const rows = HW.map((h, i) => { const [u, div] = UNIT[h.k], d = h.k === 'power' && milliPower ? 1e3 : div; return {h, i, u, d, v: hwRaw[i] / d}; });
  const over = t2 > t2max;
  api.cardA('hwmon: ไฟล์ละหนึ่งค่า ต้องรู้หน่วย', 'แก้ค่าดิบได้ ค่าตัวอย่าง', `<div class="mes"><table class="x310-hw"><thead><tr><th>ไฟล์</th><th>ค่าดิบ</th><th>หาร</th><th>ค่าจริง</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.h.k === 'power' && milliPower ? 'bad' : ''}"><td><code>${r.h.f}</code></td><td><input data-i="${r.i}" value="${hwRaw[r.i]}" inputmode="numeric"></td><td>${r.d === 1 ? 'ไม่ต้อง' : fmt(r.d)}</td><td style="white-space:nowrap"><b>${fmt(r.v)} ${r.u}</b></td></tr>`).join('')}</tbody></table></div>
   <div class="defs" style="padding-top:4px"><button id="mp" aria-pressed="${milliPower}">${milliPower ? 'อ่าน power เป็น milli (ผิด)' : 'อ่าน power เป็น micro (ถูก)'}</button></div>
   <p class="defnote"><code>temp2_input</code> <input class="x310-sm" id="t2" value="${t2}" inputmode="numeric"> เทียบ <code>temp2_max</code> <input class="x310-sm" id="t2m" value="${t2max}" inputmode="numeric"> ได้ ${fmt(t2 / 1000)} °C กับ ${fmt(t2max / 1000)} °C ${over ? api.res('เกิน limit', 'bad') : api.res('ไม่เกิน', 'ok')}<br>driver ไม่ได้ตัดสินให้ เราต้องเทียบกับ limit ของขั้นตอนเอง</p>
   <div class="x310-hwn">${hwOrder.map((n, i) => `<span class="${n === 'lm75' ? 'on' : ''}"><code>hwmon${i}/name</code> ${n}</span>`).join('')}</div>
   <div class="defs" style="padding-top:4px"><button id="reb">รีบูต (เลข hwmon สลับ)</button></div>
   <p class="defnote">หาจากไฟล์ name ได้ lm75 ที่ <b>${hwOrder.map((n, i) => n === 'lm75' ? 'hwmon' + i : null).filter(Boolean).join(' และ ')}</b> ส่วนสคริปต์ที่เขียน hwmon3 ตายตัวจะได้ <b>${hwOrder[3]}</b> ${hwOrder[3] === 'lm75' ? '' : api.res('อ่านผิดตัว', 'bad')}</p>`);
  api.A.oninput = e => {
    const t = e.target, p = t.selectionStart;
    if (t.dataset.i != null) hwRaw[+t.dataset.i] = Math.max(0, parseInt(t.value) || 0);
    else if (t.id === 't2') t2 = parseInt(t.value) || 0; else if (t.id === 't2m') t2max = parseInt(t.value) || 0; else return;
    const sel = t.dataset.i != null ? `[data-i="${t.dataset.i}"]` : '#' + t.id;
    cardHw(api); const el = api.A.querySelector(sel); el.focus(); try { el.setSelectionRange(p, p); } catch (x) {}
  };
  api.A.onclick = e => {
    if (e.target.closest('#mp')) milliPower = !milliPower;
    else if (e.target.closest('#reb')) { const a = hwOrder.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } hwOrder = a; }
    else return;
    cardHw(api);
  };
}
const logT = (api, t, h) => api.cardB(t || 'สิ่งที่เห็นบนบัส', h || 'ค่าตัวอย่าง', api.logTable(['คำสั่ง', 'ได้', 'แปลว่า'], 'ยังไม่ได้รัน'));
const CARDS = [api => { cardMux(api); logT(api); }, api => { cardList(api); logT(api); }, api => { cardScan(api); logT(api); }, api => { cardHw(api); logT(api); }];

/* ---------- cues ---------- */
const CUE = [
  [a => { fire((async () => { for (const h of ['LM', 'EE', 'CPLD', 'PSU1', 'PSU2', 'PORT']) { on(a, [h]); await a.sleep(500); } on(a, ['LM', 'EE', 'CPLD', 'PSU1', 'PSU2', 'PORT']); })()); FLOWS = [['c1', 2, 1], ['c2', 2, 1], ['c3', 2, 1], ['psu1', 2, 1]]; lit(a, ['main', 'c0', 'c1', 'c2', 'c3', 'psu1']); chipP(a, SPOT.CPU, -40, -60, 'ชิปเล็ก ๆ หลายตัวคุยกับ CPU ผ่าน I2C'); },
   a => { on(a, ['CPU', 'MUX']); lit(a, ['main']); FLOWS = [['main', 5, 1.2]]; a.q('#sda').classList.add('on'); a.q('#scl').classList.add('on'); chipP(a, SPOT.CPU, -40, -60, 'น้ำเงิน SDA ข้อมูล  ส้ม SCL นาฬิกา'); },
   a => { a.q('#sda').classList.remove('on'); a.q('#scl').classList.remove('on'); ch = 1; cardMux(a); muxShow(a, 1); on(a, ['LM']); lit(a, ['main', 'c1']); FLOWS = [['c1', 4, 1.1]]; chipP(a, SPOT.LM, -30, -50, 'lm75 อยู่ที่ 0x48 = 1001000'); },
   a => { on(a, ['CPU']); chipP(a, SPOT.CPU, -40, -60, 'SMBus คือ I2C ที่มีกติกาเพิ่ม'); },
   a => { on(a, ['PORT']); a.q('#ports').classList.add('clash'); FLOWS = [['c4', 2, 1.1], ['c5', 2, 1.1], ['c6', 2, 1.1], ['c7', 2, 1.1]]; lit(a, ['main', 'c4', 'c5', 'c6', 'c7']); chipP(a, SPOT.PORT, -60, -60, 'ทุกพอร์ตใช้ 0x50 เหมือนกัน ถ้าอยู่สายเดียวจะชนกัน', 'bad'); },
   a => { a.q('#ports').classList.remove('clash'); on(a, ['MUX']); fire((async () => { for (const c of [4, 5, 6, 7, 4, 5, 6, 7]) { ch = c; muxShow(a, c); FLOWS = [['c' + c, 3, 1.3]]; lit(a, ['main', 'c' + c]); chipP(a, SPOT.MUX, -30, -60, `mux เปิดช่อง ${c} = บัส i2c-${c + 1}`); await a.sleep(700); } })()); },
   a => { on(a, ['MUX2', 'PSU1', 'PSU2']); muxShow(a, 0); FLOWS = [['psu1', 3, 1], ['psu2', 3, 1]]; lit(a, ['main', 'c0', 'psu1', 'psu2']); chipP(a, SPOT.MUX2, -40, -60, 'mux ชั้น 2: PSU1 บน i2c-9 และ PSU2 บน i2c-10'); },
   a => { on(a, []); a.chip(20, 34, 'เลขบัสและ address ของจริงดูจาก I2C map ในสเปกของรุ่น', 'may'); }],
  [a => { fire(term(a, LIST(st))); a.pan(860); FLOWS = [['main', 4, 1]]; lit(a, ['main']); a.chip(20, 34, 'i2cdetect -l: 1 บรรทัด = 1 บัส'); },
   a => { on(a, ['CPU']); tMark(a, 1, 'em'); chipP(a, SPOT.CPU, -40, -60, 'i2c-0 = ตัวควบคุมจริงใน CPU'); },
   a => { on(a, ['MUX']); tMark(a, 2, 'em'); muxShow(a, 0); FLOWS = [['c0', 4, 1.1]]; lit(a, ['main', 'c0']); chipP(a, SPOT.MUX, -30, -60, 'i2c-1 = ช่อง 0 ของ mux ตัวแรก'); },
   a => { on(a, ['MUX2']); tMark(a, 10, 'em'); FLOWS = [['psu1', 3, 1], ['psu2', 3, 1]]; lit(a, ['main', 'c0', 'psu1', 'psu2']); chipP(a, SPOT.MUX2, -40, -60, 'i2c-9 = mux ชั้น 2 ห้อยจาก i2c-1'); },
   a => { on(a, []); a.chip(20, 34, 'เลขบัสแจกตอนบูต สคริปต์ต้องหาจากชื่อ adapter', 'may'); },
   a => { st.mux2 = true; sceneState(a); cardList(a); fire(term(a, [cmd('diff golden/sw800-i2c.txt now.txt'), ...d2t(normalDiff(busList({}), busList(st)))])); FLOWS = [['c0', 3, 1]]; lit(a, ['main', 'c0']); a.chip(20, 34, 'บัสที่หายขึ้นต้นด้วย <'); },
   a => { on(a, ['MUX2']); chipP(a, SPOT.MUX2, -40, -60, 'หาย 8 บัสพร้อมกัน = สงสัย mux ชั้น 2 ตัวเดียว', 'bad'); },
   a => { fire(term(a, [cmd('dmesg | grep -i -e i2c -e pca954'), ['(ดู error ตอน driver ของ mux โหลด)', 'may']])); a.chip(20, 34, 'ดู dmesg หา error ของ mux'); }],
  [a => { SCAN = true; scanBus = 9; drawGrid(a, 9); FLOWS = [['psu1', 4, 1.3]]; lit(a, ['main', 'c0', 'psu1']); on(a, ['PSU1']); fire(term(a, [cmd('sudo i2cdetect -y 9')])); a.chip(20, 34, 'สแกน 0x08 ถึง 0x77 บนบัส 9'); },
   a => { SCAN = false; cell = 0x58; drawGrid(a, 9); cardScan(a); a.pan(860); on(a, ['PSU1']); a.chip(20, 34, 'แถว 50 + คอลัมน์ 8 = 0x58 คือ PSU1'); a.log(['i2cdetect -y 9', '0x58 ตอบ', 'มีชิปที่ 0x58']); },
   a => { cell = 0x50; drawGrid(a, 9); cardScan(a); a.chip(20, 34, 'UU = driver จับอยู่   -- = ไม่มีชิปตอบ'); a.log(['i2cdetect -y 9', '0x50 = UU', 'driver จับอยู่']); },
   a => { SCAN = true; a.chip(20, 34, 'สแกนเฉพาะบัสที่ขั้นตอนบอก ห้ามสแกนบัสอื่นตอนกำลังเทส', 'may'); },
   a => { SCAN = false; cell = 0x58; drawGrid(a, 9); cardScan(a); FLOWS = [['psu1', 5, 1.4]]; fire(term(a, [cmd('sudo i2cget -y 9 0x58 0x8d w'), ['0xf845']])); a.log(['i2cget -y 9 0x58 0x8d w', '0xf845', 'ค่าดิบ ต้องถอดรหัสต่อ']); a.chip(20, 34, 'i2cget บัส 9 ชิป 0x58 register 0x8d'); },
   a => { cell = 0x50; drawGrid(a, 9); cardScan(a); fire(term(a, [cmd('sudo i2cget -y 9 0x50 0x00'), ['Error: Could not set address', 'bad'], ['  to 0x50: Device or resource busy', 'bad']])); a.log(['i2cget -y 9 0x50 0x00', 'resource busy', 'UU อ่านไม่ได้ อย่าใส่ -f']); a.chip(20, 34, 'UU อ่านไม่ได้ และไม่ควรใส่ -f', 'bad'); },
   a => { st.unseated = true; sceneState(a); scanBus = 10; cell = 0x58; drawGrid(a, 10); cardScan(a); on(a, ['PSU2']); FLOWS = [['psu2', 4, 1.2, 'bad']]; lit(a, ['main', 'c0', 'psu2']); fire(term(a, [cmd('sudo i2cdetect -y 10'), ['(0x50 และ 0x58 เป็น -- ทั้งหมด)', 'bad']])); chipP(a, SPOT.PSU2, -60, -70, 'PSU2 เสียบไม่สุด: ที่ควรตอบกลายเป็น --', 'bad'); },
   a => { on(a, []); a.chip(20, 34, 'อ่านได้ทุกอย่าง แต่ห้ามเขียนถ้าขั้นตอนไม่สั่ง', 'may'); }],
  [a => { on(a, ['LM', 'PSU1']); FLOWS = [['c1', 3, 1], ['psu1', 3, 1]]; lit(a, ['main', 'c0', 'c1', 'psu1']); a.chip(20, 34, 'ให้ driver อ่านก่อน i2cget ไว้ใช้ตอน debug'); },
   a => { fire(term(a, [cmd('cd /sys/class/hwmon'), cmd('ls hwmon1/'), ['name  temp1_input  temp1_max ...'], cmd('cat hwmon1/name'), ['lm75'], cmd('cat hwmon1/temp1_input'), ['34500']])); a.pan(860); a.chip(20, 34, 'ไฟล์ละหนึ่งค่า เป็นเลขจำนวนเต็ม'); },
   a => { fire((async () => { for (const i of [0, 1]) { a.A.querySelectorAll('.x310-hw tbody tr').forEach((r, j) => r.classList.toggle('now', j === i)); await a.sleep(1500); } })()); a.chip(20, 34, '34500 ÷ 1000 = 34.5 °C   12050 ÷ 1000 = 12.05 V'); },
   a => { fire((async () => { milliPower = true; cardHw(a); a.chip(20, 34, 'หารพัน: 546,000 W ผิดพันเท่า', 'bad'); await a.sleep(2200); milliPower = false; cardHw(a); a.chip(20, 34, 'power หารล้าน: 546 W'); })()); },
   a => { fire((async () => { for (let k = 0; k < 3; k++) { const x = hwOrder.slice(); x.push(x.shift()); hwOrder = x; cardHw(a); await a.sleep(800); } })()); a.chip(20, 34, 'เลข hwmon สลับได้ หา chip จากไฟล์ name'); },
   a => { on(a, ['LM']); FLOWS = [['c1', 4, 1.2]]; lit(a, ['main', 'c1']); fire(term(a, SENS(st)).then(() => tMark(a, 1, 'em'))); chipP(a, SPOT.LM, -40, -50, 'lm75-i2c-2-48 = driver lm75 บัส 2 address 0x48'); },
   a => { t2 = 83500; t2max = 80000; cardHw(a); a.log(['temp2_input / temp2_max', '83500 / 80000', '83.5 °C เกิน limit']); a.chip(20, 34, '83.5 °C เกิน 80 °C driver ไม่ได้ตัดสินให้', 'bad'); },
   a => { a.chip(20, 34, 'เห็น ALARM แต่ค่าปกติ: เกณฑ์ในชิปอาจตั้งผิด อ่านตัวเลขก่อน', 'may'); }]
];

/* ---------- lab ---------- */
const SCEN = {ok: 'ปกติ', unseated: 'PSU2 เสียบไม่สุด', mux2: 'mux ชั้น 2 เสีย'};
function labCard(api) {
  api.cardA('จำลองสาเหตุ', 'เลือกหนึ่งแบบ แล้วกดไล่หาสาเหตุ', `<div class="defs">${Object.entries(SCEN).map(([k, t]) => `<button data-s="${k}" aria-pressed="${k === scen}">${t}</button>`).join('')}</div>
   <p class="defnote">ลำดับที่สคริปต์ไล่: <b>บัสครบไหม</b> (<code>i2cdetect -l</code> เทียบ golden) แล้ว <b>ชิปตอบไหม</b> (<code>i2cdetect -y 10</code>) แล้วจึง <b>อ่านค่าผ่าน hwmon</b> (<code>sensors</code>) ทุกขั้นอ่านอย่างเดียว</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; scen = b.dataset.s; applyScen(api); labCard(api); };
  api.A.oninput = null; api.A.onchange = null;
}
function applyScen(api) { st = {mux2: scen === 'mux2', unseated: scen === 'unseated'}; sceneState(api); }
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>1</i>PSU2 หายไปจากผลของ sensors</h3><p>ไล่จาก <b>บัสครบไหม</b> ไป <b>ชิปตอบไหม</b> แล้วจึง <b>อ่านค่าผ่าน hwmon</b> แต่ละสาเหตุจะหยุดที่ขั้นต่างกัน</p></div><div class="blk"><p>เลือกสาเหตุในการ์ด แล้วกด <b>ไล่หาสาเหตุ</b></p></div>`;
  return `<div class="blk stepc"><h3><i>${r.ok ? '✓' : '!'}</i>${E(r.t)}</h3><p>${r.p}</p></div>
   <div class="blk"><div class="kv">${r.rows.map(([a, b]) => `<div>${E(a)}</div><div>${b}</div>`).join('')}</div></div>
   ${r.next ? `<div class="blk miss"><h4>ทำต่ออย่างไร</h4><ul>${r.next.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-10',
  title: 'I2C, mux, i2cdetect และเซนเซอร์ hwmon',
  sub: 'บนบอร์ดสวิตช์มีชิปเล็ก ๆ หลายสิบตัวที่คุยกับ CPU ผ่านบัส I2C บทนี้สอนวิธีหาและอ่านชิปเหล่านั้น **โดยไม่ไปเขียนทับอะไร**',
  cap: 'แผนที่ I2C ตัวอย่างของ SW-800 แสดง 4 จากหลายสิบพอร์ต เลขบัส address และค่าที่อ่านได้เป็นตัวอย่าง',
  alt: 'บอร์ดสวิตช์ที่มี CPU บัส I2C mux สองชั้น เซนเซอร์ EEPROM CPLD PSU สองตัว และช่องพอร์ต พร้อมจอ terminal และตาราง i2cdetect',
  view: [1040, 600],
  css: `
#scene .x310-tw{fill:#20262b;stroke:#3a4249;stroke-width:1}
#scene .x310-tb{fill:#2c343a}
#scene .x310-tt{font:600 12px var(--mono);fill:#aab4bc}
#scene .x310-tl{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}
#scene .x310-tl.cmd{fill:#f4c64e}#scene .x310-tl.bad,#scene .x310-tl.m{fill:#ff8f85}#scene .x310-tl.may{fill:#ffd166}#scene .x310-tl.p,#scene .x310-tl.ok{fill:#9fe3b5}#scene .x310-tl.b{fill:#8fc3ff}
#scene .x310-tl.em{text-decoration:underline;font-weight:700;fill:#fff3b0}
#scene #tcur{fill:#e8ecef}
#scene .silk{font:600 11.5px var(--mono);fill:#f2f2f2}
#scene .x310-cpu{font:700 13px var(--mono);fill:#3a3f45}
#scene .x310-h{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x310-h.on{opacity:1}
#scene .x310-h.bad{stroke:var(--r);stroke-dasharray:6 4;opacity:1}
#scene .x310-tr{fill:none;stroke-width:1.6;stroke-linejoin:round;opacity:.55}
#scene .x310-tr.s{stroke:#5aa7ff}#scene .x310-tr.c{stroke:#f0a43a}
#scene .x310-tr.lit{opacity:1;stroke-width:2.6}
#scene #sda.on,#scene #scl.on{stroke-width:4;opacity:1}
#scene .x310-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x310-dot.bad{fill:var(--r);stroke:#7a1d1d}
#scene .x310-dot.off{opacity:0}
#scene .x310-psu.dim{opacity:.45}
#scene #ports.clash .x310-cage{stroke:var(--r);stroke-width:2.5}
#scene .x310-cage{fill:none;stroke:transparent}
#scene .x310-led{fill:#3ad16a}
#scene .x310-mt{font:700 14px var(--mono);fill:#f4c64e;paint-order:stroke;stroke:#14171a;stroke-width:3px}
#scene .x310-gp{fill:#20262b;stroke:#3a4249}
#scene .x310-gh{font:600 12px var(--mono);fill:#f4c64e}
#scene .x310-gl{font:500 11.5px var(--mono);fill:#8a949c}
#scene .x310-gc{font:500 11px var(--mono);fill:#6f7a83}
#scene .x310-gc.hit{fill:#9fe3b5;font-weight:700}
#scene .x310-gc.uu{fill:#ffd166;font-weight:700}
#scene .x310-gc.sel{text-decoration:underline}
#scene #gcur{fill:none;stroke:#f4c64e;stroke-width:1.6}
.x310-pre{margin:8px 16px;padding:8px 10px;background:#20262b;color:#e8ecef;font:500 12.5px/1.45 var(--mono);white-space:pre-wrap;overflow-x:auto}
.x310-pre .m{color:#ff8f85}.x310-pre .p{color:#9fe3b5}.x310-pre .h{color:#f4c64e}
.x310-in{display:flex;flex-direction:column;gap:4px;padding:6px 16px;font-size:13px;color:var(--ink2)}
.x310-in select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 14px var(--mono);color:var(--ink)}
.x310-grid{display:grid;grid-template-columns:34px repeat(16,minmax(0,1fr));gap:1px;margin:6px 16px;padding:6px;background:#20262b;font:500 11.5px var(--mono)}
.x310-grid b{color:#f4c64e;font-weight:600;text-align:center}
.x310-grid i{font-style:normal;color:#8a949c;text-align:center;cursor:pointer;padding:2px 0;min-height:16px}
.x310-grid i.hit{color:#9fe3b5;font-weight:700}.x310-grid i.uu{color:#ffd166;font-weight:700}
.x310-grid i.sel{outline:2px solid #f4c64e}
.x310-hw input{width:100%;min-width:80px;box-sizing:border-box;height:34px;border:1px solid var(--line);background:var(--soft);font:500 13px var(--mono);color:var(--ink);padding:0 6px}
.x310-hw tr.now td{background:var(--ysoft)}
.x310-hw td{vertical-align:middle}
.x310-sm{width:84px;height:30px;border:1px solid var(--line);background:var(--soft);font:500 13px var(--mono);color:var(--ink);padding:0 6px}
.x310-hwn{display:flex;flex-wrap:wrap;gap:6px;padding:4px 16px}
.x310-hwn span{border:1px solid var(--line);padding:3px 8px;font-size:13px}.x310-hwn span.on{border-color:var(--g);background:var(--gsoft)}
`,
  steps: [
    {t: 'บัส I2C และ mux บนสวิตช์',
      p: 'I2C คือสายสัญญาณ 2 เส้น (**SDA** ข้อมูล และ **SCL** นาฬิกา) ที่ CPU ใช้คุยกับชิปเล็ก ๆ บนบอร์ด เช่นเซนเซอร์ EEPROM PSU และ CPLD ชิปแต่ละตัวมี address 7 บิตที่เขียนเป็นฐานสิบหก โมดูลพอร์ตทุกตัวใช้ **0x50 เหมือนกัน** จึงต้องมี **mux** เปิดให้คุยทีละช่อง และทุกช่องของ mux คือบัสใหม่หนึ่งบัส',
      say: ['บนบอร์ดสวิตช์มีชิปเล็ก ๆ หลายสิบตัว เช่นเซนเซอร์วัดอุณหภูมิ EEPROM PSU และ CPLD ทางที่ทำให้ CPU คุยกับชิปเหล่านี้ได้คือบัส I2C',
        'บัส I2C มีสายแค่สองเส้น ดูเส้นสีน้ำเงินที่ออกจาก CPU คือ SDA ซึ่งส่งข้อมูล และเส้นสีส้มคือ SCL ซึ่งเป็นสัญญาณนาฬิกา',
        'ชิปแต่ละตัวบนบัสมีเลขประจำตัวขนาด 7 บิตเรียกว่า address และเรามักเขียนเป็นเลขฐานสิบหก เช่นเซนเซอร์อุณหภูมิตัวนี้อยู่ที่ 0x48',
        'ถ้าเห็นคำว่า SMBus ในชื่อ adapter ก็ให้เข้าใจว่าเป็น I2C ที่มีกติกาเพิ่มขึ้นมา',
        'ปัญหาคือโมดูลในช่องพอร์ตทุกตัวใช้ address 0x50 เหมือนกันหมด ถ้าต่อทุกตัวไว้บนสายเดียวกัน CPU จะเรียกทีละตัวไม่ได้',
        'บอร์ดจึงต้องมีชิป mux เช่น PCA9548 ซึ่งมี 8 ช่อง ดูที่ mux กลางบอร์ด มันเปิดทีละช่องให้ CPU คุยกับพอร์ตทีละตัว',
        'ทุกช่องของ mux จะกลายเป็นบัสใหม่หนึ่งบัส ในตัวอย่างนี้ PSU สองตัวอยู่หลัง mux ชั้นที่สอง โดย PSU1 อยู่บนบัส i2c-9 และ PSU2 อยู่บนบัส i2c-10',
        'เลขบัสและ address ในบทนี้เป็นตัวอย่างของ SW-800 ของจริงต้องดูจาก I2C map ในสเปกของรุ่น หรือถามพี่'],
      photos: [{f: 'switch_inside.jpg', t: 'บอร์ดสวิตช์จริงมีชิปเล็ก ๆ จำนวนมากกระจายอยู่รอบชิปหลักที่มีแผ่นระบายความร้อนสีดำ ชิปเล็กเหล่านี้หลายตัวคุยกับ CPU ผ่าน I2C'}, {f: 'qsfp28_sr4.jpg', t: 'โมดูลที่เสียบในช่องพอร์ตแบบนี้ ทุกตัวใช้ address 0x50 เหมือนกัน บอร์ดจึงต้องมี mux แยกให้คุยทีละช่อง'}],
      kv: [['SDA', 'สายข้อมูล'], ['SCL', 'สายนาฬิกา'], ['address', '7 บิต เขียนเป็นฐานสิบหก เช่น `0x48`'], ['mux', 'เช่น PCA9548 มี 8 ช่อง ทุกช่องเป็นบัสใหม่']],
      mis: ['เดาเลขบัสหรือ address เอง ทั้งที่ของจริงต้องดู **I2C map ในสเปกของรุ่น** หรือถามพี่'],
      q: {q: 'ทำไมบอร์ดสวิตช์ต้องมี mux บนบัส I2C', o: ['เพื่อให้สายสั้นลง', 'เพราะโมดูลพอร์ตทุกตัวใช้ address 0x50 เหมือนกัน จึงต้องเปิดคุยทีละช่อง', 'เพื่อเพิ่มความเร็วของบัส'], a: 1, w: 'ถ้าหลายตัวใช้ address เดียวกันบนสายเดียวกัน CPU จะแยกไม่ได้ว่าตัวไหนตอบ mux จึงเปิดให้คุยทีละช่อง'}},
    {t: 'i2cdetect -l รายชื่อบัส',
      p: '`i2cdetect -l` แสดงบัสทั้งหมด **หนึ่งบรรทัดต่อหนึ่งบัส** คอลัมน์ที่สามบอกว่าบัสนั้นมาจากช่องไหนของ mux ตัวไหน เลขบัสถูกแจกตอนบูต และ image คนละรุ่นอาจได้เลขต่างกัน สคริปต์จึงต้องหาบัสจาก **ชื่อ adapter** ไม่ใช่จากเลข',
      say: ['ก่อนจะหาชิป เราต้องรู้ก่อนว่าบัสมีครบไหม คำสั่ง `i2cdetect -l` แสดงรายชื่อบัสทั้งหมด หนึ่งบรรทัดต่อหนึ่งบัส',
        'บรรทัด i2c-0 คือตัวควบคุม I2C จริงที่อยู่ใน CPU',
        'บรรทัด i2c-1 เขียนว่า i2c-0-mux chan_id 0 แปลว่าเป็นช่องศูนย์ของ mux ตัวแรก ดูจุดที่วิ่งจาก CPU ผ่าน mux ออกไปทางช่องนี้',
        'ส่วน i2c-9 เขียนว่า i2c-1-mux แปลว่าเป็นช่องของ mux ชั้นที่สองที่ห้อยอยู่ใต้บัส i2c-1',
        'เลขบัสถูกแจกตอนบูต และ image คนละรุ่นอาจได้เลขต่างกัน สคริปต์จึงต้องหาบัสจากชื่อ adapter แทนการเขียนเลขตายตัว',
        'วิธีที่ดีคือเก็บผล i2cdetect -l ของเครื่องดีไว้เป็น golden แล้ว diff บรรทัดของบัสที่หายจะขึ้นต้นด้วยเครื่องหมายน้อยกว่า',
        'ในตัวอย่างนี้บัส i2c-9 ถึง i2c-16 หายพร้อมกันแปดบัส ซึ่งเท่ากับทุกช่องของ mux ชั้นที่สอง เราจึงสงสัย mux ตัวนั้นตัวเดียว และ PSU ทั้งสองตัวก็หายตามไปด้วย',
        'ขั้นต่อไปคือดู `dmesg` หา error ตอนที่ driver ของ mux โหลด'],
      kv: [['1 บรรทัด', 'คือ 1 บัส'], ['คอลัมน์ 3', 'บอกว่ามาจากช่องไหนของ mux ตัวไหน'], ['หาบัส', 'จาก **ชื่อ adapter** ไม่ใช่เลข'], ['ดู error ของ mux', '`dmesg | grep -i -e i2c -e pca954`']],
      mis: ['เขียนเลข `i2c-9` ตายตัวในสคริปต์ ที่ถูกคือ **หาจากชื่อ adapter**'],
      q: {q: 'diff กับ golden พบว่า i2c-9 ถึง i2c-16 หายพร้อมกัน ควรสงสัยอะไรก่อน', o: ['PSU ทั้งสองตัวเสียพร้อมกัน', 'mux ชั้นที่สองตัวเดียว', 'สาย I2C ทั้งบอร์ดขาด'], a: 1, w: 'แปดบัสคือทุกช่องของ mux ชั้นที่สอง การหายพร้อมกันจึงชี้ไปที่ mux ตัวนั้นตัวเดียว'}},
    {t: 'i2cdetect -y สแกนหาชิป แล้ว i2cget',
      p: '`i2cdetect -y <บัส>` สแกน address 0x08 ถึง 0x77 แล้วแสดงเป็นตาราง เลขในช่องคือชิปที่ตอบ `--` คือไม่มีชิปตอบ และ `UU` คือ driver จับ address นั้นอยู่ man page เตือนว่าการสแกนอาจทำให้บัสสับสน จึงต้อง **สแกนเฉพาะบัสที่ขั้นตอนบอก**',
      say: ['เมื่อรู้ว่าบัสครบแล้ว ขั้นต่อไปคือดูว่าชิปบนบัสนั้นตอบหรือไม่ คำสั่ง `i2cdetect -y` ตามด้วยเลขบัสจะสแกน address ตั้งแต่ 0x08 ถึง 0x77',
        'ดูตารางด้านขวาล่าง แถวบอกหลักหน้าและคอลัมน์บอกหลักหลัง ช่องที่ขึ้น 58 อยู่ในแถว 50 คอลัมน์ 8 จึงเป็น address 0x58 ซึ่งคือ PSU1',
        'ช่องที่ขึ้น UU แปลว่ามี driver จับ address นั้นอยู่ คำสั่งจึงไม่ได้สแกนตรงนั้น ส่วนช่องที่ขึ้นขีดสองตัวแปลว่าไม่มีชิปตอบ',
        'ตัวเลือก `-y` ทำให้ไม่ถามยืนยัน และ man page เตือนว่าการสแกนอาจทำให้บัสสับสนได้ จึงต้องสแกนเฉพาะบัสที่ขั้นตอนบอก และห้ามสแกนบัสอื่นตอนที่เครื่องกำลังทดสอบ',
        'ถ้าจะอ่าน register ของชิปตรง ๆ ให้ใช้ `i2cget` ตามด้วยบัส address และเลข register เช่นอ่าน register 0x8d ของ PSU1 แบบ word จะได้ค่าดิบ 0xf845',
        'ถ้าอ่าน address ที่เป็น UU จะขึ้นว่า Device or resource busy และไม่ควรใส่ `-f` เพื่อบังคับ เพราะจะทำให้ driver สับสน',
        'ถ้า PSU เสียบไม่สุด address ที่ควรตอบจะกลายเป็นขีดสองตัว ให้ดูว่าเสียบสุดหรือไม่ สแกนบัสของ PSU อีกตัวมาเทียบ แล้วสลับช่องดูว่าอาการย้ายตามตัว PSU หรือค้างอยู่ที่ช่อง',
        'จำไว้ว่าเครื่องมือเหล่านี้อ่านได้ทุกอย่าง แต่ห้ามเขียนอะไรลงชิปถ้าขั้นตอนไม่ได้สั่ง'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'PSU แบบเสียบถอดได้ ขั้วทองที่ปลายด้านบนเป็นส่วนที่เสียบเข้าเครื่อง ถ้าเสียบไม่สุด ชิปใน PSU จะไม่ตอบบนบัส'}],
      kv: [['ช่วงสแกน', '0x08 ถึง 0x77'], ['UU', 'driver จับ address นั้นอยู่'], ['--', 'ไม่มีชิปตอบ'], ['i2cget', '`i2cget -y <บัส> <ชิป> <register> [mode]` mode `w` คือ word 16 บิต']],
      mis: ['ใช้ `i2cset` หรือ `i2cget -f` ทั้งที่ขั้นตอนไม่ได้เขียนไว้ เขียนผิดที่เดียวอาจ **ลบ serial และ MAC ใน EEPROM** สั่ง PSU ปิดไฟออก หรือ reset ASIC กลางเทส', 'ใช้ `i2cdump` กับ address สุ่ม ๆ หรือใช้ `-a` `-q` `-r` ของ i2cdetect ซึ่ง man page ไม่แนะนำ', 'สแกนบัสอื่นตอนที่เครื่องกำลังทดสอบ'],
      q: {q: 'ผล i2cdetect -y 9 ช่องแถว 50 คอลัมน์ 8 ขึ้นว่า 58 แปลว่าอะไร', o: ['มีชิปตอบที่ address 0x58', 'มี driver จับ 0x58 อยู่', 'ไม่มีชิปที่ 0x58'], a: 0, w: 'เลขในช่องคือชิปที่ตอบ และ address คือเลขแถว 50 รวมกับคอลัมน์ 8 ได้ 0x58'}},
    {t: 'hwmon และ sensors: ต้องรู้หน่วย',
      p: 'driver แปลงค่าให้แล้วเก็บเป็นไฟล์ใน `/sys/class/hwmon/hwmonN/` ไฟล์ละหนึ่งค่า เป็นเลขจำนวนเต็มหน่วย **milli** ยกเว้น **power ที่เป็น micro** และพัดลมเป็น RPM เลข hwmonN สลับได้หลังบูต จึงต้องหา chip จากไฟล์ `name` ทุกครั้ง และ driver **ไม่ได้ตัดสิน PASS หรือ FAIL** ให้',
      say: ['ปกติเราไม่อ่านชิปตรง ๆ ด้วย i2cget โรงงานทั่วไปมักให้อ่านผ่าน driver ก่อน แล้วเก็บ i2cget ไว้ใช้ตอน debug ที่ driver ไม่มีหรือไม่ขึ้น',
        'driver เขียนค่าที่อ่านได้ไว้เป็นไฟล์ในโฟลเดอร์ hwmon ไฟล์ละหนึ่งค่า และเป็นเลขจำนวนเต็ม',
        'หน่วยส่วนใหญ่เป็น milli เช่น temp1_input ได้ 34500 หารพันเป็น 34.5 องศา และ in2_input ได้ 12050 หารพันเป็น 12.05 โวลต์',
        'แต่ไฟล์ power เป็น micro ต้องหารล้าน ถ้า power2_input ได้ 546000000 ค่าจริงคือ 546 วัตต์ ถ้าหารแค่พันจะได้ค่าเกินจริงพันเท่า',
        'เลข hwmon สลับกันได้หลังบูต สคริปต์จึงต้องเปิดไฟล์ name ของแต่ละโฟลเดอร์ เพื่อหาว่าโฟลเดอร์ไหนคือ lm75',
        'คำสั่ง `sensors` อ่านทุก chip ในครั้งเดียว ชื่อ lm75-i2c-2-48 บอกว่าเป็น driver lm75 บนบัส i2c-2 ที่ address 0x48',
        'driver ไม่ได้ตัดสินว่าผ่านหรือไม่ผ่าน เราต้องเทียบเองกับ limit ของขั้นตอน เช่น temp2_input 83500 กับ temp2_max 80000 แปลว่า 83.5 องศาซึ่งเกินแล้ว',
        'และถ้าเห็นคำว่า ALARM แต่ตัวเลขดูปกติ สาเหตุอาจเป็นเกณฑ์ในชิปตั้งผิด ให้อ่านตัวเลขก่อนสรุป'],
      kv: [['milli', 'temp, in, curr หาร 1,000'], ['micro', 'power หาร 1,000,000'], ['fanN_input', 'เป็น RPM ไม่ต้องแปลง'], ['sensors', '`-u` ค่าดิบตามชื่อไฟล์ `-j` ผลเป็น JSON ให้ Python อ่าน']],
      mis: ['อ่าน power เป็น milli ได้ค่าเกินจริงพันเท่า power ต้อง **หารล้าน**', 'เขียนเลข `hwmon3` ตายตัวในสคริปต์ ที่ถูกคือ **หาจากไฟล์ name**'],
      q: {q: 'power2_input อ่านได้ 546000000 ค่าจริงคือเท่าไร', o: ['546,000 W', '546 W', '0.546 W'], a: 1, w: 'power ในไฟล์ hwmon เป็นไมโครวัตต์ จึงต้องหารล้าน ได้ 546 วัตต์'}}
  ],
  draw(api) {
    I = api.iso(K, 272, 112);
    const {text, P, pts, cbox, fy, fx} = I;
    const f = v => v.toFixed(1);
    let s = I.grid(-2, 17, -3, 11);
    s += cbox(0, 0, 0, 16, 9, Z, '#1f6b3a');
    const hl = (id, x0, y0, x1, y1, z = Z) => `<polygon class="x310-h" id="h${id}" points="${pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    // traces (drawn first, on the board)
    const tr = (id, a, cls, off) => `<polyline class="x310-tr ${cls}" data-r="${id}" ${id === 'main' ? `id="${cls === 's' ? 'sda' : 'scl'}"` : ''} points="${pts(a.map(([x, y]) => [x + off, y + off, Z + .02]))}"/>`;
    for (const [id, a] of Object.entries(ROUTES)) s += tr(id, a, 's', 0) + tr(id, a, 'c', .16);
    // CPU
    s += I.ic(.8, 3.0, 2.6, 2.6, '', {z: Z, quad: true, pins: 8, H: .35}) + cbox(1.15, 3.35, Z + .35, 1.9, 1.9, .1, '#b8bec5') + text(2.1, 4.3, Z + .45, 'CPU', 'x310-cpu', 5);
    s += text(2.1, 6.2, Z, 'i2c-0', 'silk', 4);
    // mux 1
    s += I.ic(5.4, 3.6, 1.2, 1.4, '9548', {z: Z, pins: 5, H: .3, fs: 8}) + text(4.3, 5.7, Z, 'mux 0x70', 'silk', 4);
    { const [x, y] = P(6.0, 4.3, Z + .3); s += `<text class="x310-mt" id="muxch" x="${f(x + 34)}" y="${f(y - 4)}"></text>`; }
    // mux 2
    s += I.ic(8.4, 1.0, 1.0, 1.2, '9548', {z: Z, pins: 4, H: .3, fs: 7}) + text(7.6, 0.45, Z, 'mux 0x71', 'silk', 4);
    // lm75 x2, EEPROM, CPLD
    s += I.ic(7.6, 3.3, .7, .6, '', {z: Z, pins: 4, H: .25}) + I.ic(8.6, 3.3, .7, .6, '', {z: Z, pins: 4, H: .25}) + text(9.6, 3.2, Z, 'lm75', 'silk', 4);
    s += I.ic(7.6, 4.8, .8, .6, '', {z: Z, pins: 4, H: .25}) + text(8.0, 5.95, Z, 'EEPROM 0x56', 'silk', 4);
    s += I.ic(9.6, 4.4, 1.4, 1.4, '', {z: Z, quad: true, pins: 5, H: .3}) + text(11.6, 5.1, Z, 'CPLD 0x60', 'silk', 4);
    s += I.smdR(4.2, 2.6, Z, '472', {along: 'y', L: .8, W: .4, H: .2, fs: 6}) + I.smdR(4.7, 2.6, Z, '472', {along: 'y', L: .8, W: .4, H: .2, fs: 6});
    for (let k = 0; k < 3; k++) s += I.mlcc(5.6 + k * .5, 5.4, Z, {L: .45, W: .25, H: .2});
    // PSUs (silver, with grille and handle) on the rear right
    for (const [i, x] of [[1, 10.2], [2, 13.0]]) {
      let g = cbox(x, .2, Z, 2.4, 2.2, 1.3, '#c3c8ce');
      for (let k = 0; k < 5; k++) g += `<polyline points="${pts([[x + .3 + k * .4, 2.4, Z + .25], [x + .3 + k * .4, 2.4, Z + 1.05]])}" style="stroke:#555b62;stroke-width:2"/>`;
      g += `<polyline points="${pts([[x + 2.4, .6, Z + .3], [x + 2.9, .6, Z + .3], [x + 2.9, 1.9, Z + .3], [x + 2.4, 1.9, Z + .3]])}" style="fill:none;stroke:#8f959c;stroke-width:3;stroke-linejoin:round"/>`;
      { const [lx, ly] = P(x + .3, 2.4, Z + 1.15); g += `<circle class="x310-led" cx="${f(lx)}" cy="${f(ly)}" r="3.5"/>`; }
      g += text(x + 1.2, 1.3, Z + 1.3, `PSU${i}`, 'x310-cpu', 5) + text(x + 1.2, 1.3, Z + 1.3, `i2c-${8 + i}`, 'silk', -12);
      s += `<g class="x310-psu" ${i === 2 ? 'id="psu2g"' : ''}>${g}</g>`;
    }
    // port cages along the front edge, modules inserted
    s += `<g id="ports">`;
    for (let i = 0; i < 4; i++) {
      const x = 7.0 + i * 2.2;
      s += cbox(x, 7.7, Z, 1.8, 1.3, .9, '#b9bfc6') + fy(9.0, x + .15, x + 1.65, Z + .15, Z + .75, '') ;
      s += cbox(x + .2, 8.9, Z + .2, 1.4, .55, .5, '#9aa1a8') + cbox(x + .55, 9.45, Z + .3, .7, .35, .12, '#e2d3a8');
      s += `<polygon class="x310-cage" points="${pts([[x, 7.7, Z + .9], [x + 1.8, 7.7, Z + .9], [x + 1.8, 9, Z + .9], [x, 9, Z + .9]])}"/>`;
      { const [lx, ly] = P(x + 1.7, 9.0, Z + 1.0); s += `<circle class="x310-led" cx="${f(lx)}" cy="${f(ly)}" r="3"/>`; }
      s += text(x + .9, 8.35, Z + .9, `i2c-${5 + i} 0x50`, 'silk', 4);
    }
    s += `</g>`;
    s += hl('CPU', .6, 2.8, 3.6, 5.8) + hl('MUX', 5.2, 3.4, 6.8, 5.2) + hl('MUX2', 8.2, .8, 9.6, 2.4) + hl('LM', 7.4, 3.1, 9.5, 4.1) + hl('EE', 7.4, 4.6, 8.6, 5.6) + hl('CPLD', 9.4, 4.2, 11.2, 6.0)
      + hl('PSU1', 10.0, 0, 12.8, 2.6, Z + 1.3) + hl('PSU2', 12.8, 0, 15.6, 2.6, Z + 1.3) + hl('PORT', 6.8, 7.5, 15.8, 9.6, Z + .9);
    // terminal
    s += `<g><rect class="x310-tw" x="${TX}" y="${TY}" width="${TW}" height="${T0 + NL * LH - 6 - TY}" rx="8"/><rect class="x310-tb" x="${TX + 1}" y="${TY + 1}" width="${TW - 2}" height="24" rx="7"/>
      <circle cx="${TX + 16}" cy="${TY + 13}" r="4.5" fill="#ff6159"/><circle cx="${TX + 30}" cy="${TY + 13}" r="4.5" fill="#ffbd2e"/><circle cx="${TX + 44}" cy="${TY + 13}" r="4.5" fill="#28c941"/>
      <text class="x310-tt" x="${TX + 60}" y="${TY + 17}">admin@sw800-diag: ~ (ตัวอย่าง)</text>`;
    for (let i = 0; i < NL; i++) s += `<text class="x310-tl" id="tl${i}" x="${TX + 12}" y="${T0 + i * LH}"></text>`;
    s += `<rect id="tcur" width="7" height="13" x="${TX + 12}" y="${T0 - 11}"/></g>`;
    // i2cdetect grid
    s += `<g><rect class="x310-gp" x="${TX}" y="346" width="${TW}" height="200" rx="8"/><text class="x310-gh" id="gtitle" x="${TX + 12}" y="368"></text>`;
    for (let c = 0; c < 16; c++) s += `<text class="x310-gl" x="${GX + c * CW}" y="386" text-anchor="middle">${c.toString(16)}</text>`;
    for (let r = 0; r < 8; r++) s += `<text class="x310-gl" x="${TX + 12}" y="${GY + r * RH}">${r}0:</text>`;
    for (let a = 0; a < 128; a++) { const [x, y] = cellXY(a); s += `<text class="x310-gc" id="g${a}" x="${x}" y="${y}" text-anchor="middle"></text>`; }
    s += `<rect id="gcur" width="20" height="17" rx="3"/></g>`;
    for (let k = 0; k < 16; k++) s += `<circle class="x310-dot off" r="4.5"/>`;
    return s;
  },
  init(api) {
    DOTS = api.qa('.x310-dot');
    const m = P3(ROUTES.main);
    R = {main: m};
    for (let c = 0; c < 8; c++) R['c' + c] = [...m, ...P3(ROUTES['c' + c])];
    R.psu1 = [...R.c0, ...P3(ROUTES.psu1)]; R.psu2 = [...R.c0, ...P3(ROUTES.psu2)];
  },
  before(api, k) {
    api.chip(null); on(api, []); tTok++; SCAN = false;
    st = {mux2: false, unseated: false}; sceneState(api); muxShow(api, null);
    api.q('#ports').classList.remove('clash'); api.q('#sda').classList.remove('on'); api.q('#scl').classList.remove('on');
    if (k === 0) ch = 1;
    if (k === 2) { scanBus = 9; cell = 0x58; }
    if (k === 3) { milliPower = false; hwRaw = HW.map(h => h.raw); t2 = 83500; t2max = 80000; hwOrder = ['coretemp', 'lm75', 'pmbus', 'lm75']; }
    FLOWS = k === 0 ? [['c1', 3, 1], ['c4', 2, 1]] : k === 1 ? [['main', 4, 1]] : k === 2 ? [['psu1', 4, 1.2]] : [['c1', 3, 1], ['psu1', 3, 1]];
    lit(api, k === 0 ? ['main', 'c1', 'c4'] : k === 1 ? ['main'] : k === 2 ? ['main', 'c0', 'psu1'] : ['main', 'c0', 'c1', 'psu1']);
    drawGrid(api, k === 2 ? scanBus : k === 3 ? 2 : 9); frame(api, 0);
    term(api, k === 0 ? [cmd('# แผนที่ I2C ตัวอย่างของ SW-800')] : k === 1 ? LIST(st) : k === 2 ? [cmd('sudo i2cdetect -y 9')] : SENS(st), false);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    if (k === 2) SCAN = true;
    await ambient(api);
    SCAN = false; api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      fire(runFor(api, 5500));
      if (i === 0) { on(api, ['PSU2']); FLOWS = [['psu2', 3, 1, 'bad']]; lit(api, ['main', 'c0', 'psu2']); api.chip(20, 34, 'PSU2 หายจาก sensors: เลือกสาเหตุในการ์ด'); }
      if (i === 1) { on(api, ['MUX', 'MUX2', 'PSU2']); FLOWS = [['main', 3, 1], ['psu2', 3, 1]]; api.chip(20, 34, 'บัสครบไหม แล้วชิปตอบไหม แล้วอ่านผ่าน hwmon'); }
      if (i === 2) { on(api, ['MUX2']); api.chip(20, 34, 'บัสหายทั้งกลุ่ม: สงสัย mux  บัสอยู่แต่ไม่ตอบ: ดูการเสียบ', 'may'); }
      if (i === 3) { on(api, []); api.chip(20, 34, 'ทุกขั้นอ่านอย่างเดียว ไม่เขียนอะไรลงชิป'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'PSU หายจาก sensors', run: 'ไล่หาสาเหตุ',
    photos: [{f: 'psu_module_pulled.jpg', t: 'ถ้าบัสอยู่แต่ PSU ไม่ตอบ ให้ดึงออกแล้วเสียบใหม่ให้สุดจนขั้วทองด้านบนเข้าถึงที่ แล้วสแกนอีกครั้ง'}],
    say: ['ในห้องทดลองนี้ PSU2 หายไปจากผลของ sensors ให้เลือกก่อนว่าจะจำลองสาเหตุแบบไหน',
      'จากนั้นกดไล่หาสาเหตุ แล้วดูว่าสคริปต์ไล่จากบัสครบไหม ไปที่ชิปตอบไหม แล้วจึงอ่านค่าผ่าน hwmon',
      'สังเกตว่าแต่ละสาเหตุหยุดที่ขั้นต่างกัน ถ้าบัสหายทั้งกลุ่มให้สงสัย mux แต่ถ้าบัสอยู่และชิปไม่ตอบ ให้ดูว่า PSU เสียบสุดหรือไม่',
      'ทุกขั้นเป็นการอ่านอย่างเดียว ไม่มีการเขียนอะไรลงชิป'],
    enter(api) {
      api.chip(null); on(api, []); tTok++; SCAN = false; labRes = null; applyScen(api); muxShow(api, null);
      FLOWS = []; lit(api, []); drawGrid(api, 10); frame(api, 0);
      term(api, [cmd('sensors | grep pmbus'), ['pmbus-i2c-9-58'], ['(ไม่มี pmbus-i2c-10-58)', 'bad']], false);
      labCard(api); logT(api, 'ผลแต่ละขั้น', 'อ่านอย่างเดียว'); api.side(labSide(api));
    },
    async go(api) {
      labRes = null; api.side(labSide(api)); applyScen(api); logT(api, 'ผลแต่ละขั้น', 'อ่านอย่างเดียว');
      let going = true;
      fire((async () => { while (going) await runFor(api, 1500); })());
      try {
        // 1 buses
        on(api, ['MUX', 'MUX2']); FLOWS = [['main', 4, 1.3], ['c0', 3, 1.3]]; lit(api, ['main', 'c0']);
        const d = normalDiff(busList({}), busList(st));
        await term(api, [cmd('sudo i2cdetect -l > now.txt'), cmd('diff golden/sw800-i2c.txt now.txt'), ...(d.length ? d2t(d).slice(0, 6).concat([['...']]) : [['(ไม่มีอะไรออก)', 'ok']])]);
        api.log(['i2cdetect -l + diff', d.length ? `หาย ${busList({}).length - busList(st).length} บัส` : 'ครบ', d.length ? api.res('บัส i2c-9 ถึง 16 หาย', 'bad') : api.res('บัสครบ', 'ok')], d.length ? 'bad' : '');
        if (d.length) {
          on(api, ['MUX2']);
          await term(api, [cmd('dmesg | grep -i -e i2c -e pca954'), ['(ดู error ตอน driver ของ mux โหลด)', 'may']]);
          labRes = {ok: false, t: 'บัสหายทั้งกลุ่ม: สงสัย mux ชั้น 2', p: 'สคริปต์หยุดตั้งแต่ขั้นแรก เพราะบัส i2c-9 ถึง i2c-16 หายพร้อมกันแปดบัส ซึ่งคือทุกช่องของ mux ชั้น 2 ทำให้ PSU ทั้งสองตัวหายตาม',
            rows: [['บัสครบไหม', api.res('ไม่ครบ', 'bad')], ['ชิปตอบไหม', 'ไม่ได้ไปถึงขั้นนี้'], ['hwmon', 'ไม่ได้ไปถึงขั้นนี้']],
            next: ['ดู <code>dmesg | grep -i -e i2c -e pca954</code> หา error ตอน driver ของ mux โหลด', 'จดผลลง log แล้วแจ้งพี่ อย่าเขียนอะไรลงบัสเอง']};
          return;
        }
        await api.sleep(500);
        // 2 chips on bus 10
        on(api, ['PSU2']); FLOWS = [['psu2', 4, 1.3, st.unseated ? 'bad' : '']]; lit(api, ['main', 'c0', 'psu2']);
        SCAN = true; drawGrid(api, 10);
        await term(api, [cmd('sudo i2cdetect -y 10'), [st.unseated ? '(0x50 และ 0x58 เป็น -- )' : '(0x50 = UU และ 0x58 ตอบ)', st.unseated ? 'bad' : 'ok']]);
        await api.sleep(1500); SCAN = false; cell = 0x58; drawGrid(api, 10);
        api.log(['i2cdetect -y 10', st.unseated ? '0x58 = --' : '0x58 ตอบ', st.unseated ? api.res('ชิปไม่ตอบ', 'bad') : api.res('ชิปตอบ', 'ok')], st.unseated ? 'bad' : '');
        if (st.unseated) {
          on(api, ['PSU1']); FLOWS = [['psu1', 4, 1.3]]; lit(api, ['main', 'c0', 'psu1']); drawGrid(api, 9);
          await term(api, [cmd('sudo i2cdetect -y 9'), ['(0x50 = UU และ 0x58 ตอบ)', 'ok']]);
          api.log(['i2cdetect -y 9 (เทียบ)', 'PSU1 ตอบ', 'บัสและ mux ทำงาน']);
          labRes = {ok: false, t: 'บัสอยู่ แต่ PSU2 ไม่ตอบ', p: 'บัส i2c-10 ยังอยู่ แต่ address ของ PSU2 เป็น <code>--</code> ขณะที่ PSU1 บนบัส 9 ตอบปกติ จึงสงสัยการเสียบหรือตัว PSU2',
            rows: [['บัสครบไหม', api.res('ครบ', 'ok')], ['ชิปตอบไหม', api.res('PSU2 ไม่ตอบ', 'bad')], ['hwmon', 'ไม่มี pmbus-i2c-10-58']],
            next: ['ดูว่า PSU2 เสียบสุดหรือไม่ แล้วสแกนบัส 10 อีกครั้ง', 'ถ้ายังไม่ตอบ ให้สลับ PSU1 กับ PSU2 ดูว่าอาการย้ายตามตัว PSU หรือค้างอยู่ที่ช่อง', 'อย่าใช้ i2cset หรือ i2cget -f ระหว่างไล่']};
          return;
        }
        await api.sleep(500);
        // 3 hwmon
        on(api, ['PSU1', 'PSU2']); FLOWS = [['psu1', 3, 1.2], ['psu2', 3, 1.2]];
        await term(api, SENS(st));
        api.log(['sensors', 'pmbus-i2c-10-58 อยู่', api.res('อ่านค่าได้', 'ok')]);
        labRes = {ok: true, t: 'ครบทุกขั้น', p: 'บัสครบ ชิปตอบ และ sensors แสดง PSU ทั้งสองตัว ขั้นต่อไปคือเทียบค่ากับ limit ของขั้นตอน เพราะ driver ไม่ได้ตัดสินให้',
          rows: [['บัสครบไหม', api.res('ครบ', 'ok')], ['ชิปตอบไหม', api.res('ตอบ', 'ok')], ['hwmon', api.res('อ่านได้', 'ok')]]};
      } finally {
        going = false; SCAN = false; FLOWS = []; api.side(labSide(api));
        if (labRes) api.chip(20, 34, labRes.t, labRes.ok ? '' : 'bad');
      }
    }
  }
});

}
