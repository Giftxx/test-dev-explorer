/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 13 รางไฟบนบอร์ด จาก PSU ถึงขาชิป
   Facts: TestBench/handbook/summary/p13_rails.py
   Real computation: power sequencing with PG (chain stops at the first missing PG),
   I = P / V, drop = I × R, loss = I² × R, buck duty D = Vout / Vin, current per phase with a dead phase,
   IR drop with temperature (+0.4 %/°C) and remote sense against the ±24 mV budget. */
{
const E = TDX.api.esc;
let I;
const K = 30, Z = .3;
const f = v => v.toFixed(1);

/* ---------- logic ---------- */
// power-up chain: PSU -> PG -> IBC -> PG -> 3.3 V converter -> PG -> VRM 0.8 V
const FAULTS = [
  {id: 'none', n: 'ไม่มีจุดเสีย'},
  {id: 'psu', n: 'PSU ไม่จ่าย 54 V'},
  {id: 'ibc', n: 'IBC ไม่จ่าย 12 V'},
  {id: 'aux', n: 'ราง 3.3 V ขึ้น แต่ไม่ส่ง PG'},
  {id: 'vrm', n: 'VRM ได้ PG ครบ แต่ 0.8 V ไม่ขึ้น'}];
function sim(fault) {
  const v54 = fault === 'psu' ? 0 : 54, pg1 = v54 > 0;
  const v12 = pg1 && fault !== 'ibc' ? 12 : 0, pg2 = v12 > 0;
  const v33 = pg2 ? 3.3 : 0, pg3 = v33 > 0 && fault !== 'aux';
  const v08 = pg3 && fault !== 'vrm' ? 0.8 : 0;
  return {v54, pg1, v12, pg2, v33, pg3, v08};
}
let fault = 'none';
// I = P / V on the same 1 mΩ path
let pw = 320, rm = 1;
const drop = (v) => { const i = pw / v; return {i, dv: i * rm / 1000, loss: i * i * rm / 1000}; };
// phases
const IO = [44.1, 44.6, 43.8, 0.2, 44.9, 44.3, 44.0, 44.7, 44.2, 43.8], TP = [71, 72, 70, 48, 73, 72, 71, 72, 98, 70];
let dead = true, itot = 400, vout = 0, VOUTS = [0.8, 1.8, 3.3];
const perPhase = () => itot / (dead ? 9 : 10);
// IR drop + remote sense
let iload = 400, dT = 0, sense = true;
const R0 = 0.06; // mΩ, path out and back together (page: 400 A × 0.06 mΩ = 24 mV)
const ir = () => { const r = R0 * (1 + 0.004 * dT), d = iload * r; return {r, d, vrm: sense ? 0.8 + d / 1000 : 0.8, chip: sense ? 0.8 : 0.8 - d / 1000}; };

/* ---------- layout ---------- */
const PH = i => 10.6 + i * .95;
const PATH = {
  ac: [[-2, 1.8], [.5, 1.8]],
  p54: [[4.5, 1.8], [6.5, 1.8]],
  p12: [[8.9, 1.8], [9.9, 1.8], [9.9, .15], [20.2, .15]],
  aux: [[7.7, 2.8], [7.7, 5.2]],
  p33: [[8.5, 5.9], [12, 5.9]],
  pg1: [[2.5, 3.1], [2.5, 3.6], [7.3, 3.6], [7.3, 2.8]],
  pg2: [[8.4, 2.8], [8.4, 4.3], [6.9, 4.3], [6.9, 5.2]],
  pg3: [[8.5, 6.4], [10.7, 6.4], [10.7, 5.6]],
  sense: [[12.4, 4.0], [11.6, 4.0], [11.6, 5.1]]
};
const mk = pts => {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  return {L, at(d) { d = ((d % L) + L) % L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; }};
};
const S2 = (a, z = Z + .05) => a.map(([x, y]) => I.P(x, y, z));
const dotsOff = api => api.qa('.dot').forEach(d => { d.style.opacity = 0; });
// groups: [{pts, n, rate, cls}] run together for ms
async function flow(api, groups, ms) {
  const all = api.qa('.dot'); let used = 0;
  const G = groups.map(g => { const p = mk(g.pts), ds = all.slice(used, used + g.n); used += g.n; ds.forEach(d => { d.setAttribute('class', 'dot ' + (g.cls || '')); d.style.opacity = 1; }); return {p, ds, rate: g.rate || 1}; });
  await api.tween(ms, (e, k) => G.forEach(({p, ds, rate}) => ds.forEach((d, i) => api.at(d, p.at(k * ms * .1 * rate + i * p.L / ds.length)))));
}
const hl = (api, id) => api.qa('.hlp').forEach(h => h.classList.toggle('on', h.id === 'h' + id));
function rails(api, st) {
  const set = (id, on) => api.q('#' + id)?.classList.toggle('on', !!on);
  set('ac', true); set('p54', st.v54); set('p12', st.v12); set('aux', st.v12); set('p33', st.v33); set('plane', st.v08);
  set('pg1', st.pg1); set('pg2', st.pg2); set('pg3', st.pg3);
  set('ledpsu', st.v54); set('ledibc', st.v12); set('ledaux', st.v33); set('ledvrm', st.v08);
  api.q('#t54').textContent = st.v54 + ' V'; api.q('#t12').textContent = st.v12 + ' V'; api.q('#t33').textContent = st.v33 + ' V'; api.q('#t08').textContent = st.v08 + ' V';
}
const OFF = {v54: 0, pg1: 0, v12: 0, pg2: 0, v33: 0, pg3: 0, v08: 0};
function phaseLabels(api, show) {
  api.qa('.phl').forEach((g, i) => {
    g.style.opacity = show && (dead ? i === 3 || i === 8 : i === 0) ? 1 : 0;
    const a = dead && i === 3 ? 0.2 : dead ? IO[i] * itot / 400 : perPhase();
    g.querySelector('.io').textContent = a.toFixed(1) + ' A'; g.querySelector('.tp').textContent = (dead ? TP[i] : TP[i] === 48 ? 71 : TP[i]) + '°';
    g.classList.toggle('hot', (dead ? TP[i] : 0) > 90); g.classList.toggle('cold', dead && i === 3);
  });
  api.qa('.ind').forEach((el, i) => { el.classList.toggle('cold', show && dead && i === 3); el.classList.toggle('hot', show && i === 8); });
}

/* probe (red lead; black lead sits on GND at the meter) */
let JACK, PR = [0, 0];
function probe(api, p) { PR = p; api.at('#pr', p); const [jx, jy] = JACK, ex = p[0] + 9, ey = p[1] - 34; api.q('#ld').setAttribute('d', `M${f(jx)},${f(jy)} Q${f((jx + ex) / 2)},${f(Math.max(jy, ey) + 80)} ${f(ex)},${f(ey)}`); }
const home = () => [JACK[0] + 90, JACK[1] - 20];
function moveProbe(api, to, ms = 700) { const a = PR.slice(); return api.tween(ms, e => probe(api, [a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * e])); }
const meter = (api, t) => { api.q('#dmm').textContent = t; };

/* ---------- cards ---------- */
function cardSeq(api) {
  const st = sim(fault), stop = !st.v54 ? 'PSU' : !st.v12 ? 'IBC' : !st.pg3 ? 'PG ของ 3.3 V' : !st.v08 ? 'VRM' : '';
  api.cardA('ลำดับการจ่ายไฟ (power sequencing)', 'ลองใส่จุดเสียแล้วกด PLAY', `<div class="defs">${FAULTS.map(x => `<button data-f="${x.id}" aria-pressed="${x.id === fault}">${E(x.n)}</button>`).join('')}</div>
    <div class="x13-chain">${[['54 V', st.v54], ['PG', st.pg1], ['12 V', st.v12], ['PG', st.pg2], ['3.3 V', st.v33], ['PG', st.pg3], ['0.8 V', st.v08]].map(([n, on]) => `<span class="${on ? 'on' : 'off'}">${n}</span>`).join('<i>→</i>')}</div>
    <p class="defnote">${stop ? `ไฟหยุดที่ <b>${stop}</b> ตัวแปลงที่อยู่ถัดไปทั้งหมดจึงไม่เริ่ม${fault === 'aux' ? ' ทั้งที่ VRM 0.8 V ไม่ได้เสีย ต้นเหตุอยู่ที่ราง 3.3 V' : ''}` : 'ทุกรางขึ้นครบตามลำดับ เพราะตัวแปลงแต่ละตัวได้ PG จากตัวก่อนหน้า'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; fault = b.dataset.f; cardSeq(api); };
}
function cardDrop(api) {
  const a = drop(12), b = drop(0.8);
  const row = (v, r) => `<tr><td>${v} V</td><td>${r.i.toFixed(r.i < 100 ? 1 : 0)} A</td><td>${(r.dv * 1000).toFixed(r.dv < .1 ? 1 : 0)} mV</td><td>${(r.dv / v * 100).toFixed(1)}%</td><td>${r.loss.toFixed(r.loss < 10 ? 1 : 0)} W</td></tr>`;
  api.cardA('ส่งไฟที่ 12 V กับ 0.8 V', 'ทางเดินไฟเดียวกัน', `<label class="x13-sl">ชิปกินไฟ <input id="x13p" type="range" min="50" max="500" step="10" value="${pw}"> <b>${pw} W</b></label>
    <label class="x13-sl">ความต้านทานทางเดินไฟ <input id="x13r" type="range" min="0.2" max="2" step="0.1" value="${rm}"> <b>${rm.toFixed(1)} mΩ</b></label>
    <div class="mes"><table class="x13-t"><thead><tr><th>ส่งที่</th><th>I = P ÷ V</th><th>ตก I × R</th><th>ตกกี่ %</th><th>ร้อน I × I × R</th></tr></thead><tbody>${row(12, a)}${row(0.8, b)}</tbody></table></div>
    <p class="defnote">ที่ 0.8 V กระแสสูงกว่า 12 V ถึง ${(12 / .8).toFixed(0)} เท่า แรงดันที่ตกบนทางเดินไฟจึงมากกว่า ${(12 / .8).toFixed(0)} เท่า และความร้อนมากกว่า ${(12 / .8) ** 2} เท่า ${b.dv >= .4 ? 'จนแรงดันหายไปกับสายถึงครึ่งหนึ่งของ 0.8 V' : ''} <b>VRM จึงต้องอยู่ชิดชิป</b></p>`);
  api.A.oninput = e => { if (e.target.id === 'x13p') pw = +e.target.value; else if (e.target.id === 'x13r') rm = +e.target.value; else return; const id = e.target.id; cardDrop(api); document.getElementById(id).focus(); };
}
function swWave(d) {
  const W = 300, per = 60; let p = 'M10,60';
  for (let x = 0; x < W; x += per) { const hi = Math.max(1.5, d * per); p += ` L${10 + x},60 L${10 + x},14 L${f(10 + x + hi)},14 L${f(10 + x + hi)},60`; }
  return `<svg class="x13-sw" viewBox="0 0 320 78"><path d="${p} L${10 + W},60"/><text x="4" y="18">12</text><text x="4" y="64">0</text><text x="316" y="76" text-anchor="end">SW node</text></svg>`;
}
function cardBuck(api) {
  const d = VOUTS[vout] / 12, pp = perPhase();
  api.cardA('buck และเฟสของ VRM', 'D ≈ Vout ÷ Vin', `<div class="defs">${VOUTS.map((v, i) => `<button data-v="${i}" aria-pressed="${i === vout}">12 → ${v} V</button>`).join('')}</div>
    <div class="x13-big">D ≈ ${VOUTS[vout]} ÷ 12 = ${(d * 100).toFixed(1)}% <small>ตัวบนเปิด ${(d * 100).toFixed(1)}% ของรอบ ตัวล่างเปิดอีก ${(100 - d * 100).toFixed(1)}% ตัวล่างจึงร้อนที่สุด</small></div>
    ${swWave(d)}
    <label class="x13-sl">กระแสรวมของราง <input id="x13i" type="range" min="100" max="400" step="10" value="${itot}"> <b>${itot} A</b></label>
    <div class="defs" style="padding-top:0"><button id="x13dead" aria-pressed="${dead}">${dead ? 'เฟส 3 ตาย (ตามตัวอย่างในหนังสือ)' : 'ทุกเฟสปกติ'}</button></div>
    <p class="defnote">${itot} A ÷ ${dead ? 9 : 10} เฟสที่ยังทำงาน = <b>${pp.toFixed(1)} A ต่อเฟส</b>${dead ? ' VOUT ยังถูกต้อง เพราะอีก 9 เฟสแบกแทน จึงต้องดู IOUT รายเฟสด้วย' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (b) vout = +b.dataset.v; else if (e.target.closest('#x13dead')) dead = !dead; else return; cardBuck(api); phaseLabels(api, true); pmbus(api); };
  api.A.oninput = e => { if (e.target.id !== 'x13i') return; itot = +e.target.value; cardBuck(api); pmbus(api); document.getElementById('x13i').focus(); };
}
function pmbus(api) {
  const pp = perPhase();
  api.cardB('PMBus รายเฟส', 'ค่าในหนังสือเป็นตัวเลขสมมติ', `<div class="mes"><table class="x13-t"><thead><tr><th>เฟส</th><th>IOUT</th><th>TEMP</th><th>อ่านว่า</th></tr></thead><tbody>${IO.map((a, i) => {
    const io = dead ? (i === 3 ? 0.2 : a * itot / 400) : pp, t = dead ? TP[i] : (i === 8 ? 98 : 71);
    const note = dead && i === 3 ? api.res('เฟสตาย', 'bad') : t > 90 ? api.res('ร้อนผิดปกติ', 'may') : api.res('ปกติ', 'ok');
    return `<tr class="${dead && i === 3 ? 'bad' : ''}"><td>${i}</td><td>${io.toFixed(1)} A</td><td>${t} °C</td><td>${note}</td></tr>`; }).join('')}</tbody></table></div>`);
}
function cardIr(api) {
  const r = ir(), within = Math.abs(r.chip - 0.8) * 1000 <= 24;
  api.cardA('แรงดันตกบนทองแดง', 'ขาไปและขากลับรวมกัน', `<label class="x13-sl">กระแสโหลด <input id="x13l" type="range" min="0" max="400" step="10" value="${iload}"> <b>${iload} A</b></label>
    <label class="x13-sl">บอร์ดร้อนขึ้น <input id="x13t" type="range" min="0" max="60" step="5" value="${dT}"> <b>+${dT} °C</b></label>
    <div class="defs" style="padding-top:0"><button id="x13s" aria-pressed="${sense}">${sense ? 'remote sense: เปิด' : 'remote sense: ปิด'}</button></div>
    <div class="x13-kv"><span>R ทางเดินไฟ</span><b>${R0} × (1 + 0.004 × ${dT}) = ${r.r.toFixed(4)} mΩ</b>
    <span>แรงดันตก</span><b>${iload} A × ${r.r.toFixed(4)} mΩ = ${r.d.toFixed(1)} mV</b>
    <span>ขา VRM</span><b>${r.vrm.toFixed(4)} V</b>
    <span>ที่ชิป</span><b>${r.chip.toFixed(4)} V ${api.res(within ? 'อยู่ในงบ ±24 mV' : 'เกินงบ ±24 mV', within ? 'ok' : 'bad')}</b></div>
    <p class="defnote">งบ ±24 mV คือ 3% ของ 0.8 V และต้องแบ่งให้ ripple แรงดันตกตอนกระชาก และ IR drop ใช้ร่วมกัน ${sense ? 'remote sense ทำให้ VRM ยกแรงดันที่ขาตัวเองขึ้น จนชิปได้ 0.800 V พอดี' : 'ถ้าไม่มี remote sense แรงดันที่ตกบนทองแดงจะหายไปจากชิปทั้งหมด'}</p>`);
  api.A.oninput = e => { if (e.target.id === 'x13l') iload = +e.target.value; else if (e.target.id === 'x13t') dT = +e.target.value; else return; const id = e.target.id; cardIr(api); irScene(api); document.getElementById(id).focus(); };
  api.A.onclick = e => { if (!e.target.closest('#x13s')) return; sense = !sense; cardIr(api); irScene(api); };
}
function irScene(api) { const r = ir(); api.q('#tvrm').textContent = r.vrm.toFixed(3) + ' V'; api.q('#tchip').textContent = r.chip.toFixed(3) + ' V'; api.q('#sense').classList.toggle('on', sense); }
const CARDS = [cardSeq, cardDrop, cardBuck, cardIr];
function logReset(api, title, empty) { api.cardB(title, 'ลำดับเป็นตัวอย่าง', api.logTable(['#', 'ราง', 'สถานะ'], empty)); }

/* ---------- lab ---------- */
const POINTS = [
  {k: 'v54', n: 'แรงดัน 54 V', at: [5.5, 1.8], u: 'V'}, {k: 'pg1', n: 'PG ของ PSU', at: [4.9, 3.6], u: 'pg'},
  {k: 'v12', n: 'แรงดัน 12 V', at: [9.4, 1.8], u: 'V'}, {k: 'pg2', n: 'PG ของ IBC', at: [8.4, 3.8], u: 'pg'},
  {k: 'v33', n: 'แรงดัน 3.3 V', at: [10.3, 5.9], u: 'V'}, {k: 'pg3', n: 'PG ของ 3.3 V', at: [9.6, 6.4], u: 'pg'},
  {k: 'v08', n: 'แรงดัน 0.8 V', at: [14, 2.6], u: 'V'}];
const LB = {fault: 'aux', powered: false, meas: [], answered: null};
function labCard(api) {
  api.cardA('ไล่หาว่ารางไหนเป็นต้นเหตุ', LB.powered ? 'แตะจุดที่จะวัด' : 'กดจ่ายไฟก่อน', `<div class="defs">${POINTS.map((p, i) => `<button data-m="${i}" ${LB.powered ? '' : 'disabled'} aria-pressed="${LB.meas.includes(i)}">${p.n}</button>`).join('')}</div>
    <p class="defnote">ไล่จากบนลงล่าง คือวัด 54 V ก่อน แล้วค่อยวัด 12 V จากนั้นดูว่าตัวแปลงที่ไม่เริ่มกำลังรอ PG ของรางไหน</p>
    <div class="defs" style="padding-top:0">${FAULTS.slice(1).map(x => `<button data-a="${x.id}" ${LB.powered && LB.answered == null ? '' : 'disabled'}>ต้นเหตุ: ${E(x.n)}</button>`).join('')}</div>`);
  api.A.onclick = async e => {
    const m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]');
    if (m && !m.disabled) await measure(api, +m.dataset.m).catch(() => {});
    if (a && !a.disabled) { LB.answered = a.dataset.a; labCard(api); api.side(labSide(api)); }
  };
}
async function measure(api, i) {
  const p = POINTS[i], st = sim(LB.fault), v = st[p.k];
  await moveProbe(api, I.P(p.at[0], p.at[1], Z), 600);
  const txt = p.u === 'pg' ? (v ? 'PG สูง' : 'PG ต่ำ') : (v ? v.toFixed(v < 1 ? 3 : 1) + ' V' : '0.00 V');
  meter(api, p.u === 'pg' ? (v ? '3.30V' : '0.00V') : (v ? v.toFixed(v < 1 ? 3 : 1) + 'V' : '0.00V'));
  if (!LB.meas.includes(i)) LB.meas.push(i);
  api.log([LB.meas.length, E(p.n), api.res(txt, v ? 'ok' : 'bad')]);
  labCard(api);
}
function labSide(api) {
  const head = `<div class="blk stepc"><h3><i>?</i>บอร์ดจ่ายไฟแล้ว แต่ราง 0.8 V ไม่ขึ้น</h3><p>ระบบซ่อนจุดเสียไว้หนึ่งจุด ให้กด <b>จ่ายไฟ</b> แล้ววัดทีละจุดจากบนลงล่าง จากนั้นเลือกว่าต้นเหตุคืออะไร</p></div>`;
  if (LB.answered == null) return head + `<div class="blk"><div class="kv"><div>วัดไปแล้ว</div><div>${LB.meas.length} จุด</div></div></div>`;
  const ok = LB.answered === LB.fault, fx = FAULTS.find(x => x.id === LB.fault);
  return head + `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>ต้นเหตุจริงคือ <b>${E(fx.n)}</b> คุณวัดไป ${LB.meas.length} จุด</p></div>
    <div class="blk miss"><h4>ไล่แบบนี้</h4><ul><li>วัด 54 V ก่อน แล้วค่อยวัด 12 V</li><li>ถ้ารางบนขึ้นครบแต่ 0.8 V ไม่ขึ้น ให้ดูว่า VRM กำลังรอ PG ของรางไหนอยู่</li><li>ต้นเหตุอาจอยู่ที่ <b>รางอื่น</b> จึงไม่ควรโทษ VRM ทันที</li></ul></div>`;
}

/* ---------- lesson ---------- */
/* ---------- motion that follows the teacher: ambient flow + cue ring ---------- */
let GEN = 0, RING = null, AMBP = [], AMBO = {};
const kitPath = pts => {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  return {L, at(d) { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; }};
};
const kitPt = p => !p ? null : p.s ? p.s : I.P(p[0], p[1], p[2] ?? Z);
// keep relevant dots moving along screen paths for as long as the step plays (stops when the step changes)
function ambient(api, paths, opt = {}) {
  const g = ++GEN, els = api.qa('.amb'), t0 = performance.now();
  AMBP = paths.filter(p => p && p.length > 1).map(kitPath); AMBO = {n: 4, per: 2.8, ...opt};
  els.forEach(e => e.setAttribute('class', 'amb ' + (AMBO.cls || '')));
  (async () => {
    try {
      while (g === GEN) {
        const t = (performance.now() - t0) / 1000 * api.speed, np = AMBP.length;
        els.forEach((el, j) => {
          const p = np ? AMBP[j % np] : null, k = np ? Math.floor(j / np) : 0;
          if (!p || k >= AMBO.n) { el.setAttribute('opacity', 0); return; }
          const [x, y] = p.at(((t / AMBO.per + k / AMBO.n) % 1) * p.L);
          el.setAttribute('cx', x.toFixed(1)); el.setAttribute('cy', y.toFixed(1)); el.setAttribute('opacity', 1);
        });
        const r = api.q('#cring'), r2 = api.q('#cring2');
        if (RING && r) { const u = (t * .9) % 1; r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); r.setAttribute('opacity', 1);
          r2.setAttribute('cx', RING[0].toFixed(1)); r2.setAttribute('cy', RING[1].toFixed(1)); r2.setAttribute('r', (RING[2] + u * 22).toFixed(1)); r2.setAttribute('opacity', (1 - u).toFixed(2)); }
        await api.sleep(40);
      }
    } catch (e) { /* stopped */ }
  })();
}
function calm(api) { GEN++; RING = null; api.qa('.amb').forEach(e => e.setAttribute('opacity', 0)); ['#cring', '#cring2'].forEach(s => api.q(s)?.setAttribute('opacity', 0)); }
function ringAt(api, p, r = 18) { const q = kitPt(p); RING = q ? [q[0], q[1], r] : null; if (!q) ['#cring', '#cring2'].forEach(s => api.q(s)?.setAttribute('opacity', 0)); else api.q('#cring').setAttribute('r', r); }
const kitSVG = () => { let s = ''; for (let k = 0; k < 24; k++) s += '<circle class="amb" r="4.6" opacity="0"/>'; return s + '<circle id="cring2" class="cring2" r="18" opacity="0"/><circle id="cring" class="cring" r="18" opacity="0"/>'; };
const KITCSS = `#scene .amb{fill:#ffd23a;stroke:#7a5200;stroke-width:1;pointer-events:none}#scene .amb.b{fill:#4d8dff;stroke:#0b1a5e}#scene .amb.g{fill:#4fd18b;stroke:#0b3a1e}#scene .amb.r{fill:#ff6a5a;stroke:#7a1d1d}
#scene .cring{fill:none;stroke:#f0ac18;stroke-width:3.5;pointer-events:none}#scene .cring2{fill:none;stroke:#f0ac18;stroke-width:2;pointer-events:none}
`;
// called by the engine right before sentence i is read: point at what the sentence is about, and switch the flow to it
function kitCue(api, step, i, CUE, AMB) {
  const c = CUE[step]?.[i];
  if (c === undefined) return;
  const o = c && !Array.isArray(c) && !c.s ? c : {at: c};
  if ('at' in o) ringAt(api, o.at, o.r);
  if (o.flow) { const a = AMB[o.flow]; if (a) { const [paths, opt] = a(); AMBP = paths.filter(p => p && p.length > 1).map(kitPath); AMBO = {n: 4, per: 2.8, ...opt}; api.qa('.amb').forEach(e => e.setAttribute('class', 'amb ' + (AMBO.cls || ''))); } }
  if (o.pan) api.pan(kitPt(o.at)[0]);
  if (o.do) o.do(api);
}
function startAmb(api, key, AMB) { const a = AMB[key]; const [paths, opt] = a ? a() : [[], {}]; ambient(api, paths, opt); }

const phasePath = i => S2([[PH(i) + .3, .5], [PH(i) + .35, 1.35], [PH(i) + .35, 2.6]]);
const capPaths = () => [0, 1, 2, 3, 4].map(k => S2([[12.6 + k * 1.3, 8.5], [12.6 + k * 1.3, 7.2]]));
const AMB = {
  0: () => [[S2(PATH.ac), S2(PATH.p54), S2(PATH.p12)], {n: 3, per: 2.6}],
  1: () => [[S2(PATH.p12), ...[0, 2, 4, 6].map(j => S2([[10.8 + j * 1.2, 1.9], [10.8 + j * 1.2, 3.3]]))], {n: 3, per: 2.4}],
  2: () => [[0, 1, 2, 4, 5, 6, 7, 8, 9].map(phasePath), {n: 2, per: 1.8}],
  3: () => [capPaths(), {n: 2, per: 1.6, cls: 'b'}],
  pg: () => [[S2(PATH.pg1), S2(PATH.pg2), S2(PATH.pg3)], {n: 3, per: 2.4, cls: 'g'}],
  big: () => [[0, 1, 2, 3, 4, 5, 6, 7].map(j => S2([[10.8 + j * 1.2, 1.9], [10.8 + j * 1.2, 3.3]])), {n: 3, per: 1}],
  cap: () => [capPaths(), {n: 3, per: 1.2, cls: 'b'}],
  sense: () => [[S2(PATH.sense)], {n: 4, per: 3, cls: 'g'}],
  lab: () => [[S2(PATH.ac), S2(PATH.p54), S2(PATH.p12)], {n: 3, per: 2.6}]
};
const DMMS = {s: [91, 372]}, ASIC = [15.25, 5.8, Z + .8], PHC = i => [PH(i) + .35, 1.35, Z + .7];
const CUE = {
  0: [[-3.8, 3.8, 3.4], [2.5, 1.8, Z + 1.6], [7.7, 1.85, Z + .8], {at: [8.4, 4.3, Z], flow: 'pg'}, [10.8, 5.25, Z + .3], [7.5, 5.9, Z + .5], DMMS],
  1: [ASIC, [2.5, 1.8, Z + 1.6], [9.5, .9, Z], [9.5, .9, Z], {at: [15, 2.6, Z], flow: 'big'}, [15, 2.6, Z], PHC(5)],
  2: [PHC(0), PHC(0), PHC(0), PHC(5), PHC(3), [19.6, 2.3, Z], PHC(8), PHC(5)],
  3: [ASIC, {at: [15, 8.6, Z + .3], flow: 'cap'}, [15, 2.6, Z], [15, 2.6, Z], {at: [18.8, 4.0, Z], flow: 'sense'}, [19.6, 2.3, Z], [18.8, 4.0, Z], [19.6, 2.3, Z]],
  lab: [ASIC, [2.5, 1.8, Z + 1.6], DMMS, ASIC]
};

TDX.add({
  id: 'b1-13',
  title: 'รางไฟบนบอร์ด จาก PSU ถึงขาชิป',
  sub: 'ไฟเดินทางเป็นขั้นและลดแรงดันลงทีละช่วง ทุกช่วงมีจุดที่พังได้ เวลารางไม่ขึ้น งานของเราคือ **ไล่ power tree จากบนลงล่าง** จนเจอจุดที่หยุด',
  cap: 'ภาพแบบง่าย จำนวนรางและค่าที่อ่านเป็นตัวอย่าง ตัวเลข PMBus เป็นตัวเลขสมมติจากหนังสือ',
  alt: 'power tree จากแร็กผ่าน PSU IBC และ VRM หลายเฟส ไปถึงชิป ASIC พร้อมสาย PG',
  view: [1040, 600],
  css: `${KITCSS}#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

#scene .ft.pcb{fill:#1f6b3a}#scene .fl.pcb{fill:#14502b}#scene .fr.pcb{fill:#103f22}
#scene .rack{fill:#d9dcdf!important;stroke:#6b6f75!important}
#scene .psu{fill:#e3e6ea!important;stroke:#6b6f75!important}
#scene .grill{fill:none;stroke:#6b6f75;stroke-width:1.2}
#scene .mod{fill:#2f3439!important;stroke:#111!important}
#scene .ind{fill:#2f3439!important;stroke:#111!important;transition:fill .3s}
#scene .ind.cold{fill:#2f6fcf!important}#scene .ind.hot{fill:#c4363f!important}
#scene .smb{fill:#26282b!important;stroke:#111!important}
#scene .pkg{fill:#1d6a3a!important;stroke:#0b3a1e!important}
#scene .lid{fill:#c9ccd0!important;stroke:#6b6f75!important}
#scene .mlcc{fill:#b47a45!important;stroke:#7a4a22!important}
#scene .wt{font:700 12px var(--mono);fill:#fff}
#scene .silk{font:600 12px var(--mono);fill:#f4f6f0;paint-order:stroke;stroke:#0d2a17;stroke-width:3px;stroke-linejoin:round}
#scene .vt{font:700 13px var(--mono);fill:#ff9a8f;paint-order:stroke;stroke:#2a0d0d;stroke-width:3.5px;stroke-linejoin:round}
#scene .vt.g{fill:#8ff0a4;stroke:#0d2a17}
#scene .rl{fill:none;stroke:#b9bdc3;stroke-width:5;stroke-linejoin:round;transition:stroke .3s}
#scene .rl.on{stroke:var(--r)}
#scene .pl{fill:#b9bdc3;opacity:.35;transition:all .3s}#scene .pl.on{fill:var(--r);opacity:.22}
#scene .pg{fill:none;stroke:#b9bdc3;stroke-width:2;stroke-dasharray:6 4;transition:stroke .3s}
#scene .pg.on{stroke:var(--g);animation:x13d 1s linear infinite}
#scene .sns{fill:none;stroke:#b9bdc3;stroke-width:1.6}#scene .sns.on{stroke:var(--g)}
@keyframes x13d{to{stroke-dashoffset:-20}}
#scene .led{fill:#6b6f75}#scene .led.on{fill:var(--g)}
#scene .hlp{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:.85}
#scene .dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .dot.c{fill:var(--blue);stroke:#0b1a5e}
#scene .phl{opacity:0;transition:opacity .3s}#scene .phl text{font:600 10.5px var(--mono);fill:#fff;paint-order:stroke;stroke:#1a1a1a;stroke-width:3px;stroke-linejoin:round}
#scene .phl .tp{fill:#e8892b}#scene .phl.hot .tp{fill:var(--r);font-weight:700}#scene .phl.cold .io{fill:var(--r);font-weight:700}
#scene .dmm{fill:#f0c419!important;stroke:#7a5200!important}
#scene .lcd{font:700 28px var(--mono);fill:#1b1d20}#scene .lcdm{font:600 12px var(--mono);fill:#1b1d20}
#scene .dmb{fill:#f0b323;stroke:#6b4a00;stroke-width:1.5}#scene .dmf{fill:#2b2e33}#scene .dml{fill:#c7d3bf;stroke:#111}#scene .dmk{fill:#55595f;stroke:#111}#scene .jack{fill:#111;stroke:#888}#scene .jack.r{fill:#b3261e}
#scene .lead0{fill:none;stroke:var(--r);stroke-width:2.2}
#scene .pb0{stroke:var(--r);stroke-width:5;stroke-linecap:round}#scene .tip{stroke:#8a8f95;stroke-width:2}
#scene #flash{fill:var(--y);opacity:0}
.x13-chain{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:4px 16px 12px;font:600 13px var(--mono)}
.x13-chain span{padding:4px 8px;border:1.5px solid var(--line)}
.x13-chain span.on{border-color:var(--g);background:var(--gsoft);color:var(--g)}
.x13-chain span.off{border-color:var(--r);background:var(--rsoft);color:var(--r)}
.x13-chain i{font-style:normal;color:var(--ink2)}
.x13-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x13-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x13-t td,.x13-t th{text-align:right}.x13-t td:first-child,.x13-t th:first-child{text-align:left}
.x13-big{font:600 22px/1.35 var(--mono);padding:8px 16px 2px;color:var(--blue)}
.x13-big small{display:block;font:500 13.5px var(--sans);color:var(--ink2)}
.x13-sw{display:block;width:100%;max-width:360px;margin:0 16px;height:auto}
.x13-sw path{fill:none;stroke:#e8892b;stroke-width:2.4}.x13-sw text{font:500 11px var(--mono);fill:var(--ink2)}
.x13-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;padding:6px 16px 10px;font-size:14px}
.x13-kv span{font:500 12.5px var(--mono);color:var(--ink2)}.x13-kv b{font:600 14px var(--mono)}
`,
  steps: [
    {t: 'power tree และ PG',
      p: 'ไฟจากแร็กเข้า `PSU` ได้ไฟตรง `54 V` จากนั้น `IBC` ลดเหลือ `12 V` แล้ว `VRM` ลดเหลือ `0.8 V` ให้ชิปสวิตช์ รางต้องขึ้น **ตามลำดับ** โดยตัวแปลงแต่ละตัวส่ง `PG` (power good) ไปบอกตัวถัดไป ถ้ารางไม่ขึ้น ให้ไล่จากบนลงล่างแล้วดูว่ากำลังรอ PG ของรางไหนอยู่',
      kv: [['ราง (rail)', 'เส้นไฟหนึ่งระดับแรงดัน เครื่องจริงมีหลายสิบราง'], ['PSU', 'ให้ 54 V และบางรุ่นให้ 12 V'], ['PG', 'สัญญาณที่บอกว่า "ไฟของฉันพร้อมแล้ว" ตัวถัดไปจะรอ PG ก่อนเริ่ม'], ['ต้นเหตุ', 'อาจอยู่ที่ **รางอื่น** เช่นราง 3.3 V ไม่ส่ง PG จึงทำให้ VRM 0.8 V ไม่เริ่ม']],
      mis: ['รางไม่ขึ้นแล้วโทษ VRM ทันที ทั้งที่ต้นเหตุอาจเป็นรางอื่นที่ไม่ส่ง PG จึงควร **ไล่ power tree จากบนลงล่าง** ก่อน'],
      q: {q: 'ราง 54 V และ 12 V ขึ้นครบ แต่ VRM 0.8 V ไม่เริ่ม ควรดูอะไรต่อ', o: ['เปลี่ยน VRM ทันที', 'ดูว่า VRM กำลังรอ PG ของรางไหนอยู่', 'เพิ่มแรงดัน 12 V'], a: 1, w: 'ตัวแปลงจะไม่เริ่มจนกว่าจะได้ PG จากรางก่อนหน้า ต้นเหตุจึงอาจอยู่ที่รางอื่น เช่นราง 3.3 V'},
      photos: [{"f": "psu_module_pulled.jpg", "t": "PSU ของเซิร์ฟเวอร์มีขั้วทองด้านบนสำหรับเสียบเข้าเครื่อง และมีด้ามจับใสกับสลักสีส้มอยู่ด้านล่าง"}],
      say: ['บนบอร์ดสวิตช์ ไฟไม่ได้มาถึงชิปในครั้งเดียว แต่เดินทางเป็นขั้นและลดแรงดันลงทีละช่วง',
        'เส้นไฟแต่ละระดับแรงดันเรียกว่าราง และเครื่องจริงมีหลายสิบราง',
        'ดูเส้นสีแดงที่ติดขึ้นทีละช่วง ไฟจากแร็กเข้า PSU ได้ 54 โวลต์ จากนั้น IBC ลดเหลือ 12 โวลต์',
        'รางต้องขึ้นตามลำดับ ตัวแปลงที่พร้อมแล้วจะส่งสัญญาณ PG หรือ power good ไปบอกตัวถัดไป เส้นประสีเขียวที่วิ่งอยู่คือ PG',
        'ราง 3.3 โวลต์ส่ง PG ไปให้ VRM แล้ว VRM จึงเริ่มจ่าย 0.8 โวลต์ให้ชิป',
        'ถ้าลองเลือกจุดเสียว่าราง 3.3 โวลต์ไม่ส่ง PG แล้วกดเล่นใหม่ จะเห็นว่า VRM ไม่เริ่มเลย ทั้งที่ตัว VRM เองไม่ได้เสีย',
        'สิ่งที่ต้องจำคือ เวลารางไม่ขึ้น ให้ไล่จากบนลงล่าง วัด 54 โวลต์ แล้ววัด 12 โวลต์ จากนั้นดูว่ากำลังรอ PG ของรางไหนอยู่']},
    {t: 'ทำไมต้องลดแรงดันใกล้ชิป',
      p: 'กำลังไฟเท่ากัน ถ้าส่งที่แรงดันต่ำ กระแสจะสูงตาม `I = P ÷ V` แรงดันที่ตกบนทางเดินไฟคือ `I × R` และความร้อนคือ `I × I × R` ชิปกิน 320 W บนทางเดินไฟ 1 mΩ ถ้าส่งที่ 0.8 V จะเสียแรงดันไปครึ่งหนึ่ง **VRM จึงต้องอยู่ชิดชิป** เพื่อให้ช่วงกระแสสูงสั้นที่สุด',
      kv: [['ส่งที่ 12 V', 'กระแสราว 27 A และแรงดันตกจนแทบมองไม่เห็น'], ['ส่งที่ 0.8 V', 'กระแส 400 A และแรงดันตก 0.4 V'], ['ความร้อน', 'โตตามกระแสยกกำลังสอง']],
      mis: ['วัดแรงดันที่ขา VRM แล้วคิดว่าชิปได้เท่านั้น ทั้งที่ช่วงกระแสสูงทำให้แรงดันตกก่อนถึงชิป'],
      q: {q: 'ชิปกิน 320 W ทางเดินไฟ 1 mΩ ถ้าส่งที่ 0.8 V แรงดันจะตกบนทางเดินไฟเท่าไร', o: ['ราว 27 mV', 'ราว 0.4 V', 'ราว 4 V'], a: 1, w: '320 ÷ 0.8 = 400 A และ 400 A × 1 mΩ = 0.4 V ซึ่งเท่ากับครึ่งหนึ่งของ 0.8 V'},
      photos: [{"f": "vrm.jpg", "t": "VRM บนเมนบอร์ดจริงวางชิดซ็อกเก็ตของ CPU และมีแผ่นระบายความร้อนสีทองครอบอยู่"}],
      say: ['ทีนี้มาดูว่าทำไมไม่ส่ง 0.8 โวลต์มาจาก PSU ตรง ๆ',
        'กำลังไฟเท่ากับแรงดันคูณกระแส ถ้าแรงดันต่ำ กระแสก็ต้องสูงขึ้นเพื่อให้ได้กำลังเท่าเดิม',
        'ตัวอย่างในหนังสือคือชิปกินไฟ 320 วัตต์ ถ้าส่งที่ 12 โวลต์ กระแสจะราว 27 แอมป์',
        'ดูจุดสีเหลืองบนเส้น 12 โวลต์ จุดมีไม่มากและวิ่งช้า แรงดันที่ตกบนทางเดินไฟหนึ่งมิลลิโอห์มจึงแค่ราว 27 มิลลิโวลต์',
        'ส่วนช่วงจาก VRM เข้าชิปที่ 0.8 โวลต์ กระแสสูงถึง 400 แอมป์ จุดบนแผ่นทองแดงจึงหนาแน่นและวิ่งเร็วกว่ามาก',
        'ถ้าทางเดินไฟยาวเท่ากัน 400 แอมป์จะทำให้แรงดันตก 0.4 โวลต์ หรือครึ่งหนึ่งของ 0.8 โวลต์ และความร้อนก็โตตามกระแสยกกำลังสอง',
        'สิ่งที่ต้องจำคือ VRM ต้องอยู่ชิดชิป เพื่อให้ช่วงที่กระแสสูงสั้นที่สุด']},
    {t: 'buck และเฟสของ VRM',
      p: 'VRM คือวงจร buck ที่สลับสวิตช์ตัวบนกับตัวล่างอย่างรวดเร็ว แล้วใช้ L กับ C เฉลี่ยให้เรียบ สัดส่วนเวลาที่ตัวบนเปิดคือ `D ≈ Vout ÷ Vin` = 0.8 ÷ 12 ≈ 6.7% ตัวล่างจึงเปิดเกือบตลอดและ **ร้อนที่สุด** ราง 400 A ต้องแบ่งเป็นหลาย **เฟส** เพราะเฟสหนึ่งรับได้ราว 50–90 A (ค่าสูงสุดตามแค็ตตาล็อก)',
      kv: [['SW node', 'กระโดดระหว่าง 0 กับ 12 V หลายแสนครั้งต่อวินาที'], ['ห้าม', 'ตัวบนกับตัวล่างเปิดพร้อมกัน'], ['เฟสตาย', '`IOUT` ของเฟสนั้นเกือบ 0 แต่ **VOUT ยังปกติ** และตัวเหนี่ยวนำเย็นกว่าเพื่อน'], ['ตัวเหนี่ยวนำร้อน', '`TEMP` ของเฟสนั้นสูง ให้สงสัยตัวเหนี่ยวนำหรือรอยบัดกรี']],
      mis: ['เห็น VOUT ถูกแล้วสรุปว่า VRM ดี ทั้งที่ **เฟสตายไปหนึ่งเฟส** แรงดันก็ยังถูกได้ จึงต้องดูกระแสและอุณหภูมิรายเฟสด้วย'],
      q: {q: 'log PMBus แสดงว่าเฟส 3 มี IOUT 0.2 A ส่วนเฟสอื่นราว 44 A และ VOUT ยังเป็น 0.8 V แปลว่าอะไร', o: ['VRM ปกติดี', 'เฟส 3 ตาย และเฟสอื่นแบกแทน', 'ชิปกินไฟน้อยลง'], a: 1, w: 'เฟสที่ไม่มีกระแสคือเฟสที่ตาย VOUT ยังถูกเพราะอีก 9 เฟสแบกกระแสแทน'},
      photos: [{"f": "buck_module.jpg", "t": "โมดูล buck นี้มีขดลวดทองแดงพันแกนสีเหลืองเป็นตัวเหนี่ยวนำ และมีตัวเก็บประจุ 220 µF ทั้งฝั่งเข้าและฝั่งออก"}, {"f": "vrm.jpg", "t": "ก้อนสีดำที่เรียงเป็นแถวข้างแผ่นระบายความร้อนสีทองคือตัวเหนี่ยวนำของแต่ละเฟส"}],
      say: ['VRM ใช้วงจรที่เรียกว่า buck มีสวิตช์สองตัว ตัวบนกับตัวล่าง ที่ผลัดกันเปิดอย่างรวดเร็ว',
        'จุดกลางระหว่างสองสวิตช์เรียกว่า SW node มันกระโดดระหว่างศูนย์กับ 12 โวลต์หลายแสนครั้งต่อวินาที แล้วตัวเหนี่ยวนำกับตัวเก็บประจุจะเฉลี่ยให้เรียบ',
        'สัดส่วนเวลาที่ตัวบนเปิดประมาณเท่ากับ Vout หาร Vin ถ้า 12 ลงมา 0.8 โวลต์ ตัวบนจะเปิดแค่ราว 6.7 เปอร์เซ็นต์ ตัวล่างจึงเปิดเกือบตลอดและร้อนที่สุด',
        'ราง 0.8 โวลต์ที่ต้องจ่าย 400 แอมป์ จึงแบ่งเป็นหลายเฟส ดูก้อนดำที่เรียงอยู่ในภาพ ปกติหนึ่งก้อนคือตัวเหนี่ยวนำของหนึ่งเฟส',
        'ตัวเลขใต้แต่ละก้อนคือกระแสและอุณหภูมิที่อ่านผ่าน PMBus เฟส 3 มีกระแสแค่ 0.2 แอมป์และเย็นกว่าเพื่อน แปลว่าเฟสนี้ตาย',
        'แต่แรงดันขาออกยังเป็น 0.8 โวลต์ตามปกติ เพราะอีก 9 เฟสแบกกระแสแทน เฟสละราว 44 แอมป์',
        'ส่วนเฟส 8 ร้อนถึง 98 องศา ให้สงสัยตัวเหนี่ยวนำหรือรอยบัดกรีของเฟสนั้น',
        'สิ่งที่ต้องจำคือ แรงดันถูกอย่างเดียวยังไม่พอ ต้องดูกระแสและอุณหภูมิรายเฟสด้วย']},
    {t: 'decoupling และแรงดันตกบนทองแดง',
      p: 'เวลาชิปกระชากกระแสในระดับนาโนวินาที VRM ตามไม่ทัน ตัวเก็บประจุที่ **วางชิดชิปเป็นร้อยตัว** จึงต้องจ่ายแทนก่อน ส่วนทองแดงก็มีความต้านทาน แรงดันตกต้องคิด **ทั้งขาไปและขากลับ** และ `remote sense` ช่วยให้ VRM วัดแรงดันที่ชิปได้ตรง งบทั้งหมดของราง 0.8 V คือ **±24 mV**',
      kv: [['V = L × di/dt', 'ทางเดินกระแสเป็นวงและมี L แฝง วงยิ่งยาว แรงดันยิ่งตก'], ['`DC bias`', 'MLCC มีค่า C ลดลงเมื่อมีแรงดันคร่อม และ ICT ที่วัดตอนไม่มีไฟ **มองไม่เห็น**'], ['IR drop', '400 A × 0.06 mΩ = 24 mV และร้อนขึ้น 1 °C R เพิ่มราว 0.4%'], ['งบ ±24 mV', 'คือ 3% ของ 0.8 V ใช้ร่วมกันทั้ง ripple แรงดันตกตอนกระชาก และ IR drop']],
      mis: ['วัดที่ขา VRM ได้ 0.826 V แล้วแจ้งว่าเกิน ทั้งที่เกณฑ์ใช้กับ **จุดที่ชิป** ทุกเกณฑ์ต้องระบุจุดวัด', 'วัด ripple ด้วยสายกราวด์ยาวแล้วเห็นหนามปลอม ควรใช้สปริงกราวด์ และตั้ง BW 20 MHz ถ้าสเปกกำหนด', 'ราง 0.8 V จ่ายหลายร้อยแอมป์ แหวน นาฬิกา หรือไขควงที่ลัดนิดเดียวก็เกิดประกายไฟได้ และในเครื่องยังมี 12 V กับ 54 V'],
      q: {q: 'มี remote sense และกระแส 400 A บนทางเดินไฟ 0.06 mΩ ถ้าวัดที่ขา VRM จะได้ราวเท่าไร', o: ['0.800 V', '0.824 V', '0.776 V'], a: 1, w: 'remote sense ทำให้ VRM ยกแรงดันที่ขาตัวเองขึ้น 24 mV เพื่อให้ที่ชิปได้ 0.800 V พอดี จึงต้องดูว่าเกณฑ์ใช้กับจุดไหน'},
      photos: [{"f": "mlcc_on_pcb.jpg", "t": "MLCC สีน้ำตาลแบบนี้คือชนิดที่วางชิดชิปเป็นร้อยตัว เพื่อจ่ายกระแสตอนชิปกระชาก"}],
      say: ['ชิปสวิตช์ไม่ได้กินไฟคงที่ บางช่วงมันกระชากกระแสเพิ่มขึ้นในระดับนาโนวินาที',
        'VRM ตอบสนองได้ในระดับไมโครวินาที ซึ่งช้ากว่ามาก ตัวเก็บประจุที่วางชิดชิปเป็นร้อยตัวจึงต้องจ่ายแทนในช่วงนั้น ดูจุดสีน้ำเงินที่วิ่งจากตัวเก็บประจุเข้าชิป',
        'อีกเรื่องคือแผ่นทองแดงเองก็มีความต้านทาน แรงดันตกต้องคิดทั้งขาไปและขากลับ',
        'ตัวอย่างในหนังสือคือ 400 แอมป์ คูณ 0.06 มิลลิโอห์ม ได้ 24 มิลลิโวลต์ และถ้าบอร์ดร้อนขึ้นหนึ่งองศา ความต้านทานจะเพิ่มราว 0.4 เปอร์เซ็นต์',
        'สายเส้นเล็กสีเขียวที่ลากจากชิปกลับไปที่ VRM คือ remote sense มันแทบไม่มีกระแส จึงวัดแรงดันที่ชิปได้ตรง',
        'ด้วย remote sense VRM จะยกแรงดันที่ขาตัวเองขึ้นเป็น 0.824 โวลต์ เพื่อให้ที่ชิปได้ 0.800 โวลต์พอดี',
        'งบทั้งหมดของราง 0.8 โวลต์คือบวกลบ 24 มิลลิโวลต์ หรือสามเปอร์เซ็นต์ และต้องแบ่งให้ ripple แรงดันตกตอนกระชาก และแรงดันตกบนทองแดงใช้ร่วมกัน',
        'สิ่งที่ต้องจำคือ ทุกเกณฑ์ต้องระบุจุดวัด ถ้าวัดที่ขา VRM ได้ 0.826 โวลต์ ไม่ได้แปลว่าชิปได้แรงดันเกิน']}
  ],
  draw(api) {
    I = api.iso(K, 400, 112);
    const {box, fy, fx, top, text, P, pts} = I;
    let s = I.grid(-6, 23, -2, 11);
    s += box(0, 0, 0, 21, 9.2, Z, 'pcb');
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="hlp" id="h${id}" points="${pts([[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]])}"/>`;
    const pl = (id, a, c = 'rl') => `<polyline class="${c}" id="${id}" points="${pts(a.map(([x, y]) => [x, y, Z + .02]))}"/>`;
    s += hlp('seq', -.4, -.4, 21.2, 9.4) + hlp('vrm', 9.8, -.3, 20.6, 2.2) + hlp('chip', 10, 2.2, 20.6, 8.9);
    // power plane 0.8 V
    s += `<polygon class="pl" id="plane" points="${pts([[10.3, 1.85, Z + .01], [20.3, 1.85, Z + .01], [20.3, 3.3, Z + .01], [10.3, 3.3, Z + .01]])}"/>`;
    for (const k of ['p54', 'p12', 'aux', 'p33']) s += pl(k, PATH[k]);
    for (const k of ['pg1', 'pg2', 'pg3']) s += pl(k, PATH[k], 'pg');
    s += pl('sense', PATH.sense, 'sns');
    // AC rack
    s += box(-5, 2.6, 0, 2.4, 2.4, 3.4, 'rack') + fy(5.0, -4.7, -2.9, .5, 3.0, 'lt');
    for (let k = 0; k < 4; k++) s += fy(5.0, -4.5, -3.1, .8 + k * .55, 1.1 + k * .55, 'dk');
    s += `<polyline class="rl on" id="ac" points="${pts([[-2.6, 3.8, 1.2], [-1, 2.4, .6], [.5, 1.8, Z + .5]])}"/>`;
    s += text(-3.8, 3.8, 3.4, 'AC แร็ก', 'nm', -12);
    // PSU
    s += box(.5, .5, Z, 4, 2.6, 1.6, 'psu') + fx(4.5, .8, 2.8, Z + .2, Z + 1.4, 'lt');
    { const [gx, gy] = P(4.5, 1.8, Z + .8); s += `<circle class="grill" cx="${f(gx)}" cy="${f(gy)}" r="15"/><circle class="grill" cx="${f(gx)}" cy="${f(gy)}" r="9"/><line class="grill" x1="${f(gx - 15)}" y1="${f(gy)}" x2="${f(gx + 15)}" y2="${f(gy)}"/><line class="grill" x1="${f(gx)}" y1="${f(gy - 15)}" x2="${f(gx)}" y2="${f(gy + 15)}"/>`; }
    { const [lx, ly] = P(1.0, 3.1, Z + 1.2); s += `<circle class="led" id="ledpsu" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`; }
    s += text(2.5, 1.8, Z + 1.6, 'PSU', 'nm', -8);
    // IBC
    s += box(6.5, .9, Z, 2.4, 1.9, .8, 'mod') + text(7.7, 1.85, Z + .8, 'IBC', 'wt', 4);
    { const [lx, ly] = P(8.6, 2.8, Z + .6); s += `<circle class="led" id="ledibc" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`; }
    // aux converter
    s += box(6.5, 5.2, Z, 2.0, 1.4, .5, 'mod') + text(7.5, 5.9, Z + .5, '3.3 V', 'wt', 4) + text(7.5, 6.6, Z, 'ตัวแปลงอื่น', 'silk', 24);
    { const [lx, ly] = P(8.3, 6.6, Z + .4); s += `<circle class="led" id="ledaux" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`; }
    // VRM controller
    s += box(10.2, 4.7, Z, 1.2, 1.1, .3, 'smb') + text(10.8, 5.25, Z + .3, 'VRM ctrl', 'silk', 4);
    { const [lx, ly] = P(11.3, 5.8, Z + .3); s += `<circle class="led" id="ledvrm" cx="${f(lx)}" cy="${f(ly)}" r="4"/>`; }
    // phases
    for (let i = 0; i < 10; i++) {
      s += box(PH(i), .25, Z, .6, .45, .25, 'smb') + box(PH(i) - .05, .95, Z, .8, .8, .7, 'ind');
      const [tx, ty] = P(PH(i) + .35, 1.35, Z + .7);
      s += `<g class="phl" transform="translate(${f(tx)},${f(ty - 30)})"><text class="io" x="0" y="-12" text-anchor="middle">44 A</text><text class="tp" x="0" y="1" text-anchor="middle">71°</text></g>`;
      s += text(PH(i) + .35, 1.75, Z, String(i), 'silk', 14);
    }
    s += text(15.2, 0, Z + .7, 'VRM 10 เฟส', 'nm', -24);
    // ASIC + decoupling caps
    s += box(12, 3.4, Z, 6.5, 4.8, .45, 'pkg') + box(12.9, 4.2, Z + .45, 4.7, 3.2, .35, 'lid') + text(15.25, 5.8, Z + .8, 'ASIC', 'nm', 4);
    for (let k = 0; k < 14; k++) s += box(12.2 + k * .44, 8.35, Z, .3, .5, .25, 'mlcc');
    s += text(13.5, 9.2, Z, 'C ชิดชิป (decoupling)', 'silk', 30);
    // voltage tags
    const vt = (id, x, y, txt, c = 'vt') => { const [a, b] = P(x, y, Z); return `<text class="${c}" id="${id}" x="${f(a)}" y="${f(b - 8)}" text-anchor="middle">${txt}</text>`; };
    s += vt('t54', 5.5, 1.4, '54 V') + vt('t12', 9.5, .9, '12 V') + vt('t33', 9.3, 5.3, '3.3 V') + vt('t08', 11, 2.6, '0.8 V');
    s += vt('tvrm', 20.4, 2.6, '0.824 V', 'vt g') + vt('tchip', 18.8, 4.0, '0.800 V', 'vt g');
    // meter + probe
    { const x = 16, y = 330, w = 150, h = 180;
      s += `<g><rect class="dmb" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/><rect class="dmf" x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="8"/><rect class="dml" x="${x + 18}" y="${y + 18}" width="${w - 36}" height="52" rx="4"/>
        <text class="lcd" id="dmm" x="${x + w - 26}" y="${y + 56}" text-anchor="end">----</text><text class="lcdm" x="${x + 24}" y="${y + 30}">DC V</text>
        <circle class="dmk" cx="${x + w / 2}" cy="${y + 112}" r="24"/><line x1="${x + w / 2}" y1="${y + 112}" x2="${x + w / 2 + 13}" y2="${y + 95}" stroke="#fff" stroke-width="3"/>
        <circle class="jack" cx="${x + 30}" cy="${y + h - 22}" r="7"/><circle class="jack r" cx="${x + w - 30}" cy="${y + h - 22}" r="7"/></g>
        <text class="sb" x="${x + w / 2}" y="${y - 8}" text-anchor="middle">มิเตอร์ (ขั้วดำต่อ GND)</text>`;
      JACK = [x + w - 30, y + h - 22]; }
    { const [cx, cy] = P(15.25, 5.8, Z + .8); s += `<circle id="flash" cx="${f(cx)}" cy="${f(cy)}" r="60"/>`; }
    for (let k = 0; k < 40; k++) s += `<circle class="dot" r="4"/>`;
    s += `<path class="lead0" id="ld"/><g id="pr"><line class="tip" x1="0" y1="0" x2="3" y2="-10"/><line class="pb0" x1="3" y1="-10" x2="9" y2="-34"/></g>`;
    return s + kitSVG();
  },
  init(api) { probe(api, home()); api.svg.onclick = null; },
  before(api, k) { calm(api);
    api.chip(null); hl(api, ''); dotsOff(api); probe(api, home()); meter(api, '----');
    api.q('#flash').style.opacity = 0;
    rails(api, k === 0 ? OFF : sim('none'));
    phaseLabels(api, k === 2);
    api.q('#tvrm').style.opacity = api.q('#tchip').style.opacity = k === 3 ? 1 : 0; if (k === 3) irScene(api); else api.q('#sense').classList.remove('on');
    if (k === 0) logReset(api, 'ลำดับที่รางขึ้น', 'กด PLAY เพื่อจ่ายไฟ');
    if (k === 1) logReset(api, 'สิ่งที่เห็นบนทางเดินไฟ', 'กด PLAY');
    if (k === 2) pmbus(api);
    if (k === 3) logReset(api, 'แรงดันที่จุดต่าง ๆ', 'กด PLAY');
  },
  step(api, k) { CARDS[k](api); },
  cue(api, step, i) { kitCue(api, step, i, CUE, AMB); },
  async play(api, k) { startAmb(api, k, AMB);
    const P = (x, y, z = Z) => I.P(x, y, z);
    if (k === 0) {
      hl(api, 'seq'); const st = sim(fault), cur = {...OFF}; let n = 0;
      const stage = async (key, label, at, ms, cls) => {
        if (!st[key]) { const [x, y] = P(...at); api.chip(x + 10, y - 60, `${label} ไม่ขึ้น ตัวถัดไปจึงไม่เริ่ม`, 'bad'); api.log([++n, E(label), api.res('ไม่ขึ้น', 'bad')]); return false; }
        cur[key] = st[key]; rails(api, cur); const [x, y] = P(...at); api.chip(x + 10, y - 60, label, cls); api.log([++n, E(label), api.res(key.startsWith('pg') ? 'ส่งแล้ว' : 'ขึ้นแล้ว', 'ok')]);
        await api.sleep(ms); return true;
      };
      rails(api, OFF); const [ax, ay] = P(-3.8, 3.8, 3.4); api.chip(ax + 10, ay - 30, 'ไฟ AC จากแร็กเข้า PSU'); await api.sleep(7000);
      const ok = await stage('v54', 'PSU จ่าย 54 V', [5.5, 1.8], 4500) && await stage('pg1', 'PSU ส่ง PG ให้ IBC', [4.9, 3.6], 4000)
        && await stage('v12', 'IBC จ่าย 12 V', [9.4, 1.8], 4000) && await stage('pg2', 'IBC ส่ง PG ให้ตัวแปลง 3.3 V', [8.4, 4.3], 3500)
        && await stage('v33', 'ราง 3.3 V ขึ้น', [10.3, 5.9], 3500) && await stage('pg3', 'ราง 3.3 V ส่ง PG ให้ VRM', [9.6, 6.4], 6000)
        && await stage('v08', 'VRM จ่าย 0.8 V ให้ชิป', [14, 2.6], 6000);
      if (!ok) await api.sleep(9000); else { const [x, y] = P(15, 5.8, Z + .8); api.chip(x, y - 50, 'ทุกรางขึ้นครบตามลำดับ'); await api.sleep(5000); }
    }
    if (k === 1) {
      hl(api, 'vrm');
      const [x1, y1] = P(9.9, .15); api.chip(x1 + 10, y1 - 50, `12 V ≈ ${(pw / 12).toFixed(0)} A จุดน้อย วิ่งช้า`);
      api.log(['1', '12 V', `${(pw / 12).toFixed(1)} A ตก ${(drop(12).dv * 1000).toFixed(1)} mV`]);
      await flow(api, [{pts: S2(PATH.p12), n: 4, rate: .6}], 22000);
      const [x2, y2] = P(15, 2.6); api.chip(x2 + 10, y2 - 50, `0.8 V ≈ ${(pw / .8).toFixed(0)} A จุดหนาแน่น วิ่งเร็ว`, 'bad');
      api.log(['2', '0.8 V', api.res(`${(pw / .8).toFixed(0)} A ตก ${(drop(.8).dv).toFixed(2)} V`, 'bad')]);
      const lanes = Array.from({length: 8}, (_, j) => ({pts: S2([[10.8 + j * 1.2, 1.9], [10.8 + j * 1.2, 3.3]]), n: 4, rate: 2.2}));
      await flow(api, [{pts: S2(PATH.p12), n: 4, rate: .6}, ...lanes], 18000);
      dotsOff(api); api.chip(x2 + 10, y2 - 50, 'VRM จึงต้องอยู่ชิดชิป'); await api.sleep(4000);
    }
    if (k === 2) {
      hl(api, 'vrm'); api.pan(P(15, 1)[0]); dead = true; cardBuck(api); phaseLabels(api, true); pmbus(api);
      const [x, y] = P(PH(3) + .35, 1.35, Z + .7);
      api.chip(x - 40, y - 80, 'สวิตช์บนและล่างผลัดกันเปิด SW node กระโดด 0 ถึง 12 V');
      const ph = i => ({pts: S2([[PH(i) + .3, .5], [PH(i) + .35, 1.35], [PH(i) + .35, 2.6]]), n: dead && i === 3 ? 0 : 3, rate: 1.2});
      await flow(api, Array.from({length: 10}, (_, i) => ph(i)), 16000);
      api.chip(x - 40, y - 80, 'เฟส 3 ไม่มีกระแสและเย็นกว่าเพื่อน = เฟสตาย', 'bad');
      await flow(api, Array.from({length: 10}, (_, i) => ph(i)), 14000);
      const [hx, hy] = P(PH(8) + .35, 1.35, Z + .7); api.chip(hx - 60, hy - 80, 'เฟส 8 ร้อน 98 °C ให้สงสัยตัวเหนี่ยวนำหรือรอยบัดกรี', 'may');
      await flow(api, Array.from({length: 10}, (_, i) => ph(i)), 12000);
      dotsOff(api);
    }
    if (k === 3) {
      hl(api, 'chip'); api.pan(P(15, 5)[0]);
      const [cx, cy] = P(15.25, 5.8, Z + .8), fl = api.q('#flash');
      api.chip(cx + 30, cy - 70, 'ชิปกระชากกระแสในระดับนาโนวินาที');
      await api.tween(1200, e => { fl.style.opacity = .35 * (1 - e); });
      await api.sleep(3000);
      api.chip(cx + 30, cy - 70, 'ตัวเก็บประจุชิดชิปจ่ายแทนก่อน VRM จะตามทัน');
      await flow(api, Array.from({length: 7}, (_, j) => ({pts: S2([[12.4 + j * .9, 8.5], [12.6 + j * .8, 6.2]]), n: 3, rate: 1.6, cls: 'c'})), 8000);
      dotsOff(api); api.log(['1', 'ชิปกระชาก', 'C ชิดชิปจ่ายแทน']);
      const r = ir();
      api.chip(cx + 30, cy - 70, `IR drop = ${iload} A × ${r.r.toFixed(3)} mΩ = ${r.d.toFixed(0)} mV`);
      await flow(api, Array.from({length: 8}, (_, j) => ({pts: S2([[10.8 + j * 1.2, 1.9], [10.8 + j * 1.2, 3.3]]), n: 3, rate: 1.6})), 12000);
      dotsOff(api); api.log(['2', 'ทองแดง', `ตก ${r.d.toFixed(1)} mV ขาไปและขากลับ`]);
      api.q('#sense').classList.add('on'); sense = true; irScene(api); cardIr(api);
      const [sx, sy] = P(11.6, 4.0); api.chip(sx + 10, sy - 50, 'remote sense วัดแรงดันที่ชิปแล้วส่งกลับให้ VRM');
      await api.sleep(9000);
      api.chip(sx + 10, sy - 50, `ขา VRM ${ir().vrm.toFixed(3)} V แต่ที่ชิปได้ ${ir().chip.toFixed(3)} V พอดี`);
      api.log(['3', 'ขา VRM', `${ir().vrm.toFixed(3)} V`]); api.log(['4', 'ที่ชิป', api.res(`${ir().chip.toFixed(3)} V`, 'ok')]);
      await api.sleep(12000);
    }
    api.chip(null); hl(api, '');
  },
  lab: {
    name: 'รางไม่ขึ้น ไล่หาต้นเหตุ', run: 'จ่ายไฟ',
    photos: [{"f": "dmm.jpg", "t": "มิเตอร์จริงต้องหมุนไปที่ V แบบ DC แล้วเสียบสายดำที่ช่อง COM และสายแดงที่ช่อง V"}],
    say: ['ในโหมดนี้ ระบบซ่อนจุดเสียไว้หนึ่งจุด แล้วราง 0.8 โวลต์ของชิปจะไม่ขึ้น',
      'กดจ่ายไฟก่อน แล้วดูว่าเส้นสีแดงหยุดที่ช่วงไหน',
      'จากนั้นแตะปุ่มวัดในการ์ด ให้เริ่มจาก 54 โวลต์ แล้วค่อยลงมาที่ 12 โวลต์ และ PG ของแต่ละราง',
      'เมื่อคิดว่ารู้แล้ว ให้เลือกต้นเหตุ ระบบจะบอกว่าถูกไหม และใช้การวัดไปกี่จุด'],
    enter(api) { calm(api);
      api.chip(null); hl(api, ''); dotsOff(api); probe(api, home()); meter(api, '----'); phaseLabels(api, false);
      api.q('#tvrm').style.opacity = api.q('#tchip').style.opacity = 0; rails(api, OFF);
      LB.fault = FAULTS[1 + Math.floor(Math.random() * 4)].id; LB.powered = false; LB.meas = []; LB.answered = null;
      api.cardB('ผลการวัด', 'แรงดันเทียบกับ GND', api.logTable(['#', 'จุดวัด', 'ได้'], 'กดจ่ายไฟ แล้วแตะจุดที่จะวัด'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) { startAmb(api, 'lab', AMB);
      if (LB.answered != null || LB.powered) { LB.fault = FAULTS[1 + Math.floor(Math.random() * 4)].id; LB.meas = []; LB.answered = null; api.cardB('ผลการวัด', 'แรงดันเทียบกับ GND', api.logTable(['#', 'จุดวัด', 'ได้'], 'แตะจุดที่จะวัด')); }
      LB.powered = false; rails(api, OFF); probe(api, home()); meter(api, '----'); labCard(api);
      const st = sim(LB.fault), cur = {...OFF};
      for (const key of ['v54', 'pg1', 'v12', 'pg2', 'v33', 'pg3', 'v08']) { if (!st[key]) break; cur[key] = st[key]; rails(api, cur); await api.sleep(600); }
      const [x, y] = I.P(14, 2.6, Z); api.chip(x, y - 50, 'ราง 0.8 V ไม่ขึ้น', 'bad');
      LB.powered = true; labCard(api); api.side(labSide(api));
    }
  }
});
}
