/* สรุป Linux หน้างาน · หน้า 05 สาย console, /dev/ttyUSB และ picocom
   Facts: TestBench/handbook/summary4/p05_console.py (deeper: handbook-linux/src/L2.py 2.5-2.7)
   Real computation: 8N1 framing of a typed character (LSB first, start + stop bits), baud -> characters per second,
   bit width and time for a boot log; ttyUSB numbering by discovery order (FT4232H takes four) vs by-id;
   picocom open outcome from permission, lock, device, baud and flow settings (lab). */
{
const E = TDX.api.esc;
let I, API;
/* ---------- motion core: dots on paths, pulsing highlights, blinking LEDs ---------- */
let NOW = -1, LIVE = [], PH = 0;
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
const dots = (name, n, cls = '') => Array.from({length: n}, (_, j) => `<circle class="x305-dot ${cls}" data-p="${name}" data-k="${(j / n).toFixed(3)}" r="4.2" cx="-20" cy="-20"/>`).join('');
function setFocus(api, ids) { api.qa('.x305-hl').forEach(h => { const on = ids.includes(h.id.slice(8)); h.classList.toggle('on', on); if (!on) h.style.opacity = ''; }); }
function frame(api, ph) {
  PH = ph;
  api.qa('.x305-dot').forEach(d => {
    const p = d.dataset.p, on = LIVE.includes(p) && PATHS[p];
    d.style.opacity = on ? 1 : 0;
    if (on) { const [x, y] = ptAlong(PATHS[p], (ph * (SPD[p] || .5) + +d.dataset.k) % 1); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); }
  });
  api.qa('.x305-hl.on').forEach(h => { h.style.opacity = (.4 + .6 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
  api.qa('.x305-led').forEach((l, i) => { l.style.opacity = Math.sin(ph * 5 + i * 1.9) > -.4 ? 1 : .25; });
  waveScan(api, ph);
  const cur = api.q('#x305-cur'); if (cur) cur.style.opacity = (ph % 1) < .5 ? 1 : 0;
}
async function ambient(api, st) {
  let n = 0;
  for (;;) { await api.tween(1000, e => frame(api, n + e)); n++; if (st.done && !talking()) break; }
}
function pulse(api, ms = 6000) { const n0 = PH; api.tween(ms, e => frame(api, n0 + e * ms / 1000)).catch(() => {}); }

/* ---------- terminal on the tester's monitor ---------- */
let TL = [];
const ROWS = 15, TX0 = 671, TY0 = 58, LH = 19;
const cut = s => s.length > 49 ? s.slice(0, 48) + '…' : s;
function tDraw(api) {
  const g = api.q('#x305-tl'); if (!g) return;
  const L = TL.slice(-ROWS);
  g.innerHTML = L.map((l, i) => `<text x="${TX0}" y="${TY0 + i * LH}" class="x305-t ${l[1] || ''}">${E(cut(l[0]))}</text>`).join('');
  const last = L[L.length - 1], c = api.q('#x305-cur');
  if (c) { const y = TY0 + (Math.max(0, L.length - 1)) * LH; c.setAttribute('y', y - 12); c.setAttribute('x', TX0 + Math.min(48, (last ? last[0].length : 0)) * 7.22 + 2); }
}
const tSet = (api, lines) => { TL = lines.map(l => Array.isArray(l) ? l : [l, '']); tDraw(api); };
const tPush = (api, s, c = '') => { TL.push([s, c]); if (TL.length > 200) TL.splice(0, TL.length - 200); tDraw(api); };
async function tType(api, cmd, prompt = 'tdev@tester-07:~$') {
  TL.push([prompt + ' ', 'p']);
  for (let i = 1; i <= cmd.length; i++) { TL[TL.length - 1][0] = prompt + ' ' + cmd.slice(0, i); tDraw(api); await api.sleep(cmd.length > 30 ? 22 : 38); }
  await api.sleep(250);
}
async function tOut(api, lines, gap = 160) { for (const l of lines) { Array.isArray(l) ? tPush(api, l[0], l[1]) : tPush(api, l); await api.sleep(gap); } }
const GARB = 'x~f~x?~~xf~x~~f?x~x~f~xx?~f~~x~f?~xf~x~~f~x?x~f';
const garb = n => GARB.slice(n % 9) + GARB.slice(0, n % 9);

/* ---------- 8N1 framing (real) ---------- */
let CH = 'A', BAUD = 115200, KB = 300;
const code = ch => (ch || 'A').charCodeAt(0) & 0xff;
const bits8N1 = c => [0, ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => (c >> i) & 1), 1];
const WX0 = 700, WW = 30, WHI = 446, WLO = 480;
function wavePts(bits) {
  const p = [[668, WHI], [WX0, WHI]];
  bits.forEach((v, i) => { const y = v ? WHI : WLO; p.push([WX0 + i * WW, y], [WX0 + (i + 1) * WW, y]); });
  p.push([1018, WHI]);
  return p;
}
function waveDraw(api) {
  const c = code(CH), b = bits8N1(c), pts = wavePts(b);
  PATHS.wave = pts;
  api.q('#x305-wv').setAttribute('points', pts.map(p => p.join(',')).join(' '));
  api.q('#x305-wt').textContent = `ตัวอักษร ${CH === ' ' ? 'เว้นวรรค' : CH} = 0x${c.toString(16).toUpperCase().padStart(2, '0')} ส่งบิต D0 ก่อน`;
  api.qa('.x305-bv').forEach((t, i) => { t.textContent = b[i]; });
  api.q('#x305-wn').textContent = `1 ตัว = 10 บิต ที่ ${BAUD} หนึ่งบิตกว้าง ${(1e6 / BAUD).toFixed(BAUD > 20000 ? 1 : 0)} µs`;
}
function waveScan(api, ph) {
  const d = api.q('#x305-ws'); if (!d || !PATHS.wave) return;
  const on = LIVE.includes('wave'), k = (ph * .35) % 1;
  d.style.opacity = on ? 1 : 0;
  if (on) { const [x, y] = ptAlong(PATHS.wave, k); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); const bar = api.q('#x305-wb'); bar.setAttribute('x', Math.max(WX0, Math.min(WX0 + 9 * WW, Math.floor((x - WX0) / WW) * WW + WX0))); bar.style.opacity = x >= WX0 && x < WX0 + 10 * WW ? .9 : 0; }
}

/* ---------- scene ---------- */
const SW = {x: 6, y: 1, w: 10, d: 4, h: 1.6};
const CON = [6.3, 7.2], MG = [7.9, 8.8];
const USBP = [[-.55, 3, 2.62], [-.55, 3.4, 1.2], [-.55, 3.8, .05], [-.55, 5.9, .05], [2.2, 5.9, .2]];
let WIRE = 'x', PORT = 'con';
function cablePts(port) {
  const cx = port === 'con' ? 6.75 : 8.35;
  return [[3.95, 5.9, .2], [cx, 5.9, .05], [cx, 5.35, .5], [cx, 5.02, .72]];
}
function draw(api) {
  I = api.iso(30, 250, 120);
  const {P, cbox, fy, poly, text} = I, f = v => v.toFixed(1);
  const face = (yF, x0, x1, z0, z1, col, cls = '') => `<polygon class="${cls}" points="${[[x0, yF, z0], [x1, yF, z0], [x1, yF, z1], [x0, yF, z1]].map(p => P(...p).map(f).join(',')).join(' ')}" style="fill:${col};stroke:#00000066;stroke-width:.6"/>`;
  let s = I.grid(-4, 18, -2, 10, 2);
  // USB cable from the PC to the adapter (floor, drawn first)
  s += `<polyline class="x305-usbc" points="${I.pts(USBP)}"/>`;
  // tester-07 tower
  s += cbox(-2, 0, 0, 2, 3, 4, '#4a4f57');
  s += face(3, -1.75, -.25, 3.2, 3.6, '#24272c') + face(3, -1.75, -.25, 2.75, 3.05, '#24272c');
  s += face(3, -.8, -.62, 2.5, 2.75, '#0e0f11') + face(3, -.55, -.37, 2.5, 2.75, '#0e0f11');
  s += face(3, -1.65, -1.5, .5, .65, '#4fd18b', 'x305-pled');
  s += text(-1, 1.5, 4, 'tester-07', 'nm', -10) + text(-1, 1.5, 4, 'เครื่องตรงหน้า', 'x305-sb', 6);
  // adapter + DB9
  s += cbox(2.2, 5.55, 0, 1.45, .7, .42, '#1c1c1e') + cbox(3.65, 5.6, .04, .3, .6, .36, '#b9bec6');
  s += text(2.9, 6.25, 0, 'ตัวแปลง USB-serial', 'x305-sb', 34);
  // SW-800 (dark 1U chassis)
  s += cbox(SW.x, SW.y, 0, SW.w, SW.d, SW.h, '#3a3f47');
  const yF = SW.y + SW.d;
  for (const [a, b, lab] of [[CON[0], CON[1], 'CONSOLE'], [MG[0], MG[1], 'MGMT']]) {
    s += face(yF + .005, a, b, .3, 1.2, '#c9ced6') + face(yF + .01, a + .12, b - .12, .4, 1.05, '#101114') + face(yF + .015, a + .3, b - .3, .4, .55, '#c9a23a');
  }
  s += `<g id="x305-x" class="x305-x" style="opacity:0">${(() => { const [x, y] = P(8.35, yF, .75); return `<circle cx="${f(x)}" cy="${f(y)}" r="12"/><path d="M${f(x - 5)} ${f(y - 5)} L${f(x + 5)} ${f(y + 5)} M${f(x + 5)} ${f(y - 5)} L${f(x - 5)} ${f(y + 5)}"/>`; })()}</g>`;
  for (let i = 0; i < 8; i++) {
    const x0 = 9.4 + i * .8;
    s += face(yF + .005, x0, x0 + .66, .3, 1.05, '#9aa1ab') + face(yF + .01, x0 + .07, x0 + .59, .38, .97, '#15171a');
    s += face(yF + .012, x0 + .08, x0 + .26, 1.15, 1.38, '#4fd18b', 'x305-led') + face(yF + .012, x0 + .4, x0 + .58, 1.15, 1.38, '#4fd18b', 'x305-led');
  }
  s += text(11, 3, SW.h, 'SW-800', 'nm', -6) + text(11, 3, SW.h, 'สวิตช์ที่ทดสอบ (DUT)', 'x305-sb', 12);
  s += text(6.75, yF, 0, 'CONSOLE', 'x305-pl x305-pc', 15) + text(8.35, yF, 0, 'MGMT', 'x305-pl x305-pm', 15);
  s += text(12.5, yF, 0, 'ช่อง QSFP ของพอร์ตข้อมูล', 'x305-sb', 20);
  // console cable (light blue flat rollover cable)
  s += `<polyline id="x305-cab" class="x305-cab" points="${I.pts(cablePts('con'))}"/>`;
  s += `<polyline id="x305-hl-cab" class="x305-hl x305-hlc" points="${I.pts(cablePts('con'))}"/>`;
  // highlight outlines
  const hlFace = (id, yF2, x0, x1, z0, z1) => `<polygon id="x305-hl-${id}" class="x305-hl" points="${[[x0, yF2, z0], [x1, yF2, z0], [x1, yF2, z1], [x0, yF2, z1]].map(p => P(...p).map(f).join(',')).join(' ')}"/>`;
  s += hlFace('con', yF + .03, CON[0] - .2, CON[1] + .2, .12, 1.4) + hlFace('mgmt', yF + .03, MG[0] - .2, MG[1] + .2, .12, 1.4);
  s += hlFace('qsfp', yF + .03, 9.25, 15.85, .15, 1.5) + hlFace('pc', 3.02, -1.9, -.1, 2.3, 3.8);
  s += `<polygon id="x305-hl-ad" class="x305-hl" points="${I.pts([[2.0, 5.35, .5], [4.15, 5.35, .5], [4.15, 6.45, .5], [2.0, 6.45, .5]])}"/>`;
  // device name tags
  s += `<g id="x305-tag0" class="x305-tag" style="opacity:0"><rect x="-62" y="-12" width="124" height="22" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  s += `<g id="x305-tag1" class="x305-tag x305-tagb" style="opacity:0"><rect x="-108" y="-12" width="216" height="22" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  // wiring inset (bottom left)
  s += `<g id="x305-ins"><rect class="x305-box" x="14" y="397" width="318" height="122" rx="6"/>
    <text class="x305-it" x="24" y="417">ข้างในสายใช้แค่ 3 เส้น: ซ้ายตัวแปลง ขวา SW-800</text>
    <rect class="x305-pin" x="24" y="429" width="74" height="80" rx="4"/><text class="x305-sb" x="61" y="523" text-anchor="middle"></text>
    <rect class="x305-pin" x="248" y="429" width="74" height="80" rx="4"/>
    ${['TX', 'RX', 'GND'].map((n, i) => `<text class="x305-pn" x="90" y="${449 + i * 22}" text-anchor="end">${n}</text><text class="x305-pn" x="256" y="${449 + i * 22}">${n}</text>`).join('')}
    
    <line id="x305-w0" class="x305-w x305-wr" x1="100" y1="445" x2="246" y2="467"/><line id="x305-w1" class="x305-w x305-wb" x1="100" y1="467" x2="246" y2="445"/>
    <line class="x305-w x305-wg" x1="100" y1="489" x2="246" y2="489"/>
    <text id="x305-wmsg" class="x305-wm" x="173" y="511" text-anchor="middle">ขาส่งไขว้ไปเข้าขารับ</text></g>
    <rect id="x305-hl-ins" class="x305-hl" x="10" y="393" width="326" height="130" rx="8"/>`;
  // terminal (tester-07 monitor)
  s += `<rect x="655" y="8" width="375" height="344" rx="8" style="fill:#2a2e34;stroke:#15181b"/><text class="x305-mt" x="668" y="28">จอของ tester-07 (โปรแกรม picocom)</text>
    <rect x="663" y="38" width="359" height="306" rx="3" style="fill:#12171d"/><g id="x305-tl"></g><rect id="x305-cur" width="8" height="15" style="fill:#9fe3b5"/>
    <rect id="x305-hl-term" class="x305-hl" x="650" y="4" width="385" height="352" rx="10"/>`;
  // waveform panel
  s += `<g id="x305-wave"><rect class="x305-box" x="655" y="362" width="375" height="190" rx="6"/>
    <text class="x305-it" x="668" y="383">สัญญาณบนสาย TX ของ SW-800 แบบ 8N1</text><text id="x305-wt" class="x305-sb" x="668" y="403"></text>
    <rect id="x305-wb" class="x305-wbar" x="${WX0}" y="${WHI - 8}" width="${WW}" height="${WLO - WHI + 16}" style="opacity:0"/>
    ${Array.from({length: 11}, (_, i) => `<line class="x305-gl" x1="${WX0 + i * WW}" y1="${WHI - 6}" x2="${WX0 + i * WW}" y2="${WLO + 6}"/>`).join('')}
    <polyline id="x305-wv" class="x305-wv" points=""/>
    ${['st', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'sp'].map((l, i) => `<text class="x305-bl ${i === 0 || i === 9 ? 'x305-bs' : ''}" x="${WX0 + i * WW + WW / 2}" y="${WLO + 22}" text-anchor="middle">${l}</text><text class="x305-bv" x="${WX0 + i * WW + WW / 2}" y="${WLO + 40}" text-anchor="middle"></text>`).join('')}
    <text class="x305-sm" x="668" y="${WHI - 7}">ว่าง</text>
    <text id="x305-wn" class="x305-sb" x="1020" y="542" text-anchor="end"></text><circle id="x305-ws" class="x305-ws" r="5.5" cx="-20" cy="-20"/></g>
    <rect id="x305-hl-wave" class="x305-hl" x="650" y="358" width="385" height="198" rx="8"/>`;
  // dots on paths
  PATHS.rx = [...cablePts('con').slice().reverse().map(p => P(...p)), ...USBP.slice().reverse().map(p => P(...p))];
  PATHS.tx = PATHS.rx.slice().reverse();
  PATHS.usb = USBP.slice().reverse().map(p => P(...p));
  PATHS.wire = [[246, 445], [100, 467]]; PATHS.wireb = [[100, 445], [246, 467]];
  SPD.rx = .45; SPD.tx = .45; SPD.usb = .6; SPD.wire = .8; SPD.wireb = .8;
  s += dots('rx', 6) + dots('tx', 4, 'x305-dtx') + dots('usb', 4) + dots('wire', 3) + dots('wireb', 3, 'x305-dtx');
  return s;
}
function setPort(api, port) {
  PORT = port;
  const pts = I.pts(cablePts(port));
  api.q('#x305-cab').setAttribute('points', pts); api.q('#x305-hl-cab').setAttribute('points', pts);
  PATHS.rx = [...cablePts(port).slice().reverse().map(p => I.P(...p)), ...PATHS.usb];
  PATHS.tx = PATHS.rx.slice().reverse();
}
function setWire(api, w) {
  WIRE = w;
  const a = api.q('#x305-w0'), b = api.q('#x305-w1'), m = api.q('#x305-wmsg');
  if (w === 'x') { a.setAttribute('y2', 467); b.setAttribute('y2', 445); m.textContent = 'ขาส่งไขว้ไปเข้าขารับ'; m.classList.remove('bad'); PATHS.wire = [[246, 445], [100, 467]]; }
  else { a.setAttribute('y2', 445); b.setAttribute('y2', 467); m.textContent = 'TX ชน TX ข้อมูลไม่มีใครรับ จอเงียบ'; m.classList.add('bad'); PATHS.wire = [[246, 445], [100, 445]]; }
}
function tag(api, n, text, at, cls = '') {
  const g = api.q('#x305-tag' + n);
  if (!text) { g.style.opacity = 0; return; }
  g.querySelector('text').textContent = text; g.setAttribute('class', `x305-tag ${n ? 'x305-tagb' : ''} ${cls}`); api.at(g, I.P(...at)); g.style.opacity = 1;
}
const chipAt = (api, pt, t, c) => { const [x, y] = I.P(...pt); api.chip(x - 40, y, t, c); };

/* ---------- step 1 card: wiring ---------- */
function cardWire(api) {
  const ok = PORT === 'con' && WIRE === 'x';
  const why = PORT === 'mgmt' ? 'สายเสียบช่อง MGMT ซึ่งเป็นหัว RJ45 เหมือนกัน จอจึงว่าง ต้องอ่านป้ายก่อนเสียบ' : WIRE === 's' ? 'ขาส่งต่อชนขาส่ง ข้อมูลจึงไม่มีใครรับ จอเงียบโดยไม่มี error ให้เห็น' : 'ขาส่งของสวิตช์เข้าขารับของตัวแปลง ข้อความจึงขึ้นบนจอ tester';
  api.cardA('ต่อสาย console ให้ถูก', 'ลองสลับดู', `<div class="defs"><button data-w="x" aria-pressed="${WIRE === 'x'}">ไขว้: TX ไป RX</button><button data-w="s" aria-pressed="${WIRE === 's'}">ตรง: TX ไป TX</button></div>
    <div class="defs" style="padding-top:0"><button data-p="con" aria-pressed="${PORT === 'con'}">เสียบช่อง CONSOLE</button><button data-p="mgmt" aria-pressed="${PORT === 'mgmt'}">เสียบช่อง MGMT</button></div>
    <p class="result" style="margin:0 16px 14px">${api.res(ok ? 'เห็นข้อความ' : 'จอว่าง', ok ? 'ok' : 'bad')} ${E(why)}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-w],[data-p]'); if (!b) return;
    if (b.dataset.w) setWire(api, b.dataset.w); else setPort(api, b.dataset.p);
    cardWire(api); trySend(api);
  };
  api.A.oninput = api.A.onchange = null;
}
async function trySend(api) {
  const ok = PORT === 'con' && WIRE === 'x';
  LIVE = ok ? ['rx', 'wire'] : ['wire']; pulse(api, 3500);
  setFocus(api, PORT === 'mgmt' ? ['mgmt'] : WIRE === 's' ? ['ins'] : ['cab']);
  api.q('#x305-x').style.opacity = PORT === 'mgmt' ? 1 : 0;
  api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, E(`${WIRE === 'x' ? 'ไขว้' : 'ตรง'} และเสียบ ${PORT === 'con' ? 'CONSOLE' : 'MGMT'}`), ok ? api.res('เห็น login', 'ok') : api.res('จอว่าง', 'bad')], ok ? '' : 'bad');
  if (ok) tPush(api, 'sw800 login:', 'g'); else tPush(api, '');
}

/* ---------- step 2 card: ttyUSB numbering ---------- */
const CHIPS = [
  {k: 'ft232', vp: '0403:6001', chip: 'FTDI FT232R', drv: 'ftdi_sio', n: 1, msg: 'FTDI USB Serial Device', sn: 'A10K1234'},
  {k: 'cp210x', vp: '10c4:ea60', chip: 'Silicon Labs CP210x', drv: 'cp210x', n: 1, msg: 'cp210x', sn: '0001'},
  {k: 'ft4232', vp: '0403:6011', chip: 'FTDI FT4232H', drv: 'ftdi_sio', n: 4, msg: 'FTDI USB Serial Device', sn: 'FT4X0007'},
  {k: 'pl2303', vp: '067b:2303', chip: 'Prolific PL2303', drv: 'pl2303', n: 1, msg: 'pl2303', sn: 'PL23A9'}
];
let PLUG = [], DMS = [], REB = 0, PREV = {};
const chipOf = k => CHIPS.find(c => c.k === k);
function enumerate(order) { // the kernel hands out the lowest free ttyUSB numbers, in the order it finds the adapters
  let n = 0; const out = {};
  for (const k of order) { const c = chipOf(k); out[k] = Array.from({length: c.n}, () => n++); }
  return out;
}
let TTY = {};
function cardTty(api, note = '') {
  const rows = PLUG.map(k => { const c = chipOf(k), t = TTY[k], moved = PREV[k] && PREV[k][0] !== t[0];
    return `<tr class="${moved ? 'bad' : ''}"><td>${E(c.chip)}</td><td><code>${c.vp}</code></td><td><code>${c.drv}</code></td><td>${t.map(n => `<code>ttyUSB${n}</code>`).join(' ')} ${moved ? api.res('เลขเปลี่ยน', 'bad') : ''}</td><td><code>…${E(c.sn)}-if0${t.length > 1 ? '0..3' : '0'}</code> ${REB ? api.res('เดิม', 'ok') : ''}</td></tr>`; }).join('');
  api.cardA('เสียบตัวแปลง แล้วดูว่าได้ ttyUSB ตัวไหน', 'แจกเลขตามลำดับที่เจอ', `<div class="defs">${CHIPS.map(c => `<button data-k="${c.k}" aria-pressed="${PLUG.includes(c.k)}">${PLUG.includes(c.k) ? 'ถอด' : 'เสียบ'} ${E(c.chip)}</button>`).join('')}<button data-reboot="1">รีบูต tester</button></div>
    <div class="mes"><table><thead><tr><th>ชิป</th><th>VID:PID</th><th>ไดรเวอร์</th><th>ชื่อที่ได้</th><th>by-id (ตัวอย่าง)</th></tr></thead><tbody>${rows || '<tr class="empty"><td colspan="5">ยังไม่ได้เสียบตัวแปลง</td></tr>'}</tbody></table></div>
    <div class="x305-code">${DMS.slice(-4).map(l => E(l)).join('<br>') || '$ sudo dmesg -t | grep attached'}</div>
    <p class="defnote">${note || 'FT4232H ตัวเดียวได้ 4 ชื่อ ลองเสียบหลายตัว แล้วกดรีบูต tester ดูว่าเลข ttyUSB สลับได้ แต่ชื่อ by-id ยังเหมือนเดิม'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-k],[data-reboot]'); if (!b) return;
    PREV = {};
    if (b.dataset.reboot) {
      if (PLUG.length < 2) { cardTty(api, 'ต้องเสียบอย่างน้อยสองตัวก่อน ถึงจะเห็นว่าเลขสลับได้'); return; }
      PREV = Object.fromEntries(PLUG.map(k => [k, TTY[k]]));
      REB++; const order = PLUG.slice().reverse(); TTY = enumerate(order); DMS = [];
      order.forEach((k, i) => { const c = chipOf(k); TTY[k].forEach(n => DMS.push(`usb 1-${i + 2}: ${c.msg} converter now attached to ttyUSB${n}`)); });
      LIVE = ['usb']; pulse(api, 2500); showTags(api);
      api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, 'รีบูต tester แล้วเครื่องเจอตัวแปลงคนละลำดับ', api.res('เลข ttyUSB สลับ', 'bad')], 'bad');
      cardTty(api); return;
    }
    const k = b.dataset.k;
    if (PLUG.includes(k)) { PLUG = PLUG.filter(x => x !== k); }
    else {
      PLUG.push(k); const used = new Set(Object.entries(TTY).filter(([x]) => PLUG.includes(x) && x !== k).flatMap(([, v]) => v));
      const c = chipOf(k), got = []; let n = 0; while (got.length < c.n) { if (!used.has(n)) got.push(n); n++; }
      TTY[k] = got; got.forEach(m => DMS.push(`usb 1-${PLUG.length + 1}: ${c.msg} converter now attached to ttyUSB${m}`));
      LIVE = ['usb']; pulse(api, 2500);
      api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, E('เสียบ ' + c.chip), api.res(got.map(m => 'ttyUSB' + m).join(' '), 'ok')]);
    }
    showTags(api); cardTty(api);
  };
  api.A.oninput = api.A.onchange = null;
}
function showTags(api) {
  const k = PLUG[0];
  if (!k) { tag(api, 0, ''); tag(api, 1, ''); return; }
  tag(api, 0, '/dev/ttyUSB' + TTY[k][0], [2.9, 5.9, 2.6], PREV[k] && PREV[k][0] !== TTY[k][0] ? 'bad' : '');
  tag(api, 1, 'by-id/…' + chipOf(k).sn + '-if00-port0', [2.9, 5.9, 4.2], 'ok');
}

/* ---------- step 3 card: baud and framing (real maths) ---------- */
function cardBaud(api) {
  const c = code(CH), b = bits8N1(c), cps = BAUD / 10, us = 1e6 / BAUD, sec = KB * 1000 / cps;
  api.cardA('115200 8N1 คิดเป็นตัวเลข', 'คำนวณจริง', `<div class="x305-row"><label>baud <select id="x305-bd"><option ${BAUD === 115200 ? 'selected' : ''}>115200</option><option ${BAUD === 9600 ? 'selected' : ''}>9600</option></select></label>
      <label>ตัวอักษร <input id="x305-ch" value="${E(CH)}" maxlength="1" autocomplete="off" style="width:54px"></label></div>
    <div class="x305-bits">${b.map((v, i) => `<span class="${i === 0 || i === 9 ? 's' : ''}"><b>${v}</b><small>${['st', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'sp'][i]}</small></span>`).join('')}</div>
    <div class="x305-row"><label>log บูต <input type="range" id="x305-kb" min="10" max="1000" step="10" value="${KB}"> <b>${KB} KB</b></label></div>
    <div class="kv" style="padding:6px 16px 0"><div>ตัวต่อวินาที</div><div>${BAUD} ÷ 10 = <b>${cps.toLocaleString('en-US')}</b></div><div>หนึ่งบิตกว้าง</div><div>1 ÷ ${BAUD} ≈ <b>${us.toFixed(us < 20 ? 1 : 0)} µs</b></div><div>log ${KB} KB วิ่งบนสาย</div><div>${(KB * 1000).toLocaleString('en-US')} ÷ ${cps.toLocaleString('en-US')} ≈ <b>${sec < 100 ? sec.toFixed(0) : Math.round(sec).toLocaleString('en-US')} วินาที</b></div></div>
    <p class="defnote">ตัวอักษร ${E(CH)} = 0x${c.toString(16).toUpperCase().padStart(2, '0')} ส่ง D0 ก่อน ดูเส้นสัญญาณในภาพเปลี่ยนตาม ส่วน KB ในที่นี้นับ 1 KB = 1000 ตัวอักษร</p>`);
  api.A.oninput = e => {
    const id = e.target.id;
    if (id === 'x305-ch') { if (!e.target.value) return; CH = e.target.value.slice(-1); }
    else if (id === 'x305-kb') KB = +e.target.value; else return;
    waveDraw(api); LIVE = ['wave']; pulse(api, 4000); cardBaud(api); const el = document.getElementById(id); el.focus(); if (id === 'x305-ch') el.select();
  };
  api.A.onchange = e => { if (e.target.id !== 'x305-bd') return; BAUD = +e.target.value; waveDraw(api); cardBaud(api); };
  api.A.onclick = null;
}

/* ---------- step 4 card: what the screen shows ---------- */
const SYM = [
  ['x~f~x?~~xf', 'baud ไม่ตรง', 'ลอง 115200 ก่อน แล้วค่อยลอง 9600 ใน picocom กด C-a C-u เพื่อเลื่อน baud ขึ้นทีละขั้น', [['x~f~x?~~xf~x~~f?x~x~f~x', 'r'], ['f~x?~xx~f~~x?f~x~f~~xf', 'r']]],
  ['(จอว่าง)', 'ยังไม่ได้กด Enter หรือเสียบผิดช่อง หรือสายมีปัญหา', 'กด Enter หนึ่งที แล้วไล่ดูสายกับช่องที่เสียบ', [['', '']]],
  ['login: แต่พิมพ์ไม่ไป', 'เปิด flow control ไว้', 'ตั้ง flow control เป็น none', [['sw800 login:', 'g'], ['# พิมพ์แล้วตัวอักษรไม่ขึ้น', 'n']]],
  ['cannot lock', 'มีโปรแกรมอื่นถือพอร์ตอยู่', 'ใช้ screen -ls หรือ fuser -v ดูว่าใครถือพอร์ต แล้วปิดโปรแกรมนั้น', [['FATAL: cannot lock /dev/ttyUSB0: Resource', 'r'], ['temporarily unavailable', 'r']]]
];
const PROG = [['picocom', 'picocom -b 115200 /dev/ttyUSB0', 'C-a C-x (ออกโดยไม่รีเซ็ตใช้ C-a C-q)'], ['screen', 'screen /dev/ttyUSB0 115200', 'C-a k ปิด ส่วน C-a d แค่ detach และพอร์ตยังถูกถืออยู่'], ['minicom', 'minicom -D /dev/ttyUSB0 -b 115200', 'C-a x (ตั้งค่าที่ C-a o)']];
let SI = 0, PI = 0;
function cardSym(api) {
  const s = SYM[SI], p = PROG[PI];
  api.cardA('อาการบนจอบอกสาเหตุ', 'เลือกสิ่งที่เห็น', `<div class="defs">${SYM.map((x, i) => `<button data-s="${i}" aria-pressed="${i === SI}"><code>${E(x[0])}</code></button>`).join('')}</div>
    <div class="kv" style="padding:0 16px"><div>สาเหตุ</div><div>${E(s[1])}</div><div>ทำต่อ</div><div>${E(s[2])}</div></div>
    <div class="defs">${PROG.map((x, i) => `<button data-p="${i}" aria-pressed="${i === PI}">${x[0]}</button>`).join('')}</div>
    <div class="kv" style="padding:0 16px 14px"><div>เปิด</div><div><code>${E(p[1])}</code></div><div>ออก</div><div>${E(p[2])}</div></div>
    <p class="defnote">C-a C-x หมายถึงกด Ctrl ค้างไว้ตลอด แล้วกด a ตามด้วย x ส่วน C-a k คือกด Ctrl+a แล้วปล่อย จากนั้นกด k</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-s],[data-p]'); if (!b) return;
    if (b.dataset.s) { SI = +b.dataset.s; tSet(api, [['$ picocom ... /dev/ttyUSB0', 'p'], ...SYM[SI][3]]); setFocus(api, ['term']); pulse(api, 2500); } else PI = +b.dataset.p;
    cardSym(api);
  };
  api.A.oninput = api.A.onchange = null;
}

/* ---------- card B ---------- */
const logCard = (api, t = 'สิ่งที่เกิดบนสาย console') => api.cardB(t, 'ตัวอย่าง', api.logTable(['#', 'เกิดอะไร', 'ผล'], 'กด PLAY หรือลองเล่นการ์ดทางซ้าย'));
let NB = 0;
const row = (api, what, res, cls) => api.log([++NB, E(what), api.res(res, cls === 'bad' ? 'bad' : cls === 'may' ? 'may' : 'ok')], cls === 'bad' ? 'bad' : '');

/* ---------- lab: open the console until it works ---------- */
let LS;
const BYID = '/dev/serial/by-id/usb-FTDI_…_A10K1234-if00-port0';
function labReset() { LS = {grp: false, act: false, lock: true, swap: true, dev: 'tty', baud: 0, flow: 'h', log: false, open: false, typed: false, seen: [], logn: 0}; }
function cmdLine() { return `picocom${LS.baud ? ' -b ' + LS.baud : ''} -f ${LS.flow}${LS.log ? ' -g sw800_1203.log' : ''} ${LS.dev === 'tty' ? '/dev/ttyUSB0' : BYID}`; }
const MIS = [['perm', 'ผ่าน Permission denied ด้วยกลุ่ม dialout'], ['lock', 'ปิดโปรแกรมที่ถือพอร์ตอยู่'], ['byid', 'เปิดด้วยชื่อ by-id จึงได้เครื่องที่ถูกตัว'], ['login', 'เห็น login ที่พิมพ์ได้ และเก็บ log ลงไฟล์'], ['station', 'ปิด console ก่อน แล้วให้สถานีเริ่มทดสอบ']];
const seen = k => LS.seen.includes(k), see = k => { if (!seen(k)) LS.seen.push(k); };
function labSide() {
  const n = MIS.filter(m => seen(m[0])).length;
  return `<div class="blk stepc"><h3><i>${n}</i>เปิด console ของ SW-800 ให้ติด</h3><p>ใบงานบอกให้เปิด console ของ SW-800 ด้วย picocom แล้วเก็บ log ลงไฟล์ <code>sw800_1203.log</code> แต่สถานีนี้มีปัญหาค้างอยู่หลายจุด ให้กดเปิดแล้วอ่านข้อความบนจอ แก้ทีละจุดจนพิมพ์ได้</p></div>
    <div class="blk"><ul class="x305-mis">${MIS.map(([k, t], i) => `<li class="${seen(k) ? 'ok' : ''}"><i>${seen(k) ? '✓' : i + 1}</i><span>${E(t)}</span></li>`).join('')}</ul></div>
    <div class="blk"><div class="kv"><div>user ในกลุ่ม dialout</div><div>${LS.grp ? (LS.act ? 'ใช่ และ login ใหม่แล้ว' : 'เพิ่มแล้ว แต่ยังไม่ได้ login ใหม่') : 'ยังไม่อยู่'}</div><div>screen ที่ detach ค้าง</div><div>${LS.lock ? 'ยังถือพอร์ตอยู่' : 'ปิดแล้ว'}</div><div>ttyUSB0 ตอนนี้</div><div>${LS.swap ? 'สายของอีกเครื่อง (tester เพิ่งรีบูต)' : 'สายของ SW-800'}</div><div>picocom</div><div>${LS.open ? 'เปิดอยู่' : 'ปิด'}</div><div>log</div><div>${LS.logn ? LS.logn + ' บรรทัด' : '-'}</div></div></div>`;
}
function labCard(api) {
  api.cardA('ตั้งคำสั่ง แล้วกดเปิด', 'ผลคิดจากค่าที่ตั้ง', `<div class="x305-row"><label>พอร์ต <select id="x305-ldev"><option value="tty" ${LS.dev === 'tty' ? 'selected' : ''}>/dev/ttyUSB0</option><option value="byid" ${LS.dev === 'byid' ? 'selected' : ''}>by-id ของสาย SW-800</option></select></label>
      <label>baud <select id="x305-lbd"><option value="0" ${!LS.baud ? 'selected' : ''}>ไม่ใส่ -b</option><option value="115200" ${LS.baud ? 'selected' : ''}>-b 115200</option></select></label>
      <label>flow <select id="x305-lfl"><option value="h" ${LS.flow === 'h' ? 'selected' : ''}>-f h (hardware)</option><option value="n" ${LS.flow === 'n' ? 'selected' : ''}>-f n (none)</option></select></label>
      <label class="x305-chk"><input type="checkbox" id="x305-llog" ${LS.log ? 'checked' : ''}> -g เก็บ log</label></div>
    <div class="x305-code">$ ${E(cmdLine())}</div>
    <div class="defs"><button data-a="open">เปิด picocom</button><button data-a="enter">กด Enter แล้วพิมพ์ admin</button><button data-a="exit">ออก C-a C-x</button>
      <button data-a="usermod">sudo usermod -aG dialout tdev</button><button data-a="relog">logout แล้ว login ใหม่</button><button data-a="screen">screen -ls แล้วปิด session ที่ค้าง</button><button data-a="station">ให้สถานีเริ่มทดสอบ</button></div>`);
  api.A.onchange = e => {
    const id = e.target.id;
    if (id === 'x305-ldev') LS.dev = e.target.value; else if (id === 'x305-lbd') LS.baud = +e.target.value; else if (id === 'x305-lfl') LS.flow = e.target.value; else if (id === 'x305-llog') LS.log = e.target.checked; else return;
    labCard(api);
  };
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (b) labAct(api, b.dataset.a).catch(() => {}); };
  api.A.oninput = null;
}
async function labAct(api, a) {
  const P0 = 'tdev@tester-07:~$';
  if (a === 'usermod') { await tType(api, 'sudo usermod -aG dialout tdev'); LS.grp = true; row(api, 'เพิ่ม tdev เข้ากลุ่ม dialout', 'ยังต้อง login ใหม่', 'may'); }
  else if (a === 'relog') { tPush(api, 'logout', 'n'); tPush(api, '# login เข้า tester-07 อีกครั้ง', 'n'); LS.act = LS.grp; row(api, 'logout แล้ว login ใหม่', LS.grp ? 'สิทธิ์ dialout มีผลแล้ว' : 'ยังไม่ได้เพิ่มกลุ่ม', LS.grp ? 'ok' : 'may'); }
  else if (a === 'screen') {
    await tType(api, 'screen -ls');
    if (LS.lock) { await tOut(api, ['There is a screen on:', '        4123.pts-0.tester-07   (Detached)']); await tType(api, 'screen -S 4123 -X quit'); LS.lock = false; see('lock'); row(api, 'ปิด screen ที่ detach ค้างไว้', 'พอร์ตว่างแล้ว', 'ok'); }
    else { await tOut(api, ['No Sockets found in /run/screen/S-tdev.']); }
  } else if (a === 'open') {
    if (LS.open) { tPush(api, '# picocom เปิดอยู่แล้ว', 'n'); return; }
    const dev = LS.dev === 'tty' ? '/dev/ttyUSB0' : BYID;
    await tType(api, cmdLine());
    LIVE = ['tx']; pulse(api, 1500);
    if (!LS.act) { tPush(api, `FATAL: cannot open ${LS.dev === 'tty' ? dev : '…A10K1234-if00-port0'}: Permission denied`, 'r'); row(api, 'เปิดพอร์ต', LS.grp ? 'Permission denied (ยังไม่ login ใหม่)' : 'Permission denied', 'bad'); setFocus(api, ['term']); }
    else if (LS.lock) { tPush(api, 'FATAL: cannot lock ' + (LS.dev === 'tty' ? dev : '…A10K1234-if00-port0') + ':', 'r'); tPush(api, 'Resource temporarily unavailable', 'r'); row(api, 'เปิดพอร์ต', 'cannot lock มีโปรแกรมอื่นถือพอร์ต', 'bad'); }
    else {
      if (LS.grp) see('perm');
      LS.open = true;
      await tOut(api, [`port is        : ${LS.dev === 'tty' ? dev : '…A10K1234-if00-port0'}`, `flowcontrol    : ${LS.flow === 'h' ? 'RTS/CTS' : 'none'}`, `baudrate is    : ${LS.baud || 9600}`, 'Terminal ready']);
      LIVE = ['rx']; pulse(api, 5000); setFocus(api, ['cab']);
      if (!LS.baud) { for (let i = 0; i < 4; i++) { tPush(api, garb(i * 3).slice(0, 40), 'r'); await api.sleep(250); } row(api, 'จอขึ้นตัวอักษรมั่ว', 'baud เป็น 9600 ไม่ตรงกับ 115200', 'bad'); }
      else if (LS.dev === 'tty' && LS.swap) { tPush(api, 'sw800-2 login:', 'g'); tPush(api, '# ชื่อนี้ไม่ใช่เครื่องที่เราต่อสายไว้ ตัวอย่าง', 'n'); row(api, 'ได้ login ของอีกเครื่อง', 'ttyUSB0 สลับหลังรีบูต tester', 'bad'); }
      else { tPush(api, 'sw800 login:', 'g'); if (LS.dev === 'byid') see('byid'); row(api, 'เห็น login ของ SW-800', LS.log ? 'กำลังเก็บ log' : 'ยังไม่ได้เก็บ log', LS.log ? 'ok' : 'may'); }
      if (LS.log) LS.logn += 6;
    }
  } else if (a === 'enter') {
    if (!LS.open) { tPush(api, '# ยังไม่ได้เปิด picocom', 'n'); return; }
    LIVE = ['tx']; pulse(api, 1500); await api.sleep(500);
    if (!LS.baud) { tPush(api, garb(5).slice(0, 30), 'r'); row(api, 'พิมพ์ admin', 'ยังเป็นตัวอักษรมั่ว', 'bad'); }
    else if (LS.flow === 'h') { tPush(api, '# พิมพ์ admin แล้วตัวอักษรไม่ขึ้น', 'n'); row(api, 'พิมพ์ admin', 'พิมพ์ไม่ไป เพราะเปิด flow control', 'bad'); }
    else if (LS.dev === 'tty' && LS.swap) { tPush(api, 'sw800-2 login: admin', 'g'); row(api, 'พิมพ์ admin', 'พิมพ์ได้ แต่เป็นเครื่องผิดตัว', 'bad'); }
    else { tPush(api, 'sw800 login: admin', 'g'); tPush(api, 'Password:', 'g'); if (LS.log) { LS.logn += 2; see('login'); } row(api, 'พิมพ์ admin', LS.log ? 'พิมพ์ได้ และ log ถูกเก็บ' : 'พิมพ์ได้ แต่ยังไม่ได้เก็บ log', LS.log ? 'ok' : 'may'); LIVE = ['rx', 'tx']; pulse(api, 3000); }
  } else if (a === 'exit') {
    if (!LS.open) { tPush(api, '# picocom ไม่ได้เปิดอยู่', 'n'); return; }
    LS.open = false; tPush(api, '# กด C-a C-x ออกจาก picocom แล้ว', 'n'); row(api, 'ออกจาก picocom', 'พอร์ตว่าง', 'ok');
  } else if (a === 'station') {
    tPush(api, '# สถานีเริ่มทดสอบ และเปิดพอร์ต console เอง', 'n');
    if (LS.open || LS.lock) { tPush(api, 'station: cannot open console port  FAIL', 'r'); row(api, 'สถานีเริ่มทดสอบ', 'FAIL เพราะพอร์ตถูกถืออยู่ ทั้งที่เครื่องดี', 'bad'); }
    else { tPush(api, 'station: console port opened', 'g'); if (seen('login')) see('station'); row(api, 'สถานีเริ่มทดสอบ', 'สถานีเปิดพอร์ตได้', 'ok'); }
  }
  api.side(labSide()); labCard(api);
}

/* ---------- steps ---------- */
const STEPS = [
  {t: 'สาย console ต่อจากไหนไปไหน',
    photos: [{f: 'console_cable.jpg', t: 'สาย console สีฟ้าแบบแบน ปลายหัว RJ45 ใส ๆ เสียบช่อง CONSOLE ของสวิตช์ ส่วนปลายหัว DB9 ต้องต่อตัวแปลง USB-serial อีกทอด'}, {f: 'switch_front.jpg', t: 'ดูหัว DB9 ที่มุมซ้ายสุดของสวิตช์ตัวนี้ ใต้หัวมีป้ายเขียนว่า Console ส่วนสวิตช์ที่ทดสอบจริงใช้ช่อง RJ45 จึงต้องอ่านป้ายก่อนเสียบ'}],
    say: ['สาย console คือสายเส้นเล็กที่ต่อจากเครื่อง tester ตรงหน้าเราไปที่ช่อง CONSOLE หน้าสวิตช์ SW-800 ทำให้เราเห็นข้อความของเครื่องตั้งแต่วินาทีที่กดเปิด',
      'ssh ใช้ได้ก็ต่อเมื่อเครื่องบูตเสร็จและพอร์ต MGMT ขึ้นแล้ว ถ้าเครื่องค้างตอนบูตหรือ IP หาย ทางเดียวที่เหลือคือ console',
      'ดูที่หน้าสวิตช์ ช่อง CONSOLE กับช่อง MGMT เป็นหัว RJ45 แบบเดียวกันและอยู่ติดกัน จึงต้องอ่านป้ายก่อนเสียบทุกครั้ง',
      'สายแบบที่เห็นบ่อยมีหัว RJ45 เสียบช่อง CONSOLE ส่วนอีกปลายเป็นหัว DB9 ซึ่งต้องต่อผ่านตัวแปลง USB-serial อีกทอดก่อนเข้า USB ของ tester',
      'ข้างในสายใช้แค่สามเส้น คือ TX ขาส่ง RX ขารับ และ GND กราวด์ ดูกรอบด้านล่างซ้าย ขาส่งของฝั่งหนึ่งต้องไปเข้าขารับของอีกฝั่ง',
      'ถ้าต่อ TX ชน TX ข้อมูลจะไม่มีใครรับ จอจึงเงียบไปเลยโดยไม่มี error ให้เห็น',
      'บางรุ่นมีช่อง console แบบ USB ที่มีชิปแปลงอยู่ในตัว เรื่องนี้ต้องถามพี่ว่าสถานีของเราใช้แบบไหน',
      'สิ่งที่ต้องจำคือ console เป็นทางเข้าที่ยังใช้ได้ตอนเครื่องค้างหรือไม่มี IP และขาส่งต้องไขว้ไปเข้าขารับ'],
    p: '`ssh` ใช้ได้เมื่อเครื่องบูตเสร็จและ MGMT ขึ้นแล้ว ถ้าค้างตอนบูตหรือ IP หาย **ทางเดียวที่เหลือคือ console** สายใช้แค่ TX RX GND และขาส่งต้องไขว้ไปเข้าขารับ',
    kv: [['ต่อจาก', 'USB ของ tester ผ่านตัวแปลง USB-serial ไปช่อง CONSOLE'], ['สายในตัว', 'TX RX GND สามเส้น ขาส่งเข้าขารับ'], ['CONSOLE กับ MGMT', 'เป็น RJ45 เหมือนกัน อ่านป้ายก่อนเสียบ'], ['ช่อง USB ในตัว', 'บางรุ่นมีชิปแปลงในตัว **ถามพี่**']],
    mis: ['เสียบสายเข้าช่อง MGMT เพราะหัว RJ45 เหมือนกัน แล้วสรุปว่าเครื่องเงียบ'],
    q: {q: 'สวิตช์ค้างตอนบูตและยังไม่มี IP จะเข้าไปดูข้อความทางไหน', o: ['ssh ผ่านพอร์ต MGMT', 'สาย console', 'รอให้บูตเสร็จเอง'], a: 1, w: 'ssh ต้องรอเครื่องบูตเสร็จและ MGMT ได้ IP ก่อน ตอนค้างกลางบูตจึงเหลือแค่ console'}},
  {t: 'เครื่องเห็นสายเป็น ttyUSB ตัวไหน',
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB-to-UART มีชิปแปลงอยู่ในหัว USB สีดำ ปลายอีกด้านเป็นหัว 6 ขา ต้องดูสีสายกับเอกสารว่าเส้นไหนเป็น TX RX GND'}],
    say: ['เมื่อเสียบตัวแปลงเข้า USB ของ tester ตัว kernel ของ Linux จะสร้างไฟล์อุปกรณ์ชื่อ ttyUSB ตามด้วยตัวเลขขึ้นมาในโฟลเดอร์ dev',
      'วิธีหาว่าได้ชื่ออะไร คือสั่ง dmesg แล้ว grep คำว่า attached ดูบรรทัดบนจอ ทุกยี่ห้อจะจบด้วย converter now attached to ttyUSB ตามด้วยเลข',
      'ในตัวอย่างนี้ ตัวแปลง FTDI ได้ ttyUSB0 และตัวแปลง CP210x ได้ ttyUSB1 ตามลำดับที่เครื่องเจอ',
      'ถ้าไม่มีบรรทัด attached เลย แปลว่าสายหรือพอร์ต USB เสีย ไม่มีไดรเวอร์ หรือเป็นสายชาร์จอย่างเดียว ให้ดู lsusb ต่อ',
      'เลข ttyUSB แจกตามลำดับที่เจอ รีบูตแล้วเลขอาจสลับกันได้ ไฟล์ตั้งค่าของสถานีจึงใช้ชื่อใต้ by-id ซึ่งผูกกับเลขซีเรียลในชิปของตัวแปลง หรือ by-path ซึ่งผูกกับช่อง USB',
      'ถ้าเปิดพอร์ตแล้วขึ้น Permission denied ให้ดูว่าไฟล์ ttyUSB เป็นของกลุ่ม dialout แล้วเพิ่ม user เข้ากลุ่มนี้ด้วย usermod',
      'เพิ่มกลุ่มแล้วต้อง logout แล้ว login ใหม่ก่อน สิทธิ์ใหม่จึงจะมีผล',
      'สิ่งที่ต้องจำคือ หาชื่อด้วย dmesg grep attached และในไฟล์ตั้งค่าให้ใช้ชื่อ by-id แทนเลข ttyUSB'],
    p: 'เสียบตัวแปลงแล้วสั่ง `dmesg | grep attached` จะเห็น `converter now attached to ttyUSBn` เลขนี้**แจกตามลำดับที่เจอ รีบูตแล้วสลับได้** config ของสถานีจึงใช้ **by-id** หรือ by-path ถ้าเปิดแล้ว `Permission denied` ให้เพิ่ม user เข้ากลุ่ม **dialout** แล้ว login ใหม่',
    kv: [['0403:6001', 'FTDI FT232R ไดรเวอร์ ftdi_sio'], ['0403:6011', 'FTDI FT4232H ได้ 4 ttyUSB'], ['10c4:ea60', 'Silicon Labs CP210x ไดรเวอร์ cp210x'], ['067b:2303', 'Prolific PL2303 ไดรเวอร์ pl2303']],
    mis: ['ใช้ `/dev/ttyUSB0` ใน config รีบูต tester แล้วเปิดได้**ข้อความของอีกช่อง**', 'เพิ่มกลุ่ม dialout แล้วลองใหม่ทันทีโดยไม่ logout'],
    q: {q: 'เสียบตัวแปลงแล้ว dmesg ไม่มีบรรทัด attached เลย ควรทำอะไรต่อ', o: ['เปิด picocom ด้วย ttyUSB0 ไปก่อน', 'ดู lsusb ต่อ เพราะสาย พอร์ต หรือไดรเวอร์อาจมีปัญหา', 'เพิ่มกลุ่ม dialout'], a: 1, w: 'ไม่มีบรรทัด attached แปลว่าเครื่องยังไม่ได้สร้าง ttyUSB เลย ต้องไล่สาย พอร์ต USB และไดรเวอร์ด้วย lsusb'}},
  {t: '115200 8N1 ไม่มี flow control',
    say: ['ข้อมูลบนสาย console วิ่งทีละบิตบนสายเส้นเดียว ทั้งสองฝั่งจึงต้องตั้งความเร็วให้ตรงกัน ความเร็วนี้เรียกว่า baud',
      'ONIE และ SONiC บนสวิตช์ whitebox ใช้ 115200 ค่าจริงของเครื่องดูได้จากคำว่า console เท่ากับ ttyS0 คอมมา 115200n8 ใน log บูต',
      'ดูกราฟสัญญาณด้านล่างขวา ตอนว่างเส้นอยู่ระดับสูง พอจะส่งตัวอักษรหนึ่งตัว เส้นจะลงต่ำหนึ่งช่องก่อน ช่องนี้เรียกว่า start bit',
      'ต่อจากนั้นเป็นข้อมูลแปดบิต โดยส่งบิต D0 ก่อน แล้วจบด้วย stop bit หนึ่งบิต และไม่มี parity แบบนี้จึงเรียกว่า 8N1',
      'ตัวอย่างตัวอักษร A มีค่า 0x41 บิต D0 จึงเป็น 1 แล้วเป็น 0 ห้าบิต จากนั้น D6 เป็น 1 และ D7 เป็น 0',
      'หนึ่งตัวอักษรจึงใช้สิบบิต ที่ 115200 จึงส่งได้ 11520 ตัวต่อวินาที และหนึ่งบิตกว้างราว 8.7 ไมโครวินาที',
      'log บูตขนาด 300 กิโลไบต์จึงใช้เวลาวิ่งบนสายราว 26 วินาที สคริปต์ที่รอ prompt ต้องเผื่อเวลานี้ไว้ด้วย',
      'สายส่วนใหญ่มีแค่ TX RX และ GND ไม่มีเส้นสำหรับ flow control จึงต้องตั้ง flow control เป็น none เสมอ'],
    p: 'ONIE และ SONiC บนสวิตช์ whitebox ใช้ **115200** ค่าจริงดู `console=ttyS0,115200n8` ใน log บูต หนึ่งตัวอักษรมี start 1 บิต data 8 บิต stop 1 บิต รวม **10 บิต** และ flow control ต้องเป็น **none**',
    kv: [['8N1', '8 data ไม่มี parity 1 stop'], ['115200 ÷ 10', '11,520 ตัวต่อวินาที'], ['1 บิต', 'ราว 8.7 µs ที่ 115200'], ['log 300 KB', 'วิ่งบนสายราว 26 วินาที']],
    mis: ['minicom มีไฟล์ค่าตั้งเก่าที่เปิด Hardware Flow Control ไว้ **เห็นข้อความแต่พิมพ์ไม่ไป**'],
    q: {q: 'ที่ 115200 แบบ 8N1 ส่งได้กี่ตัวอักษรต่อวินาที', o: ['14,400 ตัว', '11,520 ตัว', '115,200 ตัว'], a: 1, w: 'ตัวอักษรหนึ่งตัวใช้ 10 บิตรวม start และ stop จึงได้ 115200 ÷ 10 = 11,520 ตัวต่อวินาที'}},
  {t: 'เปิด ออก และเก็บ log ของ console',
    photos: [{f: 'console_cable.jpg', t: 'สายเส้นนี้เส้นเดียวเป็นทางเข้าตอนเครื่องค้าง ข้อความที่วิ่งผ่านสายต้องเก็บลงไฟล์ไว้ทุกครั้ง'}],
    say: ['โปรแกรมที่ใช้เปิด console มีสามตัวที่เจอบ่อย คือ picocom screen และ minicom ในตัวอย่างนี้ใช้ picocom และตั้ง baud ด้วย -b 115200',
      'ดูบนจอ picocom จะบอกว่า flowcontrol เป็น none และ baudrate เป็น 115200 แล้วขึ้นคำว่า Terminal ready จากนั้นกด Enter หนึ่งครั้งก็จะเห็น login',
      'ถ้าลืมใส่ -b ตัว picocom จะใช้ 9600 และจอจะเต็มไปด้วยตัวอักษรมั่ว ซึ่งไม่ได้แปลว่าเครื่องเสีย ให้ออกแล้วเปิดใหม่ด้วย -b 115200',
      'ถ้าเห็น login แต่พิมพ์แล้วไม่ไป มักเป็นเพราะเปิด flow control ไว้ ส่วนข้อความ cannot lock แปลว่ามีโปรแกรมอื่นถือพอร์ตอยู่',
      'การออกจาก picocom ให้กด Ctrl ค้างไว้ แล้วกด a ตามด้วย x ส่วน screen ให้ใช้ Ctrl a แล้ว k เพราะ Ctrl a แล้ว d เป็นแค่การ detach และพอร์ตยังถูกถืออยู่',
      'เครื่องที่ค้างตอนบูตหรือรีบูตเองกลางทาง หลักฐานมีแค่สิ่งที่ console พิมพ์ออกมา จึงต้องเปิดเก็บ log ทุกครั้ง เช่น picocom -g ตามด้วยชื่อไฟล์ที่มีชื่อเครื่องกับวันที่',
      'ระวังอีกเรื่องคือ ถ้าเราเปิด picocom ค้างไว้ สคริปต์ของสถานีจะเปิดพอร์ตไม่ได้ และการทดสอบจะล้มทั้งที่เครื่องดี จึงต้องปิด console ของเราก่อนกดเริ่ม',
      'สิ่งที่ต้องจำคือ ตัวอักษรมั่วให้เช็ก baud ก่อน และทุกครั้งที่เปิด console ให้เก็บ log ไว้ด้วย'],
    p: 'เปิดด้วย `picocom -b 115200` ออกด้วย `C-a C-x` ตัวอักษรมั่ว**ไม่ได้แปลว่าเครื่องเสีย** ให้เช็ก baud ก่อน เปิด console เมื่อไรให้**เก็บ log ทุกครั้ง** และปิด console ของเราก่อนให้สถานีเริ่มทดสอบ',
    kv: [['เก็บ log', '`picocom -g`, `screen -L -Logfile`, `minicom -C`'], ['หาใน log', '`grep -n -i -E "panic|error|fail"`'], ['screen', 'เขียนลงไฟล์ทุก 10 วินาที ข้อความท้ายสุดอาจยังไม่อยู่ในไฟล์'], ['console server', 'วิธีเข้าและวิธีออกแล้วแต่ยี่ห้อ **ถามพี่**']],
    mis: ['เปิด picocom ค้างไว้ สคริปต์สถานี**เปิดพอร์ตไม่ได้** ทดสอบล้มทั้งที่เครื่องดี ระวัง screen ที่ detach ไว้', '**กดปุ่มตอน GRUB หรือ ONIE นับถอยหลัง** เครื่องหยุดรอที่เมนู และสคริปต์ timeout'],
    q: {q: 'เปิด picocom แล้วจอเต็มไปด้วย x~f~x?~ ควรสรุปอย่างไร', o: ['เครื่องเสีย ส่งซ่อม', 'baud ไม่ตรง ให้เปิดใหม่ด้วย -b 115200', 'สายขาด'], a: 1, w: 'ตัวอักษรมั่วเกิดจาก baud ไม่ตรงกัน เช่นลืมใส่ -b แล้ว picocom ใช้ 9600'}}
];

/* ---------- cues: what lights up with each sentence ---------- */
const C = (f, live, chip, fn) => ({f, live, chip, fn});
const CUES = [
  [C(['cab'], ['rx'], [[11, 1, 4.5], 'console ต่อจาก tester ไปช่อง CONSOLE']), C(['mgmt'], ['rx'], [[11, 1, 4.5], 'ssh ยังใช้ไม่ได้: บูตไม่เสร็จ ไม่มี IP', 'bad'], api => { api.q('#x305-x').style.opacity = 1; }),
    C(['con', 'mgmt'], ['rx'], [[11, 1, 4.5], 'CONSOLE กับ MGMT หน้าตาเหมือนกัน อ่านป้าย', 'may'], api => { api.q('#x305-x').style.opacity = 0; }), C(['ad'], ['rx'], [[3, 5.9, 1.6], 'RJ45 ไป DB9 แล้วผ่านตัวแปลงเข้า USB']),
    C(['ins'], ['rx', 'wire'], null, api => setWire(api, 'x')), C(['ins'], ['wire'], null, api => setWire(api, 's')), C(['pc'], ['rx'], [[-1, 1.5, 5.4], 'บางรุ่นมี console แบบ USB ถามพี่', 'may'], api => setWire(api, 'x')),
    C(['cab', 'term'], ['rx', 'wire'], [[11, 1, 4.5], 'console ใช้ได้ตอนค้าง ขาส่งไขว้ไปเข้าขารับ', 'may'])],
  [C(['ad'], ['usb'], [[3, 5.9, 1.6], 'kernel สร้าง /dev/ttyUSBn']), C(['term'], ['usb']), C(['term'], ['usb']), C(['term'], [], [[3, 5.9, 1.6], 'ไม่มี attached ดู lsusb ต่อ', 'may']),
    C(['ad'], ['usb']), C(['term'], ['tx']), C(['term'], [], null), C(['term', 'ad'], ['usb'], [[3, 5.9, 1.6], 'หาชื่อด้วย dmesg ใช้ by-id ใน config', 'may'])],
  [C(['cab'], ['rx', 'wave']), C(['term'], ['rx', 'wave']), C(['wave'], ['wave']), C(['wave'], ['wave']), C(['wave'], ['wave'], null, api => { CH = 'A'; waveDraw(api); }),
    C(['wave'], ['rx', 'wave']), C(['term'], ['rx', 'wave']), C(['ins'], ['rx', 'wire', 'wave'], [[11, 1, 4.5], 'flow control = none', 'may'])],
  [C(['term'], ['rx']), C(['term'], ['rx']), C(['term'], ['rx']), C(['term'], ['tx']), C(['term'], []), C(['term'], ['rx']), C(['term', 'cab'], ['rx'], [[11, 1, 4.5], 'ปิด console ของเราก่อนให้สถานีเริ่ม', 'bad']),
    C(['term'], ['rx'], [[11, 1, 4.5], 'มั่วให้เช็ก baud เปิดเมื่อไรเก็บ log', 'may'])],
  [C(['term'], ['tx']), C(['term'], ['rx']), C(['cab'], ['rx']), C(['term'], ['rx'])]
];
const BOOT = [['[    0.000000] Linux version 6.1.0-22-2-amd64 ...', ''], ['[    0.000000] Kernel command line: ...', ''], ['    console=ttyS0,115200n8', 'y'], ['[   18.402117] systemd[1]: ...', ''], ['sw800 login:', 'g']];
const PRE = [
  () => [['# tester-07 ต่อสาย console ไปที่ SW-800', 'n']],
  () => [['tdev@tester-07:~$ ', 'p']],
  () => [['tdev@tester-07:~$ picocom -b 115200 /dev/serial/by-id/…', 'p'], ['baudrate is    : 115200', ''], ['Terminal ready', '']],
  () => [['tdev@tester-07:~$ ', 'p']]
];
async function script(api, k) {
  if (k === 0) {
    await api.sleep(600);
    for (const l of BOOT) { tPush(api, l[0], l[1]); await api.sleep(700); }
    row(api, 'SW-800 พิมพ์ข้อความบูตออกทาง console', 'tester เห็น', 'ok');
    await waitSay(api, 1); row(api, 'ลอง ssh ตอนเครื่องยังบูตไม่เสร็จ', 'เข้าไม่ได้ ยังไม่มี IP', 'bad');
    await waitSay(api, 4); row(api, 'ต่อแบบไขว้ TX ไป RX', 'ข้อความถึง tester', 'ok');
    await waitSay(api, 5); tPush(api, ''); tPush(api, '# ต่อ TX ชน TX แล้วจอเงียบ', 'n'); row(api, 'ต่อแบบตรง TX ไป TX', 'จอเงียบ ไม่มี error', 'bad');
    await waitSay(api, 6); tPush(api, 'sw800 login:', 'g');
  } else if (k === 1) {
    await waitSay(api, 1); await tType(api, 'sudo dmesg -t | grep attached');
    await waitSay(api, 2); await tOut(api, ['usb 1-2: FTDI USB Serial Device converter now', ['        attached to ttyUSB0', 'y'], 'usb 1-3: cp210x converter now attached to', ['        ttyUSB1', 'y']], 400);
    tag(api, 0, '/dev/ttyUSB0', [2.9, 5.9, 2.6]); row(api, 'FTDI ได้ชื่อ', 'ttyUSB0', 'ok'); row(api, 'CP210x ได้ชื่อ', 'ttyUSB1', 'ok');
    PLUG = ['ft232', 'cp210x']; TTY = enumerate(PLUG); DMS = ['usb 1-2: FTDI USB Serial Device converter now attached to ttyUSB0', 'usb 1-3: cp210x converter now attached to ttyUSB1']; cardTty(api);
    await waitSay(api, 4); await tType(api, 'ls /dev/serial/by-id/');
    await tOut(api, [['usb-FTDI_…_A10K1234-if00-port0', 'y']]); tag(api, 1, 'by-id/…A10K1234-if00-port0', [2.9, 5.9, 4.2], 'ok');
    await api.sleep(900); tag(api, 0, '/dev/ttyUSB1', [2.9, 5.9, 2.6], 'bad'); row(api, 'รีบูต tester ตัวอย่าง', 'FTDI กลายเป็น ttyUSB1', 'bad'); await api.sleep(1500); tag(api, 0, '/dev/ttyUSB0', [2.9, 5.9, 2.6]);
    await waitSay(api, 5); await tType(api, 'picocom -b 115200 /dev/ttyUSB0'); tPush(api, 'FATAL: cannot open /dev/ttyUSB0: Permission denied', 'r'); row(api, 'เปิดพอร์ต', 'Permission denied', 'bad');
    await tType(api, 'ls -l /dev/ttyUSB0'); tPush(api, 'crw-rw---- 1 root dialout 188, 0 Dec  3 09:14 …', ''); await tType(api, 'sudo usermod -aG dialout tdev');
    await waitSay(api, 6); tPush(api, '# logout แล้ว login ใหม่ สิทธิ์จึงมีผล', 'n'); row(api, 'เพิ่ม tdev เข้ากลุ่ม dialout แล้ว login ใหม่', 'เปิดพอร์ตได้', 'ok');
  } else if (k === 2) {
    await waitSay(api, 1); tPush(api, '[    0.000000] Kernel command line: ...'); tPush(api, '    console=ttyS0,115200n8', 'y');
    await waitSay(api, 4); CH = 'A'; waveDraw(api); cardBaud(api); row(api, 'ส่งตัวอักษร A = 0x41', '10 บิต', 'ok');
    await waitSay(api, 5); row(api, '115200 ÷ 10', '11,520 ตัวต่อวินาที', 'ok');
    await waitSay(api, 6); KB = 300; cardBaud(api); row(api, 'log บูต 300 KB', 'ราว 26 วินาที', 'may');
    for (const c of 'SW800') { if (NOW >= 7) break; CH = c; waveDraw(api); await api.sleep(1600); }
    CH = 'A'; waveDraw(api);
  } else {
    await waitSay(api, 1); await tType(api, 'picocom -b 115200 /dev/ttyUSB0');
    await tOut(api, ['flowcontrol    : none', 'baudrate is    : 115200', 'Terminal ready', ['sw800 login:', 'g']], 350); row(api, 'picocom -b 115200', 'เห็น login', 'ok');
    await waitSay(api, 2); tPush(api, '# ออก แล้วลองเปิดโดยลืม -b', 'n'); await tType(api, 'picocom /dev/ttyUSB0'); tPush(api, 'baudrate is    : 9600', 'r');
    for (let i = 0; i < 4; i++) { tPush(api, garb(i * 4).slice(0, 42), 'r'); await api.sleep(260); } row(api, 'ลืมใส่ -b', 'ตัวอักษรมั่ว ไม่ใช่เครื่องเสีย', 'bad');
    await waitSay(api, 3); tPush(api, '# อีกกรณีหนึ่ง: มีโปรแกรมอื่นเปิดพอร์ตค้างไว้', 'n'); tPush(api, 'FATAL: cannot lock /dev/ttyUSB0: Resource', 'r'); tPush(api, 'temporarily unavailable', 'r'); row(api, 'cannot lock', 'มีโปรแกรมอื่นถือพอร์ต', 'bad');
    await waitSay(api, 4); tPush(api, '# picocom: C-a C-x   screen: C-a k', 'n');
    await waitSay(api, 5); await tType(api, 'picocom -b 115200 -g sw800_1203.log /dev/ttyUSB0'); tPush(api, 'sw800 login:', 'g'); row(api, 'เปิดพร้อม -g', 'เก็บ log ลงไฟล์', 'ok');
    await tType(api, 'grep -n -i -E "panic|error|fail" sw800_1203.log');
    await waitSay(api, 6); row(api, 'เปิด picocom ค้างไว้แล้วสถานีเริ่มทดสอบ', 'สถานีเปิดพอร์ตไม่ได้', 'bad');
  }
}

TDX.add({
  id: 'b3-5',
  title: 'สาย console, /dev/ttyUSB และ picocom',
  sub: 'console เป็น**ทางเข้าที่เห็นข้อความตั้งแต่กดเปิดเครื่อง** ใช้ตอนบูตค้าง IP หาย หรือ ssh เข้าไม่ได้ ถ้าเปิดไม่เป็นจะไม่มีหลักฐานเลยว่าเครื่องค้างที่ไหน',
  cap: 'สถานีตัวอย่าง tester-07 ต่อสาย console ไปที่ SW-800 ข้อความบนจอและเลขซีเรียลเป็นตัวอย่าง',
  alt: 'tester-07 ต่อ USB ไปตัวแปลง USB-serial แล้วต่อสาย console สีฟ้าไปช่อง CONSOLE ของสวิตช์ SW-800 มีจอ picocom และกราฟสัญญาณ 8N1',
  view: [1040, 580],
  css: `
#scene .nm,#scene .x305-sb,#scene .x305-pl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x305-sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x305-sm{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x305-pl{font:700 11px var(--mono)}#scene .x305-pc{fill:#8a4fc6}#scene .x305-pm{fill:var(--blue)}
#scene .x305-usbc{fill:none;stroke:#26282c;stroke-width:3.4;stroke-linejoin:round}
#scene .x305-cab{fill:none;stroke:#6fb8d8;stroke-width:5;stroke-linejoin:round;stroke-linecap:round}
#scene .x305-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0}
#scene .x305-hl.on{opacity:1}
#scene .x305-hlc{stroke-width:10;stroke-dasharray:none;stroke-linecap:round;stroke-linejoin:round;opacity:0}
#scene .x305-hlc.on{opacity:.5}
#scene .x305-dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .x305-dtx{fill:#9fe3b5;stroke:#11603a}
#scene .x305-x circle{fill:var(--r);stroke:var(--pan);stroke-width:2}#scene .x305-x path{stroke:#fff;stroke-width:2.4;fill:none;stroke-linecap:round}
#scene .x305-tag rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x305-tag text{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x305-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x305-tag.bad text{fill:var(--r)}
#scene .x305-tag.ok rect{stroke:var(--g);fill:var(--gsoft)}#scene .x305-tag.ok text{fill:var(--g)}
#scene .x305-tag{transition:opacity .25s}
#scene .x305-box{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x305-pin{fill:var(--soft);stroke:var(--line)}
#scene .x305-it{font:600 13px var(--sans);fill:var(--ink)}
#scene .x305-pn{font:600 12px var(--mono);fill:var(--ink)}
#scene .x305-w{stroke-width:2.6}#scene .x305-wr{stroke:var(--r)}#scene .x305-wb{stroke:var(--blue)}#scene .x305-wg{stroke:var(--ink2)}
#scene .x305-wm{font:600 12px var(--sans);fill:var(--g)}#scene .x305-wm.bad{fill:var(--r)}
#scene .x305-mt{font:500 12px var(--sans);fill:#c9ced6}
#scene .x305-t{font:500 12px var(--mono);fill:#d8dde2;white-space:pre}
#scene .x305-t.p{fill:#8fe0b9}#scene .x305-t.r{fill:#ff9b9b}#scene .x305-t.y{fill:#f4c64e}#scene .x305-t.g{fill:#9fe3b5}#scene .x305-t.n{fill:#9aa6b2;font-family:var(--sans)}
#scene .x305-gl{stroke:var(--line);stroke-width:1;stroke-dasharray:3 4}
#scene .x305-wv{fill:none;stroke:var(--blue);stroke-width:2.6;stroke-linejoin:round}
#scene .x305-wbar{fill:var(--ysoft)}
#scene .x305-ws{fill:var(--y);stroke:#7a5200;stroke-width:1.2;opacity:0}
#scene .x305-bl{font:500 11px var(--mono);fill:var(--ink2)}#scene .x305-bs{fill:var(--yink);font-weight:700}
#scene .x305-bv{font:700 12px var(--mono);fill:var(--blue)}
.x305-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px 0;font-size:14px}
.x305-row select,.x305-row input:not([type]){height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x305-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--mono)}
.x305-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px var(--mono);white-space:pre-wrap;word-break:break-all}
.x305-bits{display:flex;gap:3px;padding:10px 16px 0;flex-wrap:wrap}
.x305-bits span{display:flex;flex-direction:column;align-items:center;min-width:34px;padding:3px 4px;border:1.5px solid var(--line);background:var(--soft)}
.x305-bits span.s{border-color:var(--y);background:var(--ysoft)}
.x305-bits b{font:700 16px var(--mono);color:var(--blue)}.x305-bits small{font:500 11px var(--mono);color:var(--ink2)}
.x305-mis{list-style:none;margin:0;padding:0}
.x305-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x305-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x305-mis li.ok i{background:var(--g);color:#fff}
`,
  steps: STEPS,
  draw,
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; LIVE = []; NB = 0; api.chip(null); setFocus(api, []);
    setWire(api, 'x'); setPort(api, 'con'); api.q('#x305-x').style.opacity = 0; tag(api, 0, ''); tag(api, 1, '');
    CH = 'A'; BAUD = 115200; KB = 300; PLUG = []; TTY = {}; DMS = []; REB = 0; PREV = {}; SI = 0; PI = 0;
    waveDraw(api); tSet(api, PRE[k]()); logCard(api); frame(api, 0);
  },
  step(api, k) { [cardWire, cardTty, cardBaud, cardSym][k](api); },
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
    name: 'เปิด console ให้ติด', run: 'ดูวิธีแก้',
    photos: [{f: 'console_cable.jpg', t: 'สายเส้นนี้ต่อจาก CONSOLE ของสวิตช์ ผ่านตัวแปลง USB-serial แล้วเข้า tester'}],
    say: ['ในโหมดนี้ เราจะเปิด console ของ SW-800 ด้วย picocom ให้ได้ login ที่พิมพ์ได้ และเก็บ log ลงไฟล์ตามใบงาน',
      'สถานีนี้มีปัญหาค้างอยู่หลายจุด ให้กดเปิด picocom แล้วอ่านข้อความบนจอ เพราะข้อความแต่ละแบบบอกสาเหตุคนละอย่าง',
      'แก้ทีละจุดจนพิมพ์ได้ แล้วอย่าลืมออกจาก picocom ก่อนให้สถานีเริ่มทดสอบ',
      'ถ้าติด ให้กดปุ่มดูวิธีแก้ ระบบจะทำให้ดูทีละขั้น'],
    enter(api) {
      API = api; api.chip(null); setFocus(api, []); setWire(api, 'x'); setPort(api, 'con'); tag(api, 0, ''); tag(api, 1, ''); api.q('#x305-x').style.opacity = 0;
      labReset(); NB = 0; LIVE = []; tSet(api, [['# tester-07 เพิ่งรีบูต และมี screen ค้างอยู่ ตัวอย่าง', 'n'], ['tdev@tester-07:~$ ', 'p']]);
      logCard(api, 'สิ่งที่เกิดที่สถานี'); labCard(api); api.side(labSide()); frame(api, 0);
    },
    async go(api) {
      const steps = [['open', 'เปิดครั้งแรก'], ['usermod', 'เพิ่มกลุ่ม'], ['relog', 'login ใหม่'], ['open', 'เปิดอีกครั้ง'], ['screen', 'ปิด screen ที่ค้าง']];
      for (const [a, t] of steps) { api.chip(700, 400, t); await labAct(api, a); await api.sleep(900); }
      LS.baud = 115200; LS.flow = 'n'; LS.log = true; labCard(api); api.chip(700, 400, 'ใส่ -b 115200 -f n -g'); await labAct(api, 'open'); await api.sleep(900);
      await labAct(api, 'exit'); LS.dev = 'byid'; labCard(api); api.chip(700, 400, 'เปลี่ยนเป็นชื่อ by-id'); await labAct(api, 'open'); await api.sleep(700);
      await labAct(api, 'enter'); await api.sleep(900); await labAct(api, 'exit'); await labAct(api, 'station'); api.chip(null);
    }
  }
});
}
