/* สรุป Linux หน้างาน · หน้า 07 อ่าน boot log, dmesg และ journalctl
   Facts: TestBench/handbook/summary4/p07_bootlog.py (deeper: handbook-linux/src/L3.py)
   Real computation: which log holds which boot stage; a real grep -n -E over a console log + verdict from the last key line;
   dmesg -T clock = boot time + seconds since boot; -l level filter; journald Storage=auto keeps boots only when
   /var/log/journal exists (list-boots, -b -1). Lab: five sample units, classify boot fail / test fail / station problem. */
{
const E = TDX.api.esc;
let I, API;
/* ---------- motion core ---------- */
let NOW = -1, LIVE = [], PH = 0, RINGON = true;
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
const dots = (name, n, cls = '') => Array.from({length: n}, (_, j) => `<circle class="x307-dot ${cls}" data-p="${name}" data-k="${(j / n).toFixed(3)}" r="4.2" cx="-20" cy="-20"/>`).join('');
function setFocus(api, ids) { api.qa('.x307-hl').forEach(h => { const on = ids.includes(h.id.slice(8)); h.classList.toggle('on', on); if (!on) h.style.opacity = ''; }); }
const RN = 12, RX0 = 30, RW = 34;
function frame(api, ph) {
  PH = ph;
  api.qa('.x307-dot').forEach(d => {
    const p = d.dataset.p, on = LIVE.includes(p) && PATHS[p];
    d.style.opacity = on ? 1 : 0;
    if (on) { const [x, y] = ptAlong(PATHS[p], (ph * (SPD[p] || .5) + +d.dataset.k) % 1); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); }
  });
  api.qa('.x307-hl.on').forEach(h => { h.style.opacity = (.4 + .6 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
  // ring buffer: new messages push in from the left, the oldest fall off the right end
  const flow = LIVE.includes('ring');
  api.qa('.x307-rm').forEach((m, i) => {
    const u = flow ? (i + ph * .9) % RN : i, x = RX0 + u * RW;
    m.setAttribute('transform', `translate(${x.toFixed(1)},0)`);
    m.style.opacity = !RINGON ? 0 : u > RN - 1 ? (RN - u).toFixed(2) : u < .6 ? (u / .6).toFixed(2) : 1;
  });
  api.qa('.x307-led').forEach((l, i) => { l.style.opacity = Math.sin(ph * 5 + i * 1.9) > -.4 ? 1 : .3; });
  const cur = api.q('#x307-cur'); if (cur) cur.style.opacity = (ph % 1) < .5 ? 1 : 0;
  const rec = api.q('#x307-rec'); if (rec) rec.style.opacity = REC ? (.35 + .65 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2) : .15;
}
async function ambient(api, st) { let n = 0; for (;;) { await api.tween(1000, e => frame(api, n + e)); n++; if (st.done && !talking()) break; } }
function pulse(api, ms = 6000) { const n0 = PH; api.tween(ms, e => frame(api, n0 + e * ms / 1000)).catch(() => {}); }

/* ---------- terminal ---------- */
let TL = [];
const ROWS = 24, TX0 = 671, TY0 = 60, LH = 19.5;
const cut = s => s.length > 49 ? s.slice(0, 48) + '…' : s;
function tDraw(api) {
  const g = api.q('#x307-tl'); if (!g) return;
  const L = TL.slice(-ROWS);
  g.innerHTML = L.map((l, i) => `<text x="${TX0}" y="${TY0 + i * LH}" class="x307-t ${l[1] || ''}">${E(cut(l[0]))}</text>`).join('');
  const last = L[L.length - 1], c = api.q('#x307-cur');
  if (c) { c.setAttribute('y', TY0 + Math.max(0, L.length - 1) * LH - 12); c.setAttribute('x', TX0 + Math.min(48, last ? last[0].length : 0) * 7.22 + 2); }
}
const tSet = (api, lines) => { TL = lines.map(l => Array.isArray(l) ? l.slice() : [l, '']); tDraw(api); };
const tPush = (api, s, c = '') => { TL.push([s, c]); if (TL.length > 300) TL.splice(0, TL.length - 300); tDraw(api); };
async function tType(api, cmd, prompt = 'tdev@tester-07:~$') {
  TL.push([prompt + ' ', 'p']);
  for (let i = 1; i <= cmd.length; i++) { TL[TL.length - 1][0] = prompt + ' ' + cmd.slice(0, i); tDraw(api); await api.sleep(cmd.length > 30 ? 18 : 32); }
  await api.sleep(250);
}
async function tOut(api, lines, gap = 200) { for (const l of lines) { Array.isArray(l) ? tPush(api, l[0], l[1]) : tPush(api, l); await api.sleep(gap); } }

/* ---------- facts: where each stage's messages end up (page 07, figure "ข้อความไปเก็บที่ไหน") ---------- */
const STG = ['BIOS', 'GRUB', 'kernel', 'service', 'login'];
const WHERE = {console: [1, 1, 1, 1, 1], dmesg: [0, 0, 1, 0, 0], journal: [0, 0, 1, 1, 0]};
let REC = false, RECAT = 0; // console recording on, and from which stage it started

/* ---------- sample console logs (ตัวอย่าง) ---------- */
const LOGS = {
  16: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [38, 'Loading SONiC-OS-202405.12-sw800 initial ramdisk ...'], [41, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...'], [42, '[    0.000000] Kernel command line: ... console=ttyS0,115200n8'], [210, '[    4.811020] ...'], [387, '[    9.402391] ...'], [388, '[    9.402398] Kernel panic - not syncing: VFS: Unable to mount root fs on unknown-block(0,0)']],
  15: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [38, 'Loading SONiC-OS-202405.12-sw800 initial ramdisk ...'], [41, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...'], [300, '[   18.402117] systemd[1]: ...'], [512, 'sw800 login:']]
};
function grepN(lines, pat) { let rx; try { rx = new RegExp(pat); } catch (e) { return {err: 'pattern อ่านไม่ออก'}; } return {hit: lines.filter(([, t]) => rx.test(t))}; }
function verdict(lines) { // from the last key line, as in the page's table
  const last = [...lines].reverse().find(([, t]) => /login:|Kernel panic|grub rescue>|Attempting|Loading|Linux version/.test(t));
  if (!last) return ['ยังสรุปไม่ได้', 'may', 'ไม่เจอคำหลักเลย ให้ลอง pattern อื่น'];
  const t = last[1];
  if (/login:/.test(t)) return ['บูตผ่าน', 'ok', 'ถึง login แล้ว ถ้าสถานีขึ้น FAIL คือ test fail ให้อ่านผลสถานี dmesg และ journalctl'];
  if (/Kernel panic/.test(t)) return ['บูตไม่ขึ้น', 'bad', 'จดเหตุผลหลังเครื่องหมาย : แล้วอ่านขึ้นไปอีก 20 ถึง 30 บรรทัด แนบ log ทั้งก้อน'];
  if (/grub rescue>/.test(t)) return ['บูตไม่ขึ้น', 'bad', 'เข้า ONIE Rescue ดูดิสก์'];
  if (/Attempting/.test(t)) return ['บูตไม่ขึ้น', 'bad', 'ดูเมนู GRUB ว่ามี SONiC ไหม'];
  if (/Loading/.test(t)) return ['ยังสรุปไม่ได้', 'may', 'ลอง ping หรือ ssh ถ้าเข้าได้ = บูตผ่าน แต่ console= ไม่ตรง'];
  return ['ยังสรุปไม่ได้', 'may', 'ข้อความสุดท้ายเป็นของ kernel แต่ยังไม่ถึง login ให้ดูต่อว่าค้างหรือไม่'];
}

/* ---------- scene ---------- */
function draw(api) {
  I = api.iso(30, 262, 150);
  const {P, cbox, text, top} = I, f = v => v.toFixed(1);
  const face = (yF, x0, x1, z0, z1, col, cls = '') => `<polygon class="${cls}" points="${[[x0, yF, z0], [x1, yF, z0], [x1, yF, z1], [x0, yF, z1]].map(p => P(...p).map(f).join(',')).join(' ')}" style="fill:${col};stroke:#00000066;stroke-width:.6"/>`;
  let s = I.grid(-4, 16, -2, 10, 2);
  // console cable to the tester
  const cab = [[1, 6, .7], [1, 6.5, .05], [-.9, 6.5, .05], [-.9, 4.6, .05], [-1.2, 4.6, 1.0]];
  s += `<polyline class="x307-cab" points="${I.pts(cab)}"/>`;
  // open SW-800
  s += cbox(0, 0, 0, 12, 6, .3, '#4a4f57') + top(.31, .25, 11.75, .25, 5.75, 'x307-pcb');
  s += cbox(0, 0, .3, 12, .15, 1.1, '#3a3f47') + cbox(0, 0, .3, .15, 6, 1.1, '#3a3f47');
  for (let i = 0; i < 4; i++) s += cbox(.5 + i * 1.65, .35, .31, 1.45, 1.45, .9, '#2b2e33') + (() => { const [cx, cy] = P(.5 + i * 1.65 + .72, 1.07, 1.22); return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="19" ry="10.5" style="fill:#15171a;stroke:#5d636c;stroke-width:1.2"/>`; })();
  s += cbox(7.6, .35, .31, 4, 1.5, 1.0, '#9aa1ab');
  s += I.ic(.9, 2.4, 1.7, 1.7, 'CPU', {z: .31, pins: 9, quad: true, H: .35, fs: 10});
  s += cbox(3.2, 2.5, .31, .22, 2.4, .6, '#1f6b3a') + [0, 1, 2, 3].map(k => cbox(3.42, 2.6 + k * .58, .4, .02, .42, .4, '#151515')).join('');
  s += text(3.3, 3.7, .9, 'RAM', 'x307-sl', -14);
  s += cbox(3.6, 4.4, .31, 3.2, .8, .1, '#1f5b33') + cbox(3.9, 4.5, .41, 1.1, .6, .08, '#151515') + cbox(5.2, 4.5, .41, 1.1, .6, .08, '#151515');
  s += text(4.4, 4.8, .5, 'SSD', 'x307-sl', -12);
  s += cbox(7.2, 2.3, .31, 3.2, 3.2, .25, '#9aa1ab');
  for (let k = 0; k < 9; k++) s += cbox(7.3 + k * .35, 2.4, .56, .1, 3.0, .75, '#c4c9d0');
  for (const [a, b] of [[.6, 1.4], [1.7, 2.5]]) s += face(6.005, a, b, .5, 1.25, '#c9ced6') + face(6.01, a + .12, b - .12, .58, 1.12, '#101114');
  for (let i = 0; i < 10; i++) { const x0 = 3.0 + i * .85; s += face(6.005, x0, x0 + .7, .45, 1.2, '#9aa1ab') + face(6.01, x0 + .07, x0 + .63, .52, 1.12, '#15171a') + face(6.012, x0 + .1, x0 + .3, 1.25, 1.36, '#4fd18b', 'x307-led'); }
  s += text(7, 6, 0, 'SW-800 ตัวที่ 16 (ตัวอย่าง)', 'nm', 30).replace('<text ', '<text id="x307-sw" ');
  // tester-07 (small tower) with the console log file
  s += cbox(-2.6, 3.6, 0, 1.4, 1.8, 2.6, '#4a4f57') + face(5.4, -2.45, -1.35, 2.1, 2.35, '#24272c') + face(5.4, -2.4, -2.25, .4, .52, '#4fd18b');
  s += text(-1.9, 4.5, 2.6, 'tester-07', 'nm', -8);
  s += `<g id="x307-file"><path class="x307-doc" d="M20 318 h120 l14 14 v46 h-134 z"/><path class="x307-doc" d="M140 318 v14 h14" style="fill:none"/>
    <text class="x307-fn" x="28" y="338">sw800-16_console.log</text><text id="x307-fl" class="x307-fs" x="28" y="356">ยังไม่ได้บันทึก</text>
    <circle id="x307-rec" class="x307-rec" cx="140" cy="368" r="5"/><text class="x307-fs" x="132" y="372" text-anchor="end">REC</text></g>`;
  // where-each-stage-goes matrix (top)
  const CX = i => 250 + i * 86;
  s += `<g id="x307-mx"><rect class="x307-box" x="14" y="8" width="620" height="104" rx="6"/><text class="x307-it" x="24" y="28">ข้อความแต่ละช่วงไปอยู่ที่ไหน</text>
    ${STG.map((n, i) => `<text class="x307-mh" x="${CX(i)}" y="28" text-anchor="middle">${n}</text>`).join('')}
    ${[['console', 'จอ console (ไฟล์ที่บันทึก)'], ['dmesg', 'dmesg (ring buffer)'], ['journal', 'journalctl']].map(([k, n], r) => `<text class="x307-mr" x="24" y="${54 + r * 24}">${n}</text>` + STG.map((_, i) => `<circle class="x307-mc ${WHERE[k][i] ? 'y' : 'n'}" id="x307-m${k}${i}" cx="${CX(i)}" cy="${50 + r * 24}" r="${WHERE[k][i] ? 7 : 4}"/>`).join('')).join('')}</g>
    <rect id="x307-hl-mx" class="x307-hl" x="10" y="4" width="628" height="112" rx="8"/>`;
  // ring buffer strip + journal on disk (bottom left)
  s += `<g id="x307-rb"><rect class="x307-box" x="14" y="452" width="430" height="94" rx="6"/><text class="x307-it" x="24" y="472">ring buffer ใน RAM ขนาดจำกัด</text>
    <text class="x307-fs" x="434" y="472" text-anchor="end">ใหม่เข้าซ้าย เก่าหลุดขวา</text><rect class="x307-slot" x="${RX0 - 2}" y="484" width="${RN * RW}" height="34" rx="4"/>
    ${Array.from({length: RN}, (_, i) => { const k = ['w', 'i', 'i', 'e', 'i', 'w', 'i', 'i', 'w', 'i', 'e', 'i'][i]; return `<g class="x307-rm ${k}"><rect x="1" y="488" width="${RW - 4}" height="26" rx="3"/><text x="${RW / 2}" y="505" text-anchor="middle">${{w: 'warn', i: 'info', e: 'err'}[k]}</text></g>`; }).join('')}
    <text id="x307-rbn" class="x307-fs" x="24" y="537">รีบูตแล้วหายหมด และเริ่มใหม่</text></g>
    <rect id="x307-hl-rb" class="x307-hl" x="10" y="448" width="438" height="102" rx="8"/>
    <g id="x307-jd"><rect class="x307-box" x="456" y="452" width="180" height="94" rx="6"/><text class="x307-it" x="466" y="472">journal บนดิสก์</text>
    <g id="x307-jb1" class="x307-jb"><rect x="466" y="482" width="76" height="30" rx="4"/><text x="504" y="502" text-anchor="middle">รอบ -1</text></g>
    <g id="x307-jb0" class="x307-jb on"><rect x="550" y="482" width="76" height="30" rx="4"/><text x="588" y="502" text-anchor="middle">รอบ 0</text></g>
    <text id="x307-jn" class="x307-fs" x="466" y="532"></text></g>
    <rect id="x307-hl-jd" class="x307-hl" x="452" y="448" width="188" height="102" rx="8"/>`;
  // highlights in the scene
  const hlTop = (id, x0, x1, y0, y1, z) => `<polygon id="x307-hl-${id}" class="x307-hl" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
  s += hlTop('cpu', .5, 2.9, 2.0, 4.4, .7) + hlTop('ram', 2.9, 3.8, 2.3, 5.1, .95) + hlTop('ssd', 3.4, 7.0, 4.2, 5.4, .5);
  s += `<rect id="x307-hl-file" class="x307-hl" x="14" y="312" width="146" height="72" rx="6"/>`;
  // terminal
  s += `<rect x="655" y="8" width="375" height="538" rx="8" style="fill:#2a2e34;stroke:#15181b"/><text id="x307-tt" class="x307-mt" x="668" y="28">จอของ tester-07</text>
    <rect x="663" y="38" width="359" height="500" rx="3" style="fill:#12171d"/><g id="x307-tl"></g><rect id="x307-cur" width="8" height="15" style="fill:#9fe3b5"/>
    <rect id="x307-hl-term" class="x307-hl" x="650" y="4" width="385" height="546" rx="10"/>`;
  PATHS.con = cab.map(p => P(...p));
  PATHS.ring = [[1.75, 3.25, .7], [3.3, 3.7, .9]].map(p => P(...p));
  PATHS.jour = [[1.75, 3.25, .7], [2.6, 4.8, .5], [5.2, 4.8, .5]].map(p => P(...p));
  SPD.con = .5; SPD.ring = .8; SPD.jour = .5;
  s += dots('con', 4) + dots('ring', 3) + dots('jour', 3, 'x307-dj');
  return s;
}
function setRec(api, on, at = 0) {
  REC = on; RECAT = at;
  api.q('#x307-fl').textContent = on ? (at === 0 ? 'บันทึกตั้งแต่ก่อนเปิดเครื่อง' : `เริ่มบันทึกตอนช่วง ${STG[at]}`) : 'ยังไม่ได้บันทึก';
  STG.forEach((_, i) => { const c = api.q('#x307-mconsole' + i); c.setAttribute('class', 'x307-mc ' + (!on ? 'n' : i >= at ? 'y' : 'lost')); c.setAttribute('r', on && i >= at ? 7 : 4); });
}
function setJournal(api, persist, prev = true) {
  api.q('#x307-jb1').setAttribute('class', 'x307-jb' + (persist && prev ? ' on' : ' gone'));
  api.q('#x307-jn').textContent = persist ? 'มี /var/log/journal เก็บข้ามรอบได้' : 'ไม่มีโฟลเดอร์ เก็บใน RAM อย่างเดียว';
}
const chipAt = (api, pt, t, c) => { const [x, y] = I.P(...pt); api.chip(x - 60, y, t, c); };

/* ---------- card B ---------- */
let NB = 0;
const logCard = (api, t = 'สิ่งที่อ่านได้จาก log') => { NB = 0; api.cardB(t, 'ตัวอย่าง', api.logTable(['#', 'เห็นอะไร', 'สรุป'], 'กด PLAY หรือลองเล่นการ์ดทางซ้าย')); };
const row = (api, what, res, cls = 'ok') => api.log([++NB, E(what), api.res(res, cls)], cls === 'bad' ? 'bad' : '');

/* ---------- step cards ---------- */
let RSTART = 0;
function cardWhere(api) {
  const opts = [['ก่อนกดเปิดเครื่อง', 0], ['หลังเห็น GRUB', 2], ['หลังเห็น login แล้ว', 4], ['ไม่ได้บันทึกเลย', -1]];
  const lost = RSTART < 0 ? STG : STG.slice(0, RSTART);
  api.cardA('เปิดบันทึก console ตอนไหน', 'คิดจากตารางในภาพ', `<div class="defs">${opts.map(([t, v]) => `<button data-r="${v}" aria-pressed="${RSTART === v}">${E(t)}</button>`).join('')}</div>
    <div class="mes"><table><thead><tr><th>ช่วง</th><th>ไฟล์ console</th><th>dmesg</th><th>journalctl</th></tr></thead><tbody>${STG.map((n, i) => `<tr class="${(RSTART < 0 || i < RSTART) && !WHERE.dmesg[i] && !WHERE.journal[i] ? 'bad' : ''}"><td>${n}</td><td>${RSTART >= 0 && i >= RSTART ? api.res('มี', 'ok') : api.res('หาย', 'bad')}</td><td>${WHERE.dmesg[i] ? 'มี' : '-'}</td><td>${WHERE.journal[i] ? 'มี' : '-'}</td></tr>`).join('')}</tbody></table></div>
    <p class="defnote">${lost.filter(n => n === 'BIOS' || n === 'GRUB').length ? '<b class="x307-hot">ข้อความของ BIOS และ GRUB หายไปแล้ว</b> เพราะสองช่วงนี้ไม่อยู่ใน dmesg หรือ journalctl' : 'ได้ครบทุกช่วง ตั้งชื่อไฟล์ตามเครื่องและเวลา แล้วแนบทั้งก้อน'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; RSTART = +b.dataset.r; setRec(api, RSTART >= 0, Math.max(0, RSTART)); setFocus(api, ['mx', 'file']); pulse(api, 2500); cardWhere(api); };
  api.A.oninput = api.A.onchange = null;
}
let GU = 16, GP = 'Loading|Linux version|panic|login:';
function cardGrep(api) {
  const r = grepN(LOGS[GU], GP), v = r.hit ? verdict(r.hit) : ['-', 'may', r.err];
  api.cardA('grep -n -E หาคำหลักใน log', 'grep จริงบน log ตัวอย่าง', `<div class="defs">${[16, 15].map(u => `<button data-u="${u}" aria-pressed="${GU === u}">ตัวที่ ${u}</button>`).join('')}</div>
    <div class="x307-row"><label>grep -n -E <input id="x307-gp" value="${E(GP)}" autocomplete="off" spellcheck="false" style="width:250px"></label></div>
    <div class="x307-code">${r.hit ? (r.hit.map(([n, t]) => `${n}:${E(t)}`).join('<br>') || '(ไม่มีบรรทัดที่ตรง)') : E(r.err)}</div>
    <div class="kv" style="padding:8px 16px 14px"><div>สรุปเป็น</div><div>${api.res(v[0], v[1])}</div><div>ทำต่อ</div><div>${E(v[2])}</div></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; GU = +b.dataset.u; cardGrep(api); showGrep(api); };
  api.A.oninput = e => { if (e.target.id !== 'x307-gp') return; GP = e.target.value; const p = e.target.selectionStart; cardGrep(api); const el = document.getElementById('x307-gp'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onchange = null;
}
function showGrep(api) { const r = grepN(LOGS[GU], GP); tSet(api, [[`$ grep -n -E "${GP}" sw800-${GU}_console.log`, 'p'], ...(r.hit || []).map(([n, t]) => [`${n}:${t}`, /panic/.test(t) ? 'r' : /login:/.test(t) ? 'g' : ''])]); setFocus(api, ['term', 'file']); pulse(api, 2000); }
const DM = [['info', 8100.120044, 'eth0: ... (ข้อความทั่วไป)'], ['warn', 8110.330120, 'pcieport 0000:00:09.0: AER: Corrected error ...'], ['warn', 8123.554100, 'python3 invoked oom-killer: gfp_mask=...'], ['err', 8123.554210, 'Out of memory: Killed process 812 (python3)']];
let BT = '07:58:40', SEC = '8123.554210', LV = {err: true, warn: true, info: false};
function addClock(hms, s) {
  const m = hms.match(/^(\d{1,2}):(\d{2}):(\d{2})$/), x = parseFloat(s); if (!m || isNaN(x)) return null;
  let t = (+m[1] * 3600 + +m[2] * 60 + +m[3] + Math.floor(x)) % 86400; const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(t / 3600))}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`;
}
function cardDmesg(api) {
  const c = addClock(BT, SEC), lv = Object.keys(LV).filter(k => LV[k]);
  const shown = DM.filter(d => LV[d[0]]);
  api.cardA('dmesg -T คิดเวลาเป็นนาฬิกา', 'คำนวณจริง', `<div class="x307-row"><label>บูตเมื่อ <input id="x307-bt" value="${E(BT)}" style="width:100px" autocomplete="off"></label><label>เลขใน [ ] <input id="x307-sec" value="${E(SEC)}" style="width:130px" autocomplete="off"></label></div>
    <div class="big">${c || '-'} <small>บูต + วินาทีนับจากบูต</small></div>
    <div class="x307-row">dmesg -l ${['err', 'warn', 'info'].map(k => `<label class="x307-chk"><input type="checkbox" data-l="${k}" ${LV[k] ? 'checked' : ''}> ${k}</label>`).join('')}</div>
    <div class="x307-code">$ sudo dmesg -T -l ${lv.join(',') || '(ไม่เลือก)'}<br>${shown.map(d => `[${addClock(BT, d[1]) || '?'}] ${E(d[2])}`).join('<br>') || '(ไม่มีบรรทัด)'}</div>
    <p class="defnote">${!LV.warn ? '<b class="x307-hot">ใช้ -l err อย่างเดียวจะไม่เห็น AER ชนิด corrected</b> เพราะขึ้นเป็น warning' : 'AER ชนิด corrected ขึ้นเป็น warning จึงต้องใส่ warn ด้วย'} (เวลาในวงเล็บแสดงแบบย่อ ตัวอย่าง)</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x307-bt') BT = e.target.value; else if (id === 'x307-sec') SEC = e.target.value; else return; const p = e.target.selectionStart; cardDmesg(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(p, p); };
  api.A.onchange = e => { const k = e.target.dataset.l; if (!k) return; LV[k] = e.target.checked; cardDmesg(api); tSet(api, [['$ sudo dmesg -T -l ' + Object.keys(LV).filter(x => LV[x]).join(','), 'p'], ...DM.filter(d => LV[d[0]]).map(d => [`[${addClock(BT, d[1])}] ${d[2]}`, d[0] === 'err' ? 'r' : d[0] === 'warn' ? 'y' : ''])]); LIVE = ['ring']; pulse(api, 2500); };
  api.A.onclick = null;
}
let JP = true, NBOOT = 2, ENDK = 0;
function cardJournal(api) {
  const rows = JP ? Array.from({length: NBOOT}, (_, i) => i - NBOOT + 1) : [0];
  const ends = [['02:04:51 ... read DOM port 17', 'จบดื้อ ๆ กลางงาน', 'ไฟดับ ค้างจนโดนรีเซ็ต หรือ panic ที่เขียนลงดิสก์ไม่ทัน', 'bad'], ['systemd[1]: Stopping ...', 'หยุด service ทีละตัว', 'มีคนหรือโปรแกรมสั่งรีบูต ให้ไล่ต่อว่าใครสั่ง', 'may']];
  api.cardA('journalctl ย้อนดูรอบก่อน', 'จำลองตาม Storage=auto', `<div class="x307-row"><label class="x307-chk"><input type="checkbox" id="x307-jp" ${JP ? 'checked' : ''}> มีโฟลเดอร์ /var/log/journal</label><button class="x307-b" data-a="reboot">รีบูต</button></div>
    <div class="x307-code">$ journalctl --list-boots<br>${rows.map(i => `${String(i).padStart(3)} ${i === 0 ? '1a2b…eeff' : '8c3e…e6f7'}`).join('<br>')}<br><br>$ journalctl -k -b -1 -p warning -n 20<br>${JP && NBOOT > 1 ? '(ข้อความ kernel ของรอบก่อน)' : '<span class="x307-hot">Specifying boot ID or boot offset has no effect, no persistent journal was found.</span>'}</div>
    <p class="defnote">${JP ? (NBOOT > 1 ? 'เห็นรอบก่อนได้ เพราะ journald เก็บลงดิสก์' : 'เพิ่งมีรอบเดียว ลองกดรีบูต') : '<b class="x307-hot">ขึ้นบรรทัดเดียวทั้งที่เคยรีบูต = เครื่องไม่เก็บรอบเก่า</b> ที่เห็นต่อจาก -b -1 คือรอบนี้ ไม่ใช่รอบก่อน'}</p>
    <div class="defs">${ends.map((x, i) => `<button data-e="${i}" aria-pressed="${ENDK === i}"><code>${E(x[0])}</code></button>`).join('')}</div>
    <p class="result" style="margin:0 16px 14px">${api.res(ends[ENDK][1], ends[ENDK][3])} ${E(ends[ENDK][2])}</p>`);
  api.A.onchange = e => { if (e.target.id !== 'x307-jp') return; JP = e.target.checked; NBOOT = 1; setJournal(api, JP, false); cardJournal(api); };
  api.A.onclick = e => {
    const b = e.target.closest('[data-a],[data-e]'); if (!b) return;
    if (b.dataset.e) { ENDK = +b.dataset.e; cardJournal(api); return; }
    NBOOT++; RINGON = false; frame(api, PH); api.sleep(900).then(() => { RINGON = true; }, () => { RINGON = true; }); setJournal(api, JP, JP); setFocus(api, ['rb', 'jd']); LIVE = ['ring', 'jour']; pulse(api, 3000);
    row(api, 'รีบูต', JP ? 'ring buffer ว่าง journal เก็บรอบเก่า' : 'ring buffer และ journal ใน RAM หายหมด', JP ? 'ok' : 'bad'); cardJournal(api);
  };
  api.A.oninput = null;
}

/* ---------- lab: classify five units ---------- */
const UNITS = {
  15: {why: 'test', grep: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [41, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...'], [512, 'sw800 login:']], tail: ['sw800 login:', '(สถานีขึ้น FAIL ที่ขั้นทดสอบพอร์ต)'], ssh: true, boots: 1},
  16: {why: 'boot', grep: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [41, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...'], [388, '[    9.402398] Kernel panic - not syncing: VFS: Unable']], tail: ['Kernel panic - not syncing: VFS: Unable to mount', 'root fs on unknown-block(0,0)'], ssh: false},
  12: {why: 'station', grep: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [41, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...'], [530, 'sw800 login:']], tail: ['sw800 login:', '(สคริปต์หายเงียบ ไม่มีทั้ง PASS และ FAIL)'], ssh: true, oom: true, boots: 1},
  17: {why: 'test', grep: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [512, 'sw800 login:'], [1840, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [2315, 'sw800 login:']], tail: ['sw800 login:', '(ก่อนหน้านี้เห็นข้อความ BIOS อีกรอบกลางการทดสอบ)'], ssh: true, boots: 2},
  18: {why: 'console', grep: [[37, 'Loading SONiC-OS-202405.12-sw800 kernel ...'], [38, 'Loading SONiC-OS-202405.12-sw800 initial ramdisk ...']], tail: ['Loading SONiC-OS-202405.12-sw800 initial ramdisk ...', '(เงียบต่อจากนี้)'], ssh: true, boots: 1}
};
const VERD = [['boot', 'บูตไม่ขึ้น'], ['test', 'test fail'], ['station', 'ปัญหาสถานี ทดสอบใหม่'], ['console', 'บูตผ่าน แค่ console ไม่ออก']];
let LS;
function labReset() { LS = {u: 16, ans: {}, cleared: false, ran: {}}; }
function labSide() {
  const ids = Object.keys(UNITS), ok = ids.filter(u => LS.ans[u] === UNITS[u].why).length;
  return `<div class="blk stepc"><h3><i>${ok}</i>ไล่ห้าตัวในล็อตนี้</h3><p>เครื่อง SW-800 ห้าตัว (ตัวอย่าง) มีผลไม่ปกติ ให้อ่าน log ของแต่ละตัวด้วยคำสั่งในการ์ด แล้วตัดสินว่าบูตไม่ขึ้น test fail ปัญหาสถานี หรือบูตผ่านแต่ console ไม่ออก</p></div>
    <div class="blk"><ul class="x307-mis">${ids.map(u => { const a = LS.ans[u], r = a === UNITS[u].why; return `<li class="${a ? (r ? 'ok' : 'bad') : ''}"><i>${a ? (r ? '✓' : '!') : u}</i><span>ตัวที่ ${u}: ${a ? E(VERD.find(v => v[0] === a)[1]) + (r ? '' : ' ยังไม่ถูก ลองอ่าน log อีกครั้ง') : 'ยังไม่ตัดสิน'}</span></li>`; }).join('')}</ul></div>
    ${LS.cleared ? '<div class="blk miss"><h4>พลาดแล้ว</h4><ul><li>สั่ง <code>dmesg -C</code> ไปแล้ว ring buffer ถูกล้างและเอากลับมาไม่ได้ คนที่มาไล่ต่อจะไม่เห็นหลักฐาน</li></ul></div>' : ''}`;
}
function labCard(api) {
  const u = LS.u, cmd = (a, t) => `<button data-a="${a}">${E(t)}</button>`;
  api.cardA('อ่าน log แล้วตัดสิน', 'ตัวอย่าง', `<div class="defs">${Object.keys(UNITS).map(x => `<button data-u="${x}" aria-pressed="${+x === u}">ตัวที่ ${x}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${cmd('grep', 'grep คำหลักใน console log')}${cmd('tail', 'tail -n 2 console log')}${cmd('ssh', 'ping แล้ว ssh')}${cmd('dmesg', 'dmesg บน tester-07')}${cmd('boots', 'journalctl --list-boots')}${cmd('prev', 'journalctl -b -1 -n 3')}${cmd('clear', 'sudo dmesg -C')}</div>
    <div class="defs" style="padding-top:0">${VERD.map(([k, t]) => `<button data-v="${k}" class="x307-v ${LS.ans[u] === k ? (k === UNITS[u].why ? 'ok' : 'bad') : ''}">${E(t)}</button>`).join('')}</div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-u],[data-a],[data-v]'); if (!b) return;
    if (b.dataset.u) { LS.u = +b.dataset.u; api.q('#x307-sw').textContent = `SW-800 ตัวที่ ${LS.u} (ตัวอย่าง)`; tSet(api, [[`# ตัวที่ ${LS.u}`, 'n']]); labCard(api); return; }
    if (b.dataset.v) { LS.ans[u] = b.dataset.v; const r = b.dataset.v === UNITS[u].why; row(api, `ตัดสินตัวที่ ${u}: ${VERD.find(v => v[0] === b.dataset.v)[1]}`, r ? 'ถูก' : 'ยังไม่ถูก', r ? 'ok' : 'bad'); labCard(api); api.side(labSide()); return; }
    labCmd(api, b.dataset.a).catch(() => {});
  };
  api.A.oninput = api.A.onchange = null;
}
async function labCmd(api, a) {
  const u = LS.u, U = UNITS[u], f = `sw800-${u}_console.log`;
  if (a === 'grep') { await tType(api, `grep -n -E "Loading|Linux version|panic|login:" ${f}`); await tOut(api, U.grep.map(([n, t]) => [`${n}:${t}`, /panic/.test(t) ? 'r' : /login:/.test(t) ? 'g' : ''])); setFocus(api, ['file']); }
  else if (a === 'tail') { await tType(api, `tail -n 2 ${f}`); await tOut(api, U.tail.map(t => [t, t.startsWith('(') ? 'n' : /panic/i.test(t) ? 'r' : ''])); }
  else if (a === 'ssh') { await tType(api, `ping -c 2 sw800-${u}`); if (U.ssh) { tPush(api, '2 packets transmitted, 2 received', 'g'); await tType(api, `ssh admin@sw800-${u}`); tPush(api, `admin@sw800-${u}:~$`, 'p'); } else { tPush(api, '2 packets transmitted, 0 received', 'r'); tPush(api, '# เข้าไม่ได้', 'n'); } LIVE = ['con']; pulse(api, 2000); }
  else if (a === 'dmesg') {
    await tType(api, 'sudo dmesg -T -l err,warn | tail -n 2'); LIVE = ['ring']; pulse(api, 2500); setFocus(api, ['rb']);
    if (LS.cleared) tPush(api, '(ว่าง เพราะถูกล้างด้วย dmesg -C แล้ว)', 'r');
    else if (U.oom) await tOut(api, [['[Wed Dec  3 10:14:03 2026] python3 invoked', 'y'], ['    oom-killer: gfp_mask=...', 'y'], ['[Wed Dec  3 10:14:03 2026] Out of memory:', 'r'], ['    Killed process 812 (python3)', 'r']]);
    else tPush(api, '(ไม่มี error หรือ warning ใหม่บน tester-07)', 'n');
  } else if (a === 'clear') {
    await tType(api, 'sudo dmesg -C'); LS.cleared = true; RINGON = false; frame(api, PH); setFocus(api, ['rb']);
    row(api, 'สั่ง dmesg -C บน tester-07', 'ล้างหลักฐาน เอากลับไม่ได้', 'bad'); api.side(labSide());
  } else if (a === 'boots' || a === 'prev') {
    if (!U.ssh) { tPush(api, '# ssh เข้า DUT ไม่ได้ จึงสั่ง journalctl ไม่ได้ หลักฐานมีแค่ console log', 'n'); return; }
    if (a === 'boots') { await tType(api, 'journalctl --list-boots', `admin@sw800-${u}:~$`); tPush(api, 'IDX BOOT ID   FIRST ENTRY  LAST ENTRY'); if (U.boots > 1) tPush(api, ' -1 8c3e…e6f7 Dec 02 08:01 Dec 03 02:04', 'y'); tPush(api, `  0 1a2b…eeff Dec 03 ${U.boots > 1 ? '02:06' : '07:58'} Dec 03 10:12`, U.boots > 1 ? 'y' : ''); setJournal(api, U.boots > 1, U.boots > 1); setFocus(api, ['jd']); }
    else { await tType(api, 'journalctl -b -1 -n 3', `admin@sw800-${u}:~$`); if (U.boots > 1) await tOut(api, ['02:04:12 ... step 41 PASS', '02:04:40 ... step 42 start', ['02:04:51 ... read DOM port 17', 'r'], ['# จบดื้อ ๆ กลางงาน ไม่มี systemd Stopping', 'n']]); else { tPush(api, 'Specifying boot ID or boot offset has no effect,', 'y'); tPush(api, 'no persistent journal was found.', 'y'); tPush(api, '# ที่เห็นต่อจากนี้คือรอบนี้ ไม่ใช่รอบก่อน', 'n'); } setFocus(api, ['jd']); }
    LIVE = ['jour']; pulse(api, 2000);
  }
}

/* ---------- steps ---------- */
const STEPS = [
  {t: 'จับ log จาก console ก่อนกดเปิดเครื่อง',
    photos: [{f: 'console_cable.jpg', t: 'สาย console หัว RJ45 เสียบพอร์ต console ของสวิตช์ อีกปลายเป็น DB9 ต่อเข้าคอมผ่านตัวแปลง USB ข้อความ BIOS กับ GRUB วิ่งผ่านสายนี้ทางเดียว'}, {f: 'uart_cable.jpg', t: 'ถ้าสาย USB-serial หลุดกลางเทส dmesg จะขึ้น disconnected และ log console มีช่องว่าง ต้องบอกไว้ในผล'}],
    say: ['log บูตมีสามแหล่ง คือไฟล์ที่บันทึกจากจอ console, dmesg และ journalctl และแต่ละแหล่งเก็บข้อความไม่เหมือนกัน',
      'ดูตารางด้านบน ข้อความของ BIOS และ GRUB ไม่อยู่ใน dmesg หรือ journalctl เลย มีที่เดียวคือจอ console',
      'dmesg เก็บข้อความของ kernel ส่วน journalctl เก็บทั้งของ kernel และของ service',
      'ถ้าเครื่องบูตไม่ขึ้นและ ssh เข้าไม่ได้ log ของ console คือหลักฐานเดียวที่เรามี',
      'จึงต้องเปิดบันทึกด้วย screen -L หรือคำสั่ง script ก่อนกดเปิดเครื่องทุกครั้ง ดูไฟล์ทางซ้ายที่เริ่มบันทึก',
      'ถ้าเปิดบันทึกหลังเห็น GRUB ไปแล้ว ข้อความของ BIOS กับ GRUB จะหายไปเลย และหากลับมาไม่ได้อีก',
      'ตั้งชื่อไฟล์ตามเครื่องและเวลา เช่น sw800-16_console.log แล้วแนบไฟล์ทั้งก้อน ห้ามตัดต่อ',
      'สิ่งที่ต้องจำคือ เปิดบันทึก console ก่อนกดเปิดเครื่อง เพราะข้อความช่วงแรกมีที่เดียวคือจอ console'],
    p: 'ข้อความของ **BIOS และ GRUB ไม่อยู่ใน dmesg หรือ journalctl** มีที่เดียวคือจอ console เครื่องบูตไม่ขึ้นและ ssh เข้าไม่ได้ log ของ console คือ**หลักฐานเดียว** จึงต้องเปิด `screen -L` หรือ `script` ก่อนกดเปิดเครื่อง',
    kv: [['dmesg', 'ข้อความของ kernel'], ['journalctl', 'kernel และ service'], ['ชื่อไฟล์', 'ตามเครื่องและเวลา แนบ**ทั้งก้อน** ห้ามตัดต่อ'], ['สายหลุด', '`dmesg -w | grep ttyUSB` ขึ้น disconnected ต้องบอกไว้ในผล']],
    mis: ['ลืมเปิดบันทึก console ก่อนเปิดเครื่อง ข้อความ BIOS กับ GRUB **หายไปเลย**'],
    q: {q: 'ข้อความของ GRUB หาได้จากที่ไหน', o: ['dmesg', 'journalctl', 'ไฟล์ที่บันทึกจากจอ console'], a: 2, w: 'BIOS กับ GRUB ทำงานก่อน kernel ข้อความจึงมีแค่บนจอ console'}},
  {t: 'grep หาคำหลัก และดูบรรทัดสุดท้าย',
    say: ['log บูตหนึ่งรอบยาวหลายพันบรรทัด เราจึงใช้ grep -n หาคำหลักของแต่ละช่วง แล้วดูว่าข้อความสุดท้ายเป็นของช่วงไหน',
      'คำหลักคือ Loading ของ GRUB, Linux version ของ kernel, panic และ login ดูบนจอ grep พิมพ์เลขบรรทัดไว้หน้าข้อความด้วย',
      'ตัวที่ 16 มี Loading ที่บรรทัด 37 และ Linux version ที่บรรทัด 41 แล้วไปจบที่ Kernel panic ที่บรรทัด 388 โดยไม่มี login เลย',
      'เมื่อเจอ Kernel panic not syncing ให้จดเหตุผลหลังเครื่องหมายโคลอน แล้วอ่านขึ้นไปอีกยี่สิบถึงสามสิบบรรทัด มักเห็น error ของดิสก์หรือ driver',
      'ตัวที่ 16 จึงสรุปว่าบูตไม่ขึ้น ส่วนตัวที่ 15 ไปถึง sw800 login แล้วสถานีค่อยขึ้น FAIL จึงเป็น test fail',
      'ถ้าบรรทัดสุดท้ายเป็น Loading initial ramdisk แล้วเงียบ ยังสรุปไม่ได้ ให้ลอง ping หรือ ssh ถ้าเข้าได้คือบูตผ่าน แต่ console เท่ากับไม่ตรง',
      'ถ้าเห็น login แล้วมีข้อความ BIOS ขึ้นอีกรอบ แปลว่าเครื่องรีบูตเอง นับเป็น test fail และต้องดู journalctl ของรอบก่อน',
      'สิ่งที่ต้องจำคือ ไม่ถึง login คือบูตไม่ขึ้น ถึงแล้วค่อยพังคือ test fail'],
    p: '`grep -n` หาคำหลัก แล้วดูว่า**ข้อความสุดท้าย**เป็นของช่วงไหน เจอ `Kernel panic - not syncing:` ให้จด**เหตุผลหลังเครื่องหมาย :** แล้วอ่านขึ้นไปอีก 20 ถึง 30 บรรทัด',
    kv: [['grub rescue>', 'บูตไม่ขึ้น เข้า ONIE Rescue ดูดิสก์'], ['Attempting ของ ONIE วน', 'บูตไม่ขึ้น ดูเมนู GRUB ว่ามี SONiC ไหม'], ['login: แล้ว FAIL', 'test fail อ่านผลสถานี dmesg journalctl'], ['login: แล้วเห็น BIOS อีก', 'test fail (รีบูตเอง) ดู `journalctl -b -1`']],
    mis: ['จอเงียบหลัง `Loading ...` แล้วรีบเขียนว่าบูตไม่ขึ้น โดยไม่ได้ลอง ssh ก่อน'],
    q: {q: 'log จบที่ Kernel panic และไม่มี login เลย สรุปว่าอะไร', o: ['test fail', 'บูตไม่ขึ้น', 'ยังสรุปไม่ได้'], a: 1, w: 'เครื่องไม่ถึง login จึงนับเป็นบูตไม่ขึ้น และต้องแนบ log ทั้งก้อน'}},
  {t: 'dmesg ข้อความของ kernel รอบบูตนี้',
    say: ['dmesg แสดงข้อความของ kernel ในรอบบูตนี้ ข้อความเหล่านี้อยู่ใน ring buffer ซึ่งเป็นพื้นที่ใน RAM ที่มีขนาดจำกัด',
      'ดูแถบด้านล่างซ้าย ข้อความใหม่เข้ามาทางซ้ายและดันข้อความเก่าหลุดออกทางขวา และพอรีบูต ring buffer ก็เริ่มใหม่หมด',
      'คำสั่งที่ใช้บ่อยคือ sudo dmesg -T -l err คอมมา warn ตัว -T แปลงเวลาเป็นแบบที่คนอ่านได้ ส่วน -l เลือกเฉพาะ error กับ warning',
      'เลขในวงเล็บเหลี่ยม เช่น 8123.554210 คือวินาทีนับจากบูต ถ้าบูตเวลา 7 นาฬิกา 58 นาที 40 วินาที บวก 8123 วินาที จะได้ 10 นาฬิกา 14 นาที 3 วินาที',
      'ระวังว่า AER ของ PCIe ชนิด corrected ขึ้นเป็น warning ถ้าใช้ -l err อย่างเดียวจะไม่เห็น',
      'เคสจริงบน tester-07 คือ ทดสอบตัวที่ 12 ไปสองชั่วโมงแล้วสคริปต์หายเงียบ ไม่มีทั้ง PASS และ FAIL',
      'dmesg บน tester-07 บอกว่า Out of memory Killed process 812 python3 ตรงเวลากับที่สคริปต์หาย ปัญหาจึงอยู่ที่ tester-07 ไม่ใช่ SW-800 ห้ามตีตัวที่ 12 ว่าเสีย ให้ดู free -h แล้วทดสอบตัวเดิมใหม่',
      'สิ่งที่ต้องจำคือ ใส่ warn ด้วยทุกครั้ง และห้ามสั่ง dmesg -C เพราะเป็นการล้างหลักฐานที่เอากลับมาไม่ได้'],
    p: '`sudo dmesg -T -l err,warn` เอาเฉพาะ error กับ warning `-T` แปลงเวลา `-w` ดูสด เลข `[ 8123.554210]` คือ**วินาทีนับจากบูต** และ AER ชนิด corrected ขึ้นเป็น **warning**',
    kv: [['ตัวอย่าง', 'บูต 07:58:40 + 8123 วินาที = 10:14:03'], ['เคส tester-07', '`Out of memory: Killed process 812 (python3)`'], ['ผลเคสนี้', 'ปัญหาสถานี บันทึกเป็นปัญหาสถานี ดู `free -h` แล้วทดสอบใหม่'], ['ring buffer', 'ข้อความใหม่**ดันของเก่าทิ้ง** และเริ่มใหม่ทุกครั้งที่รีบูต']],
    mis: ['สั่ง `dmesg -C` หรือ `dmesg -c` ตัวแรกล้าง ring buffer ตัวหลังพิมพ์แล้วล้าง **เอากลับมาไม่ได้**', '`dmesg -l err` อย่างเดียว ไม่เห็น AER ชนิด corrected'],
    q: {q: 'บูตเวลา 07:58:40 แล้ว dmesg ขึ้น [ 8123.554210] ข้อความนี้เกิดตอนกี่โมง', o: ['08:06:43', '10:14:03', '09:12:44'], a: 1, w: '8123 วินาทีคือ 2 ชั่วโมง 15 นาที 23 วินาที บวกกับ 07:58:40 ได้ 10:14:03'}},
  {t: 'journalctl ย้อนดูรอบก่อน',
    say: ['journald เป็นตัวเก็บข้อความทั้งของ kernel และของ service ส่วน journalctl คือคำสั่งที่ใช้อ่าน',
      'ค่า Storage เท่ากับ auto ของ journald จะเก็บลงดิสก์ก็ต่อเมื่อมีโฟลเดอร์ var log journal ถ้าไม่มีก็เก็บแค่ใน RAM และรีบูตแล้วหาย',
      'ดูกล่อง journal บนดิสก์ด้านล่าง ถ้ามีโฟลเดอร์ เราจะเห็นรอบก่อนเป็นรอบลบหนึ่ง และรอบนี้เป็นรอบศูนย์',
      'ให้สั่ง journalctl --list-boots ก่อนเสมอ ถ้าขึ้นบรรทัดเดียวทั้งที่เคยรีบูต แปลว่าเครื่องไม่เก็บรอบเก่า',
      'ในตัวอย่าง รอบก่อนจบตอน 02:04 และรอบนี้เริ่ม 02:06 แปลว่าเครื่องรีบูตในช่วงนั้น จากนั้นใช้ journalctl -k -b -1 ดูข้อความ kernel ของรอบก่อน',
      'ถ้ารอบก่อนจบดื้อ ๆ กลางงาน อาจเป็นไฟดับ ค้างจนโดนรีเซ็ต หรือ panic ที่เขียนลงดิสก์ไม่ทัน แต่ถ้าจบด้วย systemd Stopping ทีละตัว แปลว่ามีคนหรือโปรแกรมสั่งรีบูต',
      'ระวังว่าเครื่องที่ขึ้น no persistent journal was found ข้อความที่เห็นต่อจาก -b -1 คือรอบนี้ ไม่ใช่รอบก่อน และ SONiC เก็บข้ามรอบไหมต้องถามพี่',
      'สิ่งที่ต้องจำคือ dmesg ดูรอบนี้ ส่วน journalctl -b -1 ดูรอบก่อน และต้องสั่ง --list-boots ก่อนทุกครั้ง'],
    p: 'ring buffer ขนาดจำกัดและ**เริ่มใหม่ทุกครั้งที่รีบูต** `Storage=auto` ของ journald เก็บลงดิสก์**เฉพาะเมื่อมี `/var/log/journal`** สั่ง `--list-boots` ก่อนเสมอ แล้วใช้ `journalctl -b -1` ดูรอบก่อน',
    kv: [['ตัวอย่าง', '`journalctl -k -b -1 -p warning -n 20`'], ['service', '`journalctl -u station-agent --since "2026-12-03 01:30"` (ชื่อสมมติ)'], ['จบดื้อ ๆ', 'ไฟดับ ค้างจนโดนรีเซ็ต หรือ panic ที่เขียนไม่ทัน'], ['systemd Stopping', 'มีคนหรือโปรแกรมสั่งรีบูต']],
    mis: ['`-b -1` บนเครื่องที่ขึ้น `no persistent journal was found` ที่เห็นคือ**รอบนี้** ไม่ใช่รอบก่อน', 'ลบไฟล์ใน `/var/log/journal` หรือแก้ค่า journald บน DUT เพื่อให้ดิสก์ว่าง ดิสก์ tester เต็มให้แจ้งพี่'],
    q: {q: 'journalctl --list-boots ขึ้นบรรทัดเดียว ทั้งที่เครื่องเพิ่งรีบูตเอง แปลว่าอะไร', o: ['เครื่องไม่เคยรีบูต', 'เครื่องไม่เก็บรอบเก่า journal อยู่ใน RAM อย่างเดียว', 'journalctl เสีย'], a: 1, w: 'ถ้าไม่มี /var/log/journal ข้อความเก็บใน RAM อย่างเดียว รีบูตแล้วรอบเก่าหาย'}}
];

/* ---------- cues ---------- */
const C = (f, live, chip, fn) => ({f, live, chip, fn});
const CUES = [
  [C(['mx', 'file', 'term'], ['con', 'ring', 'jour']), C(['mx'], ['con'], [[1, 6, 2], 'BIOS GRUB มีแค่บนจอ console', 'may']), C(['mx', 'ram', 'ssd'], ['ring', 'jour']), C(['file'], ['con'], [[1, 6, 2], 'หลักฐานเดียว', 'bad']),
    C(['file'], ['con'], null, api => setRec(api, true, 0)), C(['file', 'mx'], ['con'], [[1, 6, 2], 'เปิดช้า BIOS GRUB หาย', 'bad'], api => setRec(api, true, 2)), C(['file'], ['con'], null, api => setRec(api, true, 0)), C(['file', 'mx'], ['con'], [[1, 6, 2], 'เปิดบันทึกก่อนกดเปิดเครื่อง', 'may'])],
  [C(['file', 'term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con'], [[1, 6, 2], 'จดเหตุผลหลังเครื่องหมาย :', 'bad']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con']), C(['term'], ['con'], [[1, 6, 2], 'ไม่ถึง login = บูตไม่ขึ้น', 'may'])],
  [C(['ram', 'rb'], ['ring']), C(['rb'], ['ring']), C(['term'], ['ring']), C(['term'], ['ring']), C(['term', 'rb'], ['ring'], [[3.3, 3.7, 1.6], 'AER corrected = warning', 'may']), C(['file'], ['con'], [[-1.9, 4.5, 3.6], 'ตัวที่ 12 สคริปต์หายเงียบ', 'may']), C(['term'], ['ring'], [[-1.9, 4.5, 3.6], 'ปัญหาที่ tester-07 ไม่ใช่ SW-800', 'bad']), C(['rb'], ['ring'], [[3.3, 3.7, 1.6], 'ห้าม dmesg -C', 'bad'])],
  [C(['ssd', 'jd'], ['jour', 'ring']), C(['ssd', 'jd'], ['jour']), C(['jd'], ['jour']), C(['term'], ['jour']), C(['term', 'jd'], ['jour']), C(['term'], ['jour']), C(['jd'], ['ring'], [[5.2, 4.8, 2], 'no persistent journal = รอบนี้', 'bad']), C(['term', 'jd'], ['jour', 'ring'])],
  [C(['term'], ['con']), C(['file', 'term'], ['con']), C(['rb'], ['ring']), C(['jd'], ['jour'])]
];
async function script(api, k) {
  if (k === 0) {
    tSet(api, [['tdev@tester-07:~$ ', 'p']]);
    await waitSay(api, 4); await tType(api, 'screen -L -Logfile sw800-16_console.log /dev/ttyUSB0 115200'); setRec(api, true, 0); row(api, 'เปิดบันทึกก่อนกดเปิดเครื่อง', 'ได้ครบทุกช่วง', 'ok');
    tPush(api, '(ข้อความของ BIOS ขึ้นกับผู้ผลิต)', 'n'); await api.sleep(600); tPush(api, 'Loading SONiC-OS-202405.12-sw800 kernel ...'); await api.sleep(600); tPush(api, '[    0.000000] Linux version 6.1.0-22-2-amd64 ...');
    await waitSay(api, 5); row(api, 'เปิดบันทึกหลังเห็น GRUB', 'BIOS กับ GRUB หายไป', 'bad');
    await waitSay(api, 6); row(api, 'ตั้งชื่อ sw800-16_console.log', 'แนบทั้งก้อน', 'ok');
  } else if (k === 1) {
    GU = 16; cardGrep(api); tSet(api, [['tdev@tester-07:~$ ', 'p']]);
    await waitSay(api, 1); await tType(api, 'grep -n -E "Loading|Linux version|panic|login:" \\'); tPush(api, '      sw800-16_console.log', 'p');
    await waitSay(api, 2); await tOut(api, [['37:Loading SONiC-OS-202405.12-sw800 kernel ...', ''], ['41:[    0.000000] Linux version 6.1.0-22-2-amd64', ''], ['388:[    9.402398] Kernel panic - not syncing: VFS:', 'r'], ['     Unable to mount root fs on unknown-block(0,0)', 'r']], 700);
    row(api, 'ตัวที่ 16 จบที่ Kernel panic บรรทัด 388', 'บูตไม่ขึ้น', 'bad');
    await waitSay(api, 4); GU = 15; cardGrep(api); await tType(api, 'grep -n -E "Loading|Linux version|panic|login:" sw800-15_console.log');
    await tOut(api, [['37:Loading SONiC-OS-202405.12-sw800 kernel ...', ''], ['41:[    0.000000] Linux version 6.1.0-22-2-amd64', ''], ['512:sw800 login:', 'g']], 600); row(api, 'ตัวที่ 15 ถึง login แล้วสถานี FAIL', 'test fail', 'may');
    await waitSay(api, 5); row(api, 'จบที่ Loading initial ramdisk', 'ลอง ping หรือ ssh ก่อน', 'may');
    await waitSay(api, 6); row(api, 'login แล้วเห็น BIOS อีกรอบ', 'test fail (รีบูตเอง)', 'may');
  } else if (k === 2) {
    tSet(api, [['tdev@tester-07:~$ ', 'p']]);
    await waitSay(api, 2); await tType(api, 'sudo dmesg -T -l err,warn | tail -n 2');
    await waitSay(api, 3); BT = '07:58:40'; SEC = '8123.554210'; cardDmesg(api); row(api, '07:58:40 + 8123 วินาที', '10:14:03', 'ok');
    await waitSay(api, 4); tPush(api, '[...] pcieport 0000:00:09.0: AER: Corrected error ...', 'y'); row(api, 'AER corrected', 'ระดับ warning', 'may');
    await waitSay(api, 6); await tOut(api, [['[Wed Dec  3 10:14:03 2026] python3 invoked', 'y'], ['    oom-killer: gfp_mask=...', 'y'], ['[Wed Dec  3 10:14:03 2026] Out of memory:', 'r'], ['    Killed process 812 (python3)', 'r']], 600);
    row(api, 'tester-07 RAM หมด ตรงเวลากับสคริปต์ตัวที่ 12 หาย', 'ปัญหาสถานี ทดสอบใหม่', 'may');
    await tType(api, 'free -h');
  } else {
    JP = true; NBOOT = 2; setJournal(api, true, true); cardJournal(api); tSet(api, [['admin@sw800-17:~$ ', 'p']]);
    await waitSay(api, 1); RINGON = false; frame(api, PH); await api.sleep(1200); RINGON = true; row(api, 'รีบูต', 'ring buffer เริ่มใหม่', 'may');
    await waitSay(api, 3); await tType(api, 'journalctl --list-boots', 'admin@sw800-17:~$');
    await tOut(api, ['IDX BOOT ID   FIRST ENTRY  LAST ENTRY', [' -1 8c3e…e6f7 Dec 02 08:01 Dec 03 02:04', 'y'], ['  0 1a2b…eeff Dec 03 02:06 Dec 03 10:12', 'y']], 500);
    await waitSay(api, 4); row(api, 'รอบก่อนจบ 02:04 รอบนี้เริ่ม 02:06', 'รีบูตตอนนั้น', 'may'); await tType(api, 'journalctl -k -b -1 -p warning -n 20', 'admin@sw800-17:~$');
    await waitSay(api, 5); tSet(api, [['$ journalctl -b -1 -n 3   # ตัวอย่าง', 'p'], '02:04:12 ... step 41 PASS', '02:04:40 ... step 42 start', ['02:04:51 ... read DOM port 17', 'r']]); ENDK = 0; cardJournal(api); row(api, 'รอบก่อนจบดื้อ ๆ', 'ไฟดับ ค้าง หรือ panic', 'bad');
    await api.sleep(2500); ENDK = 1; cardJournal(api); tPush(api, ''); tPush(api, '# ถ้าจบแบบนี้แทน', 'n'); await tOut(api, ['systemd[1]: Stopping ...', 'systemd[1]: Stopped ...', 'systemd[1]: Stopping ...'], 400); row(api, 'รอบก่อนจบด้วย systemd Stopping', 'มีคนสั่งรีบูต', 'may');
    await waitSay(api, 6); JP = false; NBOOT = 1; setJournal(api, false, false); cardJournal(api);
  }
}

TDX.add({
  id: 'b3-7',
  title: 'อ่าน boot log, dmesg และ journalctl',
  sub: 'ต้องตัดสินให้ถูกว่าเครื่อง**บูตไม่ขึ้น หรือบูตผ่านแล้วทดสอบไม่ผ่าน** และบางครั้งปัญหาอยู่ที่สถานีเอง คำตอบอยู่ใน log สามที่นี้',
  cap: 'SW-800 ตัวอย่างแบบเปิดฝา ต่อสาย console เข้า tester-07 เลขเครื่อง เวลา และข้อความใน log เป็นตัวอย่าง',
  alt: 'SW-800 เปิดฝา CPU ส่งข้อความเข้า RAM และ SSD มีตารางว่าข้อความแต่ละช่วงอยู่ใน log ไหน แถบ ring buffer และกล่อง journal บนดิสก์ จอ tester-07',
  view: [1040, 600],
  css: `
#scene .nm,#scene .x307-sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x307-sl{paint-order:stroke;stroke:#103b22;stroke-width:3px;font:600 11px var(--mono);fill:#fff}
#scene .x307-pcb{fill:#1f6b3a;stroke:#103b22;stroke-width:1}
#scene .x307-cab{fill:none;stroke:#6fb8d8;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
#scene .x307-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0}
#scene .x307-hl.on{opacity:1}
#scene .x307-dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .x307-dj{fill:#8fa2ff;stroke:#2440c4}
#scene .x307-box{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x307-it{font:600 13px var(--sans);fill:var(--ink)}
#scene .x307-mh{font:700 12px var(--mono);fill:var(--ink)}
#scene .x307-mr{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x307-mc.y{fill:var(--g)}#scene .x307-mc.n{fill:var(--line)}#scene .x307-mc.lost{fill:var(--r)}
#scene .x307-doc{fill:var(--soft);stroke:var(--blue);stroke-width:1.4}
#scene .x307-fn{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x307-fs{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x307-rec{fill:var(--r)}
#scene .x307-slot{fill:var(--soft);stroke:var(--line)}
#scene .x307-rm rect{stroke-width:1}#scene .x307-rm text{font:600 10.5px var(--mono)}
#scene .x307-rm.i rect{fill:#e8edff;stroke:#2440c4}#scene .x307-rm.i text{fill:#2440c4}
#scene .x307-rm.w rect{fill:#fff3d3;stroke:#b07a00}#scene .x307-rm.w text{fill:#7a5200}
#scene .x307-rm.e rect{fill:#fde6e6;stroke:#d23a3a}#scene .x307-rm.e text{fill:#d23a3a}
#scene .x307-jb rect{fill:var(--gsoft);stroke:var(--g);stroke-width:1.6}#scene .x307-jb text{font:600 12px var(--sans);fill:var(--g)}
#scene .x307-jb.gone rect{fill:var(--soft);stroke:var(--line);stroke-dasharray:4 3}#scene .x307-jb.gone text{fill:var(--ink2)}
#scene .x307-mt{font:500 12px var(--sans);fill:#c9ced6}
#scene .x307-t{font:500 12px var(--mono);fill:#d8dde2;white-space:pre}
#scene .x307-t.p{fill:#8fe0b9}#scene .x307-t.r{fill:#ff9b9b}#scene .x307-t.y{fill:#f4c64e}#scene .x307-t.g{fill:#9fe3b5}#scene .x307-t.n{fill:#9aa6b2;font-family:var(--sans)}
.x307-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px 0;font-size:14px}
.x307-row input:not([type=checkbox]){height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 14px var(--mono);color:var(--ink)}
.x307-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--mono)}
.x307-b{border:1px solid var(--line);background:var(--pan);padding:6px 14px;min-height:40px}
.x307-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px var(--mono);white-space:pre-wrap;word-break:break-all;max-height:220px;overflow:auto}
.x307-hot{color:var(--r)}
.x307-v.ok{background:var(--gsoft);border-color:var(--g)!important}.x307-v.bad{background:var(--rsoft);border-color:var(--r)!important}
.big{font:600 30px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}.big small{font:500 14px var(--sans);color:var(--ink2)}
.x307-mis{list-style:none;margin:0;padding:0}
.x307-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x307-mis li i{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 11px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x307-mis li.ok i{background:var(--g);color:#fff}.x307-mis li.bad i{background:var(--r);color:#fff}
`,
  steps: STEPS,
  draw,
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; LIVE = []; api.chip(null); setFocus(api, []); RINGON = true;
    RSTART = k === 0 ? -1 : 0; setRec(api, k > 0, 0); GU = 16; GP = 'Loading|Linux version|panic|login:'; BT = '07:58:40'; SEC = '8123.554210'; LV = {err: true, warn: true, info: false}; JP = true; NBOOT = 2; ENDK = 0;
    setJournal(api, true, true); logCard(api); tSet(api, [['tdev@tester-07:~$ ', 'p']]); frame(api, 0);
  },
  step(api, k) { [cardWhere, cardGrep, cardDmesg, cardJournal][k](api); },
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
    name: 'ไล่ห้าตัวในล็อต', run: 'ดูตัวอย่างหนึ่งตัว',
    photos: [{f: 'console_cable.jpg', t: 'ทุกตัวในห้องทดลองนี้ต่อสาย console แบบนี้และเปิดบันทึกไว้ตั้งแต่ก่อนเปิดเครื่อง'}],
    say: ['ในโหมดนี้ มี SW-800 ห้าตัวที่ผลไม่ปกติ ให้เลือกทีละตัว แล้วอ่าน log ด้วยปุ่มคำสั่งในการ์ด',
      'เริ่มจาก grep คำหลักใน console log แล้วดูว่าข้อความสุดท้ายเป็นของช่วงไหน ถ้ายังไม่ชัด ให้ลอง ssh หรือดู dmesg บน tester-07',
      'ถ้า ssh เข้าได้ ให้ดู journalctl --list-boots เพื่อดูว่าเครื่องรีบูตเองหรือไม่',
      'ระวังปุ่ม dmesg -C ซึ่งล้างหลักฐานไปตลอด แล้วกดปุ่มตัดสินผลของแต่ละตัว'],
    enter(api) {
      API = api; api.chip(null); setFocus(api, []); LIVE = []; RINGON = true; labReset(); setRec(api, true, 0); setJournal(api, false, false);
      tSet(api, [['# เลือกตัวเครื่องแล้วกดคำสั่ง', 'n']]); logCard(api, 'สิ่งที่ตัดสินไป'); labCard(api); api.side(labSide()); frame(api, 0);
    },
    async go(api) {
      LS.u = 12; api.q('#x307-sw').textContent = 'SW-800 ตัวที่ 12 (ตัวอย่าง)'; labCard(api); api.chip(700, 560, 'ตัวอย่าง: ตัวที่ 12');
      for (const a of ['grep', 'tail', 'dmesg']) { await labCmd(api, a); await api.sleep(1200); }
      LS.ans[12] = 'station'; row(api, 'ตัดสินตัวที่ 12: ปัญหาสถานี ทดสอบใหม่', 'ถูก', 'ok'); labCard(api); api.side(labSide()); api.chip(null);
    }
  }
});
}
