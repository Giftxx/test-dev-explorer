/* สรุป Linux หน้างาน (เล่ม 3) · หน้า 11 PSU กับ PMBus, ถอดรหัส LINEAR11 และพัดลม
   Facts: TestBench/handbook/summary4/p11_psu.py (deeper: handbook-linux/src)
   Real computation: LINEAR11 decode (signed N and Y), LINEAR16 VOUT with VOUT_MODE, 12 V ±5 % check,
   VOUT × IOUT against POUT, STATUS_WORD bit split with the page's diagnosis rules, PWM/255 to %,
   PSU fan word 0x1384 -> 3600 RPM, fan swap logic (fault follows the tray or stays with the slot). */
{
const E = TDX.api.esc;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let I;
const K = 31, Z = 1.6;
const ROUTE = {q1: [[2.1, 3.2], [2.1, 4.0], [1.8, 4.3], [1.8, 4.75]], q2: [[3.2, 2.1], [4.4, 2.1], [4.8, 2.6], [4.8, 4.75]]};
const hx = (n, w = 4) => '0x' + n.toString(16).padStart(w, '0');

/* ---------- maths ---------- */
const l11 = (w, signed = true) => {
  let n = (w >> 11) & 0x1F, y = w & 0x7FF;
  if (signed) { if (n > 15) n -= 32; if (y > 1023) y -= 2048; }
  return {n, y, v: y * 2 ** n};
};
const l16 = (mode, w) => { let n = mode & 0x1F; if (n > 15) n -= 32; return {n, y: w, v: w * 2 ** n}; };
const num = v => Math.abs(v) >= 1e5 ? v.toExponential(3) : (+v.toFixed(2)).toString();
const STATUS_BITS = {13: 'INPUT ปัญหาไฟเข้า', 11: 'POWER_GOOD# ไฟออกไม่ดี', 6: 'OFF ไม่จ่ายไฟออก', 3: 'VIN_UV ไฟเข้าต่ำ'};
const REGS = [
  {c: 0x88, n: 'READ_VIN', t: 'แรงดันไฟเข้า', u: 'V'}, {c: 0x8B, n: 'READ_VOUT', t: 'แรงดันไฟออก', u: 'V', l16: true},
  {c: 0x8C, n: 'READ_IOUT', t: 'กระแสออก', u: 'A'}, {c: 0x96, n: 'READ_POUT', t: 'กำลังไฟฟ้าออก', u: 'W'},
  {c: 0x8D, n: 'READ_TEMPERATURE_1', t: 'อุณหภูมิ', u: '°C'}, {c: 0x90, n: 'READ_FAN_SPEED_1', t: 'รอบพัดลม', u: 'RPM'},
  {c: 0x20, n: 'VOUT_MODE', t: 'ตัวคูณของ VOUT', u: ''}, {c: 0x79, n: 'STATUS_WORD', t: 'บิตบอก fault', u: ''},
  {c: 0x01, n: 'OPERATION', t: 'เปิดปิดไฟออก ห้ามเขียน', bad: true}, {c: 0x03, n: 'CLEAR_FAULTS', t: 'ห้ามสั่งเอง', bad: true}
];
// sample words per scenario (page values for PSU1; others built the same way)
const WORDS = {
  ok: {0x88: 0xF398, 0x20: 0x17, 0x8B: 0x181A, 0x8C: 0xF0B6, 0x96: 0x0911, 0x8D: 0xF845, 0x90: 0x1384, 0x79: 0x0000},
  noin: {0x88: 0x0000, 0x20: 0x17, 0x8B: 0x0000, 0x8C: 0x0000, 0x96: 0x0000, 0x8D: 0xF845, 0x90: 0x0000, 0x79: 0x2848},
  lowv: {0x88: 0xF398, 0x20: 0x17, 0x8B: 0x1600, 0x8C: 0xF0B6, 0x96: 0x08FA, 0x8D: 0xF845, 0x90: 0x1384, 0x79: 0x0000}
};
function decode(reg, W) {
  const w = W[reg.c];
  if (reg.c === 0x79) return {txt: w ? `มีบิต fault (${hx(w)})` : 'ไม่มี fault', v: w};
  if (reg.c === 0x20) { const n = l16(w, 0).n; return {txt: `N = ${n}`, v: n}; }
  if (reg.l16) { const d = l16(W[0x20], w); return {txt: `${num(d.v)} V`, v: d.v}; }
  const d = l11(w); return {txt: `${num(d.v)} ${reg.u}`, v: d.v};
}

/* ---------- state ---------- */
let regSel = 0x88, word = 0xF398, forget = false, mode16 = false, vmode = 0x17, vword = 0x181A, sw = 0x2848, vinZero = true;
let pwm = 153, rpm = [9600, 9550, 0, 9620], swapped = false, labScen = 'noin', labPsu = 2, labRes = null, cord2 = true, amber2 = false;

/* ---------- motion ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
let R = {}, FLOWS = [], DOTS = [], ph = 0, fanA = [0, 0, 0, 0], FANC = [];
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
function blades(i) {
  const [cx, y, cz] = FANC[i], r = .52, out = [];
  for (let k = 0; k < 3; k++) {
    const a = fanA[i] + k * 2.094, p = [];
    for (let t = -.32; t <= .33; t += .13) p.push([cx + r * Math.cos(a + t), y, cz + r * Math.sin(a + t)]);
    p.push([cx + .12 * Math.cos(a - .5), y, cz + .12 * Math.sin(a - .5)], [cx + .12 * Math.cos(a + .5), y, cz + .12 * Math.sin(a + .5)]);
    out.push(p.map(q => I.P(...q).map(v => v.toFixed(1)).join(',')).join(' '));
  }
  return out;
}
function frame(api, dt) {
  ph += dt * .0004;
  let u = 0;
  for (const [r, n, sp, c] of FLOWS) {
    const pts = R[r]; if (!pts) continue;
    for (let k = 0; k < n && u < DOTS.length; k++) { const e = DOTS[u++]; e.setAttribute('class', 'x311-dot ' + (c || '')); api.at(e, ptAt(pts, (ph * sp + k / n) % 1)); }
  }
  for (; u < DOTS.length; u++) DOTS[u].setAttribute('class', 'x311-dot off');
  for (let i = 0; i < 4; i++) {
    const r = shownRpm(i);
    if (r > 0) { fanA[i] += dt * r / 9600 * .012; blades(i).forEach((p, k) => api.q(`#fb${i}${k}`)?.setAttribute('points', p)); }
    api.q('#fled' + i)?.setAttribute('class', 'x311-led ' + (r > 0 ? '' : (ph * 8) % 1 < .5 ? 'amb' : 'off'));
  }
  api.q('#pled2')?.setAttribute('class', 'x311-led ' + (amber2 ? ((ph * 8) % 1 < .5 ? 'amb' : 'off') : ''));
  api.q('#pled1')?.setAttribute('class', 'x311-led');
  const cur = api.q('#tcur'); if (cur) cur.style.opacity = (ph * 9) % 1 < .5 ? 1 : 0;
}
const shownRpm = i => swapped ? (i === 2 ? 9580 : i === 3 ? 0 : rpm[i]) : rpm[i];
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
function tShow(api, i, s, c) { const e = api.q('#tl' + i); if (!e) return; e.textContent = s; e.setAttribute('class', 'x311-tl ' + (c || '')); }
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
      } else { if (tok !== tTok) return; tShow(api, i, s, c); tCur(api, i + 1, 0); await api.sleep(110); }
    }
    if (tok === tTok) tCur(api, tLines.length, 0);
  })();
}
const tMark = (api, i, c) => { const e = api.q('#tl' + i); if (e && tLines[i]) e.setAttribute('class', 'x311-tl ' + (tLines[i][1] || '') + ' ' + c); };
const cmd = s => ['$ ' + s, 'cmd'];
const LOOP = (bus, W) => [cmd('for r in 88 8b 8c 96 79; do'), ['>   sudo i2cget -y ' + bus + ' 0x58 0x$r w; done', 'cmd'], ...[0x88, 0x8B, 0x8C, 0x96, 0x79].map(c => [hx(W[c]), ''])];

/* ---------- decode panel (bottom right) ---------- */
const PX = TX, PY = 346, CW = 17.6;
function panel(api, m) {
  const cells = api.qa('.x311-bc'), txt = i => api.q('#pt' + i);
  const set = (bits, cls) => bits.forEach((b, i) => { const c = cells[i]; c.querySelector('text').textContent = b; c.setAttribute('class', 'x311-bc ' + (cls[i] || '')); });
  api.qa('.x311-bar').forEach(e => e.style.display = m.kind === 'fan' ? '' : 'none');
  cells.forEach(c => c.style.display = m.kind === 'fan' ? 'none' : '');
  api.q('#bitn').style.display = m.kind === 'fan' ? 'none' : '';
  const T = (a, b, c, d) => { [a, b, c, d].forEach((s, i) => { const e = txt(i); e.textContent = s || ''; }); };
  if (m.kind === 'l11') {
    const d = l11(m.w, !m.forget), bits = m.w.toString(2).padStart(16, '0').split('');
    set(bits, bits.map((_, i) => i < 5 ? 'n' : 'y'));
    T(`${m.name} = ${hx(m.w)}`, `N = ${bits.slice(0, 5).join('')} = ${(m.w >> 11) & 31}${!m.forget && ((m.w >> 11) & 31) > 15 ? ` − 32 = ${d.n}` : ''}`, `Y = ${hx(m.w & 0x7FF, 3)} = ${d.y}`, `ค่า = ${d.y} × 2^${d.n} = ${num(d.v)} ${m.u || ''}`);
    api.q('#pt3').setAttribute('class', 'x311-pv ' + (m.forget && ((m.w >> 11) & 31) > 15 ? 'bad' : ''));
  } else if (m.kind === 'l16') {
    const d = l16(m.mode, m.w), bits = m.w.toString(2).padStart(16, '0').split(''), ok = d.v >= 11.4 && d.v <= 12.6;
    set(bits, bits.map(() => 'y'));
    T(`VOUT_MODE ${hx(m.mode, 2)}  READ_VOUT ${hx(m.w)}`, `N = 5 บิตล่าง VOUT_MODE = ${m.mode & 31}${(m.mode & 31) > 15 ? ` − 32 = ${d.n}` : ''}`, `Y = ทั้ง 16 บิต = ${m.w}`, `ค่า = ${m.w} ${d.n < 0 ? '÷ ' + 2 ** -d.n : '× ' + 2 ** d.n} = ${num(d.v)} V ${ok ? 'ผ่าน' : 'ไม่ผ่าน'}`);
    api.q('#pt3').setAttribute('class', 'x311-pv ' + (ok ? 'ok' : 'bad'));
  } else if (m.kind === 'status') {
    const bits = m.w.toString(2).padStart(16, '0').split('');
    set(bits, bits.map((b, i) => b === '1' ? 'f' : ''));
    const on = Object.keys(STATUS_BITS).map(Number).filter(b => m.w >> b & 1).sort((a, b) => b - a);
    T(`STATUS_WORD = ${hx(m.w)}`, m.w ? on.map(b => `บิต ${b}`).join(' ') : 'ไม่มีบิตไหนตั้ง', m.w ? on.map(b => STATUS_BITS[b].split(' ')[0]).join(' ') : '0x0000 = ไม่มี fault', m.note || '');
    api.q('#pt3').setAttribute('class', 'x311-pv ' + (m.w ? 'bad' : 'ok'));
  } else if (m.kind === 'fan') {
    T(`pwm1 = ${m.pwm} → ${m.pwm} ÷ 255 = ${Math.round(m.pwm / 255 * 100)} %`, '', '', m.note || '');
    for (let i = 0; i < 4; i++) {
      const r = shownRpm(i), b = api.q('#bar' + i);
      b.querySelector('rect.v').setAttribute('width', (r / 10000 * 160).toFixed(1));
      b.querySelector('rect.v').setAttribute('class', 'v ' + (r === 0 ? 'bad' : ''));
      b.querySelector('text.r').textContent = `${r} RPM`;
    }
    api.q('#pt3').setAttribute('class', 'x311-pv');
  }
}

/* ---------- scene helpers ---------- */
const on = (api, ids) => { api.qa('.x311-h').forEach(e => e.classList.remove('on')); ids.forEach(i => api.q('#h' + i)?.classList.add('on')); };
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function setCord(api, plugged) { cord2 = plugged; api.q('#cord2on').style.display = plugged ? '' : 'none'; api.q('#cord2off').style.display = plugged ? 'none' : ''; }
const SPOT = {CPU: [2.1, 2.1, Z + .5], PSU1: [1.9, 7.6, 1.3], PSU2: [4.9, 7.6, 1.3], FAN: [11, 7.4, 1.4], FAN3: [12.0, 7.4, 1.4], CORD: [5.6, 9.0, .3]};

/* ---------- cards ---------- */
function cardRegs(api) {
  const r = REGS.find(x => x.c === regSel), W = WORDS.ok;
  api.cardA('register ของ PMBus (command code)', 'กดเลือก register ค่าตัวอย่างของ PSU1', `<div class="defs">${REGS.map(x => `<button data-c="${x.c}" aria-pressed="${x.c === regSel}" class="${x.bad ? 'x311-no' : ''}">${hx(x.c, 2)} ${x.n}</button>`).join('')}</div>
   ${r.bad ? `<p class="defnote">${api.res('ห้าม', 'bad')} <b>${r.n}</b> ${E(r.t)} การ์ดนี้ไม่ส่งคำสั่งนี้ เพราะเขียนแล้วไฟออกของ PSU อาจดับ หรือหลักฐาน fault หายไป ให้จด STATUS_WORD ลง log ก่อนเสมอ</p>`
    : `<pre class="x311-pre">$ sudo i2cget -y 9 0x58 ${hx(r.c, 2)} ${r.c === 0x20 ? '' : 'w'}\n${hx(W[r.c], r.c === 0x20 ? 2 : 4)}</pre><p class="defnote"><b>${r.n}</b> คือ${E(r.t)} ถอดรหัสได้ <b>${E(decode(r, W).txt)}</b> ${r.l16 ? '(VOUT ใช้ LINEAR16 กับ VOUT_MODE)' : r.c === 0x79 || r.c === 0x20 ? '' : '(LINEAR11)'}</p>`}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-c]'); if (!b) return; regSel = +b.dataset.c; cardRegs(api);
    const x = REGS.find(q => q.c === regSel);
    if (x.bad) { on(api, ['PSU1']); api.chip(20, 34, `ห้ามเขียน ${x.n}`, 'bad'); return; }
    FLOWS = [['q1', 3, 1.2], ['r1', 3, 1.2]];
    if (x.c === 0x79) panel(api, {kind: 'status', w: WORDS.ok[0x79]}); else if (x.l16) panel(api, {kind: 'l16', mode: 0x17, w: WORDS.ok[0x8B]}); else if (x.c !== 0x20) panel(api, {kind: 'l11', w: WORDS.ok[x.c], name: x.n, u: x.u});
  };
}
function cardStatus(api) {
  const bits = sw.toString(2).padStart(16, '0').split('');
  const on13 = sw >> 13 & 1, uv = sw >> 3 & 1, pg = sw >> 11 & 1;
  let dx;
  if (!sw) dx = api.res('ไม่มี fault', 'ok');
  else if (vinZero && (on13 || uv)) dx = api.res('ไม่มีไฟบ้านเข้า: เช็กสายไฟและ PDU ก่อน ยังไม่ต้องสงสัย PSU', 'bad');
  else if (!vinZero && pg) dx = api.res('ไฟเข้าปกติแต่ไฟออกไม่ดี: สงสัย PSU แล้วสลับช่องเพื่อยืนยัน', 'bad');
  else dx = api.res('มีบิต fault ให้จดลง log แล้วดูค่าที่อ่านได้ประกอบ', 'may');
  api.cardA('แยก STATUS_WORD เป็นบิต', 'แตะบิตเพื่อสลับ 0 กับ 1 ค่าตัวอย่าง', `<div class="x311-bits">${bits.map((b, i) => { const n = 15 - i; return `<span data-b="${n}" class="${b === '1' ? 'on' : ''} ${STATUS_BITS[n] ? 'nm' : ''}"><b>${b}</b><small>${n}</small></span>`; }).join('')}</div>
   <p class="defnote">STATUS_WORD = <b>${hx(sw)}</b> ${Object.keys(STATUS_BITS).map(Number).sort((a, b) => b - a).map(n => `<br><code>บิต ${n}</code> ${E(STATUS_BITS[n])} ${sw >> n & 1 ? api.res('ตั้ง', 'bad') : ''}`).join('')}<br>บิตอื่นดูความหมายในสเปกของรุ่น</p>
   <div class="defs" style="padding-top:0"><button id="vin" aria-pressed="${vinZero}">${vinZero ? 'READ_VIN ราว 0 V' : 'READ_VIN 230 V ปกติ'}</button><button id="s0">0x0000</button><button id="s1">0x2848</button></div>
   <p class="defnote">${dx}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-b]');
    if (b) sw ^= 1 << +b.dataset.b; else if (e.target.closest('#vin')) vinZero = !vinZero; else if (e.target.closest('#s0')) sw = 0; else if (e.target.closest('#s1')) sw = 0x2848; else return;
    cardStatus(api); panel(api, {kind: 'status', w: sw, note: vinZero && sw ? 'VIN ราว 0 V: เช็กสายไฟและ PDU' : ''});
  };
}
function cardL11(api) {
  if (mode16) {
    const d = l16(vmode, vword), ok = d.v >= 11.4 && d.v <= 12.6;
    api.cardA('VOUT แบบ LINEAR16', 'แก้ค่าที่อ่านได้ ผลคำนวณสด', `<div class="defs"><button id="m11">LINEAR11</button><button id="m16" aria-pressed="true">LINEAR16 (VOUT)</button></div>
     <div class="x311-in2"><label>VOUT_MODE (0x20)<input id="vm" value="${hx(vmode, 2)}" spellcheck="false"></label><label>READ_VOUT (0x8B)<input id="vw" value="${hx(vword)}" spellcheck="false"></label></div>
     <div class="defs" style="padding-top:0"><button data-v="${0x181A}">0x181a</button><button data-v="${0x1600}">0x1600</button></div>
     <p class="defnote">N = 5 บิตล่างของ VOUT_MODE = ${vmode & 31}${(vmode & 31) > 15 ? ` − 32 = <b>${d.n}</b>` : ''} และ Y = ทั้ง word = <b>${vword}</b><br>ค่า = ${vword} × 2^${d.n} = <b>${num(d.v)} V</b> เทียบเกณฑ์ตัวอย่าง 12 V ±5 % (11.4 ถึง 12.6 V) ${ok ? api.res('ผ่าน', 'ok') : api.res('ไม่ผ่าน', 'bad')}</p>
     <p class="defnote">เช็กความสมเหตุสมผล: ${num(d.v)} V × 45.5 A = <b>${num(d.v * 45.5)} W</b> ควรใกล้ READ_POUT ที่อ่านได้ (ตัวอย่าง 546 W) และ POUT ต้องน้อยกว่า PIN</p>`);
  } else {
    const d = l11(word, !forget), raw = l11(word, false), bits = word.toString(2).padStart(16, '0').split('');
    api.cardA('ถอดรหัส LINEAR11', 'พิมพ์ word หรือกดตัวอย่าง', `<div class="defs"><button id="m11" aria-pressed="true">LINEAR11</button><button id="m16">LINEAR16 (VOUT)</button></div>
     <div class="defs" style="padding-top:0">${[[0xF398, 'VIN'], [0xF0B6, 'IOUT'], [0x0911, 'POUT'], [0xF845, 'TEMP'], [0x1384, 'FAN']].map(([w, n]) => `<button data-w="${w}" aria-pressed="${w === word}">${n} ${hx(w)}</button>`).join('')}</div>
     <label class="x311-in"><span>word ที่ได้จาก <code>i2cget ... w</code></span><input id="ww" value="${hx(word)}" spellcheck="false"></label>
     <div class="x311-bits l">${bits.map((b, i) => `<span class="${i < 5 ? 'n' : 'y'}"><b>${b}</b><small>${15 - i}</small></span>`).join('')}</div>
     <p class="defnote">N = ${bits.slice(0, 5).join('')} = ${raw.n}${!forget && raw.n > 15 ? ` − 32 = <b>${d.n}</b>` : ''} &nbsp; Y = ${hx(word & 0x7FF, 3)} = <b>${d.y}</b><br>ค่า = ${d.y} × 2^${d.n} = <b>${num(d.v)}</b> ${forget && raw.n > 15 ? api.res('ลืมเครื่องหมายของ N ค่าใหญ่เกินจริง ' + Math.round(raw.v / l11(word).v).toLocaleString('en-US') + ' เท่า', 'bad') : ''}</p>
     <div class="defs" style="padding-top:0"><button id="fg" aria-pressed="${forget}">${forget ? 'ลืมเครื่องหมาย (ผิด)' : 'คิดเครื่องหมายของ N (ถูก)'}</button></div>`);
  }
  api.A.onclick = e => {
    const t = e.target;
    if (t.closest('#m11')) mode16 = false; else if (t.closest('#m16')) mode16 = true; else if (t.closest('#fg')) forget = !forget;
    else if (t.closest('[data-w]')) word = +t.closest('[data-w]').dataset.w; else if (t.closest('[data-v]')) vword = +t.closest('[data-v]').dataset.v; else return;
    cardL11(api); syncL11(api);
  };
  api.A.oninput = e => {
    const t = e.target, v = parseInt(t.value.replace(/^0x/i, ''), 16); if (isNaN(v)) return;
    if (t.id === 'ww') word = v & 0xFFFF; else if (t.id === 'vm') vmode = v & 0xFF; else if (t.id === 'vw') vword = v & 0xFFFF; else return;
    const id = t.id, p = t.selectionStart; cardL11(api); syncL11(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(p, p);
  };
}
const syncL11 = api => panel(api, mode16 ? {kind: 'l16', mode: vmode, w: vword} : {kind: 'l11', w: word, name: 'word', forget});
function cardFan(api) {
  const rs = [0, 1, 2, 3].map(shownRpm), avg = rs.reduce((a, b) => a + b, 0) / 4;
  api.cardA('พัดลม: PWM ที่สั่ง กับ RPM ที่หมุนจริง', 'เลื่อน PWM และลองไล่หาว่าเสียที่ไหน', `<label class="x311-sl">pwm1 <input id="pw" type="range" min="0" max="255" value="${pwm}"> <b>${pwm} ÷ 255 = ${Math.round(pwm / 255 * 100)} %</b></label>
   <div class="mes"><table><thead><tr><th>ช่อง</th><th>fanN_input</th><th>ดูว่า</th></tr></thead><tbody>${rs.map((r, i) => `<tr class="${r === 0 ? 'bad' : ''}"><td>fan${i + 1}</td><td>${r} RPM</td><td>${r === 0 ? api.res(pwm ? 'สั่งแล้วไม่หมุน' : 'ไม่ได้สั่ง', pwm ? 'bad' : 'may') : r < avg / 2 ? api.res('ต่ำกว่าตัวอื่นมาก', 'may') : api.res('ปกติ', 'ok')}</td></tr>`).join('')}</tbody></table></div>
   <div class="defs" style="padding-top:6px"><button id="swap" aria-pressed="${swapped}">${swapped ? 'สลับกลับ' : 'สลับถาด 3 กับช่อง 4'}</button></div>
   <p class="defnote">${swapped ? `หลังสลับ ศูนย์ย้ายไปอยู่ <b>ช่อง 4</b> ตามตัวถาด ${api.res('เสียที่ถาด', 'bad')}` : 'ถอดเสียบถาดใหม่และเช็กทิศลมบนป้ายก่อน ถ้ายังเป็นศูนย์ให้สลับกับช่องข้าง ๆ'}<br>พัดลมใน PSU: <code>i2cget -y 9 0x58 0x90 w</code> ได้ 0x1384 = ${l11(0x1384).y} × 2^${l11(0x1384).n} = <b>${l11(0x1384).v} RPM</b><br>เกณฑ์ "ต่ำกว่าตัวอื่นมาก" ในการ์ดนี้ใช้ครึ่งหนึ่งของค่าเฉลี่ยเป็นตัวอย่าง เกณฑ์จริงดูขั้นตอนของรุ่น</p>`);
  api.A.oninput = e => { if (e.target.id !== 'pw') return; pwm = +e.target.value; cardFan(api); panel(api, {kind: 'fan', pwm}); document.getElementById('pw').focus(); };
  api.A.onclick = e => { if (!e.target.closest('#swap')) return; swapped = !swapped; cardFan(api); panel(api, {kind: 'fan', pwm, note: swapped ? 'ศูนย์ย้ายตามถาด = เสียที่ถาด' : ''}); };
}
const logT = (api, t) => api.cardB(t || 'ค่าที่อ่านและถอดแล้ว', 'ค่าตัวอย่าง', api.logTable(['register', 'ดิบ', 'ถอดได้'], 'ยังไม่ได้อ่าน'));
const CARDS = [api => { cardRegs(api); logT(api); }, api => { cardStatus(api); logT(api); }, api => { cardL11(api); logT(api); }, api => { cardFan(api); api.cardB('ไฟล์ของพัดลม', 'ค่าตัวอย่าง', api.logTable(['ไฟล์', 'ค่า', 'แปลว่า'], 'ยังไม่ได้อ่าน')); }];

/* ---------- cues ---------- */
const CUE = [
  [a => { on(a, ['PSU1', 'PSU2']); FLOWS = [['q1', 3, 1], ['r1', 3, 1]]; chipP(a, SPOT.PSU1, -40, -70, 'PSU รายงานค่าของตัวเองผ่าน PMBus บน I2C'); },
   a => { fire((async () => { for (const c of [0x88, 0x8B]) { regSel = c; cardRegs(a); await a.sleep(1800); } })()); a.chip(20, 34, '0x88 READ_VIN   0x8B READ_VOUT'); },
   a => { on(a, ['CPU', 'PSU1']); FLOWS = [['q1', 4, 1.4], ['r1', 4, 1.4]]; fire(term(a, LOOP(9, WORDS.ok))); a.pan(860); chipP(a, SPOT.CPU, -40, -60, 'i2cget ทีละ register ได้เลขฐานสิบหก'); },
   a => { panel(a, {kind: 'l11', w: 0xF398, name: 'READ_VIN', u: 'V'}); a.chip(20, 34, 'เลขดิบต้องถอดรหัส หรือให้ driver ถอดให้'); },
   a => { fire((async () => { for (const [c, n, u] of [[0x88, 'READ_VIN', 'V'], [0x8C, 'READ_IOUT', 'A'], [0x96, 'READ_POUT', 'W']]) { panel(a, {kind: 'l11', w: WORDS.ok[c], name: n, u}); a.log([`${hx(c, 2)} ${n}`, hx(WORDS.ok[c]), num(l11(WORDS.ok[c]).v) + ' ' + u]); await a.sleep(1300); } panel(a, {kind: 'l16', mode: 0x17, w: 0x181A}); a.log(['0x8b READ_VOUT', '0x181a', '12.05 V']); })()); a.chip(20, 34, 'PSU1: 230 V เข้า 12.05 V ออก 45.5 A 546 W'); },
   a => { regSel = 0x01; cardRegs(a); on(a, ['PSU1', 'PSU2']); a.chip(20, 34, 'ห้ามเขียน 0x01 OPERATION และ 0x03 CLEAR_FAULTS', 'bad'); },
   a => { on(a, ['CPU']); chipP(a, SPOT.CPU, -40, -60, 'address, PAGE และ PSU ต่อกับ CPU หรือ BMC แล้วแต่รุ่น', 'may'); }],
  [a => { on(a, ['PSU2']); panel(a, {kind: 'status', w: 0}); FLOWS = [['q2', 3, 1], ['r2', 3, 1]]; a.chip(20, 34, 'STATUS_WORD 0x79: 16 บิต บิตละหนึ่ง fault'); },
   a => { on(a, ['PSU1']); FLOWS = [['q1', 3, 1.2], ['r1', 3, 1.2]]; panel(a, {kind: 'status', w: 0}); a.log(['PSU1 0x79', '0x0000', 'ไม่มี fault']); chipP(a, SPOT.PSU1, -40, -70, 'PSU1: 0x0000 ไม่มี fault'); },
   a => { on(a, ['PSU2']); amber2 = true; setCord(a, false); FLOWS = [['q2', 3, 1.2], ['r2', 3, 1.2, 'bad']]; sw = 0x2848; cardStatus(a); panel(a, {kind: 'status', w: 0x2848}); fire(term(a, [cmd('sudo i2cget -y 10 0x58 0x79 w'), ['0x2848', 'bad']])); a.log(['PSU2 0x79', '0x2848', 'มีบิต fault']); chipP(a, SPOT.PSU2, -40, -70, 'PSU2 ไฟส้ม STATUS_WORD 0x2848', 'bad'); },
   a => { fire((async () => { for (const b of [13, 11, 6, 3]) { const cs = a.qa('.x311-bc'); cs.forEach((c, i) => c.classList.toggle('pick', 15 - i === b)); a.chip(20, 34, `บิต ${b} ${STATUS_BITS[b]}`, 'bad'); await a.sleep(1300); } a.qa('.x311-bc').forEach(c => c.classList.remove('pick')); })()); },
   a => { on(a, ['CORD']); fire(term(a, [cmd('sudo i2cget -y 10 0x58 0x88 w'), ['0x0000', 'bad'], ['# READ_VIN = 0 V', 'may']])); a.log(['PSU2 0x88', '0x0000', '0 V ไม่มีไฟเข้า']); chipP(a, SPOT.CORD, -60, -40, 'VIN 0 V: เช็กสายไฟและ PDU ก่อน', 'bad'); },
   a => { fire((async () => { await a.sleep(1500); setCord(a, true); amber2 = false; FLOWS = [['q2', 3, 1.2], ['r2', 3, 1.2]]; fire(term(a, [cmd('sudo i2cget -y 10 0x58 0x88 w'), ['0xf398', 'ok'], ['# READ_VIN = 230.0 V', 'ok']])); chipP(a, SPOT.CORD, -60, -40, 'เสียบสาย C13 กลับ: VIN กลับมา 230 V'); })()); chipP(a, SPOT.CORD, -60, -40, 'สาย C13 ของ PSU2 หลุด'); },
   a => { vinZero = false; sw = 0x0800; cardStatus(a); panel(a, {kind: 'status', w: 0x0800, note: 'VIN ปกติ + POWER_GOOD#: สงสัย PSU'}); a.chip(20, 34, 'VIN ปกติแต่ POWER_GOOD# ตั้ง: สงสัย PSU สลับช่องยืนยัน  CML: ดูบัส', 'may'); },
   a => { a.chip(20, 34, 'จด STATUS_WORD ลง log ก่อนเสมอ ห้าม CLEAR_FAULTS เพื่อให้ผ่าน', 'bad'); }],
  [a => { word = 0xF398; forget = false; mode16 = false; cardL11(a); syncL11(a); a.chip(20, 34, 'LINEAR11: ตัวคูณ × 2 ยกกำลัง N'); },
   a => { a.pan(860); fire((async () => { const cs = a.qa('.x311-bc'); for (let r = 0; r < 2; r++) { cs.forEach((c, i) => c.classList.toggle('pick', i < 5)); await a.sleep(900); cs.forEach((c, i) => c.classList.toggle('pick', i >= 5)); await a.sleep(900); } cs.forEach(c => c.classList.remove('pick')); })()); a.chip(20, 34, '5 บิตบน = N (ส้ม)  11 บิตล่าง = Y (น้ำเงิน)'); },
   a => { a.qa('.x311-bc').forEach((c, i) => c.classList.toggle('pick', i < 5)); a.chip(20, 34, 'N = 11110 = 30 − 32 = −2'); },
   a => { a.qa('.x311-bc').forEach((c, i) => c.classList.toggle('pick', i >= 5)); a.log(['READ_VIN', '0xf398', '920 × 2^−2 = 230 V']); a.chip(20, 34, 'Y = 0x398 = 920   920 ÷ 4 = 230 V'); },
   a => { a.qa('.x311-bc').forEach(c => c.classList.remove('pick')); fire((async () => { forget = true; cardL11(a); syncL11(a); a.chip(20, 34, 'ลืมเครื่องหมายของ N: ค่าใหญ่ผิดปกติจนเห็นได้ทันที', 'bad'); await a.sleep(2600); forget = false; cardL11(a); syncL11(a); })()); },
   a => { mode16 = true; vmode = 0x17; vword = 0x181A; cardL11(a); syncL11(a); FLOWS = [['q1', 3, 1.2], ['r1', 3, 1.2]]; fire(term(a, [cmd('sudo i2cget -y 9 0x58 0x20'), ['0x17'], cmd('sudo i2cget -y 9 0x58 0x8b w'), ['0x181a']])); a.chip(20, 34, 'VOUT ใช้ LINEAR16: N จาก VOUT_MODE 0x20'); },
   a => { a.log(['READ_VOUT', '0x181a', '6170 ÷ 512 = 12.05 V']); a.chip(20, 34, '0x17 → N = 23 − 32 = −9   6170 ÷ 512 = 12.05 V'); },
   a => { a.log(['VOUT × IOUT', '12.05 × 45.5', '≈ 548 W ใกล้ POUT 546 W']); a.chip(20, 34, '12.05 V × 45.5 A ≈ 548 W ใกล้ POUT 546 W สมเหตุสมผล'); }],
  [a => { on(a, ['FAN']); panel(a, {kind: 'fan', pwm}); a.chip(20, 34, 'PWM = แรงที่สั่ง   RPM = รอบที่หมุนจริง'); },
   a => { fire((async () => { for (const v of [0, 64, 128, 255, 153]) { pwm = v; cardFan(a); panel(a, {kind: 'fan', pwm}); await a.sleep(700); } })()); fire(term(a, [cmd('grep . fan*_input pwm1'), ['fan1_input:9600'], ['fan2_input:9550'], ['fan3_input:0', 'bad'], ['fan4_input:9620'], ['pwm1:153']])); a.pan(860); a.log(['pwm1', '153', '153 ÷ 255 = 60 %']); a.chip(20, 34, 'pwm1 = 153 → 60 %'); },
   a => { on(a, ['FAN3']); a.log(['fan3_input', '0', 'สั่งแล้วไม่หมุน']); chipP(a, SPOT.FAN3, -30, -70, 'ถาด 3 หยุดนิ่ง fan3_input = 0', 'bad'); },
   a => { chipP(a, SPOT.FAN3, -30, -70, 'PWM สูงแต่ RPM 0: เสียหรือเสียบไม่สุด', 'bad'); },
   a => { fire((async () => { const g = a.q('#fan2g'); for (let k = 0; k <= 10; k++) { g.setAttribute('transform', `translate(${(k <= 5 ? k : 10 - k) * 3},${(k <= 5 ? k : 10 - k) * 2.2})`); await a.sleep(90); } g.removeAttribute('transform'); await a.sleep(400); swapped = true; cardFan(a); panel(a, {kind: 'fan', pwm, note: 'ศูนย์ย้ายตามถาด = เสียที่ถาด'}); })()); chipP(a, SPOT.FAN3, -30, -70, 'ถอดเสียบใหม่ แล้วสลับกับช่องข้าง ๆ'); },
   a => { on(a, ['FAN4']); a.log(['หลังสลับ fan4_input', '0', 'ศูนย์ตามถาดไป = เสียที่ถาด']); chipP(a, SPOT.FAN3, 0, -70, 'ศูนย์ย้ายไปช่อง 4 ตามตัวถาด: เสียที่ถาด', 'bad'); },
   a => { on(a, ['FAN']); fire((async () => { pwm = 255; cardFan(a); panel(a, {kind: 'fan', pwm, note: 'PWM 100 % ตลอด: ดูอุณหภูมิ'}); })()); a.chip(20, 34, 'PWM 100 % ตลอด = ระบบกำลังระบายความร้อน ดูอุณหภูมิ', 'may'); },
   a => { a.chip(20, 34, 'ห้าม echo 0 > pwm1 ระหว่างโหลดหรือ burn-in', 'bad'); }]
];

/* ---------- lab ---------- */
const LSC = {ok: 'ปกติ', noin: 'ไม่มีไฟเข้า', lowv: 'VOUT ต่ำ'};
function labCard(api) {
  api.cardA('อ่าน PSU ทีละ register', 'เลือก PSU และสิ่งที่เกิดกับมัน', `<div class="defs">${[1, 2].map(p => `<button data-p="${p}" aria-pressed="${p === labPsu}">PSU${p} (บัส ${8 + p})</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${Object.entries(LSC).map(([k, t]) => `<button data-s="${k}" aria-pressed="${k === labScen}">${t}</button>`).join('')}</div>
   <p class="defnote">สคริปต์อ่าน 0x88, 0x20, 0x8B, 0x8C, 0x96 แล้ว 0x79 ถอดแต่ละค่า เทียบ VOUT กับเกณฑ์ตัวอย่าง 12 V ±5 % คูณ VOUT × IOUT เทียบ POUT แล้วอ่าน STATUS_WORD ทุกขั้นอ่านอย่างเดียว</p>`);
  api.A.onclick = e => { const p = e.target.closest('[data-p]'), s = e.target.closest('[data-s]'); if (p) labPsu = +p.dataset.p; else if (s) labScen = s.dataset.s; else return; labScene(api); labCard(api); };
  api.A.oninput = null;
}
function labScene(api) { const bad = labScen === 'noin'; setCord(api, !(bad && labPsu === 2)); amber2 = labPsu === 2 && labScen !== 'ok'; if (labPsu === 1 && bad) { /* PSU1 cord shown loose too */ } api.q('#cord1on').style.display = labPsu === 1 && bad ? 'none' : ''; api.q('#cord1off').style.display = labPsu === 1 && bad ? '' : 'none'; }
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>1</i>อ่านแล้วตัดสินว่าเสียที่ไหน</h3><p>เลือก PSU และสถานการณ์ แล้วกด <b>อ่านและถอดรหัส</b> ดูว่าควรสงสัย <b>ไฟเข้า</b> หรือ <b>ตัว PSU</b></p></div>`;
  return `<div class="blk stepc"><h3><i>${r.ok ? '✓' : '!'}</i>${E(r.t)}</h3><p>${r.p}</p></div>
   <div class="blk"><div class="kv">${r.rows.map(([a, b]) => `<div>${E(a)}</div><div>${b}</div>`).join('')}</div></div>
   ${r.next ? `<div class="blk miss"><h4>ทำต่ออย่างไร</h4><ul>${r.next.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-11',
  title: 'PSU กับ PMBus, LINEAR11 และพัดลม',
  sub: 'PSU และพัดลมรายงานค่าเป็นเลขฐานสิบหก บทนี้สอนวิธีอ่าน ถอดรหัส และตัดสินว่าเสียที่ **ไฟเข้า** หรือที่ **ตัว PSU** โดยไม่เขียนอะไรลงไปเอง',
  cap: 'ด้านหลังสวิตช์ SW-800 เปิดฝาให้เห็นบอร์ด PSU สองตัวต่อสายไฟเข้า PDU และถาดพัดลมสี่ถาด ค่าทุกตัวเป็นตัวอย่าง',
  alt: 'ด้านหลังสวิตช์ที่มี PSU สองตัวพร้อมสายไฟ ถาดพัดลมสี่ถาดที่หมุนอยู่ และจอ terminal กับแผงถอดรหัสบิต',
  view: [1040, 600],
  css: `
#scene .x311-tw{fill:#20262b;stroke:#3a4249;stroke-width:1}
#scene .x311-tb{fill:#2c343a}
#scene .x311-tt{font:600 12px var(--mono);fill:#aab4bc}
#scene .x311-tl{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}
#scene .x311-tl.cmd{fill:#f4c64e}#scene .x311-tl.bad{fill:#ff8f85}#scene .x311-tl.may{fill:#ffd166}#scene .x311-tl.ok{fill:#9fe3b5}
#scene .x311-tl.em{text-decoration:underline;font-weight:700;fill:#fff3b0}
#scene #tcur{fill:#e8ecef}
#scene .silk{font:600 11.5px var(--mono);fill:#f2f2f2}
#scene .x311-lb{font:700 13px var(--mono);fill:#2a2d31}
#scene .x311-lw{font:700 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x311-h{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x311-h.on{opacity:1}
#scene .x311-tr{fill:none;stroke-width:1.6;opacity:.8}
#scene .x311-tr.s{stroke:#5aa7ff}#scene .x311-tr.c{stroke:#f0a43a}
#scene .x311-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x311-dot.bad{fill:var(--r);stroke:#7a1d1d}
#scene .x311-dot.off{opacity:0}
#scene .x311-led{fill:#38d16a}#scene .x311-led.amb{fill:#ff9f1c}#scene .x311-led.off{fill:#555}
#scene .x311-blade{fill:#8b9198;stroke:#3d4248;stroke-width:.6}
#scene .x311-ring{fill:#15171a;stroke:#4a5057;stroke-width:1.2}
#scene .x311-cord{fill:none;stroke:#1a1a1a;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
#scene .x311-pp{fill:#20262b;stroke:#3a4249}
#scene .x311-bc rect{fill:#2c343a;stroke:#4a5057;stroke-width:1}
#scene .x311-bc text{font:700 13px var(--mono);fill:#e8ecef}
#scene .x311-bc.n rect{fill:#5a4313;stroke:#f0a43a}#scene .x311-bc.n text{fill:#ffd58a}
#scene .x311-bc.y rect{fill:#173a63;stroke:#5aa7ff}#scene .x311-bc.y text{fill:#bcdcff}
#scene .x311-bc.f rect{fill:#5e1f1b;stroke:#ff8f85}#scene .x311-bc.f text{fill:#ffd0cc}
#scene .x311-bc.pick rect{stroke:#fff3b0;stroke-width:3}
#scene .x311-bn{font:500 9.5px var(--mono);fill:#8a949c}
#scene .x311-pv{font:600 12.5px var(--mono);fill:#e8ecef}
#scene .x311-pv.ok{fill:#9fe3b5}#scene .x311-pv.bad{fill:#ff8f85}
#scene .x311-pt{font:600 12.5px var(--mono);fill:#f4c64e}
#scene .x311-bar rect.bg{fill:#2c343a}#scene .x311-bar rect.v{fill:#38d16a}#scene .x311-bar rect.v.bad{fill:#ff8f85}
#scene .x311-bar text{font:600 12px var(--mono);fill:#e8ecef}
.x311-pre{margin:8px 16px;padding:8px 10px;background:#20262b;color:#e8ecef;font:500 12.5px/1.45 var(--mono);white-space:pre-wrap}
.defs button.x311-no{border-color:var(--r);color:var(--r)}
.x311-bits{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:2px;padding:8px 16px}
.x311-bits span{border:1.5px solid var(--line);display:flex;flex-direction:column;align-items:center;padding:3px 0;cursor:pointer}
.x311-bits span.nm{border-style:dashed;border-color:var(--ink2)}
.x311-bits span.on{border-color:var(--r);background:var(--rsoft);border-style:solid}
.x311-bits b{font:700 14px var(--mono)}.x311-bits span.on b{color:var(--r)}.x311-bits small{font:500 10px var(--mono);color:var(--ink2)}
.x311-bits.l span{cursor:default}.x311-bits.l span.n{border-color:#c27a00;background:var(--ysoft)}.x311-bits.l span.y{border-color:var(--blue);background:var(--bsoft)}
.x311-in{display:flex;flex-direction:column;gap:4px;padding:6px 16px;font-size:13px;color:var(--ink2)}
.x311-in input,.x311-in2 input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x311-in2{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 16px}.x311-in2 label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x311-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.x311-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'PSU คุยภาษา PMBus บน I2C',
      p: 'PSU รายงานค่าของตัวเองผ่าน **PMBus** บนบัส I2C ทุกค่ามีเลข register ประจำตัวเรียกว่า **command code** อ่านด้วย `i2cget ... w` แล้วถอดรหัสเอง หรือให้ driver ถอดให้ผ่าน hwmon register บางตัว **ห้ามเขียนเด็ดขาด** เช่น `0x01` OPERATION และ `0x03` CLEAR_FAULTS',
      say: ['PSU ในสวิตช์ไม่ได้มีหน้าที่แค่จ่ายไฟ มันรายงานค่าของตัวเองได้ด้วย เช่นแรงดันไฟเข้า แรงดันไฟออก กระแส และอุณหภูมิ โดยคุยกับ CPU ผ่านบัส I2C ด้วยภาษาที่เรียกว่า PMBus',
        'ทุกค่ามีเลข register ประจำตัวที่เรียกว่า command code เช่น 0x88 คือ READ_VIN แรงดันไฟเข้า และ 0x8B คือ READ_VOUT แรงดันไฟออก',
        'ดูจุดที่วิ่งจาก CPU ไปที่ PSU1 แล้ววิ่งกลับ นี่คือคำสั่ง `i2cget` แบบ word ที่อ่านทีละ register และค่าที่ได้กลับมาเป็นเลขฐานสิบหก เช่น 0xf398',
        'เลขดิบนี้ยังอ่านเป็นโวลต์ตรง ๆ ไม่ได้ ต้องถอดรหัสก่อน หรือให้ driver ถอดให้แล้วอ่านจากไฟล์ใน hwmon',
        'เมื่อถอดแล้ว PSU1 ในตัวอย่างนี้ได้ไฟเข้า 230 โวลต์ ไฟออก 12.05 โวลต์ กระแส 45.5 แอมป์ และกำลังไฟออก 546 วัตต์',
        'register บางตัวห้ามเขียนเด็ดขาด เช่น 0x01 OPERATION ซึ่งเปิดปิดไฟออกของ PSU และ 0x03 CLEAR_FAULTS ซึ่งห้ามสั่งเอง',
        'address ของ PSU การใช้ register PAGE และการที่ PSU ต่อกับ CPU หรือกับ BMC ขึ้นกับรุ่น จึงต้องถามพี่ก่อนเขียนสคริปต์'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'ป้ายบน PSU จริงบอกว่าจ่ายไฟออก 12V ได้ 45.8A และกำลังรวม 550W ค่าที่อ่านผ่าน PMBus ต้องอยู่ในกรอบของป้าย'}, {f: 'switch_rear_psu.jpg', t: 'ด้านหลังสวิตช์จริง ช่องทางขวาคือ PSU ที่มีช่องเสียบสายไฟ สวิตช์ และพัดลมของตัวเอง ส่วนแผ่นปิดทางซ้ายคือช่องของ PSU ตัวที่สอง'}],
      kv: [['0x88 READ_VIN', 'แรงดันไฟเข้า'], ['0x8B READ_VOUT', 'แรงดันไฟออก'], ['0x8C / 0x96', 'READ_IOUT กระแสออก และ READ_POUT กำลังไฟออก'], ['0x79 STATUS_WORD', 'บิตบอก fault']],
      mis: ['สั่ง **CLEAR_FAULTS** เพื่อให้ผ่าน หรือเขียน **OPERATION 0x01** ซึ่งทำให้ไฟออกของ PSU ดับได้ ต้องจด STATUS_WORD ลง log ก่อนเสมอ', 'อ่านด้วย mode `b` แทน `w` จึงได้แค่ไบต์ล่าง'],
      q: {q: 'register ไหนห้ามเขียนเอง เพราะเปิดปิดไฟออกของ PSU', o: ['0x88 READ_VIN', '0x01 OPERATION', '0x79 STATUS_WORD'], a: 1, w: 'OPERATION คือ register ที่เปิดปิดไฟออก เขียนผิดเมื่อไรไฟออกของ PSU ดับได้ทันที'}},
    {t: 'STATUS_WORD บอกว่าเสียตรงไหน',
      p: 'STATUS_WORD (`0x79`) มี 16 บิต แต่ละบิตคือ fault หนึ่งชนิด **0x0000 คือไม่มี fault** ถ้า VIN ราว 0 V และบิต INPUT หรือ VIN_UV ตั้ง ให้เช็ก **สายไฟและ PDU** ก่อน ถ้า VIN ปกติแต่ VOUT ต่ำหรือ POWER_GOOD# ตั้ง ให้สงสัย PSU แล้ว **สลับช่อง** ยืนยัน',
      say: ['เมื่อ PSU มีปัญหา สิ่งแรกที่ต้องอ่านคือ STATUS_WORD ที่ register 0x79 ซึ่งมี 16 บิต และแต่ละบิตคือ fault หนึ่งชนิด',
        'ถ้าอ่านได้ 0x0000 แปลว่าไม่มี fault เลย อย่างที่ PSU1 อ่านได้ตอนนี้',
        'ดูที่ PSU2 ไฟสถานะกะพริบเป็นสีส้ม และอ่าน STATUS_WORD ได้ 0x2848 ตัวเลขนี้เป็นตัวอย่าง',
        'เมื่อแยกเป็นบิต จะเห็นบิต 13 คือ INPUT มีปัญหาที่ไฟเข้า บิต 11 คือ POWER_GOOD ไฟออกไม่ดี บิต 6 คือ OFF ไม่จ่ายไฟออก และบิต 3 คือ VIN_UV ไฟเข้าต่ำ',
        'พออ่าน READ_VIN ของ PSU2 ได้ราวศูนย์โวลต์ ก็แปลว่าไม่มีไฟบ้านเข้า PSU2 เราจึงต้องเช็กสายไฟและ PDU ก่อน และยังไม่ต้องสงสัยตัว PSU',
        'ในภาพ สายไฟหัว C13 ของ PSU2 หลุดจากช่อง พอเสียบกลับ READ_VIN ก็กลับมาเป็น 230 โวลต์',
        'แต่ถ้าไฟเข้าปกติ และไฟออกต่ำหรือบิต POWER_GOOD ตั้ง ให้สงสัยตัว PSU แล้วสลับช่องเพื่อยืนยัน ส่วนถ้าบิต CML ตั้ง แปลว่าการคุยบน I2C มีปัญหา ให้กลับไปดูบัส',
        'จำไว้ว่าต้องจด STATUS_WORD ลง log ก่อนเสมอ และห้ามสั่ง CLEAR_FAULTS เพื่อให้ผ่าน'],
      photos: [{f: 'power_cord_c13.jpg', t: 'สายไฟหัว C13 แบบนี้เสียบเข้า PSU ถ้า READ_VIN ราว 0 V ให้เช็กว่าสายนี้เสียบแน่นทั้งฝั่ง PSU และฝั่ง PDU'}, {f: 'psu_module_pulled.jpg', t: 'ตาราง LED STATES บนป้ายบอกว่าไฟเขียวค้างคือปกติ และไฟส้มกะพริบคือ fault'}],
      kv: [['0x0000', 'ไม่มี fault'], ['บิต 13 INPUT, บิต 3 VIN_UV', 'ปัญหาที่ไฟเข้า'], ['บิต 11 POWER_GOOD#', 'ไฟออกไม่ดี'], ['บิต 6 OFF', 'ไม่จ่ายไฟออก']],
      mis: ['เห็น fault แล้วสงสัยตัว PSU ทันที ทั้งที่ VIN ราว 0 V แปลว่าต้องเช็ก **สายไฟและ PDU** ก่อน', 'สั่ง CLEAR_FAULTS ก่อนจด STATUS_WORD ลง log ทำให้หลักฐานหายไป'],
      q: {q: 'STATUS_WORD ของ PSU2 มีบิต INPUT และ VIN_UV และ READ_VIN ราว 0 V ควรทำอะไรก่อน', o: ['เปลี่ยน PSU2 ทันที', 'เช็กสายไฟและ PDU ของ PSU2', 'สั่ง CLEAR_FAULTS แล้วอ่านใหม่'], a: 1, w: 'ไฟเข้าเป็นศูนย์แปลว่าไม่มีไฟบ้านเข้า PSU ต้นเหตุจึงมักอยู่ที่สายไฟหรือ PDU ก่อนจะถึงตัว PSU'}},
    {t: 'ถอดรหัส LINEAR11 และ VOUT',
      p: 'ค่า READ_ เกือบทุกตัว **ยกเว้น VOUT** ใช้ **LINEAR11** คือ 5 บิตบนเป็น N (มีเครื่องหมาย เกิน 15 ให้ลบ 32) และ 11 บิตล่างเป็น Y (เกิน 1023 ให้ลบ 2048) ค่า = Y × 2^N ส่วน VOUT ใช้ **LINEAR16** ทั้ง word เป็น Y และ N มาจาก 5 บิตล่างของ VOUT_MODE (`0x20`) ถอดเสร็จแล้วให้ **คูณกลับเช็ก** VOUT × IOUT กับ POUT',
      say: ['ค่า READ_ แทบทุกตัว ยกเว้น VOUT เก็บในรูปแบบที่เรียกว่า LINEAR11 คือเก็บเลขสองตัว ตัวหนึ่งเป็นตัวคูณ อีกตัวเป็นเลขยกกำลังของสอง',
        'ดูช่องสิบหกบิตทางขวาล่าง ห้าบิตบนสีส้มคือ N ซึ่งเป็นเลขยกกำลัง และสิบเอ็ดบิตล่างสีน้ำเงินคือ Y ซึ่งเป็นตัวคูณ',
        'ตัวอย่างคือ READ_VIN อ่านได้ 0xF398 ห้าบิตบนคือ 11110 ซึ่งเท่ากับ 30 แต่เพราะเกิน 15 จึงต้องลบ 32 ได้ N เท่ากับลบ 2',
        'สิบเอ็ดบิตล่างคือ 0x398 เท่ากับ 920 ค่าจริงจึงเท่ากับ 920 คูณ 2 ยกกำลังลบ 2 หรือ 920 หาร 4 ได้ 230 โวลต์',
        'ถ้าลืมเรื่องเครื่องหมายของ N ค่าจะออกมาใหญ่ผิดปกติจนเห็นได้ทันที',
        'ส่วน VOUT ใช้อีกแบบชื่อ LINEAR16 คือทั้งสิบหกบิตเป็น Y และ N มาจากห้าบิตล่างของ VOUT_MODE ที่ register 0x20',
        'VOUT_MODE อ่านได้ 0x17 ห้าบิตล่างคือ 23 ลบ 32 ได้ลบ 9 และ READ_VOUT 0x181A คือ 6170 ค่าจริงจึงเท่ากับ 6170 หาร 512 ได้ 12.05 โวลต์',
        'ถอดเสร็จแล้วให้คูณกลับเพื่อเช็ก 12.05 โวลต์คูณ 45.5 แอมป์ได้ราว 548 วัตต์ ซึ่งใกล้กับ POUT 546 วัตต์ ตัวเลขจึงสมเหตุสมผล'],
      kv: [['N', '5 บิตบน ถ้าเกิน 15 ให้ลบ 32'], ['Y', '11 บิตล่าง ถ้าเกิน 1023 ให้ลบ 2048'], ['ค่า', 'Y × 2^N'], ['VOUT', 'LINEAR16 ใช้ N จาก 5 บิตล่างของ VOUT_MODE']],
      mis: ['ลืมเครื่องหมายของ N ได้ค่าใหญ่เกินจริงมาก ถ้าค่าแปลกผิดปกติ ให้เช็ก **เครื่องหมายของ N** ก่อน', 'ใช้ LINEAR11 กับ VOUT', 'สลับไบต์เอง ทั้งที่ i2cget mode `w` ประกอบ word ให้แล้ว'],
      q: {q: 'READ_IOUT อ่านได้ 0xF0B6 ค่าจริงคือเท่าไร', o: ['45.5 A', '182 A', '11.4 A'], a: 0, w: 'N คือ 11110 เท่ากับลบ 2 และ Y คือ 0x0B6 เท่ากับ 182 ค่าจริงจึงเป็น 182 ÷ 4 = 45.5 A'}},
    {t: 'พัดลม: PWM ที่สั่ง กับ RPM ที่หมุนจริง',
      p: '`fanN_input` คือ **RPM** ที่หมุนจริง อ่านได้เลย ส่วน `pwmN` คือแรงที่สั่ง มีค่า 0 ถึง 255 (255 = 100 %) ถ้า PWM สูงแต่ RPM เป็น 0 หรือต่ำกว่าตัวอื่นมาก แปลว่าพัดลมตัวนั้นเสียหรือเสียบไม่สุด ให้ถอดเสียบใหม่ แล้ว **สลับกับช่องข้าง ๆ** เพื่อแยกว่าเสียที่ถาดหรือที่ช่อง',
      say: ['พัดลมมีตัวเลขสองตัวที่ต้องดูคู่กัน PWM คือแรงที่ระบบสั่งให้หมุน และ RPM คือจำนวนรอบที่หมุนได้จริง',
        'ไฟล์ pwm มีค่าตั้งแต่ศูนย์ถึง 255 โดย 255 คือร้อยเปอร์เซ็นต์ ตอนนี้ pwm1 เป็น 153 ซึ่งเท่ากับ 153 หาร 255 ได้ 60 เปอร์เซ็นต์',
        'ดูถาดพัดลมทั้งสี่ถาด สามถาดหมุนราว 9600 รอบต่อนาที แต่ถาดที่สามหยุดนิ่งและอ่านได้ศูนย์',
        'เมื่อ PWM สั่งให้หมุนแต่ RPM เป็นศูนย์ หรือต่ำกว่าตัวอื่นมาก แปลว่าพัดลมตัวนั้นเสียหรือเสียบไม่สุด',
        'ให้ถอดถาดแล้วเสียบใหม่ และเช็กทิศลมบนป้ายให้ตรงกับถาดอื่น ถ้ายังเป็นศูนย์ให้สลับกับช่องข้าง ๆ เพื่อแยกว่าเสียที่ถาดหรือที่ช่อง',
        'ในตัวอย่างนี้ พอสลับแล้วเลขศูนย์ย้ายไปอยู่ช่องที่สี่ตามตัวถาด เราจึงสรุปได้ว่าเสียที่ถาด',
        'ถ้า PWM เป็นร้อยเปอร์เซ็นต์ตลอด แปลว่าระบบกำลังระบายความร้อน ให้ไปดูอุณหภูมิ',
        'และห้ามเขียนค่าต่ำลงไฟล์ pwm เอง ระหว่างโหลดหรือ burn-in เพราะ ASIC และโมดูลแสงจะร้อนเกิน และโปรแกรมคุมพัดลมอาจเขียนทับหรือสู้กันไปมา'],
      photos: [{f: 'fan_module.jpg', t: 'ถาดพัดลมที่ถอดเปลี่ยนได้ มีเลขช่องพิมพ์บนโครง เลขช่องต้องจับคู่กับ fanN ในซอฟต์แวร์ ซึ่งดูได้จากสเปกของรุ่น'}],
      kv: [['fanN_input', 'RPM อ่านได้เลย ไม่ต้องแปลง'], ['pwmN', '0 ถึง 255 โดย 255 = 100 %'], ['PWM สูงแต่ RPM 0', 'พัดลมเสียหรือเสียบไม่สุด'], ['พัดลมใน PSU', '`i2cget ... 0x90 w` ได้ 0x1384 = 900 × 4 = 3600 RPM']],
      mis: ['`echo 0 > pwm1` หรือตั้ง PWM ต่ำระหว่างโหลดหรือ burn-in ทำให้ **ASIC และโมดูลแสงร้อนเกิน**'],
      q: {q: 'pwm1 = 255 แต่ fan2_input = 0 หมายความว่าอะไร', o: ['ระบบสั่งให้พัดลมหยุด', 'ระบบสั่งเต็มแรงแต่พัดลมตัวนั้นไม่หมุน', 'ปกติดี'], a: 1, w: 'PWM 255 คือสั่งเต็มแรง ถ้า RPM เป็นศูนย์ แปลว่าพัดลมตัวนั้นเสียหรือเสียบไม่สุด'}}
  ],
  draw(api) {
    I = api.iso(K, 322, 96);
    const {text, P, pts, cbox, fy} = I;
    const f = v => v.toFixed(1);
    let s = I.grid(-2, 16, -2, 11);
    // PDU on the floor behind the switch
    s += cbox(-1, 9.5, 0, 8.5, .7, .45, '#2a2d31');
    for (const x of [.4, 1.9, 3.4, 4.9, 6.2]) s += cbox(x, 9.6, .45, .6, .5, .02, '#111');
    s += text(3.2, 10.4, 0, 'PDU', 'x311-lw', 16);
    // chassis
    s += cbox(0, 0, 0, 15, 7, Z, '#3a3f45');
    s += cbox(.3, .3, Z, 14.4, 4.4, .04, '#1f6b3a');
    // traces CPU -> PSU connectors
    const tr = (id, a) => [0, .14].map((o, k) => `<polyline class="x311-tr ${k ? 'c' : 's'}" points="${pts(a.map(([x, y]) => [x + o, y + o, Z + .06]))}"/>`).join('');
    s += tr('q1', ROUTE.q1) + tr('q2', ROUTE.q2);
    s += I.ic(1.0, 1.0, 2.2, 2.2, '', {z: Z + .04, quad: true, pins: 7, H: .3}) + cbox(1.3, 1.3, Z + .34, 1.6, 1.6, .08, '#b8bec5') + text(2.1, 2.1, Z + .42, 'CPU', 'x311-lb', 5);
    s += cbox(6, .8, Z + .04, 3.4, 3.4, .25, '#202124');
    for (let k = 0; k < 9; k++) s += cbox(6.15 + k * .36, .95, Z + .29, .14, 3.1, .55, '#a9afb5');
    s += text(7.7, 2.5, Z + .9, 'ASIC', 'x311-lw', 4);
    for (const [x, n] of [[1.9, 1], [4.9, 2]]) s += cbox(x - .5, 4.75, Z + .04, 1.0, .3, .25, '#d9dadc');
    s += I.smdR(3.4, 3.6, Z + .04, '472', {along: 'x', L: .8, W: .4, H: .15, fs: 6}) + I.mlcc(10.2, 1.2, Z + .04, {L: .5, W: .3, H: .2}) + I.mlcc(10.2, 1.8, Z + .04, {L: .5, W: .3, H: .2});
    // PSUs protruding from the rear face (y = 7)
    for (const [i, x] of [[1, .6], [2, 3.6]]) {
      let g = cbox(x, 7, .15, 2.6, .6, 1.3, '#c3c8ce');
      for (let k = 0; k < 6; k++) g += `<polyline points="${pts([[x + .25 + k * .17, 7.6, .35], [x + .25 + k * .17, 7.6, 1.25]])}" style="stroke:#5f656c;stroke-width:2"/>`;
      g += `<polygon points="${pts([[x + 1.55, 7.6, .45], [x + 2.35, 7.6, .45], [x + 2.35, 7.6, 1.05], [x + 1.55, 7.6, 1.05]])}" style="fill:#151515"/>`;
      for (const dx of [.25, .45, .6]) g += `<polygon points="${pts([[x + 1.55 + dx, 7.6, .62], [x + 1.62 + dx, 7.6, .62], [x + 1.62 + dx, 7.6, .85], [x + 1.55 + dx, 7.6, .85]])}" style="fill:#555"/>`;
      g += `<polyline points="${pts([[x + 1.35, 7.6, .25], [x + 1.35, 8.1, .25], [x + 1.35, 8.1, 1.25], [x + 1.35, 7.6, 1.25]])}" style="fill:none;stroke:#8f959c;stroke-width:3;stroke-linejoin:round"/>`;
      { const [lx, ly] = P(x + .2, 7.6, 1.3); g += `<circle class="x311-led" id="pled${i}" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`; }
      g += text(x + 1.3, 7.6, 1.45, `PSU${i}`, 'x311-lw', -6);
      s += g;
      // cords: plugged and unplugged versions
      const ix = x + 1.95;
      s += `<g id="cord${i}on"><polyline class="x311-cord" points="${pts([[ix, 7.6, .75], [ix, 8.4, .75], [ix, 9.1, .35], [ix - .3, 9.85, .5]])}"/>${cbox(ix - .35, 7.6, .5, .7, .35, .5, '#1d1d1d')}</g>`;
      s += `<g id="cord${i}off" style="display:none"><polyline class="x311-cord" points="${pts([[ix - .3, 9.85, .5], [ix + .1, 9.2, .1], [ix + .4, 8.5, .05]])}"/>${cbox(ix + .2, 8.1, 0, .7, .4, .45, '#1d1d1d')}</g>`;
    }
    // fan trays
    for (let i = 0; i < 4; i++) {
      const x = 7.2 + i * 1.95, cx = x + .875;
      FANC[i] = [cx, 7.4, .8];
      let g = cbox(x, 7, .1, 1.75, .4, 1.4, '#2a2d31');
      const ring = Array.from({length: 24}, (_, k) => [cx + .6 * Math.cos(k / 24 * 6.283), 7.4, .8 + .6 * Math.sin(k / 24 * 6.283)]);
      g += `<polygon class="x311-ring" points="${pts(ring)}"/>`;
      for (let k = 0; k < 3; k++) g += `<polygon class="x311-blade" id="fb${i}${k}"/>`;
      g += `<polygon points="${pts(Array.from({length: 12}, (_, k) => [cx + .13 * Math.cos(k / 12 * 6.283), 7.4, .8 + .13 * Math.sin(k / 12 * 6.283)]))}" style="fill:#3d4248"/>`;
      { const [lx, ly] = P(x + .2, 7.4, 1.35); g += `<circle class="x311-led" id="fled${i}" cx="${f(lx)}" cy="${f(ly)}" r="3.5"/>`; }
      g += text(cx, 7.4, 1.5, `fan${i + 1}`, 'x311-lw', -6);
      s += `<g id="fan${i}g">${g}</g>`;
    }
    const hlF = (id, x0, x1, z0, z1, y) => `<polygon class="x311-h" id="h${id}" points="${pts([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]])}"/>`;
    s += hlF('PSU1', .5, 3.3, .05, 1.55, 7.6) + hlF('PSU2', 3.5, 6.3, .05, 1.55, 7.6) + hlF('FAN', 7.1, 15, 0, 1.6, 7.4) + hlF('FAN3', 11.0, 12.85, 0, 1.6, 7.4) + hlF('FAN4', 12.95, 14.8, 0, 1.6, 7.4);
    s += `<polygon class="x311-h" id="hCPU" points="${pts([[.8, .8, Z], [3.4, .8, Z], [3.4, 3.4, Z], [.8, 3.4, Z]])}"/><polygon class="x311-h" id="hCORD" points="${pts([[4.6, 7.6, 0], [6.6, 7.6, 0], [6.6, 10.2, 0], [4.6, 10.2, 0]])}"/>`;
    // terminal
    s += `<g><rect class="x311-tw" x="${TX}" y="${TY}" width="${TW}" height="${T0 + NL * LH - 6 - TY}" rx="8"/><rect class="x311-tb" x="${TX + 1}" y="${TY + 1}" width="${TW - 2}" height="24" rx="7"/>
      <circle cx="${TX + 16}" cy="${TY + 13}" r="4.5" fill="#ff6159"/><circle cx="${TX + 30}" cy="${TY + 13}" r="4.5" fill="#ffbd2e"/><circle cx="${TX + 44}" cy="${TY + 13}" r="4.5" fill="#28c941"/>
      <text class="x311-tt" x="${TX + 60}" y="${TY + 17}">admin@sw800-diag: ~ (ตัวอย่าง)</text>`;
    for (let i = 0; i < NL; i++) s += `<text class="x311-tl" id="tl${i}" x="${TX + 12}" y="${T0 + i * LH}"></text>`;
    s += `<rect id="tcur" width="7" height="13" x="${TX + 12}" y="${T0 - 11}"/></g>`;
    // decode panel
    s += `<g><rect class="x311-pp" x="${PX}" y="${PY}" width="${TW}" height="200" rx="8"/><text class="x311-pt" id="pt0" x="${PX + 12}" y="${PY + 22}"></text>`;
    for (let i = 0; i < 16; i++) s += `<g class="x311-bc"><rect x="${PX + 12 + i * CW}" y="${PY + 34}" width="${CW - 2}" height="26" rx="3"/><text x="${PX + 12 + i * CW + (CW - 2) / 2}" y="${PY + 52}" text-anchor="middle">0</text></g>`;
    s += `<g id="bitn">${Array.from({length: 16}, (_, i) => `<text class="x311-bn" x="${PX + 12 + i * CW + (CW - 2) / 2}" y="${PY + 72}" text-anchor="middle">${15 - i}</text>`).join('')}</g>`;
    for (let i = 0; i < 4; i++) s += `<g class="x311-bar" id="bar${i}" style="display:none"><text x="${PX + 12}" y="${PY + 58 + i * 26}">fan${i + 1}</text><rect class="bg" x="${PX + 56}" y="${PY + 46 + i * 26}" width="160" height="14"/><rect class="v" x="${PX + 56}" y="${PY + 46 + i * 26}" width="0" height="14"/><text class="r" x="${PX + TW - 12}" y="${PY + 58 + i * 26}" text-anchor="end"></text></g>`;
    s += `<text class="x311-pv" id="pt1" x="${PX + 12}" y="${PY + 102}"></text><text class="x311-pv" id="pt2" x="${PX + 12}" y="${PY + 126}"></text><text class="x311-pv" id="pt3" x="${PX + 12}" y="${PY + 156}"></text></g>`;
    for (let k = 0; k < 12; k++) s += `<circle class="x311-dot off" r="4.5"/>`;
    return s;
  },
  init(api) {
    DOTS = api.qa('.x311-dot');
    const P3 = a => a.map(([x, y]) => I.P(x, y, Z + .1));
    R = {q1: P3(ROUTE.q1), q2: P3(ROUTE.q2)}; R.r1 = R.q1.slice().reverse(); R.r2 = R.q2.slice().reverse();
    for (let i = 0; i < 4; i++) blades(i).forEach((p, k) => api.q(`#fb${i}${k}`).setAttribute('points', p));
  },
  before(api, k) {
    api.chip(null); on(api, []); tTok++;
    swapped = false; amber2 = false; setCord(api, true); api.q('#cord1on').style.display = ''; api.q('#cord1off').style.display = 'none';
    api.q('#fan2g').removeAttribute('transform');
    if (k === 0) regSel = 0x88;
    if (k === 1) { sw = 0x2848; vinZero = true; }
    if (k === 2) { word = 0xF398; forget = false; mode16 = false; vmode = 0x17; vword = 0x181A; }
    if (k === 3) pwm = 153;
    FLOWS = k === 1 ? [['q2', 3, 1], ['r2', 3, 1]] : [['q1', 3, 1], ['r1', 3, 1]];
    if (k === 0) panel(api, {kind: 'l11', w: 0xF398, name: 'READ_VIN', u: 'V'});
    if (k === 1) panel(api, {kind: 'status', w: 0});
    if (k === 2) syncL11(api);
    if (k === 3) panel(api, {kind: 'fan', pwm});
    frame(api, 0);
    term(api, k === 0 ? LOOP(9, WORDS.ok) : k === 1 ? [cmd('sudo i2cget -y 9 0x58 0x79 w'), ['0x0000', 'ok']] : k === 2 ? [cmd('sudo i2cget -y 9 0x58 0x88 w'), ['0xf398']] : [cmd('grep . fan*_input pwm1')], false);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      fire(runFor(api, 5500));
      if (i === 0) { on(api, ['PSU1', 'PSU2']); FLOWS = [['q1', 3, 1], ['q2', 3, 1]]; api.chip(20, 34, 'เลือก PSU และสถานการณ์ในการ์ด'); }
      if (i === 1) { on(api, ['CPU']); FLOWS = [['q1', 3, 1.2], ['r1', 3, 1.2]]; panel(api, {kind: 'l11', w: 0xF398, name: 'READ_VIN', u: 'V'}); api.chip(20, 34, 'ดูแผงถอดรหัสทางขวาล่างถอดทีละค่า'); }
      if (i === 2) { on(api, ['CORD']); api.chip(20, 34, 'VIN ราว 0 V: สายไฟและ PDU  VIN ปกติแต่ VOUT ต่ำ: ตัว PSU', 'may'); }
      if (i === 3) { on(api, []); api.chip(20, 34, 'อ่านอย่างเดียว ไม่เขียนอะไรเข้า PSU'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'อ่าน PSU จริงทีละค่า', run: 'อ่านและถอดรหัส',
    photos: [{f: 'psu_module_pulled.jpg', t: 'ค่าที่ถอดได้ต้องอยู่ในกรอบของป้าย เช่นไฟออก 12V ไม่เกิน 45.8A และกำลังรวมไม่เกิน 550W'}],
    say: ['ในห้องทดลองนี้ ให้เลือกว่าจะอ่าน PSU ตัวไหน และจำลองสถานการณ์แบบไหน',
      'เมื่อกดอ่านและถอดรหัส สคริปต์จะอ่านทีละ register แล้วถอดค่าให้ดูในแผงทางขวาล่าง',
      'สังเกตว่าถ้า READ_VIN เป็นศูนย์ ให้สงสัยสายไฟและ PDU ก่อน แต่ถ้าไฟเข้าปกติและ VOUT ต่ำกว่าเกณฑ์ ให้สงสัยตัว PSU แล้วสลับช่องเพื่อยืนยัน',
      'ทุกขั้นเป็นการอ่านอย่างเดียว ไม่มีการเขียนอะไรเข้า PSU'],
    enter(api) {
      api.chip(null); on(api, []); tTok++; labRes = null; swapped = false; labScene(api); FLOWS = []; frame(api, 0);
      panel(api, {kind: 'status', w: 0}); term(api, [cmd('# อ่าน PSU ทีละ register (ตัวอย่าง)')], false);
      labCard(api); logT(api, 'ค่าที่อ่านและถอดแล้ว'); api.side(labSide(api));
    },
    async go(api) {
      labRes = null; api.side(labSide(api)); labScene(api); logT(api, 'ค่าที่อ่านและถอดแล้ว');
      const W = WORDS[labScen], bus = 8 + labPsu, q = 'q' + labPsu, r = 'r' + labPsu;
      let going = true;
      fire((async () => { while (going) await runFor(api, 1500); })());
      try {
        on(api, ['PSU' + labPsu]);
        const seq = [[0x88, 'READ_VIN', 'V'], [0x20, 'VOUT_MODE', ''], [0x8B, 'READ_VOUT', 'V'], [0x8C, 'READ_IOUT', 'A'], [0x96, 'READ_POUT', 'W'], [0x79, 'STATUS_WORD', '']];
        const lines = [], val = {};
        for (const [c, n, u] of seq) {
          FLOWS = [[q, 3, 1.5], [r, 3, 1.5, labScen === 'ok' ? '' : 'bad']];
          lines.push(cmd(`sudo i2cget -y ${bus} 0x58 ${hx(c, 2)}${c === 0x20 ? '' : ' w'}`), [hx(W[c], c === 0x20 ? 2 : 4), '']);
          await term(api, lines.slice(-NL));
          let d;
          if (c === 0x79) { panel(api, {kind: 'status', w: W[c]}); d = W[c] ? 'มีบิต fault' : 'ไม่มี fault'; }
          else if (c === 0x20) { d = 'N = ' + l16(W[c], 0).n; }
          else if (c === 0x8B) { panel(api, {kind: 'l16', mode: W[0x20], w: W[c]}); val[c] = l16(W[0x20], W[c]).v; d = num(val[c]) + ' V'; }
          else { panel(api, {kind: 'l11', w: W[c], name: n, u}); val[c] = l11(W[c]).v; d = num(val[c]) + ' ' + u; }
          api.log([`${hx(c, 2)} ${n}`, hx(W[c], c === 0x20 ? 2 : 4), d], c === 0x79 && W[c] ? 'bad' : '');
          await api.sleep(900);
        }
        const vin = val[0x88], vout = val[0x8B], prod = vout * val[0x8C], pout = val[0x96], vok = vout >= 11.4 && vout <= 12.6;
        const near = pout ? Math.abs(prod - pout) / pout < .05 : prod === 0;
        if (vin < 1) labRes = {ok: false, t: `PSU${labPsu}: ไม่มีไฟเข้า`, p: `READ_VIN ราว 0 V และ STATUS_WORD ${hx(W[0x79])} มีบิต INPUT กับ VIN_UV ต้นเหตุจึงอยู่ที่ไฟเข้า ยังไม่ต้องสงสัยตัว PSU`,
          rows: [['READ_VIN', api.res(num(vin) + ' V', 'bad')], ['READ_VOUT', num(vout) + ' V'], ['STATUS_WORD', api.res(hx(W[0x79]), 'bad')]],
          next: ['เช็กสายไฟหัว C13 ว่าเสียบแน่นทั้งฝั่ง PSU และฝั่ง PDU แล้วอ่านใหม่', 'จด STATUS_WORD ลง log ก่อน และห้ามสั่ง CLEAR_FAULTS']};
        else if (!vok) labRes = {ok: false, t: `PSU${labPsu}: VOUT ต่ำกว่าเกณฑ์`, p: `ไฟเข้าปกติ ${num(vin)} V แต่ VOUT = ${num(vout)} V ซึ่งอยู่นอกเกณฑ์ตัวอย่าง 11.4 ถึง 12.6 V จึงสงสัยตัว PSU`,
          rows: [['READ_VIN', api.res(num(vin) + ' V', 'ok')], ['READ_VOUT', api.res(num(vout) + ' V', 'bad')], ['VOUT × IOUT', `≈ ${Math.round(prod)} W เทียบ POUT ${num(pout)} W ${near ? api.res('ใกล้กัน', 'ok') : api.res('ห่างกัน', 'may')}`]],
          next: ['สลับ PSU ไปอีกช่อง แล้วดูว่าอาการย้ายตามตัว PSU หรือไม่', 'จดค่าทั้งหมดลง log แล้วแจ้งพี่']};
        else labRes = {ok: true, t: `PSU${labPsu}: ค่าปกติ`, p: `ไฟเข้า ${num(vin)} V ไฟออก ${num(vout)} V อยู่ในเกณฑ์ และ VOUT × IOUT ≈ ${Math.round(prod)} W ใกล้ POUT ${num(pout)} W`,
          rows: [['READ_VIN', api.res(num(vin) + ' V', 'ok')], ['READ_VOUT', api.res(num(vout) + ' V', 'ok')], ['VOUT × IOUT', `≈ ${Math.round(prod)} W เทียบ POUT ${num(pout)} W ${api.res('สมเหตุสมผล', 'ok')}`], ['STATUS_WORD', api.res(hx(W[0x79]), 'ok')]]};
      } finally {
        going = false; FLOWS = []; api.side(labSide(api));
        if (labRes) api.chip(20, 34, labRes.t, labRes.ok ? '' : 'bad');
      }
    }
  }
});
}
