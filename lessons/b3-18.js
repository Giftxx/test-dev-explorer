/* สรุป Linux (เล่ม 3) · หน้า 18 SONiC: เช็กเครื่อง PSU พัดลม และพอร์ต
   Facts: TestBench/handbook/summary4/p18_sonic.py (deeper: handbook-linux/src/L8.py 8.1-8.3)
   Real computation: uptime string -> boot time vs soak start, PSU P = V x I and load share,
   PSU fault chain, fan table + verdict from tray states, temperature vs High Th,
   SW-800 port <-> EthernetN (8 x (port - 1)), grep -c "up +up" / "down +up" over a generated status table. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- maths ---------- */
const ethOf = port => 'Ethernet' + 8 * (port - 1);
const portOf = name => { const m = String(name).match(/^\s*Ethernet(\d+)\s*$/i); if (!m) return null; const n = +m[1]; return n % 8 === 0 && n / 8 < 64 ? n / 8 + 1 : null; };
// "up 25 min", "up 2 days, 3:05", "up 3:05", "up 1 day, 12 min" -> minutes
function upMin(s) {
  s = String(s).toLowerCase(); let m = 0, ok = false;
  const d = s.match(/(\d+)\s*day/); if (d) { m += +d[1] * 1440; ok = true; }
  const hm = s.match(/(\d+):(\d{2})/); if (hm) { m += +hm[1] * 60 + +hm[2]; ok = true; }
  const mi = s.match(/(\d+)\s*min/); if (mi) { m += +mi[1]; ok = true; }
  return ok ? m : null;
}
const hhmm = min => { min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); };

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const FANX = [6.0, 8.5, 11.0, 13.5];
const FANC = j => [FANX[j] + 1.1, 1.3, 1.42];
const PSUX = [0.4, 15.4];
const CAGE = i => ({x: 1.2 + (i % 16) * 1.1, top: i < 16});
const BUS = [[[2.5, 2.7, .5], [2.5, 5.1, .36], [7.4, 5.1, .36]], [[17.5, 2.7, .5], [17.5, 5.1, .36], [12.6, 5.1, .36]]];
const TL = 8, TB = [];
const TX = 470, TY = 8, TW = 560;

function termSVG() {
  const h = 40 + TL * 21;
  let s = `<g class="x318-term"><rect class="tbg" x="${TX}" y="${TY}" width="${TW}" height="${h}" rx="8"/>
    <rect class="tbar" x="${TX}" y="${TY}" width="${TW}" height="24" rx="8"/><rect class="tbar" x="${TX}" y="${TY + 14}" width="${TW}" height="10"/>
    <circle cx="${TX + 14}" cy="${TY + 12}" r="4" class="d1"/><circle cx="${TX + 28}" cy="${TY + 12}" r="4" class="d2"/><circle cx="${TX + 42}" cy="${TY + 12}" r="4" class="d3"/>
    <text class="ttl" x="${TX + 58}" y="${TY + 16.5}">admin@sw800 (SONiC)</text>`;
  for (let i = 0; i < TL; i++) s += `<text class="tl" id="tl${i}" x="${TX + 12}" y="${TY + 44 + i * 21}"></text>`;
  return s + '</g>';
}
function trender(api) {
  const L = TB.slice(-TL);
  for (let i = 0; i < TL; i++) {
    const el = api.q('#tl' + i), ln = L[i];
    if (ln == null) { el.textContent = ''; el.setAttribute('class', 'tl'); continue; }
    if (Array.isArray(ln)) { el.setAttribute('class', 'tl'); el.innerHTML = ln.map(([t, c]) => `<tspan class="${c || ''}">${E(t)}</tspan>`).join(''); }
    else { const t = typeof ln === 'string' ? ln : ln.t; el.textContent = t; el.setAttribute('class', 'tl ' + (ln.c || (t.startsWith('$') ? 'cmd' : ''))); }
  }
}
const tset = (api, lines) => { TB.length = 0; TB.push(...lines); trender(api); };
const tadd = (api, ln) => { TB.push(ln); trender(api); };
async function ttype(api, text, ms = 1300) {
  TB.push({t: '', c: 'cmd'}); const k = TB.length - 1;
  await api.tween(ms, (e, q) => { TB[k] = {t: text.slice(0, Math.ceil(q * text.length)), c: 'cmd'}; trender(api); });
}
// typed command then its output lines one by one
async function runCmd(api, cmd, out, gap = 260) { await ttype(api, '$ ' + cmd, 900); for (const l of out) { await api.sleep(gap); tadd(api, l); } }

/* ---------- left panel (flat readout drawn in the scene) ---------- */
const PX = 10, PY = 8, PW = 450, PH = 208;
const pnl = (api, title, body) => { api.q('#pnl').innerHTML = `<rect class="pbg" x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="8"/><text class="pt" x="${PX + 14}" y="${PY + 22}">${E(title)}</text>${body}`; };
const ptx = (x, y, s, c = '', a = 'start') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${E(s)}</text>`;

/* ---------- state ---------- */
const JOB = {ver: 'SONiC.202405.12-sw800', sn: 'SW8A1234567'};
let st;
function reset() {
  st = {psu: [{v: 12.05, i: 45.5}, {v: 0, i: 0}], fan: ['ok', 'stop', 'gone', 'rev'], temp17: 72.5, down: new Set([17]), fanA: [0, 0, 0, 0], show: {fans: false, psu2: false, hot: false}};
}
reset();
const FANST = {ok: ['62%', 'intake', 'Present', 'OK'], stop: ['0%', 'intake', 'Present', 'Not OK'], gone: ['N/A', 'N/A', 'Not Present', 'Not OK'], rev: ['62%', 'exhaust', 'Present', 'OK']};
const fanLine = (j, s) => { const [sp, dir, pr, stt] = FANST[s]; return `fan${j + 1}-1 ${sp.padStart(6)} ${dir.padStart(8)} ${pr.padStart(12)} ${stt.padStart(7)}`; };

/* ---------- scene drawing helpers ---------- */
function fanBlades(j, a) {
  const [cx, cy, z] = FANC(j), r = .85;
  return [0, 1, 2, 3, 4].map(k => { const t = a + k * Math.PI * 2 / 5; return P3([[cx, cy, z], [cx + r * Math.cos(t), cy + r * Math.sin(t), z], [cx + r * .7 * Math.cos(t + .5), cy + r * .7 * Math.sin(t + .5), z]]).map(p => p.map(v => v.toFixed(1)).join(',')).join(' '); });
}
function drawFans(api) {
  for (let j = 0; j < 4; j++) {
    const g = api.q('#fan' + j), s = st.fan[j];
    g.style.opacity = s === 'gone' ? 0 : 1; api.q('#fanbox' + j).style.opacity = s === 'gone' ? .15 : 1;
    const bl = fanBlades(j, st.fanA[j]);
    g.querySelectorAll('.bl').forEach((p, k) => p.setAttribute('points', bl[k]));
    setC(api.q('#fled' + j), 'x318-led ' + (s === 'ok' || s === 'rev' ? 'g' : 'a'));
  }
}
const AIR = 6;
function airPos(j, t, rev) { const x = FANX[j] + 1.1, y = rev ? -0.8 + t * 3.6 : 2.8 - t * 3.6; return I.P(x, y, 1.9); }
function drawAir(api, ph) {
  for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) {
    const e = api.q(`#air${j}${k}`), s = st.fan[j];
    if (!st.show.fans || s === 'gone' || s === 'stop') { e.style.opacity = 0; continue; }
    const t = (ph + k * .5) % 1, [x, y] = airPos(j, t, s === 'rev');
    e.style.opacity = Math.sin(t * Math.PI).toFixed(2); e.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${s === 'rev' ? 30 : 210})`);
    e.setAttribute('class', 'x318-air' + (s === 'rev' ? ' bad' : ''));
  }
}
function ptOn(pts, t) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; } let d = t * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; } return pts[0]; }
function drawPower(api, ph) {
  for (let u = 0; u < 2; u++) {
    const on = st.psu[u].v > 1 && st.psu[u].i > .05, pts = P3(BUS[u]), n = 5;
    for (let k = 0; k < n; k++) { const e = api.q(`#pw${u}${k}`); if (!on) { e.style.opacity = 0; continue; } const [x, y] = ptOn(pts, (ph * (0.4 + st.psu[u].i / 120) + k / n) % 1); e.style.opacity = 1; e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); }
    setC(api.q('#pled' + u), 'x318-led ' + (on ? 'g' : 'a'));
  }
}
function drawPorts(api, blink) {
  for (let p = 1; p <= 32; p++) { const e = api.q('#pl' + p); const dn = st.down.has(p); setC(e, 'x318-pled ' + (dn ? 'off' : blink && (p * 7 + Math.floor(blink)) % 5 === 0 ? 'act' : 'up')); }
}
const setC = (e, c) => { if (e.getAttribute('class') !== c) e.setAttribute('class', c); };
const hl = (api, ids) => api.qa('.x318-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };

/* ---------- motion loop ---------- */
let ph = 0, MOT = {fans: true, power: false, ports: true};
async function ambient(api) {
  do {
    let last = 0;
    await api.tween(1600, (e, k) => {
      const dt = (k - last) * 1600; last = k; ph += dt * 0.0006;
      if (MOT.fans) { for (let j = 0; j < 4; j++) { const s = st.fan[j]; if (s === 'ok' || s === 'rev') st.fanA[j] += dt * 0.012 * (s === 'rev' ? -1 : 1); } drawFans(api); drawAir(api, ph); }
      if (MOT.power) drawPower(api, ph);
      if (MOT.ports) drawPorts(api, ph * 6);
    });
  } while (talking());
}

/* ---------- panels per step ---------- */
function pnlVersion(api, k = 9, up = 'up 25 min') {
  const rows = [['SW Version', JOB.ver, JOB.ver], ['Serial Number', JOB.sn, JOB.sn], ['syseeprom', 'checksum valid', '(checksum valid)'], ['Uptime', 'soak มา 25 ชั่วโมง', up]];
  const okUp = upMin(up) >= 25 * 60;
  let b = ptx(PX + 34, PY + 48, 'ช่อง', 'ph') + ptx(PX + 150, PY + 48, 'ใบงาน / ฉลาก', 'ph') + ptx(PX + 302, PY + 48, 'หน้าจอ', 'ph');
  rows.forEach(([a, x, y], i) => {
    const yy = PY + 78 + i * 32, shown = i < k, good = i === 3 ? okUp : true;
    b += ptx(PX + 34, yy, a, 'pk') + ptx(PX + 150, yy, x, 'pv sm');
    if (shown) b += ptx(PX + 302, yy, y, good ? 'pv sm' : 'pv sm bad') + `<circle cx="${PX + 20}" cy="${yy - 4}" r="7" class="${good ? 'okc' : 'badc'}"/>`;
  });
  pnl(api, 'เทียบหน้าจอกับใบงาน (ตัวอย่าง)', b);
}
function pnlPsu(api) {
  let b = '';
  st.psu.forEach((u, i) => {
    const y = PY + 60 + i * 62, w = Math.min(1, u.i / 100) * 280, pw = u.v * u.i;
    b += ptx(PX + 14, y + 16, 'PSU ' + (i + 1), 'pk') + `<rect class="pbar" x="${PX + 80}" y="${y}" width="280" height="22"/><rect class="pfill ${u.i > .05 ? '' : 'bad'}" x="${PX + 80}" y="${y}" width="${w.toFixed(1)}" height="22"/>`;
    b += ptx(PX + 370, y + 16, u.i.toFixed(2) + ' A', u.i > .05 ? 'pv' : 'pv bad') + ptx(PX + 80, y + 40, `${u.v.toFixed(2)} V × ${u.i.toFixed(2)} A = ${pw.toFixed(1)} W`, 'ps');
  });
  const tot = st.psu[0].i + st.psu[1].i, sh = tot ? st.psu[0].i / tot * 100 : 0;
  b += ptx(PX + 14, PY + 192, `PSU 1 รับ ${sh.toFixed(0)}% ของกระแสรวม ${tot.toFixed(1)} A`, sh > 90 || sh < 10 ? 'pv bad' : 'pv');
  pnl(api, 'show platform psustatus (ตัวอย่าง)', b);
}
function pnlFan(api) {
  let b = '';
  st.fan.forEach((s, j) => {
    const y = PY + 44 + j * 30, sp = s === 'ok' || s === 'rev' ? 62 : 0;
    b += ptx(PX + 14, y + 14, `fan${j + 1}`, 'pk') + `<rect class="pbar" x="${PX + 70}" y="${y}" width="160" height="18"/><rect class="pfill ${sp ? '' : 'bad'}" x="${PX + 70}" y="${y}" width="${sp / 100 * 160}" height="18"/>`;
    b += ptx(PX + 240, y + 14, FANST[s][0] + ' ' + FANST[s][1], s === 'rev' ? 'pv bad' : 'pv') + ptx(PX + 360, y + 14, FANST[s][3], FANST[s][3] === 'OK' ? 'pv' : 'pv bad');
  });
  const t = st.temp17, y = PY + 172, x = v => PX + 150 + (v - 30) / 60 * 250;
  b += ptx(PX + 14, y + 14, 'โมดูลช่อง 17', 'pk') + `<rect class="pbar" x="${PX + 150}" y="${y}" width="250" height="18"/><rect class="pfill ${t > 70 ? 'bad' : ''}" x="${PX + 150}" y="${y}" width="${Math.max(0, x(t) - PX - 150).toFixed(1)}" height="18"/><line class="pth" x1="${x(70)}" x2="${x(70)}" y1="${y - 4}" y2="${y + 22}"/>`;
  b += ptx(PX + 150, y + 34, `${t.toFixed(1)} องศา  High Th 70.0  Warning ${t > 70 ? 'True' : 'False'}`, t > 70 ? 'ps bad' : 'ps');
  pnl(api, 'พัดลมและอุณหภูมิ (ตัวอย่าง)', b);
}
function pnlPorts(api, mark) {
  let b = '';
  for (let p = 1; p <= 64; p++) {
    const r = Math.floor((p - 1) / 16), c = (p - 1) % 16, x = PX + 16 + c * 26, y = PY + 40 + r * 30, dn = st.down.has(p);
    b += `<rect class="pp ${dn ? 'dn' : 'up'} ${p === mark ? 'mk' : ''}" x="${x}" y="${y}" width="22" height="22" rx="3"/>` + ptx(x + 11, y + 15, String(p), 'pn', 'middle');
  }
  const up = 64 - st.down.size;
  b += ptx(PX + 14, PY + 180, `grep -c "up +up" ได้ ${up} จาก 64`, up === 64 ? 'pv' : 'pv bad');
  b += ptx(PX + 14, PY + 200, st.down.size ? 'down +up: ' + [...st.down].sort((a, b) => a - b).map(p => `${ethOf(p)} (พอร์ต ${p})`).join(', ') : 'ไม่มีพอร์ตที่ down', 'ps');
  pnl(api, 'show interfaces status ทั้ง 64 พอร์ต (ตัวอย่าง)', b);
}

/* ---------- step cards ---------- */
let upTxt = 'up 25 min', soakH = 25;
function cardUptime(api) {
  const m = upMin(upTxt), now = 9 * 60, soakM = soakH * 60, boot = m == null ? null : now - m, re = m != null && m < soakM;
  api.cardA('Uptime บอกว่ามีรีบูตกลาง soak ไหม', 'พิมพ์ค่า Uptime เองได้', `<div class="x318-in"><label>Uptime ที่เห็นในจอ<input id="uptxt" value="${E(upTxt)}" autocomplete="off" spellcheck="false"></label></div>
   <label class="x318-sl">soak เริ่มมาแล้ว <input id="soakh" type="range" min="1" max="48" value="${soakH}"> <b>${soakH} ชั่วโมง</b></label>
   ${m == null ? '<p class="defnote"><b class="x318-hot">อ่านค่านี้ไม่ได้</b> ลองพิมพ์แบบ up 25 min หรือ up 2 days, 3:05</p>' : `<div class="kv x318-kv"><div>เปิดค้างมาแล้ว</div><div>${m.toLocaleString('en-US')} นาที (${(m / 60).toFixed(1)} ชั่วโมง)</div><div>soak มาแล้ว</div><div>${soakM.toLocaleString('en-US')} นาที</div>
   <div>เครื่องบูตล่าสุด</div><div>${m >= 1440 ? 'ก่อนเริ่ม soak' : 'ราว ' + hhmm(boot) + (boot < 0 ? ' ของเมื่อวาน' : '')} (ถ้าตอนนี้ 09:00)</div><div>ผล</div><div>${re ? api.res('บูตใหม่กลาง soak ผลรอบนี้ใช้ไม่ได้', 'bad') : api.res('ไม่มีรีบูตระหว่าง soak', 'ok')}</div></div>`}
   <p class="defnote">${re ? 'เก็บ log ก่อนด้วย <code>journalctl -b -1 -p err</code> และ SEL ของ BMC ช่วงเดียวกัน แล้วห้ามเริ่ม soak ใหม่ทับทันที' : 'Uptime ยาวกว่าเวลาที่ soak มา จึงไม่มีการบูตใหม่ระหว่างทาง'}</p>`);
  api.A.oninput = e => {
    if (e.target.id === 'uptxt') { upTxt = e.target.value; const pos = e.target.selectionStart; cardUptime(api); const el = document.getElementById('uptxt'); el.focus(); el.setSelectionRange(pos, pos); pnlVersion(api, 9, upTxt); }
    if (e.target.id === 'soakh') { soakH = +e.target.value; cardUptime(api); document.getElementById('soakh').focus(); }
  };
}
let vin = 1, vout = 0, swap = 1;
function cardPsu(api) {
  const [a, b] = st.psu, tot = a.i + b.i, sh = tot ? a.i / tot * 100 : 0;
  const share = !b.i || !a.i ? ['มี PSU ที่ไม่มีไฟออก เทสไม่ผ่าน', 'bad'] : sh > 95 || sh < 5 ? ['ตัวหนึ่งรับเกือบทั้งหมด ไม่แบ่งโหลด ต้องตรวจต่อ', 'bad'] : sh > 40 && sh < 60 ? ['แบ่งกันพอ ๆ กัน', 'ok'] : ['ต่างกันชัด ถามพี่ว่าเกณฑ์ของสถานีเป็นเท่าไร', 'may'];
  const cause = vin === 0 ? 'VIN ราว 0 แปลว่าไม่มีไฟเข้า ให้ไล่สาย AC และ PDU' : vout === 0 ? 'VIN ปกติแต่ VOUT เป็น 0 แปลว่า PSU เสีย' : 'มีไฟเข้าและไฟออก ให้ดูตัวเลขกระแสต่อ';
  const tb = (id, v, t) => `<button data-${id}="${v}" aria-pressed="${({vin, vout, swap})[id] === v}">${t}</button>`;
  api.cardA('อ่านตัวเลข PSU และไล่สาเหตุ', 'เลื่อนกระแสของแต่ละตัว', `<label class="x318-sl">PSU 1 <input id="i1" type="range" min="0" max="100" step="0.1" value="${a.i}"> <b>${a.i.toFixed(1)} A</b></label>
   <label class="x318-sl">PSU 2 <input id="i2" type="range" min="0" max="100" step="0.1" value="${b.i}"> <b>${b.i.toFixed(1)} A</b></label>
   <p class="defnote">PSU 1 = ${a.v.toFixed(2)} × ${a.i.toFixed(1)} = <b>${(a.v * a.i).toFixed(0)} W</b>, PSU 2 = ${b.v.toFixed(2)} × ${b.i.toFixed(1)} = <b>${(b.v * b.i).toFixed(0)} W</b><br>PSU 1 รับ ${sh.toFixed(1)}% ของกระแสรวม ${api.res(share[0], share[1])}</p>
   <div class="defs" style="padding-top:0"><span class="x318-lb">READ_VIN</span>${tb('vin', 0, 'ราว 0')}${tb('vin', 1, 'ปกติ')}<span class="x318-lb">VOUT</span>${tb('vout', 0, '0')}${tb('vout', 1, 'ปกติ')}</div>
   <div class="defs" style="padding-top:0"><span class="x318-lb">สลับกับตัวที่ดี</span>${tb('swap', 1, 'อาการตามตัวไป')}${tb('swap', 0, 'อาการอยู่ที่ช่องเดิม')}</div>
   <p class="defnote">${cause}${vin && !vout ? (swap ? ' และเมื่อสลับแล้ว <b>อาการตามตัวไป จึงยืนยันว่า PSU เสีย</b>' : ' แต่เมื่อสลับแล้วอาการอยู่ที่ช่องเดิม จึงยังไม่ใช่ตัว PSU ให้ถามพี่ที่หน้างานต่อ') : ''}</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id !== 'i1' && id !== 'i2') return;
    const u = st.psu[id === 'i1' ? 0 : 1]; u.i = +e.target.value; u.v = u.i > 0 ? 12.05 : 0;
    cardPsu(api); pnlPsu(api); document.getElementById(id).focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-vin],[data-vout],[data-swap]'); if (!b) return; if (b.dataset.vin) vin = +b.dataset.vin; if (b.dataset.vout) vout = +b.dataset.vout; if (b.dataset.swap) swap = +b.dataset.swap; cardPsu(api); };
}
const FOPT = [['ok', 'ปกติ'], ['stop', 'ใบพัดไม่หมุน'], ['gone', 'ถอดออก'], ['rev', 'ถาดผิดรุ่น']];
function cardFan(api) {
  const dirs = st.fan.filter(s => s !== 'gone' && s !== 'stop').map(s => FANST[s][1]);
  const major = dirs.filter(d => d === 'intake').length >= dirs.filter(d => d === 'exhaust').length ? 'intake' : 'exhaust';
  const acts = st.fan.map((s, j) => s === 'stop' ? `fan${j + 1}: 0% Not OK ดูว่าใบพัดหมุนไหม แล้วสลับถาด` : s === 'gone' ? `fan${j + 1}: Not Present ดันถาดให้ล็อกแล้วรันซ้ำ` : FANST[s][1] !== major ? `fan${j + 1}: ทิศลม ${FANST[s][1]} ไม่เหมือนถาดอื่น หยิบถาดผิดรุ่น` : '').filter(Boolean);
  const t = st.temp17;
  api.cardA('ลองตั้งสภาพถาดพัดลม', 'ตารางสร้างจากค่าที่เลือก', `<div class="x318-fans">${st.fan.map((s, j) => `<label>fan${j + 1}<select data-j="${j}">${FOPT.map(([v, n]) => `<option value="${v}" ${v === s ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</div>
   <div class="x318-out"><div class="dim">   FAN   Speed  Direction     Presence  Status</div>${st.fan.map((s, j) => `<div class="${FANST[s][3] === 'OK' && FANST[s][1] === major ? '' : 'bad'}">${E(fanLine(j, s))}</div>`).join('')}</div>
   <p class="defnote">${acts.length ? acts.map(E).join('<br>') : 'ทุกถาดหมุน มีครบ และทิศลมเดียวกัน'}</p>
   <label class="x318-sl">โมดูลช่อง 17 <input id="t17" type="range" min="30" max="85" step="0.5" value="${t}"> <b>${t.toFixed(1)} องศา</b> ${t > 70 ? api.res('เกิน High Th 70.0 Warning True', 'bad') : api.res('ไม่เกิน High Th', 'ok')}</label>`);
  api.A.onchange = e => { const j = e.target.dataset.j; if (j == null) return; st.fan[+j] = e.target.value; cardFan(api); pnlFan(api); drawFans(api); };
  api.A.oninput = e => { if (e.target.id === 't17') { st.temp17 = +e.target.value; cardFan(api); pnlFan(api); hot(api); document.getElementById('t17').focus(); } };
}
let pIn = '17';
function cardPorts(api) {
  const n = +pIn, byNum = /^\d+$/.test(pIn.trim()) && n >= 1 && n <= 64, byName = portOf(pIn);
  const out = byNum ? `พอร์ต ${n} บนหน้าเครื่อง = <b>${ethOf(n)}</b> (8 × (${n} − 1) = ${8 * (n - 1)})` : byName ? `${E(pIn.trim())} = <b>พอร์ต ${byName}</b> บนหน้าเครื่อง (${E(pIn.replace(/\D/g, ''))} ÷ 8 + 1)` : '<b class="x318-hot">ใส่เลขพอร์ต 1–64 หรือชื่อ EthernetN ที่ N หารด้วย 8 ลงตัว</b>';
  const up = 64 - st.down.size, dl = [...st.down].sort((a, b) => a - b);
  api.cardA('ชื่อพอร์ตกับ grep นับ', 'กดช่องเพื่อสลับ up กับ down', `<div class="x318-in"><label>เลขพอร์ต หรือชื่อ EthernetN<input id="pin" value="${E(pIn)}" autocomplete="off" spellcheck="false"></label></div>
   <p class="defnote" style="margin-top:8px">${out}<br>สูตรนี้ใช้กับ SW-800 เท่านั้น รุ่นอื่นดูคอลัมน์ Alias</p>
   <div class="x318-grid">${Array.from({length: 64}, (_, i) => `<button data-p="${i + 1}" class="${st.down.has(i + 1) ? 'dn' : ''}" aria-label="พอร์ต ${i + 1}">${i + 1}</button>`).join('')}</div>
   <div class="x318-out"><div>$ show interfaces status | grep -cE "up +up"</div><div class="${up === 64 ? 'ok' : 'bad'}">${up}</div><div>$ show interfaces status | grep -E "down +up"</div>${dl.length ? dl.map(p => `<div class="bad"> ${ethOf(p).padStart(11)}  ...  800G  9100  etp${p}  down  up  OSFP</div>`).join('') : '<div class="dim">(ไม่มีบรรทัดไหนตรง)</div>'}</div>`);
  api.A.oninput = e => { if (e.target.id === 'pin') { pIn = e.target.value; const pos = e.target.selectionStart; cardPorts(api); const el = document.getElementById('pin'); el.focus(); el.setSelectionRange(pos, pos); } };
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = +b.dataset.p; st.down.has(p) ? st.down.delete(p) : st.down.add(p); cardPorts(api); pnlPorts(api); drawPorts(api, 0); };
}
const CARDS = [cardUptime, cardPsu, cardFan, cardPorts];

/* ---------- command log (card B) ---------- */
const logInit = (api, m) => api.cardB('คำสั่งที่พิมพ์และสิ่งที่ต้องดู', 'ตัวอย่าง', api.logTable(['คำสั่ง', 'ดูอะไร'], m || 'กด PLAY แล้วคำสั่งจะขึ้นที่นี่'));
const lg = (api, c, w, cls) => api.log([`<code>${E(c)}</code>`, w], cls);
function hot(api) { api.q('#hot17').style.opacity = st.temp17 > 70 ? 1 : 0; }

/* ---------- outputs ---------- */
const VER = up => [{t: 'SONiC Software Version: SONiC.202405.12-sw800'}, {t: 'Platform: x86_64-example_sw800-r0'}, {t: 'HwSKU: Example-SW800-64x800G'}, {t: 'Serial Number: SW8A1234567'}, {t: 'Uptime: 09:00:12 ' + up + ', 1 user', c: upMin(up) < 25 * 60 ? 'bad' : ''}];
const EEP = ok => [{t: 'Serial Number    0x23 11 SW8A1234567'}, {t: 'Base MAC Address 0x24  6 02:80:0A:12:34:00'}, {t: 'MAC Addresses    0x2A  2 513'}, {t: ok ? '(checksum valid)' : '(checksum invalid)', c: ok ? 'ok' : 'bad'}];
const PSUO = () => [{t: 'PSU    Voltage  Current  Power   Status', c: 'dim'}, ...st.psu.map((u, i) => ({t: `PSU ${i + 1}  ${u.v.toFixed(2).padStart(7)}  ${u.i.toFixed(2).padStart(7)}  ${(u.v * u.i).toFixed(2).padStart(6)}  ${u.i > .05 ? 'OK' : 'WARNING'}`, c: u.i > .05 ? '' : 'bad'}))];
const FANO = () => [{t: '   FAN   Speed  Direction     Presence  Status', c: 'dim'}, ...st.fan.map((s, j) => ({t: fanLine(j, s), c: FANST[s][3] === 'OK' && FANST[s][1] === 'intake' ? '' : 'bad'}))];
const TEMPO = () => [{t: '               NAME  Temperature  High Th  Warning', c: 'dim'}, {t: `xSFP module 17 Temp  ${st.temp17.toFixed(1).padStart(11)}  ${'70.0'.padStart(7)}  ${st.temp17 > 70 ? 'True' : 'False'}`.padStart(10), c: st.temp17 > 70 ? 'bad' : ''}];

/* ---------- cues ---------- */
const SWC = [10, 3.5, 1.6];
const CUE = [
  [a => { hl(a, []); tset(a, []); fire(runCmd(a, 'show version', VER('up 25 min').slice(0, 4))); pnlVersion(a, 0); lg(a, 'show version', 'รุ่น Serial Uptime'); chipAt(a, SWC, 0, -40, 'เก็บหน้าจอนี้ลง log ทุกเครื่องก่อนเริ่ม'); },
   a => { pnlVersion(a, 1); chipAt(a, SWC, 0, -40, 'Software Version ต้องตรงรุ่นในใบงาน'); },
   a => { pnlVersion(a, 2); hl(a, ['hlTag']); chipAt(a, [2.1, 6.8, .4], 0, -30, 'Serial ต้องตรงฉลากและ MES'); },
   a => { hl(a, ['hlEep']); tset(a, []); fire(runCmd(a, 'show platform syseeprom', EEP(true))); pnlVersion(a, 3); lg(a, 'show platform syseeprom', 'ต้องจบด้วย checksum valid'); chipAt(a, [2.5, 4.9, .4], 0, -30, 'EEPROM เก็บ serial และ MAC'); },
   a => { tadd(a, {t: '(checksum invalid)  <- ถ้าเห็นแบบนี้ แจ้งพี่ ห้ามแก้เอง', c: 'bad'}); chipAt(a, [2.5, 4.9, .4], 0, -30, 'checksum invalid ห้ามผ่าน', 'bad'); },
   a => { hl(a, []); tset(a, []); fire(runCmd(a, 'show version | grep Uptime', [VER('up 25 min')[4]])); pnlVersion(a, 4); chipAt(a, SWC, 0, -40, 'soak 24 ชม. เริ่มเมื่อวาน 08:00 ตอนนี้ 09:00'); },
   a => { blinkReboot(a); chipAt(a, SWC, 0, -40, 'up 25 min = บูตใหม่ราว 08:35 ผลใช้ไม่ได้', 'bad'); },
   a => { tadd(a, {t: '$ journalctl -b -1 -p err   (เก็บ log ก่อน)'}); lg(a, 'journalctl -b -1 -p err', 'log ของรอบบูตก่อนหน้า'); chipAt(a, SWC, 0, -40, 'เก็บ log และ SEL ก่อน ห้าม soak ทับ', 'may'); }],
  [a => { MOT.power = true; hl(a, ['hlP0', 'hlP1']); pnlPsu(a); chipAt(a, [10, 1.4, 1.4], 0, -40, 'PSU สองตัว ตัวเดียวเลี้ยงได้แต่เทสไม่ผ่าน'); },
   a => { tset(a, []); fire(runCmd(a, 'show platform psustatus', PSUO())); lg(a, 'show platform psustatus', 'แรงดัน กระแส กำลัง ไม่ใช่แค่ OK'); },
   a => { hl(a, ['hlP0']); chipAt(a, [2.5, 1.4, 1.4], 0, -30, '12.05 V × 45.5 A ≈ 548 W'); },
   a => { hl(a, ['hlP1']); chipAt(a, [17.5, 1.4, 1.4], 0, -30, 'PSU 2 ไม่มีไฟออก WARNING', 'bad'); },
   a => { fire(shareDemo(a)); hl(a, ['hlP0', 'hlP1']); chipAt(a, [10, 1.4, 1.4], 0, -40, 'OK ทั้งคู่แต่ 89.8 A กับ 0.40 A = ไม่แบ่งโหลด', 'may'); },
   a => { hl(a, ['hlP1']); chipAt(a, [17.5, 1.4, 1.4], 0, -30, '1. ดูสาย AC และ PDU ก่อน  2. SEL หา AC lost'); },
   a => { chipAt(a, [17.5, 1.4, 1.4], 0, -30, 'VIN ≈ 0 ไม่มีไฟเข้า  VIN ปกติ VOUT 0 = PSU เสีย'); },
   a => { fire(swapDemo(a)); chipAt(a, [10, 1.4, 1.4], 0, -40, 'สลับกับตัวที่ดี อาการตามตัวไป = PSU เสีย'); }],
  [a => { st.show.fans = true; hl(a, ['hlFan']); tset(a, []); fire(runCmd(a, 'show platform fan', FANO())); pnlFan(a); lg(a, 'show platform fan', 'Speed Direction Presence Status'); chipAt(a, [10, 1.3, 1.4], 0, -40, 'พัดลมเป่าลมผ่านเครื่อง'); },
   a => { hl(a, ['hlF1']); chipAt(a, FANC(1), 0, -30, 'fan2 0% Not OK', 'bad'); },
   a => { hl(a, ['hlF1']); chipAt(a, FANC(1), 0, -30, 'ดูใบพัดหมุนไหม แล้วสลับถาด'); },
   a => { hl(a, ['hlF2']); chipAt(a, FANC(2), 0, -30, 'ช่องว่าง Not Present: ดันให้ล็อก', 'may'); },
   a => { hl(a, ['hlF3']); chipAt(a, FANC(3), 0, -30, 'exhaust ตัวเดียว = ถาดผิดรุ่น', 'bad'); },
   a => { hl(a, ['hlP17']); st.show.hot = true; hot(a); tset(a, []); fire(runCmd(a, 'show platform temperature', TEMPO())); lg(a, 'show platform temperature', 'เทียบ High Th'); chipAt(a, [CAGE(16).x + .5, 8, .4], 0, 20, '72.5 เกิน 70.0 Warning True', 'bad'); },
   a => { hl(a, ['hlP17']); fire(swapHot(a)); chipAt(a, [CAGE(16).x + .5, 8, .4], 0, 20, 'ช่องข้าง ๆ ว่างไหม มีฝาไหม แล้วสลับช่อง'); }],
  [a => { hl(a, ['hlFront']); fire(scanPorts(a)); pnlPorts(a); chipAt(a, [10, 8, 1.6], 0, -10, 'แสดง 32 จาก 64 พอร์ต'); },
   a => { tset(a, []); fire(runCmd(a, 'show interfaces status | head -3', [{t: '    Interface  ...  Speed  MTU  Alias  Oper  Admin  Type', c: 'dim'}, {t: '    Ethernet0  ...   800G 9100   etp1    up     up  OSFP'}, {t: '    Ethernet8  ...   800G 9100   etp2    up     up  OSFP'}])); lg(a, 'show interfaces status', 'Oper ติดกับ Admin'); },
   a => { tset(a, []); fire(runCmd(a, 'show interfaces status | grep -cE "up +up"', [{t: '63      # ควรได้ 64 ขาดไป 1', c: 'bad'}])); lg(a, 'grep -cE "up +up"', 'ต้องได้ 64'); },
   a => { fire(runCmd(a, 'show interfaces status | grep -E "down +up"', [{t: '  Ethernet128  ...  800G  9100  etp17  down  up  OSFP', c: 'bad'}])); hl(a, ['hlP17']); pnlPorts(a, 17); lg(a, 'grep -E "down +up"', 'พอร์ตที่เปิดแต่ลิงก์ไม่ขึ้น', 'bad'); chipAt(a, [CAGE(16).x + .5, 8, .4], 0, 20, 'Ethernet128 down', 'bad'); },
   a => { fire(walkNames(a)); chipAt(a, [CAGE(16).x + .5, 8, .4], 0, 20, '8 × (17 − 1) = 128 → Ethernet128 = พอร์ต 17'); },
   a => { chipAt(a, [10, 8, 1.6], 0, -10, 'สูตรนี้ใช้กับ SW-800 เท่านั้น รุ่นอื่นดู Alias', 'may'); },
   a => { tadd(a, {t: '$ sudo sfputil show presence -p Ethernet128'}); tadd(a, {t: 'Ethernet128  Present'}); hl(a, ['hlP17']); lg(a, 'sudo sfputil show presence -p Ethernet128', 'ถาม platform ตรง'); chipAt(a, [CAGE(16).x + .5, 8, .4], 0, 20, 'สลับโมดูลกับพอร์ตข้าง ๆ แยกโมดูลหรือช่อง'); },
   a => { chipAt(a, [10, 8, 1.6], 0, -10, 'ห้ามใช้เลขคอลัมน์กับ awk  ห้าม sfputil reset เอง', 'bad'); }]
];
async function blinkReboot(api) { for (let k = 0; k < 6; k++) { api.q('#sysled').setAttribute('class', 'x318-led ' + (k % 2 ? 'g' : 'a')); await api.sleep(300); } }
async function shareDemo(api) { const from = [...[st.psu[0].i, st.psu[1].i]]; await api.tween(1800, e => { st.psu[0].i = 45.5 + (89.8 - 45.5) * e; st.psu[1].i = .4 * e; st.psu[1].v = 12.05; pnlPsu(api); }); await api.sleep(3500); st.psu[0].i = from[0]; st.psu[1].i = from[1]; st.psu[1].v = from[1] ? 12.05 : 0; pnlPsu(api); }
async function swapDemo(api) { const g = api.q('#psu1g'); await api.tween(900, e => g.setAttribute('transform', `translate(0,${(-24 * e).toFixed(1)})`)); await api.sleep(600); await api.tween(900, e => g.setAttribute('transform', `translate(0,${(-24 * (1 - e)).toFixed(1)})`)); }
async function swapHot(api) { const o = st.temp17; await api.tween(1600, e => { st.temp17 = o - (o - 55) * e; pnlFan(api); hot(api); }); await api.sleep(1500); await api.tween(1200, e => { st.temp17 = 55 + (o - 55) * e; pnlFan(api); hot(api); }); }
async function scanPorts(api) { for (let p = 1; p <= 32; p++) { api.qa('.x318-hl.cg').forEach(e => e.classList.toggle('on', +e.dataset.p === p)); await api.sleep(90); } api.qa('.x318-hl.cg').forEach(e => e.classList.remove('on')); }
async function walkNames(api) { for (const p of [1, 2, 3, 17]) { pnlPorts(api, p); const c = CAGE(p - 1); chipAt(api, [c.x + .5, 8, c.top ? 1.4 : .4], 0, 20, `พอร์ต ${p} = ${ethOf(p)}`); await api.sleep(900); } }

/* ---------- lab: check a unit before the run ---------- */
const FAULTS = [
  {k: 'ver', t: 'ซอฟต์แวร์รุ่นเก่ากว่าใบงาน', fix: 'ลงซอฟต์แวร์รุ่นในใบงานก่อนทดสอบ'},
  {k: 'eep', t: 'syseeprom ขึ้น checksum invalid', fix: 'แจ้งพี่ ห้ามแก้ EEPROM เอง และห้ามผ่านเครื่องนี้'},
  {k: 'up', t: 'Uptime สั้นกว่าเวลาที่ soak มา', fix: 'เก็บ journalctl -b -1 -p err กับ SEL ก่อน ห้าม soak ทับทันที'},
  {k: 'psu', t: 'PSU 2 ไม่มีไฟออก', fix: 'ดูสาย AC และ PDU ก่อน แล้วไล่ SEL, READ_VIN และสลับ PSU'},
  {k: 'share', t: 'PSU สองตัวไม่แบ่งโหลด', fix: 'ถึงจะ OK ทั้งคู่ก็ต้องตรวจต่อ เทียบ VIN VOUT และสลับ PSU'},
  {k: 'fan0', t: 'พัดลมตัวหนึ่ง 0% Not OK', fix: 'ดูว่าใบพัดหมุนไหม แล้วสลับถาด'},
  {k: 'fanrev', t: 'ถาดพัดลมทิศลมสวนกับตัวอื่น', fix: 'เปลี่ยนเป็นถาดรุ่นที่ทิศลมเดียวกันทุกถาด'},
  {k: 'hot', t: 'โมดูลช่องหนึ่งร้อนเกิน High Th', fix: 'ดูช่องข้าง ๆ และฝาปิด แล้วสลับช่องดูว่าความร้อนตามไปไหม'},
  {k: 'port', t: 'พอร์ตหนึ่ง down ทั้งที่ Admin up', fix: 'ถาม sfputil show presence แล้วสลับโมดูลกับพอร์ตข้าง ๆ'}
];
let LAB = null, picked = null;
function newUnit() {
  const f = FAULTS[Math.floor(Math.random() * FAULTS.length)], port = 2 + Math.floor(Math.random() * 30);
  return {f, port, ran: new Set()};
}
function labState() {
  reset(); st.down = new Set(); st.fan = ['ok', 'ok', 'ok', 'ok']; st.psu = [{v: 12.05, i: 23.1}, {v: 12.04, i: 22.6}]; st.temp17 = 48.5; st.show.fans = true;
  const k = LAB.f.k;
  if (k === 'psu') st.psu = [{v: 12.05, i: 45.5}, {v: 0, i: 0}];
  if (k === 'share') st.psu = [{v: 12.05, i: 89.8}, {v: 12.05, i: .4}];
  if (k === 'fan0') st.fan[1] = 'stop';
  if (k === 'fanrev') st.fan[2] = 'rev';
  if (k === 'hot') st.temp17 = 72.5;
  if (k === 'port') st.down.add(LAB.port);
}
const LCMD = [
  ['show version', () => { const k = LAB.f.k; const v = VER(k === 'up' ? 'up 40 min' : 'up 1 day, 2:10'); if (k === 'ver') v[0] = {t: 'SONiC Software Version: SONiC.202311.4-sw800', c: 'bad'}; return v; }],
  ['show platform syseeprom', () => EEP(LAB.f.k !== 'eep')],
  ['show platform psustatus', PSUO],
  ['show platform fan', FANO],
  ['show platform temperature', () => { const o = TEMPO(); o[1].t = o[1].t.replace('module 17', 'module ' + (LAB.f.k === 'hot' ? LAB.port : 17)); return o; }],
  ['show interfaces status | grep -cE "up +up"', () => [{t: String(64 - st.down.size), c: st.down.size ? 'bad' : 'ok'}]],
  ['show interfaces status | grep -E "down +up"', () => st.down.size ? [...st.down].map(p => ({t: `  ${ethOf(p)}  ...  800G  9100  etp${p}  down  up  OSFP`, c: 'bad'})) : [{t: '(ไม่มีบรรทัดไหนตรง)', c: 'dim'}]]
];
function labCard(api) {
  api.cardA('เครื่องที่ต้องตรวจ', 'กดคำสั่งเพื่อพิมพ์ลงจอ', `<div class="defs">${LCMD.map(([c], i) => `<button data-c="${i}" aria-pressed="${LAB.ran.has(i)}"><code>${E(c)}</code></button>`).join('')}</div>
   <label class="x318-sl">สิ่งที่ผิด <select id="lpick"><option value="">เลือกคำตอบ</option><option value="none">ไม่มีอะไรผิด เครื่องพร้อมทดสอบ</option>${FAULTS.map((f, i) => `<option value="${i}" ${String(i) === String(picked) ? 'selected' : ''}>${E(f.t)}</option>`).join('')}</select></label>
   <p class="defnote">ใช้ปุ่ม <b>เครื่องใหม่</b> (PLAY) เพื่อสุ่มเครื่องที่มีปัญหาหนึ่งอย่าง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const i = +b.dataset.c; LAB.ran.add(i); b.setAttribute('aria-pressed', 'true'); tset(api, []); fire(runCmd(api, LCMD[i][0], LCMD[i][1](), 120)); lg(api, LCMD[i][0], ['รุ่น Serial Uptime', 'checksum valid', 'กระแสสองตัวแบ่งกันไหม', 'Speed ทิศลม Presence', 'เทียบ High Th', 'ต้องได้ 64', 'พอร์ตที่ลิงก์ไม่ขึ้น'][i]); };
  api.A.onchange = e => { if (e.target.id !== 'lpick') return; picked = e.target.value; api.side(labSide(api)); };
}
function labSide(api) {
  if (picked == null || picked === '') return `<div class="blk stepc"><h3><i>⚡</i>ตรวจเครื่องก่อนเริ่มทดสอบ</h3><p>เครื่องนี้มีปัญหา <b>หนึ่งอย่าง</b> ให้กดคำสั่งในการ์ดทีละตัว อ่านตัวเลขบนจอ แล้วเลือกว่าผิดที่ไหน ห้องทดลองนี้สร้างหน้าจอจากสภาพเครื่องจริงที่สุ่มไว้</p></div>
    <div class="blk"><p>สั่งแล้ว ${LAB.ran.size} จาก ${LCMD.length} คำสั่ง</p></div>`;
  const ok = picked !== 'none' && FAULTS[+picked] === LAB.f;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ถูกต้อง' : 'ยังไม่ใช่'}</h3><p>${ok ? `ปัญหาของเครื่องนี้คือ ${E(LAB.f.t)}` : 'ลองรันคำสั่งที่ยังไม่ได้สั่ง แล้วอ่านตัวเลขอีกครั้ง'}</p></div>
    ${ok ? `<div class="blk miss"><h4>ทำต่ออย่างไร</h4><ul><li>${E(LAB.f.fix)}</li>${LAB.f.k === 'port' ? `<li>${ethOf(LAB.port)} คือพอร์ต ${LAB.port} บนหน้าเครื่อง</li>` : ''}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-18',
  title: 'SONiC: เช็กเครื่อง PSU พัดลม และพอร์ต',
  sub: 'คำสั่งเหล่านี้พิมพ์จริงบน SW-800 ก่อนและระหว่างทดสอบ ถ้าอ่านแค่คำว่า OK แล้วผ่านไป ปัญหาที่ซ่อนในตัวเลขจะหลุดไปถึงลูกค้า',
  cap: 'SW-800 เปิดฝาให้เห็น PSU พัดลม และชิป แสดง 32 จาก 64 พอร์ต ชื่อ serial และค่าในจอเป็นตัวอย่าง',
  alt: 'สวิตช์ SW-800 เปิดฝา มี PSU สองตัว ถาดพัดลมสี่ถาด และพอร์ตด้านหน้า พร้อมหน้าจอ terminal',
  view: [1040, 600],
  css: `
#scene .x318-term .tbg{fill:#1d2227;stroke:#0d1013;stroke-width:1.2}
#scene .x318-term .tbar{fill:#2f363d}
#scene .x318-term .d1{fill:#e0605a}#scene .x318-term .d2{fill:#e2b33f}#scene .x318-term .d3{fill:#5fbf6a}
#scene .x318-term .ttl{font:600 12.5px var(--mono);fill:#c9d1d9}
#scene .x318-term .tl{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}
#scene .tl.cmd{fill:#8fe0b9}#scene .tl.ok{fill:#8fe0b9}#scene .tl.bad{fill:#ff8a8a}#scene .tl.dim{fill:#9aa5b1}
#scene #pnl .pbg{fill:var(--soft);stroke:var(--line);stroke-width:1.2}
#scene #pnl .pt{font:600 13.5px var(--sans);fill:var(--ink)}
#scene #pnl .ph{font:500 12px var(--sans);fill:var(--ink2)}
#scene #pnl .pk{font:600 12.5px var(--mono);fill:var(--ink2)}
#scene #pnl .pv{font:600 13px var(--mono);fill:var(--ink)}
#scene #pnl .pv.sm{font:600 11px var(--mono)}
#scene #pnl .ps{font:500 12px var(--mono);fill:var(--ink2)}
#scene #pnl .bad{fill:var(--r)}
#scene #pnl .okc{fill:var(--g)}#scene #pnl .badc{fill:var(--r)}
#scene #pnl .pbar{fill:var(--line2);stroke:var(--line)}
#scene #pnl .pfill{fill:var(--g)}#scene #pnl .pfill.bad{fill:var(--r)}
#scene #pnl .pth{stroke:var(--r);stroke-width:2;stroke-dasharray:4 3}
#scene #pnl .pp.up{fill:var(--gsoft);stroke:var(--g)}#scene #pnl .pp.dn{fill:var(--rsoft);stroke:var(--r);stroke-width:2}
#scene #pnl .pp.mk{stroke:var(--y);stroke-width:3}
#scene #pnl .pn{font:600 10px var(--mono);fill:var(--ink)}
#scene .x318-led.g{fill:#3ad16a}#scene .x318-led.a{fill:#f0a020}
#scene .x318-pled.up{fill:#3ad16a}#scene .x318-pled.act{fill:#b6ffc8}#scene .x318-pled.off{fill:#262a2e}
#scene .x318-hole{fill:#101316;stroke:#5c6167;stroke-width:.6}
#scene .x318-ring{fill:#15181b;stroke:#4a5058;stroke-width:1.2}
#scene .x318-fan .bl{fill:#3b4148;stroke:#7b838c;stroke-width:.8}
#scene .x318-fan .hub{fill:#7b838c}
#scene .x318-air{fill:#2e6fd8;transition:none}#scene .x318-air.bad{fill:var(--r)}
#scene .x318-pw{fill:#f0ac18;stroke:#8a6200;stroke-width:1}
#scene .x318-bus{fill:none;stroke:#c98a2b;stroke-width:3;stroke-linejoin:round;opacity:.8}
#scene .x318-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x318-hl.on{opacity:1}
#scene .x318-lbl{font:600 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x318-sb{font:500 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x318-w{font:600 11px var(--mono);fill:#f2f2f2}
#scene .x318-tag{font:600 9.5px var(--mono);fill:#222}
#scene #hot17{fill:#ff5a3a;opacity:0;transition:opacity .4s}
.x318-kv{padding:6px 16px 12px}
.x318-in{padding:12px 16px 0}.x318-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x318-in input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x318-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.x318-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x318-sl select,.x318-fans select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 14px var(--sans);color:var(--ink)}
.x318-fans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px 16px 8px}
.x318-fans label{display:flex;flex-direction:column;gap:4px;font:500 13px var(--mono);color:var(--ink2)}
.x318-out{margin:0 16px 10px;padding:8px 10px;background:#1d2227;color:#e8ecef;font:500 12.5px/1.6 var(--mono);overflow-x:auto}
.x318-out div{white-space:pre}.x318-out .dim{color:#9aa5b1}.x318-out .ok{color:#8fe0b9}.x318-out .bad{color:#ff8a8a}
.x318-lb{align-self:center;font:500 13px var(--mono);color:var(--ink2)}
b.x318-hot{color:var(--r)}
.x318-grid{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:3px;padding:10px 16px}
.x318-grid button{min-height:30px;padding:0;font:500 11px var(--mono);border:1px solid var(--g);background:var(--gsoft);color:var(--ink)}
.x318-grid button.dn{border:2px solid var(--r);background:var(--rsoft)}
@media (max-width:520px){.x318-grid{grid-template-columns:repeat(8,minmax(0,1fr))}.x318-fans{grid-template-columns:1fr 1fr}}
`,
  steps: [
    {t: 'show version และ syseeprom',
      say: ['ก่อนเริ่มทดสอบ SW-800 ทุกเครื่อง เราพิมพ์ show version ก่อน เพราะคำสั่งเดียวนี้บอกรุ่นซอฟต์แวร์ หมายเลข Serial และ Uptime ของเครื่อง',
        'ดูบรรทัดแรกบนจอ SONiC Software Version ต้องตรงกับรุ่นในใบงาน ถ้าเป็นรุ่นเก่ากว่า ต้องลงซอฟต์แวร์ใหม่ก่อนทดสอบ',
        'บรรทัด Serial Number ต้องตรงกับฉลากบนเครื่องและข้อมูลใน MES ถ้าไม่ตรง ว่าง หรือเป็น FFFF ถือว่าผิด',
        'ค่า Serial นี้เก็บอยู่ใน EEPROM บนบอร์ด เมื่อสั่ง show platform syseeprom บรรทัดสุดท้ายต้องเป็น checksum valid เสมอ',
        'ถ้าขึ้น checksum invalid ห้ามผ่านเครื่องนี้แม้ serial จะยังตรง เพราะ checksum ครอบข้อมูลทั้งก้อน ให้แจ้งพี่และห้ามแก้เอง',
        'บรรทัด Uptime บอกว่าเครื่องเปิดค้างมานานเท่าไร เคสในเล่มคือการ soak หรือเปิดเครื่องวิ่งงานยาว 24 ชั่วโมงที่เริ่มเมื่อวานตอน 08:00 แต่ตอนนี้ 09:00 จอกลับขึ้น up 25 min',
        'Uptime ที่สั้นกว่าเวลาที่ soak มา แปลว่าเครื่องบูตใหม่กลางทางราว 08:35 ผลรอบนี้จึงใช้ไม่ได้',
        'ให้เก็บ log ก่อนด้วย journalctl -b -1 -p err และ SEL ของ BMC ช่วงเดียวกัน และห้ามเริ่ม soak ใหม่ทับทันที'],
      p: '`show version` คำสั่งเดียวบอก **รุ่นซอฟต์แวร์ Serial และ Uptime** ให้เก็บหน้าจอนี้ลง log ทุกเครื่องก่อนเริ่ม ส่วน `show platform syseeprom` ต้องจบด้วย **checksum valid** เสมอ',
      photos: [{f: 'switch_front_sfp28_qsfp28.jpg', t: 'หน้าสวิตช์จริงในศูนย์ข้อมูล ไฟสถานะอยู่ซ้ายสุด ส่วนฉลาก serial มักติดอยู่บนตัวเครื่องให้เทียบกับหน้าจอ'}],
      kv: [['Platform ชื่อแปลก', 'EEPROM ผิด ซอฟต์แวร์จึงโหลดค่าของรุ่นอื่น'], ['Serial', 'ไม่ตรง ว่าง หรือเป็น FFFF ถือว่าผิด'], ['TAG ของ docker image', 'ตัวหนึ่งต่างจากตัวอื่นแปลว่ามีคนลงทับเฉพาะตัว ถามพี่'], ['แค่ serial', '`sudo decode-syseeprom -s` ใช้ตั้งชื่อไฟล์ log']],
      mis: ['ผ่านเครื่องที่ syseeprom ขึ้น `checksum invalid` เพราะ serial ยังตรง ทั้งที่ checksum ครอบทั้งก้อน **แจ้งพี่ ห้ามแก้เอง**', 'เห็น `up 25 min` กลาง soak แล้วเริ่ม soak ใหม่ทับทันที ทำให้ log ของรอบที่รีบูตหายไป'],
      q: {q: 'soak เริ่ม 08:00 เมื่อวาน ตอนนี้ 09:00 แต่ Uptime เป็น up 25 min แปลว่าอะไร', o: ['เครื่องปกติ', 'เครื่องบูตใหม่กลาง soak ผลรอบนี้ใช้ไม่ได้', 'นาฬิกาเครื่องผิด'], a: 1, w: 'soak มาแล้ว 25 ชั่วโมง แต่เครื่องเพิ่งเปิดมา 25 นาที จึงมีการบูตใหม่ราว 08:35 ผลรอบนี้ใช้ไม่ได้'}},
    {t: 'psustatus: ดูตัวเลข ไม่ใช่แค่ OK',
      say: ['SW-800 มี PSU หรือแหล่งจ่ายไฟสองตัว ตัวเดียวก็เลี้ยงเครื่องได้ แต่เครื่องที่เหลือ PSU ทำงานตัวเดียวถือว่าเทสไม่ผ่าน',
        'คำสั่ง show platform psustatus แสดงแรงดัน กระแส และกำลังของ PSU แต่ละตัว',
        'ดูจุดสีเหลืองที่ไหลจาก PSU 1 เข้าบอร์ด ตอนนี้ PSU 1 จ่าย 12.05 โวลต์ 45.5 แอมป์ คูณกันได้ราว 548 วัตต์',
        'PSU 2 อ่านได้ศูนย์ทุกช่องและขึ้น WARNING แปลว่าไม่มีไฟออก PSU 1 จึงต้องรับโหลดคนเดียว',
        'ถ้าเครื่องปกติ โหลดจะแบ่งกันพอ ๆ กัน ถึง Status จะขึ้น OK ทั้งสองตัวก็ต้องดูตัวเลข เช่น PSU 1 จ่าย 89.8 แอมป์ แต่ PSU 2 จ่ายแค่ 0.4 แอมป์ แปลว่าไม่แบ่งโหลด',
        'การไล่หาสาเหตุ ให้ดูสาย AC และ PDU ก่อน เพราะปลั๊กหลวมพบบ่อยที่สุด แล้วจึงไปหา AC lost ใน SEL',
        'จากนั้นอ่าน READ_VIN ผ่าน PMBus ถ้า VIN เป็นศูนย์แปลว่าไม่มีไฟเข้า แต่ถ้า VIN ปกติแล้ว VOUT เป็นศูนย์ แปลว่า PSU เสีย',
        'สุดท้ายสลับกับ PSU ตัวที่ดี ถ้าอาการตามตัว PSU ไป ก็ยืนยันได้ว่า PSU ตัวนั้นเสีย'],
      p: 'PSU สองตัว ตัวเดียวก็เลี้ยงเครื่องได้ แต่ **เครื่องแบบนี้เทสไม่ผ่าน** โหลดปกติแบ่งกันพอ ๆ กัน ให้อ่าน **ตัวเลข** ไม่ใช่แค่คำว่า OK',
      photos: [{f: 'psu_module_pulled.jpg', t: 'PSU แบบถอดเปลี่ยนได้ ด้านบนคือขั้วทองที่เสียบเข้าเครื่อง ด้านล่างมีหูดึงและตารางความหมายของไฟ LED บนฉลาก'}, {f: 'switch_rear_psu.jpg', t: 'ด้านหลังสวิตช์ ขวาคือ PSU ที่มีช่องเสียบสายไฟและหูดึง ซ้ายคือฝาปิดช่องสำหรับ PSU ตัวที่สอง'}],
      kv: [['ลำดับไล่หา', 'สาย AC และ PDU, SEL หา `AC lost`, PMBus `READ_VIN`, สลับ PSU'], ['VIN ราว 0', 'ไม่มีไฟเข้า'], ['VIN ปกติ VOUT 0', 'PSU เสีย'], ['สลับแล้วอาการตามไป', 'PSU เสีย']],
      mis: ['เห็น Status `OK` ทั้งสองตัวแล้วจบ ทั้งที่ PSU 1 จ่าย 89.8 A แต่ PSU 2 แค่ 0.40 A แปลว่า **ไม่แบ่งโหลด** และต้องตรวจต่อ'],
      q: {q: 'PSU 2 อ่าน VIN ปกติ แต่ VOUT เป็น 0 แปลว่าอะไร', o: ['ไม่มีไฟเข้า PSU', 'PSU เสีย', 'พัดลมเสีย'], a: 1, w: 'ไฟเข้ามาถึง PSU แล้วแต่ไม่มีไฟออก ปัญหาจึงอยู่ที่ตัว PSU และยืนยันได้ด้วยการสลับกับตัวที่ดี'}},
    {t: 'พัดลมและความร้อน',
      say: ['พัดลมเป่าลมผ่านเครื่องเพื่อระบายความร้อนของชิปและโมดูล คำสั่ง show platform fan แสดงความเร็ว ทิศลม การมีอยู่ และสถานะของพัดลมแต่ละตัว',
        'ดูพัดลมตัวที่สองที่หยุดนิ่ง จอขึ้น 0 เปอร์เซ็นต์และ Not OK สาเหตุที่พบบ่อยคือมอเตอร์เสีย สายหลวม หรือมีของติดใบพัด',
        'ให้ดูว่าใบพัดหมุนจริงไหม แล้วสลับถาดพัดลมเพื่อดูว่าอาการตามถาดไปหรือไม่',
        'ช่องที่สามว่าง จอจึงขึ้น Not Present ซึ่งมักเกิดจากเสียบถาดไม่สุดหรือขาเช็กถาดเสีย ให้ดันจนล็อกแล้วรันคำสั่งซ้ำ',
        'ดูลูกศรสีแดงของถาดที่สี่ซึ่งเป่าสวนทางกับถาดอื่น จอขึ้น exhaust อยู่ตัวเดียว แปลว่าหยิบถาดผิดรุ่น เพราะทุกถาดและ PSU ต้องมีทิศลมเดียวกัน',
        'คำสั่ง show platform temperature บอกอุณหภูมิของแต่ละจุดเทียบกับเกณฑ์ ตัวอย่างนี้โมดูลช่อง 17 ร้อน 72.5 องศา เกินเกณฑ์ High 70 องศา คอลัมน์ Warning จึงเป็น True',
        'เมื่อโมดูลร้อนอยู่ตัวเดียว ให้ดูว่าช่องข้าง ๆ ว่างไหมและมีฝาปิดไหม แล้วสลับโมดูลไปช่องอื่นเพื่อดูว่าความร้อนตามไปหรือไม่'],
      p: '`show platform fan` บอก Speed, Direction, Presence และ Status ของพัดลมทุกตัว **ทุกถาดและ PSU ต้องมีทิศลมเดียวกัน** ส่วน `show platform temperature` ให้เทียบอุณหภูมิกับ High Th',
      photos: [{f: 'fan_module.jpg', t: 'ถาดพัดลมแบบถอดเปลี่ยนได้ (ของเซิร์ฟเวอร์ แต่หลักการเดียวกัน) มีหูจับสีฟ้าและเลขช่องกำกับ ถอดออกแล้ว Presence ต้องเป็น Not Present'}],
      kv: [['`0%` Not OK', 'มอเตอร์เสีย สายหลวม ของติดใบ ให้ดูใบพัดแล้วสลับถาด'], ['Not Present', 'เสียบไม่สุด ขาเช็กถาดเสีย ดันให้ล็อกแล้วรันซ้ำ'], ['`exhaust` ตัวเดียว', 'หยิบถาดผิดรุ่น'], ['Warning True', 'อุณหภูมิเกิน High Th']],
      mis: ['ใส่ถาดพัดลมที่ทิศลมต่างจากถาดอื่น ทำให้ลมในเครื่องตีกันเอง', 'เห็นโมดูลร้อนแล้วเปลี่ยนโมดูลทันที โดยไม่ดูช่องข้าง ๆ และไม่ลองสลับช่อง'],
      q: {q: 'show platform fan มีถาดหนึ่งเป็น exhaust ส่วนที่เหลือเป็น intake ทั้งหมด แปลว่าอะไร', o: ['พัดลมถาดนั้นเร็วเกิน', 'หยิบถาดผิดรุ่น', 'เครื่องปกติ'], a: 1, w: 'ทุกถาดและ PSU ต้องมีทิศลมเดียวกัน ถาดเดียวที่สวนทางจึงเป็นถาดผิดรุ่น'}},
    {t: 'พอร์ตทั้ง 64 ช่อง ให้ grep นับ',
      say: ['SW-800 มีพอร์ต 64 ช่อง การไล่ดูทีละบรรทัดทั้ง 64 บรรทัดช้าและพลาดง่าย เราจึงให้ grep นับแทน',
        'คำสั่ง show interfaces status แสดงพอร์ตละหนึ่งบรรทัด และคอลัมน์ Oper อยู่ติดกับคอลัมน์ Admin เสมอ',
        'เมื่อสั่ง grep -cE แล้วตามด้วย up เว้นวรรค up จะได้ 63 แต่ควรได้ 64 แปลว่าขาดไปหนึ่งพอร์ต',
        'จากนั้น grep หาคู่ down เว้นวรรค up จะได้บรรทัดของพอร์ตที่ถูกสั่งเปิดแต่ลิงก์ไม่ขึ้น ในตัวอย่างคือ Ethernet128',
        'ชื่อพอร์ตใน SONiC ไม่ตรงกับเลขบนหน้าเครื่อง SW-800 หนึ่งพอร์ตใช้ 8 lane ชื่อจึงกระโดดทีละ 8 ดังนั้น Ethernet128 คือพอร์ต 17',
        'สูตรแปดคูณเลขพอร์ตลบหนึ่งนี้ใช้กับ SW-800 เท่านั้น รุ่นอื่นต้องดูคอลัมน์ Alias',
        'ถ้าพอร์ตขึ้น Not present ทั้งที่เสียบโมดูลอยู่ ให้ถาม platform ตรงด้วย sudo sfputil show presence แล้วสลับโมดูลกับพอร์ตข้าง ๆ เพื่อแยกว่าเสียที่โมดูลหรือที่ช่อง',
        'อย่าใช้เลขคอลัมน์กับ awk เพราะบางเวอร์ชันมีคอลัมน์เพิ่ม และอย่าสั่ง sfputil reset หรือ lpmode on เอง ถ้าขั้นตอนไม่ได้บอก'],
      p: 'คอลัมน์ **Oper อยู่ติด Admin** เสมอ จึง `grep -cE "up +up"` นับได้ว่าขึ้นครบ 64 ไหม และ `grep -E "down +up"` หาพอร์ตที่ขาด ชื่อพอร์ตบน SW-800 คือ **Ethernet(8 × (พอร์ต − 1))**',
      photos: [{f: 'port_leds_qsfp.jpg', t: 'ไฟเขียวเหนือช่องพอร์ตแต่ละช่อง ช่องกลางที่ว่างไม่มีไฟ แบบเดียวกับพอร์ตที่ grep หาเจอว่า down'}, {f: 'qsfp28_sr4.jpg', t: 'โมดูลแสง ปลายด้านขวาคือด้านที่เสียบเข้าช่อง ต้องดันจนล็อก ไม่อย่างนั้นจะเห็นเป็น Not present'}],
      kv: [['นับพอร์ตที่ขึ้น', '`grep -cE "up +up"` ต้องได้ 64'], ['หาพอร์ตที่ขาด', '`grep -E "down +up"`'], ['ชื่อพอร์ต SW-800', 'Ethernet(8 × (พอร์ต − 1))'], ['DOM ทีละ lane', '`... --dom Ethernet136 | grep -E "RX[1-8]Power"` หา lane ที่โดดจากเพื่อน']],
      mis: ['ใช้เลขคอลัมน์กับ `awk` ทั้งที่บางเวอร์ชันมีคอลัมน์เพิ่ม', 'สั่ง `sfputil reset` หรือ `lpmode on` เอง ทำให้ลิงก์หลุด ใช้เมื่อขั้นตอนบอกเท่านั้น', 'ลิงก์ขึ้นแล้วคิดว่าสัญญาณดี ทั้งที่ RX_ERR ที่เพิ่มทุกนาทีมักมาจาก lane ที่แสงอ่อน'],
      q: {q: 'บน SW-800 Ethernet128 คือพอร์ตที่เท่าไรบนหน้าเครื่อง', o: ['พอร์ต 16', 'พอร์ต 17', 'พอร์ต 128'], a: 1, w: 'ชื่อกระโดดทีละ 8 ดังนั้น 128 ÷ 8 + 1 = 17'}}
  ],
  draw(api) {
    I = api.iso(22, 400, 246);
    const {P, fy, fx, text, pts} = I, c = I.cbox;
    let s = I.grid(-2, 22, -2, 10) + termSVG() + '<g id="pnl"></g>';
    // chassis floor, PCB, rear PSUs and fan trays, ASIC with heatsink
    s += c(0, 0, 0, 20, 8, .25, '#5b6066') + c(.3, 2.8, .25, 19.4, 4.7, .08, '#1f6b3a');
    for (const b of BUS) s += `<polyline class="x318-bus" points="${pts(b)}"/>`;
    s += c(7.4, 3.6, .33, 5.2, 3, .35, '#202124');
    for (let k = 0; k < 9; k++) s += c(7.5 + k * .58, 3.7, .68, .16, 2.8, .9, '#a7b0ba');
    s += text(10, 5.1, 1.7, 'ASIC + ฮีตซิงก์', 'x318-lbl', -6);
    s += I.ic(2.1, 4.7, .9, .55, '', {z: .33, pins: 4}) + text(2.55, 4.95, .5, 'EEPROM', 'x318-sb', -10);
    s += c(.7, 6.2, .33, 3.2, 1.0, .02, '#eef0f2') + text(2.3, 6.7, .36, 'S/N SW8A1234567', 'x318-tag', 3);
    s += I.mlcc(5.2, 4.2, .33) + I.mlcc(5.2, 5.4, .33) + I.smdR(14.2, 4.3, .33, '102') + I.smdR(14.2, 5.5, .33, '221');
    PSUX.forEach((x, u) => {
      s += `<g id="psu${u}g">` + c(x, .3, .25, 4.2, 2.3, 1.2, '#b8bec6');
      for (let k = 0; k < 6; k++) s += fy(2.6, x + .3 + k * .25, x + .42 + k * .25, .45, 1.25, 'x318-hole');
      s += fy(2.6, x + 2.2, x + 3.9, .6, 1.2, 'x318-hole');
      s += `<circle id="pled${u}" class="x318-led g" cx="${P(x + 3.6, 2.6, 1.32)[0].toFixed(1)}" cy="${P(x + 3.6, 2.6, 1.32)[1].toFixed(1)}" r="3"/>`;
      s += text(x + 2.1, 1.45, 1.45, 'PSU ' + (u + 1), 'x318-w', 4) + '</g>';
      s += `<polygon class="x318-hl" id="hlP${u}" points="${pts([[x - .2, .1, 1.5], [x + 4.4, .1, 1.5], [x + 4.4, 2.8, 1.5], [x - .2, 2.8, 1.5]])}"/>`;
    });
    FANX.forEach((x, j) => {
      s += `<g id="fanbox${j}">` + c(x, .3, .25, 2.2, 2.0, 1.15, '#2b2f34') + '</g>';
      const [cx, cy, z] = FANC(j), ring = Array.from({length: 24}, (_, k) => [cx + .95 * Math.cos(k / 24 * 6.283), cy + .95 * Math.sin(k / 24 * 6.283), z]);
      s += `<g class="x318-fan" id="fan${j}"><polygon class="x318-ring" points="${pts(ring)}"/>${'<polygon class="bl"/>'.repeat(5)}<circle class="hub" cx="${P(cx, cy, z)[0].toFixed(1)}" cy="${P(cx, cy, z)[1].toFixed(1)}" r="4"/></g>`;
      s += `<circle id="fled${j}" class="x318-led g" cx="${P(x + 1.9, 2.3, 1.2)[0].toFixed(1)}" cy="${P(x + 1.9, 2.3, 1.2)[1].toFixed(1)}" r="2.6"/>`;
      s += text(x + 1.1, 2.3, .3, 'fan' + (j + 1), 'x318-sb', 14);
      s += `<polygon class="x318-hl" id="hlF${j}" points="${pts([[x - .15, .15, 1.45], [x + 2.35, .15, 1.45], [x + 2.35, 2.45, 1.45], [x - .15, 2.45, 1.45]])}"/>`;
      for (let k = 0; k < 2; k++) s += `<polygon class="x318-air" id="air${j}${k}" points="0,-11 8,7 0,3 -8,7" style="opacity:0"/>`;
    });
    s += `<polygon class="x318-hl" id="hlFan" points="${pts([[5.8, .1, 1.45], [15.9, .1, 1.45], [15.9, 2.5, 1.45], [5.8, 2.5, 1.45]])}"/>`;
    // front panel with two rows of cages (ports 1-16 top, 17-32 bottom)
    s += c(0, 7.6, 0, 20, .4, 1.6, '#2c3036');
    for (let i = 0; i < 32; i++) {
      const {x, top} = CAGE(i), z0 = top ? .88 : .12;
      s += fy(8, x, x + .95, z0, z0 + .62, 'x318-ring') + fy(8, x + .08, x + .87, z0 + .06, z0 + .5, 'x318-hole') + `<polygon id="pl${i + 1}" class="x318-pled up" points="${pts([[x + .72, 8, z0 + .52], [x + .9, 8, z0 + .52], [x + .9, 8, z0 + .6], [x + .72, 8, z0 + .6]])}"/>`;
      s += `<polygon class="x318-hl cg" data-p="${i + 1}" points="${pts([[x - .05, 8, z0 - .05], [x + 1, 8, z0 - .05], [x + 1, 8, z0 + .67], [x - .05, 8, z0 + .67]])}"/>`;
    }
    const c17 = CAGE(16);
    s += `<polygon id="hot17" points="${pts([[c17.x - .1, 8, .05], [c17.x + 1.05, 8, .05], [c17.x + 1.05, 8, .8], [c17.x - .1, 8, .8]])}"/>`;
    s += `<polygon class="x318-hl" id="hlP17" points="${pts([[c17.x - .15, 8, .02], [c17.x + 1.1, 8, .02], [c17.x + 1.1, 8, .82], [c17.x - .15, 8, .82]])}"/>`;
    s += `<polygon class="x318-hl" id="hlFront" points="${pts([[0, 8, 0], [20, 8, 0], [20, 8, 1.6], [0, 8, 1.6]])}"/>`;
    s += text(1.7, 8, 1.6, '1', 'x318-sb', -4) + text(1.7, 8, 0, '17', 'x318-sb', 14) + text(18.2, 8, 0, '32', 'x318-sb', 14) + text(8.9, 8, 0, 'พอร์ต', 'x318-sb', 18);
    s += `<circle id="sysled" class="x318-led g" cx="${P(.5, 8, 1.2)[0].toFixed(1)}" cy="${P(.5, 8, 1.2)[1].toFixed(1)}" r="3"/>`;
    s += `<polygon class="x318-hl" id="hlEep" points="${pts([[1.8, 4.4, .4], [3.3, 4.4, .4], [3.3, 5.6, .4], [1.8, 5.6, .4]])}"/>`;
    s += `<polygon class="x318-hl" id="hlTag" points="${pts([[.5, 6, .36], [4.1, 6, .36], [4.1, 7.4, .36], [.5, 7.4, .36]])}"/>`;
    for (let u = 0; u < 2; u++) for (let k = 0; k < 5; k++) s += `<circle class="x318-pw" id="pw${u}${k}" r="4" style="opacity:0"/>`;
    s += text(19.5, 8, 1.6, 'SW-800', 'x318-lbl', -10);
    return s;
  },
  init(api) { reset(); drawFans(api); },
  before(api, k) {
    api.chip(null); hl(api, []); reset(); MOT = {fans: true, power: k === 1, ports: true};
    st.show.fans = k === 2; st.show.hot = k >= 2; hot(api); api.q('#psu1g').removeAttribute('transform');
    if (k !== 1) api.qa('.x318-pw').forEach(e => { e.style.opacity = 0; });
    if (k === 0) st.psu[1] = {v: 12.04, i: 44.9};
    if (k === 0) { st.fan = ['ok', 'ok', 'ok', 'ok']; st.down = new Set(); st.temp17 = 48.5; hot(api); }
    if (k === 1) { st.fan = ['ok', 'ok', 'ok', 'ok']; st.down = new Set(); st.temp17 = 48.5; hot(api); }
    if (k === 2) { st.down = new Set(); }
    if (k === 3) { st.fan = ['ok', 'ok', 'ok', 'ok']; st.temp17 = 48.5; hot(api); }
    drawFans(api); drawAir(api, 0); drawPower(api, 0); drawPorts(api, 0);
    [pnlVersion, pnlPsu, pnlFan, pnlPorts][k](api, ...(k === 0 ? [0] : []));
    tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]); logInit(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null); hl(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hl(api, ['hlFront', 'hlFan']); fire(ambient(api)); }
      if (i === 1) { hl(api, []); api.chip(410, 230, 'กดคำสั่งในการ์ดด้านล่าง'); }
      if (i === 2) { hl(api, ['hlP0', 'hlP1']); fire(scanPorts(api)); }
      if (i === 3) { hl(api, []); api.chip(null); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ตรวจเครื่องก่อนเริ่ม', run: 'เครื่องใหม่',
    photos: [{f: 'switch_rear_psu.jpg', t: 'ถ้าคำตอบคือ PSU ไม่มีไฟออก งานแรกคือมาดูด้านหลังแบบนี้ว่าสายไฟเสียบแน่นและสวิตช์ของ PSU เปิดอยู่'}, {f: 'fan_module.jpg', t: 'ถ้าคำตอบเป็นเรื่องพัดลม ให้ดูเลขช่องบนถาดและหูจับสีฟ้า แล้วถอดสลับถาดเพื่อดูว่าอาการตามไปหรือไม่'}],
    say: ['ในห้องทดลองนี้ เครื่อง SW-800 ที่อยู่ตรงหน้ามีปัญหาซ่อนอยู่หนึ่งอย่าง',
      'ให้กดคำสั่งในการ์ดทีละตัว ตั้งแต่ show version ไปจนถึงการนับพอร์ตด้วย grep แล้วอ่านตัวเลขบนจอให้ครบ',
      'อย่าดูแค่คำว่า OK ให้ดูกระแสของ PSU ทั้งสองตัว ทิศลมของพัดลม อุณหภูมิเทียบกับ High Th และจำนวนพอร์ตที่ขึ้น',
      'เมื่อพบแล้ว ให้เลือกคำตอบว่าผิดที่ไหน แล้วกดเครื่องใหม่เพื่อสุ่มเครื่องถัดไป'],
    enter(api) {
      LAB = newUnit(); picked = null; labState();
      api.chip(null); hl(api, []); MOT = {fans: true, power: true, ports: true};
      hot(api); api.q('#hot17').style.opacity = 0; drawFans(api); drawPower(api, 0); drawPorts(api, 0); pnlVersion(api, 0);
      pnl(api, 'เครื่องที่ต้องตรวจ: SW-800 S/N SW8A1234567', ptx(PX + 14, PY + 60, 'มีปัญหาหนึ่งอย่าง ให้หาให้เจอจากหน้าจอ', 'pv') + ptx(PX + 14, PY + 90, 'ฉลากและใบงาน: SONiC.202405.12-sw800', 'ps') + ptx(PX + 14, PY + 114, 'soak เริ่มเมื่อวาน 08:00 ตอนนี้ 09:00', 'ps'));
      tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]); logInit(api, 'กดคำสั่งในการ์ดทางซ้าย แล้วคำสั่งจะขึ้นที่นี่');
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      LAB = newUnit(); picked = null; labState(); drawFans(api); drawPorts(api, 0);
      tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]); logInit(api, 'กดคำสั่งในการ์ดทางซ้าย แล้วคำสั่งจะขึ้นที่นี่'); labCard(api); api.side(labSide(api));
      api.chip(410, 230, 'เครื่องใหม่มาแล้ว ลองสั่งคำสั่งดู');
      await ambient(api).catch(e => { if (e !== 'stop') throw e; });
      // keep fans and power moving while the learner works
      for (let n = 0; n < 40; n++) { let last = 0; await api.tween(1500, (e, k) => { const dt = (k - last) * 1500; last = k; ph += dt * .0006; for (let j = 0; j < 4; j++) { const s = st.fan[j]; if (s === 'ok' || s === 'rev') st.fanA[j] += dt * .012 * (s === 'rev' ? -1 : 1); } drawFans(api); drawAir(api, ph); drawPower(api, ph); }); }
    }
  }
});
}
