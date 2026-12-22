/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 6 ตั้งค่าการทดสอบ traffic
   Facts: TestBench/handbook/summary5/p06_tgen_setup.py (port naming chassis/การ์ด/พอร์ต from p05_tgen.py)
   Real computation: bytes on the wire (frame + 8 + 12), frame share of the line (L2 vs L1 rate),
   max frames/s = rate ÷ ((size + 20) × 8) rounded down like RFC 2544, frames sent for a rate % and duration,
   full-mesh stream count N × (N − 1), generator ports and short cables per topology, frame size vs port MTU. */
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

/* ---------- state ---------- */
const ST = {size: 64, rate: 100, dur: 60, g: 100};          // step 1 stream card
let wSize = 64, wG = 100;                                  // step 2 wire card
let rG = 800, rSize = 64;                                  // step 3 rate card
let topo = 'pair', nPorts = 8;                             // step 4 topology card
const LB = {topo: 'snake', size: 64, mtu: 9216, vlan: 'pair', mac: true, rate: 100, dur: 60, g: 100, res: null};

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
    el.setAttribute('class', 'x6-fr ' + f.c + (bad ? ' bad' : ''));
    el.style.opacity = f.cut != null && bad && t > f.cut ? 0 : 1;
    api.at(el, ptAt(f.pp, t));
  }
  for (; u < POOL.length; u++) POOL[u].style.opacity = 0;
  blink(api);
  onTick?.(api, dt);
}
let blinkN = 0;
function blink(api) { if (++blinkN % 6) return; api.qa('.x6-led.on').forEach(e => e.classList.toggle('dim', Math.random() < .45)); }
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; tick(api, d); }); } while (talking()); }
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; tick(api, d); }); }
function stopFlows(api) { FL = []; onTick = null; POOL.forEach(e => { e.style.opacity = 0; }); }

/* ---------- scene helpers ---------- */
const hl = (api, ids) => api.qa('.x6-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const cabShow = (api, ids, lit = []) => api.qa('.x6-cab').forEach(e => { e.style.display = ids.includes(e.dataset.c) ? '' : 'none'; e.classList.toggle('lit', lit.includes(e.dataset.c)); });
const leds = (api, gens, sws) => { api.qa('.x6-led').forEach(e => { const on = e.dataset.p ? true : e.dataset.g != null ? gens.includes(+e.dataset.g) : sws.includes(+e.dataset.s); e.classList.toggle('on', on); e.classList.remove('dim'); }); };
const vlans = (api, v, bad) => { api.qa('.x6-vl').forEach(e => { e.style.opacity = v ? 1 : 0; e.classList.toggle('bad', !!bad); }); };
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

/* ---------- the PC screen (flat, right side) ---------- */
const SX = 678, SY = 64, SW = 344, R = SW - 14;
const tx = (x, y, s, c = '', a = 'start') => `<text class="x6-st ${c}" x="${x}" y="${y}" text-anchor="${a}">${TDX.api.esc(s)}</text>`;
function scr(api, html, title) { api.q('#x6-scr').innerHTML = html; if (title) api.q('#x6-ttl').textContent = title; }
function scrStream(api, o = ST) {
  const n = fps(o.g, o.size) * o.rate / 100;
  scr(api, tx(14, 26, 'Traffic Item: stream_1', 'y') +
    tx(30, 54, 'Endpoint Set') + tx(170, 54, o.topo === 'snake' ? '1/1 → 1/2 (snake)' : '1/1 → 1/3', 'w') +
    tx(30, 82, 'Config Element') +
    tx(46, 108, 'FrameSize') + tx(196, 108, `fixed ${o.size}`, 'w') +
    tx(46, 132, 'FrameRate') + tx(196, 132, `${o.rate}% line rate`, 'w') +
    tx(46, 156, 'Transmission') + tx(196, 156, `${o.dur} s`, 'w') +
    `<line class="x6-sl" x1="14" y1="176" x2="${R}" y2="176"/>` +
    tx(14, 202, `พอร์ต ${o.g}G: ${fmt(n)} เฟรม/วินาที`, 'g') +
    tx(14, 230, 'Tx Frames') + `<text class="x6-st big" id="x6-live" x="${R}" y="232" text-anchor="end">0</text>` +
    tx(14, 262, `ครบ ${o.dur} วินาที = ${fmt(Math.floor(n) * o.dur)} เฟรม`, 'm'), 'IxNetwork  ·  Traffic Item (ตัวอย่าง)');
}
function scrWire(api) {
  const tot = wSize + 20, k = 316 / tot, segs = [['pre+SFD', 8, 'pre'], [`เฟรม ${wSize}`, wSize, 'bd'], ['IFG', 12, 'ifg']];
  let x = 14, s = '';
  segs.forEach(([n, b, c]) => { const w = b * k; s += `<rect class="x6-ws x6-w${c}" x="${x.toFixed(1)}" y="40" width="${Math.max(2, w - 1).toFixed(1)}" height="34"/>`; if (w > 26) s += tx(x + w / 2, 62, String(b), 'k', 'middle'); s += tx(x + w / 2, 32, w > 46 ? n : '', 'm', 'middle'); x += w; });
  const l2 = wG * wSize / tot;
  scr(api, tx(14, 20, `บนสาย: ${wSize} + 8 + 12 = ${tot} ไบต์ = ${tot * 8} บิต`, 'y') + s +
    `<rect class="x6-ws x6-wfcs" x="${(14 + (8 + wSize - 4) * k).toFixed(1)}" y="40" width="${Math.max(2, 4 * k - 1).toFixed(1)}" height="34"/>` +
    tx(14, 100, 'Tx L1 Rate (bps)') + tx(R, 100, `${wG.toFixed(2)} G`, 'w', 'end') +
    tx(14, 126, 'Tx Rate (bps)') + tx(R, 126, `${l2.toFixed(2)} G`, 'g', 'end') +
    tx(14, 152, `เฟรมจริง ${wSize} ÷ ${tot} = ${(wSize / tot * 100).toFixed(1)}%`, 'm') +
    tx(14, 190, 'ช่อง L1 นับรวม preamble และ IFG', 'm') + tx(14, 214, 'ช่อง Tx Rate นับเฉพาะเฟรม', 'm') +
    tx(14, 250, 'ตัวอย่าง: ยิง 100% line rate', 'm'), 'IxNetwork  ·  ขนาดเฟรมบนสาย');
}
function scrRate(api, live) {
  const f = fps(rG, rSize);
  let tb = '';
  [64, 512, 1518].forEach((s, r) => SPEEDS.forEach((g, c) => { tb += tx(118 + c * 84, 186 + r * 24, fmt(fps(g, s) / 1e6) === '0' ? '' : (fps(g, s) / 1e6).toFixed(1), s === rSize && g === rG ? 'y' : 'w', 'end'); }));
  scr(api, tx(14, 22, `${rG}G  เฟรม ${rSize} ไบต์`, 'm') +
    `<text class="x6-st huge" id="x6-live" x="14" y="66">${fmt(live ?? f)}</text>` + tx(14, 92, 'เฟรมต่อวินาที (ค่าสูงสุด)', 'm') +
    tx(14, 120, `หนึ่งเฟรมทุก ${((rSize + 20) * 8 / rG).toFixed(2)} ns`, 'g') +
    tx(14, 160, 'ล้านเฟรม/วินาที') + SPEEDS.map((g, c) => tx(118 + c * 84, 160, g + 'G', 'm', 'end')).join('') +
    [64, 512, 1518].map((s, r) => tx(14, 186 + r * 24, s + ' B', 'm')).join('') + tb, 'IxNetwork  ·  line rate');
}
function scrTopo(api) {
  const t = topo, N = 8;
  const rows = t === 'pair' ? [['พอร์ตเครื่องยิง', '4'], ['stream', '1/1→1/3, 1/2→1/4'], ['รู้ว่าคู่ไหนหาย', 'ทันที']] :
    t === 'mesh' ? [['พอร์ตเครื่องยิง', '4 = เท่าพอร์ตที่ทดสอบ'], ['stream', '4 × 3 = 12'], ['แต่ละพอร์ตรับรวม', 'เท่ากับที่ส่ง']] :
    [['พอร์ตเครื่องยิง', '2 (1/1 กับ 1/2)'], ['สายสั้น', '2↔3  4↔5  6↔7'], ['VLAN', '100 200 300 400'], ['ข้อเสีย', 'เห็นแค่ยอดรวม']];
  scr(api, tx(14, 24, {pair: 'คู่พอร์ต (non-meshed)', mesh: 'full mesh (RFC 2889)', snake: `snake ทั้ง ${N} พอร์ต`}[t], 'y') +
    rows.map(([a, b], i) => tx(14, 62 + i * 30, a, 'm') + tx(R, 62 + i * 30, b, 'w', 'end')).join('') +
    (t === 'snake' ? tx(14, 200, 'MAC ต้นทาง/ปลายทางของ 1/1 กับ 1/2', 'm') + tx(14, 224, 'ต้องสลับกัน สวิตช์จึงเรียนรู้ได้', 'm') : '') +
    (t === 'mesh' ? tx(14, 200, 'วนส่งทีละปลายทาง (round robin)', 'm') : ''), 'แผนการต่อพอร์ต');
}

/* ---------- cards ---------- */
const btns = (attr, list, cur, lab = v => v) => list.map(v => `<button data-${attr}="${v}" aria-pressed="${v === cur}">${lab(v)}</button>`).join('');
function cardStream(api) {
  const n = Math.floor(fps(ST.g, ST.size) * ST.rate / 100);
  api.cardA('ตั้ง stream หนึ่งชุด', 'กดเลือกค่า แล้วดูจำนวนเฟรมที่จะส่ง', `<div class="defs">${btns('g', SPEEDS, ST.g, v => v + 'G')}</div>
   <div class="defs" style="padding-top:0">${btns('s', SIZES, ST.size, v => v + ' B')}</div>
   <label class="x6-sl">อัตราส่ง <input id="x6-rate" type="range" min="10" max="100" step="10" value="${ST.rate}"> <b>${ST.rate}% ของ line rate</b></label>
   <div class="defs" style="padding-top:0">${btns('d', [10, 30, 60, 120], ST.dur, v => v + ' วินาที')}</div>
   <div class="x6-big">${fmt(n * ST.dur)} <small>เฟรมที่จะส่ง</small></div>
   <p class="defnote">${fmt(fps(ST.g, ST.size))} × ${ST.rate}% = ${fmt(n)} เฟรมต่อวินาที แล้วคูณ ${ST.dur} วินาที เครื่องยิงรู้จำนวนนี้แน่นอน จึงนับได้ว่าสวิตช์ทำหายกี่เฟรม ${ST.dur < 60 ? '<br><b>RFC 2544 ให้ยิงรอบละอย่างน้อย 60 วินาที</b>' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g],[data-s],[data-d]'); if (!b) return; if (b.dataset.g) ST.g = +b.dataset.g; else if (b.dataset.s) ST.size = +b.dataset.s; else ST.dur = +b.dataset.d; cardStream(api); scrStream(api); };
  api.A.oninput = e => { if (e.target.id === 'x6-rate') { ST.rate = +e.target.value; cardStream(api); scrStream(api); document.getElementById('x6-rate').focus(); } };
}
function cardWire(api) {
  const tot = wSize + 20;
  api.cardA('เฟรมหนึ่งใช้สายกี่ไบต์', 'คำนวณจริง', `<div class="defs">${btns('s', SIZES, wSize, v => v + ' B')}</div>
   <div class="defs" style="padding-top:0">${btns('g', SPEEDS, wG, v => v + 'G')}</div>
   <div class="x6-bar"><span class="pre" style="flex:8">8</span><span class="bd" style="flex:${wSize - 4}">เฟรม ${wSize - 4}</span><span class="fcs" style="flex:4">4</span><span class="ifg" style="flex:12">12</span></div>
   <div class="x6-big">${tot} <small>ไบต์บนสาย = ${tot * 8} บิต</small></div>
   <p class="defnote">preamble กับ SFD 8 ไบต์ + เฟรม ${wSize} ไบต์ (รวม FCS 4 ไบต์แล้ว) + IFG 12 ไบต์<br>ยิงเต็ม ${wG}G ส่วนที่เป็นเฟรมจริงคือ ${wSize} ÷ ${tot} = <b>${(wSize / tot * 100).toFixed(1)}%</b> หรือ <b>${(wG * wSize / tot).toFixed(2)} Gb/s</b></p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s],[data-g]'); if (!b) return; if (b.dataset.s) wSize = +b.dataset.s; else wG = +b.dataset.g; cardWire(api); scrWire(api); };
}
function cardRate(api) {
  const g = rG, f = fps(g, rSize), wrong = Math.floor(g * 1e9 / (rSize * 8));
  api.cardA('ยิงได้สูงสุดกี่เฟรมต่อวินาที', 'คำนวณจริง', `<div class="defs">${btns('g', [0.01, 100, 400, 800], g, v => v < 1 ? '10 Mb/s' : v + 'G')}</div>
   <div class="defs" style="padding-top:0">${btns('s', SIZES, rSize, v => v + ' B')}</div>
   <div class="x6-big">${fmt(f)} <small>เฟรม/วินาที</small></div>
   <p class="defnote">${g < 1 ? '10,000,000' : fmt(g * 1e9)} ÷ ((${rSize} + 20) × 8) ปัดเศษทิ้ง หนึ่งเฟรมทุก ${((rSize + 20) * 8 / g).toFixed(2)} ns<br>
   <s>${g < 1 ? '10,000,000' : fmt(g * 1e9)} ÷ (${rSize} × 8) = ${fmt(wrong)}</s> ${api.res('ลืมบวก 20', 'bad')} ซึ่งเป็นไปไม่ได้${g < 1 && rSize === 64 ? '<br>ตรงกับ RFC 2544 ภาคผนวก B ที่ 10 Mb/s เฟรม 64 ไบต์ = 14,880' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g],[data-s]'); if (!b) return; if (b.dataset.g) rG = +b.dataset.g; else rSize = +b.dataset.s; cardRate(api); if (rG >= 100) scrRate(api); };
}
function cardTopo(api) {
  const N = nPorts, gen = topo === 'snake' ? 2 : N, streams = topo === 'pair' ? N / 2 : topo === 'mesh' ? N * (N - 1) : 1;
  api.cardA('ต่อพอร์ตแบบไหน', 'กดเลือกแบบ แล้วลองเปลี่ยนจำนวนพอร์ต', `<div class="defs">${btns('t', ['pair', 'mesh', 'snake'], topo, v => ({pair: 'คู่พอร์ต', mesh: 'full mesh', snake: 'snake'})[v])}</div>
   <label class="x6-sl">พอร์ตสวิตช์ที่ทดสอบ <input id="x6-n" type="range" min="4" max="64" step="2" value="${N}"> <b>${N} พอร์ต</b></label>
   <div class="kv x6-kv"><div>พอร์ตเครื่องยิง</div><div><b>${gen}</b> พอร์ต</div>
   <div>สายสั้นระหว่างพอร์ตสวิตช์</div><div>${topo === 'snake' ? (N - 2) / 2 + ' เส้น' : 'ไม่มี'}</div>
   <div>stream</div><div>${topo === 'mesh' ? `${N} × ${N - 1} = <b>${streams}</b>` : topo === 'pair' ? `${streams} คู่ (ทางเดียว)` : '1 ชุด วิ่งผ่านทุกพอร์ต'}</div>
   ${topo === 'mesh' ? `<div>แต่ละ stream</div><div>${(100 / (N - 1)).toFixed(2)}% ของ line rate แต่ละพอร์ตจึงรับรวม 100% เท่าที่ส่ง</div>` : ''}
   ${topo === 'snake' ? `<div>VLAN</div><div>${N / 2} VLAN คู่ละ 1 VLAN</div>` : ''}</div>
   <p class="defnote">${topo === 'snake' ? 'snake เห็นแค่ยอดรวม ถ้าหายต้องไล่ตัวนับของแต่ละพอร์ตบนสวิตช์ และไม่เหมาะวัด latency' : topo === 'mesh' ? 'ทดสอบชิปทั้งตัวพร้อมกัน แต่ใช้พอร์ตเครื่องยิงมาก' : 'ง่ายที่สุด และรู้ทันทีว่าคู่ไหนหาย'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; topo = b.dataset.t; cardTopo(api); scrTopo(api); topoScene(api, topo); if (FL.length) FL = topoFlows(topo); };
  api.A.oninput = e => { if (e.target.id === 'x6-n') { nPorts = +e.target.value; cardTopo(api); document.getElementById('x6-n').focus(); } };
}
const CARDS = [cardStream, cardWire, cardRate, cardTopo];
const SCRS = [scrStream, scrWire, a => scrRate(a), scrTopo];

/* ---------- card B: live counters ---------- */
function liveB(api, k) {
  const rows = k === 3 ? (topo === 'snake' ? [['1/1', 'ส่ง'], ['1/2', 'รับ']] : topo === 'pair' ? [['1/1', 'ส่ง'], ['1/2', 'ส่ง'], ['1/3', 'รับ'], ['1/4', 'รับ']] : [['1/1', 'ส่งและรับ'], ['1/2', 'ส่งและรับ'], ['1/3', 'ส่งและรับ'], ['1/4', 'ส่งและรับ']]) : [['1/1', 'ส่ง'], ['1/3', 'รับ']];
  api.cardB('ตัวนับของเครื่องยิง', 'นับเฟรมจริงตามอัตราที่ตั้ง', `<div class="mes"><table class="x6-tb"><thead><tr><th>พอร์ต</th><th>หน้าที่</th><th>เฟรม</th></tr></thead><tbody>${rows.map(([p, r], i) => `<tr><td>${p}</td><td>${r}</td><td class="x6-n" id="x6-c${i}">0</td></tr>`).join('')}</tbody></table></div>`);
}
function liveRate(k) { return k === 0 ? Math.floor(fps(ST.g, ST.size) * ST.rate / 100) : k === 1 ? fps(wG, wSize) : k === 2 ? fps(Math.max(rG, 100), rSize) : fps(100, 64); }
function countTick(api, k) {
  const r = liveRate(k), n = Math.floor(r * simT);
  document.querySelectorAll('.x6-n').forEach(e => { e.textContent = fmt(n); });
  const lv = api.q('#x6-live'); if (lv) lv.textContent = k === 2 ? fmt(r) : fmt(n);
}

/* ---------- cues: each sentence makes its thing happen ---------- */
const GEN = [-5.5, 3, 3], SWT = [7, 2.5, 1.5];
const CUES = [
  [a => { hl(a, ['x6-hg']); chipP(a, GEN, -40, -70, 'เครื่องยิง traffic'); FL = [flow(via(0, 0, 2, 2), 3, {px: 150})]; },
   a => { hl(a, ['x6-hp0']); chipP(a, gpc(0), -30, -48, 'stream: ทุกเฟรมเหมือนกัน'); FL = [flow(via(0, 0, 2, 2), 5, {px: 150})]; },
   a => { hl(a, ['x6-hp0']); chipP(a, gpc(0), -30, -48, 'พอร์ต ส่วนหัว ขนาด อัตรา และเวลา'); fire(flashScr(a, [54, 108, 132, 156])); },
   a => { hl(a, ['x6-hscr']); chipS(a, 'Traffic Item → Endpoint Set → Config Element'); fire(flashScr(a, [26, 54, 82])); },
   a => { hl(a, ['x6-hp0', 'x6-hs0', 'x6-hs2', 'x6-hp2']); cabShow(a, TOPO.pair, ['g0', 'g2']); chipP(a, spc(2), 10, -60, '1/1 → พอร์ต 1 → ASIC → พอร์ต 3 → 1/3'); },
   a => { cabShow(a, TOPO.pair); hl(a, ['x6-hscr']); chipS(a, `100G 64 B 60 วินาที = ${fmt(fps(100, 64) * 60)} เฟรม`); },
   a => { hl(a, ['x6-hp2']); chipP(a, gpc(2), -30, -48, 'รู้จำนวนที่ส่ง จึงนับได้ว่าหายกี่เฟรม'); },
   a => { hl(a, ['x6-hs0']); FL = [flow(via(0, 0, 2, 2), 4, {px: 150, bad: 'all', cut: .45})]; chipP(a, spc(0), 0, -64, 'เฟรมใหญ่เกิน MTU: สวิตช์ทิ้งทุกเฟรม', 'bad'); }],
  [a => { hl(a, ['x6-hscr']); chipS(a, 'ขนาดเฟรม = MAC ปลายทาง ถึง FCS'); fire(flashScr(a, [32])); },
   a => { fire(cycleSize(a)); chipP(a, gpc(0), -30, -48, 'RFC 2544: 64 128 256 512 1024 1280 1518'); },
   a => { wSize = 64; cardWire(a); scrWire(a); hl(a, ['x6-hp0']); chipP(a, gpc(0), -30, -48, 'แถบเทาหน้าเฟรม = preamble + SFD 8 ไบต์'); },
   a => { chipP(a, gpc(0), -30, -48, 'ช่องว่างหลังเฟรม IFG 12 ไบต์ = 96 บิต'); },
   a => { hl(a, ['x6-hscr']); chipS(a, '64 + 8 + 12 = 84 ไบต์ = 672 บิต'); fire(flashScr(a, [20])); },
   a => { chipS(a, '64 ÷ 84 = 76.2% = 76.19 Gb/s'); fire(flashScr(a, [126, 152])); },
   a => { chipS(a, 'Tx L1 Rate ต่างจาก Tx Rate'); fire(flashScr(a, [100, 126])); },
   a => { hl(a, ['x6-hp0']); chipP(a, gpc(0), -30, -48, 'บนสาย = ขนาดเฟรม + 20 ไบต์'); }],
  [a => { hl(a, ['x6-hp0', 'x6-hp2']); chipP(a, gpc(0), -30, -48, 'line rate = ความเร็วเต็มของสาย'); },
   a => { hl(a, ['x6-hscr']); chipS(a, 'ความเร็ว ÷ ((ขนาดเฟรม + 20) × 8)'); },
   a => { rG = 800; rSize = 64; cardRate(a); scrRate(a); chipS(a, '800G: 1,190,476,190 เฟรม/วินาที'); fire(flashScr(a, [66, 120])); },
   a => { FL = [flow(via(0, 0, 2, 2), 9, {px: 260}), flow(via(1, 1, 3, 3), 9, {px: 260, c: 'g', off: .05})]; hl(a, ['x6-hs0', 'x6-hs1']); chipP(a, spc(1), 0, -64, '64 B: เฟรมถี่ที่สุด งานหนักสุดของชิป', 'may'); },
   a => { rSize = 1518; cardRate(a); scrRate(a); FL = [flow(via(0, 0, 2, 2), 3, {px: 150, c: 'w'}), flow(via(1, 1, 3, 3), 3, {px: 150, c: 'w g', off: .1})]; chipP(a, spc(1), 0, -64, '1518 B: ทดสอบบัฟเฟอร์และแบนด์วิดท์'); },
   a => { rG = 100; rSize = 64; cardRate(a); scrRate(a); chipS(a, 'ลืม +20: 195 ล้าน (ผิด) ค่าจริง 148.8 ล้าน', 'bad'); },
   a => { FL = [flow(via(0, 0, 2, 2), 8, {px: 240}), flow(via(1, 1, 3, 3), 8, {px: 240, c: 'g', off: .05})]; chipS(a, 'percentLineRate, framesPerSecond, bitsPerSecond, interPacketGap'); },
   a => { hl(a, ['x6-hscr']); chipS(a, 'RFC 2544 ≥ 60 วินาที, RFC 2889 แนะนำ 30 วินาที'); }],
  [a => { hl(a, ['x6-hg', 'x6-hsw']); chipP(a, SWT, -40, -60, 'ต่อพอร์ตได้ 3 แบบ'); },
   a => { setTopo(a, 'pair'); hl(a, ['x6-hp0', 'x6-hp2']); chipP(a, spc(2), 0, -64, 'คู่พอร์ต: 1/1→1/3 และ 1/2→1/4'); },
   a => { setTopo(a, 'mesh'); hl(a, ['x6-hsw']); chipP(a, SWT, -40, -60, 'full mesh: ทุกพอร์ตส่งหาทุกพอร์ต'); },
   a => { hl(a, ['x6-hp0', 'x6-hp1', 'x6-hp2', 'x6-hp3']); chipP(a, gpc(1), -30, -48, 'mesh ใช้พอร์ตเครื่องยิงเท่าพอร์ตที่ทดสอบ', 'may'); },
   a => { setTopo(a, 'snake'); hl(a, ['x6-hp0', 'x6-hp1']); chipP(a, spc(4), -20, -70, 'snake: เครื่องยิงต่อพอร์ตแรกกับพอร์ตสุดท้าย'); fire(litSeq(a, ['g0', 'l1', 'l3', 'l5', 's1'])); },
   a => { hl(a, []); fire(pulseVlan(a)); chipP(a, spc(4), -20, -70, 'คู่ละ VLAN: หนึ่ง VLAN มีแค่ 2 พอร์ต'); },
   a => { hl(a, ['x6-hp0', 'x6-hp1']); chipP(a, gpc(1), -30, -48, 'สลับ MAC ต้นทาง/ปลายทางของสองพอร์ต'); },
   a => { hl(a, ['x6-hsw']); chipP(a, SWT, -40, -60, 'snake เห็นแค่ยอดรวม ไม่เหมาะวัด latency', 'may'); }]
];
async function flashScr(api, ys) {
  const r = api.q('#x6-flash'); if (!r) return;
  for (const y of ys) { r.setAttribute('y', SY + y - 18); await api.tween(700, (e, k) => r.style.opacity = (Math.sin(k * Math.PI) * .9).toFixed(2)); }
  r.style.opacity = 0;
}
async function cycleSize(api) { for (const s of SIZES) { wSize = s; cardWire(api); scrWire(api); await api.sleep(650); } wSize = 64; cardWire(api); scrWire(api); }
async function litSeq(api, ids) { const vis = TOPO.snake; for (let i = 1; i <= ids.length; i++) { cabShow(api, vis, ids.slice(0, i)); await api.sleep(450); } await api.sleep(900); cabShow(api, vis); }
async function pulseVlan(api) { const v = api.qa('.x6-vl'); for (let r = 0; r < 3; r++) for (const e of v) { e.classList.add('pulse'); await api.sleep(220); e.classList.remove('pulse'); } }
function setTopo(api, t) { topo = t; cardTopo(api); scrTopo(api); topoScene(api, t); FL = topoFlows(t); liveB(api, 3); }

/* ---------- lab ---------- */
function labOutcome() {
  const r = Math.floor(fps(LB.g, LB.size) * LB.rate / 100), tx = r * LB.dur;
  if (LB.size > LB.mtu) return {k: 'mtu', tx, rx: 0, cls: 'bad', h: 'สวิตช์ทิ้งทุกเฟรม', p: `เฟรม ${LB.size} ไบต์ใหญ่กว่า MTU ของพอร์ตที่รับได้ ${LB.mtu} ไบต์ (ค่าตัวอย่าง) สวิตช์จึงทิ้งทุกเฟรม ทั้งที่สวิตช์ไม่ได้เสีย ให้แก้ขนาดเฟรมหรือ MTU ตามใบงาน`};
  if (LB.topo === 'snake' && LB.vlan === 'one') return {k: 'vlan', tx, rx: null, cls: 'bad', h: 'เฟรมกระจายไปทุกพอร์ต ผลเพี้ยน', p: 'ทุกพอร์ตอยู่ใน VLAN เดียว เฟรมที่เข้ามาจึงถูกส่งออกไปหลายพอร์ตพร้อมกันแทนที่จะวนไปทีละคู่ ตัวเลขที่ได้ใช้ตัดสินไม่ได้ ต้องตั้ง VLAN คู่ละหนึ่ง VLAN'};
  if (!LB.mac) return {k: 'mac', tx, rx: null, cls: 'may', h: 'สวิตช์ส่งแบบ flood ตลอด', p: 'MAC ต้นทางและปลายทางของสองพอร์ตเครื่องยิงไม่ได้สลับกัน สวิตช์จึงไม่เรียนรู้ MAC และกระจายเฟรมออกไปทุกพอร์ตใน VLAN ตลอดเวลา ผลที่ได้ไม่ใช่การส่งต่อตามตาราง MAC จริง'};
  return {k: 'ok', tx, rx: tx, cls: 'ok', h: 'ตั้งค่าถูก เฟรมกลับมาครบ', p: `ส่ง ${fmt(tx)} เฟรม รับคืนครบ Frames Delta = 0 (สวิตช์ตัวอย่างที่ไม่ทำเฟรมหาย)${LB.rate < 100 ? ' งานผ่านหรือไม่ผ่านในไลน์มักใช้ 100% line rate' : ''}${LB.dur < 60 ? ' และ RFC 2544 ให้ยิงรอบละอย่างน้อย 60 วินาที' : ''}`};
}
function labCard(api) {
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const r = Math.floor(fps(LB.g, LB.size) * LB.rate / 100);
  api.cardA('ตั้งงานยิงเอง', 'เลือกค่า แล้วกดยิง', `<div class="x6-form">
   <label>ต่อพอร์ตแบบ ${sel('l-topo', [['pair', 'คู่พอร์ต'], ['snake', 'snake 8 พอร์ต']], LB.topo)}</label>
   <label>ความเร็วพอร์ต ${sel('l-g', SPEEDS.map(g => [g, g + 'G']), LB.g)}</label>
   <label>ขนาดเฟรม ${sel('l-size', [...SIZES, 9000].map(s => [s, s + ' ไบต์']), LB.size)}</label>
   <label>อัตราส่ง ${sel('l-rate', [100, 90, 50, 10].map(v => [v, v + '% line rate']), LB.rate)}</label>
   <label>ระยะเวลา ${sel('l-dur', [10, 30, 60, 120].map(v => [v, v + ' วินาที']), LB.dur)}</label>
   <label>MTU ของพอร์ตสวิตช์ (ตัวอย่าง) ${sel('l-mtu', [[1518, '1518 ไบต์'], [9216, '9216 ไบต์']], LB.mtu)}</label>
   <label>VLAN ของ snake ${sel('l-vlan', [['pair', 'คู่ละ 1 VLAN'], ['one', 'ทุกพอร์ต VLAN เดียว']], LB.vlan)}</label>
   <label>MAC ของสองพอร์ตเครื่องยิง ${sel('l-mac', [['1', 'สลับต้นทาง/ปลายทาง'], ['0', 'ไม่สลับ']], LB.mac ? 1 : 0)}</label></div>
   <p class="defnote">จะส่ง ${fmt(r)} เฟรมต่อวินาที × ${LB.dur} วินาที = <b>${fmt(r * LB.dur)}</b> เฟรม</p>`);
  api.A.onchange = e => {
    const id = e.target.id, v = e.target.value;
    if (id === 'l-topo') LB.topo = v; else if (id === 'l-g') LB.g = +v; else if (id === 'l-size') LB.size = +v; else if (id === 'l-rate') LB.rate = +v;
    else if (id === 'l-dur') LB.dur = +v; else if (id === 'l-mtu') LB.mtu = +v; else if (id === 'l-vlan') LB.vlan = v; else if (id === 'l-mac') LB.mac = v === '1'; else return;
    LB.res = null; labCard(api); topoScene(api, LB.topo, LB.vlan); api.side(labSide(api)); scrStream(api, LB);
  };
}
function labSide(api) {
  const r = LB.res;
  if (!r) return `<div class="blk stepc"><h3><i>1</i>ตั้งงานยิงให้ถูกก่อนกดยิง</h3><p>เลือกวิธีต่อพอร์ต ขนาดเฟรม อัตราส่ง และค่าบนสวิตช์ แล้วกด <b>ยิง traffic</b> ตัวเลขทุกตัวคำนวณจากสูตร ความเร็ว ÷ ((ขนาดเฟรม + 20) × 8)</p></div>
    <div class="blk"><p>ลองทำให้ผิดทีละอย่าง: ขนาดเฟรม 9000 กับ MTU 1518, snake ที่ใส่ทุกพอร์ตใน VLAN เดียว หรือไม่สลับ MAC</p></div>`;
  return `<div class="blk stepc"><h3><i>${r.cls === 'ok' ? '✓' : '!'}</i>${r.h}</h3><p>${r.p}</p></div>
    <div class="blk"><div class="kv"><div>Tx Frames</div><div>${fmt(r.tx)}</div><div>Rx Frames</div><div>${r.rx == null ? api.res('เชื่อไม่ได้', 'bad') : fmt(r.rx)}</div>
    <div>Frames Delta</div><div>${r.rx == null ? '—' : r.tx - r.rx ? `<b class="x6-hot">${fmt(r.tx - r.rx)}</b>` : '0'}</div><div>ผล</div><div>${api.res(r.cls === 'ok' ? 'ใช้ผลนี้ได้' : r.cls === 'may' ? 'ผลไม่ใช่การส่งต่อจริง' : 'ใช้ผลนี้ไม่ได้', r.cls)}</div></div></div>`;
}
function labFlows() {
  const t = LB.topo, o = labOutcome();
  if (o.k === 'mtu') return t === 'snake' ? [flow(cab(0, 0), 4, {px: 140, bad: 'all', cut: .9})] : [flow(cab(0, 0), 3, {px: 140, bad: 'all', cut: .9}), flow(cab(1, 1), 3, {px: 140, bad: 'all', cut: .9, off: .2})];
  if (o.k === 'vlan') { const a = [flow(SNAKE(), 3, {px: 170})]; [1, 2, 3, 4, 5, 6, 7].forEach(k => a.push(flow([spc(0), ASIC, spc(k)], 1, {px: 120, c: 'r', off: k / 7}))); return a; }
  if (o.k === 'mac') { if (t === 'snake') { const a = [flow(SNAKE(), 4, {px: 170, c: 'r'})]; return a; } return [flow(via(0, 0, 2, 2), 2, {px: 150}), flow(via(0, 0, 1, 1), 2, {px: 150, c: 'r', off: .3}), flow(via(0, 0, 3, 3), 2, {px: 150, c: 'r', off: .6})]; }
  return topoFlows(t);
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-6',
  title: 'ตั้งค่าการทดสอบ traffic',
  sub: 'ก่อนกดยิง ต้องตั้งว่าเฟรมหน้าตาแบบไหน ขนาดเท่าไร ยิงเร็วแค่ไหน และต่อพอร์ตแบบไหน ถ้าตั้งผิดตั้งแต่ตรงนี้ **ตัวเลขที่อ่านได้จะใช้ตัดสินไม่ได้**',
  cap: 'เครื่องยิง 4 พอร์ตต่อสาย DAC เข้าสวิตช์ 8 พอร์ต ชื่อพอร์ตและตัวเลขเป็นตัวอย่าง',
  alt: 'เครื่องยิง traffic ต่อสายเข้าสวิตช์ 8 พอร์ต และจอ PC แสดงค่าที่ตั้ง',
  view: [1040, 470],
  css: `
#scene .x6-gen.ft{fill:light-dark(#e4e7ea,#5c636c)}#scene .x6-gen.fl{fill:light-dark(#c9ced3,#4b5159)}#scene .x6-gen.fr{fill:light-dark(#b3b9c0,#3e434a)}#scene .x6-gen{stroke:#5d646b}
#scene .x6-face{fill:#2b2f34;stroke:#15181b;stroke-width:1}
#scene .x6-sw.ft{fill:light-dark(#3a3f45,#454b53)}#scene .x6-sw.fl{fill:light-dark(#2c3035,#383d44)}#scene .x6-sw.fr{fill:light-dark(#23262a,#2e3238)}#scene .x6-sw{stroke:#15181b}
#scene .x6-cage{fill:#b9bfc6;stroke:#5c6167;stroke-width:1}#scene .x6-sock{fill:#101214;stroke:#5c6167;stroke-width:.8}
#scene .x6-led{fill:#2c3a2f;stroke:#111;stroke-width:.6}#scene .x6-led.on{fill:#37d067}#scene .x6-led.on.dim{fill:#1f7a3c}
#scene .x6-lcd{fill:#16324f;stroke:#0b1520;stroke-width:1}
#scene .x6-lcdt{font:600 10px var(--mono);fill:#bfe0ff}
#scene .x6-asic{fill:#1c1d20;stroke:#7d848c;stroke-width:1}
#scene .x6-atx{font:600 12px var(--mono);fill:#e8ecef}
#scene .x6-hs{stroke:#7d848c;stroke-width:1.2}
#scene .x6-cab{fill:none;stroke:#17191c;stroke-width:4.2;stroke-linejoin:round;stroke-linecap:round}
#scene .x6-cab.lit{stroke:var(--y)}
#scene .x6-plug{stroke:#c9ced6;stroke-width:7;stroke-linecap:butt}
#scene .x6-tab{stroke:#33c26b;stroke-width:5;stroke-linecap:butt}
#scene .x6-lan{fill:none;stroke:#2e6fd8;stroke-width:2.5;stroke-dasharray:6 4}
#scene .x6-pl{font:600 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:3px}
#scene .x6-pw{font:600 9.5px var(--mono);fill:#e8ecef}
#scene .x6-nm{font:600 14px var(--sans);fill:var(--ink)}
#scene .x6-sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x6-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x6-hl.on{opacity:1}
#scene .x6-vl{fill:none;stroke:#2e6fd8;stroke-width:1.6;stroke-dasharray:5 3;transition:opacity .3s}
#scene .x6-vl.bad{stroke:var(--r)}#scene .x6-vl.pulse{stroke-width:4}
#scene .x6-vlt{font:600 10.5px var(--mono);fill:#8fb8ff}
#scene .x6-fr{transition:opacity .2s}
#scene .x6-fr rect{stroke:#3a2900;stroke-width:.6}
#scene .x6-fr .x6-p{fill:#9aa1a8}#scene .x6-fr .x6-b{fill:var(--y)}#scene .x6-fr .x6-c{fill:#d23a3a}
#scene .x6-fr.g .x6-b{fill:#37b864}#scene .x6-fr.b .x6-b{fill:#5b8def}#scene .x6-fr.v .x6-b{fill:#a070e0}#scene .x6-fr.w .x6-b{transform:scaleX(1.9)}
#scene .x6-fr.r .x6-b{fill:#f08a3c}#scene .x6-fr.bad .x6-b{fill:var(--r)}
#scene .x6-bez{fill:#1b1e22;stroke:#0c0d0f;stroke-width:1.5}
#scene .x6-scrbg{fill:#0e1620}#scene .x6-tbar{fill:#23303d}
#scene .x6-ttl{font:600 12px var(--sans);fill:#cfe0ff}
#scene .x6-st{font:500 13px var(--mono);fill:#9fb3c8}
#scene .x6-st.w{fill:#e8ecef}#scene .x6-st.y{fill:#f4c64e;font-weight:700}#scene .x6-st.g{fill:#7ee0a0}#scene .x6-st.m{fill:#9fb3c8;font-family:var(--sans)}
#scene .x6-st.k{fill:#20262b;font-weight:700}
#scene .x6-st.big{font:700 22px var(--mono);fill:#f4c64e}#scene .x6-st.huge{font:700 30px var(--mono);fill:#f4c64e}
#scene .x6-sl{stroke:#2f3d4b;stroke-width:1}
#scene .x6-wpre{fill:#9aa1a8}#scene .x6-wbd{fill:#f4c64e}#scene .x6-wfcs{fill:#d23a3a}#scene .x6-wifg{fill:none;stroke:#8a96a3;stroke-dasharray:3 3}
#scene #x6-flash{fill:#f4c64e;opacity:0}
#scene .x6-stand{fill:#2a2e33}
.x6-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px 10px;font-size:14px}
.x6-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x6-big{font:600 28px/1.2 var(--mono);padding:4px 16px 6px;color:var(--blue)}
.x6-big small{font:500 14px var(--sans);color:var(--ink2)}
.x6-bar{display:flex;margin:4px 16px 8px;height:34px;font:600 12px var(--mono)}
.x6-bar span{display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;border:1px solid var(--line);min-width:18px}
.x6-bar .pre{background:#c9ced3;color:#222}.x6-bar .bd{background:#ffe9a8;color:#5a4300}.x6-bar .fcs{background:#d23a3a;color:#fff}.x6-bar .ifg{background:transparent;color:var(--ink2);border-style:dashed}
.x6-kv{padding:0 16px 8px}
.x6-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 6px}
.x6-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x6-form select{height:40px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--sans);padding:0 8px}
.x6-n{font-family:var(--mono);text-align:right}
b.x6-hot{color:var(--r)}
.x6-tb th:last-child{text-align:right}
@media (max-width:560px){.x6-form{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'stream คือชุดเฟรมที่เหมือนกัน',
      say: ['ก่อนจะยิง traffic เราต้องบอกเครื่องยิงก่อนว่าจะส่งเฟรมแบบไหน ชุดของเฟรมที่หน้าตาเหมือนกันทุกเฟรมเรียกว่า stream',
        'ดูกล่องเฟรมสีเหลืองที่วิ่งออกจากพอร์ต 1/1 ของเครื่องยิง ทุกกล่องมีขนาดเท่ากันและมีส่วนหัวเหมือนกัน เพราะมาจาก stream เดียวกัน',
        'ใน stream เราตั้งว่าส่งจากพอร์ตไหนไปพอร์ตไหน ส่วนหัวของเฟรมอย่าง MAC VLAN และ IP เป็นอะไร ขนาดเฟรมเท่าไร ยิงด้วยอัตราเท่าไร และยิงนานแค่ไหน',
        'ในโปรแกรม IxNetwork งานยิงหนึ่งชุดเรียกว่า Traffic Item ข้างในมี Endpoint Set ที่บอกพอร์ตต้นทางกับปลายทาง และมี Config Element ที่เก็บขนาดเฟรมกับอัตราส่ง ดูได้บนจอทางขวา',
        'เส้นทางในภาพคือเฟรมออกจากพอร์ต 1/1 เข้าพอร์ต 1 ของสวิตช์ ผ่านชิป ASIC แล้วออกทางพอร์ต 3 กลับเข้าพอร์ต 1/3 ของเครื่องยิง',
        'เครื่องยิงนับไว้ว่าส่งออกไปกี่เฟรม ตัวอย่างเช่นพอร์ต 100G ยิงเฟรม 64 ไบต์เต็มสายนาน 60 วินาที จะส่งออกไปราว 8,929 ล้านเฟรม',
        'เมื่อรู้จำนวนที่ส่งแน่นอน และนับเฟรมที่รับกลับมาได้ เราก็รู้ทันทีว่าสวิตช์ทำเฟรมหายไปกี่เฟรม',
        'สิ่งที่ต้องจำคือ ถ้าตั้ง stream ผิดตั้งแต่แรก เช่นตั้งเฟรมใหญ่กว่า MTU ของพอร์ตสวิตช์ สวิตช์จะทิ้งทุกเฟรม แล้วเราจะเข้าใจผิดว่าสวิตช์เสีย'],
      p: '**stream** คือชุดเฟรมที่หน้าตาเหมือนกัน เราตั้งว่าส่งจากพอร์ตไหนไปพอร์ตไหน ส่วนหัว (MAC, VLAN, IP) ขนาดเฟรม อัตราส่ง และส่งนานแค่ไหน ใน IxNetwork งานหนึ่งชุดเรียกว่า `Traffic Item` ข้างในมี `Endpoint Set` กับ `Config Element`',
      photos: [{f: 'dac_qsfp_twinax.jpg', t: 'สาย DAC ทองแดงที่มีหัว QSFP สีเงินทั้งสองปลายและหูดึงสีเขียว ใช้ต่อพอร์ตเครื่องยิงเข้าพอร์ตสวิตช์ในระยะสั้น'}],
      kv: [['Traffic Item', 'งานยิงหนึ่งชุด'], ['Endpoint Set', 'พอร์ตต้นทาง → พอร์ตปลายทาง'], ['Config Element', '`FrameSize` `FrameRate` `TransmissionControl`'], ['ขนาดเฟรมใน IxNetwork', 'ตั้งแบบคงที่ ไล่ขึ้น สุ่ม หรือชุดผสมสำเร็จรูปอย่าง IMIX']],
      mis: ['ตั้งเฟรมใหญ่กว่า MTU ของพอร์ตสวิตช์ เฟรมจึงถูกทิ้งทั้งหมด แล้ว **นึกว่าสวิตช์เสีย**'],
      q: {q: 'ข้อใดไม่ได้ตั้งใน stream', o: ['ขนาดเฟรม', 'อัตราส่ง', 'อุณหภูมิของสวิตช์'], a: 2, w: 'stream ตั้งพอร์ตต้นทางและปลายทาง ส่วนหัว ขนาดเฟรม อัตราส่ง และระยะเวลา ส่วนอุณหภูมิไม่ใช่ค่าของ stream'}},
    {t: 'ขนาดเฟรมและไบต์ที่ใช้บนสาย',
      say: ['ขนาดเฟรมคือจำนวนไบต์ของเฟรมหนึ่งเฟรม นับตั้งแต่ MAC ปลายทางไปจนจบ FCS ซึ่งเป็นรหัสตรวจความถูกต้องยาว 4 ไบต์ที่ท้ายเฟรม',
        'มาตรฐาน RFC 2544 ให้ทดสอบเจ็ดขนาด คือ 64, 128, 256, 512, 1024, 1280 และ 1518 ไบต์ ตัวเลขนี้รวม FCS ไว้แล้ว',
        'แต่บนสายจริง เฟรมไม่ได้ใช้แค่นั้น ดูแถบสีเทาที่นำหน้าเฟรมที่กำลังวิ่ง นั่นคือ preamble กับ SFD ยาว 8 ไบต์',
        'หลังเฟรมยังมีช่องว่างอีก 12 ไบต์ เรียกว่า IFG ช่องนี้ยาว 96 บิตเท่ากันทุกความเร็ว',
        'เฟรม 64 ไบต์จึงใช้สาย 64 บวก 8 บวก 12 เป็น 84 ไบต์ หรือ 672 บิต',
        'ถ้ายิงเฟรม 64 ไบต์เต็มสาย 100G ส่วนที่เป็นเฟรมจริงมีแค่ 64 ส่วน 84 หรือราว 76.2 เปอร์เซ็นต์ คือ 76.19 กิกะบิตต่อวินาที',
        'เพราะเหตุนี้หน้าสถิติของ IxNetwork จึงมีทั้งช่อง Tx L1 Rate ที่นับรวม preamble กับ IFG และช่อง Tx Rate ที่นับเฉพาะเฟรม ต้องอ่านให้ถูกช่อง',
        'สิ่งที่ต้องจำคือ เฟรมหนึ่งใช้สายเท่ากับขนาดเฟรมบวก 20 ไบต์เสมอ'],
      p: 'RFC 2544 ให้ทดสอบเฟรม **64, 128, 256, 512, 1024, 1280, 1518** ไบต์ ซึ่งรวม FCS 4 ไบต์แล้ว บนสายทุกเฟรมยังมี preamble กับ SFD 8 ไบต์นำหน้า และ IFG 12 ไบต์ตามหลัง เฟรมหนึ่งจึงใช้สาย **ขนาดเฟรม + 20 ไบต์**',
      kv: [['preamble + SFD', '8 ไบต์ นำหน้าทุกเฟรม'], ['IFG', '12 ไบต์ = 96 บิต ทุกความเร็ว'], ['เฟรม 64 ไบต์บนสาย', '84 ไบต์ = 672 บิต'], ['100G เฟรม 64 ไบต์', 'เป็นเฟรมจริง 76.2% = 76.19 Gb/s']],
      mis: ['อ่านช่อง `Tx Rate (bps)` สลับกับ `Tx L1 Rate (bps)` ทั้งที่ช่อง L1 **นับรวม preamble กับ IFG**'],
      q: {q: 'เฟรม 128 ไบต์ใช้สายกี่ไบต์', o: ['128 ไบต์', '136 ไบต์', '148 ไบต์'], a: 2, w: 'บวก preamble กับ SFD 8 ไบต์ และ IFG 12 ไบต์ ได้ 128 + 20 = 148 ไบต์'}},
    {t: 'line rate: ยิงได้กี่เฟรมต่อวินาที',
      say: ['line rate คือความเร็วเต็มของสาย เช่น 100G หรือ 800G คำถามที่ต้องตอบให้ได้คือ ที่ความเร็วนี้ยิงได้สูงสุดกี่เฟรมต่อวินาที',
        'สูตรคือเอาความเร็วสายหารด้วยขนาดเฟรมบวก 20 แล้วคูณ 8 เพื่อเปลี่ยนไบต์เป็นบิต',
        'ลองที่ 800G เฟรม 64 ไบต์ เอา 800,000 ล้านหารด้วย 672 จะได้ 1,190,476,190 เฟรมต่อวินาที หรือหนึ่งเฟรมทุก 0.84 นาโนวินาที',
        'ดูเฟรมที่วิ่งชิดกันบนสาย ยิ่งเฟรมเล็ก จำนวนเฟรมต่อวินาทีก็ยิ่งมาก ชิปสวิตช์ต้องตัดสินใจถี่ขึ้น เฟรม 64 ไบต์จึงเป็นงานที่หนักที่สุดของชิป',
        'ส่วนเฟรมใหญ่อย่าง 1518 ไบต์ มีจำนวนเฟรมน้อยกว่า แต่ใช้ทดสอบบัฟเฟอร์และแบนด์วิดท์ของสวิตช์',
        'ข้อผิดพลาดที่เจอบ่อยคือลืมบวก 20 ไบต์ ถ้าคิด 100G หารด้วย 64 คูณ 8 จะได้ 195 ล้านเฟรมต่อวินาที ซึ่งเป็นไปไม่ได้ ค่าจริงคือ 148.8 ล้าน',
        'ใน IxNetwork ตั้งอัตราส่งได้สี่แบบ คือเปอร์เซ็นต์ของ line rate เฟรมต่อวินาที บิตต่อวินาที และระยะห่างระหว่างเฟรม งานผ่านหรือไม่ผ่านในไลน์มักใช้ 100 เปอร์เซ็นต์',
        'เรื่องเวลา RFC 2544 ให้ยิงรอบละอย่างน้อย 60 วินาที ส่วน RFC 2889 แนะนำ 30 วินาที แต่เวลาที่ใช้จริงในไลน์ให้ดูใบงาน'],
      p: 'เฟรมต่อวินาทีสูงสุด = **ความเร็วสาย ÷ ((ขนาดเฟรม + 20) × 8)** ที่ 800G เฟรม 64 ไบต์ได้ 1,190,476,190 เฟรมต่อวินาที หรือหนึ่งเฟรมทุก 0.84 ns IxNetwork ตั้งอัตราได้ 4 แบบ คือ `percentLineRate` `framesPerSecond` `bitsPerSecond` และ `interPacketGap`',
      kv: [['100G เฟรม 64 B', '148,809,523 เฟรม/วินาที'], ['400G เฟรม 64 B', '595,238,095 เฟรม/วินาที'], ['800G เฟรม 1518 B', '65,019,505 เฟรม/วินาที'], ['ระยะเวลา', 'RFC 2544 อย่างน้อย 60 วินาที, RFC 2889 แนะนำ 30 วินาที']],
      mis: ['ลืมบวก 20 ไบต์ คิด 100G ÷ (64 × 8) ได้ 195 ล้านเฟรมต่อวินาที ซึ่งเป็นไปไม่ได้ ค่าจริงคือ **148.8 ล้าน**'],
      q: {q: 'ที่ 100G เฟรม 64 ไบต์ ยิงได้สูงสุดกี่เฟรมต่อวินาที', o: ['ราว 195.3 ล้าน', 'ราว 148.8 ล้าน', 'ราว 100 ล้าน'], a: 1, w: '100,000,000,000 ÷ ((64 + 20) × 8) = 148,809,523 เฟรมต่อวินาที'}},
    {t: 'ต่อพอร์ตแบบคู่ full mesh หรือ snake',
      say: ['ตั้ง stream เสร็จแล้ว ต้องเลือกว่าจะต่อพอร์ตเครื่องยิงเข้ากับสวิตช์แบบไหน แบบที่ใช้บ่อยมีสามแบบ',
        'แบบแรกคือคู่พอร์ต ดูเฟรมที่วิ่งจากพอร์ต 1/1 ไปออกที่ 1/3 และจาก 1/2 ไปออกที่ 1/4 แต่ละคู่แยกกัน ถ้ามีเฟรมหายก็รู้ทันทีว่าคู่ไหน',
        'แบบที่สองคือ full mesh ตาม RFC 2889 ทุกพอร์ตส่งหาทุกพอร์ตที่เหลือโดยวนทีละปลายทาง ชิปทั้งตัวจึงถูกทดสอบพร้อมกัน และแต่ละพอร์ตรับรวมเท่ากับที่ส่ง จึงไม่มีพอร์ตไหนล้น',
        'ข้อเสียของ full mesh คือต้องใช้พอร์ตเครื่องยิงเท่ากับจำนวนพอร์ตที่ทดสอบ',
        'แบบที่สามคือ snake เครื่องยิงต่อแค่พอร์ตแรกกับพอร์ตสุดท้ายของสวิตช์ ส่วนพอร์ตที่เหลือต่อสายสั้นเป็นคู่ คือ 2 กับ 3, 4 กับ 5 และ 6 กับ 7',
        'ดูกรอบเส้นประบนสวิตช์ เราตั้ง VLAN คู่ละหนึ่ง VLAN แต่ละ VLAN จึงมีแค่สองพอร์ต เฟรมต้องออกไปตามสายแล้ววนกลับเข้ามาจนผ่านครบทุกพอร์ต',
        'สองพอร์ตของเครื่องยิงต้องสลับ MAC ต้นทางกับปลายทางกัน สวิตช์จึงเรียนรู้ MAC ได้ ถ้าไม่สลับ สวิตช์จะส่งแบบ flood คือกระจายเฟรมไปทุกพอร์ตตลอดเวลา',
        'ข้อเสียของ snake คือเห็นแค่ยอดรวม ถ้ามีเฟรมหายต้องไปไล่ตัวนับของแต่ละพอร์ตบนสวิตช์ และ snake ไม่เหมาะกับการวัด latency'],
      p: '**คู่พอร์ต** ง่ายที่สุดและรู้ทันทีว่าคู่ไหนหาย **full mesh** (RFC 2889) ให้ทุกพอร์ตส่งหาทุกพอร์ตที่เหลือ แต่ต้องใช้พอร์ตเครื่องยิงเท่าพอร์ตที่ทดสอบ **snake** ใช้พอร์ตเครื่องยิงแค่สองพอร์ต ต่อสายพอร์ตที่เหลือเป็นคู่ และตั้ง **VLAN คู่ละหนึ่ง VLAN**',
      photos: [{f: 'tor_switch_cabled.jpg', t: 'สวิตช์ที่เสียบสายเต็มแผง สายมีป้ายสีขาวติดไว้ งาน snake ที่ต่อสายทุกพอร์ตก็หน้าตาแบบนี้ ป้ายช่วยให้ไล่ได้ว่าสายไหนต่อคู่ไหน'}, {f: 'qsfp_cables_plugged.jpg', t: 'สายเสียบเข้าพอร์ต QSFP เรียงกันทีละช่อง ต้องเสียบให้สุดและตรงกับชื่อพอร์ตในใบงาน'}],
      kv: [['snake ต่อเครื่องยิง', 'พอร์ตแรกกับพอร์ตสุดท้าย'], ['สายสั้น (สวิตช์ 8 พอร์ต)', '2↔3, 4↔5, 6↔7'], ['VLAN ของ snake', 'access VLAN คู่ละหนึ่ง VLAN มีแค่ 2 พอร์ต'], ['เฟรมของ snake', 'ไม่ติด tag และสลับ MAC ของสองพอร์ตเครื่องยิง']],
      mis: ['snake ใส่ทุกพอร์ตไว้ใน VLAN เดียว เฟรมจึง **กระจายไปทุกพอร์ต** และผลเพี้ยน', 'ไม่สลับ MAC สองฝั่ง สวิตช์จึงไม่เรียนรู้ MAC และ **ส่งแบบ flood ตลอด**'],
      q: {q: 'snake test บนสวิตช์ 8 พอร์ต ใช้พอร์ตเครื่องยิงกี่พอร์ต', o: ['2 พอร์ต', '4 พอร์ต', '8 พอร์ต'], a: 0, w: 'เครื่องยิงต่อแค่พอร์ตแรกกับพอร์ตสุดท้าย ส่วนพอร์ตที่เหลือต่อสายสั้นเป็นคู่'}}
  ],
  draw(api) {
    I = api.iso(25, 335, 180);
    const {box, fy, fx, text, P} = I;
    let s = I.grid(-10, 16, -2, 9);
    // traffic generator (appliance): light body, dark front panel, 4 QSFP-DD cages, status LCD, mgmt port on the side
    s += box(-8, 1, 0, 5, 4, 3, 'x6-gen') + fy(5, -7.9, -3.1, .2, 2.85, 'x6-face');
    for (let k = 0; k < 3; k++) s += fy(5, -7.5 + k * .35, -7.3 + k * .35, 2.35, 2.55, 'x6-led on" data-p="1');
    for (let i = 0; i < 4; i++) {
      const x = gx(i);
      s += fy(5, x, x + .95, .4, 1.3, 'x6-cage') + fy(5, x + .1, x + .85, .52, 1.18, 'x6-sock') + fy(5, x + .97, x + 1.12, .95, 1.25, 'x6-led" data-g="' + i);
      s += text(x + .48, 5, 1.42, gName(i), 'x6-pw', 2);
      s += `<polygon class="x6-hl" id="x6-hp${i}" points="${I.pts([[x - .12, 5, .25], [x + 1.07, 5, .25], [x + 1.07, 5, 1.45], [x - .12, 5, 1.45]])}"/>`;
    }
    s += fx(-3, 1.4, 2.1, .8, 1.4, 'x6-sock');
    s += `<polygon class="x6-hl" id="x6-hg" points="${I.pts([[-8.2, 5.1, -.05], [-2.8, 5.1, -.05], [-2.8, 5.1, 3.1], [-8.2, 5.1, 3.1]])}"/>`;
    s += text(-5.5, 1, 3, 'เครื่องยิง traffic', 'x6-nm', -40) + text(-5.5, 1, 3, 'chassis 1 การ์ด 1 พอร์ต 1 ถึง 4', 'x6-sb', -24);
    // switch under test
    s += box(0, 0, 0, 14, 5, 1.5, 'x6-sw');
    s += I.cbox(5.6, 1.1, 1.5, 2.8, 2.8, .18, '#1c1d20') + text(ASIC[0], ASIC[1], 1.7, 'ASIC', 'x6-atx', 4);
    for (let k = 0; k < 5; k++) s += I.line([5.8 + k * .6, 1.2, 1.69], [5.8 + k * .6, 3.8, 1.69], 'x6-hs');
    for (let j = 0; j < 8; j++) {
      const x = sx(j);
      s += fy(5, x, x + 1.35, .28, 1.16, 'x6-cage') + fy(5, x + .12, x + 1.23, .4, 1.04, 'x6-sock') + fy(5, x + 1.38, x + 1.55, .9, 1.1, 'x6-led" data-s="' + j);
      s += text(x + .68, 4.75, 1.5, String(j + 1), 'x6-pw', 4);
      s += `<polygon class="x6-hl" id="x6-hs${j}" points="${I.pts([[x - .12, 5, .14], [x + 1.47, 5, .14], [x + 1.47, 5, 1.3], [x - .12, 5, 1.3]])}"/>`;
    }
    [[0, 100], [2, 200], [4, 300], [6, 400]].forEach(([j, v]) => {
      s += `<g class="x6-vl" style="opacity:0"><polygon points="${I.pts([[sx(j) - .2, 5, .08], [sx(j + 1) + 1.55, 5, .08], [sx(j + 1) + 1.55, 5, 1.38], [sx(j) - .2, 5, 1.38]])}"/></g>`;
      s += `<g class="x6-vl" style="opacity:0">${text(sx(j) + 1.5, 3.9, 1.5, 'VLAN ' + v, 'x6-vlt', 4)}</g>`;
    });
    s += `<polygon class="x6-hl" id="x6-hsw" points="${I.pts([[-.2, 5.1, -.05], [14.2, 5.1, -.05], [14.2, 5.1, 1.7], [-.2, 5.1, 1.7]])}"/>`;
    s += text(11, 0, 1.5, 'สวิตช์ที่ทดสอบ', 'x6-nm', -24);
    // DAC cables: black twinax, silver plug and green pull tab at each end
    const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const [id, a] of Object.entries(CABS)) {
      const ends = [[a[0], a[1]], [a[a.length - 1], a[a.length - 2]]];
      s += `<g class="x6-cab" data-c="${id}"><polyline points="${I.pts(a)}"/>` + ends.map(([p, q]) => `<line class="x6-tab" ${xy(P, lerp(p, q, .2), lerp(p, q, .3))}/><line class="x6-plug" ${xy(P, p, lerp(p, q, .2))}/>`).join('') + '</g>';
    }
    // management LAN from the generator side port to the PC
    const [mx, my] = P(-3, 1.75, 1.1);
    s += `<polyline class="x6-lan" points="${mx.toFixed(1)},${my.toFixed(1)} ${(mx + 22).toFixed(1)},${(my - 14).toFixed(1)} ${(mx + 22).toFixed(1)},60 652,60 652,250 668,250"/>`;
    s += `<text class="x6-sb" x="${(mx + 60).toFixed(1)}" y="52">LAN สั่งงาน (management)</text>`;
    // PC monitor
    s += `<rect class="x6-bez" x="668" y="30" width="364" height="330" rx="8"/><rect class="x6-scrbg" x="${SX}" y="40" width="${SW}" height="310"/>`;
    s += `<rect class="x6-tbar" x="${SX}" y="40" width="${SW}" height="24"/><text class="x6-ttl" id="x6-ttl" x="${SX + 10}" y="57">IxNetwork</text>`;
    s += `<rect id="x6-flash" x="${SX + 4}" y="0" width="${SW - 8}" height="24" rx="3"/>`;
    s += `<g id="x6-scr" transform="translate(${SX},${SY})"></g>`;
    s += `<polygon class="x6-stand" points="825,360 875,360 885,396 815,396"/><rect class="x6-stand" x="780" y="396" width="140" height="10" rx="3"/>`;
    s += `<rect class="x6-hl" id="x6-hscr" x="664" y="26" width="372" height="338" rx="10"/>`;
    s += `<text class="x6-sb" x="850" y="426" text-anchor="middle">PC ที่เปิดโปรแกรมคุมเครื่องยิง</text>`;
    for (let k = 0; k < 30; k++) s += `<g class="x6-fr" style="opacity:0"><rect class="x6-p" x="-16" y="-13" width="6" height="10"/><rect class="x6-b" x="-10" y="-13" width="19" height="10"/><rect class="x6-c" x="9" y="-13" width="4" height="10"/></g>`;
    return s;
  },
  before(api, k) {
    POOL = api.qa('.x6-fr'); stopFlows(api); T = 0; simT = 0;
    api.chip(null); hl(api, []);
    if (k === 3) topoScene(api, topo); else topoScene(api, 'pair');
    liveB(api, k); SCRS[k](api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    simT = 0;
    if (k === 3) { topoScene(api, topo); FL = topoFlows(topo); }
    else if (k === 1) FL = [flow(via(0, 0, 2, 2), 4, {px: 120})];
    else FL = [flow(via(0, 0, 2, 2), 3, {px: 150})];
    onTick = a => countTick(a, k);
    const ep = ++EP;
    try { await ambient(api); } finally { if (ep === EP) { stopFlows(api); api.chip(null); hl(api, []); cabShow(api, TOPO[k === 3 ? topo : 'pair']); } }
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hl(api, ['x6-hg', 'x6-hsw']); chipS(api, 'ตั้งค่าในการ์ดด้านล่าง'); }
      if (i === 1) { hl(api, ['x6-hscr']); chipS(api, 'กดยิง แล้วเทียบตัวเลขกับที่คำนวณ'); }
      if (i === 2) { hl(api, ['x6-hs0']); chipP(api, spc(0), 0, -64, 'เฟรม 9000 เข้าพอร์ต MTU 1518: ถูกทิ้ง', 'bad'); }
      if (i === 3) { topoScene(api, 'snake', 'one'); hl(api, ['x6-hsw']); chipP(api, spc(4), -20, -70, 'VLAN เดียว: เฟรมกระจายทุกพอร์ต', 'bad'); }
      fire(labDemo(api, i));
      return;
    }
    const f = CUES[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ตั้งงานยิงเอง', run: 'ยิง traffic',
    photos: [{f: 'qsfp_cables_plugged.jpg', t: 'ก่อนยิงจริง ให้เช็กว่าสายเสียบเข้าพอร์ตถูกช่องตามใบงานทุกเส้น ไฟลิงก์ข้างพอร์ตต้องติด'}],
    say: ['ในห้องทดลองนี้ ให้ตั้งงานยิงเอง โดยเลือกวิธีต่อพอร์ต ขนาดเฟรม อัตราส่ง และค่าที่ตั้งบนสวิตช์',
      'กดยิงแล้วดูว่าเฟรมวิ่งไปทางไหน และจำนวนเฟรมที่ได้ตรงกับที่คำนวณไว้หรือไม่',
      'ลองตั้งเฟรม 9000 ไบต์กับพอร์ตที่มี MTU 1518 แล้วดูว่าเฟรมถูกทิ้งทั้งหมด ทั้งที่สวิตช์ไม่ได้เสีย',
      'จากนั้นลอง snake ที่ใส่ทุกพอร์ตไว้ใน VLAN เดียว หรือไม่สลับ MAC แล้วดูว่าเฟรมกระจายออกไปทุกพอร์ตอย่างไร'],
    enter(api) {
      POOL = api.qa('.x6-fr'); stopFlows(api); api.chip(null); hl(api, []); LB.res = null;
      topoScene(api, LB.topo, LB.vlan); labCard(api); api.side(labSide(api)); scrStream(api, LB);
      api.cardB('ตัวนับของเครื่องยิง', 'ระหว่างยิง', `<div class="mes"><table><thead><tr><th>ช่อง</th><th>เฟรม</th></tr></thead><tbody><tr><td>Tx</td><td class="x6-n" id="x6-ltx">0</td></tr><tr><td>Rx</td><td class="x6-n" id="x6-lrx">0</td></tr></tbody></table></div>`);
    },
    async go(api) {
      const o = labOutcome(); LB.res = null; api.side(labSide(api));
      topoScene(api, LB.topo, LB.vlan); FL = labFlows(); simT = 0; hl(api, []);
      const r = o.tx / LB.dur;
      onTick = () => { const t = Math.min(LB.dur, simT * LB.dur / 6), tx = Math.floor(r * t); const a = document.getElementById('x6-ltx'), b = document.getElementById('x6-lrx'); if (a) a.textContent = fmt(tx); if (b) b.textContent = o.rx == null ? 'เพี้ยน' : fmt(o.rx ? tx : 0); const lv = api.q('#x6-live'); if (lv) lv.textContent = fmt(tx); };
      chipS(api, `ยิง ${LB.size} B ${LB.rate}% นาน ${LB.dur} วินาที (เร่งให้ดู)`);
      const ep = ++EP;
      try { await runFor(api, 6000); } finally { if (ep === EP) stopFlows(api); }
      const a = document.getElementById('x6-ltx'), b = document.getElementById('x6-lrx'); if (a) a.textContent = fmt(o.tx); if (b) b.textContent = o.rx == null ? 'เพี้ยน' : fmt(o.rx);
      LB.res = o; api.side(labSide(api));
      if (o.k === 'mtu') chipP(api, spc(0), 0, -64, 'ทิ้งทุกเฟรม: เฟรมใหญ่กว่า MTU', 'bad');
      else if (o.k === 'vlan') chipP(api, spc(4), -20, -70, 'VLAN เดียว: ผลเพี้ยน', 'bad');
      else if (o.k === 'mac') chipP(api, spc(4), -20, -70, 'ไม่สลับ MAC: flood ตลอด', 'may');
      else chipS(api, `รับคืนครบ ${fmt(o.rx)} เฟรม`);
    }
  }
});
// short motion while the lab teacher talks
async function labDemo(api, i) {
  const ep = ++EP;
  if (i === 2) FL = [flow(cab(0, 0), 4, {px: 140, bad: 'all', cut: .9})];
  else if (i === 3) { FL = [flow(SNAKE(), 3, {px: 170})]; [1, 3, 5, 7].forEach(k => FL.push(flow([spc(0), ASIC, spc(k)], 1, {px: 120, c: 'r', off: k / 8}))); }
  else FL = LB.topo === 'snake' ? topoFlows('snake') : topoFlows('pair');
  try { await runFor(api, 7000); } finally { if (ep === EP) { stopFlows(api); if (i === 3) topoScene(api, LB.topo, LB.vlan); } }
}
function xy(P, a, b) { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`; }
}
