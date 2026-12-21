/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 23 fixture, pogo pin, golden unit และหาว่าใครเสีย
   Facts: TestBench/handbook/summary/p23_fixture.py (root-cause rule and suspects also in p25_debug.py)
   Real logic: golden / known-bad start-of-shift decision, station correlation deltas against a window,
   2 x 2 swap (DOE) reading "fail follows what", and a lab that keeps only the suspects consistent with every run. */
{
/* ---------- layout ---------- */
let I;
const K = 20, CZ = K * 0.72;
const SX = [0, 8, 16], SN = ['FCT-01', 'FCT-02', 'FCT-03'];
const ANCHOR = [2.5, 2, 1.3];
const HOME = {brd: [6.6, 7.6, .4], gld: [-3.4, 5.4, .75], kb: [-3.4, 7.9, .75]};
const TAG = {brd: 'SN 0137', gld: 'golden', kb: 'known-bad'};
let fxAt = [1, 2, 3];               // station index -> fixture number
const where = {brd: null, gld: null, kb: null};
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dlt = p => sub2(I.P(...p), I.P(...ANCHOR));
const fxD = s => sub2(I.P(SX[s], 0), I.P(0, 0));
const homeD = id => dlt(HOME[id]);

/* ---------- state ---------- */
const MODES = [['ปกติ', 1], ['เข็มค้าง ไม่เด้งกลับ', .5], ['ปลายเข็มมีคราบ', .6], ['pad เลื่อน', 0]];
let pin = 0, presses = [];
let gRes = 0, kRes = 0;                       // step 2 choices
let REF = 3.300, RD = [3.302, 3.298, 3.351], WIN = 20;  // step 3 (ตัวอย่าง)
let grid = [[1, 1], [0, 0]];                   // step 4: rows fixture #1 #2, cols FCT-01 FCT-02, 1 = ผ่าน
let n = 0;
const LB = {unit: 'brd', st: 1, swap: false, cul: 'fix', runs: [], verdict: null};
const CUL = {brd: 'บอร์ด SN 0137', fix: 'fixture #2', st: 'สถานี FCT-02'};

/* ---------- motion that follows the teacher ----------
   cue() starts a short action for each sentence. seq marks the newest action: T/Z/mv stop moving things
   (and throw 'cut') as soon as a newer action or a new step starts, so two actions never fight. */
let seq = 0;
const want = {brd: null, gld: null, kb: null}, plDown = {1: 0, 2: 0, 3: 0};
const talking = () => !!document.querySelector('#teach li.now');
const T = (api, ms, fn) => { const my = seq; return api.tween(ms, (e, k) => { if (my === seq) fn(e, k); }).then(() => { if (my !== seq) throw 'cut'; }); };
const Z = (api, ms) => { const my = seq; return api.sleep(ms).then(() => { if (my !== seq) throw 'cut'; }); };
function mv(api, el, pts, ms) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  const at = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; };
  return T(api, ms ?? Math.max(380, tot * 2.4), e => api.at(el, at(e * tot)));
}
function fire(api, fn) { seq++; settle(api); fn().catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); }); }
// snap everything a cut action left half-way to where it was going
function settle(api) {
  ['brd', 'gld', 'kb'].forEach(id => want[id] == null ? park(api, id) : dock(api, id, want[id]));
  setFx(api); [1, 2, 3].forEach(j => plateAt(api, j, plDown[j]));
  api.q('#ispk').style.opacity = 0;
}

/* ---------- scene helpers ---------- */
const P3 = (...p) => I.P(...p);
function stOn(api, s) { api.qa('.x23-st').forEach((g, k) => g.classList.toggle('on', k === s)); if (s >= 0) api.pan(P3(SX[s] + 2.5, 0)[0]); }
function setRd(api, s, t) { api.q('#rd' + s).textContent = t; }
function lamp(api, s, c) { api.q('#lp' + s).setAttribute('class', 'x23-lamp ' + (c || '')); }
function chipSt(api, s, t, c) { const [x, y] = s === 2 ? [IX - 320, 150] : P3(SX[s] + 4.6, -2.4, 4.2); api.chip(x, y, t, c); } // FCT-03: keep the chip clear of the pogo-pin inset
function setFx(api) { fxAt.forEach((j, s) => api.at('#fx' + j, fxD(s))); }
function park(api, id) { const el = api.q('#b-' + id); api.q('#top').appendChild(el); api.at(el, homeD(id)); where[id] = want[id] = null; }
function dock(api, id, s) { const el = api.q('#b-' + id); api.q('#slot' + fxAt[s]).appendChild(el); api.at(el, [0, 0]); where[id] = want[id] = s; }
async function carry(api, id, s) {
  if (where[id] === s && want[id] === s) return;
  const el = api.q('#b-' + id), from = where[id] == null ? homeD(id) : fxD(where[id]);
  api.q('#top').appendChild(el); api.at(el, from); want[id] = s;
  const to = s == null ? homeD(id) : fxD(s), up = 48;
  await mv(api, el, [from, [from[0], from[1] - up], [to[0], to[1] - up], to]);
  if (s == null) park(api, id); else dock(api, id, s);
}
function plateAt(api, j, v) { api.at('#pl' + j, [0, v * 1.1 * CZ]); api.at('#pins' + j, [0, v * 2.5]); }
const press = (api, s, down) => { const j = fxAt[s]; if (plDown[j] === +down) return Promise.resolve(); plDown[j] = +down; return T(api, 380, e => plateAt(api, j, down ? e : 1 - e)); };
async function swapFx(api) {
  const a = fxAt[0], b = fxAt[1], A = fxD(0), B = fxD(1), up = 64;
  const [ax, ay] = P3(SX[0] + 8, 1, 3.5); api.chip(ax, ay, 'สลับ fixture #' + a + ' กับ #' + b, 'may');
  fxAt[0] = b; fxAt[1] = a;   // set first so a cut action snaps to the swapped places
  await Promise.all([mv(api, api.q('#fx' + a), [A, [A[0], A[1] - up], [B[0], B[1] - up], B], 1700),
    mv(api, api.q('#fx' + b), [B, [B[0], B[1] + 22], [A[0], A[1] + 22], A], 1700)]);
  api.chip(null);
}
function logReset(api, empty) { n = 0; api.cardB('บันทึกผล', 'ค่าและซีเรียลเป็นตัวอย่าง', api.logTable(['#', 'บอร์ด', 'สถานี', 'fixture', 'ผล'], empty)); }
function logRow(api, id, s, res, cls) { api.log([++n, api.esc(TAG[id]), SN[s], '#' + fxAt[s], api.res(res, cls)], cls === 'bad' ? 'bad' : ''); }
async function runTest(api, id, s, ok, read, chipText) {
  stOn(api, s); lamp(api, s, ''); setRd(api, s, '…');
  await press(api, s, true);
  chipSt(api, s, 'เข็มแตะ test pad พร้อมกัน');
  await Z(api, 700);
  setRd(api, s, read); lamp(api, s, ok ? 'ok' : 'bad');
  logRow(api, id, s, ok ? 'PASS' : 'FAIL', ok ? 'ok' : 'bad');
  chipSt(api, s, chipText || (ok ? 'PASS' : 'FAIL'), ok ? '' : 'bad');
  await Z(api, 1100);
  await press(api, s, false);
}

/* ---------- pogo pin close-up (2D) ---------- */
const IX = 770, IY = 62;
const springPts = (top, bot) => { let s = '', m = 12; for (let i = 0; i <= m; i++) s += `${i % 2 ? 140 : 120},${(top + (bot - top) * i / m).toFixed(1)} `; return s; };
function inset(api, bd, pl) {   // bd = board drop px, pl = plunger push px
  api.at('#ibrd', [0, bd]); api.at('#iplg', [0, pl]);
  api.q('#ispr').setAttribute('points', springPts(170 + pl, 326));
}
function insetMode(api, m = pin) {
  api.q('#ismg').style.opacity = m === 2 ? 1 : 0;
  api.at('#ipad', [m === 3 ? 44 : 0, 0]);
  inset(api, 0, m === 1 ? 10 : 0);
  api.q('#ist').textContent = MODES[m][0]; api.q('#ist').setAttribute('class', 'x23-ist ' + (m ? 'may' : ''));
}
// one press of the close-up pin; m = pin state, hit forces the result, f = speed factor (1 normal, <1 faster)
async function pressPin(api, m = pin, hit = Math.random() < MODES[m][1], f = 1) {
  const p0 = m === 1 ? 10 : 0, cy = m === 3 ? 42 : 49;
  await T(api, 520 * f, e => { const bd = 33 * e; inset(api, bd, Math.max(p0, cy + bd - 70)); });
  api.q('#ispk').style.opacity = hit ? 1 : 0;
  api.q('#ist').textContent = hit ? 'แตะ ไฟผ่าน' : 'ไม่แตะ'; api.q('#ist').setAttribute('class', 'x23-ist ' + (hit ? 'ok' : 'bad'));
  await Z(api, 650 * f);
  api.q('#ispk').style.opacity = 0;
  await T(api, 420 * f, e => { const bd = 33 * (1 - e); inset(api, bd, Math.max(p0, cy + bd - 70)); });
  return hit;
}

/* ---------- cards ---------- */
function cardPin(api) {
  const hits = presses.filter(Boolean).length;
  api.cardA('สภาพเข็มหนึ่งตัว', 'เลือกสภาพ แล้วกดลอง 10 ครั้ง', `<div class="defs">${MODES.map((m, i) => `<button data-m="${i}" aria-pressed="${i === pin}">${m[0]}</button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button id="x23-p10">กด fixture 10 ครั้ง</button></div>
   ${presses.length ? `<div class="x23-hits">${presses.map((h, i) => `<span class="${h ? 'ok' : 'bad'}">${i + 1}</span>`).join('')}</div>
   <p class="defnote">แตะ ${hits} จาก ${presses.length} ครั้ง ${hits === presses.length ? api.res('ทุกครั้ง', 'ok') : hits ? api.res('แตะบ้างไม่แตะบ้าง', 'may') : api.res('ไม่แตะเลย', 'bad')}<br>${hits === presses.length ? 'ขั้นทดสอบที่ใช้เข็มตัวนี้จะผ่านทุกแผ่น' : hits ? 'ขั้นทดสอบที่ใช้เข็มตัวนี้จะ fail เป็น ๆ หาย ๆ ทำให้บอร์ดดีก็ตกได้' : 'ขั้นทดสอบที่ใช้เข็มตัวนี้จะ fail ทุกแผ่น'} (ผลสุ่ม เป็นตัวอย่าง)</p>` : '<p class="defnote">ภาพขยายทางขวาจะเปลี่ยนตามสภาพเข็มที่เลือก</p>'}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-m]');
    if (b) { pin = +b.dataset.m; presses = []; insetMode(api); cardPin(api); return; }
    if (e.target.closest('#x23-p10')) { presses = Array.from({length: 10}, () => Math.random() < MODES[pin][1]); cardPin(api); }
  };
}
function shiftVerdict() {
  if (gRes === 2) return ['หยุด แจ้งพี่', 'bad', 'golden fail จึงควรสงสัย **สถานีก่อน** ไม่ใช่บอร์ด และยังไม่ควรทดสอบบอร์ดผลิต'];
  if (gRes === 1) return ['หยุด แจ้งพี่', 'bad', 'golden ผ่านก็จริง แต่ค่าไม่ใกล้ของเดิม แปลว่าสถานีวัดได้ไม่ตรง ควรไล่ดูเครื่องวัด สาย หรือเข็มก่อน'];
  if (kRes === 1) return ['หยุด แจ้งพี่', 'bad', 'known-bad ผ่าน แปลว่าสถานี **อาจจับของเสียไม่ได้แล้ว**'];
  return ['เริ่มทดสอบบอร์ดผลิตได้', 'ok', 'golden ผ่านและได้ค่าใกล้ของเดิม ส่วน known-bad fail ที่ขั้นที่กำหนด แปลว่าสถานีพร้อมใช้งาน'];
}
const G_OPT = ['PASS ค่าใกล้ของเดิม', 'PASS แต่ค่าห่างจากเดิม', 'FAIL'], K_OPT = ['FAIL ที่ขั้นที่กำหนด', 'PASS'];
function cardShift(api) {
  const [v, c, why] = shiftVerdict();
  api.cardA('เช็กสถานีก่อนเริ่มกะ', 'เลือกผล แล้วกด PLAY เพื่อดูในภาพ', `<div class="x23-row"><b>golden</b><div class="defs">${G_OPT.map((o, i) => `<button data-g="${i}" aria-pressed="${i === gRes}">${o}</button>`).join('')}</div></div>
   <div class="x23-row"><b>known-bad</b><div class="defs">${K_OPT.map((o, i) => `<button data-k="${i}" aria-pressed="${i === kRes}">${o}</button>`).join('')}</div></div>
   <p class="defnote">${api.res(v, c)} ${api.md(why)}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-g],[data-k]'); if (!b) return; if (b.dataset.g) gRes = +b.dataset.g; else kRes = +b.dataset.k; cardShift(api); };
}
const corr = () => RD.map(r => Math.round((r - REF) * 1000 * 10) / 10);
function cardCorr(api) {
  const d = corr();
  api.cardA('golden ตัวเดียว วัดทุกสถานี', 'แก้ตัวเลขได้ ค่าเป็นตัวอย่าง', `<div class="x23-corr">
   <label>golden ค่าเดิม (V)<input id="x23-ref" type="number" step="0.001" value="${REF.toFixed(3)}"></label>
   <label>ช่วงที่ยอมให้ห่าง (± mV)<input id="x23-win" type="number" step="1" min="1" value="${WIN}"></label>
   ${RD.map((r, i) => `<label>${SN[i]} วัดได้ (V)<input data-r="${i}" type="number" step="0.001" value="${r.toFixed(3)}"></label>`).join('')}</div>
   <div class="x23-dl">${d.map((x, i) => `<div><span>${SN[i]}</span><i><u style="left:50%"></u><b style="left:${Math.max(2, Math.min(98, 50 + x / (WIN * 3) * 50))}%" class="${Math.abs(x) > WIN ? 'bad' : 'ok'}"></b><em style="left:${50 - 100 / 6}%"></em><em style="left:${50 + 100 / 6}%"></em></i><span>${x > 0 ? '+' : ''}${x} mV</span>${Math.abs(x) > WIN ? api.res('หยุดไว้ก่อน', 'bad') : api.res('ใกล้กัน', 'ok')}</div>`).join('')}</div>
   <p class="defnote">ระยะห่างคือค่าที่สถานีวัดได้ลบด้วยค่าเดิมของ golden ส่วนเส้นประคือ ±${WIN} mV<br>ถ้าสถานีไหนห่างเกินช่วงนี้ <b>ถึงจะยังผ่านเกณฑ์ก็ต้องหยุดไว้ก่อน</b> แล้วไล่ดูเครื่องวัด สาย หรือเข็ม</p>`);
  api.A.onchange = e => {
    const t = e.target, v = +t.value; if (!isFinite(v)) return;
    if (t.id === 'x23-ref') REF = v; else if (t.id === 'x23-win') WIN = Math.max(1, v); else if (t.dataset.r) RD[+t.dataset.r] = v; else return;
    cardCorr(api);
  };
  api.A.oninput = null;
}
function doeVerdict(g) {
  const all = g.flat(), f = all.filter(x => !x).length;
  const byFix = g[0][0] === g[0][1] && g[1][0] === g[1][1], bySt = g[0][0] === g[1][0] && g[0][1] === g[1][1];
  if (!f) return ['ไม่ fail เลย', 'may', 'เรายังทำให้ fail ซ้ำไม่ได้ แต่อย่าเพิ่งปิดงานว่าไม่พบปัญหา เพราะอาการที่เป็น ๆ หาย ๆ คือเบาะแส'];
  if (f === 4) return ['fail ทุกช่อง', 'may', 'fail ไม่ได้ตาม fixture หรือสถานี การสลับแบบนี้จึงยังแยกต้นเหตุไม่ได้ ควรถามพี่ที่หน้างาน'];
  if (byFix) return [`fail ตาม fixture #${g[0][0] ? 2 : 1}`, 'bad', `ควรเปิดดูเข็มของ fixture #${g[0][0] ? 2 : 1} เช่นหาเข็มที่กดแล้วไม่เด้งกลับ`];
  if (bySt) return [`fail ตามสถานี ${SN[g[0][0] ? 1 : 0]}`, 'bad', 'ควรไล่ที่ตัวสถานี ได้แก่เครื่องวัด แหล่งจ่าย PC หรือโปรแกรม'];
  return ['ไม่ตามอะไรชัด', 'may', 'fail แค่ช่องเดียว ควรทดสอบซ้ำเพื่อยืนยันก่อนสรุป'];
}
function cardDoe(api) {
  const [v, c, why] = doeVerdict(grid);
  api.cardA('สลับ fixture กับสถานี 2 × 2', 'แตะช่องเพื่อเปลี่ยนผล', `<table class="x23-doe"><thead><tr><th>golden ตัวเดิม</th><th>FCT-01</th><th>FCT-02</th></tr></thead><tbody>
   ${grid.map((r, i) => `<tr><th>fixture #${i + 1}</th>${r.map((x, j) => `<td><button data-c="${i}${j}" class="${x ? 'ok' : 'bad'}">${x ? 'ผ่าน' : 'fail'}<small>${(i === j) ? 'ปกติ' : 'สลับมา'}</small></button></td>`).join('')}</tr>`).join('')}</tbody></table>
   <p class="defnote">${api.res(v, c)} ${api.esc(why)}<br>จะเรียกว่า <code>root cause</code> ได้ก็ต่อเมื่อ <b>แก้แล้ว fail หาย และพอใส่ของเดิมกลับเข้าไป fail ก็กลับมา</b></p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const [i, j] = b.dataset.c; grid[+i][+j] ^= 1; cardDoe(api); };
}
const CARDS = [cardPin, cardShift, cardCorr, cardDoe];

/* ---------- lab: who is guilty ---------- */
const failsUnder = (h, r) => h === 'brd' ? r.unit === 'brd' : h === 'fix' ? r.fix === 2 : r.st === 1;
const left = () => ['brd', 'fix', 'st'].filter(h => LB.runs.every(r => failsUnder(h, r) === !r.ok));
function labCard(api) {
  const seg = (k, opts) => `<div class="defs">${opts.map(([v, t]) => `<button data-${k}="${v}" aria-pressed="${String(LB[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  api.cardA('ตั้งการทดสอบครั้งถัดไป', 'เปลี่ยนทีละอย่าง แล้วกดปุ่ม ทดสอบ', `<div class="x23-row"><b>ทดสอบด้วย</b>${seg('unit', [['brd', 'บอร์ด SN 0137'], ['gld', 'golden']])}</div>
   <div class="x23-row"><b>สถานี</b>${seg('st', [[0, 'FCT-01'], [1, 'FCT-02']])}</div>
   <div class="x23-row"><b>fixture</b>${seg('swap', [[false, '#1 อยู่ FCT-01 #2 อยู่ FCT-02'], [true, 'สลับ #1 กับ #2']])}</div>
   <div class="x23-row"><b>สรุปว่าเสียที่</b><div class="defs">${Object.entries(CUL).map(([k, t]) => `<button data-acc="${k}">${t}</button>`).join('')}<button data-new="1">เคสใหม่</button></div></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b || !api.A.contains(b)) return;
    if (b.dataset.unit) LB.unit = b.dataset.unit;
    else if (b.dataset.st) LB.st = +b.dataset.st;
    else if (b.dataset.swap) LB.swap = b.dataset.swap === 'true';
    else if (b.dataset.acc) { LB.verdict = b.dataset.acc; api.side(labSide(api)); return; }
    else if (b.dataset.new) { labEnter(api, true); return; }
    labCard(api);
  };
}
function labSide(api) {
  const L = left(), pend = LB.runs.length;
  let out = `<div class="blk stepc"><h3><i>?</i>บอร์ด fixture หรือสถานี</h3><p>บอร์ด <b>SN 0137</b> fail ที่ขั้น I2C บนสถานี FCT-02 ซึ่งใช้ fixture #2 อยู่ ผู้ต้องสงสัยมีสามตัว ให้เปลี่ยน <b>ทีละอย่าง</b> แล้วกด <b>ทดสอบ</b> เพื่อดูว่า fail ตามอะไรไป เมื่อหลักฐานพอแล้วค่อยสรุป</p></div>
   <div class="blk"><div class="kv"><div>ทดสอบไปแล้ว</div><div>${pend} ครั้ง</div><div>ผู้ต้องสงสัยที่ยังเหลือ</div><div>${L.map(h => `<b>${CUL[h]}</b>`).join(', ') || '—'}</div></div>
   <p class="sample" style="margin-top:8px">ตัวที่ยังเหลือคือตัวที่อธิบายผลได้ตรงกับการทดสอบทุกครั้ง</p></div>`;
  if (LB.verdict) {
    const right = LB.verdict === LB.cul, sure = L.length === 1, two = LB.runs.some(r => r.changed > 1);
    const fix = {brd: 'fail ตามบอร์ดไปทุกที่ ขั้นต่อไปคือไล่รางไฟด้วยมิเตอร์กับแบบวงจร ถ้ายังไม่เจอก็ส่ง `FA`', fix: 'fail ตาม fixture #2 ไป พอเปิดดูก็เจอเข็มขา SCL ที่กดแล้วไม่เด้งกลับ', st: 'fail อยู่ที่ FCT-02 เสมอ ทั้งกับ golden และบอร์ด ไม่ว่าจะใช้ fixture ตัวไหน จึงต้องไล่ที่ตัวสถานี'}[LB.cul];
    out += `<div class="blk"><div class="result">${right ? `<b class="ok">ถูกต้อง ต้นเหตุคือ ${CUL[LB.cul]}</b>` : `<b class="bad">ยังไม่ใช่ ต้นเหตุจริงคือ ${CUL[LB.cul]}</b>`}<br>${api.md(fix)}<br>
     ${sure ? 'หลักฐานที่ทดสอบมาแยกต้นเหตุได้ขาดแล้ว' : `<b class="may">หลักฐานยังแยกไม่ขาด</b> เพราะยังเหลือผู้ต้องสงสัย ${L.length} ตัว${right ? ' ครั้งนี้จึงถูกเพราะเดา' : ''}`}
     ${two ? '<br><b class="may">มีครั้งที่เปลี่ยนสองอย่างพร้อมกัน</b> ผลของครั้งนั้นจึงบอกไม่ได้ว่าอะไรทำให้ผลเปลี่ยน' : ''}<br>
     ก่อนปิดงาน ต้องแก้แล้ว fail หาย และใส่ของเดิมกลับแล้ว fail กลับมา ถึงจะเรียกว่า <code>root cause</code> ได้</div></div>`;
  }
  return out;
}
function labEnter(api, fresh) {
  resetScene(api);
  if (fresh || !LB.cul) LB.cul = ['brd', 'fix', 'st'][Math.floor(Math.random() * 3)];
  LB.unit = 'brd'; LB.st = 1; LB.swap = false; LB.verdict = null;
  LB.runs = [{unit: 'brd', st: 1, fix: 2, ok: false, changed: 0}];
  logReset(api, '');
  api.log([++n, 'SN 0137', 'FCT-02', '#2', api.res('FAIL I2C', 'bad')], 'bad');
  dock(api, 'brd', 1); setRd(api, 1, 'I2C fail'); lamp(api, 1, 'bad');
  labCard(api); api.side(labSide(api));
}

/* ---------- scene ---------- */
function rack(s) {
  const x0 = SX[s], {box, fy, text, P} = I, f = v => v.toFixed(1);
  let g = `<polygon class="x23-hl" points="${I.pts([[x0 - .4, -3.8, 0], [x0 + 5.4, -3.8, 0], [x0 + 5.4, 4, 0], [x0 - .4, 4, 0]])}"/>`;
  g += box(x0 + .2, -3.4, 0, 4.6, 2, 3.4);
  g += fy(-1.4, x0 + .5, x0 + 3.5, 2.25, 3.2, 'scr');
  g += fy(-1.4, x0 + .5, x0 + 2.1, .35, 1.45, 'dk') + fy(-1.4, x0 + 2.5, x0 + 4.5, .35, 1.45, 'lt');
  for (let k = 0; k < 3; k++) g += fy(-1.4, x0 + 2.75 + k * .6, x0 + 3.05 + k * .6, .6, .9, 'dk');
  g += fy(-1.4, x0 + .7, x0 + 1.9, 1.0, 1.3, 'lt');
  const [rx, ry] = P(x0 + 2, -1.4, 2.5), [lx, ly] = P(x0 + 4.1, -1.4, 2.75);
  g += `<text class="x23-rd" id="rd${s}" transform="matrix(.866 .5 0 1 ${f(rx)} ${f(ry)})" text-anchor="middle">—</text><circle class="x23-lamp" id="lp${s}" cx="${f(lx)}" cy="${f(ly)}" r="7"/>`;
  g += text(x0 + 2.5, -3.4, 3.4, SN[s], 'nm', -10);
  return `<g class="x23-st" id="rk${s}">${g}</g>`;
}
function fixture(j) {
  const {box, line, text} = I;
  let g = box(0, .4, 0, 5, 3.2, 1.0, 'x23-fxb') + `<g id="pins${j}">`;
  for (let a = 0; a < 7; a++) for (let b = 0; b < 5; b++) {
    const x = .9 + a * .53, y = 1.0 + b * .5, scl = a === 4 && b === 2;
    g += line([x, y, 1.0], [x, y, 1.27], 'x23-pin' + (scl ? ' x23-scl' : '')).replace('<line', scl ? `<line id="scl${j}"` : '<line');
  }
  g += '</g>' + box(.15, .55, 1, .3, .3, 1.9, 'x23-post') + box(4.55, .55, 1, .3, .3, 1.9, 'x23-post');
  g += `<g id="slot${j}"></g>`;
  g += `<g class="x23-plate" id="pl${j}">${box(-.05, .35, 2.55, 5.1, 3.3, .28)}${box(2, 1.6, 2.83, 1, .7, .3)}</g>`;
  g += box(.15, 3.15, 1, .3, .3, 1.9, 'x23-post') + box(4.55, 3.15, 1, .3, .3, 1.9, 'x23-post');
  { const [a, b] = I.P(2.5, 3.6, .3); g += `<text class="x23-fl" transform="matrix(.866 .5 0 1 ${a.toFixed(1)} ${b.toFixed(1)})" text-anchor="middle">fixture #${j}</text>`; }
  return `<g id="fx${j}">${g}</g>`;
}
function boardG(id) {
  const {box, P, top, path} = I, f = v => v.toFixed(1), [tx, ty] = P(2.5, 2, 1.6), z = 1.4;
  let pads = '';
  for (const [x, y] of [[.9, 1.2], [.9, 2.7], [4.0, 1.2], [4.0, 2.7], [1.3, 2.75], [3.4, 1.15], [3.6, 2.75]]) pads += top(z + .002, x, x + .22, y, y + .22, 'x23-gp');
  const silk = path([[1.75, 1.35, z], [3.25, 1.35, z], [3.25, 2.65, z], [1.75, 2.65, z], [1.75, 1.35, z]], 'x23-silk');
  const [dx, dy] = P(2.05, 1.7, 1.56);
  return `<g id="b-${id}" class="x23-b ${id}">${box(.6, .9, 1.28, 3.8, 2.2, .12, 'x23-pcb')}${pads}${silk}${box(1.9, 1.5, 1.4, 1.2, 1, .16, 'x23-ic')}<circle class="x23-p1" cx="${f(dx)}" cy="${f(dy)}" r="1.8"/><g class="tag"><rect x="${f(tx - 40)}" y="${f(ty - 34)}" width="80" height="22" rx="4"/><text x="${f(tx)}" y="${f(ty - 18.5)}" text-anchor="middle">${TAG[id]}</text></g></g>`;
}
function insetG() {
  return `<g transform="translate(${IX},${IY})"><rect class="x23-frame" x="0" y="-26" width="258" height="404"/>
   <text class="x23-sm" x="10" y="-8">ภาพขยาย pogo pin หนึ่งตัว</text>
   <g id="iplg"><rect class="x23-plg" x="122" y="78" width="16" height="96" rx="2"/><path class="x23-plg" d="M122 80 L130 70 L138 80Z"/><ellipse id="ismg" cx="130" cy="74" rx="9" ry="4"/></g>
   <rect class="x23-brl" x="112" y="150" width="36" height="180" rx="3"/>
   <polyline class="x23-spr" id="ispr" points="${springPts(170, 326)}"/>
   <g id="ibrd"><rect class="x23-pcb2" x="16" y="18" width="226" height="24"/><rect id="ipad" class="x23-pad" x="112" y="42" width="36" height="7"/><circle id="ispk" cx="130" cy="58" r="8"/></g>
   <text class="x23-nt" x="160" y="64">test pad</text><text class="x23-nt" x="148" y="108">ปลาย + แกนเลื่อน</text>
   <text class="x23-nt" x="156" y="250">สปริงข้างใน</text><text class="x23-nt" x="156" y="318">กระบอก</text>
   <text class="x23-sm" x="10" y="12">บอร์ด</text>
   <text id="ist" class="x23-ist" x="12" y="362">ปกติ</text>
   <text class="x23-sm" x="12" y="190">กดแล้วยุบ</text><text class="x23-sm" x="12" y="208">ปล่อยแล้วเด้งกลับ</text></g>`;
}
function resetScene(api) {
  seq++; Object.keys(want).forEach(id => want[id] = null); [1, 2, 3].forEach(j => plDown[j] = 0);
  api.chip(null); stOn(api, -1);
  fxAt = [1, 2, 3]; setFx(api); [1, 2, 3].forEach(j => plateAt(api, j, 0));
  ['brd', 'gld', 'kb'].forEach(id => park(api, id));
  [0, 1, 2].forEach(s => { setRd(api, s, '—'); lamp(api, s, ''); });
  api.qa('.x23-scl').forEach(e => e.classList.remove('bad'));
  insetMode(api);
}

/* ---------- what each teacher sentence shows (steps 0-3, then the lab) ---------- */
let busyPin = false;
const chipIn = (api, t, c) => api.chip(IX + 6, IY + 392, t, c);
async function pinRun(api, list, f, label) {   // list of [mode, hit]
  busyPin = true;
  try {
    let h = 0;
    for (let r = 0; r < list.length; r++) {
      const [m, hit] = list[r]; insetMode(api, m);
      if (await pressPin(api, m, hit, f)) h++;
      if (label) chipIn(api, label(r + 1, h), h === r + 1 ? '' : 'may');
    }
    return h;
  } finally { busyPin = false; }
}
async function wiggle(api, sel, n = 2) {   // hop in place from wherever the thing sits now
  const el = api.q(sel), m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(el.getAttribute('transform') || '') || [0, 0, 0], x = +m[1], y = +m[2];
  await T(api, 900 * n, e => api.at(el, [x, y - 6 * Math.abs(Math.sin(e * Math.PI * n))]));
  api.at(el, [x, y]);
}
async function blink(api, s, c, n = 4) {
  for (let r = 0; r < n; r++) { lamp(api, s, r % 2 ? c : ''); await Z(api, 300); }
  lamp(api, s, c);
}
const TEN = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0];   // 5 of 10 presses touch (ตัวอย่างในคำอธิบาย)
const CUE = [
  [ // step 0: fixture and pogo pin
    async api => { stOn(api, 0); chipSt(api, 0, 'fixture: เข็มเป็นร้อยเป็นพันตัว ชี้ขึ้นหาบอร์ด'); await wiggle(api, '#pins1', 3); },
    async api => { stOn(api, 0); chipIn(api, 'pogo pin: กดแล้วยุบ ปล่อยแล้วเด้งกลับ'); await pinRun(api, [[0, 1], [0, 1], [0, 1]]); },
    async api => {
      stOn(api, 0); chipSt(api, 0, 'บอร์ดลอยเข้าไปวางบน fixture');
      await carry(api, 'brd', 0); await press(api, 0, true);
      chipSt(api, 0, 'ฝาบนกดลง เข็มทุกตัวแตะ test pad พร้อมกัน'); await wiggle(api, '#pins1', 2);
    },
    async api => { stOn(api, 0); await carry(api, 'brd', 0); await press(api, 0, true); chipIn(api, 'ปลายยุบเข้ากระบอก สปริงหดตัว'); await pinRun(api, [[0, 1], [0, 1]], 1.6); },
    async api => {
      stOn(api, 0); chipIn(api, 'pad เลื่อนไปนิดเดียว: แตะพลาด', 'may'); await pinRun(api, [[3, 0], [3, 0]]);
      chipIn(api, 'ปลายเข็มค้าง ไม่เด้งกลับ: แตะพลาด', 'may'); await pinRun(api, [[1, 0], [1, 1]]);
    },
    async api => {
      stOn(api, 0); lamp(api, 0, ''); setRd(api, 0, '…');
      const h = await pinRun(api, TEN.map(x => [2, !!x]), .55, (r, h) => `กด ${r} ครั้ง แตะ ${h} ครั้ง`);
      setRd(api, 0, 'FAIL'); chipSt(api, 0, `แตะ ${h} จาก 10 ครั้ง บอร์ดดีก็ตกได้ เป็น ๆ หาย ๆ`, 'bad'); await blink(api, 0, 'bad');
    },
    async api => {
      stOn(api, 0); api.q('#scl1').classList.add('bad'); insetMode(api, 0);
      chipSt(api, 0, 'fail ซ้ำจุดเดิมหลายแผ่น: สงสัย fixture ก่อนโทษบอร์ด', 'bad');
      for (let r = 0; r < 6; r++) { api.q('#scl1').classList.toggle('bad', r % 2 === 0); await Z(api, 350); }
      api.q('#scl1').classList.add('bad');
    }
  ],
  [ // step 1: golden and known-bad
    async api => { stOn(api, -1); api.chip(...P3(-3.4, 4.6, 2.6), 'golden: บอร์ดดีที่รู้ค่าแน่ ๆ 3.300 V'); await wiggle(api, '#b-gld', 2); },
    async api => { stOn(api, 0); chipSt(api, 0, 'ต้นกะ: ทดสอบ golden ก่อนบอร์ดผลิต'); setRd(api, 0, '—'); await blink(api, 0, '', 2); await Z(api, 400); },
    async api => {
      const [gTxt, gOk] = [['3.301 V', true], ['3.342 V', true], ['FAIL', false]][gRes];
      await carry(api, 'gld', 0); await runTest(api, 'gld', 0, gOk, gTxt, gRes === 2 ? 'golden FAIL' : 'จอสถานีแสดงค่าที่วัดได้ ' + gTxt);
    },
    async api => {
      await carry(api, 'gld', 0); stOn(api, 0);
      const v = [3.301, 3.342][gRes];
      if (v) { setRd(api, 0, v.toFixed(3) + ' V'); lamp(api, 0, gRes ? 'bad' : 'ok'); chipSt(api, 0, gRes ? `ห่างจาก 3.300 V ถึง ${Math.round((v - 3.3) * 1000)} mV ไม่ใกล้ของเดิม` : 'ค่าเดิม 3.300 V วันนี้ 3.301 V ห่าง 1 mV ใช้ได้', gRes ? 'bad' : ''); }
      else { chipSt(api, 0, 'golden FAIL: สงสัยสถานีก่อน', 'bad'); }
      await blink(api, 0, gRes ? 'bad' : 'ok');
    },
    async api => {
      await carry(api, 'gld', null);
      api.chip(...P3(-3.4, 7.1, 2.6), 'known-bad: ใส่ของเสียไว้ตั้งใจ', 'bad'); await wiggle(api, '#b-kb', 1);
      await carry(api, 'kb', 0); await runTest(api, 'kb', 0, kRes === 1, kRes === 1 ? 'PASS' : 'FAIL', kRes === 1 ? 'known-bad ผ่าน' : 'FAIL ที่ขั้นที่กำหนด ถูกต้อง');
    },
    async api => {
      await carry(api, 'kb', 0); stOn(api, 0); setRd(api, 0, 'PASS ?');
      chipSt(api, 0, 'ถ้า known-bad ผ่าน: หยุด แล้วแจ้งพี่', 'bad'); await blink(api, 0, 'bad', 6);
    },
    async api => {
      await carry(api, 'kb', null); const [v, c] = shiftVerdict();
      stOn(api, 0); chipSt(api, 0, 'golden = สถานีพร้อม · known-bad = ยังจับของเสียได้ → ' + v, c === 'ok' ? '' : 'bad');
      lamp(api, 0, c === 'ok' ? 'ok' : 'bad'); setRd(api, 0, c === 'ok' ? 'READY' : 'STOP');
      if (c === 'ok') await carry(api, 'brd', 0);
    }
  ],
  [ // step 2: station correlation
    async api => { chipSt(api, 1, 'หลายสถานี ทดสอบแบบเดียวกัน ต้องวัดได้ใกล้กัน'); for (let r = 0; r < 6; r++) { stOn(api, r % 3); await Z(api, 450); } stOn(api, 1); },
    async api => {
      await carry(api, 'brd', 0); stOn(api, 0); setRd(api, 0, '3.329 V'); lamp(api, 0, 'ok'); chipSt(api, 0, 'บอร์ดค่าเฉียดขอบ: ผ่านที่นี่');
      await Z(api, 900); await carry(api, 'brd', 2); stOn(api, 2); setRd(api, 2, '3.380 V'); lamp(api, 2, 'bad'); chipSt(api, 2, 'แต่ตกที่สถานีที่วัดสูงกว่า', 'bad');
      await Z(api, 900); await carry(api, 'brd', null);
    },
    async api => {
      [0, 1, 2].forEach(s => { setRd(api, s, '—'); lamp(api, s, ''); });
      for (const s of [0, 1, 2]) { stOn(api, s); chipSt(api, s, 'golden ตัวเดิม ย้ายไป ' + SN[s]); await carry(api, 'gld', s); await Z(api, 300); }
    },
    async api => {
      const d = corr();
      for (const s of [0, 1]) {
        await carry(api, 'gld', s); stOn(api, s); await press(api, s, true); setRd(api, s, '…'); await Z(api, 350);
        const ok = Math.abs(d[s]) <= WIN; setRd(api, s, RD[s].toFixed(3) + ' V'); lamp(api, s, ok ? 'ok' : 'bad');
        api.log([++n, 'golden', SN[s], '#' + fxAt[s], api.res(`${d[s] > 0 ? '+' : ''}${d[s]} mV`, ok ? 'ok' : 'bad')], ok ? '' : 'bad');
        chipSt(api, s, `${SN[s]} ${RD[s].toFixed(3)} V ห่าง ${Math.abs(d[s])} mV`, ok ? '' : 'bad'); await Z(api, 500); await press(api, s, false);
      }
    },
    async api => {
      const d = corr(), ok = Math.abs(d[2]) <= WIN;
      await carry(api, 'gld', 2); stOn(api, 2); await press(api, 2, true); setRd(api, 2, '…'); await Z(api, 400);
      setRd(api, 2, RD[2].toFixed(3) + ' V'); lamp(api, 2, ok ? 'ok' : 'bad');
      api.log([++n, 'golden', SN[2], '#' + fxAt[2], api.res(`${d[2] > 0 ? '+' : ''}${d[2]} mV`, ok ? 'ok' : 'bad')], ok ? '' : 'bad');
      chipSt(api, 2, `ห่าง ${Math.abs(d[2])} mV ${ok ? 'อยู่ในช่วง' : 'เกิน ±' + WIN + ' mV'}`, ok ? '' : 'bad'); await blink(api, 2, ok ? 'ok' : 'bad');
    },
    async api => {
      await carry(api, 'gld', 2); stOn(api, 2); setRd(api, 2, 'STOP');
      chipSt(api, 2, 'ยังผ่านเกณฑ์ก็หยุดไว้ก่อน ไล่ดูเครื่องวัด สาย เข็ม', 'bad'); await press(api, 2, false); await wiggle(api, '#pins3', 2);
    },
    async api => {
      await carry(api, 'gld', null);
      chipSt(api, 1, 'เช็กเมื่อ: ตั้งสถานีใหม่ · หลังซ่อม · ตามรอบ');
      for (let r = 0; r < 6; r++) { stOn(api, r % 3); await Z(api, 500); }
    }
  ],
  [ // step 3: board, fixture or station
    async api => {
      chipSt(api, 1, 'ผู้ต้องสงสัย 1: บอร์ด'); await carry(api, 'brd', 1); stOn(api, 1); await wiggle(api, '#b-brd', 1);
      chipSt(api, 1, 'ผู้ต้องสงสัย 2: fixture'); await wiggle(api, '#pins2', 1);
      chipSt(api, 1, 'ผู้ต้องสงสัย 3: สถานี'); await blink(api, 1, 'bad', 4);
    },
    async api => { await carry(api, 'brd', null); stOn(api, -1); api.chip(...P3(SX[0] + 8, 1, 3.5), 'DOE: วางแผนก่อน แล้วสลับทีละอย่าง', 'may'); await Promise.all([wiggle(api, '#pins1', 2), wiggle(api, '#pins2', 2)]); },
    async api => {
      [0, 1].forEach(s => { setRd(api, s, '—'); lamp(api, s, ''); });
      for (const [s, ok] of [[0, true], [1, false]]) { await carry(api, 'gld', s); await runTest(api, 'gld', s, ok, ok ? 'PASS' : 'I2C fail', ok ? 'PASS กับ fixture #' + fxAt[s] : 'fail กับ fixture #' + fxAt[s]); }
    },
    async api => { await carry(api, 'gld', null); if (fxAt[0] === 1) await swapFx(api); },
    async api => {
      if (fxAt[0] === 1) { fxAt = [2, 1, 3]; setFx(api); }
      for (const [s, ok] of [[0, false], [1, true]]) { await carry(api, 'gld', s); await runTest(api, 'gld', s, ok, ok ? 'PASS' : 'I2C fail', ok ? 'PASS' : 'fail ย้ายมาตาม fixture #2'); }
    },
    async api => {
      await carry(api, 'gld', null); stOn(api, 0); api.q('#scl2').classList.add('bad');
      chipSt(api, 0, 'เปิด fixture #2 ดู เจอเข็มขา SCL ที่กดแล้วไม่เด้งกลับ', 'bad');
      chipIn(api, 'เข็ม SCL: กดแล้วค้าง', 'bad'); await pinRun(api, [[1, 0], [1, 0], [1, 0]], 1.2);
    },
    async api => {
      if (fxAt[0] === 1) { fxAt = [2, 1, 3]; setFx(api); }
      api.q('#scl2').classList.remove('bad'); chipSt(api, 0, 'แก้เข็ม SCL แล้ว: fail หาย');
      await carry(api, 'gld', 0); await runTest(api, 'gld', 0, true, 'PASS', 'แก้แล้ว fail หาย');
      api.q('#scl2').classList.add('bad');
      await runTest(api, 'gld', 0, false, 'I2C fail', 'ใส่ของเดิมกลับ fail กลับมา = root cause');
    }
  ],
  [ // lab
    async api => { stOn(api, 1); chipSt(api, 1, 'SN 0137 fail ที่ FCT-02 · ต้นเหตุถูกสุ่มไว้', 'bad'); await blink(api, 1, 'bad', 6); },
    async api => {
      chipSt(api, 0, 'เลือก: บอร์ดหรือ golden · สถานี · สลับ fixture ไหม');
      for (let r = 0; r < 4; r++) { stOn(api, r % 2); await Z(api, 500); }
      await wiggle(api, '#b-gld', 1);
    },
    async api => { stOn(api, 1); chipSt(api, 1, 'เปลี่ยนทีละอย่าง แล้วดูผู้ต้องสงสัยที่เหลือทางขวา'); await blink(api, 1, 'bad', 4); },
    async api => { stOn(api, 1); chipSt(api, 1, 'เหลือตัวเดียวค่อยสรุป ห้ามเปลี่ยนสองอย่างพร้อมกัน', 'may'); await blink(api, 1, 'bad', 4); }
  ]
];

TDX.add({
  id: 'b1-23',
  title: 'fixture, pogo pin, golden unit และหาว่าใครเสีย',
  sub: 'fail หนึ่งครั้งมีผู้ต้องสงสัยสามตัว คือ **บอร์ด fixture และสถานี** ถ้าเราชี้ผิดตัว ก็จะซ่อมผิดที่และปัญหาจริงยังอยู่',
  cap: 'ชื่อสถานี ซีเรียล และค่าที่วัดได้ในภาพเป็นตัวอย่าง',
  alt: 'สถานี FCT สามสถานี แต่ละสถานีมีชุดเครื่องวัดและ fixture เข็ม pogo pin พร้อมภาพขยายเข็มหนึ่งตัว',
  view: [1040, 480],
  css: `
#scene .x23-hl{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x23-st.on .x23-hl{opacity:1}
#scene .x23-st.on .ft,#scene .x23-st.on .fl,#scene .x23-st.on .fr{stroke:var(--y);stroke-width:2}
#scene .x23-rd{font:600 10px var(--mono);fill:var(--onb)}
#scene .x23-lamp{fill:var(--line2);stroke:var(--fs);stroke-width:1.2}
#scene .x23-lamp.ok{fill:var(--g)}#scene .x23-lamp.bad{fill:var(--r)}
#scene .x23-sm{font:500 12px var(--sans);fill:var(--ink2)}#scene .x23-smh{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x23-fl{font:600 12.5px var(--mono);fill:#f2f2f2}
#scene .x23-pin{stroke:var(--y);stroke-width:2.4;stroke-linecap:round}
#scene .x23-pin.bad{stroke:var(--r);stroke-width:4}
#scene .x23-pcb{stroke:#0d3019!important;stroke-width:1}
#scene .x23-pcb.ft{fill:#1f6b3a!important}#scene .x23-pcb.fl{fill:#17532d!important}#scene .x23-pcb.fr{fill:#124424!important}
#scene .x23-ic{stroke:#000!important;stroke-width:.8}
#scene .x23-ic.ft{fill:#26272a!important}#scene .x23-ic.fl{fill:#18191b!important}#scene .x23-ic.fr{fill:#101112!important}
#scene .x23-gp{fill:#d9a92e;stroke:#8a6200;stroke-width:.6}
#scene .x23-p1{fill:#e8e8e8}
#scene .x23-silk{stroke:#f2f2f2;stroke-width:1;fill:none}
#scene .x23-fxb{stroke:#15181b!important;stroke-width:1}
#scene .x23-fxb.ft{fill:#4a5059!important}#scene .x23-fxb.fl{fill:#353a41!important}#scene .x23-fxb.fr{fill:#2a2e34!important}
#scene .x23-post{stroke:#6b7078!important;stroke-width:.8}
#scene .x23-post.ft,#scene .x23-post.fl{fill:#d3d6db!important}#scene .x23-post.fr{fill:#aeb2b9!important}
#scene .x23-b .tag rect{fill:var(--bsoft);stroke:var(--blue);stroke-width:1}
#scene .x23-b .tag text{font:600 12px var(--mono);fill:var(--blue)}
#scene .x23-b.gld .tag rect{fill:var(--y);stroke:#8a6200}#scene .x23-b.gld .tag text{fill:#3a2900}
#scene .x23-b.kb .tag rect{fill:var(--rsoft);stroke:var(--r)}#scene .x23-b.kb .tag text{fill:var(--r)}
#scene .x23-plate polygon{fill-opacity:.45}
#scene .x23-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x23-plg{fill:#e0b23a;stroke:#8a6200;stroke-width:1.2}
#scene .x23-brl{fill:#f4e2a8;fill-opacity:.35;stroke:#b08a2e;stroke-width:2.2}
#scene .x23-spr{fill:none;stroke:var(--ink2);stroke-width:1.8}
#scene .x23-pcb2{fill:#1f6b3a;stroke:#0d3019;stroke-width:1.4}
#scene .x23-pad{fill:#d9a92e;stroke:#8a6200;stroke-width:1}
#scene #ismg{fill:#8a5a2b;opacity:0}
#scene #ispk{fill:none;stroke:var(--g);stroke-width:3;opacity:0}
#scene .x23-nt{font:500 12.5px var(--sans);fill:var(--ink)}
#scene .x23-ist{font:600 14px var(--sans);fill:var(--ink)}
#scene .x23-ist.ok{fill:var(--g)}#scene .x23-ist.bad{fill:var(--r)}#scene .x23-ist.may{fill:var(--yink)}
#scene .x23-bag{fill:var(--bsoft);stroke:var(--fs);stroke-width:1.2;stroke-dasharray:5 4}
.x23-hits{display:flex;gap:6px;padding:0 16px 10px;flex-wrap:wrap}
.x23-hits span{width:30px;height:30px;display:grid;place-items:center;font:600 13px var(--mono)}
.x23-hits .ok{background:var(--gsoft);color:var(--g)}.x23-hits .bad{background:var(--rsoft);color:var(--r)}
.x23-row{padding:10px 16px 0}.x23-row>b{font:500 13px var(--mono);color:var(--ink2)}.x23-row .defs{padding:6px 0 4px}
.x23-corr{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;padding:12px 16px 4px}
.x23-corr label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x23-corr input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x23-dl{display:grid;gap:8px;padding:10px 16px}
.x23-dl>div{display:grid;grid-template-columns:62px 1fr 78px auto;gap:8px;align-items:center;font:500 13px var(--mono)}
.x23-dl i{position:relative;height:14px;background:var(--line2)}
.x23-dl i u{position:absolute;top:-3px;bottom:-3px;border-left:2px solid var(--ink2)}
.x23-dl i em{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed var(--r)}
.x23-dl i b{position:absolute;top:1px;width:12px;height:12px;margin-left:-6px;border-radius:50%}
.x23-dl b.ok{background:var(--g)}.x23-dl b.bad{background:var(--r)}
.x23-doe{border-collapse:collapse;margin:12px 16px 10px;font-size:14px}
.x23-doe th{font:500 12.5px var(--mono);color:var(--ink2);padding:4px 10px;text-align:left}
.x23-doe td{padding:4px}
.x23-doe button{width:120px;height:56px;border:1.5px solid;font:700 15px var(--sans);display:flex;flex-direction:column;align-items:center;justify-content:center}
.x23-doe button small{font:400 12px var(--sans)}
.x23-doe .ok{background:var(--gsoft);color:var(--g);border-color:var(--g)}.x23-doe .bad{background:var(--rsoft);color:var(--r);border-color:var(--r)}
`,
  steps: [
    {t: 'fixture กับ pogo pin',
      p: '`fixture` คือตัวจับบอร์ดตอนทดสอบ ฝาบนจะกดลง (หรือดูดบอร์ดลงด้วยสุญญากาศ) เพื่อให้ **เข็มทุกตัวแตะ test pad ได้พร้อมกัน** เข็มแต่ละตัวเรียกว่า `pogo pin` ซึ่งกดแล้วยุบ และปล่อยแล้วเด้งกลับด้วยสปริงข้างใน',
      kv: [['สร้างให้', 'fixture สร้างเฉพาะรุ่นและรีวิชันของบอร์ด และการสร้างใหม่ใช้เวลาหลายสัปดาห์'], ['pogo pin', 'มีปลายกับแกนเลื่อน สปริงข้างใน และกระบอก ทำจากทองเหลืองชุบทอง'], ['ใน fixture', 'มีเข็มเป็นร้อยเป็นพันตัว และใต้บอร์ดมีเสารองไว้'], ['test pad', 'เข็มหนึ่งตัวเล็ง pad จุดเดียว ถ้า pad ย้ายไปนิดเดียว เข็มก็แตะพลาดได้']],
      mis: ['มือใหม่มัก **โทษบอร์ดก่อน** เพราะบอร์ดคือของที่ fail ให้เห็น แต่ถ้า fail ซ้ำจุดเดิมหลายแผ่น ควรสงสัย fixture', 'การเปลี่ยนเข็มหรือแก้ fixture ต้องให้ **คนที่ได้รับอนุญาต** ทำตามขั้นตอน และต้องจดทุกครั้งว่าย้ายอะไร ซีเรียลไหน และ fixture เบอร์อะไร'],
      q: {q: 'ปลายเข็มตัวหนึ่งกดแล้วไม่เด้งกลับ ขั้นทดสอบที่ใช้เข็มตัวนั้นจะเป็นอย่างไร', o: ['ผ่านทุกแผ่น เพราะเข็มยังอยู่ที่เดิม', 'แตะได้บ้างไม่ได้บ้าง ผลจึงเป็น ๆ หาย ๆ', 'fixture จะแจ้งเตือนเองทันที'], a: 1, w: 'ปลายเข็มที่ไม่เด้งกลับหรือมีคราบจะแตะได้บ้างไม่ได้บ้าง ทำให้บอร์ดดีก็ตกได้'},
      say: ['fixture คือตัวจับบอร์ดระหว่างทดสอบ ข้างในมีเข็มเล็ก ๆ เป็นร้อยเป็นพันตัวที่ชี้ขึ้นไปหาบอร์ด',
        'เข็มแต่ละตัวเรียกว่า pogo pin ข้างในมีสปริง กดแล้วยุบ และปล่อยแล้วเด้งกลับ',
        'ดูที่บอร์ดที่ลอยเข้าไปวางบน fixture ของสถานี FCT-01 แล้วฝาบนกดลงมา ทำให้เข็มทุกตัวแตะ test pad พร้อมกัน',
        'ภาพขยายทางขวาคือเข็มหนึ่งตัว เวลาบอร์ดกดลงมา ปลายเข็มจะยุบเข้าไปในกระบอก และสปริงข้างในจะหดตัว',
        'เข็มหนึ่งตัวเล็ง pad จุดเดียว ถ้า pad ย้ายไปนิดเดียว หรือปลายเข็มค้างไม่เด้งกลับ เข็มก็จะแตะได้บ้างไม่ได้บ้าง',
        'ผลคือบอร์ดดีก็ตกได้ เช่นกด fixture สิบครั้ง แต่เข็มแตะได้แค่ห้าครั้ง ขั้นนั้นก็จะ fail เป็น ๆ หาย ๆ',
        'จำไว้ว่าถ้า fail ซ้ำจุดเดิมหลายแผ่น ให้สงสัย fixture ก่อนจะโทษบอร์ด'],
      photos: [{f: 'pogo_pins.jpg', t: 'ดูเข็มสีทองตรงกลางภาพ ปลายเล็ก ๆ ยื่นออกมาจากกระบอกที่อ้วนกว่า ปลายนี้กดแล้วยุบเข้าไปได้เพราะมีสปริงข้างใน'},
        {f: 'test_pad.jpg', t: 'วงกลมสีแดงคือ test pad วงกลมเงินโล่ง ๆ ที่ไม่มีชิ้นส่วนวางอยู่ ปลายเข็มหนึ่งตัวต้องแตะลงตรงจุดนี้พอดี'}]},
    {t: 'golden กับ known-bad ก่อนเริ่มกะ',
      p: '`golden` คือบอร์ดที่เรารู้แน่ว่าดี และรู้ว่าควรวัดได้ค่าเท่าไร ทุกต้นกะต้องทดสอบ golden ก่อน ถ้า **golden fail ก็อย่าเพิ่งทดสอบบอร์ดผลิต** เพราะควรสงสัยสถานีก่อน ส่วน `known-bad` คือบอร์ดที่ใส่ของเสียไว้ตั้งใจ ซึ่งต้อง FAIL ที่ขั้นนั้นทุกครั้ง',
      kv: [['golden ใช้พิสูจน์ว่า', 'สถานีพร้อมและวัดได้ตรง ผลที่ต้องได้คือ PASS และค่าใกล้ของเดิม'], ['known-bad ใช้พิสูจน์ว่า', 'สถานียังจับของเสียได้ ผลที่ต้องได้คือ FAIL ที่ขั้นที่กำหนด'], ['บอร์ดผลิต', 'ผลจะออกมาตามสภาพจริงของบอร์ดแผ่นนั้น'], ['การเก็บ golden', 'golden มีซีเรียลของตัวเอง และโรงงานทั่วไปมักเก็บไว้คู่กับสถานี']],
      mis: ['ถ้า known-bad ผ่าน แปลว่าสถานีอาจจับของเสียไม่ได้แล้ว ต้อง **หยุดแล้วแจ้งพี่**'],
      q: {q: 'ต้นกะ golden fail ที่ FCT-01 ควรทำอะไรต่อ', o: ['ทดสอบบอร์ดผลิตต่อไป เพราะ golden อาจเสียเอง', 'หยุดแล้วแจ้งพี่ โดยสงสัยสถานีก่อน', 'รันซ้ำไปเรื่อย ๆ จนกว่าจะผ่าน'], a: 1, w: 'เรารู้แน่ว่า golden ดี ถ้ามัน fail จึงควรสงสัยสถานีก่อน ไม่ใช่บอร์ด'},
      say: ['golden คือบอร์ดที่เรารู้แน่ว่าดี และรู้ว่าควรวัดได้ค่าเท่าไร',
        'ทุกต้นกะ เราต้องเอา golden มาทดสอบก่อน เพื่อพิสูจน์ว่าสถานีพร้อมและวัดได้ตรง',
        'ดูที่บอร์ดที่มีป้ายสีเหลือง มันถูกหยิบออกจากถุงกันไฟฟ้าสถิตไปวางที่ FCT-01 แล้วจอของสถานีก็แสดงค่าที่วัดได้',
        'ถ้าค่าเดิมของ golden คือ 3.300 โวลต์ แล้ววันนี้วัดได้ 3.301 โวลต์ ถือว่าใกล้ของเดิม สถานีใช้ได้',
        'ต่อมาคือบอร์ดที่มีป้ายสีแดง เรียกว่า known-bad เป็นบอร์ดที่ใส่ของเสียไว้ตั้งใจ มันต้อง fail ที่ขั้นที่กำหนดทุกครั้ง',
        'ถ้า known-bad กลับผ่าน แปลว่าสถานีอาจจับของเสียไม่ได้แล้ว เราต้องหยุดแล้วแจ้งพี่',
        'จำไว้ว่า golden พิสูจน์ว่าสถานีพร้อม ส่วน known-bad พิสูจน์ว่าสถานียังจับของเสียได้'],
      photos: [{f: 'esd_bag.jpg', t: 'ถุงกันไฟฟ้าสถิตสีเงินมีลายตาราง มองทะลุเห็นบอร์ดสีเขียวข้างใน golden ต้องอยู่ในถุงแบบนี้เมื่อไม่ได้ใช้'}]},
    {t: 'station correlation',
      p: 'station correlation คือการเอา golden ตัวเดิมไปทดสอบทุกสถานี แล้วดูว่า **เลขที่ได้ใกล้กันไหม** ถ้าปล่อยให้สถานีวัดได้ไม่เท่ากัน บอร์ดที่ค่าเฉียดขอบจะผ่านที่สถานีหนึ่ง แต่ไปตกอีกสถานีหนึ่ง',
      kv: [['ทำเมื่อไร', 'ตอนตั้งสถานีใหม่ หลังซ่อมสถานี และตามรอบที่ไลน์กำหนด'], ['±20 mV', 'เป็นค่าตัวอย่าง งานจริงต้องใช้ช่วงที่โรงงานกำหนด'], ['FCT-03 ห่าง 51 mV', 'ถึงจะยังผ่านเกณฑ์ ก็ **ต้องหยุดไว้ก่อน** แล้วไล่ดูเครื่องวัด สาย หรือเข็ม'], ['golden ก็สึกได้', 'จึงต้องจดจำนวนรอบที่ใช้ เก็บในถุงกันไฟฟ้าสถิต และห้ามปนกับบอร์ดผลิต']],
      mis: ['ถ้า golden เพี้ยนไปแล้วแต่ยังเอาไปตั้งค่าสถานี **สถานีก็จะเพี้ยนตามไปด้วย**'],
      q: {q: 'golden มีค่าเดิม 3.300 V แต่ FCT-03 วัดได้ 3.351 V ซึ่งยังผ่านเกณฑ์ ควรทำอย่างไร', o: ['ปล่อยไว้ เพราะยังผ่านเกณฑ์', 'หยุด FCT-03 ไว้ก่อน แล้วไล่ดูเครื่องวัด สาย หรือเข็ม', 'ตั้งค่า golden ใหม่ให้ตรงกับ FCT-03'], a: 1, w: 'ค่าห่างกัน 51 mV ซึ่งเกินช่วงตัวอย่าง ±20 mV ถึงจะยังผ่านเกณฑ์ก็ต้องหยุดไว้ก่อน'},
      say: ['ในไลน์มักมีหลายสถานีที่ทดสอบแบบเดียวกัน และทุกสถานีควรวัดได้เลขใกล้กัน',
        'ถ้าสถานีหนึ่งวัดได้สูงกว่าอีกสถานี บอร์ดที่ค่าเฉียดขอบจะผ่านที่หนึ่ง แต่ไปตกอีกที่หนึ่ง',
        'วิธีเช็กคือเอา golden ตัวเดิมไปวัดทุกสถานี ดูที่บอร์ดป้ายเหลืองที่ย้ายจาก FCT-01 ไป FCT-02 และ FCT-03',
        'FCT-01 วัดได้ 3.302 โวลต์ และ FCT-02 วัดได้ 3.298 โวลต์ ทั้งสองสถานีห่างจากค่าเดิมแค่สองมิลลิโวลต์',
        'แต่ FCT-03 วัดได้ 3.351 โวลต์ ห่างถึงห้าสิบเอ็ดมิลลิโวลต์ ซึ่งเกินช่วงตัวอย่างบวกลบยี่สิบมิลลิโวลต์',
        'ถึงค่านี้จะยังผ่านเกณฑ์ เราก็ต้องหยุด FCT-03 ไว้ก่อน แล้วไล่ดูเครื่องวัด สาย หรือเข็ม',
        'การเช็กแบบนี้ควรทำตอนตั้งสถานีใหม่ หลังซ่อมสถานี และตามรอบที่ไลน์กำหนด']},
    {t: 'บอร์ด fixture หรือสถานี ใครเสีย',
      p: 'การหาว่าใครเสียต้องไล่จากง่ายไปยาก เริ่มจากทำให้ fail ซ้ำให้ได้ก่อน แล้ววางแผนว่าจะสลับอะไร (`DOE`) จากนั้น **สลับทีละอย่าง** แล้วดูว่า fail ย้ายตามอะไรไป',
      kv: [['ลำดับที่ควรไล่', 'ทำให้ fail ซ้ำ แล้วย้ายบอร์ดไปอีกสถานี ลอง golden บนสถานีเดิม ไล่รางไฟด้วยมิเตอร์กับแบบวงจร ถ้ายังไม่เจอก็ส่ง `FA`'], ['เคสตัวอย่าง', 'I2C fail 6 แผ่น พอสลับแล้ว fail ย้ายตาม fixture #2 เปิดดูก็เจอเข็มขา SCL ที่กดแล้วไม่เด้งกลับ'], ['root cause', 'จะเรียกว่าเจอ root cause ได้เมื่อแก้แล้ว fail หาย และใส่ของเดิมกลับแล้ว fail กลับมา']],
      mis: ['ถ้า **สลับสองอย่างพร้อมกัน** แล้ว fail หาย เราจะไม่รู้ว่าอะไรทำให้หาย', 'ทดสอบซ้ำแล้วผ่าน ก็อย่าเพิ่งปิดงานว่าไม่พบปัญหา เพราะอาการที่เป็น ๆ หาย ๆ คือเบาะแส'],
      q: {q: 'หลังสลับ fixture แล้ว golden fail ย้ายจาก FCT-02 ไปที่ FCT-01 ตาม fixture #2 ควรสงสัยอะไร', o: ['สถานี FCT-02', 'fixture #2', 'golden'], a: 1, w: 'fail ย้ายไปพร้อมกับ fixture #2 ขณะที่สถานีและ golden ยังเหมือนเดิม ต้นเหตุจึงอยู่ที่ fixture #2'},
      say: ['เวลาบอร์ด fail มีผู้ต้องสงสัยสามตัว คือบอร์ด fixture และสถานี',
        'วิธีแยกคือวางแผนก่อนว่าจะสลับอะไร แล้วสลับทีละอย่าง วิธีนี้เรียกว่า DOE',
        'ดูที่ golden ในภาพ มันผ่านที่ FCT-01 ซึ่งใช้ fixture หมายเลขหนึ่ง แต่ fail ที่ FCT-02 ซึ่งใช้ fixture หมายเลขสอง',
        'จากนั้นเราสลับ fixture สองตัวนี้ข้ามสถานี แล้วทดสอบ golden ตัวเดิมอีกรอบ',
        'ตอนนี้ FCT-01 กลับ fail ส่วน FCT-02 ผ่าน แปลว่า fail ย้ายตาม fixture หมายเลขสองไป',
        'พอเปิด fixture หมายเลขสองดู ก็เจอเข็มขา SCL ที่กดแล้วไม่เด้งกลับ ตรงกับเคสตัวอย่างในหนังสือ',
        'จะเรียกว่าเจอ root cause ได้ ต้องแก้แล้ว fail หาย และพอใส่ของเดิมกลับเข้าไป fail ก็กลับมา'],
      photos: [{f: 'pcb_test_fixture.jpg', t: 'ภาพวาด fixture แบบเตียงเข็ม: ฝาบนสีเทาเข้มกดบอร์ดสีเขียวลง ให้ปลายเข็มสีทองแถวล่างแตะบอร์ดพร้อมกันทุกตัว'}]}
  ],
  draw(api) {
    I = api.iso(K, 292, 160);
    const {P} = I, f = v => v.toFixed(1);
    let s = I.grid(-6, 22, -4, 10);
    s += `<polygon class="x23-bag" points="${I.pts([[-4.8, 4.4, 0], [-2, 4.4, 0], [-2, 9.4, 0], [-4.8, 9.4, 0]])}"/>`;
    const [bx, by] = P(-2, 9.4, 0); s += `<text class="x23-sm x23-smh" x="${f(bx)}" y="${f(by + 20)}" text-anchor="middle">ถุงกันไฟฟ้าสถิต</text>`;
    s += `<polygon class="x23-bag" points="${I.pts([[5, 6.6, 0], [8.2, 6.6, 0], [8.2, 8.6, 0], [5, 8.6, 0]])}"/>`;
    const [tx, ty] = P(8.2, 8.6, 0); s += `<text class="x23-sm x23-smh" x="${f(tx)}" y="${f(ty + 20)}" text-anchor="middle">ถาดบอร์ดผลิต</text>`;
    s += [0, 1, 2].map(rack).join('');
    s += [1, 2, 3].map(fixture).join('');
    s += `<g id="top">${['brd', 'gld', 'kb'].map(boardG).join('')}</g>`;
    return s + insetG();
  },
  init(api) { resetScene(api); },
  before(api, k) {
    resetScene(api);
    logReset(api, 'กด PLAY');
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  // play keeps something relevant moving while the teacher talks: the dashed frame of the active station
  // marches, the active lamp breathes, and the close-up pin rests in its spring. cue() does the story.
  async play(api, k) {
    let t = 0;
    for (;;) {
      await api.tween(1600, (e, q) => {
        const on = api.q('.x23-st.on .x23-hl'); if (on) on.style.strokeDashoffset = (-(t + q) * 48).toFixed(1);
        if (!busyPin) api.q('#ispr').style.strokeWidth = (1.8 + .5 * Math.sin((t + q) * Math.PI * 2)).toFixed(2);
      });
      t++;
      await api.sleep(30);
      if (!talking() && t > 1) break;
    }
  },
  cue(api, k, i) {
    const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api));
  },
  lab: {
    name: 'หาว่าใครเสีย', run: 'ทดสอบ',
    say: ['ห้องนี้ให้ลองเป็นคนหาว่าใครเสียเอง บอร์ด SN 0137 fail ที่ FCT-02 และต้นเหตุถูกสุ่มไว้',
      'เลือกว่าจะทดสอบด้วยบอร์ดหรือ golden เลือกสถานี และเลือกว่าจะสลับ fixture หรือไม่ แล้วกดทดสอบ',
      'ให้เปลี่ยนทีละอย่าง แล้วดูช่องผู้ต้องสงสัยที่ยังเหลือทางขวาว่าลดลงหรือเปล่า',
      'เมื่อเหลือผู้ต้องสงสัยตัวเดียวแล้วค่อยกดสรุป ถ้าเปลี่ยนสองอย่างพร้อมกัน ระบบจะเตือน'],
    photos: [{f: 'pogo_pins.jpg', t: 'เข็มสีทองแบบนี้คือสิ่งที่อยู่ใน fixture ถ้าปลายตัวไหนกดแล้วไม่เด้งกลับ fail จะย้ายตาม fixture ไปทุกสถานี'}],
    enter(api) { api.A.onclick = api.A.oninput = api.A.onchange = null; labEnter(api, true); },
    async go(api) {
      api.chip(null); LB.verdict = null;
      const prev = LB.runs[LB.runs.length - 1];
      for (const id of ['brd', 'gld']) if (where[id] != null) { if (where[id] === 0 || where[id] === 1) await carry(api, id, null); }
      if (LB.swap !== (fxAt[0] === 2)) await swapFx(api);
      const id = LB.unit, s = LB.st, fix = fxAt[s];
      const r = {unit: id, st: s, fix, changed: (prev.unit !== id) + (prev.st !== s) + (prev.fix !== fix)};
      r.ok = !failsUnder(LB.cul, r);
      await carry(api, id, s);
      await runTest(api, id, s, r.ok, r.ok ? 'PASS' : 'I2C fail', r.changed > 1 ? 'เปลี่ยน ' + r.changed + ' อย่างพร้อมกัน' : r.changed ? '' : 'ทดสอบซ้ำด้วยเงื่อนไขเดิม');
      if (r.changed > 1) chipSt(api, s, `${r.ok ? 'PASS' : 'FAIL'} แต่ครั้งนี้เปลี่ยน ${r.changed} อย่างพร้อมกัน`, 'may');
      LB.runs.push(r);
      api.side(labSide(api));
    }
  }
});
}
