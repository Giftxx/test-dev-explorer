/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 26 ซอฟต์แวร์ที่ TD ใช้
   Facts: TestBench/handbook/summary/p26_software.py
   Real computation: sequence limit checks and overall result, SCPI short form from the long form,
   parsing an instrument reply with float() and catching the ±9.9E+37 overload, Python 3 str/float compare error,
   and filtering a results table with a WHERE clause built from the learner's choices. */
{
/* ---------- tools (ตามหน้า 26) ---------- */
const TOOLS = [
  {id: 'ts', n: 'TestStand', w: 'เรียงขั้นทดสอบ รันทีละบอร์ดหรือหลายบอร์ด และออกรายงาน', tag: 'ประกาศ LCB', at: 'pc'},
  {id: 'lv', n: 'LabVIEW', w: 'เขียนโปรแกรมแบบลากกล่องแล้วต่อสาย', tag: 'ประกาศ LCB', at: 'pc'},
  {id: 'py', n: 'Python', w: 'เขียนสคริปต์ทดสอบ และสั่งเครื่องวัด', tag: 'ทุกประกาศ', at: 'pc'},
  {id: 'cs', n: 'C# / .NET', w: 'โปรแกรมหน้าจอ และเครื่องมือในสถานี', tag: 'บางประกาศ', at: 'pc'},
  {id: 'cc', n: 'C / C++', w: 'โค้ดที่อยู่ใกล้ชิป และไดรเวอร์', tag: 'บางประกาศ', at: 'brd'},
  {id: 'lx', n: 'Linux', w: 'ระบบของเครื่องสถานี ใช้เปิดดู log', tag: 'บางประกาศ', at: 'pc'},
  {id: 'sq', n: 'SQL', w: 'ค้นผลทดสอบในฐานข้อมูล', tag: 'บางประกาศ', at: 'db'},
  {id: 'mn', n: 'Excel Minitab', w: 'คำนวณ Cpk GR&R และทำกราฟสถิติ', tag: 'บางประกาศ', at: 'db'},
  {id: 'gt', n: 'Git', w: 'เก็บเวอร์ชันของโปรแกรมและเกณฑ์', tag: 'ทั่วไป', at: 'git'},
  {id: 'ms', n: 'MES', w: 'ระบบของไลน์ ผูกผลทดสอบกับซีเรียลของบอร์ด', tag: 'ทั่วไป', at: 'db'}
];
const TAGS = ['ทั้งหมด', 'ประกาศ LCB', 'ทุกประกาศ', 'บางประกาศ', 'ทั่วไป'];
let tagF = 0, toolSel = 'py';

/* ---------- state ---------- */
const SEQ = {v: 3.302, lo: 3.15, hi: 3.45, i2c: true, mod: ['Python', 'Python', 'LabVIEW', 'Python']};
const SEQN = ['ตั้งไฟ', 'วัด 3V3', 'I2C scan', 'บันทึก'];
let cmd = 'MEASure:VOLTage:DC?', reply = '+1.86850000E-03';
const DB = [['A01', 'P3V3', 3.301, 'P'], ['A02', 'P3V3', 3.512, 'F'], ['A03', 'P3V3', 3.298, 'P'], ['A01', 'I2C', 1, 'P'], ['A02', 'I2C', 0, 'F'], ['A03', 'I2C', 1, 'P'], ['A04', 'P3V3', 3.305, 'P'], ['A04', 'I2C', 0, 'F']];
const Q = {step: 'ทั้งหมด', res: 'F'};
const LB = {q: 1, term: true, over: false, flt: true, out: null};

/* ---------- layout ---------- */
let I;
const PX = 640, PY = 22, PW = 390, PH = 420;
const P3 = (...a) => I.P(...a);
const NODE = {pc: [2, 1.4, 3.9], psu: [9.2, -.3, .7], dmm: [9.2, -.3, 1.9], brd: [9.5, 5.4, 1.2], db: [-4.2, .8, 3.4], git: [-4.2, 4.6, 1.6]};
const WIRE = {
  dmm: [[3.6, 1.4, 1.6], [6, 1.4, 1.6], [6, -.2, 1.6], [8, -.2, 1.6]],
  psu: [[3.6, 2, 1.0], [6.4, 2, 1.0], [6.4, -.2, .6], [8, -.2, .6]],
  brd: [[3.6, 2.6, .9], [3.6, 5.4, .9], [7.8, 5.4, .9]],
  db: [[0, 1.4, 1.2], [-2.6, 1.4, 1.2], [-2.6, .8, 1.2]],
  git: [[0, 2.6, .9], [-2.6, 4.6, .9]]
};
const pts = k => WIRE[k].map(p => P3(...p));

/* ---------- motion that follows the teacher ----------
   ep changes when a step starts, cu with every teacher sentence; stale motion stops instead of fighting. */
const G = {ep: 0, cu: 0};
const talking = () => !!document.querySelector('#teach li.now');
const LIVE = {wires: []};   // wires that carry data right now: the play loop keeps their dashes flowing
function tw(api, ms, fn, cue = true) {
  const e0 = G.ep, c0 = G.cu, ok = () => e0 === G.ep && (!cue || c0 === G.cu);
  return api.tween(ms, (e, k) => { if (ok()) fn(e, k); }).then(() => { if (!ok()) throw 'cut'; });
}
const zz = (api, ms) => { const e0 = G.ep, c0 = G.cu; return api.sleep(ms).then(() => { if (e0 !== G.ep || c0 !== G.cu) throw 'cut'; }); };
function go(api, el, pts, ms) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  const at = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; };
  return tw(api, ms, e => api.at(el, at(e * tot)));
}
const quiet = p => p.catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
function fire(api, fn) { G.cu++; quiet(fn()); }
function pulse(api, sel, n = 3) {
  const els = api.qa(sel); if (!els.length) return Promise.resolve();
  const back = () => els.forEach(el => el.style.opacity = '');
  return tw(api, 600 * n, e => els.forEach(el => el.style.opacity = (.3 + .7 * Math.abs(Math.cos(e * Math.PI * n))).toFixed(2))).then(back, x => { back(); throw x; });
}
const tag = (api, id, v = 1) => { const g = api.q(`.x26-tg[data-t="${id}"]`); if (g) g.style.opacity = v; };
const chipAt = (api, id, dx, dy, t, c) => {
  const [x, y] = P3(...NODE[id]); api.chip(x + dx, y + dy, t, c);
  const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); // keep chips off the side panel
  if (w && x + dx + w > PX - 8) ch.setAttribute('transform', `translate(${Math.max(4, PX - 8 - w).toFixed(1)},${(y + dy - 14).toFixed(1)})`);
};

/* ---------- scene helpers ---------- */
function on(api, ids) { api.qa('.x26-o').forEach(g => g.classList.toggle('on', ids.includes(g.dataset.o))); }
function pkt(api, text, cls) { const g = api.q('#x26-pk'); g.querySelector('text').textContent = text; g.setAttribute('class', 'x26-pk ' + (cls || '')); g.style.opacity = 1; const t = g.querySelector('text'), w = Math.min(300, t.getComputedTextLength() + 18); g.querySelector('rect').setAttribute('width', w); g.querySelector('rect').setAttribute('x', -w / 2); t.setAttribute('x', 0); return g; }
async function send(api, wire, text, back, cls, ms = 1300) { const g = pkt(api, text, cls), p = pts(wire); LIVE.wires = [wire]; await go(api, g, back ? p.slice().reverse() : p, ms); g.style.opacity = 0; }
function setDmm(api, t) { api.q('#x26-dmm').textContent = t; }
function scrLines(api, lines, cur) { lines.forEach((l, i) => { const e = api.q('#x26-sl' + i); if (e) { e.textContent = l; e.setAttribute('class', 'x26-sl ' + (i === cur ? 'on' : '')); } }); }
function clearScene(api) { api.chip(null); on(api, []); api.q('#x26-pk').style.opacity = 0; setDmm(api, ''); scrLines(api, ['', '', '', ''], -1); api.qa('.x26-tg').forEach(t => { t.style.opacity = 0; }); }
function panelHead(api, title, sub) { api.q('#x26-ph').textContent = title; api.q('#x26-ps').textContent = sub || ''; }
function panel(api, html) { api.q('#x26-pb').innerHTML = html; }
const E = s => TDX.api.esc(s);

/* code panel: lines of the page's pyvisa example */
const CODE = [
  ['import pyvisa', ''],
  ['rm = pyvisa.ResourceManager()', ''],
  ['print(rm.list_resources())', "('ASRL1::INSTR', 'GPIB0::14::INSTR')"],
  ["dmm = rm.open_resource('GPIB0::14::INSTR')", ''],
  ["print(dmm.query('*IDN?'))", 'Keysight Technologies,34450A,MY12345678,01.00-01.00'],
  ["v = float(dmm.query('MEAS:VOLT:DC?'))", ''],
  ['print(v)', '0.0018685']
];
function codePanel(api, upto, cur, outs) {
  let y = 20, s = '';
  CODE.forEach(([c], i) => {
    if (i > upto) return;
    s += `<rect class="x26-cl ${i === cur ? 'on' : ''}" x="0" y="${y - 15}" width="${PW - 28}" height="21"/><text class="x26-code" x="8" y="${y}">${E(c)}</text>`; y += 24;
    const o = outs?.[i]; if (o) { s += `<text class="x26-out ${o.c || ''}" x="18" y="${y}">${E(o.t)}</text>`; y += 24; }
  });
  panel(api, `<g transform="translate(14,10)">${s}</g>`);
}

/* ---------- cards ---------- */
function cardTools(api) {
  const list = TOOLS.filter(t => !tagF || t.tag === TAGS[tagF]), sel = TOOLS.find(t => t.id === toolSel);
  api.cardA('ซอฟต์แวร์ในประกาศงาน', 'กดชื่อเพื่อดูว่าอยู่ตรงไหนในสถานี', `<div class="defs">${TAGS.map((t, i) => `<button data-f="${i}" aria-pressed="${i === tagF}">${t}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${list.map(t => `<button data-t="${t.id}" aria-pressed="${t.id === toolSel}">${t.n}</button>`).join('')}</div>
   ${sel ? `<p class="defnote"><b>${E(sel.n)}</b> ใช้${E(sel.w)} ป้าย <code>${E(sel.tag)}</code></p>` : ''}
   <p class="defnote">ป้าย ประกาศ LCB คือประกาศที่แหลมฉบังระบุไว้ บางประกาศ คือเจอในบางประกาศ ส่วน ทั่วไป คือไม่เจอในประกาศที่อ่านได้ แต่โรงงานทั่วไปมักใช้ ให้ถามพี่ที่หน้างาน</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f],[data-t]'); if (!b) return; if (b.dataset.f) tagF = +b.dataset.f; else { toolSel = b.dataset.t; showTool(api, toolSel); } cardTools(api); };
}
function showTool(api, id) {
  const t = TOOLS.find(x => x.id === id); if (!t) return;
  on(api, [t.at]); api.qa('.x26-tg').forEach(g => { g.style.opacity = g.dataset.t === id ? 1 : 0; });
}
const seqRes = () => [true, SEQ.v >= SEQ.lo && SEQ.v <= SEQ.hi, SEQ.i2c, true];
function cardSeq(api) {
  const r = seqRes(), all = r.every(Boolean);
  api.cardA('sequence ของบอร์ดหนึ่งแผ่น', 'แก้ค่าที่วัดได้หรือเกณฑ์ แล้วกด PLAY', `<table class="x26-seq"><thead><tr><th>ขั้น</th><th>เรียกโค้ด</th><th>ค่า</th><th>ผล</th></tr></thead><tbody>
   ${SEQN.map((n, i) => `<tr><td>${i + 1}. ${n}</td><td><select data-m="${i}">${['Python', 'LabVIEW', 'C/C++', '.NET'].map(o => `<option ${o === SEQ.mod[i] ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td>${i === 1 ? `<input id="s-v" type="number" step="0.001" value="${SEQ.v}"> V` : i === 2 ? `<button id="s-i2c">${SEQ.i2c ? 'เจอ 0x4C' : 'ไม่เจอ 0x4C'}</button>` : '—'}</td><td>${api.res(r[i] ? (i === 3 ? 'DONE' : 'PASS') : 'FAIL', r[i] ? (i === 3 ? 'done' : 'ok') : 'bad')}</td></tr>`).join('')}</tbody></table>
   <div class="x26-lim">เกณฑ์ของขั้นวัด 3V3 <input id="s-lo" type="number" step="0.01" value="${SEQ.lo}"> ถึง <input id="s-hi" type="number" step="0.01" value="${SEQ.hi}"> V</div>
   <p class="defnote">ผลรวมของบอร์ดแผ่นนี้: ${api.res(all ? 'PASS' : 'FAIL', all ? 'ok' : 'bad')} ${all ? 'ทุกขั้นผ่าน' : 'มีขั้นที่ไม่ผ่าน บอร์ดแผ่นนี้จึง fail'} รายงานจะถูกสร้างอัตโนมัติ และเก็บลงฐานข้อมูลได้ (เกณฑ์และค่าเป็นตัวอย่าง)</p>`);
  api.A.onchange = e => {
    const t = e.target;
    if (t.dataset.m) SEQ.mod[+t.dataset.m] = t.value;
    else if (t.id === 's-v') SEQ.v = +t.value || 0; else if (t.id === 's-lo') SEQ.lo = +t.value || 0; else if (t.id === 's-hi') SEQ.hi = +t.value || 0; else return;
    cardSeq(api); seqPanel(api, -1);
  };
  api.A.onclick = e => { if (e.target.closest('#s-i2c')) { SEQ.i2c = !SEQ.i2c; cardSeq(api); seqPanel(api, -1); } };
}
function seqPanel(api, cur, done = 4) {
  const r = seqRes();
  let s = '';
  SEQN.forEach((n, i) => {
    const y = 20 + i * 62, st = i < done ? (r[i] ? (i === 3 ? 'DONE' : 'PASS') : 'FAIL') : '';
    s += `<rect class="x26-st ${i === cur ? 'on' : ''} ${st === 'FAIL' ? 'bad' : ''}" x="0" y="${y}" width="${PW - 28}" height="50" rx="6"/><text class="x26-sn" x="14" y="${y + 21}">${i + 1}. ${n}</text><text class="x26-sm" x="14" y="${y + 40}">เรียกโค้ด ${E(SEQ.mod[i])}${i === 1 ? `  เกณฑ์ ${SEQ.lo} ถึง ${SEQ.hi} V` : ''}</text>`;
    if (st) s += `<text class="x26-sr ${st === 'FAIL' ? 'bad' : 'ok'}" x="${PW - 44}" y="${y + 30}" text-anchor="end">${i === 1 ? SEQ.v.toFixed(3) + ' V ' : ''}${st}</text>`;
  });
  if (done >= 4) { const all = r.every(Boolean); s += `<text class="x26-sn ${all ? 'ok' : 'bad'}" x="0" y="290">ผลรวม ${all ? 'PASS' : 'FAIL'}  รายงานถูกสร้างอัตโนมัติ</text>`; }
  panel(api, `<g transform="translate(14,12)">${s}</g>`);
}
const shortForm = c => c.split(/([:\s])/).map(p => /^[*A-Za-z]+\??$/.test(p) ? p.replace(/[a-z]/g, '') : p).join('');
function parseReply(t) {
  const v = Number(t.trim());
  if (!t.trim() || !isFinite(v)) return {ok: false, msg: `float() แปลงไม่ได้ เพราะ '${t}' ไม่ใช่ตัวเลข`};
  if (Math.abs(v) >= 9.9e37) return {ok: false, v, msg: 'เป็นค่าเกินช่วงวัด (±9.9E+37) ไม่ใช่ค่าจริง ต้องดักไว้ก่อนเอาไปใช้'};
  return {ok: true, v};
}
function cardScpi(api) {
  const sf = shortForm(cmd), q = /\?\s*$/.test(cmd), pr = parseReply(reply);
  api.cardA('SCPI ข้อความถามตอบ', 'แก้คำสั่งหรือคำตอบได้', `<div class="x26-in"><label>คำสั่ง (ตัวพิมพ์ใหญ่คือรูปย่อ)<input id="c-cmd" value="${E(cmd)}" autocomplete="off" spellcheck="false"></label></div>
   <p class="defnote">รูปย่อคือ <code>${E(sf)}</code> คำสั่งนี้${q ? 'ลงท้ายด้วย ? จึงเป็นการ <b>ถาม</b> เครื่องจะตอบกลับเป็นข้อความ' : 'ไม่มี ? ท้ายคำ จึงเป็นการสั่ง ไม่ได้ถาม'}</p>
   <div class="x26-in"><label>ข้อความที่เครื่องตอบกลับ<input id="c-rep" value="${E(reply)}" autocomplete="off" spellcheck="false"></label></div>
   <div class="defs" style="padding-top:0">${['+1.86850000E-03', '+3.30210000E+00', '+9.90000000E+37', 'ERROR'].map(r => `<button data-r="${r}" aria-pressed="${r === reply}">${r}</button>`).join('')}</div>
   <p class="defnote">${pr.ok ? `float('${E(reply.trim())}') = <b>${pr.v}</b> โวลต์ ${pr.v < .1 ? `หรือ ${(pr.v * 1000).toPrecision(5)} มิลลิโวลต์` : ''}` : `${api.res('ห้ามใช้ค่านี้', 'bad')} ${E(pr.msg)}`}<br>ถ้าลืม float() แล้วเอาข้อความไปเทียบกับเกณฑ์ใน Python 3 จะได้ <code>TypeError</code> และถ้าเทียบข้อความกับข้อความ '10.5' จะน้อยกว่า '9.8' เพราะเทียบทีละตัวอักษร</p>`);
  api.A.onchange = e => { if (e.target.id === 'c-cmd') { cmd = e.target.value; cardScpi(api); } if (e.target.id === 'c-rep') { reply = e.target.value; cardScpi(api); } };
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (b) { reply = b.dataset.r; cardScpi(api); } };
}
function sqlText() {
  const w = [];
  if (Q.step !== 'ทั้งหมด') w.push(`step = '${Q.step}'`);
  if (Q.res !== 'ทั้งหมด') w.push(`result = '${Q.res}'`);
  return `SELECT sn, step, value, result FROM results${w.length ? ' WHERE ' + w.join(' AND ') : ''};`;
}
const sqlRows = () => DB.filter(r => (Q.step === 'ทั้งหมด' || r[1] === Q.step) && (Q.res === 'ทั้งหมด' || r[3] === Q.res));
function cardSql(api) {
  const rows = sqlRows();
  api.cardA('ค้นผลด้วย SQL', 'ตารางตัวอย่าง 8 แถว', `<div class="x26-row"><b>ขั้นทดสอบ</b><div class="defs">${['ทั้งหมด', 'P3V3', 'I2C'].map(s => `<button data-s="${s}" aria-pressed="${s === Q.step}">${s}</button>`).join('')}</div></div>
   <div class="x26-row"><b>ผล</b><div class="defs">${['ทั้งหมด', 'P', 'F'].map(s => `<button data-q="${s}" aria-pressed="${s === Q.res}">${s}</button>`).join('')}</div></div>
   <pre class="x26-sql">${E(sqlText())}</pre>
   <p class="defnote">ได้ ${rows.length} แถว ${rows.length ? 'จากซีเรียล ' + [...new Set(rows.map(r => r[0]))].join(', ') : ''} ทุกแถวผูกกับเลขซีเรียลของบอร์ด MES จึงตอบได้ว่าบอร์ดแผ่นไหนผ่านขั้นไหนแล้ว</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s],[data-q]'); if (!b) return; if (b.dataset.s) Q.step = b.dataset.s; else Q.res = b.dataset.q; cardSql(api); dbPanel(api, DB.length, true); };
}
function dbPanel(api, n, hl) {
  const rows = DB.slice(0, n), hit = new Set(sqlRows());
  const [q1, q2] = sqlText().split(' WHERE ');
  let s = `<text class="x26-code" x="0" y="0">${E(q2 ? q1 : q1)}</text>${q2 ? `<text class="x26-code" x="0" y="20">WHERE ${E(q2)}</text>` : ''}`;
  s += ['sn', 'step', 'value', 'result'].map((h, j) => `<text class="x26-sm" x="${j * 88}" y="56">${h}</text>`).join('');
  rows.forEach((r, i) => {
    const y = 66 + i * 30, h = hl && hit.has(r);
    s += `<rect class="x26-row2 ${h ? 'on' : ''}" x="-6" y="${y}" width="${PW - 22}" height="26"/>` + r.map((c, j) => `<text class="x26-cell ${j === 3 && c === 'F' ? 'bad' : ''}" x="${j * 88}" y="${y + 18}">${c}</text>`).join('');
  });
  panel(api, `<g transform="translate(14,24)">${s}</g>`);
}
const CARDS = [cardTools, cardSeq, cardScpi, cardSql];

/* ---------- lab ---------- */
const LQ = ['*IDN?', 'MEAS:VOLT:DC?'];
function labCode() {
  const q = LQ[LB.q], lines = ["dmm = rm.open_resource('GPIB0::14::INSTR')"];
  if (LB.term) lines.push("dmm.read_termination = '\\n'");
  if (LB.q === 0) lines.push(`print(dmm.query('${q}'))`);
  else { lines.push(LB.flt ? `v = float(dmm.query('${q}'))` : `v = dmm.query('${q}')`); lines.push('if v < 3.45:'); lines.push("    print('PASS', v)"); }
  return lines;
}
function labRun() {
  if (!LB.term) return {reply: null, lines: ['อ่านค้าง รอจนหมดเวลา (timeout) หรือได้คำตอบไม่ครบ'], verdict: ['อ่านค้าง', 'bad', 'ไม่ได้ตั้ง read_termination โปรแกรมจึงไม่รู้ว่าคำตอบจบตรงไหน']};
  if (LB.q === 0) { const r = 'Keysight Technologies,34450A,MY12345678,01.00-01.00'; return {reply: r, lines: [r], verdict: ['ได้คำตอบ', 'ok', 'เครื่องบอกยี่ห้อ รุ่น ซีเรียล และเวอร์ชันของตัวเอง ใช้เช็กว่าคุยกับเครื่องถูกตัว']}; }
  const r = LB.over ? '-9.90000000E+37' : '+3.30210000E+00';
  if (!LB.flt) return {reply: r, lines: ["TypeError: '<' not supported between instances of 'str' and 'float'"], verdict: ['โปรแกรมหยุด', 'bad', 'คำตอบยังเป็นข้อความ ต้องแปลงด้วย float() ก่อนเทียบกับเกณฑ์']};
  const v = Number(r);
  if (LB.over) return {reply: r, lines: [`PASS ${v}`], verdict: ['ผ่านทั้งที่ไม่ควรผ่าน', 'bad', 'มิเตอร์ตอบ −9.9E+37 เพราะเกินช่วงวัด เงื่อนไข v < 3.45 จึงเป็นจริง ต้องดักค่านี้ก่อนเทียบ']};
  return {reply: r, lines: [`PASS ${v}`], verdict: ['ถูกต้อง', 'ok', `float('${r}') = ${v} โวลต์ ต่ำกว่า 3.45 จึงผ่าน`]};
}
function labCard(api) {
  const tg = (id, v, a, b) => `<div class="defs" style="padding:4px 0">${[[true, a], [false, b]].map(([x, t]) => `<button data-${id}="${x}" aria-pressed="${v === x}">${t}</button>`).join('')}</div>`;
  api.cardA('สคริปต์คุยกับมิเตอร์', 'เปลี่ยนทีละอย่าง แล้วกด ส่งคำสั่ง', `<div class="x26-row"><b>คำสั่ง</b><div class="defs" style="padding:4px 0">${LQ.map((q, i) => `<button data-q="${i}" aria-pressed="${i === LB.q}">${q}</button>`).join('')}</div></div>
   <div class="x26-row"><b>read_termination</b>${tg('t', LB.term, 'ตั้งไว้', 'ไม่ได้ตั้ง')}</div>
   ${LB.q ? `<div class="x26-row"><b>แปลงคำตอบ</b>${tg('f', LB.flt, 'ใช้ float()', 'เก็บเป็นข้อความ')}</div><div class="x26-row"><b>สายวัดที่มิเตอร์</b>${tg('o', LB.over, 'เกินช่วงวัด', 'ปกติ')}</div>` : ''}
   <pre class="x26-sql">${E(labCode().join('\n'))}</pre>
   <p class="defnote">ค่าที่มิเตอร์ตอบเป็นตัวอย่าง และเกณฑ์ 3.45 V เป็นตัวอย่าง</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b || !api.A.contains(b)) return;
    if (b.dataset.q) LB.q = +b.dataset.q; else if (b.dataset.t) LB.term = b.dataset.t === 'true'; else if (b.dataset.f) LB.flt = b.dataset.f === 'true'; else if (b.dataset.o) LB.over = b.dataset.o === 'true'; else return;
    LB.out = null; labCard(api); api.side(labSide(api));
  };
}
function labSide(api) {
  let s = `<div class="blk stepc"><h3><i>&gt;</i>ส่งคำสั่งจริงให้มิเตอร์</h3><p>PC ส่ง <b>ข้อความ</b> ไปถามมิเตอร์ และมิเตอร์ก็ตอบกลับเป็น <b>ข้อความ</b> ลองเปลี่ยนการตั้งค่าทีละอย่าง แล้วดูว่าสคริปต์ได้ผลถูกหรือผิดตรงไหน</p></div>`;
  if (LB.out) { const [t, c, w] = LB.out.verdict; s += `<div class="blk"><div class="result"><b class="${c}">${E(t)}</b><br>${E(w)}</div></div>`; }
  s += `<div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>Python กับ VISA เป็นคนละ <b>32 บิต 64 บิต</b> ทำให้หาเครื่องวัดไม่เจอ</li><li>ไม่ตั้ง <code>read_termination</code> ทำให้อ่านค้างหรือได้คำตอบไม่ครบ</li><li>เกินช่วงวัด มิเตอร์ Keysight ตอบ <code>±9.9E+37</code> ถ้าไม่ดัก โปรแกรมอาจถือเป็นค่าจริง</li></ul></div>`;
  return s;
}

/* ---------- scene ---------- */
let LBLS = ''; // object names, drawn after every object so no box covers them
function obj(id, inner, label, sub) {
  const [lx, ly] = P3(...NODE[id]), f = v => v.toFixed(1);
  if (label) LBLS += `<text class="nm" x="${f(lx)}" y="${f(ly - 30)}" text-anchor="middle">${label}</text><text class="sb" x="${f(lx)}" y="${f(ly - 14)}" text-anchor="middle">${sub || ''}</text>`;
  return `<g class="x26-o" data-o="${id}"><g class="x26-hlb">${inner}</g></g>`;
}
function drawScene(api) {
  const {box, fy, fx, top, P} = I, f = v => v.toFixed(1);
  let s = I.grid(-7, 13, -3, 9);
  LBLS = '';
  // wires first (under objects)
  s += Object.entries(WIRE).map(([k, a]) => `<polyline class="x26-w ${k}" points="${I.pts(a)}"/><polyline class="x26-fl" id="fl-${k}" points="${I.pts(a)}"/>`).join('');
  // station PC on a desk
  let pc = box(-.4, -.4, 0, 4.4, 3.6, .9) + box(.6, .4, .9, 2.6, .5, .2) + box(1.6, .5, 1.1, .5, .3, .5) + box(.3, .6, 1.6, 3.2, .25, 1.9) + fy(.85, .45, 3.35, 1.75, 3.35, 'scr') + box(.8, 1.6, .9, 2, .9, .08, 'lt');
  const [sx, sy] = P(1.9, .85, 3.2);
  for (let i = 0; i < 4; i++) pc += `<text class="x26-sl" id="x26-sl${i}" x="${f(sx)}" y="${f(sy + 6 + i * 13)}" text-anchor="middle"></text>`;
  s += obj('pc', pc, 'PC ของสถานี', 'TestStand, Python, Linux');
  // instruments: PSU below DMM
  let ins = box(8, -1.2, 0, 2.6, 2, 1.15) + fy(.8, 8.2, 9.4, .3, .9, 'dk') + fy(.8, 9.6, 9.8, .4, .6, 'lamp') + fy(.8, 10, 10.2, .4, .6, 'lamp');
  ins += box(8, -1.2, 1.15, 2.6, 2, 1.1) + fy(.8, 8.2, 10.4, 1.45, 2.05, 'x26-lcd');
  const [dx, dy] = P(9.3, .8, 1.68);
  ins += `<text class="x26-dmm" id="x26-dmm" x="${f(dx)}" y="${f(dy + 4)}" text-anchor="middle"></text>`;
  s += obj('dmm', ins, 'มิเตอร์ และแหล่งจ่าย', 'GPIB0::14::INSTR');
  // fixture + board with MCU
  let fxg = box(7.8, 4.2, 0, 3.6, 2.6, .8) + box(8.1, 4.5, .8, 3, 2, .12, 'x26-pcb') + box(9.1, 5, .92, .9, .9, .25, 'dk');
  for (let k = 0; k < 4; k++) fxg += box(9 + k * .3, 4.85, .92, .08, .15, .12, 'lamp');
  s += obj('brd', fxg, 'บอร์ดบน fixture', 'ชิปมีโค้ด C / C++');
  // server: MES + database
  let srv = box(-5.4, -.4, 0, 2.4, 2.4, 3.4);
  for (let k = 0; k < 4; k++) srv += fy(2, -5.2, -3.2, .3 + k * .75, .8 + k * .75, 'dk') + fy(2, -3.6, -3.4, .45 + k * .75, .65 + k * .75, 'lamp');
  s += obj('db', srv, 'MES และฐานข้อมูล', 'SQL, Excel Minitab');
  // git
  s += obj('git', box(-5, 3.8, 0, 1.8, 1.6, 1.1) + top(1.1, -4.8, -3.4, 4, 5.2, 'lt'), 'Git', 'เก็บทุกเวอร์ชัน');
  // labels on wires
  const lab = (k, i, t) => { const [x, y] = P3(...WIRE[k][i]); return `<text class="x26-wl" x="${f(x)}" y="${f(y - 6)}" text-anchor="middle">${t}</text>`; };
  s += lab('dmm', 1, 'GPIB') + lab('psu', 1, 'USB') + lab('brd', 1, 'สาย UART') + lab('db', 1, 'LAN');
  s += `<g class="x26-lbls">${LBLS}</g>`;
  // tool tags
  const off = {ts: ['pc', -100, -92], lv: ['pc', -4, -92], py: ['pc', 92, -92], cs: ['pc', -52, -66], lx: ['pc', 44, -66], cc: ['brd', 100, 4], sq: ['db', 96, -30], mn: ['db', 96, -4], ms: ['db', 96, 22], gt: ['git', 0, 44]};
  s += TOOLS.map(t => { const [o, dx, dy] = off[t.id], [bx, by] = P3(...NODE[o]), x = bx + dx, y = by + dy; return `<g class="x26-tg" data-t="${t.id}" style="opacity:0"><rect x="${f(x - 44)}" y="${f(y - 14)}" width="88" height="22" rx="4"/><text x="${f(x)}" y="${f(y + 1.5)}" text-anchor="middle">${E(t.n)}</text></g>`; }).join('');
  s += `<g class="x26-pk" id="x26-pk" style="opacity:0"><rect x="-60" y="-13" width="120" height="22" rx="4"/><text x="0" y="2.5" text-anchor="middle"></text></g>`;
  s += `<g transform="translate(${PX},${PY})"><rect class="x26-frame" x="0" y="0" width="${PW}" height="${PH}"/><text class="x26-ph" id="x26-ph" x="14" y="24"></text><text class="x26-sm" id="x26-ps" x="14" y="44"></text><g transform="translate(0,56)" id="x26-pb"></g></g>`;
  return s;
}

/* ---------- what each teacher sentence shows ---------- */
const WALL = ['dmm', 'psu', 'brd', 'db', 'git'];
const fmtRep = v => '+' + v.toExponential(8).toUpperCase().replace('E+', 'E+0');
let nLog = 0;
const lg = (api, a, b, m) => api.log([++nLog, a, b, `<code>${E(m)}</code>`]);
async function codeWalk(api, outs, from, to, ms) { for (let i = from; i <= to; i++) { codePanel(api, 6, i, outs); await zz(api, ms); } }
const CUE = [
  [ // step 0
    async api => { LIVE.wires = WALL; chipAt(api, 'pc', -60, -70, 'ซอฟต์แวร์หลายตัว อยู่คนละที่'); for (const at of ['pc', 'dmm', 'brd', 'db', 'git']) { on(api, [at]); await zz(api, 500); } on(api, []); },
    async api => { LIVE.wires = []; on(api, ['pc']); api.pan(P3(...NODE.pc)[0]); chipAt(api, 'pc', -60, -70, 'PC ของสถานี: TestStand LabVIEW Python C# Linux'); for (const t of ['ts', 'lv', 'py', 'cs', 'lx']) { tag(api, t); await zz(api, 380); } await pulse(api, '.x26-tg[data-t="ts"], .x26-tg[data-t="lv"], .x26-tg[data-t="py"], .x26-tg[data-t="cs"], .x26-tg[data-t="lx"]', 2); },
    async api => { on(api, ['pc', 'dmm']); api.pan(P3(...NODE.dmm)[0]); chipAt(api, 'dmm', 40, -40, 'PC สั่งเครื่องวัดผ่านสาย'); await send(api, 'dmm', 'GPIB', false, '', 1000); await send(api, 'psu', 'USB', false, '', 1000); LIVE.wires = ['dmm', 'psu']; },
    async api => { on(api, ['brd']); tag(api, 'cc'); chipAt(api, 'brd', 30, -50, 'ชิปบนบอร์ด: โค้ด C / C++'); await send(api, 'brd', 'UART', false, '', 1000); on(api, ['db']); api.pan(P3(...NODE.db)[0]); for (const t of ['sq', 'mn', 'ms']) { tag(api, t); await zz(api, 300); } chipAt(api, 'db', 75, -24, 'MES + ฐานข้อมูล ค้นด้วย SQL'); await send(api, 'db', 'ผล SN A01', false, '', 1000); LIVE.wires = ['db']; },
    async api => { on(api, ['pc']); api.pan(P3(...NODE.pc)[0]); ['ts', 'lv', 'py'].forEach(t => tag(api, t)); chipAt(api, 'pc', -60, -70, 'ประกาศ LCB: Python และ LabVIEW / TestStand'); await pulse(api, '.x26-tg[data-t="ts"], .x26-tg[data-t="lv"], .x26-tg[data-t="py"]', 4); },
    async api => { api.qa('.x26-tg').forEach(g => { g.style.opacity = 1; }); on(api, ['pc']); chipAt(api, 'pc', -60, -70, 'Python มีในทุกประกาศ เริ่มเรียนตัวนี้ก่อน'); LIVE.wires = WALL; await pulse(api, '.x26-tg[data-t="py"]', 5); }
  ],
  [ // step 1
    async api => { on(api, ['pc']); scrLines(api, SEQN, -1); chipAt(api, 'pc', -60, -70, 'sequence = ลำดับขั้นทดสอบของบอร์ดหนึ่งแผ่น'); for (let i = 0; i < 4; i++) { seqPanel(api, i, 0); scrLines(api, SEQN, i); await zz(api, 450); } },
    async api => { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { seqPanel(api, i, 0); scrLines(api, SEQN, i); await zz(api, 350); } },
    async api => {
      scrLines(api, SEQN, 0); seqPanel(api, 0, 0); on(api, ['pc', 'dmm']); await send(api, 'psu', 'ตั้งไฟ'); lg(api, 'PC', 'แหล่งจ่าย', 'ตั้งไฟ'); seqPanel(api, 0, 1);
      scrLines(api, SEQN, 1); seqPanel(api, 1, 1); await send(api, 'dmm', 'MEAS:VOLT:DC?'); lg(api, 'PC', 'มิเตอร์', 'MEAS:VOLT:DC?'); setDmm(api, SEQ.v.toFixed(4) + ' V');
      await send(api, 'dmm', fmtRep(SEQ.v), true, 'back'); lg(api, 'มิเตอร์', 'PC', fmtRep(SEQ.v)); seqPanel(api, 1, 2);
    },
    async api => { for (let i = 0; i < 4; i++) { seqPanel(api, i, 2); scrLines(api, SEQN, i); chipAt(api, 'pc', -60, -70, `${SEQN[i]}: เรียกโค้ด ${SEQ.mod[i]}`); await zz(api, 700); } },
    async api => { const ok = seqRes()[1]; scrLines(api, SEQN, 1); seqPanel(api, 1, 2); setDmm(api, SEQ.v.toFixed(4) + ' V'); on(api, ['dmm']); chipAt(api, 'dmm', 40, -40, `${SEQ.v.toFixed(3)} V เกณฑ์ ${SEQ.lo} ถึง ${SEQ.hi} V: ${ok ? 'PASS' : 'FAIL'}`, ok ? '' : 'bad'); await pulse(api, '.x26-dmm, .x26-sr', 4); },
    async api => {
      on(api, ['pc', 'brd']); scrLines(api, SEQN, 2); seqPanel(api, 2, 2); await send(api, 'brd', 'I2C scan'); await send(api, 'brd', SEQ.i2c ? 'เจอ 0x4C' : 'ไม่เจอ 0x4C', true, SEQ.i2c ? 'back' : 'bad'); lg(api, 'บอร์ด', 'PC', SEQ.i2c ? 'เจอ 0x4C' : 'ไม่เจอ 0x4C'); seqPanel(api, 2, 3);
      on(api, ['pc', 'db']); scrLines(api, SEQN, 3); await send(api, 'db', 'รายงาน SN A01'); lg(api, 'PC', 'ฐานข้อมูล', 'รายงานผล'); seqPanel(api, 3, 4);
    },
    async api => { seqPanel(api, -1, 4); on(api, ['pc']); LIVE.wires = ['psu', 'dmm', 'brd', 'db']; chipAt(api, 'pc', -60, -70, 'TestStand คุมลำดับ การวัดจริงคือโค้ดที่แต่ละขั้นเรียก'); for (let i = 0; i < 4; i++) { scrLines(api, SEQN, i); await zz(api, 500); } }
  ],
  [ // step 2
    async api => { on(api, ['pc', 'dmm']); chipAt(api, 'dmm', 40, -40, 'SCPI: PC กับเครื่องวัดคุยกันเป็นข้อความ'); await send(api, 'dmm', '*IDN?'); await send(api, 'dmm', 'Keysight Technologies,34450A,…', true, 'back'); lg(api, 'มิเตอร์', 'PC', 'Keysight Technologies,34450A,MY12345678,01.00-01.00'); },
    async api => { on(api, ['pc', 'dmm']); chipAt(api, 'dmm', 40, -40, 'มี ? ต่อท้าย = ถาม แรงดันไฟตรง'); await send(api, 'dmm', 'MEAS:VOLT:DC?', false, '', 1800); lg(api, 'PC', 'มิเตอร์', 'MEAS:VOLT:DC?'); },
    async api => { chipAt(api, 'dmm', 40, -40, 'ตัวพิมพ์ใหญ่ = รูปย่อ'); await send(api, 'dmm', 'MEASure:VOLTage:DC?', false, '', 1500); await send(api, 'dmm', 'MEAS:VOLT:DC?', false, '', 1500); },
    async api => { setDmm(api, '1.8685 mV'); chipAt(api, 'dmm', 40, -40, 'คำตอบยังเป็นข้อความ ยังเทียบไม่ได้', 'may'); await send(api, 'dmm', '+1.86850000E-03', true, 'back', 1800); lg(api, 'มิเตอร์', 'PC', '+1.86850000E-03'); },
    async api => { const outs = {2: {t: CODE[2][1]}, 4: {t: CODE[4][1].slice(0, 46)}}; await codeWalk(api, outs, 0, 5, 420); outs[6] = {t: CODE[6][1] + '  (โวลต์)'}; codePanel(api, 6, 6, outs); chipAt(api, 'pc', -40, -70, "float('+1.86850000E-03') = 0.0018685"); },
    async api => { on(api, ['dmm']); setDmm(api, 'OVLD'); chipAt(api, 'dmm', 40, -40, '+9.9E+37 = เกินช่วงวัด ไม่ใช่ค่าจริง ต้องดัก', 'bad'); await send(api, 'dmm', '+9.90000000E+37', true, 'bad', 1800); lg(api, 'มิเตอร์', 'PC', '+9.90000000E+37'); },
    async api => { setDmm(api, '1.8685 mV'); on(api, ['pc']); const outs = {2: {t: CODE[2][1]}, 4: {t: CODE[4][1].slice(0, 46)}, 6: {t: CODE[6][1] + '  (โวลต์)'}}; codePanel(api, 6, 5, outs); chipAt(api, 'pc', -40, -70, 'แปลงด้วย float() ก่อนเทียบเกณฑ์ทุกครั้ง'); await pulse(api, '.x26-cl.on', 5); }
  ],
  [ // step 3
    async api => { on(api, ['pc', 'db']); api.pan(P3(...NODE.db)[0]); chipAt(api, 'db', 75, -24, 'ผลทุกขั้นไปเก็บที่ฐานข้อมูลและ MES'); for (let i = 0; i < 3; i++) { const r = DB[i]; await send(api, 'db', `${r[0]} ${r[1]} ${r[3]}`, false, r[3] === 'F' ? 'bad' : '', 800); dbPanel(api, i + 1); } },
    async api => { on(api, ['pc', 'db']); chipAt(api, 'db', 75, -24, 'ทุกแถวผูกกับเลขซีเรียล ผ่านสาย LAN'); for (let i = 3; i < DB.length; i++) { const r = DB[i]; await send(api, 'db', `${r[0]} ${r[1]} ${r[3]}`, false, r[3] === 'F' ? 'bad' : '', 650); dbPanel(api, i + 1); lg(api, 'PC', 'ฐานข้อมูล', `${r[0]} ${r[1]} ${r[2]} ${r[3]}`); } },
    async api => { dbPanel(api, DB.length, false); await zz(api, 400); dbPanel(api, DB.length, true); chipAt(api, 'db', 75, -24, `${sqlText()}`); await pulse(api, '.x26-row2.on', 3); },
    async api => { dbPanel(api, DB.length, true); chipAt(api, 'db', 75, -24, `ได้ ${sqlRows().length} แถว ของบอร์ด ${[...new Set(sqlRows().map(r => r[0]))].join(' กับ ')}`, 'bad'); await pulse(api, '.x26-row2.on', 5); },
    async api => { on(api, ['pc', 'git']); tag(api, 'gt'); chipAt(api, 'git', 30, -40, 'โปรแกรมและเกณฑ์เก็บใน Git ทุกครั้งที่แก้'); await send(api, 'git', 'เกณฑ์ v1.2 → v1.3'); lg(api, 'PC', 'Git', 'เก็บเวอร์ชันใหม่ของเกณฑ์'); LIVE.wires = ['git']; },
    async api => { api.qa('.x26-tg').forEach(g => { g.style.opacity = 0; }); on(api, ['pc']); chipAt(api, 'pc', -60, -70, 'ลำดับ: Python → TestStand LabVIEW → Linux → SCPI'); for (const t of ['py', 'ts', 'lv', 'lx']) { tag(api, t); await zz(api, 700); } },
    async api => { on(api, ['git']); chipAt(api, 'git', 30, -40, 'ห้ามแก้บนเครื่องผลิตโดยไม่เก็บเวอร์ชันและไม่อนุมัติ', 'bad'); await send(api, 'git', 'ขออนุมัติ v1.3', false, 'bad'); await pulse(api, '.x26-o[data-o="git"]', 3); }
  ],
  [ // lab
    async api => { on(api, ['pc', 'dmm']); chipAt(api, 'pc', -40, -70, 'ส่งคำสั่งจริงไปที่มิเตอร์ด้วย Python'); LIVE.wires = ['dmm']; await pulse(api, '.x26-o[data-o="dmm"]', 3); },
    async api => { chipAt(api, 'dmm', 40, -40, '*IDN? เช็กว่าคุยกับเครื่องถูกตัว'); await send(api, 'dmm', '*IDN?'); await send(api, 'dmm', 'Keysight Technologies,34450A,…', true, 'back'); },
    async api => { chipAt(api, 'dmm', 40, -40, 'ปิด read termination: รอคำตอบค้าง', 'may'); await send(api, 'dmm', 'MEAS:VOLT:DC?'); setDmm(api, '…'); await pulse(api, '.x26-dmm', 4); },
    async api => { chipAt(api, 'pc', -40, -70, "เก็บเป็นข้อความ: TypeError ตอนเทียบเกณฑ์", 'bad'); await send(api, 'dmm', "'+3.30210000E+00'", true, 'bad'); },
    async api => { setDmm(api, 'OVLD'); chipAt(api, 'dmm', 40, -40, 'เกินช่วงวัด: -9.9E+37 ทำให้ v < 3.45 เป็นจริง', 'bad'); await send(api, 'dmm', '-9.90000000E+37', true, 'bad'); }
  ]
];

const STEPS = [
  {t: 'ซอฟต์แวร์ในประกาศงาน',
    p: 'ประกาศงาน TD ของ Celestica ที่แหลมฉบังระบุ **Python และ LabVIEW / TestStand** ตำแหน่ง Lead ระบุ TestStand กับ LabVIEW เป็นข้อบังคับ และระบุ Python C# C C++ Linux SQL เป็นข้อได้เปรียบ แต่ละตัวอยู่คนละที่ในสถานีทดสอบ',
    kv: [['ประกาศที่สหรัฐฯ', 'ระบุ LabVIEW C# Python Linux Excel Minitab SQL'], ['Python', 'เจอในทุกประกาศ ใช้เขียนสคริปต์ทดสอบและสั่งเครื่องวัด'], ['MES', 'ระบบของไลน์ที่ผูกผลทดสอบกับซีเรียลของบอร์ด'], ['Git', 'เก็บเวอร์ชันของโปรแกรมและเกณฑ์']],
    mis: ['แก้โปรแกรมหรือเกณฑ์บนเครื่องผลิต **โดยไม่เก็บเวอร์ชันและไม่ผ่านการอนุมัติ**'],
    q: {q: 'ประกาศงาน TD ที่แหลมฉบังระบุซอฟต์แวร์ใดไว้', o: ['Python และ LabVIEW / TestStand', 'Excel อย่างเดียว', 'C# อย่างเดียว'], a: 0, w: 'หน้านี้บอกว่าประกาศที่แหลมฉบังระบุ Python และ LabVIEW / TestStand'},
    say: ['สถานีทดสอบหนึ่งสถานีมีซอฟต์แวร์หลายตัวทำงานร่วมกัน และแต่ละตัวอยู่คนละที่',
      'ดูที่ PC ของสถานีตรงกลาง ตรงนี้คือที่อยู่ของ TestStand LabVIEW Python และ C# รวมถึงระบบ Linux ที่ใช้เปิดดู log',
      'ถัดไปทางขวาคือมิเตอร์กับแหล่งจ่ายไฟ PC จะสั่งงานเครื่องพวกนี้ผ่านสายต่าง ๆ',
      'บนบอร์ดเองก็มีชิปที่รันโค้ดภาษา C หรือ C++ ส่วนทางซ้ายคือเครื่อง MES กับฐานข้อมูล ที่เก็บผลทุกแผ่นไว้ และค้นได้ด้วย SQL',
      'ประกาศงาน TD ของ Celestica ที่แหลมฉบังระบุ Python และ LabVIEW กับ TestStand ไว้ ส่วนตำแหน่ง Lead ระบุ TestStand กับ LabVIEW เป็นข้อบังคับ',
      'สิ่งที่ควรจำคือ Python มีในทุกประกาศ จึงเป็นตัวแรกที่ควรเริ่มเรียน'],
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB ไป UART แบบนี้คือสายที่ต่อจาก PC ไปบอร์ด ปลายหนึ่งเป็นหัว USB อีกปลายเป็นหัวเสียบหกช่องที่มีสายสีเล็ก ๆ ให้ดูว่าเส้นไหนคือ GND TX RX'}]},
  {t: 'TestStand เรียงขั้นทดสอบ',
    p: 'ตามเอกสารของ NI `TestStand` ใช้สร้างและเรียง **sequence** ของขั้นทดสอบ แต่ละขั้นเรียกโค้ดที่เขียนด้วย LabVIEW, C/C++, .NET หรือ Python แล้วออกรายงานผลให้อัตโนมัติ',
    kv: [['sequence', 'ลำดับขั้นทดสอบที่ลากวางได้'], ['แต่ละขั้น', 'เรียกโค้ดที่เขียนด้วย LabVIEW, C/C++, .NET หรือ Python'], ['รายงาน', 'ออกให้อัตโนมัติ และเก็บลงฐานข้อมูลได้'], ['operator', 'มีหน้าจอแบบง่ายให้ operator กดรัน']],
    mis: ['เก็บคำตอบของเครื่องวัดเป็นข้อความแล้วเอาไปเทียบเกณฑ์ ซึ่งผิด เพราะ **ต้องแปลงด้วย `float()` ก่อน**'],
    q: {q: 'ในหน้านี้ TestStand ทำอะไรให้', o: ['วัดแรงดันเองโดยไม่ต้องมีเครื่องวัด', 'เรียงขั้นทดสอบ เรียกโค้ดแต่ละขั้น และออกรายงาน', 'ซ่อมบอร์ดที่ fail'], a: 1, w: 'TestStand เป็นตัวเรียงและรัน sequence ส่วนการวัดจริงทำโดยโค้ดที่แต่ละขั้นเรียก ผ่านเครื่องวัด'},
    say: ['TestStand คือโปรแกรมที่ใช้เรียงขั้นทดสอบของบอร์ดหนึ่งแผ่นให้เป็นลำดับ ที่เรียกว่า sequence',
      'ดูที่จอของ PC กับกรอบทางขวา ขั้นที่กำลังทำอยู่จะสว่างขึ้นทีละขั้น',
      'ขั้นแรกคือตั้งไฟ PC ส่งคำสั่งผ่านสาย USB ไปที่แหล่งจ่าย ขั้นที่สองคือวัดราง 3V3 โดยส่งคำถามไปที่มิเตอร์ แล้วรอคำตอบกลับมา',
      'แต่ละขั้นเรียกโค้ดที่เขียนแยกไว้ อาจเป็น Python หรือ LabVIEW ก็ได้ TestStand ทำหน้าที่แค่เรียกตามลำดับ',
      'ในตัวอย่าง มิเตอร์วัดได้ 3.302 โวลต์ ซึ่งอยู่ในเกณฑ์ 3.15 ถึง 3.45 โวลต์ ขั้นนี้จึงผ่าน',
      'ขั้นที่สามคุยกับชิปบนบอร์ดผ่าน I2C และขั้นสุดท้ายคือบันทึกผล ซึ่ง TestStand ออกรายงานให้อัตโนมัติ และส่งไปเก็บในฐานข้อมูลได้',
      'จำไว้ว่า TestStand เป็นคนคุมลำดับ ส่วนการวัดจริงเกิดจากโค้ดที่แต่ละขั้นเรียกใช้'],
    photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายไฟบนโต๊ะ: จอแดงซ้ายคือกระแส ขวาคือแรงดัน ไฟ C.V. สีเขียวติดอยู่ และสายแดงดำเสียบที่ขั้ว + กับ − ด้านล่าง ขั้นตั้งไฟของ sequence สั่งเครื่องแบบนี้'}]},
  {t: 'SCPI กับ PyVISA',
    p: '`SCPI` คือชุดคำสั่งที่เป็นข้อความของเครื่องวัด คำที่ลงท้ายด้วย `?` คือ **การถาม** และเครื่องจะตอบกลับเป็นข้อความ `PyVISA` คือไลบรารี Python ที่ใช้ส่งข้อความเหล่านี้ ตัวพิมพ์ใหญ่ในคำสั่งคือรูปย่อ เช่น `MEAS:VOLT:DC?` เท่ากับ `MEASure:VOLTage:DC?`',
    kv: [['สายต่อ', 'USB LAN หรือ GPIB ใช้สายต่างกัน แต่ข้อความที่ส่งเหมือนกัน'], ['ต้องติดตั้ง', 'VISA (NI-VISA หรือ Keysight IO Libraries) หรือใช้ PyVISA-py'], ['ที่อยู่เครื่องจริง', 'ดูจาก `list_resources()`'], ['ตัวอย่างคำตอบ', '`+1.86850000E-03` แปลงแล้วได้ 0.0018685 โวลต์ (จากคู่มือ Keysight 34450A)']],
    mis: ['Python กับ VISA เป็นคนละ **32 บิต 64 บิต** ทำให้หาเครื่องวัดไม่เจอ', 'ไม่ตั้ง `read_termination` ทำให้อ่านค้างหรือได้คำตอบไม่ครบ', 'เกินช่วงวัด มิเตอร์ Keysight ตอบ `±9.9E+37` ถ้าไม่ดักไว้ โปรแกรมอาจถือเป็นค่าจริง'],
    q: {q: "มิเตอร์ตอบ '+1.86850000E-03' ต้องทำอะไรก่อนเอาไปเทียบกับเกณฑ์", o: ['เทียบได้เลย', "แปลงด้วย float() ให้เป็นตัวเลขก่อน", 'ตัดตัว E ออก'], a: 1, w: 'คำตอบที่ได้เป็นข้อความ ต้องแปลงด้วย float() ก่อน จึงได้ตัวเลข 0.0018685'},
    say: ['เวลาเขียนโปรแกรมสั่งเครื่องวัด PC กับเครื่องวัดคุยกันด้วยข้อความธรรมดา ชุดข้อความนี้เรียกว่า SCPI',
      'ดูที่ป้ายที่วิ่งจาก PC ไปหามิเตอร์ ข้อความ MEAS VOLT DC ที่มีเครื่องหมายคำถามต่อท้าย แปลว่าเรากำลังถามค่าแรงดันไฟตรง',
      'ตัวพิมพ์ใหญ่ในคำสั่งคือรูปย่อ MEAS ย่อมาจาก MEASure และ VOLT ย่อมาจาก VOLTage',
      'มิเตอร์ตอบกลับมาเป็นข้อความ บวกหนึ่งจุดแปดหกแปดห้า อี ลบสาม ซึ่งยังไม่ใช่ตัวเลขที่โปรแกรมเอาไปเทียบได้',
      'กรอบทางขวาคือโค้ด Python จากเอกสารของ PyVISA บรรทัดที่สว่างคือบรรทัดที่กำลังทำงาน และ float แปลงข้อความนั้นเป็น 0.0018685 โวลต์',
      'ถ้าค่าที่วัดเกินช่วงของมิเตอร์ Keysight จะตอบเก้าจุดเก้า อี ยกกำลังสามสิบเจ็ด ซึ่งไม่ใช่ค่าจริง เราต้องดักไว้เสมอ',
      'จำไว้ว่าคำตอบของเครื่องวัดเป็นข้อความ ต้องแปลงเป็นตัวเลขก่อนเทียบกับเกณฑ์ทุกครั้ง'],
    photos: [{f: 'dmm.jpg', t: 'มิเตอร์ที่ต่อคอมได้จะมีช่องสื่อสาร เครื่องนี้เขียน RS232C (USB) ไว้ใต้ปุ่ม REL สถานีทดสอบใช้มิเตอร์ตั้งโต๊ะที่ต่อ USB LAN หรือ GPIB แต่ส่งข้อความแบบเดียวกัน'}]},
  {t: 'ผลไปไหน และเรียนอะไรก่อน',
    p: 'เมื่อทดสอบเสร็จ ผลจะถูกส่งเข้าฐานข้อมูลและ `MES` ซึ่ง **ผูกผลกับเลขซีเรียลของบอร์ด** เราค้นผลได้ด้วย `SQL` ส่วนโปรแกรมและเกณฑ์ต้องเก็บเวอร์ชันไว้ใน `Git` ลำดับที่หนังสือแนะนำให้เรียนคือ Python ก่อน แล้วค่อยอ่าน TestStand กับ LabVIEW ของเดิม',
    kv: [['ลำดับที่แนะนำ', 'Python, TestStand LabVIEW, Linux และ shell, SCPI PyVISA, Excel Minitab SQL, แล้ว C# C++ เมื่องานต้องใช้'], ['ที่มาของลำดับ', 'เรียงจากจำนวนประกาศที่ระบุ และงานที่เจอวันแรก ๆ ลำดับจริงของทีมให้ **ถามพี่ที่หน้างาน**'], ['SQL', 'ใช้ค้นผลทดสอบในฐานข้อมูล'], ['Excel Minitab', 'ใช้คำนวณ Cpk GR&R และทำกราฟ']],
    mis: ['แก้โปรแกรมหรือเกณฑ์บนเครื่องผลิต **โดยไม่เก็บเวอร์ชันและไม่ผ่านการอนุมัติ**'],
    q: {q: 'อยากรู้ว่าบอร์ดแผ่นไหน fail ขั้น I2C เมื่อวาน ควรใช้เครื่องมือใด', o: ['SQL ค้นในฐานข้อมูลผลทดสอบ', 'Git', 'LabVIEW'], a: 0, w: 'ผลทดสอบทุกแถวเก็บในฐานข้อมูลและผูกกับซีเรียล SQL จึงค้นได้ว่าแผ่นไหน fail ขั้นไหน'},
    say: ['พอบอร์ดทดสอบเสร็จ ผลของทุกขั้นไม่ได้หายไปไหน แต่ถูกส่งไปเก็บที่ฐานข้อมูลและ MES',
      'ดูที่ป้ายที่วิ่งจาก PC ไปทางซ้ายผ่านสาย LAN ผลแต่ละแถวจะผูกกับเลขซีเรียลของบอร์ด',
      'ตารางในกรอบทางขวาคือผลที่เก็บไว้ ถ้าอยากรู้ว่าแผ่นไหน fail เราเขียน SQL เพื่อค้น เช่นเลือกเฉพาะแถวที่ผลเป็น F',
      'ในตัวอย่างนี้มีแปดแถว และมีสามแถวที่ fail ซึ่งเป็นของบอร์ด A02 กับ A04',
      'ส่วนตัวโปรแกรมทดสอบและเกณฑ์ ต้องเก็บไว้ใน Git ทุกครั้งที่แก้ เพื่อให้ย้อนดูได้ว่าใครแก้อะไร',
      'ลำดับที่หนังสือแนะนำคือ เริ่มจาก Python แล้วอ่าน TestStand กับ LabVIEW ของเดิม ตามด้วย Linux และการสั่งเครื่องวัดด้วย SCPI',
      'ห้ามแก้โปรแกรมหรือเกณฑ์บนเครื่องผลิต โดยไม่เก็บเวอร์ชันและไม่ผ่านการอนุมัติ'],
    photos: [{f: 'server_rack.jpg', t: 'ด้านหลังตู้เซิร์ฟเวอร์: เครื่องแบน ๆ ซ้อนกันเป็นชั้น และสาย LAN สีเขียวต่อเข้าแต่ละเครื่อง กล่อง MES และฐานข้อมูลในภาพของเราคือเครื่องแบบนี้'}]}
];

TDX.add({
  id: 'b1-26',
  title: 'ซอฟต์แวร์ที่ TD ใช้',
  sub: 'งานทดสอบทุกวันวิ่งผ่านซอฟต์แวร์หลายตัว ถ้ารู้ว่า **แต่ละตัวอยู่ตรงไหนและส่งอะไรให้กัน** เราจะอ่านโปรแกรมเดิมและไล่ปัญหาได้เร็วขึ้น',
  cap: 'ชื่อสถานี ค่าที่วัด และตารางผลเป็นตัวอย่าง',
  alt: 'สถานีทดสอบ มี PC มิเตอร์ แหล่งจ่าย บอร์ดบน fixture เครื่อง MES และ Git ต่อสายถึงกัน และกรอบโค้ดทางขวา',
  view: [1040, 460],
  css: `
#scene .x26-o.on .ft,#scene .x26-o.on .fl,#scene .x26-o.on .fr{stroke:var(--y);stroke-width:2.2}
#scene .x26-w{fill:none;stroke:#3b3f45;stroke-width:3.4;stroke-linejoin:round}#scene .x26-w.db{stroke:#2f6fb3}#scene .x26-w.git{stroke:#2f6fb3}
#scene .x26-fl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:6 10;stroke-linecap:round;opacity:0}
#scene .x26-wl{font:500 11.5px var(--mono);fill:var(--ink2)}
#scene .x26-lbls text,#scene .x26-wl{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x26-sl{font:500 10.5px var(--mono);fill:var(--onb);opacity:.75}#scene .x26-sl.on{opacity:1;font-weight:700}
#scene .x26-lcd{fill:var(--gsoft)!important}
#scene .x26-dmm{font:700 12px var(--mono);fill:var(--g)}
#scene .x26-pcb{stroke:#0d3019!important}#scene .x26-pcb.ft{fill:#1f6b3a!important}#scene .x26-pcb.fl{fill:#17532d!important}#scene .x26-pcb.fr{fill:#124424!important}
#scene .x26-tg rect{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.2}#scene .x26-tg text{font:600 12px var(--mono);fill:var(--blue)}
#scene .x26-tg{transition:opacity .3s}
#scene .x26-pk rect{fill:var(--y);stroke:#8a6200}#scene .x26-pk text{font:600 12px var(--mono);fill:#3a2900}
#scene .x26-pk.back rect{fill:var(--gsoft);stroke:var(--g)}#scene .x26-pk.back text{fill:var(--g)}
#scene .x26-pk.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x26-pk.bad text{fill:var(--r)}
#scene .x26-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x26-ph{font:600 14px var(--sans);fill:var(--ink)}
#scene .x26-sm{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x26-code{font:500 12px var(--mono);fill:var(--ink)}
#scene .x26-cl{fill:none}#scene .x26-cl.on{fill:var(--ysoft)}
#scene .x26-out{font:500 12px var(--mono);fill:var(--g)}#scene .x26-out.bad{fill:var(--r)}
#scene .x26-st{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x26-st.on{stroke:var(--y);stroke-width:2.4;fill:var(--ysoft)}#scene .x26-st.bad{stroke:var(--r)}
#scene .x26-sn{font:600 14px var(--sans);fill:var(--ink)}#scene .x26-sn.ok,#scene .x26-sr.ok{fill:var(--g)}#scene .x26-sn.bad,#scene .x26-sr.bad{fill:var(--r)}
#scene .x26-sr{font:700 13px var(--mono)}
#scene .x26-row2{fill:none}#scene .x26-row2.on{fill:var(--ysoft)}
#scene .x26-cell{font:500 13px var(--mono);fill:var(--ink)}#scene .x26-cell.bad{fill:var(--r);font-weight:700}
.x26-row{padding:10px 16px 0}.x26-row>b{font:500 13.5px var(--sans);color:var(--ink2)}.x26-row .defs{padding:6px 0 4px}
.x26-in{padding:12px 16px 4px}.x26-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x26-in input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x26-seq{border-collapse:collapse;margin:10px 16px;width:calc(100% - 32px);font-size:14px}
.x26-seq th{font:500 12.5px var(--mono);color:var(--ink2);text-align:left;padding:6px}.x26-seq td{padding:5px 6px;border-bottom:1px solid var(--line2)}
.x26-seq select,.x26-seq input,.x26-seq button,.x26-lim input{height:34px;border:1px solid var(--line);background:var(--soft);font:500 14px var(--mono);color:var(--ink)}
.x26-seq input{width:86px}.x26-lim{padding:0 16px 8px;font-size:14px}.x26-lim input{width:76px}
.x26-sql{margin:6px 16px 10px;padding:10px 12px;background:var(--soft);border:1px solid var(--line2);font:500 13px/1.5 var(--mono);white-space:pre-wrap;color:var(--ink)}
`,
  steps: STEPS,
  draw(api) { I = api.iso(28, 300, 178); return drawScene(api); },
  before(api, k) {
    G.ep++; G.cu++; nLog = 0; LIVE.wires = []; api.qa('.x26-fl').forEach(el => { el.style.opacity = 0; });
    clearScene(api);
    api.cardB('สิ่งที่ส่งถึงกัน', 'ตัวอย่าง', api.logTable(['#', 'จาก', 'ถึง', 'ข้อความ'], 'กด PLAY'));
    if (k === 0) { panelHead(api, 'ซอฟต์แวร์ในประกาศงาน', 'ป้ายตามหน้า 26'); panel(api, TOOLS.map((t, i) => `<text class="x26-code" x="${14 + (i % 2) * 190}" y="${20 + Math.floor(i / 2) * 50}">${E(t.n)}</text><text class="x26-sm" x="${14 + (i % 2) * 190}" y="${38 + Math.floor(i / 2) * 50}">${E(t.tag)}</text>`).join('')); showTool(api, toolSel); }
    if (k === 1) { panelHead(api, 'TestStand sequence', 'บอร์ด SN A01'); seqPanel(api, -1, 0); scrLines(api, SEQN, -1); }
    if (k === 2) { panelHead(api, 'Python + PyVISA', 'โค้ดจากเอกสาร pyvisa'); codePanel(api, 6, -1); }
    if (k === 3) { panelHead(api, 'ตาราง results ในฐานข้อมูล', 'ทุกแถวผูกกับซีเรียล'); dbPanel(api, 0); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  // play keeps data visibly flowing on the cables that are in use while the teacher talks, and the PC cursor blinks;
  // cue() sends the packets, lights the parts and moves the code/sequence/table for each sentence.
  async play(api, k) {
    if (k === 1) on(api, ['pc']);
    LIVE.wires = [['dmm', 'psu', 'brd', 'db', 'git'], ['psu', 'dmm'], ['dmm'], ['db']][k];
    let n = 0;
    for (;;) {
      await api.tween(1000, e => {
        for (const w of Object.keys(WIRE)) { const el = api.q('#fl-' + w), live = LIVE.wires.includes(w); el.style.opacity = live ? 1 : 0; if (live) el.style.strokeDashoffset = (-(n + e) * 64).toFixed(1); }
      });
      n++;
      if (!talking() && n > 2) break;
    }
    api.qa('.x26-fl').forEach(el => { el.style.opacity = 0; });
  },
  cue(api, k, i) {
    const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api));
  },
  lab: {
    name: 'คุยกับมิเตอร์', run: 'ส่งคำสั่ง',
    say: ['ห้องนี้ให้ลองส่งคำสั่งจริงไปที่มิเตอร์ด้วยสคริปต์ Python',
      'เริ่มจากส่ง star IDN ถาม เพื่อเช็กว่าเรากำลังคุยกับเครื่องถูกตัว',
      'จากนั้นลองปิด read termination แล้วดูว่าสคริปต์อ่านค้าง',
      'ลองเลือกเก็บคำตอบเป็นข้อความ จะเห็นว่า Python หยุดทำงานตอนเทียบกับเกณฑ์',
      'สุดท้ายลองให้สายวัดเกินช่วง แล้วสังเกตว่าค่าเก้าจุดเก้า อี ยกกำลังสามสิบเจ็ดทำให้ผลผิดได้อย่างไร'],
    photos: [{f: 'dmm.jpg', t: 'ช่องเสียบสายสี่ช่องด้านล่าง: ถ้าเสียบผิดช่องหรือตั้งช่วงไม่พอ มิเตอร์จะวัดเกินช่วง และมิเตอร์ Keysight ที่ต่อคอมจะตอบเป็น ±9.9E+37'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; LIVE.wires = []; api.qa('.x26-fl').forEach(el => { el.style.opacity = 0; });
      clearScene(api); on(api, ['pc', 'dmm']); LB.out = null;
      panelHead(api, 'สคริปต์ Python', 'ผลที่พิมพ์ออกมาอยู่ใต้โค้ด'); panel(api, '');
      api.cardB('สิ่งที่ส่งถึงกัน', '', api.logTable(['#', 'จาก', 'ถึง', 'ข้อความ'], 'กด ส่งคำสั่ง'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      G.ep++; G.cu++;
      const code = labCode(), out = labRun();
      const showCode = (cur, extra) => panel(api, `<g transform="translate(14,10)">${code.map((c, i) => `<rect class="x26-cl ${i === cur ? 'on' : ''}" x="0" y="${5 + i * 24}" width="${PW - 28}" height="21"/><text class="x26-code" x="8" y="${20 + i * 24}">${E(c)}</text>`).join('')}${extra || ''}</g>`);
      showCode(0); await api.sleep(500);
      const qi = code.findIndex(c => c.includes('query'));
      showCode(qi);
      await send(api, 'dmm', LQ[LB.q]); api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, 'PC', 'มิเตอร์', `<code>${E(LQ[LB.q])}</code>`]);
      if (out.reply) { if (LB.q) setDmm(api, LB.over ? 'OVLD' : '3.3021 V'); await send(api, 'dmm', out.reply.length > 30 ? out.reply.slice(0, 30) + '…' : out.reply, true, 'back'); api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, 'มิเตอร์', 'PC', `<code>${E(out.reply)}</code>`]); }
      else { const [x, y] = P3(...NODE.dmm); api.chip(x, y - 60, 'รอคำตอบ… ยังไม่รู้ว่าข้อความจบตรงไหน', 'may'); await api.sleep(2000); }
      const bad = out.verdict[1] === 'bad';
      showCode(code.length - 1, out.lines.map((l, i) => `<text class="x26-out ${bad ? 'bad' : ''}" x="8" y="${30 + code.length * 24 + i * 22}">${E(l.length > 50 ? l.slice(0, 50) + '…' : l)}</text>`).join(''));
      const [x, y] = P3(...NODE.pc); api.chip(x - 40, y - 70, out.verdict[0], bad ? 'bad' : '');
      LB.out = out; api.side(labSide(api));
    }
  }
});
}
