/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 05 คุยกับบอร์ดผ่าน serial และ console
   Facts: TestBench/handbook/summary2/p05_serial.py (pyserial API, pexpect docs as cited there)
   Builds on b3-5 (cable, ttyUSB, 8N1, picocom by hand): this lesson does the same from a Python program.
   Real computation: baud / 10 bits per byte -> bytes per second and time for a log; baud mismatch -> garbled;
   pyserial read(n) / read_until() return time and content for timeout None, 0 and x seconds; token search in a
   console buffer (early match of '#'); the wait_for() expect loop with a deadline; a login conversation that fails
   on line ending or password and reports buf[-200:]; a lab that runs the learner's settings against a random boot. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
const KWS = new Set(['def', 'for', 'in', 'if', 'return', 'import', 'with', 'as', 'try', 'finally', 'while', 'break', 'print', 'raise', 'not', 'or']);
function hlPy(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '#' && !/['"]/.test(s.slice(i - 1, i))) { out += `<tspan class="x5-cm">${E(s.slice(i))}</tspan>`; break; }
    if (c === "'" || c === '"') { const j = s.indexOf(c, i + 1), k = j < 0 ? s.length : j + 1; out += `<tspan class="x5-str">${E(s.slice(i, k))}</tspan>`; i = k; continue; }
    const m = /^[A-Za-z_]+/.exec(s.slice(i));
    if (m) { out += KWS.has(m[0]) ? `<tspan class="x5-kw">${m[0]}</tspan>` : E(m[0]); i += m[0].length; continue; }
    out += E(c); i++;
  }
  return out;
}
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');

/* ================= layout ================= */
const CP = {x: 12, y: 12, w: 492, lh: 19, n: 14}, IO = {x: 12, y: 326, w: 492, lh: 19, n: 12};
const DG = {x: 540, y: 300, w: 86, h: 30};           // USB-UART dongle
const HD = {x: 712, gnd: 402, tx: 426, rx: 450};      // board header J1 (board-side names)
const BD = {x: 690, y: 296, w: 330, h: 290};          // board, seen from above
const USBC = [[506, 318], [522, 318], [532, 315], [DG.x, 315]];
const W_GND = [[DG.x + DG.w, 305], [650, 305], [680, HD.gnd], [HD.x, HD.gnd]];
const W_TXO = [[DG.x + DG.w, 315], [652, 315], [684, HD.rx], [HD.x, HD.rx]];    // dongle TX (orange) -> board RX
const W_RXY = [[DG.x + DG.w, 325], [646, 325], [688, HD.tx], [HD.x, HD.tx]];    // board TX -> dongle RX (yellow)
const CPU = {x: 800, y: 372, w: 104, h: 104};
const TR_RX = [[HD.x, HD.rx], [770, HD.rx], [CPU.x, 440]], TR_TX = [[CPU.x, 410], [770, HD.tx], [HD.x, HD.tx]];
const P_SEND = [...USBC, ...W_TXO.slice(1), ...TR_RX.slice(1)];
const P_RECV = [...TR_TX, ...W_RXY.slice().reverse().slice(1), [DG.x, 315], [532, 315], [522, 318], [506, 318]];

/* ---- panels ---- */
function codeSet(api, lines, title) {
  const t = api.q('#x5ctitle'); if (t) t.textContent = title;
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x5c' + i), n = api.q('#x5n' + i); if (!e) return; e.innerHTML = lines[i] != null ? hlPy(lines[i]) : ''; n.textContent = lines[i] != null ? i + 1 : ''; }
  hl(api, []);
}
function hl(api, lines) {
  const b = api.q('#x5hlbar'); if (!b) return;
  if (!lines.length) { b.style.opacity = 0; return; }
  const a = Math.min(...lines), z = Math.max(...lines);
  b.style.opacity = 1; b.setAttribute('y', CP.y + 30 + a * CP.lh - 14); b.setAttribute('height', (z - a + 1) * CP.lh);
}
let IOL = [];
function ioRender(api) {
  for (let i = 0; i < IO.n; i++) { const e = api.q('#x5o' + i); if (!e) return; const l = IOL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x5-io ' + (l?.c || '')); }
  const c = api.q('#x5cur'); if (c) c.setAttribute('y', IO.y + 40 + Math.min(IOL.length, IO.n - 1) * IO.lh - 13);
}
function ioSet(api, lines) { IOL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-IO.n); ioRender(api); }
function ioPush(api, t, c) { IOL.push({t, c}); if (IOL.length > IO.n) IOL.shift(); ioRender(api); }

/* ---- motion ---- */
const B = {on: true, blink: 0, gar: false};
let ph = 0;
function frame(api, dt) {
  ph += dt;
  const led = api.q('#x5sys'); if (led) led.setAttribute('class', 'x5-sys' + (B.on && Math.sin(ph / 260) > 0 ? ' on' : ''));
  const a = api.q('#x5act'); if (a) a.setAttribute('class', 'x5-act' + (B.blink > 0 && Math.sin(ph / 50) > 0 ? ' on' : ''));
  if (B.blink > 0) B.blink -= dt;
  const c = api.q('#x5cur'); if (c) c.style.opacity = Math.sin(ph / 160) > 0 ? 1 : 0;
  const d = api.q('#x5dline'); if (d) d.setAttribute('x2', (CLK.x0 + CLK.w * CLK.t).toFixed(1));
}
async function run(api, ms) { let last = 0; await api.tween(ms, (e, k) => { frame(api, (k - last) * ms); last = k; }); }
function pill(api, id, s, cls) {
  const g = api.q('#' + id); if (!g) return;
  const t = g.querySelector('text'); t.textContent = s;
  const w = Math.max(30, t.getComputedTextLength() + 18);
  g.querySelector('rect').setAttribute('width', w); g.setAttribute('class', 'x5-pk ' + cls); g.dataset.w = w;
}
async function travel(api, id, pts, ms) {
  const g = api.q('#' + id); if (!g) return;
  let last = 0; B.blink = ms;
  await api.tween(ms, (e, k) => { const [x, y] = ptAt(pts, k), w = +g.dataset.w || 40; g.setAttribute('transform', `translate(${(x - w / 2).toFixed(1)},${(y - 12).toFixed(1)})`); g.style.opacity = k > .92 ? (1 - k) * 12 : Math.min(1, k * 10); frame(api, (k - last) * ms); last = k; });
  g.style.opacity = 0;
}
const hp = (api, ids) => api.qa('.x5-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chip = (api, t, c) => api.chip(528, 250, t, c || '');

/* the clock under the diagram shows simulated seconds for timeouts */
const CLK = {x0: 0, w: 0, t: 0};
const M = {q: [], cur: null};
/* tx: dir 'pc' (program -> board) or 'bd' (board -> program); text on the wire; what the I/O panel shows */
const tx = (dir, wire, hlines, opt = {}) => ({dir, wire, hlines, ...opt});
async function xmit(api, t, first) {
  if (first) { hl(api, t.hlines || []); if (t.pre) t.pre(api); }
  if (t.wire) {
    pill(api, t.dir === 'pc' ? 'x5pk' : 'x5rp', t.wire, t.dir === 'pc' ? 's' : t.bad ? 'g' : 'r');
    await travel(api, t.dir === 'pc' ? 'x5pk' : 'x5rp', t.dir === 'pc' ? P_SEND : P_RECV, t.ms || 900);
  }
  if (first) { if (t.io) [].concat(t.io).forEach(l => ioPush(api, l[0], l[1])); if (t.chip) chip(api, t.chip, t.chipc); if (t.after) t.after(api); }
  if (t.wait) await run(api, t.wait);
  await run(api, 360);
}
async function loopStep(api) {
  if (M.q.length) { M.cur = M.q.shift(); await xmit(api, M.cur, true); }
  else if (M.cur && !M.cur.once && M.cur.wire) await xmit(api, M.cur, false);
  else await run(api, 900);
}
function diag(api, k) { for (let j = 0; j < 4; j++) { const g = api.q('#x5d' + j); if (g) g.style.display = j === k ? '' : 'none'; } const c = api.q('#x5clk'); if (c) c.style.display = k === 1 || k === 2 ? '' : 'none'; }

/* ================= real computations ================= */
const bps = baud => baud / 10;                       // 8N1: 10 bits per byte
/* pyserial read semantics: board sends `n` bytes at time `at` (s) or never (at = null) */
function readSim(mode, timeout, reqN, at, n, token) {
  const got = at == null ? 0 : n;
  if (mode === 'read') {
    if (timeout === 0) return {t: 0, bytes: at === 0 ? Math.min(got, reqN) : 0};
    if (timeout == null) return got >= reqN ? {t: at, bytes: reqN} : {t: Infinity, bytes: 0};
    if (got >= reqN && at <= timeout) return {t: at, bytes: reqN};
    return {t: timeout, bytes: at != null && at <= timeout ? got : 0};
  }
  // read_until(token): returns as soon as the token has arrived
  if (timeout === 0) return {t: 0, bytes: at === 0 ? got : 0, found: at === 0};
  if (timeout == null) return at == null ? {t: Infinity, bytes: 0} : {t: at, bytes: got, found: true};
  if (at != null && at <= timeout) return {t: at, bytes: got, found: true};
  return {t: timeout, bytes: 0, found: false};
}
const BOOT = 'U-Boot 2023.04\r\nStarting kernel ...\r\nLinux version 5.10 #1 SMP\r\nswitch login: ';
function findTok(text, tok) { const i = text.indexOf(tok); return i; }

/* ================= cards ================= */
let baudP = 9600, nLog = 20000, wire = 'ok', busy = false;
function cardBaud(api) {
  const ok = baudP === 115200, rate = bps(115200), sec = nLog / rate;
  const wr = wire === 'txtx' ? ['เงียบ', 'bad', 'ต่อ TX เข้า TX ทั้งสองฝั่งพูดใส่กัน ไม่มีใครฟัง หน้าจอจึงเงียบ'] : wire === 'nognd' ? ['เงียบ', 'bad', 'ลืม GND สองฝั่งไม่มีจุดอ้างอิงร่วมกัน หน้าจอเงียบ ไม่มีอะไรขึ้นเลย'] : ['ต่อถูก', 'ok', 'TX ไขว้ไป RX และต่อ GND ร่วมกัน'];
  api.cardA('ตั้งพอร์ตให้ตรงกับบอร์ด', 'บอร์ดตัวอย่างใช้ 115200 8N1', `<div class="defs">${[9600, 57600, 115200].map(b => `<button data-b="${b}" aria-pressed="${b === baudP}">${b === 9600 ? 'ไม่ใส่ baud (9600)' : b}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${[['ok', 'TX ไป RX + GND'], ['txtx', 'TX ไป TX'], ['nognd', 'ลืม GND']].map(([k, t]) => `<button data-w="${k}" aria-pressed="${k === wire}">${t}</button>`).join('')}<button data-busy="1" aria-pressed="${busy}">${busy ? 'minicom เปิดค้างอยู่' : 'ไม่มีโปรแกรมอื่นเปิดพอร์ต'}</button></div>
   <p class="defnote">${busy ? `${api.res('เปิดไม่ได้', 'bad')} พอร์ตถูก PuTTY หรือ minicom เปิดค้างไว้ โปรแกรมจึงเปิดพอร์ตซ้ำไม่ได้ ต้องปิดโปรแกรมนั้นก่อน` : wr[1] !== 'ok' ? `${api.res(wr[0], wr[1])} ${wr[2]}` : ok ? `${api.res('อ่านออก', 'ok')} baud ตรงกับบอร์ด ข้อความขึ้นเป็นตัวอักษรปกติ` : `${api.res('อ่านไม่ออก', 'bad')} โปรแกรมใช้ ${baudP} แต่บอร์ดใช้ 115200 ได้ตัวอักษรมั่ว`}</p>
   <label class="x5-row">log ตอนบูตยาว <input id="x5n" value="${nLog}" inputmode="numeric" aria-label="จำนวนไบต์"> ไบต์</label>
   <p class="defnote">8N1 ส่ง 10 บิตต่อไบต์ ที่ 115200 จึงได้ 115200 หาร 10 = <b>${rate.toLocaleString()} ไบต์ต่อวินาที</b> log ${(+nLog || 0).toLocaleString()} ไบต์ใช้เวลาราว <b>${(sec || 0).toFixed(2)} วินาที</b> (จำนวนไบต์เป็นตัวอย่าง)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-b],[data-w],[data-busy]'); if (!b) return; if (b.dataset.b) baudP = +b.dataset.b; if (b.dataset.w) wire = b.dataset.w; if (b.dataset.busy) busy = !busy; cardBaud(api); };
  api.A.oninput = e => { if (e.target.id !== 'x5n') return; nLog = Math.max(0, Math.min(1e8, +e.target.value || 0)); const pos = e.target.selectionStart; cardBaud(api); const el = document.getElementById('x5n'); el.focus(); el.setSelectionRange(pos, pos); };
}
let tmo = '2', when = 1, mode = 'read';
function cardTmo(api) {
  const T = tmo === 'None' ? null : +tmo, at = when < 0 ? null : when;
  const r = readSim(mode, T, 64, at, 7, 'login: ');
  const call = mode === 'read' ? 'ser.read(64)' : "ser.read_until(b'login: ')";
  const res = r.t === Infinity ? `${api.res('ค้างตลอดไป', 'bad')} ${mode === 'read' && at != null ? 'บอร์ดส่งมาแค่ 7 ไบต์ ไม่ครบ 64 และไม่มี timeout โปรแกรมจึงรอไม่จบ' : 'บอร์ดไม่ตอบ และไม่มี timeout โปรแกรมค้างทั้งสถานี'}` :
    `${api.res(`คืนค่าที่ ${r.t} วินาที`, r.bytes ? 'ok' : 'may')} ได้ <code>${r.bytes ? "b'login: '" : "b''"}</code> ${r.bytes ? '7 ไบต์ ต้อง .decode() ก่อนแสดง' : 'ว่างเปล่า เพราะตอนนั้นยังไม่มีข้อมูล'}`;
  api.cardA('read() คืนค่าเมื่อไหร่', 'ลองเปลี่ยน timeout', `<div class="defs">${['None', '0', '0.2', '2'].map(x => `<button data-t="${x}" aria-pressed="${x === tmo}">timeout=${x}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${[['read', 'ser.read(64)'], ['until', "read_until(b'login: ')"]].map(([k, t]) => `<button data-m="${k}" aria-pressed="${k === mode}"><code>${E(t)}</code></button>`).join('')}</div>
   <label class="sl">บอร์ดพิมพ์ login: (7 ไบต์) ที่ <input id="x5w" type="range" min="-0.5" max="4" step="0.5" value="${when}"> <b>${at == null ? 'ไม่ตอบเลย' : at + ' วินาที'}</b></label>
   <p class="defnote"><code>${E(call)}</code><br>${res}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-t],[data-m]'); if (!b) return; if (b.dataset.t) tmo = b.dataset.t; if (b.dataset.m) mode = b.dataset.m; cardTmo(api); clockShow(api, T, at, r); };
  api.A.oninput = e => { if (e.target.id !== 'x5w') return; when = +e.target.value; cardTmo(api); document.getElementById('x5w').focus(); clockShow(api, T, when < 0 ? null : when, readSim(mode, T, 64, when < 0 ? null : when, 7)); };
}
function clockShow(api, T, at, r) {
  const b = api.q('#x5tbar'), m = api.q('#x5tat'), l = api.q('#x5tlab'); if (!b) return;
  const W = 420, sx = s => 540 + Math.min(5, s) / 5 * W;
  b.setAttribute('width', (r.t === Infinity ? W : Math.max(2, sx(r.t) - 540)).toFixed(1)); b.setAttribute('class', 'x5-tbar' + (r.t === Infinity ? ' bad' : ''));
  m.setAttribute('cx', at == null ? -20 : sx(at));
  l.textContent = r.t === Infinity ? 'โปรแกรมยังรออยู่ ไม่มีวันจบ' : `โปรแกรมได้ค่าคืนที่ ${r.t} วินาที`;
}
let txt = BOOT, tok = '#';
function cardTok(api) {
  const i = findTok(txt, tok), shown = txt.replace(/\r\n/g, '⏎');
  const shownI = i < 0 ? -1 : txt.slice(0, i).replace(/\r\n/g, '⏎').length;
  api.cardA('wait_for เจอคำไหนก่อน', 'แก้คำที่รอได้', `<label class="x5-row">token = b'<input id="x5tk" value="${E(tok)}" autocomplete="off" spellcheck="false" aria-label="token">'</label>
   <div class="defs" style="padding-top:0">${['#', '# ', 'login:', 'Password:'].map(x => `<button data-k="${E(x)}" aria-pressed="${x === tok}">b'${E(x)}'</button>`).join('')}</div>
   <div class="x5-buf">${i < 0 ? E(shown) : E(shown.slice(0, shownI)) + `<mark>${E(shown.slice(shownI, shownI + tok.length))}</mark>` + E(shown.slice(shownI + tok.length))}</div>
   <p class="defnote">${!tok ? 'ใส่คำที่จะรอ' : i < 0 ? `${api.res('ยังไม่เจอ', 'may')} wait_for จะอ่านต่อจนหมดเวลา แล้ว raise TimeoutError พร้อมข้อความล่าสุด` : tok === '#' ? `${api.res('เจอเร็วเกิน', 'bad')} เจอ # ที่ตำแหน่ง ${i} ซึ่งอยู่กลางข้อความ Linux version ไม่ใช่ prompt โปรแกรมจะส่งคำสั่งเร็วเกินไป` : `${api.res('เจอ', 'ok')} ที่ตำแหน่ง ${i} wait_for คืนข้อความทั้งหมดตั้งแต่ต้นจนถึงคำนี้`}<br>ข้อความบูตเป็นตัวอย่าง ⏎ คือขึ้นบรรทัดใหม่</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x5tk') return; tok = e.target.value; const pos = e.target.selectionStart; cardTok(api); const el = document.getElementById('x5tk'); el.focus(); el.setSelectionRange(pos, pos); bufShow(api, txt, tok); };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; tok = b.dataset.k; cardTok(api); bufShow(api, txt, tok); };
}
let endc = '\\r', pwSrc = 'env', pTok = '# ';
function convo(o) {
  const steps = [], ok = o.endc === '\\r';
  steps.push(['>', '\\r'], ['<', 'switch login: '], ['>', 'admin' + o.endc]);
  if (!ok) return {steps, fail: 'Password:', last: "b'switch login: admin\\n'"};
  steps.push(['<', 'Password: '], ['>', '******' + o.endc], ['<', '# '], ['>', 'cat /etc/os-release' + o.endc]);
  return {steps, fail: null};
}
function cardLogin(api) {
  const c = convo({endc}), early = pTok === '#';
  api.cardA('ลำดับคุยแบบ expect', 'เปลี่ยนตัวเลือกแล้วดูผล', `<div class="defs">${['\\r', '\\n'].map(x => `<button data-e="${x}" aria-pressed="${x === endc}">ขึ้นบรรทัดด้วย ${x}</button>`).join('')}<button data-p="1" aria-pressed="${pwSrc === 'env'}">${pwSrc === 'env' ? "รหัสจาก os.environ['DUT_PASSWORD']" : 'รหัสเขียนในโค้ด'}</button></div>
   <div class="mes"><table><tbody>${c.steps.map(([d, t]) => `<tr><td>${d === '>' ? 'ส่ง' : 'รอ'}</td><td><code>${E(t)}</code></td></tr>`).join('')}${c.fail ? `<tr class="bad"><td>fail</td><td><code>TimeoutError: ไม่เจอ b'${c.fail}' ล่าสุด: ${E(c.last)}</code></td></tr>` : ''}</tbody></table></div>
   <p class="defnote">${c.fail ? `${api.res('ค้างที่ Password:', 'bad')} บอร์ดตัวอย่างนี้รอ \\r ส่ง \\n ไปจึงไม่ไปต่อ wait_for หมดเวลาแล้วบอกข้อความล่าสุดให้รู้ว่าติดตรงไหน บางบอร์ดกลับกัน ให้ดูจากที่พี่ใช้กับบอร์ดจริง` : `${api.res('login ผ่าน', 'ok')} ทุกการรอมีเวลาจำกัด และรอให้เจอคำก่อนจึงพิมพ์ตอบ`}${pwSrc === 'env' ? '' : '<br><b class="x5-bad">รหัสที่เขียนในโค้ดจะขึ้น git ไปด้วย ให้ถามพี่ที่หน้างานว่าเก็บรหัสไว้ที่ไหน</b>'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-e],[data-p]'); if (!b) return; if (b.dataset.e) endc = b.dataset.e; if (b.dataset.p) pwSrc = pwSrc === 'env' ? 'code' : 'env'; cardLogin(api); chatShow(api, convo({endc})); };
  chatShow(api, c);
}
const CARDS = [cardBaud, cardTmo, cardTok, cardLogin];

/* ---- diagram updaters ---- */
function bufShow(api, text, token) {
  const flat = text.replace(/\r\n/g, '⏎'), i = token ? text.indexOf(token) : -1, fi = i < 0 ? -1 : text.slice(0, i).replace(/\r\n/g, '⏎').length;
  const rows = [flat.slice(0, 36), flat.slice(36, 72), flat.slice(72, 108)];
  for (let r = 0; r < 3; r++) api.q('#x5bt' + r).textContent = rows[r] || '';
  const m = api.q('#x5bm');
  if (fi < 0) { m.style.opacity = 0; return; }
  const row = Math.floor(fi / 36), col = fi % 36, cw = 8.4;
  m.style.opacity = 1; m.setAttribute('x', 538 + col * cw); m.setAttribute('y', 48 + row * 24 - 15); m.setAttribute('width', Math.max(1, token.length) * cw + 2);
}
function chatShow(api, c) {
  for (let j = 0; j < 7; j++) {
    const g = api.q('#x5cm' + j); if (!g) return;
    const s = c.steps[j];
    if (!s) { g.style.opacity = 0; continue; }
    g.style.opacity = 1; g.querySelector('text').textContent = s[1];
    g.setAttribute('class', 'x5-cm ' + (s[0] === '>' ? 'pc' : 'bd'));
  }
  const f = api.q('#x5cfail'); if (f) f.textContent = c.fail ? `ไม่เจอ ${c.fail} จึง raise TimeoutError` : '';
}

/* ================= step content ================= */
const CODES = [
  ['# ดูรายชื่อพอร์ต', '#   python -m serial.tools.list_ports', 'import serial', '', "ser = serial.Serial('/dev/ttyUSB0')  # ลืม baud", 'print(ser.baudrate)                  # 9600', 'ser.close()', '', "ser = serial.Serial('/dev/ttyUSB0', 115200,", '                    timeout=0.2)', 'print(ser.baudrate, ser.bytesize,', '      ser.parity, ser.stopbits)      # 115200 8 N 1'],
  ["ser.write(b'\\r')                # ส่งเป็น bytes", "ser.write('admin\\r'.encode())   # str ต้อง encode", 'data = ser.read(64)             # ได้ถึง 64 ไบต์', 'print(data)                     # bytes', 'print(data.decode())            # ข้อความ', 'print(ser.in_waiting)           # ไบต์ที่รออยู่', 'ser.reset_input_buffer()        # ทิ้งของเก่า', "ser.read_until(b'login: ')      # อ่านจนเจอคำนี้", '', '# timeout=None  รอจนได้ครบ', '# timeout=0     ไม่รอ คืนเท่าที่มี', '# timeout=2     รอนานสุด 2 วินาที'],
  ['def wait_for(ser, token, timeout_s):', '    # อ่านจนเจอ token ถ้าเกินเวลาให้ fail', "    buf = b''", '    end = time.monotonic() + timeout_s', '    while time.monotonic() < end:', '        buf += ser.read(ser.in_waiting or 1)', '        if token in buf:', "            return buf.decode(errors='replace')", '    raise TimeoutError(', "        f'ไม่เจอ {token!r} ล่าสุด: {buf[-200:]!r}')", '', "wait_for(ser, b'login:', 60)   # เวลาบูตตัวอย่าง"],
  ["pw = os.environ['DUT_PASSWORD']   # ไม่เขียนรหัสในโค้ด", "port = '/dev/ttyUSB0'             # ชื่อพอร์ตตัวอย่าง", 'with serial.Serial(port, 115200, timeout=0.2) as ser:', '    ser.reset_input_buffer()', "    ser.write(b'\\r')               # กด Enter ปลุก", "    wait_for(ser, b'login:', 60)", "    ser.write(b'admin\\r')          # ชื่อผู้ใช้ตัวอย่าง", "    wait_for(ser, b'Password:', 5)", "    ser.write(pw.encode() + b'\\r')", "    wait_for(ser, b'# ', 10)", "    ser.write(b'cat /etc/os-release\\r')", "    out = wait_for(ser, b'# ', 10)  # ผล + prompt"]];
const TITLES = ['PC: open_port.py', 'PC: bytes_timeout.py', 'PC: wait_for.py', 'PC: login.py'];
const GAR = 'ÿ¿â€ð~ÿ¿ýÿ';
const CUE = [
  [a => { hl(a, []); hp(a, ['x5hdg', 'x5hhd']); diagPart(a, 'wire'); chip(a, 'บอร์ดพิมพ์ข้อความออกพอร์ต console ตั้งแต่บูต'); M.q.push(tx('bd', 'U-Boot 2023.04', [], {io: [['U-Boot 2023.04', 'r']]})); a.pan(820); },
   a => { hp(a, ['x5hwire']); chip(a, 'TX ไขว้ไป RX และต่อ GND ร่วมกันเสมอ'); },
   a => { hl(a, [0, 1]); hp(a, ['x5hdg']); M.q.push(tx('pc', '', [0, 1], {io: [['$ python -m serial.tools.list_ports', 's'], ['/dev/ttyUSB0', 'r']], once: true, chip: 'Linux: /dev/ttyUSB0   Windows: COM3'})); a.pan(250); },
   a => { hl(a, [4, 5]); diagPart(a, 'baud'); M.q.push(tx('bd', GAR, [4, 5], {bad: true, io: [['9600', 'r'], [GAR, 'e']], chip: 'ไม่ใส่ baud ได้ 9600 บอร์ดใช้ 115200 จึงอ่านไม่ออก', chipc: 'bad'})); a.pan(820); },
   a => { hl(a, [8, 9, 10, 11]); M.q.push(tx('bd', 'switch login:', [8, 9], {io: [['115200 8 N 1', 'r'], ['switch login:', 'r']], chip: 'baud ตรงกัน อ่านออก'})); },
   a => { hp(a, ['x5hd0']); diagPart(a, 'rate'); chip(a, '115200 หาร 10 บิต = 11,520 ไบต์ต่อวินาที'); },
   a => { hp(a, ['x5hdg']); chip(a, 'minicom เปิดค้าง โปรแกรมเปิดพอร์ตซ้ำไม่ได้', 'may'); },
   a => { hl(a, [8, 9]); hp(a, []); chip(a, 'ใส่ baud ให้ตรงกับบอร์ดทุกครั้ง'); }],
  [a => { hl(a, [0]); hp(a, ['x5hio']); M.q.push(tx('pc', "b'\\r'", [0], {chip: 'ส่งเป็น bytes ขึ้นต้นด้วย b'})); a.pan(250); },
   a => { hl(a, [1]); M.q.push(tx('pc', "b'admin\\r'", [1], {once: true, chip: "'admin\\r'.encode() แปลงข้อความเป็น bytes"})); },
   a => { hl(a, [2, 3, 4]); M.q.push(tx('bd', "b'login: '", [2, 3, 4], {io: [["b'login: '", 'r'], ['login:', 'n']], chip: 'read() คืน bytes ต้อง .decode() ก่อนแสดง'})); },
   a => { hl(a, [9]); hp(a, ['x5hd1']); diag(a, 1); a.pan(820); fire(clockRun(a, null, null, 'timeout=None บอร์ดไม่ตอบ: รอไม่จบ', true)); },
   a => { hl(a, [10]); fire(clockRun(a, 0, null, 'timeout=0: คืนทันทีเท่าที่มี ได้ b\'\'')); },
   a => { hl(a, [11]); fire(clockRun(a, 2, 1, 'timeout=2: รอได้นานสุด 2 วินาที')); },
   a => { hl(a, [5, 6, 7]); hp(a, ['x5hio']); M.q.push(tx('bd', "b'login: '", [7], {io: [["read_until -> b'login: '", 'r']], chip: 'read_until อ่านจนเจอคำนั้น คำที่เจออยู่ท้ายผล'})); a.pan(250); },
   a => { hl(a, [9, 10, 11]); hp(a, []); chip(a, 'ใส่ timeout ทุกครั้ง', 'may'); }],
  [a => { hl(a, [0, 1]); hp(a, ['x5hd2']); bufShow(a, '', 'login:'); chip(a, 'โปรแกรมทำแบบคน: รอคำ แล้วค่อยพิมพ์'); a.pan(820); },
   a => { hl(a, [2, 3]); fire(clockRun(a, 60, 22, 'end = เวลาตอนนี้ + 60 วินาที', false, 60)); },
   a => { hl(a, [4, 5]); fire(stream(a, BOOT, 'login:')); },
   a => { hl(a, [6, 7]); chip(a, 'เจอ login: ใน buf แล้ว คืนข้อความออกไป'); },
   a => { hl(a, [8, 9]); fire(failDemo(a)); },
   a => { hl(a, []); bufShow(a, BOOT, '#'); hp(a, ['x5hd2']); chip(a, 'รอแค่ # ตัวเดียว ไปเจอกลาง Linux version #1', 'bad'); },
   a => { hl(a, [11]); hp(a, []); bufShow(a, BOOT, 'login:'); chip(a, 'ทุกการรอมีเวลาจำกัด ไม่เจอให้ fail พร้อมข้อความล่าสุด'); }],
  [a => { hl(a, [0]); hp(a, []); chatShow(a, {steps: [], fail: null}); chip(a, 'อ่านรหัสจากภายนอก ไม่เขียนในโค้ด'); a.pan(250); },
   a => { hl(a, [2, 3, 4]); hp(a, ['x5hd3']); chatTo(a, 1); M.q.push(tx('pc', "b'\\r'", [4], {once: true})); a.pan(820); },
   a => { hl(a, [5, 6]); chatTo(a, 3); M.q.push(tx('bd', 'switch login: ', [5], {once: true, io: [['switch login:', 'r']]}), tx('pc', "b'admin\\r'", [6], {once: true})); },
   a => { hl(a, [7, 8]); chatTo(a, 5); M.q.push(tx('bd', 'Password: ', [7], {once: true, io: [['Password:', 'r']]}), tx('pc', "b'******\\r'", [8], {once: true})); },
   a => { hl(a, [9, 10]); chatTo(a, 7); M.q.push(tx('bd', '# ', [9], {once: true, io: [['# ', 'r']]}), tx('pc', "b'cat /etc/os-release\\r'", [10])); },
   a => { hl(a, [11]); M.q.push(tx('bd', 'NAME="Debian GNU/Linux" ...# ', [11], {io: [['NAME="Debian GNU/Linux"   (ตัวอย่าง)', 'r'], ['# ', 'r']], chip: 'ได้ผลลัพธ์พร้อม prompt ถัดไป'})); },
   a => { hp(a, ['x5hd3']); chatShow(a, convo({endc: '\\n'})); chip(a, 'บางบอร์ดรับ \\n แทน \\r ดูจากที่พี่ใช้กับบอร์ดจริง', 'may'); },
   a => { hl(a, [0, 5, 7, 9]); hp(a, []); chatShow(a, convo({endc: '\\r'})); chip(a, 'รอ prompt ก่อนพิมพ์ ทุกการรอมีเวลาจำกัด'); }]];
function diagPart(api, which) { diag(api, 0); ['wire', 'baud', 'rate'].forEach(w => { const g = api.q('#x5p-' + w); if (g) g.classList.toggle('on', w === which); }); }
async function clockRun(api, T, at, label, never, scale = 5) {
  const b = api.q('#x5tbar'), m = api.q('#x5tat'), l = api.q('#x5tlab'), sc = api.q('#x5tsc'); if (!b) return;
  l.textContent = label; sc.textContent = scale + ' s';
  const W = 420, end = T == null ? scale : Math.min(T, scale);
  m.setAttribute('cx', at == null ? -20 : 540 + at / scale * W);
  await api.tween(never ? 3600 : 2200, (e, k) => { b.setAttribute('width', (W * (never ? k : (end / scale) * k)).toFixed(1)); b.setAttribute('class', 'x5-tbar' + (never && k > .5 ? ' bad' : '')); frame(api, 16); });
}
async function stream(api, text, token) {
  const parts = text.split('\r\n');
  let acc = '';
  for (let j = 0; j < parts.length; j++) {
    const p = parts[j] + (j < parts.length - 1 ? '\r\n' : '');
    pill(api, 'x5rp', parts[j], 'r');
    await travel(api, 'x5rp', P_RECV, 700);
    acc += p; bufShow(api, acc, acc.includes(token) ? token : ''); ioPush(api, parts[j], 'r');
  }
}
async function failDemo(api) {
  B.on = false; bufShow(api, 'U-Boot 2023.04\r\nStarting kernel ...', 'login:');
  await clockRun(api, 3, null, 'บอร์ดเงียบไป ไม่เจอ login: จนครบเวลา', false, 3);
  ioPush(api, "TimeoutError: ไม่เจอ b'login:' ล่าสุด: b'...Starting kernel ...'", 'e');
  chip(api, 'fail พร้อมข้อความล่าสุด รู้ว่าบอร์ดค้างหลัง Starting kernel', 'bad');
  B.on = true;
}
async function chatTo(api, n) {
  const c = convo({endc: '\\r'}); chatShow(api, {steps: c.steps.slice(0, n), fail: null});
}

/* ================= lab ================= */
const LO = {baud: [9600, 115200], tmo: ['None', '0.2'], wait: [5, 60], tok: ['#', '# '], endc: ['\\r', '\\n']};
let LB = {baud: 9600, tmo: 'None', wait: 5, tok: '#', endc: '\\n', res: null, busy: false};
function labCard(api) {
  const row = (k, lab, fmt = x => x) => `<div class="x5-lrow"><span>${lab}</span>${LO[k].map(v => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(LB[k]) === String(v)}">${E(fmt(v))}</button>`).join('')}</div>`;
  api.cardA('ตั้งค่าโปรแกรม login แล้วรัน', 'บอร์ดสุ่มทุกรอบ', `<div class="x5-lab">${row('baud', 'baud', v => v === 9600 ? 'ไม่ใส่ (9600)' : v)}${row('tmo', 'timeout', v => 'timeout=' + v)}${row('wait', "รอ login: กี่วินาที", v => v + ' s')}${row('tok', 'รอ prompt', v => `b'${v}'`)}${row('endc', 'ขึ้นบรรทัด', v => v)}</div>
   <p class="defnote">กดปุ่ม <b>รันโปรแกรม</b> ด้านบน บอร์ดจะบูตช้าเร็วไม่เท่ากัน และบางรอบไม่บูตเลย (ตัวอย่าง)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b || LB.busy) return; const k = b.dataset.k, v = b.dataset.v; LB[k] = k === 'baud' || k === 'wait' ? +v : v; labCard(api); labCode(api); };
}
function labCode(api) {
  codeSet(api, ["pw = os.environ['DUT_PASSWORD']", `with serial.Serial(port${LB.baud === 9600 ? '' : ', 115200'}${LB.tmo === 'None' ? '' : ', timeout=0.2'}) as ser:`, '    ser.reset_input_buffer()', `    ser.write(b'${LB.endc}')`, `    wait_for(ser, b'login:', ${LB.wait})`, `    ser.write(b'admin${LB.endc}')`, "    wait_for(ser, b'Password:', 5)", `    ser.write(pw.encode() + b'${LB.endc}')`, `    wait_for(ser, b'${LB.tok}', 10)`, `    ser.write(b'cat /etc/os-release${LB.endc}')`, `    out = wait_for(ser, b'${LB.tok}', 10)`], 'PC: my_login.py');
}
async function labRun(api) {
  if (LB.busy) return; LB.busy = true;
  try {
    const sc = {boot: [8, 25, 45][Math.floor(Math.random() * 3)], dead: Math.random() < .25};
    const issues = [], good = [], noTmo = LB.tmo === 'None';
    ioSet(api, []); B.on = true; hp(api, []);
    chip(api, sc.dead ? 'รอบนี้บอร์ดค้างตอนบูต (ตัวอย่าง)' : `รอบนี้บอร์ดบูตเสร็จใน ${sc.boot} วินาที (ตัวอย่าง)`, sc.dead ? 'may' : '');
    await xmit(api, tx('pc', `b'${LB.endc}'`, [3]), true);
    if (LB.baud !== 115200) {
      await xmit(api, tx('bd', GAR, [4], {bad: true, io: [[GAR, 'e']]}), true);
      if (noTmo) { issues.push('baud ไม่ตรง ได้ตัวอักษรมั่ว ไม่มีวันเจอ login: และเมื่อบอร์ดหยุดพิมพ์ read() ที่ไม่มี timeout จะรอไบต์ถัดไปไม่จบ wait_for จึงไม่ได้กลับไปเช็กเวลาอีกเลย'); }
      else issues.push(`baud ไม่ตรง ได้ตัวอักษรมั่ว wait_for หมดเวลา ${LB.wait} วินาที แล้วแจ้ง TimeoutError พร้อมข้อความมั่ว ๆ ล่าสุด`);
      ioPush(api, noTmo ? '(โปรแกรมยังรออยู่)' : "TimeoutError: ไม่เจอ b'login:' ล่าสุด: b'ÿ¿â€...'", 'e');
      return done();
    }
    await stream(api, 'U-Boot 2023.04\r\nStarting kernel ...', 'login:');
    if (sc.dead) {
      B.on = false;
      await clockRun(api, noTmo ? null : LB.wait, null, noTmo ? 'บอร์ดเงียบ read() ไม่มี timeout รอไม่จบ' : `ไม่เจอ login: ภายใน ${LB.wait} วินาที`, noTmo, Math.max(LB.wait, 5));
      if (noTmo) { ioPush(api, '(สถานีค้าง ไม่มีผลออกมา)', 'e'); issues.push('บอร์ดไม่บูตและไม่ได้ตั้ง timeout โปรแกรมค้างทั้งสถานี'); }
      else { ioPush(api, "TimeoutError: ไม่เจอ b'login:' ล่าสุด: b'...Starting kernel ...'", 'e'); good.push('บอร์ดไม่บูต แต่โปรแกรม fail พร้อมข้อความล่าสุด จึงรู้ว่าค้างหลัง Starting kernel'); }
      B.on = true; return done();
    }
    if (LB.wait < sc.boot) {
      await clockRun(api, LB.wait, null, `รอ login: แค่ ${LB.wait} วินาที แต่บอร์ดใช้ ${sc.boot} วินาที`, false, Math.max(LB.wait, 5));
      ioPush(api, "TimeoutError: ไม่เจอ b'login:' ล่าสุด: b'...Starting kernel ...'", 'e');
      issues.push(`ให้เวลาบูตน้อยไป บอร์ดรอบนี้ใช้ ${sc.boot} วินาที ควรใช้เวลาที่พี่กำหนดสำหรับบอร์ดนี้`); return done();
    }
    await xmit(api, tx('bd', 'Linux version 5.10 #1 SMP', [4], {io: [['Linux version 5.10 #1 SMP', 'r']]}), true);
    await xmit(api, tx('bd', 'switch login: ', [4], {io: [['switch login:', 'r']]}), true);
    await xmit(api, tx('pc', `b'admin${LB.endc}'`, [5]), true);
    if (LB.endc !== '\\r') {
      await clockRun(api, 5, null, 'ไม่เจอ Password: ภายใน 5 วินาที', false, 5);
      ioPush(api, "TimeoutError: ไม่เจอ b'Password:' ล่าสุด: b'switch login: admin\\n'", 'e');
      issues.push('บอร์ดตัวอย่างนี้รอ \\r แต่ส่ง \\n จึงไม่ไปต่อ ข้อความล่าสุดบอกว่าติดที่หลังพิมพ์ชื่อผู้ใช้'); return done();
    }
    await xmit(api, tx('bd', 'Password: ', [6], {io: [['Password:', 'r']]}), true);
    await xmit(api, tx('pc', "b'******\\r'", [7]), true);
    await xmit(api, tx('bd', '# ', [8], {io: [['# ', 'r']]}), true);
    await xmit(api, tx('pc', "b'cat /etc/os-release\\r'", [9]), true);
    if (LB.tok === '#') {
      await xmit(api, tx('bd', 'cat /etc/os-release', [10], {io: [['cat /etc/os-release', 'r']]}), true);
      issues.push("รอแค่ b'#' ไปเจอ # ของ prompt เก่าที่ยังค้างใน buf หรือ # กลางข้อความ out จึงได้ไม่ครบ ควรรอ b'# '");
      ioPush(api, 'out ได้ไม่ครบ (คืนค่าเร็วเกินไป)', 'e'); return done();
    }
    await xmit(api, tx('bd', 'NAME="Debian GNU/Linux" ...# ', [10], {io: [['NAME="Debian GNU/Linux"   (ตัวอย่าง)', 'r'], ['# ', 'r']]}), true);
    good.push('login ผ่าน ได้ผลลัพธ์ครบพร้อม prompt ถัดไป');
    if (noTmo) issues.push('รอบนี้ผ่าน แต่ไม่ได้ตั้ง timeout ถ้าบอร์ดไม่บูต โปรแกรมจะค้างทั้งสถานี');
    return done();
    function done() { LB.res = {sc, issues, good}; api.side(labSide(api)); }
  } finally { LB.busy = false; }
}
function labSide(api) {
  const r = LB.res, rules = '<div class="blk"><h4 style="margin:0 0 8px">กติกาจากหน้า 05</h4><ul class="x5-ck"><li>ตั้ง baud ให้ตรงกับบอร์ด</li><li>ใส่ timeout ทุกครั้ง</li><li>รอให้เจอ prompt ก่อนพิมพ์</li><li>fail พร้อมข้อความล่าสุดเมื่อหมดเวลา</li></ul></div>';
  if (!r) return rules + '<div class="blk"><p class="result">ตั้งค่าในการ์ด แล้วกดรันโปรแกรม ลองหลายรอบเพราะบอร์ดสุ่มทุกครั้ง</p></div>';
  return rules + `<div class="blk"><p class="result">บอร์ดรอบนี้: <b>${r.sc.dead ? 'ค้างตอนบูต' : 'บูตเสร็จใน ' + r.sc.boot + ' วินาที'}</b></p><ul class="x5-ck">${r.good.map(t => `<li>${api.res('ดี', 'ok')} ${E(t)}</li>`).join('')}${r.issues.map(t => `<li>${api.res('แก้', 'bad')} ${E(t)}</li>`).join('')}</ul></div>`;
}

/* ================= drawing ================= */
function benchSVG() {
  let s = '';
  // board seen from above
  const {x, y, w, h} = BD;
  s += `<rect class="x5-pcbs" x="${x + 6}" y="${y + 6}" width="${w}" height="${h}" rx="8"/><rect class="x5-pcb" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  for (const [hx, hy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) s += `<circle class="x5-hole" cx="${hx}" cy="${hy}" r="6"/>`;
  s += `<path class="x5-trace" d="${dpath(TR_RX)}"/><path class="x5-trace" d="${dpath(TR_TX)}"/>`;
  s += `<rect class="x5-chip" x="${CPU.x}" y="${CPU.y}" width="${CPU.w}" height="${CPU.h}" rx="4"/><circle class="x5-pin1" cx="${CPU.x + 12}" cy="${CPU.y + 12}" r="3.5"/><text class="x5-chipt" x="${CPU.x + CPU.w / 2}" y="${CPU.y + 58}" text-anchor="middle">CPU</text>`;
  for (let k = 0; k < 2; k++) s += `<rect class="x5-chip" x="${CPU.x + 128}" y="${CPU.y + 4 + k * 54}" width="58" height="40" rx="3"/><text class="x5-chipt2" x="${CPU.x + 157}" y="${CPU.y + 29 + k * 54}" text-anchor="middle">RAM</text>`;
  s += `<rect class="x5-chip" x="${CPU.x + 6}" y="${CPU.y + 126}" width="54" height="30" rx="3"/><text class="x5-chipt2" x="${CPU.x + 33}" y="${CPU.y + 146}" text-anchor="middle">FLASH</text>`;
  for (let k = 0; k < 6; k++) s += `<rect class="x5-mlcc" x="${CPU.x + 80 + k * 14}" y="${CPU.y + 138}" width="8" height="14" rx="1"/>`;
  // header J1
  s += `<rect class="x5-hdr" x="${HD.x - 12}" y="${HD.gnd - 13}" width="24" height="74" rx="2"/>`;
  for (const [n, yy] of [['GND', HD.gnd], ['TX', HD.tx], ['RX', HD.rx]]) s += `<rect class="x5-pin" x="${HD.x - 4}" y="${yy - 4}" width="8" height="8"/><text class="x5-silk" x="${HD.x + 18}" y="${yy + 4}">${n}</text>`;
  s += `<text class="x5-silk" x="${HD.x - 10}" y="${HD.gnd - 20}">J1 CONSOLE</text>`;
  s += `<circle class="x5-sys" id="x5sys" cx="${x + w - 40}" cy="${y + 40}" r="6"/><text class="x5-silk" x="${x + w - 52}" y="${y + 44}" text-anchor="end">SYS</text>`;
  s += `<text class="x5-silk" x="${x + 30}" y="${y + h - 22}">บอร์ด (ตัวอย่าง)</text>`;
  s += `<rect class="x5-hl" id="x5hhd" x="${HD.x - 18}" y="${HD.gnd - 34}" width="72" height="98" rx="6"/>`;
  // USB cable and dongle
  s += `<path class="x5-usb" d="${dpath(USBC)}"/><rect class="x5-plug" x="500" y="311" width="16" height="14" rx="2"/>`;
  s += `<rect class="x5-dg" x="${DG.x}" y="${DG.y}" width="${DG.w}" height="${DG.h}" rx="6"/><text class="x5-dgt" x="${DG.x + DG.w / 2}" y="${DG.y + 19}" text-anchor="middle">USB-UART</text><circle class="x5-act" id="x5act" cx="${DG.x + DG.w - 8}" cy="${DG.y + 7}" r="3"/>`;
  s += `<text class="x5-dev" x="${DG.x}" y="${DG.y + 48}">/dev/ttyUSB0</text><text class="x5-dev2" x="${DG.x}" y="${DG.y + 64}">(Windows: COM3)</text>`;
  s += `<rect class="x5-hl" id="x5hdg" x="${DG.x - 6}" y="${DG.y - 6}" width="${DG.w + 12}" height="${DG.h + 12}" rx="8"/>`;
  // three wires: crossed TX/RX
  s += `<path class="x5-w gnd" d="${dpath(W_GND)}"/><path class="x5-w txo" d="${dpath(W_TXO)}"/><path class="x5-w rxy" d="${dpath(W_RXY)}"/>`;
  s += `<text class="x5-wl" x="636" y="300">GND</text><text class="x5-wl o" x="540" y="404">ส้ม: PC ส่ง</text><text class="x5-wl y" x="540" y="424">เหลือง: บอร์ดส่ง</text>`;
  s += `<path class="x5-hl" id="x5hwire" d="M626,296 L710,296 L710,${HD.rx + 12} L626,${HD.rx + 12} Z"/>`;
  return s;
}

/* ================= lesson ================= */
TDX.add({
  id: 'b2-5',
  title: 'คุยกับบอร์ดผ่าน serial และ console',
  sub: 'บอร์ดพิมพ์ข้อความออกพอร์ต console ตั้งแต่บูต โปรแกรมอ่านจนเจอ prompt แล้วพิมพ์คำสั่งแทนคน **ทุกการรอต้องมีเวลาจำกัด**',
  cap: 'สาย USB-UART และบอร์ดเป็นภาพจำลอง ชื่อพอร์ต ข้อความบูต ชื่อผู้ใช้ และเวลาบูตเป็นตัวอย่าง คำว่า login: และ # ต่างกันตามบอร์ด ให้ดูจากที่พี่ใช้กับบอร์ดจริง',
  alt: 'หน้าต่างโค้ด Python ต่อสาย USB ไปตัวแปลง USB-UART แล้วต่อสามเส้นไปหัว J1 CONSOLE บนบอร์ด เส้น TX กับ RX ไขว้กัน ข้อความจากบอร์ดวิ่งกลับมาที่หน้าต่างผลลัพธ์',
  view: [1040, 610],
  css: `
#scene .x5-pan{fill:#1d2328;stroke:#0d1013}#scene .x5-ttl{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .x5-code{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x5-ln{font:500 12px var(--mono);fill:#5f6b76!important}
#scene .x5-cm{fill:#9fe3b5}#scene .x5-str{fill:#f4c64e}#scene .x5-kw{fill:#8fb8ff}
#scene .x5-hlbar{fill:#f4c64e;fill-opacity:.2;stroke:#f4c64e;stroke-opacity:.7;stroke-width:1.2}
#scene .x5-io{font:500 14px var(--mono);fill:#d7dde2!important;white-space:pre}
#scene .x5-io.s{fill:#f4c64e!important}#scene .x5-io.r{fill:#9fe3b5!important}#scene .x5-io.n{fill:#8d99a6!important}#scene .x5-io.e{fill:#ff8a8a!important}
#scene .x5-cur{fill:#e8ecef}
#scene .x5-pcb{fill:#1f6b3a;stroke:#124a26;stroke-width:1.4}#scene .x5-pcbs{fill:#0e3a1f;opacity:.35}#scene .x5-hole{fill:#d9c27a;stroke:#8a6a10}
#scene .x5-trace{fill:none;stroke:#d9b44a;stroke-width:2;opacity:.85}
#scene .x5-chip{fill:#202124;stroke:#000}#scene .x5-pin1{fill:#d9d9d9}#scene .x5-chipt{font:700 16px var(--mono);fill:#e8e8e8!important}#scene .x5-chipt2{font:700 11px var(--mono);fill:#d0d0d0!important}
#scene .x5-mlcc{fill:#b08458;stroke:#6b4d2e}
#scene .x5-hdr{fill:#111;stroke:#000}#scene .x5-pin{fill:#e8d27a;stroke:#8a6a10}
#scene .x5-silk{font:700 12px var(--mono);fill:#f2f2f2!important}
#scene .x5-sys{fill:#2f4a37}#scene .x5-sys.on{fill:#5fe08f}
#scene .x5-usb{fill:none;stroke:#2b2f36;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}#scene .x5-plug{fill:#8a929c;stroke:#3a3f45}
#scene .x5-dg{fill:#1b1c1f;stroke:#000}#scene .x5-dgt{font:700 11.5px var(--mono);fill:#e8ecef!important}
#scene .x5-act{fill:#3a2a12}#scene .x5-act.on{fill:#ffb02e}
#scene .x5-dev{font:600 13px var(--mono);fill:var(--g)}#scene .x5-dev2{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x5-w{fill:none;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}#scene .x5-w.gnd{stroke:#1a1a1a}#scene .x5-w.txo{stroke:#ef7d22}#scene .x5-w.rxy{stroke:#e6c229}
#scene .x5-wl{font:600 11.5px var(--mono);fill:var(--ink2)}#scene .x5-wl.o{fill:#c45f0e}#scene .x5-wl.y{fill:#9a7d00}
#scene .x5-pk rect{stroke-width:1.6}#scene .x5-pk text{font:600 13px var(--mono);white-space:pre}
#scene .x5-pk.s rect{fill:#ffe9d2;stroke:#ef7d22}#scene .x5-pk.s text{fill:#6b3300!important}
#scene .x5-pk.r rect{fill:#fff7cf;stroke:#c9a400}#scene .x5-pk.r text{fill:#5a4700!important}
#scene .x5-pk.g rect{fill:#fde6e6;stroke:#d23a3a}#scene .x5-pk.g text{fill:#a11!important}
#scene .x5-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x5-hl.on{opacity:1}
#scene .x5-dpan{fill:var(--soft);stroke:var(--line)}
#scene .x5-dt{font:600 12.5px var(--sans);fill:var(--ink2)}#scene .x5-dtb{font:600 13.5px var(--sans);fill:var(--ink)}
#scene .x5-part{opacity:.35;transition:opacity .3s}#scene .x5-part.on{opacity:1}
#scene .x5-box{fill:var(--pan);stroke:var(--line);stroke-width:1.6}
#scene .x5-mono{font:600 13px var(--mono);fill:var(--ink)}
#scene .x5-tbg{fill:var(--pan);stroke:var(--line)}#scene .x5-tbar{fill:var(--blue);opacity:.75}#scene .x5-tbar.bad{fill:var(--r)}
#scene #x5tat{fill:var(--y);stroke:#7a5200}
#scene .x5-buf{fill:#1d2328}#scene .x5-buft{font:500 14px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene #x5bm{fill:#f4c64e;opacity:.45}
#scene .x5-cm rect{stroke-width:1.4}#scene .x5-cm text{font:600 12.5px var(--mono);white-space:pre}
#scene .x5-cm.pc rect{fill:#ffe9d2;stroke:#ef7d22}#scene .x5-cm.pc text{fill:#6b3300}
#scene .x5-cm.bd rect{fill:#fff7cf;stroke:#c9a400}#scene .x5-cm.bd text{fill:#5a4700}
#scene .x5-fail{font:600 13px var(--sans);fill:var(--r)}
#scene .nm{font:600 13.5px var(--sans)}
.x5-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px 4px;font:500 14px var(--mono)}
.x5-row input{width:120px;height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.x5-buf{margin:4px 16px 10px;padding:10px;background:#1d2328;color:#e8ecef;font:500 13.5px var(--mono);white-space:pre-wrap;word-break:break-all}
.x5-buf mark{background:#f4c64e;color:#1d2328}
.x5-bad{color:var(--r)}
.x5-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.x5-lab{display:grid;gap:8px;padding:12px 16px 4px}
.x5-lrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.x5-lrow span{min-width:120px;font-size:13.5px;color:var(--ink2)}
.x5-lrow button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:38px;font:500 13.5px var(--mono)}
.x5-lrow button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}
.defs button code{font-size:12.5px;background:none}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  draw(api) {
    let s = '';
    s += `<rect class="x5-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 40}" rx="6"/><text class="x5-ttl" id="x5ctitle" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect class="x5-hlbar" id="x5hlbar" x="${CP.x + 4}" y="0" width="${CP.w - 8}" height="${CP.lh}" style="opacity:0"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x5-ln" id="x5n${i}" x="${CP.x + 26}" y="${CP.y + 34 + i * CP.lh}" text-anchor="end"></text><text class="x5-code" id="x5c${i}" x="${CP.x + 34}" y="${CP.y + 34 + i * CP.lh}"></text>`;
    s += `<rect class="x5-pan" x="${IO.x}" y="${IO.y}" width="${IO.w}" height="${IO.n * IO.lh + 36}" rx="6"/><text class="x5-ttl" x="${IO.x + 12}" y="${IO.y + 18}">สิ่งที่โปรแกรมได้รับ และผลที่พิมพ์</text>`;
    for (let i = 0; i < IO.n; i++) s += `<text class="x5-io" id="x5o${i}" x="${IO.x + 12}" y="${IO.y + 40 + i * IO.lh}"></text>`;
    s += `<rect class="x5-cur" id="x5cur" x="${IO.x + 12}" y="${IO.y + 27}" width="8" height="16"/><rect class="x5-hl" id="x5hio" x="${IO.x - 3}" y="${IO.y - 3}" width="${IO.w + 6}" height="${IO.n * IO.lh + 42}" rx="8"/>`;
    s += benchSVG();
    /* diagrams */
    s += `<rect class="x5-dpan" x="516" y="10" width="514" height="222" rx="6"/>`;
    // d0: wiring / baud / rate
    let d = `<g class="x5-part" id="x5p-wire"><text class="x5-dtb" x="530" y="34">ต่อสาย</text>
      <rect class="x5-box" x="530" y="44" width="70" height="80" rx="6"/><text class="x5-mono" x="565" y="64" text-anchor="middle">PC</text><text class="x5-mono" x="548" y="86">TX</text><text class="x5-mono" x="548" y="104">RX</text><text class="x5-mono" x="542" y="120">GND</text>
      <rect class="x5-box" x="700" y="44" width="70" height="80" rx="6"/><text class="x5-mono" x="735" y="64" text-anchor="middle">บอร์ด</text><text class="x5-mono" x="716" y="86">RX</text><text class="x5-mono" x="716" y="104">TX</text><text class="x5-mono" x="712" y="120">GND</text>
      <line class="x5-w txo" x1="600" y1="82" x2="700" y2="82"/><line class="x5-w rxy" x1="700" y1="100" x2="600" y2="100"/><line class="x5-w gnd" x1="600" y1="116" x2="700" y2="116"/></g>`;
    d += `<g class="x5-part" id="x5p-baud"><text class="x5-dtb" x="790" y="34">baud ต้องเท่ากัน</text><rect class="x5-buf" x="790" y="44" width="226" height="34" rx="4"/><text class="x5-buft" x="800" y="66">switch login:</text><text class="x5-dt" x="800" y="94">115200 ทั้งสองฝั่ง อ่านออก</text>
      <rect class="x5-buf" x="790" y="102" width="226" height="34" rx="4"/><text class="x5-buft" x="800" y="124" style="fill:#ffb3b3!important">${E(GAR)}</text><text class="x5-dt" x="800" y="152">9600 กับ 115200 อ่านไม่ออก</text></g>`;
    d += `<g class="x5-part" id="x5p-rate"><text class="x5-dtb" x="530" y="168">8N1 = 8 บิต ไม่มี parity stop 1 บิต รวม 10 บิตต่อไบต์</text><text class="x5-dt" x="530" y="192">115200 บิตต่อวินาที หาร 10 = ราว 11,520 ไบต์ต่อวินาที</text><text class="x5-dt" x="530" y="214">pyserial ตั้ง 8N1 ไว้แล้ว แต่ baud เริ่มที่ 9600 ต้องใส่เองทุกครั้ง</text></g>`;
    d += `<rect class="x5-hl" id="x5hd0" x="522" y="150" width="502" height="76" rx="8"/>`;
    s += `<g id="x5d0">${d}</g>`;
    // d1/d2 share the clock; d1 = timeout lanes
    const clock = `<rect class="x5-tbg" x="540" y="182" width="420" height="16" rx="4"/><rect class="x5-tbar" id="x5tbar" x="540" y="182" width="0" height="16" rx="4"/><circle id="x5tat" cx="-20" cy="190" r="7"/><text class="x5-dt" id="x5tsc" x="966" y="195">5 s</text><text class="x5-dt" id="x5tlab" x="540" y="220"></text><text class="x5-dt" x="540" y="176">เวลา (จุดเหลือง = บอร์ดตอบ)</text>`;
    d = `<text class="x5-dtb" x="530" y="34">timeout สามแบบของ pyserial</text>`;
    [['timeout=None', 'รอจนได้ครบ ถ้าบอร์ดไม่ตอบ ค้างตลอดไป', 'var(--r)'], ['timeout=0', 'ไม่รอ คืนเท่าที่มีทันที', '#b8860b'], ['timeout=2', 'รอนานสุด 2 วินาที', 'var(--g)']].forEach(([a, b, c], j) => { d += `<text class="x5-mono" x="530" y="${66 + j * 30}" style="fill:${c}">${a}</text><text class="x5-dt" x="660" y="${66 + j * 30}">${b}</text>`; });
    d += `<rect class="x5-hl" id="x5hd1" x="522" y="160" width="502" height="68" rx="8"/>`;
    s += `<g id="x5d1" style="display:none">${d}</g>`;
    // d2 buffer
    d = `<text class="x5-dtb" x="530" y="25">buf ใน wait_for (⏎ = ขึ้นบรรทัดใหม่)</text><rect class="x5-buf" x="530" y="30" width="320" height="80" rx="4"/><rect id="x5bm" x="0" y="0" width="0" height="20" style="opacity:0"/>`;
    for (let r = 0; r < 3; r++) d += `<text class="x5-buft" id="x5bt${r}" x="538" y="${48 + r * 24}"></text>`;
    d += `<text class="x5-dt" x="862" y="48">token in buf</text><text class="x5-dt" x="862" y="70">เจอ = return</text><text class="x5-dt" x="862" y="92">เกินเวลา = raise</text><text class="x5-dt" x="862" y="114">พร้อม buf[-200:]</text>`;
    d += `<rect class="x5-hl" id="x5hd2" x="524" y="28" width="332" height="88" rx="8"/>`;
    s += `<g id="x5d2" style="display:none">${d}</g><g id="x5clk" style="display:none">${clock}</g>`;
    // d3 chat
    d = `<text class="x5-dtb" x="530" y="28">โปรแกรม</text><text class="x5-dtb" x="1016" y="28" text-anchor="end">บอร์ด</text>`;
    for (let j = 0; j < 7; j++) d += `<g class="x5-cm" id="x5cm${j}" style="opacity:0"><rect x="${j % 2 ? 790 : 530}" y="${36 + j * 24}" width="226" height="21" rx="5"/><text x="${j % 2 ? 1008 : 538}" y="${51 + j * 24}" ${j % 2 ? 'text-anchor="end"' : ''}></text></g>`;
    d += `<text class="x5-fail" id="x5cfail" x="530" y="222"></text><rect class="x5-hl" id="x5hd3" x="522" y="16" width="502" height="212" rx="8"/>`;
    s += `<g id="x5d3" style="display:none">${d}</g>`;
    s += `<g class="x5-pk s" id="x5pk" style="opacity:0"><rect height="24" rx="5"/><text x="9" y="17"></text></g><g class="x5-pk r" id="x5rp" style="opacity:0"><rect height="24" rx="5"/><text x="9" y="17"></text></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hp(api, []); M.q = []; M.cur = null; B.on = true;
    codeSet(api, CODES[k], TITLES[k]); ioSet(api, []); diag(api, k);
    if (k === 0) diagPart(api, 'wire');
    if (k === 2) bufShow(api, '', 'login:');
    if (k === 3) chatShow(api, {steps: [], fail: null});
    const tb = api.qa('#x5tbar'); tb.forEach(b => b.setAttribute('width', 0)); api.qa('#x5tlab').forEach(l => { l.textContent = ''; }); api.qa('#x5tat').forEach(m => m.setAttribute('cx', -20));
    api.qa('.x5-pk').forEach(g => { g.style.opacity = 0; });
    frame(api, 0);
    api.cardB('คำสั่งของ pyserial ในหน้านี้', 'จากหน้า 05', '<div class="mes"><table><tbody><tr><td><code>read(n)</code></td><td>อ่านได้ถึง n ไบต์ หมดเวลาก่อนก็คืนเท่าที่ได้</td></tr><tr><td><code>read_until(b"# ")</code></td><td>อ่านจนเจอคำนั้นหรือหมดเวลา คำที่เจออยู่ท้ายผล</td></tr><tr><td><code>in_waiting</code></td><td>จำนวนไบต์ที่รออยู่ในบัฟเฟอร์</td></tr><tr><td><code>reset_input_buffer()</code></td><td>ทิ้งของเก่าในบัฟเฟอร์ก่อนเริ่ม</td></tr></tbody></table></div>');
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    do { await loopStep(api); } while (talking() || M.q.length);
    hl(api, []); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x5hdg', 'x5hhd']); chip(api, 'บอร์ดรอบนี้อาจบูตช้า เร็ว หรือค้าง'); fire(stream(api, 'U-Boot 2023.04\r\nStarting kernel ...', 'login:')); }
      if (i === 1) { hp(api, []); chip(api, 'ตั้งค่าในการ์ด แล้วกดรันโปรแกรม'); }
      if (i === 2) { hp(api, ['x5hio']); chip(api, 'ถ้า fail ให้อ่านข้อความล่าสุดว่าติดตรงไหน', 'may'); }
      if (i === 3) { hp(api, []); chip(api, 'ลองไม่ใส่ timeout แล้วรันจนเจอบอร์ดค้าง', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  steps: [
    {t: 'ต่อสายและเปิดพอร์ตให้ถูก baud',
      say: ['บอร์ดหลายแบบมีพอร์ต console เป็น UART ซึ่งพิมพ์ข้อความออกมาตั้งแต่เริ่มบูต ดูข้อความสีเหลืองที่วิ่งจากบอร์ดผ่านสายมาที่ PC',
        'เราต่อเข้า PC ผ่านตัวแปลง USB-UART โดยต่อ TX ของฝั่งหนึ่งไขว้ไปที่ RX ของอีกฝั่ง และต่อ GND ร่วมกันเสมอ ดูสายสีส้มกับสีเหลืองที่ไขว้กันก่อนเข้าหัว J1 บนบอร์ด',
        'บน Linux พอร์ตจะชื่อ /dev/ttyUSB0 ส่วนบน Windows จะชื่อ COM3 แบบนี้ ดูรายชื่อพอร์ตได้ด้วยคำสั่ง python -m serial.tools.list_ports',
        'pyserial ตั้ง 8N1 ไว้ให้แล้ว แต่ baud เริ่มที่ 9600 ถ้าลืมใส่ baud ขณะที่บอร์ดใช้ 115200 ข้อความที่ได้จะเป็นตัวอักษรมั่ว ดูข้อความสีแดงที่วิ่งกลับมาอ่านไม่ออก',
        'พอใส่ 115200 ให้ตรงกับบอร์ด ข้อความก็อ่านออก ดูคำว่า switch login ที่ขึ้นในหน้าต่างด้านล่าง',
        'แบบ 8N1 ส่ง 10 บิตต่อหนึ่งไบต์ ที่ 115200 จึงได้ราว 11,520 ไบต์ต่อวินาที ตัวเลขนี้ช่วยประมาณว่า log ยาวแค่ไหนใช้เวลากี่วินาที',
        'ถ้าเปิด PuTTY หรือ minicom ค้างไว้ที่พอร์ตเดียวกัน โปรแกรมจะเปิดพอร์ตซ้ำไม่ได้ ต้องปิดโปรแกรมนั้นก่อน',
        'จำไว้ว่าต้องใส่ baud ให้ตรงกับบอร์ดทุกครั้ง เพราะค่าเริ่มต้นของ pyserial คือ 9600'],
      p: 'ต่อ **TX ไขว้ไป RX และต่อ GND ร่วมกัน** พอร์ตบน Linux ชื่อ `/dev/ttyUSB0` บน Windows ชื่อ `COM3` แบบนี้ pyserial ตั้ง 8N1 ไว้แล้ว แต่ baud เริ่มที่ **9600** ต้องใส่ให้ตรงกับบอร์ดเอง',
      photos: [{f: 'uart_cable.jpg', t: 'สาย USB-UART ปลายหัวเสียบ 6 ขา ต้องเช็กว่าเส้นไหนเป็น GND TX และ RX ก่อนต่อเข้าหัว console ของบอร์ด'}],
      kv: [['พอร์ต', '`/dev/ttyUSB0` (Linux) `COM3` (Windows)'], ['ดูรายชื่อ', '`python -m serial.tools.list_ports`'], ['115200 8N1', '10 บิตต่อไบต์ ราว 11,520 ไบต์ต่อวินาที'], ['ค่าเริ่มต้น', 'pyserial ตั้ง 8N1 แต่ baud = 9600']],
      mis: ['ต่อ TX เข้า TX หรือลืม GND หน้าจอเงียบ ไม่มีอะไรขึ้นเลย', 'baud ไม่ตรง ได้ตัวอักษรมั่ว ใช้ค่าที่บอร์ดตั้งไว้จริง', 'เปิด PuTTY หรือ minicom ค้างไว้ โปรแกรมเปิดพอร์ตซ้ำไม่ได้'],
      q: {q: 'เปิด `serial.Serial(\'/dev/ttyUSB0\')` โดยไม่ใส่ baud กับบอร์ดที่ใช้ 115200 จะเกิดอะไร', o: ['pyserial หา baud ให้เอง', 'ได้ 9600 จึงอ่านเป็นตัวอักษรมั่ว', 'เปิดพอร์ตไม่ได้'], a: 1, w: 'ค่าเริ่มต้นของ pyserial คือ 9600 ไม่ตรงกับบอร์ดจึงอ่านไม่ออก'}},
    {t: 'bytes และ timeout',
      say: ['สิ่งที่ส่งออกไปทางสายต้องเป็น bytes ไม่ใช่ข้อความ เราจึงเขียน b นำหน้าเครื่องหมายคำพูด ดูก้อนสีส้มที่วิ่งออกไปตามสาย TX',
        'ถ้ามีข้อความธรรมดาอยู่ในตัวแปร ให้ใช้ .encode() แปลงเป็น bytes ก่อนส่ง',
        'ฝั่งรับก็เหมือนกัน read() คืนค่าเป็น bytes ถ้าจะแสดงหรือเอาไปเทียบเป็นข้อความ ต้อง .decode() ก่อน ดูบรรทัดในหน้าต่างด้านล่างที่ขึ้นทั้งแบบ bytes และแบบข้อความ',
        'ถ้าไม่ตั้ง timeout แล้วบอร์ดไม่ตอบ คำสั่งอ่านจะค้างตลอดไป คู่มือ pyserial เตือนเรื่องนี้ไว้ ดูแถบเวลาด้านขวาบนที่เดินไปเรื่อย ๆ จนกลายเป็นสีแดง',
        'ถ้าตั้ง timeout เป็นศูนย์ คำสั่งจะไม่รอเลย และคืนเท่าที่มีอยู่ในตอนนั้นทันที ซึ่งมักเป็นค่าว่าง',
        'ถ้าตั้ง timeout เป็นสองวินาที คำสั่งจะรอได้นานสุดสองวินาที ดูแถบที่หยุดที่สองวินาที โดยจุดสีเหลืองคือเวลาที่บอร์ดตอบมา',
        'นอกจาก read ยังมี read_until ที่อ่านจนเจอคำที่ต้องการ in_waiting ที่บอกจำนวนไบต์ที่รออยู่ และ reset_input_buffer ที่ทิ้งของเก่าก่อนเริ่ม',
        'จำไว้ว่าต้องใส่ timeout ทุกครั้ง ไม่งั้นบอร์ดที่ไม่บูตตัวเดียวจะทำให้ทั้งสถานีค้าง'],
      p: '`read()` คืนค่าเป็น **bytes** ต้อง `.decode()` ก่อนแสดง และส่งด้วย `b\'...\'` หรือ `.encode()` ถ้าไม่ตั้ง timeout แล้วบอร์ดไม่ตอบ `readline()` **ค้างตลอดไป**',
      photos: [{f: 'uart_cable.jpg', t: 'ในหัว USB สีดำมีชิปแปลง USB เป็น UART ข้อมูลที่วิ่งในสายหกเส้นนี้คือไบต์ล้วน ๆ โปรแกรมจึงต้องส่งและรับเป็น bytes'}],
      kv: [['`read(n)`', 'อ่านได้ถึง n ไบต์ หมดเวลาก่อนก็คืนเท่าที่ได้'], ['`read_until(b"# ")`', 'อ่านจนเจอคำนั้น หรือหมดเวลา คำที่เจออยู่ท้ายผล'], ['`in_waiting`', 'จำนวนไบต์ที่รออยู่ในบัฟเฟอร์'], ['`reset_input_buffer()`', 'ทิ้งของเก่าในบัฟเฟอร์ก่อนเริ่ม']],
      mis: ['ไม่ตั้ง timeout โปรแกรมค้างทั้งสถานีเมื่อบอร์ดไม่บูต'],
      q: {q: 'ตั้ง `timeout=None` แล้วสั่ง `ser.read(64)` แต่บอร์ดพิมพ์มาแค่ 7 ไบต์ จะเกิดอะไร', o: ['คืน 7 ไบต์ทันที', 'รอจนได้ครบ 64 ไบต์ จึงค้างอยู่', 'คืนค่าว่าง'], a: 1, w: 'timeout=None คือรอจนได้ครบตามที่ขอ ถ้าไม่ครบก็ไม่คืน'}},
    {t: 'รอให้เจอคำด้วย wait_for',
      say: ['คนที่ใช้ console จะดูจอ แล้วค่อยพิมพ์ตอบเมื่อเห็นคำที่รอ โปรแกรมก็ทำแบบเดียวกัน ฟังก์ชัน wait_for อ่านไปเรื่อย ๆ จนเจอคำที่รอ ซึ่งเราเรียกว่า token',
        'ก่อนเริ่ม มันคำนวณเวลาสิ้นสุดจาก time.monotonic บวกเวลาที่ให้รอ ตัวอย่างนี้ให้รอ login ได้หกสิบวินาที',
        'ในลูป มันอ่านเท่าที่มีอยู่ หรืออ่านทีละหนึ่งไบต์ แล้วต่อท้ายใน buf ดูข้อความบูตที่วิ่งมาทีละบรรทัดและไปต่อกันในกล่อง buf ด้านขวาบน',
        'ทุกครั้งที่อ่าน มันเช็กว่า token อยู่ใน buf หรือยัง พอเจอคำว่า login ก็คืนข้อความทั้งหมดออกไป ดูแถบสีเหลืองที่ทาบคำที่เจอ',
        'ถ้าเลยเวลาแล้วยังไม่เจอ มันจะ raise TimeoutError พร้อมข้อความล่าสุดสองร้อยไบต์ ดูข้อความสีแดงด้านล่างที่บอกว่าบอร์ดเงียบไปหลัง Starting kernel เราจึงรู้ว่าบอร์ดค้างตรงไหน',
        'ระวังการรอ prompt ที่สั้นเกินไป เช่นเครื่องหมาย # ตัวเดียว เพราะอาจไปเจอกลางข้อความ อย่างในบรรทัด Linux version ที่มี #1 แล้วโปรแกรมก็ส่งคำสั่งเร็วเกินไป',
        'จำไว้ว่าทุกการรอต้องมีเวลาจำกัด และเมื่อไม่เจอให้ fail พร้อมข้อความล่าสุดเสมอ'],
      p: 'โปรแกรมทำเหมือนคน คือ **รอคำ** ที่บอร์ดพิมพ์ แล้วค่อยส่งคำตอบ ทุกการรอมีเวลาจำกัด ถ้าไม่เจอให้ fail พร้อมข้อความล่าสุดที่บอร์ดพิมพ์',
      photos: [{f: 'console_cable.jpg', t: 'สวิตช์หลายรุ่นใช้สาย console แบบ RJ45 กับหัว DB9 แทนหัว 6 ขา แต่โปรแกรม wait_for ทำงานเหมือนกันทุกสาย'}],
      kv: [['`time.monotonic()`', 'นาฬิกาที่ใช้คำนวณเวลาสิ้นสุดของการรอ'], ['`token in buf`', 'เจอแล้วคืนข้อความทั้งหมดที่อ่านมา'], ['`TimeoutError`', 'ไม่เจอในเวลาที่กำหนด แนบ `buf[-200:]` ไว้ดูว่าติดตรงไหน'], ['pexpect', 'บน Linux ใช้ `fdpexpect.fdspawn(ser.fileno())` แล้ว `expect([\'# \', pexpect.TIMEOUT])`']],
      mis: ['รอ prompt สั้นเกิน เช่น `#` ตัวเดียว ไปเจอกลางข้อความ เลยส่งคำสั่งเร็วไป'],
      q: {q: 'wait_for หมดเวลาแล้วควรทำอะไร', o: ['คืนค่าว่างแล้วทำต่อ', 'raise error พร้อมข้อความล่าสุดที่บอร์ดพิมพ์', 'รอต่อไปเรื่อย ๆ'], a: 1, w: 'fail พร้อมข้อความล่าสุด ทำให้รู้ว่าบอร์ดติดอยู่ตรงไหน'}},
    {t: 'login แล้วส่งคำสั่ง',
      say: ['ก่อนเริ่ม ให้อ่านรหัสผ่านจากภายนอก เช่นตัวแปรสภาพแวดล้อม DUT_PASSWORD และอย่าเขียนรหัสไว้ในโค้ด เพราะโค้ดจะขึ้น git ไปด้วย',
        'เปิดพอร์ตแล้วทิ้งของเก่าในบัฟเฟอร์ จากนั้นส่ง \\r ซึ่งเหมือนกด Enter หนึ่งครั้ง ให้บอร์ดพิมพ์ prompt ออกมา ดูลำดับการคุยด้านขวาบนที่เริ่มขึ้นทีละบรรทัด',
        'รอให้เจอคำว่า login ภายในหกสิบวินาที แล้วจึงส่งชื่อผู้ใช้ตามด้วย \\r',
        'รอให้เจอคำว่า Password ภายในห้าวินาที แล้วส่งรหัสผ่านที่แปลงเป็น bytes ด้วย encode',
        'รอให้เจอ prompt ที่เป็นเครื่องหมาย # ตามด้วยช่องว่าง แล้วจึงส่งคำสั่ง cat /etc/os-release',
        'สุดท้ายรอ prompt อีกครั้ง ผลที่ได้คือผลลัพธ์ของคำสั่งพร้อม prompt ถัดไป ดูหน้าต่างด้านล่างที่ขึ้นชื่อระบบของบอร์ด',
        'บางบอร์ดรับ \\n แทน \\r และคำว่า login กับ prompt ก็ต่างกันตามบอร์ด ถ้าส่งผิดแบบ บอร์ดจะไม่ไปต่อ แล้ว wait_for จะหมดเวลาที่ Password ให้ดูจากที่พี่ใช้กับบอร์ดจริง',
        'จำไว้ว่าต้องรอให้เจอ prompt ก่อนพิมพ์ทุกครั้ง และทุกการรอต้องมีเวลาจำกัด'],
      p: 'อ่านรหัสจาก `os.environ` แล้วคุยทีละคู่ ส่ง `\\r` รอ `login:` ส่งชื่อ รอ `Password:` ส่งรหัส รอ `# ` แล้วจึงส่งคำสั่ง บางบอร์ดรับ `\\n` แทน `\\r` **ดูจากที่พี่ใช้กับบอร์ดจริง**',
      photos: [{f: 'uart_cable.jpg', t: 'สายเส้นนี้เส้นเดียวพาโปรแกรมเข้าไป login บนบอร์ดได้ตั้งแต่บอร์ดยังไม่มีเครือข่าย'}],
      kv: [['รหัสผ่าน', "`os.environ['DUT_PASSWORD']` ไม่เขียนในโค้ด"], ['ปลุก prompt', "`ser.write(b'\\r')` เหมือนกด Enter"], ['ลำดับ', '`login:` แล้ว `Password:` แล้ว `# `'], ['ขึ้นบรรทัด', 'บางบอร์ดรับ `\\n` แทน `\\r`']],
      mis: ['เขียนรหัสผ่านในโค้ดแล้วขึ้น git **ถามพี่ที่หน้างาน** ว่าเก็บรหัสไว้ที่ไหน', 'คำว่า `login:` และ `# ` ต่างกันตามบอร์ด ลอกจากบอร์ดอื่นมาแล้วรอไม่เจอ'],
      q: {q: 'ส่งชื่อผู้ใช้แล้ว wait_for หมดเวลาที่ `Password:` ข้อความล่าสุดคือ `switch login: admin\\n` ควรสงสัยอะไรก่อน', o: ['รหัสผ่านผิด', 'บอร์ดนี้อาจรอ \\r แต่เราส่ง \\n', 'baud ไม่ตรง'], a: 1, w: 'บอร์ดยังไม่ไปต่อหลังรับชื่อ แปลว่ายังไม่รับว่าเรากด Enter ตัวขึ้นบรรทัดอาจไม่ตรงกับที่บอร์ดรอ'}}],
  lab: {
    name: 'ตั้งค่าแล้วลอง login', run: 'รันโปรแกรม',
    photos: [{f: 'uart_cable.jpg', t: 'ถ้าห้องทดลองนี้ขึ้นตัวอักษรมั่ว ของจริงให้เช็ก baud ก่อน แล้วค่อยเช็กว่าสาย TX RX GND ต่อถูกเส้น'}],
    say: ['ในห้องทดลองนี้ เราตั้งค่าโปรแกรม login เอง แล้วรันกับบอร์ดที่บูตช้าเร็วไม่เท่ากันในแต่ละรอบ และบางรอบค้างไม่บูตเลย',
      'เลือก baud timeout เวลาที่รอ login คำที่ใช้รอ prompt และตัวขึ้นบรรทัด แล้วกดรันโปรแกรม',
      'ถ้า fail ให้อ่านข้อความล่าสุดในหน้าต่างด้านล่าง ว่าบอร์ดติดอยู่ตรงไหน',
      'ลองไม่ใส่ timeout แล้วรันหลายรอบจนเจอบอร์ดค้าง แล้วดูว่าโปรแกรมจบหรือไม่'],
    enter(api) {
      api.chip(null); hp(api, []); M.q = []; M.cur = null; B.on = true;
      LB.res = null; LB.busy = false; labCode(api); ioSet(api, []); diag(api, 1);
      api.qa('#x5tbar').forEach(b => b.setAttribute('width', 0)); api.qa('#x5tlab').forEach(l => { l.textContent = ''; });
      api.cardB('บอร์ดในห้องทดลอง (ตัวอย่าง)', 'สุ่มทุกรอบ', '<div class="mes"><table><tbody><tr><td>baud</td><td>115200 8N1</td></tr><tr><td>บูตเสร็จใน</td><td>8, 25 หรือ 45 วินาที บางรอบค้าง</td></tr><tr><td>ขึ้นบรรทัด</td><td>รับ \\r</td></tr><tr><td>prompt</td><td><code># </code></td></tr></tbody></table></div>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) { await labRun(api); }
  }
});
}
