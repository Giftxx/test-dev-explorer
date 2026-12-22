/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 01 สรุป datalog ด้วย pandas
   Facts: TestBench/handbook/summary2/p01_pandas.py (read_csv, Series, NaN, filter with & | and brackets,
   groupby yield per station counted per test, value_counts, drop_duplicates first pass / final).
   Real computation: the page's 8-row datalog (editable) is filtered, grouped and de-duplicated in JS exactly the
   way pandas does it, and printed in pandas' own text layout. The lab runs the same pipeline on a longer shift. */
{
const NS = 'x201';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- the page's datalog (ตัวอย่าง) ---------- */
const BASE = [['08:01', 'SN01', 'FCT-1', 'PASS', ''], ['08:03', 'SN02', 'FCT-1', 'FAIL', 'VOUT_LOW'],
  ['08:04', 'SN03', 'FCT-2', 'PASS', ''], ['08:06', 'SN04', 'FCT-2', 'FAIL', 'FAN_RPM'],
  ['08:07', 'SN02', 'FCT-2', 'PASS', ''], ['08:09', 'SN05', 'FCT-1', 'PASS', ''],
  ['08:10', 'SN06', 'FCT-1', 'FAIL', 'VOUT_LOW'], ['08:12', 'SN07', 'FCT-2', 'PASS', '']];
const HEAD = ['time', 'serial', 'station', 'result', 'fail_code'];
const CODES = ['VOUT_LOW', 'FAN_RPM'];
let DATA = BASE.map(r => [...r]);

/* ---------- pandas, done by hand ---------- */
const pct1 = v => (v * 100).toFixed(1) + '%';
function decs(vals) { for (let d = 1; d <= 6; d++) if (vals.every(v => Math.abs(+v.toFixed(d) - v) < 1e-9)) return d; return 6; }
function calc(rows) {
  const st = {}; rows.forEach(r => { const g = st[r[2]] || (st[r[2]] = {t: 0, p: 0}); g.t++; if (r[3] === 'PASS') g.p++; });
  const names = Object.keys(st).sort();
  const fails = rows.filter(r => r[3] === 'FAIL');
  const vc = {}; fails.forEach(r => { if (r[4]) vc[r[4]] = (vc[r[4]] || 0) + 1; });
  const vcs = Object.entries(vc).sort((a, b) => b[1] - a[1]);
  const ord = rows.map((r, i) => i).sort((a, b) => rows[a][0].localeCompare(rows[b][0]) || a - b);
  const seen = new Set(), first = [], lastAt = {};
  ord.forEach(i => { const s = rows[i][1]; if (!seen.has(s)) { seen.add(s); first.push(i); } lastAt[s] = i; });
  const final = ord.filter(i => lastAt[rows[i][1]] === i);
  const okOf = ids => ids.filter(i => rows[i][3] === 'PASS').length;
  return {st, names, fails, vcs, first, final, boards: seen.size, fp: okOf(first), fn: okOf(final)};
}
function stText(c) {
  const ys = c.names.map(n => c.st[n].p / c.st[n].t), d = Math.max(2, decs(ys));
  const W = Math.max(7, ...c.names.map(n => n.length)), cols = [['tested', c.names.map(n => String(c.st[n].t))], ['passed', c.names.map(n => String(c.st[n].p))], ['yield', ys.map(y => y.toFixed(d))]];
  const w = cols.map(([h, v]) => Math.max(h.length, ...v.map(x => x.length)));
  return [' '.repeat(W) + cols.map(([h], k) => '  ' + h.padStart(w[k])).join(''), 'station'.padEnd(W),
    ...c.names.map((n, i) => n.padEnd(W) + cols.map(([, v], k) => '  ' + v[i].padStart(w[k])).join(''))];
}
function vcText(c) {
  if (!c.vcs.length) return ['Series([], Name: count, dtype: int64)'];
  const W = Math.max(...c.vcs.map(v => v[0].length)), V = Math.max(...c.vcs.map(v => String(v[1]).length));
  return ['fail_code', ...c.vcs.slice(0, 5).map(([k, v]) => k.padEnd(W) + '    ' + String(v).padStart(V)), 'Name: count, dtype: int64'];
}

/* ---------- code shown in the scene (page box 5) ---------- */
const CODE = [
  "import pandas as pd",
  "",
  "df = pd.read_csv('results.csv', parse_dates=['time'])  # ไฟล์ตัวอย่าง",
  "print(df.shape)                        # (8, 5) = 8 แถว 5 คอลัมน์",
  "print(df.head())                       # ดู 5 แถวแรกก่อนทุกครั้ง",
  "",
  "fails = df[df['result'] == 'FAIL']",
  "f1 = df[(df['station'] == 'FCT-1') & (df['result'] == 'FAIL')]",
  "df['ok'] = df['result'] == 'PASS'       # คอลัมน์ใหม่ True/False",
  "st = df.groupby('station').agg(tested=('ok', 'count'),",
  "                               passed=('ok', 'sum'))",
  "st['yield'] = st['passed'] / st['tested']",
  "print(st)",
  "",
  "print(fails['fail_code'].value_counts().head(5))",
  "df = df.sort_values('time')               # เรียงตามเวลาก่อน",
  "first = df.drop_duplicates(subset='serial', keep='first')",
  "final = df.drop_duplicates(subset='serial', keep='last')",
  "print(f\"first pass {first['ok'].mean():.1%}\")",
  "print(f\"final {final['ok'].mean():.1%}\")"];

/* ---------- flat dark panes: code and screen output ---------- */
const PN = {};
function hlLine(s) {
  let o = '', i = 0, buf = '';
  const flush = () => { if (buf) { o += esc(buf); buf = ''; } };
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') { let j = i + 1; while (j < s.length && s[j] !== c) j++; flush(); o += `<tspan class="${NS}-s">${esc(s.slice(i, j + 1))}</tspan>`; i = j + 1; continue; }
    if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) { flush(); o += `<tspan class="${NS}-c">${esc(s.slice(i))}</tspan>`; i = s.length; break; }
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
function paneSVG(key, x, y, w, h, title, lh = 18) {
  const n = Math.floor((h - 34) / lh); PN[key] = {x, y, w, h, lh, n, lines: [], off: 0, hi: -1, hy: null, tok: 0};
  let s = `<g class="${NS}-pane"><rect class="${NS}-pb" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><line class="${NS}-pl" x1="${x}" y1="${y + 25}" x2="${x + w}" y2="${y + 25}"/>`;
  s += ['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${x + 14 + i * 13}" cy="${y + 12.5}" r="4.2" style="fill:${c}"/>`).join('');
  s += `<text class="${NS}-pt" id="${NS}-${key}-t" x="${x + 58}" y="${y + 17}">${esc(title)}</text>`;
  s += `<rect class="${NS}-hi" id="${NS}-${key}-hi" x="${x + 4}" y="${y + 30}" width="${w - 8}" height="${lh}" rx="3" style="opacity:0"/>`;
  for (let i = 0; i < n; i++) s += `<text class="${NS}-tl" id="${NS}-${key}-${i}" x="${x + 12}" y="${y + 30 + lh * i + lh * .72}"></text>`;
  return s + '</g>';
}
function paneDraw(api, key) { const p = PN[key]; for (let i = 0; i < p.n; i++) { const e = api.q(`#${NS}-${key}-${i}`); if (e) e.innerHTML = lineHTML(p.lines[p.off + i]); } }
function paneTitle(api, key, t) { const e = api.q(`#${NS}-${key}-t`); if (e) e.textContent = t; }
function paneSet(api, key, lines, off = 0) { const p = PN[key]; p.tok++; p.lines = lines.map(l => typeof l === 'string' ? {t: l} : l); p.off = off; paneDraw(api, key); paneHi(api, key, -1); }
function paneHi(api, key, i, moveMs = 320) {
  const p = PN[key], el = api.q(`#${NS}-${key}-hi`); if (!el) return;
  p.hi = i; if (i < 0) { el.style.opacity = 0; return; }
  if (i < p.off || i >= p.off + p.n) { p.off = Math.max(0, Math.min(i - 2, p.lines.length - p.n)); paneDraw(api, key); }
  const ty = p.y + 30 + (i - p.off) * p.lh, y0 = +el.getAttribute('y');
  el.style.opacity = 1;
  fire(api.tween(moveMs, e => el.setAttribute('y', (y0 + (ty - y0) * e).toFixed(1))));
}
const codeLines = () => CODE.map((t, i) => ({k: 'code', t, n: i + 1}));
async function paneType(api, key, L, ms = 22) {
  const p = PN[key], tok = ++p.tok, full = L.t;
  p.lines.push({...L, t: ''}); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n;
  const at = p.lines.length - 1;
  for (let k = 0; k <= full.length; k += 3) { if (tok !== p.tok) return; p.lines[at].t = full.slice(0, k); paneDraw(api, key); await api.sleep(ms); }
  if (tok !== p.tok) return; p.lines[at].t = full; paneDraw(api, key);
}
async function panePrint(api, key, lines, gap = 90, tok0) {
  const p = PN[key], tok = tok0 ?? p.tok;
  for (const l of lines) { if (tok !== p.tok) return; p.lines.push(typeof l === 'string' ? {t: l} : l); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n; paneDraw(api, key); await api.sleep(gap); }
}

/* ---------- the DataFrame panel (flat table) ---------- */
const TB = {x: 372, y: 262, w: 658, h: 340};
const CW = [30, 56, 56, 66, 58, 92], XC = [];
CW.reduce((x, w, i) => (XC[i] = x, x + w), TB.x + 12);
const EXW = 78, EXX = XC[5] + CW[5], RH = 25, HY = TB.y + 36, RY = HY + RH;
const SIDE = {x: EXX + EXW + 14, y: TB.y + 34, w: TB.x + TB.w - (EXX + EXW + 14) - 10};
let TV;
function tvReset(n = 0) { TV = {rows: DATA.map((r, i) => ({d: i, y: i, o: i < n ? 1 : 0})), ex: null, hiCol: -1, hi: new Set(), strike: new Set(), grp: false, scan: -1, note: '', foot: '', dim: new Set(), src: DATA}; }
function tvDraw(api) {
  const g = api.q(`#${NS}-tbl`); if (!g) return;
  const rows = TV.src;
  let s = '';
  const cell = (x, w, y, t, cls) => `<text class="${NS}-td ${cls || ''}" x="${x + 6}" y="${y + 17}">${esc(t)}</text>`;
  if (TV.hiCol >= 0) { const x = TV.hiCol === 6 ? EXX : XC[TV.hiCol], w = TV.hiCol === 6 ? EXW : CW[TV.hiCol]; s += `<rect class="${NS}-colhi" x="${x}" y="${HY}" width="${w}" height="${RH * (1 + Math.max(1, TV.rows.filter(r => r.o > .05).length))}" rx="3"/>`; }
  s += `<rect class="${NS}-th" x="${XC[0]}" y="${HY}" width="${XC[5] + CW[5] - XC[0] + (TV.ex ? EXW : 0)}" height="${RH}"/>`;
  HEAD.forEach((h, i) => { s += `<text class="${NS}-thx" x="${XC[i + 1] + 6}" y="${HY + 17}">${h}</text>`; });
  if (TV.ex) s += `<text class="${NS}-thx ${NS}-exh" x="${EXX + 6}" y="${HY + 17}">${esc(TV.ex.name)}</text>`;
  if (TV.scan >= 0) s += `<rect class="${NS}-scan" x="${XC[0]}" y="${(RY + TV.scan * RH).toFixed(1)}" width="${XC[5] + CW[5] - XC[0] + (TV.ex ? EXW : 0)}" height="${RH}"/>`;
  TV.rows.forEach((R, slot) => {
    if (R.o <= .01) return;
    const r = rows[R.d], y = RY + R.y * RH, cls = [];
    if (TV.grp) cls.push(r[2] === 'FCT-1' ? 'g1' : 'g2');
    if (TV.hi.has(R.d)) cls.push('hot');
    s += `<g style="opacity:${R.o.toFixed(2)}" class="${NS}-tr ${cls.join(' ')}"><rect class="${NS}-trb" x="${XC[0]}" y="${y.toFixed(1)}" width="${XC[5] + CW[5] - XC[0] + (TV.ex ? EXW : 0)}" height="${RH}"/>`;
    s += cell(XC[0], CW[0], y, R.lbl != null ? (R.lbl < 0 ? '...' : String(R.lbl)) : String(R.d), `${NS}-ix`);
    r.forEach((v, i) => { const nan = i === 4 && !v; s += cell(XC[i + 1], CW[i + 1], y, nan ? 'NaN' : v, nan ? `${NS}-nan` : v === 'FAIL' || (i === 4 && v) ? `${NS}-bad` : ''); });
    if (TV.ex && TV.ex.n > slot) { const v = TV.ex.vals[R.d]; s += `<text class="${NS}-td ${v ? `${NS}-tru` : `${NS}-fal`}" x="${EXX + 6}" y="${(y + 17).toFixed(1)}">${v ? 'True' : 'False'}</text>`; }
    if (TV.strike.has(R.d)) s += `<line class="${NS}-strike" x1="${XC[0] + 2}" y1="${(y + RH / 2).toFixed(1)}" x2="${EXX + (TV.ex ? EXW : 0) - 4}" y2="${(y + RH / 2).toFixed(1)}"/>`;
    s += '</g>';
  });
  if (TV.foot) s += `<text class="${NS}-foot" x="${XC[0]}" y="${TB.y + TB.h - 8}">${esc(TV.foot)}</text>`;
  g.innerHTML = s;
}
const tvAll = (api) => { TV.rows.forEach((R, i) => { R.y = i; R.o = 1; }); tvDraw(api); };
// put the rows in `keep` at the top (in order), fade the others, animated
function tvFilter(api, keep, ms = 900) {
  const from = TV.rows.map(R => ({y: R.y, o: R.o}));
  let k = 0; const to = TV.rows.map(R => keep.includes(R.d) ? {y: keep.indexOf(R.d), o: 1} : {y: R.y, o: 0});
  void k;
  return api.tween(ms, e => { TV.rows.forEach((R, i) => { R.y = from[i].y + (to[i].y - from[i].y) * e; R.o = from[i].o + (to[i].o - from[i].o) * e; }); tvDraw(api); });
}
function tvRestore(api, ms = 600) { return tvFilter(api, TV.rows.map(R => R.d), ms); }

/* ---------- right side of the table: groups, value_counts bars, first/final ---------- */
function sideDraw(api, kind, k = 1) {
  const g = api.q(`#${NS}-side`); if (!g) return;
  const c = calc(DATA), {x, y, w} = SIDE;
  let s = '';
  if (kind === 'grp' || kind === 'all') {
    s += `<text class="${NS}-sh" x="${x}" y="${y + 6}">groupby('station')</text>`;
    c.names.forEach((n, gi) => {
      const yy = y + 18 + gi * 76, rs = DATA.filter(r => r[2] === n), col = gi ? 'g2' : 'g1';
      s += `<rect class="${NS}-gb ${col}" x="${x}" y="${yy}" width="${w}" height="64" rx="6"/><text class="${NS}-gn" x="${x + 10}" y="${yy + 20}">${n}</text>`;
      rs.forEach((r, j) => { if (j / rs.length > k) return; const cx = x + 18 + j * 24, ok = r[3] === 'PASS'; s += `<circle class="${NS}-pf ${ok ? 'p' : 'f'}" cx="${cx}" cy="${yy + 43}" r="9"/><text class="${NS}-pft" x="${cx}" y="${yy + 47.5}" text-anchor="middle">${ok ? 'P' : 'F'}</text>`; });
      if (k >= 1) s += `<text class="${NS}-gy" x="${x + w - 10}" y="${yy + 20}" text-anchor="end">${c.st[n].p}/${c.st[n].t} = ${(c.st[n].p / c.st[n].t).toFixed(2)}</text>`;
    });
  }
  if (kind === 'vc' || kind === 'all') {
    const y0 = y + 188, max = Math.max(1, ...c.vcs.map(v => v[1]));
    s += `<text class="${NS}-sh" x="${x}" y="${y0}">value_counts()</text><line class="${NS}-ax" x1="${x}" y1="${y0 + 108}" x2="${x + w}" y2="${y0 + 108}"/>`;
    c.vcs.slice(0, 3).forEach(([n, v], i) => {
      const bw = 52, bx = x + 8 + i * (bw + 10), h = 78 * v / max * (kind === 'vc' ? k : 1);
      s += `<rect class="${NS}-bar ${i ? 'b2' : ''}" x="${bx}" y="${(y0 + 108 - h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}"/><text class="${NS}-bv" x="${bx + bw / 2}" y="${(y0 + 102 - h).toFixed(1)}" text-anchor="middle">${v}</text><text class="${NS}-bn" x="${bx + bw / 2}" y="${y0 + 124}" text-anchor="middle">${n}</text>`;
    });
    if (!c.vcs.length) s += `<text class="${NS}-bn" x="${x}" y="${y0 + 60}">ไม่มีแถว FAIL</text>`;
  }
  if (kind === 'ff') {
    const box = (yy, t, a, b, cls) => `<rect class="${NS}-gb ${cls}" x="${x}" y="${yy}" width="${w}" height="70" rx="6"/><text class="${NS}-gn" x="${x + 10}" y="${yy + 22}">${t}</text><text class="${NS}-big ${cls}" x="${x + 10}" y="${yy + 54}">${a}/${b} = ${pct1(a / b)}</text>`;
    s += `<text class="${NS}-sh" x="${x}" y="${y + 6}">drop_duplicates('serial')</text>`;
    s += `<text class="${NS}-gn" x="${x}" y="${y + 34}">แถว ${DATA.length} แถว   บอร์ด ${c.boards} ตัว</text>`;
    if (k >= 1) s += box(y + 50, "keep='first'  first pass", c.fp, c.boards, 'fr');
    if (k >= 2) s += box(y + 132, "keep='last'  final", c.fn, c.boards, 'fn');
    if (k >= 3) s += `<text class="${NS}-gn r" x="${x}" y="${y + 228}">ถ้านับแถวเป็นบอร์ด</text><text class="${NS}-gn r" x="${x}" y="${y + 248}">${DATA.filter(r => r[3] === 'PASS').length}/${DATA.length} = ${pct1(DATA.filter(r => r[3] === 'PASS').length / DATA.length)}  ผิด</text>`;
  }
  g.innerHTML = s;
}

/* ---------- iso scene: two FCT stations write rows to results.csv on the PC ---------- */
let I;
const STN = [{n: 'FCT-1', x: 0, y: 0}, {n: 'FCT-2', x: 0, y: 4.6}];
const PCP = [5.6, 6.6];
const cableOf = i => { const s = STN[i]; return [[s.x + 3.4, s.y + 1.5, .05], [4.6, s.y + 1.5, .05], [4.6, 7.9, .05], [PCP[0] - .4, 7.9, .05]]; };
function stationSVG(i) {
  const {x, y, n} = STN[i], {cbox, P, ic, smdR, mlcc} = I, f = v => v.toFixed(1);
  let s = `<g id="${NS}-st${i}">`;
  s += `<polygon class="${NS}-sel" id="${NS}-sh${i}" points="${I.pts([[x - .3, y - .3, 0], [x + 3.7, y - .3, 0], [x + 3.7, y + 3.3, 0], [x - .3, y + 3.3, 0]])}"/>`;
  s += cbox(x, y, 0, 3.4, 3, 1.1, '#5b636c') + cbox(x + .2, y + .2, 1.1, 3.0, 2.6, .22, '#2b2f34');
  s += cbox(x + .55, y + .5, 1.32, 2.3, 1.9, .08, '#1f6b3a') + ic(x + 1.25, y + .9, .8, .8, '', {z: 1.4, pins: 4, H: .2});
  s += smdR(x + .8, y + 2.0, 1.4, '', {L: .45, W: .22, H: .08}) + mlcc(x + 2.3, y + .8, 1.4, {L: .4, W: .22, H: .12});
  // small result display on the right face
  s += I.fx(x + 3.4, y + .3, y + 2.3, .28, .86, `${NS}-lcd`);
  const [tx, ty] = P(x + 3.4, y + 1.3, .46);
  s += `<text class="${NS}-lcdt" id="${NS}-lcd${i}" x="${f(tx)}" y="${f(ty)}" text-anchor="middle">READY</text>`;
  const [lx, ly] = P(x + 3.4, y + 2.65, .58);
  s += `<circle class="${NS}-led" id="${NS}-led${i}" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`;
  const [nx, ny] = P(x, y + 1.5, 1.4);
  s += `<text class="nm" x="${f(nx - 30)}" y="${f(ny - 4)}" text-anchor="end">${n}</text>`;
  return s + '</g>';
}
function pcSVG() {
  const [x, y] = PCP, {cbox, P, fy} = I, f = v => v.toFixed(1);
  let s = cbox(x - .4, y - .2, 0, 3.8, 3.0, .9, '#a88f6a');
  s += cbox(x + 1.3, y + .8, .9, .5, .4, .5, '#2a2e33') + cbox(x + .1, y + .9, 1.4, 3.0, .22, 2.3, '#24282d');
  s += fy(y + 1.12, x + .22, x + 2.98, 1.52, 3.58, `${NS}-mon`);
  const [tx, ty] = P(x + 1.6, y + 1.12, 3.15), [cx, cy] = P(x + 1.6, y + 1.12, 2.45), [lx, ly] = P(x + 1.6, y + 1.12, 1.85);
  s += `<text class="${NS}-mont" x="${f(tx)}" y="${f(ty)}" text-anchor="middle">CSV</text><text class="${NS}-monn" id="${NS}-monn" x="${f(cx)}" y="${f(cy)}" text-anchor="middle"></text><text class="${NS}-mons" id="${NS}-mons" x="${f(lx)}" y="${f(ly)}" text-anchor="middle"></text>`;
  s += cbox(x + .4, y + 1.7, .9, 2.0, .7, .08, '#d9dbde');
  const [nx, ny] = P(x + 3.4, y + 1.4, 0);
  s += `<text class="sb" x="${f(nx + 8)}" y="${f(ny + 4)}">PC ของไลน์</text><text class="sb" x="${f(nx + 8)}" y="${f(ny + 22)}">เก็บ results.csv</text>`;
  return s;
}
const scr = pts => pts.map(p => I.P(...p));
function lcd(api, i, t, cls) { const e = api.q(`#${NS}-lcd${i}`); if (!e) return; e.textContent = t; e.setAttribute('class', `${NS}-lcdt ${cls || ''}`); }
function led(api, i, on, cls) { const e = api.q(`#${NS}-led${i}`); if (e) e.setAttribute('class', `${NS}-led ${on ? cls || 'on' : ''}`); }
function stHi(api, ids) { [0, 1].forEach(i => api.q(`#${NS}-sh${i}`)?.classList.toggle('on', ids.includes(i))); }
function monSet(api, a, b) { const n = api.q(`#${NS}-monn`), s = api.q(`#${NS}-mons`); if (n) n.textContent = a; if (s) s.textContent = b || ''; }

// one test result: station shows PASS/FAIL, a row packet runs along the cable to the PC
async function sendRow(api, d, onArrive) {
  const r = d, i = r[2] === 'FCT-1' ? 0 : 1, pk = api.q(`#${NS}-pk${(sendRow.n = (sendRow.n || 0) + 1) % 6}`);
  lcd(api, i, 'TEST', ''); led(api, i, true, 'run'); await api.sleep(260);
  lcd(api, i, r[3], r[3] === 'FAIL' ? 'bad' : 'ok'); led(api, i, true, r[3] === 'FAIL' ? 'bad' : 'on');
  if (pk) { pk.style.opacity = 1; pk.setAttribute('class', `${NS}-pk ${r[3] === 'FAIL' ? 'bad' : ''}`); await api.along(pk, scr(cableOf(i)), 700, true); pk.style.opacity = 0; }
  onArrive?.();
}

/* ---------- ambient motion: rows keep being read, LEDs blink, the code cursor breathes ---------- */
const AM = {scan: false, blink: true, t: 0};
function frame(api, dt) {
  AM.t += dt;
  if (AM.blink) [0, 1].forEach(i => { const e = api.q(`#${NS}-led${i}`); if (e && !/bad|on|run/.test(e.getAttribute('class'))) e.style.opacity = (.35 + .65 * Math.abs(Math.sin(AM.t / 600 + i))).toFixed(2); else if (e) e.style.opacity = 1; });
  const hi = api.q(`#${NS}-code-hi`); if (hi) hi.style.fillOpacity = (.55 + .45 * Math.abs(Math.sin(AM.t / 500))).toFixed(2);
  if (AM.scan && TV) { const vis = TV.rows.filter(R => R.o > .5).length || 1; TV.scan = (AM.t / 420) % vis; tvDraw(api); } else if (TV && TV.scan >= 0) { TV.scan = -1; tvDraw(api); }
}
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; frame(api, d); }); } while (talking()); }

/* ---------- states ---------- */
function rawLines(rows) { return [{t: HEAD.join(','), k: 'h'}, ...rows.map(r => ({t: r.join(','), k: 'o'}))]; }
function setStep(api, k) {
  AM.scan = false; tvReset(k === 0 ? 0 : 8); TV.src = DATA;
  paneSet(api, 'code', codeLines(), [0, 0, 6, 9][k]);
  if (k === 0) { paneTitle(api, 'out', 'results.csv'); paneSet(api, 'out', rawLines([])); monSet(api, '0', 'แถว'); }
  else { paneTitle(api, 'out', 'ผลที่จอ (python)'); paneSet(api, 'out', []); monSet(api, String(DATA.length), 'แถว'); }
  if (k >= 2) { TV.ex = {name: 'ok', vals: DATA.map(r => r[3] === 'PASS'), n: 99}; }
  if (k === 3) TV.foot = `${DATA.length} rows × ${TV.ex ? 6 : 5} columns`;
  else if (k > 0) TV.foot = `${DATA.length} rows × ${TV.ex ? 6 : 5} columns`;
  sideDraw(api, k === 2 ? 'none' : k === 3 ? 'ff' : 'none', 0);
  [0, 1].forEach(i => { lcd(api, i, 'READY'); led(api, i, false); });
  stHi(api, []); tvDraw(api);
}

/* ---------- cards ---------- */
function cardB(api) {
  const c = calc(DATA);
  api.cardB('สรุปจาก datalog ตอนนี้', 'คำนวณใหม่ทุกครั้งที่แก้', `<div class="kv" style="padding:4px 16px 12px">
    <div>จำนวน</div><div>${DATA.length} แถว บอร์ด ${c.boards} ตัว</div>
    ${c.names.map(n => `<div>yield ${n}</div><div>${c.st[n].p} ÷ ${c.st[n].t} = <b>${(c.st[n].p / c.st[n].t).toFixed(2)}</b> (นับต่อครั้ง)</div>`).join('')}
    <div>fail code อันดับแรก</div><div>${c.vcs.length ? `<code>${c.vcs[0][0]}</code> ${c.vcs[0][1]} ครั้ง` : 'ไม่มี'}</div>
    <div>first pass</div><div>${c.fp} ÷ ${c.boards} = <b>${pct1(c.fp / c.boards)}</b></div><div>final</div><div>${c.fn} ÷ ${c.boards} = <b>${pct1(c.fn / c.boards)}</b></div></div>`);
}
let C0 = {col: 'result', n: 5};
function card0(api) {
  const cols = ['shape', 'head', ...HEAD];
  let out;
  if (C0.col === 'shape') out = [`(${DATA.length}, 5)`];
  else if (C0.col === 'head') { out = [['', ...HEAD]]; DATA.slice(0, C0.n).forEach((r, i) => out.push([String(i), ...r.map((v, j) => j === 4 && !v ? 'NaN' : v)])); const w = out[0].map((_, j) => Math.max(...out.map(r => r[j].length))); out = out.map(r => r.map((v, j) => v.padStart(w[j])).join('  ')); }
  else { const j = HEAD.indexOf(C0.col), vals = DATA.map(r => r[j] || 'NaN'), w = Math.max(...vals.map(v => v.length)); out = DATA.map((r, i) => String(i).padEnd(5) + vals[i].padStart(w)); out.push(`Name: ${C0.col}, dtype: str`); }
  const lab = c => c === 'shape' ? 'df.shape' : c === 'head' ? `df.head(${C0.n})` : `df['${c}']`;
  api.cardA('ลองสั่งดูตาราง', 'กดเลือกคำสั่ง', `<div class="defs">${cols.map(c => `<button data-c="${c}" aria-pressed="${C0.col === c}">${lab(c)}</button>`).join('')}</div>
   ${C0.col === 'head' ? `<label class="${NS}-sl">n <input id="${NS}-hn" type="range" min="1" max="8" value="${C0.n}"> <b>${C0.n}</b></label>` : ''}
   <pre class="${NS}-pre">${esc(out.join('\n'))}</pre>
   <p class="defnote">${C0.col === 'shape' ? 'ได้ (แถว, คอลัมน์) ตารางนี้มี ' + DATA.length + ' แถว 5 คอลัมน์' : C0.col === 'head' ? 'head() ไม่ใส่ตัวเลขจะได้ 5 แถวแรก ดูก่อนทุกครั้งว่าคอลัมน์และค่าหน้าตาถูกต้อง' : C0.col === 'fail_code' ? 'ช่องว่างในไฟล์ถูกอ่านเป็น NaN แปลว่าไม่มีค่า' : 'ดึงคอลัมน์เดียวได้ Series ตัวเลขซ้ายคือ index ของแถว'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; C0.col = b.dataset.c; card0(api); const j = HEAD.indexOf(C0.col); TV.hiCol = j >= 0 ? j + 1 : -1; TV.hi = new Set(C0.col === 'head' ? DATA.slice(0, C0.n).map((_, i) => i) : []); tvAll(api); };
  api.A.oninput = e => { if (e.target.id !== `${NS}-hn`) return; C0.n = +e.target.value; card0(api); TV.hi = new Set(DATA.slice(0, C0.n).map((_, i) => i)); tvDraw(api); document.getElementById(`${NS}-hn`)?.focus(); };
}
let C1 = {st: 'FCT-1', res: 'FAIL', op: '&', bad: false};
function filt(rows, o) {
  const a = r => o.st === 'any' || r[2] === o.st, b = r => o.res === 'any' || r[3] === o.res;
  return rows.map((r, i) => i).filter(i => o.op === '&' ? a(rows[i]) && b(rows[i]) : a(rows[i]) || b(rows[i]));
}
function code1(o) {
  const A = `df['station'] == '${o.st}'`, B = `df['result'] == '${o.res}'`;
  if (o.st === 'any' && o.res === 'any') return 'df';
  if (o.st === 'any') return `df[${B}]`;
  if (o.res === 'any') return `df[${A}]`;
  return o.bad ? `df[${A} ${o.op} ${B}]` : `df[(${A}) ${o.op} (${B})]`;
}
function card1(api) {
  const both = C1.st !== 'any' && C1.res !== 'any', err = both && C1.bad, keep = err ? [] : filt(DATA, C1.st === 'any' || C1.res === 'any' ? {...C1, op: '&'} : C1);
  const sel = (id, v, opts) => `<select id="${id}">${opts.map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  api.cardA('สร้างเงื่อนไขกรองเอง', 'ผลคำนวณจาก 8 แถวตัวอย่าง', `<div class="${NS}-row">station ${sel(NS + '-fs', C1.st, [['any', 'ไม่สน'], ['FCT-1', 'FCT-1'], ['FCT-2', 'FCT-2']])}
     ${sel(NS + '-fo', C1.op, [['&', '& (และ)'], ['|', '| (หรือ)']])} result ${sel(NS + '-fr', C1.res, [['any', 'ไม่สน'], ['PASS', 'PASS'], ['FAIL', 'FAIL']])}</div>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-fb" ${C1.bad ? 'checked' : ''}> ลืมวงเล็บ</label>
   <pre class="${NS}-pre">${esc(code1(C1))}\n${err ? 'TypeError  (เพราะ Python คิด & ก่อนการเปรียบเทียบ ==)' : keep.length ? keep.map(i => `${i}  ${DATA[i].map(v => v || 'NaN').join('  ')}`).join('\n') : 'Empty DataFrame (ไม่มีแถวที่ตรง)'}</pre>
   <p class="defnote">${err ? api.res('ผิด', 'bad') + ' ใส่วงเล็บครอบแต่ละเงื่อนไขทุกครั้ง' : `เหลือ <b>${keep.length}</b> จาก ${DATA.length} แถว ${C1.op === '|' && both ? 'เครื่องหมาย | เก็บแถวที่จริงข้อใดข้อหนึ่ง' : both ? 'เครื่องหมาย & เก็บแถวที่จริงทั้งสองข้อ' : ''}`}</p>`);
  api.A.onchange = e => {
    const id = e.target.id; if (id === NS + '-fs') C1.st = e.target.value; else if (id === NS + '-fr') C1.res = e.target.value; else if (id === NS + '-fo') C1.op = e.target.value; else if (id === NS + '-fb') C1.bad = e.target.checked; else return;
    card1(api); const both2 = C1.st !== 'any' && C1.res !== 'any', k2 = both2 && C1.bad ? [] : filt(DATA, both2 ? C1 : {...C1, op: '&'});
    TV.ex = null; TV.hi = new Set(); fire(tvFilter(api, k2, 500)); TV.foot = both2 && C1.bad ? 'TypeError' : `${k2.length} rows × 5 columns`;
  };
}
function editTable(api, title, extra) {
  return `<div class="mes ${NS}-ed"><table><thead><tr><th>#</th><th>time</th><th>serial</th><th>station</th><th>result</th><th>fail_code</th></tr></thead><tbody>${DATA.map((r, i) => `<tr><td>${i}</td><td>${r[0]}</td><td>${r[1]}</td>
    <td><button data-st="${i}">${r[2]}</button></td><td><button data-r="${i}" class="${r[3] === 'FAIL' ? 'f' : 'p'}">${r[3]}</button></td>
    <td>${r[3] === 'FAIL' ? `<button data-fc="${i}">${r[4]}</button>` : '<span class="' + NS + '-nan2">NaN</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="defs"><button data-add="1">เพิ่มแถวสอบซ้ำ</button>${DATA.length > 2 ? '<button data-del="1">ลบแถวสุดท้าย</button>' : ''}<button data-reset="1">กลับเป็นข้อมูลในหน้า</button></div>${extra(calc(DATA))}`;
}
function editHandlers(api, redraw) {
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.r != null) { const r = DATA[+d.r]; r[3] = r[3] === 'PASS' ? 'FAIL' : 'PASS'; r[4] = r[3] === 'FAIL' ? 'VOUT_LOW' : ''; }
    else if (d.fc != null) { const r = DATA[+d.fc]; r[4] = CODES[(CODES.indexOf(r[4]) + 1) % CODES.length]; }
    else if (d.st != null) { const r = DATA[+d.st]; r[2] = r[2] === 'FCT-1' ? 'FCT-2' : 'FCT-1'; }
    else if (d.del) DATA.pop();
    else if (d.add) {
      const lastT = DATA.reduce((m, r) => r[0] > m ? r[0] : m, '08:00'), [h, m] = lastT.split(':').map(Number), t = h * 60 + m + 2;
      const fl = DATA.find(r => r[3] === 'FAIL' && !DATA.some(q => q[1] === r[1] && q[0] > r[0]));
      const sn = fl ? fl[1] : 'SN' + String(DATA.length + 1).padStart(2, '0');
      DATA.push([`${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, sn, fl && fl[2] === 'FCT-1' ? 'FCT-2' : 'FCT-1', 'PASS', '']);
    } else if (d.reset) DATA = BASE.map(r => [...r]);
    else return;
    redraw();
  };
}
function card2(api) {
  api.cardA('แก้ datalog แล้วดู groupby กับ value_counts', 'กดที่ station result หรือ fail_code', editTable(api, '', c => `<pre class="${NS}-pre">${esc(stText(c).join('\n'))}\n\n${esc(vcText(c).join('\n'))}</pre>`));
  editHandlers(api, () => { card2(api); cardB(api); TV = null; tvReset(DATA.length); TV.ex = {name: 'ok', vals: DATA.map(r => r[3] === 'PASS'), n: 99}; TV.grp = true; TV.foot = `${DATA.length} rows × 6 columns`; tvDraw(api); sideDraw(api, 'all'); });
}
function card3(api) {
  api.cardA('แก้ datalog แล้วดู first pass กับ final', 'บอร์ดที่สอบซ้ำมีหลายแถว', editTable(api, '', c => `<div class="${NS}-res"><div><span>first pass</span><b class="g">${pct1(c.fp / c.boards)}</b><small>${c.fp} ÷ ${c.boards} บอร์ด</small></div><div><span>final</span><b class="v">${pct1(c.fn / c.boards)}</b><small>${c.fn} ÷ ${c.boards} บอร์ด</small></div><div><span>นับแถวเป็นบอร์ด (ผิด)</span><b class="r">${pct1(DATA.filter(r => r[3] === 'PASS').length / DATA.length)}</b><small>${DATA.filter(r => r[3] === 'PASS').length} ÷ ${DATA.length} แถว</small></div></div>`));
  editHandlers(api, () => { card3(api); cardB(api); tvReset(DATA.length); TV.ex = {name: 'ok', vals: DATA.map(r => r[3] === 'PASS'), n: 99}; TV.foot = `${DATA.length} rows × 6 columns`; tvDraw(api); sideDraw(api, 'ff', 3); });
}
const CARDS = [card0, card1, card2, card3];

/* ---------- cues: the scene acts out each sentence ---------- */
const G = {cu: 0};
function tw(api, ms, fn) { const c = G.cu; return api.tween(ms, (e, k) => { if (c === G.cu) fn(e, k); }).then(() => { if (c !== G.cu) throw 'cut'; }); }
const chipAt = (api, x, y, t, c) => api.chip(x, y, t, c);
const CH = [TB.x + 12, TB.y + TB.h - 36];
async function rowsArrive(api, n0 = 0) {     // stations write the rows one by one into results.csv
  const c = G.cu;
  for (let i = n0; i < DATA.length; i++) {
    if (c !== G.cu) return;
    const r = DATA[i];
    await sendRow(api, r, () => { if (c !== G.cu) return; PN.out.lines.push({t: r.join(','), k: 'o'}); paneDraw(api, 'out'); paneHi(api, 'out', PN.out.lines.length - 1, 120); monSet(api, String(i + 1), 'แถว'); });
  }
}
async function readCsv(api) {   // every raw line flies from the file pane into the table
  const fl = api.q(`#${NS}-fly`), c = G.cu;
  for (let i = 0; i < DATA.length; i++) {
    if (c !== G.cu) { fl.style.opacity = 0; return; }
    TV.rows.forEach(R => { if (R.d < i) R.o = 1; });
    paneHi(api, 'out', i + 1, 100);
    const p0 = [PN.out.x + 14, PN.out.y + 30 + (i + 1) * PN.out.lh + 12], p1 = [XC[1] + 4, RY + i * RH + 17];
    fl.textContent = DATA[i].join(','); fl.style.opacity = 1;
    await api.along(fl, [p0, [p0[0] + 120, p1[1] - 40], p1], 360);
    fl.style.opacity = 0; TV.rows[i].o = 1; tvDraw(api);
  }
  TV.foot = `${DATA.length} rows × 5 columns`; tvDraw(api);
}
async function maskFill(api, name, fn, ms = 1500) {
  TV.ex = {name, vals: DATA.map(fn), n: 0}; TV.hiCol = 6;
  await tw(api, ms, e => { TV.ex.n = Math.round(e * DATA.length); tvDraw(api); });
  TV.ex.n = 99; tvDraw(api);
}
const CUE = [
  [ // step 0: DataFrame
    a => { stHi(a, [0, 1]); chipAt(a, 20, 22, 'สถานีเขียนผลทีละแถวต่อท้ายไฟล์'); paneSet(a, 'out', rawLines([])); fire(rowsArrive(a)); },
    a => { stHi(a, []); if (PN.out.lines.length < 9) { paneSet(a, 'out', rawLines(DATA)); monSet(a, String(DATA.length), 'แถว'); } paneHi(a, 'out', 0); chipAt(a, 20, 300, 'บรรทัดแรกคือหัวตาราง คั่นด้วยลูกน้ำ'); },
    a => { if (PN.out.lines.length < 9) paneSet(a, 'out', rawLines(DATA)); paneHi(a, 'code', 2); tvReset(0); tvDraw(a); chipAt(a, CH[0], CH[1], "pd.read_csv() อ่านทั้งไฟล์เป็น DataFrame"); fire(readCsv(a)); },
    a => { tvAll(a); AM.scan = false; chipAt(a, CH[0], CH[1], 'ซ้ายคือ index ด้านบนคือ columns'); fire((async () => { for (let r = 0; r < 6; r++) { TV.hiCol = r % 2 ? -1 : 0; tvDraw(a); await a.sleep(300); } TV.hiCol = 0; tvDraw(a); })()); },
    a => { tvAll(a); TV.hiCol = 4; tvDraw(a); chipAt(a, XC[4] - 40, HY - 8, "df['result'] = 1 คอลัมน์ (Series)"); },
    a => { TV.hiCol = 5; TV.hi = new Set(DATA.map((r, i) => i).filter(i => !DATA[i][4])); tvDraw(a); chipAt(a, XC[5] - 60, HY - 8, 'ช่องว่างในไฟล์ = NaN', 'may'); },
    a => { TV.hiCol = -1; TV.hi = new Set([0, 1, 2, 3, 4]); tvDraw(a); paneTitle(a, 'out', 'ผลที่จอ (python)'); paneSet(a, 'out', []); fire((async () => { paneHi(a, 'code', 3); await panePrint(a, 'out', [`(${DATA.length}, 5)`]); await a.sleep(900); paneHi(a, 'code', 4); const c = []; C0.col = 'head'; C0.n = 5; const save = C0.col; void save; const h = [['', ...HEAD], ...DATA.slice(0, 5).map((r, i) => [String(i), ...r.map((v, j) => j === 4 && !v ? 'NaN' : v)])], w = h[0].map((_, j) => Math.max(...h.map(r => r[j].length))); h.forEach(r => c.push(r.map((v, j) => v.padStart(w[j])).join(' '))); await panePrint(a, 'out', c, 140); })()); chipAt(a, CH[0], CH[1], 'df.shape = (8, 5)  df.head() = 5 แถวแรก'); },
    a => { TV.hi = new Set(); AM.scan = true; chipAt(a, CH[0], CH[1], 'อ่าน head() ก่อนสรุปทุกครั้ง', 'may'); }
  ],
  [ // step 1: filter
    a => { tvAll(a); TV.ex = null; TV.hiCol = 4; tvDraw(a); AM.scan = true; chipAt(a, CH[0], CH[1], 'อยากดูเฉพาะบอร์ดที่ตก'); },
    a => { AM.scan = false; tvAll(a); paneHi(a, 'code', 6); chipAt(a, CH[0], CH[1], "df['result'] == 'FAIL' ได้ True/False ทีละแถว"); fire(maskFill(a, "=='FAIL'", r => r[3] === 'FAIL')); },
    a => { TV.ex = {name: "=='FAIL'", vals: DATA.map(r => r[3] === 'FAIL'), n: 99}; TV.hiCol = -1; const keep = DATA.map((r, i) => i).filter(i => DATA[i][3] === 'FAIL'); chipAt(a, CH[0], CH[1], `เก็บเฉพาะแถว True: เหลือ ${keep.length} แถว`); fire(tvFilter(a, keep, 1100).then(() => { TV.foot = `${keep.length} rows × 5 columns`; tvDraw(a); })); fire((async () => { paneSet(a, 'out', []); await panePrint(a, 'out', [{t: 'fails', k: 'cmd'}, ...keep.map(i => `${i}  ${DATA[i].map(v => v || 'NaN').join('  ')}`)], 200); })()); },
    a => { TV.foot = ''; paneHi(a, 'code', 7); const keep = filt(DATA, {st: 'FCT-1', res: 'FAIL', op: '&'}); fire((async () => { await tvRestore(a, 500); await maskFill(a, 'mask &', r => r[2] === 'FCT-1' && r[3] === 'FAIL', 1200); await a.sleep(500); await tvFilter(a, keep, 900); TV.foot = `${keep.length} rows × 5 columns`; tvDraw(a); })()); chipAt(a, CH[0], CH[1], '& = ต้องจริงทั้งสองข้อ: เหลือ SN02 กับ SN06'); fire((async () => { paneSet(a, 'out', []); const t = PN.out.tok; await a.sleep(2600); await panePrint(a, 'out', [{t: 'f1', k: 'cmd'}, ...keep.map(i => `${i}  ${DATA[i].map(v => v || 'NaN').join('  ')}`)], 200, t); })()); },
    a => { TV.foot = ''; const keep = filt(DATA, {st: 'FCT-1', res: 'FAIL', op: '|'}); fire((async () => { await tvRestore(a, 500); await maskFill(a, 'mask |', r => r[2] === 'FCT-1' || r[3] === 'FAIL', 1200); await a.sleep(400); await tvFilter(a, keep, 900); TV.foot = `${keep.length} rows × 5 columns`; tvDraw(a); })()); chipAt(a, CH[0], CH[1], `| = จริงข้อใดข้อหนึ่งก็พอ: เหลือ ${keep.length} แถว`, 'may'); fire((async () => { paneSet(a, 'out', []); const t = PN.out.tok; await a.sleep(2400); await panePrint(a, 'out', [{t: "df[(df['station'] == 'FCT-1') | (df['result'] == 'FAIL')]", k: 'cmd'}, ...keep.map(i => `${i}  ${DATA[i].map(v => v || 'NaN').join('  ')}`)], 200, t); })()); },
    a => { paneHi(a, 'code', 7); chipAt(a, CH[0], CH[1], '(เงื่อนไข 1) & (เงื่อนไข 2) ต้องมีวงเล็บครอบ'); fire((async () => { for (let r = 0; r < 6; r++) { const e = a.q(`#${NS}-code-hi`); if (e) e.style.fill = r % 2 ? '' : 'rgba(255,214,90,.42)'; await a.sleep(260); } const e = a.q(`#${NS}-code-hi`); if (e) e.style.fill = ''; })()); },
    a => { chipAt(a, CH[0], CH[1], 'ลืมวงเล็บ: ได้ผลผิดหรือ error', 'bad'); fire((async () => { paneSet(a, 'out', []); await paneType(a, 'out', {t: "df[df['station'] == 'FCT-1' & df['result'] == 'FAIL']", k: 'cmd'}); await a.sleep(300); await panePrint(a, 'out', [{t: 'TypeError', k: 'err'}, {t: '# & ถูกคิดก่อน == จึงไม่ได้อย่างที่ตั้งใจ', k: 'c'}], 300); })()); }
  ],
  [ // step 2: groupby + value_counts
    a => { tvAll(a); TV.ex = null; TV.grp = false; tvDraw(a); sideDraw(a, 'none'); AM.scan = true; chipAt(a, CH[0], CH[1], 'แต่ละสถานีผ่านกี่เปอร์เซ็นต์'); },
    a => { AM.scan = false; paneHi(a, 'code', 8); chipAt(a, CH[0], CH[1], "df['ok'] = True เมื่อ PASS"); fire(maskFill(a, 'ok', r => r[3] === 'PASS')); },
    a => { TV.ex = {name: 'ok', vals: DATA.map(r => r[3] === 'PASS'), n: 99}; TV.hiCol = -1; paneHi(a, 'code', 9); chipAt(a, CH[0], CH[1], 'groupby แยกแถวเป็นกลุ่มตามสถานี'); fire((async () => { for (let r = 0; r < 5; r++) { TV.grp = !(r % 2); tvDraw(a); await a.sleep(280); } TV.grp = true; tvDraw(a); await tw(a, 1600, e => sideDraw(a, 'grp', e)); })()); },
    a => { TV.grp = true; tvDraw(a); paneHi(a, 'code', 10); chipAt(a, CH[0], CH[1], "count = ทดสอบกี่ครั้ง   sum ของ True = ผ่านกี่ครั้ง"); fire((async () => { for (let r = 0; r < 3; r++) { await tw(a, 900, e => sideDraw(a, 'grp', e)); } sideDraw(a, 'grp', 1); })()); },
    a => { sideDraw(a, 'grp', 1); paneHi(a, 'code', 12); const c = calc(DATA); chipAt(a, CH[0], CH[1], c.names.map(n => `${n} ${c.st[n].p}/${c.st[n].t} = ${(c.st[n].p / c.st[n].t).toFixed(2)}`).join('   ')); fire((async () => { paneSet(a, 'out', []); await panePrint(a, 'out', [{t: 'print(st)', k: 'cmd'}, ...stText(c)], 160); })()); },
    a => { const sn = DATA.map((r, i) => i).filter(i => DATA[i][1] === 'SN02'); TV.hi = new Set(sn); tvDraw(a); chipAt(a, CH[0], CH[1], 'SN02 ถูกนับสองครั้ง: นับต่อครั้ง ไม่ใช่ต่อบอร์ด', 'may'); },
    a => { TV.hi = new Set(); tvDraw(a); paneHi(a, 'code', 14); const c = calc(DATA); chipAt(a, CH[0], CH[1], 'value_counts() เรียงจากมากไปน้อยให้เอง'); fire(tw(a, 1500, e => sideDraw(a, 'all', e)).then(() => sideDraw(a, 'all'))); fire((async () => { const t = PN.out.tok; await a.sleep(400); await panePrint(a, 'out', ['', {t: "fails['fail_code'].value_counts()", k: 'cmd'}, ...vcText(c)], 160, t); })()); },
    a => { sideDraw(a, 'all'); chipAt(a, CH[0], CH[1], 'แท่งแรกคือปัญหาที่ควรแก้ก่อน', 'bad'); fire((async () => { for (let r = 0; r < 8; r++) { const b = a.q(`.${NS}-bar`); if (b) b.style.opacity = r % 2 ? 1 : .35; await a.sleep(280); } const b = a.q(`.${NS}-bar`); if (b) b.style.opacity = 1; })()); }
  ],
  [ // step 3: first pass / final
    a => { tvAll(a); TV.strike = new Set(); const sn = DATA.map((r, i) => i).filter(i => DATA[i][1] === 'SN02'); TV.hi = new Set(sn); tvDraw(a); sideDraw(a, 'ff', 0); chipAt(a, CH[0], CH[1], 'SN02: ตกที่ FCT-1 แล้วสอบซ้ำผ่านที่ FCT-2', 'may'); },
    a => { TV.hi = new Set(); AM.scan = true; sideDraw(a, 'ff', 0); chipAt(a, CH[0], CH[1], `${DATA.length} แถว แต่บอร์ดมี ${calc(DATA).boards} ตัว`, 'bad'); },
    a => { AM.scan = false; TV.hiCol = 1; tvDraw(a); paneHi(a, 'code', 15); chipAt(a, CH[0], CH[1], "sort_values('time') เรียงตามเวลาก่อน"); fire((async () => { for (let i = 0; i < DATA.length; i++) { TV.hi = new Set([i]); tvDraw(a); await a.sleep(220); } TV.hi = new Set(); tvDraw(a); })()); },
    a => { TV.hiCol = -1; paneHi(a, 'code', 16); const c = calc(DATA), drop = DATA.map((r, i) => i).filter(i => !c.first.includes(i)); fire((async () => { for (const i of drop) { TV.hi = new Set([i]); tvDraw(a); await a.sleep(500); TV.strike.add(i); tvDraw(a); } TV.hi = new Set(); tvDraw(a); })()); chipAt(a, CH[0], CH[1], "keep='first' เก็บแถวแรกของแต่ละ serial"); },
    a => { const c = calc(DATA); TV.strike = new Set(DATA.map((r, i) => i).filter(i => !c.first.includes(i))); tvDraw(a); sideDraw(a, 'ff', 1); paneHi(a, 'code', 18); chipAt(a, CH[0], CH[1], `first pass = ${c.fp}/${c.boards} = ${pct1(c.fp / c.boards)}`); fire((async () => { paneSet(a, 'out', []); await panePrint(a, 'out', [{t: 'print(...)', k: 'cmd'}, `first pass ${pct1(c.fp / c.boards)}`]); })()); },
    a => { const c = calc(DATA); paneHi(a, 'code', 17); fire((async () => { TV.strike = new Set(); tvDraw(a); await a.sleep(400); for (const i of DATA.map((r, j) => j).filter(j => !c.final.includes(j))) { TV.strike.add(i); TV.hi = new Set([i]); tvDraw(a); await a.sleep(450); } TV.hi = new Set(); tvDraw(a); sideDraw(a, 'ff', 2); paneHi(a, 'code', 19); await panePrint(a, 'out', [`final ${pct1(c.fn / c.boards)}`]); })()); chipAt(a, CH[0], CH[1], `keep='last': final = ${c.fn}/${c.boards} = ${pct1(c.fn / c.boards)}`); },
    a => { sideDraw(a, 'ff', 3); AM.scan = true; chipAt(a, CH[0], CH[1], 'นิยาม yield ของโรงงาน: ถามพี่ที่หน้างาน', 'may'); }
  ]
];

/* ---------- lab: a longer shift with golden unit rows ---------- */
const LB = {seed: 7, golden: false, data: [], ran: false, ans: {}};
function shift(seed) {
  const r = rng(seed), rows = [], tm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  let t = 8 * 60, n = 1; const pend = [];
  rows.push([tm(t), 'GOLDEN', 'FCT-1', 'PASS', ''], [tm(t + 1), 'GOLDEN', 'FCT-2', 'PASS', '']); t += 2;
  for (let k = 0; k < 22; k++) {
    t += 1 + Math.floor(r() * 2);
    if (k === 11) { rows.push([tm(t), 'GOLDEN', 'FCT-1', 'PASS', ''], [tm(t + 1), 'GOLDEN', 'FCT-2', 'PASS', '']); t += 2; continue; }
    if (pend.length && r() < .45) { const p = pend.shift(), ok = r() < .8; rows.push([tm(t), p.sn, p.st === 'FCT-1' ? 'FCT-2' : 'FCT-1', ok ? 'PASS' : 'FAIL', ok ? '' : p.code]); continue; }
    const st = n % 2 ? 'FCT-1' : 'FCT-2', ok = r() < (st === 'FCT-1' ? .8 : .62), code = r() < .62 ? 'VOUT_LOW' : 'FAN_RPM', sn = 'SN' + String(n++).padStart(2, '0');
    rows.push([tm(t), sn, st, ok ? 'PASS' : 'FAIL', ok ? '' : code]); if (!ok) pend.push({sn, st, code});
  }
  return rows;
}
const labRows = () => LB.golden ? LB.data.filter(r => r[1] !== 'GOLDEN') : LB.data;
function labCard(api) {
  const c = LB.ran ? calc(labRows()) : null, worse = c ? [...c.names].sort((x, y) => c.st[x].p / c.st[x].t - c.st[y].p / c.st[y].t)[0] : '';
  LB.ans = {worse, top: c && c.vcs.length ? c.vcs[0][0] : ''};
  api.cardA('สรุปกะเช้า', `${LB.data.length} แถวตัวอย่าง มีแถว GOLDEN ปน`, `<label class="${NS}-ck"><input type="checkbox" id="${NS}-lg" ${LB.golden ? 'checked' : ''}> กรองแถว golden ออกก่อนสรุป</label><p class="defnote" style="margin-top:0">โค้ดที่ใช้กรอง: <code>df = df[df['serial'] != 'GOLDEN']</code></p>
   <div class="defs"><button data-new="1">สุ่มกะใหม่</button></div>
   ${LB.ran ? `<div class="${NS}-q"><p>สถานีไหน yield ต่ำกว่า</p>${c.names.map(n => `<button data-qa="${n}">${n}</button>`).join('')}<p>fail code ไหนควรแก้ก่อน</p>${CODES.map(n => `<button data-qb="${n}">${n}</button>`).join('')}<p class="defnote" id="${NS}-qr"></p></div>` : '<p class="defnote">ตั้งค่าแล้วกด <b>สรุป</b> ด้านบน</p>'}`);
  api.A.onchange = e => { if (e.target.id !== NS + '-lg') return; LB.golden = e.target.checked; LB.ran = false; labCard(api); api.side(labSide(api)); labTable(api); };
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.new) { LB.seed++; LB.data = shift(LB.seed); LB.ran = false; labCard(api); api.side(labSide(api)); labTable(api); paneSet(api, 'out', rawLines(LB.data).slice(-PN.out.n)); return; }
    const q = document.getElementById(NS + '-qr'), ok = b.dataset.qa ? b.dataset.qa === LB.ans.worse : b.dataset.qb ? b.dataset.qb === LB.ans.top : null;
    if (ok == null) return; b.classList.add(ok ? 'right' : 'wrong');
    if (q) q.innerHTML = ok ? 'ถูก ตัวเลขตรงกับตารางที่คำนวณได้' : 'ยังไม่ใช่ ลองดูตาราง st และ value_counts บนจออีกครั้ง';
  };
}
function labTable(api) {
  const rows = labRows(); TV = {rows: [], ex: null, hiCol: -1, hi: new Set(), strike: new Set(), grp: false, scan: -1, foot: '', dim: new Set(), src: rows};
  // pandas shows a long frame as the first rows, "...", then the last rows
  const n = rows.length, show = n <= 9 ? rows.map((r, i) => i) : [0, 1, 2, 3, -1, n - 4, n - 3, n - 2, n - 1];
  TV.src = show.map(i => i < 0 ? ['...', '...', '...', '...', '...'] : rows[i]);
  TV.rows = show.map((i, s) => ({d: s, y: s, o: 1, lbl: i}));
  TV.foot = `[${n} rows x 5 columns]`;
  tvDraw(api);
}
function labSide(api) {
  const all = calc(LB.data), cl = calc(LB.data.filter(r => r[1] !== 'GOLDEN'));
  const y = (c, n) => c.st[n] ? (c.st[n].p / c.st[n].t).toFixed(2) : '-';
  return `<div class="blk stepc"><h3><i>pd</i>สรุปกะเช้าให้ถูก</h3><p>แถว <b>GOLDEN</b> คือบอร์ดอ้างอิงที่ใช้เช็กสถานี มันผ่านทุกครั้ง ถ้ารวมเข้าไป yield จะดูดีเกินจริง <b>ต้องกรองออกก่อนสรุป</b></p></div>
   <div class="blk"><div class="kv"><div>แถวทั้งหมด</div><div>${LB.data.length} แถว (GOLDEN ${LB.data.filter(r => r[1] === 'GOLDEN').length} แถว)</div>
   ${all.names.map(n => `<div>yield ${n}</div><div>รวม golden ${y(all, n)} กรองออก <b>${y(cl, n)}</b></div>`).join('')}
   <div>first pass (กรองแล้ว)</div><div>${cl.fp} ÷ ${cl.boards} = ${pct1(cl.fp / cl.boards)}</div><div>final (กรองแล้ว)</div><div>${cl.fn} ÷ ${cl.boards} = ${pct1(cl.fn / cl.boards)}</div></div></div>
   <div class="blk miss"><h4>จำไว้</h4><ul><li>yield ต่อสถานีจาก <code>groupby</code> นับต่อครั้ง ถ้าจะนับต่อบอร์ดต้อง <code>drop_duplicates</code> ตาม serial ก่อน</li><li>นิยาม yield ที่โรงงานใช้จริง <b>ถามพี่ที่หน้างาน</b></li></ul></div>`;
}
async function labGo(api) {
  const rows = labRows(), c = calc(rows);
  G.cu++; LB.ran = false; labCard(api);
  paneTitle(api, 'out', 'results.csv'); paneSet(api, 'out', [{t: HEAD.join(','), k: 'h'}]);
  TV = {rows: [], ex: null, hiCol: -1, hi: new Set(), strike: new Set(), grp: false, scan: -1, foot: '', dim: new Set(), src: LB.data};
  paneHi(api, 'code', 2); api.chip(CH[0], CH[1], 'read_csv: อ่านทีละแถว');
  for (let i = 0; i < LB.data.length; i++) {
    const r = LB.data[i];
    await sendRow(api, r, () => { if (c !== G.cu) return; PN.out.lines.push({t: r.join(','), k: r[1] === 'GOLDEN' ? 'y' : 'o'}); if (PN.out.lines.length - PN.out.off > PN.out.n) PN.out.off++; paneDraw(api, 'out'); });
    TV.rows.push({d: i, y: 0, o: 1}); const vis = TV.rows.slice(-9); TV.rows.forEach(R => { R.o = 0; }); vis.forEach((R, s) => { R.o = 1; R.y = s; }); TV.foot = `${i + 1} rows`; tvDraw(api);
  }
  if (LB.golden) { paneHi(api, 'code', 6); api.chip(CH[0], CH[1], "กรองแถว GOLDEN ออก", 'may'); await api.sleep(700); }
  labTable(api);
  paneTitle(api, 'out', 'ผลที่จอ (python)'); paneSet(api, 'out', []);
  paneHi(api, 'code', 12); api.chip(CH[0], CH[1], 'groupby: yield ต่อสถานี');
  await panePrint(api, 'out', [{t: 'print(st)', k: 'cmd'}, ...stText(c)], 180);
  paneHi(api, 'code', 14); api.chip(CH[0], CH[1], 'value_counts: fail code อันดับต้น');
  await panePrint(api, 'out', [{t: 'value_counts()', k: 'cmd'}, ...vcText(c).slice(1, -1)], 180);
  paneHi(api, 'code', 18);
  await panePrint(api, 'out', [`first pass ${pct1(c.fp / c.boards)}`, `final ${pct1(c.fn / c.boards)}`], 220);
  api.chip(CH[0], CH[1], LB.golden ? 'กรอง golden แล้ว ตัวเลขนี้ใช้รายงานได้' : 'ยังมีแถว GOLDEN ปนอยู่ yield ดูดีเกินจริง', LB.golden ? '' : 'bad');
  LB.ran = true; labCard(api); api.side(labSide(api));
  api.cardB('ผลสรุปกะเช้า', LB.golden ? 'กรอง golden แล้ว' : 'ยังรวม golden', `<pre class="${NS}-pre" style="margin:8px 16px 14px">${esc([...stText(c), '', ...vcText(c), '', `first pass ${pct1(c.fp / c.boards)}`, `final ${pct1(c.fn / c.boards)}`].join('\n'))}</pre>`);
}

TDX.add({
  id: 'b2-1',
  title: 'สรุป datalog ด้วย pandas',
  sub: 'datalog เป็นพันแถวอ่านด้วยตาไม่ไหว **pandas สรุปเป็นตัวเลขที่หัวหน้าถามได้ในไม่กี่บรรทัด** เช่น yield ต่อสถานี และ fail code ที่เจอบ่อยที่สุด',
  cap: 'datalog 8 แถว ซีเรียล และสถานีเป็นตัวอย่างจากในหน้า ตารางและผลบนจอคำนวณจริงจากข้อมูลชุดนี้',
  alt: 'สถานี FCT สองเครื่องส่งผลไปที่ PC ไฟล์ results.csv ถูกอ่านเป็นตาราง DataFrame พร้อมโค้ด pandas',
  view: [1040, 610],
  css: `
#scene .${NS}-pb{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .${NS}-pl{stroke:#3a434b;stroke-width:1}
#scene .${NS}-pt{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .${NS}-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .${NS}-tl tspan{white-space:pre}
#scene .${NS}-s{fill:#f4c64e!important}#scene .${NS}-c{fill:#9fe3b5!important}#scene .${NS}-ln{fill:#6b7883!important}
#scene .${NS}-pr{fill:#7fd39a!important}#scene .${NS}-err{fill:#ff8a8a!important}#scene .${NS}-h{fill:#8fc1ff!important}
#scene .${NS}-o{fill:#e8ecef!important}#scene .${NS}-y{fill:#f4c64e!important}
#scene .${NS}-hi{fill:rgba(244,198,78,.2);stroke:#f4c64e;stroke-width:1}
#scene .${NS}-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .${NS}-ft{font:600 13px var(--mono);fill:var(--ink)}
#scene .${NS}-th{fill:var(--soft);stroke:var(--line)}
#scene .${NS}-thx{font:700 13px var(--mono);fill:var(--ink)}
#scene .${NS}-exh{fill:var(--blue)}
#scene .${NS}-trb{fill:var(--pan);stroke:var(--line2)}
#scene .${NS}-tr.g1 .${NS}-trb{fill:var(--bsoft)}#scene .${NS}-tr.g2 .${NS}-trb{fill:var(--ysoft)}
#scene .${NS}-tr.hot .${NS}-trb{fill:var(--ysoft);stroke:var(--y);stroke-width:2}
#scene .${NS}-td{font:500 13px var(--mono);fill:var(--ink)}
#scene .${NS}-ix{font-weight:700;fill:var(--ink2)}
#scene .${NS}-nan{fill:var(--ink2);font-style:italic}
#scene .${NS}-bad{fill:var(--r)}#scene .${NS}-tru{fill:var(--g);font-weight:700}#scene .${NS}-fal{fill:var(--ink2)}
#scene .${NS}-colhi{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4}
#scene .${NS}-scan{fill:var(--blue);opacity:.12}
#scene .${NS}-strike{stroke:var(--r);stroke-width:2.4}
#scene .${NS}-foot{font:500 12.5px var(--mono);fill:var(--ink2)}
#scene .${NS}-sh{font:700 13px var(--mono);fill:var(--ink)}
#scene .${NS}-gb{fill:var(--pan);stroke-width:2}#scene .${NS}-gb.g1{stroke:var(--blue);fill:var(--bsoft)}#scene .${NS}-gb.g2{stroke:var(--y);fill:var(--ysoft)}
#scene .${NS}-gb.fr{stroke:var(--r);fill:var(--rsoft)}#scene .${NS}-gb.fn{stroke:var(--g);fill:var(--gsoft)}
#scene .${NS}-gn{font:600 12.5px var(--mono);fill:var(--ink)}#scene .${NS}-gn.r{fill:var(--r)}
#scene .${NS}-gy{font:700 13px var(--mono);fill:var(--ink)}
#scene .${NS}-big{font:700 18px var(--mono)}#scene .${NS}-big.fr{fill:var(--r)}#scene .${NS}-big.fn{fill:var(--g)}
#scene .${NS}-pf{stroke-width:1.6}#scene .${NS}-pf.p{fill:var(--gsoft);stroke:var(--g)}#scene .${NS}-pf.f{fill:var(--rsoft);stroke:var(--r)}
#scene .${NS}-pft{font:700 11px var(--mono);fill:var(--ink)}
#scene .${NS}-ax{stroke:var(--ink);stroke-width:1.6}
#scene .${NS}-bar{fill:var(--r)}#scene .${NS}-bar.b2{fill:var(--y)}
#scene .${NS}-bv{font:700 14px var(--mono);fill:var(--ink)}#scene .${NS}-bn{font:500 11.5px var(--mono);fill:var(--ink)}
#scene .${NS}-sel{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}#scene .${NS}-sel.on{opacity:1}
#scene .${NS}-lcd{fill:#13261b;stroke:#0b130e;stroke-width:1}
#scene .${NS}-lcdt{font:700 10.5px var(--mono);fill:#9fe3b5!important}#scene .${NS}-lcdt.bad{fill:#ff8a8a!important}
#scene .${NS}-led{fill:#3a3f45;stroke:#111;stroke-width:1}#scene .${NS}-led.on{fill:#3ad16b}#scene .${NS}-led.bad{fill:#ff4d4d}#scene .${NS}-led.run{fill:#f5bd3a}
#scene .${NS}-mon{fill:#1d3b5e;stroke:#0d1013;stroke-width:1}
#scene .${NS}-mont{font:600 11px var(--mono);fill:#e8ecef!important}#scene .${NS}-monn{font:700 13px var(--mono);fill:#9fe3b5!important}#scene .${NS}-mons{font:500 10px var(--mono);fill:#9fb0bf!important}
#scene .${NS}-cab{fill:none;stroke:#3b4148;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
#scene .${NS}-pk rect{fill:var(--g);stroke:var(--pan);stroke-width:1.2}#scene .${NS}-pk.bad rect{fill:var(--r)}
#scene .${NS}-fly{font:600 12.5px var(--mono);fill:var(--blue)}
.${NS}-pre{margin:8px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre;overflow:auto;border-radius:6px}
.${NS}-sl{display:flex;align-items:center;gap:10px;padding:4px 16px;font-size:14px}.${NS}-sl input{flex:1;accent-color:var(--blue)}.${NS}-sl b{font:600 14px var(--mono)}
.${NS}-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px 4px;font:500 14px var(--mono)}
.${NS}-row select{height:38px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--mono);padding:0 8px}
.${NS}-ck{display:flex;align-items:center;gap:8px;padding:6px 16px;font-size:14px}
.${NS}-ed{max-height:250px}.${NS}-ed td,.${NS}-ed th{padding:3px 6px!important;font:500 13px var(--mono);white-space:nowrap}
.${NS}-ed button{border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 13px var(--mono);padding:3px 8px;cursor:pointer}
.${NS}-ed button.f{background:var(--rsoft);color:var(--r);border-color:var(--r)}.${NS}-ed button.p{background:var(--gsoft);color:var(--g);border-color:var(--g)}
.${NS}-nan2{color:var(--ink2);font-style:italic}
.${NS}-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:10px 16px}
.${NS}-res div{border:1px solid var(--line2);padding:8px 10px;display:flex;flex-direction:column}
.${NS}-res span{font:500 12.5px var(--mono);color:var(--ink2)}.${NS}-res b{font:700 22px var(--mono)}.${NS}-res small{font:400 12.5px var(--mono);color:var(--ink2)}
.${NS}-res .g{color:var(--g)}.${NS}-res .v{color:var(--blue)}.${NS}-res .r{color:var(--r)}
.${NS}-q{padding:4px 16px 10px}.${NS}-q p{margin:8px 0 6px;font-size:14px}
.${NS}-q button{margin:0 6px 6px 0;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--mono);padding:6px 12px;cursor:pointer}
.${NS}-q button.right{background:var(--gsoft);border-color:var(--g);color:var(--g)}.${NS}-q button.wrong{background:var(--rsoft);border-color:var(--r);color:var(--r)}
`,
  steps: [
    {t: 'DataFrame คือตาราง',
      p: '`pd.read_csv()` อ่านไฟล์ CSV ทั้งไฟล์เข้ามาเป็นตารางที่เรียกว่า DataFrame และมักตั้งชื่อตัวแปรว่า `df` แต่ละคอลัมน์คือ Series ที่ดึงออกมาได้ด้วย `df[\'result\']` **ก่อนสรุปอะไรให้ดู `df.head()` ทุกครั้ง**',
      kv: [['ไฟล์ตัวอย่าง', '8 แถว 5 คอลัมน์ หนึ่งแถวคือบอร์ดหนึ่งตัวที่ทดสอบหนึ่งครั้ง'], ['df.shape', '`(8, 5)` คือ 8 แถว 5 คอลัมน์'], ['ช่องว่างในไฟล์', 'pandas อ่านเป็น `NaN` แปลว่าไม่มีค่า'], ['df.dtypes', '`read_csv` เดาชนิดข้อมูลให้เอง ถ้ามีค่าแปลกปน คอลัมน์ตัวเลขอาจกลายเป็นข้อความ จึงต้องเช็ก `df.dtypes` หรือกำหนด `dtype` เอง']],
      mis: ['รวมแถว golden unit หรือแถวทดลองโปรแกรมเข้าไปด้วย ต้อง **กรองออกก่อนสรุป**'],
      q: {q: 'ไฟล์ datalog มี 8 แถว 5 คอลัมน์ คำสั่ง print(df.shape) จะพิมพ์อะไร', o: ['(5, 8)', '(8, 5)', '40'], a: 1, w: 'shape บอกจำนวนแถวก่อน แล้วตามด้วยจำนวนคอลัมน์ จึงได้ (8, 5)'},
      say: ['datalog คือไฟล์ที่สถานีทดสอบเขียนผลต่อท้ายไว้ บอร์ดหนึ่งตัวที่ทดสอบหนึ่งครั้งจะได้ผลหนึ่งแถว',
        'ดูที่ไฟล์ results.csv ด้านล่างซ้าย แต่ละบรรทัดมีเวลา ซีเรียล สถานี ผล และรหัสที่ตก คั่นกันด้วยลูกน้ำ ไฟล์นี้เป็นตัวอย่างแปดแถว',
        'คำสั่ง `pd.read_csv` อ่านไฟล์ทั้งไฟล์เข้ามาเป็นตารางที่เรียกว่า DataFrame แล้วเราเก็บตารางนี้ไว้ในตัวแปรชื่อ `df`',
        'ตารางนี้มีเลขแถวอยู่ทางซ้ายที่เรียกว่า index และมีชื่อคอลัมน์อยู่ด้านบน',
        'ถ้าดึงคอลัมน์เดียวด้วย `df` ตามด้วยวงเล็บเหลี่ยมและชื่อคอลัมน์ result เราจะได้ข้อมูลหนึ่งคอลัมน์ที่เรียกว่า Series',
        'ช่อง fail_code ของบอร์ดที่ผ่านเป็นช่องว่างในไฟล์ pandas จึงอ่านเป็น NaN ซึ่งแปลว่าไม่มีค่า',
        'คำสั่ง `print(df.shape)` จะได้แปดคอมมาห้า คือแปดแถวกับห้าคอลัมน์ ส่วน `df.head()` จะแสดงห้าแถวแรกให้ดู',
        'ก่อนสรุปอะไรให้ดูห้าแถวแรกก่อนทุกครั้ง ถ้ามีแถวที่ไม่ควรอยู่ในสรุป เช่นแถวของบอร์ดอ้างอิงที่เรียกว่า golden unit เราจะได้เห็นตั้งแต่ตอนนี้']},
    {t: 'กรองแถวด้วย True กับ False',
      p: 'เงื่อนไขอย่าง `df[\'result\'] == \'FAIL\'` ให้ผลเป็น True หรือ False ทีละแถว แล้ว `df[เงื่อนไข]` จะเก็บไว้เฉพาะแถวที่เป็น True ถ้ามีหลายเงื่อนไขให้ใช้ `&` (และ) หรือ `|` (หรือ) และ **ต้องมีวงเล็บครอบแต่ละเงื่อนไข**',
      kv: [['fails', 'กรองแถว FAIL จาก 8 แถวเหลือ 3 แถว'], ['f1', 'FCT-1 และ FAIL เหลือ 2 แถว คือ SN02 กับ SN06'], ['&', 'และ: ต้องจริงทั้งสองเงื่อนไข'], ['|', 'หรือ: จริงเงื่อนไขใดเงื่อนไขหนึ่งก็พอ']],
      mis: ['ลืมวงเล็บแบบ `df[\'a\'] > 2 & df[\'b\'] < 3` Python จะคิด `2 & df[\'b\']` ก่อน จึง **ได้ผลผิดหรือ error**'],
      q: {q: 'ต้องการแถวที่เป็น FCT-2 และ FAIL ควรเขียนแบบไหน', o: ["`df[df['station'] == 'FCT-2' & df['result'] == 'FAIL']`", "`df[(df['station'] == 'FCT-2') & (df['result'] == 'FAIL')]`", "`df[(df['station'] == 'FCT-2') | (df['result'] == 'FAIL')]`"], a: 1, w: 'คำว่า "และ" ใช้เครื่องหมาย & และต้องมีวงเล็บครอบแต่ละเงื่อนไข'},
      say: ['บ่อยครั้งเราอยากดูเฉพาะบางแถว เช่นดูเฉพาะบอร์ดที่ตก',
        'เงื่อนไข `df[\'result\'] == \'FAIL\'` จะตรวจทีละแถว แล้วให้ผลเป็น True หรือ False ดูคอลัมน์ใหม่ที่ค่อย ๆ เติมลงข้างตาราง',
        'เมื่อเอาผลนี้ใส่ลงใน `df` อีกชั้นหนึ่ง pandas จะเก็บไว้เฉพาะแถวที่เป็น True จากแปดแถวจึงเหลือสามแถว',
        'ถ้ามีสองเงื่อนไข เช่นต้องเป็น FCT-1 และต้อง FAIL เราเชื่อมด้วยเครื่องหมาย & ซึ่งแปลว่าและ แล้วจะเหลือสองแถว คือ SN02 กับ SN06',
        'ส่วนเครื่องหมาย | แปลว่าหรือ ถ้าใช้ตัวนี้ แถวที่จริงเงื่อนไขใดเงื่อนไขหนึ่งก็จะถูกเก็บไว้ จึงเหลือห้าแถว',
        'สิ่งที่ต้องระวังคือต้องมีวงเล็บครอบแต่ละเงื่อนไขเสมอ ดูวงเล็บในบรรทัดที่แปดของโค้ด',
        'ถ้าลืมวงเล็บ Python จะคิดเครื่องหมาย & ก่อนการเปรียบเทียบ ผลที่ได้จึงผิดหรือเกิด error แบบที่ขึ้นบนจอตอนนี้']},
    {t: 'yield ต่อสถานี และ fail code อันดับต้น',
      p: '`groupby(\'station\')` แยกแถวเป็นกลุ่มตามสถานี คิดในแต่ละกลุ่ม แล้วรวมกลับเป็นตาราง yield ตรงนี้คือจำนวนครั้งที่ PASS หารด้วยจำนวนครั้งที่ทดสอบ จึง **นับต่อครั้ง ไม่ใช่ต่อบอร์ด** ส่วน `value_counts()` นับว่าแต่ละ fail code เจอกี่ครั้งและเรียงจากมากไปน้อยให้เอง',
      kv: [['FCT-1', '2 ÷ 4 = 0.50'], ['FCT-2', '3 ÷ 4 = 0.75'], ['sum กับ mean', '`sum` ของ True/False คือจำนวน True ส่วน `mean` คือสัดส่วนของ True'], ['value_counts', 'ไม่นับช่อง `NaN` และ `.head(5)` ให้ห้าอันดับแรกไปคุยในประชุมได้เลย']],
      mis: ['นิยาม yield (first pass หรือ final และนับต่อบอร์ดหรือต่อครั้ง) กับ fail code ที่ใช้ แต่ละโรงงานกำหนดเอง **ถามพี่ที่หน้างาน**'],
      q: {q: 'FCT-2 ทดสอบ 4 ครั้งและผ่าน 3 ครั้ง yield ต่อครั้งของ FCT-2 เท่ากับเท่าไร', o: ['0.75', '0.50', '1.00'], a: 0, w: '3 ÷ 4 = 0.75 เพราะ groupby นับต่อครั้งที่ทดสอบ'},
      say: ['หัวหน้ามักถามว่าแต่ละสถานีผ่านกี่เปอร์เซ็นต์ คำสั่งที่ตอบคำถามนี้คือ groupby',
        'ก่อนอื่นเราสร้างคอลัมน์ชื่อ ok ที่เป็น True เมื่อผลเป็น PASS ดูคอลัมน์ ok ที่เติมลงข้างตาราง',
        'คำสั่ง `groupby(\'station\')` แยกแถวออกเป็นกลุ่มตามสถานี ดูแถวที่เปลี่ยนเป็นสีฟ้าของ FCT-1 กับสีเหลืองของ FCT-2',
        'ในแต่ละกลุ่ม count นับว่าทดสอบกี่ครั้ง ส่วน sum ของ True กับ False จะได้จำนวน True ซึ่งก็คือจำนวนครั้งที่ผ่าน',
        'FCT-1 ผ่านสองจากสี่ครั้ง yield จึงเป็นศูนย์จุดห้า ส่วน FCT-2 ผ่านสามจากสี่ครั้ง yield จึงเป็นศูนย์จุดเจ็ดห้า',
        'yield ตรงนี้นับต่อครั้งที่ทดสอบ ไม่ได้นับต่อบอร์ด เพราะ SN02 ถูกนับทั้งตอนที่ตกที่ FCT-1 และตอนที่ผ่านที่ FCT-2',
        'ต่อมา `value_counts()` นับว่าแต่ละ fail code เจอกี่ครั้งและเรียงจากมากไปน้อยให้เอง VOUT_LOW เจอสองครั้ง ส่วน FAN_RPM เจอหนึ่งครั้ง',
        'แท่งแรกคือปัญหาที่ควรแก้ก่อน และตัวเลขชุดนี้เอาไปคุยในประชุมได้เลย']},
    {t: 'first pass กับ final',
      p: 'บอร์ดที่ตกแล้วสอบซ้ำจนผ่านจะมีหลายแถว ถ้าจะนับต่อบอร์ดให้ `sort_values(\'time\')` ก่อน แล้วใช้ `drop_duplicates` ตาม serial โดย `keep=\'first\'` จะได้ first pass และ `keep=\'last\'` จะได้ final **ในตัวอย่างมีบอร์ด 7 ตัวแต่มี 8 แถว ระวังนับซ้ำ**',
      kv: [['first pass', '4 ÷ 7 = 57.1%'], ['final', '5 ÷ 7 = 71.4%'], ['SN02', 'ตกที่ FCT-1 ตอน 08:03 แล้วผ่านที่ FCT-2 ตอน 08:07'], ['mean ของ ok', 'คือสัดส่วนของ True จึงใช้เป็น yield ได้ทันที']],
      mis: ['นับแถวเป็นจำนวนบอร์ด บอร์ดที่สอบซ้ำจะถูกนับหลายครั้ง **yield จะดูดีหรือแย่เกินจริง** ให้ `drop_duplicates` ตาม serial ก่อน'],
      q: {q: 'ทำไมต้อง sort_values(\'time\') ก่อน drop_duplicates(keep=\'first\')', o: ['เพื่อให้แถวแรกของแต่ละ serial เป็นการทดสอบครั้งแรกจริง', 'เพื่อให้ไฟล์มีขนาดเล็กลง', 'เพื่อลบแถวที่ FAIL ออก'], a: 0, w: 'keep=\'first\' เก็บแถวที่อยู่ก่อนในตาราง ถ้าไม่เรียงตามเวลา แถวแรกอาจไม่ใช่การทดสอบครั้งแรก'},
      say: ['ดูที่ SN02 ในตาราง บอร์ดตัวนี้ตกที่ FCT-1 ตอนแปดโมงสามนาที แล้วไปสอบซ้ำจนผ่านที่ FCT-2 ตอนแปดโมงเจ็ดนาที',
        'ไฟล์จึงมีแปดแถว แต่มีบอร์ดจริงแค่เจ็ดตัว ถ้าเรานับแถวเป็นบอร์ด ตัวเลขจะผิด',
        'ขั้นแรกให้ `sort_values(\'time\')` เรียงแถวตามเวลา เพื่อให้แถวที่อยู่ก่อนเป็นการทดสอบที่เกิดก่อนจริง',
        'จากนั้น `drop_duplicates` ตาม serial แบบ keep first จะเก็บแถวแรกของแต่ละบอร์ด แถวที่ SN02 ผ่านตอนแปดโมงเจ็ดนาทีจึงถูกตัดออก',
        'ในเจ็ดบอร์ดนี้มีสี่ตัวที่ผ่านตั้งแต่รอบแรก first pass จึงเท่ากับสี่หารเจ็ด หรือห้าสิบเจ็ดจุดหนึ่งเปอร์เซ็นต์',
        'ถ้าใช้ keep last จะเก็บแถวสุดท้ายของแต่ละบอร์ดแทน SN02 จึงนับเป็นผ่าน และ final เท่ากับห้าหารเจ็ด หรือเจ็ดสิบเอ็ดจุดสี่เปอร์เซ็นต์',
        'นิยามของ yield ว่าจะใช้ first pass หรือ final และจะนับต่อบอร์ดหรือต่อครั้ง แต่ละโรงงานกำหนดเอง จึงต้องถามพี่ที่หน้างานก่อนส่งตัวเลข']}
  ],
  draw(api) {
    I = api.iso(22, 200, 40);
    const f = v => v.toFixed(1);
    let s = I.grid(-1, 10, -1, 10);
    s += [0, 1].map(i => `<polyline class="${NS}-cab" points="${scr(cableOf(i)).map(p => p.map(f).join(',')).join(' ')}"/>`).join('');
    s += pcSVG() + stationSVG(0) + stationSVG(1);
    for (let k = 0; k < 6; k++) s += `<g class="${NS}-pk" id="${NS}-pk${k}" style="opacity:0"><rect x="-9" y="-6" width="18" height="10" rx="2"/></g>`;
    s += paneSVG('out', 10, 318, 352, 284, 'results.csv');
    s += paneSVG('code', 372, 10, 658, 242, 'summary.py');
    s += `<rect class="${NS}-frame" x="${TB.x}" y="${TB.y}" width="${TB.w}" height="${TB.h}" rx="7"/><text class="${NS}-ft" x="${TB.x + 12}" y="${TB.y + 20}">df  (DataFrame)</text>`;
    s += `<g id="${NS}-tbl"></g><g id="${NS}-side"></g><text class="${NS}-fly" id="${NS}-fly" style="opacity:0"></text>`;
    return s;
  },
  before(api, k) {
    G.cu++; DATA = DATA.length ? DATA : BASE.map(r => [...r]);
    api.chip(null); setStep(api, k); cardB(api);
    if (k === 0) { /* empty table until read_csv */ }
    if (k === 2) { TV.grp = false; tvDraw(api); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) {
    api.pan(k === 0 ? 200 : 700);
    await ambient(api);
    AM.scan = false; frame(api, 0);
  },
  cue(api, k, i) {
    if (k === 'lab') {
      G.cu++;
      if (i === 0) { stHi(api, [0, 1]); api.chip(20, 22, 'กะเช้ามีแถว GOLDEN ปนอยู่', 'may'); AM.scan = true; }
      if (i === 1) { stHi(api, []); api.chip(CH[0], CH[1], 'ตั้งค่าในการ์ด แล้วกด สรุป'); fire((async () => { for (let r = 0; r < 8; r++) { TV.hi = new Set(TV.src.map((x, j) => j).filter(j => TV.src[j][1] === 'GOLDEN' && r % 2 === 0)); tvDraw(api); await api.sleep(320); } TV.hi = new Set(); tvDraw(api); })()); }
      if (i === 2) { paneHi(api, 'code', 12); api.chip(CH[0], CH[1], 'yield ต่อสถานีเปลี่ยนเท่าไรเมื่อกรอง golden'); }
      if (i === 3) { paneHi(api, 'code', 14); api.chip(CH[0], CH[1], 'สถานีไหนแย่กว่า และ fail code ไหนแก้ก่อน'); }
      fire((async () => { let last = 0; await api.tween(5000, (e, k2) => { frame(api, (k2 - last) * 5000); last = k2; }); })());
      return;
    }
    G.cu++; const f = CUE[k]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'สรุปกะเช้า', run: 'สรุป',
    say: ['ห้องนี้เป็น datalog ของกะเช้าที่ยาวกว่าเดิม และมีแถวของ golden unit ซึ่งเป็นบอร์ดอ้างอิงที่ใช้เช็กสถานีปนอยู่ด้วย',
      'ตั้งค่าในการ์ดด้านล่างว่าจะกรองแถว golden ออกหรือไม่ แล้วกดปุ่มสรุป',
      'ดูว่า yield ของแต่ละสถานีเปลี่ยนไปเท่าไรเมื่อกรอง golden ออก และ first pass ต่างจาก final แค่ไหน',
      'สุดท้ายตอบคำถามในการ์ดว่าสถานีไหนมี yield ต่ำกว่า และ fail code ไหนควรแก้ก่อน'],
    enter(api) {
      G.cu++; api.A.onclick = api.A.oninput = api.A.onchange = null; api.chip(null);
      if (!LB.data.length) LB.data = shift(LB.seed);
      LB.ran = false; AM.scan = false;
      paneSet(api, 'code', codeLines(), 6); paneTitle(api, 'out', 'results.csv'); paneSet(api, 'out', rawLines(LB.data).slice(-PN.out.n));
      sideDraw(api, 'none'); [0, 1].forEach(i => { lcd(api, i, 'READY'); led(api, i, false); }); monSet(api, String(LB.data.length), 'แถว');
      labTable(api); labCard(api); api.side(labSide(api));
      api.cardB('ผลสรุปกะเช้า', '', '<p class="defnote" style="margin-top:14px">กด สรุป เพื่อรัน read_csv, groupby และ value_counts กับข้อมูลชุดนี้</p>');
    },
    async go(api) { await labGo(api); }
  }
});
}
