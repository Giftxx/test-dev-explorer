/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 22 FCT และโปรแกรมทดสอบ
   Facts: TestBench/handbook/summary/p22_fct.py
   Real computation: bench PSU CV/CC (I = V ÷ R, current limit), I2C scan expected vs found (7-bit address),
   PMBus power P = V × I and STATUS_WORD check, limits = spec shrunk by guard band, rail settling
   V(t) = V(1 − e^(−t/τ)) for the "read too early" mistake, and a test sequence that logs one row per step. */
{
let I;
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), f3 = v => v.toFixed(3);
const hex = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');

/* ---------- state ---------- */
let vSet = 12, iLim = 3, shorted = false, noLimit = false;
const R_OK = 6, R_SHORT = 0.1, I_MAX = 10; // ตัวอย่าง: บอร์ดดีกิน 2 A ที่ 12 V
const psuOut = () => { const lim = noLimit ? I_MAX : iLim, r = shorted ? R_SHORT : R_OK, i = vSet / r; return i > lim ? {cc: true, i: lim, v: lim * r} : {cc: false, i, v: vSet}; };
const DEV = [[0x40, 'VRM'], [0x48, 'อุณหภูมิ'], [0x4C, 'อุณหภูมิ'], [0x50, 'EEPROM']];
let present = {0x40: true, 0x48: true, 0x4C: false, 0x50: true}, why = 0;
const WHY = ['ไฟเลี้ยงของชิปยังไม่มา', 'ชิปค้างอยู่ในรีเซ็ต', 'ขาลอย', 'เลขที่อยู่ชนกับตัวอื่น', 'I2C mux ไม่เปิดช่อง'];
let pm = {vout: 0.851, iout: 212.4, temp: 68.0, sw: '0x0000'};
let nom = 3.30, tol = 0.15, unc = 0.02, vMeas = 3.30;
const lims = () => ({LSL: nom - tol, USL: nom + tol, lo: nom - tol + unc, hi: nom + tol - unc});

/* ---------- layout ---------- */
const BZ = .45;
const CAB_R = [[2.41, 2.42, .41], [2.41, 3.5, .05], [1.0, 3.9, .05], [1.0, 4.6, .65]];
const CAB_B = [[2.96, 2.42, .41], [2.96, 3.6, .05], [1.4, 4.0, .05], [1.4, 4.6, .65]];
const LEAD = [[5.68, 2.36, .28], [5.68, 3.6, .05], [4.5, 3.8, .05], [4.3, 6.3, BZ + .3], [4.2, 6.5, BZ + .05]];
const RAILS = {
  r12: [[1.6, 4.95, BZ + .02], [3.0, 4.95, BZ + .02], [5.2, 4.95, BZ + .02]],
  r33: [[3.5, 5.3, BZ + .02], [3.5, 6.5, BZ + .02], [7.4, 6.5, BZ + .02], [7.4, 7.6, BZ + .02]],
  r085: [[5.7, 5.3, BZ + .02], [5.7, 5.6, BZ + .02], [7.0, 5.6, BZ + .02]]
};
const BUS = x => [[2.2, 7.65, BZ + .02], [x, 7.65, BZ + .02], [x, 8.0, BZ + .1]];
const DEVX = {0x40: 5.45, 0x48: 3.7, 0x4C: 5.3, 0x50: 6.9};

/* ---------- scene helpers ---------- */
const P3 = a => a.map(p => I.P(...p));
const setT = (api, id, t, cls) => { const e = api.q('#' + id); if (!e) return; e.textContent = t; if (cls != null) e.setAttribute('class', cls); };
function psuShow(api, on) {
  const o = psuOut();
  setT(api, 'x22pv', on ? f2(o.v) : f2(vSet)); setT(api, 'x22pa', on ? f2(o.i) : f2(noLimit ? I_MAX : iLim));
  api.q('#x22cv').classList.toggle('on', on && !o.cc); api.q('#x22cc').classList.toggle('on', on && o.cc);
  api.q('#x22out').classList.toggle('on', on);
}
function rails(api, on) { for (const k of Object.keys(RAILS)) api.q('#x22' + k).classList.toggle('on', !!on[k]); }
function dmm(api, t) { setT(api, 'x22dv', t); }
function devState(api, a, cls) { const g = api.q('#x22d' + a); if (g) g.setAttribute('class', 'x22-dev ' + (cls || '')); }
const panel = (api, html) => { api.q('#x22pan').innerHTML = html; };
async function flow(api, pts, n, ms, cls = '') {
  await Promise.all(Array.from({length: n}, async (_, k) => {
    const e = api.q('#x22c' + k); e.setAttribute('class', 'x22-cur ' + cls);
    await api.sleep(k * ms / n); e.style.opacity = 1; await api.along(e, P3(pts), ms, true); e.style.opacity = 0;
  }));
}

/* ---------- right panel views ---------- */
const PW = 380;
function panelRails(api, t, hic) {
  // t: 0..1 progress along the time axis. Good power-up: 12 V, then 3.3 V, then 0.85 V, then PG.
  const X = u => 60 + u * 300, Y0 = [110, 170, 230, 290];
  const step = (y, t0, h) => { const a = Math.min(t, t0), pts = [[X(0), y], [X(a), y]]; if (t > t0) { pts.push([X(Math.min(t, t0 + .05)), y - h * Math.min(1, (t - t0) / .05)]); if (t > t0 + .05) pts.push([X(t), y - h]); } return pts.map(p => p.map(f1).join(',')).join(' '); };
  const hiccup = y => { let p = [[X(0), y]], u = 0; while (u < t) { const a = Math.min(t, u + .1); p.push([X(a), y]); if (a >= t) break; p.push([X(a + .015), y - 36], [X(Math.min(t, a + .06)), y - 36], [X(Math.min(t, a + .075)), y]); u = a + .075; } return p.map(q => q.map(f1).join(',')).join(' '); };
  const L = [['12 V', 'r', 0], ['3.3 V', 'y', .25], ['0.85 V', 'v', .45], ['PG', 'g', .65]];
  panel(api, `<rect class="x22-pc" width="${PW}" height="460" rx="4"/><text class="x22-pt" x="14" y="26">${hic ? 'แบบเสีย: ขึ้นแล้วร่วงซ้ำ ๆ (hiccup)' : 'แบบดี: รางขึ้นทีละราง ตามลำดับ'}</text>
    ${L.map(([n, c, t0], i) => `<text class="x22-ll ${c}" x="52" y="${Y0[i] - 10}" text-anchor="end">${n}</text><polyline class="x22-wv ${c}" points="${hic && i === 1 ? hiccup(Y0[i]) : hic && i > 1 ? step(Y0[i], 2, 36) : step(Y0[i], t0, 36)}"/>`).join('')}
    <line class="x22-ax" x1="60" y1="310" x2="360" y2="310"/><text class="x22-pl" x="360" y="330" text-anchor="end">เวลา</text>
    <text class="x22-pl" x="14" y="372">${hic ? 'มีอะไรดึงกระแสเกิน วงจรป้องกันตัดไฟแล้วลองใหม่' : 'แต่ละรางรอ PG ของรางก่อน ลำดับผิดชิปอาจเสียหาย'}</text>
    <text class="x22-pl" x="14" y="398">${hic ? 'รางถัดไปจึงไม่ขึ้นเลย และ PG ไม่ขึ้น' : 'PG ขึ้นเมื่อรางพร้อม'}</text>`);
}
function panelI2C(api, cur, found) {
  const rows = [0x40, 0x50];
  let g = '';
  rows.forEach((r, ri) => { g += `<text class="x22-mono" x="14" y="${118 + ri * 28}">${r.toString(16)}:</text>`; for (let c = 0; c < 16; c++) { const a = r + c, seen = found[a], scanned = cur >= a; g += `<text class="x22-mono ${seen === true ? 'ok' : seen === false ? 'bad' : ''} ${a === cur ? 'cur' : ''}" x="${46 + c * 20}" y="${118 + ri * 28}">${scanned ? (seen === true ? a.toString(16) : '--') : '..'}</text>`; } });
  const head = Array.from({length: 16}, (_, c) => `<text class="x22-mono dim" x="${46 + c * 20}" y="90">${c.toString(16)}</text>`).join('');
  panel(api, `<rect class="x22-pc" width="${PW}" height="460" rx="4"/><text class="x22-pt" x="14" y="26">$ i2cdetect -y 1</text><text class="x22-pl" x="14" y="56">scan ไล่เรียกทุกเลข แล้วเทียบกับรายชื่อที่ควรมี</text>${head}${g}
    <text class="x22-pl" x="14" y="200">ที่ควรมีของรุ่นนี้ (ตัวอย่าง)</text>
    ${DEV.map(([a, n], i) => `<text class="x22-pl ${found[a] === false ? 'bad' : found[a] ? 'ok' : ''}" x="24" y="${228 + i * 24}">${hex(a)}  ${n}  ${found[a] == null ? '' : found[a] ? 'ตอบ' : 'ไม่ตอบ'}</text>`).join('')}
    <text class="x22-pl" x="14" y="350">-- แปลว่าไม่มีชิปตอบที่เลขนั้น</text>
    <text class="x22-pl" x="14" y="374">เลขที่อยู่ 7 บิต เช่น 0x48 = 1001000</text>`);
}
function panelPM(api, lines) {
  panel(api, `<rect class="x22-pc" width="${PW}" height="460" rx="4"/><text class="x22-pt" x="14" y="26">PMBus ถามชิปจ่ายไฟ 0.85 V (ตัวเลขสมมติ)</text>
    ${lines.map((l, i) => `<text class="x22-mono ${l[1] || ''}" x="14" y="${70 + i * 26}">${api.esc(l[0])}</text>`).join('')}`);
}
const CODE = [
  ['def test_p3v3(sn):', ''],
  ['    psu.set_volt(12.0); psu.on()', 'stimulus'],
  ['    wait(0.5)', 'รอให้รางนิ่ง'],
  ['    v = dmm.read_dc_volt("TP_P3V3")', 'วัด'],
  ['    lo, hi = 3.17, 3.43', 'เกณฑ์'],
  ['    ok = lo <= v <= hi', 'ตัดสิน'],
  ['    log(sn, "P3V3_RAIL", v, lo, hi, "V", ok)', 'บันทึก'],
  ['    return ok', '']
];
const PH = [['stimulus', 1], ['วัด', 3], ['เทียบเกณฑ์', 4], ['ตัดสิน', 5], ['บันทึก', 6]];
function panelCode(api, line, note) {
  const ph = PH.findIndex(p => p[1] === line);
  panel(api, `<rect class="x22-pc" width="${PW}" height="460" rx="4"/><text class="x22-pt" x="14" y="26">จอสถานี FCT: test_p3v3 (ตัวอย่าง)</text>
    ${PH.map(([n], i) => `<g class="x22-ph ${i === ph ? 'on' : i < ph ? 'done' : ''}"><rect x="${8 + i * 74}" y="42" width="68" height="26" rx="13"/><text x="${42 + i * 74}" y="59" text-anchor="middle">${n}</text></g>`).join('')}
    ${CODE.map(([c, m], i) => `<g class="x22-cl ${i === line ? 'on' : ''}"><rect x="6" y="${86 + i * 30}" width="${PW - 12}" height="26"/><text class="x22-code" x="12" y="${104 + i * 30}">${api.esc(c)}</text></g>`).join('')}
    <text class="x22-pl" x="14" y="350">${note ? api.esc(note) : 'ทุกแถวของ log ผูกกับเลขซีเรียลของบอร์ด'}</text>
    ${bandSvg(api, vMeas)}`);
}
function bandSvg(api, v) {
  const {LSL, USL, lo, hi} = lims(), a = nom - tol - .06, b = nom + tol + .06, X = u => 20 + (u - a) / (b - a) * 340;
  const ok = v >= lo && v <= hi, risky = (v >= LSL && v < lo) || (v > hi && v <= USL);
  return `<g transform="translate(0,358)"><rect class="x22-gb" x="${f1(X(LSL))}" y="20" width="${f1(X(lo) - X(LSL))}" height="22"/><rect class="x22-gb" x="${f1(X(hi))}" y="20" width="${f1(X(USL) - X(hi))}" height="22"/>
    <line class="x22-ax" x1="20" y1="31" x2="360" y2="31"/>
    ${[[LSL, 'spec'], [USL, 'spec']].map(([u]) => `<line class="x22-spec" x1="${f1(X(u))}" y1="10" x2="${f1(X(u))}" y2="50"/>`).join('')}
    ${[lo, hi].map(u => `<line class="x22-lim" x1="${f1(X(u))}" y1="14" x2="${f1(X(u))}" y2="48"/>`).join('')}
    <circle class="x22-dot ${ok ? 'ok' : 'bad'}" cx="${f1(X(Math.max(a, Math.min(b, v))))}" cy="31" r="7"/>
    <text class="x22-pl" x="20" y="70">spec ${f2(LSL)}–${f2(USL)} V  เกณฑ์ ${f2(lo)}–${f2(hi)} V</text><text class="x22-pl ${ok ? 'ok' : 'bad'}" x="20" y="88">อ่านได้ ${f3(v)} V ${ok ? 'PASS' : risky ? 'FAIL เพราะอยู่ในแถบ guard band' : 'FAIL'}</text></g>`;
}

/* ---------- cards ---------- */
function cardPsu(api) {
  const o = psuOut(), lim = noLimit ? I_MAX : iLim;
  api.cardA('แหล่งจ่ายตั้งโต๊ะ: CV หรือ CC', 'ค่าตัวอย่าง', `<label class="x22-sl">ตั้งแรงดัน <input id="x22v" type="range" min="0" max="13" step="0.1" value="${vSet}"> <b>${f1(vSet)} V</b></label>
    <label class="x22-sl">current limit <input id="x22i" type="range" min="0.1" max="5" step="0.1" value="${iLim}" ${noLimit ? 'disabled' : ''}> <b>${noLimit ? 'ไม่ได้ตั้ง' : f1(iLim) + ' A'}</b></label>
    <div class="defs" style="padding-top:0"><button data-k="s" aria-pressed="${shorted}">${shorted ? 'บอร์ดลัดอยู่' : 'ทำให้บอร์ดลัด'}</button><button data-k="n" aria-pressed="${noLimit}">ลืมตั้ง current limit</button></div>
    <div class="x22-big">${f2(o.v)} V ${f2(o.i)} A ${api.res(o.cc ? 'C.C.' : 'C.V.', o.cc ? 'bad' : 'ok')}<small>บอร์ด ${shorted ? 'ลัด 0.1 Ω' : 'ปกติ กิน 2 A ที่ 12 V (6 Ω)'} อยากได้ ${f2(vSet / (shorted ? R_SHORT : R_OK))} A ${o.cc ? `เกิน limit ${f1(lim)} A แหล่งจ่ายจึงคุมกระแสไว้ แรงดันร่วงเหลือ ${f2(o.v)} V` : 'ไม่เกิน limit แหล่งจ่ายจึงคุมแรงดันไว้ที่ค่าที่ตั้ง'}</small></div>
    <p class="defnote">${noLimit && shorted ? '<b class="x22-hot">ไม่ได้ตั้ง limit กระแสจึงไหลเต็มที่ของเครื่อง ของบนบอร์ดเสียหายได้</b>' : 'ตั้ง current limit ก่อนเปิดไฟเสมอ ถ้าเปิดแล้วขึ้น C.C. ทันทีและแรงดันร่วง ให้สงสัยว่าลัดวงจร'}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x22v') vSet = +e.target.value; else if (id === 'x22i') iLim = +e.target.value; else return; cardPsu(api); psuShow(api, true); document.getElementById(id).focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 's') shorted = !shorted; else noLimit = !noLimit; cardPsu(api); psuShow(api, true); };
}
function cardI2C(api) {
  const miss = DEV.filter(([a]) => !present[a]);
  api.cardA('ตัวไหนควรตอบ ตัวไหนหาย', 'แตะเพื่อถอดหรือใส่ชิป', `<div class="defs">${DEV.map(([a, n]) => `<button data-a="${a}" aria-pressed="${present[a]}">${hex(a)} ${n} <small>${a.toString(2).padStart(7, '0')}</small></button>`).join('')}</div>
    <p class="defnote">${miss.length ? `scan แล้วไม่เจอ <b>${miss.map(([a]) => hex(a)).join(' ')}</b> ก่อนสรุปว่าชิปเสีย ให้ไล่สาเหตุที่พบบ่อยก่อน` : 'ทุกเลขที่ควรมีตอบครบ'}</p>
    ${miss.length ? `<div class="defs" style="padding-top:0">${WHY.map((w, i) => `<button data-w="${i}" aria-pressed="${i === why}">${w}</button>`).join('')}</div><p class="defnote">${why === 0 ? 'เลขที่อยู่หายตัวเดียว แล้วสรุปว่าชิปเสีย ทั้งที่ไฟเลี้ยงของมันยังไม่มา เป็นความผิดพลาดที่พบบ่อย' : 'ในหน้า 22 สาเหตุที่ให้สงสัยคือ ไฟเลี้ยง ค้างรีเซ็ต ขาลอย เลขชนกัน หรือ mux ไม่เปิดช่อง'}</p>` : ''}`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) { present[+b.dataset.a] = !present[+b.dataset.a]; DEV.forEach(([a]) => devState(api, a, present[a] ? '' : 'gone')); } else if (b.dataset.w) why = +b.dataset.w; cardI2C(api); };
}
function cardPM(api) {
  const p = pm.vout * pm.iout, swv = parseInt(pm.sw, 16), swok = !Number.isNaN(swv) && swv === 0;
  const inp = (k, lab, st) => `<label>${lab}<input data-p="${k}" value="${api.esc(String(pm[k]))}" ${st ? `step="${st}" type="number"` : ''}></label>`;
  api.cardA('อ่านค่าจาก PMBus', 'แก้ค่าได้ ตัวเลขสมมติ', `<div class="x22-in">${inp('vout', 'READ_VOUT (V)', .001)}${inp('iout', 'READ_IOUT (A)', .1)}${inp('temp', 'READ_TEMP (C)', .1)}${inp('sw', 'STATUS_WORD')}</div>
    <div class="x22-big">${f1(p)} W <small>P = V × I = ${f3(pm.vout)} × ${f1(pm.iout)}</small></div>
    <p class="defnote">STATUS_WORD ${api.esc(pm.sw)} ${swok ? api.res('ไม่มีธง fault', 'ok') : api.res('มีธง fault', 'bad')} ค่า 0 แปลว่าไม่มีธง fault ถ้าไม่ใช่ 0 ให้ดูว่าบิตไหนตั้งตามเอกสารของชิปรุ่นนั้น</p>`);
  api.A.onchange = e => { const k = e.target.dataset.p; if (!k) return; pm[k] = k === 'sw' ? e.target.value.trim() : +e.target.value; cardPM(api); pmPanel(api); };
}
const pmLines = () => [[`READ_VOUT            ${f3(pm.vout)} V`], [`READ_IOUT          ${f1(pm.iout)}   A`], [`READ_TEMPERATURE_1  ${f1(pm.temp)}   C`], [`STATUS_WORD        ${pm.sw}`, parseInt(pm.sw, 16) === 0 ? 'ok' : 'bad'], [''], ['[PASS] 12V 11.98 V (11.4-12.6)', 'ok'], ['[FAIL] I2C 0x4C not found', 'bad'], [''], ['อ่านผลเริ่มจาก fail ตัวแรก'], ['ตัวหลังมักตกตามกันมา']];
const pmPanel = api => panelPM(api, pmLines());
function cardBand(api) {
  const {LSL, USL, lo, hi} = lims(), ok = vMeas >= lo && vMeas <= hi;
  const inp = (id, v, lab, st) => `<label>${lab}<input id="${id}" type="number" step="${st}" value="${v}"></label>`;
  api.cardA('spec หด guard band ได้เกณฑ์', 'ค่าตัวอย่าง แก้ได้', `<div class="x22-in">${inp('x22nom', nom, 'spec กลาง (V)', .01)}${inp('x22tol', tol, '± spec (V)', .01)}${inp('x22unc', unc, 'วัดคลาด ± (V)', .005)}</div>
    <label class="x22-sl">อ่านได้ <input id="x22m" type="range" min="${f2(LSL - .08)}" max="${f2(USL + .08)}" step="0.005" value="${vMeas}"> <b>${f3(vMeas)} V</b> ${api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')}</label>
    <div class="x22-big">${f2(lo)} ถึง ${f2(hi)} V<small>LSL ${f2(LSL)} + ${unc} = ${f2(lo)} และ USL ${f2(USL)} − ${unc} = ${f2(hi)}</small></div>
    <p class="defnote">เกณฑ์แคบ escape ลดแต่ false fail เพิ่ม เกณฑ์กว้างกลับกัน ของจริงใช้วิธีที่โรงงานอนุมัติ</p>`);
  api.A.onchange = e => { const id = e.target.id, v = +e.target.value; if (id === 'x22nom') nom = v; else if (id === 'x22tol') tol = Math.abs(v); else if (id === 'x22unc') unc = Math.abs(v); else return; cardBand(api); panelCode(api, -1); };
  api.A.oninput = e => { if (e.target.id !== 'x22m') return; vMeas = +e.target.value; cardBand(api); panelCode(api, -1); dmm(api, f3(vMeas)); document.getElementById('x22m').focus(); };
}
const CARDS = [cardPsu, cardI2C, cardPM, cardBand];
const dlog = api => api.cardB('datalog', 'หนึ่งขั้น หนึ่งแถว ตัวอย่าง', api.logTable(['เวลา', 'SN', 'ขั้น', 'ค่า', 'lo', 'hi', 'ผล'], 'ยังไม่มีแถว'));
let clock = 0;
const tm = () => { clock += 3; const s = 9 * 3600 + 15 * 60 + clock; return `${String(s / 3600 | 0).padStart(2, '0')}:${String(s / 60 % 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- scene drawing ---------- */
function drawScene(api) {
  const {box, fy, top, text, pts, P} = I, f = f1;
  let s = I.grid(-2, 11, -1, 11);
  // bench PSU with a real front panel (front face y = 2.2)
  const FY = 2.2;
  s += box(.2, .2, 0, 4.4, 2.0, 2.3, 'x22-psu') + fy(FY, .3, 4.5, .2, .95, 'x22-fp');
  s += fy(FY, .45, 2.3, 1.05, 1.85, 'x22-lcd x22-led') + fy(FY, 2.55, 4.4, 1.05, 1.85, 'x22-lcd x22-led');
  for (const x of [1.75, 2.1]) { const [a, b] = P(x, FY, .66); s += `<ellipse class="x22-knob" cx="${f(a)}" cy="${f(b)}" rx="6.5" ry="7.5"/>`; }
  const tx = (id, x, z, cls, lb = '', y = FY) => { const [a, b] = P(x, y, z); return `<text${id ? ` id="${id}"` : ''} class="${cls}" transform="matrix(.866 .5 0 1 ${f(a)} ${f(b)})" text-anchor="middle">${lb}</text>`; };
  s += tx('x22pv', 1.38, 1.3, 'x22-seg') + tx('x22pa', 3.48, 1.3, 'x22-seg');
  s += tx('', 1.38, 1.99, 'x22-tiny x22-lcap', 'VOLTAGE') + tx('', 3.48, 1.99, 'x22-tiny x22-lcap', 'CURRENT');
  s += `<polygon class="x22-lamp" id="x22cv" points="${pts([[.5, FY, .55], [.8, FY, .55], [.8, FY, .78], [.5, FY, .78]])}"/><polygon class="x22-lamp cc" id="x22cc" points="${pts([[1.15, FY, .55], [1.45, FY, .55], [1.45, FY, .78], [1.15, FY, .78]])}"/>`;
  s += text(.65, FY, .55, 'CV', 'x22-tiny', 13) + text(1.3, FY, .55, 'CC', 'x22-tiny', 13);
  s += `<polygon class="x22-outb" id="x22out" points="${pts([[3.6, FY, .35], [4.35, FY, .35], [4.35, FY, .8], [3.6, FY, .8]])}"/>` + text(3.98, FY, .35, 'OUTPUT', 'x22-tiny', 13);
  s += box(2.3, FY, .3, .22, .22, .22, 'x22-red') + box(2.85, FY, .3, .22, .22, .22, 'x22-blk') + text(2.7, FY, .3, '+   −', 'x22-tiny', 14);
  s += text(1.1, .2, 2.3, 'แหล่งจ่ายตั้งโต๊ะ', 'nm', -30);
  // DMM
  s += box(5.1, .4, 0, 2.1, 1.8, 1.4, 'x22-dmm') + fy(2.2, 5.25, 7.05, .12, 1.3, 'x22-dfp') + fy(2.2, 5.3, 7.0, .75, 1.25, 'x22-lcd x22-dlcd');
  s += tx('x22dv', 6.15, .84, 'x22-seg x22-dseg', '', 2.2);
  s += box(5.6, 2.2, .2, .16, .16, .16, 'x22-red') + box(6.0, 2.2, .2, .16, .16, .16, 'x22-blk') + text(6.15, .4, 1.4, 'มิเตอร์', 'nm', -30);
  // PC running the test program
  s += box(7.8, .3, 0, 2.4, 1.8, .6, 'x22-pc2') + box(8.1, .6, .6, 1.8, .15, 1.3, 'x22-pc2') + fy(.75, 8.2, 9.8, .7, 1.8, 'scr') + text(9.0, .3, 1.9, 'เครื่องรันโปรแกรม', 'nm', -26);
  // board on stand-offs
  for (const [x, y] of [[.7, 4.2], [9.1, 4.2], [.7, 8.6], [9.1, 8.6]]) s += box(x, y, 0, .2, .2, BZ - .08, 'x22-so');
  s += box(.5, 4, BZ - .08, 9, 5, .08, 'x22-pcb');
  for (const [k, a] of Object.entries(RAILS)) s += `<polyline class="x22-rail ${k}" id="x22${k}" points="${pts(a)}"/>`;
  s += `<polyline class="x22-sda" points="${pts([[2.2, 7.65, BZ + .02], [7.2, 7.65, BZ + .02]])}"/><polyline class="x22-scl" points="${pts([[2.2, 7.8, BZ + .02], [7.2, 7.8, BZ + .02]])}"/>`;
  s += box(.8, 4.6, BZ, .8, .7, .4, 'x22-con') + text(1.2, 4.6, BZ + .4, 'J1 12 V', 'x22-lb', -6);
  s += box(3.0, 4.6, BZ, .9, .7, .25, 'x22-ic') + text(3.45, 4.95, BZ + .25, '3.3V', 'x22-icl', 4);
  s += `<g class="x22-dev" id="x22d64">${box(5.2, 4.6, BZ, .9, .7, .25, 'x22-ic')}</g>` + text(5.65, 4.95, BZ + .25, '0x40', 'x22-icl', 4) + text(5.65, 4.4, BZ + .3, 'VRM 0.85 V', 'x22-lb', -4);
  s += box(7, 4.6, BZ, 2, 2, .4, 'x22-ic') + text(8, 5.6, BZ + .4, 'ASIC', 'x22-icl', 4);
  s += box(1, 7.1, BZ, 1.2, 1.2, .3, 'x22-bmc') + text(1.6, 7.7, BZ + .3, 'BMC', 'x22-icl x22-bmcl', 4);
  for (const [a, n] of DEV.slice(1)) { const x = DEVX[a] - .3; s += `<g class="x22-dev" id="x22d${a}">${box(x, 8.0, BZ, .6, .5, .2, 'x22-ic')}</g>` + text(x + .3, 8.5, BZ, hex(a), 'x22-lb', 15); }
  s += `<polygon class="x22-tp" points="${pts([[4.05, 6.35, BZ + .03], [4.35, 6.35, BZ + .03], [4.35, 6.65, BZ + .03], [4.05, 6.65, BZ + .03]])}"/>` + text(4.2, 6.9, BZ, 'TP_P3V3', 'x22-lb', 14);
  s += text(9.5, 9, 0, 'บอร์ดที่ทดสอบ', 'nm', 30);
  // cables and leads
  s += `<polyline class="x22-cab r" points="${pts(CAB_R)}"/><polyline class="x22-cab b" points="${pts(CAB_B)}"/><polyline class="x22-cab r thin" points="${pts(LEAD)}"/>`;
  for (let k = 0; k < 4; k++) s += `<circle class="x22-cur" id="x22c${k}" r="5" style="opacity:0"/>`;
  s += `<circle id="x22poll" r="5.5" style="opacity:0"/>`;
  s += `<g id="x22pan" transform="translate(648,30)"></g>`;
  return s;
}
async function i2cScan(api, found, quick) {
  const d = api.q('#x22poll');
  for (let a = 0x40; a <= 0x57; a++) {
    const dev = DEV.find(x => x[0] === a);
    if (dev) {
      d.style.opacity = 1; await api.along(d, P3(BUS(DEVX[a])), quick ? 300 : 650, true); d.style.opacity = 0;
      found[a] = !!present[a]; devState(api, a, present[a] ? 'ok' : 'bad');
    }
    panelI2C(api, a, found);
    if (!dev) await api.sleep(quick ? 25 : 60);
  }
}

/* ---------- lab: run a whole sequence ---------- */
const BF = [['บอร์ดดี', 'none'], ['ราง 3.3 V สูง 3.44 V', 'hi'], ['0x4C ไม่มีไฟเลี้ยง', 'i2c'], ['ราง 12 V ลัด', 'short']];
const BUG = [['nowait', 'ไม่รอให้รางนิ่ง'], ['mv', 'มิเตอร์ส่ง mV แต่ไม่แปลงก่อนเทียบ'], ['ret', 'มี return ก่อนบรรทัด log']];
let bf = 1, bugs = {nowait: false, mv: false, ret: false}, sn = 0;
const settle = (v, t) => v * (1 - Math.exp(-t / 0.1)); // τ = 0.1 s ตัวอย่าง
function labCard(api) {
  api.cardA('บอร์ดแบบไหน โปรแกรมพลาดตรงไหน', 'เลือกแล้วกดรันโปรแกรม', `<div class="defs">${BF.map((b, i) => `<button data-b="${i}" aria-pressed="${i === bf}">${b[0]}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${BUG.map(([k, n]) => `<button data-g="${k}" aria-pressed="${bugs[k]}">${bugs[k] ? 'มีบั๊ก: ' : ''}${n}</button>`).join('')}</div>
    <p class="defnote">ลำดับขั้น: P12V, P3V3_RAIL, I2C_0x48, I2C_0x4C, STATUS_WORD เกณฑ์เป็นค่าตัวอย่าง</p>`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b) bf = +b.dataset.b; else bugs[b.dataset.g] = !bugs[b.dataset.g]; labCard(api); api.side(labSide(api)); };
}
const labSide = (api, r) => `<div class="blk stepc"><h3><i>?</i>รันโปรแกรม FCT ทั้งชุด</h3><p>โปรแกรมทำห้าขั้นย่อยในทุกขั้น คือ stimulus วัด เทียบเกณฑ์ ตัดสิน และบันทึก เลือกบอร์ดและบั๊กในโปรแกรม แล้วกด <b>รันโปรแกรม</b> ดูว่า log บอกความจริงไหม</p></div>
  <div class="blk"><div class="result">${r || `บอร์ด: <b>${BF[bf][0]}</b><br>บั๊ก: <b>${BUG.filter(([k]) => bugs[k]).map(x => x[1]).join(', ') || 'ไม่มี'}</b>`}</div></div>`;
function reset(api) { api.chip(null); psuShow(api, false); rails(api, {}); dmm(api, '----'); DEV.forEach(([a]) => devState(api, a, '')); api.qa('.x22-cur').forEach(e => { e.style.opacity = 0; }); }
function labEnter(api) { calm(api); reset(api); labCard(api); dlog(api); panelCode(api, -1); api.side(labSide(api)); }

/* ---------- motion that follows the teacher ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const quiet = p => { if (p && p.catch) p.catch(() => {}); return p; };
let gen = 0, Q = Promise.resolve(), FOC = '', ON = false, LIM = 0, SHOWN = [], LOGGED = false;
const queue = fn => { const g = gen; Q = Q.then(() => g === gen ? fn(() => g === gen) : 0).catch(() => {}); };
function calm(api) {
  gen++; Q = Promise.resolve(); FOC = ''; ON = false; LIM = 0; SHOWN = []; LOGGED = false;
  api.qa('.x22-sda,.x22-scl').forEach(e => e.classList.remove('on')); const o = api.q('#x22out'); if (o) o.style.opacity = '';
}
const at = (x, y, z) => I.P(x, y, z);
const say = (api, t, c) => { const [cx, cy] = at(2.4, .2, 2.3); api.chip(cx + 10, cy - 30, t, c); };
const sayAt = (api, p, t, c) => { const [x, y] = at(...p); api.chip(x - 60, y + 40, t, c); };
let dash = 0;
// data and clock on SDA/SCL march while the bus is talking
const busTick = (api, ms) => { const a = api.q('.x22-sda'), b = api.q('.x22-scl'), d0 = dash; dash -= 40; return api.tween(ms, (e, t) => { a.style.strokeDashoffset = (d0 - t * 40).toFixed(1); b.style.strokeDashoffset = (d0 - t * 80).toFixed(1); }); };
const pollTo = (api, a, ms) => { const d = api.q('#x22poll'); d.style.opacity = 1; return Promise.all([api.along(d, P3(BUS(DEVX[a])), ms, true), busTick(api, ms)]).then(() => { d.style.opacity = 0; }); };
const vrmPath = () => P3(BUS(DEVX[0x40]).slice(0, 2).concat([[5.45, 5.3, BZ + .25]]));
function bus(api, on) { api.qa('.x22-sda,.x22-scl').forEach(e => e.classList.toggle('on', on)); }
// step 0: OUTPUT pulses until it is pressed, then current keeps flowing; the rail plot replays in order or hiccups
async function amb0(api) {
  do {
    if (!ON) { const o = api.q('#x22out'); await api.tween(900, (e, t) => { o.style.opacity = (.45 + .55 * Math.abs(Math.cos(t * Math.PI))).toFixed(2); }); o.style.opacity = ''; continue; }
    const fl = flow(api, CAB_R, 4, 1300, shorted ? 'bad' : '');
    if (FOC === 'order') await Promise.all([fl, api.tween(2600, e => { if (FOC !== 'order') return; panelRails(api, e, false); rails(api, {r12: e > .02, r33: e > .25, r085: e > .45}); })]);
    else if (FOC === 'hiccup') await Promise.all([fl, api.tween(2600, (e, t) => { if (FOC !== 'hiccup') return; panelRails(api, t, true); rails(api, {r12: 1, r33: Math.floor(t * 13) % 2 === 0}); })]);
    else await fl;
  } while (talking());
}
// step 1: the BMC keeps calling chips on the two wires
async function amb1(api) {
  const seq = [0x40, 0x48, 0x4C, 0x50]; let n = 0, wi = -1;
  do {
    if (FOC === 'scan') { await busTick(api, 250); continue; }
    const a = FOC === 'a48' ? 0x48 : FOC === 'a4c' || FOC === 'why' ? 0x4C : seq[n++ % 4];
    await pollTo(api, a, 700);
    if (present[a]) { devState(api, a, 'ok'); } else { devState(api, a, 'bad'); }
    await api.sleep(120);
    if (FOC === 'why') { wi = (wi + 1) % WHY.length; sayAt(api, [DEVX[0x4C], 8.2, 1], 'เช็ก: ' + WHY[wi], 'may'); }
    if (present[a]) devState(api, a, ''); else devState(api, a, 'gone');
  } while (talking());
}
// step 2: every trip of the blue dot to the VRM brings back one more line
async function amb2(api) {
  const L = pmLines();
  do {
    const d = api.q('#x22poll'); d.style.opacity = 1; await Promise.all([api.along(d, vrmPath(), 600, true), busTick(api, 600)]); d.style.opacity = 0;
    if (SHOWN.length < LIM) {
      const l = L[SHOWN.length]; SHOWN.push(l); panelPM(api, SHOWN);
      if (l[0].startsWith('[')) api.log([api.esc(l[0]), api.res(l[1] === 'ok' ? 'PASS' : 'FAIL', l[1])]);
    } else await busTick(api, 300);
  } while (talking());
}
// step 3: the highlighted code line walks through the program; each line moves its instrument
async function amb3(api) {
  do {
    if (FOC === 'sweep') { await api.tween(2600, (e, t) => { vMeas = 3.10 + .40 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2)); panelCode(api, 5, 'เลื่อนค่าที่อ่านได้ ผ่านเกณฑ์กับแถบ guard band'); dmm(api, f3(vMeas)); }); continue; }
    for (let line = 0; line < CODE.length; line++) {
      if (FOC === 'sweep' || (line && !talking())) break;
      const keep = FOC === 'b2' ? 3.44 : 3.30;
      panelCode(api, line, FOC === 'b2' ? 'บอร์ดที่สองอ่านได้ 3.44 V วัดคลาด ±0.02 ค่าจริงอาจเกิน spec' : null);
      if (line === 1) { psuShow(api, true); await flow(api, CAB_R, 3, 700); continue; }
      if (line === 2) { await api.tween(FOC === 'wait' ? 1800 : 900, e => { rails(api, {r12: 1, r33: e > .2, r085: e > .5}); dmm(api, f3(settle(keep, e * .5))); }); continue; }
      if (line === 3) { await flow(api, LEAD, 2, 700); vMeas = FOC === 'b2' ? 3.44 : settle(3.3, .5); dmm(api, f3(vMeas)); continue; }
      if (line === 6 && !LOGGED) { LOGGED = true; const {lo, hi} = lims(); api.log([tm(), 'TB25-0137', 'P3V3_RAIL', f3(settle(3.3, .5)), f2(lo), f2(hi), api.res('PASS', 'ok')]); }
      await api.sleep(420);
    }
  } while (talking());
}
function cue(api, k, i) {
  if (k === 'lab') {
    if (i === 0) { psuShow(api, true); quiet(flow(api, CAB_R, 4, 1200)); say(api, 'โปรแกรม FCT ทั้งชุดกับบอร์ดหนึ่งแผ่น'); }
    if (i === 1) { rails(api, {r12: 1, r33: 1}); quiet(api.tween(1800, e => dmm(api, f3(settle(3.3, e * .5))))); say(api, 'ไม่รอให้รางนิ่ง ค่าจะยังต่ำอยู่', 'may'); }
    if (i === 2) { quiet(flow(api, LEAD, 2, 900)); panelCode(api, 6); say(api, 'ดูว่า log บอกความจริงไหม'); }
    if (i === 3) { quiet((async () => { for (let r = 0; r < 4; r++) { panelCode(api, 6, 'return ก่อนบรรทัดนี้ แถวที่ตกจะหายไป'); await api.sleep(350); panelCode(api, 7); await api.sleep(350); } })()); }
    return;
  }
  if (k === 0) {
    if (i === 0) say(api, 'FCT เสียบไฟจริง แล้วดูว่าชิปตอบไหม');
    if (i === 1) { say(api, 'ตั้ง 12 V และ current limit 3 A ก่อนเปิด OUTPUT'); quiet(api.tween(1600, e => { setT(api, 'x22pv', f2(vSet * e)); setT(api, 'x22pa', f2(iLim * e)); })); }
    if (i === 2) { ON = true; FOC = 'order'; psuShow(api, true); api.log(['เปิด OUTPUT บอร์ดปกติ', f2(psuOut().v), f2(psuOut().i), api.res('C.V.', 'ok')]); say(api, '12 V ขึ้นก่อน แล้ว 3.3 V แล้ว 0.85 V แล้ว PG'); }
    if (i === 3) say(api, 'แต่ละรางรอ PG ของรางก่อน');
    if (i === 4) { ON = true; FOC = ''; shorted = true; cardPsu(api); psuShow(api, true); rails(api, {r12: 1}); panelRails(api, 1, true); api.log(['เปิด OUTPUT บอร์ดลัด', f2(psuOut().v), f2(psuOut().i), api.res('C.C.', 'bad')]); say(api, 'บอร์ดลัด แหล่งจ่ายขึ้น C.C. แรงดันร่วง', 'bad'); }
    if (i === 5) { ON = true; FOC = 'hiccup'; say(api, 'ราง 3.3 V ขึ้นแล้วร่วงซ้ำ เรียกว่า hiccup', 'bad'); }
    if (i === 6) say(api, 'C.C. ทันทีและแรงดันร่วง สงสัยลัด ห้ามเพิ่ม limit', 'bad');
  }
  if (k === 1) {
    if (i === 0) { FOC = ''; bus(api, true); say(api, 'I2C สองเส้น SDA ข้อมูล SCL จังหวะ'); }
    if (i === 1) { FOC = 'a48'; bus(api, false); sayAt(api, [DEVX[0x48], 8.2, 1], 'เซนเซอร์อุณหภูมิ 0x48'); }
    if (i === 2) { FOC = 'scan'; say(api, 'BMC ไล่เรียกทุกเลขบนสาย I2C'); queue(async () => { const found = {}; await i2cScan(api, found, false); DEV.forEach(([a, n]) => api.log([hex(a), n, api.res(found[a] ? 'ตอบ' : 'ไม่ตอบ', found[a] ? 'ok' : 'bad')])); DEV.forEach(([a]) => devState(api, a, present[a] ? '' : 'gone')); FOC = ''; }); }
    if (i === 3) queue(async () => { FOC = 'a4c'; sayAt(api, [DEVX[0x4C], 8.2, 1], '0x4C ไม่ตอบ ช่องนั้นจึงเป็น --', 'bad'); });
    if (i === 4) queue(async () => { FOC = 'why'; });
    if (i === 5) queue(async () => { FOC = 'a4c'; sayAt(api, [DEVX[0x4C], 8.2, 1], '0x4C ไม่ตอบ ดูไฟเลี้ยงก่อน', 'bad'); quiet((async () => { for (let r = 0; r < 4; r++) { rails(api, {r12: 1, r33: 0, r085: 1}); await api.sleep(350); rails(api, {r12: 1, r33: 1, r085: 1}); await api.sleep(350); } })()); });
  }
  if (k === 2) {
    if (i === 0) { bus(api, true); say(api, 'PMBus ใช้สองเส้นแบบเดียวกับ I2C'); }
    if (i === 1) { bus(api, false); LIM = Math.max(LIM, 4); say(api, 'ถาม VRM 0x40: แรงดัน กระแส อุณหภูมิ ธง'); }
    if (i === 2) LIM = Math.max(LIM, 4);
    if (i === 3) { LIM = Math.max(LIM, 4); say(api, `P = ${f3(pm.vout)} × ${f1(pm.iout)} = ${f1(pm.vout * pm.iout)} W`); }
    if (i === 4) { LIM = Math.max(LIM, 4); say(api, 'STATUS_WORD 0x0000 ไม่มีธง fault'); }
    if (i === 5) { LIM = pmLines().length; say(api, 'เริ่มอ่านจาก FAIL ตัวแรก', 'may'); }
    if (i === 6) { LIM = pmLines().length; say(api, 'log ว่างเปล่าไม่ได้แปลว่าผ่าน', 'may'); }
  }
  if (k === 3) {
    const [dx, dy] = at(6.15, .4, 1.4);
    if (i === 0) { FOC = ''; say(api, 'stimulus วัด เทียบเกณฑ์ ตัดสิน บันทึก'); }
    if (i === 1) { FOC = ''; api.chip(dx + 20, dy - 30, 'มิเตอร์วัดที่ TP_P3V3'); }
    if (i === 2) { FOC = 'wait'; say(api, 'wait(0.5) รอให้รางนิ่งก่อนอ่าน'); }
    if (i === 3) { FOC = ''; vMeas = 3.30; cardBand(api); say(api, 'spec 3.15–3.45 หดข้างละ 0.02 ได้ 3.17–3.43 V'); }
    if (i === 4) { FOC = 'b2'; vMeas = 3.44; dmm(api, f3(vMeas)); cardBand(api); const {lo, hi} = lims(); api.log([tm(), 'TB25-0138', 'P3V3_RAIL', f3(vMeas), f2(lo), f2(hi), api.res('FAIL', 'bad')]); api.chip(dx + 20, dy - 30, '3.44 V เกินเกณฑ์ 3.43 จึง FAIL', 'bad'); }
    if (i === 5) { FOC = 'sweep'; say(api, 'เกณฑ์แคบ escape ลด แต่ false fail เพิ่ม'); }
    if (i === 6) { FOC = ''; vMeas = 3.44; cardBand(api); say(api, 'ทุกขั้นต้องมีแถวใน log'); }
  }
}

TDX.add({
  id: 'b1-22',
  title: 'FCT และโปรแกรมทดสอบ',
  sub: 'FCT จ่ายไฟจริงแล้วถามชิปทีละตัว ส่วนโปรแกรมทดสอบเป็นคนตัดสินว่าบอร์ด **ผ่านหรือไม่ผ่าน** ถ้าเข้าใจห้าขั้นย่อยและที่มาของเกณฑ์ ก็จะอ่าน log แล้วรู้ว่าบอร์ดเสียจริงหรือโปรแกรมพลาด',
  cap: 'สถานี FCT: แหล่งจ่ายตั้งโต๊ะ มิเตอร์ เครื่องรันโปรแกรม และบอร์ด ภาพขยายทางขวา ค่าทั้งหมดเป็นตัวอย่าง',
  alt: 'สถานี FCT มีแหล่งจ่ายตั้งโต๊ะ มิเตอร์ และบอร์ดที่มีรางไฟและสาย I2C พร้อมจอแสดงลำดับไฟ ผล i2cdetect ค่า PMBus และโค้ดทดสอบ',
  view: [1040, 600],
  css: `
#scene .x22-lcd{fill:#16301f;stroke:var(--fs);stroke-width:1.2}
#scene .x22-seg{font:600 14.5px var(--mono);fill:#7dffb0!important}
#scene .x22-tiny{font:600 10.5px var(--mono);fill:#2b2f34}
#scene .x22-psu.ft{fill:#eef0f1;stroke:#8d949b}#scene .x22-psu.fl,#scene .x22-psu.fr{fill:#d6dade;stroke:#8d949b}
#scene .x22-fp{fill:#9aa2ab;stroke:#6b737b;stroke-width:1}
#scene .x22-knob{fill:#f4f4f2;stroke:#7d848c;stroke-width:1.2}
#scene .x22-led{fill:#1c0f10}
#scene #x22pv,#scene #x22pa{fill:#ff4b3e!important}
#scene .x22-dmm.ft,#scene .x22-dmm.fl,#scene .x22-dmm.fr{fill:#f2c230;stroke:#9a7410}
#scene .x22-dfp{fill:#2b2f34;stroke:#111}
#scene .x22-dlcd{fill:#c9d3c2}
#scene #x22dv{fill:#15191d!important}
#scene .x22-pc2.ft{fill:#4a4f56;stroke:#1b1e22}#scene .x22-pc2.fl,#scene .x22-pc2.fr{fill:#30343a;stroke:#1b1e22}
#scene .x22-sda.on,#scene .x22-scl.on{stroke-width:4}
#scene .x22-lamp{fill:var(--line);stroke:var(--fs)}#scene .x22-lamp.on{fill:var(--g)}#scene .x22-lamp.cc.on{fill:var(--r)}
#scene .x22-outb{fill:var(--soft);stroke:var(--fs);stroke-width:1.2}#scene .x22-outb.on{fill:var(--y)}
#scene .x22-red.ft,#scene .x22-red.fl,#scene .x22-red.fr{fill:#d23a3a;stroke:#7a1d1d}
#scene .x22-blk.ft,#scene .x22-blk.fl,#scene .x22-blk.fr{fill:#22262b;stroke:#000}
#scene .x22-so.ft,#scene .x22-so.fl,#scene .x22-so.fr{fill:#c9cdd2;stroke:#7d848c}
#scene .x22-pcb.ft{fill:#2f7a4f;stroke:#1f5a3a}#scene .x22-pcb.fl,#scene .x22-pcb.fr{fill:#1f5a3a;stroke:#1f5a3a}
#scene .x22-ic.ft{fill:#2f3439;stroke:#111}#scene .x22-ic.fl,#scene .x22-ic.fr{fill:#1b1f23;stroke:#111}
#scene .x22-con.ft{fill:#e8e8e0;stroke:#555}#scene .x22-con.fl,#scene .x22-con.fr{fill:#cfcfc6;stroke:#555}
#scene .x22-bmc.ft{fill:var(--gsoft);stroke:var(--g)}#scene .x22-bmc.fl,#scene .x22-bmc.fr{fill:var(--g);stroke:var(--g)}
#scene .x22-icl{font:600 11.5px var(--mono);fill:#ffe680}
#scene .x22-lb{font:600 11.5px var(--mono);fill:#f2f6f0;paint-order:stroke;stroke:#0f2a1a;stroke-width:3.5px;stroke-linejoin:round}
#scene .x22-icl.x22-bmcl{fill:#0d4a26}#scene .x22-dseg{font-size:13px}#scene .x22-lcap{font-size:9px}
#scene .x22-rail{fill:none;stroke:#e8c46a;stroke-width:3;opacity:.45;stroke-linejoin:round}
#scene .x22-rail.on{opacity:1}#scene .x22-rail.r12.on{stroke:#ff6b6b}#scene .x22-rail.r33.on{stroke:var(--y)}#scene .x22-rail.r085.on{stroke:#a98bff}
#scene .x22-sda{fill:none;stroke:#7fb0ff;stroke-width:1.6;stroke-dasharray:9 3}#scene .x22-scl{fill:none;stroke:#7fe0a8;stroke-width:1.6;stroke-dasharray:4 4}
#scene .x22-dev.ok .ft{stroke:var(--g)!important;stroke-width:2.5!important}#scene .x22-dev.bad .ft{fill:var(--r)!important}#scene .x22-dev.gone{opacity:.25}
#scene .x22-tp{fill:#d9a441;stroke:#fff}
#scene .x22-cab{fill:none;stroke-width:3;stroke-linejoin:round}#scene .x22-cab.r{stroke:#d23a3a}#scene .x22-cab.b{stroke:#22262b}#scene .x22-cab.thin{stroke-width:2}
#scene .x22-cur{fill:var(--y);stroke:#8a6200}#scene .x22-cur.bad{fill:var(--r);stroke:#7a1d1d}
#scene #x22poll{fill:#7fb0ff;stroke:#fff;stroke-width:1.5}
#scene .x22-pc{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x22-pt{font:600 14px var(--mono);fill:var(--ink2)}
#scene .x22-pl{font:500 13px var(--sans);fill:var(--ink)}#scene .x22-pl.ok{fill:var(--g)}#scene .x22-pl.bad{fill:var(--r)}
#scene .x22-ll{font:600 12.5px var(--mono)}
#scene .x22-ll.r,#scene .x22-wv.r{fill:#d23a3a;stroke:#d23a3a}#scene .x22-ll.y,#scene .x22-wv.y{fill:#b88200;stroke:#d99a00}#scene .x22-ll.v,#scene .x22-wv.v{fill:#6a4fd6;stroke:#6a4fd6}#scene .x22-ll.g,#scene .x22-wv.g{fill:var(--g);stroke:var(--g)}
#scene .x22-wv{fill:none!important;stroke-width:2.4}
#scene .x22-ax{stroke:var(--ink2);stroke-width:1.4}
#scene .x22-mono{font:600 13px var(--mono);fill:var(--ink)}#scene .x22-mono.dim{fill:var(--ink2)}#scene .x22-mono.ok{fill:var(--g)}#scene .x22-mono.bad{fill:var(--r)}#scene .x22-mono.cur{fill:var(--blue);text-decoration:underline}
#scene .x22-ph rect{fill:var(--soft);stroke:var(--line)}#scene .x22-ph text{font:600 11.5px var(--sans)}
#scene .x22-ph.on rect{fill:var(--y);stroke:#8a6200}#scene .x22-ph.done rect{fill:var(--gsoft);stroke:var(--g)}
#scene .x22-cl rect{fill:transparent}#scene .x22-cl.on rect{fill:var(--ysoft)}
#scene .x22-code{font:500 11.5px var(--mono)}
#scene .x22-gb{fill:#fbd9b0}
#scene .x22-spec{stroke:var(--r);stroke-width:2}#scene .x22-lim{stroke:var(--blue);stroke-width:2;stroke-dasharray:3 3}
#scene .x22-dot.ok{fill:var(--g)}#scene .x22-dot.bad{fill:var(--r)}
.x22-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x22-sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.x22-big{font:600 24px/1.25 var(--mono);padding:8px 16px 6px;color:var(--blue)}
.x22-big small{display:block;font:500 13px var(--sans);color:var(--ink2)}
.x22-in{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;padding:12px 16px}
.x22-in label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--ink2)}
.x22-in input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.defs button small{font:500 11.5px var(--mono);opacity:.75;margin-left:4px}
.x22-hot{color:var(--r)}
`,
  steps: [
    {t: 'FCT: รางไฟขึ้นตามลำดับ',
      say: ["FCT ย่อมาจาก functional test คือการเสียบไฟจริงให้บอร์ด แล้วดูว่าชิปทุกตัวทำงานและตอบกลับได้ไหม", "ก่อนกดปุ่ม OUTPUT บนแหล่งจ่าย เราต้องตั้งแรงดันและตั้งเพดานกระแสไว้ก่อน เพราะถ้าบอร์ดลัดวงจร เพดานนี้จะกันไม่ให้ของไหม้", "ดูกราฟทางขวา ราง 12 โวลต์ขึ้นก่อน แล้ว 3.3 โวลต์จึงขึ้น ตามด้วย 0.85 โวลต์ และสุดท้ายสัญญาณ power good ก็ขึ้น", "แต่ละรางรอให้รางก่อนหน้าพร้อมก่อน เพราะถ้าลำดับผิด ชิปบางตัวอาจเสียหายได้", "ต่อมาบอร์ดลัด บอร์ดอยากดึงกระแสถึง 120 แอมป์ แต่เราตั้งเพดานไว้ 3 แอมป์ แหล่งจ่ายจึงขึ้นไฟ C.C. และแรงดันร่วงเหลือแค่ 0.3 โวลต์", "บนกราฟ ราง 3.3 โวลต์ขึ้นแล้วร่วงซ้ำไปมา อาการนี้เรียกว่า hiccup แปลว่ามีอะไรดึงกระแสเกินจนวงจรป้องกันตัดไฟ", "สิ่งที่ต้องจำคือ ถ้าเปิดไฟแล้วขึ้น C.C. ทันทีและแรงดันร่วง ให้สงสัยว่าลัดวงจร และห้ามเพิ่มเพดานกระแสเพื่อดันให้ผ่าน"],
      p: '`FCT` (functional test) จ่ายไฟจริง แล้วดูว่าทุกชิปทำงานและตอบไหม แต่ละรางจะรอสัญญาณ `PG` ของรางก่อน ถ้าลำดับผิดชิปอาจเสียหาย บนโต๊ะ debug **ต้องตั้ง current limit ก่อนเปิดไฟ** ถ้าเปิดแล้วขึ้น `C.C.` ทันทีและแรงดันร่วง ให้สงสัยว่าลัดวงจร',
      kv: [['PG', 'power good ขึ้นเมื่อรางพร้อม'], ['hiccup', 'รางขึ้นแล้วร่วงซ้ำ ๆ เพราะมีอะไรดึงกระแสเกิน วงจรป้องกันจึงตัดไฟแล้วลองใหม่'], ['C.V.', 'แหล่งจ่ายคุมแรงดันไว้ที่ค่าที่ตั้ง'], ['C.C.', 'กระแสชน limit แหล่งจ่ายจึงคุมกระแสแทน แรงดันเลยร่วง']],
      mis: ['**เพิ่ม current limit** เพื่อดันให้บอร์ดผ่าน', 'อ่านเซนเซอร์ **ทันทีหลังเปิดไฟ** ตอนที่ค่ายังไม่นิ่งหรือยังเป็น 0'],
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายตั้งโต๊ะของจริง จอแดงซ้ายคือกระแส ขวาคือแรงดัน ดูไฟเขียวข้างคำว่า C.V. ที่ติดอยู่ ถ้าบอร์ดลัด ไฟดวงซ้ายข้าง C.C. จะติดแทน'}],
      q: {q: 'เปิดไฟแล้วแหล่งจ่ายขึ้น C.C. ทันที และแรงดันร่วงจาก 12 V เหลือไม่ถึง 1 V ควรสงสัยอะไรก่อน', o: ['บอร์ดลัดวงจร', 'มิเตอร์เสีย', 'ตั้ง limit ต่ำไปจึงควรเพิ่ม'], a: 0, w: 'บอร์ดดึงกระแสจนชน limit ทันที แรงดันจึงร่วง อาการนี้ชี้ไปที่การลัดวงจร และห้ามเพิ่ม limit เพื่อดันให้ผ่าน'}},
    {t: 'I2C สองเส้น คุยกับชิป',
      say: ["I2C คือสายสื่อสารแค่สองเส้น เส้นหนึ่งส่งข้อมูล อีกเส้นหนึ่งส่งจังหวะ ชิปหลายตัวบนบอร์ดใช้สายคู่เดียวกันนี้ร่วมกัน", "เพราะใช้สายร่วมกัน ชิปแต่ละตัวจึงมีเลขที่อยู่ของตัวเอง เช่น เซนเซอร์อุณหภูมิอยู่ที่ศูนย์เอ็กซ์สี่แปด", "จุดสีฟ้าที่วิ่งบนสายคือคำเรียกจาก BMC ที่ไล่ถามทีละเลข ส่วนตารางทางขวาจะเติมเลขเมื่อมีชิปตอบ และขึ้นขีดสองขีดเมื่อไม่มีใครตอบ", "ในตัวอย่างนี้ ชิปสี่ตัวควรตอบ แต่ศูนย์เอ็กซ์สี่ซีไม่ตอบ จึงเหลือขีดสองขีดในช่องนั้น", "ก่อนเปลี่ยนชิป ให้เช็กก่อนว่าชิปมีไฟเลี้ยงไหม ค้างอยู่ในรีเซ็ตหรือเปล่า ขาลอยไหม เลขชนกับตัวอื่นไหม หรือ mux ยังไม่เปิดช่อง", "สิ่งที่ต้องจำคือ เลขที่หายไปตัวเดียวไม่ได้แปลว่าชิปเสียเสมอ เพราะสาเหตุที่พบบ่อยคือไฟเลี้ยงของมันยังไม่มา"],
      p: '`I2C` ใช้สายสองเส้น `SDA` เป็นข้อมูล และ `SCL` เป็นจังหวะ ทุกชิปใช้สายคู่เดียวกัน แต่แยกกันด้วย **เลขที่อยู่ 7 บิต** เช่น `0x48` คำสั่ง scan จะไล่เรียกทุกเลข แล้วเราเทียบกับรายชื่อที่ควรมีของรุ่นนั้น',
      kv: [['`--`', 'ไม่มีชิปตอบที่เลขนั้น'], ['ไม่ตอบ ให้สงสัย', 'ไฟเลี้ยง ค้างรีเซ็ต ขาลอย เลขชนกัน หรือ I2C mux ไม่เปิดช่อง'], ['คำสั่ง', '`i2cdetect -y 1`'], ['pull-up', 'สายทั้งสองต่อตัวต้านทานขึ้นไป 3.3 V']],
      mis: ['เลขที่อยู่หายไปตัวเดียว แล้วสรุปว่าชิปเสีย **ทั้งที่ไฟเลี้ยงของมันยังไม่มา**'],
      photos: [{f: 'bmc_chip.jpg', t: 'ชิปสี่เหลี่ยมสีดำที่เขียนว่า ASPEED AST2400 คือ BMC ตัวจริงบนบอร์ดเซิร์ฟเวอร์ ตัวนี้เองที่ไล่เรียกชิปบนสาย I2C'}],
      q: {q: 'scan แล้ว 0x4C ไม่ตอบ แต่ตัวอื่นตอบครบ ควรเช็กอะไรก่อนเปลี่ยนชิป', o: ['ไฟเลี้ยงและรีเซ็ตของชิปตัวนั้น', 'เปลี่ยนชิปทันที', 'ข้าม 0x4C ไป'], a: 0, w: 'ชิปที่ไม่มีไฟเลี้ยงหรือค้างรีเซ็ตจะไม่ตอบ ทั้งที่ตัวชิปไม่ได้เสีย'}},
    {t: 'PMBus ถามชิปจ่ายไฟ',
      say: ["PMBus คือชุดคำสั่งสำหรับคุยกับชิปจ่ายไฟ ใช้สายสองเส้นแบบเดียวกับ I2C", "เราใช้มันถามชิปว่าตอนนี้จ่ายแรงดันเท่าไร กระแสเท่าไร ร้อนกี่องศา และมีธงเตือนอะไรไหม", "ดูจอทางขวา ทุกครั้งที่จุดสีฟ้าวิ่งไปหาชิปจ่ายไฟ ก็จะมีค่าใหม่ขึ้นมาหนึ่งบรรทัด", "ตัวอย่างเช่น แรงดัน 0.851 โวลต์ คูณกระแส 212.4 แอมป์ ได้กำลังประมาณ 181 วัตต์ ซึ่งเป็นตัวเลขสมมติ", "ค่า STATUS_WORD เป็นศูนย์ แปลว่าชิปไม่ได้ตั้งธงเตือนอะไรเลย", "เวลาอ่านผลที่มีหลายบรรทัดตก ให้เริ่มจากบรรทัดที่ตกเป็นตัวแรก เพราะตัวหลัง ๆ มักตกตามกันมา", "และอย่าถือว่าไฟล์ log ที่ว่างเปล่าคือผ่าน เพราะมันอาจแปลว่าโปรแกรมไม่ได้ทดสอบอะไรเลย"],
      p: '`PMBus` คือชุดคำสั่งเรื่องไฟเลี้ยง ใช้สองเส้นแบบเดียวกับ I2C ใช้อ่านแรงดัน กระแส อุณหภูมิ และ **ธง fault** ถ้า `STATUS_WORD` เป็น 0 แปลว่าไม่มีธง fault เวลาอ่านผลให้ **เริ่มจาก fail ตัวแรก** เพราะตัวหลังมักตกตามกันมา',
      kv: [['READ_VOUT', 'แรงดันที่ชิปจ่ายออก'], ['READ_IOUT', 'กระแสที่จ่ายออก'], ['STATUS_WORD', '0 = ไม่มีธง fault'], ['เกณฑ์จริง', 'อยู่ในสเปกของรุ่น ตัวเลขในหน้านี้เป็นค่าสมมติ']],
      mis: ['log ว่างเปล่า แล้วถือว่าผ่านเพราะ **ไม่มีคำว่า error**', 'ไล่แก้ fail ตัวท้าย ๆ ก่อน ทั้งที่มันตกตาม fail ตัวแรก'],
      photos: [{f: 'vrm.jpg', t: 'ใต้ครีบระบายความร้อนสีทองข้างซ็อกเก็ตซีพียูคือชุดจ่ายไฟ VRM มีขดลวดและตัวเก็บประจุกลมเรียงอยู่ ชิปควบคุมของชุดนี้คือตัวที่เราถามผ่าน PMBus'}],
      q: {q: 'ผลมี FAIL สามบรรทัด ควรเริ่มดูบรรทัดไหน', o: ['บรรทัด FAIL แรก', 'บรรทัด FAIL สุดท้าย', 'บรรทัดที่ค่าห่างเกณฑ์มากที่สุด'], a: 0, w: 'fail ตัวแรกมักเป็นต้นเหตุ ตัวหลัง ๆ มักตกตามกันมา'}},
    {t: 'โปรแกรมทดสอบ และเกณฑ์',
      say: ["ไม่ว่าโปรแกรมทดสอบจะเขียนด้วยภาษาอะไร ทุกขั้นทำห้าอย่างเหมือนกัน คือป้อนไฟหรือสัญญาณ วัด เทียบเกณฑ์ ตัดสิน แล้วบันทึก", "ดูโค้ดทางขวา บรรทัดที่ไฮไลต์จะเลื่อนลงไปทีละบรรทัด พร้อมกับแหล่งจ่ายที่เปิดไฟและมิเตอร์ที่วัดจุดทดสอบบนบอร์ด", "บรรทัดรอครึ่งวินาทีมีไว้ให้รางไฟนิ่งก่อน ถ้าอ่านเร็วเกินไป ค่าจะยังต่ำอยู่และบอร์ดดีจะตกโดยไม่จำเป็น", "เกณฑ์ไม่ได้ลอกจากสเปกตรง ๆ สเปกบอกว่า 3.30 บวกลบ 0.15 โวลต์ แต่สถานีวัดคลาดได้ 0.02 โวลต์ เราจึงหดเข้ามาข้างละ 0.02 ได้เกณฑ์ 3.17 ถึง 3.43 โวลต์", "บอร์ดที่สองอ่านได้ 3.44 โวลต์ ซึ่งยังไม่เกินสเปก แต่ค่าจริงอาจเกินได้เพราะเครื่องวัดคลาด โปรแกรมจึงตัดสินว่าตก", "ถ้าเกณฑ์แคบ บอร์ดเสียหลุดถึงลูกค้าน้อยลง แต่บอร์ดดีถูกตีตกมากขึ้น และบอร์ดเสียที่หลุดไปมักแพงกว่ามาก", "สิ่งที่ต้องจำคือ ทุกขั้นต้องมีแถวในไฟล์ log เสมอ เพราะ log คือหลักฐาน และห้ามแก้มันทีหลัง"],
      p: 'ไม่ว่าจะเขียนด้วย Python LabVIEW หรือ TestStand ทุกขั้นทำห้าอย่างเหมือนกัน คือ **stimulus วัด เทียบเกณฑ์ ตัดสิน และบันทึก** เกณฑ์ได้จาก **spec ที่หดเข้ามาข้างละนิด** เรียกว่า `guard band` เพราะสถานีวัดคลาดได้',
      kv: [['spec ตัวอย่าง', '3.30 V ±0.15 V คือ `LSL` 3.15 และ `USL` 3.45'], ['วัดคลาด ±0.02 V', 'เกณฑ์จึงเป็น 3.17 ถึง 3.43 V'], ['false fail', 'บอร์ดดีแต่ไม่ผ่าน ทำให้ไลน์ช้า'], ['escape', 'บอร์ดเสียแต่ผ่าน หลุดถึงลูกค้า มักแพงกว่ามาก']],
      mis: ['มี `return` ก่อนบรรทัด log ทำให้ **ขั้นที่ fail ไม่มีค่าในไฟล์**', 'หน่วยไม่ตรง เครื่องหนึ่งส่ง mV อีกเครื่องส่ง V **แต่ไม่แปลงก่อนเทียบ**', 'ลอกเกณฑ์จากอีกรุ่น หรือ **ขยายเกณฑ์ให้ yield ดีขึ้น** โดยไม่หาสาเหตุ'],
      photos: [{f: 'multimeter_probes.jpg', t: 'ปลายเข็มวัดสีแดงกับสีดำของจริง ปลายโลหะแหลมต้องแตะจุดวัดให้แน่น เหมือนที่มิเตอร์ในภาพวาดแตะจุด TP_P3V3'}],
      q: {q: 'spec 3.30 V ±0.15 V และสถานีวัดคลาดได้ ±0.02 V เกณฑ์ควรเป็นเท่าไร', o: ['3.15 ถึง 3.45 V', '3.17 ถึง 3.43 V', '3.13 ถึง 3.47 V'], a: 1, w: 'หดเข้าข้างละ 0.02 V จาก 3.15 และ 3.45 ได้ 3.17 ถึง 3.43 V'}}
  ],
  draw(api) { I = api.iso(36, 318, 96); return drawScene(api); },
  init(api) { reset(api); },
  before(api, k) {
    calm(api); reset(api); clock = 0;
    vSet = 12; iLim = 3; shorted = false; noLimit = false;
    if (k === 0) { panelRails(api, 0, false); api.cardB('หน้าจอแหล่งจ่าย', 'ค่าตัวอย่าง', api.logTable(['เหตุการณ์', 'V', 'A', 'โหมด'], 'กด PLAY')); }
    if (k === 1) { present = {0x40: true, 0x48: true, 0x4C: false, 0x50: true}; DEV.forEach(([a]) => devState(api, a, present[a] ? '' : 'gone')); panelI2C(api, 0x3f, {}); psuShow(api, true); rails(api, {r12: 1, r33: 1, r085: 1}); api.cardB('ผล scan', 'ตัวอย่าง', api.logTable(['เลข', 'ชิป', 'ผล'], 'กด PLAY')); }
    if (k === 2) { pm = {vout: 0.851, iout: 212.4, temp: 68.0, sw: '0x0000'}; psuShow(api, true); rails(api, {r12: 1, r33: 1, r085: 1}); panelPM(api, []); api.cardB('log ของสถานี', 'ตัวเลขสมมติ', api.logTable(['บรรทัด', 'ผล'], 'กด PLAY')); }
    if (k === 3) { nom = 3.30; tol = 0.15; unc = 0.02; vMeas = 3.30; panelCode(api, -1); dlog(api); }
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // motion runs for the whole time the teacher talks; cue() adds what each sentence names
    await [amb0, amb1, amb2, amb3][k](api);
    await Q; api.chip(null);
  },
  cue,
  lab: {
    name: 'รันโปรแกรมเอง', run: 'รันโปรแกรม',
    photos: [{f: 'bench_psu.jpg', t: 'ก่อนรันทุกครั้งให้ดูจอแรงดันและไฟ C.V. กับ C.C. บนแหล่งจ่าย ถ้าไฟ C.C. ติดทันทีที่เปิด แปลว่าบอร์ดดึงกระแสจนชนเพดาน'}],
    say: ["ในห้องทดลองนี้ เราจะรันโปรแกรม FCT ทั้งชุดกับบอร์ดหนึ่งแผ่น", "เลือกก่อนว่าบอร์ดดี หรือเสียแบบไหน แล้วลองเปิดบั๊กในโปรแกรมทีละอย่าง เช่น ไม่รอให้รางนิ่ง หรือลืมแปลงหน่วยมิลลิโวลต์", "กดปุ่มรันโปรแกรม แล้วดูว่าตาราง log บอกความจริงของบอร์ดหรือเปล่า", "ลองเปิดบั๊ก return ก่อนบรรทัด log กับบอร์ดที่เสีย แล้วสังเกตว่าแถวที่ตกหายไปจากไฟล์"],
    enter: labEnter,
    async go(api) {
      reset(api); api.side(labSide(api));
      const F = BF[bf][1], id = 'TB25-' + String(201 + sn++).padStart(4, '0'), notes = [];
      const [cx, cy] = I.P(2.4, .2, 2.3);
      vSet = 12; iLim = 3; noLimit = false; shorted = F === 'short';
      const row = (name, v, lo, hi, unit, ok, show = true) => {
        if (bugs.ret && !ok) { notes.push(`${name} fail แต่ไม่มีแถวใน log เพราะ return ก่อนบรรทัด log`); return; }
        if (show) api.log([tm(), id, name, typeof v === 'number' ? f3(v) + ' ' + unit : v, lo, hi, api.res(ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad')], ok ? '' : 'bad');
      };
      // 1 P12V: stimulus is the bench supply itself
      panelCode(api, 1, 'P12V'); psuShow(api, true);
      const fl = flow(api, CAB_R, 3, 900, shorted ? 'bad' : ''); fl.catch(() => {}); await fl;
      const o = psuOut(), ok12 = o.v >= 11.4 && o.v <= 12.6;
      row('P12V', o.v, '11.40', '12.60', 'V', ok12);
      if (!ok12) { api.chip(cx + 10, cy - 30, 'C.C. แรงดันร่วง หยุดทดสอบ', 'bad'); notes.push('แหล่งจ่ายขึ้น C.C. ทันทีและแรงดันร่วง สงสัยลัดวงจร ห้ามเพิ่ม current limit เพื่อดันให้ผ่าน'); return api.side(labSide(api, labResult(notes, true))); }
      // 2 P3V3_RAIL with wait, unit and guard band
      const t = bugs.nowait ? 0.02 : 0.5, vf = F === 'hi' ? 3.44 : 3.30;
      await api.tween(900, e => { rails(api, {r12: 1, r33: e * .5 <= t || e > .2, r085: e > .5}); });
      panelCode(api, 2, bugs.nowait ? 'wait(0.02) ยังไม่ทันนิ่ง' : 'wait(0.5)'); await api.sleep(500);
      let v = settle(vf, t); dmm(api, f3(v));
      panelCode(api, 3); const fl2 = flow(api, LEAD, 2, 700); fl2.catch(() => {}); await fl2;
      const {lo, hi} = {lo: 3.17, hi: 3.43}, vCmp = bugs.mv ? v * 1000 : v;
      vMeas = v; panelCode(api, 5);
      const ok33 = vCmp >= lo && vCmp <= hi;
      row('P3V3_RAIL', bugs.mv ? `${f1(vCmp)} (mV)` : v, '3.17', '3.43', 'V', ok33);
      if (bugs.nowait) notes.push(`อ่านหลังเปิดไฟแค่ 0.02 วินาที รางยังขึ้นไม่สุด อ่านได้ ${f3(v)} V (τ = 0.1 วินาที ตัวอย่าง) ควรดูกราฟรางขึ้นบนสโคปแล้วเผื่อเวลา`);
      if (bugs.mv) notes.push(`มิเตอร์ส่งค่าเป็น mV (${f1(vCmp)}) แต่โปรแกรมเทียบกับเกณฑ์หน่วย V โดยไม่แปลง บอร์ดดีจึง fail ทุกแผ่น`);
      if (F === 'hi' && !bugs.mv && !bugs.nowait) notes.push('3.44 V ยังอยู่ใน spec 3.45 แต่เกินเกณฑ์ 3.43 ที่หด guard band ไว้ เพราะสถานีวัดคลาดได้ ±0.02 V ค่าจริงอาจเกิน spec');
      await api.sleep(400);
      // 3-4 I2C
      const found = {}; present = {0x40: true, 0x48: true, 0x4C: F !== 'i2c', 0x50: true};
      await i2cScan(api, found, true);
      row('I2C_0x48', found[0x48] ? 'ตอบ' : 'ไม่ตอบ', '-', '-', '', found[0x48]);
      row('I2C_0x4C', found[0x4C] ? 'ตอบ' : 'ไม่ตอบ', '-', '-', '', found[0x4C]);
      if (F === 'i2c') notes.push('0x4C ไม่ตอบ ก่อนสรุปว่าชิปเสีย ให้เช็กไฟเลี้ยงของมันก่อน');
      // 5 STATUS_WORD
      panelCode(api, 6, 'STATUS_WORD'); row('STATUS_WORD', '0x0000', '0', '0', '', true);
      await api.sleep(300);
      api.side(labSide(api, labResult(notes, false)));
    }
  }
});
function labResult(notes, stopped) {
  const bad = bugs.nowait || bugs.mv || bugs.ret;
  const head = BF[bf][1] === 'none' && !bad ? '<b class="ok">บอร์ดดีและโปรแกรมถูก ทุกขั้นผ่าน และทุกขั้นมีแถวใน log</b>' : stopped ? '<b class="bad">หยุดตั้งแต่ขั้นแรก</b>' : bad ? '<b class="may">ผลใน log อาจไม่ได้บอกความจริงของบอร์ด</b>' : '<b class="bad">บอร์ดมีของเสียจริง</b>';
  return head + (notes.length ? '<ul style="margin:8px 0 0;padding-left:18px">' + notes.map(n => `<li>${String(n).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]))}</li>`).join('') + '</ul>' : '') + (bugs.ret ? '<p style="margin:8px 0 0">datalog คือหลักฐาน ถ้าขั้นที่ fail ไม่มีแถว คนที่อ่าน log ทีหลังจะเข้าใจผิดว่าบอร์ดผ่าน</p>' : '');
}
}
