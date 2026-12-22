/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 8 คุมเครื่องยิง traffic ด้วยสคริปต์
   Facts: TestBench/handbook/summary5/p08_tgen_api.py (rates from p06, latency sample from p07)
   Real computation: REST URL/port from the chosen API server, the page's ixnetwork_restpy script run step by step,
   lost = int(Tx) − int(Rx) from string stat values (str − str raises TypeError in Python), frames sent at
   rate ÷ ((size + 20) × 8) for the configured vs the stale frame size, frames still in flight when stats are read without the 2 s wait. */
{
const fmt = n => Math.floor(n).toLocaleString('en-US');
const fps = (g, s) => Math.floor(g * 1e9 / ((s + 20) * 8));   // g in Gb/s
const SIZES = [64, 128, 256, 512, 1024, 1280, 1518];
const SPEEDS = [100, 400, 800];
const gName = i => '1/' + (i + 1);

/* ---------- bench geometry (iso) ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const gx = i => -7.6 + i * 1.15, gpc = i => [gx(i) + .475, 5, .85];
const sx = j => .6 + j * 1.65, spc = j => [sx(j) + .675, 5, .72];
const ASIC = [7, 2.5, 1.75];
const lane = i => 5.75 + i * .42;
const cab = (i, j) => [gpc(i), [gpc(i)[0], lane(i), .08], [spc(j)[0], lane(i), .08], spc(j)];
const loop = j => [spc(j), [spc(j)[0], 5.42, .08], [spc(j + 1)[0], 5.42, .08], spc(j + 1)];
const rev = a => a.slice().reverse();
const CABS = {g0: cab(0, 0), g1: cab(1, 1), g2: cab(2, 2), g3: cab(3, 3), s1: cab(1, 7), l1: loop(1), l3: loop(3), l5: loop(5)};
const TOPO = {pair: ['g0', 'g1', 'g2', 'g3'], mesh: ['g0', 'g1', 'g2', 'g3'], snake: ['g0', 's1', 'l1', 'l3', 'l5']};
const via = (i, j, k, l) => [...cab(i, j), ASIC, ...rev(cab(l, k))];        // gen i → switch j → ASIC → switch k → gen l
const SNAKE = () => [...cab(0, 0), ASIC, spc(1), ...loop(1).slice(1), ASIC, spc(3), ...loop(3).slice(1), ASIC, spc(5), ...loop(5).slice(1), ASIC, ...rev(cab(1, 7))];

/* ---------- motion: a pool of frames that run along flows ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
const plen = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
let POOL = [], FL = [], T = 0, simT = 0, onTick = null, EP = 0;
// one flow: frames running along 3D points; n frames, px/s speed, cls, drop rule
const flow = (pts3, n, o = {}) => { const pp = P3(pts3); return {pp, n, sp: (o.px || 150) / plen(pp), c: o.c || '', cut: o.cut, bad: o.bad, off: o.off || 0}; };
function tick(api, dt) {
  T += dt / 1000; simT += dt / 1000; let u = 0;
  for (const f of FL) for (let m = 0; m < f.n; m++) {
    const el = POOL[u++]; if (!el) break;
    const t = (T * f.sp + m / f.n + f.off) % 1, bad = f.bad === 'all' || (f.bad && f.bad(m));
    el.setAttribute('class', 'x8-fr ' + f.c + (bad ? ' bad' : ''));
    el.style.opacity = f.cut != null && bad && t > f.cut ? 0 : 1;
    api.at(el, ptAt(f.pp, t));
  }
  for (; u < POOL.length; u++) POOL[u].style.opacity = 0;
  blink(api);
  onTick?.(api, dt);
}
let blinkN = 0;
function blink(api) { if (++blinkN % 6) return; api.qa('.x8-led.on').forEach(e => e.classList.toggle('dim', Math.random() < .45)); }
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; tick(api, d); }); } while (talking()); }
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; tick(api, d); }); }
function stopFlows(api) { FL = []; onTick = null; POOL.forEach(e => { e.style.opacity = 0; }); }

/* ---------- scene helpers ---------- */
const hl = (api, ids) => api.qa('.x8-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const cabShow = (api, ids, lit = []) => api.qa('.x8-cab').forEach(e => { e.style.display = ids.includes(e.dataset.c) ? '' : 'none'; e.classList.toggle('lit', lit.includes(e.dataset.c)); });
const leds = (api, gens, sws) => { api.qa('.x8-led').forEach(e => { const on = e.dataset.p ? true : e.dataset.g != null ? gens.includes(+e.dataset.g) : sws.includes(+e.dataset.s); e.classList.toggle('on', on); e.classList.remove('dim'); }); };
const vlans = (api, v, bad) => { api.qa('.x8-vl').forEach(e => { e.style.opacity = v ? 1 : 0; e.classList.toggle('bad', !!bad); }); };
const chipS = (api, t, c) => { api.chip(668, 390, t, c); const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0); ch.setAttribute('transform', `translate(${Math.max(4, Math.min(1036 - w, 850 - w / 2)).toFixed(1)},376)`); };
const chipP = (api, p, dx, dy, t, c) => {
  const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c);
  const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0);
  if (w && x + dx + w > 656) ch.setAttribute('transform', `translate(${Math.max(4, 656 - w).toFixed(1)},${(y + dy - 14).toFixed(1)})`);
};
function topoScene(api, t, vlanMode = 'pair') {
  cabShow(api, TOPO[t]);
  vlans(api, t === 'snake', t === 'snake' && vlanMode === 'one');
  leds(api, t === 'snake' ? [0, 1] : [0, 1, 2, 3], t === 'snake' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]);
}
function topoFlows(t) {
  if (t === 'pair') return [flow(via(0, 0, 2, 2), 3, {px: 160}), flow(via(1, 1, 3, 3), 3, {px: 160, c: 'g', off: .15})];
  if (t === 'mesh') { const a = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (i !== k) a.push(flow(via(i, i, k, k), 2, {px: 150, c: ['', 'g', 'b', 'v'][i], off: (i * 3 + k) / 13})); return a; }
  return [flow(SNAKE(), 6, {px: 170})];
}

const SX = 678, SY = 64, SW = 344, R = SW - 14;
const tx = (x, y, s, c = '', a = 'start') => `<text class="x8-st ${c}" x="${x}" y="${y}" text-anchor="${a}">${TDX.api.esc(s)}</text>`;
function scr(api, html, title) { api.q('#x8-scr').innerHTML = html; if (title) api.q('#x8-ttl').textContent = title; }
const btns = (attr, list, cur, lab = v => v) => list.map(v => `<button data-${attr}="${v}" aria-pressed="${v === cur}">${lab(v)}</button>`).join('');
function xy(P, a, b) { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`; }

const LAT = 812;   // ns, sample latency (page 07 example)
/* ---------- the page's script ---------- */
const CODE = [
  'import os, time',
  'from ixnetwork_restpy import SessionAssistant',
  'session = SessionAssistant(',
  "    IpAddress='10.0.0.5', RestPort=443,",
  "    UserName='tdev', Password=os.environ['IXN_PASS'],",
  '    LogLevel=SessionAssistant.LOGLEVEL_INFO, ClearConfig=True)',
  'ixn = session.Ixnetwork',
  'port_map = session.PortMapAssistant()',
  "port_map.Map('10.0.0.20', 1, 1, Name='Tx')",
  "port_map.Map('10.0.0.20', 1, 2, Name='Rx')",
  "ti = ixn.Traffic.TrafficItem.add(Name='p1_to_p2', TrafficType='raw')",
  "ti.EndpointSet.add(Sources=ixn.Vport.find(Name='^Tx').Protocols.find(),",
  "                   Destinations=ixn.Vport.find(Name='^Rx').Protocols.find())",
  'ce = ti.ConfigElement.find()',
  "ce.FrameSize.update(Type='fixed', FixedSize=64)",
  "ce.FrameRate.update(Type='percentLineRate', Rate='100')",
  "ce.TransmissionControl.update(Type='continuous')",
  "ixn.Traffic.Statistics.Latency.update(Enabled=True, Mode='storeForward')",
  'ti.Generate()',
  'port_map.Connect(ForceOwnership=False)',
  'ixn.Traffic.Apply()',
  'ixn.ClearStats()',
  'try:',
  '    ixn.Traffic.StartStatelessTrafficBlocking()',
  '    time.sleep(60)',
  'finally:',
  '    ixn.Traffic.StopStatelessTrafficBlocking()',
  'time.sleep(2)',
  "for r in session.StatViewAssistant('Traffic Item Statistics').Rows:",
  "    lost = int(r['Tx Frames']) - int(r['Rx Frames'])",
  "    print(r['Tx Frames'], r['Rx Frames'], 'lost =', lost)",
  "    assert lost == 0, f'FAIL: lost {lost} frames'",
  'for vport in ixn.Vport.find():',
  '    vport.ReleasePort()'
];
// the 11 steps of the page, with the code lines and what the bench does
const SEQ = [
  {n: 'ต่อ session', l: [2, 6], w: 'ต่อเข้า API server เปิด session ใหม่ ClearConfig=True ล้างงานเก่าทิ้ง'},
  {n: 'จับคู่พอร์ต', l: [7, 9], w: 'จับ vport ชื่อ Tx และ Rx คู่กับพอร์ตจริง chassis 10.0.0.20 การ์ด 1 พอร์ต 1 และ 2'},
  {n: 'สร้าง traffic', l: [10, 17], w: 'สร้าง Traffic Item ตั้ง Endpoint Set ขนาดเฟรม 64 อัตรา 100% และเปิดวัด latency แบบ storeForward'},
  {n: 'Generate', l: [18, 18], w: 'สร้าง stream จากค่าที่ตั้ง'},
  {n: 'Connect', l: [19, 19], w: 'ยึดพอร์ตแล้วรอลิงก์ขึ้น ForceOwnership=False จึงไม่แย่งพอร์ตที่คนอื่นจอง'},
  {n: 'Apply', l: [20, 20], w: 'ส่ง config ลงฮาร์ดแวร์ของเครื่องยิง'},
  {n: 'ล้างสถิติ', l: [21, 21], w: 'ตัวนับเริ่มจากศูนย์ ไม่มีตัวเลขรอบก่อนปน'},
  {n: 'ยิง', l: [22, 24], w: 'เริ่มยิงแล้วรอ 60 วินาที (ตัวอย่าง)'},
  {n: 'หยุด รอ 2 วิ', l: [25, 27], w: 'หยุดยิงใน finally แม้สคริปต์พังกลางทาง แล้วรอเฟรมที่ค้างในสวิตช์ 2 วินาที'},
  {n: 'อ่านผล', l: [28, 31], w: 'อ่านหน้าสถิติ แปลงข้อความเป็นตัวเลขด้วย int() แล้ว assert ว่าไม่หาย'},
  {n: 'ปล่อยพอร์ต', l: [32, 33], w: 'ปล่อยพอร์ตให้คนถัดไป'}
];
const TREE = [
  {u: '/api/v1/sessions/1/ixnetwork', m: 'GET', w: 'ราก ของงานทั้งหมดใน session นี้', lv: 0},
  {u: '/vport/1', m: 'GET', w: 'พอร์ตเสมือนที่จับคู่กับพอร์ตจริง 1/1', lv: 1, at: 'port'},
  {u: '/traffic', m: 'GET', w: 'ที่เก็บงานยิงทั้งหมด', lv: 1},
  {u: '/trafficItem/1', m: 'GET', w: 'Traffic Item หนึ่งชุด', lv: 2},
  {u: '/configElement/1', m: 'PATCH', w: 'แก้ค่าของ stream เช่นขนาดเฟรมหรืออัตราส่ง', lv: 3},
  {u: '/operations/startstatelesstrafficblocking', m: 'POST', w: 'สั่งเริ่มยิง', lv: 2, at: 'fire'},
  {u: '/statistics/view/12', m: 'GET', w: 'อ่านหน้าสถิติ', lv: 1, at: 'stats'},
  {u: '/operations/clearstats', m: 'POST', w: 'สั่งล้างสถิติ', lv: 1, at: 'clear'}
];
const fullUrl = i => { let p = TREE[i].u, lv = TREE[i].lv; for (let k = i - 1; k >= 0 && lv > 0; k--) if (TREE[k].lv < lv) { p = TREE[k].u + p; lv = TREE[k].lv; } return p; };

/* ---------- state ---------- */
let srv = 'linux', ip = '10.0.0.5', node = 4, cur = 0;
const S3 = {tx: '8928571380', rx: '8928571140', col: 'Tx Frames', conv: true};
const LB = {gen: true, force: false, friend: true, fin: true, crash: false, wait: true, rel: true, res: null};

/* ---------- LAN packets between PC, API server and chassis ---------- */
let MX = 0, MY = 0;
const UP = () => [[668, 250], [652, 250], [652, 60], [562, 60]], DOWN = () => [[398, 60], [MX + 22, 60], [MX + 22, MY - 14], [MX, MY]];
function pk(api, id, t, c) { const g = api.q('#' + id); g.querySelector('text').textContent = t; g.setAttribute('class', 'x8-pk ' + (c || '')); const w = Math.min(190, t.length * 7.4 + 14); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
async function send(api, t, c, back, id = 'x8-pk0') {
  const g = pk(api, id, t, c);
  const a = back ? rev(DOWN()) : UP(), b = back ? rev(UP()) : DOWN();
  srvBlink(api, 0); await api.along(g, a, 1100, true); srvBlink(api, 1); await api.sleep(250); srvBlink(api, 0); await api.along(g, b, 1100, true); g.style.opacity = 0;
}
function srvBlink(api, v) { api.qa('.x8-sled').forEach(e => e.classList.toggle('on', !!v)); }
async function chatter(api, msgs) { let i = 0; do { const [t, c, back] = msgs[i % msgs.length]; i++; await send(api, t, c, back); } while (talking()); }

/* ---------- screen: code listing ---------- */
function scrCode(api, hi = [-1, -1], out = []) {
  const n = 12, first = Math.max(0, Math.min(CODE.length - n, (hi[0] < 0 ? 0 : hi[0]) - 3));
  let s = '';
  for (let i = first; i < first + n; i++) {
    const y = 18 + (i - first) * 18.5, on = i >= hi[0] && i <= hi[1];
    if (on) s += `<rect class="x8-cl" x="4" y="${y - 13}" width="${SW - 8}" height="18"/>`;
    const t = CODE[i].length > 47 ? CODE[i].slice(0, 46) + '…' : CODE[i];
    s += `<text class="x8-ln" x="24" y="${y}" text-anchor="end">${i + 1}</text><text class="x8-code ${on ? 'on' : ''}" x="30" y="${y}">${TDX.api.esc(t)}</text>`;
  }
  s += `<rect class="x8-term" x="0" y="${18 + n * 18.5 - 10}" width="${SW}" height="${276 - (18 + n * 18.5 - 10)}"/>`;
  out.slice(-2).forEach((o, i) => { s += tx(10, 18 + n * 18.5 + 8 + i * 17, o.t, (o.c || 'w') + ' s'); });
  scr(api, s, 'test_traffic.py  ·  Python');
}
let OUT = [];

/* ---------- bench state for the 11 steps ---------- */
function bench(api, k) {
  const linked = k >= 4 && k < 10, mapped = k >= 1 && k < 10;
  cabShow(api, ['g0', 'g1'], linked ? ['g0', 'g1'] : []); void mapped;
  leds(api, linked ? [0, 1] : [], linked ? [0, 1] : []);
  FL = k === 7 ? [flow(via(0, 0, 1, 1), 4, {px: 170})] : k === 8 ? [flow(rev(cab(1, 1)), 2, {px: 120})] : [];
}
async function walk(api, from = 0) {
  let k = from;
  do {
    cur = k; const s = SEQ[k]; bench(api, k); cardSeq(api);
    OUT = k === 9 ? [{t: "8928571380 8928571380 lost = 0", c: 'w'}] : k === 10 ? [{t: 'ปล่อยพอร์ต 1/1 และ 1/2 แล้ว', c: 'g'}] : [];
    scrCode(api, s.l, OUT);
    chipP(api, k === 7 ? ASIC : gpc(1), 20, -54, `${k + 1}. ${s.n}`);
    const msg = [['session', ''], ['Map', ''], ['สร้าง traffic', ''], ['Generate', ''], ['Connect', ''], ['Apply', 'y'], ['ClearStats', 'y'], ['Start', 'r'], ['Stop', 'r'], ['อ่าน stats', 'g', true], ['Release', '']][k];
    await send(api, msg[0], msg[1], msg[2]);
    await api.sleep(900);
    k = (k + 1) % SEQ.length;
  } while (talking());
}

/* ---------- cards ---------- */
function cardRest(api) {
  const port = srv === 'linux' ? 443 : 11009;
  api.cardA('ต่อ API server', 'เลือกชนิดของ API server', `<div class="defs">${btns('v', ['linux', 'windows'], srv, v => v === 'linux' ? 'API server บน Linux' : 'IxNetwork บน Windows')}</div>
   <label class="x8-sl">IP ของ API server (ตัวอย่าง) <input id="x8-ip" value="${TDX.api.esc(ip)}" autocomplete="off" inputmode="decimal"></label>
   <pre class="x8-pre">session = SessionAssistant(
    IpAddress='${TDX.api.esc(ip)}', RestPort=${port},
    UserName='tdev', Password=os.environ['IXN_PASS'],
    ClearConfig=True)</pre>
   <p class="defnote">${srv === 'linux' ? `API server บน Linux ใช้ https พอร์ต 443 ถ้าใช้ REST ตรง ๆ ให้ login ที่ <code>https://${TDX.api.esc(ip)}/api/v1/auth/session</code> เพื่อรับ API key` : 'IxNetwork บน Windows ใช้พอร์ต 11009'}<br>รหัสผ่านอ่านจาก environment variable ไม่เขียนลงในโค้ด</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { srv = b.dataset.v; cardRest(api); srvLabel(api); } };
  api.A.oninput = e => { if (e.target.id !== 'x8-ip') return; ip = e.target.value.replace(/[^\d.]/g, '').slice(0, 15); const pos = e.target.selectionStart; cardRest(api); const el = document.getElementById('x8-ip'); el.focus(); el.setSelectionRange(pos, pos); };
}
function srvLabel(api) { api.q('#x8-srvt').textContent = srv === 'linux' ? 'API server (Linux) :443' : 'IxNetwork (Windows) :11009'; }
function cardTree(api) {
  const t = TREE[node], u = fullUrl(node);
  api.cardA('ทุกอย่างคือ object ที่มี URL', 'กดเลือก object', `<div class="x8-tree">${TREE.map((n, i) => `<button data-n="${i}" aria-pressed="${i === node}" style="padding-left:${10 + n.lv * 16}px">${TDX.api.esc(n.u)}</button>`).join('')}</div>
   <pre class="x8-pre">${t.m} https://${TDX.api.esc(ip)}${TDX.api.esc(u)}
x-api-key: &lt;API key จาก login&gt;</pre>
   <p class="defnote"><b>${t.m}</b> ${t.m === 'GET' ? 'อ่านค่า' : t.m === 'PATCH' ? 'แก้ค่า' : 'สั่งให้ทำ'}: ${TDX.api.esc(t.w)} (ใช้ REST ตรง ๆ ต้องแนบ header <code>x-api-key</code> ทุกคำสั่ง ถ้าใช้ ixnetwork_restpy ไลบรารีจัดการให้)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; node = +b.dataset.n; cardTree(api); scrTree(api); fire(treeAct(api)); };
}
function scrTree(api) {
  let s = '';
  TREE.forEach((n, i) => { const y = 22 + i * 26; if (n.lv) s += `<polyline class="x8-tl" points="${4 + n.lv * 16},${y - 16} ${4 + n.lv * 16},${y - 5} ${12 + n.lv * 16},${y - 5}"/>`; s += tx(14 + n.lv * 16, y, n.u.length > 34 ? n.u.slice(0, 33) + '…' : n.u, (i === node ? 'y' : n.m === 'POST' ? 'r' : 'w') + ' s'); });
  s += tx(14, 238, `${TREE[node].m} = ${TREE[node].m === 'GET' ? 'อ่าน' : TREE[node].m === 'PATCH' ? 'แก้' : 'สั่งให้ทำ'}`, 'g') + tx(14, 262, 'header: x-api-key', 'm');
  scr(api, s, 'IxNetwork REST: URL ของ object');
}
async function treeAct(api) {
  const t = TREE[node];
  hl(api, t.at === 'port' ? ['x8-hp0'] : t.at === 'stats' ? ['x8-hscr'] : t.at === 'fire' ? ['x8-hsw'] : []);
  if (t.at === 'fire') FL = [flow(via(0, 0, 1, 1), 3, {px: 160})];
  await send(api, t.m, t.m === 'POST' ? 'r' : t.m === 'PATCH' ? 'y' : '', t.m === 'GET' && t.at === 'stats', 'x8-pk1');
}
function cardSeq(api) {
  api.cardA('ลำดับของสคริปต์ 11 ขั้น', 'กดขั้นไหนก็ได้เพื่อดูโค้ด', `<div class="x8-seq">${SEQ.map((s, i) => `<button data-q="${i}" aria-pressed="${i === cur}"><i>${i + 1}</i>${s.n}</button>`).join('')}</div>
   <pre class="x8-pre">${CODE.slice(SEQ[cur].l[0], SEQ[cur].l[1] + 1).map(l => TDX.api.esc(l)).join('\n')}</pre>
   <p class="defnote">${TDX.api.esc(SEQ[cur].w)}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; cur = +b.dataset.q; cardSeq(api); scrCode(api, SEQ[cur].l); bench(api, cur); };
}
function py3() {
  const col = S3.col.trim(), out = [`>>> r['Tx Frames']`, `'${S3.tx}'`];
  if (col !== 'Tx Frames') return {out: [`>>> r['${col}']`], err: `หาคอลัมน์ '${col}' ไม่เจอ ชื่อต้องตรงกับหน้าจอทุกตัวอักษร ดูรายชื่อจริงจาก ColumnHeaders`, lost: null};
  if (!/^\d+$/.test(S3.tx) || !/^\d+$/.test(S3.rx)) return {out, err: 'ค่าในตัวอย่างนี้ต้องเป็นตัวเลขล้วน', lost: null};
  if (!S3.conv) return {out: [...out, ">>> r['Tx Frames'] - r['Rx Frames']"], err: "TypeError: unsupported operand type(s) for -: 'str' and 'str'", lost: null};
  const lost = Number(BigInt(S3.tx) - BigInt(S3.rx));
  const o = [...out, ">>> lost = int(r['Tx Frames']) - int(r['Rx Frames'])", `>>> print(..., 'lost =', lost)`, `${S3.tx} ${S3.rx} lost = ${lost}`];
  return {out: o, err: lost !== 0 ? `AssertionError: FAIL: lost ${lost} frames` : '', lost};
}
function cardStr(api) {
  const r = py3();
  api.cardA('ค่าสถิติเป็นข้อความ', 'แก้ค่าแล้วดูผลที่ Python ตอบ', `<div class="x8-form">
   <label>r['Tx Frames']<input id="x8-tx" value="${TDX.api.esc(S3.tx)}" inputmode="numeric" autocomplete="off"></label>
   <label>r['Rx Frames']<input id="x8-rx" value="${TDX.api.esc(S3.rx)}" inputmode="numeric" autocomplete="off"></label>
   <label class="w">ชื่อคอลัมน์ที่โค้ดอ่าน<input id="x8-col" value="${TDX.api.esc(S3.col)}" autocomplete="off"></label></div>
   <div class="defs" style="padding-top:4px"><button id="x8-conv" aria-pressed="${S3.conv}">${S3.conv ? 'แปลงด้วย int() ก่อนลบ' : 'ลบข้อความตรง ๆ ไม่แปลง'}</button></div>
   <pre class="x8-pre">${r.out.map(l => TDX.api.esc(l)).join('\n')}${r.err ? `\n<b class="x8-err">${TDX.api.esc(r.err)}</b>` : ''}</pre>
   <p class="defnote">${r.lost === 0 ? api.res('assert ผ่าน ไม่มีเฟรมหาย', 'ok') : r.lost ? api.res(`assert ไม่ผ่าน หาย ${r.lost.toLocaleString('en-US')} เฟรม`, 'bad') : api.res('สคริปต์หยุดก่อนเทียบผล', 'bad')} ค่าเริ่มต้นเป็นตัวอย่าง</p>`);
  api.A.oninput = e => { const id = e.target.id; if (!['x8-tx', 'x8-rx', 'x8-col'].includes(id)) return; S3[{'x8-tx': 'tx', 'x8-rx': 'rx', 'x8-col': 'col'}[id]] = e.target.value; const pos = e.target.selectionStart; cardStr(api); scrRows(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { if (e.target.closest('#x8-conv')) { S3.conv = !S3.conv; cardStr(api); scrRows(api); } };
}
function scrRows(api) {
  const r = py3();
  let s = tx(14, 22, "StatViewAssistant('Traffic Item Statistics')", 'm s') + tx(14, 44, '.Rows ทุกช่องเป็นข้อความ (str)', 'm s');
  s += tx(14, 76, "r['Tx Frames'] =", 'w s') + tx(R, 76, `'${S3.tx}'`, 'y s', 'end') + tx(14, 98, "r['Rx Frames'] =", 'w s') + tx(R, 98, `'${S3.rx}'`, 'y s', 'end');
  s += tx(14, 132, S3.conv ? 'int(...) - int(...)' : "'...' - '...'", (S3.conv ? 'g' : 'r') + ' s');
  r.out.slice(-1).forEach(l => { s += tx(14, 164, l.length > 48 ? l.slice(0, 47) + '…' : l, 'w s'); });
  if (r.err) { const e = r.err.length > 46 ? [r.err.slice(0, 46), r.err.slice(46)] : [r.err]; e.forEach((l, i) => { s += tx(14, 196 + i * 18, l, 'r s'); }); }
  else s += tx(14, 196, 'assert lost == 0 ผ่าน', 'g s');
  scr(api, s, 'Python: อ่านหน้าสถิติ');
}
const CARDS = [cardRest, cardTree, cardSeq, cardStr];

/* ---------- cues ---------- */
const CUES = [
  [a => { hl(a, ['x8-hscr']); chipS(a, 'สคริปต์ Python สั่งเครื่องยิงแทนการกดใน GUI'); scrCode(a, [0, 1]); },
   a => { hl(a, ['x8-hsrv']); chipS(a, 'REST: HTTP + JSON'); fire(send(a, '{JSON}', 'y', false, 'x8-pk1')); },
   a => { hl(a, ['x8-hsrv']); scrCode(a, [1, 1]); chipS(a, 'pip install --upgrade ixnetwork-restpy'); },
   a => { hl(a, ['x8-hsrv']); scrCode(a, [2, 5]); srv = 'linux'; cardRest(a); srvLabel(a); chipS(a, 'Linux: https พอร์ต 443'); },
   a => { srv = 'windows'; cardRest(a); srvLabel(a); chipS(a, 'Windows: พอร์ต 11009', 'may'); },
   a => { srv = 'linux'; cardRest(a); srvLabel(a); hl(a, ['x8-hsrv', 'x8-hg']); chipS(a, 'สคริปต์ → API server → chassis → พอร์ต'); },
   a => { hl(a, ['x8-hscr']); scrCode(a, [4, 4]); chipS(a, "Password=os.environ['IXN_PASS']", 'may'); },
   a => { hl(a, []); chipS(a, 'VIAVI TestCenter: Tcl, Python, HLTAPI · OTG ใช้ได้หลายยี่ห้อ'); }],
  [a => { hl(a, ['x8-hscr']); node = 0; cardTree(a); scrTree(a); chipS(a, 'ทุกอย่างคือ object มี URL ของตัวเอง'); },
   a => { node = 1; cardTree(a); scrTree(a); fire(treeAct(a)); chipS(a, 'GET /vport/1 อ่านค่าพอร์ต'); },
   a => { node = 4; cardTree(a); scrTree(a); fire(treeAct(a)); chipS(a, 'PATCH configElement แก้ขนาดเฟรม', 'may'); },
   a => { node = 5; cardTree(a); scrTree(a); fire(treeAct(a)); chipS(a, 'POST operations: สั่งเริ่มยิง', 'bad'); },
   a => { node = 7; cardTree(a); scrTree(a); fire(treeAct(a)); chipS(a, 'POST operations/clearstats ล้างสถิติ', 'bad'); },
   a => { node = 6; cardTree(a); scrTree(a); fire(treeAct(a)); chipS(a, 'GET statistics/view อ่านหน้าสถิติ'); },
   a => { hl(a, ['x8-hsrv']); chipS(a, 'login /api/v1/auth/session ได้ API key แนบ x-api-key'); fire(send(a, 'login', 'y', false, 'x8-pk1')); },
   a => { hl(a, ['x8-hscr']); chipS(a, 'ixnetwork_restpy ห่อ REST ให้ เรียกเป็นเมธอด'); }],
  [a => { hl(a, ['x8-hscr']); chipS(a, 'ลำดับ 11 ขั้นจากบนลงล่าง'); },
   a => { hl(a, ['x8-hp0', 'x8-hp1']); chipS(a, 'Map: vport คู่กับพอร์ตจริง'); },
   a => { hl(a, ['x8-hg']); chipS(a, 'แก้ค่าแล้วต้อง Generate และ Apply ทุกครั้ง', 'may'); },
   a => { hl(a, ['x8-hp1']); chipS(a, 'ForceOwnership=False ไม่แย่งพอร์ตเพื่อน', 'may'); },
   a => { hl(a, ['x8-hsw']); chipS(a, 'ClearStats แล้ว Start'); },
   a => { hl(a, ['x8-hscr']); chipS(a, 'Stop อยู่ใน finally: พังกลางทางก็ยังหยุดยิง', 'bad'); },
   a => { hl(a, ['x8-hsw']); chipS(a, 'รอ 2 วินาที ก่อนอ่านผล'); },
   a => { hl(a, ['x8-hp0', 'x8-hp1']); chipS(a, 'ReleasePort ปล่อยพอร์ตให้คนถัดไป'); }],
  [a => { hl(a, ['x8-hscr']); S3.col = 'Tx Frames'; S3.conv = true; cardStr(a); scrRows(a); chipS(a, 'StatViewAssistant คืนแถวของหน้าสถิติ'); fire(send(a, 'Rows', 'g', true, 'x8-pk1')); },
   a => { chipS(a, "อ่านทีละช่อง r['Tx Frames']"); fire(flashScr(a, [76, 98])); },
   a => { S3.conv = false; cardStr(a); scrRows(a); chipS(a, "'str' - 'str' = TypeError", 'bad'); fire(flashScr(a, [132, 196])); },
   a => { S3.conv = true; cardStr(a); scrRows(a); chipS(a, 'int() ก่อนลบ: lost = 240 (ตัวอย่าง)'); fire(flashScr(a, [164])); },
   a => { S3.col = 'Tx frames'; cardStr(a); scrRows(a); chipS(a, 'ชื่อคอลัมน์ต้องตรงทุกตัวอักษร ดู ColumnHeaders', 'may'); },
   a => { S3.col = 'Tx Frames'; cardStr(a); scrRows(a); chipS(a, 'assert ไม่ผ่าน = ตัดสิน FAIL', 'bad'); },
   a => { hl(a, ['x8-hsw']); fire(early(a)); chipS(a, 'อ่านทันทีไม่รอ 2 วินาที: เห็นหายทั้งที่ยังมาไม่ถึง', 'may'); },
   a => { hl(a, ['x8-hsrv']); chipS(a, 'ปล่อยพอร์ต และลบ session: session.Session.remove()'); fire(send(a, 'remove', '', false, 'x8-pk1')); }]
];
async function flashScr(api, ys) {
  const r = api.q('#x8-flash'); if (!r) return;
  for (const y of ys) { r.setAttribute('y', SY + y - 15); await api.tween(700, (e, k) => r.style.opacity = (Math.sin(k * Math.PI) * .6).toFixed(2)); }
  r.style.opacity = 0;
}
async function early(api) { FL = [flow(via(0, 0, 1, 1), 4, {px: 170})]; await api.sleep(1800); FL = [flow([ASIC, ...rev(cab(1, 1))], 2, {px: 120, c: 'r'})]; }

/* ---------- lab: run the script with mistakes ---------- */
function labOutcome() {
  const used = LB.gen ? 64 : 1518, r = fps(100, used), txN = r * 60, fly = LB.wait ? 0 : Math.round(r * LAT * 1e-9);
  if (LB.force && LB.friend) return {k: 'force', cls: 'bad', h: 'แย่งพอร์ตที่เพื่อนใช้อยู่', p: 'ForceOwnership=True ยึดพอร์ต 1/2 ทั้งที่เพื่อนกำลังทดสอบอยู่ งานของเพื่อนจึงพังกลางทาง', stop: 4};
  if (!LB.force && LB.friend) return {k: 'wait', cls: 'may', h: 'ไม่แย่งพอร์ต สคริปต์ไปต่อไม่ได้', p: 'ForceOwnership=False จึงไม่ยึดพอร์ต 1/2 ที่เพื่อนจองอยู่ ต้องคุยกับเจ้าของพอร์ตก่อน วิธีจองพอร์ตในไลน์ให้ถามพี่ที่หน้างาน', stop: 4};
  if (LB.crash && !LB.fin) return {k: 'hang', cls: 'bad', h: 'สคริปต์พัง แต่ traffic ยังยิงค้าง', p: 'ไม่มี finally คำสั่งหยุดยิงจึงไม่ได้ทำงาน เครื่องยิงยังส่งเฟรมเต็มสายต่อไปเรื่อย ๆ จนกว่าจะมีคนไปกดหยุด', stop: 7};
  if (LB.crash) return {k: 'crash', cls: 'may', h: 'สคริปต์พัง แต่หยุดยิงได้', p: 'StopStatelessTrafficBlocking อยู่ใน finally จึงทำงานแม้สคริปต์พังกลางทาง เครื่องยิงไม่ค้าง แก้สาเหตุแล้วรันใหม่', stop: 8};
  const rx = txN - fly, lost = txN - rx;
  return {k: 'run', used, r, tx: txN, rx, lost, fly, cls: lost ? 'bad' : LB.gen ? 'ok' : 'may',
    h: lost ? `assert ไม่ผ่าน lost = ${fmt(lost)}` : LB.gen ? 'ผ่าน lost = 0' : 'ผ่าน แต่ยิงค่าเก่า',
    p: lost ? `อ่านสถิติทันทีที่หยุด เฟรม ${fmt(fly)} เฟรมยังวิ่งอยู่ในสวิตช์ (${fmt(r)} เฟรม/วินาที × ${LAT} ns) จึงดูเหมือนหายทั้งที่ยังมาไม่ถึง` : LB.gen ? 'ทำครบตามลำดับ ตัวเลขเชื่อถือได้' : `ลืม Generate กับ Apply ฮาร์ดแวร์จึงยังยิงเฟรม 1518 ไบต์ของงานเก่า ส่งไปแค่ ${fmt(txN)} เฟรม แทนที่จะเป็น ${fmt(fps(100, 64) * 60)} เฟรมของเฟรม 64 ไบต์`, stop: 99};
}
function labCode() {
  const L = CODE.slice();
  if (!LB.gen) { L[18] = '# ti.Generate()   <- ลืม'; L[20] = '# ixn.Traffic.Apply()   <- ลืม'; }
  if (LB.force) L[19] = 'port_map.Connect(ForceOwnership=True)';
  if (!LB.fin) { L[22] = '# (ไม่มี try)'; L[25] = '# (ไม่มี finally)'; }
  if (!LB.wait) L[27] = '# time.sleep(2)   <- ไม่รอ';
  if (!LB.rel) { L[32] = '# ไม่ปล่อยพอร์ต'; L[33] = ''; }
  return L;
}
function labCard(api) {
  const tg = (id, on, a, b) => `<button data-t="${id}" aria-pressed="${on}">${on ? a : b}</button>`;
  api.cardA('รันสคริปต์ยิง 64 ไบต์ 60 วินาที', 'งานเก่าบนเครื่องยิงตั้งเฟรมไว้ 1518 ไบต์', `<div class="defs x8-tg">
   ${tg('gen', LB.gen, 'Generate และ Apply หลังแก้ค่า', 'ลืม Generate และ Apply')}
   ${tg('force', !LB.force, 'ForceOwnership=False', 'ForceOwnership=True')}
   ${tg('friend', LB.friend, 'เพื่อนจองพอร์ต 1/2 อยู่', 'พอร์ตว่าง')}
   ${tg('fin', LB.fin, 'มี try / finally', 'ไม่มี finally')}
   ${tg('crash', LB.crash, 'สคริปต์พังกลางทาง', 'สคริปต์ไม่พัง')}
   ${tg('wait', LB.wait, 'รอ 2 วินาทีก่อนอ่าน', 'อ่านทันที')}
   ${tg('rel', LB.rel, 'ปล่อยพอร์ตตอนจบ', 'ไม่ปล่อยพอร์ต')}</div>
   <p class="defnote">กดปุ่มเพื่อสลับแต่ละข้อ แล้วกด <b>รันสคริปต์</b> โค้ดบนจอเปลี่ยนตามที่เลือก</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
    LB[t] = !LB[t]; LB.res = null; labCard(api); api.side(labSide(api)); friendTag(api); scrLab(api, -1);
  };
}
function friendTag(api) { api.q('#x8-friend').style.opacity = LB.friend ? 1 : 0; }
function scrLab(api, at, out = []) {
  const L = labCode(), save = CODE.slice();
  CODE.splice(0, CODE.length, ...L); scrCode(api, at < 0 ? [-1, -1] : SEQ[at].l, out); CODE.splice(0, CODE.length, ...save);
}
function labSide(api) {
  const o = LB.res;
  if (!o) return `<div class="blk stepc"><h3><i>1</i>รันสคริปต์แบบที่ไลน์ใช้</h3><p>สลับแต่ละข้อในการ์ด แล้วกด <b>รันสคริปต์</b> ดูว่าข้อที่พลาดทำให้เกิดอะไร ค่าเริ่มต้นคือเพื่อนจองพอร์ต 1/2 อยู่ ลองเปลี่ยนเป็นพอร์ตว่างก่อน</p></div>`;
  const notes = [];
  if (!LB.rel && o.k !== 'force' && o.k !== 'wait') notes.push('ไม่ปล่อยพอร์ต คนถัดไปจึงใช้พอร์ต 1/1 และ 1/2 ไม่ได้ และบน API server ของ Linux ควรลบ session ด้วย <code>session.Session.remove()</code>');
  return `<div class="blk stepc"><h3><i>${o.cls === 'ok' ? '✓' : '!'}</i>${o.h}</h3><p>${o.p}</p></div>
   ${o.k === 'run' ? `<div class="blk"><div class="kv"><div>ขนาดเฟรมที่ยิงจริง</div><div>${o.used} ไบต์</div><div>Tx Frames</div><div>${fmt(o.tx)}</div><div>Rx Frames</div><div>${fmt(o.rx)}</div><div>lost</div><div>${o.lost ? `<b class="x8-hot">${fmt(o.lost)}</b>` : '0'}</div></div></div>` : ''}
   ${notes.length ? `<div class="blk miss"><h4>ยังมีเรื่องค้าง</h4><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-8',
  title: 'คุมเครื่องยิง traffic ด้วยสคริปต์',
  sub: 'ในไลน์ไม่มีใครนั่งกด GUI ทีละเครื่อง สคริปต์ต้องสั่งยิง อ่านผล และตัดสินเองทุกบอร์ด **ถ้าลำดับในสคริปต์ผิด ผลที่ได้จะผิดทุกบอร์ด**',
  cap: 'PC รันสคริปต์ Python ส่งคำสั่งผ่าน API server ไปที่เครื่องยิง IP และชื่อเป็นตัวอย่าง',
  alt: 'PC ที่รันสคริปต์ API server เครื่องยิง traffic และสวิตช์',
  view: [1040, 470],
  css: `

#scene .x8-gen.ft{fill:light-dark(#e4e7ea,#5c636c)}#scene .x8-gen.fl{fill:light-dark(#c9ced3,#4b5159)}#scene .x8-gen.fr{fill:light-dark(#b3b9c0,#3e434a)}#scene .x8-gen{stroke:#5d646b}
#scene .x8-face{fill:#2b2f34;stroke:#15181b;stroke-width:1}
#scene .x8-sw.ft{fill:light-dark(#3a3f45,#454b53)}#scene .x8-sw.fl{fill:light-dark(#2c3035,#383d44)}#scene .x8-sw.fr{fill:light-dark(#23262a,#2e3238)}#scene .x8-sw{stroke:#15181b}
#scene .x8-cage{fill:#b9bfc6;stroke:#5c6167;stroke-width:1}#scene .x8-sock{fill:#101214;stroke:#5c6167;stroke-width:.8}
#scene .x8-led{fill:#2c3a2f;stroke:#111;stroke-width:.6}#scene .x8-led.on{fill:#37d067}#scene .x8-led.on.dim{fill:#1f7a3c}
#scene .x8-lcd{fill:#16324f;stroke:#0b1520;stroke-width:1}
#scene .x8-lcdt{font:600 10px var(--mono);fill:#bfe0ff}
#scene .x8-asic{fill:#1c1d20;stroke:#7d848c;stroke-width:1}
#scene .x8-atx{font:600 12px var(--mono);fill:#e8ecef}
#scene .x8-hs{stroke:#7d848c;stroke-width:1.2}
#scene .x8-cab{fill:none;stroke:#17191c;stroke-width:4.2;stroke-linejoin:round;stroke-linecap:round}
#scene .x8-cab.lit{stroke:var(--y)}
#scene .x8-plug{stroke:#c9ced6;stroke-width:7;stroke-linecap:butt}
#scene .x8-tab{stroke:#33c26b;stroke-width:5;stroke-linecap:butt}
#scene .x8-lan{fill:none;stroke:#2e6fd8;stroke-width:2.5;stroke-dasharray:6 4}
#scene .x8-pl{font:600 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:3px}
#scene .x8-pw{font:600 9.5px var(--mono);fill:#e8ecef}
#scene .x8-nm{font:600 14px var(--sans);fill:var(--ink)}
#scene .x8-sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x8-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x8-hl.on{opacity:1}
#scene .x8-vl{fill:none;stroke:#2e6fd8;stroke-width:1.6;stroke-dasharray:5 3;transition:opacity .3s}
#scene .x8-vl.bad{stroke:var(--r)}#scene .x8-vl.pulse{stroke-width:4}
#scene .x8-vlt{font:600 10.5px var(--mono);fill:#8fb8ff}
#scene .x8-fr{transition:opacity .2s}
#scene .x8-fr rect{stroke:#3a2900;stroke-width:.6}
#scene .x8-fr .x8-p{fill:#9aa1a8}#scene .x8-fr .x8-b{fill:var(--y)}#scene .x8-fr .x8-c{fill:#d23a3a}
#scene .x8-fr.g .x8-b{fill:#37b864}#scene .x8-fr.b .x8-b{fill:#5b8def}#scene .x8-fr.v .x8-b{fill:#a070e0}#scene .x8-fr.w .x8-b{transform:scaleX(1.9)}
#scene .x8-fr.r .x8-b{fill:#f08a3c}#scene .x8-fr.bad .x8-b{fill:var(--r)}
#scene .x8-bez{fill:#1b1e22;stroke:#0c0d0f;stroke-width:1.5}
#scene .x8-scrbg{fill:#0e1620}#scene .x8-tbar{fill:#23303d}
#scene .x8-ttl{font:600 12px var(--sans);fill:#cfe0ff}
#scene .x8-st{font:500 13px var(--mono);fill:#9fb3c8}
#scene .x8-st.w{fill:#e8ecef}#scene .x8-st.y{fill:#f4c64e;font-weight:700}#scene .x8-st.g{fill:#7ee0a0}#scene .x8-st.m{fill:#9fb3c8;font-family:var(--sans)}
#scene .x8-st.k{fill:#20262b;font-weight:700}
#scene .x8-st.big{font:700 22px var(--mono);fill:#f4c64e}#scene .x8-st.huge{font:700 30px var(--mono);fill:#f4c64e}
#scene .x8-sl{stroke:#2f3d4b;stroke-width:1}
#scene .x8-wpre{fill:#9aa1a8}#scene .x8-wbd{fill:#f4c64e}#scene .x8-wfcs{fill:#d23a3a}#scene .x8-wifg{fill:none;stroke:#8a96a3;stroke-dasharray:3 3}
#scene #x8-flash{fill:#f4c64e;opacity:0}
#scene .x8-stand{fill:#2a2e33}
.x8-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px 10px;font-size:14px}
.x8-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x8-big{font:600 28px/1.2 var(--mono);padding:4px 16px 6px;color:var(--blue)}
.x8-big small{font:500 14px var(--sans);color:var(--ink2)}
.x8-bar{display:flex;margin:4px 16px 8px;height:34px;font:600 12px var(--mono)}
.x8-bar span{display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;border:1px solid var(--line);min-width:18px}
.x8-bar .pre{background:#c9ced3;color:#222}.x8-bar .bd{background:#ffe9a8;color:#5a4300}.x8-bar .fcs{background:#d23a3a;color:#fff}.x8-bar .ifg{background:transparent;color:var(--ink2);border-style:dashed}
.x8-kv{padding:0 16px 8px}
.x8-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 6px}
.x8-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x8-form select{height:40px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--sans);padding:0 8px}
.x8-n{font-family:var(--mono);text-align:right}
b.x8-hot{color:var(--r)}
.x8-tb th:last-child{text-align:right}
@media (max-width:560px){.x8-form{grid-template-columns:1fr}}

#scene .x8-st.s{font-size:11.5px}#scene .x8-st.r{fill:#ff8080;font-weight:700}
#scene .x8-ln{font:500 10px var(--mono);fill:#566a7e}
#scene .x8-code{font:500 10.5px var(--mono);fill:#b9c7d6;white-space:pre}#scene .x8-code.on{fill:#fff}
#scene .x8-cl{fill:#2a3b52}
#scene .x8-term{fill:#05090d}
#scene .x8-tl{fill:none;stroke:#566a7e;stroke-width:1.2}
#scene .x8-srv{fill:#2b2f34;stroke:#0c0d0f;stroke-width:1.2}#scene .x8-bay{fill:#3d434a;stroke:#1a1c1f;stroke-width:.8}
#scene .x8-sled{fill:#1f7a3c}#scene .x8-sled.on{fill:#7ee0a0}
#scene .x8-srvt{font:600 11.5px var(--mono);fill:var(--ink)}
#scene .x8-pk{transition:opacity .2s}#scene .x8-pk rect{fill:#e8f0ff;stroke:#2e6fd8;stroke-width:1.2}#scene .x8-pk text{font:600 11px var(--mono);fill:#16306b}
#scene .x8-pk.y rect{fill:#fff1cc;stroke:#c27a00}#scene .x8-pk.r rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x8-pk.r text{fill:#7a1d1d}#scene .x8-pk.g rect{fill:#e3f5ea;stroke:#1d9a57}
#scene .x8-frd rect{fill:#ffe1e1;stroke:#d23a3a}#scene .x8-frd text{font:600 11px var(--sans);fill:#7a1d1d}
#scene #x8-flash{fill:#f4c64e}
.x8-sl{display:flex;flex-direction:column;gap:4px;padding:4px 16px 8px;font-size:13px;color:var(--ink2)}
.x8-sl input,.x8-form input{height:42px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 15px var(--mono);padding:0 10px;min-width:0}
.x8-pre{margin:4px 16px 10px;padding:10px 12px;background:#20262b;color:#e8ecef;font:500 12.5px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all;max-height:220px;overflow:auto}
.x8-err{color:#ff8080}
.x8-tree{display:flex;flex-direction:column;gap:4px;padding:12px 16px 6px}
.x8-tree button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:36px;font:500 12.5px var(--mono);text-align:left;color:var(--ink);word-break:break-all}
.x8-tree button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}
.x8-seq{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px;padding:12px 16px 4px}
.x8-seq button{border:1px solid var(--line);background:var(--pan);padding:6px 8px;min-height:40px;font-size:13.5px;text-align:left;display:flex;gap:6px;align-items:center;color:var(--ink)}
.x8-seq button i{font:600 12px var(--mono);font-style:normal;color:var(--ink2)}
.x8-seq button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}.x8-seq button[aria-pressed=true] i{color:var(--onb)}
.x8-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 4px}
.x8-form label{display:flex;flex-direction:column;gap:4px;font:500 12.5px var(--mono);color:var(--ink2)}.x8-form .w{grid-column:1/-1}
b.x8-hot{color:var(--r)}
.x8-u{word-break:break-all}
.x8-tg button{flex:1 1 46%}
@media (max-width:560px){.x8-form{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'สคริปต์สั่งงานผ่าน REST API',
      say: ['ในไลน์ผลิต เราไม่ได้นั่งกดโปรแกรมทีละหน้าจอ แต่ให้สคริปต์ Python สั่งเครื่องยิง ตั้งงาน ยิง และอ่านผลเองทั้งหมด',
        'IxNetwork เปิดช่องให้สั่งงานผ่าน REST API คือส่งคำสั่งแบบ HTTP ที่มีข้อมูลเป็น JSON ดูกล่องคำสั่งที่วิ่งจาก PC ไปตามสาย LAN',
        'Keysight มีไลบรารีชื่อ ixnetwork_restpy ที่ห่อ REST ไว้ให้แล้ว เราจึงเรียกเป็นเมธอดของ Python ได้เลย ติดตั้งด้วยคำสั่ง pip install',
        'บรรทัดแรก ๆ ของสคริปต์คือต่อ session กับ API server ถ้า API server รันบน Linux จะใช้ https พอร์ต 443',
        'ถ้าเป็น IxNetwork ที่รันบน Windows จะใช้พอร์ต 11009 ต้องใส่พอร์ตให้ตรงกับเครื่องที่ใช้',
        'คำสั่งเดินทางจากสคริปต์ไปที่ API server ซึ่งเก็บงานและสถิติไว้ แล้ว API server จึงสั่ง chassis ให้ยิงที่พอร์ต',
        'ดูบรรทัดที่ใส่รหัสผ่าน สคริปต์อ่านรหัสจาก environment variable ไม่เขียนรหัสลงในโค้ด เพราะถ้าเขียนไว้แล้ว push ขึ้น git รหัสจะหลุดออกไป',
        'เครื่องยี่ห้ออื่นก็สั่งด้วยสคริปต์ได้ เช่น VIAVI TestCenter ใช้ได้ทั้ง Tcl และ Python และทั้งสองค่ายรองรับ OTG ซึ่งเป็น API กลางที่ใช้สคริปต์ชุดเดียวกับหลายยี่ห้อ'],
      p: 'IxNetwork เปิด **REST API** ให้สคริปต์ส่ง HTTP แบบ JSON ไปสร้างงาน สั่งยิง และอ่านสถิติ ไลบรารี `ixnetwork_restpy` ห่อ REST ไว้ให้เรียกเป็นเมธอด Python API server บน Linux ใช้ https พอร์ต **443** ส่วน IxNetwork บน Windows ใช้พอร์ต **11009**',
      photos: [{f: 'rj45_ports.jpg', t: 'พอร์ต RJ45 บนการ์ดของอุปกรณ์เครือข่าย สาย LAN ที่ PC ใช้สั่งงานเครื่องยิงเป็นสายแบบนี้ คำสั่งจากสคริปต์จึงไม่ได้วิ่งในพอร์ตทดสอบ'}],
      kv: [['ติดตั้ง', '`pip install --upgrade ixnetwork-restpy`'], ['API server บน Linux', 'https พอร์ต 443'], ['IxNetwork บน Windows', 'พอร์ต 11009'], ['ยี่ห้ออื่น', 'VIAVI TestCenter: Tcl, Python, HLTAPI และทั้งสองค่ายรองรับ OTG']],
      mis: ['เขียนรหัสผ่านหรือ API key ลงในโค้ดแล้ว **push ขึ้น git**'],
      q: {q: 'API server ของ IxNetwork ที่รันบน Linux ใช้พอร์ตอะไร', o: ['443', '11009', '22'], a: 0, w: 'API server บน Linux ใช้ https พอร์ต 443 ส่วน IxNetwork บน Windows ใช้พอร์ต 11009'}},
    {t: 'ทุกอย่างคือ object ที่มี URL',
      say: ['ใน REST ของ IxNetwork ทุกอย่างเป็น object และแต่ละ object มี URL ของตัวเอง เหมือนโฟลเดอร์ที่ซ้อนกันเป็นชั้น',
        'ดูรายการบนจอ เช่น vport หนึ่ง คือพอร์ตเสมือนที่จับคู่กับพอร์ตจริง ถ้าส่ง GET ไปที่ URL นี้ จะได้ค่าของพอร์ตกลับมา',
        'ถ้าจะแก้ค่า เช่นเปลี่ยนขนาดเฟรมของ stream ให้ส่ง PATCH ไปที่ configElement',
        'ถ้าจะสั่งให้เครื่องทำอะไร ให้ส่ง POST ไปที่ operations เช่น startstatelesstrafficblocking ซึ่งสั่งเริ่มยิง ดูเฟรมที่เริ่มวิ่งออกจากเครื่องยิง',
        'ส่วน operations ที่ชื่อ clearstats ใช้สั่งล้างสถิติให้เริ่มนับจากศูนย์',
        'หน้าสถิติก็เป็น object เช่นกัน อยู่ใต้ statistics view เราส่ง GET ไปอ่านตัวเลขกลับมา',
        'ถ้าเขียน REST ตรง ๆ ต้อง login ที่ api v1 auth session ก่อน เพื่อรับ API key แล้วแนบ header ชื่อ x-api-key ไปกับทุกคำสั่ง',
        'สรุปคือ GET ใช้อ่าน PATCH ใช้แก้ และ POST ไปที่ operations ใช้สั่งให้ทำ ส่วนไลบรารี ixnetwork_restpy จัดการเรื่องเหล่านี้ให้เรา'],
      p: 'ทุกอย่างใน IxNetwork REST เป็น object ที่มี URL ของตัวเอง **GET อ่าน PATCH แก้** และ **POST ไปที่ operations** เพื่อสั่งให้ทำ เช่นเริ่มยิงหรือล้างสถิติ ใช้ REST ตรง ๆ ต้อง login ที่ `/api/v1/auth/session` รับ API key แล้วแนบ header `x-api-key` ทุกคำสั่ง',
      kv: [['GET', 'อ่านค่าของ object'], ['PATCH', 'แก้ค่า เช่น `/configElement/1`'], ['POST operations', 'สั่งให้ทำ เช่น `startstatelesstrafficblocking`, `clearstats`'], ['สถิติ', '`/statistics/view/12`']],
      mis: ['ใช้ REST ตรง ๆ แล้วลืมแนบ header `x-api-key` ทำให้คำสั่งไม่ผ่าน'],
      q: {q: 'ถ้าจะสั่งเริ่มยิงผ่าน REST ตรง ๆ ใช้วิธีไหน', o: ['GET ไปที่ /traffic', 'POST ไปที่ operations/startstatelesstrafficblocking', 'PATCH ไปที่ /vport/1'], a: 1, w: 'การสั่งให้ทำใช้ POST ไปที่ operations ส่วน GET ใช้อ่านและ PATCH ใช้แก้ค่า'}},
    {t: 'ลำดับของสคริปต์ 11 ขั้น',
      say: ['สคริปต์ที่ดีทำตามลำดับเดิมทุกครั้ง หน้านี้มี 11 ขั้น ดูบรรทัดที่ถูกไฮไลต์บนจอ ซึ่งเลื่อนไปทีละขั้น',
        'เริ่มจากต่อ session กับ API server แล้วจับคู่พอร์ตด้วย Map คือบอกว่า vport ชื่อ Tx และ Rx เป็นพอร์ตจริงพอร์ตไหนของ chassis',
        'จากนั้นสร้าง Traffic Item ตั้งขนาดเฟรมกับอัตราส่ง แล้วเรียก Generate เพื่อสร้าง stream ถ้าแก้ค่าแล้วลืม Generate กับ Apply ฮาร์ดแวร์จะยังยิงค่าเก่า',
        'ขั้น Connect ยึดพอร์ตแล้วรอลิงก์ขึ้น ต้องใส่ ForceOwnership เป็น False เพื่อไม่แย่งพอร์ตที่เพื่อนกำลังใช้อยู่ ดูไฟลิงก์ที่ติดขึ้นที่พอร์ต',
        'Apply ส่ง config ลงฮาร์ดแวร์ แล้วล้างสถิติ จากนั้นเริ่มยิงและรอ 60 วินาที ดูเฟรมที่วิ่งผ่านสวิตช์',
        'คำสั่งหยุดยิงต้องอยู่ในส่วน finally ถ้าสคริปต์พังกลางทาง finally ก็ยังทำงาน เครื่องยิงจึงไม่ยิงค้าง',
        'หยุดแล้วรอ 2 วินาทีให้เฟรมที่ค้างในสวิตช์มาถึง แล้วจึงอ่านหน้าสถิติและตรวจว่าไม่มีเฟรมหาย',
        'ขั้นสุดท้ายคือปล่อยพอร์ตให้คนถัดไป ถ้าไม่ปล่อย คนอื่นจะใช้พอร์ตนั้นไม่ได้'],
      p: 'สคริปต์ทำตามลำดับ **ต่อ session, Map, สร้าง traffic, Generate, Connect, Apply, ล้างสถิติ, ยิง, หยุดแล้วรอ 2 วินาที, อ่านผล, ปล่อยพอร์ต** คำสั่งหยุดยิงต้องอยู่ใน `finally` จึงหยุดได้แม้สคริปต์พังกลางทาง',
      kv: [['`Connect(LinkUpTimeout=300)`', 'ยึดพอร์ตแล้วรอลิงก์ขึ้น ค่าเริ่มต้น 300 วินาที'], ['`Generate()` / `Apply()`', 'สร้าง stream แล้วส่งลงฮาร์ดแวร์'], ['`StartStatelessTrafficBlocking()`', 'เริ่มยิง รอจนเริ่มจริงค่อยกลับมา'], ['`CheckCondition()`', 'รอจนทุกแถวผ่านเงื่อนไข หรือหมดเวลา']],
      mis: ['แก้ค่าแล้วลืม `Generate()` กับ `Apply()` ฮาร์ดแวร์จึง **ยังยิงค่าเก่า**', 'ใส่ `ForceOwnership=True` ตามตัวอย่างในเว็บ พอร์ตที่เพื่อนใช้อยู่ **ถูกแย่งกลางทาง**', 'ไม่มี `finally` สคริปต์พังแล้ว traffic **ยังยิงค้าง**'],
      q: {q: 'ทำไมคำสั่งหยุดยิงต้องอยู่ใน finally', o: ['เพื่อให้ยิงเร็วขึ้น', 'เพื่อให้หยุดยิงได้แม้สคริปต์พังกลางทาง', 'เพื่อให้ไม่ต้องรอ 2 วินาที'], a: 1, w: 'finally ทำงานเสมอแม้เกิด error ระหว่างยิง เครื่องยิงจึงไม่ยิงค้าง'}},
    {t: 'ค่าสถิติเป็นข้อความ ต้องแปลงก่อนลบ',
      say: ['เมื่อยิงเสร็จ สคริปต์อ่านหน้าสถิติด้วย StatViewAssistant ซึ่งคืนทุกแถวของหน้าสถิติมาใน Rows',
        'แต่ละแถวอ่านทีละช่องด้วยชื่อคอลัมน์ เช่น r วงเล็บ Tx Frames ดูค่าบนจอ ตัวเลขอยู่ในเครื่องหมายคำพูด แปลว่าเป็นข้อความ ไม่ใช่ตัวเลข',
        'ถ้าเอาข้อความมาลบกันตรง ๆ Python จะหยุดทำงานและแจ้ง TypeError เพราะลบข้อความกับข้อความไม่ได้',
        'วิธีที่ถูกคือแปลงด้วย int ก่อน แล้วจึงลบ ในตัวอย่างนี้ได้ lost เท่ากับ 240',
        'ชื่อคอลัมน์ต้องตรงกับหน้าจอทุกตัวอักษร ตัวพิมพ์เล็กใหญ่ต่างกันนิดเดียวก็หาไม่เจอ ดูรายชื่อจริงได้จาก ColumnHeaders',
        'จากนั้นใช้ assert ว่า lost ต้องเป็นศูนย์ ถ้าไม่ใช่ สคริปต์จะตัดสินว่าไม่ผ่าน',
        'อย่าอ่านสถิติทันทีหลังหยุดยิง ต้องรอ 2 วินาทีก่อน ไม่อย่างนั้นจะเห็นเฟรมหายทั้งที่เฟรมยังวิ่งมาไม่ถึง',
        'เมื่อจบงาน ต้องปล่อยพอร์ต และถ้าใช้ API server บน Linux ให้ลบ session ด้วย ไม่อย่างนั้นงานจะค้างเต็มเครื่อง'],
      p: '`StatViewAssistant` คืนทุกแถวของหน้าสถิติใน `Rows` อ่านทีละช่องด้วยชื่อคอลัมน์ เช่น `r[\'Tx Frames\']` ค่าที่ได้เป็นข้อความ จึงต้อง **แปลงด้วย int() ก่อนลบ** และชื่อคอลัมน์ต้องตรงกับหน้าจอทุกตัวอักษร ดูรายชื่อจริงได้จาก `ColumnHeaders`',
      kv: [['`Rows`', 'ทุกแถวของหน้าสถิติ'], ['ค่าในแต่ละช่อง', 'เป็นข้อความ แปลงด้วย `int()` ก่อนเทียบ'], ['ชื่อคอลัมน์', 'ต้องตรงทุกตัวอักษร ดูจาก `ColumnHeaders`'], ['จบงานบน Linux', '`session.Session.remove()`']],
      mis: ['อ่านสถิติทันทีหลังหยุด ไม่รอ 2 วินาที จึง **เห็นเฟรมหายทั้งที่ยังมาไม่ถึง**', 'ไม่ปล่อยพอร์ต และไม่ลบ session บน API server ของ Linux งานจึงค้างเต็มเครื่อง'],
      q: {q: "r['Tx Frames'] - r['Rx Frames'] โดยไม่แปลงค่า จะเกิดอะไร", o: ['ได้จำนวนเฟรมที่หาย', 'Python แจ้ง TypeError เพราะลบข้อความกับข้อความไม่ได้', 'ได้ศูนย์เสมอ'], a: 1, w: 'ค่าในหน้าสถิติเป็นข้อความ ต้องแปลงด้วย int() ก่อนลบ'}}
  ],
  draw(api) {
    I = api.iso(25, 335, 180);
    const {box, fy, fx, text, P} = I;
    let s = I.grid(-10, 16, -2, 9);
    // traffic generator (appliance): light body, dark front panel, 4 QSFP-DD cages, status LCD, mgmt port on the side
    s += box(-8, 1, 0, 5, 4, 3, 'x8-gen') + fy(5, -7.9, -3.1, .2, 2.85, 'x8-face');
    for (let k = 0; k < 3; k++) s += fy(5, -7.5 + k * .35, -7.3 + k * .35, 2.35, 2.55, 'x8-led on" data-p="1');
    for (let i = 0; i < 4; i++) {
      const x = gx(i);
      s += fy(5, x, x + .95, .4, 1.3, 'x8-cage') + fy(5, x + .1, x + .85, .52, 1.18, 'x8-sock') + fy(5, x + .97, x + 1.12, .95, 1.25, 'x8-led" data-g="' + i);
      s += text(x + .48, 5, 1.42, gName(i), 'x8-pw', 2);
      s += `<polygon class="x8-hl" id="x8-hp${i}" points="${I.pts([[x - .12, 5, .25], [x + 1.07, 5, .25], [x + 1.07, 5, 1.45], [x - .12, 5, 1.45]])}"/>`;
    }
    s += fx(-3, 1.4, 2.1, .8, 1.4, 'x8-sock');
    s += `<polygon class="x8-hl" id="x8-hg" points="${I.pts([[-8.2, 5.1, -.05], [-2.8, 5.1, -.05], [-2.8, 5.1, 3.1], [-8.2, 5.1, 3.1]])}"/>`;
    s += text(-5.5, 1, 3, 'เครื่องยิง traffic', 'x8-nm', -40) + text(-5.5, 1, 3, 'chassis 1 การ์ด 1 พอร์ต 1 ถึง 4', 'x8-sb', -24);
    // switch under test
    s += box(0, 0, 0, 14, 5, 1.5, 'x8-sw');
    s += I.cbox(5.6, 1.1, 1.5, 2.8, 2.8, .18, '#1c1d20') + text(ASIC[0], ASIC[1], 1.7, 'ASIC', 'x8-atx', 4);
    for (let k = 0; k < 5; k++) s += I.line([5.8 + k * .6, 1.2, 1.69], [5.8 + k * .6, 3.8, 1.69], 'x8-hs');
    for (let j = 0; j < 8; j++) {
      const x = sx(j);
      s += fy(5, x, x + 1.35, .28, 1.16, 'x8-cage') + fy(5, x + .12, x + 1.23, .4, 1.04, 'x8-sock') + fy(5, x + 1.38, x + 1.55, .9, 1.1, 'x8-led" data-s="' + j);
      s += text(x + .68, 4.75, 1.5, String(j + 1), 'x8-pw', 4);
      s += `<polygon class="x8-hl" id="x8-hs${j}" points="${I.pts([[x - .12, 5, .14], [x + 1.47, 5, .14], [x + 1.47, 5, 1.3], [x - .12, 5, 1.3]])}"/>`;
    }
    [[0, 100], [2, 200], [4, 300], [6, 400]].forEach(([j, v]) => {
      s += `<g class="x8-vl" style="opacity:0"><polygon points="${I.pts([[sx(j) - .2, 5, .08], [sx(j + 1) + 1.55, 5, .08], [sx(j + 1) + 1.55, 5, 1.38], [sx(j) - .2, 5, 1.38]])}"/></g>`;
      s += `<g class="x8-vl" style="opacity:0">${text(sx(j) + 1.5, 3.9, 1.5, 'VLAN ' + v, 'x8-vlt', 4)}</g>`;
    });
    s += `<polygon class="x8-hl" id="x8-hsw" points="${I.pts([[-.2, 5.1, -.05], [14.2, 5.1, -.05], [14.2, 5.1, 1.7], [-.2, 5.1, 1.7]])}"/>`;
    s += text(11, 0, 1.5, 'สวิตช์ที่ทดสอบ', 'x8-nm', -24);
    // DAC cables: black twinax, silver plug and green pull tab at each end
    const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const [id, a] of Object.entries(CABS)) {
      const ends = [[a[0], a[1]], [a[a.length - 1], a[a.length - 2]]];
      s += `<g class="x8-cab" data-c="${id}"><polyline points="${I.pts(a)}"/>` + ends.map(([p, q]) => `<line class="x8-tab" ${xy(P, lerp(p, q, .2), lerp(p, q, .3))}/><line class="x8-plug" ${xy(P, p, lerp(p, q, .2))}/>`).join('') + '</g>';
    }
    // management LAN from the generator side port to the PC
    const [mx, my] = P(-3, 1.75, 1.1);
    s += `<polyline class="x8-lan" points="${mx.toFixed(1)},${my.toFixed(1)} ${(mx + 22).toFixed(1)},${(my - 14).toFixed(1)} ${(mx + 22).toFixed(1)},60 652,60 652,250 668,250"/>`;
    s += `<text class="x8-sb" x="${(mx + 60).toFixed(1)}" y="52">LAN สั่งงาน (management)</text>`;
    // PC monitor
    s += `<rect class="x8-bez" x="668" y="30" width="364" height="330" rx="8"/><rect class="x8-scrbg" x="${SX}" y="40" width="${SW}" height="310"/>`;
    s += `<rect class="x8-tbar" x="${SX}" y="40" width="${SW}" height="24"/><text class="x8-ttl" id="x8-ttl" x="${SX + 10}" y="57">IxNetwork</text>`;
    s += `<rect id="x8-flash" x="${SX + 4}" y="0" width="${SW - 8}" height="24" rx="3"/>`;
    s += `<g id="x8-scr" transform="translate(${SX},${SY})"></g>`;
    s += `<polygon class="x8-stand" points="825,360 875,360 885,396 815,396"/><rect class="x8-stand" x="780" y="396" width="140" height="10" rx="3"/>`;
    s += `<rect class="x8-hl" id="x8-hscr" x="664" y="26" width="372" height="338" rx="10"/>`;
    s += `<text class="x8-sb" x="850" y="426" text-anchor="middle">PC ที่เปิดโปรแกรมคุมเครื่องยิง</text>`;
    // API server on the management LAN, packets that carry REST calls, a "booked" tag on port 1/2
    MX = mx; MY = my;
    s = s.replace(/x="[\d.]+" y="52">LAN สั่งงาน \(management\)/, 'x="568" y="78">LAN สั่งงาน');
    s += `<rect class="x8-srv" x="420" y="36" width="140" height="44" rx="3"/>`;
    for (let k = 0; k < 3; k++) s += `<rect class="x8-bay" x="${428 + k * 30}" y="44" width="24" height="28" rx="1"/>`;
    s += `<rect class="x8-sled" x="522" y="46" width="6" height="4"/><rect class="x8-sled" x="534" y="46" width="6" height="4"/>`;
    s += `<text class="x8-srvt" id="x8-srvt" x="490" y="98" text-anchor="middle">API server (Linux) :443</text>`;
    s += `<rect class="x8-hl" id="x8-hsrv" x="414" y="30" width="152" height="56" rx="5"/>`;
    { const [fx2, fy2] = P(...gpc(1)); s += `<g class="x8-frd" id="x8-friend" style="opacity:0"><rect x="${(fx2 - 70).toFixed(1)}" y="${(fy2 + 30).toFixed(1)}" width="140" height="22" rx="3"/><text x="${fx2.toFixed(1)}" y="${(fy2 + 45).toFixed(1)}" text-anchor="middle">เพื่อนจองพอร์ต 1/2 อยู่</text></g>`; }
    for (const id of ['x8-pk0', 'x8-pk1']) s += `<g class="x8-pk" id="${id}" style="opacity:0"><rect x="-30" y="-11" width="60" height="22" rx="3"/><text x="0" y="4" text-anchor="middle">GET</text></g>`;
    for (let k = 0; k < 30; k++) s += `<g class="x8-fr" style="opacity:0"><rect class="x8-p" x="-16" y="-13" width="6" height="10"/><rect class="x8-b" x="-10" y="-13" width="19" height="10"/><rect class="x8-c" x="9" y="-13" width="4" height="10"/></g>`;
    return s;
  },
  before(api, k) {
    POOL = api.qa('.x8-fr'); stopFlows(api); T = 0; simT = 0;
    api.chip(null); hl(api, []); topoScene(api, 'pair'); cabShow(api, ['g0', 'g1']); leds(api, [0, 1], [0, 1]);
    api.qa('.x8-pk').forEach(e => e.style.opacity = 0); api.q('#x8-flash').style.opacity = 0; srvLabel(api); api.q('#x8-friend').style.opacity = 0;
    if (k === 0) scrCode(api, [0, 5]); else if (k === 1) scrTree(api); else if (k === 2) { cur = 0; bench(api, 0); FL = []; scrCode(api, SEQ[0].l); } else scrRows(api);
    api.cardB(['เส้นทางของคำสั่ง', 'คำสั่งที่ส่ง', 'เมธอดที่ใช้บ่อย', 'ตารางสถิติที่อ่านได้'][k], 'ตามหน้า 8', k === 2 ? `<div class="mes"><table><tbody>${[['SessionAssistant(...)', 'ต่อ API server'], ['PortMapAssistant().Map()', 'จับ vport คู่กับพอร์ตจริง'], ['Connect(LinkUpTimeout=300)', 'ยึดพอร์ต รอลิงก์ขึ้น'], ['TrafficItem.add()', 'สร้าง traffic item'], ['Generate() / Apply()', 'สร้าง stream แล้วส่งลงฮาร์ดแวร์'], ['StartStatelessTrafficBlocking()', 'เริ่มยิง'], ['StatViewAssistant(ชื่อหน้า)', 'อ่านหน้าสถิติ'], ['CheckCondition()', 'รอจนทุกแถวผ่านเงื่อนไข']].map(r => `<tr><td><code>${r[0]}</code></td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div>` : k === 3 ? `<div class="mes"><table><thead><tr><th>Tx Port</th><th>Tx Frames</th><th>Rx Frames</th></tr></thead><tbody><tr><td>1/1</td><td>'8928571380'</td><td>'8928571380'</td></tr><tr><td>1/2</td><td>'8928571380'</td><td>'8928571140'</td></tr></tbody></table></div><p class="defnote">ค่าตัวอย่าง ทุกช่องเป็นข้อความ</p>` : api.logTable(['ลำดับ', 'คำสั่ง'], 'กด PLAY เพื่อดูคำสั่งที่วิ่ง'));
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const ep = ++EP;
    const loop = k === 2 ? walk(api) : k === 0 ? chatter(api, [['POST session', 'y'], ['{JSON}', ''], ['สถิติ', 'g', true]]) : k === 1 ? chatter(api, [['GET', ''], ['PATCH', 'y'], ['POST', 'r'], ['GET stats', 'g', true]]) : chatter(api, [['GET stats', 'g', true], ['Rows', 'g', true]]);
    if (k !== 2) FL = [flow(via(0, 0, 1, 1), 3, {px: 150})];
    try { await Promise.all([ambient(api), loop, k < 2 ? logLoop(api, k) : null]); } finally { if (ep === EP) { stopFlows(api); api.chip(null); hl(api, []); api.qa('.x8-pk').forEach(e => e.style.opacity = 0); srvBlink(api, 0); } }
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (LB.busy) return;
      const m = [['x8-hscr', 'สลับข้อในการ์ด แล้วรันสคริปต์'], ['x8-hg', 'ลืม Generate/Apply: ยิงเฟรม 1518 ของงานเก่า'], ['x8-hp1', 'เพื่อนจองพอร์ต 1/2: ห้ามแย่ง'], ['x8-hsw', 'ไม่มี finally: ยิงค้าง'], ['x8-hscr', 'อ่านทันที: lost ปลอม']][i] || ['x8-hscr', ''];
      hl(api, [m[0]]); chipS(api, m[1], i ? 'may' : '');
      if (i === 2) api.q('#x8-friend').style.opacity = 1;
      const ep = ++EP; FL = [flow(via(0, 0, 1, 1), i === 1 ? 2 : 3, {px: 150, c: i === 1 ? 'w' : i === 3 ? 'r' : ''})];
      fire(Promise.all([runFor(api, 7000), send(api, ['session', 'Apply', 'Connect', 'Start', 'stats'][i] || 'GET', i === 4 ? 'g' : '', i === 4, 'x8-pk1')]).finally(() => { if (ep === EP) { stopFlows(api); friendTag(api); } }));
      return;
    }
    const f = CUES[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'รันสคริปต์', run: 'รันสคริปต์',
    photos: [{f: 'qsfp_cables_plugged.jpg', t: 'พอร์ตเครื่องยิงที่เสียบสายไว้ เครื่องหนึ่งใช้ร่วมกันหลายคน พอร์ตที่คนอื่นจองอยู่ห้ามแย่ง'}],
    say: ['ในห้องทดลองนี้ เรารันสคริปต์จากหน้า 8 ที่ยิงเฟรม 64 ไบต์นาน 60 วินาที โดยงานเก่าบนเครื่องยิงตั้งเฟรมไว้ 1518 ไบต์',
      'ลองปิด Generate กับ Apply แล้วดูว่าเครื่องยิงยังยิงเฟรม 1518 ไบต์ของงานเก่า จำนวนเฟรมที่ส่งจึงน้อยกว่าที่ควร',
      'ค่าเริ่มต้นคือเพื่อนจองพอร์ต 1/2 อยู่ ลองเปลี่ยน ForceOwnership แล้วดูว่าแบบไหนทำให้งานของเพื่อนพัง',
      'ลองให้สคริปต์พังกลางทางทั้งแบบมีและไม่มี finally แล้วดูว่าแบบไหนที่เครื่องยิงยิงค้าง',
      'สุดท้ายลองอ่านผลทันทีโดยไม่รอ 2 วินาที แล้วดูว่า assert ไม่ผ่านทั้งที่ไม่มีเฟรมหายจริง'],
    enter(api) {
      POOL = api.qa('.x8-fr'); stopFlows(api); api.chip(null); hl(api, []); LB.res = null; LB.busy = false; api.q('#x8-flash').style.opacity = 0; api.qa('.x8-pk').forEach(e => e.style.opacity = 0);
      cabShow(api, ['g0', 'g1']); leds(api, [], []); friendTag(api); labCard(api); api.side(labSide(api)); scrLab(api, -1);
      api.cardB('ผลที่สคริปต์พิมพ์', 'terminal', api.logTable(['ขั้น', 'ผล'], 'กดรันสคริปต์'));
    },
    async go(api) {
      const o = labOutcome(); LB.res = null; api.side(labSide(api)); hl(api, []); friendTag(api);
      api.cardB('ผลที่สคริปต์พิมพ์', 'terminal', api.logTable(['ขั้น', 'ผล'], 'กำลังรัน'));
      const ep = ++EP; let out = []; LB.busy = true; api.q('#x8-pk1').style.opacity = 0;
      const amb = (async () => { while (ep === EP) await runFor(api, 1600); })().catch(e => { if (e !== 'stop') throw e; });
      try {
        for (let k = 0; k < SEQ.length; k++) {
          if (!LB.gen && (k === 3 || k === 5)) { api.log([String(k + 1), `${SEQ[k].n}: ข้าม`], 'bad'); continue; }
          cur = k; bench(api, k); if (k === 7 && !LB.gen) FL = [flow(via(0, 0, 1, 1), 2, {px: 150, c: 'w'})];
          scrLab(api, k, out); chipP(api, gpc(1), 20, -54, `${k + 1}. ${SEQ[k].n}`);
          await send(api, SEQ[k].n, k === 7 ? 'r' : '', k === 9);
          if (k === 4 && LB.friend) {
            if (LB.force) { api.log(['5', 'ยึดพอร์ต 1/2 จากเพื่อน'], 'bad'); chipP(api, gpc(1), 20, -54, 'งานของเพื่อนพังกลางทาง', 'bad'); }
            else { api.log(['5', 'พอร์ต 1/2 มีคนจอง ไม่แย่ง'], ''); chipP(api, gpc(1), 20, -54, 'ไม่แย่ง: คุยกับเจ้าของพอร์ตก่อน', 'may'); }
            break;
          }
          if (k === 7 && LB.crash) {
            out = [{t: 'Traceback ... สคริปต์พังระหว่างยิง', c: 'r'}]; scrLab(api, 7, out); api.log(['8', 'สคริปต์พังระหว่างยิง'], 'bad');
            if (!LB.fin) { chipP(api, ASIC, 20, -40, 'ไม่มี finally: ยังยิงค้าง', 'bad'); FL = [flow(via(0, 0, 1, 1), 5, {px: 200, c: 'r'})]; await api.sleep(2500); break; }
            bench(api, 8); scrLab(api, 8, out); api.log(['9', 'finally: หยุดยิงแล้ว'], ''); chipP(api, gpc(1), 20, -54, 'finally หยุดยิงให้'); await api.sleep(1500); FL = []; break;
          }
          if (k === 9) { out = [{t: `${o.tx} ${o.rx} lost = ${o.lost}`, c: 'w'}]; if (o.lost) out.push({t: `AssertionError: FAIL: lost ${o.lost} frames`, c: 'r'}); scrLab(api, 9, out); api.log(['10', TDX.api.esc(out[0].t)], o.lost ? 'bad' : ''); if (o.lost) { api.log(['10', 'AssertionError'], 'bad'); } }
          else api.log([String(k + 1), SEQ[k].n]);
          if (k === 10 && !LB.rel) { leds(api, [0, 1], []); api.log(['11', 'ไม่ได้ปล่อยพอร์ต'], 'bad'); }
          await api.sleep(250);
        }
      } finally { LB.busy = false; if (ep === EP) { EP++; stopFlows(api); } }
      LB.res = o; api.side(labSide(api)); chipS(api, o.h, o.cls === 'ok' ? '' : o.cls);
    }
  }
});
async function logLoop(api, k) { let n = 0; do { await api.sleep(2600); n++; const j = [1, 4, 5, 6][n % 4], t = k === 0 ? ['POST session', 'JSON ไปที่ API server', 'API server สั่ง chassis', 'GET สถิติกลับมา'][n % 4] : `${TREE[j].m} ${fullUrl(j)}`; api.log([String(n), `<span class="x8-u">${TDX.api.esc(t)}</span>`]); } while (talking()); }
}
