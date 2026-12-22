/* เครื่องมือทดสอบสวิตช์ · หน้า 12 ไฟกำลังสูงให้ปลอดภัย
   Facts: TestBench/handbook/summary5/p12_hipower.py (NBS Handbook 100 copper wire table, B&K 8600 user + programming manual as cited there).
   Real computation: loop resistance = mΩ/m × length, drop = I × R, heat = I² × R, +16 % when the wire is 40 °C hotter,
   1200 W on a 12 V vs 54 V bus (100 A vs 22.2 A), shunt R0002 vs 1 m of AWG 8, load reading with or without remote sense,
   the B&K 1 V sense limit, P = V × I computed in the script. The DUT's own 12.00 V and the run outcomes are samples (ตัวอย่าง). */
{
const E = TDX.api.esc;
let CT = 0, LIVE = false;
const RATED = 45.8, VDUT = 12.00;
const AWG = {10: 3.277, 8: 2.061, 6: 1.297, 4: 0.815};        // mΩ per m at 20 °C (NBS Handbook 100)
const WIDTH = {clip: 2.2, 10: 5, 8: 6.5, 6: 8, 4: 9.5};
/* ---------- state ---------- */
const S = {awg: 8, len: 2, hot: false, i: 0, sense: 'dut', inp: false, scene: 'base', line: -1, out: ''};
const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2), f3 = v => (+v).toFixed(3);
const rLoop = (s = S) => s.awg === 'clip' ? NaN : AWG[s.awg] * s.len * (s.hot ? 1.16 : 1) / 1000;   // Ω
const drop = (i = S.i, s = S) => i * rLoop(s);
const heat = (i = S.i, s = S) => i * i * rLoop(s);
const reading = (i = S.i, s = S) => s.sense === 'dut' ? VDUT : s.sense === 'rev' ? NaN : VDUT - drop(i, s);   // NaN for clip leads: the page gives no resistance for them
const fv = v => isNaN(v) ? '-' : f3(v);
const awgName = a => a === 'clip' ? 'สายปากคีบเส้นเล็ก' : 'AWG ' + a;

/* ---------- scene ---------- */
let I, FP, LP;
const K = 44, X0 = 3, FY = 1.0, W = 6.5, H = 3.4, D0 = -2.4;
const PATH = {};
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 26) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
const hl = (api, id) => api.qa('.x412-hl').forEach(e => e.classList.toggle('on', !!id && (Array.isArray(id) ? id.includes(e.id) : e.id === id)));
const talking = () => !!document.querySelector('#teach li.now');
const hideDots = api => api.qa('.x412-dot').forEach(d => d.style.opacity = 0);
const SLOTS = 9;
const CODE = ["load.write('*RST')", "load.write('REM:SENS 1')", "load.write('CURR:PROT 50')", "load.write('CURR:PROT:DEL 1')", "load.write('CURR:PROT:STAT ON')", "load.write('CURR 0')",
  'try:', "    load.write('INP 1')", '    for a in (4.58, 9.16, 22.9, 45.8):', "        load.write(f'CURR {a}')", '        time.sleep(2)', "        v = load.query('MEAS:VOLT?')",
  "        i = load.query('MEAS:CURR?')", "    print(load.query('SYST:ERR?'))", 'finally:', "    load.write('INP 0')"];

function panel(api) {
  const rd = reading(), on = S.inp;
  api.q('#x412-lv').textContent = S.sense === 'rev' && on ? 'REV' : (on ? (isNaN(rd) ? '--.--' : f2(rd)) : f2(VDUT)) + ' V';
  api.q('#x412-li').textContent = f2(on ? S.i : 0) + ' A';
  api.q('#x412-lm').textContent = (S.sense === 'dut' || S.sense === 'rev' ? 'REM SENSE' : 'LOCAL') + (on ? ' ON' : ' OFF');
  api.q('#x412-lamp').classList.toggle('on', on);
  ['#x412-wr', '#x412-wb'].forEach(id => api.q(id).style.strokeWidth = WIDTH[S.awg]);
  // heat: glow and waves grow with I²R (clip leads: shown hot from 20 A because the page says they melt at tens of A)
  const hw = S.awg === 'clip' ? (S.i >= 20 ? 1 : S.i / 20 * .4) : Math.min(1, heat() / 40);
  api.qa('.x412-glow').forEach(g => { g.style.opacity = on ? (hw * .75).toFixed(2) : 0; g.style.strokeWidth = WIDTH[S.awg] + 7; });
  api.q('#x412-heat').style.opacity = on ? Math.max(0, hw).toFixed(2) : 0;
  // sense leads
  ['dut', 'load', 'rev'].forEach(k => api.q('#x412-s-' + k).style.opacity = S.sense === k ? 1 : 0);
  api.q('#x412-dropt').style.opacity = on && S.i > 0 ? 1 : 0;
  api.q('#x412-dropt').textContent = S.awg === 'clip' ? 'สายเส้นเล็ก' : `ตก ${f2(drop())} V  ร้อน ${f1(heat())} W`;
  // laptop code
  const off = Math.max(0, Math.min(CODE.length - SLOTS, S.line - 4));
  api.qa('.x412-ln').forEach((l, j) => { l.textContent = CODE[off + j].replace(/^( +)/, m => '\u00a0'.repeat(m.length / 2)); l.classList.toggle('now', off + j === S.line); });
  const bar = api.q('#x412-hlbar'); bar.style.opacity = S.line < 0 ? 0 : 1; bar.setAttribute('y', (.45 + Math.max(0, S.line - off) * .25 - .18).toFixed(3));
  api.q('#x412-out').textContent = S.out;
}
function lap(api, glow) {
  const ds = api.qa('.x412-dot'), fan = api.q('#x412-fan'), waves = api.qa('.x412-wv'), on = S.inp && S.i > 0;
  ds.forEach(d => d.style.opacity = on ? 1 : 0);
  return api.tween(900, (e, k) => {
    if (on) ds.forEach((d, j) => api.at(d, ptAt(PATH.loop, (k + j / ds.length) % 1)));
    waves.forEach((w, j) => w.setAttribute('transform', `translate(0 ${(-((k * 14 + j * 5) % 14)).toFixed(1)})`));
    fan.setAttribute('transform', `translate(1.7 1.7) rotate(${((performance.now() / 6) % 360).toFixed(1)})`);
    api.q('#x412-cur').style.opacity = (performance.now() / 500 | 0) % 2 ? 1 : 0;
    glow?.(e, k);
  });
}
async function arc(api, where, ms = 1400) {
  const g = api.q('#x412-arc'); const [x, y] = where; g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); g.style.opacity = 1;
  const ls = g.querySelectorAll('line');
  await api.tween(ms, (e, k) => { ls.forEach((l, j) => { const a = Math.random() * 6.28, r = 6 + Math.random() * 16; l.setAttribute('x2', (Math.cos(a) * r).toFixed(1)); l.setAttribute('y2', (Math.sin(a) * r).toFixed(1)); }); g.style.opacity = Math.random() < .8 ? 1 : .3; });
  g.style.opacity = 0;
}
const KT = {};
async function turn(api, obj, key, to, ms = 900, after) { const from = obj[key], id = KT[key] = (KT[key] || 0) + 1; await api.tween(ms, e => { if (KT[key] === id) { obj[key] = from + (to - from) * e; panel(api); after?.(); } }); if (KT[key] === id) { obj[key] = to; panel(api); after?.(); } }
async function wrench(api, on) { const g = api.q('#x412-wrench'); g.style.opacity = 1; const [fx, fy] = on ? [0, 0] : [-70, 60]; const from = g.dataset.p ? JSON.parse(g.dataset.p) : [-70, 60]; await api.tween(900, e => g.setAttribute('transform', `translate(${(from[0] + (fx - from[0]) * e).toFixed(1)} ${(from[1] + (fy - from[1]) * e).toFixed(1)})`)); g.dataset.p = JSON.stringify([fx, fy]); if (!on) g.style.opacity = 0; }
function wrenchAt(api, on) { const g = api.q('#x412-wrench'), p = on ? [0, 0] : [-70, 60]; g.setAttribute('transform', `translate(${p[0]} ${p[1]})`); g.dataset.p = JSON.stringify(p); g.style.opacity = on ? 1 : 0; }

/* ---------- cards ---------- */
const sl = (id, lab, min, max, step, val, show) => `<label class="x412-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
function card0(api) {
  api.cardA('อันตรายสองแบบในสถานีไฟกำลังสูง', 'กดเพื่อดูในภาพ', `<div class="x412-two"><div class="x412-hz ac"><h4>ด้าน AC 230 V</h4><p>จุดที่ <b>ไฟดูด</b> มือใหม่ไม่เปิดฝา และไม่เอาโพรบไปแตะ</p></div>
    <div class="x412-hz dc"><h4>ด้าน DC 12 V หรือ 54 V</h4><p>แรงดันต่ำ แต่กระแสหลายสิบถึงร้อยแอมป์ ทำให้ <b>ร้อนจนไหม้และอาร์ก</b></p></div></div>
    <div class="defs" style="padding:10px 16px 0">${btns([['unplug', 'ถอดสายตอน INP เปิด'], ['tool', 'วางประแจพาดบัส'], ['ac', 'แตะด้าน AC']], '', 'hz')}</div>
    <p class="defnote" id="x412-hzn">เลือกเหตุการณ์ด้านบน แล้วดูว่าในภาพเกิดอะไรขึ้น</p>`);
  const say = {unplug: 'ถอดสายโหลดตอน INP ยังเปิด กระแสยังไหลอยู่ จึงเกิดอาร์กที่ขั้ว และขั้วต่อไหม้ ต้องสั่ง INP 0 ก่อนถอดทุกครั้ง', tool: 'ประแจโลหะที่พาดระหว่างขั้วบวกและขั้วลบคือการลัดวงจร กระแสสูงไหลผ่านประแจจนเกิดประกายและร้อนจัด แหวนและนาฬิกาก็เป็นแบบเดียวกัน', ac: 'ด้าน AC 230 V คือจุดที่ไฟดูด มือใหม่ไม่เปิดฝาและไม่วัดเอง ตัวเก็บประจุด้าน AC ยังมีไฟค้างได้แม้ถอดปลั๊กแล้ว'};
  api.A.onclick = e => {
    const b = e.target.closest('[data-hz]'); if (!b) return; const k = b.dataset.hz;
    api.qa('#aB [data-hz]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); api.q('#x412-hzn').textContent = say[k];
    CT++; const tok = CT;
    (async () => {
      if (k === 'unplug') { S.inp = true; S.i = RATED; panel(api); hl(api, 'x412-hpost'); await arc(api, FP(5.3, 2.88)); }
      if (k === 'tool') { hl(api, 'x412-hbus'); wrenchAt(api, false); await wrench(api, true); await arc(api, PATH.mid); if (tok === CT) await wrench(api, false); }
      if (k === 'ac') { hl(api, 'x412-hac'); }
    })().catch(() => {});
  };
}
function B0(api) {
  api.cardB('นิสัยมืออาชีพก่อนต่อสาย', 'จากคู่มือ B&K และหน้างาน', `<ul class="x412-ul"><li><b>ปิดโหลดก่อนต่อสาย</b> และขันขั้วให้แน่น เพราะขั้วหลวมคือจุดร้อน</li><li>ตั้ง <code>CURR:PROT</code> ก่อน <code>INP 1</code> เสมอ</li>
    <li>ถอดแหวน นาฬิกา และเครื่องประดับโลหะ ไม่วางเครื่องมือโลหะพาดบัส</li><li>ใครอนุญาตให้ต่อไฟได้ ให้ <b>ถามพี่ที่หน้างาน</b></li></ul>`);
}
function card1(api) {
  const rows = [10, 8, 6, 4].map(a => { const s = {...S, awg: a}, r = rLoop(s); return `<tr class="${a === S.awg ? 'sel' : ''}"><td>AWG ${a}</td><td>${f3(AWG[a])}</td><td>${f2(r * 1000)} mΩ</td><td>${f2(S.i * r)} V</td><td>${f1(S.i * S.i * r)} W</td></tr>`; }).join('');
  api.cardA('สายเส้นเล็ก แรงดันตกและร้อน', 'NBS Handbook 100 ที่ 20 °C', `${sl('x412-ci', 'กระแส', 0, 100, 1, Math.round(S.i), Math.round(S.i) + ' A')}${sl('x412-cl', 'ไปกลับ', 1, 4, .5, S.len, f1(S.len) + ' m')}
    <div class="mes x412-tb" style="padding-top:4px"><table><thead><tr><th>สาย</th><th>mΩ/m</th><th>ไปกลับ</th><th>ตก</th><th>ร้อน I²R</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="defs" style="padding:8px 16px 0">${btns([[10, 'AWG 10'], [8, 'AWG 8'], [6, 'AWG 6'], [4, 'AWG 4']], S.awg, 'aw')}<label class="x412-ck"><input type="checkbox" id="x412-hot" ${S.hot ? 'checked' : ''}> สายร้อนขึ้น 40 °C (+16%)</label></div>
    <p class="defnote">AWG เลขน้อยคือสายเส้นใหญ่ ความต้านทานต่ำกว่า คู่มือ B&K ให้เลือกขนาดสายให้ทน <b>กระแสลัดวงจรสูงสุด</b> ของแหล่งจ่ายได้โดยไม่ร้อนเกิน</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x412-ci') S.i = +e.target.value; else if (id === 'x412-cl') S.len = +e.target.value; else if (id === 'x412-hot') S.hot = e.target.checked; else return; S.inp = S.i > 0; panel(api); B1(api); card1(api); document.getElementById(id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-aw]'); if (!b) return; S.awg = +b.dataset.aw; panel(api); B1(api); card1(api); };
}
function B1(api) {
  const r = AWG[8] * 2 / 1000, i12 = 1200 / 12, i54 = 1200 / 54, h12 = i12 * i12 * r, h54 = i54 * i54 * r;
  api.cardB('ทำไมแร็ก AI ใช้บัส 54 V', '1200 W ผ่านสาย AWG 8 ยาวไปกลับ 2 m', `<div class="x412-ro"><div>บัส 12 V</div><div>1200 ÷ 12 = <b>${f1(i12)} A</b> ร้อน ${f1(i12)}² × ${f2(r * 1000)} mΩ = <b>${f1(h12)} W</b></div>
    <div>บัส 54 V</div><div>1200 ÷ 54 = <b>${f1(i54)} A</b> ร้อน ${f1(i54)}² × ${f2(r * 1000)} mΩ = <b>${f1(h54)} W</b></div>
    <div>เทียบกัน</div><div>กระแสลด ${f1(i12 / i54)} เท่า ความร้อนลดราว ${Math.round(h12 / h54)} เท่า</div>
    <div>shunt R0002</div><div>0.0002 Ω หรือ 0.2 mΩ ส่วนสาย AWG 8 ยาว 1 m มี ${f3(AWG[8])} mΩ มากกว่าราว ${Math.round(AWG[8] / .2)} เท่า</div></div>`);
}
function card2(api) {
  const d = drop(), rd = reading();
  const res = S.sense === 'rev' ? api.res('โหลดเตือน reverse voltage', 'bad') : S.sense === 'dut' ? (d > 1 ? api.res('แรงดันตกเกิน 1 V ที่ชดเชยได้', 'bad') : api.res('อ่านได้เท่าที่ขั้ว DUT', 'ok')) : api.res(`ต่ำกว่าจริง ${f2(d)} V`, 'bad');
  api.cardA('remote sense: วัดแรงดันที่ขั้ว DUT', 'DUT จ่าย 12.00 V เป็นตัวอย่าง', `<div class="defs" style="padding:10px 16px 0">${btns([['none', 'ไม่ต่อ sense'], ['load', 'sense ที่ขั้วโหลด'], ['dut', 'sense ที่ขั้ว DUT'], ['rev', 'sense กลับขั้ว']], S.sense, 'sn')}</div>
    ${sl('x412-si', 'กระแส', 0, 100, 1, Math.round(S.i), Math.round(S.i) + ' A')}${sl('x412-sl', 'ไปกลับ', 1, 4, .5, S.len, f1(S.len) + ' m')}
    <div class="x412-ro"><div>ที่ขั้ว DUT</div><div>${f2(VDUT)} V</div><div>แรงดันตกในสาย AWG ${S.awg}</div><div>${Math.round(S.i)} × ${f2(rLoop() * 1000)} mΩ = <b>${f2(d)} V</b></div>
    <div>โหลดอ่านได้</div><div><b>${S.sense === 'rev' ? 'อ่านไม่ได้' : f2(rd) + ' V'}</b> ${res}</div></div>
    <pre class="x412-pre">load.write('REM:SENS ${S.sense === 'dut' || S.sense === 'rev' ? 1 : 0}')</pre>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x412-si') S.i = +e.target.value; else if (id === 'x412-sl') S.len = +e.target.value; else return; S.inp = S.i > 0; panel(api); B2(api); card2(api); document.getElementById(id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-sn]'); if (!b) return; S.sense = b.dataset.sn; panel(api); B2(api); card2(api); };
}
function B2(api) {
  api.cardB('กฎของ sense ใน B&K 8600', 'จากคู่มือ', `<ul class="x412-ul"><li>ต่อสาย sense คู่เล็กจากขั้ว <b>SENSE</b> ไปที่ขั้ว DUT แล้วสั่ง <code>REM:SENS 1</code></li><li>สาย sense แทบไม่มีกระแส จึงไม่มีแรงดันตก</li>
    <li>ชดเชยแรงดันตกในสายได้ <b>ไม่เกิน 1 V</b> และ Sense+ ต้องมีศักย์สูงกว่า Sense−</li><li>ต่อกลับขั้ว โหลดจะเตือน reverse voltage</li></ul>`);
}
const RUN = {prot: true, ramp: true, fin: true, crash: false};
function card3(api) {
  const ck = (k, t) => `<label class="x412-ck"><input type="checkbox" data-rk="${k}" ${RUN[k] ? 'checked' : ''}> ${t}</label>`;
  api.cardA('ลำดับที่ปลอดภัย และสคริปต์ PyVISA', 'คำสั่งจากคู่มือ B&K 8600', `<ol class="x412-ord"><li>ต่อสาย <span>โหลดปิด</span></li><li>ตั้งค่า <span>ขีดกันก่อน</span></li><li>INP 1 <span>เริ่มดึง</span></li><li>วัด <span>รอนิ่ง</span></li><li>INP 0 <span>ใน finally</span></li><li>ถอดสาย <span>ไม่มีกระแส</span></li></ol>
    <div class="x412-cks">${ck('prot', 'ตั้ง CURR:PROT ก่อน INP 1')}${ck('ramp', 'เริ่มจากกระแสต่ำแล้วไล่ขึ้น')}${ck('fin', 'INP 0 อยู่ใน finally')}${ck('crash', 'จำลองโปรแกรมพังที่ 22.9 A')}</div>
    <div class="defs" style="padding:4px 16px 12px"><button id="x412-run">รันสคริปต์บนแล็ปท็อป</button></div>
    <p class="defnote">คู่มือนี้ไม่มี <code>MEAS:POW?</code> สคริปต์จึงคูณ V × I เอง และโหลดรุ่นที่ใช้ต้องรับ 45.8 A กับกำลังเต็มของ PSU ได้</p>`);
  api.A.oninput = e => { const k = e.target.dataset.rk; if (k) RUN[k] = e.target.checked; };
  api.A.onclick = e => { if (e.target.closest('#x412-run')) { CT++; runScript(api, RUN, CT).catch(() => {}); } };
}
function B3(api) { api.cardB('ผลที่สคริปต์พิมพ์ออกมา', 'P = V × I คิดเอง', api.logTable(['ตั้ง A', 'V', 'I', 'P'], 'ยังไม่ได้รัน')); }
// run the script on the laptop: highlights each line, ramps the load, logs V I P. Returns {crashed, left}
async function runScript(api, o, tok, opts = {}) {
  const live = () => tok === CT || opts.lab;
  const sl = opts.slow || 380, go = async n => { if (!live()) throw 'stop'; S.line = n; panel(api); await api.sleep(sl); };
  if (!opts.lab) B3(api);
  S.inp = false; S.i = 0; S.out = ''; panel(api);
  for (let n = 0; n <= 5; n++) { if (n >= 2 && n <= 4 && !o.prot) continue; await go(n); }
  if (!o.ramp) { S.out = "CURR 45.8 ก่อน INP 1"; S.i = RATED; panel(api); }
  await go(6); await go(7); S.inp = true; panel(api);
  let crashed = false;
  try {
    for (const a of (o.ramp ? [4.58, 9.16, 22.9, 45.8] : [45.8])) {
      await go(8); await go(9);
      if (!live()) return;
      await turn(api, S, 'i', a, 700);
      await go(10);
      if (o.crash && a >= 22.9) { crashed = true; S.out = 'Traceback: โปรแกรมพัง'; panel(api); throw new Error('crash'); }
      if (opts.melt && a >= 22.9) { crashed = true; S.out = 'สายปากคีบร้อนจนฉนวนละลาย'; panel(api); throw new Error('melt'); }
      await go(11); await go(12);
      const v = reading(a, S), p = v * a;
      S.out = isNaN(v) ? `${f2(a)} A` : `${f2(a)} A  ${f3(v)} V  ${f1(p)} W`; panel(api);
      (opts.log || api.log)([f2(a), fv(v), f2(a), isNaN(p) ? '-' : f1(p)], a, v);
    }
    await go(13); S.out = "SYST:ERR? → 0,'No Error'"; panel(api);
  } catch (e) {
    if (e === 'stop') throw e;
  } finally {
    if (live() && o.fin) { await go(14); await go(15); S.inp = false; S.i = 0; panel(api); }
  }
  if (!live()) return;
  if (crashed && !o.fin) { S.out = 'โปรแกรมหยุด แต่โหลดยังดึงไฟค้าง'; panel(api); }
  else if (crashed) { S.out = 'โปรแกรมพัง แต่ finally สั่ง INP 0 แล้ว'; panel(api); }
  return {crashed, left: crashed && !o.fin};
}

/* ---------- lab ---------- */
const LAB = {awg: 'clip', len: 2, sense: 'load', prot: false, ramp: false, fin: false, ring: false, tight: false, ran: false, flags: [], rows: [], res: null};
function labCard(api) {
  const ck = (k, t) => `<label class="x412-ck"><input type="checkbox" data-lk="${k}" ${LAB[k] ? 'checked' : ''}> ${t}</label>`;
  api.cardA('ใบงาน: ต่อ PSU 45.8 A เข้า e-load', 'ไล่ 10 20 50 100%', `<div class="x412-g"><span>สายโหลด</span><div class="defs">${btns([['clip', 'ปากคีบเส้นเล็ก'], [10, 'AWG 10'], [8, 'AWG 8'], [6, 'AWG 6'], [4, 'AWG 4']], LAB.awg, 'la')}</div></div>
    ${sl('x412-ll', 'ไปกลับ', 1, 4, .5, LAB.len, f1(LAB.len) + ' m')}
    <div class="x412-g"><span>sense</span><div class="defs">${btns([['none', 'ไม่ต่อ'], ['load', 'ที่ขั้วโหลด'], ['dut', 'ที่ขั้ว DUT'], ['rev', 'กลับขั้ว']], LAB.sense, 'ls')}</div></div>
    <div class="x412-cks">${ck('ring', 'ถอดแหวนและนาฬิกาแล้ว')}${ck('tight', 'ขันขั้วสายแน่นแล้ว')}${ck('prot', 'ตั้ง CURR:PROT ก่อน INP 1')}${ck('ramp', 'เริ่มจากกระแสต่ำแล้วไล่ขึ้น')}${ck('fin', 'INP 0 อยู่ใน finally')}</div>
    <p class="defnote">ตั้งให้ครบแล้วกด <b>ต่อไฟและรัน</b> ด้านล่าง ผลแรงดันและความร้อนในสายคำนวณจากสายที่เลือก ส่วน DUT จ่าย 12.00 V เป็นตัวอย่าง</p>`);
  const sync = () => { Object.assign(S, {awg: LAB.awg === 'clip' ? 'clip' : +LAB.awg, len: LAB.len, sense: LAB.sense}); panel(api); };
  api.A.oninput = e => { if (LIVE) return; const k = e.target.dataset.lk; if (k) LAB[k] = e.target.checked; else if (e.target.id === 'x412-ll') { LAB.len = +e.target.value; sync(); labCard(api); document.getElementById('x412-ll')?.focus(); } };
  api.A.onclick = e => { if (LIVE) return; const a = e.target.closest('[data-la]'), s = e.target.closest('[data-ls]'); if (a) LAB.awg = a.dataset.la === 'clip' ? 'clip' : +a.dataset.la; else if (s) LAB.sense = s.dataset.ls; else return; sync(); labCard(api); };
}
function labSide(api) {
  if (!LAB.ran) return `<div class="blk stepc"><h3><i>?</i>ต่อไฟกำลังสูงให้ปลอดภัย</h3><p>เลือกสายที่ทนกระแสได้ ต่อ sense ให้ถูกที่ ตั้งขีดกันก่อน เริ่มจากกระแสต่ำ และให้ <b>INP 0</b> อยู่ใน finally</p></div>`;
  if (LIVE) return '<div class="blk stepc"><h3><i>…</i>กำลังรันสคริปต์</h3><p>ดูบรรทัดที่ทำงานบนแล็ปท็อป และค่าบนจอโหลด</p></div>';
  const ok = !LAB.flags.length;
  const rows = LAB.rows.length ? `<div class="blk"><div class="mes"><table><thead><tr><th>A</th><th>V อ่าน</th><th>ตกในสาย</th><th>ร้อน</th></tr></thead><tbody>${LAB.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div></div>` : '';
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ต่อและรันได้ปลอดภัย ค่าที่อ่านถูกต้อง' : 'ยังมีจุดที่ไม่ปลอดภัยหรืออ่านค่าผิด'}</h3><p>${E(LAB.res || '')}</p></div>${rows}
    ${LAB.flags.length ? `<div class="blk miss"><h4>สิ่งที่พลาดในรอบนี้</h4><ul>${LAB.flags.map(f => `<li>${E(f)}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p class="sample">แก้ค่าในใบงานแล้วกด <b>ต่อไฟและรัน</b> อีกครั้งได้</p></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-12',
  title: 'ไฟกำลังสูงให้ปลอดภัย',
  sub: 'กระแสร้อยแอมป์ **ไม่ต้องดูดก็อันตราย** บทนี้คือการเลือกสาย ต่อ sense และสั่งโหลดเป็นลำดับ ซึ่งทำให้ปลอดภัยและวัดได้แม่นขึ้นด้วย',
  cap: 'PSU เครื่องมือ และแรงดัน 12.00 V ของ DUT ในภาพเป็นตัวอย่าง ค่าความต้านทานสายมาจาก NBS Handbook 100 และคำสั่งจากคู่มือ B&K 8600',
  alt: 'PSU ต่อสายไฟ AC ทางซ้าย สายโหลดสีแดงและดำต่อเข้า e-load พร้อมสาย sense เส้นเล็ก และแล็ปท็อปแสดงสคริปต์ PyVISA ที่สั่งโหลด',
  view: [1040, 580],
  css: `
#scene .x412-face *{vector-effect:non-scaling-stroke}
#scene .x412-case.ft{fill:#4a5157}#scene .x412-case.fl{fill:#3a4045}#scene .x412-case.fr{fill:#2c3135}#scene .x412-case{stroke:#1b1f22}
#scene .x412-pnl{fill:#3a4045;stroke:#1b1f22}#scene text.x412-brand{font:700 11px var(--mono);fill:#d9dee2}
#scene .x412-bez{fill:#1f2427;stroke:#111}#scene .x412-lcd{fill:#d7f0e3;stroke:#9cc9b5}
#scene text.x412-seg{font:700 24px var(--mono);fill:#1b3a2c}#scene text.x412-sm{font:600 10.5px var(--mono);fill:#1b3a2c}
#scene .x412-key{fill:#2a2f33;stroke:#111}#scene .x412-key.on{fill:#ffe680}#scene text.x412-kt{font:700 12px var(--mono);fill:#cfd6db}
#scene .x412-pad{fill:#5b636a;stroke:#222}#scene .x412-knob{fill:#c9ccd1;stroke:#555}
#scene .x412-slit{stroke:#16191b;stroke-width:3;stroke-linecap:round}
#scene .x412-inb{fill:#e8e2c9;stroke:#222}#scene text.x412-dk{font:700 11px var(--mono);fill:#1f2328}
#scene .x412-lamp{fill:#4a3a1a;stroke:#111}#scene .x412-lamp.on{fill:#ffd23a}#scene text.x412-lb{font:600 10.5px var(--mono);fill:#d9dee2}
#scene .x412-pr{fill:#d23a3a;stroke:#5a1010}#scene .x412-pb{fill:#202020;stroke:#000}#scene .x412-nut{fill:#c9a23a;stroke:#6a5210}
#scene .x412-st{fill:#9aa2a9;stroke:#222}
#scene .x412-psu.ft{fill:#d5d8dc}#scene .x412-psu.fl{fill:#b4b8bd}#scene .x412-psu.fr{fill:#9ca1a7}#scene .x412-psu{stroke:#5d6166}
#scene .x412-label{fill:#fbfbf8;stroke:#888}#scene text.x412-lt{font:700 10.5px var(--mono);fill:#222}
#scene .x412-pcb{fill:#1f6b3a;stroke:#0f3d20}
#scene .x412-wire{fill:none;stroke-linecap:round;stroke-linejoin:round;transition:stroke-width .3s}
#scene #x412-wr{stroke:#c42f2f}#scene #x412-wb{stroke:#1d1d1d}
#scene .x412-glow{fill:none;stroke:#ff8a2a;stroke-linecap:round;opacity:0}
#scene .x412-sns{fill:none;stroke-width:2;stroke-linecap:round}#scene .x412-sns.p{stroke:#e0484a}#scene .x412-sns.n{stroke:#555}
#scene .x412-acw{fill:none;stroke:#1d1d1d;stroke-width:6;stroke-linecap:round}
#scene .x412-zone{fill:none;stroke:var(--r);stroke-width:2;stroke-dasharray:7 5}
#scene .x412-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .x412-fanr{fill:#1b1f22;stroke:#000}#scene .x412-blade{fill:#59616a}
#scene .x412-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x412-hl.on{opacity:1}
#scene .x412-wv{fill:none;stroke:#e2702a;stroke-width:2;stroke-linecap:round}
#scene #x412-heat{opacity:0}
#scene #x412-arc{opacity:0}#scene #x412-arc line{stroke:#fff3a0;stroke-width:2.4;stroke-linecap:round}#scene #x412-arc circle{fill:#fff7c8;stroke:#ffd23a;stroke-width:2}
#scene .x412-wrn{fill:#9aa2a9;stroke:#4a5157;stroke-width:1.5}
#scene .x412-lap.ft{fill:#c9ccd1}#scene .x412-lap.fl{fill:#b8bbc1}#scene .x412-lap.fr{fill:#a3a7ad}#scene .x412-lap{stroke:#5d6166}
#scene .x412-scr{fill:#1d2328;stroke:#111}
#scene text.x412-code{font:500 10px var(--mono);fill:#cfd6db}#scene text.x412-code.now{fill:#ffe680}
#scene #x412-hlbar{fill:#3a4a5a}
#scene text.x412-out{font:600 9.5px var(--mono);fill:#9fe3b5}
#scene #x412-cur{fill:#cfd6db}
#scene .x412-key2{fill:#9ca1a7;stroke:#777}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x412-tag{font:600 12.5px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x412-tag.r{fill:var(--r)}
.x412-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x412-ro div{padding:6px 0;border-bottom:1px dashed var(--line2)}
.x412-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x412-sl{display:grid;grid-template-columns:70px 1fr 70px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x412-sl input{accent-color:var(--blue);width:100%}.x412-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x412-pre{margin:4px 16px 14px;padding:8px 12px;background:#20262b;color:#9fe3b5;font:500 12.5px/1.5 var(--mono);white-space:pre-wrap}
.x412-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 16px 0}
.x412-hz{border:1px solid var(--line);padding:10px 12px}.x412-hz h4{margin:0 0 4px;font-size:14.5px}.x412-hz p{margin:0;font-size:13.5px;line-height:1.55}
.x412-hz.ac{border-color:var(--r);background:var(--rsoft)}.x412-hz.dc{border-color:var(--y);background:var(--ysoft)}
.x412-ul{margin:0;padding:10px 16px 12px 34px;font-size:14px;line-height:1.6}.x412-ul li{padding:3px 0}
.x412-tb td:first-child{white-space:nowrap}.x412-tb tr.sel td{background:var(--ysoft);font-weight:600}
.x412-ck{display:flex;align-items:center;gap:8px;font-size:13.5px;padding:4px 0}.x412-ck input{accent-color:var(--blue);width:16px;height:16px}
.x412-cks{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;padding:6px 16px}
.x412-ord{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0;padding:12px 16px 4px 16px;list-style:none;counter-reset:o}
.x412-ord li{counter-increment:o;border:1px solid var(--line);padding:6px 8px;font:600 13px var(--mono)}.x412-ord li::before{content:counter(o) ". ";color:var(--blue)}
.x412-ord li span{display:block;font:500 12px var(--sans);color:var(--ink2)}
.x412-g{display:grid;grid-template-columns:70px 1fr;align-items:center;padding:2px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x412-g .defs{padding:6px 16px 6px 0}
`,
  steps: [
    {t: 'อันตรายสองแบบ: AC ดูด DC ไหม้',
      p: 'สถานีทดสอบ PSU มีอันตรายสองแบบ **ด้าน AC 230 V** คือจุดที่ไฟดูด มือใหม่ไม่เปิดฝาและไม่เอาโพรบไปแตะ ส่วน **ด้าน DC 12 V หรือ 54 V** แรงดันต่ำ แต่กระแสหลายสิบถึงร้อยแอมป์ทำให้สาย ขั้วต่อ แหวน หรือนาฬิกา **ร้อนจนไหม้** และเกิด **อาร์ก** ตอนต่อหรือถอดขณะมีกระแส',
      say: ['สถานีที่ทดสอบ PSU มีอันตรายอยู่สองแบบ ซึ่งต่างกันมาก เราต้องรู้ว่าแต่ละด้านอันตรายอย่างไร',
        'แบบแรกคือด้าน AC 230 โวลต์ ดูที่สายไฟทางซ้ายที่อยู่ในกรอบเส้นประสีแดง ด้านนี้คือจุดที่ไฟดูดได้',
        'มือใหม่จึงไม่เปิดฝา PSU และไม่เอาโพรบไปแตะด้าน AC เพราะตัวเก็บประจุด้าน AC ยังมีไฟค้างได้แม้ถอดปลั๊กแล้ว',
        'แบบที่สองคือด้าน DC 12 โวลต์หรือ 54 โวลต์ แรงดันต่ำจนแทบไม่ดูด แต่กระแสสูงหลายสิบถึงร้อยแอมป์',
        'ดูที่ขั้วของ e-load ถ้าถอดสายตอนที่อินพุตยังเปิดอยู่ กระแสยังไหล จึงเกิดอาร์กและขั้วต่อไหม้',
        'ถ้าวางประแจโลหะพาดระหว่างขั้วบวกกับขั้วลบ ประแจจะกลายเป็นทางลัด กระแสไหลผ่านจนเกิดประกายและร้อนจัด แหวนและนาฬิกาที่สวมอยู่ก็เป็นแบบเดียวกัน',
        'สิ่งที่ต้องจำคือ ด้าน AC ดูด ด้าน DC กระแสสูงไหม้และอาร์ก และเรื่องใครอนุญาตให้ต่อไฟ ให้ถามพี่ที่หน้างานเสมอ'],
      kv: [['AC 230 V', 'ไฟดูด มือใหม่ไม่เปิดฝาและไม่วัด'], ['DC 12 V / 54 V', 'กระแสหลายสิบถึงร้อยแอมป์ ไหม้และอาร์ก'], ['ก่อนเข้าใกล้บัส', 'ถอดแหวน นาฬิกา เครื่องประดับโลหะ'], ['ถอดสาย', 'สั่ง INP 0 ก่อน ให้ไม่มีกระแส']],
      mis: ['ถอดสายโหลดตอน `INP` ยังเปิด **เกิดอาร์ก** ขั้วต่อไหม้', 'เปิดฝา PSU ที่เสียบ AC อยู่ ตัวเก็บประจุด้าน AC ยังมีไฟค้างได้ **ไม่ทำเอง**'],
      photos: [{f: 'power_cord_c19.jpg', t: 'หัว C19 ของสายไฟ AC เส้นใหญ่ ฝั่งนี้คือไฟ 230 V ต่อและถอดตามขั้นตอนของสถานีเท่านั้น'},
        {f: 'lockout.jpg', t: 'แม่กุญแจล็อกสวิตช์ไฟไว้ไม่ให้ใครเปิดระหว่างที่มีคนทำงาน แต่ในภาพมีกุญแจเสียบค้างไว้ ซึ่งไม่ควรทำ เพราะใครก็ไขเปิดได้'}],
      q: {q: 'ด้าน DC 12 V กระแส 100 A อันตรายแบบไหนมากที่สุด', o: ['ไฟดูดเหมือนด้าน AC', 'ร้อนจนไหม้และอาร์กตอนต่อหรือถอดขณะมีกระแส', 'ไม่มีอันตรายเพราะแรงดันต่ำ'], a: 1, w: 'แรงดัน 12 V แทบไม่ดูด แต่กระแสสูงทำให้สาย ขั้ว แหวน หรือเครื่องมือโลหะร้อนจนไหม้ และเกิดอาร์ก'}},
    {t: 'ขนาดสาย และบัส 54 V',
      p: 'สายมีความต้านทาน กระแสที่ไหลผ่านทำให้ **แรงดันตก = I × R** และ **ร้อน = I² × R** สาย AWG 8 ยาวไปกลับ 2 m มี 4.12 mΩ ที่ 100 A จึงตก **0.41 V** และร้อน **41 W** สายร้อนขึ้น 40 °C ความต้านทานเพิ่มราว 16% ที่กำลังเท่ากัน บัส 54 V ใช้กระแสน้อยกว่า ความร้อนในสายจึงลดลงมาก',
      say: ['ดูที่สายโหลดสีแดงและดำระหว่าง PSU กับ e-load สายทองแดงไม่ได้มีความต้านทานเป็นศูนย์',
        'สาย AWG 8 มีความต้านทาน 2.061 มิลลิโอห์มต่อเมตร ถ้าสายไปหนึ่งเมตรและกลับหนึ่งเมตร รวมเป็น 4.12 มิลลิโอห์ม',
        'ที่กระแส 100 แอมป์ แรงดันตกในสายเท่ากับ 100 คูณ 4.12 มิลลิโอห์ม ได้ 0.41 โวลต์ และความร้อนเท่ากับ 100 ยกกำลังสองคูณ 4.12 มิลลิโอห์ม ได้ 41 วัตต์',
        'ดูความร้อนที่ลอยขึ้นจากสาย ถ้าเปลี่ยนเป็นสาย AWG 10 ซึ่งเส้นเล็กกว่า ความร้อนเพิ่มเป็น 66 วัตต์ ส่วนสาย AWG 4 เส้นใหญ่กว่า ร้อนเพียง 16 วัตต์',
        'เมื่อสายร้อนขึ้น 40 องศา ความต้านทานจะเพิ่มอีกราว 16 เปอร์เซ็นต์ สายจึงยิ่งร้อนขึ้นไปอีก',
        'นี่คือเหตุผลที่แร็ก AI ใช้บัส 54 โวลต์ กำลัง 1200 วัตต์บนบัส 12 โวลต์ใช้ 100 แอมป์ แต่บนบัส 54 โวลต์ใช้เพียง 22.2 แอมป์',
        'กระแสลดลง 4.5 เท่า แต่ความร้อนในสายลดลงราว 20 เท่า เพราะความร้อนขึ้นกับกระแสยกกำลังสอง'],
      kv: [['แรงดันตก', 'I × R เช่น 100 A × 4.12 mΩ = 0.41 V'], ['ความร้อน', 'I² × R เช่น 100² × 4.12 mΩ = 41 W'], ['สายร้อนขึ้น 40 °C', 'ความต้านทานเพิ่มราว 16%'], ['1200 W', '12 V ใช้ 100 A ส่วน 54 V ใช้ 22.2 A']],
      mis: ['ใช้ **สายปากคีบบาง ๆ** แบบสายมิเตอร์กับกระแสหลายสิบแอมป์ สายร้อนจนฉนวนละลาย'],
      photos: [{f: 'shunt_resistor.jpg', t: 'ตัวอักษร R0002 บน shunt หมายถึง 0.0002 Ω ส่วนสาย AWG 8 ยาวแค่ 1 m มี 2.06 mΩ ซึ่งมากกว่า shunt นี้ราว 10 เท่า'},
        {f: 'ai_rack_gb200.jpg', t: 'แร็กเซิร์ฟเวอร์ AI แบบนี้มีชั้นแหล่งจ่ายไฟพร้อมพัดลมเรียงอยู่ในแร็ก กำลังสูงขนาดนี้จึงจ่ายผ่านบัส 54 V เพื่อลดกระแสในสาย'}],
      q: {q: 'สาย AWG 8 ไปกลับ 2 m (4.12 mΩ) ที่ 100 A ร้อนกี่วัตต์', o: ['0.41 W', '41 W', '412 W'], a: 1, w: 'ความร้อน = I² × R = 100² × 0.00412 Ω = 41.2 W ส่วน 0.41 คือแรงดันตกเป็นโวลต์'}},
    {t: 'remote sense วัดที่ขั้ว DUT',
      p: 'ถ้าโหลดวัดแรงดันที่ขั้วของตัวเอง จะได้ค่า **ต่ำกว่าที่ DUT จ่ายจริง** เท่ากับแรงดันตกในสาย วิธีแก้คือต่อ **สาย sense คู่เล็ก** จากขั้ว SENSE ไปที่ขั้ว DUT แล้วสั่ง `REM:SENS 1` B&K 8600 ชดเชยได้ **ไม่เกิน 1 V** และ Sense+ ต้องมีศักย์สูงกว่า Sense− ถ้าต่อกลับขั้ว โหลดจะเตือน reverse voltage',
      say: ['เมื่อสายโหลดมีแรงดันตก ค่าที่ e-load วัดได้ที่ขั้วของตัวเองจะต่ำกว่าแรงดันที่ DUT จ่ายจริง',
        'ดูที่จอของโหลด ตอนนี้ไม่ได้ต่อ sense ที่กระแส 45.8 แอมป์ โหลดอ่านได้ต่ำกว่า 12 โวลต์ เท่ากับแรงดันตกในสาย',
        'ถ้าเอาค่านี้ไปตัดสิน regulation ของ PSU เราจะโทษ PSU ทั้งที่แรงดันหายไปในสายของเราเอง',
        'วิธีแก้คือต่อสาย sense คู่เล็กจากขั้ว SENSE ของโหลดไปแตะที่ขั้วของ DUT ดูสาย sense เส้นเล็กที่วิ่งไปที่ขั้ว PSU',
        'สาย sense แทบไม่มีกระแสไหล จึงไม่มีแรงดันตก โหลดจึงอ่านได้ 12.00 โวลต์ตามที่ DUT จ่ายจริง หลังจากสั่ง REM:SENS 1',
        'B&K 8600 ชดเชยแรงดันตกในสายได้ไม่เกิน 1 โวลต์ และ Sense บวกต้องมีศักย์สูงกว่า Sense ลบ',
        'ถ้าต่อสาย sense กลับขั้ว โหลดจะเตือน reverse voltage ให้ปิดโหลดแล้วสลับสายให้ถูก'],
      kv: [['ไม่ต่อ sense', 'อ่านต่ำกว่าจริงเท่ากับแรงดันตกในสาย'], ['ต่อ sense ที่ขั้ว DUT', 'อ่านได้เท่าที่ DUT จ่ายจริง'], ['คำสั่ง', 'REM:SENS 1'], ['ข้อจำกัด B&K 8600', 'ชดเชยไม่เกิน 1 V และ Sense+ ต้องสูงกว่า Sense−']],
      mis: ['ลืมต่อ sense หรือต่อ sense **ที่ขั้วโหลด** ค่าแรงดันต่ำกว่าจริงเท่ากับแรงดันตกในสาย', 'ต่อ sense กลับขั้ว โหลดเตือน reverse voltage'],
      photos: [{f: 'banana_leads.jpg', t: 'สายบานาน่าต่อปากคีบเส้นเล็กแบบนี้ใช้เป็นสาย sense ได้เพราะแทบไม่มีกระแส แต่ห้ามใช้เป็นสายโหลดที่กระแสหลายสิบแอมป์'}],
      q: {q: 'ต่อ sense ที่ขั้วโหลดแทนขั้ว DUT สายตก 0.19 V ค่าที่อ่านได้เป็นอย่างไร', o: ['ถูกต้อง เพราะต่อ sense แล้ว', 'ต่ำกว่าจริง 0.19 V', 'สูงกว่าจริง 0.19 V'], a: 1, w: 'sense ที่ขั้วโหลดวัดแรงดันหลังสายตกแล้ว จึงได้ค่าต่ำกว่าที่ DUT จ่ายจริงเท่ากับแรงดันตกในสาย'}},
    {t: 'ลำดับปลอดภัย และสคริปต์ที่มี finally',
      p: 'ลำดับที่ปลอดภัยคือ **ต่อสายตอนโหลดปิด → ตั้งขีดกันก่อน → INP 1 → วัดหลังค่านิ่ง → INP 0 ใน finally → ถอดสายตอนไม่มีกระแส** สคริปต์ PyVISA ต้องตั้ง `CURR:PROT` ก่อน `INP 1` เริ่มจากกระแสต่ำแล้วไล่ขึ้น และใส่ `INP 0` ไว้ใน `finally` เพื่อให้ปิดโหลดเสมอแม้โปรแกรมพัง',
      say: ['ดูที่แล็ปท็อป สคริปต์นี้ใช้ PyVISA สั่ง e-load ตามคำสั่งในคู่มือ B&K 8600',
        'บรรทัดแรก ๆ ตั้งค่าก่อนเปิดอินพุต คือ *RST แล้วเปิด remote sense ด้วย REM:SENS 1 จากนั้นตั้งขีดป้องกันของโหลดด้วย CURR:PROT 50 และ CURR 0',
        'เมื่อตั้งขีดกันเสร็จแล้วจึงสั่ง INP 1 โหลดเริ่มดึงกระแส ดูไฟ INPUT บนโหลดที่ติดขึ้น',
        'จากนั้นไล่กระแสจากต่ำไปสูง คือ 4.58 แอมป์ 9.16 แอมป์ 22.9 แอมป์ และ 45.8 แอมป์ แต่ละขั้นรอ 2 วินาทีให้ค่านิ่งก่อนอ่าน',
        'คู่มือนี้ไม่มีคำสั่ง MEAS:POW? สคริปต์จึงอ่านแรงดันและกระแส แล้วคูณกันเองเพื่อหากำลัง',
        'บรรทัดสุดท้ายอยู่ใน finally คือ INP 0 ซึ่งจะทำงานเสมอ แม้โปรแกรมพังกลางทาง โหลดจึงไม่ดึงไฟค้าง',
        'ถ้าวาง INP 0 ไว้นอก finally แล้วโปรแกรมพัง โหลดจะยังดึงกระแสอยู่ และคนที่มาถอดสายจะเจออาร์ก',
        'สิ่งที่ต้องจำคือ ต่อสายตอนโหลดปิด ตั้งขีดกันก่อน INP 1 เริ่มจากกระแสต่ำ และ INP 0 อยู่ใน finally เสมอ'],
      kv: [['ก่อน INP 1', '*RST, REM:SENS 1, CURR:PROT 50, CURR 0'], ['ไล่กระแส', '4.58 → 9.16 → 22.9 → 45.8 A รอขั้นละ 2 s'], ['กำลัง', 'ไม่มี MEAS:POW? จึงคูณ V × I เอง'], ['finally', 'INP 0 ทำงานเสมอแม้โปรแกรมพัง']],
      mis: ['ตั้ง `CURR 45.8` ก่อน `INP 1` บน PSU ที่ยังไม่ได้เช็ก ควร **เริ่มจากค่าต่ำแล้วไล่ขึ้น**', 'ใส่ `INP 0` ไว้นอก `finally` โปรแกรมพังแล้ว **โหลดยังดึงไฟค้าง**'],
      photos: [{f: 'lockout.jpg', t: 'การล็อกสวิตช์เป็นส่วนหนึ่งของขั้นตอนความปลอดภัยของสถานี กุญแจที่เสียบค้างอยู่ในภาพเป็นสิ่งที่ไม่ควรทำ ขั้นตอนจริงของสถานีให้ถามพี่ที่หน้างาน'}],
      q: {q: 'ทำไมต้องใส่ INP 0 ไว้ใน finally', o: ['เพื่อให้โปรแกรมเร็วขึ้น', 'เพื่อให้ปิดโหลดเสมอแม้โปรแกรมพังกลางทาง', 'เพราะ B&K บังคับ'], a: 1, w: 'โค้ดใน finally ทำงานทุกครั้ง แม้มี error โหลดจึงไม่ดึงกระแสค้างหลังโปรแกรมพัง'}}
  ],
  draw(api) {
    I = api.iso(K, 600, 168);
    const {box, text, P, cbox} = I, CX = K * .866, CY = K * .5, CZ = K * .72, M = (x, y) => `matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${x.toFixed(1)} ${y.toFixed(1)})`;
    let s = I.grid(-8, 13, -4, 12, 2);
    /* e-load */
    s += box(X0, D0, 0, W, FY - D0, H, 'x412-case');
    const [rx, ry] = P(X0 + W, FY, H);
    s += `<g class="x412-face" transform="matrix(${CX.toFixed(3)} ${(-CY).toFixed(3)} 0 ${CZ.toFixed(3)} ${rx.toFixed(1)} ${ry.toFixed(1)})"><circle class="x412-fanr" cx="1.7" cy="1.7" r="1.15"/><g id="x412-fan" transform="translate(1.7 1.7)">${[0, 72, 144, 216, 288].map(a => `<path class="x412-blade" transform="rotate(${a})" d="M0 0 C .3 -.3 .9 -.4 1.0 -.1 C .8 .1 .4 .1 0 0"/>`).join('')}<circle r=".22" fill="#2b3035"/></g></g>`;
    const [ox, oy] = P(X0, FY, H);
    FP = (u, v) => P(X0 + u, FY, H - v);
    let f = `<rect class="x412-pnl" x="0" y="0" width="${W}" height="${H}"/>` + txt(.22, .3, 'DC ELECTRONIC LOAD', 'x412-brand', 'start');
    f += `<rect class="x412-bez" x=".2" y=".45" width="3.3" height="1.5" rx=".06"/><rect class="x412-lcd" x=".3" y=".55" width="3.1" height="1.3" rx=".04"/>`;
    f += txt(3.25, 1.0, '12.00 V', 'x412-seg', 'end', 'x412-lv') + txt(3.25, 1.48, '0.00 A', 'x412-seg', 'end', 'x412-li') + txt(.38, 1.76, 'LOCAL OFF', 'x412-sm', 'start', 'x412-lm');
    ['CC', 'CV', 'CR', 'CP'].forEach((m, i) => { f += `<rect class="x412-key ${m === 'CC' ? 'on' : ''}" x="${3.75 + i * .66}" y=".52" width=".56" height=".42" rx=".05"/>` + txt(4.03 + i * .66, .8, m, 'x412-kt' + (m === 'CC' ? '" style="fill:#1f2328' : '')); });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) f += `<rect class="x412-pad" x="${3.75 + c * .44}" y="${1.15 + r * .38}" width=".36" height=".3" rx=".04"/>`;
    f += `<circle class="x412-knob" cx="5.75" cy="1.45" r=".36"/><circle class="x412-knob" cx="5.75" cy="1.45" r=".22"/>`;
    for (let k = 0; k < 8; k++) f += `<line class="x412-slit" x1=".35" y1="${2.2 + k * .14}" x2="3.35" y2="${2.2 + k * .14}"/>`;
    f += `<rect class="x412-inb" x="3.75" y="2.15" width="1.0" height=".46" rx=".06"/>` + txt(4.25, 2.46, 'INPUT', 'x412-dk') + `<circle class="x412-lamp" id="x412-lamp" cx="4.25" cy="2.85" r=".1"/>` + txt(4.25, 3.2, 'ON', 'x412-lb');
    f += txt(5.3, 2.02, 'S+', 'x412-lb') + txt(6.05, 2.02, 'S−', 'x412-lb') + `<circle class="x412-st" cx="5.3" cy="2.22" r=".1"/><circle class="x412-st" cx="6.05" cy="2.22" r=".1"/>`;
    f += `<circle class="x412-pr" cx="5.3" cy="2.88" r=".27"/><circle class="x412-nut" cx="5.3" cy="2.88" r=".1"/><circle class="x412-pb" cx="6.05" cy="2.88" r=".27"/><circle class="x412-nut" cx="6.05" cy="2.88" r=".1"/>`;
    f += `<rect class="x412-hl" id="x412-hlcd" x=".14" y=".4" width="3.42" height="1.6"/><rect class="x412-hl" id="x412-hpost" x="4.92" y="2.5" width="1.5" height=".8"/><rect class="x412-hl" id="x412-hsns" x="4.98" y="1.86" width="1.4" height=".52"/><rect class="x412-hl" id="x412-hinp" x="3.66" y="2.08" width="1.18" height="1.2"/>`;
    s += `<g class="x412-face" transform="${M(ox, oy)}">${f}</g>` + text(X0 + W / 2, D0, H, 'e-load', 'nm', -40);
    /* AC zone + PSU on adapter */
    s += `<polygon class="x412-zone" points="${I.pts([[-7.4, 2.6, 0], [-3.4, 2.6, 0], [-3.4, 5.2, 0], [-7.4, 5.2, 0]])}"/>` + text(-6.8, 5.2, 0, 'AC 230 V', 'x412-tag r', 16);
    s += `<polygon class="x412-hl" id="x412-hac" points="${I.pts([[-7.5, 2.5, 0], [-3.3, 2.5, 0], [-3.3, 5.3, 0], [-7.5, 5.3, 0]])}"/>`;
    s += box(.7, 2.5, 0, 3.0, 2.6, .14, 'x412-pcb').replace(/class="(ft|fl|fr) x412-pcb"/g, 'class="x412-pcb"');
    const acA = P(-7.4, 4.6, .3), inlet = P(-4.3, 3.6, .5);
    s += `<path class="x412-acw" d="${dpath(bez(acA, [acA[0] + 40, acA[1] - 10], [inlet[0] - 50, inlet[1] + 20], inlet, 12))}"/>` + cbox(-4.5, 3.35, .3, .5, .5, .4, '#2b2f33');
    s += box(-3.6, 3.0, .14, 4.4, 1.4, .9, 'x412-psu');
    for (let k = 0; k < 6; k++) s += I.line([-3.6, 3.15 + k * .2, .3], [-3.6, 3.15 + k * .2, .9], 'gl');
    s += cbox(.8, 3.25, .14, .5, .9, .12, '#d4af37');
    s += I.poly([[-2.8, 3.2, 1.04], [-.4, 3.2, 1.04], [-.4, 4.2, 1.04], [-2.8, 4.2, 1.04]], 'x412-label') + text(-1.6, 3.7, 1.04, '+12V 45.8A', 'x412-lt', 4);
    const lug = (x, y) => cbox(x - .3, y - .3, .14, .6, .6, .22, '#d39b56');
    s += lug(3.1, 2.95) + lug(3.1, 4.4) + text(2.3, 2.55, .4, '+12V', 'x412-tag', -6) + text(2.2, 5.0, .3, 'GND', 'x412-tag', 12);
    s += text(-2.4, 3.0, 1.04, 'PSU ที่ทดสอบ (DUT)', 'nm', -26);
    s += `<polygon class="x412-hl" id="x412-hbus" points="${I.pts([[2.6, 2.45, .4], [3.6, 2.45, .4], [3.6, 4.9, .4], [2.6, 4.9, .4]])}"/>`;
    /* load wires + heat */
    const a = P(3.1, 2.95, .36), b = P(3.1, 4.4, .36), pp = FP(5.3, 2.88), pn = FP(6.05, 2.88);
    PATH.red = bez(a, [a[0] + 60, a[1] + 40], [pp[0] - 80, pp[1] + 50], pp);
    PATH.black = bez(pn, [pn[0] - 30, pn[1] + 90], [b[0] + 120, b[1] + 50], b);
    PATH.loop = [...PATH.red, ...PATH.black]; PATH.mid = P(3.1, 3.7, .45);
    s += `<path class="x412-glow" d="${dpath(PATH.red)}"/><path class="x412-glow" d="${dpath(PATH.black)}"/>`;
    s += `<path class="x412-wire" id="x412-wr" d="${dpath(PATH.red)}" style="stroke-width:6.5"/><path class="x412-wire" id="x412-wb" d="${dpath(PATH.black)}" style="stroke-width:6.5"/>`;
    s += `<path class="x412-hl" id="x412-hwire" d="${dpath(PATH.red)} ${dpath(PATH.black)}"/>`;
    const wvAt = [ptAt(PATH.red, .45), ptAt(PATH.red, .7), ptAt(PATH.black, .35), ptAt(PATH.black, .6)];
    s += `<g id="x412-heat">${wvAt.map(([x, y]) => `<path class="x412-wv" d="M${x.toFixed(1)} ${(y - 10).toFixed(1)} c -6 -6, 6 -10, 0 -16 c -6 -6, 6 -10, 0 -16"/>`).join('')}</g>`;
    const dm = ptAt(PATH.black, .55); s += `<text class="x412-tag" id="x412-dropt" x="${(dm[0] - 10).toFixed(1)}" y="${(dm[1] + 34).toFixed(1)}" text-anchor="middle">ตก 0.00 V</text>`;
    /* sense leads: to DUT lugs, at the load posts, reversed */
    const sp = FP(5.3, 2.22), sn = FP(6.05, 2.22), ta = P(3.1, 2.75, .4), tb = P(3.1, 4.2, .4);
    const snsD = `<path class="x412-sns p" d="${dpath(bez(sp, [sp[0] - 60, sp[1] - 50], [ta[0] + 40, ta[1] - 70], ta))}"/><path class="x412-sns n" d="${dpath(bez(sn, [sn[0] - 50, sn[1] - 20], [tb[0] + 90, tb[1] - 60], tb))}"/>`;
    const snsL = `<path class="x412-sns p" d="${dpath(bez(sp, [sp[0] - 14, sp[1] + 6], [pp[0] - 14, pp[1] - 6], pp))}"/><path class="x412-sns n" d="${dpath(bez(sn, [sn[0] + 14, sn[1] + 6], [pn[0] + 14, pn[1] - 6], pn))}"/>`;
    const snsR = `<path class="x412-sns p" d="${dpath(bez(sp, [sp[0] - 60, sp[1] - 50], [tb[0] + 90, tb[1] - 70], tb))}"/><path class="x412-sns n" d="${dpath(bez(sn, [sn[0] - 50, sn[1] - 20], [ta[0] + 40, ta[1] - 60], ta))}"/>`;
    s += `<g id="x412-s-dut" style="opacity:0">${snsD}</g><g id="x412-s-load" style="opacity:0">${snsL}</g><g id="x412-s-rev" style="opacity:0">${snsR}</g>`;
    /* wrench (screen coords) parked beside the bus, slides across it in step 0 */
    const [mx, my] = PATH.mid;
    s += `<g id="x412-wrench" transform="translate(-70 60)" style="opacity:0"><g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(-62)"><rect class="x412-wrn" x="-34" y="-4" width="58" height="8" rx="3"/><path class="x412-wrn" d="M24 -10 a 11 11 0 1 1 0 20 l 0 -6 l 8 0 l 0 -8 l -8 0 z"/><circle class="x412-wrn" cx="-34" cy="0" r="7"/></g></g>`;
    s += `<g id="x412-arc"><circle r="7"/>${Array.from({length: 7}, () => '<line x1="0" y1="0" x2="0" y2="0"/>').join('')}</g>`;
    /* laptop running the PyVISA script */
    s += box(-3.6, 9.12, 0, 5.4, 2.2, .14, 'x412-lap');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) s += I.poly([[-3.3 + c * .52, 9.4 + r * .42, .15], [-2.9 + c * .52, 9.4 + r * .42, .15], [-2.9 + c * .52, 9.7 + r * .42, .15], [-3.3 + c * .52, 9.7 + r * .42, .15]], 'x412-key2');
    s += box(-3.6, 9.0, 0, 5.4, .12, 3.0, 'x412-lap');
    const [lx, ly] = P(-3.6, 9.12, 3.0);
    LP = (u, v) => P(-3.6 + u, 9.12, 3.0 - v);
    let g = `<rect class="x412-scr" x=".15" y=".12" width="5.1" height="2.76" rx=".04"/><rect id="x412-hlbar" x=".2" y=".3" width="5.0" height=".24" style="opacity:0"/>`;
    for (let j = 0; j < SLOTS; j++) g += txt(.3, .45 + j * .25, '', 'x412-code x412-ln', 'start');
    g += txt(.3, 2.84, '', 'x412-out', 'start', 'x412-out') + `<rect id="x412-cur" x="5.0" y="2.72" width=".08" height=".14"/>`;
    g += `<rect class="x412-hl" id="x412-hscr" x=".08" y=".06" width="5.24" height="2.88"/>`;
    s += `<g class="x412-face" transform="${M(lx, ly)}">${g}</g>` + text(-.4, 11.32, 0, 'แล็ปท็อป: สคริปต์ PyVISA', 'nm', 50);
    const usb = LP(5.3, 2.9), ep = FP(.5, 3.2);
    s += `<path d="${dpath(bez(usb, [usb[0] + 120, usb[1] + 40], [ep[0] - 60, ep[1] + 160], ep, 16))}" style="fill:none;stroke:#7d848b;stroke-width:3;stroke-linecap:round"/>`;
    for (let k = 0; k < 6; k++) s += `<circle class="x412-dot" r="5"/>`;
    return s;
  },
  init(api) { panel(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); Object.keys(KT).forEach(x => KT[x]++); CT++;
    Object.assign(S, {awg: 8, len: 2, hot: false, i: [RATED, 100, RATED, 0][k], sense: k === 2 ? 'none' : 'dut', inp: k !== 3, line: -1, out: ''});
    Object.assign(RUN, {prot: true, ramp: true, fin: true, crash: false});
    wrenchAt(api, false); api.q('#x412-arc').style.opacity = 0;
    panel(api);
    [B0, B1, B2, B3][k](api);
  },
  step(api, k) { [card0, card1, card2, card3][k](api); },
  async play(api, k) {
    const t0 = performance.now();
    do {
      const on = api.qa('.x412-hl.on');
      await lap(api, (e, kk) => { const w = Math.sin(kk * Math.PI * 2); on.forEach(h => h.style.strokeWidth = (3 + 1.6 * w).toFixed(2)); });
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null);
    api.qa('.x412-hl').forEach(h => h.style.strokeWidth = '');
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = FP(1.5, 0), chip = (t, c) => api.chip(cx - 90, cy - 26, t, c);
    const [ax, ay] = I.P(-6.2, 2.6, 0), achip = (t, c) => api.chip(ax - 40, ay - 40, t, c);
    const [bx, by] = I.P(3.1, 5.0, .4), bchip = (t, c) => api.chip(bx - 60, by + 50, t, c);
    const [lx, ly] = I.P(-.4, 11.32, 0), lchip = (t, c) => api.chip(lx - 60, ly + 66, t, c);
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x412-hbus'); bchip('PSU 12 V 45.8 A เข้า e-load'); go(async () => { while (api.mode === 'lab' && !LIVE) { await lap(api); if (!talking()) break; } }); }
      if (i === 1) { hl(api, ['x412-hwire', 'x412-hsns']); chip('เลือกสายและที่ต่อ sense'); }
      if (i === 2) { hl(api, 'x412-hscr'); lchip('ขีดกันก่อน ไล่จากต่ำ INP 0 ใน finally'); }
      if (i === 3) { hl(api, null); chip('จุดที่พลาดจะแสดงที่แผงด้านข้าง', 'may'); }
      return;
    }
    if (k === 0) {
      if (i === 0) { hl(api, ['x412-hac', 'x412-hbus']); chip('อันตรายสองแบบ'); }
      if (i === 1) { hl(api, 'x412-hac'); achip('ด้าน AC 230 V ไฟดูด', 'bad'); }
      if (i === 2) { hl(api, 'x412-hac'); achip('ไม่เปิดฝา ไม่เอาโพรบแตะ', 'bad'); }
      if (i === 3) { hl(api, ['x412-hbus', 'x412-hwire']); bchip('DC 12 V กระแส 45.8 A'); S.inp = true; S.i = RATED; panel(api); }
      if (i === 4) go(async () => { hl(api, 'x412-hpost'); chip('ถอดตอน INP เปิด เกิดอาร์ก', 'bad'); while (live()) { await arc(api, FP(5.3, 2.88), 900); await api.sleep(500); } });
      if (i === 5) go(async () => { hl(api, 'x412-hbus'); bchip('ประแจพาดบัส แหวน นาฬิกา', 'bad'); await wrench(api, true); while (live()) { await arc(api, PATH.mid, 900); await api.sleep(400); } });
      if (i === 6) go(async () => { hl(api, ['x412-hac', 'x412-hbus']); chip('AC ดูด DC ไหม้และอาร์ก ถามพี่หน้างาน'); await wrench(api, false); });
    }
    if (k === 1) {
      const re = () => { panel(api); card1(api); B1(api); };
      if (i === 0) { hl(api, 'x412-hwire'); S.awg = 8; S.i = 100; S.inp = true; re(); bchip('สายทองแดงมีความต้านทาน'); }
      if (i === 1) { hl(api, 'x412-hwire'); bchip('AWG 8: 2.061 mΩ/m × 2 m = 4.12 mΩ'); }
      if (i === 2) { hl(api, 'x412-hwire'); bchip('ตก 0.41 V ร้อน 41 W ที่ 100 A'); }
      if (i === 3) go(async () => { hl(api, 'x412-hwire'); S.awg = 10; re(); bchip('AWG 10: ร้อน 66 W', 'bad'); await api.sleep(2600); if (!live()) return; S.awg = 4; re(); bchip('AWG 4: ร้อน 16 W', 'ok'); await api.sleep(2400); if (!live()) return; S.awg = 8; re(); });
      if (i === 4) go(async () => { S.awg = 8; S.hot = true; re(); hl(api, 'x412-hwire'); bchip('ร้อนขึ้น 40 °C ความต้านทาน +16%', 'may'); await api.sleep(3000); if (!live()) return; S.hot = false; re(); });
      if (i === 5) go(async () => { S.hot = false; hl(api, 'x412-hwire'); bchip('1200 W ที่ 12 V = 100 A'); await turn(api, S, 'i', 100, 600); await api.sleep(1800); if (!live()) return; bchip('1200 W ที่ 54 V = 22.2 A', 'ok'); await turn(api, S, 'i', 22.2, 1600); });
      if (i === 6) { S.i = 22.2; panel(api); hl(api, 'x412-hwire'); bchip('กระแสลด 4.5 เท่า ร้อนลดราว 20 เท่า', 'ok'); }
    }
    if (k === 2) {
      const re = () => { panel(api); card2(api); };
      if (i === 0) { hl(api, 'x412-hwire'); S.sense = 'none'; S.i = RATED; S.inp = true; re(); bchip('สายโหลดมีแรงดันตก'); }
      if (i === 1) { hl(api, 'x412-hlcd'); chip(`ไม่ต่อ sense อ่านได้ ${f2(reading())} V`, 'bad'); }
      if (i === 2) { hl(api, 'x412-hlcd'); chip('อย่าโทษ PSU เพราะแรงดันหายในสาย', 'may'); }
      if (i === 3) go(async () => { hl(api, ['x412-hsns', 'x412-hbus']); S.sense = 'load'; re(); chip('sense ที่ขั้วโหลด ยังต่ำเท่าเดิม', 'may'); await api.sleep(2400); if (!live()) return; S.sense = 'dut'; re(); chip('สาย sense คู่เล็กไปที่ขั้ว DUT'); });
      if (i === 4) { S.sense = 'dut'; re(); hl(api, 'x412-hlcd'); chip('REM:SENS 1 อ่านได้ 12.00 V', 'ok'); }
      if (i === 5) { hl(api, 'x412-hsns'); chip('ชดเชยไม่เกิน 1 V และ S+ ต้องสูงกว่า S−'); }
      if (i === 6) go(async () => { S.sense = 'rev'; re(); hl(api, ['x412-hsns', 'x412-hlcd']); chip('sense กลับขั้ว เตือน reverse voltage', 'bad'); await api.sleep(3200); if (!live()) return; S.sense = 'dut'; re(); });
    }
    if (k === 3) {
      const at = n => { S.line = n; panel(api); };
      if (i === 0) { hl(api, 'x412-hscr'); at(-1); lchip('สคริปต์ PyVISA สั่ง e-load'); }
      if (i === 1) go(async () => { hl(api, 'x412-hscr'); lchip('ตั้งค่าและขีดกันก่อน'); S.inp = false; S.i = 0; for (let n = 0; n <= 5 && live(); n++) { at(n); await api.sleep(700); } });
      if (i === 2) { at(7); S.inp = true; S.i = 0; panel(api); hl(api, ['x412-hscr', 'x412-hinp']); chip('INP 1 โหลดเริ่มดึง'); }
      if (i === 3) go(async () => { hl(api, ['x412-hscr', 'x412-hlcd']); S.inp = true; B3(api); for (const a of [4.58, 9.16, 22.9, 45.8]) { if (!live()) return; at(9); await turn(api, S, 'i', a, 600); at(10); await api.sleep(500); at(11); await api.sleep(300); const v = reading(a); api.log([f2(a), f3(v), f2(a), f1(v * a)]); S.out = `${f2(a)} A  ${f3(v)} V  ${f1(v * a)} W`; panel(api); chip(`${f2(a)} A รอ 2 s ให้นิ่ง`); } });
      if (i === 4) { at(12); hl(api, 'x412-hscr'); lchip('ไม่มี MEAS:POW? จึงคูณ V × I เอง'); }
      if (i === 5) go(async () => { hl(api, ['x412-hscr', 'x412-hinp']); at(14); await api.sleep(600); if (!live()) return; at(15); S.inp = false; S.i = 0; S.out = 'INP 0 โหลดปิดแล้ว'; panel(api); lchip('finally: INP 0 ทำงานเสมอ', 'ok'); });
      if (i === 6) go(async () => { hl(api, ['x412-hscr', 'x412-hpost']); at(10); S.inp = true; S.i = 22.9; S.out = 'Traceback: โปรแกรมพัง'; panel(api); lchip('INP 0 อยู่นอก finally โหลดยังดึงค้าง', 'bad'); await api.sleep(1500); while (live()) { await arc(api, FP(5.3, 2.88), 700); await api.sleep(900); } });
      if (i === 7) { S.inp = false; S.i = 0; S.out = ''; at(15); hl(api, 'x412-hscr'); lchip('ขีดกันก่อน ไล่จากต่ำ INP 0 ใน finally', 'ok'); }
    }
  },
  lab: {
    name: 'ต่อไฟกำลังสูงให้ปลอดภัย', run: 'ต่อไฟและรัน',
    say: ['ในแล็บนี้ให้ต่อ PSU 12 โวลต์ 45.8 แอมป์เข้ากับ e-load แล้วไล่กระแส 10 20 50 และ 100 เปอร์เซ็นต์',
      'เลือกสายโหลดที่ทนกระแสได้ เลือกความยาว และเลือกว่าจะต่อสาย sense ไว้ที่ไหน',
      'ติ๊กสิ่งที่ทำก่อนต่อไฟ เช่น ถอดแหวน ขันขั้ว ตั้งขีดกัน และวาง INP 0 ไว้ใน finally',
      'กดต่อไฟและรัน แล้วดูค่าที่อ่านได้กับความร้อนในสาย ระบบจะบอกว่าพลาดตรงไหน'],
    photos: [{f: 'banana_leads.jpg', t: 'สายปากคีบเส้นเล็กแบบนี้ไม่ใช่สายโหลด ถ้าใช้กับกระแสหลายสิบแอมป์ สายจะร้อนจนฉนวนละลาย'}],
    enter(api) {
      api.chip(null); hl(api, null); hideDots(api); CT++; LIVE = false;
      Object.assign(LAB, {awg: 'clip', len: 2, sense: 'load', prot: false, ramp: false, fin: false, ring: false, tight: false, ran: false, flags: [], rows: [], res: null});
      Object.assign(S, {awg: 'clip', len: 2, hot: false, i: 0, sense: 'load', inp: false, line: -1, out: ''});
      wrenchAt(api, false); panel(api); labCard(api);
      api.cardB('ค่าที่ได้ระหว่างรัน', 'P = V × I', api.logTable(['ตั้ง A', 'V อ่าน', 'I', 'P'], 'ยังไม่ได้รัน'));
      api.side(labSide(api));
    },
    async go(api) {
      Object.assign(S, {awg: LAB.awg === 'clip' ? 'clip' : +LAB.awg, len: LAB.len, sense: LAB.sense, hot: false});
      LAB.ran = true; LAB.flags = []; LAB.rows = []; LAB.res = ''; LIVE = true; api.side(labSide(api));
      api.cardB('ค่าที่ได้ระหว่างรัน', 'P = V × I', api.logTable(['ตั้ง A', 'V อ่าน', 'I', 'P'], 'ยังไม่มีค่าที่อ่านได้'));
      const F = LAB.flags, [cx, cy] = FP(1.5, 0);
      if (!LAB.ring) F.push('ยังสวมแหวนหรือนาฬิกาอยู่ ถ้าไปแตะบัสจะเป็นทางลัดของกระแสสูง');
      if (!LAB.prot) F.push('ไม่ได้ตั้ง CURR:PROT ก่อน INP 1');
      if (!LAB.ramp) F.push('ตั้ง CURR 45.8 ก่อน INP 1 บน PSU ที่ยังไม่ได้เช็ก ควรเริ่มจากค่าต่ำแล้วไล่ขึ้น');
      let out = null;
      try {
        if (LAB.sense === 'rev') {
          S.inp = false; panel(api); api.chip(cx - 90, cy - 26, 'sense กลับขั้ว โหลดเตือน reverse voltage', 'bad'); await arc(api, FP(5.6, 2.22), 600);
          F.push('ต่อ sense กลับขั้ว โหลดเตือน reverse voltage ต้องปิดโหลดแล้วสลับสาย'); LAB.res = 'รันไม่ได้ เพราะ sense กลับขั้ว';
        } else {
          out = await runScript(api, {prot: LAB.prot, ramp: LAB.ramp, fin: LAB.fin, crash: false}, CT, {lab: true, slow: 180, melt: LAB.awg === 'clip',
            log: (cells, a, v) => { api.log(cells); LAB.rows.push([f2(a), fv(v) + ' V', S.awg === 'clip' ? '-' : f2(drop(a)) + ' V', S.awg === 'clip' ? '-' : f1(heat(a)) + ' W']); }});
          if (LAB.awg === 'clip') { F.push('ใช้สายปากคีบเส้นเล็กกับกระแสหลายสิบแอมป์ สายร้อนจนฉนวนละลาย'); api.chip(cx - 90, cy - 26, 'สายปากคีบร้อนจนฉนวนละลาย', 'bad'); }
          if (out?.left) { F.push('INP 0 อยู่นอก finally โปรแกรมหยุดแล้วโหลดยังดึงกระแสค้าง ใครมาถอดสายจะเจออาร์ก'); await arc(api, FP(5.3, 2.88), 900); }
          else if (!LAB.fin) F.push('INP 0 ไม่ได้อยู่ใน finally ถ้าโปรแกรมพังกลางทาง โหลดจะดึงไฟค้าง');
          if (LAB.awg !== 'clip' && (LAB.sense === 'none' || LAB.sense === 'load')) F.push(`sense ${LAB.sense === 'none' ? 'ไม่ได้ต่อ' : 'ต่อที่ขั้วโหลด'} ค่าที่ 45.8 A จึงต่ำกว่าจริง ${f2(drop(RATED))} V เท่ากับแรงดันตกในสาย`);
          if (LAB.awg !== 'clip' && LAB.sense === 'dut' && drop(RATED) > 1) F.push(`แรงดันตก ${f2(drop(RATED))} V เกิน 1 V ที่ B&K 8600 ชดเชยได้`);
          if (!LAB.tight) F.push('ไม่ได้ขันขั้วให้แน่น ขั้วหลวมคือจุดร้อน');
          LAB.res = LAB.awg === 'clip' ? 'หยุดที่ 22.9 A เพราะสายร้อนเกิน' : `สาย ${awgName(S.awg)} ยาวไปกลับ ${f1(LAB.len)} m มี ${f2(rLoop() * 1000)} mΩ ที่ 45.8 A ตก ${f2(drop(RATED))} V และร้อน ${f1(heat(RATED))} W`;
        }
      } finally { LIVE = false; S.inp = out?.left ? true : false; if (!out?.left) S.i = 0; panel(api); }
      api.side(labSide(api));
    },
    side: api => labSide(api)
  }
});
}
