/* เครื่องมือทดสอบ เล่ม 4 · หน้า 16 ลำดับลงเฟิร์มแวร์ในไลน์
   Facts: TestBench/handbook/summary5/p16_fw_line.py (8 steps, stop where it fails, verify vs running version, dmidecode / ipmitool mc info /
   Redfish FirmwareInventory, CPLD/FPGA register, expected values from the model file, csv append 'a' vs 'w', ISO time, log fields).
   The page says the order is general practice built from pages 13-15; line specifics: ask on the floor.
   Real computation: string compare got == expected (with the page's parse of the ipmitool line), csv rows with ISO time, append vs overwrite. */
{
/* real station PC: dark tower (front panel, drive bays, vents, power button + LED) and a monitor on a stand */
const stationPC = (I, x, y, w, d, h, mx, my, ledId) => {
  const F = (a, col, sw = .6) => `<polygon points="${I.pts(a)}" style="fill:${col};stroke:#00000066;stroke-width:${sw}"/>`;
  const L = (a, b, col, sw) => { const [x1, y1] = I.P(...a), [x2, y2] = I.P(...b); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="stroke:${col};stroke-width:${sw}"/>`; };
  const Y = y + d, R = (x0, x1, z0, z1, col) => F([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]], col);
  let s = I.cbox(mx + .7, my, 0, 1.0, .9, .08, '#1d1f22') + I.cbox(mx + 1.1, my + .3, .08, .22, .22, 1.0, '#2a2d31');
  s += I.cbox(mx, my + .45, 1.0, 2.4, .14, 1.75, '#16181b');
  const SY = my + .59; s += F([[mx + .1, SY, 1.1], [mx + 2.3, SY, 1.1], [mx + 2.3, SY, 2.65], [mx + .1, SY, 2.65]], '#0e2233');
  for (let k = 0; k < 4; k++) s += L([mx + .25, SY, 2.45 - k * .3], [mx + .9 + (k % 3) * .4, SY, 2.45 - k * .3], '#3ddc84', 1.4);
  s += I.cbox(x, y, 0, w, d, h, '#2b2e33') + R(x + .12, x + w - .12, .12, h - .12, '#1c1e21');
  s += R(x + .25, x + w - .25, h - .6, h - .3, '#3a3e44') + R(x + .25, x + w - .25, h - 1.0, h - .7, '#3a3e44');
  s += L([x + .5, Y, h - .45], [x + w - .5, Y, h - .45], '#0b0c0e', 1.2) + L([x + .5, Y, h - .85], [x + w - .5, Y, h - .85], '#0b0c0e', 1.2);
  for (let k = 0; k < 6; k++) s += L([x + .35, Y, .35 + k * .17], [x + w - .35, Y, .35 + k * .17], '#3d4146', 1);
  const [bx, by] = I.P(x + w / 2 - .2, Y, h - 1.4), [lx, ly] = I.P(x + w / 2 + .35, Y, h - 1.4);
  s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" style="fill:#3d4146;stroke:#0b0c0e;stroke-width:1"/>`;
  s += `<circle id="${ledId}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.4" style="fill:#3ddc84;stroke:#0d5a2c;stroke-width:.6"/>`;
  return s;
};
const f1 = v => v.toFixed(1);
const STEPS8 = [['1 สแกน', 'serial รุ่น rev'], ['2 เลือกไฟล์', 'ตามรายการรุ่น'], ['3 checksum', 'ไฟล์ไม่เพี้ยน'], ['4 เขียน', 'erase + program'], ['5 verify', 'ชิปตรงกับไฟล์'], ['6 ปิดเปิดไฟ', 'หรือรีบูต'], ['7 อ่านเวอร์ชัน', 'จากเครื่องจริง'], ['8 บันทึก', 'ผ่านหรือตก']];
const T0 = Date.UTC(2026, 11, 3, 14, 5, 9);   // 2026-12-03T14:05:09, the page's sample time
const iso = ms => new Date(ms).toISOString().slice(0, 19);

/* ---------- scene ---------- */
let I, P2 = {};
const SP = (x, y, z = 0) => I.P(x, y, z);
const CHIP = {bios: [2.0, 2.2], bmc: [3.6, 1.0], cpld: [8.2, 1.2], fpga: [10.0, 2.6]};
function buildPts() {
  const pc = SP(-3, 8.5, 1.4), con = SP(1.4, 6.1, .6);
  const cab = [pc, [pc[0] + 30, pc[1] + 70], [con[0] - 20, con[1] + 40], con];
  const tgt = k => SP(CHIP[k][0] + .6, CHIP[k][1] + .5, .8);
  const bus = SP(1.4, 4.6, .5);
  P2 = {cab, w: k => [...cab, bus, tgt(k)], r: k => [tgt(k), bus, ...cab.slice().reverse()]};
}
function along(pts, t) {
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; } d -= seg[i]; }
  return pts[0];
}

/* ---------- state + motion ---------- */
let ph = 0, FLOW = null, cur = -1, stState = [], pwr = 1, pwrT = 1, scan = 0, hlOn = new Set(), fanOn = 1, layers = [null, null, null];
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const hl = (...ids) => { hlOn = new Set(ids.map(i => 'x16h' + i)); };
function track(api) {
  api.qa('.x16-s').forEach((g, i) => g.setAttribute('class', 'x16-s ' + (stState[i] || '') + (i === cur ? ' cur' : '')));
}
function setStep(api, i, st) { if (st) stState[i] = st; cur = i; track(api); }
function layerUI(api) {
  const L = api.q('#x16lay'); L.style.opacity = layers.some(v => v !== null) ? 1 : 0;
  api.qa('.x16-ly').forEach((g, i) => { const v = layers[i]; g.setAttribute('class', 'x16-ly ' + (v === true ? 'ok' : v === false ? 'bad' : '')); g.querySelector('text.m').textContent = v === true ? 'ตรง' : v === false ? 'ไม่ตรง' : '…'; });
}
function frame(api, dt) {
  ph += dt * .001;
  // data dots along the console cable to/from a chip
  const dots = api.qa('.x16-pk');
  dots.forEach((d, i) => {
    if (!FLOW) { d.style.opacity = 0; return; }
    const t = (ph * .3 + i / dots.length) % 1;
    api.at(d, along(FLOW.pts, t)); d.style.opacity = 1; d.setAttribute('class', 'x16-pk ' + FLOW.c);
  });
  // fans spin when the unit has power
  pwrT += ((pwr ? 1 : 0) - pwrT) * Math.min(1, dt * .004);
  api.qa('.x16-fan').forEach((f, i) => {
    const [cx, cy] = [+f.dataset.x, +f.dataset.y], a = ph * 14 * pwrT + i;
    f.setAttribute('x1', f1(cx + 11 * Math.cos(a))); f.setAttribute('y1', f1(cy + 6 * Math.sin(a)));
    f.setAttribute('x2', f1(cx - 11 * Math.cos(a))); f.setAttribute('y2', f1(cy - 6 * Math.sin(a)));
  });
  api.q('#x16pwr').style.opacity = pwr ? (.75 + .25 * Math.sin(ph * 6)) : .12;
  api.q('#x16dim').style.opacity = f1(.5 * (1 - pwrT));
  // scanner laser sweeps across the serial label
  const las = api.q('#x16las');
  if (scan > 0) { scan -= dt; const [a, b] = SP(6.2 + .9 * Math.sin(ph * 9), 6.02, .65), [c, d] = SP(4.6, 8.9, .9); las.setAttribute('x1', f1(c)); las.setAttribute('y1', f1(d)); las.setAttribute('x2', f1(a)); las.setAttribute('y2', f1(b)); las.style.opacity = 1; }
  else las.style.opacity = 0;
  // current step box pulses
  const c = api.q('.x16-s.cur rect'); if (c) c.style.strokeWidth = f1(2.5 + 1.5 * Math.abs(Math.sin(ph * 4)));
  api.qa('.x16-hl').forEach(h => { const on = hlOn.has(h.id); h.classList.toggle('on', on); if (on) h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const dt = (k - last) * ms; last = k; frame(api, dt); }); }
async function motion(api, cond = talking) { do { await ambient(api, 1500); await api.sleep(10); } while (cond()); }
const flowW = k => { FLOW = {pts: P2.w(k), c: 'w'}; };
const flowR = k => { FLOW = {pts: P2.r(k), c: 'r'}; };
function setT(api, lines) { api.qa('.x16-tl').forEach((t, i) => { t.textContent = lines[i] || ''; }); }
function term(api, lines) { tyTok++; setT(api, lines); }
let tyTok = 0;
function typeTerm(api, lines, done) {
  const my = ++tyTok; setT(api, []);
  fire((async () => {
    for (let i = 0; i < lines.length; i++) {
      const ch = Array.from(lines[i]);
      for (let n = 2; n < ch.length; n += 2) { if (my !== tyTok) return; setT(api, lines.slice(0, i).concat(ch.slice(0, n).join('') + '▌')); await api.sleep(22); }
      if (my !== tyTok) return; setT(api, lines.slice(0, i + 1)); await api.sleep(260);
    }
    if (done && my === tyTok) done();
  })());
}
function chipXY(api, x, y, z, text, cls) { const [a, b] = SP(x, y, z); api.chip(a, b, text, cls); }
let csvRows = [];
function csvScene(api) { api.qa('.x16-cl').forEach((t, i) => { const r = csvRows[csvRows.length - 4 + i]; t.textContent = r ? r.join(',') : ''; t.setAttribute('class', 'x16-cl' + (r && r[5] === 'FAIL' ? ' bad' : '')); }); }
function reset(api) {
  FLOW = null; cur = -1; stState = []; pwr = 1; scan = 0; hl(); layers = [null, null, null]; csvRows = [];
  track(api); layerUI(api); csvScene(api); term(api, ['$ _', '', '']); frame(api, 0); api.chip(null);
}

/* ---------- cards ---------- */
let failAt = -1, flowBusy = false;
function cardFlow(api, msg) {
  api.cardA('ตกขั้นไหน หยุดตรงนั้น', 'เลือกขั้นที่จะให้ตก แล้วกด รันหนึ่งเครื่อง', `<div class="defs"><button data-f="-1" aria-pressed="${failAt === -1}">ไม่ตก</button>${[2, 3, 4, 6].map(i => `<button data-f="${i}" aria-pressed="${failAt === i}">ตกที่${STEPS8[i][0].slice(1)}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0"><button data-go="1">รันหนึ่งเครื่อง</button></div>
    <p class="defnote">${msg ? api.md(msg) : 'ทุกขั้นมีหลักฐานเก็บลง log ได้ ถ้าตกขั้นไหนจะหยุดตรงนั้น แล้วขั้น 8 บันทึกผลตกไว้'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b || flowBusy) return;
    if (b.dataset.f) { failAt = +b.dataset.f; cardFlow(api); return; }
    if (b.dataset.go) fire(runOne(api));
  };
}
async function runOne(api, sn = 'SN0001') {
  flowBusy = true; stState = []; track(api);
  try {
    for (let i = 0; i < 8; i++) {
      if (i === 7) { setStep(api, 7, failAt >= 0 ? 'bad' : 'ok'); api.log([iso(T0), sn, failAt >= 0 ? `ตกขั้น ${failAt + 1}` : 'ครบ 8 ขั้น', api.res(failAt >= 0 ? 'FAIL' : 'PASS', failAt >= 0 ? 'bad' : 'ok')], failAt >= 0 ? 'bad' : ''); break; }
      setStep(api, i); stepAct(api, i); await ambient(api, 900);
      if (i === failAt) { setStep(api, i, 'bad'); FLOW = null; cardFlow(api, `ตกที่ **${STEPS8[i][0]}** จึงหยุดตรงนั้น ไม่ข้ามไปขั้นถัดไป และไม่ลองซ้ำจนผ่าน แล้วไปบันทึกผลตกที่ขั้น 8`); for (let j = i + 1; j < 7; j++) stState[j] = 'skip'; track(api); await ambient(api, 700); i = 6; continue; }
      setStep(api, i, 'ok');
    }
    if (failAt < 0) cardFlow(api, 'ผ่านครบทุกขั้น และบันทึกผลผ่านไว้ใน log');
  } finally { FLOW = null; flowBusy = false; frame(api, 0); }
}
function stepAct(api, i) {
  hl(); FLOW = null;
  if (i === 0) { scan = 1600; hl('lab'); term(api, ['# สแกนบาร์โค้ด', 'SN0001 รุ่น/rev (ตัวอย่าง)']); }
  if (i === 1) { term(api, ['# เลือกไฟล์ตามรายการของรุ่น', 'bmc_v2.1.tar']); }
  if (i === 2) { term(api, ['$ sha256sum -c new.sha256', 'new.bin: OK']); }
  if (i === 3) { flowW('bmc'); hl('bmc'); term(api, ['# เขียน: erase + program', '']); }
  if (i === 4) { flowR('bmc'); hl('bmc'); term(api, ['# verify: อ่านกลับเทียบกับไฟล์', 'VERIFIED']); }
  if (i === 5) { pwr = 0; fire(api.sleep(700).then(() => { pwr = 1; })); hl('psu'); term(api, ['# ปิดเปิดไฟ หรือรีบูต', '']); }
  if (i === 6) { flowR('bmc'); hl('bmc'); term(api, ['$ ipmitool mc info | grep "Firmware Revision"', 'Firmware Revision         : 2.10']); }
}
const SCN = [
  {n: 'ทุกอย่างปกติ', l: [true, true, true], t: 'ไฟล์ ชิป และเครื่องที่รันอยู่ตรงกันครบ'},
  {n: 'ไฟล์เพี้ยน', l: [false, null, null], t: 'checksum ไม่ผ่านตั้งแต่ชั้นไฟล์ จึงไม่เขียนลงชิป'},
  {n: 'เขียนไม่ครบ', l: [true, false, null], t: 'ไฟล์ถูก แต่ verify อ่านกลับแล้วไม่ตรงกับไฟล์'},
  {n: 'ไม่ได้ปิดเปิดไฟ (CPLD)', l: [true, true, false], t: 'verify ผ่าน แต่ CPLD ยังรันค่าเดิม เวอร์ชันที่อ่านจากเครื่องจึงไม่ตรง'}
];
let scn = 3;
function cardLayers(api) {
  const s = SCN[scn], nm = ['ไฟล์: checksum', 'ชิป: verify', 'เครื่องที่รันอยู่: เวอร์ชัน'];
  api.cardA('สามชั้นที่ต้องตรงกัน', 'เลือกเหตุการณ์', `<div class="defs">${SCN.map((x, i) => `<button data-s="${i}" aria-pressed="${i === scn}">${x.n}</button>`).join('')}</div>
    <div class="x16-pick">${nm.map((n, i) => `<span>${n} ${s.l[i] === true ? api.res('ผ่าน', 'ok') : s.l[i] === false ? api.res('ไม่ผ่าน', 'bad') : api.res('ไม่ได้ไปถึง', 'done')}</span>`).join('')}<span>${api.esc(s.t)}</span></div>
    <p class="defnote">ผ่านชั้นบนไม่ได้แปลว่าผ่านชั้นล่าง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; scn = +b.dataset.s; cardLayers(api); layers = SCN[scn].l.slice(); layerUI(api); flowR(scn === 3 ? 'cpld' : 'bmc'); fire(ambient(api, 2200).then(() => { if (!talking()) { FLOW = null; frame(api, 0); } })); };
}
let raw = 'Firmware Revision         : 2.09', listV = 'now';
const EXPECT = {now: {bios: '1.08.0', bmc: '2.10'}, old: {bios: '1.07.2', bmc: '2.08'}};
function parseRev(line) { return line.startsWith('Firmware Revision') && line.includes(':') ? line.split(':').slice(1).join(':').trim() : null; }
function cardVer(api) {
  const got = parseRev(raw), exp = EXPECT[listV].bmc, ok = got === exp;
  api.cardA('เทียบเวอร์ชัน BMC', 'got == EXPECT[\'bmc\'] แบบในโค้ดหน้า 16', `<label class="sl">บรรทัดที่ ipmitool ตอบ <input id="x16raw" type="text" value="${api.esc(raw)}" style="font:500 14px var(--mono);height:36px"></label>
    <div class="defs" style="padding-top:0"><button data-l="now" aria-pressed="${listV === 'now'}">รายการเวอร์ชันปัจจุบัน</button><button data-l="old" aria-pressed="${listV === 'old'}">รายการก่อน ECO</button></div>
    <div class="x16-pick"><span>got = <code>${got === null ? 'None (ไม่พบบรรทัด)' : `'${api.esc(got)}'`}</code></span><span>EXPECT['bmc'] = <code>'${exp}'</code> <small>(${listV === 'now' ? 'จากไฟล์ของรุ่น' : 'รายการเก่า ตัวอย่าง'})</small></span><span>result = ${api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')}</span>
    ${listV === 'old' ? '<span style="color:var(--r)">ใช้รายการเก่าหลัง ECO: เครื่องที่ถูกต้องจะ FAIL และเครื่องที่ยังเป็นเวอร์ชันเก่าจะ PASS</span>' : ''}</div>`);
  api.A.onchange = e => { if (e.target.id === 'x16raw') { raw = e.target.value; cardVer(api); verScene(api); } };
  api.A.onclick = e => { const b = e.target.closest('[data-l]'); if (b) { listV = b.dataset.l; cardVer(api); verScene(api); } };
}
function verScene(api) { const got = parseRev(raw), ok = got === EXPECT[listV].bmc; term(api, ['$ ipmitool mc info | grep "Firmware Revision"', raw, `คาด ${EXPECT[listV].bmc}  ได้ ${got}  → ${ok ? 'PASS' : 'FAIL'}`]); flowR('bmc'); hl('bmc'); }
let mode = 'a', fileRows = [], nextSn = 1, nextPass = true;
const csvLine = r => r.join(',');
function addRow(api, pass) {
  const sn = 'SN' + String(nextSn).padStart(4, '0'), t = iso(T0 + (nextSn - 1) * 393000);
  const row = [t, sn, 'bmc', '2.10', pass ? '2.10' : '2.09', pass ? 'PASS' : 'FAIL'];
  nextSn++;
  if (mode === 'w') fileRows = [row]; else fileRows.push(row);
  csvRows = fileRows.slice(); csvScene(api);
  return row;
}
function cardCsv(api) {
  api.cardA("fw_log.csv", 'ต่อท้าย หรือเขียนทับ', `<div class="defs"><button data-m="a" aria-pressed="${mode === 'a'}">open(..., 'a') ต่อท้าย</button><button data-m="w" aria-pressed="${mode === 'w'}">open(..., 'w') เขียนทับ</button></div>
    <div class="defs" style="padding-top:0"><button data-p="1" aria-pressed="${nextPass}">เครื่องถัดไป PASS</button><button data-p="0" aria-pressed="${!nextPass}">เครื่องถัดไป FAIL</button><button data-add="1">บันทึกเครื่องถัดไป</button></div>
    <div class="x16-csv"><div>เวลา,serial,ชิ้น,คาด,อ่านได้,ผล</div>${fileRows.map(r => `<div class="${r[5] === 'FAIL' ? 'bad' : ''}">${api.esc(csvLine(r))}</div>`).join('') || '<div class="e">(ไฟล์ว่าง)</div>'}</div>
    <p class="defnote">ในไฟล์มี ${fileRows.length} แถว จากที่บันทึกไป ${nextSn - 1} เครื่อง${mode === 'w' && nextSn - 1 > fileRows.length ? ' แถวเก่าหายไปเพราะโหมด w' : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) mode = b.dataset.m;
    if (b.dataset.p) nextPass = b.dataset.p === '1';
    if (b.dataset.add) { const r = addRow(api, nextPass); api.log([r[0].slice(11), r[1], api.res(r[5], r[5] === 'PASS' ? 'ok' : 'bad')], r[5] === 'FAIL' ? 'bad' : ''); setStep(api, 7, r[5] === 'PASS' ? 'ok' : 'bad'); }
    cardCsv(api);
  };
}

/* ---------- lab: five units through the station ---------- */
const UNITS = [
  {sn: 'SN0001', p: 'bmc', note: 'ปกติ'},
  {sn: 'SN0002', p: 'bmc', note: 'BMC รายงาน 2.09 หลังรีบูต', ver: true},
  {sn: 'SN0003', p: 'bios', note: 'verify รอบแรกไม่ผ่าน', vfy: true},
  {sn: 'SN0004', p: 'cpld', note: 'CPLD ต้องปิดเปิดไฟ', cyc: true},
  {sn: 'SN0005', p: 'bmc', note: 'ปกติ'}
];
const H = {skipCyc: false, byName: false, retry: false, w: false};
const HN = [['skipCyc', 'ข้ามการปิดเปิดไฟ'], ['byName', 'เทียบเวอร์ชันจากชื่อไฟล์'], ['retry', 'ลองซ้ำจนผ่าน บันทึกแค่รอบที่ผ่าน'], ['w', "เปิด log ด้วย 'w'"]];
let labRes = null;
function labCard(api) {
  api.cardA('นิสัยของสถานี', 'กดเปิดนิสัยที่อยากลอง แล้วกด รันห้าเครื่อง', `<div class="defs">${HN.map(([k, n]) => `<button data-h="${k}" aria-pressed="${H[k]}">${n}</button>`).join('')}</div>
    <div class="x16-pick">${UNITS.map(u => `<span><code>${u.sn}</code> ${api.esc(u.p)}: ${api.esc(u.note)}</span>`).join('')}</div>
    <p class="defnote">ไม่กดอะไรเลย คือสถานีที่ทำตามแปดขั้นครบ เครื่องและอาการเป็นตัวอย่าง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-h]'); if (b) { H[b.dataset.h] = !H[b.dataset.h]; labCard(api); } };
}
const labSide = api => `<div class="blk stepc"><h3><i>?</i>ห้าเครื่องผ่านสถานี</h3><p>แต่ละเครื่องมีอาการต่างกัน ดูว่าสถานีที่ทำครบแปดขั้นจับอะไรได้ และนิสัยลัดขั้นแต่ละแบบทำให้อะไรหลุด</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้เริ่ม'}</div></div>`;
function labEnter(api) {
  reset(api); labRes = null; labCard(api);
  api.cardB('fw_log.csv', 'ไฟล์ที่ได้ (ตัวอย่าง)', '<div class="x16-csv" id="x16labcsv"><div class="e">(ยังไม่ได้รัน)</div></div>');
  api.side(labSide(api));
}
function labCsv(api, rows, total) {
  const el = document.getElementById('x16labcsv'); if (!el) return;
  el.innerHTML = '<div>เวลา,serial,ชิ้น,คาด,อ่านได้,ผล</div>' + rows.map(r => `<div class="${r[5] === 'FAIL' ? 'bad' : ''}">${api.esc(r.join(','))}</div>`).join('') + `<div class="e">${rows.length} แถวในไฟล์ จาก ${total} ครั้งที่สถานีเขียน</div>`;
}
async function labGo(api) {
  reset(api); labRes = null; api.side(labSide(api));
  api.cardB('fw_log.csv', 'ไฟล์ที่ได้ (ตัวอย่าง)', '<div class="x16-csv" id="x16labcsv"></div>');
  let rows = [], writes = 0, t = T0;
  const shipBad = [], caught = [], lost = [];
  const EXP = {bmc: '2.10', bios: '1.08.0', cpld: 'v1.3'};
  const write = r => { writes++; if (H.w) rows = [r]; else rows.push(r); csvRows = rows.slice(); csvScene(api); labCsv(api, rows, writes); };
  for (const u of UNITS) {
    stState = []; track(api); t += 393000;
    chipXY(api, -2, 0, 2, `${u.sn}: ${u.note}`, u.note === 'ปกติ' ? '' : 'may');
    for (const i of [0, 1, 2]) { setStep(api, i); stepAct(api, i); term(api, i === 0 ? ['# สแกนบาร์โค้ด', u.sn] : undefined || (i === 1 ? ['# เลือกไฟล์ของรุ่น', u.p] : ['$ sha256sum -c', 'OK'])); await ambient(api, 500); setStep(api, i, 'ok'); }
    setStep(api, 3); flowW(u.p); hl(u.p); term(api, ['# เขียน ' + u.p, 'erase + program']); await ambient(api, 800); setStep(api, 3, 'ok');
    setStep(api, 4); flowR(u.p); term(api, ['# verify ' + u.p, u.vfy ? 'verify FAILED' : 'VERIFIED']); await ambient(api, 700);
    if (u.vfy) {
      if (!H.retry) { setStep(api, 4, 'bad'); for (const j of [5, 6]) stState[j] = 'skip'; setStep(api, 7, 'bad'); write([iso(t), u.sn, u.p, EXP[u.p], 'verify fail', 'FAIL']); caught.push(u.sn + ' verify ตก'); FLOW = null; await ambient(api, 600); continue; }
      lost.push(u.sn); term(api, ['# ลองเขียนซ้ำ…', 'VERIFIED (รอบที่ 2)']); await ambient(api, 700);
    }
    setStep(api, 4, 'ok');
    setStep(api, 5); FLOW = null;
    const cycled = !(H.skipCyc);
    if (cycled) { pwr = 0; hl('psu'); term(api, ['# ปิดเปิดไฟ', '']); await ambient(api, 700); pwr = 1; await ambient(api, 300); setStep(api, 5, 'ok'); } else { stState[5] = 'skip'; track(api); }
    setStep(api, 6); flowR(u.p);
    let got = EXP[u.p];
    if (u.ver) got = '2.09';
    if (u.cyc && !cycled) got = 'v1.2';
    const read = H.byName ? EXP[u.p] : got;
    term(api, [H.byName ? '# เทียบจากชื่อไฟล์' : '# อ่านเวอร์ชันจากเครื่อง', `คาด ${EXP[u.p]}  ได้ ${read}`]); await ambient(api, 700);
    const pass = read === EXP[u.p];
    setStep(api, 6, pass ? 'ok' : 'bad'); setStep(api, 7, pass ? 'ok' : 'bad'); FLOW = null;
    write([iso(t), u.sn, u.p, EXP[u.p], read, pass ? 'PASS' : 'FAIL']);
    if (pass && got !== EXP[u.p]) shipBad.push(`${u.sn} (${u.p} จริงคือ ${got})`);
    if (!pass) caught.push(`${u.sn} ${u.p} อ่านได้ ${read}`);
    await ambient(api, 500);
  }
  api.chip(null); hl();
  const parts = [];
  parts.push(shipBad.length ? `<b class="bad">หลุดออกไป ${shipBad.length} เครื่อง</b> ${api.esc(shipBad.join(', '))} ถูกบันทึกว่า PASS ทั้งที่เครื่องรันเวอร์ชันผิด` : '<b class="ok">ไม่มีเครื่องที่ผิดหลุดออกไป</b>');
  if (caught.length) parts.push(`จับได้: ${api.esc(caught.join(', '))}`);
  if (lost.length) parts.push(`<b class="may">ประวัติตกหาย</b> ${api.esc(lost.join(', '))} เคย verify ไม่ผ่าน แต่ log มีแค่รอบที่ผ่าน`);
  if (H.w) parts.push(`<b class="bad">log เหลือ ${rows.length} แถว</b> จาก ${writes} ครั้ง เพราะเปิดไฟล์ด้วย 'w' ทุกครั้งที่เขียน`);
  labRes = parts.join('<br>'); api.side(labSide(api));
}

/* ---------- cues ---------- */
const CUE = [
  [a => { hl(); chipXY(a, -2, 0, 2, 'ลำดับทั่วไปจากหน้า 13–15 ของจริงถามพี่'); },
   a => { setStep(a, 0); stepAct(a, 0); fire(a.sleep(2600).then(() => { setStep(a, 0, 'ok'); setStep(a, 1); stepAct(a, 1); })); a.log([iso(T0).slice(11), '1–2', 'สแกน แล้วเลือกไฟล์']); },
   a => { setStep(a, 0, 'ok'); setStep(a, 1, 'ok'); setStep(a, 2); stepAct(a, 2); fire(a.sleep(2400).then(() => { setStep(a, 2, 'ok'); setStep(a, 3); stepAct(a, 3); })); a.log(['', '3–4', 'checksum แล้วเขียน']); },
   a => { setStep(a, 3, 'ok'); setStep(a, 4); stepAct(a, 4); a.log(['', '5', 'verify']); },
   a => { setStep(a, 4, 'ok'); setStep(a, 5); stepAct(a, 5); fire(a.sleep(2600).then(() => { setStep(a, 5, 'ok'); setStep(a, 6); stepAct(a, 6); })); a.log(['', '6–7', 'ปิดเปิดไฟ แล้วอ่านเวอร์ชัน']); },
   a => { setStep(a, 6, 'ok'); setStep(a, 7, 'ok'); FLOW = null; hl('log'); csvRows = [[iso(T0), 'SN0001', 'bmc', '2.10', '2.10', 'PASS']]; csvScene(a); a.log(['', '8', a.res('บันทึกแล้ว', 'ok')]); },
   a => { stState = []; for (let i = 0; i < 4; i++) stState[i] = 'ok'; stState[4] = 'bad'; for (let i = 5; i < 7; i++) stState[i] = 'skip'; stState[7] = 'bad'; cur = 4; track(a); chipXY(a, -2, 0, 2, 'ตกขั้นไหน หยุดตรงนั้น แล้วบันทึกผลตก', 'bad'); }],
  [a => { layers = [null, true, null]; layerUI(a); flowR('bmc'); hl('bmc'); typeTerm(a, ['# verify: อ่านชิปกลับมาเทียบกับไฟล์', 'VERIFIED: ในชิปตรงกับไฟล์']); chipXY(a, -2, 0, 2, 'verify = ในชิปตรงกับไฟล์'); },
   a => { layers = [null, true, null]; layerUI(a); pwr = 0; typeTerm(a, ['# ปิดเปิดไฟ แล้วอ่านจากเครื่องที่รันอยู่']); fire(a.sleep(1200).then(() => { pwr = 1; flowR('bmc'); typeTerm(a, ['# อ่านจากเครื่องที่รันอยู่', '$ ipmitool mc info | grep "Firmware Revision"', 'Firmware Revision         : 2.10']); })); chipXY(a, -2, 0, 2, 'ใช้ของใหม่จริงไหม: อ่านจากเครื่องหลังปิดเปิดไฟ'); },
   a => { scn = 0; cardLayers(a); layers = [true, null, null]; layerUI(a); typeTerm(a, ['ไฟล์: checksum ตรงกับที่ปล่อยมา']); fire((async () => { await a.sleep(1500); layers = [true, true, null]; layerUI(a); typeTerm(a, ['ไฟล์: checksum ตรงกับที่ปล่อยมา', 'ชิป: verify อ่านกลับมาตรงกับไฟล์']); await a.sleep(1500); layers = [true, true, true]; layerUI(a); typeTerm(a, ['ไฟล์: checksum ตรงกับที่ปล่อยมา', 'ชิป: verify อ่านกลับมาตรงกับไฟล์', 'เครื่อง: Firmware Revision 2.10']); })()); a.log(['ไฟล์ / ชิป / เครื่อง', 'checksum / verify / เวอร์ชัน', a.res('ตรงครบ', 'ok')]); },
   a => { scn = 3; cardLayers(a); layers = SCN[3].l.slice(); layerUI(a); flowR('cpld'); hl('cpld'); typeTerm(a, ['CPLD verify: ผ่าน', '# อ่านเวอร์ชัน CPLD จาก register ของบอร์ด', 'CPLD version: v1.2 (ยังเป็นตัวเก่า)']); a.log(['CPLD ไม่ปิดเปิดไฟ', 'verify ผ่าน', a.res('ยังรันค่าเดิม', 'bad')], 'bad'); chipXY(a, CHIP.cpld[0], CHIP.cpld[1], 2.2, 'VERIFIED แต่ยังเป็นตัวเก่า', 'bad'); },
   a => { hl('bmc', 'cpld', 'fpga'); FLOW = null; typeTerm(a, ['# BMC: ใช้อิมเมจใหม่หลังรีบูต', '# CPLD: หลายรุ่นต้องปิดเปิดไฟ', '# FPGA: โหลดจาก flash ตอนเปิดเครื่อง']); chipXY(a, -2, 0, 2, 'BMC: หลังรีบูต / CPLD: ปิดเปิดไฟ / FPGA: โหลดจาก flash ตอนเปิด'); },
   a => { hl('cpld'); typeTerm(a, ['# ข้ามการปิดเปิดไฟ แล้วส่งต่อ', 'CPLD version: v1.2', 'สถานีถัดไป: บูตไม่ขึ้น (ตัวอย่าง)']); chipXY(a, CHIP.cpld[0], CHIP.cpld[1], 2.2, 'ตัวอย่าง: ลำดับเปิดไฟผิด สถานีถัดไปบูตไม่ขึ้น', 'bad'); },
   a => { pwr = 0; hl('psu', 'cpld'); typeTerm(a, ['# ขั้น 6: ปิดเปิดไฟ']); fire(a.sleep(1100).then(() => { pwr = 1; flowR('cpld'); layers = [true, true, true]; layerUI(a); typeTerm(a, ['# ขั้น 7: อ่านเวอร์ชันจากเครื่อง', 'CPLD version: v1.3', 'ตรงกับรายการ']); })); chipXY(a, -2, 0, 2, 'กันด้วยขั้น 6 กับ 7: ปิดเปิดไฟแล้วอ่านจากเครื่อง'); }],
  [a => { hl('bmc'); flowR('bmc'); chipXY(a, -3, 8.5, 3.2, 'อ่านจากเครื่องที่รันอยู่ ไม่ใช่ชื่อไฟล์'); },
   a => { hl('bios'); flowR('bios'); term(a, ['$ sudo dmidecode -s bios-version', '1.08.0']); a.log(['BIOS', 'dmidecode -s bios-version', '1.08.0']); },
   a => { hl('bmc'); flowR('bmc'); raw = 'Firmware Revision         : 2.10'; cardVer(a); verScene(a); a.log(['BMC', 'ipmitool mc info', '2.10']); },
   a => { hl('bmc'); flowR('bmc'); term(a, ['$ curl -k -H "X-Auth-Token: $token" \\', '  $B/redfish/v1/UpdateService/FirmwareInventory', '"Version": "2.10.0"']); a.log(['Redfish', 'FirmwareInventory', '"Version": "2.10.0"']); },
   a => { hl('cpld', 'fpga'); flowR('cpld'); a.log(['CPLD / FPGA', 'register ของบอร์ด', 'ดูเอกสาร ถามพี่']); chipXY(a, CHIP.cpld[0], CHIP.cpld[1], 2.2, 'ที่อยู่ register ต่างกันทุกสินค้า', 'may'); },
   a => { raw = 'Firmware Revision         : 2.09'; cardVer(a); verScene(a); a.log(['เทียบ', "'2.09' == '2.10'", a.res('FAIL', 'bad')], 'bad'); },
   a => { listV = 'old'; cardVer(a); verScene(a); chipXY(a, -3, 8.5, 3.2, 'ค่าที่คาดมาจากไฟล์ของรุ่น ไม่เขียนตายในโค้ด', 'may'); }],
  [a => { hl('log'); fileRows = []; nextSn = 1; mode = 'a'; cardCsv(a); csvRows = []; csvScene(a); typeTerm(a, ['$ python3 fw_check.py', '# เทียบกับรายการ แล้วบันทึกลง fw_log.csv']); a.chip(600, 440, 'บันทึกทุกเครื่อง ทั้งผ่านและตก'); },
   a => { const r = addRow(a, true); cardCsv(a); typeTerm(a, [`$ python3 fw_check.py    # ${r[1]}`, `got = '${r[4]}'  result = '${r[5]}'`, `ต่อท้าย fw_log.csv แล้ว (${fileRows.length} แถว)`]); a.log([r[0].slice(11), r[1], a.res('PASS', 'ok')]); setStep(a, 7, 'ok'); },
   a => { const r = addRow(a, false); cardCsv(a); typeTerm(a, [`$ python3 fw_check.py    # ${r[1]}`, `got = '${r[4]}'  result = '${r[5]}'`, `ต่อท้าย fw_log.csv แล้ว (${fileRows.length} แถว)`]); a.log([r[0].slice(11), r[1], a.res('FAIL', 'bad')], 'bad'); a.chip(600, 440, 'เวลาแบบ ISO เรียงและค้นง่าย'); },
   a => { mode = 'w'; const r = addRow(a, true); cardCsv(a); typeTerm(a, ["with open('fw_log.csv', 'w') as f:", `เขียน ${r[1]} ทับทั้งไฟล์`, `fw_log.csv เหลือ ${fileRows.length} แถว แถวเก่าหาย`]); a.log([r[0].slice(11), r[1], a.res("'w' เขียนทับ", 'bad')], 'bad'); a.chip(600, 440, "'w' = แถวเก่าหายหมด", 'bad'); },
   a => { mode = 'a'; typeTerm(a, ["with open('fw_log.csv', 'a', newline='') as f:", '# a = ต่อท้าย แถวเก่ายังอยู่', 'fw_log.csv มี 2 แถว: PASS และ FAIL']); fileRows = [['2026-12-03T14:05:09', 'SN0001', 'bmc', '2.10', '2.10', 'PASS'], ['2026-12-03T14:11:42', 'SN0002', 'bmc', '2.10', '2.09', 'FAIL']]; nextSn = 3; csvRows = fileRows.slice(); csvScene(a); cardCsv(a); a.chip(600, 440, 'แถว FAIL ต้องอยู่ ไม่ลบ ไม่เขียนทับ'); },
   a => { hl('log', 'bmc'); flowR('bmc'); typeTerm(a, ['# ใน log: serial สถานี เวลา', '# ชื่อไฟล์ + sha256 ค่าคาด ค่าที่อ่านได้', '# ผล และ log ของโปรแกรม']); a.chip(600, 440, 'serial สถานี เวลา ไฟล์ sha256 คาด อ่านได้ ผล log'); },
   a => { FLOW = null; hl('log'); typeTerm(a, ['$ tail -n 2 fw_log.csv', '2026-12-03T14:05:09,SN0001,bmc,2.10,2.10,PASS', '2026-12-03T14:11:42,SN0002,bmc,2.10,2.09,FAIL']); a.chip(600, 440, 'ช่องจริงและการส่งเข้า MES ถามพี่', 'may'); }]
];

TDX.add({
  id: 'b4-16',
  title: 'ลำดับลงเฟิร์มแวร์ในไลน์',
  sub: 'ที่สถานีลงเฟิร์มแวร์ เครื่องผ่านไปวันละหลายร้อยตัว ลำดับที่ **ไม่ข้ามขั้น อ่านเวอร์ชันจากเครื่องจริง และบันทึกทุกครั้ง** คือสิ่งที่กันไม่ให้เครื่องที่ผิดหลุดไปถึงลูกค้า',
  cap: 'ลำดับทั่วไปจากหน้า 13–15 ค่าทั้งหมดเป็นตัวอย่าง',
  alt: 'สถานีลงเฟิร์มแวร์ เครื่องสวิตช์เปิดฝา ต่อสาย console กับเครื่องสถานี มีเครื่องสแกนบาร์โค้ด แถบแปดขั้นด้านบน และไฟล์ log',
  view: [1040, 580],
  css: `
#scene .x16-s rect{fill:var(--pan);stroke:var(--line);stroke-width:1.5}
#scene .x16-s text{font:600 13px var(--sans)}#scene .x16-s text.d{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x16-s.ok rect{fill:var(--gsoft);stroke:var(--g)}#scene .x16-s.ok text{fill:var(--g)}
#scene .x16-s.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x16-s.bad text{fill:var(--r)}
#scene .x16-s.skip rect{fill:var(--soft);stroke:var(--line2);stroke-dasharray:4 3}#scene .x16-s.skip text{fill:var(--ink2);opacity:.6}
#scene .x16-s.cur rect{stroke:var(--y)}
#scene .x16-arr{fill:none;stroke:var(--ink2);stroke-width:1.5}
#scene .x16-pk{stroke:#fff;stroke-width:1.2}#scene .x16-pk.w{fill:#2f6fd8}#scene .x16-pk.r{fill:#22a356}
#scene .x16-con{fill:none;stroke:#7fc7e8;stroke-width:4;stroke-linecap:round}
#scene .x16-fanr{fill:#15181b;stroke:#555;stroke-width:1}
#scene .x16-fan{stroke:#9aa0a6;stroke-width:3;stroke-linecap:round}
#scene #x16las{stroke:#ff2a2a;stroke-width:2;opacity:0}
#scene .x16-led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.8}
#scene .x16-sock{fill:#101214;stroke:#555;stroke-width:.6}
#scene .x16-lbl{fill:#f4f4ef;stroke:#999;stroke-width:.6}
#scene .x16-hl{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x16-hl.on{opacity:1}
#scene .x16-silk{font:600 10.5px var(--mono);fill:#f2f2ea}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x16-dim{fill:#000;pointer-events:none}
#scene .x16-term rect.b{fill:#20262b;stroke:#0d1013}#scene .x16-term rect.h{fill:#3a4045}
#scene .x16-term text{font:500 12px var(--mono);fill:#e8ecef;white-space:pre}#scene .x16-term text.t{font:600 12px var(--sans);fill:#cfd6dc}
#scene .x16-csvp rect.b{fill:var(--pan);stroke:var(--line);stroke-width:1.4}
#scene .x16-csvp text{font:500 11.5px var(--mono)}#scene .x16-csvp text.t{font:600 12px var(--sans);fill:var(--ink2)}
#scene .x16-cl.bad{fill:var(--r)}
#scene .x16-ly rect{fill:var(--pan);stroke:var(--line);stroke-width:1.5}
#scene .x16-ly text{font:600 12.5px var(--sans)}#scene .x16-ly text.m{font:600 12.5px var(--mono)}
#scene .x16-ly.ok rect{fill:var(--gsoft);stroke:var(--g)}#scene .x16-ly.ok text.m{fill:var(--g)}
#scene .x16-ly.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x16-ly.bad text.m{fill:var(--r)}
#scene #x16lay{transition:opacity .3s}
.x16-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:4px;font-size:14px}
.x16-csv{margin:0 16px 12px;padding:8px 10px;border:1px solid var(--line);background:var(--soft);font:500 12px/1.7 var(--mono);overflow-x:auto;white-space:nowrap}
.x16-csv div:first-child{color:var(--ink2)}.x16-csv .bad{color:var(--r)}.x16-csv .e{color:var(--ink2);font-family:var(--sans)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'แปดขั้นของสถานี',
      say: ['สถานีลงเฟิร์มแวร์ในไลน์ทำงานด้วยลำดับเดียวกันทุกเครื่อง ภาพนี้เป็นลำดับทั่วไปที่ประกอบจากหน้า 13 ถึง 15 ส่วนโปรแกรมและขั้นตอนจริงของไลน์ต้องถามพี่ที่หน้างาน',
        'ขั้นแรกคือสแกนบาร์โค้ด ดูเส้นสีแดงจากเครื่องสแกนที่กวาดผ่านป้าย serial เราจะได้ serial รุ่น และ revision ของเครื่อง จากนั้นขั้นที่สองคือเลือกไฟล์ตามรายการของรุ่นนั้น',
        'ขั้นที่สามคือเช็ก checksum ว่าไฟล์ไม่เพี้ยน แล้วขั้นที่สี่คือเขียน ซึ่งมีทั้งการลบที่เรียกว่า erase และการเขียนที่เรียกว่า program ดูจุดสีฟ้าที่วิ่งจากเครื่องสถานีเข้าไปที่ชิป',
        'ขั้นที่ห้าคือ verify คือการอ่านกลับมาเทียบว่าข้อมูลในชิปตรงกับไฟล์ ดูจุดสีเขียวที่วิ่งกลับออกมา',
        'ขั้นที่หกคือปิดเปิดไฟหรือรีบูต แล้วขั้นที่เจ็ดคืออ่านเวอร์ชันจากเครื่องที่รันอยู่จริง ดูไฟของเครื่องและพัดลมที่หยุดแล้วหมุนใหม่',
        'ขั้นสุดท้ายคือบันทึกผลทุกครั้ง ไม่ว่าจะผ่านหรือตก ดูแถวใหม่ที่ต่อท้ายไฟล์ log มุมขวาล่าง',
        'ทุกขั้นมีหลักฐานของตัวเองที่เก็บลง log ได้ และถ้าตกขั้นไหน ให้หยุดตรงนั้น ไม่ข้ามไปขั้นถัดไป และไม่ลองซ้ำจนผ่าน'],
      p: 'สถานีลงเฟิร์มแวร์มีแปดขั้น คือ สแกน เลือกไฟล์ checksum เขียน **verify** ปิดเปิดไฟ **อ่านเวอร์ชันจากเครื่อง** และ **บันทึก** ทุกขั้นมีหลักฐานลง log ได้ และตกขั้นไหนให้ **หยุดตรงนั้น**',
      photos: [{f: 'console_cable.jpg', t: 'สาย console หัว RJ45 กับ DB9 ใช้ต่อเข้าเครื่องเพื่อดูข้อความตอนบูต รวมถึงเวอร์ชันที่ขึ้นตอนเปิดเครื่อง'}],
      kv: [['ลำดับนี้', 'ลำดับทั่วไปจากหน้า 13–15 ของจริง **ถามพี่ที่หน้างาน**'], ['1 สแกน', 'serial รุ่น และ revision'], ['4 เขียน', 'erase แล้ว program'], ['8 บันทึก', 'ทุกครั้ง ทั้งผ่านและตก']],
      mis: ['ลองเขียนซ้ำจนผ่าน แล้ว **บันทึกแค่รอบที่ผ่าน**'],
      q: {q: 'ขั้น verify ตก ควรทำอะไร', o: ['ข้ามไปปิดเปิดไฟก่อน', 'หยุดตรงนั้นแล้วบันทึกผลตก', 'เขียนซ้ำจนผ่านแล้วบันทึกรอบที่ผ่าน'], a: 1, w: 'ตกขั้นไหนต้องหยุดตรงนั้นและบันทึกไว้ เพราะผลตกคือหลักฐานที่ใช้ไล่สาเหตุ'}},
    {t: 'verify ผ่าน ยังไม่พอ',
      say: ['verify บอกเราได้แค่เรื่องเดียว คือข้อมูลในชิปตรงกับไฟล์',
        'แต่ระบบเริ่มใช้ของใหม่จริงหรือยัง ต้องอ่านจากเครื่องที่รันอยู่ หลังปิดเปิดไฟหรือรีบูตแล้วเท่านั้น',
        'ดูสามช่องทางขวาของภาพ ช่องบนคือไฟล์ ต้องมี checksum ตรงกับที่ปล่อยมา ช่องกลางคือชิป ต้อง verify ผ่าน ช่องล่างคือเครื่องที่รันอยู่ ต้องรายงานเวอร์ชันตรงรายการ',
        'ผ่านชั้นบนไม่ได้แปลว่าผ่านชั้นล่าง เช่น ลง CPLD แล้ว verify ผ่าน แต่ไม่ได้ปิดเปิดไฟ บอร์ดก็ยังรันค่าเดิมอยู่',
        'แต่ละชิ้นเริ่มใช้ของใหม่ต่างกัน BMC ของ OpenBMC ใช้อิมเมจใหม่หลังรีบูต CPLD หลายรุ่นต้องปิดเปิดไฟ และ FPGA โหลดจาก flash ตอนเปิดเครื่อง',
        'ในตัวอย่างเหตุการณ์ของหน้า 16 บอร์ดที่ยังรันค่า CPLD เดิมทำให้ลำดับการเปิดไฟผิด จนสถานีถัดไปบูตไม่ขึ้น',
        'สิ่งที่กันเรื่องนี้ได้คือขั้นที่หกกับขั้นที่เจ็ด ปิดเปิดไฟแล้วอ่านเวอร์ชันจากเครื่องจริงทุกครั้ง ไม่ใช่ดูจากชื่อไฟล์'],
      p: '**verify** บอกแค่ว่าในชิปตรงกับไฟล์ ส่วนระบบใช้ของใหม่จริงหรือยัง ต้องอ่าน **จากเครื่องที่รันอยู่** หลังปิดเปิดไฟหรือรีบูต ไฟล์ ชิป และเครื่องที่รันอยู่ต้องตรงกันทั้งสามชั้น',
      photos: [{f: 'cpld_chip.jpg', t: 'CPLD แบบนี้เก็บค่าไว้ในตัว แต่หลายรุ่นต้องปิดเปิดไฟก่อนค่าใหม่จึงทำงาน'}, {f: 'bmc_chip.jpg', t: 'BMC ของจริง หลังอัปเดตแล้วต้องรีบูตก่อน อิมเมจใหม่จึงเริ่มทำงาน'}],
      kv: [['ชั้นไฟล์', 'checksum ตรงกับที่ปล่อยมา'], ['ชั้นชิป', 'verify อ่านกลับตรงกับไฟล์'], ['ชั้นเครื่องที่รันอยู่', 'เวอร์ชันที่ระบบรายงานตรงรายการ'], ['เริ่มใช้ของใหม่', 'BMC หลังรีบูต CPLD หลายรุ่นหลังปิดเปิดไฟ FPGA ตอนเปิดเครื่อง']],
      mis: ['ข้ามการปิดเปิดไฟเพราะอยากให้ **รอบเวลาสั้น**', 'เทียบเวอร์ชันจากชื่อไฟล์แทนค่าที่อ่านจากเครื่อง'],
      q: {q: 'ลง CPLD แล้วขึ้น VERIFIED แต่ยังไม่ได้ปิดเปิดไฟ บอร์ดรันค่าไหน', o: ['ค่าใหม่แน่นอน', 'ค่าเดิม ในหลายรุ่น', 'ไม่รันอะไรเลย'], a: 1, w: 'CPLD หลายรุ่นต้องปิดเปิดไฟก่อนค่าใหม่จึงทำงาน verify ผ่านจึงยังไม่พอ'}},
    {t: 'อ่านเวอร์ชันจากเครื่อง',
      say: ['การอ่านเวอร์ชันต้องอ่านจากเครื่องที่รันอยู่ ไม่ใช่อ่านจากชื่อไฟล์ และคำสั่งที่ใช้ขึ้นกับว่าเราอ่านชิ้นไหน',
        'BIOS ของฝั่ง host อ่านด้วยคำสั่ง dmidecode -s bios-version ดูหน้าจอเครื่องสถานี ค่าที่ได้คือ 1.08.0 ซึ่งเป็นเลขสมมติ',
        'BMC อ่านด้วยคำสั่ง ipmitool mc info แล้วดูบรรทัด Firmware Revision ในตัวอย่างนี้ได้ 2.10',
        'ถ้าใช้ Redfish ให้อ่านที่ FirmwareInventory ซึ่งรวมทุกตัวที่ BMC รู้จัก แต่ละตัวมีช่อง Version และชื่อ ID ต่างกันตามผู้ผลิต',
        'เวอร์ชันของ CPLD และ FPGA มักอ่านจาก register ของบอร์ด ซึ่งที่อยู่ต่างกันทุกสินค้า ต้องดูเอกสารสินค้าและถามพี่',
        'จากนั้นโปรแกรมเทียบค่าที่อ่านได้กับค่าที่คาดไว้ ถ้าตรงกันทุกตัวอักษรจึงผ่าน ลองแก้บรรทัดในการ์ดดู เช่น เปลี่ยน 2.10 เป็น 2.09',
        'ค่าที่คาดไว้ต้องมาจากไฟล์ของรุ่น ไม่เขียนตายไว้ในโค้ด เพราะเมื่อมีการเปลี่ยนรุ่นที่เรียกว่า ECO รายการเวอร์ชันก็เปลี่ยนตาม'],
      p: 'อ่านเวอร์ชัน **จากเครื่องจริง** BIOS ใช้ `dmidecode -s bios-version` BMC ใช้ `ipmitool mc info` บรรทัด Firmware Revision หรือ Redfish `FirmwareInventory` ส่วน CPLD/FPGA มักอ่านจาก register ของบอร์ด แล้วเทียบกับค่าที่คาดจาก **ไฟล์ของรุ่น**',
      photos: [{f: 'console_cable.jpg', t: 'นอกจากคำสั่งแล้ว ข้อความตอนบูตที่ออกทางสาย console ก็แสดงเวอร์ชันที่เครื่องรันอยู่'}],
      kv: [['BIOS', '`dmidecode -s bios-version`'], ['BMC', '`ipmitool mc info` บรรทัด Firmware Revision'], ['Redfish', '`FirmwareInventory` ช่อง `Version`'], ['CPLD / FPGA', 'register ของบอร์ด ดูเอกสารสินค้า ถามพี่']],
      mis: ['ใช้ **รายการเวอร์ชันเก่า** หลังมีการเปลี่ยนรุ่น (ECO)', 'เทียบเวอร์ชันจากชื่อไฟล์แทนค่าที่อ่านจากเครื่อง'],
      q: {q: 'ค่าที่คาดไว้ของแต่ละเวอร์ชันควรเก็บไว้ที่ไหน', o: ['เขียนตายไว้ในโค้ด', 'ในไฟล์ของรุ่น', 'ในชื่อไฟล์เฟิร์มแวร์'], a: 1, w: 'เมื่อมีการเปลี่ยนรุ่น รายการเวอร์ชันเปลี่ยน ค่าที่คาดจึงต้องมาจากไฟล์ของรุ่นที่อัปเดตตาม'}},
    {t: 'เทียบกับรายการแล้วบันทึก',
      say: ['ผลของทุกเครื่องต้องถูกบันทึกลงไฟล์ log ทั้งรอบที่ผ่านและรอบที่ตก',
        'ในตัวอย่างของหน้า 16 โปรแกรมเขียนแถวลงไฟล์ fw_log.csv หนึ่งแถวต่อหนึ่งชิ้น มีเวลา serial ชิ้นที่ลง เวอร์ชันที่คาด เวอร์ชันที่อ่านได้ และผล',
        'เวลาใช้แบบ ISO เช่น 2026-12-03T14:05:09 ซึ่งเรียงและค้นได้ง่าย ดูแถวใหม่ที่ต่อท้ายไฟล์ในภาพ',
        'ไฟล์ต้องเปิดด้วยโหมด a ซึ่งแปลว่าต่อท้าย ถ้าเผลอใช้ w ไฟล์จะถูกเขียนทับ และแถวเก่าทั้งหมดจะหายไป ลองสลับในการ์ดดู',
        'แถวที่ FAIL ก็ต้องอยู่ในไฟล์ ห้ามลบทิ้งและห้ามเขียนทับ เพราะเป็นหลักฐานที่ใช้ไล่สาเหตุ',
        'ใน log ควรมี serial สถานี เวลา ชิ้นที่ลง ชื่อไฟล์กับ sha256 เวอร์ชันที่คาดกับที่อ่านได้ ผล รหัส fail และ log ของเครื่องมือ',
        'ส่วนช่องจริงและการส่งผลเข้า MES ใช้ตามระบบของโรงงาน ให้ถามพี่ที่หน้างาน'],
      p: 'บันทึก **ทุกครั้ง ทั้งผ่านและตก** โดยต่อท้ายไฟล์ด้วยโหมด `a` ไม่ใช่ `w` ที่เขียนทับ เวลาใช้แบบ ISO และแต่ละแถวมี serial ชิ้นที่ลง เวอร์ชันที่คาด เวอร์ชันที่อ่านได้ และผล',
      kv: [['serial สถานี เวลา', 'ย้อนดูได้ว่าเครื่องไหน ที่ไหน เมื่อไหร่'], ['ชื่อไฟล์ + sha256', 'พิสูจน์ว่าใช้ไฟล์ไหน'], ['คาด กับ อ่านได้', 'เห็นทันทีว่าต่างกันตรงไหน'], ['ผล รหัส fail log ของเครื่องมือ', 'ไล่สาเหตุต่อได้']],
      mis: ["เขียนทับไฟล์ log แทนการต่อท้าย (`'w'` แทน `'a'`)", 'เก็บแค่ PASS/FAIL **ไม่เก็บ log ของเครื่องมือ**'],
      q: {q: "เปิดไฟล์ log ด้วยโหมด 'w' ทุกรอบ จะเกิดอะไร", o: ['แถวใหม่ต่อท้าย', 'แถวเก่าหายทุกครั้ง', 'ไฟล์ไม่ถูกเขียน'], a: 1, w: "'w' เปิดไฟล์ใหม่แล้วเขียนทับ แถวเก่าจึงหาย ต้องใช้ 'a' เพื่อต่อท้าย"}}
  ],
  draw(api) {
    I = api.iso(30, 440, 150); buildPts();
    const {poly, fy, fx, text, path, cbox, P} = I;
    let s = I.grid(-8, 20, -4, 14);
    const hlp = (id, x0, y0, x1, y1, z = .45) => `<polygon class="x16-hl" id="x16h${id}" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    // station PC
    s += stationPC(I, -4, 7, 2, 3, 2.8, -3.8, 5.3, 'x16pcled');
    s += text(-3, 8.5, 2.8, 'เครื่องสถานี', 'nm', -10);
    s += `<polyline class="x16-con" points="${P2.cab.map(p => p.map(f1).join(',')).join(' ')}"/>`;
    // chassis (open top)
    s += cbox(0, 0, 0, 13, 6, .3, '#2c3035');
    s += cbox(.3, .3, .3, 12.4, 5.3, .08, '#1f6b3a');
    s += cbox(0, 0, .3, 13, .25, 1.0, '#3a3f45') + cbox(0, 0, .3, .25, 6, 1.0, '#3a3f45');
    // fans at the back
    for (let k = 0; k < 4; k++) {
      const x = 1.2 + k * 1.5;
      s += cbox(x, .35, .38, 1.2, .9, .5, '#202124');
      const [cx, cy] = P(x + .6, .8, .9);
      s += `<ellipse class="x16-fanr" cx="${f1(cx)}" cy="${f1(cy)}" rx="13" ry="7.5"/><line class="x16-fan" data-x="${f1(cx)}" data-y="${f1(cy)}"/>`;
    }
    s += text(3.4, .5, 1.6, 'พัดลม', 'sb', -6);
    // chips
    s += hlp('bios', CHIP.bios[0] - .4, CHIP.bios[1] - .4, CHIP.bios[0] + 1.6, CHIP.bios[1] + 1.4) + I.ic(CHIP.bios[0], CHIP.bios[1], 1.2, .9, '', {z: .38, pins: 4});
    s += text(CHIP.bios[0] + .6, CHIP.bios[1] + 2.2, .4, 'BIOS', 'x16-silk', 0);
    s += hlp('bmc', CHIP.bmc[0] - .4, CHIP.bmc[1] - .4, CHIP.bmc[0] + 2.2, CHIP.bmc[1] + 2.2) + I.ic(CHIP.bmc[0], CHIP.bmc[1], 1.8, 1.8, 'BMC', {z: .38, quad: true, pins: 5, fs: 9});
    s += cbox(5.6, 2.2, .38, 2.2, 2.2, .3, '#3a3d42');
    for (let k = 0; k < 5; k++) s += cbox(5.7 + k * .42, 2.25, .68, .14, 2.1, .7, '#b9bfc6');
    s += text(6.7, 3.3, 1.4, 'ASIC', 'sb', -4);
    s += hlp('cpld', CHIP.cpld[0] - .4, CHIP.cpld[1] - .4, CHIP.cpld[0] + 1.8, CHIP.cpld[1] + 1.8) + I.ic(CHIP.cpld[0], CHIP.cpld[1], 1.4, 1.4, 'CPLD', {z: .38, quad: true, pins: 4, fs: 8});
    s += hlp('fpga', CHIP.fpga[0] - .4, CHIP.fpga[1] - .4, CHIP.fpga[0] + 2.3, CHIP.fpga[1] + 2.3) + I.ic(CHIP.fpga[0], CHIP.fpga[1], 1.9, 1.9, 'FPGA', {z: .38, quad: true, pins: 5, fs: 9});
    s += I.mlcc(3.4, 3.4, .38) + I.smdR(9.6, 1.0, .38, '102', {fs: 6}) + I.mlcc(12.1, 3.0, .38, {along: 'y'});
    s += path([[1.4, 4.6, .4], [2.6, 4.6, .4], [2.6, 3.1, .4]], 'x16-con').replace('x16-con', 'x16-con" style="stroke:#c9a23a;stroke-width:1.6;opacity:.7');
    // front panel with QSFP cages, console port, serial label
    s += cbox(0, 5.75, 0, 13, .25, 1.3, '#2c3035');
    for (let k = 0; k < 7; k++) s += fy(6, 4.6 + k * 1.15, 5.5 + k * 1.15, .25, .95, 'x16-sock');
    s += fy(6, .9, 1.8, .35, .85, 'x16-sock') + text(1.35, 6.3, 0, 'console', 'sb', 14);
    s += hlp('lab', 2.3, 6.0, 4.4, 6.6, 0) + fy(6.01, 2.5, 4.2, .4, 1.0, 'x16-lbl') + text(3.35, 6.02, .7, 'SN0001', 'x16-silk', 4).replace('x16-silk', 'x16-silk" style="fill:#222');
    s += `<polygon id="x16dim" class="x16-dim" style="opacity:0" points="${I.pts([[.3, .3, .47], [12.7, .3, .47], [12.7, 5.6, .47], [.3, 5.6, .47]])}"/>`;
    s += text(9.5, 6.4, 0, 'สวิตช์ที่กำลังลงเฟิร์มแวร์ (เปิดฝา)', 'sb', 36);
    // PSU / power
    s += hlp('psu', 14.1, -1.4, 16.9, 1.4, 0) + cbox(14.5, -1, 0, 2, 2, 1.1, '#e8e4dc') + `<circle id="x16pwr" class="x16-led" r="3.2" cx="${f1(P(15.5, 1, .8)[0])}" cy="${f1(P(15.5, 1, .8)[1])}"/>`;
    s += path([[14.5, 0, .4], [13, 0, .4]], 'x16-con').replace('x16-con', 'x16-con" style="stroke:#222;stroke-width:3');
    s += text(15.5, 1.4, 0, 'สวิตช์ไฟ', 'sb', 14);
    // barcode scanner
    s += cbox(4.2, 8.6, 0, .8, 1.6, .5, '#2c3035') + cbox(4.3, 8.6, .5, .6, .5, .6, '#c9a23a');
    s += text(4.6, 10.4, 0, 'เครื่องสแกน', 'sb', 12);
    s += `<line id="x16las"/>`;
    // 8-step track
    s += `<g transform="translate(14,10)">${STEPS8.map((st, i) => `<g class="x16-s" transform="translate(${i * 127},0)"><rect width="118" height="44" rx="6"/><text x="59" y="19" text-anchor="middle">${st[0]}</text><text class="d" x="59" y="36" text-anchor="middle">${st[1]}</text></g>${i < 7 ? `<polyline class="x16-arr" points="${i * 127 + 119},22 ${i * 127 + 126},22"/>` : ''}`).join('')}</g>`;
    // three layers (step 2)
    s += `<g id="x16lay" style="opacity:0" transform="translate(800,92)">${[['ไฟล์', 'checksum'], ['ชิป', 'verify'], ['เครื่องที่รันอยู่', 'เวอร์ชัน']].map(([a, b], i) => `<g class="x16-ly" transform="translate(0,${i * 50})"><rect width="226" height="40" rx="6"/><text x="12" y="25">${a}: ${b}</text><text class="m" x="214" y="25" text-anchor="end">…</text></g>${i < 2 ? `<polyline class="x16-arr" points="113,${i * 50 + 41} 113,${i * 50 + 49}"/>` : ''}`).join('')}</g>`;
    // terminal
    s += `<g class="x16-term" transform="translate(10,430)"><rect class="b" width="370" height="96" rx="6"/><rect class="h" width="370" height="22" rx="6"/><text class="t" x="10" y="15">หน้าจอเครื่องสถานี</text>${[0, 1, 2].map(i => `<text class="x16-tl" x="12" y="${44 + i * 20}"></text>`).join('')}</g>`;
    // csv panel
    s += `<g class="x16-csvp" transform="translate(620,456)"><rect class="b" width="410" height="112" rx="6"/><text class="t" x="10" y="18">fw_log.csv (ต่อท้าย)</text><text x="10" y="38" style="fill:var(--ink2)">เวลา,serial,ชิ้น,คาด,อ่านได้,ผล</text>${[0, 1, 2, 3].map(i => `<text class="x16-cl" x="10" y="${56 + i * 17}"></text>`).join('')}</g>`;
    s += hlp('log', 0, 0, 0, 0, 0).replace(/points="[^"]*"/, `points="616,452 1034,452 1034,572 616,572"`);
    for (let k = 0; k < 8; k++) s += `<circle class="x16-pk" r="5" style="opacity:0"/>`;
    return s;
  },
  before(api, k) {
    reset(api);
    api.cardB(['ผลของเครื่องนี้', 'เทียบสามชั้น', 'เวอร์ชันที่อ่านได้', 'แถวที่บันทึก'][k], 'ตัวอย่าง', api.logTable([['เวลา', 'ขั้น', 'ผล'], ['กรณี', 'ผ่านชั้นไหน', 'ผล'], ['ชิ้น', 'คำสั่ง', 'ได้'], ['เวลา', 'serial', 'ผล']][k], 'กด PLAY แล้วดูทีละขั้น'));
    if (k > 0) { for (let i = 0; i < 8; i++) stState[i] = 'ok'; track(api); }
  },
  step(api, k) {
    if (k === 0) { failAt = -1; cardFlow(api); }
    if (k === 1) { scn = 3; cardLayers(api); }
    if (k === 2) { raw = 'Firmware Revision         : 2.10'; listV = 'now'; cardVer(api); }
    if (k === 3) { mode = 'a'; fileRows = []; nextSn = 1; nextPass = true; cardCsv(api); }
  },
  async play(api, k) {
    await motion(api);
    FLOW = null; pwr = 1; hl(); frame(api, 0); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); stState = []; setStep(api, 0); stepAct(api, 0); chipXY(api, -2, 0, 2, 'ห้าเครื่อง แต่ละเครื่องมีอาการต่างกัน'); }
      if (i === 1) { setStep(api, 0, 'ok'); setStep(api, 5); stepAct(api, 5); chipXY(api, -2, 0, 2, 'ลองเปิดนิสัยลัดขั้นทีละแบบ', 'may'); }
      if (i === 2) { setStep(api, 6); stepAct(api, 6); hl('log'); api.chip(600, 440, 'ดูว่าเครื่องไหนหลุด และ log เหลืออะไร'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลองรันห้าเครื่อง', run: 'รันห้าเครื่อง',
    photos: [{f: 'console_cable.jpg', t: 'ถ้าเครื่องไหนอ่านเวอร์ชันไม่ตรง สาย console แบบนี้ช่วยดูข้อความตอนบูตว่าเครื่องรันอะไรอยู่'}],
    say: ['ในห้องทดลองนี้ มีห้าเครื่องที่จะผ่านสถานีลงเฟิร์มแวร์ และแต่ละเครื่องมีอาการต่างกันตามที่เขียนในการ์ด',
      'ลองรันครั้งแรกโดยไม่เปิดนิสัยอะไรเลย แล้วรันอีกครั้งโดยเปิดนิสัยลัดขั้นทีละแบบ เช่น ข้ามการปิดเปิดไฟ หรือเทียบเวอร์ชันจากชื่อไฟล์',
      'ดูว่าเครื่องไหนถูกบันทึกว่าผ่านทั้งที่ยังรันเวอร์ชันผิด และดูว่าไฟล์ log เหลือแถวอะไรบ้าง'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
