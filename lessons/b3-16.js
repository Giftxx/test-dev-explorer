/* สรุป Linux หน้างาน · หน้า 16 ตัวนับ error และค่าแสง DOM (dBm)
   Facts: TestBench/handbook/summary4/p16_optic.py (deeper: handbook-linux/src/L7.py 7.4-7.5)
   Real computation: counter delta (after - before), bad-frame rate = bad / (good + bad), dBm = 10 log10(mW) both ways,
   Rx placed on the module's own warning / alarm thresholds, one-change-at-a-time troubleshooting. */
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
const dBm = mw => mw > 0 ? 10 * Math.log10(mw) : -Infinity, mW = d => d === -Infinity ? 0 : 10 ** (d / 10);
const fmt = (v, n = 2) => v === -Infinity ? '-inf' : v.toFixed(n);
const WARN = -12, ALARM = -16;
const zone = v => v === -Infinity ? ['ไม่มีแสงเข้าเลย', 'bad'] : v < ALARM ? ['ช่อง alarm', 'bad'] : v < WARN ? ['ช่อง warning', 'may'] : ['ปกติ', 'ok'];

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const RJ = [-3, 5, 1.85], MOD = [-1.7, 6.4, 1.8];
const COP = [RJ, [-2.4, 5, .03], [5.1, 5, .03], [5.1, 3.2, .03], [5.1, 3, .6]];
const FIB = [MOD, [-1.2, 6.4, .03], [-1.2, 10.4, .03], [6.9, 10.4, .03], [6.9, 9.6, .45], [6.9, 9, .45]];
const KINK = .55; // position of the damaged spot on the copper cable (fraction of the path)

/* ---------- terminal ---------- */
const TM = {x: 14, y: 12, w: 452, lh: 17, n: 9};
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x16t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x16-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
const push = l => { TL.push(l); if (TL.length > TM.n) TL.shift(); };
async function tType(api, cmd, out = [], cls = '', gap = 150) {
  const tok = ++tTok;
  push({t: '$ ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(gap); if (tok !== tTok) return; push(typeof l === 'string' ? {t: l, c: cls} : l); tRender(api); }
}

/* ---------- moving things and live counters ---------- */
const M = {cu: true, kink: false, slow: false, fib: true, dirty: false, rx: -3.5, swap: false};
const C = {pk: 20342169, crc: 0, miss: 0};
let ph = 0, phF = 0, nDot = 0, lastK = [], acc = 0;
function dot(api, pt, cls) { const e = api.q('#x16d' + nDot++); if (!e) return; e.setAttribute('class', 'x16-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function panel(api) {
  const set = (id, v) => { const e = api.q('#' + id); if (e && e.textContent !== v) e.textContent = v; };
  set('x16cpk', C.pk.toLocaleString('en-US')); set('x16ccrc', String(C.crc)); set('x16cmiss', String(C.miss));
  api.q('#x16rcrc')?.setAttribute('class', 'x16-row ' + (C.crc ? 'bad' : '')); api.q('#x16rmiss')?.setAttribute('class', 'x16-row ' + (C.miss ? 'bad' : ''));
  const [zt, zc] = zone(M.rx);
  set('x16rx', `${fmt(M.rx)} dBm`); set('x16rxz', zt); api.q('#x16rrx')?.setAttribute('class', 'x16-row ' + (zc === 'ok' ? '' : zc));
  const b = api.q('#x16rxbar'); if (b) { const w = M.rx === -Infinity ? 0 : Math.max(0, Math.min(1, (M.rx + 25) / 27)); b.setAttribute('width', (w * 150).toFixed(1)); b.setAttribute('class', 'x16-bar ' + zc); }
}
function frame(api, dt) {
  ph += dt * .00036; phF += dt * .0006; nDot = 0;
  if (M.cu) {
    const S = P3(COP), n = 7;
    for (let j = 0; j < n; j++) {
      const t = (ph + j / n) % 1, bad = M.kink && j % 3 === 0 && t > KINK;
      const drop = M.slow && j % 3 === 1 && t > .93;
      if (!drop) dot(api, ptAt(S, t), bad ? 'r' : 'y');
      const k = t > .97;
      if (k && !lastK[j]) { C.pk += 1000 + Math.floor(Math.random() * 400); if (bad) C.crc += 1; if (M.slow && j % 3 === 1) C.miss += 1; }
      lastK[j] = k;
    }
  }
  if (M.fib && !M.swap) {
    const S = P3(FIB), n = 6, lost = M.rx === -Infinity ? 1 : M.rx < ALARM ? .75 : M.rx < WARN ? .5 : 0;
    for (let j = 0; j < n; j++) { const t = (phF + j / n) % 1; if (!(t > .9 && j / n < lost)) dot(api, ptAt(S, t), 'l'); }
  }
  for (let i = nDot; i < 18; i++) { const e = api.q('#x16d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x16-dot'); }
  acc += dt; if (acc > 120) { acc = 0; panel(api); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x16-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function kink(api, on) { M.kink = on; api.q('#x16kink').style.opacity = on ? 1 : 0; }
function dust(api, on) { M.dirty = on; api.q('#x16dust').style.opacity = on ? 1 : 0; }
function file(api, id, show, txt) { const g = api.q('#' + id); g.style.opacity = show ? 1 : 0; if (txt != null) g.querySelector('.v').textContent = txt; }

/* ---------- step cards ---------- */
let cnt = [['rx_packets', 20342169, 22342169], ['rx_crc_errors', 0, 50], ['rx_missed_errors', 0, 0]];
function cardDiff(api) {
  api.cardA('เก็บก่อนและหลัง แล้วลบกัน', 'แก้ตัวเลขได้', `<div class="mes"><table class="x16-diff"><thead><tr><th>counter</th><th>before.txt</th><th>after.txt</th><th>เพิ่มในรอบนี้</th></tr></thead><tbody>${cnt.map(([n, b, a], i) => { const d = a - b; return `<tr><td>${n}</td><td><input data-i="${i}" data-k="1" value="${b}" inputmode="numeric"></td><td><input data-i="${i}" data-k="2" value="${a}" inputmode="numeric"></td><td>${d < 0 ? api.res('ค่าลดลง', 'may') : n === 'rx_packets' ? api.res(d.toLocaleString('en-US'), 'done') : api.res('+' + d, d ? 'bad' : 'ok')}</td></tr>`; }).join('')}</tbody></table></div>
   <p class="defnote">ตัวเลขใน <code>ethtool -S</code> สะสมตั้งแต่เปิดเครื่องหรือโหลด driver ค่าเดี่ยว ๆ จึงตอบอะไรไม่ได้ ${cnt.some(([, b, a]) => a < b) ? '<b class="x16-hot">ถ้าค่าหลังน้อยกว่าก่อน แปลว่ามีอะไรล้างตัวนับระหว่างทาง ให้เก็บใหม่ทั้งรอบ</b>' : 'สิ่งที่ใช้ตัดสินคือ <b>ส่วนที่เพิ่มในรอบทดสอบนี้</b>'}</p>`);
  api.A.oninput = e => { const x = e.target; if (!x.dataset.i) return; const v = parseInt(x.value.replace(/\D/g, '') || '0', 10); cnt[+x.dataset.i][+x.dataset.k] = v; const id = `[data-i="${x.dataset.i}"][data-k="${x.dataset.k}"]`, pos = x.selectionStart; cardDiff(api); const el = api.A.querySelector(id); el.focus(); el.setSelectionRange(pos, pos); };
}
let sym = 0;
const SYM = [
  {n: 'สายหรือหัวต่อมีจุดเสีย', up: ['rx_crc_errors'], s: 'CRC ท้ายเฟรมไม่ผ่าน ส่วนใหญ่มาจาก **สาย หัวต่อ หรือสัญญาณ** ให้เปลี่ยนสายแล้วรันซ้ำ'},
  {n: 'tester รับไม่ทัน', up: ['rx_missed_errors', 'rx_dropped'], s: 'การ์ดรับเฟรมได้ แต่ **เครื่องรับไม่ทัน** เป็นปัญหาฝั่ง tester ไม่ใช่สาย'},
  {n: 'ปกติ', up: [], s: 'ไม่มี counter error เพิ่มในรอบนี้'}];
function cardWhich(api) {
  const s = SYM[sym];
  const rows = [['rx_crc_errors', 'สาย หัวต่อ สัญญาณ'], ['rx_missed_errors', 'เครื่องรับไม่ทัน'], ['rx_dropped', 'เครื่องรับไม่ทัน']];
  api.cardA('counter ไหนชี้ไปที่อะไร', 'เลือกอาการ', `<div class="defs">${SYM.map((x, i) => `<button data-s="${i}" aria-pressed="${sym === i}">${x.n}</button>`).join('')}</div>
   <div class="mes"><table><thead><tr><th>counter</th><th>ชี้ไปที่</th><th>รอบนี้</th></tr></thead><tbody>${rows.map(([n, w]) => `<tr class="${s.up.includes(n) ? 'bad' : ''}"><td class="x16-m">${n}</td><td>${w}</td><td>${s.up.includes(n) ? api.res('เพิ่ม', 'bad') : api.res('0', 'ok')}</td></tr>`).join('')}</tbody></table></div>
   <p class="defnote">${api.md(s.s)}<br>ชื่อ counter ต่างกันตาม driver เช่น igb ใช้ <code>rx_crc_errors</code> การ์ดอื่นอาจเป็น <code>rx_fcs_errors</code></p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; sym = +b.dataset.s; kink(api, sym === 0); M.slow = sym === 1; cardWhich(api); };
}
let good = 2000000, bad = 50;
function cardRate(api) {
  const r = bad / (good + bad), ppm = r * 1e6;
  api.cardA('อัตราเฟรมเสีย', 'แก้ตัวเลขได้', `<div class="fin x16-two"><label>เฟรมดี (rx_packets ที่เพิ่ม)<input id="x16g" value="${good}" inputmode="numeric"></label><label>เฟรมเสีย (crc ที่เพิ่ม)<input id="x16b" value="${bad}" inputmode="numeric"></label></div>
   <div class="x16-strip"><i style="width:${Math.max(.6, Math.min(100, r * 2e5)).toFixed(2)}%"></i></div>
   <div class="big">${good + bad ? (r ? r.toExponential(1) : '0') : '-'} <small>= ${good + bad ? ppm.toFixed(ppm < 10 ? 1 : 0) : '-'} ในล้าน</small></div>
   <p class="defnote">${bad} ÷ (${good.toLocaleString('en-US')} + ${bad}) เพราะ rx_packets นับเฉพาะเฟรมดี เฟรมทั้งหมดจึงเท่ากับดีบวกเสีย (แถบสีแดงขยายให้เห็น)<br>${bad ? '<b class="x16-hot">ถ้า spec กำหนดว่า crc ต้องเพิ่ม 0 รอบนี้ก็ไม่ผ่าน</b> ให้เปลี่ยนสายแล้วรันซ้ำก่อนสรุปว่า DUT เสีย' : api.res('crc เพิ่ม 0', 'ok') + ' ผ่านเกณฑ์ที่สาย mgmt ที่ดีควรได้'}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x16g' && id !== 'x16b') return; const v = parseInt(e.target.value.replace(/\D/g, '') || '0', 10); if (id === 'x16g') good = v; else bad = v; const pos = e.target.selectionStart; cardRate(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
}
let rxv = -3.5;
function cardDom(api) {
  const [zt, zc] = zone(rxv), m = mW(rxv), x = v => Math.max(0, Math.min(100, (v + 25) / 27 * 100));
  api.cardA('วางค่า Rx บนเส้น threshold', 'เลื่อนหรือพิมพ์ค่า', `<div class="x16-line"><span class="bad" style="left:0;width:${x(ALARM)}%">alarm ต่ำ</span><span class="may" style="left:${x(ALARM)}%;width:${x(WARN) - x(ALARM)}%">warning ต่ำ</span><span class="ok" style="left:${x(WARN)}%;width:${100 - x(WARN)}%">ปกติ</span>${rxv === -Infinity ? '' : `<b style="left:${x(rxv)}%"></b>`}</div>
   <label class="sl">Rx <input id="x16rxs" type="range" min="-25" max="2" step="0.1" value="${rxv === -Infinity ? -25 : rxv}"> <b>${fmt(rxv)} dBm = ${rxv === -Infinity ? '0' : m < .01 ? m.toExponential(2) : m.toFixed(4)} mW</b> ${api.res(zt, zc)}</label>
   <div class="defs" style="padding-top:0">${[[-3.5, '-3.50 ดี'], [-13.2, '-13.2 ต้องเช็ก'], [-Infinity, '-inf']].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div>
   <div class="fin x16-two"><label>แปลง mW เป็น dBm<input id="x16mw" value="${m ? +m.toFixed(4) : 0}" inputmode="decimal"></label><label>สูตร<span class="x16-f">dBm = 10 × log10(mW)<br>mW = 10^(dBm ÷ 10)</span></label></div>
   <p class="defnote">เส้น warning −12 และ alarm −16 เป็นค่าตัวอย่าง ของจริงต้องอ่าน threshold <b>ของโมดูลตัวนั้น</b> จาก <code>ethtool -m</code> ลด 3 dB แสงเหลือราวครึ่ง ลด 10 dB เหลือหนึ่งในสิบ</p>`);
  api.A.oninput = e => {
    if (e.target.id === 'x16rxs') { rxv = +e.target.value; M.rx = rxv; cardDom(api); document.getElementById('x16rxs').focus(); }
    if (e.target.id === 'x16mw') { const v = parseFloat(e.target.value); if (v >= 0 && isFinite(v)) { rxv = v > 0 ? Math.max(-40, dBm(v)) : -Infinity; M.rx = rxv; const pos = e.target.selectionStart; cardDom(api); const el = document.getElementById('x16mw'); el.value = e.target.value; el.focus(); el.setSelectionRange(pos, pos); } }
  };
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; rxv = +b.dataset.v; M.rx = rxv; dust(api, rxv < WARN && rxv > -Infinity); cardDom(api); };
}
const CARDS = [cardDiff, cardWhich, cardRate, cardDom];

/* ---------- card B ---------- */
function ipsB(api, crc = 50) { api.cardB('ip -s -s link show eno1', 'ชื่อเหมือนกันทุกการ์ด', `<pre class="x16-pre">RX: bytes      packets  errors\n    3021876543 20342219 ${crc}\nRX errors: length crc frame missed\n           0      ${crc}  0     0</pre><p class="defnote">ต้องใส่ <code>-s</code> สองตัวจึงเห็นแถว RX errors ตัวอย่างนี้ error ทั้ง ${crc} เป็น crc จึงสงสัยสาย</p>`); }
function domB(api) { api.cardB('ผิดปกติแล้วสงสัยอะไร', 'จากหน้า 16', `<div class="mes"><table><tbody><tr><td>Rx ต่ำ</td><td>ไฟเบอร์สกปรก หัวไม่แน่น หัก หรืออีกฝั่งยิงแสงน้อย</td></tr><tr><td>Tx ต่ำ</td><td>โมดูลฝั่งเราเสื่อม</td></tr><tr><td>bias สูง</td><td>เลเซอร์ออกแรงมาก ใกล้เสีย</td></tr><tr><td>อุณหภูมิสูง</td><td>ลมไม่ผ่าน พัดลม ช่องลม</td></tr><tr><td>Rx -inf</td><td>ไม่ได้เสียบ สลับ Tx/Rx หรืออีกฝั่งปิดเลเซอร์</td></tr></tbody></table></div>`); }
function rateB(api) { api.cardB('เกณฑ์ตัดสิน', '', `<div class="mes"><table><tbody><tr><td>สาย mgmt ที่ดี</td><td>crc เพิ่ม 0</td></tr><tr><td>เกณฑ์จริง</td><td>ดูจาก test spec ของสินค้า</td></tr><tr><td>มีเฟรมเสีย</td><td>เปลี่ยนสายแล้วรันซ้ำ ก่อนสรุปว่า DUT เสีย</td></tr></tbody></table></div>`); }
function diffB(api) { api.cardB('diff before.txt after.txt', 'ตัวอย่างผล', `<pre class="x16-pre">$ sudo ethtool -S eno1 > before.txt\n$ ./traffic_test.sh eno1 600   # ชื่อสมมติ\n$ sudo ethtool -S eno1 > after.txt\n$ diff before.txt after.txt\n&lt;      rx_crc_errors: 0\n&gt;      rx_crc_errors: 50</pre>`); }

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x16hpan', 'x16hnic']); M.cu = true; a.chip(700, 215, 'การ์ดนับเฟรมเองตลอดเวลา'); },
   a => { hp(a, ['x16hpan']); a.chip(700, 215, 'ตัวเลขสะสมตั้งแต่เปิดเครื่องหรือโหลด driver', 'may'); },
   a => { hp(a, ['x16hcu']); kink(a, true); chipAt(a, [1.6, 5, .1], -60, -36, 'เฟรมเสียทีละนิด ping ไม่หลุด แต่ counter นับไว้', 'bad'); },
   a => { file(a, 'x16fb', true, `crc: ${C.crc}`); fire(tType(a, 'sudo ethtool -S eno1 > before.txt')); cnt[1][1] = C.crc; cardDiff(a); },
   a => { fire(tType(a, './traffic_test.sh eno1 600     # ชื่อสมมติ')); a.chip(560, 205, 'รันการทดสอบ 10 นาที'); },
   a => { file(a, 'x16fa', true, `crc: ${C.crc}`); cnt[1][2] = C.crc; cardDiff(a); fire(tType(a, 'sudo ethtool -S eno1 > after.txt').then(() => tType(a, 'diff before.txt after.txt', [`<      rx_crc_errors: ${cnt[1][1]}`, `>      rx_crc_errors: ${cnt[1][2]}`]))); },
   a => { a.chip(560, 205, `หลัง − ก่อน = เพิ่ม ${cnt[1][2] - cnt[1][1]} ในรอบนี้`, 'may'); },
   a => { hp(a, []); a.chip(560, 205, 'อย่ารีเซ็ตด้วย rmmod ใช้วิธีเก็บก่อนและหลัง', 'bad'); }],
  [a => { kink(a, true); M.slow = false; sym = 0; cardWhich(a); hp(a, ['x16hcu']); chipAt(a, [1.6, 5, .1], -60, -36, 'rx_crc_errors: CRC ท้ายเฟรมไม่ผ่าน', 'bad'); },
   a => { hp(a, ['x16hcu']); chipAt(a, [1.6, 5, .1], -60, -36, 'ส่วนใหญ่มาจากสาย หัวต่อ สัญญาณ'); },
   a => { kink(a, false); M.slow = true; sym = 1; cardWhich(a); hp(a, ['x16hnic']); chipAt(a, RJ, -40, -50, 'rx_missed / rx_dropped: เครื่องรับไม่ทัน', 'may'); },
   a => { hp(a, ['x16hnic']); chipAt(a, RJ, -40, -50, 'ปัญหาฝั่ง tester ไม่ใช่สาย'); },
   a => { M.slow = false; kink(a, true); sym = 0; cardWhich(a); fire(tType(a, 'sudo ethtool -S eno1 --groups eth-mac   # ถ้า driver รองรับ')); a.chip(700, 215, 'ชื่อ counter ต่างกันตาม driver'); },
   a => { ipsB(a, 50); hp(a, ['x16hpan']); fire(tType(a, 'ip -s -s link show eno1', ['RX: bytes      packets  errors', '    3021876543 20342219 50', 'RX errors: length crc frame missed', {t: '           0      50  0     0', c: 'r'}])); },
   a => { a.chip(560, 205, 'error ทั้ง 50 เป็น crc จึงสงสัยสาย', 'may'); }],
  [a => { hp(a, ['x16hpan']); kink(a, true); a.chip(700, 215, 'rx_packets นับเฉพาะเฟรมดี'); },
   a => { good = 2000000; bad = 50; cardRate(a); a.chip(560, 205, 'เฟรมทั้งหมด = ดี + เสีย'); },
   a => { fire((async () => { for (let b = 0; b <= 50; b += 5) { bad = b; cardRate(a); await a.sleep(120); } })()); a.chip(560, 205, '50 ÷ 2,000,050 ≈ 25 ในล้าน'); },
   a => { a.chip(560, 205, 'spec ให้ crc เพิ่ม 0: รอบนี้ไม่ผ่าน', 'bad'); hp(a, ['x16hcu']); },
   a => { fire((async () => { hp(a, ['x16hcu']); await a.sleep(1200); kink(a, false); a.chip(560, 205, 'เปลี่ยนสายแล้วรันซ้ำ: crc เพิ่ม 0'); bad = 0; cardRate(a); })()); },
   a => { hp(a, []); a.chip(560, 205, 'เกณฑ์จริงดูจาก test spec ของสินค้า'); }],
  [a => { kink(a, false); M.cu = false; M.fib = true; hp(a, ['x16hmod']); chipAt(a, MOD, -60, -56, 'DOM: โมดูลวัดค่าของตัวเอง'); },
   a => { hp(a, ['x16hmod']); domTable(a, true); chipAt(a, MOD, -60, -56, 'อุณหภูมิ ไฟเลี้ยง bias Tx และ Rx'); },
   a => { hp(a, ['x16hpan']); fire(tType(a, 'sudo ethtool -m enp3s0', ['Vendor PN          : SFP-10G-SR-X', 'Vendor SN          : EX24110123', 'Laser output power : 0.5623 mW / -2.50 dBm', 'Receiver ... power : 0.4467 mW / -3.50 dBm', 'rx power low warning threshold: -12.00 dBm', 'rx power low alarm threshold  : -16.00 dBm'], '', 120)); a.chip(700, 215, 'ค่าแสงพิมพ์ทั้ง mW และ dBm'); },
   a => { rxv = -3.5; M.rx = rxv; cardDom(a); a.chip(560, 205, '0.4467 mW = 10 × log10(0.4467) = −3.50 dBm'); },
   a => { dust(a, true); fire((async () => { for (let v = -3.5; v >= -13.2; v -= .4) { rxv = +v.toFixed(1); M.rx = rxv; cardDom(a); await a.sleep(90); } rxv = -13.2; M.rx = rxv; cardDom(a); })()); hp(a, ['x16hfar']); chipAt(a, [6.9, 9, .5], -60, -50, 'หัวไฟเบอร์สกปรก: −13.2 อยู่ช่อง warning', 'may'); },
   a => { fire((async () => { chipAt(a, [6.9, 9, .5], -60, -50, 'ส่องด้วยกล้อง เช็ด แล้วเสียบใหม่'); await a.sleep(1800); dust(a, false); rxv = -3.5; M.rx = rxv; cardDom(a); chipAt(a, [6.9, 9, .5], -60, -50, 'อ่านใหม่: กลับมา −3.50 dBm'); })()); },
   a => { rxv = -Infinity; M.rx = rxv; cardDom(a); hp(a, ['x16hmod']); chipAt(a, MOD, -60, -56, '-inf: ไม่ได้เสียบ สลับ Tx/Rx หรืออีกฝั่งปิด', 'bad'); },
   a => { rxv = -3.5; M.rx = rxv; cardDom(a); chipAt(a, MOD, -60, -56, 'ห้ามมองเข้าช่องโมดูลหรือปลายไฟเบอร์', 'bad'); }]
];
function domTable(api, show) { const g = api.q('#x16dom'); if (g) g.style.opacity = show ? 1 : 0; }

/* ---------- lab ---------- */
const LS = [{id: 'dirty', rx: -13.2}, {id: 'swap', rx: -Infinity}, {id: 'fibre', rx: -14.1}, {id: 'module', rx: -17.0}];
let LB;
const labInit = () => ({s: -1, rx: -3.5, cleaned: false, swapped: false, fibre: false, module: false, peeked: false, log: [], fixed: false, busy: false});
function labRx() {
  if (LB.s < 0) return -3.5;
  const id = LS[LB.s].id;
  if (id === 'swap') return LB.swapped ? -3.5 : -Infinity;
  if (id === 'dirty') return LB.cleaned ? -3.5 : -13.2;
  if (id === 'fibre') return LB.fibre ? -3.5 : -14.1;
  return LB.module ? -3.5 : -17.0;
}
const ACT = [['read', 'sudo ethtool -m enp3s0'], ['clean', 'ส่อง เช็ดหัวไฟเบอร์ แล้วเสียบใหม่'], ['swaptx', 'สลับ Tx/Rx ของหัว LC'], ['fibre', 'เปลี่ยนไฟเบอร์เส้นใหม่'], ['module', 'เปลี่ยนโมดูล'], ['peek', 'มองเข้าช่องโมดูลว่ามีแสงไหม']];
async function labAct(api, k) {
  if (LB.s < 0 || LB.busy) return; LB.busy = true;
  const [id, t] = ACT[k];
  try {
    if (id === 'peek') { LB.peeked = true; hp(api, ['x16hmod']); chipAt(api, MOD, -60, -56, 'ห้ามทำ แสงมองด้วยตาไม่เห็น ใช้กล้องส่องหัวไฟเบอร์เท่านั้น', 'bad'); await spin(api, 1500); }
    else if (id === 'read') {
      const v = labRx(); M.rx = v; dust(api, false);
      await Promise.all([spin(api, 900), tType(api, 'sudo ethtool -m enp3s0 | grep -i power', [`Receiver ... power : ${v === -Infinity ? '0.0000 mW / -inf dBm' : `${mW(v).toFixed(4)} mW / ${v.toFixed(2)} dBm`}`, 'rx power low warning threshold: -12.00 dBm', 'rx power low alarm threshold  : -16.00 dBm'])]);
      LB.log.push(['อ่านค่า', `${fmt(v)} dBm`, zone(v)]);
    } else {
      if (id === 'clean') { LB.cleaned = true; dust(api, true); hp(api, ['x16hfar', 'x16hmod']); await spin(api, 900); dust(api, false); }
      if (id === 'swaptx') { LB.swapped = !LB.swapped; hp(api, ['x16hmod']); await spin(api, 900); }
      if (id === 'fibre') { LB.fibre = true; hp(api, ['x16hfib']); await spin(api, 900); }
      if (id === 'module') { LB.module = true; hp(api, ['x16hmod']); await spin(api, 900); }
      LB.log.push([t, 'ยังไม่ได้อ่านค่าใหม่', ['', 'done']]);
      M.rx = labRx(); M.swap = false; frame(api, 0);
      tType(api, `# ${t}`);
    }
    LB.fixed = labRx() > WARN;
  } finally { LB.busy = false; }
  api.side(labSide(api)); labLog(api);
}
function labCard(api) {
  api.cardA('Rx ของ enp3s0 ต่ำ ไล่ทีละอย่าง', LB.s < 0 ? 'กดสุ่มอาการก่อน' : 'ทำทีละอย่าง แล้วอ่านค่าใหม่ทุกครั้ง', `<div class="defs">${ACT.map(([id, t], k) => `<button data-a="${k}" ${LB.s < 0 ? 'disabled' : ''}>${id === 'read' ? `<code>${t}</code>` : t}</button>`).join('')}</div>
   <p class="defnote">ลำดับในเล่ม: อ่านรุ่นและค่า, ถ้า -inf ให้เช็กการเสียบและ Tx/Rx, ถ้าอยู่ช่อง warning หรือ alarm ให้ส่องและทำความสะอาดก่อน, ยังต่ำค่อยสลับไฟเบอร์ แล้วจึงสลับโมดูล</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; fire(labAct(api, +b.dataset.a)); };
}
function labLog(api) { api.cardB('จดค่าทุกครั้ง', 'ค่าตัวอย่าง', `<div class="mes"><table><thead><tr><th>#</th><th>ทำอะไร</th><th>Rx</th></tr></thead><tbody>${LB.log.length ? LB.log.map((r, i) => `<tr><td>${i + 1}</td><td>${E(r[0])}</td><td>${r[2][1] === 'done' ? `<span class="sample">${r[1]}</span>` : api.res(r[1] + ' ' + r[2][0], r[2][1])}</td></tr>`).join('') : '<tr class="empty"><td colspan="3">ยังไม่มีบันทึก</td></tr>'}</tbody></table></div>`); }
function labSide(api) {
  if (LB.s < 0) return `<div class="blk stepc"><h3><i>?</i>ลิงก์แสงมีปัญหา</h3><p>กด <b>สุ่มอาการ</b> แล้วไล่ตามลำดับในเล่ม ทำทีละอย่าง และอ่านค่าใหม่ทุกครั้ง</p></div>`;
  const id = LS[LB.s].id, reads = LB.log.filter(r => r[0] === 'อ่านค่า').length;
  const order = [];
  if (LB.module && !LB.fibre) order.push('เปลี่ยนโมดูลก่อนสลับไฟเบอร์');
  if ((LB.fibre || LB.module) && !LB.cleaned && id !== 'swap') order.push('ยังไม่ได้ส่องและทำความสะอาดก่อนเปลี่ยนของ');
  let streak = 0, multi = false; for (const r of LB.log) { if (r[0] === 'อ่านค่า') streak = 0; else if (++streak > 1) multi = true; }
  const WHY = {dirty: 'หัวไฟเบอร์สกปรก ส่องและเช็ดแล้วค่ากลับมาปกติ', swap: 'Rx เป็น -inf เพราะสลับ Tx/Rx พอสลับกลับก็มีแสงเข้า', fibre: 'เช็ดแล้วยังต่ำ สลับไฟเบอร์เส้นใหม่แล้วหาย แปลว่าไฟเบอร์เส้นเดิมเสีย', module: 'เช็ดและสลับไฟเบอร์แล้วยังต่ำ สลับโมดูลแล้วหาย แปลว่าโมดูลมีปัญหา'}[id];
  const done = LB.fixed && LB.log.length && LB.log[LB.log.length - 1][0] === 'อ่านค่า' && LB.log[LB.log.length - 1][2][1] === 'ok';
  return `<div class="blk stepc"><h3><i>${done ? '✓' : '?'}</i>${done ? 'Rx กลับมาปกติ' : 'Rx ของ enp3s0 ผิดปกติ'}</h3><p>${done ? E(WHY) : 'อ่านค่าก่อน แล้วแก้ทีละอย่างตามลำดับในเล่ม'}</p></div>
   <div class="blk"><ul class="x16-ck"><li>${api.res(reads ? 'ทำแล้ว' : 'ยัง', reads ? 'ok' : 'may')} อ่านค่าด้วย ethtool -m (${reads} ครั้ง)</li>${multi ? `<li>${api.res('ควรแก้', 'may')} เปลี่ยนหลายอย่างโดยไม่อ่านค่าคั่น จึงไม่รู้ว่าอย่างไหนแก้ได้</li>` : ''}${order.map(o => `<li>${api.res('ลำดับ', 'may')} ${o}</li>`).join('')}${LB.peeked ? `<li>${api.res('อันตราย', 'bad')} มองเข้าช่องโมดูล ห้ามทำ</li>` : ''}</ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-16',
  title: 'ตัวนับ error และค่าแสง DOM (dBm)',
  sub: 'ลิงก์ขึ้นเต็มความเร็วแล้ว แต่ error เล็ก ๆ อาจซ่อนอยู่ใน counter และในค่าแสงของโมดูล ต้อง **เก็บก่อนและหลังแล้วลบกัน** และตัดสินแสงด้วย threshold ของโมดูลตัวนั้น',
  cap: 'ชื่อการ์ด รุ่นโมดูล counter และค่าแสงเป็นตัวอย่าง',
  alt: 'tester-07 มีการ์ดแลน eno1 ต่อสาย LAN ไปที่ SW-800 และการ์ด enp3s0 ที่เสียบโมดูล SFP+ ต่อไฟเบอร์ไปอีกฝั่ง แผงด้านขวาแสดง counter และค่า DOM',
  view: [1040, 560],
  css: `
#scene .x16-tb{fill:#1d2328;stroke:#0d1013}#scene .x16-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x16-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x16-tl.p{fill:#9fe3b5!important}#scene .x16-tl.r{fill:#ff8a8a!important}
#scene .x16-dot{opacity:0}#scene .x16-dot.on{opacity:1}
#scene .x16-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x16-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}
#scene .x16-dot.l{fill:#ff5a7a;stroke:#fff;stroke-width:1.2;opacity:.9}
#scene .x16-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}
#scene .x16-fib{fill:none;stroke:#f08a24;stroke-width:3;stroke-linejoin:round}
#scene .x16-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x16-hl.on{opacity:1}
#scene .x16-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .nm{font:600 13.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x16-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x16-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}
#scene .x16-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene #x16kink{fill:var(--r);transition:opacity .3s}#scene #x16dust{fill:#8a5a2b;transition:opacity .3s}
#scene .x16-pan{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x16-row text{font:500 12.5px var(--mono)}#scene .x16-row .v{font-weight:700;fill:var(--blue)}
#scene .x16-row.bad .v,#scene .x16-row.bad .z{fill:var(--r)}#scene .x16-row.may .v,#scene .x16-row.may .z{fill:var(--yink)}
#scene .x16-row .z{font:500 12px var(--sans);fill:var(--g)}
#scene .x16-bar{fill:var(--g)}#scene .x16-bar.may{fill:var(--y)}#scene .x16-bar.bad{fill:var(--r)}#scene .x16-barbg{fill:var(--line2)}
#scene .x16-ph{font:600 12.5px var(--sans);fill:var(--blue)}
#scene .x16-file{transition:opacity .3s}#scene .x16-file rect{fill:#fffdf5;stroke:#8a8a8a}#scene .x16-file text{font:500 12px var(--mono);fill:#222!important}
#scene .x16-sm{font:500 11px var(--mono);fill:var(--ink2)}
.x16-pre{margin:10px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere}
.x16-hot{color:var(--r);font-weight:700}
.x16-diff td:first-child{width:auto;font:500 12.5px var(--mono)}
.x16-diff input{width:100%;min-width:80px;height:34px;border:1px solid var(--line);background:var(--soft);padding:0 6px;font:500 13px var(--mono);color:var(--ink)}
.x16-m{font:500 12.5px var(--mono)}.mes td.x16-m{width:auto}
.x16-two{grid-template-columns:1fr 1fr}
.x16-strip{margin:10px 16px 0;height:14px;background:var(--gsoft);border:1px solid var(--g);position:relative}
.x16-strip i{position:absolute;right:0;top:0;bottom:0;background:var(--r)}
.x16-line{position:relative;height:28px;margin:14px 16px 0}
.x16-line span{position:absolute;top:0;bottom:0;display:grid;place-items:center;font-size:12px;overflow:hidden;white-space:nowrap}
.x16-line span.ok{background:var(--gsoft);color:var(--g)}.x16-line span.may{background:var(--ysoft);color:var(--yink)}.x16-line span.bad{background:var(--rsoft);color:var(--r)}
.x16-line b{position:absolute;top:-5px;bottom:-5px;width:0;border-left:3px solid var(--blue)}
.x16-f{font:500 13px/1.5 var(--mono);color:var(--ink);padding-top:4px}
.big{font:600 28px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}.big small{font:500 14px var(--sans);color:var(--ink2)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.fin{display:grid;gap:8px;padding:12px 16px 4px}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x16-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'counter เป็นยอดสะสม ต้องลบกัน',
      say: ['การ์ดแลนนับเฟรมที่รับเข้ามาเองตลอดเวลา ดูตัวเลข rx_packets ในแผงมุมขวาบนที่วิ่งขึ้นไปเรื่อย ๆ ตามจุดสีเหลืองที่เข้าการ์ด',
        'ตัวเลขใน ethtool -S เป็นยอดสะสมตั้งแต่เปิดเครื่องหรือโหลด driver ค่าเดี่ยว ๆ จึงตอบอะไรไม่ได้ เพราะอาจมาจากตอนมีคนถอดเสียบสายเมื่อวานก็ได้',
        'ถ้าสายมีจุดเสีย เฟรมจะเสียทีละนิด ping ไม่หลุดเลย แต่การ์ดนับไว้เองใน counter ดูจุดสีแดงที่เกิดหลังจุดเสียบนสาย และตัวเลข crc ที่เพิ่มขึ้น',
        'วิธีที่ถูกคือเก็บค่าก่อนทดสอบลงไฟล์ before.txt',
        'จากนั้นรันการทดสอบ ตัวอย่างนี้คือสคริปต์ของสถานีที่รันสิบนาที ชื่อสคริปต์เป็นชื่อสมมติ',
        'เมื่อจบให้เก็บค่าหลังทดสอบลง after.txt แล้วใช้ diff เทียบสองไฟล์',
        'เอาค่าหลังลบค่าก่อน จะได้จำนวนที่เพิ่มในรอบนี้ ซึ่งเป็นตัวเลขที่ใช้ตัดสินจริง',
        'อย่ารีเซ็ต counter ด้วยการ rmmod บนเครื่องสถานี ให้ใช้วิธีเก็บก่อนและหลังแทน'],
      p: 'ตัวเลขใน `ethtool -S` **สะสมตั้งแต่เปิดเครื่องหรือโหลด driver** ค่าเดี่ยว ๆ ตอบอะไรไม่ได้ ให้เก็บลงไฟล์ก่อนและหลังทดสอบ แล้วลบกัน เฟรมเสียทีละนิด **ping ไม่หลุด** แต่การ์ดนับไว้ใน counter',
      photos: [{f: 'patch_cable_rj45.jpg', t: 'สาย LAN เส้นเดียวที่หัวหลวมหรือสายพับ ทำให้ rx_crc_errors ค่อย ๆ เพิ่มได้ ทั้งที่ ping ยังผ่าน'}],
      kv: [['ethtool -S', 'ยอดสะสม ต้องเก็บก่อนและหลัง'], ['diff before.txt after.txt', 'เห็นเฉพาะ counter ที่เปลี่ยน'], ['ตัวอย่าง', 'crc 0 → 50 = เพิ่ม 50 ในรอบนี้'], ['รีเซ็ต', 'ไม่ใช้ `rmmod` บนเครื่องสถานี']],
      mis: ['ใช้ `ethtool -S` **ค่าเดียว** ตัดสินผล ตัวเลขอาจมาจากตอนมีคนถอดเสียบสายเมื่อวาน', 'รีเซ็ต counter ด้วย `rmmod` บนเครื่องสถานี ให้ใช้วิธีเก็บก่อนและหลังแทน'],
      q: {q: 'ก่อนทดสอบ rx_crc_errors = 12 หลังทดสอบ = 12 สรุปว่าอะไร', o: ['สายเสีย เพราะมี crc 12', 'รอบนี้ crc ไม่เพิ่ม', 'ต้อง rmmod แล้ววัดใหม่'], a: 1, w: '12 เป็นยอดสะสมจากก่อนหน้า สิ่งที่ใช้ตัดสินคือส่วนที่เพิ่มในรอบนี้ ซึ่งเท่ากับ 0'}},
    {t: 'counter ไหนชี้ไปที่อะไร',
      say: ['counter แต่ละตัวชี้ไปที่ต้นเหตุคนละที่ ตัวแรกคือ rx_crc_errors แปลว่า CRC ท้ายเฟรมไม่ผ่าน ดูจุดสีแดงที่เสียหลังจุดเสียบนสาย',
        'crc ส่วนใหญ่มาจากสาย หัวต่อ หรือสัญญาณ',
        'อีกกลุ่มคือ rx_missed_errors และ rx_dropped ดูจุดที่หายไปตรงการ์ด แปลว่าการ์ดรับเฟรมได้ แต่เครื่องรับไม่ทัน',
        'กลุ่มนี้เป็นปัญหาฝั่ง tester ไม่ใช่สาย การแยกสองกลุ่มนี้ให้ออกช่วยให้ไม่ไปเปลี่ยนสายผิดจุด',
        'ชื่อ counter ต่างกันตาม driver เช่น igb ใช้ rx_crc_errors แต่การ์ดอื่นอาจใช้ rx_fcs_errors ถ้า driver รองรับ ให้ใส่ --groups eth-mac จะได้ชื่อตามมาตรฐาน IEEE',
        'อีกคำสั่งคือ ip -s -s link ซึ่งใช้ชื่อเดียวกันทุกการ์ด ต้องใส่ -s สองตัวจึงจะเห็นแถว RX errors',
        'ตัวอย่างบนจอ error รวม 50 และทั้ง 50 อยู่ในช่อง crc เราจึงสงสัยสายก่อน'],
      p: '**rx_crc_errors** คือ CRC ท้ายเฟรมไม่ผ่าน ส่วนใหญ่มาจาก **สาย หัวต่อ สัญญาณ** ส่วน **rx_missed_errors / rx_dropped** คือการ์ดรับได้แต่ **เครื่องรับไม่ทัน** เป็นปัญหาฝั่ง tester ชื่อ counter ต่างกันตาม driver และ `ip -s -s link` ใช้ชื่อเดียวกันทุกการ์ด',
      photos: [{f: 'rj45_ports.jpg', t: 'ช่อง RJ45 ที่หน้าสัมผัสสกปรกหรือหลวมเป็นต้นเหตุของ crc ได้เหมือนตัวสาย'}],
      kv: [['rx_crc_errors', 'สาย หัวต่อ สัญญาณ'], ['rx_missed_errors / rx_dropped', 'เครื่องรับไม่ทัน ฝั่ง tester'], ['ชื่อตาม IEEE', '`ethtool -S eno1 --groups eth-mac` ถ้า driver รองรับ'], ['ip -s -s link', 'ใส่ `-s` สองตัวจึงเห็นแถว RX errors']],
      mis: ['เห็น crc เพิ่มแล้วสรุปว่า DUT เสีย ต้อง **เปลี่ยนสายแล้วทดสอบซ้ำ** ก่อน'],
      q: {q: 'rx_missed_errors เพิ่ม แต่ rx_crc_errors ไม่เพิ่ม ควรสงสัยอะไร', o: ['สาย LAN เสีย', 'เครื่อง tester รับไม่ทัน', 'หัวไฟเบอร์สกปรก'], a: 1, w: 'missed แปลว่าการ์ดรับเฟรมได้แต่เครื่องรับไม่ทัน เป็นปัญหาฝั่ง tester ไม่ใช่สาย'}},
    {t: 'อัตราเฟรมเสีย',
      say: ['ถ้าอยากรู้ว่าเสียมากหรือน้อย ให้คิดเป็นอัตรา และต้องรู้ก่อนว่า rx_packets นับเฉพาะเฟรมดี',
        'เฟรมทั้งหมดจึงเท่ากับเฟรมดีบวกเฟรมเสีย ส่วนอัตราคือเฟรมเสียหารด้วยเฟรมทั้งหมด',
        'ตัวอย่างในเล่มมีเฟรมดีสองล้าน และเฟรมเสียห้าสิบ ห้าสิบหารด้วยสองล้านห้าสิบ ได้ประมาณยี่สิบห้าในล้าน ดูตัวเลขในการ์ดที่ไล่ขึ้นตาม',
        'ตัวเลขนี้ดูน้อย แต่ถ้า spec กำหนดว่า crc ต้องเพิ่มเป็นศูนย์ รอบนี้ก็ไม่ผ่าน',
        'เมื่อมีเฟรมเสีย ให้เปลี่ยนสายแล้วรันซ้ำก่อนสรุปว่า DUT เสีย ดูจุดเสียบนสายที่หายไปหลังเปลี่ยนสาย และ crc ที่ไม่เพิ่มอีก',
        'สาย mgmt ที่ดีบนโต๊ะควรได้ crc เพิ่มเป็นศูนย์ ส่วนเกณฑ์จริงให้ดูจาก test spec ของสินค้า'],
      p: '`rx_packets` นับเฉพาะเฟรมดี เฟรมทั้งหมดจึงเท่ากับดีบวกเสีย อัตราคือ **เสีย ÷ (ดี + เสีย)** ตัวเลขดูน้อย แต่ถ้า spec กำหนดว่า crc ต้องเพิ่ม 0 ก็ **ไม่ผ่าน** ให้เปลี่ยนสายแล้วรันซ้ำก่อนสรุปว่า DUT เสีย',
      kv: [['ตัวอย่าง', '50 ÷ (2,000,000 + 50) ≈ 2.5 × 10⁻⁵ = 25 ในล้าน'], ['สาย mgmt ที่ดี', 'crc เพิ่ม 0'], ['เกณฑ์จริง', 'ดูจาก test spec ของสินค้า']],
      mis: ['เห็น crc เพิ่มแล้วสรุปว่า DUT เสีย ต้องเปลี่ยนสายแล้วทดสอบซ้ำก่อน', 'เห็นอัตราเล็กแล้วปล่อยผ่าน ทั้งที่ spec ให้ crc เพิ่ม 0'],
      q: {q: 'rx_packets เพิ่ม 999,990 และ crc เพิ่ม 10 อัตราเฟรมเสียเท่าไร', o: ['10 ในล้าน', '1 ในล้าน', '100 ในล้าน'], a: 0, w: '10 ÷ (999,990 + 10) = 10 ÷ 1,000,000 = 10 ในล้าน'}},
    {t: 'DOM: ค่าแสงของโมดูล',
      say: ['โมดูลแสงอย่าง SFP วัดค่าของตัวเองได้ เรียกว่า DOM ย่อมาจาก Digital Optical Monitoring ดูโมดูลสีเงินที่เสียบอยู่ในการ์ด enp3s0',
        'DOM มีห้าค่า คืออุณหภูมิ แรงดันไฟเลี้ยง กระแส bias ของเลเซอร์ แสงขาออกที่เรียกว่า Tx และแสงขาเข้าที่เรียกว่า Rx แต่ละค่ามี threshold สี่ระดับที่ผู้ผลิตเขียนไว้ในโมดูล',
        'คำสั่ง ethtool -m อ่าน EEPROM ของโมดูล ถ้า driver และโมดูลรองรับ บนจอจะเห็นรุ่น serial และค่าแสงทั้งหน่วย mW และ dBm',
        'แปลงหน่วยด้วยสูตร dBm เท่ากับสิบคูณ log ฐานสิบของ mW ตัวอย่าง Rx 0.4467 mW ได้ลบ 3.50 dBm ซึ่งอยู่ช่วงปกติ',
        'ถ้าหัวไฟเบอร์อีกฝั่งสกปรก ดูจุดแสงที่ไปไม่ถึงปลาย และ Rx ที่ลดลงเหลือลบ 13.2 ซึ่งต่ำกว่าเส้น warning ที่ลบ 12 แต่ยังสูงกว่าเส้น alarm ที่ลบ 16 ลิงก์ยังขึ้นแต่เหลือขอบน้อย',
        'ให้ส่องและทำความสะอาดหัวไฟเบอร์ เสียบใหม่ แล้วอ่านใหม่ ถ้ายังต่ำ ให้สลับไฟเบอร์ก่อน แล้วค่อยสลับโมดูล ทีละอย่าง และจดค่าทุกครั้ง',
        'ถ้า Rx เป็น -inf แปลว่าไม่มีแสงเข้าเลย ให้ดูว่าเสียบไฟเบอร์ไหม สลับ Tx กับ Rx หรือเปล่า และอีกฝั่งเปิดพอร์ตไหม',
        'และห้ามมองเข้าช่องโมดูลหรือปลายไฟเบอร์ที่ต่ออยู่ เพราะแสงนี้มองด้วยตาไม่เห็น ช่องที่ไม่ใช้ให้ปิดฝาไว้เสมอ'],
      p: '**DOM** มี 5 ค่า: อุณหภูมิ ไฟเลี้ยง กระแส bias แสงขาออก (Tx) และแสงขาเข้า (Rx) แต่ละค่ามี threshold 4 ระดับในโมดูล `ethtool -m` อ่านค่าเป็น mW และ dBm โดย `dBm = 10 × log10(mW)` และต้องตัดสิน Rx ด้วย **threshold ของโมดูลตัวนั้น**',
      photos: [{f: 'sfp_module.jpg', t: 'โมดูล SFP+ 10G ป้ายบอก 850nm และ SN ซึ่งเป็นตัวเดียวกับ Vendor SN ที่ ethtool -m อ่านได้ ปลายสีดำคือฝาปิดช่องเสียบไฟเบอร์'}, {f: 'fibre_inspection_scope.jpg', t: 'กล้องส่องหัวไฟเบอร์ เสียบหัวสายที่ปลายขวา แล้วมองทางช่องตาซ้าย ใช้ตัวนี้เท่านั้น ห้ามมองเข้าช่องโมดูลด้วยตาเปล่า'}],
      kv: [['0 dBm', '1 mW'], ['−3 dBm', 'ราว 0.5 mW ลด 3 dB = ครึ่ง'], ['−10 dBm', '0.1 mW ลด 10 dB = หนึ่งในสิบ'], ['หลาย lane', 'QSFP, OSFP lane ที่ต่ำกว่าเพื่อนมากมักมีปัญหา']],
      mis: ['**มองเข้าช่องโมดูลหรือปลายไฟเบอร์ที่ต่ออยู่** แสงมองด้วยตาไม่เห็น ห้ามส่องด้วยแว่นขยายหรือกล้องทั่วไป', 'ตัดสิน Rx ด้วยตัวเลขที่จำมา ต้องใช้ threshold **ของโมดูลตัวนั้น**'],
      q: {q: 'Rx −13.2 dBm โมดูลมี warning ต่ำ −12 และ alarm ต่ำ −16 ควรทำอะไรก่อน', o: ['เปลี่ยนโมดูลทันที', 'ส่องและทำความสะอาดหัวไฟเบอร์ เสียบใหม่ แล้วอ่านใหม่', 'ไม่ต้องทำอะไรเพราะลิงก์ยังขึ้น'], a: 1, w: 'ค่าอยู่ช่อง warning ลำดับในเล่มคือทำความสะอาดก่อน ยังต่ำค่อยสลับไฟเบอร์ แล้วจึงสลับโมดูล'}}
  ],
  draw(api) {
    I = api.iso(26, 560, 250);
    const {P, fy, fx, text, line, path, cbox, pts} = I;
    const hl = (id, a) => `<polygon class="x16-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const fxr = (xF, y0, y1, z0, z1) => [[xF, y0, z0], [xF, y1, z0], [xF, y1, z1], [xF, y0, z1]];
    let s = I.grid(-8, 18, -2, 12);
    // cables
    s += path(COP, 'x16-cab') + path(FIB, 'x16-fib');
    const [kx, ky] = ptAt(P3(COP), KINK); s += `<g id="x16kink" style="opacity:0"><circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="7" style="fill:none;stroke:var(--r);stroke-width:2.5"/><text x="${kx.toFixed(1)}" y="${(ky + 24).toFixed(1)}" text-anchor="middle" class="x16-lb" style="fill:var(--r)">จุดเสียบนสาย</text></g>`;
    // tester-07 tower with a NIC: RJ45 eno1 and SFP+ cage enp3s0 with a module
    s += cbox(-6, 4, 0, 3, 3.6, 2.8, '#c9cdd2');
    s += cbox(-3.02, 4.3, 1.4, .05, 2.9, .9, '#b9bfc6');
    s += fx(-3, 4.6, 5.4, 1.6, 2.1, 'x16-rj');
    s += cbox(-3, 6.05, 1.62, 1.25, .7, .36, '#c3c7cd') + cbox(-1.75, 6.05, 1.62, .25, .7, .36, '#1b1d20');
    s += cbox(-1.5, 6.1, 1.65, .35, .25, .3, '#e9e2cc') + cbox(-1.5, 6.45, 1.65, .35, .25, .3, '#e9e2cc');
    s += text(-3, 5, 2.3, 'eno1', 'x16-lb', -6) + text(-2.3, 6.4, 2.1, 'enp3s0 SFP+', 'x16-lb', -12);
    s += hl('x16hnic', fxr(-2.98, 4.4, 5.6, 1.45, 2.25)) + hl('x16hmod', rect3(-3.1, 5.9, -1.1, 6.9, 2.05));
    s += text(-4.5, 4, 2.8, 'tester-07', 'nm', -10);
    // DUT (copper side)
    s += cbox(4, -1, 0, 13, 4, 1.3, '#3a3f45');
    s += fy(3, 4.6, 5.6, .35, .95, 'x16-rj') + fy(3, 6, 7, .35, .95, 'x16-rj');
    for (let k = 0; k < 6; k++) s += fy(3, 9 + k * 1.3, 10.1 + k * 1.3, .35, 1.0, 'x16-port');
    s += text(5.1, 3, .1, 'MGMT', 'x16-lb', 16) + text(10.5, -1, 1.3, 'SW-800 (DUT)', 'nm', -8);
    s += hl('x16hcu', [[-2.4, 5, .05], [5.1, 5, .05], [5.1, 5, .5], [-2.4, 5, .5]]);
    // far end of the fibre: bench switch with an SFP+ port
    s += cbox(5, 7, 0, 5, 2, .8, '#d7dade');
    s += fy(9, 6.5, 7.3, .2, .55, 'x16-port') + fy(9, 7.6, 8.4, .2, .55, 'x16-port') + fy(9, 8.7, 9.5, .2, .55, 'x16-port');
    s += text(8.5, 10.6, 0, 'อีกฝั่งของไฟเบอร์ (ตัวอย่าง)', 'sb', 20);
    const [dx, dy] = P(6.9, 9.1, .45); s += `<ellipse id="x16dust" style="opacity:0" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" rx="9" ry="6"/>`;
    s += hl('x16hfar', [[6.4, 9.02, .1], [7.4, 9.02, .1], [7.4, 9.02, .7], [6.4, 9.02, .7]]) + hl('x16hfib', [[-1.2, 10.4, .05], [6.9, 10.4, .05], [6.9, 10.4, .4], [-1.2, 10.4, .4]]);
    for (let i = 0; i < 18; i++) s += `<circle class="x16-dot" id="x16d${i}" r="4.4"/>`;
    // before / after files
    const file = (id, x, nm) => `<g class="x16-file" id="${id}" style="opacity:0"><rect x="${x}" y="22" width="92" height="52" rx="3"/><text x="${x + 8}" y="40">${nm}</text><text class="v" x="${x + 8}" y="62">crc: 0</text></g>`;
    s += file('x16fb', 482, 'before.txt') + file('x16fa', 586, 'after.txt');
    // live panel
    const PX = 700, PY = 12;
    s += `<rect class="x16-pan" x="${PX}" y="${PY}" width="328" height="186" rx="6"/><text class="x16-ph" x="${PX + 12}" y="${PY + 20}">counter ของ eno1 (ethtool -S)</text>`;
    const row = (id, y, n, v) => `<g class="x16-row" id="${id}"><text x="${PX + 12}" y="${y}">${n}</text><text class="v" id="${id.replace('x16r', 'x16c')}" x="${PX + 316}" y="${y}" text-anchor="end">${v}</text></g>`;
    s += row('x16rpk', PY + 42, 'rx_packets', '0') + row('x16rcrc', PY + 62, 'rx_crc_errors', '0') + row('x16rmiss', PY + 82, 'rx_missed_errors', '0');
    s += `<text class="x16-ph" x="${PX + 12}" y="${PY + 112}">DOM ของ enp3s0 (ethtool -m)</text>`;
    s += `<g class="x16-row" id="x16rrx"><text x="${PX + 12}" y="${PY + 134}">Rx</text><text class="v" id="x16rx" x="${PX + 120}" y="${PY + 134}" text-anchor="end">-3.50 dBm</text><text class="z" id="x16rxz" x="${PX + 316}" y="${PY + 134}" text-anchor="end">ปกติ</text></g>`;
    s += `<rect class="x16-barbg" x="${PX + 12}" y="${PY + 144}" width="150" height="8"/><rect class="x16-bar" id="x16rxbar" x="${PX + 12}" y="${PY + 144}" width="0" height="8"/>`;
    s += `<g id="x16dom" style="opacity:0"><text class="x16-sm" x="${PX + 176}" y="${PY + 152}">Tx -2.50 dBm</text><text class="x16-sm" x="${PX + 12}" y="${PY + 174}">อุณหภูมิ ไฟเลี้ยง bias: อ่านได้เหมือนกัน</text></g>`;
    s += `<polygon class="x16-hl" id="x16hpan" points="${PX - 3},${PY - 3} ${PX + 331},${PY - 3} ${PX + 331},${PY + 189} ${PX - 3},${PY + 189}"/>`;
    // terminal
    const [mx, my] = P(-4.5, 4, 2.8);
    s += `<path class="x16-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 200},${TM.y + TM.n * TM.lh + 30}"/>`;
    s += `<g><rect class="x16-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x16-tt" x="${TM.x + 12}" y="${TM.y + 17}">tdev@tester-07 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x16-tl" id="x16t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    return s + '</g>';
  },
  before(api, k) {
    api.chip(null); hp(api, []); Object.assign(M, {cu: k < 3, kink: false, slow: false, fib: true, dirty: false, rx: -3.5, swap: false});
    kink(api, false); dust(api, false); file(api, 'x16fb', false); file(api, 'x16fa', false); domTable(api, k === 3);
    C.pk = 20342169; C.crc = 0; C.miss = 0; lastK = [];
    cnt = [['rx_packets', 20342169, 22342169], ['rx_crc_errors', 0, 50], ['rx_missed_errors', 0, 0]]; sym = 0; good = 2000000; bad = 50; rxv = -3.5;
    nDot = 0; frame(api, 0); panel(api); tSet(api, [{t: '$ ', c: 'p'}]);
    if (k === 0) diffB(api); if (k === 1) ipsB(api); if (k === 2) rateB(api); if (k === 3) domB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x16hmod', 'x16hfib']); chipAt(api, MOD, -60, -56, 'ลิงก์แสงของ enp3s0 มีปัญหา', 'may'); fire(spin(api, 3500)); }
      if (i === 1) { hp(api, ['x16hpan']); api.chip(700, 215, 'อ่านค่าก่อน แล้วแก้ทีละอย่าง'); fire(spin(api, 3500)); }
      if (i === 2) { hp(api, ['x16hfar']); chipAt(api, [6.9, 9, .5], -60, -50, 'ส่องและเช็ดก่อนเปลี่ยนของ'); fire(spin(api, 3000)); }
      if (i === 3) { hp(api, ['x16hmod']); chipAt(api, MOD, -60, -56, 'ห้ามมองเข้าช่องโมดูล', 'bad'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ไล่ลิงก์แสง', run: 'สุ่มอาการ',
    photos: [{f: 'fibre_inspection_scope.jpg', t: 'ขั้นส่องหัวไฟเบอร์ใช้กล้องแบบนี้ เสียบหัวสายที่ปลายขวา แล้วมองทางช่องตาซ้าย'}, {f: 'lc_connector.jpg', t: 'หัว LC สองหัวคู่กัน หัวหนึ่งคือ Tx อีกหัวคือ Rx ถ้าเสียบสลับกัน Rx จะเป็น -inf'}],
    say: ['ในห้องทดลองนี้ ค่าแสงขาเข้าของการ์ด enp3s0 ผิดปกติ และเราต้องหาว่าเป็นเพราะอะไร',
      'กดสุ่มอาการ แล้วเริ่มจากอ่านค่าด้วย ethtool -m ดูว่า Rx อยู่ช่องไหนเมื่อเทียบกับ threshold ของโมดูล',
      'จากนั้นแก้ทีละอย่างตามลำดับในเล่ม คือส่องและเช็ดก่อน แล้วสลับไฟเบอร์ แล้วจึงสลับโมดูล และอ่านค่าใหม่ทุกครั้งเพื่อจดลงตาราง',
      'ถ้า Rx เป็น -inf ให้ดู Tx กับ Rx ของหัว LC ก่อน และห้ามมองเข้าช่องโมดูลเด็ดขาด'],
    enter(api) {
      api.chip(null); hp(api, []); Object.assign(M, {cu: false, kink: false, slow: false, fib: true, dirty: false, rx: -3.5, swap: false});
      kink(api, false); dust(api, false); file(api, 'x16fb', false); file(api, 'x16fa', false); domTable(api, true);
      LB = labInit(); frame(api, 0); panel(api); tSet(api, [{t: '$ ', c: 'p'}]);
      labCard(api); labLog(api); api.side(labSide(api));
    },
    async go(api) {
      LB = labInit(); LB.s = Math.floor(Math.random() * LS.length);
      M.rx = labRx(); M.swap = false; dust(api, false);
      tSet(api, [{t: '# อาการใหม่: ลิงก์แสงของ enp3s0 ผิดปกติ (ตัวอย่าง)', c: 'p'}, {t: '$ ', c: 'p'}]);
      labCard(api); labLog(api); api.side(labSide(api));
      await spin(api, 2500); panel(api);
    }
  }
});
}
