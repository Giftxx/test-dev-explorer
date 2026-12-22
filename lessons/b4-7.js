/* สรุปเครื่องมือทดสอบสวิตช์ · หน้า 7 อ่านผล traffic test
   Facts: TestBench/handbook/summary5/p07_tgen_result.py (setup numbers from p06_tgen_setup.py)
   Real computation: Frames Delta and Loss % = (Tx − Rx) × 100 ÷ Tx at full precision vs 3 decimals,
   frame time on the wire (size × 8 ÷ rate) = gap between the two RFC 1242 latency definitions, min/avg/max of 20 trials,
   Ethernet FCS (CRC-32) recomputed after a bit flip, RFC 2544 frame-loss-rate sweep (100% down in 10% steps until two zero-loss trials),
   frames still inside the switch when the reading is taken too early (frames/s × latency). */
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
    el.setAttribute('class', 'x7-fr ' + f.c + (bad ? ' bad' : ''));
    el.style.opacity = f.cut != null && bad && t > f.cut ? 0 : 1;
    api.at(el, ptAt(f.pp, t));
  }
  for (; u < POOL.length; u++) POOL[u].style.opacity = 0;
  blink(api);
  onTick?.(api, dt);
}
let blinkN = 0;
function blink(api) { if (++blinkN % 6) return; api.qa('.x7-led.on').forEach(e => e.classList.toggle('dim', Math.random() < .45)); }
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { const d = (k - last) * 1600; last = k; tick(api, d); }); } while (talking()); }
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; tick(api, d); }); }
function stopFlows(api) { FL = []; onTick = null; POOL.forEach(e => { e.style.opacity = 0; }); }

/* ---------- scene helpers ---------- */
const hl = (api, ids) => api.qa('.x7-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const cabShow = (api, ids, lit = []) => api.qa('.x7-cab').forEach(e => { e.style.display = ids.includes(e.dataset.c) ? '' : 'none'; e.classList.toggle('lit', lit.includes(e.dataset.c)); });
const leds = (api, gens, sws) => { api.qa('.x7-led').forEach(e => { const on = e.dataset.p ? true : e.dataset.g != null ? gens.includes(+e.dataset.g) : sws.includes(+e.dataset.s); e.classList.toggle('on', on); e.classList.remove('dim'); }); };
const vlans = (api, v, bad) => { api.qa('.x7-vl').forEach(e => { e.style.opacity = v ? 1 : 0; e.classList.toggle('bad', !!bad); }); };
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
const tx = (x, y, s, c = '', a = 'start') => `<text class="x7-st ${c}" x="${x}" y="${y}" text-anchor="${a}">${TDX.api.esc(s)}</text>`;
function scr(api, html, title) { api.q('#x7-scr').innerHTML = html; if (title) api.q('#x7-ttl').textContent = title; }
const btns = (attr, list, cur, lab = v => v) => list.map(v => `<button data-${attr}="${v}" aria-pressed="${v === cur}">${lab(v)}</button>`).join('');
function xy(P, a, b) { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`; }

/* ---------- maths ---------- */
const CT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = CT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const hex = (n, w = 2) => n.toString(16).padStart(w, '0').toUpperCase();
const pct = x => { if (!x) return '0'; const d = Math.min(12, Math.max(3, -Math.floor(Math.log10(Math.abs(x))) + 1)); return x.toFixed(d); };
const num = s => { const v = String(s).replace(/[,\s]/g, ''); return /^\d+$/.test(v) ? Number(v) : NaN; };
const LAT = 812;   // ns, sample store-and-forward latency (page 07 example table)

/* ---------- state ---------- */
const S0 = {tx: '8,928,571,380', rx: '8,928,571,140'};
let lG = 100, lSize = 1518, spikes = true;
let pay = 'TB frame', flip = false;
let cap = 72, swSize = 64, sweepN = 99;
const LB = {clear: true, wait: true, dirty: false, g: 100, size: 64, res: null};

/* ---------- screen pages ---------- */
function statRows(rows, extra = '') {
  let s = '', y = 20;
  rows.forEach(r => {
    const d = r.t - r.r, line = (k, v, c) => { const o = tx(30, y, k, 's') + tx(R, y, v, c + ' s', 'end'); y += 19; return o; };
    s += tx(14, y, r.p, 'y s'); y += 20;
    s += line('Tx Frames', fmt(r.t), 'w') + line('Rx Frames', fmt(r.r), d ? 'r' : 'w') + (extra ? line(extra, String(r.x ?? 0), d ? 'r' : 'w') : '');
    s += line('Frames Delta', fmt(d), d ? 'r' : 'w') + line('Loss %', r.t ? (d * 100 / r.t).toFixed(3) : '0.000', d ? 'y' : 'w');
    y += 8;
  });
  STY = y;
  return s;
}
let STY = 0;
function scrStats(api, rows, foot, title = 'Traffic Item Statistics (ตัวอย่าง)') {
  scr(api, statRows(rows) + (foot || ''), title);
}
function scrLat(api, samples) {
  const ser = lSize * 8 / lG, W = 300, k = W / (ser * 2 + 260);
  const x0 = 14, inA = x0, inB = x0 + ser * k, outA = inB + 120 * k, outB = outA + ser * k;
  let s = tx(14, 20, `${lG}G เฟรม ${lSize} B เข้าสายนาน ${ser.toFixed(1)} ns`, 'm');
  s += `<rect class="x7-bin" x="${inA.toFixed(1)}" y="34" width="${(inB - inA).toFixed(1)}" height="16"/>` + tx(inA + 4, 46, 'ขาเข้า', 'k s');
  s += `<rect class="x7-bout" x="${outA.toFixed(1)}" y="62" width="${(outB - outA).toFixed(1)}" height="16"/>` + tx(outA + 4, 74, 'ขาออก', 'k s');
  s += `<line class="x7-sf" x1="${inB.toFixed(1)}" y1="90" x2="${outA.toFixed(1)}" y2="90"/>` + tx(inB, 106, 'store-and-forward', 'g s');
  s += `<line class="x7-ct" x1="${inA.toFixed(1)}" y1="120" x2="${outA.toFixed(1)}" y2="120"/>` + tx(inA, 136, 'cut-through (bit forwarding)', 'b s');
  s += `<line class="x7-cur" id="x7-cur" x1="${x0}" y1="30" x2="${x0}" y2="124"/>`;
  const mx = Math.max(...samples), mn = Math.min(...samples), av = samples.reduce((a, b) => a + b, 0) / samples.length, top = Math.max(mx, 900);
  samples.forEach((v, i) => { const h = v / top * 80; s += `<rect class="x7-lb ${v > av * 1.5 ? 'hi' : ''}" id="x7-lb${i}" x="${(14 + i * 15.8).toFixed(1)}" y="${(240 - h).toFixed(1)}" width="11" height="${h.toFixed(1)}"/>`; });
  s += tx(14, 262, `min ${mn}  avg ${av.toFixed(0)}  max ${mx} ns`, 'y s') + tx(14, 166, '20 ครั้ง (ตัวอย่าง)', 'm');
  scr(api, s, 'Latency (ns)');
}
function scrSweep(api, upto = 99) {
  const rows = sweep(), X = p => 40 + (p - 10) / 90 * (R - 56), Y = l => 200 - l / Math.max(5, rows[0].loss) * 150;
  let s = `<line class="x7-ax" x1="40" y1="200" x2="${R}" y2="200"/><line class="x7-ax" x1="40" y1="200" x2="40" y2="40"/>` + tx(14, 30, 'หาย %', 'm');
  const shown = rows.slice(0, upto + 1);
  if (shown.length > 1) s += `<polyline class="x7-ln" points="${shown.map(r => `${X(r.rate).toFixed(1)},${Y(r.loss).toFixed(1)}`).join(' ')}"/>`;
  shown.forEach(r => { s += `<circle class="x7-pt ${r.loss ? '' : 'ok'}" cx="${X(r.rate).toFixed(1)}" cy="${Y(r.loss).toFixed(1)}" r="5"/>` + tx(X(r.rate), 218, r.rate + '%', 's', 'middle'); });
  s += tx(14, 30 + 214, `สวิตช์ตัวอย่างส่งต่อได้สูงสุด ${cap}%`, 'm');
  const thr = rows.find(r => !r.loss);
  if (upto >= rows.length - 1 && thr) s += tx(14, 268, `throughput ≈ ${thr.rate}% ของ line rate (ไม่หายเลย)`, 'g s');
  scr(api, s, 'Frame loss rate (RFC 2544)');
}

/* ---------- RFC 2544 frame-loss sweep on a sample switch ---------- */
function sweep() {
  const out = []; let zero = 0;
  for (let rate = 100; rate >= 10 && zero < 2; rate -= 10) {
    const offered = Math.floor(fps(100, swSize) * rate / 100) * 60, got = rate > cap ? Math.floor(offered * cap / rate) : offered;
    const loss = (offered - got) * 100 / offered; out.push({rate, offered, got, loss}); zero = loss ? 0 : zero + 1;
  }
  return out;
}
function latSamples() {
  const a = []; for (let i = 0; i < 20; i++) a.push(LAT + ((i * 7) % 5) - 2 + (spikes && (i === 6 || i === 14) ? 2400 : 0));
  return a;
}
function frameBytes(msg) {
  const data = [...new TextEncoder().encode(msg)].slice(0, 46);
  const b = [2, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 1, 0x08, 0x00, ...data];
  while (b.length < 60) b.push(0);
  return b;
}

/* ---------- cards ---------- */
function cardLoss(api) {
  const t = num(S0.tx), r = num(S0.rx), ok = !isNaN(t) && !isNaN(r) && t > 0 && r <= t, d = ok ? t - r : 0, loss = ok ? d * 100 / t : 0;
  api.cardA('Tx, Rx, Frames Delta และ Loss %', 'แก้ตัวเลขได้ ค่าเริ่มต้นคือตัวอย่างจากหน้า 7', `<div class="x7-form">
   <label>Tx Frames<input id="x7-tx" value="${TDX.api.esc(S0.tx)}" inputmode="numeric" autocomplete="off"></label>
   <label>Rx Frames<input id="x7-rx" value="${TDX.api.esc(S0.rx)}" inputmode="numeric" autocomplete="off"></label></div>
   ${ok ? `<div class="kv x7-kv"><div>Frames Delta</div><div><b class="${d ? 'x7-hot' : ''}">${fmt(d)}</b> เฟรม</div>
   <div>Loss % เต็ม</div><div>${pct(loss)}%</div><div>จอแสดง 3 ตำแหน่ง</div><div>${loss.toFixed(3)}% ${loss.toFixed(3) === '0.000' && d ? api.res('ดูเหมือนไม่หาย', 'may') : ''}</div>
   <div>ตัดสินจาก Delta</div><div>${d ? api.res(`หาย ${fmt(d)} เฟรม`, 'bad') : api.res('ไม่มีเฟรมหาย', 'ok')}</div></div>
   <p class="defnote">(${fmt(t)} − ${fmt(r)}) × 100 ÷ ${fmt(t)} = ${pct(loss)}%</p>` : '<p class="defnote"><b class="x7-hot">ใส่ตัวเลขจำนวนเต็ม และ Rx ต้องไม่มากกว่า Tx</b></p>'}`);
  api.A.oninput = e => {
    const id = e.target.id; if (id !== 'x7-tx' && id !== 'x7-rx') return;
    S0[id === 'x7-tx' ? 'tx' : 'rx'] = e.target.value; const pos = e.target.selectionStart;
    cardLoss(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos);
  };
}
function cardLat(api) {
  const ser = lSize * 8 / lG, a = latSamples(), av = a.reduce((x, y) => x + y, 0) / 20;
  api.cardA('latency สองนิยาม และ 20 ครั้ง', 'คำนวณจริง ค่า latency เป็นตัวอย่าง', `<div class="defs">${btns('g', SPEEDS, lG, v => v + 'G')}</div>
   <div class="defs" style="padding-top:0">${btns('s', [64, 512, 1518], lSize, v => v + ' B')}<button data-k="1" aria-pressed="${spikes}">มีช่วงที่ค่าพุ่ง</button></div>
   <div class="kv x7-kv"><div>เฟรมเข้าสายนาน</div><div>${lSize} × 8 ÷ ${lG} = <b>${ser.toFixed(2)} ns</b></div>
   <div>ถ้าวัดเหตุการณ์เดียวกัน</div><div>cut-through ได้มากกว่า store-and-forward ${ser.toFixed(2)} ns</div>
   <div>20 ครั้ง</div><div>min ${Math.min(...a)} avg ${av.toFixed(0)} <b class="${spikes ? 'x7-hot' : ''}">max ${Math.max(...a)}</b> ns</div></div>
   <p class="defnote">${spikes ? 'ค่าเฉลี่ยขยับขึ้นไม่มาก แต่ max สูงกว่าหลายเท่า ถ้าดูแค่ avg จะไม่เห็นช่วงที่ค่าพุ่ง' : 'ไม่มีช่วงที่พุ่ง min avg max จึงใกล้กัน'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g],[data-s],[data-k]'); if (!b) return; if (b.dataset.g) lG = +b.dataset.g; else if (b.dataset.s) lSize = +b.dataset.s; else spikes = !spikes; cardLat(api); scrLat(api, latSamples()); };
}
function cardCrc(api) {
  const b = frameBytes(pay), fcs = crc32(b), rx = b.slice(); if (flip) rx[20] ^= 0x04;
  const got = crc32(rx), ok = got === fcs;
  api.cardA('ผู้รับคำนวณ CRC-32 ใหม่', 'คำนวณจริง', `<label class="x7-sl">ข้อมูลในเฟรม <input id="x7-pay" value="${TDX.api.esc(pay)}" maxlength="40" autocomplete="off"></label>
   <div class="x7-bytes">${rx.map((x, i) => `<i class="${i < 12 ? 'm' : i < 14 ? 't' : 'd'} ${flip && i === 20 ? 'f' : ''}">${hex(x)}</i>`).join('')}<i class="c">${hex(fcs, 8)}</i></div>
   <div class="defs" style="padding-top:4px"><button id="x7-flip" aria-pressed="${flip}">${flip ? 'บิตเพี้ยนอยู่ (กดเพื่อแก้กลับ)' : 'ทำให้ 1 บิตเพี้ยนระหว่างทาง'}</button></div>
   <div class="kv x7-kv"><div>FCS ที่ส่งมา</div><div><code>${hex(fcs, 8)}</code></div><div>ผู้รับคำนวณได้</div><div><code>${hex(got, 8)}</code> ${ok ? api.res('ตรง เฟรมดี', 'ok') : api.res('ไม่ตรง CRC error', 'bad')}</div></div>
   <p class="defnote">${ok ? 'ลองแก้ข้อความแค่ตัวเดียว แล้ว FCS จะเปลี่ยนทั้งชุด' : 'บิตเดียวที่เพี้ยนทำให้ CRC ไม่ตรง เฟรมนี้ไม่ถูกนับเป็นเฟรมที่รับได้ จึงโผล่ใน Frames Delta ด้วย'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x7-pay') return; pay = e.target.value; const pos = e.target.selectionStart; cardCrc(api); const el = document.getElementById('x7-pay'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { if (e.target.closest('#x7-flip')) { flip = !flip; cardCrc(api); } };
}
function cardSweep(api) {
  const rows = sweep(), thr = rows.find(r => !r.loss);
  api.cardA('frame loss rate ตาม RFC 2544', 'สวิตช์ตัวอย่าง เลื่อนแถบแล้วดูผลแต่ละรอบ', `<label class="x7-sl">สวิตช์ส่งต่อได้สูงสุด <input id="x7-cap" type="range" min="40" max="100" value="${cap}"> <b>${cap}% (ตัวอย่าง)</b></label>
   <div class="defs" style="padding-top:0">${btns('s', [64, 512, 1518], swSize, v => v + ' B')}</div>
   <div class="mes"><table class="x7-tb"><thead><tr><th>อัตรา</th><th>ส่ง (60 วินาที)</th><th>รับ</th><th>หาย %</th></tr></thead><tbody>
   ${rows.map(r => `<tr class="${r.loss ? 'bad' : ''}"><td>${r.rate}%</td><td>${fmt(r.offered)}</td><td>${fmt(r.got)}</td><td>${r.loss ? r.loss.toFixed(2) : '0'}</td></tr>`).join('')}</tbody></table></div>
   <p class="defnote">เริ่ม 100% ลดทีละ 10% หยุดเมื่อไม่หายสองรอบติดกัน ${thr ? `อัตราแรกที่ไม่หายคือ <b>${thr.rate}%</b>` : ''}</p>`);
  api.A.oninput = e => { if (e.target.id === 'x7-cap') { cap = +e.target.value; cardSweep(api); scrSweep(api); document.getElementById('x7-cap').focus(); } };
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { swSize = +b.dataset.s; cardSweep(api); scrSweep(api); } };
}
const CARDS = [cardLoss, cardLat, cardCrc, cardSweep];

/* ---------- card B and live counters ---------- */
function counterB(api, cols) {
  api.cardB('ตัวนับของเครื่องยิง', 'นับตามอัตรา 100G เฟรม 64 ไบต์', `<div class="mes"><table class="x7-tb"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody id="x7-cb"></tbody></table></div>`);
}
function setB(rows) { const tb = document.getElementById('x7-cb'); if (tb) tb.innerHTML = rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join(''); }
const R64 = fps(100, 64);
let FLsave = [];
function liveStats(api, k) {
  const tt = (simT * 5) % 70, t = Math.min(60, tt), n = Math.floor(R64 * t);
  FL = tt > 60 ? [] : FLsave;
  if (k === 0) {
    const lost = Math.floor(240 * t / 60), rows = [{p: '1/1→1/2', t: n, r: n}, {p: '1/2→1/1', t: n, r: n - lost}];
    scrStats(api, rows, tx(14, 244, tt > 60 ? 'หยุดยิงแล้ว รอ 2 วินาทีก่อนอ่าน' : `ยิงอยู่ วินาทีที่ ${t.toFixed(0)} จาก 60`, tt > 60 ? 'g' : 'm') + tx(14, 266, '100G เฟรม 64 ไบต์ (ตัวอย่าง)', 'm'));
    setB([['1/1', fmt(n), fmt(n), '0'], ['1/2', fmt(n), fmt(n - lost), `<b class="x7-hot">${fmt(lost)}</b>`]]);
  } else if (k === 2) {
    const crc = Math.floor(240 * t / 60);
    scr(api, statRows([{p: '1/1→1/2', t: n, r: n - crc, x: fmt(crc)}], 'CRC') + tx(14, 160, 'เฟรมเสีย = CRC error และไม่นับเป็น Rx', 'm') + tx(14, 186, `Frames Delta = ${fmt(crc)} เท่ากับ CRC`, 'r s'), 'Port Statistics: 1/2 (ตัวอย่าง)');
    setB([['1/2', fmt(n - crc), `<b class="x7-hot">${fmt(crc)}</b>`, `<b class="x7-hot">${fmt(crc)}</b>`]]);
  }
}

/* ---------- scene helpers ---------- */
const dirty = (api, v) => { api.q('#x7-dirt').style.opacity = v ? 1 : 0; };
const PAIR = () => [flow(via(0, 0, 1, 1), 3, {px: 150}), flow(via(1, 1, 0, 0), 3, {px: 150, c: 'g', off: .17, bad: m => m === 1, cut: .5})];
function crcFlows() { return [flow([...cab(0, 0), ASIC, spc(1)], 3, {px: 150}), flow(rev(cab(1, 1)), 3, {px: 110, bad: m => m === 1, off: .1})]; }
function sweepFlows(rate) {
  const lossFrac = rate > cap ? (rate - cap) / rate : 0, n = Math.max(2, Math.round(rate / 12)), bad = Math.round(lossFrac * n);
  return [flow(via(0, 0, 1, 1), n, {px: 120 + rate, bad: m => m < bad, cut: .5})];
}
async function runSweep(api) {
  const rows = sweep();
  for (let i = 0; i < rows.length; i++) {
    sweepN = i; scrSweep(api, i); FL = sweepFlows(rows[i].rate);
    chipP(api, ASIC, 30, -40, `ยิง ${rows[i].rate}%: หาย ${rows[i].loss ? rows[i].loss.toFixed(1) : 0}%`, rows[i].loss ? 'bad' : '');
    await api.sleep(2600);
  }
}

/* ---------- cues ---------- */
const CUES = [
  [a => { hl(a, ['x7-hscr']); chipS(a, 'ส่งออก (Tx) เทียบรับกลับ (Rx)'); },
   a => { hl(a, ['x7-hp0', 'x7-hp1']); cabShow(a, TOPO.pair, ['g0', 'g1']); chipP(a, spc(1), 0, -60, '1/1 → 1/2 และ 1/2 → 1/1'); },
   a => { cabShow(a, TOPO.pair); hl(a, ['x7-hscr']); chipP(a, ASIC, 30, -40, 'เฟรมสีแดงหายที่สวิตช์ Delta เพิ่ม', 'bad'); },
   a => { chipS(a, 'Loss % = (ส่ง − รับ) × 100 ÷ ส่ง'); },
   a => { S0.tx = '8,928,571,380'; S0.rx = '8,928,571,140'; cardLoss(a); chipS(a, '8,928,571,380 ส่ง แถวสองหาย 240'); },
   a => { chipS(a, 'จริง 0.0000027% แต่จอแสดง 0.000', 'may'); },
   a => { hl(a, ['x7-hsw']); chipP(a, ASIC, 30, -40, 'throughput = อัตราสูงสุดที่ไม่หายเลย'); },
   a => { hl(a, ['x7-hscr']); chipS(a, 'ตัดสินจาก Frames Delta เสมอ'); }],
  [a => { hl(a, ['x7-hs0', 'x7-hs1']); chipP(a, ASIC, 30, -40, 'latency = เวลาที่เฟรมใช้ผ่านสวิตช์'); },
   a => { hl(a, ['x7-hs0', 'x7-hs1']); FL = [flow(via(0, 0, 1, 1), 2, {px: 120, c: 'w'})]; chipP(a, spc(1), 0, -60, 'จับเวลาตอนเข้า และตอนออก'); },
   a => { hl(a, ['x7-hscr']); chipS(a, 'store-and-forward: บิตสุดท้ายเข้า → บิตแรกออก'); fire(flashScr(a, [106])); },
   a => { chipS(a, 'cut-through: บิตแรกเข้า → บิตแรกออก'); fire(flashScr(a, [136])); },
   a => { lG = 100; lSize = 1518; cardLat(a); scrLat(a, latSamples()); chipS(a, `1518 B ที่ 100G เข้าสายนาน ${(1518 * 8 / 100).toFixed(1)} ns`, 'may'); },
   a => { hl(a, ['x7-hp0']); chipP(a, gpc(0), -30, -48, 'ยิง 120 วินาที ติดป้ายหลังวินาทีที่ 60 ซ้ำ 20 ครั้ง'); },
   a => { hl(a, ['x7-hscr']); spikes = true; cardLat(a); scrLat(a, latSamples()); chipS(a, 'avg กลบค่าที่พุ่ง ต้องดู max ด้วย', 'bad'); fire(pulseBars(a)); },
   a => { chipS(a, 'ดู min avg max และบอกว่าใช้นิยามไหน'); }],
  [a => { hl(a, ['x7-hscr']); chipS(a, 'ท้ายเฟรม: FCS 4 ไบต์ (CRC-32)'); },
   a => { chipS(a, 'ตรง = เฟรมดี ไม่ตรง = CRC error'); flip = true; cardCrc(a); },
   a => { dirty(a, true); hl(a, ['x7-hs1', 'x7-hp1']); chipP(a, spc(1), -20, -60, 'หัวสายสกปรก: บิตเพี้ยน', 'bad'); },
   a => { hl(a, ['x7-hscr']); chipS(a, 'CRC เพิ่ม และ Delta เพิ่มเท่ากัน', 'bad'); },
   a => { hl(a, ['x7-hp1', 'x7-hs1']); chipP(a, spc(1), -20, -60, 'สาย หัวต่อ โมดูล หรือ lane'); },
   a => { hl(a, ['x7-hp1', 'x7-hsw']); chipP(a, ASIC, 30, -40, 'ดูสองฝั่ง: CRC เครื่องยิง + RX_ERR, FEC_UNCORR'); },
   a => { hl(a, ['x7-hsw']); chipP(a, ASIC, 30, -40, 'RFC 2889: ห้ามส่งต่อเฟรมเสีย ใหญ่เกิน เล็กเกิน'); },
   a => { fire(clean(a)); chipP(a, spc(1), -20, -60, 'ส่องและเช็ดหัวสายก่อนโทษสวิตช์'); }],
  [a => { hl(a, ['x7-hscr']); chipS(a, 'RFC 2544: 6 การทดสอบ'); },
   a => { chipS(a, 'ทุกขนาดเฟรม 64 ถึง 1518 · IxNetwork QuickTest'); },
   a => { cap = 72; cardSweep(a); fire(runSweep(a)); },
   a => { hl(a, ['x7-hsw']); },
   a => { hl(a, ['x7-hscr']); },
   a => { chipS(a, 'throughput: หายเมื่อไหร่ลดอัตรา รอบสุดท้ายยิงเต็ม 60 วินาที'); },
   a => { FL = [flow(via(0, 0, 1, 1), 10, {px: 300})]; chipS(a, 'back-to-back 2 วินาที × 50 · recovery 110% → 50% · reset ตัดไฟ 10 วินาที'); },
   a => { hl(a, []); chipS(a, 'เกณฑ์ผ่านจริง: ดูใบงาน ถามพี่ที่หน้างาน', 'may'); }]
];
async function flashScr(api, ys) {
  const r = api.q('#x7-flash'); if (!r) return;
  for (const y of ys) { r.setAttribute('y', SY + y - 18); await api.tween(700, (e, k) => r.style.opacity = (Math.sin(k * Math.PI) * .9).toFixed(2)); }
  r.style.opacity = 0;
}
async function pulseBars(api) { for (let r = 0; r < 3; r++) for (const i of [6, 14]) { const b = api.q('#x7-lb' + i); if (!b) return; b.classList.add('pl'); await api.sleep(300); b.classList.remove('pl'); } }
async function clean(api) { await api.sleep(1500); dirty(api, false); FLsave = [flow(via(0, 0, 1, 1), 3, {px: 150})]; }
function curTick(api) { const c = api.q('#x7-cur'); if (!c) return; const x = (14 + (simT * 90) % 300).toFixed(1); c.setAttribute('x1', x); c.setAttribute('x2', x); }

/* ---------- lab ---------- */
function labOutcome() {
  const r = fps(LB.g, LB.size), tx = r * 60, fly = LB.wait ? 0 : Math.round(r * LAT * 1e-9), crc = LB.dirty ? 240 : 0;
  const prevT = LB.clear ? 0 : tx, prevR = LB.clear ? 0 : tx - 240;
  const T = tx + prevT, Rr = tx - fly - crc + prevR;
  return {r, tx, fly, crc, prevT, prevR, T, R: Rr, d: T - Rr};
}
function labCard(api) {
  const tg = (id, on, a, b) => `<button data-t="${id}" aria-pressed="${on}">${on ? a : b}</button>`;
  api.cardA('ยิง 60 วินาที แล้วอ่านผล', 'ตั้งขั้นตอน แล้วกดยิง', `<div class="defs">${btns('g', SPEEDS, LB.g, v => v + 'G')}${btns('s', [64, 512, 1518], LB.size, v => v + ' B')}</div>
   <div class="defs" style="padding-top:0">${tg('clear', LB.clear, 'ล้างสถิติก่อนยิง', 'ไม่ล้างสถิติ (รอบก่อนหาย 240)')}${tg('wait', LB.wait, 'หยุดแล้วรอ 2 วินาทีค่อยอ่าน', 'อ่านทันทีที่กดหยุด')}${tg('dirty', LB.dirty, 'หัวสาย 1/2 สกปรก', 'หัวสายสะอาด')}</div>
   <p class="defnote">สวิตช์ในห้องนี้ไม่ทำเฟรมหายเอง latency ${LAT} ns (ตัวอย่าง) ตัวเลขที่ต่างจากศูนย์จึงมาจากขั้นตอนที่เลือกทั้งหมด</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-g],[data-s],[data-t]'); if (!b) return;
    if (b.dataset.g) LB.g = +b.dataset.g; else if (b.dataset.s) LB.size = +b.dataset.s; else LB[b.dataset.t] = !LB[b.dataset.t];
    LB.res = null; labCard(api); dirty(api, LB.dirty); api.side(labSide(api));
  };
}
function labSide(api) {
  const o = LB.res;
  if (!o) return `<div class="blk stepc"><h3><i>1</i>อ่านผลรอบ 60 วินาที</h3><p>ตั้งว่าจะล้างสถิติไหม จะรอ 2 วินาทีหลังหยุดไหม และสายสะอาดไหม แล้วกด <b>ยิง 60 วินาที</b> ดูว่า Frames Delta มาจากอะไร</p></div>
    <div class="blk"><div class="kv"><div>ก่อนยิง</div><div>ส่ง learning frame ให้สวิตช์รู้จัก MAC แล้วรอ 2 วินาที</div><div>หลังหยุด</div><div>รออย่างน้อย 2 วินาทีให้เฟรมที่ค้างในสวิตช์มาถึง</div><div>นับ</div><div>เฉพาะเฟรมทดสอบ ไม่นับ keep-alive</div></div></div>`;
  const why = [];
  if (o.prevT) why.push(`ไม่ได้ล้างสถิติ ตัวเลขรอบก่อนปนมา Tx เพิ่ม ${fmt(o.prevT)} และ Delta เพิ่ม 240`);
  if (o.fly) why.push(`อ่านทันทีที่หยุด เฟรม ${fmt(o.fly)} เฟรมยังวิ่งอยู่ในสวิตช์ (${fmt(o.r)} เฟรม/วินาที × ${LAT} ns) จึงนับเป็นหายทั้งที่ไม่ได้หาย`);
  if (o.crc) why.push(`หัวสายสกปรก CRC error ${o.crc} เฟรม เฟรมเสียไม่นับเป็น Rx จึงโผล่ใน Delta`);
  const loss = o.d * 100 / o.T;
  return `<div class="blk stepc"><h3><i>${o.d ? '!' : '✓'}</i>${o.d ? `Delta = ${fmt(o.d)} เฟรม` : 'Delta = 0 ไม่มีเฟรมหาย'}</h3><p>${o.d ? 'ดูว่าแต่ละส่วนของ Delta มาจากไหน' : 'ล้างสถิติ รอ 2 วินาที และสายสะอาด ตัวเลขจึงเชื่อถือได้'}</p></div>
    <div class="blk"><div class="kv"><div>Tx Frames</div><div>${fmt(o.T)}</div><div>Rx Frames</div><div>${fmt(o.R)}</div><div>CRC</div><div>${o.crc}</div>
    <div>Loss % จอ</div><div>${loss.toFixed(3)}</div><div>Loss % เต็ม</div><div>${pct(loss)}</div></div></div>
    ${why.length ? `<div class="blk miss"><h4>Delta มาจาก</h4><ul>${why.map(w => `<li>${w}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-7',
  title: 'อ่านผล traffic test',
  sub: 'ตัวเลขบนหน้าสถิติคือหลักฐานว่าสวิตช์ผ่านหรือไม่ผ่าน ถ้าอ่านผิดช่องหรืออ่านผิดจังหวะ **บอร์ดที่เสียจะหลุดไป หรือบอร์ดที่ดีจะถูกตีว่าเสีย**',
  cap: 'เครื่องยิงต่อสวิตช์แบบคู่พอร์ต จอทางขวาคือหน้าสถิติ ตัวเลขเป็นตัวอย่าง',
  alt: 'เครื่องยิง traffic ต่อสวิตช์ และจอแสดงหน้าสถิติ Tx Rx Delta',
  view: [1040, 470],
  css: `

#scene .x7-gen.ft{fill:light-dark(#e4e7ea,#5c636c)}#scene .x7-gen.fl{fill:light-dark(#c9ced3,#4b5159)}#scene .x7-gen.fr{fill:light-dark(#b3b9c0,#3e434a)}#scene .x7-gen{stroke:#5d646b}
#scene .x7-face{fill:#2b2f34;stroke:#15181b;stroke-width:1}
#scene .x7-sw.ft{fill:light-dark(#3a3f45,#454b53)}#scene .x7-sw.fl{fill:light-dark(#2c3035,#383d44)}#scene .x7-sw.fr{fill:light-dark(#23262a,#2e3238)}#scene .x7-sw{stroke:#15181b}
#scene .x7-cage{fill:#b9bfc6;stroke:#5c6167;stroke-width:1}#scene .x7-sock{fill:#101214;stroke:#5c6167;stroke-width:.8}
#scene .x7-led{fill:#2c3a2f;stroke:#111;stroke-width:.6}#scene .x7-led.on{fill:#37d067}#scene .x7-led.on.dim{fill:#1f7a3c}
#scene .x7-lcd{fill:#16324f;stroke:#0b1520;stroke-width:1}
#scene .x7-lcdt{font:600 10px var(--mono);fill:#bfe0ff}
#scene .x7-asic{fill:#1c1d20;stroke:#7d848c;stroke-width:1}
#scene .x7-atx{font:600 12px var(--mono);fill:#e8ecef}
#scene .x7-hs{stroke:#7d848c;stroke-width:1.2}
#scene .x7-cab{fill:none;stroke:#17191c;stroke-width:4.2;stroke-linejoin:round;stroke-linecap:round}
#scene .x7-cab.lit{stroke:var(--y)}
#scene .x7-plug{stroke:#c9ced6;stroke-width:7;stroke-linecap:butt}
#scene .x7-tab{stroke:#33c26b;stroke-width:5;stroke-linecap:butt}
#scene .x7-lan{fill:none;stroke:#2e6fd8;stroke-width:2.5;stroke-dasharray:6 4}
#scene .x7-pl{font:600 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:3px}
#scene .x7-pw{font:600 9.5px var(--mono);fill:#e8ecef}
#scene .x7-nm{font:600 14px var(--sans);fill:var(--ink)}
#scene .x7-sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x7-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x7-hl.on{opacity:1}
#scene .x7-vl{fill:none;stroke:#2e6fd8;stroke-width:1.6;stroke-dasharray:5 3;transition:opacity .3s}
#scene .x7-vl.bad{stroke:var(--r)}#scene .x7-vl.pulse{stroke-width:4}
#scene .x7-vlt{font:600 10.5px var(--mono);fill:#8fb8ff}
#scene .x7-fr{transition:opacity .2s}
#scene .x7-fr rect{stroke:#3a2900;stroke-width:.6}
#scene .x7-fr .x7-p{fill:#9aa1a8}#scene .x7-fr .x7-b{fill:var(--y)}#scene .x7-fr .x7-c{fill:#d23a3a}
#scene .x7-fr.g .x7-b{fill:#37b864}#scene .x7-fr.b .x7-b{fill:#5b8def}#scene .x7-fr.v .x7-b{fill:#a070e0}#scene .x7-fr.w .x7-b{transform:scaleX(1.9)}
#scene .x7-fr.r .x7-b{fill:#f08a3c}#scene .x7-fr.bad .x7-b{fill:var(--r)}
#scene .x7-bez{fill:#1b1e22;stroke:#0c0d0f;stroke-width:1.5}
#scene .x7-scrbg{fill:#0e1620}#scene .x7-tbar{fill:#23303d}
#scene .x7-ttl{font:600 12px var(--sans);fill:#cfe0ff}
#scene .x7-st{font:500 13px var(--mono);fill:#9fb3c8}
#scene .x7-st.w{fill:#e8ecef}#scene .x7-st.y{fill:#f4c64e;font-weight:700}#scene .x7-st.g{fill:#7ee0a0}#scene .x7-st.m{fill:#9fb3c8;font-family:var(--sans)}
#scene .x7-st.k{fill:#20262b;font-weight:700}
#scene .x7-st.big{font:700 22px var(--mono);fill:#f4c64e}#scene .x7-st.huge{font:700 30px var(--mono);fill:#f4c64e}
#scene .x7-sl{stroke:#2f3d4b;stroke-width:1}
#scene .x7-wpre{fill:#9aa1a8}#scene .x7-wbd{fill:#f4c64e}#scene .x7-wfcs{fill:#d23a3a}#scene .x7-wifg{fill:none;stroke:#8a96a3;stroke-dasharray:3 3}
#scene #x7-flash{fill:#f4c64e;opacity:0}
#scene .x7-stand{fill:#2a2e33}
.x7-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px 10px;font-size:14px}
.x7-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x7-big{font:600 28px/1.2 var(--mono);padding:4px 16px 6px;color:var(--blue)}
.x7-big small{font:500 14px var(--sans);color:var(--ink2)}
.x7-bar{display:flex;margin:4px 16px 8px;height:34px;font:600 12px var(--mono)}
.x7-bar span{display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;border:1px solid var(--line);min-width:18px}
.x7-bar .pre{background:#c9ced3;color:#222}.x7-bar .bd{background:#ffe9a8;color:#5a4300}.x7-bar .fcs{background:#d23a3a;color:#fff}.x7-bar .ifg{background:transparent;color:var(--ink2);border-style:dashed}
.x7-kv{padding:0 16px 8px}
.x7-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 6px}
.x7-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x7-form select{height:40px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--sans);padding:0 8px}
.x7-n{font-family:var(--mono);text-align:right}
b.x7-hot{color:var(--r)}
.x7-tb th:last-child{text-align:right}
@media (max-width:560px){.x7-form{grid-template-columns:1fr}}

#scene .x7-st.s{font-size:11.5px}#scene .x7-st.r{fill:#ff8080;font-weight:700}#scene .x7-st.b{fill:#8fb8ff}
#scene .x7-bin{fill:#5b8def}#scene .x7-bout{fill:#37b864}
#scene .x7-sf{stroke:#7ee0a0;stroke-width:3}#scene .x7-ct{stroke:#8fb8ff;stroke-width:3}
#scene .x7-cur{stroke:#f4c64e;stroke-width:1.5;stroke-dasharray:3 2}
#scene .x7-lb{fill:#5b8def}#scene .x7-lb.hi{fill:#ff8080}#scene .x7-lb.pl{fill:#f4c64e}
#scene .x7-ax{stroke:#566;stroke-width:1.2}#scene .x7-ln{fill:none;stroke:#8fb8ff;stroke-width:2.2}
#scene .x7-pt{fill:#0e1620;stroke:#ff8080;stroke-width:2}#scene .x7-pt.ok{stroke:#7ee0a0;fill:#1d4a30}
#scene .x7-dirt{fill:#8a5a2b}#scene .x7-dcab{fill:none;stroke:var(--r);stroke-width:4;stroke-dasharray:7 5}
#scene #x7-dirt{transition:opacity .3s}
.x7-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 6px}
.x7-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x7-form input,.x7-sl input:not([type=range]){height:42px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 15px var(--mono);padding:0 10px;min-width:0}
.x7-kv{padding:0 16px 8px}
b.x7-hot{color:var(--r)}
.x7-bytes{display:flex;flex-wrap:wrap;gap:3px;padding:6px 16px}
.x7-bytes i{font:500 12px var(--mono);font-style:normal;padding:1px 3px;background:var(--soft)}
.x7-bytes i.m{background:#dfe6ff;color:#1b2a7a}.x7-bytes i.t{background:#ece2ff;color:#4b2a8a}.x7-bytes i.d{background:#fff1cc;color:#6b4a00}
.x7-bytes i.c{background:#d23a3a;color:#fff}.x7-bytes i.f{outline:2px solid var(--r)}
.x7-tb td,.x7-tb th{text-align:right;font-family:var(--mono)}.x7-tb td:first-child,.x7-tb th:first-child{text-align:left;width:auto}
@media (max-width:560px){.x7-form{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'Tx เทียบ Rx และ Frames Delta',
      say: ['หลังยิงเสร็จ หน้าที่ของเราคืออ่านหน้าสถิติให้ถูก ตัวเลขแรกที่ต้องดูคือจำนวนเฟรมที่ส่งออกไป เทียบกับจำนวนเฟรมที่รับกลับมา',
        'ดูเฟรมที่วิ่งออกจากพอร์ต 1/1 ผ่านสวิตช์ไปเข้าพอร์ต 1/2 และอีกชุดที่วิ่งสวนกลับ ช่อง Tx Frames บนจอนับเฟรมที่ส่งออก ส่วนช่อง Rx Frames นับเฟรมที่รับกลับ',
        'ช่อง Frames Delta คือผลต่างของสองตัวเลขนี้ ดูแถวที่สอง เฟรมสีแดงบางเฟรมหายไปที่สวิตช์ ค่า Delta จึงค่อย ๆ เพิ่มขึ้น',
        'Loss เปอร์เซ็นต์คิดจากจำนวนที่ส่งลบจำนวนที่รับ คูณ 100 แล้วหารด้วยจำนวนที่ส่ง เป็นสูตรเดียวกับใน RFC 2544',
        'ตัวอย่างนี้ยิง 100G เฟรม 64 ไบต์นาน 60 วินาที ส่งไป 8,928,571,380 เฟรม แต่แถวที่สองหายไป 240 เฟรม',
        'Loss จริงคือ 0.0000027 เปอร์เซ็นต์ แต่ถ้าหน้าจอแสดงทศนิยมแค่สามตำแหน่ง เราจะเห็นเป็น 0.000 ทั้งที่มีเฟรมหายจริง',
        'ตามนิยามใน RFC 1242 throughput คืออัตราสูงสุดที่ไม่มีเฟรมหายเลย หายแค่เฟรมเดียวก็ยังไม่ใช่ 100 เปอร์เซ็นต์',
        'สิ่งที่ต้องจำคือ ให้ตัดสินจาก Frames Delta ซึ่งเป็นจำนวนเฟรมเสมอ อย่าตัดสินจาก Loss เปอร์เซ็นต์ที่ถูกปัดแล้ว'],
      p: '**Tx Frames** คือเฟรมที่เครื่องยิงส่งออก **Rx Frames** คือเฟรมที่รับกลับ และ **Frames Delta** คือส่วนต่าง Loss % = (ส่ง − รับ) × 100 ÷ ส่ง ตาม RFC 1242 throughput คืออัตราสูงสุดที่ **ไม่มีเฟรมหายเลย** จึงต้องตัดสินจาก Frames Delta',
      photos: [{f: 'qsfp_cables_plugged.jpg', t: 'สายที่เสียบเข้าพอร์ตเรียงกัน ก่อนอ่านผลให้เช็กว่าสายเสียบตรงชื่อพอร์ตในใบงาน ไม่อย่างนั้นสถิติที่อ่านจะเป็นของคู่อื่น'}],
      kv: [['Frames Delta', 'Tx Frames − Rx Frames'], ['Loss %', '(ส่ง − รับ) × 100 ÷ ส่ง'], ['หาย 240 จาก 8,928,571,380', 'Loss = 0.0000027% จอ 3 ตำแหน่งแสดง 0.000 (ตัวอย่าง)'], ['ก่อนอ่านผล', 'หยุดยิงแล้วรออย่างน้อย 2 วินาที']],
      mis: ['ดูแค่ Loss % ที่ปัดแล้ว **ไม่ดู Frames Delta**', 'ไม่ล้างสถิติก่อนรอบใหม่ ตัวเลขของรอบก่อนจึงปนมา'],
      q: {q: 'ส่ง 1,000,000 เฟรม รับ 999,990 เฟรม Loss % เท่าไร', o: ['0.001%', '0.01%', '0.1%'], a: 0, w: '(1,000,000 − 999,990) × 100 ÷ 1,000,000 = 10 × 100 ÷ 1,000,000 = 0.001%'}},
    {t: 'latency: เวลาที่เฟรมใช้ผ่านสวิตช์',
      say: ['latency คือเวลาที่เฟรมใช้เดินทางผ่านสวิตช์ หน่วยที่ใช้มักเป็นนาโนวินาที หรือ ns',
        'ดูเฟรมที่วิ่งเข้าพอร์ต 1 แล้วออกทางพอร์ต 2 เครื่องยิงจับเวลาตอนเฟรมเข้าและตอนเฟรมออก',
        'RFC 1242 มีนิยามสองแบบ แบบแรกคือ store-and-forward ซึ่งจับเวลาตั้งแต่บิตสุดท้ายของเฟรมเข้าไป จนถึงบิตแรกที่ออกมา',
        'แบบที่สองคือ cut-through หรือ bit forwarding ซึ่งจับเวลาตั้งแต่บิตแรกที่เข้าไป จนถึงบิตแรกที่ออกมา ใน IxNetwork เลือกได้ว่าจะใช้โหมดไหน',
        'สองแบบนี้ให้ตัวเลขไม่เท่ากัน เฟรม 1518 ไบต์ที่ 100G ใช้เวลาเข้าสายราว 121 นาโนวินาที ถ้าวัดเหตุการณ์เดียวกัน แบบ cut-through จะได้มากกว่าเท่านี้ รายงานจึงต้องบอกเสมอว่าใช้นิยามไหน',
        'ตาม RFC 2544 ให้ยิงที่อัตรา throughput อย่างน้อย 120 วินาที ติดป้ายเฟรมหนึ่งเฟรมหลังวินาทีที่ 60 แล้วจับเวลา และทำซ้ำอย่างน้อย 20 ครั้งแล้วเอาค่าเฉลี่ย',
        'ดูแท่งกราฟ 20 ครั้งบนจอ บางครั้งค่าพุ่งขึ้นเป็นช่วง ๆ ถ้าดูแค่ค่าเฉลี่ย ค่าที่พุ่งนี้จะถูกกลบจนมองไม่เห็น',
        'สิ่งที่ต้องจำคือ ดู latency ทั้ง min, avg และ max และอย่าเอาค่าแบบ store-and-forward ไปเทียบกับสเปกที่เขียนแบบ cut-through'],
      p: 'latency คือเวลาที่เฟรมใช้ผ่านสวิตช์ หน่วยมักเป็น ns ให้ดูทั้ง min, avg และ max RFC 1242 มีสองนิยาม **store-and-forward** จับจากบิตสุดท้ายที่เข้าถึงบิตแรกที่ออก และ **cut-through** จับจากบิตแรกที่เข้าถึงบิตแรกที่ออก รายงานต้องบอกว่าใช้แบบไหน',
      kv: [['IxNetwork', 'เลือกโหมด `storeForward` หรือ `cutThrough`'], ['RFC 2544', 'ยิงที่อัตรา throughput อย่างน้อย 120 วินาที'], ['จับเวลา', 'ติดป้ายเฟรมหลังวินาทีที่ 60 ซ้ำอย่างน้อย 20 ครั้งแล้วเฉลี่ย'], ['เวลาที่เฟรมเข้าสาย', 'ขนาดเฟรม × 8 ÷ ความเร็ว เช่น 1518 B ที่ 100G = 121.4 ns']],
      mis: ['ดูแค่ latency เฉลี่ย ค่า max ที่ **พุ่งเป็นช่วง ๆ ถูกกลบ**', 'เอา latency แบบ store-and-forward ไปเทียบกับสเปกที่เขียนแบบ cut-through'],
      q: {q: 'store-and-forward จับเวลาจากจุดไหนถึงจุดไหน', o: ['บิตแรกเข้า ถึงบิตแรกออก', 'บิตสุดท้ายเข้า ถึงบิตแรกออก', 'บิตแรกเข้า ถึงบิตสุดท้ายออก'], a: 1, w: 'store-and-forward ตาม RFC 1242 จับจากบิตสุดท้ายของเฟรมที่เข้า ถึงบิตแรกที่ออก ส่วน cut-through จับจากบิตแรกที่เข้า'}},
    {t: 'CRC error และเฟรมเสีย',
      say: ['ท้ายเฟรมทุกเฟรมมี FCS ยาว 4 ไบต์ ผู้ส่งคำนวณค่านี้จากข้อมูลทั้งเฟรมด้วยวิธีที่เรียกว่า CRC-32',
        'ผู้รับคำนวณ CRC ใหม่จากข้อมูลที่ได้รับ แล้วเทียบกับ FCS ถ้าตรงกันแปลว่าเฟรมดี ถ้าไม่ตรงเรียกว่า CRC error',
        'ดูสายระหว่างพอร์ต 2 ของสวิตช์กับพอร์ต 1/2 หัวสายเส้นนี้สกปรก เฟรมที่ผ่านบางเฟรมจึงมีบิตเพี้ยนและกลายเป็นสีแดง',
        'ตัวนับ CRC ของพอร์ตรับบนจอเพิ่มขึ้น และเพราะเฟรมเสียไม่ถูกนับเป็นเฟรมที่รับได้ ค่า Frames Delta จึงเพิ่มขึ้นเท่ากัน',
        'CRC error ส่วนใหญ่มาจากสาย หัวต่อ โมดูล หรือ lane ที่สัญญาณไม่ดี ไม่ได้แปลว่าชิปสวิตช์เสียเสมอไป',
        'ให้ดูทั้งสองฝั่ง คือช่อง CRC ของพอร์ตรับบนเครื่องยิง และตัวนับของสวิตช์อย่าง RX_ERR กับ FEC_UNCORR',
        'RFC 2889 ยังทดสอบด้วยว่าสวิตช์ต้องไม่ส่งต่อเฟรมเสีย เฟรมที่ใหญ่เกิน หรือเฟรมที่เล็กเกินออกไป',
        'ถ้า CRC ขึ้นที่พอร์ตเดียว ให้ส่องและเช็ดหัวสายก่อน แล้วค่อยสงสัยสวิตช์'],
      p: 'ปลายทุกเฟรมมี **FCS 4 ไบต์** ผู้รับคำนวณ CRC-32 ใหม่แล้วเทียบกับ FCS ถ้าไม่ตรงแปลว่าบิตเพี้ยนระหว่างทาง ส่วนใหญ่มาจากสาย หัวต่อ โมดูล หรือ lane ที่สัญญาณไม่ดี **เฟรมเสียไม่นับเป็นเฟรมที่รับได้** จึงโผล่ใน Frames Delta ด้วย',
      photos: [{f: 'fibre_inspection_scope.jpg', t: 'กล้องส่องหัวไฟเบอร์ เสียบหัวสายที่ปลายขวา แล้วมองทางช่องตาด้านซ้าย ถ้า CRC ขึ้นที่พอร์ตเดียว ให้ส่องและเช็ดหัวสายก่อนโทษสวิตช์'}],
      kv: [['ฝั่งเครื่องยิง', 'ช่อง CRC ของพอร์ตรับ'], ['ฝั่งสวิตช์', '`RX_ERR` และ `FEC_UNCORR`'], ['RFC 2889', 'สวิตช์ต้องไม่ส่งต่อเฟรมเสีย เฟรมใหญ่เกิน หรือเล็กเกิน'], ['CRC ขึ้นที่พอร์ตเดียว', 'ส่องและเช็ดหัวสายก่อน']],
      mis: ['CRC ขึ้นที่พอร์ตเดียวแล้ว **โทษสวิตช์ทันที** โดยยังไม่ได้ส่องและเช็ดหัวสาย'],
      q: {q: 'เฟรมที่ CRC ไม่ตรง ถูกนับอย่างไร', o: ['นับเป็นเฟรมที่รับได้ตามปกติ', 'ไม่นับเป็นเฟรมที่รับได้ จึงโผล่ใน Frames Delta', 'ไม่มีผลกับตัวเลขใดเลย'], a: 1, w: 'เฟรมเสียไม่นับเป็น Rx ค่า Delta จึงเพิ่มเท่ากับจำนวน CRC error'}},
    {t: 'ชุดทดสอบ RFC 2544',
      say: ['RFC 2544 คือชุดการทดสอบมาตรฐานสำหรับอุปกรณ์เครือข่าย มีทั้ง throughput, latency, frame loss rate, back-to-back, system recovery และ reset',
        'ทุกการทดสอบทำกับทุกขนาดเฟรมตั้งแต่ 64 ถึง 1518 ไบต์ เครื่องยิงสมัยนี้มีชุดนี้สำเร็จรูป ซึ่ง IxNetwork เรียกว่า QuickTest',
        'ดูการทดสอบ frame loss rate บนจอ เริ่มยิงที่ 100 เปอร์เซ็นต์ของ line rate ก่อน สวิตช์ตัวอย่างนี้ส่งต่อไม่ทัน เฟรมสีแดงจึงหายที่ชิป',
        'จากนั้นลดอัตราลงทีละ 10 เปอร์เซ็นต์แล้วยิงใหม่ ยิ่งอัตราต่ำ เฟรมก็หายน้อยลง',
        'เมื่อไม่มีเฟรมหายติดกันสองรอบก็หยุดได้ จุดในกราฟคือผลของแต่ละรอบ',
        'การหา throughput ใช้หลักเดียวกัน คือหายเมื่อไหร่ให้ลดอัตราแล้วยิงใหม่ และรอบสุดท้ายต้องยิงเต็ม 60 วินาที',
        'ส่วน back-to-back ยิงเป็นช่วงรอบละอย่างน้อย 2 วินาทีซ้ำ 50 ครั้ง system recovery ยิง 110 เปอร์เซ็นต์แล้วลดเหลือ 50 และ reset แบบตัดไฟจะตัดไฟ 10 วินาที',
        'เกณฑ์ผ่านจริงของไลน์ เช่นหายได้กี่เฟรมหรือ latency ได้เท่าไร ให้ดูใบงานและถามพี่ที่หน้างาน'],
      p: 'RFC 2544 มี Throughput, Latency, Frame loss rate, Back-to-back, System recovery และ Reset ทดสอบทุกขนาดเฟรม 64 ถึง 1518 ไบต์ Frame loss rate เริ่มที่ 100% แล้ว **ลดทีละ 10% จนไม่หายสองรอบติดกัน** IxNetwork เรียกชุดสำเร็จรูปนี้ว่า QuickTest',
      kv: [['Throughput', 'หายเมื่อไหร่ลดอัตราแล้วยิงใหม่ รอบสุดท้ายยิงเต็ม 60 วินาที'], ['Back-to-back', 'รอบละอย่างน้อย 2 วินาที ซ้ำ 50 ครั้ง'], ['System recovery', 'ยิง 110% แล้วลดเหลือ 50%'], ['Reset', 'แบบตัดไฟ ตัด 10 วินาที']],
      mis: ['เกณฑ์ผ่านจริงของไลน์ (หายได้กี่เฟรม latency เท่าไร) ต้อง **ดูใบงานและถามพี่ที่หน้างาน** อย่าเดาเอง'],
      q: {q: 'การทดสอบ frame loss rate หยุดลดอัตราเมื่อไร', o: ['ทันทีที่เห็นเฟรมหาย', 'เมื่อไม่มีเฟรมหายสองรอบติดกัน', 'เมื่อยิงครบ 10 รอบ'], a: 1, w: 'RFC 2544 ให้เริ่มที่ 100% แล้วลดทีละ 10% จนไม่มีเฟรมหายสองรอบติดกัน'}}
  ],
  draw(api) {
    I = api.iso(25, 335, 180);
    const {box, fy, fx, text, P} = I;
    let s = I.grid(-10, 16, -2, 9);
    // traffic generator (appliance): light body, dark front panel, 4 QSFP-DD cages, status LCD, mgmt port on the side
    s += box(-8, 1, 0, 5, 4, 3, 'x7-gen') + fy(5, -7.9, -3.1, .2, 2.85, 'x7-face');
    for (let k = 0; k < 3; k++) s += fy(5, -7.5 + k * .35, -7.3 + k * .35, 2.35, 2.55, 'x7-led on" data-p="1');
    for (let i = 0; i < 4; i++) {
      const x = gx(i);
      s += fy(5, x, x + .95, .4, 1.3, 'x7-cage') + fy(5, x + .1, x + .85, .52, 1.18, 'x7-sock') + fy(5, x + .97, x + 1.12, .95, 1.25, 'x7-led" data-g="' + i);
      s += text(x + .48, 5, 1.42, gName(i), 'x7-pw', 2);
      s += `<polygon class="x7-hl" id="x7-hp${i}" points="${I.pts([[x - .12, 5, .25], [x + 1.07, 5, .25], [x + 1.07, 5, 1.45], [x - .12, 5, 1.45]])}"/>`;
    }
    s += fx(-3, 1.4, 2.1, .8, 1.4, 'x7-sock');
    s += `<polygon class="x7-hl" id="x7-hg" points="${I.pts([[-8.2, 5.1, -.05], [-2.8, 5.1, -.05], [-2.8, 5.1, 3.1], [-8.2, 5.1, 3.1]])}"/>`;
    s += text(-5.5, 1, 3, 'เครื่องยิง traffic', 'x7-nm', -40) + text(-5.5, 1, 3, 'chassis 1 การ์ด 1 พอร์ต 1 ถึง 4', 'x7-sb', -24);
    // switch under test
    s += box(0, 0, 0, 14, 5, 1.5, 'x7-sw');
    s += I.cbox(5.6, 1.1, 1.5, 2.8, 2.8, .18, '#1c1d20') + text(ASIC[0], ASIC[1], 1.7, 'ASIC', 'x7-atx', 4);
    for (let k = 0; k < 5; k++) s += I.line([5.8 + k * .6, 1.2, 1.69], [5.8 + k * .6, 3.8, 1.69], 'x7-hs');
    for (let j = 0; j < 8; j++) {
      const x = sx(j);
      s += fy(5, x, x + 1.35, .28, 1.16, 'x7-cage') + fy(5, x + .12, x + 1.23, .4, 1.04, 'x7-sock') + fy(5, x + 1.38, x + 1.55, .9, 1.1, 'x7-led" data-s="' + j);
      s += text(x + .68, 4.75, 1.5, String(j + 1), 'x7-pw', 4);
      s += `<polygon class="x7-hl" id="x7-hs${j}" points="${I.pts([[x - .12, 5, .14], [x + 1.47, 5, .14], [x + 1.47, 5, 1.3], [x - .12, 5, 1.3]])}"/>`;
    }
    [[0, 100], [2, 200], [4, 300], [6, 400]].forEach(([j, v]) => {
      s += `<g class="x7-vl" style="opacity:0"><polygon points="${I.pts([[sx(j) - .2, 5, .08], [sx(j + 1) + 1.55, 5, .08], [sx(j + 1) + 1.55, 5, 1.38], [sx(j) - .2, 5, 1.38]])}"/></g>`;
      s += `<g class="x7-vl" style="opacity:0">${text(sx(j) + 1.5, 3.9, 1.5, 'VLAN ' + v, 'x7-vlt', 4)}</g>`;
    });
    s += `<polygon class="x7-hl" id="x7-hsw" points="${I.pts([[-.2, 5.1, -.05], [14.2, 5.1, -.05], [14.2, 5.1, 1.7], [-.2, 5.1, 1.7]])}"/>`;
    s += text(11, 0, 1.5, 'สวิตช์ที่ทดสอบ', 'x7-nm', -24);
    // DAC cables: black twinax, silver plug and green pull tab at each end
    const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const [id, a] of Object.entries(CABS)) {
      const ends = [[a[0], a[1]], [a[a.length - 1], a[a.length - 2]]];
      s += `<g class="x7-cab" data-c="${id}"><polyline points="${I.pts(a)}"/>` + ends.map(([p, q]) => `<line class="x7-tab" ${xy(P, lerp(p, q, .2), lerp(p, q, .3))}/><line class="x7-plug" ${xy(P, p, lerp(p, q, .2))}/>`).join('') + '</g>';
    }
    // management LAN from the generator side port to the PC
    const [mx, my] = P(-3, 1.75, 1.1);
    s += `<polyline class="x7-lan" points="${mx.toFixed(1)},${my.toFixed(1)} ${(mx + 22).toFixed(1)},${(my - 14).toFixed(1)} ${(mx + 22).toFixed(1)},60 652,60 652,250 668,250"/>`;
    s += `<text class="x7-sb" x="${(mx + 60).toFixed(1)}" y="52">LAN สั่งงาน (management)</text>`;
    // PC monitor
    s += `<rect class="x7-bez" x="668" y="30" width="364" height="330" rx="8"/><rect class="x7-scrbg" x="${SX}" y="40" width="${SW}" height="310"/>`;
    s += `<rect class="x7-tbar" x="${SX}" y="40" width="${SW}" height="24"/><text class="x7-ttl" id="x7-ttl" x="${SX + 10}" y="57">IxNetwork</text>`;
    s += `<rect id="x7-flash" x="${SX + 4}" y="0" width="${SW - 8}" height="24" rx="3"/>`;
    s += `<g id="x7-scr" transform="translate(${SX},${SY})"></g>`;
    s += `<polygon class="x7-stand" points="825,360 875,360 885,396 815,396"/><rect class="x7-stand" x="780" y="396" width="140" height="10" rx="3"/>`;
    s += `<rect class="x7-hl" id="x7-hscr" x="664" y="26" width="372" height="338" rx="10"/>`;
    s += `<text class="x7-sb" x="850" y="426" text-anchor="middle">PC ที่เปิดโปรแกรมคุมเครื่องยิง</text>`;
    // dirty connector on the 1/2 cable (CRC step)
    { const a = CABS.g1, [ex, ey] = P(...a[a.length - 1].map((v, i) => v + (a[a.length - 2][i] - v) * .25));
      s += `<g id="x7-dirt" style="opacity:0"><polyline class="x7-dcab" points="${I.pts(a)}"/><ellipse class="x7-dirt" cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="9" ry="5"/></g>`; }
    for (let k = 0; k < 30; k++) s += `<g class="x7-fr" style="opacity:0"><rect class="x7-p" x="-16" y="-13" width="6" height="10"/><rect class="x7-b" x="-10" y="-13" width="19" height="10"/><rect class="x7-c" x="9" y="-13" width="4" height="10"/></g>`;
    return s;
  },
  before(api, k) {
    POOL = api.qa('.x7-fr'); stopFlows(api); T = 0; simT = 0; FLsave = [];
    api.chip(null); hl(api, []); topoScene(api, 'pair'); dirty(api, k === 2);
    if (k === 0) { counterB(api, ['พอร์ตรับ', 'Tx', 'Rx', 'Delta']); liveStats(api, 0); }
    else if (k === 2) { counterB(api, ['พอร์ตรับ', 'Rx', 'CRC', 'Delta']); flip = false; liveStats(api, 2); }
    else if (k === 1) { api.cardB('ค่าที่จอ', '20 ครั้ง (ตัวอย่าง)', `<div class="kv x7-kv">${latSamples().map((v, i) => i % 5 ? '' : `<div>ครั้งที่ ${i + 1}–${i + 5}</div><div>${latSamples().slice(i, i + 5).join('  ')} ns</div>`).join('')}</div>`); scrLat(api, latSamples()); }
    else { api.cardB('ชุดทดสอบ RFC 2544', 'ตามหน้า 7', `<div class="mes"><table><thead><tr><th>การทดสอบ</th><th>วัดอะไร</th><th>กติกาสำคัญ</th></tr></thead><tbody>${[['Throughput', 'อัตราสูงสุดที่ไม่หายเลย', 'หายเมื่อไหร่ลดอัตราแล้วยิงใหม่ รอบสุดท้ายยิงเต็ม 60 วินาที'], ['Latency', 'เวลาผ่านสวิตช์', 'ยิงที่อัตรา throughput 120 วินาที ซ้ำ 20 ครั้ง'], ['Frame loss rate', '% หายในแต่ละอัตรา', 'เริ่ม 100% ลดทีละ 10% จนไม่หาย 2 รอบติด'], ['Back-to-back', 'burst ยาวสุดที่ไม่หาย', 'รอบละอย่างน้อย 2 วินาที ซ้ำ 50 ครั้ง'], ['System recovery', 'ฟื้นจากโหลดเกินเร็วแค่ไหน', 'ยิง 110% แล้วลดเหลือ 50%'], ['Reset', 'กลับมาส่งต่อหลังรีเซ็ตเร็วแค่ไหน', 'แบบตัดไฟ ตัด 10 วินาที']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>`); scrSweep(api); }
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    simT = 0;
    if (k === 0) { FLsave = PAIR(); onTick = a => liveStats(a, 0); }
    else if (k === 2) { FLsave = crcFlows(); onTick = a => liveStats(a, 2); }
    else if (k === 1) { FL = [flow(via(0, 0, 1, 1), 2, {px: 120, c: 'w'})]; onTick = curTick; }
    else { FL = sweepFlows(100); scrSweep(api, 0); }
    FL = FLsave.length ? FLsave : FL;
    const ep = ++EP;
    try { await ambient(api); } finally { if (ep === EP) { stopFlows(api); api.chip(null); hl(api, []); cabShow(api, TOPO.pair); } }
  },
  cue(api, step, i) {
    if (step === 'lab') {
      const msgs = [['x7-hscr', 'ยิง 60 วินาที แล้วอ่านหน้าสถิติ'], ['x7-hscr', 'ไม่ล้างสถิติ: รอบก่อนปนมา'], ['x7-hsw', 'อ่านทันที: เฟรมยังอยู่ในสวิตช์'], ['x7-hp1', 'หัวสายสกปรก: CRC และ Delta ขึ้นพร้อมกัน']];
      hl(api, [msgs[i][0]]); chipS(api, msgs[i][1], i ? 'may' : '');
      if (i === 3) dirty(api, true);
      const ep = ++EP; FL = i === 3 ? crcFlows() : PAIR();
      fire(runFor(api, 7000).finally(() => { if (ep === EP) { stopFlows(api); dirty(api, LB.dirty); } }));
      return;
    }
    const f = CUES[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'อ่านผลรอบ 60 วินาที', run: 'ยิง 60 วินาที',
    photos: [{f: 'fibre_inspection_scope.jpg', t: 'ถ้า Delta มาจาก CRC ที่พอร์ตเดียว งานถัดไปคือเอากล้องส่องหัวไฟเบอร์แบบนี้ไปส่องหัวสายของพอร์ตนั้น'}],
    say: ['ในห้องทดลองนี้ เรายิง 60 วินาทีหนึ่งรอบ แล้วอ่านหน้าสถิติเหมือนทำงานจริง',
      'ลองไม่ล้างสถิติก่อนยิง แล้วดูว่าตัวเลขของรอบก่อนปนเข้ามาอย่างไร',
      'ลองอ่านผลทันทีที่กดหยุดโดยไม่รอ 2 วินาที แล้วดูว่า Delta ไม่เป็นศูนย์ทั้งที่ไม่มีเฟรมหาย เพราะเฟรมยังวิ่งอยู่ในสวิตช์',
      'สุดท้ายลองใช้สายที่หัวสกปรก แล้วดูว่า CRC กับ Delta ขึ้นพร้อมกัน'],
    enter(api) {
      POOL = api.qa('.x7-fr'); stopFlows(api); api.chip(null); hl(api, []); LB.res = null;
      topoScene(api, 'pair'); dirty(api, LB.dirty); labCard(api); api.side(labSide(api));
      counterB(api, ['ช่อง', 'ค่า']); setB([['Tx Frames', '0'], ['Rx Frames', '0']]);
      scrStats(api, [{p: '1/1→1/2', t: 0, r: 0}], tx(14, 150, 'กดยิง 60 วินาที', 'm'));
    },
    async go(api) {
      const o = labOutcome(); LB.res = null; api.side(labSide(api)); hl(api, []); dirty(api, LB.dirty);
      FL = LB.dirty ? crcFlows() : [flow(via(0, 0, 1, 1), 3, {px: 150})]; simT = 0;
      onTick = () => {
        const t = Math.min(60, simT * 10), n = Math.floor(o.r * t), crc = Math.floor(o.crc * t / 60), rx = n - crc - (t >= 60 ? o.fly : 0);
        scrStats(api, [{p: '1/1→1/2', t: n + o.prevT, r: rx + o.prevR}], tx(14, 150, `ยิงอยู่ วินาทีที่ ${t.toFixed(0)} จาก 60`, 'm') + (LB.dirty ? tx(14, 176, `CRC ${crc}`, 'r s') : ''));
        setB([['Tx Frames', fmt(n + o.prevT)], ['Rx Frames', fmt(rx + o.prevR)]]);
      };
      const ep = ++EP;
      try { await runFor(api, 6000); } finally { if (ep === EP) stopFlows(api); }
      if (LB.wait) { chipS(api, 'หยุดแล้ว รอ 2 วินาที'); await api.sleep(1400); }
      scrStats(api, [{p: '1/1→1/2', t: o.T, r: o.R}], tx(14, 150, LB.wait ? 'อ่านหลังรอ 2 วินาที' : 'อ่านทันทีที่กดหยุด', LB.wait ? 'g' : 'r s') + (o.crc ? tx(14, 176, `CRC ${o.crc}`, 'r s') : ''));
      setB([['Tx Frames', fmt(o.T)], ['Rx Frames', fmt(o.R)]]);
      LB.res = o; api.side(labSide(api));
      chipS(api, o.d ? `Delta ${fmt(o.d)} เฟรม ดูสาเหตุทางขวา` : 'Delta = 0', o.d ? 'bad' : '');
    }
  }
});
}
