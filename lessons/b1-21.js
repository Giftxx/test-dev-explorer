/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 21 ICT, flying probe และ JTAG
   Facts: TestBench/handbook/summary/p21_ict_jtag.py
   Real computation: fixture force = pins × gf, guarded vs unguarded resistance (Rx ∥ (Ra+Rb)) against limits,
   a 12-cell JTAG boundary-scan chain that shifts bits TDI → TDO, drives nets and captures them (open net reads 0),
   ICT test order (shorts first) with a dirty-pin intermittent in the lab. */
{
let I;
const f1 = v => v.toFixed(1);
const kfmt = v => v >= 1000 ? (v / 1000).toFixed(2) + ' kΩ' : v.toFixed(0) + ' Ω';

/* ---------- board layout (iso units) ---------- */
const PADS = [];
[1.0, 3.0, 6.7].forEach(y => [1.2, 2.7, 4.2, 5.7, 7.2, 8.7].forEach(x => PADS.push([x, y])));
const CH = {U1: [2.2, 4.1], U2: [4.7, 4.1], U7: [7.2, 4.1]}; // x0, y0 of 1.6 × 1.6 BGA
const HDR = [0.3, 4.3];
const BZ = 2.3, UPZ = 2.9, PRZ = 2.45, PRUP = 4.3;
let CZ = 0;
const CHAIN = () => { const c = k => [CH[k][0] + .8, CH[k][1] + .8, BZ + .35]; return [[HDR[0] + .4, HDR[1] + .3, BZ + .3], c('U1'), c('U2'), c('U7'), [8.0, 6.0, BZ + .1], [.7, 6.0, BZ + .1], [HDR[0] + .4, HDR[1] + 1.1, BZ + .3]]; };

/* ---------- state ---------- */
let nPins = 300, gf = 120;
let rx = 10000, ra = 4700, rb = 4700, guard = true, tol = 5;
let sit = 0;
let drive = [1, 0, 1, 1], openNet = 1, broken = false;
const NETS = [['U1.B14', 'U2.K3'], ['U1.B15', 'U2.K4'], ['U1.C14', 'U2.L3'], ['U1.C15', 'U2.L4']];
const par = (a, b) => a * b / (a + b);
const meas = () => guard ? rx : par(rx, ra + rb);

/* ---------- JTAG maths: a 12-cell chain U1(0-3) U2(4-7) U7(8-11) ---------- */
function jtagRun() {
  const loadSeq = [...drive, 0, 0, 0, 0, 0, 0, 0, 0].reverse(); // after 12 shifts chain[i] = seq[11-i]
  const cap = drive.map((d, j) => j === openNet ? 0 : d);       // open net reads 0 (as in the page example)
  const after = [...drive, ...cap, 0, 0, 0, 0];
  const tdo = [...after].reverse();                              // first bit out is chain[11]
  const fails = drive.map((d, j) => cap[j] !== d ? `${NETS[j][0]} -> ${NETS[j][1]} expected ${d} read ${cap[j]}` : null).filter(Boolean);
  return {loadSeq, cap, after, tdo, fails};
}

/* ---------- scene helpers ---------- */
let pressed = false;
function setZ(api, bz, pz) {
  pressed = bz <= 2.56;
  api.q('#x21brd').setAttribute('transform', `translate(0,${f1(-(bz - BZ) * CZ)})`);
  api.q('#x21press').setAttribute('transform', `translate(0,${f1(-(pz - PRZ) * CZ)})`);
  const tip = Math.min(2.55, bz);
  PADS.forEach(([x, y], k) => { const l = api.q('#x21pn' + k), [a, b] = I.P(x, y, 1.9), [c, d] = I.P(x, y, tip); l.setAttribute('x1', f1(a)); l.setAttribute('y1', f1(b)); l.setAttribute('x2', f1(c)); l.setAttribute('y2', f1(d)); l.classList.toggle('on', bz <= 2.56); });
  const pz2 = api.q('#x21zoom-sp'); if (pz2) zoomPin(api, bz);
}
const pressDown = api => api.tween(1100, e => setZ(api, UPZ - (UPZ - BZ) * e, PRUP - (PRUP - PRZ) * e));
const pressUp = api => api.tween(800, e => setZ(api, BZ + (UPZ - BZ) * e, PRZ + (PRUP - PRZ) * e));
function mode(api, m) { const r = api.q('#x21root'); r.classList.toggle('fly', m === 'fly'); api.q('#x21lbl')?.classList.toggle('fly', m === 'fly'); }
function hlChip(api, ks) { api.qa('.x21-chip').forEach(g => g.classList.toggle('on', ks.includes(g.dataset.k))); }
function hlPad(api, ks, cls = 'on') { api.qa('.x21-pad').forEach((p, k) => { p.classList.remove('on', 'bad'); if (ks.includes(k)) p.classList.add(cls); }); }
function meterTxt(api, a, b, cls) { api.q('#x21m1').textContent = a; api.q('#x21m2').textContent = b || ''; api.q('#x21m2').setAttribute('class', 'x21-m2 ' + (cls || '')); }
const panel = (api, html) => { api.q('#x21pan').innerHTML = html; };
function probeAt(api, i, x, y, z) {
  const g = api.q('#x21pr' + i), [a, b] = I.P(x, y, z), [c, d] = I.P(x, y, 4.3);
  g.querySelector('line').setAttribute('x1', f1(c)); g.querySelector('line').setAttribute('y1', f1(d));
  g.querySelector('line').setAttribute('x2', f1(a)); g.querySelector('line').setAttribute('y2', f1(b));
  g.querySelector('circle').setAttribute('cx', f1(c)); g.querySelector('circle').setAttribute('cy', f1(d));
  const beam = api.q('#x21beam' + i), [e1, e2] = I.P(-.6, y, 4.3), [g1, g2] = I.P(10.6, y, 4.3);
  beam.setAttribute('x1', f1(e1)); beam.setAttribute('y1', f1(e2)); beam.setAttribute('x2', f1(g1)); beam.setAttribute('y2', f1(g2));
  probeAt[i] = [x, y, z];
}
async function probeMove(api, i, x, y) {
  const [x0, y0] = probeAt[i] || [5, 3.5];
  await api.tween(260, e => probeAt(api, i, x0, y0, BZ + .1 + 1.0 * e));
  await api.tween(420, e => probeAt(api, i, x0 + (x - x0) * e, y0 + (y - y0) * e, BZ + 1.1));
  await api.tween(240, e => probeAt(api, i, x, y, BZ + 1.1 - 1.0 * e));
}

/* ---------- right-hand zoom panel ---------- */
const PW = 380;
function zoomPin(api, bz) {
  // spring compresses as the board comes down: travel 0..1
  const t = Math.max(0, Math.min(1, (UPZ - bz) / (UPZ - BZ)));
  const draw = (x0, dirty) => {
    const top = 110 + t * 26, n = 8, h = 250 - top;
    let pts = ''; for (let k = 0; k <= n; k++) pts += `${x0 + (k % 2 ? 12 : -12)},${(top + 40 + k * (h - 50) / n).toFixed(1)} `;
    return `<rect class="x21-zb" x="${x0 - 20}" y="${top + 30}" width="40" height="${(280 - top - 30).toFixed(1)}" rx="3"/><polyline class="x21-zs" points="${pts}"/><line class="x21-zpl" x1="${x0}" y1="${top - 10}" x2="${x0}" y2="${top + 40}"/>${dirty ? `<circle class="x21-dirt" cx="${x0}" cy="${top - 12}" r="9"/>` : ''}`;
  };
  const sp = api.q('#x21zoom-sp'); if (!sp) return;
  sp.innerHTML = draw(100, false) + draw(270, true) + `<rect class="x21-zpcb" x="30" y="${(54 + (1 - t) * -26).toFixed(1)}" width="320" height="22"/><rect class="x21-zpad" x="78" y="${(76 + (1 - t) * -26).toFixed(1)}" width="44" height="8"/><rect class="x21-zpad" x="248" y="${(76 + (1 - t) * -26).toFixed(1)}" width="44" height="8"/>`;
}
function panelPin(api) {
  panel(api, `<rect class="x21-pc" width="${PW}" height="440" rx="4"/><text class="x21-pt" x="14" y="26">ขยาย: pogo pin ใต้บอร์ด</text>
    <g transform="translate(0,20)" id="x21zoom-sp"></g>
    <text class="x21-pl" x="120" y="330" text-anchor="middle">ปลายสะอาด</text><text class="x21-pl bad" x="290" y="330" text-anchor="middle">มีคราบ → OPEN ปลอม</text>
    <text class="x21-pl" x="20" y="372">ปลาย สปริง กระบอก เข็มกดลงแล้วสปริงหด</text>
    <text class="x21-pl" x="20" y="396">${nPins} เข็ม × ${gf} gf ≈ ${f1(nPins * gf / 1000)} kgf ดันบอร์ดขึ้น</text>
    <text class="x21-pl" x="20" y="420">จึงต้องมีเสารองบอร์ด (ตัวอย่างในเล่ม 300 × 120)</text>`);
  zoomPin(api, UPZ);
}
function panelGuard(api, flow) {
  const m = meas(), lo = rx * (1 - tol / 100), hi = rx * (1 + tol / 100), ok = m >= lo && m <= hi;
  panel(api, `<rect class="x21-pc" width="${PW}" height="440" rx="4"/><text class="x21-pt" x="14" y="26">วงจรรอบ R27 บนบอร์ด (ตัวอย่าง)</text>
    <g transform="translate(20,60)">
      <circle class="x21-sn" cx="20" cy="60" r="8"/><circle class="x21-mn" cx="320" cy="60" r="8"/>
      <text class="x21-pl red" x="20" y="34" text-anchor="middle">เข็มจ่าย</text><text class="x21-pl" x="320" y="34" text-anchor="middle">เข็มวัด</text>
      <polyline class="x21-w" points="28,60 110,60"/><rect class="x21-r" x="110" y="48" width="100" height="24"/><text class="x21-rl" x="160" y="66" text-anchor="middle">Rx ${kfmt(rx)}</text><polyline class="x21-w" points="210,60 312,60"/>
      <polyline class="x21-w" points="20,68 20,170 40,170"/><rect class="x21-r g" x="40" y="158" width="90" height="24"/><text class="x21-rl" x="85" y="176" text-anchor="middle">Ra ${kfmt(ra)}</text>
      <polyline class="x21-w" points="130,170 210,170"/><rect class="x21-r g" x="210" y="158" width="90" height="24"/><text class="x21-rl" x="255" y="176" text-anchor="middle">Rb ${kfmt(rb)}</text><polyline class="x21-w" points="300,170 320,170 320,68"/>
      <circle class="x21-gn ${guard ? 'on' : ''}" cx="170" cy="170" r="7"/><polyline class="x21-gw ${guard ? 'on' : ''}" points="170,177 170,214"/><rect class="x21-gb ${guard ? 'on' : ''}" x="134" y="214" width="72" height="26" rx="13"/><text class="x21-gt" x="170" y="232" text-anchor="middle">${guard ? 'guard' : 'ไม่มี guard'}</text>
      <polyline class="x21-path" id="x21pA" points="28,60 312,60"/><polyline class="x21-path" id="x21pB" points="20,68 20,170 320,170 320,68"/>
      <circle class="x21-cur" id="x21c0" r="5"/><circle class="x21-cur" id="x21c1" r="5"/><circle class="x21-cur alt" id="x21c2" r="5"/><circle class="x21-cur alt" id="x21c3" r="5"/>
    </g>
    <text class="x21-pl" x="20" y="340">${guard ? 'guard ตรึงจุดกลาง กระแสไม่อ้อม อ่านได้ค่าจริง' : 'ไม่มี guard กระแสบางส่วนอ้อมผ่าน Ra กับ Rb'}</text>
    <text class="x21-big ${ok ? 'ok' : 'bad'}" x="20" y="386">${kfmt(m)} ${ok ? 'PASS' : 'FAIL'}</text>
    <text class="x21-pl" x="20" y="418">เกณฑ์ ${kfmt(lo)} ถึง ${kfmt(hi)} (±${tol}% ตัวอย่าง)</text>`);
}
async function guardFlow(api, ms) {
  const A = [[28, 60], [312, 60]], B = [[20, 68], [20, 170], [320, 170], [320, 68]];
  const off = ([x, y]) => [x + 20 + 648, y + 60 + 40];
  await Promise.all([0, 1, 2, 3].map(async k => {
    const e = api.q('#x21c' + k); if (!e) return;
    const alt = k >= 2; if (alt && guard) return;
    await api.sleep((k % 2) * ms / 2);
    e.style.opacity = 1; await api.along(e, (alt ? B : A).map(off), ms, true); e.style.opacity = 0;
  }));
}
function panelCompare(api, n) {
  const rows = [['แตะยังไง', 'เข็มหลายร้อยถึงหลายพัน แตะพร้อมกัน', 'เข็มไม่กี่อัน วิ่งแตะทีละจุด', 'ไม่ใช้เข็ม ชิปขับและอ่านขาเอง'],
    ['เวลา', 'ระดับนาทีต่อแผ่น', 'อาจหลายสิบนาที', '-'], ['ต้องเตรียม', 'fixture ใหม่ หลายสัปดาห์', 'แก้โปรแกรม', 'ไฟล์ BSDL ตรงรุ่น'],
    ['เหมาะกับ', 'ผลิตจำนวนมาก', 'บอร์ดใหม่ จำนวนน้อย', 'เส้นใต้ BGA'], ['มองไม่เห็น', 'ขาที่ไม่มี test pad', 'ขาที่ไม่มี test pad', 'ขาไฟเลี้ยง กราวด์ สัญญาณเร็ว']];
  const hi = [0, 1, 2][sit];
  panel(api, `<rect class="x21-pc" width="${PW}" height="440" rx="4"/><text class="x21-pt" x="14" y="26">สามวิธี แตะบอร์ดคนละแบบ</text>
    ${['', 'ICT', 'flying', 'JTAG'].map((h, j) => `<text class="x21-th ${j - 1 === hi ? 'hi' : ''}" x="${[14, 108, 198, 290][j]}" y="56">${h}</text>`).join('')}
    ${rows.map((r, i) => `<text class="x21-pl" x="14" y="${86 + i * 58}">${r[0]}</text>${r.slice(1).map((c, j) => `<foreignObject x="${[100, 190, 282][j]}" y="${70 + i * 58}" width="88" height="56"><div xmlns="http://www.w3.org/1999/xhtml" class="x21-fo ${j === hi ? 'hi' : ''}">${c}</div></foreignObject>`).join('')}`).join('')}
    <text class="x21-big" x="14" y="${n == null ? 0 : 420}">${n == null ? '' : `แตะแล้ว ${n} / ${PADS.length} จุด`}</text>`);
}
function panelJtag(api, st = {}) {
  const chain = st.chain || Array(12).fill(null), cap = st.cap, tdo = st.tdo || [], tdi = st.tdi;
  const cell = (i, x, y) => `<g class="x21-cell ${st.hot === i ? 'hot' : ''}"><rect x="${x}" y="${y}" width="22" height="22"/><text x="${x + 11}" y="${y + 16}" text-anchor="middle">${chain[i] == null ? '' : chain[i]}</text></g>`;
  const chip = (name, k0, x) => `<rect class="x21-jc" x="${x}" y="96" width="100" height="78" rx="5"/><text class="x21-jn" x="${x + 50}" y="160" text-anchor="middle">${name}</text>${[0, 1, 2, 3].map(j => cell(k0 + j, x + 3 + j * 24, 100)).join('')}`;
  let s = `<rect class="x21-pc" width="${PW}" height="440" rx="4"/><text class="x21-pt" x="14" y="26">chain ของ JTAG (ตัวอย่าง)</text>
    <text class="x21-pl" x="14" y="56">TDI → U1 → U2 → U7 → TDO   TCK ${st.tck ?? 0}</text>
    <text class="x21-pl blue" x="4" y="126">TDI</text>${tdi != null ? `<text class="x21-bit" x="10" y="150">${tdi}</text>` : ''}
    ${chip('U1', 0, 30)}${chip('U2', 4, 148)}${chip('U7', 8, 266)}
    <polyline class="x21-cw" points="24,112 30,112"/><polyline class="x21-cw" points="130,112 148,112"/>${broken ? `<path class="x21-x" d="M250 100 l14 24 M264 100 l-14 24"/>` : ''}<polyline class="x21-cw" points="248,112 266,112"/>`;
  // nets U1 -> U2 (drawn under the chips)
  NETS.forEach((n, j) => {
    const y = 200 + j * 26, o = j === openNet, v = st.net ? st.net[j] : null;
    s += `<text class="x21-nl" x="14" y="${y + 5}">${n[0]}</text><polyline class="x21-net ${v === 1 ? 'one' : ''}" points="80,${y} ${o ? '170' : '250'},${y}"/>${o ? `<polyline class="x21-net" points="186,${y} 250,${y}"/><text class="x21-open" x="178" y="${y + 4}" text-anchor="middle">ขาด</text>` : ''}<text class="x21-nl" x="256" y="${y + 5}">${n[1]}</text>${v != null ? `<text class="x21-bit" x="226" y="${y - 4}">${o ? 0 : v}</text>` : ''}`;
  });
  s += `<text class="x21-pl" x="14" y="336">TDO ออกมา: <tspan class="x21-mono">${tdo.join('')}</tspan></text>`;
  if (cap) s += `<text class="x21-pl" x="14" y="362">U2 จับได้ <tspan class="x21-mono">${cap.join('')}</tspan> คาดว่า <tspan class="x21-mono">${drive.join('')}</tspan></text>`;
  if (st.msg) s += `<text class="x21-big ${st.ok ? 'ok' : 'bad'}" x="14" y="402" style="font-size:15px">${api.esc(st.msg)}</text>`;
  panel(api, s);
}
async function jtagAnimate(api, quick) {
  const R = jtagRun(), dot = api.q('#x21jdot'), path = CHAIN().map(p => I.P(...p));
  const chain = Array(12).fill(0); let tck = 0;
  hlChip(api, ['U1', 'U2', 'U7', 'HDR']);
  dot.style.opacity = 1;
  const run = api.along(dot, path, quick ? 1600 : 3200, true); run.catch(() => {});
  if (broken) {
    panelJtag(api, {chain, tck, msg: 'chain not found อ่าน IDCODE ไม่ได้', ok: false});
    await run; dot.style.opacity = 0;
    api.log(['IDCODE', 'U1 U2 ตอบ U7 ไม่ตอบ', api.res('chain not found', 'bad')]);
    return {broken: true};
  }
  api.log(['IDCODE', 'เจอ U1 U2 U7 ครบ ตรงรุ่น', api.res('PASS', 'ok')]);
  // shift the pattern in, one bit per TCK
  for (let i = 0; i < 12; i++) {
    const b = R.loadSeq[i]; chain.pop(); chain.unshift(b); tck++;
    panelJtag(api, {chain: [...chain], tck, tdi: b, hot: 0});
    await api.sleep(quick ? 90 : 170);
  }
  await run;
  // update: U1 drives its pins, U2 captures what arrives
  panelJtag(api, {chain: [...chain], tck, net: drive, msg: 'U1 ขับขา บิตวิ่งไปตามเส้น', ok: true});
  await api.sleep(quick ? 500 : 1100);
  for (let j = 0; j < 4; j++) chain[4 + j] = R.cap[j];
  panelJtag(api, {chain: [...chain], tck, net: drive, cap: R.cap, msg: 'U2 จับค่าที่ขาตัวเอง', ok: true});
  await api.sleep(quick ? 500 : 1100);
  // shift everything out to TDO
  const out = []; dot.style.opacity = 1; const run2 = api.along(dot, path, quick ? 1600 : 3200, true); run2.catch(() => {});
  for (let i = 0; i < 12; i++) { out.push(chain.pop()); chain.unshift(0); tck++; panelJtag(api, {chain: [...chain], tck, tdo: [...out], cap: R.cap, hot: 11}); await api.sleep(quick ? 90 : 170); }
  await run2; dot.style.opacity = 0;
  const msg = R.fails.length ? R.fails[0] : 'ทุกเส้นตรงกับที่คาด';
  panelJtag(api, {chain: [...chain], tck, tdo: out, cap: R.cap, net: drive, msg, ok: !R.fails.length});
  NETS.forEach((n, j) => api.log([`${n[0]} -> ${n[1]}`, `ขับ ${drive[j]} อ่าน ${R.cap[j]}`, api.res(R.cap[j] === drive[j] ? 'PASS' : 'FAIL', R.cap[j] === drive[j] ? 'ok' : 'bad')]));
  return R;
}

/* ---------- motion that follows the teacher ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const quiet = p => { if (p && p.catch) p.catch(() => {}); return p; };
let gen = 0, Q = Promise.resolve(), FOC = '', J = null;
const queue = fn => { const g = gen; Q = Q.then(() => g === gen ? fn(() => g === gen) : 0).catch(() => {}); };
const ensureDown = api => pressed ? Promise.resolve() : pressDown(api);
const ptAt = (pts, u) => {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = u * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; }
  return pts[0];
};
const sigPath = k => [I.P(11.6, 3, .3), I.P(10.4, 2, .6), I.P(PADS[k][0], PADS[k][1], BZ + .02)];
function hitPad(api, k) { api.qa('.x21-pad').forEach((p, j) => p.classList.toggle('hit', j === k)); }
function pinWave(api, ph) { PADS.forEach((_, k) => { api.q('#x21pn' + k).style.opacity = pressed ? 1 : (.35 + .65 * Math.abs(Math.sin(ph * 2.2 + k * .4))).toFixed(2); }); }
function calm(api) {
  gen++; Q = Promise.resolve(); FOC = ''; J = null;
  const s = api.q('#x21sig'); if (s) s.style.opacity = 0;
  api.qa('.x21-pin').forEach(p => { p.style.opacity = ''; }); api.qa('.x21-post').forEach(p => { p.style.opacity = ''; });
  hitPad(api, -1);
}
const MX = () => { const [x, y] = I.P(12.9, 1.8, 2.4); return [x - 240, y - 70]; };
const say = (api, t, c) => { const [x, y] = MX(); api.chip(x, y, t, c); };
const meterRamp = (api, from, to, cls) => quiet(api.tween(1200, e => meterTxt(api, 'R27', kfmt(from + (to - from) * e), cls)));
function rHi(api, which) { api.qa('#x21pan .x21-r').forEach((r, k) => r.classList.toggle('hi', which === 'x' ? k === 0 : which === 'ab' ? k > 0 : false)); }

// step 0: ICT pads get tested one after another; pins pulse before the press, the zoom spring breathes, posts flash for the force
async function amb0(api) {
  let a = 0; const sig = api.q('#x21sig'), visit = [0, 6, 12, 8, 9, 3, 15, 5, 11, 17];
  do {
    const k = visit[a++ % visit.length], ph0 = a;
    if (pressed && FOC !== 'pins') { sig.style.opacity = 1; hitPad(api, k); }
    else { sig.style.opacity = 0; hitPad(api, -1); }
    await api.tween(760, (e, t) => {
      const ph = ph0 + t;
      pinWave(api, ph);
      if (pressed && FOC !== 'pins') api.at(sig, ptAt(sigPath(k), t));
      if (FOC === 'zoom') zoomPin(api, BZ + (UPZ - BZ) * .5 * (1 + Math.sin(ph * Math.PI * 1.4)));
      if (FOC === 'force') api.qa('.x21-post').forEach(p => { p.style.opacity = (.35 + .65 * Math.abs(Math.sin(ph * 3))).toFixed(2); });
    });
  } while (talking());
}
// step 2: the two flying probes keep hopping pad to pad, the counter keeps climbing
async function amb2(api) {
  let n = 0, i = 0;
  do {
    if (i === 0) n = 0;
    await Promise.all([probeMove(api, 0, ...PADS[i]), probeMove(api, 1, ...PADS[i + 1])]);
    hlPad(api, [i, i + 1]); n += 2; panelCompare(api, n); meterTxt(api, 'FLY', `${n}/${PADS.length}`);
    i = (i + 2) % PADS.length;
  } while (talking());
}
// step 3: TCK keeps ticking: a bit travels the chain whenever no scan phase is running
async function amb3(api) {
  const dot = api.q('#x21jdot'), ch = api.q('.x21-chain'), path = CHAIN().map(p => I.P(...p));
  let off = 0;
  do {
    const idle = !(J && J.busy);
    if (idle) dot.style.opacity = .55;
    // the chain line marches from TDI to TDO, one dash per TCK
    await api.tween(1800, (e, t) => { ch.style.strokeDashoffset = (off - t * 64).toFixed(1); if (idle && !(J && J.busy)) api.at(dot, ptAt(path, t)); });
    off -= 64; if (idle) dot.style.opacity = 0;
  } while (talking());
  ch.style.strokeDashoffset = '';
}
// JTAG scan cut into the three moments the teacher talks about
async function jIn(api, alive) {
  if (J && J.loaded) return;
  J = {R: jtagRun(), chain: Array(12).fill(0), tck: 0, busy: true};
  const dot = api.q('#x21jdot'), path = CHAIN().map(p => I.P(...p));
  hlChip(api, ['U1', 'U2', 'U7', 'HDR']); dot.style.opacity = 1;
  const run = quiet(api.along(dot, path, 3200, true));
  for (let i = 0; i < 12 && alive(); i++) {
    const b = J.R.loadSeq[i]; J.chain.pop(); J.chain.unshift(b); J.tck++;
    panelJtag(api, {chain: [...J.chain], tck: J.tck, tdi: b, hot: 0});
    await api.sleep(220);
  }
  await run; dot.style.opacity = 0; J.loaded = true; J.busy = false;
}
async function jCap(api, alive) {
  await jIn(api, alive); if (!alive() || J.capped) return;
  J.busy = true; hlChip(api, ['U1', 'U2']);
  panelJtag(api, {chain: [...J.chain], tck: J.tck, net: drive, msg: 'U1 ขับขา บิตวิ่งไปตามเส้น', ok: true});
  await api.sleep(1300); if (!alive()) return;
  for (let j = 0; j < 4; j++) J.chain[4 + j] = J.R.cap[j];
  panelJtag(api, {chain: [...J.chain], tck: J.tck, net: drive, cap: J.R.cap, msg: 'U2 จับค่าที่ขาตัวเอง', ok: true});
  J.capped = true; J.busy = false;
}
async function jOut(api, alive) {
  await jCap(api, alive); if (!alive() || J.out) return;
  J.busy = true; hlChip(api, ['U1', 'U2', 'U7', 'HDR']);
  const dot = api.q('#x21jdot'), out = []; dot.style.opacity = 1;
  const run = quiet(api.along(dot, CHAIN().map(p => I.P(...p)), 3200, true));
  for (let i = 0; i < 12 && alive(); i++) { out.push(J.chain.pop()); J.chain.unshift(0); J.tck++; panelJtag(api, {chain: [...J.chain], tck: J.tck, tdo: [...out], cap: J.R.cap, hot: 11}); await api.sleep(220); }
  await run; dot.style.opacity = 0;
  const R = J.R, msg = R.fails.length ? R.fails[0] : 'ทุกเส้นตรงกับที่คาด';
  panelJtag(api, {chain: [...J.chain], tck: J.tck, tdo: out, cap: R.cap, net: drive, msg, ok: !R.fails.length});
  NETS.forEach((n, j) => api.log([`${n[0]} -> ${n[1]}`, `ขับ ${drive[j]} อ่าน ${R.cap[j]}`, api.res(R.cap[j] === drive[j] ? 'PASS' : 'FAIL', R.cap[j] === drive[j] ? 'ok' : 'bad')]));
  hlChip(api, ['U1', 'U2']); say(api, msg, R.fails.length ? 'bad' : '');
  meterTxt(api, 'JTAG', R.fails.length ? 'FAIL' : 'PASS', R.fails.length ? 'bad' : '');
  J.out = true; J.busy = false;
}
const ICT_T = [['SHORTS', '-', 'ไม่มีลัด', 'PASS'], ['OPENS', '-', 'ไม่มีขาด', 'PASS'], ['R27', '10.02 kΩ', '9.5–10.5 kΩ', 'PASS'], ['C12', '98 nF', '80–120 nF', 'PASS'], ['D3', 'ขั้วถูก', 'ขั้วถูก', 'PASS']];
function cue(api, k, i) {
  if (k === 'lab') {
    if (i === 0) quiet((async () => { await pressDown(api); hlPad(api, PADS.map((_, j) => j)); meterTxt(api, 'ICT', 'พร้อม'); await api.sleep(700); hlPad(api, []); await pressUp(api); })());
    if (i === 1) { meterTxt(api, 'R27', '?'); quiet((async () => { for (let r = 0; r < 3; r++) { hlPad(api, [8, 9], 'bad'); await api.sleep(380); hlPad(api, []); await api.sleep(260); } })()); }
    if (i === 2) { hlPad(api, [7], 'bad'); quiet(api.tween(3600, (e, t) => zoomPin(api, BZ + (UPZ - BZ) * .5 * (1 + Math.sin(t * Math.PI * 6))))); }
    if (i === 3) { meterTxt(api, 'ICT', 'ส่องเข็ม'); say(api, 'fail จุดเดิมหลายแผ่น ให้ส่องเข็มก่อน', 'may'); }
    return;
  }
  if (k === 0) {
    if (i === 0) { FOC = 'board'; hlChip(api, ['U1', 'U2', 'U7']); say(api, 'ICT วัดชิ้นส่วนทีละตัวบนบอร์ด'); }
    if (i === 1) { FOC = 'pins'; hlChip(api, []); say(api, 'fixture bed-of-nails เข็มสีทองตั้งเป็นแถว'); }
    if (i === 2) { FOC = 'press'; say(api, 'แผ่นกดลง เข็มแตะ test pad พร้อมกัน'); queue(async () => { await ensureDown(api); hlPad(api, PADS.map((_, j) => j)); }); }
    if (i === 3) { FOC = 'zoom'; say(api, 'pogo pin: ปลาย สปริง กระบอก'); queue(() => ensureDown(api)); }
    if (i === 4) { FOC = 'force'; say(api, '300 เข็ม × 120 gf ≈ 36 kgf เสารองบอร์ดรับแรง'); zoomPin(api, BZ); }
    if (i === 5) { FOC = 'meter'; meterTxt(api, 'ICT', 'ไม่จ่ายไฟเลี้ยง'); say(api, 'ICT ป้อนสัญญาณเล็ก ๆ ของมันเอง'); }
    if (i === 6) queue(async alive => {
      await ensureDown(api);
      for (const [a, v, l, r] of ICT_T) {
        if (!alive()) return;
        meterTxt(api, a, v === '-' ? 'PASS' : v);
        say(api, a === 'SHORTS' || a === 'OPENS' ? `หา${a === 'SHORTS' ? 'ลัด' : 'ขาด'}ก่อน` : `วัด ${a}`);
        if (a === 'R27') hlPad(api, [8, 9]);
        api.log([a, v, l, api.res(r, 'ok')]);
        await api.sleep(650);
      }
    });
    if (i === 7) queue(async () => { hlPad(api, [8, 9]); meterTxt(api, 'R27', '10.02 kΩ'); say(api, 'ICT ชี้ได้ถึงชิ้น เช่น R27'); });
  }
  if (k === 1) {
    if (i === 0) { say(api, 'ชิ้นส่วนบนบอร์ดต่อกันหลายทาง'); queue(async () => { await ensureDown(api); hlPad(api, [8, 9, 3]); }); }
    if (i === 1) { rHi(api, 'x'); say(api, 'อยากวัด Rx แต่มี Ra กับ Rb เป็นทางอ้อม'); quiet(api.sleep(1600).then(() => rHi(api, 'ab'))); }
    if (i === 2) { guard = false; cardGuard(api); panelGuard(api); rHi(api, 'ab'); say(api, 'ไม่มี guard กระแสอ้อมผ่าน Ra และ Rb', 'may'); meterRamp(api, rx, meas(), 'bad'); api.log(['ไม่มี', kfmt(meas()), api.res('FAIL', 'bad')]); }
    if (i === 3) { say(api, '10 kΩ ขนาน 9.4 kΩ อ่านได้ราว 4.8 kΩ', 'bad'); meterRamp(api, rx, meas(), 'bad'); }
    if (i === 4) { guard = true; cardGuard(api); panelGuard(api); hlPad(api, [8, 9, 3]); say(api, 'เข็ม guard ตรึงจุดกลาง อ่านได้ 10 kΩ'); meterRamp(api, par(rx, ra + rb), meas(), ''); api.log(['มี', kfmt(meas()), api.res('PASS', 'ok')]); }
    if (i === 5) { say(api, 'คนเขียนโปรแกรม ICT เลือกจุดตั้ง guard'); quiet((async () => { for (let r = 0; r < 4; r++) { hlPad(api, [3], 'bad'); await api.sleep(300); hlPad(api, [3]); await api.sleep(300); } })()); }
    if (i === 6) say(api, 'R ต่ำแปลก ๆ สงสัยทางอ้อมและ guard ก่อน', 'may');
  }
  if (k === 2) {
    if (i === 0) { sit = 0; cardSit(api); say(api, 'fixture ICT สร้างเฉพาะรุ่น ใช้เวลาหลายสัปดาห์'); }
    if (i === 1) { sit = 1; cardSit(api); say(api, 'flying probe ยก เลื่อน แล้วจิ้มลงทีละจุด'); }
    if (i === 2) say(api, 'จุดที่แตะเป็นสีเหลือง ตัวนับเพิ่มทีละ 2');
    if (i === 3) say(api, 'ไม่ต้องสร้าง fixture เปลี่ยนรุ่นแค่แก้โปรแกรม');
    if (i === 4) { say(api, 'ICT ระดับนาที flying probe หลายสิบนาทีต่อแผ่น'); api.log(['flying probe', 'เข็ม 2 อัน วิ่งทีละจุด', `${PADS.length} จุด ทีละ 2`]); api.log(['ICT fixture', `เข็ม ${PADS.length} อัน แตะพร้อมกัน`, `${PADS.length} จุด ในครั้งเดียว`]); }
    if (i === 5) { hlChip(api, ['U1', 'U2', 'U7']); say(api, 'ขาใต้ชิปไม่มี test pad เข็มแตะไม่ได้', 'may'); }
    if (i === 6) { hlChip(api, []); say(api, 'ผลิตมากใช้ ICT บอร์ดใหม่จำนวนน้อยใช้ flying probe'); }
  }
  if (k === 3) {
    if (i === 0) { hlChip(api, ['U1', 'U2', 'U7']); say(api, 'ขาใต้ BGA ถูกตัวชิปบัง เข็มแตะไม่ถึง'); }
    if (i === 1) { hlChip(api, ['HDR']); meterTxt(api, 'JTAG', 'TCK TMS TDI TDO'); say(api, 'สาย JTAG: TCK TMS TDI TDO ต่อเป็น chain'); }
    if (i === 2) queue(async alive => {
      say(api, 'อ่าน IDCODE ของทุกชิปใน chain'); meterTxt(api, 'JTAG', 'IDCODE');
      for (const c of ['U1', 'U2', 'U7']) { if (!alive()) return; hlChip(api, [c]); await api.sleep(500); }
      hlChip(api, ['U1', 'U2', 'U7']); api.log(['IDCODE', 'เจอ U1 U2 U7 ครบ ตรงรุ่น', api.res('PASS', 'ok')]);
    });
    if (i === 3) { say(api, 'บิตเลื่อนเข้าทาง TDI ทีละบิตทุกจังหวะ TCK'); meterTxt(api, 'JTAG', 'สแกน'); queue(alive => jIn(api, alive)); }
    if (i === 4) { say(api, 'U1 ขับขา แล้ว U2 จับค่าที่ขาตัวเอง'); queue(alive => jCap(api, alive)); }
    if (i === 5) queue(alive => jOut(api, alive));
    if (i === 6) queue(async () => { hlChip(api, ['U1', 'U2']); say(api, 'ได้ชื่อขาแล้ว ส่งไปส่อง X-ray ตรงขานั้น'); });
    if (i === 7) queue(async () => { hlChip(api, ['HDR']); say(api, 'chain not found: แก้ chain ก่อน เช็กไฟเลี้ยงและ jumper', 'may'); });
  }
}

/* ---------- cards ---------- */
function cardForce(api) {
  const kgf = nPins * gf / 1000;
  api.cardA('แรงที่เข็มดันบอร์ด', 'คำนวณจริง', `<label class="x21-sl">จำนวนเข็ม <input id="x21n" type="range" min="50" max="3000" step="50" value="${nPins}"> <b>${nPins}</b></label>
    <label class="x21-sl">แรงต่อเข็ม <input id="x21g" type="range" min="40" max="250" step="5" value="${gf}"> <b>${gf} gf</b></label>
    <div class="x21-big2">${f1(kgf)} kgf <small>${nPins} × ${gf} gf ÷ 1000</small></div>
    <p class="defnote">ในเล่มยกตัวอย่าง 300 เข็ม × 120 gf ได้ราว 36 kgf แรงขนาดนี้ดันให้บอร์ดโก่งได้ fixture จึงต้องมี <b>เสารองบอร์ด</b><br>ลำดับวัดที่พบบ่อย: หาลัดกับขาดก่อน แล้วจึงวัดค่า R C ไดโอด และขั้ว</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x21n') nPins = +e.target.value; else if (id === 'x21g') gf = +e.target.value; else return; cardForce(api); panelPin(api); setZ(api, BZ, PRZ); document.getElementById(id).focus(); };
}
function cardGuard(api) {
  const m = meas(), lo = rx * (1 - tol / 100), hi = rx * (1 + tol / 100), ok = m >= lo && m <= hi;
  const inp = (id, v, lab) => `<label>${lab}<input id="${id}" type="number" min="1" step="100" value="${v}"></label>`;
  api.cardA('วัด R27 มี guard กับไม่มี', 'ค่าตัวอย่าง แก้ได้', `<div class="x21-in">${inp('x21rx', rx, 'Rx (Ω)')}${inp('x21ra', ra, 'Ra (Ω)')}${inp('x21rb', rb, 'Rb (Ω)')}<label>เกณฑ์ ±%<input id="x21tol" type="number" min="1" max="50" value="${tol}"></label></div>
    <div class="defs" style="padding-top:0"><button data-gd="1" aria-pressed="${guard}">มี guard</button><button data-gd="0" aria-pressed="${!guard}">ไม่มี guard</button></div>
    <div class="x21-big2 ${ok ? '' : 'bad'}">${kfmt(m)} ${api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')}<small>${guard ? 'มี guard: อ่านได้ Rx ตรง ๆ' : `ไม่มี guard: Rx ขนานกับ (Ra + Rb) = ${kfmt(rx)} ∥ ${kfmt(ra + rb)} อ่านได้ต่ำกว่าจริง ${(100 - m / rx * 100).toFixed(0)}%`}</small></div>`);
  api.A.onchange = e => { const id = e.target.id, v = Math.max(1, +e.target.value || 1); if (id === 'x21rx') rx = v; else if (id === 'x21ra') ra = v; else if (id === 'x21rb') rb = v; else if (id === 'x21tol') tol = Math.min(50, v); else return; cardGuard(api); panelGuard(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-gd]'); if (b) { guard = b.dataset.gd === '1'; cardGuard(api); panelGuard(api); } };
}
const SIT = [['ผลิตจำนวนมาก ต้องเร็ว', 0, 'ICT (fixture)', 'fixture แตะพร้อมกันทุกจุด ระดับนาทีต่อแผ่น คุ้มกับเวลาหลายสัปดาห์ที่ใช้สร้าง'],
  ['บอร์ดใหม่ ผลิตไม่กี่สิบแผ่น', 1, 'flying probe', 'ยังไม่คุ้มสร้าง fixture เปลี่ยนรุ่นแค่แก้โปรแกรม แต่ช้ากว่ามาก'],
  ['เส้นใต้ BGA ที่เข็มแตะไม่ถึง', 2, 'JTAG (boundary scan)', 'ไม่ใช้เข็ม ให้ชิปขับและอ่านขาตัวเอง ต้องมีไฟล์ BSDL ตรงรุ่น']];
function cardSit(api) {
  const s = SIT[sit];
  api.cardA('งานแบบนี้ ใช้วิธีไหน', 'จากตารางในหน้า 21', `<div class="defs">${SIT.map((x, i) => `<button data-s="${i}" aria-pressed="${i === sit}">${x[0]}</button>`).join('')}</div>
    <div class="x21-big2">${s[2]}<small>${s[3]}</small></div>
    <p class="defnote">ทั้งสามวิธีอยู่ฝั่ง structural คือถามว่าประกอบถูกไหม และชี้ได้ถึงชิ้นหรือเส้นที่เสีย</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { sit = +b.dataset.s; cardSit(api); panelCompare(api); } };
}
function cardJtag(api) {
  const R = jtagRun();
  api.cardA('ตั้งบิตที่ U1 ขับ', 'แตะบิตเพื่อสลับ 0 กับ 1', `<div class="x21-bits">${NETS.map((n, j) => `<button data-b="${j}" class="${drive[j] ? 'one' : ''}"><small>${n[0]}</small><b>${drive[j]}</b></button>`).join('')}</div>
    <label class="x21-sl">เส้นที่ขาด <select id="x21open"><option value="-1">ไม่มี</option>${NETS.map((n, j) => `<option value="${j}" ${j === openNet ? 'selected' : ''}>${n[0]} -> ${n[1]}</option>`).join('')}</select></label>
    <label class="x21-sl"><input id="x21brk" type="checkbox" ${broken ? 'checked' : ''} style="flex:none"> chain ขาดระหว่าง U2 กับ U7</label>
    <div class="defs" style="padding-top:0"><button id="x21scan">สแกน</button></div>
    <p class="defnote">${broken ? '<b class="x21-hot">chain not found</b> ต้องแก้ chain ก่อน แล้วค่อยอ่าน fail ของเส้น' : R.fails.length ? `ผลที่จะได้: <code>${R.fails.join('</code><br><code>')}</code>` : `ผลที่จะได้: ทุกเส้นผ่าน${openNet >= 0 ? ` <b>ทั้งที่เส้น ${NETS[openNet][0]} ขาดอยู่</b> เพราะ U1 ขับ 0 บนเส้นนั้น และเส้นที่ขาดก็อ่านได้ 0 เหมือนกัน ลองขับ 1` : ''}`}</p>`);
  api.A.onclick = async e => {
    const b = e.target.closest('[data-b]');
    if (b) { const j = +b.dataset.b; drive[j] ^= 1; cardJtag(api); panelJtag(api, {net: drive}); return; }
    if (e.target.closest('#x21scan')) { jtagLog(api); try { await jtagAnimate(api, true); } catch (x) { if (x !== 'stop') throw x; } }
  };
  api.A.onchange = e => { if (e.target.id === 'x21open') openNet = +e.target.value; else if (e.target.id === 'x21brk') broken = e.target.checked; else return; cardJtag(api); panelJtag(api, {net: drive}); };
}
const jtagLog = api => api.cardB('ผล boundary scan', 'ชื่อขาเป็นตัวอย่าง', api.logTable(['ขั้น', 'รายละเอียด', 'ผล'], 'กดสแกน'));
const CARDS = [cardForce, cardGuard, cardSit, cardJtag];

/* ---------- lab: ICT run ---------- */
const FAULTS = [['ไม่มีของเสีย', 'none'], ['ขาลัดกัน', 'short'], ['R27 ผิดค่า', 'val'], ['โปรแกรมลืมตั้ง guard', 'noguard'], ['เข็มมีคราบ', 'dirty']];
let fault = 4, sn = 0, runs = [];
function labCard(api) {
  api.cardA('ของเสียบนบอร์ด หรือปัญหาที่ fixture', 'เลือก แล้วกดรัน ICT', `<div class="defs">${FAULTS.map((f, i) => `<button data-f="${i}" aria-pressed="${i === fault}">${f[0]}</button>`).join('')}</div>
    <p class="defnote">กดรันซ้ำหลายแผ่นได้ ผลทุกแผ่นจะอยู่ใน log ทางขวา</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { fault = +b.dataset.f; labCard(api); api.side(labSide(api)); } };
}
const labSide = (api, r) => `<div class="blk stepc"><h3><i>?</i>รัน ICT ทีละแผ่น</h3><p>ICT หาลัดกับขาดก่อน แล้วจึงวัดค่าชิ้นส่วน เลือกปัญหาหนึ่งแบบ แล้วกด <b>รัน ICT</b> หลาย ๆ ครั้ง ดูว่า fail ซ้ำจุดเดิมไหม</p></div>
  <div class="blk"><div class="result">${r || `ปัญหาตอนนี้: <b>${FAULTS[fault][0]}</b>`}</div></div>`;
function labEnter(api) {
  calm(api); mode(api, 'ict'); hlChip(api, []); hlPad(api, []); setZ(api, UPZ, PRUP); api.chip(null); meterTxt(api, 'ICT', 'พร้อม');
  sn = 0; runs = []; labCard(api); panelPin(api);
  api.cardB('log ของ ICT', 'SN และค่าเป็นตัวอย่าง', api.logTable(['SN', 'ขั้น', 'ค่า', 'ผล'], 'กดรัน ICT'));
  api.side(labSide(api));
}

TDX.add({
  id: 'b1-21',
  title: 'ICT, flying probe และ JTAG',
  sub: 'สามวิธีนี้อยู่ฝั่ง "ประกอบถูกไหม" และ **ชี้ได้ถึงชิ้นหรือเส้นที่เสีย** แต่ละวิธีแตะบอร์ดคนละแบบ ถ้าเข้าใจว่ามันแตะยังไง ก็จะแยกได้ว่า fail มาจากบอร์ดหรือจากเครื่องทดสอบ',
  cap: 'บอร์ดบน fixture แบบ bed-of-nails ทางซ้าย และภาพขยายทางขวา ชื่อชิ้นและค่าเป็นตัวอย่าง',
  alt: 'fixture แบบ bed-of-nails มีแผ่นกด เข็ม และเครื่องวัด ICT พร้อมภาพขยายเข็ม วงจร guard และ chain ของ JTAG',
  view: [1040, 600],
  css: `
#scene .x21-base.ft{fill:#4a4f56}#scene .x21-base.fl,#scene .x21-base.fr{fill:#2f3338}#scene .x21-base{stroke:#1b1e22}
#scene .x21-silk{fill:none;stroke:#f2f2ea;stroke-width:1.1;opacity:.85}
#scene .x21-p1{fill:#c9cdd2}
#scene .x21-cap.ft,#scene .x21-cap.fl,#scene .x21-cap.fr{fill:#d5d8dc;stroke:#7d848c}
#scene .x21-pad.hit{fill:#fff6c2;stroke:var(--y);stroke-width:2.2}
#scene #x21sig{fill:var(--y);stroke:#8a6200;stroke-width:1.5}
#scene .x21-r.hi{stroke:var(--y);stroke-width:4}
#scene .x21-post.ft,#scene .x21-post.fl,#scene .x21-post.fr{fill:#c9cdd2;stroke:#7d848c}
#scene .x21-bar.ft,#scene .x21-bar.fl,#scene .x21-bar.fr{fill:#e8c46a;stroke:#a07a26}
#scene .x21-pin{stroke:#b38a2e;stroke-width:3;stroke-linecap:round}#scene .x21-pin.on{stroke:var(--y)}
#scene .x21-pcb{fill:#2f7a4f;stroke:#1f5a3a;stroke-width:1.2;fill-opacity:.82}
#scene .x21-pcbs{fill:#1f5a3a;stroke:#1f5a3a}
#scene .x21-pad{fill:#d9a441;stroke:#9c7a26;stroke-width:.8}#scene .x21-pad.on{fill:var(--y);stroke:#fff}#scene .x21-pad.bad{fill:var(--r);stroke:#fff}
#scene .x21-chip .ft{fill:#2f3439!important;stroke:#111!important}#scene .x21-chip .fl,#scene .x21-chip .fr{fill:#1b1f23!important;stroke:#111!important}
#scene .x21-chip.on .ft{stroke:var(--y)!important;stroke-width:2.4!important}
#scene .x21-cl{font:600 12px var(--mono);fill:#ffe680}
#scene .x21-res.ft{fill:#22262b}#scene .x21-res.fl,#scene .x21-res.fr{fill:#111316}#scene .x21-res{stroke:#000}
#scene .x21-press.ft{fill:#e3e6ea;fill-opacity:.32}#scene .x21-press.fl,#scene .x21-press.fr{fill:#c9cdd2;fill-opacity:.55}#scene .x21-press{stroke:#6e757d}
#scene .x21-inst.ft{fill:#5a6068;stroke:#24282d}#scene .x21-inst.fl,#scene .x21-inst.fr{fill:#3c4148;stroke:#24282d}
#scene .x21-meter .scr{fill:#16301f!important;opacity:1}
#scene .x21-m1{font:600 13px var(--mono);fill:#7dffb0}#scene .x21-m2{font:600 12px var(--mono);fill:#7dffb0}#scene .x21-m2.bad{fill:#ff8a8a}
#scene .x21-cab{fill:none;stroke:var(--fs);stroke-width:2}
#scene .x21-chain{fill:none;stroke:var(--blue);stroke-width:1.8;stroke-dasharray:5 3}
#scene #x21jdot{fill:var(--blue);stroke:#fff;stroke-width:1.5}
#scene .x21-gan{display:none}#scene .fly .x21-gan{display:inline}#scene .fly .x21-bed{display:none}#scene #x21lbl.fly .x21-gan{display:inline}#scene #x21lbl.fly .x21-bed{display:none}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x21-beam{stroke:var(--fs);stroke-width:5;stroke-linecap:round;opacity:.75}
#scene .x21-prl{stroke:var(--ink);stroke-width:3}#scene .x21-prh{fill:var(--fs)}
#scene .x21-pc{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x21-pt{font:600 14px var(--sans);fill:var(--ink2)}
#scene .x21-pl{font:500 13px var(--sans);fill:var(--ink)}#scene .x21-pl.bad,#scene .x21-pl.red{fill:var(--r)}#scene .x21-pl.blue{fill:var(--blue);font-weight:700}
#scene .x21-zb{fill:#e8c46a;stroke:#a07a26;stroke-width:1.5}#scene .x21-zs{fill:none;stroke:#7a5c1a;stroke-width:1.8}#scene .x21-zpl{stroke:#b38a2e;stroke-width:6;stroke-linecap:round}
#scene .x21-zpcb{fill:#2f7a4f;stroke:#1f5a3a}#scene .x21-zpad{fill:#d9a441}#scene .x21-dirt{fill:#8a5a2b}
#scene .x21-sn{fill:var(--r)}#scene .x21-mn{fill:var(--ink)}
#scene .x21-w{fill:none;stroke:var(--ink);stroke-width:2}
#scene .x21-r{fill:var(--pan);stroke:var(--ink);stroke-width:2}#scene .x21-r.g{stroke:var(--ink2)}
#scene .x21-rl{font:600 12.5px var(--mono)}
#scene .x21-gn{fill:var(--line)}#scene .x21-gn.on{fill:var(--g)}
#scene .x21-gw{stroke:var(--line);stroke-width:2.4;stroke-dasharray:4 3}#scene .x21-gw.on{stroke:var(--g);stroke-dasharray:none}
#scene .x21-gb{fill:var(--soft);stroke:var(--line)}#scene .x21-gb.on{fill:var(--gsoft);stroke:var(--g)}
#scene .x21-gt{font:600 12.5px var(--sans)}
#scene .x21-path{fill:none;stroke:none}
#scene .x21-cur{fill:var(--y);stroke:#8a6200;opacity:0}#scene .x21-cur.alt{fill:#e8892b}
#scene .x21-big{font:700 22px var(--mono)}#scene .x21-big.ok{fill:var(--g)}#scene .x21-big.bad{fill:var(--r)}
#scene .x21-th{font:600 13px var(--mono);fill:var(--blue)}#scene .x21-th.hi{fill:var(--yink)}
#scene .x21-fo{font:12px/1.3 var(--sans);color:var(--ink)}#scene .x21-fo.hi{background:var(--ysoft)}
#scene .x21-cell rect{fill:#fff;stroke:#8a8f95}#scene .x21-cell text{font:700 13px var(--mono);fill:#14205e!important}
#scene .x21-cell.hot rect{fill:var(--ysoft);stroke:var(--y)}
#scene .x21-jc{fill:#2f3439;stroke:#111}#scene .x21-jn{font:600 14px var(--mono);fill:#ffe680!important}
#scene .x21-cw{fill:none;stroke:var(--blue);stroke-width:2.2}
#scene .x21-x{stroke:var(--r);stroke-width:3}
#scene .x21-net{fill:none;stroke:var(--line);stroke-width:3}#scene .x21-net.one{stroke:var(--y)}
#scene .x21-nl{font:500 12px var(--mono)}#scene .x21-open{font:700 12px var(--sans);fill:var(--r)}
#scene .x21-bit{font:700 14px var(--mono);fill:var(--blue)}
#scene .x21-mono{font-family:var(--mono);font-weight:600}
#scene .x21-lb{font:600 13px var(--sans)}
.x21-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x21-sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.x21-sl select{height:38px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 14px var(--mono);color:var(--ink)}
.x21-big2{font:600 26px/1.25 var(--mono);padding:8px 16px 6px;color:var(--blue)}.x21-big2.bad{color:var(--r)}
.x21-big2 small{display:block;font:500 13px var(--sans);color:var(--ink2)}
.x21-in{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px 16px}
.x21-in label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--ink2)}
.x21-in input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.x21-bits{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px 16px 4px}
.x21-bits button{border:1px solid var(--line);background:var(--pan);padding:6px;display:flex;flex-direction:column;align-items:center;min-height:56px}
.x21-bits button small{font:500 11.5px var(--mono);color:var(--ink2)}.x21-bits button b{font:700 20px var(--mono)}
.x21-bits button.one{border-color:var(--y);background:var(--ysoft)}
.x21-hot{color:var(--r)}
`,
  steps: [
    {t: 'ICT วัดชิ้นส่วนด้วยเข็ม',
      say: [
        "ICT ย่อมาจาก in-circuit test คือการวัดชิ้นส่วนทีละตัว ทั้งที่ชิ้นส่วนยังบัดกรีอยู่บนบอร์ด",
        "เครื่องมือหลักคือ fixture แบบ bed-of-nails แปลตรง ๆ ว่าเตียงตะปู ดูกล่องสีครีมด้านล่าง มีเข็มสีทองตั้งขึ้นเป็นแถว",
        "ตอนนี้แผ่นกดด้านบนกำลังลงมา ดันบอร์ดสีเขียวให้ลงไปแตะปลายเข็ม เข็มทุกอันแตะจุดทดสอบที่เรียกว่า test pad พร้อมกัน แล้วเปลี่ยนเป็นสีเหลือง",
        "ดูภาพขยายทางขวา เข็มแบบนี้เรียกว่า pogo pin มีปลาย สปริง และกระบอก เมื่อบอร์ดกดลง สปริงจะหดเพื่อให้ปลายเข็มกดแน่นพอ",
        "เข็มแต่ละอันดันบอร์ดขึ้น ถ้ามี 300 เข็ม เข็มละ 120 กรัมแรง ก็รวมได้ราว 36 กิโลกรัมแรง fixture จึงต้องมีเสารองบอร์ดไว้ไม่ให้บอร์ดโก่ง",
        "ICT วัดตอนที่บอร์ดยังไม่ได้จ่ายไฟเลี้ยง เพราะเครื่องป้อนสัญญาณเล็ก ๆ ของมันเอง ดูจอเครื่องวัดทางขวาของ fixture",
        "ลำดับที่พบบ่อยคือ หาจุดลัดและจุดขาดก่อน แล้วจึงวัดค่า R ค่า C ไดโอด และขั้ว เพราะถ้ามีจุดลัดอยู่ ค่าที่วัดหลังจากนั้นจะผิดหมด",
        "สิ่งที่ต้องจำคือ ICT ใช้เข็มแตะ test pad ตอนไม่มีไฟ และชี้ได้ถึงชิ้นที่เสีย เช่น R27"],
      p: '`ICT` (in-circuit test) วัดชิ้นส่วนทีละจุดทั้งที่ยังบัดกรีอยู่บนบอร์ด fixture แบบ `bed-of-nails` ถูกสร้างเฉพาะรุ่น มีเข็มเป็นร้อยเป็นพันแตะ test pad พร้อมกัน **วัดตอนที่บอร์ดยังไม่ได้จ่ายไฟเลี้ยง** เพราะ ICT ป้อนสัญญาณเล็ก ๆ ของมันเอง',
      kv: [['ลำดับที่พบบ่อย', '**หาลัดกับขาดก่อน** แล้วจึงวัดค่า R C ไดโอด และขั้ว'], ['เหตุผล', 'ถ้ามีจุดลัด ค่าที่วัดหลังจากนั้นจะผิดหมด'], ['แรงดันบอร์ด', '300 เข็ม × 120 gf ≈ 36 kgf จึงต้องมีเสารองบอร์ด'], ['pogo pin', 'เข็มที่มีปลาย สปริง และกระบอก']],
      mis: ['**รันซ้ำไปเรื่อย ๆ จนผ่าน** ทำให้ซ่อนทั้งเข็มที่เสื่อมและบอร์ดที่เสียเป็น ๆ หาย ๆ ทุก fail ต้องอยู่ใน log', 'fail จุดเดิมหลายแผ่นแล้วโทษบอร์ด ทั้งที่ควรแจ้งคนดูแล fixture ให้ส่องเข็มก่อน'],
      photos: [{f: 'pogo_pins.jpg', t: 'นี่คือ pogo pin ของจริง ดูแท่งสีทองที่มีปลายเรียวยื่นออกมา ข้างในกระบอกมีสปริงที่ทำให้ปลายยุบลงได้'}, {f: 'pcb_test_fixture.jpg', t: 'ภาพวาดอย่างง่ายของ fixture แบบ bed-of-nails ดูแถวจุดสีทองใต้บอร์ดสีเขียว คือปลายเข็มที่ดันขึ้นมาแตะบอร์ด ส่วนกล่องด้านบนคือแผ่นกด'}],
      q: {q: 'ทำไม ICT ต้องหาจุดลัดก่อนวัดค่า R และ C', o: ['เพราะถ้ามีจุดลัด ค่าที่วัดหลังจากนั้นจะผิดหมด', 'เพราะหาจุดลัดใช้เวลานานที่สุด', 'เพราะลูกค้ากำหนดให้ทำ'], a: 0, w: 'จุดลัดทำให้กระแสไหลผิดทาง ค่า R และ C ที่วัดต่อจากนั้นจึงเชื่อไม่ได้'}},
    {t: 'guard กันกระแสอ้อม',
      say: [
        "บนบอร์ดจริง ชิ้นส่วนไม่ได้อยู่ลอย ๆ ตัวเดียว มันต่อกับชิ้นอื่นหลายทาง",
        "ดูวงจรทางขวา เราอยากวัด Rx ที่อยู่ด้านบน แต่มี Ra กับ Rb ต่อเป็นทางอ้อมขนานอยู่ด้านล่าง",
        "รอบแรกยังไม่มี guard ดูจุดสีส้มที่วิ่งอ้อมลงไปทางด้านล่าง กระแสส่วนหนึ่งไม่ได้ผ่าน Rx เครื่องจึงคิดว่า Rx มีค่าต่ำกว่าจริง",
        "ตัวอย่างเช่น Rx คือ 10 กิโลโอห์ม ทางอ้อมรวมเป็น 9.4 กิโลโอห์ม เครื่องจะอ่านได้แค่ราว 4.8 กิโลโอห์ม จนตกเกณฑ์ทั้งที่ชิ้นดี",
        "รอบที่สองเราเพิ่มเข็ม guard ที่จุดกลางของทางอ้อม เข็มนี้ตรึงแรงดันไว้ กระแสจึงไม่ไหลอ้อม และเครื่องอ่านได้ 10 กิโลโอห์มตรงตามจริง",
        "คนที่เลือกว่าจะตั้ง guard ตรงไหน คือคนเขียนโปรแกรม ICT ซึ่งวันหนึ่งอาจเป็นเรา",
        "สิ่งที่ต้องจำคือ ถ้าค่า R ต่ำกว่าจริงแปลก ๆ ให้สงสัยทางอ้อมและ guard ก่อนเปลี่ยนชิ้น"],
      p: 'ชิ้นส่วนบนบอร์ดต่อถึงกันหลายทาง ถ้ามีชิ้นที่ต่อขนานกับตัวที่เราวัด กระแสบางส่วนจะอ้อมไปทางนั้น **ทำให้ Rx อ่านได้ต่ำกว่าจริง** เข็ม `guard` จะตรึงแรงดันที่จุดกลางของทางอ้อมไว้ กระแสจึงไม่อ้อม',
      kv: [['ใครตั้ง guard', 'คนเขียนโปรแกรม ICT เป็นคนเลือกว่าจะตั้ง guard ตรงไหน'], ['ไม่มี guard', 'อ่านได้ Rx ขนานกับทางอ้อม ค่าจึงต่ำกว่าจริง'], ['มี guard', 'อ่านได้ค่าของ Rx เอง']],
      mis: ['ICT ฟ้องว่า R ต่ำกว่าเกณฑ์ แล้วเปลี่ยนชิ้นทันที ทั้งที่ต้นเหตุอาจเป็นโปรแกรมที่ยังไม่ได้ตั้ง guard ตรงทางอ้อม'],
      photos: [{f: 'test_pad.jpg', t: 'วงกลมสีแดงล้อม test pad ของจริง เป็นจุดกลมสีเงินที่ไม่มีชิ้นส่วนวางอยู่ เข็ม ICT รวมทั้งเข็ม guard จะมาแตะที่จุดแบบนี้'}],
      q: {q: 'วัด R 10 kΩ ที่มีทางอ้อม 9.4 kΩ ขนานอยู่ โดยไม่มี guard จะอ่านได้ราวเท่าไร', o: ['ราว 4.8 kΩ', 'ราว 10 kΩ', 'ราว 19 kΩ'], a: 0, w: '10 kΩ ขนานกับ 9.4 kΩ ได้ราว 4.8 kΩ จึงอ่านต่ำกว่าจริงเกือบครึ่ง'}},
    {t: 'flying probe',
      say: [
        "fixture ของ ICT ต้องสร้างเฉพาะรุ่น และใช้เวลาหลายสัปดาห์ ถ้าบอร์ดเป็นรุ่นใหม่ที่ผลิตแค่ไม่กี่สิบแผ่น ก็ยังไม่คุ้มที่จะสร้าง",
        "ทางเลือกคือ flying probe ดูเข็มสองอันที่ห้อยจากคานด้านบน มันยกขึ้น เลื่อนไป แล้วจิ้มลงทีละจุด",
        "ทุกครั้งที่เข็มลง จุดทดสอบจะเปลี่ยนเป็นสีเหลือง และตัวนับทางขวาจะเพิ่มขึ้นทีละสองจุด",
        "ข้อดีคือไม่ต้องสร้าง fixture เปลี่ยนรุ่นก็แค่แก้โปรแกรม",
        "ข้อเสียคือช้ามาก ICT แตะทุกจุดพร้อมกันและใช้เวลาระดับนาทีต่อแผ่น แต่ flying probe อาจใช้หลายสิบนาทีต่อแผ่น",
        "ทั้งสองแบบยังต้องใช้ test pad อยู่ดี ขาไหนไม่มี pad ก็แตะไม่ได้",
        "สิ่งที่ต้องจำคือ ผลิตจำนวนมากใช้ ICT ส่วนบอร์ดใหม่จำนวนน้อยใช้ flying probe"],
      p: '`flying probe` ใช้เข็มไม่กี่อันติดแขนกล วิ่งไปแตะทีละจุด จึง **ไม่ต้องสร้าง fixture** เหมาะกับบอร์ดใหม่ที่ผลิตแค่ไม่กี่สิบแผ่น เปลี่ยนรุ่นก็แค่แก้โปรแกรม แต่ช้ากว่ามาก',
      kv: [['ICT', 'ระดับนาทีต่อแผ่น แต่ fixture ใหม่ใช้เวลาหลายสัปดาห์'], ['flying probe', 'อาจใช้หลายสิบนาทีต่อแผ่น'], ['ทั้งสองแบบ', 'มองไม่เห็นขาที่ไม่มี test pad']],
      mis: ['fail จุดเดิมหลายแผ่นแล้วโทษบอร์ด ควรแจ้งคนดูแลให้ส่องเข็มก่อน'],
      photos: [{f: 'test_pad.jpg', t: 'ดูจุดกลมสีเงินหลายจุดบนบอร์ด ทั้งที่มีวงแดงล้อมและที่กระจายอยู่รอบ ๆ เข็มของ flying probe ต้องวิ่งไปแตะจุดเหล่านี้ทีละจุด'}],
      q: {q: 'บอร์ดรุ่นใหม่ ผลิตแค่ 30 แผ่น ควรใช้อะไรตรวจด้วยเข็ม', o: ['สร้าง fixture ICT ใหม่', 'flying probe', 'ไม่ต้องตรวจ'], a: 1, w: 'ผลิตไม่กี่สิบแผ่นยังไม่คุ้มเวลาหลายสัปดาห์ที่ใช้สร้าง fixture flying probe แค่แก้โปรแกรมก็ใช้ได้'}},
    {t: 'JTAG ให้ชิปตรวจขากันเอง',
      say: [
        "ขาใต้ชิป BGA ถูกตัวชิปบังอยู่ เข็มจึงแตะไม่ถึง JTAG แก้ปัญหานี้ด้วยการให้ชิปตรวจขาของตัวเอง",
        "JTAG ใช้สายไม่กี่เส้น คือ TCK เป็นสัญญาณจังหวะ TMS เป็นตัวสั่งโหมด TDI เป็นข้อมูลเข้า และ TDO เป็นข้อมูลออก หลายชิปต่อกันเป็นสายเดียวเรียกว่า chain",
        "ก่อนอื่นเครื่องจะอ่าน IDCODE ซึ่งเป็นเลข 32 บิตของแต่ละชิป เพื่อยืนยันว่าเจอชิปครบและตรงรุ่น",
        "ดูภาพขยายทางขวา ช่องสี่เหลี่ยมเล็กในแต่ละชิปคือ boundary cell บิตจะถูกเลื่อนเข้าทาง TDI ทีละหนึ่งบิตทุกจังหวะ TCK จนไปอยู่ในช่องของ U1",
        "จากนั้น U1 ขับบิตออกไปที่ขาของมัน บิตวิ่งไปตามเส้นบนบอร์ด แล้ว U2 จับค่าที่ขาของตัวเองไว้",
        "เส้นแรกในตัวอย่างนี้ขาด U1 ขับ 1 แต่ U2 อ่านได้ 0 เมื่อเลื่อนบิตออกทาง TDO เครื่องจึงรายงานว่า U1.B14 ไปที่ U2.K3 คาดว่า 1 แต่อ่านได้ 0",
        "ได้ชื่อขาแบบนี้แล้ว ก็ส่งบอร์ดไปส่อง X-ray ตรงขานั้นได้เลย",
        "สิ่งที่ต้องจำคือ ถ้าขึ้น chain not found ต้องแก้ chain ก่อน เช่นเช็กไฟเลี้ยงชิปและ jumper แล้วค่อยอ่าน fail ของแต่ละเส้น"],
      p: '`JTAG` (IEEE 1149.1) ใช้สายไม่กี่เส้นคุยกับชิป วิธีตรวจขาเรียกว่า `boundary scan` ขาสัญญาณมี boundary cell ที่สั่งให้ขาส่ง 0 หรือ 1 แล้วไปอ่านที่ขาของชิปปลายทาง **ใช้ตรวจขาใต้ BGA ที่เข็มแตะไม่ถึง** และต้อง **แก้ chain ให้ได้ก่อน** แล้วจึงอ่าน fail ของเส้น',
      kv: [['สาย', '`TCK` `TMS` `TDI` `TDO` บางชิปมี `TRST` ต่อหลายชิปเป็น chain'], ['BSDL', 'ไฟล์บอกขาของชิป ต้องตรงรุ่น'], ['IDCODE', 'เลข 32 บิต บอกว่าเจอชิปครบและตรงรุ่น'], ['ผล fail', 'เช่น `U1.B14 -> U7.K3 expected 1 read 0` ได้ชื่อขาแล้วส่งส่อง X-ray']],
      mis: ['`chain not found` อาจเป็นเพราะชิปยังไม่มีไฟเลี้ยง หรือ jumper ตั้งผิด', 'JTAG ผ่านแล้วคิดว่าไฟเลี้ยง สัญญาณเร็ว หรือโปรแกรมในชิปดีหมด ทั้งที่ JTAG ไม่ได้ตรวจเรื่องเหล่านี้'],
      photos: [{f: 'jtag_header.jpg', t: 'มุมซ้ายล่างของบอร์ดมีขาเสียบสองแถวที่มีป้าย JTAG1 พิมพ์ไว้ข้าง ๆ เป็นจุดที่ต่อสาย JTAG เข้าไปคุยกับชิปบนบอร์ด'}],
      q: {q: 'สแกน JTAG แล้วขึ้น chain not found ควรทำอะไรก่อน', o: ['อ่าน fail ของแต่ละเส้น', 'แก้ chain ก่อน เช่นเช็กไฟเลี้ยงชิปและ jumper', 'เปลี่ยนชิป U1 ทันที'], a: 1, w: 'ถ้า chain ยังไม่ครบ บิตก็วิ่งไม่ถึง TDO ผลของทุกเส้นจึงเชื่อไม่ได้'}}
  ],
  draw(api) {
    I = api.iso(30, 268, 150); CZ = 30 * .72;
    const {box, top, text, pts, P} = I, f = f1;
    let s = I.grid(-2, 16, -2, 10);
    // bed: base, support posts, pin barrels, pins
    let bed = box(-.4, -.4, 0, 10.8, 8.3, 1.2, 'x21-base');
    PADS.forEach(([x, y]) => { bed += box(x - .12, y - .12, 1.2, .24, .24, .7, 'x21-bar'); });
    PADS.forEach((_, k) => { bed += `<line class="x21-pin" id="x21pn${k}"/>`; });
    for (const [x, y] of [[.1, .1], [9.6, .1], [.1, 7.1], [9.6, 7.1]]) bed += box(x, y, 1.2, .3, .3, 1.1, 'x21-post');
    s += `<g id="x21root"><g class="x21-bed">${bed}</g>`;
    // flying probe gantry (hidden unless .fly)
    s += `<g class="x21-gan">${box(-.4, -.4, 0, 10.8, 8.3, 2.1, 'x21-base')}${box(-.9, -.4, 0, .4, .4, 4.3, 'x21-post')}${box(10.5, -.4, 0, .4, .4, 4.3, 'x21-post')}${box(-.9, 7.5, 0, .4, .4, 4.3, 'x21-post')}${box(10.5, 7.5, 0, .4, .4, 4.3, 'x21-post')}</g>`;
    // board (moves up/down with the press)
    let brd = top(BZ, 0, 10, 0, 7.5, 'x21-pcb') + I.poly([[0, 7.5, BZ], [10, 7.5, BZ], [10, 7.5, BZ - .12], [0, 7.5, BZ - .12]], 'x21-pcbs') + I.poly([[10, 0, BZ], [10, 7.5, BZ], [10, 7.5, BZ - .12], [10, 0, BZ - .12]], 'x21-pcbs');
    PADS.forEach(([x, y], k) => { brd += `<polygon class="x21-pad" id="x21pad${k}" points="${pts([[x - .22, y - .22, BZ + .01], [x + .22, y - .22, BZ + .01], [x + .22, y + .22, BZ + .01], [x - .22, y + .22, BZ + .01]])}"/>`; });
    brd += `<polyline class="x21-chain" points="${pts(CHAIN())}"/>`;
    brd += `<g class="x21-chip" data-k="HDR">${box(HDR[0], HDR[1], BZ, .8, 1.4, .3)}</g>` + text(HDR[0] + .4, HDR[1] + .7, BZ + .3, 'JTAG', 'x21-lb', -12);
    for (const [k, [x, y]] of Object.entries(CH)) {
      // white silkscreen outline and a pin-1 dot, as on a real BGA
      brd += `<polygon class="x21-silk" points="${pts([[x - .14, y - .14, BZ + .005], [x + 1.74, y - .14, BZ + .005], [x + 1.74, y + 1.74, BZ + .005], [x - .14, y + 1.74, BZ + .005]])}"/>`;
      brd += `<g class="x21-chip" data-k="${k}">${box(x, y, BZ, 1.6, 1.6, .35)}</g>` + text(x + .8, y + .8, BZ + .35, k, 'x21-cl', 4);
      const [d1, d2] = P(x + .22, y + .22, BZ + .35); brd += `<circle class="x21-p1" cx="${f(d1)}" cy="${f(d2)}" r="2.6"/>`;
    }
    brd += box(3.6, 1.75, BZ, .7, .4, .2, 'x21-res') + box(3.6, 1.75, BZ, .14, .4, .21, 'x21-cap') + box(4.16, 1.75, BZ, .14, .4, .21, 'x21-cap') + text(3.95, 1.95, BZ + .2, 'R27', 'x21-lb', -8);
    s += `<g id="x21brd">${brd}</g>`;
    // press plate
    s += `<g class="x21-bed" id="x21press">${box(-.3, -.3, PRZ, 10.6, 8.1, .35, 'x21-press')}${box(4, 3, PRZ + .35, 2, 1.8, .8, 'x21-press')}</g>`;
    // flying probes
    for (const i of [0, 1]) s += `<g class="x21-gan"><line class="x21-beam" id="x21beam${i}"/><g id="x21pr${i}"><line class="x21-prl"/><circle class="x21-prh" r="7"/></g></g>`;
    s += `<circle id="x21jdot" r="6" style="opacity:0"/><circle id="x21sig" r="5.5" style="opacity:0"/></g>`;
    // ICT meter + cables
    s += `<polyline class="x21-cab" points="${pts([[10.4, 2, .6], [11.6, 2, .3], [11.6, 3, .3]])}"/><polyline class="x21-cab" points="${pts([[10.4, 5, .6], [11.6, 5, .3], [11.6, 4.5, .3]])}"/>`;
    s += `<g class="x21-meter">${box(11.6, 1.8, 0, 2.6, 3.2, 2.2, 'x21-inst')}${I.fx(14.2, 2.0, 4.8, .45, 2.0, 'scr')}</g>`;
    const [mx, my] = P(14.2, 3.4, 1.55), [nx, ny] = P(14.2, 3.4, .85);
    s += `<text class="x21-m1" id="x21m1" x="${f(mx)}" y="${f(my)}" text-anchor="middle">ICT</text><text class="x21-m2" id="x21m2" x="${f(nx)}" y="${f(ny)}" text-anchor="middle"></text>`;
    s += text(12.9, 5.0, 0, 'เครื่องวัด ICT', 'nm', 22);
    s += `<g id="x21lbl"><g class="x21-bed">${text(5, -.4, 4.6, 'แผ่นกด', 'sb', -4)}${text(4.5, 7.9, 0, 'fixture bed-of-nails', 'nm', 50)}</g><g class="x21-gan">${text(4.5, 7.9, 0, 'flying probe แขนกลวิ่งแตะทีละจุด', 'nm', 50)}</g></g>`;
    // right zoom panel
    s += `<g id="x21pan" transform="translate(648,40)"></g>`;
    return s;
  },
  init(api) { probeAt(api, 0, 2, 1, BZ + 1.1); probeAt(api, 1, 7, 6, BZ + 1.1); },
  before(api, k) {
    calm(api); api.chip(null); hlChip(api, []); hlPad(api, []); api.q('#x21jdot').style.opacity = 0;
    mode(api, k === 2 ? 'fly' : 'ict');
    if (k === 2 || k === 3) setZ(api, BZ, PRUP); else setZ(api, UPZ, PRUP);
    meterTxt(api, 'ICT', k === 3 ? 'JTAG' : 'พร้อม');
    if (k === 0) { panelPin(api); setZ(api, UPZ, PRUP); api.cardB('log ของ ICT', 'ค่าเป็นตัวอย่าง', api.logTable(['ขั้น', 'ค่า', 'เกณฑ์', 'ผล'], 'กด PLAY')); }
    if (k === 1) { guard = true; panelGuard(api); api.cardB('วัด R27', 'ค่าเป็นตัวอย่าง', api.logTable(['guard', 'อ่านได้', 'ผล'], 'กด PLAY')); }
    if (k === 2) { panelCompare(api); api.cardB('เทียบเวลาแตะ', 'ภาพจำลอง', api.logTable(['วิธี', 'แตะยังไง', 'จุดที่แตะ'], 'กด PLAY')); }
    if (k === 3) { drive = [1, 0, 1, 1]; openNet = 0; broken = false; panelJtag(api, {net: drive}); jtagLog(api); }
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // motion runs for the whole time the teacher talks; cue() adds what each sentence names
    if (k === 0) await amb0(api);
    if (k === 1) { do { await guardFlow(api, 1500); } while (talking()); }
    if (k === 2) await amb2(api);
    if (k === 3) await amb3(api);
    await Q; api.chip(null);
  },
  cue,
  lab: {
    say: [
      "ในโหมดนี้ คุณเป็นคนรัน ICT เองทีละแผ่น",
      "เลือกปัญหาหนึ่งแบบ เช่น ขาลัดกัน หรือ R27 ผิดค่า แล้วกดรัน ดูว่า ICT หยุดที่ขั้นไหน",
      "ลองเลือกเข็มมีคราบ แล้วกดรันหลายครั้ง สังเกตว่าบางแผ่น fail ที่จุดเดิม แต่บางแผ่นผ่าน",
      "อาการแบบนี้ให้แจ้งคนดูแล fixture ส่องเข็มก่อน และอย่ารันซ้ำจนผ่านแล้วลืมบันทึก"],
    name: 'รัน ICT เอง', run: 'รัน ICT',
    photos: [{f: 'pogo_pins.jpg', t: 'ปลาย pogo pin สีทองเล็กมาก ถ้ามีคราบหรือฝุ่นติดที่ปลาย เข็มจะแตะไม่ติดบางครั้ง จึงเกิด fail ที่จุดเดิมแบบเป็น ๆ หาย ๆ'}],
    enter: labEnter,
    async go(api) {
      const F = FAULTS[fault][1], id = 'TB25-' + String(301 + sn++).padStart(4, '0');
      const [mx, my] = I.P(12.9, 1.8, 2.4);
      api.side(labSide(api)); meterTxt(api, 'ICT', id);
      await pressDown(api); hlPad(api, PADS.map((_, i) => i));
      // a dirty pin fails "open" on some runs only
      const dirtyFail = F === 'dirty' && Math.random() < .6;
      const steps = [
        ['SHORTS', F === 'short' ? 'NET_3V3 – GND ลัด' : 'ไม่มีลัด', F !== 'short'],
        ['OPENS', dirtyFail ? 'pad 7 เปิด' : 'ไม่มีขาด', !dirtyFail],
        ['R27', F === 'val' ? '4.70 kΩ' : F === 'noguard' ? kfmt(par(10000, 9400)) : '10.02 kΩ', F !== 'val' && F !== 'noguard'],
        ['C12', '98 nF', true]
      ];
      let first = null;
      for (const [a, v, ok] of steps) {
        meterTxt(api, a, ok ? 'PASS' : 'FAIL', ok ? '' : 'bad');
        if (a === 'OPENS' && !ok) hlPad(api, [7], 'bad');
        if (a === 'R27') hlPad(api, [8, 9], ok ? 'on' : 'bad');
        api.log([id, a, v, api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')], ok ? '' : 'bad');
        await api.sleep(700);
        if (!ok) { first = [a, v]; api.chip(mx - 240, my - 70, `${a} FAIL ${v}`, 'bad'); break; }
      }
      runs.push({id, F, first});
      await pressUp(api);
      if (!first) api.chip(mx - 240, my - 70, 'ผ่านทุกขั้น');
      const nDirty = runs.filter(r => r.F === 'dirty').length, nFail = runs.filter(r => r.F === 'dirty' && r.first).length;
      const R = {
        none: '<b class="ok">ผ่านทุกขั้น</b> ICT ไม่เจอลัด ไม่เจอขาด และค่าทุกชิ้นอยู่ในเกณฑ์',
        short: '<b class="bad">SHORTS fail ตั้งแต่ขั้นแรก</b> ICT หยุดตรงนี้ เพราะถ้ามีจุดลัด ค่าที่วัดหลังจากนั้นจะผิดหมด ต้องหาจุดลัดให้เจอก่อน',
        val: '<b class="bad">R27 fail</b> ค่าที่อ่านได้ห่างจากเกณฑ์มาก ICT ชี้ได้ถึงชิ้น ช่างจึงรู้ว่าต้องดู R27',
        noguard: `<b class="may">R27 fail แต่ชิ้นอาจไม่เสีย</b> อ่านได้ ${kfmt(par(10000, 9400))} เพราะไม่มี guard กระแสจึงอ้อมผ่านทางขนาน ควรให้คนเขียนโปรแกรม ICT ดูเรื่อง guard ก่อนเปลี่ยนชิ้น`,
        dirty: `<b class="may">เข็มมีคราบ</b> รันไป ${nDirty} แผ่น fail ที่ pad 7 ${nFail} แผ่น ถ้า <b>fail จุดเดิมหลายแผ่น แต่รันซ้ำแล้วผ่าน</b> ให้แจ้งคนดูแล fixture ส่องเข็มก่อนโทษบอร์ด และทุก fail ต้องอยู่ใน log ห้ามรันซ้ำจนผ่านแล้วลืม`
      };
      api.side(labSide(api, R[F]));
    }
  }
});
}
