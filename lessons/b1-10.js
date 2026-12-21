/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 10 วัดบนบอร์ดจริง หาจุดวัด หาจุดลัด
   Facts: TestBench/handbook/summary/p10_onboard.py (+ standard bench practice: with a current-limited supply
   feeding a shorted rail, the voltage along the rail falls toward the short and stays flat past it)
   Real computation: reference-designator decoder; voltage drop between TPs → power in the part (ΔV × I);
   Ω rail→GND compared with a good board; mV along the rail = I × (R_short + copper from the point to the short)
   with copper R = 0.48 mΩ × length ÷ width; trace squares, drop, heat per cm and via arrays. */
{
const E = TDX.api.esc;
const RSQ = .48e-3;                       // Ω ต่อช่อง ทองแดง 1 oz (หน้า 10)
const fmV = v => Math.abs(v) >= 1 ? v.toFixed(2) + ' V' : (v * 1e3).toFixed(1) + ' mV';
const fO = r => r >= 1 ? +r.toPrecision(3) + ' Ω' : +(r * 1e3).toPrecision(3) + ' mΩ';

/* ---------- board: rail P3V3 positions in mm (ตัวอย่าง) ---------- */
const RAIL = {TP4: 0, C21: 10, TP5: 25, C22: 35, TP6: 50, U7: 60, TP7: 70, C24: 80, TP8: 90};
const RAILTP = ['TP4', 'TP5', 'TP6', 'TP7', 'TP8'];
const RX = mm => 2.0 + mm * .1, RY = -.4, RW = 1;   // rail width 1 mm (ตัวอย่าง)
const RSH = .18, ILIM = 1;                          // ความต้านทานจุดลัด และกระแสจำกัด (ตัวอย่าง)
const railV = (p, s) => ILIM * (RSH + RSQ * Math.max(0, RAIL[s] - RAIL[p]) / RW);
const railOhm = s => RSH + RSQ * RAIL[s] / RW;      // วัดจาก TP4 ลง GND
const GOOD_OHM = 85;                                 // บอร์ดดี (ตัวอย่าง)
const REF = {TP: 'จุดทดสอบ (test point)', R: 'ตัวต้านทาน', C: 'ตัวเก็บประจุ', L: 'ตัวเหนี่ยวนำ', D: 'ไดโอด', Q: 'ทรานซิสเตอร์', U: 'ชิป', J: 'ขั้วต่อ', F: 'ฟิวส์'};
function decode(s) {
  const m = String(s).trim().toUpperCase().match(/^(TP|[A-Z]+)(\d+)$/);
  if (!m) return {ok: false, t: 'ชื่อตำแหน่งต้องเป็นตัวอักษรตามด้วยตัวเลข เช่น R27'};
  return REF[m[1]] ? {ok: true, t: `${m[1]} คือ${REF[m[1]]} และ ${m[2]} คือเลขลำดับของตำแหน่งนั้น`} : {ok: false, t: `ตัวอักษร ${m[1]} ไม่อยู่ในรายการของหน้า 10 ให้ดูคำอธิบายในแบบวงจร หรือถามพี่ที่หน้างาน`};
}

/* ---------- scene ---------- */
let I, F;
const K = 46, MY = -4.8, MZ = 2.6, MX = 13.2;
const bez = (a, c1, c2, b, n = 22) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = p => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join(' L');
const PT = () => ({TP1: I.P(2.2, -3, .24), TP2: I.P(5.6, -3, .24), TP3: I.P(9.2, -2.2, .24),
  ...Object.fromEntries(RAILTP.map(t => [t, I.P(RX(RAIL[t]), RY, .24)])), GND: I.P(11.55, .85, .26), park: I.P(12.7, -4.3, .3)});
let probeAt = [0, 0];
function placeProbe(api, [x, y]) {
  api.at('#x10-pr', [x, y]);
  const [jx, jy] = F(1.75, 2.05);
  api.q('#x10-rl').setAttribute('d', dpath(bez([jx, jy], [jx, jy + 60], [x + 50, y - 130], [x + 4, y - 78])));
}
let PM = 0;   // newest probe move wins, so cue and play never fight over the probe
function probeTo(api, k, ms = 900) {
  const p1 = PT()[k], p0 = probeAt.slice(), id = ++PM; probeAt = p1;
  if (!ms) { placeProbe(api, p1); return Promise.resolve(); }
  return api.tween(ms, e => { if (id === PM) placeProbe(api, [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e - Math.sin(e * Math.PI) * 40]); });
}
let MV = {v: 0, u: '', m: 'V DC', d: 2}, MS = 0;
function meter(api, v, unit, mode) { api.q('.x10-ptr')?.setAttribute('transform', `rotate(${mode === 'Ω' ? 50 : -40} 1.2 1.45)`); api.q('#x10-rd').textContent = v; api.q('#x10-un').textContent = unit; api.q('#x10-md').textContent = mode; const n = parseFloat(v); if (!isNaN(n)) MV = {v: n, u: unit, m: mode, d: (String(v).split('.')[1] || '').length}; }
// the reading runs to its new value and wobbles a little before it settles, like a real meter
function settle(api, to, unit, mode, d = 2, ms = 1100, from = MV.u === unit ? MV.v : 0) {
  const id = ++MS;
  return api.tween(ms, (e, k) => { if (id !== MS) return; const v = from + (to - from) * e + (1 - k) * Math.sin(k * 22) * Math.abs(to - from) * .06; meter(api, (k < 1 ? v : to).toFixed(d), unit, mode); });
}
const talking = () => !!document.querySelector('#teach li.now');   // the teacher is still on a sentence
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
// current dots: all six ride one path, spaced evenly, for one lap of ms
function dots(api, pts, ms, n = 6) {
  const ds = api.qa('.x10-dot').slice(0, n); ds.forEach(d => d.style.opacity = 1);
  return api.tween(ms, (e, k) => ds.forEach((d, j) => api.at(d, ptAt(pts, (k + j / n) % 1))));
}
const hideDots = api => api.qa('.x10-dot').forEach(d => d.style.opacity = 0);
const FANP = () => [[.9, -3], [3.3, -3], [4.3, -3], [10.3, -3]].map(p => I.P(p[0], p[1], .3));
const RAILP = sh => [[1.3, RY], [RX(RAIL[sh]), RY], [RX(RAIL[sh]), -.1]].map(p => I.P(p[0], p[1], .3));
const TRACEP = () => [[4.3, -3], [10.3, -3]].map(p => I.P(p[0], p[1], .3));
// yellow ring that glides to whatever the teacher names
let RP = null;
function ring(api, xyz, ms = 650) {
  const g = api.q('#x10-ring');
  if (!xyz) { g.style.opacity = 0; RP = null; return Promise.resolve(); }
  const p1 = I.P(...xyz);
  g.style.opacity = 1; const p0 = RP || p1; RP = p1;
  return api.along(g, [p0, p1], ms);
}
function sqOn(api, n) { api.qa('.x10-sq').forEach((e, j) => e.classList.toggle('on', j < n)); }
const hl = (api, id) => api.qa('.x10-hl').forEach(e => e.classList.toggle('on', !!id && e.id === id));
const tpmark = (api, bad, good) => api.qa('.x10-tpm').forEach(e => { e.classList.toggle('bad', e.dataset.tp === bad); e.classList.toggle('good', e.dataset.tp === good); });
function hot(api, part) {
  const g = api.q('#x10-hot'); if (!part) { g.style.opacity = 0; return; }
  const pos = part === 'Q1' ? [3.8, -3, .5] : part === 'U7' ? [8, -1.2, .5] : [RX(RAIL[part]), -.1, .4];
  api.at(g, I.P(...pos)); g.style.opacity = 1;
}
async function spark(api, pt, ms = 1600) {
  const s = api.q('#x10-spk'); api.at(s, pt);
  await api.tween(ms, (e, k) => { s.style.opacity = k < 1 ? (Math.sin(k * 40) > -.2 ? 1 : .2) : 0; });
}
const SC = {amb: 'still', sh: 'C22', amp: 1, ms: 0};   // what play() keeps moving; cue() switches it
let CT = 0;                                              // newest cue wins
const chipXY = (x, y, z) => { const [a, b] = I.P(x, y, z); return [a - 70, b - 34]; };
const quiet = p => p && p.catch(() => {});

/* ---------- cards ---------- */
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
const row = (lab, html) => `<span>${lab}</span><div class="defs">${html}</div>`;
const SCH = `<svg class="x10-sch" viewBox="0 0 460 150" role="img" aria-label="แบบวงจรย่อของเส้นไฟพัดลม">
  <text x="8" y="44" class="r">P12V</text><line x1="52" y1="40" x2="150" y2="40" class="r"/>
  <rect x="150" y="24" width="56" height="32" class="b"/><text x="178" y="45" class="k">Q1</text>
  <line x1="206" y1="40" x2="380" y2="40" class="r"/><text x="250" y="30" class="r">P12V_FAN</text>
  <rect x="380" y="22" width="60" height="78" class="b"/><text x="410" y="66" class="k">J5</text><text x="410" y="118" class="g">พัดลม</text>
  <line x1="380" y1="86" x2="250" y2="86" class="u"/><text x="250" y="106" class="u">FAN_TACH</text>
  <circle cx="100" cy="40" r="8" class="tp"/><text x="100" y="20" class="k">TP1</text>
  <circle cx="300" cy="40" r="8" class="tp"/><text x="300" y="64" class="k">TP2</text>
  <circle cx="350" cy="86" r="8" class="tp"/><text x="350" y="112" class="k">TP3</text></svg>`;
const C0 = {pick: null, ref: 'R27'};
function card0(api) {
  const d = decode(C0.ref), why = {TP1: ['ยังไม่ใช่', 'bad', 'TP1 อยู่บนเส้น P12V ก่อน Q1 จึงบอกไฟขาเข้า ไม่ใช่ไฟพัดลม'],
    TP2: ['ถูก', 'ok', 'TP2 อยู่บนเส้นชื่อ P12V_FAN ซึ่งเป็นเส้นไฟของพัดลมโดยตรง'], TP3: ['ยังไม่ใช่', 'bad', 'TP3 อยู่ใกล้พัดลมที่สุด แต่อยู่บนเส้น FAN_TACH ซึ่งเป็นสัญญาณบอกรอบพัดลม ไม่ใช่เส้นไฟ']}[C0.pick];
  api.cardA('อ่านแบบวงจร หาจุดวัด', 'แบบวงจรตามหน้า 10', `${SCH}
    <p class="defnote">FCT ฟ้องว่าไฟพัดลมต่ำ เราควรวัดที่จุดไหน</p>
    <div class="defs" style="padding-top:0">${btns([['TP1', 'TP1'], ['TP2', 'TP2'], ['TP3', 'TP3']], C0.pick, 'tp')}</div>
    ${why ? `<p class="defnote">${api.res(why[0], why[1])} ${why[2]}</p>` : ''}
    <div class="x10-in"><label>ถอดชื่อตำแหน่ง<input id="x10-ref" value="${E(C0.ref)}" autocomplete="off" spellcheck="false"></label></div>
    <p class="defnote">${d.ok ? api.res('อ่านได้', 'ok') : api.res('ตรวจอีกครั้ง', 'may')} ${E(d.t)}${/^R932$/i.test(C0.ref.trim()) ? ' ถ้าแบบวงจรเขียน DNP ข้างชื่อนี้ แปลว่ารุ่นนี้ไม่ได้ใส่' : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tp) { C0.pick = b.dataset.tp; quiet(probeTo(api, C0.pick)); tpmark(api, C0.pick === 'TP2' ? null : C0.pick, C0.pick === 'TP2' ? 'TP2' : null); card0(api); }
  };
  api.A.oninput = e => { if (e.target.id !== 'x10-ref') return; C0.ref = e.target.value.slice(0, 8); const pos = e.target.selectionStart; card0(api); const el = document.getElementById('x10-ref'); el?.focus(); el?.setSelectionRange(pos, pos); };
  api.A.onchange = null;
}
const C1 = {v1: 11.3, v2: 9.8, i: 3, at: 'TP1'};
function card1(api) {
  const dv = C1.v1 - C1.v2, p = dv * C1.i;
  api.cardA('วัดรางเทียบ GND ไล่จากต้นทาง', 'สายดำหนีบ GND ไว้ตลอด', `<div class="x10-g">${row('สายแดงแตะ', btns([['TP1', 'TP1 ก่อน Q1'], ['TP2', 'TP2 หลัง Q1']], C1.at, 'at'))}</div>
    <label class="x10-sl"><span>TP1</span><input id="x10-v1" type="range" min="10" max="12" step=".05" value="${C1.v1}"><b>${C1.v1.toFixed(2)} V</b></label>
    <label class="x10-sl"><span>TP2</span><input id="x10-v2" type="range" min="8" max="12" step=".05" value="${C1.v2}"><b>${C1.v2.toFixed(2)} V</b></label>
    <label class="x10-sl"><span>กระแสพัดลม</span><input id="x10-i" type="range" min=".5" max="5" step=".5" value="${C1.i}"><b>${C1.i} A</b></label>
    <div class="x10-band"><div>แรงดันหายในช่วง Q1 = ${C1.v1.toFixed(2)} − ${C1.v2.toFixed(2)} = <b>${dv.toFixed(2)} V</b></div>
    <div>Q1 ร้อน = ${dv.toFixed(2)} V × ${C1.i} A = <b>${p.toFixed(2)} W</b></div>
    <div>${dv < -1e-9 ? 'TP2 สูงกว่า TP1 ให้ตรวจว่าแตะถูกจุด และสายดำยังหนีบ GND อยู่' : dv <= .05 + 1e-9 ? 'แรงดันหายน้อยมาก Q1 จึงไม่น่าใช่ต้นเหตุ ให้ไล่จุดถัดไป' : 'แรงดันหายในช่วงนี้ เราจึงต้องดูชิ้นส่วนในช่วง Q1'}</div></div>
    <p class="defnote">วงจรที่มีไฟ พี่ที่ได้รับอนุญาตเป็นคนวัด มือใหม่ฝึกกับวงจรฝึกโดยมีพี่เลี้ยง</p>`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b?.dataset.at) return; C1.at = b.dataset.at; quiet(probeTo(api, C1.at).then(() => meter(api, (C1.at === 'TP1' ? C1.v1 : C1.v2).toFixed(2), 'V', 'V DC'))); card1(api); };
  api.A.oninput = e => {
    const m = {'x10-v1': 'v1', 'x10-v2': 'v2', 'x10-i': 'i'}[e.target.id]; if (!m) return;
    C1[m] = +e.target.value; meter(api, (C1.at === 'TP1' ? C1.v1 : C1.v2).toFixed(2), 'V', 'V DC'); card1(api); document.getElementById(e.target.id)?.focus();
  };
  api.A.onchange = null;
}
const C2 = {sh: 'C22', bad: true};
function card2(api) {
  const r = C2.bad ? railOhm(C2.sh) : 84, ratio = GOOD_OHM / r;
  api.cardA('หาจุดลัดลง GND', 'ค่าโอห์มและ mV เป็นตัวอย่าง', `<div class="x10-g">${row('บอร์ด', btns([[1, 'บอร์ดที่ fail'], [0, 'บอร์ดที่ไม่ลัด']], +C2.bad, 'bd'))}${row('จุดลัดอยู่ที่', btns(['C21', 'C22', 'U7', 'C24'].map(x => [x, x]), C2.sh, 'sh'))}</div>
    <div class="x10-band"><div>ถอดไฟแล้ววัดราง P3V3 ได้ <b>0.00 V</b> จึงวัดโอห์มได้</div>
    <div>Ω ราง → GND บอร์ดนี้ <b>${fO(r)}</b> บอร์ดดี <b>${GOOD_OHM} Ω</b> ${C2.bad ? `ต่ำกว่า ${ratio.toFixed(0)} เท่า ${api.res('สงสัยลัด ห้ามจ่ายไฟเต็ม', 'bad')}` : api.res('ใกล้บอร์ดดี ไม่ลัด', 'ok')}</div></div>
    ${C2.bad ? `<p class="defnote">จ่ายไฟจำกัดกระแส ${ILIM} A แล้วไล่วัดแรงดันตามราง แรงดัน = ${ILIM} A × (${RSH} Ω + ลายทองแดงจากจุดนั้นถึงจุดลัด) โดยลายกว้าง ${RW} mm มี 0.48 mΩ ต่อ mm</p>
    <table class="x10-t"><tr><th>จุด</th><th>ห่างจาก TP4</th><th>อ่านได้</th></tr>${RAILTP.map(t => { const v = railV(t, C2.sh); return `<tr class="${RAIL[t] >= RAIL[C2.sh] ? 'flat' : ''}"><td>${t}</td><td>${RAIL[t]} mm</td><td>${(v * 1e3).toFixed(1)} mV</td></tr>`; }).join('')}</table>
    <p class="defnote">แรงดันลดลงเรื่อย ๆ จนถึงจุดลัด แล้วคงที่หลังจากนั้น เพราะไม่มีกระแสไหลต่อ จุดลัดจึงอยู่ระหว่างจุดสุดท้ายที่ยังลดลงกับจุดแรกที่เท่ากัน</p>` : '<p class="defnote">บอร์ดไม่ลัด ขั้นต่อไปคือให้พี่จ่ายไฟแล้วไล่ TP จากต้นทาง ว่าไฟหายในช่วงไหน</p>'}`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.bd) C2.bad = d.bd === '1'; if (d.sh) C2.sh = d.sh;
    meter(api, C2.bad ? railOhm(C2.sh).toFixed(3) : '84.0', 'Ω', 'Ω'); hot(api, C2.bad ? C2.sh : null); card2(api);
  };
  api.A.oninput = api.A.onchange = null;
}
const C3 = {L: 50, W: .25, I: 1, vias: 1};
function card3(api) {
  const sq = C3.L / C3.W, R = RSQ * sq, V = C3.I * R, P = C3.I * C3.I * R, pcm = C3.I * C3.I * RSQ * (10 / C3.W);
  api.cardA('แรงดันตกตามลายทองแดง', 'ทองแดง 1 oz ราว 0.48 mΩ ต่อช่อง', `
    <label class="x10-sl"><span>ยาว</span><input id="x10-L" type="range" min="5" max="100" step="5" value="${C3.L}"><b>${C3.L} mm</b></label>
    <label class="x10-sl"><span>กว้าง</span><input id="x10-W" type="range" min=".25" max="5" step=".25" value="${C3.W}"><b>${C3.W} mm</b></label>
    <label class="x10-sl"><span>กระแส</span><input id="x10-I" type="range" min="1" max="10" step="1" value="${C3.I}"><b>${C3.I} A</b></label>
    <div class="x10-band"><div>จำนวนช่อง = ${C3.L} ÷ ${C3.W} = <b>${+sq.toFixed(1)} ช่อง</b></div>
    <div>R = 0.48 mΩ × ${+sq.toFixed(1)} = <b>${fO(R)}</b></div>
    <div>แรงดันตก = ${C3.I} A × ${fO(R)} = <b>${fmV(V)}</b> และร้อนรวม ${P.toFixed(2)} W</div>
    <div>ร้อนต่อเซนติเมตร = <b>${pcm.toFixed(2)} W/cm</b> ${pcm >= 1 ? api.res('ไหม้ ลอก หรือขาดได้', 'bad') : ''}</div></div>
    <div class="x10-g">${row('via', btns([[1, '1 รู'], [4, '4 รู'], [10, '10 รู']], C3.vias, 'v'))}</div>
    <p class="defnote">via ${C3.vias} รูขนานกัน เหลือราว 1 mΩ ÷ ${C3.vias} = <b>${(1 / C3.vias).toFixed(2)} mΩ</b> ที่ ${C3.I} A จึงตก ${(C3.I / C3.vias).toFixed(2)} mV กระแสสูงจึงใช้ via หลายรูเป็นแผง</p>`);
  api.A.oninput = e => { const m = {'x10-L': 'L', 'x10-W': 'W', 'x10-I': 'I'}[e.target.id]; if (!m) return; C3[m] = +e.target.value; card3(api); document.getElementById(e.target.id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b?.dataset.v) return; C3.vias = +b.dataset.v; card3(api); };
  api.A.onchange = null;
}
const CARDS = [card0, card1, card2, card3];
function readout(api, rows, note = '') { api.cardB('มิเตอร์และผลที่จด', '', `<div class="x10-ro">${rows.map(([a, b]) => `<div>${a}</div><div>${b}</div>`).join('')}</div>${note}`); }

/* ---------- lab: board does not power up ---------- */
const CASES = {short: 'FCT ฟ้องว่า P3V3 ไม่ขึ้น และบอร์ดเปิดไม่ติด', q1: 'FCT ฟ้องว่า P12V_FAN ต่ำ', station: 'FCT ฟ้องว่า P3V3 ไม่ขึ้น และบอร์ดเปิดไม่ติด'};
const ACTS = [['repro', 'ทำให้ fail ซ้ำ: ย้ายสถานีและลอง golden'], ['off', 'ถอดไฟ แล้ววัด V ที่ราง P3V3'], ['ohm', 'วัด Ω ราง P3V3 ลง GND'], ['good', 'วัด Ω จุดเดียวกันบนบอร์ดดี'],
  ['full', 'จ่ายไฟเต็ม 12 V ลองดู'], ['cc', 'จ่ายไฟจำกัดกระแส แล้วส่องกล้องความร้อน'], ['mv', 'จ่ายไฟจำกัดกระแส แล้วไล่วัด mV ตามราง'], ['live', 'ให้พี่วัด TP1 และ TP2 ตอนมีไฟ']];
const SUS = [['C21', 'C21'], ['C22', 'C22'], ['U7', 'U7'], ['C24', 'C24'], ['Q1', 'Q1'], ['station', 'สถานีหรือ fixture'], ['fa', 'ส่ง FA']];
const LB = {kind: 'short', sh: 'C22', act: null, done: [], log: [], vzero: false, burnt: false, ans: null};
function labNew() {
  const k = ['short', 'short', 'q1', 'station'][Math.floor(Math.random() * 4)];
  Object.assign(LB, {kind: k, sh: ['C21', 'C22', 'U7', 'C24'][Math.floor(Math.random() * 4)], act: null, done: [], log: [], vzero: false, burnt: false, ans: null});
}
function labCard(api) {
  api.cardA('ใบซ่อม: บอร์ดตัวอย่าง', 'ทำตามลำดับหน้า 10', `<p class="defnote" style="margin-top:10px"><b>${CASES[LB.kind]}</b> ให้เลือกขั้นตอนทีละข้อ แล้วกดปุ่ม <b>ทำขั้นนี้</b> ด้านล่าง ผลจะถูกจดไว้ในการ์ดด้านขวา</p>
    <div class="defs x10-acts">${btns(ACTS.map(([k, t]) => [k, `${LB.done.includes(k) ? '✓ ' : ''}${t}`]), LB.act, 'act')}</div>
    <p class="defnote">เมื่อข้อมูลพอแล้ว ให้เลือกว่าสาเหตุอยู่ที่ไหน</p>
    <div class="defs" style="padding-top:0">${btns(SUS, LB.ans, 'ans')}</div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) { LB.act = d.act; labCard(api); return; }
    if (d.ans) { LB.ans = d.ans; labCard(api); api.side(labSide(api)); }
  };
  api.A.oninput = api.A.onchange = null;
}
function labLog(api) {
  api.cardB('ผลที่จด', `${LB.log.length} ขั้น`, LB.log.length ? `<table class="x10-t">${LB.log.map((r, i) => `<tr class="${r[2] || ''}"><td>${i + 1}</td><td>${E(r[0])}</td><td>${r[1]}</td></tr>`).join('')}</table>` : '<p class="defnote" style="margin-top:14px">ยังไม่ได้ทำขั้นไหน</p>');
}
function labSide(api) {
  if (!LB.ans) return `<div class="blk stepc"><h3><i>?</i>บอร์ดนี้เสียที่ไหน</h3><p>${CASES[LB.kind]} ให้ไล่ตามลำดับห้าขั้นของหน้า 10 แล้วเลือกสาเหตุเมื่อข้อมูลพอ</p></div>
    <div class="blk"><div class="kv"><div>1</div><div>ทำให้ fail ซ้ำ ย้ายสถานี ลอง golden</div><div>2</div><div>ถอดไฟ วัด V ให้เห็นศูนย์ แล้ววัด Ω รางลง GND</div><div>3</div><div>เทียบบอร์ดดี ถ้าต่ำกว่ามากแปลว่าสงสัยลัด และห้ามจ่ายไฟเต็ม</div><div>4</div><div>ถ้าไม่ลัด ให้ไล่ TP จากต้นทาง</div><div>5</div><div>ถ้ายังไม่เจอ ให้ส่ง FA</div></div></div>`;
  const has = k => LB.done.includes(k), idx = k => LB.done.indexOf(k), w = [], tip = [];
  const truth = LB.kind === 'short' ? LB.sh : LB.kind === 'q1' ? 'Q1' : 'station';
  if (LB.burnt) w.push('จ่ายไฟเต็มทั้งที่รางลัด <b>กระแสจึงไหลมากจนชิ้นไหม้</b> ขั้นนี้ห้ามทำเมื่อสงสัยลัด');
  if (has('ohm') && (!has('off') || idx('off') > idx('ohm'))) w.push('วัดโอห์มก่อนยืนยันว่า <b>V เป็นศูนย์</b> ซึ่งตัวเก็บประจุอาจยังมีไฟค้าง');
  if (LB.kind === 'short' && !(has('ohm') && has('good'))) w.push('ยังไม่ได้ <b>เทียบค่าโอห์มกับบอร์ดดี</b> รางของชิปใหญ่มีค่าต่ำเป็นปกติ จึงตัดสินจากเลขเดียวไม่ได้');
  if (LB.kind === 'short' && !(has('cc') || has('mv'))) w.push('ยังไม่ได้หาตำแหน่งจุดลัดด้วยวิธีที่อนุมัติ และยังไม่ได้วัดยืนยัน');
  if (LB.kind === 'short' && has('cc') && !has('mv')) tip.push('กล้องความร้อนชี้ตำแหน่งได้ แต่ควรวัดยืนยันด้วย ไม่ควรเชื่อภาพอย่างเดียว');
  if (LB.kind === 'q1' && !has('live')) w.push('ยังไม่ได้ไล่ TP จากต้นทาง จึงยังไม่รู้ว่าไฟหายในช่วงไหน');
  if (LB.kind === 'station' && !has('repro')) w.push('ยังไม่ได้ทำให้ fail ซ้ำบนสถานีอื่น จึงยังไม่รู้ว่าเสียที่บอร์ดหรือที่สถานี');
  if (!has('repro') && LB.kind !== 'station') tip.push('ควรเริ่มจากทำให้ fail ซ้ำก่อน เพื่อยืนยันว่าเสียที่บอร์ดจริง');
  if (has('full') && LB.kind !== 'short') tip.push('ครั้งนี้จ่ายไฟเต็มแล้วรอด เพราะบอร์ดไม่ลัด แต่ถ้ายังไม่ได้เช็กโอห์มเทียบบอร์ดดี ไม่ควรจ่ายไฟเต็ม');
  const ok = !w.length && LB.ans === truth, name = SUS.find(s => s[0] === truth)[1];
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'หาสาเหตุถูกและทำตามลำดับ' : LB.ans === truth ? 'สาเหตุถูก แต่ขั้นตอนยังไม่ครบ' : 'ยังไม่ใช่สาเหตุ'}</h3>
    <p>สาเหตุจริงของบอร์ดแผ่นนี้คือ <b>${E(name)}</b>${LB.ans === 'fa' ? ' ข้อมูลจากการวัดพอระบุตำแหน่งได้ จึงยังไม่ต้องส่ง FA' : ''}</p></div>
    ${w.length ? `<div class="blk miss"><h4>ต้องแก้</h4><ul>${w.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
    ${tip.length ? `<div class="blk"><ul>${tip.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p class="sample">ออกจากแล็บแล้วเข้าใหม่เพื่อสุ่มบอร์ดแผ่นใหม่</p></div>`;
}
async function labDo(api, a) {
  const k = LB.kind, sh = LB.sh, add = (t, r, c) => LB.log.push([t, r, c]), label = ACTS.find(x => x[0] === a)[1];
  if (LB.done.includes(a)) LB.done.splice(LB.done.indexOf(a), 1); LB.done.push(a);
  hot(api, null); hl(api, null);
  if (a === 'repro') add(label, k === 'station' ? 'สถานี 2 ผ่าน และ golden fail ที่สถานีเดิม <b>ปัญหาจึงอยู่ที่สถานี</b>' : 'สถานี 2 ก็ fail เหมือนเดิม และ golden ผ่านที่สถานีเดิม บอร์ดจึงเสียจริง');
  if (a === 'off') {
    await probeTo(api, 'TP4'); const v0 = k === 'short' ? .4 : 3.1;
    await api.tween(1800, e => meter(api, (v0 * (1 - e)).toFixed(2), 'V', 'V DC')); LB.vzero = true;
    add(label, `อ่านได้ ${v0.toFixed(1)} V ค้างอยู่ แล้วลดลงเหลือ <b>0.00 V</b>`);
  }
  if (a === 'ohm') {
    await probeTo(api, 'TP4'); const r = k === 'short' ? railOhm(sh) : 84; meter(api, r.toFixed(3), 'Ω', 'Ω');
    add(label, `<b>${fO(r)}</b>${LB.vzero ? '' : ' โดยยังไม่ได้ยืนยันว่า V เป็นศูนย์'}`, LB.vzero ? '' : 'warn');
  }
  if (a === 'good') { meter(api, GOOD_OHM.toFixed(1), 'Ω', 'Ω'); add(label, `บอร์ดดีอ่านได้ <b>${GOOD_OHM} Ω</b> ด้วยมิเตอร์เครื่องเดิมและวางสายแบบเดิม`); }
  if (a === 'full') {
    if (k === 'short') {
      LB.burnt = true; hot(api, sh); await spark(api, I.P(RX(RAIL[sh]), -.1, .4), 2000);
      add(label, '<b>เกิดประกายที่จุดลัด และชิ้นไหม้</b> ลายทองแดงร้อนจนอาจลอก', 'bad');
    } else add(label, k === 'q1' ? 'บอร์ดเปิดได้ แต่ FCT ยังฟ้อง P12V_FAN ต่ำ' : 'บอร์ดเปิดได้บนโต๊ะซ่อม', 'warn');
  }
  if (a === 'cc') {
    if (k === 'short') { hot(api, sh); add(label, `แหล่งจ่ายเข้า C.C. ที่ ${ILIM} A และกล้องเห็น <b>จุดร้อนที่ ${sh}</b> ต้องวัดยืนยันต่อ`); }
    else if (k === 'q1') { hot(api, 'Q1'); add(label, 'รางไม่ลัด แหล่งจ่ายไม่เข้า C.C. และกล้องเห็น Q1 อุ่นกว่าชิ้นอื่น'); }
    else add(label, 'รางไม่ลัด แหล่งจ่ายไม่เข้า C.C. และไม่พบจุดร้อนผิดปกติ');
  }
  if (a === 'mv') {
    if (k === 'short') {
      const out = [];
      for (const t of RAILTP) { await probeTo(api, t, 600); const v = railV(t, sh); meter(api, (v * 1e3).toFixed(1), 'mV', 'V DC'); out.push(`${t} ${(v * 1e3).toFixed(1)}`); await api.sleep(350); }
      add(label, out.join(', ') + ' mV');
    } else add(label, 'รางไม่ลัด แหล่งจ่ายไม่เข้า C.C. และราง P3V3 ขึ้นครบทุกจุด');
  }
  if (a === 'live') {
    const v2 = k === 'q1' ? 9.8 : 11.25;
    await probeTo(api, 'TP1'); meter(api, '11.30', 'V', 'V DC'); await api.sleep(700); await probeTo(api, 'TP2'); meter(api, v2.toFixed(2), 'V', 'V DC');
    add(label, `TP1 11.30 V และ TP2 ${v2.toFixed(2)} V หายในช่วง Q1 ${(11.3 - v2).toFixed(2)} V ที่ 3 A Q1 จึงร้อน <b>${((11.3 - v2) * 3).toFixed(2)} W</b>`);
  }
  labLog(api); labCard(api); if (LB.ans) api.side(labSide(api));
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-10',
  title: 'วัดบนบอร์ดจริง หาจุดวัด หาจุดลัด',
  sub: 'แบบวงจรเป็นแผนที่ และมิเตอร์เป็นเข็มทิศ เราหาจุดวัดจาก **ชื่อเส้น** ไล่วัดจาก **ต้นทาง** ไปทีละจุด และเมื่อสงสัยว่ารางลัดลง GND **ห้ามจ่ายไฟเต็ม** แต่ให้เทียบกับบอร์ดดีก่อนสรุป',
  cap: 'บอร์ด ตำแหน่งชิ้น ค่าโอห์ม และค่า mV ตามรางเป็นตัวอย่าง ส่วน TP1 11.3 V กับ TP2 9.8 V มาจากหน้า 10',
  alt: 'บอร์ดมีเส้นไฟ P12V ผ่าน Q1 ไปขั้วต่อพัดลม J5 และราง P3V3 มีตัวเก็บประจุกับชิป U7 มิเตอร์ต่อสายดำที่ GND และสายแดงแตะจุดทดสอบ',
  view: [1040, 540],
  css: `
#scene .x10-pcb{fill:#1f6b3a;stroke:#0f4524;stroke-width:1.2}
#scene .x10-silk{font:600 12px var(--mono);fill:#f4f6f2;paint-order:stroke;stroke:#0f2a1a;stroke-width:3.5px;stroke-linejoin:round}
#scene .x10-p1{fill:#c9ccd1}
#scene .fl.x10-dmm{fill:#d9a514;stroke:#8a6a10}#scene .fr.x10-dmm{fill:#b98a0c;stroke:#8a6a10}#scene .ft.x10-dmm{fill:#f2c230;stroke:#8a6a10}
#scene .x10-dmmp{fill:#2a2e35}#scene .x10-ptr{stroke:#f4f6f2;stroke-width:2.4;stroke-linecap:round}
#scene .x10-cu{fill:none;stroke:#7fc79a;stroke-width:4;stroke-linejoin:round;opacity:.85}
#scene .x10-tach{fill:none;stroke:#8fb8ff;stroke-width:2.6;stroke-dasharray:6 4}
#scene .x10-ic{fill:#1d2433;stroke:#0d1018}
#scene .x10-con{fill:#f4f1ea;stroke:#555}
#scene .x10-cap{fill:#9a6b44;stroke:#5a3c22}
#scene .x10-pad{fill:#d9b44a;stroke:#8a6a10}
#scene .x10-tpm.bad{fill:var(--r)}#scene .x10-tpm.good{fill:var(--g)}
#scene .x10-gp{fill:#222;stroke:#000}
#scene .x10-sq{fill:none;stroke:var(--y);stroke-width:1.4}
#scene .x10-net{font:600 12.5px var(--mono);fill:#e8ecef}
#scene .x10-netb{font:600 12.5px var(--mono);fill:#bcd4ff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round}
#scene .x10-face *{vector-effect:non-scaling-stroke}
#scene .x10-lcd{fill:#d7f0e3;stroke:var(--fs);stroke-width:1.4}
#scene text.x10-rd{font:700 22px var(--mono);fill:#1b3a2c}
#scene text.x10-un{font:700 14px var(--mono);fill:#1b3a2c}
#scene text.x10-md{font:700 12px var(--mono);fill:#2f6a50}
#scene text.x10-pl{font:600 12px var(--mono);fill:#f4f6f2}
#scene .x10-jr{fill:#d23a3a;stroke:var(--fs);stroke-width:1.4}#scene .x10-jb{fill:#222;stroke:var(--fs);stroke-width:1.4}
#scene .x10-kb{fill:#15171b;stroke:#4a4f58;stroke-width:1.4}
#scene .x10-lead{fill:none;stroke-width:3.4;stroke-linecap:round}#scene .x10-red{stroke:#d23a3a}#scene .x10-blk{stroke:#222}
#scene .x10-prb{fill:#d23a3a;stroke:var(--fs);stroke-width:1.4}#scene .x10-tip{fill:#c9ccd1;stroke:var(--fs)}
#scene .x10-clip{fill:#222;stroke:var(--fs)}
#scene .x10-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x10-hl.on{opacity:1}
#scene #x10-hot{opacity:0;transition:opacity .4s}
#scene .x10-h1{fill:#f2c14e;opacity:.35}#scene .x10-h2{fill:#e8892b;opacity:.55}#scene .x10-h3{fill:#d23a3a;opacity:.85}
#scene .x10-spk{fill:#ffd54a;stroke:#d23a3a;stroke-width:2}#scene #x10-spk{opacity:0}
#scene .x10-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene #x10-sqs{opacity:0;transition:opacity .3s}
#scene .x10-sq.on{fill:rgba(255,213,74,.5)}
#scene .x10-ring{fill:none;stroke:var(--y);stroke-width:3.4}
#scene .x10-heatl{fill:none;stroke:#e8572b;stroke-width:7;stroke-linecap:round;opacity:0}
#scene .x10-dnp{fill:none;stroke:#d9b44a;stroke-width:1.4;stroke-dasharray:3 2}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}#scene .sbw{font:600 12.5px var(--sans);fill:#fff}
.x10-sch{display:block;width:calc(100% - 32px);margin:10px 16px 0;background:var(--soft);border:1px solid var(--line2)}
.x10-sch text{font:600 12px var(--mono);text-anchor:middle;fill:var(--ink)}
.x10-sch text.r{fill:var(--r);text-anchor:start}.x10-sch text.u{fill:var(--blue);text-anchor:start}.x10-sch text.g{fill:var(--ink2)}
.x10-sch line.r{stroke:var(--r);stroke-width:3}.x10-sch line.u{stroke:var(--blue);stroke-width:2.4;stroke-dasharray:6 4}
.x10-sch rect.b{fill:#fff;stroke:var(--ink);stroke-width:1.6}.x10-sch circle.tp{fill:#fff;stroke:var(--g);stroke-width:2.4}
.x10-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x10-ro div{padding:7px 0;border-bottom:1px dashed var(--line2)}
.x10-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x10-sl{display:grid;grid-template-columns:86px 1fr 74px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x10-sl input{accent-color:var(--blue);width:100%}.x10-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x10-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:6px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x10-g .defs{padding:6px 16px 6px 10px}
.x10-in{padding:4px 16px 0}.x10-in label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.x10-in input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink);width:100%}
.x10-band{margin:0 16px 12px;padding:10px 12px;background:var(--soft);border:1px solid var(--line2);font-size:14px;display:grid;gap:4px}
.x10-t{width:calc(100% - 32px);margin:4px 16px 12px;border-collapse:collapse;font-size:13.5px}
.x10-t th,.x10-t td{padding:6px 8px;border-bottom:1px dashed var(--line2);text-align:left;vertical-align:top}
.x10-t th{font:500 12px var(--mono);color:var(--ink2)}.x10-t td:first-child{font:600 13px var(--mono)}
.x10-t tr.flat td{background:var(--gsoft)}.x10-t tr.bad td{background:var(--rsoft)}.x10-t tr.warn td{background:var(--soft)}
.x10-acts button{text-align:left}
`,
  steps: [
    {t: 'อ่านแบบวงจร หาจุดวัด',
      p: '`schematic` บอกว่า **อะไรต่อกับอะไร** และมีค่าเท่าไร แต่ไม่บอกตำแหน่ง ตำแหน่งดูจาก `layout` หรือตัวหนังสือบนบอร์ด (`silkscreen`) ชื่อตำแหน่งขึ้นต้นด้วยตัวอักษร เช่น R C L D Q U J F TP จุดวัดต้องหาจาก **ชื่อเส้น** ไม่ใช่จุดที่อยู่ใกล้ที่สุด และชิ้นที่เขียนว่า `DNP` คือรุ่นนี้ไม่ได้ใส่',
      say: ['เวลาต้องวัดบนบอร์ดจริง เราต้องรู้ก่อนว่าจะวัดที่จุดไหน และแผนที่ที่ใช้หาจุดคือแบบวงจร หรือ schematic',
        'แบบวงจรบอกว่าอะไรต่อกับอะไรและมีค่าเท่าไร แต่ไม่ได้บอกว่าชิ้นอยู่ตรงไหน ตำแหน่งต้องดูจาก layout หรือตัวหนังสือบนบอร์ดที่เรียกว่า silkscreen',
        'ชื่อชิ้นส่วนขึ้นต้นด้วยตัวอักษร เช่น R คือตัวต้านทาน C คือตัวเก็บประจุ Q คือทรานซิสเตอร์ U คือชิป J คือขั้วต่อ และ TP คือจุดทดสอบ',
        'ตัวอย่างนี้ FCT ฟ้องว่าไฟพัดลมต่ำ ดูจุดสีเหลือง ไฟ 12 โวลต์เข้าทาง J1 ผ่าน TP1 ผ่าน Q1 แล้วออกเป็นเส้นชื่อ P12V_FAN ไปที่ขั้วต่อพัดลม J5',
        'TP3 อยู่ใกล้พัดลมที่สุด แต่มันอยู่บนเส้น FAN_TACH ซึ่งเป็นสัญญาณบอกรอบพัดลม ไม่ใช่เส้นไฟ',
        'จุดที่ถูกคือ TP2 เพราะอยู่บนเส้นชื่อ P12V_FAN ซึ่งเป็นเส้นไฟของพัดลมโดยตรง',
        'ถ้าหาชิ้นไหนบนบอร์ดไม่เจอ ให้ดูว่าแบบวงจรเขียนว่า DNP หรือ DNI หรือไม่ ซึ่งแปลว่ารุ่นนี้ไม่ได้ใส่ชิ้นนั้น',
        'สิ่งที่ต้องจำคือ ให้หาจุดวัดจากชื่อเส้น ไม่ใช่จากจุดที่อยู่ใกล้ที่สุด'],
      kv: [['schematic', 'อะไรต่อกับอะไร ค่า ชื่อเส้น และ TP แต่ไม่บอกตำแหน่ง'], ['layout และ silkscreen', 'ตำแหน่งจริงและชื่อเช่น R932 แต่ไม่บอกค่า'], ['BOM', 'รุ่นเต็มและค่าของแต่ละตำแหน่ง'], ['DNP หรือ DNI', 'รุ่นนี้ไม่ได้ใส่ หาไม่เจอจึงเป็นเรื่องปกติ'], ['ชื่อเดียวกัน', 'เส้นที่ชื่อเดียวกันต่อถึงกัน แม้อยู่คนละหน้าของแบบวงจร']],
      mis: ['เลือก TP3 เพราะ **อยู่ใกล้** ทั้งที่อยู่บนเส้น FAN_TACH', 'หาชิ้น `DNP` ไม่เจอ แล้วแจ้งว่า **ชิ้นหาย**'],
      photos: [{f: 'pcb_silkscreen_designators.jpg', t: 'ดูตัวหนังสือสีขาวบนบอร์ด เช่น U4 U5 C4 R1 J1 F1 คือชื่อตำแหน่งที่ใช้เทียบกับแบบวงจร'}, {f: 'test_pad.jpg', t: 'วงสีแดงคือแผ่นทองแดงกลมเปล่า ๆ ไม่มีชิ้นวาง นี่คือจุดทดสอบที่ให้เข็มแตะ'}],
      q: {q: 'FCT ฟ้องว่า P12V_FAN ต่ำ ควรวัดที่จุดไหน', o: ['TP3 เพราะใกล้พัดลมที่สุด', 'TP2 ที่อยู่บนเส้นชื่อ P12V_FAN', 'TP1 เพราะอยู่ต้นทาง'], a: 1, w: 'จุดวัดต้องอยู่บนชื่อเส้นที่ฟ้อง TP3 อยู่บน FAN_TACH ส่วน TP1 อยู่ก่อน Q1 บนเส้น P12V'}},
    {t: 'วัดรางเทียบ GND ไล่จากต้นทาง',
      p: 'แรงดันของรางวัด **เทียบ GND** ให้หนีบสายดำที่ GND ก่อน แล้วใช้สายแดงแตะ TP ของราง ไล่จากต้นทางไปทีละจุด ตัวอย่างหน้า 10 คือ TP1 ก่อน Q1 ได้ 11.3 V และ TP2 หลัง Q1 ได้ 9.8 V แรงดันจึงหายไป 1.5 V และ Q1 ร้อน 1.5 V × 3 A = **4.5 W** ถ้าหายแค่ 0.05 V จะร้อนเพียง 0.15 W จึงไม่น่าใช่ต้นเหตุ',
      say: ['การวัดแรงดันของรางคือการวัดเทียบกับ GND เราจึงหนีบสายดำของมิเตอร์ที่ GND ก่อน แล้วใช้สายแดงแตะจุดทดสอบ',
        'ในงานจริง วงจรที่มีไฟ พี่ที่ได้รับอนุญาตเป็นคนวัด ส่วนมือใหม่ฝึกกับวงจรฝึกโดยมีพี่เลี้ยงอยู่ด้วย',
        'ดูภาพ สายแดงแตะ TP1 ซึ่งอยู่ก่อน Q1 มิเตอร์อ่านได้ 11.3 โวลต์',
        'จากนั้นย้ายไปแตะ TP2 ซึ่งอยู่หลัง Q1 มิเตอร์อ่านได้ 9.8 โวลต์ แรงดันจึงหายไป 1.5 โวลต์ในช่วง Q1',
        'พัดลมกินกระแส 3 แอมป์ Q1 จึงร้อน 1.5 คูณ 3 เท่ากับ 4.5 วัตต์ ช่วงนี้จึงเป็นช่วงที่ต้องดู',
        'ถ้าแรงดันหายเพียง 0.05 โวลต์ Q1 จะร้อนเพียง 0.15 วัตต์ ซึ่งไม่น่าใช่ต้นเหตุ เราจึงไล่จุดถัดไปแทน',
        'หลักคือไล่วัดจากต้นทางไปทีละจุด แรงดันหายไปในช่วงไหน ก็ดูชิ้นส่วนในช่วงนั้น',
        'สิ่งที่ต้องจำคือ หนีบสายดำที่ GND ไว้ตลอด แล้วไล่สายแดงจากต้นทางไปปลายทาง'],
      kv: [['สายดำ', 'หนีบ GND ไว้ตลอด'], ['TP1 → TP2', '11.3 V → 9.8 V หายไป 1.5 V'], ['กำลังใน Q1', '1.5 V × 3 A = 4.5 W'], ['หายแค่ 0.05 V', '0.05 V × 3 A = 0.15 W ไม่น่าใช่ต้นเหตุ'], ['วงจรมีไฟ', 'พี่ที่ได้รับอนุญาตเป็นคนวัด']],
      mis: ['วัดจุดปลายทางจุดเดียวแล้วสรุป โดย **ไม่ได้ไล่จากต้นทาง**', '**หนีบปากคีบที่ระนาบไฟตอนเปิดไฟ** ลัดนิดเดียวก็เกิดประกาย'],
      photos: [{f: 'multimeter_probes.jpg', t: 'สายแดงและสายดำมีปลายเข็มโลหะแหลม ใช้แตะจุดวัด และมีปลอกกันนิ้วไม่ให้เลื่อนไปโดนเข็ม'}, {f: 'alligator_clips.jpg', t: 'ปากคีบสีดำแบบนี้ใช้หนีบ GND ไว้ตลอด มือจะได้ว่างไว้ถือสายแดงไล่จุด'}],
      q: {q: 'TP1 ได้ 11.3 V และ TP2 ได้ 9.8 V พัดลมกิน 3 A ชิ้นในช่วงนี้ร้อนเท่าไร', o: ['0.15 W', '1.5 W', '4.5 W'], a: 2, w: 'แรงดันหาย 11.3 − 9.8 = 1.5 V คูณกระแส 3 A ได้ 4.5 W'}},
    {t: 'หาจุดลัดลง GND',
      p: 'ถอดไฟแล้ววัด **V ให้เห็นศูนย์ก่อน** เพราะตัวเก็บประจุอาจมีไฟค้าง จากนั้นวัด Ω รางลง GND ค่าต่ำของรางชิปใหญ่ **เป็นเรื่องปกติ** จึงต้องเทียบกับ **บอร์ดดี** ด้วยมิเตอร์เครื่องเดิมและวางสายแบบเดิม ถ้าต่ำกว่ามากแปลว่าสงสัยลัด และ **ห้ามจ่ายไฟเต็ม** โรงงานทั่วไปมักใช้แหล่งจ่ายจำกัดกระแสกับกล้องความร้อน แล้ววัดยืนยัน ตามขั้นตอนที่อนุมัติ',
      say: ['ถ้าสงสัยว่ารางไฟลัดลง GND ห้ามจ่ายไฟเต็มเพื่อลองดู เพราะกระแสจะไหลมากจนชิ้นส่วนไหม้',
        'ขั้นแรกให้ถอดไฟออก แล้ววัดแรงดันที่รางให้เห็นศูนย์ก่อน เพราะตัวเก็บประจุอาจยังเก็บไฟค้างไว้',
        'จากนั้นตั้งมิเตอร์เป็นโอห์ม แล้ววัดจากรางลง GND ตัวอย่างนี้บอร์ดที่ fail อ่านได้ราว 0.2 โอห์ม',
        'รางของชิปใหญ่มีตัวเก็บประจุและชิปต่ออยู่เยอะ ค่าต่ำจึงเป็นเรื่องปกติ เราจึงตัดสินจากเลขเดียวไม่ได้',
        'ต้องวัดจุดเดียวกันบนบอร์ดดี ด้วยมิเตอร์เครื่องเดิมและวางสายแบบเดิม บอร์ดดีอ่านได้ 85 โอห์ม บอร์ดนี้ต่ำกว่ามาก จึงสงสัยว่าลัด',
        'วิธีหาตำแหน่งที่โรงงานทั่วไปมักใช้ คือจ่ายไฟแบบจำกัดกระแสแล้วส่องกล้องความร้อน ดูภาพ ชิ้นที่ลัดจะร้อนกว่าจุดอื่น',
        'จากนั้นต้องวัดยืนยัน เช่นไล่วัดแรงดันเป็นมิลลิโวลต์ตามราง แรงดันจะลดลงเรื่อย ๆ จนถึงจุดลัด แล้วคงที่หลังจากนั้น',
        'สิ่งที่ต้องจำคือ สงสัยลัดห้ามจ่ายไฟเต็ม ต้องเทียบกับบอร์ดดีทุกครั้ง และวิธีที่ใช้จริงให้ทำตามขั้นตอนที่อนุมัติ ถามพี่ที่หน้างาน'],
      kv: [['ก่อนวัด Ω', 'ถอดไฟ แล้ววัด V ให้เห็นศูนย์'], ['ค่าต่ำ', 'รางชิปใหญ่มีค่าต่ำเป็นปกติ ตัดสินจากเลขเดียวไม่ได้'], ['เทียบบอร์ดดี', 'มิเตอร์เครื่องเดิม วางสายแบบเดิม'], ['ต่ำกว่ามาก', 'สงสัยลัด ห้ามจ่ายไฟเต็ม'], ['หาตำแหน่ง', 'แหล่งจ่ายจำกัดกระแส กล้องความร้อน แล้ววัดยืนยัน']],
      mis: ['สงสัยลัดแล้ว **จ่ายไฟลองดู**', 'วัด Ω ทั้งที่ **ยังไม่ได้ยืนยันว่า V เป็นศูนย์**', 'เชื่อภาพจากกล้องความร้อนอย่างเดียว **โดยไม่วัดยืนยัน**'],
      photos: [{f: 'dmm.jpg', t: 'ลูกบิดกลางมีตำแหน่ง Ω ให้หมุนไปก่อนวัดโอห์ม สายดำเสียบช่อง COM และสายแดงเสียบช่องขวาสุดที่เขียน VΩ'}, {f: 'mlcc_on_pcb.jpg', t: 'ชิ้นสีน้ำตาลขอบเงินอย่าง C9 และ C10 คือตัวเก็บประจุบนราง รางชิปใหญ่มีแบบนี้หลายสิบตัว ค่าโอห์มจึงต่ำเป็นปกติ'}],
      q: {q: 'วัด Ω รางลง GND ได้ 0.2 Ω ควรทำอะไรต่อ', o: ['สรุปว่าลัดแล้วเปลี่ยนชิป', 'วัดจุดเดียวกันบนบอร์ดดีด้วยมิเตอร์เครื่องเดิมก่อน', 'จ่ายไฟเต็มดูว่าอะไรไหม้'], a: 1, w: 'ค่าต่ำของรางชิปใหญ่อาจเป็นเรื่องปกติ ต้องเทียบบอร์ดดีก่อน ถ้าต่ำกว่ามากจึงสงสัยลัด และห้ามจ่ายไฟเต็ม'}},
    {t: 'แรงดันตกตามลายทองแดง',
      p: 'ทองแดง 1 oz หนาราว 35 µm มีความต้านทานราว **0.48 mΩ ต่อช่อง** และ `R = 0.48 mΩ × (ยาว ÷ กว้าง)` ลาย 0.25 mm ยาว 50 mm มี 200 ช่อง ได้ 96 mΩ จึงตก 96 mV ที่ 1 A ลายรับ 10 A ต้องกว้างกว่าลาย 1 A ราว **30 เท่า** (กราฟ `IPC-2152`) และ via หนึ่งรูราว 1 mΩ กระแสสูงจึงใช้ `via array`',
      say: ['ลายทองแดงบนบอร์ดก็มีความต้านทาน ถึงจะน้อย แต่เมื่อกระแสสูง แรงดันก็ตกตามลายได้',
        'วิธีคิดคือมองลายเป็นช่องสี่เหลี่ยมจัตุรัสเรียงต่อกัน ทองแดงหนาหนึ่งออนซ์ หรือราว 35 ไมครอน มีความต้านทานราว 0.48 มิลลิโอห์มต่อช่อง',
        'ช่องเล็กหรือช่องใหญ่มีค่าเท่ากัน จำนวนช่องจึงเท่ากับความยาวหารด้วยความกว้าง',
        'ตัวอย่างลายกว้าง 0.25 มิลลิเมตร ยาว 50 มิลลิเมตร ได้ 200 ช่อง จึงมีความต้านทาน 200 คูณ 0.48 เท่ากับ 96 มิลลิโอห์ม',
        'ถ้ามีกระแส 1 แอมป์ แรงดันจะตกไป 96 มิลลิโวลต์ตามลายเส้นนี้',
        'ถ้าลายนี้โดนลัดจนกระแสไหล 10 แอมป์ มันจะร้อนราว 1.9 วัตต์ทุกเซนติเมตร จนไหม้ ลอก หรือขาดได้',
        'ลายที่รับ 10 แอมป์จึงต้องกว้างกว่าลาย 1 แอมป์ราว 30 เท่า และ via หนึ่งรูมีราว 1 มิลลิโอห์ม กระแสสูงจึงใช้ via หลายรูเป็นแผง',
        'สิ่งที่ต้องจำคือ ถ้าเปลี่ยนชิ้นที่ไหม้โดยไม่หาว่าอะไรดึงกระแสเกิน บอร์ดใหม่ก็จะไหม้ซ้ำ'],
      kv: [['1 ช่อง', 'ราว 0.48 mΩ ที่ทองแดง 1 oz'], ['R', '0.48 mΩ × (ยาว ÷ กว้าง)'], ['ตัวอย่าง', '50 ÷ 0.25 = 200 ช่อง = 96 mΩ'], ['10 A', 'ต้องกว้างกว่าลาย 1 A ราว 30 เท่า'], ['via', 'ราว 1 mΩ ต่อรู ใช้หลายรูเป็นแผง']],
      mis: ['เปลี่ยนชิ้นที่ไหม้ แต่ไม่หาว่าอะไรดึงกระแสเกิน **บอร์ดใหม่จึงไหม้ซ้ำ**', 'คิดว่าลาย 10 A กว้างกว่าลาย 1 A แค่ 10 เท่า'],
      photos: [{f: 'pcb_via_section.jpg', t: 'บอร์ดที่ถูกตัดขวาง แท่งทองแดงสีชมพูวิ่งทะลุบอร์ดและต่อกับชั้นทองแดงแนวนอน กระแสต้องผ่านทองแดงช่วงนี้ทุกครั้งที่เปลี่ยนชั้น'}],
      q: {q: 'ลายกว้าง 0.25 mm ยาว 50 mm ทองแดง 1 oz มีกระแส 1 A แรงดันตกเท่าไร', o: ['9.6 mV', '96 mV', '0.96 V'], a: 1, w: '50 ÷ 0.25 = 200 ช่อง คูณ 0.48 mΩ ได้ 96 mΩ และ 1 A × 96 mΩ = 96 mV'}}
  ],
  draw(api) {
    I = api.iso(K, 150, 175);
    const {box, text, P} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    F = (u, v) => P(MX + u, MY, MZ - v);
    const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
    const cu = (a, c = 'x10-cu') => `<polyline class="${c}" points="${I.pts(a.map(p => [p[0], p[1], .21]))}"/>`;
    const pad = (x, y, t, lab, dy = 18) => `<polygon class="x10-pad x10-tpm" data-tp="${t}" points="${I.pts([[x - .22, y - .22, .22], [x + .22, y - .22, .22], [x + .22, y + .22, .22], [x - .22, y + .22, .22]])}"/>` + text(x, y, .22, lab, 'sbw', dy);
    let s = I.grid(-2, 17, -6, 4, 2);
    s += box(0, -4, 0, 12, 5.5, .2).replace(/class="(ft|fl|fr) "/g, 'class="x10-pcb"');
    s += cu([[.9, -3], [3.3, -3]]) + cu([[4.3, -3], [10.3, -3]]) + cu([[10.3, -2.2], [8.6, -2.2]], 'x10-tach');
    s += box(.1, -3.5, .2, .8, 1, .6, 'x10-con') + text(.5, -3, .8, 'J1 12V', 'x10-silk', -10);
    s += I.ic(3.3, -3.4, 1, .8, '', {z: .2, H: .35, pins: 4, pl: .18}) + text(3.8, -3, .55, 'Q1', 'sbw', 4);
    s += box(10.3, -3.5, .2, 1, 1.6, .6, 'x10-con') + text(10.8, -2.7, .8, 'J5 พัดลม', 'x10-silk', -12);
    s += text(1.6, -3.3, .2, 'P12V', 'x10-net', -6) + text(7.6, -3.3, .2, 'P12V_FAN', 'x10-net', -6) + text(8.3, -2.62, .2, 'FAN_TACH', 'x10-netb', -2);
    s += pad(2.2, -3, 'TP1', 'TP1') + pad(5.6, -3, 'TP2', 'TP2') + pad(9.2, -2.2, 'TP3', 'TP3');
    s += cu([[1.3, RY], [11.2, RY]]) + I.ic(.3, -.9, 1, 1, '', {z: .2, H: .3, pins: 3, pl: .18}) + text(.8, -.4, .5, 'U5', 'sbw', 4) + text(6.2, RY - .3, .2, 'P3V3', 'x10-net', -4);
    s += I.ic(7.3, -1.8, 1.4, 1.2, '', {z: .2, H: .25, pins: 5, quad: true, pl: .14}) + text(8, -1.2, .45, 'U7', 'sbw', 4);
    for (const c of ['C21', 'C22', 'C24']) { const x = RX(RAIL[c]); s += I.mlcc(x - .25, -.25, .2, {L: .5, W: .28, H: .24}) + text(x, 0, .4, c, 'x10-silk', 22); }
    for (const t of RAILTP) s += pad(RX(RAIL[t]), RY, t, t, -12);
    s += `<polygon class="x10-gp" points="${I.pts([[11.3, .6, .22], [11.8, .6, .22], [11.8, 1.1, .22], [11.3, 1.1, .22]])}"/>` + text(11.55, .85, .2, 'GND', 'x10-silk', 24);
    s += text(1, 1.5, .2, 'บอร์ด', 'nm', 26);
    let q = ''; for (let k = 0; k < 12; k++) { const x0 = 5.9 + k * .3; q += `<polygon class="x10-sq" points="${I.pts([[x0, -3.15, .22], [x0 + .3, -3.15, .22], [x0 + .3, -2.85, .22], [x0, -2.85, .22]])}"/>`; }
    s += `<polyline id="x10-heat" class="x10-heatl" points="${I.pts([[4.3, -3, .23], [10.3, -3, .23]])}"/>`;
    s += `<g id="x10-sqs">${q}</g>`;
    s += [[4.2, -1.75], [4.8, -1.75]].map(([x, y]) => `<polygon class="x10-dnp" points="${I.pts([[x - .18, y - .14, .21], [x + .18, y - .14, .21], [x + .18, y + .14, .21], [x - .18, y + .14, .21]])}"/>`).join('') + text(4.5, -1.75, .21, 'R932', 'sbw', 22);
    const hp = (id, x0, y0, x1, y1, z = .3) => `<polygon class="x10-hl" id="${id}" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    s += hp('x10-hfan', 4.3, -3.25, 10.3, -2.75) + hp('x10-hq1', 3.2, -3.5, 4.4, -2.5, .6) + hp('x10-hrail', 1.8, -.7, 11.3, -.1) + hp('x10-hgnd', 11.2, .5, 11.9, 1.2);
    s += `<g id="x10-hot"><ellipse class="x10-h1" rx="40" ry="24"/><ellipse class="x10-h2" rx="24" ry="14"/><ellipse class="x10-h3" rx="10" ry="6"/></g>`;
    // bench meter
    s += box(MX, MY - 1.2, 0, 2.4, 1.2, MZ, 'x10-dmm');
    const [ox, oy] = P(MX, MY, MZ);
    let f = `<rect class="x10-dmmp" x=".1" y=".1" width="2.2" height="2.45" rx=".12"/><rect class="x10-lcd" x=".2" y=".25" width="2.0" height=".75" rx=".06"/>` + txt(1.74, .9, '11.30', 'x10-rd', 'end', 'x10-rd') + txt(2.14, .9, 'V', 'x10-un', 'end', 'x10-un') + txt(.3, .45, 'V DC', 'x10-md', 'start', 'x10-md');
    f += `<circle class="x10-kb" cx="1.2" cy="1.45" r=".3"/><line class="x10-ptr" x1="1.2" y1="1.45" x2="1.2" y2="1.2"/><circle class="x10-jb" cx=".65" cy="2.05" r=".18"/><circle class="x10-jr" cx="1.75" cy="2.05" r=".18"/>` + txt(.65, 2.45, 'COM', 'x10-pl') + txt(1.75, 2.45, 'VΩ', 'x10-pl');
    s += `<g class="x10-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>` + text(MX + 1.2, MY - 1.2, MZ, 'มิเตอร์', 'nm', -10);
    const [cx, cy] = F(.65, 2.05), G = P(11.55, .85, .26);
    s += `<path class="x10-lead x10-blk" d="${dpath(bez([cx, cy], [cx - 10, cy + 70], [G[0] + 40, G[1] + 40], G))}"/><g transform="translate(${G[0].toFixed(1)},${G[1].toFixed(1)})"><rect class="x10-clip" x="-6" y="-12" width="12" height="12" rx="2"/></g>`;
    s += `<path class="x10-lead x10-red" id="x10-rl"/><g id="x10-pr"><polygon class="x10-tip" points="-1.5,-26 1.5,-26 0,0"/><polygon class="x10-prb" points="-6,-80 6,-80 5,-26 -5,-26"/></g>`;
    s += `<g id="x10-spk"><polygon class="x10-spk" points="0,-16 4,-5 15,-7 6,1 11,12 0,5 -11,12 -6,1 -15,-7 -4,-5"/></g>`;
    for (let k = 0; k < 6; k++) s += `<circle class="x10-dot" id="x10-d${k}" r="5"/>`;
    s += `<g id="x10-ring" style="opacity:0"><ellipse class="x10-ring" rx="30" ry="17"/></g>`;
    return s;
  },
  init(api) { probeAt = PT().park; placeProbe(api, probeAt); },
  before(api, k) {
    api.chip(null); hl(api, null); hot(api, null); tpmark(api, null, null); hideDots(api); api.q('#x10-sqs').style.opacity = 0; sqOn(api, 0); api.q('#x10-heat').style.opacity = 0; ring(api, null);
    CT++; MS++; Object.assign(SC, {amb: 'still', sh: 'C22', amp: 1, ms: MS});
    Object.assign(C0, {pick: null, ref: 'R27'}); Object.assign(C1, {v1: 11.3, v2: 9.8, i: 3, at: 'TP1'}); Object.assign(C2, {sh: 'C22', bad: true}); Object.assign(C3, {L: 50, W: .25, I: 1, vias: 1});
    quiet(probeTo(api, k === 1 ? 'TP1' : k === 2 ? 'TP4' : 'park', 0));
    if (k === 0) { meter(api, '----', '', 'V DC'); readout(api, [['เอกสาร', 'แบบวงจร layout และ BOM ดูคู่กัน'], ['ชื่อเส้น', 'ชื่อเดียวกันต่อถึงกัน'], ['TP', 'จุดทดสอบให้เข็มแตะ']]); }
    if (k === 1) { meter(api, '11.30', 'V', 'V DC'); readout(api, [['สายดำ', 'GND'], ['TP1', '11.30 V'], ['TP2', 'ยังไม่ได้วัด']]); }
    if (k === 2) { meter(api, '0.00', 'V', 'V DC'); readout(api, [['ราง', 'P3V3 ถอดไฟแล้ว'], ['V', '0.00 V'], ['Ω บอร์ดนี้', 'ยังไม่ได้วัด'], ['Ω บอร์ดดี', `${GOOD_OHM} Ω`]]); }
    if (k === 3) { meter(api, '96.0', 'mV', 'V DC'); readout(api, [['ลาย', 'กว้าง 0.25 mm ยาว 50 mm'], ['ช่อง', '200'], ['R', '96 mΩ'], ['ที่ 1 A', '96 mV']]); }
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // keeps the scene moving for as long as the teacher talks; cue() below changes what moves at each sentence
    const t0 = performance.now();
    do {
      const a = SC.amb, hotEl = api.q('#x10-hot'), ringEl = api.q('#x10-ring ellipse');
      const glow = (e, kk) => { const w = Math.sin(kk * Math.PI * 2); if (hotEl.style.opacity === '1') hotEl.querySelector('.x10-h3').setAttribute('rx', (10 + 4 * w).toFixed(1)); if (api.q('#x10-ring').style.opacity === '1') { ringEl.setAttribute('rx', (30 + 4 * w).toFixed(1)); ringEl.setAttribute('ry', (17 + 2.3 * w).toFixed(1)); } };
      const flick = () => { if (MV.u && MS === SC.ms && Math.random() < .35) { const st = 10 ** -MV.d; meter(api, (MV.v + (Math.random() < .5 ? -st : st)).toFixed(MV.d), MV.u, MV.m); } };
      if (a === 'fan' || a === 'rail' || a === 'rush' || a === 'trace') {
        const pts = a === 'fan' ? FANP() : a === 'trace' ? TRACEP() : RAILP(SC.sh), ms = a === 'rush' ? 700 : a === 'trace' ? 2600 / SC.amp : 2200;
        SC.ms = MS;
        await Promise.all([dots(api, pts, ms), api.tween(ms, glow)]);
        if (a === 'trace' && SC.amp >= 3) api.q('#x10-heat').style.opacity = (.55 + Math.random() * .4).toFixed(2);
        flick();
      } else if (a === 'walk') {
        hideDots(api);
        for (const t of RAILTP) {
          if (SC.amb !== 'walk') break;
          const v = railV(t, SC.sh) * 1e3, flat = RAIL[t] >= RAIL[SC.sh];
          await probeTo(api, t, 520); settle(api, v, 'mV', 'V DC', 1, 380);
          api.chip(...chipXY(RX(RAIL[t]), RY, 1), `${t} ${v.toFixed(1)} mV ${flat ? 'คงที่' : 'ลดลง'}`, flat ? 'may' : '');
          await api.tween(560, glow);
        }
        SC.ms = MS;
      } else {
        hideDots(api); SC.ms = MS; await api.tween(1200, glow); flick();
      }
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null); ring(api, null);
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const chip = (x, y, z, t, c) => api.chip(...chipXY(x, y, z), t, c);
    const LCD = [MX + 1.2, MY - .6, MZ + .2];
    if (k === 'lab') {
      if (i === 0) { ring(api, [8, -1.2, .45]); chip(6, -3, 1, 'บอร์ดจากใบซ่อม ยังไม่รู้ว่าเสียที่ไหน', 'may'); }
      if (i === 1) { ring(api, LCD); chip(MX - 1, MY, MZ, 'ผลการวัดขึ้นบนมิเตอร์และถูกจดในการ์ด'); }
      if (i === 2) go(async () => { ring(api, [RX(0), RY, .24]); hl(api, 'x10-hrail'); await probeTo(api, 'TP4'); if (!live()) return; chip(2, RY, 1, 'ถอดไฟ วัดให้เห็น 0.00 V ก่อนวัดโอห์ม'); await settle(api, 0, 'V', 'V DC', 2, 900, .4); });
      if (i === 3) go(async () => { hl(api, 'x10-hrail'); ring(api, [RX(35), -.1, .4]); chip(6, RY, 1, 'สงสัยลัด ห้ามจ่ายไฟเต็ม', 'bad'); await api.sleep(2600); if (!live()) return; ring(api, null); hl(api, null); await probeTo(api, 'park'); meter(api, '----', '', 'V DC'); });
      return;
    }
    if (k === 0) {
      SC.amb = i >= 3 && i <= 5 ? 'fan' : 'still';
      if (i === 0) { hl(api, null); ring(api, [6, -3, .3]); chip(6, -3, 1, 'แบบวงจรคือแผนที่ของบอร์ด'); }
      if (i === 1) go(async () => { chip(6, -3, 1, 'ตำแหน่งจริงดูจาก layout และ silkscreen'); for (const p of [[.5, -3, .8], [3.8, -3, .55], [8, -1.2, .45], [10.8, -2.7, .8]]) { if (!live()) return; await ring(api, p, 700); await api.sleep(500); } });
      if (i === 2) go(async () => {
        for (const [ref, p, t] of [['Q1', [3.8, -3, .55], 'Q คือทรานซิสเตอร์'], ['U7', [8, -1.2, .45], 'U คือชิป'], ['J5', [10.8, -2.7, .8], 'J คือขั้วต่อ'], ['TP1', [2.2, -3, .24], 'TP คือจุดทดสอบ'], ['C21', [RX(10), -.1, .4], 'C คือตัวเก็บประจุ']]) {
          if (!live()) return; C0.ref = ref; card0(api); chip(p[0], p[1], 1, t); await ring(api, p, 600); await api.sleep(900);
        } });
      if (i === 3) { ring(api, [.5, -3, .8]); hl(api, 'x10-hfan'); chip(6, -3, 1, 'J1 → TP1 → Q1 → P12V_FAN → J5'); go(async () => { for (const p of [[2.2, -3, .24], [3.8, -3, .55], [7.3, -3, .3], [10.8, -2.7, .8]]) { await api.sleep(700); if (!live()) return; await ring(api, p, 650); } }); }
      if (i === 4) go(async () => { C0.pick = 'TP3'; card0(api); tpmark(api, 'TP3', null); hl(api, null); ring(api, [9.2, -2.2, .24]); await probeTo(api, 'TP3'); if (live()) chip(9.2, -2.2, 1, 'TP3 ใกล้สุด แต่อยู่บน FAN_TACH', 'bad'); });
      if (i === 5) go(async () => { C0.pick = 'TP2'; card0(api); tpmark(api, null, 'TP2'); hl(api, 'x10-hfan'); ring(api, [5.6, -3, .24]); await probeTo(api, 'TP2'); if (live()) chip(5.6, -3, 1, 'TP2 อยู่บนเส้น P12V_FAN'); });
      if (i === 6) { hl(api, null); C0.ref = 'R932'; card0(api); ring(api, [4.5, -1.75, .21]); chip(4.5, -1.75, 1, 'R932 ไม่มีชิ้น ดูว่าแบบวงจรเขียน DNP หรือไม่', 'may'); }
      if (i === 7) go(async () => { hl(api, 'x10-hfan'); ring(api, [7.6, -3.3, .2]); chip(6, -3, 1, 'หาจุดวัดจากชื่อเส้น'); await probeTo(api, 'TP2'); });
    }
    if (k === 1) {
      SC.amb = 'fan';
      if (i === 0) go(async () => { hl(api, 'x10-hgnd'); ring(api, [11.55, .85, .26]); chip(11.55, .85, 1, 'สายดำหนีบ GND ก่อน'); await api.sleep(1500); if (live()) { ring(api, [2.2, -3, .24]); chip(2.2, -3, 1, 'สายแดงแตะจุดทดสอบ'); } });
      if (i === 1) { hl(api, null); ring(api, LCD); chip(11.55, .85, 1, 'วงจรมีไฟ พี่ที่ได้รับอนุญาตเป็นคนวัด', 'may'); }
      if (i === 2) go(async () => { hl(api, null); C1.at = 'TP1'; card1(api); ring(api, [2.2, -3, .24]); await probeTo(api, 'TP1'); if (!live()) return; settle(api, 11.3, 'V', 'V DC', 2, 1200, 0); chip(2.2, -3, 1, 'TP1 ก่อน Q1 อ่าน 11.30 V'); readout(api, [['สายดำ', 'GND'], ['TP1', '11.30 V'], ['TP2', 'ยังไม่ได้วัด']]); });
      if (i === 3) go(async () => { C1.at = 'TP2'; card1(api); ring(api, [5.6, -3, .24]); await probeTo(api, 'TP2'); if (!live()) return; settle(api, 9.8, 'V', 'V DC', 2, 1200, 11.3); chip(5.6, -3, 1, 'TP2 หลัง Q1 อ่าน 9.80 V หายไป 1.5 V', 'bad'); readout(api, [['สายดำ', 'GND'], ['TP1', '11.30 V'], ['TP2', '9.80 V'], ['หายในช่วง Q1', '<b>1.50 V</b>']]); });
      if (i === 4) { hl(api, 'x10-hq1'); hot(api, 'Q1'); ring(api, [3.8, -3, .55]); chip(3.8, -3, 1, '1.5 V × 3 A = 4.5 W ที่ Q1', 'bad'); }
      if (i === 5) { hot(api, null); C1.v2 = 11.25; card1(api); settle(api, 11.25, 'V', 'V DC', 2, 1000, 9.8); chip(5.6, -3, 1, 'หายแค่ 0.05 V ร้อน 0.15 W ไม่น่าใช่ต้นเหตุ', 'may'); }
      if (i === 6) go(async () => {
        C1.v2 = 9.8; card1(api); hl(api, 'x10-hfan'); chip(6, -3, 1, 'ไล่จากต้นทางไปทีละจุด');
        for (const [t, v] of [['TP1', 11.3], ['TP2', 9.8], ['TP1', 11.3], ['TP2', 9.8]]) { if (!live()) return; ring(api, t === 'TP1' ? [2.2, -3, .24] : [5.6, -3, .24]); await probeTo(api, t, 700); if (!live()) return; await settle(api, v, 'V', 'V DC', 2, 700); await api.sleep(400); }
      });
      if (i === 7) { hl(api, 'x10-hgnd'); ring(api, [11.55, .85, .26]); chip(6, -3, 1, 'สายดำอยู่ที่ GND ตลอด สายแดงไล่จากต้นทาง'); }
    }
    if (k === 2) {
      SC.amb = i === 0 ? 'rush' : i === 5 ? 'rail' : i >= 6 ? 'walk' : 'still';
      if (i === 0) go(async () => { hl(api, 'x10-hrail'); ring(api, [RX(35), -.1, .4]); hot(api, 'C22'); chip(6, RY, 1, 'จ่ายไฟเต็มตอนลัด กระแสไหลมากจนไหม้', 'bad'); await spark(api, I.P(RX(35), -.1, .4), 2400); if (!live()) return; SC.amb = 'still'; hot(api, null); chip(6, RY, 1, 'สงสัยลัด ห้ามจ่ายไฟเต็ม', 'bad'); });
      if (i === 1) go(async () => { hot(api, null); hl(api, 'x10-hrail'); ring(api, [RX(0), RY, .24]); await probeTo(api, 'TP4'); if (!live()) return; chip(2, RY, 1, 'ไฟค้างในตัวเก็บประจุ ลดลงจนเหลือ 0.00 V'); await settle(api, 0, 'V', 'V DC', 2, 2600, .4); });
      if (i === 2) { hl(api, 'x10-hrail'); ring(api, [RX(0), RY, .24]); quiet(probeTo(api, 'TP4')); settle(api, railOhm('C22'), 'Ω', 'Ω', 3, 1600, 4); chip(2, RY, 1, `Ω ราง → GND ได้ ${fO(railOhm('C22'))}`, 'may'); readout(api, [['ราง', 'P3V3 ถอดไฟแล้ว'], ['V', '0.00 V'], ['Ω บอร์ดนี้', fO(railOhm('C22'))], ['Ω บอร์ดดี', 'ยังไม่ได้วัด']]); }
      if (i === 3) go(async () => { hl(api, null); chip(8, -1.2, 1, 'รางชิปใหญ่ ค่าต่ำเป็นปกติได้'); for (const p of [[8, -1.2, .45], [RX(10), -.1, .4], [RX(35), -.1, .4], [RX(80), -.1, .4], [8, -1.2, .45]]) { if (!live()) return; await ring(api, p, 600); await api.sleep(350); } });
      if (i === 4) go(async () => {
        ring(api, LCD); chip(2, RY, 1, 'วัดจุดเดียวกันบนบอร์ดดี'); await settle(api, GOOD_OHM, 'Ω', 'Ω', 1, 1300, railOhm('C22')); if (!live()) return;
        chip(2, RY, 1, `บอร์ดดี ${GOOD_OHM} Ω`); readout(api, [['ราง', 'P3V3 ถอดไฟแล้ว'], ['V', '0.00 V'], ['Ω บอร์ดนี้', fO(railOhm('C22'))], ['Ω บอร์ดดี', `${GOOD_OHM} Ω`], ['ผล', api.res('ต่ำกว่ามาก สงสัยลัด', 'bad')]]);
        await api.sleep(2200); if (!live()) return; await settle(api, railOhm('C22'), 'Ω', 'Ω', 3, 1300, GOOD_OHM); if (live()) chip(2, RY, 1, `บอร์ดนี้ ${fO(railOhm('C22'))} ต่ำกว่ามาก สงสัยลัด`, 'bad');
      });
      if (i === 5) { hl(api, 'x10-hrail'); hot(api, 'C22'); ring(api, [RX(35), -.1, .4]); quiet(probeTo(api, 'park')); meter(api, '----', '', 'V DC'); chip(RX(35), -.1, 1, `จ่ายจำกัดกระแส ${ILIM} A กล้องเห็น C22 ร้อน`, 'may'); }
      if (i === 6) { ring(api, null); hl(api, 'x10-hrail'); }
      if (i === 7) { ring(api, [RX(35), -.1, .4]); }
    }
    if (k === 3) {
      SC.amb = 'trace';
      const sq = api.q('#x10-sqs'), heat = api.q('#x10-heat');
      if (i === 0) { hl(api, 'x10-hfan'); ring(api, [7.3, -3, .3]); chip(7.5, -3, 1, 'ลายทองแดงก็มีความต้านทาน'); }
      if (i === 1) go(async () => { hl(api, null); ring(api, null); sq.style.opacity = 1; chip(7.5, -3, 1, 'มองเป็นช่องจัตุรัส ช่องละ 0.48 mΩ'); for (let n = 0; n <= 12; n++) { if (!live()) return; sqOn(api, n); await api.sleep(160); } });
      if (i === 2) { sq.style.opacity = 1; sqOn(api, 0); ring(api, [7.6, -3, .3]); chip(7.5, -3, 1, 'จำนวนช่อง = ยาว ÷ กว้าง'); }
      if (i === 3) go(async () => { sq.style.opacity = 1; ring(api, null); for (let n = 0; n <= 12; n++) { if (!live()) return; sqOn(api, n); chip(7.5, -3, 1, `นับได้ ${Math.round(n / 12 * 200)} จาก 200 ช่อง = ${(n / 12 * 96).toFixed(0)} mΩ`); await api.sleep(260); } if (live()) chip(7.5, -3, 1, '50 ÷ 0.25 = 200 ช่อง = 96 mΩ'); });
      if (i === 4) { SC.amp = 1; settle(api, 96, 'mV', 'V DC', 1, 1200, 0); ring(api, LCD); chip(7.5, -3, 1, 'ที่ 1 A ตก 96 mV'); }
      if (i === 5) { SC.amp = 3; C3.I = 10; card3(api); settle(api, 960, 'mV', 'V DC', 0, 1300, 96); ring(api, [7.3, -3, .3]); heat.style.opacity = .8; chip(7.5, -3, 1, 'ที่ 10 A ร้อนราว 1.9 W ทุกเซนติเมตร', 'bad'); }
      if (i === 6) { SC.amp = 2; heat.style.opacity = 0; C3.vias = 10; card3(api); ring(api, [10.3, -3, .3]); chip(7.5, -3, 1, '10 A ต้องกว้างราว 30 เท่า และใช้ via เป็นแผง'); }
      if (i === 7) { SC.amp = 1; sq.style.opacity = 0; heat.style.opacity = 0; ring(api, [3.8, -3, .55]); chip(7.5, -3, 1, 'หาต้นเหตุที่ดึงกระแสเกินก่อนเปลี่ยนชิ้น', 'may'); }
    }
  },
  lab: {
    name: 'บอร์ดเปิดไม่ติด ไล่หาสาเหตุ', run: 'ทำขั้นนี้',
    photos: [{f: 'dmm.jpg', t: 'มิเตอร์จริงมีช่องเสียบหลายช่อง ก่อนวัดดูให้แน่ว่าสายแดงอยู่ช่อง VΩ ไม่ใช่ช่อง 10A'}, {f: 'test_pad.jpg', t: 'จุดทดสอบจริงเป็นแผ่นกลมเล็ก ๆ อย่างในวงแดง ให้เข็มแตะตรงกลางแผ่นและอย่าให้ลื่นไปโดนขาชิ้นข้าง ๆ'}],
    say: ['ในแล็บนี้ เราได้ใบซ่อมของบอร์ดที่ FCT ฟ้อง และต้องหาว่าเสียที่ไหน',
      'ให้เลือกขั้นตอนทีละข้อแล้วกดทำขั้นนี้ ผลการวัดจะถูกจดไว้ในการ์ดด้านขวา',
      'ลำดับที่ถูกคือทำให้ fail ซ้ำ ถอดไฟแล้ววัดแรงดันให้เห็นศูนย์ วัดโอห์มเทียบบอร์ดดี และถ้าไม่ลัดจึงไล่จุดทดสอบจากต้นทาง',
      'ถ้าสงสัยว่าลัด ห้ามจ่ายไฟเต็ม เมื่อข้อมูลพอแล้วให้เลือกสาเหตุ'],
    enter(api) {
      CT++; MS++; api.chip(null); hl(api, null); hot(api, null); tpmark(api, null, null); hideDots(api); api.q('#x10-sqs').style.opacity = 0; sqOn(api, 0); api.q('#x10-heat').style.opacity = 0; ring(api, null);
      labNew(); probeTo(api, 'park', 0); meter(api, '----', '', 'V DC');
      labCard(api); labLog(api); api.side(labSide(api));
    },
    async go(api) {
      if (!LB.act) { api.side(`<div class="blk stepc"><h3><i>?</i>เลือกขั้นตอนก่อน</h3><p>ให้กดเลือกขั้นตอนในการ์ดใบซ่อมก่อน แล้วจึงกดทำขั้นนี้</p></div>`); return; }
      await labDo(api, LB.act); LB.act = null; labCard(api);
    }
  }
});
}
