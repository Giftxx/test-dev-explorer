/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 02 histogram และ Cpk ด้วย Python
   Facts: TestBench/handbook/summary2/p02_cpk.py (NIST formulas Cp Cpu Cpl Cpk, pandas std n-1 vs numpy n,
   matplotlib hist bins=20 / axvline / savefig, normal + in control + about 50 values, 2 peaks, 9.9E+37 overload).
   Builds on b1-24 (what Cpk means); this lesson is doing it in Python.
   Real computation: 200 sample VOUT values (scaled so the page's printout n=200 mean=3.312 s=0.0180 Cp=1.85
   Cpk=1.63 comes out exactly) are binned the way matplotlib does (20 equal bins min..max), Cp/Cpk from mean and
   std (n-1), np.std vs pandas std, run chart, mixed stations, an overload value, sample size. */
{
const NS = 'x202';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* ---------- data and maths ---------- */
const LIM = {L: 3.20, U: 3.40};
const stats = a => { const n = a.length, m = a.reduce((x, y) => x + y, 0) / n, ss = a.reduce((x, y) => x + (y - m) ** 2, 0); return {n, m, s: Math.sqrt(ss / Math.max(1, n - 1)), s0: Math.sqrt(ss / n)}; };
const capab = (m, s, L = LIM.L, U = LIM.U) => { const cpu = (U - m) / (3 * s), cpl = (m - L) / (3 * s); return {cpu, cpl, cpk: Math.min(cpu, cpl), cp: (U - L) / (6 * s)}; };
function scaled(n, seed, m, s) {   // n normal values with exactly this sample mean and std (n-1)
  const r = rng(seed), a = Array.from({length: n}, () => gauss(r)), st = stats(a);
  return a.map(x => +(m + (x - st.m) / st.s * s).toFixed(4));
}
const BASE = scaled(200, 11, 3.312, .018);           // vout.csv (ตัวอย่าง): the page's printout
let V = BASE.slice();
function variant(o) {   // step 4 / lab data sets
  const r = rng(o.seed || 5); let a;
  if (o.mix) a = Array.from({length: 200}, (_, i) => +((i % 2 ? 3.336 : 3.288) + .009 * gauss(r)).toFixed(4));
  else if (o.drift) a = Array.from({length: 200}, (_, i) => +(3.285 + .055 * i / 199 + .008 * gauss(r)).toFixed(4));
  else a = BASE.slice();
  if (o.n && o.n < a.length) { const r2 = rng((o.seed || 5) + 99), idx = a.map((_, i) => i).sort(() => r2() - .5).slice(0, o.n).sort((x, y) => x - y); a = idx.map(i => a[i]); }
  if (o.over) a[Math.floor(a.length * .6)] = 9.9e37;
  return a;
}
function bins(a, k) {   // matplotlib default: k equal bins from min to max, last bin closed
  const lo = Math.min(...a), hi = Math.max(...a), w = (hi - lo) / k || 1, c = new Array(k).fill(0);
  a.forEach(v => { let i = Math.floor((v - lo) / w); if (i >= k) i = k - 1; c[i]++; });
  return {lo, hi, w, c};
}
const f2 = v => v.toFixed(2);
const fmtV = v => Math.abs(v) > 1e6 ? v.toExponential(1).replace('e+', 'E+') : v.toFixed(4);
const pyF = (v, d) => Math.abs(v) >= 1e21 ? BigInt(Math.round(v)).toString() + '.' + '0'.repeat(d) : v.toFixed(d);   // Python's :.3f prints every digit
const printLine = a => { const st = stats(a), c = capab(st.m, st.s); return `n=${st.n} mean=${pyF(st.m, 3)} s=${pyF(st.s, 4)} Cp=${f2(c.cp)} Cpk=${f2(c.cpk)}`; };
const big = v => Math.abs(v) > 1e6 ? v.toExponential(3) : null;

/* ---------- code (page box 3) ---------- */
const CODE = [
  "import pandas as pd",
  "import matplotlib.pyplot as plt",
  "",
  "LSL, USL = 3.20, 3.40                  # เกณฑ์ตัวอย่าง",
  "v = pd.read_csv('vout.csv')['value']   # ไฟล์ตัวอย่าง ค่า VOUT ทีละบอร์ด",
  "",
  "mean = v.mean()",
  "s = v.std()                            # pandas หาร n-1",
  "cpu = (USL - mean) / (3 * s)",
  "cpl = (mean - LSL) / (3 * s)",
  "cpk = min(cpu, cpl)",
  "cp = (USL - LSL) / (6 * s)",
  "print(f'n={len(v)} mean={mean:.3f} s={s:.4f} Cp={cp:.2f} Cpk={cpk:.2f}')",
  "",
  "fig, ax = plt.subplots()",
  "ax.hist(v, bins=20)                    # 20 ช่องกว้างเท่ากัน",
  "ax.axvline(LSL, color='red', linestyle='--', label='LSL')",
  "ax.axvline(USL, color='red', linestyle='--', label='USL')",
  "ax.axvline(mean, color='black', label='mean')",
  "ax.set_xlabel('VOUT (V)'); ax.set_ylabel('count')",
  "ax.legend()",
  "fig.savefig('vout_hist.png', dpi=150)  # นามสกุล .png = ได้ไฟล์ PNG"];
const DDOF = [
  "import numpy as np",
  "import pandas as pd",
  "",
  "x = [1, 2, 3]                          # mean = 2",
  "print(pd.Series(x).std())              # pandas หาร n-1",
  "print(np.std(x))                       # numpy หาร n",
  "print(np.std(x, ddof=1))               # ddof=1 ตรงกับ pandas"];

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
  if (L.k === 'cmd') return `<tspan class="${NS}-pr">$ </tspan>` + hlLine(L.t);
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
const codeLines = (src = CODE) => src.map((t, i) => ({k: 'code', t, n: i + 1}));
function wrapL(p, lines) {
  const max = Math.floor((p.w - 22) / p.cw), out = [];
  lines.forEach(l => { const L = typeof l === 'string' ? {t: l} : l; if (L.k === 'code' || L.t.length <= max) { out.push(L); return; } for (let i = 0; i < L.t.length; i += max) out.push({...L, t: L.t.slice(i, i + max)}); });
  return out;
}
async function panePrint(api, key, lines, gap = 90, tok0) {
  const p = PN[key], tok = tok0 ?? p.tok;
  for (const l of wrapL(p, lines)) { if (tok !== p.tok) return; p.lines.push(typeof l === 'string' ? {t: l} : l); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n; paneDraw(api, key); await api.sleep(gap); }
}

/* ---------- the matplotlib figure (flat, drawn like the real window) ---------- */
const FG = {x: 372, y: 10, w: 658, h: 334};
const AX = {x0: FG.x + 74, x1: FG.x + FG.w - 26, y0: FG.y + 46, y1: FG.y + FG.h - 54};
let PS;   // plot state
function psReset() { PS = {mode: 'hist', a: V, nb: 20, shown: 0, lines: 0, mean: false, gap: 0, s3: 0, ghost: 0, saved: false, lo: null, hi: null, drop: null, xr: null, note: ''}; }
function niceTicks(lo, hi, n = 5) {
  const span = hi - lo, raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p, st = (m < 1.5 ? 1 : m < 2.25 ? 2 : m < 3.5 ? 2.5 : m < 7.5 ? 5 : 10) * p;
  const t = []; for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-9; v += st) t.push(+v.toPrecision(12)); return {t, st};
}
function xRange(a) {
  if (PS.xr) return PS.xr;
  const lo = Math.min(...a, LIM.L), hi = Math.max(...a, LIM.U), m = (hi - lo) * .05; return [lo - m, hi + m];
}
function plotDraw(api) {
  const g = api.q(`#${NS}-plot`); if (!g || !PS) return;
  const {x0, x1, y0, y1} = AX;
  let s = '';
  if (PS.mode === 'ddof') { g.innerHTML = ddofSVG(); return; }
  const a = PS.mode === 'hist' ? PS.a.slice(0, PS.shown) : PS.a;
  if (PS.mode === 'run') {
    const vis = PS.a.slice(0, PS.shown || PS.a.length), lo = Math.min(...vis, LIM.L) - .01, hi = Math.max(...vis, LIM.U) + .01;
    const X = i => x0 + i / Math.max(1, PS.a.length - 1) * (x1 - x0), Y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
    const {t} = niceTicks(lo, hi, 5);
    t.forEach(v => { s += `<line class="${NS}-tk" x1="${x0 - 5}" y1="${Y(v).toFixed(1)}" x2="${x0}" y2="${Y(v).toFixed(1)}"/><text class="${NS}-tkt" x="${x0 - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v.toFixed(2)}</text>`; });
    [0, 50, 100, 150, 199].forEach(i => { s += `<text class="${NS}-tkt" x="${X(i).toFixed(1)}" y="${y1 + 18}" text-anchor="middle">${i}</text>`; });
    [[LIM.L, 'LSL'], [LIM.U, 'USL']].forEach(([v, l]) => { s += `<line class="${NS}-lim" x1="${x0}" y1="${Y(v).toFixed(1)}" x2="${x1}" y2="${Y(v).toFixed(1)}"/><text class="${NS}-limt" x="${x1 - 4}" y="${(Y(v) - 5).toFixed(1)}" text-anchor="end">${l}</text>`; });
    s += `<polyline class="${NS}-run" points="${vis.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
    s += `<text class="${NS}-axl" x="${(x0 + x1) / 2}" y="${y1 + 38}" text-anchor="middle">ลำดับการวัด (เรียงตามเวลา)</text><text class="${NS}-axl" transform="translate(${x0 - 52},${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">VOUT (V)</text>`;
    s += `<rect class="${NS}-axbox" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`;
    if (PS.note) s += `<text class="${NS}-note" x="${x0 + 10}" y="${y1 - 26}">${esc(PS.note)}</text>`;
    g.innerHTML = s; return;
  }
  const full = PS.a, B = bins(full, PS.nb), [lo, hi] = xRange(full), X = v => x0 + (v - lo) / (hi - lo) * (x1 - x0);
  const cnt = new Array(PS.nb).fill(0); a.forEach(v => { let i = Math.floor((v - B.lo) / B.w); if (i >= PS.nb) i = PS.nb - 1; cnt[i]++; });
  const ymax = Math.max(4, ...B.c) * 1.05, Y = c => y1 - c / ymax * (y1 - y0), {t: yt} = niceTicks(0, ymax, 5);
  yt.forEach(v => { if (v > ymax) return; s += `<line class="${NS}-tk" x1="${x0 - 5}" y1="${Y(v).toFixed(1)}" x2="${x0}" y2="${Y(v).toFixed(1)}"/><text class="${NS}-tkt" x="${x0 - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`; });
  const big = hi - lo > 1e6, {t: xt} = niceTicks(lo, hi, 5), ex = big ? Math.floor(Math.log10(Math.max(...xt.map(Math.abs)))) : 0;
  xt.forEach(v => { if (v < lo || v > hi) return; s += `<line class="${NS}-tk" x1="${X(v).toFixed(1)}" y1="${y1}" x2="${X(v).toFixed(1)}" y2="${y1 + 5}"/><text class="${NS}-tkt" x="${X(v).toFixed(1)}" y="${y1 + 19}" text-anchor="middle">${big ? +(v / 10 ** ex).toFixed(1) : v.toFixed(2)}</text>`; });
  if (big) s += `<text class="${NS}-tkt" x="${x1}" y="${y1 + 36}" text-anchor="end">1e${ex}</text>`;
  cnt.forEach((c, i) => { if (!c) return; const bx = X(B.lo + i * B.w), bw = Math.max(1.5, X(B.lo + (i + 1) * B.w) - bx); s += `<rect class="${NS}-bar" x="${bx.toFixed(1)}" y="${Y(c).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y1 - Y(c)).toFixed(1)}"/>`; });
  if (PS.drop) s += `<circle class="${NS}-drop" cx="${PS.drop[0].toFixed(1)}" cy="${PS.drop[1].toFixed(1)}" r="5"/>`;
  const st = full.length ? stats(PS.shown >= full.length ? full : a.length > 1 ? a : full) : null;
  if (PS.lines > 0) [[LIM.L, 'LSL'], [LIM.U, 'USL']].forEach(([v]) => { s += `<line class="${NS}-lim" style="opacity:${Math.min(1, PS.lines).toFixed(2)}" x1="${X(v).toFixed(1)}" y1="${y0}" x2="${X(v).toFixed(1)}" y2="${y1}"/>`; });
  if (PS.mean && st) {
    const mx = X(st.m);
    if (PS.s3 > 0) { const w = X(st.m + 3 * st.s * PS.s3) - mx; s += `<rect class="${NS}-band" x="${(mx - w).toFixed(1)}" y="${y0}" width="${(2 * w).toFixed(1)}" height="${y1 - y0}"/>`; if (PS.s3 >= 1) s += `<line class="${NS}-s3" x1="${mx.toFixed(1)}" y1="${y0 + 64}" x2="${(mx + w).toFixed(1)}" y2="${y0 + 64}"/><text class="${NS}-s3t" x="${(mx + w / 2).toFixed(1)}" y="${y0 + 58}" text-anchor="middle">3s = ${(3 * st.s).toFixed(3)}</text>`; }
    if (!big) s += `<line class="${NS}-mean" x1="${mx.toFixed(1)}" y1="${y0}" x2="${mx.toFixed(1)}" y2="${y1}"/>`;
    if (PS.gap > 0 && !big) {
      const near = st.m >= (LIM.L + LIM.U) / 2 ? LIM.U : LIM.L, ux = X(st.m + (near - st.m) * PS.gap);
      s += `<line class="${NS}-gap" x1="${mx.toFixed(1)}" y1="${y0 + 28}" x2="${ux.toFixed(1)}" y2="${y0 + 28}"/><polygon class="${NS}-gaph" points="${ux.toFixed(1)},${y0 + 28} ${(ux - 8 * Math.sign(near - st.m)).toFixed(1)},${y0 + 23} ${(ux - 8 * Math.sign(near - st.m)).toFixed(1)},${y0 + 33}"/>`;
      if (PS.gap >= 1) s += `<text class="${NS}-gapt" x="${((mx + ux) / 2).toFixed(1)}" y="${y0 + 21}" text-anchor="middle">${near === LIM.U ? 'USL - mean' : 'mean - LSL'} = ${Math.abs(near - st.m).toFixed(3)}</text>`;
    }
  }
  // legend (matplotlib puts it at the best corner; here top left inside the axes)
  if (PS.lines >= 1) {
    const lx = big ? x1 - 96 : x0 + 10, ly = y0 + 8, rows = [['LSL', 'lim'], ['USL', 'lim'], ...(PS.mean ? [['mean', 'mean']] : [])];
    s += `<rect class="${NS}-leg" x="${lx}" y="${ly}" width="86" height="${rows.length * 18 + 8}" rx="3"/>` + rows.map(([t, c], i) => `<line class="${NS}-${c}" x1="${lx + 8}" y1="${ly + 13 + i * 18}" x2="${lx + 32}" y2="${ly + 13 + i * 18}"/><text class="${NS}-legt" x="${lx + 38}" y="${ly + 17 + i * 18}">${t}</text>`).join('');
  }
  s += `<rect class="${NS}-axbox" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`;
  s += `<text class="${NS}-axl" x="${(x0 + x1) / 2}" y="${y1 + (big ? 50 : 40)}" text-anchor="middle">VOUT (V)</text><text class="${NS}-axl" transform="translate(${x0 - 46},${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">count</text>`;
  if (PS.note) s += `<text class="${NS}-note" x="${x1 - 10}" y="${y0 + 20}" text-anchor="end">${esc(PS.note)}</text>`;
  if (PS.saved) s += `<g><rect class="${NS}-saved" x="${x1 - 168}" y="${y1 - 34}" width="160" height="26" rx="4"/><text class="${NS}-savedt" x="${x1 - 88}" y="${y1 - 16}" text-anchor="middle">บันทึก vout_hist.png</text></g>`;
  g.innerHTML = s;
}
/* step 3: the three numbers 1 2 3, their squared distance to the mean, and the two divisors */
const DD = {k: 0};
function ddofSVG() {
  const {x0, x1} = AX, X = v => x0 + 60 + (v - 0.5) / 3 * (x1 - x0 - 120), base = FG.y + 160, k = DD.k, xs = DD.x || [1, 2, 3], st = stats(xs);
  const ok = xs.length === 3 && xs.every((v, i) => v === i + 1);
  let s = `<text class="${NS}-axl" x="${x0 - 40}" y="${FG.y + 50}">x = [${esc(xs.join(', '))}]   mean = ${+st.m.toFixed(4)}</text>`;
  if (ok) {
    s += `<line class="${NS}-axis" x1="${X(.5)}" y1="${base}" x2="${X(3.5)}" y2="${base}"/>`;
    [1, 2, 3].forEach(v => { s += `<line class="${NS}-tk" x1="${X(v)}" y1="${base}" x2="${X(v)}" y2="${base + 6}"/><text class="${NS}-tkt" x="${X(v)}" y="${base + 22}" text-anchor="middle">${v}</text>`; });
    if (k >= 1) s += `<line class="${NS}-mean" x1="${X(2)}" y1="${base - 56}" x2="${X(2)}" y2="${base}"/><text class="${NS}-tkt" x="${X(2) + 6}" y="${base - 44}">mean</text>`;
    xs.forEach(v => {
      const d = v - 2, sz = Math.abs(d) * 44 * Math.min(1, Math.max(0, k - 1));
      if (k >= 2 && d) s += `<rect class="${NS}-sq" x="${(d < 0 ? X(v) : X(v) - sz).toFixed(1)}" y="${(base - 12 - sz).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}"/>`;
      if (k >= 2) s += `<text class="${NS}-sqt" x="${X(v)}" y="${base - 66}" text-anchor="middle">(${v} - 2)² = ${d * d}</text>`;
      s += `<circle class="${NS}-dot" cx="${X(v)}" cy="${base - 8}" r="8"/>`;
    });
  } else s += `<text class="${NS}-eq" x="${x0 - 40}" y="${base - 40}">n = ${xs.length}   ค่าที่พิมพ์ในการ์ด</text>`;
  const ss = xs.reduce((q, v) => q + (v - st.m) ** 2, 0), y = base + 44, n = xs.length, bw = (x1 - x0 + 40) / 2 - 8, bx = x0 - 40;
  if (k >= 2) s += `<text class="${NS}-eq" x="${bx}" y="${y}">ผลรวมระยะยกกำลังสอง = ${+ss.toFixed(4)}</text>`;
  if (k >= 3) s += `<rect class="${NS}-eqb g" x="${bx}" y="${y + 12}" width="${bw}" height="54" rx="5"/><text class="${NS}-eq" x="${bx + 10}" y="${y + 33}">pandas .std()  หาร n-1 = ${n - 1}</text><text class="${NS}-eqv g" x="${bx + 10}" y="${y + 56}">√(${+ss.toFixed(3)} ÷ ${n - 1}) = ${st.s.toFixed(3)}</text>`;
  if (k >= 4) s += `<rect class="${NS}-eqb y" x="${bx + bw + 16}" y="${y + 12}" width="${bw}" height="54" rx="5"/><text class="${NS}-eq" x="${bx + bw + 26}" y="${y + 33}">numpy np.std()  หาร n = ${n}</text><text class="${NS}-eqv y" x="${bx + bw + 26}" y="${y + 56}">√(${+ss.toFixed(3)} ÷ ${n}) = ${st.s0.toFixed(3)}</text>`;
  if (DD.cpk) s += `<text class="${NS}-eq" x="${bx}" y="${y + 92}">${esc(DD.cpk)}</text>`;
  return s;
}

/* ---------- iso scene: FCT fixture, a bench meter reading VOUT, values going into vout.csv ---------- */
let I;
const MET = [4.9, .3];
function sceneSVG() {
  const {cbox, P, ic, smdR, mlcc, fy, fx} = I, f = v => v.toFixed(1);
  let s = I.grid(-1, 10, -1, 7);
  s += `<polygon class="${NS}-sel" id="${NS}-hfix" points="${I.pts([[-.3, -.3, 0], [3.9, -.3, 0], [3.9, 3.5, 0], [-.3, 3.5, 0]])}"/>`;
  s += `<polygon class="${NS}-sel" id="${NS}-hmet" points="${I.pts([[MET[0] - .3, MET[1] - .3, 0], [MET[0] + 3.4, MET[1] - .3, 0], [MET[0] + 3.4, MET[1] + 2.9, 0], [MET[0] - .3, MET[1] + 2.9, 0]])}"/>`;
  s += cbox(0, 0, 0, 3.6, 3.2, 1.1, '#5b636c') + cbox(.2, .2, 1.1, 3.2, 2.8, .22, '#2b2f34');
  s += `<g id="${NS}-board">` + cbox(.55, .55, 1.32, 2.5, 2.1, .08, '#1f6b3a') + ic(1.2, .95, .9, .9, '', {z: 1.4, pins: 4, H: .2}) + smdR(.8, 2.2, 1.4, '', {L: .45, W: .22, H: .08}) + mlcc(2.4, .8, 1.4, {L: .4, W: .22, H: .12}) + '</g>';
  // test point that the meter reads (VOUT rail)
  const [tx, ty] = P(2.6, 2.1, 1.42);
  s += `<circle class="${NS}-tp" cx="${f(tx)}" cy="${f(ty)}" r="4"/><text class="sb" x="${f(tx + 8)}" y="${f(ty + 18)}">VOUT</text>`;
  // bench meter
  const [mx, my] = MET;
  s += cbox(mx, my, 0, 3.6, 2.6, 1.7, '#c9ccd0') + fy(my + 2.6, mx + .2, mx + 3.4, .95, 1.5, `${NS}-lcd`);
  const [dx, dy] = P(mx + 1.8, my + 2.6, 1.1);
  s += `<text class="${NS}-lcdt" id="${NS}-rd" x="${f(dx)}" y="${f(dy)}" text-anchor="middle">-.----</text>`;
  const jack = (x, col) => { const [jx, jy] = P(x, my + 2.6, .45); return `<circle cx="${f(jx)}" cy="${f(jy)}" r="5" style="fill:${col};stroke:#222;stroke-width:1.2"/>`; };
  s += jack(mx + 2.6, '#d22f2a') + jack(mx + 3.15, '#1c1c1e');
  for (let k = 0; k < 3; k++) { const [bx, by] = P(mx + .5 + k * .5, my + 2.6, .45); s += `<rect x="${f(bx - 6)}" y="${f(by - 4)}" width="12" height="8" rx="2" style="fill:#8b929a;stroke:#555;stroke-width:.8"/>`; }
  const [lj, lk] = P(mx + 2.6, my + 2.6, .45), [bj, bk] = P(mx + 3.15, my + 2.6, .45), [gx, gy] = P(.8, 2.6, 1.42);
  s += `<path class="${NS}-lead r" d="M${f(lj)},${f(lk)} C${f(lj + 4)},${f(lk + 90)} ${f(tx + 10)},${f(ty + 150)} ${f(tx)},${f(ty)}"/><path class="${NS}-lead k" d="M${f(bj)},${f(bk)} C${f(bj + 4)},${f(bk + 110)} ${f(gx - 10)},${f(gy + 160)} ${f(gx)},${f(gy)}"/>`;
  const [nx, ny] = P(0, 1.6, 1.4), [mnx, mny] = P(mx + 3.6, my, 1.7);
  s += `<text class="nm" x="${f(nx - 24)}" y="${f(ny)}" text-anchor="end">FCT</text><text class="nm" x="${f(mnx + 10)}" y="${f(mny - 2)}">มิเตอร์</text><text class="sb" x="${f(mnx + 10)}" y="${f(mny + 16)}">(ตัวอย่าง)</text>`;
  return s;
}
function hi(api, ids) { ['fix', 'met'].forEach(k => api.q(`#${NS}-h${k}`)?.classList.toggle('on', ids.includes(k))); }
function reading(api, t, cls) { const e = api.q(`#${NS}-rd`); if (e) { e.textContent = t; e.setAttribute('class', `${NS}-lcdt ${cls || ''}`); } }

/* ---------- moving: values measured one by one, written to vout.csv, then dropped into the histogram ---------- */
const AM = {t: 0, live: true, k: 0};
function frame(api, dt) {
  AM.t += dt;
  const tp = api.q(`.${NS}-tp`); if (tp) tp.setAttribute('r', (4 + 2 * Math.abs(Math.sin(AM.t / 300))).toFixed(1));
  const h = api.q(`#${NS}-code-hi`); if (h) h.style.fillOpacity = (.55 + .45 * Math.abs(Math.sin(AM.t / 500))).toFixed(2);
  if (AM.live) { AM.k = (AM.k + dt / 140) % PS.a.length; const v = PS.a[Math.floor(AM.k)]; if (v != null && Math.floor(AM.k) !== AM.last) { AM.last = Math.floor(AM.k); reading(api, fmtV(v) + ' V', v < LIM.L || v > LIM.U ? 'bad' : ''); } }
}
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; frame(api, d); }); } while (talking()); }
const csvLines = a => [{t: 'value', k: 'h'}, ...a.map(v => ({t: fmtV(v), k: v < LIM.L || v > LIM.U ? 'err' : 'o'}))];
async function measure(api, n, gap = 70) {   // board after board: meter shows the value, the row appears in vout.csv
  const c = G.cu;
  for (let i = 0; i < n; i++) {
    if (c !== G.cu) return;
    const v = PS.a[i]; AM.live = false; reading(api, fmtV(v) + ' V');
    if (PS.mode === 'run') { PS.shown = i + 1; if (i % 2 === 0 || i === n - 1) plotDraw(api); }
    PN.out.lines.push({t: fmtV(v), k: 'o'}); if (PN.out.lines.length - PN.out.off > PN.out.n) PN.out.off = PN.out.lines.length - PN.out.n; paneDraw(api, 'out');
    await api.sleep(gap);
  }
  AM.live = true;
}
async function dropIn(api, from, to, ms) {   // each value falls from the csv pane into its bin
  const c = G.cu, full = PS.a, B = bins(full, PS.nb), [lo, hi] = xRange(full), X = v => AX.x0 + (v - lo) / (hi - lo) * (AX.x1 - AX.x0);
  for (let i = from; i < to; i++) {
    if (c !== G.cu) return;
    const v = full[i], p0 = [PN.out.x + PN.out.w - 30, PN.out.y + 60], p1 = [X(v), AX.y0 + 10], p2 = [X(v), AX.y1 - 4];
    PS.drop = p0; await api.tween(ms, e => { if (c !== G.cu) return; const q = e < .6 ? [p0[0] + (p1[0] - p0[0]) * e / .6, p0[1] + (p1[1] - p0[1]) * e / .6] : [p1[0], p1[1] + (p2[1] - p1[1]) * (e - .6) / .4]; PS.drop = q; plotDraw(api); });
    PS.drop = null; PS.shown = i + 1; plotDraw(api); reading(api, fmtV(v) + ' V');
  }
  void B;
}
async function fillTo(api, n, ms) {   // the rest arrives fast, bars keep growing
  const c = G.cu, n0 = PS.shown;
  await api.tween(ms, e => { if (c !== G.cu) return; PS.shown = Math.round(n0 + (n - n0) * e); plotDraw(api); });
  if (c === G.cu) { PS.shown = n; plotDraw(api); }
}

/* ---------- steps: static state ---------- */
const G = {cu: 0};
function setStep(api, k) {
  psReset(); AM.live = true; DD.k = 0; DD.x = null; DD.cpk = '';
  if (k === 0) { PS.shown = 0; paneTitle(api, 'out', 'vout.csv'); paneSet(api, 'out', [{t: 'value', k: 'h'}]); paneSet(api, 'code', codeLines(), 0); }
  if (k === 1) { PS.shown = V.length; PS.lines = 1; paneTitle(api, 'out', 'ผลที่จอ'); paneSet(api, 'out', [{t: 'python cpk.py', k: 'cmd'}]); paneSet(api, 'code', codeLines(), 2); }
  if (k === 2) { PS.mode = 'ddof'; paneTitle(api, 'out', 'ผลที่จอ'); paneSet(api, 'out', [{t: 'python std.py', k: 'cmd'}]); paneSet(api, 'code', codeLines(DDOF), 0); }
  if (k === 3) { PS.mode = 'run'; PS.a = V; PS.shown = V.length; PS.note = 'ค่าแกว่งรอบเส้นเดิม = นิ่ง'; paneTitle(api, 'out', 'ผลที่จอ'); paneSet(api, 'out', [{t: 'python cpk.py', k: 'cmd'}, printLine(V)]); paneSet(api, 'code', codeLines(), 2); }
  hi(api, []); reading(api, '-.----'); plotDraw(api);
}

/* ---------- cards ---------- */
function cardB(api, a = PS && PS.mode !== 'ddof' ? PS.a : V) {
  const st = stats(a), c = capab(st.m, st.s), near = st.m >= (LIM.L + LIM.U) / 2;
  api.cardB('คำนวณจากข้อมูลตอนนี้', `${st.n} ค่า`, `<div class="kv" style="padding:4px 16px 12px">
   <div>mean</div><div>${big(st.m) || st.m.toFixed(4)} V</div><div>s (หาร n-1)</div><div>${big(st.s) || st.s.toFixed(4)} V</div>
   <div>Cpu</div><div>(${LIM.U.toFixed(2)} − mean) ÷ 3s = ${f2(c.cpu)}</div><div>Cpl</div><div>(mean − ${LIM.L.toFixed(2)}) ÷ 3s = ${f2(c.cpl)}</div>
   <div>Cpk</div><div><b>${f2(c.cpk)}</b> มาจาก${near ? ' Cpu (ฝั่งบนใกล้กว่า)' : ' Cpl (ฝั่งล่างใกล้กว่า)'}</div><div>Cp</div><div>${f2(c.cp)}</div></div>`);
}
const C0 = {nb: 20, n: 200};
function card0(api) {
  const a = V.slice(0, C0.n), B = bins(a, C0.nb);
  api.cardA('ลองเปลี่ยน bins และจำนวนค่า', 'แท่งคำนวณใหม่จากข้อมูลจริง', `<label class="${NS}-sl">bins <input id="${NS}-nb" type="range" min="4" max="40" value="${C0.nb}"> <b>${C0.nb}</b></label>
   <label class="${NS}-sl">จำนวนค่า <input id="${NS}-n" type="range" min="10" max="200" step="5" value="${C0.n}"> <b>${C0.n}</b></label>
   <pre class="${NS}-pre">ax.hist(v[:${C0.n}], bins=${C0.nb})\nช่วงข้อมูล ${B.lo.toFixed(4)} ถึง ${B.hi.toFixed(4)} V\nช่องละ ${(B.w * 1000).toFixed(2)} mV  ช่องที่สูงสุดมี ${Math.max(...B.c)} ค่า</pre>
   <p class="defnote">bins น้อยไปจะเห็นแค่ไม่กี่แท่งจนดูทรงไม่ออก ส่วนข้อมูลน้อยไป ทรงระฆังจะยังไม่ขึ้น ลองลดจำนวนค่าเหลือสิบกว่าค่าแล้วดูกราฟ</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === NS + '-nb') C0.nb = +e.target.value; else if (id === NS + '-n') C0.n = +e.target.value; else return; card0(api); PS.mode = 'hist'; PS.a = V.slice(0, C0.n); PS.nb = C0.nb; PS.shown = PS.a.length; PS.lines = 1; PS.mean = true; plotDraw(api); cardB(api, PS.a); document.getElementById(id)?.focus(); };
}
const C1 = {off: 0, k: 1, L: 3.20, U: 3.40};
function card1(api) {
  const a = V.map(v => C1.off + 3.312 + (v - 3.312) * C1.k), st = stats(a), c = capab(st.m, st.s, C1.L, C1.U);
  api.cardA('Cpk จากข้อมูลที่แก้ได้', 'เลื่อนข้อมูลหรือเกณฑ์', `<label class="${NS}-sl">เลื่อนทุกค่า <input id="${NS}-off" type="range" min="-0.08" max="0.08" step="0.002" value="${C1.off}"> <b>${C1.off >= 0 ? '+' : ''}${C1.off.toFixed(3)}</b></label>
   <label class="${NS}-sl">กระจาย ×<input id="${NS}-k" type="range" min="0.5" max="2.5" step="0.05" value="${C1.k}"> <b>${C1.k.toFixed(2)}</b></label>
   <div class="${NS}-row">LSL <input id="${NS}-L" type="number" step="0.01" value="${C1.L}"> USL <input id="${NS}-U" type="number" step="0.01" value="${C1.U}"></div>
   <pre class="${NS}-pre">mean = ${st.m.toFixed(4)}   s = ${st.s.toFixed(4)}\ncpu = (${C1.U} - ${st.m.toFixed(3)}) / (3 × ${st.s.toFixed(4)}) = ${f2(c.cpu)}\ncpl = (${st.m.toFixed(3)} - ${C1.L}) / (3 × ${st.s.toFixed(4)}) = ${f2(c.cpl)}\ncpk = min(cpu, cpl) = ${f2(c.cpk)}\ncp  = (${C1.U} - ${C1.L}) / (6 × ${st.s.toFixed(4)}) = ${f2(c.cp)}</pre>
   <p class="defnote">${c.cpk < 1 ? api.res('Cpk ต่ำกว่า 1.0', 'bad') + ' คู่มือ NIST อยากได้อย่างน้อย 1.0 ' : ''}${c.cp - c.cpk > .3 ? 'Cp ยังสูงแต่ Cpk ตก เพราะข้อมูลเยื้องไปชิดขอบด้านหนึ่ง' : 'Cp กับ Cpk ใกล้กัน แปลว่าข้อมูลอยู่ค่อนกลางเกณฑ์'}</p>`);
  api.A.oninput = e => { const m = {[NS + '-off']: 'off', [NS + '-k']: 'k'}[e.target.id]; if (!m) return; C1[m] = +e.target.value; apply1(api); document.getElementById(e.target.id)?.focus(); };
  api.A.onchange = e => { const m = {[NS + '-L']: 'L', [NS + '-U']: 'U'}[e.target.id]; if (!m) return; const v = +e.target.value; if (isFinite(v)) C1[m] = v; if (C1.U <= C1.L) C1.U = +(C1.L + .01).toFixed(2); apply1(api); };
}
function apply1(api) {
  LIM.L = C1.L; LIM.U = C1.U; card1(api);
  psReset(); PS.a = V.map(v => +(C1.off + 3.312 + (v - 3.312) * C1.k).toFixed(4)); PS.shown = PS.a.length; PS.lines = 1; PS.mean = true; PS.gap = 1; plotDraw(api); cardB(api, PS.a);
  paneSet(api, 'out', [{t: 'python cpk.py', k: 'cmd'}, printLine(PS.a)]);
}
const C2 = {txt: '1, 2, 3', n: 5, seed: 1};
function card2(api) {
  const xs = C2.txt.split(/[\s,]+/).map(Number).filter(v => isFinite(v) && C2.txt.trim() !== ''), ok = xs.length >= 2, st = ok ? stats(xs) : null;
  const r = rng(C2.seed), pick = Array.from({length: C2.n}, () => V[Math.floor(r() * V.length)]), sp = stats(pick), c1 = capab(sp.m, sp.s), c0 = capab(sp.m, sp.s0);
  api.cardA('std หาร n-1 กับหาร n', 'พิมพ์ตัวเลขเองได้', `<div class="${NS}-row">ข้อมูล <input id="${NS}-x" type="text" value="${esc(C2.txt)}" style="flex:1;min-width:160px"></div>
   ${ok ? `<pre class="${NS}-pre">mean              = ${+st.m.toFixed(6)}\npd.Series(x).std() = ${+st.s.toFixed(6)}   (หาร n-1 = ${xs.length - 1})\nnp.std(x)          = ${+st.s0.toFixed(6)}   (หาร n = ${xs.length})\nnp.std(x, ddof=1)  = ${+st.s.toFixed(6)}</pre>` : '<p class="defnote">ใส่ตัวเลขอย่างน้อยสองตัว คั่นด้วยลูกน้ำ</p>'}
   <label class="${NS}-sl">สุ่ม VOUT มา <input id="${NS}-sn" type="range" min="3" max="200" value="${C2.n}"> <b>${C2.n} ค่า</b></label>
   <div class="defs" style="padding-top:0"><button data-re="1">สุ่มชุดใหม่</button></div>
   <p class="defnote">จาก ${C2.n} ค่า: Cpk ด้วย s แบบ n-1 = <b>${f2(c1.cpk)}</b> ด้วย s แบบ n = <b>${f2(c0.cpk)}</b> และ Cpk ของข้อมูลครบ 200 ค่าคือ 1.63 ${C2.n < 50 ? api.res('ข้อมูลน้อยกว่า 50 ค่า ตัวเลขยังแกว่ง', 'may') : ''}</p>`);
  api.A.onchange = e => { if (e.target.id !== NS + '-x') return; C2.txt = e.target.value.slice(0, 80); card2(api); const xs2 = C2.txt.split(/[\s,]+/).map(Number).filter(isFinite); if (xs2.length >= 2) { DD.x = xs2; DD.k = 4; plotDraw(api); } };
  api.A.oninput = e => { if (e.target.id !== NS + '-sn') return; C2.n = +e.target.value; card2(api); document.getElementById(NS + '-sn')?.focus(); };
  api.A.onclick = e => { if (!e.target.closest('[data-re]')) return; C2.seed++; card2(api); };
}
const C3 = {mix: false, over: false, drift: false, n: 200, seed: 5, view: 'hist'};
function card3(api) {
  const a = variant(C3), st = stats(a), c = capab(st.m, st.s), warn = [];
  if (C3.n < 50) warn.push('ข้อมูลน้อยกว่าราว 50 ค่า');
  if (C3.mix) warn.push('ปนสองสถานี histogram มีสองยอด');
  if (C3.drift) warn.push('ค่าค่อย ๆ ลอย กระบวนการยังไม่นิ่ง');
  if (C3.over) warn.push('มีค่า 9.9E+37 ทำให้ s พุ่ง');
  const ck = (id, v, t) => `<label class="${NS}-ck"><input type="checkbox" id="${NS}-${id}" ${v ? 'checked' : ''}> ${t}</label>`;
  api.cardA('ข้อมูลแบบนี้เชื่อ Cpk ได้ไหม', 'ติ๊กปัญหาแล้วดูกราฟ', `${ck('mix', C3.mix, 'ปนข้อมูลสองสถานี')}${ck('drift', C3.drift, 'ค่าค่อย ๆ ลอยขึ้น')}${ck('over', C3.over, 'มีค่า overload 9.9E+37 หนึ่งค่า')}
   <label class="${NS}-sl">จำนวนค่า <input id="${NS}-n3" type="range" min="5" max="200" step="5" value="${C3.n}"> <b>${C3.n}</b></label>
   <div class="defs" style="padding-top:0"><button data-v="hist" aria-pressed="${C3.view === 'hist'}">histogram</button><button data-v="run" aria-pressed="${C3.view === 'run'}">เรียงตามเวลา</button><button data-re="1">สุ่มชุดใหม่</button></div>
   <pre class="${NS}-pre">${esc(printLine(a))}</pre>
   <p class="defnote">${warn.length ? api.res('ยังไม่ควรรายงาน', 'bad') + ' ' + warn.join(' และ ') : api.res('ใช้ได้', 'ok') + ' ข้อมูลนิ่ง ทรงระฆังเดียว และมีพอ'}</p>`);
  api.A.onchange = e => { const m = {[NS + '-mix']: 'mix', [NS + '-drift']: 'drift', [NS + '-over']: 'over'}[e.target.id]; if (!m) return; C3[m] = e.target.checked; if (m === 'mix' && C3.mix) C3.drift = false; if (m === 'drift' && C3.drift) C3.mix = false; apply3(api); };
  api.A.oninput = e => { if (e.target.id !== NS + '-n3') return; C3.n = +e.target.value; apply3(api); document.getElementById(NS + '-n3')?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) C3.view = b.dataset.v; else if (b.dataset.re) C3.seed++; else return; apply3(api); };
}
function apply3(api) { card3(api); psReset(); PS.a = variant(C3); PS.mode = C3.view; PS.shown = PS.a.length; PS.lines = 1; PS.mean = true; plotDraw(api); cardB(api, PS.a); }
const CARDS = [card0, card1, card2, card3];

/* ---------- cues ---------- */
const CH = [10, 300];
const pulseLim = api => fire((async () => { for (let r = 0; r < 6; r++) { PS.lines = r % 2 ? 1 : .25; plotDraw(api); await api.sleep(260); } PS.lines = 1; plotDraw(api); })());
const CUE = [
  [ // 0 histogram
    a => { hi(a, ['fix', 'met']); a.chip(20, 22, 'วัด VOUT ทีละบอร์ด แล้วเขียนลงไฟล์'); PS.mode = 'run'; PS.shown = 1; PS.note = 'ค่าที่วัดได้เรียงตามเวลา ยังไม่ได้ทำ histogram'; fire(measure(a, 40, 110)); },
    a => { hi(a, []); paneHi(a, 'code', 4); a.chip(20, 300, 'vout.csv: หนึ่งบรรทัดต่อหนึ่งบอร์ด (ตัวอย่าง 200 ค่า)'); fire(measure(a, 200, 25)); },
    a => { paneSet(a, 'out', csvLines(V)); PN.out.off = PN.out.lines.length - PN.out.n; paneDraw(a, 'out'); paneHi(a, 'code', 15); a.chip(...CH, 'ax.hist(v, bins=20): แบ่ง 20 ช่อง นับว่าช่องละกี่ค่า'); PS.mode = 'hist'; PS.note = ''; PS.shown = 0; plotDraw(a); fire(dropIn(a, 0, 26, 330)); },
    a => { a.chip(...CH, 'ค่าสะสมมากขึ้น แท่งเรียงเป็นทรงระฆัง'); fire((async () => { if (PS.shown < 26) PS.shown = 26; await fillTo(a, V.length, 3800); })()); },
    a => { PS.shown = V.length; PS.lines = 1; paneHi(a, 'code', 16); plotDraw(a); a.chip(...CH, 'เส้นประแดง: LSL 3.20 V และ USL 3.40 V', 'bad'); pulseLim(a); fire((async () => { await a.sleep(1500); paneHi(a, 'code', 17); })()); },
    a => { PS.shown = V.length; PS.lines = 1; PS.mean = true; paneHi(a, 'code', 18); plotDraw(a); a.chip(...CH, `เส้นดำ: mean = ${stats(V).m.toFixed(3)} V`); },
    a => { PS.mean = true; a.chip(...CH, 'ระฆังเลื่อนไปชิดขอบ: บางตัวจะตก', 'bad'); const a0 = V; fire((async () => { await a.tween(1800, e => { PS.a = a0.map(v => v + .07 * Math.sin(e * Math.PI)); PS.xr = [3.19, 3.41]; plotDraw(a); }); PS.a = a0; PS.xr = null; plotDraw(a); })()); },
    a => { PS.a = V; PS.xr = null; paneHi(a, 'code', 21); PS.saved = true; plotDraw(a); a.chip(...CH, "fig.savefig('vout_hist.png') ได้ไฟล์ภาพแนบรายงาน"); }
  ],
  [ // 1 Cpk in code
    a => { paneHi(a, 'code', 3); a.chip(...CH, 'ให้ Python คิด Cpk จากข้อมูลจริง'); },
    a => { paneHi(a, 'code', 3); pulseLim(a); fire((async () => { await a.sleep(1300); paneHi(a, 'code', 4); })()); a.chip(...CH, 'LSL, USL = 3.20, 3.40 แล้วอ่านคอลัมน์ value'); },
    a => { paneHi(a, 'code', 6); PS.mean = true; plotDraw(a); a.chip(...CH, `mean = ${stats(V).m.toFixed(3)}   s = ${stats(V).s.toFixed(4)}`); fire((async () => { await a.sleep(1200); paneHi(a, 'code', 7); await a.tween(1400, e => { PS.s3 = e; plotDraw(a); }); })()); },
    a => { PS.mean = true; PS.s3 = 1; paneHi(a, 'code', 8); a.chip(...CH, 'Cpu = (USL - mean) / 3s'); fire(a.tween(1500, e => { PS.gap = e; plotDraw(a); })); },
    a => { PS.gap = 1; paneHi(a, 'code', 9); const c = capab(stats(V).m, stats(V).s); a.chip(...CH, `Cpu = ${c.cpu.toFixed(2)}  Cpl = ${c.cpl.toFixed(2)}  Cpk = min = ${c.cpk.toFixed(2)}`); fire((async () => { await a.sleep(1400); paneHi(a, 'code', 10); })()); },
    a => { paneHi(a, 'code', 11); PS.gap = 0; const c = capab(stats(V).m, stats(V).s); a.chip(...CH, `Cp = (USL - LSL) / 6s = ${c.cp.toFixed(2)} ดูแค่ความกว้าง`); fire(a.tween(1600, e => { PS.s3 = 1 + e; plotDraw(a); })); },
    a => { PS.s3 = 1; PS.gap = 1; plotDraw(a); paneHi(a, 'code', 12); a.chip(...CH, 'print: ได้ตัวเลขชุดเดียวกับในหน้า'); fire(panePrint(a, 'out', [printLine(V)], 100)); },
    a => { PS.gap = 1; a.chip(...CH, '(3.40 - 3.312) / (3 × 0.018) = 1.63 ตรงกัน'); fire((async () => { for (let r = 0; r < 6; r++) { PS.gap = r % 2 ? 1 : .6; plotDraw(a); await a.sleep(300); } PS.gap = 1; plotDraw(a); })()); }
  ],
  [ // 2 ddof
    a => { DD.k = 0; plotDraw(a); a.chip(...CH, 's มีสองแบบ: หาร n หรือหาร n-1'); },
    a => { paneHi(a, 'code', 3); fire(a.tween(1200, e => { DD.k = e; plotDraw(a); })); a.chip(...CH, 'ข้อมูล 1 2 3 ค่าเฉลี่ย = 2'); },
    a => { DD.k = 1; fire(a.tween(1600, e => { DD.k = 1 + e; plotDraw(a); })); a.chip(...CH, 'ระยะยกกำลังสอง 1 + 0 + 1 = 2'); },
    a => { DD.k = 3; plotDraw(a); paneHi(a, 'code', 4); a.chip(...CH, 'pandas: √(2 ÷ 2) = 1.0'); fire(panePrint(a, 'out', ['1.0'])); },
    a => { DD.k = 4; plotDraw(a); paneHi(a, 'code', 5); a.chip(...CH, 'numpy: √(2 ÷ 3) = 0.816', 'may'); fire(panePrint(a, 'out', ['0.816496580927726'])); },
    a => { DD.k = 4; paneHi(a, 'code', 6); a.chip(...CH, 'np.std(x, ddof=1) ได้ 1.0 ตรงกับ pandas'); fire(panePrint(a, 'out', ['1.0'])); },
    a => { DD.k = 4; const c = G.cu; a.chip(...CH, 'Cpk จาก 5 ค่า: สุ่มใหม่แต่ละครั้งได้ไม่เท่ากัน', 'may'); fire((async () => { const r = rng(3); for (let t = 0; t < 14 && c === G.cu; t++) { const p = Array.from({length: 5}, () => V[Math.floor(r() * V.length)]), st = stats(p); DD.cpk = `สุ่ม 5 ค่า ครั้งที่ ${t + 1}: Cpk = ${capab(st.m, st.s).cpk.toFixed(2)}   (ครบ 200 ค่า = 1.63)`; plotDraw(a); await a.sleep(420); } })()); },
    a => { DD.cpk = ''; DD.k = 4; plotDraw(a); a.chip(...CH, 'เขียนในรายงานว่าใช้ s แบบไหน'); }
  ],
  [ // 3 before trusting Cpk
    a => { PS.mode = 'run'; PS.a = V; PS.shown = 0; PS.note = ''; a.chip(...CH, 'เช็กสามเรื่อง: ทรงระฆัง นิ่ง และมีพอ'); fire(a.tween(2400, e => { PS.shown = Math.max(2, Math.round(e * V.length)); plotDraw(a); })); },
    a => { PS.mode = 'run'; PS.a = V; PS.shown = V.length; PS.note = 'ค่าแกว่งรอบเส้นเดิม = นิ่ง'; plotDraw(a); a.chip(...CH, 'เรียงตามเวลา: แกว่งรอบเส้นเดิม คิด Cpk ได้'); },
    a => { const d = variant({drift: true}); PS.mode = 'run'; PS.a = d; PS.note = 'ค่อย ๆ ลอยขึ้น = ยังห้ามคิด'; fire(a.tween(2400, e => { PS.shown = Math.max(2, Math.round(e * d.length)); plotDraw(a); })); a.chip(...CH, 'ค่าค่อย ๆ ลอย: กระบวนการยังไม่นิ่ง', 'bad'); fire(panePrint(a, 'out', [printLine(d), {t: '# กระบวนการยังไม่นิ่ง ยังห้ามใช้', k: 'c'}], 100)); },
    a => { const d = variant({mix: true}); PS.mode = 'hist'; PS.a = d; PS.lines = 1; PS.mean = true; PS.note = 'สองยอด'; PS.shown = 0; fire(fillTo(a, d.length, 2600)); a.chip(...CH, 'ปนสองสถานี: histogram มีสองยอด แยกกลุ่มก่อน', 'bad'); fire(panePrint(a, 'out', [printLine(d), {t: '# สองยอด ต้องแยกกลุ่มก่อน', k: 'c'}], 100)); },
    a => { const d = variant({over: true}); PS.mode = 'hist'; PS.a = d; PS.lines = 1; PS.mean = true; PS.note = 'มี 9.9E+37 อยู่ค่าเดียว'; PS.shown = d.length; plotDraw(a); a.chip(...CH, 'ค่า overload ค่าเดียว: s พุ่ง Cpk ใช้ไม่ได้', 'bad'); fire(panePrint(a, 'out', [printLine(d)], 100)); },
    a => { const c = G.cu; PS.mode = 'hist'; PS.note = ''; a.chip(...CH, 'NIST: ราว 50 ค่าขึ้นไป งานศึกษาจริง 100 ค่าขึ้นไป'); fire((async () => { for (const n of [10, 20, 50, 100, 200]) { if (c !== G.cu) return; const d = V.slice(0, n); PS.a = d; PS.shown = n; PS.note = `${n} ค่า  Cpk = ${capab(stats(d).m, stats(d).s).cpk.toFixed(2)}`; plotDraw(a); await a.sleep(900); } })()); },
    a => { PS.mode = 'run'; PS.a = variant({drift: true}); PS.shown = PS.a.length; PS.note = 'แบบในรูปด้านข้าง: จุดหลุดแถบแดง = หาสาเหตุก่อน'; plotDraw(a); a.chip(...CH, 'กราฟคุมในโรงงาน: จุดหลุดแถบแดง หาสาเหตุก่อน', 'may'); },
    a => { PS.mode = 'hist'; PS.a = V; PS.shown = V.length; PS.note = ''; plotDraw(a); a.chip(...CH, 'Cpk ขั้นต่ำ เช่น 1.33 ถามพี่ที่หน้างาน', 'may'); }
  ]
];

/* ---------- lab ---------- */
const LB = {over: false, st: 'all', seed: 21, ran: null};
function labData(seed) {
  const r = rng(seed), rows = [];
  for (let i = 0; i < 240; i++) { const st = i % 2 ? 'FCT-2' : 'FCT-1'; rows.push({st, v: +((st === 'FCT-1' ? 3.296 : 3.334) + .010 * gauss(r)).toFixed(4)}); }
  rows[149].v = 9.9e37;
  return rows;
}
let LD = labData(LB.seed);
const labPick = () => LD.filter(r => (LB.st === 'all' || r.st === LB.st) && (!LB.over || r.v < 1e30)).map(r => r.v);
function labCode() {
  const L = ["v = pd.read_csv('vout.csv')        # คอลัมน์ station, value (ตัวอย่าง)"];
  if (LB.over) L.push("v = v[v['value'] < 1e30]           # ตัดค่า overload 9.9E+37");
  if (LB.st !== 'all') L.push(`v = v[v['station'] == '${LB.st}']`);
  L.push("v = v['value']", "mean, s = v.mean(), v.std()", "cpk = min(USL - mean, mean - LSL) / (3 * s)", "ax.hist(v, bins=20)", "fig.savefig('vout_hist.png', dpi=150)");
  return L;
}
function labCard(api) {
  const sel = `<select id="${NS}-lst">${[['all', 'รวมทุกสถานี'], ['FCT-1', 'FCT-1'], ['FCT-2', 'FCT-2']].map(([a, b]) => `<option value="${a}" ${a === LB.st ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  api.cardA('ทำรายงาน Cpk ของ VOUT', `${LD.length} ค่าจากสองสถานี (ตัวอย่าง)`, `<label class="${NS}-ck"><input type="checkbox" id="${NS}-lov" ${LB.over ? 'checked' : ''}> กรองค่า overload ออก</label>
   <div class="${NS}-row">ใช้ข้อมูล ${sel}</div>
   <div class="defs" style="padding-top:0"><button data-new="1">สุ่มข้อมูลชุดใหม่</button></div>
   <p class="defnote">ตั้งค่าแล้วกด <b>คำนวณ</b> ด้านบน ระบบจะอ่านไฟล์ วาด histogram คิด Cpk แล้ว savefig ให้</p>`);
  api.A.onchange = e => { if (e.target.id === NS + '-lov') LB.over = e.target.checked; else if (e.target.id === NS + '-lst') LB.st = e.target.value; else return; LB.ran = null; labCard(api); paneSet(api, 'code', codeLines(labCode())); api.side(labSide()); };
  api.A.onclick = e => { if (!e.target.closest('[data-new]')) return; LB.seed++; LD = labData(LB.seed); LB.ran = null; labCard(api); api.side(labSide()); };
}
function labSide() {
  const per = ['FCT-1', 'FCT-2'].map(s => { const a = LD.filter(r => r.st === s && r.v < 1e30).map(r => r.v), st = stats(a); return [s, st, capab(st.m, st.s)]; });
  let h = `<div class="blk stepc"><h3><i>Cpk</i>ทำรายงานให้เชื่อได้</h3><p>ก่อนส่งตัวเลข ให้ <b>ดู histogram ก่อน</b> ข้อมูลต้องนิ่ง เป็นทรงระฆังเดียว และมีราว 50 ค่าขึ้นไป ค่าที่วัดพังต้องกรองออก และข้อมูลที่ค่าเฉลี่ยต่างกันต้องแยกกลุ่ม</p></div>`;
  if (LB.ran) {
    const {st, c, a} = LB.ran, w = [];
    if (a.some(v => v > 1e30)) w.push('มีค่า 9.9E+37 ทำให้ s พุ่ง ตัวเลข Cpk จึงใช้ไม่ได้');
    else if (LB.st === 'all') w.push('ข้อมูลสองสถานีมีค่าเฉลี่ยต่างกัน histogram มีสองยอด ควรแยกทีละสถานี');
    h += `<div class="blk"><div class="kv"><div>ที่คำนวณได้</div><div>n=${st.n} Cpk = <b>${f2(c.cpk)}</b></div>${per.map(([s, q, cc]) => `<div>${s} (กรองแล้ว)</div><div>mean ${q.m.toFixed(3)} s ${q.s.toFixed(4)} Cpk ${cc.cpk.toFixed(2)}</div>`).join('')}</div></div>`;
    h += w.length ? `<div class="blk miss"><h4>ยังส่งไม่ได้</h4><ul>${w.map(x => `<li>${x}</li>`).join('')}</ul></div>` : `<div class="blk"><p>${api0.res('ส่งได้', 'ok')} ข้อมูลของ ${LB.st} สะอาด ทรงระฆังเดียว และมี ${st.n} ค่า เกณฑ์ Cpk ขั้นต่ำของลูกค้า <b>ถามพี่ที่หน้างาน</b></p></div>`;
  }
  return h;
}
let api0 = TDX.api;
async function labGo(api) {
  G.cu++; const c0 = G.cu, a = labPick(), st = stats(a), c = capab(st.m, st.s);
  LIM.L = 3.20; LIM.U = 3.40; LB.ran = null; api.side(labSide());
  paneSet(api, 'code', codeLines(labCode())); paneTitle(api, 'out', 'vout.csv'); paneSet(api, 'out', [{t: 'station,value', k: 'h'}]);
  psReset(); PS.a = a; PS.shown = 0; hi(api, ['fix', 'met']); paneHi(api, 'code', 0); api.chip(20, 22, 'อ่าน vout.csv');
  for (let i = 0; i < 24 && c0 === G.cu; i++) { const r = LD[i]; reading(api, fmtV(r.v) + ' V'); PN.out.lines.push({t: `${r.st},${fmtV(r.v)}`, k: 'o'}); if (PN.out.lines.length - PN.out.off > PN.out.n) PN.out.off++; paneDraw(api, 'out'); await api.sleep(60); }
  PN.out.lines.push({t: '...', k: 'o'}, {t: `${LD[149].st},${fmtV(LD[149].v)}`, k: 'err'}); PN.out.off = Math.max(0, PN.out.lines.length - PN.out.n); paneDraw(api, 'out');
  let li = 1; if (LB.over) { paneHi(api, 'code', li++); api.chip(...CH, 'ตัดแถวที่ value ไม่ต่ำกว่า 1e30 ออก'); await api.sleep(900); }
  if (LB.st !== 'all') { paneHi(api, 'code', li++); api.chip(...CH, `เลือกเฉพาะ ${LB.st}`); await api.sleep(900); }
  hi(api, []); paneHi(api, 'code', li + 3); api.chip(...CH, 'ax.hist(v, bins=20)');
  await dropIn(api, 0, Math.min(12, a.length), 220); await fillTo(api, a.length, 2600);
  PS.lines = 1; PS.mean = true; plotDraw(api); paneHi(api, 'code', li + 2);
  paneTitle(api, 'out', 'ผลที่จอ'); paneSet(api, 'out', [{t: 'python cpk.py', k: 'cmd'}]);
  await panePrint(api, 'out', [printLine(a)], 200);
  PS.gap = 1; plotDraw(api); await api.sleep(600);
  paneHi(api, 'code', li + 4); PS.saved = true; plotDraw(api);
  LB.ran = {st, c, a}; api.side(labSide()); cardB(api, a);
  api.chip(...CH, a.some(v => v > 1e30) ? 'มีค่า overload: Cpk ใช้ไม่ได้' : LB.st === 'all' ? 'สองยอด: แยกสถานีก่อน' : `Cpk ${LB.st} = ${f2(c.cpk)}`, a.some(v => v > 1e30) || LB.st === 'all' ? 'bad' : '');
}

TDX.add({
  id: 'b2-2',
  title: 'histogram และ Cpk ด้วย Python',
  sub: 'ผ่านเกณฑ์ทุกตัววันนี้ ไม่ได้แปลว่าพรุ่งนี้จะผ่าน **Cpk บอกว่าค่าวัดอยู่ห่างขอบเกณฑ์แค่ไหน** และ Python วาด histogram กับคิด Cpk จากไฟล์ผลวัดได้ในไม่กี่บรรทัด',
  cap: 'ค่า VOUT 200 ค่าและเกณฑ์ 3.20 ถึง 3.40 V เป็นข้อมูลสมมติตามตัวอย่างในหน้า กราฟและตัวเลขคำนวณจริงจากข้อมูลชุดนี้',
  alt: 'สถานี FCT กับมิเตอร์วัด VOUT ค่าที่วัดถูกเขียนลง vout.csv แล้วตกลงเป็นแท่ง histogram พร้อมโค้ด Python',
  view: [1040, 610],
  css: `
#scene .${NS}-pb{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .${NS}-pl{stroke:#3a434b;stroke-width:1}
#scene .${NS}-pt{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .${NS}-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .${NS}-tl tspan{white-space:pre}
#scene .${NS}-s{fill:#f4c64e!important}#scene .${NS}-c{fill:#9fe3b5!important}#scene .${NS}-ln{fill:#6b7883!important}
#scene .${NS}-pr{fill:#7fd39a!important}#scene .${NS}-err{fill:#ff8a8a!important}#scene .${NS}-h{fill:#8fc1ff!important}#scene .${NS}-o{fill:#e8ecef!important}
#scene .${NS}-hi{fill:rgba(244,198,78,.2);stroke:#f4c64e;stroke-width:1}
#scene .${NS}-fig{fill:#ffffff;stroke:#9aa3ad;stroke-width:1}
#scene .${NS}-figbar{fill:#eceff2;stroke:#9aa3ad;stroke-width:1}
#scene .${NS}-figt{font:600 12.5px var(--sans);fill:#333!important}
#scene .${NS}-axbox{fill:none;stroke:#222;stroke-width:1.1}
#scene .${NS}-axis{stroke:#222;stroke-width:1.4}
#scene .${NS}-tk{stroke:#222;stroke-width:1}
#scene .${NS}-tkt{font:500 12px var(--mono);fill:#222!important}
#scene .${NS}-axl{font:500 13px var(--mono);fill:#222!important}
#scene .${NS}-bar{fill:#1f77b4;stroke:#1f77b4;stroke-width:.4}
#scene .${NS}-lim{stroke:#d62728;stroke-width:2;stroke-dasharray:7 4}
#scene .${NS}-mean{stroke:#000;stroke-width:2}
#scene .${NS}-limt{font:600 12px var(--mono);fill:#d62728!important}
#scene .${NS}-leg{fill:#fff;stroke:#ccc;stroke-width:1;opacity:.92}
#scene .${NS}-legt{font:500 12px var(--mono);fill:#222!important}
#scene .${NS}-band{fill:#f4c64e;opacity:.18}
#scene .${NS}-s3{stroke:#b86e00;stroke-width:2.4}
#scene .${NS}-s3t{font:700 12.5px var(--mono);fill:#8a5300!important}
#scene .${NS}-gap{stroke:#2ca02c;stroke-width:2.6}#scene .${NS}-gaph{fill:#2ca02c}
#scene .${NS}-gapt{font:700 12.5px var(--mono);fill:#1d7a1d!important}
#scene .${NS}-note{font:700 13px var(--sans);fill:#c0392b!important}
#scene .${NS}-drop{fill:#ff7f0e;stroke:#fff;stroke-width:1.5}
#scene .${NS}-run{fill:none;stroke:#1f77b4;stroke-width:1.4}
#scene .${NS}-saved{fill:#e3f1e7;stroke:#2ca02c;stroke-width:1.4}#scene .${NS}-savedt{font:600 12px var(--mono);fill:#1d7a1d!important}
#scene .${NS}-dot{fill:#1f77b4;stroke:#fff;stroke-width:1.5}
#scene .${NS}-sq{fill:#ff7f0e;opacity:.35;stroke:#ff7f0e}
#scene .${NS}-sqt{font:600 12px var(--mono);fill:#a34d00!important}
#scene .${NS}-eq{font:500 13px var(--mono);fill:#222!important}
#scene .${NS}-eqv{font:700 15px var(--mono)}#scene .${NS}-eqv.g{fill:#1d7a1d!important}#scene .${NS}-eqv.y{fill:#a34d00!important}
#scene .${NS}-eqb{stroke-width:1.4}#scene .${NS}-eqb.g{fill:#e3f1e7;stroke:#2ca02c}#scene .${NS}-eqb.y{fill:#fff1e0;stroke:#ff7f0e}
#scene .${NS}-sel{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}#scene .${NS}-sel.on{opacity:1}
#scene .${NS}-lcd{fill:#c8d6b4;stroke:#3a3f45;stroke-width:1}
#scene .${NS}-lcdt{font:700 12px var(--mono);fill:#1c2a12!important}#scene .${NS}-lcdt.bad{fill:#b00!important}
#scene .${NS}-tp{fill:#f4c64e;stroke:#7a5200;stroke-width:1.2}
#scene .${NS}-lead{fill:none;stroke-width:2.6;stroke-linecap:round}#scene .${NS}-lead.r{stroke:#d22f2a}#scene .${NS}-lead.k{stroke:#1c1c1e}
.${NS}-pre{margin:8px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre;overflow:auto;border-radius:6px}
.${NS}-sl{display:flex;align-items:center;gap:10px;padding:6px 16px;font-size:14px}.${NS}-sl input{flex:1;min-width:120px;accent-color:var(--blue)}.${NS}-sl b{font:600 14px var(--mono);min-width:56px}
.${NS}-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 16px 4px;font:500 14px var(--mono)}
.${NS}-row input,.${NS}-row select{height:38px;width:96px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--mono);padding:0 8px}
.${NS}-row select{width:auto}
.${NS}-ck{display:flex;align-items:center;gap:8px;padding:5px 16px;font-size:14px}
`,
  steps: [
    {t: 'histogram บอกอะไร',
      p: 'histogram คือการเอาค่าวัดของบอร์ดหลายตัวมาแบ่งเป็นช่อง แล้วนับว่าแต่ละช่องมีกี่ค่า จะได้ภาพทรงระฆัง เส้น **LSL** คือขอบล่างและ **USL** คือขอบบนของเกณฑ์ ถ้าระฆังกว้างหรือชิดขอบ **บอร์ดบางตัวจะตกได้แม้วันนี้ยังผ่านหมด**',
      kv: [['ไฟล์ตัวอย่าง', '`vout.csv` มีค่า VOUT ทีละบอร์ด 200 ค่า (ข้อมูลสมมติ)'], ['เกณฑ์ตัวอย่าง', 'LSL 3.20 V และ USL 3.40 V'], ['ax.hist(v, bins=20)', 'แบ่งข้อมูลเป็น 20 ช่องที่กว้างเท่ากัน'], ['ax.axvline / savefig', 'ขีดเส้นตั้งของ LSL USL และ mean แล้วบันทึกเป็นไฟล์ .png แนบรายงานได้']],
      mis: ['ปนข้อมูลหลายสถานีหรือหลายล็อตที่ค่าเฉลี่ยต่างกัน histogram จะมี 2 ยอดและสูตร Cpk ใช้ไม่ได้ **ต้องแยกกลุ่มก่อน** (หน้า 01)'],
      q: {q: 'วันนี้บอร์ดผ่านเกณฑ์ทุกตัว แต่ histogram ชิดเส้น USL มาก แปลว่าอะไร', o: ['ไม่มีปัญหา เพราะผ่านทุกตัว', 'บอร์ดบางตัวอาจตกในวันต่อไป เพราะค่าอยู่ใกล้ขอบเกณฑ์', 'มิเตอร์เสีย'], a: 1, w: 'ระฆังที่ชิดขอบแปลว่ามีค่าจำนวนหนึ่งอยู่ใกล้ขอบมาก ขยับนิดเดียวก็หลุดเกณฑ์'},
      say: ['บอร์ดที่ผ่านเกณฑ์ทุกตัววันนี้ ไม่ได้แปลว่าพรุ่งนี้จะผ่าน เราจึงต้องดูว่าค่าที่วัดได้อยู่ห่างขอบเกณฑ์แค่ไหน',
        'ดูที่ไฟล์ vout.csv ด้านล่างซ้าย สถานีวัดแรงดัน VOUT ของบอร์ดทีละตัวแล้วเขียนค่าลงไฟล์ ข้อมูลชุดนี้เป็นตัวอย่างสองร้อยค่า',
        'คำสั่ง `ax.hist(v, bins=20)` แบ่งช่วงของข้อมูลเป็นยี่สิบช่องที่กว้างเท่ากัน แล้วนับว่าแต่ละช่องมีกี่ค่า ดูค่าที่ตกลงไปเป็นแท่งทีละค่า',
        'เมื่อค่าสะสมมากขึ้น แท่งจะเรียงกันเป็นรูปทรงระฆัง ตรงกลางสูง และสองข้างค่อย ๆ เตี้ยลง',
        'เส้นประสีแดงทางซ้ายคือ LSL ที่สามจุดสองศูนย์โวลต์ และทางขวาคือ USL ที่สามจุดสี่ศูนย์โวลต์ ซึ่งวาดด้วยคำสั่ง `ax.axvline`',
        'เส้นสีดำตรงกลางคือค่าเฉลี่ย ซึ่งตอนนี้อยู่ที่ประมาณสามจุดสามหนึ่งสองโวลต์',
        'ถ้าระฆังกว้างขึ้น หรือเลื่อนไปชิดเส้นแดงด้านใดด้านหนึ่ง บอร์ดบางตัวจะตกได้ แม้วันนี้จะยังผ่านทุกตัว',
        'สุดท้าย `fig.savefig` บันทึกภาพนี้เป็นไฟล์ PNG เพื่อเอาไปแนบในรายงาน']},
    {t: 'คำนวณ Cpk ในโค้ด',
      p: 'สูตรจาก NIST คือ `Cpu = (USL - mean) / 3s` และ `Cpl = (mean - LSL) / 3s` แล้ว **`Cpk = min(Cpu, Cpl)`** คือฝั่งที่แย่กว่า ส่วน `Cp = (USL - LSL) / 6s` ดูแค่ความกว้าง ในโค้ดเราใช้ `v.mean()` และ `v.std()` ของข้อมูลจริงแทนค่าของประชากร',
      kv: [['ผลตัวอย่าง', '`n=200 mean=3.312 s=0.0180 Cp=1.85 Cpk=1.63`'], ['เช็กด้วยมือ', '(3.40 − 3.312) ÷ (3 × 0.018) = 1.63 ฝั่งบนใกล้กว่า Cpk จึงมาจาก Cpu'], ['ตัวอย่างใน NIST', 'LSL 8 USL 20 s = 2 ถ้า mean 14 ได้ Cpk 1.0 แต่ถ้า mean 16 ได้ Cpk 0.67'], ['คู่มือ NIST', 'อยากได้ Cpk อย่างน้อย 1.0 ตัวอย่าง mean 16 จึงถือว่ายังไม่ดี']],
      mis: ['Cpk ขั้นต่ำที่ยอมรับ เช่น 1.33 แต่ละลูกค้าและโรงงานกำหนดเอง **ถามพี่ที่หน้างาน**'],
      q: {q: 'mean = 3.25 s = 0.01 LSL 3.20 USL 3.40 ค่า Cpk เท่ากับเท่าไร', o: ['1.67', '5.00', '3.33'], a: 0, w: 'ฝั่งล่างใกล้กว่า Cpl = (3.25 − 3.20) ÷ (3 × 0.01) = 1.67 และ Cpk คือค่าที่น้อยกว่าระหว่าง Cpu กับ Cpl'},
      say: ['ตอนนี้เราจะให้ Python คำนวณ Cpk จากข้อมูลจริง ให้ดูบรรทัดที่ถูกไฮไลต์ในโค้ดด้านล่างขวา',
        'บรรทัดแรกตั้งเกณฑ์ตัวอย่าง LSL สามจุดสองศูนย์ และ USL สามจุดสี่ศูนย์ แล้วบรรทัดต่อมาอ่านคอลัมน์ value จากไฟล์ vout.csv',
        '`v.mean()` หาค่าเฉลี่ยได้สามจุดสามหนึ่งสอง ส่วน `v.std()` หาค่าส่วนเบี่ยงเบนมาตรฐานหรือ s ได้ศูนย์จุดศูนย์หนึ่งแปด ซึ่งบอกว่าข้อมูลกระจายกว้างแค่ไหน',
        'Cpu คือระยะจากค่าเฉลี่ยถึง USL หารด้วยสามเท่าของ s ดูลูกศรสีเขียวที่วิ่งจากเส้นดำไปถึงเส้นแดงด้านขวา',
        'Cpl คือระยะจาก LSL ถึงค่าเฉลี่ยหารด้วยสามเท่าของ s และ Cpk คือค่าที่น้อยกว่าในสองตัวนี้ เพราะฝั่งที่ใกล้ขอบกว่าคือฝั่งที่จะตกก่อน',
        'Cp คือความกว้างของเกณฑ์หารด้วยหกเท่าของ s ตัวนี้ดูแค่ความกว้าง ไม่สนใจว่าระฆังเยื้องไปทางไหน',
        'บรรทัด print แสดงผล n เท่ากับสองร้อย Cp เท่ากับหนึ่งจุดแปดห้า และ Cpk เท่ากับหนึ่งจุดหกสาม',
        'ลองเช็กด้วยมือ สามจุดสี่ลบสามจุดสามหนึ่งสองได้ศูนย์จุดศูนย์แปดแปด หารด้วยสามคูณศูนย์จุดศูนย์หนึ่งแปดได้หนึ่งจุดหกสาม ซึ่งตรงกับที่ Python คำนวณ']},
    {t: 'std ของ pandas กับ numpy ไม่เท่ากัน',
      p: 'pandas `.std()` หารด้วย **n-1** ส่วน numpy `np.std()` หารด้วย **n** ถ้าไม่ใส่ `ddof` ข้อมูลชุดเดียวกันจึงได้ s ไม่เท่ากัน ถ้าใช้ numpy ให้เขียน `np.std(x, ddof=1)` เพื่อให้ตรงกับ pandas และ **เขียนในรายงานว่าใช้แบบไหน**',
      kv: [['ข้อมูล 1 2 3', 'mean = 2'], ['pandas .std()', 'หาร n-1 ได้ 1.0'], ['numpy np.std()', 'หาร n ได้ 0.816'], ['ddof=1', 'ทำให้ numpy หาร n-1 เหมือน pandas']],
      mis: ['คิด Cpk จากค่าไม่กี่ตัว **ตัวเลขจะแกว่งมาก** ต้องรอให้ได้ข้อมูลพอก่อน'],
      q: {q: 'ข้อมูลชุดเดียวกัน pandas ได้ s = 1.0 ถ้าใช้ np.std() โดยไม่ใส่ ddof จะได้ค่าแบบไหน', o: ['เท่ากับ 1.0', 'น้อยกว่า 1.0 เพราะหารด้วย n', 'มากกว่า 1.0 เพราะหารด้วย n'], a: 1, w: 'np.std() หารด้วย n ซึ่งมากกว่า n-1 ผลที่ได้จึงน้อยกว่า'},
      say: ['ค่า s มีสองแบบที่ต่างกันนิดเดียว แต่ทำให้ตัวเลขไม่ตรงกัน คือแบบหารด้วย n และแบบหารด้วย n ลบหนึ่ง',
        'ลองดูข้อมูลสามค่า คือหนึ่ง สอง และสาม ค่าเฉลี่ยของชุดนี้เท่ากับสอง',
        'ระยะห่างจากค่าเฉลี่ยยกกำลังสองของแต่ละค่าได้หนึ่ง ศูนย์ และหนึ่ง รวมกันได้สอง',
        'pandas เอาสองไปหารด้วย n ลบหนึ่งซึ่งเท่ากับสอง ได้หนึ่ง แล้วถอดรากที่สอง จึงได้ s เท่ากับหนึ่งจุดศูนย์',
        'ส่วน numpy ถ้าไม่ใส่ ddof จะหารด้วย n ซึ่งเท่ากับสาม ได้ศูนย์จุดหกหกเจ็ด แล้วถอดรากที่สองได้ศูนย์จุดแปดหนึ่งหก',
        'ข้อมูลชุดเดียวกันจึงได้ s ไม่เท่ากัน ถ้าใช้ numpy ให้ใส่ ddof เท่ากับหนึ่ง ผลจะตรงกับ pandas',
        'ยิ่งข้อมูลน้อย สองแบบนี้ยิ่งต่างกันมาก และ Cpk ที่คิดจากค่าไม่กี่ตัวก็แกว่งมาก ดูตัวเลขด้านล่างกราฟที่สุ่มห้าค่าใหม่ทุกครั้ง',
        'ในรายงานให้เขียนไว้ด้วยว่าคำนวณ s แบบไหน คนอ่านจะได้คิดตามได้ตรงกัน']},
    {t: 'ก่อนเชื่อตัวเลข Cpk',
      p: 'สูตรนี้ **สมมติว่าข้อมูลกระจายแบบปกติ (ทรงระฆัง) และกระบวนการนิ่ง** ให้เรียงค่าตามเวลาแล้วดูด้วยตาก่อน NIST ให้มีข้อมูลราว **50 ค่าขึ้นไป** และงานศึกษา capability จริงใช้ 100 ค่าขึ้นไป ข้อมูลที่ปนหลายสถานีหรือมีค่าวัดพังต้องแยกหรือกรองออกก่อน',
      kv: [['นิ่งหรือยัง', 'เรียงค่าตามเวลา ถ้าค่าค่อย ๆ ลอย ยังห้ามคิด Cpk'], ['สองยอด', 'ปนหลายสถานีหรือหลายล็อตที่ค่าเฉลี่ยต่างกัน ต้องแยกกลุ่มก่อน'], ['ค่า overload', '`9.9E+37` หรือค่าจากรอบที่วัดพังทำให้ s พุ่ง ต้องกรองออก'], ['จำนวนข้อมูล', 'ราว 50 ค่าขึ้นไป งานศึกษา capability จริง 100 ค่าขึ้นไป']],
      mis: ['รวมค่า overload `9.9E+37` หรือค่าจากรอบที่วัดพังเข้าไป **s จะพุ่ง** ต้องกรองออกก่อน'],
      q: {q: 'histogram ของ VOUT มีสองยอด ควรทำอะไรก่อนคิด Cpk', o: ['คิด Cpk รวมได้เลย', 'แยกข้อมูลตามสถานีหรือล็อตก่อน แล้วคิดทีละกลุ่ม', 'เพิ่ม bins เป็น 50'], a: 1, w: 'สองยอดแปลว่าข้อมูลมาจากกลุ่มที่ค่าเฉลี่ยต่างกัน แต่สูตร Cpk ใช้กับทรงระฆังเดียว'},
      photos: [{f: 'scr_control_chart.jpg', t: 'กราฟคุมกระบวนการ ค่าเรียงตามวันที่วัด จุดสีแดงด้านบนหลุดเข้าไปในแถบสีแดง ช่วงนั้นกระบวนการไม่นิ่ง ต้องหาสาเหตุก่อนคิด Cpk'}],
      say: ['ก่อนจะเชื่อตัวเลข Cpk ต้องเช็กสามเรื่อง คือข้อมูลเป็นทรงระฆังหรือไม่ กระบวนการนิ่งหรือไม่ และมีข้อมูลพอหรือไม่',
        'ดูกราฟตอนนี้ เราเรียงค่าตามลำดับเวลาที่วัด ถ้าค่าแกว่งขึ้นลงอยู่รอบเส้นเดิมแปลว่านิ่ง จึงคิด Cpk ได้',
        'แต่ถ้าค่าค่อย ๆ ลอยขึ้นแบบนี้ แปลว่ากระบวนการยังไม่นิ่ง ยังห้ามคิด Cpk และต้องหาสาเหตุก่อน',
        'ถ้าเอาข้อมูลสองสถานีที่ค่าเฉลี่ยต่างกันมาปนกัน histogram จะมีสองยอดแบบนี้ สูตรนี้จึงใช้ไม่ได้ ต้องแยกกลุ่มก่อน',
        'ถ้ามีค่า overload อย่างเก้าจุดเก้าคูณสิบยกกำลังสามสิบเจ็ด หรือค่าจากรอบที่วัดพังหลุดเข้ามาแค่ค่าเดียว ค่า s จะพุ่งจนตัวเลข Cpk ใช้ไม่ได้',
        'NIST ให้มีข้อมูลราวห้าสิบค่าขึ้นไป และงานศึกษา capability จริงใช้หนึ่งร้อยค่าขึ้นไป ดู Cpk ที่เปลี่ยนไปเมื่อจำนวนค่าเพิ่มขึ้น',
        'ในโรงงานอาจเห็นเป็นกราฟคุมแบบในรูปด้านข้าง ถ้ามีจุดหลุดเข้าไปในแถบแดงแบบนั้น ให้หาสาเหตุก่อนคิด Cpk',
        'ส่วนค่า Cpk ขั้นต่ำที่ยอมรับได้ เช่นหนึ่งจุดสามสาม แต่ละลูกค้าและโรงงานกำหนดเอง จึงต้องถามพี่ที่หน้างาน']}
  ],
  draw(api) {
    I = api.iso(25, 128, 74);
    let s = sceneSVG();
    s += paneSVG('out', 10, 318, 352, 284, 'vout.csv', 18, 12.5);
    s += `<rect class="${NS}-fig" x="${FG.x}" y="${FG.y}" width="${FG.w}" height="${FG.h}" rx="6"/><rect class="${NS}-figbar" x="${FG.x}" y="${FG.y}" width="${FG.w}" height="26" rx="6"/><text class="${NS}-figt" x="${FG.x + FG.w / 2}" y="${FG.y + 18}" text-anchor="middle">Figure 1</text>`;
    s += `<g id="${NS}-plot"></g>`;
    s += paneSVG('code', 372, 352, 658, 250, 'cpk.py');
    return s;
  },
  before(api, k) {
    G.cu++; api.chip(null); LIM.L = 3.20; LIM.U = 3.40;
    setStep(api, k); cardB(api, k === 2 ? V : PS.a);
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; if (k === 1) { C1.off = 0; C1.k = 1; C1.L = 3.20; C1.U = 3.40; } CARDS[k](api); },
  async play(api, k) {
    api.pan(k === 0 ? 200 : 700);
    await ambient(api);
    AM.live = true;
  },
  cue(api, k, i) {
    G.cu++;
    if (k === 'lab') {
      if (i === 0) { hi(api, ['fix', 'met']); api.chip(20, 22, 'สองสถานีปนกัน และมีค่า overload หนึ่งค่า', 'may'); }
      if (i === 1) { hi(api, []); api.chip(...CH, 'กดคำนวณแบบยังไม่กรองก่อน'); fire((async () => { PS.a = labPick(); PS.shown = 0; PS.lines = 1; await fillTo(api, PS.a.length, 3000); })()); }
      if (i === 2) { api.chip(...CH, 'ติ๊กกรอง overload แล้วเลือกทีละสถานี'); fire(api.tween(3000, e => { PS.gap = e; PS.mean = true; plotDraw(api); })); }
      if (i === 3) { api.chip(...CH, 'สะอาด ทรงระฆังเดียว และมีราว 50 ค่าขึ้นไป'); }
      fire((async () => { let last = 0; await api.tween(5000, (e, k2) => { frame(api, (k2 - last) * 5000); last = k2; }); })());
      return;
    }
    const f = CUE[k]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ทำรายงาน Cpk', run: 'คำนวณ',
    photos: [{f: 'scr_control_chart.jpg', t: 'ก่อนส่งตัวเลข Cpk ให้ดูกราฟเรียงตามเวลาแบบนี้ก่อน ถ้ามีจุดหลุดเข้าแถบแดงเหมือนจุดสีแดงด้านบน ข้อมูลช่วงนั้นยังใช้คิด Cpk ไม่ได้'}],
    say: ['ห้องนี้มีค่า VOUT จากสองสถานีปนกันอยู่ และมีค่า overload หลุดเข้ามาหนึ่งค่า',
      'ลองกดคำนวณแบบที่ยังไม่กรองอะไรก่อน แล้วดูว่า histogram และ Cpk ออกมาเป็นอย่างไร',
      'จากนั้นติ๊กกรองค่า overload ออก และเลือกคิดทีละสถานี แล้วกดคำนวณอีกครั้ง',
      'Cpk ที่ใช้รายงานได้ต้องมาจากข้อมูลที่สะอาด เป็นทรงระฆังเดียว และมีอย่างน้อยราวห้าสิบค่า'],
    enter(api) {
      G.cu++; api.A.onclick = api.A.oninput = api.A.onchange = null; api.chip(null); api0 = api;
      LIM.L = 3.20; LIM.U = 3.40; LB.ran = null;
      psReset(); PS.a = labPick(); PS.shown = PS.a.length; PS.lines = 1; plotDraw(api);
      paneSet(api, 'code', codeLines(labCode())); paneTitle(api, 'out', 'vout.csv'); paneSet(api, 'out', [{t: 'station,value', k: 'h'}, ...LD.slice(0, 12).map(r => `${r.st},${fmtV(r.v)}`)]);
      hi(api, []); reading(api, '-.----');
      labCard(api); api.side(labSide());
      api.cardB('คำนวณจากข้อมูลตอนนี้', '', '<p class="defnote" style="margin-top:14px">กด คำนวณ เพื่ออ่านไฟล์ วาด histogram และคิด Cpk</p>');
    },
    async go(api) { await labGo(api); }
  }
});
}
