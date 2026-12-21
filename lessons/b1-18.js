/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 18 สวิตช์ 800G: breakout DOM FEC snake test
   Facts: TestBench/handbook/summary/p18_switch.py, p17_inside.py, summary4/p16_optic.py
   Real computation in the page: Ethernet FCS (CRC-32), IPv4 header checksum, dBm -> mW,
   RS(544,514) correct-up-to-15-symbols rule, frames per second at line rate. */
{
const E = TDX.api.esc;
/* ---------- maths ---------- */
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const hex = (n, w = 2) => n.toString(16).padStart(w, '0');
const ip4 = s => { const p = s.trim().split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x < 256) ? p.map(Number) : null; };
function buildFrame(src, dst, msg) {
  const data = [...new TextEncoder().encode(msg)].slice(0, 32);
  const udpLen = 8 + data.length, ipLen = 20 + udpLen;
  const ip = [0x45, 0, ipLen >> 8, ipLen & 255, 0x1c, 0x46, 0x40, 0, 64, 17, 0, 0, ...src, ...dst];
  let s = 0; for (let i = 0; i < 20; i += 2) s += (ip[i] << 8) + ip[i + 1];
  while (s >> 16) s = (s & 0xffff) + (s >> 16);
  const cs = ~s & 0xffff; ip[10] = cs >> 8; ip[11] = cs & 255;
  const parts = [['md', [2, 0, 0, 0, 0, 2]], ['ms', [2, 0, 0, 0, 0, 1]], ['ty', [8, 0]], ['ih', ip.slice(0, 12)], ['is', ip.slice(12, 16)], ['id', ip.slice(16, 20)], ['ud', [0xC0, 0, 0, 7, udpLen >> 8, udpLen & 255, 0, 0]], ['da', data]];
  const b = [], k = [];
  for (const [t, a] of parts) for (const x of a) { b.push(x); k.push(t); }
  while (b.length < 60) { b.push(0); k.push('pd'); }
  const f = crc32(b);
  const fcs = [f & 255, f >>> 8 & 255, f >>> 16 & 255, f >>> 24 & 255];
  return {b: [...b, ...fcs], k: [...k, 'fc', 'fc', 'fc', 'fc'], crc: f, ipcs: cs};
}
const fps = (gbps, size) => gbps * 1e9 / ((size + 20) * 8); // +20 B preamble and gap on the wire
const sci = n => { const e = Math.floor(Math.log10(n)); return `${(n / 10 ** e).toFixed(2)} × 10<sup>${e}</sup>`; };

/* ---------- layout ---------- */
let I;
const px = i => 1 + i * 2.15, pc = i => [px(i) + .75, 5, .75];
const ASIC = [9, 2.5, 1.95];
const G_OUT = [-4.3, 6, .9], G_IN = [-6.4, 6, .9];
const NAMES = [0, 8, 16, 24, 32, 40, 48, 56].map(n => 'Eth' + n);
const loop = (i, j, y) => [pc(i), [px(i) + .75, y, .12], [px(j) + .75, y, .12], pc(j)];
const CAB = {
  g0: [G_OUT, [-4.3, 7.4, .12], [px(0) + .75, 7.4, .12], pc(0)],
  c12: loop(1, 2, 6.4), c34: loop(3, 4, 6.4), c56: loop(5, 6, 6.4),
  g7: [pc(7), [px(7) + .75, 8.4, .12], [-6.4, 8.4, .12], G_IN]
};
// the frame's whole trip, as 3D points; index of each arrival
function snake() {
  const pts = [...CAB.g0], mark = {0: pts.length - 1};
  const hop = (i, j, cab) => { pts.push(ASIC, pc(j)); if (cab) { pts.push(...CAB[cab].slice(1)); mark[j + 1] = pts.length - 1; } };
  hop(0, 1, 'c12'); hop(2, 3, 'c34'); hop(4, 5, 'c56'); pts.push(ASIC, pc(7)); pts.push(...CAB.g7.slice(1)); mark.g = pts.length - 1;
  return {pts, mark};
}

/* ---------- state ---------- */
const BO = [['1 × 800G', 1], ['2 × 400G', 2], ['4 × 200G', 4], ['8 × 100G', 8]];
let bo = 1, lanes = [-2.1, -1.8, -13.2, -2.4, -1.9, -2.0, -2.6, -1.7], fecN = 6, fsize = 64, gspeed = 800;
let src = '10.0.0.1', dst = '10.0.0.2', msg = 'TB snake test', dirt = 2, burst = 1;
const DIRT = [['สะอาด', 0, 0], ['สกปรกนิดหน่อย', 2, 8], ['สกปรก', 12, 19], ['สกปรกมาก', 20, 28]];
let C, inflight = 0;
const zero = () => { C = {g: {tx: 0, rx: 0}}; [0, 2, 4, 6].forEach(i => C[i] = {ok: 0, err: 0, cor: 0, unc: 0}); };
zero();

function counters(api) {
  const row = i => `<tr class="${C[i].err ? 'bad' : ''}"><td>${NAMES[i]}</td><td>${C[i].ok}</td><td class="${C[i].err ? 'hot' : ''}">${C[i].err}</td><td>${C[i].cor}</td><td class="${C[i].unc ? 'hot' : ''}">${C[i].unc}</td></tr>`;
  api.cardB('ตัวนับของพอร์ตฝั่งรับ', 'ภาพอย่างง่าย ให้ 1 เฟรม = 1 codeword', `<div class="mes"><table class="ctr"><thead><tr><th>พอร์ต</th><th>RX_OK</th><th>RX_ERR</th><th>FEC_CORR</th><th>FEC_UNCORR</th></tr></thead><tbody>
    ${[0, 2, 4, 6].map(row).join('')}<tr class="gen"><td>เครื่องยิง</td><td colspan="4">ส่ง ${C.g.tx} รับคืน ${C.g.rx}${!inflight && C.g.tx > C.g.rx ? `, <b class="hot">เฟรมหาย ${C.g.tx - C.g.rx}</b>` : ''}</td></tr></tbody></table></div>`);
}

/* ---------- step cards (real interactions) ---------- */
function cardBreakout(api) {
  const n = BO[bo][1], per = 8 / n, cols = ['#2440c4', '#1d9a57', '#c27a00', '#b8326b', '#5b4bd1', '#0f8a8a', '#8a5a00', '#d23a3a'];
  api.cardA('แบ่งพอร์ต (breakout)', 'กดเลือกโหมด', `<div class="defs">${BO.map((b, i) => `<button data-b="${i}" aria-pressed="${i === bo}">${b[0]}</button>`).join('')}</div>
   <div class="lanes">${Array.from({length: 8}, (_, l) => `<span style="--c:${cols[Math.floor(l / per)]}"><b>lane ${l + 1}</b><small>พอร์ตย่อย ${Math.floor(l / per) + 1}</small></span>`).join('')}</div>
   <p class="defnote">${n} พอร์ตย่อย × ${per} lane × 100G = <b>${n} × ${800 / n}G</b><br><code>sudo config interface breakout Ethernet0 '${n}x${800 / n}G' -y</code><br>อุปกรณ์อีกฝั่งของสายต้องตั้งแบบเดียวกัน ส่วนชื่อโหมดที่ใช้ได้ขึ้นกับรุ่นของสวิตช์</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-b]'); if (b) { bo = +b.dataset.b; cardBreakout(api); } };
}
const st = v => v < -16 ? ['alarm', 'bad'] : v < -12 ? ['warning', 'may'] : ['ปกติ', 'ok'];
function cardDom(api) {
  const x = v => Math.max(2, Math.min(100, (v + 20) / 25 * 100)), mw = v => 10 ** (v / 10);
  const v = lanes[2], [sn, sc] = st(v);
  api.cardA('DOM ของโมดูล Eth32', 'ค่าตัวอย่าง', `<div class="dom">${lanes.map((v, l) => `<div class="${l === 2 ? 'me' : ''}"><span>Rx${l + 1}</span><i><b style="width:${x(v)}%" class="${st(v)[1]}"></b><u style="left:${x(-12)}%"></u><u style="left:${x(-16)}%"></u></i><em>${v.toFixed(1)}</em></div>`).join('')}</div>
   <label class="sl">Rx3 <input id="rx3" type="range" min="-22" max="3" step="0.1" value="${v}"> <b>${v.toFixed(1)} dBm = ${mw(v) < .01 ? mw(v).toExponential(2) : mw(v).toFixed(3)} mW</b> ${api.res(sn, sc)}</label>
   <div class="defs" style="padding-top:0"><button id="clean">ส่อง เช็ด แล้วเสียบใหม่</button></div>
   <p class="defnote">เส้นประคือเกณฑ์ warning ต่ำ −12 และ alarm ต่ำ −16 (ค่าตัวอย่าง) เกณฑ์จริงเก็บอยู่ในโมดูลแต่ละรุ่น</p>`);
  api.A.oninput = e => { if (e.target.id === 'rx3') { lanes[2] = +e.target.value; cardDom(api); document.getElementById('rx3').focus(); } };
  api.A.onclick = e => { if (e.target.closest('#clean')) { lanes[2] = -2.3; cardDom(api); } };
}
function cwGrid(err, ok, nFrame) {
  let s = '';
  for (let i = 0; i < 544; i++) s += `<i class="${err.has(i) ? (ok ? 'fix' : 'bad') : ''} ${i < (nFrame || 0) ? 'fr' : ''}"></i>`;
  return `<div class="cw">${s}</div>`;
}
const pick = (n, max) => { const s = new Set(); while (s.size < Math.min(n, max)) s.add(Math.floor(Math.random() * max)); return s; };
function cardFec(api) {
  const ok = fecN <= 15, err = pick(fecN, 544);
  api.cardA('codeword RS(544,514)', '544 สัญลักษณ์ × 10 บิต', `${cwGrid(err, ok)}
   <label class="sl">สัญลักษณ์ที่ผิด <input id="fecn" type="range" min="0" max="24" value="${fecN}"> <b>${fecN}</b> ${ok ? api.res(fecN ? 'ซ่อมได้' : 'ไม่มีที่ผิด', 'ok') : api.res('ซ่อมไม่ได้', 'bad')}</label>
   <p class="defnote">${ok ? `FEC แก้ได้ ${fecN} สัญลักษณ์ ตัวนับ <b>FEC_CORR +1</b> และ codeword นี้ถูกนับใน BIN ${fecN}${fecN >= 12 ? ' <b>ซึ่งใกล้ขอบ 15 แล้ว</b>' : ''}` : `ผิดเกิน 15 สัญลักษณ์ ตัวนับ <b>FEC_UNCORR +1</b> และข้อมูลที่ผิดจะหลุดไปถึงขั้นตรวจ CRC ของเฟรม`}</p>`);
  api.A.oninput = e => { if (e.target.id === 'fecn') { fecN = +e.target.value; cardFec(api); document.getElementById('fecn').focus(); } };
}
function cardRate(api) {
  const f = fps(gspeed, fsize);
  api.cardA('เฟรมต่อวินาทีที่ความเร็วเต็ม', 'คำนวณจริง', `<div class="defs">${[64, 128, 512, 1518].map(s => `<button data-s="${s}" aria-pressed="${s === fsize}">${s} B</button>`).join('')}${[400, 800].map(g => `<button data-g="${g}" aria-pressed="${g === gspeed}">${g}G</button>`).join('')}</div>
   <div class="big">${sci(f)} <small>เฟรม/วินาที</small></div>
   <p class="defnote">${gspeed}G ÷ ((${fsize} + 20 ไบต์ของหัวเฟรมและช่องว่างบนสาย) × 8 บิต)<br>ถ้ารันรอบละ 60 วินาที จะได้ ${sci(f * 60)} เฟรมต่อพอร์ต<br>เฟรม 64 ไบต์หนักที่สุดสำหรับชิป เพราะมีจำนวนเฟรมต่อวินาทีมากที่สุด</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s],[data-g]'); if (!b) return; if (b.dataset.s) fsize = +b.dataset.s; else gspeed = +b.dataset.g; cardRate(api); };
}
const CARDS = [cardBreakout, cardDom, cardFec, cardRate];

/* ---------- scene bits ---------- */
const P3 = a => a.map(p => I.P(...p));
const on = (api, sel, v) => api.qa(sel).forEach(e => e.classList.toggle('on', v));
function dirty(api, v) { api.q('#c34').classList.toggle('dirty', v); api.q('#smudge').style.opacity = v ? 1 : 0; }
async function sendFrame(api, g, fate, label) {
  const {pts, mark} = snake(), S = P3(pts);
  g.style.opacity = 1; g.querySelector('text').textContent = label || 'เฟรม'; g.classList.remove('bad');
  const seg = async (a, b, ms) => api.along(g, S.slice(a, b + 1), ms, true);
  await seg(0, mark[0]); C[0].ok++; counters(api);
  await seg(mark[0], mark[2]); C[2].ok++; counters(api);
  await seg(mark[2], mark[4]);
  if (fate.unc) {
    C[4].err++; C[4].unc++; counters(api); g.classList.add('bad'); g.querySelector('text').textContent = 'CRC ผิด';
    await api.sleep(500); g.style.opacity = 0; return false;
  }
  if (fate.n) C[4].cor++;
  C[4].ok++; counters(api);
  await seg(mark[4], mark[6]); C[6].ok++; counters(api);
  await seg(mark[6], mark.g); C.g.rx++; counters(api);
  g.style.opacity = 0; return true;
}

/* ---------- lab: real frame ---------- */
let F = buildFrame(ip4(src), ip4(dst), msg), last = null;
const KN = {md: 'MAC ปลายทาง', ms: 'MAC ต้นทาง', ty: 'type 0800 คือ IPv4', ih: 'IP header', is: 'IP ต้นทาง', id: 'IP ปลายทาง', ud: 'UDP', da: 'ข้อมูล', pd: 'ไบต์เติมให้ครบ 60', fc: 'FCS (CRC-32)'};
function labCard(api, note) {
  F = buildFrame(ip4(src) || [10, 0, 0, 1], ip4(dst) || [10, 0, 0, 2], msg);
  const bytes = F.b.map((x, i) => `<i class="${F.k[i]} ${last && last.flip.has(i) ? 'flip' : ''}" title="${KN[F.k[i]]}">${hex(x)}</i>`).join('');
  api.cardA('เฟรมที่จะยิง', `${F.b.length} ไบต์ คำนวณ CRC จริง`, `<div class="fin">
     <label>IP ต้นทาง<input id="fsrc" value="${E(src)}" inputmode="decimal" autocomplete="off"></label>
     <label>IP ปลายทาง<input id="fdst" value="${E(dst)}" inputmode="decimal" autocomplete="off"></label>
     <label class="w">ข้อความ<input id="fmsg" value="${E(msg)}" maxlength="32" autocomplete="off"></label></div>
   ${!ip4(src) || !ip4(dst) ? '<p class="defnote"><b class="hot">IP ต้องเป็นเลข 4 ชุด แต่ละชุด 0–255</b> ระหว่างนี้จะใช้ค่าเดิมไปก่อน</p>' : ''}
   <div class="bytes">${bytes}</div>
   <div class="keys">${Object.entries(KN).map(([k, v]) => `<span class="${k}">${v}</span>`).join('')}</div>
   <p class="defnote">IP checksum <code>${hex(F.ipcs, 4)}</code> และ FCS <code>${hex(F.crc, 8)}</code> ลองแก้ข้อความแค่ตัวเดียว แล้ว FCS จะเปลี่ยนทั้งชุด</p>
   <div class="row2"><label>ไฟเบอร์ Eth24 → Eth32 <select id="fdirt">${DIRT.map((d, i) => `<option value="${i}" ${i === dirt ? 'selected' : ''}>${d[0]}${d[2] ? ` (ผิด ${d[1]}–${d[2]} สัญลักษณ์)` : ''}</option>`).join('')}</select></label>
   <label>จำนวนที่ยิง <select id="fburst"><option value="1" ${burst === 1 ? 'selected' : ''}>1 เฟรม</option><option value="10" ${burst === 10 ? 'selected' : ''}>10 เฟรม</option></select></label></div>`);
  api.A.oninput = e => {
    const id = e.target.id;
    if (id === 'fsrc') src = e.target.value; else if (id === 'fdst') dst = e.target.value; else if (id === 'fmsg') msg = e.target.value; else return;
    const pos = e.target.selectionStart; last = null; labCard(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos);
  };
  api.A.onchange = e => {
    if (e.target.id === 'fdirt') { dirt = +e.target.value; dirty(api, dirt > 0); }
    if (e.target.id === 'fburst') burst = +e.target.value;
  };
}
function fate() {
  const [, a, b] = DIRT[dirt], n = a + Math.floor(Math.random() * (b - a + 1));
  const bits = F.b.length * 8, nSym = Math.floor(bits / 10), err = pick(n, nSym);
  const rx = F.b.slice(), flip = new Set();
  if (n > 15) for (const s of err) { const bit = s * 10 + Math.floor(Math.random() * 10), by = bit >> 3; rx[by] ^= 1 << (bit & 7); flip.add(by); }
  const body = rx.slice(0, -4), got = crc32(body), sent = rx.slice(-4).reduce((a, x, i) => a + x * 2 ** (8 * i), 0);
  return {n, unc: n > 15, err, nSym, flip, got, sent: F.crc, rxFcs: sent, match: got === sent};
}
function labSide(api, r) {
  if (!r) return `<div class="blk stepc"><h3><i>⚡</i>ยิงเฟรมจริงผ่าน snake</h3><p>หน้านี้ประกอบเฟรม Ethernet จริง และคำนวณ <b>IP checksum กับ CRC-32</b> จริง ไฟเบอร์ที่สกปรกทำให้สัญลักษณ์บนสายผิด FEC ซ่อมได้ไม่เกิน 15 สัญลักษณ์ ถ้าเกินนั้น ปลายทางจะคำนวณ CRC แล้วได้ค่าไม่ตรง</p></div>
    <div class="blk"><p>ตั้งความสกปรกของไฟเบอร์ Eth24 → Eth32 แล้วกด <b>ยิงเฟรม</b> เพื่อดูว่าตัวนับขึ้นที่พอร์ตไหน</p></div>`;
  return `<div class="blk stepc"><h3><i>${r.unc ? '✕' : '✓'}</i>${r.unc ? 'ซ่อมไม่ได้ Eth32 จึงทิ้งเฟรมนี้' : r.n ? 'FEC ซ่อมได้ เฟรมจึงผ่าน' : 'สายสะอาด เฟรมผ่านทุกพอร์ต'}</h3>
    <p>ไฟเบอร์ทำให้สัญลักษณ์ใน codeword ผิด <b>${r.n}</b> ตัว ${r.unc ? 'ซึ่งเกิน 15 FEC จึงซ่อมไม่ได้ และบิตที่ผิดหลุดไปถึงเฟรม' : r.n ? 'ซึ่งไม่เกิน 15 FEC จึงซ่อมกลับเป็นข้อมูลเดิมได้ก่อนถึงขั้นตรวจ CRC' : ''}</p></div>
    <div class="blk">${cwGrid(r.err, !r.unc, r.nSym)}<p class="sample" style="margin-top:6px">ช่องสีจางคือส่วนที่เฟรมนี้ใช้ (${r.nSym} สัญลักษณ์) สีเขียวคือซ่อมแล้ว สีแดงคือซ่อมไม่ได้</p></div>
    <div class="blk"><div class="kv"><div>FCS ที่ส่งมา</div><div><code>${hex(r.sent, 8)}</code></div><div>Eth32 คำนวณได้</div><div><code>${hex(r.unc ? r.got : r.sent, 8)}</code> ${r.unc ? (r.match ? api.res('ตรงโดยบังเอิญ', 'may') : api.res('ไม่ตรง', 'bad')) : api.res('ตรง', 'ok')}</div>
    <div>ตัวนับ</div><div>${r.unc ? '<b class="hot">Eth32: RX_ERR +1 และ FEC_UNCORR +1</b>' : r.n ? 'Eth32: FEC_CORR +1 และ RX_OK +1' : 'RX_OK +1 ทุกพอร์ต'}</div></div></div>
    ${r.unc ? '<div class="blk miss"><h4>ไล่หาสาเหตุต่ออย่างไร</h4><ul><li>RX_ERR ขึ้นที่ Eth32 แปลว่าต้นเหตุอยู่ได้ตลอด <b>ทางจาก Eth24 ผ่านสายมาถึง Eth32</b></li><li>อ่าน DOM และ FEC <b>ทั้งสองปลาย</b> ส่องและเช็ดหัวไฟเบอร์ แล้วรันซ้ำ</li><li>จดตัวนับไว้ก่อนล้างด้วย <code>sonic-clear counters</code></li></ul></div>' : ''}`;
}

/* ---------- motion that follows the teacher ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const LCOL = ['#f0ac18', '#1d9a57', '#c27a00', '#b8326b', '#5b4bd1', '#0f8a8a', '#8a5a00', '#d23a3a'];
let MODE = -1, ph = 0, laneGroups = 0, lockPk = new Set();
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
const LANEP = () => Array.from({length: 8}, (_, l) => P3([[px(0) + .15 + l * .17, 5, .75], [px(0) + .15 + l * .17, 3.2, 1.6], [8 + l * .3, 2.5, 1.95]]));
const LIGHT = () => [['c34', 0], ['c34', .33], ['c34', .66], ['c12', .2], ['c12', .7], ['c56', .1], ['c56', .55], ['g0', .4]].map(([c, o]) => [P3(CAB[c]), o, c]);
// one frame: step 0 lanes stream into the ASIC, step 1 light runs on the fibres (lane 3 dim while dirty)
function frame(api, dt) {
  ph += dt * 0.00045;
  if (MODE === 0) {
    const P = LANEP(), per = 8 / BO[laneGroups][1];
    for (let l = 0; l < 8; l++) { const e = api.q('#ln' + l); e.classList.add('on'); e.style.fill = LCOL[Math.floor(l / per)]; api.at(e, ptAt(P[l], (ph * 1.6 + l * .125) % 1)); }
  } else if (MODE === 1) {
    const dirtyNow = api.q('#c34').classList.contains('dirty');
    LIGHT().forEach(([pts, o, c], l) => { const e = api.q('#ln' + l); e.classList.add('on'); e.style.fill = ''; e.style.opacity = c === 'c34' && l === 2 && dirtyNow ? .25 : ''; api.at(e, ptAt(pts, (ph + o) % 1)); });
  }
}
async function glow(api, ms) { MODE = 1; let last = 0; try { await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); } finally { MODE = -1; lanesOff(api); } }
function lanesOff(api) { api.qa('.lane').forEach(e => { e.classList.remove('on'); e.style.fill = ''; e.style.opacity = ''; }); }
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
// step 2: frames keep crossing the dirty fibre into Eth32 and FEC repairs them; step 3: frames keep running the whole snake
async function fecStream(api) {
  let n = 0;
  do {
    const id = 3 + n % 3; n++;
    const g = api.q('#pk' + id), bad = 1 + Math.floor(Math.random() * 8);
    g.style.opacity = 1; g.classList.add('bad'); g.querySelector('text').textContent = `ผิด ${bad}`;
    await api.along(g, P3(CAB.c34), 1300, true);
    await api.along(g, P3([pc(4), ASIC]), 700, true);
    g.classList.remove('bad'); g.querySelector('text').textContent = 'ซ่อมแล้ว'; C[4].cor++; C[4].ok++; counters(api);
    await api.sleep(400); g.style.opacity = 0;
  } while (talking());
}
async function snakeStream(api) {
  let n = 0;
  do {
    const ids = [3, 4, 5, 6].filter(i => !lockPk.has(i));
    await Promise.all(ids.map(async (id, j) => { await api.sleep(j * 650); C.g.tx++; counters(api); return sendFrame(api, api.q('#pk' + id), {n: 0}, 'เฟรม 64 B'); }));
    n++;
  } while (talking());
}
const hp = (api, ids) => { on(api, '.hlp', false); ids.forEach(i => api.q(i)?.classList.add('on')); };
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
const cabOn = (api, ids) => api.qa('.cab').forEach(e => e.classList.toggle('lit', ids.includes(e.id)));
const CUE18 = [
  [a => { fire((async () => { for (let i = 0; i < 8; i++) { hp(a, ['#hp' + i]); await a.sleep(260); } hp(a, ['#hp0']); })()); chipP(a, pc(3), 0, -80, 'ในภาพ 8 จาก 64 พอร์ต'); },
   a => { hp(a, ['#hp0']); MODE = 0; chipP(a, pc(0), 30, -70, '800G = 8 lane'); },
   a => { hp(a, ['#hp0', '#hasic']); chipP(a, pc(0), 30, -70, 'แต่ละจุดคือหนึ่ง lane วิ่งเข้า ASIC'); },
   a => { chipP(a, pc(0), 30, -70, '8 lane × 100G PAM4 = 800G'); },
   a => { laneGroups = 1; chipP(a, pc(0), 30, -70, 'breakout 2 × 400G: พอร์ตย่อยละ 4 lane'); },
   a => { fire((async () => { for (const g of [0, 1, 2, 3, 1]) { laneGroups = g; chipP(a, pc(0), 30, -70, `breakout ${BO[g][0]}`); await a.sleep(1100); } laneGroups = bo; })()); },
   a => { hp(a, ['#hp0']); cabOn(a, ['g0']); chipP(a, G_OUT, 20, -70, 'อีกฝั่งของสายต้องตั้ง breakout แบบเดียวกัน', 'may'); }],
  [a => { MODE = 1; cabOn(a, ['c34']); chipP(a, pc(4), 24, -64, 'ไฟเบอร์ส่งข้อมูลเป็นแสง เข้าโมดูลในพอร์ต'); },
   a => { hp(a, ['#hp4']); chipP(a, pc(4), 24, -64, 'DOM: โมดูลวัดแสงขาเข้าของตัวเอง'); },
   a => { chipP(a, pc(4), 24, -64, '0 dBm = 1 mW · ลบ 3 dB ≈ เหลือครึ่ง'); },
   a => { cabOn(a, []); dirty(a, true); hp(a, ['#hp4']); chipP(a, pc(4), 24, -64, 'Eth32: สายเส้นประแดง หัวไฟเบอร์สกปรก', 'bad'); },
   a => { lanes[2] = -13.2; cardDom(a); chipP(a, pc(4), 24, -64, 'Rx3 −13.2 dBm อยู่ในช่วง warning', 'may'); },
   a => { chipP(a, pc(4), 24, -64, 'ส่อง เช็ด เสียบใหม่'); fire(a.sleep(1600).then(() => { dirty(a, false); lanes[2] = -2.3; cardDom(a); chipP(a, pc(4), 24, -64, 'ค่ากลับมาเป็น −2.3 dBm'); })); },
   a => { hp(a, ['#hp4']); chipP(a, pc(4), 24, -64, 'ห้ามมองเข้าช่องโมดูล แสงอินฟราเรดมองไม่เห็น', 'bad'); },
   a => { chipP(a, pc(4), 24, -64, 'lane เดียวต่ำ: ส่อง เช็ด แล้วส่องซ้ำก่อน'); }],
  [a => { hp(a, ['#hp4', '#hasic']); const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, 'FEC แก้ข้อมูลที่ผิดระหว่างทาง'); },
   a => { const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, '1 codeword = 544 สัญลักษณ์ × 10 บิต'); },
   a => { dirty(a, true); lockPk.add(0); const g = a.q('#pk0'); g.style.opacity = 1; g.classList.add('bad'); g.querySelector('text').textContent = 'ผิด 6 สัญลักษณ์'; fire(a.along(g, P3(CAB.c34), 1600)); },
   a => { const g = a.q('#pk0'); a.q('#hasic').classList.add('on'); fire(a.along(g, P3([pc(4), ASIC]), 900).then(() => { g.classList.remove('bad'); g.querySelector('text').textContent = 'ซ่อมแล้ว'; const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, 'FEC แก้ได้ 6 สัญลักษณ์'); })); },
   a => { C[4].cor++; C[4].ok++; counters(a); a.q('#pk0').style.opacity = 0; const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, 'Eth32 FEC_CORR +1 ขึ้นได้เป็นปกติ'); },
   a => { const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, 'RS(544,514) ซ่อมได้ไม่เกิน 15 ถ้าเกินเป็น FEC_UNCORR', 'may'); },
   a => { fire((async () => { for (let v = 6; v <= 16; v++) { fecN = v; cardFec(a); const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, `ผิด ${v} สัญลักษณ์: ${v <= 15 ? 'ซ่อมได้' : 'ซ่อมไม่ได้'}`, v <= 15 ? (v >= 12 ? 'may' : '') : 'bad'); await a.sleep(450); } })()); },
   a => { const [x, y] = I.P(...ASIC); a.chip(x + 40, y - 30, 'ช่วงทดสอบ FEC_UNCORR ต้องเป็น 0 ผิดใกล้ 15 = ใกล้พัง', 'may'); }],
  [a => { fire((async () => { for (let i = 0; i < 8; i++) { hp(a, ['#hp' + i]); await a.sleep(220); } on(a, '.hlp', false); })()); chipP(a, pc(3), 0, -80, 'ทีละพอร์ตช้าไป ใช้ snake test'); },
   a => { fire((async () => { for (const c of ['g0', 'c12', 'c34', 'c56', 'g7']) { cabOn(a, [c]); await a.sleep(500); } cabOn(a, ['g0', 'c12', 'c34', 'c56', 'g7']); })()); chipP(a, pc(3), 0, -80, 'สายวนจากพอร์ตหนึ่งไปอีกพอร์ตเหมือนงู'); },
   a => { cabOn(a, []); lockPk.add(0); lockPk.add(1); lockPk.add(2); fire(Promise.all([0, 1, 2].map(async j => { await a.sleep(j * 700); C.g.tx++; counters(a); await sendFrame(a, a.q('#pk' + j), {n: 0}, 'เฟรม 64 B'); })).finally(() => [0, 1, 2].forEach(j => lockPk.delete(j)))); const [x, y] = I.P(...G_OUT); a.chip(x + 20, y - 70, 'เครื่องยิงส่ง → Eth0 → ชิป → พอร์ตถัดไป → กลับเครื่องยิง'); },
   a => { const [x, y] = I.P(...G_IN); a.chip(x + 20, y - 70, `RX_OK ขึ้นทุกพอร์ต ได้คืน ${C.g.rx} จาก ${C.g.tx}`); },
   a => { const [x, y] = I.P(...G_OUT); a.chip(x + 20, y - 70, `800G เฟรม 64 B ≈ ${(fps(800, 64) / 1e9).toFixed(2)} พันล้านเฟรมต่อวินาที`); },
   a => { const [x, y] = I.P(...G_IN); a.chip(x + 20, y - 70, 'RFC 2544 ≥ 60 วินาที: RX_ERR = 0 และ FEC_UNCORR = 0'); },
   a => { hp(a, ['#hp3', '#hp4']); cabOn(a, ['c34']); chipP(a, pc(4), 24, -64, 'RX_ERR ที่ Eth32: ต้นเหตุอยู่ได้ตลอดทางจาก Eth24', 'may'); },
   a => { on(a, '.hlp', false); cabOn(a, []); const [x, y] = I.P(...G_IN); a.chip(x + 20, y - 70, 'จดตัวนับก่อน sonic-clear counters'); }]
];

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-18',
  title: 'สวิตช์ 800G: breakout, DOM, FEC และ snake test',
  sub: 'งาน AI ทำให้เซิร์ฟเวอร์ส่งข้อมูลหากันตลอดเวลา ถ้าเฟรมหายแม้แต่เฟรมเดียว GPU ตัวอื่นก็ต้องรอ เกณฑ์ drop (เฟรมหาย) และ error ที่ไลน์ทดสอบจึง **เข้มมาก**',
  cap: 'แสดง 8 จาก 64 พอร์ต ชื่อพอร์ตและค่าต่าง ๆ เป็นตัวอย่าง',
  alt: 'สวิตช์ 800G 8 พอร์ต ต่อสายวนแบบ snake กับเครื่องยิง traffic',
  view: [1040, 560],
  css: `
#scene .port{fill:#b9bfc6;stroke:#5c6167;stroke-width:1}#scene .sock{fill:#14171a;stroke:#5c6167;stroke-width:1}
#scene .x18-body.ft{fill:light-dark(#3a3f45,#454b53)}#scene .x18-body.fl{fill:light-dark(#2c3035,#383d44)}#scene .x18-body.fr{fill:light-dark(#23262a,#2e3238)}#scene .x18-body{stroke:#15181b}
#scene .x18-gen.ft{fill:light-dark(#eceef0,#5a616b)}#scene .x18-gen.fl{fill:light-dark(#d6dade,#4a5058)}#scene .x18-gen.fr{fill:light-dark(#c2c7cd,#3d424a)}#scene .x18-gen{stroke:#6b7279}
#scene .cab.lit{stroke:var(--y);stroke-width:4;opacity:1}
#scene .led{fill:var(--g)}
#scene .asic{fill:var(--blue)!important;opacity:.9}
#scene .hs{stroke:var(--bsoft);stroke-width:1.4}
#scene .atx{font:600 14px var(--mono);fill:var(--onb)!important}
#scene .cab{fill:none;stroke:#18b3c4;stroke-width:3;stroke-linejoin:round;opacity:.9}
#scene .cab.dirty{stroke:var(--r);stroke-dasharray:7 5;opacity:1}
#scene .pl{font:600 12.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x18-on{fill:#e8ecef!important}
#scene .gl{stroke:var(--grid);stroke-width:1}
#scene .nm{font:600 14px var(--sans)}
#scene .hlp{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:1}
#scene .lane{fill:var(--y);stroke:var(--fs);stroke-width:1;opacity:0}
#scene .lane.on{opacity:1}
#scene .pkt rect{fill:var(--y);stroke:#8a6200}#scene .pkt text{font:600 12.5px var(--sans);fill:#3a2900}
#scene .pkt.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .pkt.bad text{fill:#fff}
#scene .pkt{transition:opacity .3s}
#scene #smudge{fill:#8a5a2b;opacity:0;transition:opacity .3s}
.lanes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:0 16px}
.lanes span{border:1.5px solid var(--c);padding:6px 8px;display:flex;flex-direction:column;font-size:13px}
.lanes b{font:600 13px var(--mono);color:var(--c)}
.dom{padding:12px 16px 4px;display:grid;gap:6px}
.dom div{display:grid;grid-template-columns:40px 1fr 52px;gap:8px;align-items:center;font:500 13px var(--mono)}
.dom div.me{color:var(--r)}
.dom i{position:relative;height:12px;background:var(--line2)}
.dom i b{position:absolute;left:0;top:0;bottom:0}
.dom b.ok{background:var(--g)}.dom b.may{background:var(--y)}.dom b.bad{background:var(--r)}
.dom u{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed var(--ink2)}
.dom em{font-style:normal;text-align:right}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.cw{display:grid;grid-template-columns:repeat(32,minmax(0,1fr));gap:2px;padding:12px 16px 4px}
.blk .cw{padding:0}
.cw i{aspect-ratio:1;background:var(--line2)}
.cw i.fr{background:var(--bsoft);outline:1px solid var(--line)}
.cw i.fix{background:var(--g)}.cw i.bad{background:var(--r)}
.big{font:600 30px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}
.big small{font:500 14px var(--sans);color:var(--ink2)}
.ctr td,.ctr th{text-align:right}.ctr td:first-child,.ctr th:first-child{text-align:left;width:auto;font:500 13px var(--mono);color:var(--ink)}
.ctr .hot,b.hot{color:var(--r);font-weight:700}
.ctr tr.gen td{color:var(--ink2);text-align:left}
.fin{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 0}
.fin label,.row2 label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin .w{grid-column:1/-1}
.fin input,.row2 select{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.row2{display:grid;grid-template-columns:1fr auto;gap:8px;padding:0 16px 14px}
.bytes{display:flex;flex-wrap:wrap;gap:3px;padding:12px 16px 6px}
.bytes i{font:500 12.5px var(--mono);font-style:normal;padding:2px 4px;border:1px solid transparent}
.bytes i.flip{outline:2px solid var(--r);outline-offset:-1px}
.md,.ms{background:#dfe6ff;color:#1b2a7a}.ty{background:#ece2ff;color:#4b2a8a}.ih{background:#e2f2ff;color:#0b4a7a}
.is,.id{background:#2440c4;color:#fff}.ud{background:#e4f5ec;color:#11603a}.da{background:#fff1cc;color:#6b4a00}
.pd{background:var(--line2);color:var(--ink2)}.fc{background:#d23a3a;color:#fff}
.keys{display:flex;flex-wrap:wrap;gap:4px 6px;padding:0 16px 4px}
.keys span{font-size:12.5px;padding:1px 6px}
`,
  steps: [
    {t: 'พอร์ต 800G คือ 8 lane',
      say: ['สวิตช์คือกล่องที่รับข้อมูลเข้ามาจากพอร์ตหนึ่ง แล้วส่งต่อออกไปอีกพอร์ตหนึ่ง ตัวที่เราดูอยู่มีทั้งหมด 64 พอร์ต แต่ในภาพแสดงแค่ 8 พอร์ต', 'พอร์ตหนึ่งวิ่งได้ 800 กิกะบิตต่อวินาที แต่ข้างในไม่ได้เป็นท่อเดียว มันแบ่งเป็น 8 ช่องย่อยที่เรียกว่า lane', 'ดูจุดสีเหลืองแปดจุดที่วิ่งจากพอร์ต Eth0 เข้าไปที่ชิป ASIC ซึ่งเป็นสมองของสวิตช์ แต่ละจุดคือหนึ่ง lane', 'แต่ละ lane วิ่งได้ 100 กิกะบิต แปดคูณร้อยจึงได้ 800 และ lane ใช้สัญญาณแบบ PAM4 ซึ่งมี 4 ระดับ', 'เราแบ่งพอร์ตใหญ่เป็นพอร์ตเล็กได้ เรียกว่า breakout เช่นแบ่งเป็นสองพอร์ต พอร์ตละ 4 lane ก็จะได้พอร์ตละ 400 กิกะบิต', 'ลองกดเลือกโหมดในการ์ด แล้วดูว่า lane ไหนไปอยู่กับพอร์ตย่อยไหน', 'สิ่งที่ต้องจำคือ ถ้าตั้ง breakout ฝั่งหนึ่ง อุปกรณ์อีกฝั่งของสายต้องตั้งแบบเดียวกัน ไม่อย่างนั้นลิงก์จะไม่ขึ้น'],
      p: 'พอร์ต 800G ประกอบด้วย **8 lane (ช่องสัญญาณย่อย) lane ละ 100G แบบ PAM4** (สัญญาณ 4 ระดับ) แต่ละ lane มีคู่สายส่งและคู่สายรับ พอร์ตเดียวจึงมี 16 คู่ เราแบ่งพอร์ตเป็นพอร์ตย่อย (breakout) ได้ เช่น 2 × 400G, 4 × 200G หรือ 8 × 100G โดยตั้งในซอฟต์แวร์ และ **อุปกรณ์อีกฝั่งของสายต้องตั้งแบบเดียวกัน**',
      photos: [{f: 'port_leds_qsfp.jpg', t: 'หน้าสวิตช์จริง เหนือช่องพอร์ตแต่ละช่องมีไฟเขียว 4 ดวง ดวงละหนึ่ง lane ช่องกลางว่างไม่มีสายเสียบจึงมืด'}, {f: 'qsfp28_sr4.jpg', t: 'โมดูลแสงที่เสียบเข้าพอร์ต ป้ายบอกรุ่น Multi-mode 850nm และมีหูดึงสีครีมไว้ใช้ถอด'}],
      kv: [['ความจุรวม', '64 × 800G = 51.2 Tb/s'], ['ต่อพอร์ต', '16 คู่ (ส่ง 8 รับ 8)'], ['ทั้ง 64 พอร์ต', '1,024 คู่'], ['หน่วย', '`b` คือบิต `B` คือไบต์ 1 B = 8 b']],
      mis: ['ตั้ง breakout ไว้ฝั่งเดียว แต่อีกฝั่งไม่ได้ตั้ง ทำให้ **ลิงก์ไม่ขึ้น**', 'พอร์ตวิ่งได้แค่ 400G แทน 800G แล้วโทษพอร์ตทันที ควร **ย้ายโมดูลไปพอร์ตอื่นก่อน** ถ้าอาการตามโมดูลไปแปลว่าโมดูลเสีย ถ้าอาการยังอยู่ที่พอร์ตเดิม ให้ดูตัวเลขราย lane'],
      q: {q: 'พอร์ต 800G แบ่งเป็น 2 × 400G แต่ละพอร์ตย่อยได้กี่ lane', o: ['2 lane', '4 lane', '8 lane'], a: 1, w: '8 lane แบ่งเป็นสองพอร์ตย่อย ได้พอร์ตละ 4 lane และ 4 × 100G = 400G'}},
    {t: 'อ่านค่าแสงจาก DOM',
      say: ['สายที่ต่อระหว่างพอร์ตเป็นไฟเบอร์ คือเส้นแก้วที่ส่งข้อมูลเป็นแสง ปลายสายเสียบเข้ากับโมดูลแสงที่อยู่ในพอร์ต', 'โมดูลแสงวัดค่าของตัวเองได้ เช่นแสงที่รับเข้ามามีกำลังเท่าไร ระบบนี้เรียกว่า DOM', 'หน่วยที่ใช้คือ dBm ศูนย์ dBm เท่ากับหนึ่งมิลลิวัตต์ และทุก ๆ ลบสาม dB แสงจะเหลือราวครึ่งหนึ่ง', 'ดูที่พอร์ต Eth32 สายที่เข้ามาเป็นเส้นประสีแดง และมีคราบสกปรกอยู่ที่หัวไฟเบอร์', 'แสงของ lane ที่สามอ่านได้ลบ 13.2 dBm ขณะที่ lane อื่นอยู่ราวลบ 2 ค่านี้ต่ำกว่าเกณฑ์ warning ที่ลบ 12 แล้ว', 'ก่อนจะเปลี่ยนโมดูล ให้ส่องดูหัวไฟเบอร์ เช็ดให้สะอาด แล้วเสียบใหม่ ในภาพค่ากลับมาเป็นลบ 2.3 dBm', 'ระหว่างทำ ห้ามมองเข้าไปในช่องโมดูลหรือปลายไฟเบอร์ เพราะแสงเป็นอินฟราเรดที่ตามองไม่เห็น', 'จำไว้ว่า lane เดียวต่ำส่วนใหญ่มาจากหัวไฟเบอร์สกปรก ให้ส่อง เช็ด แล้วส่องซ้ำก่อนเสมอ'],
      p: 'โมดูลแสงรายงานค่าของตัวเองผ่าน DOM (ระบบวัดค่าในโมดูล) ได้แก่ `RXnPower` แสงขาเข้า `TXnPower` แสงขาออก หน่วยเป็น dBm และ `TXnBias` กระแสเลเซอร์ หน่วย mA เกณฑ์ alarm และ warning ทั้งสูงและต่ำ **เก็บอยู่ในโมดูลแต่ละรุ่น** และควรเทียบกับ lane ข้าง ๆ ด้วย',
      photos: [{f: 'fibre_inspection_scope.jpg', t: 'กล้องส่องหัวไฟเบอร์ เสียบหัวสายที่ปลายขวาซึ่งเป็นเกลียวหยัก แล้วมองทางช่องตาด้านซ้าย'}, {f: 'lc_connector.jpg', t: 'หัวไฟเบอร์ LC สองหัวคู่กัน ปลายสีขาวคือเซรามิกที่ต้องส่องและเช็ดให้สะอาดก่อนเสียบ'}],
      kv: [['0 dBm', 'เท่ากับ 1 mW'], ['−3 dB', 'แสงเหลือราวครึ่งหนึ่ง'], ['-inf', 'ไม่มีแสง หรืออ่านค่าไม่ได้'], ['คำสั่งบน SONiC', '`show interfaces transceiver eeprom --dom`']],
      mis: ['เห็น lane เดียวต่ำแล้วเปลี่ยนโมดูลเลย ที่ถูกต้องคือ **ส่อง เช็ด แล้วส่องซ้ำ** ก่อน', 'อ่านเครื่องหมายลบตกหล่น ทั้งที่ −2 dBm กับ +2 dBm ต่างกันราว 2.5 เท่า', '**ห้ามมองเข้าช่องโมดูลหรือปลายไฟเบอร์** เพราะแสงเป็นอินฟราเรดที่ตามองไม่เห็น'],
      q: {q: 'Rx lane 3 ต่ำกว่า lane อื่นมาก ควรทำอะไรก่อน', o: ['เปลี่ยนสวิตช์ทั้งเครื่อง', 'ส่องและเช็ดหัวไฟเบอร์ แล้วอ่านค่าใหม่', 'แก้เกณฑ์ warning ให้ต่ำลง'], a: 1, w: 'lane เดียวที่ต่ำมักเกิดจากหัวไฟเบอร์สกปรกหรือเสียบไม่แน่น ให้ส่อง เช็ด และส่องซ้ำก่อน แล้วค่อยสลับไฟเบอร์หรือโมดูลทีละอย่าง'}},
    {t: 'FEC ซ่อมสัญลักษณ์ที่ผิด',
      say: ['ข้อมูลที่วิ่งบนสายเร็วขนาดนี้จะผิดไปบ้างเป็นเรื่องปกติ สวิตช์จึงมีระบบแก้ข้อมูลที่ผิดเรียกว่า FEC', 'FEC แบ่งข้อมูลเป็นก้อน เรียกว่า codeword ก้อนหนึ่งมี 544 สัญลักษณ์ สัญลักษณ์ละ 10 บิต', 'ดูเฟรมสีแดงที่เขียนว่าผิด 6 สัญลักษณ์ มันวิ่งมาตามสายที่สกปรกเข้าสู่ Eth32', 'พอถึงชิป ASIC ระบบ FEC ซ่อมสัญลักษณ์ที่ผิดทั้งหกตัวได้ เฟรมจึงกลับเป็นสีเหลืองและขึ้นว่าซ่อมแล้ว', 'ตัวนับ FEC_CORR ของ Eth32 จะเพิ่มขึ้นหนึ่ง ตัวนับนี้ขึ้นได้เป็นปกติ ไม่ต้องตกใจ', 'แบบที่ใช้กับ 800G ชื่อ RS 544 514 ซ่อมได้ไม่เกิน 15 สัญลักษณ์ต่อหนึ่ง codeword ถ้าผิดมากกว่านั้นจะซ่อมไม่ได้ และถูกนับเป็น FEC_UNCORR', 'ลองเลื่อนแถบในการ์ดจาก 6 ขึ้นไปเป็น 16 แล้วดูว่าผลเปลี่ยนจากซ่อมได้เป็นซ่อมไม่ได้', 'จำไว้ว่าช่วงทดสอบ FEC_UNCORR มักต้องเป็นศูนย์ และถ้ามี codeword ที่ผิดเกือบถึง 15 แปลว่าลิงก์ใกล้พังแล้ว'],
      p: 'พอร์ต 400G และ 800G ใช้ FEC (การแก้ข้อมูลที่ผิดระหว่างทาง) แบบ `RS(544,514)` หรือ KP4 ข้อมูลถูกตรวจเป็นก้อนเรียกว่า codeword ก้อนหนึ่งมี 544 สัญลักษณ์ × 10 บิต = 5,440 บิต ซ่อมได้ **ไม่เกิน 15 สัญลักษณ์** ถ้าเกินนั้นจะซ่อมไม่ได้และถูกนับเป็น `FEC_UNCORR`',
      kv: [['FEC_CORR', 'ขึ้นได้ ถือเป็นเรื่องปกติ'], ['FEC_UNCORR', 'ช่วงทดสอบมักต้องเป็น **0** ตามเกณฑ์ของสินค้า'], ['FEC_MAX_T', 'BIN สูงสุดที่มีค่า ยิ่งใกล้ 15 ยิ่งเหลือ margin (ระยะเผื่อ) น้อย']],
      mis: ['เห็น UNCORR เป็น 0 แล้วคิดว่าลิงก์แข็งแรง ที่จริงต้อง **จด histogram** ไว้ด้วย ถ้ามีค่าใน BIN สูงใกล้ 15 แปลว่าลิงก์ใกล้พังแล้ว', 'เห็น FEC_CORR ขึ้นแล้วตกใจ ทั้งที่ค่านี้ขึ้นได้เป็นปกติ'],
      q: {q: 'codeword หนึ่งผิด 15 สัญลักษณ์ FEC จะทำอะไร', o: ['ซ่อมได้ แต่เหลือ margin น้อยมาก', 'ซ่อมไม่ได้', 'ปิดพอร์ตทิ้งทั้งพอร์ต'], a: 0, w: 'RS(544,514) ซ่อมได้ไม่เกิน 15 สัญลักษณ์ ผิด 15 จึงยังซ่อมได้ แต่ BIN 15 คือขอบสุดแล้ว'}},
    {t: 'snake test วนผ่านทุกพอร์ต',
      say: ['สวิตช์มีหลายสิบพอร์ต ถ้าทดสอบทีละพอร์ตจะใช้เวลานาน เราจึงใช้ snake test', 'snake test คือการต่อสายวนจากพอร์ตหนึ่งไปอีกพอร์ตหนึ่งเหมือนงูเลื้อย ข้อมูลจึงวิ่งผ่านทุกพอร์ตได้ในรอบเดียว', 'ดูเฟรมสีเหลืองสามเฟรมที่ออกจากเครื่องยิง traffic ทางซ้าย วิ่งเข้า Eth0 ผ่านชิป ออกไปพอร์ตถัดไป แล้ววนกลับมาที่เครื่องยิง', 'ดูตารางตัวนับ ทุกพอร์ตนับ RX_OK เพิ่มขึ้น และเครื่องยิงได้เฟรมคืนครบเท่าที่ส่งออกไป', 'ของจริงเครื่องยิงส่งเฟรมเร็วมาก ที่ 800G เฟรมขนาด 64 ไบต์วิ่งได้ราว 1.19 พันล้านเฟรมต่อวินาที', 'มาตรฐาน RFC 2544 แนะนำให้รันรอบละอย่างน้อย 60 วินาที และเมื่อจบต้องได้ RX_ERR เป็นศูนย์ และ FEC_UNCORR เป็นศูนย์', 'ถ้า RX_ERR ขึ้นที่พอร์ตไหน ต้นเหตุอาจอยู่ได้ตลอดทางจากพอร์ตต้นสายมาถึงพอร์ตนั้น จึงต้องอ่านค่าทั้งสองปลาย', 'และก่อนล้างตัวนับ ต้องจดค่าไว้ก่อนเสมอ ไม่อย่างนั้นหลักฐานจะหายไป'],
      p: 'snake test คือการต่อสายวนจากพอร์ตหนึ่งไปอีกพอร์ตหนึ่งต่อกันไปเรื่อย ๆ แล้วให้เครื่องยิง traffic ส่งเฟรมผ่าน **ทุกพอร์ตในรอบเดียว** เมื่อรันจบต้องได้ `RX_ERR = 0` และ `FEC_UNCORR = 0` และต้องไม่มีลิงก์หลุดเลย',
      photos: [{f: 'qsfp_cables_plugged.jpg', t: 'สายเสียบเข้าพอร์ต QSFP แบบที่ใช้ต่อวน snake ดูหูดึงสีดำที่ปลั๊ก และสองช่องขวาที่ยังว่าง'}],
      kv: [['800G เฟรม 64 B', 'ราว 1.19 × 10⁹ เฟรมต่อวินาที'], ['RFC 2544', 'แนะนำให้รันรอบละอย่างน้อย 60 วินาที'], ['ก่อนล้างตัวนับ', 'จดค่าไว้ก่อนสั่ง `sonic-clear counters`'], ['RX_ERR ขึ้นที่พอร์ตไหน', 'ต้นเหตุอยู่ได้ตลอดทางจากพอร์ตต้นสายมาถึงพอร์ตนั้น']],
      mis: ['ล้างตัวนับก่อนจดค่า ทำให้ **หลักฐานหายไป**', 'RX_ERR ขึ้นที่พอร์ตปลายสายแล้วโทษพอร์ตนั้นทันที ที่ถูกต้องคืออ่าน DOM และ FEC **ทั้งสองปลาย**'],
      q: {q: 'RX_ERR ขึ้นที่ Eth32 ซึ่งรับสายมาจาก Eth24 ต้นเหตุอาจอยู่ที่ไหนได้บ้าง', o: ['Eth32 เท่านั้น', 'ทางจาก Eth24 ผ่านสายมาถึง Eth32', 'เครื่องยิง traffic'], a: 1, w: 'error ถูกนับที่ฝั่งรับ แต่ต้นเหตุอาจอยู่ที่ฝั่งส่งของ Eth24 ที่สาย ที่หัวไฟเบอร์ หรือที่ฝั่งรับของ Eth32 ก็ได้ จึงต้องอ่านค่าทั้งสองปลาย'}}
  ],
  draw(api) {
    I = api.iso(26, 496, 168);
    const {box, fy, poly, text, path, P} = I;
    let s = I.grid(-10, 20, -3, 10);
    // traffic generator
    s += box(-7.5, 2, 0, 4, 4, 2.6, 'x18-gen') + fy(6, -7.1, -4.9, 1.2, 2.3, 'scr') + fy(6, -4.6, -4.0, .5, 1.0, 'port') + fy(6, -6.7, -6.1, .5, 1.0, 'port');
    s += text(-5.5, 2, 2.6, 'เครื่องยิง traffic', 'nm', -14);
    // switch body
    s += box(0, 0, 0, 18, 5, 1.6, 'x18-body');
    s += box(7, 1, 1.6, 4, 3, .3, 'asic');
    for (let k = 0; k < 6; k++) s += I.line([7.4 + k * .65, 1.1, 1.92], [7.4 + k * .65, 3.9, 1.92], 'hs');
    s += text(9, 2.5, 1.95, 'ASIC', 'atx', 5) + text(2.2, 1.2, 1.6, 'สวิตช์ 800G', 'nm x18-on', 4);
    s += `<polygon class="hlp" id="hasic" points="${I.pts([[6.7, .7, 1.6], [11.3, .7, 1.6], [11.3, 4.3, 1.6], [6.7, 4.3, 1.6]])}"/>`;
    for (let i = 0; i < 8; i++) {
      const x = px(i);
      s += fy(5, x, x + 1.5, .3, 1.2, 'port') + fy(5, x + .15, x + 1.35, .45, 1.05, 'sock') + fy(5, x + 1.55, x + 1.75, .95, 1.15, 'led');
      s += `<polygon class="hlp" id="hp${i}" points="${I.pts([[x - .15, 5, .15], [x + 1.65, 5, .15], [x + 1.65, 5, 1.35], [x - .15, 5, 1.35]])}"/>`;
      s += text(x + .75, 5, 0, NAMES[i], 'pl', 17);
    }
    // cables
    for (const [id, a] of Object.entries(CAB)) s += `<polyline class="cab" id="${id}" points="${I.pts(a)}"/>`;
    const [sx, sy] = P(px(4) + .75, 5.9, .2);
    s += `<ellipse id="smudge" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="9" ry="5"/>`;
    // lanes and packets
    for (let l = 0; l < 8; l++) s += `<circle class="lane" id="ln${l}" r="4.5"/>`;
    for (let k = 0; k < 10; k++) s += `<g class="pkt" id="pk${k}" style="opacity:0"><rect x="-30" y="-32" width="60" height="22" rx="4"/><text x="0" y="-16.5" text-anchor="middle">เฟรม</text><circle r="4" class="lane on"/></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); on(api, '.hlp', false); on(api, '.lane', false);
    api.qa('.pkt').forEach(p => { p.style.opacity = 0; });
    dirty(api, false); zero(); counters(api); MODE = -1; lanesOff(api); cabOn(api, []); lockPk = new Set();
    if (k === 1) lanes[2] = -13.2;
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    MODE = k < 3 ? Math.min(k, 1) : -1; laneGroups = 0; lockPk = new Set();
    if (k === 2) { fecN = 6; cardFec(api); }
    const t = [ambient(api)];
    if (k === 2) t.push(fecStream(api));
    if (k === 3) t.push(snakeStream(api));
    await Promise.all(t);
    MODE = -1; lanesOff(api); cabOn(api, []);
    api.qa('.pkt').forEach(p => { p.style.opacity = 0; });
    api.chip(null); on(api, '.hlp', false);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0 || i === 2) fire(glow(api, 6000));
      if (i === 0) { hp(api, ['#hp0']); const g = api.q('#pk8'); g.classList.remove('bad'); g.querySelector('text').textContent = 'เฟรม'; g.style.opacity = 1; fire(api.along(g, P3(CAB.g0), 1600).then(() => { g.style.opacity = 0; })); }
      if (i === 1) { hp(api, ['#hp0']); const [x, y] = I.P(...G_OUT); api.chip(x + 20, y - 70, 'แก้ตัวอักษรเดียว FCS เปลี่ยนทั้งชุด'); }
      if (i === 2) { hp(api, ['#hp3', '#hp4']); fire((async () => { for (let r = 0; r < 4; r++) { dirty(api, r % 2 === 0); await api.sleep(450); } dirty(api, dirt > 0); })()); api.chip(null); }
      if (i === 3) {
        hp(api, ['#hp4', '#hasic']);
        const run = async (id, txt, bad) => { const g = api.q('#pk' + id); g.style.opacity = 1; g.classList.toggle('bad', bad); g.querySelector('text').textContent = txt; await api.along(g, P3(CAB.c34), 1300); await api.along(g, P3([pc(4), ASIC]), 700); if (!bad) { g.querySelector('text').textContent = 'ซ่อมแล้ว'; } else g.querySelector('text').textContent = 'ทิ้ง'; await api.sleep(900); g.style.opacity = 0; };
        fire(Promise.all([run(8, 'ผิด 8', false), api.sleep(900).then(() => run(9, 'ผิด 20', true))]));
      }
      return;
    }
    const f = CUE18[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ยิงเฟรมจริง', run: 'ยิงเฟรม',
    photos: [{f: 'fibre_inspection_scope.jpg', t: 'ถ้าห้องทดลองนี้แสดงว่า Eth32 ทิ้งเฟรม งานถัดไปคือเอากล้องส่องหัวไฟเบอร์แบบนี้ไปส่องทั้งสองปลาย'}],
    say: ['ในห้องทดลองนี้ เราประกอบเฟรม Ethernet จริงขึ้นมาหนึ่งเฟรม และคำนวณ CRC จริง', 'ลองแก้ข้อความแค่ตัวอักษรเดียว แล้วดูว่าค่า FCS ท้ายเฟรมเปลี่ยนไปทั้งชุด', 'จากนั้นตั้งความสกปรกของไฟเบอร์ระหว่าง Eth24 กับ Eth32 แล้วกดยิงเฟรม', 'ถ้าผิดไม่เกิน 15 สัญลักษณ์ FEC จะซ่อมได้และเฟรมผ่าน แต่ถ้าเกิน 15 Eth32 จะนับ RX_ERR และทิ้งเฟรมนั้น'],
    enter(api) {
      api.chip(null); on(api, '.hlp', false); on(api, '.lane', false); api.qa('.pkt').forEach(p => { p.style.opacity = 0; });
      zero(); counters(api); last = null; labCard(api); dirty(api, dirt > 0); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); dirty(api, dirt > 0);
      const runs = Array.from({length: burst}, () => fate());
      last = null; labCard(api); inflight = runs.length;
      try {
        await Promise.all(runs.map(async (f, j) => { await api.sleep(j * 380); C.g.tx++; counters(api); const r = await sendFrame(api, api.q('#pk' + j), f, burst > 1 ? `เฟรม ${j + 1}` : 'เฟรม'); inflight--; counters(api); return r; }));
      } finally { inflight = 0; }
      counters(api); last = runs.find(r => r.unc) || runs[runs.length - 1]; labCard(api);
      const bad = runs.filter(r => r.unc).length;
      const [cx, cy] = I.P(...pc(4));
      api.chip(cx + 24, cy - 64, bad ? `Eth32 RX_ERR +${bad}` : 'ผ่านทุกพอร์ต', bad ? 'bad' : '');
      api.side(labSide(api, last));
    }
  }
});
}
