/* สรุป Linux หน้างาน · หน้า 13 BMC กับ ipmitool: เซนเซอร์ SEL FRU
   Facts: TestBench/handbook/summary4/p13_ipmi.py (deeper: handbook-linux/src/L6.py 6.1-6.4)
   Real computation: threshold ladder (lnr..unr) -> sensor status, SEL Asserted/Deasserted pairing -> duration,
   serial match across label / FRU / EEPROM / MES, in-band vs out-of-band reachability. */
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

/* ---------- layout (iso units): switch x 0..16, y 0 rear .. 8 front ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const BMC = [1.8, 6.2, .75], HOST = [2.9, 3.9, .7], FRU = [4.6, 6.2, .55];
const CABLE = [[1.4, 8, .6], [1.4, 9.6, .03], [2.2, 15.4, .03], [1, 15.4, .5]];
const LAN_IN = [[1, 15.4, .5], [2.2, 15.4, .03], [1.4, 9.6, .03], [1.4, 8, .6], [1.4, 7.2, .6], BMC];
const INB = [HOST, [2.9, 5.4, .5], [1.8, 5.4, .5], BMC];
const STBY = [[13.4, 4.6, .55], [13.4, 7.2, .45], [2.4, 7.2, .45], [2.4, 6.4, .5], BMC];
const fanC = i => [1.55 + i * 2.6, 1.05, 1.55];
const TGT = [ // BMC polls these over I2C
  {n: 'PSU1', p: [13.4, 4.6, .55]}, {n: 'PSU2', p: [15.1, 4.6, .55]},
  {n: 'Fan1', p: [1.55, 2.0, .5]}, {n: 'Fan2', p: [4.15, 2.0, .5]}, {n: 'Fan3', p: [6.75, 2.0, .5]}, {n: 'Fan4', p: [9.35, 2.0, .5]},
  {n: 'FRU', p: FRU}];
const pollPath = t => t.p[1] > 5 ? [BMC, [2.4, 6.9, .45], [t.p[0], 6.9, .45], t.p] : t.p[0] > 12 ? [BMC, [2.4, 6.9, .45], [12.2, 6.9, .45], [12.2, 4.6, .45], t.p] : [BMC, [.6, 6.2, .45], [.6, 2.3, .45], [t.p[0], 2.3, .45], t.p];

/* ---------- terminal drawn in the scene ---------- */
const TM = {x: 14, y: 12, w: 452, lh: 17, n: 9};
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x13t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x13-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
async function tType(api, cmd, out = [], cls = '') {
  const tok = ++tTok, push = l => { TL.push(l); if (TL.length > TM.n) TL.shift(); };
  push({t: '$ ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(28); }
  if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(150); if (tok !== tTok) return; push(typeof l === 'string' ? {t: l, c: cls} : l); tRender(api); }
}

/* ---------- moving things ---------- */
const M = {lan: false, inb: false, stby: false, poll: false, pollT: -1, hung: false};
let fanSpd = [1, 1, 1, 1], fanAng = [0, .5, 1, 1.5], ph = 0, nDot = 0;
function dot(api, pt, cls) { const e = api.q('#x13d' + nDot++); if (!e) return; e.setAttribute('class', 'x13-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .00042; nDot = 0;
  for (let i = 0; i < 4; i++) {
    fanAng[i] += dt * .012 * fanSpd[i];
    const [cx, cy, cz] = fanC(i);
    for (let b = 0; b < 3; b++) {
      const a = fanAng[i] + b * 2.094, e = api.q(`#x13b${i}${b}`); if (!e) continue;
      const [x1, y1] = I.P(cx, cy, cz), [x2, y2] = I.P(cx + .62 * Math.cos(a), cy + .62 * Math.sin(a), cz);
      e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1));
    }
  }
  if (M.lan) { const S = P3(LAN_IN); for (let j = 0; j < 3; j++) { dot(api, ptAt(S, (ph + j / 3) % 1), 'y'); dot(api, ptAt(S, 1 - (ph * 1.1 + j / 3 + .15) % 1), 'b'); } }
  if (M.inb) { const S = P3(INB); for (let j = 0; j < 2; j++) { const t = (ph * 1.4 + j / 2) % 1; dot(api, ptAt(S, M.hung ? Math.min(t, .12) : t), M.hung ? 'r' : 'y'); } }
  if (M.stby) { const S = P3(STBY); for (let j = 0; j < 4; j++) dot(api, ptAt(S, (ph * 1.2 + j / 4) % 1), 'g'); }
  if (M.poll) {
    const k = M.pollT >= 0 ? M.pollT : Math.floor(ph * 1.6) % TGT.length, t = (ph * 1.6) % 1, S = P3(pollPath(TGT[k]));
    dot(api, ptAt(S, t < .5 ? t * 2 : 2 - t * 2), 'g');
    api.qa('.x13-pt').forEach(e => e.classList.toggle('on', e.id === 'x13pt' + k));
  }
  for (let i = nDot; i < 16; i++) { const e = api.q('#x13d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x13-dot'); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x13-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function cord(api, out) { const g = api.q('#x13cord'); if (!g) return; g.style.transform = out ? 'translate(26px,-16px)' : ''; api.q('#x13led1').setAttribute('class', 'x13-led ' + (out ? 'amb' : '')); }
function host(api, hung) { M.hung = hung; api.q('#x13hang').style.opacity = hung ? .6 : 0; }
function psu2(api, mode) { // 'in', 'gone'
  api.q('#x13psu2').style.opacity = mode === 'gone' ? 0 : 1; api.q('#x13slot').style.opacity = mode === 'gone' ? 1 : 0;
}

/* ---------- step cards ---------- */
let path = {host: 'ok', way: 'lan', drv: true, pw: 'E'};
function cardPath(api) {
  const W = path.way === 'lan', hostOk = path.host === 'ok';
  let r, c;
  if (W) { r = 'BMC ตอบกลับผ่าน LAN ได้ เพราะ BMC มีไฟและ Linux ของตัวเอง'; c = 'ok'; }
  else if (!hostOk) { r = 'ทางนี้ใช้ไม่ได้ เพราะคำสั่งต้องพิมพ์บน host ซึ่งตอนนี้ค้างอยู่'; c = 'bad'; }
  else if (!path.drv) { r = 'ขึ้น Could not open device เพราะไดรเวอร์ยังไม่โหลด ให้สั่ง modprobe ipmi_si และ ipmi_devintf แล้วต้องเห็น /dev/ipmi0'; c = 'may'; }
  else { r = 'ใช้ได้ คำสั่งวิ่งจาก host ผ่าน /dev/ipmi0 เข้า BMC'; c = 'ok'; }
  const cmd = W ? `ipmitool -I lanplus -H 10.0.7.13 -U admin ${path.pw === 'E' ? '-E' : '-P ********'} mc info` : 'sudo ipmitool -I open mc info';
  const btn = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(path[k]) === String(v)}">${t}</button>`;
  api.cardA('เลือกทางเข้า BMC', 'กดเปลี่ยนแล้วดูผล', `<div class="defs">${btn('host', 'ok', 'host ทำงานปกติ')}${btn('host', 'hung', 'host ค้าง')}</div>
   <div class="defs" style="padding-top:0">${btn('way', 'in', 'in-band บน host')}${btn('way', 'lan', 'out-of-band ผ่าน LAN')}${W ? btn('pw', 'E', 'รหัสด้วย -E') + btn('pw', 'P', 'รหัสด้วย -P') : btn('drv', true, 'มี /dev/ipmi0') + btn('drv', false, 'ยังไม่โหลดไดรเวอร์')}</div>
   <p class="defnote"><code>${E(cmd)}</code><br>${api.res(c === 'ok' ? 'ได้คำตอบ' : c === 'bad' ? 'ใช้ไม่ได้' : 'ยังใช้ไม่ได้', c)} ${E(r)}${W && path.pw === 'P' ? '<br><b class="x13-hot">รหัสที่พิมพ์หลัง -P จะไปโผล่ใน history, log และคำสั่ง ps ให้ใช้ -E ซึ่งอ่านจากตัวแปร IPMI_PASSWORD แทน</b>' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; path[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; cardPath(api); host(api, path.host === 'hung'); M.inb = path.way === 'in'; M.lan = path.way === 'lan'; };
}
const TH = [['unr', null], ['ucr', 12.9], ['unc', 12.6], ['lnc', 11.4], ['lcr', 11.1], ['lnr', null]];
const stat = v => v < 11.1 ? ['cr', 'bad', 'ต่ำกว่าเส้นวิกฤต lcr จึงไม่ผ่าน'] : v < 11.4 ? ['nc', 'may', 'ต่ำกว่าเส้นเตือน lnc ยังไม่วิกฤต แต่ไม่ใช่ ok เกณฑ์ส่วนมากถือว่าไม่ผ่าน'] : v > 12.9 ? ['cr', 'bad', 'สูงกว่าเส้นวิกฤต ucr จึงไม่ผ่าน'] : v > 12.6 ? ['nc', 'may', 'สูงกว่าเส้นเตือน unc ยังไม่วิกฤต แต่ไม่ใช่ ok'] : ['ok', 'ok', 'อยู่ระหว่าง lnc กับ unc จึงอยู่ในช่วงปกติ'];
let vout = 12.05;
function cardLadder(api) {
  const [s, c, why] = stat(vout), y = v => (13.3 - v) / 2.6 * 100;
  const zones = [[13.3, 12.9, 'cr', 'bad'], [12.9, 12.6, 'nc', 'may'], [12.6, 11.4, 'ok', 'ok'], [11.4, 11.1, 'nc', 'may'], [11.1, 10.7, 'cr', 'bad']];
  api.cardA('sensor get "PSU1 VOUT"', 'เลื่อนค่าที่อ่านได้', `<div class="x13-lad"><div class="x13-z">${zones.map(([a, b, t, k]) => `<i class="${k}" style="top:${y(a)}%;height:${y(b) - y(a)}%">${t}</i>`).join('')}<b style="top:${y(vout)}%"></b></div>
    <div class="x13-tk">${TH.filter(t => t[1]).map(([n, v]) => `<span style="top:${y(v)}%"><code>${n}</code> ${v.toFixed(3)}</span>`).join('')}</div></div>
   <label class="sl">Reading <input id="x13v" type="range" min="10.8" max="13.2" step="0.01" value="${vout}"> <b>${vout.toFixed(2)} V</b> ${api.res(s, c)}</label>
   <p class="defnote">${E(why)} เส้น lnr และ unr ขึ้นว่า na แปลว่าไม่ได้ตั้งเส้นนั้นไว้ (เส้นทั้งหมดเป็นค่าตัวอย่าง)</p>`);
  api.A.oninput = e => { if (e.target.id === 'x13v') { vout = +e.target.value; cardLadder(api); document.getElementById('x13v').focus(); } };
}
let sel = {a: '10:22:47', d: '10:23:05', saved: false, cleared: false};
const sec = s => { const m = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(s.trim()); return m && +m[2] < 60 && +m[3] < 60 ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };
function cardSel(api) {
  const a = sec(sel.a), d = sec(sel.d), gap = a != null && d != null ? d - a : null;
  api.cardA('จับคู่ Asserted กับ Deasserted', 'แก้เวลาได้', `<div class="fin x13-fin"><label>PSU2 AC lost Asserted<input id="x13a" value="${E(sel.a)}" autocomplete="off"></label><label>PSU2 AC lost Deasserted<input id="x13d" value="${E(sel.d)}" autocomplete="off"></label></div>
   <p class="defnote" style="margin-top:10px">${gap == null ? '<b class="x13-hot">เขียนเวลาแบบ ชั่วโมง:นาที:วินาที เช่น 10:22:47</b>' : gap < 0 ? '<b class="x13-hot">Deasserted ต้องมาหลัง Asserted</b>' : `ไฟเข้า PSU2 หายไป <b>${gap} วินาที</b> ระหว่างทดสอบ ให้ไปดูสายไฟ PDU และ PSU2 แล้วตัดสินตามเกณฑ์ของสถานี`}<br>Fan3 Rear มีแต่ Asserted ไม่มีคู่ แปลว่า <b>ยังเป็นอยู่</b></p>
   <div class="defs" style="padding-top:0"><button id="x13save" aria-pressed="${sel.saved}">save ลงไฟล์ก่อน</button><button id="x13clr">sel clear</button></div>
   <p class="defnote">${sel.cleared ? (sel.saved ? 'ล้างแล้ว แต่หลักฐานยังอยู่ในไฟล์ SW8A1234567_sel.txt และควรล้างเฉพาะเมื่อ procedure บอกเท่านั้น' : '<b class="x13-hot">ล้างก่อน save หลักฐานหายถาวร man ของ ipmitool เขียนเองว่าย้อนคืนไม่ได้</b>') : sel.saved ? 'บันทึกเป็น SW8A1234567_sel.txt แล้ว (ชื่อไฟล์ตาม serial ตัวอย่าง)' : 'ยังไม่ได้ save ถ้ามีคนสั่ง sel clear ตอนนี้ หลักฐานจะหายทันที'}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x13a' && id !== 'x13d') return; sel[id === 'x13a' ? 'a' : 'd'] = e.target.value; const pos = e.target.selectionStart; cardSel(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => {
    if (e.target.closest('#x13save')) { sel.saved = true; fire(tType(api, '$B sel elist > SW8A1234567_sel.txt')); }
    else if (e.target.closest('#x13clr')) { sel.cleared = true; fire(tType(api, '$B sel clear')); selLog(api, !sel.saved); }
    else return;
    cardSel(api);
  };
}
const SER = ['ฉลากบนตัวเครื่อง', 'FRU (fru print 0)', 'EEPROM ประจำเครื่อง', 'MES'];
let ser = ['SW8A1234567', 'SW8A1234567', 'SW8A1234567', 'SW8A1234567'];
function cardSer(api) {
  const ref = ser[0].trim(), bad = ser.map(s => s.trim() !== ref);
  const diff = s => [...s].map((ch, i) => ch !== ref[i] ? `<b class="x13-hot">${E(ch)}</b>` : E(ch)).join('');
  api.cardA('serial ต้องตรงกันสี่ที่', 'แก้ตัวอักษรดูได้', `<div class="x13-ser">${SER.map((n, i) => `<label>${n}<input id="x13s${i}" value="${E(ser[i])}" autocomplete="off" maxlength="16"></label><span>${i && bad[i] ? api.res('ไม่ตรง', 'bad') + ' ' + diff(ser[i].trim()) : i ? api.res('ตรง', 'ok') : api.res('ตัวตั้ง', 'done')}</span>`).join('')}</div>
   <p class="defnote">${bad.some(Boolean) ? '<b class="x13-hot">มีที่ไม่ตรง ให้หยุดแล้วแจ้งพี่</b> ห้ามแก้เองด้วย <code>i2cset</code> ต้องเขียนใหม่ด้วยเครื่องมือที่สถานีอนุมัติ' : 'ตรงกันครบสี่ที่ จึงส่งเครื่องไปขั้นถัดไปได้'}</p>`);
  api.A.oninput = e => { const m = /^x13s(\d)$/.exec(e.target.id); if (!m) return; ser[+m[1]] = e.target.value; const pos = e.target.selectionStart; cardSer(api); const el = document.getElementById(e.target.id); el.focus(); el.setSelectionRange(pos, pos); serB(api); };
}
const CARDS = [cardPath, cardLadder, cardSel, cardSer];

/* ---------- card B ---------- */
function pathB(api) {
  const row = (a, b, c) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  api.cardB('สถานะในภาพ', 'อัปเดตตามที่ครูอธิบาย', `<div class="mes"><table><tbody>${row('host', M.hung ? api.res('ค้าง', 'bad') : api.res('ทำงาน', 'ok'))}${row('BMC', api.res('ทำงาน (ไฟ standby)', 'ok'))}${row('in-band', M.hung ? api.res('ใช้ไม่ได้', 'bad') : api.res('/dev/ipmi0', 'ok'))}${row('LAN', api.res('lanplus ตอบได้', 'ok'))}</tbody></table></div>`);
}
const SDR = [['PSU1 Temp', '10h', 'ok', '10.1', '35 degrees C'], ['PSU2 Temp', '11h', 'ns', '10.2', 'No Reading'], ['Fan1 Front', '30h', 'ok', '29.1', '11200 RPM'], ['Fan3 Rear', '35h', 'cr', '29.3', '1200 RPM']];
const SC = {ok: 'ok', ns: 'may', cr: 'bad', nc: 'may'};
function sdrB(api, n = 4, hot = -1) {
  api.cardB('$B sdr elist', 'ค่าตัวอย่าง', `<div class="mes"><table class="x13-sdr"><thead><tr><th>ชื่อ</th><th>เลข</th><th>สถานะ</th><th>entity</th><th>ค่า</th></tr></thead><tbody>${SDR.slice(0, n).map((r, i) => `<tr class="${i === hot ? 'x13-hotrow' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${api.res(r[2], SC[r[2]])}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join('') || '<tr class="empty"><td colspan="5">ยังไม่ได้สั่ง</td></tr>'}</tbody></table></div>`);
}
function selLog(api, lost) {
  if (lost) { api.cardB('SEL ใน BMC', 'ล้างแล้ว', '<div class="mes"><table><tbody><tr class="bad"><td colspan="3">ไม่มีรายการเหลือแล้ว และไม่มีไฟล์สำรอง หลักฐานหายถาวร</td></tr></tbody></table></div>'); return; }
}
function selB(api) { api.cardB('SEL ใน BMC', 'เวลาเป็นตัวอย่าง', api.logTable(['#', 'เวลา', 'เซนเซอร์', 'เหตุการณ์'], 'ยังไม่มีเหตุการณ์ใหม่')); }
function serB(api) {
  api.cardB('fru print 0', 'ค่าตัวอย่าง', `<div class="mes"><table><tbody><tr><td>Board Product</td><td>SW-800 MB</td></tr><tr><td>Board Serial</td><td>${E(ser[1])}</td></tr><tr><td>Product Serial</td><td>${E(ser[1])}</td></tr></tbody></table></div>`);
}

/* ---------- cues ---------- */
const termTop = (api, p, t, c) => { const [x, y] = I.P(...p); api.chip(x + 20, y - 40, t, c); };
const CUE = [
  [a => { hp(a, ['x13hbmc']); chipAt(a, BMC, -40, -46, 'BMC: CPU, flash และ Linux ของตัวเอง'); },
   a => { M.stby = true; hp(a, ['x13hbmc', 'x13hpsu']); chipAt(a, [13.4, 3, 1.2], -80, -40, 'ไฟ standby มีทันทีที่เสียบปลั๊ก PSU', ''); },
   a => { M.stby = false; M.poll = true; hp(a, ['x13hbmc']); chipAt(a, BMC, -40, -46, 'อ่านเซนเซอร์ จด SEL เก็บ FRU สั่งเปิดปิด host'); },
   a => { M.poll = false; M.inb = true; hp(a, ['x13hhost', 'x13hbmc']); chipAt(a, HOST, -30, -50, 'in-band: บน host ผ่าน /dev/ipmi0'); fire(tType(a, 'sudo ipmitool -I open mc info', ['Firmware Revision         : 2.14'])); },
   a => { M.lan = true; hp(a, ['x13hbmc', 'x13htest']); chipAt(a, [1.4, 11, .2], -20, -20, 'out-of-band: จาก tester ผ่าน LAN'); },
   a => { host(a, true); pathB(a); hp(a, ['x13hhost']); chipAt(a, HOST, -30, -50, 'host ค้าง ทาง in-band จึงใช้ไม่ได้', 'bad'); fire(tType(a, '$B mc info | grep Firmware', ['Firmware Revision         : 2.14   # ยังตอบได้'])); },
   a => { hp(a, ['x13htest']); M.inb = false; tSet(a, []); fire(tType(a, 'read -s IPMI_PASSWORD && export IPMI_PASSWORD').then(() => tType(a, 'B="ipmitool -I lanplus -H 10.0.7.13 -U admin -E"'))); chipAt(a, [1.4, 11, .2], -20, -20, 'ใช้ -E อย่าพิมพ์ -P ตามด้วยรหัส', 'may'); },
   a => { hp(a, ['x13hbmc']); chipAt(a, BMC, -40, -46, 'รหัส BMC สั่งปิดเครื่องได้ทั้งตัว', 'bad'); }],
  [a => { M.poll = true; hp(a, ['x13hbmc']); chipAt(a, BMC, -40, -46, 'BMC ไล่อ่านเซนเซอร์ทีละตัว'); },
   a => { fire((async () => { await tType(a, '$B sdr elist', SDR.map(r => r.join(' | ').slice(0, 54))); })()); fire((async () => { for (let n = 1; n <= 4; n++) { await a.sleep(500); sdrB(a, n); } })()); },
   a => { sdrB(a, 4, 0); chipAt(a, [13.4, 3, 1.2], -60, -40, 'อ่านช่องสถานะก่อนดูตัวเลข'); },
   a => { M.poll = true; M.pollT = 1; sdrB(a, 4, 1); hp(a, ['x13hpsu2']); chipAt(a, [15.1, 3, 1.2], -140, -40, 'ns: เสียบอยู่ = เสีย, ไม่ได้เสียบ = ปกติ', 'may'); },
   a => { M.pollT = 4; fanSpd[2] = .1; sdrB(a, 4, 3); hp(a, ['x13hfan2']); chipAt(a, fanC(2), -60, -50, 'Fan3 Rear 1200 RPM = cr ไม่ผ่าน', 'bad'); },
   a => { M.pollT = 0; hp(a, ['x13hpsu']); fire(tType(a, '$B sensor get "PSU1 VOUT"', [' Lower Critical        : 11.100', ' Lower Non-Critical    : 11.400', ' Upper Non-Critical    : 12.600', ' Upper Critical        : 12.900'])); vout = 12.05; cardLadder(a); },
   a => { fire((async () => { for (let v = 12.05; v >= 11.32; v -= .05) { vout = +v.toFixed(2); cardLadder(a); await a.sleep(90); } vout = 11.32; cardLadder(a); })()); chipAt(a, [13.4, 3, 1.2], -60, -40, '11.32 V ต่ำกว่า lnc แต่สูงกว่า lcr = nc', 'may'); },
   a => { M.pollT = -1; hp(a, []); chipAt(a, BMC, -40, -46, 'nr: หยุดทดสอบแล้วแจ้งพี่ทันที', 'bad'); }],
  [a => { hp(a, ['x13hbmc']); fire(tType(a, '$B sel info', ['Entries          : 1', 'Percent Used     : 0%'])); chipAt(a, BMC, -40, -46, 'SEL อยู่ใน flash ข้ามรีบูตได้ และเต็มได้'); },
   a => { cord(a, true); hp(a, ['x13hpsu2']); a.log(['2', '10:22:47', 'Power Supply PSU2', 'AC lost <b>Asserted</b>'], 'bad'); M.poll = true; M.pollT = 1; chipAt(a, [15.1, 3, 1.2], -150, -40, 'ปลั๊ก PSU2 หลวม: AC lost Asserted', 'bad'); },
   a => { cord(a, false); a.log(['3', '10:23:05', 'Power Supply PSU2', 'AC lost <b>Deasserted</b>'], ''); chipAt(a, [15.1, 3, 1.2], -150, -40, 'ไฟกลับมา: Deasserted'); },
   a => { hp(a, []); fire((async () => { for (let t = 0; t <= 18; t++) { a.chip(560, 520, `10:22:47 ถึง 10:23:05 ห่างกัน ${t} วินาที`, t === 18 ? 'may' : ''); await a.sleep(110); } })()); },
   a => { fanSpd[2] = .1; M.pollT = 4; hp(a, ['x13hfan2']); a.log(['4', '10:41:10', 'Fan Fan3 Rear', 'Lower Critical going low <b>Asserted</b>'], 'bad'); chipAt(a, fanC(2), -60, -50, 'ไม่มี Deasserted = ยังเป็นอยู่', 'bad'); },
   a => { hp(a, ['x13htest']); M.lan = true; sel.saved = true; cardSel(a); fire(tType(a, '$B sel elist > SW8A1234567_sel.txt')); chipAt(a, [1.4, 11, .2], -20, -20, 'save ลงไฟล์ก่อน ตั้งชื่อตาม serial'); },
   a => { M.lan = false; hp(a, ['x13hbmc']); chipAt(a, BMC, -40, -46, 'sel clear ย้อนคืนไม่ได้', 'bad'); }],
  [a => { hp(a, ['x13hfru']); chipAt(a, FRU, -20, -46, 'FRU: ข้อมูลประจำเครื่องในชิป EEPROM'); M.poll = true; M.pollT = 6; },
   a => { fire((async () => { for (const k of [6, 0, 1, 2, 3, 4, 5]) { M.pollT = k; hp(a, [k === 6 ? 'x13hfru' : k < 2 ? 'x13hpsu' + (k ? '2' : '') : 'x13hfan' + (k - 2)]); await a.sleep(700); } M.pollT = 6; hp(a, ['x13hfru']); })()); fire(tType(a, '$B fru print 0', [' Board Product   : SW-800 MB'])); },
   a => { M.lan = true; fire(tType(a, '$B fru print 0 | grep Serial', [' Board Serial    : SW8A1234567', ' Product Serial  : SW8A1234567'])); serB(a); chipAt(a, [1.4, 11, .2], -20, -20, 'Board Serial และ Product Serial'); },
   a => { fire((async () => { for (const id of ['x13hlbl', 'x13hfru', 'x13heep', 'x13htest']) { hp(a, [id]); await a.sleep(800); } hp(a, ['x13hlbl', 'x13hfru', 'x13heep', 'x13htest']); })()); chipAt(a, [9, 8, 1.4], -80, 30, 'ฉลาก, FRU, EEPROM และ MES ต้องตรงกัน'); },
   a => { ser[2] = 'SW8A1234561'; cardSer(a); hp(a, ['x13heep']); chipAt(a, [5.6, 3.6, .6], -40, -40, 'ไม่ตรง: หยุดแล้วแจ้งพี่ ห้ามใช้ i2cset', 'bad'); },
   a => { ser[2] = 'SW8A1234567'; cardSer(a); hp(a, []); M.lan = false; chipAt(a, BMC, -40, -46, 'ชื่อช่อง user channel แล้วแต่รุ่น ถามพี่ก่อน'); },
   a => { M.lan = true; fire(tType(a, '$B mc info | grep Manufacturer', ['Manufacturer Name     : Unknown'])); chipAt(a, [1.4, 11, .2], -20, -20, 'Unknown ไม่ได้แปลว่า fail', 'may'); }]
];

/* ---------- lab ---------- */
const SCN = [
  {id: 'ac', v: 'ไฟเข้า PSU2 หายช่วงหนึ่งระหว่างทดสอบ'},
  {id: 'fan', v: 'Fan3 Rear ยังต่ำกว่าเส้นวิกฤตอยู่'},
  {id: 'nsin', v: 'PSU2 เสียบอยู่แต่อ่านค่าไม่ได้ จึงเสีย'},
  {id: 'nsout', v: 'PSU2 ไม่ได้เสียบ ns จึงปกติ'}];
let L = {s: -1, saved: false, peekSel: false, cleared: false, looked: false, used: [], verdict: -1, busy: false};
function labSdr(s) {
  return [`PSU1 Temp  | 10h | ok | 10.1 | 35 degrees C`, s === 'nsin' || s === 'nsout' ? 'PSU2 Temp  | 11h | ns | 10.2 | No Reading' : 'PSU2 Temp  | 11h | ok | 10.2 | 36 degrees C',
    'Fan1 Front | 30h | ok | 29.1 | 11200 RPM', s === 'fan' ? 'Fan3 Rear  | 35h | cr | 29.3 | 1200 RPM' : 'Fan3 Rear  | 35h | ok | 29.3 | 10900 RPM'];
}
function labSel(s) {
  if (L.cleared && !L.savedBefore) return [];
  if (s === 'ac') return ['   2 | 10:22:47 | Power Supply PSU2 | AC lost | Asserted', '   3 | 10:23:05 | Power Supply PSU2 | AC lost | Deasserted'];
  if (s === 'fan') return ['   4 | 10:41:10 | Fan Fan3 Rear | Lower Critical going low | Asserted'];
  return [];
}
const LCMD = [
  ['mc', '$B mc info', s => ['Firmware Revision         : 2.14', 'Manufacturer Name         : Unknown']],
  ['sdr', '$B sdr elist', s => labSdr(s)],
  ['info', '$B sel info', s => [`Entries          : ${L.cleared ? 0 : labSel(s).length}`, 'Percent Used     : 0%']],
  ['save', '$B sel elist > SW8A1234567_sel.txt', s => []],
  ['read', '$B sel elist', s => labSel(s).length ? labSel(s) : ['(ไม่มีรายการ)']],
  ['clear', '$B sel clear', s => []],
  ['fru', '$B fru print 0', s => [' Board Serial    : SW8A1234567', ' Product Serial  : SW8A1234567']],
  ['look', 'ดูที่ตัวเครื่องจริง', null]];
async function labCmd(api, k) {
  if (L.s < 0 || L.busy) return; L.busy = true;
  const [id, cmd, out] = LCMD[k], s = SCN[L.s].id;
  if (!L.used.includes(id)) L.used.push(id);
  try {
    if (id === 'look') {
      L.looked = true;
      psu2(api, s === 'nsout' ? 'gone' : 'in');
      hp(api, s === 'fan' ? ['x13hfan2'] : ['x13hpsu2']);
      if (s === 'fan') fanSpd[2] = .1;
      api.q('#x13led1').setAttribute('class', 'x13-led ' + (s === 'nsin' ? 'amb' : ''));
      chipAt(api, s === 'fan' ? fanC(2) : [15.1, 3, 1.2], s === 'fan' ? -60 : -150, -50, s === 'nsout' ? 'ช่อง PSU2 ว่าง ไม่มีโมดูลเสียบอยู่' : s === 'nsin' ? 'PSU2 เสียบอยู่ ไฟบนโมดูลเป็นสีส้ม' : s === 'fan' ? 'Fan3 หมุนช้ากว่าตัวอื่นชัดเจน' : 'PSU2 เสียบอยู่ ไฟเขียว สายไฟดูปกติ แต่ควรขยับดูว่าหลวมไหม', s === 'ac' ? 'may' : '');
      await spin(api, 1800);
    } else {
      if (id === 'save') { L.saved = true; if (!L.cleared) L.savedBefore = true; }
      if (id === 'read' && !L.saved) L.peekSel = true;
      if (id === 'clear') L.cleared = true;
      M.lan = true; hp(api, ['x13hbmc', 'x13htest']);
      await Promise.all([spin(api, 1500), tType(api, cmd, out(s))]);
      M.lan = false; frame(api, 0);
    }
  } finally { L.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  api.cardA('สั่ง ipmitool จาก tester-07', L.s < 0 ? 'กดสุ่มเคสใหม่ก่อน' : 'ลองสั่งตามลำดับที่ควรทำ', `<div class="defs">${LCMD.map(([id, c], k) => `<button data-c="${k}" ${L.s < 0 ? 'disabled' : ''} aria-pressed="${L.used.includes(id)}">${id === 'look' ? c : `<code>${E(c.replace('$B ', ''))}</code>`}</button>`).join('')}</div>
   <p class="defnote">สรุปว่าเครื่องนี้เป็นอะไร</p><div class="defs" style="padding-top:0">${SCN.map((x, k) => `<button data-v="${k}" ${L.s < 0 ? 'disabled' : ''} aria-pressed="${L.verdict === k}">${x.v}</button>`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c],[data-v]'); if (!b || b.disabled) return; if (b.dataset.c) fire(labCmd(api, +b.dataset.c)); else { L.verdict = +b.dataset.v; labCard(api); api.side(labSide(api)); } };
}
function labSide(api) {
  if (L.s < 0) return `<div class="blk stepc"><h3><i>?</i>ไล่เคสจาก BMC</h3><p>เครื่องรันทดสอบตั้งแต่ 10:00 ถึง 11:00 แล้วมีบางอย่างผิดปกติ กด <b>สุ่มเคสใหม่</b> แล้วถาม BMC ด้วยคำสั่งทางซ้าย</p></div>`;
  const ck = (ok, t, c = ok ? 'ok' : 'may') => `<li>${api.res(ok ? 'ทำแล้ว' : 'ยัง', c)} ${t}</li>`;
  const lost = L.cleared && !L.savedBefore;
  const sc = SCN[L.s];
  let res = '';
  if (L.verdict >= 0) {
    const ok = L.verdict === L.s;
    const why = {ac: 'SEL มีคู่ AC lost Asserted 10:22:47 กับ Deasserted 10:23:05 ลบกันได้ 18 วินาที ไฟเข้าหายแล้วกลับมา ให้ไปดูสายไฟ PDU และ PSU2', fan: 'sdr elist ขึ้น Fan3 Rear เป็น cr ที่ 1200 RPM และ SEL มีแต่ Asserted ไม่มีคู่ จึงยังเป็นอยู่', nsin: 'PSU2 ขึ้น ns แต่ที่ตัวเครื่องมีโมดูลเสียบอยู่ จึงแปลว่าเสีย', nsout: 'PSU2 ขึ้น ns และช่องว่างจริง ค่า ns จึงเป็นเรื่องปกติ'}[sc.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : 'ลองอ่านช่องสถานะใน sdr elist อ่าน SEL ที่ save ไว้ และดูที่ตัวเครื่องอีกครั้ง'}</p></div>`;
  }
  return `<div class="blk stepc"><h3><i>?</i>เคสนี้: หาว่าเครื่องเป็นอะไร</h3><p>ถาม BMC ผ่าน LAN แล้วเลือกคำตอบด้านล่างการ์ด</p></div>
   <div class="blk"><ul class="x13-ck">${ck(L.used.includes('sdr'), 'ดูสถานะเซนเซอร์ด้วย sdr elist')}${ck(L.saved, 'save SEL ลงไฟล์')}${L.peekSel ? `<li>${api.res('ควรแก้', 'may')} อ่าน SEL ก่อน save ลงไฟล์</li>` : ''}${lost ? `<li>${api.res('พลาด', 'bad')} สั่ง sel clear ก่อน save หลักฐานหายถาวร</li>` : ''}${L.used.includes('look') ? `<li>${api.res('ทำแล้ว', 'ok')} ดูที่ตัวเครื่องจริง</li>` : ''}</ul></div>${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-13',
  title: 'BMC กับ ipmitool: เซนเซอร์ SEL FRU',
  sub: 'เวลา host ค้างหรือเครื่องมีอาการ BMC คือพยานที่ยังตอบได้ ทั้งค่าเซนเซอร์ **เหตุการณ์พร้อมเวลา** และ serial ของเครื่อง',
  cap: 'ชื่อเครื่อง IP serial และค่าทั้งหมดเป็นตัวอย่าง พอร์ตแลนของ BMC บางรุ่นแยก บางรุ่นใช้ร่วมกับ mgmt ให้ถามพี่ที่หน้างาน',
  alt: 'tester-07 ต่อสาย LAN เข้าสวิตช์ SW-800 ที่เปิดฝา เห็น BMC host CPU ชิป FRU PSU สองตัว และพัดลมสี่ตัว',
  view: [1040, 580],
  css: `
#scene .x13-tb{fill:#1d2328;stroke:#0d1013}#scene .x13-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x13-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x13-tl.p{fill:#9fe3b5!important}#scene .x13-tl.r{fill:#ff8a8a!important}
#scene .x13-dot{opacity:0}#scene .x13-dot.on{opacity:1}
#scene .x13-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x13-dot.b{fill:#6fb6ff;stroke:#1b4f8a;stroke-width:1}
#scene .x13-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}#scene .x13-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}
#scene .x13-blade{stroke:#aab2ba;stroke-width:3.2;stroke-linecap:round}
#scene .x13-ring{fill:#15181b;stroke:#5c6167;stroke-width:1}
#scene .x13-trace{fill:none;stroke:#d8b45a;stroke-width:1.4;stroke-dasharray:3 3;opacity:.75}
#scene .x13-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}
#scene .x13-cord{fill:none;stroke:#1a1a1a;stroke-width:3.4;stroke-linejoin:round}
#scene #x13cord{transition:transform .5s}
#scene .x13-led{fill:#36d46f;stroke:#0c3a1d;stroke-width:.8}#scene .x13-led.amb{fill:#f39a1e;stroke:#6b3d00}
#scene .x13-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x13-hl.on{opacity:1}
#scene .x13-pt{fill:none;stroke:#5fe08f;stroke-width:2;opacity:0}#scene .x13-pt.on{opacity:.9}
#scene #x13hang{fill:var(--r);transition:opacity .3s}
#scene #x13psu2,#scene #x13slot{transition:opacity .4s}
#scene .nm{font:600 13.5px var(--mono)}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x13-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x13-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x13-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}
#scene .x13-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene .x13-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x13-scrl{stroke:#9fe3b5;stroke-width:1.4;opacity:.8}
#scene .x13-lbl{fill:#f4f4f0;stroke:#9aa0a6;stroke-width:.8}#scene .x13-lbt{font:600 9px var(--mono);fill:#222!important}
.x13-hot{color:var(--r);font-weight:700}
.x13-lad{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:12px 16px 0;height:190px}
.x13-z{position:relative;border:1px solid var(--line)}
.x13-z i{position:absolute;left:0;right:0;display:grid;place-items:center;font:600 12.5px var(--mono);font-style:normal}
.x13-z i.ok{background:var(--gsoft);color:var(--g)}.x13-z i.may{background:var(--ysoft);color:var(--yink)}.x13-z i.bad{background:var(--rsoft);color:var(--r)}
.x13-z b{position:absolute;left:-6px;right:-6px;height:0;border-top:3px solid var(--blue);transition:top .1s}
.x13-tk{position:relative;font-size:13px}
.x13-tk span{position:absolute;left:0;transform:translateY(-50%);white-space:nowrap}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.fin{display:grid;gap:8px;padding:12px 16px 0}
.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x13-sdr td,.x13-sdr th{white-space:nowrap}.x13-sdr td:first-child{width:auto}
.x13-hotrow td{background:var(--ysoft)}
.x13-fin{grid-template-columns:1fr 1fr}
.x13-ser{display:grid;grid-template-columns:1fr auto;gap:8px 12px;padding:12px 16px 10px;align-items:end}
.x13-ser label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x13-ser input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x13-ser span{font:500 13px var(--mono);padding-bottom:10px}
.x13-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'BMC และสองทางเข้า',
      say: ['BMC คือคอมพิวเตอร์ตัวเล็กอีกเครื่องที่อยู่ในสวิตช์ มี CPU หน่วยความจำ flash และ Linux เป็นของตัวเอง ดูชิปสีดำที่เขียนว่า BMC บนบอร์ดด้านซ้ายของเครื่อง',
        'BMC ได้ไฟทันทีที่เสียบปลั๊ก PSU ถึงแม้ CPU หลักที่เราเรียกว่า host จะยังไม่เปิดก็ตาม ดูจุดสีเขียวที่วิ่งจาก PSU มาเลี้ยง BMC',
        'งานของมันคืออ่านเซนเซอร์ จดเหตุการณ์ลงสมุดที่เรียกว่า SEL เก็บข้อมูลประจำเครื่องที่เรียกว่า FRU และสั่งเปิดปิด host ได้',
        'เราคุยกับ BMC ได้สองทาง ทางแรกเรียกว่า in-band คือพิมพ์คำสั่งบน host เอง แล้วคำสั่งจะวิ่งผ่านอุปกรณ์ชื่อ /dev/ipmi0 เข้าไปหา BMC',
        'ทางที่สองเรียกว่า out-of-band คือพิมพ์จากเครื่อง tester แล้วส่งผ่านสาย LAN ดูจุดสีเหลืองที่วิ่งตามสายสีฟ้าจาก tester-07 เข้าไปหา BMC และจุดสีฟ้าที่เป็นคำตอบวิ่งกลับมา',
        'ตอนนี้ host ค้างเป็นสีแดง ทาง in-band จึงใช้ไม่ได้ แต่ทางผ่าน LAN ยังได้คำตอบกลับมา เพราะ BMC ยังทำงานอยู่ ดูจอเทอร์มินัลที่ยังอ่าน Firmware Revision ได้',
        'เวลาใส่รหัสผ่าน ให้ใช้ -E ซึ่งอ่านรหัสจากตัวแปร IPMI_PASSWORD และอย่าพิมพ์ -P ตามด้วยรหัส เพราะรหัสจะไปโผล่ใน history ใน log และในคำสั่ง ps',
        'จำไว้ว่าเมื่อ host ค้าง ให้ถาม BMC ผ่าน LAN และต้องเก็บรหัส BMC ให้ดี เพราะรหัสนี้สั่งปิดเครื่องได้ทั้งตัว'],
      p: '**BMC** คือคอมพิวเตอร์ตัวเล็กในสวิตช์ที่มี CPU, flash และ Linux ของตัวเอง และได้ไฟทันทีที่เสียบปลั๊ก PSU เราคุยกับมันได้สองทาง คือ in-band บน host ผ่าน `/dev/ipmi0` และ out-of-band จาก tester ผ่าน LAN ด้วย `-I lanplus` ซึ่ง **ใช้ได้แม้ host ค้าง**',
      photos: [{f: 'bmc_chip.jpg', t: 'ชิป BMC ASPEED AST2400 บนบอร์ดเซิร์ฟเวอร์ ชิปดำด้านล่างที่เขียนว่า winbond คือ RAM ของมัน'}],
      kv: [['in-band', '`-I open` ค่าปกติบน Linux ใช้ `/dev/ipmi0`'], ['out-of-band', '`-I lanplus` ผ่าน LAN (IPMI v2.0) ใช้ได้แม้ host ค้าง'], ['Could not open device', 'ไดรเวอร์ยังไม่โหลด ใช้ `modprobe ipmi_si` และ `ipmi_devintf`'], ['รหัสผ่าน', '`-E` อ่านจากตัวแปร `IPMI_PASSWORD` หรือ `-f ไฟล์` ที่สิทธิ์ 600']],
      mis: ['พิมพ์ `-P รหัสผ่าน` ในคำสั่ง สคริปต์ที่ commit หรือข้อความในแชต รหัส BMC **สั่งปิดเครื่องได้ทั้งตัว**', 'เห็น `Manufacturer Name : Unknown` ใน `mc info` แล้วนึกว่า fail ที่จริง ipmitool แค่ไม่รู้จักเลขผู้ผลิต'],
      q: {q: 'host ค้างจนพิมพ์อะไรไม่ได้ จะอ่านเซนเซอร์อย่างไร', o: ['รอให้ host กลับมาแล้วใช้ /dev/ipmi0', 'ใช้ ipmitool -I lanplus จาก tester ผ่าน LAN', 'ถอดปลั๊ก PSU แล้วเสียบใหม่'], a: 1, w: 'BMC มีไฟและ Linux ของตัวเอง ทาง out-of-band ผ่าน LAN จึงยังตอบได้แม้ host ค้าง'}},
    {t: 'sdr elist และเส้น threshold',
      say: ['BMC อ่านเซนเซอร์ทุกตัวในเครื่องอยู่ตลอด ทั้งอุณหภูมิ แรงดัน และรอบพัดลม ดูจุดสีเขียวที่วิ่งจาก BMC ไปหา PSU พัดลม และชิป FRU ทีละตัว',
        'เราขอดูทั้งหมดด้วยคำสั่ง sdr elist ซึ่งพิมพ์หนึ่งเซนเซอร์ต่อหนึ่งบรรทัด',
        'แต่ละบรรทัดมีชื่อ เลขเซนเซอร์ สถานะ ตำแหน่ง และค่า ตำแหน่ง 10.1 แปลว่า PSU ตัวที่หนึ่ง และเราต้องอ่านช่องสถานะก่อนดูตัวเลขเสมอ',
        'ok แปลว่าอยู่ในช่วงปกติ ส่วน ns แปลว่าไม่มีค่า ถ้าอุปกรณ์นั้นไม่ได้เสียบก็ถือว่าปกติ แต่ถ้าเสียบอยู่แปลว่าเสีย ดู PSU2 ที่ขึ้น ns',
        'ดูพัดลม Fan3 Rear ที่หมุนช้าลงจนเหลือ 1200 รอบต่อนาที สถานะขึ้น cr แปลว่าเลยเส้นวิกฤตแล้ว จึงไม่ผ่าน',
        'ถ้าอยากรู้ว่าเส้นอยู่ตรงไหน ให้ใช้ sensor get ตามด้วยชื่อเซนเซอร์ มันจะแสดงเส้นหกเส้น เรียงจาก lnr lcr lnc ด้านล่าง ไปจนถึง unc ucr unr ด้านบน',
        'ตัวอย่าง PSU1 VOUT อ่านได้ 11.32 โวลต์ ซึ่งต่ำกว่าเส้น lnc ที่ 11.4 แต่ยังสูงกว่าเส้น lcr ที่ 11.1 จึงยังไม่วิกฤต แต่ก็ไม่ใช่ ok ดูเส้นสีน้ำเงินในการ์ดที่เลื่อนลงไปอยู่ช่อง nc',
        'ถ้าเห็นสถานะ nr ซึ่งร้ายแรงที่สุด ให้หยุดทดสอบแล้วแจ้งพี่ทันที'],
      p: '`sdr elist` พิมพ์หนึ่งเซนเซอร์ต่อบรรทัด ให้อ่าน **ช่องสถานะก่อนตัวเลข** ส่วน `sensor get` แสดงเส้นหกเส้นของเซนเซอร์ตัวเดียว เรียงจาก lnr, lcr, lnc ด้านล่าง ไปถึง unc, ucr, unr ด้านบน',
      photos: [{f: 'fan_module.jpg', t: 'พัดลมแต่ละตัวถอดเปลี่ยนแยกได้ และมีเลขช่องกำกับ ชื่อใน sdr elist อย่าง Fan3 ต้องจับคู่กับช่องจริงให้ถูก'}, {f: 'psu_module_pulled.jpg', t: 'โมดูล PSU ที่ถอดออกมา ถ้าโมดูลแบบนี้เสียบอยู่แต่เซนเซอร์ขึ้น ns แปลว่าเสีย'}],
      kv: [['ok', 'อยู่ในช่วงปกติ'], ['ns', 'ไม่มีค่า ไม่ได้เสียบถือว่าปกติ แต่ถ้าเสียบอยู่แปลว่าเสีย'], ['nc / cr', 'เลยเส้นเตือน (เกณฑ์ส่วนมากถือว่าไม่ผ่าน) / เลยเส้นวิกฤต ไม่ผ่าน'], ['nr', 'ร้ายแรงที่สุด **หยุดทดสอบแล้วแจ้งพี่ทันที**']],
      mis: ['เห็น `ns` แล้วสรุปทันที ต้องดูก่อนว่าอุปกรณ์นั้นเสียบอยู่ไหม', 'user, channel และชื่อเซนเซอร์ **แล้วแต่รุ่น** ควรถามพี่ก่อนเขียนสคริปต์'],
      q: {q: 'PSU1 VOUT อ่านได้ 11.32 V เส้น lnc 11.400 และ lcr 11.100 สถานะคืออะไร', o: ['ok', 'nc คือเลยเส้นเตือน แต่ยังไม่วิกฤต', 'cr คือเลยเส้นวิกฤต'], a: 1, w: '11.32 ต่ำกว่า lnc แต่ยังสูงกว่า lcr จึงอยู่ช่วง nc ซึ่งไม่ใช่ ok'}},
    {t: 'SEL สมุดจดเหตุการณ์',
      say: ['SEL คือสมุดจดเหตุการณ์ของ BMC มันเก็บไว้ใน flash จึงอยู่ข้ามการรีบูต แต่ก็เต็มได้ ให้ดูช่อง Percent Used ในคำสั่ง sel info',
        'สมมติว่าระหว่างทดสอบ สายไฟของ PSU2 หลวม ดูปลั๊กที่หลุดออกไป ไฟบน PSU2 เปลี่ยนเป็นสีส้ม และ BMC จดว่า AC lost Asserted เวลาสิบนาฬิกา ยี่สิบสองนาที สี่สิบเจ็ดวินาที',
        'อีกสิบแปดวินาทีต่อมาไฟกลับมา BMC จึงจดบรรทัดคู่กันว่า Deasserted เวลาสิบนาฬิกา ยี่สิบสามนาที ห้าวินาที',
        'Asserted แปลว่าเริ่มเกิด ส่วน Deasserted แปลว่าหายแล้ว เมื่อเอาเวลามาลบกันจะรู้ว่าไฟเข้าหายไปสิบแปดวินาที',
        'ต่อมาพัดลม Fan3 Rear ตกต่ำกว่าเส้นวิกฤต BMC จด Asserted แต่ไม่มี Deasserted ตามมา แปลว่าปัญหานี้ยังเป็นอยู่',
        'ก่อนอ่านหรือทำอะไรต่อ ให้ save SEL ลงไฟล์ก่อน และตั้งชื่อไฟล์ตาม serial ของเครื่อง ดูคำสั่งบนจอเทอร์มินัล',
        'อย่าสั่ง sel clear ก่อน save เพราะ man ของ ipmitool เขียนไว้เองว่าย้อนคืนไม่ได้ ให้ล้างเฉพาะเมื่อ procedure บอกเท่านั้น'],
      p: 'SEL เก็บใน flash ของ BMC จึง **อยู่ข้ามการรีบูต และเต็มได้** อ่านคู่ Asserted (เริ่มเกิด) กับ Deasserted (หายแล้ว) แล้วลบเวลากัน รายการที่ไม่มีคู่แปลว่ายังเป็นอยู่ และต้อง **save ลงไฟล์ก่อนทำอย่างอื่น**',
      photos: [{f: 'switch_rear_psu.jpg', t: 'ด้านหลังสวิตช์ ช่องเสียบสายไฟ AC ของ PSU มีลวดคล้องกันสายหลุด ถ้าสายตรงนี้หลวม SEL จะขึ้น AC lost'}],
      kv: [['sel info', 'ดู Entries และ Percent Used'], ['save', '`$B sel elist > SW8A1234567_sel.txt` ตั้งชื่อตาม serial'], ['10:22:47 ถึง 10:23:05', 'ไฟเข้า PSU2 หายไป 18 วินาที (ตัวอย่าง)'], ['ไม่มีคู่', 'Asserted ที่ไม่มี Deasserted แปลว่ายังเป็นอยู่']],
      mis: ['สั่ง `sel clear` ก่อน save ลงไฟล์ man ของ ipmitool เขียนเองว่า **ย้อนคืนไม่ได้** ให้ล้างเฉพาะเมื่อ procedure บอก', 'ไม่ save ไฟล์ไว้ หลักฐานหายทันทีที่มีคนสั่ง `sel clear`'],
      q: {q: 'SEL มี PSU2 AC lost Asserted 10:22:47 และ Deasserted 10:23:05 แปลว่าอะไร', o: ['PSU2 เสียถาวร', 'ไฟเข้า PSU2 หายไป 18 วินาทีระหว่างทดสอบ', 'BMC รีบูตเอง'], a: 1, w: 'ลบเวลากันได้ 18 วินาที ให้ไปดูสายไฟ PDU และ PSU2 แล้วตัดสินตามเกณฑ์ของสถานี'}},
    {t: 'FRU และ serial สี่ที่',
      say: ['FRU คือข้อมูลประจำเครื่องที่เก็บอยู่ในชิป EEPROM เล็ก ๆ เช่นชื่อรุ่นและหมายเลข serial ดูชิปเล็กที่เขียนว่า FRU ข้าง BMC',
        'คำสั่ง fru print 0 อ่าน FRU ของบอร์ดหลัก ถ้าไม่ใส่เลข มันจะอ่านทุกตัว รวมทั้งบอร์ดของ PSU และพัดลม ดูจุดสีเขียวที่ไล่อ่านไปทีละชิ้น',
        'ดูช่อง Board Serial และ Product Serial บนจอ ในตัวอย่างนี้คือ SW8A1234567',
        'serial นี้ต้องตรงกันสี่ที่ คือฉลากบนตัวเครื่อง FRU EEPROM ประจำเครื่องที่เรียนในบทก่อน และในระบบ MES',
        'ถ้ามีที่ไหนไม่ตรง ให้หยุดแล้วแจ้งพี่ ห้ามแก้เองด้วย i2cset เพราะต้องเขียนใหม่ด้วยเครื่องมือที่สถานีอนุมัติเท่านั้น',
        'ชื่อช่องใน FRU ต่างกันตามรุ่น ส่วน user channel และชื่อเซนเซอร์ก็แล้วแต่รุ่นเช่นกัน จึงควรถามพี่ก่อนเขียนสคริปต์',
        'อีกเรื่องที่มือใหม่ตกใจบ่อยคือ mc info ขึ้น Manufacturer Name เป็น Unknown ซึ่งไม่ได้แปลว่าเสีย ipmitool แค่ไม่รู้จักเลขผู้ผลิตเท่านั้น'],
      p: '`fru print 0` อ่าน FRU ของบอร์ดหลัก ถ้าไม่ใส่เลขจะอ่านทุกตัวรวมบอร์ด PSU และพัดลม serial ต้อง **ตรงกันสี่ที่** คือฉลาก, FRU, EEPROM ประจำเครื่อง และ MES ถ้าไม่ตรงให้หยุดแล้วแจ้งพี่',
      photos: [{f: 'psu_module_pulled.jpg', t: 'PSU เป็นชิ้นที่ถอดเปลี่ยนได้ ฉลากกลางตัวบอกรุ่นและ serial ของชิ้นนั้น fru print ที่ไม่ใส่เลขจะอ่าน FRU ของชิ้นแบบนี้ด้วย'}],
      kv: [['fru print 0', 'FRU ของบอร์ดหลัก'], ['fru print', 'อ่านทุกตัว ชื่อช่องต่างกันตามรุ่น'], ['mc info', 'ดู Firmware Revision แล้วเทียบกับ golden list'], ['serial ไม่ตรง', 'หยุดแล้วแจ้งพี่ ห้ามแก้เองด้วย `i2cset`']],
      mis: ['serial ใน FRU ไม่ตรง EEPROM แล้วแก้เอง ที่ถูกคือ **เขียนใหม่ด้วยเครื่องมือที่สถานีอนุมัติ**', 'user, channel และชื่อเซนเซอร์ **แล้วแต่รุ่น** ถามพี่ก่อนเขียนสคริปต์'],
      q: {q: 'Product Serial ใน FRU ไม่ตรงกับฉลาก ควรทำอะไร', o: ['ใช้ i2cset เขียน serial ให้ตรงฉลาก', 'หยุดแล้วแจ้งพี่', 'ข้ามไปเพราะ FRU ไม่สำคัญ'], a: 1, w: 'serial ต้องตรงกันทั้งสี่ที่ ถ้าไม่ตรงต้องเขียนใหม่ด้วยเครื่องมือที่สถานีอนุมัติเท่านั้น'}}
  ],
  draw(api) {
    I = api.iso(29, 590, 182);
    const {P, fy, fx, text, line, path, cbox, ic, pts} = I;
    const hl = (id, a) => `<polygon class="x13-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-3, 18, -1, 18);
    // tester-07 and its monitor
    s += cbox(-2.4, 14, 0, 3, 3, 1, '#c9cdd2') + fy(17, -2.1, -.6, .35, .55, 'x13-rj');
    s += cbox(-1.9, 14.3, 1, .35, 2.4, 1.9, '#2a2e33') + fx(-1.55, 14.45, 16.55, 1.15, 2.75, 'x13-scr');
    for (let k = 0; k < 4; k++) s += line([-1.54, 14.7, 2.5 - k * .35], [-1.54, 15.6 + (k % 2) * .6, 2.5 - k * .35], 'x13-scrl');
    s += text(-.9, 17, 0, 'tester-07', 'nm', 20) + text(-.9, 17, 0, '10.0.7.7', 'sb', 36);
    s += hl('x13htest', rect3(-2.6, 13.8, .8, 17.2, 1.05));
    // switch chassis (lid off)
    s += cbox(0, 0, 0, 16, 8, .3, '#4a5058') + cbox(.25, .2, .3, 15.5, 7.4, .06, '#1f6b3a');
    // fans at the rear
    for (let i = 0; i < 4; i++) {
      const x = .4 + i * 2.6;
      s += cbox(x, .2, .3, 2.3, 1.7, 1.25, '#2b2f34');
      const [cx, cy, cz] = fanC(i), ring = Array.from({length: 18}, (_, k) => [cx + .74 * Math.cos(k / 18 * 6.283), cy + .74 * Math.sin(k / 18 * 6.283), cz]);
      s += `<polygon class="x13-ring" points="${pts(ring)}"/>`;
      for (let b = 0; b < 3; b++) s += `<line class="x13-blade" id="x13b${i}${b}"/>`;
      s += text(x + 1.15, 1.9, 1.55, 'Fan' + (i + 1), 'x13-lb', -18);
      s += hl('x13hfan' + i, rect3(x - .1, .1, x + 2.4, 2, 1.58));
    }
    // PSUs (rear right) with power cords
    s += `<g id="x13slot" style="opacity:0">${cbox(14.3, .2, .3, 1.5, 4.6, .08, '#15181b')}</g>`;
    for (let j = 0; j < 2; j++) {
      const x = 12.6 + j * 1.7;
      const body = cbox(x, .2, .3, 1.5, 4.6, 1.05, '#a9b0b7') + I.top(1.35, x + .2, x + 1.3, 1.6, 3.2, 'x13-port') + `<ellipse class="x13-led" id="x13led${j}" cx="${P(x + .75, .7, 1.36)[0].toFixed(1)}" cy="${P(x + .75, .7, 1.36)[1].toFixed(1)}" rx="4" ry="2.4"/>`;
      s += j ? `<g id="x13psu2">${body}<g id="x13cord">${path([[x + .75, .25, .9], [x + .75, -1.2, .9], [x + .75, -2.2, 2.6]], 'x13-cord')}</g></g>` : body + path([[x + .75, .25, .9], [x + .75, -1.2, .9], [x + .75, -2.2, 2.6]], 'x13-cord');
      s += text(x + .75, 4.8, 1.35, 'PSU' + (j + 1), 'x13-lb', 14);
    }
    s += hl('x13hpsu', rect3(12.5, .1, 14.2, 4.9, 1.4)) + hl('x13hpsu2', rect3(14.2, .1, 15.9, 4.9, 1.4));
    // I2C traces from the BMC
    s += path([BMC, [2.4, 6.9, .4], [12.2, 6.9, .4], [12.2, 4.6, .4], [15.1, 4.6, .4]], 'x13-trace') + path([BMC, [.6, 6.2, .4], [.6, 2.3, .4], [9.4, 2.3, .4]], 'x13-trace') + path([[2.4, 6.9, .4], [4.6, 6.9, .4], FRU], 'x13-trace');
    s += path(INB, 'x13-trace');
    // host CPU board
    s += cbox(.8, 2.7, .36, 4.2, 2.5, .1, '#17572f') + ic(1.9, 3.2, 1.8, 1.5, 'CPU', {z: .46, pins: 8, quad: true});
    s += text(.9, 3.9, .5, 'host CPU', 'x13-lb', -4).replace('text-anchor="middle"', 'text-anchor="end"');
    s += `<polygon id="x13hang" style="opacity:0" points="${pts(rect3(.8, 2.7, 5, 5.2, .47))}"/>`;
    s += hl('x13hhost', rect3(.7, 2.6, 5.1, 5.3, .5));
    s += ic(5.4, 3.3, .7, .45, '', {z: .36, pins: 4}) + text(5.75, 3.3, .5, 'EEPROM', 'x13-lb', -10) + hl('x13heep', rect3(5.2, 3.1, 6.3, 4, .5));
    // ASIC with heatsink
    s += cbox(6.6, 2.9, .36, 4.2, 3.4, .2, '#2b2f34');
    for (let k = 0; k < 9; k++) s += cbox(6.8 + k * .44, 3.05, .56, .12, 3.1, .55, '#b9bfc6');
    s += text(8.7, 4.6, 1.2, 'ASIC', 'x13-lb', -6);
    // BMC, its RAM and the FRU EEPROM
    s += ic(1.2, 5.6, 1.2, 1.2, 'BMC', {z: .36, pins: 6, quad: true, fs: 8}) + ic(2.8, 5.85, .9, .6, '', {z: .36, pins: 4});
    s += ic(4.3, 6.0, .6, .4, '', {z: .36, pins: 4}) + text(4.6, 6.4, .5, 'FRU', 'x13-lb', 14);
    s += hl('x13hbmc', rect3(1, 5.4, 2.6, 7, .6)) + hl('x13hfru', rect3(4.1, 5.8, 5.1, 6.6, .55));
    // front panel
    s += cbox(0, 7.7, .3, 16, .3, .95, '#3a3f45');
    s += fy(8, .9, 1.9, .45, 1.05, 'x13-rj') + fy(8, 2.3, 3.3, .45, 1.05, 'x13-rj');
    for (let k = 0; k < 8; k++) s += fy(8, 5.2 + k * 1.3, 6.3 + k * 1.3, .45, 1.1, 'x13-port');
    s += text(1.4, 8, .2, 'MGMT', 'x13-lb', 16) + text(2.8, 8, .2, 'CON', 'x13-lb', 16) + text(10.4, 8, 0, 'พอร์ต 800G', 'sb', 34);
    // label with serial on the front panel
    s += fy(8.01, 3.6, 4.9, .5, 1.0, 'x13-lbl') + text(4.25, 8.01, .7, 'SN', 'x13-lbt', 2) + hl('x13hlbl', rect3(3.5, 8, 5, 8.05, 1.15).map(([x, y, z], i) => [x, y, i < 2 ? .4 : 1.1]));
    s += text(7, -2.2, 1.6, 'SW-800 (DUT)  BMC 10.0.7.13', 'nm', -8);
    // LAN cable from tester to MGMT
    s += path(CABLE, 'x13-cab');
    // poll target rings and dots
    TGT.forEach((t, k) => { const [x, y] = P(...t.p); s += `<circle class="x13-pt" id="x13pt${k}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>`; });
    for (let i = 0; i < 16; i++) s += `<circle class="x13-dot" id="x13d${i}" r="4.6"/>`;
    // terminal
    const [mx, my] = P(-1.55, 15.5, 2.8);
    s += `<path class="x13-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 160},${TM.y + TM.n * TM.lh + 30}"/>`;
    s += `<g><rect class="x13-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x13-tt" x="${TM.x + 12}" y="${TM.y + 17}">tdev@tester-07 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x13-tl" id="x13t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    return s + '</g>';
  },
  before(api, k) {
    api.chip(null); hp(api, []); Object.assign(M, {lan: false, inb: false, stby: false, poll: false, pollT: -1});
    host(api, false); cord(api, false); psu2(api, 'in'); fanSpd = [1, 1, 1, 1];
    api.qa('.x13-pt').forEach(e => e.classList.remove('on')); nDot = 0; frame(api, 0);
    tSet(api, [{t: '$ ', c: 'p'}]);
    path = {host: 'ok', way: 'lan', drv: true, pw: 'E'}; vout = 12.05; sel = {a: '10:22:47', d: '10:23:05', saved: false, cleared: false}; ser = ['SW8A1234567', 'SW8A1234567', 'SW8A1234567', 'SW8A1234567'];
    if (k === 0) pathB(api); if (k === 1) sdrB(api, 0); if (k === 2) selB(api); if (k === 3) serB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    Object.assign(M, {lan: false, inb: false, stby: false, poll: false, pollT: -1}); frame(api, 0);
    api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x13htest']); chipAt(api, [1.4, 11, .2], -20, -20, 'tester-07 ถาม BMC ผ่าน LAN'); fire((async () => { M.lan = true; await spin(api, 4000); M.lan = false; frame(api, 0); })()); }
      if (i === 1) { hp(api, ['x13hbmc']); M.poll = true; fire(spin(api, 4000).then(() => { M.poll = false; frame(api, 0); })); chipAt(api, BMC, -40, -46, 'เริ่มจาก sdr elist ดูสถานะก่อน'); }
      if (i === 2) { hp(api, ['x13hbmc']); chipAt(api, BMC, -40, -46, 'save SEL ลงไฟล์ก่อนอ่าน และอย่าเพิ่ง clear', 'may'); }
      if (i === 3) { hp(api, ['x13hpsu2']); chipAt(api, [15.1, 3, 1.2], -150, -40, 'ns: ไปดูที่ตัวเครื่องก่อนสรุป', 'may'); fire(spin(api, 3000)); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ไล่เคสจาก BMC', run: 'สุ่มเคสใหม่',
    photos: [{f: 'switch_rear_psu.jpg', t: 'ถ้า SEL บอกว่า PSU2 AC lost ให้มาดูสายไฟและลวดคล้องที่ช่องเสียบด้านหลังแบบนี้'}, {f: 'fan_module.jpg', t: 'ถ้า Fan3 ขึ้น cr ให้นับเลขช่องบนโครงพัดลมให้ถูกตัวก่อนแจ้งพี่'}],
    say: ['ในห้องทดลองนี้ เครื่องรันทดสอบตั้งแต่สิบโมงถึงสิบเอ็ดโมงแล้วมีบางอย่างผิดปกติ หน้าที่ของเราคือถาม BMC ผ่าน LAN ว่าเกิดอะไรขึ้น',
      'กดสุ่มเคสใหม่ แล้วเริ่มจาก sdr elist เพื่อดูช่องสถานะของเซนเซอร์ทุกตัว',
      'ก่อนอ่าน SEL ให้ save ลงไฟล์ก่อนทุกครั้ง และอย่ากด sel clear ก่อน save เพราะหลักฐานจะหายถาวร',
      'ถ้าเจอ ns ให้กดดูที่ตัวเครื่องจริงก่อนสรุป แล้วเลือกคำตอบว่าเครื่องนี้เป็นอะไร'],
    enter(api) {
      api.chip(null); hp(api, []); Object.assign(M, {lan: false, inb: false, stby: false, poll: false, pollT: -1});
      host(api, false); cord(api, false); psu2(api, 'in'); fanSpd = [1, 1, 1, 1]; frame(api, 0);
      L = {s: -1, saved: false, savedBefore: false, peekSel: false, cleared: false, looked: false, used: [], verdict: -1, busy: false};
      tSet(api, [{t: '$ ', c: 'p'}]);
      api.cardB('ลำดับที่ควรทำ', 'จากหน้า 13', '<div class="mes"><table><tbody><tr><td>1</td><td>ดูสถานะด้วย sdr elist</td></tr><tr><td>2</td><td>save SEL ลงไฟล์ ตั้งชื่อตาม serial</td></tr><tr><td>3</td><td>อ่าน SEL จับคู่ Asserted กับ Deasserted</td></tr><tr><td>4</td><td>เจอ ns ให้ดูว่าอุปกรณ์เสียบอยู่ไหม</td></tr></tbody></table></div>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); hp(api, []); psu2(api, 'in'); cord(api, false); fanSpd = [1, 1, 1, 1];
      L = {s: Math.floor(Math.random() * SCN.length), saved: false, savedBefore: false, peekSel: false, cleared: false, looked: false, used: [], verdict: -1, busy: false};
      api.q('#x13led1').setAttribute('class', 'x13-led');
      tSet(api, [{t: '# เคสใหม่: รันทดสอบ 10:00 ถึง 11:00 (ตัวอย่าง)', c: 'p'}, {t: '$ ', c: 'p'}]);
      labCard(api); api.side(labSide(api));
      M.poll = true;
      for (const t of ['10:00', '10:20', '10:40', '11:00']) { api.chip(30, 250, 'กำลังทดสอบ ' + t); await spin(api, 900); }
      M.poll = false; frame(api, 0);
      api.chip(30, 250, 'ทดสอบจบ ลองถาม BMC ด้วยคำสั่งในการ์ด');
    }
  }
});
}
