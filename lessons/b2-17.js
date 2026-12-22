/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 17 ดึง yield ด้วย SQL
   Facts: TestBench/handbook/summary2/p17_sql.py (sample tables results/units, SELECT/WHERE, GROUP BY yield per day,
   JOIN, sqlite3 from Python with ?, clause order, first pass yield note, sqlite3 dot commands, พลาดบ่อย box).
   Real computation: a small SQL engine runs over the page's 7 sample rows: WHERE filters rows, GROUP BY buckets them,
   COUNT/SUM(CASE)/ROUND(100.0*...) give yield (and 3/4 = 0 with integer division), JOIN drops serials missing in units,
   HAVING vs WHERE COUNT(*) error, ? parameter compared as text like SQLite does, first pass yield vs all-runs yield.
   All query results were checked with Python sqlite3 (SQLite 3.54) on 2026-12-21. */
{
const E = TDX.api.esc;
const quiet = p => Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
const talking = () => !!document.querySelector('#teach li.now');
const G = {cu: 0};
const cut = tok => { if (tok !== G.cu) throw 'cut'; };
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}

/* ---------- the page's sample data (ตัวอย่าง) ---------- */
const RES = [['SN001', 'FCT1', 'PASS', '2026-11-26 08:10:00'], ['SN002', 'FCT1', 'FAIL', '2026-11-26 08:15:00'],
  ['SN002', 'FCT2', 'PASS', '2026-11-26 09:02:00'], ['SN003', 'FCT2', 'PASS', '2026-11-27 10:20:00'],
  ['SN004', 'FCT1', 'FAIL', '2026-11-27 11:05:00'], ['SN005', 'FCT2', 'PASS', '2026-11-27 13:40:00'],
  ['SN006', 'FCT1', 'PASS', '2026-11-27 15:00:00']];
const X7 = ['SN007', 'FCT2', 'FAIL', '2026-11-27 16:10:00'];   // extra sample row whose serial is not in units
const UNITS = [['SN001', 'SW-A'], ['SN002', 'SW-A'], ['SN003', 'SW-B'], ['SN004', 'SW-B'], ['SN005', 'SW-B'], ['SN006', 'SW-A']];
const day = r => r[3].slice(0, 10);
const model = s => (UNITS.find(u => u[0] === s) || [])[1];
const r1 = v => (Math.round(v * 10) / 10).toFixed(1);
const isFirst = (rows, i) => rows.findIndex(r => r[0] === rows[i][0]) === i;

/* ---------- small SQL engine (only the clauses the page teaches) ----------
   q = {grp: '' | 'day' | 'station' | 'model', cnt, pass, yld, yInt, where: '' | 'FAIL' | 'PASS' | 'AGG', having, order: '' | 'key' | 'desc', limit, x7} */
const KEY = {day: ['date(ts) AS day', 'day', day], station: ['station', 'station', r => r[1]], model: ['u.model', 'model', r => model(r[0])]};
const CASE = "SUM(CASE WHEN result = 'PASS' THEN 1 ELSE 0 END)";
function runQ(q) {
  let rows = RES.concat(q.x7 ? [X7] : []);
  if (q.where === 'AGG') return {err: 'Error: misuse of aggregate: COUNT()'};
  const joined = q.grp === 'model';
  if (joined) rows = rows.filter(r => model(r[0]));
  if (q.where) rows = rows.filter(r => r[2] === q.where);
  const agg = q.cnt || q.pass || q.yld;
  if (!q.grp && !agg) { const cols = ['serial', 'station', 'result', 'ts']; let out = rows.map(r => r.slice()); if (q.limit) out = out.slice(0, q.limit); return {cols, rows: out, kept: rows}; }
  const groups = new Map();
  if (q.grp) rows.forEach(r => { const k = KEY[q.grp][2](r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  else groups.set('', rows);
  let out = [...groups.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, g]) => {
    const n = g.length, p = g.filter(r => r[2] === 'PASS').length;
    const v = q.grp ? [k] : [];
    if (q.cnt) v.push(n); if (q.pass) v.push(p);
    if (q.yld) v.push(q.yInt ? Math.trunc(p / n) * 100 : n ? r1(100 * p / n) : 'NULL');
    return {v, n};
  });
  if (q.having) out = out.filter(o => o.n > 3);
  if (q.order === 'desc') out = out.slice().sort((a, b) => b.n - a.n);
  if (q.limit) out = out.slice(0, q.limit);
  const cols = (q.grp ? [KEY[q.grp][1]] : []).concat(q.cnt ? ['runs'] : [], q.pass ? ['passed'] : [], q.yld ? ['yield_pct'] : []);
  return {cols, rows: out.map(o => o.v), kept: rows, groups};
}
function sqlOf(q) {
  const sel = (q.grp ? [KEY[q.grp][0]] : []).concat(q.cnt ? ['COUNT(*) AS runs'] : [], q.pass ? [CASE + ' AS passed'] : [], q.yld ? [q.yInt ? CASE + ' / COUNT(*) * 100 AS yield_pct' : 'ROUND(100.0 * ' + CASE + ' / COUNT(*), 1) AS yield_pct'] : []);
  const L = [];
  if (!sel.length) L.push('SELECT *');
  else {
    // wrap long select items so they stay readable in the panel
    sel.forEach((s, i) => {
      const head = i ? '       ' : 'SELECT ', tail = i < sel.length - 1 ? ',' : '';
      if (s.length + head.length < 50) { L.push(head + s + tail); return; }
      if (s.startsWith('ROUND')) { L.push(head + "ROUND(100.0 * SUM(CASE WHEN result = 'PASS'"); L.push('             THEN 1 ELSE 0 END) / COUNT(*), 1)'); L.push('             AS yield_pct' + tail); return; }
      L.push(head + "SUM(CASE WHEN result = 'PASS'"); L.push('           THEN 1 ELSE 0 END)' + s.slice(CASE.length) + tail);
    });
  }
  L.push(q.grp === 'model' ? 'FROM results AS r' : 'FROM results');
  if (q.grp === 'model') L.push('JOIN units AS u ON r.serial = u.serial');
  if (q.where === 'AGG') L.push('WHERE COUNT(*) > 3');
  else if (q.where) L.push(`WHERE result = '${q.where}'`);
  if (q.grp) L.push('GROUP BY ' + KEY[q.grp][1]);
  if (q.having) L.push('HAVING COUNT(*) > 3');
  if (q.order === 'key') L.push('ORDER BY ' + (q.grp ? KEY[q.grp][1] : 'ts'));
  if (q.order === 'desc') L.push('ORDER BY COUNT(*) DESC');
  if (q.limit) L.push('LIMIT ' + q.limit);
  L[L.length - 1] += ';';
  return L;
}

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const CP = {x: 10, y: 304, w: 472, lh: 18.6, n: 14};          // code panel (flat)
const TX = 498, TY = 30, RH = 24, TW = [74, 64, 62, 180];      // results table (flat)
const UX = 892, UW = [70, 66];                                 // units table
const OX = 498, OY = 448, ORH = 24;                            // output table
const BK = [{x: 498, y: 300}, {x: 770, y: 300}];               // GROUP BY buckets
const NODE = {f1: [1.2, .9, 3], f2: [4.3, .9, 3], db: [8.8, 1.1, 1.1], pc: [12.4, .5, 2.2]};
const W1 = [[1.2, 2.7, .02], [1.2, 3.2, .02], [8.8, 3.2, .02], [8.8, 2.05, .2]];
const W2 = [[4.3, 2.7, .02], [4.3, 3.2, .02], [8.8, 3.2, .02], [8.8, 2.05, .2]];
const WQ = [[11.4, 1.6, .55], [10.9, 1.6, .02], [10.45, 1.6, .3]];
const M = {rows: false, query: false, scan: -1, scanAuto: false, x7: false};
let ph = 0, blink = 0;

/* ---------- flat code panel ---------- */
let CL = [], cTok = 0, cHL = [-1, -1];
function fmt(t) {
  let pre = '', m = /^(\$ |sqlite> |   \.\.\.> |>>> )/.exec(t);
  if (m) { pre = `<tspan class="p">${E(m[1])}</tspan>`; t = t.slice(m[1].length); }
  let cm = '', ci = t.search(/(^|\s)(--|#) /);
  if (ci >= 0) { const k = t[ci] === ' ' ? ci + 1 : ci; cm = `<tspan class="c">${E(t.slice(k))}</tspan>`; t = t.slice(0, k); }
  const body = t.split(/('[^']*'|"[^"]*")/).map((s, i) => i % 2 ? `<tspan class="s">${E(s)}</tspan>` : E(s).replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|JOIN|ON|AS|CASE|WHEN|THEN|ELSE|END|DESC|import|for|in|with|def|return)\b/g, '<tspan class="k">$1</tspan>')).join('');
  return pre + body + cm;
}
const norm = ls => ls.map(l => typeof l === 'string' ? {t: l} : l);
function cRender(api) {
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x17c' + i); if (!e) return; const l = CL[i]; e.innerHTML = l ? (l.c ? E(l.t) : fmt(l.t)) : ''; e.setAttribute('class', 'x17-cl ' + (l?.c || '')); }
  const h = api.q('#x17chl'); if (!h) return;
  const [a, b] = cHL; h.style.opacity = a < 0 ? 0 : 1;
  if (a >= 0) { h.setAttribute('y', (CP.y + 30 + a * CP.lh).toFixed(1)); h.setAttribute('height', ((b - a + 1) * CP.lh).toFixed(1)); }
}
function cSet(api, title, lines, hl = -1) { cTok++; CL = norm(lines).slice(0, CP.n); cHL = Array.isArray(hl) ? hl : [hl, hl]; api.q('#x17ct').textContent = title; cRender(api); }
function cHi(api, a, b = a) { cHL = [a, b]; cRender(api); }
async function cType(api, lines, hl) {   // append lines with a typing effect
  const tok = ++cTok;
  for (const l of norm(lines)) {
    if (CL.length >= CP.n) CL.shift();
    CL.push({t: '', c: l.c}); const k = CL.length - 1;
    if (hl !== false) cHL = [k, k];
    const step = l.c ? l.t.length : 3;
    for (let j = step; j < l.t.length + step; j += step) { if (tok !== cTok) return; CL[k].t = l.t.slice(0, j); cRender(api); await api.sleep(l.c ? 60 : 22); }
  }
}

/* ---------- flat tables ---------- */
function rowCls(api, i, c) { const g = api.q('#x17r' + i); if (g) g.setAttribute('class', 'x17-row ' + (c || '')); }
function rowsAll(api, c) { for (let i = 0; i < 8; i++) rowCls(api, i, c); }
function showX7(api, on) { M.x7 = on; api.q('#x17r7').style.opacity = on ? 1 : 0; }
function units(api, on) { api.q('#x17units').style.opacity = on ? 1 : 0; }
function unitCls(api, i, c) { const g = api.q('#x17u' + i); if (g) g.setAttribute('class', 'x17-row ' + (c || '')); }
function scanTo(api, i) { const s = api.q('#x17scan'); if (i < 0) { s.style.opacity = 0; return; } s.style.opacity = 1; s.setAttribute('transform', `translate(0,${((i + 1) * RH).toFixed(1)})`); }
function joinLine(api, i, u) {
  const l = api.q('#x17jl'); if (i < 0) { l.style.opacity = 0; return; }
  const y1 = TY + (i + 1.5) * RH, y2 = TY + (u + 1.5) * RH;
  l.setAttribute('d', `M${TX + TW[0] - 6},${y1} C ${UX - 60},${y1} ${UX - 60},${y2} ${UX},${y2}`); l.style.opacity = 1;
}
function outSet(api, title, cols, rows, hl = -1, empty = '') {
  api.q('#x17ot').textContent = title;
  const w = cols.map((c, j) => Math.max(c.length, ...rows.map(r => String(r[j]).length)) * 8.6 + 24);
  for (let j = 0; j < 4; j++) {
    const x = OX + 10 + w.slice(0, j).reduce((a, b) => a + b, 0);
    const h = api.q('#x17oh' + j); h.textContent = cols[j] || ''; h.setAttribute('x', x.toFixed(1));
    for (let i = 0; i < 5; i++) { const e = api.q(`#x17o${i}${j}`); e.textContent = rows[i] ? String(rows[i][j] ?? '') : ''; e.setAttribute('x', x.toFixed(1)); e.setAttribute('class', 'x17-ov ' + (rows[i] && /^(FAIL|0)$/.test(String(rows[i][j])) && cols[j] !== 'passed' ? 'bad' : '')); }
  }
  for (let i = 0; i < 5; i++) api.q('#x17ob' + i).setAttribute('class', 'x17-ob' + (i === hl ? ' on' : rows[i] ? ' has' : ''));
  api.q('#x17oe').textContent = rows.length ? '' : empty;
  if (rows.length > 5) api.q('#x17ot').textContent = `${title} (${rows.length} แถว แสดง 5 แถวแรก)`;
}
function outErr(api, msg) { outSet(api, 'ผลลัพธ์', [], []); api.q('#x17oe').textContent = msg; api.q('#x17oe').setAttribute('class', 'x17-oe bad'); }
function bucket(api, on, labels = ['', '']) {
  api.q('#x17bks').style.opacity = on ? 1 : 0;
  labels.forEach((t, b) => { api.q('#x17bl' + b).textContent = t; api.q('#x17bn' + b).textContent = ''; });
  api.qa('.x17-tile').forEach(e => { e.style.opacity = 0; });
}
const tilePos = (b, j) => [BK[b].x + 14 + j * 34, BK[b].y + 34];
function tileSet(api, n, b, j, pass, op = 1) { const e = api.q('#x17tl' + n); e.setAttribute('class', 'x17-tile ' + (pass ? 'p' : 'f')); e.querySelector('text').textContent = pass ? 'P' : 'F'; const [x, y] = tilePos(b, j); e.setAttribute('transform', `translate(${x},${y})`); e.style.opacity = op; }
function fly(api, n, text, from, to, ms, cls = '') {
  const e = api.q('#x17f' + n); e.querySelector('text').textContent = text; e.setAttribute('class', 'x17-fly ' + cls); e.style.opacity = 1;
  return api.along(e, [from, [from[0] - 20, (from[1] + to[1]) / 2], to], ms).then(() => { e.style.opacity = 0; });
}
const rowXY = i => [TX + 4, TY + (i + 1) * RH + 2];
function count(api, a, b) { api.q('#x17k1').textContent = a; api.q('#x17k2').textContent = b; }
function counter(api, on) { api.q('#x17cnt').style.opacity = on ? 1 : 0; }

/* ---------- scene ---------- */
const hp = (api, ids) => api.qa('.x17-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, n, dx, dy, t, c) => { const [x, y] = I.P(...NODE[n]); api.chip(x + dx, y + dy, t, c); };
let nTok = 0;
function tok(api, pt, cls) { const e = api.q('#x17d' + nTok++); if (!e) return; e.setAttribute('class', 'x17-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .0004; blink += dt; nTok = 0;
  if (M.rows) { const A = P3(W1), B = P3(W2); for (let j = 0; j < 2; j++) { tok(api, ptAt(A, (ph + j / 2) % 1), j ? 'f' : 'p'); tok(api, ptAt(B, (ph + .25 + j / 2) % 1), 'p'); } }
  if (M.query) { const Q = P3(WQ); tok(api, ptAt(Q, (ph * 1.3) % 1), 'q'); tok(api, ptAt(Q, 1 - (ph * 1.3 + .5) % 1), 'a'); }
  for (let i = nTok; i < 6; i++) { const e = api.q('#x17d' + i); if (e) e.setAttribute('class', 'x17-dot'); }
  const busy = M.rows || M.query;
  for (let k = 0; k < 4; k++) { const e = api.q('#x17led' + k); if (e) e.setAttribute('class', 'x17-led' + (busy && Math.sin(blink * .02 + k * 1.7) > .2 ? ' on' : '')); }
  if (M.scanAuto) scanTo(api, Math.floor(ph * 4) % (M.x7 ? 8 : 7));
  
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }

/* ---------- step setups ---------- */
const CODE0 = ['$ sqlite3 results.db', 'sqlite> .schema results', {t: 'CREATE TABLE results(serial TEXT, ...);', c: 'o'}, 'sqlite> .tables', {t: 'results  units', c: 'o'}, 'sqlite> .headers on', 'sqlite> .mode column',
  'sqlite> SELECT serial, station, result  -- เอาคอลัมน์ไหน', '   ...> FROM results  -- จากตารางไหน', "   ...> WHERE result = 'FAIL';  -- กรองแถว",
  {t: 'serial  station  result', c: 'o'}, {t: '------  -------  ------', c: 'o'}, {t: 'SN002   FCT1     FAIL', c: 'o'}, {t: 'SN004   FCT1     FAIL', c: 'o'}];
const CODE1 = ['SELECT date(ts) AS day,  -- ตัดเหลือ YYYY-MM-DD', '       COUNT(*) AS runs,  -- จำนวนแถวในกลุ่ม', "       SUM(CASE WHEN result = 'PASS'", '           THEN 1 ELSE 0 END) AS passed,',
  "       ROUND(100.0 * SUM(CASE WHEN result = 'PASS'", '             THEN 1 ELSE 0 END) / COUNT(*), 1)', '             AS yield_pct', 'FROM results', 'GROUP BY day', 'ORDER BY day;'];
const CODE2 = ['SELECT u.model, COUNT(*) AS runs', 'FROM results AS r', 'JOIN units AS u ON r.serial = u.serial', "WHERE r.result = 'FAIL'", 'GROUP BY u.model;  -- ได้ SW-A 1, SW-B 1'];
const CODE3 = ['import sqlite3', '', 'con = sqlite3.connect("results.db")  # ถ้าไม่มีจะสร้างใหม่', 'cur = con.cursor()', 'q = """SELECT date(ts) AS day, COUNT(*),',
  "       SUM(CASE WHEN result = 'PASS' THEN 1 ELSE 0 END)", '       FROM results WHERE ts >= ? GROUP BY day"""', 'rows = cur.execute(q, ("2026-11-26",)).fetchall()',
  'for day, runs, passed in rows:', '    print(f"{day}  yield {100 * passed / runs:.1f}%")', 'con.close()  # ปิดเมื่อเลิกใช้'];
function setup(api, k) {
  G.cu++; Object.assign(M, {rows: false, query: false, scan: -1, scanAuto: false}); api.chip(null); hp(api, []);
  rowsAll(api, ''); showX7(api, false); units(api, false); joinLine(api, -1); scanTo(api, -1); counter(api, false); bucket(api, false);
  api.q('#x17oe').setAttribute('class', 'x17-oe');
  api.qa('.x17-fly').forEach(e => { e.style.opacity = 0; }); api.q('#x17fpy').style.opacity = 0;
  for (let i = 0; i < 6; i++) unitCls(api, i, '');
  if (k === 0) { cSet(api, 'เทอร์มินัล: sqlite3 results.db', CODE0.slice(0, 3)); outSet(api, 'ผลลัพธ์', [], []); count(api, '', ''); }
  if (k === 1) { cSet(api, 'query.sql (yield ต่อวัน)', CODE1); outSet(api, 'ผลลัพธ์', ['day', 'runs', 'passed', 'yield_pct'], [], -1, 'ผลจะขึ้นเมื่อจัดกลุ่มและนับเสร็จ'); bucket(api, true, ['2026-11-26', '2026-11-27']); }
  if (k === 2) { cSet(api, 'query.sql (fail ต่อรุ่น)', CODE2); units(api, true); outSet(api, 'ผลลัพธ์', ['model', 'runs'], []); }
  if (k === 3) { cSet(api, 'yield.py (Python sqlite3)', CODE3); outSet(api, 'ผลลัพธ์', [], []); }
  frame(api, 0);
}

/* ---------- animations used by cues and the lab ---------- */
async function whereAnim(api, keep, tok, logIt = false) {   // scan rows one by one, keep matching rows, fly them to the output
  counter(api, true); const n = M.x7 ? 8 : 7, out = [];
  for (let i = 0; i < n; i++) {
    cut(tok); scanTo(api, i); const r = i < 7 ? RES[i] : X7, ok = keep(r);
    rowCls(api, i, ok ? 'keep' : 'dim'); count(api, `ตรวจแล้ว ${i + 1}/${n} แถว`, `เข้าเงื่อนไข ${out.length + (ok ? 1 : 0)} แถว`);
    if (ok) { out.push(r); await fly(api, i % 6, `${r[0]}  ${r[1]}  ${r[2]}`, rowXY(i), [OX + 10, OY + out.length * ORH - 2], 700, r[2] === 'FAIL' ? 'bad' : ''); cut(tok); outSet(api, 'ผลลัพธ์', ['serial', 'station', 'result'], out.map(x => x.slice(0, 3)), out.length - 1); if (logIt) api.log([out.length, r[0], r[1], api.res(r[2], r[2] === 'FAIL' ? 'bad' : 'ok')]); }
    else await api.sleep(420);
  }
  cut(tok); scanTo(api, -1); return out;
}
async function groupAnim(api, keyOf, labels, tok, fast, keep = () => true) {   // pour rows into buckets, then count
  bucket(api, true, labels); const n = M.x7 ? 8 : 7, fill = [0, 0];
  for (let i = 0; i < n; i++) {
    cut(tok); const r = i < 7 ? RES[i] : X7; if (!keep(r)) continue; const b = labels.indexOf(keyOf(r)); if (b < 0) continue;
    scanTo(api, i); rowCls(api, i, b ? 'g2' : 'g1');
    const [x, y] = tilePos(b, fill[b]), e = api.q('#x17tl' + i);
    tileSet(api, i, b, fill[b], r[2] === 'PASS', 0);
    await fly(api, i % 6, `${r[0]} ${r[2]}`, rowXY(i), [x, y], fast ? 380 : 650, r[2] === 'FAIL' ? 'bad' : ''); cut(tok);
    e.style.opacity = 1; fill[b]++;
  }
  scanTo(api, -1); return fill;
}

/* ---------- step cards ---------- */
let c0 = {where: 'FAIL'};
function card0(api) {
  const q = {where: c0.where === 'ALL' ? '' : c0.where, grp: '', x7: false}, res = runQ(q), cond = {FAIL: "result = 'FAIL'", PASS: "result = 'PASS'", ALL: ''}[c0.where];
  const btn = (v, t) => `<button data-v="${v}" aria-pressed="${c0.where === v}">${t}</button>`;
  api.cardA('ลองเปลี่ยนเงื่อนไข WHERE', 'คำนวณจากตารางตัวอย่าง 7 แถว', `<div class="defs">${btn('FAIL', "WHERE result = 'FAIL'")}${btn('PASS', "WHERE result = 'PASS'")}${btn('ALL', 'ไม่ใส่ WHERE')}</div>
    <p class="defnote"><code>SELECT serial, station, result FROM results${cond ? ' WHERE ' + E(cond) : ''};</code><br>ได้ <b>${res.rows.length}</b> จาก 7 แถว: ${res.rows.map(r => `${r[0]} (${r[1]})`).join(', ')}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; c0.where = b.dataset.v; card0(api); const keep = r => c0.where === 'ALL' || r[2] === c0.where; for (let i = 0; i < 7; i++) rowCls(api, i, keep(RES[i]) ? 'keep' : 'dim'); outSet(api, 'ผลลัพธ์', ['serial', 'station', 'result'], runQ({where: c0.where === 'ALL' ? '' : c0.where, grp: ''}).rows.map(r => r.slice(0, 3))); };
}
let c1 = {grp: 'day', yInt: false};
function card1(api) {
  const res = runQ({grp: c1.grp, cnt: true, pass: true, yld: true, yInt: c1.yInt});
  const btn = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(c1[k]) === String(v)}">${t}</button>`;
  api.cardA('คำนวณ yield ต่อกลุ่ม', 'กดเปลี่ยนแล้วดูตัวเลข', `<div class="defs">${btn('grp', 'day', 'GROUP BY day')}${btn('grp', 'station', 'GROUP BY station')}</div>
    <div class="defs" style="padding-top:0">${btn('yInt', false, 'ROUND(100.0 * passed / runs, 1)')}${btn('yInt', true, 'passed / runs * 100')}</div>
    <div class="mes"><table class="x17-yt"><thead><tr>${res.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${res.rows.map(r => `<tr>${r.map((v, j) => `<td>${j === 3 && c1.yInt ? `<b class="x17-hot">${v}</b>` : E(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="defnote">${c1.yInt ? 'SQLite หารเลขจำนวนเต็มแล้วปัดเศษทิ้ง 2/3 และ 3/4 จึงได้ 0 ก่อนจะคูณ 100 yield จึงออกมาเป็น 0 ทุกกลุ่ม' : 'คูณ 100.0 ก่อนหาร ทำให้ได้ทศนิยม เช่น 100.0 × 2 ÷ 3 = 66.7'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; c1[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; card1(api); outSet(api, 'ผลลัพธ์', runQ({grp: c1.grp, cnt: true, pass: true, yld: true, yInt: c1.yInt}).cols, runQ({grp: c1.grp, cnt: true, pass: true, yld: true, yInt: c1.yInt}).rows); };
}
let c2 = {where: 'FAIL', x7: false};
function card2(api) {
  const q = {grp: 'model', cnt: true, where: c2.where === 'ALL' ? '' : c2.where, x7: c2.x7}, res = runQ(q);
  const btn = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(c2[k]) === String(v)}">${t}</button>`;
  api.cardA('JOIN สองตาราง', 'ลองเพิ่มแถวที่หาคู่ไม่เจอ', `<div class="defs">${btn('where', 'FAIL', "WHERE r.result = 'FAIL'")}${btn('where', 'PASS', "WHERE r.result = 'PASS'")}${btn('where', 'ALL', 'ไม่ใส่ WHERE')}</div>
    <div class="defs" style="padding-top:0">${btn('x7', false, 'results 7 แถวตามเล่ม')}${btn('x7', true, 'เพิ่ม SN007 FAIL (ไม่มีใน units)')}</div>
    <p class="defnote">${res.rows.map(r => `<b>${r[0]}</b> ${r[1]} รอบ`).join(', ') || 'ไม่มีแถว'}${c2.x7 ? '<br><b class="x17-hot">SN007 ไม่มีในตาราง units JOIN จึงหาคู่ไม่เจอ และแถวนั้นหายไปจากผล</b>' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; c2[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; card2(api); showX7(api, c2.x7); rowCls(api, 7, c2.x7 ? 'dim' : ''); const r = runQ({grp: 'model', cnt: true, where: c2.where === 'ALL' ? '' : c2.where, x7: c2.x7}); outSet(api, 'ผลลัพธ์', r.cols, r.rows); };
}
let c3 = {p: '2026-11-26', fpy: false};
function card3(api) {
  const p = c3.p, rows = RES.filter(r => r[3] >= p);   // SQLite compares TEXT the same way
  const by = {}; rows.forEach(r => { (by[day(r)] = by[day(r)] || []).push(r); });
  const first = RES.filter((r, i) => isFirst(RES, i)), fp = first.filter(r => r[2] === 'PASS').length, ap = RES.filter(r => r[2] === 'PASS').length;
  const inj = /'/.test(p);
  api.cardA('ค่าที่ส่งผ่าน ?', 'แก้วันที่แล้วดูผล', `<div class="fin x17-fin"><label>ค่าที่ส่งเข้า ? (ts >= ?)<input id="x17p" value="${E(p)}" autocomplete="off" spellcheck="false"></label></div>
    <p class="defnote" style="margin-top:10px">${Object.keys(by).sort().map(d => { const g = by[d], ps = g.filter(r => r[2] === 'PASS').length; return `${d}  yield ${r1(100 * ps / g.length)}% (${ps}/${g.length})`; }).join('<br>') || '<b class="x17-hot">ไม่มีแถว</b> ' + (/^\d{2}\/\d{2}\/\d{4}$/.test(p.trim()) ? 'เพราะในตารางเก็บวันที่แบบ ISO แต่ค่าที่ส่งเป็นคนละรูปแบบ จึงเทียบกันไม่ได้' : '')}
    ${inj ? `<br><b class="x17-hot">ถ้าต่อข้อความนี้เข้า SQL เอง เครื่องหมาย ' จะปิดข้อความแล้วกลายเป็นคำสั่ง SQL นี่คือ SQL injection</b> ส่งผ่าน ? ค่านี้เป็นแค่ข้อความ` : ''}</p>
    <div class="defs" style="padding-top:0"><button data-f="0" aria-pressed="${!c3.fpy}">นับทุกรอบ ${ap}/${RES.length} = ${r1(100 * ap / RES.length)}%</button><button data-f="1" aria-pressed="${c3.fpy}">รอบแรกของแต่ละ serial ${fp}/${first.length} = ${r1(100 * fp / first.length)}%</button></div>`);
  api.A.oninput = e => { if (e.target.id !== 'x17p') return; c3.p = e.target.value; const pos = e.target.selectionStart; card3(api); const el = document.getElementById('x17p'); el.focus(); el.setSelectionRange(pos, pos); for (let i = 0; i < 7; i++) rowCls(api, i, RES[i][3] >= c3.p ? 'keep' : 'dim'); };
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; c3.fpy = b.dataset.f === '1'; card3(api); fpyMark(api, c3.fpy); };
}
function fpyMark(api, on) {
  for (let i = 0; i < 7; i++) rowCls(api, i, on ? (isFirst(RES, i) ? 'first' : 'dim') : '');
  const f = api.q('#x17fpy'); f.style.opacity = 1;
  api.q('#x17fa').textContent = on ? 'first pass yield (รอบแรกของแต่ละ serial)' : 'yield ทุกรอบรวม retest';
  api.q('#x17fb').textContent = on ? 'PASS 4 จาก 6 serial = 66.7%' : 'PASS 5 จาก 7 แถว = 71.4%';
}
const CARDS = [card0, card1, card2, card3];

/* ---------- cues: what each teacher sentence makes happen ---------- */
const run = (api, fn) => { const tok = ++G.cu; quiet(fn(tok)); };
const CUE = [
  [a => { M.rows = true; hp(a, ['x17hf1', 'x17hf2', 'x17hdb']); chipAt(a, 'db', -60, -70, 'ผลทุกรอบไหลเข้าฐานข้อมูล'); run(a, async t => { for (let i = 0; i < 7; i++) { rowCls(a, i, 'new'); await a.sleep(260); cut(t); rowCls(a, i, ''); } }); },
   a => { hp(a, []); run(a, async t => { for (let i = 0; i < 7; i++) { scanTo(a, i); await a.sleep(500); cut(t); } scanTo(a, -1); }); cHi(a, 2); a.chip(TX + 120, TY + 8 * RH + 30, 'หนึ่งแถว = ทดสอบหนึ่งรอบ (ตัวอย่าง)'); },
   a => { rowCls(a, 1, 'keep'); rowCls(a, 2, 'keep'); a.chip(TX + 120, TY + 8 * RH + 30, 'SN002 fail ที่ FCT1 แล้ว retest ผ่านที่ FCT2', 'may'); },
   a => { rowsAll(a, ''); a.qa('.x17-ts').forEach(e => e.classList.add('on')); cHi(a, 2); a.chip(TX + 200, TY + 8 * RH + 30, 'ts แบบ ISO: YYYY-MM-DD HH:MM:SS'); },
   a => { a.qa('.x17-ts').forEach(e => e.classList.remove('on')); M.rows = false; M.query = true; hp(a, ['x17hpc']); chipAt(a, 'pc', -60, -60, 'เปิดฐานข้อมูลด้วย sqlite3'); run(a, async t => { cSet(a, 'เทอร์มินัล: sqlite3 results.db', CODE0.slice(0, 3), 1); await cType(a, CODE0.slice(3, 7)); cut(t); for (const k of [1, 3, 5]) { cHi(a, k, k + 1); await a.sleep(1300); cut(t); } }); },
   a => { run(a, async t => { cSet(a, 'เทอร์มินัล: sqlite3 results.db', CODE0.slice(0, 7)); await cType(a, CODE0.slice(7, 10), false); cut(t); for (const k of [7, 8, 9]) { cHi(a, k); await a.sleep(1400); cut(t); } }); a.chip(CP.x + 220, CP.y - 4, 'SELECT คอลัมน์ FROM ตาราง WHERE เงื่อนไข'); },
   a => { cSet(a, 'เทอร์มินัล: sqlite3 results.db', CODE0.slice(0, 10), 9); a.chip(null); outSet(a, 'ผลลัพธ์', ['serial', 'station', 'result'], []); run(a, async t => { await whereAnim(a, r => r[2] === 'FAIL', t, true); cut(t); await cType(a, CODE0.slice(10), false); cHi(a, 12, 13); }); },
   a => { cSet(a, 'เทอร์มินัล: sqlite3 results.db', CODE0, 9); outSet(a, 'ผลลัพธ์', ['serial', 'station', 'result'], [RES[1].slice(0, 3), RES[4].slice(0, 3)]); a.chip(CP.x + 220, CP.y + 30 + 9 * CP.lh + 26, "ข้อความครอบด้วย single quote: 'FAIL'"); }],
  [a => { M.query = true; hp(a, ['x17hpc', 'x17hdb']); cHi(a, 0, 9); chipAt(a, 'db', -60, -70, 'yield ต่อวัน: วันละกี่รอบ ผ่านกี่รอบ'); },
   a => { cHi(a, 0); run(a, async t => { for (let i = 0; i < 7; i++) { rowCls(a, i, day(RES[i]) === '2026-11-26' ? 'g1' : 'g2'); await a.sleep(300); cut(t); } }); a.chip(TX + 140, TY + 8 * RH + 30, "date('2026-11-26 08:10:00') ได้ 2026-11-26"); },
   a => { cHi(a, 8); a.chip(null); run(a, async t => { await groupAnim(a, day, ['2026-11-26', '2026-11-27'], t); }); },
   a => { cHi(a, 1, 3); run(a, async t => { const fill = await groupAnim(a, day, ['2026-11-26', '2026-11-27'], t, true); cut(t); for (let i = 0; i < 7; i++) { const e = a.q('#x17tl' + i); if (RES[i][2] === 'PASS') e.classList.add('cnt'); } }); a.chip(BK[0].x + 10, BK[0].y - 18, "CASE WHEN: PASS นับเป็น 1 แถวอื่นเป็น 0"); },
   a => { cHi(a, 1, 3); bucket(a, true, ['2026-11-26', '2026-11-27']); for (let i = 0, f = [0, 0]; i < 7; i++) { const b = day(RES[i]) === '2026-11-26' ? 0 : 1; tileSet(a, i, b, f[b]++, RES[i][2] === 'PASS'); } a.q('#x17bn0').textContent = 'runs 3  passed 2'; a.q('#x17bn1').textContent = 'runs 4  passed 3'; a.chip(BK[0].x + 10, BK[0].y - 18, 'วันที่ 26: 3 รอบ ผ่าน 2   วันที่ 27: 4 รอบ ผ่าน 3'); },
   a => { cHi(a, 4, 5); outSet(a, 'ถ้าหารเลขเต็ม (ผิด)', ['day', 'runs', 'passed', 'passed/runs'], [['2026-11-26', 3, 2, 0], ['2026-11-27', 4, 3, 0]]); a.chip(OX + 150, OY - 16, 'SQLite: 3/4 = 0 เพราะปัดเศษทิ้ง', 'bad'); a.cardB('คำนวณ yield', 'ตัวอย่างจากหน้า 17', a.logTable(['day', 'สูตร', 'ผล'], '')); a.log(['26', '2 / 3', a.res('0', 'bad')], 'bad'); a.log(['27', '3 / 4', a.res('0', 'bad')], 'bad'); },
   a => { cHi(a, 4, 6); outSet(a, 'ผลลัพธ์', ['day', 'runs', 'passed', 'yield_pct'], []); run(a, async t => { await a.sleep(500); cut(t); outSet(a, 'ผลลัพธ์', ['day', 'runs', 'passed', 'yield_pct'], [['2026-11-26', 3, 2, '66.7']], 0); a.log(['26', '100.0 × 2 ÷ 3', a.res('66.7', 'ok')]); await a.sleep(1400); cut(t); outSet(a, 'ผลลัพธ์', ['day', 'runs', 'passed', 'yield_pct'], [['2026-11-26', 3, 2, '66.7'], ['2026-11-27', 4, 3, '75.0']], 1); a.log(['27', '100.0 × 3 ÷ 4', a.res('75.0', 'ok')]); }); a.chip(OX + 150, OY - 16, 'คูณ 100.0 ก่อนหาร: 66.7 และ 75.0'); },
   a => { cHi(a, 7, 8); a.chip(OX + 150, OY - 16, 'WHERE กรองแถวก่อนจัดกลุ่ม  HAVING กรองกลุ่ม'); }],
  [a => { units(a, true); M.query = true; hp(a, ['x17hdb']); for (let i = 0; i < 6; i++) unitCls(a, i, 'new'); a.chip(UX - 40, TY + 7 * RH + 30, 'ตาราง units: serial กับรุ่น (ตัวอย่าง)'); },
   a => { cHi(a, 2); run(a, async t => { for (let i = 0; i < 7; i++) { const u = UNITS.findIndex(x => x[0] === RES[i][0]); scanTo(a, i); unitCls(a, u, 'keep'); joinLine(a, i, u); await a.sleep(600); cut(t); unitCls(a, u, ''); } joinLine(a, -1); scanTo(a, -1); }); a.chip(UX - 200, TY + 7 * RH + 30, 'ON r.serial = u.serial'); },
   a => { cHi(a, 1, 2); a.chip(CP.x + 220, CP.y + 30 + 3 * CP.lh + 8, 'r = results   u = units'); },
   a => { cHi(a, 2); rowsAll(a, 'dim'); rowCls(a, 4, 'keep'); unitCls(a, 3, 'keep'); joinLine(a, 4, 3); run(a, async t => { await fly(a, 0, 'SN004  FAIL  SW-B', rowXY(4), [OX + 10, OY + 2], 1200, 'bad'); cut(t); outSet(a, 'ผลของ JOIN', ['serial', 'result', 'model'], [['SN004', 'FAIL', 'SW-B']], 0); }); a.chip(UX - 200, TY + 7 * RH + 30, 'SN004 FAIL + SW-B'); },
   a => { cHi(a, 3, 4); joinLine(a, -1); unitCls(a, 3, ''); rowsAll(a, ''); outSet(a, 'ผลลัพธ์', ['model', 'runs'], []); a.cardB('ผลของ JOIN', 'ตัวอย่าง', a.logTable(['#', 'serial', 'result', 'model'], '')); run(a, async t => { const out = await whereAnim(a, r => r[2] === 'FAIL', t); cut(t); out.forEach((r, i) => a.log([i + 1, r[0], a.res(r[2], 'bad'), model(r[0])])); outSet(a, 'ผลลัพธ์', ['model', 'runs'], [['SW-A', 1], ['SW-B', 1]], -1); counter(a, false); await cType(a, [{t: 'model  runs', c: 'o'}, {t: '-----  ----', c: 'o'}, {t: 'SW-A   1', c: 'o'}, {t: 'SW-B   1', c: 'o'}], false); }); },
   a => { counter(a, false); if (CL.length < 6) cSet(a, 'query.sql (fail ต่อรุ่น)', CODE2.concat([{t: 'model  runs', c: 'o'}, {t: '-----  ----', c: 'o'}, {t: 'SW-A   1', c: 'o'}, {t: 'SW-B   1', c: 'o'}])); showX7(a, true); rowCls(a, 7, 'keep'); run(a, async t => { scanTo(a, 7); joinLine(a, -1); await a.sleep(900); cut(t); rowCls(a, 7, 'gone'); a.chip(TX + 40, TY + 9 * RH + 22, 'SN007 ไม่มีใน units แถวนี้จึงหายไปจาก JOIN', 'bad'); await a.sleep(1500); cut(t); scanTo(a, -1); }); },
   a => { rowCls(a, 7, 'gone'); a.chip(TX + 40, TY + 9 * RH + 22, 'ตัวเลขหายไป: เช็ก serial ที่หาคู่ไม่เจอ', 'may'); }],
  [a => { M.query = true; hp(a, ['x17hpc']); cHi(a, 0); chipAt(a, 'pc', -40, -90, 'โมดูล sqlite3 มากับ Python'); },
   a => { cHi(a, 2, 3); chipAt(a, 'db', -60, -70, 'connect เปิดไฟล์ ถ้าไม่มีจะสร้างใหม่'); },
   a => { cHi(a, 6); a.chip(CP.x + 260, CP.y + 30 + 7 * CP.lh + 22, 'ช่อง ? รับค่าจาก execute'); run(a, async t => { for (let i = 0; i < 4; i++) { cHi(a, 6); await a.sleep(700); cut(t); cHi(a, 7); await a.sleep(700); cut(t); } }); },
   a => { cHi(a, 7); a.chip(CP.x + 200, CP.y + 30 + 8 * CP.lh + 22, 'ส่งค่าผ่าน ? เสมอ ห้ามต่อข้อความเอง', 'bad'); },
   a => { cHi(a, 8, 9); a.cardB('ผลที่พิมพ์ออกมา', 'รันจริงกับตารางตัวอย่าง', a.logTable(['#', 'บรรทัด'], '')); run(a, async t => { await whereAnim(a, r => r[3] >= '2026-11-26', t); cut(t); counter(a, false); outSet(a, '$ python3 yield.py', ['ผลที่พิมพ์'], [['2026-11-26  yield 66.7%']], 0); a.log([1, '2026-11-26  yield 66.7%']); await a.sleep(900); cut(t); outSet(a, '$ python3 yield.py', ['ผลที่พิมพ์'], [['2026-11-26  yield 66.7%'], ['2026-11-27  yield 75.0%']], 1); a.log([2, '2026-11-27  yield 75.0%']); cHi(a, 10); }); },
   a => { counter(a, false); cHi(a, -1); rowsAll(a, ''); run(a, async t => { for (let i = 0; i < 7; i++) { scanTo(a, i); rowCls(a, i, isFirst(RES, i) ? 'first' : 'dim'); await a.sleep(500); cut(t); } scanTo(a, -1); }); a.chip(TX + 40, TY + 8 * RH + 30, 'รอบแรกของแต่ละ serial เท่านั้น'); },
   a => { fpyMark(a, true); run(a, async t => { for (let k = 0; k < 3; k++) { fpyMark(a, false); await a.sleep(1300); cut(t); fpyMark(a, true); await a.sleep(1300); cut(t); } }); a.chip(TX + 40, TY + 8 * RH + 30, 'first pass yield 66.7%   ทุกรอบ 71.4%'); },
   a => { fpyMark(a, true); a.chip(TX + 40, TY + 8 * RH + 30, 'รู้ก่อนว่าตัวเลขนับแบบไหน', 'may'); }]
];

/* ---------- lab: build the query that answers the question ---------- */
const TASK = [
  {t: 'yield ของแต่ละวัน', want: q => q.grp === 'day' && q.cnt && q.pass && q.yld && !q.yInt && !q.where && !q.having, hint: 'จัดกลุ่มตาม day แล้วเลือก runs, passed และ yield_pct แบบคูณ 100.0'},
  {t: 'สถานีที่ทดสอบบ่อยที่สุด เอาแถวเดียว', want: q => q.grp === 'station' && q.cnt && !q.where && !q.having && q.order === 'desc' && q.limit === 1, hint: 'นับ runs ต่อ station เรียง COUNT(*) DESC แล้ว LIMIT 1'},
  {t: 'แต่ละรุ่น fail กี่ครั้ง', want: q => q.grp === 'model' && q.cnt && q.where === 'FAIL' && !q.having, hint: "กรอง WHERE result = 'FAIL' ก่อน แล้วจัดกลุ่มตาม u.model"},
  {t: 'วันไหนทดสอบเกิน 3 รอบ', want: q => q.grp === 'day' && q.cnt && !q.where && q.having, hint: 'เงื่อนไขของกลุ่มต้องใช้ HAVING ไม่ใช่ WHERE'}];
let LB = {task: -1, q: null, ran: false, ok: false, tries: 0, busy: false};
const blankQ = () => ({grp: '', cnt: false, pass: false, yld: false, yInt: false, where: '', having: false, order: '', limit: 0, x7: false});
function labCard(api) {
  const q = LB.q || blankQ(), dis = LB.task < 0 ? 'disabled' : '';
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" ${dis} aria-pressed="${String(q[k]) === String(v)}">${t}</button>`;
  const tg = (k, t) => `<button data-t="${k}" ${dis} aria-pressed="${!!q[k]}">${t}</button>`;
  api.cardA('ประกอบ SQL ทีละส่วน', LB.task < 0 ? 'กดโจทย์ใหม่ก่อน' : 'เลือกแล้วกด รัน query', `<div class="x17-lab">
    <div><span>GROUP BY</span>${b('grp', '', 'ไม่จัดกลุ่ม')}${b('grp', 'day', 'day')}${b('grp', 'station', 'station')}${b('grp', 'model', 'u.model (ต้อง JOIN)')}</div>
    <div><span>SELECT (กดเลือกได้หลายอัน)</span>${tg('cnt', 'COUNT(*) AS runs')}${tg('pass', 'passed')}${tg('yld', 'yield_pct')}${q.yld ? tg('yInt', 'หารเลขเต็ม') : ''}</div>
    <div><span>WHERE</span>${b('where', '', 'ไม่มี')}${b('where', 'FAIL', "result = 'FAIL'")}${b('where', 'PASS', "result = 'PASS'")}${b('where', 'AGG', 'COUNT(*) > 3')}</div>
    <div><span>HAVING</span>${b('having', false, 'ไม่มี')}${q.grp ? b('having', true, 'COUNT(*) > 3') : ''}</div>
    <div><span>ORDER / LIMIT</span>${b('order', '', 'ไม่เรียง')}${b('order', 'key', 'ตามกลุ่ม')}${b('order', 'desc', 'COUNT(*) DESC')}${b('limit', q.limit ? 0 : 1, q.limit ? 'LIMIT 1 (กดเพื่อเอาออก)' : 'LIMIT 1')}</div>
    </div><div class="defs" style="padding-top:0"><button id="x17run" class="x17-go" ${dis}>รัน query</button></div>`);
  api.A.onclick = e => {
    if (e.target.closest('#x17run')) { quiet(labRun(api)); return; }
    const bt = e.target.closest('[data-k],[data-t]'); if (!bt || bt.disabled) return;
    const Q = LB.q;
    if (bt.dataset.t) Q[bt.dataset.t] = !Q[bt.dataset.t];
    else { const k = bt.dataset.k, v = bt.dataset.v; Q[k] = v === 'true' ? true : v === 'false' ? false : k === 'limit' ? +v : v; }
    if (!Q.grp) Q.having = false;
    LB.ran = false; labCard(api); cSet(api, 'query.sql (โจทย์: ' + TASK[LB.task].t + ')', sqlOf(Q)); api.side(labSide(api));
  };
}
async function labRun(api) {
  if (LB.busy || LB.task < 0) return; LB.busy = true;
  try {
    G.cu++; const t = G.cu, q = LB.q, res = runQ(q);
    rowsAll(api, ''); bucket(api, false); counter(api, false); units(api, q.grp === 'model'); outSet(api, 'ผลลัพธ์', [], []); api.q('#x17oe').setAttribute('class', 'x17-oe');
    M.query = true; hp(api, ['x17hpc', 'x17hdb']); api.chip(null);
    cSet(api, 'query.sql (โจทย์: ' + TASK[LB.task].t + ')', sqlOf(q), [0, sqlOf(q).length - 1]);
    await spin(api, 900);
    if (res.err) { outErr(api, res.err); api.chip(OX + 150, OY - 16, 'เงื่อนไขของกลุ่มต้องใช้ HAVING', 'bad'); }
    else {
      if (q.where || q.grp === 'model') await whereAnim(api, r => (!q.where || r[2] === q.where) && (q.grp !== 'model' || model(r[0])), t);
      if (q.grp === 'day' || q.grp === 'station' || q.grp === 'model') {
        const keys = [...new Set(RES.filter(r => (!q.where || r[2] === q.where) && (q.grp !== 'model' || model(r[0]))).map(KEY[q.grp][2]))].sort();
        const keep = r => (!q.where || r[2] === q.where) && (q.grp !== 'model' || model(r[0]));
        if (keys.length <= 2) { const fill = await groupAnim(api, KEY[q.grp][2], keys.concat(['', '']).slice(0, 2), t, true, keep); keys.forEach((k, j) => { api.q('#x17bn' + j).textContent = `${fill[j]} แถว`; }); }
      }
      counter(api, false);
      outSet(api, 'ผลลัพธ์', res.cols, res.rows, -1, '(ไม่มีแถว)');
    }
    LB.ran = true; LB.tries++; LB.ok = !res.err && TASK[LB.task].want(q);
    M.query = false; frame(api, 0);
    api.chip(OX + 150, OY - 16, LB.ok ? 'ตอบโจทย์ได้ถูกต้อง' : res.err ? 'SQLite แจ้ง error' : 'ยังไม่ตรงโจทย์ ลองดูคำใบ้ทางขวา', LB.ok ? '' : 'may');
    api.side(labSide(api));
  } finally { LB.busy = false; }
}
function labSide(api) {
  if (LB.task < 0) return '<div class="blk stepc"><h3><i>?</i>เขียน SQL ตอบคำถาม</h3><p>กด <b>โจทย์ใหม่</b> แล้วประกอบ query จากปุ่มในการ์ด ระบบจะรันบนตารางตัวอย่าง 7 แถวของหน้า 17</p></div>';
  const T = TASK[LB.task];
  return `<div class="blk stepc"><h3><i>?</i>โจทย์: ${E(T.t)}</h3><p>ประกอบ query แล้วกด รัน query ดูผลในตารางผลลัพธ์บนภาพ</p></div>
    <div class="blk">${LB.ran ? (LB.ok ? `${api.res('ถูกต้อง', 'ok')} query นี้ตอบโจทย์ได้` : `${api.res('ยังไม่ใช่', 'may')} ${E(T.hint)}`) : 'ยังไม่ได้รัน'}${LB.q && LB.q.yld && LB.q.yInt ? `<p class="defnote" style="margin:8px 0 0">${api.res('ระวัง', 'bad')} หารเลขเต็มทำให้ yield เป็น 0 ให้คูณ 100.0 ก่อนหาร</p>` : ''}</div>`;
}

TDX.add({
  id: 'b2-17',
  title: 'ดึง yield ด้วย SQL',
  sub: 'ผลทดสอบหลายพันแถวอยู่ในฐานข้อมูล ถ้าถามเป็น SQL ได้ จะได้ **yield ต่อวัน** หรือสถานีที่มีปัญหาในไม่กี่บรรทัด ไม่ต้องนั่งนับเอง',
  cap: 'ตาราง results และ units ชื่อคอลัมน์ serial และวันที่ทั้งหมดเป็นตัวอย่างจากหน้า 17 ของจริงชื่อต่างไป ให้ถามพี่ที่หน้างาน',
  alt: 'สถานี FCT1 และ FCT2 ส่งผลทดสอบเข้าเซิร์ฟเวอร์ฐานข้อมูล เครื่องเราดึงข้อมูลด้วย sqlite3 ข้างล่างเป็นหน้าต่าง SQL ทางขวาเป็นตาราง results units และผลลัพธ์',
  view: [1040, 610],
  css: `
#scene .x17-pan{fill:#1d2328;stroke:#0d1013}#scene .x17-pt{font:600 13px var(--mono);fill:#9fb0bf!important}
#scene .x17-cl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x17-cl.o{fill:#b9c3cc!important}#scene .x17-cl.e{fill:#ff8a8a!important}
#scene .x17-cl .p{fill:#7fd39a}#scene .x17-cl .c{fill:#8fd8a8}#scene .x17-cl .s{fill:#f4c64e}#scene .x17-cl .k{fill:#8fb8ff}
#scene #x17chl{fill:#f4c64e;opacity:0;fill-opacity:.16;stroke:#f4c64e;stroke-width:1.2;transition:y .25s,height .25s}
#scene #x17cur{fill:#e8ecef}
#scene .x17-tb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x17-th{font:700 13px var(--mono);fill:var(--blue)!important}#scene .x17-th.u{fill:#7a4fc0!important}
#scene .x17-tt{font:700 14px var(--mono)}#scene .x17-tt.u{fill:#7a4fc0!important}
#scene .x17-row rect{fill:var(--pan);stroke:var(--line2);stroke-width:1;transition:fill .25s}
#scene .x17-row text{font:500 13px var(--mono);white-space:pre;transition:opacity .3s}
#scene .x17-row .P{fill:var(--g)!important}#scene .x17-row .F{fill:var(--r)!important}
#scene .x17-row.dim text{opacity:.28}#scene .x17-row.keep rect{fill:var(--ysoft)}#scene .x17-row.new rect{fill:var(--bsoft)}
#scene .x17-row.g1 rect{fill:#dbe7ff}#scene .x17-row.g2 rect{fill:#efe2ff}
#scene .x17-row.first rect{fill:var(--gsoft)}#scene .x17-row.gone text{opacity:.18;text-decoration:line-through}
#scene .x17-ts.on{fill:var(--blue)!important;font-weight:700}
#scene #x17scan{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:transform .18s}
#scene #x17jl{fill:none;stroke:var(--r);stroke-width:2.4;opacity:0}
#scene .x17-fly rect{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x17-fly text{font:600 12.5px var(--mono);fill:#3a2900!important;white-space:pre}
#scene .x17-fly.bad rect{fill:#ffd0cc;stroke:var(--r)}#scene .x17-fly.bad text{fill:#7a1d1d!important}
#scene .x17-bk{fill:var(--pan);stroke-width:2;stroke-dasharray:6 4}#scene .x17-bk.a{stroke:#2f6fd8}#scene .x17-bk.b{stroke:#7a4fc0}
#scene .x17-bl{font:700 13px var(--mono)}#scene .x17-bn{font:600 13px var(--mono);fill:var(--ink2)!important}
#scene .x17-tile rect{stroke-width:1.6}#scene .x17-tile text{font:700 13px var(--mono)}
#scene .x17-tile.p rect{fill:var(--gsoft);stroke:var(--g)}#scene .x17-tile.p text{fill:var(--g)!important}
#scene .x17-tile.f rect{fill:var(--rsoft);stroke:var(--r)}#scene .x17-tile.f text{fill:var(--r)!important}
#scene .x17-tile.cnt rect{stroke-width:3}
#scene .x17-ov{font:500 13.5px var(--mono);white-space:pre}#scene .x17-ov.bad{fill:var(--r)!important;font-weight:700}
#scene .x17-oh{font:700 13px var(--mono);fill:var(--blue)!important}
#scene .x17-ob{fill:transparent}#scene .x17-ob.has{fill:var(--soft)}#scene .x17-ob.on{fill:var(--ysoft)}
#scene .x17-oe{font:500 13.5px var(--sans);fill:var(--ink2)!important}#scene .x17-oe.bad{font:600 14px var(--mono);fill:var(--r)!important}
#scene .x17-k{font:600 13.5px var(--sans)}
#scene .x17-dot{opacity:0}#scene .x17-dot.on{opacity:1}
#scene .x17-dot.p{fill:#5fe08f;stroke:#0e5a2c}#scene .x17-dot.f{fill:#ff8a8a;stroke:#7a1d1d}#scene .x17-dot.q{fill:var(--y);stroke:#7a5200}#scene .x17-dot.a{fill:#6fb6ff;stroke:#1b4f8a}
#scene .x17-cab{fill:none;stroke:#2f8fd8;stroke-width:3;stroke-linejoin:round}
#scene .x17-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x17-scrl{stroke:#9fe3b5;stroke-width:1.4;opacity:.8}
#scene .x17-bay{fill:#2a2e33;stroke:#6b7279;stroke-width:.8}
#scene .x17-led{fill:#2c4a36}#scene .x17-led.on{fill:#4cf08a}
#scene .x17-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x17-sb{font:500 12px var(--sans);fill:var(--ink2)!important;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x17-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x17-hl.on{opacity:1}
#scene .x17-fp{fill:var(--gsoft);stroke:var(--g);stroke-width:1.4}#scene .x17-fpt{font:600 13.5px var(--sans)}
.x17-hot{color:var(--r);font-weight:700}
.mes td:first-child{width:auto;white-space:nowrap}
.x17-yt td:first-child{width:auto;white-space:nowrap}
.fin{display:grid;gap:8px;padding:12px 16px 0}
.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x17-lab{display:grid;gap:6px;padding:12px 16px}
.x17-lab>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.x17-lab span{font:600 12.5px var(--mono);color:var(--ink2);width:100%}
.x17-lab button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:38px;font:500 13.5px var(--mono)}
.x17-lab button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}
.x17-lab button:disabled,.x17-go:disabled{opacity:.45}
.x17-go{border:0!important;background:var(--g)!important;color:#fff!important;font-weight:600}
`,
  steps: [
    {t: 'ตารางผล SELECT และ WHERE',
      say: ['ผลทดสอบทุกรอบจากสถานี FCT1 และ FCT2 ถูกส่งไปเก็บในฐานข้อมูลเป็นแถว ๆ ดูจุดเล็ก ๆ ที่วิ่งตามสายจากเครื่องทดสอบเข้าไปในเครื่องเซิร์ฟเวอร์',
        'ตาราง results ทางขวาเป็นตัวอย่าง หนึ่งแถวคือการทดสอบหนึ่งรอบ มีคอลัมน์ serial สถานี ผล และเวลา ts ส่วนชื่อตารางและคอลัมน์ของจริงจะต่างไป ต้องถามพี่ที่หน้างาน',
        'ดูบอร์ด SN002 ที่มีสองแถว เพราะรอบแรก fail ที่ FCT1 แล้วไป retest ที่ FCT2 จนผ่าน',
        'คอลัมน์ ts เก็บเวลาแบบ ISO คือปี เดือน วัน แล้วตามด้วยเวลา การเก็บแบบนี้ทำให้ฟังก์ชัน date และการเทียบด้วยมากกว่าหรือเท่ากับใช้ได้',
        'เราเปิดฐานข้อมูลด้วยโปรแกรม sqlite3 แล้วพิมพ์ .schema เพื่อดูว่ามีคอลัมน์อะไร และ .tables เพื่อดูว่ามีตารางอะไร คำสั่งที่ขึ้นต้นด้วยจุดเป็นคำสั่งของโปรแกรม sqlite3 เอง ไม่ใช่ SQL',
        'จากนั้นเขียนคำถามเป็น SQL บรรทัด SELECT บอกว่าเอาคอลัมน์ไหน บรรทัด FROM บอกว่าจากตารางไหน และบรรทัด WHERE บอกเงื่อนไขที่ใช้กรองแถว',
        'ดูกรอบสีเหลืองที่ไล่ตรวจทีละแถว แถวที่ result เท่ากับ FAIL ถูกเก็บไว้และวิ่งลงไปในตารางผลลัพธ์ ส่วนแถวอื่นจางลง สุดท้ายเหลือสองแถวคือ SN002 กับ SN004',
        'จำไว้ว่าข้อความใน SQL ต้องครอบด้วย single quote อย่างคำว่า FAIL ที่อยู่ในเครื่องหมายคำพูดเดี่ยว และ SELECT ดอกจันใช้ตอนอยากลองดูข้อมูลทุกคอลัมน์'],
      p: 'ตารางผลทดสอบเก็บ **หนึ่งแถวต่อการทดสอบหนึ่งรอบ** `SELECT` เลือกคอลัมน์ `FROM` บอกตาราง และ `WHERE` กรองแถว เช่น `WHERE result = \'FAIL\'` เหลือ 2 แถวจาก 7 แถว',
      kv: [['หนึ่งแถว', 'ทดสอบหนึ่งรอบ บอร์ดที่ retest จึงมีหลายแถว'], ['ts', 'เก็บแบบ ISO `YYYY-MM-DD HH:MM:SS` ให้ `date()` และ `>=` ใช้ได้'], ['คำสั่งขึ้นต้นด้วยจุด', '`.tables` `.schema` `.headers on` `.mode column` เป็นของโปรแกรม `sqlite3` ไม่ใช่ SQL'], ['ข้อความใน SQL', "ครอบด้วย single quote เช่น `'FAIL'`"]],
      mis: ['เก็บวันที่คนละรูปแบบ เช่น `28/11/2026` ทำให้ `date()` อ่านไม่ออกและได้ `NULL`', 'รัน `UPDATE` หรือ `DELETE` บนฐานข้อมูลจริง ให้ฝึกใช้แค่ `SELECT` และ **ถามพี่ก่อนเสมอ**'],
      q: {q: "WHERE result = 'FAIL' บนตารางตัวอย่าง 7 แถว ได้กี่แถว", o: ['7 แถว', '2 แถว', '1 แถว'], a: 1, w: 'มีแค่ SN002 รอบแรกกับ SN004 ที่ผลเป็น FAIL'}},
    {t: 'GROUP BY นับ yield ต่อวัน',
      say: ['คราวนี้เราอยากรู้ yield ของแต่ละวัน คือวันหนึ่งทดสอบไปกี่รอบ และผ่านกี่รอบ',
        'บรรทัดแรกใช้ฟังก์ชัน date ตัดเวลาใน ts ให้เหลือแค่ปี เดือน วัน แล้วตั้งชื่อว่า day ดูแถวในตารางที่เปลี่ยนเป็นสีฟ้าสำหรับวันที่ยี่สิบหก และสีม่วงสำหรับวันที่ยี่สิบเจ็ด',
        'GROUP BY day ทำงานเหมือนเทแถวลงถังแยกตามวัน ดูแถวที่วิ่งลงไปในถังสองใบด้านล่าง',
        'ในแต่ละถัง COUNT ดอกจันนับจำนวนแถว ส่วน SUM CASE WHEN นับเฉพาะแถวที่ผ่าน โดยให้แถวที่ PASS มีค่าเป็นหนึ่ง แถวอื่นเป็นศูนย์ แล้วบวกกัน',
        'วันที่ยี่สิบหกมีสามรอบ ผ่านสองรอบ ส่วนวันที่ยี่สิบเจ็ดมีสี่รอบ ผ่านสามรอบ',
        'ตอนหารต้องระวัง เพราะ SQLite หารเลขจำนวนเต็มแล้วปัดเศษทิ้ง สามหารสี่จึงได้ศูนย์ ดูตารางผลลัพธ์ที่ออกมาเป็นศูนย์ทั้งสองวัน',
        'วิธีแก้คือคูณ 100.0 ก่อนหาร วันที่ยี่สิบหกจึงได้ yield 66.7 เปอร์เซ็นต์ และวันที่ยี่สิบเจ็ดได้ 75.0 เปอร์เซ็นต์',
        'จำไว้ว่า WHERE กรองแถวก่อนจัดกลุ่ม ถ้าเป็นเงื่อนไขของกลุ่ม เช่น กลุ่มที่นับได้เกินสิบแถว ต้องใช้ HAVING'],
      p: '`GROUP BY` เทแถวลงถังตามค่าที่เลือก แล้วนับในแต่ละถัง yield = `ROUND(100.0 * SUM(CASE …) / COUNT(*), 1)` ต้อง **คูณ 100.0 ก่อนหาร** ไม่อย่างนั้น SQLite ปัดเศษทิ้งจนได้ 0',
      kv: [['date(ts)', 'ตัดเวลาเหลือ `YYYY-MM-DD`'], ['COUNT(*)', 'จำนวนแถวในกลุ่ม'], ['SUM(CASE WHEN … THEN 1 ELSE 0 END)', 'นับเฉพาะแถวที่ผ่าน'], ['ผลตัวอย่าง', '26 พ.ย. 66.7% และ 27 พ.ย. 75.0%']],
      mis: ['หารเลขเต็มใน SQLite ปัดทิ้ง `3/4` ได้ `0` ให้คูณ `100.0` ก่อนหาร', 'เขียน `WHERE COUNT(*) > 10` ผิด เงื่อนไขของกลุ่มต้องใช้ `HAVING`'],
      q: {q: 'SQLite คำนวณ 3/4 ได้เท่าไร', o: ['0.75', '0', '1'], a: 1, w: 'หารเลขจำนวนเต็มแล้วปัดเศษทิ้ง จึงต้องคูณ 100.0 ก่อนหาร'}},
    {t: 'JOIN ต่อสองตาราง',
      say: ['ตาราง results ไม่มีชื่อรุ่นของเครื่อง ข้อมูลรุ่นอยู่อีกตารางหนึ่งชื่อ units ดูตารางสีม่วงที่ขึ้นมาทางขวา',
        'สองตารางนี้มีคอลัมน์ serial เหมือนกัน เราจึงใช้ JOIN เอาแถวที่ serial ตรงกันมาต่อกัน โดยเขียนเงื่อนไขไว้หลังคำว่า ON ดูเส้นสีแดงที่ลากหาคู่ทีละแถว',
        'AS r และ AS u คือชื่อย่อของตาราง ทำให้เขียน r.serial หรือ u.model ได้สั้นลง และอ่านแล้วรู้ว่าคอลัมน์มาจากตารางไหน',
        'ดูแถว SN004 ที่ fail ต่อเข้ากับแถว SN004 ใน units แล้วได้แถวใหม่ที่มีทั้งผล FAIL และรุ่น SW-B',
        'WHERE r.result เท่ากับ FAIL กรองให้เหลือแค่แถวที่ fail แล้ว GROUP BY u.model นับแยกตามรุ่น ผลที่ได้คือ SW-A หนึ่งครั้ง และ SW-B หนึ่งครั้ง',
        'ถ้ามี serial ที่ไม่มีในตาราง units แถวนั้นจะหายไปจากผลของ JOIN ดูแถว SN007 ซึ่งเป็นแถวตัวอย่างที่หาคู่ไม่เจอแล้วถูกขีดทิ้ง',
        'จำไว้ว่า JOIN เก็บเฉพาะแถวที่หาคู่เจอ ถ้าจำนวนที่นับได้น้อยกว่าที่คิด ให้เช็กว่ามี serial ที่หาคู่ไม่เจอหรือเปล่า'],
      p: '`JOIN units AS u ON r.serial = u.serial` เอาแถวที่ serial ตรงกันมาต่อกัน แถวที่ **serial ไม่มีใน units จะหายไป** จากผล ตัวอย่างในเล่มนับ fail ต่อรุ่นได้ SW-A 1 และ SW-B 1',
      kv: [['JOIN … ON', 'ต่อแถวที่ serial ตรงกัน'], ['AS r / AS u', 'ชื่อย่อของตาราง'], ['serial ไม่มีใน units', 'แถวนั้นหายไปจากผล'], ['ผลตัวอย่าง', 'SW-A 1, SW-B 1']],
      mis: ['รัน `UPDATE` หรือ `DELETE` บนฐานข้อมูลจริง ให้ฝึกใช้แค่ `SELECT` และ **ถามพี่ก่อนเสมอ**'],
      q: {q: 'results มี SN007 แต่ units ไม่มี หลัง JOIN แถว SN007 เป็นอย่างไร', o: ['ได้รุ่นเป็นค่าว่าง', 'หายไปจากผล', 'JOIN แจ้ง error'], a: 1, w: 'JOIN เอามาเฉพาะแถวที่ serial ตรงกันทั้งสองตาราง'}},
    {t: 'เรียกจาก Python และ first pass yield',
      say: ['เวลาอยากให้ yield ออกมาเองทุกวัน เราเรียก SQL จาก Python ด้วยโมดูล sqlite3 ซึ่งมากับ Python อยู่แล้ว',
        'คำสั่ง connect เปิดไฟล์ฐานข้อมูล ถ้าไม่มีไฟล์ชื่อนี้มันจะสร้างไฟล์ใหม่ให้ ส่วน cursor คือตัวที่ใช้ส่งคำสั่ง SQL',
        'ดูเครื่องหมายคำถามในบรรทัด WHERE ts มากกว่าหรือเท่ากับ ตรงนั้นคือช่องที่ Python จะใส่ค่าวันที่ให้ตอนเรียก execute',
        'ต้องส่งค่าผ่านเครื่องหมายคำถามเสมอ ห้ามเอาข้อความมาต่อเข้า SQL เอง เพราะเอกสารของ Python เตือนว่าจะโดน SQL injection ได้',
        'รันจริงกับข้อมูลตัวอย่างได้ yield 66.7 เปอร์เซ็นต์ของวันที่ยี่สิบหก และ 75.0 เปอร์เซ็นต์ของวันที่ยี่สิบเจ็ด ดูบรรทัดที่พิมพ์ออกมา แล้วสั่ง close เมื่อเลิกใช้',
        'yield แบบนี้นับทุกรอบรวมรอบ retest ด้วย ถ้าจะหา first pass yield ต้องนับเฉพาะรอบแรกของแต่ละ serial ดูแถวรอบแรกที่เปลี่ยนเป็นสีเขียว',
        'รอบแรกมีหกแถว ผ่านสี่แถว first pass yield จึงเป็น 66.7 เปอร์เซ็นต์ ขณะที่ถ้านับทุกรอบจะผ่านห้าในเจ็ดแถว คือ 71.4 เปอร์เซ็นต์',
        'จำไว้ว่าก่อนส่งตัวเลขให้ใคร ต้องบอกได้ว่านับทุกรอบหรือนับเฉพาะรอบแรก เพราะสองแบบให้ตัวเลขไม่เท่ากัน'],
      p: '`sqlite3.connect()` เปิดไฟล์ แล้ว `cur.execute(q, (ค่า,))` ส่งค่าเข้าช่อง `?` **ห้ามต่อข้อความเข้า SQL เอง** yield ในหน้านี้นับทุกรอบรวม retest ถ้าจะหา first pass yield ให้นับเฉพาะรอบแรกของแต่ละ serial',
      kv: [['sqlite3.connect', 'เปิดไฟล์ ถ้าไม่มีจะสร้างใหม่ ปิดด้วย `close()`'], ['? ใน SQL', 'ช่องใส่ค่า ส่งผ่าน `execute(q, (ค่า,))`'], ['นับทุกรอบ', '5 ใน 7 แถว = 71.4%'], ['รอบแรกของแต่ละ serial', '4 ใน 6 = 66.7% (first pass yield)']],
      mis: ['ต่อข้อความเข้า SQL เอง เอกสาร Python เตือนว่าโดน **SQL injection** ได้ ให้ส่งค่าผ่าน `?` เสมอ'],
      q: {q: 'ตารางตัวอย่าง 7 แถว first pass yield เป็นเท่าไร', o: ['71.4%', '66.7%', '75.0%'], a: 1, w: 'รอบแรกของแต่ละ serial มี 6 แถว ผ่าน 4 แถว'}}
  ],
  draw(api) {
    I = api.iso(28, 62, 64);
    const {P, fy, fx, text, line, path, cbox, pts} = I;
    const hl = (id, a) => `<polygon class="x17-hl" id="${id}" points="${pts(a)}"/>`;
    const r3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-1, 15, -1, 4);
    // cables on the floor in front of the machines
    s += path(W1, 'x17-cab') + path(W2, 'x17-cab') + path(WQ, 'x17-cab');
    // two FCT testers: grey cabinet, screen, fixture drawer with a green board
    [['FCT1', 0], ['FCT2', 3.1]].forEach(([n, x0], j) => {
      s += cbox(x0, 0, 0, 2.4, 1.8, 3, '#c9cdd2');
      s += fy(1.8, x0 + .3, x0 + 2.1, 1.9, 2.8, 'x17-scr');
      for (let k = 0; k < 3; k++) s += line([x0 + .5, 1.81, 2.6 - k * .22], [x0 + 1.2 + (k % 2) * .6, 1.81, 2.6 - k * .22], 'x17-scrl');
      s += cbox(x0 + .2, 1.8, 1.0, 2, .9, .25, '#5b6168') + cbox(x0 + .4, 1.95, 1.25, 1.6, .6, .05, '#1f6b3a');
      s += I.ic(x0 + .9, 2.05, .5, .35, '', {z: 1.3, pins: 3});
      s += text(x0 + 1.2, .9, 3, n, 'x17-lb', -10);
      s += hl('x17hf' + (j + 1), r3(x0 - .1, -.1, x0 + 2.5, 2.8, 1.3));
    });
    // database server: two rack units with drive bays and activity LEDs
    s += cbox(7.2, .2, 0, 3.2, 1.85, .55, '#3a3f45') + cbox(7.2, .2, .55, 3.2, 1.85, .55, '#454b52');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) s += fy(2.05, 7.35 + k * .76, 8 + k * .76, .1 + r * .55, .45 + r * .55, 'x17-bay');
    for (let k = 0; k < 4; k++) { const [x, y] = P(7.7 + k * .76, 2.05, .78); s += `<ellipse class="x17-led" id="x17led${k}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3" ry="1.8"/>`; }
    s += text(9.9, .4, 1.1, 'ฐานข้อมูล results.db', 'x17-lb', -42) + text(9.9, .4, 1.1, 'เซิร์ฟเวอร์', 'x17-sb', -26);
    s += hl('x17hdb', r3(7.1, .1, 10.5, 2.15, 1.15));
    // our PC: monitor and keyboard on a desk
    s += cbox(11, 0, 0, 3, 2.2, .5, '#b89a72');
    s += cbox(11.3, .35, .5, 2.4, .2, 1.7, '#2a2e33') + fy(.55, 11.45, 13.55, .7, 2.05, 'x17-scr');
    for (let k = 0; k < 4; k++) s += line([11.6, .56, 1.9 - k * .3], [12.3 + (k % 2) * .7, .56, 1.9 - k * .3], 'x17-scrl');
    s += cbox(11.5, 1.1, .5, 2, .7, .08, '#d9dce0');
    s += text(12.5, 2.2, 0, 'เครื่องเรา (sqlite3)', 'x17-lb', 22);
    s += hl('x17hpc', r3(10.9, -.1, 14.1, 2.3, .6));
    for (let i = 0; i < 6; i++) s += `<circle class="x17-dot" id="x17d${i}" r="5"/>`;
    // flat code panel
    s += `<rect class="x17-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 36}" rx="6"/><text class="x17-pt" id="x17ct" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect id="x17chl" x="${CP.x + 4}" y="${CP.y + 30}" width="${CP.w - 8}" height="${CP.lh}" rx="3"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x17-cl" id="x17c${i}" x="${CP.x + 12}" y="${CP.y + 44 + i * CP.lh}"></text>`;
    // results table
    const TWs = TW.reduce((a, b) => a + b, 0);
    s += `<text class="x17-tt" x="${TX}" y="${TY - 8}">results</text>`;
    s += `<rect class="x17-tb" x="${TX}" y="${TY}" width="${TWs}" height="${RH}" style="fill:var(--bsoft)"/>`;
    ['serial', 'station', 'result', 'ts'].forEach((h, j) => { s += `<text class="x17-th" x="${TX + 6 + TW.slice(0, j).reduce((a, b) => a + b, 0)}" y="${TY + 17}">${h}</text>`; });
    RES.concat([X7]).forEach((r, i) => {
      s += `<g class="x17-row" id="x17r${i}" ${i === 7 ? 'style="opacity:0;transition:opacity .4s"' : ''}><rect x="${TX}" y="${TY + (i + 1) * RH}" width="${TWs}" height="${RH}"/>`;
      r.forEach((v, j) => { s += `<text class="${j === 2 ? v[0] : j === 3 ? 'x17-ts' : ''}" x="${TX + 6 + TW.slice(0, j).reduce((a, b) => a + b, 0)}" y="${TY + (i + 1) * RH + 17}">${E(v)}</text>`; });
      s += '</g>';
    });
    s += `<rect id="x17scan" x="${TX - 2}" y="${TY}" width="${TWs + 4}" height="${RH}" rx="3"/>`;
    // units table
    s += `<g id="x17units" style="opacity:0;transition:opacity .4s"><text class="x17-tt u" x="${UX}" y="${TY - 8}">units</text><rect class="x17-tb" x="${UX}" y="${TY}" width="${UW[0] + UW[1]}" height="${RH}" style="fill:#efe2ff"/>`;
    s += `<text class="x17-th u" x="${UX + 6}" y="${TY + 17}">serial</text><text class="x17-th u" x="${UX + 6 + UW[0]}" y="${TY + 17}">model</text>`;
    UNITS.forEach((u, i) => { s += `<g class="x17-row" id="x17u${i}"><rect x="${UX}" y="${TY + (i + 1) * RH}" width="${UW[0] + UW[1]}" height="${RH}"/><text x="${UX + 6}" y="${TY + (i + 1) * RH + 17}">${u[0]}</text><text x="${UX + 6 + UW[0]}" y="${TY + (i + 1) * RH + 17}">${u[1]}</text></g>`; });
    s += `</g><path id="x17jl"/>`;
    // WHERE counter
    s += `<g id="x17cnt" style="opacity:0"><text class="x17-k" id="x17k1" x="${TX}" y="${TY + 10 * RH + 18}"></text><text class="x17-k" id="x17k2" x="${TX + 220}" y="${TY + 10 * RH + 18}" style="fill:var(--g)"></text></g>`;
    // buckets for GROUP BY
    s += '<g id="x17bks" style="opacity:0">';
    BK.forEach((b, j) => { s += `<rect class="x17-bk ${j ? 'b' : 'a'}" x="${b.x}" y="${b.y}" width="258" height="92" rx="10"/><text class="x17-bl" id="x17bl${j}" x="${b.x + 12}" y="${b.y + 22}" style="fill:${j ? '#7a4fc0' : '#2f6fd8'}"></text><text class="x17-bn" id="x17bn${j}" x="${b.x + 12}" y="${b.y + 82}"></text>`; });
    s += '</g>';
    for (let i = 0; i < 8; i++) s += `<g class="x17-tile" id="x17tl${i}" style="opacity:0"><rect width="28" height="22" rx="4"/><text x="14" y="16" text-anchor="middle"></text></g>`;
    // first pass yield banner
    s += `<g id="x17fpy" style="opacity:0"><rect class="x17-fp" x="${TX}" y="${TY + 10 * RH + 2}" width="532" height="50" rx="6"/><text class="x17-fpt" id="x17fa" x="${TX + 12}" y="${TY + 10 * RH + 22}"></text><text class="x17-fpt" id="x17fb" x="${TX + 12}" y="${TY + 10 * RH + 43}" style="fill:var(--g)"></text></g>`;
    // output table
    s += `<text class="x17-tt" id="x17ot" x="${OX}" y="${OY - 10}">ผลลัพธ์</text><rect class="x17-tb" x="${OX}" y="${OY}" width="532" height="${ORH * 6 + 6}" rx="4"/>`;
    for (let j = 0; j < 4; j++) s += `<text class="x17-oh" id="x17oh${j}" x="${OX + 10}" y="${OY + 17}"></text>`;
    for (let i = 0; i < 5; i++) { s += `<rect class="x17-ob" id="x17ob${i}" x="${OX + 3}" y="${OY + (i + 1) * ORH}" width="526" height="${ORH - 2}"/>`; for (let j = 0; j < 4; j++) s += `<text class="x17-ov" id="x17o${i}${j}" x="${OX + 10}" y="${OY + (i + 1) * ORH + 17}"></text>`; }
    s += `<text class="x17-oe" id="x17oe" x="${OX + 10}" y="${OY + ORH + 20}"></text>`;
    for (let i = 0; i < 6; i++) s += `<g class="x17-fly" id="x17f${i}" style="opacity:0"><rect x="0" y="-15" width="210" height="22" rx="4"/><text x="8" y="1"></text></g>`;
    return s;
  },
  before(api, k) {
    setup(api, k);
    c0 = {where: 'FAIL'}; c1 = {grp: 'day', yInt: false}; c2 = {where: 'FAIL', x7: false}; c3 = {p: '2026-11-26', fpy: false};
    if (k === 0) api.cardB('แถวที่ผ่าน WHERE', 'ตัวอย่าง', api.logTable(['#', 'serial', 'station', 'result'], 'กด PLAY'));
    if (k === 1) api.cardB('คำนวณ yield', 'ตัวอย่างจากหน้า 17', api.logTable(['day', 'สูตร', 'ผล'], 'กด PLAY'));
    if (k === 2) api.cardB('ผลของ JOIN', 'ตัวอย่าง', api.logTable(['#', 'serial', 'result', 'model'], 'กด PLAY'));
    if (k === 3) api.cardB('ผลที่พิมพ์ออกมา', 'รันจริงกับตารางตัวอย่าง', api.logTable(['#', 'บรรทัด'], 'กด PLAY'));
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) {
    M.query = k > 0; M.rows = k === 0;
    await ambient(api);
    M.rows = M.query = false; frame(api, 0); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      const L = [
        a => { M.query = true; hp(a, ['x17hpc', 'x17hdb']); quiet(spin(a, 5000).then(() => { M.query = false; frame(a, 0); })); chipAt(a, 'pc', -40, -90, 'ประกอบ query แล้วส่งไปถามฐานข้อมูล'); },
        a => { cHi(a, 0, CP.n - 1); a.chip(CP.x + 200, CP.y - 4, 'SQL ในหน้าต่างนี้เปลี่ยนตามปุ่มที่กด'); },
        a => { a.chip(OX + 150, OY - 16, 'เงื่อนไขของกลุ่มใช้ HAVING ไม่ใช่ WHERE', 'may'); },
        a => { a.chip(OX + 150, OY - 16, 'yield ต้องคูณ 100.0 ก่อนหาร', 'may'); }];
      L[i]?.(api); return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'เขียน query เอง', run: 'โจทย์ใหม่',
    say: ['ห้องนี้ให้ลองประกอบ SQL เองทีละส่วน แล้วรันบนตารางตัวอย่างเจ็ดแถวของหน้านี้',
      'กดโจทย์ใหม่ แล้วเลือกว่าจะจัดกลุ่มตามอะไร จะนับค่าอะไร และจะกรองแถวด้วยเงื่อนไขไหน หน้าต่าง SQL ด้านล่างจะเขียนคำสั่งให้ดูตามปุ่มที่กด',
      'ลองใส่ COUNT ดอกจันมากกว่าสามไว้ใน WHERE ดูว่า SQLite ตอบกลับมาอย่างไร แล้วย้ายไปไว้ใน HAVING',
      'ถ้าเลือก yield ลองกดหารเลขเต็ม แล้วสังเกตว่าตัวเลขกลายเป็นศูนย์ เพราะไม่ได้คูณ 100.0 ก่อนหาร'],
    enter(api) {
      setup(api, 0); cSet(api, 'query.sql', ['-- กด โจทย์ใหม่ ก่อน']); outSet(api, 'ผลลัพธ์', [], []);
      LB = {task: -1, q: null, ran: false, ok: false, tries: 0, busy: false};
      api.cardB('ลำดับในคำสั่ง SELECT', 'จากหน้า 17', '<div class="mes"><table><tbody><tr><td>1</td><td><code>SELECT</code> เลือกคอลัมน์ หรือคำนวณ</td></tr><tr><td>2</td><td><code>FROM</code> / <code>JOIN</code> ตารางต้นทาง ต่อตาราง</td></tr><tr><td>3</td><td><code>WHERE</code> กรอง <b>แถว</b> ก่อนจัดกลุ่ม</td></tr><tr><td>4</td><td><code>GROUP BY</code> รวมแถวเป็นกลุ่ม</td></tr><tr><td>5</td><td><code>HAVING</code> กรอง <b>กลุ่ม</b></td></tr><tr><td>6</td><td><code>ORDER BY</code> เรียงผล <code>DESC</code> = มากไปน้อย</td></tr><tr><td>7</td><td><code>LIMIT</code> เอาแค่ n แถวแรก</td></tr></tbody></table></div>');
      api.A.onclick = null; labCard(api); api.side(labSide(api));
    },
    async go(api) {
      G.cu++; let t; do { t = Math.floor(Math.random() * TASK.length); } while (t === LB.task && TASK.length > 1);
      LB = {task: t, q: blankQ(), ran: false, ok: false, tries: 0, busy: false};
      setup(api, 0); outSet(api, 'ผลลัพธ์', [], []);
      cSet(api, 'query.sql (โจทย์: ' + TASK[t].t + ')', sqlOf(LB.q));
      labCard(api); api.side(labSide(api));
      M.rows = true; hp(api, ['x17hf1', 'x17hf2', 'x17hdb']);
      api.chip(TX, TY + 10 * RH + 18, 'โจทย์: ' + TASK[t].t);
      await spin(api, 2600);
      M.rows = false; frame(api, 0); hp(api, []);
    }
  }
});
}
