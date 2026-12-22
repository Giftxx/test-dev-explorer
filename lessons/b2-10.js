/* หนังสือ 2 · หน้า 10 ไฟล์เกณฑ์และสเปกการทดสอบ
   Facts: TestBench/handbook/summary2/p10_limits.py
   Real computation: limits-file validation from the page's code (low < high, unit in V/A/degC), judge in-range vs inverted with nan,
   real SHA-256 of the limits file text (changes when one character changes), guard band: limit = spec shrunk by the band,
   hard-coded limits across N files vs one file. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- SHA-256 (small, synchronous) ---------- */
function sha256(str) {
  const b = new TextEncoder().encode(str), K = [], H = [], isP = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  for (let n = 2, c = 0; c < 64; n++) if (isP(n)) { if (c < 8) H[c] = (Math.pow(n, 1 / 2) * 2 ** 32) | 0; K[c++] = (Math.pow(n, 1 / 3) * 2 ** 32) | 0; }
  const l = b.length, w = new Uint8Array(((l + 9 + 63) >> 6) << 6); w.set(b); w[l] = 0x80;
  const bits = l * 8; for (let i = 0; i < 4; i++) w[w.length - 1 - i] = (bits >>> (8 * i)) & 255;
  const r = (x, n) => (x >>> n) | (x << (32 - n)), W = new Int32Array(64);
  for (let o = 0; o < w.length; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = (w[o + 4 * i] << 24) | (w[o + 4 * i + 1] << 16) | (w[o + 4 * i + 2] << 8) | w[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

/* ---------- the limits file (page sample) ---------- */
const jsonOf = s => `{"product": "ตัวอย่าง-A", "rev": "${s.rev}",\n "steps": {\n  "VOUT_3V3": {"low":${s.v.lo}, "high":${s.v.hi}, "unit":"${s.v.u}"},\n  "IIN_12V":  {"low":${s.i.lo}, "high":${s.i.hi}, "unit":"${s.i.u}"}}}`;
const BASE = {rev: 'B', v: {lo: '3.17', hi: '3.43', u: 'V'}, i: {lo: '0.20', hi: '1.50', u: 'A'}};
const clone = o => JSON.parse(JSON.stringify(o));
const SHA_OK = sha256(jsonOf(BASE)).slice(0, 12);
function validate(steps) { // the page's checks, in order
  for (const [name, s] of steps) {
    if (!(+s.lo < +s.hi)) return [false, `ValueError: low >= high ที่ ${name}`];
    if (!['V', 'A', 'degC'].includes(s.u)) return [false, `ValueError: หน่วยแปลกที่ ${name}`];
  }
  return [true, 'ตรวจผ่าน'];
}

/* ---------- layout ---------- */
const LF = {x: 12, y: 12, w: 420, h: 190};
const SP = {x: 12, y: 214, w: 420, h: 222};
const DL = {x: 12, y: 448, w: 420, h: 150, n: 6, lh: 19};
const CD = {x: 444, y: 12, w: 584, h: 300};
const tx = (x, y, s, c = '', ex = '') => `<text class="${c}" x="${x}" y="${y}" ${ex}>${E(s)}</text>`;
const win = (R, title, body, cls = 'x10-wl') => `<rect class="${cls}" x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="6"/><rect class="x10-bar" x="${R.x}" y="${R.y}" width="${R.w}" height="24" rx="6"/><rect class="x10-bar" x="${R.x}" y="${R.y + 14}" width="${R.w}" height="10"/><text class="x10-wt" x="${R.x + 10}" y="${R.y + 17}">${E(title)}</text>${body}`;

/* limits file window: JSON or CSV view */
let file = clone(BASE), view = 'json';
function lfRender(api, hot = '') {
  const g = api.q('#x10lf'); if (!g) return;
  if (view === 'csv') {
    const head = ['step', 'low', 'high', 'unit', 'compare'], xs = [0, 110, 168, 226, 282, 396];
    const rows = [['VOUT_3V3', file.v.lo, file.v.hi, file.v.u, 'GELE'], ['IIN_12V', file.i.lo, file.i.hi, file.i.u, 'GELE'], ['TEMP_ASIC', '0', '85', 'degC', 'LE']];
    let b = tx(LF.x + 14, LF.y + 46, `# product: ตัวอย่าง-A   rev: ${file.rev}`, 'x10-cm');
    head.forEach((h, i) => { b += `<rect class="x10-th" x="${LF.x + 12 + xs[i]}" y="${LF.y + 56}" width="${xs[i + 1] - xs[i]}" height="24"/>` + tx(LF.x + 18 + xs[i], LF.y + 73, h, 'x10-thc'); });
    rows.forEach((r, ri) => r.forEach((v, i) => { const y = LF.y + 80 + ri * 26; b += `<rect class="x10-td ${hot === 'r' + ri ? 'hot' : ''} ${hot === 'unit' && i === 3 ? 'hot' : ''} ${hot === 'name' && i === 0 ? 'hot' : ''}" x="${LF.x + 12 + xs[i]}" y="${y}" width="${xs[i + 1] - xs[i]}" height="26"/>` + tx(LF.x + 18 + xs[i], y + 18, v, 'x10-tdc' + (i === 3 ? ' u' : '')); }));
    b += tx(LF.x + 14, LF.y + 178, 'หนึ่งแถวต่อหนึ่ง step ใส่หน่วยทุกแถว', 'x10-s');
    g.innerHTML = win(LF, `limits_ตัวอย่าง_rev${file.rev}.csv`, b);
    return;
  }
  const lines = jsonOf(file).split('\n');
  let b = '';
  lines.forEach((l, i) => { b += `<text class="x10-js ${hot === 'j' + i ? 'hot' : ''}" x="${LF.x + 12}" y="${LF.y + 46 + i * 19}">${E(l)}</text>`; });
  const sh = sha256(jsonOf(file)).slice(0, 12);
  b += `<rect class="x10-shab ${sh === SHA_OK ? 'ok' : 'bad'}" x="${LF.x + 10}" y="${LF.y + 148}" width="${LF.w - 20}" height="30" rx="4"/>` + tx(LF.x + 20, LF.y + 168, `sha256 ของไฟล์นี้: ${sh}...`, 'x10-sha');
  g.innerHTML = win(LF, `limits_PRODUCT_rev${file.rev}.json  (ตัวอย่าง)`, b);
}

/* code window */
const CODE = [
  ["import json, hashlib", ''], ["from pathlib import Path", ''],
  ["path = Path('limits_PRODUCT_revB.json')", '# ชื่อตัวอย่าง'],
  ['raw = path.read_bytes()', ''], ['lim = json.loads(raw)', ''],
  ['sha = hashlib.sha256(raw).hexdigest()[:12]', '# ลายนิ้วมือไฟล์'],
  ["for name, s in lim['steps'].items():", '# ตรวจไฟล์ก่อนใช้'],
  ["    if not s['low'] < s['high']:", ''],
  ["        raise ValueError(f'low >= high ที่ {name}')", ''],
  ["    if s['unit'] not in ('V', 'A', 'degC'):", ''],
  ["        raise ValueError(f'หน่วยแปลกที่ {name}')", ''],
  ['def judge(name, v):', ''],
  ["    s = lim['steps'][name]", ''],
  ["    ok = s['low'] <= v <= s['high']", '# GELE รวมขอบ'],
  ["    return 'PASS' if ok else 'FAIL'", ''],
  ["print(judge('VOUT_3V3', 3.302), lim['rev'], sha)", '']];
function cdDraw() {
  let b = `<rect class="x10-cur" id="x10cur" x="${CD.x + 4}" y="${CD.y + 30}" width="${CD.w - 8}" height="16" opacity="0"/>`;
  CODE.forEach(([c, m], i) => { const y = CD.y + 43 + i * 16.2; b += `<text class="x10-py" x="${CD.x + 34}" y="${y}">${E(c)}${m ? `<tspan class="x10-pc">  ${E(m)}</tspan>` : ''}</text><text class="x10-ln" x="${CD.x + 24}" y="${y}" text-anchor="end">${i + 1}</text>`; });
  return win(CD, 'test.py  (โค้ดจากหน้า 10)', b, 'x10-wd');
}
function codeLine(api, i) { const c = api.q('#x10cur'); if (!c) return; c.setAttribute('opacity', i < 0 ? 0 : 1); if (i >= 0) c.setAttribute('y', (CD.y + 31 + i * 16.2).toFixed(1)); }

/* datalog terminal */
let DLL = [];
function dlRender(api) { for (let i = 0; i < DL.n; i++) { const e = api.q('#x10dl' + i); if (!e) return; const l = DLL.slice(-DL.n)[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x10-dl ' + (l?.c || '')); } }
function dlPush(api, t, c = '') { DLL.push({t, c}); dlRender(api); }

/* ---------- step panels ---------- */
function spSplit() {
  let b = tx(SP.x + 12, SP.y + 18, 'แบบเสีย: เกณฑ์ฝังในโค้ด', 'x10-h r');
  ['fct.py', 'burnin.py', 'final.py'].forEach((f, k) => {
    const x = SP.x + 12 + k * 72;
    b += `<rect class="x10-file" x="${x}" y="${SP.y + 30}" width="64" height="80" rx="3"/>` + tx(x + 32, SP.y + 46, f, 'x10-fn', 'text-anchor="middle"');
    for (let j = 0; j < 2; j++) b += `<line class="x10-fl" x1="${x + 8}" y1="${SP.y + 58 + j * 10}" x2="${x + 56}" y2="${SP.y + 58 + j * 10}"/>`;
    b += `<rect class="x10-hc" id="x10hc${k}" x="${x + 8}" y="${SP.y + 82}" width="48" height="18" rx="3"/>` + tx(x + 32, SP.y + 95, '3.17', 'x10-hct', `text-anchor="middle" id="x10hct${k}"`);
  });
  b += tx(SP.x + 12, SP.y + 128, 'สเปกเปลี่ยน ต้องไล่แก้ทุกไฟล์', 'x10-n') + tx(SP.x + 12, SP.y + 145, 'ลืมสักที่ก็ผิด', 'x10-n');
  const X = SP.x + 236;
  b += tx(X, SP.y + 18, 'แบบดี: แยกไฟล์เกณฑ์', 'x10-h g');
  b += `<rect class="x10-lim" id="x10lim" x="${X}" y="${SP.y + 36}" width="80" height="54" rx="6"/>` + tx(X + 40, SP.y + 58, 'limits', 'x10-b', 'text-anchor="middle"') + tx(X + 40, SP.y + 78, 'rev B', 'x10-b', 'text-anchor="middle" id="x10limr"');
  b += `<path class="x10-ar" d="M${X + 82} ${SP.y + 62} H${X + 104}"/><path class="x10-arh" d="M${X + 98} ${SP.y + 57} L${X + 105} ${SP.y + 62} L${X + 98} ${SP.y + 67}"/>`;
  b += `<rect class="x10-file" x="${X + 108}" y="${SP.y + 30}" width="64" height="80" rx="3"/>` + tx(X + 140, SP.y + 46, 'test.py', 'x10-fn', 'text-anchor="middle"');
  for (let j = 0; j < 4; j++) b += `<line class="x10-fl" x1="${X + 116}" y1="${SP.y + 58 + j * 11}" x2="${X + 164}" y2="${SP.y + 58 + j * 11}"/>`;
  b += tx(X, SP.y + 128, 'แก้ไฟล์เดียว คนรีวิว', 'x10-n g') + tx(X, SP.y + 145, 'เห็นชัดว่าเปลี่ยนอะไร', 'x10-n g');
  b += `<rect class="x10-note" x="${SP.x + 8}" y="${SP.y + 156}" width="${SP.w - 16}" height="44" rx="4"/>` + tx(SP.x + 18, SP.y + 174, 'รูปแบบไฟล์และลำดับทดสอบเหมือนกัน', 'x10-b') + tx(SP.x + 18, SP.y + 193, 'โปรแกรมชุดเดิมใช้กับหลายรุ่นได้ แค่เปลี่ยนไฟล์', 'x10-b');
  return win(SP, 'ทำไมแยกเกณฑ์ออกจากโค้ด', `<g transform="translate(0,16)">${b}</g>`);
}
function spWhere() {
  const rows = [['ฝังในโค้ด', 'ง่ายสุด แก้ยาก ตามรอยยาก'], ['CSV', 'เปิดใน Excel ได้ ระวัง Excel แปลงค่าเอง'], ['JSON', 'ซ้อนข้อมูลได้ Python อ่านด้วย json'], ['TestStand', 'Property Loader โหลดเกณฑ์เข้า step'], ['ฐานข้อมูล', 'คุมสิทธิ์ได้ ต้องมีระบบดูแล']];
  let b = '';
  rows.forEach(([a, c], i) => { const y = SP.y + 34 + i * 36; b += `<rect class="x10-wr" id="x10wr${i}" x="${SP.x + 8}" y="${y}" width="${SP.w - 16}" height="32" rx="3"/>` + tx(SP.x + 18, y + 21, a, 'x10-b') + tx(SP.x + 112, y + 21, c, 'x10-m'); });
  return win(SP, 'เกณฑ์อยู่ที่ไหนได้บ้าง', b);
}
function spNan() {
  let b = tx(SP.x + 12, SP.y + 46, 'ถ้า v เป็น nan (อ่านค่าไม่ได้)', 'x10-h r');
  b += `<rect class="x10-cd" x="${SP.x + 12}" y="${SP.y + 60}" width="250" height="30" rx="4"/>` + tx(SP.x + 22, SP.y + 80, 'low <= v <= high', 'x10-cw');
  b += `<rect class="x10-cd" x="${SP.x + 12}" y="${SP.y + 110}" width="250" height="30" rx="4"/>` + tx(SP.x + 22, SP.y + 130, 'not (v < low or v > high)', 'x10-cw');
  b += `<g id="x10nr0" opacity=".25"><rect class="x10-pl ok" x="${SP.x + 276}" y="${SP.y + 62}" width="70" height="26" rx="4"/>${tx(SP.x + 311, SP.y + 80, 'FAIL', 'x10-plt', 'text-anchor="middle"')}${tx(SP.x + 354, SP.y + 80, 'ถูก', 'x10-b g')}</g>`;
  b += `<g id="x10nr1" opacity=".25"><rect class="x10-pl bad" x="${SP.x + 276}" y="${SP.y + 112}" width="70" height="26" rx="4"/>${tx(SP.x + 311, SP.y + 130, 'PASS', 'x10-plt', 'text-anchor="middle"')}${tx(SP.x + 354, SP.y + 130, 'ผิด!', 'x10-b r')}</g>`;
  b += tx(SP.x + 12, SP.y + 172, 'เขียนแบบ "ผ่านเมื่ออยู่ในช่วง"', 'x10-b') + tx(SP.x + 12, SP.y + 194, 'ค่า nan จะตกเป็น FAIL เอง', 'x10-b');
  return win(SP, 'nan กับการเขียนเงื่อนไข', b);
}
const NX = v => SP.x + 30 + (v - 3.10) / .40 * 360;
function spBand() {
  const ax = SP.y + 92;
  let b = `<rect class="x10-gb" id="x10gbl" x="${NX(3.15)}" y="${ax - 14}" width="${NX(3.17) - NX(3.15)}" height="28"/><rect class="x10-gb" id="x10gbr" x="${NX(3.43)}" y="${ax - 14}" width="${NX(3.45) - NX(3.43)}" height="28"/>`;
  b += `<rect class="x10-pass" id="x10band" x="${NX(3.17)}" y="${ax - 10}" width="${NX(3.43) - NX(3.17)}" height="20"/>`;
  b += `<line class="x10-axis" x1="${NX(3.10)}" y1="${ax}" x2="${NX(3.50)}" y2="${ax}"/>`;
  [3.10, 3.20, 3.30, 3.40, 3.50].forEach(v => { b += `<line class="x10-axis" x1="${NX(v)}" y1="${ax - 4}" x2="${NX(v)}" y2="${ax + 4}"/>` + tx(NX(v), ax + 24, v.toFixed(2), 'x10-s', 'text-anchor="middle"'); });
  b += `<g id="x10spec"><line class="x10-spec" id="x10sl" x1="${NX(3.15)}" y1="${ax - 34}" x2="${NX(3.15)}" y2="${ax + 14}"/><line class="x10-spec" id="x10sr" x1="${NX(3.45)}" y1="${ax - 34}" x2="${NX(3.45)}" y2="${ax + 14}"/></g>`;
  b += tx(NX(3.15), ax - 40, 'spec 3.15', 'x10-spt', 'text-anchor="middle" id="x10slt"') + tx(NX(3.45), ax - 40, 'spec 3.45', 'x10-spt', 'text-anchor="middle" id="x10srt"');
  b += tx(SP.x + 210, ax + 42, '', 'x10-lt', 'text-anchor="middle" id="x10lt"');
  b += `<g id="x10mk"><path class="x10-mk" d="M0 -12 L6 -22 L-6 -22 Z"/></g>`;
  // rev timeline
  const ty = SP.y + 160;
  b += `<line class="x10-axis" x1="${SP.x + 24}" y1="${ty}" x2="${SP.x + 380}" y2="${ty}"/>`;
  [['A', 'เริ่มใช้'], ['B', 'หด guard band'], ['C', 'สเปกรุ่นใหม่']].forEach(([r, w], k) => { const x = SP.x + 60 + k * 120; b += `<circle class="x10-rev" id="x10rv${k}" cx="${x}" cy="${ty}" r="14"/>` + tx(x, ty + 5, r, 'x10-b', 'text-anchor="middle"') + tx(x, ty + 32, w, 'x10-m', 'text-anchor="middle"'); });
  return win(SP, 'spec, เกณฑ์ทดสอบ, guard band และ rev', b);
}
function spCheck() {
  const st = LB.st || {};
  const rows = [['lh', 'low น้อยกว่า high ทุก step'], ['unit', 'หน่วยเป็น V, A หรือ degC'], ['sha', 'sha ตรงกับฉบับที่อนุมัติ']];
  let b = '';
  rows.forEach(([id, t], i) => { const y = SP.y + 40 + i * 46, v = st[id]; b += `<rect class="x10-wr ${v === 'bad' ? 'bad' : v === 'ok' ? 'okr' : ''}" x="${SP.x + 8}" y="${y}" width="${SP.w - 16}" height="38" rx="3"/>` + tx(SP.x + 20, y + 24, t, 'x10-b') + tx(SP.x + SP.w - 24, y + 24, v === 'ok' ? 'ผ่าน' : v === 'bad' ? 'ไม่ผ่าน' : 'ยังไม่ตรวจ', 'x10-b ' + (v === 'ok' ? 'g' : v === 'bad' ? 'r' : ''), 'text-anchor="end"'); });
  b += tx(SP.x + 12, SP.y + 196, 'โค้ดตรวจสองแถวบน ส่วน sha ต้องเทียบเอง', 'x10-m');
  return win(SP, 'เช็กลิสต์ก่อนเริ่มกะ', b);
}
const SPS = [spSplit, spWhere, spNan, spBand, spCheck];
function spSet(api, k) { const g = api.q('#x10sp'); if (!g) return; g.innerHTML = SPS[k](); }
let gb = {g: 0.02, v: 3.302, mv: false};
function bandSync(api) {
  const lo = +(3.15 + gb.g).toFixed(3), hi = +(3.45 - gb.g).toFixed(3), ax = SP.y + 92;
  const set = (id, a, v) => api.q('#' + id)?.setAttribute(a, v);
  set('x10band', 'x', NX(lo).toFixed(1)); set('x10band', 'width', Math.max(0, NX(hi) - NX(lo)).toFixed(1));
  set('x10gbl', 'width', Math.max(0, NX(lo) - NX(3.15)).toFixed(1)); set('x10gbr', 'x', NX(hi).toFixed(1)); set('x10gbr', 'width', Math.max(0, NX(3.45) - NX(hi)).toFixed(1));
  const lt = api.q('#x10lt'); if (lt) lt.textContent = `เกณฑ์ทดสอบ ${lo.toFixed(2)} ถึง ${hi.toFixed(2)}`;
  const v = gb.mv ? gb.v * 1000 : gb.v, ok = v >= lo && v <= hi;
  const mk = api.q('#x10mk'); if (mk) { mk.setAttribute('transform', `translate(${NX(Math.max(3.10, Math.min(3.50, v))).toFixed(1)},${ax})`); mk.setAttribute('class', ok ? 'ok' : 'bad'); }
  return {lo, hi, ok, v};
}

/* ---------- iso bench ---------- */
let I;
const TP = [3.2, 5.2, .62], DMMF = [7.2, 1.32, 2.4];
let ph = 0, blink = 0, meas = 3.302;
const M = {flow: true};
function frame(api, dt) {
  ph += dt * .00045; blink += dt;
  const pts = api.q('#x10mp') ? JSON.parse(api.q('#x10mp').dataset.p) : null;
  api.qa('.x10-md').forEach((e, j) => { if (!M.flow || !pts) { e.setAttribute('opacity', 0); return; } e.setAttribute('opacity', 1); const t = (ph + j / 4) % 1; const p = ptAt(pts, t); e.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`); });
  const r = api.q('#x10dv'); if (r) r.textContent = isNaN(meas) ? 'OL' : (meas + .0005 * Math.sin(blink / 160)).toFixed(3);
}
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x10-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));

/* ---------- step cards ---------- */
let hc = {n: 3, fixed: 0, sep: false};
function cardSplit(api) {
  const left = hc.sep ? 0 : hc.n - hc.fixed;
  api.cardA('สเปกเปลี่ยนจาก 3.17 เป็น 3.20 (ตัวอย่าง)', 'กดแก้แล้วดูว่าเหลือที่ไหน', `<div class="defs"><button data-m="0" aria-pressed="${!hc.sep}">ฝังเกณฑ์ในโค้ด</button><button data-m="1" aria-pressed="${hc.sep}">แยกไฟล์เกณฑ์</button></div>
   ${hc.sep ? '' : `<label class="sl">ไฟล์ที่ฝังเลขนี้ <input id="x10n" type="range" min="1" max="8" value="${hc.n}"> <b>${hc.n} ไฟล์</b></label>`}
   <div class="defs" style="padding-top:0"><button id="x10fix">${hc.sep ? 'แก้ไฟล์ limits' : 'แก้ไฟล์ถัดไป'}</button><button id="x10rst">เริ่มใหม่</button></div>
   <p class="defnote">${hc.sep ? (hc.fixed ? `${api.res('ครบ', 'ok')} แก้ที่เดียว ทุกสถานีที่อ่านไฟล์นี้ใช้ 3.20 เหมือนกัน และคนรีวิวเห็นการเปลี่ยนในไฟล์เดียว` : 'มีที่ต้องแก้ที่เดียวคือไฟล์ limits') : left ? `${api.res(`เหลือ ${left} ไฟล์`, 'bad')} ที่ยังตัดสินด้วย 3.17 ถ้าลืมไฟล์ไหน สถานีนั้นก็ตัดสินผิด` : api.res('แก้ครบ', 'ok') + ` ต้องแก้ ${hc.n} ที่ และต้องจำให้ได้ทุกที่`}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x10n') return; hc.n = +e.target.value; hc.fixed = Math.min(hc.fixed, hc.n); cardSplit(api); document.getElementById('x10n').focus(); };
  api.A.onclick = e => {
    const m = e.target.closest('[data-m]'); if (m) { hc.sep = m.dataset.m === '1'; hc.fixed = 0; }
    else if (e.target.closest('#x10fix')) { hc.fixed = hc.sep ? 1 : Math.min(hc.n, hc.fixed + 1); splitSync(api); }
    else if (e.target.closest('#x10rst')) hc.fixed = 0;
    else return;
    cardSplit(api); splitSync(api);
  };
}
function splitSync(api) {
  for (let k = 0; k < 3; k++) { const done = !hc.sep && k < hc.fixed; api.q('#x10hc' + k)?.setAttribute('class', 'x10-hc ' + (done ? 'ok' : '')); const t = api.q('#x10hct' + k); if (t) t.textContent = done ? '3.20' : '3.17'; }
  api.q('#x10lim')?.setAttribute('class', 'x10-lim ' + (hc.sep && hc.fixed ? 'ok' : ''));
  if (hc.sep && hc.fixed) { file.v.lo = '3.20'; file.rev = 'C'; } else { file.v.lo = '3.17'; file.rev = 'B'; }
  const r = api.q('#x10limr'); if (r) r.textContent = 'rev ' + file.rev;
  lfRender(api);
}
let ed = clone(BASE);
function cardTable(api) {
  const steps = [['VOUT_3V3', ed.v], ['IIN_12V', ed.i]], [ok, msg] = validate(steps);
  const inp = (k, f, w) => `<input class="x10-ti" id="x10t_${k}_${f}" value="${E(ed[k][f])}" style="width:${w}px" autocomplete="off">`;
  api.cardA('แก้ไฟล์เกณฑ์ แล้วให้โค้ดตรวจ', 'ตรวจแบบเดียวกับโค้ดหน้า 10', `<table class="x10-tab"><thead><tr><th>step</th><th>low</th><th>high</th><th>unit</th></tr></thead><tbody>
   <tr><td>VOUT_3V3</td><td>${inp('v', 'lo', 64)}</td><td>${inp('v', 'hi', 64)}</td><td>${inp('v', 'u', 56)}</td></tr>
   <tr><td>IIN_12V</td><td>${inp('i', 'lo', 64)}</td><td>${inp('i', 'hi', 64)}</td><td>${inp('i', 'u', 56)}</td></tr></tbody></table>
   <p class="defnote">${ok ? api.res('ตรวจผ่าน', 'ok') + ' low น้อยกว่า high และหน่วยเป็น V, A หรือ degC' : api.res('หยุดก่อนทดสอบ', 'bad') + ' <code>' + E(msg) + '</code>'}</p>
   <div class="defs" style="padding-top:0"><button id="x10swap">ลองสลับ low กับ high</button><button id="x10mv">ลองใส่หน่วย mV</button><button id="x10ok">คืนค่าเดิม</button></div>`);
  api.A.oninput = e => { const m = /^x10t_(\w)_(\w+)$/.exec(e.target.id); if (!m) return; ed[m[1]][m[2]] = e.target.value; const pos = e.target.selectionStart; cardTable(api); const el = document.getElementById(e.target.id); el.focus(); el.setSelectionRange(pos, pos); file = clone(ed); lfRender(api); };
  api.A.onclick = e => {
    if (e.target.closest('#x10swap')) ed.v = {lo: '3.43', hi: '3.17', u: ed.v.u};
    else if (e.target.closest('#x10mv')) ed.i.u = 'mA';
    else if (e.target.closest('#x10ok')) ed = clone(BASE);
    else return;
    cardTable(api); file = clone(ed); lfRender(api);
  };
}
let jd = {v: '3.302', form: 'in'};
function cardJudge(api) {
  const v = jd.v.trim().toLowerCase() === 'nan' ? NaN : parseFloat(jd.v), bad = jd.v.trim() === '' || (isNaN(v) && jd.v.trim().toLowerCase() !== 'nan');
  const inR = 3.17 <= v && v <= 3.43, inv = !(v < 3.17 || v > 3.43), r = jd.form === 'in' ? inR : inv;
  api.cardA('judge: เขียนเงื่อนไขแบบไหนดี', 'ลองพิมพ์ nan', `<label class="sl">ค่าที่วัดได้ v <input id="x10v" class="x10-ti" value="${E(jd.v)}" style="width:110px;flex:none" autocomplete="off"> <span>เกณฑ์ 3.17 ถึง 3.43</span></label>
   <div class="defs" style="padding-top:0"><button data-f="in" aria-pressed="${jd.form === 'in'}"><code>low &lt;= v &lt;= high</code></button><button data-f="inv" aria-pressed="${jd.form === 'inv'}"><code>not (v &lt; low or v &gt; high)</code></button><button id="x10nan">ลอง nan</button></div>
   <p class="defnote">${bad ? 'พิมพ์ตัวเลข หรือ nan' : `ได้ ${api.res(r ? 'PASS' : 'FAIL', r ? 'ok' : 'bad')} ${isNaN(v) ? (jd.form === 'in' ? 'ถูกต้อง เพราะการเทียบกับ nan ได้เท็จทุกครั้ง เงื่อนไขแบบผ่านเมื่ออยู่ในช่วงจึงให้ FAIL' : '<b class="x10-hot">ผิด อ่านค่าไม่ได้แต่ได้ PASS เพราะการเทียบกับ nan ได้เท็จทุกครั้ง not ของเท็จจึงเป็นจริง</b>') : 'ค่าที่เป็นตัวเลขปกติ สองแบบให้ผลเหมือนกัน ต่างกันแค่ตอนเป็น nan'}`}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x10v') return; jd.v = e.target.value; const pos = e.target.selectionStart; cardJudge(api); const el = document.getElementById('x10v'); el.focus(); el.setSelectionRange(pos, pos); nanSync(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (b) jd.form = b.dataset.f; else if (e.target.closest('#x10nan')) jd.v = 'nan'; else return; cardJudge(api); nanSync(api); };
}
function nanSync(api) { const isn = jd.v.trim().toLowerCase() === 'nan'; meas = isn ? NaN : (parseFloat(jd.v) || 0); api.q('#x10nr0')?.setAttribute('opacity', isn ? 1 : .25); api.q('#x10nr1')?.setAttribute('opacity', isn ? 1 : .25); }
function cardBand(api) {
  const r = bandSync(api);
  api.cardA('เกณฑ์ = spec หด guard band', 'spec 3.15 ถึง 3.45 V (ตัวอย่าง)', `<label class="sl">guard band ข้างละ <input id="x10g" type="range" min="0" max="0.06" step="0.005" value="${gb.g}"> <b>${gb.g.toFixed(3)} V</b></label>
   <label class="sl">มิเตอร์อ่านได้ <input id="x10m" type="range" min="3.10" max="3.50" step="0.001" value="${gb.v}"> <b>${gb.v.toFixed(3)} V</b></label>
   <div class="defs" style="padding-top:0"><button id="x10u" aria-pressed="${gb.mv}">โค้ดส่งค่าเป็น mV</button></div>
   <p class="defnote">เกณฑ์ทดสอบ <b>${r.lo.toFixed(3)} ถึง ${r.hi.toFixed(3)}</b> (3.15 + ${gb.g.toFixed(3)} และ 3.45 - ${gb.g.toFixed(3)}) ค่าที่เทียบ <b>${gb.mv ? (gb.v * 1000).toFixed(0) : gb.v.toFixed(3)}</b> ได้ ${api.res(r.ok ? 'PASS' : 'FAIL', r.ok ? 'ok' : 'bad')}${gb.mv ? '<br><b class="x10-hot">หน่วยไม่ตรง เกณฑ์เป็น V แต่โค้ดส่ง mV มา ผลตัดสินผิดทั้งชุด</b>' : ''}<br>ระยะ guard band จริงต้องผ่านการอนุมัติสเปก ตัวเลขในการ์ดนี้เป็นตัวอย่าง</p>`);
  api.A.oninput = e => { if (e.target.id === 'x10g') gb.g = +e.target.value; else if (e.target.id === 'x10m') gb.v = +e.target.value; else return; const id = e.target.id; cardBand(api); meas = gb.v; document.getElementById(id).focus(); };
  api.A.onclick = e => { if (e.target.closest('#x10u')) { gb.mv = !gb.mv; cardBand(api); } };
}
const CARDS = [cardSplit, cardTable, cardJudge, cardBand];

/* ---------- card B ---------- */
const dlB = api => api.cardB('datalog', 'ทุกแถวบอก rev และ sha', api.logTable(['SN', 'step', 'ค่า', 'ผล', 'rev', 'sha'], 'ยังไม่ได้ทดสอบ'));
function logRow(api, sn, v, res) { const sh = sha256(jsonOf(file)).slice(0, 4); dlPush(api, `${sn} VOUT_3V3 ${isNaN(v) ? 'nan' : v.toFixed(3)} ${res} rev=${file.rev} sha=${sh}`, res === 'PASS' ? 'g' : 'r'); api.log([sn, 'VOUT_3V3', isNaN(v) ? 'nan' : v.toFixed(3), api.res(res, res === 'PASS' ? 'ok' : 'bad'), file.rev, sh], res === 'PASS' ? '' : 'bad'); }

/* ---------- cues ---------- */
const meter = (api, v) => { meas = v; };
const CUE = [
  [a => { hp(a, ['x10hdmm', 'x10hbrd']); M.flow = true; a.chip(620, 590, 'มิเตอร์วัด 3V3 แล้วส่งค่าให้โปรแกรมตัดสิน'); fire((async () => { await a.sleep(1500); logRow(a, 'SN123', 3.302, 'PASS'); })()); },
   a => { a.chip(SP.x + 230, SP.y - 4, 'เกณฑ์เปลี่ยนตามรุ่น ตามสเปก และหลังวิเคราะห์ข้อมูล'); hp(a, []); },
   a => { hp(a, ['x10hsp']); a.chip(SP.x + 10, SP.y + 176, 'แบบเสีย: ทุกไฟล์มีเลข 3.17 ของตัวเอง', 'bad'); },
   a => { hc = {n: 3, fixed: 0, sep: false}; cardSplit(a); fire((async () => { for (let k = 1; k <= 2; k++) { await a.sleep(1100); hc.fixed = k; cardSplit(a); splitSync(a); } a.chip(SP.x + 10, SP.y + 176, 'ลืม final.py: สถานีนั้นยังใช้ 3.17', 'bad'); })()); },
   a => { hp(a, ['x10hlf']); a.chip(LF.x + 140, LF.y + 136, 'แบบดี: เกณฑ์อยู่ในไฟล์ JSON ไฟล์เดียว'); },
   a => { hc = {n: 3, fixed: 0, sep: true}; cardSplit(a); fire((async () => { await a.sleep(1200); hc.fixed = 1; cardSplit(a); splitSync(a); a.chip(LF.x + 140, LF.y + 136, 'แก้ที่เดียว: low 3.20 และขึ้น rev C'); })()); },
   a => { hp(a, ['x10hcd']); a.chip(CD.x + 200, CD.y + 290, 'test.py ชุดเดิม เปลี่ยนแค่ไฟล์เกณฑ์'); fire((async () => { for (const i of [2, 3, 4]) { codeLine(a, i); await a.sleep(900); } codeLine(a, -1); })()); },
   a => { hp(a, []); a.chip(LF.x + 140, LF.y + 136, 'เกณฑ์อยู่ในไฟล์ ไม่ได้อยู่ในโค้ด'); }],
  [a => { view = 'csv'; lfRender(a, ''); hp(a, ['x10hlf']); a.chip(LF.x + 150, LF.y + 136, 'หนึ่งแถวต่อหนึ่ง step'); },
   a => { lfRender(a, 'r0'); a.chip(LF.x + 150, LF.y + 136, 'VOUT_3V3: 3.17 ถึง 3.43 V แบบ GELE'); },
   a => { lfRender(a, 'name'); a.chip(LF.x + 150, LF.y + 136, 'ชื่อ step ต้องตรงกับในโค้ด'); fire((async () => { codeLine(a, 12); await a.sleep(2500); codeLine(a, -1); })()); hp(a, ['x10hlf', 'x10hcd']); },
   a => { lfRender(a, 'unit'); hp(a, ['x10hlf']); a.chip(LF.x + 150, LF.y + 136, 'ใส่หน่วยทุกแถว V กับ mV ต่างกันพันเท่า', 'may'); },
   a => { lfRender(a, ''); a.chip(LF.x + 150, LF.y + 136, 'บนสุดบอกรุ่นสินค้าและเลข rev'); },
   a => { hp(a, ['x10hsp']); fire((async () => { for (let i = 0; i < 5; i++) { a.qa('.x10-wr').forEach((e, j) => e.classList.toggle('on', j === i)); await a.sleep(1000); } })()); a.chip(SP.x + 150, SP.y + 216, 'TestStand: Property Loader'); },
   a => { a.qa('.x10-wr').forEach((e, j) => e.classList.toggle('on', j === 1)); a.chip(SP.x + 150, SP.y + 216, 'เปิด CSV ใน Excel แล้วเซฟทับ: ค่าบางช่องถูกแปลง', 'bad'); },
   a => { hp(a, []); ed = clone(BASE); ed.v = {lo: '3.43', hi: '3.17', u: 'V'}; cardTable(a); file = clone(ed); lfRender(a); a.chip(LF.x + 150, LF.y + 136, 'low >= high: โค้ดหยุดก่อนทดสอบ', 'bad'); fire((async () => { await a.sleep(3000); ed = clone(BASE); cardTable(a); file = clone(ed); lfRender(a); })()); }],
  [a => { view = 'json'; lfRender(a); hp(a, ['x10hcd']); codeLine(a, 0); a.chip(CD.x + 200, CD.y + 290, 'โค้ดอ่านไฟล์เกณฑ์ ทีละบรรทัด'); },
   a => { fire((async () => { for (const i of [2, 3, 4]) { codeLine(a, i); await a.sleep(1000); } })()); hp(a, ['x10hcd', 'x10hlf']); a.chip(LF.x + 140, LF.y + 136, 'read_bytes แล้ว json.loads'); },
   a => { codeLine(a, 5); hp(a, ['x10hlf']); fire((async () => { file.v.hi = '3.44'; lfRender(a); a.chip(LF.x + 140, LF.y + 136, 'แก้ 3.43 เป็น 3.44 ตัวเดียว: sha เปลี่ยนทันที', 'may'); await a.sleep(3000); file.v.hi = '3.43'; lfRender(a); a.chip(LF.x + 140, LF.y + 136, 'คืนค่าเดิม: sha กลับมาตรงฉบับ'); })()); },
   a => { hp(a, ['x10hcd']); fire((async () => { for (const i of [6, 7, 8, 9, 10]) { codeLine(a, i); await a.sleep(800); } })()); a.chip(CD.x + 200, CD.y + 290, 'ตรวจไฟล์ทุก step ก่อนใช้'); },
   a => { fire((async () => { for (const i of [11, 12, 13, 14]) { codeLine(a, i); await a.sleep(900); } })()); a.chip(CD.x + 200, CD.y + 290, 'ผ่านเมื่ออยู่ในช่วง = GELE'); },
   a => { codeLine(a, 15); hp(a, ['x10hdl', 'x10hdmm']); meter(a, 3.302); jd = {v: '3.302', form: 'in'}; cardJudge(a); nanSync(a); fire((async () => { await a.sleep(900); logRow(a, 'SN123', 3.302, 'PASS'); })()); a.chip(DL.x + 140, DL.y - 4, 'PASS พร้อม rev และ sha'); },
   a => { hp(a, ['x10hsp', 'x10hdmm']); codeLine(a, 13); jd = {v: 'nan', form: 'in'}; cardJudge(a); nanSync(a); fire((async () => { await a.sleep(900); logRow(a, 'SN124', NaN, 'FAIL'); })()); a.chip(SP.x + 150, SP.y + 216, 'อ่านค่าไม่ได้ = nan: แบบในช่วงได้ FAIL'); },
   a => { jd = {v: 'nan', form: 'inv'}; cardJudge(a); nanSync(a); a.chip(SP.x + 150, SP.y + 216, 'แบบกลับด้าน: nan หลุดเป็น PASS', 'bad'); }],
  [a => { gb = {g: 0, v: 3.302, mv: false}; cardBand(a); hp(a, ['x10hsp']); a.chip(SP.x + 150, SP.y + 216, 'spec ตัวอย่าง 3.15 ถึง 3.45 V'); },
   a => { fire(a.tween(3000, e => { gb.g = +(e * .02).toFixed(3); bandSync(a); }).then(() => cardBand(a))); hp(a, ['x10hsp', 'x10hdmm']); a.chip(SP.x + 150, SP.y + 216, 'หดข้างละ 0.02 = เกณฑ์ 3.17 ถึง 3.43'); },
   a => { gb.g = .02; cardBand(a); a.chip(SP.x + 150, SP.y + 216, 'ระยะหดต้องผ่านการอนุมัติสเปก', 'may'); },
   a => { a.chip(SP.x + 150, SP.y + 216, 'จดว่าเลขมาจากสเปกข้อไหน หดเท่าไร'); },
   a => { fire((async () => { for (let k = 0; k < 3; k++) { a.qa('.x10-rev').forEach((e, j) => e.classList.toggle('on', j === k)); await a.sleep(1000); } a.qa('.x10-rev').forEach((e, j) => e.classList.toggle('on', j === 1)); })()); a.chip(SP.x + 150, SP.y + 216, 'ไฟล์เกณฑ์อยู่ใน Git ทุกฉบับมี rev'); },
   a => { a.chip(SP.x + 150, SP.y + 216, 'ฉบับใหม่ต้องมีคนอนุมัติ: ถามพี่ที่หน้างาน', 'may'); },
   a => { hp(a, ['x10hdl']); fire((async () => { logRow(a, 'SN125', 3.296, 'PASS'); await a.sleep(900); logRow(a, 'SN126', 3.311, 'PASS'); })()); a.chip(DL.x + 140, DL.y - 4, 'ทุกแถวบอก rev และ sha'); },
   a => { hp(a, []); gb = {g: .02, v: 3.44, mv: false}; cardBand(a); meas = 3.44; a.chip(SP.x + 150, SP.y + 216, 'อย่าขยายเกณฑ์ให้ yield ดีขึ้นโดยไม่หาสาเหตุ', 'bad'); }]
];

/* ---------- lab: check the file before use ---------- */
const CASES = [
  {id: 'ok', f: () => clone(BASE)},
  {id: 'lh', f: () => { const f = clone(BASE); f.v = {lo: '3.43', hi: '3.17', u: 'V'}; return f; }},
  {id: 'unit', f: () => { const f = clone(BASE); f.i.u = 'mA'; return f; }},
  {id: 'sha', f: () => { const f = clone(BASE); f.v.hi = '3.45'; return f; }}];
const VERD = [['ok', 'ใช้ได้ เริ่มทดสอบ'], ['lh', 'หยุด: low ไม่น้อยกว่า high'], ['unit', 'หยุด: หน่วยแปลก'], ['sha', 'หยุด: ไฟล์ถูกแก้โดยไม่ขึ้น rev']];
let LB = {c: -1, ran: [], v: -1, busy: false, st: {}};
async function labDo(api, what) {
  if (LB.c < 0 || LB.busy) return; LB.busy = true;
  try {
    if (!LB.ran.includes(what)) LB.ran.push(what);
    if (what === 'val') {
      for (const i of [3, 4, 6, 7, 9]) { codeLine(api, i); await spin(api, 350); }
      const [ok, msg] = validate([['VOUT_3V3', file.v], ['IIN_12V', file.i]]);
      codeLine(api, ok ? 11 : (msg.includes('low') ? 8 : 10));
      LB.st.lh = msg.includes('low') ? 'bad' : 'ok'; LB.st.unit = msg.includes('หน่วย') ? 'bad' : (msg.includes('low') ? undefined : 'ok');
      dlPush(api, ok ? '$ python3 test.py   # ตรวจไฟล์ผ่าน' : '$ python3 test.py', ok ? 'g' : '');
      if (!ok) dlPush(api, msg, 'r');
    } else if (what === 'sha') {
      codeLine(api, 5); await spin(api, 700);
      const sh = sha256(jsonOf(file)).slice(0, 12);
      LB.st.sha = sh === SHA_OK ? 'ok' : 'bad';
      dlPush(api, `sha ไฟล์บนสถานี   ${sh}`, sh === SHA_OK ? 'g' : 'r');
      dlPush(api, `sha ฉบับที่อนุมัติ  ${SHA_OK}`, '');
      lfRender(api);
    }
  } finally { LB.busy = false; }
  spSet(api, 4);
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  const c = LB.c >= 0;
  api.cardA('ตรวจไฟล์เกณฑ์ก่อนใช้', c ? `ไฟล์บนสถานีบอกว่าเป็น rev ${file.rev}` : 'กดสุ่มไฟล์ก่อน', `<div class="defs"><button data-a="val" ${!c ? 'disabled' : ''} aria-pressed="${LB.ran.includes('val')}">รันโค้ดตรวจไฟล์</button><button data-a="sha" ${!c ? 'disabled' : ''} aria-pressed="${LB.ran.includes('sha')}">เทียบ sha กับฉบับที่อนุมัติ</button></div>
   <p class="defnote">สรุปว่าไฟล์นี้ใช้ได้ไหม</p><div class="defs" style="padding-top:0">${VERD.map(([id, t], k) => `<button data-v="${k}" ${!LB.ran.length ? 'disabled' : ''} aria-pressed="${LB.v === k}">${t}</button>`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-a],[data-v]'); if (!b || b.disabled) return; if (b.dataset.a) fire(labDo(api, b.dataset.a)); else { LB.v = +b.dataset.v; labCard(api); api.side(labSide(api)); } };
}
function labSide(api) {
  if (LB.c < 0) return '<div class="blk stepc"><h3><i>?</i>ไฟล์เกณฑ์บนสถานี</h3><p>กด <b>สุ่มไฟล์</b> แล้วตรวจไฟล์ด้วยโค้ดหน้า 10 และเทียบ sha ก่อนตัดสินว่าใช้ได้ไหม</p></div>';
  const c = CASES[LB.c];
  let res = '';
  if (LB.v >= 0) {
    const ok = VERD[LB.v][0] === c.id;
    const why = {ok: 'โค้ดตรวจผ่าน และ sha ตรงกับฉบับที่อนุมัติ จึงเป็นไฟล์ rev B ตัวจริง', lh: 'VOUT_3V3 มี low 3.43 แต่ high 3.17 โค้ดจึงหยุดด้วย low >= high', unit: 'IIN_12V ใช้หน่วย mA ซึ่งไม่อยู่ในรายการ V, A, degC โค้ดจึงหยุด', sha: 'โค้ดตรวจผ่าน แต่ sha ไม่ตรงกับฉบับที่อนุมัติ แปลว่ามีคนแก้ไฟล์บนสถานีโดยยังเขียนว่า rev B ไม่มีใครรู้ว่าบอร์ดไหนตัดสินด้วยเลขอะไร'}[c.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : (LB.ran.length < 2 ? 'ลองทำให้ครบทั้งสองอย่าง คือรันโค้ดตรวจไฟล์และเทียบ sha' : 'อ่านข้อความในจอ datalog อีกครั้ง')}</p></div>`;
  }
  return `<div class="blk stepc"><h3><i>?</i>ตรวจให้ครบสองอย่าง</h3><p>โค้ดตรวจรูปแบบและหน่วย ส่วน sha ยืนยันว่าเป็นฉบับที่อนุมัติจริง</p></div>${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b2-10',
  title: 'ไฟล์เกณฑ์และสเปกการทดสอบ',
  sub: 'เกณฑ์เปลี่ยนบ่อยกว่าโค้ด จึงแยกไว้ **ในไฟล์** ที่มี **หน่วย** และ **rev** ตรวจไฟล์ก่อนใช้ แล้วบันทึก rev ลง datalog ทุกแถว',
  cap: 'ชื่อไฟล์ ชื่อ step ซีเรียล ตัวเลขเกณฑ์ spec และ guard band เป็นตัวอย่าง ของจริงใช้สเปกของรุ่น ค่า sha คำนวณจากข้อความไฟล์ตัวอย่างจริง',
  alt: 'หน้าต่างไฟล์เกณฑ์ JSON โค้ด test.py ที่อ่านและตัดสิน แผงอธิบายตามขั้น จอ datalog และมิเตอร์ที่วัดแรงดันบนบอร์ด',
  view: [1040, 610],
  css: `
#scene .x10-wl{fill:#fbfbfd;stroke:#9aa3ad;stroke-width:1.2}#scene .x10-wd{fill:#1d2328;stroke:#0d1013}#scene .x10-bar{fill:#d9dee6}
#scene .x10-wt{font:600 12.5px var(--mono);fill:#2a3038!important}
#scene .x10-js{font:500 12.5px var(--mono);fill:#1d2328!important;white-space:pre}#scene .x10-js.hot{fill:#b42318!important;font-weight:700}
#scene .x10-cm{font:500 12.5px var(--mono);fill:#17803d!important}
#scene .x10-shab{fill:#eef0f3;stroke:#9aa3ad}#scene .x10-shab.ok{fill:#dff3e6;stroke:#17803d}#scene .x10-shab.bad{fill:#fde2e0;stroke:#b42318}#scene .x10-sha{font:600 12.5px var(--mono);fill:#1d2328!important}
#scene .x10-th{fill:#eaf1fd;stroke:#9db6e3}#scene .x10-thc{font:600 12px var(--mono);fill:#2440c4!important}
#scene .x10-td{fill:#fff;stroke:#c9d6ee;transition:fill .2s}#scene .x10-td.hot{fill:#fff3d3}#scene .x10-tdc{font:500 12.5px var(--mono);fill:#1d2328!important}#scene .x10-tdc.u{fill:#b42318!important;font-weight:700}
#scene .x10-py{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}#scene .x10-pc{fill:#9fe3b5}#scene .x10-ln{font:500 11px var(--mono);fill:#6b7682!important}
#scene .x10-cur{fill:#f0ac18;opacity:.3;transition:y .25s}
#scene .x10-dlb{fill:#20262b;stroke:#0d1013}#scene .x10-dlt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x10-dl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}#scene .x10-dl.g{fill:#5fe08f!important}#scene .x10-dl.r{fill:#ff8a8a!important}
#scene .x10-h{font:600 13.5px var(--sans);fill:#1d2328!important}#scene .x10-h.r,#scene .x10-n{fill:#b42318!important}#scene .x10-h.g,#scene .x10-n.g{fill:#17803d!important}
#scene .x10-n{font:600 13px var(--sans)}#scene .x10-b{font:600 13px var(--sans);fill:#1d2328!important}#scene .x10-b.g{fill:#17803d!important}#scene .x10-b.r{fill:#b42318!important}
#scene .x10-m{font:500 12.5px var(--sans);fill:#1d2328!important}#scene .x10-s{font:500 12px var(--sans);fill:#5b6570!important}
#scene .x10-file{fill:#fff;stroke:#5b6570;stroke-width:1.4}#scene .x10-fn{font:600 11.5px var(--mono);fill:#1d2328!important}#scene .x10-fl{stroke:#c9cdd2;stroke-width:1.6}
#scene .x10-hc{fill:#fdeceb;stroke:#b42318;transition:fill .3s}#scene .x10-hc.ok{fill:#dff3e6;stroke:#17803d}#scene .x10-hct{font:600 12px var(--mono);fill:#1d2328!important}
#scene .x10-lim{fill:#e3f1e7;stroke:#17803d;stroke-width:2}#scene .x10-lim.ok{fill:#c9f2d6;stroke-width:3}
#scene .x10-ar{stroke:#17803d;stroke-width:2.4;fill:none}#scene .x10-arh{stroke:#17803d;stroke-width:2.4;fill:none}
#scene .x10-note{fill:#f3ede2;stroke:#c9b48a}
#scene .x10-wr{fill:#fff;stroke:#c9d6ee;transition:fill .2s}#scene .x10-wr.bad{fill:#fdeceb;stroke:#b42318}#scene .x10-wr.okr{fill:#dff3e6;stroke:#17803d}#scene .x10-wr.on{fill:#fff3d3;stroke:#c98a00}
#scene .x10-cd{fill:#20262b}#scene .x10-cw{font:500 13px var(--mono);fill:#e8ecef!important}
#scene .x10-pl.ok{fill:#dff3e6;stroke:#17803d}#scene .x10-pl.bad{fill:#fdeceb;stroke:#b42318}#scene .x10-plt{font:700 13px var(--mono);fill:#1d2328!important}
#scene #x10nr0,#scene #x10nr1{transition:opacity .3s}
#scene .x10-gb{fill:#fde3c8;stroke:#e8731a}#scene .x10-pass{fill:#dff3e6;stroke:#17803d}#scene .x10-axis{stroke:#1d2328;stroke-width:1.6}
#scene .x10-spec{stroke:#b42318;stroke-width:2.2}#scene .x10-spt{font:600 12px var(--mono);fill:#b42318!important}#scene .x10-lt{font:600 12.5px var(--sans);fill:#17803d!important}
#scene #x10mk path{fill:#7c3aed}#scene #x10mk.bad path{fill:#b42318}#scene #x10mk{transition:transform .15s}
#scene .x10-rev{fill:#fff;stroke:#5b6570;stroke-width:2;transition:fill .2s}#scene .x10-rev.on{fill:#fff3d3;stroke:#c98a00;stroke-width:3}
#scene .x10-lcd{fill:#c8d3b4;stroke:#6b7480;stroke-width:1}#scene .x10-lcdt{font:700 11px var(--mono);fill:#1d2328!important}#scene .x10-dmf{fill:#2a2e33}
#scene .x10-tp{fill:#e0b84a;stroke:#7a5200}
#scene .x10-wr2{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}#scene .x10-wr2.r{stroke:#d22f2a}#scene .x10-wr2.k{stroke:#1a1a1a}#scene .x10-usb{fill:none;stroke:#5b6570;stroke-width:2.4;stroke-dasharray:6 4}
#scene .x10-md{fill:var(--y);stroke:#7a5200;stroke-width:1}
#scene .x10-scr{fill:#1d2328;stroke:#0d1013}#scene .x10-scrl{stroke:#9fe3b5;stroke-width:1.6;opacity:.85}
#scene .x10-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x10-hl.on{opacity:1}
#scene .x10-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x10-hot{color:var(--r);font-weight:700}
.x10-tab{margin:12px 16px 0;border-collapse:collapse;font-size:14px}.x10-tab th{font:500 12.5px var(--mono);color:var(--ink2);text-align:left;padding:4px 6px}.x10-tab td{padding:4px 6px;font:500 13.5px var(--mono)}
.x10-ti{height:38px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:600 15px var(--mono);color:var(--ink)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}.sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'ทำไมแยกเกณฑ์ออกจากโค้ด',
      say: ['เกณฑ์คือช่วงตัวเลขที่ใช้ตัดสินว่าค่าที่วัดได้ผ่านหรือไม่ผ่าน เช่นแรงดันสามจุดสามโวลต์ต้องอยู่ระหว่าง 3.17 ถึง 3.43 ดูมิเตอร์ทางขวาล่างที่วัดบอร์ดแล้วส่งค่าไปให้โปรแกรม',
        'เกณฑ์เปลี่ยนบ่อยกว่าโค้ด มันเปลี่ยนตามรุ่นสินค้า ตามสเปก และหลังจากวิเคราะห์ข้อมูล',
        'แบบที่เสียคือฝังเกณฑ์ไว้ในโค้ด ดูแผงด้านซ้ายที่มีสามไฟล์ คือ fct.py burnin.py และ final.py ซึ่งแต่ละไฟล์เขียนเลข 3.17 ไว้เอง',
        'พอสเปกเปลี่ยน เราต้องไล่แก้ทุกไฟล์ ดูไฟล์ที่เปลี่ยนเป็นสีเขียวทีละไฟล์ ถ้าลืมไฟล์เดียวอย่าง final.py สถานีนั้นก็ยังตัดสินด้วยเลขเก่า',
        'แบบที่ดีคือแยกเกณฑ์ไว้ในไฟล์ CSV หรือ JSON ไฟล์เดียว ดูหน้าต่างไฟล์เกณฑ์ด้านบนซ้าย โปรแกรมจะอ่านไฟล์นี้ตอนเริ่ม',
        'เวลาสเปกเปลี่ยน เราแก้ไฟล์เดียว และคนรีวิวก็เห็นชัดว่าเปลี่ยนอะไร ดูค่า low ในไฟล์ที่เปลี่ยนเป็น 3.20 และเลข rev ที่ขึ้นเป็น C',
        'ถ้ารูปแบบไฟล์และลำดับการทดสอบเหมือนกัน โปรแกรมชุดเดิมก็ใช้กับหลายรุ่นได้ แค่เปลี่ยนไฟล์เกณฑ์',
        'จำไว้ว่าเกณฑ์อยู่ในไฟล์ ไม่ได้อยู่ในโค้ด'],
      p: 'เกณฑ์เปลี่ยนตามรุ่นสินค้า ตามสเปก และหลังวิเคราะห์ข้อมูล แยกไว้ **ในไฟล์ CSV หรือ JSON ไฟล์เดียว** ที่โปรแกรมอ่านตอนเริ่ม จึงแก้ได้โดยไม่แตะโปรแกรม และโปรแกรมชุดเดิมใช้กับหลายรุ่นได้',
      photos: [{f: 'dmm.jpg', t: 'มิเตอร์แบบนี้ส่งค่าที่วัดได้ให้โปรแกรม แล้วโปรแกรมเอาไปเทียบกับเกณฑ์ที่อ่านจากไฟล์'}],
      kv: [['ฝังในโค้ด', 'สเปกเปลี่ยน ต้องไล่แก้ทุกไฟล์ ลืมสักที่ก็ผิด'], ['แยกไฟล์', 'แก้ไฟล์เดียว คนรีวิวเห็นชัดว่าเปลี่ยนอะไร'], ['หลายรุ่น', 'รูปแบบไฟล์และลำดับเหมือนกัน ใช้โปรแกรมเดิมได้']],
      mis: ['ลอกเกณฑ์จากอีกรุ่นมาใช้', 'ชื่อไฟล์ ชื่อ step และตัวเลขในบทนี้ **เป็นตัวอย่าง** ของจริงใช้สเปกของรุ่น'],
      q: {q: 'เกณฑ์ 3.17 ฝังอยู่ในโค้ดสามไฟล์ สเปกเปลี่ยนแล้วแก้ไปสองไฟล์ จะเกิดอะไร', o: ['ไม่มีผล เพราะแก้ไปเกือบหมดแล้ว', 'สถานีที่ใช้ไฟล์ที่ลืมยังตัดสินด้วยเลขเก่า', 'โปรแกรมจะแจ้งเตือนเอง'], a: 1, w: 'เกณฑ์ที่ฝังหลายที่ต้องแก้ครบทุกที่ ลืมที่เดียวก็ตัดสินผิด'}},
    {t: 'หน้าตาไฟล์เกณฑ์',
      say: ['ไฟล์เกณฑ์เขียนหนึ่งแถวต่อหนึ่ง step ดูตารางในหน้าต่างด้านบนซ้าย ซึ่งเป็นไฟล์ CSV ตัวอย่าง',
        'แต่ละแถวมีชื่อ step ค่า low ค่า high หน่วย และชนิดการเทียบ เช่น VOUT_3V3 ต่ำสุด 3.17 สูงสุด 3.43 หน่วยโวลต์ และเทียบแบบ GELE',
        'ชื่อ step ต้องตรงกับชื่อในโค้ด เพราะโค้ดใช้ชื่อนี้ค้นหาเกณฑ์ ดูบรรทัดในโค้ดทางขวาที่ดึงเกณฑ์ด้วยชื่อ',
        'ต้องใส่หน่วยทุกแถว ถ้าเกณฑ์เป็นโวลต์แต่โค้ดส่งค่ามาเป็นมิลลิโวลต์ ผลจะตัดสินผิดทั้งชุด ดูคอลัมน์หน่วยที่เป็นสีแดง',
        'บนสุดของไฟล์บอกรุ่นสินค้าและเลข rev ซึ่งบอกว่าไฟล์นี้เป็นฉบับไหน',
        'เกณฑ์เก็บได้หลายที่ ทั้งฝังในโค้ด ใน CSV ใน JSON ในฐานข้อมูล หรือใน TestStand ซึ่งมี Property Loader โหลดเกณฑ์จาก Excel, CSV, text หรือฐานข้อมูลเข้า step ดูตารางในแผงด้านซ้าย',
        'ระวังการเปิด CSV ใน Excel แล้วเซฟทับ เพราะตัวเลขหรือรหัสบางช่องจะถูกแปลงรูปแบบไป',
        'ก่อนใช้ไฟล์ โค้ดต้องตรวจไฟล์ก่อน ดูตอนที่มีคนสลับ low กับ high โค้ดจะหยุดทันที ลองแก้ค่าในการ์ดด้านล่างดูได้'],
      p: 'หนึ่งแถวต่อหนึ่ง step มี low, high, **หน่วย** และชนิดการเทียบ ชื่อ step ตรงกับโค้ด บนสุดบอกรุ่นสินค้าและเลข **rev** ระวัง Excel แปลงค่าเองเวลาเซฟทับ',
      kv: [['คอลัมน์', 'step, low, high, unit, compare'], ['บนสุด', 'รุ่นสินค้าและเลข rev'], ['TestStand', '`Property Loader` โหลดเกณฑ์เข้า step'], ['JSON', 'ซ้อนข้อมูลได้ Python อ่านด้วย `json`']],
      mis: ['หน่วยไม่ตรง เกณฑ์เป็น V แต่โค้ดส่ง mV มา ผลตัดสินผิดทั้งชุด', 'เปิด CSV ใน Excel แล้วเซฟทับ ตัวเลขหรือรหัสบางช่องถูกแปลงรูปแบบ'],
      q: {q: 'เกณฑ์ในไฟล์เป็นหน่วย V แต่โค้ดส่งค่า 3302 ที่เป็น mV มาเทียบ จะเกิดอะไร', o: ['ผ่านตามปกติ', 'ตัดสินผิด เพราะ 3302 อยู่นอกช่วง 3.17 ถึง 3.43', 'โค้ดแปลงหน่วยให้เอง'], a: 1, w: 'ตัวเลขต่างกันพันเท่าเมื่อหน่วยไม่ตรง จึงต้องใส่หน่วยทุกแถวและส่งค่าหน่วยเดียวกัน'}},
    {t: 'โค้ดอ่าน ตรวจ แล้วตัดสิน',
      say: ['มาดูโค้ดที่อ่านไฟล์เกณฑ์ ดูหน้าต่างโค้ดทางขวาบน แถบสีเหลืองจะเลื่อนตามบรรทัดที่ทำงาน',
        'โค้ดอ่านไฟล์เป็นไบต์ด้วย read_bytes แล้วแปลงเป็นข้อมูลด้วย json.loads',
        'จากไบต์ชุดเดียวกันนั้น โค้ดคำนวณ sha256 ซึ่งเป็นลายนิ้วมือของไฟล์ ถ้ามีใครแก้ไฟล์แม้แต่ตัวเดียว ค่านี้จะเปลี่ยนทันที ดูแถบล่างของหน้าต่างไฟล์ที่เปลี่ยนเป็นสีแดงเมื่อ 3.43 ถูกแก้เป็น 3.44',
        'ก่อนใช้ โค้ดตรวจไฟล์ทุก step ว่า low น้อยกว่า high และหน่วยเป็นหน่วยที่รู้จัก ถ้าไม่ผ่านก็หยุดเลย ไม่ทดสอบด้วยไฟล์ที่ผิด',
        'ฟังก์ชัน judge ตัดสินแบบผ่านเมื่ออยู่ในช่วง คือ low น้อยกว่าหรือเท่ากับค่า และค่าน้อยกว่าหรือเท่ากับ high ซึ่งเป็นแบบ GELE ที่รวมค่าที่ชนขอบ',
        'ตัวอย่างวัดได้ 3.302 โวลต์ โค้ดตัดสินว่า PASS พร้อมบอก rev B และค่า sha ดูบรรทัดใหม่ในจอ datalog ด้านล่างซ้าย',
        'ทำไมต้องเขียนแบบผ่านเมื่ออยู่ในช่วง ถ้ามิเตอร์อ่านค่าไม่ได้ ค่าจะเป็น nan ซึ่งเทียบกับอะไรก็ได้ผลเป็นเท็จ เงื่อนไขแบบนี้จึงให้ FAIL เอง ดูแถวบนในแผงด้านซ้าย',
        'แต่ถ้าเขียนกลับด้านว่าไม่ผ่านเมื่อต่ำกว่า low หรือสูงกว่า high ค่า nan จะหลุดเป็น PASS ดูแถวล่างที่ขึ้นคำว่าผิดสีแดง'],
      p: 'โค้ดอ่านไบต์ แปลง JSON คำนวณ `sha256` เป็นลายนิ้วมือไฟล์ แล้ว **ตรวจไฟล์ก่อนใช้** (low < high และหน่วยที่รู้จัก) เขียนเงื่อนไขแบบ **ผ่านเมื่ออยู่ในช่วง** ค่า `nan` จะตกเป็น FAIL เอง',
      kv: [['sha256', 'เปลี่ยนทันทีถ้ามีคนแก้แม้ตัวเดียว'], ['ตรวจไฟล์', 'low < high และหน่วยอยู่ใน V, A, degC'], ['judge', '`low <= v <= high` รวมค่าที่ชนขอบ'], ['nan', 'แบบในช่วงได้ FAIL แบบกลับด้านได้ PASS']],
      mis: ['เขียนเงื่อนไขกลับด้าน `not (v < low or v > high)` ค่า nan หลุดเป็น PASS'],
      q: {q: 'มิเตอร์อ่านค่าไม่ได้ v เป็น nan เงื่อนไข low <= v <= high ให้ผลอะไร', o: ['PASS', 'FAIL', 'โปรแกรมค้าง'], a: 1, w: 'การเทียบกับ nan ได้เท็จทุกครั้ง เงื่อนไขแบบผ่านเมื่ออยู่ในช่วงจึงได้ FAIL'}},
    {t: 'guard band และ rev',
      say: ['เกณฑ์ทดสอบไม่จำเป็นต้องเท่ากับสเปก ดูเส้นตัวเลขในแผงด้านซ้าย สเปกตัวอย่างคือ 3.15 ถึง 3.45 โวลต์ ซึ่งเป็นเส้นสีแดงสองเส้น',
        'มิเตอร์ทุกเครื่องคลาดได้ตามสเปกของรุ่น วิธีหนึ่งคือหดเกณฑ์เข้ามาจากสเปก เรียกว่า guard band ตัวอย่างนี้หดเข้ามาข้างละ 0.02 เกณฑ์ทดสอบจึงเป็น 3.17 ถึง 3.43 ดูแถบสีส้มที่ค่อย ๆ กว้างขึ้นทั้งสองข้าง',
        'ระยะที่หดขึ้นกับความไม่แน่นอนของการวัดและความเสี่ยง และต้องผ่านการอนุมัติสเปก ทวนเรื่องนี้ได้ที่เล่ม 1 หน้า 08 และ 22',
        'ควรเก็บไว้ด้วยว่าตัวเลขมาจากสเปกข้อไหน และหดเข้ามาเท่าไร',
        'ไฟล์เกณฑ์เก็บใน Git เหมือนโค้ด ทุกฉบับมีเลข rev และเหตุผลที่แก้ ดูเส้นเวลาที่มี rev A ตอนเริ่มใช้ rev B ตอนหด guard band และ rev C ตอนสเปกรุ่นใหม่',
        'โรงงานทั่วไปมักต้องมีคนอนุมัติก่อนใช้ฉบับใหม่ ให้ถามพี่ที่หน้างาน',
        'สุดท้าย ทุกแถวของ datalog ต้องบอกว่าตัดสินด้วยเกณฑ์ฉบับไหน ดูบรรทัดในจอ datalog ที่มี rev เท่ากับ B และ sha ต่อท้าย',
        'อย่าขยายเกณฑ์เพื่อให้ yield หรือสัดส่วนบอร์ดที่ผ่านดีขึ้นโดยไม่หาสาเหตุ และอย่าแก้ไฟล์บนสถานีตรง ๆ โดยไม่ขึ้น rev เพราะจะไม่มีใครรู้ว่าบอร์ดไหนตัดสินด้วยเลขอะไร'],
      p: 'guard band เป็นวิธีหนึ่ง **หดเกณฑ์เข้าจาก spec** ตามความไม่แน่นอนของการวัดและความเสี่ยง และต้องผ่านการอนุมัติสเปก ไฟล์เกณฑ์เก็บใน Git มีเลข **rev** และเหตุผลที่แก้ แล้วบันทึก rev ลง datalog **ทุกแถว**',
      photos: [{f: 'dmm.jpg', t: 'มิเตอร์ทุกเครื่องคลาดได้ตามสเปกของรุ่น จึงต้องมี guard band'}],
      kv: [['spec 3.15 ถึง 3.45', 'หดข้างละ 0.02 ได้เกณฑ์ 3.17 ถึง 3.43 (ตัวอย่าง)'], ['จดไว้', 'ตัวเลขมาจากสเปกข้อไหน หดเท่าไร'], ['rev', 'ทุกฉบับมีเลข rev และเหตุผลที่แก้'], ['datalog', 'ทุกแถวบอก rev ที่ใช้ตัดสิน']],
      mis: ['ขยายเกณฑ์ให้ yield ดีขึ้นโดยไม่หาสาเหตุ', 'แก้ไฟล์บนสถานีตรง ๆ ไม่ขึ้น rev ไม่มีใครรู้ว่าบอร์ดไหนตัดสินด้วยเลขอะไร', 'โรงงานทั่วไปมักต้องมีคนอนุมัติก่อนใช้ฉบับใหม่ **ถามพี่ที่หน้างาน**'],
      q: {q: 'spec 3.15 ถึง 3.45 V หด guard band ข้างละ 0.02 เกณฑ์ทดสอบคือเท่าไร', o: ['3.13 ถึง 3.47', '3.17 ถึง 3.43', '3.15 ถึง 3.45'], a: 1, w: 'guard band หดเกณฑ์เข้าจาก spec ทั้งสองข้าง 3.15 + 0.02 และ 3.45 - 0.02'}}
  ],
  draw(api) {
    I = api.iso(28, 740, 330);
    const {P, fy, fx, text, line, cbox, pts, ic} = I;
    const hl = (id, a) => `<polygon class="x10-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const at = (p, dx = 0, dy = 0) => { const [x, y] = P(...p); return [(x + dx).toFixed(1), (y + dy).toFixed(1)]; };
    let s = I.grid(-2, 11, 0, 9);
    // board on fixture
    s += cbox(.4, 3.6, 0, 6, 3.2, .45, '#8a929b') + cbox(.8, 3.9, .45, 5.2, 2.6, .08, '#1f6b3a');
    s += ic(3.6, 4.2, 1.5, 1.5, 'ASIC', {z: .53, pins: 6, quad: true}) + ic(1.4, 4.3, .9, .6, '3V3', {z: .53, pins: 3, fs: 7.5});
    { const [x, y] = at(TP); s += `<ellipse class="x10-tp" cx="${x}" cy="${y}" rx="5" ry="3"/><text class="x10-lb" x="${x}" y="${(+y + 18).toFixed(1)}" text-anchor="middle">TP 3V3</text>`; }
    s += text(3.4, 6.8, 0, 'บอร์ด (ตัวอย่าง)', 'x10-lb', 24);
    s += hl('x10hbrd', rect3(.7, 3.8, 6.1, 6.6, .55));
    // DMM
    s += cbox(6.2, .2, 0, 2, 1.1, 3.4, '#d63a2f') + fy(1.31, 6.38, 8.02, .25, 3.2, 'x10-dmf') + fy(1.32, 6.5, 7.9, 2.35, 3.05, 'x10-lcd');
    { const [x, y] = at([7.2, 1.32, 2.6]); s += `<text class="x10-lcdt" id="x10dv" x="${x}" y="${y}" text-anchor="middle">3.302</text>`; }
    { const [cx, cy] = at([7.2, 1.32, 1.45]); s += `<circle cx="${cx}" cy="${cy}" r="11" fill="#2b2f34"/><line x1="${cx}" y1="${cy}" x2="${(+cx - 8).toFixed(1)}" y2="${(+cy - 6).toFixed(1)}" stroke="#ddd" stroke-width="2.2"/>`; }
    s += text(7.2, .2, 3.4, 'มิเตอร์', 'x10-lb', -10);
    s += hl('x10hdmm', rect3(6.1, .1, 8.3, 1.4, 3.45));
    s += `<polyline class="x10-wr2 r" points="${[P(7.7, 1.32, .5), P(7.7, 2.2, .02), P(3.2, 3.3, .02), P(3.2, 5.2, .62)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    s += `<polyline class="x10-wr2 k" points="${[P(6.7, 1.32, .5), P(6.7, 2.4, .02), P(5.6, 3.3, .02), P(5.6, 6.2, .55)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    // station PC (tower + monitor) on the right
    s += cbox(9.2, 2.6, 0, 1.2, 2.4, 2.2, '#d5d8dc') + cbox(9.0, 5.6, 0, .25, 2.6, 2.0, '#2a2e33') + fx(9.25, 5.75, 8.05, .3, 1.85, 'x10-scr');
    for (let k = 0; k < 3; k++) s += line([9.26, 6.0, 1.6 - k * .35], [9.26, 6.9 + (k % 2) * .6, 1.6 - k * .35], 'x10-scrl');
    s += text(9.8, 8.4, 0, 'PC สถานี', 'x10-lb', 22);
    s += `<polyline class="x10-usb" points="${[P(8.2, .8, 2.0), P(9.2, .8, 1.6), P(9.8, 2.6, 1.2)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    const mp = [P(...TP), P(3.2, 3.3, .02), P(7.7, 2.2, .02), P(7.7, 1.32, .5), P(8.2, .8, 2.0), P(9.2, .8, 1.6), P(9.8, 2.6, 1.2)].map(p => p.map(v => +v.toFixed(1)));
    s += `<g id="x10mp" data-p='${JSON.stringify(mp)}'></g>`;
    for (let i = 0; i < 4; i++) s += `<circle class="x10-md" r="4.2" opacity="0"/>`;
    // flat windows
    s += '<g id="x10lf"></g><g id="x10sp"></g>';
    s += `<g id="x10cd">${cdDraw()}</g>`;
    s += `<rect class="x10-dlb" x="${DL.x}" y="${DL.y}" width="${DL.w}" height="${DL.h}" rx="6"/><text class="x10-dlt" x="${DL.x + 10}" y="${DL.y + 17}">datalog (ตัวอย่าง)</text>`;
    for (let i = 0; i < DL.n; i++) s += `<text class="x10-dl" id="x10dl${i}" x="${DL.x + 10}" y="${DL.y + 40 + i * DL.lh}"></text>`;
    const box = (id, R) => `<polygon class="x10-hl" id="${id}" points="${R.x - 3},${R.y - 3} ${R.x + R.w + 3},${R.y - 3} ${R.x + R.w + 3},${R.y + R.h + 3} ${R.x - 3},${R.y + R.h + 3}"/>`;
    s += box('x10hlf', LF) + box('x10hsp', SP) + box('x10hcd', CD) + box('x10hdl', DL);
    return s;
  },
  before(api, k) {
    api.chip(null); hp(api, []); M.flow = true; meas = 3.302;
    file = clone(BASE); ed = clone(BASE); view = k === 1 ? 'csv' : 'json'; hc = {n: 3, fixed: 0, sep: false}; jd = {v: '3.302', form: 'in'}; gb = {g: .02, v: 3.302, mv: false};
    lfRender(api); spSet(api, k); codeLine(api, -1); DLL = []; dlRender(api); frame(api, 0);
    if (k === 0) splitSync(api); if (k === 2) nanSync(api); if (k === 3) bandSync(api);
    dlB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) { await ambient(api); api.chip(null); },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x10hlf']); api.chip(LF.x + 140, LF.y + 136, 'ไฟล์เกณฑ์บนสถานี ก่อนเริ่มกะ'); fire(spin(api, 3000)); }
      if (i === 1) { hp(api, ['x10hcd']); api.chip(CD.x + 200, CD.y + 290, 'รันโค้ดตรวจไฟล์จากหน้า 10'); }
      if (i === 2) { hp(api, ['x10hlf', 'x10hdl']); api.chip(LF.x + 140, LF.y + 136, 'เทียบ sha กับฉบับที่อนุมัติ', 'may'); fire(spin(api, 3000)); }
      if (i === 3) { hp(api, []); api.chip(DL.x + 140, DL.y - 4, 'อ่านผลในจอ datalog แล้วตัดสิน'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ตรวจไฟล์เกณฑ์ก่อนใช้', run: 'สุ่มไฟล์',
    photos: [{f: 'dmm.jpg', t: 'ก่อนให้มิเตอร์วัดบอร์ดตัวแรกของกะ ต้องแน่ใจก่อนว่าไฟล์เกณฑ์บนสถานีเป็นฉบับที่อนุมัติ'}],
    say: ['ในห้องทดลองนี้ เรามาถึงสถานีก่อนเริ่มกะ และต้องแน่ใจว่าไฟล์เกณฑ์บนเครื่องใช้ได้',
      'กดสุ่มไฟล์ แล้วกดรันโค้ดตรวจไฟล์ ซึ่งตรวจแบบเดียวกับโค้ดในหน้า 10 คือ low ต้องน้อยกว่า high และหน่วยต้องเป็น V, A หรือ degC',
      'จากนั้นเทียบ sha ของไฟล์บนสถานีกับฉบับที่อนุมัติ ถ้าไม่ตรง แปลว่ามีคนแก้ไฟล์โดยไม่ขึ้น rev',
      'อ่านผลในจอ datalog แล้วเลือกว่าไฟล์นี้ใช้ได้ไหม'],
    enter(api) {
      api.chip(null); hp(api, []); M.flow = true; meas = 3.302;
      file = clone(BASE); view = 'json'; LB = {c: -1, ran: [], v: -1, busy: false, st: {}}; lfRender(api); spSet(api, 4); codeLine(api, -1); DLL = []; dlRender(api); frame(api, 0);
      LB = {c: -1, ran: [], v: -1, busy: false, st: {}};
      api.cardB('ฉบับที่อนุมัติ', 'ตัวอย่าง', `<div class="mes"><table><tbody><tr><td>ไฟล์</td><td><code>limits_PRODUCT_revB.json</code></td></tr><tr><td>rev</td><td>B</td></tr><tr><td>sha</td><td><code>${SHA_OK}</code> (12 ตัวแรก)</td></tr></tbody></table></div>`);
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); hp(api, []);
      LB = {c: Math.floor(Math.random() * CASES.length), ran: [], v: -1, busy: false, st: {}}; spSet(api, 4);
      file = CASES[LB.c].f(); view = 'json'; lfRender(api); codeLine(api, -1); DLL = []; dlPush(api, '# ไฟล์เกณฑ์บนสถานี ก่อนเริ่มกะ (ตัวอย่าง)', ''); dlRender(api);
      const r = api.q('#x10lf rect.x10-shab'); r?.setAttribute('class', 'x10-shab'); const t = api.q('#x10lf .x10-sha'); if (t) t.textContent = 'sha256 ของไฟล์นี้: ยังไม่ได้คำนวณ';
      labCard(api); api.side(labSide(api));
      hp(api, ['x10hlf']); await spin(api, 2000);
      api.chip(LF.x + 140, LF.y + 136, 'ตรวจไฟล์ด้วยปุ่มในการ์ดด้านล่าง');
    }
  }
});
}
