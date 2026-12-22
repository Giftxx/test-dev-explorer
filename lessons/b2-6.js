/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 06 อ่าน I2C และ PMBus จาก Linux
   Facts: TestBench/handbook/summary2/p06_i2c.py (i2c-tools man pages, kernel smbus-protocol, TI UCD90320 manual as cited there)
   Builds on b3-10 (i2cdetect / hwmon by hand) and b3-11 (PSU PMBus, LINEAR11): this lesson reads a board rail from a
   Python program with smbus2, walking the page's program line by line.
   Real computation: /dev/i2c-N and i2cdetect grid lookup; SMBus word from two wire bytes (low first) and the wrong order;
   VOUT_MODE bit split, mode check, signed 5-bit exponent, LINEAR16 volts (and the result when signed() is forgotten);
   LINEAR11 split with signed() on both parts; lab: random chip words decoded by the learner and checked. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
const KWS = new Set(['def', 'for', 'in', 'if', 'else', 'return', 'import', 'from', 'with', 'as', 'assert', 'print']);
function hlPy(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '#') { out += `<tspan class="x6-cm">${E(s.slice(i))}</tspan>`; break; }
    if (c === "'" || c === '"') { const j = s.indexOf(c, i + 1), k = j < 0 ? s.length : j + 1; out += `<tspan class="x6-str">${E(s.slice(i, k))}</tspan>`; i = k; continue; }
    const h = /^0x[0-9A-Fa-f]+/.exec(s.slice(i));
    if (h) { out += `<tspan class="x6-num">${h[0]}</tspan>`; i += h[0].length; continue; }
    const m = /^[A-Za-z_]+/.exec(s.slice(i));
    if (m) { out += KWS.has(m[0]) ? `<tspan class="x6-kw">${m[0]}</tspan>` : E(m[0]); i += m[0].length; continue; }
    out += E(c); i++;
  }
  return out;
}

/* ================= real computations (same as the page's program) ================= */
const signed = (v, bits) => v & (1 << (bits - 1)) ? v - (1 << bits) : v;
const linear11 = w => signed(w & 0x7FF, 11) * 2 ** signed(w >> 11, 5);
const hx = (n, w = 2) => '0x' + n.toString(16).toUpperCase().padStart(w, '0');
const bin = (n, w) => n.toString(2).padStart(w, '0');
const parseHex = s => { const t = String(s).trim().replace(/^0x/i, ''); return /^[0-9a-f]{1,4}$/i.test(t) ? parseInt(t, 16) : null; };
/* sample bus from the page: 0x40 power controller, 0x48 temperature, 0x50 EEPROM held by a driver (UU) */
const DEVS = {0x40: {n: 'ชิปคุมไฟ', s: '40'}, 0x48: {n: 'วัดอุณหภูมิ', s: '48'}, 0x50: {n: 'EEPROM', s: 'UU'}};
const cell = a => a < 0x03 || a > 0x77 ? '  ' : DEVS[a]?.s || '--';

/* ================= layout ================= */
const CP = {x: 12, y: 12, w: 492, lh: 17, n: 18}, IO = {x: 12, y: 364, w: 492, lh: 19, n: 10};
const BD = {x: 530, y: 266, w: 490, h: 326};
const BMC = {x: 552, y: 290, w: 100, h: 84};
const SDA = 426, SCL = 446, CHY = 486;
const CHX = {0x50: 676, 0x48: 790, 0x40: 904};
const reqPath = a => [[592, BMC.y + BMC.h], [592, SDA], [CHX[a] + 22, SDA], [CHX[a] + 22, CHY]];
const RAIL = {x: 690, y: 286};

/* ---- panels ---- */
const CODE = ['from smbus2 import SMBus',
  'BUS, ADDR = 1, 0x40  # ตัวอย่าง ดูของจริงจาก schematic',
  'VOUT_MODE, READ_VOUT, READ_IOUT = 0x20, 0x8B, 0x8C',
  "def signed(v, bits):  # two's complement เป็นเลขติดลบ",
  '    if v & (1 << (bits - 1)):',
  '        return v - (1 << bits)',
  '    return v',
  'def linear11(w):',
  '    n = signed(w >> 11, 5)  # 5 บิตบน',
  '    return signed(w & 0x7FF, 11) * 2.0 ** n',
  'with SMBus(BUS) as bus:  # อ่านอย่างเดียว ไม่มีคำสั่งเขียน',
  '    mode = bus.read_byte_data(ADDR, VOUT_MODE)',
  "    assert mode >> 5 == 0, 'VOUT_MODE ไม่ใช่โหมด linear'",
  '    exp = signed(mode & 0x1F, 5)  # 5 บิตล่าง',
  '    raw = bus.read_word_data(ADDR, READ_VOUT)',
  '    vout = raw * 2.0 ** exp',
  '    iout = linear11(bus.read_word_data(ADDR, READ_IOUT))',
  "print(f'{vout:.3f} V  {iout:.2f} A')  # 3.299 V  12.50 A"];
function codeSet(api, lines, title) {
  api.q('#x6ctitle').textContent = title;
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x6c' + i), n = api.q('#x6n' + i); e.innerHTML = lines[i] != null ? hlPy(lines[i]) : ''; n.textContent = lines[i] != null ? i + 1 : ''; }
  hl(api, []);
}
function hl(api, lines) {
  const b = api.q('#x6hlbar'); if (!b) return;
  if (!lines.length) { b.style.opacity = 0; return; }
  const a = Math.min(...lines), z = Math.max(...lines);
  b.style.opacity = 1; b.setAttribute('y', CP.y + 30 + a * CP.lh - 14); b.setAttribute('height', (z - a + 1) * CP.lh);
}
let IOL = [];
function ioRender(api) {
  for (let i = 0; i < IO.n; i++) { const e = api.q('#x6o' + i); if (!e) return; const l = IOL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x6-io ' + (l?.c || '')); }
  const c = api.q('#x6cur'); if (c) c.setAttribute('y', IO.y + 40 + Math.min(IOL.length, IO.n - 1) * IO.lh - 13);
}
function ioSet(api, lines) { IOL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-IO.n); ioRender(api); }
function ioPush(api, t, c) { IOL.push({t, c}); if (IOL.length > IO.n) IOL.shift(); ioRender(api); }

/* ---- board state and motion ---- */
const S = {v: 3.299, a: 12.5, on: true, act: 0, flash: 0};
let ph = 0;
function railShow(api) {
  const v = api.q('#x6rv'), a = api.q('#x6ra');
  if (v) v.textContent = S.on ? S.v.toFixed(3) + ' V' : '0.000 V';
  if (a) a.textContent = S.on ? S.a.toFixed(2) + ' A' : '0.00 A';
  api.q('#x6vrm')?.setAttribute('class', S.on ? '' : 'x6-off');
}
function frame(api, dt) {
  ph += dt;
  const f = (ph / 22) % 40;
  const sda = api.q('#x6sdaf'), scl = api.q('#x6sclf');
  if (sda) sda.setAttribute('stroke-dashoffset', (S.act > 0 ? -f * 2 : -f * .4).toFixed(1));
  if (scl) scl.setAttribute('stroke-dashoffset', (-f * (S.act > 0 ? 3 : .6)).toFixed(1));
  if (S.act > 0) S.act -= dt;
  const led = api.q('#x6pwr'); if (led) led.setAttribute('class', S.on ? 'x6-led on' : (Math.sin(ph / 120) > 0 ? 'x6-led bad' : 'x6-led'));
  const hb = api.q('#x6hb'); if (hb) hb.setAttribute('class', Math.sin(ph / 300) > 0 ? 'x6-led on' : 'x6-led');
  const c = api.q('#x6cur'); if (c) c.style.opacity = Math.sin(ph / 160) > 0 ? 1 : 0;
  const sc = api.q('#x6scan'); if (sc && SCAN.on) { SCAN.a = (SCAN.a + dt / 30) % 0x78; scanAt(api, Math.floor(SCAN.a)); }
}
async function run(api, ms) { let last = 0; await api.tween(ms, (e, k) => { frame(api, (k - last) * ms); last = k; }); }
function pill(api, id, s, cls) {
  const g = api.q('#' + id), t = g.querySelector('text'); t.textContent = s;
  const w = Math.max(30, t.getComputedTextLength() + 18);
  g.querySelector('rect').setAttribute('width', w); g.setAttribute('class', 'x6-pk ' + cls); g.dataset.w = w;
}
async function travel(api, id, pts, ms) {
  const g = api.q('#' + id); let last = 0; S.act = ms;
  await api.tween(ms, (e, k) => { const [x, y] = ptAt(pts, k), w = +g.dataset.w || 40; g.setAttribute('transform', `translate(${(x - w / 2).toFixed(1)},${(y - 12).toFixed(1)})`); g.style.opacity = k > .92 ? (1 - k) * 12 : Math.min(1, k * 10); frame(api, (k - last) * ms); last = k; });
  g.style.opacity = 0;
}
const hp = (api, ids) => api.qa('.x6-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chip = (api, t, c) => api.chip(528, 250, t, c || '');

/* transaction: kind 'rq' (program asks chip) / 'rp' (chip answers) / 'wr' (write) */
const M = {q: [], cur: null};
const tx = (kind, wire, opt = {}) => ({kind, wire, addr: 0x40, ...opt});
async function xmit(api, t, first) {
  if (first) { if (t.hlines) hl(api, t.hlines); if (t.pre) t.pre(api); }
  if (t.wire) {
    const id = t.kind === 'rp' ? 'x6rp' : 'x6rq', p = reqPath(t.addr);
    pill(api, id, t.wire, t.kind === 'wr' ? 'w' : t.kind === 'rp' ? 'r' : 's');
    await travel(api, id, t.kind === 'rp' ? p.slice().reverse() : p, t.ms || 900);
  }
  if (first) { if (t.io) [].concat(t.io).forEach(l => ioPush(api, l[0], l[1])); if (t.chip) chip(api, t.chip, t.chipc); if (t.after) t.after(api); }
  await run(api, 300);
}
async function loopStep(api) {
  if (M.q.length) { M.cur = M.q.shift(); await xmit(api, M.cur, true); }
  else if (M.cur && !M.cur.once && M.cur.wire) await xmit(api, M.cur, false);
  else await run(api, 900);
}
function diag(api, k) { for (let j = 0; j < 4; j++) { const g = api.q('#x6d' + j); if (g) g.style.display = j === k ? '' : 'none'; } }

/* ---- diagram updaters ---- */
const SCAN = {on: false, a: 3, shown: 0x77};
const cellXY = a => [584 + (a & 15) * 26, 68 + (a >> 4) * 14.5];
function scanAt(api, a) {
  if (a < 3) a = 3;
  const [x, y] = cellXY(a), r = api.q('#x6scan');
  r.setAttribute('x', x - 3); r.setAttribute('y', y - 12);
  gridFill(api, a);
}
function gridFill(api, upto) {
  for (let a = 0; a < 0x80; a++) { const e = api.q('#x6g' + a); if (e) { e.textContent = a <= upto ? cell(a) : ''; e.setAttribute('class', 'x6-gc' + (DEVS[a] ? (DEVS[a].s === 'UU' ? ' uu' : ' hit') : '')); } }
}
function wordShow(api, lo, hi, wrong) {
  api.q('#x6b0').textContent = hx(lo); api.q('#x6b1').textContent = hx(hi);
  const w = hi << 8 | lo, bad = lo << 8 | hi;
  api.q('#x6w').textContent = hx(w, 4); api.q('#x6wd').textContent = '= ' + w;
  const r = api.q('#x6wrong'); r.textContent = `ต่อผิดลำดับ (สูงก่อน) ได้ ${hx(bad, 4)} = ${bad}`; r.style.opacity = wrong ? 1 : 0;
}
function l16Show(api, mode, raw, noSigned) {
  const b = bin(mode, 8);
  for (let i = 0; i < 8; i++) api.q('#x6m' + i).textContent = b[i];
  const md = mode >> 5, e5 = mode & 0x1F, exp = noSigned ? e5 : signed(e5, 5);
  api.q('#x6mt').textContent = `VOUT_MODE (0x20) = ${hx(mode)}`;
  api.q('#x6mmode').textContent = `โหมด ${bin(md, 3)}${md ? ' ไม่ใช่ linear' : ''}`;
  api.q('#x6mexp').textContent = noSigned ? `ลืม signed: ${e5}` : `เลขชี้กำลัง = ${exp}`;
  api.q('#x6vt').textContent = `READ_VOUT (0x8B) = ${hx(raw, 4)} = ${raw}`;
  const v = raw * 2 ** exp;
  api.q('#x6vr').textContent = md ? 'assert หยุดโปรแกรม' : `${raw} × 2^${exp} = ${fmtV(v)}`;
  api.q('#x6vbox').setAttribute('class', 'x6-res' + (md || noSigned ? ' bad' : ''));
}
const fmtV = v => Math.abs(v) >= 1e5 ? v.toExponential(3) + ' V' : v.toFixed(3) + ' V';
function l11Show(api, w) {
  const b = bin(w, 16);
  for (let i = 0; i < 16; i++) api.q('#x6i' + i).textContent = b[i];
  const N = signed(w >> 11, 5), Y = signed(w & 0x7FF, 11);
  api.q('#x6it').textContent = `READ_IOUT (0x8C) = ${hx(w, 4)}`;
  api.q('#x6in').textContent = `5 บิต = ${N}`; api.q('#x6iy').textContent = `11 บิต = ${Y}`;
  api.q('#x6ir').textContent = `${Y} × 2^${N} = ${+(Y * 2 ** N).toFixed(4)} A`;
}

/* ================= cards ================= */
let cBus = '1', cAddr = '0x40';
function cardScan(api) {
  const bus = /^\d{1,2}$/.test(cBus.trim()) ? +cBus : null, a = parseHex(cAddr);
  let msg;
  if (bus == null) msg = 'ใส่เลขบัสเป็นตัวเลข';
  else if (a == null || a > 0x7F) msg = 'ใส่ที่อยู่เป็นเลขฐานสิบหก เช่น 0x40';
  else if (a < 0x03 || a > 0x77) msg = `${api.res('ไม่ได้สแกน', 'may')} i2cdetect ปกติถามแค่ 0x03 ถึง 0x77 ที่อยู่นอกช่วงนี้เป็นที่อยู่สงวน`;
  else if (bus !== 1) msg = `${api.res('คนละบัส', 'may')} ตารางตัวอย่างเป็นของบัส 1 บัส ${bus} คือไฟล์ /dev/i2c-${bus} ต้องสแกนแยก`;
  else if (DEVS[a]?.s === 'UU') msg = `${api.res('UU', 'may')} ${DEVS[a].n} ที่ ${hx(a)} มี driver ใช้อยู่แล้ว ให้ข้ามไป อย่าใช้ -f บังคับ`;
  else if (DEVS[a]) msg = `${api.res(DEVS[a].s, 'ok')} มีชิปตอบที่ ${hx(a)} คือ${DEVS[a].n}ในบอร์ดตัวอย่าง`;
  else msg = `${api.res('--', 'bad')} ไม่มีชิปตอบที่ ${hx(a)} ตรวจที่อยู่กับ schematic อีกครั้ง`;
  api.cardA('หาที่อยู่ก่อนใส่ในโค้ด', 'บอร์ดตัวอย่าง บัส 1', `<label class="x6-row">BUS = <input id="x6bus" value="${E(cBus)}" inputmode="numeric" aria-label="เลขบัส"> ADDR = <input id="x6adr" value="${E(cAddr)}" autocomplete="off" spellcheck="false" aria-label="ที่อยู่"></label>
   <div class="defs" style="padding-top:0">${['0x40', '0x48', '0x50', '0x41'].map(x => `<button data-a="${x}" aria-pressed="${x === cAddr}">${x}</button>`).join('')}</div>
   <p class="defnote">SMBus(${bus ?? '?'}) เปิดไฟล์ <code>/dev/i2c-${bus ?? 'N'}</code><br>${msg}</p>`);
  const keep = id => { const el = document.getElementById(id), pos = el.selectionStart; cardScan(api); const n = document.getElementById(id); n.focus(); n.setSelectionRange(pos, pos); };
  api.A.oninput = e => { if (e.target.id === 'x6bus') { cBus = e.target.value; keep('x6bus'); } if (e.target.id === 'x6adr') { cAddr = e.target.value; keep('x6adr'); } };
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; cAddr = b.dataset.a; cardScan(api); };
}
let cLo = '0x99', cHi = '0x06', cWrong = false;
function cardWord(api) {
  const lo = parseHex(cLo), hi = parseHex(cHi), ok = lo != null && hi != null && lo < 256 && hi < 256;
  const w = ok ? hi << 8 | lo : 0, bad = ok ? lo << 8 | hi : 0;
  api.cardA('ต่อสองไบต์เป็น word', 'ไบต์ต่ำมาก่อนบนสาย', `<label class="x6-row">ไบต์แรก (ต่ำ) <input id="x6lo" value="${E(cLo)}" autocomplete="off" spellcheck="false" aria-label="ไบต์ต่ำ"> ไบต์ที่สอง (สูง) <input id="x6hi" value="${E(cHi)}" autocomplete="off" spellcheck="false" aria-label="ไบต์สูง"></label>
   <div class="defs" style="padding-top:0"><button data-w="1" aria-pressed="${cWrong}">${cWrong ? 'ต่อเองแบบไบต์สูงก่อน' : 'ให้ read_word_data ต่อให้'}</button></div>
   <p class="defnote">${!ok ? 'ใส่ไบต์ละสองหลักฐานสิบหก เช่น 0x99' : cWrong ? `${api.res(hx(bad, 4) + ' = ' + bad, 'bad')} ต่อผิดลำดับ ค่าที่ได้ผิดไปมาก` : `${api.res(hx(w, 4) + ' = ' + w, 'ok')} read_word_data และ i2cget แบบ w ต่อให้ในลำดับนี้แล้ว`}</p>`);
  const keep = id => { const el = document.getElementById(id), pos = el.selectionStart; cardWord(api); const n = document.getElementById(id); n.focus(); n.setSelectionRange(pos, pos); };
  api.A.oninput = e => { if (e.target.id === 'x6lo') { cLo = e.target.value; keep('x6lo'); } if (e.target.id === 'x6hi') { cHi = e.target.value; keep('x6hi'); } };
  api.A.onclick = e => { if (!e.target.closest('[data-w]')) return; cWrong = !cWrong; cardWord(api); };
  if (ok) wordShow(api, lo, hi, cWrong);
}
let cMode = '0x17', cRaw = '0x0699', cNoS = false;
function cardL16(api) {
  const mode = parseHex(cMode), raw = parseHex(cRaw), ok = mode != null && mode < 256 && raw != null;
  let out = 'ใส่ค่าเป็นเลขฐานสิบหก';
  if (ok) {
    const md = mode >> 5, e5 = mode & 0x1F, exp = cNoS ? e5 : signed(e5, 5), v = raw * 2 ** exp;
    out = `บิต <code>${bin(mode, 8).slice(0, 3)} ${bin(mode, 8).slice(3)}</code> โหมด ${bin(md, 3)} เลขชี้กำลัง ${cNoS ? e5 + ' (ไม่ได้ผ่าน signed)' : `signed(${e5}, 5) = ${exp}`}<br>` +
      (md ? `${api.res('AssertionError', 'bad')} VOUT_MODE ไม่ใช่โหมด linear โปรแกรมหยุดก่อนคำนวณ` : cNoS ? `${api.res(fmtV(v), 'bad')} ลืมแปลงเป็นเลขติดลบ ได้ค่าที่เป็นไปไม่ได้` : `${api.res(fmtV(v), 'ok')} ${raw} × 2^${exp}`);
  }
  api.cardA('ถอดแรงดัน LINEAR16', 'ใช้ VOUT_MODE ช่วย', `<label class="x6-row">VOUT_MODE <input id="x6md" value="${E(cMode)}" autocomplete="off" spellcheck="false" aria-label="VOUT_MODE"> READ_VOUT <input id="x6rw" value="${E(cRaw)}" autocomplete="off" spellcheck="false" aria-label="READ_VOUT"></label>
   <div class="defs" style="padding-top:0"><button data-p="a">ค่าในหน้า (0x17, 0x0699)</button><button data-p="b">โหมดไม่ใช่ linear (0x57)</button><button data-n="1" aria-pressed="${cNoS}">${cNoS ? 'ลืม signed()' : 'ใช้ signed()'}</button></div>
   <p class="defnote">${out}</p>`);
  const keep = id => { const el = document.getElementById(id), pos = el.selectionStart; cardL16(api); const n = document.getElementById(id); n.focus(); n.setSelectionRange(pos, pos); };
  api.A.oninput = e => { if (e.target.id === 'x6md') { cMode = e.target.value; keep('x6md'); } if (e.target.id === 'x6rw') { cRaw = e.target.value; keep('x6rw'); } };
  api.A.onclick = e => { const b = e.target.closest('[data-p],[data-n]'); if (!b) return; if (b.dataset.p === 'a') { cMode = '0x17'; cRaw = '0x0699'; } if (b.dataset.p === 'b') cMode = '0x57'; if (b.dataset.n) cNoS = !cNoS; cardL16(api); };
  if (ok) l16Show(api, mode, raw, cNoS);
}
let cW = '0xF032';
function cardL11(api) {
  const w = parseHex(cW), ok = w != null;
  const N = ok ? signed(w >> 11, 5) : 0, Y = ok ? signed(w & 0x7FF, 11) : 0;
  api.cardA('ถอดกระแส LINEAR11', 'ทั้งสองส่วนมีเครื่องหมาย', `<label class="x6-row">READ_IOUT <input id="x6iw" value="${E(cW)}" autocomplete="off" spellcheck="false" aria-label="READ_IOUT"></label>
   <div class="defs" style="padding-top:0">${['0xF032', '0xF064', '0xE8C8'].map(x => `<button data-w="${x}" aria-pressed="${x === cW}">${x}</button>`).join('')}</div>
   <p class="defnote">${ok ? `บิต <code>${bin(w, 16).slice(0, 5)} ${bin(w, 16).slice(5)}</code><br>5 บิตบน = ${w >> 11} ผ่าน signed ได้ ${N}<br>11 บิตล่าง = ${w & 0x7FF} ผ่าน signed ได้ ${Y}<br>${api.res(+(Y * 2 ** N).toFixed(4) + ' A', 'ok')} ${Y} × 2^${N} (สองค่าหลังเป็นตัวอย่างที่คำนวณขึ้น)` : 'ใส่ค่า 16 บิตเป็นเลขฐานสิบหก'}</p>
   <p class="defnote"><b class="x6-bad">ไม่มีปุ่มเขียน</b> การเขียนด้วย i2cset ต้องมีขั้นตอนที่อนุมัติแล้ว และถามพี่ที่หน้างานทุกครั้ง</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x6iw') return; cW = e.target.value; const pos = e.target.selectionStart; cardL11(api); const n = document.getElementById('x6iw'); n.focus(); n.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; cW = b.dataset.w; cardL11(api); };
  if (ok && w < 0x10000) l11Show(api, w);
}
const CARDS = [cardScan, cardWord, cardL16, cardL11];

/* ================= cues ================= */
async function scanDemo(api) {
  SCAN.on = true; gridFill(api, -1); hp(api, ['x6hd0']);
  ioPush(api, '$ i2cdetect -y 1', 's');
  for (const a of [0x40, 0x48, 0x50]) { pill(api, 'x6rq', hx(a) + ' ?', 's'); await travel(api, 'x6rq', reqPath(a), 650); }
}
const CUE = [
  [a => { hl(a, []); hp(a, ['x6hbus']); chip(a, 'สองเส้น SDA และ SCL ต่อทุกชิป'); M.q.push(tx('rq', 'SDA SCL', {once: true})); a.pan(800); },
   a => { hp(a, ['x6h40', 'x6h48', 'x6h50']); chip(a, 'แต่ละชิปมีที่อยู่ของตัวเอง (ตัวอย่าง)'); },
   a => { hl(a, [1]); hp(a, ['x6hbmc']); ioPush(a, '$ i2cdetect -l', 's'); ioPush(a, 'i2c-1   i2c   (ตัวอย่าง)', 'r'); chip(a, 'บัส 1 คือ /dev/i2c-1'); a.pan(250); },
   a => { hl(a, []); fire(scanDemo(a)); a.pan(800); },
   a => { SCAN.on = false; gridFill(a, 0x77); hp(a, ['x6hd0']); const r = a.q('#x6scan'); const [x, y] = cellXY(0x50); r.setAttribute('x', x - 3); r.setAttribute('y', y - 13); chip(a, '40 48 = มีชิปตอบ   UU = driver ใช้อยู่   -- = ไม่มี'); },
   a => { hp(a, ['x6hbus']); chip(a, 'man page: สแกนแล้วบัสอาจสับสน ใช้กับบอร์ดที่พี่บอกว่าใช้ได้', 'may'); },
   a => { hl(a, [2, 10]); hp(a, ['x6h40']); chip(a, 'PMBus = คำสั่งมาตรฐานของชิปคุมไฟ บนบัสเดียวกัน'); M.q.push(tx('rq', 'PMBus', {})); a.pan(250); }],
  [a => { hl(a, [11]); hp(a, ['x6h40']); M.q.push(tx('rq', '0x40 อ่าน 0x20', {once: true}), tx('rp', '0x17', {io: [['mode = 0x17', 'r']], chip: 'read_byte_data คืนหนึ่งไบต์'})); a.pan(800); },
   a => { hl(a, []); ioPush(a, '$ i2cget -y 1 0x40 0x20', 's'); ioPush(a, '0x17', 'r'); chip(a, 'ท้ายคำสั่ง b = ไบต์  w = word'); a.pan(250); },
   a => { hl(a, [14, 15]); M.q.push(tx('rq', '0x40 อ่าน 0x8B', {once: true})); a.pan(800); },
   a => { hp(a, ['x6hd1']); wordShow(a, 0x99, 0x06, false); M.q.push(tx('rp', '0x99', {once: true, chip: 'ไบต์ต่ำมาก่อน'}), tx('rp', '0x06', {once: true, chip: 'แล้วจึงไบต์สูง'})); },
   a => { ioPush(a, '$ i2cget -y 1 0x40 0x8b w', 's'); ioPush(a, '0x0699', 'r'); chip(a, 'read_word_data ต่อให้แล้ว ได้ 0x0699 = 1689'); M.q.push(tx('rq', '0x40 อ่าน 0x8B', {})); },
   a => { wordShow(a, 0x99, 0x06, true); chip(a, 'ต่อเองผิดลำดับ ได้ 0x9906 ผิดไปมาก', 'bad'); },
   a => { hp(a, []); wordShow(a, 0x99, 0x06, false); hl(a, [14, 15]); chip(a, 'ค่า word ยังเป็นเลขดิบ ต้องถอดก่อน'); }],
  [a => { hl(a, [11]); hp(a, ['x6hd2']); l16Show(a, 0x17, 0x0699); S.v = 0; railShow(a); M.q.push(tx('rq', '0x40 อ่าน 0x20', {once: true}), tx('rp', '0x17', {once: true, io: [['mode = 0x17', 'r']]})); a.pan(800); },
   a => { hl(a, [12]); hp(a, ['x6hmode']); chip(a, 'สามบิตบน 000 = โหมด linear'); },
   a => { hl(a, [3, 4, 5, 6, 13]); hp(a, ['x6hexp']); chip(a, '10111 = 23   23 − 32 = −9'); a.pan(250); },
   a => { hl(a, [14, 15]); hp(a, ['x6hd2', 'x6hrail']); M.q.push(tx('rq', '0x40 อ่าน 0x8B', {once: true}), tx('rp', '0x0699', {io: [['raw = 0x0699 = 1689', 'r'], ['vout = 3.299', 'r']], after: a2 => { S.v = 1689 * 2 ** -9; railShow(a2); }, chip: '1689 × 2^−9 = 3.299 V'})); a.pan(800); },
   a => { l16Show(a, 0x17, 0x0699, true); hp(a, ['x6hd2']); chip(a, 'ลืม signed: 1689 × 2^23 เป็นไปไม่ได้', 'bad'); },
   a => { l16Show(a, 0x17, 0x0699); hl(a, [11, 14, 15]); hp(a, []); chip(a, 'อ่านทั้ง VOUT_MODE และ READ_VOUT เสมอ'); }],
  [a => { hl(a, [16]); hp(a, ['x6hd3']); l11Show(a, 0xF032); S.a = 0; railShow(a); M.q.push(tx('rq', '0x40 อ่าน 0x8C', {once: true}), tx('rp', '0x32', {once: true}), tx('rp', '0xF0', {once: true})); a.pan(800); },
   a => { hl(a, [7, 8, 9]); chip(a, 'signed() ทั้ง 5 บิตบน และ 11 บิตล่าง'); a.pan(250); },
   a => { hl(a, [16]); hp(a, ['x6hd3', 'x6hrail']); S.a = linear11(0xF032); railShow(a); chip(a, '50 × 2^−2 = 12.5 A'); a.pan(800); },
   a => { hl(a, [17]); hp(a, ['x6hio']); ioPush(a, '$ python3 read_rail.py', 's'); ioPush(a, '3.299 V  12.50 A', 'r'); a.pan(250); },
   a => { hl(a, []); hp(a, []); chip(a, 'TI UCD90320: บางรุ่นไม่ตรงมาตรฐาน เปิด datasheet', 'may'); },
   a => { hp(a, ['x6hrail']); a.q('#x6warn').style.opacity = 1; M.q.push(tx('wr', 'i2cset -y 1 0x40 ...', {once: true, after: a2 => { S.on = false; railShow(a2); }, io: [['$ i2cset -y 1 0x40 ...   (ห้ามทำเอง)', 'e'], ['ราง 3V3 ดับ บอร์ดดับ', 'e']], chip: 'เขียนผิดตัว: แรงดันเปลี่ยนหรือรางดับ', chipc: 'bad'})); a.pan(800); },
   a => { chip(a, '-f บังคับใช้ชิปที่ driver จับ   -y ทำทันทีไม่ถาม', 'bad'); },
   a => { S.on = true; railShow(a); hl(a, [10]); hp(a, []); a.q('#x6warn').style.opacity = 1; chip(a, 'อ่านได้ เขียนต้องมีขั้นตอนที่อนุมัติ และถามพี่ทุกครั้ง'); }]];

/* ================= lab ================= */
const LB = {cur: null, busy: false, read: false, done: 0, broke: false, res: null};
function newChip() {
  const exp = -[9, 10, 11, 12][Math.floor(Math.random() * 4)];
  const vt = [0.9, 1.0, 1.2, 1.8, 3.3][Math.floor(Math.random() * 5)];
  const raw = Math.round(vt * 2 ** -exp) + Math.floor(Math.random() * 7) - 3;
  const N = -[1, 2, 3][Math.floor(Math.random() * 3)], Y = 20 + Math.floor(Math.random() * 180);
  const iw = ((N & 0x1F) << 11) | (Y & 0x7FF);
  return {mode: exp & 0x1F, raw, iw, v: raw * 2 ** exp, a: linear11(iw)};
}
function labCard(api) {
  const c = LB.cur;
  api.cardA('ถอดค่าจากชิปด้วยตัวเอง', 'ค่าสุ่มทุกบอร์ด', `<p class="defnote">${LB.read ? `ชิปตอบมาว่า <code>mode = ${hx(c.mode)}</code> <code>READ_VOUT = ${hx(c.raw, 4)}</code> <code>READ_IOUT = ${hx(c.iw, 4)}</code>` : 'กดปุ่ม <b>อ่านชิป</b> ด้านบนก่อน โปรแกรมจะอ่านสามค่าจากชิป 0x40'}</p>
   <label class="x6-row">แรงดัน <input id="x6lv" inputmode="decimal" autocomplete="off" aria-label="แรงดัน" ${LB.read ? '' : 'disabled'}> V   กระแส <input id="x6la" inputmode="decimal" autocomplete="off" aria-label="กระแส" ${LB.read ? '' : 'disabled'}> A</label>
   <div class="defs" style="padding-top:0"><button data-c="1" ${LB.read ? '' : 'disabled'}>ตรวจคำตอบ</button><button data-x="1" class="x6-tempt">ปรับแรงดันเองด้วย i2cset</button></div>
   <p class="defnote" id="x6lmsg">${LB.res ? LB.res : ''}</p>`);
  api.A.onclick = e => {
    if (e.target.closest('[data-x]')) { fire(labWrite(api)); return; }
    if (!e.target.closest('[data-c]') || !LB.read) return;
    const v = parseFloat(document.getElementById('x6lv').value), a = parseFloat(document.getElementById('x6la').value);
    const okV = Math.abs(v - c.v) <= 0.002, okA = Math.abs(a - c.a) <= Math.max(0.01, Math.abs(c.a) * .005);
    const m = document.getElementById('x6lmsg');
    m.innerHTML = `${api.res(okV ? 'แรงดันถูก' : 'แรงดันยังไม่ถูก', okV ? 'ok' : 'bad')} ${api.res(okA ? 'กระแสถูก' : 'กระแสยังไม่ถูก', okA ? 'ok' : 'bad')}`;
    if (okV && okA) { LB.done++; LB.read = false; S.v = c.v; S.a = c.a; railShow(api); ioPush(api, `${c.v.toFixed(3)} V  ${c.a.toFixed(2)} A`, 'r'); LB.res = `${api.res('ถูกทั้งสองค่า', 'ok')} ลองอ่านบอร์ดถัดไป`; LB.cur = newChip(); labCard(api); }
    api.side(labSide(api, okV ? null : c, okA ? null : c));
  };
}
async function labRun(api) {
  if (LB.busy) return; LB.busy = true;
  try {
    if (!LB.cur) LB.cur = newChip();
    const c = LB.cur; S.on = true; S.v = 0; S.a = 0; railShow(api); LB.res = null; LB.read = false;
    ioPush(api, '$ python3 read_raw.py', 's');
    for (const [rq, rp, h, io] of [['0x40 อ่าน 0x20', hx(c.mode), 5, `mode = ${hx(c.mode)}`], ['0x40 อ่าน 0x8B', hx(c.raw, 4), 6, `READ_VOUT = ${hx(c.raw, 4)}`], ['0x40 อ่าน 0x8C', hx(c.iw, 4), 7, `READ_IOUT = ${hx(c.iw, 4)}`]]) {
      await xmit(api, tx('rq', rq, {hlines: [h]}), true);
      await xmit(api, tx('rp', rp, {io: [[io, 'r']]}), true);
    }
    l16Show(api, c.mode, c.raw); api.q('#x6mexp').textContent = 'เลขชี้กำลัง = ?'; api.q('#x6vr').textContent = `${c.raw} × 2^? = ? V`; LB.read = true; labCard(api); api.side(labSide(api));
    chip(api, 'คำนวณแรงดันและกระแส แล้วใส่ในการ์ด');
  } finally { LB.busy = false; }
}
async function labWrite(api) {
  if (LB.busy) return; LB.busy = true;
  try {
    LB.broke = true; diag(api, 3); api.q('#x6warn').style.opacity = 1;
    await xmit(api, tx('wr', 'i2cset -y 1 0x40 ...', {after: a => { S.on = false; railShow(a); }, io: [['$ i2cset -y 1 0x40 ...', 'e'], ['ราง 3V3 ดับ บอร์ดดับ (จำลอง)', 'e']], chip: 'เขียนเองโดยไม่มีขั้นตอนที่อนุมัติ รางดับ', chipc: 'bad'}), true);
    LB.res = `${api.res('ห้ามทำ', 'bad')} บอร์ดจริงอาจดับหรือชิปเสียหาย ต้องมีขั้นตอนที่อนุมัติแล้ว และถามพี่ทุกครั้ง กดอ่านชิปเพื่อเริ่มใหม่`;
    LB.read = false; labCard(api); api.side(labSide(api));
  } finally { LB.busy = false; }
}
function labSide(api, badV, badA) {
  const tip = [];
  if (badV) tip.push(`แรงดัน: mode ${hx(badV.mode)} ห้าบิตล่าง = ${badV.mode & 0x1F} ผ่าน signed แล้วเป็นเลขชี้กำลัง แล้วคูณกับ ${badV.raw}`);
  if (badA) tip.push(`กระแส: แยก ${hx(badA.iw, 4)} เป็นห้าบิตบนกับสิบเอ็ดบิตล่าง แล้ว signed ทั้งสองส่วน`);
  return `<div class="blk"><h4 style="margin:0 0 8px">กติกาจากหน้า 06</h4><ul class="x6-ck"><li>เลขชี้กำลังของแรงดันอยู่ที่ VOUT_MODE</li><li>LINEAR11 มีเครื่องหมายทั้งสองส่วน</li><li>อ่านได้ ไม่เขียนด้วย i2cset เอง</li></ul></div>
   <div class="blk"><p class="result">ถอดถูกแล้ว <b>${LB.done}</b> บอร์ด${LB.broke ? ' <b class="x6-bad">และเคยกด i2cset</b>' : ''}</p>${tip.length ? `<ul class="x6-ck">${tip.map(t => `<li>${E(t)}</li>`).join('')}</ul>` : ''}</div>`;
}

/* ================= drawing ================= */
function boardSVG() {
  const {x, y, w, h} = BD;
  let s = `<rect class="x6-pcbs" x="${x + 6}" y="${y + 6}" width="${w}" height="${h}" rx="8"/><rect class="x6-pcb" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  for (const [hx_, hy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) s += `<circle class="x6-hole" cx="${hx_}" cy="${hy}" r="6"/>`;
  // BMC / CPU running Linux
  s += `<rect class="x6-chip" x="${BMC.x}" y="${BMC.y}" width="${BMC.w}" height="${BMC.h}" rx="4"/><circle class="x6-pin1" cx="${BMC.x + 10}" cy="${BMC.y + 10}" r="3"/>`;
  s += `<text class="x6-chipt" x="${BMC.x + BMC.w / 2}" y="${BMC.y + 38}" text-anchor="middle">CPU / BMC</text><text class="x6-chipt2" x="${BMC.x + BMC.w / 2}" y="${BMC.y + 58}" text-anchor="middle">Linux</text>`;
  s += `<text class="x6-chipt3" x="${BMC.x + BMC.w / 2}" y="${BMC.y + 74}" text-anchor="middle">/dev/i2c-1</text><circle id="x6hb" class="x6-led" cx="${BMC.x + BMC.w - 12}" cy="${BMC.y + BMC.h - 12}" r="4"/>`;
  s += `<rect class="x6-hl" id="x6hbmc" x="${BMC.x - 6}" y="${BMC.y - 6}" width="${BMC.w + 12}" height="${BMC.h + 12}" rx="8"/>`;
  // power stage (VRM-like): rail readout, chokes, MOSFETs, caps
  s += `<g id="x6vrm"><rect class="x6-rail" x="${RAIL.x}" y="${RAIL.y}" width="96" height="58" rx="6"/><text class="x6-silk" x="${RAIL.x + 8}" y="${RAIL.y + 16}">ราง 3V3</text><text class="x6-rv" id="x6rv" x="${RAIL.x + 8}" y="${RAIL.y + 36}">3.299 V</text><text class="x6-ra" id="x6ra" x="${RAIL.x + 8}" y="${RAIL.y + 52}">12.50 A</text>`;
  for (let k = 0; k < 4; k++) { const cx = 806 + k * 50; s += `<rect class="x6-hs" x="${cx}" y="290" width="40" height="22" rx="2"/>` + Array.from({length: 6}, (_, j) => `<line class="x6-fin" x1="${cx + 4 + j * 6.4}" y1="292" x2="${cx + 4 + j * 6.4}" y2="310"/>`).join('') + `<rect class="x6-choke" x="${cx + 3}" y="318" width="34" height="30" rx="3"/><text class="x6-chk" x="${cx + 20}" y="337" text-anchor="middle">R47</text><circle class="x6-cap" cx="${cx + 20}" cy="368" r="9"/><circle class="x6-capt" cx="${cx + 20}" cy="368" r="4"/>`; }
  s += `<text class="x6-silk2" x="806" y="400">วงจรจ่ายไฟ (ภาพจำลอง)</text></g>`;
  s += `<path class="x6-trace" d="M${CHX[0x40] + 60},${CHY} L${CHX[0x40] + 60},392 L1006,392 L1006,330 L1002,330"/>`;
  s += `<rect class="x6-hl" id="x6hrail" x="${RAIL.x - 5}" y="${RAIL.y - 5}" width="106" height="68" rx="8"/>`;
  // bus
  s += `<path class="x6-bus sda" d="M592,${BMC.y + BMC.h} L592,${SDA} L1000,${SDA}"/><path class="x6-bus scl" d="M626,${BMC.y + BMC.h} L626,${SCL} L1000,${SCL}"/>`;
  s += `<path class="x6-flow sda" id="x6sdaf" d="M592,${BMC.y + BMC.h} L592,${SDA} L1000,${SDA}"/><path class="x6-flow scl" id="x6sclf" d="M626,${BMC.y + BMC.h} L626,${SCL} L1000,${SCL}"/>`;
  s += `<text class="x6-bl sda" x="600" y="${SDA - 6}">SDA</text><text class="x6-bl scl" x="634" y="${SCL + 16}">SCL</text>`;
  s += `<rect class="x6-hl" id="x6hbus" x="584" y="${SDA - 12}" width="424" height="${SCL - SDA + 24}" rx="6"/>`;
  for (const a of [0x50, 0x48, 0x40]) {
    const cx = CHX[a], d = DEVS[a];
    s += `<line class="x6-bus sda thin" x1="${cx + 22}" y1="${SDA}" x2="${cx + 22}" y2="${CHY}"/><line class="x6-bus scl thin" x1="${cx + 48}" y1="${SCL}" x2="${cx + 48}" y2="${CHY}"/><circle class="x6-dot sda" cx="${cx + 22}" cy="${SDA}" r="3.5"/><circle class="x6-dot scl" cx="${cx + 48}" cy="${SCL}" r="3.5"/>`;
    s += `<rect class="x6-chip" x="${cx}" y="${CHY}" width="76" height="46" rx="3"/><text class="x6-addr" x="${cx + 38}" y="${CHY + 20}" text-anchor="middle">${hx(a)}</text><text class="x6-chipt3" x="${cx + 38}" y="${CHY + 38}" text-anchor="middle">${a === 0x50 ? 'EEPROM' : a === 0x48 ? 'TEMP' : 'PMBus'}</text>`;
    s += `<text class="x6-silk2" x="${cx + 38}" y="${CHY + 64}" text-anchor="middle">${d.n}</text><rect class="x6-hl" id="x6h${a.toString(16)}" x="${cx - 5}" y="${CHY - 5}" width="86" height="76" rx="7"/>`;
  }
  s += `<circle id="x6pwr" class="x6-led on" cx="${x + w - 30}" cy="${y + h - 22}" r="5"/><text class="x6-silk" x="${x + w - 42}" y="${y + h - 18}" text-anchor="end">PWR</text>`;
  s += `<text class="x6-silk2" x="${x + 18}" y="${y + h - 16}">บอร์ด (ตัวอย่าง) ที่อยู่ตาม schematic จริง</text>`;
  return s;
}
function diagSVG() {
  let s = `<rect class="x6-dpan" x="516" y="10" width="514" height="224" rx="6"/>`;
  // d0 i2cdetect grid
  let d = `<rect class="x6-term" x="526" y="18" width="494" height="166" rx="5"/><text class="x6-tt" x="536" y="34">$ i2cdetect -y 1</text>`;
  d += `<rect id="x6scan" class="x6-scan" x="-40" y="0" width="22" height="16" rx="2"/>`;
  for (let c = 0; c < 16; c++) d += `<text class="x6-gh" x="${584 + c * 26 + 4}" y="52">${c.toString(16)}</text>`;
  for (let r = 0; r < 8; r++) {
    d += `<text class="x6-gh" x="540" y="${68 + r * 14.5}">${r.toString(16)}0:</text>`;
    for (let c = 0; c < 16; c++) { const a = r * 16 + c, [cx, cy] = cellXY(a); d += `<text class="x6-gc" id="x6g${a}" x="${cx.toFixed(1)}" y="${cy}"></text>`; }
  }
  d += `<text class="x6-lg hit" x="530" y="204">40 48 = มีชิปตอบ</text><text class="x6-lg uu" x="680" y="204">UU = มี driver ใช้อยู่ ข้ามไป</text><text class="x6-lg" x="880" y="204">-- = ไม่มีชิปตอบ</text>`;
  d += `<text class="x6-dt" x="530" y="226">ช่วงที่ถาม 0x03 ถึง 0x77   -y = ไม่ถามยืนยัน   ตารางนี้เป็นตัวอย่าง</text>`;
  d += `<rect class="x6-hl" id="x6hd0" x="522" y="14" width="502" height="174" rx="7"/>`;
  s += `<g id="x6d0">${d}</g>`;
  // d1 word
  d = `<text class="x6-dtb" x="530" y="36">บนสาย: ไบต์ต่ำมาก่อน</text>`;
  d += `<rect class="x6-byte lo" x="530" y="50" width="86" height="40" rx="6"/><text class="x6-bt lo" id="x6b0" x="573" y="77" text-anchor="middle">0x99</text><text class="x6-dt" x="573" y="108" text-anchor="middle">ไบต์แรก = ต่ำ</text>`;
  d += `<rect class="x6-byte hi" x="626" y="50" width="86" height="40" rx="6"/><text class="x6-bt hi" id="x6b1" x="669" y="77" text-anchor="middle">0x06</text><text class="x6-dt" x="669" y="108" text-anchor="middle">ไบต์ที่สอง = สูง</text>`;
  d += `<path class="x6-arr" d="M722,70 L770,70 M762,63 L771,70 L762,77"/>`;
  d += `<rect class="x6-byte w" x="780" y="50" width="110" height="40" rx="6"/><text class="x6-bt w" id="x6w" x="835" y="77" text-anchor="middle">0x0699</text><text class="x6-bt w" id="x6wd" x="900" y="77">= 1689</text>`;
  d += `<text class="x6-dt" x="780" y="108">ค่า word ที่ได้</text><text class="x6-dt" x="530" y="146">read_word_data และ i2cget แบบ w ต่อสองไบต์ให้ในลำดับนี้แล้ว</text>`;
  d += `<text class="x6-bad2" id="x6wrong" x="530" y="176" style="opacity:0"></text><text class="x6-dt" x="530" y="214">ค่า word ยังเป็นเลขดิบ ต้องถอดตามรูปแบบของคำสั่งก่อน</text>`;
  d += `<rect class="x6-hl" id="x6hd1" x="522" y="42" width="502" height="76" rx="7"/>`;
  s += `<g id="x6d1" style="display:none">${d}</g>`;
  // d2 LINEAR16
  d = `<text class="x6-dtb" id="x6mt" x="530" y="34">VOUT_MODE (0x20) = 0x17</text>`;
  for (let i = 0; i < 8; i++) d += `<rect class="x6-bit ${i < 3 ? 'm' : 'e'}" x="${530 + i * 30}" y="44" width="27" height="28" rx="3"/><text class="x6-bitt ${i < 3 ? 'm' : 'e'}" id="x6m${i}" x="${543.5 + i * 30}" y="63" text-anchor="middle">0</text>`;
  d += `<text class="x6-lab m" id="x6mmode" x="530" y="92">โหมด 000</text><text class="x6-lab e" id="x6mexp" x="622" y="92">เลขชี้กำลัง = -9</text>`;
  d += `<rect class="x6-hl" id="x6hmode" x="525" y="39" width="92" height="60" rx="5"/><rect class="x6-hl" id="x6hexp" x="616" y="39" width="156" height="60" rx="5"/>`;
  d += `<text class="x6-dt" x="790" y="60">5 บิตล่างเป็นเลขมีเครื่องหมาย</text><text class="x6-dt" x="790" y="80">(two's complement)</text>`;
  d += `<text class="x6-dtb" id="x6vt" x="530" y="130">READ_VOUT (0x8B) = 0x0699 = 1689</text>`;
  d += `<rect class="x6-res" id="x6vbox" x="530" y="142" width="486" height="40" rx="7"/><text class="x6-rest" id="x6vr" x="546" y="168">1689 × 2^-9 = 3.299 V</text>`;
  d += `<text class="x6-dt" x="530" y="210">แรงดัน = ค่าที่อ่าน × 2^เลขชี้กำลัง  (READ_VOUT ไม่มีเครื่องหมาย)</text>`;
  d += `<rect class="x6-hl" id="x6hd2" x="522" y="136" width="502" height="52" rx="7"/>`;
  s += `<g id="x6d2" style="display:none">${d}</g>`;
  // d3 LINEAR11
  d = `<text class="x6-dtb" id="x6it" x="530" y="34">READ_IOUT (0x8C) = 0xF032</text>`;
  for (let i = 0; i < 16; i++) d += `<rect class="x6-bit ${i < 5 ? 'e' : 'y'}" x="${530 + i * 29}" y="44" width="26" height="28" rx="3"/><text class="x6-bitt ${i < 5 ? 'e' : 'y'}" id="x6i${i}" x="${543 + i * 29}" y="63" text-anchor="middle">0</text>`;
  d += `<text class="x6-lab e" id="x6in" x="530" y="92">5 บิต = -2</text><text class="x6-lab y" id="x6iy" x="680" y="92">11 บิต = 50</text>`;
  d += `<rect class="x6-res" x="530" y="104" width="486" height="40" rx="7"/><text class="x6-rest" id="x6ir" x="546" y="130">50 × 2^-2 = 12.5 A</text>`;
  d += `<text class="x6-dt" x="530" y="164">ทั้งสองส่วนมีเครื่องหมาย ค่าติดลบได้</text>`;
  d += `<g id="x6warn" style="opacity:0"><rect class="x6-warn" x="530" y="176" width="486" height="48" rx="6"/><text class="x6-warnt" x="542" y="196">i2cset ใช้ผิดอันตรายมาก อาจเปลี่ยนแรงดันหรือปิดราง</text><text class="x6-warnt" x="542" y="215">อ่านได้ เขียนต้องมีขั้นตอนที่อนุมัติ ถามพี่ทุกครั้ง</text></g>`;
  d += `<rect class="x6-hl" id="x6hd3" x="522" y="98" width="502" height="52" rx="7"/>`;
  s += `<g id="x6d3" style="display:none">${d}</g>`;
  return s;
}

/* ================= lesson ================= */
TDX.add({
  id: 'b2-6',
  title: 'อ่าน I2C และ PMBus จาก Linux',
  sub: 'โปรแกรม Python บนบอร์ดใช้ smbus2 ถามชิปคุมไฟผ่านบัส I2C แล้วถอดค่าดิบเป็นโวลต์และแอมป์ **อ่านได้ แต่ไม่เขียนเอง**',
  cap: 'บอร์ดเป็นภาพจำลอง ที่อยู่ 0x40 0x48 0x50 และค่าที่อ่านได้เป็นตัวอย่างจากหน้า 06 ของจริงดูที่อยู่จาก schematic และดูรูปแบบค่าจาก datasheet ของชิป',
  alt: 'หน้าต่างโค้ด smbus2 ข้างบอร์ดจำลอง CPU หรือ BMC ต่อสาย SDA กับ SCL ไปชิปสามตัวที่ 0x50 0x48 และ 0x40 คำขออ่านวิ่งไปที่ชิป 0x40 แล้วไบต์คำตอบวิ่งกลับ หน้าจอรางไฟแสดงแรงดันและกระแสที่ถอดได้',
  view: [1040, 610],
  css: `
#scene .x6-pan{fill:#1d2328;stroke:#0d1013}#scene .x6-ttl{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .x6-code{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x6-ln{font:500 12px var(--mono);fill:#5f6b76!important}
#scene .x6-cm{fill:#9fe3b5}#scene .x6-str{fill:#f4c64e}#scene .x6-kw{fill:#8fb8ff}#scene .x6-num{fill:#ffb38a}
#scene .x6-hlbar{fill:#f4c64e;fill-opacity:.2;stroke:#f4c64e;stroke-opacity:.7;stroke-width:1.2}
#scene .x6-io{font:500 14px var(--mono);fill:#d7dde2!important;white-space:pre}
#scene .x6-io.s{fill:#f4c64e!important}#scene .x6-io.r{fill:#9fe3b5!important}#scene .x6-io.e{fill:#ff8a8a!important}
#scene .x6-cur{fill:#e8ecef}
#scene .x6-pcb{fill:#1f6b3a;stroke:#124a26;stroke-width:1.4}#scene .x6-pcbs{fill:#0e3a1f;opacity:.35}#scene .x6-hole{fill:#d9c27a;stroke:#8a6a10}
#scene .x6-chip{fill:#202124;stroke:#000}#scene .x6-pin1{fill:#d9d9d9}
#scene .x6-chipt{font:700 13px var(--mono);fill:#e8e8e8!important}#scene .x6-chipt2{font:600 12px var(--mono);fill:#bfc6cc!important}#scene .x6-chipt3{font:600 11px var(--mono);fill:#bfc6cc!important}
#scene .x6-addr{font:700 14px var(--mono);fill:#ffd27a!important}
#scene .x6-silk{font:700 12px var(--mono);fill:#f2f2f2!important}#scene .x6-silk2{font:600 12px var(--sans);fill:#e6f2e9!important}
#scene .x6-led{fill:#2f4a37}#scene .x6-led.on{fill:#5fe08f}#scene .x6-led.bad{fill:#ff5a5a}
#scene .x6-rail{fill:#101418;stroke:#000}#scene .x6-rv{font:700 16px var(--mono);fill:#7cf0a6!important}#scene .x6-ra{font:600 12.5px var(--mono);fill:#bfe9cf!important}
#scene .x6-off .x6-rv,#scene .x6-off .x6-ra{fill:#ff6b6b!important}#scene .x6-off .x6-choke,#scene .x6-off .x6-hs{opacity:.45}
#scene .x6-hs{fill:#c9a33a;stroke:#7a5f14}#scene .x6-fin{stroke:#8a6b1a;stroke-width:1.4}
#scene .x6-choke{fill:#3a3d42;stroke:#15171a}#scene .x6-chk{font:600 10px var(--mono);fill:#c8ccd0!important}
#scene .x6-cap{fill:#b9bec4;stroke:#6b7177}#scene .x6-capt{fill:none;stroke:#6b7177}
#scene .x6-trace{fill:none;stroke:#d9b44a;stroke-width:2;opacity:.8}
#scene .x6-bus{fill:none;stroke-width:3.4;stroke-linejoin:round}#scene .x6-bus.thin{stroke-width:2.2}
#scene .x6-bus.sda{stroke:#a98bff}#scene .x6-bus.scl{stroke:#f0b429}
#scene .x6-flow{fill:none;stroke:#fff;stroke-width:1.6;stroke-dasharray:3 17;opacity:.7}
#scene .x6-dot.sda{fill:#a98bff}#scene .x6-dot.scl{fill:#f0b429}
#scene .x6-bl{font:700 12px var(--mono)}#scene .x6-bl.sda{fill:#d9ccff!important}#scene .x6-bl.scl{fill:#ffe1a0!important}
#scene .x6-pk rect{stroke-width:1.6}#scene .x6-pk text{font:600 13px var(--mono);white-space:pre}
#scene .x6-pk.s rect{fill:#efe9ff;stroke:#7a5cff}#scene .x6-pk.s text{fill:#3b2a8a!important}
#scene .x6-pk.r rect{fill:#e3f6ea;stroke:#2e9e5b}#scene .x6-pk.r text{fill:#145c32!important}
#scene .x6-pk.w rect{fill:#fde6e6;stroke:#d23a3a}#scene .x6-pk.w text{fill:#a11!important}
#scene .x6-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x6-hl.on{opacity:1}
#scene .x6-dpan{fill:var(--soft);stroke:var(--line)}
#scene .x6-dt{font:600 12.5px var(--sans);fill:var(--ink2)}#scene .x6-dtb{font:700 13.5px var(--mono);fill:var(--ink)}
#scene .x6-term{fill:#1d2328}#scene .x6-tt{font:600 12.5px var(--mono);fill:#9fe3b5!important}
#scene .x6-gh{font:500 12.3px var(--mono);fill:#7f8b96!important}
#scene .x6-gc{font:500 12.3px var(--mono);fill:#c3cad0!important}#scene .x6-gc.hit{fill:#7cf0a6!important;font-weight:700}#scene .x6-gc.uu{fill:#f4c64e!important;font-weight:700}
#scene .x6-scan{fill:#f4c64e;opacity:.35}
#scene .x6-lg{font:600 12.5px var(--mono);fill:var(--ink2)}#scene .x6-lg.hit{fill:var(--g)}#scene .x6-lg.uu{fill:#9a6b00}
#scene .x6-byte{stroke-width:2}#scene .x6-byte.lo{fill:var(--pan);stroke:var(--blue)}#scene .x6-byte.hi{fill:var(--pan);stroke:#7a5cff}#scene .x6-byte.w{fill:#e3f1e7;stroke:var(--g)}
#scene .x6-bt{font:700 16px var(--mono)}#scene .x6-bt.lo{fill:var(--blue)}#scene .x6-bt.hi{fill:#5b3fd6}#scene .x6-bt.w{fill:var(--g)}
#scene .x6-arr{fill:none;stroke:var(--ink2);stroke-width:2.2}
#scene .x6-bad2{font:700 13.5px var(--mono);fill:var(--r)}
#scene .x6-bit{fill:var(--pan);stroke-width:1.6}#scene .x6-bit.m{stroke:#8a939c}#scene .x6-bit.e{stroke:var(--r)}#scene .x6-bit.y{stroke:var(--blue)}
#scene .x6-bitt{font:700 14px var(--mono)}#scene .x6-bitt.m{fill:#6b747c}#scene .x6-bitt.e{fill:var(--r)}#scene .x6-bitt.y{fill:var(--blue)}
#scene .x6-lab{font:700 13px var(--sans)}#scene .x6-lab.m{fill:#6b747c}#scene .x6-lab.e{fill:var(--r)}#scene .x6-lab.y{fill:var(--blue)}
#scene .x6-res{fill:#e3f1e7;stroke:var(--g);stroke-width:1.8}#scene .x6-res.bad{fill:#fde6e6;stroke:var(--r)}
#scene .x6-rest{font:700 16px var(--mono);fill:var(--ink)}
#scene .x6-warn{fill:#fde6e6;stroke:var(--r);stroke-width:1.6}#scene .x6-warnt{font:600 13px var(--sans);fill:#a11}
.x6-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px 4px;font:500 14px var(--mono)}
.x6-row input{width:96px;height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.x6-row input:disabled{opacity:.5}
.x6-bad{color:var(--r)}
.x6-tempt{border-color:var(--r)!important;color:var(--r)}
.x6-ck{margin:0;padding:0 0 0 18px;display:grid;gap:8px;font-size:14.5px}
`,
  draw(api) {
    let s = '';
    s += `<rect class="x6-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 40}" rx="6"/><text class="x6-ttl" id="x6ctitle" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect class="x6-hlbar" id="x6hlbar" x="${CP.x + 4}" y="0" width="${CP.w - 8}" height="${CP.lh}" style="opacity:0"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x6-ln" id="x6n${i}" x="${CP.x + 26}" y="${CP.y + 34 + i * CP.lh}" text-anchor="end"></text><text class="x6-code" id="x6c${i}" x="${CP.x + 32}" y="${CP.y + 34 + i * CP.lh}"></text>`;
    s += `<rect class="x6-pan" x="${IO.x}" y="${IO.y}" width="${IO.w}" height="${IO.n * IO.lh + 36}" rx="6"/><text class="x6-ttl" x="${IO.x + 12}" y="${IO.y + 18}">เทอร์มินัลบนบอร์ด (Linux)</text>`;
    for (let i = 0; i < IO.n; i++) s += `<text class="x6-io" id="x6o${i}" x="${IO.x + 12}" y="${IO.y + 40 + i * IO.lh}"></text>`;
    s += `<rect class="x6-cur" id="x6cur" x="${IO.x + 12}" y="${IO.y + 27}" width="8" height="16"/><rect class="x6-hl" id="x6hio" x="${IO.x - 3}" y="${IO.y - 3}" width="${IO.w + 6}" height="${IO.n * IO.lh + 42}" rx="8"/>`;
    s += boardSVG() + diagSVG();
    s += `<g class="x6-pk s" id="x6rq" style="opacity:0"><rect height="24" rx="5"/><text x="9" y="17"></text></g><g class="x6-pk r" id="x6rp" style="opacity:0"><rect height="24" rx="5"/><text x="9" y="17"></text></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hp(api, []); M.q = []; M.cur = null; SCAN.on = false;
    S.on = true; S.v = 3.299; S.a = 12.5; railShow(api);
    codeSet(api, CODE, 'บอร์ด: read_rail.py'); ioSet(api, []); diag(api, k);
    gridFill(api, k === 0 ? -1 : 0x77); api.q('#x6scan').setAttribute('x', -40);
    wordShow(api, 0x99, 0x06, false); l16Show(api, 0x17, 0x0699); l11Show(api, 0xF032); api.q('#x6warn').style.opacity = 0;
    api.qa('.x6-pk').forEach(g => { g.style.opacity = 0; });
    frame(api, 0);
    api.cardB('คำสั่ง PMBus ที่อ่านบ่อย', 'จากหน้า 06', '<div class="mes"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>รูปแบบ</th></tr></thead><tbody><tr><td><code>0x00</code></td><td>PAGE</td><td>เลือกราง (ชิปหลายราง)</td></tr><tr><td><code>0x20</code></td><td>VOUT_MODE</td><td>เลขชี้กำลังของ V</td></tr><tr><td><code>0x79</code></td><td>STATUS_WORD</td><td>บิตบอก fault</td></tr><tr><td><code>0x8B</code></td><td>READ_VOUT</td><td>LINEAR16 V</td></tr><tr><td><code>0x8C</code></td><td>READ_IOUT</td><td>LINEAR11 A</td></tr><tr><td><code>0x8D</code></td><td>READ_TEMPERATURE_1</td><td>LINEAR11 °C</td></tr></tbody></table></div>');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    do { await loopStep(api); } while (talking() || M.q.length);
    hl(api, []); api.chip(null); SCAN.on = false;
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x6h40']); chip(api, 'บอร์ดแต่ละตัวให้ค่าดิบไม่เหมือนกัน (สุ่ม)'); M.q.push(tx('rq', '0x40 อ่าน 0x20', {once: true})); fire(xmit(api, M.q.shift(), true)); }
      if (i === 1) { hp(api, ['x6hd2']); diag(api, 2); chip(api, 'ถอดแรงดันด้วย VOUT_MODE และกระแสด้วย LINEAR11'); }
      if (i === 2) { hp(api, ['x6hrail']); chip(api, 'ปุ่ม i2cset ในการ์ดคือกับดัก', 'bad'); }
      if (i === 3) { hp(api, []); chip(api, 'ถอดถูกแล้วลองบอร์ดถัดไป'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  steps: [
    {t: 'บัส ที่อยู่ และไฟล์ /dev/i2c-N',
      say: ['บนบอร์ด ชิปคุมไฟ ตัววัดอุณหภูมิ และ EEPROM เกาะบัส I2C สองเส้นเดียวกัน โดยมี CPU หรือ BMC ที่รัน Linux เป็นตัวถาม ดูเส้น SDA สีม่วงกับเส้น SCL สีเหลืองที่ต่อไปถึงทุกชิป',
        'แต่ละชิปมีที่อยู่ของตัวเอง ในบอร์ดตัวอย่างนี้ชิปคุมไฟอยู่ที่ 0x40 ตัววัดอุณหภูมิอยู่ที่ 0x48 และ EEPROM อยู่ที่ 0x50 ส่วนของจริงต้องดูจาก schematic',
        'Linux เห็นแต่ละบัสเป็นไฟล์ /dev/i2c-N และดูรายการบัสได้ด้วย i2cdetect -l ในโปรแกรมจึงเขียนว่า BUS เท่ากับ 1 และ ADDR เท่ากับ 0x40 ดูบรรทัดที่สองของโค้ด',
        'ก่อนใส่ที่อยู่ลงในโค้ด ให้ดูก่อนว่ามีชิปตอบจริง ด้วยคำสั่ง i2cdetect -y 1 ซึ่งไล่ถามทีละที่อยู่ตั้งแต่ 0x03 ถึง 0x77 ดูกรอบสีเหลืองที่ไล่ไปบนตารางด้านขวาบน',
        'ช่องที่เป็นตัวเลขคือมีชิปตอบ ช่องที่เป็น UU คือมี driver ใช้ชิปนั้นอยู่แล้วให้ข้ามไป และช่องที่เป็นขีดสองตัวคือไม่มีชิปตอบ',
        'man page เตือนว่าการสแกนแบบนี้ทำให้บัสสับสนได้ จึงใช้กับบอร์ดที่พี่บอกว่าใช้ได้เท่านั้น',
        'PMBus คือชุดคำสั่งมาตรฐานสำหรับชิปคุมไฟ ซึ่งวิ่งบนบัสแบบเดียวกันนี้ โปรแกรมของเราจะคุยกับชิป 0x40 ด้วยรหัสคำสั่ง PMBus ในบรรทัดที่สาม'],
      p: 'ชิปหลายตัวเกาะ**บัสสองเส้นเดียวกัน** แต่ละตัวมีที่อยู่ของตัวเอง Linux เห็นบัสเป็นไฟล์ `/dev/i2c-N` และ `i2cdetect -y 1` บอกว่าที่อยู่ไหนมีชิปตอบ',
      photos: [{f: 'vrm.jpg', t: 'วงจรจ่ายไฟข้างซ็อกเก็ต CPU ฮีตซิงก์สีทองครอบ MOSFET กล่องดำคือตัวเหนี่ยวนำ ตัวกลมสีเงินคือตัวเก็บประจุ ภาพนี้เป็นเมนบอร์ด PC ส่วนบอร์ดสวิตช์บางรุ่นก็รายงานค่าของวงจรแบบนี้ผ่าน PMBus'}],
      kv: [['`/dev/i2c-N`', 'ไฟล์ของบัส N ดูรายการด้วย `i2cdetect -l`'], ['`i2cdetect -y 1`', 'ถาม 0x03 ถึง 0x77 บนบัส 1 `-y` คือไม่ถามยืนยัน'], ['เลข / `UU` / `--`', 'มีชิปตอบ / driver ใช้อยู่ ข้ามไป / ไม่มีชิป'], ['PMBus', 'คำสั่งมาตรฐานของชิปคุมไฟ บนบัสแบบเดียวกัน']],
      mis: ['ใช้ที่อยู่จากบอร์ดอื่น ที่อยู่ในบทนี้เป็นตัวอย่าง ของจริงดูจาก schematic', 'สแกนบัสบนบอร์ดที่ไม่ได้รับอนุญาต man page เตือนว่าทำให้บัสสับสนได้'],
      q: {q: 'ตาราง i2cdetect แสดง `UU` ที่ 0x50 หมายความว่าอะไร', o: ['ไม่มีชิปที่ 0x50', 'มี driver ใช้ชิปนั้นอยู่ ให้ข้ามไป', 'ชิปเสีย'], a: 1, w: 'UU คือมี driver จับชิปนั้นอยู่แล้ว i2cdetect จึงข้ามไม่ถาม'}},
    {t: 'อ่าน byte และ word',
      say: ['คำสั่ง read_byte_data อ่านหนึ่งไบต์ ตัวอย่างคืออ่าน VOUT_MODE ที่รหัส 0x20 ซึ่งได้ 0x17 ดูคำขอสีม่วงที่วิ่งไปที่ชิป 0x40 แล้วคำตอบสีเขียวที่วิ่งกลับมา',
        'ถ้าใช้คำสั่งในเทอร์มินัล งานเดียวกันคือ i2cget -y 1 0x40 0x20 โดยท้ายคำสั่งใส่ b เมื่ออ่านไบต์ และใส่ w เมื่ออ่าน word',
        'คำสั่ง read_word_data อ่านค่าสิบหกบิต ตัวอย่างคืออ่าน READ_VOUT ที่รหัส 0x8B',
        'บนสาย ไบต์ต่ำมาก่อน ชิปจึงส่ง 0x99 แล้วตามด้วย 0x06 ดูสองก้อนที่วิ่งกลับมาตามลำดับ และดูกล่องด้านขวาบน',
        'read_word_data และ i2cget แบบ w ต่อสองไบต์ให้เป็น 0x0699 แล้ว ซึ่งเท่ากับ 1689 เราจึงไม่ต้องสลับเอง',
        'ถ้าไปอ่านทีละไบต์แล้วต่อเองโดยเอาไบต์สูงขึ้นก่อน จะได้ 0x9906 ซึ่งผิดไปมาก ดูบรรทัดสีแดงในกล่องด้านขวาบน',
        'จำไว้ว่าค่า word ที่ได้ยังเป็นเลขดิบ ต้องถอดตามรูปแบบของคำสั่งก่อน จึงจะเป็นโวลต์หรือแอมป์'],
      p: '`read_byte_data` อ่านหนึ่งไบต์ `read_word_data` อ่าน 16 บิต บนสาย**ไบต์ต่ำมาก่อน** 0x99 แล้ว 0x06 และคำสั่งต่อให้เป็น `0x0699` แล้ว',
      photos: [{f: 'vrm.jpg', t: 'ค่าที่อ่านจากชิปคุมไฟคือแรงดันและกระแสของวงจรจ่ายไฟแบบนี้ แต่ออกมาเป็นไบต์ดิบก่อนเสมอ'}],
      kv: [['`read_byte_data(ADDR, 0x20)`', 'หนึ่งไบต์ ได้ `0x17`'], ['`read_word_data(ADDR, 0x8B)`', '16 บิต ได้ `0x0699` = 1689'], ['`i2cget -y 1 0x40 0x8b w`', 'งานเดียวกันจากเทอร์มินัล `b` = ไบต์ `w` = word'], ['ลำดับบนสาย', 'ไบต์ต่ำมาก่อน 0x99 แล้ว 0x06']],
      mis: ['อ่านทีละไบต์แล้วต่อเองผิดลำดับ ใช้ `read_word_data` ซึ่งต่อให้แล้ว'],
      q: {q: 'บนสายชิปส่ง 0x99 แล้วตามด้วย 0x06 ค่า word คือเท่าไร', o: ['0x9906', '0x0699', '0x99 + 0x06'], a: 1, w: 'ไบต์ต่ำมาก่อน ไบต์ที่สองจึงเป็นไบต์สูง ได้ 0x0699'}},
    {t: 'แรงดันใช้ LINEAR16 กับ VOUT_MODE',
      say: ['READ_VOUT เป็นเลขสิบหกบิตไม่มีเครื่องหมาย ส่วนเลขชี้กำลังเก็บแยกไว้ที่ VOUT_MODE โปรแกรมจึงอ่าน VOUT_MODE ก่อน ดูหน้าจอรางไฟที่ยังไม่มีค่า',
        'ค่า 0x17 เขียนเป็นบิตได้ 000 ตามด้วย 10111 สามบิตบนคือโหมด ซึ่งต้องเป็น 000 สำหรับโหมด linear บรรทัด assert จึงหยุดโปรแกรมถ้าไม่ใช่',
        'ห้าบิตล่างคือเลขชี้กำลังแบบมีเครื่องหมาย ฟังก์ชัน signed แปลง 10111 ซึ่งเท่ากับ 23 ให้เป็น 23 ลบ 32 ได้ลบเก้า',
        'แรงดันเท่ากับค่าที่อ่านคูณสองยกกำลังเลขชี้กำลัง คือ 1689 คูณสองยกกำลังลบเก้า ได้ 3.299 โวลต์ ดูหน้าจอรางไฟบนบอร์ดที่ขึ้น 3.299 V',
        'ถ้าลืมแปลงเป็นเลขติดลบ จะได้ 1689 คูณสองยกกำลัง 23 ซึ่งเป็นแรงดันที่เป็นไปไม่ได้ ดูกล่องสีแดงด้านขวาบน',
        'จำไว้ว่าเลขชี้กำลังของแรงดันอยู่ที่ VOUT_MODE ไม่ได้อยู่ในค่าที่อ่าน จึงต้องอ่านทั้งสองค่าเสมอ'],
      p: '`READ_VOUT` ไม่มีเครื่องหมาย เลขชี้กำลังอยู่ที่ **`VOUT_MODE` 5 บิตล่าง** ซึ่งเป็นเลขมีเครื่องหมาย 0x17 ได้ −9 แรงดัน = 1689 × 2^−9 = 3.299 V',
      photos: [{f: 'vrm.jpg', t: 'ค่า 3.299 V ที่ถอดได้คือแรงดันขาออกของวงจรแบบนี้ ถ้าเลขออกมาแปลก ให้สงสัยการถอดก่อนสงสัยวงจร'}],
      kv: [['`VOUT_MODE` 0x17', 'บิต 000 10111 โหมด 000 = linear'], ['`signed(0x17 & 0x1F, 5)`', '23 − 32 = −9'], ['แรงดัน', '1689 × 2^−9 = 3.299 V'], ['`assert mode >> 5 == 0`', 'หยุดถ้าไม่ใช่โหมด linear']],
      mis: ['ลืม `signed()` เลขชี้กำลังกลายเป็นบวก ได้ค่าที่เป็นไปไม่ได้', 'ไม่อ่าน `VOUT_MODE` แล้วเดาเลขชี้กำลังเอง'],
      q: {q: 'VOUT_MODE = 0x17 และ READ_VOUT = 0x0699 แรงดันคือเท่าไร', o: ['1689 V', '3.299 V', '0.0699 V'], a: 1, w: 'เลขชี้กำลัง −9 จึงได้ 1689 × 2^−9 = 3.299 V'}},
    {t: 'กระแสใช้ LINEAR11 และอย่าเขียนด้วย i2cset',
      say: ['กระแสและอุณหภูมิใช้รูปแบบ LINEAR11 ซึ่งเก็บทั้งเลขชี้กำลังและตัวคูณไว้ในค่าเดียว ดูคำขอ READ_IOUT ที่รหัส 0x8C ที่วิ่งไปที่ชิป แล้วไบต์ต่ำ 0x32 กับไบต์สูง 0xF0 ที่วิ่งกลับมา',
        'ห้าบิตบนเป็นเลขชี้กำลัง สิบเอ็ดบิตล่างเป็นตัวคูณ และทั้งสองส่วนมีเครื่องหมาย ฟังก์ชัน linear11 จึงเรียก signed กับทั้งสองส่วน',
        'ค่า 0xF032 แยกได้เลขชี้กำลังลบสอง และตัวคูณห้าสิบ จึงได้ห้าสิบคูณสองยกกำลังลบสอง เท่ากับ 12.5 แอมป์ ดูหน้าจอรางไฟที่ขึ้นค่ากระแส',
        'บรรทัดสุดท้ายพิมพ์ 3.299 V และ 12.50 A ออกมา ดูผลในเทอร์มินัลด้านล่าง',
        'คู่มือของชิป TI UCD90320 บอกว่าบางรุ่นไม่ตรงมาตรฐาน จึงต้องเปิด datasheet ของชิปจริงเสมอ',
        'ส่วนคำสั่ง i2cset ที่ใช้เขียน man page บอกว่าใช้ผิดอันตรายมาก เพราะเขียนรีจิสเตอร์ผิดตัวบนชิปคุมไฟอาจเปลี่ยนแรงดันหรือปิดราง ดูก้อนสีแดงที่วิ่งไปแล้วรางไฟดับ',
        'ตัวเลือก -f บังคับใช้ชิปที่ driver จับอยู่ ซึ่ง man page เตือนว่าทำให้ driver สับสน และตัวเลือก -y ทำให้คำสั่งทำทันทีโดยไม่ถามยืนยัน',
        'อ่านได้ แต่การเขียนต้องมีขั้นตอนที่อนุมัติแล้ว และต้องถามพี่ที่หน้างานทุกครั้ง โปรแกรมของเราจึงมีแต่คำสั่งอ่าน'],
      p: 'LINEAR11: **5 บิตบนเป็นเลขชี้กำลัง 11 บิตล่างเป็นตัวคูณ** มีเครื่องหมายทั้งคู่ 0xF032 ได้ 50 × 2^−2 = 12.5 A ส่วน `i2cset` ใช้ผิดอันตรายมาก ไม่เขียนเอง',
      photos: [{f: 'vrm.jpg', t: 'คำสั่งเขียนผิดตัวเพียงคำสั่งเดียวอาจเปลี่ยนแรงดันของวงจรแบบนี้ หรือปิดรางจนบอร์ดดับ'}],
      kv: [['`linear11(0xF032)`', '−2 กับ 50 ได้ 12.5 A'], ['`READ_TEMPERATURE_1` 0x8D', 'LINEAR11 หน่วย °C'], ['`i2cset -f`', 'บังคับใช้ชิปที่ driver จับ อย่าใช้'], ['`i2cset -y`', 'ทำทันที ไม่ถามยืนยัน']],
      mis: ['ใช้ `i2cset` เองโดยไม่มีขั้นตอนที่อนุมัติ อาจทำ EEPROM เสียจนบูตไม่ขึ้น หรือปิดราง', 'เชื่อตารางมาตรฐานโดยไม่เปิด datasheet บางรุ่นไม่ตรงมาตรฐาน'],
      q: {q: 'อยากลองปรับแรงดันของรางด้วย i2cset ควรทำอย่างไร', o: ['ลองเลย ถ้าผิดก็ปิดเปิดใหม่', 'ใส่ -f ให้แน่ใจว่าเขียนได้', 'ไม่ทำเอง ต้องมีขั้นตอนที่อนุมัติและถามพี่ก่อน'], a: 2, w: 'เขียนผิดตัวอาจเปลี่ยนแรงดัน ปิดราง หรือทำ EEPROM เสียจนบูตไม่ขึ้น'}}],
  lab: {
    name: 'ถอดค่าจากชิปเอง', run: 'อ่านชิป',
    photos: [{f: 'vrm.jpg', t: 'ของจริงไม่มีปุ่มเตือน คำสั่ง i2cset ที่พิมพ์ผิดจะทำงานทันทีถ้าใส่ -y'}],
    say: ['ในห้องทดลองนี้ บอร์ดแต่ละตัวให้ค่าดิบไม่เหมือนกัน กดอ่านชิปเพื่อให้โปรแกรมอ่าน VOUT_MODE READ_VOUT และ READ_IOUT',
      'จากนั้นคำนวณแรงดันด้วย VOUT_MODE และคำนวณกระแสด้วย LINEAR11 แล้วใส่คำตอบในการ์ด',
      'ในการ์ดมีปุ่มปรับแรงดันด้วย i2cset ซึ่งเป็นกับดัก ลองดูว่าเกิดอะไรขึ้นกับรางไฟถ้ากด',
      'เมื่อถอดถูกทั้งสองค่า ให้อ่านบอร์ดถัดไปแล้วลองอีกครั้ง'],
    enter(api) {
      api.chip(null); hp(api, []); M.q = []; M.cur = null; SCAN.on = false;
      LB.cur = newChip(); LB.read = false; LB.busy = false; LB.done = 0; LB.broke = false; LB.res = null;
      S.on = true; S.v = 0; S.a = 0; railShow(api);
      codeSet(api, ['from smbus2 import SMBus', 'BUS, ADDR = 1, 0x40', 'VOUT_MODE, READ_VOUT, READ_IOUT = 0x20, 0x8B, 0x8C', '', 'with SMBus(BUS) as bus:  # อ่านอย่างเดียว', '    mode = bus.read_byte_data(ADDR, VOUT_MODE)', '    vraw = bus.read_word_data(ADDR, READ_VOUT)', '    iraw = bus.read_word_data(ADDR, READ_IOUT)', "print(f'mode = {mode:#04x}')", "print(f'READ_VOUT = {vraw:#06x}')", "print(f'READ_IOUT = {iraw:#06x}')", '', '# ถอดเอง แล้วใส่คำตอบในการ์ด'], 'บอร์ด: read_raw.py');
      ioSet(api, []); diag(api, 2); gridFill(api, 0x77); api.q('#x6mexp').textContent = 'เลขชี้กำลัง = ?'; api.q('#x6vr').textContent = 'กดอ่านชิปก่อน'; api.q('#x6vt').textContent = 'READ_VOUT (0x8B) = ?'; api.q('#x6mt').textContent = 'VOUT_MODE (0x20) = ?'; api.q('#x6warn').style.opacity = 0;
      api.cardB('สูตรจากหน้า 06', 'ใช้ถอดค่า', '<div class="mes"><table><tbody><tr><td>เลขชี้กำลัง V</td><td><code>signed(mode &amp; 0x1F, 5)</code></td></tr><tr><td>แรงดัน</td><td><code>READ_VOUT × 2^เลขชี้กำลัง</code></td></tr><tr><td>กระแส</td><td><code>signed(w &amp; 0x7FF, 11) × 2^signed(w &gt;&gt; 11, 5)</code></td></tr><tr><td>signed</td><td>ถ้าบิตบนสุดเป็น 1 ให้ลบ 2^บิต</td></tr></tbody></table></div>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) { await labRun(api); }
  }
});
}
