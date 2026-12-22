/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 04 สั่งแหล่งจ่ายและมิเตอร์ด้วย PyVISA
   Facts: TestBench/handbook/summary2/p04_pyvisa.py (pyvisa docs, Keysight E36300 and 34450A guides as cited there)
   Real computation: VISA resource-name parser (interface, vendor, model, serial, GPIB address, ASRL port),
   timeout in milliseconds and the read_termination mismatch outcome, Ohm's law with the current limit (CV vs CC)
   when the limit is set before or after OUTP ON, SCPI number text -> float() with the ±9.9E+37 overload trap and a
   limit check, and a lab that runs the learner's own ordering of the six-step script against random bench faults. */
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
const KWS = new Set(['def', 'for', 'in', 'if', 'return', 'import', 'with', 'as', 'try', 'finally', 'except', 'break', 'print', 'range', 'int', 'float', 'raise', 'abs', 'repr']);
function hlPy(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '#') { out += `<tspan class="x4-cm">${E(s.slice(i))}</tspan>`; break; }
    if (c === "'" || c === '"') { const j = s.indexOf(c, i + 1), k = j < 0 ? s.length : j + 1; out += `<tspan class="x4-str">${E(s.slice(i, k))}</tspan>`; i = k; continue; }
    const m = /^[A-Za-z_]+/.exec(s.slice(i));
    if (m) { out += KWS.has(m[0]) ? `<tspan class="x4-kw">${m[0]}</tspan>` : E(m[0]); i += m[0].length; continue; }
    out += E(c); i++;
  }
  return out;
}

/* ================= layout ================= */
const CP = {x: 12, y: 12, w: 492, lh: 19, n: 14}, IO = {x: 12, y: 326, w: 492, lh: 19, n: 12};
const PSU = {x: 748, y: 352, w: 240, h: 150}, DMM = {x: 762, y: 258, w: 238, h: 86}, DX = 28, DY = -20;
const POST = {r: [PSU.x + 150, PSU.y + 122], b: [PSU.x + 178, PSU.y + 122]};
const JACK = {r: [DMM.x + 214, DMM.y + 26], b: [DMM.x + 214, DMM.y + 58]};
const BRD = {x: 548, y: 528, w: 160, dx: 66, dy: -46};
const bp = (u, v) => [BRD.x + u * BRD.w + v * BRD.dx, BRD.y + v * BRD.dy]; // u 0..1 along front edge, v 0..1 into depth
const PAD = {pin: bp(.93, .42), gin: bp(.93, .72), tp: bp(.45, .3), tg: bp(.62, .26)};
const CAB_USB = [[506, 330], [532, 330], [586, 352], [660, 388], [730, 410], [752, 414]];
const CAB_GPIB = [[506, 300], [536, 296], [600, 280], [690, 272], [748, 282], [766, 290]];
const LEAD_R = [POST.r, [POST.r[0], 556], [760, 566], [PAD.pin[0] + 40, 560], PAD.pin];
const LEAD_B = [POST.b, [POST.b[0], 566], [770, 578], [PAD.gin[0] + 46, 572], PAD.gin];
const PRB_R = [JACK.r, [1016, JACK.r[1] + 8], [1022, 540], [960, 586], [700, 590], [PAD.tp[0] - 10, 560], PAD.tp];
const PRB_B = [JACK.b, [1010, JACK.b[1] + 10], [1014, 548], [950, 596], [720, 598], [PAD.tg[0] + 6, 566], PAD.tg];
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');

/* ---- code and I/O panels ---- */
let CODE = [];
function codeSet(api, lines, title) {
  CODE = lines;
  const t = api.q('#x4ctitle'); if (t) t.textContent = title;
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x4c' + i), n = api.q('#x4n' + i); if (!e) return; e.innerHTML = lines[i] != null ? hlPy(lines[i]) : ''; n.textContent = lines[i] != null ? i + 1 : ''; }
  hl(api, []);
}
function hl(api, lines) {
  const b = api.q('#x4hlbar'); if (!b) return;
  if (!lines.length) { b.style.opacity = 0; return; }
  const a = Math.min(...lines), z = Math.max(...lines);
  b.style.opacity = 1; b.setAttribute('y', CP.y + 30 + a * CP.lh - 14); b.setAttribute('height', (z - a + 1) * CP.lh);
}
let IOL = [];
function ioRender(api) {
  for (let i = 0; i < IO.n; i++) { const e = api.q('#x4o' + i); if (!e) return; const l = IOL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x4-io ' + (l?.c || '')); }
  const c = api.q('#x4cur'); if (c) c.setAttribute('y', IO.y + 40 + Math.min(IOL.length, IO.n - 1) * IO.lh - 13);
}
function ioSet(api, lines) { IOL = lines.slice(-IO.n); ioRender(api); }
function ioPush(api, t, c) { IOL.push({t, c}); if (IOL.length > IO.n) IOL.shift(); ioRender(api); }

/* ---- bench state ---- */
const B = {v: 0, lim: 0, on: false, i: 0, dmm: '', R: 27.5, short: false, cc: false, busy: false, flow: false};
const f3 = v => v.toFixed(3);
function benchRender(api) {
  const out = B.on ? (B.short ? Math.min(B.lim, 3.3 / .05) * .05 : B.v) : 0;
  const iAct = B.on ? (B.short ? B.lim : B.v / B.R) : 0;
  B.cc = B.on && B.short; B.i = iAct;
  const s = (id, t) => { const e = api.q(id); if (e) e.textContent = t; };
  s('#x4pv', f3(B.on ? out : B.v)); s('#x4pa', f3(B.on ? iAct : B.lim)); s('#x4pst', B.on ? (B.cc ? 'CC' : 'CV') : 'OFF');
  api.q('#x4pst')?.setAttribute('class', 'x4-ost' + (B.on ? (B.cc ? ' cc' : ' on') : ''));
  api.q('#x4led')?.setAttribute('class', 'x4-led' + (B.on ? ' on' : ''));
  s('#x4dv', B.dmm && B.dmm !== 'OVER' ? B.dmm : '-----'); api.q('#x4dv')?.setAttribute('class', 'x4-dseg' + (B.dmm === 'OVER' ? ' ov' : ''));
  api.q('#x4bled')?.setAttribute('class', 'x4-bled' + (B.on && !B.short ? ' on' : ''));
  api.q('#x4hot')?.setAttribute('class', 'x4-hot' + (B.on && B.short ? ' on' : ''));
  B.flow = B.on;
}
/* current dots along the PSU leads, run by the motion loop */
let ph = 0;
function frame(api, dt) {
  ph += dt * .00045 * (B.short ? 2.2 : 1);
  const R = LEAD_R, Bk = LEAD_B.slice().reverse();
  for (let j = 0; j < 4; j++) {
    const a = api.q('#x4ir' + j), b = api.q('#x4ib' + j); if (!a) return;
    if (!B.flow) { a.style.opacity = 0; b.style.opacity = 0; continue; }
    const t = (ph + j / 4) % 1, p = ptAt(R, t), q = ptAt(Bk, t);
    a.setAttribute('cx', p[0].toFixed(1)); a.setAttribute('cy', p[1].toFixed(1)); a.style.opacity = 1;
    b.setAttribute('cx', q[0].toFixed(1)); b.setAttribute('cy', q[1].toFixed(1)); b.style.opacity = 1;
  }
  const c = api.q('#x4cur'); if (c) c.style.opacity = Math.sin(performance.now() / 160) > 0 ? 1 : 0;
  const k = api.q('#x4dial'); if (k) k.setAttribute('transform', `rotate(${(Math.sin(performance.now() / 900) * 8).toFixed(1)} ${PSU.x + 92} ${PSU.y + 122})`);
}
async function run(api, ms) { let last = 0; await api.tween(ms, (e, k) => { frame(api, (k - last) * ms); last = k; }); }

/* ---- packets ---- */
function pill(api, id, s, cls) {
  const g = api.q('#' + id); if (!g) return;
  const t = g.querySelector('text'); t.textContent = s;
  const w = Math.max(40, t.getComputedTextLength() + 20);
  g.querySelector('rect').setAttribute('width', w); g.setAttribute('class', 'x4-pk ' + cls); g.dataset.w = w;
}
async function travel(api, id, pts, ms) {
  const g = api.q('#' + id); if (!g) return;
  let last = 0;
  await api.tween(ms, (e, k) => { const [x, y] = ptAt(pts, k), w = +g.dataset.w || 60; g.setAttribute('transform', `translate(${(x - w / 2).toFixed(1)},${(y - 13).toFixed(1)})`); g.style.opacity = k > .9 ? (1 - k) * 10 : Math.min(1, k * 8); frame(api, (k - last) * ms); last = k; });
  g.style.opacity = 0;
}
const flash = (api, id) => { const e = api.q(id); if (!e) return; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 800); };
const hp = (api, ids) => api.qa('.x4-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, x, y, t, c) => api.chip(x, y, t, c || '');

/* a transaction: to 'psu' or 'dmm', the text sent, the reply (or null), and what changes on the bench */
const M = {q: [], cur: null};
const tx = (dev, line, hlines, opt = {}) => ({dev, line, hlines, ...opt});
async function xmit(api, t, first) {
  const cab = t.dev === 'dmm' ? CAB_GPIB : CAB_USB;
  if (first) { hl(api, t.hlines || []); if (t.line) ioPush(api, `${t.dev} >> ${t.line}`, 's'); if (t.pre) t.pre(api); }
  if (t.line) { pill(api, 'x4pk', t.line, 's'); await travel(api, 'x4pk', cab, 760); }
  if (first) { if (t.apply) t.apply(api); benchRender(api); flash(api, t.dev === 'dmm' ? '#x4hdmm' : '#x4hpsu'); if (t.chip) chipAt(api, 530, 236, t.chip, t.chipc); }
  if (t.wait) await run(api, t.wait);
  if (t.reply != null) {
    pill(api, 'x4rp', t.reply, 'r');
    await travel(api, 'x4rp', cab.slice().reverse(), 760);
    if (first) { ioPush(api, `${t.dev} << ${t.reply}`, 'r'); if (t.after) t.after(api); }
  }
  if (first && t.note) ioPush(api, t.note, t.notec || 'n');
  await run(api, 380);
}
async function loopStep(api) {
  if (M.q.length) { M.cur = M.q.shift(); await xmit(api, M.cur, true); }
  else if (M.cur && !M.cur.once && M.cur.line) await xmit(api, M.cur, false);
  else await run(api, 900);
}

/* ---- top-right diagrams ---- */
function diag(api, k) { for (let j = 0; j < 4; j++) { const g = api.q('#x4d' + j); if (g) g.style.display = j === k ? '' : 'none'; } }
const lit = (api, sel, ids) => api.qa(sel).forEach(e => e.classList.toggle('on', ids.includes(e.id)));
/* d1 timeline: write / read / query and a timeout bar */
async function tbar(api, ms, label, bad) {
  const b = api.q('#x4tbar'), t = api.q('#x4tlab'); if (!b) return;
  t.textContent = label;
  await api.tween(ms, (e, k) => { b.setAttribute('width', (440 * k).toFixed(1)); b.setAttribute('class', 'x4-tbar' + (bad && k > .98 ? ' bad' : '')); frame(api, 16); });
}

/* ================= resource names (card for step 1) ================= */
function parseRes(s) {
  const parts = s.trim().split('::');
  const head = parts[0] || '', m = /^(USB|TCPIP|GPIB|ASRL)(\d*)$/i.exec(head);
  if (!m) return {ok: false, why: 'ส่วนแรกต้องเป็นชนิดสาย USB, TCPIP, GPIB หรือ ASRL แล้วตามด้วยเลขบอร์ดได้'};
  const kind = m[1].toUpperCase(), last = parts[parts.length - 1].toUpperCase();
  const rows = [[head, 'ชนิดสาย' + (m[2] ? ` (บอร์ดหมายเลข ${m[2]})` : '')]];
  if (kind === 'USB') {
    if (parts.length !== 5) return {ok: false, why: 'ชื่อแบบ USB มีห้าส่วน คือ ชนิดสาย รหัสผู้ผลิต รหัสรุ่น เลขเครื่อง และ INSTR'};
    rows.push([parts[1], 'รหัสผู้ผลิต'], [parts[2], 'รหัสรุ่น'], [parts[3], 'เลขเครื่อง']);
  } else if (kind === 'TCPIP') {
    if (parts.length !== 3) return {ok: false, why: 'ชื่อแบบ LAN ในตัวอย่างมีสามส่วน คือ TCPIP ชื่อหรือที่อยู่เครื่อง และ INSTR'};
    rows.push([parts[1], 'ชื่อหรือที่อยู่ของเครื่องบนแลน']);
  } else if (kind === 'GPIB') {
    if (parts.length < 3 || !/^\d+$/.test(parts[1])) return {ok: false, why: 'ชื่อแบบ GPIB ต้องมีเลขที่อยู่บนบัสต่อจาก GPIB'};
    rows.push([parts[1], 'ที่อยู่บนบัส GPIB']); if (parts.length === 4) rows.push([parts[2], 'ที่อยู่รอง']);
  } else {
    if (parts.length !== 2) return {ok: false, why: 'ชื่อแบบ serial มีสองส่วน เช่น ASRL1::INSTR'};
    rows[0][1] = `serial พอร์ต COM${m[2] || '?'}`;
  }
  if (last !== 'INSTR') return {ok: false, why: 'ส่วนสุดท้ายของตัวอย่างในหน้านี้คือ INSTR ซึ่งแปลว่าเครื่องวัด'};
  rows.push([parts[parts.length - 1], 'เครื่องวัด']);
  return {ok: true, kind, rows};
}
let resName = 'USB::0x1234::125::A22-5::INSTR';
function cardRes(api) {
  const r = parseRes(resName), ex = ['USB::0x1234::125::A22-5::INSTR', 'TCPIP::dev.company.com::INSTR', 'GPIB::1::0::INSTR', 'ASRL1::INSTR', 'GPIB0::14::INSTR', 'USB0::0x1234::125::INSTR'];
  api.cardA('แยกชื่อเครื่อง (resource name)', 'พิมพ์หรือเลือกตัวอย่าง', `<div class="x4-in"><input id="x4rin" value="${E(resName)}" autocomplete="off" spellcheck="false" aria-label="ชื่อเครื่อง"></div>
   <div class="defs" style="padding-top:0">${ex.map(x => `<button data-r="${E(x)}" aria-pressed="${x === resName}">${E(x)}</button>`).join('')}</div>
   ${r.ok ? `<div class="mes"><table><tbody>${r.rows.map(([a, b]) => `<tr><td><code>${E(a)}</code></td><td>${E(b)}</td></tr>`).join('')}</tbody></table></div><p class="defnote">${api.res('อ่านได้', 'ok')} โค้ดใช้ <code>open_resource('${E(resName.trim())}')</code> แบบเดียวกันทุกชนิดสาย ชื่อจริงของเครื่องบนโต๊ะให้คัดลอกจาก <code>rm.list_resources()</code></p>` : `<p class="defnote">${api.res('ยังไม่ถูกรูปแบบ', 'bad')} ${E(r.why)}</p>`}`);
  api.A.oninput = e => { if (e.target.id !== 'x4rin') return; resName = e.target.value; const pos = e.target.selectionStart; cardRes(api); const el = document.getElementById('x4rin'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; resName = b.dataset.r; cardRes(api); };
  const k = r.ok ? r.kind : '';
  lit(api, '.x4-cb', k ? ['x4cb-' + k] : []);
}
/* ---- timeout card ---- */
let tmo = '5000', term = true;
function cardTmo(api) {
  const n = +tmo, okN = tmo.trim() !== '' && Number.isFinite(n) && n >= 0;
  const sec = okN ? n / 1000 : 0;
  const out = !okN ? `${api.res('ใส่ตัวเลข', 'may')} timeout ของ pyvisa เป็นมิลลิวินาที` : term ? `${api.res('ได้คำตอบ', 'ok')} เครื่องตอบ *IDN? กลับมา pyvisa เจอตัวจบข้อความ จึงคืนค่าทันทีโดยไม่ต้องรอจนครบ ${sec} วินาที` :
    `${api.res('VisaIOError', 'bad')} คำตอบมาถึงแล้ว แต่ pyvisa ไม่เจอตัวจบข้อความที่ตั้งไว้ จึงรอต่อจนครบ ${sec} วินาที แล้วโยน VisaIOError (timeout)`;
  api.cardA('timeout เป็นมิลลิวินาที', 'แก้ตัวเลขได้', `<label class="x4-row">psu.timeout = <input id="x4tin" value="${E(tmo)}" inputmode="numeric" autocomplete="off" aria-label="timeout"> <b>= ${okN ? sec : '?'} วินาที</b></label>
   <div class="defs" style="padding-top:0">${['5000', '5', '500', '20000'].map(x => `<button data-t="${x}" aria-pressed="${x === tmo}">${x}</button>`).join('')}<button data-term="1" aria-pressed="${term}">${term ? 'read_termination ตรงคู่มือ' : 'read_termination ไม่ตรงคู่มือ'}</button></div>
   <p class="defnote">${out}${okN && n < 1000 ? `<br><b class="x4-bad">ถ้าตั้งใจให้รอ ${n} วินาที ต้องใส่ ${n * 1000} เพราะ ${n} ในที่นี้คือ ${n} มิลลิวินาทีเท่านั้น</b>` : ''}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x4tin') return; tmo = e.target.value; const pos = e.target.selectionStart; cardTmo(api); const el = document.getElementById('x4tin'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-t],[data-term]'); if (!b) return; if (b.dataset.term) term = !term; else tmo = b.dataset.t; cardTmo(api); };
}
/* ---- limit / short card ---- */
let ohm = 27.5, order = 'curr', fin = true, crash = false;
function cardLimit(api) {
  const V = 3.3, L = .5, want = V / ohm, cc = want > L, I = cc ? L : want, vout = cc ? I * ohm : V;
  const early = order === 'outp';
  api.cardA('ขีดจำกัดกระแสกับบอร์ด', 'เลื่อนความต้านทานของบอร์ด', `<label class="sl">บอร์ดกินไฟเหมือนตัวต้านทาน <input id="x4rs" type="range" min="-1.3" max="2" step="0.01" value="${Math.log10(ohm).toFixed(2)}"> <b>${ohm < 1 ? ohm.toFixed(2) : ohm.toFixed(1)} Ω</b></label>
   <div class="defs" style="padding-top:0"><button data-o="curr" aria-pressed="${!early}">CURR แล้วค่อย OUTP ON</button><button data-o="outp" aria-pressed="${early}">OUTP ON ก่อน CURR</button><button data-f="1" aria-pressed="${fin}">${fin ? 'OUTP OFF อยู่ใน finally' : 'OUTP OFF อยู่ท้ายโปรแกรม'}</button><button data-c="1" aria-pressed="${crash}">${crash ? 'มี error กลางทาง' : 'รันจบปกติ'}</button></div>
   <p class="defnote">3.3 V หาร ${ohm < 1 ? ohm.toFixed(2) : ohm.toFixed(1)} Ω = <b>${want.toFixed(2)} A</b> ${cc ? `เกินขีดจำกัด 0.5 A เครื่องจึงเข้า ${api.res('CC', 'may')} จำกัดกระแสไว้ที่ 0.5 A และแรงดันตกเหลือ ${vout.toFixed(2)} V` : `ไม่เกิน 0.5 A เครื่องอยู่ ${api.res('CV', 'ok')} จ่าย 3.3 V ตามที่ตั้ง`}
   ${early ? `<br><b class="x4-bad">เปิดไฟก่อนตั้ง CURR ช่วงนั้นขีดจำกัดยังเป็นค่าเดิมที่เราไม่รู้ ถ้าบอร์ดลัด กระแสจะพุ่งได้ถึง ${want.toFixed(1)} A หรือเท่าที่ค่าเดิมยอม</b>` : ''}
   <br>${crash ? (fin ? `${api.res('ปิดไฟแล้ว', 'ok')} โปรแกรมพังกลางทาง แต่ finally ยังสั่ง OUTP OFF` : `${api.res('ไฟค้าง', 'bad')} โปรแกรมพังก่อนถึงบรรทัด OUTP OFF บอร์ดจึงยังมีไฟค้างอยู่บนโต๊ะ`) : `${api.res('ปิดไฟแล้ว', 'ok')} รันจบปกติ OUTP OFF ทำงาน`}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x4rs') return; ohm = +(10 ** +e.target.value).toPrecision(3); cardLimit(api); document.getElementById('x4rs').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-o],[data-f],[data-c]'); if (!b) return; if (b.dataset.o) order = b.dataset.o; if (b.dataset.f) fin = !fin; if (b.dataset.c) crash = !crash; cardLimit(api); };
}
/* ---- float card ---- */
const NUM = /^\s*[+-]?(\d+\.?\d*|\.\d+)(E[+-]?\d+)?\s*$/i;
let reply = '+3.30200000E+00', lo = '3.2', hi = '3.4';
function cardFloat(api) {
  const okNum = NUM.test(reply), v = okNum ? parseFloat(reply) : NaN, L = parseFloat(lo), H = parseFloat(hi);
  let out;
  if (!okNum) out = `${api.res('ValueError', 'bad')} float() แปลงข้อความนี้เป็นตัวเลขไม่ได้`;
  else if (Math.abs(v) > 9e37) out = `${api.res('เกินช่วงวัด', 'bad')} ได้ ${v.toExponential(1).toUpperCase()} ซึ่งไม่ใช่ค่าจริง ต้องดักไว้ก่อนเทียบเกณฑ์ ไม่งั้นโปรแกรมจะถือว่าเป็นค่าที่วัดได้`;
  else if (!(L <= H)) out = `${api.res('ตั้งเกณฑ์ใหม่', 'may')} ค่าต่ำสุดต้องไม่เกินค่าสูงสุด`;
  else out = `float() ได้ <b>${v}</b> V ${v >= L && v <= H ? api.res('PASS', 'ok') : api.res('FAIL', 'bad')} เกณฑ์ ${L} ถึง ${H} V (ตัวอย่าง)`;
  api.cardA('แปลงคำตอบแล้วเทียบเกณฑ์', 'แก้คำตอบของเครื่องได้', `<div class="x4-in"><input id="x4fin" value="${E(reply)}" autocomplete="off" spellcheck="false" aria-label="คำตอบจากเครื่อง"></div>
   <div class="defs" style="padding-top:0">${['+3.30200000E+00', '+1.86850000E-03', '+9.9E+37', '-9.9E+37', '+3.10000000E+00'].map(x => `<button data-v="${x}" aria-pressed="${x === reply}">${x}</button>`).join('')}</div>
   <label class="x4-row">เกณฑ์ <input id="x4lo" value="${E(lo)}" inputmode="decimal" aria-label="ต่ำสุด"> ถึง <input id="x4hi" value="${E(hi)}" inputmode="decimal" aria-label="สูงสุด"> V</label>
   <p class="defnote">${out}<br>ถ้าเทียบข้อความ <code>'${E(reply.trim())}'</code> กับตัวเลขโดยไม่แปลงก่อน Python จะขึ้น TypeError</p>`);
  api.A.oninput = e => { const id = e.target.id; if (!['x4fin', 'x4lo', 'x4hi'].includes(id)) return; if (id === 'x4fin') reply = e.target.value; if (id === 'x4lo') lo = e.target.value; if (id === 'x4hi') hi = e.target.value; const pos = e.target.selectionStart; cardFloat(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; reply = b.dataset.v; cardFloat(api); };
  const s = api.q('#x4fs'), r = api.q('#x4fr'); if (s) { s.textContent = `'${reply.trim()}'`; r.textContent = !okNum ? 'ValueError' : Math.abs(v) > 9e37 ? 'เกินช่วงวัด' : String(v); r.setAttribute('class', 'x4-fnum' + (!okNum || Math.abs(v) > 9e37 ? ' bad' : '')); }
}
const CARDS = [cardRes, cardTmo, cardLimit, cardFloat];
function bLog(api) { api.cardB('สถานะบนโต๊ะ', 'อัปเดตเมื่อคำสั่งไปถึง', `<div class="mes"><table><tbody><tr><td>PSU ช่อง 1</td><td>${B.on ? api.res(B.cc ? 'CC' : 'ON', B.cc ? 'may' : 'ok') : api.res('OFF', 'done')} ${f3(B.v)} V ขีดจำกัด ${f3(B.lim)} A</td></tr><tr><td>DMM</td><td>${B.dmm === 'OVER' ? 'เกินช่วงวัด' : B.dmm ? E(B.dmm) + ' V' : '-'}</td></tr></tbody></table></div>`); }

/* ================= step content ================= */
const CODES = [
  ['import pyvisa', 'rm = pyvisa.ResourceManager()', 'print(rm.list_resources())  # ชื่อเครื่องที่ต่ออยู่จริง', '', "psu = rm.open_resource('USB0::...::INSTR')", "dmm = rm.open_resource('GPIB0::14::INSTR')", '', "print(psu.query('*IDN?'))", '', '# ทางเดิน: Python > pyvisa > VISA > สาย > เครื่อง', '# สาย USB LAN GPIB serial เขียนโค้ดแบบเดียวกัน'],
  ['psu.timeout = 5000        # มิลลิวินาที = 5 วินาที', '', "psu.write('*IDN?')       # ส่งคำสั่ง ไม่รอคำตอบ", 'print(psu.read())         # อ่านคำตอบที่เตรียมไว้', '', "print(psu.query('*IDN?')) # write แล้ว read ต่อทันที", '', '# read_termination ไม่ตรงกับคู่มือ', "print(psu.query('*IDN?')) # รอจนหมด 5 วินาที", '# -> VisaIOError (timeout)'],
  ["psu.write('*RST')                # ทุกช่องปิดไฟ", "psu.write('VOLT 3.3, (@1)')      # 1 ตั้งแรงดัน", "psu.write('CURR 0.5, (@1)')      # 2 ขีดจำกัดกระแส", "psu.write('OUTP ON, (@1)')       # 3 เปิดไฟ", 'try:', "    psu.query('*OPC?')           # 1 เมื่อเสร็จ", '    time.sleep(0.5)              # 4 รอให้นิ่ง', "    v = float(dmm.query('MEAS:VOLT:DC?'))  # 5", "    i = float(psu.query('MEAS:CURR? CH1'))", "    print(psu.query('SYST:ERR?'))", 'finally:                         # error ก็ยังปิด', "    psu.write('OUTP OFF, (@1)')  # 6 ปิดไฟ", '    psu.close(); dmm.close()'],
  ["r = dmm.query('MEAS:VOLT:DC?')  # ได้เป็นข้อความ", 'print(repr(r))                  # ตัวอย่าง', "# '+1.86850000E-03'", 'v = float(r)                    # 0.0018685', '', '# เกินช่วงวัด มิเตอร์ Keysight ตอบ +-9.9E+37', 'if abs(v) > 9e37:', "    raise ValueError('เกินช่วงวัด')", '', 'ok = 3.2 <= v <= 3.4            # เกณฑ์ตัวอย่าง']];
const TITLES = ['PC: open.py', 'PC: query.py', 'PC: power_up.py', 'PC: convert.py'];
const IDN = 'Keysight Technologies,E36311A,MY...,X.X.X';
const setB = o => () => Object.assign(B, o);
const CUE = [
  [a => { hl(a, [9]); lit(a, '.x4-ch', ['x4ch0']); fire(chain(a)); chipAt(a, 530, 236, 'โปรแกรมไม่ได้คุยกับสายเอง ส่งผ่าน pyvisa และ VISA'); a.pan(780); },
   a => { hl(a, [9]); lit(a, '.x4-ch', ['x4ch1', 'x4ch2']); chipAt(a, 530, 236, 'ติดตั้ง NI-VISA หรือ Keysight IO Libraries หรือใช้ pyvisa-py'); },
   a => { hl(a, [10]); lit(a, '.x4-ch', ['x4ch3']); lit(a, '.x4-cb', ['x4cb-USB', 'x4cb-GPIB', 'x4cb-TCPIP', 'x4cb-ASRL']); hp(a, ['x4hcu', 'x4hcg']); chipAt(a, 530, 236, 'PSU ต่อ USB มิเตอร์ต่อ GPIB โค้ดเขียนแบบเดียวกัน'); },
   a => { hl(a, [1, 2]); hp(a, ['x4hio']); M.q.push(tx('psu', '', [2], {note: "('USB0::...::INSTR', 'GPIB0::14::INSTR')", notec: 'r', once: true})); a.pan(250); },
   a => { hl(a, [4, 5]); hp(a, ['x4hname']); lit(a, '.x4-np', ['x4np0', 'x4np1', 'x4np2', 'x4np3', 'x4np4']); fire(nameWalk(a)); a.pan(780); },
   a => { hl(a, [7]); hp(a, ['x4hpsu']); M.q.push(tx('psu', '*IDN?', [7], {reply: IDN, chip: 'ถามว่าเป็นเครื่องอะไร ตอบ ผู้ผลิต รุ่น เลขเครื่อง เวอร์ชัน'})); },
   a => { hl(a, [2, 7]); hp(a, []); chipAt(a, 530, 236, 'เช็ก list_resources() กับ *IDN? ก่อนรันจริง'); }],
  [a => { hl(a, [0]); hp(a, ['x4hd1']); fire(tbar(a, 2200, 'psu.timeout = 5000 คือรอได้นานสุด 5000 มิลลิวินาที = 5 วินาที')); a.pan(780); },
   a => { hl(a, [2]); hp(a, ['x4hpsu']); lit(a, '.x4-lane', ['x4lw']); M.q.push(tx('psu', '*IDN?', [2], {once: true, chip: 'write() ส่งแล้วไปต่อทันที คำตอบรออยู่ในเครื่อง', note: '   (write ไม่รอคำตอบ)'})); },
   a => { hl(a, [3]); lit(a, '.x4-lane', ['x4lr']); M.q.push(tx('psu', '', [3], {reply: IDN, once: true, chip: 'read() ไปเอาคำตอบที่เครื่องเตรียมไว้'})); },
   a => { hl(a, [5]); lit(a, '.x4-lane', ['x4lq']); M.q.push(tx('psu', '*IDN?', [5], {reply: IDN, chip: 'query() = write แล้ว read ต่อทันที'})); },
   a => { hl(a, [7, 8]); lit(a, '.x4-lane', []); hp(a, ['x4hd1']); M.q.push(tx('psu', '*IDN?', [8], {once: true, pre: () => {}, chip: 'คำตอบมาแล้ว แต่ไม่เจอตัวจบข้อความที่ตั้งไว้', chipc: 'may', after: aa => fire(tbar(aa, 2600, 'รอตัวจบข้อความ ... ครบ 5 วินาที', true).then(() => { ioPush(aa, 'pyvisa.errors.VisaIOError: timeout', 'e'); chipAt(aa, 530, 236, 'VisaIOError: หมดเวลา', 'bad'); })), reply: IDN})); },
   a => { hl(a, [0]); hp(a, []); fire(tbar(a, 1800, 'ตั้ง 5000 = 5 วินาที ถ้าใส่ 5 คือ 5 มิลลิวินาที')); chipAt(a, 530, 236, 'timeout เป็นมิลลิวินาที', 'may'); }],
  [a => { hl(a, [0]); lit(a, '.x4-sb', []); M.q.push(tx('psu', '*RST', [0], {apply: setB({v: 0, lim: 0, on: false}), chip: 'เริ่มจากค่าเริ่มต้น ทุกช่องปิดไฟ', once: true})); a.pan(760); },
   a => { lit(a, '.x4-sb', ['x4sb0']); hp(a, ['x4hpsu']); M.q.push(tx('psu', 'VOLT 3.3, (@1)', [1], {apply: setB({v: 3.3}), chip: 'ขั้น 1 ตั้งแรงดัน 3.3 V ไฟยังไม่ออก'})); },
   a => { lit(a, '.x4-sb', ['x4sb0', 'x4sb1']); M.q.push(tx('psu', 'CURR 0.5, (@1)', [2], {apply: setB({lim: .5}), chip: 'ขั้น 2 ขีดจำกัดกระแส 0.5 A ก่อนเปิดไฟ'})); },
   a => { lit(a, '.x4-sb', ['x4sb0', 'x4sb1', 'x4sb2']); hp(a, ['x4hlead', 'x4hbrd']); M.q.push(tx('psu', 'OUTP ON, (@1)', [3], {apply: setB({on: true}), chip: 'ขั้น 3 เปิดไฟ กระแสวิ่งไปบอร์ด', once: true}), tx('psu', '*OPC?', [5], {reply: '1', wait: 600})); },
   a => { lit(a, '.x4-sb', ['x4sb0', 'x4sb1', 'x4sb2', 'x4sb3']); hp(a, ['x4hbrd']); M.q.push(tx('psu', '', [6], {wait: 2400, once: true, chip: 'ขั้น 4 time.sleep(0.5) รอให้แรงดันบนรางนิ่ง'})); },
   a => { lit(a, '.x4-sb', ['x4sb0', 'x4sb1', 'x4sb2', 'x4sb3', 'x4sb4']); hp(a, ['x4hdmm', 'x4hprb']); M.q.push(tx('dmm', 'MEAS:VOLT:DC?', [7], {reply: '+3.30200000E+00', apply: setB({dmm: '3.302'}), chip: 'ขั้น 5 วัดด้วย DMM ผ่าน GPIB', once: true}), tx('psu', 'MEAS:CURR? CH1', [8], {reply: '+1.20000000E-01', once: true}), tx('psu', 'SYST:ERR?', [9], {reply: '+0,"No error"'})); },
   a => { lit(a, '.x4-sb', ['x4sb0', 'x4sb1', 'x4sb2', 'x4sb3', 'x4sb4', 'x4sb5']); hp(a, ['x4hpsu']); M.q.push(tx('psu', 'OUTP OFF, (@1)', [10, 11], {apply: setB({on: false, dmm: ''}), chip: 'ขั้น 6 finally สั่งปิดไฟเสมอ แม้มี error กลางทาง'})); },
   a => { hl(a, [2, 3, 10, 11]); hp(a, []); chipAt(a, 530, 236, 'ขีดจำกัดก่อนเปิดไฟ และปิดไฟใน finally'); }],
  [a => { hl(a, [0]); hp(a, ['x4hdmm']); M.q.push(tx('dmm', 'MEAS:VOLT:DC?', [0], {reply: '+1.86850000E-03', apply: setB({dmm: '0.0018685'}), chip: 'เครื่องตอบเป็นข้อความ'})); a.pan(760); },
   a => { hl(a, [1, 2]); hp(a, ['x4hd3']); fsShow(a, '+1.86850000E-03'); a.pan(780); chipAt(a, 530, 236, "repr() ให้เห็นว่าเป็นข้อความในเครื่องหมายคำพูด"); },
   a => { hl(a, [3]); fire(fsAnim(a, '+1.86850000E-03')); chipAt(a, 530, 236, 'float() แปลงเป็นตัวเลข 0.0018685'); },
   a => { hl(a, [5]); M.q.push(tx('dmm', 'MEAS:VOLT:DC?', [5], {reply: '+9.9E+37', apply: setB({dmm: 'OVER'}), chip: 'เกินช่วงวัด มิเตอร์ตอบ 9.9E+37', chipc: 'bad', after: aa => fire(fsAnim(aa, '+9.9E+37'))})); a.pan(760); },
   a => { hl(a, [6, 7]); hp(a, ['x4hd3']); chipAt(a, 530, 236, 'ดักไว้ก่อน ไม่งั้นโปรแกรมถือว่าเป็นค่าจริง', 'bad'); },
   a => { hl(a, [9]); M.q.push(tx('dmm', 'MEAS:VOLT:DC?', [9], {reply: '+3.30200000E+00', apply: setB({dmm: '3.302'}), chip: '3.302 อยู่ในเกณฑ์ 3.2 ถึง 3.4 V (ตัวอย่าง) จึงผ่าน', after: aa => fire(fsAnim(aa, '+3.30200000E+00'))})); },
   a => { hl(a, [3, 6, 9]); hp(a, []); chipAt(a, 530, 236, 'float() ก่อน แล้วดักเกินช่วง แล้วค่อยเทียบเกณฑ์'); }]];
async function chain(api) {
  for (const id of ['x4ch0', 'x4ch1', 'x4ch2', 'x4ch3', 'x4ch4']) { lit(api, '.x4-ch', [id]); await run(api, 500); }
}
async function nameWalk(api) { for (let j = 0; j < 5; j++) { lit(api, '.x4-np', [`x4np${j}`]); await run(api, 650); } lit(api, '.x4-np', ['x4np0', 'x4np1', 'x4np2', 'x4np3', 'x4np4']); }
function fsShow(api, s) { const a = api.q('#x4fs'), b = api.q('#x4fr'); if (!a) return; a.textContent = `'${s}'`; const v = parseFloat(s); b.textContent = Math.abs(v) > 9e37 ? 'เกินช่วงวัด' : String(v); b.setAttribute('class', 'x4-fnum' + (Math.abs(v) > 9e37 ? ' bad' : '')); }
async function fsAnim(api, s) {
  fsShow(api, s); const ar = api.q('#x4farr'); if (!ar) return;
  await api.tween(900, (e) => { ar.setAttribute('x2', (690 + 110 * e).toFixed(1)); frame(api, 16); });
}

/* ================= lab ================= */
const BLOCKS = [
  ['volt', "psu.write('VOLT 3.3, (@1)')"], ['curr', "psu.write('CURR 0.5, (@1)')"], ['on', "psu.write('OUTP ON, (@1)')"],
  ['wait', "psu.query('*OPC?'); time.sleep(0.5)"], ['meas', "v = float(dmm.query('MEAS:VOLT:DC?'))"], ['measraw', "v = dmm.query('MEAS:VOLT:DC?')"],
  ['err', "print(psu.query('SYST:ERR?'))"], ['off', "psu.write('OUTP OFF, (@1)')"]];
const SCEN = [{id: 'ok', t: 'บอร์ดปกติ'}, {id: 'short', t: 'บอร์ดลัด'}, {id: 'boom', t: 'มิเตอร์ไม่ตอบกลางทาง'}];
let LB = {prog: ['volt', 'curr', 'on', 'wait', 'meas', 'err'], fin: true, sc: -1, res: null, busy: false};
function labCard(api) {
  const prog = LB.prog.map(k => BLOCKS.find(b => b[0] === k));
  const lines = labLines();
  api.cardA('เรียงโค้ดเอง แล้วกดรัน', 'กดบล็อกเพื่อต่อท้าย', `<div class="defs">${BLOCKS.map(([k, t]) => `<button data-b="${k}"><code>${E(t)}</code></button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button data-x="pop">ลบบรรทัดสุดท้าย</button><button data-x="clr">ล้างทั้งหมด</button><button data-x="fin" aria-pressed="${LB.fin}">${LB.fin ? 'มี finally: OUTP OFF' : 'ไม่มี finally'}</button></div>
   <p class="defnote">โปรแกรมตอนนี้มี ${prog.length} บรรทัด ดูในหน้าต่างโค้ดด้านบน แล้วกดปุ่ม <b>รันโปรแกรม</b> ระบบจะสุ่มสภาพบนโต๊ะให้หนึ่งแบบ</p>`);
  api.A.onclick = e => {
    if (LB.busy) return;
    const b = e.target.closest('[data-b]'), x = e.target.closest('[data-x]');
    if (b && LB.prog.length < 9) LB.prog.push(b.dataset.b);
    if (x) { if (x.dataset.x === 'pop') LB.prog.pop(); if (x.dataset.x === 'clr') LB.prog = []; if (x.dataset.x === 'fin') LB.fin = !LB.fin; }
    if (b || x) { codeSet(api, labLines(), 'PC: my_test.py'); labCard(api); }
  };
}
function labLines() {
  const body = LB.prog.map(k => BLOCKS.find(b => b[0] === k)[1]);
  if (!LB.fin) return ['psu.write(\'*RST\')'].concat(body);
  return ['psu.write(\'*RST\')', 'try:'].concat(body.map(l => '    ' + l), ['finally:', "    psu.write('OUTP OFF, (@1)')"]);
}
async function labRun(api) {
  if (LB.busy) return; LB.busy = true;
  try {
    const sc = SCEN[Math.floor(Math.random() * SCEN.length)].id; LB.sc = sc;
    Object.assign(B, {v: 0, lim: 0, on: false, dmm: '', short: sc === 'short'}); benchRender(api); ioSet(api, []);
    const lines = labLines(), off = LB.fin ? 2 : 1, issues = [], good = [];
    let limitSet = false, waited = false, measured = null, crashed = false, onEver = false, errRead = false, offAt = -1;
    chipAt(api, 530, 236, 'สภาพบนโต๊ะรอบนี้: ' + SCEN.find(s => s.id === sc).t, sc === 'ok' ? '' : 'may');
    await run(api, 700);
    await xmit(api, tx('psu', '*RST', [0], {apply: setB({v: 0, lim: 0, on: false})}), true);
    for (let j = 0; j < LB.prog.length; j++) {
      const k = LB.prog[j], ln = j + off;
      if (k === 'volt') await xmit(api, tx('psu', 'VOLT 3.3, (@1)', [ln], {apply: setB({v: 3.3})}), true);
      if (k === 'curr') { await xmit(api, tx('psu', 'CURR 0.5, (@1)', [ln], {apply: setB({lim: .5})}), true); if (!onEver) limitSet = true; }
      if (k === 'on') {
        await xmit(api, tx('psu', 'OUTP ON, (@1)', [ln], {apply: setB({on: true})}), true); onEver = true;
        if (sc === 'short' && !limitSet) { issues.push('เปิดไฟก่อนตั้งขีดจำกัดกระแส บอร์ดลัดจึงกินกระแสเท่าที่ค่าเดิมยอม'); B.lim = 3; benchRender(api); chipAt(api, 530, 236, 'บอร์ดลัด และยังไม่ได้ตั้งขีดจำกัด กระแสพุ่ง', 'bad'); await run(api, 1400); }
        else if (sc === 'short') { good.push('บอร์ดลัด แต่ขีดจำกัด 0.5 A ทำให้เครื่องเข้า CC และจำกัดกระแสไว้'); chipAt(api, 530, 236, 'บอร์ดลัด เครื่องเข้า CC จำกัดไว้ที่ 0.5 A', 'may'); await run(api, 1000); }
      }
      if (k === 'wait') { await xmit(api, tx('psu', '*OPC?', [ln], {reply: '1', wait: 700}), true); if (B.on) waited = true; }
      if (k === 'meas' || k === 'measraw') {
        if (sc === 'boom') {
          await xmit(api, tx('dmm', 'MEAS:VOLT:DC?', [ln], {}), true);
          ioPush(api, 'pyvisa.errors.VisaIOError: timeout', 'e'); chipAt(api, 530, 236, 'มิเตอร์ไม่ตอบ โปรแกรมหยุดตรงนี้', 'bad'); crashed = true; break;
        }
        const val = !B.on ? 0 : B.short ? .5 * .05 : waited ? 3.302 : 3.1;
        const r = '+' + val.toExponential(8).toUpperCase().replace(/E([+-])(\d)$/, 'E$10$2');
        await xmit(api, tx('dmm', 'MEAS:VOLT:DC?', [ln], {reply: r, apply: setB({dmm: val.toFixed(3)})}), true);
        measured = {val, raw: k === 'measraw', when: B.on, waited};
        if (k === 'measraw') { ioPush(api, "TypeError: '<=' not supported between 'str' and 'float'", 'e'); chipAt(api, 530, 236, 'ไม่ได้แปลงด้วย float() เทียบเกณฑ์ไม่ได้', 'bad'); crashed = true; break; }
      }
      if (k === 'err') { await xmit(api, tx('psu', 'SYST:ERR?', [ln], {reply: '+0,"No error"'}), true); errRead = true; }
      if (k === 'off') { await xmit(api, tx('psu', 'OUTP OFF, (@1)', [ln], {apply: setB({on: false})}), true); offAt = j; }
    }
    if (LB.fin) { await xmit(api, tx('psu', 'OUTP OFF, (@1)', [lines.length - 1], {apply: setB({on: false}), chip: 'finally ทำงาน ปิดไฟแล้ว'}), true); }
    if (crashed && !LB.fin && B.on) issues.push('โปรแกรมพังกลางทาง และไม่มี finally บอร์ดจึงยังมีไฟค้างอยู่บนโต๊ะ');
    if (!crashed && B.on) issues.push('จบโปรแกรมแล้วไฟยังเปิดอยู่ ต้องมี OUTP OFF และควรอยู่ใน finally');
    if (!onEver) issues.push('ไม่ได้สั่ง OUTP ON บอร์ดจึงไม่มีไฟ');
    else if (!limitSet) issues.push('ควรตั้ง CURR ก่อน OUTP ON ทุกครั้ง');
    if (measured && !measured.when) issues.push('วัดก่อนเปิดไฟ จึงได้ 0 V');
    else if (measured && !measured.waited && !B.short) issues.push('วัดก่อนรอให้นิ่ง ค่าที่ได้ยังไม่ใช่ค่าที่นิ่งแล้ว (ค่าในห้องทดลองนี้เป็นตัวอย่าง)');
    if (!crashed && !measured) issues.push('ยังไม่ได้วัดแรงดันด้วย DMM');
    if (!crashed && !errRead) issues.push('ไม่ได้อ่าน SYST:ERR? จึงไม่รู้ว่ามีคำสั่งผิดหรือไม่');
    if (crashed && sc === 'boom' && LB.fin) good.push('มิเตอร์ไม่ตอบ แต่ finally ยังสั่งปิดไฟให้');
    LB.res = {sc, issues, good, measured};
    benchRender(api); api.side(labSide(api));
    api.chip(null);
  } finally { LB.busy = false; }
}
function labSide(api) {
  const r = LB.res;
  const rules = '<div class="blk"><h4 style="margin:0 0 8px">กติกาจากหน้า 04</h4><ul class="x4-ck"><li>ตั้งขีดจำกัดกระแสก่อนเปิดไฟเสมอ</li><li>รอให้นิ่งก่อนวัด</li><li>แปลงคำตอบด้วย float()</li><li>อ่าน SYST:ERR?</li><li>OUTP OFF อยู่ใน finally</li></ul></div>';
  if (!r) return rules + '<div class="blk"><p class="result">เรียงโค้ดในการ์ด แล้วกดรันโปรแกรม</p></div>';
  return rules + `<div class="blk"><p class="result">สภาพรอบนี้: <b>${E(SCEN.find(s => s.id === r.sc).t)}</b>${r.measured && !r.measured.raw ? `<br>DMM อ่านได้ ${r.measured.val.toFixed(3)} V` : ''}</p><ul class="x4-ck">${r.good.map(t => `<li>${api.res('ดี', 'ok')} ${E(t)}</li>`).join('')}${r.issues.map(t => `<li>${api.res('แก้', 'bad')} ${E(t)}</li>`).join('')}${!r.issues.length ? `<li>${api.res('ผ่าน', 'ok')} ลำดับนี้ปลอดภัยและได้ค่าที่เชื่อได้</li>` : ''}</ul></div>`;
}

/* ================= drawing ================= */
function box3(x, y, w, h, cls) {
  return `<polygon class="${cls}-top" points="${x},${y} ${x + w},${y} ${x + w + DX},${y + DY} ${x + DX},${y + DY}"/><polygon class="${cls}-side" points="${x + w},${y} ${x + w + DX},${y + DY} ${x + w + DX},${y + h + DY} ${x + w},${y + h}"/><rect class="${cls}-front" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
}
function psuSVG() {
  const {x, y, w, h} = PSU, R = (a, b, ww, hh, c, ex = '') => `<rect class="${c}" x="${a}" y="${b}" width="${ww}" height="${hh}" ${ex}/>`;
  let s = box3(x, y, w, h, 'x4-psu');
  for (let k = 0; k < 5; k++) s += `<line class="x4-vent" x1="${x + w + 7}" y1="${y + 30 + k * 24}" x2="${x + w + DX - 7}" y2="${y + 30 + k * 24 + DY * .7}"/>`;
  s += R(x + 12, y + 12, 176, 84, 'x4-win', 'rx="3"');
  s += `<text class="x4-chl" x="${x + 22}" y="${y + 32}">CH1</text><text class="x4-ost" id="x4pst" x="${x + 180}" y="${y + 32}" text-anchor="end">OFF</text>`;
  s += `<text class="x4-seg" id="x4pv" x="${x + 150}" y="${y + 58}" text-anchor="end">0.000</text><text class="x4-u" x="${x + 156}" y="${y + 58}">V</text>`;
  s += `<text class="x4-seg" id="x4pa" x="${x + 150}" y="${y + 86}" text-anchor="end">0.000</text><text class="x4-u" x="${x + 156}" y="${y + 86}">A</text>`;
  s += R(x + 7, y + 7, 186, 94, 'x4-hl', 'id="x4hpsu" rx="5"');
  s += `<text class="x4-brand" x="${x + 200}" y="${y + 24}">DC</text><text class="x4-brand" x="${x + 200}" y="${y + 38}">POWER</text><circle class="x4-led" id="x4led" cx="${x + 216}" cy="${y + 58}" r="5"/>` + R(x + 202, y + 68, 28, 20, 'x4-btn', 'rx="3"') + `<text class="x4-pl" x="${x + 216}" y="${y + 100}" text-anchor="middle">OUT 1</text>`;
  s += R(x + 8, y + 106, w - 16, 38, 'x4-ctl', 'rx="3"');
  s += R(x + 16, y + 112, 34, 24, 'x4-btn', 'rx="3"') + `<g id="x4dial"><circle class="x4-kb" cx="${x + 92}" cy="${y + 122}" r="14"/><line class="x4-kp" x1="${x + 92}" y1="${y + 122}" x2="${x + 92}" y2="${y + 110}"/></g>`;
  s += `<circle class="x4-pr" cx="${POST.r[0]}" cy="${POST.r[1]}" r="8"/><circle class="x4-pb" cx="${POST.b[0]}" cy="${POST.b[1]}" r="8"/><text class="x4-pl" x="${POST.r[0] + 14}" y="${y + 112}" text-anchor="middle">CH1</text>`;
  s += `<circle class="x4-pr" cx="${x + 208}" cy="${y + 122}" r="6"/><circle class="x4-pb" cx="${x + 226}" cy="${y + 122}" r="6"/>`;
  return s;
}
function dmmSVG() {
  const {x, y, w, h} = DMM, R = (a, b, ww, hh, c, ex = '') => `<rect class="${c}" x="${a}" y="${b}" width="${ww}" height="${hh}" ${ex}/>`;
  let s = box3(x, y, w, h, 'x4-dmm');
  s += R(x + 10, y + 10, 150, 44, 'x4-lcd', 'rx="3"') + `<text class="x4-dseg" id="x4dv" x="${x + 122}" y="${y + 42}" text-anchor="end">-----</text><text class="x4-du" x="${x + 126}" y="${y + 42}">VDC</text>`;
  s += `<text class="x4-dbr" x="${x + 12}" y="${y + 72}">DIGITAL MULTIMETER</text>`;
  for (let k = 0; k < 5; k++) s += R(x + 12 + k * 30, y + 60 + 16, 24, 7, 'x4-dkey', 'rx="2"');
  s += `<circle class="x4-jack r" cx="${JACK.r[0]}" cy="${JACK.r[1]}" r="8"/><circle class="x4-jack b" cx="${JACK.b[0]}" cy="${JACK.b[1]}" r="8"/><text class="x4-dl" x="${JACK.r[0] - 14}" y="${JACK.r[1] + 4}" text-anchor="end">HI</text><text class="x4-dl" x="${JACK.b[0] - 14}" y="${JACK.b[1] + 4}" text-anchor="end">LO</text>`;
  s += R(x + 5, y + 5, 160, 54, 'x4-hl', 'id="x4hdmm" rx="5"');
  return s;
}
function boardSVG() {
  const {x, y, w, dx, dy} = BRD, q = pts => pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
  let s = `<polygon class="x4-pcbe" points="${q([[x, y], [x + w, y], [x + w, y + 7], [x, y + 7]])}"/><polygon class="x4-pcbe2" points="${q([[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + dy + 7], [x + w, y + 7]])}"/>`;
  s += `<polygon class="x4-pcb" points="${q([[x, y], [x + w, y], [x + w + dx, y + dy], [x + dx, y + dy]])}"/>`;
  const quad = (u, v, du, dv) => q([bp(u, v), bp(u + du, v), bp(u + du, v + dv), bp(u, v + dv)]);
  s += `<polygon class="x4-ic" points="${quad(.12, .35, .22, .45)}"/><circle class="x4-pin1" cx="${bp(.15, .74)[0].toFixed(1)}" cy="${(bp(.15, .74)[1] - 1).toFixed(1)}" r="2"/>`;
  s += `<polygon class="x4-ic" points="${quad(.7, .1, .1, .22)}"/>`;
  for (let k = 0; k < 4; k++) s += `<polygon class="x4-cap" points="${quad(.42 + k * .05, .62, .03, .1)}"/>`;
  const pad = (p, id) => `<circle class="x4-pad" ${id ? `id="${id}"` : ''} cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5"/>`;
  s += pad(PAD.pin) + pad(PAD.gin) + pad(PAD.tp) + pad(PAD.tg);
  s += `<circle class="x4-bled" id="x4bled" cx="${bp(.86, .12)[0].toFixed(1)}" cy="${bp(.86, .12)[1].toFixed(1)}" r="4"/><circle class="x4-hot" id="x4hot" cx="${bp(.3, .55)[0].toFixed(1)}" cy="${bp(.3, .55)[1].toFixed(1)}" r="18"/>`;
  s += `<text class="x4-silk" x="${PAD.tp[0] - 4}" y="${PAD.tp[1] - 9}" text-anchor="middle">3V3</text><text class="x4-silk" x="${PAD.tg[0] + 6}" y="${PAD.tg[1] - 9}" text-anchor="middle">GND</text>`;
  s += `<polygon class="x4-hl" id="x4hbrd" points="${q([[x - 6, y + 10], [x + w + 6, y + 10], [x + w + dx + 6, y + dy - 6], [x + dx - 6, y + dy - 6]])}"/>`;
  return s;
}

/* ================= lesson ================= */
TDX.add({
  id: 'b2-4',
  title: 'สั่งแหล่งจ่ายและมิเตอร์ด้วย PyVISA',
  sub: 'แทนการหมุนปุ่มและอ่านจอเอง โปรแกรมส่งคำสั่งไปให้เครื่องวัด แล้วอ่านค่ากลับมาตัดสิน **ลำดับที่ปลอดภัยคือหัวใจของบทนี้**',
  cap: 'แหล่งจ่าย มิเตอร์ และบอร์ดเป็นของจำลอง ชื่อเครื่อง ค่าที่วัดได้ และกระแสของบอร์ดเป็นตัวอย่าง คำสั่งมาจากคู่มือ Keysight E36300 และ 34450A รุ่นอื่นเขียนต่างได้',
  alt: 'หน้าต่างโค้ด Python ส่งคำสั่งผ่านสาย USB ไปแหล่งจ่าย และผ่านสาย GPIB ไปมิเตอร์ที่วางซ้อนอยู่ แหล่งจ่ายต่อสายไฟไปบอร์ด และมิเตอร์ต่อสายวัดไปจุดทดสอบ 3V3',
  view: [1040, 610],
  css: `
#scene .x4-pan{fill:#1d2328;stroke:#0d1013}#scene .x4-ttl{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .x4-code{font:500 14px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x4-ln{font:500 12px var(--mono);fill:#5f6b76!important}
#scene .x4-cm{fill:#9fe3b5}#scene .x4-str{fill:#f4c64e}#scene .x4-kw{fill:#8fb8ff}
#scene .x4-hlbar{fill:#f4c64e;fill-opacity:.2;stroke:#f4c64e;stroke-opacity:.7;stroke-width:1.2}
#scene .x4-io{font:500 14px var(--mono);fill:#d7dde2!important;white-space:pre}
#scene .x4-io.s{fill:#f4c64e!important}#scene .x4-io.r{fill:#9fe3b5!important}#scene .x4-io.n{fill:#8d99a6!important}#scene .x4-io.e{fill:#ff8a8a!important}
#scene .x4-cur{fill:#e8ecef}
#scene .x4-usb{fill:none;stroke:#2b2f36;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
#scene .x4-gpib{fill:none;stroke:#59606b;stroke-width:10;stroke-linecap:round;stroke-linejoin:round}
#scene .x4-plug{fill:#8a929c;stroke:#3a3f45}
#scene .x4-cl{font:600 12px var(--mono);fill:var(--ink2)}
#scene .x4-pk rect{stroke-width:1.6}#scene .x4-pk text{font:600 13px var(--mono)}
#scene .x4-pk.s rect{fill:#fff6d6;stroke:#c48a00}#scene .x4-pk.s text{fill:#5a3e00!important}
#scene .x4-pk.r rect{fill:#e2f6ea;stroke:#1d9a57}#scene .x4-pk.r text{fill:#0f5a31!important}
#scene .x4-psu-top{fill:#eeece6;stroke:#6d6a62}#scene .x4-psu-side{fill:#c9c5bb;stroke:#6d6a62}#scene .x4-psu-front{fill:#e2dfd7;stroke:#6d6a62;stroke-width:1.4}
#scene .x4-dmm-top{fill:#5b6068;stroke:#2a2d31}#scene .x4-dmm-side{fill:#41454b;stroke:#2a2d31}#scene .x4-dmm-front{fill:#4c5158;stroke:#2a2d31;stroke-width:1.4}
#scene .x4-vent{stroke:#8f8a7e;stroke-width:2}
#scene .x4-win{fill:#121a16;stroke:#555}#scene .x4-ctl{fill:#b5b9bf;stroke:#777}
#scene text.x4-seg{font:700 25px var(--mono);fill:#7cf0a8}#scene text.x4-u{font:700 15px var(--mono);fill:#5fbf86}
#scene text.x4-chl{font:700 12.5px var(--mono);fill:#9fd8b8}
#scene text.x4-ost{font:700 12.5px var(--mono);fill:#6b7d73}#scene text.x4-ost.on{fill:#ffd23a}#scene text.x4-ost.cc{fill:#ff7a6a}
#scene text.x4-brand{font:700 11px var(--mono);fill:#3a3a3a}#scene text.x4-pl{font:600 11px var(--mono);fill:#1f2328}
#scene .x4-btn{fill:#f4f3ef;stroke:#7d7d7d;stroke-width:1.2}#scene .x4-led{fill:#4a4a3a;stroke:#333}#scene .x4-led.on{fill:#3ddc84}
#scene .x4-kb{fill:#f4f3ef;stroke:#7d7d7d;stroke-width:1.4}#scene .x4-kp{stroke:#333;stroke-width:3;stroke-linecap:round}
#scene .x4-pr{fill:#d23a3a;stroke:#5a1010}#scene .x4-pb{fill:#222;stroke:#000}
#scene .x4-lcd{fill:#d7e4d8;stroke:#22262a}#scene text.x4-dseg{font:700 25px var(--mono);fill:#1b2a20}#scene text.x4-dseg.ov{fill:#b3261e}#scene text.x4-du{font:700 13px var(--mono);fill:#1b2a20}
#scene text.x4-dbr{font:700 10.5px var(--mono);fill:#d8dce0}#scene .x4-dkey{fill:#8c9299}
#scene .x4-jack{stroke-width:2.4;fill:#15171a}#scene .x4-jack.r{stroke:#d23a3a}#scene .x4-jack.b{stroke:#0a0a0a;fill:#2a2a2a}
#scene text.x4-dl{font:700 11px var(--mono);fill:#e8e8e8}
#scene .x4-lead{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}#scene .x4-lead.r{stroke:#d23a3a}#scene .x4-lead.b{stroke:#1a1a1a}
#scene .x4-probe{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:.92}#scene .x4-probe.r{stroke:#e0524a}#scene .x4-probe.b{stroke:#33373c}
#scene .x4-pcb{fill:#1f6b3a;stroke:#124a26}#scene .x4-pcbe{fill:#165a2f}#scene .x4-pcbe2{fill:#124a26}
#scene .x4-ic{fill:#202124;stroke:#000}#scene .x4-pin1{fill:#d9d9d9}#scene .x4-cap{fill:#b08458;stroke:#6b4d2e}
#scene .x4-pad{fill:#d9b44a;stroke:#8a6a10}#scene .x4-silk{font:700 11px var(--mono);fill:#f2f2f2!important}
#scene .x4-bled{fill:#2f4a37}#scene .x4-bled.on{fill:#5fe08f}
#scene .x4-hot{fill:#ff5a3a;opacity:0;transition:opacity .3s}#scene .x4-hot.on{opacity:.55}
#scene .x4-dot.r{fill:#ffd23a;stroke:#8a6200}#scene .x4-dot.b{fill:#ffd23a;stroke:#8a6200}
#scene .x4-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x4-hl.on{opacity:1}
#scene .x4-dpan{fill:var(--soft);stroke:var(--line)}
#scene .x4-dt{font:600 12.5px var(--sans);fill:var(--ink2)}#scene .x4-dtb{font:600 13px var(--sans);fill:var(--ink)}
#scene .x4-ch rect,#scene .x4-cb rect,#scene .x4-np rect,#scene .x4-sb rect,#scene .x4-lane rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6;transition:fill .2s,stroke .2s}
#scene .x4-ch text,#scene .x4-cb text,#scene .x4-np text,#scene .x4-sb text,#scene .x4-lane text{font:600 12.5px var(--mono);fill:var(--ink2)}
#scene .x4-ch.on rect,#scene .x4-cb.on rect,#scene .x4-np.on rect,#scene .x4-sb.on rect,#scene .x4-lane.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x4-ch.on text,#scene .x4-cb.on text,#scene .x4-np.on text,#scene .x4-sb.on text,#scene .x4-lane.on text{fill:var(--ink)}
#scene .x4-ar{stroke:var(--ink2);stroke-width:1.6}
#scene .x4-tbar{fill:var(--blue);opacity:.75}#scene .x4-tbar.bad{fill:var(--r)}#scene .x4-tbg{fill:var(--pan);stroke:var(--line)}
#scene .x4-strip{fill:#1d2328}#scene .x4-fstr{font:600 15px var(--mono);fill:#f4c64e!important}
#scene .x4-fnum{font:700 18px var(--mono);fill:var(--g)}#scene .x4-fnum.bad{fill:var(--r)}
#scene .nm{font:600 13.5px var(--sans)}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
.x4-in{padding:12px 16px 8px}.x4-in input{width:100%;height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x4-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px 4px;font:500 14px var(--mono)}
.x4-row input{width:96px;height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.x4-bad{color:var(--r)}
.x4-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button code{font-size:12.5px;background:none}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  draw(api) {
    let s = '';
    /* panels */
    s += `<rect class="x4-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 40}" rx="6"/><text class="x4-ttl" id="x4ctitle" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect class="x4-hlbar" id="x4hlbar" x="${CP.x + 4}" y="0" width="${CP.w - 8}" height="${CP.lh}" style="opacity:0"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x4-ln" id="x4n${i}" x="${CP.x + 26}" y="${CP.y + 34 + i * CP.lh}" text-anchor="end"></text><text class="x4-code" id="x4c${i}" x="${CP.x + 34}" y="${CP.y + 34 + i * CP.lh}"></text>`;
    s += `<rect class="x4-pan" x="${IO.x}" y="${IO.y}" width="${IO.w}" height="${IO.n * IO.lh + 36}" rx="6"/><text class="x4-ttl" x="${IO.x + 12}" y="${IO.y + 18}">ข้อความบนสาย   &gt;&gt; ส่งไป   &lt;&lt; ตอบกลับ</text>`;
    for (let i = 0; i < IO.n; i++) s += `<text class="x4-io" id="x4o${i}" x="${IO.x + 12}" y="${IO.y + 40 + i * IO.lh}"></text>`;
    s += `<rect class="x4-cur" id="x4cur" x="${IO.x + 12}" y="${IO.y + 27}" width="8" height="16"/><rect class="x4-hl" id="x4hio" x="${IO.x - 3}" y="${IO.y - 3}" width="${IO.w + 6}" height="${IO.n * IO.lh + 42}" rx="8"/>`;
    /* cables from the PC */
    s += `<path class="x4-gpib" d="${dpath(CAB_GPIB)}"/><rect class="x4-plug" x="500" y="290" width="22" height="20" rx="2"/><text class="x4-cl" x="600" y="266">GPIB</text><path class="x4-hl" id="x4hcg" d="${dpath(CAB_GPIB)}"/>`;
    s += `<path class="x4-usb" d="${dpath(CAB_USB)}"/><rect class="x4-plug" x="500" y="323" width="16" height="14" rx="2"/><text class="x4-cl" x="600" y="384">USB</text><path class="x4-hl" id="x4hcu" d="${dpath(CAB_USB)}"/>`;
    /* instruments: PSU with the DMM sitting on top */
    s += psuSVG() + dmmSVG();
    s += `<text class="nm" x="${PSU.x - 8}" y="${PSU.y + 118}" text-anchor="end">แหล่งจ่าย psu</text><text class="nm" x="${DMM.x - 12}" y="${DMM.y + 62}" text-anchor="end">มิเตอร์ dmm</text>`;
    /* board and leads */
    s += boardSVG();
    s += `<path class="x4-lead r" d="${dpath(LEAD_R)}"/><path class="x4-lead b" d="${dpath(LEAD_B)}"/><path class="x4-hl" id="x4hlead" d="${dpath(LEAD_R)}"/>`;
    s += `<path class="x4-probe r" d="${dpath(PRB_R)}"/><path class="x4-probe b" d="${dpath(PRB_B)}"/><path class="x4-hl" id="x4hprb" d="${dpath(PRB_R)}"/>`;
    for (let j = 0; j < 4; j++) s += `<circle class="x4-dot r" id="x4ir${j}" r="4.5" style="opacity:0"/><circle class="x4-dot b" id="x4ib${j}" r="4.5" style="opacity:0"/>`;
    s += `<text class="nm" x="${BRD.x}" y="${BRD.y + 30}">บอร์ด (ตัวอย่าง)</text>`;
    /* top-right diagrams */
    s += `<rect class="x4-dpan" x="516" y="10" width="514" height="208" rx="6"/>`;
    // d0 chain + name
    let d = '';
    const CH = [['x4ch0', 'Python', 530, 64], ['x4ch1', 'pyvisa', 614, 64], ['x4ch2', 'VISA', 698, 64]];
    CH.forEach(([id, t, x, w]) => { d += `<g class="x4-ch" id="${id}"><rect x="${x}" y="46" width="${w}" height="34" rx="6"/><text x="${x + w / 2}" y="68" text-anchor="middle">${t}</text></g>`; });
    d += `<line class="x4-ar" x1="594" y1="63" x2="612" y2="63"/><line class="x4-ar" x1="678" y1="63" x2="696" y2="63"/><line class="x4-ar" x1="762" y1="63" x2="780" y2="63"/>`;
    ['USB', 'TCPIP', 'GPIB', 'ASRL'].forEach((t, j) => { d += `<g class="x4-cb" id="x4cb-${t}"><rect x="${782 + (j % 2) * 70}" y="${30 + Math.floor(j / 2) * 34}" width="64" height="28" rx="6"/><text x="${814 + (j % 2) * 70}" y="${49 + Math.floor(j / 2) * 34}" text-anchor="middle">${t === 'TCPIP' ? 'LAN' : t === 'ASRL' ? 'serial' : t}</text></g>`; });
    d += `<g class="x4-ch" id="x4ch3"><rect x="924" y="30" width="96" height="62" rx="6"/><text x="972" y="56" text-anchor="middle">เครื่องวัด</text><text x="972" y="76" text-anchor="middle">SCPI</text></g><g class="x4-ch" id="x4ch4"><rect x="0" y="0" width="0" height="0"/></g>`;
    d += `<text class="x4-dt" x="530" y="30">ทางเดินของคำสั่ง</text><text class="x4-dt" x="530" y="104">NI-VISA หรือ Keysight IO Libraries ให้บิตตรงกับ Python หรือใช้ pyvisa-py</text>`;
    const NP = [['USB', 'ชนิดสาย'], ['0x1234', 'รหัสผู้ผลิต'], ['125', 'รหัสรุ่น'], ['A22-5', 'เลขเครื่อง'], ['INSTR', 'เครื่องวัด']];
    let nx = 530;
    NP.forEach(([t, lab], j) => { const w = 26 + t.length * 9; d += `<g class="x4-np" id="x4np${j}"><rect x="${nx}" y="132" width="${w}" height="30" rx="5"/><text x="${nx + w / 2}" y="152" text-anchor="middle">${t}</text></g><text class="x4-dt" x="${nx + w / 2}" y="180" text-anchor="middle">${lab}</text>`; if (j < 4) d += `<text class="x4-dtb" x="${nx + w + 8}" y="152" text-anchor="middle">::</text>`; nx += w + 16; });
    d += `<text class="x4-dt" x="530" y="124">ชื่อเครื่องแบบ USB (ตัวอย่างจากเอกสาร pyvisa)</text><text class="x4-dt" x="530" y="206">ชื่อจริงของเครื่องบนโต๊ะดูจาก rm.list_resources()</text><rect class="x4-hl" id="x4hname" x="522" y="114" width="500" height="98" rx="8"/>`;
    s += `<g id="x4d0">${d}</g>`;
    // d1 lanes + timeout
    d = `<text class="x4-dt" x="530" y="30">สามวิธีคุยกับเครื่อง</text>`;
    [['x4lw', 'write()', 'ส่งคำสั่ง ไม่รอคำตอบ'], ['x4lr', 'read()', 'อ่านคำตอบที่เครื่องเตรียมไว้'], ['x4lq', 'query()', 'write แล้ว read ต่อทันที ใช้กับคำสั่งที่ลงท้ายด้วย ?']].forEach(([id, t, w], j) => { d += `<g class="x4-lane" id="${id}"><rect x="530" y="${40 + j * 36}" width="96" height="28" rx="6"/><text x="578" y="${59 + j * 36}" text-anchor="middle">${t}</text></g><text class="x4-dtb" x="640" y="${59 + j * 36}">${w}</text>`; });
    d += `<rect class="x4-tbg" x="530" y="160" width="440" height="18" rx="4"/><rect class="x4-tbar" id="x4tbar" x="530" y="160" width="0" height="18" rx="4"/><text class="x4-dt" x="976" y="174">5 s</text><text class="x4-dt" id="x4tlab" x="530" y="200"></text><rect class="x4-hl" id="x4hd1" x="522" y="150" width="500" height="62" rx="8"/>`;
    s += `<g id="x4d1" style="display:none">${d}</g>`;
    // d2 six steps
    d = `<text class="x4-dt" x="530" y="30">ลำดับจ่ายไฟแล้ววัด</text>`;
    [['ตั้งแรงดัน', 'VOLT'], ['ตั้งขีดจำกัด', 'CURR'], ['เปิดไฟ', 'OUTP ON'], ['รอให้นิ่ง', 'sleep'], ['วัด', 'MEAS'], ['ปิดไฟ', 'OUTP OFF']].forEach(([t, c], j) => { const x = 530 + j * 83; d += `<g class="x4-sb" id="x4sb${j}"><rect x="${x}" y="44" width="76" height="62" rx="8"/><text x="${x + 38}" y="66" text-anchor="middle" style="font-family:var(--sans)">${t}</text><text x="${x + 38}" y="92" text-anchor="middle">${c}</text></g>`; if (j < 5) d += `<line class="x4-ar" x1="${x + 77}" y1="75" x2="${x + 82}" y2="75"/>`; });
    d += `<text class="x4-dtb" x="530" y="136">ตั้งขีดจำกัดกระแสก่อนเปิดไฟเสมอ</text><text class="x4-dt" x="530" y="160">OUTP OFF อยู่ใน finally ถ้ามี error กลางทาง ก็ยังปิดไฟ</text><text class="x4-dt" x="530" y="184">*OPC? ตอบ 1 เมื่อคำสั่งก่อนหน้าเสร็จ แล้ว sleep(0.5) รอให้รางนิ่ง</text>`;
    s += `<g id="x4d2" style="display:none">${d}</g>`;
    // d3 float
    d = `<text class="x4-dt" x="530" y="30">คำตอบเป็นข้อความ ต้องแปลงเป็นตัวเลขก่อนเทียบ</text><rect class="x4-strip" x="530" y="44" width="200" height="40" rx="5"/><text class="x4-fstr" id="x4fs" x="544" y="70"></text>`;
    d += `<line class="x4-ar" id="x4farr" x1="740" y1="64" x2="800" y2="64"/><text class="x4-dt" x="770" y="56" text-anchor="middle">float()</text><text class="x4-fnum" id="x4fr" x="812" y="71"></text>`;
    d += `<text class="x4-dt" x="530" y="112">ข้อความ (string)</text><text class="x4-dt" x="812" y="112">ตัวเลข V</text><text class="x4-dtb" x="530" y="150">+9.9E+37 หรือ -9.9E+37 = เกินช่วงวัด ไม่ใช่ค่าจริง</text><text class="x4-dt" x="530" y="176">ดักไว้ก่อนเทียบเกณฑ์ ไม่งั้นโปรแกรมจะถือว่าเป็นค่าที่วัดได้</text><rect class="x4-hl" id="x4hd3" x="522" y="36" width="500" height="88" rx="8"/>`;
    s += `<g id="x4d3" style="display:none">${d}</g>`;
    /* packets */
    s += `<g class="x4-pk s" id="x4pk" style="opacity:0"><rect height="26" rx="6"/><text x="10" y="18"></text></g><g class="x4-pk r" id="x4rp" style="opacity:0"><rect height="26" rx="6"/><text x="10" y="18"></text></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hp(api, []); M.q = []; M.cur = null;
    Object.assign(B, k === 2 ? {v: 0, lim: 0, on: false, dmm: '', short: false} : k === 3 ? {v: 3.3, lim: .5, on: true, dmm: '', short: false} : {v: 0, lim: 0, on: false, dmm: '', short: false});
    codeSet(api, CODES[k], TITLES[k]); ioSet(api, []); diag(api, k);
    api.qa('.x4-pk').forEach(g => { g.style.opacity = 0; });
    lit(api, '.x4-ch', []); lit(api, '.x4-cb', []); lit(api, '.x4-np', []); lit(api, '.x4-sb', []); lit(api, '.x4-lane', []);
    const tb = api.q('#x4tbar'); if (tb) tb.setAttribute('width', 0); const tl = api.q('#x4tlab'); if (tl) tl.textContent = '';
    if (k === 3) fsShow(api, '+1.86850000E-03');
    benchRender(api); frame(api, 0); bLog(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    do { await loopStep(api); bLog(api); } while (talking() || M.q.length);
    hl(api, []); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x4hpsu', 'x4hdmm', 'x4hbrd']); chipAt(api, 530, 236, 'โต๊ะเดียวกับในบทเรียน แต่สภาพบอร์ดสุ่มทุกรอบ'); }
      if (i === 1) { hp(api, []); chipAt(api, 530, 236, 'กดบล็อกในการ์ดเพื่อเรียงโค้ดของเราเอง'); }
      if (i === 2) { hp(api, ['x4hlead']); chipAt(api, 530, 236, 'ลองสลับ CURR กับ OUTP ON แล้วรันจนเจอบอร์ดลัด', 'may'); }
      if (i === 3) { hp(api, []); chipAt(api, 530, 236, 'ลองปิด finally แล้วรันจนเจอมิเตอร์ไม่ตอบ', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  steps: [
    {t: 'ทางเดินของคำสั่งและชื่อเครื่อง',
      say: ['เวลาเขียนโปรแกรมคุมเครื่องวัด โปรแกรม Python ไม่ได้คุยกับสายเองโดยตรง แต่ส่งข้อความผ่านไลบรารีชื่อ pyvisa ดูกล่องด้านขวาบนที่สว่างไล่จาก Python ไปทีละขั้น',
        'pyvisa ส่งต่อให้ไลบรารี VISA ที่ต้องติดตั้งไว้ในเครื่อง เช่น NI-VISA หรือ Keysight IO Libraries ซึ่งต้องเป็นรุ่นที่บิตตรงกับ Python หรือจะใช้ pyvisa-py ที่เขียนด้วย Python ล้วนก็ได้',
        'จาก VISA ข้อความจะออกไปทางสาย USB LAN GPIB หรือ serial ก็ได้ และเขียนโค้ดแบบเดียวกันหมด บนโต๊ะนี้แหล่งจ่ายต่อด้วยสาย USB ส่วนมิเตอร์ต่อด้วยสาย GPIB เส้นหนาสีเทา',
        'ก่อนเปิดเครื่อง ให้สั่ง rm.list_resources() เพื่อดูชื่อเครื่องที่ต่ออยู่จริง ดูผลในหน้าต่างข้อความด้านล่างซ้ายที่มีชื่อสองชื่อ',
        'ชื่อเครื่องแบบ USB มีห้าส่วน คั่นด้วยโคลอนสองตัว คือชนิดสาย รหัสผู้ผลิต รหัสรุ่น เลขเครื่อง และคำว่า INSTR ส่วนแบบ GPIB อย่าง GPIB0 14 มีเลข 14 เป็นที่อยู่บนบัส',
        'พอเปิดได้แล้ว ให้ถาม *IDN? เพื่อยืนยันว่าเป็นเครื่องที่ตั้งใจ ดูคำตอบที่วิ่งกลับมาบอกผู้ผลิต รุ่น เลขเครื่อง และเวอร์ชัน',
        'จำไว้ว่าชื่อเครื่องจริงต้องคัดลอกจาก list_resources() และเช็ก *IDN? ก่อนรันทุกครั้ง ถ้าไม่ตรงใบงานให้ถามพี่ที่หน้างาน'],
      p: 'โปรแกรมใช้ `pyvisa` ส่งข้อความผ่าน `VISA` ไปถึงเครื่องวัด สายจะเป็น USB, LAN, GPIB หรือ serial ก็ **เขียนโค้ดแบบเดียวกัน** ชื่อเครื่อง (resource name) ดูจาก `rm.list_resources()` แล้วยืนยันด้วย `*IDN?`',
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายตั้งโต๊ะ ตัวที่โปรแกรมสั่ง `VOLT` และ `CURR` แทนการหมุนปุ่ม'}],
      kv: [['USB', '`USB::0x1234::125::A22-5::INSTR`'], ['LAN', '`TCPIP::dev.company.com::INSTR`'], ['GPIB', '`GPIB::1::0::INSTR` เลข 1 คือที่อยู่บนบัส'], ['serial', '`ASRL1::INSTR` พอร์ต COM1']],
      mis: ['เขียนชื่อเครื่องตายตัวในโค้ด ย้ายสถานีแล้วหาเครื่องไม่เจอ ควรเก็บไว้ในไฟล์ตั้งค่า', 'ก่อนรันจริง เช็ก `list_resources()` `*IDN?` และ `SYST:ERR?` ถ้าไม่ตรงใบงาน **ถามพี่ที่หน้างาน**'],
      q: {q: 'ชื่อ `GPIB0::14::INSTR` เลข 14 คืออะไร', o: ['เลขเครื่อง (serial number)', 'ที่อยู่ของเครื่องบนบัส GPIB', 'เวลา timeout'], a: 1, w: 'ในชื่อแบบ GPIB เลขที่ตามมาคือที่อยู่บนบัส'}},
    {t: 'write, read, query และ timeout',
      say: ['ก่อนส่งอะไร ให้ตั้ง timeout ไว้ก่อน timeout ของ pyvisa มีหน่วยเป็นมิลลิวินาที ตั้ง 5000 จึงแปลว่ารอได้นานสุด 5 วินาที ดูแถบสีน้ำเงินด้านขวาบนที่เดินไปจนถึง 5 วินาที',
        'write() คือส่งคำสั่งออกไปแล้วโปรแกรมไปต่อทันที ไม่รอคำตอบ ดูข้อความ *IDN? ที่วิ่งไปถึงแหล่งจ่าย แต่ไม่มีอะไรวิ่งกลับมา เพราะคำตอบรออยู่ในเครื่อง',
        'read() คือไปอ่านคำตอบที่เครื่องเตรียมไว้ ดูคำตอบสีเขียวที่เพิ่งวิ่งกลับมาตอนเราสั่ง read',
        'query() คือ write แล้ว read ต่อทันทีในคำสั่งเดียว เราจึงใช้ query กับคำสั่งที่ลงท้ายด้วยเครื่องหมายคำถาม',
        'ถ้า read_termination ไม่ตรงกับที่คู่มือเครื่องกำหนด คำตอบมาถึงแล้วแต่ pyvisa ไม่เจอตัวจบข้อความ มันจึงรอต่อจนหมด 5 วินาที แล้วโยน VisaIOError ดูแถบที่กลายเป็นสีแดงและข้อความ error ด้านล่าง',
        'จำไว้ว่า timeout เป็นมิลลิวินาที ถ้าพิมพ์ 5 เพราะคิดว่าเป็นวินาที โปรแกรมจะรอแค่ 5 มิลลิวินาทีเท่านั้น'],
      p: '`write()` ส่งคำสั่งไม่รอคำตอบ `read()` อ่านคำตอบที่เครื่องเตรียมไว้ `query()` คือ write แล้ว read ต่อทันที `timeout` ตั้งเป็น **มิลลิวินาที** และถ้า `read_termination` ไม่ตรงคู่มือ จะรอจนหมดเวลาแล้วได้ `VisaIOError`',
      photos: [{f: 'bench_psu.jpg', t: 'คำถาม `*IDN?` ทำให้รู้ว่าเครื่องตรงหน้าเป็นยี่ห้อและรุ่นอะไร ก่อนจะส่งคำสั่งที่ทำให้ไฟออก'}],
      kv: [['`write()`', 'ส่งคำสั่ง ไม่รอคำตอบ'], ['`read()`', 'อ่านคำตอบที่เครื่องเตรียมไว้'], ['`query()`', 'write แล้ว read ต่อทันที ใช้กับคำสั่งที่ลงท้ายด้วย `?`'], ['`timeout`', 'มิลลิวินาที เช่น `5000` = 5 วินาที']],
      mis: ['`read_termination` ไม่ตรงกับคู่มือ เครื่องไม่ตอบจน **timeout** (`VisaIOError`)'],
      q: {q: 'ตั้ง `psu.timeout = 5` หมายความว่าอะไร', o: ['รอได้นาน 5 วินาที', 'รอได้นาน 5 มิลลิวินาที', 'ลองใหม่ 5 ครั้ง'], a: 1, w: 'timeout ของ pyvisa เป็นมิลลิวินาที 5 วินาทีต้องใส่ 5000'}},
    {t: 'จ่ายไฟ 3.3 V แล้ววัด ทีละขั้น',
      say: ['ตอนนี้เราจะจ่ายไฟ 3.3 โวลต์ให้บอร์ดแล้ววัดด้วยมิเตอร์ เริ่มจาก *RST เพื่อให้เครื่องกลับค่าเริ่มต้นและทุกช่องปิดไฟ',
        'ขั้นที่หนึ่งตั้งแรงดัน 3.3 โวลต์ที่ช่อง 1 ดูตัวเลขบนจอแหล่งจ่ายที่เปลี่ยนเป็น 3.300 แต่ไฟยังไม่ออกเพราะยังขึ้น OFF',
        'ขั้นที่สองตั้งขีดจำกัดกระแส 0.5 แอมป์ ต้องทำก่อนเปิดไฟเสมอ เพราะถ้าบอร์ดลัด กระแสจะถูกจำกัดไว้ไม่ให้พุ่ง',
        'ขั้นที่สามเปิดไฟ ดูจุดสีเหลืองที่วิ่งไปตามสายสีแดงเข้าบอร์ดแล้วกลับทางสายสีดำ ไฟบนบอร์ดติด จากนั้นถาม *OPC? และได้เลข 1 เมื่อคำสั่งก่อนหน้าเสร็จ',
        'ขั้นที่สี่รอ time.sleep 0.5 วินาที เพื่อให้แรงดันบนรางนิ่งก่อนวัด',
        'ขั้นที่ห้าวัดแรงดันด้วยมิเตอร์ผ่านสาย GPIB ดูจอมิเตอร์ที่ขึ้น 3.302 จากนั้นถามกระแสที่แหล่งจ่ายวัดเอง และอ่าน SYST:ERR? ซึ่งได้บวกศูนย์ แปลว่าไม่มีคำสั่งผิด',
        'ขั้นที่หกปิดไฟ บรรทัดนี้อยู่ใน finally ถึงโปรแกรมจะเจอ error กลางทาง Python ก็ยังมาทำบรรทัดนี้ บอร์ดจึงไม่มีไฟค้างบนโต๊ะ ดูจุดสีเหลืองที่หยุดวิ่ง',
        'จำไว้ว่าต้องตั้งขีดจำกัดกระแสก่อนเปิดไฟ และใส่คำสั่งปิดไฟไว้ใน finally ทุกครั้ง'],
      p: 'ลำดับคือ **ตั้งแรงดัน ตั้งขีดจำกัดกระแส แล้วค่อยเปิดไฟ** จากนั้นรอให้นิ่ง วัด อ่าน `SYST:ERR?` และ **ปิดไฟใน `finally`** เพื่อให้ปิดแม้มี error กลางทาง',
      photos: [{f: 'bench_psu.jpg', t: 'ขั้วบวกสีแดงและขั้วลบสีดำด้านล่าง คือทางที่ไฟออกไปบอร์ดหลังโปรแกรมสั่ง `OUTP ON`'}, {f: 'dmm.jpg', t: 'มิเตอร์วัดแรงดันใช้ช่อง COM กับช่อง V มิเตอร์ตั้งโต๊ะที่โปรแกรมสั่ง `MEAS:VOLT:DC?` ก็วัดแบบเดียวกัน'}],
      kv: [['`*RST`', 'กลับสู่ค่าเริ่มต้นตอนเปิดเครื่อง **ไม่ล้างคิว error**'], ['`*OPC?`', 'ตอบ `1` เมื่อคำสั่งก่อนหน้าทำเสร็จ'], ['`SYST:ERR?`', 'อ่าน error ทีละตัว ไม่มีแล้วตอบ `+0,"No error"`'], ['`finally`', 'ทำเสมอ แม้มี error กลางทาง จึงใส่ `OUTP OFF` ไว้ที่นี่']],
      mis: ['เปิดไฟก่อนตั้งขีดจำกัดกระแส ถ้าบอร์ดลัด กระแสจะพุ่ง', 'ไม่ใส่ `OUTP OFF` ไว้ใน `finally` ถ้าโปรแกรมพังกลางทาง บอร์ดยังมีไฟค้างอยู่บนโต๊ะ'],
      q: {q: 'ทำไม `OUTP OFF` ต้องอยู่ใน `finally`', o: ['เพราะทำงานเร็วกว่า', 'เพราะถ้ามี error กลางทางก็ยังได้ปิดไฟ', 'เพราะ pyvisa บังคับ'], a: 1, w: 'finally ทำงานเสมอแม้โปรแกรมเจอ error บอร์ดจึงไม่มีไฟค้าง'}},
    {t: 'แปลงคำตอบด้วย float() และดักค่าเกินช่วง',
      say: ['เครื่องวัดตอบกลับมาเป็นข้อความ ไม่ใช่ตัวเลข ดูคำตอบที่วิ่งกลับมาจากมิเตอร์ ซึ่งเขียนแบบวิทยาศาสตร์ คือ บวก 1.8685 คูณสิบยกกำลังลบสาม',
        'ถ้าพิมพ์ด้วย repr จะเห็นว่ามันอยู่ในเครื่องหมายคำพูด แปลว่าเป็นข้อความ ถ้าเอาไปเทียบกับตัวเลขตรง ๆ Python จะขึ้น error',
        'เราจึงต้องแปลงด้วย float ก่อนเสมอ ดูลูกศรด้านขวาบนที่แปลงข้อความเป็นตัวเลข 0.0018685 โวลต์',
        'แต่ถ้าแรงดันเกินช่วงวัด มิเตอร์ Keysight จะตอบ บวกหรือลบ 9.9 คูณสิบยกกำลัง 37 ดูคำตอบตัวเลขก้อนใหญ่ที่วิ่งกลับมาตามสาย GPIB',
        'ตัวเลขนี้ไม่ใช่ค่าจริง เราต้องดักไว้ก่อนเทียบเกณฑ์ ไม่งั้นโปรแกรมจะถือว่าเป็นค่าที่วัดได้',
        'เมื่อแปลงแล้วและไม่เกินช่วง ค่อยเทียบกับเกณฑ์ ในตัวอย่างนี้ 3.302 อยู่ระหว่าง 3.2 ถึง 3.4 โวลต์ จึงผ่าน',
        'จำไว้ว่าต้องแปลงด้วย float ก่อน แล้วดักค่าเกินช่วงวัด จากนั้นค่อยเทียบเกณฑ์'],
      p: 'เครื่องตอบเป็น **ข้อความ** ต้องใช้ `float()` แปลงก่อนเทียบกับเกณฑ์ ถ้าเกินช่วงวัด มิเตอร์ Keysight ตอบ `±9.9E+37` ต้องดักไว้ ไม่งั้นโปรแกรมจะถือว่าเป็นค่าจริง',
      photos: [{f: 'dmm.jpg', t: 'มิเตอร์แบบมือถือที่มีช่อง RS232C (USB) ก็ส่งค่าที่วัดให้คอมพิวเตอร์ได้ และค่าที่ได้ก็ต้องแปลงเป็นตัวเลขก่อนเทียบเกณฑ์เหมือนกัน'}],
      kv: [['คำตอบ', 'ข้อความ เช่น `\'+1.86850000E-03\'`'], ['`float()`', 'แปลงเป็นตัวเลข `0.0018685`'], ['`±9.9E+37`', 'เกินช่วงวัด ไม่ใช่ค่าจริง'], ['เกณฑ์', 'เทียบหลังแปลงและดักเกินช่วงแล้ว (ตัวเลขเกณฑ์ในบทนี้เป็นตัวอย่าง)']],
      mis: ['เอาข้อความจากเครื่องไปเทียบเกณฑ์ตรง ๆ โดยไม่ `float()` ก่อน', 'ไม่ดัก `9.9E+37` โปรแกรมเลยบันทึกค่าเกินช่วงเหมือนเป็นค่าที่วัดได้'],
      q: {q: 'มิเตอร์ตอบ `+9.9E+37` ควรทำอย่างไร', o: ['บันทึกเป็นค่าที่วัดได้', 'ถือว่าเกินช่วงวัด แล้วแจ้งว่าวัดไม่ได้', 'แปลงด้วย int() แทน'], a: 1, w: '±9.9E+37 คือรหัสเกินช่วงวัดของมิเตอร์ Keysight ไม่ใช่แรงดันจริง'}}],
  lab: {
    name: 'เรียงโค้ดแล้วรัน', run: 'รันโปรแกรม',
    photos: [{f: 'bench_psu.jpg', t: 'ถ้าโปรแกรมพังโดยไม่มี finally ไฟ CV ของเครื่องจริงยังติดค้าง และบอร์ดยังมีไฟอยู่บนโต๊ะ'}, {f: 'dmm.jpg', t: 'มิเตอร์วัดแรงดันที่จุดทดสอบ ค่าที่ได้ต้องแปลงด้วย float() ก่อนเทียบเกณฑ์'}],
    say: ['ในห้องทดลองนี้ เราเรียงโค้ดจ่ายไฟแล้ววัดด้วยตัวเอง แล้วรันบนโต๊ะจำลองที่สภาพบอร์ดถูกสุ่มทุกรอบ',
      'กดบล็อกในการ์ดเพื่อต่อบรรทัดเข้าไปในโปรแกรม แล้วเลือกว่าจะมี finally สำหรับปิดไฟหรือไม่ จากนั้นกดรันโปรแกรม',
      'ลองสลับให้เปิดไฟก่อนตั้งขีดจำกัดกระแส แล้วรันจนเจอบอร์ดลัด ดูว่ากระแสบนจอแหล่งจ่ายเป็นอย่างไร',
      'ลองเอา finally ออก แล้วรันจนเจอมิเตอร์ไม่ตอบกลางทาง ดูว่าไฟบนบอร์ดยังติดค้างหรือไม่ และอ่านผลด้านขวา'],
    enter(api) {
      api.chip(null); hp(api, []); M.q = []; M.cur = null;
      Object.assign(B, {v: 0, lim: 0, on: false, dmm: '', short: false}); LB.res = null; LB.busy = false;
      codeSet(api, labLines(), 'PC: my_test.py'); ioSet(api, []); diag(api, 2); lit(api, '.x4-sb', []);
      benchRender(api); frame(api, 0);
      api.cardB('สภาพที่อาจสุ่มได้', 'ตัวอย่าง', `<div class="mes"><table><tbody>${SCEN.map(s => `<tr><td>${s.id}</td><td>${E(s.t)}</td></tr>`).join('')}</tbody></table></div>`);
      labCard(api); api.side(labSide(api));
    },
    async go(api) { await labRun(api); }
  }
});
}
