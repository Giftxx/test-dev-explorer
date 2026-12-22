/* เครื่องมือทดสอบ (เล่ม 4) · หน้า 05 เครื่องยิง traffic คืออะไร
   Facts: TestBench/handbook/summary5/p05_tgen.py (Keysight XGS12 / AresONE-M, VIAVI B3, ixnetwork_restpy, RFC 2544 notes in the page)
   Real computation: frame loss = Tx - Rx and loss %, time to send N frames at 800G 64 B line rate (1,190,476,190 fps),
   total capacity = ports x 800G, port name chassis/card/port, fan-out lanes, both-sides link match
   (speed, FEC, split), the lab's full bench check (ownership, MGMT vs test port, cable to the right switch port). */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const n0 = v => Math.round(v).toLocaleString('en-US');
const FPS800 = 1190476190; // 800G, 64 B frames, from the page

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const CZ0 = i => 5.2 - (i - 1) * .84;               // card i (1..6) bottom z
const PXC = p => .7 + (p - 1) * .95;               // port p (1..4) left x on a card
const PC_ = (c, p) => [PXC(p) + .35, 3, CZ0(c) + .37]; // centre of a tester port
const SX = i => 7.5 + i * 1.18;                    // switch cage i left x
const SC = i => [SX(i) + .45, -2, .6];
const SWN = ['Eth0', 'Eth8', 'Eth16', 'Eth24', 'Eth32', 'Eth40', 'Eth48', 'Eth56'];
const cableA = (c = 2, p = 1, s = 0) => { const a = PC_(c, p), b = SC(s); return [a, [a[0], 3.6, a[2] - .1], [a[0] + .2, 4.2, .2], [6, 4.2, .2], [b[0] - .2, -1.2, .2], [b[0], -1.6, .55], b]; };
const cableB = (c = 2, p = 2, s = 1) => { const a = PC_(c, p), b = SC(s); return [b, [b[0], -1.6, .55], [b[0] - .3, -.9, .2], [6.4, 4.7, .2], [a[0] + .2, 4.7, .2], [a[0], 3.6, a[2] - .1], a]; };
const MG = [[-4.4, 5.3, .7], [-1, 5.3, .05], [.6, 4, .05], [.6, 3, .27]];
const PX = 10, PY = 8, PW = 450, PH = 150, GX = 470, GW = 560;
const pnl = (api, id, x, w, title, body) => { api.q('#' + id).innerHTML = `<rect class="pbg" x="${x}" y="${PY}" width="${w}" height="${PH}" rx="8"/><text class="pt" x="${x + 14}" y="${PY + 22}">${E(title)}</text>${body}`; };
const ptx = (x, y, s, c = '', a = 'start') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${E(s)}</text>`;

/* ---------- state ---------- */
let S;
const reset = () => { S = {tx: 0, rx: 0, target: 1000000, lose: 2, form: 'chassis', sel: [2, 1], link: true, own: 'me', fan: 0}; };
reset();
const IP = '10.36.74.26';
function pnlStats(api, note) {
  const loss = S.tx - S.rx, done = S.tx >= S.target;
  let b = ptx(PX + 14, PY + 44, 'พอร์ต', 'ph') + ptx(PX + 230, PY + 44, 'เฟรม', 'ph', 'end') + ptx(PX + 330, PY + 44, 'สถานะ', 'ph');
  b += ptx(PX + 14, PY + 66, `Tx ${IP}/2/1`, 'pk') + ptx(PX + 230, PY + 66, n0(S.tx), 'pv', 'end') + ptx(PX + 330, PY + 66, S.link ? 'link up' : 'link down', S.link ? 'pv ok' : 'pv bad');
  b += ptx(PX + 14, PY + 88, `Rx ${IP}/2/2`, 'pk') + ptx(PX + 230, PY + 88, n0(S.rx), 'pv', 'end') + ptx(PX + 330, PY + 88, S.link ? 'link up' : 'link down', S.link ? 'pv ok' : 'pv bad');
  b += `<line class="sep" x1="${PX + 14}" x2="${PX + PW - 14}" y1="${PY + 98}" y2="${PY + 98}"/>`;
  b += ptx(PX + 14, PY + 118, 'เฟรมหาย', 'pk') + ptx(PX + 230, PY + 118, done ? n0(loss) : '…', done && loss ? 'pv bad' : 'pv', 'end') + ptx(PX + 330, PY + 118, done ? (loss ? 'ไม่ผ่าน' : 'ครบ') : S.tx ? 'กำลังส่ง' : 'ยังไม่ส่ง', done ? (loss ? 'pv bad' : 'pv ok') : 'pv');
  b += ptx(PX + 14, PY + 140, note || 'เฟรม 64 ไบต์ ส่งเต็มสาย 800G (ตัวอย่าง)', 'ps');
  pnl(api, 'pstat', PX, PW, 'สถิติจากเครื่องยิง', b);
}
const GPORTS = () => [[`${IP}/2/1`, 'เรา', '800G', 'เปิด'], [`${IP}/2/2`, 'เรา', '800G', 'เปิด'], [`${IP}/3/1`, 'คนอื่นจองอยู่', '400G', 'เปิด'], [`${IP}/3/2`, 'ว่าง', '-', '-']];
function pnlGui(api, mark, note) {
  let b = ptx(GX + 14, PY + 42, 'chassis/การ์ด/พอร์ต', 'ph') + ptx(GX + 220, PY + 42, 'ผู้จอง', 'ph') + ptx(GX + 340, PY + 42, 'ลิงก์', 'ph') + ptx(GX + 420, PY + 42, 'ความเร็ว FEC', 'ph');
  GPORTS().forEach(([n, o, sp, fec], i) => {
    const y = PY + 62 + i * 19, mine = o === 'เรา', link = mine ? (S.link ? 'up' : 'down') : o === 'ว่าง' ? '-' : 'up';
    if (mark === i) b += `<rect class="mark" x="${GX + 8}" y="${y - 14}" width="${GW - 16}" height="19" rx="3"/>`;
    b += ptx(GX + 14, y, n, 'pk') + ptx(GX + 220, y, o, o === 'คนอื่นจองอยู่' ? 'pv bad' : 'pv') + ptx(GX + 340, y, link, link === 'down' ? 'pv bad' : 'pv') + ptx(GX + 420, y, `${sp}${fec === '-' ? '' : ' FEC ' + fec}`, 'pv');
  });
  b += ptx(GX + 14, PY + 140, note || 'PC คุยกับเครื่องยิงผ่านพอร์ต MGMT ทาง LAN (ตัวอย่าง)', 'ps');
  pnl(api, 'pgui', GX, GW, 'หน้าจอ PC: GUI หรือสคริปต์', b);
}

/* ---------- step cards ---------- */
let L0 = {tx: 1000000, rx: 999998, n: 1000000};
function cardLoss(api) {
  const lost = L0.tx - L0.rx, pct = L0.tx ? lost / L0.tx * 100 : 0, t = L0.n / FPS800;
  const inp = (id, v) => `<label>${id === 'ltx' ? 'ส่ง (Tx)' : id === 'lrx' ? 'รับ (Rx)' : 'จำนวนเฟรมที่จะส่ง'}<input id="${id}" type="number" min="0" value="${v}" inputmode="numeric"></label>`;
  api.cardA('นับเฟรมที่หาย', 'แก้ตัวเลขเองได้', `<div class="x45-in">${inp('ltx', L0.tx)}${inp('lrx', L0.rx)}</div>
   <p class="defnote">เฟรมหาย = ${n0(L0.tx)} − ${n0(L0.rx)} = <b>${n0(lost)}</b> (${pct.toFixed(4)}%) ${lost > 0 ? api.res('หาย ' + n0(lost) + ' เฟรม ไม่ผ่าน (ตัวอย่าง)', 'bad') : lost < 0 ? api.res('รับมากกว่าส่ง เช็กว่านับคู่พอร์ตถูกไหม', 'may') : api.res('ครบทุกเฟรม', 'ok')}</p>
   <div class="x45-in">${inp('ln', L0.n)}</div>
   <p class="defnote">ที่ 800G เฟรม 64 ไบต์ ส่งได้ ${n0(FPS800)} เฟรมต่อวินาที จึงใช้เวลา ${t < 1e-3 ? (t * 1e6).toFixed(2) + ' ไมโครวินาที' : t < 1 ? (t * 1e3).toFixed(3) + ' มิลลิวินาที' : t.toFixed(2) + ' วินาที'}<br>เฟรมละ 1 ÷ ${n0(FPS800)} ≈ <b>${(1e9 / FPS800).toFixed(2)} ns</b> รวมช่องว่างระหว่างเฟรมแล้ว</p>`);
  api.A.oninput = e => { const id = e.target.id, v = Math.max(0, Math.floor(+e.target.value || 0)); if (id === 'ltx') L0.tx = v; else if (id === 'lrx') L0.rx = v; else if (id === 'ln') L0.n = v; else return; cardLoss(api); document.getElementById(id).focus(); };
}
const APPL = [2, 4, 8];
let apN = 8;
function cardForm(api) {
  const ch = S.form === 'chassis';
  api.cardA('หน้าตาสองแบบ', 'กดสลับแบบ', `<div class="defs"><button data-f="chassis" aria-pressed="${ch}">chassis ใส่การ์ด</button><button data-f="appliance" aria-pressed="${!ch}">appliance</button></div>
   ${ch ? `<p class="defnote">เครื่องมีช่องเสียบ <code>load module</code> ได้หลายชนิด ถอดเปลี่ยนตอนเปิดเครื่องได้ (hot-swap)<br>ตัวอย่างในเล่ม: Keysight XGS12 มี 12 ช่อง สูง 11U</p><div class="defs" style="padding-top:0"><button id="swap4">ถอดการ์ดที่ 4 แล้วเสียบกลับ</button></div>`
    : `<p class="defnote">พอร์ตติดมากับเครื่อง รุ่น 800G ใหม่ ๆ มักเป็นแบบนี้ และถือว่ามีการ์ดเดียว</p>
   <div class="defs" style="padding-top:0">${APPL.map(n => `<button data-n="${n}" aria-pressed="${n === apN}">AresONE-M ${n} พอร์ต</button>`).join('')}</div>
   <p class="defnote">ความจุรวม = ${apN} × 800G = <b>${(apN * .8).toFixed(1)} Tbps</b>${apN === 8 ? ' ตรงกับตัวเลขในเล่ม' : ''}<br>VIAVI (เดิม Spirent) B3 800G มีรุ่น 4 และ 8 พอร์ต</p>`}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-f],[data-n],#swap4'); if (!b) return;
    if (b.dataset.f) { S.form = b.dataset.f; showForm(api); }
    if (b.dataset.n) apN = +b.dataset.n;
    if (b.id === 'swap4') fire(hotSwap(api));
    cardForm(api); showForm(api);
  };
}
const FAN = [['1 × 800GE', 1, 8], ['2 × 400GE', 2, 4], ['4 × 200GE', 4, 2], ['8 × 100GE', 8, 1]];
let nm = {ip: IP, card: 2, port: 1}, swFan = 0;
function cardName(api) {
  const [fl, n, lanes] = FAN[S.fan], ok = S.fan === swFan;
  const ipOk = /^\d{1,3}(\.\d{1,3}){3}$/.test(nm.ip.trim());
  api.cardA('เรียกพอร์ตให้ถูก', 'chassis / การ์ด / พอร์ต', `<div class="x45-in x45-3"><label>IP ของ chassis<input id="nip" value="${E(nm.ip)}" autocomplete="off"></label><label>การ์ด<input id="ncard" type="number" min="1" max="12" value="${nm.card}"></label><label>พอร์ต<input id="nport" type="number" min="1" max="64" value="${nm.port}"></label></div>
   <p class="defnote">ชื่อพอร์ต: <b class="x45-big">${ipOk ? E(nm.ip.trim()) : '?'}/${nm.card}/${nm.port}</b>${ipOk ? '' : ' <b class="x45-hot">IP ไม่ถูกรูปแบบ</b>'}<br>ตัวอย่างในเอกสาร ixnetwork_restpy คือ 10.36.74.26/2/13<br>ที่หน้างานให้ดูเลขจริงจากป้ายหรือใบงาน</p>
   <div class="defs" style="padding-top:0"><span class="x45-lb">เครื่องยิง</span>${FAN.map((f, i) => `<button data-t="${i}" aria-pressed="${i === S.fan}">${f[0]}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><span class="x45-lb">สวิตช์</span>${FAN.map((f, i) => `<button data-s="${i}" aria-pressed="${i === swFan}">${f[0].replace('GE', 'G')}</button>`).join('')}</div>
   <div class="x45-lanes">${Array.from({length: 8}, (_, l) => `<span class="c${Math.floor(l / lanes) % 4}">lane ${l + 1}<small>พอร์ตย่อย ${Math.floor(l / lanes) + 1}</small></span>`).join('')}</div>
   <p class="defnote">${n} พอร์ตย่อย พอร์ตละ ${lanes} lane ${ok ? api.res('ตั้งตรงกับสวิตช์', 'ok') : api.res('ไม่ตรงกับสวิตช์ ลิงก์ไม่ขึ้น', 'bad')}${S.fan === 0 ? '<br>สำหรับ AresONE-M แบบ 1 × 800GE เป็นออปชันที่ซื้อเพิ่ม' : ''}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'nip') nm.ip = e.target.value; else if (id === 'ncard') nm.card = Math.max(1, Math.floor(+e.target.value || 1)); else if (id === 'nport') nm.port = Math.max(1, Math.floor(+e.target.value || 1)); else return; const pos = e.target.selectionStart; cardName(api); const el = document.getElementById(id); el.focus(); if (id === 'nip') el.setSelectionRange(pos, pos); markPort(api, nm.card, nm.port); };
  api.A.onclick = e => { const b = e.target.closest('[data-t],[data-s]'); if (!b) return; if (b.dataset.t) S.fan = +b.dataset.t; else swFan = +b.dataset.s; S.link = S.fan === swFan; cardName(api); pnlStats(api); paintLink(api); };
}
const SPD = ['800G', '400G'], FEC = ['FEC เปิด', 'FEC ปิด'], SPL = ['1 × 800', '2 × 400'];
let Tside = {s: 0, f: 0, p: 0}, Wside = {s: 0, f: 0, p: 0}, waitS = 0;
function cardLink(api) {
  const mism = ['s', 'f', 'p'].filter(k => Tside[k] !== Wside[k]), up = !mism.length;
  const row = (who, o) => `<div class="x45-row"><b>${who}</b>${[['s', SPD], ['f', FEC], ['p', SPL]].map(([k, arr]) => `<select data-w="${who === 'เครื่องยิง' ? 'T' : 'W'}" data-k="${k}">${arr.map((v, i) => `<option value="${i}" ${i === o[k] ? 'selected' : ''}>${E(v)}</option>`).join('')}</select>`).join('')}</div>`;
  api.cardA('ตั้งสองฝั่งให้ตรงกัน', 'ความเร็ว FEC และการแบ่งพอร์ต', `${row('เครื่องยิง', Tside)}${row('สวิตช์', Wside)}
   <p class="defnote">${up ? api.res('ตรงกันทั้งสามอย่าง ลิงก์ขึ้นได้', 'ok') : api.res('ไม่ตรง: ' + mism.map(k => ({s: 'ความเร็ว', f: 'FEC', p: 'การแบ่งพอร์ต'})[k]).join(' ') + ' ลิงก์ไม่ขึ้น', 'bad')}${up ? '' : '<br>อย่าเพิ่งโทษสวิตช์ ให้เช็กค่าที่ตั้งทั้งสองฝั่งก่อน'}</p>
   <label class="x45-sl">รอลิงก์ขึ้น <input id="lw" type="range" min="0" max="300" step="10" value="${waitS}"> <b>${waitS} / 300 วินาที</b></label>
   <p class="defnote">${up ? 'ลิงก์ขึ้นครบแล้วจึงเริ่มส่ง' : waitS >= 300 ? '<b class="x45-hot">รอครบค่าเริ่มต้น 300 วินาทีของ API แล้วลิงก์ยังไม่ขึ้น</b> สคริปต์จะหยุดรอและแจ้งข้อผิดพลาด' : 'ใน API ตั้งเวลารอลิงก์ได้ ค่าเริ่มต้น 300 วินาที'}</p>`);
  api.A.onchange = e => { const w = e.target.dataset.w; if (!w) return; (w === 'T' ? Tside : Wside)[e.target.dataset.k] = +e.target.value; S.link = ['s', 'f', 'p'].every(k => Tside[k] === Wside[k]); cardLink(api); paintLink(api); pnlStats(api); pnlGui(api); };
  api.A.oninput = e => { if (e.target.id === 'lw') { waitS = +e.target.value; cardLink(api); document.getElementById('lw').focus(); } };
}
const CARDS = [cardLoss, cardForm, cardName, cardLink];

/* ---------- scene helpers ---------- */
const hl = (api, ids) => api.qa('.x45-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
const setC = (e, c) => { if (e.getAttribute('class') !== c) e.setAttribute('class', c); };
function showForm(api) { const ch = S.form === 'chassis'; api.q('#gch').style.opacity = ch ? 1 : 0; api.q('#gap').style.opacity = ch ? 0 : 1; api.qa('.x45-cab,.x45-fr,.x45-tab,.x45-chonly').forEach(e => { e.style.visibility = ch ? '' : 'hidden'; }); }
function markPort(api, c, p) { const m = api.q('#pmark'); if (c >= 1 && c <= 6 && p >= 1 && p <= 4 && S.form === 'chassis') { m.setAttribute('points', I.pts([[PXC(p) - .08, 3, CZ0(c) + .04], [PXC(p) + .78, 3, CZ0(c) + .04], [PXC(p) + .78, 3, CZ0(c) + .7], [PXC(p) - .08, 3, CZ0(c) + .7]])); m.style.opacity = 1; } else m.style.opacity = 0; }
function paintLink(api) { api.qa('.x45-plink').forEach(e => setC(e, 'x45-plink ' + (S.link ? 'up' : 'down'))); }
async function hotSwap(api) {
  const g = api.q('#card4'), body = api.q('#cbody');
  g.parentNode.appendChild(g); body.style.opacity = 1;
  const v = (k) => { const a = I.P(0, 0, 0), b = I.P(0, 1.6 * k, 0); return `translate(${(b[0] - a[0]).toFixed(1)},${(b[1] - a[1]).toFixed(1)})`; };
  await api.tween(1200, e => g.setAttribute('transform', v(e)));
  await api.sleep(900);
  await api.tween(1200, e => g.setAttribute('transform', v(1 - e)));
  g.removeAttribute('transform'); body.style.opacity = 0;
}

/* ---------- frames ---------- */
const NF = 10;
let flow = {on: false, lose: false, rate: 1}, fph = 0, sent = 0;
function ptOn(pts, t) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; } let d = t * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; } return pts[0]; }
let PATH = null;
function framePath(sw = 0) { const a = P3(cableA(2, 1, sw)), mid = P3([SC(sw), [12, -4, 1.35], SC(1)]), b = P3(cableB(2, 2, 1)); return [...a, ...mid.slice(1), ...b.slice(1)]; }
function setCable(api, sw) { const A = cableA(2, 1, sw), [x, y] = I.P(...A[A.length - 1]); api.q('#cabA').setAttribute('points', I.pts(A)); api.q('#hlCab').setAttribute('points', I.pts(A)); api.q('#tabA').setAttribute('x', (x - 4).toFixed(1)); api.q('#tabA').setAttribute('y', (y - 3).toFixed(1)); PATH = framePath(sw); }
function drawFrames(api, dt) {
  if (!PATH) PATH = framePath();
  const prev = fph; fph += dt * .00022 * flow.rate;
  for (let k = 0; k < NF; k++) {
    const e = api.q('#fr' + k);
    if (!flow.on || !S.link) { e.style.opacity = 0; continue; }
    const t = (fph + k / NF) % 1, [x, y] = ptOn(PATH, t);
    const lost = flow.lose && k === 3 && t > .48;
    e.style.opacity = lost ? 0 : 1; e.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    setC(e, 'x45-fr' + (flow.lose && k === 3 && t > .4 ? ' bad' : ''));
  }
  if (flow.on && S.link && S.tx < S.target) {
    const step = Math.max(1, Math.round((fph - prev) * 420000));
    S.tx = Math.min(S.target, S.tx + step); S.rx = Math.min(S.tx - (flow.lose ? Math.min(S.lose, Math.floor(S.tx / 400000)) : 0), S.rx + step);
    if (S.tx >= S.target) S.rx = S.target - (flow.lose ? S.lose : 0);
    pnlStats(api);
  }
}
let gph = 0;
function drawMgmt(api, dt) {
  gph += dt * .0004; const pts = P3(MG);
  for (let k = 0; k < 3; k++) { const e = api.q('#mg' + k); if (!flow.mgmt) { e.style.opacity = 0; continue; } const [x, y] = ptOn(pts, (gph + k / 3) % 1); e.style.opacity = 1; e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); }
  api.qa('.x45-hl.on').forEach(e => { e.style.strokeDashoffset = (-gph * 80).toFixed(1); });
  for (let i = 1; i <= 6; i++) setC(api.q('#cled' + i), 'x45-cled ' + ((Math.floor(gph * 5) + i) % 4 === 0 ? 'act' : 'up'));
}
async function ambient(api, until = talking) {
  do { let last = 0; await api.tween(1500, (e, k) => { const dt = (k - last) * 1500; last = k; drawFrames(api, dt); drawMgmt(api, dt); }); } while (until());
}

/* ---------- cues ---------- */
const GEN = [2.5, 1.5, 6.1], SWP = [12, -4, 1.3];
const CUE = [
  [a => { flow = {on: false, mgmt: false, rate: 1}; hl(a, ['hlGen', 'hlSw']); chipAt(a, GEN, 70, -4, 'เครื่องยิง traffic ส่งเฟรมที่รู้จำนวนและขนาด'); },
   a => { hl(a, ['hlGen']); chipAt(a, GEN, 70, -4, 'รู้ว่าส่งกี่เฟรม จึงนับได้ว่าหายกี่เฟรม'); },
   a => { S.tx = 0; S.rx = 0; flow = {on: true, lose: true, mgmt: false, rate: 1}; hl(a, ['hlTx', 'hlRx']); chipAt(a, PC_(2, 1), 30, -40, 'Tx การ์ด 2 → Eth0 → Eth8 → Rx'); },
   a => { flow.rate = 4; hl(a, []); chipAt(a, SWP, 0, -30, 'ส่ง 1,000,000 รับ 999,998 หาย 2 = ไม่ผ่าน (ตัวอย่าง)', 'bad'); },
   a => { flow.rate = 2; chipAt(a, GEN, 70, -4, 'ฮาร์ดแวร์ส่งได้เต็มสาย (line rate) ทุกพอร์ตพร้อมกัน'); },
   a => { chipAt(a, SWP, 0, -30, '800G เฟรม 64 B = 1,190,476,190 เฟรมต่อวินาที'); },
   a => { chipAt(a, GEN, 70, -4, 'Keysight (Ixia) IxNetwork  และ Spirent TestCenter ที่อยู่กับ VIAVI'); }],
  [a => { S.form = 'chassis'; showForm(a); cardForm(a); hl(a, ['hlGen']); chipAt(a, GEN, 70, -4, 'แบบ chassis มีช่องให้เสียบการ์ด'); },
   a => { hl(a, ['hlC4']); chipAt(a, [2.5, 3, CZ0(4) + .7], 0, -20, 'load module ถอดเปลี่ยนตอนเปิดเครื่องได้ (hot-swap)'); },
   a => { fire(hotSwap(a)); chipAt(a, [2.5, 3, CZ0(4) + .7], 0, -20, 'ถอดการ์ดที่ 4 แล้วเสียบกลับ'); },
   a => { hl(a, ['hlGen']); chipAt(a, GEN, 70, -4, 'เช่น Keysight XGS12: 12 ช่อง สูง 11U'); },
   a => { S.form = 'appliance'; showForm(a); cardForm(a); hl(a, ['hlAp']); chipAt(a, [2.5, 1.5, 1.2], 0, -26, 'appliance: พอร์ตติดมากับเครื่อง'); },
   a => { fire((async () => { for (const n of [2, 4, 8]) { apN = n; cardForm(a); chipAt(a, [2.5, 1.5, 1.2], 0, -26, `AresONE-M 800GE ${n} พอร์ต`); await a.sleep(1300); } })()); },
   a => { apN = 8; cardForm(a); chipAt(a, [2.5, 1.5, 1.2], 0, -26, '8 × 800G = 6.4 Tbps'); fire(a.sleep(2500).then(() => { S.form = 'chassis'; showForm(a); cardForm(a); })); }],
  [a => { pnlGui(a); hl(a, []); chipAt(a, GEN, 70, -4, 'พอร์ต = chassis / การ์ด / พอร์ต'); },
   a => { pnlGui(a, null, 'ตัวอย่างในเอกสาร ixnetwork_restpy: 10.36.74.26/2/13'); chipAt(a, GEN, 70, -4, 'IP ของ chassis / การ์ดที่ 2 / พอร์ตที่ 13'); },
   a => { pnlGui(a, 0); nm = {ip: IP, card: 2, port: 1}; cardName(a); markPort(a, 2, 1); fire(blinkPort(a, 2, 1)); chipAt(a, PC_(2, 1), 30, -40, `${IP}/2/1 ในใบงานตัวอย่าง`); },
   a => { S.form = 'appliance'; showForm(a); markPort(a, 0, 0); chipAt(a, [2.5, 1.5, 1.2], 0, -26, 'appliance ถือว่ามีการ์ดเดียว'); },
   a => { S.form = 'chassis'; showForm(a); fire((async () => { for (let i = 0; i < 4; i++) { S.fan = i; cardName(a); chipAt(a, PC_(2, 1), 30, -40, FAN[i][0]); await a.sleep(1000); } })()); },
   a => { S.fan = 0; swFan = 0; cardName(a); chipAt(a, SC(0), 0, -30, 'แต่ละแบบต้องตั้งตรงกับฝั่งสวิตช์', 'may'); },
   a => { chipAt(a, GEN, 70, -4, 'ดูเลขจริงจากป้ายหรือใบงานเสมอ'); }],
  [a => { hl(a, ['hlCab']); chipAt(a, [6, 4.2, .2], 0, -20, 'สั้นใช้ DAC  ยาวใช้โมดูลแสงกับไฟเบอร์'); },
   a => { Wside.f = 1; S.link = false; cardLink(a); paintLink(a); pnlStats(a); pnlGui(a); chipAt(a, SC(0), 0, -30, 'FEC ไม่ตรง: ลิงก์ไม่ขึ้น', 'bad'); },
   a => { Wside.f = 0; fire((async () => { for (let s = 0; s <= 300; s += 30) { waitS = s; cardLink(a); await a.sleep(220); if (s === 90) { S.link = true; paintLink(a); pnlStats(a); pnlGui(a); } } waitS = 0; cardLink(a); })()); chipAt(a, SC(0), 0, -30, 'รอลิงก์ขึ้นทุกพอร์ตก่อนส่ง (ค่าเริ่มต้น 300 วินาที)'); },
   a => { flow.mgmt = true; hl(a, ['hlMg', 'hlPc']); chipAt(a, [-4.4, 5.3, 1.8], 0, -20, 'LAN สั่งงาน: PC → พอร์ต MGMT'); },
   a => { flow.on = true; flow.lose = false; flow.rate = 1; S.tx = 0; S.rx = 0; hl(a, ['hlTx', 'hlRx']); chipAt(a, PC_(2, 1), 30, -40, 'เฟรมทดสอบวิ่งเฉพาะพอร์ตทดสอบ'); },
   a => { pnlGui(a, 2, 'พอร์ต 3/1 มีคนอื่นจองอยู่ ห้ามกดยึดทับ'); hl(a, []); markPort(a, 3, 1); chipAt(a, PC_(3, 1), 30, -40, 'คนอื่นจองอยู่ ห้าม force ownership', 'bad'); },
   a => { markPort(a, 0, 0); pnlGui(a, null, 'ใช้เสร็จปล่อยพอร์ตคืน และติดป้ายสายทั้งสองปลาย'); chipAt(a, [6, 4.2, .2], 0, -20, 'ปล่อยพอร์ต และติดป้ายสายสองปลาย'); },
   a => { flow.mgmt = false; chipAt(a, SWP, 0, -30, 'PRBS วัด BER ของสาย  traffic วัดการส่งต่อเฟรม'); }]
];
async function blinkPort(api, c, p) { const m = api.q('#pmark'); for (let k = 0; k < 8; k++) { m.style.opacity = k % 2 ? .2 : 1; await api.sleep(300); } m.style.opacity = 1; }

/* ---------- lab: hook up and run per the job sheet ---------- */
const LJ = {tx: '2/1', force: false, cab: 'Eth0', ts: 0, tf: 0, ws: 0, wf: 0, n: 1000000};
let labRes = null;
function labCard(api) {
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(([val, t]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${E(t)}</option>`).join('')}</select>`;
  api.cardA('ใบงาน: ยิงผ่าน Eth0 → Eth8', 'ตัวอย่าง', `<p class="defnote" style="margin-top:12px">ใบงานบอก: Tx = <b>${IP}/2/1</b> ต่อ Eth0, Eth8 ต่อกลับ Rx = <b>${IP}/2/2</b> ความเร็ว 800G เปิด FEC ทั้งสองฝั่ง</p>
   <div class="x45-grid">
    <label>พอร์ตที่ใช้ส่ง ${sel('jtx', [['2/1', `${IP}/2/1`], ['3/1', `${IP}/3/1 (คนอื่นจองอยู่)`], ['mgmt', 'พอร์ต MGMT ของเครื่อง']], LJ.tx)}</label>
    <label>ยึดพอร์ตทับคนอื่น ${sel('jforce', [[0, 'ไม่ทำ'], [1, 'ทำ']], LJ.force ? 1 : 0)}</label>
    <label>สายจาก Tx ไปเสียบที่ ${sel('jcab', [['Eth0', 'Eth0 ของสวิตช์'], ['Eth16', 'Eth16 ของสวิตช์']], LJ.cab)}</label>
    <span></span>
    <label>ความเร็วเครื่องยิง ${sel('jts', SPD.map((v, i) => [i, v]), LJ.ts)}</label>
    <label>ความเร็วสวิตช์ ${sel('jws', SPD.map((v, i) => [i, v]), LJ.ws)}</label>
    <label>FEC เครื่องยิง ${sel('jtf', FEC.map((v, i) => [i, v]), LJ.tf)}</label>
    <label>FEC สวิตช์ ${sel('jwf', FEC.map((v, i) => [i, v]), LJ.wf)}</label></div>
   <p class="defnote">ตั้งค่าแล้วกด <b>เริ่มยิง</b></p>`);
  api.A.onchange = e => { const v = e.target.value, m = {jtx: 'tx', jforce: 'force', jcab: 'cab', jts: 'ts', jtf: 'tf', jws: 'ws', jwf: 'wf'}[e.target.id]; if (!m) return; LJ[m] = m === 'force' ? v === '1' : ['ts', 'tf', 'ws', 'wf'].includes(m) ? +v : v; };
}
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>⚡</i>ต่อเครื่องยิงเข้าสวิตช์แล้วยิงตามใบงาน</h3><p>เลือกพอร์ต สาย และค่าตั้งของทั้งสองฝั่ง แล้วกด <b>เริ่มยิง</b> ห้องทดลองนี้ตรวจทุกอย่างที่คนทำพลาดบ่อย ตั้งแต่การจองพอร์ตไปจนถึงค่าที่ตั้งสองฝั่ง</p></div>`;
  return `<div class="blk stepc"><h3><i>${r.ok ? '✓' : '✕'}</i>${E(r.head)}</h3><p>${E(r.body)}</p></div>
    ${r.ok ? `<div class="blk"><div class="kv"><div>ส่ง</div><div>${n0(S.tx)}</div><div>รับ</div><div>${n0(S.rx)}</div><div>เวลาที่ใช้ที่ line rate</div><div>${(LJ.n / FPS800 * 1e3).toFixed(3)} มิลลิวินาที</div></div></div>` : ''}
    <div class="blk miss"><h4>นิสัยมืออาชีพ</h4><ul><li>เช็กชื่อพอร์ตกับใบงาน และติดป้ายสายทั้งสองปลาย</li><li>พอร์ตที่คนอื่นจองอยู่ห้ามยึดทับ ให้ถามพี่ที่หน้างาน</li><li>ใช้เสร็จแล้วปล่อยพอร์ตคืน</li></ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-5',
  title: 'เครื่องยิง traffic คืออะไร',
  sub: 'สวิตช์ AI ต้องส่งต่อเฟรมได้ครบทุกเฟรมที่ความเร็วเต็มสาย เครื่องยิง traffic คือเครื่องมือที่พิสูจน์เรื่องนี้ได้ เพราะมันรู้ว่าส่งไปกี่เฟรมและนับได้ว่าได้คืนกี่เฟรม',
  cap: 'เครื่องยิง traffic แบบ chassis ต่อสาย DAC เข้าสวิตช์ และ PC สั่งงานผ่านพอร์ต MGMT ชื่อพอร์ต IP และตัวเลขเป็นตัวอย่าง',
  alt: 'เครื่องยิง traffic ที่มีการ์ดหกช่อง ต่อสายเข้าสวิตช์สองเส้น และมี PC ต่อสาย LAN เข้าพอร์ต MGMT',
  view: [1040, 600],
  css: `
#scene .pbg{fill:var(--soft);stroke:var(--line);stroke-width:1.2}
#scene .pt{font:600 13.5px var(--sans);fill:var(--ink)}
#scene .ph{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .pk{font:600 12px var(--mono);fill:var(--ink2)}
#scene .pv{font:600 12.5px var(--mono);fill:var(--ink)}#scene .pv.ok{fill:var(--g)}#scene .pv.bad{fill:var(--r)}
#scene .ps{font:500 12px var(--sans);fill:var(--ink2)}
#scene .sep{stroke:var(--line);stroke-dasharray:4 3}
#scene .mark{fill:var(--ysoft);stroke:var(--y)}
#scene .x45-card{fill:#5b636b;stroke:#2a2e33;stroke-width:.8}
#scene .x45-ctop{fill:#6b747d;stroke:#2a2e33;stroke-width:.6}#scene .x45-cside{fill:#41474e;stroke:#2a2e33;stroke-width:.6}
#scene .x45-ej{fill:#aab1b9;stroke:#2a2e33;stroke-width:.6}
#scene .x45-cage{fill:#b9c0c8;stroke:#2a2e33;stroke-width:.6}
#scene .x45-hole{fill:#15181b}
#scene .x45-grill{stroke:#1b1e22;stroke-width:1.2}
#scene .x45-rj{fill:#15181b;stroke:#9aa3ad;stroke-width:.8}
#scene .x45-plate{fill:#2a2e33;stroke:#15181b;stroke-width:.6}
#scene .x45-pt{font:700 11px var(--mono);fill:#d9dde1}
#scene .x45-cn{font:700 10px var(--mono);fill:#e8ecef}
#scene .x45-cled.up{fill:#3ad16a}#scene .x45-cled.act{fill:#c8ffd6}
#scene .x45-plink.up{fill:#3ad16a}#scene .x45-plink.down{fill:#f0a020}
#scene .x45-cab{fill:none;stroke:#1b1d20;stroke-width:5;stroke-linejoin:round;stroke-linecap:round}
#scene .x45-tab{fill:#2bd46a}
#scene .x45-mg{fill:none;stroke:#1d9a57;stroke-width:2.4;stroke-dasharray:7 5}
#scene .x45-mgd{fill:#1d9a57}
#scene .x45-fr rect{fill:#f0ac18;stroke:#8a6200;stroke-width:1}
#scene .x45-fr.bad rect{fill:#d23a3a;stroke:#7a1d1d}
#scene .x45-scr{fill:#cfe0ff;stroke:#2a2e33;stroke-width:.8}
#scene .x45-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x45-hl.on{opacity:1}
#scene #pmark{fill:none;stroke:var(--y);stroke-width:3;opacity:0}
#scene .x45-lbl{font:600 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x45-sb{font:500 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene #gch,#scene #gap{transition:opacity .4s}
.x45-in{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 0}
.x45-in.x45-3{grid-template-columns:2fr 1fr 1fr}
.x45-in label,.x45-grid label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x45-in input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink);min-width:0}
.x45-lb{align-self:center;font:500 13px var(--sans);color:var(--ink2);min-width:64px}
.x45-lanes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:0 16px 8px}
.x45-lanes span{font:600 12px var(--mono);padding:5px 7px;border:1.5px solid;display:flex;flex-direction:column}
.x45-lanes small{font:500 11px var(--sans);color:var(--ink2)}
.x45-lanes .c0{border-color:#2440c4}.x45-lanes .c1{border-color:#1d9a57}.x45-lanes .c2{border-color:#c27a00}.x45-lanes .c3{border-color:#b8326b}
.x45-row{display:grid;grid-template-columns:72px 1fr 1fr 1fr;gap:6px;align-items:center;padding:8px 16px 0;font-size:13px}
.x45-row select,.x45-grid select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 6px;font:500 13px var(--sans);color:var(--ink);min-width:0}
.x45-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px 16px 8px}
.x45-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x45-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
b.x45-hot{color:var(--r)}b.x45-big{font:700 18px var(--mono);color:var(--blue)}
@media (max-width:520px){.x45-grid{grid-template-columns:1fr}.x45-row{grid-template-columns:1fr 1fr}.x45-in.x45-3{grid-template-columns:1fr 1fr}}
`,
  steps: [
    {t: 'เครื่องยิง traffic ทำอะไร',
      say: ['เครื่องยิง traffic คือเครื่องมือที่ส่งเฟรม Ethernet ซึ่งรู้จำนวนและขนาดเข้าพอร์ตของสวิตช์ แล้วรับกลับที่อีกพอร์ตหนึ่ง',
        'เพราะเครื่องรู้ว่าส่งไปกี่เฟรม มันจึงนับได้ว่าเฟรมหายไปกี่เฟรม และเฟรมใช้เวลาเดินทางนานแค่ไหน',
        'ดูกล่องสีเหลืองที่ออกจากพอร์ต Tx ของการ์ดที่ 2 วิ่งผ่านสายเข้าพอร์ต Eth0 ของสวิตช์ แล้วออกทาง Eth8 กลับมาที่พอร์ต Rx',
        'ตัวเลขบนแผงซ้ายบนนับเฟรมที่ส่งและเฟรมที่รับไปพร้อมกัน ในตัวอย่างนี้ส่ง 1,000,000 เฟรมแต่รับกลับมา 999,998 เฟรม หายไป 2 เฟรมจึงไม่ผ่าน',
        'คอมพิวเตอร์ธรรมดาส่งได้ไม่เต็มสาย 800G แต่เครื่องยิงมีฮาร์ดแวร์ที่ส่งได้เต็มความเร็วสาย ซึ่งเรียกว่า line rate และทำได้ทุกพอร์ตพร้อมกัน',
        'พอร์ต 800G ส่งเฟรม 64 ไบต์เต็มสายได้ 1,190,476,190 เฟรมต่อวินาที หรือออกมาทุก 0.84 นาโนวินาทีเมื่อรวมช่องว่างระหว่างเฟรมแล้ว',
        'ยี่ห้อที่เจอบ่อยคือ Keysight หรือ Ixia ซึ่งใช้ซอฟต์แวร์ IxNetwork และ Spirent TestCenter ที่ตอนนี้อยู่กับ VIAVI'],
      p: 'เครื่องยิง traffic ส่ง **เฟรม Ethernet ที่รู้จำนวนและขนาด** เข้าพอร์ตสวิตช์ แล้วรับกลับที่อีกพอร์ต จึงนับได้ว่าครบไหมและช้าแค่ไหน และส่งได้ **เต็มความเร็วสาย (line rate)** ทุกพอร์ตพร้อมกัน',
      photos: [{f: 'dac_qsfp_twinax.jpg', t: 'สาย DAC หัว QSFP สองข้าง มีหูดึงสีเขียว ใช้ต่อพอร์ตเครื่องยิงเข้าพอร์ตสวิตช์ระยะสั้น'}],
      kv: [['800G เฟรม 64 B', '1,190,476,190 เฟรมต่อวินาที'], ['เฟรมละ', '0.84 ns รวมช่องว่างระหว่างเฟรมแล้ว (วิธีคิดอยู่หน้า 06)'], ['AresONE-M 8 พอร์ต', 'ยิงรวมได้ถึง 6.4 Tbps'], ['ยี่ห้อที่เจอบ่อย', '`Keysight (Ixia)` กับ `IxNetwork` และ `Spirent TestCenter` ที่อยู่กับ `VIAVI`']],
      mis: ['เสียบสายผิดพอร์ต ทำให้สถิติที่ได้เป็นของคู่อื่น ต้อง **ติดป้ายสายทั้งสองปลาย** และเช็กชื่อพอร์ตกับใบงาน'],
      q: {q: 'ทำไมเครื่องยิง traffic จึงบอกได้ว่าสวิตช์ทำเฟรมหายกี่เฟรม', o: ['เพราะอ่านตัวนับจากสวิตช์', 'เพราะรู้จำนวนเฟรมที่ส่งไป แล้วนับเฟรมที่รับกลับ', 'เพราะวัดแสงในสาย'], a: 1, w: 'เครื่องยิงรู้ว่าส่งกี่เฟรมและนับเฟรมที่รับคืน ส่วนต่างคือจำนวนที่หาย'}},
    {t: 'หน้าตามีสองแบบ',
      say: ['เครื่องยิง traffic มีหน้าตาสองแบบ แบบแรกเป็น chassis ที่มีช่องให้เสียบการ์ดเรียงกัน',
        'การ์ดที่เสียบเรียกว่า load module ซึ่งมีหลายชนิด และถอดเปลี่ยนได้ขณะเครื่องเปิดอยู่ เรียกว่า hot-swap',
        'ดูการ์ดที่ 4 ที่เลื่อนออกมาแล้วเสียบกลับ แต่ละการ์ดมีพอร์ตทดสอบของตัวเอง',
        'ตัวอย่างในเล่มคือ Keysight XGS12 ซึ่งมี 12 ช่อง และสูง 11U',
        'แบบที่สองเป็น appliance ซึ่งพอร์ตติดมากับเครื่องเลย รุ่น 800G ใหม่ ๆ มักเป็นแบบนี้',
        'เช่น Keysight AresONE-M 800GE มีรุ่น 2 พอร์ต 4 พอร์ต และ 8 พอร์ต ส่วน VIAVI B3 800G มีรุ่น 4 และ 8 พอร์ต',
        'รุ่น 8 พอร์ตยิงรวมได้ถึง 6.4 Tbps เพราะ 8 คูณ 800 กิกะบิตเท่ากับ 6,400 กิกะบิต'],
      p: '**chassis ใส่การ์ด**: ตัวเครื่องมีช่อง เสียบ `load module` ได้หลายชนิด และถอดเปลี่ยนตอนเปิดเครื่องได้ (hot-swap) ส่วน **appliance** มีพอร์ตติดมากับเครื่อง รุ่น 800G ใหม่ ๆ มักเป็นแบบนี้',
      photos: [{f: 'chassis_switch_psu.jpg', t: 'ภาพนี้เป็นสวิตช์แบบ chassis ไม่ใช่เครื่องยิง แต่หลักการเดียวกัน ดูการ์ดที่เสียบเรียงเป็นชั้นและมีหูดึงที่ปลายซ้ายของแต่ละการ์ด'}],
      kv: [['Keysight XGS12', '12 ช่อง สูง 11U'], ['AresONE-M 800GE', '2 / 4 / 8 พอร์ต'], ['VIAVI (เดิม Spirent) B3 800G', '4 / 8 พอร์ต'], ['appliance', 'ถือว่ามีการ์ดเดียว']],
      mis: ['เลิกใช้แล้วไม่ปล่อยพอร์ต ทำให้คนถัดไปใช้ไม่ได้'],
      q: {q: 'AresONE-M 800GE รุ่น 8 พอร์ต ยิงรวมได้เท่าไร', o: ['800 Gbps', '3.2 Tbps', '6.4 Tbps'], a: 2, w: '8 พอร์ต คูณ 800 Gbps เท่ากับ 6,400 Gbps หรือ 6.4 Tbps'}},
    {t: 'เรียกพอร์ตยังไง',
      say: ['พอร์ตทดสอบหนึ่งพอร์ตเรียกด้วยเลขสามส่วน คือ chassis ทับ การ์ด ทับ พอร์ต ทั้งสคริปต์และ GUI ใช้เลขชุดเดียวกัน',
        'ตัวอย่างจากเอกสารของ ixnetwork_restpy คือ 10.36.74.26 ทับ 2 ทับ 13 ส่วนแรกคือ IP ของ chassis ส่วนที่สองคือการ์ดที่ 2 และส่วนที่สามคือพอร์ตที่ 13',
        'ดูพอร์ตที่กะพริบในภาพ นี่คือการ์ดที่ 2 พอร์ตที่ 1 ซึ่งใบงานตัวอย่างของเราเขียนว่า 10.36.74.26 ทับ 2 ทับ 1',
        'เครื่องแบบ appliance ถือว่ามีการ์ดเดียว',
        'สายจากพอร์ต 800GE หนึ่งพอร์ตแบ่งเป็นหลายพอร์ตได้ เช่น 2 คูณ 400GE หรือ 4 คูณ 200GE หรือ 8 คูณ 100GE',
        'สำหรับ AresONE-M แบบ 1 คูณ 800GE เป็นออปชันที่ต้องซื้อเพิ่ม และการแบ่งแต่ละแบบต้องตั้งให้ตรงกับฝั่งสวิตช์',
        'ที่หน้างานให้ดูเลขจริงจากป้ายหรือใบงานเสมอ'],
      p: 'พอร์ตทดสอบหนึ่งพอร์ตบอกด้วย **chassis / การ์ด / พอร์ต** และสคริปต์กับ GUI ใช้เลขชุดเดียวกัน หนึ่งพอร์ต 800GE แบ่งได้หลายแบบ และ **แต่ละแบบต้องตั้งให้ตรงกับฝั่งสวิตช์**',
      photos: [{f: 'qsfp_cables_plugged.jpg', t: 'สายเสียบเข้าพอร์ตเรียงกันทีละช่อง และมีเลขพอร์ตพิมพ์ใต้ช่อง ต้องเสียบเข้าสุดและตรงกับชื่อพอร์ตในใบงาน'}],
      kv: [['รูปแบบชื่อ', 'IP ของ chassis / การ์ด / พอร์ต'], ['ตัวอย่างในเอกสาร', '10.36.74.26/2/13 (ixnetwork_restpy)'], ['AresONE-M', '2×400GE, 4×200GE หรือ 8×100GE ได้ ส่วน 1×800GE เป็นออปชันที่ซื้อเพิ่ม'], ['appliance', 'ถือว่ามีการ์ดเดียว']],
      mis: ['ตั้งการแบ่งพอร์ตไม่ตรงกับฝั่งสวิตช์ ทำให้ลิงก์ไม่ขึ้น'],
      q: {q: '10.36.74.26/2/13 หมายถึงอะไร', o: ['สวิตช์พอร์ต 13', 'chassis 10.36.74.26 การ์ดที่ 2 พอร์ตที่ 13', 'VLAN 2 พอร์ต 13'], a: 1, w: 'ชื่อพอร์ตของเครื่องยิงเรียงเป็น IP ของ chassis ทับการ์ด ทับพอร์ต'}},
    {t: 'ต่อเข้ากับสวิตช์ และสายสั่งงาน',
      say: ['สายที่ต่อพอร์ตเครื่องยิงเข้าพอร์ตสวิตช์ ถ้าระยะสั้นใช้ DAC ซึ่งเป็นสายทองแดง ถ้าระยะยาวใช้โมดูลแสงกับไฟเบอร์',
        'ทั้งสองฝั่งต้องตั้งความเร็ว FEC และการแบ่งพอร์ตให้ตรงกัน ถ้าไม่ตรง ลิงก์จะไม่ขึ้น และคนมักไปโทษสวิตช์โดยไม่จำเป็น',
        'หลังต่อสายแล้วต้องรอลิงก์ขึ้นทุกพอร์ตก่อนส่ง ใน API ตั้งเวลารอได้ และค่าเริ่มต้นคือ 300 วินาที',
        'ดูเส้นประสีเขียวจาก PC ไปที่พอร์ต MGMT ของเครื่องยิง นี่คือสาย LAN สั่งงาน ซึ่ง PC ใช้คุยกับเครื่องผ่าน GUI หรือสคริปต์',
        'ส่วนเฟรมทดสอบวิ่งเฉพาะในพอร์ตทดสอบที่ต่อกับสวิตช์ สายสั่งงานกับสายทดสอบจึงเป็นคนละเส้นกัน',
        'เครื่องหนึ่งใช้ร่วมกันหลายคน พอร์ตที่คนอื่นจองอยู่ห้ามกดยึดทับ เพราะงานของเขาจะพังกลางทาง ให้ถามพี่ที่หน้างาน',
        'ใช้เสร็จแล้วต้องปล่อยพอร์ตคืน และติดป้ายสายทั้งสองปลาย เพื่อให้คนถัดไปใช้ต่อได้และไม่เสียบผิดคู่',
        'อีกเรื่องที่ต้องรู้คือ PRBS ส่งบิตสุ่มบน lane เพื่อวัด BER ของสาย ส่วน traffic ส่งเฟรมจริงผ่าน MAC ชิปสวิตช์ และบัฟเฟอร์ โรงงานทั่วไปมักทำทั้งสองอย่าง'],
      p: 'สายสั้นใช้ `DAC` สายยาวใช้โมดูลแสงกับไฟเบอร์ ฝั่งสวิตช์ต้องตั้ง **ความเร็ว FEC และการแบ่งพอร์ต** ให้ตรงกับพอร์ตเครื่องยิง PC สั่งงานผ่านพอร์ต **management** ส่วนเฟรมทดสอบวิ่งเฉพาะ **พอร์ตทดสอบ**',
      photos: [{f: 'dac_qsfp_twinax.jpg', t: 'สาย DAC เป็นทองแดงล้วน ไม่มีโมดูลแสง ใช้กับระยะสั้นระหว่างเครื่องยิงกับสวิตช์'}, {f: 'rj45_ports.jpg', t: 'ช่อง RJ45 แบบเดียวกับพอร์ต MGMT ที่ใช้ต่อสาย LAN สั่งงาน สายเส้นนี้ไม่ใช่พอร์ตทดสอบ'}],
      kv: [['ต้องตรงกันสองฝั่ง', 'ความเร็ว FEC และการแบ่งพอร์ต'], ['รอลิงก์ขึ้น', 'ใน API ตั้งได้ ค่าเริ่มต้น 300 วินาที'], ['PRBS', 'ส่งบิตสุ่มบน lane วัด BER ของสาย ไม่ผ่านการส่งต่อเฟรม'], ['traffic', 'ส่งเฟรมจริงผ่าน MAC ชิปสวิตช์ และบัฟเฟอร์ ดูว่าส่งต่อครบไหม']],
      mis: ['ตั้งความเร็วหรือ FEC ไม่ตรงกันสองฝั่ง ลิงก์ไม่ขึ้น แล้วไปโทษสวิตช์', 'กดยึดพอร์ตทับ (force ownership) ทั้งที่คนอื่นกำลังเทสต์อยู่ ทำให้งานเขาพังกลางทาง', 'เอาสาย LAN สั่งงานไปนับเป็นพอร์ตทดสอบ'],
      q: {q: 'ตั้งเครื่องยิงเป็น 800G และเปิด FEC แต่สวิตช์ปิด FEC จะเกิดอะไร', o: ['ลิงก์ขึ้นแต่ช้าลง', 'ลิงก์ไม่ขึ้น', 'เฟรมหายครึ่งหนึ่ง'], a: 1, w: 'ความเร็ว FEC และการแบ่งพอร์ตต้องตั้งให้ตรงกันทั้งสองฝั่ง ไม่อย่างนั้นลิงก์ไม่ขึ้น'}}
  ],
  draw(api) {
    I = api.iso(28, 345, 292);
    const {P, fy, fx, text, pts} = I, c = I.cbox;
    let s = I.grid(-8, 18, -7, 8) + '<g id="pstat"></g><g id="pgui"></g>';
    // PC that drives the generator over the management LAN
    s += c(-6.2, 5.0, 0, 3.4, 1.6, .12, '#3a3f45') + c(-5.6, 5.4, .12, .4, .4, 1.0, '#2b2f34') + c(-6.0, 5.0, 1.1, 3.0, .25, 1.6, '#2b2f34') + fy(5.25, -5.85, -3.15, 1.25, 2.55, 'x45-scr');
    s += text(-4.5, 5.25, 2.7, 'PC สั่งงาน', 'x45-lbl', -8);
    s += `<polygon class="x45-hl" id="hlPc" points="${pts([[-6.4, 4.8, 0], [-2.6, 4.8, 0], [-2.6, 6.8, 0], [-6.4, 6.8, 0]])}"/>`;
    s += `<polyline class="x45-mg" points="${pts(MG)}"/><polyline class="x45-hl" id="hlMg" points="${pts(MG)}"/>`;
    for (let k = 0; k < 3; k++) s += `<circle class="x45-mgd" id="mg${k}" r="3.5" style="opacity:0"/>`;
    // chassis generator with six load modules
    s += '<g id="gch">' + c(0, 0, 0, 5, 3, 6.1, '#3a4045');
    for (let k = 0; k < 9; k++) s += I.line([.4 + k * .5, 3, .08], [.4 + k * .5, 3, .38], 'x45-grill');
    s += fy(3, 1.6, 4.6, .5, .9, 'x45-plate') + text(3.1, 3, .62, 'TRAFFIC GEN', 'x45-pt', 2);
    s += fy(3, .35, .85, .1, .42, 'x45-rj') + text(.6, 3, .1, 'MGMT', 'x45-sb', 14);
    for (let i = 1; i <= 6; i++) {
      const z0 = CZ0(i), z1 = z0 + .74;
      s += `<g id="card${i}">` + (i === 4 ? `<g id="cbody" style="opacity:0">${fx(4.75, 1.4, 3, z0, z1, 'x45-cside')}${I.poly([[.25, 1.4, z1], [4.75, 1.4, z1], [4.75, 3, z1], [.25, 3, z1]], 'x45-ctop')}</g>` : '') + fy(3, .25, 4.75, z0, z1, 'x45-card') + fy(3, .25, .42, z0 + .05, z1 - .05, 'x45-ej') + fy(3, 4.58, 4.75, z0 + .05, z1 - .05, 'x45-ej');
      for (let p = 1; p <= 4; p++) { const x = PXC(p); s += fy(3, x, x + .7, z0 + .12, z1 - .12, 'x45-cage') + fy(3, x + .07, x + .63, z0 + .18, z1 - .18, 'x45-hole') + `<polygon class="x45-plink up" points="${pts([[x + .48, 3, z1 - .1], [x + .62, 3, z1 - .1], [x + .62, 3, z1 - .04], [x + .48, 3, z1 - .04]])}"/>`; }
      s += text(.5, 3, z0 + .25, String(i), 'x45-cn', 0) + `<polygon id="cled${i}" class="x45-cled up" points="${pts([[4.35, 3, z0 + .3], [4.5, 3, z0 + .3], [4.5, 3, z0 + .45], [4.35, 3, z0 + .45]])}"/>` + '</g>';
    }
    s += '</g>';
    // appliance generator (shown in step 2)
    s += '<g id="gap" style="opacity:0">' + c(0, 0, 0, 5, 3, 1.2, '#3a4045');
    for (let p = 0; p < 8; p++) { const x = .4 + (p % 4) * 1.1, z0 = p < 4 ? .62 : .1; s += fy(3, x, x + .85, z0, z0 + .45, 'x45-cage') + fy(3, x + .07, x + .78, z0 + .06, z0 + .39, 'x45-hole') + `<polygon class="x45-plink up" points="${pts([[x + .62, 3, z0 + .4], [x + .78, 3, z0 + .4], [x + .78, 3, z0 + .45], [x + .62, 3, z0 + .45]])}"/>`; }
    s += text(2.5, 1.5, 1.2, 'appliance 8 พอร์ต', 'x45-lbl', -8) + '</g>';
    s += `<polygon class="x45-hl" id="hlAp" points="${pts([[-.2, -.2, 1.2], [5.2, -.2, 1.2], [5.2, 3.2, 1.2], [-.2, 3.2, 1.2]])}"/>`;
    s += '<g class="x45-chonly">' + text(2.5, 1.5, 6.1, 'เครื่องยิง traffic', 'x45-lbl', -10) + '</g>';
    s += `<polygon class="x45-hl" id="hlGen" points="${pts([[0, 3, 0], [5, 3, 0], [5, 3, 6.1], [0, 3, 6.1]])}"/>`;
    s += `<polygon class="x45-hl" id="hlC4" points="${pts([[.15, 3, CZ0(4) - .05], [4.85, 3, CZ0(4) - .05], [4.85, 3, CZ0(4) + .8], [.15, 3, CZ0(4) + .8]])}"/>`;
    // switch under test
    s += c(7, -6, 0, 10, 4, 1.3, '#2c3036');
    for (let i = 0; i < 8; i++) { const x = SX(i); s += fy(-2, x, x + .9, .25, .95, 'x45-cage') + fy(-2, x + .07, x + .83, .32, .88, 'x45-hole') + text(x + .45, -2, 1.3, SWN[i], 'x45-sb', -4); }
    s += text(13, -6, 1.3, 'สวิตช์ที่ทดสอบ (DUT)', 'x45-lbl', -8);
    s += `<polygon class="x45-hl" id="hlSw" points="${pts([[6.8, -6.2, 1.3], [17.2, -6.2, 1.3], [17.2, -1.8, 1.3], [6.8, -1.8, 1.3]])}"/>`;
    // DAC cables with plugs and green pull tabs
    const A = cableA(), B = cableB();
    s += `<polyline class="x45-cab" id="cabA" points="${pts(A)}"/><polyline class="x45-cab" points="${pts(B)}"/>`;
    s += `<polyline class="x45-hl" id="hlCab" points="${pts(A)}"/>`;
    s += `<polygon class="x45-hl" id="hlTx" points="${pts([[PXC(1) - .1, 3, CZ0(2) + .05], [PXC(1) + .8, 3, CZ0(2) + .05], [PXC(1) + .8, 3, CZ0(2) + .7], [PXC(1) - .1, 3, CZ0(2) + .7]])}"/>`;
    s += `<polygon class="x45-hl" id="hlRx" points="${pts([[PXC(2) - .1, 3, CZ0(2) + .05], [PXC(2) + .8, 3, CZ0(2) + .05], [PXC(2) + .8, 3, CZ0(2) + .7], [PXC(2) - .1, 3, CZ0(2) + .7]])}"/>`;
    for (const [n, a] of [['', A[0]], ['', B[B.length - 1]], ['tabA', A[A.length - 1]], ['', B[0]]]) { const [x, y] = I.P(...a); s += `<rect class="x45-tab"${n ? ` id="${n}"` : ''} x="${(x - 4).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="8" height="6" rx="1"/>`; }
    s += '<g class="x45-chonly">' + text(PXC(1) + .35, 3, CZ0(2) + .74, 'Tx', 'x45-sb', -3) + text(PXC(2) + .35, 3, CZ0(2) + .74, 'Rx', 'x45-sb', -3) + '</g>';
    s += `<polygon id="pmark" points="0,0"/>`;
    for (let k = 0; k < NF; k++) s += `<g class="x45-fr" id="fr${k}" style="opacity:0"><rect x="-7" y="-5" width="14" height="10" rx="2"/></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hl(api, []); reset(); setCable(api, 0); flow = {on: false, lose: false, mgmt: k === 3, rate: 1};
    S.form = 'chassis'; showForm(api); markPort(api, 0, 0); api.q('#card4').removeAttribute('transform');
    Tside = {s: 0, f: 0, p: 0}; Wside = {s: 0, f: 0, p: 0}; waitS = 0; swFan = 0; S.link = true; paintLink(api);
    if (k === 0) { S.tx = 0; S.rx = 0; }
    pnlStats(api); pnlGui(api);
    api.cardB('อ่านเครื่องยิงให้เป็น', '', `<div class="kv" style="padding:8px 16px 14px">${[['ตอนนี้ดูอะไร', ['เฟรมที่ส่งเทียบกับเฟรมที่รับ', 'ชนิดของเครื่องและจำนวนพอร์ต', 'ชื่อพอร์ต chassis / การ์ด / พอร์ต', 'ลิงก์ขึ้นไหม และใครจองพอร์ตอยู่'][k]], ['แผงซ้ายบน', 'สถิติ Tx Rx และเฟรมที่หาย'], ['แผงขวาบน', 'หน้าจอ PC ที่สั่งงานผ่าน MGMT']].map(([a, b]) => `<div>${E(a)}</div><div>${E(b)}</div>`).join('')}</div>`);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    if (k === 0 || k === 2) flow.on = true;
    if (k === 1) flow.mgmt = true;
    await ambient(api);
    flow.on = false; flow.mgmt = false; api.qa('.x45-fr').forEach(e => { e.style.opacity = 0; });
    api.chip(null); hl(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { flow.mgmt = true; fire(ambient(api)); hl(api, ['hlGen', 'hlSw']); }
      if (i === 1) { hl(api, ['hlTx', 'hlRx']); markPort(api, 2, 1); }
      if (i === 2) { hl(api, ['hlCab']); markPort(api, 0, 0); }
      if (i === 3) { hl(api, []); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ต่อสายแล้วยิงเอง', run: 'เริ่มยิง',
    photos: [{f: 'qsfp_cables_plugged.jpg', t: 'ก่อนยิง ให้เช็กว่าสายแต่ละเส้นเสียบเข้าสุดในช่องที่ใบงานบอก และติดป้ายไว้ทั้งสองปลาย'}, {f: 'dac_qsfp_twinax.jpg', t: 'สาย DAC หนึ่งเส้นมีหัว QSFP สองข้าง ปลายหนึ่งเข้าพอร์ตเครื่องยิง อีกปลายเข้าพอร์ตสวิตช์'}],
    say: ['ในห้องทดลองนี้ คุณต้องต่อเครื่องยิงเข้าสวิตช์และยิง 1,000,000 เฟรมตามใบงาน',
      'เลือกพอร์ตที่จะใช้ส่ง ดูให้ดีว่าพอร์ตไหนคนอื่นจองอยู่ และพอร์ตไหนเป็นแค่พอร์ตสั่งงาน',
      'จากนั้นเลือกว่าสายเสียบเข้าพอร์ตไหนของสวิตช์ และตั้งความเร็วกับ FEC ของทั้งสองฝั่ง',
      'กดเริ่มยิงแล้วดูว่าลิงก์ขึ้นไหม เฟรมวิ่งครบไหม และห้องทดลองจะบอกว่าพลาดตรงไหน'],
    enter(api) {
      api.chip(null); hl(api, []); reset(); setCable(api, 0); flow = {on: false, lose: false, mgmt: false, rate: 1}; labRes = null;
      S.form = 'chassis'; showForm(api); markPort(api, 0, 0); S.link = true; paintLink(api); pnlStats(api, 'กดเริ่มยิงเพื่อส่ง 1,000,000 เฟรม'); pnlGui(api);
      api.cardB('ใบงานตัวอย่าง', '', `<div class="kv" style="padding:8px 16px 14px"><div>Tx</div><div>${IP}/2/1 → Eth0</div><div>Rx</div><div>Eth8 → ${IP}/2/2</div><div>ค่าตั้ง</div><div>800G และเปิด FEC ทั้งสองฝั่ง</div><div>จำนวน</div><div>1,000,000 เฟรม 64 ไบต์</div></div>`);
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); labRes = null; api.side(labSide(api)); reset(); setCable(api, LJ.cab === 'Eth16' ? 2 : 0); S.link = true;
      const fail = (head, body, c) => { labRes = {ok: false, head, body}; api.side(labSide(api)); if (c) chipAt(api, ...c); };
      flow = {on: false, lose: false, mgmt: true, rate: 1};
      hl(api, ['hlMg']); pnlGui(api, LJ.tx === '3/1' ? 2 : LJ.tx === '2/1' ? 0 : null, 'PC จองพอร์ตผ่าน MGMT ...');
      await ambient(api, () => false);
      if (LJ.tx === 'mgmt') { pnlStats(api, 'พอร์ต MGMT ไม่ใช่พอร์ตทดสอบ ไม่มีเฟรมทดสอบออก'); return fail('เลือกพอร์ต MGMT เป็นพอร์ตส่ง', 'พอร์ต MGMT ใช้สั่งงานเท่านั้น เฟรมทดสอบวิ่งเฉพาะพอร์ตทดสอบที่ต่อกับสวิตช์', [[.6, 3, .3], 0, -26, 'MGMT ไม่ใช่พอร์ตทดสอบ', 'bad']); }
      if (LJ.tx === '3/1') {
        markPort(api, 3, 1);
        if (LJ.force) { pnlGui(api, 2, 'ยึดพอร์ต 3/1 ทับคนอื่นแล้ว งานของเขาหยุดกลางทาง'); return fail('ยึดพอร์ตทับคนอื่น', 'พอร์ต 3/1 มีคนกำลังเทสต์อยู่ การ force ownership ทำให้งานของเขาพังกลางทาง และพอร์ตนี้ก็ไม่ใช่พอร์ตในใบงาน', [PC_(3, 1), 30, -40, 'งานของคนอื่นพัง', 'bad']); }
        pnlGui(api, 2, 'จองไม่ได้ พอร์ตนี้คนอื่นจองอยู่'); return fail('จองพอร์ตไม่ได้', 'พอร์ต 3/1 มีคนอื่นจองอยู่ และไม่ใช่พอร์ตในใบงาน ให้ใช้ 2/1 ตามใบงาน หรือถามพี่ที่หน้างาน', [PC_(3, 1), 30, -40, 'คนอื่นจองอยู่', 'may']);
      }
      markPort(api, 2, 1); hl(api, ['hlTx', 'hlRx']);
      S.link = LJ.ts === LJ.ws && LJ.tf === LJ.wf; paintLink(api); pnlGui(api, 0, S.link ? 'ลิงก์ขึ้นครบ เริ่มส่ง' : 'รอลิงก์ขึ้น ...');
      if (!S.link) {
        for (let s = 0; s <= 300; s += 20) { pnlStats(api, `รอลิงก์ขึ้น ${s} / 300 วินาที`); await api.sleep(160); }
        return fail('ลิงก์ไม่ขึ้นภายใน 300 วินาที', `ค่าที่ตั้งสองฝั่งไม่ตรงกัน (${[LJ.ts !== LJ.ws && 'ความเร็ว', LJ.tf !== LJ.wf && 'FEC'].filter(Boolean).join(' และ ')}) แก้ค่าที่ตั้งก่อน อย่าเพิ่งโทษสวิตช์`, [SC(0), 0, -30, 'ลิงก์ไม่ขึ้น', 'bad']);
      }
      setCable(api, LJ.cab === 'Eth16' ? 2 : 0);
      flow.on = true; flow.rate = 5; S.target = LJ.n;
      await ambient(api, () => S.tx < S.target);
      await api.sleep(400); flow.on = false; api.qa('.x45-fr').forEach(e => { e.style.opacity = 0; }); pnlStats(api);
      if (LJ.cab === 'Eth16') return fail('สถิติที่ได้เป็นของคู่อื่น', 'สายจาก Tx เสียบที่ Eth16 แทน Eth0 ตามใบงาน ตัวเลขจึงไม่ใช่ของคู่ Eth0 กับ Eth8 ให้เช็กชื่อพอร์ตกับใบงานและติดป้ายสายทั้งสองปลาย', [SC(2), 0, -30, 'เสียบผิดพอร์ต', 'bad']);
      labRes = {ok: true, head: 'ส่งครบ รับครบ ตามใบงาน', body: `ส่ง ${n0(S.tx)} เฟรม รับคืน ${n0(S.rx)} เฟรม ไม่มีเฟรมหาย เสร็จแล้วอย่าลืมปล่อยพอร์ตคืน`};
      chipAt(api, SWP, 0, -30, 'ไม่มีเฟรมหาย'); hl(api, []); api.side(labSide(api));
    }
  }
});
}
