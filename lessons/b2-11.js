/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 11 รูปแบบ datalog และส่งผลเข้า MES
   Facts: TestBench/handbook/summary2/p11_datalog.py (long vs wide, ISO 8601 with offset and UTC, the page's rows with
   attempt 2 and ERROR, log_step with csv.DictWriter / 'a' / newline='', fields, MES traceability and interlock as a
   concept only).
   Real computation: wide -> long reshape and a groupby on it; time zone conversion and a merge that sorts text
   timestamps the way a script would; a CSV writer that quotes like Python's csv module next to a naive ','.join,
   read back by a CSV reader; an interlock rule run over a board's history. The lab writes the page's two attempts
   with the learner's settings and checks the file the way an analyst would. */
{
const NS = 'x211';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- CSV the way Python's csv module writes and reads it ---------- */
const csvField = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csvLine = a => a.map(csvField).join(',');
const joinLine = a => a.map(v => String(v ?? '')).join(',');
function csvRead(line) {   // one line -> fields, honouring quotes
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}

/* ---------- the page's example ---------- */
const FIELDS = ['ts_utc', 'serial', 'station', 'slot', 'sw_ver', 'limits_rev', 'attempt', 'step', 'value', 'low', 'high', 'unit', 'result', 'error'];
// rows from the page figure (ts written out in full; the page shortens it to fit)
const ROWS = [
  {ts: '2026-11-28T07:05:09.120+00:00', serial: 'SN0001', attempt: 1, step: 'VOUT_3V3', value: '3.452', unit: 'V', result: 'FAIL', error: ''},
  {ts: '2026-11-28T07:05:09.480+00:00', serial: 'SN0001', attempt: 1, step: 'IIN_12V', value: '', unit: 'A', result: 'ERROR', error: 'VisaIOError timeout'},
  {ts: '2026-11-28T07:09:41.010+00:00', serial: 'SN0001', attempt: 2, step: 'VOUT_3V3', value: '3.301', unit: 'V', result: 'PASS', error: ''},
  {ts: '2026-11-28T07:09:41.390+00:00', serial: 'SN0001', attempt: 2, step: 'IIN_12V', value: '0.84', unit: 'A', result: 'PASS', error: ''}];
const LIMV = {VOUT_3V3: [3.17, 3.43]};
const full = r => ({ts_utc: r.ts, serial: r.serial, station: 'FCT-01', slot: 1, sw_ver: '1.4.0', limits_rev: 'B', attempt: r.attempt, step: r.step, value: r.value, low: LIMV[r.step]?.[0] ?? '', high: LIMV[r.step]?.[1] ?? '', unit: r.unit, result: r.result, error: r.error});
const WIDE = [['SN0001', '3.302', '0.84'], ['SN0002', '3.296', '0.86']];
let ADD = {on: false, name: 'VOUT_1V8', v: ['1.801', '1.799'], u: 'V'};   // the new step is a sample

/* ---------- code shown in the scene (page box 5) ---------- */
const CODE = [
  "import csv",
  "from datetime import datetime, timezone",
  "from pathlib import Path",
  "",
  "FIELDS = ['ts_utc', 'serial', 'station', 'slot', 'sw_ver',",
  "          'limits_rev', 'attempt', 'step', 'value',",
  "          'low', 'high', 'unit', 'result', 'error']",
  "log = Path('datalog_ตัวอย่าง.csv')",
  "",
  "def log_step(row):",
  "    now = datetime.now(timezone.utc)",
  "    row['ts_utc'] = now.isoformat(timespec='milliseconds')",
  "    # ไม่มีไฟล์ หรือไฟล์ว่าง ก็ต้องเขียนหัวตาราง",
  "    new = not log.exists() or log.stat().st_size == 0",
  "    # 'a' = เปิดแบบต่อท้าย ไม่ทับของเดิม",
  "    with log.open('a', newline='', encoding='utf-8') as f:",
  "        w = csv.DictWriter(f, fieldnames=FIELDS)",
  "        if new:",
  "            w.writeheader()  # หัวตารางครั้งแรกครั้งเดียว",
  "        w.writerow(row)",
  "",
  "log_step(dict(serial='SN0001', station='FCT-01', slot=1,",
  "              sw_ver='1.4.0', limits_rev='B', attempt=1,",
  "              step='VOUT_3V3', value=3.302, low=3.17, high=3.43,",
  "              unit='V', result='PASS', error=''))",
  "# ค่าทุกช่องในตัวอย่างนี้สมมติขึ้น"];

/* ---------- flat dark panes ---------- */
const PN = {};
function hlLine(s) {
  let o = '', i = 0, buf = '';
  const flush = () => { if (buf) { o += esc(buf); buf = ''; } };
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') { let j = i + 1; while (j < s.length && s[j] !== c) j++; flush(); o += `<tspan class="${NS}-s">${esc(s.slice(i, j + 1))}</tspan>`; i = j + 1; continue; }
    if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) { flush(); o += `<tspan class="${NS}-c">${esc(s.slice(i))}</tspan>`; break; }
    buf += c; i++;
  }
  flush(); return o;
}
function lineHTML(L) {
  if (!L) return '';
  if (L.k === 'code') return `<tspan class="${NS}-ln">${String(L.n).padStart(2)}  </tspan>` + hlLine(L.t);
  if (L.k === 'cmd') return `<tspan class="${NS}-pr">&gt;&gt;&gt; </tspan>` + hlLine(L.t);
  return `<tspan class="${NS}-${L.k || 'o'}">${esc(L.t)}</tspan>`;
}
function paneSVG(key, x, y, w, h, title, lh = 18, fs = 13.5) {
  const n = Math.floor((h - 34) / lh); PN[key] = {x, y, w, h, lh, n, lines: [], off: 0, hi: -1, tok: 0, cw: fs * .6};
  let s = `<g class="${NS}-pane"><rect class="${NS}-pb" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><line class="${NS}-pl" x1="${x}" y1="${y + 25}" x2="${x + w}" y2="${y + 25}"/>`;
  s += ['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${x + 14 + i * 13}" cy="${y + 12.5}" r="4.2" style="fill:${c}"/>`).join('');
  s += `<text class="${NS}-pt" id="${NS}-${key}-t" x="${x + 58}" y="${y + 17}">${esc(title)}</text>`;
  s += `<rect class="${NS}-hi" id="${NS}-${key}-hi" x="${x + 4}" y="${y + 30}" width="${w - 8}" height="${lh}" rx="3" style="opacity:0"/>`;
  for (let i = 0; i < n; i++) s += `<text class="${NS}-tl" style="font-size:${fs}px" id="${NS}-${key}-${i}" x="${x + 12}" y="${y + 30 + lh * i + lh * .72}"></text>`;
  return s + '</g>';
}
function wrapL(p, lines) {
  const max = Math.floor((p.w - 22) / p.cw), out = [];
  lines.forEach(l => { const L = typeof l === 'string' ? {t: l} : l; if (L.k === 'code' || L.t.length <= max) { out.push(L); return; } for (let i = 0; i < L.t.length; i += max) out.push({...L, t: L.t.slice(i, i + max)}); });
  return out;
}
function paneDraw(api, key) { const p = PN[key]; for (let i = 0; i < p.n; i++) { const e = api.q(`#${NS}-${key}-${i}`); if (e) e.innerHTML = lineHTML(p.lines[p.off + i]); } }
function paneTitle(api, key, t) { const e = api.q(`#${NS}-${key}-t`); if (e) e.textContent = t; }
function paneSet(api, key, lines, off = 0) { const p = PN[key]; p.tok++; p.lines = wrapL(p, lines); p.off = off; paneDraw(api, key); paneHi(api, key, -1); }
function paneHi(api, key, i, moveMs = 320) {
  const p = PN[key], el = api.q(`#${NS}-${key}-hi`); if (!el) return;
  p.hi = i; if (i < 0) { el.style.opacity = 0; return; }
  if (i < p.off || i >= p.off + p.n) { p.off = Math.max(0, Math.min(i - 3, p.lines.length - p.n)); paneDraw(api, key); }
  const ty = p.y + 30 + (i - p.off) * p.lh, y0 = +el.getAttribute('y');
  el.style.opacity = 1;
  fire(api.tween(moveMs, e => el.setAttribute('y', (y0 + (ty - y0) * e).toFixed(1))));
}
const codeLines = () => CODE.map((t, i) => ({k: 'code', t, n: i + 1}));
async function panePrint(api, key, lines, gap = 90, tok0) {
  const p = PN[key], tok = tok0 ?? p.tok;
  for (const l of wrapL(p, lines)) { if (tok !== p.tok) return; p.lines.push(l); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n; paneDraw(api, key); await api.sleep(gap); }
}
async function paneType(api, key, L, ms = 22) {
  const p = PN[key], tok = ++p.tok, txt = L.t;
  p.lines.push({...L, t: ''}); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n;
  const at = p.lines.length - 1;
  for (let k = 0; k <= txt.length; k += 3) { if (tok !== p.tok) return; p.lines[at].t = txt.slice(0, k); paneDraw(api, key); await api.sleep(ms); }
  if (tok !== p.tok) return; p.lines[at].t = txt; paneDraw(api, key);
}

/* ---------- flat table (the datalog as a table) ---------- */
const TB = {x: 372, y: 316, w: 658, h: 286};
const RH = 25;
let TV = {cols: [], rows: [], title: '', hiCol: -1, note: ''};
function tvSet(cols, rows, title) { TV = {cols, rows: rows.map((c, i) => ({c, y: i, o: 1, cls: ''})), title, hiCol: -1, note: ''}; }
function tvDraw(api) {
  const g = api.q(`#${NS}-tbl`); if (!g) return;
  const x0 = TB.x + 12, xs = []; TV.cols.reduce((x, [, w], i) => (xs[i] = x, x + w), x0);
  const W = TV.cols.reduce((a, [, w]) => a + w, 0), hy = TB.y + 34;
  let s = `<text class="${NS}-ft" x="${TB.x + 12}" y="${TB.y + 20}">${esc(TV.title)}</text>`;
  s += `<rect class="${NS}-th" x="${x0}" y="${hy}" width="${W}" height="${RH}"/>` + TV.cols.map(([n, , c], i) => `<text class="${NS}-thx ${c || ''}" x="${xs[i] + 5}" y="${hy + 17}">${esc(n)}</text>`).join('');
  TV.rows.forEach(r => {
    if (r.o <= .01) return;
    const y = hy + RH + r.y * RH;
    s += `<g style="opacity:${r.o.toFixed(2)}" class="${NS}-tr ${r.cls}"><rect class="${NS}-trb" x="${x0}" y="${y.toFixed(1)}" width="${W}" height="${RH}"/>`;
    r.c.forEach((v, i) => { const t = v == null ? '' : String(v); const cls = t === 'FAIL' ? 'bad' : t === 'ERROR' ? 'err' : t === 'PASS' ? 'ok' : t === '(ว่าง)' || t === 'NaN' ? 'nan' : ''; s += `<text class="${NS}-td ${cls}" x="${xs[i] + 5}" y="${(y + 17).toFixed(1)}">${esc(t)}</text>`; });
    s += '</g>';
  });
  if (TV.hiCol >= 0 && TV.hiCol < TV.cols.length) s += `<rect class="${NS}-colhi" x="${xs[TV.hiCol]}" y="${hy}" width="${TV.cols[TV.hiCol][1]}" height="${RH * (1 + TV.rows.filter(r => r.o > .05).length)}" rx="3"/>`;
  if (TV.note) s += `<text class="${NS}-foot" x="${x0}" y="${TB.y + TB.h - 10}">${esc(TV.note)}</text>`;
  g.innerHTML = s;
}
function tvMove(api, to, ms = 800) {   // to: per-row {y, o}
  const from = TV.rows.map(r => ({y: r.y, o: r.o}));
  return api.tween(ms, e => { TV.rows.forEach((r, i) => { const t = to[i] || from[i]; r.y = from[i].y + (t.y - from[i].y) * e; r.o = from[i].o + (t.o - from[i].o) * e; }); tvDraw(api); });
}
const shortTs = t => '..' + t.slice(11);
const ROWCOLS = [['ts_utc', 168], ['serial', 60], ['att', 36], ['step', 80], ['value', 54], ['unit', 40], ['result', 58], ['error', 150]];
const rowCells = r => [shortTs(r.ts), r.serial, r.attempt, r.step, r.value, r.unit, r.result, r.error];

/* ---------- wide / long ---------- */
const wideCols = () => [['serial', 76], ['VOUT_3V3', 92], ['IIN_12V', 86], ...(ADD.on ? [[ADD.name, 92, 'new']] : []), ['...', 40]];
const wideRows = (old) => WIDE.map((r, i) => [...r, ...(ADD.on ? [old ? '(ว่าง)' : ADD.v[i]] : []), '']);
const longCols = [['serial', 76], ['step', 96], ['value', 70], ['unit', 50]];
function longRows() {
  const rows = []; WIDE.forEach((r, i) => { rows.push([r[0], 'VOUT_3V3', r[1], 'V'], [r[0], 'IIN_12V', r[2], 'A']); if (ADD.on) rows.push([r[0], ADD.name, ADD.v[i], ADD.u]); });
  return rows;
}
function groupMean(rows) {   // df.groupby('step')['value'].mean() on the long table
  const g = {}; rows.forEach(r => { (g[r[1]] = g[r[1]] || []).push(+r[2]); });
  const k = Object.keys(g).sort(), W = Math.max(4, ...k.map(x => x.length));
  const m = k.map(x => +(g[x].reduce((a, b) => a + b, 0) / g[x].length).toFixed(6));
  const dec = Math.max(1, ...m.map(v => (String(v).split('.')[1] || '').length));   // pandas prints one shared precision
  return ['step', ...k.map((x, i) => x.padEnd(W) + '    ' + m[i].toFixed(dec)), 'Name: value, dtype: float64'];
}

/* ---------- time ---------- */
const pad = n => String(n).padStart(2, '0');
function isoAt(ms, off) { const d = new Date(ms + off * 3600e3); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${off >= 0 ? '+' : '-'}${pad(Math.abs(off))}:00`; }
const naiveAt = (ms, off) => isoAt(ms, off).slice(0, 19).replace('T', ' ');
const T0 = Date.UTC(2026, 10, 28, 7, 5, 9);
// events from two stations (ตัวอย่าง). burn-in either writes local time without zone, or UTC with zone
const EV = [{st: 'FCT-01', sn: 'SN0001', ev: 'เริ่ม', t: T0}, {st: 'burn-in', sn: 'SN0001', ev: 'เข้าตู้', t: T0 + 15 * 60e3}, {st: 'FCT-01', sn: 'SN0002', ev: 'เริ่ม', t: T0 + 25 * 60e3}];
function mergeLines(fixed) {
  const rows = EV.map(e => ({...e, txt: e.st === 'burn-in' && !fixed ? naiveAt(e.t, 7) : isoAt(e.t, 0)}));
  const sorted = rows.slice().sort((a, b) => a.txt < b.txt ? -1 : a.txt > b.txt ? 1 : 0);
  const right = rows.slice().sort((a, b) => a.t - b.t);
  return [{t: '# วันเดียวกัน 2026-11-28 จึงแสดงแค่เวลา', k: 'c'}, ...sorted.map((r, i) => ({t: `${r.txt.slice(11).padEnd(14)} ${r.st.padEnd(7)} ${r.sn} ${r.ev}`, k: r === right[i] ? 'o' : 'err'}))];
}

/* ---------- interlock (concept) ---------- */
const FLOW = ['FCT-01', 'burn-in', 'final'];
const HIST = {SN0001: [['FCT-01', 'FAIL'], ['FCT-01', 'PASS']], SN0002: [['FCT-01', 'FAIL']], SN0003: []};
function interlock(sn, st) {
  const i = FLOW.indexOf(st); if (i <= 0) return {ok: true, why: 'สถานีแรก ไม่ต้องเช็กขั้นก่อน'};
  const prev = FLOW[i - 1], h = (HIST[sn] || []).filter(x => x[0] === prev), last = h[h.length - 1];
  if (!last) return {ok: false, why: `ไม่มีประวัติที่ ${prev} เลย (ข้ามขั้น)`};
  return last[1] === 'PASS' ? {ok: true, why: `ผลล่าสุดที่ ${prev} คือ PASS`} : {ok: false, why: `ผลล่าสุดที่ ${prev} คือ ${last[1]} ยังไม่ผ่าน`};
}

/* ---------- iso scene: FCT-01 with a scanner, burn-in, final and the MES server ---------- */
let I;
const SP = {fct: [0, 0], bi: [4.6, 0], fin: [8.8, 0], mes: [6.4, 6.4]};
const STC = {fct: [1.6, 1.4, 1.5], bi: [5.9, 1.3, 2.6], fin: [10, 1.2, 1.5], mes: [7.35, 7.35, 2.8]};
const netPath = k => { const [x, y] = SP[k]; return [[x + 1.4, y + 2.8, .05], [x + 1.4, 4.2, .05], [7.35, 4.2, .05], [7.35, 6.4, .05]]; };
function sceneSVG() {
  const {cbox, P, ic, fy, fx, top} = I, f = v => v.toFixed(1);
  let s = I.grid(-1, 12, -1, 9);
  for (const k of ['fct', 'bi', 'fin']) s += `<polyline class="${NS}-net" points="${netPath(k).map(p => P(...p).map(f).join(',')).join(' ')}"/>`;
  const sel = (k, a) => `<polygon class="${NS}-sel" id="${NS}-h${k}" points="${I.pts(a)}"/>`;
  // FCT-01 fixture with the board and its serial label
  let [x, y] = SP.fct;
  s += sel('fct', [[x - .3, y - .3, 0], [x + 3.5, y - .3, 0], [x + 3.5, y + 3.1, 0], [x - .3, y + 3.1, 0]]);
  s += cbox(x, y, 0, 3.2, 2.8, 1.1, '#5b636c') + cbox(x + .2, y + .2, 1.1, 2.8, 2.4, .2, '#2b2f34');
  s += `<g id="${NS}-board">` + cbox(x + .5, y + .45, 1.3, 2.2, 1.8, .08, '#1f6b3a') + ic(x + 1.1, y + .8, .8, .8, '', {z: 1.38, pins: 4, H: .2}) + top(1.39, x + 1.95, x + 2.55, y + 1.65, y + 2.05, `${NS}-lbl`) + '</g>';
  s += `<line class="${NS}-beam" id="${NS}-beam" x1="0" y1="0" x2="0" y2="0" style="opacity:0"/>`;
  // hand scanner on a stand next to the fixture
  s += cbox(x + 2.9, y + 2.9, 0, .5, .5, 1.6, '#30353b') + cbox(x + 2.75, y + 2.75, 1.6, .8, .6, .35, '#f0b429');
  // burn-in chamber
  [x, y] = SP.bi;
  s += sel('bi', [[x - .3, y - .3, 0], [x + 2.9, y - .3, 0], [x + 2.9, y + 2.9, 0], [x - .3, y + 2.9, 0]]);
  s += cbox(x, y, 0, 2.6, 2.6, 2.6, '#d5d8dc') + fy(y + 2.6, x + .3, x + 2.3, .7, 2.2, `${NS}-win`) + fx(x + 2.6, y + .4, y + 1.2, 1.9, 2.3, `${NS}-pnl`);
  // final test station
  [x, y] = SP.fin;
  s += sel('fin', [[x - .3, y - .3, 0], [x + 2.7, y - .3, 0], [x + 2.7, y + 2.7, 0], [x - .3, y + 2.7, 0]]);
  s += cbox(x, y, 0, 2.4, 2.4, 1.0, '#5b636c') + cbox(x + .3, y + .3, 1.0, 1.8, 1.8, .55, '#3b4148');
  // MES server (concept)
  [x, y] = SP.mes;
  s += sel('mes', [[x - .3, y - .3, 0], [x + 2.2, y - .3, 0], [x + 2.2, y + 2.2, 0], [x - .3, y + 2.2, 0]]);
  s += cbox(x, y, 0, 1.9, 1.9, 2.8, '#2a2e33');
  for (let r = 0; r < 5; r++) { s += fy(y + 1.9, x + .15, x + 1.75, .3 + r * .5, .6 + r * .5, `${NS}-ru`); const [lx, ly] = P(x + 1.5, y + 1.9, .45 + r * .5); s += `<circle class="${NS}-led" id="${NS}-led${r}" cx="${f(lx)}" cy="${f(ly)}" r="2.6"/>`; }
  const lab = (k, t, dz, dx = 0, cls = 'nm') => { const [a, b] = P(...STC[k]); return `<text class="${cls}" x="${f(a + dx)}" y="${f(b - dz)}" text-anchor="middle">${t}</text>`; };
  s += lab('fct', 'FCT-01', 32) + lab('bi', 'burn-in', 52) + lab('fin', 'final', 30) + lab('mes', 'MES', 12, -62) + lab('mes', '(แนวคิด)', -4, -62, 'sb');
  for (let k = 0; k < 6; k++) s += `<circle class="${NS}-pk" id="${NS}-pk${k}" r="6" style="opacity:0"/>`;
  s += `<g id="${NS}-tok" style="opacity:0">${cbox(-.45, -.35, 0, .9, .7, .1, '#1f6b3a')}</g>`;
  return s;
}
function hl(api, ks) { ['fct', 'bi', 'fin', 'mes'].forEach(k => api.q(`#${NS}-h${k}`)?.classList.toggle('on', ks.includes(k))); }
let pkN = 0;
async function packet(api, k, back, cls) {
  const e = api.q(`#${NS}-pk${pkN++ % 6}`); if (!e) return;
  const pts = netPath(k).map(p => I.P(...p)); if (back) pts.reverse();
  e.setAttribute('class', `${NS}-pk ${cls || ''}`); e.style.opacity = 1;
  await api.along(e, pts, 900, true); e.style.opacity = 0;
}
async function scan(api) {
  const b = api.q(`#${NS}-beam`); if (!b) return;
  const [sx, sy] = I.P(SP.fct[0] + 3.15, SP.fct[1] + 3.05, 1.75), a = I.P(SP.fct[0] + 1.95, SP.fct[1] + 1.85, 1.4), c = I.P(SP.fct[0] + 2.55, SP.fct[1] + 1.85, 1.4);
  b.setAttribute('x1', sx.toFixed(1)); b.setAttribute('y1', sy.toFixed(1)); b.style.opacity = 1;
  await api.tween(900, e => { const t = (Math.sin(e * Math.PI * 3) + 1) / 2; b.setAttribute('x2', (a[0] + (c[0] - a[0]) * t).toFixed(1)); b.setAttribute('y2', (a[1] + (c[1] - a[1]) * t).toFixed(1)); });
  b.style.opacity = 0;
}
async function boardTo(api, from, to, ms = 1400) {
  const t = api.q(`#${NS}-tok`); if (!t) return; t.style.opacity = 1;
  const p0 = I.P(...STC[from].slice(0, 2), 1.4), p1 = I.P(STC[from][0], 3.6, .2), p2 = I.P(STC[to][0], 3.6, .2), p3 = I.P(...STC[to].slice(0, 2), to === 'bi' ? .8 : 1.6);
  const o = I.P(0, 0, 0);
  await api.along(t, [p0, p1, p2, p3].map(p => [p[0] - o[0], p[1] - o[1]]), ms);
}

/* ---------- ambient motion ---------- */
const AM = {t: 0, net: false};
function frame(api, dt) {
  AM.t += dt;
  for (let r = 0; r < 5; r++) { const e = api.q(`#${NS}-led${r}`); if (e) e.style.opacity = (.3 + .7 * Math.abs(Math.sin(AM.t / (240 + r * 70) + r))).toFixed(2); }
  const h = api.q(`#${NS}-code-hi`); if (h) h.style.fillOpacity = (.55 + .45 * Math.abs(Math.sin(AM.t / 500))).toFixed(2);
  const w = api.q(`.${NS}-win`); if (w) w.style.fillOpacity = (.55 + .3 * Math.abs(Math.sin(AM.t / 900))).toFixed(2);
}
async function ambient(api) {
  do {
    let last = 0;
    const p = AM.net ? packet(api, ['fct', 'bi', 'fin'][Math.floor(AM.t / 1600) % 3], Math.floor(AM.t / 4800) % 2 === 1).catch(() => {}) : null;
    await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; frame(api, d); });
    if (p) await p;
  } while (talking());
}

/* ---------- step states ---------- */
const G = {cu: 0};
function setStep(api, k) {
  ADD.on = false; AM.net = false; hl(api, []);
  const t = api.q(`#${NS}-tok`); if (t) t.style.opacity = 0;
  if (k === 0) {
    paneTitle(api, 'code', 'datalog แบบกว้าง (ตัวอย่าง)'); paneSet(api, 'code', [{t: 'serial,VOUT_3V3,IIN_12V', k: 'h'}, ...WIDE.map(r => r.join(','))]);
    tvSet(wideCols(), wideRows(), 'แบบกว้าง: บอร์ดละแถว'); paneTitle(api, 'out', 'ผลที่จอ'); paneSet(api, 'out', []);
  }
  if (k === 1) {
    paneTitle(api, 'code', 'python'); paneSet(api, 'code', [{t: 'from datetime import datetime, timezone', k: 'cmd'}]);
    paneTitle(api, 'out', 'รวม log สองสถานี'); paneSet(api, 'out', []);
    tvSet([['เวลาที่เขียน', 250], ['บอกเขตเวลา', 110], ['คือเวลา UTC', 140]], [], 'เวลาแบบต่าง ๆ (ตัวอย่าง)');
  }
  if (k === 2) {
    paneTitle(api, 'code', 'log_step.py'); paneSet(api, 'code', codeLines());
    paneTitle(api, 'out', 'datalog_ตัวอย่าง.csv'); paneSet(api, 'out', []);
    tvSet(ROWCOLS, [], 'datalog (แสดง 8 จาก 14 ช่อง)');
  }
  if (k === 3) {
    AM.net = true;
    paneTitle(api, 'code', 'สถานีคุยกับ MES (แนวคิดเท่านั้น)'); paneSet(api, 'code', []);
    paneTitle(api, 'out', 'ค้นด้วยซีเรียล SN0001'); paneSet(api, 'out', []);
    tvSet([['station', 90], ['serial', 70], ['attempt', 70], ['result', 70], ['ts_utc', 250]], [], 'ประวัติของ SN0001 (ตัวอย่าง)');
  }
  tvDraw(api);
}
const TRACE = [['FCT-01', 'SN0001', 1, 'FAIL', '2026-11-28T07:05:09+00:00'], ['FCT-01', 'SN0001', 2, 'PASS', '2026-11-28T07:09:41+00:00'], ['burn-in', 'SN0001', 1, 'PASS', '2026-11-28T15:20:00+00:00'], ['final', 'SN0001', 1, 'PASS', '2026-11-28T16:02:30+00:00']];

/* ---------- cards ---------- */
function card0(api) {
  const lr = longRows();
  api.cardA('เพิ่ม step ใหม่แล้วดูทั้งสองแบบ', `step ใหม่ ${ADD.name} เป็นตัวอย่าง`, `<div class="defs"><button data-add="1" aria-pressed="${ADD.on}">${ADD.on ? 'เอา step ใหม่ออก' : 'เพิ่ม step ' + ADD.name}</button><button data-v="w">ดูแบบกว้าง</button><button data-v="l">ดูแบบยาว</button></div>
   <div class="${NS}-two"><div><b>แบบกว้าง</b><pre class="${NS}-pre">${esc(['serial,VOUT_3V3,IIN_12V' + (ADD.on ? ',' + ADD.name : ''), ...WIDE.map((r, i) => r.join(',') + (ADD.on ? ',' + ADD.v[i] : ''))].join('\n'))}</pre><p class="defnote">${ADD.on ? api.res('หัวตารางเปลี่ยน', 'bad') + ' ไฟล์เก่ามี 3 คอลัมน์ ไฟล์ใหม่มี 4 โค้ดเดิมที่อ่านตามตำแหน่งคอลัมน์จะอ่านผิด' : 'บอร์ดละแถว step เป็นคอลัมน์'}</p></div>
   <div><b>แบบยาว</b><pre class="${NS}-pre">${esc(['serial,step,value,unit', ...lr.map(r => r.join(','))].join('\n'))}</pre><p class="defnote">${lr.length} แถว = บอร์ด ${WIDE.length} ตัว × ${ADD.on ? 3 : 2} step ${ADD.on ? api.res('หัวตารางเหมือนเดิม', 'ok') : ''}</p></div></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.add) { ADD.on = !ADD.on; card0(api); }
    if (b.dataset.v === 'w' || b.dataset.add) { if (b.dataset.v === 'w' || TV.title.startsWith('แบบกว้าง')) { tvSet(wideCols(), wideRows(), 'แบบกว้าง: บอร์ดละแถว'); if (ADD.on) TV.cols[3][2] = 'new'; tvDraw(api); } }
    if (b.dataset.v === 'l' || (b.dataset.add && TV.title.startsWith('แบบยาว'))) { tvSet(longCols, longRows(), 'แบบยาว: step ละแถว'); tvDraw(api); }
    paneSet(api, 'out', [{t: "df.groupby('step')['value'].mean()", k: 'cmd'}, ...groupMean(longRows())]);
  };
}
const C1 = {h: 14, m: 5, s: 9};
function card1(api) {
  const ms = Date.UTC(2026, 10, 28, C1.h, C1.m, C1.s) - 7 * 3600e3;
  api.cardA('แปลงเวลาไทยเป็น UTC', 'ตั้งเวลาที่นาฬิกาไลน์', `<div class="${NS}-row">เวลาไทย 28 พ.ย. 2026 <input id="${NS}-h" type="number" min="0" max="23" value="${C1.h}">:<input id="${NS}-m" type="number" min="0" max="59" value="${C1.m}">:<input id="${NS}-s" type="number" min="0" max="59" value="${C1.s}"></div>
   <pre class="${NS}-pre">ไม่บอกเขต   ${naiveAt(ms, 7)}   ← เวลาไหน?\nเวลาไทย     ${isoAt(ms, 7)}\nUTC         ${isoAt(ms, 0)}</pre>
   <p class="defnote">สองบรรทัดล่างคือเวลาเดียวกัน +07:00 แปลว่าเร็วกว่า UTC เจ็ดชั่วโมง ${C1.h < 7 ? 'ตอนนี้เวลาไทยยังไม่ถึงเจ็ดโมง วันที่ใน UTC จึงย้อนไปเป็นวันก่อนหน้า' : ''}</p>
   <div class="defs" style="padding-top:0"><button data-mg="0">รวม log แบบ burn-in ไม่บอกเขต</button><button data-mg="1">รวม log แบบ UTC ทุกสถานี</button></div>`);
  api.A.onchange = e => { const m = {[NS + '-h']: ['h', 23], [NS + '-m']: ['m', 59], [NS + '-s']: ['s', 59]}[e.target.id]; if (!m) return; C1[m[0]] = Math.max(0, Math.min(m[1], Math.round(+e.target.value || 0))); card1(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-mg]'); if (!b) return; const fixed = b.dataset.mg === '1'; paneSet(api, 'out', [{t: fixed ? '# ทุกสถานีเก็บ UTC: เรียงถูก' : '# burn-in เก็บเวลาไทยไม่บอกเขต', k: 'c'}, ...mergeLines(fixed)]); };
}
const C2 = {err: 'VisaIOError timeout, retry', how: 'csv'};
function card2(api) {
  const row = full({...ROWS[1], error: C2.err}), vals = FIELDS.map(f => row[f]), line = C2.how === 'csv' ? csvLine(vals) : joinLine(vals), back = csvRead(line);
  const ok = back.length === FIELDS.length;
  api.cardA('เขียนแถวที่มีข้อความ error', 'ข้อความเป็นตัวอย่าง แก้ได้', `<div class="${NS}-row">error <input id="${NS}-err" type="text" value="${esc(C2.err)}" style="flex:1;min-width:180px;width:auto"></div>
   <div class="defs" style="padding-top:4px"><button data-how="csv" aria-pressed="${C2.how === 'csv'}">csv.DictWriter</button><button data-how="join" aria-pressed="${C2.how === 'join'}">','.join(...) เอง</button></div>
   <pre class="${NS}-pre">${esc(line)}</pre>
   <p class="defnote">อ่านกลับได้ ${back.length} ช่อง จากที่ควรเป็น ${FIELDS.length} ช่อง ${ok ? api.res('ตรง', 'ok') : api.res('คอลัมน์เลื่อน', 'bad') + ' ช่อง error ถูกแยกเป็นสองช่อง คนอ่านไฟล์จะได้ข้อมูลผิดที่'}${C2.how === 'csv' && /[,"]/.test(C2.err) ? ' โมดูล csv ใส่เครื่องหมายคำพูดครอบช่องที่มีลูกน้ำให้เอง' : ''}</p>`);
  api.A.onchange = e => { if (e.target.id !== NS + '-err') return; C2.err = e.target.value.slice(0, 60); card2(api); show2(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-how]'); if (!b) return; C2.how = b.dataset.how; card2(api); show2(api); };
}
function show2(api) {
  const row = full({...ROWS[1], error: C2.err}), vals = FIELDS.map(f => row[f]), line = C2.how === 'csv' ? csvLine(vals) : joinLine(vals), back = csvRead(line);
  paneTitle(api, 'out', 'datalog_ตัวอย่าง.csv'); paneSet(api, 'out', [{t: line, k: back.length === FIELDS.length ? 'o' : 'err'}, {t: `# อ่านกลับได้ ${back.length} ช่อง`, k: 'c'}, {t: `# error = ${back[13] ?? ''}`, k: 'c'}]);
}
const C3 = {sn: 'SN0002', st: 'burn-in'};
function card3(api) {
  const r = interlock(C3.sn, C3.st), h = HIST[C3.sn];
  api.cardA('interlock แบบแนวคิด', 'กฎสมมติ ไม่ใช่กฎจริงของโรงงาน', `<div class="defs">${Object.keys(HIST).map(s => `<button data-sn="${s}" aria-pressed="${C3.sn === s}">${s}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${FLOW.map(s => `<button data-st="${s}" aria-pressed="${C3.st === s}">เข้า ${s}</button>`).join('')}</div>
   <pre class="${NS}-pre">ประวัติ ${C3.sn}: ${h.length ? h.map(x => `${x[0]} ${x[1]}`).join(', ') : 'ยังไม่มี'}\nสถานีถาม MES: ${C3.sn} เข้า ${C3.st} ได้ไหม\nMES ตอบ: ${r.ok ? 'ได้' : 'ไม่ได้'}</pre>
   <p class="defnote">${api.res(r.ok ? 'ได้' : 'ถูกกันไว้', r.ok ? 'ok' : 'bad')} ${r.why} กฎในการ์ดนี้สมมติว่าต้องผ่านสถานีก่อนหน้าก่อน ระบบจริงของโรงงานตั้งอย่างไร ถามพี่ที่หน้างาน</p>`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sn) C3.sn = b.dataset.sn; else if (b.dataset.st) C3.st = b.dataset.st; else return; card3(api); show3(api); };
}
function show3(api) {
  const r = interlock(C3.sn, C3.st), k = {'FCT-01': 'fct', 'burn-in': 'bi', final: 'fin'}[C3.st];
  hl(api, [k, 'mes']); paneSet(api, 'code', [{t: `${C3.st} -> MES : ${C3.sn} ผ่านขั้นก่อนหรือยัง`, k: 'q'}]);
  fire((async () => { const t = PN.code.tok; await packet(api, k, false, 'q'); await packet(api, k, true, r.ok ? 'ok' : 'bad'); await panePrint(api, 'code', [{t: `MES -> ${C3.st} : ${r.ok ? 'ได้' : 'ไม่ได้'} (${r.why})`, k: r.ok ? 'okk' : 'err'}], 90, t); })());
}
const CARDS = [card0, card1, card2, card3];
function cardB(api, k) {
  const kv = [
    [['รูปแบบที่ใช้', 'แบบยาว หนึ่ง step หนึ่งแถว'], ['ทุกแถวมี', 'ซีเรียล step ค่า หน่วย และผล']],
    [['เก็บเวลา', 'ISO 8601 พร้อมเขตเวลา'], ['ทุกสถานี', 'เก็บเป็น UTC']],
    [['serial', 'ผูกผลกับบอร์ดตัวนั้น'], ['station slot', 'แยกว่าสถานีหรือช่องไหนเสีย'], ['sw_ver limits_rev', 'รู้ว่าโปรแกรมและเกณฑ์ฉบับไหนตัดสิน (หน้า 10)'], ['attempt', 'แยกรอบแรกกับ retest'], ['value low high unit', 'ตัวเลขดิบพร้อมหน่วย คำนวณ Cpk ได้ (หน้า 02)'], ['result error', 'PASS FAIL ERROR และข้อความ error']],
    [['ก่อนเริ่มทุกสถานี', 'สแกนซีเรียล'], ['ค้นด้วยซีเรียล', 'เห็นประวัติทั้งชีวิตของบอร์ด'], ['ระบบจริง', 'ถามพี่ที่หน้างาน']]][k];
  api.cardB(k === 2 ? 'ช่องที่ควรมี' : 'จำไว้', k === 2 ? 'จากในหน้า' : '', `<div class="kv" style="padding:4px 16px 12px">${kv.map(([a, b]) => `<div>${a}</div><div>${b}</div>`).join('')}</div>`);
}

/* ---------- cues ---------- */
const CH = [10, 300];
const tmRows = () => [[naiveAt(T0, 7), 'ไม่บอก', '?'], [isoAt(T0, 0), '+00:00', isoAt(T0, 0).slice(11, 19)], [isoAt(T0, 7), '+07:00', isoAt(T0, 0).slice(11, 19)]];
const CUE = [
  [ // 0 long vs wide
    a => { hl(a, ['fct']); a.chip(...CH, 'datalog: เก็บผลทดสอบทุกครั้ง'); fire(scan(a)); },
    a => { ADD.on = false; tvSet(wideCols(), wideRows(), 'แบบกว้าง: บอร์ดละแถว'); TV.hiCol = 1; tvDraw(a); paneHi(a, 'code', 0); a.chip(...CH, 'แบบกว้าง: บอร์ดละแถว step เป็นคอลัมน์'); fire((async () => { await a.sleep(900); TV.hiCol = 2; tvDraw(a); })()); },
    a => { ADD.on = true; tvSet(wideCols(), wideRows(true), 'แบบกว้าง: ไฟล์เก่า vs หัวตารางใหม่'); TV.hiCol = 3; tvDraw(a); paneSet(a, 'code', [{t: 'serial,VOUT_3V3,IIN_12V', k: 'h'}, ...WIDE.map(r => r.join(',')), {t: '', k: 'o'}, {t: `serial,VOUT_3V3,IIN_12V,${ADD.name}   # หัวตารางใหม่`, k: 'err'}]); a.chip(...CH, 'เพิ่ม step = เพิ่มคอลัมน์ ไฟล์เก่าไม่ตรง', 'bad'); },
    a => { ADD.on = false; const wr = WIDE.length; tvSet(longCols, longRows(), 'แบบยาว: step ละแถว'); TV.rows.forEach((r, i) => { r.y = Math.floor(i / 2); r.o = 0; }); tvDraw(a); paneTitle(a, 'code', 'datalog แบบยาว (ตัวอย่าง)'); paneSet(a, 'code', [{t: 'serial,step,value,unit', k: 'h'}, ...longRows().map(r => r.join(','))]); fire(tvMove(a, TV.rows.map((r, i) => ({y: i, o: 1})), 1400)); a.chip(...CH, `แบบยาว: ${wr} บอร์ด × 2 step = ${wr * 2} แถว`); },
    a => { ADD.on = true; tvSet(longCols, longRows(), 'แบบยาว: เพิ่ม step = เพิ่มแถว'); TV.rows.forEach((r, i) => { if (r.c[1] === ADD.name) { r.o = 0; r.cls = 'new'; } }); tvDraw(a); fire(tvMove(a, TV.rows.map(r => ({y: r.y, o: 1})), 1200)); paneSet(a, 'code', [{t: 'serial,step,value,unit   # หัวตารางเหมือนเดิม', k: 'h'}, ...longRows().map(r => ({t: r.join(','), k: r[1] === ADD.name ? 'okk' : 'o'}))]); a.chip(...CH, 'แบบยาว: หัวตารางเหมือนเดิม โค้ดเดิมอ่านได้'); },
    a => { paneSet(a, 'out', []); fire(panePrint(a, 'out', [{t: "df.groupby('step')['value'].mean()", k: 'cmd'}, ...groupMean(longRows())], 160)); a.chip(...CH, "แบบยาว groupby ตาม step ได้เลย (หน้า 01)"); TV.hiCol = 1; tvDraw(a); },
    a => { TV.hiCol = 3; tvDraw(a); paneSet(a, 'out', [{t: '3300      # mV หรือ V?', k: 'err'}, {t: '"3.3V"    # เป็นข้อความ คำนวณไม่ได้', k: 'err'}, {t: '3.302,V   # ตัวเลขล้วน หน่วยแยกช่อง', k: 'okk'}]); a.chip(...CH, 'ค่าเป็นตัวเลขล้วน หน่วยแยกอีกช่อง'); }
  ],
  [ // 1 time zone
    a => { hl(a, ['fct', 'bi']); a.chip(...CH, 'ทุกแถวต้องมีเวลา และต้องบอกเขตเวลา'); AM.net = true; },
    a => { AM.net = false; TV.rows = []; tvSet(TV.cols, [tmRows()[0]], 'เวลาแบบต่าง ๆ (ตัวอย่าง)'); TV.rows[0].cls = 'badrow'; TV.rows[0].o = 0; tvDraw(a); fire(tvMove(a, [{y: 0, o: 1}], 700)); a.chip(...CH, 'ไม่มีเขตเวลา: เวลาไทยหรือ UTC?', 'bad'); },
    a => { tvSet(TV.cols, tmRows(), 'เวลาแบบต่าง ๆ (ตัวอย่าง)'); TV.rows[0].cls = 'badrow'; TV.rows[1].o = 0; TV.rows[2].o = 0; TV.hiCol = 1; tvDraw(a); fire(tvMove(a, [{y: 0, o: 1}, {y: 1, o: 1}, {y: 2, o: 1}], 1000)); a.chip(...CH, 'ISO 8601: T คั่น และต่อท้ายด้วยเขตเวลา'); },
    a => { TV.hiCol = 2; tvDraw(a); a.chip(...CH, '07:05:09+00:00 กับ 14:05:09+07:00 คือเวลาเดียวกัน'); fire(timeline(a)); },
    a => { TV.hiCol = -1; tvDraw(a); fire((async () => { await paneType(a, 'code', {t: 'datetime.now(timezone.utc).isoformat()', k: 'cmd'}); await a.sleep(300); await panePrint(a, 'code', [{t: `'${isoAt(T0, 0).slice(0, 19)}.120345+00:00'   # ตัวอย่าง`, k: 's'}, {t: "now.isoformat(timespec='milliseconds')   # แบบในโค้ดหน้านี้", k: 'cmd'}, {t: `'${isoAt(T0, 0).slice(0, 19)}.120+00:00'`, k: 's'}], 400); })()); a.chip(...CH, 'datetime.now(timezone.utc).isoformat()'); },
    a => { hl(a, ['fct', 'bi']); paneSet(a, 'out', [{t: '# burn-in เก็บเวลาไทยไม่บอกเขต แล้วเรียงตามข้อความ', k: 'c'}]); fire(panePrint(a, 'out', mergeLines(false), 400)); a.chip(...CH, 'รวมสองสถานี: ลำดับเหตุการณ์ผิด', 'bad'); fire(packet(a, 'bi', false, 'bad')); },
    a => { paneSet(a, 'out', [{t: '# ทุกสถานีเก็บ UTC พร้อมเขตเวลา', k: 'c'}]); fire(panePrint(a, 'out', mergeLines(true), 400)); a.chip(...CH, 'ทุกสถานีเก็บ UTC: เรียงรวมกันถูก'); fire(packet(a, 'fct', false, 'ok')); }
  ],
  [ // 2 log_step and rows
    a => { paneHi(a, 'code', 4); fire((async () => { await a.sleep(500); paneHi(a, 'code', 5); await a.sleep(500); paneHi(a, 'code', 6); })()); a.chip(...CH, 'FIELDS: ชื่อช่องและลำดับ 14 ช่อง'); },
    a => { paneHi(a, 'code', 10); fire((async () => { await a.sleep(900); paneHi(a, 'code', 11); })()); a.chip(...CH, 'ts_utc: เวลา UTC ถึงมิลลิวินาที'); },
    a => { paneHi(a, 'code', 13); paneSet(a, 'out', []); fire((async () => { await a.sleep(1000); paneHi(a, 'code', 18); await panePrint(a, 'out', [{t: FIELDS.join(','), k: 'h'}]); })()); a.chip(...CH, 'ไฟล์ใหม่หรือว่าง: เขียนหัวตารางครั้งเดียว'); },
    a => { paneHi(a, 'code', 15); a.chip(...CH, "'a' = ต่อท้าย ไม่ทับของเดิม   newline=''"); if (!PN.out.lines.length) paneSet(a, 'out', [{t: FIELDS.join(','), k: 'h'}]); },
    a => { hl(a, ['fct']); paneHi(a, 'code', 19); fire(writeRow(a, 0)); a.chip(...CH, 'รอบแรก VOUT 3.452 เกิน 3.43 = FAIL', 'bad'); },
    a => { fire(writeRow(a, 1)); a.chip(...CH, 'อ่านกระแสไม่ได้ = ERROR ไม่ใช่ FAIL', 'may'); },
    a => { fire((async () => { await writeRow(a, 2); await writeRow(a, 3); })()); a.chip(...CH, 'retest: เพิ่มแถว attempt 2 ไม่ลบแถวเดิม'); },
    a => { hl(a, []); fire((async () => { const t = PN.out.tok + 1; paneSet(a, 'out', []); const row = full({...ROWS[1], error: 'VisaIOError timeout, retry'}), v = FIELDS.map(f => row[f]); await panePrint(a, 'out', [{t: "# ','.join() เอง (error มีลูกน้ำ ตัวอย่าง)", k: 'c'}, {t: joinLine(v), k: 'err'}, {t: `# อ่านกลับได้ ${csvRead(joinLine(v)).length} ช่อง`, k: 'c'}, {t: '# csv.DictWriter', k: 'c'}, {t: csvLine(v), k: 'okk'}, {t: `# อ่านกลับได้ ${csvRead(csvLine(v)).length} ช่อง`, k: 'c'}], 450, t); })()); a.chip(...CH, 'ข้อความมีลูกน้ำ: ใช้โมดูล csv อย่าต่อสตริงเอง', 'bad'); }
  ],
  [ // 3 MES
    a => { hl(a, ['mes']); AM.net = true; a.chip(...CH, 'MES: แนวคิดเท่านั้น ระบบจริงถามพี่', 'may'); },
    a => { hl(a, ['fct']); AM.net = false; fire((async () => { await scan(a); await scan(a); })()); paneSet(a, 'code', [{t: 'FCT-01: สแกนซีเรียล SN0001', k: 'q'}]); a.chip(...CH, 'ก่อนเริ่มทุกสถานี: สแกนซีเรียล'); },
    a => { hl(a, ['fct', 'mes']); fire(panePrint(a, 'code', [{t: 'FCT-01 -> MES : SN0001 ผ่านขั้นก่อนหรือยัง', k: 'q'}])); fire(packet(a, 'fct', false, 'q')); a.chip(...CH, '1 ถาม MES: ผ่านขั้นก่อนหรือยัง'); },
    a => { fire(panePrint(a, 'code', [{t: 'MES -> FCT-01 : ได้', k: 'okk'}, {t: 'burn-in -> MES : SN0002 ผ่านขั้นก่อนหรือยัง', k: 'q'}, {t: 'MES -> burn-in : ไม่ได้ (FCT ยังไม่ผ่าน)', k: 'err'}], 700)); fire((async () => { await packet(a, 'fct', true, 'ok'); hl(a, ['bi', 'mes']); await packet(a, 'bi', false, 'q'); await packet(a, 'bi', true, 'bad'); })()); a.chip(...CH, '2 ตอบได้ หรือไม่ได้ (interlock)', 'may'); },
    a => { hl(a, ['fct', 'mes']); fire(panePrint(a, 'code', [{t: 'FCT-01 -> MES : ส่งผล SN0001 (ทุกแถวผูกกับซีเรียล)', k: 'okk'}])); fire((async () => { for (let r = 0; r < 3; r++) await packet(a, 'fct', false, 'ok'); })()); a.chip(...CH, '3 ทดสอบเสร็จ ส่งผล'); TV.rows = []; tvSet(TV.cols, TRACE.slice(0, 2), TV.title); tvDraw(a); },
    a => { hl(a, ['bi', 'fin']); fire((async () => { await boardTo(a, 'fct', 'bi'); tvSet(TV.cols, TRACE.slice(0, 3), TV.title); tvDraw(a); await packet(a, 'bi', false, 'ok'); await boardTo(a, 'bi', 'fin'); tvSet(TV.cols, TRACE, TV.title); tvDraw(a); await packet(a, 'fin', false, 'ok'); })()); a.chip(...CH, 'burn-in และ final ทำแบบเดียวกัน'); },
    a => { hl(a, ['mes']); tvSet(TV.cols, TRACE, TV.title); TV.hiCol = 1; tvDraw(a); paneSet(a, 'out', []); fire(panePrint(a, 'out', TRACE.map(r => `${r[0].padEnd(7)} att ${r[2]} ${r[3]}  ${r[4].slice(11, 19)}`), 300)); a.chip(...CH, 'ค้นด้วยซีเรียลเดียว เห็นประวัติทั้งชีวิต'); },
    a => { TV.hiCol = 3; tvDraw(a); a.chip(...CH, 'datalog คือหลักฐาน ห้ามแก้เอง', 'bad'); }
  ]
];
async function writeRow(api, i) {
  const r = ROWS[i], c = G.cu;
  hl(api, ['fct']); api.q(`#${NS}-tok`).style.opacity = 0;
  const line = csvLine(FIELDS.map(f => full(r)[f]));
  if (!PN.out.lines.length) paneSet(api, 'out', [{t: FIELDS.join(','), k: 'h'}]);
  await panePrint(api, 'out', [{t: line, k: r.result === 'FAIL' ? 'err' : r.result === 'ERROR' ? 'y' : 'o'}], 60);
  if (c !== G.cu && i < 2) return;
  if (!TV.rows.some(x => x.c[0] === shortTs(r.ts))) { TV.rows.push({c: rowCells(r), y: TV.rows.length, o: 0, cls: r.attempt === 2 ? 'new' : ''}); }
  const k = TV.rows.length - 1;
  await api.tween(500, e => { TV.rows[k].o = e; tvDraw(api); });
}
async function timeline(api) {
  // a short time line: both green strings point to the same instant
  const g = api.q(`#${NS}-tl`); if (!g) return;
  const x0 = TB.x + 30, x1 = TB.x + TB.w - 30, y = TB.y + 160, X = h => x0 + (h - 4) / 14 * (x1 - x0);
  await api.tween(1600, e => {
    let s = `<line class="${NS}-tline" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`;
    for (let h = 4; h <= 18; h += 2) s += `<line class="${NS}-tline" x1="${X(h)}" y1="${y - 4}" x2="${X(h)}" y2="${y + 4}"/><text class="${NS}-tlt" x="${X(h)}" y="${y + 20}" text-anchor="middle">${pad(h)}:00</text>`;
    s += `<text class="${NS}-tlt" x="${x0}" y="${y + 38}">ชั่วโมงในเวลา UTC (ตัวอย่าง)</text>`;
    const px = X(7 + 5 / 60);
    s += `<path class="${NS}-tarr" d="M${TB.x + 200},${TB.y + 110} Q${px - 40},${y - 40} ${px},${y - 6}" style="stroke-dasharray:300;stroke-dashoffset:${(300 * (1 - e)).toFixed(0)}"/><path class="${NS}-tarr" d="M${TB.x + 200},${TB.y + 135} Q${px + 60},${y - 20} ${px + 2},${y - 6}" style="stroke-dasharray:300;stroke-dashoffset:${(300 * (1 - e)).toFixed(0)}"/>`;
    s += `<circle class="${NS}-tdot" cx="${px}" cy="${y}" r="${(3 + 4 * e).toFixed(1)}"/>`;
    g.innerHTML = s;
  });
}

/* ---------- lab: write the page's two attempts with your settings, then check the file ---------- */
const LB = {tz: 'utc', how: 'csv', mode: 'a', err: 'ERROR', msg: 'VisaIOError timeout, retry', file: null};
function labWrite() {
  // runs log_step four times (attempt 1 and 2) with the chosen settings; returns the file's lines
  let file = []; const snaps = [];
  const burnin = LB.tz === 'utc' ? isoAt(T0 + 2 * 60e3, 0) : naiveAt(T0 + 2 * 60e3, 7);
  ROWS.forEach((r0, i) => {
    const r = {...r0}, ms = Date.UTC(2026, 10, 28, 7, i < 2 ? 5 : 9, i < 2 ? 9 : 41);
    if (r.result === 'ERROR') { r.result = LB.err; r.error = LB.msg; }
    const row = full(r); row.ts_utc = LB.tz === 'utc' ? isoAt(ms, 0).replace('+00:00', `.${['120', '480', '010', '390'][i]}+00:00`) : naiveAt(ms, 7);
    const vals = FIELDS.map(f => row[f]), line = LB.how === 'csv' ? csvLine(vals) : joinLine(vals);
    const isNew = file.length === 0;
    if (LB.mode === 'w') file = [];             // 'w' truncates the file every call
    if (isNew) file.push(FIELDS.join(','));     // header only when the file was empty before opening
    file.push(line); snaps.push(file.slice());
  });
  return {file, burnin, snaps};
}
function labCheck(res) {
  const {file, burnin} = res, head = file[0] === FIELDS.join(','), rows = file.slice(head ? 1 : 0).map(csvRead);
  const cols = rows.every(r => r.length === FIELDS.length), att1 = rows.some(r => r[6] === '1');
  const errOk = rows.some(r => r[12] === 'ERROR') || !rows.some(r => r[7] === 'IIN_12V' && r[6] === '1');
  const tsAll = [...rows.map(r => r[0]), burnin], tzOk = tsAll.every(t => /[+-]\d\d:\d\d$/.test(t));
  return [
    {ok: head, t: 'บรรทัดแรกเป็นหัวตาราง', bad: "เปิดแบบ 'w' ทุกครั้ง ไฟล์ถูกล้างแล้วหัวตารางก็ไม่ถูกเขียนใหม่"},
    {ok: att1 && rows.length === 4, t: 'เก็บครบทั้งรอบแรกและ retest (4 แถว)', bad: `เหลือ ${rows.length} แถว ประวัติรอบแรกหาย คำนวณ yield รอบแรกไม่ได้`},
    {ok: cols, t: 'ทุกแถวอ่านกลับได้ 14 ช่อง', bad: 'ข้อความ error มีลูกน้ำ คอลัมน์เลื่อน'},
    {ok: errOk, t: 'อ่านค่าไม่ได้บันทึกเป็น ERROR แยกจาก FAIL', bad: 'นับ ERROR เป็น FAIL บอร์ดดีอาจถูกส่งไปซ่อม'},
    {ok: tzOk, t: 'เวลามีเขตเวลา รวมกับ log ของ burn-in ได้', bad: 'เวลาไม่มีเขตเวลา รวมหลายสถานีแล้วลำดับผิด'}];
}
function labCode() {   // the page's code with the learner's choices put in
  const L = CODE.slice(0, 21);
  if (LB.tz === 'local') { L[10] = '    now = datetime.now()  # เวลาเครื่อง ไม่มีเขตเวลา'; L[11] = "    row['ts_utc'] = now.strftime('%Y-%m-%d %H:%M:%S')"; }
  if (LB.mode === 'w') { L[14] = "    # 'w' = เปิดแบบเขียนทับ ล้างไฟล์ทุกครั้งที่เปิด"; L[15] = "    with log.open('w', newline='', encoding='utf-8') as f:"; }
  if (LB.how === 'join') { L[16] = '        # ต่อสตริงด้วยลูกน้ำเอง ไม่ใช้โมดูล csv'; L[18] = "            f.write(','.join(FIELDS) + '\\n')"; L[19] = "        f.write(','.join(str(row[k]) for k in FIELDS) + '\\n')"; }
  L.push(`# อ่านกระแสไม่ได้: result='${LB.err}', error='${LB.msg}'`);
  return L.map((t, i) => ({k: 'code', t, n: i + 1}));
}
function labCard(api) {
  const opt = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${LB[k] === v}">${t}</button>`;
  api.cardA('ตั้งค่าแล้วให้สถานีเขียน datalog', 'SN0001 สองรอบ ตามตัวอย่างในหน้า', `<div class="${NS}-opt"><span>เวลา</span>${opt('tz', 'local', 'เวลาเครื่อง ไม่บอกเขต')}${opt('tz', 'utc', 'UTC ISO 8601')}</div>
   <div class="${NS}-opt"><span>เขียนแถว</span>${opt('how', 'join', "','.join() เอง")}${opt('how', 'csv', 'csv.DictWriter')}</div>
   <div class="${NS}-opt"><span>เปิดไฟล์</span>${opt('mode', 'w', "'w' เขียนทับ")}${opt('mode', 'a', "'a' ต่อท้าย")}</div>
   <div class="${NS}-opt"><span>อ่านค่าไม่ได้</span>${opt('err', 'FAIL', 'บันทึก FAIL')}${opt('err', 'ERROR', 'บันทึก ERROR')}</div>
   <div class="${NS}-row">ข้อความ error <input id="${NS}-lm" type="text" value="${esc(LB.msg)}" style="flex:1;min-width:160px;width:auto"></div>
   <p class="defnote">กด <b>เขียน</b> ด้านบน สถานีจะเรียก log_step สี่ครั้ง แล้วคนวิเคราะห์จะเปิดไฟล์อ่านกลับ</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; LB[b.dataset.k] = b.dataset.v; LB.file = null; labCard(api); api.side(labSide(api)); paneSet(api, 'code', labCode(), 9); paneHi(api, 'code', b.dataset.k === 'tz' ? 11 : b.dataset.k === 'mode' ? 15 : b.dataset.k === 'how' ? 19 : 21); };
  api.A.onchange = e => { if (e.target.id !== NS + '-lm') return; LB.msg = e.target.value.slice(0, 60); LB.file = null; api.side(labSide(api)); };
}
function labSide(api) {
  let h = `<div class="blk stepc"><h3><i>csv</i>datalog ที่ดีเป็นแบบไหน</h3><p><b>หนึ่ง step หนึ่งแถว</b> มี <b>ซีเรียล เวลา UTC หน่วย และ rev</b> และ <b>เก็บทุกรอบ</b> ที่ทดสอบ ลองตั้งค่าผิดทีละข้อ แล้วดูว่าคนวิเคราะห์เจอปัญหาอะไร</p></div>`;
  if (LB.file) { const ck = labCheck(LB.file); h += `<div class="blk"><div class="kv">${ck.map(c => `<div>${api.res(c.ok ? 'ผ่าน' : 'ไม่ผ่าน', c.ok ? 'ok' : 'bad')}</div><div>${c.ok ? c.t : c.bad}</div>`).join('')}</div></div>`; }
  h += `<div class="blk miss"><h4>จำไว้</h4><ul><li>datalog คือ <b>หลักฐาน ห้ามแก้เอง</b></li><li>ชื่อระบบ MES รูปแบบไฟล์ และวิธีส่งผลจริงของโรงงาน <b>ถามพี่ที่หน้างาน</b></li></ul></div>`;
  return h;
}
async function labGo(api) {
  G.cu++; const res = labWrite(); LB.file = null; api.side(labSide(api));
  paneTitle(api, 'code', 'log_step.py'); paneSet(api, 'code', labCode());
  paneTitle(api, 'out', 'datalog_ตัวอย่าง.csv'); paneSet(api, 'out', []);
  tvSet(ROWCOLS, [], 'อ่านไฟล์กลับ (แสดง 8 จาก 14 ช่อง)'); tvDraw(api);
  // replay the four calls
  for (let i = 0; i < 4; i++) {
    hl(api, ['fct']); paneHi(api, 'code', LB.mode === 'w' ? 15 : 19);
    api.chip(...CH, `log_step ครั้งที่ ${i + 1}: ${ROWS[i].step} รอบ ${ROWS[i].attempt}`);
    await scan(api);
    const file = res.snaps[i];
    paneSet(api, 'out', file.map((t, j) => ({t, k: j === 0 && t === FIELDS.join(',') ? 'h' : 'o'})));
    await api.sleep(500);
  }
  // the analyst opens the file
  hl(api, ['mes']); paneHi(api, 'code', -1); api.chip(...CH, 'คนวิเคราะห์เปิดไฟล์อ่านกลับ');
  const rows = res.file.slice(res.file[0] === FIELDS.join(',') ? 1 : 0).map(csvRead);
  tvSet(ROWCOLS, rows.map(r => [r[0].length > 20 ? shortTs(r[0]) : r[0], r[1], r[6], r[7], r[8], r[11], r[12], r[13]]), 'อ่านไฟล์กลับ (แสดง 8 จาก 14 ช่อง)');
  TV.rows.forEach((r, i) => { r.o = 0; if (rows[i].length !== FIELDS.length) r.cls = 'badrow'; }); tvDraw(api);
  await tvMove(api, TV.rows.map((r, i) => ({y: i, o: 1})), 900);
  LB.file = res; api.side(labSide(api));
  const ck = labCheck(res), bad = ck.filter(c => !c.ok).length;
  TV.note = bad ? `พบปัญหา ${bad} ข้อ ดูรายละเอียดทางขวา` : 'ไฟล์นี้ใช้วิเคราะห์ต่อได้ครบ'; tvDraw(api);
  api.chip(...CH, bad ? `ไฟล์นี้มีปัญหา ${bad} ข้อ` : 'datalog ถูกต้องทุกข้อ', bad ? 'bad' : '');
  api.cardB('ผลตรวจไฟล์', bad ? `ปัญหา ${bad} ข้อ` : 'ผ่านทุกข้อ', `<div class="kv" style="padding:4px 16px 12px">${ck.map(c => `<div>${api.res(c.ok ? 'ผ่าน' : 'ไม่ผ่าน', c.ok ? 'ok' : 'bad')}</div><div>${c.ok ? c.t : c.bad}</div>`).join('')}</div>`);
}

TDX.add({
  id: 'b2-11',
  title: 'รูปแบบ datalog และส่งผลเข้า MES',
  sub: 'ผลทดสอบที่เก็บดี **ย้อนดูได้ทุกบอร์ด เอาไปคำนวณต่อได้ และไม่มีใครต้องเดา** ว่าค่านั้นมาจากบอร์ดไหน เวลาไหน และเกณฑ์ฉบับไหน',
  cap: 'ซีเรียล ค่า เวลา และข้อความ error เป็นตัวอย่างจากในหน้า MES ในภาพเป็นแนวคิดเท่านั้น ระบบจริงของโรงงานต้องถามพี่ที่หน้างาน',
  alt: 'สถานี FCT-01 สแกนซีเรียล burn-in final และเครื่อง MES เชื่อมกัน พร้อมโค้ด log_step และตาราง datalog',
  view: [1040, 610],
  css: `
#scene .${NS}-pb{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .${NS}-pl{stroke:#3a434b;stroke-width:1}
#scene .${NS}-pt{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .${NS}-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .${NS}-tl tspan{white-space:pre}
#scene .${NS}-s{fill:#f4c64e!important}#scene .${NS}-c{fill:#9fe3b5!important}#scene .${NS}-ln{fill:#6b7883!important}
#scene .${NS}-pr{fill:#7fd39a!important}#scene .${NS}-err{fill:#ff8a8a!important}#scene .${NS}-h{fill:#8fc1ff!important}
#scene .${NS}-o{fill:#e8ecef!important}#scene .${NS}-y{fill:#f4c64e!important}#scene .${NS}-okk{fill:#7fd39a!important}#scene .${NS}-q{fill:#8fc1ff!important}
#scene .${NS}-hi{fill:rgba(244,198,78,.2);stroke:#f4c64e;stroke-width:1}
#scene .${NS}-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .${NS}-ft{font:600 13px var(--mono);fill:var(--ink)}
#scene .${NS}-th{fill:var(--soft);stroke:var(--line)}
#scene .${NS}-thx{font:700 12.5px var(--mono);fill:var(--ink)}#scene .${NS}-thx.new{fill:var(--r)}
#scene .${NS}-trb{fill:var(--pan);stroke:var(--line2)}
#scene .${NS}-tr.new .${NS}-trb{fill:var(--gsoft)}#scene .${NS}-tr.badrow .${NS}-trb{fill:var(--rsoft)}
#scene .${NS}-td{font:500 12.5px var(--mono);fill:var(--ink)}
#scene .${NS}-td.bad{fill:var(--r);font-weight:700}#scene .${NS}-td.err{fill:var(--yink);font-weight:700}#scene .${NS}-td.ok{fill:var(--g);font-weight:700}#scene .${NS}-td.nan{fill:var(--r);font-style:italic}
#scene .${NS}-colhi{fill:var(--y);fill-opacity:.16;stroke:var(--y);stroke-width:2.2;stroke-dasharray:6 4}
#scene .${NS}-foot{font:600 12.5px var(--sans);fill:var(--r)}
#scene .${NS}-sel{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}#scene .${NS}-sel.on{opacity:1}
#scene .${NS}-net{fill:none;stroke:#3b82c4;stroke-width:2.4;stroke-dasharray:5 4;opacity:.7}
#scene .${NS}-pk{fill:var(--blue);stroke:var(--pan);stroke-width:1.5}#scene .${NS}-pk.ok{fill:var(--g)}#scene .${NS}-pk.bad{fill:var(--r)}#scene .${NS}-pk.q{fill:var(--y)}
#scene .${NS}-lbl{fill:#f4f4f4;stroke:#999;stroke-width:.6}
#scene .${NS}-beam{stroke:#ff3b3b;stroke-width:2.4;stroke-linecap:round}
#scene .${NS}-win{fill:#5c7896;stroke:#33414f;stroke-width:1}
#scene .${NS}-pnl{fill:#1c2a12;stroke:#33414f;stroke-width:1}
#scene .${NS}-ru{fill:#3a3f45;stroke:#15181b;stroke-width:.8}
#scene .${NS}-led{fill:#3ad16b}
#scene .${NS}-tline{stroke:var(--ink);stroke-width:1.4}
#scene .${NS}-tlt{font:500 12px var(--mono);fill:var(--ink2)}
#scene .${NS}-tarr{fill:none;stroke:var(--g);stroke-width:2.2}
#scene .${NS}-tdot{fill:var(--g)}
.${NS}-pre{margin:8px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre;overflow:auto;border-radius:6px}
.${NS}-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 16px 4px;font:500 14px var(--mono)}
.${NS}-row input{height:38px;width:64px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--mono);padding:0 8px}
.${NS}-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px;padding:0 0 8px}
.${NS}-two>div>b{display:block;padding:6px 16px 0;font-size:14px}
.${NS}-two .${NS}-pre{margin:6px 16px}
.${NS}-opt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 16px 0;font-size:14px}
.${NS}-opt span{min-width:96px;color:var(--ink2)}
.${NS}-opt button{border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 13.5px var(--sans);padding:6px 10px;cursor:pointer}
.${NS}-opt button[aria-pressed=true]{background:var(--blue);color:var(--onb);border-color:var(--blue)}
`,
  steps: [
    {t: 'หนึ่ง step หนึ่งแถว',
      p: 'datalog แบบยาวเก็บผลทีละ step ทุกแถวมีซีเรียล ค่า หน่วย และผล เมื่อเพิ่ม step ใหม่ **ไฟล์เดิมยังอ่านด้วยโค้ดเดิมได้** ต่างจากแบบกว้างที่บอร์ดละแถว ซึ่งต้องเพิ่มคอลัมน์ทุกครั้งที่มี step ใหม่จนไฟล์เก่าไม่ตรงกับไฟล์ใหม่',
      kv: [['แบบกว้าง', 'บอร์ดละแถว step เป็นคอลัมน์ เพิ่ม step ต้องเพิ่มคอลัมน์'], ['แบบยาว', 'step ละแถว เพิ่ม step ก็แค่เพิ่มแถว'], ['ต่อจากหน้า 01', 'แบบยาวใช้ `groupby` ตาม step ได้ง่าย'], ['ค่ากับหน่วย', 'เก็บ `3.302` เป็นตัวเลขล้วน และเก็บ `V` ไว้อีกช่อง']],
      mis: ['ค่าไม่มีหน่วย เช่น `3300` ไม่รู้ว่าเป็น mV หรือ V หรือเขียนหน่วยติดตัวเลขเป็น `"3.3V"` ซึ่ง **กลายเป็นข้อความที่คำนวณไม่ได้**'],
      q: {q: 'datalog แบบยาวมีบอร์ด 2 ตัว ตัวละ 2 step จะมีกี่แถว (ไม่นับหัวตาราง)', o: ['2', '4', '8'], a: 1, w: 'แบบยาวเก็บหนึ่งแถวต่อหนึ่ง step ของแต่ละบอร์ด จึงได้ 2 × 2 = 4 แถว'},
      say: ['datalog คือไฟล์ที่เก็บผลทดสอบทุกครั้ง และรูปแบบของไฟล์กำหนดว่าเราจะเอาไปคำนวณต่อได้ง่ายแค่ไหน',
        'แบบแรกเรียกว่าแบบกว้าง คือบอร์ดหนึ่งตัวได้หนึ่งแถว และแต่ละ step เป็นหนึ่งคอลัมน์ ดูตารางด้านล่างขวา',
        'ปัญหาคือเมื่อเพิ่ม step ใหม่ ต้องเพิ่มคอลัมน์ใหม่ ไฟล์เก่ากับไฟล์ใหม่จึงมีหัวตารางไม่ตรงกัน ดูหัวตารางสีแดงที่โผล่ขึ้นมา',
        'แบบที่สองเรียกว่าแบบยาว คือหนึ่ง step หนึ่งแถว ทุกแถวมีซีเรียล ชื่อ step ค่า และหน่วย ดูค่าที่แยกออกมาเป็นทีละแถว',
        'เมื่อเพิ่ม step ใหม่ในแบบยาว เราแค่เพิ่มแถวใหม่ หัวตารางยังเหมือนเดิม ไฟล์เก่าจึงอ่านด้วยโค้ดเดิมได้',
        'แบบยาวยังเอาไป groupby ตาม step ได้ง่ายตามที่เรียนในหน้าหนึ่ง ดูผลที่จอด้านล่างซ้ายซึ่งหาค่าเฉลี่ยของแต่ละ step',
        'ค่าต้องเป็นตัวเลขล้วนและแยกหน่วยไว้อีกช่อง ถ้าเขียนสามพันสามร้อยเฉย ๆ จะไม่รู้ว่าเป็นมิลลิโวลต์หรือโวลต์ และถ้าเขียนหน่วยติดกับตัวเลข ค่านั้นจะกลายเป็นข้อความที่คำนวณไม่ได้']},
    {t: 'เวลาต้องบอกเขตเวลา',
      p: 'ให้ใช้รูปแบบ ISO 8601 ที่มีส่วนต่อท้ายบอกเขตเวลา เช่น `+00:00` หรือ `+07:00` ใน Python ใช้ `datetime.now(timezone.utc).isoformat()` จะได้เวลา UTC พร้อมเขตเวลา **เก็บเป็น UTC ทุกสถานี** แล้วจะเอามาเรียงรวมกันได้โดยไม่สับสน',
      kv: [['ไม่มีเขตเวลา', '`2026-11-28 14:05:09` บอกไม่ได้ว่าเป็นเวลาไหน ถ้าเครื่องตั้งเขตเวลาผิดก็ไม่มีใครรู้'], ['UTC', '`2026-11-28T07:05:09+00:00`'], ['เวลาไทย', '`2026-11-28T14:05:09+07:00` คือเวลาเดียวกัน'], ['ในโค้ดหน้านี้', "`isoformat(timespec='milliseconds')` เก็บถึงหลักมิลลิวินาที"]],
      mis: ['เก็บเวลาไม่มีเขตเวลา พอรวมข้อมูลหลายสถานีแล้ว **ลำดับเหตุการณ์จะผิด**'],
      q: {q: 'เวลา 2026-11-28T14:05:09+07:00 ตรงกับเวลา UTC เท่าไร', o: ['2026-11-28T07:05:09+00:00', '2026-11-28T21:05:09+00:00', '2026-11-28T14:05:09+00:00'], a: 0, w: '+07:00 แปลว่าเร็วกว่า UTC เจ็ดชั่วโมง จึงต้องลบเจ็ดชั่วโมงออก ได้ 07:05:09 ในเวลา UTC'},
      say: ['ทุกแถวใน datalog ต้องมีเวลา และเวลานั้นต้องบอกด้วยว่าเป็นเวลาของเขตไหน',
        'ดูเวลาแถวแรกในตารางที่เขียนแค่วันที่กับเวลา แบบนี้ไม่รู้ว่าเป็นเวลาไทยหรือเวลา UTC และถ้าเครื่องตั้งเขตเวลาผิดก็ไม่มีใครรู้',
        'รูปแบบ ISO 8601 มีตัว T คั่นระหว่างวันที่กับเวลา และมีส่วนต่อท้ายบอกเขตเวลา บวกศูนย์ศูนย์คือ UTC ส่วนบวกศูนย์เจ็ดคือเวลาไทย',
        'เจ็ดโมงห้านาทีที่ต่อท้ายด้วยบวกศูนย์ศูนย์ กับบ่ายสองโมงห้านาทีที่ต่อท้ายด้วยบวกศูนย์เจ็ด เป็นเวลาเดียวกัน ดูเส้นสีเขียวสองเส้นที่ชี้ไปที่จุดเดียวกันบนเส้นเวลา',
        'ใน Python คำสั่ง `datetime.now(timezone.utc).isoformat()` ให้เวลา UTC พร้อมเขตเวลาในรูปแบบนี้ ดูที่หน้าต่างด้านขวาบน',
        'ทีนี้ลองรวม log ของสองสถานี สถานีหนึ่งเก็บเวลา UTC อีกสถานีเก็บเวลาไทยแบบไม่บอกเขต เมื่อเรียงตามข้อความ ลำดับเหตุการณ์จะผิด ดูบรรทัดสีแดงด้านล่างซ้าย',
        'ถ้าทุกสถานีเก็บเป็น UTC พร้อมเขตเวลา เราจะเอามาเรียงรวมกันได้ถูกต้องโดยไม่ต้องเดา']},
    {t: 'เขียนแถวด้วยโมดูล csv และเก็บทุกรอบ',
      p: 'ฟังก์ชัน `log_step` เปิดไฟล์แบบต่อท้าย `\'a\'` เขียนหัวตารางครั้งแรกครั้งเดียว แล้วใช้ `csv.DictWriter` เขียนทีละแถว เมื่อทดสอบซ้ำให้ **เพิ่มแถวใหม่ที่ attempt 2 โดยไม่ลบแถวเดิม** และผลที่อ่านค่าไม่ได้คือ ERROR ไม่ใช่ FAIL',
      kv: [['ห้ามต่อสตริงเอง', 'ข้อความ error ที่มีลูกน้ำจะทำให้คอลัมน์เลื่อน ให้ใช้โมดูล `csv`'], ["newline=''", "เอกสาร Python ให้เปิดไฟล์ CSV ด้วย `newline=''` เสมอ"], ['attempt', 'แยกรอบแรกกับ retest'], ['ตัวอย่างในหน้า', 'SN0001 รอบแรก VOUT 3.452 FAIL และอ่านกระแสไม่ได้ ส่วนรอบสองผ่านทั้งคู่']],
      mis: ['เขียนทับผลเก่าตอน retest ประวัติจะหาย และ **คำนวณ yield รอบแรกไม่ได้**', 'นับ ERROR รวมกับ FAIL จะ **ส่งบอร์ดดีไปซ่อม**'],
      q: {q: 'ข้อความ error มีลูกน้ำอยู่ข้างใน ถ้าเขียนแถวด้วย \',\'.join(...) เองจะเกิดอะไร', o: ['ไม่มีอะไรเกิดขึ้น', 'ลูกน้ำในข้อความทำให้คอลัมน์เลื่อน คนอ่านไฟล์จะได้ข้อมูลผิดช่อง', 'Python จะหยุดทำงานทันที'], a: 1, w: 'โมดูล csv ใส่เครื่องหมายคำพูดครอบช่องที่มีลูกน้ำให้ แต่การต่อสตริงเองไม่ได้ทำ'},
      say: ['ตอนนี้มาดูโค้ดที่เขียน datalog ทีละแถว บรรทัด FIELDS กำหนดชื่อช่องทั้งหมดสิบสี่ช่องและลำดับของมัน',
        'ในฟังก์ชัน log_step บรรทัดแรกเอาเวลาปัจจุบันแบบ UTC มาใส่ในช่อง ts_utc โดยละเอียดถึงมิลลิวินาที',
        'ถ้ายังไม่มีไฟล์หรือไฟล์ยังว่าง ต้องเขียนหัวตารางก่อน และเขียนแค่ครั้งแรกครั้งเดียว ดูหัวตารางที่ขึ้นในไฟล์ด้านล่างซ้าย',
        'ไฟล์ถูกเปิดด้วยโหมด a ซึ่งแปลว่าต่อท้าย ของเดิมจึงไม่ถูกเขียนทับ และเปิดด้วย newline เท่ากับสตริงว่างตามที่เอกสาร Python แนะนำ',
        'csv.DictWriter เขียนแถวลงไฟล์ให้ ดูแถวที่ต่อท้ายตาราง รอบแรก VOUT วัดได้สามจุดสี่ห้าสอง ซึ่งเกินเกณฑ์บนสามจุดสี่สาม ผลจึงเป็น FAIL',
        'step ถัดไปอ่านค่ากระแสไม่ได้และได้ข้อความ VisaIOError timeout ผลจึงเป็น ERROR ไม่ใช่ FAIL ถ้านับ ERROR รวมกับ FAIL จะส่งบอร์ดดีไปซ่อม',
        'เมื่อทดสอบซ้ำ เราเพิ่มแถวใหม่ที่ attempt เป็นสองโดยไม่ลบแถวเดิม คนวิเคราะห์จึงเห็นว่าบอร์ดนี้ผ่านในการทดสอบรอบสอง',
        'ถ้าข้อความ error มีลูกน้ำ แล้วเราต่อสตริงด้วยลูกน้ำเอง คอลัมน์จะเลื่อน ส่วนโมดูล csv จะใส่เครื่องหมายคำพูดครอบช่องนั้นให้ จึงอ่านกลับได้ถูกช่อง']},
    {t: 'MES: ตามรอยบอร์ดและกันข้ามขั้น',
      p: 'MES ที่ตั้งค่าให้ทำ traceability ติดตามบอร์ดทุกตัวตามซีเรียลและเก็บผลทุกสถานี ส่วนระบบที่ตั้ง interlock ไว้จะเช็กประวัติก่อนให้บอร์ดเข้าสถานีถัดไป **บอร์ดที่ข้ามขั้นหรือยังไม่ผ่านอาจถูกกันไว้** หน้านี้เป็นแนวคิดเท่านั้น ระบบจริงของโรงงานต้องถามพี่',
      kv: [['ก่อนเริ่มทุกสถานี', 'สแกนซีเรียล'], ['interlock (แนวคิด)', '1 ถามว่าซีเรียลนี้ผ่านขั้นก่อนหรือยัง 2 MES ตอบได้หรือไม่ได้ 3 ทดสอบเสร็จแล้วส่งผล'], ['traceability', 'ค้นด้วยซีเรียลตัวเดียว เห็นประวัติทั้งชีวิตของบอร์ด'], ['datalog', 'คือ **หลักฐาน ห้ามแก้เอง**']],
      mis: ['แก้ datalog ด้วยมือ ไฟล์นี้คือ **หลักฐาน ห้ามแก้เอง**', 'ชื่อระบบ MES รูปแบบไฟล์ และวิธีส่งผลจริงของโรงงาน **ถามพี่ที่หน้างาน**'],
      q: {q: 'บอร์ด SN0002 ยังไม่ผ่าน FCT แล้วถูกยกไปที่ burn-in ระบบที่ตั้ง interlock ไว้น่าจะทำอะไร', o: ['ให้ทดสอบได้ตามปกติ', 'กันบอร์ดไว้ เพราะประวัติยังไม่ผ่านขั้นก่อน', 'ลบประวัติ FCT ทิ้ง'], a: 1, w: 'interlock เช็กประวัติก่อนให้บอร์ดเข้าสถานีถัดไป บอร์ดที่ยังไม่ผ่านขั้นก่อนจึงอาจถูกกันไว้'},
      say: ['MES คือระบบของโรงงานที่ติดตามงานผลิต ในหน้านี้เราดูแค่แนวคิดของมัน ส่วนระบบจริงของโรงงานต้องถามพี่ที่หน้างาน',
        'ก่อนเริ่มทดสอบทุกสถานี เราสแกนซีเรียลของบอร์ดก่อน ดูเส้นแสงสีแดงที่สแกนป้ายสีขาวบนบอร์ด',
        'จากนั้นสถานีถาม MES ว่าซีเรียลนี้ผ่านขั้นก่อนหน้าแล้วหรือยัง ดูจุดสีเหลืองที่วิ่งจากสถานีไปที่ MES',
        'MES ตอบกลับว่าได้หรือไม่ได้ ถ้าระบบตั้ง interlock ไว้ บอร์ดที่ข้ามขั้นหรือยังไม่ผ่านอาจถูกกันไว้ เหมือน SN0002 ที่ถูกตอบว่าไม่ได้',
        'เมื่อทดสอบเสร็จ สถานีส่งผลเข้า MES และทุกแถวผูกกับซีเรียลเดียวกัน',
        'บอร์ดเดินต่อไปที่ burn-in และ final และแต่ละสถานีก็ทำแบบเดียวกัน',
        'พอค้นด้วยซีเรียลตัวเดียว เราจะเห็นประวัติทั้งชีวิตของบอร์ดตัวนั้น นี่คือสิ่งที่เรียกว่า traceability',
        'datalog จึงเป็นหลักฐาน และห้ามแก้ด้วยมือเอง']}
  ],
  draw(api) {
    I = api.iso(22, 100, 52);
    let s = sceneSVG();
    s += paneSVG('out', 10, 318, 352, 284, 'ผลที่จอ', 18, 12.5);
    s += paneSVG('code', 372, 10, 658, 296, 'log_step.py');
    s += `<rect class="${NS}-frame" x="${TB.x}" y="${TB.y}" width="${TB.w}" height="${TB.h}" rx="7"/><g id="${NS}-tbl"></g><g id="${NS}-tl"></g>`;
    return s;
  },
  before(api, k) {
    G.cu++; api.chip(null); const tl = api.q(`#${NS}-tl`); if (tl) tl.innerHTML = '';
    setStep(api, k); cardB(api, k);
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) {
    api.pan(k === 3 ? 200 : 700);
    await ambient(api);
    AM.net = false;
  },
  cue(api, k, i) {
    G.cu++;
    if (k === 'lab') {
      const tl = api.q(`#${NS}-tl`); if (tl) tl.innerHTML = '';
      if (i === 0) { hl(api, ['fct']); fire(scan(api)); api.chip(...CH, 'SN0001 ทดสอบสองรอบ ตามตัวอย่างในหน้า'); }
      if (i === 1) { hl(api, []); paneHi(api, 'code', 15); api.chip(...CH, 'ตั้งค่าในการ์ด แล้วกด เขียน'); }
      if (i === 2) { hl(api, ['mes']); fire(packet(api, 'fct', false, 'q')); api.chip(...CH, 'คนวิเคราะห์จะอ่านไฟล์กลับ แล้วบอกว่าเจออะไร'); }
      if (i === 3) { hl(api, ['fct', 'mes']); api.chip(...CH, 'ลองตั้งผิดทีละข้อ แล้วดูผล', 'may'); }
      fire((async () => { let last = 0; await api.tween(5000, (e, k2) => { frame(api, (k2 - last) * 5000); last = k2; }); })());
      return;
    }
    const tl = api.q(`#${NS}-tl`); if (tl && !(k === 1 && i === 3)) tl.innerHTML = '';
    const f = CUE[k]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'เขียน datalog ให้ถูก', run: 'เขียน',
    say: ['ห้องนี้ให้สถานี FCT-01 เขียน datalog ของ SN0001 สองรอบตามตัวอย่างในหน้า คือรอบแรก VOUT ตกและอ่านกระแสไม่ได้ ส่วนรอบสองผ่าน',
      'ตั้งค่าในการ์ดด้านล่างว่าจะเก็บเวลาแบบไหน เขียนแถวด้วยอะไร เปิดไฟล์โหมดไหน และบันทึกค่าที่อ่านไม่ได้ว่าอะไร แล้วกดปุ่มเขียน',
      'หลังเขียนเสร็จ คนวิเคราะห์จะเปิดไฟล์อ่านกลับ แล้วบอกทางขวาว่าเจอปัญหาอะไรบ้าง',
      'ลองตั้งผิดทีละข้อ เช่นเปิดแบบ w หรือต่อสตริงเอง แล้วดูว่าไฟล์เสียหายแบบไหน'],
    enter(api) {
      G.cu++; api.A.onclick = api.A.oninput = api.A.onchange = null; api.chip(null); AM.net = false;
      const tl = api.q(`#${NS}-tl`); if (tl) tl.innerHTML = '';
      LB.file = null; hl(api, []);
      paneTitle(api, 'code', 'log_step.py'); paneSet(api, 'code', labCode(), 9);
      paneTitle(api, 'out', 'datalog_ตัวอย่าง.csv'); paneSet(api, 'out', [{t: '(ยังไม่มีไฟล์)', k: 'c'}]);
      tvSet(ROWCOLS, [], 'อ่านไฟล์กลับ (แสดง 8 จาก 14 ช่อง)'); tvDraw(api);
      labCard(api); api.side(labSide(api));
      api.cardB('ผลตรวจไฟล์', '', '<p class="defnote" style="margin-top:14px">กด เขียน เพื่อให้สถานีเขียนไฟล์ แล้วคนวิเคราะห์จะตรวจให้</p>');
    },
    async go(api) {
      await labGo(api);
      const c = G.cu;   // keep the server LEDs and the window glow moving while the learner reads the result
      fire((async () => { for (let n = 0; n < 40 && c === G.cu && api.q(`#${NS}-tbl`); n++) { let last = 0; await api.tween(1600, (e, k) => { frame(api, (k - last) * 1600); last = k; }); } })());
    }
  }
});
}
