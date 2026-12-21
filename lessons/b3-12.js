/* สรุป Linux หน้างาน (เล่ม 3) · หน้า 12 CPLD และ EEPROM ประจำเครื่อง
   Facts: TestBench/handbook/summary4/p12_eeprom.py (deeper: handbook-linux/src/L5.py 5.8-5.9)
   Real computation: getreg version compare against BOM, qsfp_modprs 32-bit mask to ports (bit 0 = port 1)
   under either vendor convention, TlvInfo encode with a real CRC-32 (tamper a byte -> checksum invalid,
   all-FF EEPROM -> type 0xFF), last MAC = base + count - 1, label vs EEPROM exact character compare. */
{
const E = TDX.api.esc;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let I;
const K = 34, Z = .3;
const ROUTE = {
  cC: [[2.5, 2.2], [3.6, 2.2], [3.6, 5.2], [9.9, 5.2], [9.9, 4.4]],
  cE: [[1.6, .7], [1.6, .3], [3.4, .3], [3.4, 1.0]],
  rA: [[9.3, 3.4], [8.4, 3.4], [8.4, 3.0], [7.2, 3.0]],
  rP: [[10.3, 4.4], [10.3, 6.4], [1.6, 6.4]],
  rS: [[10.4, 3.0], [10.4, 1.6], [12.5, 1.6], [12.5, .8]]
};
ROUTE.rC = ROUTE.cC.slice().reverse();
const hx = (n, w = 2) => '0x' + n.toString(16).padStart(w, '0');

/* ---------- maths ---------- */
const CRCT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = CRCT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const LABEL = {serial: 'SW8A1234567', mac: '0C:29:EF:5A:10:00', part: 'SW800-64O-AC-F', product: 'SW-800', nmac: 128};
const macN = s => s.split(':').reduce((a, h) => a * 256 + parseInt(h, 16), 0);
const macS = n => Array.from({length: 6}, (_, i) => Math.floor(n / 256 ** (5 - i)) % 256).map(v => v.toString(16).toUpperCase().padStart(2, '0')).join(':');
const macOk = s => /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(s);
// build TlvInfo bytes; returns {bytes, regions[], crc}
function encode(f) {
  const tl = [], reg = [];
  const add = (t, v, name) => { tl.push({t, v, name}); };
  add(0x21, [...f.product].map(c => c.charCodeAt(0)), 'Product Name');
  add(0x22, [...f.part].map(c => c.charCodeAt(0)), 'Part Number');
  add(0x23, [...f.serial].map(c => c.charCodeAt(0)), 'Serial Number');
  add(0x24, macOk(f.mac) ? f.mac.split(':').map(h => parseInt(h, 16)) : [0, 0, 0, 0, 0, 0], 'Base MAC Address');
  add(0x2A, [(f.nmac >> 8) & 255, f.nmac & 255], 'MAC Addresses');
  const body = [];
  for (const x of tl) body.push(x.t, x.v.length, ...x.v);
  const total = body.length + 6;
  const head = [...'TlvInfo'].map(c => c.charCodeAt(0)).concat([0, 1, (total >> 8) & 255, total & 255]);
  const pre = head.concat(body, [0xFE, 4]);
  const crc = crc32(pre);
  const bytes = pre.concat([(crc >>> 24) & 255, (crc >>> 16) & 255, (crc >>> 8) & 255, crc & 255]);
  // regions: h=header t=type/len v=value c=crc
  for (let i = 0; i < 11; i++) reg.push('h');
  for (const x of tl) { reg.push('t', 't'); x.v.forEach(() => reg.push('v')); }
  reg.push('c', 'c', 'c', 'c', 'c', 'c');
  return {bytes, reg, crc, total};
}
// decode bytes like decode-syseeprom would
function decode(bytes) {
  if (bytes.slice(0, 8).every(b => b === 0xFF)) return {blank: true, rows: [], ok: false};
  const tag = String.fromCharCode(...bytes.slice(0, 7));
  if (tag !== 'TlvInfo') return {blank: true, rows: [], ok: false};
  const total = bytes[9] * 256 + bytes[10], rows = [];
  let i = 11, stored = null, crcAt = -1;
  while (i < 11 + total && i < bytes.length) {
    const t = bytes[i], l = bytes[i + 1], v = bytes.slice(i + 2, i + 2 + l);
    if (t === 0xFE) { stored = ((v[0] << 24) | (v[1] << 16) | (v[2] << 8) | v[3]) >>> 0; crcAt = i; break; }
    rows.push({t, l, v});
    i += 2 + l;
  }
  const calc = crcAt >= 0 ? crc32(bytes.slice(0, crcAt + 2)) : null;
  return {rows, stored, calc, ok: stored !== null && stored === calc};
}
const NAMES = {0x21: 'Product Name', 0x22: 'Part Number', 0x23: 'Serial Number', 0x24: 'Base MAC Address', 0x2A: 'MAC Addresses'};
const showV = r => r.t === 0x24 ? r.v.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(':') : r.t === 0x2A ? String(r.v[0] * 256 + r.v[1]) : String.fromCharCode(...r.v);
function decodeLines(bytes) {
  const d = decode(bytes);
  if (d.blank) return [['TlvInfo header ไม่พบ: EEPROM ว่างหรือเป็น FF ทั้งแผ่น', 'bad']];
  const L = [['TLV Name         Code Len Value', '']];
  for (const r of d.rows) L.push([`${(NAMES[r.t] || '?').padEnd(16)} ${hx(r.t)} ${String(r.l).padStart(3)} ${showV(r)}`, '']);
  L.push([`CRC-32           0xFE   4 0x${(d.stored >>> 0).toString(16).toUpperCase().padStart(8, '0')}`, '']);
  L.push([d.ok ? '(checksum valid)' : '(*** checksum invalid)', d.ok ? 'ok' : 'bad']);
  return L;
}

/* ---------- state ---------- */
let grp = 'reset', bom = 0x0a, ver = 0x0a, mask = 0xfffffffb, conv = 1, fields = {...LABEL}, tamper = false, blank = false, eeBytes = null;
let labScen = 'ok', labRes = null;
const present = bit => ((mask >>> bit) & 1) === conv;

/* ---------- motion ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
let R = {}, FLOWS = [], DOTS = [], ph = 0, scanByte = -1, scanOn = false;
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
    for (let k = 0; k < n && u < DOTS.length; k++) { const e = DOTS[u++]; e.setAttribute('class', 'x312-dot ' + (c || '')); api.at(e, ptAt(pts, (ph * sp + k / n) % 1)); }
  }
  for (; u < DOTS.length; u++) DOTS[u].setAttribute('class', 'x312-dot off');
  for (let i = 0; i < 8; i++) {
    const on = present(i), e = api.q('#pl' + i);
    if (e) e.setAttribute('class', 'x312-led ' + (on ? ((ph * 6 + i * .37) % 1 < .8 ? '' : 'dim') : 'off'));
  }
  const cl = api.q('#cpldled'); if (cl) cl.setAttribute('class', 'x312-led ' + ((ph * 4) % 1 < .5 ? '' : 'dim'));
  if (scanOn) {
    const n = (eeBytes || []).length; if (n) { scanByte = Math.floor((ph * 9) % 1 * n); api.qa('.x312-hb').forEach((e, i) => e.classList.toggle('scan', i === scanByte)); }
  }
  const cur = api.q('#tcur'); if (cur) cur.style.opacity = (ph * 9) % 1 < .5 ? 1 : 0;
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
const TX = 712, TY = 14, TW = 322, LH = 17, NL = 15, T0 = TY + 44;
let tTok = 0, tLines = [];
function tShow(api, i, s, c) { const e = api.q('#tl' + i); if (!e) return; e.textContent = s; e.setAttribute('class', 'x312-tl ' + (c || '')); }
function tCur(api, i, n) { const c = api.q('#tcur'); if (c) { c.setAttribute('x', (TX + 10 + n * 6.62).toFixed(1)); c.setAttribute('y', (T0 + Math.min(i, NL - 1) * LH - 10).toFixed(1)); } }
function term(api, lines, type = true) {
  const tok = ++tTok; tLines = lines.slice(-NL);
  for (let i = 0; i < NL; i++) tShow(api, i, '', '');
  if (!type || reduced()) { tLines.forEach((l, i) => tShow(api, i, l[0], l[1])); tCur(api, tLines.length, 0); return Promise.resolve(); }
  return (async () => {
    for (let i = 0; i < tLines.length; i++) {
      const [s, c] = tLines[i];
      if (c === 'cmd') {
        for (let k = 1; k <= s.length; k += 2) { if (tok !== tTok) return; tShow(api, i, s.slice(0, k), c); tCur(api, i, k); await api.sleep(24); }
        tShow(api, i, s, c); await api.sleep(220);
      } else { if (tok !== tTok) return; tShow(api, i, s, c); tCur(api, i + 1, 0); await api.sleep(90); }
    }
    if (tok === tTok) tCur(api, tLines.length, 0);
  })();
}
const tMark = (api, i, c) => { const e = api.q('#tl' + i); if (e && tLines[i]) e.setAttribute('class', 'x312-tl ' + (tLines[i][1] || '') + ' ' + c); };
const cmd = s => ['$ ' + s, 'cmd'];
const GETREG = v => [cmd('cd /sys/devices/platform/sw800_cpld'), cmd('echo 0x100 | sudo tee getreg'), ['0x100'], cmd('cat getreg'), [hx(v), v === bom ? 'ok' : 'bad']];
const SYSEE = bytes => [cmd('show platform syseeprom'), ...decodeLines(bytes)];

/* ---------- bottom-right panel ---------- */
const PX = TX, PY = 316, PW = TW, PH = 184, HB = 12, HR = 6;
function pTitle(api, a, b) { api.q('#pt0').textContent = a || ''; api.q('#pt1').textContent = b || ''; }
function panelMode(api, m) { ['pv', 'pm', 'ph'].forEach(id => api.q('#' + id).style.display = id === m ? '' : 'none'); }
function panelVer(api) {
  panelMode(api, 'pv'); pTitle(api, 'CPLD version (register 0x100)', 'เทียบกับ BOM ต้องตรงกัน');
  api.q('#pvb').textContent = hx(bom); api.q('#pvr').textContent = hx(ver);
  const ok = ver === bom; api.q('#pvr').setAttribute('class', 'x312-big ' + (ok ? 'ok' : 'bad'));
  api.q('#pvv').textContent = ok ? 'ตรง BOM = PASS' : 'ไม่ตรง = FAIL ห้ามอัปเดตเอง';
  api.q('#pvv').setAttribute('class', 'x312-pv ' + (ok ? 'ok' : 'bad'));
}
function panelMask(api) {
  panelMode(api, 'pm'); pTitle(api, `qsfp_modprs = 0x${(mask >>> 0).toString(16).padStart(8, '0')}`, `ผู้ผลิตตัวอย่างนี้: ${conv} = มีโมดูล (ต้องถามพี่)`);
  for (let b = 0; b < 32; b++) {
    const e = api.q('#mb' + b), v = (mask >>> b) & 1;
    e.querySelector('text.v').textContent = v;
    e.setAttribute('class', 'x312-mb ' + (present(b) ? 'p' : 'e'));
  }
}
function panelHex(api, bytes, reg, bad) {
  panelMode(api, 'ph');
  const d = decode(bytes);
  pTitle(api, `EEPROM ${bytes.length} ไบต์ (แสดง ${Math.min(bytes.length, HB * HR)} ไบต์แรก)`, d.blank ? 'ไม่พบ TlvInfo: EEPROM ว่าง' : d.ok ? `CRC-32 0x${d.stored.toString(16).toUpperCase().padStart(8, '0')} ตรง (checksum valid)` : `CRC เก็บไว้ ${d.stored.toString(16).toUpperCase().padStart(8, '0')} แต่คำนวณได้ ${d.calc.toString(16).toUpperCase().padStart(8, '0')}`);
  api.q('#pt1').setAttribute('class', 'x312-pv ' + (d.ok ? 'ok' : 'bad'));
  api.qa('.x312-hb').forEach((e, i) => {
    const b = bytes[i];
    e.textContent = b === undefined ? '' : b.toString(16).padStart(2, '0');
    e.setAttribute('class', 'x312-hb ' + (b === undefined ? '' : (reg[i] || 'v')) + (bad && bad.includes(i) ? ' x' : ''));
  });
}

/* ---------- scene helpers ---------- */
const on = (api, ids) => { api.qa('.x312-h').forEach(e => e.classList.remove('on')); ids.forEach(i => api.q('#h' + i)?.classList.add('on')); };
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
const SPOT = {CPLD: [9.9, 3.6, Z + .4], ASIC: [5.5, 3, 1.2], EE: [3.3, 1.3, Z + .3], LBL: [12.4, 2.9, Z], PORTS: [6, 8.4, 1], CPU: [1.6, 1.6, Z + .4], PSU: [13, .4, 1]};
function drawPorts(api) {
  for (let i = 0; i < 8; i++) api.q('#mod' + i).style.display = present(i) ? '' : 'none';
}
function makeEE() {
  const e = encode(fields); let bytes = e.bytes.slice(), bad = [];
  if (tamper) { const at = e.bytes.indexOf(0x23, 11) + 2 + fields.serial.length - 2; [bytes[at], bytes[at + 1]] = [bytes[at + 1], bytes[at]]; bad = [at, at + 1]; }
  if (blank) { bytes = bytes.map(() => 0xFF); bad = []; }
  eeBytes = bytes;
  return {e, bytes, bad};
}

/* ---------- cards ---------- */
const GROUPS = {
  reset: {t: 'สาย reset ของ ASIC และ PHY', ids: ['ASIC'], fl: [['rA', 4, 1.2, 'bad']]},
  port: {t: 'พอร์ต: presence, LPMODE และ reset ของโมดูล', ids: ['PORTS'], fl: [['rP', 6, 1]]},
  led: {t: 'LED, PSU present และ power good, interrupt', ids: ['PSU'], fl: [['rS', 4, 1, 'g']]},
  ver: {t: 'version ของบอร์ดและของ CPLD', ids: ['CPLD'], fl: [['rC', 4, 1]]}
};
function cardCpld(api) {
  api.cardA('CPLD คุมอะไรบนบอร์ด', 'กดกลุ่มเพื่อดูสายในภาพ', `<div class="defs">${Object.entries(GROUPS).map(([k, g]) => `<button data-g="${k}" aria-pressed="${k === grp}">${E(g.t)}</button>`).join('')}</div>
   <p class="defnote">เข้าถึง register ของ CPLD ได้ 3 ทาง แล้วแต่ผู้ผลิต:<br>1. ไฟล์ใน sysfs ที่ driver ของผู้ผลิตสร้างให้<br>2. <code>i2cget</code> ไปที่ address ของ CPLD<br>3. พอร์ต LPC หรือ IO ของ CPU<br>แผนที่ register เป็นเอกสารลับ จึงต้องถามพี่ว่ารุ่นนี้ใช้ทางไหน</p>
   <p class="defnote">${api.res('ห้าม', 'bad')} <code>setreg</code> หรือ <code>i2cset</code> ไปที่ CPLD เพราะ register reset ตัวเดียวทำให้ ASIC หรือโมดูลทุกพอร์ต reset กลางเทส</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; grp = b.dataset.g; cardCpld(api); showGroup(api); };
  api.A.oninput = null;
}
function showGroup(api) { const g = GROUPS[grp]; on(api, ['CPLD', ...g.ids]); FLOWS = [['cC', 3, 1], ...g.fl]; chipP(api, SPOT.CPLD, -50, -60, g.t); }
function cardVer(api) {
  const ok = ver === bom;
  api.cardA('เทียบ version ของ CPLD กับ BOM', 'แก้ค่าได้ทั้งสองช่อง', `<div class="x312-in2"><label>BOM ต้องการ<input id="vb" value="${hx(bom)}" spellcheck="false"></label><label>cat getreg อ่านได้<input id="vr" value="${hx(ver)}" spellcheck="false"></label></div>
   <div class="defs" style="padding-top:0"><button data-r="10">อ่านได้ 0x0a</button><button data-r="9">อ่านได้ 0x09</button><button id="sr" class="x312-no">ลอง setreg</button></div>
   <p class="defnote">${ok ? api.res('PASS', 'ok') + ' ค่าตรงกับ BOM' : api.res('FAIL', 'bad') + ` อ่านได้ ${hx(ver)} แต่ BOM ต้องการ ${hx(bom)} แปลว่า CPLD เป็น image ${ver < bom ? 'เก่ากว่า' : 'ไม่ตรง'} ให้บันทึกค่าแล้วแจ้งพี่ และห้ามอัปเดต CPLD เอง`}</p>
   <p class="defnote">ไฟล์ <code>getreg</code> ใช้สองขั้น: เขียนเลข register ลงไปก่อน แล้วอ่านไฟล์เดิมเพื่อได้ค่ากลับ ส่วน <code>setreg</code> เขียนลง register จริง</p>`);
  api.A.onclick = e => {
    const r = e.target.closest('[data-r]');
    if (r) ver = +r.dataset.r;
    else if (e.target.closest('#sr')) { api.chip(20, 34, 'ไม่ส่ง setreg: register reset ตัวเดียวทำให้ ASIC หรือทุกพอร์ต reset', 'bad'); on(api, ['ASIC', 'PORTS']); FLOWS = [['rA', 5, 1.6, 'bad'], ['rP', 6, 1.6, 'bad']]; return; }
    else return;
    cardVer(api); panelVer(api); fire(term(api, GETREG(ver)));
  };
  api.A.oninput = e => {
    const v = parseInt(e.target.value.replace(/^0x/i, ''), 16); if (isNaN(v)) return;
    if (e.target.id === 'vb') bom = v & 255; else if (e.target.id === 'vr') ver = v & 255; else return;
    const id = e.target.id, p = e.target.selectionStart; cardVer(api); panelVer(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(p, p);
  };
}
function cardMask(api) {
  const ports = Array.from({length: 32}, (_, b) => b), pres = ports.filter(present);
  const wrong = 32 - pres.length;
  api.cardA('mask presence: บิตละหนึ่งพอร์ต', 'แตะพอร์ตเพื่อสลับบิต หรือพิมพ์ค่า', `<label class="x312-in"><span>qsfp_modprs</span><input id="mk" value="0x${(mask >>> 0).toString(16).padStart(8, '0')}" spellcheck="false"></label>
   <p class="defnote" style="padding-bottom:0">ตัวเลขใหญ่คือค่าบิต ตัวเลขเล็กคือเลขพอร์ต</p><div class="x312-ports">${ports.map(b => `<span data-b="${b}" class="${present(b) ? 'p' : 'e'}"><b>${(mask >>> b) & 1}</b><small>${b + 1}</small></span>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button data-c="1" aria-pressed="${conv === 1}">ผู้ผลิตนี้ 1 = มีโมดูล</button><button data-c="0" aria-pressed="${conv === 0}">ผู้ผลิตนี้ 0 = มีโมดูล</button></div>
   <p class="defnote">บิต 0 คือพอร์ต 1 ดังนั้นตัวท้าย <code>b</code> = 1011 ทำให้บิต 2 หรือพอร์ต 3 ต่างจากพวก ถ้า 1 = มี จะแปลว่ามีโมดูล <b>${pres.length}</b> พอร์ต แต่ถ้าความจริงคือ 0 = มี จะกลายเป็น <b>${wrong}</b> พอร์ต ความหมายจึงกลับด้านทั้งหมด ${api.res('อย่าเดา ถามพี่', 'may')}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-b]'), c = e.target.closest('[data-c]');
    if (b) mask = (mask ^ (1 << +b.dataset.b)) >>> 0; else if (c) conv = +c.dataset.c; else return;
    cardMask(api); panelMask(api); drawPorts(api);
    if (b) { const n = +b.dataset.b; if (n < 8) chipP(api, [1 + n * 1.6 + .6, 8.4, 1], -30, -60, `พอร์ต ${n + 1}: ${present(n) ? 'มีโมดูล' : 'ว่าง'}`); }
  };
  api.A.oninput = e => {
    if (e.target.id !== 'mk') return; const v = parseInt(e.target.value.replace(/^0x/i, ''), 16); if (isNaN(v)) return;
    mask = v >>> 0; const p = e.target.selectionStart; cardMask(api); panelMask(api); drawPorts(api); const el = document.getElementById('mk'); el.focus(); el.setSelectionRange(p, p);
  };
}
function cardEE(api) {
  const {e, bytes, bad} = makeEE(), d = decode(bytes), last = macOk(fields.mac) ? macS(macN(fields.mac) + fields.nmac - 1) : '-';
  api.cardA('EEPROM แบบ TlvInfo: ช่องข้อมูลกลายเป็นไบต์', 'แก้ช่องแล้วดูไบต์และ CRC ทางขวาล่าง', `<div class="x312-in2"><label>Serial Number (0x23)<input id="fs" value="${E(fields.serial)}" spellcheck="false"></label><label>Base MAC (0x24)<input id="fm" value="${E(fields.mac)}" spellcheck="false"></label><label>MAC Addresses (0x2A)<input id="fn" value="${fields.nmac}" inputmode="numeric"></label><label>MAC ตัวสุดท้าย<input value="${last}" readonly></label></div>
   <div class="defs" style="padding-top:0"><button id="tp" aria-pressed="${tamper}">แก้ไบต์ serial เอง (ไม่คิด CRC ใหม่)</button><button id="bk" aria-pressed="${blank}">EEPROM ว่าง เป็น FF ทั้งแผ่น</button><button id="rs">คืนค่าป้าย</button></div>
   <p class="defnote">หัว 11 ไบต์ = <code>TlvInfo\\0</code> 8 ไบต์ + version 0x01 + ความยาว 2 ไบต์ (${e.total} ไบต์) แล้วตามด้วย TLV ทีละก้อน ปิดท้ายด้วย <code>FE 04</code> และ CRC-32 อีก 4 ไบต์ ทั้งก้อนไม่เกิน 2,048 ไบต์<br>MAC ตัวสุดท้าย = base + ${fields.nmac} − 1 = <b>${last}</b></p>
   <p class="defnote">${d.blank ? api.res('ไม่พบ TlvInfo', 'bad') + ' type 0xFF ห้ามใช้ จึงรู้ทันทีว่า EEPROM ว่าง' : d.ok ? api.res('(checksum valid)', 'ok') + ' CRC ที่เก็บไว้ตรงกับที่คำนวณจากไบต์ทั้งก้อน' : api.res('(*** checksum invalid)', 'bad') + ' มีไบต์ถูกแก้หลังคิด CRC แก้ไบต์ไหนก็ตาม CRC จะไม่ตรง'}</p>`);
  panelHex(api, bytes, e.reg, bad);
  api.A.onclick = ev => {
    const t = ev.target;
    if (t.closest('#tp')) { tamper = !tamper; blank = false; } else if (t.closest('#bk')) { blank = !blank; tamper = false; } else if (t.closest('#rs')) { fields = {...LABEL}; tamper = blank = false; } else return;
    cardEE(api); fire(term(api, SYSEE(eeBytes)));
  };
  api.A.oninput = ev => {
    const t = ev.target, id = t.id; if (!['fs', 'fm', 'fn'].includes(id)) return;
    if (id === 'fs') fields.serial = t.value.slice(0, 40); if (id === 'fm') fields.mac = t.value.toUpperCase(); if (id === 'fn') fields.nmac = Math.max(0, Math.min(65535, parseInt(t.value) || 0));
    const p = t.selectionStart; cardEE(api); term(api, SYSEE(eeBytes), false); const el = document.getElementById(id); el.focus(); el.setSelectionRange(p, p);
  };
}
const charCmp = (a, b) => { const n = Math.max(a.length, b.length); let s = ''; for (let i = 0; i < n; i++) { const x = b[i] ?? ''; s += a[i] === b[i] ? E(x) : `<mark class="x312-diff">${E(x || '␣')}</mark>`; } return s; };
const logT = (api, t) => api.cardB(t || 'สิ่งที่อ่านได้', 'ค่าตัวอย่าง', api.logTable(['อ่านอะไร', 'ค่า', 'ผล'], 'ยังไม่ได้อ่าน'));
const CARDS = [api => { cardCpld(api); logT(api); }, api => { cardVer(api); logT(api); }, api => { cardMask(api); logT(api); }, api => { cardEE(api); logT(api); }];

/* ---------- cues ---------- */
const sweepMask = async a => { for (let b = 0; b < 8; b++) { a.qa('.x312-mb').forEach((e, i) => e.classList.toggle('pick', i === b)); chipP(a, [1 + b * 1.6 + .6, 8.4, 1], -30, -60, `บิต ${b} = พอร์ต ${b + 1}: ${(mask >>> b) & 1}`, b === 2 ? 'bad' : ''); await a.sleep(420); } a.qa('.x312-mb').forEach(e => e.classList.remove('pick')); };
const CUE = [
  [a => { on(a, ['CPLD']); FLOWS = [['cC', 3, 1]]; chipP(a, SPOT.CPLD, -50, -60, 'CPLD: ชิป logic ที่โปรแกรมได้'); },
   a => { grp = 'reset'; cardCpld(a); showGroup(a); },
   a => { grp = 'port'; cardCpld(a); showGroup(a); },
   a => { grp = 'led'; cardCpld(a); showGroup(a); },
   a => { grp = 'ver'; cardCpld(a); showGroup(a); FLOWS = [['cC', 4, 1.2], ['rS', 3, 1, 'g'], ['rP', 4, 1], ['rA', 3, 1, 'bad']]; },
   a => { on(a, ['CPU', 'CPLD']); FLOWS = [['cC', 5, 1.4]]; a.chip(20, 34, 'เข้าถึงได้ 3 ทาง: sysfs, i2cget หรือ LPC/IO แล้วแต่ผู้ผลิต'); },
   a => { on(a, ['ASIC', 'PORTS']); FLOWS = [['rA', 5, 1.6, 'bad'], ['rP', 6, 1.6, 'bad']]; a.chip(20, 34, 'ห้าม setreg หรือ i2cset ไปที่ CPLD', 'bad'); }],
  [a => { on(a, ['CPLD']); FLOWS = [['cC', 3, 1]]; ver = 0x0a; cardVer(a); panelVer(a); a.chip(20, 34, 'driver CPLD ใน repo ของ SONiC (dx010_cpld) มีไฟล์ getreg'); },
   a => { fire(term(a, GETREG(0x0a))); a.pan(860); a.chip(20, 34, 'path ของ SW-800 ยืมแบบนั้นมาเป็นตัวอย่าง'); },
   a => { FLOWS = [['cC', 4, 1.4], ['rC', 4, 1.4]]; tMark(a, 1, 'em'); a.chip(20, 34, 'เขียนเลข register 0x100 ลงไปก่อน'); },
   a => { tMark(a, 4, 'em'); a.log(['cat getreg', '0x0a', 'ตรง BOM']); a.chip(20, 34, 'อ่านไฟล์เดิมได้ 0x0a ตรง BOM'); },
   a => { ver = 0x09; cardVer(a); panelVer(a); fire(term(a, GETREG(0x09))); a.log(['cat getreg', '0x09', 'FAIL image เก่า'], 'bad'); a.chip(20, 34, 'อ่านได้ 0x09 = FAIL: CPLD image เก่ากว่า', 'bad'); },
   a => { a.chip(20, 34, 'บันทึกค่าแล้วแจ้งพี่ ห้ามอัปเดต CPLD เอง', 'bad'); }],
  [a => { on(a, ['PORTS']); FLOWS = [['rP', 6, 1]]; panelMask(a); a.chip(20, 34, 'qsfp_modprs: 32 บิต = 32 พอร์ต'); },
   a => { fire(term(a, [cmd('cat qsfp_modprs'), ['0xfffffffb']])); fire(sweepMask(a)); a.pan(860); },
   a => { a.qa('.x312-mb').forEach((e, i) => e.classList.toggle('pick', i < 4)); a.chip(20, 34, 'ตัวท้าย b = 1011 อ่านจากขวาไปซ้าย: บิต 0 ถึง 3'); },
   a => { a.qa('.x312-mb').forEach((e, i) => e.classList.toggle('pick', i === 2)); on(a, ['P2']); a.log(['qsfp_modprs', '0xfffffffb', 'พอร์ต 3 ต่างจากพวก']); chipP(a, [1 + 2 * 1.6 + .6, 8.4, 1], -30, -60, 'บิต 2 = พอร์ต 3 ต่างจากพวก', 'bad'); },
   a => { fire((async () => { conv = 0; cardMask(a); panelMask(a); drawPorts(a); a.chip(20, 34, 'ถ้าผู้ผลิตใช้ 0 = มี: มีโมดูลแค่พอร์ต 3', 'may'); await a.sleep(2400); conv = 1; cardMask(a); panelMask(a); drawPorts(a); a.chip(20, 34, 'ถ้าใช้ 1 = มี: พอร์ต 3 ว่าง ที่เหลือมีโมดูล', 'may'); })()); },
   a => { a.qa('.x312-mb').forEach(e => e.classList.remove('pick')); on(a, ['PORTS']); a.chip(20, 34, 'อย่าเดาความหมายของ 0 กับ 1 ถามพี่ แล้วเทียบกับพอร์ตที่เสียบจริง', 'bad'); }],
  [a => { on(a, ['EE']); FLOWS = [['cE', 4, 1]]; fields = {...LABEL}; tamper = blank = false; cardEE(a); a.chip(20, 34, 'EEPROM ของระบบ: เก็บตัวตนของสวิตช์'); },
   a => { a.qa('.x312-hb').forEach((e, i) => e.classList.toggle('pick', i < 11)); a.chip(20, 34, 'หัว 11 ไบต์: TlvInfo\\0 + version + ความยาว'); },
   a => { a.qa('.x312-hb').forEach((e, i) => e.classList.toggle('pick', i >= 11 && i < 13)); a.chip(20, 34, 'TLV: 21 = type Product Name, 06 = ยาว 6 ไบต์ แล้วตามด้วย SW-800'); },
   a => { a.qa('.x312-hb').forEach(e => e.classList.remove('pick')); fire(term(a, SYSEE(eeBytes))); a.pan(860); a.log(['Serial Number', LABEL.serial, 'ตรงป้าย']); a.log(['Base MAC', LABEL.mac, 'ตรงป้าย']); on(a, ['EE', 'LBL']); chipP(a, SPOT.LBL, -40, -60, 'เทียบกับป้ายบนเครื่องทุกตัวอักษร'); },
   a => { a.log(['MAC ตัวสุดท้าย', '0C:29:EF:5A:10:7F', 'base + 127']); a.chip(20, 34, 'MAC 128 ตัว: ตัวสุดท้าย = base + 127 = 0C:29:EF:5A:10:7F'); },
   a => { scanOn = true; fire((async () => { tamper = true; cardEE(a); await term(a, SYSEE(eeBytes)); await a.sleep(1200); scanOn = false; a.qa('.x312-hb').forEach(e => e.classList.remove('scan')); })()); a.log(['แก้ไบต์ serial เอง', 'CRC เดิม', '(*** checksum invalid)'], 'bad'); a.chip(20, 34, 'แก้ไบต์เดียว CRC ก็ไม่ตรง', 'bad'); },
   a => { fire((async () => { tamper = false; blank = true; cardEE(a); await term(a, SYSEE(eeBytes)); })()); a.chip(20, 34, 'FF ทั้งแผ่น: type 0xFF ห้ามใช้ จึงรู้ทันทีว่าว่าง', 'bad'); },
   a => { blank = false; cardEE(a); fire(term(a, SYSEE(eeBytes))); a.chip(20, 34, 'อ่านได้ ห้ามเขียนเอง: ไม่แก้ serial หรือ MAC ด้วย i2cset', 'bad'); }]
];

/* ---------- lab ---------- */
const LSC = {ok: 'เครื่องปกติ', swap: 'serial สลับหลัก', bad: 'EEPROM เสีย', old: 'CPLD เก่า'};
function labCard(api) {
  api.cardA('ตรวจตัวตนเครื่องก่อนส่ง', 'เลือกสิ่งที่เกิดกับเครื่องนี้', `<div class="defs">${Object.entries(LSC).map(([k, t]) => `<button data-s="${k}" aria-pressed="${k === labScen}">${t}</button>`).join('')}</div>
   <p class="defnote">ป้ายบนเครื่องและ MES: serial <code>${LABEL.serial}</code> base MAC <code>${LABEL.mac}</code> part <code>${LABEL.part}</code> MAC ${LABEL.nmac} ตัว และ BOM ต้องการ CPLD <code>0x0a</code> สคริปต์อ่าน getreg และ <code>show platform syseeprom</code> แล้วเทียบทีละตัวอักษร ทุกขั้นอ่านอย่างเดียว</p>`);
  api.A.onclick = e => { const s = e.target.closest('[data-s]'); if (!s) return; labScen = s.dataset.s; labCard(api); };
  api.A.oninput = null;
}
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>1</i>เทียบ EEPROM กับป้าย</h3><p>เลือกสถานการณ์ แล้วกด <b>อ่านและเทียบ</b> ตัวอักษรที่ไม่ตรงจะถูกระบายสี</p></div>`;
  return `<div class="blk stepc"><h3><i>${r.ok ? '✓' : '!'}</i>${E(r.t)}</h3><p>${r.p}</p></div>
   <div class="blk"><div class="kv">${r.rows.map(([a, b]) => `<div>${E(a)}</div><div class="x312-mono">${b}</div>`).join('')}</div></div>
   ${r.ok ? '' : `<div class="blk miss"><h4>ทำต่ออย่างไร</h4><ul><li>จดผลทั้งหน้าจอลง log</li><li>เทียบกับป้าย MES และ <code>ipmitool fru print</code> ของ BMC</li><li>แจ้งพี่ ห้ามแก้ EEPROM หรืออัปเดต CPLD เอง</li></ul></div>`}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-12',
  title: 'CPLD และ EEPROM ประจำเครื่อง',
  sub: 'CPLD คุมสาย reset และสัญญาณของพอร์ตบนบอร์ด ส่วน EEPROM เก็บตัวตนของสวิตช์ เช่น serial และ MAC บทนี้สอนวิธี **อ่านและเทียบ** โดยไม่ไปแก้อะไร',
  cap: 'บอร์ดสวิตช์ SW-800 ที่มี CPLD, ASIC, EEPROM ของระบบ, ป้าย serial และพอร์ตแปดพอร์ตแรก ค่าทุกตัวเป็นตัวอย่าง',
  alt: 'บอร์ดสวิตช์แบบสามมิติที่มีสายจาก CPLD ไปยัง ASIC พอร์ตและ PSU จอ terminal และแผงแสดงบิตหรือไบต์ของ EEPROM',
  view: [1040, 560],
  css: `
#scene .x312-tw{fill:#20262b;stroke:#3a4249;stroke-width:1}
#scene .x312-tb{fill:#2c343a}
#scene .x312-tt{font:600 11.5px var(--mono);fill:#aab4bc}
#scene .x312-tl{font:500 11px var(--mono);fill:#e8ecef;white-space:pre}
#scene .x312-tl.cmd{fill:#f4c64e}#scene .x312-tl.bad{fill:#ff8f85}#scene .x312-tl.ok{fill:#9fe3b5}#scene .x312-tl.may{fill:#ffd166}
#scene .x312-tl.em{text-decoration:underline;font-weight:700;fill:#fff3b0}
#scene #tcur{fill:#e8ecef}
#scene .silk{font:600 11px var(--mono);fill:#f2f2f2}
#scene .x312-lw{font:700 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x312-lbl{font:600 9px var(--mono);fill:#222}
#scene .x312-h{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x312-h.on{opacity:1}
#scene .x312-tr{fill:none;stroke-width:1.8;opacity:.85}
#scene .x312-tr.r{stroke:#ff6b5e}#scene .x312-tr.b{stroke:#5aa7ff}#scene .x312-tr.g{stroke:#3ccf72}#scene .x312-tr.y{stroke:#f4c64e}
#scene .x312-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x312-dot.bad{fill:var(--r);stroke:#7a1d1d}#scene .x312-dot.g{fill:#3ccf72;stroke:#145c2e}
#scene .x312-dot.off{opacity:0}
#scene .x312-led{fill:#38d16a}#scene .x312-led.dim{fill:#1d6b38}#scene .x312-led.off{fill:#444}
#scene .x312-pp{fill:#20262b;stroke:#3a4249}
#scene .x312-pt{font:600 12px var(--mono);fill:#f4c64e}
#scene .x312-pv{font:600 11.5px var(--mono);fill:#e8ecef}
#scene .x312-pv.ok{fill:#9fe3b5}#scene .x312-pv.bad{fill:#ff8f85}
#scene .x312-big{font:700 30px var(--mono);fill:#e8ecef}#scene .x312-big.ok{fill:#9fe3b5}#scene .x312-big.bad{fill:#ff8f85}
#scene .x312-sm{font:500 11px var(--sans);fill:#aab4bc}
#scene .x312-mb rect{fill:#2c343a;stroke:#4a5057}
#scene .x312-mb text.v{font:700 12px var(--mono);fill:#e8ecef}
#scene .x312-mb text.n{font:500 8.5px var(--mono);fill:#8a949c}
#scene .x312-mb.p rect{fill:#173a63;stroke:#5aa7ff}
#scene .x312-mb.e rect{fill:#2c343a;stroke:#4a5057}
#scene .x312-mb.pick rect{stroke:#fff3b0;stroke-width:3}
#scene .x312-hb{font:600 12px var(--mono);fill:#e8ecef}
#scene .x312-hb.h{fill:#ffd58a}#scene .x312-hb.t{fill:#8fc4ff}#scene .x312-hb.v{fill:#d6e6f7}#scene .x312-hb.c{fill:#ff8f85}
#scene .x312-hb.x{fill:#fff;text-decoration:underline;font-weight:800}
#scene .x312-hb.pick{fill:#fff3b0;text-decoration:underline}
#scene .x312-hb.scan{fill:#20262b;stroke:#fff3b0;stroke-width:5px;paint-order:stroke}
.x312-in{display:flex;flex-direction:column;gap:4px;padding:6px 16px;font-size:13px;color:var(--ink2)}
.x312-in input,.x312-in2 input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 13px var(--mono);color:var(--ink);min-width:0}
.x312-in2{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 16px}.x312-in2 label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x312-ports{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;padding:8px 16px}
.x312-ports span{border:1.5px solid var(--line);display:flex;flex-direction:column;align-items:center;padding:3px 0;cursor:pointer}
.x312-ports span.p{border-color:var(--blue);background:var(--bsoft)}
.x312-ports b{font:700 14px var(--mono)}.x312-ports small{font:500 10px var(--sans);color:var(--ink2)}
.defs button.x312-no{border-color:var(--r);color:var(--r)}
.x312-diff{background:var(--rsoft);color:var(--r);font-weight:700;outline:1px solid var(--r)}
.x312-mono{font-family:var(--mono);word-break:break-all}
`,
  steps: [
    {t: 'CPLD คุมอะไรบนบอร์ด',
      p: 'CPLD เป็นชิป logic ที่โปรแกรมได้ ข้างในมี register บอก **version** และคุมสาย **reset** ของ ASIC, PHY และโมดูลแต่ละพอร์ต รวมถึงสัญญาณ presence, LPMODE, LED, PSU present และ power good เข้าถึงได้ 3 ทางแล้วแต่ผู้ผลิต และแผนที่ register เป็นเอกสารลับ',
      say: ['บนบอร์ดสวิตช์มีชิปตัวเล็กชื่อ CPLD ซึ่งเป็นชิป logic ที่โปรแกรมได้ และมีขนาดเล็กกว่า ASIC มาก',
        'CPLD คุมสาย reset ของ ASIC และ PHY ดูเส้นสีแดงที่วิ่งจาก CPLD ไปที่ ASIC',
        'CPLD ยังคุมสัญญาณของพอร์ตแต่ละพอร์ต เช่นบอกว่ามีโมดูลเสียบอยู่ไหมที่เรียกว่า presence โหมดประหยัดไฟ LPMODE และสาย reset ของโมดูล',
        'นอกจากนั้นยังคุม LED บอกว่า PSU เสียบอยู่และไฟดีหรือไม่ และส่ง interrupt',
        'และมี register ที่บอก version ของบอร์ดและของตัว CPLD เอง',
        'เราเข้าถึง register ของ CPLD ได้สามทาง คือไฟล์ใน sysfs ที่ driver ของผู้ผลิตสร้างให้ คำสั่ง i2cget ไปที่ address ของ CPLD หรือพอร์ต LPC ของ CPU ทางไหนใช้ได้ขึ้นกับผู้ผลิต และแผนที่ register เป็นเอกสารลับ จึงต้องถามพี่',
        'ข้อห้ามสำคัญคือห้ามเขียน register ของ CPLD ด้วย setreg หรือ i2cset เพราะถ้าโดน register reset เพียงตัวเดียว ASIC หรือโมดูลทุกพอร์ตจะ reset กลางเทส'],
      photos: [{f: 'cpld_chip.jpg', t: 'ชิป CPLD (Altera MAX 7128) บนบอร์ดทดลอง ชื่อรุ่นพิมพ์อยู่บนตัวชิป บนสวิตช์จริง CPLD เล็กกว่า ASIC มาก'}],
      kv: [['reset', 'ASIC, PHY และโมดูลแต่ละพอร์ต'], ['พอร์ต', 'presence, LPMODE และ reset'], ['อื่น ๆ', 'LED, PSU present และ power good, interrupt'], ['เข้าถึง', 'sysfs, i2cget หรือ LPC/IO แล้วแต่ผู้ผลิต']],
      mis: ['`setreg` หรือ `i2cset` ไปที่ CPLD ทำให้ **ASIC หรือโมดูลทุกพอร์ต reset กลางเทส**', 'เดาความหมายของบิต 0 กับ 1 ใน CPLD เอง'],
      q: {q: 'ทำไมห้ามใช้ setreg หรือ i2cset กับ CPLD', o: ['เพราะอ่านค่าได้ช้า', 'เพราะ register reset ตัวเดียวทำให้ ASIC หรือทุกพอร์ต reset กลางเทส', 'เพราะ CPLD ไม่มี register'], a: 1, w: 'CPLD คุมสาย reset จริงของ ASIC และโมดูล การเขียนผิดตัวเดียวจึงทำให้อุปกรณ์ reset ระหว่างเทสได้ทันที'}},
    {t: 'อ่าน version ผ่านไฟล์ getreg',
      p: 'driver CPLD สาธารณะรุ่นหนึ่งใน repo ของ SONiC (dx010_cpld) มีไฟล์ `getreg` ที่ใช้สองขั้น คือ **เขียนเลข register ลงไปก่อน แล้วอ่านค่ากลับ** ถ้า BOM ต้องการ `0x0a` แต่อ่านได้ `0x09` ถือว่า **FAIL** ให้บันทึกแล้วแจ้งพี่ ห้ามอัปเดต CPLD เอง',
      say: ['driver ของ CPLD ที่เปิดเป็นสาธารณะรุ่นหนึ่งใน repo ของ SONiC ชื่อ dx010_cpld มีไฟล์ชื่อ getreg setreg และ qsfp_modprs ส่วน path ของ SW-800 ในบทนี้ยืมแบบนั้นมาเป็นตัวอย่าง รุ่นอื่นอาจต่างกัน',
        'ไฟล์ getreg ใช้สองขั้น ขั้นแรกเราเขียนเลข register ที่อยากอ่านลงไปก่อน ในตัวอย่างคือ 0x100',
        'จากนั้นอ่านไฟล์เดิมด้วย cat ก็จะได้ค่าของ register นั้นกลับมา',
        'ในตัวอย่างนี้อ่านได้ 0x0a ซึ่งตรงกับค่าที่ BOM ต้องการ จึงผ่าน',
        'แต่ถ้าอ่านได้ 0x09 แปลว่า CPLD ในเครื่องนี้เป็น image ที่เก่ากว่า และถือว่าไม่ผ่าน',
        'สิ่งที่ต้องทำคือบันทึกค่าแล้วแจ้งพี่ ห้ามอัปเดต CPLD เอง เพราะต้องใช้เครื่องมือและขั้นตอนที่สถานีกำหนด'],
      kv: [['getreg', 'เขียนเลข register แล้วอ่านค่ากลับ'], ['setreg', 'เขียนอย่างเดียว ห้ามใช้'], ['0x0a ตรง BOM', 'PASS'], ['0x09', 'FAIL: image เก่ากว่า แจ้งพี่']],
      mis: ['อัปเดต CPLD เอง ต้องใช้เครื่องมือและขั้นตอนที่สถานีกำหนด'],
      q: {q: 'BOM ต้องการ CPLD version 0x0a แต่ cat getreg ได้ 0x09 ควรทำอย่างไร', o: ['อัปเดต CPLD ให้เป็น 0x0a เอง', 'บันทึกค่าแล้วแจ้งพี่', 'ถือว่าผ่านเพราะต่างกันนิดเดียว'], a: 1, w: 'ค่าไม่ตรง BOM คือ FAIL และการอัปเดต CPLD ต้องทำด้วยเครื่องมือของสถานีเท่านั้น'}},
    {t: 'mask presence: บิตละหนึ่งพอร์ต',
      p: '`qsfp_modprs` เป็นเลข 32 บิต **บิตละหนึ่งพอร์ต** โดยบิต 0 คือพอร์ตแรก ตัวอย่าง `0xfffffffb` ตัวท้าย `b` = 1011 จึงทำให้พอร์ต 3 ต่างจากพวก แต่ **มีโมดูล = 0 หรือ 1 แล้วแต่ผู้ผลิต** จึงอย่าเดา ให้ถามพี่',
      say: ['ไฟล์ qsfp_modprs บอกว่าพอร์ตไหนมีโมดูลเสียบอยู่ โดยเก็บเป็นเลข 32 บิต บิตละหนึ่งพอร์ต',
        'ในตัวอย่างอ่านได้ 0xfffffffb และบิต 0 คือพอร์ตแรก ดูแผงทางขวาล่างที่ไล่บิตไปพร้อมกับพอร์ตในภาพ',
        'ตัวท้ายคือ b ซึ่งเป็นฐานสองได้ 1011 เมื่ออ่านจากขวาไปซ้ายจะได้บิต 0 ถึงบิต 3',
        'บิต 2 เป็นศูนย์ตัวเดียว จึงทำให้พอร์ต 3 ต่างจากพอร์ตอื่น',
        'แต่ศูนย์แปลว่ามีโมดูลหรือไม่มี ขึ้นกับผู้ผลิต ถ้าศูนย์แปลว่ามี ก็มีโมดูลแค่พอร์ต 3 แต่ถ้าหนึ่งแปลว่ามี พอร์ต 3 ก็เป็นพอร์ตเดียวที่ว่าง',
        'ดังนั้นอย่าเดาความหมายเอง ให้ถามพี่ แล้วเทียบกับพอร์ตที่เสียบโมดูลจริงหน้าเครื่อง'],
      photos: [{f: 'port_leds_qsfp.jpg', t: 'ช่องตรงกลางว่าง ไม่มีโมดูล ส่วนช่องอื่นมีไฟเขียวติด ภาพนี้คือสิ่งที่ต้องเทียบกับบิตใน qsfp_modprs'}, {f: 'qsfp_cables_plugged.jpg', t: 'สามช่องซ้ายมีสายเสียบอยู่ ส่วนสองช่องขวาว่าง เลขพอร์ตพิมพ์ไว้ข้างช่อง ใช้ดูว่าบิตไหนตรงกับช่องไหน'}],
      kv: [['32 บิต', '32 พอร์ต'], ['บิต 0', 'พอร์ตแรก'], ['b = 1011', 'บิต 2 หรือพอร์ต 3 ต่างจากพวก'], ['0 หรือ 1 = มี', 'แล้วแต่ผู้ผลิต ถามพี่']],
      mis: ['เดาความหมายของบิต 0 กับ 1 ใน CPLD เอง ทำให้อ่านผลกลับด้านทั้งเครื่อง'],
      q: {q: 'qsfp_modprs = 0xfffffffb บิตไหนต่างจากพวก และตรงกับพอร์ตอะไร', o: ['บิต 3 พอร์ต 3', 'บิต 2 พอร์ต 3', 'บิต 0 พอร์ต 1'], a: 1, w: 'b = 1011 อ่านจากขวาไปซ้าย บิต 2 เป็นศูนย์ และบิต 0 คือพอร์ต 1 บิต 2 จึงเป็นพอร์ต 3'}},
    {t: 'EEPROM แบบ TlvInfo: serial และ MAC',
      p: 'EEPROM ของระบบใช้รูปแบบ **TlvInfo** ที่ ONIE กำหนด คือหัว `TlvInfo` ตามด้วยข้อมูลทีละก้อนแบบ type ความยาว ค่า และปิดท้ายด้วย **CRC-32** อ่านด้วย `show platform syseeprom` แล้วเทียบ serial และ MAC กับป้าย **ทุกตัวอักษร** บรรทัดสุดท้ายต้องเป็น `(checksum valid)`',
      say: ['EEPROM ของระบบเก็บตัวตนของสวิตช์ เช่นชื่อรุ่น part number serial และ MAC โดยใช้รูปแบบชื่อ TlvInfo ที่ ONIE กำหนด',
        'หัวของข้อมูลยาว 11 ไบต์ คือข้อความ TlvInfo กับศูนย์ปิดท้ายรวม 8 ไบต์ ตามด้วย version และความยาวอีก 2 ไบต์',
        'หลังจากนั้นเป็นข้อมูลทีละก้อน แต่ละก้อนมี type ความยาว และค่า เช่น 21 คือ Product Name ยาว 6 ไบต์ แล้วตามด้วยคำว่า SW-800',
        'คำสั่ง show platform syseeprom ถอดให้เราอ่านง่าย แล้วเราต้องเทียบ serial และ base MAC กับป้ายบนเครื่องทุกตัวอักษร',
        'ถ้าเครื่องมี MAC 128 ตัว MAC ตัวสุดท้ายจะเท่ากับ base บวก 127 คือ 0C:29:EF:5A:10:7F',
        'ท้ายสุดของ EEPROM คือ CRC-32 ที่คุมทั้งก้อน ถ้ามีใครแก้ไบต์ไหนก็ตาม CRC จะไม่ตรง และคำสั่งจะขึ้นว่า checksum invalid',
        'type 0x00 และ 0xFF ห้ามใช้ ดังนั้นถ้า EEPROM ว่างหรือเป็น FF ทั้งแผ่น เราจะรู้ทันที',
        'จำไว้ว่า EEPROM อ่านได้แต่ห้ามเขียนเอง ห้ามแก้ serial หรือ MAC ด้วย i2cset หรือเขียนไฟล์ eeprom'],
      kv: [['0x21 / 0x22', 'Product Name และ Part Number'], ['0x23', 'Serial Number'], ['0x24 / 0x2A', 'Base MAC และจำนวน MAC'], ['0xFE', 'CRC-32 อยู่ท้ายสุด']],
      mis: ['**แก้ serial หรือ MAC ด้วย i2cset หรือเขียนไฟล์ eeprom เอง** CRC ไม่ตรงทันที และข้อมูลจะไม่ตรงกับ MES', 'เทียบ serial แค่ดูผ่าน ๆ ต้องตรงทุกตัวอักษร'],
      q: {q: 'base MAC คือ 0C:29:EF:5A:10:00 และมี MAC 128 ตัว MAC ตัวสุดท้ายคืออะไร', o: ['0C:29:EF:5A:10:80', '0C:29:EF:5A:10:7F', '0C:29:EF:5A:11:28'], a: 1, w: 'ตัวสุดท้าย = base + 127 และ 127 คือ 0x7F จึงได้ 0C:29:EF:5A:10:7F'}}
  ],
  draw(api) {
    I = api.iso(K, 292, 84);
    const {text, P, pts, cbox} = I;
    const f = v => v.toFixed(1);
    let s = I.grid(-1, 15, -1, 10);
    s += cbox(0, 0, 0, 14, 8.4, Z, '#1f6b3a');
    // traces
    const tr = (r, c) => `<polyline class="x312-tr ${c}" points="${pts(ROUTE[r].map(([x, y]) => [x, y, Z + .02]))}"/>`;
    s += tr('cC', 'y') + tr('cE', 'y') + tr('rA', 'r') + tr('rP', 'b') + tr('rS', 'g') + tr('rC', 'y');
    for (let i = 0; i < 8; i++) s += `<polyline class="x312-tr b" points="${pts([[1.6 + i * 1.6, 6.4, Z + .02], [1.6 + i * 1.6, 7.1, Z + .02]])}"/>`;
    // CPU, EEPROM, label
    s += I.ic(.7, .7, 1.8, 1.8, '', {z: Z, quad: true, pins: 7, H: .3}) + cbox(1, 1, Z + .3, 1.2, 1.2, .08, '#b8bec5') + text(1.6, 1.6, Z + .4, 'CPU', 'x312-lw', 5);
    s += I.ic(3.0, 1.0, .8, .6, '', {z: Z, pins: 4, H: .25}) + text(3.4, .45, Z, 'EEPROM', 'silk', 4);
    { const [lx, ly] = P(12.4, 2.9, Z); s += `<rect x="${f(lx - 60)}" y="${f(ly - 18)}" width="120" height="44" rx="2" style="fill:#f4f4f0;stroke:#b9b9b0"/>`; let bars = ''; for (let k = 0; k < 40; k++) bars += `<rect x="${f(lx - 50 + k * 2.5)}" y="${f(ly + 14)}" width="${k % 3 ? 1 : 1.8}" height="8" fill="#222"/>`; s += bars; }
    s += text(12.4, 2.9, Z + .02, 'S/N ' + LABEL.serial, 'x312-lbl', -4) + text(12.4, 2.9, Z + .02, 'MAC ' + LABEL.mac, 'x312-lbl', 8);
    // ASIC with heatsink
    s += cbox(4.2, 1.6, Z, 3.0, 3.0, .2, '#202124');
    for (let k = 0; k < 8; k++) s += cbox(4.3 + k * .36, 1.7, Z + .2, .14, 2.8, .7, '#a9afb5');
    s += text(5.7, 3.1, Z + 1.1, 'ASIC', 'x312-lw', 4);
    // CPLD
    s += I.ic(9.3, 3.0, 1.3, 1.3, 'CPLD', {z: Z, quad: true, pins: 5, H: .3, fs: 8});
    { const [x, y] = P(10.9, 3.0, Z + .1); s += `<circle id="cpldled" class="x312-led" cx="${f(x)}" cy="${f(y)}" r="3"/>`; }
    s += I.smdR(8.6, 2.2, Z, '472', {along: 'y', L: .7, W: .35, H: .15, fs: 6}) + I.mlcc(8.7, 4.1, Z, {L: .45, W: .25, H: .2}) + I.mlcc(8.7, 4.5, Z, {L: .45, W: .25, H: .2});
    // PSU connectors at rear
    s += cbox(11.4, .2, Z, 2.2, .6, .5, '#d9dadc') + text(12.5, .5, Z + .5, 'PSU1 PSU2', 'x312-lw', -14);
    // ports
    for (let i = 0; i < 8; i++) {
      const x = 1 + i * 1.6;
      s += cbox(x, 7.1, Z, 1.2, 1.5, .75, '#b9bec4');
      s += `<polygon points="${pts([[x + .15, 8.6, Z + .1], [x + 1.05, 8.6, Z + .1], [x + 1.05, 8.6, Z + .62], [x + .15, 8.6, Z + .62]])}" style="fill:#151515"/>`;
      s += `<g id="mod${i}">${cbox(x + .2, 7.6, Z + .14, .8, 1.35, .45, '#d4d6d9')}${cbox(x + .35, 8.95, Z + .24, .5, .5, .1, '#2a5bd7')}</g>`;
      const [lx, ly] = P(x + .6, 8.6, Z + .95); s += `<circle class="x312-led" id="pl${i}" cx="${f(lx)}" cy="${f(ly)}" r="3.4"/>`;
      s += text(x + .6, 8.6, Z + 1.3, String(i + 1), 'x312-lw', -2);
    }
    // highlights
    const hl = (id, x0, y0, x1, y1, z = Z) => `<polygon class="x312-h" id="h${id}" points="${pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    s += hl('CPLD', 9.0, 2.7, 10.9, 4.6) + hl('ASIC', 4.0, 1.4, 7.4, 4.8) + hl('EE', 2.7, .7, 4.1, 1.9) + hl('LBL', 11.1, 2.0, 14.0, 4.2) + hl('CPU', .4, .4, 2.8, 2.8) + hl('PSU', 11.2, 0, 13.8, 1.0) + hl('PORTS', .8, 6.9, 13.8, 9.1) + hl('P2', 4.0, 6.9, 5.6, 9.1);
    // terminal
    s += `<g><rect class="x312-tw" x="${TX}" y="${TY}" width="${TW}" height="${T0 + NL * LH - 8 - TY}" rx="8"/><rect class="x312-tb" x="${TX + 1}" y="${TY + 1}" width="${TW - 2}" height="24" rx="7"/>
      <circle cx="${TX + 16}" cy="${TY + 13}" r="4.5" fill="#ff6159"/><circle cx="${TX + 30}" cy="${TY + 13}" r="4.5" fill="#ffbd2e"/><circle cx="${TX + 44}" cy="${TY + 13}" r="4.5" fill="#28c941"/>
      <text class="x312-tt" x="${TX + 60}" y="${TY + 17}">admin@sw800-diag: ~ (ตัวอย่าง)</text>`;
    for (let i = 0; i < NL; i++) s += `<text class="x312-tl" id="tl${i}" x="${TX + 10}" y="${T0 + i * LH}"></text>`;
    s += `<rect id="tcur" width="6.6" height="12" x="${TX + 10}" y="${T0 - 10}"/></g>`;
    // panel
    s += `<g><rect class="x312-pp" x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="8"/><text class="x312-pt" id="pt0" x="${PX + 12}" y="${PY + 22}"></text><text class="x312-pv" id="pt1" x="${PX + 12}" y="${PY + PH - 12}"></text>`;
    s += `<g id="pv"><text class="x312-sm" x="${PX + 40}" y="${PY + 62}">BOM</text><text class="x312-big" id="pvb" x="${PX + 40}" y="${PY + 104}"></text>
      <text class="x312-sm" x="${PX + 190}" y="${PY + 62}">getreg อ่านได้</text><text class="x312-big" id="pvr" x="${PX + 190}" y="${PY + 104}"></text>
      <text class="x312-pv" id="pvv" x="${PX + 40}" y="${PY + 136}"></text></g>`;
    s += '<g id="pm">';
    for (let b = 0; b < 32; b++) { const r = Math.floor(b / 8), c = 7 - (b % 8), x = PX + 14 + c * 37, y = PY + 32 + r * 32; s += `<g class="x312-mb" id="mb${b}"><rect x="${x}" y="${y}" width="33" height="22" rx="3"/><text class="v" x="${x + 16.5}" y="${y + 16}" text-anchor="middle"></text><text class="n" x="${x + 16.5}" y="${y + 32}" text-anchor="middle">p${b + 1}</text></g>`; }
    s += '</g><g id="ph">';
    for (let i = 0; i < HB * HR; i++) s += `<text class="x312-hb" x="${PX + 14 + (i % HB) * 24.6}" y="${PY + 46 + Math.floor(i / HB) * 18}"></text>`;
    s += '</g></g>';
    for (let k = 0; k < 16; k++) s += `<circle class="x312-dot off" r="4.2"/>`;
    return s;
  },
  init(api) {
    DOTS = api.qa('.x312-dot');
    R = {}; for (const k in ROUTE) R[k] = ROUTE[k].map(([x, y]) => I.P(x, y, Z + .05));
  },
  before(api, k) {
    api.chip(null); on(api, []); tTok++; scanOn = false;
    if (k === 0) { grp = 'reset'; FLOWS = [['cC', 3, 1]]; panelVer(api); term(api, [cmd('ls /sys/devices/platform/sw800_cpld'), ['getreg  qsfp_modprs  setreg ...']], false); }
    if (k === 1) { bom = 0x0a; ver = 0x0a; FLOWS = [['cC', 3, 1]]; panelVer(api); term(api, [cmd('cd /sys/devices/platform/sw800_cpld')], false); }
    if (k === 2) { mask = 0xfffffffb; conv = 1; FLOWS = [['rP', 6, 1]]; panelMask(api); term(api, [cmd('cat qsfp_modprs'), ['0xfffffffb']], false); }
    if (k === 3) { fields = {...LABEL}; tamper = blank = false; FLOWS = [['cE', 4, 1]]; const {e, bytes, bad} = makeEE(); panelHex(api, bytes, e.reg, bad); term(api, SYSEE(bytes), false); }
    drawPorts(api); frame(api, 0);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      fire(runFor(api, 5500));
      if (i === 0) { on(api, ['LBL', 'EE']); FLOWS = [['cE', 4, 1]]; chipP(api, SPOT.LBL, -40, -60, 'ป้ายบนเครื่องคือค่าที่ต้องตรง'); }
      if (i === 1) { on(api, ['CPLD', 'EE']); FLOWS = [['cC', 3, 1.2], ['cE', 3, 1.2]]; api.chip(20, 34, 'อ่าน getreg และ syseeprom แล้วเทียบทีละตัวอักษร'); }
      if (i === 2) { on(api, ['EE']); api.chip(20, 34, 'ไม่ตรงหลักเดียวก็ FAIL และต้องขึ้น (checksum valid)', 'bad'); }
      if (i === 3) { on(api, []); api.chip(20, 34, 'เสียแล้ว: จด log เทียบ MES กับ ipmitool fru print แจ้งพี่'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ตรวจตัวตนเครื่อง', run: 'อ่านและเทียบ',
    photos: [{f: 'cpld_chip.jpg', t: 'CPLD และ EEPROM อ่านได้ แต่ห้ามเขียนเอง การอัปเดต CPLD ต้องใช้เครื่องมือของสถานี'}],
    say: ['ในห้องทดลองนี้ เราจะตรวจตัวตนของเครื่องก่อนส่ง โดยเทียบค่าใน EEPROM กับป้ายบนเครื่องและ MES',
      'สคริปต์จะอ่าน version ของ CPLD จาก getreg แล้วอ่าน EEPROM ด้วย show platform syseeprom จากนั้นเทียบทีละตัวอักษร',
      'ต่างกันเพียงหลักเดียวก็ไม่ผ่าน และบรรทัดสุดท้ายต้องขึ้นว่า checksum valid',
      'ถ้าไม่ผ่าน ให้จดผลทั้งหน้าจอลง log เทียบกับ MES และ ipmitool fru print ของ BMC แล้วแจ้งพี่ ห้ามแก้เอง'],
    enter(api) {
      api.chip(null); on(api, []); tTok++; labRes = null; scanOn = false; fields = {...LABEL}; tamper = blank = false; mask = 0xfffffffb; conv = 1; drawPorts(api); FLOWS = []; frame(api, 0);
      bom = 0x0a; ver = 0x0a; panelVer(api); term(api, [cmd('# ตรวจตัวตนเครื่อง (ตัวอย่าง)')], false);
      labCard(api); logT(api, 'ผลเทียบ'); api.side(labSide(api));
    },
    async go(api) {
      labRes = null; api.side(labSide(api)); logT(api, 'ผลเทียบ');
      let going = true;
      fire((async () => { while (going) await runFor(api, 1500); })());
      try {
        // build the unit's EEPROM for the chosen scenario
        fields = {...LABEL}; tamper = blank = false;
        let bytes;
        if (labScen === 'swap') { fields.serial = 'SW8A1234576'; bytes = encode(fields).bytes; }
        else if (labScen === 'bad') { fields.mac = 'FF:FF:FF:FF:FF:FF'; const e = encode(fields); bytes = e.bytes.slice(); bytes[bytes.length - 1] ^= 0x5A; }
        else bytes = encode(fields).bytes;
        eeBytes = bytes;
        ver = labScen === 'old' ? 0x09 : 0x0a; bom = 0x0a;
        on(api, ['CPLD']); FLOWS = [['cC', 4, 1.4], ['rC', 4, 1.4]];
        await term(api, GETREG(ver)); panelVer(api);
        api.log(['CPLD version', hx(ver), ver === bom ? 'ตรง BOM' : 'FAIL image เก่า'], ver === bom ? '' : 'bad');
        await api.sleep(900);
        on(api, ['EE']); FLOWS = [['cE', 5, 1.4]];
        const e = encode(fields); panelHex(api, bytes, e.reg, []); scanOn = true;
        await term(api, SYSEE(bytes));
        await api.sleep(900); scanOn = false; api.qa('.x312-hb').forEach(x => x.classList.remove('scan'));
        const d = decode(bytes), get = t => { const r = d.rows.find(x => x.t === t); return r ? showV(r) : ''; };
        const cmp = [['Serial Number', LABEL.serial, get(0x23)], ['Base MAC', LABEL.mac, get(0x24)], ['Part Number', LABEL.part, get(0x22)], ['MAC Addresses', String(LABEL.nmac), get(0x2A)]];
        on(api, ['EE', 'LBL']);
        const rows = [['CPLD version', ver === bom ? api.res(hx(ver), 'ok') : api.res(hx(ver) + ' ≠ ' + hx(bom), 'bad')]];
        let fails = ver === bom ? 0 : 1;
        for (const [n, want, got] of cmp) {
          const ok = want === got, bad = n === 'Base MAC' && /^(FF:){5}FF$|^(00:){5}00$/.test(got);
          if (!ok || bad) fails++;
          rows.push([n, ok && !bad ? api.res(E(got), 'ok') : `ป้าย ${E(want)}<br>EEPROM ${charCmp(want, got)}`]);
          api.log([n, got, ok && !bad ? 'ตรงป้าย' : bad ? 'MAC ว่าง' : 'ไม่ตรงป้าย'], ok && !bad ? '' : 'bad');
          await api.sleep(500);
        }
        rows.push(['checksum', d.ok ? api.res('(checksum valid)', 'ok') : api.res('(*** checksum invalid)', 'bad')]);
        if (!d.ok) fails++;
        api.log(['checksum', d.ok ? 'valid' : 'invalid', d.ok ? 'ผ่าน' : 'CRC ไม่ตรง'], d.ok ? '' : 'bad');
        const ok = fails === 0;
        labRes = {ok, t: ok ? 'ตัวตนเครื่องตรงป้าย: PASS' : `FAIL ${fails} รายการ`, rows,
          p: ok ? 'CPLD ตรง BOM, serial และ MAC ตรงป้ายทุกตัวอักษร จำนวน MAC ตรงสเปก และขึ้น (checksum valid)'
            : labScen === 'swap' ? 'serial ใน EEPROM สลับสองหลักท้ายจากป้าย ต่างกันหลักเดียวก็ไม่ผ่าน' : labScen === 'bad' ? 'base MAC เป็น FF ทั้งหมดและ CRC ไม่ตรง แปลว่า EEPROM เสียหรือมีคนแก้ไบต์' : 'CPLD เป็น image ที่เก่ากว่า BOM'};
      } finally {
        going = false; FLOWS = []; api.side(labSide(api));
        if (labRes) api.chip(20, 34, labRes.t, labRes.ok ? '' : 'bad');
      }
    }
  }
});
}
