/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 4 Robot Framework ใช้จริง
   Facts: TestBench/handbook/summary5/p04_robot_run.py (psu.robot itself is from p03 of the same book).
   Real computation: method name -> keyword name, library instance count per ROBOT_LIBRARY_SCOPE, tag selection with -i / -e
   (AND / OR presets, robot:skip), FOR vs [Template] on the same rail values, Robot's return code (failed count, 250 cap, 252),
   the station script's == 1 vs != 0 check, and a full run with import / float / rerun options. */
{
const E = s => TDX.api.esc(s);
const talking = () => !!document.querySelector('#teach li.now');
const G = {ep: 0, cu: 0};
const quiet = p => Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
const live = () => { const e0 = G.ep, c0 = G.cu; return () => e0 === G.ep && c0 === G.cu; };
const zz = (api, ms) => { const ok = live(); return api.sleep(ms).then(() => { if (!ok()) throw 'cut'; }); };
function fire(api, fn) { G.cu++; quiet(fn()); }
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}


/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const ED = {x: 502, y: 8, w: 532, n: 18, lh: 18.4, top: 34};
const TM = {x: 502, y: 384, w: 532, n: 10, lh: 18.6, top: 30};
const PADS = {P0V8: [12.2, 1.5, .26], P3V3: [12.2, 3.2, .26], P12V: [12.2, 4.9, .26]};
const USB = [2.4, 3.1, 3.05], HDR = [6.75, 3.1, .62], ICC = [8.9, 3.4, .55];
const CABLE = [USB, [2.95, 3.1, 2.9], [3.35, 3.1, .06], [6.0, 3.1, .06], [6.35, 3.1, .45], HDR];
const lineY = i => ED.y + ED.top + (i - ED.first) * ED.lh;
const codePt = i => [ED.x - 6, Math.max(ED.y + 30, Math.min(ED.y + ED.top + ED.n * ED.lh - 10, lineY(i) - 4))];
const toPad = r => [...P3(CABLE.slice(0, -1).concat([HDR])), I.P(...ICC), I.P(ICC[0] + 1.6, PADS[r][1], .3), I.P(...PADS[r])];
const pathTo = (i, r) => { const [x, y] = codePt(i), [ux, uy] = I.P(...USB); return [[x, y], [x - 20, y], [ux + 34, uy - 60], [ux + 8, uy - 4], ...toPad(r).slice(1)]; };

/* ---------- editor (flat, readable) ---------- */
ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; ED.f = 'robot';
function hl(line, sec) {
  if (/^\*\*\*/.test(line)) return `<tspan class="h">${E(line)}</tspan>`;
  let lead = '', body = line;
  if (line && !/^\s/.test(line) && (sec === 'Test Cases' || sec === 'Keywords')) return `<tspan class="n">${E(line)}</tspan>`;
  if (line && !/^\s/.test(line) && sec === 'Settings') { const m = /^(\S+(?: \S+)*?)( {2,}|$)/.exec(line); lead = `<tspan class="s">${E(m[1])}</tspan>`; body = line.slice(m[1].length); }
  const re = /(\$\{[^}]*\}=?|@\{[^}]*\}|&\{[^}]*\}|%\{[^}]*\}|\[[A-Za-z]+\]|(?<=^|\s)(?:FOR|IN|END|IF|RETURN)(?=\s|$)|#.*$)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(body))) {
    out += E(body.slice(last, m.index));
    const t = m[0], c = t[0] === '#' ? 'c' : t[0] === '[' ? 'b' : /^[$@&%]/.test(t) ? 'v' : 'k';
    out += `<tspan class="${c}">${E(t)}</tspan>`; last = m.index + t.length;
  }
  return lead + out + E(body.slice(last));
}
function edR(api) {
  for (let r = 0; r < ED.n; r++) {
    const i = ED.first + r, t = api.q('#x44c' + r), n = api.q('#x44n' + r); if (!t) return;
    const F = cur(), s = i < F.length ? (ED.alt[i] ?? F[i]) : '';
    t.innerHTML = ED.f === 'py' ? hlPy(s) : hl(s, secOf(i)); n.textContent = i < F.length ? i + 1 : '';
    t.setAttribute('class', 'x44-cd' + (i >= ED.hi[0] && i <= ED.hi[1] ? ' on' : '') + (ED.alt[i] != null ? ' alt' : ''));
  }
  if (ED.mk) { const g = api.q('#x44mk'); if (g) { if (ED.mk[0] >= 0 && ED.mk[1] && (ED.mk.f !== ED.first)) marks(api, ...ED.mk); else if (!ED.mk[1]) g.innerHTML = ''; } ED.mk.f = ED.first; }
  const h = api.q('#x44hl'), a = Math.max(ED.hi[0], ED.first), b = Math.min(ED.hi[1], ED.first + ED.n - 1);
  if (ED.hi[0] < 0 || b < a) { h.style.opacity = 0; return; }
  h.style.opacity = 1; h.setAttribute('y', (lineY(a) - 13.5).toFixed(1)); h.setAttribute('height', ((b - a + 1) * ED.lh).toFixed(1));
}
const fitFirst = (a, b) => Math.max(0, Math.min(cur().length - ED.n, b - a + 1 > ED.n - 2 ? a - 1 : Math.min(a - 2, Math.max(ED.first, b + 3 - ED.n))));
async function goLine(api, a, b = a) {
  const want = a < ED.first + 1 || b > ED.first + ED.n - 2 ? fitFirst(a, b) : ED.first;
  ED.hi = [a, b];
  while (ED.first !== want) { ED.first += Math.sign(want - ED.first); edR(api); await zz(api, 28); }
  edR(api);
}
function setLine(api, a, b = a) { ED.hi = [a, b]; if (a >= 0 && (a < ED.first || b > ED.first + ED.n - 1)) ED.first = fitFirst(a, b); edR(api); }
// dashed boxes over the gaps (or cells) of one line, measured from the real glyphs
function marks(api, i, kind) {
  ED.mk = [i, kind];
  const g = api.q('#x44mk'); g.innerHTML = '';
  if (i < ED.first || i >= ED.first + ED.n || !kind) return;
  const t = api.q('#x44c' + (i - ED.first)), s = ED.alt[i] ?? cur()[i], x0 = +t.getAttribute('x'), y = lineY(i);
  const sub = (a, n) => { try { return t.getSubStringLength(a, n); } catch (e) { return n * 7.8; } };
  const box = (a, n, c) => { if (n <= 0) return; const x = x0 + sub(0, a), w = sub(a, n); g.insertAdjacentHTML('beforeend', `<rect class="x44-mk ${c}" x="${(x - 2).toFixed(1)}" y="${(y - 13).toFixed(1)}" width="${(w + 4).toFixed(1)}" height="17" rx="3"/>`); };
  const re = kind === 'gap' ? / {2,}|\t+/g : /[^ \t](?:[^ \t]| (?! ))*/g; let m;
  const start = s.search(/\S/);
  while ((m = re.exec(s))) { if (kind === 'gap' && m.index < start + 1) continue; box(m.index, m[0].length, kind === 'gap' ? 'gap' : 'cell'); }
}

/* ---------- terminal ---------- */
let TL = [], tTok = 0;
function tR(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x44t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x44-tl ' + (l?.c || '')); } const c = api.q('#x44tc'), k = Math.max(0, TL.length - 1); c.setAttribute('y', (TM.y + TM.top + k * TM.lh).toFixed(1)); c.setAttribute('x', (TM.x + 12 + Math.min(60, (TL[k]?.t.length || 0)) * 7.8).toFixed(1)); }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tR(api); }
const push = l => { TL.push(typeof l === 'string' ? {t: l} : l); if (TL.length > TM.n) TL.shift(); };
async function tType(api, cmd, out = []) {
  const tok = ++tTok; push({t: '$ ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tR(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tR(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; push(l); tR(api); }
}
function tOut(api, l) { push(l); tR(api); }
const ROW = (name, r) => ({t: name.padEnd(40) + '| ' + r + ' |', c: r === 'PASS' ? 'ok' : r === 'FAIL' ? 'bad' : 'dim'});

/* ---------- moving things ---------- */
const M = {link: false, dir: 1, ph: 0, blink: 0};
function frame(api, dt) {
  M.ph += dt * .00055; M.blink += dt;
  const S = P3(CABLE);
  for (let j = 0; j < 4; j++) {
    const e = api.q('#x44d' + j); if (!e) continue;
    if (!M.link) { e.style.opacity = 0; continue; }
    const back = j % 2 === 1, t = ((M.ph + j / 4) % 1);
    api.at(e, ptAt(S, back ? 1 - t : t)); e.style.opacity = 1; e.setAttribute('class', 'x44-dot ' + (back ? 'g' : 'y'));
  }
  const on = Math.floor(M.blink / 380) % 2 === 0;
  api.q('#x44act')?.setAttribute('class', 'x44-led ' + (M.link && on ? 'on' : ''));
  api.q('#x44hdd')?.setAttribute('class', 'x44-led amb ' + (Math.floor(M.blink / 610) % 3 === 0 ? 'on' : ''));
  const cur = api.q('#x44tc'); if (cur) cur.style.opacity = Math.floor(M.blink / 520) % 2 ? 0 : 1;
  const car = api.q('#x44car'); if (car) car.style.opacity = Math.floor(M.blink / 520) % 2 ? 1 : 0;
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
function pk(api, id, t, c) { const g = api.q('#' + id); const tx = g.querySelector('text'); tx.textContent = t; g.setAttribute('class', 'x44-pk ' + (c || '')); const w = Math.min(240, t.length * 7.6 + 16); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
async function fly(api, pts, t, c, ms = 1500, id = 'x44pk0') {
  const ok = live(), g = pk(api, id, t, c); M.link = true;
  await api.along(g, pts, ms, true); if (!ok()) { g.style.opacity = 0; throw 'cut'; }
  g.style.opacity = 0;
}
function padTag(api, rail, txt, c) { const g = api.q('#x44tag-' + rail); if (!g) return; if (txt == null) { g.style.opacity = 0; return; } g.querySelector('text').textContent = txt; g.setAttribute('class', 'x44-tag ' + (c || '')); g.style.opacity = 1; }
function padOn(api, rail) { api.qa('.x44-pad').forEach(e => e.classList.toggle('on', e.dataset.r === rail)); }
const chipB = (api, x, y, t, c) => { api.chip(x, y, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); if (w && x + w > 494) ch.setAttribute('transform', `translate(${Math.max(4, 494 - w).toFixed(1)},${(y - 14).toFixed(1)})`); };
const chipPC = (api, t, c) => chipB(api, 172, 26, t, c);
const chipBoard = (api, t, c) => { const [x, y] = I.P(10, 0, 1); chipB(api, x - 60, y - 34, t, c); };
let nLog = 0;
const lg = (api, a, b, v, c) => api.log([++nLog, a, b, `<code class="${c || ''}">${E(v)}</code>`]);

/* round trip: code line i -> board pad -> value back to the line */
async function measure(api, i, rail, v, c, ms = 1300) {
  padOn(api, rail); padTag(api, rail, null);
  const P = pathTo(i, rail);
  await fly(api, P, rail, '', ms); lg(api, `บรรทัด ${i + 1}`, `บอร์ด ${rail}`, rail);
  padTag(api, rail, `${rail} = ${pyNum(v)} V`, c);
  await fly(api, P.slice().reverse(), pyNum(v), c === 'bad' ? 'bad' : 'back', ms); lg(api, `บอร์ด ${rail}`, `บรรทัด ${i + 1}`, pyNum(v) + ' V', c);
}



/* ---------- the two files ---------- */
const FILES = {
  robot: [
    '*** Settings ***',
    'Documentation    ตัวอย่าง: เช็กรางไฟของบอร์ด',
    'Library    StationLib.py    port=/dev/ttyUSB0',
    'Suite Setup    Log    เริ่มเครื่อง ${SERIAL}',
    'Test Tags    power    # ติดทุกเทสต์ในไฟล์',
    '',
    '*** Variables ***',
    '${SERIAL}    SN-DEMO-001    # ค่าเดียว',
    '${TOL}       5',
    '@{RAILS}     P0V8    P3V3    # รายการ',
    '',
    '*** Test Cases ***',
    'Rail P12V Is 12 V',
    '    [Tags]    smoke',
    '    ${v}=    Read Voltage    P12V',
    '    Should Be True    11.4 <= ${v} <= 12.6',
    '',
    'Each Rail Within Tolerance',
    '    FOR    ${rail}    IN    @{RAILS}',
    '        Check Rail    ${rail}',
    '    END',
    '',
    'Burn In 8 Hours',
    '    [Tags]    slow',
    '    Skip    ตัวอย่าง: ไม่รันในรอบสั้น',
    '',
    '*** Keywords ***',
    'Check Rail',
    '    [Arguments]    ${rail}',
    '    ${nominal}=    Nominal Of    ${rail}',
    '    Voltage Should Be Within    ${rail}    ${nominal}    ${TOL}',
    '',
    'Nominal Of',
    '    [Arguments]    ${rail}',
    "    IF    $rail == 'P0V8'",
    '        RETURN    0.8',
    '    END',
    '    RETURN    3.3'
  ],
  py: [
    '# StationLib.py (ค่าวัดเป็นตัวอย่าง)',
    'from robot.api import logger',
    'MEASURED = {"P0V8": 0.812, "P3V3": 3.48, "P12V": 12.04}',
    '',
    'class StationLib:',
    '    # สร้างครั้งเดียวต่อ suite',
    '    ROBOT_LIBRARY_SCOPE = "SUITE"',
    '',
    '    # รับค่าจากบรรทัด Library',
    '    def __init__(self, port="/dev/ttyUSB0"):',
    '        self.port = port',
    '',
    '    def read_voltage(self, rail):',
    '        v = MEASURED[rail]',
    '        logger.info(f"{rail} = {v} V")  # ขึ้นใน log.html',
    '        return v',
    '',
    '    def voltage_should_be_within(self, rail, nominal, tol_pct):',
    '        v = self.read_voltage(rail)',
    '        # Robot ส่งมาเป็นข้อความ',
    '        nominal, tol_pct = float(nominal), float(tol_pct)',
    '        if abs(v - nominal) > nominal * tol_pct / 100:',
    '            raise AssertionError(',
    '                f"{rail} {v} V out of {nominal} ±{tol_pct}%")'
  ]
};
const NAMES = {robot: 'psu.robot', py: 'StationLib.py'};
const cur = () => FILES[ED.f];
const secOf = i => { let s = ''; FILES.robot.forEach((l, j) => { if (j <= i && /^\*\*\*/.test(l)) s = l.replace(/\*/g, '').trim(); }); return s; };
const LN = {lib: 2, setup: 3, tags: 4, t1: 12, tg1: 13, read: 14, sbt: 15, t2: 17, for: 18, call: 19, t3: 22, tg3: 23, skip: 24, kw: 27, nomcall: 29, vsbw: 30};
const PL = {meas: 2, cls: 4, scope: 6, init: 9, rv: 12, mget: 13, log: 14, ret: 15, vsbw: 17, call: 18, flt: 20, if: 21, raise: 22};
const MEAS = {P0V8: 0.812, P3V3: 3.48, P12V: 12.04};       // ตัวอย่าง (MEASURED in the book's StationLib.py)
const nominalOf = rail => rail === 'P0V8' ? 0.8 : 3.3;
const pyNum = v => String(+(+v).toFixed(6));
const pyPct = t => Number.isInteger(+t) ? (+t).toFixed(1) : pyNum(t);
function within(rail, v, tol = 5) {
  const nom = nominalOf(rail), band = nom * tol / 100, ok = !(Math.abs(v - nom) > band);
  return {nom, band, lo: nom - band, hi: nom + band, ok, msg: `${rail} ${pyNum(v)} V out of ${pyNum(nom)} ±${pyPct(tol)}%`};
}
// method name -> keyword name, the way Robot shows it
const kwName = m => m.replace(/^_+/, '').split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const norm = s => s.toLowerCase().replace(/[\s_]/g, '');
const TESTS = [{n: 'Rail P12V Is 12 V', tags: ['power', 'smoke']}, {n: 'Each Rail Within Tolerance', tags: ['power']}, {n: 'Burn In 8 Hours', tags: ['power', 'slow']}];
const INC = ['', 'smoke', 'power', 'smokeANDpower', 'smokeORslow', 'nosuch'], EXC = ['', 'slow', 'smoke'];
const tagHit = (expr, tags) => !expr ? true : expr.includes('AND') ? expr.split('AND').every(t => tags.includes(t)) : expr.includes('OR') ? expr.split('OR').some(t => tags.includes(t)) : tags.includes(expr);
function select(inc, exc) {
  const picked = TESTS.filter(t => (!inc || tagHit(inc, t.tags)) && !(exc && tagHit(exc, t.tags)));
  return {picked, err: inc && !TESTS.some(t => tagHit(inc, t.tags)) ? `[ ERROR ] Suite 'Psu' contains no tests matching tag '${inc}'.` : null};
}
const rcOf = (failed, o = {}) => o.nostatusrc ? 0 : o.err ? 252 : Math.min(failed, 250);
const summary = (n, p, f, s) => `${n} test${n === 1 ? '' : 's'}, ${p} passed, ${f} failed${s ? `, ${s} skipped` : ''}`;
const ROWW = 40;

/* ---------- scene ---------- */
function drawScene() {
  const {box, cbox, fx, fy, top, text, P} = I, f = v => v.toFixed(1);
  let s = I.grid(-2, 16, -2, 9);
  // PC tower (station)
  s += cbox(0, 0, 0, 2.4, 4.1, 4.6, '#3a3f47');
  s += `<polygon points="${I.pts([[2.4, .3, .4], [2.4, 3.8, .4], [2.4, 3.8, 4.3], [2.4, .3, 4.3]])}" style="fill:#2c3036;stroke:#1a1d21;stroke-width:1"/>`;
  for (let k = 0; k < 2; k++) s += `<polygon points="${I.pts([[2.4, .6, 3.9 - k * .55], [2.4, 3.5, 3.9 - k * .55], [2.4, 3.5, 3.55 - k * .55], [2.4, .6, 3.55 - k * .55]])}" style="fill:#23272c;stroke:#555c64;stroke-width:.8"/>`;
  s += `<polygon points="${I.pts([[2.4, 2.75, 2.88], [2.4, 3.45, 2.88], [2.4, 3.45, 3.18], [2.4, 2.75, 3.18]])}" style="fill:#0d0f11;stroke:#b8bec4;stroke-width:1"/>`;
  s += `<polygon points="${I.pts([[2.4, 1.9, 2.88], [2.4, 2.6, 2.88], [2.4, 2.6, 3.18], [2.4, 1.9, 3.18]])}" style="fill:#0d0f11;stroke:#b8bec4;stroke-width:1"/>`;
  const [bx, by] = P(2.4, 1.0, 2.2), [hx, hy] = P(2.4, 1.0, 1.7);
  s += `<circle cx="${f(bx)}" cy="${f(by)}" r="5" style="fill:#1a1d21;stroke:#9aa1a8;stroke-width:1.2"/><circle id="x44hdd" class="x44-led amb" cx="${f(hx)}" cy="${f(hy)}" r="2.6"/>`;
  for (let k = 0; k < 6; k++) s += I.line([2.4, 1.6 + k * .32, .7], [2.4, 1.6 + k * .32, 1.6], 'x44-vent');
  // USB-serial cable (black) and its moving bits
  s += `<polyline class="x44-cab" points="${I.pts(CABLE)}"/>`;
  for (let j = 0; j < 4; j++) s += `<circle id="x44d${j}" class="x44-dot" r="3.4" style="opacity:0"/>`;
  // board on standoffs
  s += cbox(6, 0, 0, 8.5, 6.5, .26, '#1f6b3a');
  s += cbox(8.0, .15, .26, 1.3, .85, .8, '#1c1c1e') + `<text class="x44-silk" ${xyT(8.9, 1.55, .3)}>J1 12V</text>`;
  // 6-pin header + housing
  s += cbox(6.45, 2.5, .26, .6, 1.25, .5, '#1c1c1e');
  for (let k = 0; k < 6; k++) { const [px, py] = P(6.75, 2.6 + k * .2, .78); s += `<circle cx="${f(px)}" cy="${f(py)}" r="1.6" style="fill:#d9b44a"/>`; }
  s += `<text class="x44-silk" ${xyT(6.6, 4.4, .3)}>UART</text>`;
  // MCU/ADC and passives
  s += I.ic(8.2, 2.7, 1.5, 1.5, '', {z: .26, pins: 5, quad: true, H: .35});
  s += I.smdR(8.3, 5, .26, '102', {along: 'x', L: 1.1, W: .55}) + I.smdR(8.3, 5.8, .26, '221', {along: 'x', L: 1.1, W: .55});
  s += I.mlcc(10.4, 1.1, .26, {L: .9, W: .5}) + I.mlcc(10.4, 5.9, .26, {L: .9, W: .5}) + I.mlcc(7, 5.6, .26, {L: .9, W: .5});
  // rails: traces from the IC to three test pads
  for (const r of ['P0V8', 'P3V3', 'P12V']) {
    const [x, y, z] = PADS[r];
    s += `<polyline class="x44-tr" points="${I.pts([[9.7, 3.4, .27], [10.6, y, .27], [x, y, .27]])}"/>`;
    const [cx, cy] = P(x, y, z);
    s += `<g class="x44-pad" data-r="${r}"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="9" ry="5.2" class="ring"/><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="5.6" ry="3.3" class="cu"/></g>`;
    s += `<text class="x44-silk" ${xyT(x + .9, y + .2, .3)}>${r}</text>`;
  }
  const [lx, ly] = P(7.2, 1, .27); s += `<circle id="x44pwr" cx="${f(lx)}" cy="${f(ly)}" r="3" class="x44-led on g"/>`;
  const [ax, ay] = P(7.2, 1.6, .27); s += `<circle id="x44act" cx="${f(ax)}" cy="${f(ay)}" r="3" class="x44-led"/>`;
  // readout tags above the pads
  for (const r of ['P0V8', 'P3V3', 'P12V']) { const [x, y] = P(...PADS[r]); s += `<g id="x44tag-${r}" class="x44-tag" style="opacity:0" transform="translate(${f(x + 4)},${f(y - 38)})"><line x1="-3" y1="37" x2="8" y2="7"/><rect x="0" y="-15" width="116" height="22" rx="4"/><text x="7" y="1"></text></g>`; }
  // labels
  const [pcx, pcy] = P(1.2, 2, 4.9), [bdx, bdy] = P(6.6, 0, .4);
  s += `<text class="nm" x="188" y="74">PC ของสถานี</text><text class="sb" x="188" y="90">รัน robot และ StationLib.py</text>`;
  s += `<text class="nm" x="${f(bdx + 30)}" y="${f(bdy - 26)}">บอร์ดที่ทดสอบ</text><text class="sb" x="${f(bdx + 30)}" y="${f(bdy - 10)}">รางไฟ P0V8 P3V3 P12V</text>`;
  s += `<text class="sb" x="200" y="156">สาย USB เป็น serial</text><text id="x44tty" class="x44-lb" x="200" y="174">/dev/ttyUSB0</text>`;
  // flat explainer + code panels
  s += `<g id="x44xp"></g>`;
  s += `<rect class="x44-pan" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="${ED.top + ED.n * ED.lh + 4}" rx="8"/><rect class="x44-bar" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="24" rx="8"/><text class="x44-ttl" id="x44edt" x="${ED.x + 12}" y="${ED.y + 17}">${NAMES[ED.f]}</text>`;
  s += `<rect id="x44hl" class="x44-hl" x="${ED.x + 2}" width="${ED.w - 4}" y="0" height="0" style="opacity:0"/><g id="x44mk"></g>`;
  for (let r = 0; r < ED.n; r++) { const y = ED.y + ED.top + r * ED.lh; s += `<text class="x44-ln" id="x44n${r}" x="${ED.x + 24}" y="${y.toFixed(1)}" text-anchor="end"></text><text class="x44-cd" id="x44c${r}" x="${ED.x + 31}" y="${y.toFixed(1)}"></text>`; }
  s += `<rect id="x44car" class="x44-car" x="${ED.x + 36}" y="${ED.y + 21}" width="2" height="15" style="opacity:0"/>`;
  s += `<rect class="x44-pan" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.top + TM.n * TM.lh + 2}" rx="8"/><rect class="x44-bar" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="8"/><text class="x44-ttl" x="${TM.x + 12}" y="${TM.y + 16}">terminal บน PC ของสถานี</text>`;
  for (let i = 0; i < TM.n; i++) s += `<text class="x44-tl" id="x44t${i}" x="${TM.x + 12}" y="${(TM.y + TM.top + 12 + i * TM.lh).toFixed(1)}"></text>`;
  s += `<rect id="x44tc" class="x44-car" x="0" y="0" width="8" height="15"/>`;
  s += `<g id="x44pk0" class="x44-pk" style="opacity:0"><rect x="-30" y="-12" height="24" rx="5"/><text y="4.5" text-anchor="middle"></text></g>`;
  return s;
}
function xyT(x, y, z) { const [a, b] = I.P(x, y, z); return `x="${a.toFixed(1)}" y="${b.toFixed(1)}" text-anchor="middle"`; }

/* ---------- python colours ---------- */
function hlPy(line) {
  const re = /(#.*$|f?"[^"]*"|(?<=def )\w+|\b(?:from|import|class|def|return|if|raise|self|None|True|False|abs|float)\b|\b\d+(?:\.\d+)?\b)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(line))) {
    out += E(line.slice(last, m.index));
    const t = m[0], c = t[0] === '#' ? 'c' : /^f?"/.test(t) ? 'str' : /^\d/.test(t) ? 'num' : /^(abs|float|self)$/.test(t) ? 'v' : /^(from|import|class|def|return|if|raise|None|True|False)$/.test(t) ? 'k' : 'fn';
    out += `<tspan class="${c}">${E(t)}</tspan>`; last = m.index + t.length;
  }
  return out + E(line.slice(last));
}
async function openFile(api, f) {
  if (ED.f === f) return;
  ED.f = f; ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; marks(api, -1);
  const t = api.q('#x44edt'); t.textContent = NAMES[f]; t.classList.add('on'); edR(api);
  await zz(api, 350); t.classList.remove('on');
}
// a keyword call that goes from the .robot line into the library and back
async function callLib(api, rLine, pLine, label, c) {
  const [x, y] = codePt(rLine);
  await fly(api, [[x + 120, y], [x + 40, y - 20], [x + 40, ED.y + 14], [x + 160, ED.y + 12]], label, c || '', 700);
  await openFile(api, 'py'); await goLine(api, pLine);
}

/* ---------- lower-left explainer ---------- */
const XP = {x: 10, y: 446, w: 482};
function xp(api, html) { api.q('#x44xp').innerHTML = html; }
const head = t => `<text class="x44-xh" x="${XP.x}" y="${XP.y + 14}">${t}</text>`;
function xpMap(api, on = -1, scope = 'SUITE') {
  let s = head('ชื่อเมธอดกลายเป็นชื่อ keyword และอายุของไลบรารี');
  [['read_voltage', 'Read Voltage'], ['voltage_should_be_within', 'Voltage Should Be Within']].forEach(([a, b], k) => {
    const y = XP.y + 24 + k * 30;
    s += `<g class="x44-mp ${k === on ? 'on' : ''}"><rect class="py" x="${XP.x}" y="${y}" width="214" height="25" rx="5"/><text class="x44-cm" x="${XP.x + 8}" y="${y + 17}">${a}</text><path class="x44-ar" d="M${XP.x + 218},${y + 12} L${XP.x + 246},${y + 12}"/><polygon class="x44-ah" points="${XP.x + 244},${y + 7} ${XP.x + 244},${y + 17} ${XP.x + 251},${y + 12}"/><rect class="rb" x="${XP.x + 254}" y="${y}" width="228" height="25" rx="5"/><text class="x44-cm" x="${XP.x + 262}" y="${y + 17}">${b}</text></g>`;
  });
  [['TEST', 4, 'ค่าเริ่มต้น สร้างใหม่ทุกเทสต์'], ['SUITE', 2, 'ครั้งเดียวต่อไฟล์ .robot'], ['GLOBAL', 1, 'ครั้งเดียวทั้งรอบ']].forEach(([n, c, d], k) => {
    const y = XP.y + 90 + k * 22, w = 96 / c;
    s += `<g class="x44-sc ${n === scope ? 'on' : ''}"><text class="x44-cm b" x="${XP.x}" y="${y + 14}">${n}</text>${Array.from({length: c}, (_, j) => `<rect x="${XP.x + 70 + j * w}" y="${y + 2}" width="${w - 4}" height="15" rx="3"/>`).join('')}<text class="x44-sd" x="${XP.x + 178}" y="${y + 14}">${d}</text></g>`;
  });
  xp(api, s);
}
function xpTags(api, inc, exc, skip) {
  const sel = select(inc, exc);
  let s = head(`เลือกเทสต์ด้วยป้าย  ${inc ? '-i ' + inc : ''}  ${exc ? '-e ' + exc : ''}`);
  s += `<text class="x44-sd" x="${XP.x + 392}" y="${XP.y + 36}">ถูกรัน?</text>`;
  TESTS.forEach((t, k) => {
    const y = XP.y + 44 + k * 34, on = sel.picked.includes(t) && !sel.err, sk = skip && k === 0;
    s += `<g class="x44-tg ${on ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="${XP.w}" height="28" rx="5"/><text class="x44-cm" x="${XP.x + 8}" y="${y + 19}">${E(t.n)}</text>`;
    let x = XP.x + 224;
    for (const g of t.tags.concat(sk ? ['robot:skip'] : [])) { const w = g.length * 7.4 + 14; s += `<rect class="pill ${g === 'slow' || g === 'robot:skip' ? 'amb' : ''}" x="${x}" y="${y + 5}" width="${w}" height="18" rx="9"/><text class="x44-pt" x="${x + w / 2}" y="${y + 18}" text-anchor="middle">${g}</text>`; x += w + 4; }
    s += `<text class="x44-ok ${on ? (sk ? 'amb' : '') : 'no'}" x="${XP.x + 412}" y="${y + 20}" text-anchor="middle">${on ? (sk ? 'ข้าม' : 'รัน') : '–'}</text></g>`;
  });
  if (sel.err) s += `<text class="x44-sd bad" x="${XP.x}" y="${XP.y + 152}">ไม่มีเทสต์ไหนตรงป้าย ${inc} จึงได้ ERROR และ return code 252</text>`;
  xp(api, s);
}
function xpOut(api, on = '') {
  const c = k => on.includes(k) ? 'on' : '';
  let s = head('รันแล้วได้ไฟล์ผลสามตัว และรันซ้ำเฉพาะตัวที่ fail');
  s += `<g class="x44-f ${c('xml')}"><rect x="${XP.x}" y="${XP.y + 30}" width="104" height="80" rx="7"/><text class="x44-cm b" x="${XP.x + 52}" y="${XP.y + 54}" text-anchor="middle">output.xml</text><text class="x44-sd" x="${XP.x + 52}" y="${XP.y + 76}" text-anchor="middle">ผลดิบทั้งหมด</text><text class="x44-sd" x="${XP.x + 52}" y="${XP.y + 96}" text-anchor="middle">ให้เครื่องอ่าน</text></g>`;
  s += `<path class="x44-ar" d="M${XP.x + 106},${XP.y + 56} L${XP.x + 128},${XP.y + 42}"/><path class="x44-ar" d="M${XP.x + 106},${XP.y + 86} L${XP.x + 128},${XP.y + 104}"/>`;
  s += `<g class="x44-f ${c('rep')}"><rect x="${XP.x + 130}" y="${XP.y + 22}" width="176" height="50" rx="6"/><text class="x44-cm b" x="${XP.x + 140}" y="${XP.y + 38}">report.html</text><rect class="bar g" x="${XP.x + 140}" y="${XP.y + 46}" width="52" height="12"/><rect class="bar r" x="${XP.x + 192}" y="${XP.y + 46}" width="52" height="12"/><rect class="bar s" x="${XP.x + 244}" y="${XP.y + 46}" width="52" height="12"/><text class="x44-sd" x="${XP.x + 140}" y="${XP.y + 69}">ภาพรวม ผ่าน ไม่ผ่าน ข้าม</text></g>`;
  s += `<g class="x44-f ${c('log')}"><rect x="${XP.x + 130}" y="${XP.y + 78}" width="176" height="76" rx="6"/><text class="x44-cm b" x="${XP.x + 140}" y="${XP.y + 94}">log.html</text><text class="x44-lg" x="${XP.x + 140}" y="${XP.y + 110}">▸ Check Rail  P3V3</text><text class="x44-lg g ${c('info')}" x="${XP.x + 150}" y="${XP.y + 126}">INFO  P3V3 = 3.48 V</text><text class="x44-lg r ${c('fail')}" x="${XP.x + 150}" y="${XP.y + 142}">FAIL  out of 3.3 ±5.0%</text></g>`;
  s += `<g class="x44-f ${c('rr')}"><rect x="${XP.x + 318}" y="${XP.y + 22}" width="164" height="132" rx="6"/><text class="x44-cm b" x="${XP.x + 328}" y="${XP.y + 40}">รันซ้ำตัวที่ fail</text><text class="x44-lg" x="${XP.x + 328}" y="${XP.y + 62}">robot -R output.xml</text><text class="x44-sd" x="${XP.x + 328}" y="${XP.y + 80}">ได้ rerun.xml</text><text class="x44-lg" x="${XP.x + 328}" y="${XP.y + 104}">rebot --merge</text><text class="x44-sd" x="${XP.x + 328}" y="${XP.y + 122}">รวมสองรอบเป็นไฟล์เดียว</text><text class="x44-sd" x="${XP.x + 328}" y="${XP.y + 142}">เขียนกำกับว่าถูกรันซ้ำ</text></g>`;
  xp(api, s);
}
const RC = [['0', 'ผ่านทุกเทสต์'], ['1–249', 'จำนวนเทสต์ที่ fail'], ['250', 'fail ตั้งแต่ 250 ตัวขึ้นไป'], ['252', 'ไฟล์หรือคำสั่งผิด'], ['255', 'error ภายในที่ไม่คาดคิด']];
const rcRow = rc => rc === 0 ? 0 : rc < 250 ? 1 : rc === 250 ? 2 : rc === 252 ? 3 : 4;
function xpRc(api, rc = null) {
  let s = head('return code ที่สคริปต์สถานีอ่าน');
  RC.forEach(([c, d], k) => { const y = XP.y + 24 + k * 26; s += `<g class="x44-rc ${rc != null && rcRow(rc) === k ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="236" height="22" rx="4"/><text class="x44-cm b" x="${XP.x + 8}" y="${y + 16}">${c}</text><text class="x44-sd" x="${XP.x + 64}" y="${y + 16}">${d}</text></g>`; });
  const v = rc ?? 2, eq = v === 1, ne = v !== 0;
  s += `<g class="x44-ck"><rect x="${XP.x + 248}" y="${XP.y + 24}" width="234" height="126" rx="6"/><text class="x44-cm b" x="${XP.x + 258}" y="${XP.y + 44}">echo $? ได้ ${v}</text>`;
  s += `<text class="x44-lg" x="${XP.x + 258}" y="${XP.y + 72}">if rc == 1: FAIL</text><text class="x44-ok ${eq ? '' : v ? 'bad' : ''}" x="${XP.x + 472}" y="${XP.y + 72}" text-anchor="end">${eq ? 'FAIL' : 'ปล่อยผ่าน'}</text>`;
  s += `<text class="x44-lg" x="${XP.x + 258}" y="${XP.y + 100}">if rc != 0: FAIL</text><text class="x44-ok" x="${XP.x + 472}" y="${XP.y + 100}" text-anchor="end">${ne ? 'FAIL' : 'ผ่าน'}</text>`;
  s += `<text class="x44-sd ${!eq && v ? 'bad' : ''}" x="${XP.x + 258}" y="${XP.y + 130}">${!eq && v ? 'เช็ก == 1 ปล่อยของ fail ผ่านไป' : 'ให้เช็ก != 0 เสมอ'}</text></g>`;
  xp(api, s);
}

/* ---------- cards ---------- */
let mName = 'voltage_should_be_within', scope = 'SUITE', nFiles = 1, nTests = 3;
function cardLib(api) {
  const kw = kwName(mName), priv = /^_/.test(mName.trim()), inst = scope === 'TEST' ? nFiles * nTests : scope === 'SUITE' ? nFiles : 1;
  api.cardA('เมธอดกลายเป็น keyword', 'พิมพ์ชื่อเมธอด และลองเปลี่ยน scope', `<div class="x44-in"><label>ชื่อเมธอดในคลาส StationLib<input id="x44mn" value="${E(mName)}" autocomplete="off" spellcheck="false"></label></div>
   <p class="defnote">${priv ? `${api.res('ไม่เป็น keyword', 'may')} เมธอดที่ขึ้นต้นด้วยขีดล่างไม่ถูกนำไปเป็น keyword` : `ใน .robot เรียกได้ว่า <code>${E(kw)}</code> และเขียน <code>${E(kw.toLowerCase())}</code> ก็ได้ เพราะ Robot ไม่สนตัวพิมพ์เล็กใหญ่ ช่องว่าง และขีดล่าง`}</p>
   <div class="defs" style="padding-top:0">${['TEST', 'SUITE', 'GLOBAL'].map(s => `<button data-s="${s}" aria-pressed="${s === scope}">${s}</button>`).join('')}</div>
   <label class="sl">ไฟล์ .robot <input id="x44nf" type="range" min="1" max="4" step="1" value="${nFiles}"> <b>${nFiles}</b></label>
   <label class="sl">เทสต์ต่อไฟล์ <input id="x44nt" type="range" min="1" max="6" step="1" value="${nTests}"> <b>${nTests}</b></label>
   <p class="defnote">ROBOT_LIBRARY_SCOPE = "${scope}" ทำให้สร้าง StationLib <b>${inst} ครั้ง</b> ${scope === 'TEST' ? 'คือทุกเทสต์' : scope === 'SUITE' ? 'คือครั้งละไฟล์ .robot' : 'ครั้งเดียวทั้งรอบ'} ถ้า __init__ เปิดพอร์ต serial พอร์ตก็ถูกเปิด ${inst} ครั้ง</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x44mn') mName = e.target.value; else if (id === 'x44nf') nFiles = +e.target.value; else if (id === 'x44nt') nTests = +e.target.value; else return; const pos = e.target.selectionStart; cardLib(api); const el = document.getElementById(id); el.focus(); if (id === 'x44mn') el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; scope = b.dataset.s; cardLib(api); xpMap(api, -1, scope); };
}
let ti = 'smokeANDpower', te = '', tSkip = false;
function runSel(inc, exc, skip) {
  const sel = select(inc, exc); if (sel.err) return {sel, rows: [], p: 0, f: 0, s: 0, rc: 252};
  let p = 0, f = 0, s = 0; const rows = sel.picked.map(t => { const r = t.n.startsWith('Rail') ? (skip ? 'SKIP' : 'PASS') : t.n.startsWith('Each') ? 'FAIL' : 'SKIP'; r === 'PASS' ? p++ : r === 'FAIL' ? f++ : s++; return [t.n, r]; });
  return {sel, rows, p, f, s, rc: rcOf(f)};
}
function cardTags(api) {
  const r = runSel(ti, te, tSkip);
  api.cardA('เลือกเทสต์ด้วยป้าย', 'เลือก -i และ -e', `<div class="x44-row"><b>-i</b><div class="defs" style="padding:4px 0">${INC.map(v => `<button data-i="${v}" aria-pressed="${v === ti}">${v || 'ไม่ใส่'}</button>`).join('')}</div></div>
   <div class="x44-row"><b>-e</b><div class="defs" style="padding:4px 0">${EXC.map(v => `<button data-e="${v}" aria-pressed="${v === te}">${v || 'ไม่ใส่'}</button>`).join('')}</div></div>
   <div class="defs" style="padding-top:0"><button data-k="1" aria-pressed="${tSkip}">ติดป้าย robot:skip ให้ Rail P12V</button></div>
   <pre class="x44-pre">$ robot -d results ${ti ? '-i ' + ti + ' ' : ''}${te ? '-e ' + te + ' ' : ''}psu.robot
${r.sel.err ? E(r.sel.err) : r.rows.map(([n, x]) => n.padEnd(28) + '| ' + x + ' |').join('\n') + '\n' + summary(r.rows.length, r.p, r.f, r.s)}
$ echo $?
${r.rc}</pre>`);
  api.A.onclick = e => { const b = e.target.closest('[data-i],[data-e],[data-k]'); if (!b) return; if (b.dataset.i != null) ti = b.dataset.i; else if (b.dataset.e != null) te = b.dataset.e; else tSkip = !tSkip; cardTags(api); xpTags(api, ti, te, tSkip); };
}
let fv = {P3V3: 3.48, P0V8: 0.812};
function cardTpl(api) {
  const order = ['P3V3', 'P0V8'], res = order.map(r => within(r, fv[r]));
  let stop = false; const forRes = res.map(w => { if (stop) return 'ไม่ได้ตรวจ'; if (!w.ok) { stop = true; return 'fail'; } return 'ผ่าน'; });
  const cell = t => `<td class="${t === 'fail' ? 'x44-bad' : t === 'ไม่ได้ตรวจ' ? 'x44-dim' : 'x44-good'}">${t}</td>`;
  api.cardA('FOR กับ [Template]', 'เลื่อนค่าที่วัดได้ (ตัวอย่าง)', `<label class="sl">P3V3 <input id="x44f3" type="range" min="3.0" max="3.6" step="0.01" value="${fv.P3V3}"> <b>${pyNum(fv.P3V3)} V</b></label>
   <label class="sl">P0V8 <input id="x44f0" type="range" min="0.7" max="0.9" step="0.002" value="${fv.P0V8}"> <b>${pyNum(fv.P0V8)} V</b></label>
   <table class="x44-t"><thead><tr><th>ราง (ตามลำดับ)</th><th>FOR ในเทสต์เดียว</th><th>[Template]</th></tr></thead><tbody>${order.map((r, k) => `<tr><td>${r}</td>${cell(forRes[k])}${cell(res[k].ok ? 'ผ่าน' : 'fail')}</tr>`).join('')}</tbody></table>
   <p class="defnote">FOR หยุดที่รางแรกที่ fail รางที่เหลือจึงไม่ได้ตรวจ ส่วน [Template] ตรวจทุกแถวแม้แถวแรก fail (เกณฑ์ ±5% ตามไฟล์)</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x44f3') fv.P3V3 = +e.target.value; else if (id === 'x44f0') fv.P0V8 = +e.target.value; else return; cardTpl(api); document.getElementById(id).focus(); for (const r of order) padTag(api, r, `${r} = ${pyNum(fv[r])} V`, within(r, fv[r]).ok ? '' : 'bad'); };
}
let rcF = 3, rcMode = 'n', nsr = false;
function cardRc(api) {
  const rc = nsr ? 0 : rcMode === 'e' ? 252 : rcMode === 'i' ? 255 : Math.min(rcF, 250);
  api.cardA('return code และสคริปต์สถานี', 'เลื่อนจำนวนเทสต์ที่ fail', `<label class="sl">เทสต์ที่ fail <input id="x44rf" type="range" min="0" max="300" step="1" value="${rcF}"> <b>${rcF}</b></label>
   <div class="defs" style="padding-top:0"><button data-m="n" aria-pressed="${rcMode === 'n'}">รันปกติ</button><button data-m="e" aria-pressed="${rcMode === 'e'}">ไม่มีเทสต์ตรงป้าย</button><button data-m="i" aria-pressed="${rcMode === 'i'}">error ภายใน</button><button data-n="1" aria-pressed="${nsr}">ใส่ --nostatusrc</button></div>
   <p class="defnote"><code>echo $?</code> ได้ <b>${rc}</b> ${nsr ? '<b class="x44-hot">เพราะ --nostatusrc บังคับให้เป็น 0 เสมอ ห้ามใช้บนสถานีที่ตัดสินจาก code</b>' : rcMode === 'n' ? (rcF === 0 ? 'เพราะผ่านทุกเทสต์' : rcF >= 250 ? 'เพราะ fail ตั้งแต่ 250 ตัวขึ้นไปได้ 250 เสมอ' : `ซึ่งเท่ากับจำนวนเทสต์ที่ fail`) : rcMode === 'e' ? 'คือไฟล์หรือคำสั่งผิด' : 'คือ error ภายในที่ไม่คาดคิด'}</p>
   <table class="x44-t"><thead><tr><th>สคริปต์สถานีเช็ก</th><th>ตัดสิน</th></tr></thead><tbody><tr><td><code>rc == 1</code></td>${rc === 1 ? '<td class="x44-bad">FAIL</td>' : rc ? '<td class="x44-bad">ปล่อยผ่าน ทั้งที่มีปัญหา</td>' : `<td class="${rcF && nsr ? 'x44-bad' : 'x44-good'}">ผ่าน</td>`}</tr><tr><td><code>rc != 0</code></td>${rc ? '<td class="x44-good">FAIL ถูกต้อง</td>' : `<td class="${rcF && nsr ? 'x44-bad' : 'x44-good'}">ผ่าน${rcF && nsr ? ' ทั้งที่มีเทสต์ fail' : ''}</td>`}</tr></tbody></table>`);
  api.A.oninput = e => { if (e.target.id !== 'x44rf') return; rcF = +e.target.value; rcMode = 'n'; cardRc(api); document.getElementById('x44rf').focus(); xpRc(api, nsr ? 0 : Math.min(rcF, 250)); };
  api.A.onclick = e => { const b = e.target.closest('[data-m],[data-n]'); if (!b) return; if (b.dataset.m) rcMode = b.dataset.m; else nsr = !nsr; cardRc(api); xpRc(api, nsr ? 0 : rcMode === 'e' ? 252 : rcMode === 'i' ? 255 : Math.min(rcF, 250)); };
}
const CARDS = [cardLib, cardTags, cardTpl, cardRc];

/* ---------- a run (steps and lab) ---------- */
function runPlan(o) {
  const ev = [], sel = select(o.inc, o.exc), bare = o.lib === 'bare';
  ev.push({k: 'cmd', t: `robot -d results ${o.inc ? '-i ' + o.inc + ' ' : ''}${o.exc ? '-e ' + o.exc + ' ' : ''}psu.robot`});
  if (bare) ev.push({k: 'imp'});
  if (sel.err) { ev.push({k: 'out', l: {t: sel.err, c: 'bad'}}); return {ev, p: 0, f: 0, s: 0, n: 0, rc: 252, err: true}; }
  let p = 0, f = 0, s = 0;
  for (const t of sel.picked) {
    if (t.n.startsWith('Rail')) {
      ev.push({k: 'line', i: LN.read});
      if (bare) { ev.push({k: 'nokw', i: LN.read, kw: 'Read Voltage'}); ev.push({k: 'row', n: t.n, r: 'FAIL', msg: "No keyword with name 'Read Voltage' found."}); f++; continue; }
      const v = o.p12 ?? MEAS.P12V, ok = 11.4 <= v && v <= 12.6;
      ev.push({k: 'meas', i: LN.read, r: 'P12V', v, c: ok ? '' : 'bad'});
      ev.push({k: 'row', n: t.n, r: ok ? 'PASS' : 'FAIL', msg: ok ? '' : `'11.4 <= ${pyNum(v)} <= 12.6' should be true.`}); ok ? p++ : f++;
    } else if (t.n.startsWith('Each')) {
      let bad = null;
      for (const r of ['P0V8', 'P3V3']) {
        ev.push({k: 'line', i: LN.call, chip: `FOR รอบ ${r}: Check Rail`});
        if (bare) { bad = "No keyword with name 'Voltage Should Be Within' found."; ev.push({k: 'nokw', i: LN.vsbw, kw: 'Voltage Should Be Within'}); break; }
        const v = r === 'P0V8' ? (o.p0 ?? MEAS.P0V8) : o.p3;
        if (!o.flt) { bad = "TypeError: unsupported operand type(s) for -: 'float' and 'str'"; ev.push({k: 'meas', i: LN.vsbw, r, v, c: ''}); ev.push({k: 'err', t: bad}); break; }
        const w = within(r, v, 5);
        ev.push({k: 'meas', i: LN.vsbw, r, v, c: w.ok ? '' : 'bad'});
        if (!w.ok) { bad = w.msg; break; }
      }
      ev.push({k: 'row', n: t.n, r: bad ? 'FAIL' : 'PASS', msg: bad || ''}); bad ? f++ : p++;
    } else { ev.push({k: 'line', i: LN.skip}); ev.push({k: 'row', n: t.n, r: 'SKIP'}); s++; }
  }
  const n = sel.picked.length;
  ev.push({k: 'out', l: {t: summary(n, p, f, s), c: f ? 'bad' : 'ok'}});
  return {ev, p, f, s, n, rc: rcOf(f)};
}
async function playRun(api, o, fast = 1) {
  const plan = runPlan(o);
  for (const e of plan.ev) {
    if (e.k === 'cmd') { await openFile(api, 'robot'); tSet(api, []); await tType(api, e.t); await zz(api, 250); }
    else if (e.k === 'imp') { await goLine(api, LN.lib); api.q('#x44hl').classList.add('bad'); tOut(api, {t: "[ ERROR ] Importing library 'StationLib' failed:", c: 'bad'}); tOut(api, {t: "ModuleNotFoundError: No module named 'StationLib'", c: 'bad'}); chipPC(api, 'Library StationLib หาไฟล์ไม่เจอ', 'bad'); await zz(api, 1500 * fast); api.q('#x44hl').classList.remove('bad'); }
    else if (e.k === 'line') { await openFile(api, 'robot'); await goLine(api, e.i); if (e.chip) chipPC(api, e.chip); await zz(api, 500 * fast); }
    else if (e.k === 'nokw') { await openFile(api, 'robot'); await goLine(api, e.i); chipPC(api, `No keyword with name '${e.kw}' found.`, 'bad'); await zz(api, 1100 * fast); }
    else if (e.k === 'meas') {
      await openFile(api, 'robot'); await goLine(api, e.i);
      const py = e.i === LN.read ? PL.rv : PL.vsbw;
      await callLib(api, e.i, py, e.r); await goLine(api, PL.mget);
      await measure(api, PL.mget, e.r, e.v, e.c, 900 * fast);
      if (py === PL.vsbw) { await goLine(api, o.flt === false ? PL.if : PL.flt); await zz(api, 300 * fast); await goLine(api, PL.if); if (e.c === 'bad') { await goLine(api, PL.raise, PL.raise + 1); chipPC(api, within(e.r, e.v).msg, 'bad'); await zz(api, 700 * fast); } }
      else { await goLine(api, PL.ret); await zz(api, 300 * fast); }
    }
    else if (e.k === 'err') { await goLine(api, PL.if); api.q('#x44hl').classList.add('bad'); chipPC(api, 'abs(v - "0.8") ลบตัวเลขกับข้อความไม่ได้', 'bad'); await zz(api, 1300 * fast); api.q('#x44hl').classList.remove('bad'); }
    else if (e.k === 'row') { tOut(api, {t: e.n.padEnd(ROWW) + '| ' + e.r + ' |', c: e.r === 'PASS' ? 'ok' : e.r === 'FAIL' ? 'bad' : 'dim'}); if (e.msg) tOut(api, {t: e.msg.length > 60 ? e.msg.slice(0, 59) + '…' : e.msg, c: 'bad'}); await zz(api, 250); }
    else if (e.k === 'out') { tOut(api, e.l); await zz(api, 250); }
  }
  return plan;
}

/* ---------- what each teacher sentence shows ---------- */
const CUE = [
  [ // step 0: python library
    async api => { xpMap(api); await openFile(api, 'py'); await goLine(api, PL.cls); chipPC(api, 'StationLib.py: คลาสชื่อเดียวกับไฟล์'); for (let k = 0; k < 4; k++) { api.q('#x44edt').classList.toggle('on'); await zz(api, 400); } },
    async api => { await openFile(api, 'py'); await goLine(api, PL.rv); xpMap(api, 0); chipPC(api, 'read_voltage = Read Voltage'); await zz(api, 1600); await goLine(api, PL.vsbw); xpMap(api, 1); chipPC(api, 'voltage_should_be_within = Voltage Should Be Within'); },
    async api => { xpMap(api, 0); await openFile(api, 'robot'); await goLine(api, LN.read); await zz(api, 400); await callLib(api, LN.read, PL.rv, 'P12V'); await goLine(api, PL.mget); await measure(api, PL.mget, 'P12V', MEAS.P12V, '', 1000); await goLine(api, PL.ret); chipPC(api, 'return v ส่ง 12.04 กลับให้ ${v}'); },
    async api => { await openFile(api, 'py'); await goLine(api, PL.log); chipPC(api, 'logger.info เขียนลง log.html'); await zz(api, 1500); xpOut(api, 'log info'); await zz(api, 2500); xpMap(api); },
    async api => { await openFile(api, 'py'); await goLine(api, PL.vsbw, PL.call); await zz(api, 900); await goLine(api, PL.flt - 1, PL.flt); chipPC(api, 'float("3.3") ได้ตัวเลข 3.3'); await zz(api, 1600); await goLine(api, PL.if); await zz(api, 900); await goLine(api, PL.raise, PL.raise + 1); chipPC(api, 'raise AssertionError = keyword fail', 'bad'); for (let k = 0; k < 4; k++) { api.q('#x44hl').classList.toggle('bad'); await zz(api, 380); } api.q('#x44hl').classList.remove('bad'); },
    async api => { await openFile(api, 'py'); await goLine(api, PL.scope - 1, PL.scope); for (const s of ['TEST', 'SUITE', 'GLOBAL', 'SUITE']) { xpMap(api, -1, s); await zz(api, 900); } chipPC(api, 'SUITE = สร้างครั้งเดียวต่อไฟล์ .robot'); },
    async api => { await openFile(api, 'py'); await goLine(api, PL.init - 1, PL.init + 1); const [x, y] = codePt(PL.init), [ux, uy] = I.P(...USB); await fly(api, [[x, y], [x - 30, y], [ux + 40, uy - 50], [ux + 4, uy - 2]], 'port=/dev/ttyUSB0', '', 1500); M.link = true; chipPC(api, 'พอร์ตเปิดครั้งเดียว ใช้ได้ทั้งไฟล์'); api.q('#x44tty').classList.add('on'); },
    async api => { for (let r = 0; r < 2; r++) for (const [a, b, m] of [[PL.rv, PL.rv, 0], [PL.ret, PL.ret, 0], [PL.raise, PL.raise + 1, 1], [PL.flt, PL.flt, 1]]) { await goLine(api, a, b); xpMap(api, m); await zz(api, 600); } }
  ],
  [ // step 1: tags
    async api => { await openFile(api, 'robot'); xpTags(api, '', ''); await goLine(api, LN.t1, LN.t3 + 2); chipPC(api, 'ไฟล์เดียวมีสามเทสต์'); },
    async api => { await goLine(api, LN.tags); chipPC(api, 'Test Tags power ติดให้ทุกเทสต์'); for (let k = 0; k < 3; k++) { xpTags(api, 'power', ''); await zz(api, 400); xpTags(api, '', ''); await zz(api, 300); } await goLine(api, LN.tg1); chipPC(api, '[Tags] smoke เฉพาะเทสต์นี้'); await zz(api, 1300); await goLine(api, LN.tg3); chipPC(api, '[Tags] slow เฉพาะเทสต์นี้'); },
    async api => { xpTags(api, 'smokeANDpower', ''); tSet(api, []); await tType(api, 'robot -d results -i smokeANDpower psu.robot'); await goLine(api, LN.read); await measure(api, LN.read, 'P12V', MEAS.P12V, '', 1000); tOut(api, {t: '1 test, 1 passed, 0 failed', c: 'ok'}); },
    async api => { xpTags(api, '', 'slow'); await tType(api, 'robot -d results -e slow psu.robot'); await goLine(api, LN.read); await measure(api, LN.read, 'P12V', MEAS.P12V, '', 800); await goLine(api, LN.call); await measure(api, LN.call, 'P0V8', MEAS.P0V8, '', 800); await measure(api, LN.call, 'P3V3', MEAS.P3V3, 'bad', 800); tOut(api, {t: '2 tests, 1 passed, 1 failed', c: 'bad'}); },
    async api => { xpTags(api, 'nosuch', ''); setLine(api, -1); await tType(api, 'robot -d results -i nosuch psu.robot', [{t: "[ ERROR ] Suite 'Psu' contains no tests matching tag 'nosuch'.", c: 'bad'}]); await zz(api, 500); await tType(api, 'echo $?', [{t: '252', c: 'bad'}]); chipPC(api, 'ไม่มีเทสต์ตรงป้าย: return code 252', 'bad'); },
    async api => { xpTags(api, '', '', true); await goLine(api, LN.tg1); ED.alt = {[LN.tg1]: '    [Tags]    smoke    robot:skip'}; edR(api); chipPC(api, 'robot:skip = ข้ามเทสต์นี้เสมอ', 'may'); await zz(api, 3000); ED.alt = {}; edR(api); },
    async api => { for (let r = 0; r < 2; r++) for (const [i, e] of [['smokeANDpower', ''], ['', 'slow'], ['power', '']]) { xpTags(api, i, e); await zz(api, 900); } }
  ],
  [ // step 2: outputs and rerun
    async api => { xpOut(api); tSet(api, [{t: '$ robot -d results -e slow psu.robot', c: 'p'}, {t: '2 tests, 1 passed, 1 failed', c: 'bad'}]); await zz(api, 500); await tType(api, 'ls results', ['log.html  output.xml  report.html']); for (const k of ['xml', 'rep', 'log']) { xpOut(api, k); await zz(api, 700); } },
    async api => { for (let r = 0; r < 3; r++) { xpOut(api, 'xml'); await zz(api, 600); xpOut(api, 'xml rep log'); await zz(api, 700); } },
    async api => { xpOut(api, 'rep'); chipPC(api, 'report.html: ภาพรวม ผ่าน ไม่ผ่าน ข้าม'); for (let k = 0; k < 6; k++) { api.qa('#x44xp .bar').forEach((b, j) => b.style.opacity = j === k % 3 ? 1 : .45); await zz(api, 500); } api.qa('#x44xp .bar').forEach(b => b.style.opacity = 1); },
    async api => { xpOut(api, 'log'); chipPC(api, 'log.html: ทีละ keyword ว่า fail ตรงไหน'); await zz(api, 1000); xpOut(api, 'log info'); await openFile(api, 'py'); await goLine(api, PL.log); await zz(api, 1600); xpOut(api, 'log fail'); await goLine(api, PL.raise, PL.raise + 1); },
    async api => { xpOut(api, 'rr'); await openFile(api, 'robot'); setLine(api, LN.t2, LN.t2 + 3); await tType(api, 'robot -d results -o rerun.xml -R results/output.xml psu.robot'); await measure(api, LN.call, 'P3V3', MEAS.P3V3, 'bad', 800); await tType(api, 'rebot -d results -o merged.xml -R results/output.xml results/rerun.xml', [{t: '# ใน merged.xml: Test has been re-executed and results merged.', c: 'dim'}]); },
    async api => { xpOut(api); await openFile(api, 'robot'); await goLine(api, LN.for, LN.for + 2); padTag(api, 'P0V8', null); await measure(api, LN.call, 'P3V3', MEAS.P3V3, 'bad', 800); padTag(api, 'P0V8', 'P0V8 ไม่ได้ตรวจ', 'dim'); chipPC(api, 'FOR หยุดที่ fail แรก [Template] ตรวจต่อ', 'may'); },
    async api => { chipPC(api, 'ผ่านรอบสองก็ต้องบันทึกว่ารอบแรก fail', 'may'); for (let k = 0; k < 6; k++) { xpOut(api, k % 2 ? 'rr' : 'xml'); await zz(api, 600); } }
  ],
  [ // step 3: return code
    async api => { xpRc(api); await openFile(api, 'robot'); tSet(api, []); await tType(api, 'robot -d results psu.robot', [ROWR('Rail P12V Is 12 V', 'PASS'), ROWR('Each Rail Within Tolerance', 'FAIL'), ROWR('Burn In 8 Hours', 'SKIP'), {t: '3 tests, 1 passed, 1 failed, 1 skipped', c: 'bad'}]); await tType(api, 'echo $?', ['1']); xpRc(api, 1); },
    async api => { for (const v of [0, 1]) { xpRc(api, v); await zz(api, 1300); } chipPC(api, 'fail หนึ่งเทสต์ ได้ 1'); },
    async api => { for (const v of [250, 252, 255]) { xpRc(api, v); await zz(api, 1300); } },
    async api => { setLine(api, LN.read); await measure(api, LN.read, 'P12V', 12.9, 'bad', 900); chipPC(api, 'P12V 12.9 V (ตัวอย่าง) เกิน 12.6', 'bad'); tSet(api, [{t: '$ robot -d results psu.robot', c: 'p'}, ROWR('Rail P12V Is 12 V', 'FAIL'), {t: "'11.4 <= 12.9 <= 12.6' should be true.", c: 'bad'}, ROWR('Each Rail Within Tolerance', 'FAIL'), ROWR('Burn In 8 Hours', 'SKIP'), {t: '3 tests, 0 passed, 2 failed, 1 skipped', c: 'bad'}]); await tType(api, 'echo $?', ['2']); xpRc(api, 2); },
    async api => { xpRc(api, 2); chipPC(api, 'เช็ก == 1 ปล่อยผ่าน ต้องเช็ก != 0', 'bad'); for (let k = 0; k < 6; k++) { api.q('#x44xp .x44-ck')?.classList.toggle('on'); await zz(api, 450); } },
    async api => { await tType(api, 'robot --nostatusrc -d results psu.robot', [{t: '3 tests, 0 passed, 2 failed, 1 skipped', c: 'bad'}]); await tType(api, 'echo $?', [{t: '0', c: 'bad'}]); xpRc(api, 0); chipPC(api, '--nostatusrc ได้ 0 เสมอ ห้ามใช้บนสถานี', 'bad'); },
    async api => { for (let r = 0; r < 2; r++) for (const v of [0, 1, 2, 252]) { xpRc(api, v); await zz(api, 700); } }
  ],
  [ // lab
    async api => { xpRc(api); },
    async api => { await openFile(api, 'robot'); await goLine(api, LN.lib); },
    async api => { await openFile(api, 'py'); await goLine(api, PL.flt - 1, PL.flt); },
    async api => { await openFile(api, 'robot'); setLine(api, LN.tags); xpTags(api, '', 'slow'); },
    async api => { xpRc(api, 1); }
  ]
];
const ROWR = (n, r) => ({t: n.padEnd(ROWW) + '| ' + r + ' |', c: r === 'PASS' ? 'ok' : r === 'FAIL' ? 'bad' : 'dim'});

/* ---------- lab ---------- */
const LB = {lib: 'py', flt: true, inc: '', exc: '', p3: 3.48, check: 'ne', rerun: false, res: null};
function labCard(api) {
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(LB[k]) === String(v)}">${t}</button>`;
  api.cardA('ตั้งค่าก่อนรันบนสถานี', 'ค่าที่วัดได้เป็นตัวอย่าง', `<div class="x44-row"><b>บรรทัด Library</b><div class="defs" style="padding:4px 0">${b('lib', 'py', 'StationLib.py')}${b('lib', 'bare', 'StationLib')}</div></div>
   <div class="x44-row"><b>ในไลบรารี</b><div class="defs" style="padding:4px 0">${b('flt', true, 'แปลงด้วย float()')}${b('flt', false, 'ลืม float()')}</div></div>
   <div class="x44-row"><b>-i / -e</b><div class="defs" style="padding:4px 0">${b('inc', '', 'ไม่ใส่ -i')}${b('inc', 'smoke', '-i smoke')}${b('exc', '', 'ไม่ใส่ -e')}${b('exc', 'slow', '-e slow')}</div></div>
   <label class="sl">บอร์ดวัด P3V3 <input id="x44lp" type="range" min="3.0" max="3.6" step="0.01" value="${LB.p3}"> <b>${pyNum(LB.p3)} V</b></label>
   <div class="x44-row"><b>สคริปต์สถานีเช็ก</b><div class="defs" style="padding:4px 0">${b('check', 'ne', 'rc != 0')}${b('check', 'eq', 'rc == 1')}</div></div>
   <div class="x44-row"><b>ถ้ามี fail</b><div class="defs" style="padding:4px 0">${b('rerun', false, 'ไม่รันซ้ำ')}${b('rerun', true, 'รันซ้ำด้วย -R แล้ว rebot')}</div></div>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; LB[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; LB.res = null; labCard(api); api.side(labSide(api)); };
  api.A.oninput = e => { if (e.target.id !== 'x44lp') return; LB.p3 = +e.target.value; LB.res = null; labCard(api); document.getElementById('x44lp').focus(); api.side(labSide(api)); };
}
const verdict = (rc, chk) => chk === 'eq' ? rc === 1 : rc !== 0;
function labSide(api) {
  let s = `<div class="blk stepc"><h3><i>&gt;</i>รันบนสถานี</h3><p>ตั้งค่าในการ์ดด้านล่าง แล้วกด <b>รันบนสถานี</b> ดูว่าค่าวิ่งจากไฟล์ .robot เข้าไลบรารี ไปที่บอร์ด แล้วกลับมาเป็นผล และสคริปต์สถานีตัดสินจาก return code อย่างไร</p></div>`;
  if (LB.res) {
    const r = LB.res, st = verdict(r.rc, LB.check), wrong = !st && r.rc !== 0;
    s += `<div class="blk"><div class="kv"><div>ผลของ Robot</div><div>${r.err ? 'ERROR ไม่มีเทสต์ตรงป้าย' : summary(r.n, r.p, r.f, r.s)}</div><div>return code</div><div><b>${r.rc}</b></div><div>สถานีตัดสิน</div><div>${api.res(st ? 'FAIL' : 'PASS', st ? 'bad' : wrong ? 'may' : 'ok')}${wrong ? ' ปล่อยผ่านทั้งที่มีเทสต์ fail' : ''}</div></div></div>`;
    if (LB.rerun && r.f) s += `<div class="blk"><p class="defnote">รันซ้ำแล้ว P3V3 ยังอ่านได้ค่าเดิม เทสต์จึง fail อีก และถึงรอบสองจะผ่าน ก็ยังต้องบันทึกว่ารอบแรก fail</p></div>`;
  }
  s += `<div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>เขียน <code>Library  StationLib</code> ได้ <code>ModuleNotFoundError</code> ให้เขียน <code>StationLib.py</code> หรือเพิ่ม path ด้วย <code>-P</code></li><li>ลืม <code>float()</code> ค่าจาก .robot เป็นข้อความ เทียบกับตัวเลขตรง ๆ จะพัง</li><li>ใช้ <code>--nostatusrc</code> บนสถานีที่ตัดสินจาก return code</li></ul></div>`;
  return s;
}

const STEPS = [
  {t: 'keyword ทำด้วยคลาส Python',
    p: 'ไลบรารีของเราเองคือไฟล์ `.py` หนึ่งไฟล์ที่มีคลาสชื่อเดียวกับไฟล์ **ทุกเมธอดที่ไม่ขึ้นต้นด้วยขีดล่างกลายเป็น keyword** คืนค่าด้วย `return` ทำให้ fail ด้วย `raise` และเขียน log ด้วย `logger.info` หรือ `print`',
    kv: [['ชื่อเมธอด', '`read_voltage` กลายเป็น `Read Voltage` ขีดล่างกลายเป็นช่องว่าง'], ['`raise AssertionError`', 'keyword fail พร้อมข้อความนั้น'], ['`ROBOT_LIBRARY_SCOPE`', '`TEST` ค่าเริ่มต้น สร้างใหม่ทุกเทสต์ `SUITE` ครั้งเดียวต่อไฟล์ `GLOBAL` ครั้งเดียวทั้งรอบ'], ['`__init__`', 'รับค่าจากบรรทัด Library เช่น `port`']],
    mis: ['วาง `StationLib.py` ไว้ข้างไฟล์ .robot แล้วเขียน `Library  StationLib` ได้ `ModuleNotFoundError` ให้เขียนเป็น `StationLib.py` หรือเพิ่ม path ด้วย `-P`', 'ลืมแปลงค่า อาร์กิวเมนต์จาก .robot มา **เป็นข้อความ** เทียบกับตัวเลขตรง ๆ จะพัง ต้องใช้ `float()` ก่อน'],
    q: {q: 'ต่อ serial ค้างไว้ทั้งไฟล์ .robot ควรตั้ง ROBOT_LIBRARY_SCOPE เป็นอะไร', o: ['`SUITE`', '`TEST`', 'ไม่ต้องตั้ง'], a: 0, w: 'SUITE สร้างไลบรารีครั้งเดียวต่อไฟล์ .robot พอร์ตจึงเปิดครั้งเดียวและใช้ได้ทุกเทสต์ในไฟล์'},
    say: ['keyword ที่เราเรียกในไฟล์ .robot เขียนเองได้ด้วย Python ไลบรารีของเราคือไฟล์ .py หนึ่งไฟล์ ที่มีคลาสชื่อเดียวกับไฟล์ ดูไฟล์ StationLib.py ในกรอบโค้ดทางขวา',
      'ทุกเมธอดที่ไม่ขึ้นต้นด้วยขีดล่างจะกลายเป็น keyword โดยขีดล่างกลายเป็นช่องว่าง read_voltage จึงเรียกในไฟล์ .robot ได้ว่า Read Voltage',
      'พอ Robot เจอบรรทัด Read Voltage P12V มันก็เรียกเมธอดนี้ ดูชื่อราง P12V ที่วิ่งเข้าไปในไลบรารี แล้วค่า 12.04 โวลต์ก็วิ่งกลับออกมาด้วย return ในหนังสือค่านี้มาจากตาราง MEASURED ที่เขียนไว้เป็นตัวอย่าง',
      'บรรทัด logger.info เขียนข้อความลงไฟล์ log.html เราจึงย้อนดูทีหลังได้ว่าแต่ละรางอ่านได้เท่าไร',
      'เมธอด voltage_should_be_within ต้องแปลงค่าด้วย float ก่อน เพราะ Robot ส่งอาร์กิวเมนต์มาเป็นข้อความ ถ้าค่าเกินช่วงก็ raise AssertionError ซึ่งทำให้ keyword นั้น fail พร้อมข้อความ',
      'บรรทัด ROBOT_LIBRARY_SCOPE เท่ากับ SUITE แปลว่าสร้างไลบรารีครั้งเดียวต่อไฟล์ .robot ถ้าไม่ตั้งไว้ ค่าเริ่มต้นคือ TEST ซึ่งสร้างใหม่ทุกเทสต์',
      'งานที่ต่อ serial ค้างไว้ทั้งไฟล์จึงควรใช้ SUITE ส่วน __init__ รับค่า port ที่ส่งมาจากบรรทัด Library ดูชื่อพอร์ตที่วิ่งไปที่สาย USB',
      'จำไว้ว่าเมธอดคือ keyword return ส่งค่ากลับ raise ทำให้ fail และต้องแปลงค่าที่ Robot ส่งมาด้วย float ก่อนเทียบ'],
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB เป็น serial แบบนี้คือพอร์ตที่ __init__ รับชื่อมาจากบรรทัด Library ถ้าสร้างไลบรารีแบบ SUITE พอร์ตก็เปิดครั้งเดียวต่อไฟล์'}]},
  {t: 'เลือกรันด้วยป้าย',
    p: '`-i` เลือกเฉพาะเทสต์ที่มีป้าย `-e` ตัดเทสต์ที่มีป้ายออก และรวมป้ายด้วย `AND` `OR` `NOT` ได้ **ถ้าไม่มีเทสต์ไหนตรงป้ายเลย Robot แจ้ง ERROR และคืน return code 252** ป้าย `robot:skip` ข้ามเทสต์นั้นเสมอ',
    kv: [['`Test Tags`', 'ใส่ power ให้ทุกเทสต์ในไฟล์'], ['`[Tags]`', 'เพิ่มป้ายทีละเทสต์ เช่น smoke หรือ slow'], ['`-i smokeANDpower`', 'รันเทสต์ที่มีทั้งสองป้าย ได้ 1 test, 1 passed'], ['`-e slow`', 'ตัดเทสต์ที่มีป้าย slow ได้ 2 tests, 1 passed, 1 failed']],
    mis: ['ใส่รหัสผ่านผ่าน `-v` บนบรรทัดคำสั่ง เอกสารเตือนว่ารหัส **จะติดอยู่ใน history และ log ของระบบ CI**'],
    q: {q: 'สั่ง `robot -e slow psu.robot` เทสต์ไหนไม่ถูกรัน', o: ['Burn In 8 Hours', 'Rail P12V Is 12 V', 'ไม่มี เพราะทุกเทสต์มีป้าย power'], a: 0, w: '-e ตัดเทสต์ที่มีป้าย slow ออก Burn In 8 Hours มีป้ายนี้จึงไม่ถูกรัน'},
    say: ['ไฟล์เดียวมีหลายเทสต์ และบางครั้งเราอยากรันแค่บางตัว Robot ให้เราเลือกด้วยป้ายที่ติดไว้กับแต่ละเทสต์',
      'ดูบรรทัด Test Tags ที่สว่าง ป้าย power ติดให้ทุกเทสต์ในไฟล์ ส่วน [Tags] ใต้ชื่อเทสต์เพิ่มป้ายทีละเทสต์ เช่น smoke และ slow',
      'คำสั่ง -i smoke AND power เลือกเฉพาะเทสต์ที่มีทั้งสองป้าย จึงรันแค่ Rail P12V ตัวเดียว และเทสต์นั้นผ่าน',
      'คำสั่ง -e slow ตัดเทสต์ที่มีป้าย slow ออก จึงเหลือสองเทสต์ และราง P3V3 ก็ยัง fail เหมือนเดิม',
      'ถ้าพิมพ์ป้ายที่ไม่มีอยู่จริง เช่น nosuch Robot จะแจ้ง ERROR ว่าไม่มีเทสต์ที่ตรงป้าย และ echo $? ได้ 252',
      'ป้ายพิเศษ robot:skip ทำให้เทสต์นั้นถูกข้ามเสมอ ไม่ว่าเราจะสั่งรันแบบไหน',
      'จำไว้ว่า -i คือเลือกเข้า -e คือตัดออก และควรดูบรรทัดสรุปทุกครั้งว่ารันไปกี่เทสต์'],
    photos: [{f: 'bench_psu.jpg', t: 'เทสต์ในไฟล์นี้เช็กรางไฟที่ได้จากแหล่งจ่ายแบบนี้ จอขวาบอกแรงดัน 11.9 V ซึ่งใกล้กับราง P12V ที่เทสต์ smoke อ่าน'}]},
  {t: 'log.html report.html และรันซ้ำ',
    p: 'รันเสร็จได้ไฟล์ผลสามตัว **อ่าน `report.html` เพื่อดูภาพรวมก่อน แล้วเจาะ `log.html` ดูทีละ keyword** ว่า fail ตรงไหนด้วยข้อความอะไร `-R` รันใหม่เฉพาะเทสต์ที่ fail และ `rebot --merge` (ย่อ `-R`) รวมผลสองรอบ',
    kv: [['`output.xml`', 'ผลดิบทั้งหมด ให้เครื่องอ่าน'], ['`-d results`', 'เก็บไฟล์ผลลงโฟลเดอร์ ถ้าไม่ใส่จะลงโฟลเดอร์ที่สั่งรัน'], ['`-L DEBUG`', 'log ปกติเก็บระดับ INFO ขึ้นไป อยากเห็น DEBUG ต้องสั่ง'], ['`[Template]`', 'ตรวจทุกแถวแม้แถวแรก fail ต่างจาก FOR ที่หยุดที่ fail แรก']],
    mis: ['เช็กหลายรางใน FOR เดียว รางแรก fail **รางที่เหลือไม่ถูกตรวจ** ใช้ `[Template]` หรือแยกเทสต์', 'รันซ้ำแล้วผ่านก็ยังต้องบันทึกว่ารอบแรก fail เทสต์ที่ผ่านบ้างไม่ผ่านบ้างคือเรื่องที่ต้องหาสาเหตุ'],
    q: {q: 'อยากรู้ว่า Check Rail fail ที่รางไหนด้วยข้อความอะไร ควรเปิดไฟล์ไหน', o: ['`log.html`', '`report.html`', '`psu.robot`'], a: 0, w: 'log.html แสดงทีละ keyword พร้อมข้อความ ส่วน report.html เป็นภาพรวมว่าผ่านไม่ผ่านกี่ตัว'},
    say: ['ทุกครั้งที่รัน Robot เขียนผลลงไฟล์สามตัวในโฟลเดอร์ที่สั่งด้วย -d results ดูสามไฟล์ที่สว่างขึ้นทีละไฟล์ในกรอบด้านล่างซ้าย',
      'output.xml คือผลดิบทั้งหมดที่ให้โปรแกรมอ่าน ส่วนอีกสองไฟล์มีไว้ให้คนเปิดดูในเบราว์เซอร์',
      'ให้เปิด report.html ก่อนเพื่อดูภาพรวมว่าผ่านกี่ตัว ไม่ผ่านกี่ตัว และข้ามกี่ตัว',
      'จากนั้นเปิด log.html ซึ่งแสดงทีละ keyword บรรทัด INFO บอกว่า P3V3 อ่านได้ 3.48 โวลต์ และบรรทัด FAIL บอกว่าเกินช่วง ทั้งสองบรรทัดมาจาก logger.info และ raise ในไลบรารีของเรา',
      'ถ้าอยากรันใหม่เฉพาะเทสต์ที่ fail ให้ใช้ -R กับ output.xml ของรอบก่อน แล้วใช้ rebot รวมผลสองรอบเป็นไฟล์เดียว ซึ่งจะเขียนกำกับไว้ว่าเทสต์นั้นถูกรันซ้ำ',
      'ระวังเรื่อง FOR ด้วย ถ้ารางแรกใน FOR fail รางที่เหลือจะไม่ถูกตรวจ แต่ถ้าใช้ [Template] Robot จะตรวจทุกแถวแม้แถวแรก fail',
      'จำไว้ว่ารันซ้ำแล้วผ่านก็ยังต้องบันทึกว่ารอบแรก fail เพราะเทสต์ที่ผ่านบ้างไม่ผ่านบ้างคือเรื่องที่ต้องหาสาเหตุ']},
  {t: 'return code ที่สคริปต์สถานีอ่าน',
    p: 'เมื่อรันจบ Robot คืนตัวเลขให้สคริปต์ของสถานี **0 คือผ่านทุกเทสต์ และ 1 ถึง 249 คือจำนวนเทสต์ที่ fail** 250 คือ fail ตั้งแต่ 250 ตัวขึ้นไป 252 คือไฟล์หรือคำสั่งผิด และ 255 คือ error ภายในที่ไม่คาดคิด',
    kv: [['`0`', 'ผ่านทุกเทสต์'], ['`1`–`249`', 'จำนวนเทสต์ที่ fail'], ['`252`', 'ไฟล์หรือคำสั่งผิด เช่นไม่มีเทสต์ตรงป้าย'], ['`--nostatusrc`', 'บังคับให้ได้ 0 เสมอ ห้ามใช้บนสถานีที่ตัดสินจาก code']],
    mis: ['สคริปต์สถานีเช็ก `== 1` แทน `!= 0` พอ fail สามตัวได้ code `3` **สถานีจึงปล่อยผ่าน**'],
    q: {q: 'รันแล้วมีเทสต์ fail 3 ตัว `echo $?` ได้เท่าไร', o: ['3', '1', '250'], a: 0, w: 'return code คือจำนวนเทสต์ที่ fail เมื่อ fail 3 ตัวจึงได้ 3'},
    say: ['สคริปต์ของสถานีไม่ได้อ่านข้อความบนจอ แต่ตัดสินว่าผ่านหรือไม่ผ่านจากตัวเลขที่ Robot คืนให้ตอนจบ ตัวเลขนี้เรียกว่า return code',
      'ถ้าผ่านทุกเทสต์จะได้ศูนย์ ถ้ามีเทสต์ fail ตัวเลขคือจำนวนเทสต์ที่ fail ในรอบนี้มีหนึ่งเทสต์ที่ fail คำสั่ง echo $? จึงได้ 1',
      'ถ้า fail ตั้งแต่ 250 ตัวขึ้นไปจะได้ 250 ส่วน 252 คือไฟล์หรือคำสั่งผิด และ 255 คือ error ภายในที่ไม่คาดคิด',
      'ลองดูรอบที่ราง P12V อ่านได้ 12.9 โวลต์ ซึ่งเป็นค่าตัวอย่างที่เกิน 12.6 รอบนี้จึง fail สองเทสต์ และ echo $? ได้ 2',
      'ถ้าสคริปต์สถานีเช็กว่า return code เท่ากับหนึ่งจึงจะตัดสินว่า fail รอบนี้จะถูกปล่อยผ่านทั้งที่ fail สองเทสต์ สคริปต์จึงต้องเช็กว่าไม่เท่ากับศูนย์',
      'ตัวเลือก --nostatusrc ทำให้ได้ศูนย์เสมอไม่ว่าผลจะเป็นอย่างไร จึงห้ามใช้บนสถานีที่ตัดสินผ่านไม่ผ่านจาก return code',
      'จำไว้ว่า return code คือจำนวนเทสต์ที่ fail และสคริปต์สถานีต้องเช็กว่าไม่เท่ากับศูนย์']}
];

TDX.add({
  id: 'b4-4',
  title: 'Robot Framework ใช้จริง',
  sub: 'บนสถานีจริง keyword มาจาก **ไลบรารี Python ของเราเอง** เราเลือกเทสต์ด้วยป้าย อ่านผลจาก log กับ report และสถานีตัดสินจาก return code',
  cap: 'StationLib.py, psu.robot และคำสั่งมาจากหน้า 3 และ 4 ของเล่ม ค่าที่วัดได้และชื่อพอร์ตเป็นตัวอย่าง',
  alt: 'PC ของสถานีต่อสาย USB เป็น serial ไปที่บอร์ด ทางขวาคือกรอบโค้ดที่สลับระหว่าง StationLib.py กับ psu.robot และ terminal',
  view: [1040, 610],
  css: `
#scene .x44-pan{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .x44-bar{fill:#2a3238}
#scene .x44-ttl{font:600 12.5px var(--mono);fill:#a9b8c6!important}
#scene .x44-ln{font:500 12px var(--mono);fill:#66737f!important}
#scene .x44-cd{font:500 13px var(--mono);fill:#dfe6ee!important;white-space:pre}
#scene .x44-cd .h{fill:#f4c64e;font-weight:700}#scene .x44-cd .v{fill:#9cc3ff}#scene .x44-cd .c{fill:#8fd6a4}
#scene .x44-cd .b{fill:#d6a8ff}#scene .x44-cd .k{fill:#ff9fb2;font-weight:700}#scene .x44-cd .n{fill:#ffffff;font-weight:700}#scene .x44-cd .s{fill:#7fd3ff}
#scene .x44-cd.alt{fill:#ffd2d2!important}
#scene .x44-hl{fill:#f4c64e;fill-opacity:.17;stroke:#f4c64e;stroke-width:1.2;transition:y .12s,height .12s}
#scene .x44-hl.bad{fill:#ff6b6b;stroke:#ff6b6b}#scene .x44-hl.ok{fill:#5fe08f;stroke:#5fe08f}
#scene .x44-mk{fill:none;stroke-width:1.6;stroke-dasharray:4 3}#scene .x44-mk.gap{stroke:#ff8a8a;fill:#ff6b6b;fill-opacity:.18}#scene .x44-mk.cell{stroke:#7fd3ff}
#scene .x44-car{fill:#e8ecef}
#scene .x44-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x44-tl.p{fill:#9fe3b5!important}#scene .x44-tl.ok{fill:#7ee0a0!important}#scene .x44-tl.bad{fill:#ff8a8a!important}#scene .x44-tl.dim{fill:#9aa6b2!important}
#scene .x44-cab{fill:none;stroke:#141414;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
#scene .x44-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x44-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}
#scene .x44-tr{fill:none;stroke:#d8b45a;stroke-width:2.2;opacity:.85}
#scene .x44-pad .ring{fill:#c9a23a;stroke:#6b5310;stroke-width:1}#scene .x44-pad .cu{fill:#e7c766}
#scene .x44-pad.on .ring{stroke:var(--y);stroke-width:3}
#scene .x44-silk{font:600 10.5px var(--mono);fill:#f2f2f2!important}
#scene .x44-vent{stroke:#1a1d21;stroke-width:2}
#scene .x44-led{fill:#3a3f45;stroke:#111;stroke-width:.6}#scene .x44-led.on{fill:#ffd23a}#scene .x44-led.on.g{fill:#36d46f}#scene .x44-led.amb.on{fill:#f39a1e}
#scene .x44-lb{font:600 12px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x44-lb.on{fill:var(--blue)}
#scene .x44-tag rect{fill:var(--pan);stroke:var(--g);stroke-width:1.6}#scene .x44-tag text{font:700 12.5px var(--mono);fill:var(--g)}#scene .x44-tag line{stroke:var(--g);stroke-width:1.4}
#scene .x44-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x44-tag.bad text{fill:var(--r)}#scene .x44-tag.bad line{stroke:var(--r)}
#scene .x44-tag.dim rect{stroke:var(--line)}#scene .x44-tag.dim text{fill:var(--ink2)}#scene .x44-tag.dim line{stroke:var(--line)}
#scene .x44-tag{transition:opacity .25s}
#scene .x44-pk rect{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x44-pk text{font:700 12.5px var(--mono);fill:#3a2900}
#scene .x44-pk.back rect{fill:#d9f5e3;stroke:#1d9a57}#scene .x44-pk.back text{fill:#0d5a30}
#scene .x44-pk.bad rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x44-pk.bad text{fill:#a11d1d}
#scene .x44-xh{font:600 13px var(--sans);fill:var(--ink)}
#scene .x44-sh{font:700 13px var(--mono);fill:var(--ink)}#scene .x44-sd{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .x44-sd.bad{fill:var(--r);font-family:var(--mono)}
#scene .x44-sc rect,#scene .x44-vr rect,#scene .x44-ly rect{fill:var(--soft);stroke:var(--line);stroke-width:1.3;transition:fill .2s}
#scene .x44-sc.s0 .x44-sh{fill:var(--blue)}#scene .x44-sc.s1 .x44-sh{fill:#7b5cd6}#scene .x44-sc.s2 .x44-sh{fill:var(--g)}#scene .x44-sc.s3 .x44-sh{fill:var(--yink)}
#scene .x44-sc.on rect,#scene .x44-vr.on rect,#scene .x44-ly.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}
#scene .x44-cell rect{fill:var(--soft);stroke:var(--line);stroke-width:1.4}#scene .x44-cell .x44-cm{font:600 13px var(--mono);fill:var(--ink)}
#scene .x44-cell.v rect{stroke:#4a78d8}#scene .x44-cell.k rect{stroke:var(--g)}#scene .x44-cell.a rect{stroke:var(--y)}#scene .x44-cell.bad rect{stroke:var(--r);fill:var(--rsoft)}
#scene .x44-cell.on rect{fill:var(--ysoft);stroke-width:2.6}
#scene .x44-vn{font:700 13px var(--mono);fill:var(--blue)}#scene .x44-vn.val{fill:var(--ink)}
#scene .x44-cm2{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x44-ar{stroke:var(--ink2);stroke-width:1.6;fill:none}#scene .x44-ah{fill:var(--ink2)}
.x44-in{padding:10px 16px 4px}.x44-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x44-in input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x44-vis{margin:4px 16px 8px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 14px var(--mono);white-space:pre;overflow-x:auto}
.x44-vis i{color:var(--r);font-style:normal;font-weight:700}
.x44-pre{margin:6px 16px 6px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px/1.5 var(--mono);white-space:pre-wrap;color:var(--ink)}
.x44-row{padding:8px 16px 0}.x44-row>b{font:500 13.5px var(--sans);color:var(--ink2)}
.x44-hot{color:var(--r)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}

#scene .x44-cd .str{fill:#f4c64e}#scene .x44-cd .num{fill:#ffb27a}#scene .x44-cd .fn{fill:#7fd3ff;font-weight:700}
#scene .x44-ttl.on{fill:#f4c64e!important}
#scene .x44-mp rect{fill:var(--soft);stroke:var(--line);stroke-width:1.3}#scene .x44-mp rect.py{stroke:var(--blue)}#scene .x44-mp rect.rb{stroke:var(--g)}
#scene .x44-mp.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x44-cm{font:600 12.5px var(--mono);fill:var(--ink)}#scene .x44-cm.b{font-weight:700}
#scene .x44-sc rect{fill:var(--pan);stroke:var(--ink2);stroke-width:1.2}#scene .x44-sc.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2}#scene .x44-sc.on .x44-cm{fill:var(--yink)}
#scene .x44-tg>rect,#scene .x44-rc rect,#scene .x44-ck>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.2}
#scene .x44-tg.on>rect,#scene .x44-rc.on rect,#scene .x44-ck.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x44-tg .pill{fill:var(--bsoft);stroke:var(--blue);stroke-width:1}#scene .x44-tg .pill.amb{fill:var(--ysoft);stroke:var(--y)}
#scene .x44-pt{font:600 11px var(--mono);fill:var(--ink)}
#scene .x44-ok{font:700 13px var(--sans);fill:var(--g)}#scene .x44-ok.no{fill:var(--ink2)}#scene .x44-ok.amb{fill:var(--yink)}#scene .x44-ok.bad{fill:var(--r)}
#scene .x44-f rect{fill:var(--soft);stroke:var(--line);stroke-width:1.3}#scene .x44-f.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x44-f .bar.g{fill:#5fbf7f;stroke:none}#scene .x44-f .bar.r{fill:#e06a6a;stroke:none}#scene .x44-f .bar.s{fill:#b9c0c8;stroke:none}
#scene .x44-lg{font:500 11.5px var(--mono);fill:var(--ink)}#scene .x44-lg.g{fill:var(--g)}#scene .x44-lg.r{fill:var(--r)}#scene .x44-lg.on{font-weight:700;text-decoration:underline}
.x44-t{border-collapse:collapse;margin:6px 16px 10px;width:calc(100% - 32px);font-size:14px}
.x44-t th{font:500 12.5px var(--mono);color:var(--ink2);text-align:left;padding:6px}.x44-t td{padding:6px;border-bottom:1px solid var(--line2)}
.x44-bad{color:var(--r);font-weight:700}.x44-good{color:var(--g);font-weight:700}.x44-dim{color:var(--ink2)}
`,
  steps: STEPS,
  draw(api) { I = api.iso(28, 112, 130); ED.f = 'robot'; return drawScene(); },
  init(api) { ED.f = 'robot'; ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; edR(api); },
  before(api, k) {
    G.ep++; G.cu++; nLog = 0; M.link = true;
    api.chip(null); ED.alt = {}; ED.first = 0; ED.hi = [-1, -1]; marks(api, -1);
    ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); padOn(api, ''); api.q('#x44tty')?.classList.remove('on');
    api.q('#x44hl').classList.remove('bad', 'ok'); api.q('#x44pk0').style.opacity = 0;
    ED.f = k === 0 ? 'py' : 'robot'; api.q('#x44edt').textContent = NAMES[ED.f];
    api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', 'ตัวอย่าง', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด PLAY'));
    const RUN0 = [{t: '$ robot -d results psu.robot', c: 'p'}, ROWR('Rail P12V Is 12 V', 'PASS'), ROWR('Each Rail Within Tolerance', 'FAIL'), {t: 'P3V3 3.48 V out of 3.3 ±5.0%', c: 'bad'}, ROWR('Burn In 8 Hours', 'SKIP'), {t: '3 tests, 1 passed, 1 failed, 1 skipped', c: 'bad'}];
    if (k === 0) { tSet(api, [{t: '$ ls', c: 'p'}, 'psu.robot  StationLib.py', ...RUN0]); xpMap(api); setLine(api, PL.cls); }
    if (k === 1) { tSet(api, RUN0); xpTags(api, '', ''); setLine(api, LN.tags); }
    if (k === 2) { tSet(api, RUN0); xpOut(api); setLine(api, -1); }
    if (k === 3) { tSet(api, RUN0); xpRc(api); setLine(api, -1); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) { await ambient(api); },
  cue(api, k, i) { const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api)); },
  lab: {
    name: 'รันบนสถานี', run: 'รันบนสถานี',
    say: ['ห้องนี้ให้ลองรัน psu.robot บนสถานี แล้วดูว่าสคริปต์สถานีตัดสินผลจาก return code อย่างไร',
      'ลองเปลี่ยนบรรทัด Library เป็น StationLib ที่ไม่มี .py แล้วดูว่าเกิด ModuleNotFoundError และ keyword ของไลบรารีหายไปทั้งหมด',
      'ลองเลือกแบบลืม float ในไลบรารี แล้วดูว่าเทสต์ fail ด้วย TypeError ไม่ใช่เพราะบอร์ด',
      'ลองใส่ -i หรือ -e แล้วดูว่าเหลือเทสต์กี่ตัว และ return code เปลี่ยนตามจำนวนที่ fail',
      'สุดท้ายลองเปลี่ยนสคริปต์สถานีให้เช็กว่าเท่ากับหนึ่ง แล้วหาค่าที่ทำให้สถานีปล่อยของ fail ผ่านไป'],
    photos: [{f: 'uart_cable.jpg', t: 'ค่าที่ไลบรารีอ่านจากบอร์ดในห้องนี้วิ่งผ่านสายแบบนี้ ปลายหกช่องเสียบที่หัว UART ของบอร์ด'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; nLog = 0; LB.res = null; M.link = true;
      api.chip(null); ED.f = 'robot'; api.q('#x44edt').textContent = NAMES.robot; ED.alt = {}; ED.first = 0; marks(api, -1); setLine(api, LN.lib);
      ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); padOn(api, '');
      tSet(api, [{t: '$ ls', c: 'p'}, 'psu.robot  StationLib.py']); xpRc(api);
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด รันบนสถานี'));
      labCard(api); api.side(labSide(api));
      quiet((async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })());
    },
    async go(api) {
      G.ep++; G.cu++; nLog = 0; M.link = true;
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กำลังรัน'));
      ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); ED.alt = {};
      quiet((async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })());
      const plan = await playRun(api, {...LB}, .8);
      await tType(api, 'echo $?', [String(plan.rc)]); xpRc(api, plan.rc);
      if (LB.rerun && plan.f) {
        await zz(api, 500);
        await tType(api, 'robot -d results -o rerun.xml -R results/output.xml psu.robot');
        const again = runPlan({...LB}).ev.filter(e => e.k === 'row' && e.r === 'FAIL');
        for (const e of again) { tOut(api, {t: e.n.padEnd(ROWW) + '| FAIL |', c: 'bad'}); await zz(api, 300); }
        await tType(api, 'rebot -d results -o merged.xml -R results/output.xml results/rerun.xml', [{t: '# ใน merged.xml: Test has been re-executed and results merged.', c: 'dim'}]);
      }
      LB.res = plan; api.side(labSide(api));
      const st = verdict(plan.rc, LB.check);
      chipPC(api, `return code ${plan.rc}: สถานีตัดสิน ${st ? 'FAIL' : 'PASS'}${!st && plan.rc ? ' ทั้งที่มี fail' : ''}`, st ? 'bad' : plan.rc ? 'may' : '');
    }
  }
});
}
