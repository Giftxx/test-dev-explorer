/* หนังสือ 2 · หน้า 08 TestStand
   Facts: TestBench/handbook/summary2/p08_teststand.py
   Real computation: a small sequence runner (Setup -> Main -> Cleanup, run-time error jumps to Cleanup, run modes Skip / Force Pass),
   Numeric Limit comparison GELE / GTLT / No Comparison, step status from the result, rows in UUT_RESULT / STEP_RESULT per process model. */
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

/* ---------- flat sequence editor (drawn, not the real screen) ---------- */
const W = {x: 12, y: 12, w: 600, h: 318, r0: 96, rh: 25};
const LP = {x: 12, y: 342, w: 600, h: 256};
const RB = {x: 628, y: 432, w: 400, h: 166};
const STEPS = {
  init: {n: 'Init DMM, PSU', t: 'Action'},
  on: {n: 'Power On 12V', t: 'Action'},
  v33: {n: 'Check 3V3 rail', t: 'Numeric Limit Test'},
  fw: {n: 'Read FW version', t: 'String Value Test'},
  i2c: {n: 'I2C scan', t: 'Pass/Fail Test'},
  off: {n: 'Power Off', t: 'Action'}};
const layout = place => place === 'main'
  ? [{g: 'Setup'}, 'init', {g: 'Main'}, 'on', 'v33', 'fw', 'i2c', 'off', {g: 'Cleanup'}]
  : [{g: 'Setup'}, 'init', {g: 'Main'}, 'on', 'v33', 'fw', 'i2c', {g: 'Cleanup'}, 'off'];
const GC = {Setup: '#2440c4', Main: '#17803d', Cleanup: '#b42318'};
const GT = {Setup: 'เตรียม', Main: 'ทดสอบ', Cleanup: 'เก็บกวาด'};
const SC = {Passed: 'ok', Failed: 'bad', Error: 'err', Done: 'done', Skipped: 'skip', Terminated: 'term', Running: 'run', Looping: 'run'};
let rows = layout('cleanup'), stat = {}, val = {}, cmp = 'GELE', modes = {};
const rowY = i => W.y + W.r0 + i * W.rh;
const limTxt = k => k === 'v33' ? (cmp === 'NONE' ? 'No Comparison' : `${cmp} 3.17..3.43`) : k === 'fw' ? '"v2.1"' : '';
function renderRows(api) {
  const g = api.q('#x8rows'); if (!g) return;
  let s = '';
  rows.forEach((r, i) => {
    const y = rowY(i);
    if (r.g) { s += `<rect x="${W.x + 6}" y="${y - 17}" width="${W.w - 12}" height="22" fill="${GC[r.g]}" opacity=".12"/><rect x="${W.x + 6}" y="${y - 17}" width="4" height="22" fill="${GC[r.g]}"/><text class="x8-grp" x="${W.x + 18}" y="${y}" style="fill:${GC[r.g]}!important">${r.g}</text><text class="x8-gs" x="${W.x + 110}" y="${y}">กลุ่ม${GT[r.g]}</text>`; return; }
    const st = STEPS[r], ss = stat[r], m = modes[r];
    s += `<rect class="x8-rowbg" id="x8r_${r}" x="${W.x + 6}" y="${y - 17}" width="${W.w - 12}" height="22"/>`;
    s += `<text class="x8-sn" x="${W.x + 40}" y="${y}">${E(st.n)}</text><text class="x8-st" x="${W.x + 214}" y="${y}">${E(st.t)}</text>`;
    s += `<text class="x8-lm" x="${W.x + 372}" y="${y}">${E(limTxt(r))}${m ? ` [${E(m)}]` : ''}</text>`;
    if (ss) s += `<rect class="x8-pill ${SC[ss]}" x="${W.x + 494}" y="${y - 15}" width="94" height="19" rx="3"/><text class="x8-pt ${SC[ss]}" x="${W.x + 541}" y="${y - 1}" text-anchor="middle">${ss}</text>`;
  });
  g.innerHTML = s;
}
function ptr(api, k) { // k = step key or null
  const e = api.q('#x8ptr'); if (!e) return;
  const i = rows.indexOf(k); e.setAttribute('opacity', i < 0 ? 0 : 1);
  if (i >= 0) e.setAttribute('transform', `translate(${W.x + 22},${rowY(i) - 6})`);
  api.qa('#x8rows .x8-rowbg').forEach(r => r.classList.toggle('on', r.id === 'x8r_' + k));
}

/* ---------- lower panel per step ---------- */
const tx = (x, y, s, c = '', ex = '') => `<text class="${c}" x="${x}" y="${y}" ${ex}>${E(s)}</text>`;
const box = (x, y, w, h, c) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
const PILLS = [['LabVIEW VI', '#7c3aed'], ['Python', '#2440c4'], ['C/C++ DLL', '#17803d'], ['.NET', '#b45309']];
const LAY = {op: [84, 422], eng: [255, 384], adp: [410, 422], code: k => [548, 372 + k * 32]};
function lpLayers() {
  const x = LP.x, y = LP.y;
  let s = box(x, y, LP.w, LP.h, 'x8-pan') + tx(x + 14, y + 22, 'ชั้นของระบบ TestStand (ภาพวาดจำลอง)', 'x8-h');
  s += box(x + 16, y + 52, 136, 56, 'x8-bx amb') + tx(x + 84, y + 76, 'หน้าจอพนักงาน', 'x8-b', 'text-anchor="middle"') + tx(x + 84, y + 96, 'operator interface', 'x8-m', 'text-anchor="middle"');
  s += box(x + 168, y + 34, 176, 150, 'x8-bx blu') + tx(x + 256, y + 56, 'TestStand engine', 'x8-b', 'text-anchor="middle"');
  s += box(x + 180, y + 72, 152, 40, 'x8-bx w') + tx(x + 256, y + 97, 'sequence file', 'x8-m', 'text-anchor="middle"');
  s += box(x + 180, y + 124, 152, 40, 'x8-bx w') + tx(x + 256, y + 149, 'process model', 'x8-m', 'text-anchor="middle"');
  s += box(x + 362, y + 50, 82, 60, 'x8-bx') + tx(x + 403, y + 76, 'module', 'x8-m', 'text-anchor="middle"') + tx(x + 403, y + 94, 'adapter', 'x8-m', 'text-anchor="middle"');
  PILLS.forEach(([n, c], k) => { s += `<rect class="x8-code" id="x8c${k}" x="${x + 476}" y="${y + 20 + k * 32}" width="108" height="24" rx="12" style="stroke:${c}"/>` + tx(x + 530, y + 37 + k * 32, n, 'x8-m', `text-anchor="middle" style="fill:${c}!important"`); });
  s += `<path class="x8-ar" d="M${x + 152} ${y + 80} H${x + 168} M${x + 344} ${y + 80} H${x + 362} M${x + 444} ${y + 80} L${x + 476} ${y + 32} M${x + 444} ${y + 80} L${x + 476} ${y + 64} M${x + 444} ${y + 80} L${x + 476} ${y + 96} M${x + 444} ${y + 80} L${x + 476} ${y + 128}"/>`;
  s += tx(x + 16, y + 212, 'งานวัดจริงอยู่ในโค้ดที่ adapter เรียก TestStand ตัดสิน เก็บผล และทำรายงาน', 'x8-n');
  s += tx(x + 16, y + 238, 'ชื่อไฟล์ ชื่อ step และเกณฑ์ในบทนี้เป็นตัวอย่าง', 'x8-s');
  return s;
}
function lpFlow() {
  const x = LP.x, y = LP.y;
  let s = box(x, y, LP.w, LP.h, 'x8-pan') + tx(x + 14, y + 22, 'ลำดับการรันของหนึ่ง sequence', 'x8-h');
  [['Setup', '1 เตรียม'], ['Main', '2 ทดสอบ'], ['Cleanup', '3 เก็บกวาด']].forEach(([g, t], k) => {
    const bx = x + 20 + k * 196;
    s += `<rect class="x8-fb" id="x8fb${k}" x="${bx}" y="${y + 44}" width="168" height="64" rx="8" style="stroke:${GC[g]}"/>` + tx(bx + 84, y + 72, g, 'x8-b', `text-anchor="middle" style="fill:${GC[g]}!important"`) + tx(bx + 84, y + 94, t, 'x8-m', 'text-anchor="middle"');
    if (k < 2) s += `<path class="x8-ar" d="M${bx + 170} ${y + 76} H${bx + 194}"/>`;
  });
  s += `<path class="x8-jump" d="M${x + 300} ${y + 110} C ${x + 320} ${y + 160}, ${x + 440} ${y + 160}, ${x + 460} ${y + 112}"/><path class="x8-jumph" d="M${x + 452} ${y + 118} L${x + 460} ${y + 110} L${x + 466} ${y + 120}"/>`;
  s += tx(x + 300, y + 168, 'run-time error หรือ Terminate กระโดดมาที่ Cleanup', 'x8-n', 'text-anchor="start"');
  s += `<circle class="x8-fd" id="x8fd" r="7" cx="${x + 30}" cy="${y + 76}" opacity="0"/>`;
  s += box(x + 20, y + 190, 560, 48, 'x8-bx w') + tx(x + 36, y + 220, 'ไฟจาก PSU ตอนจบการรัน:', 'x8-b') + `<g id="x8psuSt">${tx(x + 250, y + 221, '-', 'x8-big')}</g>`;
  return s;
}
const NX = v => LP.x + 40 + (v - 3.10) / .40 * 520;
function lpLimit() {
  const x = LP.x, y = LP.y, ax = y + 61;
  let s = box(x, y, LP.w, LP.h, 'x8-pan') + tx(x + 14, y + 20, 'Numeric Limit Test: เกณฑ์ 3.17 ถึง 3.43 V (ตัวอย่าง)', 'x8-h');
  s += `<rect class="x8-pass" id="x8band" x="${NX(3.17)}" y="${ax - 11}" width="${NX(3.43) - NX(3.17)}" height="22"/>`;
  s += `<line class="x8-axis" x1="${NX(3.10)}" y1="${ax}" x2="${NX(3.50)}" y2="${ax}"/>`;
  [3.10, 3.20, 3.30, 3.40, 3.50].forEach(v => { s += `<line class="x8-axis" x1="${NX(v)}" y1="${ax - 5}" x2="${NX(v)}" y2="${ax + 5}"/>` + tx(NX(v), ax + 25, v.toFixed(2), 'x8-s', 'text-anchor="middle"'); });
  [[3.17, 'low 3.17'], [3.43, 'high 3.43']].forEach(([v, t]) => { s += `<line class="x8-lim" x1="${NX(v)}" y1="${ax - 18}" x2="${NX(v)}" y2="${ax + 16}"/>` + tx(NX(v), ax - 22, t, 'x8-limt', 'text-anchor="middle"'); });
  s += `<g id="x8mk"><line class="x8-mkl" x1="0" y1="-16" x2="0" y2="16"/><path class="x8-mk" d="M0 18 L7 30 L-7 30 Z"/><text class="x8-mkt" x="0" y="45" text-anchor="middle"></text></g>`;
  s += `<text class="x8-code2" id="x8ge" x="${x + 24}" y="${y + 128}">GELE  low ≤ ค่า ≤ high   (รวมค่าที่ชนขอบ)</text>`;
  s += `<text class="x8-code2" id="x8gt" x="${x + 24}" y="${y + 148}">GTLT  low &lt; ค่า &lt; high   (ไม่รวมขอบ)</text>`;
  const st = [['Passed', 'ok', 'วัดแล้วอยู่ในเกณฑ์'], ['Failed', 'bad', 'วัดแล้วหลุดเกณฑ์'], ['Error', 'err', 'เกิด run-time error'], ['Done', 'done', 'จบแต่ไม่ได้ตัดสิน'], ['Skipped', 'skip', 'ตั้ง Skip ไม่ได้รัน'], ['Terminated', 'term', 'ถูกสั่ง Terminate'], ['Running', 'run', 'กำลังรันอยู่'], ['Looping', 'run', 'กำลังวนรอบ']];
  st.forEach(([n, c, m], k) => { const cx = x + 20 + (k % 2) * 292, cy = y + 160 + Math.floor(k / 2) * 22; s += `<rect class="x8-pill ${c}" id="x8lg_${n}" x="${cx}" y="${cy}" width="88" height="19" rx="3"/><text class="x8-pt ${c}" x="${cx + 44}" y="${cy + 14}" text-anchor="middle">${n}</text>` + tx(cx + 96, cy + 14, m, 'x8-m'); });
  return s;
}
function lpModels() {
  const x = LP.x, y = LP.y;
  let s = box(x, y, LP.w, LP.h, 'x8-pan') + tx(x + 14, y + 22, 'process model: รันหลายบอร์ดอย่างไร', 'x8-h');
  [['Sequential', '#2440c4', 'ทีละตัว (ค่าตั้งต้น)'], ['Parallel', '#17803d', 'ช่องใครช่องมัน'], ['Batch', '#7c3aed', 'fixture เดียว ไปด้วยกัน']].forEach(([n, c, t], k) => {
    const bx = x + 14 + k * 196;
    s += `<rect class="x8-fb" id="x8pm${k}" x="${bx}" y="${y + 36}" width="184" height="170" rx="8" style="stroke:${c}"/>` + tx(bx + 92, y + 58, n, 'x8-b', `text-anchor="middle" style="fill:${c}!important"`) + tx(bx + 92, y + 196, t, 'x8-m', 'text-anchor="middle"');
    for (let j = 0; j < 3; j++) {
      const yy = y + 76 + j * 34;
      s += `<rect class="x8-uut" x="${bx + 10}" y="${yy}" width="44" height="24" rx="3"/>` + tx(bx + 32, yy + 17, k === 0 ? 'SN' + (j + 1) : k === 1 ? 'S' + j : 'UUT', 'x8-m', 'text-anchor="middle"');
      s += `<rect class="x8-trk" x="${bx + 60}" y="${yy + 6}" width="114" height="12" rx="2"/><rect class="x8-bar" id="x8b${k}${j}" x="${bx + 60}" y="${yy + 6}" width="0" height="12" rx="2" style="fill:${c}"/>`;
    }
    if (k === 2) s += `<rect class="x8-fix" x="${bx + 6}" y="${y + 70}" width="52" height="104" rx="4"/>`;
  });
  s += tx(x + 14, y + 228, 'Test UUTs (F5) ถามซีเรียลแล้ววนทดสอบทีละตัว', 'x8-n');
  s += tx(x + 14, y + 248, 'Single Pass (Ctrl+F5) รันรอบเดียว ไม่ถามซีเรียล', 'x8-n');
  return s;
}
const LPS = [lpLayers, lpFlow, lpLimit, lpModels];
function lpSet(api, k) { const g = api.q('#x8lp'); if (g) g.innerHTML = LPS[k](); }
function mark(api, v, c) { const g = api.q('#x8mk'); if (!g) return; const vv = Math.max(3.10, Math.min(3.50, v)); g.setAttribute('transform', `translate(${NX(vv).toFixed(1)},${LP.y + 61})`); const t = g.querySelector('text'); t.textContent = v.toFixed(3) + ' V'; g.setAttribute('class', 'x8-mkg ' + (c || '')); }

/* ---------- ResultList panel (right bottom) ---------- */
let RL = [];
function rlRender(api) {
  const g = api.q('#x8rl'); if (!g) return;
  let s = '';
  RL.slice(-5).forEach((r, i) => { const y = RB.y + 54 + i * 22; s += `<text class="x8-rl" x="${RB.x + 14}" y="${y}">${E(r[0])}</text><text class="x8-rl ${SC[r[1]] || ''}" x="${RB.x + 210}" y="${y}">${E(r[1])}</text><text class="x8-rl" x="${RB.x + 300}" y="${y}">${E(r[2] || '')}</text>`; });
  if (!RL.length) s = `<text class="x8-rl" x="${RB.x + 14}" y="${RB.y + 54}">ยังไม่มีผล</text>`;
  g.innerHTML = s;
}
let LOGB = true;
const resC = st => SC[st] === 'ok' ? 'ok' : SC[st] === 'bad' ? 'bad' : SC[st] === 'done' ? 'done' : 'may';
function rlPush(api, r) { RL.push(r); rlRender(api); if (LOGB && r[1]) api.log([`<span style="white-space:nowrap">${E(r[0])}</span>`, api.res(r[1], resC(r[1])), E(r[2] || '')], r[1] === 'Failed' ? 'bad' : ''); }

/* ---------- iso bench ---------- */
let I;
const PSU_IN = [1.2, 2.42, 1.2], DMM_IN = [6.4, 1.32, 1.9], BOARD = [5.7, 5.6, .7];
const M = {on: false, curT: 0, meas: false, err: false, call: null};
let ph = 0, blink = 0;
const callPt = (k, y) => [[W.x + W.w, y], [W.x + W.w + 10, y], I.P(...(k === 'psu' ? PSU_IN : k === 'dmm' ? DMM_IN : BOARD))];
function frame(api, dt) {
  ph += dt * .0005; blink += dt;
  const cur = api.qa('.x8-cur');
  const S = api.q('#x8pw') ? JSON.parse(api.q('#x8pw').dataset.p) : null;
  cur.forEach((e, j) => { if (!M.on || !S) { e.setAttribute('opacity', 0); return; } e.setAttribute('opacity', 1); const p = ptAt(S, (ph + j / cur.length) % 1); e.setAttribute('transform', `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`); });
  const led = api.q('#x8out'); if (led) led.setAttribute('class', 'x8-outled ' + (M.on ? 'on' : ''));
  const pv = api.q('#x8pv'), pa = api.q('#x8pa');
  if (pv) pv.textContent = M.on ? '12.00' : '0.00';
  if (pa) pa.textContent = M.on ? (0.84 + .02 * Math.sin(blink / 300)).toFixed(2) : '0.00';
  const dv = api.q('#x8dv');
  if (dv) dv.textContent = M.err ? '- - - -' : M.meas ? (M.meas + .0006 * Math.sin(blink / 170)).toFixed(3) : (M.on ? '' : '0.000');
  const cursor = api.q('#x8ptr'); if (cursor && +cursor.getAttribute('opacity')) cursor.style.opacity = .55 + .45 * Math.abs(Math.sin(blink / 260));
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
function call(api, key, k, cls = 'y') { // dot from the editor row to an instrument and back
  const d = api.q('#x8call'); if (!d) return Promise.resolve();
  d.setAttribute('class', 'x8-call ' + cls);
  const pts = callPt(k, rowY(rows.indexOf(key)) - 6);
  return api.along(d, pts, 700).then(() => api.along(d, [...pts].reverse(), 600)).then(() => d.setAttribute('class', 'x8-call'));
}
async function layerDot(api, k) {
  const d = api.q('#x8ld'); if (!d) return;
  const pts = [LAY.op, [LAY.eng[0] - 70, LAY.op[1]], LAY.eng, [LAY.eng[0] + 70, LAY.op[1]], LAY.adp, LAY.code(k)];
  api.qa('.x8-code').forEach((e, j) => e.classList.toggle('on', j === k));
  d.setAttribute('opacity', 1); await api.along(d, pts, 1300); d.setAttribute('opacity', 0);
}
const hp = (api, ids) => api.qa('.x8-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
const chipW = (api, key, t, c) => api.chip(W.x + 300, rowY(Math.max(0, rows.indexOf(key))) + 34, t, c);

/* ---------- the runner ---------- */
let runTok = 0;
const judge = (v, c) => c === 'NONE' ? 'Passed' : c === 'GTLT' ? (v > 3.17 && v < 3.43 ? 'Passed' : 'Failed') : (v >= 3.17 && v <= 3.43 ? 'Passed' : 'Failed');
async function runSeq(api, o = {}) {
  const tok = ++runTok, ok = () => tok === runTok, pace = o.pace || 1;
  o = Object.assign({v: 3.302, err: '', layers: false}, o);
  stat = {}; RL = []; rlRender(api); renderRows(api); M.on = false; M.meas = false; M.err = false;
  let jumped = false;
  const order = rows.filter(r => typeof r === 'string');
  const cleanupAt = rows.findIndex(r => r.g === 'Cleanup');
  for (const key of order) {
    if (!ok()) return;
    const inCleanup = rows.indexOf(key) > cleanupAt;
    if (jumped && !inCleanup) continue;
    ptr(api, key); stat[key] = 'Running'; renderRows(api); ptr(api, key);
    o.onStep?.(key);
    const m = modes[key];
    if (o.layers) fire(layerDot(api, key === 'v33' ? 0 : key === 'fw' ? 1 : key === 'i2c' ? 2 : 3));
    let st = 'Done', shown = '';
    if (m === 'Skip') { st = 'Skipped'; await spin(api, 500 * pace); }
    else if (key === 'init') { await Promise.all([call(api, key, 'psu'), call(api, key, 'dmm', 'b'), spin(api, 1300 * pace)]); }
    else if (key === 'on') { await Promise.all([call(api, key, 'psu'), spin(api, 700 * pace)]); M.on = true; shown = '12 V'; await spin(api, 500 * pace); }
    else if (key === 'off') { await Promise.all([call(api, key, 'psu'), spin(api, 700 * pace)]); M.on = false; M.meas = false; await spin(api, 400 * pace); }
    else if (key === 'v33') {
      if (m === 'Force Pass') { st = 'Passed'; shown = 'ไม่ได้วัด'; await spin(api, 700 * pace); }
      else if (o.err === 'v33') { M.err = true; await Promise.all([call(api, key, 'dmm', 'r'), spin(api, 1300 * pace)]); st = 'Error'; shown = 'เครื่องวัดไม่ตอบ'; }
      else { await Promise.all([call(api, key, 'dmm'), spin(api, 900 * pace)]); M.meas = o.v; await spin(api, 500 * pace); st = judge(o.v, cmp); shown = o.v.toFixed(3) + ' V'; }
    }
    else if (key === 'fw') { await Promise.all([call(api, key, 'board'), spin(api, 1000 * pace)]); st = 'Passed'; shown = 'v2.1'; }
    else if (key === 'i2c') { if (o.err === 'i2c') { await Promise.all([call(api, key, 'board', 'r'), spin(api, 1100 * pace)]); st = 'Error'; shown = 'อุปกรณ์ไม่ตอบ'; } else { await Promise.all([call(api, key, 'board'), spin(api, 1000 * pace)]); st = 'Passed'; } }
    if (!ok()) return;
    stat[key] = st; renderRows(api); ptr(api, key);
    rlPush(api, [STEPS[key].n, st, shown]);
    if (st === 'Error' && !inCleanup) { jumped = true; o.onJump?.(key); await spin(api, 500 * pace); }
  }
  if (!ok()) return;
  ptr(api, null); M.meas = false;
  o.onEnd?.(M.on);
  return {psuOn: M.on, stat: {...stat}};
}

/* ---------- step cards ---------- */
const TYPES = {Action: 'สั่งงาน ไม่ตัดสิน เช่น เปิดไฟ สถานะจึงเป็น Done', 'Numeric Limit Test': 'เทียบตัวเลขกับ low และ high', 'String Value Test': 'เทียบข้อความ เช่น เวอร์ชัน FW', 'Pass/Fail Test': 'โค้ดตอบจริงหรือเท็จ'};
let pick = 'v33';
function cardTypes(api) {
  api.cardA('step แต่ละแถวเป็นชนิดไหน', 'กดชื่อ step', `<div class="defs">${Object.keys(STEPS).map(k => `<button data-s="${k}" aria-pressed="${pick === k}">${E(STEPS[k].n)}</button>`).join('')}</div>
   <p class="defnote">step type: <code>${E(STEPS[pick].t)}</code><br>${E(TYPES[STEPS[pick].t])}${STEPS[pick].t === 'Numeric Limit Test' ? '<br>ถ้าเครื่องวัดค่าหลายค่าในขั้นเดียว ใช้ <code>Multiple Numeric Limit Test</code>' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; pick = b.dataset.s; cardTypes(api); ptr(api, pick); };
}
let fl = {place: 'cleanup', err: 'v33'};
function cardFlow(api, res) {
  const btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${fl[k] === v}">${s}</button>`;
  api.cardA('วางขั้นปิดไฟไว้ที่ไหน', 'เลือกแล้วกดรัน', `<div class="defs">${btn('place', 'cleanup', 'Power Off ใน Cleanup')}${btn('place', 'main', 'Power Off ท้าย Main')}</div>
   <div class="defs" style="padding-top:0">${btn('err', '', 'ไม่มี error')}${btn('err', 'v33', 'error ที่ Check 3V3 rail')}${btn('err', 'i2c', 'error ที่ I2C scan')}<button id="x8go">รัน Single Pass</button></div>
   <p class="defnote">${res ? (res.psuOn ? `${api.res('ไฟค้าง', 'bad')} error ทำให้ข้าม step ที่เหลือใน Main รวมถึง Power Off ที่วางไว้ท้าย Main` : `${api.res('ปิดไฟแล้ว', 'ok')} ${fl.err ? 'error กระโดดมาที่ Cleanup แล้ว Power Off ยังได้รัน' : 'รันครบทุกกลุ่ม'}`) : 'กดรันแล้วดูลูกศรในหน้าต่าง กับไฟ output บนแหล่งจ่าย'}</p>`);
  api.A.onclick = e => {
    if (e.target.closest('#x8go')) { fire(doFlow(api)); return; }
    const b = e.target.closest('[data-k]'); if (!b) return; fl[b.dataset.k] = b.dataset.v; rows = layout(fl.place); stat = {}; renderRows(api); cardFlow(api);
  };
}
async function doFlow(api) {
  rows = layout(fl.place); renderRows(api); psuSt(api, null);
  const res = await runSeq(api, {err: fl.err, onJump: () => flowJump(api), onStep: k => flowStep(api, k), onEnd: on => psuSt(api, on)});
  if (res) { cardFlow(api, res); }
}
function flowStep(api, k) { const g = rows.indexOf(k) > rows.findIndex(r => r.g === 'Cleanup') ? 2 : rows.indexOf(k) > rows.findIndex(r => r.g === 'Main') ? 1 : 0; api.qa('.x8-fb').forEach((e, j) => e.classList.toggle('on', j === g)); const d = api.q('#x8fd'); if (d) { d.setAttribute('opacity', 1); d.setAttribute('cx', LP.x + 104 + g * 196); d.setAttribute('cy', LP.y + 120); } }
function flowJump(api) { const j = api.q('.x8-jump'); if (j) { j.classList.add('on'); setTimeout(() => j.classList.remove('on'), 1800); } }
function psuSt(api, on) { const g = api.q('#x8psuSt'); if (g) g.innerHTML = tx(LP.x + 250, LP.y + 221, on == null ? '-' : on ? 'ยังเปิดอยู่ (ไฟค้าง)' : 'ปิดแล้ว', 'x8-big ' + (on ? 'bad' : on == null ? '' : 'ok')); }
let lim = {v: 3.302, c: 'GELE', mode: ''};
function cardLimit(api) {
  const st = lim.mode === 'Skip' ? 'Skipped' : lim.mode === 'Force Pass' ? 'Passed' : judge(lim.v, lim.c);
  const c = SC[st] === 'ok' ? 'ok' : SC[st] === 'bad' ? 'bad' : 'may';
  const btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${lim[k] === v}">${s}</button>`;
  api.cardA('Check 3V3 rail ตัดสินอย่างไร', 'เลื่อนค่าและเปลี่ยนแบบเทียบ', `<label class="sl">วัดได้ <input id="x8v" type="range" min="3.10" max="3.50" step="0.001" value="${lim.v}"> <b>${lim.v.toFixed(3)} V</b> ${api.res(st, c)}</label>
   <div class="defs" style="padding-top:0">${btn('c', 'GELE', 'GELE')}${btn('c', 'GTLT', 'GTLT')}${btn('c', 'NONE', 'No Comparison')}${btn('mode', '', 'run mode ปกติ')}${btn('mode', 'Skip', 'Skip')}${btn('mode', 'Force Pass', 'Force Pass')}</div>
   <p class="defnote">${lim.mode === 'Skip' ? 'step ไม่ได้รัน ไม่มีการวัดเลย' : lim.mode === 'Force Pass' ? '<b class="x8-hot">ผ่านทั้งที่ไม่ได้วัด ต้องเปลี่ยนกลับก่อนใช้ผลิต</b>' : lim.c === 'NONE' ? 'No Comparison ไม่ตัดสิน จึงได้ Passed เสมอ' : (lim.v === 3.43 || lim.v === 3.17) ? 'ค่าชนขอบพอดี GELE รวมขอบจึงผ่าน GTLT ไม่รวมจึงไม่ผ่าน ต้องเลือกให้ตรงสเปก' : `${lim.c} ${lim.c === 'GELE' ? 'รวม' : 'ไม่รวม'}ค่าที่ชนขอบ`}</p>
   <div class="defs" style="padding-top:0"><button data-q="3.43">ลองค่า 3.430 พอดี</button></div>`);
  api.A.oninput = e => { if (e.target.id !== 'x8v') return; lim.v = +(+e.target.value).toFixed(3); cardLimit(api); limSync(api); document.getElementById('x8v').focus(); };
  api.A.onclick = e => { const q = e.target.closest('[data-q]'); if (q) { lim.v = +q.dataset.q; cardLimit(api); limSync(api); return; } const b = e.target.closest('[data-k]'); if (!b) return; lim[b.dataset.k] = b.dataset.v; cardLimit(api); limSync(api); };
}
function limSync(api) {
  cmp = lim.c; modes = lim.mode ? {v33: lim.mode} : {};
  const st = lim.mode === 'Skip' ? 'Skipped' : lim.mode === 'Force Pass' ? 'Passed' : judge(lim.v, lim.c);
  stat.v33 = st; renderRows(api); mark(api, lim.v, SC[st]); M.meas = lim.mode ? false : lim.v;
  api.q('#x8ge')?.classList.toggle('on', lim.c === 'GELE'); api.q('#x8gt')?.classList.toggle('on', lim.c === 'GTLT');
  api.qa('[id^=x8lg_]').forEach(e => e.classList.toggle('hot', e.id === 'x8lg_' + st));
}
let pm = {m: 0, n: 3};
function cardModel(api) {
  const steps = 6, uut = pm.n, rowsS = uut * steps;
  const btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${pm[k] === v}">${s}</button>`;
  api.cardA('process model และแถวในฐานข้อมูล', 'เลือกแบบและจำนวนบอร์ด', `<div class="defs">${btn('m', 0, 'Sequential')}${btn('m', 1, 'Parallel')}${btn('m', 2, 'Batch')}</div>
   <label class="sl">จำนวน UUT <input id="x8n" type="range" min="1" max="6" step="1" value="${uut}"> <b>${uut}</b></label>
   <p class="defnote">${['ทดสอบทีละตัว เสร็จตัวหนึ่งแล้วจึงเริ่มตัวถัดไป', 'แต่ละ test socket อิสระกัน เริ่มและหยุดเมื่อไรก็ได้', 'fixture เดียวใส่หลายตัว ทดสอบไปด้วยกัน ได้รายงานรวมของ batch'][pm.m]}<br>ถ้าลงฐานข้อมูลด้วย schema ตั้งต้นของ NI: <code>UUT_RESULT</code> <b>${uut}</b> แถว (ตัวละแถว) และ <code>STEP_RESULT</code> <b>${rowsS}</b> แถว (${uut} ตัว คูณ ${steps} step)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; pm[b.dataset.k] = +b.dataset.v; cardModel(api); fire(models(api, pm.m)); };
  api.A.oninput = e => { if (e.target.id !== 'x8n') return; pm.n = +e.target.value; cardModel(api); dbB(api); document.getElementById('x8n').focus(); };
  dbB(api);
}
const CARDS = [cardTypes, cardFlow, cardLimit, cardModel];
let mTok = 0;
async function models(api, only) {
  const tok = ++mTok;
  api.qa('[id^=x8pm]').forEach((e, k) => e.classList.toggle('on', only == null || k === only));
  const set = (k, j, w) => { const b = api.q(`#x8b${k}${j}`); if (b) b.setAttribute('width', Math.max(0, Math.min(114, w)).toFixed(1)); };
  const lens = [.7, 1, .45];
  await api.tween(4200, (e, t) => {
    if (tok !== mTok) return;
    for (let j = 0; j < 3; j++) { const a = Math.max(0, Math.min(1, t * 3 - j)); set(0, j, a * 114); }
    for (let j = 0; j < 3; j++) set(1, j, Math.min(1, t / lens[j]) * 114);
    for (let j = 0; j < 3; j++) set(2, j, Math.min(1, t * 1.25) * 114);
  });
}

/* ---------- card B ---------- */
const rlB = api => api.cardB('ResultList: ผลทุก step', 'ค่าตัวอย่าง', api.logTable(['step', 'สถานะ', 'ค่า'], 'ยังไม่ได้รัน'));
function dbB(api) {
  const n = pm.n;
  api.cardB('ผลไปที่ไหนต่อ', 'process model ทำหลังรัน', `<div class="mes"><table><tbody><tr><td>รายงาน</td><td><code>ATML</code> <code>XML</code> เป็นโครงสร้าง อ่านต่อด้วยโปรแกรมง่าย <code>HTML</code> <code>ASCII</code></td></tr><tr><td>UUT_RESULT</td><td><b>${n}</b> แถว ตัวละแถว</td></tr><tr><td>STEP_RESULT</td><td><b>${n * 6}</b> แถว step ละแถว</td></tr><tr><td>วิเคราะห์</td><td>NI แนะนำให้ดึงจากฐานข้อมูล เร็วกว่าแกะไฟล์รายงาน</td></tr></tbody></table></div>`);
}

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x8hw']); ptr(a, 'init'); a.chip(W.x + 330, W.y + 60, 'ภาพวาดจำลองของ sequence file'); fire(runSeq(a, {layers: true, pace: 1.4})); },
   a => { fire(layerDot(a, 0).then(() => layerDot(a, 1)).then(() => layerDot(a, 2)).then(() => layerDot(a, 3))); a.chip(LP.x + 300, LP.y + 196, 'step เรียกโค้ดผ่าน module adapter'); },
   a => { hp(a, ['x8hpsu', 'x8hdmm']); chipAt(a, [3, 0, 2.8], -60, -20, 'โค้ดที่ถูกเรียกสั่งเครื่องมือจริง'); },
   a => { hp(a, ['x8hpsu']); pick = 'on'; cardTypes(a); chipW(a, 'on', 'Action: สั่งงาน ไม่ตัดสิน = Done'); },
   a => { hp(a, ['x8hdmm']); pick = 'v33'; cardTypes(a); chipW(a, 'v33', 'Numeric Limit: 3.302 อยู่ใน 3.17..3.43 = Passed'); },
   a => { hp(a, ['x8hbrd']); pick = 'fw'; cardTypes(a); chipW(a, 'fw', 'String Value เทียบข้อความ  Pass/Fail ตอบจริงเท็จ'); },
   a => { hp(a, ['x8hrb']); a.chip(RB.x + 40, RB.y - 8, 'ResultList เก็บผลทุก step'); fire(runSeq(a, {pace: .8})); },
   a => { hp(a, []); a.chip(LP.x + 20, LP.y + 132, 'พนักงานกดเริ่มจาก operator interface'); fire(layerDot(a, 1)); }],
  [a => { hp(a, ['x8hw']); a.chip(W.x + 330, W.y + 60, 'Product_FCT.seq: MainSequence'); fire((async () => { for (const k of [0, 1, 2, 0, 1, 2]) { a.qa('.x8-fb').forEach((e, j) => e.classList.toggle('on', j === k)); await a.sleep(700); } })()); },
   a => { fl = {place: 'cleanup', err: ''}; cardFlow(a); fire(doFlow(a)); a.chip(W.x + 300, W.y + 60, 'Setup แล้ว Main แล้ว Cleanup'); },
   a => { a.qa('.x8-jump').forEach(e => e.classList.add('on')); a.chip(LP.x + 290, LP.y + 196, 'error หรือ Terminate: กระโดดไป Cleanup', 'bad'); },
   a => { fl = {place: 'cleanup', err: 'v33'}; cardFlow(a); hp(a, ['x8hdmm']); fire(doFlow(a)); chipAt(a, [6, 0, 3.6], -90, -14, 'สายมิเตอร์หลุด: Error', 'bad'); },
   a => { hp(a, ['x8hpsu']); chipAt(a, [3, 0, 2.8], -80, -20, 'Power Off ใน Cleanup ยังได้รัน: ไฟปิด'); },
   a => { fl = {place: 'main', err: 'v33'}; cardFlow(a); rows = layout('main'); renderRows(a); hp(a, ['x8hw']); fire(doFlow(a)); a.chip(W.x + 300, W.y + 60, 'แบบผิด: Power Off อยู่ท้าย Main', 'may'); },
   a => { hp(a, ['x8hpsu', 'x8hbrd']); chipAt(a, [3, 0, 2.8], -80, -20, 'ไฟค้าง: output ยังติด', 'bad'); },
   a => { hp(a, []); a.chip(W.x + 300, W.y + 60, 'ปิดไฟไว้ใน Cleanup เสมอ'); fl = {place: 'cleanup', err: 'v33'}; cardFlow(a); fire(doFlow(a)); }],
  [a => { lim = {v: 3.302, c: 'GELE', mode: ''}; cardLimit(a); limSync(a); a.chip(LP.x + 200, LP.y + 110, 'ช่วงสีเขียว = ผ่าน'); },
   a => { fire(a.tween(4000, e => { lim.v = +(3.302 + e * (3.43 - 3.302)).toFixed(3); limSync(a); })); a.q('#x8ge')?.classList.add('on'); a.chip(LP.x + 200, LP.y + 110, 'GELE รวมค่าที่ชนขอบ'); },
   a => { lim = {v: 3.43, c: 'GTLT', mode: ''}; cardLimit(a); limSync(a); a.chip(LP.x + 200, LP.y + 110, '3.430 พอดี: GELE ผ่าน  GTLT ไม่ผ่าน', 'may'); fire((async () => { for (const c of ['GELE', 'GTLT', 'GELE', 'GTLT']) { lim.c = c; limSync(a); cardLimit(a); await a.sleep(900); } })()); },
   a => { lim = {v: 3.43, c: 'NONE', mode: ''}; cardLimit(a); limSync(a); a.chip(LP.x + 200, LP.y + 110, 'No Comparison: Passed เสมอ', 'may'); },
   a => { lim = {v: 3.05, c: 'GELE', mode: ''}; cardLimit(a); cmp = 'GELE'; modes = {}; hp(a, ['x8hdmm']); fire(runSeq(a, {v: 3.05, pace: .8})); chipW(a, 'v33', 'Failed: วัดได้ 3.05 V หลุดเกณฑ์', 'bad'); limSync(a); },
   a => { hp(a, ['x8hdmm']); fire(runSeq(a, {err: 'v33', pace: .8}).then(() => { a.qa('[id^=x8lg_]').forEach(e => e.classList.toggle('hot', e.id === 'x8lg_Error')); })); chipW(a, 'v33', 'Error: เครื่องวัดไม่ตอบ ยังสรุปไม่ได้ว่าบอร์ดเสีย', 'may'); },
   a => { lim = {v: 3.05, c: 'GELE', mode: 'Skip'}; cardLimit(a); modes = {v33: 'Skip'}; fire(runSeq(a, {v: 3.05, pace: .8}).then(() => { a.qa('[id^=x8lg_]').forEach(e => e.classList.toggle('hot', e.id === 'x8lg_Skipped')); })); chipW(a, 'v33', 'Skip ค้างจาก debug: บอร์ดผ่านทั้งที่ไม่ได้วัด', 'bad'); },
   a => { lim = {v: 3.302, c: 'GELE', mode: ''}; modes = {}; cardLimit(a); limSync(a); hp(a, []); a.chip(LP.x + 200, LP.y + 110, 'Error ไม่ใช่ Failed และห้ามมี step ค้าง Skip'); }],
  [a => { pm.m = 0; cardModel(a); fire(models(a, 0)); a.chip(LP.x + 20, LP.y + 132, 'Sequential: SN1 เสร็จแล้วจึง SN2'); },
   a => { pm.m = 1; cardModel(a); fire(models(a, 1)); a.chip(LP.x + 216, LP.y + 132, 'Parallel: แต่ละช่องอิสระกัน'); },
   a => { pm.m = 2; cardModel(a); fire(models(a, 2)); a.chip(LP.x + 400, LP.y + 132, 'Batch: ไปด้วยกัน รายงานรวม'); },
   a => { hp(a, ['x8htb']); a.chip(W.x + 230, W.y + 78, 'F5 ถามซีเรียล วนทีละตัว  Ctrl+F5 รอบเดียว'); fire((async () => { for (let i = 0; i < 4; i++) { a.q('#x8tb0')?.classList.toggle('on', i % 2 === 0); a.q('#x8tb1')?.classList.toggle('on', i % 2 === 1); await a.sleep(800); } })()); },
   a => { hp(a, ['x8hrb']); fire(runSeq(a, {pace: .7})); a.chip(RB.x + 40, RB.y - 8, 'engine เก็บผลไว้ใน ResultList ก่อน'); },
   a => { a.chip(RB.x + 40, RB.y - 8, 'ATML XML HTML ASCII'); fire(fmts(a)); },
   a => { fire((async () => { for (let n = 1; n <= 3; n++) { pm.n = n; cardModel(a); await a.sleep(900); } })()); a.chip(RB.x + 40, RB.y - 8, 'UUT_RESULT ตัวละแถว  STEP_RESULT step ละแถว'); },
   a => { hp(a, []); a.chip(W.x + 260, W.y + 60, 'แก้เกณฑ์หรือ sequence เอง: ถามพี่ที่หน้างานก่อน', 'may'); }]
];
async function fmts(api) { runTok++; M.on = false; M.meas = false; ptr(api, null); RL = []; rlRender(api); for (const f of ['ATML', 'XML', 'HTML', 'ASCII']) { rlPush(api, ['รายงาน ' + f, '', f === 'ATML' || f === 'XML' ? 'มีโครงสร้าง' : '']); await api.sleep(700); } }

/* ---------- lab ---------- */
const CASES = [
  {id: 'fail', o: {v: 3.05}, c: 'GELE', m: {}},
  {id: 'err', o: {err: 'v33'}, c: 'GELE', m: {}},
  {id: 'skip', o: {v: 3.05}, c: 'GELE', m: {v33: 'Skip'}},
  {id: 'edge', o: {v: 3.43}, c: 'GTLT', m: {}},
  {id: 'pass', o: {v: 3.296}, c: 'GELE', m: {}}];
const ACT = [['fail', 'บอร์ดไม่ผ่านเกณฑ์จริง ส่งวิเคราะห์ตามขั้นตอน'], ['err', 'ตรวจเครื่องวัดและสายก่อน ยังสรุปว่าบอร์ดเสียไม่ได้'], ['skip', 'มี step ค้าง Skip ไม่ได้วัด แจ้งพี่ให้แก้ run mode แล้วรันใหม่'], ['edge', 'ค่าชนขอบพอดี เทียบชนิดการเทียบกับสเปกก่อน (สเปกรวมขอบ)'], ['pass', 'ผ่านครบ ส่งบอร์ดไปขั้นถัดไป']];
let LB = {c: -1, ran: false, v: -1, busy: false};
async function labRun(api) {
  if (LB.c < 0 || LB.busy) return; LB.busy = true;
  const c = CASES[LB.c];
  try { rows = layout('cleanup'); cmp = c.c; modes = {...c.m}; api.cardB('ResultList: ผลทุก step', 'ค่าตัวอย่าง', api.logTable(['step', 'สถานะ', 'ค่า'], 'กำลังรัน')); await runSeq(api, Object.assign({pace: 1}, c.o)); LB.ran = true; }
  finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  const c = LB.c >= 0 ? CASES[LB.c] : null;
  api.cardA('อ่านผลแล้วตัดสินใจ', c ? (c.id === 'edge' ? 'สเปกของรุ่นนี้รวมค่าที่ขอบ (ตัวอย่าง)' : 'สถานีตัวอย่าง') : 'กดสุ่มบอร์ดก่อน', `<div class="defs"><button data-a="run" ${!c || LB.busy ? 'disabled' : ''}>รัน Single Pass (Ctrl+F5)</button></div>
   <p class="defnote">ดูสถานะในหน้าต่าง แล้วเลือกสิ่งที่ควรทำ</p><div class="defs" style="padding-top:0">${ACT.map(([id, t], k) => `<button data-v="${k}" ${!LB.ran ? 'disabled' : ''} aria-pressed="${LB.v === k}">${t}</button>`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-a],[data-v]'); if (!b || b.disabled) return; if (b.dataset.a) fire(labRun(api)); else { LB.v = +b.dataset.v; labCard(api); api.side(labSide(api)); } };
}
function labSide(api) {
  if (LB.c < 0) return '<div class="blk stepc"><h3><i>?</i>บอร์ดตัวนี้เป็นอะไร</h3><p>กด <b>สุ่มบอร์ด</b> แล้วกดรันในการ์ด อ่านสถานะแต่ละ step ในหน้าต่าง แล้วเลือกสิ่งที่ควรทำ</p></div>';
  const c = CASES[LB.c];
  let res = '';
  if (LB.v >= 0) {
    const ok = ACT[LB.v][0] === c.id;
    const why = {fail: 'Check 3V3 rail ขึ้น Failed ที่ 3.050 V ซึ่งต่ำกว่า low 3.17 แปลว่าวัดได้จริงแต่หลุดเกณฑ์', err: 'Check 3V3 rail ขึ้น Error เพราะเครื่องวัดไม่ตอบ จึงยังไม่ได้ค่าจริงจากบอร์ด ต้องหาสาเหตุที่เครื่องวัดหรือสายก่อน', skip: 'Check 3V3 rail ขึ้น Skipped จึงไม่ได้วัดแรงดันเลย ถ้าปล่อยไว้ บอร์ดจะผ่านทั้งที่ไม่ได้วัด', edge: 'วัดได้ 3.430 พอดี แต่ step ตั้งแบบ GTLT ซึ่งไม่รวมขอบ ถ้าสเปกรวมขอบต้องใช้ GELE', pass: 'ทุก step ขึ้น Passed หรือ Done และ Power Off ใน Cleanup ได้รัน'}[c.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : 'ดูสถานะของแถว Check 3V3 rail อีกครั้ง และดูว่าในวงเล็บมี run mode หรือชนิดการเทียบอะไร'}</p></div>`;
  }
  return `<div class="blk stepc"><h3><i>?</i>อ่านสถานะให้แยก</h3><p>Passed, Failed, Error และ Skipped แปลต่างกัน เลือกสิ่งที่ควรทำให้ตรงกับสถานะ</p></div>${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b2-8',
  title: 'TestStand',
  sub: 'โปรแกรมของ NI ที่คุมลำดับการทดสอบ เรียกโค้ดวัดจริง ตัดสินตามเกณฑ์ แล้วเก็บผลทุกขั้น ต้องรู้ว่า **ปิดไฟไว้ใน Cleanup** และอ่าน **Error แยกจาก Failed**',
  cap: 'หน้าต่างซ้ายเป็นภาพวาดจำลองของ sequence file ไม่ใช่หน้าจอจริง ชื่อไฟล์ ชื่อ step เกณฑ์ เวอร์ชัน FW และค่าที่วัดได้เป็นตัวอย่าง',
  alt: 'ภาพวาดจำลองหน้าต่าง TestStand มีกลุ่ม Setup Main Cleanup และสถานะของแต่ละ step ด้านขวามีแหล่งจ่ายไฟ มิเตอร์ และบอร์ดบน fixture',
  view: [1040, 610],
  css: `
#scene .x8-win{fill:#fbfbfd;stroke:#9aa3ad;stroke-width:1.2}#scene .x8-bar{fill:#d9dee6}
#scene .x8-wt{font:600 12.5px var(--mono);fill:#2a3038!important}
#scene .x8-tb{fill:#fff;stroke:#9aa3ad;stroke-width:1;transition:fill .2s}#scene .x8-tb.on{fill:#fff3d3;stroke:#c98a00;stroke-width:2}
#scene .x8-tbt{font:600 12px var(--sans);fill:#1d2328!important}
#scene .x8-ch{font:600 12px var(--sans);fill:#5b6570!important}
#scene .x8-grp{font:700 13.5px var(--mono)}#scene .x8-gs{font:500 12.5px var(--sans);fill:#5b6570!important}
#scene .x8-rowbg{fill:transparent;transition:fill .2s}#scene .x8-rowbg.on{fill:#fff3d3}
#scene .x8-sn{font:500 13px var(--mono);fill:#1d2328!important}#scene .x8-st{font:500 12.5px var(--sans);fill:#6b3fc4!important}#scene .x8-lm{font:500 12px var(--mono);fill:#9a5b00!important}
#scene .x8-pill{stroke-width:1.2}#scene .x8-pt{font:600 12px var(--mono)}
#scene .x8-pill.ok{fill:#dff3e6;stroke:#17803d}#scene .x8-pt.ok{fill:#17803d!important}
#scene .x8-pill.bad{fill:#fde2e0;stroke:#b42318}#scene .x8-pt.bad{fill:#b42318!important}
#scene .x8-pill.err{fill:#efe4ff;stroke:#7c3aed}#scene .x8-pt.err{fill:#6b2bd6!important}
#scene .x8-pill.done{fill:#eef0f3;stroke:#7d848b}#scene .x8-pt.done{fill:#4b545e!important}
#scene .x8-pill.skip{fill:#fff1cf;stroke:#c98a00}#scene .x8-pt.skip{fill:#8a5300!important}
#scene .x8-pill.term{fill:#e7e9ec;stroke:#1d2328}#scene .x8-pt.term{fill:#1d2328!important}
#scene .x8-pill.run{fill:#e3ebff;stroke:#2440c4}#scene .x8-pt.run{fill:#2440c4!important}
#scene .x8-pill.hot{stroke-width:3}
#scene #x8ptr{fill:#f0ac18;stroke:#7a5200;stroke-width:1}
#scene .x8-pan{fill:#fbfbfd;stroke:#c9cfd6}
#scene .x8-h{font:600 13.5px var(--sans);fill:#1d2328!important}#scene .x8-b{font:600 13.5px var(--sans);fill:#1d2328!important}#scene .x8-m{font:500 12.5px var(--mono);fill:#1d2328!important}
#scene .x8-n{font:600 13px var(--sans);fill:#b42318!important}#scene .x8-s{font:500 12px var(--sans);fill:#5b6570!important}
#scene .x8-bx{fill:#f3ede2;stroke:#1d2328;stroke-width:1.4}#scene .x8-bx.amb{fill:#fff6d6;stroke:#c98a00}#scene .x8-bx.blu{fill:#eaf1fd;stroke:#2440c4}#scene .x8-bx.w{fill:#fff;stroke:#9aa3ad}
#scene .x8-code{fill:#fff;stroke-width:1.6;transition:fill .2s}#scene .x8-code.on{fill:#fff3d3;stroke-width:3}
#scene .x8-ar{fill:none;stroke:#7d848b;stroke-width:1.8}
#scene #x8ld{fill:var(--y);stroke:#7a5200;stroke-width:1}
#scene .x8-fb{fill:#fff;stroke-width:1.6;transition:fill .2s}#scene .x8-fb.on{fill:#fff3d3;stroke-width:3}
#scene .x8-jump{fill:none;stroke:#b42318;stroke-width:2;stroke-dasharray:6 5;opacity:.45}#scene .x8-jump.on{opacity:1;stroke-width:3}#scene .x8-jumph{fill:none;stroke:#b42318;stroke-width:2}
#scene .x8-fd{fill:var(--y);stroke:#7a5200;transition:cx .4s,cy .4s}
#scene .x8-big{font:700 15px var(--sans);fill:#1d2328!important}#scene .x8-big.bad{fill:#b42318!important}#scene .x8-big.ok{fill:#17803d!important}
#scene .x8-pass{fill:#dff3e6;stroke:#17803d}#scene .x8-axis{stroke:#1d2328;stroke-width:1.6}#scene .x8-lim{stroke:#b42318;stroke-width:2.2}
#scene .x8-limt{font:600 12.5px var(--mono);fill:#b42318!important}
#scene .x8-mk{fill:#7c3aed}#scene .x8-mkl{stroke:#7c3aed;stroke-width:3}#scene .x8-mkt{font:700 12.5px var(--mono);fill:#6b2bd6!important}#scene #x8mk{transition:transform .15s}
#scene .x8-code2{font:500 13px var(--mono);fill:#5b6570!important}#scene .x8-code2.on{fill:#17803d!important;font-weight:700}
#scene .x8-uut{fill:#dff3e6;stroke:#17803d}#scene .x8-trk{fill:#eef0f3}#scene .x8-fix{fill:none;stroke:#7d848b;stroke-width:1.6;stroke-dasharray:4 3}
#scene .x8-rlp{fill:#20262b;stroke:#0d1013}#scene .x8-rlt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x8-rl{font:500 12.5px var(--mono);fill:#e8ecef!important}#scene .x8-rl.ok{fill:#5fe08f!important}#scene .x8-rl.bad{fill:#ff8a8a!important}#scene .x8-rl.err{fill:#c8a6ff!important}#scene .x8-rl.skip{fill:#f4c64e!important}#scene .x8-rl.done{fill:#b8c2cc!important}
#scene .x8-psuf{fill:#2a2e33}#scene .x8-strip{fill:#c9ced6}#scene .x8-7s{font:700 16px var(--mono);fill:#ff4a3a!important}#scene .x8-7l{font:600 12px var(--mono);fill:#ff8a7a!important}
#scene .x8-knob{fill:#eceef0;stroke:#8a929b;stroke-width:1}
#scene .x8-outled{fill:#4a5058;stroke:#222;stroke-width:.8}#scene .x8-outled.on{fill:#36d46f}
#scene .x8-lcd{fill:#c8d3b4;stroke:#6b7480;stroke-width:1}#scene .x8-lcdt{font:700 13.5px var(--mono);fill:#1d2328!important}
#scene .x8-dial{fill:#2b2f34;stroke:#111;stroke-width:1}
#scene .x8-wr{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}#scene .x8-wr.r{stroke:#d22f2a}#scene .x8-wr.k{stroke:#1a1a1a}
#scene .x8-cur{fill:var(--y);stroke:#7a5200;stroke-width:1}
#scene .x8-call{opacity:0}#scene .x8-call.y,#scene .x8-call.b,#scene .x8-call.r{opacity:1}
#scene .x8-call.y{fill:var(--y);stroke:#7a5200}#scene .x8-call.b{fill:#6fb6ff;stroke:#1b4f8a}#scene .x8-call.r{fill:var(--r);stroke:#7a1d1d}
#scene .x8-tp{fill:#e0b84a;stroke:#7a5200;stroke-width:1}
#scene .x8-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x8-hl.on{opacity:1}
#scene .x8-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x8-sk{font:600 11px var(--mono);fill:#f2f2f2!important}
.x8-hot{color:var(--r);font-weight:700}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'TestStand ทำอะไร',
      say: ['TestStand คือโปรแกรมของ NI ที่ใช้จัดลำดับขั้นทดสอบ ดูหน้าต่างทางซ้ายบน ซึ่งเป็นภาพวาดจำลองของ sequence file โดยแต่ละแถวคือหนึ่ง step',
        'TestStand ไม่ได้วัดเอง แต่ละ step เรียกโค้ดที่เขียนด้วย LabVIEW, C หรือ C++, .NET หรือ Python ผ่านตัวกลางที่เรียกว่า module adapter ดูจุดสีเหลืองในแผงด้านล่างที่วิ่งจาก engine ผ่าน adapter ไปหาโค้ด',
        'โค้ดที่ถูกเรียกนี่เองที่สั่งเครื่องมือจริง ดูจุดที่วิ่งจากแถวในหน้าต่างไปหาแหล่งจ่ายไฟกับมิเตอร์ทางขวา',
        'step แต่ละแบบเรียกว่า step type ถ้าเป็น Action มันแค่สั่งงานโดยไม่ตัดสิน เช่น Power On 12V ซึ่งเปิดไฟจากแหล่งจ่าย สถานะจึงขึ้นว่า Done',
        'ถ้าเป็น Numeric Limit Test มันจะเอาตัวเลขที่วัดได้ไปเทียบกับ low และ high เช่น Check 3V3 rail ที่มิเตอร์อ่านได้ 3.302 โวลต์ ซึ่งอยู่ระหว่าง 3.17 กับ 3.43 จึงขึ้น Passed',
        'String Value Test ใช้เทียบข้อความ เช่นเวอร์ชันของเฟิร์มแวร์ ส่วน Pass/Fail Test ให้โค้ดตอบกลับมาว่าจริงหรือเท็จ เช่น I2C scan',
        'TestStand ตัดสินผ่านหรือไม่ผ่านตามเกณฑ์ เก็บผลทุกขั้นไว้ ดูรายการผลในกรอบสีดำทางขวาล่าง และยังตั้งค่าให้ทำรายงานหรือบันทึกลงฐานข้อมูลได้ด้วย',
        'ส่วนพนักงานในไลน์จะกดเริ่มจากหน้าจอที่เรียกว่า operator interface โดยไม่ต้องเปิดหน้าแก้โปรแกรมแบบนี้เลย'],
      p: 'TestStand ของ NI **จัดลำดับขั้นทดสอบ** แต่ละ step เรียกโค้ด LabVIEW, C/C++, .NET หรือ Python ผ่าน `module adapter` แล้วตัดสินตามเกณฑ์และเก็บผลทุกขั้น พนักงานกดเริ่มจาก `operator interface`',
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายไฟบนโต๊ะทดสอบ step แบบ Action อย่าง Power On 12V สั่งให้เครื่องแบบนี้จ่ายไฟ จอขวาแสดงแรงดัน จอซ้ายแสดงกระแส'}],
      kv: [['Action', 'สั่งงาน ไม่ตัดสิน เช่น เปิดไฟ'], ['Pass/Fail Test', 'โค้ดตอบจริงหรือเท็จ'], ['Numeric Limit Test', 'เทียบตัวเลขกับ low/high (หลายค่าในขั้นเดียวใช้ Multiple Numeric Limit)'], ['String Value Test', 'เทียบข้อความ เช่น เวอร์ชัน FW']],
      mis: ['คิดว่า TestStand วัดเอง ที่จริง **งานวัดจริงอยู่ในโค้ดที่ adapter เรียก**', 'ตัวอย่างในบทนี้ (ชื่อไฟล์ ชื่อ step เกณฑ์) **เป็นตัวอย่าง**'],
      q: {q: 'step ชนิดไหนสั่งงานอย่างเดียวโดยไม่ตัดสินผ่านหรือไม่ผ่าน', o: ['Numeric Limit Test', 'Action', 'Pass/Fail Test'], a: 1, w: 'Action สั่งงาน เช่นเปิดไฟ จบแล้วได้สถานะ Done ไม่ได้ตัดสิน'}},
    {t: 'Setup, Main, Cleanup และ error',
      say: ['sequence file เป็นไฟล์นามสกุล .seq ข้างในมี sequence ชุดหลักชื่อ MainSequence และแต่ละ sequence แบ่งเป็นสามกลุ่ม ดูแถบสีที่หัวของแต่ละกลุ่มในหน้าต่าง',
        'TestStand รันตามลำดับ คือ Setup เพื่อเตรียมเครื่องมือ แล้ว Main ซึ่งเป็นการทดสอบจริง แล้วจบที่ Cleanup เพื่อเก็บกวาด ดูลูกศรสีเหลืองที่ไล่ลงไปทีละแถว',
        'สิ่งสำคัญคือ ถ้าเกิด run-time error หรือมีคนสั่ง Terminate ระหว่างรัน TestStand จะกระโดดไปทำ Cleanup ทันที ดูเส้นประสีแดงในแผงด้านล่าง',
        'ดูตอนนี้ สายมิเตอร์หลุด แถว Check 3V3 rail จึงขึ้น Error แล้วลูกศรก็ข้าม step ที่เหลือใน Main ไปที่ Power Off ใน Cleanup เลย',
        'เพราะแบบนี้ ขั้นปิดไฟต้องอยู่ใน Cleanup เสมอ ไฟจากแหล่งจ่ายจึงถูกปิดแม้จะเกิด error กลางทาง ดูไฟ output บนแหล่งจ่ายที่ดับลง',
        'ทีนี้ลองดูแบบที่ผิด ถ้าวาง Power Off ไว้ท้าย Main แล้วเกิด error ที่เดิม ลูกศรจะกระโดดข้ามแถวนั้นไปเลย',
        'ผลคือไฟค้าง ไฟ output บนแหล่งจ่ายยังติดอยู่ และบอร์ดยังมีไฟเลี้ยงทั้งที่การทดสอบจบแล้ว ดูบรรทัดสุดท้ายในแผงด้านล่างที่บอกว่าไฟยังเปิดอยู่',
        'จำไว้ว่าขั้นปิดไฟต้องวางไว้ใน Cleanup เสมอ ลองสลับตำแหน่งและจุดที่เกิด error ในการ์ดด้านล่างดูได้'],
      p: 'ไฟล์ `.seq` มี `MainSequence` แต่ละ sequence รัน `Setup` แล้ว `Main` แล้ว `Cleanup` ถ้าเกิด run-time error หรือสั่ง Terminate TestStand **กระโดดไปทำ Cleanup** จึงต้องวาง **ปิดไฟ** ไว้ใน Cleanup',
      photos: [{f: 'bench_psu.jpg', t: 'ดูไฟ C.V. สีเขียวตรงกลางและตัวเลขแรงดันบนจอ ถ้าขั้นปิดไฟไม่ได้รัน เครื่องจะยังจ่ายไฟให้บอร์ดค้างไว้แบบนี้'}],
      kv: [['Setup', 'เตรียม เช่น Init DMM, PSU'], ['Main', 'ทดสอบจริง'], ['Cleanup', 'เก็บกวาด เช่น Power Off'], ['error หรือ Terminate', 'กระโดดไป Cleanup']],
      mis: ['วางขั้นปิดไฟไว้ท้าย Main พอ error กลางทาง Main ไม่ถึงขั้นนั้น **ไฟค้าง**'],
      q: {q: 'เกิด run-time error ที่ step กลาง Main แล้วจะเกิดอะไรขึ้น', o: ['รัน step ที่เหลือใน Main ต่อจนจบ', 'กระโดดไปทำ Cleanup', 'หยุดทันทีโดยไม่ทำอะไรเพิ่ม'], a: 1, w: 'TestStand กระโดดไปทำ Cleanup ขั้นปิดไฟจึงต้องอยู่ใน Cleanup'}},
    {t: 'ชนิดการเทียบเกณฑ์และสถานะ',
      say: ['Numeric Limit Test มีวิธีเทียบเกณฑ์หลายแบบ ที่เจอบ่อยคือ GELE กับ GTLT ดูเส้นตัวเลขในแผงด้านล่าง ช่วงสีเขียวคือช่วงที่ผ่าน',
        'GELE รวมค่าที่ชนขอบ คือค่าที่มากกว่าหรือเท่ากับ low และน้อยกว่าหรือเท่ากับ high ถือว่าผ่าน ดูเครื่องหมายสีม่วงที่เลื่อนไปหาเส้น high',
        'GTLT ไม่รวมขอบ ถ้าวัดได้ 3.43 พอดี แบบ GELE จะผ่าน แต่แบบ GTLT จะไม่ผ่าน ดูสถานะในแถว Check 3V3 rail ที่สลับไปมา',
        'ถ้าเลือกแบบเทียบไม่ตรงกับสเปก ค่าที่ชนขอบจะถูกตัดสินผิด ส่วนแบบ No Comparison ไม่ตัดสินอะไรเลย และให้ Passed เสมอ',
        'ต่อมาคือสถานะของ step ซึ่งต้องอ่านแยกกันให้ออก Failed แปลว่าวัดแล้วหลุดเกณฑ์ ดูแถว Check 3V3 rail ที่วัดได้ 3.05 โวลต์และขึ้น Failed สีแดง',
        'ส่วน Error แปลว่าเกิด run-time error เช่นเครื่องวัดไม่ตอบ จึงยังสรุปไม่ได้ว่าบอร์ดเสีย ต้องวิเคราะห์หาสาเหตุก่อน ดูแถวเดียวกันที่ตอนนี้ขึ้น Error สีม่วง',
        'Skipped แปลว่าตั้ง run mode เป็น Skip ไว้ step นั้นจึงไม่ได้รัน ถ้าลืมเปลี่ยนกลับหลัง debug หรือตั้ง Force Pass ทิ้งไว้ บอร์ดจะผ่านทั้งที่ไม่ได้วัด',
        'จำไว้ว่า Error ไม่ใช่ Failed และก่อนปล่อยสถานีให้ผลิต ต้องไม่มี step ค้าง Skip หรือ Force Pass'],
      p: '`GELE` **รวมค่าที่ชนขอบ** `GTLT` ไม่รวม `No Comparison` ให้ Passed เสมอ **Failed** คือวัดแล้วหลุดเกณฑ์ **Error** คือเกิด run-time error ต้องหาสาเหตุก่อน ยังสรุปไม่ได้ว่าบอร์ดเสีย',
      photos: [{f: 'dmm.jpg', t: 'มิเตอร์ที่ step วัดแรงดันเรียกใช้ ถ้าสายมิเตอร์หลุดหรือเครื่องไม่ตอบ step จะขึ้น Error ไม่ใช่ Failed'}],
      kv: [['GELE', 'low ≤ ค่า ≤ high ผ่าน'], ['GTLT', 'low < ค่า < high (3.43 พอดีไม่ผ่าน)'], ['Done', 'จบแต่ไม่ได้ตัดสิน'], ['Skipped', 'ตั้ง Skip ไว้ ไม่ได้รัน']],
      mis: ['อ่าน Error เป็น Failed แล้วส่งบอร์ดไปซ่อม ทั้งที่สายเครื่องวัดหลุด', 'ลืมเปลี่ยน run mode ที่ตั้ง `Skip` หรือ `Force Pass` ไว้ตอน debug บอร์ดผ่านทั้งที่ **ไม่ได้วัด**', 'เลือก GELE หรือ GTLT ไม่ตรงสเปก ค่าที่ชนขอบตัดสินผิด'],
      q: {q: 'เกณฑ์ 3.17 ถึง 3.43 แบบ GTLT วัดได้ 3.43 พอดี ผลคืออะไร', o: ['Passed', 'Failed', 'Error'], a: 1, w: 'GTLT ไม่รวมค่าที่ชนขอบ 3.43 จึงไม่ผ่าน'}},
    {t: 'process model และผลที่เก็บ',
      say: ['process model เป็นตัวกำหนดว่าจะรันหลายบอร์ดอย่างไร บอร์ดที่กำลังถูกทดสอบเรียกว่า UUT ค่าตั้งต้นคือ Sequential ซึ่งทดสอบทีละ UUT ดูแถบในแผงด้านล่างที่ทำ SN1 เสร็จก่อนแล้วจึงเริ่ม SN2',
        'Parallel ใช้เมื่อมีหลาย test socket ที่อิสระกัน แต่ละช่องเริ่มและหยุดเมื่อไรก็ได้ ดูแถบสามเส้นที่ยาวไม่เท่ากัน',
        'Batch ใช้เมื่อ fixture เดียวใส่บอร์ดหลายตัว ทุกตัวทดสอบไปด้วยกัน และได้รายงานรวมของทั้ง batch',
        'เวลากด Test UUTs หรือปุ่ม F5 โปรแกรมจะถามซีเรียลแล้ววนทดสอบทีละตัว ส่วน Single Pass หรือ Control F5 รันรอบเดียวโดยไม่ถามซีเรียล ดูสองปุ่มบนแถบเครื่องมือของหน้าต่าง',
        'ระหว่างรัน engine เก็บผลทุก step ไว้ในรายการที่ชื่อ ResultList ก่อน แล้ว process model จึงเอาไปทำรายงานหรือลงฐานข้อมูลทีหลัง',
        'รายงานมีสี่แบบ คือ ATML, XML, HTML และ ASCII สองแบบแรกเป็นโครงสร้าง จึงใช้โปรแกรมอ่านต่อได้ง่าย',
        'ถ้าลงฐานข้อมูลด้วย schema ตั้งต้นของ NI บอร์ดแต่ละตัวได้หนึ่งแถวในตาราง UUT_RESULT และแต่ละ step ได้หนึ่งแถวในตาราง STEP_RESULT ดูตัวนับในการ์ดด้านล่าง',
        'งานวิเคราะห์ NI แนะนำให้ดึงจากฐานข้อมูล เพราะเร็วกว่าแกะไฟล์รายงาน และอย่าแก้เกณฑ์หรือ sequence บนเครื่องผลิตเอง โรงงานทั่วไปมักมีขั้นอนุมัติ ให้ถามพี่ที่หน้างานก่อน'],
      p: '**Sequential** ทดสอบทีละ UUT (ค่าตั้งต้น) **Parallel** หลาย socket อิสระกัน **Batch** fixture เดียวหลายตัวไปด้วยกัน engine เก็บผลใน ResultList แล้ว process model ทำรายงาน (ATML, XML, HTML, ASCII) หรือลงฐานข้อมูล',
      kv: [['Test UUTs (F5)', 'ถามซีเรียลแล้ววนทดสอบทีละตัว'], ['Single Pass (Ctrl+F5)', 'รันรอบเดียว ไม่ถามซีเรียล'], ['UUT_RESULT', 'ตัวละแถว'], ['STEP_RESULT', 'step ละแถว']],
      mis: ['แก้เกณฑ์หรือ sequence บนเครื่องผลิตเอง โรงงานทั่วไปมักมีขั้นอนุมัติ **ถามพี่ที่หน้างาน**'],
      q: {q: 'fixture เดียวใส่บอร์ดสี่ตัวแล้วทดสอบไปพร้อมกัน ใช้ process model แบบไหน', o: ['Sequential', 'Parallel', 'Batch'], a: 2, w: 'Batch คือ fixture เดียวหลายตัว ทดสอบไปด้วยกันและได้รายงานรวมของ batch'}}
  ],
  draw(api) {
    I = api.iso(36, 790, 112);
    const {P, fy, fx, text, line, path, cbox, pts, top, ic} = I;
    const hl = (id, a) => `<polygon class="x8-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const at = (p, dx = 0, dy = 0) => { const [x, y] = P(...p); return [(x + dx).toFixed(1), (y + dy).toFixed(1)]; };
    let s = I.grid(-1, 10, -1, 10);
    // bench PSU (front face at y = 2.4)
    s += cbox(0, 0, 0, 5, 2.4, 2.6, '#e4e6e9');
    s += fy(2.41, .2, 4.8, 2.32, 2.52, 'x8-strip');
    s += fy(2.41, .25, 4.75, 1.3, 2.22, 'x8-psuf');
    { const [vx, vy] = at([3.5, 2.41, 1.62]); const [ax, ay] = at([1.3, 2.41, 1.62]); s += `<text class="x8-7s" id="x8pv" x="${vx}" y="${vy}" text-anchor="middle">0.00</text><text class="x8-7l" x="${(+vx + 26).toFixed(1)}" y="${vy}">V</text><text class="x8-7s" id="x8pa" x="${ax}" y="${ay}" text-anchor="middle">0.00</text><text class="x8-7l" x="${(+ax + 26).toFixed(1)}" y="${ay}">A</text>`; }
    for (const x of [.6, 1.5, 3.4, 4.3]) { const [kx, ky] = at([x, 2.41, .85]); s += `<ellipse class="x8-knob" cx="${kx}" cy="${ky}" rx="8" ry="9"/>`; }
    { const [lx, ly] = at([2.45, 2.41, .5]); s += `<circle class="x8-outled" id="x8out" cx="${lx}" cy="${ly}" r="5"/>`; }
    { const [rx, ry] = at([3.5, 2.41, .3]); const [bx, by] = at([4.2, 2.41, .3]); s += `<circle cx="${rx}" cy="${ry}" r="5" fill="#d22f2a" stroke="#600"/><circle cx="${bx}" cy="${by}" r="5" fill="#1a1a1a" stroke="#000"/>`; }
    s += text(2.5, 0, 2.6, 'แหล่งจ่ายไฟ (PSU)', 'x8-lb', -8);
    s += hl('x8hpsu', rect3(-.1, -.1, 5.1, 2.5, 2.65));
    // DMM (red holster)
    s += cbox(5.8, .2, 0, 2, 1.1, 3.4, '#d63a2f') + fy(1.31, 5.98, 7.62, .25, 3.2, 'x8-psuf') + fy(1.32, 6.1, 7.5, 2.35, 3.05, 'x8-lcd');
    { const [dx, dy] = at([6.8, 1.32, 2.6]); s += `<text class="x8-lcdt" id="x8dv" x="${dx}" y="${dy}" text-anchor="middle">0.000</text>`; }
    { const [cx, cy] = at([6.8, 1.32, 1.45]); s += `<circle class="x8-dial" cx="${cx}" cy="${cy}" r="12"/><line x1="${cx}" y1="${cy}" x2="${(+cx - 9).toFixed(1)}" y2="${(+cy - 6).toFixed(1)}" stroke="#ddd" stroke-width="2.4"/><text class="x8-sk" x="${(+cx - 19).toFixed(1)}" y="${(+cy - 9).toFixed(1)}">V</text>`; }
    for (const [x, c] of [[6.3, '#1a1a1a'], [7.3, '#d22f2a']]) { const [jx, jy] = at([x, 1.32, .55]); s += `<circle cx="${jx}" cy="${jy}" r="4.5" fill="${c}" stroke="#000"/>`; }
    s += text(5.9, .2, 3.4, 'มิเตอร์ (DMM)', 'x8-lb', -16);
    s += hl('x8hdmm', rect3(5.7, .1, 7.9, 1.4, 3.45));
    // UUT on fixture
    s += cbox(1.8, 4.2, 0, 6.4, 3.0, .5, '#8a929b') + cbox(2.2, 4.45, .5, 5.7, 2.5, .08, '#1f6b3a');
    s += ic(4.9, 4.8, 1.6, 1.6, 'ASIC', {z: .58, pins: 7, quad: true}) + ic(2.8, 4.9, .9, .6, '3V3', {z: .58, pins: 3, fs: 7.5});
    s += cbox(2.4, 6.2, .58, .7, .5, .35, '#2a2e33');
    { const [tx_, ty_] = at([3.9, 6.2, .6]); s += `<ellipse class="x8-tp" cx="${tx_}" cy="${ty_}" rx="5" ry="3"/><text class="x8-lb" x="${tx_}" y="${(+ty_ + 18).toFixed(1)}" text-anchor="middle">TP 3V3</text>`; }
    s += text(6.4, 7.2, 0, 'UUT บน fixture (ตัวอย่าง)', 'x8-lb', 26);
    s += hl('x8hbrd', rect3(2.1, 4.35, 8.0, 7.05, .62));
    // wires: PSU posts -> J1, DMM -> TP and GND
    const pw = [P(3.5, 2.42, .3), P(3.5, 3.4, .02), P(2.75, 5.2, .02), P(2.75, 6.45, .95)];
    s += `<polyline class="x8-wr r" points="${pw.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    s += `<polyline class="x8-wr k" points="${[P(4.2, 2.42, .3), P(4.2, 3.6, .02), P(3.0, 5.3, .02), P(3.0, 6.45, .95)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    s += `<polyline class="x8-wr r" points="${[P(7.3, 1.32, .55), P(7.3, 2.2, .02), P(3.9, 4.0, .02), P(3.9, 6.2, .62)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    s += `<polyline class="x8-wr k" points="${[P(6.3, 1.32, .55), P(6.3, 2.6, .02), P(7.6, 3.8, .02), P(7.6, 6.6, .62)].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    s += `<g id="x8pw" data-p='${JSON.stringify(pw.map(p => p.map(v => +v.toFixed(1))))}'></g>`;
    for (let i = 0; i < 5; i++) s += `<circle class="x8-cur" r="3.8" opacity="0"/>`;
    // sequence editor window
    s += `<rect class="x8-win" x="${W.x}" y="${W.y}" width="${W.w}" height="${W.h}" rx="6"/><rect class="x8-bar" x="${W.x}" y="${W.y}" width="${W.w}" height="26" rx="6"/><rect class="x8-bar" x="${W.x}" y="${W.y + 16}" width="${W.w}" height="10"/>`;
    s += `<text class="x8-wt" x="${W.x + 12}" y="${W.y + 18}">Product_FCT.seq  MainSequence   (ภาพวาดจำลอง ไม่ใช่หน้าจอจริง)</text>`;
    s += `<rect class="x8-tb" id="x8tb0" x="${W.x + 10}" y="${W.y + 32}" width="138" height="24" rx="3"/><path d="M${W.x + 20} ${W.y + 38} l9 6 -9 6z" fill="#17803d"/><text class="x8-tbt" x="${W.x + 34}" y="${W.y + 49}">Test UUTs (F5)</text>`;
    s += `<rect class="x8-tb" id="x8tb1" x="${W.x + 156}" y="${W.y + 32}" width="168" height="24" rx="3"/><path d="M${W.x + 166} ${W.y + 38} l9 6 -9 6z" fill="#2440c4"/><text class="x8-tbt" x="${W.x + 180}" y="${W.y + 49}">Single Pass (Ctrl+F5)</text>`;
    s += `<polygon class="x8-hl" id="x8htb" points="${W.x + 6},${W.y + 28} ${W.x + 330},${W.y + 28} ${W.x + 330},${W.y + 60} ${W.x + 6},${W.y + 60}"/>`;
    s += `<text class="x8-ch" x="${W.x + 40}" y="${W.y + 76}">Step</text><text class="x8-ch" x="${W.x + 214}" y="${W.y + 76}">Step Type</text><text class="x8-ch" x="${W.x + 372}" y="${W.y + 76}">เกณฑ์ / run mode</text><text class="x8-ch" x="${W.x + 504}" y="${W.y + 76}">Status</text><line x1="${W.x + 6}" y1="${W.y + 82}" x2="${W.x + W.w - 6}" y2="${W.y + 82}" stroke="#c9d6ee"/>`;
    s += '<g id="x8rows"></g>';
    s += `<path id="x8ptr" opacity="0" d="M0 -7 L12 0 L0 7 Z"/>`;
    s += `<polygon class="x8-hl" id="x8hw" points="${W.x - 3},${W.y - 3} ${W.x + W.w + 3},${W.y - 3} ${W.x + W.w + 3},${W.y + W.h + 3} ${W.x - 3},${W.y + W.h + 3}"/>`;
    // lower panel and ResultList
    s += '<g id="x8lp"></g>';
    s += `<rect class="x8-rlp" x="${RB.x}" y="${RB.y}" width="${RB.w}" height="${RB.h}" rx="6"/><text class="x8-rlt" x="${RB.x + 12}" y="${RB.y + 20}">ResultList (ผลทุก step)</text><text class="x8-rlt" x="${RB.x + 210}" y="${RB.y + 20}">Status</text><text class="x8-rlt" x="${RB.x + 300}" y="${RB.y + 20}">ค่า</text><g id="x8rl"></g>`;
    s += `<polygon class="x8-hl" id="x8hrb" points="${RB.x - 3},${RB.y - 3} ${RB.x + RB.w + 3},${RB.y - 3} ${RB.x + RB.w + 3},${RB.y + RB.h + 3} ${RB.x - 3},${RB.y + RB.h + 3}"/>`;
    s += `<circle id="x8ld" r="7" opacity="0"/><circle class="x8-call" id="x8call" r="6"/>`;
    return s;
  },
  before(api, k) {
    runTok++; mTok++;
    api.chip(null); hp(api, []);
    rows = layout('cleanup'); stat = {}; modes = {}; cmp = 'GELE'; RL = []; Object.assign(M, {on: false, meas: false, err: false});
    pick = 'v33'; fl = {place: 'cleanup', err: 'v33'}; lim = {v: 3.302, c: 'GELE', mode: ''}; pm = {m: 0, n: 3};
    renderRows(api); ptr(api, null); lpSet(api, k); rlRender(api); frame(api, 0);
    api.q('#x8tb0')?.classList.remove('on'); api.q('#x8tb1')?.classList.remove('on');
    if (k === 2) limSync(api);
    if (k === 1) psuSt(api, null);
    LOGB = k !== 3;
    if (k === 3) dbB(api); else rlB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x8hw']); api.chip(W.x + 300, W.y + 60, 'กดรัน Single Pass แล้วอ่านสถานะ'); fire(spin(api, 3000)); }
      if (i === 1) { hp(api, ['x8hrb']); api.chip(RB.x + 40, RB.y - 8, 'Failed: วัดได้แต่หลุดเกณฑ์'); }
      if (i === 2) { hp(api, ['x8hdmm']); chipAt(api, [6, 0, 3.6], -120, -14, 'Error: เครื่องวัดไม่ตอบ ดูเครื่องวัดก่อน', 'may'); fire(spin(api, 3000)); }
      if (i === 3) { hp(api, ['x8hw']); api.chip(W.x + 300, W.y + 60, 'ดูวงเล็บ run mode และชนิดการเทียบด้วย', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'อ่านผลรันแล้วตัดสินใจ', run: 'สุ่มบอร์ด',
    photos: [{f: 'dmm.jpg', t: 'ถ้า step วัดแรงดันขึ้น Error ให้มาดูมิเตอร์ก่อน ว่าเปิดเครื่อง สายเสียบช่อง COM กับช่องวัดแรงดันครบ และตั้งย่านถูก'}, {f: 'bench_psu.jpg', t: 'หลังรันจบ ไฟบนแหล่งจ่ายควรดับ ถ้ายังจ่ายไฟอยู่แปลว่าขั้นปิดไฟไม่ได้รัน'}],
    say: ['ในห้องทดลองนี้ สถานีเพิ่งรันบอร์ดหนึ่งตัว และเราต้องอ่านผลในหน้าต่างให้ออกว่าเกิดอะไรขึ้น',
      'กดสุ่มบอร์ด แล้วกดรัน Single Pass ในการ์ด ดูลูกศรที่ไล่ลงไปและสถานะของแต่ละแถว',
      'ถ้าแถวไหนขึ้น Error ให้สงสัยเครื่องวัดหรือสายก่อน อย่าเพิ่งสรุปว่าบอร์ดเสีย',
      'ดูข้อความในวงเล็บของคอลัมน์เกณฑ์ด้วย ว่ามี run mode ค้างอยู่ไหม และใช้ชนิดการเทียบแบบไหน แล้วเลือกสิ่งที่ควรทำ'],
    enter(api) {
      runTok++; api.chip(null); hp(api, []);
      rows = layout('cleanup'); stat = {}; modes = {}; cmp = 'GELE'; RL = []; Object.assign(M, {on: false, meas: false, err: false});
      renderRows(api); ptr(api, null); lpSet(api, 0); rlRender(api); frame(api, 0);
      LB = {c: -1, ran: false, v: -1, busy: false}; LOGB = true;
      api.cardB('ResultList: ผลทุก step', 'ค่าตัวอย่าง', api.logTable(['step', 'สถานะ', 'ค่า'], 'ยังไม่ได้รัน'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      runTok++; api.chip(null); hp(api, []);
      LB = {c: Math.floor(Math.random() * CASES.length), ran: false, v: -1, busy: false};
      const c = CASES[LB.c]; rows = layout('cleanup'); stat = {}; cmp = c.c; modes = {...c.m}; RL = []; renderRows(api); rlRender(api);
      api.cardB('ResultList: ผลทุก step', 'ค่าตัวอย่าง', api.logTable(['step', 'สถานะ', 'ค่า'], 'ยังไม่ได้รัน'));
      labCard(api); api.side(labSide(api));
      api.chip(W.x + 300, W.y + 60, 'บอร์ดใหม่เข้า fixture แล้ว');
      await spin(api, 2000);
      api.chip(W.x + 300, W.y + 60, 'กดรัน Single Pass ในการ์ดด้านล่าง');
    }
  }
});
}
