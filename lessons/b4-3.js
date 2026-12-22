/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 3 อ่านไฟล์ Robot Framework
   Facts: TestBench/handbook/summary5/p03_robot.py (file, output and พลาดบ่อย from that page;
   the library formula abs(v - nominal) > nominal * tol / 100 and "FOR stops at the first fail" come from p04 of the same book).
   Real computation: Robot's own line splitting (2+ spaces or a tab) and keyword-name matching (case, spaces and underscores ignored),
   variable resolution with -v overriding the file, FOR over @{RAILS}, Nominal Of (IF/RETURN), the ±TOL % rail check,
   and a full run of psu.robot with PASS / FAIL / SKIP counts. */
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

/* ---------- the page's file (psu.robot) ---------- */
const FILE = [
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
];
const SECS = [[0, 4, 'Settings'], [6, 9, 'Variables'], [11, 24, 'Test Cases'], [26, 37, 'Keywords']];
const secOf = i => { let s = ''; FILE.forEach((l, j) => { if (j <= i && /^\*\*\*/.test(l)) s = l.replace(/\*/g, '').trim(); }); return s; };
const LN = {lib: 2, setup: 3, tags: 4, serial: 7, tol: 8, rails: 9, t1: 12, read: 14, sbt: 15, t2: 17, for: 18, call: 19, t3: 22, skip: 24, kw: 27, nomcall: 29, vsbw: 30, nom: 32, if: 34, r08: 35, r33: 37};

/* ---------- Robot's own rules, used by cards, scene and lab ---------- */
const splitCells = line => line.replace(/^\s+/, '').split(/ {2,}|\t+/).filter(c => c !== '');
const norm = s => s.toLowerCase().replace(/[\s_]/g, '');
const KW = [
  {n: 'Read Voltage', from: 'lib', py: 'read_voltage'}, {n: 'Voltage Should Be Within', from: 'lib', py: 'voltage_should_be_within'},
  {n: 'Should Be True', from: 'builtin'}, {n: 'Log', from: 'builtin'}, {n: 'Skip', from: 'builtin'},
  {n: 'Check Rail', from: 'file'}, {n: 'Nominal Of', from: 'file'}];
const FROM = {lib: 'ไลบรารี StationLib.py', builtin: 'BuiltIn ที่ติดมากับ Robot', file: 'ส่วน Keywords ในไฟล์นี้'};
const findKw = name => KW.find(k => norm(k.n) === norm(name));
const MEAS = {P0V8: 0.812, P3V3: 3.48, P12V: 12.04};       // ตัวอย่าง (same sample values as the book)
const nominalOf = rail => rail === 'P0V8' ? 0.8 : 3.3;      // Nominal Of: IF $rail == 'P0V8' RETURN 0.8 / RETURN 3.3
const pyNum = v => String(+(+v).toFixed(6));
const pyPct = t => Number.isInteger(+t) ? (+t).toFixed(1) : pyNum(t);
function within(rail, v, tol) {
  const nom = nominalOf(rail), band = nom * tol / 100, ok = !(Math.abs(v - nom) > band);
  return {nom, band, lo: nom - band, hi: nom + band, ok, msg: `${rail} ${pyNum(v)} V out of ${pyNum(nom)} ±${pyPct(tol)}%`};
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
ED.first = 0; ED.hi = [-1, -1]; ED.alt = {};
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
    const i = ED.first + r, t = api.q('#x43c' + r), n = api.q('#x43n' + r); if (!t) return;
    const s = i < FILE.length ? (ED.alt[i] ?? FILE[i]) : '';
    t.innerHTML = hl(s, secOf(i)); n.textContent = i < FILE.length ? i + 1 : '';
    t.setAttribute('class', 'x43-cd' + (i >= ED.hi[0] && i <= ED.hi[1] ? ' on' : '') + (ED.alt[i] != null ? ' alt' : ''));
  }
  if (ED.mk) { const g = api.q('#x43mk'); if (g) { if (ED.mk[0] >= 0 && ED.mk[1] && (ED.mk.f !== ED.first)) marks(api, ...ED.mk); else if (!ED.mk[1]) g.innerHTML = ''; } ED.mk.f = ED.first; }
  const h = api.q('#x43hl'), a = Math.max(ED.hi[0], ED.first), b = Math.min(ED.hi[1], ED.first + ED.n - 1);
  if (ED.hi[0] < 0 || b < a) { h.style.opacity = 0; return; }
  h.style.opacity = 1; h.setAttribute('y', (lineY(a) - 13.5).toFixed(1)); h.setAttribute('height', ((b - a + 1) * ED.lh).toFixed(1));
}
const fitFirst = (a, b) => Math.max(0, Math.min(FILE.length - ED.n, b - a + 1 > ED.n - 2 ? a - 1 : Math.min(a - 2, Math.max(ED.first, b + 3 - ED.n))));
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
  const g = api.q('#x43mk'); g.innerHTML = '';
  if (i < ED.first || i >= ED.first + ED.n || !kind) return;
  const t = api.q('#x43c' + (i - ED.first)), s = ED.alt[i] ?? FILE[i], x0 = +t.getAttribute('x'), y = lineY(i);
  const sub = (a, n) => { try { return t.getSubStringLength(a, n); } catch (e) { return n * 7.8; } };
  const box = (a, n, c) => { if (n <= 0) return; const x = x0 + sub(0, a), w = sub(a, n); g.insertAdjacentHTML('beforeend', `<rect class="x43-mk ${c}" x="${(x - 2).toFixed(1)}" y="${(y - 13).toFixed(1)}" width="${(w + 4).toFixed(1)}" height="17" rx="3"/>`); };
  const re = kind === 'gap' ? / {2,}|\t+/g : /[^ \t](?:[^ \t]| (?! ))*/g; let m;
  const start = s.search(/\S/);
  while ((m = re.exec(s))) { if (kind === 'gap' && m.index < start + 1) continue; box(m.index, m[0].length, kind === 'gap' ? 'gap' : 'cell'); }
}

/* ---------- terminal ---------- */
let TL = [], tTok = 0;
function tR(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x43t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x43-tl ' + (l?.c || '')); } const c = api.q('#x43tc'), k = Math.max(0, TL.length - 1); c.setAttribute('y', (TM.y + TM.top + k * TM.lh).toFixed(1)); c.setAttribute('x', (TM.x + 12 + Math.min(60, (TL[k]?.t.length || 0)) * 7.8).toFixed(1)); }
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
    const e = api.q('#x43d' + j); if (!e) continue;
    if (!M.link) { e.style.opacity = 0; continue; }
    const back = j % 2 === 1, t = ((M.ph + j / 4) % 1);
    api.at(e, ptAt(S, back ? 1 - t : t)); e.style.opacity = 1; e.setAttribute('class', 'x43-dot ' + (back ? 'g' : 'y'));
  }
  const on = Math.floor(M.blink / 380) % 2 === 0;
  api.q('#x43act')?.setAttribute('class', 'x43-led ' + (M.link && on ? 'on' : ''));
  api.q('#x43hdd')?.setAttribute('class', 'x43-led amb ' + (Math.floor(M.blink / 610) % 3 === 0 ? 'on' : ''));
  const cur = api.q('#x43tc'); if (cur) cur.style.opacity = Math.floor(M.blink / 520) % 2 ? 0 : 1;
  const car = api.q('#x43car'); if (car) car.style.opacity = Math.floor(M.blink / 520) % 2 ? 1 : 0;
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
function pk(api, id, t, c) { const g = api.q('#' + id); const tx = g.querySelector('text'); tx.textContent = t; g.setAttribute('class', 'x43-pk ' + (c || '')); const w = Math.min(240, t.length * 7.6 + 16); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
async function fly(api, pts, t, c, ms = 1500, id = 'x43pk0') {
  const ok = live(), g = pk(api, id, t, c); M.link = true;
  await api.along(g, pts, ms, true); if (!ok()) { g.style.opacity = 0; throw 'cut'; }
  g.style.opacity = 0;
}
function padTag(api, rail, txt, c) { const g = api.q('#x43tag-' + rail); if (!g) return; if (txt == null) { g.style.opacity = 0; return; } g.querySelector('text').textContent = txt; g.setAttribute('class', 'x43-tag ' + (c || '')); g.style.opacity = 1; }
function padOn(api, rail) { api.qa('.x43-pad').forEach(e => e.classList.toggle('on', e.dataset.r === rail)); }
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

/* ---------- lower-left explainer (flat) ---------- */
const XP = {x: 10, y: 446, w: 482, h: 156};
function xp(api, html) { api.q('#x43xp').innerHTML = html; }
const SECINFO = [['*** Settings ***', 'ใช้ไลบรารีอะไร ตั้งค่าทั้งไฟล์', 's0'], ['*** Variables ***', 'ค่าคงที่ เช่นเกณฑ์ เลขเครื่อง', 's1'], ['*** Test Cases ***', 'เทสต์ที่จะรัน ทีละชื่อ', 's2'], ['*** Keywords ***', 'คำสั่งที่เราสร้างเอง', 's3']];
function xpSections(api, on = -1) {
  xp(api, `<text class="x43-xh" x="${XP.x}" y="${XP.y + 14}">ไฟล์ .robot มีสี่ส่วน อ่านจากบนลงล่าง</text>` + SECINFO.map(([h, d, c], k) => {
    const x = XP.x + (k % 2) * 244, y = XP.y + 26 + Math.floor(k / 2) * 62;
    return `<g class="x43-sc ${c} ${k === on ? 'on' : ''}"><rect x="${x}" y="${y}" width="236" height="54" rx="7"/><text class="x43-sh" x="${x + 12}" y="${y + 22}">${E(h)}</text><text class="x43-sd" x="${x + 12}" y="${y + 43}">${E(d)}</text></g>`;
  }).join(''));
}
function xpCells(api, line) {
  const cells = splitCells(line), lead = cells[0] && /^\$\{.*\}=$/.test(cells[0]) ? 1 : 0, kw = cells[lead] || '', f = findKw(kw);
  let x = XP.x, s = `<text class="x43-xh" x="${XP.x}" y="${XP.y + 14}">Robot แยกบรรทัดนี้ได้ ${cells.length} ช่อง</text>`;
  cells.forEach((c, k) => {
    const w = Math.min(200, c.length * 8.2 + 22), role = k < lead ? 'เก็บผล' : k === lead ? 'ชื่อ keyword' : 'อาร์กิวเมนต์', cls = k < lead ? 'v' : k === lead ? (f ? 'k' : 'bad') : 'a';
    s += `<g class="x43-cell ${cls}"><rect x="${x}" y="${XP.y + 28}" width="${w}" height="32" rx="6"/><text class="x43-cm" x="${x + w / 2}" y="${XP.y + 49}" text-anchor="middle">${E(c.length > 22 ? c.slice(0, 21) + '…' : c)}</text><text class="x43-sd" x="${x + w / 2}" y="${XP.y + 78}" text-anchor="middle">${role}</text></g>`;
    x += w + 16;
  });
  s += `<text class="x43-sd ${f ? '' : 'bad'}" x="${XP.x}" y="${XP.y + 108}">${f ? `เจอ keyword ${E(f.n)} ใน${FROM[f.from]}` : `No keyword with name '${E(kw)}' found.`}</text>`;
  s += `<text class="x43-sd" x="${XP.x}" y="${XP.y + 132}">ตัวคั่นคือช่องว่าง 2 ช่องขึ้นไปหรือ tab ส่วนช่องว่างช่องเดียวเป็นส่วนของชื่อ</text>`;
  xp(api, s);
}
const VARS = [['${SERIAL}', 'ค่าเดียว', 'SN-DEMO-001', 'v0'], ['@{RAILS}', 'รายการ', 'P0V8  P3V3', 'v1'], ['&{LIMIT}', 'คู่ชื่อกับค่า', 'min=3.1  max=3.5', 'v2'], ['%{HOME}', 'ตัวแปรระบบ', 'ค่าจาก OS', 'v3']];
function xpVars(api, on = -1, serial) {
  xp(api, `<text class="x43-xh" x="${XP.x}" y="${XP.y + 14}">ตัวแปรสี่แบบ เครื่องหมายหน้าวงเล็บบอกชนิด (ค่าเป็นตัวอย่าง)</text>` + VARS.map(([n, d, ex, c], k) => {
    const y = XP.y + 24 + k * 32, val = k === 0 && serial ? serial : ex;
    return `<g class="x43-vr ${c} ${k === on ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="${XP.w}" height="27" rx="5"/><text class="x43-vn" x="${XP.x + 10}" y="${y + 18}">${E(n)}</text><text class="x43-sd" x="${XP.x + 118}" y="${y + 18}">${d}</text><text class="x43-vn val" x="${XP.x + 250}" y="${y + 18}">${E(val)}</text></g>`;
  }).join(''));
}
const LAYERS = [['test', 'Test Case', 'Each Rail Within Tolerance', 30, 24], ['mine', 'Keyword ของเรา', 'Check Rail  Nominal Of', 30, 92], ['lib', 'ไลบรารี Python', 'voltage_should_be_within', 262, 92], ['bi', 'BuiltIn (มีให้เลย)', 'Should Be True  Log  Skip', 262, 24]];
function xpLayers(api, on = []) {
  let s = `<text class="x43-xh" x="${XP.x}" y="${XP.y + 14}">เทสต์เรียก keyword ต่อกันเป็นชั้น</text>`;
  s += `<path class="x43-ar" d="M${XP.x + 120},${XP.y + 76} L${XP.x + 120},${XP.y + 90}"/><path class="x43-ar" d="M${XP.x + 222},${XP.y + 118} L${XP.x + 236},${XP.y + 118}"/><path class="x43-ar" d="M${XP.x + 222},${XP.y + 50} L${XP.x + 236},${XP.y + 50}"/>`;
  s += [[XP.x + 120, XP.y + 92, 'd'], [XP.x + 240, XP.y + 118, 'r'], [XP.x + 240, XP.y + 50, 'r']].map(([x, y, d]) => `<polygon class="x43-ah" points="${d === 'd' ? `${x - 5},${y - 7} ${x + 5},${y - 7} ${x},${y}` : `${x - 7},${y - 5} ${x - 7},${y + 5} ${x},${y}`}"/>`).join('');
  LAYERS.forEach(([id, t, d, x, y]) => { s += `<g class="x43-ly ${id} ${on.includes(id) ? 'on' : ''}"><rect x="${XP.x + x - 22}" y="${XP.y + y}" width="214" height="52" rx="7"/><text class="x43-sh" x="${XP.x + x - 10}" y="${XP.y + y + 21}">${E(t)}</text><text class="x43-cm2" x="${XP.x + x - 10}" y="${XP.y + y + 41}">${E(d)}</text></g>`; });
  xp(api, s);
}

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
  s += `<circle cx="${f(bx)}" cy="${f(by)}" r="5" style="fill:#1a1d21;stroke:#9aa1a8;stroke-width:1.2"/><circle id="x43hdd" class="x43-led amb" cx="${f(hx)}" cy="${f(hy)}" r="2.6"/>`;
  for (let k = 0; k < 6; k++) s += I.line([2.4, 1.6 + k * .32, .7], [2.4, 1.6 + k * .32, 1.6], 'x43-vent');
  // USB-serial cable (black) and its moving bits
  s += `<polyline class="x43-cab" points="${I.pts(CABLE)}"/>`;
  for (let j = 0; j < 4; j++) s += `<circle id="x43d${j}" class="x43-dot" r="3.4" style="opacity:0"/>`;
  // board on standoffs
  s += cbox(6, 0, 0, 8.5, 6.5, .26, '#1f6b3a');
  s += cbox(8.0, .15, .26, 1.3, .85, .8, '#1c1c1e') + `<text class="x43-silk" ${xyT(8.9, 1.55, .3)}>J1 12V</text>`;
  // 6-pin header + housing
  s += cbox(6.45, 2.5, .26, .6, 1.25, .5, '#1c1c1e');
  for (let k = 0; k < 6; k++) { const [px, py] = P(6.75, 2.6 + k * .2, .78); s += `<circle cx="${f(px)}" cy="${f(py)}" r="1.6" style="fill:#d9b44a"/>`; }
  s += `<text class="x43-silk" ${xyT(6.6, 4.4, .3)}>UART</text>`;
  // MCU/ADC and passives
  s += I.ic(8.2, 2.7, 1.5, 1.5, '', {z: .26, pins: 5, quad: true, H: .35});
  s += I.smdR(8.3, 5, .26, '102', {along: 'x', L: 1.1, W: .55}) + I.smdR(8.3, 5.8, .26, '221', {along: 'x', L: 1.1, W: .55});
  s += I.mlcc(10.4, 1.1, .26, {L: .9, W: .5}) + I.mlcc(10.4, 5.9, .26, {L: .9, W: .5}) + I.mlcc(7, 5.6, .26, {L: .9, W: .5});
  // rails: traces from the IC to three test pads
  for (const r of ['P0V8', 'P3V3', 'P12V']) {
    const [x, y, z] = PADS[r];
    s += `<polyline class="x43-tr" points="${I.pts([[9.7, 3.4, .27], [10.6, y, .27], [x, y, .27]])}"/>`;
    const [cx, cy] = P(x, y, z);
    s += `<g class="x43-pad" data-r="${r}"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="9" ry="5.2" class="ring"/><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="5.6" ry="3.3" class="cu"/></g>`;
    s += `<text class="x43-silk" ${xyT(x + .9, y + .2, .3)}>${r}</text>`;
  }
  const [lx, ly] = P(7.2, 1, .27); s += `<circle id="x43pwr" cx="${f(lx)}" cy="${f(ly)}" r="3" class="x43-led on g"/>`;
  const [ax, ay] = P(7.2, 1.6, .27); s += `<circle id="x43act" cx="${f(ax)}" cy="${f(ay)}" r="3" class="x43-led"/>`;
  // readout tags above the pads
  for (const r of ['P0V8', 'P3V3', 'P12V']) { const [x, y] = P(...PADS[r]); s += `<g id="x43tag-${r}" class="x43-tag" style="opacity:0" transform="translate(${f(x + 4)},${f(y - 38)})"><line x1="-3" y1="37" x2="8" y2="7"/><rect x="0" y="-15" width="116" height="22" rx="4"/><text x="7" y="1"></text></g>`; }
  // labels
  const [pcx, pcy] = P(1.2, 2, 4.9), [bdx, bdy] = P(6.6, 0, .4);
  s += `<text class="nm" x="188" y="74">PC ของสถานี</text><text class="sb" x="188" y="90">รัน robot และ StationLib.py</text>`;
  s += `<text class="nm" x="${f(bdx + 30)}" y="${f(bdy - 26)}">บอร์ดที่ทดสอบ</text><text class="sb" x="${f(bdx + 30)}" y="${f(bdy - 10)}">รางไฟ P0V8 P3V3 P12V</text>`;
  s += `<text class="sb" x="200" y="156">สาย USB เป็น serial</text><text id="x43tty" class="x43-lb" x="200" y="174">/dev/ttyUSB0</text>`;
  // flat explainer + code panels
  s += `<g id="x43xp"></g>`;
  s += `<rect class="x43-pan" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="${ED.top + ED.n * ED.lh + 4}" rx="8"/><rect class="x43-bar" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="24" rx="8"/><text class="x43-ttl" id="x43edt" x="${ED.x + 12}" y="${ED.y + 17}">psu.robot</text>`;
  s += `<rect id="x43hl" class="x43-hl" x="${ED.x + 2}" width="${ED.w - 4}" y="0" height="0" style="opacity:0"/><g id="x43mk"></g>`;
  for (let r = 0; r < ED.n; r++) { const y = ED.y + ED.top + r * ED.lh; s += `<text class="x43-ln" id="x43n${r}" x="${ED.x + 24}" y="${y.toFixed(1)}" text-anchor="end"></text><text class="x43-cd" id="x43c${r}" x="${ED.x + 31}" y="${y.toFixed(1)}"></text>`; }
  s += `<rect id="x43car" class="x43-car" x="${ED.x + 36}" y="${ED.y + 21}" width="2" height="15" style="opacity:0"/>`;
  s += `<rect class="x43-pan" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.top + TM.n * TM.lh + 2}" rx="8"/><rect class="x43-bar" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="8"/><text class="x43-ttl" x="${TM.x + 12}" y="${TM.y + 16}">terminal บน PC ของสถานี</text>`;
  for (let i = 0; i < TM.n; i++) s += `<text class="x43-tl" id="x43t${i}" x="${TM.x + 12}" y="${(TM.y + TM.top + 12 + i * TM.lh).toFixed(1)}"></text>`;
  s += `<rect id="x43tc" class="x43-car" x="0" y="0" width="8" height="15"/>`;
  s += `<g id="x43pk0" class="x43-pk" style="opacity:0"><rect x="-30" y="-12" height="24" rx="5"/><text y="4.5" text-anchor="middle"></text></g>`;
  return s;
}
function xyT(x, y, z) { const [a, b] = I.P(x, y, z); return `x="${a.toFixed(1)}" y="${b.toFixed(1)}" text-anchor="middle"`; }

/* ---------- cards ---------- */
let cSec = 0;
function cardSec(api) {
  const [a, b, n] = SECS[cSec];
  const what = ['บรรทัด Library นำเข้าไลบรารี Python และส่งค่า port ให้มัน Suite Setup ทำครั้งเดียวก่อนทุกเทสต์ในไฟล์ (Test Setup ทำก่อนทุกเทสต์) และ Test Tags ติดป้ายให้ทุกเทสต์ (Robot 6.0 ขึ้นไป)',
    'เก็บค่าคงที่ที่หลายเทสต์ใช้ร่วมกัน เช่นเลขเครื่อง เกณฑ์ และรายการราง',
    'แต่ละเทสต์เริ่มด้วยชื่อที่ชิดซ้าย บรรทัดคำสั่งข้างใต้ต้องย่อหน้า ป้ายในวงเล็บเหลี่ยมเช่น [Tags] ตั้งค่าเฉพาะเทสต์นั้น',
    'คำสั่งที่เราสร้างเองจากคำสั่งอื่น [Arguments] บอกว่ารับค่าอะไรเข้า และ RETURN ส่งค่ากลับ'][cSec];
  api.cardA('สี่ส่วนของไฟล์', 'กดชื่อส่วนเพื่อดูในกรอบโค้ด', `<div class="defs">${SECS.map((s, k) => `<button data-s="${k}" aria-pressed="${k === cSec}">${s[2]}</button>`).join('')}</div>
   <p class="defnote"><b>*** ${n} ***</b> อยู่บรรทัด ${a + 1} ถึง ${b + 1} ${E(what)}</p>
   <p class="defnote">หัวส่วนไม่สนตัวพิมพ์เล็กใหญ่ Robot ยังมีส่วน <code>Comments</code> และ <code>Tasks</code> แต่งานทดสอบไม่ค่อยใช้ ส่วนที่ไม่ใช้ก็ไม่ต้องมี</p>`);
  api.A.onclick = e => { const b2 = e.target.closest('[data-s]'); if (!b2) return; cSec = +b2.dataset.s; cardSec(api); G.cu++; setLine(api, SECS[cSec][0], SECS[cSec][1]); xpSections(api, cSec); if (cSec === 0) { M.link = true; chipPC(api, 'Library ส่ง port=/dev/ttyUSB0 ให้ StationLib'); } };
}
let tok = '    ${v}=    Read Voltage    P12V';
function cardTok(api) {
  const cells = splitCells(tok), lead = cells[0] && /^\$\{.*\}=$/.test(cells[0]) ? 1 : 0, kw = cells[lead] || '', f = findKw(kw), ind = /^\s/.test(tok);
  api.cardA('Robot แยกช่องยังไง', 'แก้บรรทัดแล้วดูผล', `<div class="x43-in"><label>บรรทัดในเทสต์ (จุดสีเทาคือช่องว่าง)<input id="x43tok" value="${E(tok)}" autocomplete="off" spellcheck="false"></label></div>
   <div class="x43-vis">${E(tok).replace(/ /g, '<i>·</i>').replace(/\t/g, '<i>→</i>')}</div>
   <div class="defs" style="padding-top:0">${[['ถูก', '    ${v}=    Read Voltage    P12V'], ['เว้นช่องเดียว', '    ${v}=    Read Voltage P12V'], ['ไม่ย่อหน้า', '${v}=    Read Voltage    P12V'], ['ชื่อตัวเล็ก', '    ${v}=    read_voltage    P12V']].map(([t, v]) => `<button data-t="${E(v)}" aria-pressed="${v === tok}">${t}</button>`).join('')}</div>
   <p class="defnote">${!ind ? `${api.res('ชื่อเทสต์ใหม่', 'may')} บรรทัดนี้ชิดซ้าย Robot จึงอ่านว่าเป็นชื่อเทสต์ ไม่ใช่คำสั่งในเทสต์เดิม` : f ? `${api.res('เจอ keyword', 'ok')} ช่องคือ ${cells.map(c => `<code>${E(c)}</code>`).join(' ')} ชื่อ <code>${E(kw)}</code> ตรงกับ <b>${E(f.n)}</b> จาก${FROM[f.from]}${f.py ? ` ซึ่งคือเมธอด <code>${f.py}</code>` : ''}` : `${api.res('หาไม่เจอ', 'bad')} <code>No keyword with name '${E(kw)}' found.</code>`}</p>
   <p class="defnote">Robot เทียบชื่อ keyword โดยไม่สนตัวพิมพ์เล็กใหญ่ ช่องว่าง และขีดล่าง</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x43tok') return; tok = e.target.value; const pos = e.target.selectionStart; cardTok(api); const el = document.getElementById('x43tok'); el.focus(); el.setSelectionRange(pos, pos); showTok(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tok = b.dataset.t; cardTok(api); showTok(api); };
}
function showTok(api) { G.cu++; ED.alt = {[LN.read]: tok}; setLine(api, LN.read); marks(api, LN.read, 'gap'); xpCells(api, tok.trim() ? tok : ' '); }
let vSerial = 'SN-DEMO-042', vRails = 'P0V8    P3V3';
function cardVars(api) {
  const ser = vSerial.trim() || 'SN-DEMO-001', rails = splitCells(vRails);
  api.cardA('ค่าที่เทสต์เห็นจริง', 'แก้ค่าแล้วดูผล', `<div class="x43-in"><label>ส่งค่าตอนรันด้วย -v SERIAL:… (เว้นว่างได้)<input id="x43ser" value="${E(vSerial)}" autocomplete="off" spellcheck="false"></label></div>
   <pre class="x43-pre">$ robot -d results ${vSerial.trim() ? `-v SERIAL:${E(vSerial.trim())} ` : ''}psu.robot</pre>
   <p class="defnote">ในไฟล์เขียน <code>\${SERIAL}    SN-DEMO-001</code> ${vSerial.trim() ? 'แต่ -v ทับค่านี้' : 'และไม่ได้ส่ง -v'} Suite Setup จึง Log ว่า <b>เริ่มเครื่อง ${E(ser)}</b></p>
   <div class="x43-in"><label>@{RAILS} (คั่นด้วยช่องว่าง 2 ช่อง)<input id="x43rl" value="${E(vRails)}" autocomplete="off" spellcheck="false"></label></div>
   <p class="defnote">FOR วน <b>${rails.length}</b> รอบ: ${rails.map(r => `<code>Check Rail    ${E(r)}</code>`).join(' ') || '-'}${rails.some(r => / /.test(r)) ? '<br><b class="x43-hot">มีค่าที่มีช่องว่างช่องเดียวอยู่ข้างใน Robot นับเป็นค่าเดียว</b>' : ''}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x43ser' && id !== 'x43rl') return; if (id === 'x43ser') vSerial = e.target.value; else vRails = e.target.value; const pos = e.target.selectionStart; cardVars(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); xpVars(api, 0, vSerial.trim() || null); };
}
let cR = {rail: 'P3V3', v: 3.48, tol: 5};
function cardCheck(api) {
  const w = within(cR.rail, cR.v, cR.tol);
  api.cardA('Check Rail ตัดสินยังไง', 'เลือกราง แก้ค่าที่วัด และ TOL', `<div class="defs">${['P0V8', 'P3V3'].map(r => `<button data-r="${r}" aria-pressed="${r === cR.rail}">${r}</button>`).join('')}</div>
   <label class="sl">ค่าที่บอร์ดวัดได้ <input id="x43cv" type="range" min="${cR.rail === 'P0V8' ? .7 : 3.0}" max="${cR.rail === 'P0V8' ? .9 : 3.6}" step="${cR.rail === 'P0V8' ? .002 : .01}" value="${cR.v}"> <b>${pyNum(cR.v)} V</b></label>
   <label class="sl">\${TOL} <input id="x43ct" type="range" min="1" max="10" step="1" value="${cR.tol}"> <b>${cR.tol} %</b></label>
   <p class="defnote">Nominal Of ให้ <b>${pyNum(w.nom)}</b> V ช่วงที่ยอมได้คือ ${pyNum(w.nom)} ± ${(w.band).toFixed(3)} = <b>${w.lo.toFixed(3)} ถึง ${w.hi.toFixed(3)} V</b><br>|${pyNum(cR.v)} − ${pyNum(w.nom)}| = ${Math.abs(cR.v - w.nom).toFixed(3)} ${w.ok ? 'ไม่เกิน' : 'เกิน'} ${w.band.toFixed(3)} จึง ${api.res(w.ok ? 'PASS' : 'FAIL', w.ok ? 'ok' : 'bad')} ${w.ok ? '' : `<br><code>${E(w.msg)}</code>`}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; cR.rail = b.dataset.r; cR.v = MEAS[cR.rail]; cardCheck(api); padTag(api, cR.rail, `${cR.rail} = ${pyNum(cR.v)} V`, within(cR.rail, cR.v, cR.tol).ok ? '' : 'bad'); padOn(api, cR.rail); };
  api.A.oninput = e => { if (e.target.id === 'x43cv') cR.v = +e.target.value; else if (e.target.id === 'x43ct') cR.tol = +e.target.value; else return; const id = e.target.id; cardCheck(api); document.getElementById(id).focus(); padTag(api, cR.rail, `${cR.rail} = ${pyNum(cR.v)} V`, within(cR.rail, cR.v, cR.tol).ok ? '' : 'bad'); padOn(api, cR.rail); };
}
const CARDS = [cardSec, cardTok, cardVars, cardCheck];

/* ---------- a whole run of psu.robot (step 4 and the lab) ---------- */
function runPlan(o) {
  const ev = [], ser = (o.serial || '').trim(), rails = ['P0V8', 'P3V3'];
  let pass = 0, fail = 0;
  ev.push({k: 'cmd', t: `robot -d results ${ser ? `-v SERIAL:${ser} ` : ''}psu.robot`});
  ev.push({k: 'line', i: LN.setup, chip: `Suite Setup: Log เริ่มเครื่อง ${ser || 'SN-DEMO-001'}`});
  ev.push({k: 'line', i: LN.t1});
  if (!o.gap2) { ev.push({k: 'bad', i: LN.read, chip: "No keyword with name 'Read Voltage P12V' found."}); ev.push({k: 'out', l: ROW('Rail P12V Is 12 V', 'FAIL')}, {k: 'out', l: {t: "No keyword with name 'Read Voltage P12V' found.", c: 'bad'}}); fail++; }
  else {
    const v = o.p12, ok = 11.4 <= v && v <= 12.6;
    ev.push({k: 'meas', i: LN.read, r: 'P12V', v, c: ok ? '' : 'bad'});
    ev.push({k: 'line', i: LN.sbt, chip: `11.4 <= ${pyNum(v)} <= 12.6 ${ok ? 'เป็นจริง' : 'ไม่จริง'}`, c: ok ? '' : 'bad'});
    ev.push({k: 'out', l: ROW('Rail P12V Is 12 V', ok ? 'PASS' : 'FAIL')}); if (!ok) ev.push({k: 'out', l: {t: `'11.4 <= ${pyNum(v)} <= 12.6' should be true.`, c: 'bad'}});
    ok ? pass++ : fail++;
  }
  ev.push({k: 'line', i: LN.t2});
  let bad = null;
  for (const r of rails) {
    ev.push({k: 'line', i: LN.for, chip: `FOR รอบ ${r}`});
    ev.push({k: 'line', i: LN.kw, a: LN.kw, b: LN.vsbw});
    ev.push({k: 'line', i: LN.nomcall});
    ev.push({k: 'ret', i: r === 'P0V8' ? LN.r08 : LN.r33, back: LN.nomcall, v: nominalOf(r)});
    const v = o[r === 'P0V8' ? 'p0' : 'p3'], w = within(r, v, o.tol);
    ev.push({k: 'meas', i: LN.vsbw, r, v, c: w.ok ? '' : 'bad'});
    if (!w.ok) { bad = w; ev.push({k: 'line', i: LN.vsbw, chip: w.msg, c: 'bad'}); if (r === 'P0V8') ev.push({k: 'skipr', r: 'P3V3'}); break; }
  }
  ev.push({k: 'out', l: ROW('Each Rail Within Tolerance', bad ? 'FAIL' : 'PASS')}); if (bad) ev.push({k: 'out', l: {t: bad.msg, c: 'bad'}});
  bad ? fail++ : pass++;
  ev.push({k: 'line', i: LN.skip, chip: 'Skip: เทสต์นี้ถูกข้าม'});
  ev.push({k: 'out', l: ROW('Burn In 8 Hours', 'SKIP')});
  ev.push({k: 'out', l: {t: `3 tests, ${pass} passed, ${fail} failed, 1 skipped`, c: fail ? 'bad' : 'ok'}});
  return {ev, pass, fail};
}
async function playRun(api, o, fast = 1) {
  const plan = runPlan(o);
  for (const e of plan.ev) {
    if (e.k === 'cmd') { tSet(api, []); await tType(api, e.t); await zz(api, 300); }
    else if (e.k === 'line') { await goLine(api, e.a ?? e.i, e.b ?? e.i); if (e.chip) chipPC(api, e.chip, e.c); await zz(api, 650 * fast); }
    else if (e.k === 'bad') { await goLine(api, e.i); ED.alt = {[LN.read]: '    ${v}=    Read Voltage P12V'}; edR(api); marks(api, LN.read, 'gap'); chipPC(api, e.chip, 'bad'); await zz(api, 1400 * fast); }
    else if (e.k === 'meas') { await goLine(api, e.i); await measure(api, e.i, e.r, e.v, e.c, 1100 * fast); }
    else if (e.k === 'ret') { await goLine(api, e.i); chipPC(api, `RETURN ${e.v}`); await zz(api, 500 * fast); const ok = live(); await goLine(api, e.back); if (!ok()) throw 'cut'; }
    else if (e.k === 'skipr') { padTag(api, e.r, `${e.r} ไม่ได้ตรวจ`, 'dim'); chipBoard(api, 'FOR หยุดที่ fail แรก P3V3 ไม่ได้ตรวจ', 'may'); await zz(api, 1200 * fast); }
    else if (e.k === 'out') { tOut(api, e.l); await zz(api, 260); }
  }
  return plan;
}

/* ---------- what each teacher sentence shows ---------- */
const TERM0 = [{t: '$ ls', c: 'p'}, 'psu.robot  StationLib.py', {t: '$ head -3 psu.robot', c: 'p'}, FILE[0], FILE[1], FILE[2]];
const CUE = [
  [ // step 0: four sections
    async api => { xpSections(api); for (let i = 0; i <= FILE.length - ED.n; i += 1) { ED.first = i; ED.hi = [-1, -1]; edR(api); await zz(api, 90); } await zz(api, 300); for (let i = FILE.length - ED.n; i >= 0; i--) { ED.first = i; edR(api); await zz(api, 40); } },
    async api => { for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { await goLine(api, SECS[k][0]); xpSections(api, k); await zz(api, 520); } },
    async api => { xpSections(api, 0); await goLine(api, LN.lib); chipPC(api, 'Library: ไลบรารี Python + port=/dev/ttyUSB0'); const [x, y] = codePt(LN.lib), [ux, uy] = I.P(...USB); await fly(api, [[x, y], [x - 30, y], [ux + 40, uy - 50], [ux + 4, uy - 2]], 'port=/dev/ttyUSB0', '', 1700); M.link = true; },
    async api => { M.link = true; api.q('#x43tty').classList.add('on'); chipB(api, 196, 206, 'บน Linux มักขึ้นเป็น /dev/ttyUSB0 ชื่อจริงถามพี่'); await tType(api, 'ls /dev/ttyUSB*', ['/dev/ttyUSB0']); for (let k = 0; k < 6; k++) { api.q('#x43tty').classList.toggle('on'); await zz(api, 450); } api.q('#x43tty').classList.add('on'); },
    async api => { xpSections(api, 1); await goLine(api, SECS[1][0], SECS[1][1]); await zz(api, 2200); xpSections(api, 2); await goLine(api, SECS[2][0], SECS[2][0] + 4); await zz(api, 1200); await goLine(api, LN.t2, LN.t2 + 3); await zz(api, 1200); await goLine(api, LN.t3, LN.skip); },
    async api => { xpSections(api, 3); await goLine(api, SECS[3][0], SECS[3][0] + 4); await zz(api, 1400); await goLine(api, LN.call); chipPC(api, 'เทสต์เรียก Check Rail ที่เราเขียนเอง'); await zz(api, 1200); await goLine(api, LN.kw, LN.vsbw); },
    async api => { xpSections(api, 0); await goLine(api, LN.setup); chipPC(api, 'Suite Setup fail = ทุกเทสต์ fail โดยไม่ได้รัน', 'bad'); for (let k = 0; k < 6; k++) { api.q('#x43hl').classList.toggle('bad'); await zz(api, 420); } api.q('#x43hl').classList.remove('bad'); },
    async api => { api.chip(null); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { setLine(api, SECS[k][0]); xpSections(api, k); await zz(api, 380); } setLine(api, -1); xpSections(api); }
  ],
  [ // step 1: two spaces
    async api => { await goLine(api, LN.read); xpCells(api, FILE[LN.read]); marks(api, LN.read, 'cell'); chipPC(api, 'ช่องแรกคือชื่อ keyword ช่องต่อไปคืออาร์กิวเมนต์'); },
    async api => { for (let k = 0; k < 8; k++) { marks(api, LN.read, k % 2 ? '' : 'gap'); await zz(api, 380); } marks(api, LN.read, 'gap'); },
    async api => { marks(api, LN.read, 'cell'); chipPC(api, 'Read Voltage = ชื่อเดียว เว้นช่องเดียวในชื่อได้'); for (let k = 0; k < 6; k++) { api.qa('#x43xp .x43-cell.k').forEach(e => e.classList.toggle('on')); await zz(api, 400); } },
    async api => { marks(api, LN.read, ''); M.link = true; await measure(api, LN.read, 'P12V', MEAS.P12V, ''); chipPC(api, '${v} = 12.04 (ตัวอย่าง)'); },
    async api => { const bad = '    ${v}=    Read Voltage P12V'; ED.alt = {[LN.read]: bad}; setLine(api, LN.read); marks(api, LN.read, 'gap'); xpCells(api, bad); chipPC(api, 'เว้นช่องเดียว = ชื่อ Read Voltage P12V', 'bad'); await tType(api, 'robot -d results psu.robot', [ROW('Rail P12V Is 12 V', 'FAIL'), {t: "No keyword with name 'Read Voltage P12V' found.", c: 'bad'}]); },
    async api => { const noind = '${v}=    Read Voltage    P12V'; ED.alt = {[LN.read]: noind}; setLine(api, LN.read); marks(api, LN.read, ''); xpCells(api, FILE[LN.read]); chipPC(api, 'บรรทัดชิดซ้าย = ชื่อเทสต์ใหม่', 'may'); for (let k = 0; k < 6; k++) { ED.alt = {[LN.read]: k % 2 ? FILE[LN.read] : noind}; edR(api); await zz(api, 600); } ED.alt = {[LN.read]: noind}; edR(api); },
    async api => { ED.alt = {}; setLine(api, LN.read); xpCells(api, FILE[LN.read]); chipPC(api, 'เว้นอย่างน้อย 2 ช่อง และย่อหน้าบรรทัดในเทสต์'); for (let k = 0; k < 8; k++) { marks(api, LN.read, k % 2 ? 'cell' : 'gap'); await zz(api, 420); } }
  ],
  [ // step 2: variables
    async api => { xpVars(api); await goLine(api, SECS[1][0] + 1, SECS[1][1]); for (let k = 0; k < 4; k++) { xpVars(api, k); await zz(api, 520); } },
    async api => { xpVars(api, 0); await goLine(api, LN.serial); chipPC(api, '${SERIAL} = SN-DEMO-001 (ตัวอย่าง)'); await zz(api, 900); await goLine(api, LN.setup); },
    async api => { xpVars(api, 1); await goLine(api, LN.rails); chipPC(api, '@{RAILS} = รายการ P0V8 P3V3'); await zz(api, 900); await goLine(api, LN.for, LN.call); for (const r of ['P0V8', 'P3V3']) { const ok = live(); await measure(api, LN.call, r, MEAS[r], r === 'P3V3' ? 'bad' : ''); if (!ok()) throw 'cut'; } },
    async api => { xpVars(api, 2); await zz(api, 1700); xpVars(api, 3); chipPC(api, '%{HOME} อ่านค่ามาจากระบบ'); },
    async api => { xpVars(api, 0); await tType(api, 'robot -d results -v SERIAL:SN-DEMO-042 psu.robot'); const [tx, ty] = [TM.x + 300, TM.y + TM.top + (TL.length - 1) * TM.lh]; await goLine(api, LN.serial); const [x, y] = codePt(LN.serial); await fly(api, [[tx, ty], [tx, ty - 30], [x + 160, y + 10]], 'SERIAL:SN-DEMO-042', 'back', 1400); ED.alt = {[LN.serial]: '${SERIAL}    SN-DEMO-042    # ค่าจาก -v'}; edR(api); xpVars(api, 0, 'SN-DEMO-042'); },
    async api => { await goLine(api, LN.setup); chipPC(api, 'Log: เริ่มเครื่อง SN-DEMO-042'); for (let k = 0; k < 6; k++) { api.q('#x43hl').classList.toggle('ok'); await zz(api, 420); } api.q('#x43hl').classList.remove('ok'); },
    async api => { for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { xpVars(api, k, 'SN-DEMO-042'); await zz(api, 520); } }
  ],
  [ // step 3: a real run, keyword layers
    async api => { xpLayers(api, ['test']); tSet(api, []); await tType(api, 'robot -d results -v SERIAL:SN-DEMO-042 psu.robot'); await goLine(api, LN.t1, LN.sbt); await measure(api, LN.read, 'P12V', MEAS.P12V, ''); tOut(api, ROW('Rail P12V Is 12 V', 'PASS')); await goLine(api, LN.t2, LN.t2 + 3); chipPC(api, 'FOR วน @{RAILS} เรียก Check Rail ทีละราง'); },
    async api => { xpLayers(api, ['test', 'mine']); await goLine(api, LN.call); await zz(api, 700); await goLine(api, LN.kw, LN.vsbw); chipPC(api, 'Check Rail อยู่ในส่วน Keywords ของไฟล์เรา'); },
    async api => { xpLayers(api, ['mine']); await goLine(api, LN.nomcall); await zz(api, 500); await goLine(api, LN.nom, LN.r33); await zz(api, 500); await goLine(api, LN.if); chipPC(api, "IF $rail == 'P0V8' ก็ RETURN 0.8"); await zz(api, 700); await goLine(api, LN.r08); await zz(api, 600); await goLine(api, LN.r08 + 1); chipPC(api, 'ปิดบล็อก IF ด้วย END'); await zz(api, 700); await goLine(api, LN.nomcall); chipPC(api, '${nominal} = 0.8'); },
    async api => { xpLayers(api, ['mine', 'lib']); await goLine(api, LN.vsbw); chipPC(api, 'Voltage Should Be Within = voltage_should_be_within'); await zz(api, 900); await measure(api, LN.vsbw, 'P0V8', MEAS.P0V8, ''); },
    async api => { xpLayers(api, ['lib']); chipPC(api, 'P0V8 0.812 อยู่ใน 0.76 ถึง 0.84 ผ่าน'); await zz(api, 1500); await goLine(api, LN.nomcall); await goLine(api, LN.r33); await zz(api, 400); await goLine(api, LN.vsbw); await measure(api, LN.vsbw, 'P3V3', MEAS.P3V3, 'bad'); chipPC(api, 'P3V3 3.48 V out of 3.3 ±5.0%', 'bad'); tOut(api, ROW('Each Rail Within Tolerance', 'FAIL')); tOut(api, {t: 'P3V3 3.48 V out of 3.3 ±5.0%', c: 'bad'}); },
    async api => { xpLayers(api, ['bi']); await goLine(api, LN.t3, LN.skip); chipPC(api, 'Skip จาก BuiltIn: ข้ามเทสต์นี้'); await zz(api, 900); tOut(api, ROW('Burn In 8 Hours', 'SKIP')); await zz(api, 400); tOut(api, {t: '3 tests, 1 passed, 1 failed, 1 skipped', c: 'bad'}); },
    async api => { for (let r = 0; r < 3; r++) for (const k of [['bi'], ['lib'], ['mine']]) { xpLayers(api, k); await zz(api, 520); } xpLayers(api, ['bi', 'lib', 'mine']); }
  ],
  [ // lab
    async api => { xpLayers(api, ['test']); setLine(api, LN.t1, LN.sbt); },
    async api => { const bad = '    ${v}=    Read Voltage P12V'; ED.alt = {[LN.read]: bad}; setLine(api, LN.read); marks(api, LN.read, 'gap'); await zz(api, 2500); ED.alt = {}; marks(api, LN.read, ''); edR(api); },
    async api => { setLine(api, LN.vsbw); padOn(api, 'P3V3'); padTag(api, 'P3V3', 'P3V3 = 3.48 V', 'bad'); },
    async api => { setLine(api, LN.for, LN.for + 2); padTag(api, 'P3V3', 'P3V3 ไม่ได้ตรวจ', 'dim'); },
    async api => { padTag(api, 'P3V3', null); }
  ]
];

/* ---------- lab ---------- */
const LB = {gap2: true, p0: .812, p3: 3.48, p12: 12.04, tol: 5, serial: 'SN-DEMO-042', res: null};
function labCard(api) {
  const sl = (id, lab, min, max, step, v, u) => `<label class="sl">${lab} <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"> <b>${u}</b></label>`;
  api.cardA('ตั้งค่าก่อนรัน', 'ค่าที่บอร์ดวัดได้เป็นตัวอย่าง', `<div class="x43-row"><b>บรรทัด 15</b><div class="defs" style="padding:4px 0"><button data-g="1" aria-pressed="${LB.gap2}">Read Voltage␣␣P12V</button><button data-g="0" aria-pressed="${!LB.gap2}">Read Voltage␣P12V</button></div></div>
   ${sl('x43l12', 'บอร์ดวัด P12V', 11, 13, .02, LB.p12, pyNum(LB.p12) + ' V')}
   ${sl('x43l0', 'บอร์ดวัด P0V8', .7, .9, .002, LB.p0, pyNum(LB.p0) + ' V')}
   ${sl('x43l3', 'บอร์ดวัด P3V3', 3, 3.6, .01, LB.p3, pyNum(LB.p3) + ' V')}
   ${sl('x43lt', '${TOL}', 1, 10, 1, LB.tol, LB.tol + ' %')}
   <div class="x43-in"><label>-v SERIAL: (เว้นว่างได้)<input id="x43ls" value="${E(LB.serial)}" autocomplete="off" spellcheck="false"></label></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; LB.gap2 = b.dataset.g === '1'; LB.res = null; labCard(api); api.side(labSide(api)); };
  api.A.oninput = e => {
    const id = e.target.id, v = e.target.value, m = {x43l12: 'p12', x43l0: 'p0', x43l3: 'p3', x43lt: 'tol'}[id];
    if (m) LB[m] = +v; else if (id === 'x43ls') LB.serial = v; else return;
    LB.res = null; const pos = e.target.selectionStart; labCard(api); const el = document.getElementById(id); el.focus(); if (id === 'x43ls') el.setSelectionRange(pos, pos); api.side(labSide(api));
  };
}
function labSide(api) {
  const plan = runPlan(LB), w0 = within('P0V8', LB.p0, LB.tol), w3 = within('P3V3', LB.p3, LB.tol);
  let s = `<div class="blk stepc"><h3><i>&gt;</i>รัน psu.robot เอง</h3><p>ตั้งค่าในการ์ดด้านล่าง แล้วกด <b>รัน robot</b> ดูแถบสว่างในกรอบโค้ดวิ่งตามเทสต์ ค่าวิ่งไปที่บอร์ดแล้วกลับมา และผลขึ้นใน terminal</p></div>`;
  s += `<div class="blk"><div class="kv"><div>P0V8 ยอมได้</div><div>${w0.lo.toFixed(3)} ถึง ${w0.hi.toFixed(3)} V</div><div>P3V3 ยอมได้</div><div>${w3.lo.toFixed(3)} ถึง ${w3.hi.toFixed(3)} V</div><div>คาดว่าจะได้</div><div>${plan.pass} passed, ${plan.fail} failed, 1 skipped</div></div></div>`;
  if (LB.res) s += `<div class="blk"><div class="result"><b class="${LB.res.fail ? 'bad' : 'ok'}">3 tests, ${LB.res.pass} passed, ${LB.res.fail} failed, 1 skipped</b></div></div>`;
  s += `<div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>เว้นช่องเดียวระหว่าง keyword กับอาร์กิวเมนต์ Robot อ่านรวมเป็นชื่อเดียวแล้วหา keyword ไม่เจอ</li><li>ลืมย่อหน้าบรรทัดในเทสต์ Robot เข้าใจว่าเป็นชื่อเทสต์ใหม่</li></ul></div>`;
  return s;
}

const STEPS = [
  {t: 'ไฟล์ .robot มีสี่ส่วน',
    p: 'ไฟล์ Robot Framework แบ่งเป็นส่วน หัวของแต่ละส่วนมีดอกจันสามตัวทั้งหน้าและหลัง **Settings บอกว่าใช้ไลบรารีอะไร Variables เก็บค่าคงที่ Test Cases คือเทสต์ที่จะรัน และ Keywords คือคำสั่งที่เราสร้างเอง** ส่วนที่ไม่ใช้ก็ไม่ต้องมี',
    kv: [['หัวส่วน', '`*** Settings ***` ตัวพิมพ์เล็กใหญ่ไม่มีผล'], ['บรรทัด Library', 'นำเข้า `StationLib.py` และส่ง `port=/dev/ttyUSB0` ให้มัน'], ['Suite Setup', 'ทำครั้งเดียวก่อนทุกเทสต์ในไฟล์ ส่วน `Test Setup` ทำก่อนทุกเทสต์'], ['Test Tags', 'ติดป้ายให้ทุกเทสต์ในไฟล์ (Robot 6.0 ขึ้นไป)']],
    mis: ['`Suite Setup` fail ทำให้เทสต์ทุกตัวในไฟล์ fail ตามโดยไม่ได้รัน ให้ **อ่านข้อความของ setup ก่อน** แล้วค่อยไล่ดูทีละเทสต์'],
    q: {q: 'ค่าเกณฑ์และเลขเครื่องที่หลายเทสต์ใช้ร่วมกัน ควรเขียนไว้ในส่วนไหน', o: ['`*** Variables ***`', '`*** Keywords ***`', '`*** Test Cases ***`'], a: 0, w: 'ส่วน Variables เก็บค่าคงที่ เช่นเกณฑ์และเลขเครื่อง ทุกเทสต์ในไฟล์จึงเรียกใช้ได้'},
    say: ['ไฟล์ Robot Framework คือไฟล์ข้อความธรรมดาที่ลงท้ายด้วย .robot ข้างในเขียนเป็นแถวคำสั่งภาษาอังกฤษ คนที่ไม่เขียน Python จึงอ่านออกว่าเทสต์ทำอะไร',
      'ไฟล์นี้แบ่งเป็นสี่ส่วน และหัวของแต่ละส่วนมีดอกจันสามตัวทั้งหน้าและหลัง ดูบรรทัดที่สว่างขึ้นทีละหัวในกรอบโค้ดทางขวา',
      'ส่วนแรกคือ Settings ซึ่งบอกว่าไฟล์นี้ใช้ไลบรารีอะไร บรรทัด Library นำเข้าไลบรารี Python ชื่อ StationLib และส่งค่า port ให้มันด้วย',
      'ดูที่สายสีดำจาก PC ไปที่บอร์ด สายนี้คือสาย USB เป็น serial บน Linux มักขึ้นชื่อเป็น /dev/ttyUSB0 แต่ชื่อจริงบนสถานีให้ถามพี่ที่หน้างาน',
      'ส่วนที่สองคือ Variables ใช้เก็บค่าคงที่ เช่นเลขเครื่องและเกณฑ์ ส่วนที่สามคือ Test Cases ซึ่งเป็นรายการเทสต์ที่จะรันทีละชื่อ',
      'ส่วนสุดท้ายคือ Keywords ซึ่งเป็นคำสั่งที่เราสร้างเองจากคำสั่งอื่น เช่น Check Rail ที่เทสต์เรียกใช้',
      'ถ้า Suite Setup ใน Settings ล้มเหลว เทสต์ทุกตัวในไฟล์จะ fail ตามโดยไม่ได้รันเลย เราจึงต้องอ่านข้อความของ setup ก่อน',
      'จำไว้ว่าให้อ่านไฟล์จากบนลงล่างทีละส่วน และส่วนที่ไม่ใช้ก็ไม่ต้องมี'],
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB เป็น serial ปลายหัว USB เสียบคอมพิวเตอร์ ปลายหัวเสียบหกช่องเสียบบอร์ด บน Linux มักขึ้นชื่อเป็น /dev/ttyUSB0'}]},
  {t: 'ช่องว่างสองช่องคือตัวคั่น',
    p: 'แต่ละบรรทัดคือชื่อ keyword ตามด้วยอาร์กิวเมนต์ ซึ่งต้อง **คั่นด้วยช่องว่างสองช่องขึ้นไปหรือ tab** ช่องว่างช่องเดียวถือเป็นส่วนของชื่อ บรรทัดในเทสต์ต้องย่อหน้า ส่วนบรรทัดชิดซ้ายคือชื่อเทสต์หรือชื่อ keyword',
    kv: [['ตัวคั่น', 'ช่องว่าง 2 ช่องขึ้นไป หรือ tab'], ['ช่องว่างช่องเดียว', 'เป็นส่วนของชื่อ เช่น `Read Voltage`'], ['`${v}=`', 'เก็บค่าที่ keyword คืนกลับมาไว้ในตัวแปร'], ['บรรทัดชิดซ้าย', 'ชื่อเทสต์หรือชื่อ keyword ใหม่']],
    mis: ['เว้นช่องเดียวระหว่าง keyword กับอาร์กิวเมนต์ Robot **อ่านรวมเป็นชื่อเดียว** แล้วหา keyword ไม่เจอ', 'ลืมย่อหน้าบรรทัดในเทสต์ Robot เข้าใจว่าเป็นชื่อเทสต์ใหม่'],
    q: {q: 'เขียน `Read Voltage P12V` โดยเว้นช่องเดียวก่อน P12V จะเกิดอะไร', o: ['Robot อ่านรวมเป็นชื่อ keyword เดียวแล้วหาไม่เจอ', 'รันได้ปกติ', 'Robot เติมช่องว่างให้เอง'], a: 0, w: 'ช่องว่างช่องเดียวเป็นส่วนของชื่อ Robot จึงมองหา keyword ชื่อ Read Voltage P12V ซึ่งไม่มีอยู่'},
    say: ['Robot อ่านแต่ละบรรทัดเป็นช่อง ๆ ช่องแรกคือชื่อ keyword และช่องที่ตามมาคืออาร์กิวเมนต์ที่ส่งให้ keyword นั้น',
      'ดูกรอบประสีแดงในบรรทัดที่สว่าง ช่องว่างสองช่องขึ้นไปหรือ tab คือตัวคั่นระหว่างช่อง',
      'ส่วนช่องว่างช่องเดียวถือเป็นส่วนของชื่อ คำว่า Read Voltage จึงเป็นชื่อ keyword ชื่อเดียว ไม่ได้แยกเป็นสองคำ',
      'ช่อง ${v}= ด้านหน้าแปลว่าให้เก็บค่าที่ keyword คืนกลับมาไว้ในตัวแปร v ดูชื่อราง P12V ที่วิ่งไปที่บอร์ด แล้วค่า 12.04 โวลต์ก็วิ่งกลับมาเก็บในตัวแปรนี้',
      'ถ้าเราเว้นช่องเดียวระหว่าง Read Voltage กับ P12V Robot จะอ่านรวมเป็นชื่อเดียวว่า Read Voltage P12V แล้วฟ้องใน terminal ว่าหา keyword ชื่อนี้ไม่เจอ',
      'อีกเรื่องคือบรรทัดในเทสต์ต้องย่อหน้า เพราะบรรทัดที่ชิดซ้ายคือชื่อเทสต์หรือชื่อ keyword ถ้าลืมย่อหน้า Robot จะเข้าใจว่าเป็นเทสต์ใหม่',
      'จำไว้ว่าระหว่างช่องต้องเว้นอย่างน้อยสองช่องเสมอ และบรรทัดคำสั่งในเทสต์ต้องย่อหน้า']},
  {t: 'ตัวแปรสี่แบบ',
    p: 'เครื่องหมายหน้าวงเล็บปีกกาบอกชนิดของตัวแปร **`$` ค่าเดียว `@` รายการ `&` คู่ชื่อกับค่า และ `%` ตัวแปรของระบบ** เราส่งค่าใหม่ตอนรันได้ด้วย `-v` ซึ่งจะทับค่าที่เขียนในไฟล์',
    kv: [['`${SERIAL}`', 'ค่าเดียว เช่น SN-DEMO-001'], ['`@{RAILS}`', 'รายการ P0V8 P3V3 ใช้วนด้วย FOR'], ['`&{LIMIT}`', 'คู่ชื่อกับค่า เช่น min=3.1 max=3.5'], ['`%{HOME}`', 'ตัวแปรของระบบปฏิบัติการ']],
    q: {q: 'สั่ง `robot -v SERIAL:SN-DEMO-042 psu.robot` แล้ว `${SERIAL}` ในเทสต์มีค่าอะไร', o: ['SN-DEMO-042', 'SN-DEMO-001', 'สองค่าต่อกัน'], a: 0, w: '-v ส่งค่าใหม่ตอนรันและทับค่าที่เขียนไว้ในส่วน Variables'},
    say: ['ตัวแปรใน Robot เขียนเป็นเครื่องหมายหนึ่งตัว ตามด้วยชื่อในวงเล็บปีกกา และเครื่องหมายตัวหน้านี้บอกชนิดของตัวแปร',
      'เครื่องหมายดอลลาร์คือค่าเดียว เช่น SERIAL ที่เก็บเลขเครื่อง SN-DEMO-001 ซึ่งเป็นค่าตัวอย่าง',
      'เครื่องหมายแอทคือรายการ ดูที่ RAILS ซึ่งมีสองค่าคือ P0V8 กับ P3V3 พอเทสต์ใช้ FOR วนรายการนี้ ชื่อรางแต่ละตัวก็วิ่งไปที่บอร์ดทีละราง',
      'เครื่องหมายแอมเปอร์แซนด์คือคู่ชื่อกับค่า เช่น min เท่ากับ 3.1 และ max เท่ากับ 3.5 ส่วนเครื่องหมายเปอร์เซ็นต์คือตัวแปรของระบบ เช่น HOME',
      'เราส่งค่าใหม่ตอนรันได้ด้วย -v ดูคำสั่งใน terminal ที่ส่ง SERIAL เป็น SN-DEMO-042 ค่านี้วิ่งขึ้นไปทับค่าที่เขียนไว้ในไฟล์',
      'บรรทัด Suite Setup จึงบันทึกว่าเริ่มเครื่อง SN-DEMO-042 แทนค่าเดิม',
      'จำไว้ว่าดอลลาร์คือค่าเดียว แอทคือรายการ แอมเปอร์แซนด์คือคู่ชื่อกับค่า และ -v ตอนรันจะทับค่าในไฟล์']},
  {t: 'เทสต์เรียก keyword เป็นชั้น',
    p: 'keyword มาจากสามที่ คือ **BuiltIn ที่ติดมากับ Robot ไลบรารีที่บรรทัด Library นำเข้า และส่วน Keywords ในไฟล์** เทสต์เรียก keyword ต่อกันเป็นชั้น บล็อก `FOR` และ `IF` ต้องปิดด้วย `END` เสมอ',
    kv: [['ชื่อ keyword', 'ไม่สนตัวพิมพ์เล็กใหญ่ ช่องว่าง และขีดล่าง'], ['`RETURN`', 'ใช้ได้ตั้งแต่ Robot 5.0 ส่วน `[Return]` เลิกแนะนำตั้งแต่ 7.0'], ['`VAR`', 'สร้างตัวแปรในเทสต์ได้ตั้งแต่ Robot 7.0'], ['ป้ายในวงเล็บเหลี่ยม', '`[Documentation]` `[Tags]` `[Setup]` `[Teardown]` (รันแม้ fail) `[Template]` `[Arguments]`']],
    mis: ['ใช้ `Force Tags` ตามไฟล์เก่า ตอนนี้ให้ใช้ `Test Tags` แทน'],
    q: {q: 'บรรทัด `Voltage Should Be Within` ในไฟล์ .robot ไปเรียกอะไร', o: ['เมธอด `voltage_should_be_within` ในไลบรารี Python', 'keyword ใน BuiltIn', 'เทสต์ที่ชื่อเหมือนกัน'], a: 0, w: 'Robot ไม่สนตัวพิมพ์เล็กใหญ่ ช่องว่าง และขีดล่าง ชื่อนี้จึงตรงกับเมธอด voltage_should_be_within ของ StationLib'},
    say: ['ตอนนี้มาดูตอนรันจริง เทสต์แรกอ่านราง P12V ได้ 12.04 โวลต์และผ่าน จากนั้นเทสต์ Each Rail Within Tolerance ใช้ FOR วนรายการ RAILS แล้วเรียก Check Rail ทีละราง',
      'Check Rail ไม่ได้มาจากที่อื่น มันคือ keyword ที่เราเขียนเองในส่วน Keywords ด้านล่างของไฟล์ ดูแถบสว่างที่กระโดดลงไปหามัน',
      'ข้างใน Check Rail เรียก Nominal Of ซึ่งใช้ IF ดูชื่อราง ถ้าเป็น P0V8 ก็คืนค่า 0.8 ถ้าไม่ใช่ก็คืนค่า 3.3 และบล็อก IF ต้องปิดด้วย END เสมอ',
      'บรรทัดสุดท้ายเรียก Voltage Should Be Within ซึ่งมาจากไลบรารี Python ชื่อนี้ตรงกับเมธอด voltage_should_be_within เพราะ Robot ไม่สนตัวพิมพ์เล็กใหญ่ ช่องว่าง และขีดล่าง',
      'ราง P0V8 อ่านได้ 0.812 โวลต์ ซึ่งอยู่ในช่วง 0.8 บวกลบห้าเปอร์เซ็นต์จึงผ่าน แต่ราง P3V3 อ่านได้ 3.48 โวลต์ ซึ่งเกินช่วง 3.3 บวกลบห้าเปอร์เซ็นต์ เทสต์นี้จึง fail',
      'เทสต์ Burn In 8 Hours มีป้าย slow และเรียก Skip ไว้ ผลสุดท้ายจึงเป็นสามเทสต์ ผ่านหนึ่ง ไม่ผ่านหนึ่ง และข้ามหนึ่ง',
      'จำไว้ว่า keyword มาจากสามที่ คือ BuiltIn ไลบรารีที่นำเข้า และส่วน Keywords ในไฟล์ของเราเอง']}
];

TDX.add({
  id: 'b4-3',
  title: 'อ่านไฟล์ Robot Framework',
  sub: 'เทสต์บนสถานีหลายที่เขียนเป็นไฟล์ .robot ถ้า **อ่านออกว่าแต่ละบรรทัดทำอะไรและค่าไหนวิ่งไปที่บอร์ด** เราจะรู้ว่าเทสต์ fail เพราะบอร์ดหรือเพราะไฟล์เขียนผิด',
  cap: 'ไฟล์ psu.robot และผลรันมาจากหน้า 3 ของเล่ม ค่าที่บอร์ดวัดได้ เลขเครื่อง และชื่อพอร์ตเป็นตัวอย่าง',
  alt: 'PC ของสถานีต่อสาย USB เป็น serial ไปที่บอร์ดที่มีรางไฟสามราง ทางขวาคือกรอบโค้ด psu.robot และ terminal',
  view: [1040, 610],
  css: `
#scene .x43-pan{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .x43-bar{fill:#2a3238}
#scene .x43-ttl{font:600 12.5px var(--mono);fill:#a9b8c6!important}
#scene .x43-ln{font:500 12px var(--mono);fill:#66737f!important}
#scene .x43-cd{font:500 13px var(--mono);fill:#dfe6ee!important;white-space:pre}
#scene .x43-cd .h{fill:#f4c64e;font-weight:700}#scene .x43-cd .v{fill:#9cc3ff}#scene .x43-cd .c{fill:#8fd6a4}
#scene .x43-cd .b{fill:#d6a8ff}#scene .x43-cd .k{fill:#ff9fb2;font-weight:700}#scene .x43-cd .n{fill:#ffffff;font-weight:700}#scene .x43-cd .s{fill:#7fd3ff}
#scene .x43-cd.alt{fill:#ffd2d2!important}
#scene .x43-hl{fill:#f4c64e;fill-opacity:.17;stroke:#f4c64e;stroke-width:1.2;transition:y .12s,height .12s}
#scene .x43-hl.bad{fill:#ff6b6b;stroke:#ff6b6b}#scene .x43-hl.ok{fill:#5fe08f;stroke:#5fe08f}
#scene .x43-mk{fill:none;stroke-width:1.6;stroke-dasharray:4 3}#scene .x43-mk.gap{stroke:#ff8a8a;fill:#ff6b6b;fill-opacity:.18}#scene .x43-mk.cell{stroke:#7fd3ff}
#scene .x43-car{fill:#e8ecef}
#scene .x43-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x43-tl.p{fill:#9fe3b5!important}#scene .x43-tl.ok{fill:#7ee0a0!important}#scene .x43-tl.bad{fill:#ff8a8a!important}#scene .x43-tl.dim{fill:#9aa6b2!important}
#scene .x43-cab{fill:none;stroke:#141414;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
#scene .x43-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x43-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}
#scene .x43-tr{fill:none;stroke:#d8b45a;stroke-width:2.2;opacity:.85}
#scene .x43-pad .ring{fill:#c9a23a;stroke:#6b5310;stroke-width:1}#scene .x43-pad .cu{fill:#e7c766}
#scene .x43-pad.on .ring{stroke:var(--y);stroke-width:3}
#scene .x43-silk{font:600 10.5px var(--mono);fill:#f2f2f2!important}
#scene .x43-vent{stroke:#1a1d21;stroke-width:2}
#scene .x43-led{fill:#3a3f45;stroke:#111;stroke-width:.6}#scene .x43-led.on{fill:#ffd23a}#scene .x43-led.on.g{fill:#36d46f}#scene .x43-led.amb.on{fill:#f39a1e}
#scene .x43-lb{font:600 12px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x43-lb.on{fill:var(--blue)}
#scene .x43-tag rect{fill:var(--pan);stroke:var(--g);stroke-width:1.6}#scene .x43-tag text{font:700 12.5px var(--mono);fill:var(--g)}#scene .x43-tag line{stroke:var(--g);stroke-width:1.4}
#scene .x43-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x43-tag.bad text{fill:var(--r)}#scene .x43-tag.bad line{stroke:var(--r)}
#scene .x43-tag.dim rect{stroke:var(--line)}#scene .x43-tag.dim text{fill:var(--ink2)}#scene .x43-tag.dim line{stroke:var(--line)}
#scene .x43-tag{transition:opacity .25s}
#scene .x43-pk rect{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x43-pk text{font:700 12.5px var(--mono);fill:#3a2900}
#scene .x43-pk.back rect{fill:#d9f5e3;stroke:#1d9a57}#scene .x43-pk.back text{fill:#0d5a30}
#scene .x43-pk.bad rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x43-pk.bad text{fill:#a11d1d}
#scene .x43-xh{font:600 13px var(--sans);fill:var(--ink)}
#scene .x43-sh{font:700 13px var(--mono);fill:var(--ink)}#scene .x43-sd{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .x43-sd.bad{fill:var(--r);font-family:var(--mono)}
#scene .x43-sc rect,#scene .x43-vr rect,#scene .x43-ly rect{fill:var(--soft);stroke:var(--line);stroke-width:1.3;transition:fill .2s}
#scene .x43-sc.s0 .x43-sh{fill:var(--blue)}#scene .x43-sc.s1 .x43-sh{fill:#7b5cd6}#scene .x43-sc.s2 .x43-sh{fill:var(--g)}#scene .x43-sc.s3 .x43-sh{fill:var(--yink)}
#scene .x43-sc.on rect,#scene .x43-vr.on rect,#scene .x43-ly.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}
#scene .x43-cell rect{fill:var(--soft);stroke:var(--line);stroke-width:1.4}#scene .x43-cell .x43-cm{font:600 13px var(--mono);fill:var(--ink)}
#scene .x43-cell.v rect{stroke:#4a78d8}#scene .x43-cell.k rect{stroke:var(--g)}#scene .x43-cell.a rect{stroke:var(--y)}#scene .x43-cell.bad rect{stroke:var(--r);fill:var(--rsoft)}
#scene .x43-cell.on rect{fill:var(--ysoft);stroke-width:2.6}
#scene .x43-vn{font:700 13px var(--mono);fill:var(--blue)}#scene .x43-vn.val{fill:var(--ink)}
#scene .x43-cm2{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x43-ar{stroke:var(--ink2);stroke-width:1.6;fill:none}#scene .x43-ah{fill:var(--ink2)}
.x43-in{padding:10px 16px 4px}.x43-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x43-in input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x43-vis{margin:4px 16px 8px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 14px var(--mono);white-space:pre;overflow-x:auto}
.x43-vis i{color:var(--r);font-style:normal;font-weight:700}
.x43-pre{margin:6px 16px 6px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px/1.5 var(--mono);white-space:pre-wrap;color:var(--ink)}
.x43-row{padding:8px 16px 0}.x43-row>b{font:500 13.5px var(--sans);color:var(--ink2)}
.x43-hot{color:var(--r)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: STEPS,
  draw(api) { I = api.iso(28, 112, 130); return drawScene(); },
  init(api) { ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; edR(api); },
  before(api, k) {
    G.ep++; G.cu++; nLog = 0; M.link = k === 0 ? false : true;
    api.chip(null); ED.alt = {}; ED.first = 0; ED.hi = [-1, -1]; marks(api, -1);
    ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); padOn(api, ''); api.q('#x43tty')?.classList.remove('on');
    api.qa('#x43hl').forEach(e => e.classList.remove('bad', 'ok'));
    api.q('#x43pk0').style.opacity = 0;
    api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', 'ตัวอย่าง', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด PLAY'));
    if (k === 0) { tSet(api, TERM0); xpSections(api); setLine(api, -1); }
    if (k === 1) { tSet(api, TERM0); xpCells(api, FILE[LN.read]); setLine(api, LN.read); }
    if (k === 2) { tSet(api, TERM0); xpVars(api); setLine(api, SECS[1][0], SECS[1][1]); }
    if (k === 3) { tSet(api, [{t: '$ robot -d results -v SERIAL:SN-DEMO-042 psu.robot', c: 'p'}, ROW('Rail P12V Is 12 V', 'PASS'), ROW('Each Rail Within Tolerance', 'FAIL'), {t: 'P3V3 3.48 V out of 3.3 ±5.0%', c: 'bad'}, ROW('Burn In 8 Hours', 'SKIP'), {t: '3 tests, 1 passed, 1 failed, 1 skipped', c: 'bad'}]); xpLayers(api); setLine(api, LN.t2, LN.t2 + 3); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) { await ambient(api); M.link = false; frame(api, 0); },
  cue(api, k, i) { const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api)); },
  lab: {
    name: 'รัน psu.robot', run: 'รัน robot',
    say: ['ห้องนี้ให้ลองรันไฟล์ psu.robot เอง โดยเปลี่ยนค่าในการ์ดด้านล่างทีละอย่าง แล้วกดปุ่มรัน robot',
      'ลองเลือกแบบเว้นช่องเดียวในบรรทัด Read Voltage แล้วดูว่า Robot ฟ้องว่าหา keyword ไม่เจอ',
      'ลองเลื่อนค่าที่บอร์ดวัดได้ของราง P3V3 หรือแก้ค่า TOL แล้วดูว่าเทสต์ผ่านหรือไม่ผ่านตรงไหน',
      'ถ้าทำให้ราง P0V8 ไม่ผ่าน ให้สังเกตว่า FOR หยุดที่รางแรกที่ fail และราง P3V3 ไม่ได้ถูกตรวจเลย',
      'สุดท้ายให้ดูบรรทัดสรุปใน terminal ว่ามีกี่เทสต์ที่ผ่าน ไม่ผ่าน และถูกข้าม'],
    photos: [{f: 'uart_cable.jpg', t: 'ค่าที่วิ่งไปกลับระหว่าง PC กับบอร์ดในห้องนี้วิ่งผ่านสายแบบนี้ ปลายหกช่องเสียบที่หัว UART ของบอร์ด'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; nLog = 0; LB.res = null; M.link = true;
      api.chip(null); ED.alt = {}; ED.first = 0; marks(api, -1); setLine(api, LN.t1, LN.sbt);
      ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); padOn(api, '');
      tSet(api, TERM0); xpLayers(api);
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด รัน robot'));
      labCard(api); api.side(labSide(api));
      quiet((async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })());
    },
    async go(api) {
      G.ep++; G.cu++; nLog = 0; M.link = true;
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับบอร์ด', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กำลังรัน'));
      ['P0V8', 'P3V3', 'P12V'].forEach(r => padTag(api, r, null)); ED.alt = {}; marks(api, -1);
      const amb = (async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })();
      quiet(amb);
      const plan = await playRun(api, {...LB}, .8);
      LB.res = plan; api.side(labSide(api));
      chipPC(api, `3 tests, ${plan.pass} passed, ${plan.fail} failed, 1 skipped`, plan.fail ? 'bad' : '');
    }
  }
});
}
