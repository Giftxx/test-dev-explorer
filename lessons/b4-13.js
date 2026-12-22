/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 13 SPI flash กับเครื่องเขียน flashrom
   Facts: TestBench/handbook/summary5/p13_spiflash.py (pins and ID from the Winbond W25Q128JV datasheet, commands from the flashrom manual)
   Real computation: Mbit → bytes, the 9Fh command shifted out bit by bit on DI with the 3-byte answer on DO,
   SHA-256 of two 16 MB reads (bit flips from a bad contact change the hash), program = old AND new (erase sets FF),
   sector and page counts for a 16 MB chip. */
{
const fmt = n => Math.floor(n).toLocaleString('en-US');
const hex2 = n => n.toString(16).toUpperCase().padStart(2, '0');
const bin8 = n => n.toString(2).padStart(8, '0');
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };

/* ---------- SHA-256 (plain JS, works offline and on file://) ---------- */
const KS = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
function sha256(data) {
  const n = data.length, tot = ((n + 9 + 63) >> 6) << 6, tail = new Uint8Array(tot - (n & ~63));
  tail.set(data.subarray(n & ~63)); tail[n & 63] = 0x80;
  const bits = n * 8, dv = new DataView(tail.buffer); dv.setUint32(tail.length - 4, bits >>> 0); dv.setUint32(tail.length - 8, Math.floor(bits / 4294967296));
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), W = new Uint32Array(64);
  const block = (b, o) => {
    for (let i = 0; i < 16; i++) W[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + W[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10)) + W[i - 16]) | 0; }
    let a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + KS[i] + W[i]) | 0;
      const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  };
  for (let o = 0; o + 64 <= (n & ~63); o += 64) block(data, o);
  for (let o = 0; o < tail.length; o += 64) block(tail, o);
  return [...H].map(v => v.toString(16).padStart(8, '0')).join('');
}
// sample 16 MB firmware image: first 2 MB filled with pseudo-random bytes, the rest erased (FF)
const SIZE = 16 * 1024 * 1024;
let IMG = null; const HC = {};
function image() { if (IMG) return IMG; IMG = new Uint8Array(SIZE).fill(0xff); let s = 0x13572468; for (let i = 0; i < 2 * 1024 * 1024; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; IMG[i] = s >>> 24; } return IMG; }
// a read through a bad contact: a few bits come back flipped (positions are sample values)
function readHash(flips) {
  const key = flips.join(','); if (HC[key]) return HC[key];
  const img = image(); flips.forEach(p => { img[p >> 3] ^= 1 << (p & 7); });
  const h = sha256(img); flips.forEach(p => { img[p >> 3] ^= 1 << (p & 7); });
  return (HC[key] = h);
}
const FLIPS = [[], [8 * 70123 + 3], [8 * 512 + 6, 8 * 1048577 + 1], [8 * 4096 + 2, 8 * 99999 + 5, 8 * 2000000]];

/* ---------- chip data from the page ---------- */
const PINS = [null,
  {n: '/CS', w: 'ต่ำ = เลือกชิป', c: 'b'}, {n: 'DO', w: 'ข้อมูลออกจากชิป', c: 'b'}, {n: '/WP', w: 'กันเขียน', c: 'r'}, {n: 'GND', w: 'กราวด์', c: ''},
  {n: 'DI', w: 'ข้อมูลเข้าชิป', c: 'b'}, {n: 'CLK', w: 'สัญญาณนาฬิกา', c: 'b'}, {n: '/HOLD', w: 'พักชั่วคราว', c: ''}, {n: 'VCC', w: 'ไฟเลี้ยง', c: 'r'}];
const CHIPS = {jv: {n: 'W25Q128JV', v: '2.7–3.6 V', mbit: 128}, jw: {n: 'W25Q128JW', v: '1.8 V', mbit: 128}};
const IDS = {iq: [0xEF, 0x40, 0x18], im: [0xEF, 0x70, 0x18]};

/* ---------- state ---------- */
let I, pin = 1, chip = 'jv', mbit = 128, idv = 'iq', bad = 0, OLD = 0x5A, NEW = 0xA5, ers = true, clipOn = true, clipRev = false;
const LB = {rev: false, volt: '3.3', esd: true, contact: true, backup: true, nflag: false, res: null, busy: false};
let EP = 0, wmode = false;

/* ---------- geometry ---------- */
const CX0 = 5.2, CY0 = 2.8, CW = 2.4, CD = 3.4, CZ = .3, PL = .42;
const pinPos = k => { const i = k <= 4 ? k - 1 : 8 - k, y = CY0 + CD * (i + .5) / 4; return k <= 4 ? [CX0 - PL / 2, y, CZ + .06] : [CX0 + CW + PL / 2, y, CZ + .06]; };
const CLIPTOP = [CX0 + CW / 2, CY0 + CD / 2, 2.45];
const RIB = () => [CLIPTOP, [CX0 + CW / 2, -1.2, 2.2], [-2.2, -1.2, 1.4], [-3.4, 1, .62]];
const SX = 678, SY = 64, SW = 344, R = SW - 14;
let USB = [], LANES = [], TR = [];

/* ---------- motion: bits on the four SPI wires and on USB ---------- */
let POOL = [], FL = [], T = 0;
const plen = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function ptAt(pts, t) { let d = t * plen(pts); for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d <= s || i === pts.length - 1) { const k = s ? Math.min(1, d / s) : 1; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; } d -= s; } return pts[0]; }
// lane: 0 /CS, 1 CLK, 2 DI, 3 DO (to programmer), 4 USB; bits: string of 0/1 to show
const flow = (lane, n, o = {}) => { const pp = lane === 4 ? USB : lane >= 5 ? TR[lane - 5] : LANES[lane], back = lane === 3 || lane === 6; const p = back ? pp : pp.slice().reverse(); return {pp: p, n, sp: (o.px || 90) / plen(p), c: o.c || ['b', 'k', 'y', 'g', 'u'][lane], bits: o.bits || '', bad: o.bad}; };
function tick(api, dt) {
  T += dt / 1000; let u = 0;
  for (const f of FL) for (let m = 0; m < f.n; m++) {
    const el = POOL[u++]; if (!el) break;
    const t = (T * f.sp + m / f.n) % 1, b = f.bits ? f.bits[(m + Math.floor(T * f.sp)) % f.bits.length] : '';
    const flip = f.bad && f.bad(m);
    const cl = 'x13-bit ' + f.c + (flip ? ' bad' : ''), tt = flip ? (b === '1' ? '0' : '1') : b;
    if (el._c !== cl) { el.setAttribute('class', cl); el._c = cl; } if (el._t !== tt) { el.querySelector('text').textContent = tt; el._t = tt; }
    if (el.style.opacity !== '1') el.style.opacity = 1; api.at(el, ptAt(f.pp, t));
  }
  for (; u < POOL.length; u++) if (POOL[u].style.opacity !== '0') POOL[u].style.opacity = 0;
  const led = api.q('#x13-act'); if (led) led.classList.toggle('on', FL.length > 0 && Math.sin(T * 18) > 0);
}
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; tick(api, d); }); } while (talking()); }
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; tick(api, d); }); }
function stopFlows() { FL = []; POOL.forEach(e => { e.style.opacity = 0; }); }
// the chip talking to the board over its own traces (pins 1 /CS, 2 DO, 5 DI, 6 CLK)
const boardFlows = () => [flow(5, 2, {bits: '0', px: 40, c: 'b'}), flow(6, 4, {bits: '1101', px: 70, c: 'g'}), flow(7, 4, {bits: '0110', px: 70, c: 'y'}), flow(8, 6, {bits: '10', px: 100, c: 'k'})];
const spiFlows = (o = {}) => [flow(1, 7, {bits: '1010101', px: 120}), flow(2, 4, {bits: o.di || '10011111', px: 80}), flow(3, 4, {bits: o.do || '11101111', px: 80, bad: o.bad}), flow(0, 2, {bits: '0', px: 50}), flow(4, 5, {bits: '10110', px: 150})];

/* ---------- scene helpers ---------- */
const hl = (api, ids) => api.qa('.x13-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipS = (api, t, c) => { api.chip(668, 390, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); ch.setAttribute('transform', `translate(${Math.max(4, Math.min(1036 - w, 850 - w / 2)).toFixed(1)},376)`); };
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); if (w && x + dx + w > 656) ch.setAttribute('transform', `translate(${Math.max(4, 656 - w).toFixed(1)},${(y + dy - 14).toFixed(1)})`); };
const tx = (x, y, s, c = '', a = 'start') => `<text class="x13-st ${c}" x="${x}" y="${y}" text-anchor="${a}">${TDX.api.esc(s)}</text>`;
function scr(api, html, title) { api.q('#x13-scr').innerHTML = html; if (title) api.q('#x13-ttl').textContent = title; }
function pinMark(api, k) { api.qa('.x13-pinhl').forEach(e => e.classList.toggle('on', +e.dataset.k === k)); const l = api.q('#x13-pinlab'); if (!k) { l.style.opacity = 0; return; } const [x, y] = I.P(...pinPos(k)), left = k <= 4; l.querySelector('text').textContent = `ขา ${k}  ${PINS[k].n}`; l.setAttribute('transform', `translate(${(x + (left ? -96 : 18)).toFixed(1)},${(y + (left ? -8 : 10)).toFixed(1)})`); l.style.opacity = 1; }
async function clip(api, on, rev = false) {
  clipOn = on; clipRev = rev; const g = api.q('#x13-clip');
  api.q('#x13-c1a').style.opacity = rev ? 0 : 1; api.q('#x13-c1b').style.opacity = rev ? 1 : 0;
  const from = +(g.dataset.lift || 0), to = on ? 0 : -60;
  await api.tween(600, (e) => { const v = from + (to - from) * e; g.dataset.lift = v; g.setAttribute('transform', `translate(0,${v.toFixed(1)})`); api.q('#x13-rib').style.opacity = on ? Math.max(.25, e) : 1 - e * .75; });
}
const setVolt = (api, v) => { api.q('#x13-volt').textContent = v === '5' ? 'ขาออกเกือบ 5 V' : v === '1.8' ? 'ตั้ง 1.8 V' : 'ตั้ง 3.3 V'; api.q('#x13-voltb').setAttribute('class', 'x13-voltb ' + (v === '5' ? 'bad' : '')); };
const strap = (api, on) => { api.q('#x13-esd').style.opacity = on ? 1 : 0; };

/* ---------- screens ---------- */
function scrPins(api) {
  let s = tx(10, 20, `${CHIPS[chip].n}  มองจากด้านบน`, 'm s');
  s += `<rect class="x13-pk" x="120" y="34" width="90" height="128" rx="4"/><circle class="x13-dot" cx="134" cy="48" r="5"/>`;
  for (let k = 1; k <= 8; k++) {
    const left = k <= 4, i = left ? k - 1 : 8 - k, y = 52 + i * 30, on = k === pin;
    s += `<rect class="x13-lead ${on ? 'on' : ''}" x="${left ? 104 : 210}" y="${y - 7}" width="16" height="12" rx="1"/>`;
    s += tx(left ? 98 : 232, y + 4, String(k), 'm s', left ? 'end' : 'start');
    s += tx(left ? 74 : 252, y + 4, PINS[k].n, (on ? 'y' : 'w') + ' s', left ? 'end' : 'start');
  }
  s += tx(10, 196, `ขา ${pin} ${PINS[pin].n}: ${PINS[pin].w}`, 'y');
  s += tx(10, 222, `${mbit} Mbit ÷ 8 = ${mbit / 8} MB`, 'w') + tx(10, 246, `= ${fmt(mbit / 8 * 1048576)} ไบต์`, 'g') + tx(10, 270, `ไฟเลี้ยง ${CHIPS[chip].v}`, 'r');
  scr(api, s, 'datasheet: ขาของชิป');
}
function jedecBits() { const b = IDS[idv]; return {di: bin8(0x9f), do: b.map(bin8).join('')}; }
function scrJedec(api, cur = -1) {
  const b = IDS[idv], X0 = 46, BW = (R - X0) / 32;
  let s = tx(10, 18, `ส่ง 9Fh แล้วอ่านตอบ 3 ไบต์`, 'm s');
  const rows = [['/CS', 40], ['CLK', 76], ['DI', 120], ['DO', 164]];
  rows.forEach(([n, y]) => { s += tx(6, y + 4, n, 'w s'); });
  // /CS low for the whole transfer
  s += `<polyline class="x13-wv b" points="${X0 - 8},${30} ${X0 - 2},${30} ${X0 - 2},${48} ${X0 + 32 * BW},${48}"/>`;
  let clk = `${X0},86`; for (let i = 0; i < 32; i++) { const x = X0 + i * BW; clk += ` ${x.toFixed(1)},86 ${x.toFixed(1)},68 ${(x + BW / 2).toFixed(1)},68 ${(x + BW / 2).toFixed(1)},86`; }
  s += `<polyline class="x13-wv k" points="${clk}"/>`;
  const wave = (bits, y, from, c) => { let p = ''; for (let i = 0; i < bits.length; i++) { const x = X0 + (from + i) * BW, v = bits[i] === '1' ? y - 10 : y + 8; p += ` ${x.toFixed(1)},${v} ${(x + BW).toFixed(1)},${v}`; } return `<polyline class="x13-wv ${c}" points="${p}"/>`; };
  const di = bin8(0x9f), dout = b.map(bin8).join('');
  s += wave(di, 120, 0, 'y') + wave(dout, 164, 8, 'g');
  s += tx(X0 + 4 * BW, 104, '9F', 'y s', 'middle');
  b.forEach((v, i) => { s += tx(X0 + (8 + i * 8 + 4) * BW, 192, hex2(v), 'g', 'middle'); });
  s += tx(X0 + 12 * BW, 212, 'ผู้ผลิต', 'm s', 'middle') + tx(X0 + 20 * BW, 212, 'ชนิด', 'm s', 'middle') + tx(X0 + 28 * BW, 212, 'ความจุ', 'm s', 'middle');
  if (cur >= 0) s += `<rect class="x13-cur" x="${(X0 + cur * BW).toFixed(1)}" y="26" width="${BW.toFixed(1)}" height="176"/>` + tx(10, 236, cur < 8 ? `CLK ${cur + 1}: DI = ${di[cur]}` : `CLK ${cur + 1}: DO = ${dout[cur - 8]}`, 'w s');
  s += tx(10, 262, `${b.map(hex2).join(' ')} = W25Q128JV-${idv === 'iq' ? 'IQ' : 'IM'}`, 'y');
  scr(api, s, 'JEDEC ID (คำสั่ง 9Fh)');
}
const TERM = [];
function term(api, lines, title) {
  let s = ''; const show = lines.slice(-12);
  show.forEach((l, i) => { const t = l.t.length > 46 ? l.t.slice(0, 45) + '…' : l.t; s += tx(8, 20 + i * 21, t, (l.c || 'w') + ' s'); });
  scr(api, s, title || 'terminal: flashrom');
}
function scrByte(api) {
  const after = ers ? 0xff : OLD, res = after & NEW;
  const row = (y, name, v, c) => { let s = tx(8, y + 16, name, 'm s'); for (let i = 0; i < 8; i++) { const b = (v >> (7 - i)) & 1; s += `<rect class="x13-cell ${b ? 'one' : 'zero'}" x="${96 + i * 26}" y="${y}" width="22" height="22" rx="2"/>` + tx(107 + i * 26, y + 16, String(b), 'k', 'middle'); } return s + tx(R, y + 16, hex2(v), c, 'end'); };
  let s = row(12, 'ของเดิม', OLD, 'w') + row(48, ers ? 'erase แล้ว' : 'ไม่ erase', after, ers ? 'g' : 'r') + row(84, 'เขียน', NEW, 'y') + row(120, 'ผลในชิป', res, res === NEW ? 'g' : 'r');
  s += tx(8, 172, res === NEW ? 'verify ตรงกับไฟล์' : `verify ไม่ตรง: ได้ ${hex2(res)} ไม่ใช่ ${hex2(NEW)}`, res === NEW ? 'g' : 'r');
  s += tx(8, 204, `16 MB ÷ 4 KB = ${fmt(SIZE / 4096)} sector`, 'w s') + tx(8, 226, `16 MB ÷ 256 B = ${fmt(SIZE / 256)} page`, 'w s') + tx(8, 252, 'เขียนได้แค่ 1 → 0', 'y s');
  scr(api, s, 'erase แล้วค่อย program');
}

/* ---------- cards ---------- */
const btns = (attr, list, cur, lab = v => v) => list.map(v => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${lab(v)}</button>`).join('');
function cardPins(api) {
  api.cardA('ขาของ SPI flash', 'กดขาเพื่อดูหน้าที่', `<div class="x13-pins">${btns('k', [1, 2, 3, 4, 5, 6, 7, 8], pin, k => `<i>${k}</i>${PINS[k].n}`)}</div>
   <div class="defs" style="padding-top:2px">${btns('c', ['jv', 'jw'], chip, c => CHIPS[c].n)}</div>
   <label class="x13-sl">ความจุตาม datasheet (Mbit) <input id="x13-mb" type="number" min="1" max="2048" value="${mbit}" inputmode="numeric"></label>
   <div class="x13-big">${+(mbit / 8).toFixed(3)} MB <small>${mbit} Mbit ÷ 8 = ${+(mbit / 8).toFixed(3)} MB = ${fmt(mbit / 8 * 1048576)} ไบต์</small></div>
   <p class="defnote">ขา ${pin} <b>${PINS[pin].n}</b>: ${PINS[pin].w} · ${CHIPS[chip].n} ใช้ไฟเลี้ยง <b>${CHIPS[chip].v}</b> ดู datasheet ของรุ่นที่อยู่บนบอร์ดทุกครั้ง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k],[data-c]'); if (!b) return; if (b.dataset.k) { pin = +b.dataset.k; pinMark(api, pin); } else chip = b.dataset.c; cardPins(api); scrPins(api); api.q('#x13-mk').textContent = CHIPS[chip].n.slice(1); };
  api.A.onchange = e => { if (e.target.id !== 'x13-mb') return; mbit = Math.max(1, Math.min(2048, Math.round(+e.target.value || 128))); cardPins(api); scrPins(api); };
}
function cardJedec(api) {
  const b = IDS[idv], cap = b[2];
  api.cardA('อ่าน JEDEC ID', 'เลือกรุ่นย่อยของชิป', `<div class="defs">${btns('i', ['iq', 'im'], idv, v => 'W25Q128JV-' + v.toUpperCase())}</div>
   <div class="mes"><table><thead><tr><th>ไบต์</th><th>ค่า</th><th>ความหมาย</th></tr></thead><tbody>
   <tr><td>1</td><td><code>${hex2(b[0])}</code></td><td>ผู้ผลิต (Winbond)</td></tr><tr><td>2</td><td><code>${hex2(b[1])}</code></td><td>ชนิด (memory type)</td></tr><tr><td>3</td><td><code>${hex2(b[2])}</code></td><td>ความจุ: 2<sup>${cap}</sup> = ${fmt(2 ** cap)} ไบต์</td></tr></tbody></table></div>
   <p class="defnote">คำสั่ง <code>9F</code> = <code>${bin8(0x9f)}</code> เลื่อนออกทาง DI ทีละบิตตามจังหวะ CLK แล้วชิปตอบ ${b.length * 8} บิตทาง DO flashrom เทียบเลขนี้กับรายชื่อชิปจึงรู้ว่าเป็นรุ่นอะไร</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-i]'); if (!x) return; idv = x.dataset.i; cardJedec(api); scrJedec(api); FL = spiFlows(jedecBits()); };
}
function cardRead(api) {
  const h1 = readHash(FLIPS[0]), h2 = readHash(FLIPS[bad]), same = h1 === h2;
  api.cardA('อ่านสำรองสองรอบ', 'เลือกสภาพการหนีบคลิป', `<div class="defs">${btns('b', [0, 1, 2, 3], bad, v => ['คลิปแน่น สายสั้น', 'คลิปหลวม', 'สายยาว', 'ความเร็ว SPI สูงเกิน'][v])}</div>
   <pre class="x13-pre">$ sha256sum old1.bin old2.bin
${h1.slice(0, 24)}…  old1.bin
<span class="${same ? 'x13-ok' : 'x13-err'}">${h2.slice(0, 24)}…</span>  old2.bin</pre>
   <p class="defnote">${same ? api.res('สองรอบตรงกัน เก็บ old1.bin ไว้เป็นของเดิม', 'ok') : api.res(`ต่างกัน: มี ${FLIPS[bad].length} บิตที่อ่านเพี้ยน`, 'bad') + ' ยังไม่ต้องเขียนอะไร กดคลิปใหม่ เช็กขา 1 ลดความยาวสาย ลดความเร็ว แล้วอ่านใหม่'} (SHA-256 คำนวณจริงจากไฟล์ตัวอย่าง 16 MB)</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-b]'); if (!x) return; bad = +x.dataset.b; cardRead(api); readTerm(api); FL = spiFlows({bad: bad ? m => m % 2 === 0 : null}); api.q('#x13-ribl').classList.toggle('long', bad === 2); };
}
function readTerm(api) {
  const h1 = readHash(FLIPS[0]), h2 = readHash(FLIPS[bad]);
  term(api, [{t: '$ flashrom -p ch341a_spi', c: 'w'}, {t: 'Found Winbond flash chip "W25Q128.V"', c: 'b'}, {t: '  (16384 kB, SPI) on ch341a_spi.', c: 'b'}, {t: '$ flashrom -p ch341a_spi -r old1.bin'}, {t: '$ flashrom -p ch341a_spi -r old2.bin'}, {t: '$ sha256sum old1.bin old2.bin'}, {t: h1.slice(0, 32) + '…', c: 'g'}, {t: h2.slice(0, 32) + '…', c: h1 === h2 ? 'g' : 'r'}, {t: h1 === h2 ? 'สองรอบตรงกัน' : 'ไม่ตรงกัน: ยังห้ามเขียน', c: h1 === h2 ? 'g' : 'r'}], 'terminal: สำรองของเดิม');
}
function cardByte(api) {
  const after = ers ? 0xff : OLD, res = after & NEW;
  api.cardA('erase แล้วค่อย program', 'แก้ค่าเป็นเลขฐานสิบหก 2 หลัก', `<div class="x13-form">
   <label>ไบต์เดิมในชิป<input id="x13-old" value="${hex2(OLD)}" maxlength="2" autocomplete="off"></label>
   <label>ไบต์ในไฟล์ใหม่<input id="x13-new" value="${hex2(NEW)}" maxlength="2" autocomplete="off"></label></div>
   <div class="defs" style="padding-top:4px"><button id="x13-ers" aria-pressed="${ers}">${ers ? 'erase sector 4 KB ก่อนเขียน' : 'เขียนทับโดยไม่ erase'}</button></div>
   <div class="x13-big">${hex2(after)} AND ${hex2(NEW)} = ${hex2(res)}</div>
   <p class="defnote">${res === NEW ? api.res('ได้ค่าตรงกับไฟล์', 'ok') : api.res('ค่าในชิปไม่ตรงกับไฟล์ verify จะไม่ผ่าน', 'bad')} บิตเปลี่ยนจาก 1 เป็น 0 ได้อย่างเดียว ถ้าจะให้กลับเป็น 1 ต้อง erase ทั้ง sector <code>flashrom -w</code> ลบให้เองก่อนเขียน</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x13-old' && id !== 'x13-new') return; const v = e.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 2); if (v.length < 1) return; const n = parseInt(v, 16); if (id === 'x13-old') OLD = n; else NEW = n; const pos = e.target.selectionStart; cardByte(api); scrByte(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { if (e.target.closest('#x13-ers')) { ers = !ers; cardByte(api); scrByte(api); } };
}
const CARDS = [cardPins, cardJedec, cardRead, cardByte];

/* ---------- animated sequences ---------- */
async function jedecRun(api, ep) {
  const {di, do: dout} = jedecBits();
  do {
    for (let c = 0; c < 32 && ep === EP; c++) { scrJedec(api, c); FL = c < 8 ? [flow(1, 6, {bits: '1010', px: 140}), flow(2, 3, {bits: di.slice(c) + di.slice(0, c), px: 90}), flow(0, 2, {bits: '0', px: 50})] : [flow(1, 6, {bits: '1010', px: 140}), flow(3, 3, {bits: dout.slice(c - 8, c - 5) || dout.slice(-3), px: 90}), flow(0, 2, {bits: '0', px: 50}), flow(4, 3, {bits: dout.slice(0, 8), px: 150})]; await runFor(api, 260); }
    if (ep !== EP) return;
    await runFor(api, 900);
  } while (talking() && ep === EP);
}
async function writeRun(api, ep) {
  do {
    if (!wmode) { await runFor(api, 800); continue; }
    const L = [{t: '$ flashrom -p ch341a_spi -w new.bin'}, {t: 'Found Winbond flash chip "W25Q128.V"', c: 'b'}];
    term(api, L, 'terminal: เขียนเฟิร์มแวร์ใหม่'); FL = spiFlows({di: bin8(NEW)}); await runFor(api, 1400); if (ep !== EP) return;
    L.push({t: 'Erasing and writing flash chip...', c: 'y'}); term(api, L); await runFor(api, 1800); if (ep !== EP) return;
    L.push({t: 'Erase/write done.', c: 'g'}, {t: 'Verifying flash... VERIFIED.', c: 'g'}, {t: '(ข้อความตัวอย่าง ต่างกันตามเวอร์ชัน)', c: 'm'}); term(api, L); await runFor(api, 2000);
  } while (talking() && ep === EP);
}

/* ---------- cues ---------- */
const CUES = [
  [a => { hl(a, ['x13-hchip']); chipP(a, [CX0 + CW, CY0, .8], 20, -30, 'SPI flash: ไฟดับข้อมูลยังอยู่'); },
   a => { hl(a, ['x13-hchip']); chipP(a, [CX0 + CW, CY0, .8], 20, -30, 'เก็บ BIOS, bootloader, เฟิร์มแวร์ BMC'); },
   a => { hl(a, []); pin = 1; pinMark(a, 1); cardPins(a); scrPins(a); chipP(a, pinPos(1), -60, -40, 'จุดกลม = ขา 1'); },
   a => { pin = 6; pinMark(a, 6); cardPins(a); scrPins(a); chipS(a, 'SPI 4 เส้น: /CS CLK DI DO'); FL = boardFlows(); },
   a => { pin = 8; pinMark(a, 8); cardPins(a); scrPins(a); chipS(a, 'ขา 8 VCC และขา 4 GND', 'may'); },
   a => { pin = 1; pinMark(a, 1); mbit = 128; chip = 'jv'; cardPins(a); scrPins(a); chipS(a, '128 Mbit ÷ 8 = 16 MB'); },
   a => { chip = 'jw'; cardPins(a); scrPins(a); a.q('#x13-mk').textContent = '25Q128JW'; chipS(a, 'W25Q128JW ใช้ 1.8 V', 'bad'); },
   a => { chip = 'jv'; cardPins(a); scrPins(a); a.q('#x13-mk').textContent = '25Q128JV'; hl(a, ['x13-hscr']); chipS(a, 'ดู datasheet ทุกครั้ง'); }],
  [a => { hl(a, ['x13-hscr']); chipS(a, 'ส่ง 9Fh ชิปตอบ 3 ไบต์'); },
   a => { hl(a, ['x13-hprog']); chipS(a, '/CS ต่ำ = เลือกชิปนี้'); },
   a => { hl(a, ['x13-hscr']); chipS(a, '9F = 1001 1111 ออกทาง DI ทีละบิต'); },
   a => { chipS(a, 'ตอบทาง DO: EF 40 18'); },
   a => { idv = 'iq'; cardJedec(a); chipS(a, 'EF = ผู้ผลิต Winbond'); },
   a => { chipS(a, '18 = ความจุ 2^24 ไบต์ = 16 MB'); },
   a => { idv = 'im'; cardJedec(a); chipS(a, 'รุ่น -IM ตอบ EF 70 18', 'may'); },
   a => { idv = 'iq'; cardJedec(a); hl(a, ['x13-hpc']); chipS(a, 'flashrom เทียบ ID กับรายชื่อชิป'); }],
  [a => { hl(a, ['x13-hpc', 'x13-hprog']); chipS(a, 'PC → USB → CH341A → คลิป → ชิป'); },
   a => { hl(a, ['x13-hclip']); fire(clip(a, false).then(() => clip(a, true))); chipP(a, CLIPTOP, 30, -40, 'คลิป SOIC-8 หนีบขาโดยไม่ต้องบัดกรี'); },
   a => { hl(a, ['x13-hclip']); chipP(a, CLIPTOP, 30, -40, 'ขา 1 ของคลิป = ขา 1 ของชิป', 'bad'); },
   a => { hl(a, ['x13-hprog']); setVolt(a, '5'); chipP(a, [-5, 1, .6], -40, 96, 'CH341A บอร์ดดำบางรุ่น ขาออกเกือบ 5 V', 'bad'); },
   a => { setVolt(a, '3.3'); hl(a, ['x13-hscr']); bad = 0; cardRead(a); readTerm(a); chipS(a, 'อ่านสำรองสองรอบ แล้ว sha256sum'); },
   a => { bad = 1; cardRead(a); readTerm(a); FL = spiFlows({bad: m => m % 2 === 0}); chipS(a, 'checksum ต่างกัน = สัญญาณไม่นิ่ง', 'bad'); },
   a => { bad = 0; cardRead(a); readTerm(a); FL = spiFlows(); hl(a, ['x13-hclip']); chipS(a, 'กดคลิปใหม่ สายสั้น ลดความเร็ว'); },
   a => { hl(a, ['x13-hprog']); chipS(a, 'ไม่จ่าย VCC จากเครื่องเขียน: ถามพี่ที่หน้างาน', 'may'); }],
  [a => { hl(a, ['x13-hscr']); ers = true; OLD = 0x5A; NEW = 0xA5; cardByte(a); scrByte(a); chipS(a, 'erase: ทุกบิตกลับเป็น 1 (FF)'); },
   a => { chipS(a, 'program: เขียนได้แค่ 1 → 0'); },
   a => { ers = false; cardByte(a); scrByte(a); chipS(a, 'ไม่ erase: 5A AND A5 = 00', 'bad'); },
   a => { ers = true; cardByte(a); scrByte(a); chipS(a, 'erase ทีละ 4 KB, 32 KB, 64 KB หรือทั้งชิป'); },
   a => { chipS(a, 'เขียนทีละหน้า 256 ไบต์'); },
   a => { hl(a, ['x13-hpc']); wmode = true; chipS(a, 'flashrom -w: erase + เขียน + verify'); },
   a => { chipS(a, 'อย่าใส่ -n (ข้าม verify)', 'bad'); },
   a => { chipS(a, 'เห็น VERIFIED แล้วเช็กเวอร์ชันไฟล์ด้วย', 'may'); }]
];

/* ---------- lab ---------- */
function labOutcome() {
  if (LB.rev) return {k: 'rev', cls: 'bad', at: 0, h: 'หนีบคลิปกลับด้าน', p: 'ขา 1 ของคลิปไม่ตรงกับจุดกลมบนชิป ไฟเลี้ยงจึงเข้าผิดขา ชิปอาจเสีย ต้องถอดคลิปแล้วหนีบใหม่ให้ขา 1 ตรงกัน'};
  if (LB.volt === '5') return {k: 'volt', cls: 'bad', at: 0, h: 'ใช้บอร์ดที่ขาออกเกือบ 5 V', p: 'ชิปบนบอร์ดนี้เป็นรุ่น 3.3 V ขาออกเกือบ 5 V ของ CH341A บอร์ดดำบางรุ่นอาจทำให้ชิปเสีย ต้องเช็กแรงดันขาออกก่อนหนีบ'};
  if (!LB.backup) return {k: 'nobak', cls: 'bad', at: 2, h: 'เขียนก่อนสำรองของเดิม', p: 'ถ้าไฟล์ใหม่ใช้ไม่ได้หรือเขียนพังกลางทาง จะไม่มีไฟล์เดิมให้ย้อนกลับ ต้องอ่านสำรองสองรอบให้ checksum ตรงกันก่อนเขียนทุกครั้ง'};
  if (!LB.contact) return {k: 'loose', cls: 'may', at: 1, h: 'อ่านสองรอบได้ checksum ไม่เท่ากัน', p: 'สัญญาณไม่นิ่ง จึงหยุดก่อนเขียน ซึ่งถูกต้องแล้ว กดคลิปใหม่ เช็กขา 1 ลดความยาวสาย ลดความเร็ว แล้วอ่านใหม่จนสองรอบตรงกัน'};
  if (LB.nflag) return {k: 'n', cls: 'bad', at: 3, h: 'ใส่ -n จึงไม่มีการ verify', p: 'flashrom เขียนเสร็จแต่ไม่ได้อ่านกลับมาเทียบ จึงไม่รู้ว่าข้อมูลในชิปตรงกับไฟล์หรือเปล่า ต้องเอา -n ออก หรือสั่ง -v new.bin ซ้ำ'};
  return {k: 'ok', cls: 'ok', at: 4, h: 'VERIFIED', p: 'หาชิปเจอ สำรองสองรอบตรงกัน เขียนแล้ว verify ผ่าน ขั้นต่อไปคือเช็กว่าไฟล์ที่เขียนเป็นเวอร์ชันที่ถูก'};
}
function labCard(api) {
  const tg = (id, on, a, b) => `<button data-t="${id}" aria-pressed="${on}">${on ? a : b}</button>`;
  api.cardA('เขียนเฟิร์มแวร์ลงชิปบนบอร์ด', 'ชิปบนบอร์ดเป็น W25Q128JV (3.3 V)', `<div class="defs x13-tg">
   ${tg('rev', !LB.rev, 'ขา 1 คลิปตรงจุดกลม', 'หนีบคลิปกลับด้าน')}
   ${tg('volt', LB.volt !== '5', 'เครื่องเขียนตั้ง 3.3 V', 'บอร์ดดำ ขาออกเกือบ 5 V')}
   ${tg('esd', LB.esd, 'ใส่สายรัดข้อมือ ESD', 'ไม่ใส่สายรัดข้อมือ')}
   ${tg('contact', LB.contact, 'คลิปแน่น สายสั้น', 'คลิปหลวม')}
   ${tg('backup', LB.backup, 'อ่านสำรองสองรอบก่อน', 'ข้ามการสำรอง')}
   ${tg('nflag', !LB.nflag, 'flashrom -w new.bin', 'flashrom -w new.bin -n')}</div>
   <p class="defnote">กดปุ่มเพื่อสลับแต่ละข้อ แล้วกด <b>เริ่มเขียน</b></p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
    if (t === 'volt') LB.volt = LB.volt === '5' ? '3.3' : '5'; else LB[t] = !LB[t];
    LB.res = null; labCard(api); labScene(api); api.side(labSide());
  };
}
function labScene(api) { setVolt(api, LB.volt); strap(api, LB.esd); api.q('#x13-c1a').style.opacity = LB.rev ? 0 : 1; api.q('#x13-c1b').style.opacity = LB.rev ? 1 : 0; }
function labSide() {
  const o = LB.res;
  if (!o) return `<div class="blk stepc"><h3><i>1</i>เขียนตามลำดับของหน้า 13</h3><p>หาชิป อ่านสำรองสองรอบ เทียบ checksum เขียนด้วย <code>-w</code> แล้วให้ flashrom verify สลับแต่ละข้อในการ์ดเพื่อดูว่าข้อที่พลาดทำให้เกิดอะไร</p></div>`;
  const warn = !LB.esd ? `<div class="blk miss"><h4>ยังมีเรื่องค้าง</h4><ul><li>จับชิปหรือบอร์ดโดยไม่ใส่สายรัดข้อมือ ESD ซึ่งเป็นข้อที่พลาดกันบ่อย ใส่สายรัดข้อมือก่อนจับชิปหรือบอร์ดทุกครั้ง</li></ul></div>` : '';
  return `<div class="blk stepc"><h3><i>${o.cls === 'ok' ? '✓' : '!'}</i>${o.h}</h3><p>${o.p}</p></div>${warn}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-13',
  title: 'SPI flash กับ flashrom',
  sub: 'BIOS และเฟิร์มแวร์ของบอร์ดอยู่ในชิป 8 ขาตัวเล็ก ๆ ถ้าบอร์ดบูตไม่ขึ้น เราต้องอ่านและเขียนชิปนี้จากภายนอก **หาชิปก่อน อ่านสำรองสองรอบให้ตรงกัน แล้วค่อยเขียน**',
  cap: 'PC สั่ง flashrom ผ่าน CH341A และคลิป SOIC-8 ที่หนีบชิปบนบอร์ด ค่าบนจอเป็นตัวอย่าง',
  alt: 'บอร์ดที่มีชิป SPI flash คลิป SOIC-8 เครื่องเขียน CH341A และ PC',
  view: [1040, 470],
  css: `
#scene .x13-pcb{stroke:#0f3d22;stroke-width:1}
#scene .x13-silk{font:600 11px var(--mono);fill:#e8f2e8}
#scene .x13-tr{fill:none;stroke:#2f8a52;stroke-width:2;stroke-linecap:round}
#scene .x13-pinhl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .2s}#scene .x13-pinhl.on{opacity:1}
#scene .x13-plab rect{fill:#fffbe8;stroke:#c27a00;stroke-width:1.2}#scene .x13-plab text{font:700 12px var(--mono);fill:#5a3d00}
#scene .x13-rib{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
#scene .x13-rib.l0{stroke:#2e6fd8}#scene .x13-rib.l1{stroke:#55595f}#scene .x13-rib.l2{stroke:#c27a00}#scene .x13-rib.l3{stroke:#1d9a57}
#scene .x13-ribl{font:600 10.5px var(--mono);fill:var(--ink2)}#scene .x13-ribl.long{fill:var(--r)}
#scene .x13-usb{fill:none;stroke:#2a2e33;stroke-width:4;stroke-linejoin:round}
#scene .x13-voltb rect{fill:#e3f5ea;stroke:#1d9a57;stroke-width:1.2}#scene .x13-voltb text{font:700 11.5px var(--sans);fill:#11502c}
#scene .x13-voltb.bad rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x13-voltb.bad text{fill:#7a1d1d}
#scene .x13-led{fill:#5a1d1d}#scene .x13-led.on{fill:#ff5050}#scene .x13-pwr{fill:#3fe07a}
#scene .x13-nm{font:600 14px var(--sans);fill:var(--ink)}#scene .x13-sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x13-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x13-hl.on{opacity:1}
#scene .x13-bit{transition:opacity .2s}#scene .x13-bit rect{stroke:#222;stroke-width:.6}#scene .x13-bit text{font:700 9px var(--mono);fill:#111}
#scene .x13-bit.b rect{fill:#8fb8ff}#scene .x13-bit.k rect{fill:#c9ced6}#scene .x13-bit.y rect{fill:#f4c64e}#scene .x13-bit.g rect{fill:#7ee0a0}#scene .x13-bit.u rect{fill:#e8ecef}
#scene .x13-bit.bad rect{fill:#ff5a5a}#scene .x13-bit.bad text{fill:#fff}
#scene .x13-esd{fill:none;stroke:#2e6fd8;stroke-width:3;stroke-linecap:round;transition:opacity .3s}
#scene .x13-bez{fill:#1b1e22;stroke:#0c0d0f;stroke-width:1.5}#scene .x13-scrbg{fill:#0e1620}#scene .x13-tbar{fill:#23303d}
#scene .x13-ttl{font:600 12px var(--sans);fill:#cfe0ff}#scene .x13-stand{fill:#2a2e33}
#scene .x13-st{font:500 13px var(--mono);fill:#9fb3c8;white-space:pre}#scene .x13-st.s{font-size:11.5px}
#scene .x13-st.w{fill:#e8ecef}#scene .x13-st.y{fill:#f4c64e;font-weight:700}#scene .x13-st.g{fill:#7ee0a0}#scene .x13-st.r{fill:#ff8080;font-weight:700}#scene .x13-st.b{fill:#8fb8ff}
#scene .x13-st.m{fill:#9fb3c8;font-family:var(--sans)}#scene .x13-st.k{fill:#20262b;font-weight:700}
#scene .x13-pk{fill:#2b2f34;stroke:#566a7e}#scene .x13-dot{fill:#d9d9d9}
#scene .x13-lead{fill:#c3c7cd}#scene .x13-lead.on{fill:#f4c64e}
#scene .x13-wv{fill:none;stroke-width:1.6}#scene .x13-wv.b{stroke:#8fb8ff}#scene .x13-wv.k{stroke:#c9ced6}#scene .x13-wv.y{stroke:#f4c64e}#scene .x13-wv.g{stroke:#7ee0a0}
#scene .x13-cur{fill:#f4c64e;opacity:.22}
#scene .x13-cell.one{fill:#7ee0a0}#scene .x13-cell.zero{fill:#ff8080}
.x13-pins{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:12px 16px 6px}
.x13-pins button{border:1px solid var(--line);background:var(--pan);min-height:40px;font:600 13px var(--mono);color:var(--ink);display:flex;gap:6px;align-items:center;justify-content:center}
.x13-pins button i{font-style:normal;color:var(--ink2);font-weight:500}
.x13-pins button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}.x13-pins button[aria-pressed=true] i{color:var(--onb)}
.x13-sl{display:flex;flex-direction:column;gap:4px;padding:6px 16px 4px;font-size:13px;color:var(--ink2)}
.x13-sl input,.x13-form input{height:42px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 16px var(--mono);padding:0 10px;min-width:0}
.x13-big{font:600 24px/1.25 var(--mono);padding:6px 16px;color:var(--blue)}.x13-big small{font:500 13.5px var(--sans);color:var(--ink2);display:block}
.x13-pre{margin:6px 16px 8px;padding:10px 12px;background:#20262b;color:#e8ecef;font:500 12.5px/1.55 var(--mono);white-space:pre-wrap;word-break:break-all}
.x13-ok{color:#7ee0a0}.x13-err{color:#ff8080;font-weight:700}
.x13-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 4px}
.x13-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x13-tg button{flex:1 1 46%}
@media (max-width:560px){.x13-pins{grid-template-columns:repeat(2,1fr)}.x13-form{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'ชิป 8 ขาที่เก็บเฟิร์มแวร์',
      say: ['บนบอร์ดสวิตช์มีชิปตัวเล็ก ๆ 8 ขา เรียกว่า SPI flash เป็นหน่วยความจำที่ไฟดับแล้วข้อมูลยังอยู่',
        'ชิปนี้เก็บ BIOS, bootloader หรือเฟิร์มแวร์ของ BMC ถ้าข้อมูลในชิปพัง บอร์ดก็บูตไม่ขึ้น',
        'ดูจุดกลมบนตัวชิป จุดนี้บอกตำแหน่งขา 1 แล้วนับทวนเข็มนาฬิกา ขา 1 ถึง 4 อยู่ด้านหนึ่ง และขา 5 ถึง 8 อยู่อีกด้าน',
        'ชิปคุยกับภายนอกด้วยสาย SPI 4 เส้น คือ /CS สำหรับเลือกชิป CLK เป็นสัญญาณนาฬิกา DI เป็นข้อมูลเข้า และ DO เป็นข้อมูลออก ดูบิตที่วิ่งไปตามสาย',
        'นอกจากนี้ยังมีขา 8 เป็นไฟเลี้ยง VCC และขา 4 เป็นกราวด์',
        'ตัวอย่างในหน้านี้คือ W25Q128JV ความจุ 128 เมกะบิต หารด้วย 8 ได้ 16 เมกะไบต์ และใช้ไฟเลี้ยง 2.7 ถึง 3.6 โวลต์',
        'ชิปที่ใช้ไฟ 1.8 โวลต์ก็มี เช่นตระกูล W25Q128JW ถ้าป้อนไฟผิดระดับ ชิปอาจเสีย',
        'เพราะฉะนั้นต้องอ่านเลขบนตัวชิปแล้วเปิด datasheet ของรุ่นนั้นทุกครั้งก่อนต่ออะไรเข้าไป'],
      p: '**SPI flash** คือหน่วยความจำที่ไฟดับแล้วข้อมูลยังอยู่ ใช้เก็บ BIOS, bootloader หรือเฟิร์มแวร์ BMC คุยกันด้วยสาย 4 เส้น `/CS` `CLK` `DI` `DO` บวกไฟเลี้ยงกับกราวด์ ตัวอย่าง W25Q128JV มี 128 Mbit = 16 MB ใช้ไฟ 2.7–3.6 V',
      photos: [{f: 'spi_flash_soic8.jpg', t: 'ชิป Winbond 25Q80 แบบ SOIC-8 ขา 8 ขา จุดกลมซ้ายล่างคือขา 1'}, {f: 'dip8_soic8_pin1.jpg', t: 'ซ้าย DIP-8 ขาเสียบรู ขวา SOIC-8 ขาวางบนบอร์ด คลิปหนีบแบบขวา'}],
      kv: [['ขา 1 /CS', 'ต่ำ = เลือกชิป'], ['ขา 2 DO, ขา 5 DI, ขา 6 CLK', 'ข้อมูลออก ข้อมูลเข้า สัญญาณนาฬิกา'], ['ขา 3 /WP, ขา 7 /HOLD', 'กันเขียน และพักชั่วคราว'], ['ขา 4 GND, ขา 8 VCC', 'W25Q128JV ใช้ 2.7–3.6 V ส่วน W25Q128JW ใช้ 1.8 V']],
      mis: ['ไม่ดู datasheet ของรุ่นที่อยู่บนบอร์ด จึง **ป้อนไฟผิดระดับ**'],
      q: {q: 'ชิป 128 Mbit มีความจุกี่เมกะไบต์', o: ['128 MB', '16 MB', '8 MB'], a: 1, w: '1 ไบต์มี 8 บิต จึงหาร 128 ด้วย 8 ได้ 16 MB'}},
    {t: 'JEDEC ID ชิปบอกชื่อตัวเอง',
      say: ['ก่อนอ่านหรือเขียน flashrom ต้องรู้ก่อนว่าชิปเป็นรุ่นอะไร วิธีคือถามชิปด้วยคำสั่ง 9F',
        'เริ่มจากดึงขา /CS ลงต่ำ เพื่อบอกว่ากำลังคุยกับชิปตัวนี้',
        'จากนั้นเลื่อนคำสั่ง 9F ออกทางขา DI ทีละบิต บิตละหนึ่งจังหวะของ CLK ดูแถบสีเหลืองที่เลื่อนไปบนจอ',
        'ชิปตอบกลับมาทางขา DO เป็น 3 ไบต์ สำหรับ W25Q128JV รุ่น IQ จะได้ EF 40 18',
        'ไบต์แรก EF คือรหัสผู้ผลิต Winbond ไบต์ที่สองคือชนิดของหน่วยความจำ',
        'ไบต์ที่สาม 18 เป็นเลขฐานสิบหกที่เท่ากับ 24 ในฐานสิบ และ 2 ยกกำลัง 24 ไบต์ ก็คือ 16 เมกะไบต์',
        'ถ้าเป็นรุ่น IM จะตอบ EF 70 18 รุ่นย่อยต่างกัน ID ก็ต่างกันได้',
        'flashrom อ่านเลขนี้แล้วเทียบกับรายชื่อชิปที่มันรู้จัก จึงบอกได้ว่าชิปบนบอร์ดเป็นรุ่นอะไร'],
      p: 'ส่งคำสั่ง `9Fh` ชิปตอบ 3 ไบต์ **ผู้ผลิต ชนิด ความจุ** W25Q128JV-IQ ตอบ `EF 40 18` ส่วนรุ่น -IM ตอบ `EF 70 18` flashrom อ่านเลขนี้แล้ว **เทียบกับรายชื่อชิป** จึงรู้ว่าเป็นรุ่นอะไร',
      photos: [{f: 'spi_flash_soic8.jpg', t: 'เลขบนตัวชิปบอกรุ่น เทียบกับ ID ที่ flashrom อ่านได้'}],
      kv: [['คำสั่ง', '`9Fh` = `10011111` ออกทาง DI'], ['EF', 'ผู้ผลิต Winbond'], ['40 / 70', 'ชนิดหน่วยความจำ (รุ่น -IQ / -IM)'], ['18', 'ความจุ รุ่นนี้ 16 MB']],
      mis: ['เจอหลายชื่อที่ตรงกับ ID เดียวกัน แล้ว **เลือก `-c` ผิดรุ่น** ขนาดชิปไม่ตรงกับไฟล์'],
      q: {q: 'W25Q128JV-IQ ตอบคำสั่ง 9Fh ว่าอะไร', o: ['EF 40 18', 'EF 70 18', '9F 40 18'], a: 0, w: 'รุ่น -IQ ตอบ EF 40 18 ส่วนรุ่น -IM ตอบ EF 70 18'}},
    {t: 'คลิป เครื่องเขียน และการสำรองของเดิม',
      say: ['ชุดเขียนชิปจากภายนอกมีสามส่วน คือ PC ที่รันโปรแกรม flashrom, เครื่องเขียนตัวกลางเช่น CH341A ที่ต่อ USB และคลิปที่หนีบชิป',
        'คลิป SOIC-8 หนีบขาชิปบนบอร์ดได้เลยโดยไม่ต้องบัดกรี ดูคลิปสีแดงที่กดลงบนชิป',
        'ขา 1 ของคลิปต้องตรงกับจุดกลมของชิป ถ้าหนีบกลับด้าน ไฟจะเข้าผิดขา',
        'CH341A บอร์ดสีดำบางรุ่นมีขาออกเกือบ 5 โวลต์ ถ้าชิปเป็นรุ่น 3.3 หรือ 1.8 โวลต์ ชิปอาจเสีย ต้องเช็กก่อน',
        'ก่อนเขียนอะไร ให้อ่านของเดิมออกมาสองรอบเป็น old1 และ old2 แล้วใช้ sha256sum เทียบ ต้องได้เลขเดียวกัน',
        'ถ้าได้ไม่เท่ากัน แปลว่าสัญญาณไม่นิ่ง ดูบิตสีแดงที่เพี้ยนระหว่างทาง ห้ามเขียนอะไรทั้งนั้น',
        'ให้กดคลิปใหม่ เช็กขา 1 ใช้สายให้สั้นที่สุด ลดความเร็ว SPI แล้วอ่านใหม่จนสองรอบตรงกัน',
        'flashrom แนะนำว่าไม่ควรจ่ายไฟ VCC จากเครื่องเขียน วิธีที่ใช้จริงในไลน์ต้องถามพี่ที่หน้างาน'],
      p: '`flashrom` สั่ง **programmer** เช่น CH341A ผ่าน USB แล้ว **คลิป SOIC-8** หนีบขาชิปบนบอร์ดโดยไม่ต้องบัดกรี ก่อนเขียนต้องอ่านของเดิมสองรอบแล้วเทียบด้วย `sha256sum` ถ้าไม่เท่ากัน **ยังไม่ต้องเขียนอะไรทั้งนั้น**',
      photos: [{f: 'dip8_socket_notch.jpg', t: 'ชิป Winbond แบบ DIP-8 ในซ็อกเก็ต รอยบากบอกด้านขา 1 แบบถอดชิปมาเขียนต้องใส่ให้ตรงด้าน'}, {f: 'esd_wrist_strap.jpg', t: 'สายรัดข้อมือ ESD ใส่ก่อนจับชิปหรือบอร์ดทุกครั้ง'}],
      kv: [['หาชิป', '`flashrom -p ch341a_spi`'], ['สำรอง', '`-r old1.bin` แล้ว `-r old2.bin`'], ['เทียบ', '`sha256sum old1.bin old2.bin` ต้องเท่ากัน'], ['วิธีเขียน', 'ถอดชิปใส่ซ็อกเก็ต, หนีบบนบอร์ด (ISP), หรือ `-p internal`']],
      mis: ['หนีบคลิปกลับด้าน **ขา 1 ไม่ตรงจุด** ไฟเข้าผิดขา', 'ใช้ CH341A บอร์ดดำกับชิป 3.3 V หรือ 1.8 V **โดยไม่เช็กแรงดันขาออก**', 'เขียนก่อนสำรองของเดิม พังแล้ว **ไม่มีอะไรให้ย้อน**'],
      q: {q: 'อ่านสำรองสองรอบแล้ว sha256sum ไม่เท่ากัน ควรทำอะไร', o: ['เขียนไฟล์ใหม่ทันที', 'หยุด กดคลิปใหม่ ลดสาย ลดความเร็ว แล้วอ่านใหม่', 'ใช้ไฟล์ old2.bin เป็นของเดิม'], a: 1, w: 'checksum ต่างกันแปลว่าสัญญาณไม่นิ่ง ต้องแก้การต่อแล้วอ่านใหม่จนสองรอบตรงกันก่อนเขียน'}},
    {t: 'erase แล้วค่อย program',
      say: ['การเขียน flash ไม่เหมือนเขียนไฟล์ทับ เพราะชิปเปลี่ยนบิตจาก 1 เป็น 0 ได้อย่างเดียว',
        'ขั้นแรกต้อง erase ซึ่งทำให้ทุกบิตกลับเป็น 1 ค่าที่อ่านได้จึงเป็น FF',
        'ถ้าเขียน A5 ทับค่าเดิม 5A โดยไม่ erase ผลที่ได้คือ 5A AND A5 เท่ากับ 00 ไม่ตรงกับไฟล์ ดูช่องสีแดงบนจอ',
        'ชิปลบได้ทีละก้อน คือ 4 KB, 32 KB, 64 KB หรือทั้งชิป ชิป 16 MB จึงมี 4,096 sector ขนาด 4 KB',
        'ส่วนการเขียนทำได้ครั้งละหนึ่งหน้า หน้าละ 256 ไบต์',
        'คำสั่ง flashrom -w ลบชิปให้เองก่อนเขียน แล้วอ่านกลับมาเทียบทั้งชิป ถ้าตรงจะขึ้นว่า VERIFIED',
        'อย่าใส่ -n เพราะ -n ข้ามการ verify และถ้าอยากเทียบซ้ำ ใช้ -v new.bin ได้ทุกเมื่อ',
        'เห็น VERIFIED แล้วอย่าเพิ่งจบ ต้องเช็กด้วยว่าไฟล์ที่เขียนเป็นเวอร์ชันที่ถูก'],
      p: 'flash เขียนได้แค่ **1 → 0** จะกลับเป็น 1 ต้อง erase ทั้ง sector ลบได้ทีละ 4 KB, 32 KB, 64 KB หรือทั้งชิป และเขียนครั้งละหน้า 256 ไบต์ `flashrom -w` ลบให้เอง เขียน แล้ว **verify ทั้งชิป** อย่าใส่ `-n`',
      photos: [{f: 'spi_flash_soic8.jpg', t: 'หลังเขียนเสร็จ ชิปตัวเดิมนี้มีเฟิร์มแวร์ใหม่ ต้องเห็น VERIFIED และเช็กเวอร์ชันไฟล์'}],
      kv: [['`-w new.bin`', 'erase + เขียน + verify เอง'], ['`-v new.bin`', 'เทียบซ้ำได้ทุกเมื่อ'], ['`-c "ชื่อชิป"`', 'เลือกรุ่นเองตามที่ `flashrom -L` แสดง ตัวพิมพ์ต้องตรง'], ['ขนาด', 'หน้าเขียน 256 B, erase 4/32/64 KB หรือทั้งชิป']],
      mis: ['ใส่ `-n` จึง **ข้าม verify**', 'เห็น `VERIFIED` แล้ว **ไม่เช็กว่าไฟล์เป็นเวอร์ชันถูก**', 'จับชิปหรือบอร์ดโดยไม่ใส่สายรัดข้อมือ ESD'],
      q: {q: 'ไบต์เดิม 5A เขียน A5 ทับโดยไม่ erase จะได้ค่าอะไร', o: ['A5', 'FF', '00'], a: 2, w: 'flash เปลี่ยนได้แค่ 1 เป็น 0 ผลจึงเป็น 5A AND A5 = 00 ต้อง erase ให้เป็น FF ก่อน'}}
  ],
  draw(api) {
    I = api.iso(24, 300, 150);
    const {P, cbox, text, smdR, mlcc} = I, f = v => v.toFixed(1);
    let s = I.grid(-10, 16, -4, 12);
    // green PCB with traces, other parts, and the SPI flash (SOIC-8, pins on the x sides, pin 1 at the dot)
    s += `<g class="x13-pcb">${cbox(0, 0, 0, 13, 9, CZ, '#1f6b3a')}</g>`;
    const trace = k => { const [x, y] = pinPos(k); return k <= 4 ? [[x - .3, y, CZ], [2.4 - k * .3, y + .4, CZ], [2.4 - k * .3, 8.4, CZ]] : [[x + .3, y, CZ], [10.4 + (k - 5) * .3, y, CZ], [10.4 + (k - 5) * .3, 7.8, CZ]]; };
    for (let k = 1; k <= 8; k++) s += I.path(trace(k), 'x13-tr');
    TR = [1, 2, 5, 6].map(k => trace(k).map(p => P(...p)));
    s += I.ic(1, 1, 3, 3, '', {z: CZ, pins: 6, quad: true, H: .5}) + I.ic(9.4, 6.2, 2.6, 2, '', {z: CZ, pins: 3, H: .45});
    s += mlcc(9.6, 3.2, CZ) + mlcc(9.6, 4.6, CZ) + smdR(3.6, 5.8, CZ, '103', {along: 'y'}) + smdR(4.6, 7.2, CZ, '221');
    for (let i = 0; i < 4; i++) { const y = CY0 + CD * (i + .5) / 4 - .2; s += cbox(CX0 - PL, y, CZ, PL, .4, .1, '#c3c7cd') + cbox(CX0 + CW, y, CZ, PL, .4, .1, '#c3c7cd'); }
    s += cbox(CX0, CY0, CZ, CW, CD, .45, '#202124');
    { const [dx, dy] = P(CX0 + .45, CY0 + .45, CZ + .45); s += `<ellipse cx="${f(dx)}" cy="${f(dy)}" rx="3" ry="1.8" style="fill:#d9d9d9"/>`; }
    { const [mx, my] = P(CX0 + CW / 2, CY0 + CD / 2, CZ + .45); s += `<text id="x13-mk" x="${f(mx)}" y="${f(my + 3)}" text-anchor="middle" style="font:700 9px var(--mono);fill:#e8e8e8">25Q128JV</text>`; }
    s += text(CX0 + CW + 1.3, CY0 + .3, CZ, 'U12', 'x13-silk', 0);
    for (let k = 1; k <= 8; k++) { const [x, y, z] = pinPos(k), [a, b] = P(x, y, z); s += `<ellipse class="x13-pinhl" data-k="${k}" cx="${f(a)}" cy="${f(b)}" rx="9" ry="6"/>`; }
    { const [a, b] = P(CX0 + CW / 2, CY0 + CD / 2, .5); s += `<ellipse class="x13-hl" id="x13-hchip" cx="${f(a)}" cy="${f(b)}" rx="62" ry="40"/>`; }
    s += text(6.5, 9, 0, 'บอร์ดที่มี SPI flash (U12)', 'x13-sb', 46);
    // ESD strap from the bench ground point (shown in the lab and step 3)
    { const [a, b] = P(13.4, 8.6, 0), [c, d] = P(15.5, 4, 0); s += `<g id="x13-esd" style="opacity:0"><path class="x13-esd" d="M${f(a)} ${f(b)} C ${f(a + 60)} ${f(b + 10)}, ${f(c - 20)} ${f(d + 40)}, ${f(c)} ${f(d)}"/><ellipse cx="${f(c)}" cy="${f(d - 6)}" rx="16" ry="9" style="fill:none;stroke:#2e6fd8;stroke-width:5"/><text class="x13-sb" x="${f(c + 22)}" y="${f(d)}">สายรัดข้อมือ ESD</text></g>`; }
    // CH341A programmer: blue board, black ZIF socket, USB plug, power LED and activity LED
    s += cbox(-7.2, -.4, 0, 4.2, 2.4, .25, '#1d3f8f') + cbox(-6.4, -.1, .25, 2.2, 1.8, .45, '#151618') + cbox(-7.9, .3, .05, .8, 1, .4, '#c9ced6');
    { const [a, b] = P(-3.6, 1.6, .25), [c, d] = P(-3.6, .9, .25); s += `<circle class="x13-pwr" cx="${f(a)}" cy="${f(b)}" r="2.6"/><circle class="x13-led" id="x13-act" cx="${f(c)}" cy="${f(d)}" r="2.6"/>`; }
    s += text(-5.3, -.4, .7, 'เครื่องเขียน CH341A', 'x13-nm', -16);
    { const [a, b] = P(-5.1, 2, 0); s += `<g class="x13-voltb" id="x13-voltb"><rect x="${f(a - 60)}" y="${f(b + 12)}" width="120" height="22" rx="3"/><text id="x13-volt" x="${f(a)}" y="${f(b + 27)}" text-anchor="middle">ตั้ง 3.3 V</text></g>`; }
    { const [a, b] = P(-5.1, .8, .4); s += `<ellipse class="x13-hl" id="x13-hprog" cx="${f(a)}" cy="${f(b)}" rx="74" ry="44"/>`; }
    // SOIC-8 test clip (Pomona style): two jaw rows of 4 metal fingers on the chip leads, a narrow red body on top,
    // pin-1 stripe and dot on the body; the second mark is used when the clip sits reversed
    { const xa = CX0 - PL - .2, xb = CX0 + CW + PL, yL = CY0 + .05, yD = CD - .1, top = 2.45;
      const fing = xs => { let g = ''; for (let i = 0; i < 4; i++) { const y = CY0 + CD * (i + .5) / 4 - .11; g += cbox(xs ? CX0 + CW + PL - .02 : CX0 - PL - .06, y, CZ + .1, .08, .22, .95, '#d4d8de') + cbox(xs ? CX0 + CW + .05 : CX0 - PL + .02, y, CZ + .1, PL - .07, .22, .06, '#e3e6ea'); } return g; };
      const jaw = x => cbox(x, yL, .95, .2, yD, .32, '#a8262f');
      const bodyX = CX0 + .25, bodyW = CW - .5, bodyY = CY0 + .3, bodyD = CD - .6;
      const [a1, b1] = P(bodyX + .3, bodyY + .35, top), [a2, b2] = P(bodyX + bodyW - .3, bodyY + bodyD - .35, top);
      const st = (x0, y0) => I.pts([[x0, y0, top], [x0 + .5, y0, top], [x0 + .5, y0 + .12, top], [x0, y0 + .12, top]]);
      s += `<g id="x13-clip">${fing(false)}${jaw(xa)}${cbox(xa, yL, 1.27, xb + .2 - xa, .35, .18, '#a8262f')}${cbox(bodyX, bodyY, 1.0, bodyW, bodyD, top - 1.0, '#c4363f')}${cbox(xa, yL + yD - .35, 1.27, xb + .2 - xa, .35, .18, '#a8262f')}${jaw(xb)}${fing(true)}`
        + `<g id="x13-c1a"><polygon points="${st(bodyX + .1, bodyY + .08)}" style="fill:#fff"/><circle cx="${f(a1)}" cy="${f(b1)}" r="3" style="fill:#fff"/></g>`
        + `<g id="x13-c1b" style="opacity:0"><polygon points="${st(bodyX + bodyW - .6, bodyY + bodyD - .2)}" style="fill:#fff"/><circle cx="${f(a2)}" cy="${f(b2)}" r="3" style="fill:#fff"/></g></g>`;
      const [ha, hb] = P(CX0 + CW / 2, CY0 + CD / 2, 1.2); s += `<ellipse class="x13-hl" id="x13-hclip" cx="${f(ha)}" cy="${f(hb)}" rx="50" ry="44"/>`; }
    // four SPI wires (flat ribbon) from clip to programmer, offset a little on screen
    const rib = P3 => P3.map(p => P(...p));
    const base = rib(RIB());
    LANES = [0, 1, 2, 3].map(i => base.map(([x, y]) => [x + (i - 1.5) * 3.2, y + (i - 1.5) * 1.6]));
    s += `<g id="x13-rib">${LANES.map((l, i) => `<polyline class="x13-rib l${i}" points="${l.map(p => p.map(f).join(',')).join(' ')}"/>`).join('')}</g>`;
    { const [a, b] = base[1]; s += `<text class="x13-ribl" id="x13-ribl" x="${f(a + 10)}" y="${f(b - 8)}">/CS CLK DI DO</text>`; }
    // USB from programmer to the PC
    { const [a, b] = P(-7.9, .8, .25); USB = [[a, b], [a - 14, b], [a - 14, 22], [652, 22], [652, 250], [668, 250]]; s += `<polyline class="x13-usb" points="${USB.map(p => p.map(f).join(',')).join(' ')}"/>`; s += `<text class="x13-sb" x="${f(a + 40)}" y="16">USB</text>`; }
    // pin label
    s += `<g class="x13-plab" id="x13-pinlab" style="opacity:0"><rect x="0" y="-14" width="84" height="20" rx="3"/><text x="8" y="1">ขา 1</text></g>`;
    // PC monitor
    s += `<rect class="x13-bez" x="668" y="30" width="364" height="330" rx="8"/><rect class="x13-scrbg" x="${SX}" y="40" width="${SW}" height="310"/>`;
    s += `<rect class="x13-tbar" x="${SX}" y="40" width="${SW}" height="24"/><text class="x13-ttl" id="x13-ttl" x="${SX + 10}" y="57">terminal</text>`;
    s += `<g id="x13-scr" transform="translate(${SX},${SY})"></g>`;
    s += `<polygon class="x13-stand" points="825,360 875,360 885,396 815,396"/><rect class="x13-stand" x="780" y="396" width="140" height="10" rx="3"/>`;
    s += `<rect class="x13-hl" id="x13-hscr" x="664" y="26" width="372" height="338" rx="10"/><rect class="x13-hl" id="x13-hpc" x="664" y="26" width="372" height="384" rx="10"/>`;
    s += `<text class="x13-sb" x="850" y="426" text-anchor="middle">PC ที่รัน flashrom</text>`;
    for (let k = 0; k < 32; k++) s += `<g class="x13-bit" style="opacity:0"><rect x="-6" y="-12" width="12" height="12" rx="2"/><text x="0" y="-3" text-anchor="middle">1</text></g>`;
    return s;
  },
  before(api, k) {
    POOL = api.qa('.x13-bit'); stopFlows(); T = 0; wmode = false; api.chip(null); hl(api, []); pinMark(api, 0);
    const g = api.q('#x13-clip'); g.dataset.lift = 0; g.setAttribute('transform', ''); api.q('#x13-rib').style.opacity = 1; api.q('#x13-c1a').style.opacity = 1; api.q('#x13-c1b').style.opacity = 0;
    g.style.opacity = 1; setVolt(api, '3.3'); strap(api, k === 3); api.q('#x13-ribl').classList.remove('long');
    chip = 'jv'; api.q('#x13-mk').textContent = '25Q128JV'; bad = 0; ers = true; OLD = 0x5A; NEW = 0xA5;
    if (k === 0) { pin = 1; scrPins(api); g.dataset.lift = -60; g.setAttribute('transform', 'translate(0,-60)'); g.style.opacity = 0; api.q('#x13-rib').style.opacity = .25; } else if (k === 1) scrJedec(api); else if (k === 2) readTerm(api); else scrByte(api);
    api.cardB(['ขาของ W25Q128JV', 'ID ที่ flashrom อ่านได้', 'คำสั่ง flashrom ทีละขั้น', 'ขนาดของการ erase และ program'][k], 'ตามหน้า 13', [
      `<div class="mes"><table><thead><tr><th>ขา</th><th>ชื่อ</th><th>หน้าที่</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<tr><td>${n}</td><td><code>${PINS[n].n}</code></td><td>${PINS[n].w}</td></tr>`).join('')}</tbody></table></div>`,
      `<div class="mes"><table><thead><tr><th>รุ่น</th><th>ID</th></tr></thead><tbody><tr><td>W25Q128JV-IQ</td><td><code>EF 40 18</code></td></tr><tr><td>W25Q128JV-IM</td><td><code>EF 70 18</code></td></tr></tbody></table></div><p class="defnote">เจอหลายชื่อที่ตรงกับ ID เดียวกัน ให้เลือกเองด้วย <code>-c "ชื่อชิป"</code> ตามที่ <code>flashrom -L</code> แสดง</p>`,
      `<pre class="x13-pre">$ flashrom -p ch341a_spi
$ flashrom -p ch341a_spi -r old1.bin
$ flashrom -p ch341a_spi -r old2.bin
$ sha256sum old1.bin old2.bin
$ flashrom -p ch341a_spi -w new.bin
$ flashrom -p ch341a_spi -v new.bin</pre><p class="defnote">1 หาชิป ยังไม่อ่านไม่เขียน · 2 สำรองของเดิมสองรอบ แล้วเทียบ checksum ต้องได้เลขเดียวกัน · 3 erase เขียน และ verify เอง · 4 เทียบซ้ำได้ทุกเมื่อ ใส่ <code>-p</code> ทุกครั้ง</p>`,
      `<div class="mes"><table><thead><tr><th>หน่วย</th><th>ขนาด</th><th>ในชิป 16 MB</th></tr></thead><tbody><tr><td>หน้าเขียน</td><td>256 B</td><td>${fmt(SIZE / 256)} หน้า</td></tr><tr><td>erase sector</td><td>4 KB</td><td>${fmt(SIZE / 4096)} sector</td></tr><tr><td>erase block</td><td>32 KB</td><td>${fmt(SIZE / 32768)} block</td></tr><tr><td>erase block</td><td>64 KB</td><td>${fmt(SIZE / 65536)} block</td></tr><tr><td>ทั้งชิป</td><td>16 MB</td><td>1</td></tr></tbody></table></div>`][k]);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const ep = ++EP;
    FL = k === 1 ? [] : k === 0 ? boardFlows() : spiFlows(k === 3 ? {di: bin8(NEW)} : {});
    const seq = k === 1 ? jedecRun(api, ep) : k === 3 ? writeRun(api, ep) : null;
    try { await Promise.all([k === 1 ? null : ambient(api), seq]); } finally { if (ep === EP) { stopFlows(); api.chip(null); hl(api, []); } }
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (LB.busy) return;
      const m = [['x13-hprog', 'สลับแต่ละข้อ แล้วกดเริ่มเขียน', ''], ['x13-hclip', 'ขา 1 คลิปต้องตรงจุดกลม', 'bad'], ['x13-hprog', 'บอร์ดดำบางรุ่นขาออกเกือบ 5 V', 'bad'], ['x13-hscr', 'สำรองสองรอบ checksum ต้องตรง', ''], ['x13-hscr', 'ไม่ใส่ -n ปล่อยให้ verify', 'may']][i] || ['x13-hscr', '', ''];
      hl(api, [m[0]]); chipS(api, m[1], m[2]);
      const ep = ++EP; FL = spiFlows();
      fire(runFor(api, 7000).finally(() => { if (ep === EP) stopFlows(); }));
      return;
    }
    CUES[step]?.[i]?.(api);
  },
  lab: {
    name: 'เขียนชิป', run: 'เริ่มเขียน',
    photos: [{f: 'esd_wrist_strap.jpg', t: 'สายรัดข้อมือ ESD สายต่อลงกราวด์ของโต๊ะ ใส่ก่อนจับชิปหรือบอร์ด'}, {f: 'dip8_soic8_pin1.jpg', t: 'ชิป DIP-8 กับ SOIC-8 ขา 1 อยู่ด้านที่มีรอยบากหรือจุดกลม ขา 1 ของคลิปต้องหนีบให้ตรงกัน'}],
    say: ['ในห้องทดลองนี้ เราจะเขียนเฟิร์มแวร์ใหม่ลงชิป W25Q128JV บนบอร์ด ซึ่งใช้ไฟ 3.3 โวลต์',
      'ลองหนีบคลิปกลับด้าน แล้วดูว่าเกิดอะไรขึ้นเมื่อขา 1 ไม่ตรงกับจุดกลม',
      'ลองเปลี่ยนเครื่องเขียนเป็นบอร์ดดำที่ขาออกเกือบ 5 โวลต์ แล้วดูผลกับชิป 3.3 โวลต์',
      'ลองทำให้คลิปหลวม หรือข้ามการสำรอง แล้วดูว่าขั้นไหนควรหยุดก่อนเขียน',
      'สุดท้ายลองใส่ -n แล้วดูว่าทำไมเห็นข้อความเขียนเสร็จก็ยังไม่พอ'],
    enter(api) {
      POOL = api.qa('.x13-bit'); stopFlows(); api.chip(null); hl(api, []); pinMark(api, 0); LB.res = null; LB.busy = false;
      const g = api.q('#x13-clip'); g.dataset.lift = 0; g.setAttribute('transform', ''); g.style.opacity = 1; api.q('#x13-rib').style.opacity = 1;
      labCard(api); labScene(api); api.side(labSide());
      term(api, [{t: '$ (พร้อมรัน flashrom)', c: 'm'}], 'terminal: flashrom');
      api.cardB('ขั้นที่รันแล้ว', 'terminal', api.logTable(['ขั้น', 'ผล'], 'กดเริ่มเขียน'));
    },
    async go(api) {
      const o = labOutcome(), ep = ++EP; LB.res = null; LB.busy = true; api.side(labSide()); hl(api, []); labScene(api);
      api.cardB('ขั้นที่รันแล้ว', 'terminal', api.logTable(['ขั้น', 'ผล'], 'กำลังรัน'));
      const L = []; const say = (t, c) => { L.push({t, c}); term(api, L, 'terminal: flashrom'); };
      const step = async (ms, fl) => { FL = fl; await runFor(api, ms); if (ep !== EP) throw 'stop'; };
      try {
        await clip(api, false, LB.rev); await clip(api, true, LB.rev);
        if (o.k === 'rev' || o.k === 'volt') {
          hl(api, [o.k === 'rev' ? 'x13-hclip' : 'x13-hprog']); chipP(api, CLIPTOP, 30, -40, o.k === 'rev' ? 'ไฟเข้าผิดขา' : 'ขาออกเกือบ 5 V กับชิป 3.3 V', 'bad');
          api.log(['ต่อสาย', o.k === 'rev' ? 'คลิปกลับด้าน' : 'แรงดันขาออกเกินชิป'], 'bad'); say('$ flashrom -p ch341a_spi'); say('หยุดก่อน: ชิปอาจเสียไปแล้ว', 'r');
          await step(2500, [flow(4, 3, {bits: '101', px: 150})]);
        } else {
          say('$ flashrom -p ch341a_spi'); await step(1400, spiFlows()); say('Found Winbond flash chip "W25Q128.V"', 'b'); api.log(['1 หาชิป', 'เจอ W25Q128.V']);
          if (LB.backup) {
            const h1 = readHash(FLIPS[0]), h2 = readHash(FLIPS[LB.contact ? 0 : 1]);
            say('$ flashrom -p ch341a_spi -r old1.bin'); await step(1500, spiFlows());
            say('$ flashrom -p ch341a_spi -r old2.bin'); await step(1500, spiFlows({bad: LB.contact ? null : m => m % 2 === 0}));
            say('$ sha256sum old1.bin old2.bin'); say(h1.slice(0, 32) + '…', 'g'); say(h2.slice(0, 32) + '…', h1 === h2 ? 'g' : 'r');
            api.log(['2 สำรอง', h1 === h2 ? 'สองรอบตรงกัน' : 'checksum ต่างกัน'], h1 === h2 ? '' : 'bad');
            if (h1 !== h2) { say('ไม่ตรงกัน: ยังไม่เขียน', 'r'); chipP(api, CLIPTOP, 30, -40, 'สัญญาณไม่นิ่ง หยุดก่อนเขียน', 'may'); await step(1200, []); throw 'done'; }
          } else api.log(['2 สำรอง', 'ข้าม'], 'bad');
          say(`$ flashrom -p ch341a_spi -w new.bin${LB.nflag ? ' -n' : ''}`); await step(1200, spiFlows({di: bin8(NEW)}));
          say('Erasing and writing flash chip...', 'y'); await step(1800, spiFlows({di: bin8(NEW)})); say('Erase/write done.', 'g');
          if (LB.nflag) { api.log(['3 เขียน', 'เสร็จ แต่ข้าม verify'], 'bad'); chipS(api, 'ไม่มี verify: ไม่รู้ว่าเขียนถูกไหม', 'bad'); }
          else { say('Verifying flash... VERIFIED.', 'g'); api.log(['3 เขียน', 'VERIFIED']); }
          if (!LB.backup) chipS(api, 'ไม่มีไฟล์เดิมให้ย้อน', 'bad');
          say('(ข้อความตัวอย่าง ต่างกันตามเวอร์ชัน)', 'm');
          await step(1000, []);
        }
      } catch (e) { if (e !== 'done') throw e; } finally { LB.busy = false; if (ep === EP) stopFlows(); }
      LB.res = o; api.side(labSide());
      if (o.k === 'ok') chipS(api, LB.esd ? 'VERIFIED: เช็กเวอร์ชันไฟล์ต่อ' : 'VERIFIED แต่ไม่ได้ใส่สายรัดข้อมือ', LB.esd ? '' : 'may');
    }
  }
});
}
