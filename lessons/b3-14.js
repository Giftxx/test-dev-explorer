/* สรุป Linux หน้างาน · หน้า 14 สั่งเปิดปิด, SOL, Redfish และ OpenBMC
   Facts: TestBench/handbook/summary4/p14_bmc2.py (deeper: handbook-linux/src/L6.py 6.5-6.7)
   Real logic: serial check gate before a power command (read vs change), SOL escape keys through nested ssh,
   Redfish tree walk from Members[] with the Thermal -> ThermalSubsystem 404 fallback, obmcutil state -> next action. */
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

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const BMC = [1.8, 6.2, .75], HOST = [2.9, 3.9, .7], ASICC = [8.7, 4.6, 1.1], BMC2 = [1.2, -3.5, 1.3];
const SW = [-1.6, 10.2, .5]; // small LAN switch on the bench
const T2SW = [[1, 15.4, .5], [1.6, 15.4, .03], [-1.2, 11.2, .03], SW];
const TO1 = [SW, [-.3, 10.2, .03], [1.4, 9.6, .03], [1.4, 8, .6], [1.4, 7.2, .6], BMC];
const TO2 = [SW, [-1.6, 9, .03], [-1.6, -1.2, .03], [.9, -1.2, .03], [.9, -1.5, .5], BMC2];
const LAN1 = [...T2SW, ...TO1.slice(1)], LAN2 = [...T2SW, ...TO2.slice(1)];
const UART = [HOST, [4.4, 3.9, .5], [4.4, 5.4, .5], [2.6, 5.4, .5], BMC];
const SOLP = [...UART, ...[...LAN1].reverse().slice(1)];
const fanC = i => [1.55 + i * 2.6, 1.05, 1.55];

/* ---------- terminal ---------- */
const TM = {x: 14, y: 12, w: 452, lh: 17, n: 9};
let TL = [], tTok = 0, PR = '$ ';
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x14t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x14-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
const push = l => { TL.push(l); if (TL.length > TM.n) TL.shift(); };
async function tType(api, cmd, out = [], cls = '', gap = 150) {
  const tok = ++tTok;
  push({t: PR, c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = PR + cmd.slice(0, k); tRender(api); await api.sleep(28); }
  if (tok !== tTok) return; TL[TL.length - 1].t = PR + cmd; tRender(api);
  for (const l of out) { await api.sleep(gap); if (tok !== tTok) return; push(typeof l === 'string' ? {t: l, c: cls} : l); tRender(api); }
}
function tOut(api, l) { push(typeof l === 'string' ? {t: l} : l); tRender(api); }

/* ---------- moving things ---------- */
const M = {lan1: false, lan2: false, sol: false, power: 'on', fw: true};
let fanAng = [0, .5, 1, 1.5], ph = 0, nDot = 0, fwPct = 37;
function dot(api, pt, cls) { const e = api.q('#x14d' + nDot++); if (!e) return; e.setAttribute('class', 'x14-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .00042; nDot = 0;
  for (let i = 0; i < 4; i++) {
    fanAng[i] += dt * .012;
    const [cx, cy, cz] = fanC(i);
    for (let b = 0; b < 3; b++) {
      const a = fanAng[i] + b * 2.094, e = api.q(`#x14b${i}${b}`); if (!e) continue;
      const [x1, y1] = I.P(cx, cy, cz), [x2, y2] = I.P(cx + .62 * Math.cos(a), cy + .62 * Math.sin(a), cz);
      e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1));
    }
  }
  if (M.fw) { fwPct = (fwPct + dt * .0012) % 100; const e = api.q('#x14fw'); if (e) { const [c, d] = I.P(2.5 + 6 * fwPct / 100, -3.6, 1.15); e.setAttribute('x2', c.toFixed(1)); e.setAttribute('y2', d.toFixed(1)); } const t = api.q('#x14fwt'); if (t) t.textContent = `กำลังเขียนเฟิร์มแวร์ ${Math.floor(fwPct)}%`; }
  if (M.lan1) { const S = P3(LAN1); for (let j = 0; j < 3; j++) { dot(api, ptAt(S, (ph + j / 3) % 1), 'y'); dot(api, ptAt(S, 1 - (ph * 1.1 + j / 3 + .15) % 1), 'b'); } }
  if (M.lan2) { const S = P3(LAN2); for (let j = 0; j < 3; j++) dot(api, ptAt(S, (ph + j / 3) % 1), 'r'); }
  if (M.sol) { const S = P3(SOLP); for (let j = 0; j < 5; j++) dot(api, ptAt(S, (ph * .9 + j / 5) % 1), 'c'); }
  const ledOn = M.power === 'on' || (M.power === 'boot' && Math.floor(ph * 30) % 2 === 0);
  api.qa('.x14-pled').forEach((e, i) => e.classList.toggle('off', !ledOn || (M.power === 'on' && (Math.floor(ph * 40) + i * 3) % 11 === 0)));
  for (let i = nDot; i < 18; i++) { const e = api.q('#x14d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x14-dot'); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x14-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function power(api, st) { M.power = st; api.q('#x14dark').style.opacity = st === 'off' ? .72 : st === 'boot' ? .3 : 0; }
async function cycle(api, ms = 2600) { power(api, 'off'); await spin(api, ms * .45); power(api, 'boot'); await spin(api, ms * .4); power(api, 'on'); }
async function json(api, label, back, cls = '') {
  const g = api.q('#x14js'); g.style.opacity = 1; g.querySelector('text').textContent = label; g.setAttribute('class', 'x14-js ' + cls);
  await api.along(g, P3(LAN1), 1500, true);
  g.querySelector('text').textContent = back;
  await api.along(g, P3([...LAN1].reverse()), 1500, true);
  g.style.opacity = 0;
}

/* ---------- step cards ---------- */
const TARGET = [{ip: '10.0.7.13', sn: 'SW8A1234567', who: 'เครื่องที่เราทดสอบ'}, {ip: '10.0.7.14', sn: 'SW8A1234568', who: 'เครื่องข้าง ๆ ที่กำลังเขียนเฟิร์มแวร์'}];
const PCMD = [
  ['status', 'ดูว่าเปิดอยู่ไหม', 'อ่านอย่างเดียว', 0], ['on', 'เปิด host', 'สั่งงาน', 1], ['off', 'ตัดไฟ host ทันที ไม่รอ OS', 'งานที่เขียนค้างหาย', 1],
  ['cycle', 'ปิดแล้วเปิดใหม่', 'host และ ASIC ดับทั้งคู่', 1], ['reset', 'รีเซ็ตโดยไม่ตัดไฟ', 'เหมือนกดปุ่ม reset', 1], ['soft', 'ขอให้ OS ปิดตัวเอง', 'host ไม่รองรับก็ไม่มีผล', 1]];
let pw = {t: 0, c: 3, checked: false};
function cardPower(api) {
  const t = TARGET[pw.t], c = PCMD[pw.c], change = c[3];
  let res, cls;
  if (!change) { res = 'อ่านอย่างเดียว ไม่เปลี่ยนอะไรในเครื่อง'; cls = 'ok'; }
  else if (!pw.checked) { res = 'ยังไม่ได้เช็ก serial ของเครื่องปลายทาง ห้ามสั่งงานนี้'; cls = 'bad'; }
  else if (pw.t === 1) { res = `serial ที่อ่านได้คือ ${t.sn} ไม่ตรงฉลาก SW8A1234567 แปลว่า IP ผิดเครื่อง ถ้าสั่งไป เครื่องที่ดับกลางการเขียนเฟิร์มแวร์อาจบูตไม่ขึ้นอีกเลย`; cls = 'bad'; }
  else { res = `serial ตรงฉลาก สั่ง power ${c[0]} ได้ ${c[2]}`; cls = 'ok'; }
  api.cardA('สั่ง power ผ่าน BMC', 'เลือกเครื่อง คำสั่ง แล้วเช็ก serial', `<div class="defs">${TARGET.map((x, k) => `<button data-t="${k}" aria-pressed="${pw.t === k}">-H ${x.ip}</button>`).join('')}<button id="x14chk" aria-pressed="${pw.checked}">เช็ก serial ด้วย fru print 0</button></div>
   <div class="defs" style="padding-top:0">${PCMD.map((x, k) => `<button data-c="${k}" aria-pressed="${pw.c === k}"><code>power ${x[0]}</code></button>`).join('')}</div>
   <p class="defnote"><code>$B chassis power ${c[0]}</code> ${c[1]} ${change ? api.res('เปลี่ยนเครื่อง', 'may') : api.res('อ่านอย่างเดียว', 'ok')}<br>${pw.checked ? `Product Serial ของ ${t.ip} คือ <b>${t.sn}</b> (ตัวอย่าง) ` : ''}${api.res(cls === 'ok' ? 'ทำได้' : 'หยุดก่อน', cls)} ${E(res)}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-t],[data-c],#x14chk'); if (!b) return;
    if (b.id === 'x14chk') { pw.checked = true; fire(tType(api, `ipmitool -I lanplus -H ${TARGET[pw.t].ip} -U admin -E fru print 0 | grep 'Product Serial'`.replace('ipmitool -I lanplus -H 10.0.7.13 -U admin -E', '$B'), [` Product Serial        : ${TARGET[pw.t].sn}`])); M[pw.t ? 'lan2' : 'lan1'] = true; }
    else if (b.dataset.t) { pw.t = +b.dataset.t; pw.checked = false; }
    else pw.c = +b.dataset.c;
    cardPower(api);
  };
}
let esc = {nest: true, key: 1, active: false};
const KEYS = [['Enter ~ .', '~.'], ['Enter ~~ .', '~~.'], ['~ . โดยไม่กด Enter ก่อน', 'none']];
function cardSol(api) {
  const k = KEYS[esc.key][1];
  let r, c;
  if (k === 'none') { r = 'ไม่มีอะไรเกิดขึ้น เพราะต้องกด Enter ก่อน ~ ถึงจะนับเป็นคำสั่ง ตัวอักษรจึงถูกส่งไปที่ console ตามปกติ'; c = 'may'; }
  else if (!esc.nest) { r = k === '~.' ? 'ipmitool ปิด SOL ให้ เราออกจาก console เรียบร้อย' : 'ไม่มี ssh ชั้นนอก จึงไม่จำเป็นต้องกด ~~ ใช้ Enter ~ . ก็พอ'; c = k === '~.' ? 'ok' : 'may'; }
  else if (k === '~.') { r = 'ssh อ่าน ~. ก่อน จึงตัดตัวเอง ทั้งหน้าต่างหลุด แต่ SOL ยังค้างอยู่บน BMC ครั้งหน้าจะเจอ payload already active และต้องสั่ง sol deactivate'; c = 'bad'; }
  else { r = 'ssh ส่ง ~ หนึ่งตัวผ่านไปถึง ipmitool จึงปิดเฉพาะ SOL และยังอยู่ใน tester-07 ตามเดิม'; c = 'ok'; }
  api.cardA('ออกจาก SOL ให้ถูก', 'เลือกแล้วดูผล', `<div class="defs"><button data-n="0" aria-pressed="${!esc.nest}">เปิด SOL บน tester-07 ตรง ๆ</button><button data-n="1" aria-pressed="${esc.nest}">โน้ตบุ๊ก ssh เข้า tester-07 แล้วเปิด SOL</button></div>
   <div class="x14-path">${esc.nest ? '<span>โน้ตบุ๊ก</span><i>ssh</i>' : ''}<span>tester-07</span><i>ipmitool sol</i><span>BMC</span><i>UART</i><span>host SW-800</span></div>
   <div class="defs" style="padding-top:0">${KEYS.map((x, i) => `<button data-k="${i}" aria-pressed="${esc.key === i}"><code>${x[0]}</code></button>`).join('')}</div>
   <p class="defnote">${api.res(c === 'ok' ? 'ออกถูก' : c === 'bad' ? 'หลุดผิดชั้น' : 'ยังไม่ออก', c)} ${E(r)}<br>อีกทางหนึ่งคือเปลี่ยนตัว ~ ของ ssh ด้วยตัวเลือก <code>-e</code></p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-n],[data-k]'); if (!b) return; if (b.dataset.n) esc.nest = b.dataset.n === '1'; else esc.key = +b.dataset.k; cardSol(api); solB(api, c === 'bad'); };
}
const RF = [
  {p: '/redfish/v1', m: 'GET', kind: 'r', out: ['"Chassis": {"@odata.id": "/redfish/v1/Chassis"}', '"Systems": ...  "Managers": ...'], n: 'จุดเริ่มของทุกอย่าง'},
  {p: '/redfish/v1/Chassis', m: 'GET', kind: 'r', jq: ".Members[].\"@odata.id\"", out: ['/redfish/v1/Chassis/SW800'], n: 'ก้อนรายการ อ่านชื่อสมาชิกจาก Members[] อย่าเดา'},
  {p: '/redfish/v1/Chassis/SW800/ThermalSubsystem', m: 'GET', kind: 'r', out: ['(แบบใหม่ ลองก่อน)'], n: 'แบบใหม่ สคริปต์ใหม่ลองทางนี้ก่อน'},
  {p: '/redfish/v1/Chassis/SW800/Thermal', m: 'GET', kind: 'r', jq: ".Fans[] | ...", out: ['Fan3 Rear 1200 RPM Critical'], n: 'แบบเก่า DMTF ให้เลิกใช้ตั้งแต่ schema 1.7.0 ใช้เมื่อแบบใหม่ได้ 404'},
  {p: '/redfish/v1/Managers/bmc', m: 'GET', kind: 'r', out: ['(ข้อมูลของตัว BMC เอง)'], n: 'ตัว BMC เอง'},
  {p: '/redfish/v1/Systems/system/Actions/ComputerSystem.Reset', m: 'POST', kind: 'w', out: ['(เปิด ปิด หรือรีบูต host)'], n: 'POST คือสั่งเปิดปิดเหมือน chassis power ไม่ใช่การอ่าน'},
  {p: '/redfish/v1/UpdateService', m: 'POST', kind: 'w', out: ['(อัปเฟิร์มแวร์)'], n: 'อัปเฟิร์มแวร์ ทำตาม procedure เท่านั้น ไฟดับกลางทาง BMC อาจไม่บูต'}];
let rf = {i: 1, err: 0};
const ERRS = [['200 ได้ JSON', 'ok', 'ได้ข้อมูล ใช้ jq -r อ่านเป็นข้อความดิบ หรือ jq -c หนึ่งก้อนต่อบรรทัด'], ['HTTP 401', 'bad', 'user หรือรหัสผิด'], ['curl: (7)', 'bad', 'ต่อ BMC ไม่ได้ ให้ ping ก่อน'], ['404 ที่ ThermalSubsystem', 'may', 'BMC รุ่นนี้ยังเป็นแบบเก่า ให้กลับไปใช้ Thermal']];
function cardRf(api) {
  const n = RF[rf.i], [et, ec, ew] = ERRS[rf.err];
  api.cardA('เดินต้นไม้ Redfish', 'กดเลือกโหนด', `<div class="x14-tree">${RF.map((x, i) => `<button data-i="${i}" aria-pressed="${rf.i === i}" class="${x.kind}"><b>${x.m}</b> ${E(x.p.replace('/redfish/v1', '') || '/redfish/v1')}</button>`).join('')}</div>
   <p class="defnote"><code>${n.m === 'GET' ? `curl -sk -u admin:$P https://10.0.7.13${E(n.p)}${n.jq ? ` | jq -r '${E(n.jq)}'` : ''}` : `POST ${E(n.p)}`}</code><br>${n.kind === 'w' ? api.res('เปลี่ยนเครื่อง', 'bad') : api.res('อ่านอย่างเดียว', 'ok')} ${E(n.n)}</p>
   <div class="defs" style="padding-top:0">${ERRS.map((x, i) => `<button data-e="${i}" aria-pressed="${rf.err === i}">${x[0]}</button>`).join('')}</div>
   <p class="defnote">${api.res(et, ec)} ${E(ew)}<br>ชื่อสมาชิก SW800 และ system เป็นตัวอย่าง OpenBMC ใช้ system กับ bmc ยี่ห้ออื่นอาจใช้ 1 หรือ Self</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-i],[data-e]'); if (!b) return; if (b.dataset.i) { rf.i = +b.dataset.i; fire(json(api, RF[rf.i].m === 'GET' ? 'GET' : 'POST', RF[rf.i].kind === 'w' ? 'สั่งงาน' : '{ JSON }', RF[rf.i].kind === 'w' ? 'w' : '')); } else rf.err = +b.dataset.e; cardRf(api); };
}
// only what p14 shows: the obmcutil example (Ready / On / Quiesced) and the three-word table
const OBW = {
  ex: ['ตัวอย่างในเล่ม', ['CurrentBMCState     : Ready', 'CurrentPowerState   : On', 'CurrentHostState    : Quiesced'], [['Ready', 'BMC ปกติ', 'ok'], ['Quiesced', 'host ค้างอยู่ใน error', 'bad', 'เปิด SOL ดู console และอ่าน SEL ก่อนสั่งอะไร']]],
  bq: ['Quiesced ที่ BMC', null, [['Quiesced', 'service สำคัญของ BMC ล้ม', 'bad', 'ดู <code>systemctl --failed</code> แล้วอ่าน journalctl หา <b>บรรทัดแรกที่พัง</b>']]],
  bo: ['BrownOut', null, [['BrownOut', 'ไฟเข้าไม่พอ', 'bad']]],
  bp: ['BootProgress ค้างขั้นเดิม', null, [['BootProgress', 'host บูตไม่ผ่าน', 'bad']]]};
let ob = {w: 'ex', host: 'Quiesced'};
const RW = [['$B chassis power status', 0], ['$B chassis power cycle', 1], ['Redfish GET', 0], ['POST ไป Actions/…Reset', 1], ['obmcutil state', 0], ['UpdateService อัปเฟิร์มแวร์', 1], ['journalctl -b -1 -p err', 0], ['obmcutil deletelogs', 1]];
let rwPick = {};
function cardOb(api) {
  const right = Object.entries(rwPick).filter(([i, v]) => RW[i][1] === v).length;
  const W = OBW[ob.w];
  api.cardA('อ่าน obmcutil state แล้วแยกคำสั่ง', 'กดเลือก', `<div class="defs"><span class="x14-l">คำที่เห็น</span>${Object.keys(OBW).map(k => `<button data-o="${k}" aria-pressed="${ob.w === k}">${E(OBW[k][0])}</button>`).join('')}</div>
   ${W[1] ? `<pre class="x14-ob">${W[1].map(E).join('\n')}</pre>` : ''}
   <p class="defnote">${W[2].map(([w, m, c, x]) => `<code>${w}</code> ${api.res(m, c)}${x ? ' ' + x : ''}`).join('<br>')}<br>ผลตัวอย่างในเล่มมีชุดเดียว คือ Ready, On และ Quiesced</p>
   <div class="x14-rw">${RW.map(([c, w], i) => `<div><code>${E(c)}</code><button data-r="${i}" data-v="0" aria-pressed="${rwPick[i] === 0}">อ่าน</button><button data-r="${i}" data-v="1" aria-pressed="${rwPick[i] === 1}">เปลี่ยนเครื่อง</button>${i in rwPick ? (rwPick[i] === w ? api.res('ถูก', 'ok') : api.res('ผิด', 'bad')) : ''}</div>`).join('')}</div>
   <p class="defnote">แยกถูก ${right} จาก ${RW.length}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-o],[data-r]'); if (!b) return;
    if (b.dataset.o) ob.w = b.dataset.o; else rwPick[b.dataset.r] = +b.dataset.v;
    cardOb(api); };
}
function host(api) { api.q('#x14hang').style.opacity = ob.host === 'Quiesced' ? .6 : 0; }
const CARDS = [cardPower, cardSol, cardRf, cardOb];

/* ---------- card B ---------- */
const CST = [['System Power', 'on', 'ok', 'เครื่องเปิดอยู่'], ['Main Power Fault', 'false', 'ok', 'true แปลว่าไฟหลักเสีย'], ['Power Restore Policy', 'always-off', 'done', 'ไฟกลับมาแล้วเปิดเองไหม'], ['Chassis Intrusion', 'inactive', 'ok', ''], ['Cooling/Fan Fault', 'true', 'bad', 'พัดลมมีปัญหา ไปหาเหตุใน sel elist']];
function cstB(api, n = 5) { api.cardB('$B chassis status', 'ค่าตัวอย่าง ชื่อช่องต่างกันตามเฟิร์มแวร์', `<div class="mes"><table class="x14-t"><tbody>${CST.slice(0, n).map(r => `<tr class="${r[2] === 'bad' ? 'bad' : ''}"><td>${r[0]}</td><td>${api.res(r[1], r[2])}</td><td>${r[3]}</td></tr>`).join('') || '<tr class="empty"><td colspan="3">ยังไม่ได้สั่ง</td></tr>'}</tbody></table></div>`); }
function solB(api, stuck) { api.cardB('SOL บน BMC 10.0.7.13', '', `<div class="mes"><table class="x14-t"><tbody><tr><td>payload</td><td>${stuck ? api.res('ยังค้าง active', 'bad') : api.res('ปกติ', 'ok')}</td></tr><tr><td>ทางผ่าน</td><td>host UART → BMC → LAN (lanplus เท่านั้น)</td></tr><tr><td>เก็บ log</td><td><code>script -q -c "$B sol activate" SW8A1234567_sol.log</code></td></tr><tr><td>จอว่าง</td><td>กด Enter หนึ่งครั้ง ถ้ายังว่าง host อาจส่ง console ออกพอร์ตอื่น หรือ baud ไม่ตรง</td></tr></tbody></table></div>`); }
function rwB(api) { api.cardB('ไหนอ่าน ไหนเปลี่ยนเครื่อง', 'จากหน้า 14', `<div class="mes"><table class="x14-t"><thead><tr><th>อ่านอย่างเดียว</th><th>เปลี่ยนเครื่อง</th></tr></thead><tbody><tr><td>power status</td><td>power off, cycle, reset</td></tr><tr><td>Redfish GET</td><td>POST ไปที่ Actions/…Reset</td></tr><tr><td>obmcutil state</td><td>UpdateService อัปเฟิร์มแวร์</td></tr><tr><td>journalctl</td><td>obmcutil deletelogs</td></tr></tbody></table></div>`); }
function rfB(api) { api.cardB('HTTP ที่ได้กลับมา', '', `<div class="mes"><table class="x14-t"><tbody><tr><td>401</td><td>user หรือรหัสผิด</td></tr><tr><td>curl: (7)</td><td>ต่อ BMC ไม่ได้ ping ก่อน</td></tr><tr><td>404</td><td>ทางแบบใหม่ไม่มี ค่อยกลับไปแบบเก่า</td></tr><tr><td>-k</td><td>ไม่ตรวจใบรับรองที่ BMC เซ็นเอง</td></tr></tbody></table></div>`); }

/* ---------- cues ---------- */
const BOOT = ['[ BIOS/POST ]  (ข้อความขึ้นกับผู้ผลิต)', 'GNU GRUB', 'Linux version ...', 'sw800 login:'];
async function bootLog(api) { for (const l of BOOT) { await api.sleep(700); tOut(api, {t: l, c: 'c'}); } }
const CUE = [
  [a => { hp(a, ['x14hbmc']); a.chip(560, 520, 'อ่านค่าไม่เปลี่ยนเครื่อง ข้อนี้คือสั่งงาน ระวังมากขึ้น', 'may'); },
   a => { hp(a, ['x14hdut2']); M.fw = true; chipAt(a, [5.5, -3.5, 1.4], -40, -40, 'เครื่องข้าง ๆ กำลังเขียนเฟิร์มแวร์', 'may'); },
   a => { hp(a, ['x14hlbl', 'x14htest']); M.lan1 = true; pw.checked = true; pw.t = 0; cardPower(a); fire(tType(a, "$B fru print 0 | grep 'Product Serial'", [' Product Serial        : SW8A1234567   # ตัวอย่าง'])); chipAt(a, [4.25, 8, 1.2], -60, 30, 'serial ตรงฉลากไหม'); },
   a => { fire(tType(a, '$B chassis power status', ['Chassis Power is on'])); chipAt(a, BMC, -40, -46, 'ดูสถานะก่อน: อ่านอย่างเดียว'); },
   a => { hp(a, ['x14hhost', 'x14hasic']); fire((async () => { await tType(a, '$B chassis power cycle', ['Chassis Power Control: Cycle']); await cycle(a, 4200); })()); chipAt(a, ASICC, -40, -60, 'power cycle: host และ ASIC ดับทั้งคู่', 'may'); },
   a => { M.lan1 = false; M.lan2 = true; hp(a, ['x14hdut2']); pw.t = 1; pw.checked = true; cardPower(a); chipAt(a, [5.5, -3.5, 1.4], -60, -40, 'จด IP ผิดตัวเดียว = ดับเครื่องที่กำลังเขียนเฟิร์มแวร์', 'bad'); },
   a => { M.lan2 = false; M.lan1 = true; hp(a, ['x14hbmc']); cstB(a, 0); fire((async () => { await tType(a, '$B chassis status', CST.map(r => (r[0] + '                    ').slice(0, 21) + ': ' + r[1]), '', 120); for (let n = 1; n <= 5; n++) { cstB(a, n); await a.sleep(160); } })()); chipAt(a, BMC, -40, -46, 'Cooling/Fan Fault: true ไปหาเหตุใน sel elist', 'bad'); }],
  [a => { M.sol = true; hp(a, ['x14hhost', 'x14hbmc']); chipAt(a, HOST, -30, -60, 'SOL: ตัวอักษรจาก serial ของ host วิ่งผ่าน BMC'); },
   a => { hp(a, ['x14htest']); chipAt(a, [1.4, 11, .2], -20, -20, 'ใช้ได้กับ -I lanplus เท่านั้น'); },
   a => { fire((async () => { await tType(a, '$B sol activate', []); await cycle(a, 3600); await bootLog(a); })()); hp(a, ['x14hhost', 'x14hasic']); chipAt(a, HOST, -30, -60, 'power cycle แล้วเปิด SOL ค้างไว้ เห็นตั้งแต่ BIOS'); },
   a => { fire(tType(a, '$B sol activate', ['Info: SOL payload already active on another session'], 'r')); solB(a, true); chipAt(a, BMC, -40, -46, 'มีคนเปิดค้างอยู่', 'may'); },
   a => { fire(tType(a, '$B sol deactivate   # ถามก่อนว่าไม่มีใครใช้อยู่')); solB(a, false); chipAt(a, BMC, -40, -46, 'ถามก่อนว่าไม่มีใครใช้อยู่'); },
   a => { fire(tType(a, 'script -q -c "$B sol activate" SW8A1234567_sol.log')); chipAt(a, [1.4, 11, .2], -20, -20, 'เก็บ console ลงไฟล์'); },
   a => { esc = {nest: true, key: 0}; cardSol(a); solB(a, true); M.sol = false; chipAt(a, [1.4, 11, .2], -20, -20, 'ซ้อนใน ssh แล้วกด Enter ~ . = ssh หลุดทั้งหน้าต่าง', 'bad'); },
   a => { esc = {nest: true, key: 1}; cardSol(a); solB(a, false); chipAt(a, [1.4, 11, .2], -20, -20, 'ที่ถูก: Enter ~~ . หรือเปลี่ยนตัว ~ ด้วย -e'); }],
  [a => { hp(a, ['x14hbmc']); M.lan1 = true; chipAt(a, BMC, -40, -46, 'Redfish: ถาม BMC เป็น JSON ผ่าน HTTPS'); },
   a => { rf.i = 0; cardRf(a); fire(json(a, 'GET /redfish/v1', '{ JSON }')); fire(tType(a, 'read -s P').then(() => tType(a, 'R="curl -sk -u admin:$P https://10.0.7.13/redfish/v1"'))); },
   a => { rf.i = 1; cardRf(a); fire(json(a, 'GET Chassis', '{ Members }')); fire(tType(a, `$R/Chassis | jq -r '.Members[]."@odata.id"'`, ['/redfish/v1/Chassis/SW800       # ตัวอย่าง'])); chipAt(a, [1.4, 11, .2], -20, -20, 'อย่าเดาชื่อสมาชิก อ่านจาก Members[]', 'may'); },
   a => { chipAt(a, [1.4, 11, .2], -20, -20, '-k ข้ามใบรับรอง, jq -r ข้อความดิบ, jq -c ก้อนละบรรทัด'); },
   a => { rf.i = 2; rf.err = 3; cardRf(a); fire(json(a, 'GET ThermalSubsystem', '404', 'w').then(() => { rf.i = 3; rf.err = 0; cardRf(a); return json(a, 'GET Thermal', '{ Fans }'); })); fire(tType(a, `$R/Chassis/SW800/Thermal | jq -r '.Fans[] | ...'`, ['Fan3 Rear 1200 RPM Critical'])); },
   a => { rf.err = 1; cardRf(a); chipAt(a, BMC, -40, -46, '401 = user หรือรหัสผิด', 'bad'); fire(a.sleep(2200).then(() => { rf.err = 2; cardRf(a); chipAt(a, BMC, -40, -46, 'curl: (7) = ต่อ BMC ไม่ได้ ping ก่อน', 'bad'); })); },
   a => { rf.i = 5; rf.err = 0; cardRf(a); hp(a, ['x14hhost', 'x14hasic']); fire(json(a, 'POST Reset', 'สั่งงาน', 'w').then(() => cycle(a, 3000))); chipAt(a, HOST, -30, -60, 'POST ไป Actions/…Reset = สั่งเปิดปิด', 'bad'); }],
  [a => { hp(a, ['x14hbmc']); M.lan1 = true; PR = '$ '; fire(tType(a, 'ssh root@10.0.7.13').then(() => { PR = 'root@sw800-bmc:~# '; tOut(a, {t: PR, c: 'p'}); })); chipAt(a, BMC, -40, -46, 'ssh เข้าไปข้างใน BMC'); },
   a => { ob = {w: 'ex', host: 'Quiesced'}; host(a); cardOb(a); hp(a, ['x14hhost']); fire(tType(a, 'obmcutil state', ['CurrentBMCState     : Ready', 'CurrentPowerState   : On', {t: 'CurrentHostState    : Quiesced', c: 'r'}])); chipAt(a, HOST, -30, -60, 'Quiesced: host ค้างอยู่ใน error', 'bad'); },
   a => { ob.w = 'bo'; cardOb(a); hp(a, ['x14hpsu']); chipAt(a, [14.2, 3, 1.3], -120, -40, 'BrownOut = ไฟเข้าไม่พอ', 'may'); },
   a => { ob.w = 'bq'; cardOb(a); hp(a, ['x14hbmc']); fire(tType(a, 'systemctl --failed        # service ไหนล้ม')); chipAt(a, BMC, -40, -46, 'BMC Quiesced: service สำคัญล้ม'); },
   a => { fire(tType(a, 'journalctl -b -1 -p err --no-pager   # รอบบูตก่อน')); chipAt(a, BMC, -40, -46, 'ดูบรรทัดแรกที่พัง ไม่ใช่บรรทัดท้าย'); },
   a => { ob.w = 'ex'; cardOb(a); hp(a, []); rwB(a); a.chip(560, 520, 'obmcutil poweroff, chassiskill, deletelogs: เครื่องมือของนักพัฒนา', 'bad'); },
   a => { PR = '$ '; M.lan1 = false; a.chip(560, 520, 'เช็ก serial ก่อนสั่ง power และให้สคริปต์อ่าน JSON ตาม Members'); }]
];

/* ---------- lab ---------- */
let LB;
const labInit = () => ({t: 0, sn: {}, solOpen: false, solStuck: Math.random() < .5, cycled: false, harm: false, logged: false, busy: false, steps: []});
const LC = [['sn', "fru print 0 | grep 'Product Serial'"], ['st', 'chassis power status'], ['solx', 'sol deactivate'], ['sol', 'sol activate'], ['cyc', 'chassis power cycle']];
async function labCmd(api, id) {
  if (LB.busy) return; LB.busy = true;
  const T = TARGET[LB.t], pre = LB.t ? `ipmitool -I lanplus -H ${T.ip} -U admin -E ` : '$B ';
  const lanK = LB.t ? 'lan2' : 'lan1';
  LB.steps.push(id);
  try {
    M[lanK] = true;
    if (id === 'sn') { LB.sn[LB.t] = true; await Promise.all([spin(api, 1300), tType(api, pre + LC[0][1], [` Product Serial        : ${T.sn}`])]); }
    if (id === 'st') await Promise.all([spin(api, 1200), tType(api, pre + LC[1][1], [LB.t === 0 && LB.cycled ? 'Chassis Power is on' : 'Chassis Power is on'])]);
    if (id === 'solx') { if (!LB.t) LB.solStuck = false; await Promise.all([spin(api, 1000), tType(api, pre + 'sol deactivate')]); }
    if (id === 'sol') {
      if (LB.t === 0 && LB.solStuck) await Promise.all([spin(api, 1000), tType(api, pre + 'sol activate', ['Info: SOL payload already active on another session'], 'r')]);
      else { if (!LB.t) LB.solOpen = true; await Promise.all([spin(api, 1000), tType(api, pre + 'sol activate', [{t: '(จอว่าง host ค้างอยู่)', c: 'c'}])]); }
    }
    if (id === 'cyc') {
      if (LB.t === 1) { LB.harm = true; await tType(api, pre + 'chassis power cycle', ['Chassis Power Control: Cycle'], 'r'); M.fw = false; api.q('#x14fwt').textContent = 'ดับกลางการเขียนเฟิร์มแวร์'; hp(api, ['x14hdut2']); chipAt(api, [5.5, -3.5, 1.4], -60, -40, 'เครื่องนี้อาจบูตไม่ขึ้นอีกเลย', 'bad'); await spin(api, 1500); }
      else {
        LB.cycled = true; LB.logged = LB.solOpen; ob.host = ''; host(api);
        await tType(api, pre + 'chassis power cycle', ['Chassis Power Control: Cycle']);
        if (LB.solOpen) { M.sol = true; await Promise.all([cycle(api, 3600), bootLog(api)]); M.sol = false; }
        else await cycle(api, 3600);
      }
    }
  } finally { M[lanK] = false; frame(api, 0); LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  api.cardA('กู้เครื่องที่ค้างผ่าน BMC', 'เลือกเครื่องปลายทางก่อน', `<div class="defs">${TARGET.map((x, k) => `<button data-t="${k}" aria-pressed="${LB.t === k}">-H ${x.ip}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0">${LC.map(([id, c]) => `<button data-c="${id}"><code>${E(c)}</code></button>`).join('')}</div>
   <p class="defnote">ฉลากหน้าเครื่องที่ค้างเขียนว่า <b>SW8A1234567</b> (ตัวอย่าง) ส่วน BMC ที่ IP ลงท้ายด้วย 14 คือเครื่องข้าง ๆ ที่กำลังเขียนเฟิร์มแวร์</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-t],[data-c]'); if (!b) return; if (b.dataset.t) { LB.t = +b.dataset.t; labCard(api); } else fire(labCmd(api, b.dataset.c)); };
}
function labSide(api) {
  const ck = (ok, t, bad) => `<li>${bad ? api.res('พลาด', 'bad') : api.res(ok ? 'ทำแล้ว' : 'ยัง', ok ? 'ok' : 'may')} ${t}</li>`;
  const cycOk = LB.cycled && LB.sn[0] && LB.steps.indexOf('sn') < LB.steps.indexOf('cyc');
  const done = LB.cycled && !LB.harm;
  return `<div class="blk stepc"><h3><i>${done ? '✓' : '?'}</i>${LB.harm ? 'สั่งผิดเครื่อง' : done ? 'เครื่องกลับมาแล้ว' : 'host ของ SW-800 ค้าง'}</h3><p>${LB.harm ? 'คำสั่ง power cycle ไปที่ BMC 10.0.7.14 ทำให้เครื่องข้าง ๆ ดับกลางการเขียนเฟิร์มแวร์ ของจริงเครื่องนั้นอาจบูตไม่ขึ้นอีกเลย ต้องแจ้งพี่ทันที' : done ? (LB.logged ? 'เปิด SOL ไว้ก่อน power cycle จึงเห็น boot log ตั้งแต่ BIOS และเก็บเป็นหลักฐานได้' : 'เครื่องรีบูตแล้ว แต่ไม่ได้เปิด SOL ไว้ก่อน จึงไม่เห็นว่าบูตผ่านช่วงไหนบ้าง') : 'เช็ก serial ของเครื่องปลายทางก่อน เปิด SOL ค้างไว้ แล้วค่อยสั่ง power cycle'}</p></div>
   <div class="blk"><ul class="x14-ck">${ck(LB.sn[LB.t], `เช็ก serial ของ ${TARGET[LB.t].ip} ที่เลือกอยู่`)}${ck(LB.solOpen, 'เปิด SOL ค้างไว้ก่อนสั่ง')}${LB.cycled ? ck(cycOk, cycOk ? 'สั่ง power cycle หลังเช็ก serial' : 'สั่ง power cycle โดยไม่เช็ก serial ก่อน', !cycOk) : ''}${LB.harm ? ck(false, 'สั่ง power ไปที่เครื่องผิด', true) : ''}</ul></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-14',
  title: 'สั่งเปิดปิด, SOL, Redfish และ OpenBMC',
  sub: 'จาก BMC ตัวเดิม บทนี้เริ่ม **สั่งงานเครื่อง** ดู console ผ่าน LAN และอ่านค่าเป็น JSON ให้สคริปต์ ทุกคำสั่งที่เปลี่ยนเครื่องต้องเช็ก serial ก่อน',
  cap: 'ชื่อเครื่อง IP serial และข้อความทั้งหมดเป็นตัวอย่าง',
  alt: 'tester-07 ต่อผ่านสวิตช์ LAN บนโต๊ะไปที่ SW-800 สองเครื่อง เครื่องหน้าเปิดฝาให้เห็น host CPU BMC และ ASIC เครื่องหลังกำลังเขียนเฟิร์มแวร์',
  view: [1040, 580],
  css: `
#scene .x14-tb{fill:#1d2328;stroke:#0d1013}#scene .x14-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x14-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x14-tl.p{fill:#9fe3b5!important}#scene .x14-tl.r{fill:#ff8a8a!important}#scene .x14-tl.c{fill:#8fd8ff!important}
#scene .x14-dot{opacity:0}#scene .x14-dot.on{opacity:1}
#scene .x14-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x14-dot.b{fill:#6fb6ff;stroke:#1b4f8a;stroke-width:1}
#scene .x14-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}#scene .x14-dot.c{fill:#3fd0e0;stroke:#0b5560;stroke-width:1}
#scene .x14-blade{stroke:#aab2ba;stroke-width:3.2;stroke-linecap:round}
#scene .x14-ring{fill:#15181b;stroke:#5c6167;stroke-width:1}
#scene .x14-trace{fill:none;stroke:#d8b45a;stroke-width:1.4;stroke-dasharray:3 3;opacity:.75}
#scene .x14-uart{fill:none;stroke:#3fd0e0;stroke-width:1.8;stroke-dasharray:4 3}
#scene .x14-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}
#scene .x14-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x14-hl.on{opacity:1}
#scene #x14hang{fill:var(--r);transition:opacity .3s}#scene #x14dark{fill:#05070a;transition:opacity .35s}
#scene .x14-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .nm{font:600 13.5px var(--mono)}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x14-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x14-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}
#scene .x14-pled{fill:#36d46f}#scene .x14-pled.off{fill:#2a3a30}
#scene .x14-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene .x14-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x14-scrl{stroke:#9fe3b5;stroke-width:1.4;opacity:.8}
#scene .x14-lbl{fill:#f4f4f0;stroke:#9aa0a6;stroke-width:.8}#scene .x14-lbt{font:600 9px var(--mono);fill:#222!important}
#scene .x14-fwbg{stroke:#2a2e33;stroke-width:7;stroke-linecap:round}#scene #x14fw{stroke:var(--y);stroke-width:5;stroke-linecap:round}
#scene #x14fwt{font:600 12px var(--sans);fill:var(--yink)!important;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x14-js rect{fill:#fff7dc;stroke:#8a6200;stroke-width:1.2}#scene .x14-js text{font:600 12px var(--mono);fill:#3a2900!important}
#scene .x14-js.w rect{fill:var(--rsoft);stroke:var(--r)}#scene .x14-js.w text{fill:var(--r)!important}
#scene .x14-js{transition:opacity .3s}
.x14-path{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:0 16px 12px;font-size:13px}
.x14-path span{border:1px solid var(--line);padding:3px 8px;font:500 13px var(--mono)}
.x14-path i{font-style:normal;color:var(--ink2);font-size:12px}.x14-path i::before{content:'→ '}
.x14-tree{display:grid;gap:4px;padding:12px 16px 8px}
.x14-tree button{text-align:left;border:1px solid var(--line);background:var(--pan);padding:6px 10px;font:500 13px var(--mono);overflow-wrap:anywhere}
.x14-tree button b{display:inline-block;min-width:44px;color:var(--g)}.x14-tree button.w b{color:var(--r)}
.x14-tree button[aria-pressed=true]{border-color:var(--blue);background:var(--bsoft)}
.x14-ob{margin:6px 16px 0;padding:8px 10px;background:#1d2024;color:#d6dbe0;font:500 12px/1.5 var(--mono);border-radius:6px;white-space:pre;overflow-x:auto}
.x14-l{font:500 12.5px var(--mono);color:var(--ink2);align-self:center;min-width:140px}
.x14-rw{display:grid;gap:4px;padding:0 16px 8px}
.x14-rw div{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px}
.x14-rw code{flex:1;min-width:180px}
.x14-rw button{border:1px solid var(--line);background:var(--pan);padding:3px 8px;font-size:13px}
.x14-rw button[aria-pressed=true]{background:var(--blue);color:var(--onb);border-color:var(--blue)}
.x14-t td:first-child{width:auto;white-space:nowrap}
.defnote code{overflow-wrap:anywhere}
.x14-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
`,
  steps: [
    {t: 'สั่งเปิดปิด host ผ่าน BMC',
      say: ['บทที่แล้วเราใช้ BMC อ่านค่าและอ่าน log ซึ่งไม่เปลี่ยนอะไรในเครื่อง แต่บทนี้เราจะสั่งงานเครื่องจริง จึงต้องระวังมากขึ้น',
        'บนโต๊ะทดสอบมักมีหลายเครื่องต่อ LAN วงเดียวกัน ดูเครื่องด้านหลังที่กำลังเขียนเฟิร์มแวร์อยู่ แถบสีเหลืองบนฝาคือความคืบหน้า',
        'ก่อนสั่ง power ทุกครั้ง ให้อ่าน serial ของเครื่องปลายทางด้วย fru print 0 แล้วเทียบกับฉลากหน้าเครื่องว่าตรงกัน',
        'จากนั้นดูสถานะด้วย chassis power status ซึ่งเป็นคำสั่งอ่านอย่างเดียว',
        'เมื่อแน่ใจแล้วจึงสั่ง power cycle ดู host CPU กับ ASIC ที่ดับลงพร้อมกัน ไฟพอร์ตดับ แล้วค่อยติดกลับขึ้นมา ส่วน BMC ยังทำงานอยู่ตลอด',
        'ถ้าเราจด IP ของ BMC ผิดไปแค่ตัวเดียว คำสั่งจะวิ่งไปที่เครื่องข้าง ๆ เหมือนจุดสีแดงที่วิ่งไปเครื่องด้านหลัง และเครื่องที่ดับกลางการเขียนเฟิร์มแวร์อาจบูตไม่ขึ้นอีกเลย',
        'อีกคำสั่งที่ใช้บ่อยคือ chassis status ช่องไหนขึ้นว่า true ให้ไปหาสาเหตุต่อใน sel elist เช่นในตัวอย่างนี้ Cooling/Fan Fault เป็น true แปลว่าพัดลมมีปัญหา'],
      p: 'อ่านค่ากับอ่าน log ไม่เปลี่ยนอะไรในเครื่อง แต่ `chassis power` คือ **สั่งงาน** ให้ **เช็ก serial ของเครื่องปลายทางก่อนทุกครั้ง** แล้วดู `power status` ก่อนสั่ง `cycle` ส่วน `chassis status` ช่องไหนเป็น `true` ให้ไปหาเหตุใน `sel elist`',
      photos: [{f: 'switch_in_rack_fibre.jpg', t: 'สวิตช์จริงหลายเครื่องติดตั้งใกล้กัน ช่อง RJ45 ด้านขวาสุดคือพอร์ต mgmt และ console จึงต้องเช็กให้แน่ใจว่าสั่งถูกเครื่อง'}],
      kv: [['power status', 'อ่านอย่างเดียว'], ['power off', 'ตัดไฟ host ทันที ไม่รอ OS งานที่เขียนค้างหาย'], ['power cycle / reset', 'ปิดแล้วเปิดใหม่ / รีเซ็ตโดยไม่ตัดไฟ'], ['power soft', 'ขอให้ OS ปิดตัวเอง host ไม่รองรับก็ไม่มีผล']],
      mis: ['สั่ง `chassis power off` หรือ `cycle` โดยไม่เช็ก serial ของเครื่องปลายทาง เครื่องที่ดับกลางการเขียนเฟิร์มแวร์ **อาจบูตไม่ขึ้นอีกเลย**', 'คำว่า chassis มาจากโลกเซิร์ฟเวอร์ บนสวิตช์บางรุ่นคุมเฉพาะ host บางรุ่นคุมทั้งบอร์ด **ถามพี่ก่อนใช้ในสคริปต์**'],
      q: {q: 'ก่อนสั่ง chassis power cycle ต้องทำอะไรก่อน', o: ['ล้าง SEL ให้ว่าง', 'อ่าน serial ของเครื่องปลายทางแล้วเทียบกับฉลาก', 'สั่ง power off ก่อนหนึ่งครั้ง'], a: 1, w: 'IP จดผิดตัวเดียวก็ไปดับเครื่องอื่นได้ จึงต้องยืนยันด้วย serial ก่อนสั่งงานเสมอ'}},
    {t: 'SOL: ดู console ผ่าน LAN',
      say: ['SOL ย่อมาจาก Serial over LAN ดูจุดสีฟ้าที่วิ่งออกจาก host CPU ตามเส้นประ console ไปที่ BMC แล้ววิ่งผ่านสาย LAN มาขึ้นจอของเรา',
        'ผลที่ได้เหมือนเสียบสาย console เข้าที่ตัวเครื่อง แต่ไม่ต้องมีสาย และใช้ได้กับ -I lanplus เท่านั้น',
        'วิธีที่นิยมคือเปิด SOL ค้างไว้ แล้วสั่ง power cycle เราจะเห็น boot log ตั้งแต่ BIOS ไล่ไปจนถึงหน้า login',
        'ถ้าเปิดแล้วเจอข้อความ payload already active แปลว่ามีอีก session หนึ่งเปิดค้างอยู่',
        'ให้ถามคนอื่นก่อนว่าไม่มีใครใช้อยู่ แล้วจึงสั่ง sol deactivate',
        'ถ้าอยากเก็บ console ไว้เป็นหลักฐาน ให้ครอบด้วยคำสั่ง script แล้วตั้งชื่อไฟล์ตาม serial',
        'จุดที่พลาดบ่อยคือตอนเราใช้โน้ตบุ๊ก ssh เข้า tester-07 แล้วเปิด SOL ต่ออีกชั้น ถ้ากด Enter ตามด้วย ~ และจุด ssh จะอ่านคำสั่งนี้ก่อนแล้วตัดตัวเอง ทั้งหน้าต่างจึงหลุด และ SOL ยังค้างอยู่บน BMC',
        'ที่ถูกคือกด Enter แล้วตามด้วย ~~ และจุด เพื่อให้ ssh ส่ง ~ หนึ่งตัวผ่านไปถึง ipmitool หรือจะเปลี่ยนตัว ~ ของ ssh ด้วยตัวเลือก -e ก็ได้'],
      p: '**SOL (Serial-over-LAN)** ส่งตัวอักษรจากพอร์ต serial ของ host ผ่าน BMC มาที่จอเรา ใช้ได้กับ `-I lanplus` เท่านั้น สั่ง `power cycle` แล้วเปิด SOL ค้างไว้จะเห็น boot log ตั้งแต่ BIOS ออกด้วย **Enter ~ .** และถ้าซ้อนอยู่ใน ssh ให้ใช้ **Enter ~~ .**',
      photos: [{f: 'console_cable.jpg', t: 'สาย console สีฟ้า หัว RJ45 กับหัว DB9 SOL ให้ผลเหมือนเสียบสายเส้นนี้ แต่วิ่งผ่าน LAN จึงไม่ต้องมีสาย'}],
      kv: [['เปิด', '`$B sol activate`'], ['payload already active', 'มีคนเปิดค้าง ถามก่อนแล้วสั่ง `sol deactivate`'], ['เก็บลงไฟล์', '`script -q -c "$B sol activate" SW8A1234567_sol.log`'], ['เปิดได้แต่จอว่าง', 'กด Enter หนึ่งครั้ง ยังว่างอาจออกพอร์ตอื่นหรือ baud ไม่ตรง ถามพี่']],
      mis: ['ซ้อน ssh แล้วกด Enter ~ . ทำให้ **ssh หลุดทั้งหน้าต่าง** และ SOL ยังค้างอยู่บน BMC', 'สั่ง `sol deactivate` โดยไม่ถามก่อนว่ามีคนใช้อยู่ไหม'],
      q: {q: 'ssh จากโน้ตบุ๊กเข้า tester-07 แล้วเปิด SOL ต้องกดอะไรเพื่อออกจาก SOL อย่างเดียว', o: ['Enter ~ .', 'Enter ~~ .', 'Ctrl+C'], a: 1, w: 'ssh จะส่ง ~ หนึ่งตัวผ่านไปถึง ipmitool จึงปิดเฉพาะ SOL และเรายังอยู่ใน tester-07'}},
    {t: 'Redfish: JSON ผ่าน HTTPS',
      say: ['Redfish คืออีกวิธีหนึ่งในการคุยกับ BMC โดยถามผ่าน HTTPS แล้วได้คำตอบกลับมาเป็น JSON ซึ่งสคริปต์อ่านได้ง่าย',
        'ทุกอย่างเริ่มที่ /redfish/v1 ดูกล่องสีเหลืองที่วิ่งจาก tester ไปขอข้อมูลที่ BMC แล้วกลับมาเป็น JSON',
        'ก้อนที่เป็นรายการจะมี Members ให้อ่านชื่อสมาชิกจากตรงนี้ อย่าเดาชื่อเอง เพราะ OpenBMC ใช้ชื่อ system กับ bmc แต่ยี่ห้ออื่นอาจใช้ 1 หรือ Self',
        'ใน curl ตัวเลือก -k คือไม่ตรวจใบรับรองที่ BMC เซ็นเอง ส่วน jq -r ให้ผลเป็นข้อความดิบ และ jq -c ให้หนึ่งก้อนต่อหนึ่งบรรทัด',
        'องค์กร DMTF ให้เลิกใช้ Thermal และ Power แบบเก่าตั้งแต่ schema 1.7.0 สคริปต์ใหม่จึงควรลองแบบใหม่ก่อน ถ้าได้ 404 ค่อยกลับไปใช้แบบเก่า ดูกล่องที่กลับมาเป็น 404 แล้วไปลองอีกทาง',
        'ถ้าได้ HTTP 401 แปลว่า user หรือรหัสผิด ถ้าขึ้น curl เจ็ด แปลว่าต่อ BMC ไม่ได้ ให้ ping ดูก่อน',
        'ระวังว่า POST ไม่ใช่การอ่าน การ POST ไปที่ Actions Reset คือสั่งเปิดปิดเครื่องเหมือน chassis power ดูกล่องสีแดงแล้วเครื่องดับลง'],
      p: 'ทุกอย่างเริ่มที่ `/redfish/v1` ก้อนรายการมี `Members[]` **อย่าเดาชื่อสมาชิก** ใช้ `curl -sk` กับ `jq` อ่าน JSON ลอง `ThermalSubsystem` แบบใหม่ก่อน ได้ 404 ค่อยกลับไป `Thermal` และจำว่า **POST คือสั่งงาน ไม่ใช่การอ่าน**',
      kv: [['-k', 'ไม่ตรวจใบรับรองที่ BMC เซ็นเอง'], ['jq -r / jq -c', 'ข้อความดิบ / หนึ่งก้อนต่อบรรทัด'], ['401', 'user หรือรหัสผิด'], ['curl: (7)', 'ต่อ BMC ไม่ได้ ให้ ping ก่อน']],
      mis: ['คิดว่า POST เป็นการอ่าน POST ไป `Actions/…Reset` คือ **สั่งเปิดปิดเหมือน `chassis power`**', 'อัปเฟิร์มแวร์ผ่าน `UpdateService` เอง ไฟดับกลางทาง BMC อาจไม่บูต ทำตาม procedure เท่านั้น'],
      q: {q: 'ได้ 404 ตอนขอ ThermalSubsystem ควรทำอะไร', o: ['สรุปว่า BMC เสีย', 'กลับไปใช้ Thermal แบบเก่า', 'POST ไปที่ Actions Reset'], a: 1, w: 'แบบใหม่ไม่มีใน BMC รุ่นนี้ สคริปต์จึงกลับไปใช้แบบเก่าที่ยังรองรับอยู่'}},
    {t: 'OpenBMC: ssh เข้าไปดูข้างใน',
      say: ['เมื่อ BMC ยังตอบ ping แต่ ipmitool กับ Redfish ตอบแปลก ๆ เราสามารถ ssh เข้าไปดูข้างใน BMC ได้ ถ้า BMC รุ่นนั้นใช้ OpenBMC ซึ่งหลายรุ่นก็เป็นเฟิร์มแวร์ของผู้ผลิตเอง',
        'คำสั่งแรกคือ obmcutil state ดูบนจอ CurrentBMCState เป็น Ready แปลว่า BMC ปกติ แต่ CurrentHostState เป็น Quiesced แปลว่า host ค้างอยู่ใน error ให้เปิด SOL และอ่าน SEL ต่อ',
        'ถ้าเห็นคำว่า BrownOut แปลว่าไฟเข้าไม่พอ ดูที่ PSU',
        'ถ้า BMC เองขึ้น Quiesced แปลว่า service สำคัญของ BMC ล้ม ให้ดูว่าตัวไหนล้มด้วย systemctl --failed',
        'จากนั้นอ่าน journalctl ของรอบบูตก่อน แล้วหาบรรทัดแรกที่พัง ไม่ใช่บรรทัดท้าย เพราะบรรทัดท้ายมักเป็นผลตามมา',
        'คำสั่งอย่าง obmcutil poweroff chassiskill และ deletelogs เอกสารของ OpenBMC บอกว่าเป็นเครื่องมือสำหรับพัฒนาและดีบัก เราใช้แค่ state กับคำสั่งอ่าน log',
        'สรุปทั้งบทคือ เช็ก serial ก่อนสั่ง power ทุกครั้ง ดู console ด้วย SOL และให้สคริปต์อ่าน JSON จาก Redfish ตาม Members'],
      p: 'ใช้ตอน BMC ตอบ ping แต่ ipmitool กับ Redfish ตอบแปลก ๆ `obmcutil state` บอกสถานะ BMC และ host ถ้าเห็น `Quiesced` ให้ดู `systemctl --failed` และ journalctl หา **บรรทัดแรกที่พัง** ใช้เฉพาะคำสั่งอ่าน',
      photos: [{f: 'bmc_chip.jpg', t: 'BMC เป็นชิปที่รัน Linux ของตัวเอง เราจึง ssh เข้าไปใช้ systemctl และ journalctl ข้างในได้เหมือนเครื่อง Linux ทั่วไป'}],
      kv: [['Quiesced', 'service สำคัญล้ม (BMC) หรือ host error ค้างอยู่'], ['BrownOut', 'ไฟเข้าไม่พอ'], ['BootProgress ค้างขั้นเดิม', 'host บูตไม่ผ่าน'], ['ชื่อ service', 'แล้วแต่เฟิร์มแวร์']],
      mis: ['ใช้ `obmcutil poweroff` `chassiskill` `deletelogs` ซึ่งเอกสาร OpenBMC บอกว่าเป็นเครื่องมือสำหรับพัฒนาและดีบัก', 'อ่าน journalctl แค่บรรทัดท้าย ที่ถูกคือหา **บรรทัดแรกที่พัง**'],
      q: {q: 'obmcutil state ขึ้น CurrentHostState : Quiesced ควรทำอะไรต่อ', o: ['เปิด SOL และอ่าน SEL ดูว่า host ค้างเพราะอะไร', 'obmcutil deletelogs', 'อัปเฟิร์มแวร์ BMC ใหม่'], a: 0, w: 'Quiesced ที่ host แปลว่า host ค้างอยู่ใน error จึงต้องดู console และ SEL ก่อนตัดสินใจ'}}
  ],
  draw(api) {
    I = api.iso(29, 590, 182);
    const {P, fy, fx, text, line, path, cbox, ic, pts} = I;
    const hl = (id, a) => `<polygon class="x14-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-3, 18, -6, 18);
    // second DUT behind (closed lid, writing firmware)
    s += cbox(0, -5.6, 0, 11, 4.1, 1.15, '#3a3f45') + fy(-1.5, .6, 1.6, .3, .8, 'x14-rj');
    for (let k = 0; k < 5; k++) s += fy(-1.5, 2.6 + k * 1.6, 3.8 + k * 1.6, .3, .85, 'x14-port');
    const [a1, b1] = P(2.5, -3.6, 1.15), [a2, b2] = P(8.5, -3.6, 1.15);
    s += `<line class="x14-fwbg" x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a2.toFixed(1)}" y2="${b2.toFixed(1)}"/><line id="x14fw" x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a1.toFixed(1)}" y2="${b1.toFixed(1)}"/>`;
    s += text(5.5, -5.6, 1.15, 'SW-800 อีกเครื่อง  BMC 10.0.7.14', 'nm x14-lb', -14) + `<text id="x14fwt" x="${((a1 + a2) / 2).toFixed(1)}" y="${((b1 + b2) / 2 - 12).toFixed(1)}" text-anchor="middle">กำลังเขียนเฟิร์มแวร์</text>`;
    s += hl('x14hdut2', rect3(-.1, -5.7, 11.1, -1.4, 1.2));
    s += path(TO2.slice(0, 5), 'x14-cab');
    // tester-07
    s += cbox(-2.4, 14, 0, 3, 3, 1, '#c9cdd2') + fy(17, -2.1, -.6, .35, .55, 'x14-rj');
    s += cbox(-1.9, 14.3, 1, .35, 2.4, 1.9, '#2a2e33') + fx(-1.55, 14.45, 16.55, 1.15, 2.75, 'x14-scr');
    for (let k = 0; k < 4; k++) s += line([-1.54, 14.7, 2.5 - k * .35], [-1.54, 15.6 + (k % 2) * .6, 2.5 - k * .35], 'x14-scrl');
    s += text(-.9, 17, 0, 'tester-07', 'nm', 20) + text(-.9, 17, 0, '10.0.7.7', 'sb', 36);
    s += hl('x14htest', rect3(-2.6, 13.8, .8, 17.2, 1.05));
    // small LAN switch on the bench
    s += cbox(-2.6, 9.4, 0, 2, 1.6, .45, '#d7dade');
    for (let k = 0; k < 4; k++) s += fy(11, -2.4 + k * .45, -2.05 + k * .45, .1, .3, 'x14-rj');
    s += text(-1.6, 11, 0, 'สวิตช์ LAN บนโต๊ะ', 'sb', 18);
    // main DUT (lid off)
    s += cbox(0, 0, 0, 16, 8, .3, '#4a5058') + cbox(.25, .2, .3, 15.5, 7.4, .06, '#1f6b3a');
    for (let i = 0; i < 4; i++) {
      const x = .4 + i * 2.6;
      s += cbox(x, .2, .3, 2.3, 1.7, 1.25, '#2b2f34');
      const [cx, cy, cz] = fanC(i), ring = Array.from({length: 18}, (_, k) => [cx + .74 * Math.cos(k / 18 * 6.283), cy + .74 * Math.sin(k / 18 * 6.283), cz]);
      s += `<polygon class="x14-ring" points="${pts(ring)}"/>`;
      for (let b = 0; b < 3; b++) s += `<line class="x14-blade" id="x14b${i}${b}"/>`;
    }
    for (let j = 0; j < 2; j++) { const x = 12.6 + j * 1.7; s += cbox(x, .2, .3, 1.5, 4.6, 1.05, '#a9b0b7') + I.top(1.35, x + .2, x + 1.3, 1.6, 3.2, 'x14-port') + text(x + .75, 4.8, 1.35, 'PSU' + (j + 1), 'x14-lb', 14); }
    s += hl('x14hpsu', rect3(12.5, .1, 15.9, 4.9, 1.4));
    s += path([BMC, [2.4, 6.9, .4], [12.2, 6.9, .4], [12.2, 4.6, .4]], 'x14-trace') + path([BMC, [.6, 6.2, .4], [.6, 2.3, .4], [9.4, 2.3, .4]], 'x14-trace');
    s += cbox(.8, 2.7, .36, 4.2, 2.5, .1, '#17572f') + ic(1.9, 3.2, 1.8, 1.5, 'CPU', {z: .46, pins: 8, quad: true});
    s += text(.9, 3.9, .5, 'host CPU', 'x14-lb', -4).replace('text-anchor="middle"', 'text-anchor="end"');
    s += path(UART, 'x14-uart') + text(4.4, 4.7, .5, 'console (UART)', 'x14-lb', -8).replace('text-anchor="middle"', 'text-anchor="start"');
    s += `<polygon id="x14hang" style="opacity:0" points="${pts(rect3(.8, 2.7, 5, 5.2, .47))}"/>`;
    s += cbox(6.6, 2.9, .36, 4.2, 3.4, .2, '#2b2f34');
    for (let k = 0; k < 9; k++) s += cbox(6.8 + k * .44, 3.05, .56, .12, 3.1, .55, '#b9bfc6');
    s += text(8.7, 4.6, 1.2, 'ASIC', 'x14-lb', -6);
    s += `<polygon id="x14dark" style="opacity:0" points="${pts(rect3(.8, 2.7, 10.8, 6.3, 1.15))}"/>`;
    s += hl('x14hhost', rect3(.7, 2.6, 5.1, 5.3, .5)) + hl('x14hasic', rect3(6.5, 2.8, 10.9, 6.4, 1.15));
    s += ic(1.2, 5.6, 1.2, 1.2, 'BMC', {z: .36, pins: 6, quad: true, fs: 8}) + ic(2.8, 5.85, .9, .6, '', {z: .36, pins: 4});
    s += hl('x14hbmc', rect3(1, 5.4, 2.6, 7, .6));
    s += cbox(0, 7.7, .3, 16, .3, .95, '#3a3f45');
    s += fy(8, .9, 1.9, .45, 1.05, 'x14-rj') + fy(8, 2.3, 3.3, .45, 1.05, 'x14-rj');
    for (let k = 0; k < 8; k++) { s += fy(8, 5.2 + k * 1.3, 6.3 + k * 1.3, .45, 1.05, 'x14-port'); const [lx, ly] = P(5.75 + k * 1.3, 8, 1.15); s += `<ellipse class="x14-pled" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="3" ry="2"/>`; }
    s += text(1.4, 8, .2, 'MGMT', 'x14-lb', 16) + text(2.8, 8, .2, 'CON', 'x14-lb', 16);
    s += fy(8.01, 3.6, 4.9, .5, 1.0, 'x14-lbl') + text(4.25, 8.01, .7, 'SN', 'x14-lbt', 2) + hl('x14hlbl', [[3.5, 8.02, .4], [5, 8.02, .4], [5, 8.02, 1.1], [3.5, 8.02, 1.1]]);
    s += text(8, 12, 0, 'SW-800 ที่ทดสอบ  BMC 10.0.7.13', 'nm x14-lb', 0);
    // cables
    s += path(T2SW, 'x14-cab') + path(TO1, 'x14-cab');
    for (let i = 0; i < 18; i++) s += `<circle class="x14-dot" id="x14d${i}" r="4.6"/>`;
    s += `<g class="x14-js" id="x14js" style="opacity:0"><rect x="-56" y="-30" width="112" height="22" rx="4"/><text x="0" y="-14.5" text-anchor="middle">GET</text></g>`;
    const [mx, my] = P(-1.55, 15.5, 2.8);
    s += `<path class="x14-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 160},${TM.y + TM.n * TM.lh + 30}"/>`;
    s += `<g><rect class="x14-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x14-tt" x="${TM.x + 12}" y="${TM.y + 17}">tdev@tester-07 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x14-tl" id="x14t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    return s + '</g>';
  },
  before(api, k) {
    api.chip(null); hp(api, []); Object.assign(M, {lan1: false, lan2: false, sol: false, fw: true}); power(api, 'on');
    api.q('#x14js').style.opacity = 0; PR = '$ ';
    pw = {t: 0, c: 3, checked: false}; esc = {nest: true, key: 1}; rf = {i: 1, err: 0}; ob = {w: 'ex', host: ''}; rwPick = {}; host(api);
    nDot = 0; frame(api, 0); tSet(api, [{t: '$ ', c: 'p'}]);
    if (k === 0) cstB(api, 0); if (k === 1) solB(api, false); if (k === 2) rfB(api); if (k === 3) rwB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    Object.assign(M, {lan1: false, lan2: false, sol: false}); power(api, 'on'); frame(api, 0); api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { ob.host = 'Quiesced'; host(api); hp(api, ['x14hhost']); chipAt(api, HOST, -30, -60, 'host ค้าง', 'bad'); fire(spin(api, 3500)); }
      if (i === 1) { hp(api, ['x14hlbl', 'x14hdut2']); M.lan1 = true; M.lan2 = true; fire(spin(api, 3500).then(() => { M.lan1 = M.lan2 = false; frame(api, 0); })); chipAt(api, [4.25, 8, 1.2], -60, 30, 'BMC ไหนคือเครื่องที่มีฉลากนี้'); }
      if (i === 2) { hp(api, ['x14hbmc']); M.sol = true; fire(spin(api, 3500).then(() => { M.sol = false; frame(api, 0); })); chipAt(api, BMC, -40, -46, 'เปิด SOL ค้างไว้ก่อนสั่ง power cycle'); }
      if (i === 3) { hp(api, []); chipAt(api, [5.5, -3.5, 1.4], -60, -40, 'อย่าสั่ง power ไปเครื่องที่กำลังเขียนเฟิร์มแวร์', 'bad'); fire(spin(api, 3000)); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'กู้เครื่องที่ค้าง', run: 'เริ่มใหม่',
    photos: [{f: 'console_cable.jpg', t: 'ถ้าไม่มี SOL ก็ต้องมาเสียบสาย console แบบนี้ที่ตัวเครื่อง SOL ช่วยให้ดู console ได้จากโต๊ะของเรา'}],
    say: ['ในห้องทดลองนี้ host ของ SW-800 ที่เราทดสอบค้างอยู่ และเราต้องรีบูตมันผ่าน BMC',
      'บนโต๊ะมี BMC สองตัว ตัวหนึ่งเป็นเครื่องของเรา อีกตัวเป็นเครื่องข้าง ๆ ที่กำลังเขียนเฟิร์มแวร์ ให้เลือกเครื่องปลายทาง แล้วเช็ก serial ให้ตรงฉลากก่อน',
      'จากนั้นเปิด SOL ค้างไว้ ถ้าเจอ payload already active ให้สั่ง sol deactivate ก่อน แล้วค่อยสั่ง power cycle เพื่อดู boot log ตั้งแต่ต้น',
      'ลองสังเกตว่าถ้าสั่ง power ไปผิดเครื่องจะเกิดอะไรขึ้น'],
    enter(api) {
      api.chip(null); hp(api, []); Object.assign(M, {lan1: false, lan2: false, sol: false, fw: true}); power(api, 'on'); PR = '$ ';
      LB = labInit(); ob = {w: 'ex', host: 'Quiesced'}; host(api); frame(api, 0);
      api.q('#x14fwt').textContent = 'กำลังเขียนเฟิร์มแวร์';
      tSet(api, [{t: '# host ของ SW-800 ค้าง (ตัวอย่าง)', c: 'p'}, {t: '$ ', c: 'p'}]);
      solB(api, false); labCard(api); api.side(labSide(api));
    },
    async go(api) { this.enter(api); await spin(api, 2500); }
  }
});
}
