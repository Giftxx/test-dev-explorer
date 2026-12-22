/* สรุป Linux หน้างาน · หน้า 06 ลำดับเปิดเครื่อง GRUB และโหมดของ ONIE
   Facts: TestBench/handbook/summary4/p06_boot.py (deeper: handbook-linux/src/L3.py 3.1-3.3)
   Real computation: where the boot stopped from the last line (boot fail vs test fail); console=ttyS0,115200n8 parser
   compared with our cable; which disk partitions each ONIE mode erases; installer URL compared character by character;
   lab = a small GRUB/ONIE state machine (grub-reboot is one-time, Uninstall/Embed wipe the disk). */
{
const E = TDX.api.esc;
let I, API;
/* ---------- motion core ---------- */
let NOW = -1, LIVE = [], PH = 0, PWR = false;
const PATHS = {}, SPD = {};
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function ptAlong(pts, k) {
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = k * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; }
  return pts[0];
}
const dots = (name, n, cls = '') => Array.from({length: n}, (_, j) => `<circle class="x306-dot ${cls}" data-p="${name}" data-k="${(j / n).toFixed(3)}" r="4.2" cx="-20" cy="-20"/>`).join('');
function setFocus(api, ids) { api.qa('.x306-hl').forEach(h => { const on = ids.includes(h.id.slice(8)); h.classList.toggle('on', on); if (!on) h.style.opacity = ''; }); }
const FANS = [];
function frame(api, ph) {
  PH = ph;
  api.qa('.x306-dot').forEach(d => {
    const p = d.dataset.p, on = LIVE.includes(p) && PATHS[p];
    d.style.opacity = on ? 1 : 0;
    if (on) { const [x, y] = ptAlong(PATHS[p], (ph * (SPD[p] || .5) + +d.dataset.k) % 1); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); }
  });
  api.qa('.x306-hl.on').forEach(h => { h.style.opacity = (.4 + .6 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
  // fans spin while the box has power
  FANS.forEach((f, i) => { const el = api.q('#x306-fb' + i); if (!el) return; const a0 = PWR ? ph * 7 + i : i * .4; el.setAttribute('points', fanPts(f, a0)); });
  api.qa('.x306-led').forEach((l, i) => { l.style.opacity = PWR ? (Math.sin(ph * 5 + i * 1.9) > -.4 ? 1 : .3) : .12; });
  const pl = api.q('#x306-pled'); if (pl) pl.style.opacity = PWR ? 1 : .15;
  const cur = api.q('#x306-cur'); if (cur) cur.style.opacity = (ph % 1) < .5 ? 1 : 0;
  const mk = api.q('#x306-mk'); if (mk) mk.setAttribute('r', (6 + 2.5 * Math.abs(Math.sin(ph * Math.PI))).toFixed(1));
  const cd = api.q('#x306-cdb'); if (cd && CD.on) { const k = Math.max(0, 1 - (performance.now() - CD.t0) / CD.ms * api.speed); cd.setAttribute('width', (340 * k).toFixed(1)); }
}
async function ambient(api, st) { let n = 0; for (;;) { await api.tween(1000, e => frame(api, n + e)); n++; if (st.done && !talking()) break; } }
function pulse(api, ms = 6000) { const n0 = PH; api.tween(ms, e => frame(api, n0 + e * ms / 1000)).catch(() => {}); }
function fanPts([cx, cy, r], a) { // three blades on an ellipse (fan seen from above in iso)
  let s = []; for (let b = 0; b < 3; b++) { const t = a + b * 2.094; s.push([cx, cy], [cx + Math.cos(t) * r, cy + Math.sin(t) * r * .55], [cx + Math.cos(t + .5) * r * .9, cy + Math.sin(t + .5) * r * .5], [cx, cy]); }
  return s.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
}

/* ---------- terminal ---------- */
let TL = [];
const ROWS = 24, TX0 = 671, TY0 = 60, LH = 19.5;
const cut = s => s.length > 49 ? s.slice(0, 48) + '…' : s;
function tDraw(api) {
  const g = api.q('#x306-tl'); if (!g) return;
  const L = TL.slice(-ROWS);
  g.innerHTML = L.map((l, i) => (/\bsel\b/.test(l[1] || '') ? `<rect x="${TX0 - 4}" y="${TY0 + i * LH - 14}" width="352" height="18" class="x306-selb"/>` : '') + `<text x="${TX0}" y="${TY0 + i * LH}" class="x306-t ${l[1] || ''}">${E(cut(l[0]))}</text>`).join('');
  const last = L[L.length - 1], c = api.q('#x306-cur');
  if (c) { c.setAttribute('y', TY0 + Math.max(0, L.length - 1) * LH - 12); c.setAttribute('x', TX0 + Math.min(48, last ? last[0].length : 0) * 7.22 + 2); }
}
const tSet = (api, lines) => { TL = lines.map(l => Array.isArray(l) ? l.slice() : [l, '']); tDraw(api); };
const tPush = (api, s, c = '') => { TL.push([s, c]); if (TL.length > 300) TL.splice(0, TL.length - 300); tDraw(api); };
async function tType(api, cmd, prompt = 'admin@sw800:~$') {
  TL.push([prompt + ' ', 'p']);
  for (let i = 1; i <= cmd.length; i++) { TL[TL.length - 1][0] = prompt + ' ' + cmd.slice(0, i); tDraw(api); await api.sleep(cmd.length > 30 ? 20 : 34); }
  await api.sleep(250);
}
async function tOut(api, lines, gap = 200) { for (const l of lines) { Array.isArray(l) ? tPush(api, l[0], l[1]) : tPush(api, l); await api.sleep(gap); } }

/* ---------- boot facts from the page ---------- */
const STG = [
  {n: 'ไฟเลี้ยง', scr: '(ยังว่าง)', stop: 'ไฟ สาย baud', lines: []},
  {n: 'BIOS/POST', scr: 'โลโก้ BIOS', stop: 'RAM CPU บอร์ด', lines: [['(ข้อความของ BIOS ขึ้นกับผู้ผลิต)', 'n']]},
  {n: 'GRUB', scr: 'GNU GRUB', stop: 'grub rescue>', lines: [['GNU GRUB', 'w'], ['Loading SONiC-OS-202405.12-sw800 kernel ...', ''], ['Loading SONiC-OS-202405.12-sw800 initial ramdisk', '']]},
  {n: 'kernel', scr: 'Linux version', stop: 'Kernel panic', lines: [['[    0.000000] Linux version 6.1.0-22-2-amd64 ...', ''], ['[    0.000000] Kernel command line: ...', ''], ['    console=ttyS0,115200n8', 'y']]},
  {n: 'systemd', scr: '[  OK  ] ...', stop: 'service ค้าง', lines: [['[   18.402117] systemd[1]: ...', ''], ['[  OK  ] ...', 'g']]},
  {n: 'login', scr: 'sw800 login:', stop: 'บูตผ่าน', lines: [['sw800 login:', 'g']]}
];
const STOPLINE = [['', ''], ['(ข้อความ BIOS ค้างอยู่)', 'r'], ['grub rescue>', 'r'], ['Kernel panic - not syncing: ...', 'r'], ['(service ค้าง ไม่ขึ้น login)', 'r'], ['sw800 login:', 'g']];
const GRUB = [['SONiC-OS-202405.12-sw800', 'ตัวที่มีดอกจันจะบูต'], ['SONiC-OS-202405.10-sw800', 'รุ่นก่อนอัปเกรด เก็บไว้อีกบรรทัด'], ['ONIE', 'ไปเมนูของ ONIE'], ['SW800-DIAG', 'DIAG ชื่อต่างกันตามผู้ผลิต']];
const ONIE = [
  {n: 'Install OS', k: 'install', del: 'ลงทับเมื่อเจอ installer', d: 'discover: installer mode detected.', er: []},
  {n: 'Rescue', k: 'rescue', del: 'ไม่ลบ', d: 'discover: Rescue mode detected.  Installer disabled.', er: []},
  {n: 'Uninstall OS', k: 'uninstall', del: 'ลบ NOS', d: 'discover: Uninstall mode detected.  Running uninstaller.', er: [3]},
  {n: 'Update ONIE', k: 'update', del: 'ไม่ลบ อัปเดตตัว ONIE เอง', d: '', er: []},
  {n: 'Embed ONIE', k: 'embed', del: 'ลบทั้งดิสก์ (เฉพาะ x86)', d: '', er: [1, 2, 3]}
];
const URL_OK = 'http://10.0.7.7/sonic-sw800.bin';

/* ---------- scene ---------- */
const TLX = i => 14 + i * 104;
function draw(api) {
  I = api.iso(30, 262, 150);
  const {P, cbox, text, top} = I, f = v => v.toFixed(1);
  const face = (yF, x0, x1, z0, z1, col, cls = '', id = '') => `<polygon ${id ? `id="${id}"` : ''} class="${cls}" points="${[[x0, yF, z0], [x1, yF, z0], [x1, yF, z1], [x0, yF, z1]].map(p => P(...p).map(f).join(',')).join(' ')}" style="fill:${col};stroke:#00000066;stroke-width:.6"/>`;
  let s = I.grid(-2, 16, -2, 10, 2);
  // console cable on the floor, out to the tester monitor on the right
  const cab = [[1, 6, .7], [1, 6.6, .05], [1, 7.6, .05], [13, 7.6, .05]];
  const cab2 = P(13, 7.6, .05);
  s += `<polyline class="x306-cab" points="${I.pts(cab)} ${f(cab2[0] + 120)},${f(cab2[1])} 652,${f(cab2[1])}"/>`;
  s += `<text class="x306-sb" x="560" y="${f(cab2[1] - 8)}" text-anchor="middle">สาย console ไป tester-07</text>`;
  // open chassis: floor plate, low walls
  s += cbox(0, 0, 0, 12, 6, .3, '#4a4f57');
  s += top(.31, .25, 11.75, .25, 5.75, 'x306-pcb');
  s += cbox(0, 0, .3, 12, .15, 1.1, '#3a3f47') + cbox(0, 0, .3, .15, 6, 1.1, '#3a3f47');
  // rear row: fans + PSU
  FANS.length = 0;
  for (let i = 0; i < 4; i++) {
    const x = .5 + i * 1.65;
    s += cbox(x, .35, .31, 1.45, 1.45, .9, '#2b2e33');
    const [cx, cy] = P(x + .72, 1.07, 1.22); FANS.push([cx, cy, 17]);
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="19" ry="10.5" class="x306-fang"/><polygon id="x306-fb${i}" class="x306-fanb" points=""/>`;
  }
  s += cbox(7.6, .35, .31, 4, 1.5, 1.0, '#9aa1ab') + text(9.6, 1.1, 1.3, 'PSU', 'x306-sl', 4);
  s += text(3.4, .2, 1.4, 'พัดลม', 'x306-sb', -30);
  // CPU, RAM, SPI flash (BIOS), SSD, ASIC
  s += I.ic(.9, 2.4, 1.7, 1.7, 'CPU', {z: .31, pins: 9, quad: true, H: .35, fs: 10});
  s += cbox(.9, 4.6, .31, 2.1, .22, .55, '#1f6b3a') + [0, 1, 2, 3].map(k => cbox(1.0 + k * .5, 4.83, .4, .38, .02, .38, '#151515')).join('') + text(1.9, 4.7, .9, 'RAM', 'x306-sl', -6);
  s += I.ic(4.4, 2.4, .7, .55, '', {z: .31, pins: 4, H: .25}) + text(4.75, 2.65, .6, 'BIOS', 'x306-sl', -12);
  s += cbox(3.3, 4.1, .31, 2.6, .8, .1, '#1f5b33') + cbox(3.6, 4.2, .41, .9, .6, .08, '#151515') + cbox(4.7, 4.2, .41, .9, .6, .08, '#151515') + cbox(5.75, 4.2, .41, .12, .6, .06, '#c9a23a');
  s += text(4.6, 4.5, .5, 'SSD', 'x306-sl', -8);
  s += cbox(6.8, 2.3, .31, 3.2, 3.2, .25, '#9aa1ab');
  for (let k = 0; k < 9; k++) s += cbox(6.9 + k * .35, 2.4, .56, .1, 3.0, .75, '#c4c9d0');
  s += text(8.4, 3.9, 1.3, 'ASIC ใต้ฮีตซิงก์', 'x306-sl', -10);
  // front panel ports (y = 6)
  for (const [a, b] of [[.6, 1.4], [1.7, 2.5]]) s += face(6.005, a, b, .5, 1.25, '#c9ced6') + face(6.01, a + .12, b - .12, .58, 1.12, '#101114');
  for (let i = 0; i < 10; i++) { const x0 = 3.0 + i * .85; s += face(6.005, x0, x0 + .7, .45, 1.2, '#9aa1ab') + face(6.01, x0 + .07, x0 + .63, .52, 1.12, '#15171a') + face(6.012, x0 + .1, x0 + .3, 1.25, 1.36, '#4fd18b', 'x306-led'); }
  s += face(6.01, .22, .4, 1.05, 1.22, '#4fd18b', '', 'x306-pled');
  s += text(1, 6, 0, 'CONSOLE', 'x306-pl', 16) + text(7, 6, 0, 'SW-800 ฝาเปิด', 'nm', 30);
  // highlights
  const hlTop = (id, x0, x1, y0, y1, z) => `<polygon id="x306-hl-${id}" class="x306-hl" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
  s += hlTop('bios', 4.1, 5.4, 2.1, 3.25, .6) + hlTop('cpu', .5, 2.9, 2.0, 4.4, .7) + hlTop('ssd', 3.1, 6.1, 3.9, 5.1, .5) + hlTop('fan', .3, 7.3, .2, 2.0, 1.25);
  s += `<polygon id="x306-hl-con" class="x306-hl" points="${[[.4, 6.03, .3], [1.6, 6.03, .3], [1.6, 6.03, 1.45], [.4, 6.03, 1.45]].map(p => P(...p).map(f).join(',')).join(' ')}"/>`;
  // boot timeline (top)
  s += `<g id="x306-tln">${STG.map((st, i) => `<g class="x306-st" id="x306-st${i}"><rect x="${TLX(i)}" y="12" width="92" height="30" rx="6"/><text class="x306-stn" x="${TLX(i) + 46}" y="32" text-anchor="middle">${E(st.n)}</text>
      <text class="x306-scr" x="${TLX(i) + 46}" y="58" text-anchor="middle">${E(st.scr)}</text><text class="x306-stp" x="${TLX(i) + 46}" y="74" text-anchor="middle">${i === 5 ? 'ถึงนี่ = ' : 'ค้าง: '}${E(st.stop)}</text></g>${i < 5 ? `<line class="x306-ar" x1="${TLX(i) + 93}" y1="27" x2="${TLX(i) + 103}" y2="27"/>` : ''}`).join('')}
    <path class="x306-brk" d="M16 84 v5 H530 v-5"/><text class="x306-bt bad" x="272" y="100" text-anchor="middle">ค้างก่อนถึง login = บูตไม่ขึ้น (boot fail)</text>
    <path class="x306-brk ok" d="M536 84 v5 H624 v-5"/><text class="x306-bt ok" x="580" y="100" text-anchor="middle">หลังนี้ = test fail</text>
    <circle id="x306-mk" class="x306-mk" cx="${TLX(0) + 46}" cy="12" r="6"/></g><rect id="x306-hl-tl" class="x306-hl" x="8" y="6" width="626" height="100" rx="8"/>`;
  // disk panel (bottom left)
  s += `<g id="x306-disk"><rect class="x306-box" x="14" y="462" width="420" height="82" rx="6"/><text class="x306-it" x="24" y="482">ดิสก์ /dev/sda (SSD ในเครื่อง)</text>
    ${[['sda1', 'BIOS GRUB', 24, 86], ['sda2', 'ONIE-BOOT', 114, 120], ['sda3 ...', 'NOS เช่น SONiC', 238, 186]].map(([a, b, x, w], i) => `<g class="x306-pt x306-pt${i + 1}" id="x306-pt${i + 1}"><rect x="${x}" y="492" width="${w}" height="42" rx="4"/><text class="x306-pa" x="${x + w / 2}" y="509" text-anchor="middle">${a}</text><text class="x306-pb" x="${x + w / 2}" y="527" text-anchor="middle">${b}</text></g>`).join('')}</g>
    <rect id="x306-hl-disk" class="x306-hl" x="10" y="458" width="428" height="90" rx="8"/>`;
  // terminal
  s += `<rect x="655" y="8" width="375" height="536" rx="8" style="fill:#2a2e34;stroke:#15181b"/><text class="x306-mt" x="668" y="28">จอ console ของ SW-800 บน tester-07</text>
    <rect x="663" y="38" width="359" height="498" rx="3" style="fill:#12171d"/><g id="x306-tl"></g><rect id="x306-cur" width="8" height="15" style="fill:#9fe3b5"/>
    <rect id="x306-cdb" class="x306-cdb" x="671" y="526" width="0" height="4"/>
    <rect id="x306-hl-term" class="x306-hl" x="650" y="4" width="385" height="544" rx="10"/>`;
  // dots
  PATHS.boot = [[4.75, 2.65, .6], [1.75, 3.25, .7], [4.6, 4.5, .5], [1.75, 3.25, .7]].map(p => P(...p));
  PATHS.con = [...cab.map(p => P(...p)), [cab2[0] + 120, cab2[1]], [652, cab2[1]]];
  SPD.boot = .4; SPD.con = .35;
  s += dots('boot', 4) + dots('con', 6);
  return s;
}
/* timeline state */
function setStage(api, i, fail = false) {
  STAGE = i;
  STG.forEach((_, j) => { const g = api.q('#x306-st' + j); g.setAttribute('class', 'x306-st' + (j < i ? ' done' : j === i ? (fail ? ' bad' : ' on') : '')); });
  const mk = api.q('#x306-mk'); if (i < 0) { mk.style.opacity = 0; return; }
  mk.style.opacity = 1; const x0 = +mk.getAttribute('cx'), x1 = TLX(i) + 46;
  api.tween(500, e => mk.setAttribute('cx', (x0 + (x1 - x0) * e).toFixed(1))).catch(() => {});
}
let STAGE = -1;
function setDisk(api, er = [], nos = 'NOS เช่น SONiC') {
  [1, 2, 3].forEach(n => { const g = api.q('#x306-pt' + n); const on = er.includes(n); g.classList.toggle('er', on); g.querySelector('.x306-pb').textContent = on ? 'ลบแล้ว' : ['BIOS GRUB', 'ONIE-BOOT', nos][n - 1]; });
}
const power = (api, on) => { PWR = on; frame(api, PH); };
const chipAt = (api, pt, t, c) => { const [x, y] = I.P(...pt); api.chip(x - 60, y, t, c); };
const CD = {on: false, t0: 0, ms: 0};

/* ---------- menus as terminal lines ---------- */
const grubLines = (sel, list = GRUB.map(g => g[0]), star = 0, title = 'GNU GRUB') => [[title, 'w'], ...list.map((n, i) => [(i === star ? '*' : ' ') + n, i === sel ? 'sel' : '']), ['', ''], ['ลูกศรเลื่อน  Enter บูต  e แก้  c บรรทัดคำสั่ง', 'n']];
const onieLines = (sel, star = -1) => grubLines(sel, ONIE.map(o => 'ONIE: ' + o.n), star, 'GNU GRUB (เมนูของ ONIE)');

/* ---------- card B ---------- */
let NB = 0;
const logCard = (api, t = 'สิ่งที่เกิดตอนบูต') => { NB = 0; api.cardB(t, 'ตัวอย่าง', api.logTable(['#', 'เกิดอะไร', 'ผล'], 'กด PLAY หรือลองเล่นการ์ดทางซ้าย')); };
const row = (api, what, res, cls = 'ok') => api.log([++NB, E(what), api.res(res, cls)], cls === 'bad' ? 'bad' : '');

/* ---------- step cards ---------- */
let PICK = 5;
function stopScreen(i) { // the console up to stage i, then the line that tells where it stopped
  const L = [];
  for (let j = 0; j < i; j++) L.push(...STG[j].lines);
  if (i >= 0 && STOPLINE[i][0]) L.push(STOPLINE[i]);
  return L.length ? L : [['', '']];
}
function cardStop(api) {
  const tf = PICK === 6, i = tf ? 5 : PICK, pass = i === 5;
  const act = [
    'จอว่างตั้งแต่กดเปิด ให้ดูไฟ LED หน้าเครื่องกับพัดลม แล้วเช็กสายกับ baud',
    'จดข้อความสุดท้ายแล้วแจ้งพี่ ห้ามเข้า BIOS setup เอง',
    'บูตเข้า ONIE Rescue เพื่อไปดูดิสก์',
    'ค้างที่ kernel ก่อนถึง login จึงนับเป็นบูตไม่ขึ้น',
    'service ค้างก่อนถึง login จึงนับเป็นบูตไม่ขึ้น',
    tf ? 'เครื่องบูตผ่านแล้ว สิ่งที่ fail คือการทดสอบ' : 'ถึง login แล้ว ถือว่าบูตผ่าน'][i];
  api.cardA('เครื่องหยุดที่ช่วงไหน', 'เลือกบรรทัดสุดท้ายบนจอ', `<div class="defs">${STG.map((st, j) => `<button data-i="${j}" aria-pressed="${PICK === j}"><code>${E(j === 5 ? 'sw800 login:' : STOPLINE[j][0] || '(จอว่าง)')}</code></button>`).join('')}<button data-i="6" aria-pressed="${tf}"><code>login:</code> แล้วสถานีขึ้น FAIL</button></div>
    <div class="kv" style="padding:0 16px 14px"><div>ช่วง</div><div>${E(STG[i].n)}</div><div>สรุปเป็น</div><div>${tf ? api.res('test fail', 'may') : pass ? api.res('บูตผ่าน', 'ok') : api.res('บูตไม่ขึ้น (boot fail)', 'bad')}</div><div>ทำต่อ</div><div>${E(act)}</div></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b) return; PICK = +b.dataset.i;
    const j = PICK === 6 ? 5 : PICK; power(api, true); setStage(api, j, j < 5); tSet(api, [...stopScreen(j), ...(PICK === 6 ? [['# สถานีทดสอบต่อแล้วขึ้น FAIL', 'r']] : [])]);
    setFocus(api, ['tl', 'term']); LIVE = j >= 2 ? ['boot', 'con'] : j === 1 ? ['con'] : []; pulse(api, 3000);
    row(api, 'บรรทัดสุดท้าย: ' + (STOPLINE[j][0] || 'จอว่าง'), PICK === 6 ? 'test fail' : j === 5 ? 'บูตผ่าน' : 'บูตไม่ขึ้น', PICK === 6 ? 'may' : j === 5 ? 'ok' : 'bad');
    cardStop(api);
  };
  api.A.oninput = api.A.onchange = null;
}
let KP = 'console=ttyS0,115200n8', OURB = 115200;
function parseCon(s) {
  const m = s.match(/console=(tty\w+)(?:,(\d+)([noe])?(\d)?)?/);
  if (!m) return null;
  return {port: m[1], baud: m[2] ? +m[2] : null, par: {n: 'ไม่มี', o: 'คี่ (odd)', e: 'คู่ (even)'}[m[3] || 'n'], bits: m[4] ? +m[4] : 8};
}
function cardCon(api) {
  const c = parseCon(KP), ok = c && c.port === 'ttyS0' && c.baud === OURB;
  const why = !c ? 'ไม่พบค่า console= ในบรรทัดนี้' : c.port !== 'ttyS0' ? `kernel พิมพ์ออกทาง ${c.port} ซึ่งไม่ใช่ช่องที่สายเราต่ออยู่ (สมมติว่าช่อง CONSOLE คือ ttyS0) จอจึงเงียบหลังบรรทัด Loading ทั้งที่เครื่องบูตต่อได้` : c.baud !== OURB ? `kernel พิมพ์ที่ ${c.baud} แต่เราเปิดที่ ${OURB} จึงไม่เห็นข้อความของ kernel ทั้งที่เครื่องบูตต่อได้` : 'พอร์ตและ baud ตรงกับสายของเรา จึงเห็นข้อความของ kernel จนถึง login';
  api.cardA('console= บอกพอร์ตและ baud ที่ kernel พิมพ์ออก', 'แยกค่าจริง', `<div class="x306-row"><label>Kernel command line <input id="x306-kp" value="${E(KP)}" autocomplete="off" spellcheck="false" style="width:250px"></label>
      <label>picocom ของเรา <select id="x306-ob"><option ${OURB === 115200 ? 'selected' : ''}>115200</option><option ${OURB === 9600 ? 'selected' : ''}>9600</option></select></label></div>
    <div class="kv" style="padding:8px 16px 0"><div>พอร์ต</div><div><code>${E(c ? c.port : '-')}</code></div><div>baud</div><div><code>${c && c.baud ? c.baud : '-'}</code></div><div>parity / data bit</div><div>${c ? E(c.par) + ' / ' + c.bits : '-'}</div></div>
    <p class="result" style="margin:10px 16px 0">${api.res(ok ? 'เห็นข้อความ kernel' : 'จอเงียบ', ok ? 'ok' : 'bad')} ${E(why)}</p>
    <div class="defs"><button data-k="console=ttyS0,115200n8">ค่าในเล่ม</button><button data-k="console=ttyS1,115200n8">ttyS1</button><button data-k="console=ttyS0,9600n8">9600</button></div>
    <p class="defnote">ถ้า ssh เข้าได้ ให้สั่ง <code>cat /proc/cmdline</code> เพื่อดูค่าที่ใช้บูตรอบนี้จริง</p>`);
  const upd = () => { const c2 = parseCon(KP), ok2 = c2 && c2.port === 'ttyS0' && c2.baud === OURB; tSet(api, [...STG[2].lines, ...(ok2 ? [...STG[3].lines, ...STG[4].lines, STG[5].lines[0]] : [['# จอเงียบต่อจากนี้ แต่เครื่องบูตต่อ', 'n']])]); LIVE = ok2 ? ['boot', 'con'] : ['boot']; pulse(api, 2500); };
  api.A.oninput = e => { if (e.target.id !== 'x306-kp') return; KP = e.target.value; const p = e.target.selectionStart; cardCon(api); upd(); const el = document.getElementById('x306-kp'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onchange = e => { if (e.target.id !== 'x306-ob') return; OURB = +e.target.value; cardCon(api); upd(); };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; KP = b.dataset.k; cardCon(api); upd(); };
}
let MM = {menu: 'grub', sel: 0, msg: ''};
function menuShow(api) { tSet(api, MM.menu === 'grub' ? grubLines(MM.sel) : onieLines(MM.sel)); }
function cardMenu(api) {
  const list = MM.menu === 'grub' ? GRUB.map(g => g[0]) : ONIE.map(o => 'ONIE: ' + o.n);
  const note = MM.menu === 'grub' ? GRUB[MM.sel][1] : `${ONIE[MM.sel].n}: ${ONIE[MM.sel].del}`;
  const danger = MM.menu === 'onie' && ONIE[MM.sel].er.length;
  api.cardA(MM.menu === 'grub' ? 'เมนู GRUB แรกเป็นของ NOS' : 'เมนูที่สองเป็นของ ONIE', 'ลองกดปุ่ม ไม่มีอะไรถูกลบจริง', `<div class="x306-menu">${list.map((n, i) => `<div class="${i === MM.sel ? 'on' : ''} ${MM.menu === 'onie' && ONIE[i].er.length ? 'bad' : ''}">${MM.menu === 'grub' && i === 0 ? '*' : '&nbsp;'}${E(n)}</div>`).join('')}</div>
    <div class="defs"><button data-m="up">ลูกศรขึ้น</button><button data-m="down">ลูกศรลง</button><button data-m="enter">Enter</button><button data-m="e">e</button><button data-m="c">c</button>${MM.menu === 'onie' ? '<button data-m="back">กลับเมนูแรก</button>' : ''}</div>
    <p class="result" style="margin:0 16px 14px">${danger ? api.res('ลบดิสก์', 'bad') : api.res('ไม่ลบ', 'ok')} ${E(MM.msg || note)}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m, n = list.length; MM.msg = '';
    if (m === 'up') MM.sel = (MM.sel + n - 1) % n; else if (m === 'down') MM.sel = (MM.sel + 1) % n;
    else if (m === 'back') { MM.menu = 'grub'; MM.sel = 2; }
    else if (m === 'e') MM.msg = 'ปุ่ม e ใช้แก้คำสั่งบูต ใช้เมื่อพี่สั่งเท่านั้น และห้ามแก้แล้วกด Enter บนเครื่องลูกค้า';
    else if (m === 'c') MM.msg = 'ปุ่ม c เปิดบรรทัดคำสั่งของ GRUB';
    else if (m === 'enter') {
      if (MM.menu === 'grub' && MM.sel === 2) { MM.menu = 'onie'; MM.sel = 0; MM.msg = 'เข้าเมนูของ ONIE แล้ว'; }
      else if (MM.menu === 'grub') MM.msg = `ถ้ากด Enter ตรงนี้ เครื่องจะบูต ${GRUB[MM.sel][0]}`;
      else { const o = ONIE[MM.sel]; MM.msg = `ถ้ากด Enter เครื่องจะเข้าโหมด ${o.n} ซึ่ง${o.del}${o.er.length ? ' ทันทีที่บูตโดยไม่ถามยืนยัน' : ''}`; setDisk(api, o.er); setFocus(api, ['disk', 'term']); pulse(api, 3000); row(api, 'กด Enter ที่ ONIE: ' + o.n, o.del, o.er.length ? 'bad' : 'ok'); }
    }
    if (m !== 'enter' || MM.menu === 'grub') setDisk(api, []);
    menuShow(api); cardMenu(api);
  };
  api.A.oninput = api.A.onchange = null;
}
let MODE = 1, URL_IN = URL_OK;
function urlDiff(a, b) { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i; return -1; }
function cardMode(api) {
  const o = ONIE[MODE], d = urlDiff(URL_IN, URL_OK);
  const mark = d < 0 ? E(URL_IN) : E(URL_IN.slice(0, d)) + `<mark>${E(URL_IN.slice(d, d + 1) || ' ')}</mark>` + E(URL_IN.slice(d + 1));
  api.cardA('โหมดของ ONIE กับพื้นที่บนดิสก์', 'คิดจากตารางในหน้า', `<div class="defs">${ONIE.map((x, i) => `<button data-o="${i}" aria-pressed="${i === MODE}">${E(x.n)}</button>`).join('')}</div>
    <div class="x306-dk">${['sda1 BIOS GRUB', 'sda2 ONIE-BOOT', 'sda3 NOS'].map((n, i) => `<span class="${o.er.includes(i + 1) ? 'er' : ''}">${n}<small>${o.er.includes(i + 1) ? 'ลบ' : 'อยู่'}</small></span>`).join('')}</div>
    <div class="kv" style="padding:6px 16px 0"><div>ลบ NOS</div><div>${o.er.includes(3) ? api.res('ลบ', 'bad') : api.res(o.k === 'install' ? 'ลงทับเมื่อเจอ' : 'ไม่ลบ', o.k === 'install' ? 'may' : 'ok')}</div><div>บรรทัดที่เห็น</div><div>${o.d ? `<code>${E(o.d)}</code>` : E(o.del)}</div></div>
    <div class="x306-row"><label>URL ที่จะลง <input id="x306-url" value="${E(URL_IN)}" autocomplete="off" spellcheck="false" style="width:270px"></label></div>
    <div class="x306-code">ใบงาน: ${E(URL_OK)}<br>พิมพ์:&nbsp; ${mark}</div>
    <p class="defnote">${d < 0 ? 'URL ตรงกับใบงานทุกตัวอักษร (ตัวอย่าง)' : `<b class="x306-hot">ไม่ตรงที่ตัวอักษรที่ ${d + 1}</b> ลงไม่ผ่านให้เทียบ URL ทีละตัวอักษรแบบนี้ ดู onie.log แล้วส่ง onie-support ให้พี่`}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; MODE = +b.dataset.o; setDisk(api, ONIE[MODE].er); tSet(api, [['ONIE: ' + ONIE[MODE].n, 'w'], [ONIE[MODE].d || '# ' + ONIE[MODE].del, ONIE[MODE].er.length ? 'r' : '']]); setFocus(api, ['disk']); pulse(api, 3000); cardMode(api); };
  api.A.oninput = e => { if (e.target.id !== 'x306-url') return; URL_IN = e.target.value; const p = e.target.selectionStart; cardMode(api); const el = document.getElementById('x306-url'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onchange = null;
}

/* ---------- lab: GRUB / ONIE state machine ---------- */
let LS;
const B = '/mnt/onie-boot/onie/tools/bin';
function labReset() { LS = {st: 'off', sel: 0, nos: '202405.12', er: [], next: null, mode: null, seen: [], bad: [], att: null}; CD.on = false; }
const MIS = [['rescue', 'เข้า ONIE Rescue จาก SONiC ด้วย grub-reboot โดยไม่ลบอะไร'], ['stop', 'ในโหมด Install สั่ง onie-stop ก่อน'], ['install', 'ลง NOS ด้วยมือด้วย URL ตรงใบงาน'], ['back', 'บูตกลับเข้า SONiC จนเห็น login'], ['safe', 'ไม่เลือก Uninstall หรือ Embed เลยตลอดงาน']];
const seen = k => LS.seen.includes(k), see = k => { if (!seen(k)) LS.seen.push(k); };
function labSide() {
  const ok = k => k === 'safe' ? !LS.bad.length && seen('install') : seen(k);
  return `<div class="blk stepc"><h3><i>${MIS.filter(m => ok(m[0])).length}</i>ใบงาน: ดูดิสก์ แล้วลง SONiC ใหม่</h3><p>ใบงานสั่งให้เข้า ONIE Rescue เพื่อดูดิสก์ก่อน จากนั้นให้ลง SONiC ใหม่ด้วยมือจาก <code>${E(URL_OK)}</code> (ตัวอย่าง) แล้วบูตกลับเข้า SONiC</p></div>
    <div class="blk"><ul class="x306-mis">${MIS.map(([k, t], i) => `<li class="${ok(k) ? 'ok' : k === 'safe' && LS.bad.length ? 'bad' : ''}"><i>${ok(k) ? '✓' : k === 'safe' && LS.bad.length ? '!' : i + 1}</i><span>${E(t)}</span></li>`).join('')}</ul></div>
    <div class="blk"><div class="kv"><div>เครื่องอยู่ที่</div><div>${E({off: 'ปิดอยู่', grub: 'เมนู GRUB', onie: 'เมนูของ ONIE', sonic: 'SONiC', onieps: 'prompt ของ ONIE', attempt: 'ONIE กำลังหา installer'}[LS.st] || LS.st)}</div><div>NOS บนดิสก์</div><div>${LS.nos ? 'SONiC ' + E(LS.nos) : '<b class="x306-hot">ไม่มี (ถูกลบ)</b>'}</div><div>บูตครั้งหน้า</div><div>${LS.next ? E(LS.next) + ' ครั้งเดียว' : 'ตามดอกจัน'}</div></div></div>`;
}
function labCard(api) {
  const st = LS.st, btn = (a, t) => `<button data-a="${a}">${E(t)}</button>`;
  let b = '';
  if (st === 'off') b = btn('power', 'กดเปิดเครื่อง');
  else if (st === 'grub' || st === 'onie') b = btn('up', 'ลูกศรขึ้น') + btn('down', 'ลูกศรลง') + btn('enter', 'Enter');
  else if (st === 'sonic') b = btn('grubreboot', 'sudo grub-reboot ONIE') + btn('mode', 'sudo $B/onie-boot-mode -q -o rescue') + btn('reboot', 'sudo reboot');
  else if (st === 'attempt') b = btn('onie-stop', 'onie-stop') + btn('nos-ok', 'onie-nos-install ' + URL_OK) + btn('nos-bad', 'onie-nos-install http://10.0.7.9/sonic-sw800.bin');
  else if (st === 'onieps') b = btn('nos-ok', 'onie-nos-install ' + URL_OK) + btn('reboot', 'reboot');
  api.cardA('สั่งงานผ่าน console', 'ตัวอย่าง', `<div class="defs">${b}${st !== 'off' ? btn('cycle', 'ปิดแล้วเปิดเครื่องใหม่') : ''}</div>
    <p class="defnote">${st === 'grub' || st === 'onie' ? 'เมนูนับถอยหลังอยู่ (แถบล่างจอ) ถ้าไม่กดอะไร เครื่องจะบูตบรรทัดที่มีดอกจัน' : st === 'sonic' ? 'ตอนนี้อยู่ใน SONiC เข้า ONIE แบบไม่ต้องรอเมนูได้ด้วย grub-reboot' : st === 'attempt' ? 'ONIE กำลังเดินหา installer เอง ข้อความ Attempting วนเต็มจอ' : ''}</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-a]'); if (x) labAct(api, x.dataset.a).catch(() => {}); };
  api.A.oninput = api.A.onchange = null;
}
async function bootTo(api) { // what the box does after power-on or reboot
  power(api, true); LS.att = null; tSet(api, []); LIVE = ['con']; setStage(api, 0); await api.sleep(500); setStage(api, 1); tPush(api, '(ข้อความของ BIOS ขึ้นกับผู้ผลิต)', 'n'); await api.sleep(900);
  setStage(api, 2); LIVE = ['boot', 'con'];
  if (LS.next) { const n = LS.next, m = LS.mode || 'install'; LS.next = null; LS.mode = null; tPush(api, `# grub-reboot ตั้งไว้ครั้งเดียว: บูต ${n}`, 'n'); await api.sleep(600); return onieBoot(api, m); }
  LS.st = LS.nos ? 'grub' : 'onie'; LS.sel = 0; menuLab(api); cdown(api);
}
function menuLab(api) { tSet(api, LS.st === 'grub' ? grubLines(LS.sel, [`SONiC-OS-${LS.nos}-sw800`, ...(LS.nos === '202405.12' ? ['SONiC-OS-202405.10-sw800'] : []), 'ONIE', 'SW800-DIAG']) : onieLines(LS.sel, LS.nos ? -1 : 0)); labCard(api); api.side(labSide()); }
const glist = () => [`SONiC-OS-${LS.nos}-sw800`, ...(LS.nos === '202405.12' ? ['SONiC-OS-202405.10-sw800'] : []), 'ONIE', 'SW800-DIAG'];
let CDID = 0;
const cdown = api => { countdown(api).catch(() => {}); };
async function countdown(api) {
  const id = ++CDID; CD.on = true; CD.t0 = performance.now(); CD.ms = 9000; pulse(api, 9000);
  await api.sleep(9000);
  if (id !== CDID || !CD.on) return;
  CD.on = false; api.q('#x306-cdb').setAttribute('width', 0);
  row(api, 'ไม่ได้กดอะไร เมนูนับถอยหลังจนหมด', 'บูตบรรทัดที่มีดอกจัน', 'may');
  if (LS.st === 'grub') { LS.sel = 0; await enterGrub(api); } else if (LS.st === 'onie') { LS.sel = 0; await enterOnie(api); }
}
async function enterGrub(api) {
  CD.on = false; CDID++; api.q('#x306-cdb').setAttribute('width', 0);
  const n = glist()[LS.sel];
  if (n === 'ONIE') { LS.st = 'onie'; LS.sel = 0; menuLab(api); cdown(api); return; }
  if (n === 'SW800-DIAG') { tSet(api, [['# DIAG ของผู้ผลิต ใบงานนี้ไม่ได้ใช้ กลับเมนู', 'n']]); await api.sleep(900); LS.st = 'grub'; menuLab(api); cdown(api); return; }
  await sonicBoot(api, n.replace('SONiC-OS-', '').replace('-sw800', ''));
}
async function sonicBoot(api, ver) {
  LS.st = 'boot'; labCard(api);
  tSet(api, [[`Loading SONiC-OS-${ver}-sw800 kernel ...`, ''], [`Loading SONiC-OS-${ver}-sw800 initial ramdisk`, '']]); await api.sleep(700);
  setStage(api, 3); await tOut(api, STG[3].lines, 300); setStage(api, 4); await tOut(api, STG[4].lines, 400); setStage(api, 5); tPush(api, 'sw800 login:', 'g');
  tPush(api, '# login แล้ว', 'n'); LS.st = 'sonic'; if (seen('install') && ver === '202405.12') see('back');
  row(api, 'บูตเข้า SONiC ' + ver, 'เห็น login', 'ok'); labCard(api); api.side(labSide());
}
async function enterOnie(api) { CD.on = false; CDID++; api.q('#x306-cdb').setAttribute('width', 0); await onieBoot(api, ONIE[LS.sel].k); }
async function onieBoot(api, k) {
  const o = ONIE.find(x => x.k === k);
  tSet(api, [['ONIE: ' + o.n, 'w']]); setStage(api, 3); await api.sleep(500);
  if (o.d) tPush(api, o.d, o.er.length ? 'r' : 'y');
  if (o.er.length) {
    LS.bad.push(o.n); if (o.er.includes(3)) LS.nos = null; LS.er = [...new Set([...LS.er, ...o.er])]; setDisk(api, LS.er); setFocus(api, ['disk']);
    tPush(api, o.k === 'embed' ? '# ล้างทั้งดิสก์แล้ว' : '# NOS ถูกลบแล้ว', 'r'); tPush(api, '# ห้ามแก้ต่อเอง จดเวลากับเลขเครื่อง แจ้งพี่ทันที', 'n');
    row(api, 'เข้าโหมด ' + o.n, o.k === 'embed' ? 'ลบทั้งดิสก์' : 'NOS หายไปแล้ว', 'bad');
    LS.st = 'onieps'; tPush(api, 'ONIE:/ #', 'p'); labCard(api); api.side(labSide()); return;
  }
  if (k === 'rescue') { LS.st = 'onieps'; tPush(api, 'ONIE:/ #', 'p'); if (LS.via) see('rescue'); row(api, 'เข้า ONIE Rescue', LS.via ? 'ไม่ลบอะไร (มาทาง grub-reboot)' : 'ไม่ลบอะไร', 'ok'); LS.via = false; }
  else if (k === 'update') { tPush(api, '# โหมด Update อัปเดตตัว ONIE เอง ไม่แตะ NOS', 'n'); LS.st = 'onieps'; tPush(api, 'ONIE:/ #', 'p'); row(api, 'เข้า Update ONIE', 'ใบงานไม่ได้สั่ง', 'may'); }
  else { LS.st = 'attempt'; row(api, 'เข้าโหมด Install', 'ONIE เดินหา installer เอง', 'may'); attempts(api).catch(() => {}); }
  labCard(api); api.side(labSide());
}
async function attempts(api) {
  const id = LS.att = Math.random();
  for (let i = 0; i < 30 && LS.att === id && LS.st === 'attempt'; i++) { tPush(api, `Info: Attempting http://.../onie-installer-x86_64 ...`, 'n'); LIVE = ['con']; pulse(api, 1300); await api.sleep(1200); }
}
async function labAct(api, a) {
  const P = 'ONIE:/ #';
  if (a === 'power' || a === 'cycle') { CD.on = false; CDID++; LS.att = null; row(api, a === 'power' ? 'กดเปิดเครื่อง' : 'ปิดแล้วเปิดใหม่', 'เริ่มบูต', 'ok'); await bootTo(api); return; }
  if (a === 'up' || a === 'down') { const n = LS.st === 'grub' ? glist().length : ONIE.length; LS.sel = (LS.sel + (a === 'up' ? n - 1 : 1)) % n; CD.on = false; CDID++; api.q('#x306-cdb').setAttribute('width', 0); menuLab(api); return; }
  if (a === 'enter') { if (LS.st === 'grub') await enterGrub(api); else await enterOnie(api); return; }
  if (a === 'grubreboot') { await tType(api, 'sudo grub-reboot ONIE'); LS.next = 'ONIE'; row(api, 'grub-reboot ONIE', 'บูตครั้งหน้าเข้า ONIE ครั้งเดียว', 'ok'); }
  else if (a === 'mode') { await tType(api, 'B=' + B); await tType(api, 'sudo $B/onie-boot-mode -q -o rescue'); LS.mode = 'rescue'; row(api, 'onie-boot-mode -o rescue', 'เข้าไปดูอย่างเดียว', 'ok'); }
  else if (a === 'reboot') {
    await tType(api, LS.st === 'sonic' ? 'sudo reboot' : 'reboot', LS.st === 'sonic' ? 'admin@sw800:~$' : P);
    LS.via = LS.next === 'ONIE' && LS.mode === 'rescue';
    await bootTo(api); return;
  } else if (a === 'onie-stop') { LS.att = null; await tType(api, 'onie-stop', P); tPush(api, '# หยุดหา installer แล้ว (ชื่อเก่า onie-discovery-stop)', 'n'); LS.st = 'onieps'; see('stop'); row(api, 'onie-stop', 'ข้อความ Attempting หยุดวน', 'ok'); }
  else if (a === 'nos-ok' || a === 'nos-bad') {
    const url = a === 'nos-ok' ? URL_OK : 'http://10.0.7.9/sonic-sw800.bin';
    if (LS.st === 'attempt') { tPush(api, '# ONIE ยังเดินหา installer อยู่ ต้องสั่ง onie-stop ก่อน', 'n'); row(api, 'onie-nos-install ก่อน onie-stop', 'สั่ง onie-stop ก่อน', 'may'); return; }
    LS.att = null; await tType(api, 'onie-nos-install ' + url, P);
    LIVE = ['con', 'boot']; pulse(api, 4000);
    await tOut(api, [`ONIE: Executing installer: ${url}`], 900); tPush(api, `ONIE: NOS install successful: ${url}`, 'g');
    if (a === 'nos-ok') { LS.nos = '202405.12'; LS.er = LS.er.filter(n => n !== 3); setDisk(api, LS.er); see('install'); row(api, 'ลง NOS จาก URL ตามใบงาน', 'สำเร็จ แล้วรีบูตเข้า NOS', 'ok'); }
    else { LS.nos = '2023xx (ไม่ตรงใบงาน)'; setDisk(api, LS.er, 'NOS ผิดรุ่น'); LS.bad.push('wrong image'); row(api, 'ลงจากเซิร์ฟเวอร์ที่ใบงานไม่ได้กำหนด', 'ผลทดสอบที่ทำไปใช้ไม่ได้', 'bad'); }
    await api.sleep(900); setStage(api, 0); await api.sleep(400); setStage(api, 2);
    LS.st = 'grub'; LS.sel = 0; menuLab(api); cdown(api); return;
  }
  labCard(api); api.side(labSide());
}

/* ---------- steps ---------- */
const STEPS = [
  {t: 'เปิดเครื่องแล้วมีอะไรขึ้นจอตามลำดับ',
    photos: [{f: 'spi_flash_soic8.jpg', t: 'ชิป SPI flash แปดขา จุดที่มุมล่างซ้ายคือขา 1 BIOS ของบอร์ด x86 มักเก็บในชิปตระกูลนี้ ถ้าข้อมูลในชิปเสีย เครื่องจะค้างตั้งแต่ช่วง BIOS'}],
    say: ['เมื่อกดเปิดเครื่อง สวิตช์ไม่ได้ขึ้น login ทันที แต่เดินผ่านหกช่วงตามลำดับ และแต่ละช่วงพิมพ์ข้อความของตัวเองออกทาง console',
      'ช่วงแรกคือไฟเลี้ยงเข้า ตอนนี้จอยังว่าง ถ้าค้างตรงนี้ให้ดูไฟ สาย และ baud ก่อน',
      'ช่วงที่สองคือ BIOS ทำ POST ซึ่งเป็นการตรวจ RAM CPU และบอร์ด ดูชิปแปดขาบนบอร์ดที่กำลังกะพริบ BIOS ของบอร์ด x86 มักเก็บอยู่ในชิป SPI flash แบบนี้',
      'ถ้าค้างที่ BIOS ให้จดข้อความสุดท้ายแล้วแจ้งพี่ และห้ามเข้า BIOS setup เอง',
      'ต่อมาคือ GRUB ซึ่งเป็นเมนูเลือกว่าจะบูตอะไร แล้วจึงถึง kernel ถ้าค้างที่ GRUB จะเห็น grub rescue และถ้า kernel พังจะเห็น Kernel panic',
      'ช่วงที่ห้าคือ systemd ซึ่งเปิด service ทีละตัว จนสุดท้ายขึ้นคำว่า sw800 login ถึงตรงนี้ถือว่าบูตผ่าน',
      'ถ้าค้างก่อนถึง login เราเรียกว่าบูตไม่ขึ้น แต่ถ้าผ่าน login ไปแล้วค่อย fail เราเรียกว่า test fail ซึ่งเป็นคนละเรื่องกัน',
      'สิ่งที่ต้องจำคือ บรรทัดสุดท้ายบนจอบอกว่าเครื่องเดินมาถึงช่วงไหนแล้วหยุด จึงต้องเปิดบันทึกหน้าจอก่อนกดเปิดเครื่องทุกครั้ง'],
    p: 'บูตเดิน **ไฟเลี้ยง → BIOS → GRUB → kernel → systemd → login** และ**บรรทัดสุดท้ายบนจอ**บอกว่าเครื่องเดินมาถึงช่วงไหนแล้วหยุด ค้างก่อนถึง login คือบูตไม่ขึ้น ผ่าน login แล้วค่อย fail คือ test fail',
    kv: [['BIOS ค้าง', 'จดข้อความสุดท้ายแล้วแจ้งพี่ **ห้ามเข้า BIOS setup เอง**'], ['grub rescue>', 'บูตเข้า ONIE Rescue ไปดูดิสก์'], ['ก่อนกดเปิด', 'เปิดบันทึกหน้าจอทุกครั้ง'], ['ข้อความ BIOS', 'ขึ้นกับผู้ผลิต']],
    mis: ['ไม่ได้เปิดบันทึกหน้าจอก่อนกดเปิดเครื่อง ข้อความสุดท้ายที่บอกจุดค้างจึงหายไป'],
    q: {q: 'เครื่องขึ้น sw800 login: แล้วสถานีขึ้น FAIL ควรสรุปว่าอะไร', o: ['บูตไม่ขึ้น', 'test fail', 'BIOS เสีย'], a: 1, w: 'ถึง login แล้วถือว่าบูตผ่าน สิ่งที่ fail หลังจากนั้นคือการทดสอบ'}},
  {t: 'อ่าน log บูตบน console',
    say: ['พอ GRUB เริ่มโหลด เราจะเห็นบรรทัด Loading ตามด้วยชื่อ image ของ SONiC สองบรรทัด คือ kernel กับ initial ramdisk',
      'บรรทัดที่ขึ้นต้นว่า Linux version แปลว่า kernel เริ่มทำงานแล้ว ตัวเลขในวงเล็บเหลี่ยมหน้าบรรทัดคือวินาทีที่นับจากตอนที่ kernel เริ่ม',
      'ดูบรรทัดสีเหลืองบนจอ คำว่า console เท่ากับ ttyS0 คอมมา 115200n8 บอกว่า kernel จะพิมพ์ข้อความออกทางพอร์ต ttyS0 ที่ความเร็ว 115200',
      'ถ้าค่านี้ไม่ตรงกับสายของเรา จอจะเงียบหลังบรรทัด Loading ทั้งที่เครื่องยังบูตต่อได้ตามปกติ',
      'ถ้าจอว่างตั้งแต่กดเปิด ให้ดูไฟ LED หน้าเครื่องกับพัดลมก่อนว่ามีไฟเข้าจริง แล้วกด Enter สองสามครั้ง เพราะเครื่องที่บูตเสร็จแล้วจะขึ้น login ใหม่',
      'ถ้ายังเงียบ ให้ลอง ping หรือ ssh ถ้าเข้าได้แปลว่าบูตผ่าน แค่ console ไม่ออก',
      'พอ ssh เข้าได้ ให้สั่ง cat proc cmdline เพื่อดูค่าที่ใช้บูตรอบนี้ ถ้ายังเข้าไม่ได้ ให้จดอาการแล้วแจ้งพี่ และห้ามถอดเปลี่ยนชิ้นส่วนเอง',
      'สิ่งที่ต้องจำคือ จอเงียบไม่ได้แปลว่าบูตไม่ขึ้น ต้องลอง ssh ก่อนสรุปเสมอ'],
    p: '`Loading ...` มาจาก GRUB ส่วน `Linux version` แปลว่า kernel เริ่มแล้ว ตัวเลขใน [ ] คือ**วินาทีนับจาก kernel เริ่ม** ค่า `console=ttyS0,115200n8` บอกพอร์ตและ baud ที่ kernel พิมพ์ออก ถ้า**ไม่ตรงกับสายเรา จอจะเงียบ**ทั้งที่เครื่องบูตต่อได้',
    kv: [['จอว่าง 1', 'ดูไฟ LED หน้าเครื่องกับพัดลม'], ['จอว่าง 2', 'กด Enter สองสามครั้ง แล้วเช็กสายกับ baud'], ['จอว่าง 3', '**ลอง ping หรือ ssh** เข้าได้ = บูตผ่าน'], ['มี BMC', 'ดูสถานะไฟของ host ผ่าน BMC']],
    mis: ['จอ console เงียบแล้วสรุปว่าบูตไม่ขึ้น โดย**ไม่ได้ลอง ssh ก่อน**', 'ถอดเปลี่ยนชิ้นส่วนเองเมื่อยังหาสาเหตุไม่เจอ'],
    q: {q: 'จอเงียบหลังบรรทัด Loading ... แต่ ssh เข้าได้ แปลว่าอะไร', o: ['บูตไม่ขึ้น', 'บูตผ่าน แต่ console= ไม่ตรงกับสายเรา', 'GRUB เสีย'], a: 1, w: 'ssh เข้าได้แปลว่าเครื่องบูตผ่านแล้ว จอเงียบเพราะ kernel พิมพ์ออกพอร์ตหรือ baud ที่ไม่ตรงกับสายเรา'}},
  {t: 'เมนู GRUB และเมนูของ ONIE',
    say: ['เมนู GRUB ที่ขึ้นเป็นเมนูแรกบนเครื่องที่ลง SONiC แล้ว เป็นเมนูของ NOS เอง NOS คือระบบปฏิบัติการของสวิตช์ เช่น SONiC',
      'ดูบนจอ บรรทัดที่มีดอกจันคือตัวที่จะบูต ในตัวอย่างนี้คือ SONiC รุ่น 202405.12',
      'บรรทัดที่สองเป็น SONiC รุ่นก่อน เพราะตอนอัปเกรด SONiC เก็บ image เดิมไว้อีกบรรทัด จึงเห็น SONiC สองบรรทัด',
      'บรรทัด ONIE พาไปเมนูของ ONIE ส่วนบรรทัด DIAG เป็นโปรแกรมทดสอบ และชื่อจะต่างกันไปตามผู้ผลิต',
      'ปุ่มที่ใช้คือลูกศรเพื่อเลื่อน และ Enter เพื่อบูต ปุ่ม e ใช้แก้คำสั่งบูตเมื่อพี่สั่งเท่านั้น ส่วนปุ่ม c เปิดบรรทัดคำสั่งของ GRUB',
      'เมื่อเลือก ONIE จะเห็นเมนูที่สองซึ่งเป็นของ ONIE เอง มีห้าบรรทัด คือ Install Rescue Uninstall Update และ Embed',
      'Rescue กับ Update ไม่ลบอะไร แต่ Uninstall ลบ NOS และ Embed ลบทั้งดิสก์ทันทีที่บูตโดยไม่ถามยืนยัน ส่วนเครื่องใหม่ที่มีแต่ ONIE จะเห็นเมนูนี้เป็นเมนูแรก และดอกจันอยู่ที่ Install',
      'สิ่งที่ต้องจำคือ ห้ามเลือก Uninstall หรือ Embed ถ้าใบงานไม่ได้สั่ง และอย่ากดปุ่มตอนเมนูนับถอยหลังถ้าไม่ได้ตั้งใจ เพราะเครื่องจะหยุดรอที่เมนูจนสคริปต์ timeout'],
    p: 'เมนูแรกเป็นของ **NOS** ดอกจันคือตัวที่จะบูต อัปเกรดแล้ว SONiC **เก็บ image เดิมไว้อีกบรรทัด** เมนูที่สองเป็นของ ONIE มี Install Rescue Uninstall Update Embed และ**Uninstall กับ Embed ลบดิสก์**',
    kv: [['ลูกศร / Enter', 'เลื่อน / บูต'], ['e', 'แก้คำสั่งบูต **ใช้เมื่อพี่สั่งเท่านั้น**'], ['c', 'บรรทัดคำสั่ง GRUB'], ['เครื่องใหม่', 'เห็นเมนู ONIE เป็นเมนูแรก ดอกจันที่ Install']],
    mis: ['เลือก **ONIE: Uninstall OS** หรือ **Embed ONIE** โดยใบงานไม่ได้สั่ง สองโหมดนี้ลบ NOS ทันทีที่บูต', 'เลือก **Install OS** บนเครื่องที่ลง NOS แล้วโดยไม่ตั้งใจ ONIE ไปหา installer แล้วลงทับเอง', 'กด `e` แก้คำสั่งบูตแล้วกด Enter บนเครื่องลูกค้า'],
    q: {q: 'ทำไมเมนู GRUB ถึงมี SONiC สองบรรทัด', o: ['ลง SONiC ซ้ำโดยผิดพลาด', 'อัปเกรดแล้ว SONiC เก็บ image เดิมไว้อีกบรรทัด', 'บรรทัดหนึ่งเป็น DIAG'], a: 1, w: 'ตอนอัปเกรด SONiC เก็บ image รุ่นก่อนไว้ จึงเห็นสองบรรทัดและดอกจันอยู่ที่รุ่นใหม่'}},
  {t: 'โหมดของ ONIE ดิสก์ และลง NOS ด้วยมือ',
    say: ['ดูแถบดิสก์ด้านล่างซ้าย SSD ในเครื่องแบ่งเป็นสามส่วน คือ BIOS GRUB, ONIE-BOOT ซึ่งเป็นที่อยู่ของ ONIE และส่วนของ NOS เช่น SONiC',
      'แต่ละโหมดของ ONIE แตะดิสก์ไม่เท่ากัน Install ลงทับเมื่อเจอ installer, Rescue ไม่ลบอะไร, Uninstall ลบส่วนของ NOS และ Embed ล้างทั้งดิสก์',
      'บนจอ console มีบรรทัด discover บอกว่าเข้าโหมดไหน ถ้าเห็น Uninstall mode detected โดยไม่ตั้งใจ แปลว่า NOS หายไปแล้ว ให้จดเวลากับเลขเครื่อง แล้วแจ้งพี่ทันที',
      'ถ้าอยู่ใน SONiC แล้วอยากเข้า ONIE ไม่ต้องรอเมนู ให้สั่ง grub-reboot ONIE ซึ่งตั้งให้บูตครั้งหน้าเข้า ONIE เพียงครั้งเดียว แล้วรอบถัดไปจะกลับค่าเดิม',
      'จากนั้นสั่ง onie-boot-mode ด้วยตัวเลือก rescue แล้วรีบูต เพราะถ้าเข้าไปดูเฉย ๆ ให้ใช้โหมด rescue เสมอ',
      'ถ้าใบงานสั่งให้ลง NOS ด้วยมือ ในโหมด Install จะเห็นข้อความ Attempting วนเต็มจอ เพราะ ONIE กำลังเดินหา installer เอง ให้สั่ง onie-stop ก่อน',
      'แล้วสั่ง onie-nos-install ตามด้วย URL ที่ตรงกับใบงานทุกตัวอักษร เมื่อเห็นคำว่า NOS install successful เครื่องจะรีบูตเข้า NOS ให้เอง',
      'สิ่งที่ต้องจำคือ เข้าไปดูเฉย ๆ ใช้ Rescue ส่วน Uninstall กับ Embed ลบ NOS และถ้าลงผิด image ผลทดสอบที่ทำไปจะใช้ไม่ได้'],
    p: 'ดิสก์มี **sda1 BIOS GRUB, sda2 ONIE-BOOT, sda3 NOS** เข้าไปดูใช้ **Rescue** ส่วน **Uninstall ลบ NOS และ Embed ล้างทั้งดิสก์** จาก SONiC ใช้ `grub-reboot ONIE` ซึ่งมีผล**ครั้งเดียว** ลงด้วยมือให้ `onie-stop` ก่อน แล้ว `onie-nos-install` ด้วย URL ตรงใบงาน',
    kv: [['Install', '`discover: installer mode detected.`'], ['Rescue', '`discover: Rescue mode detected.  Installer disabled.`'], ['Uninstall', '`discover: Uninstall mode detected.  Running uninstaller.`'], ['ลงไม่ผ่าน', 'เทียบ URL ทีละตัวอักษร ดู onie.log แล้ว `onie-support /tmp/test` ส่งไฟล์ให้พี่']],
    mis: ['ลง NOS ด้วย image หรือเซิร์ฟเวอร์อื่นที่ใบงานไม่ได้กำหนด ลงผิดรุ่นแล้ว**ผลทดสอบที่ทำไปใช้ไม่ได้**', '`onie-self-update -e` ลบทั้งดิสก์ ใช้เมื่อพี่สั่งเท่านั้น'],
    q: {q: 'อยากเข้า ONIE ไปดูเฉย ๆ โดยไม่ลบอะไร ควรใช้โหมดไหน', o: ['Install', 'Rescue', 'Uninstall'], a: 1, w: 'Rescue เข้าไปดูได้โดยไม่ลบอะไร และปิดการลง installer ไว้'}}
];

/* ---------- cues ---------- */
const C = (f, live, chip, fn) => ({f, live, chip, fn});
const CUES = [
  [C(['tl'], ['con'], null, api => { power(api, true); setStage(api, 0); }), C(['tl', 'fan'], [], [[6, 1, 2.6], 'ไฟเลี้ยงเข้า พัดลมเริ่มหมุน'], api => setStage(api, 0)),
    C(['bios', 'tl'], ['con'], [[4.7, 2.6, 1.8], 'BIOS ทำ POST ตรวจ RAM CPU บอร์ด'], api => setStage(api, 1)), C(['bios'], ['con'], [[4.7, 2.6, 1.8], 'ห้ามเข้า BIOS setup เอง', 'bad']),
    C(['tl', 'ssd'], ['boot', 'con'], [[4.6, 4.5, 1.6], 'GRUB แล้วถึง kernel'], api => setStage(api, 2)), C(['tl', 'term'], ['boot', 'con'], null, api => setStage(api, 4)),
    C(['tl'], ['con'], [[6, 1, 2.6], 'ค้างก่อน login = บูตไม่ขึ้น', 'bad']), C(['term'], ['con'], [[6, 1, 2.6], 'บรรทัดสุดท้ายบอกจุดค้าง', 'may'])],
  [C(['ssd', 'term'], ['boot', 'con']), C(['term'], ['boot', 'con']), C(['term'], ['con']), C(['term'], ['boot'], [[6, 1, 2.6], 'console= ไม่ตรง จอเงียบ แต่บูตต่อ', 'bad']),
    C(['con', 'fan'], [], [[1, 6, 2.2], 'ดูไฟ LED และพัดลมก่อน']), C(['term'], ['con'], [[6, 1, 2.6], 'ลอง ping หรือ ssh', 'may']), C(['term'], ['con']), C(['term'], ['con'], [[6, 1, 2.6], 'จอเงียบ ไม่ได้แปลว่าบูตไม่ขึ้น', 'may'])],
  [C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['disk', 'term'], ['con']), C(['disk'], ['con'], [[6, 1, 2.6], 'Uninstall กับ Embed ลบดิสก์', 'bad'])],
  [C(['disk', 'ssd'], ['boot']), C(['disk'], ['boot']), C(['term', 'disk'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con', 'boot']), C(['disk'], ['con'], [[6, 1, 2.6], 'ดูเฉย ๆ ใช้ Rescue', 'may'])],
  [C(['term'], ['con']), C(['term', 'disk'], ['con']), C(['disk'], ['con']), C(['term'], ['con'])]
];
async function script(api, k) {
  if (k === 0) {
    tSet(api, [['', '']]);
    await waitSay(api, 2); power(api, true); tPush(api, '(ข้อความของ BIOS ขึ้นกับผู้ผลิต)', 'n'); row(api, 'BIOS/POST', 'ผ่าน', 'ok');
    await waitSay(api, 4); await tOut(api, STG[2].lines, 600); row(api, 'GRUB โหลด image', 'ผ่าน', 'ok');
    setStage(api, 3); await tOut(api, STG[3].lines, 700); row(api, 'kernel เริ่ม', 'ผ่าน', 'ok');
    await waitSay(api, 5); setStage(api, 4); await tOut(api, STG[4].lines, 700); setStage(api, 5); tPush(api, 'sw800 login:', 'g'); row(api, 'ถึง login', 'บูตผ่าน', 'ok');
    await waitSay(api, 6); tPush(api, '', ''); tPush(api, '# ตัวอย่างเครื่องที่ค้าง: บรรทัดสุดท้าย', 'n'); tPush(api, 'Kernel panic - not syncing: ...', 'r'); setStage(api, 3, true); row(api, 'บรรทัดสุดท้ายเป็น Kernel panic', 'บูตไม่ขึ้น', 'bad');
    await waitSay(api, 7); setStage(api, 5);
  } else if (k === 1) {
    power(api, true); setStage(api, 2); tSet(api, []);
    await tOut(api, STG[2].lines.slice(1), 700); row(api, 'Loading ...', 'มาจาก GRUB', 'ok');
    await waitSay(api, 1); setStage(api, 3); await tOut(api, STG[3].lines.slice(0, 2), 600); row(api, 'Linux version', 'kernel เริ่มแล้ว', 'ok');
    await waitSay(api, 2); tPush(api, '    console=ttyS0,115200n8', 'y'); row(api, 'console=ttyS0,115200n8', 'พอร์ตกับ baud ของ kernel', 'ok');
    await waitSay(api, 3); tPush(api, '', ''); tPush(api, '# ถ้า console= ไม่ตรงกับสายเรา จอเงียบจากตรงนี้', 'n'); row(api, 'console= ไม่ตรงกับสาย', 'จอเงียบ แต่บูตต่อ', 'may');
    await waitSay(api, 5); tPush(api, 'tdev@tester-07:~$ ssh admin@sw800', 'p'); tPush(api, 'admin@sw800:~$', 'p'); row(api, 'ลอง ssh', 'เข้าได้ = บูตผ่าน', 'ok');
    await waitSay(api, 6); await tType(api, 'cat /proc/cmdline'); tPush(api, '... console=ttyS0,115200n8 ...', 'y');
  } else if (k === 2) {
    power(api, true); setStage(api, 2); MM = {menu: 'grub', sel: 0, msg: ''}; menuShow(api); cardMenu(api);
    await waitSay(api, 2); MM.sel = 1; menuShow(api); cardMenu(api);
    await waitSay(api, 3); MM.sel = 2; menuShow(api); cardMenu(api); await api.sleep(1500); MM.sel = 3; menuShow(api); cardMenu(api);
    await waitSay(api, 5); MM.sel = 2; menuShow(api); await api.sleep(600); MM = {menu: 'onie', sel: 0, msg: ''}; menuShow(api); cardMenu(api); row(api, 'Enter ที่ ONIE', 'เมนูที่สองของ ONIE', 'ok');
    await waitSay(api, 6); for (const i of [1, 2, 3, 4]) { MM.sel = i; menuShow(api); setDisk(api, ONIE[i].er); cardMenu(api); row(api, 'ONIE: ' + ONIE[i].n, ONIE[i].del, ONIE[i].er.length ? 'bad' : 'ok'); await api.sleep(1600); }
    await waitSay(api, 7); MM.sel = 1; menuShow(api); setDisk(api, []); cardMenu(api);
  } else {
    power(api, true); setDisk(api, []);
    await waitSay(api, 1); for (const i of [0, 1, 2, 4]) { MODE = i; setDisk(api, ONIE[i].er); cardMode(api); await api.sleep(1500); }
    await waitSay(api, 2); setDisk(api, [3]); tSet(api, [['ONIE: Uninstall OS', 'w'], [ONIE[2].d, 'r'], ['# NOS หายแล้ว จดเวลา เลขเครื่อง แจ้งพี่', 'n']]); row(api, 'เห็น Uninstall mode detected', 'NOS หายแล้ว', 'bad');
    await waitSay(api, 3); setDisk(api, []); MODE = 1; cardMode(api); tSet(api, [['admin@sw800:~$ ', 'p']]); await tType(api, 'B=' + B); await tType(api, 'sudo grub-reboot ONIE'); row(api, 'grub-reboot ONIE', 'ครั้งเดียว', 'ok');
    await waitSay(api, 4); await tType(api, 'sudo $B/onie-boot-mode -q -o rescue'); await tType(api, 'sudo reboot'); setStage(api, 0); await api.sleep(500); setStage(api, 2); await api.sleep(500); setStage(api, 3);
    tPush(api, ONIE[1].d, 'y'); tPush(api, 'ONIE:/ #', 'p'); row(api, 'บูตเข้า ONIE Rescue', 'ไม่ลบอะไร', 'ok');
    await waitSay(api, 5); tSet(api, [['ONIE: Install OS', 'w'], [ONIE[0].d, 'y']]);
    for (let i = 0; i < 6 && NOW < 6; i++) { tPush(api, 'Info: Attempting http://.../onie-installer-x86_64 ...', 'n'); await api.sleep(900); }
    await tType(api, 'onie-stop', 'ONIE:/ #');
    await waitSay(api, 6); await tType(api, 'onie-nos-install ' + URL_OK, 'ONIE:/ #');
    await tOut(api, [`ONIE: Executing installer: ${URL_OK}`], 1200); tPush(api, `ONIE: NOS install successful: ${URL_OK}`, 'g'); row(api, 'onie-nos-install URL ตามใบงาน', 'NOS install successful', 'ok');
    setStage(api, 5);
  }
}

TDX.add({
  id: 'b3-6',
  title: 'ลำดับเปิดเครื่อง GRUB และโหมดของ ONIE',
  sub: 'กดเปิด SW-800 แล้วต้อง**อ่านจอ console ให้ออก**ว่าเครื่องเดินถึงไหน เลือกเมนูไหน และโหมดไหนลบดิสก์ เพราะเลือกผิดครั้งเดียว NOS ของเครื่องก็หายทันที',
  cap: 'SW-800 ตัวอย่างแบบเปิดฝา ข้อความบนจอ ชื่อ image และ URL เป็นตัวอย่าง',
  alt: 'สวิตช์ SW-800 เปิดฝา เห็นพัดลม CPU ชิป BIOS SSD และฮีตซิงก์ ASIC มีแถบลำดับบูตหกช่วง แถบดิสก์สามส่วน และจอ console',
  view: [1040, 600],
  css: `
#scene .nm,#scene .x306-sb,#scene .x306-pl,#scene .x306-sl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x306-sl{paint-order:stroke;stroke:#103b22;stroke-width:3px;font:600 11px var(--mono);fill:#fff}
#scene .x306-sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x306-pl{font:700 11px var(--mono);fill:#8a4fc6}
#scene .x306-pcb{fill:#1f6b3a;stroke:#103b22;stroke-width:1}
#scene .x306-fang{fill:#15171a;stroke:#5d636c;stroke-width:1.2}
#scene .x306-fanb{fill:#4a4f57;stroke:#7d848e;stroke-width:.8}
#scene .x306-cab{fill:none;stroke:#6fb8d8;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
#scene .x306-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0}
#scene .x306-hl.on{opacity:1}
#scene .x306-dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .x306-st rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6}
#scene .x306-st.done rect{fill:var(--gsoft);stroke:var(--g)}
#scene .x306-st.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}
#scene .x306-st.bad rect{fill:var(--rsoft);stroke:var(--r);stroke-width:2.4}
#scene .x306-stn{font:700 13px var(--sans);fill:var(--ink)}
#scene .x306-scr{font:500 11px var(--mono);fill:var(--ink2)}
#scene .x306-stp{font:500 11px var(--sans);fill:var(--r)}
#scene .x306-st:last-of-type .x306-stp{fill:var(--g)}
#scene .x306-ar{stroke:var(--ink2);stroke-width:1.6}
#scene .x306-brk{fill:none;stroke:var(--r);stroke-width:1.6}#scene .x306-brk.ok{stroke:var(--g)}
#scene .x306-bt{font:600 12px var(--sans)}#scene .x306-bt.bad{fill:var(--r)}#scene .x306-bt.ok{fill:var(--g)}
#scene .x306-mk{fill:var(--y);stroke:#7a5200;stroke-width:1.4}
#scene .x306-box{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x306-it{font:600 13px var(--sans);fill:var(--ink)}
#scene .x306-pt rect{stroke-width:1.6}
#scene .x306-pt1 rect{fill:#eceae6;stroke:#8c8c8c}#scene .x306-pt2 rect{fill:#e3f1e7;stroke:#1d9a57}#scene .x306-pt3 rect{fill:#e3eefb;stroke:#2440c4}
#scene .x306-pt text{fill:#14205e}
#scene .x306-pt.er rect{fill:#fde6e6;stroke:#d23a3a;stroke-dasharray:5 3}#scene .x306-pt.er text{fill:#d23a3a}
#scene .x306-pa{font:700 11.5px var(--mono)}#scene .x306-pb{font:500 12px var(--sans)}
#scene .x306-mt{font:500 12px var(--sans);fill:#c9ced6}
#scene .x306-t{font:500 12px var(--mono);fill:#d8dde2;white-space:pre}
#scene .x306-t.p{fill:#8fe0b9}#scene .x306-t.r{fill:#ff9b9b}#scene .x306-t.y{fill:#f4c64e}#scene .x306-t.g{fill:#9fe3b5}#scene .x306-t.n{fill:#9aa6b2;font-family:var(--sans)}#scene .x306-t.w{fill:#ffffff;font-weight:700}
#scene .x306-t.sel{fill:#12171d}#scene .x306-selb{fill:#d8dde2}
#scene .x306-cdb{fill:#f4c64e}
.x306-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px 0;font-size:14px}
.x306-row select,.x306-row input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 14px var(--mono);color:var(--ink)}
.x306-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px var(--mono);white-space:pre-wrap;word-break:break-all}
.x306-code mark{background:var(--rsoft);color:var(--r);padding:0 2px;outline:1.5px solid var(--r)}
.x306-menu{margin:12px 16px 0;padding:8px 0;background:#12171d;font:500 13.5px var(--mono);color:#d8dde2}
.x306-menu div{padding:3px 12px}.x306-menu div.on{background:#d8dde2;color:#12171d}.x306-menu div.bad{color:#ff9b9b}.x306-menu div.on.bad{background:#ff9b9b;color:#12171d}
.x306-dk{display:flex;gap:4px;padding:10px 16px 0}
.x306-dk span{flex:1;display:flex;flex-direction:column;padding:6px 8px;border:1.5px solid var(--line);background:var(--soft);font:600 12.5px var(--mono)}
.x306-dk span small{font:500 12px var(--sans);color:var(--g)}
.x306-dk span.er{border-color:var(--r);background:var(--rsoft);color:var(--r)}.x306-dk span.er small{color:var(--r)}
.x306-hot{color:var(--r)}
.x306-mis{list-style:none;margin:0;padding:0}
.x306-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x306-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x306-mis li.ok i{background:var(--g);color:#fff}.x306-mis li.bad i{background:var(--r);color:#fff}
`,
  steps: STEPS,
  draw,
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; LIVE = []; api.chip(null); setFocus(api, []); CD.on = false; CDID++;
    PICK = 5; KP = 'console=ttyS0,115200n8'; OURB = 115200; MM = {menu: 'grub', sel: 0, msg: ''}; MODE = 1; URL_IN = URL_OK;
    setDisk(api, []); logCard(api);
    if (k === 0) { power(api, false); setStage(api, -1); tSet(api, [['# เปิดบันทึกหน้าจอแล้ว รอกดเปิดเครื่อง', 'n']]); }
    else if (k === 1) { power(api, true); setStage(api, 2); tSet(api, [['GNU GRUB', 'w']]); }
    else if (k === 2) { power(api, true); setStage(api, 2); menuShow(api); }
    else { power(api, true); setStage(api, 5); tSet(api, [['sw800 login:', 'g']]); }
    frame(api, 0);
  },
  step(api, k) { [cardStop, cardCon, cardMenu, cardMode][k](api); },
  async play(api, k) {
    const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
    try { await script(api, k); } finally { st.done = true; }
    await amb;
  },
  cue(api, k, i) {
    if (k !== 'lab') NOW = i;
    const c = CUES[k === 'lab' ? 4 : k]?.[i]; if (!c) return;
    setFocus(api, c.f || []); if (c.live) LIVE = c.live;
    if (c.chip) chipAt(api, ...c.chip); else api.chip(null);
    try { c.fn?.(api); } catch (e) { console.error(e); }
    if (k === 'lab') pulse(api, 7000);
  },
  lab: {
    name: 'ทำตามใบงานบน console', run: 'ดูตามขั้น',
    photos: [{f: 'spi_flash_soic8.jpg', t: 'ชิป BIOS แบบนี้อยู่บนบอร์ด ช่วง BIOS จึงเกิดก่อน GRUB และก่อนที่ดิสก์จะถูกอ่าน'}],
    say: ['ในโหมดนี้ เราจะทำตามใบงานบนจอ console ของ SW-800 ตั้งแต่กดเปิดเครื่อง',
      'งานแรกคือเข้า ONIE Rescue จาก SONiC ด้วย grub-reboot เพื่อเข้าไปดูดิสก์โดยไม่ลบอะไร',
      'งานที่สองคือลง SONiC ใหม่ด้วยมือ ให้เลือก Install จากเมนูของ ONIE สั่ง onie-stop แล้วใช้ URL ที่ตรงกับใบงาน',
      'ระหว่างทำ ให้ดูแถบดิสก์ด้านล่างซ้าย ถ้าเลือก Uninstall หรือ Embed ส่วนของ NOS จะกลายเป็นสีแดงทันที'],
    enter(api) {
      API = api; api.chip(null); setFocus(api, []); LIVE = []; labReset(); power(api, false); setStage(api, -1); setDisk(api, []);
      tSet(api, [['# เครื่องปิดอยู่ ลง SONiC 202405.12 ไว้แล้ว (ตัวอย่าง)', 'n']]); logCard(api, 'สิ่งที่เกิดบน console'); labCard(api); api.side(labSide()); frame(api, 0);
    },
    async go(api) {
      labReset(); setDisk(api, []); logCard(api, 'สิ่งที่เกิดบน console');
      const say = t => api.chip(700, 560, t);
      say('กดเปิดเครื่อง แล้วกด Enter ที่ SONiC'); await labAct(api, 'power'); await api.sleep(1200); await labAct(api, 'enter'); await api.sleep(900);
      say('จาก SONiC เข้า ONIE Rescue ครั้งเดียว'); await labAct(api, 'grubreboot'); await labAct(api, 'mode'); await labAct(api, 'reboot'); await api.sleep(1500);
      say('ลงใหม่: รีบูตแล้วเลือก ONIE ตามด้วย Install OS'); await labAct(api, 'reboot'); await api.sleep(800);
      LS.sel = 2; menuLab(api); await api.sleep(700); await labAct(api, 'enter'); await api.sleep(800); LS.sel = 0; menuLab(api); await labAct(api, 'enter'); await api.sleep(2500);
      say('onie-stop ก่อน แล้วลงด้วย URL ตามใบงาน'); await labAct(api, 'onie-stop'); await labAct(api, 'nos-ok'); await api.sleep(800); await labAct(api, 'enter');
      api.chip(null);
    }
  }
});
}
