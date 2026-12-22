/* สรุป Linux หน้างาน · หน้า 21 paramiko, pexpect, log และ retry
   Facts: TestBench/handbook/summary4/p21_pyauto.py (from handbook-linux/src/L9.py 9.4-9.7).
   Real computation: the RESULT line and exit code of one pcie_link step from ssh / sudo / link speed
   (book rule 0 PASS, 1 FAIL, 2 ERROR), read-before-exit-status vs the reverse, serial settings check (9600 8N1 default vs
   115200, by-id path), which buffer chunk expect() matches first with and without expect_exact(cmd), retry verdicts per
   job, the FAIL FAIL PASS rule, what survives an ssh drop or a reboot, and log lines with "try k/3" and timestamps. */
{
/* ---------- files shown in the editor (from the page) ---------- */
const FILES = {
  dut: [
    '#!/opt/station/venv/bin/python',
    'def run_on_dut(cmd, timeout=30):',
    '    c = paramiko.SSHClient()',
    '    c.load_system_host_keys()',
    '    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())',
    '    c.connect(HOST, username="admin", key_filename=KEY,',
    '              timeout=10)',
    '    try:',
    '        _, out, err = c.exec_command(cmd, timeout=timeout)',
    '        # 1) อ่าน output ให้หมดก่อน',
    '        text = out.read().decode()',
    '        # 2) แล้วค่อยถาม exit code',
    '        rc = out.channel.recv_exit_status()',
    '        return rc, text, err.read().decode()',
    '    finally:',
    '        c.close()'
  ],
  con: [
    'PORT = ("/dev/serial/by-id/usb-FTDI_FT232R_USB_UART_"',
    '        "A10K1234-if00-port0")',
    'ser = serial.Serial(PORT, baudrate=115200, timeout=0,',
    '                    exclusive=True)',
    'con = fdpexpect.fdspawn(ser.fileno(), timeout=30,',
    '                        encoding="utf-8")',
    '# หลักฐาน',
    'con.logfile_read = open(f"/data/logs/{sn}_console.log", "a")',
    'ser.reset_input_buffer()',
    'con.sendline("")      # กด Enter ให้เครื่องพิมพ์ prompt',
    'i = con.expect([r"login: ", r"ONIE:/ # ",',
    '                r"admin@sw800:~\\$ ",',
    '                pexpect.TIMEOUT, pexpect.EOF], timeout=300)',
    '',
    'def run_console(cmd, timeout=60):',
    '    con.sendline(cmd)',
    '    con.expect_exact(cmd)   # กินคำสั่งที่ echo กลับมาก่อน',
    '    con.expect(PROMPT, timeout=timeout)',
    '    return con.before.replace("\\r\\n", "\\n").strip()'
  ],
  log: [
    '2026-12-03 09:14:02,112 INFO    SN=SW8A1234570 station=tester-07',
    '2026-12-03 09:14:12,480 WARNING ssh fail (try 1/3): timed out',
    '2026-12-03 09:14:22,503 INFO    ssh ok (try 2/3)',
    '2026-12-03 09:14:23,021 ERROR   RESULT TEST=pcie_link FAIL'
  ]
};
const NAMES = {dut: 'pcie_link.py  (บน tester-07)', con: 'console ใน pcie_link.py', log: 'log ของ SW8A1234570 รอบนี้ (ตัวอย่าง)'};
const DL = {sheb: 0, def: 1, cli: 2, keys: 3, pol: 4, conn: 5, conn2: 6, try: 7, exec: 8, c1: 9, read: 10, c2: 11, rc: 12, ret: 13, fin: 14, close: 15};
const CL = {port: 0, ser: 2, ser2: 3, spawn: 4, logf: 7, reset: 8, send: 9, exp: 10, exp3: 12, def: 14, sl: 15, ee: 16, ep: 17, bef: 18};

/* ---------- layout ---------- */
let I;
const ED = {x: 502, y: 8, w: 532, max: 18, n: 18, lh: 18.4, top: 34, first: 0, hi: [-1, -1], alt: {}, f: 'dut'};
const TM = {x: 502, w: 532, max: 22, n: 10, lh: 18.6, top: 30, y: 384};
const cur = () => FILES[ED.f];
const lineY = i => ED.y + ED.top + 12 + (i - ED.first) * ED.lh;
const codePt = i => [ED.x - 6, Math.max(ED.y + 30, Math.min(ED.y + ED.top + ED.n * ED.lh - 6, lineY(i) - 4))];
const LAN = [[1.8, 4.1, .9], [1.8, 4.6, .02], [4.2, 4.6, .02], [4.2, .7, .02], [4.15, .2, .55]];
const CON = [[.7, 4.1, 2.82], [.7, 4.9, .02], [4.85, 4.9, .02], [4.85, .7, .02], [4.82, .2, .55]];
const CORR = 247;
const P3 = a => a.map(p => I.P(...p));
const PC = [90, 150];
const toPC = i => { const [x, y] = codePt(i); return [[x, y], [498, y], [498, CORR], [PC[0], CORR], PC]; };
const fromPC = i => toPC(i).reverse();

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

function layout(api, n) {
  ED.n = n;
  const eh = ED.top + ED.n * ED.lh + 6;
  api.q('#x321edp').setAttribute('height', eh.toFixed(1));
  TM.y = ED.y + eh + 8; TM.n = Math.min(TM.max, Math.floor((604 - TM.y - TM.top) / TM.lh));
  api.q('#x321tmp').setAttribute('y', TM.y.toFixed(1)); api.q('#x321tmp').setAttribute('height', (604 - TM.y).toFixed(1));
  api.q('#x321tmb').setAttribute('y', TM.y.toFixed(1)); api.q('#x321tmt').setAttribute('y', (TM.y + 16).toFixed(1));
  for (let i = 0; i < TM.max; i++) { const e = api.q('#x321t' + i); e.setAttribute('y', (TM.y + TM.top + 12 + i * TM.lh).toFixed(1)); e.style.display = i < TM.n ? '' : 'none'; }
  for (let r = 0; r < ED.max; r++) { api.q('#x321c' + r).style.display = r < ED.n ? '' : 'none'; api.q('#x321n' + r).style.display = r < ED.n ? '' : 'none'; }
  TL = TL.slice(-TM.n); tR(api); edR(api);
}

function edR(api) {
  for (let r = 0; r < ED.max; r++) {
    const i = ED.first + r, t = api.q('#x321c' + r), n = api.q('#x321n' + r); if (!t) return;
    const F = cur(), s = r < ED.n && i < F.length ? (ED.alt[i] ?? F[i]) : '';
    t.innerHTML = HL[ED.f](s); n.textContent = r < ED.n && i < F.length ? i + 1 : '';
    t.setAttribute('class', 'x321-cd' + (ED.f === 'log' ? ' lg' : '') + (i >= ED.hi[0] && i <= ED.hi[1] ? ' on' : '') + (ED.alt[i] != null ? ' alt' : ''));
  }
  const h = api.q('#x321hl'), a = Math.max(ED.hi[0], ED.first), b = Math.min(ED.hi[1], ED.first + ED.n - 1);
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
  const t = api.q('#x321edt'); t.textContent = NAMES[f];
  layout(api, n ?? (f === 'log' ? 6 : 18));
  t.classList.add('on'); await zz(api, 300); t.classList.remove('on');
}


/* ---------- terminal ---------- */
let TL = [], tTok = 0;
function tR(api) {
  for (let i = 0; i < TM.max; i++) { const e = api.q('#x321t' + i); if (!e) return; const l = i < TM.n ? TL[i] : null; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x321-tl ' + (l?.c || '')); }
  const c = api.q('#x321tc'), k = Math.max(0, TL.length - 1);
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

/* ---------- colours for the editor ---------- */
function hlPy(line) {
  if (/^#!/.test(line)) return `<tspan class="c">${E(line)}</tspan>`;
  const re = /(#.*$|[rf]?"[^"]*"|(?<=def )\w+|\b(?:def|try|finally|return|True|False|None)\b|\b(?:paramiko|serial|pexpect|fdpexpect|con|ser|c|out|err|open)\b|\b\d+\b)/g;
  let o = '', last = 0, m;
  while ((m = re.exec(line))) {
    o += E(line.slice(last, m.index));
    const t = m[0], c = t[0] === '#' ? 'c' : /^[rf]?"/.test(t) ? 'str' : /^\d/.test(t) ? 'num' : /^(def|try|finally|return|True|False|None)$/.test(t) ? 'k' : /^(paramiko|serial|pexpect|fdpexpect|con|ser|c|out|err|open)$/.test(t) ? 'v' : 'fn';
    o += `<tspan class="${c}">${E(t)}</tspan>`; last = m.index + t.length;
  }
  return o + E(line.slice(last));
}
function hlLog(line) {
  const m = /^(\S+ \S+) (\S+)(\s+)(.*)$/.exec(line); if (!m) return E(line);
  const c = m[2] === 'ERROR' ? 'er' : m[2] === 'WARNING' ? 'wa' : 'in';
  return `<tspan class="c2">${E(m[1])}</tspan> <tspan class="${c}">${E(m[2])}</tspan>${m[3]}${E(m[4])}`;
}
const HL = {dut: hlPy, con: hlPy, log: hlLog};

/* ---------- moving things ---------- */
const M = {lan: false, con: false, ph: 0, blink: 0, act: false};
function frame(api, dt) {
  M.ph += dt * .0005; M.blink += dt;
  const L = P3(LAN), C = P3(CON);
  for (let j = 0; j < 4; j++) {
    const a = api.q('#x321d' + j), b = api.q('#x321e' + j), back = j % 2 === 1, t = ((M.ph + j / 4) % 1);
    if (a) { if (M.lan) { api.at(a, ptAt(L, back ? 1 - t : t)); a.style.opacity = 1; a.setAttribute('class', 'x321-dot ' + (back ? 'g' : 'y')); } else a.style.opacity = 0; }
    if (b) { if (M.con) { api.at(b, ptAt(C, back ? 1 - t : t)); b.style.opacity = 1; b.setAttribute('class', 'x321-dot ' + (back ? 'g' : 'y')); } else b.style.opacity = 0; }
  }
  api.q('#x321hdd')?.setAttribute('class', 'x321-led amb ' + (Math.floor(M.blink / (M.lan || M.con ? 200 : 650)) % 2 === 0 ? 'on' : ''));
  api.q('#x321sys')?.setAttribute('class', 'x321-led g on');
  api.q('#x321act')?.setAttribute('class', 'x321-led g ' + ((M.act || M.lan) && Math.floor(M.blink / 160) % 2 ? 'on' : ''));
  api.qa('.x321-pl').forEach((e, k) => e.setAttribute('class', 'x321-pl x321-led g ' + ((k % 3 !== 2) && Math.floor((M.blink + k * 230) / 520) % 3 ? 'on' : '')));
  const c = api.q('#x321tc'); if (c) c.style.opacity = Math.floor(M.blink / 520) % 2 ? 0 : 1;
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
const ambientForever = api => quiet((async () => { for (;;) { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } })());
function pk(api, t, c) { const g = api.q('#x321pk'); g.querySelector('text').textContent = t; g.setAttribute('class', 'x321-pk ' + (c || '')); const w = Math.min(300, t.length * 7.4 + 16); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
async function fly(api, pts, t, c, ms = 1000) {
  const ok = live(), g = pk(api, t, c);
  await api.along(g, pts, ms, true); if (!ok()) { g.style.opacity = 0; throw 'cut'; }
  g.style.opacity = 0;
}
const chipB = (api, x, y, t, c) => { api.chip(x, y, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); if (w && x + w > 494) ch.setAttribute('transform', `translate(${Math.max(4, 494 - w).toFixed(1)},${(y - 14).toFixed(1)})`); };
const chipT = (api, t, c) => chipB(api, 200, 24, t, c);
let nLog = 0;
const lg = (api, a, b, v, c) => api.log([++nLog, a, b, `<code class="${c || ''}">${E(v)}</code>`]);
const half = a => a.slice(0, Math.ceil(a.length / 2) + 1);
// ssh round trip code line -> PC -> LAN -> SW-800 and back
async function ssh(api, line, out, back, c = '', ms = 900) {
  M.lan = true; await fly(api, toPC(line), out.length > 20 ? 'ssh' : out, '', 700); lg(api, `บรรทัด ${line + 1}`, 'tester-07', out);
  await fly(api, P3(LAN), out, '', ms); lg(api, 'tester-07', 'SW-800', out); M.act = true;
  if (back == null) return;
  await fly(api, P3(LAN).reverse(), back, c || 'back', ms); M.act = false; lg(api, 'SW-800', 'tester-07', back, c === 'bad' ? 'bad' : '');
}
async function sshFail(api, line, why = 'timed out') {
  M.lan = true; await fly(api, toPC(line), 'connect', '', 600);
  const P = P3(LAN); await fly(api, half(P), 'connect', '', 600);
  pk(api, 'ไม่ตอบ', 'bad'); await zz(api, 700); api.q('#x321pk').style.opacity = 0; lg(api, 'tester-07', 'SW-800', 'ssh: ' + why, 'bad');
}
async function serial(api, line, out, back, c = '', ms = 900) {
  M.con = true; await fly(api, toPC(line), out, '', 650); await fly(api, P3(CON), out, '', ms); lg(api, 'tester-07', 'console SW-800', out); M.act = true;
  if (back == null) return;
  await fly(api, P3(CON).reverse(), back, c || 'back', ms); M.act = false; lg(api, 'console SW-800', 'tester-07', back, c === 'bad' ? 'bad' : '');
}

/* ---------- scene ---------- */
function drawScene() {
  const {cbox, P, pts} = I, f = v => v.toFixed(1);
  let s = I.grid(-2, 13, -4, 7);
  // tester-07 (front faces down-left)
  const Y = 4.1, fy = (x1, x2, z1, z2, st, y = Y) => `<polygon points="${pts([[x1, y, z1], [x2, y, z1], [x2, y, z2], [x1, y, z2]])}" style="${st}"/>`;
  s += cbox(0, 0, 0, 2.4, 4.1, 4.6, '#3a3f47');
  s += fy(.2, 2.2, .3, 4.3, 'fill:#2c3036;stroke:#1a1d21;stroke-width:1');
  for (let j = 0; j < 2; j++) s += fy(.4, 2.0, 3.9 - j * .5, 3.55 - j * .5, 'fill:#23272c;stroke:#555c64;stroke-width:.8');
  s += fy(.45, .95, 2.7, 2.95, 'fill:#0d0f11;stroke:#b8bec4;stroke-width:1') + fy(1.1, 1.6, 2.7, 2.95, 'fill:#0d0f11;stroke:#b8bec4;stroke-width:1');
  s += fy(1.55, 2.05, .7, 1.1, 'fill:#0d0f11;stroke:#b8bec4;stroke-width:1');
  const [bx, by] = P(1.2, Y, 2.1), [hx, hy] = P(1.75, Y, 2.1);
  s += `<circle cx="${f(bx)}" cy="${f(by)}" r="4.5" style="fill:#1a1d21;stroke:#9aa1a8;stroke-width:1.2"/><circle id="x321hdd" class="x321-led amb" cx="${f(hx)}" cy="${f(hy)}" r="2.4"/>`;
  // SW-800: 1U switch, front faces down-left
  const SY = .2;
  s += cbox(3.6, -3.0, 0, 8.0, 3.2, 1.2, '#2d3238');
  s += fy(3.62, 11.58, .05, 1.15, 'fill:#262a2f;stroke:#14171a;stroke-width:.8', SY);
  s += fy(3.85, 4.4, .25, .85, 'fill:#0d0f11;stroke:#c9ced3;stroke-width:1', SY) + fy(4.6, 5.15, .25, .85, 'fill:#0d0f11;stroke:#5fa8ff;stroke-width:1.2', SY);
  s += fy(5.3, 5.55, .45, .65, 'fill:#0d0f11;stroke:#9aa1a8;stroke-width:.8', SY);
  const [sx, sy] = P(5.85, SY, .85), [ax, ay] = P(5.85, SY, .45);
  s += `<circle id="x321sys" class="x321-led g on" cx="${f(sx)}" cy="${f(sy)}" r="2.2"/><circle id="x321act" class="x321-led g" cx="${f(ax)}" cy="${f(ay)}" r="2.2"/>`;
  for (let j = 0; j < 8; j++) { const x = 6.2 + j * .66; s += fy(x, x + .58, .22, .98, 'fill:#a3a9af;stroke:#5c6268;stroke-width:.7', SY) + fy(x + .07, x + .51, .32, .88, 'fill:#15181b', SY); const [lx, ly] = P(x + .29, SY, 1.06); s += `<circle class="x321-pl x321-led g" cx="${f(lx)}" cy="${f(ly)}" r="1.4"/>`; }
  const [m1x, m1y] = P(4.12, SY, .95), [c1x, c1y] = P(4.88, SY, .95);
  s += `<text class="x321-silk" x="${f(m1x)}" y="${f(m1y - 3)}" text-anchor="middle">MGMT</text><text class="x321-silk" x="${f(c1x + 4)}" y="${f(c1y - 3)}" text-anchor="middle">CON</text>`;
  // cables: LAN (blue) to MGMT, USB-serial (black) to CON
  s += `<polyline class="x321-lan" points="${pts(LAN)}"/><polyline class="x321-con" points="${pts(CON)}"/>`;
  for (let j = 0; j < 4; j++) s += `<circle id="x321d${j}" class="x321-dot" r="3.4" style="opacity:0"/><circle id="x321e${j}" class="x321-dot" r="3.4" style="opacity:0"/>`;
  // labels
  s += `<text class="nm" x="14" y="206">tester-07</text><text class="sb" x="14" y="222">รัน pcie_link.py</text>`;
  s += `<text class="nm" x="330" y="96">SW-800  (DUT)</text><text class="x321-lb" x="330" y="114">10.0.7.12</text>`;
  s += `<text class="x321-lb b" x="96" y="238">LAN ใช้ ssh</text><text class="x321-lb" x="196" y="238">สาย console</text>`;
  s += `<g id="x321ln"></g><g id="x321xp"></g>`;
  // editor
  s += `<rect id="x321edp" class="x321-pan" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="370" rx="8"/><rect class="x321-bar" x="${ED.x}" y="${ED.y}" width="${ED.w}" height="24" rx="8"/><text class="x321-ttl" id="x321edt" x="${ED.x + 12}" y="${ED.y + 17}"></text>`;
  s += `<rect id="x321hl" class="x321-hl" x="${ED.x + 2}" width="${ED.w - 4}" y="0" height="0" style="opacity:0"/>`;
  for (let r = 0; r < ED.max; r++) { const y = ED.y + ED.top + 12 + r * ED.lh; s += `<text class="x321-ln" id="x321n${r}" x="${ED.x + 24}" y="${y.toFixed(1)}" text-anchor="end"></text><text class="x321-cd" id="x321c${r}" x="${ED.x + 31}" y="${y.toFixed(1)}"></text>`; }
  // terminal
  s += `<rect id="x321tmp" class="x321-pan" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="220" rx="8"/><rect id="x321tmb" class="x321-bar" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="8"/><text id="x321tmt" class="x321-ttl" x="${TM.x + 12}" y="${TM.y + 16}">terminal บน tester-07  (tdev@tester-07:/opt/station)</text>`;
  for (let i = 0; i < TM.max; i++) s += `<text class="x321-tl" id="x321t${i}" x="${TM.x + 12}" y="0"></text>`;
  s += `<rect id="x321tc" class="x321-car" x="0" y="0" width="8" height="15"/>`;
  s += `<g id="x321pk" class="x321-pk" style="opacity:0"><rect x="-30" y="-12" height="24" rx="5"/><text y="4.5" text-anchor="middle"></text></g>`;
  return s;
}

/* ---------- middle-left lane (y 256-436) ---------- */
const LY = 258;
function ln(api, h) { api.q('#x321ln').innerHTML = h; }
function laneFlow(api, on = -1, res = '', rc = '') {
  const bx = (k, x, w, a, b) => `<g class="x321-bx ${on === k ? 'on' : ''}"><rect x="${x}" y="${LY}" width="${w}" height="54" rx="8"/><text class="x321-bt" x="${x + w / 2}" y="${LY + 22}" text-anchor="middle">${a}</text><text class="x321-mo" x="${x + w / 2}" y="${LY + 42}" text-anchor="middle">${b}</text></g>`;
  let s = bx(0, 10, 142, 'station software', 'เรียกทีละ step') + bx(1, 176, 142, 'pcie_link.py', 'บน tester-07') + bx(2, 348, 142, 'SW-800', 'sudo lspci -vv');
  s += `<path class="x321-ar" d="M152,${LY + 27} L172,${LY + 27}"/><path class="x321-ar b" d="M318,${LY + 27} L344,${LY + 27}"/><text class="x321-pl" x="331" y="${LY + 19}" text-anchor="middle">ssh</text>`;
  s += `<path class="x321-ar" d="M247,${LY + 56} L247,${LY + 80}"/>`;
  s += `<g class="x321-bx ${on === 3 ? 'on' : ''} ${res}"><rect x="60" y="${LY + 82}" width="374" height="58" rx="8"/><text id="x321rl" class="x321-mo b" x="247" y="${LY + 104}" text-anchor="middle">${res ? E(rc) : 'RESULT ... บรรทัดเดียว'}</text><text class="x321-mo" x="247" y="${LY + 126}" text-anchor="middle">${res ? 'exit code ' + {pass: 0, fail: 1, err: 2}[res] : 'exit code 0 / 1 / 2'}</text></g>`;
  s += `<text class="x321-sd bad" x="10" y="${LY + 166}">0 PASS  1 FAIL  2 ERROR เป็นกติกาของหนังสือ ต้องถามพี่ว่าสถานีจริงอ่านแบบไหน</text>`;
  ln(api, s);
}
const BOARDS = [['SW8A1234567', 'PASS speed=32GT/s width=x4', 0], ['SW8A1234570', 'FAIL speed=16GT/s width=x4', 1], ['SW8A1234571', 'ERROR ssh: timed out', 2]];
function laneBoards(api, on = -1, upto = 3) {
  let s = `<text class="x321-xh" x="10" y="${LY + 12}">สามบอร์ด สามผล (ตัวอย่าง)</text>`;
  BOARDS.forEach(([sn, r, rc], k) => { if (k >= upto) return; const y = LY + 24 + k * 50, c = ['ok', 'bad', 'amb'][k]; s += `<g class="x321-rw ${c} ${on === k ? 'on' : ''}"><rect x="10" y="${y}" width="480" height="44" rx="6"/><text class="x321-mo b" x="22" y="${y + 18}">${sn}</text><text class="x321-mo ${c}" x="22" y="${y + 36}">${E(r)}</text><text class="x321-rc ${c}" x="476" y="${y + 30}" text-anchor="end">echo $? = ${rc}</text></g>`; });
  ln(api, s);
}
const BAUD = {115200: 'ตรงกับ console อ่านออก', 9600: 'ค่าเริ่มต้น 9600 8N1 ไม่ตรง อ่านไม่ออก'};
const EXP = ['login: ', 'ONIE:/ # ', 'admin@sw800:~\\$ ', 'pexpect.TIMEOUT', 'pexpect.EOF'];
function laneSer(api, o = {}) {
  const baud = o.baud || 115200, byid = o.byid !== false;
  let s = `<g class="x321-bx"><rect x="10" y="${LY}" width="232" height="176" rx="8"/><text class="x321-bt" x="22" y="${LY + 22}">serial.Serial</text>`;
  const row = (y, a, b, ok, hot) => `<g class="x321-kv ${hot ? 'on' : ''}"><rect x="18" y="${y - 15}" width="216" height="40" rx="5"/><text class="x321-mo" x="26" y="${y}">${a}</text><text class="x321-sd ${ok ? 'ok' : 'bad'}" x="26" y="${y + 18}">${b}</text></g>`;
  s += row(LY + 52, byid ? '/dev/serial/by-id/usb-FTDI…' : '/dev/ttyUSB0', byid ? 'ชื่อคงที่ตามตัวสาย' : 'เลขเปลี่ยนตามลำดับที่เสียบ', byid, o.hot === 'port');
  s += row(LY + 98, 'baudrate=' + baud, BAUD[baud], baud === 115200, o.hot === 'baud');
  s += row(LY + 144, 'exclusive=True', 'โปรแกรมอื่นเปิดพอร์ตนี้ซ้ำไม่ได้', true, o.hot === 'ex') + '</g>';
  s += `<g class="x321-bx"><rect x="254" y="${LY}" width="236" height="176" rx="8"/><text class="x321-bt" x="266" y="${LY + 22}">con.expect([...])</text>`;
  EXP.forEach((e, k) => { const y = LY + 32 + k * 25; s += `<g class="x321-ex ${o.i === k ? 'on' : ''} ${k > 2 ? 'sp' : ''}"><rect x="262" y="${y}" width="220" height="22" rx="4"/><text class="x321-mo" x="270" y="${y + 16}">${k}</text><text class="x321-mo" x="290" y="${y + 16}">${E(e)}</text></g>`; });
  s += `<text id="x321ei" class="x321-sd" x="266" y="${LY + 170}">${o.i != null ? 'i = ' + o.i + (o.i === 3 ? ' รอเกินเวลา' : o.i === 4 ? ' สายหลุด' : ' เจอ prompt นี้') : 'timeout=300 สำหรับรอบูต'}</text></g>`;
  ln(api, s);
}
const RETRY = [['ssh เข้า DUT ตอนเพิ่งบูต', 'ได้ sshd ยังไม่ขึ้นเป็นเรื่องปกติ', 1], ['รอ prompt ของ console', 'ไม่ต้อง ตั้ง timeout ยาวพอ', 0], ['ค่าที่วัดแล้วไม่ผ่านเกณฑ์', 'ไม่ได้ วัดซ้ำจนผ่าน = ซ่อนของเสีย', -1], ['เขียน EEPROM, ONIE ติดตั้ง NOS', 'ไม่ได้ อาจทับข้อมูลหรือค้างครึ่งทาง', -1]];
function laneRetry(api, on = -1, seq = null) {
  let s = `<text class="x321-xh" x="10" y="${LY + 12}">งานไหน retry ได้</text>`;
  RETRY.forEach(([a, b, v], k) => { const y = LY + 22 + k * 28, c = v > 0 ? 'ok' : v < 0 ? 'bad' : 'amb'; s += `<g class="x321-kv ${on === k ? 'on' : ''}"><rect x="10" y="${y}" width="480" height="24" rx="4"/><text class="x321-sd" x="18" y="${y + 17}" style="fill:var(--ink)">${a}</text><text class="x321-sd ${c}" x="250" y="${y + 17}">${b}</text></g>`; });
  if (seq) { s += `<text class="x321-sd" x="10" y="${LY + 160}">ใน log:</text>`; seq.forEach((r, k) => { const x = 70 + k * 74, c = r === 'PASS' ? 'ok' : 'bad'; s += `<g class="x321-rw ${c} on"><rect x="${x}" y="${LY + 144}" width="64" height="24" rx="6"/><text class="x321-mo ${c} b" x="${x + 32}" y="${LY + 161}" text-anchor="middle">${r}</text></g>`; }); s += `<text class="x321-sd bad" x="${70 + seq.length * 74}" y="${LY + 161}">ไม่นับว่าผ่าน แจ้งพี่</text>`; }
  ln(api, s);
}

/* ---------- lower-left explainer (y 446-600) ---------- */
const XP = {x: 10, y: 446, w: 482};
function xp(api, h) { api.q('#x321xp').innerHTML = h; }
const head = t => `<text class="x321-xh" x="${XP.x}" y="${XP.y + 14}">${t}</text>`;
function xpWin(api) {
  let s = head('อ่าน output ก่อน แล้วค่อยถาม exit code');
  [['out.read() ก่อน', 'ได้ output แล้วได้ rc'], ['recv_exit_status() ก่อน', 'หน้าต่างของ channel เต็ม ค้าง']].forEach(([a, b], k) => {
    const y = XP.y + 30 + k * 60;
    s += `<g class="x321-wn ${k ? 'bad' : 'ok'}"><text class="x321-mo b" x="${XP.x}" y="${y + 12}">${a}</text><rect x="${XP.x + 200}" y="${y}" width="200" height="18" rx="4"/><rect id="x321wf${k}" class="f" x="${XP.x + 200}" y="${y}" width="0" height="18" rx="4"/><text class="x321-sd" x="${XP.x + 410}" y="${y + 13}">หน้าต่าง</text><text id="x321ws${k}" class="x321-sd ${k ? 'bad' : 'ok'}" x="${XP.x}" y="${y + 36}">${b}</text></g>`;
  });
  xp(api, s);
}
const wset = (api, k, v, t) => { const f = api.q('#x321wf' + k); if (f) f.setAttribute('width', (200 * Math.max(0, Math.min(1, v))).toFixed(1)); if (t != null) api.q('#x321ws' + k).textContent = t; };
async function winRun(api, k, ms) { const ok = live(); await api.tween(ms, (e, p) => { if (!ok()) return; if (k === 0) wset(api, 0, .55 * Math.abs(Math.sin(p * Math.PI * 3))); else wset(api, 1, Math.min(1, p * 1.25)); }); if (!ok()) throw 'cut'; }
const ERRT = [['ERROR ssh: timed out', 'IP ไม่ตอบ ping และดู console ว่าบูตเสร็จหรือยัง'], ['ERROR BadHostKeyException', 'DUT ใหม่ใช้ IP เดิม ssh-keygen -R 10.0.7.12'], ['ERROR rc=0 แต่ regex ไม่เจอ', 'ไม่มี LnkSta ลองรัน sudo lspci เอง'], ['FAIL speed=16GT/s', 'ลิงก์ตกจาก Gen5 เหลือ Gen4 ไล่ต่อตามเรื่อง PCIe']];
function xpErr(api, on = -1) {
  let s = head('ผลที่ได้ แปลว่าอะไร ทำอะไรต่อ');
  ERRT.forEach(([a, b], k) => { const y = XP.y + 24 + k * 32; s += `<g class="x321-kv ${on === k ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="${XP.w}" height="28" rx="4"/><text class="x321-mo b ${k === 3 ? 'bad' : 'amb'}" x="${XP.x + 8}" y="${y + 18}">${a}</text><text class="x321-sd" x="${XP.x + 206}" y="${y + 18}">${b}</text></g>`; });
  xp(api, s);
}
const CHUNKS = [['boot log', 'old'], ['admin@sw800:~$', 'stale'], ['show version', 'echo'], ['SONiC ...', 'out'], ['admin@sw800:~$', 'real']];
function xpBuf(api, mode = '') {
  let s = head('expect() อ่าน buffer จากซ้าย หยุดที่ตัวแรกที่ตรง pattern');
  let x = XP.x; const xs = [];
  CHUNKS.forEach(([t, k], j) => { const w = [70, 116, 100, 78, 116][j]; s += `<g class="x321-ck ${k} ${mode === 'bad' && j === 1 ? 'hit' : ''} ${mode === 'good' && j === 4 ? 'hit' : ''} ${mode === 'good' && j === 2 ? 'eat' : ''}"><rect x="${x}" y="${XP.y + 28}" width="${w - 6}" height="30" rx="5"/><text class="x321-mo" x="${x + (w - 6) / 2}" y="${XP.y + 48}" text-anchor="middle">${E(t)}</text></g>`; xs.push(x + (w - 6) / 2); x += w; });
  if (mode === 'bad' || mode === '') s += `<path class="x321-pt bad" d="M${xs[1]},${XP.y + 62} L${xs[1]},${XP.y + 80}"/><text class="x321-sd bad" x="${XP.x}" y="${XP.y + 98}">expect(PROMPT) อย่างเดียว: เจอ prompt เก่าก่อน before ว่าง</text>`;
  if (mode === 'good' || mode === '') s += `<path class="x321-pt ok" d="M${xs[4]},${XP.y + 62} L${xs[4]},${XP.y + 80}"/><text class="x321-sd ok" x="${XP.x}" y="${XP.y + 122}">expect_exact(cmd) กินคำสั่งที่ echo กลับก่อน แล้ว expect(PROMPT) ได้ตัวจริง</text>`;
  s += `<text class="x321-sd" x="${XP.x}" y="${XP.y + 146}">reset_input_buffer() ล้างได้แค่ที่ยังอยู่ในพอร์ต และ console ขึ้นบรรทัดด้วย \\r\\n</text>`;
  xp(api, s);
}
const KEEP = [['ssh ธรรมดา', 'ตาย', 'ตาย', 'คำสั่งสั้น'], ['tmux', 'อยู่', 'ตาย', 'debug งานยาวด้วยมือ'], ['nohup ... > ไฟล์ 2>&1 &', 'อยู่', 'ตาย', 'งานยาวครั้งเดียว'], ['systemd unit', 'อยู่', 'ตั้งได้', 'งานประจำของสถานี']];
function xpKeep(api, on = -1, ev = '') {
  let s = head('งานยาวไม่หลุดตาม ssh') + `<text class="x321-sl" x="${XP.x + 196}" y="${XP.y + 32}">ssh หลุด</text><text class="x321-sl" x="${XP.x + 270}" y="${XP.y + 32}">รีบูต</text><text class="x321-sl" x="${XP.x + 336}" y="${XP.y + 32}">เหมาะกับ</text>`;
  KEEP.forEach(([a, b, c, d], k) => { const y = XP.y + 38 + k * 26; const cl = v => v === 'ตาย' ? 'bad' : 'ok'; s += `<g class="x321-kv ${on === k ? 'on' : ''}"><rect x="${XP.x}" y="${y}" width="${XP.w}" height="24" rx="4"/><text class="x321-mo b" x="${XP.x + 8}" y="${y + 17}">${E(a)}</text><text class="x321-sd ${cl(b)} ${ev === 'ssh' ? 'big' : ''}" x="${XP.x + 196}" y="${y + 17}">${b}</text><text class="x321-sd ${cl(c)} ${ev === 'boot' ? 'big' : ''}" x="${XP.x + 270}" y="${y + 17}">${c}</text><text class="x321-sd" x="${XP.x + 336}" y="${y + 17}">${d}</text></g>`; });
  s += `<text class="x321-sd bad" x="${XP.x}" y="${XP.y + 154}">งานทดสอบตั้ง Restart=no  ดูผลด้วย journalctl -u</text>`;
  xp(api, s);
}

/* ---------- real rules ---------- */
// one pcie_link step on one board, book rule: exit 0 PASS, 1 FAIL, 2 ERROR
function stepRun(o) {
  // o: {sn, ssh: 'ok'|'boot'|'down'|'hostkey', sudo, speed: 32|16, retry: bool, order: 'read'|'status'}
  const log = [], tries = o.retry ? 3 : 1; let t = 0;
  const ts = () => { const s0 = 2.112 + t, m = 14 + Math.floor(s0 / 60), sec = s0 % 60; return `2026-12-03 09:${String(m).padStart(2, '0')}:${sec.toFixed(3).padStart(6, '0').replace('.', ',')}`; };
  const L = (lv, m) => log.push({t: `${ts()} ${lv.padEnd(7)} ${m}`, c: lv === 'ERROR' ? 'bad' : lv === 'WARNING' ? 'may' : ''});
  L('INFO', `SN=${o.sn} station=tester-07`);
  const done = (res, msg, rc) => { L(res === 'PASS' ? 'INFO' : 'ERROR', `RESULT TEST=pcie_link ${res}`); return {log, res, rc, line: `RESULT SN=${o.sn} TEST=pcie_link ${res} ${msg}`.trim(), tries: nt}; };
  let nt = 0, ok = false;
  if (o.ssh === 'hostkey') { nt = 1; t += .4; return done('ERROR', 'BadHostKeyException', 2); }
  for (let k = 1; k <= tries; k++) {
    nt = k;
    const up = o.ssh === 'ok' || (o.ssh === 'boot' && k >= 2);
    if (up) { t += k > 1 ? 10.023 : .3; if (k > 1) L('INFO', `ssh ok (try ${k}/${tries})`); ok = true; break; }
    t += 10.368; L('WARNING', `ssh fail (try ${k}/${tries}): timed out`);
  }
  if (!ok) return done('ERROR', 'ssh: timed out', 2);
  if (o.order === 'status') return {log, res: 'HANG', rc: null, line: '(ค้าง ไม่มี RESULT จน station software ตัดเวลา)', tries: nt};
  t += .518;
  if (!o.sudo) return done('ERROR', 'rc=0 no LnkSta', 2);
  return o.speed === 32 ? done('PASS', 'speed=32GT/s width=x4', 0) : done('FAIL', 'speed=16GT/s width=x4', 1);
}
// buffer: which chunk does the next expect match
function bufMatch(stale, exact) {
  const ch = (stale ? CHUNKS : CHUNKS.filter(c => c[1] !== 'stale')).map(c => c[0]);
  let pos = 0; const steps = [];
  if (exact) { const j = ch.indexOf('show version', pos); steps.push({what: 'expect_exact(cmd)', hit: j, before: ch.slice(pos, j).join(' ')}); pos = j + 1; }
  const j = ch.indexOf('admin@sw800:~$', pos); steps.push({what: 'expect(PROMPT)', hit: j, before: ch.slice(pos, j).join(' ')});
  return {ch, steps, before: steps[steps.length - 1].before};
}
function retryVerdict(job, seq) {
  const allowed = RETRY[job][2] > 0;
  if (job === 2) return seq.includes('FAIL') ? {t: 'ไม่นับว่าผ่าน มี FAIL ในบันทึก ต้องบันทึกผลทุกรอบ ไม่เขียนทับ และแจ้งพี่', c: 'bad'} : {t: 'ผ่านตั้งแต่รอบแรก ไม่มีอะไรต้องวัดซ้ำ', c: 'ok'};
  if (!allowed) return {t: job === 1 ? 'ไม่ต้อง retry ตั้ง timeout ยาวพอ ส่ง Enter ซ้ำอาจไปกดเมนู GRUB' : 'ห้าม retry อาจทับข้อมูลหรือค้างครึ่งทาง หยุดแล้วแจ้งพี่', c: 'bad'};
  const k = seq.indexOf('PASS');
  return k < 0 ? {t: `ไม่สำเร็จทั้ง ${seq.length} รอบ ผลคือ ERROR`, c: 'bad'} : {t: `เข้าได้ในรอบที่ ${k + 1}/${seq.length} retry ได้เพราะเป็นเหตุชั่วคราว และ log ทุกรอบ`, c: 'ok'};
}

/* ---------- cards ---------- */
let D0 = {x: true, order: 'read', sudoAsk: false};
function cardDut(api) {
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(D0[k]) === String(v)}">${t}</button>`;
  const r = !D0.x ? ['126', 'bash: ./pcie_link.py: Permission denied', 'ลืม chmod +x ไฟล์จึงรันไม่ได้ ยังไม่ได้เข้าเครื่องเลย'] : D0.sudoAsk ? ['ค้าง', 'sudo บน DUT ถามรหัส ไม่มีใครตอบ', 'ค้างจนหมด timeout ของ exec_command ผลเป็น ERROR'] : D0.order === 'status' ? ['ค้าง', 'recv_exit_status() รอ แต่ไม่มีใครอ่าน output', 'output ยาวเกินหน้าต่างของ channel ตัวลูกเขียนต่อไม่ได้ สคริปต์ค้าง'] : ['0', 'RESULT SN=SW8A1234567 TEST=pcie_link PASS speed=32GT/s width=x4', 'อ่าน output หมดแล้วจึงถาม exit code ได้ผลครบ'];
  api.cardA('สั่งรัน pcie_link.py', 'ลองเปลี่ยนทีละอย่าง', `<div class="x321-row"><b>สิทธิ์ไฟล์</b><div class="defs" style="padding:4px 0">${b('x', true, 'chmod +x แล้ว')}${b('x', false, 'ลืม chmod +x')}</div></div>
   <div class="x321-row"><b>ลำดับใน run_on_dut</b><div class="defs" style="padding:4px 0">${b('order', 'read', 'out.read() ก่อน')}${b('order', 'status', 'recv_exit_status() ก่อน')}</div></div>
   <div class="x321-row"><b>sudo บน DUT</b><div class="defs" style="padding:4px 0">${b('sudoAsk', false, 'ไม่ถามรหัส')}${b('sudoAsk', true, 'ถามรหัส')}</div></div>
   <pre class="x321-pre">$ ./pcie_link.py SW8A1234567\n${E(r[1])}\n$ echo $?\n${E(r[0] === 'ค้าง' ? '(ยังไม่จบ)' : r[0])}</pre><p class="defnote">${r[0] === '0' ? '' : `<b class="x321-hot">${r[0] === 'ค้าง' ? 'ค้าง' : 'exit 126'}</b> `}${E(r[2])}</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; D0[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; cardDut(api); if (x.dataset.k === 'order') { xpWin(api); wset(api, 0, .3); wset(api, 1, D0.order === 'status' ? 1 : .2); } };
}
let R1 = {ssh: 'ok', sudo: true, speed: 32};
function cardRes(api) {
  const r = stepRun({sn: 'SW8A1234567', ...R1, retry: false, order: 'read'});
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(R1[k]) === String(v)}">${t}</button>`;
  const todo = r.line.includes('timed out') ? 0 : r.line.includes('BadHostKey') ? 1 : r.line.includes('LnkSta') ? 2 : r.res === 'FAIL' ? 3 : -1;
  api.cardA('RESULT ของหนึ่งบอร์ด', 'เลือกสิ่งที่เกิดขึ้นจริง', `<div class="x321-row"><b>ssh</b><div class="defs" style="padding:4px 0">${b('ssh', 'ok', 'เข้าได้')}${b('ssh', 'down', 'ไม่ตอบ')}${b('ssh', 'hostkey', 'host key ไม่ตรง')}</div></div>
   <div class="x321-row"><b>คำสั่งบน DUT</b><div class="defs" style="padding:4px 0">${b('sudo', true, 'sudo lspci -vv')}${b('sudo', false, 'lspci -vv ไม่มี sudo')}</div></div>
   <div class="x321-row"><b>ลิงก์ที่อ่านได้</b><div class="defs" style="padding:4px 0">${b('speed', 32, '32GT/s x4')}${b('speed', 16, '16GT/s x4')}</div></div>
   <pre class="x321-pre">$ ./pcie_link.py SW8A1234567\n${E(r.line)}\n$ echo $?\n${r.rc}</pre>
   <p class="defnote">${api.res(r.res, r.res === 'PASS' ? 'ok' : r.res === 'FAIL' ? 'bad' : 'may')} ${todo >= 0 ? E(ERRT[todo][1]) : 'ลิงก์ได้ 32GT/s กว้าง x4 ตามตัวอย่าง'}${r.res === 'ERROR' ? ' และ ERROR ไม่ใช่บอร์ดเสีย' : ''}</p>`);
  xpErr(api, todo);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; R1[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; cardRes(api); };
}
let B2 = {stale: true, exact: false, baud: 115200, byid: true};
function cardBuf(api) {
  const m = bufMatch(B2.stale, B2.exact);
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(B2[k]) === String(v)}">${t}</button>`;
  api.cardA('console กับ buffer ของ pexpect', 'ลองเปลี่ยนแล้วดูว่า expect เจออะไร', `<div class="x321-row"><b>baudrate</b><div class="defs" style="padding:4px 0">${b('baud', 115200, '115200')}${b('baud', 9600, 'ไม่ใส่ (ค่าเริ่มต้น)')}</div></div>
   <div class="x321-row"><b>พอร์ต</b><div class="defs" style="padding:4px 0">${b('byid', true, '/dev/serial/by-id/…')}${b('byid', false, '/dev/ttyUSB0')}</div></div>
   <div class="x321-row"><b>ใน buffer</b><div class="defs" style="padding:4px 0">${b('stale', true, 'มี prompt เก่าค้าง')}${b('stale', false, 'ไม่มีของเก่า')}</div></div>
   <div class="x321-row"><b>run_console</b><div class="defs" style="padding:4px 0">${b('exact', false, 'expect(PROMPT) อย่างเดียว')}${b('exact', true, 'expect_exact(cmd) ก่อน')}</div></div>
   <pre class="x321-pre">buffer: ${E(m.ch.join(' | '))}\n${m.steps.map(s => `${s.what} หยุดที่ชิ้นที่ ${s.hit + 1}`).join('\n')}\ncon.before = ${E(JSON.stringify(m.before))}</pre>
   <p class="defnote">${B2.baud === 9600 ? '<b class="x321-hot">9600 ไม่ตรงกับ console</b> อ่านอะไรไม่ออก ต้องใส่ baudrate=115200 เอง ' : ''}${!B2.byid ? '<b class="x321-hot">ttyUSB0</b> เลขเปลี่ยนตามลำดับเสียบ อาจได้สายของอีกเครื่อง ' : ''}${m.before.includes('SONiC') ? 'ได้ output ของ show version ถูกต้อง' : 'before ไม่มี output ของคำสั่ง เพราะเจอ prompt เก่าก่อน'}</p>`);
  laneSer(api, {baud: B2.baud, byid: B2.byid, hot: B2.baud === 9600 ? 'baud' : !B2.byid ? 'port' : '', i: 2}); xpBuf(api, m.before.includes('SONiC') ? 'good' : 'bad');
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; B2[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; cardBuf(api); };
}
let R3 = {job: 0, seq: ['FAIL', 'PASS', 'PASS'], n: 2, keep: 1};
function cardRetry(api) {
  const seq = R3.seq.slice(0, R3.n + 1), v = retryVerdict(R3.job, seq);
  const words = R3.job === 0 ? ['ไม่ตอบ', 'เข้าได้'] : ['FAIL', 'PASS'];
  api.cardA('retry ได้ไหม', 'เลือกงาน แล้วกดผลแต่ละรอบ', `<div class="defs" style="padding-top:8px">${RETRY.map(([a], k) => `<button data-j="${k}" aria-pressed="${R3.job === k}">${a}</button>`).join('')}</div>
   <div class="x321-row"><b>ผลแต่ละรอบ (กดเพื่อสลับ)</b><div class="defs" style="padding:4px 0">${seq.map((r, k) => `<button data-s="${k}" aria-pressed="${r === 'PASS'}">รอบ ${k + 1}: ${r === 'PASS' ? words[1] : words[0]}</button>`).join('')}<button data-n="1">${R3.n < 2 ? 'เพิ่มรอบ' : 'เหลือรอบเดียว'}</button></div></div>
   <p class="defnote">${api.res(v.c === 'ok' ? 'ได้' : 'ไม่ได้', v.c === 'ok' ? 'ok' : 'bad')} ${E(v.t)}</p>
   <div class="x321-row"><b>รันงานยาวด้วย</b><div class="defs" style="padding:4px 0">${KEEP.map(([a], k) => `<button data-m="${k}" aria-pressed="${R3.keep === k}">${E(a)}</button>`).join('')}</div></div>
   <p class="defnote">ถ้า ssh หลุด งาน<b>${KEEP[R3.keep][1]}</b> ถ้ารีบูต งาน<b>${KEEP[R3.keep][2]}</b> เหมาะกับ${E(KEEP[R3.keep][3])}</p>`);
  laneRetry(api, R3.job, R3.job === 2 ? seq : null); xpKeep(api, R3.keep);
  api.A.onclick = e => { const x = e.target.closest('[data-j],[data-s],[data-n],[data-m]'); if (!x) return; if (x.dataset.j) R3.job = +x.dataset.j; else if (x.dataset.s) { const k = +x.dataset.s; R3.seq[k] = R3.seq[k] === 'PASS' ? 'FAIL' : 'PASS'; } else if (x.dataset.n) R3.n = R3.n < 2 ? R3.n + 1 : 0; else R3.keep = +x.dataset.m; cardRetry(api); };
}
const CARDS = [cardDut, cardRes, cardBuf, cardRetry];

/* ---------- what each teacher sentence shows ---------- */
const RES = BOARDS.map(([sn, r]) => `RESULT SN=${sn} TEST=pcie_link ${r}`);
const CUE = [
  [ // step 0: one step over ssh
    async api => { await openFile(api, 'dut'); for (let k = 0; k < 4; k++) { laneFlow(api, k); await zz(api, 850); } laneFlow(api, -1); chipT(api, 'step หนึ่งตัว: เข้าเครื่อง วัด เทียบเกณฑ์ แล้วพิมพ์ RESULT'); },
    async api => { await goLine(api, DL.sheb); chipT(api, 'shebang ชี้ Python ของ venv'); tSet(api, []); await tType(api, './pcie_link.py SW8A1234567', [{t: 'bash: ./pcie_link.py: Permission denied', c: 'bad'}]); await tType(api, 'echo $?', [{t: '126', c: 'bad'}]); await tType(api, 'chmod +x pcie_link.py'); chipT(api, 'ต้อง chmod +x ไม่งั้นได้ 126', 'may'); },
    async api => { laneFlow(api, 1); await goLine(api, DL.cli, DL.pol); await zz(api, 900); await goLine(api, DL.conn, DL.conn2); await ssh(api, DL.conn, 'connect admin', 'ssh ok', 'back'); laneFlow(api, 2); chipT(api, 'connect: ผู้ใช้ admin ไฟล์กุญแจ รอไม่เกิน 10 วินาที'); },
    async api => { await goLine(api, DL.exec); laneFlow(api, 2); await ssh(api, DL.exec, 'sudo lspci -vv'); chipT(api, 'ไม่ใช้ sudo ไม่มีบรรทัด LnkSta ผลกลายเป็น ERROR', 'may'); await zz(api, 1600); chipT(api, 'sudo บน DUT ต้องไม่ถามรหัส ไม่งั้นค้างจนหมด timeout', 'bad'); M.act = false; },
    async api => { xpWin(api); await goLine(api, DL.c1, DL.read); await fly(api, P3(LAN).reverse(), 'output ของ lspci', 'back', 900); lg(api, 'SW-800', 'text', 'out.read()'); await winRun(api, 0, 1600); await goLine(api, DL.c2, DL.rc); await fly(api, P3(LAN).reverse(), 'rc 0', 'back', 700); lg(api, 'SW-800', 'rc', '0'); api.q('#x321ws0').textContent = 'ได้ output แล้วได้ rc = 0'; },
    async api => { xpWin(api); await goLine(api, DL.rc); ED.alt = {[DL.read]: '        rc = out.channel.recv_exit_status()', [DL.rc]: '        text = out.read().decode()'}; edR(api); chipT(api, 'สลับลำดับ: ถาม exit code ก่อน', 'bad'); await winRun(api, 1, 2600); wset(api, 1, 1, 'หน้าต่างของ channel เต็ม ตัวลูกเขียนต่อไม่ได้ สคริปต์ค้าง'); api.q('#x321hl').classList.add('bad'); await zz(api, 1800); api.q('#x321hl').classList.remove('bad'); ED.alt = {}; edR(api); },
    async api => { await goLine(api, DL.fin, DL.close); M.lan = false; chipT(api, 'finally ปิดการเชื่อมต่อเสมอ'); laneFlow(api, 3, 'pass', RES[0].slice(0, 46) + '…'); tOut(api, {t: RES[0], c: 'ok'}); await tType(api, 'echo $?', [{t: '0', c: 'ok'}]); await zz(api, 900); chipT(api, '0 PASS 1 FAIL 2 ERROR เป็นกติกาของหนังสือ ถามพี่', 'may'); }
  ],
  [ // step 1: three results
    async api => { laneBoards(api, 0, 1); tSet(api, []); await tType(api, './pcie_link.py SW8A1234567'); await ssh(api, DL.exec, 'sudo lspci -vv', '32GT/s x4', 'back'); tOut(api, {t: RES[0], c: 'ok'}); await tType(api, 'echo $?', [{t: '0', c: 'ok'}]); },
    async api => { laneBoards(api, 1, 2); await tType(api, './pcie_link.py SW8A1234570'); await ssh(api, DL.exec, 'sudo lspci -vv', '16GT/s x4', 'bad'); tOut(api, {t: RES[1], c: 'bad'}); xpErr(api, 3); chipT(api, 'ลิงก์ตกจาก Gen5 เหลือ Gen4', 'bad'); await tType(api, 'echo $?', [{t: '1', c: 'bad'}]); },
    async api => { laneBoards(api, 2, 3); await tType(api, './pcie_link.py SW8A1234571'); await sshFail(api, DL.conn); tOut(api, {t: RES[2], c: 'bad'}); xpErr(api, 0); chipT(api, 'ยังไม่ได้วัดอะไร ping และดู console', 'may'); await tType(api, 'echo $?', [{t: '2', c: 'bad'}]); },
    async api => { xpErr(api, 1); M.lan = true; chipT(api, 'DUT ใหม่ใช้ IP เดิม host key ไม่ตรง', 'may'); await tType(api, 'ssh-keygen -R 10.0.7.12'); await fly(api, P3(LAN), 'host key ใหม่', '', 900); },
    async api => { xpErr(api, 2); await goLine(api, DL.exec); ED.alt = {[DL.exec]: '        _, out, err = c.exec_command("lspci -vv")'}; edR(api); await ssh(api, DL.exec, 'lspci -vv', 'rc 0 ไม่มี LnkSta', 'bad'); chipT(api, 'rc=0 แต่ regex ไม่เจอ: ลืม sudo', 'bad'); await zz(api, 1200); ED.alt = {}; edR(api); await tType(api, 'ssh admin@10.0.7.12 sudo lspci -vv -s 01:00.0'); },
    async api => { laneBoards(api, 2, 3); for (let k = 0; k < 3; k++) { xpErr(api, k); await zz(api, 700); } chipT(api, 'ERROR คือวัดไม่ได้ ไม่ใช่บอร์ดเสีย', 'bad'); },
    async api => { laneBoards(api, -1, 3); chipT(api, 'รูปแบบ RESULT และเลข exit ต้องตรงกับที่ station software อ่าน', 'may'); for (let k = 0; k < 3; k++) { laneBoards(api, k, 3); await zz(api, 900); } }
  ],
  [ // step 2: console
    async api => { await openFile(api, 'con'); laneSer(api); M.con = true; await goLine(api, CL.port, CL.ser2); await serial(api, CL.ser, 'เปิดพอร์ต'); chipT(api, 'สาย USB เป็น serial ต่อเข้าพอร์ต console'); },
    async api => { await goLine(api, CL.ser); laneSer(api, {baud: 9600, hot: 'baud'}); chipT(api, 'ค่าเริ่มต้น 9600 8N1 ไม่ตรง', 'bad'); await zz(api, 2000); laneSer(api, {baud: 115200, hot: 'baud'}); chipT(api, 'ใส่ baudrate=115200 เอง'); },
    async api => { await goLine(api, CL.port, CL.port + 1); laneSer(api, {byid: false, hot: 'port'}); chipT(api, 'ttyUSB เปลี่ยนตามลำดับเสียบ', 'bad'); await zz(api, 1800); laneSer(api, {hot: 'port'}); await zz(api, 1200); await goLine(api, CL.ser2); laneSer(api, {hot: 'ex'}); chipT(api, 'exclusive=True กันสองโปรแกรมเปิดพอร์ตเดียวกัน'); },
    async api => { laneSer(api); await goLine(api, CL.spawn, CL.logf); chipT(api, 'logfile_read เก็บทุกอย่างที่ console พิมพ์ เป็นหลักฐาน'); tSet(api, []); await tType(api, 'tail -f /data/logs/SW8A1234567_console.log'); await goLine(api, CL.send); await serial(api, CL.send, 'Enter', 'admin@sw800:~$'); tOut(api, 'admin@sw800:~$'); },
    async api => { await goLine(api, CL.exp, CL.exp3); for (const i of [2, 3, 4, 2]) { laneSer(api, {i}); await zz(api, 900); } chipT(api, 'ใส่ TIMEOUT และ EOF ทุกครั้ง บูตรอ 300 วินาที', 'may'); },
    async api => { xpBuf(api, 'bad'); await goLine(api, CL.def, CL.sl); await serial(api, CL.sl, 'show version', 'admin@sw800:~$ (เก่า)', 'bad'); chipT(api, 'prompt เก่าค้าง: before ว่าง', 'bad'); },
    async api => { xpBuf(api, 'good'); await goLine(api, CL.ee); await serial(api, CL.ee, 'show version', 'show version (echo)', 'back'); await goLine(api, CL.ep, CL.bef); tOut(api, 'admin@sw800:~$ show version'); tOut(api, 'SONiC ...'); tOut(api, 'admin@sw800:~$'); chipT(api, 'expect คำสั่งที่ echo กลับก่อน แล้วค่อย expect prompt'); }
  ],
  [ // step 3: log, retry, long jobs
    async api => { await openFile(api, 'log', 6); ED.hi = [-1, -1]; edR(api); laneRetry(api); const keep = FILES.log.slice(); ED.alt = {}; for (let k = 0; k < 4; k++) { ED.alt[k] = ''; } edR(api); for (let k = 0; k < 4; k++) { delete ED.alt[k]; await goLine(api, k); await zz(api, 600); } chipT(api, 'หนึ่งไฟล์ต่อหนึ่งซีเรียลต่อหนึ่งรอบ RotatingFileHandler'); },
    async api => { laneRetry(api, 0); await goLine(api, 1); await sshFail(api, DL.conn); await goLine(api, 2); M.lan = true; await fly(api, P3(LAN), 'connect (try 2/3)', '', 900); await fly(api, P3(LAN).reverse(), 'ssh ok', 'back', 800); chipT(api, 'retry ssh ได้ sshd ยังไม่ขึ้นเป็นเรื่องปกติ'); },
    async api => { M.lan = false; await goLine(api, 3); laneRetry(api, 2); chipT(api, 'FAIL วัดครั้งเดียว ห้ามวัดซ้ำจนผ่าน', 'bad'); await zz(api, 2200); laneRetry(api, 3); chipT(api, 'EEPROM และ ONIE ห้าม retry', 'bad'); },
    async api => { laneRetry(api, 1); M.con = true; await fly(api, P3(CON), 'รอ prompt (timeout ยาว)', '', 1400); chipT(api, 'ส่ง Enter ซ้ำอาจไปกดเมนู GRUB', 'may'); M.con = false; },
    async api => { laneRetry(api, 2, ['FAIL', 'FAIL', 'PASS']); chipT(api, 'FAIL สองครั้งแล้ว PASS ไม่นับว่าผ่าน', 'bad'); },
    async api => { xpKeep(api, 0, 'ssh'); tSet(api, []); await tType(api, 'tmux new -s soak12', [{t: '[detached (from session soak12)]', c: 'dim'}]); xpKeep(api, 1, 'ssh'); await tType(api, 'tmux ls', [{t: 'soak12: 1 windows (created Wed Dec  3 20:05:11 2026)', c: 'ok'}]); await tType(api, 'tmux attach -t soak12'); chipT(api, 'Ctrl-b แล้ว d ออกมา งานยังรันบน tester-07'); },
    async api => { xpKeep(api, 3, 'boot'); chipT(api, 'ExecStart ใช้ venv path เต็ม  Restart=no', 'may'); await zz(api, 1600); xpKeep(api, 3); chipT(api, 'Restart=always soak ที่ล้มเริ่มใหม่เงียบ ๆ', 'bad'); },
    async api => { chipT(api, 'หยุดด้วย Ctrl-C, kill PID หรือ systemctl stop ก่อน kill -9', 'may'); M.con = true; await fly(api, P3(CON).reverse(), 'ปิดพอร์ต serial', 'back', 1200); M.con = false; chipT(api, 'ลืมปิดพอร์ต serial สถานีถัดไปเปิดไม่ได้', 'bad'); }
  ],
  [ // lab
    async api => { laneFlow(api, 1); },
    async api => { await goLine(api, DL.conn, DL.conn2); xpErr(api, 0); },
    async api => { await goLine(api, DL.c1, DL.rc); xpWin(api); },
    async api => { laneRetry(api, 0); }
  ]
];

/* ---------- lab ---------- */
const LB = {sn: 'SW8A1234570', ssh: 'boot', retry: true, sudo: true, speed: 16, order: 'read', res: null};
function labCard(api) {
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(LB[k]) === String(v)}">${t}</button>`;
  api.cardA('ตั้งค่าก่อนรัน pcie_link.py', 'บอร์ดและผลเป็นตัวอย่าง', `<div class="x321-row"><b>ssh ไปที่ DUT</b><div class="defs" style="padding:4px 0">${b('ssh', 'ok', 'เข้าได้ทันที')}${b('ssh', 'boot', 'เพิ่งบูต sshd ยังไม่ขึ้น')}${b('ssh', 'down', 'ไม่ตอบเลย')}${b('ssh', 'hostkey', 'host key ไม่ตรง')}</div></div>
   <div class="x321-row"><b>retry ssh</b><div class="defs" style="padding:4px 0">${b('retry', true, 'สูงสุด 3 รอบ')}${b('retry', false, 'ไม่ retry')}</div></div>
   <div class="x321-row"><b>คำสั่ง</b><div class="defs" style="padding:4px 0">${b('sudo', true, 'sudo lspci -vv')}${b('sudo', false, 'lspci -vv')}</div></div>
   <div class="x321-row"><b>ลิงก์บนบอร์ด</b><div class="defs" style="padding:4px 0">${b('speed', 32, '32GT/s x4')}${b('speed', 16, '16GT/s x4')}</div></div>
   <div class="x321-row"><b>ลำดับใน run_on_dut</b><div class="defs" style="padding:4px 0">${b('order', 'read', 'out.read() ก่อน')}${b('order', 'status', 'recv_exit_status() ก่อน')}</div></div>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; LB[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; LB.res = null; labCard(api); api.side(labSide(api)); };
}
function labSide(api) {
  let s = `<div class="blk stepc"><h3><i>&gt;</i>รัน pcie_link.py</h3><p>ตั้งค่าในการ์ดด้านล่าง แล้วกด <b>รัน pcie_link.py</b> ดู ssh วิ่งไปที่ SW-800 แล้วดูว่า log, RESULT และ exit code ออกมาเป็นอะไร</p></div>`;
  if (LB.res) {
    const r = LB.res;
    s += `<div class="blk"><div class="kv"><div>RESULT</div><div><code>${E(r.line)}</code></div><div>exit code</div><div><b>${r.rc ?? '–'}</b></div><div>ssh</div><div>${r.tries} รอบ</div><div>ผล</div><div>${api.res(r.res === 'HANG' ? 'ค้าง' : r.res, r.res === 'PASS' ? 'ok' : r.res === 'FAIL' ? 'bad' : 'may')}</div></div></div>`;
    if (r.res === 'ERROR') s += `<div class="blk"><p class="defnote">ERROR คือวัดไม่ได้ ห้ามนับเป็นบอร์ดเสีย</p></div>`;
    if (r.res === 'FAIL') s += `<div class="blk"><p class="defnote">FAIL วัดครั้งเดียว ห้ามวัดซ้ำจนผ่าน</p></div>`;
  }
  s += `<div class="blk miss"><h4>พลาดบ่อย</h4><ul><li>เขียนลูปวัดใหม่จนกว่าจะผ่าน ต้องบันทึกผลทุกรอบ ไม่เขียนทับ</li><li>เรียก <code>recv_exit_status()</code> ก่อน <code>out.read()</code> output ยาวเกินหน้าต่างของ channel สคริปต์ค้าง</li><li>นับ ERROR เป็นบอร์ดเสีย</li></ul></div>`;
  return s;
}

const STEPS = [
  {t: 'step หนึ่งตัว รันคำสั่งบน DUT ผ่าน ssh',
    p: 'step หนึ่งตัวเข้าเครื่อง วัด เทียบเกณฑ์ แล้วพิมพ์ **RESULT บรรทัดเดียว** จบด้วย exit code และใน run_on_dut ต้อง **อ่าน output ให้หมดก่อน แล้วค่อยถาม exit code**',
    kv: [['shebang', 'บรรทัดแรกชี้ Python ของ venv ต้อง `chmod +x` ไม่งั้นได้ 126'], ['`c.connect(..., timeout=10)`', 'เข้า DUT ด้วยผู้ใช้ admin และไฟล์กุญแจ'], ['`sudo lspci`', 'ไม่ใช้ sudo ไม่มีบรรทัด LnkSta และ sudo บน DUT ต้องไม่ถามรหัส'], ['exit code', '0 PASS, 1 FAIL, 2 ERROR เป็นกติกาของหนังสือ ถามพี่']],
    mis: ['เรียก `recv_exit_status()` ก่อน `out.read()` output ยาวเกินหน้าต่างของ channel **สคริปต์ค้าง**'],
    q: {q: 'ใน run_on_dut ควรเรียกอะไรก่อน', o: ['`out.read()`', '`out.channel.recv_exit_status()`', 'ลำดับไหนก็ได้'], a: 0, w: 'อ่าน output ให้หมดก่อน ถ้าถาม exit code ก่อน output ยาวจะเต็มหน้าต่างของ channel แล้วค้าง'},
    say: ['pcie_link.py เป็น step หนึ่งตัวที่ station software เรียก มันเข้าเครื่อง DUT วัด เทียบเกณฑ์ แล้วพิมพ์ RESULT บรรทัดเดียว และจบด้วย exit code ที่เหลือไว้ใน log',
      'บรรทัดแรกเรียกว่า shebang ซึ่งชี้ไปที่ Python ของ venv ไฟล์นี้ต้อง chmod +x ก่อน ไม่อย่างนั้นสั่งรันแล้วจะได้ 126',
      'ฟังก์ชัน run_on_dut สร้าง SSHClient โหลด host key แล้ว connect เข้า DUT ด้วยผู้ใช้ admin กับไฟล์กุญแจ และรอไม่เกิน 10 วินาที ดูคำสั่งที่วิ่งไปตามสาย LAN',
      'จากนั้น exec_command สั่ง sudo lspci บน DUT ต้องใช้ sudo เพราะถ้าไม่ใช้จะไม่มีบรรทัด LnkSta ผลจะกลายเป็น ERROR และ sudo บน DUT ต้องไม่ถามรหัส ไม่อย่างนั้นจะค้างจนหมด timeout',
      'ขั้นต่อไปสำคัญมาก ต้องอ่าน output ให้หมดก่อนด้วย out.read แล้วค่อยถาม exit code ด้วย recv_exit_status',
      'ถ้าเรียก recv_exit_status ก่อน output ที่ยาวเกินหน้าต่างของ channel จะค้างอยู่ในหน้าต่างที่เต็ม สคริปต์จึงค้างไปด้วย',
      'สุดท้าย finally ปิดการเชื่อมต่อเสมอ แล้วสคริปต์พิมพ์ RESULT และจบด้วย exit code ในหนังสือใช้ศูนย์เป็น PASS หนึ่งเป็น FAIL สองเป็น ERROR ซึ่งเป็นกติกาของหนังสือ ต้องถามพี่ว่าสถานีจริงอ่านแบบไหน'],
    photos: [{f: 'switch_front_sfp28_qsfp28.jpg', t: 'หน้าสวิตช์จริงมีพอร์ต management แบบ RJ45 ที่เราใช้ ssh เข้าไป แยกจากพอร์ตข้อมูลแถวยาว'}]},
  {t: 'ผลสามแบบ PASS FAIL ERROR',
    p: 'RESULT มีสามแบบ **PASS คือวัดได้และผ่าน FAIL คือวัดได้แต่ไม่ผ่าน ERROR คือวัดไม่ได้** ในตัวอย่าง echo $? ได้ 0, 1 และ 2 ตามลำดับ',
    kv: [['`PASS speed=32GT/s width=x4`', 'ลิงก์ได้ตามที่ต้องการ'], ['`FAIL speed=16GT/s`', 'ลิงก์ตกจาก Gen5 เหลือ Gen4 ไล่ต่อตามเรื่อง PCIe'], ['`ERROR ssh: timed out`', 'ping IP และดู console ว่าบูตเสร็จหรือยัง'], ['`BadHostKeyException`', 'DUT ใหม่ใช้ IP เดิม `ssh-keygen -R 10.0.7.12`']],
    mis: ['นับ ERROR เป็นบอร์ดเสีย รูปแบบ RESULT และเลข exit code ต้องตรงกับที่ station software อ่าน **ถามพี่ก่อนเขียน**'],
    q: {q: 'ได้ `ERROR` แต่ rc=0 และ regex หา LnkSta ไม่เจอ ควรทำอะไรก่อน', o: ['รัน `sudo lspci -vv -s 01:00.0` เอง', 'บันทึกบอร์ดเป็น FAIL', 'ลบ host key'], a: 0, w: 'output ไม่มี LnkSta มักเพราะไม่ได้ใช้ sudo ให้รันคำสั่งเองแล้วดู output'},
    say: ['ลองรันกับสามบอร์ด บอร์ดแรก SW8A1234567 ได้ RESULT PASS ลิงก์วิ่งที่ 32GT/s กว้าง x4 และ exit code เป็นศูนย์',
      'บอร์ดที่สอง SW8A1234570 ได้ FAIL เพราะลิงก์ตกเหลือ 16GT/s คือตกจาก Gen5 เหลือ Gen4 ต้องไล่ต่อตามเรื่อง PCIe และ exit code เป็นหนึ่ง',
      'บอร์ดที่สาม SW8A1234571 ได้ ERROR ssh timed out แปลว่าเข้าเครื่องไม่ได้เลย ยังไม่ได้วัดอะไร exit code เป็นสอง ให้ ping IP และดู console ว่าบูตเสร็จหรือยัง',
      'ถ้าได้ BadHostKeyException แปลว่า DUT ใหม่ใช้ IP เดิม host key จึงไม่ตรงกับที่จำไว้ ให้ลบของเก่าด้วย ssh-keygen -R 10.0.7.12',
      'ถ้า rc เป็นศูนย์แต่ regex หาไม่เจอ แปลว่า output ไม่มีบรรทัด LnkSta ซึ่งมักเกิดเพราะลืม sudo ให้ลองรัน sudo lspci -vv -s 01:00.0 เอง',
      'ERROR คือวัดไม่ได้ ไม่ใช่บอร์ดเสีย การนับ ERROR เป็นบอร์ดเสียเป็นความผิดพลาดที่พบบ่อย',
      'รูปแบบ RESULT และเลข exit code ต้องตรงกับที่ station software อ่าน จึงต้องถามพี่ก่อนเขียนทุกครั้ง'],
    photos: [{f: 'tor_switch_cabled.jpg', t: 'สวิตช์ในแร็กที่เสียบสาย LAN แล้ว สถานีเข้าไปทาง ssh ผ่านสายแบบนี้ ถ้า IP ไม่ตอบจะได้ ERROR ssh timed out'}]},
  {t: 'คุม console ด้วย pyserial และ pexpect',
    p: 'console เปิดด้วย `serial.Serial` ที่ **ต้องใส่ `baudrate=115200` เอง** เพราะค่าเริ่มต้นคือ 9600 8N1 แล้วใช้ expect รอข้อความ และ **expect คำสั่งที่ echo กลับก่อน แล้วค่อย expect prompt**',
    kv: [['`/dev/serial/by-id/`', 'ชื่อคงที่ เลข ttyUSB เปลี่ยนตามลำดับเสียบ'], ['`exclusive=True`', 'กันสองโปรแกรมเปิดพอร์ตเดียวกัน'], ['`TIMEOUT` และ `EOF`', 'ใส่ใน list ทุกครั้ง ค่าเริ่มต้นรอ 30 วินาที EOF กับ serial มักแปลว่าสายหลุด'], ['`logfile_read`', 'เก็บทุกอย่างที่ console พิมพ์ลงไฟล์เป็นหลักฐาน']],
    mis: ['ลืมปิดพอร์ต serial สถานีถัดไปเปิดไม่ได้'],
    q: {q: 'run_console ได้ `con.before` ว่าง เพราะอะไร', o: ['prompt เก่าค้างใน buffer expect เจอตัวนั้นก่อน', 'baudrate สูงเกินไป', 'ลืม logfile_read'], a: 0, w: 'ข้อความที่อ่านแล้วแต่ยังไม่ match ค้างใน buffer รอบหน้า expect เจอของเก่าก่อน จึงต้อง expect คำสั่งที่ echo กลับก่อน'},
    say: ['นอกจาก ssh บางงานต้องคุยผ่าน console ของสวิตช์ เราต่อสาย USB เป็น serial เข้าพอร์ต console แล้วเปิดพอร์ตด้วย pyserial',
      'ค่าเริ่มต้นของ serial.Serial คือ 9600 8N1 ซึ่งไม่ตรงกับ console จึงต้องใส่ baudrate เท่ากับ 115200 เอง',
      'ให้ใช้ path ใน /dev/serial/by-id เพราะเลข ttyUSB เปลี่ยนตามลำดับที่เสียบ และใส่ exclusive เท่ากับ True กันไม่ให้สองโปรแกรมเปิดพอร์ตเดียวกัน',
      'fdspawn ห่อพอร์ตให้ใช้ expect ได้ logfile_read เก็บทุกอย่างที่ console พิมพ์ลงไฟล์เป็นหลักฐาน แล้วเรากด Enter ให้เครื่องพิมพ์ prompt ออกมา',
      'expect รับ list ของสิ่งที่รอ ต้องใส่ TIMEOUT และ EOF ทุกครั้ง ค่าเริ่มต้นรอ 30 วินาที แต่ตอนบูตต้องรอนานกว่านั้นจึงใส่ 300 และถ้าได้ EOF กับ serial มักแปลว่าสายหลุด',
      'กับดักคือ buffer ข้อความที่อ่านแล้วแต่ยังไม่ match จะค้างอยู่ รอบหน้า expect จึงเจอ prompt เก่าก่อน แล้ว before ก็ว่าง',
      'วิธีที่ปลอดภัยคือ expect_exact คำสั่งที่ echo กลับมาก่อน แล้วค่อย expect prompt ส่วน reset_input_buffer ล้างได้แค่ที่ยังอยู่ในพอร์ต และ console ขึ้นบรรทัดด้วย backslash r backslash n ต้องแปลงก่อน parse'],
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB-serial ชิป FTDI ปลาย USB กับหัว 6 ขา เสียบแล้วได้ /dev/ttyUSB และชื่อคงที่ใน /dev/serial/by-id'}, {f: 'console_cable.jpg', t: 'สาย console แบบ RJ45 ที่ใช้ต่อพอร์ต console ของสวิตช์'}]},
  {t: 'log ต่อซีเรียล กติกา retry และงานยาว',
    p: 'log หนึ่งไฟล์ต่อหนึ่งซีเรียลต่อหนึ่งรอบ **retry ได้เฉพาะเหตุชั่วคราว จำกัดรอบ และ log ทุกรอบ** ค่าที่ FAIL ห้ามวัดซ้ำ งานยาวใช้ tmux หรือ systemd',
    kv: [['`RotatingFileHandler`', 'ตัดไฟล์ตามขนาด soak หลายวันดิสก์ไม่เต็ม'], ['`basicConfig(..., force=True)`', 'ตั้ง logging ใหม่ทับของเดิม'], ['tmux', 'Ctrl-b แล้ว d ออกมา งานยังรัน'], ['systemd', 'ExecStart ใช้ venv path เต็ม `Restart=no` ดูผลด้วย `journalctl -u`']],
    mis: ['เขียนลูป **วัดใหม่จนกว่าจะผ่าน** โรงงานทั่วไปมักให้บันทึกผลทุกรอบ ไม่เขียนทับ', 'ตั้ง `Restart=always` soak ที่ล้มเริ่มใหม่เงียบ ๆ ตอนเช้าเห็น active ผลเชื่อไม่ได้', 'หยุดงานด้วย `kill -9` ก่อน สคริปต์ไม่ได้ปิดพอร์ต ไม่ได้ปิด loopback ใช้ Ctrl-C, `kill PID` หรือ `systemctl stop` ก่อน'],
    q: {q: 'log มี RESULT FAIL สองครั้ง แล้ว PASS ในนาทีเดียวกัน ควรสรุปว่าอะไร', o: ['ไม่นับว่าผ่าน แจ้งพี่', 'ผ่าน เพราะรอบสุดท้าย PASS', 'ลบสองบรรทัด FAIL ออก'], a: 0, w: 'FAIL 2 ใน 3 รอบคืออาการเป็น ๆ หาย ๆ ที่จะไปเสียที่ลูกค้า จึงไม่นับว่าผ่าน'},
    say: ['ทุกบอร์ดมี log หนึ่งไฟล์ต่อหนึ่งซีเรียลต่อหนึ่งรอบ ใช้ RotatingFileHandler ตัดไฟล์ตามขนาด soak หลายวันดิสก์จะได้ไม่เต็ม และตั้ง basicConfig ด้วย force เท่ากับ True',
      'ดู log ตัวอย่างนี้ ssh รอบแรก timed out แล้ว retry รอบที่สองเข้าได้ ซึ่งทำได้เพราะ sshd ของเครื่องที่เพิ่งบูตยังไม่ขึ้นเป็นเรื่องปกติ',
      'แต่ผล FAIL ของลิงก์วัดครั้งเดียว ห้ามวัดซ้ำจนผ่านเพราะนั่นคือการซ่อนของเสีย และงานเขียน EEPROM หรือติดตั้ง NOS ผ่าน ONIE ก็ห้าม retry เพราะอาจทับข้อมูลหรือค้างครึ่งทาง',
      'ส่วนการรอ prompt ของ console ไม่ต้อง retry ให้ตั้ง timeout ยาวพอ เพราะการส่ง Enter ซ้ำอาจไปกดเมนู GRUB',
      'ถ้า log มี FAIL สองครั้งแล้ว PASS ในนาทีเดียวกันโดยไม่มีคำอธิบาย ไม่นับว่าผ่าน เพราะอาการเป็น ๆ หาย ๆ จะไปเสียที่ลูกค้า ให้แจ้งพี่',
      'งานยาวที่รันใน ssh ธรรมดาจะตายตาม ssh ที่ขาด ให้ใช้ tmux แล้วกด Ctrl-b ตามด้วย d เพื่อออกมา งานยังรันต่อบน tester-07',
      'งานประจำของสถานีใช้ systemd ให้ ExecStart เรียก Python ของ venv ด้วย path เต็ม ตั้ง Restart เท่ากับ no และดูผลด้วย journalctl -u ถ้าตั้ง Restart=always soak ที่ล้มจะเริ่มใหม่เงียบ ๆ',
      'เวลาจะหยุดงานให้ใช้ Ctrl-C kill PID หรือ systemctl stop ก่อน อย่าเริ่มที่ kill -9 เพราะสคริปต์จะไม่ได้ปิดพอร์ต และอย่าลืมปิดพอร์ต serial ไม่อย่างนั้นสถานีถัดไปจะเปิดไม่ได้']}
];

TDX.add({
  id: 'b3-21',
  title: 'paramiko, pexpect, log และ retry',
  sub: 'รวมเป็นสคริปต์จริงหนึ่ง step: **อ่านลิงก์ PCIe ของ SW-800 ผ่าน ssh** คุย console ไม่ค้าง เก็บ log ที่ตรวจย้อนได้ และรันงานยาวข้ามคืน',
  cap: 'โค้ด ผลบนจอ log และตารางมาจากหน้า 21 ของเล่ม IP ซีเรียล path เวลา และความเร็วลิงก์เป็นตัวอย่าง',
  alt: 'tester-07 ต่อสาย LAN สีฟ้าเข้าพอร์ต MGMT และสาย USB เป็น serial สีดำเข้าพอร์ต console ของสวิตช์ SW-800 ด้านล่างเป็นภาพอธิบายของแต่ละขั้น ทางขวาคือโค้ดและ terminal',
  view: [1040, 610],
  css: `
#scene .x321-pan{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .x321-bar{fill:#2a3238}
#scene .x321-ttl{font:600 12.5px var(--mono);fill:#a9b8c6!important}#scene .x321-ttl.on{fill:#f4c64e!important}
#scene .x321-ln{font:500 12px var(--mono);fill:#66737f!important}
#scene .x321-cd{font:500 13px var(--mono);fill:#dfe6ee!important;white-space:pre}#scene .x321-cd.lg{font-size:12px}
#scene .x321-cd .c{fill:#8fd6a4}#scene .x321-cd .k{fill:#ff9fb2;font-weight:700}#scene .x321-cd .str{fill:#f4c64e}#scene .x321-cd .num{fill:#ffb27a}#scene .x321-cd .fn{fill:#7fd3ff;font-weight:700}#scene .x321-cd .v{fill:#9cc3ff}
#scene .x321-cd .c2{fill:#8a97a3}#scene .x321-cd .in{fill:#7fd3ff}#scene .x321-cd .wa{fill:#f4c64e;font-weight:700}#scene .x321-cd .er{fill:#ff8a8a;font-weight:700}
#scene .x321-cd.alt{fill:#ffd2d2!important}
#scene .x321-hl{fill:#f4c64e;fill-opacity:.17;stroke:#f4c64e;stroke-width:1.2;transition:y .12s,height .12s}#scene .x321-hl.bad{fill:#ff6b6b;stroke:#ff6b6b}
#scene .x321-car{fill:#e8ecef}
#scene .x321-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x321-tl.p{fill:#9fe3b5!important}#scene .x321-tl.ok{fill:#7ee0a0!important}#scene .x321-tl.bad{fill:#ff8a8a!important}#scene .x321-tl.dim{fill:#9aa6b2!important}#scene .x321-tl.may{fill:#f4c64e!important}
#scene .x321-lan{fill:none;stroke:#2f6fd0;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
#scene .x321-con{fill:none;stroke:#141414;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
#scene .x321-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x321-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}
#scene .x321-led{fill:#3a3f45;stroke:#111;stroke-width:.5}#scene .x321-led.amb.on{fill:#f39a1e}#scene .x321-led.g.on{fill:#36d46f}
#scene .x321-silk{font:600 8.5px var(--mono);fill:#e8ecef!important}
#scene .x321-lb{font:600 12px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}#scene .x321-lb.b{fill:var(--blue)}
#scene .x321-pk rect{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x321-pk text{font:700 12.5px var(--mono);fill:#3a2900}
#scene .x321-pk.back rect{fill:#d9f5e3;stroke:#1d9a57}#scene .x321-pk.back text{fill:#0d5a30}
#scene .x321-pk.bad rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x321-pk.bad text{fill:#a11d1d}
#scene .x321-xh{font:600 13px var(--sans);fill:var(--ink)}
#scene .x321-bx>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.4}#scene .x321-bx.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}
#scene .x321-bx.pass>rect{fill:#e3f5ea;stroke:var(--g);stroke-width:2}#scene .x321-bx.fail>rect{fill:var(--rsoft);stroke:var(--r);stroke-width:2}#scene .x321-bx.err>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2}
#scene .x321-bt{font:700 13.5px var(--sans);fill:var(--ink)}
#scene .x321-mo{font:600 12px var(--mono);fill:var(--ink)}#scene .x321-mo.b{font-weight:700}#scene .x321-mo.bad{fill:var(--r)}#scene .x321-mo.ok{fill:var(--g)}#scene .x321-mo.amb{fill:var(--yink)}
#scene .x321-sl{font:500 11.5px var(--mono);fill:var(--ink2)}
#scene .x321-sd{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .x321-sd.bad{fill:var(--r)}#scene .x321-sd.ok{fill:var(--g)}#scene .x321-sd.amb{fill:var(--yink)}#scene .x321-sd.big{font-weight:700}
#scene .x321-ar{stroke:var(--ink2);stroke-width:2;fill:none}#scene .x321-ar.b{stroke:var(--blue)}#scene .x321-pl{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x321-rw>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x321-rw.on.ok>rect{fill:#e3f5ea;stroke:var(--g);stroke-width:2}#scene .x321-rw.on.bad>rect{fill:var(--rsoft);stroke:var(--r);stroke-width:2}#scene .x321-rw.on.amb>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2}
#scene .x321-rc{font:700 13px var(--mono);fill:var(--ink)}#scene .x321-rc.ok{fill:var(--g)}#scene .x321-rc.bad{fill:var(--r)}#scene .x321-rc.amb{fill:var(--yink)}
#scene .x321-kv>rect{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x321-kv.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x321-ex>rect{fill:var(--pan);stroke:var(--line);stroke-width:1.1}#scene .x321-ex.sp .x321-mo{fill:var(--blue)}#scene .x321-ex.on>rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.2}
#scene .x321-wn>rect{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x321-wn.ok .f{fill:#5fbf7f}#scene .x321-wn.bad .f{fill:#e06a6a}
#scene .x321-ck>rect{fill:var(--pan);stroke:var(--ink2);stroke-width:1.3}#scene .x321-ck.old>rect{fill:#ece8e0}#scene .x321-ck.stale>rect{fill:#fdeee3}#scene .x321-ck.real>rect{fill:#e5f4ec}
#scene .x321-ck.hit>rect{stroke:var(--y);stroke-width:3}#scene .x321-ck.eat>rect{stroke:var(--blue);stroke-width:2.4;stroke-dasharray:4 3}
#scene .x321-pt{stroke-width:2.4;fill:none}#scene .x321-pt.bad{stroke:var(--r)}#scene .x321-pt.ok{stroke:var(--g)}
.x321-pre{margin:6px 16px 6px;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px/1.5 var(--mono);white-space:pre-wrap;color:var(--ink);word-break:break-all}
.x321-row{padding:8px 16px 0}.x321-row>b{font:500 13.5px var(--sans);color:var(--ink2)}
.x321-hot{color:var(--r)}
`,
  steps: STEPS,
  draw(api) { I = api.iso(22, 130, 110); return drawScene(); },
  init(api) { ED.f = 'dut'; ED.first = 0; ED.hi = [-1, -1]; ED.alt = {}; api.q('#x321edt').textContent = NAMES.dut; layout(api, 18); laneFlow(api); },
  before(api, k) {
    G.ep++; G.cu++; nLog = 0; M.lan = false; M.con = false; M.act = false;
    api.chip(null); ED.alt = {}; ED.first = 0; ED.hi = [-1, -1]; api.q('#x321pk').style.opacity = 0; api.q('#x321hl').classList.remove('bad');
    api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', 'ตัวอย่าง', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด PLAY'));
    ED.f = ['dut', 'dut', 'con', 'log'][k]; api.q('#x321edt').textContent = NAMES[ED.f]; layout(api, k === 3 ? 6 : 18);
    if (k === 0) { tSet(api, [{t: '$ ls -l pcie_link.py', c: 'p'}, {t: '# ไฟล์ step บน tester-07', c: 'dim'}]); laneFlow(api); xpWin(api); setLine(api, DL.def); }
    if (k === 1) { tSet(api, [{t: '# station software เรียก pcie_link.py ทีละบอร์ด', c: 'dim'}]); laneBoards(api, -1, 0); xpErr(api); setLine(api, DL.exec); }
    if (k === 2) { tSet(api, [{t: '$ ls /dev/serial/by-id/', c: 'p'}, 'usb-FTDI_FT232R_USB_UART_A10K1234-if00-port0']); laneSer(api); xpBuf(api); setLine(api, CL.ser); }
    if (k === 3) { tSet(api, [{t: '$ ls /data/logs/', c: 'p'}, {t: '# หนึ่งไฟล์ต่อหนึ่งซีเรียลต่อหนึ่งรอบ', c: 'dim'}]); laneRetry(api); xpKeep(api); setLine(api, -1); }
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) { await ambient(api); },
  cue(api, k, i) { const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api)); },
  lab: {
    name: 'รัน pcie_link.py', run: 'รัน pcie_link.py',
    say: ['ห้องนี้ให้ลองรัน pcie_link.py กับบอร์ด SW8A1234570 แล้วดูว่าได้ RESULT และ exit code อะไร',
      'ลองเลือกว่า DUT เพิ่งบูตและ sshd ยังไม่ขึ้น แล้วเปิดปิด retry ดูว่า log บันทึกทุกรอบอย่างไร',
      'ลองเอา sudo ออก หรือสลับลำดับให้ถาม exit code ก่อนอ่าน output แล้วดูว่าผลเปลี่ยนเป็น ERROR หรือค้าง',
      'สังเกตว่าลิงก์ที่ได้ 16GT/s เป็น FAIL ที่วัดครั้งเดียว retry ใช้กับ ssh เท่านั้น'],
    photos: [{f: 'switch_front_sfp28_qsfp28.jpg', t: 'สวิตช์ที่ทดสอบในห้องนี้มีพอร์ต management สำหรับ ssh และพอร์ต console สำหรับสาย serial'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; nLog = 0; LB.res = null; M.lan = false; M.con = false;
      api.chip(null); ED.f = 'dut'; api.q('#x321edt').textContent = NAMES.dut; ED.alt = {}; ED.first = 0; layout(api, 18); setLine(api, DL.def);
      tSet(api, [{t: '# station software จะเรียก ./pcie_link.py SW8A1234570', c: 'dim'}]); laneFlow(api); xpWin(api);
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กด รัน pcie_link.py'));
      labCard(api); api.side(labSide(api));
      ambientForever(api);
    },
    async go(api) {
      G.ep++; G.cu++; nLog = 0;
      api.cardB('ค่าที่วิ่งระหว่างโค้ดกับเครื่อง', '', api.logTable(['#', 'จาก', 'ถึง', 'ค่า'], 'กำลังรัน'));
      ambientForever(api); api.chip(null); M.lan = false;
      const r = stepRun({...LB});
      ED.alt = {}; if (!LB.sudo) ED.alt[DL.exec] = '        _, out, err = c.exec_command("lspci -vv")'; if (LB.order === 'status') { ED.alt[DL.read] = '        rc = out.channel.recv_exit_status()'; ED.alt[DL.rc] = '        text = out.read().decode()'; }
      await openFile(api, 'dut'); xpWin(api); laneFlow(api, 1);
      tSet(api, []); await tType(api, './pcie_link.py ' + LB.sn);
      tOut(api, {t: r.log[0].t, c: 'dim'});
      let li = 1;
      await goLine(api, DL.conn, DL.conn2);
      if (LB.ssh === 'hostkey') { M.lan = true; await fly(api, toPC(DL.conn), 'connect', '', 600); await fly(api, P3(LAN), 'connect', '', 800); await fly(api, P3(LAN).reverse(), 'host key ไม่ตรง', 'bad', 800); }
      else for (let k = 1; k <= r.tries; k++) {
        const up = LB.ssh === 'ok' || (LB.ssh === 'boot' && k >= 2);
        if (up) { await ssh(api, DL.conn, k > 1 ? `connect (try ${k})` : 'connect admin', 'ssh ok', 'back', 700); if (k > 1) tOut(api, {t: r.log[li++].t, c: 'dim'}); break; }
        await sshFail(api, DL.conn); tOut(api, {t: r.log[li++].t, c: 'may'});
      }
      if (r.res === 'ERROR' && /ssh|HostKey/.test(r.line)) { laneFlow(api, 3, 'err', r.line.slice(0, 46) + (r.line.length > 46 ? '…' : '')); }
      else {
        laneFlow(api, 2); await goLine(api, DL.exec); await ssh(api, DL.exec, LB.sudo ? 'sudo lspci -vv' : 'lspci -vv');
        if (r.res === 'HANG') {
          await goLine(api, DL.read); api.q('#x321hl').classList.add('bad'); chipT(api, 'ถาม exit code ก่อน แต่ไม่มีใครอ่าน output', 'bad'); await winRun(api, 1, 2600); wset(api, 1, 1, 'หน้าต่างของ channel เต็ม ตัวลูกเขียนต่อไม่ได้ สคริปต์ค้าง'); tOut(api, {t: '# ค้าง ไม่มี RESULT จน station software ตัดเวลา', c: 'bad'}); api.q('#x321hl').classList.remove('bad'); laneFlow(api, 1);
        } else {
          await goLine(api, DL.c1, DL.read); await fly(api, P3(LAN).reverse(), LB.sudo ? (LB.speed === 32 ? 'LnkSta 32GT/s x4' : 'LnkSta 16GT/s x4') : 'ไม่มี LnkSta', LB.sudo && LB.speed === 32 ? 'back' : 'bad', 800); await winRun(api, 0, 900);
          await goLine(api, DL.c2, DL.rc); await fly(api, P3(LAN).reverse(), 'rc 0', 'back', 600); await goLine(api, DL.fin, DL.close); M.lan = false;
          laneFlow(api, 3, {PASS: 'pass', FAIL: 'fail', ERROR: 'err'}[r.res], r.line.slice(0, 46) + (r.line.length > 46 ? '…' : ''));
        }
      }
      M.lan = false; M.act = false;
      if (r.res !== 'HANG') { tOut(api, {t: r.log[r.log.length - 1].t, c: r.res === 'PASS' ? 'ok' : 'bad'}); tOut(api, {t: r.line, c: r.res === 'PASS' ? 'ok' : 'bad'}); await tType(api, 'echo $?', [{t: String(r.rc), c: r.rc ? 'bad' : 'ok'}]); chipT(api, `${r.res} exit ${r.rc}${r.res === 'ERROR' ? ' วัดไม่ได้ ไม่ใช่บอร์ดเสีย' : r.res === 'FAIL' ? ' วัดครั้งเดียว ห้ามวัดซ้ำ' : ''}`, r.res === 'PASS' ? '' : r.res === 'FAIL' ? 'bad' : 'may'); }
      LB.res = r; api.side(labSide(api));
    }
  }
});
}
