/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 15 debug โปรแกรมทดสอบ
   Facts: TestBench/handbook/summary2/p15_debug.py (traceback read bottom-up with the page's own example, debug loop,
   logging to fct_debug.log with levels and %r, log.exception + raise, pdb screen and commands, station/code/board tree,
   symptom table, pogo pin photo note, พลาดบ่อย box). fct.py line numbers and SN0123 are samples, as the page says.
   Real computation: Python float() on the text in the limits.csv cell (ValueError text with repr), logging level filter
   (default WARNING, DEBUG shows all, %r vs %s), a pdb post-mortem session driven by buttons, and the decision tree
   (golden unit on the same station, suspect board on another station, recent change) in a random lab case. */
{
const E = TDX.api.esc;
const quiet = p => Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
const talking = () => !!document.querySelector('#teach li.now');
const G = {cu: 0};
const cut = tok => { if (tok !== G.cu) throw 'cut'; };
const run = (api, fn) => { const tok = ++G.cu; quiet(fn(tok)); };

/* ---------- layout ---------- */
let I;
const CP = {x: 540, y: 8, w: 490, lh: 17.6, n: 13};            // fct.py (code)
const TM = {x: 540, y: 268, w: 490, lh: 18, n: 16};            // terminal
const LP = {x: 10, y: 342, w: 518, h: 260};                     // left flat panel (file / log / tree)
const ST = {A: [0, 0], B: [6.6, 0]};                            // station origins (iso)
const TRAY = [3.75, 4.0, .3], TRAY2 = [6.35, 4.0, .3];
const boardAt = s => s === 'tray' ? TRAY : s === 'tray2' ? TRAY2 : [ST[s][0] + .75, .75, 1.32];

/* ---------- flat panels: code + terminal ---------- */
function fmt(t) {
  let pre = '', m = /^(\$ |\(Pdb\) |-> |> )/.exec(t);
  if (m) { pre = `<tspan class="p">${E(m[1])}</tspan>`; t = t.slice(m[1].length); }
  let cm = '', ci = t.search(/(^|\s)# /);
  if (ci >= 0) { const k = t[ci] === ' ' ? ci + 1 : ci; cm = `<tspan class="c">${E(t.slice(k))}</tspan>`; t = t.slice(0, k); }
  const body = t.split(/('[^']*'|"[^"]*")/).map((s, i) => i % 2 ? `<tspan class="s">${E(s)}</tspan>` : E(s).replace(/\b(import|def|return|with|as|for|in|try|except|raise)\b/g, '<tspan class="k">$1</tspan>')).join('');
  return pre + body + cm;
}
const norm = ls => ls.map(l => typeof l === 'string' ? {t: l} : l);
function mkPanel(pfx, P) {
  const st = {L: [], hl: [-1, -1], tok: 0};
  const render = api => {
    for (let i = 0; i < P.n; i++) { const e = api.q(`#${pfx}${i}`); if (!e) return; const l = st.L[i]; e.innerHTML = l ? (l.c ? E(l.t) : fmt(l.t)) : ''; e.setAttribute('class', 'x15-cl ' + (l?.c || '')); }
    const h = api.q(`#${pfx}hl`); const [a, b] = st.hl; h.style.opacity = a < 0 ? 0 : 1;
    if (a >= 0) { h.setAttribute('y', (P.y + 28 + a * P.lh).toFixed(1)); h.setAttribute('height', ((b - a + 1) * P.lh).toFixed(1)); }
  };
  return {
    st,
    set(api, title, lines, hl = -1) { st.tok++; st.L = norm(lines).slice(-P.n); st.hl = Array.isArray(hl) ? hl : [hl, hl]; api.q(`#${pfx}t`).textContent = title; render(api); },
    hi(api, a, b = a, cls = '') { st.hl = [a, b]; api.q(`#${pfx}hl`).setAttribute('class', 'x15-hl2 ' + cls); render(api); },
    async type(api, lines, fast) {
      const tok = ++st.tok;
      for (const l of norm(lines)) {
        if (st.L.length && st.L[st.L.length - 1].t === '$ ' && /^\$ /.test(l.t)) st.L.pop();
        if (st.L.length >= P.n) { st.L.shift(); if (st.hl[0] >= 0) st.hl = [st.hl[0] - 1, st.hl[1] - 1]; }
        st.L.push({t: '', c: l.c}); const k = st.L.length - 1;
        const step = l.c ? l.t.length : 3;
        for (let j = step; j < l.t.length + step; j += step) { if (tok !== st.tok) return; st.L[k].t = l.t.slice(0, j); render(api); await api.sleep(l.c ? (fast ? 40 : 110) : 24); }
      }
    },
    find(t) { return st.L.findIndex(l => l.t.includes(t)); },
    draw() {
      let s = `<rect class="x15-pan" x="${P.x}" y="${P.y}" width="${P.w}" height="${P.n * P.lh + 36}" rx="6"/><text class="x15-pt" id="${pfx}t" x="${P.x + 12}" y="${P.y + 18}"></text>`;
      s += `<rect class="x15-hl2" id="${pfx}hl" x="${P.x + 4}" y="${P.y + 28}" width="${P.w - 8}" height="${P.lh}" rx="3" style="opacity:0"/>`;
      for (let i = 0; i < P.n; i++) s += `<text class="x15-cl" id="${pfx}${i}" x="${P.x + 12}" y="${P.y + 41 + i * P.lh}"></text>`;
      return s;
    }
  };
}
const CODE = mkPanel('x15c', CP), TERM = mkPanel('x15t', TM);

/* ---------- sample program and files (ตัวอย่าง) ---------- */
const FCT = [{t: ' 1  import csv'}, {t: '    …', c: 'o'}, ' 13  def load_limits(path):', ' 14      limits = {}', ' 15      with open(path) as f:', ' 16          for row in csv.DictReader(f):', " 17              low = float(row['low'])",
  " 18              high = float(row['high'])", " 19              limits[row['step']] = (low, high)", ' 20      return limits', {t: '    …', c: 'o'}, ' 42  limits = load_limits("limits.csv")'];
const LINE = n => FCT.findIndex(l => (typeof l === 'string' ? l : l.t).startsWith(String(n).padStart(3, ' ') + ' ') || (typeof l === 'string' ? l : l.t).startsWith(' ' + n + '  '));
const TB = ['$ python3 fct.py', 'Traceback (most recent call last):', '  File "fct.py", line 42, in <module>', '    limits = load_limits("limits.csv")', '  File "fct.py", line 17, in load_limits', "    low = float(row['low'])", {t: "ValueError: could not convert string to float: ''", c: 'e'}];
const LOGCODE = ['import logging', "logging.basicConfig(filename='fct_debug.log',", '    level=logging.DEBUG,', "    format='%(asctime)s %(levelname)s %(message)s')", 'log = logging.getLogger(__name__)', "log.info('start SN=%s', sn)  # sn เป็นตัวอย่างตัวแปร",
  "log.debug('VOUT raw=%r', raw)  # %r เห็นค่าว่างชัด", 'try:', '    v = float(raw)', 'except ValueError:', "    log.exception('แปลงค่าไม่ได้')  # เขียน traceback ด้วย", '    raise  # ส่ง error ต่อ ไม่กลืนเงียบ'];
const PDB = ['$ python3 -m pdb fct.py', '> fct.py(1)<module>()', '-> import csv', '(Pdb) c', {t: 'Traceback (most recent call last):  ... (ย่อ)', c: 'o'}, {t: "ValueError: could not convert string to float: ''", c: 'e'},
  {t: 'Uncaught exception. Entering post mortem debugging', c: 'o'}, {t: "Running 'cont' or 'step' will restart the program", c: 'o'}, '> fct.py(17)load_limits()', "-> low = float(row['low'])", '(Pdb) p row', {t: "{'step': 'VOUT_3V3', 'low': '', 'high': '3.40'}", c: 'o'}, '(Pdb) q'];
const LEVELS = [['CRITICAL', 50, 'โปรแกรมไปต่อไม่ได้', 'v'], ['ERROR', 40, 'งานนั้นทำไม่สำเร็จ', 'r'], ['WARNING', 30, 'แปลก แต่ยังทำงาน', 'y'], ['INFO', 20, 'ทำงานตามปกติ', 'g'], ['DEBUG', 10, 'รายละเอียดไว้หาเหตุ', 'b']];
const LOGLINES = [['INFO', 'start SN=SN0123'], ['DEBUG', null], ['ERROR', 'แปลงค่าไม่ได้'], ['', 'Traceback (most recent call last): ...']];

/* ---------- left flat panel ---------- */
function lp(api, title, inner) { api.q('#x15lt').textContent = title; api.q('#x15lb').innerHTML = inner; }
function csvPanel(api, low = '', hot = false) {
  const X = LP.x + 16, Y = LP.y + 46, W = [150, 110, 110], cells = [['step', 'low', 'high'], ['VOUT_3V3', low, '3.40']];
  let s = '';
  cells.forEach((r, i) => r.forEach((v, j) => {
    const x = X + W.slice(0, j).reduce((a, b) => a + b, 0), y = Y + i * 34, isHot = hot && i === 1 && j === 1;
    s += `<rect class="x15-cell ${i ? '' : 'h'} ${isHot ? 'hot' : ''}" ${isHot ? 'id="x15hot"' : ''} x="${x}" y="${y}" width="${W[j]}" height="34"/><text class="x15-ct ${i ? '' : 'h'}" x="${x + 10}" y="${y + 22}">${E(v === '' && i ? '(ว่าง)' : v)}</text>`;
  }));
  s += `<text class="x15-note" x="${X}" y="${Y + 98}">ไฟล์จริงเป็นข้อความ: step,low,high และ VOUT_3V3,,3.40</text>`;
  s += `<text class="x15-note" x="${X}" y="${Y + 122}">ช่อง low ว่าง ทำให้ row['low'] เป็นข้อความว่าง ''</text>`;
  s += `<text class="x15-note r" id="x15fl" x="${X}" y="${Y + 152}"></text>`;
  lp(api, 'limits.csv (ตัวอย่าง)', s);
}
function floatOf(raw) {   // Python float() on a str: strips whitespace, accepts decimal/exponent, inf/nan
  const t = raw.trim(), q = /'/.test(raw) && !/"/.test(raw) ? `"${raw}"` : `'${raw.replace(/'/g, "\\'")}'`;
  if (/^[+-]?(\d+(_\d+)*\.?(\d+(_\d+)*)?|\.\d+(_\d+)*)([eE][+-]?\d+)?$/.test(t)) return {ok: true, v: Number(t.replace(/_/g, ''))};
  if (/^[+-]?(inf|infinity|nan)$/i.test(t)) return {ok: true, v: /nan/i.test(t) ? 'nan' : (t[0] === '-' ? '-inf' : 'inf')};
  return {ok: false, err: `ValueError: could not convert string to float: ${q}`};
}
const pyFloat = v => typeof v === 'string' ? v : Number.isInteger(v) ? v.toFixed(1) : String(v);
let lvl = 'DEBUG', useR = true;
function logPanel(api, n = 4, hotLvl = '') {
  const X = LP.x + 16, Y = LP.y + 42, th = LEVELS.find(l => l[0] === lvl)[1];
  let s = '';
  LEVELS.forEach(([nm, v, d, c], i) => { const on = v >= th; s += `<g class="x15-lv ${c} ${on ? 'on' : ''} ${hotLvl === nm ? 'hot' : ''}"><rect x="${X}" y="${Y + i * 24}" width="214" height="20" rx="4"/><text x="${X + 8}" y="${Y + i * 24 + 15}">${nm}</text><text class="d" x="${X + 86}" y="${Y + i * 24 + 15}">${d}</text></g>`; });
  s += `<text class="x15-note" x="${X}" y="${Y + 138}">ตั้งไว้: level=${lvl}${lvl === 'WARNING' ? ' (ค่าเริ่มต้น)' : ''}</text>`;
  // the file
  const FX = X + 232, FY = Y;
  s += `<rect class="x15-file" x="${FX}" y="${FY - 4}" width="262" height="200" rx="4"/><text class="x15-ft" x="${FX + 8}" y="${FY + 12}">fct_debug.log</text>`;
  const rows = LOGLINES.slice(0, n).filter(([l]) => !l || LEVELS.find(x => x[0] === l)[1] >= th).filter(([l], i, a) => l || a.some(x => x[0] === 'ERROR'));
  rows.forEach(([l, m], i) => {
    const msg = m ?? (useR ? "VOUT raw=''" : 'VOUT raw=');
    s += `<text class="x15-fl ${l ? LEVELS.find(x => x[0] === l)[3] : ''}" x="${FX + 8}" y="${FY + 34 + i * 34}">${l ? '09:14:02,1' + (18 + i) + ' ' + l : ''}</text><text class="x15-fl m" x="${FX + 8}" y="${FY + 50 + i * 34}">${E(msg)}</text>`;
  });
  if (!rows.length) s += `<text class="x15-fl m" x="${FX + 8}" y="${FY + 40}">(ยังว่าง)</text>`;
  lp(api, 'ระดับของ logging และไฟล์ log (เวลาเป็นตัวอย่าง)', s);
}
function varsPanel(api, show) {
  const X = LP.x + 16, Y = LP.y + 46;
  let s = `<text class="x15-note" x="${X}" y="${Y}">ตัวแปรตอนที่ pdb หยุดที่บรรทัด 17</text>`;
  const rows = [['path', "'limits.csv'"], ['limits', '{}'], ['row', "{'step': 'VOUT_3V3', 'low': '', 'high': '3.40'}"], ["row['low']", "''  (ข้อความว่าง)"]];
  rows.forEach(([k, v], i) => { s += `<g class="x15-var ${show > i ? 'on' : ''} ${i === 3 ? 'hot' : ''}"><rect x="${X}" y="${Y + 14 + i * 36}" width="486" height="30" rx="4"/><text class="k" x="${X + 10}" y="${Y + 34 + i * 36}">${E(k)}</text><text x="${X + 110}" y="${Y + 34 + i * 36}">${E(v)}</text></g>`; });
  s += `<text class="x15-note" x="${X}" y="${Y + 172}">n ถัดไป  s ก้าวเข้าฟังก์ชัน  c รันต่อ  p พิมพ์ค่า  w ใครเรียกมา  q ออก</text>`;
  lp(api, 'สิ่งที่ pdb ให้ดู', s);
}
let tree = {golden: '', moved: '', changed: ''};
function treePanel(api, hot = '') {
  const X = LP.x + 8, Y = LP.y + 36, n = (id, x, y, w, t1, t2, c = '') => `<g class="x15-tn ${c} ${hot.includes(id) ? 'on' : ''}" id="x15n${id}"><rect x="${x}" y="${y}" width="${w}" height="${t2 ? 40 : 28}" rx="8"/><text x="${x + w / 2}" y="${y + 18}" text-anchor="middle">${t1}</text>${t2 ? `<text class="s" x="${x + w / 2}" y="${y + 34}" text-anchor="middle">${t2}</text>` : ''}</g>`;
  const ar = (id, x1, y1, x2, y2, t) => `<g class="x15-ta ${hot.includes(id) ? 'on' : ''}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${(x1 + x2) / 2 + (x2 < x1 ? -8 : 8)}" y="${(y1 + y2) / 2}" text-anchor="${x2 < x1 ? 'end' : 'start'}">${t}</text></g>`;
  let s = n('q', X + 150, Y, 210, 'เอา golden unit ใส่', 'สถานีเดิม ผ่านไหม', 'q');
  s += ar('gp', X + 200, Y + 40, X + 120, Y + 72, 'ผ่าน') + ar('gf', X + 310, Y + 40, X + 390, Y + 72, 'ไม่ผ่าน');
  s += n('b', X + 10, Y + 74, 220, 'บอร์ดที่สงสัยไปลอง', 'อีกสถานี ผลเหมือนเดิม?') + n('c', X + 280, Y + 74, 220, 'เพิ่งเปลี่ยนโค้ดหรือเกณฑ์?', 'ดู git log กับ release note');
  s += ar('bf', X + 60, Y + 114, X + 50, Y + 150, 'fail') + ar('bp', X + 180, Y + 114, X + 190, Y + 150, 'ผ่าน') + ar('cy', X + 330, Y + 114, X + 320, Y + 150, 'ใช่') + ar('cn', X + 450, Y + 114, X + 460, Y + 150, 'ไม่');
  s += n('rB', X + 6, Y + 152, 90, 'บอร์ด', '', 'rb') + n('rS1', X + 144, Y + 152, 90, 'สถานี', '', 'rs') + n('rC', X + 276, Y + 152, 90, 'โค้ด', '', 'rc') + n('rS2', X + 414, Y + 152, 90, 'สถานี', '', 'rs');
  s += `<text class="x15-note" x="${X + 6}" y="${Y + 206}">สถานี = fixture, pogo pin, สาย, เครื่องวัด และ PC ของสถานีนั้น (แนวทางทั่วไป)</text>`;
  lp(api, 'แยกว่าเสียที่สถานี โค้ด หรือบอร์ด', s);
}

/* ---------- scene ---------- */
const tchip = (a, t, c) => a.chip(TM.x + 150, TM.y + 14, t, c);
const cchip = (a, t, c) => a.chip(CP.x + 150, CP.y + 14, t, c);
const hp = (api, ids) => api.qa('.x15-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => {
  const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c);
  const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0);
  if (w && x + dx + w > CP.x - 8) ch.setAttribute('transform', `translate(${Math.max(4, CP.x - 8 - w).toFixed(1)},${(y + dy - 14).toFixed(1)})`);
};
const M = {bs: 'A', bg: 'tray', run: '', res: {}, dirty: false, logFlow: false, logIcon: false};
let blink = 0, ph = 0;
function place(api, id, where) {
  const g = api.q('#' + id), [a, b] = I.P(...boardAt(where)), [a0, b0] = I.P(...boardAt('A'));
  g.setAttribute('transform', `translate(${(a - a0).toFixed(1)},${(b - b0).toFixed(1)})`);
}
async function move(api, id, from, to, ms = 1400) {
  const lift = p => [p[0], p[1], p[2] + 1.6];
  const pts = [boardAt(from), lift(boardAt(from)), lift(boardAt(to)), boardAt(to)].map(p => { const [a, b] = I.P(...p), [a0, b0] = I.P(...boardAt('A')); return [a - a0, b - b0]; });
  await api.along(api.q('#' + id), pts, ms);
}
function screen(api, st, txt, cls) { const e = api.q('#x15scr' + st); e.textContent = txt; e.setAttribute('class', 'x15-scrt ' + (cls || '')); api.q('#x15bd' + st).style.opacity = txt ? 1 : 0; }
function lamp(api, st, c) { api.q('#x15lamp' + st).setAttribute('class', 'x15-lamp ' + (c || '')); }
function frame(api, dt) {
  blink += dt; ph += dt * .0006;
  for (const st of ['A', 'B']) { const r = M.res[st]; if (M.run === st) lamp(api, st, Math.floor(blink / 200) % 2 ? 'run' : ''); else lamp(api, st, r === 'PASS' ? 'ok' : r === 'FAIL' ? 'bad' : ''); }
  const d = api.q('#x15dirt'); if (d) d.style.opacity = M.dirty ? (.55 + .45 * Math.sin(blink / 180)).toFixed(2) : 0;
  const cur = api.q('#x15cur'); if (cur) cur.style.opacity = Math.floor(blink / 500) % 2 ? 0 : 1;
  // log lines travel from the station PC to the log file icon
  const LF = api.q('#x15lgf'); if (LF) LF.style.opacity = M.logIcon ? 1 : 0;
  const L = api.q('#x15lg');
  if (M.logFlow && L) { const t = (ph * 2) % 1, [x1, y1] = I.P(4.2, .3, 2.4), [x2, y2] = I.P(5.6, -1.6, 2.6); L.setAttribute('transform', `translate(${(x1 + (x2 - x1) * t).toFixed(1)},${(y1 + (y2 - y1) * t).toFixed(1)})`); L.style.opacity = 1; }
  else if (L) L.style.opacity = 0;
  // pogo pins pulse while a station tests
  api.qa('.x15-pin').forEach((p, i) => { const on = M.run && p.dataset.s === M.run; p.setAttribute('class', 'x15-pin' + (on && Math.sin(blink / 150 + i) > 0 ? ' on' : '')); });
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
async function test(api, st, result, ms = 1600, label) {
  M.run = st; M.res[st] = ''; screen(api, st, 'testing…');
  await spin(api, ms); M.run = ''; M.res[st] = result; screen(api, st, `${label || ''}${result}`, result === 'PASS' ? 'ok' : 'bad'); frame(api, 0);
}

/* ---------- step setups ---------- */
function setup(api, k) {
  G.cu++; api.chip(null); hp(api, []); Object.assign(M, {bs: 'A', bg: 'tray', run: '', res: {}, dirty: false, logFlow: false, logIcon: k === 1});
  place(api, 'x15bs', 'A'); place(api, 'x15bg', 'tray'); screen(api, 'A', ''); screen(api, 'B', ''); frame(api, 0);
  lvl = 'DEBUG'; useR = true; tree = {golden: '', moved: '', changed: ''};
  if (k === 0) { CODE.set(api, 'fct.py (ตัวอย่าง)', FCT); TERM.set(api, 'เทอร์มินัลของสถานี A', ['$ ']); csvPanel(api, '', false); }
  if (k === 1) { CODE.set(api, 'fct.py: ส่วน logging', LOGCODE); TERM.set(api, 'เทอร์มินัลของสถานี A', ['$ ']); logPanel(api, 0); }
  if (k === 2) { CODE.set(api, 'fct.py (ตัวอย่าง)', FCT); TERM.set(api, 'เทอร์มินัลของสถานี A', ['$ ']); varsPanel(api, 0); }
  if (k === 3) { CODE.set(api, 'debug_notes.txt (จดทุกครั้งที่ลอง)', ['# จดทุกครั้งที่ลอง ผลไม่เปลี่ยนก็จด (ตัวอย่าง)']); TERM.set(api, 'ผลทดสอบจากสองสถานี', ['$ ']); treePanel(api); }
}

/* ---------- step cards ---------- */
let c0 = {raw: ''};
function card0(api) {
  const r = floatOf(c0.raw);
  api.cardA("ลองค่าในช่อง low แล้วดูว่า float() ทำอะไร", 'Python 3', `<div class="fin x15-fin"><label>ข้อความในช่อง low ของ limits.csv<input id="x15raw" value="${E(c0.raw)}" autocomplete="off" spellcheck="false" placeholder="(ว่าง)"></label></div>
    <div class="defs" style="padding-top:8px">${['', '3.20', ' 3.20 ', '3,20', 'N/A'].map(v => `<button data-v="${E(v)}" aria-pressed="${c0.raw === v}"><code>${E(JSON.stringify(v).replace(/^"|"$/g, "'"))}</code></button>`).join('')}</div>
    <p class="defnote"><code>float(row['low'])</code> → ${r.ok ? `ได้ <b>${E(pyFloat(r.v))}</b> ${api.res('ผ่านบรรทัด 17', 'ok')}${c0.raw !== c0.raw.trim() ? ' (float ตัดช่องว่างหัวท้ายให้เอง)' : ''}` : `<b class="x15-hot">${E(r.err)}</b>`}</p>`);
  const sync = () => { csvPanel(api, c0.raw, true); const f = api.q('#x15fl'); if (f) f.textContent = r.ok ? '' : r.err; };
  sync();
  api.A.oninput = e => { if (e.target.id !== 'x15raw') return; c0.raw = e.target.value; const pos = e.target.selectionStart; card0(api); const el = document.getElementById('x15raw'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; c0.raw = b.dataset.v; card0(api); };
}
function card1(api) {
  const th = LEVELS.find(l => l[0] === lvl)[1];
  api.cardA('ตั้งระดับ logging', 'บรรทัดไหนถูกเขียนลงไฟล์', `<div class="defs">${['DEBUG', 'INFO', 'WARNING', 'ERROR'].map(v => `<button data-l="${v}" aria-pressed="${lvl === v}">level=${v}${v === 'WARNING' ? ' (ค่าเริ่มต้น)' : ''}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0"><button data-r="1" aria-pressed="${useR}">'VOUT raw=%r'</button><button data-r="0" aria-pressed="${!useR}">'VOUT raw=%s'</button></div>
    <p class="defnote">${LOGLINES.slice(0, 3).map(([l, m]) => `${LEVELS.find(x => x[0] === l)[1] >= th ? api.res('เขียน', 'ok') : api.res('ไม่เขียน', 'may')} ${l} ${E(m ?? (useR ? "VOUT raw=''" : 'VOUT raw='))}`).join('<br>')}${!useR ? '<br><b class="x15-hot">%s พิมพ์ข้อความว่างออกมาเป็นช่องว่าง มองไม่เห็นว่าค่าว่าง</b>' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-l],[data-r]'); if (!b) return; if (b.dataset.l) lvl = b.dataset.l; else useR = b.dataset.r === '1'; card1(api); logPanel(api, 4); };
}
let pdbS = {state: 'start', shown: 0};
const PDBCMD = {
  c: s => s === 'start' ? [['(Pdb) c'], [{t: 'Traceback (most recent call last):  ... (ย่อ)', c: 'o'}, {t: "ValueError: could not convert string to float: ''", c: 'e'}, {t: 'Uncaught exception. Entering post mortem debugging', c: 'o'}, {t: "Running 'cont' or 'step' will restart the program", c: 'o'}, '> fct.py(17)load_limits()', "-> low = float(row['low'])"], 'pm']
    : s === 'pm' ? [['(Pdb) c'], [{t: 'Restarting fct.py with arguments:', c: 'o'}, '> fct.py(1)<module>()', '-> import csv'], 'start'] : null,
  prow: s => s === 'pm' ? [['(Pdb) p row'], [{t: "{'step': 'VOUT_3V3', 'low': '', 'high': '3.40'}", c: 'o'}], 'pm'] : [['(Pdb) p row'], [{t: "*** NameError: name 'row' is not defined", c: 'e'}], s],
  plow: s => s === 'pm' ? [["(Pdb) p row['low']"], [{t: "''", c: 'o'}], 'pm'] : [["(Pdb) p row['low']"], [{t: "*** NameError: name 'row' is not defined", c: 'e'}], s],
  w: s => s === 'pm' ? [['(Pdb) w'], [{t: '  fct.py(42)<module>()  (ย่อ path)', c: 'o'}, {t: '-> limits = load_limits("limits.csv")', c: 'o'}, '> fct.py(17)load_limits()', "-> low = float(row['low'])"], 'pm'] : [['(Pdb) w'], ['> fct.py(1)<module>()', '-> import csv'], s],
  q: s => [['(Pdb) q'], [{t: '$ ', c: ''}], 'quit']
};
function card2(api) {
  const dis = pdbS.state === 'quit';
  api.cardA('ลองสั่ง pdb', pdbS.state === 'pm' ? 'หยุดอยู่ที่จุดที่พัง (บรรทัด 17)' : pdbS.state === 'quit' ? 'ออกแล้ว กดเริ่มใหม่' : 'หยุดอยู่ที่บรรทัด 1', `<div class="defs">${[['c', 'c'], ['prow', 'p row'], ['plow', "p row['low']"], ['w', 'w'], ['q', 'q']].map(([k, t]) => `<button data-p="${k}" ${dis ? 'disabled' : ''}><code>${E(t)}</code></button>`).join('')}<button data-p="re">เริ่มใหม่: python3 -m pdb fct.py</button></div>
    <p class="defnote">${pdbS.state === 'pm' ? 'ตอนนี้อยู่ในโหมดหลังพัง ดูค่าตัวแปรได้ ถ้าสั่ง c จะเริ่มโปรแกรมใหม่' : pdbS.state === 'start' ? 'ตอนนี้ยังไม่ได้รันบรรทัดไหน ตัวแปร row จึงยังไม่มี ลองสั่ง c ให้รันจนพัง' : 'q ออกและหยุดโปรแกรม'} ส่วน <code>n</code> และ <code>s</code> ใช้ตอนเดินทีละบรรทัดก่อนพัง</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b || b.disabled) return;
    const k = b.dataset.p;
    if (k === 're') { pdbS = {state: 'start', shown: 0}; TERM.set(api, 'เทอร์มินัลของสถานี A', PDB.slice(0, 3)); CODE.hi(api, 0); varsPanel(api, 0); card2(api); return; }
    const r = PDBCMD[k](pdbS.state); if (!r) return;
    const [cmd, out, nx] = r; pdbS.state = nx;
    run(api, async t => { await TERM.type(api, cmd); cut(t); await TERM.type(api, out, true); cut(t); });
    if (nx === 'pm') { CODE.hi(api, LINE(17), LINE(17), 'bad'); varsPanel(api, k === 'prow' ? 3 : k === 'plow' ? 4 : Math.max(2, pdbS.shown)); pdbS.shown = k === 'prow' ? 3 : k === 'plow' ? 4 : Math.max(2, pdbS.shown); }
    if (k === 'w' && nx === 'pm') CODE.hi(api, LINE(42), LINE(42));
    if (nx === 'start') { CODE.hi(api, 0); varsPanel(api, 0); }
    card2(api);
  };
}
const SYM = [['ทุกสถานีพังหลังปล่อยเวอร์ชันใหม่', 'โค้ดหรือเกณฑ์', 'rC'], ['พังสถานีเดียว สถานีอื่นผ่าน', 'สถานีนั้น', 'rS2'], ['บอร์ดตัวเดียว fail ทุกสถานี', 'บอร์ด', 'rB'], ['ผ่านบ้าง fail บ้าง', 'การสัมผัส หรือ timing', '']];
let symK = 2;
function card3(api) {
  api.cardA('อาการบอกใบ้', 'กดอาการแล้วดูว่าน่าสงสัยอะไรก่อน', `<div class="defs">${SYM.map(([a], i) => `<button data-s="${i}" aria-pressed="${symK === i}">${a}</button>`).join('')}</div>
    <p class="defnote">น่าสงสัยก่อน: <b>${SYM[symK][1]}</b>${symK === 3 ? ' เช่น pogo pin สกปรกหรือสึก ค่าเพี้ยนได้ทั้งที่โค้ดไม่ผิด' : ''}<br>เป็นแนวทางทั่วไป ขั้นตอนจริงถามพี่ที่หน้างาน</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; symK = +b.dataset.s; card3(api); treePanel(api, SYM[symK][2] ? [SYM[symK][2]] : []); M.dirty = symK === 3; frame(api, 0); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x15hA']); M.run = 'A'; chipAt(a, [2, 1, 2.6], -60, -26, 'สถานี A รัน fct.py แล้วพัง', 'bad'); run(a, async t => { await TERM.type(a, TB); cut(t); M.run = ''; M.res.A = 'FAIL'; screen(a, 'A', 'ERROR', 'bad'); }); },
   a => { TERM.set(a, 'เทอร์มินัลของสถานี A', TB); TERM.hi(a, 6, 6, 'bad'); tchip(a, '1 อ่านก่อน: ชนิด error และสาเหตุ', 'bad'); a.log(['1', 'บรรทัดสุดท้าย', 'ValueError ... float: \'\'']); },
   a => { TERM.hi(a, 4, 5, 'y'); CODE.hi(a, LINE(17), LINE(17), 'bad'); tchip(a, '2 บรรทัดของเราที่พังจริง: line 17'); a.log(['2', 'File ตัวล่างสุดของเรา', 'line 17 ใน load_limits']); },
   a => { TERM.hi(a, 2, 3, 'b'); CODE.hi(a, LINE(42), LINE(42)); tchip(a, '3 ใครเรียกมา: line 42'); a.log(['3', 'บรรทัดที่สูงกว่า', 'line 42 เรียก load_limits']); },
   a => { csvPanel(a, '', true); CODE.hi(a, LINE(17), LINE(17), 'bad'); run(a, async t => { for (let k = 0; k < 6; k++) { a.q('#x15hot')?.classList.toggle('blink'); await a.sleep(500); cut(t); } }); a.chip(LP.x + 280, LP.y + 66, 'ช่อง low ว่าง', 'bad'); },
   a => { TERM.hi(a, 1, 1, 'y'); tchip(a, 'บรรทัดบนสุดมักเป็นโค้ดคนเรียก ไม่ใช่จุดที่พัง', 'may'); },
   a => { run(a, async t => { for (const [h, c] of [[6, 'bad'], [4, 'y'], [2, 'b']]) { TERM.hi(a, h, h + (h === 6 ? 0 : 1), c); await a.sleep(1300); cut(t); } }); tchip(a, 'ล่างขึ้นบน: ชนิด error, บรรทัดของเรา, ใครเรียก'); }],
  [a => { hp(a, ['x15hA']); M.logFlow = true; CODE.hi(a, 1, 3); a.chip(LP.x + 250, LP.y - 8, 'print หายไปกับหน้าจอ logging เขียนลงไฟล์'); },
   a => { CODE.hi(a, 1, 3); logPanel(a, 0); a.chip(LP.x + 250, LP.y - 8, 'ทุกบรรทัดมีเวลา ระดับ และข้อความ'); run(a, async t => { await TERM.type(a, ['$ python3 fct.py']); }); },
   a => { CODE.hi(a, 5, 6); run(a, async t => { logPanel(a, 1, 'INFO'); await a.sleep(1400); cut(t); logPanel(a, 2, 'DEBUG'); }); a.chip(LP.x + 250, LP.y - 8, "%r แสดงค่าว่างเป็น '' ให้เห็นชัด"); },
   a => { CODE.hi(a, 9, 11); M.run = 'A'; run(a, async t => { logPanel(a, 4, 'ERROR'); await TERM.type(a, [{t: 'Traceback (most recent call last): ...', c: 'o'}, {t: "ValueError: could not convert string to float: ''", c: 'e'}]); cut(t); M.run = ''; M.res.A = 'FAIL'; screen(a, 'A', 'ERROR', 'bad'); }); a.chip(LP.x + 250, LP.y - 8, 'log.exception เขียน traceback แล้ว raise ต่อ', 'bad'); },
   a => { run(a, async t => { for (const L of ['CRITICAL', 'ERROR', 'WARNING', 'INFO', 'DEBUG']) { logPanel(a, 4, L); await a.sleep(800); cut(t); } logPanel(a, 4); }); a.chip(LP.x + 250, LP.y - 8, 'จากหนักไปเบา: CRITICAL ERROR WARNING INFO DEBUG'); },
   a => { run(a, async t => { lvl = 'WARNING'; logPanel(a, 4); card1(a); await a.sleep(2400); cut(t); lvl = 'DEBUG'; logPanel(a, 4); card1(a); }); a.chip(LP.x + 250, LP.y - 8, 'ค่าเริ่มต้น WARNING ขึ้นไป  ตั้ง DEBUG เห็นครบ'); },
   a => { CODE.hi(a, 9, 11, 'bad'); a.chip(LP.x + 250, LP.y - 8, 'except: แล้ว pass = error หายเงียบ ได้ PASS ปลอม', 'bad'); },
   a => { M.logFlow = true; CODE.hi(a, 6); a.chip(LP.x + 250, LP.y - 8, 'เก็บ log ลงไฟล์ จดค่าดิบ อย่ากลืน error'); }],
  [a => { hp(a, ['x15hA']); CODE.hi(a, LINE(17)); tchip(a, 'หยุดโปรแกรมแล้วเข้าไปดูค่าเอง'); },
   a => { run(a, async t => { TERM.set(a, 'เทอร์มินัลของสถานี A', []); await TERM.type(a, PDB.slice(0, 3)); cut(t); TERM.hi(a, 0); }); CODE.hi(a, 0); tchip(a, 'breakpoint() หรือ python3 -m pdb fct.py'); },
   a => { M.run = 'A'; run(a, async t => { TERM.set(a, 'เทอร์มินัลของสถานี A', PDB.slice(0, 3)); await TERM.type(a, PDB.slice(3, 10), true); cut(t); M.run = ''; TERM.hi(a, 8, 9, 'bad'); CODE.hi(a, LINE(17), LINE(17), 'bad'); varsPanel(a, 2); }); tchip(a, 'c รันต่อ พังแล้ว pdb หยุดตรงจุดที่พัง', 'bad'); },
   a => { TERM.set(a, 'เทอร์มินัลของสถานี A', PDB.slice(0, 10), 9); CODE.hi(a, LINE(17), LINE(17), 'bad'); tchip(a, '-> คือบรรทัดที่จะรันต่อ: line 17'); },
   a => { run(a, async t => { TERM.set(a, 'เทอร์มินัลของสถานี A', PDB.slice(0, 10)); await TERM.type(a, PDB.slice(10, 12)); cut(t); TERM.hi(a, 11); varsPanel(a, 3); await a.sleep(1200); cut(t); varsPanel(a, 4); }); a.chip(LP.x + 250, LP.y - 8, "row['low'] เป็นข้อความว่าง", 'bad'); },
   a => { run(a, async t => { for (const [k, ln] of [['n', 18], ['s', 16], ['c', 17], ['w', 42], ['q', 17]]) { a.chip(LP.x + 250, LP.y - 8, { n: 'n: บรรทัดถัดไป', s: 's: ก้าวเข้าไปในฟังก์ชัน', c: 'c: รันต่อจนเจอจุดหยุดถัดไป', w: 'w: อยู่ตรงไหน ใครเรียกมา', q: 'q: ออกและหยุดโปรแกรม'}[k]); CODE.hi(a, LINE(ln)); await a.sleep(1300); cut(t); } }); },
   a => { run(a, async t => { await TERM.type(a, PDB.slice(12)); }); CODE.hi(a, -1); tchip(a, 'เอา breakpoint() ออกก่อน commit ไม่งั้นไลน์ค้าง', 'may'); }],
  [a => { hp(a, ['x15hA']); M.run = 'A'; run(a, async t => { await TERM.type(a, ['$ ./run_fct.sh SN0123  # สถานี A (ตัวอย่าง)']); cut(t); await test(a, 'A', 'FAIL', 1600, 'SN0123 '); cut(t); await TERM.type(a, [{t: 'VOUT_3V3 FAIL', c: 'e'}]); }); chipAt(a, [2, 1, 2.6], -60, -26, 'fail ไม่ได้แปลว่าบอร์ดเสียเสมอไป', 'may'); },
   a => { hp(a, ['x15hpins']); M.dirty = true; chipAt(a, [1.6, 1.4, 1], -80, 40, 'pogo pin สกปรกหรือสึก ค่าเพี้ยนได้', 'may'); },
   a => { M.dirty = false; hp(a, ['x15hA']); run(a, async t => { for (let k = 0; k < 3; k++) { await test(a, 'A', 'FAIL', 900, 'SN0123 '); cut(t); } }); CODE.set(a, 'debug_notes.txt (จดทุกครั้งที่ลอง)', ['# จดทุกครั้งที่ลอง ผลไม่เปลี่ยนก็จด (ตัวอย่าง)', '09:10 SN0123 fail VOUT_3V3 ที่ A  เกิดซ้ำ 3/3']); chipAt(a, [2, 1, 2.6], -60, -26, 'ทำให้เกิดซ้ำก่อน เกิดไม่ซ้ำ = ยังไม่รู้สาเหตุ'); },
   a => { treePanel(a, ['q']); hp(a, ['x15hA', 'x15htray']); run(a, async t => { await move(a, 'x15bs', 'A', 'tray2', 1200); cut(t); place(a, 'x15bs', 'tray2'); await move(a, 'x15bg', 'tray', 'A', 1200); cut(t); place(a, 'x15bg', 'A'); place(a, 'x15bs', 'tray2'); await test(a, 'A', 'PASS', 1600, 'golden '); cut(t); await TERM.type(a, ['$ ./run_fct.sh GOLDEN  # สถานี A', {t: 'ALL PASS', c: 'o'}]); CODE.st.L.push({t: '09:20 golden บน A  ผ่าน'}); CODE.set(a, CODE.st.L.length ? 'debug_notes.txt (จดทุกครั้งที่ลอง)' : '', CODE.st.L); }); chipAt(a, TRAY, -40, 30, 'golden unit: บอร์ดที่รู้ว่าดี'); },
   a => { treePanel(a, ['q', 'gp', 'b']); hp(a, ['x15hB']); run(a, async t => { place(a, 'x15bg', 'A'); await move(a, 'x15bs', 'tray2', 'B', 1500); cut(t); place(a, 'x15bs', 'B'); await test(a, 'B', 'FAIL', 1600, 'SN0123 '); cut(t); treePanel(a, ['q', 'gp', 'b', 'bf', 'rB']); await TERM.type(a, ['$ ./run_fct.sh SN0123  # สถานี B', {t: 'VOUT_3V3 FAIL', c: 'e'}]); CODE.set(a, 'debug_notes.txt (จดทุกครั้งที่ลอง)', CODE.st.L.concat([{t: '09:30 SN0123 ไป B  fail'}, {t: '=> สงสัยบอร์ด ส่งซ่อมพร้อมบันทึกนี้'}])); }); chipAt(a, [ST.B[0] + 2, 1, 2.6], -120, -26, 'ไปสถานีอื่นยัง fail = บอร์ด'); },
   a => { treePanel(a, ['q', 'gf', 'c', 'cy', 'cn', 'rC', 'rS2']); a.chip(LP.x + 250, LP.y - 8, 'golden ไม่ผ่าน: ดู git log กับ release note'); },
   a => { run(a, async t => { for (let k = 0; k < 4; k++) { symK = k; card3(a); treePanel(a, SYM[k][2] ? [SYM[k][2]] : []); M.dirty = k === 3; await a.sleep(1500); cut(t); } }); a.chip(LP.x + 250, LP.y - 8, 'อาการบอกใบ้ว่าควรสงสัยอะไรก่อน'); },
   a => { M.dirty = false; treePanel(a, ['q', 'gp', 'b', 'bf', 'rB']); a.chip(LP.x + 250, LP.y - 8, 'อย่าแก้เกณฑ์ให้กว้างขึ้นเพื่อให้ผ่าน', 'bad'); }]
];

/* ---------- lab: is it the station, the code or the board? ---------- */
const CASE = {
  board: {rep: ['FAIL', 'FAIL', 'FAIL', 'FAIL', 'FAIL'], gold: 'PASS', other: 'FAIL', log: ['a41c2e0 (2 สัปดาห์ก่อน) Raise PSU timeout to 5 s'], why: 'เกิดซ้ำทุกครั้ง golden ผ่านบนสถานี A แต่ SN0123 ไปสถานี B แล้วยัง fail ปัญหาจึงอยู่ที่บอร์ด'},
  station: {rep: ['FAIL', 'PASS', 'FAIL', 'FAIL', 'PASS'], gold: 'FAIL', other: 'PASS', log: ['a41c2e0 (2 สัปดาห์ก่อน) Raise PSU timeout to 5 s'], why: 'ผ่านบ้าง fail บ้าง golden ก็ไม่ผ่านบนสถานี A แต่ไม่มีการเปลี่ยนโค้ดหรือเกณฑ์ และ SN0123 ไปผ่านที่สถานี B ปัญหาจึงอยู่ที่สถานี A เช่น pogo pin'},
  code: {rep: ['FAIL', 'FAIL', 'FAIL', 'FAIL', 'FAIL'], gold: 'FAIL', other: 'FAIL', log: ['9be07f1 (เมื่อวาน) Raise VOUT_3V3 low to 3.25', 'a41c2e0 (2 สัปดาห์ก่อน) Raise PSU timeout to 5 s'], why: 'golden ก็ไม่ผ่าน และ SN0123 fail ทุกสถานี พร้อมกับมี commit เมื่อวานที่เปลี่ยนเกณฑ์ VOUT_3V3 จึงสงสัยโค้ดหรือเกณฑ์'}
};
const CK = ['board', 'station', 'code'], CKN = {board: 'บอร์ด', station: 'สถานี A', code: 'โค้ดหรือเกณฑ์'};
let LB = {c: '', did: [], notes: 0, verdict: '', widened: false, busy: false};
async function labAct(api, k) {
  if (!LB.c || LB.busy) return; LB.busy = true;
  const C = CASE[LB.c], note = t => { LB.notes++; api.log([LB.notes, t]); };
  try {
    if (!LB.did.includes(k)) LB.did.push(k);
    if (k === 'rep') {
      hp(api, ['x15hA']); place(api, 'x15bs', 'A'); M.bs = 'A'; place(api, 'x15bg', 'tray'); M.dirty = LB.c === 'station';
      await TERM.type(api, ['$ for i in 1 2 3 4 5; do ./run_fct.sh SN0123; done']);
      const out = []; for (const r of C.rep) { await test(api, 'A', r, 700, 'SN0123 '); out.push(r); }
      await TERM.type(api, [{t: out.join(' '), c: out.includes('PASS') ? 'o' : 'e'}]);
      note(`รันซ้ำบนสถานี A 5 รอบ: ${out.filter(x => x === 'FAIL').length}/5 fail${out.includes('PASS') ? ' (ผ่านบ้าง fail บ้าง)' : ''}`);
    }
    if (k === 'gold') {
      hp(api, ['x15hA', 'x15htray']); place(api, 'x15bs', 'tray2'); M.bs = 'tray2'; await move(api, 'x15bg', 'tray', 'A', 1100); place(api, 'x15bg', 'A');
      await test(api, 'A', C.gold, 1400, 'golden '); await TERM.type(api, ['$ ./run_fct.sh GOLDEN  # สถานี A', {t: C.gold === 'PASS' ? 'ALL PASS' : 'VOUT_3V3 FAIL', c: C.gold === 'PASS' ? 'o' : 'e'}]);
      await move(api, 'x15bg', 'A', 'tray', 900); place(api, 'x15bg', 'tray');
      note(`golden unit บนสถานี A: ${C.gold}`);
    }
    if (k === 'other') {
      hp(api, ['x15hB']); place(api, 'x15bg', 'tray'); await move(api, 'x15bs', M.bs, 'B', 1200); place(api, 'x15bs', 'B'); M.bs = 'B';
      await test(api, 'B', C.other, 1400, 'SN0123 '); await TERM.type(api, ['$ ./run_fct.sh SN0123  # สถานี B', {t: C.other === 'PASS' ? 'ALL PASS' : 'VOUT_3V3 FAIL', c: C.other === 'PASS' ? 'o' : 'e'}]);
      await move(api, 'x15bs', 'B', 'A', 1000); place(api, 'x15bs', 'A'); M.bs = 'A';
      note(`SN0123 ไปสถานี B: ${C.other}`);
    }
    if (k === 'log') {
      hp(api, []); await TERM.type(api, ['$ git log --oneline -2', ...C.log.map(t => ({t, c: 'o'}))]);
      note(C.log.length > 1 ? 'git log: มี commit เมื่อวานเปลี่ยนเกณฑ์ VOUT_3V3' : 'git log: ไม่มีการเปลี่ยนตั้งแต่ 2 สัปดาห์ก่อน');
    }
    if (k === 'wide') {
      LB.widened = true; await TERM.type(api, ['$ # แก้ low ของ VOUT_3V3 ให้กว้างขึ้นเพื่อให้ผ่าน', {t: 'ผ่านแล้ว แต่ของเสียจริงก็ผ่านไปถึงลูกค้าด้วย', c: 'e'}]);
      note('แก้เกณฑ์ให้กว้างขึ้น (ไม่ควรทำ)'); api.chip(LP.x + 250, LP.y - 8, 'แก้เกณฑ์ให้กว้างเพื่อให้ผ่าน = ของเสียหลุดถึงลูกค้า', 'bad');
    }
    labTree(api);
  } finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labTree(api) {
  if (!LB.c) { treePanel(api); return; }
  const C = CASE[LB.c], h = [];
  if (LB.did.includes('gold')) { h.push('q', C.gold === 'PASS' ? 'gp' : 'gf', C.gold === 'PASS' ? 'b' : 'c'); }
  if (LB.did.includes('gold') && C.gold === 'PASS' && LB.did.includes('other')) h.push(C.other === 'FAIL' ? 'bf' : 'bp', C.other === 'FAIL' ? 'rB' : 'rS1');
  if (LB.did.includes('gold') && C.gold !== 'PASS' && LB.did.includes('log')) h.push(C.log.length > 1 ? 'cy' : 'cn', C.log.length > 1 ? 'rC' : 'rS2');
  treePanel(api, h);
}
function labCard(api) {
  const dis = !LB.c || LB.verdict ? 'disabled' : '';
  const b = (k, t) => `<button data-a="${k}" ${dis} aria-pressed="${LB.did.includes(k)}">${t}</button>`;
  api.cardA('ไล่หาว่าเสียที่ไหน', !LB.c ? 'กดสุ่มเคสใหม่ก่อน' : 'ลองทีละอย่าง แล้วตอบ', `<div class="defs">${b('rep', 'รันซ้ำ 5 รอบบนสถานี A')}${b('gold', 'เอา golden unit ใส่สถานี A')}${b('other', 'เอา SN0123 ไปลองสถานี B')}${b('log', 'ดู git log กับ release note')}${b('wide', 'แก้เกณฑ์ให้กว้างขึ้น')}</div>
    <p class="defnote">สรุปว่าปัญหาอยู่ที่ไหน</p><div class="defs" style="padding-top:0">${CK.map(k => `<button data-v="${k}" ${dis} aria-pressed="${LB.verdict === k}">${CKN[k]}</button>`).join('')}</div>`);
  api.A.onclick = e => { const bt = e.target.closest('[data-a],[data-v]'); if (!bt || bt.disabled) return; if (bt.dataset.a) quiet(labAct(api, bt.dataset.a)); else { LB.verdict = bt.dataset.v; labCard(api); api.side(labSide(api)); } };
}
function labSide(api) {
  if (!LB.c) return '<div class="blk stepc"><h3><i>?</i>สถานี โค้ด หรือบอร์ด</h3><p>บอร์ด SN0123 fail บนสถานี A กด <b>สุ่มเคสใหม่</b> แล้วไล่หาสาเหตุด้วยปุ่มในการ์ด</p></div>';
  const ck = (ok, t) => `<li>${api.res(ok ? 'ทำแล้ว' : 'ยัง', ok ? 'ok' : 'may')} ${t}</li>`;
  let res = '';
  if (LB.verdict) { const ok = LB.verdict === LB.c; res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? E(CASE[LB.c].why) : 'ดูบันทึกที่จดไว้อีกครั้ง แล้วไล่ตามแผนผังทางซ้ายล่าง'}</p></div>`; }
  return `<div class="blk stepc"><h3><i>?</i>SN0123 fail บนสถานี A</h3><p>ลองทีละอย่าง ทุกครั้งระบบจดลงบันทึก แล้วเลือกคำตอบ</p></div>
    <div class="blk"><ul class="x15-ck">${ck(LB.did.includes('rep'), 'ทำให้เกิดซ้ำก่อน')}${ck(LB.did.includes('gold'), 'เอา golden unit ใส่สถานีเดิม')}${ck(LB.did.includes('other') || LB.did.includes('log'), 'ไล่ต่อตามผลของ golden')}${LB.widened ? `<li>${api.res('พลาด', 'bad')} แก้เกณฑ์ให้กว้างขึ้นเพื่อให้ผ่าน ของเสียจะหลุดถึงลูกค้า</li>` : ''}</ul></div>${res}`;
}

TDX.add({
  id: 'b2-15',
  title: 'debug โปรแกรมทดสอบ',
  sub: 'เมื่อโปรแกรมพังหรือบอร์ด fail แปลก ๆ ต้อง **หาให้เจอก่อนว่าปัญหาอยู่ที่ไหน** แล้วค่อยลงมือแก้ จะได้ไม่ส่งบอร์ดดีไปซ่อมหรือปล่อยของเสียผ่าน',
  cap: 'fct.py เลขบรรทัด serial SN0123 และ commit เป็นตัวอย่าง ลำดับแยกสถานี โค้ด และบอร์ดเป็นแนวทางทั่วไปตามหน้า 15 ขั้นตอนจริงให้ถามพี่ที่หน้างาน',
  alt: 'สถานีทดสอบสองสถานี A และ B มี fixture ที่มี pogo pin และจอ PC มีบอร์ดที่สงสัยกับ golden unit ทางขวาเป็นโค้ด fct.py และเทอร์มินัล ด้านซ้ายล่างเป็นไฟล์หรือแผนผัง',
  view: [1040, 610],
  css: `
#scene .x15-pan{fill:#1d2328;stroke:#0d1013}#scene .x15-pt{font:600 13px var(--mono);fill:#9fb0bf!important}
#scene .x15-cl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x15-cl.o{fill:#b9c3cc!important}#scene .x15-cl.e{fill:#ff8a8a!important;font-weight:600}
#scene .x15-cl .p{fill:#7fd39a}#scene .x15-cl .c{fill:#8fd8a8}#scene .x15-cl .s{fill:#f4c64e}#scene .x15-cl .k{fill:#8fb8ff}
#scene .x15-hl2{fill:#f4c64e;fill-opacity:.16;stroke:#f4c64e;stroke-width:1.2;transition:y .25s,height .25s}
#scene .x15-hl2.bad{fill:#ff6b6b;stroke:#ff8a8a}#scene .x15-hl2.b{fill:#6fb6ff;stroke:#8fc4ff}#scene .x15-hl2.y{fill:#f4c64e;stroke:#f4c64e}
#scene .x15-lp{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x15-lpt{font:700 14px var(--sans)}
#scene .x15-cell{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x15-cell.h{fill:var(--bsoft)}#scene .x15-cell.hot{fill:var(--rsoft);stroke:var(--r);stroke-width:2.4}#scene .x15-cell.hot.blink{stroke-width:4}
#scene .x15-ct{font:500 14px var(--mono)}#scene .x15-ct.h{font-weight:700;fill:var(--blue)!important}
#scene .x15-note{font:500 13px var(--sans);fill:var(--ink2)!important}#scene .x15-note.r{fill:var(--r)!important;font:600 13px var(--mono)}
#scene .x15-lv rect{fill:var(--soft);stroke:var(--line);stroke-width:1}#scene .x15-lv text{font:700 12.5px var(--mono);fill:var(--ink2)!important}#scene .x15-lv text.d{font:500 12.5px var(--sans)}
#scene .x15-lv.on rect{stroke-width:2}#scene .x15-lv.on.v rect{stroke:#7a4fc0}#scene .x15-lv.on.r rect{stroke:var(--r)}#scene .x15-lv.on.y rect{stroke:var(--y)}#scene .x15-lv.on.g rect{stroke:var(--g)}#scene .x15-lv.on.b rect{stroke:var(--blue)}
#scene .x15-lv.on text{fill:var(--ink)!important}#scene .x15-lv.hot rect{fill:var(--ysoft)}
#scene .x15-file{fill:#fbfbf6;stroke:#9aa0a6;stroke-width:1}#scene .x15-ft{font:700 12.5px var(--mono);fill:#333!important}
#scene .x15-fl{font:600 12px var(--mono);fill:#555!important;white-space:pre}#scene .x15-fl.m{font-weight:500;fill:#222!important}
#scene .x15-fl.r{fill:#c62828!important}#scene .x15-fl.g{fill:#1d7a45!important}#scene .x15-fl.b{fill:#2440c4!important}#scene .x15-fl.y{fill:#8a6200!important}
#scene .x15-var rect{fill:var(--soft);stroke:var(--line)}#scene .x15-var text{font:500 12.5px var(--mono);opacity:.25}#scene .x15-var text.k{font-weight:700;fill:var(--blue)!important}
#scene .x15-var.on text{opacity:1}#scene .x15-var.on.hot rect{fill:var(--rsoft);stroke:var(--r)}
#scene .x15-tn rect{fill:var(--pan);stroke:var(--line);stroke-width:1.4}#scene .x15-tn text{font:600 13px var(--sans)}#scene .x15-tn text.s{font:500 12px var(--sans);fill:var(--ink2)!important}
#scene .x15-tn.q rect{fill:var(--ysoft);stroke:var(--y)}#scene .x15-tn.on rect{stroke:var(--blue);stroke-width:3;fill:var(--bsoft)}
#scene .x15-tn.rb rect{fill:var(--rsoft);stroke:var(--r)}#scene .x15-tn.rs rect{fill:var(--ysoft);stroke:var(--y)}#scene .x15-tn.rc rect{fill:var(--bsoft);stroke:var(--blue)}
#scene .x15-tn.rb.on rect,#scene .x15-tn.rs.on rect,#scene .x15-tn.rc.on rect{stroke:var(--ink);stroke-width:3.4}
#scene .x15-ta line{stroke:var(--ink2);stroke-width:1.6}#scene .x15-ta text{font:600 12px var(--sans);fill:var(--ink2)!important}#scene .x15-ta.on line{stroke:var(--blue);stroke-width:3.2}#scene .x15-ta.on text{fill:var(--blue)!important}
#scene .x15-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x15-bdg rect{fill:#1d2328;stroke:#0d1013}#scene .x15-scrt{font:700 12.5px var(--mono);fill:#e8ecef!important}#scene .x15-scrt.bad{fill:#ff8a8a!important}#scene .x15-scrt.ok{fill:#7fd39a!important}
#scene .x15-lamp{fill:#3a3f45}#scene .x15-lamp.run{fill:var(--y)}#scene .x15-lamp.ok{fill:#36d46f}#scene .x15-lamp.bad{fill:#ff5050}
#scene .x15-pin{fill:#d9b44a;stroke:#7a5c10;stroke-width:.6}#scene .x15-pin.on{fill:#fff1a8}
#scene #x15dirt{fill:none;stroke:var(--r);stroke-width:2.4}
#scene .x15-tag{font:700 9.5px var(--sans)}
#scene .x15-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x15-sb{font:500 12px var(--sans);fill:var(--ink2)!important;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x15-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x15-hl.on{opacity:1}
#scene #x15lg rect{fill:#fbfbf6;stroke:#7a7f85}#scene #x15lg line{stroke:#7a7f85}
.x15-hot{color:var(--r);font-weight:700}
.mes td:first-child{width:auto;white-space:nowrap}
.fin{display:grid;gap:8px;padding:12px 16px 0}
.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x15-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'อ่าน traceback จากล่างขึ้นบน',
      say: ['เมื่อโปรแกรม Python พัง มันจะพิมพ์ข้อความยาว ๆ ที่เรียกว่า traceback ออกมา ดูเทอร์มินัลทางขวาล่างที่สถานี A เพิ่งรัน fct.py แล้วพัง',
        'traceback ต้องอ่านจากล่างขึ้นบน บรรทัดสุดท้ายบอกชนิดของ error และสาเหตุ ในตัวอย่างนี้คือ ValueError ที่แปลงข้อความว่างเป็นตัวเลขไม่ได้',
        'จากนั้นไล่ขึ้นไปหาบรรทัด File ตัวล่างสุดที่เป็นไฟล์ของเรา นั่นคือบรรทัดที่พังจริง คือบรรทัดที่สิบเจ็ดในฟังก์ชัน load_limits ดูบรรทัดสีแดงที่สว่างขึ้นในโค้ดด้านบน',
        'บรรทัดที่อยู่สูงกว่านั้นบอกว่าใครเรียกมา ในที่นี้คือบรรทัดที่สี่สิบสองซึ่งเรียก load_limits พร้อมชื่อไฟล์ limits.csv',
        'เมื่อรู้ว่าพังตอนแปลงค่า low ก็ไปดูไฟล์เกณฑ์ ดูช่อง low ของ VOUT_3V3 ในตาราง limits.csv ทางซ้ายล่างที่ว่างอยู่ ฟังก์ชัน float จึงแปลงไม่ได้',
        'มือใหม่มักอ่านแค่บรรทัดบนสุด ซึ่งมักเป็นโค้ดของคนเรียก ไม่ใช่จุดที่พัง จึงหาไม่เจอ',
        'จำไว้ว่าอ่าน traceback จากล่างขึ้นบน อ่านชนิดของ error ก่อน แล้วหาบรรทัดของเราที่พัง แล้วค่อยดูว่าใครเรียกมา'],
      p: 'Python พังแล้วพิมพ์ traceback ให้ **อ่านจากล่างขึ้นบน** บรรทัดสุดท้ายบอกชนิด error และสาเหตุ `File "..."` ตัวล่างสุดที่เป็นไฟล์ของเราคือบรรทัดที่พัง ส่วนบรรทัดที่สูงกว่าบอกว่าใครเรียกมา',
      photos: [],
      kv: [['1 บรรทัดสุดท้าย', 'ชนิด error และสาเหตุ'], ['2 File ตัวล่างสุดของเรา', 'บรรทัดที่พังจริง (line 17 ตัวอย่าง)'], ['3 บรรทัดที่สูงกว่า', 'ใครเรียกมา (line 42)'], ['สาเหตุในตัวอย่าง', "ช่อง low ใน limits.csv ว่าง `float('')` จึงแปลงไม่ได้"]],
      mis: ['อ่าน traceback แค่บรรทัดบนสุด บรรทัดนั้นมักเป็น **โค้ดคนเรียก** ไม่ใช่จุดที่พัง'],
      q: {q: 'อ่าน traceback เริ่มจากตรงไหน', o: ['บรรทัดบนสุด', 'บรรทัดสุดท้าย', 'บรรทัดตรงกลาง'], a: 1, w: 'บรรทัดสุดท้ายบอกชนิด error และสาเหตุ แล้วค่อยไล่ขึ้นไปหาบรรทัดของเรา'}},
    {t: 'logging แทน print',
      say: ['print พิมพ์ออกหน้าจอแล้วหายไป แต่ logging ตั้งให้เขียนลงไฟล์ได้ ในตัวอย่างนี้คือไฟล์ fct_debug.log ทำให้เปิดดูย้อนหลังได้ตอนที่ไลน์แจ้งปัญหา',
        'basicConfig ตั้งชื่อไฟล์ ตั้งระดับ และตั้งรูปแบบให้ทุกบรรทัดมีเวลา ระดับ และข้อความ ดูไฟล์ทางซ้ายล่างที่บรรทัดใหม่ถูกเขียนลงไป',
        'log.info จดว่าเริ่มทดสอบ serial ไหน ส่วน log.debug จดค่าดิบที่อ่านได้ โดยใช้เปอร์เซ็นต์ r ซึ่งทำให้ค่าว่างแสดงเป็นเครื่องหมายคำพูดสองตัว จึงเห็นได้ชัด',
        'ถ้าแปลงค่าไม่ได้ log.exception จะเขียนข้อความพร้อม traceback ลงไฟล์ แล้วคำสั่ง raise ส่ง error ต่อไป ไม่กลืนเงียบ',
        'ระดับของ log มีห้าระดับ จากหนักไปเบาคือ CRITICAL ERROR WARNING INFO และ DEBUG ดูแถบระดับที่สว่างทีละแถบ',
        'ถ้าไม่ได้ตั้งระดับ logging จะเขียนเฉพาะ WARNING ขึ้นไป บรรทัด INFO และ DEBUG จะหายไปจากไฟล์ ถ้าตั้งเป็น DEBUG จะเห็นครบทุกระดับ',
        'ระวังการเขียน except เปล่า ๆ แล้วตามด้วย pass เพราะ error จะหายเงียบ และผลทดสอบอาจออกมาเป็น PASS ปลอม',
        'จำไว้ว่าให้เก็บ log ลงไฟล์ จดค่าดิบด้วยเปอร์เซ็นต์ r และอย่ากลืน error'],
      p: '`logging` เขียนลงไฟล์ได้ มี **เวลาและระดับ** ทุกบรรทัด เปิดดูย้อนหลังได้ `%r` ทำให้เห็นค่าว่าง `log.exception` เขียน traceback ลงไฟล์ แล้ว `raise` ต่อ ไม่กลืนเงียบ',
      kv: [['ค่าเริ่มต้น', 'เขียนเฉพาะ WARNING ขึ้นไป'], ['level=logging.DEBUG', 'เห็นครบทุกระดับ'], ['%r', "เห็นค่าว่าง `''` หรือช่องว่างชัด"], ['log.exception', 'เขียน traceback ลงไฟล์ด้วย แล้ว `raise` ต่อ']],
      mis: ['`except:` เปล่าๆ แล้ว `pass` error หายเงียบ ผลทดสอบอาจออกมาเป็น **PASS ปลอม**'],
      q: {q: 'ไม่ได้ตั้ง level เลย log.info จะถูกเขียนลงไฟล์ไหม', o: ['เขียน', 'ไม่เขียน เพราะค่าเริ่มต้นคือ WARNING ขึ้นไป', 'เขียนเฉพาะตอน error'], a: 1, w: 'ค่าเริ่มต้นเขียนเฉพาะ WARNING ขึ้นไป ต้องตั้ง DEBUG ถึงจะเห็นครบ'}},
    {t: 'หยุดดูด้วย pdb',
      say: ['บางครั้งอ่าน traceback แล้วยังไม่รู้ว่าค่าตอนนั้นเป็นอะไร เราจึงให้โปรแกรมหยุดแล้วเข้าไปดูค่าเองด้วย debugger ของ Python ที่ชื่อ pdb',
        'วิธีแรกคือใส่ breakpoint ในบรรทัดที่สงสัยแล้วรันตามปกติ วิธีที่สองคือรัน python ขีด m pdb ตามด้วยชื่อไฟล์ ดูคำสั่งที่พิมพ์ในเทอร์มินัล',
        'pdb หยุดที่บรรทัดแรกก่อน พอพิมพ์ c ให้รันต่อ โปรแกรมก็พังที่เดิม แล้ว pdb จะหยุดตรงจุดที่พังให้เราดู',
        'บรรทัดที่ขึ้นต้นด้วยลูกศรคือบรรทัดที่จะรันต่อ ซึ่งก็คือบรรทัดที่สิบเจ็ดที่แปลงค่า low',
        'พิมพ์ p row เพื่อดูค่าตัวแปร row จะเห็นทันทีว่า low เป็นข้อความว่าง ส่วน high เป็น 3.40 ดูตารางตัวแปรทางซ้ายล่าง',
        'คำสั่งที่ใช้บ่อยคือ n ไปบรรทัดถัดไป s ก้าวเข้าไปในฟังก์ชัน c รันต่อจนเจอจุดหยุดถัดไป w ดูว่าอยู่ตรงไหนและใครเรียกมา และ q ออกและหยุดโปรแกรม',
        'IDE อย่าง VS Code ก็หยุดดูค่าแบบเดียวกันนี้ได้ แต่ต้องจำเอา breakpoint ออกก่อน commit ไม่อย่างนั้นโปรแกรมในไลน์จะค้างรอคนพิมพ์'],
      p: 'ใส่ `breakpoint()` ตรงที่สงสัย หรือรัน `python -m pdb fct.py` ถ้าพังจะ **หยุดตรงจุดที่พัง** ให้พิมพ์ `p row` ดูค่า คำสั่งหลักคือ `n` `s` `c` `p` `w` `q`',
      kv: [['n / s', 'บรรทัดถัดไป / ก้าวเข้าไปในฟังก์ชัน'], ['c', 'รันต่อจนเจอจุดหยุดถัดไป'], ['p ชื่อ', 'พิมพ์ค่าตัวแปร'], ['w / q', 'อยู่ตรงไหน ใครเรียกมา / ออกและหยุดโปรแกรม']],
      mis: ['ลืมเอา `breakpoint()` ออกก่อน commit โปรแกรมในไลน์จะ **ค้างรอคนพิมพ์**'],
      q: {q: 'อยากรู้ว่าตัวแปร row มีค่าอะไรตอนที่หยุด ต้องพิมพ์อะไร', o: ['n', 'p row', 'q'], a: 1, w: 'p ตามด้วยชื่อตัวแปรใช้พิมพ์ค่าออกมาดู'}},
    {t: 'สถานี โค้ด หรือบอร์ด',
      say: ['บอร์ด fail ไม่ได้แปลว่าบอร์ดเสียเสมอไป ปัญหาอาจอยู่ที่สถานี โค้ด หรือบอร์ดก็ได้ ต้องแยกให้ได้ก่อนส่งไปซ่อม',
        'สถานีในที่นี้หมายถึงทุกอย่างของสถานีนั้น ทั้ง fixture pogo pin สาย เครื่องวัด และ PC ดู pogo pin สีทองใต้บอร์ด ถ้าสกปรกหรือสึก ค่าก็เพี้ยนได้ทั้งที่โค้ดไม่ผิด',
        'ก่อนอื่นต้องทำให้เกิดซ้ำให้ได้ เพราะถ้ายังเกิดไม่ซ้ำ แปลว่ายังไม่รู้สาเหตุ อย่าเพิ่งแก้ และจดทุกอย่างที่ลองไว้ แม้ผลจะไม่เปลี่ยนก็จด',
        'จากนั้นสลับทีละอย่าง เริ่มจากเอา golden unit ซึ่งเป็นบอร์ดที่รู้ว่าดี ใส่สถานีเดิม ดูบอร์ดป้ายสีทองที่ย้ายเข้าไปในสถานี A',
        'ถ้า golden ผ่าน ให้เอาบอร์ดที่สงสัยไปลองอีกสถานี ถ้ายัง fail เหมือนเดิมแปลว่าเป็นที่บอร์ด แต่ถ้าผ่านแปลว่าเป็นที่สถานีเดิม',
        'ถ้า golden ไม่ผ่านบนสถานีเดิม ให้ดูว่าเพิ่งเปลี่ยนโค้ดหรือเกณฑ์หรือเปล่า โดยดู git log กับ release note ถ้าใช่ก็สงสัยโค้ด ถ้าไม่ใช่ก็สงสัยสถานี',
        'อาการก็ช่วยบอกใบ้ได้ ถ้าทุกสถานีพังหลังปล่อยเวอร์ชันใหม่ให้สงสัยโค้ดหรือเกณฑ์ ถ้าพังสถานีเดียวให้สงสัยสถานีนั้น ถ้าบอร์ดตัวเดียว fail ทุกสถานีให้สงสัยบอร์ด และถ้าผ่านบ้าง fail บ้างให้สงสัยการสัมผัสหรือ timing',
        'อย่าแก้เกณฑ์ให้กว้างขึ้นเพื่อให้ผ่านแทนการหาสาเหตุ เพราะของเสียจะหลุดไปถึงลูกค้า'],
      p: 'บอร์ด fail ไม่ได้แปลว่าบอร์ดเสียเสมอไป ทำให้เกิดซ้ำก่อน แล้ว **สลับทีละอย่าง** เอา golden unit ใส่สถานีเดิม และเอาบอร์ดที่สงสัยไปสถานีอื่น เพื่อแยกสถานี โค้ด และบอร์ด',
      photos: [{f: 'pogo_pins.jpg', t: 'pogo pin แบบต่าง ๆ ปลายสปริงพวกนี้แตะ test pad ถ้าสกปรกหรือสึก ค่าเพี้ยนได้ทั้งที่โค้ดไม่ผิด'}, {f: 'test_pad.jpg', t: 'วงกลมสีแดงคือ test pad จุดที่ปลาย pogo pin มาแตะ ถ้าผิวตรงนี้สกปรก การสัมผัสก็ไม่ดี'}],
      kv: [['ทุกสถานีพังหลังปล่อยเวอร์ชันใหม่', 'สงสัยโค้ดหรือเกณฑ์'], ['พังสถานีเดียว สถานีอื่นผ่าน', 'สงสัยสถานีนั้น'], ['บอร์ดตัวเดียว fail ทุกสถานี', 'สงสัยบอร์ด'], ['ผ่านบ้าง fail บ้าง', 'การสัมผัส หรือ timing']],
      mis: ['แก้เกณฑ์ให้กว้างขึ้นเพื่อให้ผ่าน แทนที่จะหาสาเหตุ แบบนี้ **ของเสียหลุดถึงลูกค้า**', 'เดาแล้วแก้หลายจุดพร้อมกัน จะไม่รู้ว่าอันไหนได้ผล'],
      q: {q: 'golden unit ผ่านบนสถานีเดิม แต่บอร์ดที่สงสัยไปลองอีกสถานีก็ยัง fail สงสัยอะไร', o: ['สถานี', 'บอร์ด', 'โค้ด'], a: 1, w: 'สถานีเดิมทดสอบ golden ผ่าน และบอร์ดนี้ fail ทุกสถานี ปัญหาจึงอยู่ที่บอร์ด'}}
  ],
  draw(api) {
    I = api.iso(30, 120, 56);
    const {P, fy, fx, text, line, path, cbox, pts} = I;
    const hl = (id, a) => `<polygon class="x15-hl" id="${id}" points="${pts(a)}"/>`;
    const r3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-1, 13, -1, 6);
    // two stations: bench, fixture plate with pogo pins, PC screen with status
    for (const st of ['A', 'B']) {
      const [ox] = ST[st];
      s += cbox(ox, 0, 0, 5, 3.2, .8, '#c3c8cc');
      s += cbox(ox + .4, .4, .8, 3, 2.4, .18, '#2b2f34');
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const [x, y] = P(ox + .9 + i * .65, .85 + j * .62, .98);
        s += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y - 7).toFixed(1)}" style="stroke:#b28d2a;stroke-width:2"/><ellipse class="x15-pin" data-s="${st}" cx="${x.toFixed(1)}" cy="${(y - 7).toFixed(1)}" rx="2.6" ry="1.5"/>`;
      }
      // monitor on the back right of the bench
      s += cbox(ox + 3.6, .15, .8, 1.25, .15, 1.3, '#2a2e33') + fy(.3, ox + 3.7, ox + 4.75, .95, 1.98, 'x15-scr');
      { const [x, y] = P(ox + 4.2, .2, 2.45); s += `<g class="x15-bdg" id="x15bd${st}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})" style="opacity:0"><rect x="-66" y="-14" width="132" height="24" rx="5"/><text class="x15-scrt" id="x15scr${st}" x="0" y="3" text-anchor="middle"></text></g>`; }
      { const [x, y] = P(ox + 4.9, 3.2, .55); s += `<circle class="x15-lamp" id="x15lamp${st}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }
      s += text(ox + 2.5, 3.2, 0, `สถานี ${st}`, 'x15-lb', 22);
      s += hl('x15h' + st, r3(ox - .1, -.1, ox + 5.1, 3.3, .85));
    }
    { const [x, y] = P(1.55, 1.47, .98); s += `<ellipse id="x15dirt" cx="${x.toFixed(1)}" cy="${(y - 7).toFixed(1)}" rx="9" ry="6" style="opacity:0"/>`; }
    s += hl('x15hpins', r3(.4, .4, 3.4, 2.8, 1));
    // tray in front
    s += cbox(3.6, 3.9, 0, 5.4, 2.0, .3, '#5b6168') + text(6.3, 5.9, 0, 'ถาดพักบอร์ด: golden กับบอร์ดที่สงสัย', 'x15-sb', 18);
    s += hl('x15htray', r3(3.5, 3.8, 9.1, 6.0, .35));
    // boards: the suspect one (red tag) and the golden unit (gold tag), drawn at station A then moved
    const bd = (id, col, tag, tcol) => { const [x0, y0, z0] = boardAt('A'); const [tx, ty] = P(x0 + 1.2, y0 + 1.6, z0 + .2); return `<g id="${id}">${cbox(x0, y0, z0, 2.5, 1.8, .09, '#1f6b3a')}${I.ic(x0 + .5, y0 + .45, .9, .8, '', {z: z0 + .09, pins: 5, quad: true})}${I.smdR(x0 + 1.7, y0 + .5, z0 + .09, '102', {L: .5, W: .25, fs: 5})}<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)})"><rect x="-24" y="-9" width="48" height="15" rx="3" style="fill:${col};stroke:#00000055"/><text class="x15-tag" x="0" y="2" text-anchor="middle" style="fill:${tcol}">${tag}</text></g></g>`; };
    s += bd('x15bg', '#f2c94c', 'golden', '#3a2900') + bd('x15bs', '#e0453b', 'SN0123', '#fff');
    // log file icon (step 2)
    { const [x, y] = P(5.6, -1.6, 2.6); s += `<g id="x15lgf" style="opacity:0"><rect x="${(x - 12).toFixed(1)}" y="${(y - 16).toFixed(1)}" width="26" height="32" rx="2" style="fill:#fbfbf6;stroke:#7a7f85"/><text class="x15-sb" x="${(x + 2).toFixed(1)}" y="${(y + 30).toFixed(1)}" text-anchor="middle">fct_debug.log</text></g>`; }
    s += `<g id="x15lg" style="opacity:0"><rect x="-7" y="-4" width="14" height="8" rx="1"/><line x1="-4" y1="0" x2="4" y2="0"/></g>`;
    // flat panels
    s += CODE.draw() + TERM.draw();
    s += `<rect class="x15-lp" x="${LP.x}" y="${LP.y}" width="${LP.w}" height="${LP.h}" rx="6"/><text class="x15-lpt" id="x15lt" x="${LP.x + 14}" y="${LP.y + 22}"></text><g id="x15lb"></g>`;
    return s;
  },
  before(api, k) {
    setup(api, k);
    c0 = {raw: ''}; pdbS = {state: 'start', shown: 0}; symK = 2;
    if (k === 0) api.cardB('อ่านตามลำดับนี้', 'traceback ตัวอย่างจากหน้า 15', api.logTable(['ลำดับ', 'ดูตรงไหน', 'ได้อะไร'], 'กด PLAY'));
    if (k === 1) api.cardB('ระดับของ logging', 'จากหน้า 15', `<div class="mes"><table><tbody>${LEVELS.map(([n, , d]) => `<tr><td><code>${n}</code></td><td>${d}</td></tr>`).join('')}</tbody></table></div>`);
    if (k === 2) api.cardB('คำสั่ง pdb', 'จากหน้า 15', '<div class="mes"><table><tbody><tr><td><code>n</code> / <code>s</code></td><td>บรรทัดถัดไป / ก้าวเข้าไปในฟังก์ชัน</td></tr><tr><td><code>c</code></td><td>รันต่อจนเจอจุดหยุดถัดไป</td></tr><tr><td><code>p ชื่อ</code></td><td>พิมพ์ค่าตัวแปร</td></tr><tr><td><code>w</code> / <code>q</code></td><td>อยู่ตรงไหน ใครเรียกมา / ออกและหยุดโปรแกรม</td></tr></tbody></table></div>');
    if (k === 3) api.cardB('วงรอบการ debug', 'จากหน้า 15', '<div class="mes"><table><tbody><tr><td>1</td><td>ทำให้เกิดซ้ำ</td></tr><tr><td>2</td><td>ตีวงให้แคบ</td></tr><tr><td>3</td><td>แก้จุดเดียว</td></tr><tr><td>4</td><td>ยืนยันซ้ำ ยังไม่หายให้วนใหม่</td></tr></tbody></table></div>');
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    M.run = ''; M.logFlow = false; frame(api, 0); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      const L = [a => { hp(a, ['x15hA']); chipAt(a, [2, 1, 2.6], -60, -26, 'SN0123 fail บนสถานี A', 'bad'); M.run = 'A'; quiet(spin(a, 4000).then(() => { M.run = ''; frame(a, 0); })); },
        a => { treePanel(a, ['q']); a.chip(LP.x + 250, LP.y - 8, 'สลับทีละอย่าง แล้วจดทุกครั้ง'); quiet(spin(a, 4000)); },
        a => { M.dirty = true; hp(a, ['x15hpins']); chipAt(a, [1.6, 1.4, 1], -80, 40, 'ผ่านบ้าง fail บ้าง: การสัมผัสหรือ timing', 'may'); quiet(spin(a, 4000).then(() => { M.dirty = false; frame(a, 0); })); },
        a => { hp(a, []); a.chip(LP.x + 250, LP.y - 8, 'อย่าแก้เกณฑ์ให้กว้างเพื่อให้ผ่าน', 'bad'); }];
      L[i]?.(api); return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'หาว่าเสียที่ไหน', run: 'สุ่มเคสใหม่',
    photos: [{f: 'pogo_pins.jpg', t: 'ถ้าผลผ่านบ้าง fail บ้าง ให้นึกถึงปลาย pogo pin แบบนี้ที่อาจสกปรกหรือสึก'}],
    say: ['ห้องนี้มีบอร์ด SN0123 ที่ fail บนสถานี A กดสุ่มเคสใหม่ แล้วหาว่าปัญหาอยู่ที่สถานี โค้ด หรือบอร์ด',
      'เริ่มจากรันซ้ำเพื่อดูว่าเกิดซ้ำไหม แล้วสลับทีละอย่างตามปุ่มในการ์ด ทุกครั้งที่ลอง ระบบจะจดลงบันทึกให้',
      'ถ้าผลผ่านบ้าง fail บ้าง ให้นึกถึงการสัมผัสของ pogo pin หรือ timing',
      'อย่ากดแก้เกณฑ์ให้กว้างขึ้นเพื่อให้ผ่าน แล้วเลือกคำตอบเมื่อมีหลักฐานพอ'],
    enter(api) {
      setup(api, 3); LB = {c: '', did: [], notes: 0, verdict: '', widened: false, busy: false};
      CODE.set(api, 'fct.py (ตัวอย่าง)', FCT); TERM.set(api, 'เทอร์มินัล', ['$ ']);
      api.cardB('บันทึกสิ่งที่ลอง', 'จดทุกครั้ง ผลไม่เปลี่ยนก็จด', api.logTable(['#', 'ลองอะไร ได้ผลอะไร'], 'ยังไม่ได้ลอง'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      G.cu++; setup(api, 3); CODE.set(api, 'fct.py (ตัวอย่าง)', FCT);
      LB = {c: CK[Math.floor(Math.random() * 3)], did: [], notes: 0, verdict: '', widened: false, busy: false};
      api.cardB('บันทึกสิ่งที่ลอง', 'จดทุกครั้ง ผลไม่เปลี่ยนก็จด', api.logTable(['#', 'ลองอะไร ได้ผลอะไร'], 'ยังไม่ได้ลอง'));
      TERM.set(api, 'เทอร์มินัล', ['# เคสใหม่: SN0123 fail VOUT_3V3 บนสถานี A (ตัวอย่าง)']);
      labCard(api); api.side(labSide(api));
      hp(api, ['x15hA']); M.dirty = false;
      await test(api, 'A', 'FAIL', 1800, 'SN0123 ');
      await TERM.type(api, ['$ ./run_fct.sh SN0123', {t: 'VOUT_3V3 FAIL', c: 'e'}]);
      api.chip(LP.x + 250, LP.y - 8, 'ลองทีละอย่างจากปุ่มในการ์ด');
    }
  }
});
}
