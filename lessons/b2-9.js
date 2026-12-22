/* หนังสือ 2 · หน้า 09 อ่าน LabVIEW
   Facts: TestBench/handbook/summary2/p09_labview.py
   Real computation: the Check 3V3 VI itself (V >= low AND V <= high) with values the learner edits,
   data flow timing (a node runs when all inputs arrive: C starts at max(A, B)), error cluster propagation
   (nodes after an error skip their work), and a lab that checks a learner's run order against the wires (topological order). */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- windows (flat drawings, not the real screen) ---------- */
const FP = {x: 12, y: 12, w: 322, h: 302};
const BD = {x: 350, y: 12, w: 678, h: 302};
const LO = {x: 12, y: 326, w: 1016, h: 274};
// block diagram geometry
const T = {v: [392, 80], lo: [392, 170], hi: [392, 250]}; // terminal top-left, 64x34
const GE = {x: 566, y: 98}, LE = {x: 566, y: 208}; // triangles 58 wide, 58 tall
const AND = {x: 704, y: 148, w: 54, h: 70};
const PASS = [826, 166];
const WIRES = {
  v1: [[456, 97], [504, 97], [504, 113], [566, 113]],
  v2: [[504, 113], [504, 223], [566, 223]],
  lo: [[456, 187], [524, 187], [524, 141], [566, 141]],
  hi: [[456, 267], [536, 267], [536, 251], [566, 251]],
  ge: [[624, 127], [664, 127], [664, 165], [704, 165]],
  le: [[624, 237], [664, 237], [664, 201], [704, 201]],
  and: [[758, 183], [826, 183]]};
let V = {v: 3.302, lo: 3.17, hi: 3.43};
const calc = () => { const ge = V.v >= V.lo, le = V.v <= V.hi; return {ge, le, pass: ge && le}; };
const tf = b => b ? 'T' : 'F';

/* ---------- lower strip per step ---------- */
const tx = (x, y, s, c = '', ex = '') => `<text class="${c}" x="${x}" y="${y}" ${ex}>${E(s)}</text>`;
const PY = ['def check_3v3(v_meas, low, high):      # VI = ฟังก์ชัน  control = ค่าที่ส่งเข้า',
  '    ge = v_meas >= low                     # node ≥',
  '    le = v_meas <= high                    # node ≤',
  '    passed = ge and le                     # node AND',
  '    return passed                          # indicator = ค่าที่ return หรือแสดง'];
function loPy() {
  let s = `<rect class="x9-pan" x="${LO.x}" y="${LO.y}" width="${LO.w}" height="${LO.h}" rx="6"/>` + tx(LO.x + 14, LO.y + 22, 'block diagram นี้ ถ้าเขียนเป็น Python ในหัว (ช่วยจำ ไม่ใช่การแปลตรงตัวทุกกรณี)', 'x9-h');
  s += `<rect class="x9-code" x="${LO.x + 14}" y="${LO.y + 36}" width="${LO.w - 28}" height="${PY.length * 22 + 20}" rx="6"/><rect class="x9-cur" id="x9cur" x="${LO.x + 16}" y="${LO.y + 44}" width="${LO.w - 32}" height="20" opacity="0"/>`;
  PY.forEach((l, i) => { s += `<text class="x9-py" x="${LO.x + 28}" y="${LO.y + 59 + i * 22}">${E(l)}</text>`; });
  const y = LO.y + 186;
  [['control', 'ขอบหนา ส่งค่าเข้าโค้ด', 'thick'], ['indicator', 'ขอบบาง รับผลมาแสดง', 'thin'], ['terminal', 'ช่องเดียวกันที่โผล่บน block diagram', 'term']].forEach(([a, b, c], k) => {
    const x = LO.x + 14 + k * 334;
    s += `<rect class="x9-lg ${c}" id="x9lg${k}" x="${x}" y="${y}" width="320" height="64" rx="6"/>` + tx(x + 16, y + 26, a, 'x9-b') + tx(x + 16, y + 48, b, 'x9-m');
  });
  return s;
}
const WT = [['ทศนิยม (DBL)', '#e8731a', 3, ''], ['จำนวนเต็ม (I32)', '#2440c4', 3, ''], ['ข้อความ (string)', '#d6338a', 3, ''], ['จริง/เท็จ (Boolean)', '#17803d', 3, ''], ['array ทศนิยม', '#e8731a', 6.5, ''], ['สายขาด', '#1d2328', 2.4, '7 6']];
function loWires() {
  let s = `<rect class="x9-pan" x="${LO.x}" y="${LO.y}" width="${LO.w}" height="${LO.h}" rx="6"/>` + tx(LO.x + 14, LO.y + 22, 'สีและความหนาของสายบอกชนิดข้อมูล', 'x9-h');
  WT.forEach(([n, c, w, d], k) => {
    const y = LO.y + 54 + k * 34, x0 = LO.x + 24, x1 = LO.x + 300;
    s += `<g class="x9-wrow" id="x9wr${k}"><rect x="${LO.x + 12}" y="${y - 16}" width="560" height="32" rx="4"/><line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" style="stroke:${c};stroke-width:${w}${d ? ';stroke-dasharray:' + d : ''}"/>${tx(x1 + 20, y + 5, n, 'x9-b', `style="fill:${k === 5 ? '#b42318' : c}!important"`)}</g>`;
    if (k === 5) s += `<path class="x9-x" d="M${(x0 + x1) / 2 - 8} ${y - 8} l16 16 M${(x0 + x1) / 2 + 8} ${y - 8} l-16 16"/>`;
    else s += `<circle class="x9-wd" id="x9wd${k}" r="${w > 4 ? 5.5 : 4.2}" cy="${y}" cx="${x0}" style="fill:${c}"/>`;
  });
  const bx = LO.x + 620, by = LO.y + 50;
  s += `<rect class="x9-wl" x="${bx}" y="${by}" width="380" height="200" rx="6"/>` + tx(bx + 16, by + 26, 'ปุ่ม Run แตก = VI รันไม่ได้', 'x9-b');
  s += `<g id="x9run"><path class="x9-runok" d="M${bx + 24} ${by + 44} l34 18 -34 18z"/></g><g id="x9runb" opacity="0"><path class="x9-runbad" d="M${bx + 24} ${by + 44} l14 7 -4 6 6 4 -16 1z M${bx + 42} ${by + 56} l16 6 -34 18 6 -12 6 2z"/></g>`;
  s += tx(bx + 76, by + 68, 'คลิกปุ่มนี้เพื่อเปิด Error List', 'x9-m');
  s += `<rect class="x9-el" id="x9el" x="${bx + 16}" y="${by + 96}" width="348" height="86" rx="4" opacity=".25"/>` + `<g id="x9elt" opacity=".25">${tx(bx + 28, by + 120, 'Error List', 'x9-b')}${tx(bx + 28, by + 144, 'ดับเบิลคลิกรายการ แล้วไปที่จุดผิด', 'x9-m')}${tx(bx + 28, by + 166, 'แก้สายขาดก่อนรัน', 'x9-m')}</g>`;
  return s;
}
const DN = {A: [LO.x + 40, LO.y + 50], B: [LO.x + 40, LO.y + 140], C: [LO.x + 250, LO.y + 95], D: [LO.x + 440, LO.y + 95]};
function loFlow() {
  let s = `<rect class="x9-pan" x="${LO.x}" y="${LO.y}" width="${LO.w}" height="${LO.h}" rx="6"/>` + tx(LO.x + 14, LO.y + 22, 'node รันเมื่อข้อมูลเข้าครบทุกขา (ตัวอย่าง A B C D)', 'x9-h');
  const n = (k, [x, y]) => `<rect class="x9-node" id="x9n${k}" x="${x}" y="${y}" width="96" height="48" rx="6"/>` + tx(x + 48, y + 30, k, 'x9-nb', 'text-anchor="middle"');
  s += `<polyline class="x9-w dbl" points="${DN.A[0] + 96},${DN.A[1] + 24} ${DN.A[0] + 150},${DN.A[1] + 24} ${DN.A[0] + 150},${DN.C[1] + 14} ${DN.C[0]},${DN.C[1] + 14}"/>`;
  s += `<polyline class="x9-w i32" points="${DN.B[0] + 96},${DN.B[1] + 24} ${DN.B[0] + 150},${DN.B[1] + 24} ${DN.B[0] + 150},${DN.C[1] + 34} ${DN.C[0]},${DN.C[1] + 34}"/>`;
  s += `<polyline class="x9-w dbl" points="${DN.C[0] + 96},${DN.C[1] + 24} ${DN.D[0]},${DN.D[1] + 24}"/>`;
  for (const k of 'ABCD') s += n(k, DN[k]);
  for (let i = 0; i < 3; i++) s += `<circle class="x9-fd" id="x9fd${i}" r="6" opacity="0"/>`;
  s += tx(LO.x + 20, LO.y + 222, 'C รอจนข้อมูลจาก A และ B มาครบ แล้วจึงรัน', 'x9-n') + tx(LO.x + 20, LO.y + 246, 'A กับ B ไม่มีสายถึงกัน อันไหนรันก่อนก็ได้', 'x9-n');
  const tl = LO.x + 600;
  s += `<rect class="x9-wl" x="${tl}" y="${LO.y + 40}" width="400" height="214" rx="6"/>` + tx(tl + 14, LO.y + 64, 'เวลา (มิลลิวินาที ตัวอย่าง)', 'x9-b');
  for (const [k, i] of [['A', 0], ['B', 1], ['C', 2], ['D', 3]]) s += tx(tl + 18, LO.y + 98 + i * 36, k, 'x9-nb') + `<rect class="x9-trk" x="${tl + 44}" y="${LO.y + 84 + i * 36}" width="330" height="18"/><rect class="x9-tb" id="x9tb${k}" x="${tl + 44}" y="${LO.y + 84 + i * 36}" width="0" height="18"/><text class="x9-tlt" id="x9tt${k}" x="${tl + 50}" y="${LO.y + 98 + i * 36}"></text>`;
  return s;
}
const EC = ['VISA Open', 'VISA Write', 'VISA Read', 'VISA Close', 'Simple Error Handler'];
const ECX = k => LO.x + 20 + k * 124;
function loErr() {
  let s = `<rect class="x9-pan" x="${LO.x}" y="${LO.y}" width="${LO.w}" height="${LO.h}" rx="6"/>` + tx(LO.x + 14, LO.y + 22, 'สาย error ร้อยผ่านทุกตัว จากซ้ายสุดไปขวาสุด', 'x9-h');
  const y = LO.y + 44;
  for (let k = 0; k < 5; k++) {
    const x = ECX(k), last = k === 4;
    s += `<rect class="x9-node${last ? ' h' : ''}" id="x9e${k}" x="${x}" y="${y}" width="100" height="56" rx="6"/>` + tx(x + 50, y + 24, EC[k].split(' ').slice(0, last ? 2 : 1).join(' '), 'x9-m', 'text-anchor="middle"') + tx(x + 50, y + 42, last ? 'Handler' : EC[k].split(' ')[1], 'x9-m', 'text-anchor="middle"');
    s += tx(x + 50, y + 74, '', 'x9-sk', `text-anchor="middle" id="x9es${k}"`);
    if (k < 4) {
      if (k < 3) s += `<line class="x9-ses" x1="${x + 100}" y1="${y + 16}" x2="${x + 124}" y2="${y + 16}"/>`;
      s += `<line class="x9-ew" id="x9ew${k}" x1="${x + 100}" y1="${y + 42}" x2="${x + 124}" y2="${y + 42}"/>`;
    }
  }
  s += `<circle class="x9-ed" id="x9ed" r="7" opacity="0"/>`;
  s += tx(LO.x + 20, LO.y + 140, 'สายบน = VISA session', 'x9-m', 'style="fill:#7c3aed!important"') + tx(LO.x + 220, LO.y + 140, 'สายล่างเส้นหนา = error cluster', 'x9-m', 'style="fill:#a07800!important"');
  const cx = LO.x + 20, cy = LO.y + 154;
  s += `<rect class="x9-cl" x="${cx}" y="${cy}" width="300" height="106" rx="6"/>` + tx(cx + 12, cy + 22, 'ข้างใน error cluster', 'x9-b');
  [['TF', 'status', 'จริงหรือเท็จ', '#17803d'], ['I32', 'code', 'เลข 32 บิต', '#2440c4'], ['abc', 'source', 'ข้อความ เกิดที่ไหน', '#d6338a']].forEach(([a, b, c, col], k) => { const yy = cy + 36 + k * 22; s += `<rect x="${cx + 12}" y="${yy}" width="38" height="17" rx="8" fill="#fff" stroke="${col}"/>` + tx(cx + 31, yy + 13, a, 'x9-sk', `text-anchor="middle" style="fill:${col}!important"`) + tx(cx + 58, yy + 13, b, 'x9-m', `style="fill:${col}!important"`) + tx(cx + 122, yy + 13, c, 'x9-m') + tx(cx + 260, yy + 13, '', 'x9-sk', `id="x9cv${k}" text-anchor="middle"`); });
  // subVI icon with connector pane
  const sx = LO.x + 360, sy = LO.y + 160;
  s += tx(sx, sy + 8, 'subVI = ฟังก์ชัน', 'x9-b');
  s += `<rect class="x9-sub" id="x9sub" x="${sx + 110}" y="${sy + 20}" width="70" height="70"/>`;
  for (let i = 1; i < 4; i++) s += `<line class="x9-cp" x1="${sx + 110}" y1="${sy + 20 + i * 17.5}" x2="${sx + 128}" y2="${sy + 20 + i * 17.5}"/><line class="x9-cp" x1="${sx + 162}" y1="${sy + 20 + i * 17.5}" x2="${sx + 180}" y2="${sy + 20 + i * 17.5}"/>`;
  s += `<line class="x9-cp" x1="${sx + 128}" y1="${sy + 20}" x2="${sx + 128}" y2="${sy + 90}"/><line class="x9-cp" x1="${sx + 162}" y1="${sy + 20}" x2="${sx + 162}" y2="${sy + 90}"/>` + tx(sx + 145, sy + 52, 'อ่าน', 'x9-sk', 'text-anchor="middle"') + tx(sx + 145, sy + 66, '3V3', 'x9-sk', 'text-anchor="middle"');
  s += `<line x1="${sx + 60}" y1="${sy + 45}" x2="${sx + 110}" y2="${sy + 45}" class="x9-w i32"/>` + tx(sx + 56, sy + 49, 'ช่อง', 'x9-m', 'text-anchor="end"');
  s += `<line x1="${sx + 60}" y1="${sy + 75}" x2="${sx + 110}" y2="${sy + 75}" class="x9-ewl"/>` + tx(sx + 56, sy + 79, 'error in', 'x9-m', 'text-anchor="end"');
  s += `<line x1="${sx + 180}" y1="${sy + 45}" x2="${sx + 226}" y2="${sy + 45}" class="x9-w dbl"/>` + tx(sx + 230, sy + 49, 'แรงดัน', 'x9-m');
  s += `<line x1="${sx + 180}" y1="${sy + 75}" x2="${sx + 226}" y2="${sy + 75}" class="x9-ewl"/>` + tx(sx + 230, sy + 79, 'error out', 'x9-m');
  s += tx(sx, sy + 110, 'ขาเข้ามักอยู่ซ้าย ขาออกอยู่ขวา ดับเบิลคลิกเปิดดูข้างใน', 'x9-m');
  return s;
}
const LOS = [loPy, loWires, loFlow, loErr];
function loSet(api, k) { const g = api.q('#x9lo'); if (g) g.innerHTML = (typeof k === 'number' ? LOS[k] : k)(); }

/* ---------- block diagram drawing (values update) ---------- */
function bdVals(api, show = true) {
  const c = calc(), set = (id, t, cls) => { const e = api.q('#' + id); if (!e) return; e.textContent = show ? t : ''; if (cls) e.setAttribute('class', 'x9-tag ' + cls); };
  set('x9tv', V.v.toFixed(3)); set('x9tlo', V.lo.toFixed(2)); set('x9thi', V.hi.toFixed(2));
  set('x9tge', tf(c.ge), c.ge ? 'g' : 'r'); set('x9tle', tf(c.le), c.le ? 'g' : 'r'); set('x9tand', tf(c.pass), c.pass ? 'g' : 'r');
}
function fpVals(api, lit) {
  const c = calc();
  const t = (id, v) => { const e = api.q('#' + id); if (e) e.textContent = v; };
  t('x9fv', V.v.toFixed(3)); t('x9flo', V.lo.toFixed(2)); t('x9fhi', V.hi.toFixed(2));
  const led = api.q('#x9led'); if (led) led.setAttribute('class', 'x9-led ' + (lit == null ? '' : lit ? (c.pass ? 'on' : 'off') : ''));
}
const nodeOn = (api, ids, on = true) => ids.forEach(id => api.q('#' + id)?.classList.toggle('fire', on));

/* ---------- data flow animation on the block diagram ---------- */
let fTok = 0, dTok = 0, eTok = 0;
const dotsOn = (api, ids, cls) => ids.map((id, i) => { const d = api.q('#x9d' + i); d.setAttribute('class', 'x9-dot ' + cls[i]); return api.along(d, WIRES[id], 900, true).then(() => d.setAttribute('class', 'x9-dot')); });
async function flowOnce(api, slow = 1) {
  const tok = ++fTok;
  nodeOn(api, ['x9ge', 'x9le', 'x9and', 'x9pass'], false); bdVals(api, false); fpVals(api, false);
  nodeOn(api, ['x9tmv', 'x9tmlo', 'x9tmhi']);
  await Promise.all(dotsOn(api, ['v1', 'v2', 'lo', 'hi'], ['o', 'o', 'o', 'o']));
  if (tok !== fTok) return;
  nodeOn(api, ['x9tmv', 'x9tmlo', 'x9tmhi'], false);
  const e = api.q('#x9tv'); if (e) { e.textContent = V.v.toFixed(3); api.q('#x9tlo').textContent = V.lo.toFixed(2); api.q('#x9thi').textContent = V.hi.toFixed(2); }
  nodeOn(api, ['x9ge', 'x9le']); await api.sleep(450 * slow); if (tok !== fTok) return;
  const c = calc(); api.q('#x9tge').textContent = tf(c.ge); api.q('#x9tge').setAttribute('class', 'x9-tag ' + (c.ge ? 'g' : 'r')); api.q('#x9tle').textContent = tf(c.le); api.q('#x9tle').setAttribute('class', 'x9-tag ' + (c.le ? 'g' : 'r'));
  await Promise.all(dotsOn(api, ['ge', 'le'], ['g', 'g']));
  if (tok !== fTok) return;
  nodeOn(api, ['x9ge', 'x9le'], false); nodeOn(api, ['x9and']); await api.sleep(400 * slow); if (tok !== fTok) return;
  api.q('#x9tand').textContent = tf(c.pass); api.q('#x9tand').setAttribute('class', 'x9-tag ' + (c.pass ? 'g' : 'r'));
  await Promise.all(dotsOn(api, ['and'], ['g']));
  if (tok !== fTok) return;
  nodeOn(api, ['x9and'], false); nodeOn(api, ['x9pass']); fpVals(api, true);
  await api.sleep(700 * slow);
  nodeOn(api, ['x9pass'], false);
}
const M = {loop: true};
let dash = 0;
async function ambient(api, extra) {
  do { await Promise.all([flowOnce(api), api.sleep(3400), extra ? extra() : null]); } while (talking());
}
const errDash = api => api.tween(3400, (e, k) => { dash = (dash + 1.2) % 40; api.qa('.x9-ew').forEach(w => w.setAttribute('stroke-dashoffset', (-dash).toFixed(1))); });
function pyLine(api, i) { const c = api.q('#x9cur'); if (!c) return; c.setAttribute('opacity', i < 0 ? 0 : 1); if (i >= 0) c.setAttribute('y', LO.y + 44 + i * 22); }
const hp = (api, ids) => api.qa('.x9-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
function maps(api, on) { api.qa('.x9-map').forEach(e => e.setAttribute('opacity', on ? 1 : 0)); }

/* ---------- step 1: wires ---------- */
async function wireDots(api, ms) { await api.tween(ms, (e, k) => { for (let i = 0; i < 5; i++) { const d = api.q('#x9wd' + i); if (d) d.setAttribute('cx', (LO.x + 24 + ((k * 3 + i * .17) % 1) * 276).toFixed(1)); } }); }
function broken(api, on) {
  api.q('#x9runb')?.setAttribute('opacity', on ? 1 : 0); api.q('#x9run')?.setAttribute('opacity', on ? 0 : 1);
  api.q('#x9el')?.setAttribute('opacity', on ? 1 : .25); api.q('#x9elt')?.setAttribute('opacity', on ? 1 : .25);
  api.q('#x9brk')?.setAttribute('opacity', on ? 1 : 0); api.q('#x9wlo')?.setAttribute('opacity', on ? 0 : 1);
  api.q('#x9runtb')?.setAttribute('class', on ? 'x9-runbad' : 'x9-runok');
}
const wHot = (api, k) => api.qa('.x9-wrow').forEach((e, j) => e.classList.toggle('on', j === k));

/* ---------- step 2: data flow timing ---------- */
let df = {a: 300, b: 120, c: 80, d: 50};
const dfTimes = () => { const cs = Math.max(df.a, df.b), ds = cs + df.c; return {A: [0, df.a], B: [0, df.b], C: [cs, cs + df.c], D: [ds, ds + df.d], end: ds + df.d}; };
function dfBars(api, upto = Infinity) {
  const t = dfTimes(), sc = 330 / Math.max(600, t.end);
  for (const k of 'ABCD') {
    const [a, b] = t[k], bb = Math.min(b, upto), w = Math.max(0, bb - a) * sc, e = api.q('#x9tb' + k), tt = api.q('#x9tt' + k);
    if (e) { e.setAttribute('x', (LO.x + 644 + a * sc).toFixed(1)); e.setAttribute('width', w.toFixed(1)); }
    if (tt) { tt.setAttribute('x', (LO.x + 650 + a * sc).toFixed(1)); tt.textContent = upto >= b ? `${a} ถึง ${b}` : ''; }
  }
}
async function dfRun(api) {
  const t = dfTimes(), tok = ++dTok, sc = 3.2;
  api.qa('[id^=x9n]').forEach(e => e.classList.remove('fire', 'done'));
  dfBars(api, 0);
  const node = (k, c) => { const e = api.q('#x9n' + k); if (e) { e.classList.toggle('fire', c === 'fire'); e.classList.toggle('done', c === 'done'); } };
  const wireDot = (i, pts) => { const d = api.q('#x9fd' + i); if (!d) return Promise.resolve(); d.setAttribute('opacity', 1); return api.along(d, pts, 600).then(() => d.setAttribute('opacity', 0)); };
  const toC1 = [[DN.A[0] + 96, DN.A[1] + 24], [DN.A[0] + 150, DN.A[1] + 24], [DN.A[0] + 150, DN.C[1] + 14], [DN.C[0], DN.C[1] + 14]];
  const toC2 = [[DN.B[0] + 96, DN.B[1] + 24], [DN.B[0] + 150, DN.B[1] + 24], [DN.B[0] + 150, DN.C[1] + 34], [DN.C[0], DN.C[1] + 34]];
  const toD = [[DN.C[0] + 96, DN.C[1] + 24], [DN.D[0], DN.D[1] + 24]];
  node('A', 'fire'); node('B', 'fire');
  const ev = [['B', t.B[1]], ['A', t.A[1]]].sort((x, y) => x[1] - y[1]);
  let now = 0;
  for (const [k, at] of ev) {
    await api.tween((at - now) * sc, (e, kk) => dfBars(api, now + (at - now) * kk)); if (tok !== dTok) return; now = at;
    node(k, 'done'); fire(wireDot(k === 'A' ? 0 : 1, k === 'A' ? toC1 : toC2));
    api.chip(DN.C[0] - 20, DN.C[1] - 16, now < Math.max(df.a, df.b) ? `C ยังรอ: ได้ข้อมูลจาก ${k} แล้ว ขาดอีกขา` : 'ข้อมูลครบสองขา C เริ่มรัน', now < Math.max(df.a, df.b) ? 'may' : '');
  }
  node('C', 'fire');
  await api.tween(df.c * sc, (e, kk) => dfBars(api, now + df.c * kk)); if (tok !== dTok) return; now += df.c;
  node('C', 'done'); await wireDot(2, toD); node('D', 'fire');
  await api.tween(df.d * sc, (e, kk) => dfBars(api, now + df.d * kk)); now += df.d;
  node('D', 'done'); dfBars(api);
}

/* ---------- step 3: error chain ---------- */
let ec = {at: -1, warn: false, handler: true};
async function ecRun(api) {
  const tok = ++eTok, d = api.q('#x9ed');
  for (let k = 0; k < 5; k++) { api.q('#x9e' + k)?.classList.remove('fire', 'skip', 'bad', 'warn'); const s = api.q('#x9es' + k); if (s) s.textContent = ''; if (k < 4) api.q('#x9ew' + k)?.classList.remove('bad'); }
  api.q('#x9e4')?.setAttribute('opacity', ec.handler ? 1 : .25);
  setCl(api, null);
  let err = false;
  for (let k = 0; k < 5; k++) {
    if (k === 4 && !ec.handler) break;
    const n = api.q('#x9e' + k), s = api.q('#x9es' + k);
    if (k === 4) { n?.classList.add('fire'); await api.sleep(500); if (tok !== eTok) return; n?.classList.remove('fire'); if (s) s.textContent = err ? 'แสดง error' : ec.warn ? 'แสดงคำเตือน' : 'ไม่มี error'; if (err) n?.classList.add('bad'); break; }
    if (err) { n?.classList.add('skip'); if (s) s.textContent = 'ข้ามงาน'; }
    else {
      n?.classList.add('fire'); if (k === 2) fire(dmmTalk(api)); if (k === 1) fire(dmmTalk(api, true));
      await api.sleep(700); if (tok !== eTok) return; n?.classList.remove('fire');
      if (k === ec.at) { err = true; n?.classList.add('bad'); if (s) s.textContent = 'error ที่นี่'; setCl(api, {status: 'T', code: '≠ 0', src: EC[k]}); }
      else if (ec.warn && k === 2) { n?.classList.add('warn'); if (s) s.textContent = 'คำเตือน'; setCl(api, {status: 'F', code: '≠ 0', src: EC[k]}); }
      else if (s) s.textContent = 'ทำงานแล้ว';
    }
    if (k < 4) {
      const w = api.q('#x9ew' + k); if (err) w?.classList.add('bad');
      if (d) { d.setAttribute('opacity', 1); d.setAttribute('class', 'x9-ed ' + (err ? 'r' : '')); await api.along(d, [[ECX(k) + 100, LO.y + 86], [ECX(k) + 124, LO.y + 86]], 350); d.setAttribute('opacity', 0); }
    }
    if (tok !== eTok) return;
  }
  if (!ec.handler && err) { api.chip(ECX(3), LO.y + 128, 'ไม่ต่อ error out: error เงียบหาย ไม่มีใครเห็น', 'bad'); }
}
function setCl(api, c) { const v = c ? [c.status, c.code, c.src] : ['F', '0', '']; for (let k = 0; k < 3; k++) { const e = api.q('#x9cv' + k); if (e) e.textContent = v[k]; } }
async function dmmTalk(api, out) { const d = api.q('#x9dm'); if (!d) return; d.setAttribute('opacity', 1); const a = I.P(...DMM_IN), b = [ECX(out ? 1 : 2) + 50, LO.y + 44]; await api.along(d, out ? [b, a] : [a, b], 600); d.setAttribute('opacity', 0); if (!out) { const r = api.q('#x9dmv'); if (r) r.textContent = ec.at === 2 ? '----' : '3.302'; } }
let I; const DMM_IN = [1, 1.3, 2.2];

/* ---------- step cards ---------- */
function cardVI(api) {
  const c = calc();
  api.cardA('ลองป้อนค่าบน front panel', 'Check 3V3.vi (ตัวอย่าง)', `<div class="x9-in">${[['v', 'V meas'], ['lo', 'low'], ['hi', 'high']].map(([k, n]) => `<label>${n}<input id="x9i_${k}" value="${V[k]}" inputmode="decimal" autocomplete="off"></label>`).join('')}</div>
   <p class="defnote">≥ low ได้ <b>${tf(c.ge)}</b> และ ≤ high ได้ <b>${tf(c.le)}</b> แล้ว AND ได้ <b>${tf(c.pass)}</b> ไฟ Pass ${c.pass ? api.res('ติด', 'ok') : api.res('ไม่ติด', 'bad')}</p>
   <div class="defs" style="padding-top:0"><button id="x9go">รัน VI ดูข้อมูลวิ่งตามสาย</button></div>`);
  api.A.oninput = e => { const m = /^x9i_(\w+)$/.exec(e.target.id); if (!m) return; const v = parseFloat(e.target.value); if (!isNaN(v)) { V[m[1]] = v; } const pos = e.target.selectionStart, raw = e.target.value; cardVI(api); const el = document.getElementById(e.target.id); el.value = raw; el.focus(); el.setSelectionRange(pos, pos); fpVals(api, null); bdVals(api); };
  api.A.onclick = e => { if (e.target.closest('#x9go')) fire(flowOnce(api)); };
}
let wq = 0;
const WQ = [{c: '#e8731a', w: 3, d: '', a: 0}, {c: '#d6338a', w: 3, d: '', a: 2}, {c: '#e8731a', w: 6.5, d: '', a: 4}, {c: '#17803d', w: 3, d: '', a: 3}, {c: '#2440c4', w: 3, d: '', a: 1}, {c: '#1d2328', w: 2.4, d: '7 6', a: 5}];
let wAns = -1;
function cardWire(api) {
  const q = WQ[wq];
  api.cardA('สายเส้นนี้เป็นข้อมูลชนิดไหน', `ข้อ ${wq + 1} จาก ${WQ.length}`, `<svg class="x9-qs" viewBox="0 0 300 40"><line x1="10" y1="20" x2="290" y2="20" style="stroke:${q.c};stroke-width:${q.w}${q.d ? ';stroke-dasharray:' + q.d : ''}"/>${q.a === 5 ? '<path d="M142 12 l16 16 M158 12 l-16 16" stroke="#d23a3a" stroke-width="3"/>' : ''}</svg>
   <div class="defs" style="padding-top:4px">${WT.map(([n], k) => `<button data-w="${k}" aria-pressed="${wAns === k}">${n}</button>`).join('')}</div>
   <p class="defnote">${wAns < 0 ? 'ดูทั้งสีและความหนาของสาย' : wAns === q.a ? api.res('ถูก', 'ok') + ' ' + (q.a === 4 ? 'array ใช้สีเดียวกับชนิดข้างใน แต่สายหนาขึ้น' : q.a === 5 ? 'สายขาดต้องแก้ก่อนรัน' : 'สีบอกชนิดข้อมูล') : api.res('ยังไม่ใช่', 'bad') + ' ' + (q.c === '#e8731a' ? 'สีส้มคือทศนิยม ลองดูความหนาด้วย' : 'เทียบสีกับตารางในภาพ')}</p>
   <div class="defs" style="padding-top:0"><button id="x9nx">ข้อถัดไป</button></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-w]'); if (b) { wAns = +b.dataset.w; cardWire(api); wHot(api, wAns); return; } if (e.target.closest('#x9nx')) { wq = (wq + 1) % WQ.length; wAns = -1; cardWire(api); wHot(api, -1); } };
}
function cardFlow(api) {
  const t = dfTimes();
  api.cardA('C เริ่มเมื่อไร', 'เปลี่ยนเวลาที่ A และ B ใช้', `${[['a', 'A ใช้เวลา'], ['b', 'B ใช้เวลา']].map(([k, n]) => `<label class="sl">${n} <input id="x9t_${k}" type="range" min="20" max="500" step="10" value="${df[k]}"> <b>${df[k]} ms</b></label>`).join('')}
   <p class="defnote">C เริ่มที่ <b>${t.C[0]} ms</b> คือค่าที่มากกว่าระหว่าง A (${df.a}) กับ B (${df.b}) เพราะต้องรอข้อมูลครบสองขา แล้ว D เริ่มที่ <b>${t.D[0]} ms</b> หลัง C ส่งผลออกมา</p>
   <div class="defs" style="padding-top:0"><button id="x9df">รันดูตามสาย</button></div>`);
  api.A.oninput = e => { const m = /^x9t_(\w)$/.exec(e.target.id); if (!m) return; df[m[1]] = +e.target.value; cardFlow(api); dfBars(api); document.getElementById(e.target.id).focus(); };
  api.A.onclick = e => { if (e.target.closest('#x9df')) fire(dfRun(api)); };
}
function cardErr(api) {
  const btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(ec[k]) === String(v)}">${s}</button>`;
  const at = ec.at;
  api.cardA('error เกิดตรงไหน แล้วตัวต่อไปทำอะไร', 'เลือกแล้วกดรัน', `<div class="defs">${btn('at', -1, 'ไม่มี error')}${btn('at', 0, 'ที่ VISA Open')}${btn('at', 1, 'ที่ VISA Write')}${btn('at', 2, 'ที่ VISA Read')}</div>
   <div class="defs" style="padding-top:0">${btn('handler', true, 'ต่อ error out ไปที่ Simple Error Handler')}${btn('handler', false, 'ปล่อย error out ไม่ต่อ')}${btn('warn', true, 'มีคำเตือนที่ Read')}${btn('warn', false, 'ไม่มีคำเตือน')}<button id="x9ec">รัน</button></div>
   <p class="defnote">${at < 0 ? (ec.warn ? 'status เป็นเท็จ แต่ code ไม่ใช่ 0 แปลว่าเป็นคำเตือน (warning)' : 'ทุกตัวทำงานครบ') : `ตัวหลัง ${EC[at]} ได้ error เข้ามา จึง <b>ข้ามงานของตัวเองแล้วส่ง error ต่อ</b> ${ec.handler ? 'แล้ว Simple Error Handler แสดงให้คนเห็น' : '<b class="x9-hot">ถ้าไม่ต่อ error out ไว้ error จะเงียบหาย</b>'}`}</p>`);
  api.A.onclick = e => { if (e.target.closest('#x9ec')) { fire(ecRun(api)); return; } const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; ec[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : +v; if (b.dataset.k === 'at' && +v >= 0) ec.warn = false; cardErr(api); };
}
const CARDS = [cardVI, cardWire, cardFlow, cardErr];

/* ---------- card B ---------- */
const PYMAP = [['VI / subVI', 'ไฟล์โปรแกรม / ฟังก์ชัน'], ['control', 'ค่าที่ส่งเข้าฟังก์ชัน'], ['indicator', 'ค่าที่ return หรือ print'], ['wire', 'ตัวแปรที่ส่งต่อกัน'], ['While Loop, For Loop', '<code>while</code>, <code>for</code>'], ['Case Structure', '<code>if</code> / <code>elif</code>'], ['error cluster', 'exception กับ <code>try/except</code>']];
const pyB = (api, hot = -1) => api.cardB('LabVIEW เทียบกับ Python', 'ช่วยจำ ไม่ใช่แปลตรงตัว', `<div class="mes"><table><tbody>${PYMAP.map((r, i) => `<tr class="${i === hot ? 'x9-hotrow' : ''}"><td style="white-space:nowrap;width:auto">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div>`);

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x9hfp', 'x9hbd']); a.chip(FP.x + 20, FP.y + FP.h - 10, 'ไฟล์ .vi หนึ่งตัวมีสองหน้า'); M.loop = true; },
   a => { hp(a, ['x9hfp']); a.chip(FP.x + 20, FP.y + 58, 'front panel: หน้าที่คนเห็น'); nodeOn(a, ['x9fcv']); setTimeout(() => nodeOn(a, ['x9fcv'], false), 1800); },
   a => { hp(a, ['x9hbd']); a.chip(BD.x + 240, BD.y + 290, 'block diagram: โค้ดที่วาดเป็นภาพ'); },
   a => { maps(a, true); a.chip(FP.x + 150, FP.y + 136, 'ช่องเดียวกันโผล่ทั้งสองหน้า = terminal'); a.qa('#x9lo .x9-lg').forEach((e, j) => e.classList.toggle('on', j === 2)); },
   a => { maps(a, false); a.qa('#x9lo .x9-lg').forEach((e, j) => e.classList.toggle('on', j < 2)); a.chip(FP.x + 150, FP.y + 136, 'control ขอบหนา  indicator ขอบบาง'); nodeOn(a, ['x9fcv', 'x9fled']); setTimeout(() => nodeOn(a, ['x9fcv', 'x9fled'], false), 2400); },
   a => { fire((async () => { for (const i of [0, 1, 2, 3, 4]) { pyLine(a, i); await a.sleep(1100); } })()); pyB(a, 0); a.chip(LO.x + 600, LO.y + 22, 'อ่านเหมือนฟังก์ชัน Python'); },
   a => { V.v = 3.302; cardVI(a); fpVals(a, null); a.chip(BD.x + 240, BD.y + 290, '3.302 อยู่ระหว่าง 3.17 กับ 3.43: AND ได้ T'); fire((async () => { await a.sleep(2600); V.v = 3.12; cardVI(a); fpVals(a, null); a.chip(BD.x + 240, BD.y + 290, '3.12 ต่ำกว่า low: ≥ ได้ F ไฟ Pass ดับ', 'may'); await a.sleep(3000); V.v = 3.302; cardVI(a); fpVals(a, null); })()); },
   a => { a.chip(BD.x + 300, BD.y + 14, 'สลับสองหน้าด้วย Ctrl+E'); fire((async () => { for (let i = 0; i < 4; i++) { hp(a, [i % 2 ? 'x9hbd' : 'x9hfp']); await a.sleep(800); } hp(a, []); })()); }],
  [a => { M.loop = true; hp(a, ['x9hbd']); a.chip(BD.x + 240, BD.y + 290, 'ข้อมูลวิ่งตามสาย (wire)'); },
   a => { wHot(a, 0); a.chip(LO.x + 330, LO.y + 54, 'ส้ม = ทศนิยม (DBL)'); nodeOn(a, ['x9tmv', 'x9tmlo', 'x9tmhi']); setTimeout(() => nodeOn(a, ['x9tmv', 'x9tmlo', 'x9tmhi'], false), 2200); },
   a => { fire((async () => { for (const k of [1, 2, 3]) { wHot(a, k); await a.sleep(1300); } })()); a.chip(LO.x + 330, LO.y + 88, 'น้ำเงิน จำนวนเต็ม  ชมพู ข้อความ  เขียว จริงเท็จ'); },
   a => { wHot(a, 4); a.chip(LO.x + 330, LO.y + 190, 'array: สีเดียวกับข้างใน แต่สายหนาขึ้น'); },
   a => { wHot(a, 5); broken(a, true); a.chip(LO.x + 330, LO.y + 224, 'สายขาด: เส้นประดำ กากบาทแดง', 'bad'); },
   a => { a.chip(LO.x + 640, LO.y + 40, 'Run แตก: คลิกเพื่อเปิด Error List', 'bad'); },
   a => { broken(a, false); wHot(a, -1); a.chip(LO.x + 640, LO.y + 40, 'แก้สายแล้ว ปุ่ม Run กลับมาปกติ'); },
   a => { wHot(a, 3); a.chip(BD.x + 240, BD.y + 290, 'ดูสีสายแล้วรู้ชนิดข้อมูลทันที'); }],
  [a => { M.loop = false; fire(dfRun(a)); a.chip(LO.x + 160, LO.y + 200, 'node รันเมื่อข้อมูลเข้าครบทุกขา'); },
   a => { a.qa('[id^=x9n]').forEach(e => e.classList.toggle('fire', e.id === 'x9nA' || e.id === 'x9nB')); a.chip(LO.x + 160, LO.y + 200, 'A กับ B ไม่มีสายถึงกัน รันพร้อมกันได้'); },
   a => { df = {a: 300, b: 120, c: 80, d: 50}; cardFlow(a); fire(dfRun(a)); },
   a => { df = {a: 100, b: 380, c: 80, d: 50}; cardFlow(a); fire(dfRun(a)); },
   a => { M.loop = true; hp(a, ['x9hbd']); a.chip(BD.x + 240, BD.y + 290, 'ไล่ตามสายจากต้นทางไปปลายทาง ไม่ใช่ซ้ายขวาบนล่าง'); },
   a => { pyB(a, 4); a.chip(LO.x + 600, LO.y + 22, 'While Loop, For Loop = while, for'); },
   a => { pyB(a, 5); a.chip(LO.x + 600, LO.y + 22, 'Case Structure = if / elif'); },
   a => { M.loop = false; df = {a: 300, b: 120, c: 80, d: 50}; cardFlow(a); fire(dfRun(a)); a.chip(LO.x + 160, LO.y + 200, 'อ่านจากบนลงล่างแบบ Python = เข้าใจลำดับผิด', 'may'); }],
  [a => { ec = {at: -1, warn: false, handler: true}; cardErr(a); fire(ecRun(a)); a.chip(LO.x + 220, LO.y + 128, 'สาย error เส้นหนาสีเหลือง ร้อยทุกตัว'); },
   a => { a.chip(LO.x + 40, LO.y + 150, 'status code source'); a.qa('#x9lo .x9-cl').forEach(e => e.classList.add('on')); setCl(a, {status: 'F', code: '0', src: ''}); },
   a => { ec = {at: 1, warn: false, handler: true}; cardErr(a); fire(ecRun(a)); a.chip(ECX(1), LO.y + 128, 'error ที่ Write: ตัวหลังข้ามงาน ส่ง error ต่อ', 'bad'); },
   a => { ec = {at: -1, warn: false, handler: true}; cardErr(a); fire(ecRun(a)); a.chip(LO.x + 220, LO.y + 128, 'สาย error บังคับลำดับการรันไปในตัว'); },
   a => { ec = {at: 1, warn: false, handler: false}; cardErr(a); fire(ecRun(a)); },
   a => { ec = {at: -1, warn: true, handler: true}; cardErr(a); fire(ecRun(a)); a.chip(ECX(2), LO.y + 128, 'status เท็จ แต่ code ไม่ใช่ 0 = คำเตือน', 'may'); pyB(a, 6); },
   a => { a.q('#x9sub')?.classList.add('on'); pyB(a, 0); a.chip(LO.x + 470, LO.y + 150, 'subVI = ฟังก์ชัน เข้าซ้าย ออกขวา'); },
   a => { a.q('#x9sub')?.classList.remove('on'); ec = {at: 2, warn: false, handler: true}; cardErr(a); fire(ecRun(a)); a.chip(LO.x + 220, LO.y + 128, 'ตามสาย error ไปจนสุดทางทุกครั้ง'); }]
];

/* ---------- lab: predict the run order ---------- */
const GR = [
  {n: {D: [70, 50], C: [70, 150], A: [330, 50], B: [330, 150]}, e: [['A', 'C'], ['B', 'C'], ['C', 'D']]},
  {n: {D: [70, 100], B: [270, 40], C: [270, 160], A: [470, 100]}, e: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']]},
  {n: {Close: [60, 40], Read: [250, 40], Write: [440, 40], Open: [630, 40], X: [60, 160]}, e: [['Open', 'Write'], ['Write', 'Read'], ['Read', 'Close']]}];
let LB = {g: -1, seq: [], verdict: null, busy: false};
function labDraw(api) {
  const g = GR[LB.g];
  let s = `<rect class="x9-pan" x="${LO.x}" y="${LO.y}" width="${LO.w}" height="${LO.h}" rx="6"/>` + tx(LO.x + 14, LO.y + 22, 'block diagram ตัวอย่าง: กด node ตามลำดับที่คิดว่าจะรัน', 'x9-h');
  if (!g) return s + tx(LO.x + 14, LO.y + 60, 'กดสุ่มแผนภาพก่อน', 'x9-m');
  const pos = k => [LO.x + 20 + g.n[k][0], LO.y + 30 + g.n[k][1]];
  for (const [a, b] of g.e) { const [x1, y1] = pos(a), [x2, y2] = pos(b), back = x2 <= x1; const dy = back ? (y1 + y2) / 2 + (y2 >= y1 ? 70 : -70) + 26 : 0; s += `<path class="x9-w ${g.n.X ? 'err' : 'dbl'}" d="${back ? `M${x1 + 110} ${y1 + 26} C ${x1 + 170} ${y1 + 26}, ${x1 + 170} ${dy}, ${(x1 + x2 + 110) / 2} ${dy} S ${x2 - 60} ${y2 + 26}, ${x2} ${y2 + 26}` : `M${x1 + 110} ${y1 + 26} C ${x1 + 160} ${y1 + 26}, ${x2 - 50} ${y2 + 26}, ${x2} ${y2 + 26}`}"/>`; }
  for (const k of Object.keys(g.n)) { const [x, y] = pos(k), i = LB.seq.indexOf(k); s += `<g class="x9-lab ${i >= 0 ? 'pick' : ''}" data-n="${k}"><rect class="x9-node" id="x9L${k}" x="${x}" y="${y}" width="110" height="52" rx="6"/><path d="M${x - 1} ${y + 20} l7 6 -7 6z" fill="#1d2328"/><path d="M${x + 104} ${y + 20} l7 6 -7 6z" fill="#1d2328"/>${tx(x + 55, y + 32, k, 'x9-nb', 'text-anchor="middle"')}${i >= 0 ? `<circle cx="${x + 104}" cy="${y + 4}" r="12" class="x9-ord"/>${tx(x + 104, y + 9, String(i + 1), 'x9-ordt', 'text-anchor="middle"')}` : ''}</g>`; }
  s += tx(LO.x + 20, LO.y + 42, 'ขาเข้าอยู่ซ้ายของกล่อง ขาออกอยู่ขวา สายวิ่งจากขาออกไปขาเข้า' + (g.n.X ? '   X ไม่มีสายถึงตัวอื่น' : ''), 'x9-m');
  s += `<circle class="x9-fd" id="x9lfd" r="7" opacity="0"/>`;
  return s;
}
function valid(seq, g) { for (let i = 0; i < seq.length; i++) for (const [a, b] of g.e) if (b === seq[i] && seq.indexOf(a) > i) return [false, `${b} ต้องรอข้อมูลจาก ${a} ก่อน`]; return [true, '']; }
function labCard(api) {
  const g = GR[LB.g];
  api.cardA('ทายลำดับการรัน', g ? 'กด node ในภาพตามลำดับ' : 'กดสุ่มแผนภาพก่อน', `<p class="defnote" style="margin-top:12px">ลำดับที่เลือก: <b>${LB.seq.join(' แล้ว ') || '-'}</b></p>
   <div class="defs" style="padding-top:0"><button id="x9lc" ${!g ? 'disabled' : ''}>ล้างแล้วเลือกใหม่</button><button id="x9lr" ${!g || LB.busy ? 'disabled' : ''}>รันดูตามสาย</button></div>`);
  api.A.onclick = e => { if (e.target.closest('#x9lc')) { LB.seq = []; LB.verdict = null; loSet(api, () => labDraw(api)); labCard(api); api.side(labSide(api)); } else if (e.target.closest('#x9lr')) fire(labAnim(api)); };
}
function labPick(api, k) {
  const g = GR[LB.g]; if (!g || LB.busy || LB.seq.includes(k)) return;
  LB.seq.push(k);
  if (LB.seq.length === Object.keys(g.n).length) LB.verdict = valid(LB.seq, g);
  loSet(api, () => labDraw(api)); labCard(api); api.side(labSide(api));
}
async function labAnim(api) {
  const g = GR[LB.g]; if (!g) return; LB.busy = true; labCard(api);
  try {
    const done = new Set(), keys = Object.keys(g.n);
    const pos = k => [LO.x + 20 + g.n[k][0], LO.y + 30 + g.n[k][1]];
    let wave = 1;
    while (done.size < keys.length) {
      const ready = keys.filter(k => !done.has(k) && g.e.filter(([a, b]) => b === k).every(([a]) => done.has(a)));
      ready.forEach(k => api.q('#x9L' + k)?.classList.add('fire'));
      api.chip(LO.x + 600, LO.y + 220, `รอบที่ ${wave}: ${ready.join(' และ ')} ข้อมูลครบ รันได้`);
      await api.sleep(900);
      for (const k of ready) { api.q('#x9L' + k)?.classList.remove('fire'); api.q('#x9L' + k)?.classList.add('done'); done.add(k); }
      const outs = g.e.filter(([a]) => ready.includes(a));
      await Promise.all(outs.map(async ([a, b], i) => { const d = api.q('#x9lfd'); if (!d || i) return; const [x1, y1] = pos(a), [x2, y2] = pos(b); d.setAttribute('opacity', 1); await api.along(d, [[x1 + 55, y1 + 26], [x2 + 55, y2 + 26]], 600); d.setAttribute('opacity', 0); }));
      wave++;
    }
  } finally { LB.busy = false; labCard(api); }
}
function labSide(api) {
  if (LB.g < 0) return '<div class="blk stepc"><h3><i>?</i>ทายลำดับการรัน</h3><p>กด <b>สุ่มแผนภาพ</b> แล้วกด node ในภาพตามลำดับที่คิดว่า LabVIEW จะรัน</p></div>';
  const g = GR[LB.g], free = g.n.X ? 'X ไม่มีสายถึงใคร จึงรันตอนไหนก็ได้' : g.e.length === 4 ? 'B กับ C ไม่มีสายถึงกัน จะรันก่อนหลังกันก็ได้' : 'A กับ B ไม่มีสายถึงกัน จะรันก่อนหลังกันก็ได้';
  let res = '';
  if (LB.verdict) res = `<div class="blk ${LB.verdict[0] ? 'stepc' : 'miss'}"><h3><i>${LB.verdict[0] ? '✓' : '✕'}</i>${LB.verdict[0] ? 'ลำดับนี้เป็นไปได้' : 'ลำดับนี้เป็นไปไม่ได้'}</h3><p>${LB.verdict[0] ? `ทุก node ได้ข้อมูลครบก่อนรัน ${free}` : `${LB.verdict[1]} ตำแหน่งในภาพไม่ได้บอกลำดับ ให้ไล่ตามสายจากต้นทาง`}</p></div>`;
  return `<div class="blk stepc"><h3><i>?</i>ไล่ตามสาย</h3><p>ตำแหน่งซ้ายขวาบนล่างในภาพนี้ตั้งใจวางให้หลอกตา ให้ดูว่าสายวิ่งจากไหนไปไหน</p></div>${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b2-9',
  title: 'อ่าน LabVIEW',
  sub: 'โปรแกรม LabVIEW เขียนเป็นภาพ ต่อกล่องด้วยสาย ต้องอ่านให้ออกก่อนแก้ โดย **ไล่ตามสาย** ดู **สีสาย** และตาม **สาย error** ไปจนสุดทาง',
  cap: 'หน้าต่างทั้งหมดเป็นภาพวาดจำลอง ไม่ใช่หน้าจอจริง ชื่อ VI ค่าแรงดัน และเกณฑ์เป็นตัวอย่าง',
  alt: 'ภาพวาดจำลอง front panel ของ Check 3V3.vi กับ block diagram ที่มี terminal สายสีส้ม node เปรียบเทียบ และ AND ด้านล่างเป็นแผงอธิบายตามขั้น',
  view: [1040, 610],
  css: `
#scene .x9-win{fill:#f4f3ee;stroke:#9aa3ad;stroke-width:1.2}#scene .x9-wbd{fill:#fff;stroke:#9aa3ad;stroke-width:1.2}#scene .x9-bar{fill:#d9dee6}
#scene .x9-wt{font:600 12.5px var(--mono);fill:#2a3038!important}
#scene .x9-fl{font:500 13px var(--sans);fill:#1d2328!important}
#scene .x9-ctl{fill:#fff;stroke:#1d2328;stroke-width:3.4}#scene .x9-ind{fill:#fff;stroke:#1d2328;stroke-width:1.3}
#scene .x9-fv{font:600 15px var(--mono);fill:#1d2328!important}
#scene .x9-led{fill:#3d5a3f;stroke:#1d2328;stroke-width:1.3;transition:fill .2s}#scene .x9-led.on{fill:#5fe08f}#scene .x9-led.off{fill:#3d5a3f}
#scene .fire{filter:none}#scene .x9-ctl.fire,#scene .x9-ind.fire{stroke:#f0ac18}
#scene .x9-term{fill:#fff;stroke:#e8731a;stroke-width:3.4;transition:fill .2s}#scene .x9-term.fire{fill:#ffe3c8}
#scene .x9-tt{font:600 12px var(--mono);fill:#e8731a!important}#scene .x9-tl{font:500 12px var(--sans);fill:#5b6570!important}
#scene .x9-cmp{fill:#fff6c8;stroke:#1d2328;stroke-width:1.8;transition:fill .2s}#scene .x9-cmp.fire{fill:#f0ac18}
#scene .x9-op{font:700 18px var(--sans);fill:#1d2328!important}#scene .x9-opm{font:700 12px var(--mono);fill:#1d2328!important}
#scene .x9-tfb{fill:#fff;stroke:#17803d;stroke-width:1.4;transition:fill .2s}#scene .x9-tfb.fire{fill:#c9f2d6}
#scene .x9-w{fill:none;stroke-width:3;stroke-linejoin:round}#scene .x9-w.dbl{stroke:#e8731a}#scene .x9-w.tf{stroke:#17803d}#scene .x9-w.i32{stroke:#2440c4}#scene .x9-w.err{stroke:#d9b11a;stroke-width:5}
#scene .x9-tag{font:700 12.5px var(--mono);fill:#9a4a00!important;paint-order:stroke;stroke:#fff;stroke-width:4px}#scene .x9-tag.g{fill:#17803d!important}#scene .x9-tag.r{fill:#b42318!important}
#scene .x9-dot{opacity:0}#scene .x9-dot.o{opacity:1;fill:#e8731a;stroke:#7a3500}#scene .x9-dot.g{opacity:1;fill:#5fe08f;stroke:#0e5a2c}
#scene .x9-map{fill:none;stroke:#2440c4;stroke-width:1.6;stroke-dasharray:5 4;transition:opacity .3s}
#scene .x9-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x9-hl.on{opacity:1}
#scene .x9-pan{fill:#fbfbfd;stroke:#c9cfd6}
#scene .x9-h{font:600 13.5px var(--sans);fill:#1d2328!important}#scene .x9-b{font:600 13.5px var(--sans);fill:#1d2328!important}#scene .x9-m{font:500 12.5px var(--sans);fill:#1d2328!important}
#scene .x9-n{font:600 13px var(--sans);fill:#b42318!important}#scene .x9-sk{font:600 11.5px var(--sans);fill:#5b6570!important}
#scene .x9-code{fill:#1d2328}#scene .x9-py{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}#scene .x9-cur{fill:#f0ac18;opacity:.3;transition:y .25s}
#scene .x9-lg{fill:#fff;stroke:#9aa3ad;stroke-width:1.2;transition:fill .2s}#scene .x9-lg.thick{stroke:#1d2328;stroke-width:3.4}#scene .x9-lg.term{stroke:#e8731a;stroke-width:2.4}#scene .x9-lg.on{fill:#fff3d3}
#scene .x9-wrow rect{fill:transparent;transition:fill .2s}#scene .x9-wrow.on rect{fill:#fff3d3}
#scene .x9-x{stroke:#d23a3a;stroke-width:3;fill:none}
#scene .x9-wl{fill:#fff;stroke:#c9cfd6}#scene .x9-runok{fill:#fff;stroke:#1d2328;stroke-width:2}#scene .x9-runbad{fill:#9aa3ad;stroke:#1d2328;stroke-width:1.6}
#scene .x9-el{fill:#fde2e0;stroke:#b42318;transition:opacity .3s}#scene #x9elt{transition:opacity .3s}
#scene .x9-node{fill:#fff6c8;stroke:#1d2328;stroke-width:1.8;transition:fill .2s,opacity .2s}#scene .x9-node.fire{fill:#f0ac18}#scene .x9-node.done{fill:#dff3e6;stroke:#17803d}
#scene .x9-node.skip{fill:#eef0f3;stroke:#9aa3ad;stroke-dasharray:5 4}#scene .x9-node.bad{fill:#fde2e0;stroke:#b42318;stroke-width:2.6}#scene .x9-node.warn{fill:#fff1cf;stroke:#c98a00;stroke-width:2.6}#scene .x9-node.h{fill:#fff}
#scene .x9-nb{font:700 15px var(--mono);fill:#1d2328!important}
#scene .x9-fd{fill:#e8731a;stroke:#7a3500}
#scene .x9-trk{fill:#eef0f3}#scene .x9-tb{fill:#2440c4;opacity:.55}#scene .x9-tlt{font:600 12px var(--mono);fill:#1d2328!important;paint-order:stroke;stroke:#fff;stroke-width:3px}
#scene .x9-ses{stroke:#7c3aed;stroke-width:3}#scene .x9-ew{stroke:#d9b11a;stroke-width:6;stroke-dasharray:14 6;transition:stroke .2s}#scene .x9-ew.bad{stroke:#d23a3a}#scene .x9-ewl{stroke:#d9b11a;stroke-width:6}
#scene .x9-ed{fill:#f5d33a;stroke:#7a5200}#scene .x9-ed.r{fill:#d23a3a;stroke:#600}
#scene .x9-cl{fill:#fbf6e6;stroke:#d9b11a;stroke-width:2}
#scene .x9-sub{fill:#fff;stroke:#1d2328;stroke-width:2;transition:fill .2s}#scene .x9-sub.on{fill:#fff3d3}#scene .x9-cp{stroke:#9aa3ad;stroke-width:1}
#scene .x9-lab{cursor:pointer}#scene .x9-ord{fill:#2440c4}#scene .x9-ordt{font:700 12px var(--mono);fill:#fff!important}
#scene .x9-dmm{font:700 12px var(--mono);fill:#1d2328!important}#scene .x9-dmf{fill:#2a2e33}#scene .x9-lcd{fill:#c8d3b4;stroke:#6b7480;stroke-width:1}
#scene #x9dm{fill:#f0ac18;stroke:#7a5200}
#scene .x9-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x9-hot{color:var(--r);font-weight:700}
.x9-in{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:12px 16px 0}.x9-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x9-in input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:600 16px var(--mono);color:var(--ink)}
.x9-qs{display:block;width:calc(100% - 32px);height:44px;margin:12px 16px 0;background:#fff;border:1px solid var(--line)}
.x9-hotrow td{background:var(--ysoft)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'VI หนึ่งตัวมีสองหน้า',
      say: ['ไฟล์ของ LabVIEW เรียกว่า VI นามสกุล .vi และ VI หนึ่งตัวมีสองหน้า ดูหน้าต่างสองบานด้านบน ซึ่งเป็นภาพวาดจำลองของ VI ตัวอย่างชื่อ Check 3V3',
        'หน้าแรกคือ front panel ทางซ้าย เป็นหน้าที่คนเห็น มีช่องกรอก ปุ่ม และไฟแสดงผล ดูช่อง V meas ที่มีค่า 3.302',
        'หน้าที่สองคือ block diagram ทางขวา เป็นโค้ดที่วาดเป็นภาพ กล่องแต่ละกล่องทำงานหนึ่งอย่าง แล้วต่อกันด้วยสาย',
        'ช่องบน front panel จะโผล่บน block diagram ด้วย เรียกว่า terminal ดูเส้นประสีน้ำเงินที่โยงช่อง V meas low high และไฟ Pass ไปหาตัวเดียวกันในอีกหน้า',
        'ช่องที่ส่งค่าเข้าโค้ดเรียกว่า control ซึ่งมีขอบหนา ส่วนช่องที่รับผลมาแสดงเรียกว่า indicator ซึ่งมีขอบบาง ดูไฟ Pass ที่ขอบบางกว่าช่องกรอก',
        'ถ้าเทียบกับ Python VI ก็คือฟังก์ชันหนึ่งตัว control คือค่าที่ส่งเข้าฟังก์ชัน และ indicator คือค่าที่ return ออกมา ดูโค้ดในแผงด้านล่างที่ไล่ทีละบรรทัด',
        'ตัวอย่าง V meas เท่ากับ 3.302 ซึ่งมากกว่า low 3.17 และน้อยกว่า high 3.43 node มากกว่าหรือเท่ากับและน้อยกว่าหรือเท่ากับจึงได้จริงทั้งคู่ AND ได้จริง ไฟ Pass จึงติด แต่ถ้าเปลี่ยนเป็น 3.12 ไฟ Pass จะดับ',
        'สลับไปมาระหว่างสองหน้าด้วย Ctrl+E จำไว้ว่าหน้าที่คนเห็นกับโค้ดเป็นไฟล์เดียวกัน'],
      p: 'ไฟล์ LabVIEW คือ `VI` (.vi) หนึ่งตัวมี **front panel** หน้าที่คนเห็น กับ **block diagram** โค้ดที่วาดเป็นภาพ ช่องบน front panel โผล่บน block diagram เป็น **terminal** `control` ส่งค่าเข้า ขอบหนา `indicator` รับผลมาแสดง ขอบบาง สลับหน้าด้วย `Ctrl+E`',
      kv: [['VI', 'ไฟล์ .vi มี front panel กับ block diagram'], ['control', 'ส่งค่าเข้าโค้ด ขอบหนา'], ['indicator', 'รับผลมาแสดง ขอบบาง'], ['Ctrl+E', 'สลับสองหน้า']],
      mis: ['แก้ VI บนสถานีผลิตเองโดยไม่ผ่านขั้นอนุมัติ **ถามพี่ที่หน้างาน**', 'ชื่อ VI และค่าในบทนี้ **เป็นตัวอย่าง**'],
      q: {q: 'ไฟ Pass บน front panel ที่แสดงผลอย่างเดียว เรียกว่าอะไร', o: ['control', 'indicator', 'subVI'], a: 1, w: 'indicator รับผลมาแสดงและมีขอบบาง ส่วน control ส่งค่าเข้าโค้ดและมีขอบหนา'}},
    {t: 'สีสายบอกชนิดข้อมูล',
      say: ['บน block diagram ข้อมูลวิ่งไปตามสายที่เรียกว่า wire ดูจุดสีส้มที่วิ่งจาก terminal ไปหา node เปรียบเทียบ',
        'สีของสายบอกชนิดข้อมูล สีส้มคือเลขทศนิยมหรือ DBL เหมือนสายที่ออกจาก V meas low และ high ในภาพด้านบน',
        'สีน้ำเงินคือจำนวนเต็ม หรือ I32 สีชมพูคือข้อความ และสีเขียวคือค่าจริงหรือเท็จ ดูสายเขียวที่ออกจาก node เปรียบเทียบไปหา AND',
        'ถ้าเป็น array สายจะใช้สีเดียวกับชนิดข้างใน แต่หนาขึ้น เช่น array ของทศนิยมเป็นสายสีส้มเส้นหนา',
        'สายที่ขาดจะเป็นเส้นประสีดำมีกากบาทสีแดง ดูสายจาก low ในภาพด้านบนที่ขาดไปแล้ว และต้องแก้ก่อนรัน',
        'เมื่อ VI มีสายขาด ปุ่ม Run จะแตก แปลว่า VI รันไม่ได้ ให้คลิกปุ่มนั้นเพื่อเปิด Error List แล้วดับเบิลคลิกไปที่จุดผิด',
        'พอต่อสายใหม่ให้ถูก ปุ่ม Run ก็กลับมาเป็นลูกศรปกติ',
        'จำไว้ว่าดูสีและความหนาของสาย ก็รู้ชนิดข้อมูลได้ทันทีโดยไม่ต้องเปิดดูข้างใน ลองทายชนิดของสายในการ์ดด้านล่าง'],
      p: 'ข้อมูลวิ่งตามสาย (wire) **สีและความหนาบอกชนิด** ส้ม DBL น้ำเงิน I32 ชมพู string เขียว Boolean array ใช้สีเดียวกับชนิดข้างในแต่หนาขึ้น สายขาดเป็นเส้นประดำมีกากบาทแดง ปุ่ม Run แตก',
      kv: [['ส้ม', 'ทศนิยม (DBL)'], ['น้ำเงิน / ชมพู', 'จำนวนเต็ม (I32) / ข้อความ (string)'], ['เขียว', 'จริงหรือเท็จ (Boolean)'], ['Run แตก', 'คลิกเปิด Error List แล้วดับเบิลคลิกไปที่จุดผิด']],
      mis: ['ปุ่ม Run แตกแล้วไม่รู้จะทำอะไร ให้คลิกปุ่มนั้นเพื่อเปิด **Error List**'],
      q: {q: 'สายสีส้มเส้นหนาคืออะไร', o: ['ทศนิยมตัวเดียว', 'array ของทศนิยม', 'สายขาด'], a: 1, w: 'array ใช้สีเดียวกับชนิดข้างใน แต่สายหนาขึ้น'}},
    {t: 'data flow รันตามสาย',
      say: ['กฎสำคัญที่สุดของ LabVIEW คือ node จะรันเมื่อข้อมูลเข้าครบทุกขา แล้วจึงส่งผลออกทางสาย ดูกล่อง A B C D ในแผงด้านล่าง',
        'A กับ B ไม่มีสายถึงกัน จึงรันพร้อมกันได้ หรือสลับลำดับกันก็ได้ ดูว่าทั้งสองกล่องเริ่มทำงานพร้อมกัน',
        'ตัวอย่างนี้ A ใช้เวลาสามร้อยมิลลิวินาที B ใช้หนึ่งร้อยยี่สิบ B เสร็จก่อนแต่ C ยังเริ่มไม่ได้ เพราะยังรอข้อมูลจาก A อยู่ ดูแถบเวลาทางขวาที่ C เริ่มที่สามร้อย',
        'ถ้าสลับให้ B ช้ากว่า C ก็จะเริ่มตาม B แทน แปลว่า C เริ่มตามตัวที่เสร็จช้าที่สุดเสมอ',
        'ลำดับการรันจึงขึ้นกับสายและการรอข้อมูล ไม่ใช่ตำแหน่งซ้ายขวาบนล่าง ใน VI ด้านบนก็เช่นกัน node มากกว่าหรือเท่ากับกับน้อยกว่าหรือเท่ากับรันพร้อมกันได้ แล้ว AND รอทั้งสองตัว',
        'ถ้าเทียบกับ Python While Loop กับ For Loop ก็คือ while กับ for ส่วน Case Structure ก็คือ if กับ elif',
        'โครงสร้างเหล่านี้ยังเป็นกล่องที่รอข้อมูลเข้าครบเหมือน node อื่น',
        'ความผิดพลาดที่เจอบ่อยคืออ่าน block diagram จากบนลงล่างเหมือน Python แล้วเข้าใจลำดับผิด ให้ไล่ตามสายจากต้นทางไปปลายทางเสมอ'],
      p: '**node รันเมื่อข้อมูลเข้าครบทุกขา** แล้วส่งผลออกทางสาย ลำดับขึ้นกับสายและการรอข้อมูล ไม่ใช่ตำแหน่ง ตัวที่ไม่มีสายถึงกันอาจรันพร้อมกันหรือสลับลำดับได้',
      kv: [['C เริ่ม', 'เมื่อทั้ง A และ B เสร็จ (ค่าที่มากกว่า)'], ['ไม่มีสายถึงกัน', 'รันพร้อมกันหรือสลับลำดับได้'], ['While, For Loop', '`while`, `for`'], ['Case Structure', '`if` / `elif`']],
      mis: ['อ่าน block diagram จากบนลงล่างแบบ Python แล้วเข้าใจลำดับผิด'],
      q: {q: 'A ใช้ 300 ms B ใช้ 120 ms และ C รับข้อมูลจากทั้งสองตัว C เริ่มเมื่อไร', o: ['120 ms', '300 ms', '420 ms'], a: 1, w: 'C ต้องรอข้อมูลครบทุกขา จึงเริ่มเมื่อ A ที่ช้ากว่าเสร็จที่ 300 ms'}},
    {t: 'error cluster และ subVI',
      say: ['สายที่ต้องตามให้เป็นคือสาย error ซึ่งเป็นเส้นหนาสีเหลือง ร้อยผ่านทุกตัวตั้งแต่ซ้ายสุดไปถึงขวาสุด ดูสายล่างในแผงด้านล่างที่วิ่งจาก VISA Open ไปจนถึง Simple Error Handler',
        'ข้อมูลในสายนี้เรียกว่า error cluster มีสามช่อง คือ status ซึ่งเป็นจริงหรือเท็จ code ซึ่งเป็นเลข 32 บิต และ source ซึ่งเป็นข้อความบอกว่าเกิดที่ไหน',
        'ถ้าตัวไหนได้ error เข้ามา มันจะข้ามงานของตัวเองแล้วส่ง error ต่อไป ดูตอนนี้ที่ VISA Write เกิด error แล้ว Read กับ Close ขึ้นว่าข้ามงาน',
        'สาย error ยังบังคับลำดับการรันไปในตัว เพราะแต่ละตัวต้องรอ error จากตัวก่อนหน้า ถ้าไม่ต่อสาย error ระหว่างสองงานที่ต้องเรียงกัน ลำดับรันจะไม่แน่นอน',
        'ถ้าปล่อยขา error out ทิ้งไว้ไม่ต่อ error จะเงียบหายไปเลย ปลายทางจึงควรมีตัวแสดง error เช่น Simple Error Handler ดูข้อความสีแดงที่บอกว่าไม่มีใครเห็น error',
        'ถ้า status เป็นเท็จ แต่ code ไม่ใช่ 0 แปลว่าเป็นคำเตือน หรือ warning ดู VISA Read ที่เป็นสีเหลืองอ่อน ถ้าเทียบกับ Python error cluster ก็คล้าย exception กับ try except',
        'สุดท้าย VI ที่เอาไปวางใน VI อื่นเรียกว่า subVI ใช้เหมือนเรียกฟังก์ชัน ไอคอนของมันมีช่องต่อสายที่เรียกว่า connector pane มักวางขาเข้าไว้ซ้ายและขาออกไว้ขวา ดับเบิลคลิกเพื่อเปิดดูข้างใน',
        'จำไว้ว่าต้องตามสาย error ไปจนสุดทางทุกครั้ง แล้วจะรู้ว่าปัญหาเริ่มที่ตัวไหน'],
      p: 'error cluster มี `status` `code` `source` ร้อยสาย error ผ่านทุกตัว **ตัวที่ได้ error เข้ามาจะข้ามงานของตัวเองแล้วส่งต่อ** สาย error ยังบังคับลำดับการรัน ปลายทางควรมีตัวแสดง error `subVI` คือ VI ที่ใช้เหมือนฟังก์ชัน',
      photos: [{f: 'dmm.jpg', t: 'VISA Open, Write, Read และ Close ในตัวอย่างนี้คุยกับเครื่องมือแบบนี้ ถ้าเครื่องไม่ตอบ error จะเกิดที่ตัวที่คุยกับเครื่อง แล้วไหลต่อไปตามสาย'}],
      kv: [['status', 'จริงหรือเท็จ'], ['code', 'เลข 32 บิต'], ['source', 'ข้อความ เกิดที่ไหน'], ['คำเตือน', 'status เท็จ แต่ code ไม่ใช่ 0']],
      mis: ['ปล่อยขา `error out` ไม่ต่อ error เงียบหาย ปลายทางควรมีตัวแสดง error เช่น `Simple Error Handler`', 'ไม่ต่อสาย error ระหว่างสองงานที่ต้องเรียงกัน ลำดับรันไม่แน่นอน'],
      q: {q: 'VISA Write เกิด error แล้ว VISA Read ที่อยู่ถัดไปจะทำอะไร', o: ['อ่านค่าตามปกติ', 'ข้ามงานของตัวเองแล้วส่ง error ต่อ', 'ลบ error ทิ้ง'], a: 1, w: 'ตัวที่ได้ error เข้ามาจะไม่ทำงานของตัวเอง แต่ส่ง error ต่อไปตามสาย'}}
  ],
  draw(api) {
    I = api.iso(22, 930, 470);
    let s = '';
    // front panel
    s += `<rect class="x9-win" x="${FP.x}" y="${FP.y}" width="${FP.w}" height="${FP.h}" rx="6"/><rect class="x9-bar" x="${FP.x}" y="${FP.y}" width="${FP.w}" height="26" rx="6"/><rect class="x9-bar" x="${FP.x}" y="${FP.y + 16}" width="${FP.w}" height="10"/><text class="x9-wt" x="${FP.x + 10}" y="${FP.y + 18}">Check 3V3.vi  Front Panel</text>`;
    s += tx(FP.x + 22, FP.y + 56, 'V meas', 'x9-fl') + `<rect class="x9-ctl" id="x9fcv" x="${FP.x + 22}" y="${FP.y + 64}" width="130" height="38" rx="3"/><text class="x9-fv" id="x9fv" x="${FP.x + 140}" y="${FP.y + 89}" text-anchor="end">3.302</text><path d="M${FP.x + 30} ${FP.y + 78} l6 -6 6 6z M${FP.x + 30} ${FP.y + 88} l6 6 6 -6z" fill="#5b6570"/>`;
    s += tx(FP.x + 22, FP.y + 136, 'low', 'x9-fl') + tx(FP.x + 112, FP.y + 136, 'high', 'x9-fl');
    s += `<rect class="x9-ctl" x="${FP.x + 22}" y="${FP.y + 144}" width="80" height="36" rx="3"/><text class="x9-fv" id="x9flo" x="${FP.x + 94}" y="${FP.y + 168}" text-anchor="end">3.17</text>`;
    s += `<rect class="x9-ctl" x="${FP.x + 112}" y="${FP.y + 144}" width="80" height="36" rx="3"/><text class="x9-fv" id="x9fhi" x="${FP.x + 184}" y="${FP.y + 168}" text-anchor="end">3.43</text>`;
    s += tx(FP.x + 236, FP.y + 56, 'Pass', 'x9-fl') + `<circle class="x9-ind" id="x9fled" cx="${FP.x + 254}" cy="${FP.y + 86}" r="22"/><circle class="x9-led" id="x9led" cx="${FP.x + 254}" cy="${FP.y + 86}" r="17"/>`;
    s += tx(FP.x + 22, FP.y + 222, 'control ขอบหนา ส่งค่าเข้าโค้ด', 'x9-m') + tx(FP.x + 22, FP.y + 244, 'indicator ขอบบาง รับผลมาแสดง', 'x9-m');
    s += tx(FP.x + 22, FP.y + 284, 'ภาพวาดจำลอง ไม่ใช่หน้าจอจริง', 'x9-sk');
    s += `<polygon class="x9-hl" id="x9hfp" points="${FP.x - 3},${FP.y - 3} ${FP.x + FP.w + 3},${FP.y - 3} ${FP.x + FP.w + 3},${FP.y + FP.h + 3} ${FP.x - 3},${FP.y + FP.h + 3}"/>`;
    // block diagram
    s += `<rect class="x9-wbd" x="${BD.x}" y="${BD.y}" width="${BD.w}" height="${BD.h}" rx="6"/><rect class="x9-bar" x="${BD.x}" y="${BD.y}" width="${BD.w}" height="26" rx="6"/><rect class="x9-bar" x="${BD.x}" y="${BD.y + 16}" width="${BD.w}" height="10"/><text class="x9-wt" x="${BD.x + 10}" y="${BD.y + 18}">Check 3V3.vi  Block Diagram</text>`;
    s += `<g id="x9run2"><path id="x9runtb" class="x9-runok" d="M${BD.x + BD.w - 40} ${BD.y + 34} l20 11 -20 11z"/></g>`;
    const term = (id, [x, y], lab) => `<rect class="x9-term" id="${id}" x="${x}" y="${y}" width="64" height="34" rx="3"/><text class="x9-tt" x="${x + 32}" y="${y + 22}" text-anchor="middle">DBL</text>${tx(x + 32, y + 52, lab, 'x9-tl', 'text-anchor="middle"')}`;
    s += term('x9tmv', T.v, 'V meas') + term('x9tmlo', T.lo, 'low') + term('x9tmhi', T.hi, 'high');
    const tri = (id, {x, y}, op) => `<polygon class="x9-cmp" id="${id}" points="${x},${y} ${x + 58},${y + 29} ${x},${y + 58}"/><text class="x9-op" x="${x + 20}" y="${y + 36}">${op}</text>`;
    s += `<polyline class="x9-w dbl" points="${WIRES.v1.join(' ')}"/><polyline class="x9-w dbl" points="${WIRES.v2.join(' ')}"/>`;
    s += `<g id="x9wlo"><polyline class="x9-w dbl" points="${WIRES.lo.join(' ')}"/></g><g id="x9brk" opacity="0"><polyline points="${WIRES.lo.join(' ')}" style="fill:none;stroke:#1d2328;stroke-width:2.4;stroke-dasharray:7 6"/><path d="M516 179 l16 16 M532 179 l-16 16" stroke="#d23a3a" stroke-width="3"/></g>`;
    s += `<polyline class="x9-w dbl" points="${WIRES.hi.join(' ')}"/>`;
    s += `<polyline class="x9-w tf" points="${WIRES.ge.join(' ')}"/><polyline class="x9-w tf" points="${WIRES.le.join(' ')}"/><polyline class="x9-w tf" points="${WIRES.and.join(' ')}"/>`;
    s += tri('x9ge', GE, '≥') + tri('x9le', LE, '≤');
    s += `<rect class="x9-cmp" id="x9and" x="${AND.x}" y="${AND.y}" width="${AND.w}" height="${AND.h}" rx="4"/><text class="x9-opm" x="${AND.x + AND.w / 2}" y="${AND.y + 40}" text-anchor="middle">AND</text>`;
    s += `<rect class="x9-tfb" id="x9pass" x="${PASS[0]}" y="${PASS[1]}" width="64" height="34" rx="3"/><text class="x9-tt" x="${PASS[0] + 32}" y="${PASS[1] + 22}" text-anchor="middle" style="fill:#17803d!important">TF</text>${tx(PASS[0] + 32, PASS[1] + 52, 'Pass', 'x9-tl', 'text-anchor="middle"')}`;
    s += `<text class="x9-tag" id="x9tv" x="470" y="90"></text><text class="x9-tag" id="x9tlo" x="470" y="180"></text><text class="x9-tag" id="x9thi" x="470" y="260"></text>`;
    s += `<text class="x9-tag" id="x9tge" x="636" y="120"></text><text class="x9-tag" id="x9tle" x="636" y="230"></text><text class="x9-tag" id="x9tand" x="776" y="176"></text>`;
    s += tx(BD.x + 290, BD.y + 46, 'V meas, low, high และ Pass คือช่องเดียวกับบน front panel', 'x9-sk');
    for (let i = 0; i < 4; i++) s += `<circle class="x9-dot" id="x9d${i}" r="6"/>`;
    s += `<polygon class="x9-hl" id="x9hbd" points="${BD.x - 3},${BD.y - 3} ${BD.x + BD.w + 3},${BD.y - 3} ${BD.x + BD.w + 3},${BD.y + BD.h + 3} ${BD.x - 3},${BD.y + BD.h + 3}"/>`;
    // FP <-> BD mapping lines (terminal)
    s += `<path class="x9-map" opacity="0" d="M${FP.x + 152} ${FP.y + 83} C 360 90, 360 97, ${T.v[0]} ${T.v[1] + 17}"/><path class="x9-map" opacity="0" d="M${FP.x + 102} ${FP.y + 162} C 300 180, 340 187, ${T.lo[0]} ${T.lo[1] + 17}"/><path class="x9-map" opacity="0" d="M${FP.x + 192} ${FP.y + 162} C 330 230, 350 267, ${T.hi[0]} ${T.hi[1] + 17}"/><path class="x9-map" opacity="0" d="M${FP.x + 276} ${FP.y + 86} C 600 20, 840 60, ${PASS[0] + 32} ${PASS[1]}"/>`;
    // lower strip
    s += '<g id="x9lo"></g>';
    // small iso DMM for the VISA chain (shown in step 4)
    const {cbox, fy, P} = I;
    s += `<g id="x9dmmg" opacity="0">${cbox(0, 0, 0, 2.2, 1.3, 3.6, '#d63a2f')}${fy(1.31, .18, 2.02, .25, 3.4, 'x9-dmf')}${fy(1.32, .3, 1.9, 2.5, 3.25, 'x9-lcd')}<text class="x9-dmm" id="x9dmv" x="${P(1.1, 1.32, 2.85)[0].toFixed(1)}" y="${P(1.1, 1.32, 2.85)[1].toFixed(1)}" text-anchor="middle">0.000</text><circle cx="${P(1.1, 1.32, 1.5)[0].toFixed(1)}" cy="${P(1.1, 1.32, 1.5)[1].toFixed(1)}" r="10" fill="#2b2f34"/>${I.text(1.1, 0, 3.6, 'มิเตอร์ (ตัวอย่าง)', 'x9-lb', -10)}</g>`;
    s += `<circle id="x9dm" r="6" opacity="0"/>`;
    return s;
  },
  before(api, k) {
    fTok++; dTok++; eTok++; api.chip(null); hp(api, []); maps(api, false);
    V = {v: 3.302, lo: 3.17, hi: 3.43}; wq = 0; wAns = -1; df = {a: 300, b: 120, c: 80, d: 50}; ec = {at: -1, warn: false, handler: true};
    loSet(api, k); bdVals(api, true); fpVals(api, true); broken(api, false);
    nodeOn(api, ['x9ge', 'x9le', 'x9and', 'x9pass', 'x9tmv', 'x9tmlo', 'x9tmhi'], false);
    api.qa('.x9-dot').forEach(d => d.setAttribute('class', 'x9-dot'));
    api.q('#x9dmmg')?.setAttribute('opacity', k === 3 ? 1 : 0);
    if (k === 2) dfBars(api, 0);
    if (k === 3) setCl(api, null);
    pyB(api, -1);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api, k === 1 ? () => wireDots(api, 3400) : k === 3 ? () => errDash(api) : null);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { api.chip(LO.x + 600, LO.y + 22, 'ไล่ตามสาย ไม่ใช่ตามตำแหน่ง'); fire(flowOnce(api)); }
      if (i === 1) { api.chip(LO.x + 600, LO.y + 22, 'กด node ตามลำดับที่คิดว่าจะรัน'); }
      if (i === 2) { api.chip(LO.x + 600, LO.y + 22, 'node ไหนยังรอข้อมูล จะรันก่อนไม่ได้', 'may'); fire(flowOnce(api)); }
      if (i === 3) { api.chip(LO.x + 600, LO.y + 22, 'กดรันดูตามสาย แล้วเทียบกับลำดับของเรา'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ทายลำดับการรัน', run: 'สุ่มแผนภาพ',
    say: ['ในห้องทดลองนี้ เราจะฝึกอ่าน block diagram ที่ตั้งใจวางกล่องให้หลอกตา',
      'กดสุ่มแผนภาพ แล้วกด node ในแผงด้านล่างตามลำดับที่คิดว่า LabVIEW จะรัน',
      'จำกฎไว้ว่า node รันได้เมื่อข้อมูลเข้าครบทุกขาเท่านั้น ตำแหน่งซ้ายขวาบนล่างไม่ได้บอกลำดับ',
      'เมื่อเลือกครบแล้ว ให้กดรันดูตามสาย แล้วเทียบกับลำดับที่เราเลือก'],
    enter(api) {
      fTok++; dTok++; eTok++; api.chip(null); hp(api, []); maps(api, false);
      V = {v: 3.302, lo: 3.17, hi: 3.43}; bdVals(api, true); fpVals(api, true); broken(api, false); api.q('#x9dmmg')?.setAttribute('opacity', 0);
      LB = {g: -1, seq: [], verdict: null, busy: false};
      loSet(api, () => labDraw(api));
      api.svg.onclick = e => { if (api.mode !== 'lab') return; const g = e.target.closest('.x9-lab'); if (g) labPick(api, g.dataset.n); };
      pyB(api, -1);
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null);
      LB = {g: (LB.g + 1 + Math.floor(Math.random() * (GR.length - 1))) % GR.length, seq: [], verdict: null, busy: false};
      if (LB.g < 0) LB.g = 0;
      loSet(api, () => labDraw(api)); labCard(api); api.side(labSide(api));
      await flowOnce(api);
      api.chip(LO.x + 600, LO.y + 22, 'กด node ตามลำดับที่คิดว่าจะรัน');
    }
  }
});
}
