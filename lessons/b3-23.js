/* สรุป Linux หน้างาน · หน้า 23 ไล่ของเสีย เคส 4–6 และลำดับไล่ทั่วไป
   Facts: TestBench/handbook/summary4/p23_case2.py (deeper: handbook-linux/src/L10.py 10.4-10.7: fail lines, outputs, repair notes)
   Same bench as b3-22: tester-07, SW-800 with the lid off, flat terminal, six-stage evidence panel, flat close-up.
   Real computation: picocom message -> cause and fix; fixed ttyUSB0 vs by-id after a cable move; ps etime -> hours,
   STAT -> can it be killed; disk freed only after the holder stops; four-source serial compare -> which source is wrong
   and what to do; 30-minute ask rule; vague vs checkable repair-note lines. Lab: random case 4-6, learner picks the next command. */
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

/* ---------- layout (iso units): switch x 0..16, y 0 rear .. 8 front; tester-07 in front on the left ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const K = 26, OX = 610, OY = 252;
const USB = {'1-2': -5.85, '1-3': -5.15, '1-4': -4.45};
const FTDI = u => [[USB[u], 13.4, .62], [USB[u], 14, .05], [-2, 14, .05], [1.5, 10.5, .05], [2.8, 9, .05], [2.8, 8, .6]];
const LAN_IN = [[-3.1, 11, .5], [-1, 11, .03], [1.4, 9.6, .03], [1.4, 8, .6], [1.4, 7.2, .6], [1.75, 6.4, .75]];
const SCP = [[-3.1, 11, .5], [-1, 11, .03], [-1, 7, .03], [-1, 4, .03]];
const TLV = [[2.5, 4.4, .5], [4.8, 4.4, .45], [5.6, 3.6, .5]];
const FRUP = [[1.75, 6.4, .75], [2.4, 6.9, .4], [4.3, 6.9, .4], [4.6, 6.2, .55]];
const fanC = i => [1.55 + i * 2.6, 1.05, 1.55];

/* ---------- flat terminal ---------- */
const TM = {x: 14, y: 12, w: 566, lh: 17, n: 12};
let TL = [], tTok = 0;
const cut = s => s.length > 72 ? s.slice(0, 71) + '…' : s;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x23t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? cut(l.t) : ''; e.setAttribute('class', 'x23-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
function tPush(api, l) { TL.push(typeof l === 'string' ? {t: l} : l); while (TL.length > TM.n) TL.shift(); tRender(api); }
async function tType(api, pr, cmd, out = [], cls = '') {
  const tok = ++tTok;
  tPush(api, {t: pr + ' ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; tPush(api, typeof l === 'string' ? {t: l, c: cls} : l); }
}
const SW = 'sw800$', TS = 'tester-07$';

/* ---------- six stages + evidence panel ---------- */
const STG = ['1 อาการ', '2 สามคำสั่ง', '3 สิ่งที่เห็น', '4 บีบวง', '5 สาเหตุ', '6 ใบซ่อม'];
const EVB = {x: 598, y: 12, w: 430, h: 196};
function stage(api, k) { STG.forEach((_, i) => { const g = api.q('#x23st' + i); if (g) g.setAttribute('class', 'x23-stg ' + (i < k ? 'done' : i === k ? 'on' : '')); }); }
const EV = {mode: 'none', moved: false, byid: false, used: 100, file: true, procs: 2, held: false, src: ['SW8A1234567', 'SW8A1234567', 'SW8A1234576', 'SW8A1234567'], nsrc: 4, flow: -1};
const FLOW = ['FAIL หรือ ERROR', 'อ่านบรรทัด FAIL', 'tester หรือ DUT', 'เก็บหลักฐานก่อน', 'สามคำสั่งแรก', 'เทียบกับของดี', 'สลับทีละอย่าง', 'แก้หนึ่งอย่าง ทดซ้ำ', 'เขียนใบซ่อม'];
const SRCN = ['ฉลาก (สแกน)', 'MES', 'TlvInfo EEPROM', 'BMC FRU'];
function evRender(api) {
  const g = api.q('#x23ev'); if (!g) return;
  const X = EVB.x, Y = EVB.y; let s = '';
  const box = (x, y, w, h, t1, t2, cls) => `<rect class="x23-eb ${cls || ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/><text class="x23-et" x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle">${t1}</text>${t2 ? `<text class="x23-es" x="${x + w / 2}" y="${y + h / 2 + 14}" text-anchor="middle">${t2}</text>` : ''}`;
  if (EV.mode === 'tty') {
    s += `<text class="x23-et" x="${X + 12}" y="${Y + 62}">${EV.moved ? 'หลังมีคนย้ายสาย' : 'ก่อนย้ายสาย'}</text>`;
    s += box(X + 12, Y + 72, 110, 40, EV.moved ? 'USB 1-4' : 'USB 1-2', 'ช่องที่เสียบ') + `<line class="x23-ar" x1="${X + 126}" y1="${Y + 92}" x2="${X + 160}" y2="${Y + 92}"/>`;
    s += box(X + 164, Y + 72, 130, 40, EV.moved ? '/dev/ttyUSB2' : '/dev/ttyUSB0', 'เลขเปลี่ยนได้', EV.moved ? 'bad' : '');
    s += box(X + 304, Y + 72, 114, 40, 'สถานีเปิด', '/dev/ttyUSB0', EV.moved ? 'bad' : 'ok');
    s += `<rect class="x23-eb ${EV.byid ? 'ok' : ''}" x="${X + 12}" y="${Y + 124}" width="406" height="58" rx="5"/><text class="x23-et ${EV.byid ? 'g' : ''}" x="${X + 22}" y="${Y + 146}">/dev/serial/by-id/usb-FTDI_FT232R_..._A10K1234</text><text class="x23-es" x="${X + 22}" y="${Y + 166}">ชื่อผูกกับซีเรียลในสาย จึงคงเดิม ตอนนี้ชี้ไป ${EV.moved ? 'ttyUSB2' : 'ttyUSB0'}</text>`;
  } else if (EV.mode === 'disk') {
    const used = EV.used;
    s += `<text class="x23-et" x="${X + 12}" y="${Y + 62}">ดิสก์ / ของ tester-07 (233G)</text><text class="x23-et ${used >= 100 ? 'r' : 'g'}" x="${X + EVB.w - 12}" y="${Y + 62}" text-anchor="end">Use ${used}%</text>`;
    s += `<rect class="x23-eb" x="${X + 12}" y="${Y + 70}" width="406" height="26" rx="3"/><rect id="x23dbar" class="x23-dfill ${used >= 100 ? 'full' : ''}" x="${X + 13}" y="${Y + 71}" width="${(404 * used / 100).toFixed(1)}" height="24" rx="2"/>`;
    if (EV.file) s += `<rect class="x23-dfile" x="${X + 13}" y="${Y + 71}" width="${(404 * 171 / 233).toFixed(1)}" height="24" rx="2" style="opacity:${used >= 100 ? .9 : 0}"/><text class="x23-es w" x="${X + 22}" y="${Y + 88}">soak_SW8A1234520.log 171G${EV.held ? ' (ลบชื่อแล้ว)' : ''}</text>`;
    const pr = [['PID 4120', 'python3 run_soak.py', '1-18:22:07'], ['PID 4187', 'picocom /dev/ttyUSB0', '1-18:21:55']];
    pr.slice(0, EV.procs).forEach((p, i) => { const x = X + 12 + i * 206; s += `<rect class="x23-eb bad" x="${x}" y="${Y + 108}" width="198" height="46" rx="5"/><text class="x23-et r" x="${x + 10}" y="${Y + 126}">${p[0]}  etime ${p[2]}</text><text class="x23-es" x="${x + 10}" y="${Y + 144}">${p[1]}</text>`; });
    if (EV.procs) s += `<text class="x23-es r" x="${X + 12}" y="${Y + 176}">${EV.held ? 'process ยังเปิดไฟล์ค้าง พื้นที่จึงยังไม่คืน (ดูด้วย lsof +L1)' : 'ตัวลูก picocom ยังถือ ttyUSB0 สถานีจึง lock พอร์ตไม่ได้'}</text>`;
    else s += `<text class="x23-es" x="${X + 12}" y="${Y + 134}">ไม่มี process ค้าง และ ttyUSB0 ว่างแล้ว</text>`;
  } else if (EV.mode === 'src') {
    s += `<text class="x23-et" x="${X + 12}" y="${Y + 62}">เทียบสี่แหล่ง (ตัวอย่าง)</text>`;
    const ref = EV.src[0];
    for (let i = 0; i < 4; i++) {
      const x = X + 12 + i * 103, on = i < EV.nsrc, bad = on && EV.src[i] !== ref && i !== 0 || (on && i === 0 && EV.src.filter((v, j) => j && v !== ref).length >= 2);
      s += `<rect class="x23-eb ${on ? (bad ? 'bad' : 'ok') : ''}" x="${x}" y="${Y + 72}" width="96" height="62" rx="5"/><text class="x23-es" x="${x + 48}" y="${Y + 92}" text-anchor="middle">${SRCN[i]}</text><text class="x23-et ${bad ? 'r' : ''}" x="${x + 48}" y="${Y + 116}" text-anchor="middle">${on ? 'SN …' + EV.src[i].slice(-3) : ''}</text>`;
    }
    const odd = [0, 1, 2, 3].filter(i => EV.src.filter(v => v === EV.src[i]).length === 1);
    if (EV.nsrc >= 4) s += `<text class="x23-et ${odd.length === 1 ? 'r' : 'g'}" x="${X + 12}" y="${Y + 160}">${odd.length === 1 ? `สามแหล่งตรงกัน ผิดที่ ${SRCN[odd[0]]} ที่เดียว` : odd.length ? 'มีหลายแหล่งไม่ตรง หยุดแล้วแจ้งพี่' : 'ตรงกันครบสี่แหล่ง'}</text><text class="x23-es" x="${X + 12}" y="${Y + 180}">MES เป็นต้นฉบับ เครื่องต้องตรงกับ MES</text>`;
  } else if (EV.mode === 'flow') {
    FLOW.forEach((t, i) => { const c = i % 3, r = Math.floor(i / 3), x = X + 10 + c * 140, y = Y + 50 + r * 48; s += `<rect class="x23-eb ${i === EV.flow ? 'on' : i < EV.flow ? 'ok' : ''}" id="x23fl${i}" x="${x}" y="${y}" width="132" height="40" rx="5"/><text class="x23-es" x="${x + 8}" y="${y + 15}">${i + 1}</text><text class="x23-fl" x="${x + 66}" y="${y + 27}" text-anchor="middle">${t}</text>`; });
  } else s += `<text class="x23-es" x="${X + EVB.w / 2}" y="${Y + 128}" text-anchor="middle">หลักฐานจะขึ้นตรงนี้เมื่อพิมพ์คำสั่ง</text>`;
  g.innerHTML = s;
}
const setEv = (api, o) => { Object.assign(EV, o); evRender(api); };

/* ---------- close-up (flat, bottom left) ---------- */
const IN = {x: 14, y: 426, w: 372, h: 176};
let INM = 'none';
const T = {usb: 0, sort: 0};       // usb: FTDI plug from 1-2 (0) to 1-4 (1); sort: case chips into their boxes
function inRender(api, mode) {
  INM = mode; const g = api.q('#x23in'); if (!g) return;
  const X = IN.x, Y = IN.y; let s = `<rect class="x23-inb" x="${X}" y="${Y}" width="${IN.w}" height="${IN.h}" rx="6"/>`;
  const title = t => `<text class="x23-et" x="${X + 12}" y="${Y + 20}">${t}</text>`;
  if (mode === 'usb') {
    s += title('ภาพขยาย: ช่อง USB หน้า tester-07');
    s += `<rect style="fill:#c9cdd2;stroke:#8a9096" x="${X + 20}" y="${Y + 34}" width="332" height="70" rx="4"/>`;
    ['1-2', '1-3', '1-4'].forEach((u, i) => { const x = X + 50 + i * 110; s += `<rect style="fill:#1b1d20" x="${x}" y="${Y + 56}" width="60" height="22" rx="2"/><rect style="fill:#2e6fd8" x="${x + 6}" y="${Y + 60}" width="48" height="7"/><text class="x23-es" x="${x + 30}" y="${Y + 98}" text-anchor="middle">USB ${u}</text>`; });
    s += `<g><rect style="fill:#202124" x="${X + 160}" y="${Y + 48}" width="80" height="36" rx="4"/><line class="x23-icab" x1="${X + 200}" y1="${Y + 84}" x2="${X + 200}" y2="${Y + IN.h - 4}"/><text class="x23-es" x="${X + 208}" y="${Y + 164}">CP2102 (ช่อง B)</text></g>`;
    s += `<g id="x23iftdi"><rect style="fill:#111" x="${X + 50}" y="${Y + 46}" width="80" height="40" rx="4"/><text x="${X + 90}" y="${Y + 70}" text-anchor="middle" style="font:700 10px var(--mono);fill:#ddd">FTDI</text><line class="x23-icab" x1="${X + 90}" y1="${Y + 86}" x2="${X + 90}" y2="${Y + IN.h - 4}"/><rect class="x23-tagb" x="${X + 96}" y="${Y + 120}" width="96" height="16" rx="2"/><text class="x23-tag" x="${X + 144}" y="${Y + 132}" text-anchor="middle">A10K1234</text></g>`;
    s += `<text class="x23-et r" id="x23itty" x="${X + 352}" y="${Y + 20}" text-anchor="end">ttyUSB0</text>`;
  } else if (mode === 'disk') {
    s += title('ภาพขยาย: SSD ของ tester-07 และ process ที่ถือไฟล์');
    s += `<rect style="fill:#1f6b3a" x="${X + 20}" y="${Y + 40}" width="230" height="44" rx="3"/><rect style="fill:#c9a23a" x="${X + 20}" y="${Y + 46}" width="10" height="32"/>`;
    for (let i = 0; i < 3; i++) s += `<rect style="fill:#202124" x="${X + 46 + i * 62}" y="${Y + 48}" width="48" height="28" rx="2"/>`;
    s += `<text x="${X + 140}" y="${Y + 100}" text-anchor="middle" class="x23-es">NVMe /dev/nvme0n1</text>`;
    s += `<rect class="x23-eb" x="${X + 266}" y="${Y + 40}" width="90" height="44" rx="4"/><text class="x23-et" x="${X + 311}" y="${Y + 60}" text-anchor="middle">171G</text><text class="x23-es" x="${X + 311}" y="${Y + 76}" text-anchor="middle">ไฟล์ log</text>`;
    s += `<g id="x23ihold"><rect class="x23-eb bad" x="${X + 20}" y="${Y + 116}" width="150" height="40" rx="4"/><text class="x23-et r" x="${X + 95}" y="${Y + 141}" text-anchor="middle">PID 4120</text><line class="x23-hold" x1="${X + 170}" y1="${Y + 136}" x2="${X + 311}" y2="${Y + 86}"/><text class="x23-es r" x="${X + 190}" y="${Y + 150}">ยังเปิดไฟล์อยู่</text></g>`;
  } else if (mode === 'eeprom') {
    s += title('ภาพขยาย: ฉลากหน้าเครื่องกับ EEPROM');
    s += `<rect style="fill:#f4f4f0;stroke:#888" x="${X + 20}" y="${Y + 38}" width="160" height="70" rx="3"/>`;
    for (let i = 0; i < 26; i++) s += `<rect style="fill:#111" x="${X + 30 + i * 5.3}" y="${Y + 46}" width="${i % 3 ? 2 : 3.2}" height="28"/>`;
    s += `<text x="${X + 100}" y="${Y + 94}" text-anchor="middle" style="font:700 13px var(--mono);fill:#111">SW8A12345<tspan id="x23ilab">67</tspan></text>`;
    s += `<rect style="fill:#1f6b3a" x="${X + 200}" y="${Y + 38}" width="156" height="90" rx="3"/><rect style="fill:#202124" x="${X + 238}" y="${Y + 58}" width="80" height="40" rx="2"/>`;
    for (let i = 0; i < 4; i++) s += `<rect style="fill:#c3c7cd" x="${X + 244 + i * 19}" y="${Y + 52}" width="8" height="6"/><rect style="fill:#c3c7cd" x="${X + 244 + i * 19}" y="${Y + 98}" width="8" height="6"/>`;
    s += `<circle cx="${X + 246}" cy="${Y + 66}" r="3" style="fill:#d9d9d9"/><text x="${X + 278}" y="${Y + 82}" text-anchor="middle" style="font:700 10px var(--mono);fill:#e8e8e8">EEPROM</text>`;
    s += `<text x="${X + 278}" y="${Y + 120}" text-anchor="middle" style="font:700 12px var(--mono);fill:#fff">SW8A12345<tspan id="x23iee" style="fill:#ff8a8a">76</tspan></text>`;
    s += `<text class="x23-es" x="${X + 100}" y="${Y + 126}" text-anchor="middle">ฉลาก (สแกนบาร์โค้ด)</text><text class="x23-es" x="${X + 278}" y="${Y + 146}" text-anchor="middle">TlvInfo EEPROM ในเครื่อง</text>`;
    s += `<text class="x23-et r" id="x23ichk" x="${X + 12}" y="${Y + 164}" style="opacity:0">checksum valid แต่ข้อมูลไม่ใช่ของเครื่องนี้</text>`;
  } else if (mode === 'sort') {
    s += title('แยกผลให้ถูก');
    s += `<rect class="x23-eb bad" x="${X + 14}" y="${Y + 34}" width="166" height="128" rx="5"/><text class="x23-et r" x="${X + 97}" y="${Y + 54}" text-anchor="middle">FAIL ของ DUT</text><text class="x23-es" x="${X + 97}" y="${Y + 72}" text-anchor="middle">ของเสียในเครื่อง</text>`;
    s += `<rect class="x23-eb may" x="${X + 192}" y="${Y + 34}" width="166" height="128" rx="5"/><text class="x23-et" x="${X + 275}" y="${Y + 54}" text-anchor="middle">ERROR ของสถานี</text><text class="x23-es" x="${X + 275}" y="${Y + 72}" text-anchor="middle">ผลรอบนั้นใช้ไม่ได้ ทดสอบใหม่</text>`;
    [['3', 'PCIe ตก', 0], ['6', 'EEPROM ไม่ตรง', 0], ['4', 'console เงียบ', 1], ['5', 'ดิสก์เต็ม', 1]].forEach(([n, t, b], i) => s += `<g class="x23-chipc" id="x23ic${i}" data-b="${b}"><rect x="0" y="0" width="140" height="26" rx="13"/><text x="70" y="17" text-anchor="middle">เคส ${n} ${t}</text></g>`);
  } else s += title('ภาพขยาย') + `<text class="x23-es" x="${X + IN.w / 2}" y="${Y + 96}" text-anchor="middle">ชิ้นที่กำลังไล่จะขึ้นตรงนี้</text>`;
  g.innerHTML = s; applyPos(api);
}
function applyPos(api) {
  const f = api.q('#x23iftdi'); if (f) f.setAttribute('transform', `translate(${(220 * T.usb).toFixed(1)},${(-26 * Math.sin(Math.PI * T.usb)).toFixed(1)})`);
  const tt = api.q('#x23itty'); if (tt) { tt.textContent = T.usb > .5 ? 'ตอนนี้: ttyUSB2' : 'ตอนนี้: ttyUSB0'; }
  for (let i = 0; i < 4; i++) {
    const c = api.q('#x23ic' + i); if (!c) continue; const b = +c.dataset.b, slot = i % 2;
    const x0 = IN.x + 116 + (i - 1.5) * 4, y0 = IN.y + 6 + i * 0, x1 = IN.x + (b ? 205 : 27), y1 = IN.y + 84 + slot * 34;
    const k = Math.max(0, Math.min(1, T.sort * 4 - i * .9));
    c.setAttribute('transform', `translate(${(x0 + (x1 - x0) * k).toFixed(1)},${(k ? y0 + (y1 - y0) * k : -400).toFixed(1)})`);
  }
}

/* ---------- moving things ---------- */
const M = {lan: false, con: false, conOk: true, scp: false, tlv: false, fru: false, usb: '1-2'};
let fanAng = [0, .5, 1, 1.5], ph = 0, nDot = 0, nI = 0;
function dot(api, pt, cls) { const e = api.q('#x23d' + nDot++); if (!e) return; e.setAttribute('class', 'x23-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function idot(api, pt, cls) { const e = api.q('#x23i' + nI++); if (!e) return; e.setAttribute('class', 'x23-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .0004; nDot = 0; nI = 0;
  for (let i = 0; i < 4; i++) {
    fanAng[i] += dt * .012;
    const [cx, cy, cz] = fanC(i);
    for (let b = 0; b < 3; b++) {
      const a = fanAng[i] + b * 2.094, e = api.q(`#x23f${i}${b}`); if (!e) continue;
      const [x1, y1] = I.P(cx, cy, cz), [x2, y2] = I.P(cx + .62 * Math.cos(a), cy + .62 * Math.sin(a), cz);
      e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1));
    }
  }
  if (M.lan) { const S = P3(LAN_IN); for (let j = 0; j < 3; j++) dot(api, ptAt(S, (ph * 1.6 + j / 3) % 1), 'y'); }
  if (M.con) { const S = P3(FTDI(M.usb)); for (let j = 0; j < 3; j++) { const t = (ph * 1.2 + j / 3) % 1; dot(api, ptAt(S, M.conOk ? t : Math.min(t, .18)), M.conOk ? 'g' : 'r'); } }
  if (M.scp) { const S = P3(SCP); for (let j = 0; j < 3; j++) dot(api, ptAt(S, (ph * 1.5 + j / 3) % 1), 'b'); }
  if (M.tlv) { const S = P3(TLV), t = (ph * 1.4) % 1; dot(api, ptAt(S, t < .5 ? t * 2 : 2 - t * 2), 'g'); }
  if (M.fru) { const S = P3(FRUP), t = (ph * 1.4) % 1; dot(api, ptAt(S, t < .5 ? t * 2 : 2 - t * 2), 'g'); }
  if (INM === 'usb' && M.con) { const x = IN.x + 90 + 220 * T.usb; for (let j = 0; j < 3; j++) idot(api, [x, IN.y + IN.h - 6 - ((ph * 1.2 + j / 3) % 1) * 80], M.conOk ? 'g' : 'r'); }
  if (INM === 'disk' && EV.procs) { const t = (ph * 2) % 1; idot(api, [IN.x + 170 + 141 * t, IN.y + 136 - 50 * t], 'r'); }
  for (let i = nDot; i < 24; i++) { const e = api.q('#x23d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x23-dot'); }
  for (let i = nI; i < 8; i++) { const e = api.q('#x23i' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x23-dot'); }
  if (EV.mode === 'disk' && EV.used >= 100) { const b = api.q('#x23dbar'); if (b) b.style.opacity = (.6 + .4 * Math.abs(Math.sin(ph * 10))).toFixed(2); }
  if (EV.mode === 'flow' && EV.flow >= 0) { const r = api.q('#x23fl' + EV.flow); if (r) r.style.opacity = (.55 + .45 * Math.abs(Math.cos(ph * 9))).toFixed(2); }
  const on = api.q('.x23-stg.on rect'); if (on) on.style.opacity = (.6 + .4 * Math.abs(Math.cos(ph * 9))).toFixed(2);
  const dl = api.q('#x23diskled'); if (dl) dl.style.opacity = Math.sin(ph * 37) > 0 ? 1 : .25;
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x23-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); api.pan(x); };
function move(api, key, to, ms = 900) { const from = T[key]; return api.tween(ms, e => { T[key] = from + (to - from) * e; applyPos(api); }); }
function plug(api, u) { M.usb = u; for (const k in USB) { const e = api.q('#x23ftdi_' + k.replace('-', '')); if (e) e.style.opacity = k === u ? 1 : 0; } }
function resetScene(api) {
  Object.assign(M, {lan: false, con: false, conOk: true, scp: false, tlv: false, fru: false});
  T.usb = 0; T.sort = 0; plug(api, '1-2'); applyPos(api); hp(api, []); stage(api, -1); api.chip(null);
}

/* ---------- repair note (card B) ---------- */
const REP = {
  4: [['SN และขั้น', 'SW8A1234581, tester-07 ช่อง A, console_login'], ['อาการ', 'TIMEOUT รอ login 60 วินาที, ssh เข้า DUT ได้'], ['ข้อมูลที่เก็บ', 'dmesg: FTDI disconnected จาก ttyUSB0 แล้ว attached เป็น ttyUSB2, by-id ชี้ ttyUSB2'], ['สิ่งที่ทำ', 'เปิด console ผ่าน by-id ได้ prompt, ไม่ได้แตะ DUT'], ['สาเหตุ', 'ค่าตั้งสถานีใช้เลข ttyUSB0 ตายตัว เลขเปลี่ยนหลังย้ายช่อง USB'], ['ผลและส่งต่อ', 'ERROR ของสถานี ไม่ใช่ FAIL, ขอเจ้าของสถานีเปลี่ยนค่าตั้งเป็น by-id แล้วทดสอบใหม่']],
  5: [['เครื่องและขั้น', 'tester-07 ช่อง A, console_login ของ SW8A1234567, soak ของ SW8A1234520'], ['อาการ', 'ดิสก์ / เต็ม 100%, cannot lock /dev/ttyUSB0'], ['ข้อมูลที่เก็บ', 'df, du, ps ก่อนแก้, log ท้ายไฟล์ soak ส่งไป server แล้ว'], ['สิ่งที่ทำ', 'kill 4120 (SIGTERM), ลบ soak_SW8A1234520.log หลังสำรอง, journal vacuum 500M'], ['สาเหตุ', 'log ของ soak ไม่หมุนไฟล์ (ปัญหาของสถานี)'], ['ส่งต่อ', 'ผล soak ของ SW8A1234520 ใช้ไม่ได้ ต้องเริ่มใหม่, ขอแก้สคริปต์ให้หมุนไฟล์ log']],
  6: [['SN และขั้น', 'SW8A1234567, tester-07, eeprom_check'], ['อาการ', 'EEPROM SN SW8A1234576 ไม่ตรงฉลากและ MES (SW8A1234567)'], ['ข้อมูลที่เก็บ', 'show platform syseeprom ทั้งตาราง (checksum valid), fru print ตรงฉลาก, ตารางเทียบ 4 แหล่ง'], ['สิ่งที่ทำ', 'อ่าน EEPROM ของ SW8A1234576 ได้ SW8A1234567, ไม่ได้เขียนค่าใด ๆ'], ['สาเหตุ', 'สองเครื่องสลับข้อมูลกันตอนโปรแกรม EEPROM'], ['ส่งต่อ', 'กักทั้งสองเครื่อง ส่งกลับสถานีโปรแกรม แจ้งหัวหน้าไลน์']]
};
function repB(api, c, n) {
  api.cardB('ใบซ่อม เคส ' + c, 'ค่าตัวอย่าง เติมตามที่ไล่', `<div class="mes"><table><tbody>${REP[c].map((r, i) => `<tr class="${i === n - 1 ? 'new' : ''}"><td class="x23-k">${r[0]}</td><td>${i < n ? E(r[1]) : '<span class="x23-dim">ยังไม่ได้เขียน</span>'}</td></tr>`).join('')}</tbody></table></div>`);
}
const VAGUE = [['พอร์ตเสีย', 'Ethernet128 (พอร์ต 17) Oper down, RX5Power -inf lane อื่น -1.9 ถึง -2.2 dBm'], ['PSU มีปัญหา', 'PSU2 STATUS_WORD 0x2848 (INPUT, VIN_UV), vin 0 V, SEL AC lost 10:58:41'], ['รีบูตแล้วผ่าน', 'ปิดเปิดหนึ่งครั้ง อาการเดิม, เสียบ CPU module ใหม่แล้ว 32GT/s x4'], ['tester มีปัญหา', 'ERROR ของสถานี ดิสก์เต็ม 100%, ผล soak ของ SW8A1234520 ใช้ไม่ได้'], ['ข้อมูลไม่ตรง', 'EEPROM SN SW8A1234576, ฉลาก MES FRU = SW8A1234567, checksum valid']];
let fixd = [false, false, false, false, false];
function vagueB(api) {
  api.cardB('ใบซ่อม: เดา หรือ ตรวจซ้ำได้', `ตรวจซ้ำได้ ${fixd.filter(Boolean).length}/5`, `<div class="mes"><table><tbody>${VAGUE.map((r, i) => `<tr class="${fixd[i] ? '' : 'bad'}"><td class="x23-k">${fixd[i] ? api.res('ตรวจซ้ำได้', 'ok') : api.res('ต้องเดา', 'bad')}</td><td>${E(fixd[i] ? r[1] : r[0])}</td></tr>`).join('')}</tbody></table></div>`);
}

/* ---------- step cards ---------- */
const PICO = [
  ['nofile', 'FATAL: cannot open /dev/ttyUSB0: No such file or directory', 'เลข ttyUSB เปลี่ยนหลังถอดเสียบ', 'ใช้ชื่อใน /dev/serial/by-id แทนเลข'],
  ['perm', 'FATAL: cannot open ...: Permission denied', 'ผู้ใช้ไม่อยู่กลุ่ม dialout', 'sudo usermod -aG dialout $USER แล้ว logout และ login ใหม่'],
  ['lock', 'FATAL: cannot lock ...: Resource temporarily unavailable', 'มีโปรแกรมอื่นเปิดพอร์ตค้างไว้', 'หาว่าโปรแกรมไหน แล้วปิดให้ถูกตัว'],
  ['baud', 'ตัวอักษรเพี้ยน เช่น x~?f~', 'baud ไม่ตรง', 'ตั้ง 115200 8N1 ถ้าพิมพ์แล้วไม่ตอบ ให้ปิด flow control'],
  ['blank', 'เปิดได้ แต่จอว่างเปล่า', 'ยังไม่กด Enter, เสียบผิดช่อง (console กับ mgmt RJ45 หน้าตาเหมือนกัน), TX/RX ไม่ไขว้', 'กด Enter, ดูป้ายช่อง, เปลี่ยนสาย']];
let con = {msg: 'nofile', moved: true, cfg: 'tty'};
function cardCon(api) {
  const m = PICO.find(x => x[0] === con.msg);
  const works = con.cfg === 'byid' || !con.moved;
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${con[k] === v}">${t}</button>`;
  api.cardA('picocom บอกอะไร', 'กดข้อความที่เห็น', `<div class="defs">${PICO.map(x => `<button data-k="msg" data-v="${x[0]}" aria-pressed="${con.msg === x[0]}" class="x23-mono">${E(x[1].replace('FATAL: ', ''))}</button>`).join('')}</div>
   <p class="defnote"><b>สาเหตุ:</b> ${E(m[2])}<br><b>แก้:</b> ${E(m[3])}</p>
   <div class="defs" style="padding-top:0">${b('moved', false, 'สายอยู่ USB 1-2')}${b('moved', true, 'มีคนย้ายไป USB 1-4')}${b('cfg', 'tty', 'ค่าตั้งใช้ /dev/ttyUSB0')}${b('cfg', 'byid', 'ค่าตั้งใช้ชื่อ by-id')}</div>
   <p class="defnote">สายตอนนี้คือ <code>${con.moved ? 'ttyUSB2' : 'ttyUSB0'}</code> ${works ? api.res('สถานีเปิดได้', 'ok') : api.res('No such file', 'bad')} ${works ? (con.cfg === 'byid' ? 'ชื่อ by-id ผูกกับซีเรียลในสาย จึงตามสายไปทุกช่อง' : 'ยังใช้ได้เพราะสายยังอยู่ช่องเดิม แต่จะพังทันทีที่มีคนย้ายสาย') : 'ค่าตั้งเขียนเลขตายตัว พอเลขเปลี่ยนก็เปิดไม่ได้ การแก้ค่าตั้งต้องผ่านเจ้าของสถานี'}</p>`);
  api.A.onclick = e => {
    const t = e.target.closest('[data-k]'); if (!t) return; const k = t.dataset.k, v = t.dataset.v;
    con[k] = v === 'true' ? true : v === 'false' ? false : v;
    if (k === 'moved') { fire(move(api, 'usb', con.moved ? 1 : 0)); plug(api, con.moved ? '1-4' : '1-2'); setEv(api, {mode: 'tty', moved: con.moved}); }
    if (k === 'cfg') setEv(api, {mode: 'tty', byid: con.cfg === 'byid'});
    M.conOk = con.cfg === 'byid' || !con.moved; cardCon(api);
  };
  api.A.oninput = null;
}
let dk = {et: '1-18:22:07', st: 'S', order: ''};
const ETR = /^(?:(\d+)-)?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/;
const STAT = {R: ['กำลังรัน', 'ได้'], S: ['รอเหตุการณ์ เช่นรอข้อมูลจากพอร์ต', 'ได้'], D: ['รอ I/O ที่ขัดไม่ได้ เช่นอุปกรณ์ USB หายไปกลางทาง', 'kill -9 ก็ไม่หาย ต้องรอหรือรีบูต tester'], Z: ['จบแล้ว แต่ process แม่ยังไม่มาเก็บ (zombie)', 'ไม่ต้อง kill ตัวนี้ จัดการที่ process แม่']};
function cardDisk(api) {
  const m = ETR.exec(dk.et.trim());
  let et = '<b class="x23-hot">เขียนแบบ วัน-ชั่วโมง:นาที:วินาที เช่น 1-18:22:07</b>';
  if (m) { const [d, h, mi, se] = [+(m[1] || 0), +(m[2] || 0), +m[3], +m[4]]; const hrs = d * 24 + h + mi / 60 + se / 3600; et = `${d ? d + ' วัน ' : ''}${h} ชั่วโมง ${mi} นาที ${se} วินาที รวมราว <b>${hrs.toFixed(1)} ชั่วโมง</b>${hrs > 24 ? ' รันข้ามวันแล้ว น่าจะค้างจากรอบก่อน' : ''}`; }
  const [mean, kill] = STAT[dk.st];
  const st = v => `<button data-st="${v}" aria-pressed="${dk.st === v}" class="x23-mono">${v}</button>`;
  const res = dk.order === 'rm' ? `<b class="x23-hot">ลบไฟล์ก่อน df ยังเป็น 100%</b> เพราะ PID 4120 ยังเปิดไฟล์ค้าง พื้นที่ไม่คืนจนกว่าจะปิดไฟล์ ดูได้ด้วย <code>sudo lsof +L1</code>` : dk.order === 'kill' ? `หยุด process ก่อน แล้วสำรองและลบไฟล์ ${api.res('พื้นที่คืน', 'ok')} ในเล่ม df หลังแก้เหลือใช้ 24%` : 'กดลำดับที่จะทำ แล้วดูว่าพื้นที่คืนไหม';
  api.cardA('ps บอกอะไร', 'แก้ etime หรือกดสถานะ', `<div class="fin"><label>etime ของ PID 4120<input id="x23et" value="${E(dk.et)}" autocomplete="off"></label></div>
   <p class="defnote" style="margin-top:8px">${et}</p>
   <div class="defs" style="padding-top:0"><span class="x23-lab">STAT</span>${['R', 'S', 'D', 'Z'].map(st).join('')}</div>
   <p class="defnote"><code>${dk.st}</code> ${E(mean)} <b>kill ได้ไหม:</b> ${E(kill)}</p>
   <div class="defs" style="padding-top:0"><button data-o="rm" aria-pressed="${dk.order === 'rm'}">ลบไฟล์ 171G ก่อน</button><button data-o="kill" aria-pressed="${dk.order === 'kill'}">kill 4120 ก่อน แล้วค่อยลบ</button></div>
   <p class="defnote">${res}</p>`);
  api.A.onclick = e => { const t = e.target.closest('[data-st],[data-o]'); if (!t) return; if (t.dataset.st) dk.st = t.dataset.st; else { dk.order = t.dataset.o; setEv(api, dk.order === 'rm' ? {mode: 'disk', used: 100, held: true, procs: 2, file: true} : {mode: 'disk', used: 24, held: false, procs: 0, file: false}); } cardDisk(api); };
  api.A.oninput = e => { if (e.target.id !== 'x23et') return; dk.et = e.target.value; const pos = e.target.selectionStart; cardDisk(api); const el = document.getElementById('x23et'); el.focus(); el.setSelectionRange(pos, pos); };
}
let ee = {s: ['SW8A1234567', 'SW8A1234567', 'SW8A1234576', 'SW8A1234567'], chk: 'valid', mac: 'ok', mes: 'pair'};
function eeVerdict() {
  const [lab, mes, eep, fru] = ee.s.map(x => x.trim());
  if (ee.chk === 'invalid') return ['bad', 'checksum invalid: ข้อมูลเสียหรือเขียนไม่ครบ ไม่ผ่าน ไม่ใช่เรื่อง MES'];
  if (!eep || /^F+$/i.test(eep)) return ['bad', 'Serial ว่างหรือเป็น FFFF แปลว่า EEPROM ยังไม่เคยโปรแกรม ส่งสถานีโปรแกรม'];
  if (ee.mac !== 'ok') return ['bad', 'MAC ศูนย์หมดหรือ FF หมดใช้ไม่ได้ ห้ามปล่อย เพราะจะชนกันในเครือข่ายลูกค้า'];
  if (lab === mes && mes === eep && eep === fru) return ['ok', 'ตรงกันครบสี่แหล่ง ผ่าน'];
  if (lab === mes && mes === fru && eep !== mes) return ee.mes === 'pair' ? ['bad', `ผิดที่ EEPROM ที่เดียว และ MES ของ ${eep} มี MAC ชุดเดียวกับใน EEPROM แปลว่าข้อมูลสลับเครื่องตอนโปรแกรม ต้องกักทั้งสองเครื่องและแจ้งหัวหน้าไลน์`] : ['bad', `ผิดที่ EEPROM ที่เดียว และไม่มี ${eep} ใน MES แปลว่าพิมพ์ผิดตอนป้อนมือ ส่งกลับสถานีโปรแกรม`];
  if (mes === eep && lab !== mes) return ['may', 'EEPROM ตรงกับ MES แต่ฉลากไม่ตรง ให้ส่งแก้ฉลาก ไม่ต้องแตะ EEPROM'];
  return ['bad', 'มีมากกว่าหนึ่งแหล่งไม่ตรง หยุดแล้วแจ้งพี่'];
}
function cardEe(api) {
  const [c, why] = eeVerdict(), ref = ee.s[1].trim();
  const diff = s => [...s].map((ch, i) => ch !== ref[i] ? `<b class="x23-hot">${E(ch)}</b>` : E(ch)).join('');
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${ee[k] === v}">${t}</button>`;
  api.cardA('เทียบสี่แหล่ง', 'แก้ซีเรียลหรือกดตัวเลือก', `<div class="x23-ser">${SRCN.map((n, i) => `<label>${n}<input id="x23s${i}" value="${E(ee.s[i])}" autocomplete="off" maxlength="16"></label><span>${i === 1 ? api.res('ต้นฉบับ', 'done') : ee.s[i].trim() === ref ? api.res('ตรง', 'ok') : api.res('ไม่ตรง', 'bad') + ' ' + diff(ee.s[i].trim())}</span>`).join('')}</div>
   <div class="defs" style="padding-top:0">${b('chk', 'valid', 'checksum valid')}${b('chk', 'invalid', 'checksum invalid')}${b('mac', 'ok', 'MAC ปกติ')}${b('mac', 'zero', 'MAC 00:00:00:00:00:00')}${b('mes', 'pair', 'MES มีซีเรียลที่อ่านได้ ทั้งชุด')}${b('mes', 'none', 'ไม่มีซีเรียลนั้นใน MES')}</div>
   <p class="defnote">${api.res(c === 'ok' ? 'ผ่าน' : c === 'may' ? 'แก้ฉลาก' : 'ไม่ผ่าน', c)} ${E(why)}</p>`);
  setEv(api, {mode: 'src', src: ee.s.map(x => x.trim()).map((v, i) => i === 1 ? v : v).slice(), nsrc: 4});
  api.A.onclick = e => { const t = e.target.closest('[data-k]'); if (!t) return; ee[t.dataset.k] = t.dataset.v; cardEe(api); };
  api.A.oninput = e => { const m = /^x23s(\d)$/.exec(e.target.id); if (!m) return; ee.s[+m[1]] = e.target.value; const pos = e.target.selectionStart; cardEe(api); const el = document.getElementById(e.target.id); el.focus(); el.setSelectionRange(pos, pos); };
}
let mins = 20;
function cardFlow(api) {
  api.cardA('เขียนใบซ่อมให้ตรวจซ้ำได้', 'กดแต่ละบรรทัดเพื่อแก้', `<div class="defs">${VAGUE.map((r, i) => `<button data-i="${i}" aria-pressed="${fixd[i]}">${E(r[0])}</button>`).join('')}</div>
   <p class="defnote">คนอ่านใบซ่อมไม่ได้ยืนดูหน้าจอกับเรา ทุกบรรทัดต้องมีชื่อหรือตัวเลขที่ตรวจซ้ำได้ ตอนนี้ตรวจซ้ำได้ <b>${fixd.filter(Boolean).length} จาก 5</b> บรรทัด</p>
   <label class="sl">ติดเคสนี้มาแล้ว <input id="x23min" type="range" min="0" max="90" step="5" value="${mins}"> <b>${mins} นาที</b> ${mins > 30 ? api.res('ถามพี่ได้แล้ว', 'may') : api.res('ไล่ต่อเอง', 'ok')}</label>
   <p class="defnote">${mins > 30 ? 'ติดเกินสามสิบนาทีแล้ว ให้ถามพี่ โดยเอาหลักฐานที่เก็บไว้ไปด้วย' : 'ยังไม่ถึงสามสิบนาที ไล่ตามลำดับต่อ'} และถึงอาการจะหายเองก็ต้องลงใบซ่อม</p>`);
  api.A.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; fixd[+t.dataset.i] = !fixd[+t.dataset.i]; cardFlow(api); vagueB(api); };
  api.A.oninput = e => { if (e.target.id !== 'x23min') return; mins = +e.target.value; cardFlow(api); document.getElementById('x23min').focus(); };
}
const CARDS = [cardCon, cardDisk, cardEe, cardFlow];

/* ---------- cues ---------- */
const FAIL = {
  4: [{t: '14:05:31 INFO  [console_login] open /dev/ttyUSB0 115200', c: 'd'}, {t: '14:06:31 ERROR [console_login] TIMEOUT waiting for login:', c: 'r'}, {t: 'RESULT SN=SW8A1234581 TEST=console_login FAIL 60.0s', c: 'r'}],
  5: [{t: '02:13:44 INFO  [soak] SW8A1234520 loop 412 ok', c: 'd'}, {t: '02:13:45 ERROR [logger] [Errno 28] No space left on device', c: 'r'}, {t: '08:30:02 ERROR [console_login] cannot lock /dev/ttyUSB0', c: 'r'}, {t: 'RESULT SN=SW8A1234567 TEST=console_login ERROR 0.1s', c: 'r'}],
  6: [{t: '15:40:12 INFO  [eeprom_check] label SN (scan) SW8A1234567', c: 'd'}, {t: '15:40:13 ERROR [eeprom_check] EEPROM SN SW8A1234576', c: 'r'}, {t: 'RESULT SN=SW8A1234567 TEST=eeprom_check FAIL 1.2s', c: 'r'}]
};
const SUM = [{t: 'เคส 1 พอร์ต 17 RX5Power -inf     -> FAIL ของ DUT (ฝุ่นที่หัวไฟเบอร์)', c: 'r'}, {t: 'เคส 2 PSU2 STATUS_WORD 0x2848   -> FAIL ของ DUT (สาย AC หลวม)', c: 'r'}, {t: 'เคส 3 PCIe 16GT/s x2            -> FAIL ของ DUT (โมดูลเสียบไม่แน่น)', c: 'r'}, {t: 'เคส 4 console TIMEOUT           -> ERROR ของสถานี (ttyUSB เปลี่ยน)', c: 'y'}, {t: 'เคส 5 No space left on device   -> ERROR ของสถานี (log ไม่หมุนไฟล์)', c: 'y'}, {t: 'เคส 6 EEPROM SN ไม่ตรง MES      -> FAIL ของ DUT (ข้อมูลสลับเครื่อง)', c: 'r'}, {t: '# ลำดับไล่เดียวกันทุกเคส', c: 'p'}, {t: '# อ่าน FAIL > เก็บหลักฐาน > สามคำสั่ง > เทียบของดี > สลับทีละอย่าง', c: 'g'}, {t: '# > แก้หนึ่งอย่าง ทดสอบซ้ำครบขั้น > ใบซ่อม', c: 'g'}];
const failLog = (api, c) => tSet(api, [{t: '# log ของสถานี tester-07 (ตัวอย่าง)', c: 'p'}, ...FAIL[c]]);
const burst = (api, k, ms = 3500) => { M[k] = true; fire(api.sleep(ms).then(() => { M[k] = false; })); };
const BYID = '... usb-FTDI_FT232R_USB_UART_A10K1234-if00-port0 -> ../../ttyUSB2';
const CUE = [
  [a => { stage(a, 0); failLog(a, 4); hp(a, ['x23hcon']); M.con = true; M.conOk = false; chipAt(a, [2.8, 8.6, .8], -60, -40, 'รอ login 60 วินาทีไม่เห็น: TIMEOUT', 'bad'); },
   a => { burst(a, 'lan', 5000); hp(a, ['x23htest']); fire(tType(a, TS, 'ssh admin@sw800 uptime', ['14:08:02 up 6 min,  1 user'])); chipAt(a, [-3.1, 11, .6], -20, -30, 'ssh เข้าได้ = เครื่องบูตแล้ว ไล่ที่ tester ก่อน', 'may'); },
   a => { stage(a, 1); hp(a, ['x23husb']); setEv(a, {mode: 'tty', moved: false, byid: false}); fire(tType(a, TS, 'sudo dmesg -t | grep ttyUSB | tail -2', [{t: 'ftdi_sio ttyUSB0: FTDI USB Serial Device converter now disconnected from ttyUSB0', c: 'r'}, {t: 'usb 1-4: FTDI USB Serial Device converter now attached to ttyUSB2', c: 'y'}])); fire((async () => { await a.sleep(1200); plug(a, '1-4'); await move(a, 'usb', 1, 1400); setEv(a, {moved: true}); })()); chipAt(a, [USB['1-4'], 13.4, .8], -40, 30, 'สาย FTDI ถูกย้ายไป USB 1-4 = ttyUSB2', 'may'); },
   a => { fire(tType(a, TS, 'ls -l /dev/serial/by-id/', [{t: BYID, c: 'g'}])); setEv(a, {byid: true}); hp(a, ['x23hev']); a.chip(600, 232, 'ชื่อ by-id คงเดิม ตอนนี้ชี้ ttyUSB2'); },
   a => { stage(a, 2); fire(tType(a, TS, 'id', [{t: 'uid=1001(tdev) gid=1001(tdev) groups=1001(tdev),20(dialout)', c: 'g'}])); hp(a, ['x23htest']); chipAt(a, [-3.1, 11, .6], -20, -30, 'อยู่กลุ่ม dialout แล้ว'); },
   a => { hp(a, ['x23hcon', 'x23hmgmt']); chipAt(a, [2.1, 8.6, .8], -80, -40, 'console กับ mgmt RJ45 หน้าตาเหมือนกัน', 'may'); fire((async () => { for (const m of ['nofile', 'baud', 'blank', 'nofile']) { con.msg = m; cardCon(a); await a.sleep(1600); } })()); },
   a => { stage(a, 3); M.conOk = true; hp(a, ['x23hcon']); fire(tType(a, TS, 'picocom -b 115200 /dev/serial/by-id/usb-FTDI_..._A10K1234-if00-port0', ['flowcontrol    : none', 'Terminal ready', {t: 'sw800 login:', c: 'g'}])); chipAt(a, [2.8, 8.6, .8], -60, -40, 'เปิดผ่าน by-id ได้ prompt ทันที'); },
   a => { stage(a, 5); repB(a, 4, 6); hp(a, []); a.chip(600, 232, 'ERROR ของสถานี แก้ค่าตั้งผ่านเจ้าของสถานี', 'may'); }],
  [a => { stage(a, 0); failLog(a, 5); hp(a, ['x23htest']); M.con = true; M.conOk = false; chipAt(a, [-4.8, 11.5, 1.3], -40, -40, 'ตีสองดิสก์เต็ม เช้านี้ lock ttyUSB0 ไม่ได้', 'bad'); },
   a => { stage(a, 1); fire(tType(a, TS, 'df -h /', ['Filesystem      Size  Used Avail Use% Mounted on', {t: '/dev/nvme0n1p2  233G  221G     0 100% /', c: 'r'}])); setEv(a, {mode: 'disk', used: 0, file: false, procs: 0, held: false}); fire(a.tween(1800, e => setEv(a, {used: Math.round(100 * e)}))); hp(a, ['x23hev']); a.chip(600, 232, 'Use 100%: เขียนอะไรไม่ได้แล้ว', 'bad'); },
   a => { fire(tType(a, TS, 'sudo du -xh -d1 /opt/station | sort -h | tail -2', ['176G    /opt/station/logs', '178G    /opt/station']).then(() => tType(a, TS, 'ls -lhS /opt/station/logs | head -2', [{t: '-rw-r--r-- 1 tdev tdev 171G Dec  4 02:13 soak_SW8A1234520.log', c: 'r'}]))); setEv(a, {file: true}); a.chip(600, 232, 'ไฟล์เดียว 171G'); },
   a => { stage(a, 2); fire(tType(a, TS, 'ps -eo pid,etime,stat,cmd | grep -E "[r]un_|[p]icocom"', [{t: ' 4120 1-18:22:07 Sl   python3 run_soak.py --sn SW8A1234520', c: 'r'}, {t: ' 4187 1-18:21:55 S    picocom -b 115200 /dev/ttyUSB0', c: 'r'}])); fire((async () => { await a.sleep(1400); setEv(a, {procs: 1}); await a.sleep(700); setEv(a, {procs: 2}); })()); hp(a, ['x23hcon']); chipAt(a, [2.8, 8.6, .8], -60, -40, 'picocom ตัวลูกยังถือ ttyUSB0', 'bad'); },
   a => { stage(a, 3); burst(a, 'scp', 5000); hp(a, ['x23htest']); fire(tType(a, TS, 'scp /opt/station/logs/soak_SW8A1234520.log server:/backup/   # ตัวอย่าง')); chipAt(a, [-1, 6, .2], -40, -20, 'เก็บหลักฐานก่อน: scp ออกไป server'); },
   a => { fire(tType(a, TS, 'kill 4120; sleep 10; ps -p 4120,4187', ['    PID TTY          TIME CMD'])); fire((async () => { await a.sleep(1500); setEv(a, {procs: 1}); await a.sleep(900); setEv(a, {procs: 0}); M.con = false; })()); a.chip(600, 232, 'SIGTERM ก่อน kill -9 เป็นทางสุดท้าย', 'may'); },
   a => { setEv(a, {procs: 1, held: true, used: 100}); M.con = false; a.chip(600, 232, 'ถ้าลบไฟล์ตอน process ยังเปิดอยู่: df ยัง 100%', 'bad'); fire((async () => { await a.sleep(4200); setEv(a, {procs: 0, held: false}); a.chip(600, 232, 'หยุด process ก่อน แล้วค่อยลบ'); })()); },
   a => { stage(a, 4); fire(tType(a, TS, 'df -h / | tail -1', [{t: '/dev/nvme0n1p2  233G   52G  170G  24% /', c: 'g'}])); fire(a.tween(1600, e => setEv(a, {used: Math.round(100 - 76 * e), file: e < .5}))); fire(a.sleep(2600).then(() => { stage(a, 5); repB(a, 5, 6); })); a.chip(600, 232, 'df มีที่ว่าง ttyUSB0 ว่าง ผล soak ที่ขาดต้องเริ่มใหม่'); }],
  [a => { stage(a, 0); failLog(a, 6); hp(a, ['x23heep', 'x23hlbl']); chipAt(a, [5.75, 3.3, .6], -40, -40, 'ฉลาก …567 แต่ EEPROM …576', 'bad'); },
   a => { hp(a, ['x23heep']); chipAt(a, [5.75, 3.3, .6], -40, -40, 'ห้ามเขียน EEPROM เอง', 'bad'); },
   a => { stage(a, 1); M.tlv = true; fire(tType(a, SW, 'sudo decode-syseeprom -s; sudo decode-syseeprom -m', [{t: 'SW8A1234576', c: 'r'}, '02:80:0A:12:5E:02']).then(() => tType(a, SW, 'show platform syseeprom | grep -E "Serial|MAC|checksum"', ['Serial Number        0x23  11 SW8A1234576', 'MAC Addresses        0x2A   2 513', {t: '(checksum valid)', c: 'y'}]))); burst(a, 'lan', 6000); chipAt(a, [5.75, 3.3, .6], -40, -40, 'อ่าน TlvInfo EEPROM'); },
   a => { stage(a, 2); M.tlv = false; hp(a, ['x23heep']); const c = a.q('#x23ichk'); if (c) c.style.opacity = 1; a.chip(600, 232, 'checksum valid ไม่ได้แปลว่าข้อมูลถูกเครื่อง', 'may'); },
   a => { M.fru = true; burst(a, 'lan', 5000); hp(a, ['x23hbmc', 'x23hfru']); fire(tType(a, TS, '$B fru print 0 | grep Serial', [' Board Serial      : SW8A1234567', ' Product Serial    : SW8A1234567'])); chipAt(a, [4.6, 6.2, .6], -40, -40, 'FRU ของ BMC ตรงฉลาก'); },
   a => { M.fru = false; setEv(a, {mode: 'src', src: ['SW8A1234567', 'SW8A1234567', 'SW8A1234576', 'SW8A1234567'], nsrc: 0}); hp(a, ['x23hev']); fire((async () => { for (let n = 1; n <= 4; n++) { await a.sleep(700); setEv(a, {nsrc: n}); } })()); a.chip(600, 232, 'สามแหล่งตรงกัน ผิดที่ EEPROM ที่เดียว'); },
   a => { stage(a, 3); burst(a, 'scp', 4000); fire(tType(a, TS, '# ค้นใน MES ด้วย SW8A1234576 (ตัวอย่าง)', [{t: 'SW8A1234576  base MAC 02:80:0A:12:5E:02  = ชุดเดียวกับใน EEPROM', c: 'r'}])); fire(a.sleep(2500).then(() => stage(a, 4))); a.chip(600, 232, 'ได้ข้อมูลทั้งชุดของอีกเครื่อง: กักทั้งสองเครื่อง', 'bad'); },
   a => { stage(a, 5); repB(a, 6, 6); hp(a, []); a.chip(600, 232, 'ห้ามแก้ MES ห้ามสลับฉลาก ห้าม i2cset', 'bad'); }],
  [a => { setEv(a, {mode: 'flow', flow: -1}); hp(a, ['x23hev']); tSet(a, [{t: '# หกเคสในสองบท (ตัวอย่าง)', c: 'p'}]); fire((async () => { for (const l of SUM) { await a.sleep(380); tPush(a, l); } })()); fire((async () => { for (let k = 0; k < 9; k++) { setEv(a, {flow: k}); await a.sleep(450); } setEv(a, {flow: 0}); })()); a.chip(600, 232, 'ลำดับเดียวใช้ได้ทุกเคส'); },
   a => { setEv(a, {flow: 1}); fire((async () => { await a.sleep(1800); setEv(a, {flow: 2}); })()); fire(move(a, 'sort', .55, 2600)); a.chip(600, 232, 'ปัญหาที่ tester = ERROR ของสถานี', 'may'); },
   a => { setEv(a, {flow: 2}); fire(move(a, 'sort', 1, 2200)); a.chip(150, 420, 'เคส 4 และ 5 อยู่ฝั่ง ERROR ของสถานี', 'may'); },
   a => { fire((async () => { for (const k of [3, 4, 5]) { setEv(a, {flow: k}); await a.sleep(1500); } })()); burst(a, 'lan', 5000); a.chip(600, 232, 'เก็บหลักฐาน สามคำสั่งแรก เทียบของดี'); },
   a => { fire((async () => { for (let r = 0; r < 2; r++) for (const k of [6, 7]) { setEv(a, {flow: k}); await a.sleep(1100); } })()); a.chip(600, 232, 'อาการตามของที่สลับ = ชิ้นนั้นเสีย, ไม่ผ่านวนกลับ'); },
   a => { setEv(a, {flow: 7}); fire((async () => { for (let m = 0; m <= 35; m += 5) { mins = m; cardFlow(a); a.chip(600, 232, `ติดมาแล้ว ${m} นาที${m > 30 ? ': ถามพี่' : ''}`, m > 30 ? 'may' : ''); await a.sleep(420); } })()); },
   a => { setEv(a, {flow: 8}); fire((async () => { for (let i = 0; i < 5; i++) { fixd[i] = true; vagueB(a); cardFlow(a); await a.sleep(900); } })()); a.chip(600, 232, 'เขียนชื่อและตัวเลขที่ตรวจซ้ำได้'); },
   a => { setEv(a, {flow: 8}); hp(a, []); a.chip(600, 232, 'เก็บหลักฐานก่อน, สลับทีละอย่าง, แยก FAIL กับ ERROR'); }]
];

/* ---------- lab ---------- */
const SCN = [{id: 'moved', c: 4, v: 0}, {id: 'perm', c: 4, v: 1}, {id: 'baud', c: 4, v: 2}, {id: 'disk', c: 5, v: 3}, {id: 'swap', c: 6, v: 4}, {id: 'label', c: 6, v: 5}];
const VERD = ['เลข ttyUSB เปลี่ยน ค่าตั้งใช้ ttyUSB0 ตายตัว (ERROR ของสถานี)', 'ผู้ใช้ไม่อยู่กลุ่ม dialout (ERROR ของสถานี)', 'baud ไม่ตรง (ERROR ของสถานี)', 'ดิสก์ tester เต็ม process ค้างถือพอร์ต (ERROR ของสถานี)', 'ข้อมูล EEPROM สลับกับอีกเครื่อง (FAIL ของ DUT)', 'ฉลากผิด EEPROM ตรง MES (ส่งแก้ฉลาก)'];
const RIGHT = {4: ['dm', 'by', 'id'], 5: ['df', 'ls', 'ps'], 6: ['dec', 'sys', 'fru']};
const LOOK = [['dm', 'dmesg | grep ttyUSB'], ['by', 'ls -l /dev/serial/by-id/'], ['id', 'id'], ['p0', 'picocom /dev/ttyUSB0'], ['pb', 'picocom ผ่านชื่อ by-id'],
  ['df', 'df -h /'], ['ls', 'du และ ls -lhS logs'], ['ps', 'ps -eo pid,etime,stat,cmd'], ['dec', 'decode-syseeprom -s -m'], ['sys', 'show platform syseeprom'], ['fru', '$B fru print 0'], ['mes', 'ค้น MES ด้วยซีเรียลที่อ่านได้']];
const TOUCH = [['grp', 'usermod -aG dialout แล้ว login ใหม่'], ['baud', 'ตั้ง 115200 8N1'], ['own', 'แจ้งเจ้าของสถานีให้ใช้ชื่อ by-id'], ['scp', 'scp log ออกไป server'], ['kill', 'kill 4120 (SIGTERM)'], ['rm', 'ลบไฟล์ log 171G'],
  ['k9', 'kill -9 ทันที'], ['rmrf', 'rm -rf /opt/station/logs/*'], ['hold', 'กักทั้งสองเครื่อง แจ้งหัวหน้าไลน์'], ['relab', 'ส่งแก้ฉลาก'], ['i2c', 'แก้ EEPROM ด้วย i2cset'], ['mesfix', 'แก้ MES ให้ตรงกับเครื่อง']];
const LFAIL = {label: [{t: '15:40:12 INFO  [eeprom_check] label SN (scan) SW8A1234561', c: 'd'}, {t: '15:40:13 ERROR [eeprom_check] EEPROM SN SW8A1234567', c: 'r'}, {t: 'RESULT SN=SW8A1234561 TEST=eeprom_check FAIL 1.2s', c: 'r'}]};
let LB;
function labOut(id) {
  const s = LB.s.id, fx = LB.fixed;
  const pico = dev => s === 'moved' && dev === 'tty' ? [{t: 'FATAL: cannot open /dev/ttyUSB0: No such file or directory', c: 'r'}] : s === 'perm' && !fx ? [{t: 'FATAL: cannot open ' + (dev === 'tty' ? '/dev/ttyUSB0' : '/dev/serial/by-id/...') + ': Permission denied', c: 'r'}] : s === 'baud' && !fx ? ['Terminal ready', {t: 'x~?f~ÿþ~~x?f', c: 'r'}] : s === 'disk' && !LB.killed ? [{t: 'FATAL: cannot lock /dev/ttyUSB0: Resource temporarily unavailable', c: 'r'}] : ['Terminal ready', {t: 'sw800 login:', c: 'g'}];
  switch (id) {
    case 'dm': return s === 'moved' ? [{t: 'ftdi_sio ttyUSB0: FTDI USB Serial Device converter now disconnected from ttyUSB0', c: 'r'}, {t: 'usb 1-4: FTDI USB Serial Device converter now attached to ttyUSB2', c: 'y'}] : ['usb 1-2: FTDI USB Serial Device converter now attached to ttyUSB0', 'usb 1-3: cp210x converter now attached to ttyUSB1'];
    case 'by': return [{t: s === 'moved' ? BYID : BYID.replace('ttyUSB2', 'ttyUSB0'), c: s === 'moved' ? 'y' : ''}, '... usb-Silicon_Labs_CP2102_0001-if00-port0 -> ../../ttyUSB1'];
    case 'id': return [s === 'perm' && !fx ? {t: 'uid=1001(tdev) gid=1001(tdev) groups=1001(tdev)', c: 'r'} : {t: 'uid=1001(tdev) gid=1001(tdev) groups=1001(tdev),20(dialout)', c: 'g'}];
    case 'p0': return pico('tty');
    case 'pb': return pico('byid');
    case 'df': return [s === 'disk' && !LB.freed ? {t: '/dev/nvme0n1p2  233G  221G     0 100% /', c: 'r'} : {t: '/dev/nvme0n1p2  233G   52G  170G  24% /', c: 'g'}];
    case 'ls': return s === 'disk' && !LB.freed ? ['176G    /opt/station/logs', {t: '-rw-r--r-- 1 tdev tdev 171G Dec  4 02:13 soak_SW8A1234520.log', c: 'r'}] : ['-rw-r--r-- 1 tdev tdev 1.9G Dec  3 17:40 soak_SW8A1234519.log'];
    case 'ps': return s === 'disk' && !LB.killed ? [{t: ' 4120 1-18:22:07 Sl   python3 run_soak.py --sn SW8A1234520', c: 'r'}, {t: ' 4187 1-18:21:55 S    picocom -b 115200 /dev/ttyUSB0', c: 'r'}, ' 9031      07:12 Sl   python3 run_station.py --slot A'] : [' 9031      07:12 Sl   python3 run_station.py --slot A'];
    case 'dec': return s === 'swap' ? [{t: 'SW8A1234576', c: 'r'}, '02:80:0A:12:5E:02'] : ['SW8A1234567', '02:80:0A:12:34:00'];
    case 'sys': return [s === 'swap' ? {t: 'Serial Number        0x23  11 SW8A1234576', c: 'r'} : 'Serial Number        0x23  11 SW8A1234567', {t: '(checksum valid)', c: 'y'}];
    case 'fru': return [' Board Serial      : SW8A1234567', ' Product Serial    : SW8A1234567'];
    case 'mes': return s === 'swap' ? [{t: 'SW8A1234576  base MAC 02:80:0A:12:5E:02  = ชุดเดียวกับใน EEPROM', c: 'r'}] : s === 'label' ? [{t: 'SW8A1234561  ไม่มีในระบบ', c: 'r'}, {t: 'SW8A1234567  base MAC 02:80:0A:12:34:00  = ตรงกับ EEPROM', c: 'g'}] : ['SW8A1234567  base MAC 02:80:0A:12:34:00'];
  }
  return [];
}
const LCMD = {dm: [TS, 'sudo dmesg -t | grep ttyUSB | tail -2'], by: [TS, 'ls -l /dev/serial/by-id/'], id: [TS, 'id'], p0: [TS, 'picocom -b 115200 /dev/ttyUSB0'], pb: [TS, 'picocom -b 115200 /dev/serial/by-id/usb-FTDI_..._A10K1234-if00-port0'],
  df: [TS, 'df -h / | tail -1'], ls: [TS, 'sudo du -xh -d1 /opt/station | tail -1; ls -lhS /opt/station/logs | head -2'], ps: [TS, 'ps -eo pid,etime,stat,cmd | grep -E "[r]un_|[p]icocom"'],
  dec: [SW, 'sudo decode-syseeprom -s; sudo decode-syseeprom -m'], sys: [SW, 'show platform syseeprom | grep -E "Serial|checksum"'], fru: [TS, '$B fru print 0 | grep Serial'], mes: [TS, '# ค้นใน MES ด้วยซีเรียลที่อ่านได้ (ตัวอย่าง)']};
function labEvidence(api, id) {
  const s = LB.s.id;
  if (id === 'dm' || id === 'by') setEv(api, {mode: 'tty', moved: s === 'moved', byid: id === 'by'});
  if (id === 'df' || id === 'ls' || id === 'ps') setEv(api, {mode: 'disk', used: s === 'disk' && !LB.freed ? 100 : 24, file: s === 'disk' && !LB.freed, procs: s === 'disk' && !LB.killed ? 2 : 0, held: false});
  if (id === 'dec' || id === 'sys' || id === 'fru' || id === 'mes') { const eep = s === 'swap' ? 'SW8A1234576' : 'SW8A1234567', lab = s === 'label' ? 'SW8A1234561' : 'SW8A1234567'; setEv(api, {mode: 'src', src: [lab, 'SW8A1234567', eep, 'SW8A1234567'], nsrc: 4}); }
}
function labApplyScene(api) {
  const s = LB.s.id;
  plug(api, s === 'moved' ? '1-4' : '1-2'); T.usb = s === 'moved' ? 1 : 0; applyPos(api);
  M.con = LB.s.c !== 6; M.conOk = s === 'moved' ? LB.fixed : s === 'disk' ? LB.killed : !((s === 'perm' || s === 'baud') && !LB.fixed);
}
async function labDo(api, kind, id) {
  if (!LB || !LB.s || LB.busy) return; LB.busy = true;
  try {
    if (kind === 'look') {
      if (!LB.looked.includes(id)) LB.looked.push(id);
      if (LB.lastTouch) LB.measured = true;
      const [pr, cmd] = LCMD[id];
      if (pr === SW || id === 'fru') M.lan = true; if (id === 'dec' || id === 'sys') M.tlv = true; if (id === 'fru') M.fru = true; if (id === 'mes') M.scp = true;
      hp(api, ['x23htest']);
      await Promise.all([spin(api, 1500), tType(api, pr, cmd, labOut(id))]);
      M.lan = false; M.tlv = false; M.fru = false; M.scp = false; labEvidence(api, id);
      if (id === 'pb' && LB.s.id === 'moved') LB.fixed = true;
      LB.log.push(id);
    } else {
      const s = LB.s.id;
      if (!LB.touched.length) LB.touchedBeforeRead = !RIGHT[LB.s.c].every(c => LB.looked.includes(c));
      LB.touched.push(id); LB.lastTouch = id; LB.measured = false;
      let msg = '', cls = '';
      if (id === 'grp') { msg = s === 'perm' ? 'เพิ่มเข้ากลุ่ม dialout แล้ว logout และ login ใหม่' : 'อยู่กลุ่ม dialout อยู่แล้ว ไม่มีอะไรเปลี่ยน'; if (s === 'perm') LB.fixed = true; }
      else if (id === 'baud') { msg = s === 'baud' ? 'ตั้ง 115200 8N1 แล้ว' : 'ตั้งอยู่แล้ว ไม่มีอะไรเปลี่ยน'; if (s === 'baud') LB.fixed = true; }
      else if (id === 'own') { msg = s === 'moved' ? 'แจ้งเจ้าของสถานีแล้ว ผลรอบนี้ลงเป็น ERROR และทดสอบใหม่' : 'ยังไม่มีหลักฐานว่าเป็นเรื่องชื่อพอร์ต'; if (s === 'moved') LB.owner = true; }
      else if (id === 'scp') { burst(api, 'scp', 3000); msg = s === 'disk' ? 'ส่ง log ที่ต้องเก็บออกไป server แล้ว' : 'ไม่มี log ที่ต้องย้าย'; LB.saved = true; }
      else if (id === 'kill') { if (s === 'disk') { if (!LB.saved) LB.noEvidence = true; LB.killed = true; msg = 'ส่ง SIGTERM แล้วรอสิบวินาที ps ไม่เห็น 4120 และ 4187 แล้ว'; } else msg = 'ไม่มี process 4120 ในเคสนี้'; }
      else if (id === 'rm') { if (s === 'disk') { if (!LB.saved) LB.noEvidence = true; if (!LB.killed) { LB.held = true; msg = 'ลบชื่อไฟล์แล้ว แต่ df ยัง 100% เพราะ process ยังเปิดไฟล์ค้าง'; cls = 'bad'; } else { LB.freed = true; LB.fixed = true; msg = 'ลบไฟล์หลังหยุด process แล้ว พื้นที่คืน'; } } else msg = 'ไม่มีไฟล์ใหญ่ให้ลบในเคสนี้'; }
      else if (id === 'k9') { LB.trap = (LB.trap || []).concat('เริ่มด้วย kill -9 โปรแกรมไม่ได้เก็บกวาดและไม่ได้ปิดไฟล์'); msg = 'kill -9 เป็นทางสุดท้าย ไม่ใช่ทางแรก'; cls = 'bad'; if (s === 'disk') { LB.killed = true; if (LB.held) { LB.freed = true; LB.fixed = true; } } }
      else if (id === 'rmrf') { LB.trap = (LB.trap || []).concat('rm -rf logs/* ทำให้ log ของเครื่องอื่นที่ยังไม่ส่งต่อหายไปด้วย'); msg = 'log ของเครื่องอื่นหายไปด้วย'; cls = 'bad'; }
      else if (id === 'hold') { msg = s === 'swap' ? 'กักทั้ง …567 และ …576 ส่งกลับสถานีโปรแกรม แจ้งหัวหน้าไลน์แล้ว' : 'ยังไม่มีหลักฐานว่ามีเครื่องคู่'; if (s === 'swap') LB.fixed = true; }
      else if (id === 'relab') { msg = s === 'label' ? 'ส่งแก้ฉลากแล้ว ไม่ได้แตะ EEPROM' : 'ฉลากตรงกับ MES อยู่แล้ว'; if (s === 'label') LB.fixed = true; }
      else if (id === 'i2c') { LB.trap = (LB.trap || []).concat('แก้ EEPROM ด้วย i2cset ผิดไบต์เดียวเครื่องอาจบูตผิด platform'); msg = 'ห้ามเขียน EEPROM เอง'; cls = 'bad'; }
      else if (id === 'mesfix') { LB.trap = (LB.trap || []).concat('แก้ MES ให้ตรงกับเครื่อง MES เป็นต้นฉบับ'); msg = 'MES เป็นต้นฉบับ ห้ามแก้ให้ตรงกับเครื่อง'; cls = 'bad'; }
      await spin(api, 1100);
      labApplyScene(api);
      if (s === 'disk' && (id === 'kill' || id === 'rm' || id === 'k9')) setEv(api, {mode: 'disk', used: LB.freed ? 24 : 100, file: !LB.freed, procs: LB.killed ? 0 : 2, held: LB.held && !LB.killed});
      tPush(api, {t: '# ' + msg, c: cls === 'bad' ? 'r' : 'p'}); api.chip(600, 232, msg, cls);
      LB.acts.push(TOUCH.find(t => t[0] === id)[1] + ': ' + msg);
    }
  } finally { LB.busy = false; }
  labStage(api); labCard(api); labB(api); api.side(labSide(api));
}
function labStage(api) { if (!LB || !LB.s) return; const r3 = RIGHT[LB.s.c].every(c => LB.looked.includes(c)); stage(api, LB.verdict >= 0 ? 5 : LB.fixed ? 4 : LB.touched.length ? 3 : r3 ? 2 : LB.looked.length ? 1 : 0); }
function labCard(api) {
  const off = !LB || !LB.s;
  const b = (k, id, t) => `<button data-${k}="${id}" ${off ? 'disabled' : ''} aria-pressed="${!off && (k === 'l' ? LB.looked.includes(id) : k === 't' ? LB.touched.includes(id) : LB.verdict === +id)}">${t}</button>`;
  api.cardA('เลือกคำสั่งถัดไปเอง', off ? 'กดสุ่มเคสใหม่ก่อน' : 'ดูก่อน แตะทีละอย่าง แล้ววัดซ้ำ', `<p class="defnote" style="margin:12px 16px 0"><b>ดู (ยังไม่แตะของ)</b></p><div class="defs">${LOOK.map(([id, t]) => b('l', id, `<span class="x23-mono">${E(t)}</span>`)).join('')}</div>
   <p class="defnote" style="margin:0 16px"><b>แก้หรือส่งต่อ</b></p><div class="defs">${TOUCH.map(([id, t]) => b('t', id, E(t))).join('')}</div>
   <p class="defnote" style="margin:0 16px"><b>สาเหตุคือ</b></p><div class="defs">${VERD.map((t, k) => b('v', k, E(t))).join('')}</div>`);
  api.A.onclick = e => { const t = e.target.closest('[data-l],[data-t],[data-v]'); if (!t || t.disabled) return; if (t.dataset.l) fire(labDo(api, 'look', t.dataset.l)); else if (t.dataset.t) fire(labDo(api, 'touch', t.dataset.t)); else { LB.verdict = +t.dataset.v; labStage(api); labCard(api); labB(api); api.side(labSide(api)); } };
  api.A.oninput = null;
}
const failOf = s => LFAIL[s.id] || FAIL[s.c];
function labB(api) {
  if (!LB || !LB.s) { api.cardB('ใบซ่อม (เขียนเองระหว่างไล่)', 'ตัวอย่าง', '<div class="mes"><table><tbody><tr class="empty"><td colspan="2">ยังไม่มีเคส กดสุ่มเคสใหม่</td></tr></tbody></table></div>'); return; }
  const f = failOf(LB.s).find(l => l.c === 'r').t, ev = [...new Set(LB.log.map(id => LOOK.find(x => x[0] === id)[1]))];
  const row = (k, v) => `<tr><td class="x23-k">${k}</td><td>${v}</td></tr>`, dim = t => `<span class="x23-dim">${t}</span>`;
  api.cardB('ใบซ่อม (เขียนเองระหว่างไล่)', 'ตัวอย่าง', `<div class="mes"><table><tbody>${row('อาการ', E(f.slice(9)))}${row('ข้อมูลที่เก็บ', ev.length ? E(ev.join(', ')) : dim('ยังไม่ได้เก็บ'))}${row('สิ่งที่ทำ', LB.acts.length ? LB.acts.map(E).join('<br>') : dim('ยังไม่ได้ทำ'))}${row('สาเหตุ', LB.verdict >= 0 ? E(VERD[LB.verdict]) : dim('ยังไม่สรุป'))}</tbody></table></div>`);
}
function labSide(api) {
  if (!LB || !LB.s) return `<div class="blk stepc"><h3><i>?</i>ไล่เคสเอง</h3><p>กด <b>สุ่มเคสใหม่</b> แล้วจะได้บรรทัด FAIL หรือ ERROR หนึ่งชุดจากสถานี ให้เลือกคำสั่งถัดไปเองจนชี้ได้ว่าเสียที่ไหน และผลเป็น FAIL ของเครื่องหรือ ERROR ของสถานี</p></div>`;
  const ck = (ok, t, bad) => `<li>${api.res(ok ? 'ทำแล้ว' : bad ? 'พลาด' : 'ยัง', ok ? 'ok' : bad ? 'bad' : 'may')} ${t}</li>`;
  const r3 = RIGHT[LB.s.c];
  let res = '';
  if (LB.verdict >= 0) {
    const ok = LB.verdict === LB.s.v;
    const why = {moved: 'dmesg บอกว่าสาย FTDI กลับมาเป็น ttyUSB2 และเปิดผ่านชื่อ by-id ได้ prompt ปัญหาอยู่ที่ค่าตั้งของสถานี ผลจึงเป็น ERROR และต้องทดสอบใหม่', perm: 'picocom ขึ้น Permission denied และ id ไม่มีกลุ่ม dialout เพิ่มกลุ่มแล้วต้อง login ใหม่', baud: 'เปิดพอร์ตได้แต่ตัวอักษรเพี้ยน แปลว่าสายต่อถึงกันแล้ว เหลือแค่ความเร็วไม่ตรง', disk: 'df เต็ม 100% ไฟล์ log เดียว 171G และ ps เห็น picocom ตัวลูกยังถือ ttyUSB0 ต้องหยุด process ก่อนลบ ผล soak ที่ log ขาดต้องเริ่มใหม่', swap: 'ฉลาก MES และ FRU ตรงกัน ผิดที่ EEPROM ที่เดียว และ MES ของ …576 มี MAC ชุดเดียวกับใน EEPROM จึงต้องกักทั้งสองเครื่อง', label: 'EEPROM กับ MES ตรงกันที่ …567 ส่วนซีเรียลบนฉลาก …561 ไม่มีใน MES จึงส่งแก้ฉลาก ไม่ต้องแตะ EEPROM'}[LB.s.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'สรุปถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : 'กลับไปอ่านหลักฐานบนจอและแผงมุมขวาบนอีกครั้ง ข้อความ FATAL ของ picocom แหล่งไหนไม่ตรง หรือใครถือพอร์ตอยู่'}</p></div>`;
  }
  const traps = [LB.touchedBeforeRead && 'แก้ก่อนอ่านครบสามคำสั่ง', LB.noEvidence && 'หยุด process หรือลบไฟล์ก่อนเก็บหลักฐานออกไป server', LB.held && !LB.killed && 'ลบไฟล์ที่ process ยังเปิดอยู่ df จึงไม่ลด', ...(LB.trap || [])].filter(Boolean);
  return `<div class="blk stepc"><h3><i>${LB.s.c}</i>เคสนี้: ${E(failOf(LB.s).find(l => l.c === 'r').t.slice(15))}</h3><p>อ่านก่อนแก้ แก้ทีละอย่าง วัดซ้ำ แล้วเลือกสาเหตุใต้การ์ด</p></div>
   <div class="blk"><ul class="x23-ck">${ck(r3.every(c => LB.looked.includes(c)), 'สามคำสั่งแรกของเคสนี้: ' + r3.map(c => LOOK.find(x => x[0] === c)[1]).join(', '))}${LB.s.c === 5 ? ck(LB.saved, 'เก็บ log ออกไปก่อนลบ', LB.noEvidence) : ''}${ck(LB.fixed && LB.measured, 'วัดซ้ำหลังแก้', false)}</ul></div>
   ${traps.length ? `<div class="blk miss"><h4>พลาดแล้ว</h4><ul>${traps.map(t => `<li>${E(t)}</li>`).join('')}</ul></div>` : ''}${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-23',
  title: 'ไล่ของเสีย เคส 4–6 และลำดับไล่ทั่วไป',
  sub: 'บางครั้งตัวที่เสียคือ tester เอง ต้องแยก **ERROR ของสถานี** ออกจาก **FAIL ของเครื่อง** แล้วใช้ลำดับไล่เดียวกันกับทุกอาการ',
  cap: 'ซีเรียล MAC PID ขนาดไฟล์ และเวลาทั้งหมดเป็นตัวอย่าง แบบฟอร์มใบซ่อมและขั้นตอนจริงให้ถามพี่ที่หน้างาน',
  alt: 'tester-07 มีช่อง USB ด้านหน้า สาย FTDI ไปช่อง console ของสวิตช์ SW-800 ที่เปิดฝา เห็นชิป EEPROM ฉลากหน้าเครื่อง BMC และ FRU มีจอเทอร์มินัล แผงหลักฐานหกขั้น และภาพขยายด้านล่างซ้าย',
  view: [1040, 610],
  css: `
#scene .x23-tb{fill:#1d2328;stroke:#0d1013}#scene .x23-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x23-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x23-tl.p{fill:#9fe3b5!important}#scene .x23-tl.r{fill:#ff8a8a!important}#scene .x23-tl.g{fill:#7ee0a0!important}#scene .x23-tl.y{fill:#f4c64e!important}#scene .x23-tl.d{fill:#9fb0bf!important}
#scene .x23-evb,#scene .x23-inb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x23-stg rect{fill:var(--soft);stroke:var(--line);stroke-width:1}#scene .x23-stg text{font:600 11.5px var(--sans);fill:var(--ink2)!important}
#scene .x23-stg.done rect{fill:var(--gsoft);stroke:var(--g)}#scene .x23-stg.done text{fill:var(--g)!important}
#scene .x23-stg.on rect{fill:var(--y);stroke:var(--y)}#scene .x23-stg.on text{fill:#3a2900!important}
#scene .x23-et{font:600 12.5px var(--mono)}#scene .x23-et.r{fill:var(--r)!important}#scene .x23-et.g{fill:var(--g)!important}
#scene .x23-es{font:500 11px var(--mono);fill:var(--ink2)!important}#scene .x23-es.r{fill:var(--r)!important}#scene .x23-es.w{fill:#fff!important}
#scene .x23-fl{font:600 11px var(--sans)}
#scene .x23-eb{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x23-eb.ok{fill:var(--gsoft);stroke:var(--g)}#scene .x23-eb.bad{fill:var(--rsoft);stroke:var(--r)}#scene .x23-eb.may{fill:var(--ysoft);stroke:var(--y)}#scene .x23-eb.on{fill:var(--y);stroke:var(--y)}
#scene .x23-ar{stroke:var(--ink2);stroke-width:2}
#scene .x23-dfill{fill:#2ab3c6}#scene .x23-dfill.full{fill:var(--r)}#scene .x23-dfile{fill:#8a1f1f}
#scene .x23-hold{stroke:var(--r);stroke-width:2.4;stroke-dasharray:6 4}
#scene .x23-icab{stroke:#1a1a1a;stroke-width:8;stroke-linecap:round}
#scene .x23-chipc rect{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.2}#scene .x23-chipc text{font:600 12px var(--sans);fill:var(--blue)!important}
#scene .x23-dot{opacity:0}#scene .x23-dot.on{opacity:1}
#scene .x23-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x23-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}#scene .x23-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}#scene .x23-dot.b{fill:#7fb2ff;stroke:#1b4f8a;stroke-width:1}
#scene .x23-blade{stroke:#aab2ba;stroke-width:3.2;stroke-linecap:round}#scene .x23-ring{fill:#15181b;stroke:#5c6167;stroke-width:1}
#scene .x23-trace{fill:none;stroke:#d8b45a;stroke-width:1.4;stroke-dasharray:3 3;opacity:.75}
#scene .x23-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}
#scene .x23-usbc{fill:none;stroke:#1a1a1a;stroke-width:3.6;stroke-linejoin:round;stroke-linecap:round;transition:opacity .4s}
#scene .x23-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x23-hl.on{opacity:1}
#scene .x23-ehl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x23-ehl.on{opacity:1}
#scene .nm{font:600 13.5px var(--mono)}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x23-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x23-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x23-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}#scene .x23-usb{fill:#1b1d20;stroke:#2e6fd8;stroke-width:1.2}
#scene .x23-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x23-scrl{stroke:#9fe3b5;stroke-width:1.4;opacity:.8}
#scene .x23-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene .x23-lbl{fill:#f4f4f0;stroke:#9aa0a6;stroke-width:.8}#scene .x23-lbt{font:600 9px var(--mono);fill:#222!important}
#scene .x23-tag{font:700 10px var(--mono);fill:#14171a!important}#scene .x23-tagb{fill:#f4f4f0;stroke:#555;stroke-width:.7}
#scene #x23ichk{transition:opacity .4s}
.x23-hot{color:var(--r);font-weight:700}.x23-dim{color:var(--ink2)}.x23-k{white-space:nowrap}.x23-mono{font:500 13px var(--mono)}
.x23-lab{align-self:center;font-size:13.5px;color:var(--ink2)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px 10px;font-size:14px}.sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.fin{display:grid;gap:8px;padding:12px 16px 0}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x23-ser{display:grid;grid-template-columns:1fr auto;gap:8px 12px;padding:12px 16px 10px;align-items:end}
.x23-ser label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x23-ser input{height:38px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x23-ser span{font:500 13px var(--mono);padding-bottom:9px}
.x23-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'เคส 4 console เงียบ',
      say: ['เคสที่สี่ สถานีขึ้น FAIL ขั้น console_login เพราะรอคำว่า login นานหกสิบวินาทีแล้วไม่เห็น ดูบรรทัดแรกบนจอเทอร์มินัล ซึ่งสถานีเขียนชื่อพอร์ต /dev/ttyUSB0 ไว้ตายตัว',
        'แต่ ssh เข้าเครื่องได้ แปลว่าเครื่องบูตแล้ว ปัญหาจึงอยู่ทางสาย console เราจึงไล่ที่ tester ก่อน และยังไม่ต้องแตะ DUT',
        'คำสั่งแรกคือ dmesg กรองคำว่า ttyUSB ได้ว่าสาย FTDI ถูกถอดออกจาก ttyUSB0 แล้วกลับมาเป็น ttyUSB2 ที่ช่อง USB 1-4 ดูภาพขยายด้านล่างซ้ายที่สายถูกย้ายช่อง',
        'คำสั่งที่สองคือดูชื่อใน /dev/serial/by-id ซึ่งผูกกับซีเรียลของชิปในสาย ชื่อนี้จึงคงเดิมไม่ว่าจะเสียบช่องไหน และตอนนี้ชี้ไปที่ ttyUSB2',
        'คำสั่งที่สามคือ id ดูว่าผู้ใช้อยู่ในกลุ่ม dialout หรือไม่ ถ้าไม่อยู่ picocom จะขึ้น Permission denied ในตัวอย่างนี้อยู่ในกลุ่มแล้ว',
        'ข้อความของ picocom บอกสาเหตุตรง ๆ ถ้าขึ้น No such file or directory แปลว่าเลข ttyUSB เปลี่ยน ถ้าตัวอักษรเพี้ยนแปลว่า baud ไม่ตรง และถ้าจอว่างให้กด Enter แล้วดูว่าเสียบผิดช่องหรือไม่ เพราะช่อง console กับช่อง mgmt หน้าตาเหมือนกัน',
        'เมื่อเปิด picocom ผ่านชื่อใน by-id ก็ได้ prompt ทันที สาเหตุจึงอยู่ที่ค่าตั้งของสถานีที่ใช้เลข ttyUSB0 ตายตัว',
        'ผลรอบนี้เป็น ERROR ของสถานี ไม่ใช่ FAIL ของเครื่อง และการเปลี่ยนค่าตั้งให้ใช้ชื่อ by-id ต้องผ่านเจ้าของสถานี ห้ามแก้เอง'],
      p: 'ssh เข้าได้แปลว่าเครื่องบูตแล้ว ปัญหาอยู่ทางสาย console ให้ไล่ที่ tester ก่อนด้วย **dmesg, by-id แล้วจึง id** เลข ttyUSB เปลี่ยนได้ทุกครั้งที่ถอดเสียบ สคริปต์ควรใช้ `/dev/serial/by-id` และผลรอบนี้เป็น **ERROR ของสถานี**',
      photos: [{f: 'uart_cable.jpg', t: 'สาย USB-serial ชิป FTDI ปลายหนึ่งเป็น USB อีกปลายเป็นหัว 6 ขา ชิปในสายมีซีเรียลที่ชื่อใน by-id ใช้อ้างอิง'}, {f: 'console_cable.jpg', t: 'สาย console หัว RJ45 หน้าตาเหมือนหัวแลน จึงเสียบผิดช่องระหว่าง console กับ mgmt ได้ง่าย'}],
      kv: [['No such file or directory', 'เลข ttyUSB เปลี่ยน ใช้ชื่อใน by-id'], ['Permission denied', 'ไม่อยู่กลุ่ม dialout เพิ่มกลุ่มแล้ว login ใหม่'], ['cannot lock', 'มีโปรแกรมอื่นเปิดพอร์ตค้าง หาแล้วปิดให้ถูกตัว'], ['ตัวอักษรเพี้ยน', 'baud ไม่ตรง ตั้ง 115200 8N1']],
      mis: ['เปิด picocom ค้างไว้ตอนปล่อยให้สถานีทดสอบ สถานีจะ lock พอร์ตไม่ได้'],
      q: {q: 'ssh เข้า DUT ได้ แต่สถานีรอ login ทาง console จน TIMEOUT ควรไล่ที่ไหนก่อน', o: ['เปลี่ยนบอร์ดของ DUT', 'ที่ tester ด้วย dmesg, by-id และ id', 'รีบูต DUT ไปเรื่อย ๆ'], a: 1, w: 'ssh เข้าได้แปลว่าเครื่องบูตแล้ว ปัญหาจึงอยู่ทางสาย console ฝั่ง tester'}},
    {t: 'เคส 5 tester ดิสก์เต็ม',
      say: ['เคสที่ห้า เช้านี้ tester-07 ค้าง เสียบเครื่องใหม่แล้วกดเริ่ม ขั้นแรกก็ไม่ผ่าน log บอกว่าตอนตีสองมี No space left on device และเช้านี้สถานี lock พอร์ต ttyUSB0 ไม่ได้',
        'คราวนี้ปัญหาอยู่ที่ tester ไม่ใช่ DUT เราไล่ด้วย df แล้ว du แล้ว ls -lhS คำสั่งแรกคือ df ซึ่งบอกว่าดิสก์ใช้ไปร้อยเปอร์เซ็นต์ ดูแถบดิสก์ที่มุมขวาบนซึ่งเต็มจนสุด',
        'du บอกว่าโฟลเดอร์ logs กินที่เกือบทั้งหมด และ ls -lhS ซึ่งเรียงไฟล์จากใหญ่ไปเล็ก เจอไฟล์ log ของ soak เครื่องเดียวที่ใหญ่ถึงหนึ่งร้อยเจ็ดสิบเอ็ดกิกะไบต์',
        'คำสั่งถัดไปคือ ps ซึ่งแสดงเลข process เวลาที่รันมา และสถานะ เจอ run_soak.py ที่รันมาหนึ่งวันสิบแปดชั่วโมง และลูกของมันคือ picocom ที่ยังถือ ttyUSB0 อยู่ เช้านี้สถานีจึง lock พอร์ตไม่ได้',
        'แก้ตามลำดับ เริ่มจากเก็บหลักฐานก่อน โดยคัดลอกหน้าจอหรือใช้ scp ส่งออกไปที่ server เพราะดิสก์เต็มจนเขียนไฟล์ใหม่ไม่ได้',
        'จากนั้นหยุด process ก่อนลบไฟล์ โดยส่ง kill 4120 ซึ่งเป็น SIGTERM แล้วรอสิบวินาที ถ้ายังอยู่จึง kill ตัวลูก และใช้ kill -9 เป็นทางสุดท้ายเท่านั้น',
        'เหตุที่ต้องหยุด process ก่อน เพราะถ้าลบไฟล์ตอนที่ process ยังเปิดไฟล์ค้างอยู่ df จะยังเป็นร้อยเปอร์เซ็นต์ พื้นที่ไม่คืนจนกว่าจะปิดไฟล์ ซึ่งดูได้ด้วย lsof +L1',
        'ถามเจ้าของงานว่า log ไหนต้องเก็บ ส่งออกก่อนแล้วจึงลบ แล้วตรวจซ้ำว่า df มีที่ว่าง ไม่มี process ค้าง และ ttyUSB0 ว่าง ผล soak ที่ log ขาดต้องเริ่มใหม่ และป้องกันด้วย RotatingFileHandler ที่ตั้ง maxBytes กับ backupCount'],
      p: 'ดิสก์เต็มให้ไล่ **df, du แล้วจึง ls -lhS** หาไฟล์ใหญ่ แล้วใช้ `ps -eo pid,etime,stat,cmd` หา process ค้าง เก็บหลักฐานก่อน แล้ว **หยุด process ก่อนลบไฟล์** ผล soak ที่ log ขาดต้องเริ่มใหม่',
      photos: [],
      kv: [['etime 1-18:22:07', '1 วัน 18 ชั่วโมง 22 นาที 7 วินาที'], ['STAT R หรือ S', 'kill ได้'], ['STAT D', 'รอ I/O ที่ขัดไม่ได้ kill -9 ก็ไม่หาย ต้องรอหรือรีบูต tester'], ['STAT Z', 'จบแล้ว process แม่ยังไม่เก็บ จัดการที่ process แม่']],
      mis: ['`rm -rf /opt/station/logs/*` log ของเครื่องอื่นที่ยังไม่ส่งต่อหายไปด้วย', 'เริ่มด้วย `kill -9` หรือ kill process ของช่องอื่นที่กำลังทดสอบ ให้ดู `--sn` `--slot` ในบรรทัด ps ก่อน', 'ลบไฟล์ใน /var/log/journal ด้วยมือ ใช้ `journalctl --vacuum-...` เท่านั้น'],
      q: {q: 'ลบไฟล์ log 171G แล้ว แต่ df -h / ยังขึ้น 100% เพราะอะไร', o: ['ดิสก์เสีย', 'process ยังเปิดไฟล์ค้างอยู่ พื้นที่จึงยังไม่คืน', 'ต้องรีบูต tester ทุกครั้ง'], a: 1, w: 'Linux คืนพื้นที่เมื่อไม่มีใครเปิดไฟล์นั้นแล้ว จึงต้องหยุด process ก่อนลบ'}},
    {t: 'เคส 6 EEPROM ไม่ตรง MES',
      say: ['เคสที่หก สถานี FAIL ขั้น eeprom_check เพราะซีเรียลที่สแกนจากฉลากคือ SW8A1234567 แต่ใน EEPROM เป็น SW8A1234576 ดูสองหลักท้ายในภาพขยายที่สลับกัน',
        'คำถามแรกที่มือใหม่มักถามคือเขียนค่าใน EEPROM ให้ตรงเลยได้ไหม คำตอบคือห้ามเขียนเอง ต้องรู้ก่อนว่าผิดที่ไหน แล้วให้สถานีโปรแกรมที่อนุมัติแล้วเป็นคนเขียน',
        'คำสั่งแรกคือ decode-syseeprom ซึ่งอ่านซีเรียลกับ base MAC ออกมาตรง ๆ และคำสั่งที่สองคือ show platform syseeprom ซึ่งบรรทัดท้ายบอกว่า checksum valid',
        'checksum valid บอกแค่ว่าข้อมูลไม่เสียหายและเขียนครบ แต่ไม่ได้บอกว่าข้อมูลนั้นเป็นของเครื่องนี้',
        'คำสั่งที่สามคือ fru print ของ BMC ซึ่งเป็นข้อมูลชุดที่สองที่เขียนแยกกัน ในตัวอย่างนี้ตรงกับฉลาก',
        'เมื่อเทียบสี่แหล่ง คือฉลาก MES TlvInfo EEPROM และ FRU ของ BMC สามแหล่งตรงกัน และผิดที่ EEPROM ที่เดียว ความผิดจึงเกิดตอนโปรแกรม EEPROM ดูกล่องสี่กล่องที่มุมขวาบน',
        'ค้นใน MES ด้วยซีเรียลที่อ่านได้ ได้ MAC ชุดเดียวกับใน EEPROM แปลว่าเครื่องนี้ได้ข้อมูลทั้งชุดของอีกเครื่องไป ต้องตามหาเครื่องคู่ แล้วกักทั้งสองเครื่องและแจ้งหัวหน้าไลน์',
        'MES เป็นต้นฉบับ เครื่องต้องตรงกับ MES จึงห้ามแก้ MES ให้ตรงกับเครื่อง ห้ามสลับฉลาก และห้ามแก้ EEPROM ด้วย i2cset เพราะผิดไบต์เดียวเครื่องอาจบูตผิด platform'],
      p: 'เทียบ **สี่แหล่ง** คือฉลาก MES TlvInfo EEPROM และ FRU ของ BMC แหล่งที่ไม่ตรงคือจุดที่ผิด **checksum valid** บอกแค่ว่าข้อมูลไม่เสีย ไม่ได้บอกว่าเป็นของเครื่องนี้ และ MES เป็นต้นฉบับ',
      photos: [],
      kv: [['ตรงกับอีกเครื่องใน MES ทั้งชุด', 'สลับเครื่องตอนโปรแกรม กักทั้งคู่ แจ้งหัวหน้าไลน์'], ['หลักสลับ ไม่มีซีเรียลนั้นใน MES', 'พิมพ์ผิดตอนป้อนมือ ส่งกลับสถานีโปรแกรม'], ['checksum invalid หรือ Serial FFFF', 'ข้อมูลเสียหรือยังไม่เคยโปรแกรม ไม่ผ่าน'], ['EEPROM ตรง MES แต่ฉลากไม่ตรง', 'ส่งแก้ฉลาก ไม่ต้องแตะ EEPROM']],
      mis: ['แก้ EEPROM ด้วย `i2cset` หรือสคริปต์เขียนเอง ผิดไบต์เดียวเครื่องอาจบูตผิด platform', 'แก้ MES ให้ตรงกับเครื่อง หรือสลับฉลากระหว่างสองเครื่อง'],
      q: {q: 'ฉลาก MES และ FRU เป็น …567 แต่ EEPROM เป็น …576 และ checksum valid ผิดที่ไหน', o: ['ผิดที่ฉลาก', 'ผิดตอนโปรแกรม EEPROM', 'ไม่ผิด เพราะ checksum valid'], a: 1, w: 'สามแหล่งตรงกัน แหล่งที่ไม่ตรงคือจุดที่ผิด และ checksum บอกแค่ว่าข้อมูลไม่เสีย'}},
    {t: 'ลำดับไล่ทั่วไปและใบซ่อม',
      say: ['หกเคสที่ผ่านมาเดินลำดับเดียวกัน และลำดับนี้ใช้กับอาการที่ไม่มีในบทได้ด้วย ดูแผนภาพลำดับไล่เก้าขั้นที่มุมขวาบน',
        'เริ่มจากอ่านบรรทัด FAIL ให้จบ แล้วถามก่อนว่าปัญหาอยู่ที่ tester หรือที่ DUT ถ้าอยู่ที่ tester ผลจะเป็น ERROR ของสถานี ไม่ใช่ FAIL ของเครื่อง',
        'ต้องแยกให้ออก เพราะปัญหาของ tester ไม่ใช่ของเสียในเครื่อง แต่ทำให้ผลรอบนั้นใช้ไม่ได้และต้องทดสอบใหม่ ดูเคสสี่และเคสห้าที่ไปอยู่ในกล่อง ERROR ของสถานีในภาพขยาย',
        'ต่อมาเก็บหลักฐานก่อนแตะของ เพราะค่าที่ล้างหรือเหตุการณ์ที่ปนกันแล้วเอากลับมาไม่ได้ แล้วพิมพ์สามคำสั่งแรกเพื่อดูว่าระบบเห็นอะไร และเทียบกับของดี',
        'จากนั้นสลับทีละอย่างแล้ววัดซ้ำ ถ้าอาการตามของที่สลับไป ชิ้นนั้นคือตัวเสีย เมื่อแก้หนึ่งอย่างแล้วให้ทดสอบซ้ำให้ครบขั้น ถ้าไม่ผ่านก็วนกลับไปสลับอย่างถัดไป',
        'ถ้าติดอยู่เกินสามสิบนาทีให้ถามพี่ และถึงอาการจะหายเองก็ต้องลงใบซ่อม',
        'ใบซ่อมต้องเขียนให้คนถัดไปตรวจซ้ำได้ เพราะเขาไม่ได้ยืนดูหน้าจอกับเรา เช่นอย่าเขียนแค่ว่าพอร์ตเสีย แต่ให้เขียนว่า Ethernet128 พอร์ต 17 Oper down และ RX5Power เป็น -inf ดูการ์ดใบซ่อมด้านล่างที่เปลี่ยนทีละบรรทัด',
        'จำสามข้อไว้ คือเก็บหลักฐานก่อนแตะของ สลับทีละอย่าง และแยก FAIL ของเครื่องออกจาก ERROR ของสถานี'],
      p: '**เก็บหลักฐานก่อนแตะของ** **สลับทีละอย่าง** แล้ววัดซ้ำ และแยก **FAIL ของ DUT** ออกจาก **ERROR ของสถานี** ติดเกิน 30 นาทีให้ถามพี่ และใบซ่อมทุกบรรทัดต้องมีชื่อหรือตัวเลขที่ตรวจซ้ำได้',
      photos: [],
      kv: [['ปัญหาที่ tester', 'ERROR ของสถานี ผลรอบนั้นใช้ไม่ได้ ทดสอบใหม่'], ['อาการตามของที่สลับ', 'ชิ้นนั้นเสีย'], ['ติดเกิน 30 นาที', 'ถามพี่'], ['หายเอง', 'ก็ต้องลงใบซ่อม']],
      mis: ['เปลี่ยนหลายอย่างพร้อมกัน แล้วไม่รู้ว่าอะไรแก้', 'เขียนใบซ่อมว่า "พอร์ตเสีย" หรือ "รีบูตแล้วผ่าน" คนถัดไปต้องเดา'],
      q: {q: 'ดิสก์ของ tester เต็มจนขั้น console_login ไม่ผ่าน ผลของเครื่องรอบนั้นควรลงว่าอะไร', o: ['FAIL ของเครื่อง', 'ERROR ของสถานี แล้วทดสอบใหม่', 'PASS เพราะเครื่องไม่ได้เสีย'], a: 1, w: 'ปัญหาของ tester ไม่ใช่ของเสียในเครื่อง แต่ทำให้ผลรอบนั้นใช้ไม่ได้'}}
  ],
  draw(api) {
    I = api.iso(K, OX, OY);
    const {P, fy, fx, text, line, path, cbox, ic, pts} = I;
    const hl = (id, a) => `<polygon class="x23-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-8, 18, -2, 14);
    // tester-07 (front face y = 13.4 carries the USB ports)
    s += cbox(-6.5, 10, 0, 3.4, 3.4, 1.2, '#c9cdd2');
    for (const u in USB) { s += fy(13.4, USB[u] - .25, USB[u] + .25, .5, .75, 'x23-usb'); }
    s += `<ellipse id="x23diskled" cx="${P(-3.6, 13.4, 1)[0].toFixed(1)}" cy="${P(-3.6, 13.4, 1)[1].toFixed(1)}" rx="3" ry="2" style="fill:#36d46f"/>`;
    s += cbox(-6, 10.3, 1.2, .35, 2.4, 1.5, '#2a2e33') + fx(-5.65, 10.45, 12.55, 1.35, 2.55, 'x23-scr');
    for (let k = 0; k < 3; k++) s += line([-5.64, 10.8, 2.3 - k * .35], [-5.64, 11.7 + (k % 2) * .6, 2.3 - k * .35], 'x23-scrl');
    s += text(-4.4, 13.4, 0, 'tester-07', 'nm', 36) + hl('x23htest', rect3(-6.7, 9.8, -2.9, 13.6, 1.25)) + hl('x23husb', rect3(-6.3, 13.2, -4, 13.8, .8));
    // switch
    s += cbox(0, 0, 0, 16, 8, .3, '#4a5058') + cbox(.25, .2, .3, 15.5, 7.4, .06, '#1f6b3a');
    for (let i = 0; i < 4; i++) {
      const x = .4 + i * 2.6;
      s += cbox(x, .2, .3, 2.3, 1.7, 1.25, '#2b2f34');
      const [cx, cy, cz] = fanC(i), ring = Array.from({length: 18}, (_, k) => [cx + .74 * Math.cos(k / 18 * 6.283), cy + .74 * Math.sin(k / 18 * 6.283), cz]);
      s += `<polygon class="x23-ring" points="${pts(ring)}"/>`;
      for (let b = 0; b < 3; b++) s += `<line class="x23-blade" id="x23f${i}${b}"/>`;
    }
    for (let j = 0; j < 2; j++) { const x = 12.6 + j * 1.7; s += cbox(x, .2, .3, 1.5, 4.6, 1.05, '#a9b0b7') + text(x + .75, 4.8, 1.35, 'PSU' + (j + 1), 'x23-lb', 14); }
    s += path(TLV, 'x23-trace') + path(FRUP, 'x23-trace');
    s += cbox(.8, 2.6, .36, 3.4, 2.6, .1, '#17572f') + ic(1.7, 3.1, 1.7, 1.5, 'CPU', {z: .46, pins: 8, quad: true});
    s += ic(5.3, 3.3, .9, .6, '', {z: .36, pins: 4}) + text(5.75, 3.3, .5, 'TlvInfo EEPROM', 'x23-lb', -12) + hl('x23heep', rect3(5.1, 3.1, 6.4, 4.1, .5));
    s += cbox(6.6, 2.9, .36, 4.2, 3.4, .2, '#2b2f34');
    for (let k = 0; k < 9; k++) s += cbox(6.8 + k * .44, 3.05, .56, .12, 3.1, .55, '#b9bfc6');
    s += text(8.7, 4.6, 1.2, 'ชิปสวิตช์', 'x23-lb', -6);
    s += ic(1.2, 5.8, 1.1, 1.1, 'BMC', {z: .36, pins: 6, quad: true, fs: 8}) + hl('x23hbmc', rect3(1, 5.6, 2.5, 7.1, .6));
    s += ic(4.3, 6.0, .6, .4, '', {z: .36, pins: 4}) + text(4.6, 6.4, .5, 'FRU', 'x23-lb', 14) + hl('x23hfru', rect3(4.1, 5.8, 5.1, 6.6, .55));
    s += cbox(0, 7.7, .3, 16, .3, .95, '#3a3f45');
    s += fy(8, .9, 1.9, .45, 1.05, 'x23-rj') + fy(8, 2.3, 3.3, .45, 1.05, 'x23-rj');
    for (let k = 0; k < 8; k++) s += fy(8, 5.2 + k * 1.3, 6.3 + k * 1.3, .45, 1.1, 'x23-port');
    s += text(1.4, 8, 1.3, 'MGMT', 'x23-lb', -4) + text(2.8, 8, 1.3, 'CON', 'x23-lb', -4);
    s += hl('x23hmgmt', rect3(.8, 7.9, 2, 8.6, .4)) + hl('x23hcon', rect3(2.2, 7.9, 3.4, 8.6, .4));
    s += fy(8.01, 3.6, 4.9, .5, 1.0, 'x23-lbl') + text(4.25, 8.01, .7, 'SN', 'x23-lbt', 2) + hl('x23hlbl', rect3(3.5, 8, 5, 8.05, 1.15).map(([x, y, z], i) => [x, y, i < 2 ? .4 : 1.1]));
    s += `<text class="nm" x="1030" y="596" text-anchor="end">SW-800 (DUT)</text><text class="sb" x="1030" y="578" text-anchor="end">BMC 10.0.7.13</text>`;
    // cables: LAN (ssh/ipmitool) and the FTDI console cable, one copy per USB port it can sit in
    s += path([[-3.1, 11, .5], [-1, 11, .03], [1.4, 9.6, .03], [1.4, 8, .6]], 'x23-cab');
    for (const u in USB) s += `<g id="x23ftdi_${u.replace('-', '')}" style="opacity:${u === '1-2' ? 1 : 0}">${path(FTDI(u), 'x23-usbc')}</g>`;
    s += `<g id="x23in"></g>`;
    for (let i = 0; i < 24; i++) s += `<circle class="x23-dot" id="x23d${i}" r="4.4"/>`;
    for (let i = 0; i < 8; i++) s += `<circle class="x23-dot" id="x23i${i}" r="5"/>`;
    // terminal
    const [mx, my] = P(-5.65, 11.5, 2.6);
    s += `<path class="x23-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 200},${TM.y + TM.n * TM.lh + 32}"/>`;
    s += `<rect class="x23-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x23-tt" x="${TM.x + 12}" y="${TM.y + 17}">tester-07 (ssh เข้า sw800 ได้ทั้งสองหน้าต่าง) ตัวอย่าง</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x23-tl" id="x23t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    // evidence panel
    s += `<rect class="x23-evb" x="${EVB.x}" y="${EVB.y}" width="${EVB.w}" height="${EVB.h}" rx="6"/><rect class="x23-ehl" id="x23hev" x="${EVB.x - 3}" y="${EVB.y - 3}" width="${EVB.w + 6}" height="${EVB.h + 6}" rx="8"/>`;
    STG.forEach((t, i) => { const x = EVB.x + 7 + i * 70; s += `<g class="x23-stg" id="x23st${i}"><rect x="${x}" y="${EVB.y + 8}" width="66" height="28" rx="4"/><text x="${x + 33}" y="${EVB.y + 27}" text-anchor="middle">${t}</text></g>`; });
    s += `<g id="x23ev"></g>`;
    return s;
  },
  init(api) { evRender(api); },
  before(api, k) {
    resetScene(api); inRender(api, ['usb', 'disk', 'eeprom', 'sort'][k]); frame(api, 0);
    tSet(api, [{t: TS + ' ', c: 'p'}]);
    con = {msg: 'nofile', moved: true, cfg: 'tty'}; dk = {et: '1-18:22:07', st: 'S', order: ''}; ee = {s: ['SW8A1234567', 'SW8A1234567', 'SW8A1234576', 'SW8A1234567'], chk: 'valid', mac: 'ok', mes: 'pair'}; mins = 20; fixd = [false, false, false, false, false];
    setEv(api, {mode: 'none', moved: false, byid: false, flow: -1});
    if (k < 3) repB(api, [4, 5, 6][k], 0); else vagueB(api);
  },
  step(api, k) { CARDS[k](api); setEv(api, {mode: 'none'}); },
  async play(api, k) {
    await ambient(api);
    M.lan = false; M.scp = false; M.tlv = false; M.fru = false; frame(api, 0); api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x23htest']); api.chip(600, 232, 'กดสุ่มเคสใหม่ แล้วอ่านบรรทัด FAIL หรือ ERROR'); fire((async () => { M.lan = true; await spin(api, 4500); M.lan = false; frame(api, 0); })()); }
      if (i === 1) { hp(api, ['x23hev']); api.chip(600, 232, 'ดูก่อน: สามคำสั่งที่ตรงกับอาการ'); fire(spin(api, 4500)); }
      if (i === 2) { hp(api, ['x23husb', 'x23heep']); api.chip(600, 232, 'แก้ทีละอย่าง แล้ววัดซ้ำ', 'may'); fire(spin(api, 4500)); }
      if (i === 3) { hp(api, []); api.chip(600, 232, 'เลือกสาเหตุ แล้วดูผลด้านขวา'); fire(spin(api, 3500)); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ไล่เคสเอง', run: 'สุ่มเคสใหม่',
    photos: [{f: 'uart_cable.jpg', t: 'ถ้าเคสเป็น console ให้ดูว่าสาย USB-serial แบบนี้เสียบอยู่ช่อง USB ไหนของ tester'}, {f: 'console_cable.jpg', t: 'ถ้าจอว่าง ให้ดูว่าหัว RJ45 ของสาย console เสียบช่อง CON จริง ไม่ใช่ช่อง MGMT'}],
    say: ['ในห้องทดลองนี้ ให้กดสุ่มเคสใหม่ แล้วเราจะได้บรรทัด FAIL หรือ ERROR จากสถานี ซึ่งอาจเป็นเรื่อง console ดิสก์ของ tester หรือ EEPROM',
      'เริ่มจากกดคำสั่งในกลุ่มดูก่อน อย่างน้อยสามคำสั่งที่ตรงกับอาการ แล้วอ่านผลบนจอเทอร์มินัลและแผงหลักฐานที่มุมขวาบน',
      'จากนั้นจึงแก้หรือส่งต่อทีละอย่าง และหลังแก้ทุกครั้งให้วัดซ้ำด้วยคำสั่งเดิม ระวังปุ่มที่ห้ามกด เช่น kill -9 ทันที หรือแก้ EEPROM เอง',
      'สุดท้ายเลือกสาเหตุ ซึ่งบอกด้วยว่าผลเป็น FAIL ของเครื่องหรือ ERROR ของสถานี ด้านขวาจะบอกว่าเราพลาดตรงไหน'],
    enter(api) {
      resetScene(api); inRender(api, 'none'); frame(api, 0); LB = null;
      tSet(api, [{t: TS + ' ', c: 'p'}]); setEv(api, {mode: 'none'});
      labCard(api); labB(api); api.side(labSide(api));
    },
    async go(api) {
      resetScene(api);
      const s = SCN[Math.floor(Math.random() * SCN.length)];
      LB = {s, looked: [], touched: [], acts: [], log: [], verdict: -1, fixed: false, saved: false, killed: false, freed: false, held: false, measured: false, lastTouch: null, busy: false, trap: []};
      setEv(api, {mode: 'none'}); inRender(api, {4: 'usb', 5: 'disk', 6: 'eeprom'}[s.c]);
      if (s.c === 6) { const a = api.q('#x23ilab'), b = api.q('#x23iee'); if (s.id === 'label') { if (a) { a.textContent = '61'; a.style.fill = '#c0392b'; } if (b) { b.textContent = '67'; b.style.fill = '#fff'; } } }
      labApplyScene(api); labCard(api); labB(api); api.side(labSide(api));
      tSet(api, [{t: '# เคสใหม่ (ตัวอย่าง)', c: 'p'}]);
      for (const l of failOf(s)) { await spin(api, 600); tPush(api, l); }
      stage(api, 0);
      api.chip(600, 232, 'อ่านบรรทัด FAIL แล้วเลือกคำสั่งในการ์ด');
      await spin(api, 2500);
    }
  }
});
}
