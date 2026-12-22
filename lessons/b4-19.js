/* เครื่องมือทดสอบ เล่ม 4 · หน้า 19 อ่านผล burn-in และ log ความร้อน
   Facts: TestBench/handbook/summary5/p19_burnin_result.py (five log sources on one timeline, example Fan 3 -> hotter -> FEC -> FAIL;
   three clocks: SEL uses the BMC clock, host Linux, chamber PC; note offsets with `ipmitool sel time get` vs `date` vs chamber screen;
   BMC 3 min slow: host FAIL 11:05 ~ SEL 11:02; don't `sel time set` (manual says clear SEL first), ask a senior;
   ΔT = unit sensor − chamber air, stable for a good unit, growing points at cooling, compare max with ucr from sdr;
   pandas merge_asof backward with tolerance 2 min -> NaN, base = median of the first hour, print rows dT > base + 10 (sample output);
   NIST interval failure rate = fails ÷ (good at start × hours), 400 units 6/2/1 and the try-it 1 of 391; pattern table; minimum record;
   พลาดบ่อย box).
   Real computation: clock offset conversion, merge_asof with tolerance on generated sample rows that reproduce the page output,
   median baseline and flagged rows, interval failure rate with the right and the wrong denominator, pattern -> first suspect. */
{
const f1 = v => v.toFixed(1);
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const p2 = n => String(n).padStart(2, '0');
const hms = s => { s = ((Math.round(s) % 86400) + 86400) % 86400; return `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`; };
const hm = s => hms(s).slice(0, 5);
const parseT = v => { const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/.exec(v); return m && +m[2] < 60 && +(m[3] || 0) < 60 && +m[1] < 24 ? +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) : null; };

/* ---------- sample data that reproduces the page's pandas output ---------- */
const T0 = 8 * 3600 + 40;                                   // 08:00:40, first unit row (sample)
const DUT = Array.from({length: 42}, (_, i) => ({t: T0 + i * 300, asic: i <= 30 ? 78 : 78 + 1.5 * (i - 30)}));
const chamberRows = gap => { const r = []; for (let t = 8 * 3600; t <= 11.5 * 3600; t += 60) if (!(gap && t >= 10 * 3600 + 58 * 60 && t <= 11 * 3600 + 12 * 60)) r.push({t, air: 45}); return r; };
function mergeAsof(gap, tol) {
  const ch = chamberRows(gap);
  return DUT.map((d, i) => {
    let m = null; for (const c of ch) { if (c.t <= d.t) m = c; else break; }
    const ok = m && (!tol || d.t - m.t <= 120);
    return {i, t: d.t, asic: d.asic, air: ok ? m.air : NaN, age: m ? d.t - m.t : NaN, dT: ok ? d.asic - m.air : NaN};
  });
}
const median = a => { const s = a.filter(v => !isNaN(v)).sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

/* ---------- NIST interval failure rate ---------- */
let RT = {n0: 400, f: [6, 2, 1, 1], wrong: false};
function rates() {
  let good = RT.n0; return RT.f.map((f, k) => { const den = RT.wrong ? RT.n0 : good, r = f / (den * 4), row = {k, good, f, den, r}; good -= f; return row; });
}

/* ---------- scene layout ---------- */
const X = h => 200 + h * 150;                       // hour -> x in the lanes view
const LANES = [['ตู้ (air, TC)', 'chamber log', 'y'], ['sensors / sdr', 'เล่ม 4 หน้า 10, 13', 'b'], ['SEL', 'เล่ม 4 หน้า 13', 'v'], ['FEC, error', 'เล่ม 4 หน้า 19', 'g'], ['โปรแกรมทดสอบ', 'PASS / FAIL', 'k']];
const LY = i => 52 + i * 46;
const EV = [{h: 3.0, lane: 2, t: 'Fan 3'}, {h: 3.5, lane: 3, t: '+FEC'}, {h: 4.1, lane: 4, t: 'FAIL'}];
const TM = {x: 440, y: 304, w: 592, lh: 18, n: 14};
let I, ph = 0, hcur = 0, hOn = true, reveal = false, fanBad = false, failSlot = -1, slotBad = new Set(), view = 'lanes', selFix = false, pdu = false;
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x19t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x19-tl ' + (l?.c || '')); } }
function tPush(api, t, c = '') { TL.push({t, c}); while (TL.length > TM.n) TL.shift(); tRender(api); }
function tClear(api) { tTok++; TL = []; tRender(api); }
async function tType(api, cmd, out = [], cls = '', pre = '$ ') {
  const tok = ++tTok; tPush(api, pre, 'p');
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = pre + cmd.slice(0, k); tRender(api); await api.sleep(24); }
  if (tok !== tTok) return; TL[TL.length - 1].t = pre + cmd; tRender(api);
  for (const l of out) { await api.sleep(120); if (tok !== tTok) return; typeof l === 'string' ? tPush(api, l, cls) : tPush(api, l.t, l.c); }
}

/* ---------- views ---------- */
function setView(api, v) { view = v; ['lanes', 'clock', 'dt', 'rate', 'case'].forEach(n => { api.q('#x19v' + n).style.opacity = n === v ? 1 : 0; }); }
const hl = (api, ...ids) => api.qa('.x19-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id.slice(5))));
function lanesAt(api, h) {
  EV.forEach((e, i) => { api.q('#x19e' + i).style.opacity = !reveal || h >= e.h ? 1 : .12; });
  const fec = h < 3.5 ? 0 : Math.round((h - 3.5) * 180);
  api.q('#x19fec').textContent = reveal && h < 3.5 ? '' : `FEC ${reveal ? fec : 108}`;
  api.q('#x19cur').setAttribute('transform', `translate(${f1(X(h))},0)`);
  api.q('#x19ch').textContent = `ชม. ${h.toFixed(1)}`;
}
const sensY = h => LY(1) + 14 - (h < 2.6 ? 0 : Math.min(1, (h - 2.6) / 1.4) ** 1.6 * 26);
// clocks: host reference, BMC 3 min slow (page), chamber +1 min (sample)
let CK = {bmc: -180, cham: 60};
const HOSTFAIL = 11 * 3600 + 5 * 60, SELRAW = 11 * 3600 + 3 * 60 + 20;   // SEL sample line written at BMC 11:03:20
const ZX = s => 200 + (s - (10 * 3600 + 58 * 60)) / 60 * 58;             // 10:58 .. 11:11 host time
function clockAt(api) {
  const base = 11 * 3600 + 4 * 60 + 30 + ph * 2;
  api.q('#x19kh').textContent = hms(base); api.q('#x19kb').textContent = hms(base + CK.bmc); api.q('#x19kc').textContent = hms(base + CK.cham);
  const x = ZX(selFix ? SELRAW - CK.bmc : SELRAW);
  api.q('#x19sel').setAttribute('transform', `translate(${f1(x)},0)`);
  api.q('#x19selt').textContent = selFix ? `SEL ${hm(SELRAW)} → เวลา host ${hm(SELRAW - CK.bmc)}` : `SEL ${hm(SELRAW)} (ยังไม่ชดเชย)`;
  api.q('#x19selw').textContent = selFix ? 'เกิดหลัง FAIL' : 'ดูเหมือนเกิดก่อน FAIL';
  api.q('#x19selw').setAttribute('class', 'x19-it ' + (selFix ? 'g' : 'r'));
}
// ΔT chart (08:00 .. 11:30)
const DX = t => 200 + (t - 8 * 3600) / (3.5 * 3600) * 780, DY = c => 270 - (c - 30) / 70 * 220;
let dtCur = 0, MG = 10, tol = true, gap = false;
function dtAt(api) {
  const i = Math.floor(dtCur) % DUT.length, d = DUT[i];
  api.q('#x19dc').setAttribute('transform', `translate(${f1(DX(d.t))},0)`);
  api.q('#x19dA').setAttribute('cy', f1(DY(d.asic))); api.q('#x19dB').setAttribute('cy', f1(DY(45)));
  api.q('#x19dl').setAttribute('y1', f1(DY(d.asic))); api.q('#x19dl').setAttribute('y2', f1(DY(45)));
  api.q('#x19dv').setAttribute('y', f1((DY(d.asic) + DY(45)) / 2 + 4));
  api.q('#x19dv').textContent = `ΔT ${f1(d.asic - 45)}`; api.q('#x19dv').setAttribute('class', 'x19-it ' + (d.asic - 45 > 33 + MG ? 'r' : 'b'));
  api.q('#x19dtm').textContent = hms(d.t);
}
function drawDT(api) {
  const m = mergeAsof(gap, tol), base = median(m.slice(0, 12).map(r => r.dT));
  api.q('#x19asic').setAttribute('points', DUT.map(d => `${f1(DX(d.t))},${f1(DY(d.asic))}`).join(' '));
  api.q('#x19thr').setAttribute('y1', f1(DY(45 + base + MG))); api.q('#x19thr').setAttribute('y2', f1(DY(45 + base + MG)));
  api.q('#x19thrt').setAttribute('y', f1(DY(45 + base + MG) - 6)); api.q('#x19thrt').textContent = `ค่าปกติ ${f1(base)} + ${MG} = ΔT ${f1(base + MG)}`;
  api.q('#x19flag').innerHTML = m.filter(r => r.dT > base + MG).map(r => `<circle cx="${f1(DX(r.t))}" cy="${f1(DY(r.asic))}" r="5"/>`).join('') + m.filter(r => isNaN(r.dT)).map(r => `<text x="${f1(DX(r.t))}" y="${f1(DY(r.asic) - 10)}" text-anchor="middle">NaN</text>`).join('');
  return {m, base};
}
function drawRate(api) {
  const R = rates(), mx = Math.max(.004, ...R.map(r => r.r));
  R.forEach((r, k) => {
    const h = r.r / mx * 170, b = api.q('#x19b' + k);
    b.setAttribute('y', f1(250 - h)); b.setAttribute('height', f1(Math.max(1, h)));
    b.setAttribute('class', 'x19-bar ' + (k === 0 ? 'r' : k > 0 && r.r >= R[k - 1].r - 1e-9 ? 'r' : 'y'));
    const t = api.q('#x19bt' + k); t.setAttribute('y', f1(244 - h)); t.textContent = r.r.toFixed(5);
    api.q('#x19bf' + k).textContent = `${r.f} ÷ (${r.den} × 4)`;
  });
  const last = R[3], prev = R[2], down = last.r < prev.r - 1e-9;
  api.q('#x19rn').textContent = down ? 'อัตราเสียลดลงทุกช่วง = จับช่วงเสียง่ายได้' : 'ช่วงท้ายยังไม่ลดลง: ช่วงเสียง่ายอาจยังไม่จบ ส่งข้อมูลให้ทีม';
  api.q('#x19rn').setAttribute('class', 'x19-it ' + (down ? 'g' : 'r'));
  return R;
}

/* ---------- lab cases (table from the page; serials and hours are samples) ---------- */
const ANS = ['ช่องในตู้ สาย หรือ loopback ของช่องนั้น', 'ตู้หรือไฟ ดู chamber log กับ PDU ช่วงนั้น', 'จุดที่ยืดหดไม่เท่ากัน จด phase ของ profile ไว้', 'เครื่องมีจุดอ่อน (เล่ม 1 หัวข้อ 7.9) ห้ามปิดงาน', 'ไม่ผ่าน ไล่ lane ตามเล่ม 4 หน้า 19, 22'];
const CASES = [
  {n: 'ช่องเดิมตกซ้ำ', a: 0, ev: [{r: 1, x: .3, t: 'รอบ 1 SW8A1234567 FAIL'}, {r: 1, x: .78, t: 'รอบ 2 SW8A1234590 FAIL'}],
    log: ['รอบ 1  ช่อง 2  SW8A1234567  FAIL ชม. 1.8', 'รอบ 2  ช่อง 2  SW8A1234590  FAIL ชม. 4.6', 'ช่อง 1, 3, 4 ผ่านทั้งสองรอบ'], slots: [1], rec: ['ช่อง 2 (ทั้งสองรอบ)', 'SW8A1234567, SW8A1234590', 'ชม. 1.8 และ 4.6', 'ค้างร้อน', 'อากาศ 45 °C TC 52 °C', 'ASIC ปกติ', 'ไม่มีบรรทัดใหม่', 'port ของช่อง 2 error เพิ่ม']},
  {n: 'หลายเครื่องตกพร้อมกัน', a: 1, ev: [0, 1, 2, 3].map(r => ({r, x: .55, t: r === 0 ? 'FAIL ทุกช่อง ชม. 3.2' : 'FAIL'})).concat([{r: 4, x: .55, t: 'PDU ไฟกระพริบ'}]),
    log: ['ชม. 3.2  ช่อง 1–4  FAIL พร้อมกัน', 'chamber log ชม. 3.2  มีเหตุการณ์ที่ตู้', 'PDU ช่วงเดียวกัน  ไฟเข้าไม่ปกติ'], slots: [0, 1, 2, 3], rec: ['ช่อง 1–4', 'ทั้งสี่เครื่อง', 'ชม. 3.2', 'ขาลง', 'ดูช่วงนั้นใน chamber log', 'ทุกเครื่องเหมือนกัน', 'AC lost ทุกเครื่อง', 'ลิงก์หลุดพร้อมกัน']},
  {n: 'ตกเฉพาะช่วง ramp', a: 2, ev: [{r: 0, x: .08, t: 'FAIL ขาขึ้น'}, {r: 0, x: .66, t: 'FAIL ขาลง'}, {r: 0, x: .89, t: 'FAIL ขาขึ้น'}],
    log: ['ช่อง 1  FAIL ขาขึ้น  ผ่านตอนค้าง', 'ช่อง 1  FAIL ขาลง  ผ่านตอนค้าง', 'ตกทุกครั้งที่อุณหภูมิกำลังเปลี่ยน'], slots: [0], rec: ['ช่อง 1', 'SW8A1234567', 'หลายครั้ง', 'ขาขึ้นและขาลง', 'อากาศกำลังเปลี่ยน', 'ปกติ', 'ไม่มี', 'error เฉพาะช่วง ramp']},
  {n: 'ตกตอนค้างร้อน เย็นแล้วผ่าน', a: 3, ev: [{r: 2, x: .3, t: 'FAIL ค้างร้อน'}, {r: 2, x: .5, t: 'retest ตอนเย็น PASS'}],
    log: ['ช่อง 3  FAIL ระหว่างค้างร้อน', 'ช่อง 3  retest ตอนเย็น  PASS', 'ห้ามปิดงานเพราะเย็นแล้วผ่าน'], slots: [2], rec: ['ช่อง 3', 'SW8A1234571', 'ชม. 2.0', 'ค้างร้อน', 'อากาศ 45 °C TC 53 °C', 'ASIC ใกล้ ucr', 'บรรทัดอุณหภูมิ', 'error ช่วงร้อน']},
  {n: 'ลิงก์ขึ้น แต่ FEC_UNCORR เพิ่ม', a: 4, ev: [{r: 3, x: .4, t: 'link up'}, {r: 3, x: .72, t: 'FEC_UNCORR +214'}],
    log: ['ช่อง 4  link up ทุก port', 'ช่อง 4  port 3  FEC_UNCORR ก่อน 0  หลัง 214', 'ลิงก์ขึ้นไม่ได้แปลว่าผ่าน'], slots: [3], rec: ['ช่อง 4', 'SW8A1234580', 'จบรอบ', 'ทั้งรอบ', 'อากาศ 45 °C', 'ปกติ', 'ไม่มี', 'FEC_UNCORR +214 port 3']}
];
const REC = ['ช่อง', 'ซีเรียล', 'ชั่วโมงที่ตก', 'phase ของ profile', 'อุณหภูมิอากาศและ TC', 'เซนเซอร์เครื่อง', 'บรรทัด SEL', 'ส่วนต่างตัวนับ'];
let LB = {c: 0, played: false, pick: -1}, labCur = -1;

/* ---------- frame ---------- */
function frame(api, dt) {
  ph += dt * .001;
  if (hOn) { hcur += dt * .001 * .16; if (hcur > 5.3) hcur = 0; }
  if (view === 'lanes') lanesAt(api, hcur);
  if (view === 'clock') clockAt(api);
  if (view === 'dt') { dtCur += dt * .001 * 1.3; dtAt(api); }
  if (view === 'case') { const x = labCur < 0 ? (ph * .08) % 1 : labCur; api.q('#x19lc').setAttribute('transform', `translate(${f1(200 + x * 750)},0)`); }
  if (view === 'rate') api.qa('.x19-bar').forEach((b, k) => { b.style.opacity = f1(.75 + .25 * Math.sin(ph * 3 - k)); });
  // rack: fans, traffic, leds
  api.qa('.x19-fan').forEach((f, i) => {
    const slow = fanBad && f.dataset.u === '1' && f.dataset.k === '2';
    const a = (f._a = (f._a || i) + dt * (slow ? .002 : .016)), x = +f.dataset.x, y = +f.dataset.y;
    f.setAttribute('x1', f1(x + 6 * Math.cos(a))); f.setAttribute('y1', f1(y + 8 * Math.sin(a))); f.setAttribute('x2', f1(x - 6 * Math.cos(a))); f.setAttribute('y2', f1(y - 8 * Math.sin(a)));
  });
  api.qa('.x19-pk').forEach((d, i) => {
    const u = i % 4; if (slotBad.has(u)) { d.style.opacity = 0; return; }
    const path = api.q('#x19lb' + u), L = path.getTotalLength(), p = path.getPointAtLength(((ph * .5 + Math.floor(i / 4) * .5) % 1) * L);
    api.at(d, [p.x, p.y]); d.style.opacity = 1;
  });
  for (let u = 0; u < 4; u++) api.q('#x19u' + u).classList.toggle('bad', slotBad.has(u));
  api.qa('.x19-pl').forEach((l, i) => { l.style.opacity = pdu ? (Math.sin(ph * 14 + i) > 0 ? 1 : .15) : 1; });
  api.qa('.x19-hl.on').forEach(h => { h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
async function motion(api) { do { await ambient(api, 1500); await api.sleep(10); } while (talking()); }
function reset(api) {
  hcur = 0; hOn = true; reveal = false; fanBad = false; slotBad = new Set(); pdu = false; selFix = false; CK = {bmc: -180, cham: 60};
  MG = 10; tol = true; gap = false; RT = {n0: 400, f: [6, 2, 1, 1], wrong: false}; labCur = -1;
  setView(api, 'lanes'); hl(api); tClear(api); api.chip(null); drawDT(api); drawRate(api); frame(api, 0);
}

/* ---------- cards ---------- */
let hSel = 3.2;
function cardLanes(api) {
  const h = hSel, asic = 78 + (h < 2.6 ? 0 : Math.min(1, (h - 2.6) / 1.4) ** 1.6 * 13.5), seen = EV.filter(e => h >= e.h).map(e => e.t);
  api.cardA('ห้าแหล่งที่ชั่วโมงนี้', 'เลื่อนเวลา (ค่าตัวอย่าง)', `<label class="sl">ชั่วโมงที่ <input id="x19h" type="range" min="0" max="5" step="0.1" value="${h}"> <b>ชม. ${h.toFixed(1)}</b></label>
    <div class="x19-pick"><span><small>ตู้</small> อากาศ <b>45.0 °C</b></span><span><small>sensors</small> ASIC <b>${f1(asic)} °C</b> ΔT ${f1(asic - 45)}</span>
    <span><small>SEL</small> ${h >= 3 ? '<b>Fan 3</b>' : 'ไม่มีบรรทัดใหม่'}</span><span><small>FEC</small> ${h >= 3.5 ? `<b>เพิ่มขึ้น</b>` : 'ไม่เพิ่ม'}</span><span><small>โปรแกรม</small> ${h >= 4.1 ? api.res('FAIL', 'bad') : api.res('ยังผ่าน', 'ok')}</span></div>
    <p class="defnote">ลำดับที่เห็นแล้ว: ${seen.length ? seen.join(' แล้ว ') : 'ยังไม่มีเหตุการณ์'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x19h') return; hSel = +e.target.value; hOn = false; hcur = hSel; reveal = true; frame(api, 0); cardLanes(api); document.getElementById('x19h').focus(); };
}
let ck = {bmc: -3, host: '11:05'};
function cardClock(api) {
  const t = parseT(ck.host), sel = t == null ? null : t + ck.bmc * 60;
  api.cardA('แปลงเวลาข้ามนาฬิกา (คำนวณจริง)', 'แก้ได้', `<label class="sl">BMC ${ck.bmc < 0 ? 'ช้ากว่า' : ck.bmc > 0 ? 'เร็วกว่า' : 'ตรงกับ'} host <input id="x19bo" type="range" min="-10" max="10" step="1" value="${ck.bmc}"> <b>${Math.abs(ck.bmc)} นาที</b></label>
    <div class="x19-fin"><label>FAIL บนนาฬิกา host<input id="x19ht" value="${api.esc(ck.host)}" autocomplete="off" inputmode="numeric"></label></div>
    <div class="x19-f">${sel == null ? '<b class="x19-hot">เขียนเวลาแบบ ชั่วโมง:นาที เช่น 11:05</b>' : `SEL = host ${ck.bmc < 0 ? '−' : '+'} ${Math.abs(ck.bmc)} นาที = <b>${hm(sel)}</b><br>ให้ค้น SEL รอบ ๆ ${hm(sel)} ไม่ใช่ ${hm(t)}`}</div>
    <p class="defnote">จดส่วนต่างก่อนเริ่มอบ: <code>ipmitool sel time get</code> เทียบกับ <code>date</code> บน host และเวลาบนจอตู้ อย่าสั่ง <code>sel time set</code> เอง</p>`);
  api.A.oninput = e => {
    if (e.target.id === 'x19bo') { ck.bmc = +e.target.value; CK.bmc = ck.bmc * 60; cardClock(api); document.getElementById('x19bo').focus(); }
    if (e.target.id === 'x19ht') { ck.host = e.target.value; const pos = e.target.selectionStart; cardClock(api); const el = document.getElementById('x19ht'); el.focus(); el.setSelectionRange(pos, pos); }
  };
}
function cardDT(api) {
  const {m, base} = drawDT(api), fl = m.filter(r => r.dT > base + MG).slice(0, 3), nan = m.filter(r => isNaN(r.dT));
  const row = r => `<tr><td>${r.i}</td><td>${hms(r.t)}</td><td>${isNaN(r.air) ? 'NaN' : f1(r.air)}</td><td>${f1(r.asic)}</td><td>${isNaN(r.dT) ? 'NaN' : f1(r.dT)}</td></tr>`;
  api.cardA('merge_asof บนข้อมูลตัวอย่าง (คำนวณจริง)', 'ลองเปลี่ยนแล้วดูแถวที่พิมพ์', `<label class="sl">เกินค่าปกติ <input id="x19mg" type="range" min="2" max="16" step="1" value="${MG}"> <b>${MG} °C</b></label>
    <div class="defs" style="padding-top:0"><button data-k="tol" aria-pressed="${tol}">tolerance 2 นาที</button><button data-k="gap" aria-pressed="${gap}">ตู้ไม่ได้บันทึก 10:58–11:12</button></div>
    <div class="x19-f">base = ค่ามัธยฐาน ΔT ชั่วโมงแรก = <b>${f1(base)}</b> พิมพ์แถวที่ ΔT &gt; ${f1(base + MG)}</div>
    <div class="mes" style="max-height:170px"><table><thead><tr><th></th><th>time</th><th>air_c</th><th>asic_c</th><th>dT</th></tr></thead><tbody>${fl.map(row).join('') || '<tr><td colspan="5">ไม่มีแถวที่เกิน</td></tr>'}</tbody></table></div>
    <p class="defnote">${gap ? (tol ? `มี ${nan.length} แถวที่ได้ NaN เพราะตู้ไม่มีค่าภายใน 2 นาที เราจึงรู้ว่าข้อมูลขาด` : `<b class="x19-hot">ไม่มี tolerance แถวช่วงที่ขาดจะไปหยิบค่าตู้เก่าถึง ${Math.round(Math.max(...m.map(r => r.age)) / 60)} นาทีมาใช้แบบเงียบ ๆ</b>`) : 'ตู้บันทึกทุกนาที ทุกแถวของเครื่องจึงจับคู่ได้'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x19mg') return; MG = +e.target.value; cardDT(api); document.getElementById('x19mg').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'tol') tol = !tol; else gap = !gap; cardDT(api); };
}
function cardRate(api) {
  const R = drawRate(api);
  api.cardA('อัตราเสียแต่ละช่วง (คำนวณจริง)', 'แก้จำนวนที่ตกได้', `<div class="x19-rt">${R.map(r => `<label>ชม. ${r.k * 4}–${r.k * 4 + 4}<input id="x19f${r.k}" type="number" min="0" max="50" value="${r.f}"></label><span>ดีตอนต้น ${r.good}</span><b>${r.f} ÷ (${r.den} × 4) = ${r.r.toFixed(5)}</b>`).join('')}</div>
    <div class="defs"><button data-w="0" aria-pressed="${!RT.wrong}">หารด้วยจำนวนที่ยังดีตอนต้นช่วง</button><button data-w="1" aria-pressed="${RT.wrong}">หารด้วย 400 ทุกช่วง (ผิด)</button></div>
    <p class="defnote">${R[3].r < R[2].r - 1e-9 ? api.res('ลดลง', 'ok') + ' จับช่วงเสียง่ายได้' : api.res('ยังไม่ลด', 'may') + ' ช่วงเสียง่ายอาจยังไม่จบ หรือมีสาเหตุอื่น ส่งข้อมูลให้ทีมดู ไม่ใช่ตัดสินเอง'}</p>`);
  api.A.oninput = e => { const m = /^x19f(\d)$/.exec(e.target.id); if (!m) return; const v = Math.max(0, Math.min(50, Math.round(+e.target.value || 0))); RT.f[+m[1]] = v; cardRate(api); const el = document.getElementById(e.target.id); el.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; RT.wrong = b.dataset.w === '1'; cardRate(api); };
}

/* ---------- lab ---------- */
function drawCase(api) {
  const C = CASES[LB.c];
  api.q('#x19cev').innerHTML = C.ev.map((e, k) => `<g class="x19-ev" id="x19ce${k}" style="opacity:0"><rect x="${f1(200 + e.x * 750 - 4)}" y="${150 + e.r * 28 - 13}" width="${e.t.length * 7.4 + 14}" height="22" rx="4"/><text x="${f1(200 + e.x * 750 + 3)}" y="${150 + e.r * 28 + 3}">${api.esc(e.t)}</text></g>`).join('');
}
function labCard(api) {
  api.cardA('สืบเครื่องที่ตก', 'เลือกเคส กดเล่นเคส แล้วเลือกคำตอบ', `<div class="defs">${CASES.map((c, i) => `<button data-c="${i}" aria-pressed="${i === LB.c}">เคส ${i + 1}</button>`).join('')}</div>
    <p class="defnote" style="margin-top:0">${LB.played ? `เห็นอาการ: <b>${CASES[LB.c].n}</b>` : 'กด เล่นเคส ก่อน แล้วดูว่าเกิดอะไรที่ช่องไหน ตอนไหน'}</p>
    <div class="x19-ans">${ANS.map((a, i) => `<button data-a="${i}" ${LB.played ? '' : 'disabled'} class="${LB.pick === i ? (i === CASES[LB.c].a ? 'right' : 'wrong') : ''}">${api.esc(a)}</button>`).join('')}</div>`);
  api.A.onclick = e => {
    const c = e.target.closest('[data-c]'); if (c) { LB = {c: +c.dataset.c, played: false, pick: -1}; slotBad = new Set(); pdu = false; drawCase(api); labCard(api); api.side(labSide(api)); return; }
    const a = e.target.closest('[data-a]'); if (!a || !LB.played) return;
    LB.pick = +a.dataset.a; labCard(api); api.side(labSide(api));
    if (LB.pick === CASES[LB.c].a) fillRec(api);
  };
}
function fillRec(api) {
  const C = CASES[LB.c];
  api.cardB('ใบบันทึกขั้นต่ำ', 'ค่าตัวอย่าง', api.logTable(['ช่อง', 'ข้อมูล'], ''));
  REC.forEach((r, k) => api.log([String(k + 1), `<b>${r}</b>: ${api.esc(C.rec[k])}`]));
}
const labSide = api => {
  const C = CASES[LB.c], ok = LB.pick === C.a;
  return `<div class="blk stepc"><h3><i>?</i>เคส ${LB.c + 1}</h3><p>${LB.played ? `อาการที่เห็นคือ <b>${C.n}</b> เลือกว่าควรสงสัยอะไรก่อน` : 'กด เล่นเคส แล้วดูเส้นเวลา ตู้ และ log ใน terminal'}</p></div>
  <div class="blk"><div class="result">${LB.pick < 0 ? 'ยังไม่ได้ตอบ' : ok ? `<b class="ok">ถูกต้อง</b> เห็น "${C.n}" ให้สงสัย ${ANS[C.a]} ก่อน ใบบันทึกขั้นต่ำถูกเติมในการ์ดด้านล่างแล้ว` : `<b class="bad">ยังไม่ใช่</b> อาการ "${C.n}" ชี้ไปที่อย่างอื่นก่อน ลองดูอีกครั้งว่าตกที่ช่องไหน ตอนไหน และเกิดพร้อมอะไร`}</div></div>
  <div class="blk"><p class="sample">ตารางรูปแบบมาจากหน้า 19 ซีเรียล ชั่วโมง และตัวเลขในเคสเป็นตัวอย่าง แบบฟอร์มบันทึกจริง ถามพี่ที่หน้างาน</p></div>`;
};
function labEnter(api) {
  reset(api); setView(api, 'case'); LB.played = false; LB.pick = -1; drawCase(api); labCard(api);
  api.cardB('ใบบันทึกขั้นต่ำ', 'เติมเมื่อตอบถูก', api.logTable(['ช่อง', 'ข้อมูล'], 'ตอบให้ถูกก่อน'));
  tPush(api, '# เลือกเคสแล้วกด เล่นเคส', 'p'); api.side(labSide(api));
}
async function labGo(api) {
  const C = CASES[LB.c]; setView(api, 'case'); slotBad = new Set(); pdu = false; LB.played = false; LB.pick = -1; drawCase(api); labCard(api); api.side(labSide(api));
  tClear(api); tPush(api, `# เคส ${LB.c + 1}: log รวมจากทุกแหล่ง (ตัวอย่าง)`, 'p');
  hl(api, 'case'); let shown = 0;
  const evs = C.ev.map((e, k) => ({...e, k})).sort((a, b) => a.x - b.x);
  for (let s = 0; s <= 100; s++) {
    labCur = s / 100;
    for (const e of evs) if (!e.done && labCur >= e.x) {
      e.done = true; api.q('#x19ce' + e.k).style.opacity = 1;
      if (e.r < 4) slotBad.add(e.r); else pdu = true;
      if (/PASS|link up/.test(e.t)) slotBad.delete(e.r);
      if (shown < C.log.length) tPush(api, C.log[shown++], /FAIL|FEC|PDU|ตู้/.test(C.log[shown - 1]) ? 'r' : '');
    }
    await ambient(api, 60);
  }
  while (shown < C.log.length) tPush(api, C.log[shown++], 'd');
  C.slots.forEach(u => slotBad.add(u)); labCur = -1;
  LB.played = true; labCard(api); api.side(labSide(api));
  api.chip(200, 300, 'เลือกในการ์ดว่าควรสงสัยอะไรก่อน', 'may');
}

/* ---------- cues ---------- */
const chipTop = (a, t, c) => a.chip(210, 22, t, c);
const CUE = [
  [a => { reveal = true; hcur = 0; hl(a, 'rack'); a.pan(200); a.chip(30, 300, 'เครื่องตกในตู้: ชั่วโมงไหน อากาศกี่องศา เครื่องกี่องศา อะไรก่อน'); tPush(a, '# ห้าแหล่ง log ของรอบ burn-in เดียวกัน (ตัวอย่าง)', 'p'); },
   a => { hl(a, 'lanes'); a.pan(600); chipTop(a, 'ห้าแหล่ง: ตู้, sensors, SEL, FEC, โปรแกรมทดสอบ'); tPush(a, 'chamber_SW8A1234567.csv   sensors_SW8A1234567.csv'); tPush(a, 'sel_SW8A1234567.txt       counters ก่อนและหลัง'); tPush(a, 'test_result.log'); },
   a => { chipTop(a, 'วิธีอ่านแต่ละแหล่งอยู่ในเล่ม 4 หน้านี้คือการเอามาเรียงต่อกัน'); a.log(['ทุกแหล่ง', 'เวลาเดียวกัน', 'เรียงต่อกัน']); },
   a => { hcur = 2.6; hl(a, 'e0', 'u1'); fanBad = true; chipTop(a, 'ชม. 3.0 SEL บันทึก Fan 3', 'may'); tPush(a, 'ชม. 3.0  SEL      Fan 3 (บรรทัดตัวอย่าง)', 'd'); a.log(['ชม. 3.0', 'SEL', 'Fan 3']); },
   a => { hl(a, 'sens'); chipTop(a, 'เซนเซอร์ในเครื่องสูงขึ้น ทั้งที่อากาศเท่าเดิม', 'may'); tPush(a, 'ชม. 3.2  sensors  ASIC สูงขึ้น  อากาศ 45.0 °C', 'd'); a.log(['ชม. 3.2', 'ASIC สูงขึ้น', 'อากาศเท่าเดิม']); },
   a => { hl(a, 'e1', 'e2'); slotBad.add(1); chipTop(a, 'แล้ว FEC เพิ่ม และสุดท้าย FAIL ราว ชม. 4', 'bad'); tPush(a, 'ชม. 3.5  FEC      ตัวนับเพิ่มขึ้น', 'r'); tPush(a, 'ชม. 4.1  โปรแกรม  FAIL', 'r'); a.log(['ชม. 4.1', 'โปรแกรม', a.res('FAIL', 'bad')], 'bad'); },
   a => { hl(a, 'mark'); a.q('#x19mk').style.opacity = 1; chipTop(a, 'พัดลมก่อน ร้อนขึ้น แล้ว FEC แล้วค่อย FAIL', 'bad'); tPush(a, '# ลำดับ: Fan 3 → ร้อนขึ้น → FEC → FAIL', 'p'); }],
  [a => { setView(a, 'clock'); hl(a, 'clk'); a.pan(600); chipTop(a, 'SEL ใช้นาฬิกา BMC host ใช้ Linux ตู้ใช้คอมของตู้'); tClear(a); },
   a => { hl(a, 'kb'); chipTop(a, 'BMC ช้ากว่า host 3 นาที (ตัวอย่าง)', 'may'); a.log(['BMC', 'ช้ากว่า host', '3 นาที']); },
   a => { hl(a, 'term'); fire((async () => { await tType(a, 'ipmitool sel time get', ['12/03/2026 11:02:00']); await tType(a, 'date', ['Thu Dec  3 11:05:00 +07 2026']); tPush(a, '# จอตู้ 11:06:00 (ตัวอย่าง)', 'p'); tPush(a, '# BMC ช้า 3 นาที  ตู้เร็ว 1 นาที เทียบกับ host', 'd'); })()); chipTop(a, 'จดส่วนต่างก่อนเริ่มอบ'); },
   a => { hl(a, 'fail'); tPush(a, '# FAIL บน host 11:05  →  SEL ราว 11:02', 'd'); a.log(['FAIL host 11:05', 'BMC ช้า 3 นาที', a.res('SEL ราว 11:02', 'ok')]); chipTop(a, 'host 11:05 = SEL ราว 11:02'); },
   a => { hl(a, 'selm'); selFix = false; fire((async () => { await a.sleep(1500); selFix = true; await a.sleep(2500); selFix = false; await a.sleep(1500); selFix = true; })()); tPush(a, '# SEL 11:03:20 ถ้าไม่ชดเชย ดูเหมือนก่อน FAIL', 'r'); tPush(a, '# ชดเชยแล้ว = host 11:06:20 เกิดหลัง FAIL', 'p'); chipTop(a, 'ลืมชดเชย: ลำดับเหตุการณ์กลับหัว', 'bad'); },
   a => { hl(a, 'term'); fire(tType(a, 'ipmitool sel time set ...', [{t: '# อย่าสั่งเอง: คู่มือแนะนำให้ล้าง SEL ก่อนตั้งเวลา หลักฐานหาย', c: 'r'}], '', '$ ')); chipTop(a, 'อย่าสั่ง sel time set เอง ถามพี่ที่หน้างาน', 'bad'); a.log(['sel time set', 'ต้องล้าง SEL ก่อน', a.res('ถามพี่', 'bad')], 'bad'); },
   a => { hl(a, 'clk'); selFix = true; chipTop(a, 'จดส่วนต่างทุกเรือนก่อนเริ่มอบ', 'may'); }],
  [a => { setView(a, 'dt'); hl(a, 'dtv'); a.pan(600); chipTop(a, 'ΔT = เซนเซอร์ในเครื่อง − อากาศในตู้'); tClear(a); tPush(a, '# วัด ΔT จากสองไฟล์ (ข้อมูลตัวอย่าง)', 'p'); },
   a => { dtCur = 4; hl(a, 'dtn'); tPush(a, '$ head -3 sensors_SW8A1234567.csv', 'p'); tPush(a, 'time,asic_c'); tPush(a, '2026-12-03 08:00:40,78.0'); tPush(a, '2026-12-03 08:05:40,78.0'); tPush(a, '# air_c 45.0 ทุกแถวช่วงค้าง  ΔT = 33.0', 'd'); chipTop(a, 'อากาศ 45 ASIC 78 ΔT 33 นิ่ง = ปกติ', ''); a.log(['ช่วงค้าง', 'ASIC 78 − 45', a.res('ΔT 33 นิ่ง', 'ok')]); },
   a => { dtCur = 32; hl(a, 'dtg'); fanBad = true; tPush(a, '# ตั้งแต่ราว 10:35 asic_c ขึ้นแถวละ 1.5 ทั้งที่ air_c คงที่', 'r'); tPush(a, '# ดู SEL ช่วงเดียวกัน (เวลาตาม BMC)', 'd'); chipTop(a, 'อากาศเท่าเดิม ΔT โต = ระบายร้อนแย่ลง ดู SEL ช่วงเดียวกัน', 'bad'); a.log(['ช่วงท้าย', 'ASIC สูงขึ้น', a.res('ΔT โต', 'bad')], 'bad'); },
   a => { chipTop(a, 'เทียบค่าสูงสุดกับเกณฑ์ ucr จาก sdr ไม่ใช่ความรู้สึก', 'may'); tPush(a, '# ค่าสูงสุดของ asic_c เทียบกับ ucr จาก ipmitool sdr (เล่ม 4 หน้า 13)', 'd'); a.log(['ค่าสูงสุด', 'เทียบ ucr จาก sdr', 'เล่ม 4 หน้า 13']); },
   a => { hl(a, 'term'); fire(tType(a, '', ['import pandas as pd', 'ch  = pd.read_csv("chamber_SW8A1234567.csv", parse_dates=["time"])', 'dut = pd.read_csv("sensors_SW8A1234567.csv", parse_dates=["time"])', 'm = pd.merge_asof(dut.sort_values("time"),', '        ch.sort_values("time"), on="time",', '        direction="backward",', '        tolerance=pd.Timedelta("2min"))'], '', '>>> ')); chipTop(a, 'merge_asof: แถวล่าสุดของตู้ที่เวลาไม่เกินแถวนั้น ต้องเรียงตามเวลา'); },
   a => { chipTop(a, 'tolerance 2 นาที: ตู้ไม่มีค่า ได้ NaN ไม่หยิบค่าเก่า', 'may'); tPush(a, '# ไม่มีค่าตู้ภายใน 2 นาที = NaN', 'd'); },
   a => { hl(a, 'term'); fire(tType(a, 'm["dT"] = m["asic_c"] - m["air_c"]; base = m["dT"].head(12).median()', ['print(m.loc[m["dT"] > base + 10, ["time","air_c","asic_c","dT"]].head(3))', {t: '                  time  air_c  asic_c    dT', c: 'p'}, '37 2026-12-03 11:05:40   45.0    88.5  43.5', '38 2026-12-03 11:10:40   45.0    90.0  45.0', '39 2026-12-03 11:15:40   45.0    91.5  46.5'], 'd', '>>> ')); dtCur = 37; chipTop(a, 'ค่าปกติ 33 + 10: แถวแรกที่เกินคือ 11:05:40 ΔT 43.5', 'bad'); },
   a => { hl(a, 'rack'); a.pan(200); a.chip(30, 300, 'เก็บ log เครื่องที่ผ่านไว้เทียบ ΔT ด้วย', 'may'); }],
  [a => { setView(a, 'rate'); hl(a, 'ratev'); a.pan(600); chipTop(a, 'NIST: ตก ÷ (ยังดีตอนต้นช่วง × ชั่วโมง)'); tClear(a); tPush(a, '# อัตราเสียแต่ละช่วง 4 ชั่วโมง (ตัวอย่าง 400 เครื่อง)', 'p'); },
   a => { hl(a, 'b0'); tPush(a, 'ชม. 0–4    ตก 6  จาก 400   6 ÷ (400 × 4) = 0.00375', 'r'); a.log(['ชม. 0–4', '6 ÷ (400 × 4)', '0.00375']); chipTop(a, '6 ÷ (400 × 4) = 0.00375 ต่อชั่วโมง'); },
   a => { hl(a, 'b1', 'b2'); tPush(a, 'ชม. 4–8    ตก 2  จาก 394   2 ÷ (394 × 4) = 0.00127'); tPush(a, 'ชม. 8–12   ตก 1  จาก 392   1 ÷ (392 × 4) = 0.00064'); a.log(['ชม. 4–8', '2 ÷ (394 × 4)', '0.00127']); a.log(['ชม. 8–12', '1 ÷ (392 × 4)', '0.00064']); chipTop(a, 'แท่งเตี้ยลงทุกช่วง = จับช่วงเสียง่ายได้', ''); },
   a => { hl(a, 'b3'); tPush(a, 'ชม. 12–16  ตก 1  จาก 391   1 ÷ (391 × 4) = 0.00064', 'r'); tPush(a, '# ช่วงท้ายไม่ลดลง: ส่งข้อมูลให้ทีม ไม่ตัดสินเอง', 'd'); a.log(['ชม. 12–16', '1 ÷ (391 × 4)', a.res('0.00064 ไม่ลด', 'may')]); chipTop(a, 'ช่วงท้ายไม่ลด: ช่วงเสียง่ายอาจยังไม่จบ ส่งข้อมูลให้ทีม', 'may'); },
   a => { RT.wrong = true; cardRate(a); fire(a.sleep(3200).then(() => { RT.wrong = false; cardRate(a); })); tPush(a, '# ผิด: หารด้วย 400 ทุกช่วง', 'r'); chipTop(a, 'ต้องใช้จำนวนที่ยังดีตอนต้นช่วง ไม่ใช่ 400 ทุกช่วง', 'bad'); },
   a => { hl(a, 'rack'); a.pan(200); slotBad = new Set([1]); tPush(a, '# ช่อง 2 ตกซ้ำ คนละเครื่อง: สงสัยช่อง สาย loopback', 'd'); a.chip(30, 300, 'ช่องเดิมตกซ้ำ คนละเครื่อง: ลองสลับช่องก่อนโทษเครื่อง', 'may'); },
   a => { slotBad = new Set([0, 1, 2, 3]); pdu = true; tPush(a, '# หลายเครื่องตกพร้อมกัน: ดู chamber log กับ PDU', 'd'); tPush(a, '# ตกตอนค้างร้อน เย็นแล้วผ่าน: ห้ามปิดงาน', 'r'); a.chip(30, 300, 'ตกพร้อมกันดูตู้และ PDU ตกตอนร้อนแต่เย็นผ่าน ห้ามปิดงาน', 'bad'); }]
];

TDX.add({
  id: 'b4-19',
  title: 'อ่านผล burn-in และ log ความร้อน',
  sub: 'เครื่องตกในตู้หรือผ่านมา ต้องเล่าได้ว่าเกิดอะไรตอนไหน ให้เรียง log ทุกแหล่งบน **เวลาเดียวกัน** ดู **ΔT** ไม่ใช่แค่อุณหภูมิ และดูว่า **อัตราเสียลดลง** ตามชั่วโมงไหม',
  cap: 'เส้นเวลา ซีเรียล เวลา ค่าอุณหภูมิ และจำนวนเครื่องทั้งหมดเป็นตัวอย่างตามหน้า 19 ตู้และ rack เป็นภาพจำลอง',
  alt: 'เส้นเวลาห้าแหล่ง log ด้านบน ตู้ burn-in กับเครื่องสี่ช่องด้านซ้ายล่าง และหน้าต่าง terminal ด้านขวาล่าง',
  view: [1040, 610],
  css: `
#scene .x19-room{fill:light-dark(#fdf3df,#3a3216);stroke:var(--y);stroke-width:2;stroke-dasharray:8 6;opacity:.9}
#scene .x19-unit .p{fill:#101214;stroke:#555;stroke-width:.6}
#scene .x19-unit .led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.6}
#scene .x19-unit.bad .led{fill:#ff3b3b}
#scene .x19-unit .ring{fill:none;stroke:transparent;stroke-width:2.5}
#scene .x19-unit.bad .ring{stroke:var(--r);stroke-dasharray:6 4}
#scene .x19-lb{fill:none;stroke:#2e8fd8;stroke-width:3;stroke-linecap:round}
#scene .x19-pk{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x19-fanr{fill:#15181b;stroke:#666;stroke-width:1}
#scene .x19-fan{stroke:#9aa0a6;stroke-width:2.4;stroke-linecap:round}
#scene .x19-pl{fill:#3ddc84}
#scene .x19-hl{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}#scene .x19-hl.on{opacity:1}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x19-view{transition:opacity .35s}
#scene .x19-ln{font:600 13px var(--sans)}#scene .x19-ls{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x19-ln.y{fill:#b07800}#scene .x19-ln.b{fill:var(--blue)}#scene .x19-ln.v{fill:#7a4fc6}#scene .x19-ln.g{fill:var(--g)}#scene .x19-ln.k{fill:var(--ink)}
#scene .x19-lane{stroke:var(--line);stroke-width:1.2;stroke-dasharray:2 5}
#scene .x19-ax{stroke:var(--ink);stroke-width:1.8;fill:none}
#scene .x19-tk{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x19-air{stroke:#d99a00;stroke-width:3;fill:none}#scene .x19-sens{stroke:var(--blue);stroke-width:3;fill:none}
#scene .x19-box rect{stroke-width:1.6;rx:4}#scene .x19-box text{font:700 13px var(--sans);text-anchor:middle}
#scene .x19-box.v rect{fill:light-dark(#efedfb,#2a2348);stroke:#7a4fc6}#scene .x19-box.v text{fill:#7a4fc6}
#scene .x19-box.g rect{fill:var(--gsoft);stroke:var(--g)}#scene .x19-box.g text{fill:var(--g)}
#scene .x19-box.r rect{fill:var(--rsoft);stroke:var(--r)}#scene .x19-box.r text{fill:var(--r)}
#scene #x19cur line{stroke:var(--ink2);stroke-width:1.4;stroke-dasharray:4 3}#scene #x19ch{font:600 12px var(--mono);fill:var(--ink2);text-anchor:middle}
#scene #x19mk{stroke:var(--r);stroke-width:2;stroke-dasharray:6 4;transition:opacity .3s}
#scene .x19-it{font:600 13px var(--sans);fill:var(--ink)}#scene .x19-it.s{font-weight:500;fill:var(--ink2)}#scene .x19-it.r{fill:var(--r)}#scene .x19-it.g{fill:var(--g)}#scene .x19-it.b{fill:var(--blue)}
#scene .x19-ck rect{fill:#1d2328;stroke:#0d1013}#scene .x19-ck text.n{font:600 12.5px var(--sans);fill:#cfd6dc}#scene .x19-ck text.v{font:700 22px var(--mono);fill:#8fe0b9}
#scene #x19sel rect{fill:light-dark(#efedfb,#2a2348);stroke:#7a4fc6;stroke-width:1.6}#scene #x19sel{transition:transform .8s}
#scene #x19asic{fill:none;stroke:var(--blue);stroke-width:3}
#scene #x19thr{stroke:var(--r);stroke-width:1.6;stroke-dasharray:6 4}
#scene #x19flag circle{fill:var(--r);stroke:var(--pan);stroke-width:1.5}#scene #x19flag text{font:600 11px var(--mono);fill:var(--r)}
#scene #x19dl{stroke:var(--ink);stroke-width:2}#scene #x19dc line.c{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:3 3}
#scene #x19dA{fill:var(--blue);stroke:var(--pan);stroke-width:2}#scene #x19dB{fill:#d99a00;stroke:var(--pan);stroke-width:2}
#scene .x19-bar{stroke-width:2;transition:y .4s,height .4s}#scene .x19-bar.r{fill:var(--rsoft);stroke:var(--r)}#scene .x19-bar.y{fill:var(--ysoft);stroke:#d99a00}
#scene .x19-bv{font:700 13px var(--mono);fill:var(--ink);text-anchor:middle}
#scene .x19-ph{fill:none;stroke:var(--blue);stroke-width:2.6}
#scene .x19-ev rect{fill:var(--rsoft);stroke:var(--r);stroke-width:1.4}#scene .x19-ev text{font:600 12px var(--sans);fill:var(--r)}
#scene #x19lc line{stroke:var(--ink2);stroke-width:1.4;stroke-dasharray:4 3}
#scene .x19-term rect.b{fill:#1f2427;stroke:#0d1013}#scene .x19-term rect.h{fill:#323a40}#scene .x19-term text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x19-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x19-tl.p{fill:#9fe3b5!important}#scene .x19-tl.d{fill:#ffd166!important}#scene .x19-tl.r{fill:#ff8a8a!important}
.x19-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:6px;font-size:14px}
.x19-pick b{font:600 14.5px var(--mono);color:var(--blue)}.x19-pick small{color:var(--ink2);display:inline-block;min-width:74px;font:500 12.5px var(--mono)}
.x19-f{margin:0 16px 10px;padding:8px 12px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px/1.7 var(--mono);overflow-wrap:anywhere}.x19-f b{color:var(--blue)}
.x19-fin{padding:4px 16px 10px}.x19-fin label{display:flex;flex-direction:column;gap:4px;font-size:13.5px;color:var(--ink2)}
.x19-fin input{font:500 16px var(--mono);padding:8px 10px;border:1px solid var(--line);background:var(--pan);color:var(--ink);max-width:160px}
.x19-hot{color:var(--r)}
.x19-rt{display:grid;grid-template-columns:auto auto 1fr;gap:6px 12px;align-items:center;padding:10px 16px;font-size:13.5px}
.x19-rt label{display:flex;align-items:center;gap:8px;font:500 13px var(--mono);color:var(--ink2)}.x19-rt input{width:58px;font:500 15px var(--mono);padding:6px;border:1px solid var(--line);background:var(--pan);color:var(--ink)}
.x19-rt span{color:var(--ink2)}.x19-rt b{font:600 13.5px var(--mono);color:var(--blue)}
.x19-ans{display:flex;flex-direction:column;gap:8px;padding:0 16px 14px}
.x19-ans button{border:1px solid var(--line);background:var(--pan);padding:9px 12px;text-align:left;font-size:14px;min-height:40px}
.x19-ans button[disabled]{opacity:.5}.x19-ans button.right{border-color:var(--g);background:var(--gsoft);color:var(--g)}.x19-ans button.wrong{border-color:var(--r);background:var(--rsoft);color:var(--r)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'วาง log ทุกแหล่งบนเส้นเวลาเดียว',
      say: ['เวลาเครื่องตกในตู้ burn-in เราต้องตอบให้ได้ว่าตกชั่วโมงที่เท่าไร ตอนนั้นอากาศในตู้กี่องศา ตัวเครื่องกี่องศา และอะไรเกิดขึ้นก่อน',
        'ข้อมูลมาจากห้าแหล่ง ดูห้าแถวบนเส้นเวลาด้านบน คือ log ของตู้ ค่าจากเซนเซอร์ในเครื่อง SEL ของ BMC ตัวนับ FEC และ error และผล PASS หรือ FAIL ของโปรแกรมทดสอบ',
        'วิธีอ่านแต่ละแหล่งอยู่ในหน้าอื่นของเล่ม 4 งานของหน้านี้คือเอาทั้งหมดมาเรียงต่อกันบนเวลาเดียวกัน',
        'ดูเส้นเวลาที่เลื่อนไป ราวชั่วโมงที่สาม SEL บันทึกว่า Fan 3 มีปัญหา ดูพัดลมตัวที่สามของเครื่องในช่อง 2 ที่หมุนช้าลง',
        'หลังจากนั้นเส้นสีน้ำเงินของเซนเซอร์ในเครื่องเริ่มสูงขึ้น ทั้งที่อากาศในตู้ยังเท่าเดิม',
        'ต่อมาตัวนับ FEC เริ่มเพิ่ม และสุดท้ายโปรแกรมทดสอบรายงาน FAIL ราวชั่วโมงที่สี่',
        'พอเรียงแบบนี้ เราเล่าได้ว่าพัดลมมีปัญหาก่อน เครื่องจึงร้อนขึ้น แล้วตามด้วย FEC และค่อย FAIL ถ้าดูแค่ผล FAIL อย่างเดียว เราจะไม่รู้เลยว่าเรื่องเริ่มจากพัดลม'],
      p: 'เครื่องตกในตู้ ต้องตอบให้ได้ว่า **ตกชั่วโมงที่เท่าไร ตอนนั้นอากาศกี่องศา เครื่องกี่องศา และอะไรเกิดก่อน** วิธีอ่าน sensors, sdr, SEL และตัวนับอยู่ในเล่ม 4 หน้านี้คือการ **เอามาเรียงต่อกัน** บนเวลาเดียว',
      photos: [{f: 'fan_module.jpg', t: 'ชุดพัดลมถอดได้ เลข 1–8 บอกตำแหน่งพัดลม ตัวไหนช้าลง ฝั่งนั้นมักร้อนขึ้น'}],
      kv: [['ตู้', 'chamber log อากาศและ TC'], ['sensors, SEL', 'จาก BMC (เล่ม 4 หน้า 10, 13)'], ['FEC, error', 'ตัวนับก่อนและหลัง (เล่ม 4 หน้า 19)'], ['ตัวอย่างลำดับ', 'Fan 3 → ร้อนขึ้น → FEC → FAIL']],
      mis: ['ดูค่าเฉลี่ยอุณหภูมิทั้งรอบ ค่าพุ่งช่วงสั้น ๆ ถูก **กลบหาย**'],
      q: {q: 'ทำไมต้องวาง log ทุกแหล่งบนเวลาเดียวกัน', o: ['เพื่อให้ไฟล์เล็กลง', 'เพื่อรู้ว่าเหตุการณ์ไหนเกิดก่อนหลัง', 'เพราะ SEL อ่านคนเดียวไม่ได้'], a: 1, w: 'เมื่อเรียงบนเวลาเดียวกันจะเห็นลำดับ เช่นพัดลมมีปัญหาก่อน แล้วเครื่องร้อน แล้ว FEC แล้ว FAIL'}},
    {t: 'นาฬิกาสามเรือนไม่ตรงกัน',
      say: ['ก่อนจะเรียง log ได้ ต้องรู้ว่าแต่ละแหล่งใช้นาฬิกาคนละเรือน SEL ใช้นาฬิกาของ BMC เครื่องที่ทดสอบใช้นาฬิกาของ Linux และตู้ใช้นาฬิกาของคอมพิวเตอร์ที่คุมตู้',
        'ดูนาฬิกาสามเรือนด้านบน ตัวเลขไม่ตรงกัน ในตัวอย่างนี้นาฬิกาของ BMC ช้ากว่า host สามนาที',
        'ก่อนเริ่มอบให้จดส่วนต่างไว้ โดยสั่ง ipmitool sel time get เทียบกับคำสั่ง date บน host และเวลาบนจอตู้ ดูคำสั่งที่พิมพ์ในหน้าต่าง terminal',
        'ถ้าโปรแกรมทดสอบบน host รายงาน FAIL ตอนสิบเอ็ดโมงห้านาที บรรทัดที่ตรงกันใน SEL จะอยู่ราวสิบเอ็ดโมงสองนาที เพราะนาฬิกา BMC ช้ากว่าสามนาที',
        'ถ้าลืมชดเชย บรรทัด SEL ที่เกิดหลัง FAIL จริงอาจดูเหมือนเกิดก่อน ดูกล่อง SEL ที่ย้ายตำแหน่งข้ามเส้น FAIL บนเส้นเวลา ลำดับเหตุการณ์จึงกลับหัว',
        'อย่าสั่ง sel time set เพื่อตั้งนาฬิกาเอง คู่มือของ ipmitool แนะนำให้ล้าง SEL ก่อนตั้งเวลา ซึ่งจะทำให้หลักฐานหาย เรื่องนี้ให้ถามพี่ที่หน้างาน',
        'จำไว้ว่าต้องจดส่วนต่างของนาฬิกาทุกเรือนก่อนเริ่มอบทุกครั้ง'],
      p: 'SEL ใช้ **นาฬิกาของ BMC** host ใช้นาฬิกา Linux ตู้ใช้นาฬิกาคอมของตู้ จดส่วนต่างก่อนเริ่มอบด้วย `ipmitool sel time get` เทียบกับ `date` และจอตู้ ตัวอย่าง BMC ช้า 3 นาที FAIL บน host 11:05 ตรงกับ SEL ราว 11:02 อย่าสั่ง `sel time set` เอง',
      photos: [{f: 'bmc_chip.jpg', t: 'ชิป ASPEED AST2400 ตรงกลางภาพคือ BMC คอมพิวเตอร์เล็กอีกตัวในเครื่องที่มีนาฬิกาของตัวเอง SEL จึงใช้เวลาของชิปนี้ ไม่ใช่เวลาของ Linux'}],
      kv: [['SEL', 'นาฬิกาของ BMC'], ['host', 'นาฬิกา Linux (`date`)'], ['ตู้', 'นาฬิกาคอมของตู้'], ['ตัวอย่าง', 'BMC ช้า 3 นาที: host 11:05 = SEL ราว 11:02']],
      mis: ['เทียบเวลาข้าม log โดยไม่เช็กส่วนต่างนาฬิกา **ลำดับเหตุการณ์กลับหัว**'],
      q: {q: 'BMC ช้ากว่า host 3 นาที FAIL บน host 11:05 ต้องหา SEL รอบเวลาไหน', o: ['11:08', '11:05', '11:02'], a: 2, w: 'นาฬิกา BMC ช้ากว่า เวลาใน SEL จึงน้อยกว่า host 3 นาที คือราว 11:02'}},
    {t: 'ΔT บอกว่าระบายความร้อนได้ดีไหม',
      say: ['ΔT คืออุณหภูมิจากเซนเซอร์ในเครื่องลบด้วยอุณหภูมิอากาศในตู้ ตัวเลขนี้บอกว่าเครื่องระบายความร้อนได้ดีแค่ไหน',
        'ดูกราฟด้านบน อากาศในตู้อยู่ที่สี่สิบห้าองศา และ ASIC อยู่ที่เจ็ดสิบแปดองศา ΔT จึงเท่ากับสามสิบสาม และนิ่งตลอดช่วงค้าง ซึ่งเป็นอาการของเครื่องปกติ',
        'ต่อมาอากาศยังเท่าเดิม แต่ ASIC สูงขึ้นเรื่อย ๆ ΔT จึงโตขึ้น อาการนี้มักชี้ไปที่ทางระบายความร้อน เช่นพัดลม ให้ไปดู SEL ช่วงเวลาเดียวกัน',
        'ค่าสูงสุดต้องเทียบกับเกณฑ์ ucr ที่อ่านได้จากคำสั่ง sdr ไม่ใช่ตัดสินจากความรู้สึก',
        'การคิด ΔT ต้องจับแถวของเครื่องกับแถวของตู้ที่เวลาใกล้กัน ดูโค้ด pandas ใน terminal ฟังก์ชัน merge_asof จับแต่ละแถวของเครื่องกับแถวล่าสุดของตู้ที่เวลาไม่เกินแถวนั้น และทั้งสองไฟล์ต้องเรียงตามเวลาก่อน',
        'เราใส่ tolerance สองนาที ถ้าตู้ไม่มีค่าในช่วงนั้น ผลจะเป็น NaN แทนที่จะหยิบค่าที่เก่าเกินไปมาใช้',
        'โค้ดใช้ค่ามัธยฐานของชั่วโมงแรกเป็นค่าปกติของเครื่องนี้ แล้วพิมพ์แถวที่ ΔT เกินค่าปกติไปสิบองศา ผลคือแถวสิบเอ็ดโมงห้านาทีที่ ΔT สี่สิบสามจุดห้า ดูจุดสีแดงบนกราฟ',
        'อย่าลืมเก็บ log ของเครื่องที่ผ่านไว้ด้วย เพราะถ้ามีแต่เครื่องที่ตก เราจะไม่มีเครื่องดีไว้เทียบ ΔT'],
      p: '**ΔT = อุณหภูมิจากเซนเซอร์ในเครื่อง − อากาศในตู้** เครื่องดี ΔT มักนิ่งช่วงค้าง อากาศเท่าเดิมแต่ ΔT โตขึ้น มักชี้ไปที่ทางระบายความร้อน ค่าสูงสุดเทียบกับ **ucr** จาก `sdr` และรวมสอง log ด้วย `merge_asof` ใส่ `tolerance` 2 นาที',
      photos: [{f: 'fan_module.jpg', t: 'ถ้าพัดลมตัวใดในชุดนี้ช้าลง ฝั่งนั้นมักร้อนขึ้น ΔT ของเครื่องจึงโตทั้งที่อากาศในตู้เท่าเดิม'}],
      kv: [['ΔT ปกติ', 'นิ่งช่วงค้าง (ตัวอย่าง 78 − 45 = 33)'], ['ΔT โต', 'ทางระบายความร้อน ดู SEL ช่วงเดียวกัน'], ['merge_asof', 'แถวล่าสุดของตู้ที่เวลาไม่เกิน ต้องเรียงเวลา'], ['tolerance', 'ไม่มีค่าใน 2 นาที = NaN']],
      mis: ['เก็บ log เฉพาะเครื่องที่ตก **ไม่มีเครื่องดีไว้เทียบ** ΔT', 'ดูค่าเฉลี่ยอุณหภูมิทั้งรอบ ค่าพุ่งช่วงสั้นถูกกลบหาย'],
      q: {q: 'อากาศในตู้คงที่ 45 °C แต่ ΔT ของเครื่องโตขึ้นเรื่อย ๆ ควรสงสัยอะไรก่อน', o: ['ตู้ร้อนเกิน', 'ทางระบายความร้อนของเครื่อง เช่นพัดลม', 'นาฬิกา BMC'], a: 1, w: 'อากาศไม่เปลี่ยนแต่เครื่องร้อนขึ้นเทียบกับอากาศ แปลว่าเครื่องระบายความร้อนได้แย่ลง ให้ดู SEL ช่วงเดียวกัน'}},
    {t: 'อัตราเสียแต่ละช่วง และรูปแบบที่ตก',
      say: ['อัตราเสียแต่ละช่วงตามวิธีของ NIST คือจำนวนเครื่องที่ตกในช่วงนั้น หารด้วยจำนวนเครื่องที่ยังดีตอนต้นช่วงคูณกับจำนวนชั่วโมงของช่วง',
        'ตัวอย่างเช่น อบสี่ร้อยเครื่อง ชั่วโมงศูนย์ถึงสี่ตกหกเครื่อง อัตราเสียคือหกหารด้วยสี่ร้อยคูณสี่ ได้ 0.00375 ต่อชั่วโมง ดูแท่งแรกในกราฟ',
        'ชั่วโมงสี่ถึงแปดตกสองเครื่องจากสามร้อยเก้าสิบสี่ ได้ 0.00127 และชั่วโมงแปดถึงสิบสองตกหนึ่งเครื่องจากสามร้อยเก้าสิบสอง ได้ 0.00064 แท่งเตี้ยลงทุกช่วง แปลว่าเราจับช่วงเสียง่ายได้',
        'ถ้าชั่วโมงสิบสองถึงสิบหกตกอีกหนึ่งจากสามร้อยเก้าสิบเอ็ด จะได้ราว 0.00064 เท่าเดิม ตัวเลขที่ไม่ลดลงตอนท้ายอาจแปลว่าช่วงเสียง่ายยังไม่จบ หรือมีสาเหตุอื่น ให้ส่งข้อมูลให้ทีมดู ไม่ใช่ตัดสินเอง',
        'ระวังการหารด้วยจำนวนเครื่องตั้งต้นทุกช่วง ที่ถูกต้องคือใช้จำนวนที่ยังดีตอนต้นช่วง ดูตัวเลขในการ์ดตอนที่หารผิด',
        'นอกจากตัวเลข ให้ดูรูปแบบด้วย ถ้าช่องเดิมตกซ้ำทั้งที่เป็นคนละเครื่อง ให้สงสัยช่องในตู้ สาย หรือ loopback ของช่องนั้นก่อน และลองสลับช่องก่อนจะโทษเครื่อง',
        'ถ้าหลายเครื่องตกเวลาเดียวกัน ให้ดู chamber log กับ PDU ช่วงนั้น ถ้าตกตอนค้างร้อนแต่เย็นแล้วผ่าน แปลว่าเครื่องมีจุดอ่อน ห้ามปิดงาน และทุกครั้งที่ตกให้จดช่อง ซีเรียล ชั่วโมง และ phase ของ profile ไว้'],
      p: 'NIST: **อัตราเสียช่วงนั้น = จำนวนที่ตก ÷ (จำนวนที่ยังดีตอนต้นช่วง × ชั่วโมง)** ตัวอย่าง 400 เครื่อง ได้ 0.00375, 0.00127, 0.00064 ลดลงทุกช่วง ถ้าตอนท้ายยังไม่ลด ส่งข้อมูลให้ทีมดู แล้วอ่านรูปแบบเพื่อ **สงสัยให้ถูกที่**',
      photos: [{f: 'qsfp_cables_plugged.jpg', t: 'สายที่เสียบเรียงกันเต็มหน้าเครื่อง ถ้าช่องเดิมตกซ้ำคนละเครื่อง ให้สงสัยสายหรือ loopback ของช่องนั้นก่อน'}],
      kv: [['ชม. 0–4', '6 ÷ (400 × 4) = 0.00375'], ['ชม. 4–8', '2 ÷ (394 × 4) = 0.00127'], ['ชม. 8–12', '1 ÷ (392 × 4) = 0.00064'], ['ชม. 12–16', '1 ÷ (391 × 4) ≈ 0.00064 ไม่ลด']],
      mis: ['นับอัตราเสียโดยหารด้วยจำนวนเครื่องตั้งต้นทุกช่วง ต้องใช้ **จำนวนที่ยังดีตอนต้นช่วง**', 'เห็นช่องเดิมตกแล้วโทษเครื่อง **ลองสลับช่องก่อน**', '`sel clear` ก่อน save ลงไฟล์ หลักฐานหาย'],
      q: {q: 'ช่อง 2 ตก 3 รอบติด ทุกรอบเป็นคนละเครื่อง ควรสงสัยอะไรก่อน', o: ['ทั้งสามเครื่องเสีย', 'ช่อง สาย หรือ loopback ของช่อง 2', 'ตู้ร้อนเกิน'], a: 1, w: 'ช่องเดิมตกซ้ำทั้งที่เปลี่ยนเครื่อง ตัวที่เหมือนเดิมคือช่องในตู้ จึงควรลองสลับช่องก่อน'}}
  ],
  draw(api) {
    let s = '';
    // ---------- lanes view ----------
    let v = `<g id="x19vlanes" class="x19-view">`;
    LANES.forEach(([n, sub, c], i) => { v += `<text class="x19-ln ${c}" x="20" y="${LY(i) + 4}">${n}</text><text class="x19-ls" x="20" y="${LY(i) + 20}">${sub}</text><line class="x19-lane" x1="200" x2="${X(5.2)}" y1="${LY(i) + 10}" y2="${LY(i) + 10}"/>`; });
    v += `<polyline class="x19-ax" points="200,${LY(4) + 36} ${X(5.3)},${LY(4) + 36}"/>`;
    for (let h = 0; h <= 5; h++) v += `<line x1="${X(h)}" x2="${X(h)}" y1="${LY(4) + 32}" y2="${LY(4) + 40}" style="stroke:var(--ink);stroke-width:1.4"/><text class="x19-tk" x="${X(h)}" y="${LY(4) + 56}" text-anchor="middle">ชม. ${h}</text>`;
    v += `<line class="x19-air" x1="200" x2="${X(5.2)}" y1="${LY(0) + 10}" y2="${LY(0) + 10}"/><text class="x19-it s" x="${X(5.2)}" y="${LY(0) - 2}" text-anchor="end">อากาศ 45 °C</text>`;
    v += `<polyline class="x19-sens" points="${Array.from({length: 53}, (_, k) => k / 10).map(h => `${f1(X(h))},${f1(sensY(h))}`).join(' ')}"/>`;
    v += `<polygon class="x19-hl" id="x19h-sens" points="${X(2.6)},${LY(1) - 18} ${X(5.2)},${LY(1) - 18} ${X(5.2)},${LY(1) + 22} ${X(2.6)},${LY(1) + 22}"/>`;
    EV.forEach((e, i) => { const c = LANES[e.lane][2]; v += `<g class="x19-box ${c === 'k' ? 'r' : c}" id="x19e${i}"><rect x="${X(e.h) - 4}" y="${LY(e.lane) - 2}" width="58" height="24"/><text x="${X(e.h) + 25}" y="${LY(e.lane) + 15}">${e.t}</text></g><polygon class="x19-hl" id="x19h-e${i}" points="${X(e.h) - 9},${LY(e.lane) - 7} ${X(e.h) + 59},${LY(e.lane) - 7} ${X(e.h) + 59},${LY(e.lane) + 27} ${X(e.h) - 9},${LY(e.lane) + 27}"/>`; });
    v += `<text id="x19fec" class="x19-it g" x="${X(3.5) + 64}" y="${LY(3) + 15}"></text>`;
    v += `<line id="x19mk" x1="${X(3) - 8}" x2="${X(3) - 8}" y1="${LY(0) - 14}" y2="${LY(4) + 30}" style="opacity:0"/>`;
    v += `<g id="x19cur"><line x1="0" x2="0" y1="${LY(0) - 14}" y2="${LY(4) + 30}"/><text id="x19ch" x="0" y="${LY(0) - 18}"></text></g>`;
    v += `<polygon class="x19-hl" id="x19h-lanes" points="12,22 ${X(5.3) + 10},22 ${X(5.3) + 10},${LY(4) + 62} 12,${LY(4) + 62}"/></g>`;
    s += v;
    // ---------- clocks view ----------
    let c = `<g id="x19vclock" class="x19-view" style="opacity:0">`;
    [['kb', 'BMC (ใช้กับ SEL)', 200], ['kh', 'host (Linux)', 470], ['kc', 'จอตู้', 740]].forEach(([id, n, x]) => { c += `<g class="x19-ck"><rect x="${x}" y="28" width="240" height="74" rx="6"/><text class="n" x="${x + 12}" y="48">${n}</text><text class="v" id="x19${id}" x="${x + 228}" y="88" text-anchor="end"></text></g><polygon class="x19-hl" id="x19h-${id}" points="${x - 5},23 ${x + 245},23 ${x + 245},107 ${x - 5},107"/>`; });
    c += `<polygon class="x19-hl" id="x19h-clk" points="195,23 985,23 985,107 195,107"/>`;
    c += `<text class="x19-ln k" x="20" y="64">นาฬิกา</text><text class="x19-ls" x="20" y="82">ตัวอย่าง</text>`;
    c += `<text class="x19-ln k" x="20" y="174">host</text><text class="x19-ln v" x="20" y="226">SEL</text><text class="x19-ls" x="20" y="244">วางตามเวลาที่เขียน</text>`;
    c += `<polyline class="x19-ax" points="200,270 ${ZX(11 * 3600 + 11 * 60)},270"/>`;
    for (let m = 58; m <= 71; m++) { const t = 10 * 3600 + m * 60, x = ZX(t); c += `<line x1="${f1(x)}" x2="${f1(x)}" y1="266" y2="274" style="stroke:var(--ink);stroke-width:1.2"/>${m % 2 ? '' : `<text class="x19-tk" x="${f1(x)}" y="290" text-anchor="middle">${hm(t)}</text>`}`; }
    c += `<line x1="${f1(ZX(HOSTFAIL))}" x2="${f1(ZX(HOSTFAIL))}" y1="146" y2="266" style="stroke:var(--r);stroke-width:2;stroke-dasharray:6 4"/><g class="x19-box r"><rect x="${f1(ZX(HOSTFAIL) - 34)}" y="156" width="68" height="26"/><text x="${f1(ZX(HOSTFAIL))}" y="174">FAIL 11:05</text></g>`;
    c += `<polygon class="x19-hl" id="x19h-fail" points="${f1(ZX(HOSTFAIL) - 40)},150 ${f1(ZX(HOSTFAIL) + 40)},150 ${f1(ZX(HOSTFAIL) + 40)},188 ${f1(ZX(HOSTFAIL) - 40)},188"/>`;
    c += `<g id="x19sel"><rect x="-6" y="208" width="12" height="26" rx="3"/><text class="x19-it" id="x19selt" x="12" y="226"></text><text id="x19selw" class="x19-it r" x="12" y="250"></text></g>`;
    c += `<polygon class="x19-hl" id="x19h-selm" points="195,200 1000,200 1000,258 195,258"/></g>`;
    s += c;
    // ---------- ΔT view ----------
    let d = `<g id="x19vdt" class="x19-view" style="opacity:0">`;
    d += `<polyline class="x19-ax" points="200,40 200,270 990,270"/>`;
    [45, 78, 90].forEach(T => { d += `<text class="x19-tk" x="192" y="${f1(DY(T) + 4)}" text-anchor="end">${T}</text>`; });
    for (let h = 8; h <= 11.5; h += .5) d += `<text class="x19-tk" x="${f1(DX(h * 3600))}" y="290" text-anchor="middle">${hm(h * 3600)}</text>`;
    d += `<text class="x19-ln k" x="20" y="64">ΔT</text><text class="x19-ls" x="20" y="82">เครื่อง − อากาศ</text><text class="x19-ls" x="20" y="100">ข้อมูลตัวอย่าง</text>`;
    d += `<line class="x19-air" x1="200" x2="980" y1="${f1(DY(45))}" y2="${f1(DY(45))}"/><text class="x19-it" x="980" y="${f1(DY(45) - 8)}" text-anchor="end" style="fill:#b07800">อากาศในตู้ 45 °C</text>`;
    d += `<polyline id="x19asic"/><text class="x19-it b" x="210" y="${f1(DY(78) - 10)}">ASIC 78 °C</text>`;
    d += `<line id="x19thr" x1="200" x2="980"/><text id="x19thrt" class="x19-it r" x="340"></text><g id="x19flag"></g>`;
    d += `<g id="x19dc"><line class="c" x1="0" x2="0" y1="40" y2="270"/><line id="x19dl" x1="0" x2="0"/><circle id="x19dA" cx="0" r="6"/><circle id="x19dB" cx="0" r="6"/><text id="x19dv" class="x19-it b" x="8"></text><text id="x19dtm" class="x19-tk" x="0" y="34" text-anchor="middle"></text></g>`;
    d += `<polygon class="x19-hl" id="x19h-dtv" points="190,24 996,24 996,296 190,296"/><polygon class="x19-hl" id="x19h-dtn" points="200,${f1(DY(80))} ${f1(DX(10.5 * 3600))},${f1(DY(80))} ${f1(DX(10.5 * 3600))},${f1(DY(43))} 200,${f1(DY(43))}"/><polygon class="x19-hl" id="x19h-dtg" points="${f1(DX(10.6 * 3600))},${f1(DY(96))} 985,${f1(DY(96))} 985,${f1(DY(43))} ${f1(DX(10.6 * 3600))},${f1(DY(43))}"/></g>`;
    s += d;
    // ---------- rate view ----------
    let r = `<g id="x19vrate" class="x19-view" style="opacity:0">`;
    r += `<text class="x19-ln k" x="20" y="64">อัตราเสีย</text><text class="x19-ls" x="20" y="82">ต่อชั่วโมง แยกช่วง</text><text class="x19-ls" x="20" y="100">ตัวอย่าง 400 เครื่อง</text>`;
    r += `<polyline class="x19-ax" points="230,250 900,250"/>`;
    for (let k = 0; k < 4; k++) { const x = 260 + k * 160; r += `<rect class="x19-bar r" id="x19b${k}" x="${x}" y="240" width="100" height="10" rx="3"/><text class="x19-bv" id="x19bt${k}" x="${x + 50}" y="236"></text><text class="x19-tk" x="${x + 50}" y="270" text-anchor="middle">ชม. ${k * 4}–${k * 4 + 4}</text><text class="x19-tk" id="x19bf${k}" x="${x + 50}" y="288" text-anchor="middle"></text><polygon class="x19-hl" id="x19h-b${k}" points="${x - 8},62 ${x + 108},62 ${x + 108},296 ${x - 8},296"/>`; }
    r += `<text id="x19rn" class="x19-it" x="900" y="54" text-anchor="end"></text><polygon class="x19-hl" id="x19h-ratev" points="222,24 920,24 920,298 222,298"/></g>`;
    s += r;
    // ---------- lab case view ----------
    let k = `<g id="x19vcase" class="x19-view" style="opacity:0">`;
    const PX = t => 200 + t * 750, phs = [[0, 90], [.08, 40], [.33, 40], [.41, 116], [.66, 116], [.74, 40], [1, 40]];
    k += `<polyline class="x19-ph" points="${phs.map(([t, y]) => `${f1(PX(t))},${y}`).join(' ')}"/>`;
    [['ขาขึ้น', .07, 76, 'start'], ['ค้างร้อน', .2, 32, 'middle'], ['ขาลง', .385, 70, 'start'], ['ค้างเย็น', .53, 108, 'middle'], ['ขาขึ้น', .695, 70, 'end'], ['ค้างร้อน', .87, 32, 'middle']].forEach(([n, t, y, an]) => { k += `<text class="x19-it s" x="${f1(PX(t))}" y="${y}" text-anchor="${an}">${n}</text>`; });
    k += `<text class="x19-ln k" x="20" y="64">profile</text><text class="x19-ls" x="20" y="82">phase ตอนตก</text>`;
    ['ช่อง 1', 'ช่อง 2', 'ช่อง 3', 'ช่อง 4', 'ตู้ / PDU'].forEach((n, i) => { k += `<text class="x19-ln k" x="20" y="${154 + i * 28}">${n}</text><line class="x19-lane" x1="200" x2="950" y1="${150 + i * 28}" y2="${150 + i * 28}"/>`; });
    k += `<g id="x19cev"></g><g id="x19lc"><line x1="0" x2="0" y1="24" y2="276"/></g>`;
    k += `<polygon class="x19-hl" id="x19h-case" points="12,18 990,18 990,284 12,284"/></g>`;
    s += k;
    // ---------- rack in the burn-in chamber (bottom left) ----------
    I = api.iso(25, 236, 470);
    const {fy, cbox, P, text, poly} = I;
    s += poly([[-2, -1.4, 0], [6.4, -1.4, 0], [6.4, 4.8, 0], [-2, 4.8, 0]], 'x19-room');
    s += text(2.2, 5.6, 0, 'ตู้ burn-in (ภาพจำลอง)', 'sb', 18);
    [[0, 0], [4.2, 0], [0, 2.75], [4.2, 2.75]].forEach(([x, y]) => { s += cbox(x, y, 0, .25, .25, 8, '#3a3f45'); });
    s += cbox(0, 0, 7.8, 4.45, 3, .2, '#3a3f45') + cbox(-.5, 2.2, .4, .3, .5, 6.6, '#e8e4dc');
    for (let q = 0; q < 4; q++) { const [x, y] = P(-.5, 2.7, 1.5 + q * 1.7); s += `<circle class="x19-pl" r="2.6" cx="${f1(x)}" cy="${f1(y)}"/>`; }
    s += text(-.4, 2.7, 7.4, 'PDU', 'sb', -6);
    const UZ = [6.1, 4.4, 2.7, 1.0];   // slot 1 at the top
    UZ.forEach((z, u) => {
      let g = cbox(.25, .3, z, 3.95, 2.7, .9, '#2c3035');
      for (let p = 0; p < 6; p++) g += fy(3.0, .7 + p * .55, 1.1 + p * .55, z + .2, z + .62, 'p');
      g += `<circle class="led" r="2.3" cx="${f1(P(.45, 3, z + .45)[0])}" cy="${f1(P(.45, 3, z + .45)[1])}"/>`;
      for (let f = 0; f < 3; f++) { const [x, y] = P(4.2, .7 + f * .8, z + .45); g += `<ellipse class="x19-fanr" cx="${f1(x)}" cy="${f1(y)}" rx="5.5" ry="7.5"/><line class="x19-fan" data-u="${u}" data-k="${f}" data-x="${f1(x)}" data-y="${f1(y)}"/>`; }
      g += `<polygon class="ring" points="${I.pts([[.25, 3, z], [4.2, 3, z], [4.2, 3, z + .9], [.25, 3, z + .9]])}"/>`;
      s += `<g class="x19-unit" id="x19u${u}">${g}</g>`;
      const [ax, ay] = P(1.15, 3.0, z + .25), [bx, by] = P(2.25, 3.0, z + .25);
      s += `<path class="x19-lb" id="x19lb${u}" d="M${f1(ax)},${f1(ay)} C${f1(ax - 4)},${f1(ay + 22)} ${f1(bx - 4)},${f1(by + 22)} ${f1(bx)},${f1(by)}"/>`;
      s += text(-1.7, 3.0, z + .5, `ช่อง ${u + 1}`, 'sb', 4);
    });
    s += text(4.6, 1.6, 8.4, 'พัดลม 1–3', 'sb', -10);
    for (let q = 0; q < 8; q++) s += `<circle class="x19-pk" r="3.6" style="opacity:0"/>`;
    s += `<polygon class="x19-hl" id="x19h-rack" points="${I.pts([[-.8, -.5, 0], [4.9, -.5, 0], [4.9, 3.5, 0], [-.8, 3.5, 0]])}"/>`;
    s += `<polygon class="x19-hl" id="x19h-u1" points="${I.pts([[.2, 3.05, 4.3], [4.3, 3.05, 4.3], [4.3, 3.05, 5.4], [.2, 3.05, 5.4]])}"/>`;
    // ---------- terminal ----------
    s += `<g class="x19-term"><rect class="b" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><rect class="h" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="6"/><text class="t" x="${TM.x + 12}" y="${TM.y + 16}">tdev@burnin-01 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x19-tl" id="x19t${i}" x="${TM.x + 12}" y="${TM.y + 40 + i * TM.lh}"></text>`;
    s += `</g><polygon class="x19-hl" id="x19h-term" points="${TM.x - 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y + TM.n * TM.lh + 36} ${TM.x - 4},${TM.y + TM.n * TM.lh + 36}"/>`;
    return s;
  },
  init(api) {},
  before(api, k) {
    reset(api);
    if (k === 0) { reveal = false; }
    if (k === 1) { setView(api, 'clock'); hOn = false; }
    if (k === 2) { setView(api, 'dt'); dtCur = 0; }
    if (k === 3) { setView(api, 'rate'); }
    api.q('#x19mk').style.opacity = 0;
    api.cardB(['เหตุการณ์ที่เรียงได้', 'เวลาข้ามนาฬิกา', 'ΔT ที่อ่านได้', 'อัตราเสียแต่ละช่วง'][k], 'ตัวอย่าง', api.logTable([['เวลา', 'แหล่ง', 'เหตุการณ์'], ['กรณี', 'คิดอย่างไร', 'ผล'], ['ช่วง', 'ค่า', 'ผล'], ['ช่วง', 'คิดอย่างไร', 'อัตราเสีย']][k], 'กด PLAY แล้วดูทีละขั้น'));
    frame(api, 0);
  },
  step(api, k) {
    if (k === 0) { hSel = 3.2; cardLanes(api); }
    if (k === 1) { ck = {bmc: -3, host: '11:05'}; cardClock(api); }
    if (k === 2) cardDT(api);
    if (k === 3) cardRate(api);
  },
  async play(api, k) { await motion(api); hl(api); api.chip(null); },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); hl(api, 'case'); api.pan(600); chipTop(api, 'เลือกเคส แล้วกด เล่นเคส'); }
      if (i === 1) { hl(api, 'rack'); api.pan(200); api.chip(30, 300, 'ดูช่องที่ตก phase ของ profile และ log ที่เกิดพร้อมกัน'); }
      if (i === 2) { hl(api, 'term'); api.pan(700); api.chip(TM.x, TM.y - 8, 'แล้วเลือกในการ์ดว่าควรสงสัยอะไรก่อน', 'may'); }
      if (i === 3) { hl(api); api.chip(TM.x, TM.y - 8, 'ตอบถูกแล้ว ใบบันทึกขั้นต่ำจะถูกเติม'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) { try { f(api); } catch (e) { console.error(e); } }
  },
  lab: {
    name: 'สืบเครื่องที่ตก', run: 'เล่นเคส',
    photos: [{f: 'switch_leds_lit.jpg', t: 'ไฟพอร์ตกะพริบแปลว่ามีข้อมูลวิ่ง ไม่ได้บอกว่าไม่มี error ต้องดูตัวนับ'}],
    say: ['ในห้องทดลองนี้ มีเคสเครื่องตกในตู้ burn-in ห้าแบบ ให้เลือกเคสหนึ่งแล้วกดเล่นเคส',
      'ดูว่าเครื่องตกที่ช่องไหน ตอน phase ไหนของ profile และมีอะไรเกิดพร้อมกันใน log บ้าง',
      'จากนั้นเลือกในการ์ดว่าควรสงสัยอะไรก่อน ด้านขวาจะบอกว่าถูกหรือไม่และเพราะอะไร',
      'เมื่อตอบถูก ใบบันทึกด้านล่างจะเติมข้อมูลขั้นต่ำที่ต้องจดทุกครั้ง ส่วนแบบฟอร์มจริงให้ถามพี่ที่หน้างาน'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
