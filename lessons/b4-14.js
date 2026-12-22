/* เครื่องมือทดสอบ เล่ม 4 · หน้า 14 อัปเดต BIOS และ BMC
   Facts: TestBench/handbook/summary5/p14_bios_bmc.py (Redfish UpdateService push/pull, 202 + task, OpenBMC ApplyTime,
   flashrom -p internal -r/-w/-o, chipset lock, golden image, sha256sum -c, power loss while writing).
   Real computation: SHA-256 of a sample firmware file (implemented here), path choice from the page's table. */
{
/* real station PC: dark tower (front panel, drive bays, vents, power button + LED) and a monitor on a stand */
const stationPC = (I, x, y, w, d, h, mx, my, ledId) => {
  const F = (a, col, sw = .6) => `<polygon points="${I.pts(a)}" style="fill:${col};stroke:#00000066;stroke-width:${sw}"/>`;
  const L = (a, b, col, sw) => { const [x1, y1] = I.P(...a), [x2, y2] = I.P(...b); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="stroke:${col};stroke-width:${sw}"/>`; };
  const Y = y + d, R = (x0, x1, z0, z1, col) => F([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]], col);
  let s = I.cbox(mx + .7, my, 0, 1.0, .9, .08, '#1d1f22') + I.cbox(mx + 1.1, my + .3, .08, .22, .22, 1.0, '#2a2d31');
  s += I.cbox(mx, my + .45, 1.0, 2.4, .14, 1.75, '#16181b');
  const SY = my + .59; s += F([[mx + .1, SY, 1.1], [mx + 2.3, SY, 1.1], [mx + 2.3, SY, 2.65], [mx + .1, SY, 2.65]], '#0e2233');
  for (let k = 0; k < 4; k++) s += L([mx + .25, SY, 2.45 - k * .3], [mx + .9 + (k % 3) * .4, SY, 2.45 - k * .3], '#3ddc84', 1.4);
  s += I.cbox(x, y, 0, w, d, h, '#2b2e33') + R(x + .12, x + w - .12, .12, h - .12, '#1c1e21');
  s += R(x + .25, x + w - .25, h - .6, h - .3, '#3a3e44') + R(x + .25, x + w - .25, h - 1.0, h - .7, '#3a3e44');
  s += L([x + .5, Y, h - .45], [x + w - .5, Y, h - .45], '#0b0c0e', 1.2) + L([x + .5, Y, h - .85], [x + w - .5, Y, h - .85], '#0b0c0e', 1.2);
  for (let k = 0; k < 6; k++) s += L([x + .35, Y, .35 + k * .17], [x + w - .35, Y, .35 + k * .17], '#3d4146', 1);
  const [bx, by] = I.P(x + w / 2 - .2, Y, h - 1.4), [lx, ly] = I.P(x + w / 2 + .35, Y, h - 1.4);
  s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" style="fill:#3d4146;stroke:#0b0c0e;stroke-width:1"/>`;
  s += `<circle id="${ledId}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.4" style="fill:#3ddc84;stroke:#0d5a2c;stroke-width:.6"/>`;
  return s;
};
/* ---------- SHA-256 (real, checked against node crypto) ---------- */
const sha256 = (() => {
  const pr = []; for (let n = 2; pr.length < 64; n++) if (pr.every(p => n % p)) pr.push(n);
  const fr = x => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
  const K = pr.map(p => fr(Math.cbrt(p))), H0 = pr.slice(0, 8).map(p => fr(Math.sqrt(p)));
  const r = (x, k) => (x >>> k) | (x << (32 - k));
  return bytes => {
    const l = bytes.length, n = ((l + 8) >> 6 << 6) + 64, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    const dv = new DataView(m.buffer); dv.setUint32(n - 4, (l * 8) >>> 0); dv.setUint32(n - 8, Math.floor(l / 2 ** 29));
    const H = H0.slice(), W = new Uint32Array(64);
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (W[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + W[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) >>> 0; }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
  };
})();
// sample firmware files (4 KB each, made from a fixed seed so the hash is the same every time)
const mkFile = (seed, n = 4096) => { const b = new Uint8Array(n); let s = seed >>> 0; for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; b[i] = s >>> 24; } return b; };
const NEWBIN = mkFile(0x2026), OTHER = mkFile(0x4300);
const NEWSUM = sha256(NEWBIN), OTHERSUM = sha256(OTHER);

/* ---------- scene geometry ---------- */
let I;
const f1 = v => v.toFixed(1);
const SP = (x, y, z = 0) => I.P(x, y, z);
const CH = {B: {x: 2.6, y: 6.6, nm: 'flash BIOS'}, M: {x: 10.2, y: 6.4, nm: 'flash BMC'}};
const CPU = [3.5, 3.2, 1.0], BMC = [10.9, 3.0, .8];
let PATHS = {};
function buildPaths() {
  const pc = SP(-3.6, 9.6, 1.0), rj = SP(1.6, 10.3, .6), cab = [pc, [pc[0] + 20, pc[1] + 60], [rj[0] - 30, rj[1] + 30], rj];
  const tr = [[1.6, 9.6, .3], [1.6, 8.9, .3], [8.6, 8.9, .3], [8.6, 4.2, .3], [9.5, 4.2, .3]].map(p => SP(...p));
  const bmcC = SP(...BMC), bmcF = SP(CH.M.x + .75, CH.M.y + .55, .7), biosF = SP(CH.B.x + .75, CH.B.y + .55, .7), cpu = SP(...CPU);
  const prog = SP(7.2, 12.6, 1.0), clipTop = SP(CH.B.x + .75, CH.B.y + .55, 1.7);
  PATHS = {
    A: [...cab, ...tr, bmcC, SP(10.9, 5.4, .4), bmcF],
    Areq: [...cab, ...tr, bmcC], Arsp: [bmcC, ...tr.slice().reverse(), ...cab.slice().reverse()],
    B: [cpu, SP(3.4, 5.2, .35), SP(3.4, 6.4, .35), biosF], Bread: [biosF, SP(3.4, 6.4, .35), SP(3.4, 5.2, .35), cpu],
    C: [prog, [prog[0] - 30, prog[1] - 50], [clipTop[0] - 10, clipTop[1] - 10], clipTop, biosF],
    CB: [cpu, SP(7.5, 3.2, .4), bmcC]
  };
}
const CLS = {A: 'pa', Areq: 'pa', Arsp: 'pg2', B: 'pg', Bread: 'pg', C: 'pr', CB: 'pv'};

/* ---------- state + motion ---------- */
let FLOWS = [], ph = 0, chips, WR = null, task = '', clipOn = 0, clipT = 0, hlOn = new Set(), lit = 0, bmcBoot = 0;
const fresh = () => ({B: {nw: 0, bad: 0, ver: 'เดิม'}, M: {nw: 0, bad: 0, ver: 'เดิม'}});
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const flows = (...names) => { FLOWS = names.map((n, k) => ({n, off: k * .37})); };
function along(pts, t) {
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; } d -= seg[i]; }
  return pts[0];
}
function bars(api) {
  for (const k of ['B', 'M']) {
    const c = chips[k], g = api.q('#x14bar' + k);
    g.querySelector('.nw').setAttribute('width', f1(96 * c.nw));
    g.querySelector('.bad').setAttribute('width', f1(c.bad ? 96 * (1 - c.nw) : 0));
    g.querySelector('.bad').setAttribute('x', f1(96 * c.nw));
    g.querySelector('text.v').textContent = c.bad ? `ครึ่งเก่าครึ่งใหม่ (${Math.round(c.nw * 100)}%)` : c.nw > 0 && c.nw < 1 ? `กำลังเขียน ${Math.round(c.nw * 100)}%` : c.nw >= 1 ? `ใหม่: ${c.ver}` : `เดิม: ${c.ver}`;
  }
}
function frame(api, dt) {
  ph += dt * .001;
  const dots = api.qa('.x14-pk');
  dots.forEach((d, i) => {
    const fl = FLOWS[i % Math.max(1, FLOWS.length)];
    if (!fl || i >= FLOWS.length * 3) { d.style.opacity = 0; return; }
    const t = ((ph * .32 + fl.off + Math.floor(i / FLOWS.length) / 3) % 1);
    api.at(d, along(PATHS[fl.n], t)); d.style.opacity = t > .96 ? 0 : 1; d.setAttribute('class', 'x14-pk ' + CLS[fl.n]);
  });
  if (WR) {
    const c = chips[WR.k]; c.nw = Math.min(WR.to, c.nw + dt * WR.rate);
    if (WR.k === 'M' && task) api.q('#x14task text').textContent = `task: Running ${Math.round(c.nw * 100)}%`;
    if (c.nw >= WR.to) { const done = WR.done; WR = null; done && done(); }
    bars(api);
  }
  // clip drops onto the BIOS chip and bobs a little while it is writing
  clipT += ((clipOn ? 1 : 0) - clipT) * Math.min(1, dt * .006);
  const cg = api.q('#x14clip'); cg.style.opacity = clipT.toFixed(2); cg.setAttribute('transform', `translate(0,${f1(-40 * (1 - clipT) + (clipOn ? 1.5 * Math.sin(ph * 9) : 0))})`);
  // LEDs: power heartbeat, BMC activity, PC disk lamp
  const pw = api.q('#x14pwr'); pw.style.opacity = bmcBoot > 0 ? (Math.sin(ph * 20) > 0 ? 1 : .15) : 1;
  if (bmcBoot > 0) bmcBoot -= dt;
  api.q('#x14act').style.opacity = FLOWS.length ? (Math.sin(ph * 26) > 0 ? 1 : .2) : .25;
  api.q('#x14hdd').style.opacity = (Math.sin(ph * 7) > .3 ? 1 : .3);
  api.q('#x14scan').setAttribute('x', f1(850 + 78 * ((ph * .6) % 1)));
  api.qa('.x14-hl').forEach(h => { const on = hlOn.has(h.id); h.classList.toggle('on', on); if (on) h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const dt = (k - last) * ms; last = k; frame(api, dt); }); }
async function motion(api, cond = talking) { do { await ambient(api, 1500); await api.sleep(10); } while (cond()); }
const hl = (...ids) => { hlOn = new Set(ids.map(i => 'x14h' + i)); };
function write(api, k, to = 1, rate = .00022, done) { WR = {k, to, rate, done}; }
function term(api, lines) { api.qa('.x14-tl').forEach((t, i) => { t.textContent = lines[i] || ''; }); }
function chipXY(api, x, y, z, text, cls) { const [a, b] = SP(x, y, z); api.chip(a, b, text, cls); }
function taskBadge(api, s, cls = '') { task = s; const g = api.q('#x14task'); g.style.opacity = s ? 1 : 0; g.setAttribute('class', cls); g.querySelector('text').textContent = s; }
function files(api, on, st = {}) {
  const g = api.q('#x14files'); g.style.opacity = on ? 1 : 0;
  for (const k of ['g', 'n', 'b']) { const c = api.q('#x14f' + k); c.setAttribute('class', 'x14-file ' + (st[k] || '')); }
  api.q('#x14hash').textContent = st.hash || '';
}
function reset(api) {
  chips = fresh(); WR = null; FLOWS = []; clipOn = 0; clipT = 0; hlOn = new Set(); bmcBoot = 0;
  taskBadge(api, ''); files(api, false); bars(api);
  term(api, ['$ _', '', '', '']); frame(api, 0); api.chip(null);
}

/* ---------- cards ---------- */
const ROUTES = [
  {n: 'A Redfish', when: 'BMC ยังทำงาน อัปเดตได้ทั้ง BMC และบางเครื่องรวม BIOS', care: 'ดู task ให้จบ แล้วเช็ก FirmwareInventory'},
  {n: 'เครื่องมือผู้ผลิต', when: 'สินค้าที่มีโปรแกรมอัปเดตของตัวเอง', care: 'ใช้เวอร์ชันตามเอกสารเท่านั้น'},
  {n: 'B flashrom internal', when: 'OS บูตได้ ชิปเซ็ตไม่ล็อก', care: 'สำรองก่อน เก็บ log'},
  {n: 'C คลิป/ถอดชิป', when: 'บูตไม่ขึ้น หรือเขียนแบบในระบบไม่ได้', care: 'ไฟเลี้ยงย้อน ขา 1 ESD'}
];
let Q = {target: 'BIOS', boot: true, bmc: true, lock: false, vendor: false};
function pickRoute() {
  if (Q.vendor) return 1;
  if (Q.target === 'BMC') return Q.bmc ? 0 : 3;
  if (!Q.boot) return 3;
  return Q.lock ? 1 : 2;
}
function cardRoute(api) {
  const yn = (k, a, b) => `<button data-q="${k}" aria-pressed="${!!Q[k]}">${Q[k] ? a : b}</button>`;
  const r = ROUTES[pickRoute()];
  api.cardA('จะอัปเดตทางไหน', 'ตอบตามสภาพเครื่อง กดเพื่อสลับ', `<div class="defs">
    <button data-t="BIOS" aria-pressed="${Q.target === 'BIOS'}">ชิ้นที่ลง: BIOS</button><button data-t="BMC" aria-pressed="${Q.target === 'BMC'}">ชิ้นที่ลง: BMC</button>
    ${yn('boot', 'OS บูตได้', 'บูตไม่ขึ้น')}${yn('bmc', 'BMC ยังตอบ', 'BMC ไม่ตอบ')}${yn('lock', 'ชิปเซ็ตล็อก flash', 'ชิปเซ็ตไม่ล็อก')}${yn('vendor', 'มีโปรแกรมของผู้ผลิต', 'ไม่มีโปรแกรมของผู้ผลิต')}</div>
    <div class="x14-pick"><b>${api.esc(r.n)}</b><span>ใช้เมื่อ ${api.esc(r.when)}</span><span>ระวัง: ${api.esc(r.care)}</span></div>
    <p class="defnote">ตารางนี้มาจากหน้า 14 ส่วนสินค้าจริงใช้ทางไหน ให้ถามพี่ที่หน้างาน</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) Q.target = b.dataset.t; else Q[b.dataset.q] = !Q[b.dataset.q];
    cardRoute(api);
    const i = pickRoute(); hl(); clipOn = 0;
    if (i === 0) { flows('A'); hl('bmc', 'fM'); } else if (i === 2) { flows('B'); hl('cpu', 'fB'); } else if (i === 3) { flows('C'); clipOn = 1; hl('fB'); } else { flows(Q.target === 'BMC' ? 'A' : 'B'); }
    fire(ambient(api, 2400).then(() => { if (!talking()) { FLOWS = []; frame(api, 0); } }));
  };
}
const RF = [
  ['GET UpdateService', 'MultipartHttpPushUri'],
  ['POST ไฟล์ + UpdateParameters', '202 Accepted + ที่อยู่ task'],
  ['GET task ซ้ำ ๆ', 'Running → Completed'],
  ['(BMC รีบูตเอง)', 'อิมเมจใหม่เริ่มทำงาน'],
  ['GET FirmwareInventory', 'Version ของเวอร์ชันใหม่']
];
let rfMode = 'push';
function cardRedfish(api, at = -1) {
  api.cardA('Redfish UpdateService', 'ลำดับจริงตามเอกสาร DMTF และ OpenBMC', `<div class="defs"><button data-m="push" aria-pressed="${rfMode === 'push'}">push: ส่งไฟล์ไปกับ POST</button><button data-m="pull" aria-pressed="${rfMode === 'pull'}">pull: ให้ BMC ไปดึงเอง</button></div>
    <ol class="x14-seq">${RF.map((r, i) => `<li class="${i === at ? 'now' : i < at ? 'ok' : ''}"><code>${api.esc(i === 1 && rfMode === 'pull' ? 'POST SimpleUpdate + ImageURI' : r[0])}</code><span>${api.esc(i === 0 && rfMode === 'pull' ? 'ไม่ต้องถามที่อยู่ ส่งแค่ ImageURI' : r[1])}</span></li>`).join('')}</ol>
    <p class="defnote">${rfMode === 'push' ? 'push: สถานีอ่าน MultipartHttpPushUri ก่อน แล้ว POST ไฟล์ไปที่อยู่นั้น' : 'pull: สถานีบอกที่อยู่ไฟล์ใน ImageURI แล้ว BMC ไปดึงไฟล์เอง'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { rfMode = b.dataset.m; cardRedfish(api, at); } };
}
const FR = [
  {k: 'r', t: 'สำรองของเดิม', c: 'sudo flashrom -p internal -r backup.rom -o backuplog.txt'},
  {k: 'w', t: 'เขียนไฟล์ใหม่', c: 'sudo flashrom -p internal -w newbios.rom -o writelog.txt'},
  {k: 'x', t: 'เขียนของเดิมกลับ', c: 'sudo flashrom -p internal -w backup.rom -o restorelog.txt'}
];
let hasBackup = false, frBusy = false;
function cardFlashrom(api, msg) {
  api.cardA('flashrom จาก OS', 'กดทีละคำสั่ง ลองกดเขียนก่อนสำรองดู', `<div class="defs">${FR.map((f, i) => `<button data-i="${i}">${i + 1}. ${f.t}</button>`).join('')}<button data-i="3">ไฟตกกลางทาง</button></div>
    <div class="x14-cmd"><code>${api.esc(msg?.c || '$ เลือกคำสั่งด้านบน')}</code></div>
    <div class="x14-pick"><span>backup.rom: ${hasBackup ? '<b class="ok">มีแล้ว</b>' : '<b class="bad">ยังไม่มี</b>'}</span><span>${msg?.t ? api.md(msg.t) : 'ชิปตอนนี้: ' + api.esc(chips.B.bad ? 'ครึ่งเก่าครึ่งใหม่' : chips.B.nw >= 1 ? 'ไฟล์ใหม่' : 'ของเดิม')}</span></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !frBusy) fire(runFr(api, +b.dataset.i)); };
}
async function runFr(api, i) {
  frBusy = true; hl('cpu', 'fB');
  try {
    if (i === 0) {
      cardFlashrom(api, {c: FR[0].c, t: 'กำลังอ่านชิปออกมาเก็บเป็น backup.rom'}); term(api, ['$ ' + FR[0].c.slice(0, 38) + '…', 'อ่านชิป BIOS ออกมาเป็นไฟล์']); flows('Bread');
      await motion(api, () => false); await ambient(api, 1200); hasBackup = true; FLOWS = []; frame(api, 0);
      cardFlashrom(api, {c: FR[0].c, t: '**สำรองแล้ว** ถ้าเขียนพังก็มีของเดิมให้กู้กลับ'}); term(api, ['$ ' + FR[0].c.slice(0, 38) + '…', 'backup.rom + backuplog.txt']);
    } else if (i === 1 || i === 2) {
      if (i === 2 && !hasBackup) { cardFlashrom(api, {c: FR[2].c, t: '**ไม่มี backup.rom** จึงไม่มีของเดิมให้เขียนกลับ ต้องพึ่ง golden แทน'}); return; }
      chips.B = {nw: 0, bad: 0, ver: i === 1 ? 'newbios' : 'เดิม'}; bars(api); flows('B');
      cardFlashrom(api, {c: FR[i].c, t: 'กำลังเขียน แล้ว flashrom จะอ่านกลับมา verify ให้เอง'}); term(api, ['$ ' + FR[i].c.slice(0, 38) + '…', 'erase + write …']);
      await new Promise(ok => { write(api, 'B', 1, .0005, ok); fire(motion(api, () => !!WR)); });
      flows('Bread'); term(api, ['$ ' + FR[i].c.slice(0, 38) + '…', 'verify: อ่านกลับเทียบกับไฟล์']); await ambient(api, 1600); FLOWS = []; frame(api, 0);
      if (i === 2) chips.B = {nw: 0, bad: 0, ver: 'เดิม'}; bars(api);
      cardFlashrom(api, {c: FR[i].c, t: i === 1 ? (hasBackup ? 'เขียนและ verify ผ่าน ยังต้องอ่านเวอร์ชันหลังรีบูตอีกครั้ง' : 'เขียนผ่านก็จริง แต่ **ไม่ได้สำรองของเดิม** ถ้าไฟล์ใหม่มีปัญหาจะไม่มีของเดิมให้กลับ') : 'ชิปกลับมาเป็นของเดิมแล้ว'});
    } else {
      chips.B = {nw: 0, bad: 0, ver: 'newbios'}; flows('B'); cardFlashrom(api, {c: FR[1].c, t: 'กำลังเขียน…'});
      await new Promise(ok => { write(api, 'B', .6, .0005, ok); fire(motion(api, () => !!WR)); });
      chips.B.bad = 1; FLOWS = []; bars(api); frame(api, 0); chipXY(api, CH.B.x, CH.B.y + 2.5, 1, 'ไฟตกที่ 60%: ชิปมีครึ่งเก่าครึ่งใหม่', 'bad');
      cardFlashrom(api, {c: FR[1].c, t: hasBackup ? 'บูตไม่ขึ้นแล้ว ใช้คลิปเขียน **backup.rom** กลับ' : 'บูตไม่ขึ้นแล้ว และ **ไม่มี backup** ต้องใช้คลิปเขียน golden กลับ'});
    }
  } finally { frBusy = false; }
}
let flipAt = -1, pickF = 'n';
function hashState() {
  const buf = pickF === 'o' ? OTHER.slice() : NEWBIN.slice();
  if (pickF === 'n' && flipAt >= 0) buf[flipAt] ^= 0x01;
  const got = sha256(buf), want = pickF === 'o' ? OTHERSUM : NEWSUM;
  return {got, want, ok: got === want, name: pickF === 'o' ? 'other_model.bin' : 'new.bin'};
}
function cardHash(api) {
  const h = hashState();
  api.cardA('sha256sum -c (คำนวณจริง)', 'ไฟล์ตัวอย่างขนาด 4,096 ไบต์', `<div class="defs"><button data-f="n" aria-pressed="${pickF === 'n'}">new.bin</button><button data-f="o" aria-pressed="${pickF === 'o'}">ไฟล์ของรุ่นอื่น</button></div>
    ${pickF === 'n' ? `<label class="sl">เพี้ยนที่ไบต์ <input id="x14flip" type="range" min="-1" max="4095" value="${flipAt}"> <b>${flipAt < 0 ? 'ไม่เพี้ยน' : '#' + flipAt + ' (สลับ 1 บิต)'}</b></label>` : '<p class="defnote">ไฟล์ของรุ่นอื่นมีไฟล์ .sha256 ของมันเอง จึงเช็กผ่าน ทั้งที่เป็นไฟล์ผิดตัว</p>'}
    <div class="x14-hash"><div><small>ค่าใน .sha256</small><code>${h.want}</code></div><div><small>คำนวณได้ตอนนี้</small><code>${[...h.got].map((c, i) => c === h.want[i] ? c : `<em>${c}</em>`).join('')}</code></div></div>
    <div class="x14-pick"><span><code>${h.name}: ${h.ok ? 'OK' : 'FAILED'}</code> ${h.ok ? api.res(pickF === 'o' ? 'OK แต่ผิดรุ่น' : 'เขียนได้', pickF === 'o' ? 'may' : 'ok') : api.res('ห้ามเขียน', 'bad')}</span></div>`);
  api.A.oninput = e => { if (e.target.id === 'x14flip') { flipAt = +e.target.value; cardHash(api); document.getElementById('x14flip').focus(); hashScene(api); } };
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { pickF = b.dataset.f; cardHash(api); hashScene(api); } };
}
function hashScene(api) {
  const h = hashState();
  files(api, true, {n: h.ok ? (pickF === 'o' ? 'may' : 'ok') : 'bad', g: 'lock', hash: `${h.name}: ${h.got.slice(0, 16)}…  ${h.ok ? 'OK' : 'FAILED'}`});
}

/* ---------- lab ---------- */
const LO = {path: 'A', backup: true, sum: true, file: 'ok', ev: 'none', read: true};
const LOPT = [
  ['path', 'ทาง', [['A', 'A Redfish (BMC)'], ['B', 'B flashrom (BIOS)']]],
  ['backup', 'สำรองของเดิม', [[true, 'สำรองก่อน'], [false, 'ไม่สำรอง']]],
  ['sum', 'checksum', [[true, 'เช็กก่อนเขียน'], [false, 'ไม่เช็ก']]],
  ['file', 'ไฟล์', [['ok', 'ถูกต้อง'], ['bad', 'เพี้ยนระหว่างโหลด'], ['other', 'ของรุ่นอื่น']]],
  ['ev', 'เหตุการณ์', [['none', 'ปกติ'], ['cut', 'ไฟตกที่ 60%'], ['early', 'รีบูตก่อน task จบ']]],
  ['read', 'หลังรีบูต', [[true, 'อ่านเวอร์ชัน'], [false, 'เชื่อหน้าจอ']]]
];
let labRes = null;
function labCard(api) {
  api.cardA('ตั้งค่าการอัปเดต', 'เลือกแต่ละแถว แล้วกด เริ่มอัปเดต', LOPT.map(([k, t, os]) => `<div class="x14-row"><small>${t}</small><div class="defs">${os.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${LO[k] === v}">${n}</button>`).join('')}</div></div>`).join(''));
  api.A.onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k, v = b.dataset.v; LO[k] = v === 'true' ? true : v === 'false' ? false : v;
    if (LO.ev === 'early' && LO.path === 'B') LO.ev = 'cut';
    labCard(api);
  };
}
const labSide = (api) => `<div class="blk stepc"><h3><i>?</i>อัปเดตแล้วเกิดอะไรขึ้น</h3><p>เลือกทาง ไฟล์ และเหตุการณ์ แล้วกด <b>เริ่มอัปเดต</b> ดูแถบข้างชิปว่าข้อมูลในชิปเป็นของเดิม ของใหม่ หรือครึ่งเก่าครึ่งใหม่</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้เริ่ม'}</div></div>
  <div class="blk"><p class="sample">ไฟล์ เลขเวอร์ชัน และเปอร์เซ็นต์เป็นตัวอย่าง ทุกขั้นที่ใช้ในห้องนี้มาจากหน้า 14</p></div>`;
function labEnter(api) {
  reset(api); labRes = null; labCard(api);
  api.cardB('log ของสถานี', 'ตัวอย่าง', api.logTable(['#', 'ขั้น', 'ผล'], 'กด เริ่มอัปเดต'));
  api.side(labSide(api)); hl(LO.path === 'A' ? 'bmc' : 'cpu');
}
let ln = 0;
const L = (api, a, r, c) => api.log([++ln, a, api.res(r, c)], c === 'bad' ? 'bad' : '');
async function labGo(api) {
  reset(api); ln = 0; labRes = null; api.side(labSide(api));
  api.cardB('log ของสถานี', 'ตัวอย่าง', api.logTable(['#', 'ขั้น', 'ผล'], ''));
  const A = LO.path === 'A', k = A ? 'M' : 'B', end = (html, cls) => { labRes = html; api.side(labSide(api)); hl(); FLOWS = []; frame(api, 0); };
  hl(A ? 'bmc' : 'cpu', A ? 'fM' : 'fB');
  if (LO.backup) { flows(A ? 'Arsp' : 'Bread'); term(api, [A ? '# อ่านอิมเมจเดิมเก็บไว้' : '$ flashrom -p internal -r backup.rom', 'สำรองของเดิม']); await ambient(api, 1800); L(api, 'สำรองของเดิม', 'backup.bin', 'done'); }
  else L(api, 'สำรองของเดิม', 'ข้าม', 'may');
  if (LO.sum) {
    files(api, true, {n: LO.file === 'bad' ? 'bad' : LO.file === 'other' ? 'may' : 'ok', g: 'lock', hash: `sha256sum -c new.sha256 → ${LO.file === 'bad' ? 'FAILED' : 'OK'}`});
    term(api, ['$ sha256sum -c new.sha256', LO.file === 'bad' ? 'new.bin: FAILED' : 'new.bin: OK']); await ambient(api, 1400);
    if (LO.file === 'bad') { L(api, 'checksum', 'FAILED', 'bad'); chipXY(api, 13, -2, 3, 'FAILED: ไฟล์เพี้ยน หยุดก่อนเขียน', 'bad'); return end('<b class="ok">หยุดได้ถูกต้อง</b> checksum ขึ้น FAILED จึงไม่เขียนไฟล์ที่เพี้ยนลงชิป ให้ขอไฟล์ใหม่แล้วเช็กอีกครั้ง'); }
    L(api, 'checksum', 'OK', 'ok');
  } else L(api, 'checksum', 'ข้าม', 'may');
  // write
  chips[k] = {nw: 0, bad: 0, ver: LO.file === 'other' ? 'ของรุ่นอื่น' : LO.file === 'bad' ? 'ไฟล์เพี้ยน' : 'v2.10'};
  if (A) { flows('Areq'); term(api, ['$ curl … /UpdateService', 'MultipartHttpPushUri']); await ambient(api, 1400); flows('A'); taskBadge(api, 'task: Running 0%'); term(api, ['$ curl -X POST … bmc_v2.1.tar', '202 Accepted + task']); L(api, 'POST ไฟล์', '202', 'done'); }
  else { flows('B'); term(api, ['$ flashrom -p internal -w newbios.rom', 'erase + write …']); }
  const stopAt = LO.ev === 'none' ? 1 : .6;
  await new Promise(ok => { write(api, k, stopAt, .0004, ok); fire(motion(api, () => !!WR)); });
  if (LO.ev !== 'none') {
    chips[k].bad = 1; bars(api); FLOWS = []; if (A) taskBadge(api, LO.ev === 'cut' ? 'task ค้าง: ไฟตก' : 'รีบูตก่อน Completed', 'bad'); frame(api, 0);
    L(api, LO.ev === 'cut' ? 'ไฟตกที่ 60%' : 'รีบูตตอน Running', 'บูตไม่ขึ้น', 'bad');
    chipXY(api, k === 'B' ? CH.B.x : CH.M.x, (k === 'B' ? CH.B.y : CH.M.y) + 2.6, 1, 'ชิปมีครึ่งเก่าครึ่งใหม่ เครื่องบูตไม่ขึ้น', 'bad');
    await ambient(api, 1800);
    // recover with the clip (path C)
    hl('fB'); clipOn = 1; flows('C'); term(api, ['# หนีบคลิปที่ชิป', LO.backup ? 'เขียน backup.bin กลับ' : 'เขียน golden กลับ']);
    chipXY(api, 8, 12, 2.5, LO.backup ? 'ทาง C: หนีบคลิปเขียน backup กลับ' : 'ทาง C: ไม่มี backup ใช้ golden', 'may');
    chips[k] = {nw: 0, bad: 0, ver: LO.backup ? 'เดิม (backup)' : 'golden'};
    await new Promise(ok => { write(api, k, 1, .0005, ok); fire(motion(api, () => !!WR)); });
    clipOn = 0; L(api, 'ทาง C เขียนกลับ + verify', LO.backup ? 'backup' : 'golden', 'may');
    return end(`<b class="bad">${LO.ev === 'cut' ? 'ไฟตกระหว่างเขียน' : 'รีบูตตอน task ยัง Running'}</b> ชิปมีข้อมูลครึ่งเก่าครึ่งใหม่ เครื่องจึงบูตไม่ขึ้น<br>${LO.backup ? 'กู้ได้ด้วย <b class="ok">backup.bin</b> ของเครื่องนี้เอง' : 'ไม่มี backup จึงต้อง <b class="may">เขียน golden</b> กลับแทนของเดิมของเครื่องนี้'} แล้ว verify จากนั้นค่อยเริ่มอัปเดตใหม่<br>ป้องกันโดยเสียบ PSU ให้ครบ และไม่ปิดหรือรีบูตเครื่องระหว่างที่ task ยัง Running`);
  }
  if (A) { taskBadge(api, 'task: Completed', 'ok'); L(api, 'task', 'Completed', 'ok'); bmcBoot = 2400; term(api, ['# ApplyTime Immediate', 'BMC รีบูตเอง']); chipXY(api, BMC[0], BMC[1], 2.6, 'BMC รีบูตเอง อิมเมจใหม่เริ่มทำงาน'); await ambient(api, 2400); }
  else { flows('Bread'); term(api, ['verify: อ่านกลับเทียบกับไฟล์', 'VERIFIED']); await ambient(api, 1400); L(api, 'verify', 'VERIFIED', 'ok'); }
  FLOWS = []; frame(api, 0);
  if (!LO.read) {
    L(api, 'อ่านเวอร์ชันหลังรีบูต', 'ข้าม', 'may');
    return end(LO.file === 'ok' ? '<b class="may">ผ่านแบบเชื่อหน้าจอ</b> ครั้งนี้ไฟล์ถูก แต่ถ้าไม่อ่านเวอร์ชันหลังรีบูต เราก็ไม่รู้ว่าเครื่องรันของใหม่จริงหรือยัง' : `<b class="bad">ของผิดหลุดออกไป</b> หน้าจอบอกว่าสำเร็จ แต่ในชิปคือ${LO.file === 'other' ? 'ไฟล์ของรุ่นอื่น' : 'ไฟล์ที่เพี้ยน'} และไม่มีใครอ่านเวอร์ชันจากเครื่อง`);
  }
  flows(A ? 'Areq' : 'B'); term(api, [A ? '$ curl … /FirmwareInventory' : '$ sudo dmidecode -s bios-version', `Version: ${chips[k].ver}`]); await ambient(api, 1600); FLOWS = []; frame(api, 0);
  if (LO.file === 'ok') { L(api, 'อ่านเวอร์ชัน', 'v2.10 ตรง', 'ok'); chipXY(api, 13, -2, 3, 'เวอร์ชันที่รันอยู่ตรงกับที่ต้องการ'); return end(`<b class="ok">ผ่าน</b> ${LO.backup ? 'มี backup' : '<b class="may">แต่ไม่ได้สำรองของเดิม</b>'} ${LO.sum ? 'เช็ก checksum แล้ว' : '<b class="may">และข้าม checksum</b>'} task จบก่อนรีบูต และอ่านเวอร์ชันจากเครื่องจริงแล้วตรง`); }
  L(api, 'อ่านเวอร์ชัน', 'ไม่ตรง', 'bad'); chipXY(api, 13, -2, 3, 'เวอร์ชันที่อ่านได้ไม่ตรงกับรายการ', 'bad');
  return end(LO.file === 'other' ? '<b class="bad">ไฟล์ผิดรุ่น</b> checksum ผ่านเพราะไฟล์ไม่เพี้ยน แต่เป็นไฟล์ของสินค้ารุ่นอื่น การอ่านเวอร์ชันหลังรีบูตจึงจับได้ ต้องเลือกไฟล์ตามเอกสารของรุ่น' : '<b class="bad">ไฟล์เพี้ยนถูกเขียนลงไป</b> เพราะข้าม checksum ต้องเขียนใหม่ด้วยไฟล์ที่เช็กผ่าน');
}

/* ---------- step cues ---------- */
const CUE = [
  [a => { hl('fB', 'fM'); chipXY(a, 6.5, -1, 2.5, 'flash BIOS ของ CPU กับ flash BMC แยกกันสองตัว'); },
   a => { hl('bmc'); flows('CB'); chipXY(a, BMC[0], BMC[1], 2.8, 'BMC: ชิปจัดการเครื่อง มี LAN ของตัวเอง'); },
   a => { hl('bmc', 'fM', 'rj'); flows('A'); a.log(['A', 'Redfish ผ่าน LAN', 'BMC ยังทำงาน']); chipXY(a, -2, 9, 3, 'A: Redfish ผ่าน LAN'); },
   a => { hl('cpu', 'fB'); flows('B'); a.log(['B', 'flashrom -p internal', 'OS บูตได้']); chipXY(a, CPU[0], CPU[1], 2.8, 'B: OS สั่ง flashrom'); },
   a => { hl('cpu', 'bmc'); flows('A', 'B'); chipXY(a, 6.5, -1, 2.5, 'A และ B = in-system เครื่องยังทำงาน'); },
   a => { hl('fB'); flows('C'); clipOn = 1; a.log(['C', 'คลิป/ถอดชิป', 'บูตไม่ขึ้น']); chipXY(a, 7, 12.5, 2.4, 'C: หนีบคลิปเขียนจากข้างนอก', 'bad'); },
   a => { clipOn = 1; flows('C'); chipXY(a, 7, 12.5, 2.4, 'คลิปใช้เมื่อบูตไม่ขึ้น หรือเขียนในระบบไม่ได้', 'may'); }],
  [a => { hl('rj', 'bmc'); flows('Areq'); term(a, ['$ curl -k … $B/redfish/v1/', 'HTTP เหมือนเว็บ']); chipXY(a, -2, 9, 3, 'Redfish = HTTP ไปที่ BMC'); },
   a => { flows('Areq', 'Arsp'); cardRedfish(a, 0); a.log([1, 'GET UpdateService', 'MultipartHttpPushUri']); term(a, ['$ curl … /UpdateService | jq', '-r .MultipartHttpPushUri']); },
   a => { flows('A'); cardRedfish(a, 1); a.log([2, 'POST ไฟล์ (push)', 'ส่ง bmc_v2.1.tar']); term(a, ['$ curl -X POST -F UpdateFile=@…', 'bmc_v2.1.tar (ชื่อตัวอย่าง)']); },
   a => { flows('Arsp'); taskBadge(a, 'task: Running 0%'); a.log([3, '←', '202 Accepted + task']); chipXY(a, BMC[0], BMC[1], 2.8, '202 = รับงานแล้ว ยังไม่เสร็จ', 'may'); },
   a => { hl('bmc', 'fM'); flows('A'); cardRedfish(a, 2); chips.M = {nw: 0, bad: 0, ver: 'v2.10'}; write(a, 'M', 1, .00012, () => { taskBadge(a, 'task: Completed', 'ok'); a.log([4, 'GET task', 'Completed']); }); chipXY(a, CH.M.x, CH.M.y + 2.6, 1, 'ห้ามดึงไฟตอน Running', 'bad'); },
   a => { if (WR) { chips.M.nw = 1; WR = null; bars(a); taskBadge(a, 'task: Completed', 'ok'); } cardRedfish(a, 3); FLOWS = []; bmcBoot = 4000; chipXY(a, BMC[0], BMC[1], 2.8, 'ApplyTime Immediate: BMC รีบูตเอง'); },
   a => { flows('Areq', 'Arsp'); cardRedfish(a, 4); a.log([5, 'GET FirmwareInventory', 'Version: 2.10 (ตัวอย่าง)']); term(a, ['$ curl … /FirmwareInventory', '"Version": "2.10.0"']); chipXY(a, -2, 9, 3, 'อ่านเวอร์ชันจากเครื่องจริงทุกครั้ง'); }],
  [a => { hl('cpu', 'fB'); flows('B'); term(a, ['$ sudo flashrom -p internal …', 'ใช้ตัวควบคุมของบอร์ดเอง']); chipXY(a, CPU[0], CPU[1], 2.8, '-p internal: OS สั่งเขียนชิป BIOS'); },
   a => { flows('Bread'); hasBackup = true; cardFlashrom(a, {c: FR[0].c, t: 'อ่านของเดิมออกมาเป็น backup.rom'}); a.log([1, '-r backup.rom', 'สำรองแล้ว']); chipXY(a, CH.B.x, CH.B.y + 2.6, 1, '1 สำรองของเดิมก่อน'); },
   a => { a.log(['', '-o backuplog.txt', 'เก็บ log ไว้แนบผล']); term(a, ['$ … -r backup.rom -o backuplog.txt', 'log อยู่ใน backuplog.txt']); },
   a => { flows('B'); chips.B = {nw: 0, bad: 0, ver: 'newbios'}; write(a, 'B', 1, .00018, () => { flows('Bread'); a.log([2, '-w newbios.rom', 'VERIFIED']); }); cardFlashrom(a, {c: FR[1].c, t: 'เขียนแล้ว verify ให้เอง'}); chipXY(a, CH.B.x, CH.B.y + 2.6, 1, '2 เขียนไฟล์ใหม่ แล้วอ่านกลับเทียบ'); },
   a => { if (WR) { chips.B.nw = 1; WR = null; bars(a); } flows('B'); chips.B.ver = 'เดิม (backup)'; bars(a); cardFlashrom(a, {c: FR[2].c, t: 'เขียน backup.rom กลับ ชิปกลับเป็นของเดิม'}); a.log([3, '-w backup.rom', 'กลับเป็นของเดิม']); chipXY(a, CH.B.x, CH.B.y + 2.6, 1, 'ถ้าพัง: เขียน backup กลับ', 'may'); },
   a => { FLOWS = []; hl('cpu'); chipXY(a, CPU[0], CPU[1], 2.8, 'ชิปเซ็ตบางรุ่นล็อก flash: ใช้เครื่องมือผู้ผลิต ถามพี่', 'may'); },
   a => { hl('fB'); flows('Bread'); chipXY(a, CH.B.x, CH.B.y + 2.6, 1, 'อ่านสำรองก่อนเขียนทุกครั้ง'); }],
  [a => { files(a, true, {n: '', g: 'lock'}); hl(); a.chip(700, 150, 'ไฟล์ต้องไม่เพี้ยนก่อนเขียน'); },
   a => { pickF = 'n'; flipAt = -1; cardHash(a); hashScene(a); a.log(['new.bin', NEWSUM.slice(0, 16), a.res('OK', 'ok')]); },
   a => { pickF = 'n'; flipAt = 1234; cardHash(a); hashScene(a); const h = hashState(); a.log(['new.bin (เพี้ยน)', h.got.slice(0, 16), a.res('FAILED', 'bad')]); a.chip(700, 150, 'เพี้ยน 1 บิต ค่าเปลี่ยนทั้งชุด', 'bad'); },
   a => { term(a, ['$ sha256sum -c new.sha256', 'new.bin: FAILED → ห้ามเขียน']); a.chip(700, 150, 'FAILED = ห้ามเขียน', 'bad'); },
   a => { flipAt = -1; cardHash(a); files(a, true, {g: 'lock on', n: 'ok', b: 'ok', hash: 'golden อ่านอย่างเดียว ห้ามแก้'}); a.chip(700, 150, 'golden / new.bin / backup.bin'); },
   a => { hl('fB'); clipOn = 1; flows('C'); chips.B = {nw: 0, bad: 0, ver: 'golden'}; write(a, 'B', 1, .0002); chipXY(a, 7, 12.5, 2.4, 'บูตไม่ขึ้น: หนีบคลิปเขียน golden หรือ backup กลับ', 'may'); },
   a => { clipOn = 0; FLOWS = []; pickF = 'o'; cardHash(a); hashScene(a); a.log(['other_model.bin', OTHERSUM.slice(0, 16), a.res('OK แต่ผิดรุ่น', 'may')]); a.chip(700, 150, 'checksum ไม่ได้บอกว่าไฟล์ถูกรุ่น', 'may'); }]
];

TDX.add({
  id: 'b4-14',
  title: 'อัปเดต BIOS และ BMC',
  sub: 'เฟิร์มแวร์ที่เขียนพังทำให้สวิตช์ทั้งเครื่องบูตไม่ขึ้น งานอัปเดตจึงต้อง **สำรองก่อน เช็กไฟล์ก่อน รอให้จบ และอ่านเวอร์ชันหลังรีบูต** ทุกครั้ง',
  cap: 'บอร์ดสวิตช์แบบย่อ ชื่อไฟล์ เวอร์ชัน และ IP เป็นตัวอย่าง',
  alt: 'บอร์ดสวิตช์ที่มี CPU ชิป BMC และ flash สองตัว ต่อกับเครื่องสถานีทาง LAN และมีคลิปหนีบชิปจากเครื่องโปรแกรม',
  view: [1040, 580],
  css: `
#scene .x14-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1.2}
#scene .x14-pcbs{fill:#165530;stroke:#0f3d20;stroke-width:1}
#scene .x14-tr{fill:none;stroke:#c9a23a;stroke-width:2;opacity:.75}
#scene .x14-trd{fill:none;stroke:#c9a23a;stroke-width:1.6;stroke-dasharray:4 3;opacity:.6}
#scene .x14-silk{font:600 11px var(--mono);fill:#f2f2ea}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x14-scan{fill:var(--y);opacity:.55}
#scene .x14-sock{fill:#101214;stroke:#555;stroke-width:.6}
#scene .x14-cab{fill:none;stroke:#2f6fd8;stroke-width:3.2;stroke-linecap:round;opacity:.85}
#scene .x14-rib{fill:none;stroke:#8e8e8e;stroke-width:5;stroke-linecap:round;opacity:.8}
#scene .x14-pk{stroke:#fff;stroke-width:1.2}
#scene .x14-pk.pa{fill:#2f6fd8}#scene .x14-pk.pg{fill:#22a356}#scene .x14-pk.pg2{fill:#7fb0ff}#scene .x14-pk.pr{fill:#d22f2a}#scene .x14-pk.pv{fill:#8a4fc6}
#scene .x14-hl{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x14-hl.on{opacity:1}
#scene .x14-bar rect.pl{fill:var(--pan);stroke:var(--line);stroke-width:1;opacity:.92}
#scene .x14-bar rect.bg{fill:#9aa0a6;stroke:var(--fs);stroke-width:1}
#scene .x14-bar rect.nw{fill:#2f6fd8}
#scene .x14-bar rect.bad{fill:#d22f2a;opacity:.85}
#scene .x14-bar text{font:600 12px var(--mono)}
#scene .x14-bar text.v{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x14-term rect.b{fill:#20262b;stroke:#0d1013}
#scene .x14-term rect.h{fill:#3a4045}
#scene .x14-term text{font:500 12.5px var(--mono);fill:#e8ecef}
#scene .x14-term text.t{font:600 12px var(--sans);fill:#cfd6dc}
#scene #x14task rect{fill:var(--ysoft);stroke:var(--y);stroke-width:1.5}
#scene #x14task text{font:600 12.5px var(--mono);fill:var(--yink)}
#scene #x14task.ok rect{fill:var(--gsoft);stroke:var(--g)}#scene #x14task.ok text{fill:var(--g)}
#scene #x14task.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene #x14task.bad text{fill:var(--r)}
#scene .x14-file rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6}
#scene .x14-file text{font:600 12.5px var(--mono)}
#scene .x14-file text.s{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x14-file.ok rect{stroke:var(--g);fill:var(--gsoft)}#scene .x14-file.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x14-file.may rect{stroke:var(--y);fill:var(--ysoft)}
#scene .x14-file.lock rect{stroke:#1d9a57}
#scene .x14-file.on rect{stroke-width:3}
#scene #x14hash{font:600 12.5px var(--mono);fill:var(--ink)}
#scene #x14files{transition:opacity .3s}
#scene .x14-led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.8}
#scene .x14-ledb{fill:#ffb020;stroke:#7a5200;stroke-width:.8}
#scene .x14-lcd{fill:#9fd4a6;stroke:#334;stroke-width:.8}
#scene .x14-clip .j{fill:#c4363f;stroke:#6e151b;stroke-width:1}
#scene .x14-clip .p{fill:#c3c7cd}
.x14-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:2px;font-size:14px}
.x14-pick b{font:600 16px var(--sans);color:var(--blue)}.x14-pick b.ok{color:var(--g);font-size:14px}.x14-pick b.bad{color:var(--r);font-size:14px}
.x14-seq{margin:0 16px 8px;padding-left:22px;display:grid;gap:4px;font-size:13.5px}
.x14-seq li{padding:4px 6px;border-left:3px solid var(--line2)}
.x14-seq li span{display:block;color:var(--ink2)}
.x14-seq li.now{background:var(--ysoft);border-color:var(--y)}.x14-seq li.ok{border-color:var(--g)}
.x14-cmd{margin:0 16px 10px;padding:8px 10px;background:#20262b;color:#e8ecef;font:500 12.5px var(--mono);overflow-wrap:anywhere}
.x14-cmd code{color:#e8ecef;background:none;border:0;padding:0}
.x14-hash{margin:4px 16px 10px;display:grid;gap:6px}
.x14-hash small{display:block;font-size:12px;color:var(--ink2)}
.x14-hash code{font:500 12px var(--mono);overflow-wrap:anywhere;word-break:break-all}
.x14-hash em{font-style:normal;background:var(--rsoft);color:var(--r)}
.x14-row{padding:6px 0 0}.x14-row small{display:block;padding:0 16px;font-size:12.5px;color:var(--ink2)}.x14-row .defs{padding:4px 16px 6px}

.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.big{font:600 28px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}
.big small{font:500 14px var(--sans);color:var(--ink2)}
`,
  steps: [
    {t: 'สามทางไปถึงชิป flash',
      say: ['สวิตช์หนึ่งเครื่องมีชิป flash อย่างน้อยสองตัวที่เราต้องอัปเดต ตัวหนึ่งเก็บ BIOS ของฝั่ง CPU อีกตัวหนึ่งเก็บเฟิร์มแวร์ของ BMC',
        'BMC คือชิปจัดการเครื่องที่ทำงานแยกจาก CPU ดูที่ชิปสี่เหลี่ยมทางขวาของบอร์ด มันมีพอร์ต LAN ของตัวเองให้เครื่องสถานีคุยด้วยได้',
        'ทางแรกคือส่งไฟล์ผ่าน LAN ไปให้ BMC ด้วยมาตรฐาน Redfish ดูจุดสีฟ้าที่วิ่งจากเครื่องสถานีเข้าไปที่ BMC แล้วลงไปที่ชิป flash ของมัน',
        'ทางที่สองคือให้ OS ที่รันบน CPU สั่งเขียนชิป BIOS เองด้วยโปรแกรม flashrom ดูจุดสีเขียวที่วิ่งจาก CPU ลงไปที่ชิป BIOS',
        'สองทางนี้เรียกว่าการอัปเดตในระบบ หรือ in-system เพราะเครื่องยังทำงานอยู่และเราสั่งงานผ่านตัวเครื่องเอง',
        'ทางที่สามคือหนีบคลิปที่ตัวชิปแล้วเขียนจากเครื่องโปรแกรมข้างนอก ดูคลิปสีแดงที่ลงมาหนีบชิป BIOS',
        'ทางคลิปเก็บไว้ใช้เมื่อเครื่องบูตไม่ขึ้นแล้ว หรือเมื่อเขียนแบบในระบบไม่ได้ ลองตอบคำถามในการ์ดดูว่าเครื่องแต่ละสภาพควรใช้ทางไหน'],
      p: 'เครื่องมี flash แยกกันสองตัว คือ **BIOS** ของฝั่ง CPU และ **BMC** ของชิปจัดการเครื่อง เราอัปเดตได้ **ในระบบ (in-system)** ขณะเครื่องยังทำงาน โดยสั่งผ่าน BMC หรือ OS หรือ **ถอดเขียน** ด้วยคลิปเมื่อเครื่องบูตไม่ขึ้นแล้ว',
      photos: [{f: 'bmc_chip.jpg', t: 'ชิป BMC ของจริง ASPEED AST2400 คือสี่เหลี่ยมสีดำใหญ่กลางภาพที่มีจุดขา 1 มุมซ้ายบน'}, {f: 'dip8_socket_notch.jpg', t: 'ชิป BIOS Winbond 25Q128FV เสียบอยู่ในซ็อกเก็ต 8 ขา จึงถอดไปเขียนข้างนอกได้'}],
      kv: [['A Redfish', 'ส่งผ่าน LAN ไปที่ BMC'], ['B flashrom', 'OS สั่งเขียนชิป BIOS (`-p internal`)'], ['C คลิป/ถอดชิป', 'เขียนจากข้างนอก เมื่อบูตไม่ขึ้น'], ['เครื่องมือผู้ผลิต', 'ใช้กับสินค้าที่มีโปรแกรมอัปเดตของตัวเอง']],
      mis: ['หนีบคลิปโดยไม่ดู **ขา 1** และไม่ระวังไฟเลี้ยงย้อนกับ ESD'],
      q: {q: 'เครื่องบูตไม่ขึ้นแล้ว จะเขียน BIOS กลับทางไหน', o: ['ส่งผ่าน Redfish', 'สั่ง flashrom จาก OS', 'หนีบคลิปเขียนจากข้างนอก'], a: 2, w: 'เครื่องที่บูตไม่ขึ้นไม่มี OS ให้สั่ง flashrom ทางที่ใช้ได้แน่คือเขียนตรงที่ชิปด้วยคลิป'}},
    {t: 'BMC ผ่าน Redfish',
      say: ['Redfish คือมาตรฐานของ DMTF ที่ใช้คุยกับ BMC ผ่าน LAN ด้วยคำสั่ง HTTP แบบเดียวกับที่เว็บใช้',
        'ขั้นแรกสถานีถามที่ UpdateService ว่าจะส่งไฟล์ไปที่ไหน ดูข้อความที่วิ่งจากเครื่องสถานีไปที่ BMC แล้ว BMC ตอบที่อยู่ชื่อ MultipartHttpPushUri กลับมา',
        'จากนั้นสถานีส่งไฟล์ไปพร้อมคำสั่ง POST วิธีนี้เรียกว่า push อีกวิธีหนึ่งคือ pull ที่ส่งแค่ที่อยู่ของไฟล์ใน ImageURI แล้วให้ BMC ไปดึงไฟล์เอง',
        'BMC ตอบกลับเป็นรหัส 202 ซึ่งแปลว่ารับงานไว้แล้วแต่ยังทำไม่เสร็จ พร้อมที่อยู่ของ task ให้เราคอยถาม',
        'ดูแถบข้างชิป flash ของ BMC ตอนนี้กำลังเขียนอยู่ สถานีจะถาม task ซ้ำไปเรื่อย ๆ จนสถานะเปลี่ยนจาก Running เป็น Completed และระหว่างนี้ห้ามดึงไฟเด็ดขาด',
        'บน OpenBMC ถ้าตั้ง ApplyTime เป็น Immediate ตัว BMC จะรีบูตเอง แล้วอิมเมจใหม่จึงเริ่มทำงานหลังรีบูต ดูไฟที่กะพริบตอน BMC รีบูต',
        'ขั้นสุดท้ายคืออ่าน FirmwareInventory เพื่อดูว่าเวอร์ชันที่รันอยู่ตอนนี้เป็นเวอร์ชันใหม่จริง ถ้ายังเป็นเวอร์ชันเก่าก็ถือว่าไม่ผ่าน'],
      p: 'Redfish เป็นมาตรฐานของ DMTF แบบ **push** ส่งไฟล์ไปกับ POST ที่ `MultipartHttpPushUri` ส่วนแบบ **pull** ให้ BMC ไปดึงเองด้วย `SimpleUpdate` กับ `ImageURI` เมื่อ POST แล้วจะได้ **202** กับ task ต้องเฝ้า task จนเสร็จ แล้วอ่านเวอร์ชันจาก `FirmwareInventory`',
      photos: [{f: 'bmc_chip.jpg', t: 'BMC คือคอมพิวเตอร์เล็กอีกตัวบนบอร์ด ชิป Winbond ด้านล่างของภาพคือหน่วยความจำที่มันใช้ทำงาน'}],
      kv: [['202 Accepted', 'รับงานแล้ว ยังไม่เสร็จ ต้องเฝ้า task'], ['Running → Completed', 'ห้ามดึงไฟระหว่างนี้'], ['ApplyTime `Immediate`', 'OpenBMC รีบูต BMC เอง'], ['`-k` ของ curl', 'ข้ามการเช็กใบรับรอง ใช้ในแล็บเท่านั้น']],
      mis: ['รีบูตเครื่องตอน task **ยังไม่ Completed**', 'เชื่อหน้าจอว่าสำเร็จ โดยไม่อ่านเวอร์ชันหลังรีบูต', 'ใส่รหัสผ่าน BMC ไว้ในสคริปต์ตรง ๆ'],
      q: {q: 'POST ไฟล์แล้วได้ 202 กลับมา แปลว่าอะไร', o: ['อัปเดตเสร็จแล้ว', 'BMC รับงานไว้แล้ว ต้องเฝ้า task ต่อ', 'ไฟล์ผิด'], a: 1, w: '202 แปลว่ารับงานแล้วแต่ยังทำไม่เสร็จ ต้องถาม task จนเป็น Completed แล้วอ่านเวอร์ชันอีกครั้ง'}},
    {t: 'BIOS จาก OS ด้วย flashrom',
      say: ['ถ้าเครื่องบูตเข้า OS ได้ เราใช้โปรแกรม flashrom สั่งเขียนชิป BIOS จากในเครื่องได้เลย ตัวเลือก -p internal แปลว่าใช้ตัวควบคุมบนบอร์ดเองเป็นตัวเขียน',
        'ขั้นแรกต้องสำรองของเดิมก่อนเสมอ ดูจุดสีเขียวที่วิ่งจากชิป BIOS กลับขึ้นไปที่ CPU นี่คือการอ่านของเดิมออกมาเก็บเป็นไฟล์ backup.rom',
        'ตัวเลือก -o ให้ flashrom เก็บ log ไว้ในไฟล์ เราใช้ไฟล์นี้แนบผลและไล่ปัญหาภายหลัง',
        'ขั้นที่สองคือเขียนไฟล์ใหม่ด้วยตัวเลือก -w ดูแถบข้างชิปที่เปลี่ยนเป็นสีฟ้าทีละส่วน เมื่อเขียนเสร็จ flashrom จะอ่านกลับมาเทียบให้เอง ซึ่งเรียกว่า verify',
        'ถ้าเขียนแล้วมีปัญหา เราเขียน backup.rom กลับลงไปด้วยคำสั่งเดียวกัน ชิปก็จะกลับมาเป็นของเดิม',
        'แต่ชิปเซ็ต Intel รุ่นใหม่อาจล็อกบางส่วนของ flash ไว้ ทำให้เขียนแบบนี้ไม่ผ่าน กรณีนั้นต้องใช้เครื่องมือของผู้ผลิตแทน ให้ถามพี่ว่าสินค้านี้ใช้ตัวไหน',
        'สิ่งที่ต้องจำคือ อ่านสำรองก่อนเขียนทุกครั้ง เพราะถ้าไม่มี backup เราก็ไม่มีของเดิมของเครื่องนี้ให้กู้กลับ'],
      p: 'ถ้า OS บูตได้และชิปเซ็ตไม่ล็อก ใช้ `flashrom -p internal` **อ่านสำรองก่อน** ด้วย `-r backup.rom` แล้วเขียนไฟล์ใหม่ด้วย `-w` ซึ่งจะ verify ให้เอง ถ้าพังก็เขียน backup กลับ และทุกคำสั่งใส่ `-o` เพื่อเก็บ log',
      photos: [{f: 'spi_flash_soic8.jpg', t: 'ชิป flash แบบ 8 ขา Winbond 25Q80 จุดกลมมุมซ้ายล่างคือขา 1 ชิปแบบนี้คือที่ที่ BIOS ถูกเขียนลงไป'}, {f: 'dip8_socket_notch.jpg', t: 'ชิป BIOS ในซ็อกเก็ต รอยบากครึ่งวงกลมด้านล่างของชิปบอกทิศขา 1'}],
      kv: [['`-r`', 'อ่านของเดิมออกมาเป็นไฟล์'], ['`-w`', 'เขียนไฟล์ลงชิป แล้ว verify ให้เอง'], ['`-o`', 'เก็บ log ไว้แนบผล'], ['ชิปเซ็ตล็อก flash', 'ใช้เครื่องมือของผู้ผลิตแทน ถามพี่']],
      mis: ['เขียนทับโดย **ไม่สำรองของเดิม**'],
      q: {q: 'ก่อนสั่ง flashrom -w ควรทำอะไร', o: ['ปิดเปิดเครื่องหนึ่งรอบ', 'อ่านของเดิมเก็บไว้ด้วย -r', 'ลบ log เก่าทิ้ง'], a: 1, w: 'backup.rom ที่อ่านจากชิปตัวนี้คือของเดิมที่ใช้กู้กลับ ถ้าการเขียนครั้งใหม่มีปัญหา'}},
    {t: 'golden image และ checksum',
      say: ['ก่อนเขียนไฟล์ใดก็ตาม เราต้องรู้ให้แน่ว่าไฟล์ไม่เพี้ยนระหว่างคัดลอกหรือดาวน์โหลด เครื่องมือที่ใช้ตรวจเรื่องนี้คือ checksum',
        'คำสั่ง sha256sum คำนวณตัวเลขฐานสิบหกยาว 64 ตัวจากเนื้อไฟล์ทั้งหมด ดูกล่องไฟล์ที่มุมขวาบนและแถวแรกในการ์ด ค่านี้คำนวณจริงจากไฟล์ตัวอย่าง',
        'ตอนนี้ไฟล์เพี้ยนไปแค่บิตเดียว ดูตัวเลขที่เปลี่ยนเป็นสีแดงในการ์ด ค่าเปลี่ยนไปเกือบทั้งชุด ผลจึงขึ้น FAILED',
        'เราทำไฟล์ new.sha256 ครั้งเดียวตอนรับไฟล์ แล้วสั่ง sha256sum -c เช็กก่อนเขียนทุกครั้ง ถ้าขึ้น FAILED ห้ามเขียนเด็ดขาด',
        'สถานีควรมีไฟล์สามชุด ชุดแรกคือ golden ซึ่งเป็นสำเนาที่รู้ว่าดีและห้ามแก้ ชุดที่สองคือไฟล์ใหม่ที่จะเขียน ชุดที่สามคือ backup ที่อ่านจากชิปตัวนี้',
        'ถ้าเขียนพังจนบูตไม่ขึ้น เราหนีบคลิปแล้วเขียน golden หรือ backup กลับลงไป ดูแถบข้างชิป BIOS ที่ค่อย ๆ กลับมาเต็ม',
        'แต่ต้องระวังเรื่องหนึ่ง checksum บอกได้แค่ว่าไฟล์ไม่เพี้ยน มันไม่ได้บอกว่าไฟล์นั้นเป็นของสินค้ารุ่นที่ถูกต้อง ไฟล์ของรุ่นอื่นก็เช็กผ่านได้'],
      p: '`sha256sum -c` เช็กว่าไฟล์ **ไม่เพี้ยน** ก่อนเขียนทุกครั้ง ถ้าขึ้น FAILED ห้ามเขียน สถานีควรมีไฟล์สามชุด คือ **golden** (สำเนาที่รู้ว่าดี อ่านอย่างเดียว) ไฟล์ใหม่ และ backup ของชิปตัวนี้',
      photos: [{f: 'dip8_socket_notch.jpg', t: 'ชิปที่อยู่ในซ็อกเก็ตถอดไปเขียน golden กลับได้ง่าย ชิปที่บัดกรีติดบอร์ดต้องใช้คลิปหนีบแทน'}],
      kv: [['OK', 'ไฟล์ตรงกับตอนที่รับมา'], ['FAILED', 'ไฟล์เพี้ยน ห้ามเขียน'], ['golden image', 'สำเนาที่รู้ว่าดี ใช้กู้เครื่อง'], ['FPGA ของ AMD', 'golden คืออิมเมจที่ชิปถอยกลับไปบูต เมื่ออิมเมจใหม่ CRC ไม่ผ่าน']],
      mis: ['ไฟล์ผิดรุ่นสินค้า **checksum ผ่านก็จริงแต่ไฟล์ผิดตัว**', 'ใช้ golden ที่ถูกแก้ไขแล้ว ทั้งที่ golden ต้องอ่านอย่างเดียวเสมอ'],
      q: {q: 'sha256sum -c ขึ้น OK แปลว่าอะไร', o: ['ไฟล์ไม่เพี้ยนจากตอนที่รับมา', 'ไฟล์ถูกรุ่นสินค้าแน่นอน', 'เขียนลงชิปสำเร็จแล้ว'], a: 0, w: 'checksum เทียบแค่เนื้อไฟล์กับค่าที่บันทึกไว้ จึงไม่ได้บอกว่าไฟล์ถูกรุ่นหรือเขียนสำเร็จ'}}
  ],
  draw(api) {
    I = api.iso(32, 478, 64); buildPaths();
    const {poly, fy, fx, text, line, path, cbox, P} = I;
    let s = I.grid(-8, 22, -3, 16);
    // station PC (tower + monitor) back-left
    s += stationPC(I, -5.4, 8, 2, 3.2, 3.0, -5.2, 6.2, 'x14hdd');
    s += text(-4.4, 9.6, 3.0, 'เครื่องสถานี', 'nm', -10);
    // LAN cable PC -> mgmt RJ45
    s += `<polyline class="x14-cab" points="${PATHS.A.slice(0, 4).map(p => p.map(f1).join(',')).join(' ')}"/>`;
    // board
    s += poly([[0, 0, 0], [17, 0, 0], [17, 10, 0], [0, 10, 0]], 'x14-pcbs') + cbox(0, 0, 0, 17, 10, .25, '#1f6b3a');
    // traces
    s += path([[3.4, 5.2, .26], [3.4, 6.6, .26]], 'x14-tr') + path([[10.9, 4.4, .26], [10.9, 6.4, .26]], 'x14-tr');
    s += path([[5.5, 3.2, .26], [9.6, 3.2, .26]], 'x14-trd') + path([[1.6, 9.6, .26], [1.6, 8.9, .26], [8.6, 8.9, .26], [8.6, 4.2, .26], [9.6, 4.2, .26]], 'x14-tr');
    // CPU with heatsink
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="x14-hl" id="x14h${id}" points="${I.pts([[x0, y0, .27], [x1, y0, .27], [x1, y1, .27], [x0, y1, .27]])}"/>`;
    s += hlp('cpu', 1.2, .9, 5.8, 5.5) + cbox(1.5, 1.2, .25, 4, 4, .3, '#3a3d42');
    for (let k = 0; k < 7; k++) s += cbox(1.6 + k * .55, 1.3, .55, .2, 3.8, 1.1, '#b9bfc6');
    s += text(3.5, 3.2, 1.9, 'CPU + OS', 'nm', -8) + text(3.5, 3.2, 1.9, 'ฝั่ง host', 'sb', 8);
    // BIOS flash + parts
    s += hlp('fB', CH.B.x - .5, CH.B.y - .6, CH.B.x + 2.0, CH.B.y + 1.6);
    s += I.ic(CH.B.x, CH.B.y, 1.5, 1.1, '25Q128', {z: .25, pins: 4, fs: 7, id: 'x14fB'});
    s += I.mlcc(4.6, 6.7, .25, {along: 'y'}) + I.smdR(4.6, 7.8, .25, '103', {along: 'y', fs: 6});
    s += text(5.3, 6.9, .25, 'C12', 'x14-silk', 4) + text(5.3, 8.0, .25, 'R31', 'x14-silk', 4) + text(4.3, 6.0, .25, 'U7', 'x14-silk', 0);
    // BMC + its flash
    s += hlp('bmc', 9.2, 1.3, 12.7, 4.8) + I.ic(9.6, 1.7, 2.6, 2.6, 'BMC', {z: .25, quad: true, pins: 7, fs: 11});
    s += hlp('fM', CH.M.x - .5, CH.M.y - .6, CH.M.x + 2.0, CH.M.y + 1.6);
    s += I.ic(CH.M.x, CH.M.y, 1.5, 1.1, '25Q256', {z: .25, pins: 4, fs: 7});
    s += I.mlcc(12.2, 6.5, .25, {along: 'y'}) + I.smdR(12.2, 7.6, .25, '103', {along: 'y', fs: 6});
    s += text(12.0, 5.9, .25, 'U12', 'x14-silk', 0) + text(12.9, 2.0, .25, 'U10', 'x14-silk', 4);
    s += `<circle id="x14act" class="x14-ledb" r="2.4" cx="${f1(P(12.8, 1.2, .3)[0])}" cy="${f1(P(12.8, 1.2, .3)[1])}"/>`;
    s += text(10.9, 3.0, 1.0, 'BMC', 'nm', -40) + text(10.9, 3.0, 1.0, 'ชิปจัดการเครื่อง', 'sb', -24);
    // QSFP cages on the right edge
    for (let k = 0; k < 6; k++) s += cbox(16.2, .6 + k * 1.5, .25, 1.3, 1.2, .75, '#b9bfc6') + fx(17.5, .75 + k * 1.5, 1.65 + k * 1.5, .35, .9, 'x14-sock');
    s += text(17.3, 5, 1.4, 'พอร์ต QSFP', 'sb', -6);
    // mgmt RJ45 at the front edge
    s += hlp('rj', .6, 9.2, 2.6, 10.6) + cbox(.9, 9.4, .25, 1.4, 1.1, .8, '#c9ced6') + fy(10.5, 1.1, 2.1, .35, .9, 'x14-sock');
    s += text(1.6, 11.6, 0, 'LAN ของ BMC', 'sb', 6);
    // power LED + connector
    s += cbox(14.5, 8.6, .25, 1.6, 1.0, .6, '#e8e4dc');
    s += `<circle id="x14pwr" class="x14-led" r="3" cx="${f1(P(16.4, 9.6, .3)[0])}" cy="${f1(P(16.4, 9.6, .3)[1])}"/>` + text(15.3, 10.2, 0, 'ไฟเลี้ยง', 'sb', 14);
    // external programmer + ribbon + clip
    s += I.box(6.2, 11.8, 0, 2.6, 1.8, .9, 'x14-prog') + fy(13.6, 6.5, 7.9, .25, .7, 'x14-lcd');
    s += text(7.5, 12.7, .9, 'เครื่องโปรแกรม', 'nm', -8);
    const [cx, cy] = SP(CH.B.x + .75, CH.B.y + .55, .7);
    s += `<g id="x14clip" class="x14-clip" style="opacity:0"><polyline class="x14-rib" points="${PATHS.C.slice(0, 4).map(p => p.map(f1).join(',')).join(' ')}"/>
      <rect class="j" x="${f1(cx - 22)}" y="${f1(cy - 30)}" width="44" height="18" rx="4"/><rect class="p" x="${f1(cx - 18)}" y="${f1(cy - 12)}" width="5" height="10"/><rect class="p" x="${f1(cx + 13)}" y="${f1(cy - 12)}" width="5" height="10"/>
      <text x="${f1(cx)}" y="${f1(cy - 17)}" text-anchor="middle" style="font:700 11px var(--mono);fill:#fff">คลิป</text></g>`;
    // content bars under the flashes
    for (const k of ['B', 'M']) {
      const [bx, by] = SP(CH[k].x + .75, CH[k].y + 1.1, 0);
      const x0 = bx - (k === 'B' ? 200 : 150), y0 = by - (k === 'B' ? 84 : 4);
      s += `<g class="x14-bar" id="x14bar${k}" transform="translate(${f1(x0)},${f1(y0)})"><rect class="pl" x="-6" y="-18" width="124" height="56" rx="5"/><text x="0" y="-3">${CH[k].nm}</text><rect class="bg" x="0" y="3" width="96" height="11"/><rect class="nw" x="0" y="3" width="0" height="11"/><rect class="bad" x="0" y="3" width="0" height="11"/><text class="v" x="0" y="30"></text></g>`;
    }
    // Redfish task badge
    const [tx, ty] = SP(13.6, 1.2, 2.2);
    s += `<g id="x14task" style="opacity:0" transform="translate(${f1(tx)},${f1(ty)})"><rect x="0" y="-18" width="200" height="26" rx="5"/><text x="10" y="0"></text></g>`;
    // station terminal (zoomed screen)
    s += `<g class="x14-term" transform="translate(690,452)"><rect class="b" width="340" height="112" rx="6"/><rect class="h" width="340" height="22" rx="6"/><text class="t" x="10" y="15">หน้าจอเครื่องสถานี</text>${[0, 1, 2, 3].map(i => `<text class="x14-tl" x="12" y="${44 + i * 20}"></text>`).join('')}</g>`;
    // files (step 4)
    const FL = [['g', 'golden', 'ห้ามแก้'], ['n', 'new.bin', 'ไฟล์ใหม่'], ['b', 'backup.bin', 'ของเดิมในชิป']];
    s += `<g id="x14files" style="opacity:0">${FL.map(([k, n, d], i) => `<g class="x14-file" id="x14f${k}" transform="translate(${752 + i * 96},22)"><rect width="88" height="58" rx="6"/><text x="44" y="24" text-anchor="middle">${n}</text><text class="s" x="44" y="44" text-anchor="middle">${d}</text></g>`).join('')}<rect id="x14scan" class="x14-scan" x="848" y="22" width="5" height="58"/><text id="x14hash" x="752" y="104"></text></g>`;
    // packets
    for (let k = 0; k < 9; k++) s += `<circle class="x14-pk" r="5.5" style="opacity:0"/>`;
    return s;
  },
  init(api) { chips = fresh(); },
  before(api, k) {
    reset(api);
    api.cardB(['ทางที่ใช้', 'ข้อความ Redfish', 'คำสั่ง flashrom', 'ผล sha256sum -c'][k], 'ตัวอย่าง', api.logTable([['ทาง', 'ผ่าน', 'ใช้เมื่อ'], ['#', 'ส่ง', 'ได้'], ['#', 'คำสั่ง', 'ผล'], ['ไฟล์', 'sha256 (16 ตัวแรก)', 'ผล']][k], 'กด PLAY แล้วดูทีละขั้น'));
    if (k === 2) { hasBackup = false; }
    if (k === 3) files(api, true, {g: 'lock'});
  },
  step(api, k) {
    if (k === 0) cardRoute(api);
    if (k === 1) cardRedfish(api);
    if (k === 2) cardFlashrom(api);
    if (k === 3) { pickF = 'n'; flipAt = -1; cardHash(api); }
  },
  async play(api, k) {
    await motion(api);
    WR = null; FLOWS = []; clipOn = 0; hl(); frame(api, 0); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hl('bmc', 'cpu'); flows('A', 'B'); fire(motion(api)); chipXY(api, 6.5, -1, 2.5, 'เลือกทาง A หรือ B ก่อน'); }
      if (i === 1) { chipXY(api, 6.5, -1, 2.5, 'แล้วเลือกไฟล์และเหตุการณ์'); }
      if (i === 2) { hl('fB'); chips.B = {nw: .6, bad: 1, ver: ''}; bars(api); chipXY(api, CH.B.x, CH.B.y + 2.6, 1, 'ไฟตก: ครึ่งเก่าครึ่งใหม่', 'bad'); }
      if (i === 3) { clipOn = 1; flows('C'); chips.B = {nw: 0, bad: 0, ver: 'เดิม'}; bars(api); chipXY(api, 7, 12.5, 2.4, 'กู้ด้วยคลิป: backup หรือ golden', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลองอัปเดตเอง', run: 'เริ่มอัปเดต',
    photos: [{f: 'dip8_socket_notch.jpg', t: 'ถ้าห้องทดลองนี้จบที่บูตไม่ขึ้น ชิปแบบนี้คือตัวที่ต้องหนีบคลิปหรือถอดออกไปเขียนกลับ'}],
    say: ['ในห้องทดลองนี้ ให้เลือกทางอัปเดตก่อน แล้วเลือกว่าจะสำรองของเดิมและเช็ก checksum ก่อนเขียนหรือไม่',
      'จากนั้นเลือกไฟล์และเหตุการณ์ เช่น ไฟตกตอนเขียนไปได้หกสิบเปอร์เซ็นต์ แล้วกดเริ่มอัปเดต',
      'ดูแถบข้างชิป ถ้าไฟตกกลางทาง ชิปจะมีข้อมูลครึ่งเก่าครึ่งใหม่และเครื่องจะบูตไม่ขึ้น',
      'ลองเทียบดูว่าถ้ามี backup กับไม่มี backup การกู้เครื่องด้วยคลิปต่างกันอย่างไร และลองเลือกไฟล์ของรุ่นอื่นดูว่าขั้นไหนจับได้'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
