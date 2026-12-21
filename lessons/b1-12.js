/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 12 ขาไหนบวก ขาไหนลบ และขา 1 อยู่ไหน
   Facts: TestBench/handbook/summary/p12_polarity.py
   Real computation: voltage after a silicon diode (rail − 0.7 V), LED reverse voltage against ~5 V,
   polarity check of aluminium / tantalum caps against silkscreen +, transistor pin-order lookup,
   chip pin numbering counter-clockwise from pin 1 with 180° mis-rotation -> which pad each pin lands on. */
{
const E = TDX.api.esc;
let I;
const K = 34, Z = .35;

/* ---------- state + logic ---------- */
const RAILS = [3.3, 5, 12];
let rail = 1, d1ok = true, ledok = true;
function branch() {
  const v = RAILS[rail];
  const tp = d1ok ? v - 0.7 : 0;
  const led = ledok ? {on: true, t: 'LED ติด', c: 'ok'}
    : v > 5 ? {on: false, t: `LED โดนแรงดันกลับ ${v} V เกินพิกัดที่หลายรุ่นทนได้ราว 5 V จึงพังได้`, c: 'bad'}
    : {on: false, t: `LED ไม่ติด เพราะโดนแรงดันกลับ ${v} V`, c: 'may'};
  return {v, tp, led};
}
let c1ok = true, c2ok = true;
const PARTS = [
  {n: 'ไดโอด', m: 'แถบหรือขีดที่ปลายด้านหนึ่ง', is: 'ฝั่งที่มีแถบคือแคโทด (K)', bad: 'ไฟไม่ผ่าน หรือ flyback diode กลายเป็นทางลัดวงจร'},
  {n: 'LED แบบมีขา', m: 'ขายาว และขอบตัวเรือนด้านที่ตัดตรง', is: 'ขายาวคือแอโนด (A) ด้านที่ตัดตรงคือแคโทด (K)', bad: 'LED ไม่ติด และถ้าแรงดันกลับเกินพิกัดก็พังได้'},
  {n: 'LED แบบ SMD', m: 'จุด มุมตัด หรือรูปตัว T', is: 'ความหมายแล้วแต่ผู้ผลิต', bad: 'ต้องเปิด datasheet ดูก่อนทุกครั้ง'},
  {n: 'ตัวเก็บประจุอะลูมิเนียม', m: 'แถบที่มีเครื่องหมาย − และขาที่ยาวกว่า', is: 'ฝั่งแถบคือขาลบ ขายาวคือขาบวก', bad: 'ตัวเก็บประจุจะร้อน รั่ว บวม จน vent ด้านบนแตกได้'},
  {n: 'แทนทาลัม SMD', m: 'แถบสีเข้มที่ปลายด้านหนึ่ง', is: 'ฝั่งแถบคือ **ขั้วบวก** ในรุ่นส่วนใหญ่', bad: 'ตัวเก็บประจุจะ **ลัดวงจร** ร้อนจัด และไหม้ได้'}];
let part = 4;
const TR = [{n: 'IRF630', k: 'MOSFET', pk: 'TO-220', p: 'GDS'}, {n: '2N3904', k: 'BJT', pk: 'TO-92', p: 'EBC'}, {n: 'BC547', k: 'BJT', pk: 'TO-92', p: 'CBE'},
  {n: 'MMBT3904', k: 'BJT', pk: 'SOT-23', p: 'BEC'}, {n: '2N7002', k: 'MOSFET', pk: 'SOT-23', p: 'GSD'}];
let tr = 1;
// chip: n pins, rot 0 or 180; slot s (footprint pad s+1) -> chip pin number
let cn = 8, crot = 0, ask = 1;
const pinAt = (s, n = cn, rot = crot) => (rot ? (s + n / 2) % n : s) + 1;
const padOf = (p, n = cn, rot = crot) => { for (let s = 0; s < n; s++) if (pinAt(s, n, rot) === p) return s + 1; };

/* ---------- layout ---------- */
const D1 = [[1, 1.2], [7, 1.2]], LEDP = [[1, 1.2], [1, 4.6], [7.4, 4.6]];
const U = {x: 2.2, y: 8.3, d: 1.6};
const pitch = .62, bodyL = n => n / 2 * pitch + .3;
function slotXY(s, n) { const h = n / 2; return s < h ? [U.x + .3 + s * pitch, U.y + U.d] : [U.x + .3 + (n - 1 - s) * pitch, U.y]; }

const mk = pts => {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  return {L, at(d) { d = ((d % L) + L) % L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; }};
};
const S2 = (a, z = Z + .05) => a.map(([x, y]) => I.P(x, y, z));
const dotsOff = api => api.qa('.dot').forEach(d => { d.style.opacity = 0; });
async function flow(api, groups, ms) {
  const all = api.qa('.dot'); let used = 0;
  const G = groups.map(g => { const p = mk(g.pts), ds = all.slice(used, used + g.n); used += g.n; ds.forEach(d => { d.setAttribute('class', 'dot'); d.style.opacity = 1; }); return {p, ds}; });
  await api.tween(ms, (e, k) => G.forEach(({p, ds}) => ds.forEach((d, i) => api.at(d, p.at((k * ms * .12 + i * p.L / ds.length) % p.L)))));
}
const hl = (api, id) => api.qa('.hlp').forEach(h => h.classList.toggle('on', h.id === 'h' + id));
const f = v => v.toFixed(1);
function cyl(cx, cy, z, r, h, stripeRight) {
  const [x, y] = I.P(cx, cy, z + h), [, by] = I.P(cx, cy, z), rx = r * K * 1.2247, ry = r * K * .7071;
  const sx = (u, yy) => [x + u, yy + ry * Math.sqrt(Math.max(0, 1 - (u / rx) ** 2))];
  const sg = stripeRight ? 1 : -1, u1 = sg * rx * .38, u2 = sg * rx * .8;
  const a = sx(u1, y), b = sx(u2, y), c = sx(u2, by), d = sx(u1, by);
  return `<path class="ecap" d="M${f(x - rx)},${f(y)} L${f(x - rx)},${f(by)} A${f(rx)},${f(ry)} 0 0 0 ${f(x + rx)},${f(by)} L${f(x + rx)},${f(y)} Z"/>` +
    `<polygon class="estr" points="${[a, d, c, b].map(p => p.map(f).join(',')).join(' ')}"/><text class="mk" x="${f(x + sg * rx * .59)}" y="${f((y + by) / 2 + 8)}" text-anchor="middle">−</text>` +
    `<ellipse class="ecap ct" cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}"/><line class="vent" x1="${f(x - 12)}" y1="${f(y)}" x2="${f(x + 12)}" y2="${f(y)}"/><line class="vent" x1="${f(x)}" y1="${f(y - 7)}" x2="${f(x)}" y2="${f(y + 7)}"/>`;
}
// C1: + pad is on the left (x 9.6). Correct = stripe (−) on the right.
function c1SVG() { return cyl(10.2, 2.0, Z, .85, 2.2, c1ok); }
// C2: + pad is on the left (x 12.2). Correct = band (+) on the left.
function c2SVG() {
  const {box} = I, bx = c2ok ? 12.6 : 14.0;
  return box(12.3, 1.7, Z, .3, .9, .3, 'mtl') + box(12.6, 1.6, Z, 1.6, 1.1, .75, 'tant') + box(bx, 1.6, Z, .2, 1.1, .76, 'tband') + box(14.2, 1.7, Z, .3, .9, .3, 'mtl') + I.text(13.4, 2.15, Z + .75, '106', 'tcode', 4);
}
function trLabels(api) {
  const t = TR[tr];
  api.qa('.pinl').forEach(el => { el.textContent = ''; el.classList.remove('on'); });
  const pre = t.pk === 'TO-220' ? 'a' : t.pk === 'TO-92' ? 'b' : 'c';
  [0, 1, 2].forEach(i => { const el = api.q(`#pl${pre}${i}`); el.textContent = `${i + 1} ${t.p[i]}`; el.classList.add('on'); });
}
function chipSVG() {
  const {box, P, text} = I, n = cn, L = bodyL(n), h = n / 2;
  let s = '';
  for (let k = h; k < n; k++) { const [x, y] = slotXY(k, n); s += `<g class="pin" data-s="${k}">${box(x, y - .45, Z, .3, .45, .22, 'leg')}</g>`; }
  s += box(U.x, U.y, Z + .05, L, U.d, .55, 'soic');
  const dx = crot ? U.x + L - .35 : U.x + .35, dy = crot ? U.y + .35 : U.y + U.d - .35, [ox, oy] = P(dx, dy, Z + .6);
  s += `<ellipse class="p1dot" cx="${f(ox)}" cy="${f(oy)}" rx="6" ry="3.6"/>`;
  s += text(U.x + L / 2, U.y + U.d / 2, Z + .6, 'U35', 'tcode', 4);
  for (let k = 0; k < h; k++) { const [x, y] = slotXY(k, n); s += `<g class="pin" data-s="${k}">${box(x, y, Z, .3, .45, .22, 'leg')}</g>`; }
  for (let k = 0; k < n; k++) {
    const [x, y] = slotXY(k, n), front = k < h, [tx, ty] = P(x + .15, front ? y + 1.0 : y - .9, Z);
    s += `<text class="padn" x="${f(tx)}" y="${f(ty + 4)}" text-anchor="middle">${k + 1}</text>`;
    const [gx, gy] = P(x + .15, front ? y + .25 : y - .25, Z + .3);
    s += `<g class="ptag" id="pt${k}" transform="translate(${f(gx)},${f(gy - 18)})"><rect x="-10" y="-10" width="20" height="18" rx="3"/><text y="4" text-anchor="middle">${pinAt(k)}</text></g>`;
  }
  return s;
}
function drawChip(api) { api.q('#u35g').innerHTML = chipSVG(); }
function tags(api, show) { api.qa('.ptag').forEach(t => t.classList.toggle('on', show)); }
function markAsk(api, p = ask) { api.qa('.ptag').forEach(t => t.classList.toggle('ask', +t.querySelector('text').textContent === p)); }

/* ---------- cards ---------- */
function logReset(api, empty) { api.cardB('ผลตรวจบนบอร์ด', 'แรงดันเป็นค่าตัวอย่าง', api.logTable(['ชิ้น', 'เครื่องหมาย', 'ผล'], empty)); }
// mirror D1 left-right around its own centre, along the board x axis
function flipT(x, y) {
  const [a, b] = I.P(x - 1, y, Z), [c, d] = I.P(x + 1, y, Z), [px, py] = I.P(x, y, Z), ux = (c - a) / 2, uy = (d - b) / 2, L2 = ux * ux + uy * uy;
  const m11 = 1 - 2 * ux * ux / L2, m12 = -2 * ux * uy / L2, m22 = 1 - 2 * uy * uy / L2;
  return `matrix(${m11.toFixed(4)},${m12.toFixed(4)},${m12.toFixed(4)},${m22.toFixed(4)},${f(px - m11 * px - m12 * py)},${f(py - m12 * px - m22 * py)})`;
}
function setBranch(api) {
  const b = branch();
  api.q('#tpv').textContent = b.tp.toFixed(2) + ' V'; api.q('#railv').textContent = `+${b.v} V`;
  api.q('#glow').style.opacity = b.led.on ? .9 : 0;
  api.q('#gD1').setAttribute('transform', d1ok ? '' : flipT(4, 1.2));
  api.q('#gD2').setAttribute('transform', ledok ? '' : flipT(5.1, 4.6));
  api.q('#ledx').style.opacity = !ledok && b.v > 5 ? 1 : 0;
}
function cardDiode(api) {
  const b = branch();
  api.cardA('ไดโอดกับ LED บนราง', 'เลือกแรงดันราง แล้วลองใส่กลับขั้ว', `<div class="defs">${RAILS.map((v, i) => `<button data-r="${i}" aria-pressed="${i === rail}">ราง +${v} V</button>`).join('')}</div>
    <div class="defs" style="padding-top:0"><button data-t="d1" aria-pressed="${!d1ok}">${d1ok ? 'D1 แถบหันไปทาง TP1 (ถูก)' : 'D1 ใส่กลับด้าน'}</button><button data-t="led" aria-pressed="${!ledok}">${ledok ? 'D2 ขายาวต่อฝั่ง + (ถูก)' : 'D2 ใส่กลับด้าน'}</button></div>
    <div class="x12-kv"><span>TP1 หลัง D1</span><b>${d1ok ? `${b.v} − 0.7 = ${b.tp.toFixed(2)} V` : '0 V เพราะไฟไม่ผ่าน'}</b>${api.res(d1ok ? 'ปกติ' : 'กลับขั้ว', d1ok ? 'ok' : 'bad')}
    <span>LED D2</span><b>${E(b.led.t)}</b>${api.res(b.led.on ? 'ถูก' : 'กลับขั้ว', b.led.c)}</div>
    <p class="defnote">ไดโอดซิลิคอนที่นำกระแสอยู่จะทำให้แรงดันตกราว 0.7 V แบบ Schottky ตกน้อยกว่านั้น ส่วนแรงดันกลับที่ LED ทนได้ หลายรุ่นอยู่ราว 5 V ค่าของรุ่นจริงให้ดูใน datasheet</p>`);
  api.A.onclick = e => { const r = e.target.closest('[data-r]'), t = e.target.closest('[data-t]'); if (r) rail = +r.dataset.r; else if (t) { if (t.dataset.t === 'd1') d1ok = !d1ok; else ledok = !ledok; } else return; cardDiode(api); setBranch(api); };
}
const capCheck = () => [{r: 'C1', ok: c1ok, bad: PARTS[3].bad}, {r: 'C2', ok: c2ok, bad: PARTS[4].bad}];
function drawCaps(api) { api.q('#gC1').innerHTML = c1SVG(); api.q('#gC2').innerHTML = c2SVG(); }
function cardCaps(api) {
  const p = PARTS[part];
  api.cardA('แถบเดียวกัน แต่ความหมายต่างกัน', 'เลือกชิ้น แล้วลองหมุน C1 กับ C2', `<div class="tabs">${PARTS.map((q, i) => `<button data-p="${i}" aria-pressed="${i === part}">${E(q.n)}</button>`).join('')}</div>
    <div class="x12-kv"><span>เครื่องหมาย</span><b>${api.md(p.m)}</b><i></i><span>คือขาไหน</span><b>${api.md(p.is)}</b><i></i><span>ถ้าใส่กลับ</span><b>${api.md(p.bad)}</b><i></i></div>
    <div class="defs"><button data-c="1">หมุน C1 (อะลูมิเนียม)</button><button data-c="2">หมุน C2 (แทนทาลัม)</button></div>
    <div class="x12-kv">${capCheck().map(c => `<span>${c.r}</span><b>${c.ok ? 'ขาบวกอยู่ตรงกับ + บน silkscreen' : api.md(c.bad)}</b>${api.res(c.ok ? 'ถูก' : 'กลับขั้ว', c.ok ? 'ok' : 'bad')}`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-p]'), c = e.target.closest('[data-c]'); if (b) part = +b.dataset.p; else if (c) { if (c.dataset.c === '1') c1ok = !c1ok; else c2ok = !c2ok; drawCaps(api); } else return; cardCaps(api); };
}
function cardTr(api) {
  const t = TR[tr], same = TR.filter(x => x.pk === t.pk && x !== t);
  api.cardA('ลำดับขาทรานซิสเตอร์', 'เลือกรุ่น แล้วดูขาบนตัวจริงในภาพ', `<div class="tabs">${TR.map((x, i) => `<button data-i="${i}" aria-pressed="${i === tr}">${x.n}</button>`).join('')}</div>
    <div class="x12-pins">${[0, 1, 2].map(i => `<div><small>ขา ${i + 1}</small><b>${t.p[i]}</b></div>`).join('')}</div>
    <p class="defnote">${t.n} เป็น ${t.k} ตัวถัง ${t.pk}${same.length ? ` ตัวถังเดียวกับ ${same.map(x => `${x.n} (${x.p.split('').join(' ')})`).join(' ')} แต่ <b>ขาเรียงต่างกัน</b>` : ''}${t.pk === 'TO-220' ? ' แผ่นโลหะด้านหลังต่ออยู่กับขา <b>D</b> จึงมีแรงดัน ไม่ใช่ GND' : ''}${t.pk === 'SOT-23' ? ' ลำดับนี้มองจากด้านบน โดยให้ด้านที่มี 2 ขาอยู่ล่าง' : ''}<br>ทุกครั้งที่เจอรุ่นใหม่ ให้ดูรูป package ใน datasheet ของรุ่นนั้น</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; tr = +b.dataset.i; cardTr(api); trLabels(api); hl(api, TR[tr].pk); };
}
function cardChip(api) {
  const pad = padOf(ask), wrong = crot !== 0;
  api.cardA('ขา 1 ของชิป', 'นับทวนเข็มนาฬิกา โดยมองจากด้านบน', `<div class="defs">${[8, 14, 16].map(n => `<button data-n="${n}" aria-pressed="${n === cn}">SOIC-${n}</button>`).join('')}${[0, 180].map(r => `<button data-r="${r}" aria-pressed="${r === crot}">${r ? 'วางหมุน 180°' : 'วางถูก'}</button>`).join('')}</div>
    <label class="x12-sl">ขาของชิป <input id="x12ask" type="range" min="1" max="${cn}" value="${ask}"> <b>ขา ${ask}</b></label>
    <div class="x12-big">ขา ${ask} ลง pad ${pad} ${api.res(wrong ? (pad === ask ? 'ตรงโดยบังเอิญ' : 'ผิดขา') : 'ถูก', wrong ? 'bad' : 'ok')}</div>
    <p class="defnote">${wrong ? `เมื่อหมุน 180° ขา 1 จะไปลง pad ${padOf(1)} และทุกขาเลื่อนไป ${cn / 2} ตำแหน่ง ไฟจึงเข้าผิดขา และชิปพังได้ตั้งแต่จ่ายไฟครั้งแรก` : 'ป้ายเหลืองบนชิปคือหมายเลขขาของชิป ส่วนตัวเลขสีเทาบนบอร์ดคือหมายเลข pad ของ footprint'}</p>`);
  api.A.onclick = e => { const n = e.target.closest('[data-n]'), r = e.target.closest('[data-r]'); if (n) { cn = +n.dataset.n; ask = Math.min(ask, cn); } else if (r) crot = +r.dataset.r; else return; drawChip(api); tags(api, true); markAsk(api); cardChip(api); };
  api.A.oninput = e => { if (e.target.id === 'x12ask') { ask = +e.target.value; markAsk(api); cardChip(api); document.getElementById('x12ask').focus(); } };
}
const CARDS = [cardDiode, cardCaps, cardTr, cardChip];

/* ---------- lab: find pin N ---------- */
const Lb = {n: 8, rot: 0, want: 1, tries: 0, right: 0, done: false};
function newRound(api) {
  Lb.n = [8, 14, 16][Math.floor(Math.random() * 3)]; Lb.rot = Math.random() < .5 ? 0 : 180; Lb.want = 1 + Math.floor(Math.random() * Lb.n); Lb.done = false;
  cn = Lb.n; crot = Lb.rot; drawChip(api); tags(api, false); api.chip(null);
  labCard(api);
}
function labCard(api, msg) {
  api.cardA('หาขาบนชิปจริง', 'แตะขาในภาพ', `<div class="x12-big">หาขา ${Lb.want} ของ U35 <small>ชิปตัวนี้เป็น SOIC-${Lb.n}${Lb.rot ? ' และวางหันจุดไปอีกฝั่ง' : ''}</small></div>
    <p class="defnote">${msg || 'ให้หาจุดที่บอกขา 1 ก่อน แล้วค่อยนับทวนเข็มนาฬิกาโดยมองจากด้านบน'}</p>
    <div class="defs"><button id="x12new">ข้อใหม่</button><button id="x12show">นับให้ดู</button></div>`);
  api.A.onclick = e => { if (e.target.closest('#x12new')) newRound(api); if (e.target.closest('#x12show')) { tags(api, true); markAsk(api, Lb.want); } };
}
const labSide = () => `<div class="blk stepc"><h3><i>1</i>หาขาให้เจอบนชิปจริง</h3><p>ระบบจะสุ่มจำนวนขาและทิศที่วางชิป ให้หา <b>จุด</b> ที่บอกขา 1 ก่อน แล้วนับ <b>ทวนเข็มนาฬิกา</b> โดยมองจากด้านบน จากนั้นแตะขาที่โจทย์ถาม</p></div>
  <div class="blk"><div class="kv"><div>ตอบถูก</div><div>${Lb.right} จาก ${Lb.tries} ครั้ง</div><div>ระวัง</div><div>datasheet บางรูปวาด <b>มองจากด้านล่าง</b> ทำให้ซ้ายขวากลับกัน จึงควรอ่านหัวรูปก่อนทุกครั้ง</div></div></div>`;
function labClick(api, e) {
  if (api.mode !== 'lab' || Lb.done) return;
  const g = e.target.closest('.pin'); if (!g) return;
  const s = +g.dataset.s, got = pinAt(s, Lb.n, Lb.rot); Lb.tries++;
  const ok = got === Lb.want; if (ok) { Lb.right++; Lb.done = true; }
  tags(api, true); markAsk(api, Lb.want);
  const [x, y] = slotXY(s, Lb.n), [cx, cy] = I.P(x + .15, y, Z + .3);
  api.chip(cx + 16, cy - 46, ok ? `ถูก ขานี้คือขา ${got}` : `ขานี้คือขา ${got} ไม่ใช่ขา ${Lb.want}`, ok ? '' : 'bad');
  api.log([`ขา ${Lb.want}`, `แตะขา ${got}`, api.res(ok ? 'ถูก' : 'ผิด', ok ? 'ok' : 'bad')]);
  labCard(api, ok ? 'ถูกแล้ว กด <b>ข้อใหม่</b> เพื่อเล่นต่อ' : 'ป้ายเหลืองบอกหมายเลขขาจริงของชิป ลองดูว่าขา 1 อยู่ข้างจุด แล้วนับใหม่');
  api.side(labSide());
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

const P3 = (x, y, z = Z + .05) => I.P(x, y, z);
const countPath = () => { const n = cn, pts = []; for (let s = 0; s <= n; s++) { const [x, y] = slotXY(s % n, n); pts.push(P3(x + .1, y, Z + .45)); } return pts; };
const AMB = {
  0: () => [[S2(D1), S2(LEDP)], {n: 3, per: 2.4}],
  1: () => [[[P3(9.0, 2.0, Z + .1), P3(14.4, 2.0, Z + .1)]], {n: 3, per: 3, cls: 'b'}],
  2: () => [[[P3(16.6, 2.2, Z + .1), P3(16.6, 3.0, Z + .1), P3(17.3, 3.0, Z + .1)]], {n: 4, per: 1.8}],
  3: () => [[countPath()], {n: 2, per: 6}],
  lab: () => [[countPath()], {n: 2, per: 6}]
};
const D1C = [4, 1.2, Z + .45], TP1C = [7.05, 1.2, Z + .1], LEDC = [5.1, 4.6, Z + 1.4], C1C = [10.2, 2.0, Z + 1.7], C2C = [13.6, 2.6, Z + .45];
const UC = () => [U.x + bodyL(cn) / 2, U.y + U.d / 2, Z + .4], PIN1 = () => { const [x, y] = slotXY(crot ? cn / 2 : 0, cn); return [x + .1, y, Z + .45]; };
const CUE = {
  0: [D1C, D1C, [5.0, 1.2, Z + .45], TP1C, TP1C, LEDC, LEDC, D1C],
  1: [C1C, C2C, C1C, C1C, [9.3, 3.6, Z], C2C, C2C, C1C],
  2: [[16.6, 1.65, Z + 1.6], [16.6, 1.65, Z + 1.6], [16.6, 3.0, Z], [17.3, 3.0, Z], [16.6, 1.3, Z + 2.6], [16.5, 4.75, Z + 1.2], [18.85, 4.3, Z + .3], [16.5, 4.75, Z + 1.2]],
  3: [{do: api => ringAt(api, UC())}, {do: api => ringAt(api, UC())}, {do: api => ringAt(api, PIN1(), 14)}, {do: api => ringAt(api, PIN1(), 14)}, {do: api => ringAt(api, PIN1(), 14)}, {do: api => ringAt(api, [U.x + .3, U.y + U.d + .7, Z])}, [13.4, 9.4, Z + .4], {do: api => ringAt(api, PIN1(), 14)}],
  lab: [{do: api => ringAt(api, UC())}, null, {do: api => ringAt(api, PIN1(), 14)}, {do: api => ringAt(api, UC())}]
};

TDX.add({
  id: 'b1-12',
  title: 'ขาไหนบวก ขาไหนลบ และขา 1 อยู่ไหน',
  sub: 'ถ้าใส่ไดโอด ตัวเก็บประจุ ทรานซิสเตอร์ หรือชิปกลับด้าน ชิ้นนั้นอาจพังหรือทำให้รางไฟลัดลง GND งานแรกจึงต้อง **หาเครื่องหมายบนตัวชิ้นให้เจอ**',
  cap: 'บอร์ดตัวอย่าง ชื่อชิ้นและแรงดันเป็นค่าตัวอย่าง',
  alt: 'บอร์ดที่มีไดโอด LED ตัวเก็บประจุอะลูมิเนียม แทนทาลัม ทรานซิสเตอร์สามตัวถัง ชิป SOIC และขั้วต่อ',
  view: [1040, 600],
  css: `${KITCSS}#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}

#scene .ft.pcb{fill:#1f6b3a}#scene .fl.pcb{fill:#14502b}#scene .fr.pcb{fill:#103f22}
#scene .silk{font:600 12px var(--mono);fill:#f4f6f0;paint-order:stroke;stroke:#0d2a17;stroke-width:3px;stroke-linejoin:round}
#scene .plus{font:700 16px var(--mono);fill:var(--r)}
#scene .pad{fill:#c9ccd0;stroke:#8a8f95;stroke-width:1}
#scene .pad.sq{fill:#e8b04a;stroke:#7a5200}
#scene .trace{fill:none;stroke:#c08a3a;stroke-width:3;stroke-linejoin:round;opacity:.8}
#scene .lead{stroke:#8a8f95;stroke-width:2.4}
#scene .dbody{fill:#26282b!important;stroke:#111!important}
#scene .dband{fill:#c8ccd0!important;stroke:#555!important}
#scene .ecap{fill:#2b4c8c;stroke:#14205e;stroke-width:1.3}
#scene .ecap.ct{fill:#c7d2e8}
#scene .estr{fill:#c7d2e8;stroke:#14205e;stroke-width:1}
#scene .mk{font:700 16px var(--mono);fill:#14205e}
#scene .vent{stroke:#14205e;stroke-width:1.4}
#scene .tant{fill:#e8a65a!important;stroke:#8a3d10!important}
#scene .tband{fill:#8a4a1a!important;stroke:#5a2a08!important}
#scene .mtl{fill:#c9ccd0!important;stroke:#8a8f95!important}
#scene .tcode{font:700 11.5px var(--mono);fill:#fff}
#scene .tab{fill:#c9ccd0!important;stroke:#6b6f75!important}
#scene .smb{fill:#26282b!important;stroke:#111!important}
#scene .soic{fill:#2f3439!important;stroke:#111!important}
#scene .leg{fill:#c9ccd0!important;stroke:#6b6f75!important}
#scene .pin{cursor:pointer}
#scene .pin:hover .leg{fill:var(--y)!important}
#scene .p1dot{fill:#8a9096;stroke:#111}
#scene .padn{font:600 11px var(--mono);fill:var(--ink2)}
#scene .ptag{opacity:0;transition:opacity .2s}#scene .ptag.on{opacity:1}
#scene .ptag rect{fill:var(--y);stroke:#7a5200}#scene .ptag text{font:700 11.5px var(--mono);fill:#3a2900}
#scene .ptag.ask rect{fill:var(--r);stroke:#7a1d1d}#scene .ptag.ask text{fill:#fff}
#scene .pinl{font:700 12px var(--mono);fill:#cfe0ff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round;opacity:0}#scene .pinl.on{opacity:1}
#scene .led{fill:#ff8a80;stroke:#a33;stroke-width:1.4}
#scene #glow{fill:#ff5a4a;opacity:0;transition:opacity .3s}
#scene #ledx{font:700 15px var(--mono);fill:var(--r);opacity:0}
#scene .hdr{fill:#26282b!important;stroke:#111!important}
#scene .cable{fill:none;stroke:#9aa;stroke-width:10;opacity:.55}#scene .cable1{fill:none;stroke:var(--r);stroke-width:3}
#scene .hlp{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:6 4;opacity:0;transition:opacity .25s}
#scene .hlp.on{opacity:.9}
#scene .dot{fill:var(--y);stroke:#7a5200;stroke-width:1;opacity:0}
#scene .flag rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.5}#scene .flag text{font:600 13px var(--mono);fill:var(--blue)}
#scene .cam{fill:var(--blue);opacity:.85}#scene .camb{fill:var(--ysoft);opacity:0;stroke:var(--y);stroke-width:1.5}
.x12-kv{display:grid;grid-template-columns:auto 1fr auto;gap:8px 12px;align-items:center;padding:6px 16px 10px;font-size:14px}
.x12-kv span{font:500 12.5px var(--mono);color:var(--ink2)}
.x12-pins{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px 16px}
.x12-pins div{border:1.5px solid var(--blue);padding:8px;text-align:center}
.x12-pins small{display:block;color:var(--ink2);font-size:12.5px}.x12-pins b{font:600 26px var(--mono);color:var(--blue)}
.x12-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px;font-size:14px}
.x12-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x12-big{font:600 22px/1.35 var(--mono);padding:10px 16px 4px;color:var(--blue)}
.x12-big small{display:block;font:500 13.5px var(--sans);color:var(--ink2)}
`,
  steps: [
    {t: 'ไดโอดและ LED',
      p: 'ไดโอดยอมให้กระแสไหลทางเดียว คือจาก **แอโนด (A)** ไป **แคโทด (K)** และฝั่งที่มีแถบคือแคโทด เมื่อไดโอดซิลิคอนนำกระแส แรงดันจะตกเกือบคงที่ราว `0.7 V` ส่วน LED มีขั้วแบบเดียวกัน โดย **ขายาวคือแอโนด** และขอบตัวเรือนด้านที่ตัดตรงคือแคโทด',
      kv: [['ชื่อในแบบวงจร', 'ไดโอดขึ้นต้นด้วย `D` ส่วน LED อาจใช้ `D` หรือ `LED`'], ['แรงดันหลังไดโอด', 'ต่ำกว่ารางราว 0.7 V และ **เป็นเรื่องปกติ**'], ['LED ที่ใส่กลับ', 'LED จะไม่ติด และถ้าแรงดันกลับเกินพิกัด (หลายรุ่นราว 5 V) ก็พังได้'], ['LED แบบ SMD', 'เครื่องหมายต่างกันไปตามผู้ผลิต จึงต้อง **เปิด datasheet**']],
      mis: ['วัดหลังไดโอดได้ต่ำกว่าราง 0.7 V แล้วคิดว่าไดโอดเสีย ทั้งที่ค่านี้ **เป็นเรื่องปกติ**', 'ถ้าขา LED ถูกตัดจนดูไม่ออกว่าขาไหนยาว ให้ดูขอบตัวเรือนด้านที่ตัดตรงแทน เพราะด้านนั้นคือแคโทด'],
      q: {q: 'ราง 12 V ผ่านไดโอดซิลิคอนที่ใส่ถูกทาง วัดหลังไดโอดควรได้ราวเท่าไร', o: ['12 V', 'ราว 11.3 V', '0.7 V'], a: 1, w: 'ไดโอดซิลิคอนที่นำกระแสทำให้แรงดันตกราว 0.7 V จึงเหลือ 12 − 0.7 = 11.3 V และถือว่าปกติ'},
      photos: [{"f": "diode_1n4007_band.jpg", "t": "แถบสีเทาที่ปลายขวาของไดโอด 1N4007 ทั้งสามตัวคือฝั่งแคโทด"}, {"f": "led_5mm_legs.jpg", "t": "LED สีเขียวด้านหน้ามีขาหนึ่งยาวกว่า ขายาวคือแอโนดที่ต้องต่อฝั่งบวก"}],
      say: ["ชิ้นส่วนบางชนิดมีขั้ว ถ้าใส่กลับด้าน ชิ้นจะไม่ทำงาน หรืออาจพังจนรางไฟลัดลงกราวด์", "ไดโอดเป็นชิ้นที่ยอมให้กระแสไหลได้ทางเดียว คล้ายประตูที่เปิดได้ด้านเดียว", "ขาที่กระแสไหลเข้าเรียกว่าแอโนด ขาที่กระแสไหลออกเรียกว่าแคโทด และฝั่งที่มีแถบสีเทาบนตัวคือแคโทด", "ดูจุดสีเหลืองที่วิ่งจากราง 5 โวลต์ ผ่าน D1 ไปที่ TP1 กระแสไหลได้เพราะแถบหันไปทาง TP1", "เมื่อไดโอดซิลิคอนนำกระแส แรงดันจะตกราว 0.7 โวลต์ ป้ายที่ TP1 จึงอ่านได้ 5 ลบ 0.7 เท่ากับ 4.3 โวลต์ ซึ่งเป็นเรื่องปกติ", "LED ก็มีขั้วแบบเดียวกัน ขาที่ยาวกว่าคือแอโนดและต้องต่อเข้าฝั่งบวก D2 ในภาพจึงติดอยู่", "ถ้าใส่ LED กลับ มันจะไม่ติด และถ้าแรงดันกลับเกินราว 5 โวลต์ หลายรุ่นก็พังได้ ลองกดกลับขั้วในการ์ดด้านล่างดู", "สิ่งที่ต้องจำคือ แถบบนไดโอดคือแคโทด และขายาวของ LED คือแอโนด"]},
    {t: 'แถบบนตัวเก็บประจุ',
      p: 'ก่อนแปลความหมายของแถบ ต้องรู้ก่อนว่าชิ้นนั้นคืออะไร เพราะตัวเก็บประจุอะลูมิเนียมใช้ **แถบบอกขาลบ** แต่แทนทาลัม SMD รุ่นส่วนใหญ่ใช้ **แถบบอกขาบวก** ซึ่งตรงข้ามกัน บน silkscreen จะมีเครื่องหมาย **+** อยู่ข้างแผ่นทองแดงของขาบวก ให้เทียบแถบบนตัวกับเครื่องหมายนี้ทุกครั้ง',
      kv: [['อะลูมิเนียมใส่กลับ', 'ตัวเก็บประจุจะร้อน รั่ว บวม จน vent แตกได้'], ['แทนทาลัมใส่กลับ', 'ตัวเก็บประจุจะ **ลัดวงจร** ร้อนจัด และไหม้ได้'], ['ถ้าเห็นบวม มีควัน หรือได้กลิ่น', 'ให้ **ปิดไฟ เอาหน้าออกห่าง** แล้วแจ้งพี่ทันที']],
      mis: ['คิดว่าแถบบนตัวเก็บประจุแปลว่าขาลบเสมอ ทั้งที่ **แทนทาลัมส่วนใหญ่ใช้แถบบอกขาบวก**', 'เมื่อ `AOI` (กล้องตรวจบอร์ด) แจ้งว่ากลับขั้ว ควรเทียบตัวจริงกับ silkscreen แล้วเปิด BOM และ datasheet ประกอบ ถ้ายังไม่แน่ใจให้ **ถามพี่ก่อนส่งซ่อม**'],
      q: {q: 'แทนทาลัม SMD มีแถบสีเข้มที่ปลายซ้าย ในรุ่นส่วนใหญ่ปลายซ้ายคือขาอะไร', o: ['ขาลบ', 'ขาบวก', 'ไม่มีขั้ว'], a: 1, w: 'แทนทาลัมรุ่นส่วนใหญ่ใช้แถบบอกขาบวก ซึ่งตรงข้ามกับตัวเก็บประจุอะลูมิเนียมที่ใช้แถบบอกขาลบ'},
      photos: [{"f": "ecap_minus_stripe.jpg", "t": "แถบสีเทาตรงกลางที่มีขีดดำบนตัวเก็บประจุอะลูมิเนียมบอกว่าขาลบอยู่ฝั่งนี้"}, {"f": "tantalum_smd_band.jpg", "t": "แทนทาลัมสีส้มตัวนี้มีแถบสีเข้มและลูกศรเล็กที่ปลายซ้าย ซึ่งบอกขาบวก"}],
      say: ["ตัวเก็บประจุบางชนิดมีขั้ว และใช้แถบสีบนตัวบอกขา", "ปัญหาคือแถบแบบเดียวกันมีความหมายต่างกันในแต่ละชนิด เราจึงต้องรู้ก่อนว่าชิ้นนั้นคืออะไร", "ตัวเก็บประจุอะลูมิเนียมทรงกระบอก C1 ใช้แถบที่มีเครื่องหมายลบบอกขาลบ", "ดูกล้อง AOI ที่เลื่อนมาที่ C1 มันเทียบว่าแถบลบอยู่ฝั่งตรงข้ามกับเครื่องหมายบวกบน silkscreen หรือไม่", "silkscreen คือตัวหนังสือที่พิมพ์ไว้บนบอร์ด และเครื่องหมายบวกจะอยู่ข้างแผ่นทองแดงของขาบวก", "ส่วนแทนทาลัม C2 ก้อนสีส้ม รุ่นส่วนใหญ่ใช้แถบบอกขาบวก ซึ่งตรงข้ามกับแบบอะลูมิเนียม", "ถ้าใส่แทนทาลัมกลับ มันจะลัดวงจร ร้อนจัด และไหม้ได้ ถ้าเห็นควันหรือได้กลิ่น ให้ปิดไฟ เอาหน้าออกห่าง แล้วแจ้งพี่", "สิ่งที่ต้องจำคือ แถบบนตัวเก็บประจุไม่ได้แปลว่าขาลบเสมอ ต้องดูชนิดของชิ้นก่อนทุกครั้ง"]},
    {t: 'ลำดับขาทรานซิสเตอร์',
      p: 'MOSFET ในแบบวงจรขึ้นต้นด้วย `Q` ขา **G** ใช้สั่งเปิดปิด ส่วนกระแสโหลดไหลระหว่าง **D กับ S** และเวลาวัด VGS ให้วัดขา G เทียบกับขา S สิ่งที่ต้องจำคือ **ตัวถังเดียวกันอาจเรียงขาต่างกัน** เช่น 2N3904 กับ BC547 เป็น TO-92 ทั้งคู่แต่ขาสลับกัน จึงต้องดูรูป package ใน datasheet ทุกครั้ง',
      kv: [['`VGS(th)`', 'เป็นแรงดันที่ MOSFET **เพิ่งเริ่ม** นำกระแส ยังไม่ได้เปิดเต็มที่'], ['`RDS(on)`', 'รับประกันเฉพาะที่ VGS ตามที่ระบุ ถ้าเปิดไม่สุด MOSFET จะ **ร้อน**'], ['IRF630 (TO-220)', 'ขาเรียง G D S และแผ่นโลหะต่อกับขา **D** จึงมีแรงดัน ไม่ใช่ GND'], ['SOT-23', 'ให้มองจากด้านบน โดยหันด้านที่มี 2 ขาไว้ล่าง']],
      mis: ['จำลำดับขาจากรุ่นหนึ่งแล้วไปใช้กับอีกรุ่นที่ตัวถังเหมือนกัน ทำให้วัดหรือต่อผิดขา', 'แตะแผ่นโลหะของ TO-220 โดยคิดว่าเป็น GND ทั้งที่แผ่นนั้นต่อกับขา D และมีแรงดันอยู่'],
      q: {q: '2N3904 กับ BC547 ใช้ตัวถัง TO-92 เหมือนกัน ขา 1 ของแต่ละรุ่นคืออะไร', o: ['เป็น E ทั้งคู่', '2N3904 เป็น E แต่ BC547 เป็น C', 'เป็น B ทั้งคู่'], a: 1, w: 'ตามตาราง 2N3904 เรียงขาเป็น E B C แต่ BC547 เรียงเป็น C B E ถึงตัวถังจะเหมือนกันก็ตาม'},
      photos: [{"f": "to220_mosfet.jpg", "t": "เมื่อหันตัวหนังสือ IRF630 เข้าหาเรา ขาจากซ้ายไปขวาคือ G D S และแผ่นโลหะที่มีรูด้านบนต่ออยู่กับขา D"}, {"f": "sot23_on_pcb.jpg", "t": "Q3 ตรงกลางภาพเป็นตัวถัง SOT-23 ที่มีสองขาด้านหนึ่งและหนึ่งขาอีกด้าน"}],
      say: ["ทรานซิสเตอร์คือสวิตช์ที่ใช้ไฟฟ้าสั่งเปิดปิด ในแบบวงจรชื่อมักขึ้นต้นด้วย Q", "ทรานซิสเตอร์มีสามขา และแต่ละขามีหน้าที่ต่างกัน ถ้าต่อหรือวัดผิดขา วงจรจะไม่ทำงานหรือชิ้นอาจพัง", "ดูที่ IRF630 ตัวใหญ่ด้านขวา มันคือ MOSFET ที่เรียงขาเป็น G D S ขา G ใช้สั่ง และกระแสโหลดไหลระหว่าง D กับ S", "จุดสีเหลืองที่วิ่งตอนนี้คือกระแสโหลดที่ไหลจาก D ไป S เมื่อขา G มีแรงดัน", "แผ่นโลหะด้านหลังของ IRF630 ต่ออยู่กับขา D จึงมีแรงดัน ห้ามคิดว่าเป็นกราวด์", "ต่อมาดูตัวถังเล็กแบบ TO-92 รุ่น 2N3904 เรียงขาเป็น E B C แต่ BC547 ที่หน้าตาเหมือนกันทุกอย่างกลับเรียงเป็น C B E", "ตัวถัง SOT-23 ก็เป็นแบบเดียวกัน เวลาอ่านให้มองจากด้านบน และหันด้านที่มีสองขาไว้ล่าง", "สิ่งที่ต้องจำคือ ตัวถังเดียวกันอาจเรียงขาต่างกัน จึงต้องเปิดรูป package ใน datasheet ของรุ่นนั้นทุกครั้ง"]},
    {t: 'ขา 1 ของชิปและขั้วต่อ',
      p: 'ชิปในแบบวงจรขึ้นต้นด้วย `U` และบอกตำแหน่งขา 1 ด้วย **จุด** รอยเว้า หรือขอบที่ลบมุมไว้ เมื่อเจอขา 1 แล้วให้มองจาก **ด้านบน** และนับ **ทวนเข็มนาฬิกา** ส่วนขั้วต่อขึ้นต้นด้วย `J` และขา 1 มักเป็นแผ่นทองแดง **สี่เหลี่ยม** หรือมีสามเหลี่ยมหรือเลข 1 กำกับไว้',
      kv: [['BGA', 'มุมขา 1 คือลูกบัดกรีตำแหน่ง `A1`'], ['ชิปที่วางหมุนผิด 90° หรือ 180°', 'ไฟจะเข้าผิดขา จนชิปพังได้ตั้งแต่จ่ายไฟครั้งแรก'], ['สายแพ', 'เส้นสีแดงคือขา 1'], ['ตัวอักษรนำหน้าชื่อ', '`R` ตัวต้านทาน `C` ตัวเก็บประจุ `L` ตัวเหนี่ยวนำ `D` ไดโอด `Q` ทรานซิสเตอร์ `U` ชิป `J` ขั้วต่อ `TP` จุดทดสอบ (เป็นธรรมเนียมทั่วไป)']],
      mis: ['datasheet บางรูปวาด **มองจากด้านล่าง** ทำให้ซ้ายขวากลับกัน จึงควรอ่านหัวรูปก่อนทุกครั้ง', 'ภาพที่ถ่ายจากใต้บอร์ดจะเห็นขา 1 อยู่คนละฝั่งกับที่เห็นจากด้านบน'],
      q: {q: 'ถ้าวาง SOIC-8 หมุนผิดไป 180° ขา 1 ของชิปจะไปลงที่ pad ไหน', o: ['pad 1', 'pad 4', 'pad 5'], a: 2, w: 'การหมุน 180° ทำให้ทุกขาเลื่อนไปครึ่งรอบ คือ 4 ตำแหน่ง ขา 1 จึงไปลงที่ pad 5'},
      photos: [{"f": "dip8_soic8_pin1.jpg", "t": "ชิปตัวใหญ่มีหลุมกลมที่มุมซ้ายล่างบอกขา 1 ส่วนตัว SOIC ตัวเล็กใช้แถบขาวที่ขอบซ้ายบอกฝั่งขา 1"}, {"f": "header_pin1_square_pad.jpg", "t": "แผ่นทองแดงที่มุมขวาล่างของขั้วต่อเป็นสี่เหลี่ยม ส่วนแผ่นอื่นกลม แผ่นสี่เหลี่ยมนี้คือขา 1"}],
      say: ["ชิปหรือ IC ในแบบวงจรขึ้นต้นด้วย U และมีหลายขา โดยแต่ละขามีหมายเลขของมัน", "ถ้าวางชิปหมุนผิดทิศ ไฟจะเข้าผิดขา และชิปอาจพังตั้งแต่จ่ายไฟครั้งแรก", "ดูจุดกลมเล็ก ๆ ที่มุมของ U35 จุดนี้บอกว่าขาที่อยู่ใกล้ที่สุดคือขาหนึ่ง", "จากขาหนึ่ง ให้มองจากด้านบนแล้วนับทวนเข็มนาฬิกา ป้ายสีเหลืองกำลังนับให้ดูไปตามแถวล่าง แล้ววนกลับมาตามแถวบน", "ทีนี้ดูชิปที่ถูกวางหมุนไป 180 องศา จุดจะย้ายไปอยู่อีกมุม และขาหนึ่งของชิปไปลงที่ pad หมายเลขห้าของบอร์ด", "ตัวเลขสีเทาบนบอร์ดคือหมายเลข pad ส่วนป้ายสีเหลืองคือหมายเลขขาของชิป ถ้าสองเลขนี้ไม่ตรงกันแปลว่าวางผิด", "ขั้วต่อขึ้นต้นด้วย J และขาหนึ่งมักเป็นแผ่นทองแดงสี่เหลี่ยม ส่วนสายแพใช้เส้นสีแดงบอกขาหนึ่ง", "สิ่งที่ต้องจำคือ หาจุดขาหนึ่งให้เจอก่อน แล้วนับทวนเข็มนาฬิกาโดยมองจากด้านบน และระวังรูปใน datasheet ที่วาดมองจากด้านล่าง"]}
  ],
  draw(api) {
    I = api.iso(K, 360, 58);
    const {box, top, text, line, P, pts} = I;
    let s = I.grid(-2, 23, -2, 14);
    s += box(0, 0, 0, 20, 11.3, Z, 'pcb');
    const hlp = (id, x0, y0, x1, y1) => `<polygon class="hlp" id="h${id}" points="${pts([[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]])}"/>`;
    const idt = (str, id) => str.replace('<text ', `<text id="${id}" `);
    // diode branch and LED branch
    s += hlp('D', .4, .5, 7.9, 5.4);
    s += `<polyline class="trace" points="${pts(D1.map(([x, y]) => [x, y, Z]))}"/><polyline class="trace" points="${pts(LEDP.map(([x, y]) => [x, y, Z]))}"/>`;
    s += top(Z + .01, .7, 1.3, .9, 1.5, 'pad') + idt(text(1, 1.2, Z, '+5 V', 'silk', -14), 'railv');
    s += top(Z + .01, 6.8, 7.3, .95, 1.45, 'pad') + text(7.05, 1.2, Z, 'TP1', 'silk', 22);
    s += `<g id="gD1">${box(2.8, .95, Z + .1, 2.4, .5, .5, 'dbody')}${box(4.85, .93, Z + .09, .25, .54, .52, 'dband')}</g>`;
    s += text(4, 1.2, Z + .6, 'D1', 'nm', -10) + text(4.0, 1.9, Z, '1N4007', 'silk', 8);
    { const [x, y] = P(7.05, 1.2, Z + .1); s += `<g class="flag" transform="translate(${f(x + 14)},${f(y - 44)})"><rect x="0" y="-16" width="82" height="24" rx="3"/><text id="tpv" x="41" y="1" text-anchor="middle">4.30 V</text></g>`; }
    s += I.smdR(2.0, 4.3, Z, '331', {L: 1.5, W: .6, H: .3}) + text(2.75, 5.3, Z, 'R2', 'silk', 4); // LED series resistor, 330 Ω
    { const [ax, ay] = P(4.75, 4.6, Z), [kx, ky] = P(5.45, 4.6, Z), [cx, cy] = P(5.1, 4.6, Z + 2.4);
      // long leg (A) on the left, flat edge (K) on the right
      s += `<g id="gD2"><line class="lead" x1="${f(ax)}" y1="${f(ay)}" x2="${f(cx - 6)}" y2="${f(cy + 26)}"/><line class="lead" x1="${f(kx)}" y1="${f(ky - 10)}" x2="${f(cx + 6)}" y2="${f(cy + 26)}"/>
        <circle id="glow" cx="${f(cx)}" cy="${f(cy)}" r="26"/><path class="led" d="M${f(cx - 13)},${f(cy + 26)} L${f(cx - 13)},${f(cy)} A13,13 0 0 1 ${f(cx + 13)},${f(cy)} L${f(cx + 13)},${f(cy + 26)} Z"/><rect class="led" x="${f(cx - 16)}" y="${f(cy + 22)}" width="29" height="6"/></g>
        <text id="ledx" x="${f(cx + 22)}" y="${f(cy - 10)}">✕</text>`;
      s += text(6.6, 4.6, Z + 1.2, 'D2 LED', 'nm', 0) + text(4.6, 5.4, Z, 'A', 'silk', 8) + text(5.6, 5.4, Z, 'K', 'silk', 8); }
    s += top(Z + .01, 7.1, 7.7, 4.3, 4.9, 'pad') + text(7.4, 4.6, Z, 'GND', 'silk', 20);
    // capacitors
    s += hlp('C', 8.8, .5, 15, 3.6);
    s += top(Z + .01, 9.4, 9.9, 3.0, 3.4, 'pad') + top(Z + .01, 10.5, 11.0, 3.0, 3.4, 'pad') + text(9.3, 3.6, Z, '+', 'plus', 10);
    s += `<g id="gC1"></g>` + text(10.2, 2.0, Z + 2.2, 'C1 อะลูมิเนียม', 'nm', -24);
    s += text(12.0, 2.95, Z, '+', 'plus', 10) + `<g id="gC2"></g>` + text(12.2, 3.6, Z, 'C2 แทนทาลัม', 'nm', 20);
    s += `<g id="cam" style="opacity:0"><polygon class="camb" id="camb" points="-34,40 34,40 14,-6 -14,-6"/><rect class="cam" x="-16" y="-30" width="32" height="24" rx="3"/><text x="0" y="-36" text-anchor="middle" class="silk">AOI</text></g>`;
    // TO-220
    s += hlp('TO-220', 15.3, .6, 18.4, 3.1) + hlp('TO-92', 15.4, 3.6, 17.6, 5.9) + hlp('SOT-23', 17.9, 3.4, 19.8, 5.9);
    s += `<polyline class="trace" points="${pts([[16.6, 2.6, Z], [16.6, 3.3, Z], [19.5, 3.3, Z], [19.5, .7, Z]])}"/><polyline class="trace" points="${pts([[17.3, 2.6, Z], [17.3, 3.1, Z], [18.6, 3.1, Z]])}"/>`;
    [15.9, 16.6, 17.3].forEach(x => { s += line([x, 2.6, Z], [x, 2.15, Z + .9], 'lead'); });
    s += box(15.5, 1.65, Z + .7, 2.2, .5, 1.6, 'smb') + box(15.5, 1.65, Z + 2.3, 2.2, .12, 1.1, 'tab');
    { const [hx, hy] = P(16.6, 1.65, Z + 2.95); s += `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="7" ry="7" fill="var(--bg)" stroke="#6b6f75"/>`; }
    s += text(16.6, 2.15, Z + 1.5, 'IRF630', 'tcode', 4);
    [15.9, 16.6, 17.3].forEach((x, i) => { s += idt(text(x, 3.0, Z, '', 'pinl', 12), `pla${i}`); });
    // TO-92
    [15.9, 16.5, 17.1].forEach(x => { s += line([x, 4.9, Z], [x, 4.7, Z + .7], 'lead'); });
    s += box(15.7, 4.4, Z + .7, 1.6, .35, 1.0, 'smb') + text(16.5, 4.75, Z + 1.7, 'TO-92', 'silk', -6);
    [15.9, 16.5, 17.1].forEach((x, i) => { s += idt(text(x, 5.3, Z, '', 'pinl', 12), `plb${i}`); });
    // SOT-23: pins 1 and 2 at the front (bottom), pin 3 at the back (top)
    s += box(18.7, 3.75, Z, .3, .3, .18, 'leg') + box(18.2, 4.05, Z + .02, 1.3, .65, .35, 'smb') + box(18.35, 4.7, Z, .25, .3, .18, 'leg') + box(19.05, 4.7, Z, .25, .3, .18, 'leg');
    s += text(18.85, 4.3, Z + .4, 'SOT-23', 'silk', -14);
    s += idt(text(18.45, 5.4, Z, '', 'pinl', 4), 'plc0') + idt(text(19.2, 5.4, Z, '', 'pinl', 18), 'plc1') + idt(text(18.85, 3.5, Z, '', 'pinl', -8), 'plc2');
    // chip
    s += hlp('U', U.x - .5, U.y - 1.5, U.x + bodyL(16) + .5, U.y + U.d + 1.6) + `<g id="u35g"></g>`;
    // connector + ribbon
    s += hlp('J', 12.4, 7.6, 17.4, 10.6);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) { const x = 13 + c * .8, y = 8.2 + r * .8; s += top(Z + .01, x - .28, x + .28, y - .28, y + .28, c === 0 && r === 1 ? 'pad sq' : 'pad'); }
    s += box(12.6, 7.8, Z, 4.0, 1.6, .5, 'hdr');
    for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) s += line([13 + c * .8, 8.2 + r * .8, Z + .5], [13 + c * .8, 8.2 + r * .8, Z + 1.4], 'lead');
    s += text(12.4, 9.1, Z, '1', 'plus', 6) + text(17.6, 9.4, Z + .5, 'J1', 'nm', 10);
    s += `<polyline class="cable" points="${pts([[13, 10.3, Z + .2], [16.2, 10.3, Z + .2]])}"/><polyline class="cable1" points="${pts([[13, 10.1, Z + .25], [16.2, 10.1, Z + .25]])}"/>`;
    s += text(14.6, 11.1, Z, 'สายแพ เส้นแดง = ขา 1', 'silk', 6);
    for (let k = 0; k < 12; k++) s += `<circle class="dot" r="4.5"/>`;
    return s + kitSVG();
  },
  init(api) {
    drawCaps(api); drawChip(api); trLabels(api); setBranch(api);
    api.svg.onclick = e => labClick(api, e); api.svg.onkeydown = null;
  },
  before(api, k) { calm(api);
    api.chip(null); hl(api, ''); dotsOff(api); api.q('#cam').style.opacity = 0;
    if (k !== 1) { c1ok = true; c2ok = true; }
    cn = 8; crot = 0; ask = 1;
    drawCaps(api); drawChip(api); trLabels(api); setBranch(api); tags(api, k === 3);
    logReset(api, 'กด PLAY เพื่อดูขั้นนี้');
  },
  step(api, k) { CARDS[k](api); },
  cue(api, step, i) { kitCue(api, step, i, CUE, AMB); },
  async play(api, k) { startAmb(api, k, AMB);
    const P = (x, y, z = Z) => I.P(x, y, z);
    if (k === 0) {
      hl(api, 'D'); api.pan(P(4, 2)[0]); const b = branch();
      const g = []; if (d1ok) g.push({pts: S2(D1), n: 5}); if (ledok) g.push({pts: S2(LEDP), n: 6});
      const [dx, dy] = P(4, 1.2, Z + .6);
      api.chip(dx + 20, dy - 40, d1ok ? 'กระแสไหลจาก A ไป K ทางเดียว' : 'D1 ใส่กลับด้าน ไฟจึงไม่ผ่าน', d1ok ? '' : 'bad');
      if (g.length) await flow(api, g, 16000); else await api.sleep(14000);
      api.log(['D1', 'แถบ = K', d1ok ? `TP1 = ${b.v} − 0.7 = ${b.tp.toFixed(2)} V` : 'TP1 = 0 V']);
      const [lx, ly] = P(5.1, 4.6, Z + 2.4);
      api.chip(lx + 24, ly - 30, ledok ? 'D2 ติด เพราะขายาว (A) ต่อฝั่ง +' : b.led.t, ledok ? '' : b.led.c);
      api.log(['D2', 'ขายาว = A', api.res(b.led.on ? 'ติด' : 'ไม่ติด', b.led.c)]);
      if (g.length) await flow(api, g, 14000); else await api.sleep(12000);
      dotsOff(api);
    }
    if (k === 1) {
      hl(api, 'C'); const cam = api.q('#cam'), camb = api.q('#camb'); cam.style.opacity = 1; api.pan(P(12, 2)[0]);
      for (const [x, z, r, ok, h] of [[10.2, 2.2, 'C1', c1ok, 'แถบ − ต้องอยู่ฝั่งตรงข้ามกับ +'], [13.4, .8, 'C2', c2ok, 'แถบคือขาบวก ต้องอยู่ฝั่ง +']]) {
        const [x0, y0] = P(x - 2, 2.1, Z + z + 2.0), [x1, y1] = P(x, 2.1, Z + z + 2.0);
        await api.along(cam, [[x0, y0], [x1, y1]], 700);
        camb.style.opacity = .8; api.chip(x1 + 40, y1 - 10, `${r} ${h}`); await api.sleep(r === 'C1' ? 9000 : 4000);
        api.chip(x1 + 40, y1 - 10, ok ? `${r} ใส่ถูก ตรงกับ silkscreen` : `${r} กลับขั้ว ${r === 'C1' ? 'จะร้อน รั่ว และบวม' : 'จะลัดวงจรและไหม้ได้'}`, ok ? '' : 'bad');
        api.log([r, r === 'C1' ? 'แถบ = ลบ' : 'แถบ = บวก', api.res(ok ? 'ถูก' : 'กลับขั้ว', ok ? 'ok' : 'bad')]);
        await api.sleep(r === 'C1' ? 6000 : 9000); camb.style.opacity = 0;
      }
      cam.style.opacity = 0;
    }
    if (k === 2) {
      api.pan(P(17, 3)[0]); const keep = tr;
      for (const [pk, i] of [['TO-220', 0], ['TO-92', 1], ['TO-92', 2], ['SOT-23', 4]]) {
        tr = i; trLabels(api); hl(api, pk); cardTr(api);
        const t = TR[i], [x, y] = pk === 'TO-220' ? P(16.6, 2, Z + 2.5) : pk === 'TO-92' ? P(16.5, 4.6, Z + 1.7) : P(18.85, 4.3, Z + .4);
        api.chip(x + 30, y - 40, `${t.n} (${t.pk}) ขา 1 2 3 = ${t.p.split('').join(' ')}`, i === 2 ? 'may' : '');
        api.log([t.n, t.pk, t.p.split('').join(' ')]);
        if (pk === 'TO-220') {
          await api.sleep(9000); api.chip(x + 30, y - 40, 'เมื่อ G มีแรงดัน กระแสโหลดจะไหลจาก D ไป S');
          await flow(api, [{pts: S2([[19.5, .7], [19.5, 3.3], [16.6, 3.3], [16.6, 2.6]]), n: 6}, {pts: S2([[17.3, 2.6], [17.3, 3.1], [18.6, 3.1]]), n: 4}], 7000);
          dotsOff(api); api.chip(x + 30, y - 40, 'แผ่นโลหะต่อกับขา D จึงมีแรงดัน ไม่ใช่ GND', 'may');
        }
        if (i === 2) api.chip(x + 30, y - 40, 'BC547 ตัวถังเดียวกับ 2N3904 แต่ขาเรียง C B E', 'may');
        await api.sleep(pk === 'TO-220' ? 6000 : 4500);
      }
      tr = keep; trLabels(api); cardTr(api);
    }
    if (k === 3) {
      cn = 8; crot = 0; drawChip(api); tags(api, false); cardChip(api);
      hl(api, 'U'); api.pan(P(4, 9)[0]);
      const [dx, dy] = P(U.x + .35, U.y + U.d - .35, Z + .6);
      api.chip(dx + 20, dy - 60, 'จุดบอกตำแหน่งขา 1 (มองจากด้านบน)'); await api.sleep(12000);
      for (let s = 0; s < cn; s++) {
        api.q('#pt' + s).classList.add('on'); markAsk(api, s + 1);
        api.chip(dx + 20, dy - 60, `ขา ${s + 1} ${s < cn / 2 ? 'นับไปตามแถวล่าง' : 'แล้ววนกลับมาตามแถวบน'}`);
        await api.sleep(900);
      }
      markAsk(api, 0); api.log(['U35', 'จุด = ขา 1', 'นับทวนเข็มจาก 1 ถึง 8']);
      await api.sleep(2000);
      crot = 180; drawChip(api); tags(api, true); markAsk(api, 1); cardChip(api);
      api.chip(dx + 20, dy - 60, `ถ้าวางหมุน 180° ขา 1 จะไปลง pad ${padOf(1)}`, 'bad'); api.log(['U35', 'วางหมุน 180°', api.res(`ขา 1 ลง pad ${padOf(1)}`, 'bad')]);
      await api.sleep(12000);
      crot = 0; drawChip(api); tags(api, true); cardChip(api);
      hl(api, 'J'); const [jx, jy] = P(13, 9.0, Z + .5);
      api.chip(jx - 40, jy - 70, 'J1 แผ่นทองแดงสี่เหลี่ยมคือขา 1'); api.log(['J1', 'แผ่นสี่เหลี่ยม', 'ขา 1']);
      await api.sleep(8000);
    }
    api.chip(null); hl(api, '');
  },
  lab: {
    name: 'หาขา 1', run: 'สุ่มชิปใหม่',
    photos: [{"f": "spi_flash_soic8.jpg", "t": "ชิปข้างป้าย U35 บนบอร์ดจริงมีจุดกลมที่มุมซ้ายล่าง ขาที่อยู่ใกล้จุดนี้คือขา 1"}],
    say: ['ในโหมดนี้ ระบบจะสุ่มชิปที่มีจำนวนขาต่างกัน และบางครั้งก็วางหันจุดไปอีกฝั่ง', 'การ์ดด้านล่างจะบอกว่าให้หาขาหมายเลขอะไร', 'ให้หาจุดขาหนึ่งก่อน แล้วนับทวนเข็มนาฬิกา จากนั้นแตะขานั้นในภาพ', 'ถ้าแตะผิด ป้ายสีเหลืองจะขึ้นให้เห็นหมายเลขขาจริงทุกขา ลองดูว่านับพลาดตรงไหน'],
    enter(api) { calm(api);
      api.chip(null); hl(api, 'U'); dotsOff(api); api.pan(I.P(4, 9)[0]);
      Lb.tries = 0; Lb.right = 0;
      api.cardB('ผลที่แตะ', '', api.logTable(['โจทย์', 'ที่แตะ', 'ผล'], 'แตะขาบนชิปในภาพ'));
      newRound(api); api.side(labSide());
    },
    async go(api) { startAmb(api, 'lab', AMB); newRound(api); api.side(labSide()); }
  }
});
}
