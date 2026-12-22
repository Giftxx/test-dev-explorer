/* สรุป Linux หน้างาน · หน้า 20 Python: venv, subprocess และ exit code
   Facts: TestBench/handbook/summary4/p20_pyrun.py (from handbook-linux/src/L9.py 9.1-9.3).
   Real computation: requirements line check (== pinned or not), pip freeze diff between two stations, which interpreter
   finds `serial`, what subprocess.run gives back for each parameter left out (None / bytes / hang / TimeoutExpired /
   CalledProcessError), what a shell does with a `;` in a joined string, ERROR / FAIL / PASS with the real log text
   ("TIMEOUT after %ss: %s", "rc=%d err=%s"), and an exit-code decoder (128 + N in bash, -N in Python). */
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

/* ---------- files shown in the editor (from the page) ---------- */
const FILES = {
  req: ['# เวอร์ชันตัวอย่าง', 'pyserial==3.5', 'pexpect==4.9.0', 'paramiko==3.4.0'],
  py: [
    'import subprocess',
    '',
    'r = subprocess.run(',
    '    ["sudo", "lspci", "-vv", "-s", "01:00.0"],',
    '    capture_output=True, text=True, timeout=30)',
    'print(r.returncode)        # 0 = คำสั่งจบปกติ',
    'print(r.stdout[:200])      # เป็น str เพราะ text=True',
    'print(r.stderr.strip())    # error แยกจาก stdout',
    '',
    'def run_step(cmd):',
    '    try:',
    '        r = subprocess.run(cmd, capture_output=True,',
    '                           text=True, timeout=30)',
    '    except subprocess.TimeoutExpired as e:',
    '        # e.stdout เป็น bytes เสมอ',
    '        part = (e.stdout or b"").decode(errors="replace")',
    '        log.error("TIMEOUT after %ss: %s",',
    '                  e.timeout, part[-300:])',
    '        return "ERROR"',
    '    if r.returncode != 0:',
    '        log.error("rc=%d err=%s",',
    '                  r.returncode, r.stderr.strip())',
    '        return "ERROR"'
  ]
};
const NAMES = {req: 'requirements.txt บน tester-07', py: 'pcie_step.py'};
const PY = {imp: 0, run: 2, args: 3, opts: 4, prc: 5, pout: 6, perr: 7, def: 9, try: 10, run2: 11, run2b: 12, exc: 13, cmt: 14, part: 15, log1: 16, ret1: 18, ifrc: 19, log2: 20, ret2: 22};

/* ---------- layout ---------- */
let I;
const ED = {x: 502, y: 8, w: 532, max: 18, n: 18, lh: 18.4, top: 34, first: 0, hi: [-1, -1], alt: {}, f: 'py'};
const TM = {x: 502, w: 532, max: 22, n: 10, lh: 18.6, top: 30, y: 384};
const cur = () => FILES[ED.f];
const lineY = i => ED.y + ED.top + 12 + (i - ED.first) * ED.lh;
const codePt = i => [ED.x - 6, Math.max(ED.y + 30, Math.min(ED.y + ED.top + ED.n * ED.lh - 6, lineY(i) - 4))];
const T3 = [0, 0], T7 = [5.6, -1.4];
const NET = [[1.2, 4.1, .9], [1.2, 4.6, .02], [6.8, 4.6, .02], [6.8, 3.2, .02], [6.8, 2.7, .9]];
const CORR = 245;
const PAR = {x: 10, y: 254, w: 168, h: 180}, CHD = {x: 306, y: 254, w: 184, h: 180};
const PIPE = {args: 282, rc: 320, out: 350, err: 380};
const P3 = a => a.map(p => I.P(...p));
const cardPt = () => I.P(8.0, .6, 2.2);
const toPar = i => { const [x, y] = codePt(i); return [[x, y], [498, y], [498, CORR], [94, CORR], [94, PAR.y + 6]]; };
const toChd = () => [[PAR.x + PAR.w, PIPE.args], [CHD.x, PIPE.args]];
const pipeBack = k => [[CHD.x, PIPE[k]], [PAR.x + PAR.w, PIPE[k]]];
const toCard = () => [[CHD.x + 92, CHD.y], cardPt()];

function layout(api, n) {
  ED.n = n;
  const eh = ED.top + ED.n * ED.lh + 6;
  api.q('#x320edp').setAttribute('height', eh.toFixed(1));
  TM.y = ED.y + eh + 8; TM.n = Math.min(TM.max, Math.floor((604 - TM.y - TM.top) / TM.lh));
  api.q('#x320tmp').setAttribute('y', TM.y.toFixed(1)); api.q('#x320tmp').setAttribute('height', (604 - TM.y).toFixed(1));
  api.q('#x320tmb').setAttribute('y', TM.y.toFixed(1)); api.q('#x320tmt').setAttribute('y', (TM.y + 16).toFixed(1));
  for (let i = 0; i < TM.max; i++) { const e = api.q('#x320t' + i); e.setAttribute('y', (TM.y + TM.top + 12 + i * TM.lh).toFixed(1)); e.style.display = i < TM.n ? '' : 'none'; }
  for (let r = 0; r < ED.max; r++) { api.q('#x320c' + r).style.display = r < ED.n ? '' : 'none'; api.q('#x320n' + r).style.display = r < ED.n ? '' : 'none'; }
  TL = TL.slice(-TM.n); tR(api); edR(api);
}

/* ---------- editor ---------- */
function hlPy(line) {
  const re = /(#.*$|b?"[^"]*"|(?<=def )\w+|\b(?:import|def|try|except|as|return|if|True|False|None)\b|\b(?:print|subprocess|log)\b|\b\d+(?:\.\d+)?\b)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(line))) {
    out += E(line.slice(last, m.index));
    const t = m[0], c = t[0] === '#' ? 'c' : /^b?"/.test(t) ? 'str' : /^\d/.test(t) ? 'num' : /^(print|subprocess|log)$/.test(t) ? 'v' : /^(import|def|try|except|as|return|if|True|False|None)$/.test(t) ? 'k' : 'fn';
    out += `<tspan class="${c}">${E(t)}</tspan>`; last = m.index + t.length;
  }
  return out + E(line.slice(last));
}
function hlReq(line) {
  if (/^#/.test(line)) return `<tspan class="c">${E(line)}</tspan>`;
  const m = /^([A-Za-z0-9_.-]+)\s*(==|>=)?\s*(.*)$/.exec(line); if (!m) return E(line);
  return `<tspan class="n">${E(m[1])}</tspan>` + (m[2] ? `<tspan class="k">${E(m[2])}</tspan><tspan class="num">${E(m[3])}</tspan>` : '');
}
function edR(api) {
  for (let r = 0; r < ED.max; r++) {
    const i = ED.first + r, t = api.q('#x320c' + r), n = api.q('#x320n' + r); if (!t) return;
    const F = cur(), s = r < ED.n && i < F.length ? (ED.alt[i] ?? F[i]) : '';
    t.innerHTML = ED.f === 'py' ? hlPy(s) : hlReq(s); n.textContent = r < ED.n && i < F.length ? i + 1 : '';
    t.setAttribute('class', 'x320-cd' + (i >= ED.hi[0] && i <= ED.hi[1] ? ' on' : '') + (ED.alt[i] != null ? ' alt' : ''));
  }
  const h = api.q('#x320hl'), a = Math.max(ED.hi[0], ED.first), b = Math.min(ED.hi[1], ED.first + ED.n - 1);
  if (ED.hi[0] < 0 || b < a) { h.style.opacity = 0; return; }
  h.style.opacity = 1; h.setAttribute('y', (lineY(a) - 13.5).toFixed(1)); h.setAttribute('height', ((b - a + 1) * ED.lh).toFixed(1));
}
const fitFirst = (a, b) => Math.max(0, Math.min(cur().length - ED.n, b - a + 1 > ED.n - 2 ? a - 1 : Math.min(a - 1, Math.max(ED.first, b + 2 - ED.n))));
async function goLine(api, a, b = a) {
  const want = a < ED.first + (ED.n > 8 ? 1 : 0) || b > ED.first + ED.n - (ED.n > 8 ? 2 : 1) ? fitFirst(a, b) : ED.first;
  ED.hi = [a, b];
  while (ED.first !== want) { ED.first += Math.sign(want - ED.first); edR(api); await zz(api, 28); }
  edR(api);
}
function setLine(api, a, b = a) { ED.hi = [a, b]; if (a >= 0 && (a < ED.first || b > ED.first + ED.n - 1)) ED.first = fitFirst(a, b); edR(api); }
async function openFile(api, f, n) {
  if (ED.f !== f) { ED.f = f; ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; }
  const t = api.q('#x320edt'); t.textContent = NAMES[f];
  layout(api, n ?? (f === 'req' ? 6 : 18));
  t.classList.add('on'); await zz(api, 300); t.classList.remove('on');
}

/* ---------- terminal ---------- */
let TL = [], tTok = 0;
function tR(api) {
  for (let i = 0; i < TM.max; i++) { const e = api.q('#x320t' + i); if (!e) return; const l = i < TM.n ? TL[i] : null; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x320-tl ' + (l?.c || '')); }
  const c = api.q('#x320tc'), k = Math.max(0, TL.length - 1);
  c.setAttribute('y', (TM.y + TM.top + k * TM.lh).toFixed(1)); c.setAttribute('x', (TM.x + 12 + Math.min(62, (TL[k]?.t.length || 0)) * 7.8).toFixed(1));
}
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tR(api); }
const push = l => { TL.push(typeof l === 'string' ? {t: l} : l); while (TL.length > TM.n) TL.shift(); };
async function tType(api, cmd, out = [], pr = '$ ') {
  const tok = ++tTok; push({t: pr, c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = pr + cmd.slice(0, k); tR(api); await api.sleep(24); }
  if (tok !== tTok) return; TL[TL.length - 1].t = pr + cmd; tR(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; push(l); tR(api); }
}
function tOut(api, l) { push(l); tR(api); }

/* ---------- moving things ---------- */
const M = {link: false, ph: 0, blink: 0, spin: false, rot: 0};
function frame(api, dt) {
  M.ph += dt * .0005; M.blink += dt;
  const S = P3(NET);
  for (let j = 0; j < 4; j++) {
    const e = api.q('#x320d' + j); if (!e) continue;
    if (!M.link) { e.style.opacity = 0; continue; }
    const back = j % 2 === 1, t = ((M.ph + j / 4) % 1);
    api.at(e, ptAt(S, back ? 1 - t : t)); e.style.opacity = 1; e.setAttribute('class', 'x320-dot ' + (back ? 'g' : 'y'));
  }
  api.q('#x320hdd3')?.setAttribute('class', 'x320-led amb ' + (Math.floor(M.blink / 700) % 3 === 0 ? 'on' : ''));
  api.q('#x320hdd7')?.setAttribute('class', 'x320-led amb ' + (Math.floor(M.blink / (M.spin ? 180 : 610)) % 2 === 0 ? 'on' : ''));
  const c = api.q('#x320tc'); if (c) c.style.opacity = Math.floor(M.blink / 520) % 2 ? 0 : 1;
  const sp = api.q('#x320spin');
  if (sp) { if (M.spin) M.rot = (M.rot + dt * .36) % 360; sp.style.opacity = M.spin ? 1 : 0; sp.setAttribute('transform', `translate(${CHD.x + CHD.w - 24},${CHD.y + 92}) rotate(${M.rot.toFixed(0)})`); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
const ambientForever = api => quiet((async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })());
function pk(api, t, c) { const g = api.q('#x320pk'); g.querySelector('text').textContent = t; g.setAttribute('class', 'x320-pk ' + (c || '')); const w = Math.min(300, t.length * 7.4 + 16); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
async function fly(api, pts, t, c, ms = 1100) {
  const ok = live(), g = pk(api, t, c);
  await api.along(g, pts, ms, true); if (!ok()) { g.style.opacity = 0; throw 'cut'; }
  g.style.opacity = 0;
}
const chipB = (api, x, y, t, c) => { api.chip(x, y, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); if (w && x + w > 494) ch.setAttribute('transform', `translate(${Math.max(4, 494 - w).toFixed(1)},${(y - 14).toFixed(1)})`); };
const chipT = (api, t, c) => chipB(api, 250, 24, t, c);
let nLog = 0;
const lg = (api, a, b, v, c) => api.log([++nLog, a, b, `<code class="${c || ''}">${E(v)}</code>`]);
function tag(api, k, txt, c) { const g = api.q('#x320tag' + k); if (!g) return; if (txt == null) { g.style.opacity = 0; return; } const t = g.querySelector('text'); t.textContent = txt; const w = txt.length * 7.6 + 16; g.querySelector('rect').setAttribute('width', w); g.setAttribute('class', 'x320-tag ' + (c || '')); g.style.opacity = 1; }

/* ---------- scene ---------- */
function tower(x0, y0, k) {
  const {cbox, P, pts} = I, f = v => v.toFixed(1), Y = y0 + 4.1, X = x0 + 2.4;
  const fy = (x1, x2, z1, z2, st) => `<polygon points="${pts([[x1, Y, z1], [x2, Y, z1], [x2, Y, z2], [x1, Y, z2]])}" style="${st}"/>`;
  let s = cbox(x0, y0, 0, 2.4, 4.1, 4.6, '#3a3f47');
  s += fy(x0 + .2, x0 + 2.2, .3, 4.3, 'fill:#2c3036;stroke:#1a1d21;stroke-width:1');
  for (let j = 0; j < 2; j++) s += fy(x0 + .4, x0 + 2.0, 3.9 - j * .5, 3.55 - j * .5, 'fill:#23272c;stroke:#555c64;stroke-width:.8');
  s += fy(x0 + .45, x0 + .95, 2.7, 2.95, 'fill:#0d0f11;stroke:#b8bec4;stroke-width:1') + fy(x0 + 1.1, x0 + 1.6, 2.7, 2.95, 'fill:#0d0f11;stroke:#b8bec4;stroke-width:1');
  const [bx, by] = P(x0 + 1.2, Y, 2.1), [hx, hy] = P(x0 + 1.75, Y, 2.1);
  s += `<circle cx="${f(bx)}" cy="${f(by)}" r="4.5" style="fill:#1a1d21;stroke:#9aa1a8;stroke-width:1.2"/><circle id="x320hdd${k}" class="x320-led amb" cx="${f(hx)}" cy="${f(hy)}" r="2.4"/>`;
  for (let j = 0; j < 5; j++) s += `<line x1="${f(P(x0 + .5 + j * .32, Y, .6)[0])}" y1="${f(P(x0 + .5 + j * .32, Y, .6)[1])}" x2="${f(P(x0 + .5 + j * .32, Y, 1.4)[0])}" y2="${f(P(x0 + .5 + j * .32, Y, 1.4)[1])}" class="x320-vent"/>`;
  return s;
}
function drawScene() {
  const {cbox, P, pts} = I, f = v => v.toFixed(1);
  let s = I.grid(-2, 11, -4, 7);
  s += tower(...T3, 3) + tower(...T7, 7);
  // tester-07 side window with the PCIe card at 01:00.0
  const X = T7[0] + 2.4, fx = (y1, y2, z1, z2, st, id = '') => `<polygon ${id} points="${pts([[X, y1, z1], [X, y2, z1], [X, y2, z2], [X, y1, z2]])}" style="${st}"/>`;
  s += fx(-1.1, 2.4, .7, 4.1, 'fill:#15191d;stroke:#5c656e;stroke-width:1.2');
  s += fx(-.9, 2.2, 1.42, 1.58, 'fill:#0b0c0d');
  s += fx(-.6, 1.85, 1.6, 2.85, 'fill:#1f6b3a;stroke:#0f3d20;stroke-width:1', 'id="x320card"');
  s += fx(-.3, 1.5, 1.5, 1.66, 'fill:#d9b44a');
  s += fx(.1, .9, 1.95, 2.5, 'fill:#202124;stroke:#000;stroke-width:.6');
  s += fx(1.25, 1.55, 2.2, 2.4, 'fill:#c3c7cd') + fx(-.4, -.1, 2.4, 2.6, 'fill:#c3c7cd');
  s += fx(1.9, 2.05, 1.35, 3.05, 'fill:#b8bec4;stroke:#7d848b;stroke-width:.6');
  const [lx, ly] = P(X, .55, 3.25); s += `<text class="x320-silk" x="${f(lx)}" y="${f(ly)}" text-anchor="middle">01:00.0</text>`;
  // LAN cable between the stations
  s += `<polyline class="x320-cab" points="${pts(NET)}"/>`;
  for (let j = 0; j < 4; j++) s += `<circle id="x320d${j}" class="x320-dot" r="3.4" style="opacity:0"/>`;
  // labels
  s += `<text class="nm" x="14" y="206">tester-03</text><text class="sb" x="14" y="222">สถานีอีกเครื่อง</text>`;
  s += `<text class="nm" x="322" y="112">tester-07</text><text class="sb" x="322" y="128">เครื่องที่รันสคริปต์</text><text class="sb" x="322" y="146">การ์ด PCIe ที่ 01:00.0</text>`;
  const [cx, cy] = P(4.2, 4.6, 0); s += `<text class="x320-lb" x="${f(cx + 8)}" y="${f(cy + 16)}">LAN ใช้ ssh</text>`;
  // tags over the towers (pip freeze)
  const tg = (k, x, y) => `<g id="x320tag${k}" class="x320-tag" style="opacity:0" transform="translate(${x},${y})"><rect x="0" y="-15" width="140" height="22" rx="4"/><text x="8" y="1"></text></g>`;
  s += tg(3, 40, 26) + tg(7, 214, 72);
  // flat lower-left: lane + explainer
  s += `<g id="x320ln"></g><g id="x320xp"></g>`;
  // editor
  s += `<rect id="x320edp" class="x320-pan" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="370" rx="8"/><rect class="x320-bar" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="24" rx="8"/><text class="x320-ttl" id="x320edt" x="${ED.x + 12}" y="${ED.y + 17}"></text>`;
  s += `<rect id="x320hl" class="x320-hl" x="${ED.x + 2}" width="${ED.w - 4}" y="0" height="0" style="opacity:0"/>`;
  for (let r = 0; r < ED.max; r++) { const y = ED.y + ED.top + 12 + r * ED.lh; s += `<text class="x320-ln" id="x320n${r}" x="${ED.x + 24}" y="${y.toFixed(1)}" text-anchor="end"></text><text class="x320-cd" id="x320c${r}" x="${ED.x + 31}" y="${y.toFixed(1)}"></text>`; }
  // terminal
  s += `<rect id="x320tmp" class="x320-pan" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="220" rx="8"/><rect id="x320tmb" class="x320-bar" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="8"/><text id="x320tmt" class="x320-ttl" x="${TM.x + 12}" y="${TM.y + 16}">terminal บน tester-07  (tdev@tester-07:/opt/station)</text>`;
  for (let i = 0; i < TM.max; i++) s += `<text class="x320-tl" id="x320t${i}" x="${TM.x + 12}" y="0"></text>`;
  s += `<rect id="x320tc" class="x320-car" x="0" y="0" width="8" height="15"/>`;
  s += `<g id="x320pk" class="x320-pk" style="opacity:0"><rect x="-30" y="-12" height="24" rx="5"/><text y="4.5" text-anchor="middle"></text></g>`;
  return s;
}

/* ---------- middle-left lane ---------- */
let LANE = '';
function laneVenv(api, o = {}) {
  LANE = 'venv'; M.spin = false;
  const bx = (x, w, hot, ttl, path, sub, foot, fc, k) => `<g class="x320-bx ${hot ? 'on' : ''}"><rect x="${x}" y="${PAR.y}" width="${w}" height="${PAR.h}" rx="8"/>
    <text class="x320-bt" x="${x + 12}" y="${PAR.y + 22}">${ttl}</text><text class="x320-mo" x="${x + 12}" y="${PAR.y + 42}">${path}</text><text class="x320-sd" x="${x + 12}" y="${PAR.y + 62}">${sub}</text>
    <text class="x320-sd ${fc}" x="${x + 12}" y="${PAR.y + 170}">${foot}</text><text id="x320vs${k}" class="x320-mo ${o['c' + k] || ''}" x="${x + 12}" y="${PAR.y + 150}">${E(o['s' + k] || '')}</text></g>`;
  let s = bx(10, 232, o.hot === 'sys', 'Python ของระบบ', '/usr/bin/python3', 'ระบบใช้เอง apt อัปเดต', 'pip install ตรงนี้ = ห้าม', 'bad', 0);
  s += `<text class="x320-sd" x="22" y="${PAR.y + 96}">ไลบรารีของสถานี: ไม่มี</text>`;
  s += bx(258, 232, o.hot === 'venv', 'venv ของสถานี', '/opt/station/venv/bin/python', 'ไลบรารีตาม requirements.txt', 'ทุกสถานีสร้างจากไฟล์เดียวกัน', 'ok', 1);
  ['pyserial 3.5', 'pexpect 4.9.0', 'paramiko 3.4.0'].forEach((t, k) => { const y = PAR.y + 70 + k * 23, on = (o.inst ?? 3) > k; s += `<g class="x320-lib ${on ? 'on' : ''}" id="x320lib${k}"><rect x="270" y="${y}" width="128" height="20" rx="10"/><text x="282" y="${y + 14}">${t}</text></g>`; });
  api.q('#x320ln').innerHTML = s;
}
function laneProc(api, o = {}) {
  LANE = 'proc';
  const sl = o.slots || ['r.returncode', 'r.stdout', 'r.stderr'];
  let s = `<g class="x320-bx on"><rect x="${PAR.x}" y="${PAR.y}" width="${PAR.w}" height="${PAR.h}" rx="8"/><text class="x320-bt" x="${PAR.x + 10}" y="${PAR.y + 20}">${E(o.par || 'python ของ venv')}</text><text class="x320-sd" x="${PAR.x + 10}" y="${PAR.y + 38}">${E(o.parSub || 'ตัวแม่ คือสคริปต์ของเรา')}</text>`;
  sl.forEach((n, k) => { if (!n) return; const y = PAR.y + 60 + k * 30; s += `<text class="x320-sl" x="${PAR.x + 10}" y="${y}">${E(n)}</text><text id="x320v${k}" class="x320-mo" x="${PAR.x + 10}" y="${y + 15}">–</text>`; });
  s += `<text id="x320res" class="x320-res" x="${PAR.x + 10}" y="${PAR.y + 166}"></text></g>`;
  s += `<g class="x320-bx ch"><rect x="${CHD.x}" y="${CHD.y}" width="${CHD.w}" height="${CHD.h}" rx="8"/><text class="x320-bt" x="${CHD.x + 10}" y="${CHD.y + 20}">ตัวลูก</text>`;
  (o.cmd || ['sudo lspci -vv', '-s 01:00.0']).forEach((c, k) => { s += `<text class="x320-mo" x="${CHD.x + 10}" y="${CHD.y + 42 + k * 16}">${E(c)}</text>`; });
  s += `<text id="x320cs" class="x320-cs" x="${CHD.x + 10}" y="${CHD.y + 98}">รอเริ่ม</text><text id="x320cx" class="x320-sd" x="${CHD.x + 10}" y="${CHD.y + 122}"></text><text id="x320cy" class="x320-sd" x="${CHD.x + 10}" y="${CHD.y + 142}"></text>`;
  s += `<g id="x320spin" style="opacity:0">${Array.from({length: 8}, (_, j) => `<circle cx="${(Math.cos(j * Math.PI / 4) * 9).toFixed(1)}" cy="${(Math.sin(j * Math.PI / 4) * 9).toFixed(1)}" r="${(1.2 + j * .28).toFixed(1)}"/>`).join('')}</g>`;
  s += `<text class="x320-sd" x="${CHD.x + 10}" y="${CHD.y + 168}">${E(o.dev ?? 'อ่านการ์ด 01:00.0 ในเครื่อง')}</text></g>`;
  if (o.dev !== '') s += `<path class="x320-dev" d="M${toCard()[0].join(',')} L${toCard()[1].map(v => v.toFixed(1)).join(',')}"/>`;
  // pipes
  const pipe = (y, t, dir) => { const a = PAR.x + PAR.w + 4, b = CHD.x - 4; return `<path class="x320-pp" d="M${a},${y} L${b},${y}"/><polygon class="x320-ah" points="${dir > 0 ? `${b - 7},${y - 5} ${b - 7},${y + 5} ${b},${y}` : `${a + 7},${y - 5} ${a + 7},${y + 5} ${a},${y}`}"/><text class="x320-pl" x="${(a + b) / 2}" y="${y - 6}" text-anchor="middle">${t}</text>`; };
  s += pipe(PIPE.args, o.argsLbl || 'args (list)', 1) + pipe(PIPE.rc, o.rcLbl || 'returncode', -1);
  if (sl[1]) s += pipe(PIPE.out, o.outLbl || 'stdout', -1); if (sl[2]) s += pipe(PIPE.err, 'stderr', -1);
  if (o.lim !== null || o.timer) s += `<rect class="x320-tb" x="186" y="402" width="112" height="10" rx="5"/><rect id="x320tf" class="x320-tf" x="186" y="402" width="0" height="10" rx="5"/><text id="x320tt" class="x320-pl" x="242" y="428" text-anchor="middle"></text>`;
  api.q('#x320ln').innerHTML = s;
  timerSet(api, 0, o.lim === undefined ? 30 : o.lim);
}
const slot = (api, k, t, c) => { const e = api.q('#x320v' + k); if (!e) return; e.textContent = t; e.setAttribute('class', 'x320-mo ' + (c || '')); };
const cst = (api, t, c, x = '', y = '') => { const e = api.q('#x320cs'); if (!e) return; e.textContent = t; e.setAttribute('class', 'x320-cs ' + (c || '')); api.q('#x320cx').textContent = x; api.q('#x320cy').textContent = y; M.spin = c === 'run'; };
const resT = (api, t, c) => { const e = api.q('#x320res'); if (e) { e.textContent = t; e.setAttribute('class', 'x320-res ' + (c || '')); } };
function timerSet(api, t, lim) {
  const f = api.q('#x320tf'), tt = api.q('#x320tt'); if (!f) return;
  const w = lim ? Math.min(1, t / lim) * 112 : ((t % 30) / 30) * 112;
  f.setAttribute('width', w.toFixed(1)); f.setAttribute('class', 'x320-tf ' + (lim && t >= lim ? 'bad' : !lim && t > 0 ? 'inf' : ''));
  tt.textContent = lim ? `${Math.round(t)} / ${lim} วินาที` : `${Math.round(t)} วินาที`;
}
async function timerRun(api, a, b, lim, ms) { const ok = live(); await api.tween(ms, (e, k) => { if (ok()) timerSet(api, a + (b - a) * k, lim); }); if (!ok()) throw 'cut'; }

/* ---------- lower-left explainer ---------- */
const XP = {x: 10, y: 446, w: 482};
function xp(api, html) { api.q('#x320xp').innerHTML = html; }
const head = t => `<text class="x320-xh" x="${XP.x}" y="${XP.y + 14}">${t}</text>`;
// requirements lines: pinned or not
const reqKind = l => /^[A-Za-z0-9_.-]+==\S+$/.test(l.trim()) ? 'pin' : /^[A-Za-z0-9_.-]+\s*>=/.test(l.trim()) ? 'ge' : /^[A-Za-z0-9_.-]+$/.test(l.trim()) ? 'bare' : 'other';
const REQV = {pin: ['ล็อกรุ่นแล้ว ทุกเครื่องได้รุ่นเดียวกัน', 'ok'], ge: ['วันที่ลงใหม่จะได้รุ่นล่าสุด', 'bad'], bare: ['วันที่ลงใหม่จะได้รุ่นล่าสุด', 'bad'], other: ['', '']};
const FRZ3 = {pyserial: '3.5', pexpect: '4.9.0', paramiko: '3.4.0'};
function freezeDiff(a, b) { const out = []; for (const k of Object.keys(a)) if (a[k] !== b[k]) { out.push('< ' + k + '==' + a[k]); out.push('> ' + k + '==' + b[k]); } return out; }
function xpReq(api, lines, f7, hot = -1) {
  let s = head('requirements.txt ต้องเป็น ชื่อ==เวอร์ชัน ทุกบรรทัด');
  lines.forEach((l, k) => { const y = XP.y + 26 + k * 28, v = REQV[reqKind(l)]; s += `<g class="x320-rq ${k === hot ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="236" height="24" rx="4"/><text class="x320-mo" x="${XP.x + 8}" y="${y + 16}">${E(l)}</text></g><text class="x320-v ${v[1]}" x="${XP.x + 236}" y="${y + 16}" text-anchor="end">${v[1] === 'ok' ? 'ล็อก' : 'ไม่ล็อก'}</text>`; });
  const d = freezeDiff(FRZ3, f7);
  s += `<g class="x320-fz"><rect x="${XP.x + 250}" y="${XP.y + 26}" width="232" height="108" rx="6"/><text class="x320-sl" x="${XP.x + 260}" y="${XP.y + 44}">pip freeze  tester-03  tester-07</text>`;
  Object.keys(FRZ3).forEach((k, j) => { const y = XP.y + 66 + j * 22, bad = FRZ3[k] !== f7[k]; s += `<text class="x320-mo" x="${XP.x + 260}" y="${y}">${k}</text><text class="x320-mo" x="${XP.x + 352}" y="${y}">${FRZ3[k]}</text><text class="x320-mo ${bad ? 'bad' : 'ok'}" x="${XP.x + 418}" y="${y}">${f7[k]}</text>`; });
  s += `</g><text class="x320-sd ${d.length ? 'bad' : 'ok'}" x="${XP.x + 250}" y="${XP.y + 152}">${d.length ? 'diff เจอ ' + d.length / 2 + ' ตัวที่ต่าง ลงใหม่ตาม requirements.txt' : 'diff ไม่มีบรรทัดไหนต่าง สองเครื่องเหมือนกัน'}</text>`;
  xp(api, s);
}
const PRM = [['capture_output=True', 'output พ่นออกจอ r.stdout เป็น None'], ['text=True', 'ได้ bytes ต้อง .decode() เอง'], ['timeout=30', 'คำสั่งค้าง สคริปต์ค้างตาม'], ['check=True', 'ต้องเช็ก r.returncode เอง'], ['args เป็น list', 'shell=True ต้องระวังช่องว่างและอักขระพิเศษ']];
function xpParams(api, on = -1) {
  let s = head('ลืมใส่แต่ละอย่างแล้วเกิดอะไร');
  PRM.forEach(([a, b], k) => { const y = XP.y + 24 + k * 26; s += `<g class="x320-rq ${k === on ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="${XP.w}" height="22" rx="4"/><text class="x320-mo b" x="${XP.x + 8}" y="${y + 16}">${a}</text><text class="x320-sd" x="${XP.x + 176}" y="${y + 16}">${b}</text></g>`; });
  xp(api, s);
}
function xpShell(api, val, shell) {
  let s = head('ค่าจากไฟล์หรือจากคนสแกน ไปต่อเป็นคำสั่ง');
  const cmds = shell ? ('ping ' + val).split(';').map(x => x.trim()).filter(Boolean) : null;
  s += `<g class="x320-rq ${shell ? '' : 'on'}"><rect x="${XP.x}" y="${XP.y + 24}" width="${XP.w}" height="56" rx="5"/><text class="x320-mo b" x="${XP.x + 8}" y="${XP.y + 42}">["ping", ${E(JSON.stringify(val))}]</text><text class="x320-sd" x="${XP.x + 8}" y="${XP.y + 66}">list: ping ได้อาร์กิวเมนต์เดียวทั้งก้อน ไม่มีคำสั่งที่สอง</text></g>`;
  s += `<g class="x320-rq ${shell ? 'on bad' : ''}"><rect x="${XP.x}" y="${XP.y + 88}" width="${XP.w}" height="62" rx="5"/><text class="x320-mo b" x="${XP.x + 8}" y="${XP.y + 106}">f"ping {val}", shell=True</text><text class="x320-sd ${shell && cmds.length > 1 ? 'bad' : ''}" x="${XP.x + 8}" y="${XP.y + 130}">${shell ? `shell แยกเป็น ${cmds.length} คำสั่ง: ${E(cmds.join('  |  '))}` : 'shell อ่านทั้งบรรทัดเอง ถ้ามี ; จะรันคำสั่งที่สองต่อทันที'}</text></g>`;
  xp(api, s);
}
function xpTree(api, on = '') {
  let s = head('แยก ERROR ออกจาก FAIL');
  const B = [['ERROR', 'timeout หรือ rc ≠ 0', 'วัดไม่ได้', 'amb'], ['FAIL', 'วัดได้ ไม่ผ่านเกณฑ์', 'บอร์ดไม่ผ่าน', 'bad'], ['PASS', 'วัดได้ ผ่านเกณฑ์', 'ไปขั้นถัดไป', 'ok']];
  s += `<rect class="x320-root" x="${XP.x + 166}" y="${XP.y + 20}" width="150" height="24" rx="6"/><text class="x320-mo b" x="${XP.x + 241}" y="${XP.y + 37}" text-anchor="middle">subprocess.run</text>`;
  B.forEach(([r, why, d, c], k) => { const x = XP.x + k * 164, hot = on === r; s += `<g class="x320-br ${c} ${hot ? 'on' : ''}"><path d="M${XP.x + 241},${XP.y + 44} C${XP.x + 241},${XP.y + 56} ${x + 75},${XP.y + 50} ${x + 75},${XP.y + 66}"/><text class="x320-sd" x="${x + 75}" y="${XP.y + 80}" text-anchor="middle">${why}</text><rect x="${x}" y="${XP.y + 86}" width="150" height="42" rx="8"/><text class="x320-rt" x="${x + 75}" y="${XP.y + 104}" text-anchor="middle">${r}</text><text class="x320-sd" x="${x + 75}" y="${XP.y + 121}" text-anchor="middle">${d}</text></g>`; });
  s += `<text class="x320-sd bad" x="${XP.x}" y="${XP.y + 148}">ERROR ห้ามบันทึกเป็นบอร์ด FAIL ต้องหาเหตุก่อน</text>`;
  xp(api, s);
}
const CODES = [['0', 'จบปกติ'], ['1', 'error ทั่วไป หรือโปรแกรมรายงาน FAIL'], ['2', 'ใช้คำสั่งผิดรูป'], ['124', 'timeout หยุดเพราะเกินเวลา'], ['126', 'เจอไฟล์แต่รันไม่ได้'], ['127', 'หาคำสั่งไม่เจอ'], ['130', '128 + 2 SIGINT (Ctrl-C)'], ['137', '128 + 9 SIGKILL'], ['143', '128 + 15 SIGTERM']];
function xpCodes(api, on = []) {
  let s = head('exit code บอกว่าคำสั่งจบยังไง');
  CODES.forEach(([c, d], k) => { const col = k < 5 ? 0 : 1, row = k < 5 ? k : k - 5, x = XP.x + col * 270, y = XP.y + 22 + row * 26; s += `<g class="x320-rq ${on.includes(c) ? 'on' : ''}"><rect x="${x}" y="${y}" width="${col ? 212 : 264}" height="22" rx="4"/><text class="x320-mo b" x="${x + 8}" y="${y + 16}">${c}</text><text class="x320-sd" x="${x + 46}" y="${y + 16}">${d}</text></g>`; });
  s += `<text class="x320-sd bad" x="${XP.x + 270}" y="${XP.y + 138}">126 และ 127 คือปัญหาสถานี</text><text class="x320-sd bad" x="${XP.x + 270}" y="${XP.y + 154}">ห้ามบันทึกเป็นบอร์ด FAIL</text>`;
  xp(api, s);
}

/* ---------- real rules ---------- */
const SIG = {2: 'SIGINT', 9: 'SIGKILL', 15: 'SIGTERM'};
function decode(n) {
  if (n < 0) { const s = -n; return {kind: 'py', sig: s, name: SIG[s] || `signal ${s}`, bash: 128 + s, text: `Python เห็น ${n} คือตายด้วย ${SIG[s] || 'signal ' + s} ถ้าผ่าน shell จะเห็น ${128 + s}`}; }
  const row = CODES.find(c => +c[0] === n);
  if (n > 128 && n <= 192) { const s = n - 128; return {kind: 'sig', sig: s, name: SIG[s] || `signal ${s}`, py: -s, text: `${n} = 128 + ${s} ตายด้วย ${SIG[s] || 'signal ' + s} ถ้า Python เรียกตรงจะเห็น ${-s}`}; }
  return {kind: 'code', text: row ? row[1] : 'ไม่อยู่ในตารางของเล่ม ให้อ่าน output และ log'};
}
// what subprocess.run gives for one scenario
function runOut(o) {
  // o: {cap, txt, to, chk, sc: 'ok'|'hang'|'rc1'|'term'|'kill', lim}
  const lim = o.to ? (o.lim || 30) : null;
  if (o.sc === 'hang') {
    if (!lim) return {hang: true, cls: 'ค้าง', note: 'ไม่มี timeout คำสั่งค้าง สคริปต์ค้างตาม'};
    return {exc: 'TimeoutExpired', est: o.cap ? 'bytes' : 'None', log: `TIMEOUT after ${lim}s: ${o.cap ? '(output ที่ได้มาบางส่วน)' : ''}`, cls: 'ERROR'};
  }
  const rc = {ok: 0, rc1: 1, term: -15, kill: -9}[o.sc];
  const out = o.cap ? (o.txt ? "str '01:00.0 …'" : "bytes b'01:00.0 …'") : 'None';
  const err = o.cap ? (o.txt ? "str ''" : "bytes b''") : 'None';
  if (o.chk && rc !== 0) return {rc, out, err, exc: 'CalledProcessError', cls: 'ERROR', log: ''};
  if (rc !== 0) {
    if (!o.cap) return {rc, out, err, exc: "AttributeError: 'NoneType' object has no attribute 'strip'", cls: 'ERROR', log: ''};
    return {rc, out, err, cls: 'ERROR', log: `rc=${rc} err=${o.txt ? '(ข้อความ stderr)' : "b'(ข้อความ stderr)'"}`};
  }
  return {rc, out, err, cls: o.pass === false ? 'FAIL' : 'PASS', log: ''};
}

/* ---------- cards ---------- */
let RQ = {pyserial: '==', pexpect: '==', paramiko: '=='}, P7 = '3.5.1', interp = 'venv';
const reqLines = () => [['pyserial', '3.5'], ['pexpect', '4.9.0'], ['paramiko', '3.4.0']].map(([n, v]) => RQ[n] === '==' ? `${n}==${v}` : RQ[n] === '>=' ? `${n}>=${v}` : n);
function cardReq(api) {
  const L = reqLines(), f7 = {...FRZ3, paramiko: P7}, d = freezeDiff(FRZ3, f7);
  const b = (k, v, t, cur) => `<button data-${k}="${v}" aria-pressed="${cur === v}">${t}</button>`;
  api.cardA('requirements.txt กับ pip freeze', 'ลองเปลี่ยนวิธีเขียนแต่ละบรรทัด', `${['pyserial', 'pexpect', 'paramiko'].map(n => `<div class="x320-row"><b>${n}</b><div class="defs" style="padding:4px 0">${b('r', n + '|==', 'ชื่อ==เวอร์ชัน', n + '|' + RQ[n])}${b('r', n + '|>=', 'ชื่อ>=เวอร์ชัน', n + '|' + RQ[n])}${b('r', n + '|', 'ชื่ออย่างเดียว', n + '|' + RQ[n])}</div></div>`).join('')}
   <pre class="x320-pre">${L.map(l => E(l) + '   ' + (reqKind(l) === 'pin' ? '# ล็อกแล้ว' : '# วันที่ลงใหม่ได้รุ่นล่าสุด')).join('\n')}</pre>
   <div class="x320-row"><b>paramiko บน tester-07</b><div class="defs" style="padding:4px 0">${b('p', '3.4.0', '3.4.0 ตามไฟล์', P7)}${b('p', '3.5.1', '3.5.1 มีคนอัปเกรด', P7)}</div></div>
   <pre class="x320-pre">$ diff &lt;(ssh tester-03 /opt/station/venv/bin/pip freeze) \\
&gt;      &lt;(venv/bin/pip freeze)
${d.length ? E(d.join('\n')) : '(ไม่มีบรรทัดไหนต่าง)'}</pre>
   <div class="x320-row"><b>รัน import serial ด้วย</b><div class="defs" style="padding:4px 0">${b('i', 'venv', 'venv/bin/python', interp)}${b('i', 'sys', '/usr/bin/python3', interp)}</div></div>
   <p class="defnote">${interp === 'venv' ? 'venv มี pyserial ตาม requirements.txt import ผ่าน' : `<b class="x320-hot">ModuleNotFoundError: No module named 'serial'</b> เพราะไลบรารีอยู่ใน venv ไม่ได้อยู่ใน Python ของระบบ ให้ดู shebang และ ExecStart`}</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-r],[data-p],[data-i]'); if (!x) return; if (x.dataset.r != null) { const [n, v] = x.dataset.r.split('|'); RQ[n] = v; } else if (x.dataset.p) P7 = x.dataset.p; else interp = x.dataset.i; cardReq(api); xpReq(api, reqLines(), {...FRZ3, paramiko: P7}); ED.alt = {}; reqLines().forEach((l, k) => { if (l !== FILES.req[k + 1]) ED.alt[k + 1] = l; }); edR(api); tag(api, 7, 'paramiko==' + P7, P7 === '3.4.0' ? '' : 'bad'); laneVenv(api, {hot: interp, s0: interp === 'sys' ? "ModuleNotFoundError: 'serial'" : '', c0: 'bad', s1: interp === 'venv' ? 'import serial ผ่าน' : '', c1: 'ok'}); };
}
let SB = {cap: true, txt: true, to: true, chk: false, sc: 'ok', val: '10.0.7.12', shell: false};
function cardSub(api) {
  const r = runOut({...SB, pass: true});
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(SB[k]) === String(v)}">${t}</button>`;
  const call = `subprocess.run(["sudo", "lspci", "-vv", "-s", "01:00.0"]${SB.cap ? ', capture_output=True' : ''}${SB.txt ? ', text=True' : ''}${SB.to ? ', timeout=30' : ''}${SB.chk ? ', check=True' : ''})`;
  const res = r.hang ? 'คำสั่งค้าง สคริปต์ค้างตาม ไม่มีอะไรกลับมา' : r.exc === 'TimeoutExpired' ? `เกิน 30 วินาที Python kill ตัวลูกแล้วโยน TimeoutExpired (e.stdout เป็น ${r.est})` : r.exc === 'CalledProcessError' ? `rc = ${r.rc} ไม่ใช่ 0 จึงโยน CalledProcessError` : `r.returncode = ${r.rc}\nr.stdout = ${r.out}\nr.stderr = ${r.err}${!SB.cap ? '\n(output ของ lspci พ่นออกจอแทน)' : ''}${r.rc ? '\nไม่ใส่ check ต้องเช็ก r.returncode เอง' : ''}`;
  const tg = (k, t) => `<button data-t="${k}" aria-pressed="${SB[k]}">${t}</button>`;
  api.cardA('subprocess.run ได้อะไรกลับมา', 'เปิดปิดพารามิเตอร์ แล้วเลือกเหตุการณ์', `<div class="defs" style="padding-top:8px">${tg('cap', 'capture_output=True')}${tg('txt', 'text=True')}${tg('to', 'timeout=30')}${tg('chk', 'check=True')}</div>
   <div class="x320-row"><b>คำสั่ง</b><div class="defs" style="padding:4px 0">${b('sc', 'ok', 'จบปกติ')}${b('sc', 'rc1', 'จบด้วย rc 1')}${b('sc', 'hang', 'ค้าง')}</div></div>
   <pre class="x320-pre">${E(call)}\n\n${E(res)}</pre>
   <div class="x320-in"><label>ค่าจากไฟล์หรือจากคนสแกน (ลองใส่ ; ต่อท้าย)<input id="x320sv" value="${E(SB.val)}" autocomplete="off" spellcheck="false"></label></div>
   <div class="defs" style="padding-top:4px">${b('shell', false, 'args เป็น list')}${b('shell', true, 'ต่อ string แล้ว shell=True')}</div>
   <p class="defnote">${SB.shell ? (('ping ' + SB.val).split(';').filter(x => x.trim()).length > 1 ? `<b class="x320-hot">shell รัน ${('ping ' + SB.val).split(';').filter(x => x.trim()).length} คำสั่ง</b> ค่าที่มี ; ทำให้คำสั่งที่สองรันต่อทันที` : 'ตอนนี้ยังรันคำสั่งเดียว แต่ถ้าค่ามี ; shell จะรันคำสั่งที่สองต่อทันที') : 'ส่งเป็น list ค่าทั้งก้อนเป็นอาร์กิวเมนต์เดียวของ ping'}</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k],[data-t]'); if (!x) return; if (x.dataset.t) SB[x.dataset.t] = !SB[x.dataset.t]; else { const v = x.dataset.v; SB[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; } cardSub(api); if (x.dataset.k === 'shell') xpShell(api, SB.val, SB.shell); else { showRun(api, runOut({...SB, pass: true})); const i = ['cap', 'txt', 'to', 'chk'].indexOf(x.dataset.t); if (i >= 0) xpParams(api, i); } };
  api.A.oninput = e => { if (e.target.id !== 'x320sv') return; SB.val = e.target.value; const pos = e.target.selectionStart; cardSub(api); const el = document.getElementById('x320sv'); el.focus(); el.setSelectionRange(pos, pos); xpShell(api, SB.val, SB.shell); };
}
// put a computed result on the lane slots without animation
function showRun(api, r) {
  if (LANE !== 'proc') laneProc(api);
  if (r.hang) { slot(api, 0, '–'); slot(api, 1, '–'); slot(api, 2, '–'); cst(api, 'ค้าง', 'run', 'ไม่มีใครหยุดมัน'); resT(api, 'สคริปต์ค้างตาม', 'bad'); return; }
  if (r.exc === 'TimeoutExpired') { slot(api, 0, 'TimeoutExpired', 'bad'); slot(api, 1, 'e.stdout: ' + r.est, 'amb'); slot(api, 2, '–'); cst(api, 'ถูก kill', 'bad', 'เกินเวลา'); resT(api, 'ERROR', 'amb'); return; }
  slot(api, 0, String(r.rc), r.rc ? 'bad' : 'ok'); slot(api, 1, r.out, r.out === 'None' ? 'bad' : r.out.startsWith('bytes') ? 'amb' : ''); slot(api, 2, r.err, r.err === 'None' ? 'bad' : '');
  cst(api, r.rc ? `จบ rc ${r.rc}` : 'จบปกติ', r.rc ? 'bad' : 'ok', r.exc ? r.exc.split(':')[0] : '');
  resT(api, r.cls, r.cls === 'PASS' ? 'ok' : r.cls === 'FAIL' ? 'bad' : 'amb');
}
let CL = {dur: 45, lim: 30, sc: 'ok', pass: true};
function cardCls(api) {
  const hang = CL.dur > CL.lim, r = hang ? {exc: 'TimeoutExpired', cls: 'ERROR', log: `TIMEOUT after ${CL.lim}s: (output ที่ได้มาบางส่วน)`} : runOut({cap: true, txt: true, to: true, sc: CL.sc, pass: CL.pass});
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(CL[k]) === String(v)}">${t}</button>`;
  api.cardA('ERROR, FAIL หรือ PASS', 'เลื่อนเวลาแล้วเลือกเหตุการณ์', `<label class="sl">คำสั่งใช้เวลา <input id="x320du" type="range" min="1" max="120" step="1" value="${CL.dur}"> <b>${CL.dur} วินาที</b></label>
   <label class="sl">timeout <input id="x320li" type="range" min="5" max="90" step="5" value="${CL.lim}"> <b>${CL.lim} วินาที</b></label>
   <div class="x320-row"><b>ถ้าจบทันเวลา</b><div class="defs" style="padding:4px 0">${b('sc', 'ok', 'rc 0')}${b('sc', 'rc1', 'rc 1')}${b('sc', 'term', 'rc -15')}</div></div>
   <div class="x320-row"><b>ค่าที่อ่านได้</b><div class="defs" style="padding:4px 0">${b('pass', true, 'ผ่านเกณฑ์')}${b('pass', false, 'ไม่ผ่านเกณฑ์')}</div></div>
   <p class="defnote">ผลของขั้นนี้คือ ${api.res(r.cls, r.cls === 'PASS' ? 'ok' : r.cls === 'FAIL' ? 'bad' : 'may')} ${hang ? `เพราะ ${CL.dur} วินาทีเกิน timeout ${CL.lim} วินาที` : r.rc ? `เพราะ rc = ${r.rc} คำสั่งไม่สำเร็จ วัดไม่ได้${r.rc === -15 ? ' (-15 คือ SIGTERM มีคนสั่งหยุด)' : ''}` : CL.pass ? 'วัดได้และผ่านเกณฑ์' : 'วัดได้แต่ไม่ผ่านเกณฑ์'}</p>
   ${r.log ? `<pre class="x320-pre">log.error: ${E(r.log)}</pre>` : ''}`);
  const sync = () => { xpTree(api, r.cls); showRun(api, hang ? {exc: 'TimeoutExpired', est: 'bytes', cls: 'ERROR'} : r); timerSet(api, Math.min(CL.dur, CL.lim), CL.lim); };
  sync();
  api.A.oninput = e => { const id = e.target.id; if (id === 'x320du') CL.dur = +e.target.value; else if (id === 'x320li') CL.lim = +e.target.value; else return; cardCls(api); document.getElementById(id).focus(); };
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; CL[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; cardCls(api); };
}
let RCv = '137';
function cardRc(api) {
  const n = parseInt(RCv, 10), ok = Number.isFinite(n) && n >= -64 && n <= 255, d = ok ? decode(n) : null;
  api.cardA('แปลเลข exit code', 'พิมพ์เลข หรือกดตัวอย่าง', `<div class="x320-in"><label>exit code หรือ returncode ของ Python<input id="x320rc" value="${E(RCv)}" inputmode="numeric" autocomplete="off"></label></div>
   <div class="defs" style="padding-top:4px">${['0', '1', '124', '126', '127', '130', '137', '143', '-9', '-15'].map(v => `<button data-v="${v}" aria-pressed="${v === RCv}">${v}</button>`).join('')}</div>
   <p class="defnote">${!ok ? 'ใส่เลขระหว่าง -64 ถึง 255' : d.kind === 'code' ? `<b>${n}</b> ${E(d.text)}` : `<b>${n}</b> ${E(d.text)}`}</p>
   ${ok && d.kind !== 'code' ? `<table class="x320-t"><thead><tr><th>คนรายงาน</th><th>เห็นเลข</th></tr></thead><tbody><tr><td>Python subprocess</td><td><code>${d.kind === 'py' ? n : d.py}</code></td></tr><tr><td>bash  echo $?</td><td><code>${d.kind === 'py' ? d.bash : n}</code></td></tr></tbody></table>` : ''}`);
  const on = ok ? (d.kind === 'py' ? [String(d.bash)] : [String(n)]) : [];
  xpCodes(api, on);
  if (LANE === 'proc') { slot(api, 0, ok ? String(n) : '–', ok && n ? 'bad' : 'ok'); }
  api.A.oninput = e => { if (e.target.id !== 'x320rc') return; RCv = e.target.value; const p = e.target.selectionStart; cardRc(api); const el = document.getElementById('x320rc'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; RCv = x.dataset.v; cardRc(api); };
}
const CARDS = [cardReq, cardSub, cardCls, cardRc];

/* ---------- animated pieces ---------- */
async function argsGo(api, line, label = '["sudo","lspci","-vv","-s","01:00.0"]') {
  await fly(api, toPar(line), 'subprocess.run', '', 1000); lg(api, `บรรทัด ${line + 1}`, 'python ตัวแม่', 'subprocess.run');
  await fly(api, toChd(), label.length > 22 ? 'args' : label, '', 700); lg(api, 'ตัวแม่', 'ตัวลูก', label);
  cst(api, 'กำลังทำงาน', 'run');
}
async function readCard(api) {
  const c = api.q('#x320card'); await fly(api, toCard(), 'อ่าน 01:00.0', '', 700); c?.classList.add('hot');
  await fly(api, toCard().slice().reverse(), 'ข้อมูลการ์ด', 'back', 700); c?.classList.remove('hot');
}
async function back(api, k, label, c, slotK, slotT, slotC) { await fly(api, pipeBack(k), label, c, 650); slot(api, slotK, slotT, slotC); lg(api, 'ตัวลูก', 'ตัวแม่ ' + ['r.returncode', 'r.stdout', 'r.stderr'][slotK], slotT, slotC === 'bad' ? 'bad' : ''); }
async function okRun(api, o = {}) {
  // full ok run with given flags
  const cap = o.cap ?? true, txt = o.txt ?? true;
  await argsGo(api, o.line ?? PY.run);
  await timerRun(api, 0, 2, 30, 500);
  await readCard(api);
  cst(api, 'จบปกติ', 'ok');
  await back(api, 'rc', '0', 'back', 0, '0', 'ok');
  if (cap) { await back(api, 'out', txt ? "'01:00.0 …'" : "b'01:00.0 …'", 'back', 1, txt ? "str '01:00.0 …'" : "bytes b'01:00.0 …'", txt ? '' : 'amb'); slot(api, 2, txt ? "str ''" : "bytes b''"); }
  else { await fly(api, [[CHD.x + CHD.w, PIPE.out], [498, PIPE.out], [498, TM.y + 40], [530, TM.y + 40]], '01:00.0 … ออกจอ', 'bad', 800); slot(api, 1, 'None', 'bad'); slot(api, 2, 'None', 'bad'); }
}

/* ---------- what each teacher sentence shows ---------- */
const REQ0 = ['pyserial==3.5', 'pexpect==4.9.0', 'paramiko==3.4.0'];
const CUE = [
  [ // step 0: venv
    async api => { laneVenv(api, {hot: 'sys', inst: 0}); tSet(api, []); await tType(api, 'which python3', ['/usr/bin/python3']); chipT(api, 'Python ของระบบ: ระบบใช้เอง apt อัปเดต'); },
    async api => { laneVenv(api, {hot: 'venv', inst: 0}); await tType(api, 'python3 -m venv venv'); await zz(api, 300); await tType(api, 'venv/bin/python -m pip install -r requirements.txt');
      for (let k = 0; k < 3; k++) { await goLine(api, k + 1); const [x, y] = codePt(k + 1), py = PAR.y + 80 + k * 23; await fly(api, [[x, y], [498, y], [498, CORR], [440, CORR], [440, py], [400, py]], REQ0[k], '', 800); laneVenv(api, {hot: 'venv', inst: k + 1}); lg(api, 'requirements.txt', 'venv', REQ0[k]); } },
    async api => { await goLine(api, 1, 3); xpReq(api, REQ0, {...FRZ3}, -1); chipT(api, 'ทุกบรรทัด ชื่อ==เวอร์ชัน'); await zz(api, 1400);
      ED.alt = {2: 'pexpect'}; edR(api); xpReq(api, ['pyserial==3.5', 'pexpect', 'paramiko==3.4.0'], {...FRZ3}, 1); chipT(api, 'เขียนแค่ชื่อ: วันที่ลงใหม่ได้รุ่นล่าสุด', 'bad'); await zz(api, 2200);
      ED.alt = {2: 'pexpect>=4.9.0'}; edR(api); xpReq(api, ['pyserial==3.5', 'pexpect>=4.9.0', 'paramiko==3.4.0'], {...FRZ3}, 1); await zz(api, 2000); ED.alt = {}; edR(api); xpReq(api, REQ0, {...FRZ3}); },
    async api => { laneVenv(api, {hot: 'venv'}); await tType(api, 'venv/bin/python -c "import serial"'); const p = [[530, TM.y + TM.top + (TL.length - 1) * TM.lh], [498, TM.y + 20], [498, CORR], [374, CORR], [374, PAR.y + 6]]; await fly(api, p, 'import serial', '', 900); laneVenv(api, {hot: 'venv', s1: 'import serial ผ่าน', c1: 'ok'}); chipT(api, 'เรียก venv/bin/python ด้วย path เต็ม ไม่ต้อง activate'); },
    async api => { await tType(api, '/usr/bin/python3 -c "import serial"'); const p = [[530, TM.y + TM.top + (TL.length - 1) * TM.lh], [498, TM.y + 20], [498, CORR], [126, CORR], [126, PAR.y + 6]]; await fly(api, p, 'import serial', '', 900); laneVenv(api, {hot: 'sys', s0: "ModuleNotFoundError: 'serial'", c0: 'bad'});
      tOut(api, {t: 'Traceback (most recent call last):', c: 'bad'}); tOut(api, {t: '  ...', c: 'dim'}); tOut(api, {t: "ModuleNotFoundError: No module named 'serial'", c: 'bad'}); chipT(api, 'รันด้วย Python ของระบบ หา serial ไม่เจอ', 'bad'); },
    async api => { M.link = true; xpReq(api, REQ0, {...FRZ3, paramiko: '3.5.1'}); tag(api, 3, 'paramiko==3.4.0'); tag(api, 7, 'paramiko==3.5.1', 'bad');
      await tType(api, 'diff <(ssh tester-03 /opt/station/venv/bin/pip freeze) \\'); tOut(api, {t: '>      <(venv/bin/pip freeze)', c: 'p'});
      await fly(api, P3(NET), 'pip freeze', '', 1200); await fly(api, P3(NET).reverse(), 'paramiko==3.4.0', 'back', 1200);
      tOut(api, {t: '< paramiko==3.4.0'}); tOut(api, {t: '> paramiko==3.5.1', c: 'bad'}); chipT(api, 'ตัวอย่าง: < คือ tester-03  > คือ tester-07', 'may'); },
    async api => { await tType(api, 'venv/bin/python -m pip install -r requirements.txt'); await goLine(api, 3); const [x, y] = codePt(3); await fly(api, [[x, y], [498, y], [498, 60], [290, 72]], 'paramiko==3.4.0', '', 1000); tag(api, 7, 'paramiko==3.4.0');
      xpReq(api, REQ0, {...FRZ3}); await tType(api, 'diff <(ssh tester-03 /opt/station/venv/bin/pip freeze) \\'); tOut(api, {t: '>      <(venv/bin/pip freeze)', c: 'p'}); await zz(api, 400); tOut(api, {t: '(ไม่มีบรรทัดไหนต่าง)', c: 'dim'}); chipT(api, 'venv copy ไม่ได้ สร้างใหม่จากไฟล์ทุกเครื่อง'); },
    async api => { M.link = false; laneVenv(api, {hot: 'sys', s0: 'externally-managed-environment', c0: 'bad'}); await tType(api, 'pip install pexpect', [{t: 'error: externally-managed-environment', c: 'bad'}]); chipT(api, 'PEP 668: pip ลงทับ Python ของระบบไม่ได้ ลืมใช้ venv', 'bad'); }
  ],
  [ // step 1: subprocess.run
    async api => { laneProc(api); xpParams(api); await goLine(api, PY.run, PY.opts); chipT(api, 'args เป็น list ทีละคำ'); await argsGo(api, PY.run); },
    async api => { laneProc(api); await okRun(api); chipT(api, 'ตัวลูกอ่านการ์ดแล้วส่งกลับทาง stdout'); tSet(api, []); await tType(api, 'venv/bin/python pcie_step.py', ['0', {t: '01:00.0 …  (ข้อความของ lspci 200 ตัวแรก)', c: 'dim'}, '']); },
    async api => { xpParams(api, 0); await goLine(api, PY.opts); laneProc(api); await okRun(api, {cap: false}); chipT(api, 'ไม่ใส่ capture_output: r.stdout เป็น None', 'bad'); await zz(api, 1500); laneProc(api); await okRun(api); },
    async api => { xpParams(api, 1); await goLine(api, PY.pout); laneProc(api); await okRun(api, {txt: false}); chipT(api, 'ไม่ใส่ text: ได้ bytes ต้อง .decode()', 'may'); await zz(api, 1300); slot(api, 1, "str '01:00.0 …'"); chipT(api, 'ใส่ text=True: ได้ str'); },
    async api => { xpParams(api, 2); await goLine(api, PY.opts); laneProc(api); await argsGo(api, PY.run); cst(api, 'ค้าง', 'run', 'ไม่ตอบอะไรเลย'); await timerRun(api, 0, 30, 30, 3200); cst(api, 'ถูก kill', 'bad', 'เกิน 30 วินาที'); M.spin = false;
      await fly(api, pipeBack('rc'), 'TimeoutExpired', 'bad', 700); slot(api, 0, 'TimeoutExpired', 'bad'); chipT(api, 'เกินเวลา: kill ตัวลูก แล้วโยน TimeoutExpired', 'bad'); },
    async api => { xpParams(api, 3); laneProc(api); await argsGo(api, PY.run); await timerRun(api, 0, 1, 30, 400); cst(api, 'จบ rc 1', 'bad'); await back(api, 'rc', '1', 'bad', 0, '1', 'bad');
      chipT(api, 'check=True: rc ไม่ใช่ 0 โยน CalledProcessError', 'bad'); await zz(api, 1500); chipT(api, 'ไม่ใส่ check: ต้องเช็ก r.returncode เอง', 'may'); },
    async api => { xpShell(api, '10.0.7.12', false); await zz(api, 1600); xpShell(api, '10.0.7.12; echo second', true); chipT(api, 'shell=True กับค่าที่มี ; รันคำสั่งที่สองต่อ', 'bad'); await zz(api, 2600); xpShell(api, '10.0.7.12; echo second', false); chipT(api, 'ส่ง args เป็น list'); },
    async api => { xpParams(api); laneProc(api); await goLine(api, PY.run, PY.opts); await okRun(api); chipT(api, 'ได้ output, exit code และไม่เกินเวลา', ''); }
  ],
  [ // step 2: timeout and ERROR vs FAIL
    async api => { xpTree(api); laneProc(api); await goLine(api, PY.def, PY.run2b); chipT(api, 'run_step ห่อ subprocess.run ไว้ใน try'); },
    async api => { laneProc(api); await goLine(api, PY.run2, PY.run2b); await argsGo(api, PY.run2, 'cmd'); cst(api, 'ค้าง', 'run', 'ไม่ตอบอะไรเลย'); await timerRun(api, 0, 30, 30, 3200); cst(api, 'ถูก kill', 'bad', 'เกิน 30 วินาที'); M.spin = false;
      await fly(api, pipeBack('rc'), 'TimeoutExpired', 'bad', 700); slot(api, 0, 'TimeoutExpired', 'bad'); await goLine(api, PY.exc); chipT(api, 'ไปที่ except subprocess.TimeoutExpired', 'bad'); },
    async api => { await goLine(api, PY.cmt, PY.part); await fly(api, pipeBack('out'), "b'…'", 'bad', 700); slot(api, 1, "e.stdout: bytes หรือ None", 'amb'); chipT(api, 'e.stdout เป็น bytes แม้ตั้ง text=True และอาจเป็น None', 'may'); await zz(api, 1600); slot(api, 1, "part: str (decode แล้ว)", ''); },
    async api => { await goLine(api, PY.log1, PY.ret1); tSet(api, [{t: '# log ของสถานี', c: 'dim'}]); await zz(api, 300); tOut(api, {t: 'TIMEOUT after 30s: (output ที่ได้มาบางส่วน)', c: 'bad'}); resT(api, 'return "ERROR"', 'amb'); xpTree(api, 'ERROR'); },
    async api => { laneProc(api); await goLine(api, PY.run2, PY.run2b); await argsGo(api, PY.run2, 'cmd'); await timerRun(api, 0, 1, 30, 400); cst(api, 'จบ rc 1', 'bad'); await back(api, 'rc', '1', 'bad', 0, '1', 'bad'); await back(api, 'err', 'stderr', 'bad', 2, "str '(ข้อความ error)'", 'bad');
      await goLine(api, PY.ifrc, PY.ret2); tOut(api, {t: 'rc=1 err=(ข้อความ stderr)', c: 'bad'}); resT(api, 'return "ERROR"', 'amb'); xpTree(api, 'ERROR'); },
    async api => { for (const r of ['ERROR', 'FAIL', 'PASS']) { xpTree(api, r); resT(api, r, r === 'PASS' ? 'ok' : r === 'FAIL' ? 'bad' : 'amb'); chipT(api, r === 'ERROR' ? 'ERROR: วัดไม่ได้' : r === 'FAIL' ? 'FAIL: วัดได้ ค่าไม่ผ่านเกณฑ์' : 'PASS: วัดได้ ผ่านเกณฑ์', r === 'PASS' ? '' : r === 'FAIL' ? 'bad' : 'may'); await zz(api, 1500); } },
    async api => { laneProc(api); await argsGo(api, PY.run2, 'cmd'); await timerRun(api, 0, 6, 30, 1200); cst(api, 'ถูกสั่งหยุด', 'bad', 'SIGTERM'); M.spin = false; await back(api, 'rc', '-15', 'bad', 0, '-15', 'bad');
      await goLine(api, PY.ifrc, PY.ret2); tOut(api, {t: 'rc=-15 err=', c: 'bad'}); resT(api, 'ERROR ไม่ใช่ FAIL', 'amb'); xpTree(api, 'ERROR'); chipT(api, '-15 = SIGTERM มีคนสั่งหยุด ไม่ใช่บอร์ดเสีย', 'bad'); },
    async api => { for (let r = 0; r < 2; r++) for (const [a, b, t] of [[PY.exc, PY.ret1, 'ERROR'], [PY.ifrc, PY.ret2, 'ERROR']]) { await goLine(api, a, b); xpTree(api, t); await zz(api, 900); } xpTree(api, 'FAIL'); }
  ],
  [ // step 3: exit codes
    async api => { laneProc(api, {par: 'bash', parSub: 'shell บน tester-07', slots: ['$?', '', ''], cmd: ['คำสั่งที่เพิ่งรัน'], argsLbl: 'รันคำสั่ง', rcLbl: 'exit code', dev: '', lim: null}); xpCodes(api, ['0']); await tType(api, 'echo $?', [{t: '0', c: 'ok'}]); slot(api, 0, '0', 'ok'); chipT(api, 'echo $? ต้องพิมพ์ทันที คำสั่งถัดไปเขียนทับ'); await zz(api, 1600); xpCodes(api, ['0', '1']); },
    async api => { laneProc(api, {par: 'bash', parSub: 'shell บน tester-07', slots: ['$?', '', ''], cmd: ['timeout 60', './run_prbs.sh'], argsLbl: 'รันคำสั่ง', rcLbl: 'exit code', dev: '', lim: 60}); xpCodes(api, ['124']);
      await tType(api, 'timeout 60 ./run_prbs.sh; echo $?'); await fly(api, toChd(), './run_prbs.sh', '', 700); cst(api, 'ค้าง', 'run'); await timerRun(api, 0, 60, 60, 3000); cst(api, 'ถูกหยุด', 'bad', 'ค้างเกิน 60 วินาที'); M.spin = false; await fly(api, pipeBack('rc'), '124', 'bad', 700); slot(api, 0, '124', 'bad'); tOut(api, {t: '124', c: 'bad'}); },
    async api => { laneProc(api, {par: 'bash', parSub: 'shell บน tester-07', slots: ['$?', '', ''], cmd: ['./pcie_link.py', 'SW8A1234567'], argsLbl: 'รันคำสั่ง', rcLbl: 'exit code', dev: '', lim: null}); xpCodes(api, ['126']);
      await tType(api, './pcie_link.py SW8A1234567'); await fly(api, toChd(), './pcie_link.py', '', 700); cst(api, 'รันไม่ได้', 'bad', 'ไม่มีสิทธิ์รัน', 'ลืม chmod +x'); tOut(api, {t: 'bash: ./pcie_link.py: Permission denied', c: 'bad'}); await tType(api, 'echo $?', [{t: '126', c: 'bad'}]); slot(api, 0, '126', 'bad'); },
    async api => { laneProc(api, {par: 'bash', parSub: 'shell บน tester-07', slots: ['$?', '', ''], cmd: ['pyhton3 pcie_link.py'], argsLbl: 'รันคำสั่ง', rcLbl: 'exit code', dev: '', lim: null}); xpCodes(api, ['127']);
      await tType(api, 'pyhton3 pcie_link.py'); await fly(api, toChd(), 'pyhton3', '', 700); cst(api, 'หาไม่เจอ', 'bad', 'พิมพ์ชื่อผิด', 'หรือ PATH ไม่มี'); tOut(api, {t: 'bash: pyhton3: command not found', c: 'bad'}); await tType(api, 'echo $?', [{t: '127', c: 'bad'}]); slot(api, 0, '127', 'bad'); },
    async api => { xpCodes(api, ['126', '127']); resT(api, 'ยังไม่ได้วัดอะไรเลย', 'amb'); chipT(api, 'step pcie_link exit 127 ไม่ใช่บอร์ดเสีย', 'bad'); for (let k = 0; k < 4; k++) { xpCodes(api, k % 2 ? ['126'] : ['127']); await zz(api, 700); } xpCodes(api, ['126', '127']); },
    async api => { for (const [c, t] of [['130', '130 = 128 + 2 SIGINT (Ctrl-C)'], ['143', '143 = 128 + 15 SIGTERM']]) { xpCodes(api, [c]); slot(api, 0, c, 'bad'); chipT(api, t, 'may'); await zz(api, 1800); } },
    async api => { laneProc(api, {par: 'python / bash', parSub: 'คนที่รายงานเลข', slots: ['returncode', '$?', ''], cmd: ['soak ข้ามคืน'], argsLbl: 'รัน', rcLbl: 'Python เห็น', outLbl: 'bash เห็น', dev: '', lim: null, timer: true}); xpCodes(api, ['137']);
      await fly(api, toChd(), 'soak', '', 600); cst(api, 'กำลังทำงาน', 'run'); await timerRun(api, 0, 20, null, 1500); cst(api, 'ถูก SIGKILL', 'bad', 'signal 9'); M.spin = false;
      await fly(api, pipeBack('rc'), '-9', 'bad', 600); slot(api, 0, '-9   (Python)', 'bad'); await fly(api, pipeBack('out'), '137', 'bad', 600); slot(api, 1, '137 = 128 + 9   (bash)', 'bad'); chipT(api, 'เหตุเดียวกัน ตัวเลขต่างตามคนที่รายงาน', 'may'); },
    async api => { await tType(api, 'sudo dmesg -T | grep -i "out of memory"', [{t: '[Wed Dec  3 02:41:17 2026] Out of memory: Killed process', c: 'bad'}, {t: '  4121 (python3) total-vm:9612340kB ...', c: 'dim'}]); chipT(api, 'ตัวอย่าง: soak หายกลางคืน exit 137 เพราะ RAM หมด', 'bad'); await zz(api, 2200); chipT(api, 'timeout ส่ง SIGTERM ก่อน -k 10 แล้วส่ง SIGKILL ตาม', 'may'); }
  ],
  [ // lab
    async api => { xpTree(api); },
    async api => { await goLine(api, PY.run2, PY.run2b); },
    async api => { await goLine(api, PY.exc, PY.ret1); xpTree(api, 'ERROR'); },
    async api => { await goLine(api, PY.ifrc, PY.ret2); }
  ]
];

/* ---------- lab ---------- */
const LB = {sc: 'ok', to: true, cap: true, txt: true, pass: true, res: null};
function codeAlt() {
  const a = ['cmd'].concat(LB.cap ? ['capture_output=True'] : [], LB.txt ? ['text=True'] : [], LB.to ? ['timeout=30'] : []);
  const l1 = '        r = subprocess.run(' + a.slice(0, 2).join(', ') + (a.length > 2 ? ',' : ')'), l2 = a.length > 2 ? '                           ' + a.slice(2).join(', ') + ')' : '';
  const alt = {}; if (l1 !== FILES.py[PY.run2]) alt[PY.run2] = l1; if (l2 !== FILES.py[PY.run2b]) alt[PY.run2b] = l2; return alt;
}
function labCard(api) {
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(LB[k]) === String(v)}">${t}</button>`;
  api.cardA('ตั้งค่าก่อนรัน run_step', 'เวลาในห้องนี้เร่งให้เร็วขึ้น', `<div class="x320-row"><b>คำสั่ง lspci</b><div class="defs" style="padding:4px 0">${b('sc', 'ok', 'จบปกติ')}${b('sc', 'hang', 'ค้าง')}${b('sc', 'rc1', 'จบด้วย rc 1')}${b('sc', 'term', 'ถูกสั่งหยุด SIGTERM')}${b('sc', 'kill', 'ถูก SIGKILL')}</div></div>
   <div class="x320-row"><b>timeout</b><div class="defs" style="padding:4px 0">${b('to', true, 'timeout=30')}${b('to', false, 'ไม่ใส่')}</div></div>
   <div class="x320-row"><b>capture_output</b><div class="defs" style="padding:4px 0">${b('cap', true, 'ใส่')}${b('cap', false, 'ไม่ใส่')}</div></div>
   <div class="x320-row"><b>text</b><div class="defs" style="padding:4px 0">${b('txt', true, 'ใส่')}${b('txt', false, 'ไม่ใส่')}</div></div>
   <div class="x320-row"><b>ถ้าวัดได้ ค่าที่อ่าน</b><div class="defs" style="padding:4px 0">${b('pass', true, 'ผ่านเกณฑ์')}${b('pass', false, 'ไม่ผ่านเกณฑ์')}</div></div>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; LB[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; LB.res = null; labCard(api); ED.alt = codeAlt(); edR(api); api.side(labSide(api)); };
}
function labSide(api) {
  let s = `<div class="blk stepc"><h3><i>&gt;</i>รัน run_step</h3><p>ตั้งค่าในการ์ดด้านล่าง แล้วกด <b>รัน run_step</b> ดูว่า args วิ่งไปที่ตัวลูก แล้วอะไรกลับมาทางท่อ และผลของขั้นนี้เป็น ERROR, FAIL หรือ PASS</p></div>`;
  if (LB.res) {
    const r = LB.res;
    s += `<div class="blk"><div class="kv"><div>returncode</div><div><code>${r.hang ? '–' : r.exc === 'TimeoutExpired' ? 'TimeoutExpired' : r.rc}</code></div><div>r.stdout</div><div><code>${E(r.hang ? '–' : r.exc === 'TimeoutExpired' ? 'e.stdout: ' + r.est : r.out)}</code></div><div>log</div><div><code>${E(r.log || (r.exc && r.exc !== 'TimeoutExpired' ? r.exc : '–'))}</code></div><div>ผลขั้นนี้</div><div>${r.hang ? api.res('ค้าง', 'bad') : api.res(r.cls, r.cls === 'PASS' ? 'ok' : r.cls === 'FAIL' ? 'bad' : 'may')}</div></div></div>`;
    if (r.rc === -9) s += `<div class="blk"><p class="defnote">Python เห็น -9 ถ้ารันผ่าน shell จะเห็น 137 ซึ่งคือ 128 + 9</p></div>`;
  }
  s += `<div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>เรียกคำสั่งที่คุยกับฮาร์ดแวร์โดยไม่ใส่ timeout สคริปต์ค้างทั้งคืน</li><li>ไม่ใส่ capture_output แล้วงงว่าทำไม stdout เป็น None</li><li>returncode <code>-15</code> คือตายเพราะ SIGTERM มีคนสั่งหยุด ไม่ใช่ FAIL ของบอร์ด</li></ul></div>`;
  return s;
}

const STEPS = [
  {t: 'venv ทำให้ทุกสถานีเหมือนกัน',
    p: 'venv คือโฟลเดอร์ที่มี `bin/python` และไลบรารีของตัวเอง **สคริปต์เรียก `venv/bin/python` ด้วย path เต็ม** และทุกเครื่องสร้าง venv ใหม่จาก `requirements.txt` ที่เขียน `ชื่อ==เวอร์ชัน` ทุกบรรทัด',
    kv: [['`/usr/bin/python3`', 'Python ของระบบ ระบบใช้เอง apt อัปเดต ห้าม pip install ลงตรงนี้'], ['`venv/bin/python`', 'ใช้ได้กับ cron, systemd และ station software ไม่ต้อง activate'], ['`ชื่อ==เวอร์ชัน`', 'เขียนแค่ชื่อหรือ `>=` วันที่ลงใหม่จะได้รุ่นล่าสุด'], ['`pip freeze` แล้ว `diff`', 'เทียบสองสถานี หาไลบรารีที่ต่างกัน']],
    mis: ['`sudo pip install` หรือ `--break-system-packages` ลงทับ Python ของระบบ ของที่ apt ใช้อาจพัง และสถานีนี้ต่างจากที่อื่นทันที เพิ่มไลบรารีให้แก้ requirements.txt ผ่านพี่'],
    q: {q: 'diff `pip freeze` ของสองสถานีแล้วเจอ paramiko 3.4.0 กับ 3.5.1 ควรทำอะไร', o: ['ลงใหม่ตาม requirements.txt', 'copy โฟลเดอร์ venv จากอีกเครื่องมาแทน', 'อัปเกรดทุกเครื่องเป็น 3.5.1 เอง'], a: 0, w: 'requirements.txt คือชุดที่สถานี validate แล้ว ให้ลงใหม่ตามไฟล์ ส่วน venv copy ไปเครื่องอื่นไม่ได้ และการเพิ่มหรือเปลี่ยนไลบรารีต้องแก้ไฟล์ผ่านพี่'},
    say: ['สคริปต์ทดสอบต้องรันเหมือนกันทุกสถานี บนเครื่องมี Python อยู่สองชุด ชุดแรกคือ /usr/bin/python3 ซึ่งเป็นของระบบ ระบบใช้เองและ apt เป็นคนอัปเดต',
      'ชุดที่สองคือ venv ของสถานี ซึ่งเป็นโฟลเดอร์ที่มี bin/python และไลบรารีของตัวเอง เราสร้างด้วย python3 -m venv แล้วลงไลบรารีจาก requirements.txt ดูไลบรารีที่วิ่งจากไฟล์เข้าไปใน venv',
      'ไฟล์ requirements.txt ต้องเขียนชื่อ ตามด้วยเท่ากับสองตัว แล้วตามด้วยเวอร์ชันทุกบรรทัด ถ้าเขียนแค่ชื่อหรือใช้มากกว่าหรือเท่ากับ วันที่ลงเครื่องใหม่จะได้รุ่นล่าสุด ซึ่งอาจไม่ใช่รุ่นที่สถานี validate แล้ว',
      'สคริปต์เรียก venv/bin/python ด้วย path เต็ม ไม่ต้อง activate จึงใช้ได้ทั้งกับ cron systemd และ station software',
      'ถ้าเผลอรันด้วย Python ของระบบ จะเจอ ModuleNotFoundError ว่าไม่มีโมดูลชื่อ serial เพราะไลบรารีอยู่ใน venv ไม่ได้อยู่ในระบบ ให้ดู shebang และ ExecStart ของ service',
      'สมมติว่า tester-03 กับ tester-07 ให้ผลไม่เท่ากัน ให้ใช้ pip freeze ทั้งสองเครื่องแล้ว diff กัน ในตัวอย่างนี้ tester-03 มี paramiko 3.4.0 แต่ tester-07 มีคนอัปเกรดเป็น 3.5.1',
      'วิธีแก้คือลงใหม่ตาม requirements.txt และอย่า copy โฟลเดอร์ venv ไปเครื่องอื่น เพราะ venv copy ไม่ได้ ต้องสร้างใหม่จากไฟล์ทุกเครื่อง',
      'ส่วน Debian 12 และ Ubuntu รุ่นใหม่ไม่ให้ pip ลงทับ Python ของระบบ ถ้าพิมพ์ pip install ตรง ๆ จะเจอ externally-managed-environment ซึ่งบอกว่าเราลืมใช้ venv'],
    photos: [{f: 'server_rack.jpg', t: 'สถานีทดสอบหลายเครื่องในห้องเดียวกันต้องมีไลบรารีชุดเดียวกัน จึงสร้าง venv จาก requirements.txt ไฟล์เดียวทุกเครื่อง'}]},
  {t: 'subprocess.run ครบสามอย่าง',
    p: 'เรียกคำสั่ง Linux จาก Python ทุกครั้ง **ต้องได้ output, exit code และเวลาที่ไม่เกินกำหนด** จึงใส่ `capture_output=True`, `text=True`, `timeout=30` และส่ง args เป็น list',
    kv: [['`capture_output=True`', 'เก็บ output ไว้ใน `r.stdout` และ error แยกไว้ใน `r.stderr`'], ['`text=True`', 'ได้ str ถ้าไม่ใส่ได้ bytes'], ['`timeout=30`', 'เกินเวลา kill ตัวลูกแล้วโยน `TimeoutExpired`'], ['`check=True`', 'rc ไม่ใช่ 0 โยน `CalledProcessError` ถ้าไม่ใส่ต้องเช็ก `r.returncode` เอง']],
    mis: ['`subprocess.run(f"ping ...", shell=True)` โดยต่อ string ด้วยค่าจากไฟล์หรือจากคนสแกน ถ้ามี `;` shell รันคำสั่งที่สองต่อทันที ส่ง args เป็น list', 'เรียกคำสั่งที่คุยกับฮาร์ดแวร์โดยไม่ใส่ timeout สคริปต์ค้างทั้งคืน', 'ไม่ใส่ capture_output แล้วงงว่าทำไม stdout เป็น None'],
    q: {q: 'ลืมใส่ `text=True` แล้ว `r.stdout` เป็นอะไร', o: ['bytes ต้อง `.decode()` เอง', 'None', 'str เหมือนเดิม'], a: 0, w: 'ไม่ใส่ text=True จะได้ bytes ส่วน None เกิดเมื่อลืม capture_output'},
    say: ['เวลาสคริปต์ต้องเรียกคำสั่ง Linux เช่น lspci เราใช้ subprocess.run ดูบรรทัดที่สว่าง args ส่งเป็น list ทีละคำ คือ sudo lspci -vv -s 01:00.0',
      'Python สร้างโปรเซสลูกขึ้นมารันคำสั่งนั้น lspci อ่านข้อมูลการ์ดที่ตำแหน่ง 01:00.0 ในเครื่อง แล้วส่ง return code กับข้อความกลับมาทางท่อ',
      'เพราะเราใส่ capture_output เท่ากับ True ข้อความจึงถูกเก็บไว้ใน r.stdout และ error แยกไว้ใน r.stderr ถ้าไม่ใส่ ข้อความจะพ่นออกจอ และ r.stdout จะเป็น None',
      'text เท่ากับ True ทำให้ได้ข้อความเป็น str ถ้าไม่ใส่จะได้ bytes ซึ่งต้อง decode เองก่อนใช้',
      'timeout เท่ากับ 30 คือรอได้ไม่เกิน 30 วินาที ถ้าคำสั่งค้างเกินนั้น Python จะ kill ตัวลูกแล้วโยน TimeoutExpired ถ้าไม่ใส่ คำสั่งค้าง สคริปต์ก็ค้างตาม',
      'ถ้าใส่ check เท่ากับ True เมื่อ return code ไม่ใช่ศูนย์ Python จะโยน CalledProcessError แต่ถ้าไม่ใส่ เราต้องเช็ก r.returncode เอง',
      'ให้ส่ง args เป็น list เสมอ ถ้าต่อ string ด้วยค่าจากไฟล์หรือจากคนสแกนแล้วใช้ shell=True ค่าที่มีเครื่องหมาย semicolon จะทำให้ shell รันคำสั่งที่สองต่อทันที',
      'สรุปคือทุกครั้งที่เรียกคำสั่ง ต้องได้ output ได้ exit code และมีเวลาที่ไม่เกินกำหนด'],
    photos: [{f: 'pcie_card.jpg', t: 'การ์ด PCIe แบบนี้คือของที่ lspci อ่านข้อมูลมา ตำแหน่ง 01:00.0 บอกว่าการ์ดอยู่ที่ bus 01 device 00 function 0'}]},
  {t: 'timeout และ ERROR กับ FAIL',
    p: 'เกินเวลาหรือ rc ไม่ใช่ 0 แปลว่า **วัดไม่ได้ ผลคือ ERROR ของสถานี** ต่างจาก FAIL ที่วัดได้แต่ค่าไม่ผ่านเกณฑ์ และ `e.stdout` ของ TimeoutExpired เป็น bytes แม้ตั้ง text=True และอาจเป็น None',
    kv: [['`except subprocess.TimeoutExpired`', 'จับตอนเกินเวลา บันทึก output ที่ได้มาบางส่วนแล้วคืน `"ERROR"`'], ['`(e.stdout or b"")`', 'กันกรณี None แล้ว `.decode()` เป็น str'], ['`r.returncode != 0`', 'คำสั่งไม่สำเร็จ บันทึก rc กับ stderr แล้วคืน `"ERROR"`'], ['ERROR', 'ห้ามบันทึกเป็นบอร์ด FAIL ต้องหาเหตุก่อน']],
    mis: ['returncode **-15** คือตายเพราะ SIGTERM มีคนสั่งหยุด ไม่ใช่ FAIL ของบอร์ด'],
    q: {q: 'lspci ค้างจนเกิน timeout ผลของขั้นนี้ควรเป็นอะไร', o: ['ERROR วัดไม่ได้', 'FAIL บอร์ดไม่ผ่าน', 'PASS เพราะไม่มี error'], a: 0, w: 'เกินเวลาแปลว่ายังวัดไม่ได้ จึงเป็น ERROR ของสถานี และห้ามบันทึกเป็นบอร์ด FAIL'},
    say: ['ต่อไปดูฟังก์ชัน run_step ซึ่งห่อ subprocess.run ไว้ใน try เพื่อรับมือตอนคำสั่งเกินเวลา',
      'ลองให้คำสั่งค้าง ดูแถบเวลาใต้ท่อที่นับไปถึง 30 วินาที Python จะ kill ตัวลูกแล้วโยน TimeoutExpired มาที่บรรทัด except',
      'ระวังตรงนี้ e.stdout ของ TimeoutExpired เป็น bytes เสมอแม้ตั้ง text เท่ากับ True และอาจเป็น None เราจึงเขียน e.stdout or b ว่าง แล้ว decode ก่อนใช้',
      'จากนั้นบันทึก log ว่า TIMEOUT พร้อมเวลาและ output ช่วงท้าย แล้วคืนค่า ERROR',
      'ถ้าคำสั่งจบแต่ return code ไม่ใช่ศูนย์ ก็คืน ERROR เหมือนกัน และบันทึก rc กับ stderr ไว้ดูทีหลัง',
      'ERROR แปลว่าวัดไม่ได้ ต่างจาก FAIL ที่วัดได้แต่ค่าไม่ผ่านเกณฑ์ และ PASS ที่วัดได้และผ่านเกณฑ์ ดูทางแยกสามทางในกรอบด้านล่าง',
      'ERROR ห้ามบันทึกเป็นบอร์ด FAIL ต้องหาเหตุก่อน เช่น returncode ลบ 15 คือโปรเซสตายเพราะ SIGTERM มีคนสั่งหยุด ไม่ใช่บอร์ดเสีย',
      'จำไว้ว่าเกินเวลากับ return code ที่ไม่ใช่ศูนย์คือ ERROR ของสถานี ส่วน FAIL ใช้กับบอร์ดที่วัดได้แล้วไม่ผ่านเท่านั้น']},
  {t: 'exit code บอกว่าคำสั่งจบยังไง',
    p: 'ใน shell ดูเลขด้วย `echo $?` ซึ่ง **ต้องพิมพ์ทันที** เพราะคำสั่งถัดไปจะเขียนทับ เลขเกิน 128 คือ 128 บวกเลข signal และ **SIGKILL ตัวเดียว Python เห็นเป็น -9 ส่วน bash เห็นเป็น 137**',
    kv: [['`124`', '`timeout` หยุดเพราะเกินเวลา'], ['`126` / `127`', 'เจอไฟล์แต่รันไม่ได้ / หาคำสั่งไม่เจอ'], ['`130` `137` `143`', '128 + 2 SIGINT, 128 + 9 SIGKILL, 128 + 15 SIGTERM'], ['`timeout -k 10`', 'ส่ง SIGTERM ก่อน ยังไม่หยุดจะส่ง SIGKILL ตาม']],
    mis: ['สถานีขึ้น `step pcie_link exit 127` แล้วบันทึกว่าบอร์ด FAIL ที่จริงหาคำสั่งไม่เจอ **ยังไม่ได้วัดอะไรเลย** 126 และ 127 เป็นปัญหาสถานี'],
    q: {q: 'soak ข้ามคืนหายไปแล้วได้ exit 137 ควรดูอะไรก่อน', o: ['`sudo dmesg -T` หา out of memory', 'เปลี่ยนบอร์ดใหม่', 'เพิ่มเวลา timeout'], a: 0, w: '137 คือ 128 + 9 แปลว่าถูก SIGKILL ซึ่งเกิดได้เมื่อ RAM หมด จึงดู dmesg หา Out of memory ก่อน'},
    say: ['เมื่อคำสั่งใน shell จบ เราดูเลขที่บอกว่ามันจบยังไงด้วย echo $? และต้องพิมพ์ทันที เพราะคำสั่งถัดไปจะเขียนทับเลขนี้ ศูนย์คือจบปกติ',
      'ดูตัวอย่างบน tester-07 คำสั่ง timeout 60 สั่งรัน run_prbs.sh ซึ่งค้างเกิน 60 วินาที timeout จึงหยุดมัน และ echo $? ได้ 124',
      'ต่อมาสั่ง ./pcie_link.py แล้วเจอ Permission denied ได้ 126 แปลว่าเจอไฟล์แต่รันไม่ได้ เพราะลืม chmod +x ให้ดูสิทธิ์ด้วย ls -l',
      'ถ้าพิมพ์ชื่อผิดเป็น pyhton3 จะได้ command not found และ 127 แปลว่าหาคำสั่งไม่เจอ ให้ใช้ which ดูว่าคำสั่งอยู่ที่ไหน',
      '126 และ 127 เป็นปัญหาของสถานี ยังไม่ได้วัดอะไรเลย จึงห้ามบันทึกเป็นบอร์ด FAIL',
      'เลขที่เกิน 128 คือ 128 บวกเลข signal 130 คือมีคนกด Ctrl-C ซึ่งเป็น signal 2 ส่วน 143 คือ SIGTERM ซึ่งเป็น signal 15 ให้ดูว่าใครสั่ง stop',
      'SIGKILL คือ signal 9 ถ้า Python เรียกโปรแกรมตรง ๆ จะเห็น returncode ลบ 9 แต่ถ้าผ่าน shell จะเห็น 137 ซึ่งคือ 128 บวก 9 เหตุเดียวกันแต่ตัวเลขต่างตามคนที่รายงาน',
      'ตัวอย่างคือ soak ที่หายไปกลางคืนแล้วได้ 137 ให้ดู dmesg หา out of memory ส่วนคำสั่ง timeout ส่ง SIGTERM ก่อน ถ้าใส่ -k 10 แล้วยังไม่หยุด มันจะส่ง SIGKILL ตาม']}
];

TDX.add({
  id: 'b3-20',
  title: 'Python: venv, subprocess และ exit code',
  sub: 'สคริปต์ทดสอบบน tester-07 ต้อง **รันเหมือนกันทุกสถานี** เรียกคำสั่ง Linux ได้ไม่ค้าง และรู้ว่าคำสั่งจบยังไง',
  cap: 'โค้ด คำสั่ง และผลบนจอมาจากหน้า 20 ของเล่ม ชื่อเครื่อง เวอร์ชัน และเลขเครื่องเป็นตัวอย่าง ชื่อไฟล์ pcie_step.py ตั้งขึ้นเพื่อรวมโค้ดสองส่วนของหน้านี้',
  alt: 'สถานี tester-03 และ tester-07 ต่อสาย LAN กัน tester-07 เปิดฝาข้างเห็นการ์ด PCIe ด้านล่างเป็นภาพโปรเซสตัวแม่กับตัวลูก ทางขวาคือกรอบโค้ดและ terminal',
  view: [1040, 610],
  css: `
#scene .x320-pan{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .x320-bar{fill:#2a3238}
#scene .x320-ttl{font:600 12.5px var(--mono);fill:#a9b8c6!important}#scene .x320-ttl.on{fill:#f4c64e!important}
#scene .x320-ln{font:500 12px var(--mono);fill:#66737f!important}
#scene .x320-cd{font:500 13px var(--mono);fill:#dfe6ee!important;white-space:pre}
#scene .x320-cd .c{fill:#8fd6a4}#scene .x320-cd .k{fill:#ff9fb2;font-weight:700}#scene .x320-cd .n{fill:#ffffff;font-weight:700}
#scene .x320-cd .str{fill:#f4c64e}#scene .x320-cd .num{fill:#ffb27a}#scene .x320-cd .fn{fill:#7fd3ff;font-weight:700}#scene .x320-cd .v{fill:#9cc3ff}
#scene .x320-cd.alt{fill:#ffd2d2!important}
#scene .x320-hl{fill:#f4c64e;fill-opacity:.17;stroke:#f4c64e;stroke-width:1.2;transition:y .12s,height .12s}
#scene .x320-car{fill:#e8ecef}
#scene .x320-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x320-tl.p{fill:#9fe3b5!important}#scene .x320-tl.ok{fill:#7ee0a0!important}#scene .x320-tl.bad{fill:#ff8a8a!important}#scene .x320-tl.dim{fill:#9aa6b2!important}
#scene .x320-cab{fill:none;stroke:#2f6fd0;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
#scene .x320-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x320-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}
#scene .x320-vent{stroke:#1a1d21;stroke-width:2}
#scene .x320-led{fill:#3a3f45;stroke:#111;stroke-width:.6}#scene .x320-led.amb.on{fill:#f39a1e}
#scene .x320-silk{font:600 10px var(--mono);fill:#f2f2f2!important}
#scene #x320card{transition:fill .2s}#scene #x320card.hot{fill:#2f9a55!important;stroke:var(--y)!important;stroke-width:2!important}
#scene .x320-lb{font:600 12px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x320-tag rect{fill:var(--pan);stroke:var(--g);stroke-width:1.6}#scene .x320-tag text{font:700 12.5px var(--mono);fill:var(--g)}
#scene .x320-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x320-tag.bad text{fill:var(--r)}#scene .x320-tag{transition:opacity .25s}
#scene .x320-pk rect{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x320-pk text{font:700 12.5px var(--mono);fill:#3a2900}
#scene .x320-pk.back rect{fill:#d9f5e3;stroke:#1d9a57}#scene .x320-pk.back text{fill:#0d5a30}
#scene .x320-pk.bad rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x320-pk.bad text{fill:#a11d1d}
#scene .x320-bx>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.4}#scene .x320-bx.on>rect{fill:var(--bsoft);stroke:var(--blue);stroke-width:2}#scene .x320-bx.ch>rect{fill:var(--pan);stroke:var(--ink2);stroke-width:1.4}
#scene .x320-bt{font:700 13.5px var(--sans);fill:var(--ink)}
#scene .x320-mo{font:600 12px var(--mono);fill:var(--ink)}#scene .x320-mo.b{font-weight:700}#scene .x320-mo.bad{fill:var(--r)}#scene .x320-mo.ok{fill:var(--g)}#scene .x320-mo.amb{fill:var(--yink)}
#scene .x320-sl{font:500 11.5px var(--mono);fill:var(--ink2)}
#scene .x320-sd{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .x320-sd.bad{fill:var(--r)}#scene .x320-sd.ok{fill:var(--g)}
#scene .x320-cs{font:700 15px var(--sans);fill:var(--ink2)}#scene .x320-cs.run{fill:var(--blue)}#scene .x320-cs.ok{fill:var(--g)}#scene .x320-cs.bad{fill:var(--r)}
#scene .x320-res{font:700 14px var(--mono);fill:var(--ink)}#scene .x320-res.ok{fill:var(--g)}#scene .x320-res.bad{fill:var(--r)}#scene .x320-res.amb{fill:var(--yink)}
#scene #x320spin circle{fill:var(--blue)}
#scene .x320-dev{stroke:var(--ink2);stroke-width:1.4;stroke-dasharray:4 4;fill:none}
#scene .x320-pp{stroke:var(--ink2);stroke-width:2;fill:none}#scene .x320-ah{fill:var(--ink2)}#scene .x320-pl{font:600 11.5px var(--mono);fill:var(--ink2)}
#scene .x320-tb{fill:var(--soft);stroke:var(--line);stroke-width:1}#scene .x320-tf{fill:var(--blue)}#scene .x320-tf.bad{fill:var(--r)}#scene .x320-tf.inf{fill:var(--y)}
#scene .x320-lib rect{fill:var(--pan);stroke:var(--line);stroke-width:1.2;stroke-dasharray:3 3}#scene .x320-lib text{font:600 11px var(--mono);fill:var(--ink2)}
#scene .x320-lib.on rect{fill:#e3f5ea;stroke:var(--g);stroke-dasharray:none}#scene .x320-lib.on text{fill:var(--g)}
#scene .x320-ar{stroke:var(--ink2);stroke-width:1.6;fill:none}
#scene .x320-xh{font:600 13px var(--sans);fill:var(--ink)}
#scene .x320-rq>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x320-rq.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}#scene .x320-rq.on.bad>rect{fill:var(--rsoft);stroke:var(--r)}
#scene .x320-v{font:700 12px var(--sans);fill:var(--ink2)}#scene .x320-v.ok{fill:var(--g)}#scene .x320-v.bad{fill:var(--r)}
#scene .x320-fz>rect{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x320-root{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.4}
#scene .x320-br path{fill:none;stroke:var(--line);stroke-width:2}#scene .x320-br rect{fill:var(--pan);stroke:var(--line);stroke-width:1.4}
#scene .x320-rt{font:700 14px var(--mono);fill:var(--ink)}
#scene .x320-br.on.amb rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}#scene .x320-br.on.amb path{stroke:var(--y)}#scene .x320-br.amb .x320-rt{fill:var(--yink)}
#scene .x320-br.on.bad rect{fill:var(--rsoft);stroke:var(--r);stroke-width:2.4}#scene .x320-br.on.bad path{stroke:var(--r)}#scene .x320-br.bad .x320-rt{fill:var(--r)}
#scene .x320-br.on.ok rect{fill:#e3f5ea;stroke:var(--g);stroke-width:2.4}#scene .x320-br.on.ok path{stroke:var(--g)}#scene .x320-br.ok .x320-rt{fill:var(--g)}
.x320-in{padding:10px 16px 4px}.x320-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x320-in input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x320-pre{margin:6px 16px 6px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px/1.5 var(--mono);white-space:pre-wrap;color:var(--ink)}
.x320-row{padding:8px 16px 0}.x320-row>b{font:500 13.5px var(--sans);color:var(--ink2)}
.x320-hot{color:var(--r)}
.x320-t{border-collapse:collapse;margin:6px 16px 10px;width:calc(100% - 32px);font-size:14px}
.x320-t th{font:500 12.5px var(--mono);color:var(--ink2);text-align:left;padding:6px}.x320-t td{padding:6px;border-bottom:1px solid var(--line2)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: STEPS,
  draw(api) { I = api.iso(22, 130, 110); return drawScene(); },
  init(api) { ED.f = 'py'; ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; api.q('#x320edt').textContent = NAMES.py; layout(api, 18); laneProc(api); },
  before(api, k) {
    G.ep++; G.cu++; nLog = 0; M.link = false; M.spin = false;
    api.chip(null); ED.alt = {}; ED.first = 0; ED.hi = [-1, -1];
    tag(api, 3, null); tag(api, 7, null); api.q('#x320pk').style.opacity = 0;
    api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', 'ตัวอย่าง', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด PLAY'));
    ED.f = k === 0 ? 'req' : 'py'; api.q('#x320edt').textContent = NAMES[ED.f];
    if (k === 3) { ED.first = 17; layout(api, 6); } else layout(api, k === 0 ? 6 : 18);
    if (k === 0) { tSet(api, [{t: '$ cat requirements.txt', c: 'p'}, '# เวอร์ชันตัวอย่าง', ...REQ0]); laneVenv(api, {}); xpReq(api, REQ0, {...FRZ3}); setLine(api, 1, 3); }
    if (k === 1) { tSet(api, [{t: '$ venv/bin/python pcie_step.py', c: 'p'}, '0', {t: '01:00.0 …  (ข้อความของ lspci 200 ตัวแรก)', c: 'dim'}, '']); laneProc(api); xpParams(api); setLine(api, PY.run, PY.opts); }
    if (k === 2) { tSet(api, [{t: '# สถานีเรียก run_step(cmd) ทีละขั้น', c: 'dim'}]); laneProc(api); xpTree(api); setLine(api, PY.def); }
    if (k === 3) { tSet(api, []); laneProc(api, {par: 'bash', parSub: 'shell บน tester-07', slots: ['$?', '', ''], cmd: ['คำสั่งที่เพิ่งรัน'], argsLbl: 'รันคำสั่ง', rcLbl: 'exit code', dev: '', lim: null}); xpCodes(api); ED.hi = [PY.ifrc, PY.ifrc]; edR(api); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) { await ambient(api); },
  cue(api, k, i) { const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api)); },
  lab: {
    name: 'รัน run_step', run: 'รัน run_step',
    say: ['ห้องนี้ให้ลองรันฟังก์ชัน run_step กับคำสั่ง lspci แล้วดูว่าผลของขั้นนี้เป็น ERROR FAIL หรือ PASS',
      'ลองให้คำสั่งค้าง แล้วเปิดปิด timeout ดูว่าถ้าไม่มี timeout สคริปต์ค้างตาม แต่ถ้ามี จะได้ TimeoutExpired และผล ERROR',
      'ลองเอา capture_output ออก แล้วดูว่า r.stdout เป็น None และถ้าคำสั่งจบด้วย rc 1 บรรทัดที่เรียก r.stderr.strip ก็พังตาม',
      'สุดท้ายลองให้โปรเซสถูก SIGTERM หรือ SIGKILL แล้วดูว่าได้ returncode ติดลบ ซึ่งเป็น ERROR ของสถานี ไม่ใช่ FAIL ของบอร์ด'],
    photos: [{f: 'pcie_card.jpg', t: 'การ์ดที่ lspci อ่านในห้องนี้อยู่ใน tester-07 ที่ตำแหน่ง 01:00.0'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; nLog = 0; LB.res = null; M.link = false; M.spin = false;
      api.chip(null); ED.f = 'py'; api.q('#x320edt').textContent = NAMES.py; ED.alt = codeAlt(); ED.first = 0; layout(api, 18); setLine(api, PY.def, PY.run2b);
      tag(api, 3, null); tag(api, 7, null);
      tSet(api, [{t: '# สถานีเรียก run_step(["sudo", "lspci", "-vv", "-s", "01:00.0"])', c: 'dim'}]); laneProc(api); xpTree(api);
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด รัน run_step'));
      labCard(api); api.side(labSide(api));
      ambientForever(api);
    },
    async go(api) {
      G.ep++; G.cu++; nLog = 0; M.spin = false;
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กำลังรัน'));
      ambientForever(api);
      ED.alt = codeAlt(); api.chip(null); laneProc(api, {lim: LB.to ? 30 : null}); xpTree(api);
      tSet(api, [{t: '# สถานีเรียก run_step(["sudo", "lspci", "-vv", "-s", "01:00.0"])', c: 'dim'}]);
      const r = runOut({...LB});
      await goLine(api, PY.run2, PY.run2b); await argsGo(api, PY.run2, 'cmd');
      if (LB.sc === 'hang') {
        cst(api, 'ค้าง', 'run', 'ไม่ตอบอะไรเลย');
        if (!LB.to) { await timerRun(api, 0, 90, null, 4000); chipT(api, 'ไม่มี timeout: สคริปต์ค้างตาม (หยุดดูที่ 90 วินาที)', 'bad'); resT(api, 'ค้าง ไม่มีผล', 'bad'); tOut(api, {t: '# ไม่มีอะไรกลับมา สคริปต์รออยู่ตรงนี้', c: 'bad'}); }
        else {
          await timerRun(api, 0, 30, 30, 3000); cst(api, 'ถูก kill', 'bad', 'เกิน 30 วินาที'); M.spin = false;
          await fly(api, pipeBack('rc'), 'TimeoutExpired', 'bad', 650); slot(api, 0, 'TimeoutExpired', 'bad');
          await goLine(api, PY.exc); await zz(api, 300); await goLine(api, PY.part); slot(api, 1, 'e.stdout: ' + r.est, 'amb');
          await goLine(api, PY.log1, PY.log1 + 1); tOut(api, {t: r.log, c: 'bad'}); await goLine(api, PY.ret1); resT(api, 'ERROR', 'amb'); xpTree(api, 'ERROR');
        }
      } else {
        await timerRun(api, 0, LB.sc === 'term' ? 6 : 2, LB.to ? 30 : null, 600);
        if (LB.sc === 'ok') { await readCard(api); cst(api, 'จบปกติ', 'ok'); }
        else if (LB.sc === 'rc1') { await readCard(api); cst(api, 'จบ rc 1', 'bad'); }
        else { cst(api, LB.sc === 'term' ? 'ถูกสั่งหยุด' : 'ถูก SIGKILL', 'bad', LB.sc === 'term' ? 'SIGTERM (15)' : 'SIGKILL (9)'); M.spin = false; }
        await back(api, 'rc', String(r.rc), r.rc ? 'bad' : 'back', 0, String(r.rc), r.rc ? 'bad' : 'ok');
        if (LB.cap) { await back(api, 'out', LB.txt ? 'str' : 'bytes', 'back', 1, r.out, LB.txt ? '' : 'amb'); await back(api, 'err', LB.txt ? 'str' : 'bytes', r.rc ? 'bad' : 'back', 2, r.err, ''); }
        else { await fly(api, [[CHD.x + CHD.w, PIPE.out], [498, PIPE.out], [498, TM.y + 40], [530, TM.y + 40]], 'output ออกจอ', 'bad', 700); tOut(api, {t: '(lspci พิมพ์ลงจอตรง ๆ)', c: 'dim'}); slot(api, 1, 'None', 'bad'); slot(api, 2, 'None', 'bad'); }
        await goLine(api, PY.ifrc);
        if (r.rc) {
          await goLine(api, PY.log2, PY.log2 + 1);
          if (!LB.cap) { api.q('#x320hl').classList.add('bad'); tOut(api, {t: "AttributeError: 'NoneType' object has no attribute 'strip'", c: 'bad'}); chipT(api, 'r.stderr เป็น None เพราะไม่ใส่ capture_output', 'bad'); await zz(api, 900); api.q('#x320hl').classList.remove('bad'); resT(api, 'สคริปต์พัง', 'bad'); }
          else { tOut(api, {t: r.log, c: 'bad'}); await goLine(api, PY.ret2); resT(api, 'ERROR', 'amb'); xpTree(api, 'ERROR'); if (r.rc < 0) chipT(api, r.rc === -9 ? '-9 = SIGKILL (bash จะเห็น 137)' : '-15 = SIGTERM มีคนสั่งหยุด', 'bad'); }
        } else {
          tOut(api, {t: `# rc = 0 วัดได้ ค่าที่อ่าน${LB.pass ? 'ผ่าน' : 'ไม่ผ่าน'}เกณฑ์ของขั้นนี้`, c: LB.pass ? 'ok' : 'bad'}); if (!LB.txt) tOut(api, {t: '# r.stdout เป็น bytes ต้อง .decode() ก่อนอ่านค่า', c: 'dim'});
          resT(api, r.cls, r.cls === 'PASS' ? 'ok' : 'bad'); xpTree(api, r.cls);
        }
      }
      LB.res = r; api.side(labSide(api));
    }
  }
});
}
