/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 7 แหล่งจ่ายไฟตั้งโต๊ะ CV กับ CC และสายหัวต่อ
   Facts: TestBench/handbook/summary/p07_psu.py (+ standard bench practice: the display shows the set values
   while OUTPUT is off, binding posts red + black − green earth)
   Real computation: CV/CC operating point from V set, current limit and load R (V = IR), crossover R = V ÷ I,
   short-circuit voltage and heat (I × R, I² × R), drop in the leads (I × R lead) and remote sense. */
{
const E = TDX.api.esc;
/* ---------- the supply model ---------- */
const PS = {vset: 12, ilim: 2, r: 14.1, rl: 0.02, on: false, sense: false, wired: true, rev: false, short: false};
const VMAX = 30, IMAX = 20;                                      // ช่วงของเครื่องตัวอย่าง
function op(p = PS) {
  if (!p.on || !p.wired) return {mode: 'off', i: 0, vt: 0, vb: 0, pb: 0, pl: 0};
  const r = p.short ? 0.05 : p.r, rl = p.rl;
  let i = p.sense ? p.vset / r : p.vset / (r + rl), mode = 'CV';
  if (i > p.ilim) { i = p.ilim; mode = 'CC'; }
  const vb = i * r, vt = p.sense && mode === 'CV' ? p.vset + i * rl : i * (r + rl);
  return {mode, i, vt: Math.min(vt, VMAX), vb, pb: i * i * r, pl: i * i * rl};
}
const cross = (p = PS) => p.vset / p.ilim;
const f2 = v => v.toFixed(2), fW = w => w >= 10 ? w.toFixed(0) + ' W' : w >= 1 ? w.toFixed(1) + ' W' : w.toFixed(2) + ' W';
const fR = r => r >= 1 ? +r.toFixed(r >= 10 ? 1 : 2) + ' Ω' : +(r * 1e3).toFixed(0) + ' mΩ';

/* ---------- scene ---------- */
let I, F;
const LEADS = {};
const K = 58, FY = 3, FZ = 3.6;
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 24) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
function panel(api, o = op()) {
  const setShow = !PS.on;
  api.q('#x7-dv').textContent = (setShow ? PS.vset : o.vt).toFixed(2);
  api.q('#x7-da').textContent = (setShow ? PS.ilim : o.i).toFixed(2);
  api.q('#x7-tag').textContent = setShow ? 'SET · OUTPUT OFF' : 'OUTPUT ON';
  api.q('#x7-cv').classList.toggle('on', o.mode === 'CV'); api.q('#x7-cc').classList.toggle('on', o.mode === 'CC');
  api.q('#x7-ol').classList.toggle('on', PS.on);
  api.q('#x7-kv').setAttribute('transform', `rotate(${(-135 + 270 * PS.vset / VMAX).toFixed(1)})`);
  api.q('#x7-ki').setAttribute('transform', `rotate(${(-135 + 270 * PS.ilim / IMAX).toFixed(1)})`);
  const heat = Math.min(1, o.pb / 20);
  api.q('#x7-glow').style.opacity = PS.short && PS.on ? .25 + .75 * heat : 0;
  api.q('#x7-glow').setAttribute('r', (10 + 26 * heat).toFixed(1));
  api.q('#x7-zap').style.opacity = PS.short ? 1 : 0;
  api.qa('.x7-lead').forEach(l => l.classList.toggle('off', !PS.wired));
  api.q('#x7-rd').setAttribute('d', dpath(PS.rev ? LEADS.redP : LEADS.red)); api.q('#x7-bk').setAttribute('d', dpath(PS.rev ? LEADS.blackP : LEADS.black));
  api.q('#x7-mv').textContent = o.vb.toFixed(2);
  const rp = PS.rev ? LEADS.redP : LEADS.red, bp = PS.rev ? LEADS.blackP : LEADS.black;
  api.at('#x7-clr', rp[rp.length - 1]); api.at('#x7-clb', bp[0]);
  api.qa('.x7-clip').forEach(c => c.style.opacity = PS.wired ? 1 : .2);
  api.q('#x7-sense').style.opacity = PS.sense ? 1 : 0;
  api.q('#x7-ld').textContent = PS.short ? 'ลัด 0.05 Ω' : `โหลด ${fR(PS.r)}`;
}
const hl = (api, id) => api.qa('.x7-hl').forEach(e => e.classList.toggle('on', !!id && e.id === id));
// current dots: how many and how fast follow the real current
async function flowDots(api, ms) {
  const o = op(); if (!o.i) { await api.sleep(ms); return; }
  const n = Math.max(1, Math.min(5, Math.ceil(o.i))), dur = Math.max(500, 1800 / Math.sqrt(o.i + .2));
  const path = [...(PS.rev ? LEADS.redP : LEADS.red), ...(PS.rev ? LEADS.blackP : LEADS.black)];
  const t0 = performance.now();
  await Promise.all(Array.from({length: n}, async (_, j) => {
    const d = api.q('#x7-d' + j); await api.sleep(j * dur / n); d.style.opacity = 1;
    while (performance.now() - t0 < ms) await api.along(d, path, dur, true);
    d.style.opacity = 0;
  }));
}
const KT = {};   // newest turn of a knob wins
async function turn(api, key, to, ms = 900) { const from = PS[key], id = KT[key] = (KT[key] || 0) + 1; await api.tween(ms, e => { if (KT[key] === id) { PS[key] = from + (to - from) * e; panel(api); } }); if (KT[key] === id) { PS[key] = to; panel(api); } }
/* ---------- motion that follows the teacher ---------- */
const SC = {amb: 'still'};                                       // what play() keeps moving; cue() switches it
let CT = 0, DS = 0;                                              // newest cue wins; newest display settle wins
const talking = () => !!document.querySelector('#teach li.now');
const LOOP = () => [...(PS.rev ? LEADS.redP : LEADS.red), ...(PS.rev ? LEADS.blackP : LEADS.black)];
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
const hideDots = api => api.qa('.x7-dot').forEach(d => d.style.opacity = 0);
// one lap of current dots round the loop: + post → board → − post; faster when the current is bigger
function lap(api, glow) {
  const o = op();
  if (!o.i) { hideDots(api); return api.tween(1300, glow); }
  const ds = api.qa('.x7-dot'), pts = LOOP(), ms = Math.max(700, 2600 / Math.sqrt(o.i + .2));
  ds.forEach(d => d.style.opacity = 1);
  return api.tween(ms, (e, k) => { ds.forEach((d, j) => api.at(d, ptAt(pts, (k + j / ds.length) % 1))); glow(e, k); });
}
// a display runs to its new number and wobbles a little before it settles
function settle(api, sel, from, to, ms = 1100, d = 2) {
  const id = ++DS, el = api.q(sel);
  return api.tween(ms, (e, k) => { if (id === DS) el.textContent = (k < 1 ? from + (to - from) * e + (1 - k) * Math.sin(k * 20) * Math.abs(to - from) * .06 : to).toFixed(d); });
}
// leads draw themselves from the posts to the board
function drawLeads(api, ms = 1400) {
  const ls = ['#x7-rd', '#x7-bk'].map(s => api.q(s)), n = ls.map(l => l.getTotalLength());
  return api.tween(ms, e => ls.forEach((l, j) => { l.style.strokeDasharray = n[j]; l.style.strokeDashoffset = (j ? -1 : 1) * n[j] * (1 - e); })).then(() => ls.forEach(l => { l.style.strokeDasharray = ''; l.style.strokeDashoffset = ''; }));
}

/* ---------- card B: front panel readout ---------- */
function readout(api, extra = '') {
  const o = op();
  api.cardB('หน้าเครื่องตอนนี้', PS.on ? 'ค่าจริงที่ขั้ว' : 'จอแสดงค่าที่ตั้งไว้', `<div class="x7-ro">
    <div>ตั้งแรงดัน</div><div>${f2(PS.vset)} V</div><div>current limit</div><div>${f2(PS.ilim)} A</div>
    <div>โหมด</div><div>${o.mode === 'off' ? api.res('OUTPUT ปิด', 'done') : o.mode === 'CV' ? api.res('CV แรงดันคงที่', 'ok') : api.res('CC กระแสชน limit', 'bad')}</div>
    <div>กระแส</div><div>${f2(o.i)} A</div><div>แรงดันที่ขั้วเครื่อง</div><div>${f2(o.vt)} V</div><div>แรงดันที่บอร์ด</div><div>${f2(o.vb)} V</div>
    <div>${PS.short ? 'ความร้อนที่จุดลัด' : 'กำลังที่บอร์ดใช้'}</div><div>${fW(o.pb)}${PS.short && o.pb >= 5 ? ' <b class="x7-bad">ร้อนจนไหม้ได้</b>' : ''}</div></div>${extra}`);
}

/* ---------- card A per step ---------- */
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
const sl = (id, lab, min, max, step, val, show) => `<label class="x7-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
const logR = v => Math.log10(v), unlog = x => 10 ** x;
const ORDER = [['off', 'เช็กว่า OUTPUT ปิดอยู่'], ['v', 'ตั้งแรงดัน 12.00 V'], ['i', 'ตั้ง current limit 2.00 A ตามใบงาน'], ['wire', 'ต่อสาย แดงไป + ดำไป −'], ['on', 'กด OUTPUT แล้วดูจอ A']];
let done0 = [], warn0 = '';
function apply0(k) { if (k === 'v') PS.vset = 12; if (k === 'i') PS.ilim = 2; if (k === 'wire') PS.wired = true; if (k === 'on') PS.on = true; }
function card0(api) {
  api.cardA('ลำดับเปิดไฟที่ต้องทำทุกครั้ง', 'กดตามลำดับที่คิดว่าถูก', `<div class="x7-ord">${ORDER.map(([k, t], i) => `<button data-o="${k}" class="${done0.includes(k) ? 'ok' : ''}"><i>${done0.includes(k) ? '✓' : i + 1}</i>${t}</button>`).join('')}</div>
    ${warn0 ? `<p class="defnote x7-w">${warn0}</p>` : `<p class="defnote">${done0.length === 5 ? '<b>ครบทุกขั้นแล้ว</b> จอ A ขึ้น 0.85 A แล้วนิ่ง แปลว่าบอร์ดดึงกระแสตามปกติ' : 'ลองกดผิดลำดับดูก็ได้ แล้วจะเห็นว่าพลาดแล้วเกิดอะไรขึ้น'}</p>`}
    <div class="defs" style="padding-top:0"><button data-reset="1">เริ่มใหม่</button></div>`);
  api.A.onclick = e => {
    if (e.target.closest('[data-reset]')) { done0 = []; warn0 = ''; Object.assign(PS, {on: false, wired: false, vset: 0, ilim: 0}); panel(api); readout(api); card0(api); return; }
    const b = e.target.closest('[data-o]'); if (!b || done0.length === 5) return;
    const k = b.dataset.o, want = ORDER[done0.length][0];
    if (k === want) { done0.push(k); warn0 = ''; apply0(k); }
    else warn0 = done0.includes(k) ? 'ขั้นนี้ทำไปแล้ว ลองขั้นถัดไปตามลำดับ' : {
      wire: 'ถ้าต่อสายตอนนี้ เครื่อง<b>ยังตั้งค่าไม่ครบ</b> ถ้าบอร์ดลัดอยู่ เครื่องจะไม่ช่วยจำกัดกระแส',
      on: 'ถ้ากด OUTPUT ก่อนตั้ง limit แล้วบอร์ดลัดอยู่ <b>กระแสจะไหลเต็มที่จนบอร์ดไหม้ได้</b>',
      i: 'ควรตั้งแรงดันก่อน แล้วจึงตั้ง current limit ตามใบงาน',
      v: 'ต้องเช็กก่อนว่า OUTPUT ปิดอยู่ ไม่อย่างนั้นแรงดันจะออกที่ขั้วทันทีที่หมุน'}[k];
    panel(api); readout(api); card0(api);
  };
}
function chart(o) { // V–I plane: CV line, CC line, load line, operating point
  const W = 300, H = 170, im = Math.max(PS.ilim * 1.35, .5), vm = Math.max(PS.vset * 1.3, 1);
  const X = i => 34 + i / im * (W - 44), Y = v => H - 26 - v / vm * (H - 40);
  const r = PS.short ? .05 : PS.r, iL = Math.min(im, vm / r);
  return `<svg class="x7-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="กราฟแรงดันกับกระแส">
    <line class="ax" x1="34" y1="${H - 26}" x2="${W - 6}" y2="${H - 26}"/><line class="ax" x1="34" y1="${H - 26}" x2="34" y2="8"/>
    <text x="${W - 8}" y="${H - 10}" text-anchor="end">กระแส A</text><text x="30" y="14" text-anchor="end">V</text>
    <polyline class="lim" points="${X(0)},${Y(PS.vset)} ${X(PS.ilim)},${Y(PS.vset)} ${X(PS.ilim)},${Y(0)}"/>
    <line class="load" x1="${X(0)}" y1="${Y(0)}" x2="${X(iL)}" y2="${Y(iL * r)}"/>
    <text x="${X(PS.ilim / 2)}" y="${Y(PS.vset) - 6}" text-anchor="middle">CV ${f2(PS.vset)} V</text>
    <text x="${X(PS.ilim) + 4}" y="${Y(PS.vset / 2)}">CC ${f2(PS.ilim)} A</text>
    <circle class="pt ${o.mode}" cx="${X(o.i).toFixed(1)}" cy="${Y(o.vb).toFixed(1)}" r="7"/></svg>`;
}
function card1(api) {
  const o = op(), c = cross();
  api.cardA('CV หรือ CC ขึ้นกับโหลด', 'ลากโหลดลงแล้วดูจุดทำงาน', `${chart(o)}
    ${sl('x7-r', 'โหลด', logR(.5), logR(60), .01, logR(PS.r), fR(PS.r))}${sl('x7-v', 'ตั้ง V', 1, 30, .5, PS.vset, f2(PS.vset) + ' V')}${sl('x7-i', 'limit', .1, 5, .1, PS.ilim, f2(PS.ilim) + ' A')}
    <p class="defnote">จุดเปลี่ยนโหมดเท่ากับ ${f2(PS.vset)} V ÷ ${f2(PS.ilim)} A = <b>${fR(c)}</b> ตอนนี้โหลดเป็น ${fR(PS.r)} ${PS.r > c ? 'ซึ่งมากกว่าจุดเปลี่ยน บอร์ดจึงดึงกระแสแค่ ' + f2(o.i) + ' A และเครื่องอยู่ในโหมด <b>CV</b>' : 'ซึ่งน้อยกว่าจุดเปลี่ยน กระแสจึงอยากเกิน limit เครื่องเลย<b>ลดแรงดันลงเหลือ ' + f2(o.vb) + ' V</b> เพื่อกดกระแสไว้ที่ ' + f2(PS.ilim) + ' A ในโหมด CC'}</p>`);
  api.A.oninput = e => {
    const id = e.target.id, v = +e.target.value;
    if (id === 'x7-r') PS.r = unlog(v); else if (id === 'x7-v') PS.vset = v; else if (id === 'x7-i') PS.ilim = v; else return;
    panel(api); readout(api); card1(api); document.getElementById(id)?.focus();
  };
}
function card2(api) {
  const o = op(), i = PS.ilim;
  api.cardA('บอร์ดลัด limit ช่วยได้แค่ไหน', 'บอร์ดลัด 0.05 Ω ตัวอย่าง', `${sl('x7-i2', 'limit', .5, 20, .5, i, f2(i) + ' A')}
    <div class="x7-ro"><div>แรงดันที่ขั้ว</div><div>${f2(i)} A × 0.05 Ω = <b>${(i * .05).toFixed(3)} V</b></div><div>ความร้อนที่จุดลัด</div><div>${f2(i)} × ${f2(i)} × 0.05 = <b class="${o.pb >= 5 ? 'x7-bad' : ''}">${fW(o.pb)}</b></div></div>
    <p class="defnote">ถ้าตั้ง limit 1.5 A จุดลัดจะร้อนราว 0.11 W แต่ถ้าหมุน limit ไว้ 20 A จุดลัดจะร้อนถึง 20 W <b>จนไหม้ได้</b> ส่วนถ้าตั้ง limit ต่ำเกินไป กระแส <code>inrush</code> ตอนเปิดเครื่องก็จะชน limit ทั้งที่บอร์ดดี</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x7-i2') return; PS.ilim = +e.target.value; panel(api); readout(api); card2(api); document.getElementById('x7-i2')?.focus(); };
}
function card3(api) {
  const o = op();
  api.cardA('แรงดันหายในสาย', 'กระแส 8 A ตัวอย่าง', `${sl('x7-rl', 'สายรวม', 0, .2, .01, PS.rl, fR(PS.rl))}
    <div class="defs" style="padding-top:0">${btns([[0, 'ไม่ใช้ remote sense'], [1, 'ใช้ remote sense']], +PS.sense, 'sn')}</div>
    <div class="x7-ro"><div>หายในสาย</div><div>${f2(o.i)} A × ${fR(PS.rl)} = <b>${(o.i * PS.rl).toFixed(2)} V</b></div><div>จอเครื่อง</div><div>${f2(o.vt)} V</div><div>มิเตอร์ที่บอร์ด</div><div><b>${f2(o.vb)} V</b></div><div>สายร้อน</div><div>${fW(o.pl)}</div></div>
    <p class="defnote">${PS.sense ? 'remote sense วัดแรงดันที่บอร์ดแล้วให้เครื่องเพิ่มแรงดันชดเชย บอร์ดจึงได้ครบ ' + f2(PS.vset) + ' V ส่วนจอเครื่องจะแสดงค่าที่สูงกว่า' : 'จอเครื่องแสดง ' + f2(o.vt) + ' V แต่บอร์ดได้แค่ ' + f2(o.vb) + ' V เพราะกระแสยิ่งมาก แรงดันก็ยิ่งหายในสายมาก เราจึง<b>ต้องวัดที่บอร์ด</b>'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x7-rl') return; PS.rl = +e.target.value; panel(api); readout(api); card3(api); document.getElementById('x7-rl')?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-sn]'); if (!b) return; PS.sense = !!+b.dataset.sn; panel(api); readout(api); card3(api); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab: power up a board for the first time ---------- */
const CASES = [
  {k: 'ok', n: 'ขึ้นแล้วนิ่ง', i: t => Math.min(.85, t * 3), mean: 'บอร์ดปกติ', act: 'จดค่า แล้วทำขั้นต่อไป'},
  {k: 'short', n: 'ชน limit ทันที', short: true, mean: 'บอร์ดลัด โหลดเกิน หรือตั้ง limit ต่ำไป', act: 'ปิด OUTPUT แล้วเช็กค่าที่ตั้ง สาย และโหลด'},
  {k: 'creep', n: 'ไต่ขึ้นช้า ๆ ไม่หยุด', i: t => Math.min(.85, t * 3) + Math.max(0, t - .4) * .17, mean: 'มีชิ้นส่วนร้อนขึ้นเรื่อย ๆ หรือมีกระแสรั่ว', act: 'ใช้กล้องความร้อนหาชิ้นที่ร้อน ถ้าร้อนเกินให้ปิดทันที'},
  {k: 'saw', n: 'ขึ้นลงเป็นฟันเลื่อย', i: t => { const c = t % .9; return c < .5 ? Math.min(.95, c * 3.2) : .05; }, mean: 'บอร์ดรีเซ็ตวน หรือวงจรป้องกันตัดไฟแล้วเปิดใหม่', act: 'จดไว้ แล้วใช้สโคปดูราง'}
];
const LAB = {c: 0, trace: [], pick: null, flags: [], ran: false};
function labCard(api) {
  api.cardA('ใบงาน: เปิดไฟบอร์ดครั้งแรก', 'ตั้ง 12.00 V limit 1.5 A ตัวอย่าง', `
    ${sl('x7-lv', 'ตั้ง V', 0, 30, .5, PS.vset, f2(PS.vset) + ' V')}${sl('x7-li', 'limit', 0, 20, .1, PS.ilim, f2(PS.ilim) + ' A')}
    <div class="x7-g"><span>สาย</span><div class="defs">${btns([[0, 'ยังไม่ต่อ'], [1, 'แดงไป + ดำไป −'], [2, 'แดงไป − ดำไป +']], PS.wired ? (PS.rev ? 2 : 1) : 0, 'w')}</div>
    <span>OUTPUT</span><div class="defs">${btns([[0, 'ปิด'], [1, 'เปิด']], +PS.on, 'on')}</div></div>
    <p class="defnote">เมื่อพร้อมแล้วให้กดปุ่ม <b>กด OUTPUT แล้วดูกระแส</b> ด้านล่าง เครื่องจะเปิด OUTPUT แล้ววาดกระแสช่วงแรกให้ดู บอร์ดแต่ละแผ่นสุ่มอาการมาไม่เหมือนกัน</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x7-lv') PS.vset = +e.target.value; else if (id === 'x7-li') PS.ilim = +e.target.value; else return;
    if (PS.on) LAB.flags.push('หมุนค่าที่ตั้งตอนที่ OUTPUT เปิดอยู่');
    panel(api); readout(api, traceSvg()); labCard(api); document.getElementById(id)?.focus();
  };
  api.A.onclick = e => {
    const b = e.target.closest('[data-w],[data-on]'); if (!b) return;
    if (b.dataset.w != null) { if (PS.on) LAB.flags.push('ต่อหรือถอดสายตอนที่ OUTPUT เปิดอยู่ ทำให้เกิดประกายที่ขั้ว'); PS.wired = b.dataset.w !== '0'; PS.rev = b.dataset.w === '2'; }
    if (b.dataset.on != null) PS.on = b.dataset.on === '1';
    PS.short = PS.on && !!CASES[LAB.c].short; panel(api); readout(api, traceSvg()); labCard(api);
  };
}
function traceSvg() {
  if (!LAB.trace.length) return '';
  const W = 300, H = 110, top = Math.max(2, PS.ilim * 1.2), X = t => 30 + t / 4 * (W - 40), Y = i => H - 18 - Math.min(i, top) / top * (H - 30);
  return `<svg class="x7-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="กระแสช่วงแรกหลังกด OUTPUT"><line class="ax" x1="30" y1="${H - 18}" x2="${W - 6}" y2="${H - 18}"/><line class="ax" x1="30" y1="${H - 18}" x2="30" y2="6"/>
    <line class="lim" x1="30" y1="${Y(PS.ilim)}" x2="${W - 6}" y2="${Y(PS.ilim)}"/><text x="${W - 8}" y="${Y(PS.ilim) - 4}" text-anchor="end">limit</text><text x="${W - 8}" y="${H - 4}" text-anchor="end">4 วินาทีแรก</text><text x="26" y="14" text-anchor="end">A</text>
    <polyline class="tr" points="${LAB.trace.map(([t, i]) => `${X(t).toFixed(1)},${Y(i).toFixed(1)}`).join(' ')}"/></svg>`;
}
function labSide(api) {
  const c = CASES[LAB.c];
  if (!LAB.ran) return `<div class="blk stepc"><h3><i>?</i>เปิดไฟบอร์ดครั้งแรก</h3><p>ใบงานตัวอย่างให้ตั้ง <b>12.00 V และ current limit 1.5 A</b> บอร์ดดีจะดึงกระแสราว 0.85 A ให้ตั้งค่าและต่อสายตามลำดับที่ถูก แล้วกดเปิด OUTPUT จากนั้นอ่านกระแสช่วงแรกให้ออกว่าบอร์ดเป็นอะไร</p></div>
    <div class="blk"><div class="kv"><div>ก่อนเปิด</div><div>OUTPUT ต้องปิดอยู่ตอนตั้งค่าและตอนต่อสาย</div><div>สาย</div><div>แดงไป + และดำไป −</div><div>หลังเปิด</div><div>ดูจอ A ไว้ตลอด</div></div></div>`;
  const flags = LAB.flags.length ? `<div class="blk miss"><h4>สิ่งที่พลาดในรอบนี้</h4><ul>${[...new Set(LAB.flags)].map(f => `<li>${E(f)}</li>`).join('')}</ul></div>` : '';
  if (LAB.pick == null) return `<div class="blk stepc"><h3><i>?</i>กระแสแบบนี้แปลว่าอะไร</h3><p>ดูเส้นกระแสในการ์ดด้านขวา แล้วเลือกสิ่งที่ควรทำต่อ</p></div>
    <div class="blk x7-pick">${CASES.map((x, i) => `<button data-pk="${i}">${E(x.act)}</button>`).join('')}</div>${flags}`;
  const ok = LAB.pick === LAB.c;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'อ่านอาการถูก' : 'ยังไม่ใช่'}</h3><p>กระแสที่<b>${E(c.n)}</b> น่าจะแปลว่า${E(c.mean)} สิ่งที่ควรทำคือ <b>${E(c.act)}</b></p></div>${flags}
    <div class="blk"><p class="sample">กดปุ่ม <b>กด OUTPUT แล้วดูกระแส</b> อีกครั้งเพื่อลองบอร์ดแผ่นใหม่</p></div>`;
}
function labWire(api) {
  const s = document.getElementById('labside'); if (!s) return;
  s.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; LAB.pick = +b.dataset.pk; PS.on = false; PS.short = false; panel(api); readout(api, traceSvg()); labCard(api); api.side(labSide(api)); labWire(api); };
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-7',
  title: 'แหล่งจ่ายไฟตั้งโต๊ะ CV กับ CC และสายหัวต่อ',
  sub: 'แหล่งจ่ายตั้งโต๊ะคือเครื่องที่จ่ายไฟให้บอร์ดบนโต๊ะ และคอยจำกัดกระแสไว้ตอนบอร์ดลัดวงจร ถ้าเราตั้ง **current limit** ถูก บอร์ดที่ลัดอยู่ก็จะไม่ไหม้',
  cap: 'เครื่อง บอร์ด และตัวเลขในภาพเป็นตัวอย่าง แต่ละยี่ห้อวางจอและขั้วไม่เหมือนกัน',
  alt: 'แหล่งจ่ายไฟตั้งโต๊ะ จอแรงดันและกระแส ไฟ CV CC ปุ่ม OUTPUT ขั้ว + − ต่อสายไปบอร์ด',
  view: [1040, 560],
  css: `
#scene .x7-face *{vector-effect:non-scaling-stroke}
#scene .ft.x7-case{fill:#eeece6}#scene .fl.x7-case{fill:#e2dfd7}#scene .fr.x7-case{fill:#c9c5bb}
#scene .x7-case{stroke:#6d6a62}#scene .x7-foot{fill:#2b2b2b;stroke:#111}
#scene .x7-win{fill:#16100f;stroke:#555}#scene .x7-ctl{fill:#9aa0a9;stroke:#666}
#scene text.x7-brand{font:700 10px var(--mono);fill:#3a3a3a}
#scene .x7-face text.x7-pl{fill:#1f2328}#scene .x7-face text.x7-sm{fill:#2b2f36}
#scene .x7-rib{stroke-dasharray:2 1.6}
#scene .x7-res{fill:#efe8d6;stroke:#8d8470}
#scene .x7-pin1{fill:#d9d9d9}
#scene .x7-cl-r{fill:#d23a3a;stroke:#7a1515}#scene .x7-cl-b{fill:#222;stroke:#000}#scene .x7-jaw{fill:#c9ccd1;stroke:#777}
#scene .x7-clip{transition:opacity .3s}
#scene .x7-sw{fill:none;stroke:#3a6fd8;stroke-width:1.8;stroke-dasharray:5 3}
#scene .x7-hol{fill:#f2c230;stroke:#8a6a10;stroke-width:1.4}#scene .x7-dmmb{fill:#2b2f36}#scene .x7-dmmk{fill:#444;stroke:#111}
#scene text.x7-dmml{font:600 11px var(--sans);fill:#e8e8e8}
#scene .x7-lead.hot{stroke:#ff7a2a !important}
#scene .x7-disp{fill:#2a1416;stroke:var(--fs);stroke-width:1.4}
#scene text.x7-seg{font:700 26px var(--mono);fill:#ff5a4e}
#scene text.x7-u{font:700 18px var(--mono);fill:#ff9a8e}
#scene text.x7-pl{font:600 15px var(--mono);fill:var(--ink)}
#scene text.x7-sm{font:600 12px var(--mono);fill:var(--ink2)}#scene text.x7-tagt{font-size:10px}
#scene .x7-lamp{fill:#3b4a3f;stroke:var(--fs);stroke-width:1}
#scene .x7-lamp.on{fill:#3ddc84}#scene #x7-cc.on{fill:#ff5a4e}
#scene .x7-kb{fill:#f4f3ef;stroke:#7d7d7d;stroke-width:1.6}
#scene .x7-kp{stroke:#333;stroke-width:2.6;stroke-linecap:round}
#scene .x7-ob{fill:#ffe680;stroke:var(--fs);stroke-width:1.4}
#scene .x7-ol{fill:#5a4a1a;stroke:var(--fs);stroke-width:1}#scene .x7-ol.on{fill:#ffd23a}
#scene .x7-pr{fill:#d23a3a;stroke:var(--fs);stroke-width:1.4}#scene .x7-pb{fill:#222;stroke:var(--fs);stroke-width:1.4}#scene .x7-pg{fill:#1d9a57;stroke:var(--fs);stroke-width:1.4}
#scene .x7-lead{fill:none;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;transition:opacity .3s}
#scene #x7-rd{stroke:#d23a3a}#scene #x7-bk{stroke:#222}
#scene .x7-lead.off{opacity:.18;stroke-dasharray:6 6}
#scene .x7-pcb{fill:#2f8a57;stroke:#165c35;stroke-width:1.2}
#scene .x7-ic{fill:#1d2433;stroke:#0d1018}
#scene .x7-term{fill:#d9b44a;stroke:#8a6a10}
#scene #x7-glow{fill:#ff7a2a;opacity:0;transition:opacity .3s}
#scene #x7-zap{fill:none;stroke:#ff3b3b;stroke-width:3;opacity:0}
#scene .x7-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .x7-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x7-hl.on{opacity:1}
#scene .x7-dmm{transition:opacity .3s}
#scene .x7-dl{fill:#d7f0e3;stroke:#9cc9b5}
#scene text.x7-dt{font:700 15px var(--mono);fill:#1b3a2c}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}#scene #x7-ld{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}#scene .sbw{font:600 12.5px var(--sans);fill:#fff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round}
.x7-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x7-ro div{padding:7px 0;border-bottom:1px dashed var(--line2)}
.x7-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x7-bad,.x7-w b{color:var(--r)}
.x7-sl{display:grid;grid-template-columns:64px 1fr 84px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x7-sl input{accent-color:var(--blue);width:100%}.x7-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x7-ch{display:block;width:calc(100% - 32px);margin:10px 16px 0;height:auto}
.x7-ch .ax{stroke:var(--ink2);stroke-width:1.2}.x7-ch text{font:500 11.5px var(--mono);fill:var(--ink2)}
.x7-ch .lim{fill:none;stroke:var(--r);stroke-width:2;stroke-dasharray:5 4}
.x7-ch .load{stroke:var(--blue);stroke-width:2}
.x7-ch .tr{fill:none;stroke:var(--blue);stroke-width:2.4}
.x7-ch .pt{fill:var(--g);stroke:var(--pan);stroke-width:2}.x7-ch .pt.CC{fill:var(--r)}.x7-ch .pt.off{fill:var(--ink2)}
.x7-ord{display:grid;gap:6px;padding:12px 16px 8px}
.x7-ord button{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--pan);padding:8px 10px;min-height:44px;font-size:14px}
.x7-ord i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:600 12.5px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue);flex:none}
.x7-ord button.ok{border-color:var(--g);background:var(--gsoft)}.x7-ord button.ok i{background:var(--g);color:#fff}
.x7-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:4px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x7-g .defs{padding:6px 16px 6px 10px}
.x7-pick{display:grid;gap:8px}
.x7-pick button{text-align:left;border:1px solid var(--line);background:var(--pan);padding:10px 12px;min-height:44px;font-size:14.5px}
.x7-pick button:hover{border-color:var(--blue)}
`,
  steps: [
    {t: 'ตั้งค่าก่อนกด OUTPUT',
      p: 'แหล่งจ่ายตั้งได้สองค่า คือ **แรงดัน** ที่อยากได้ เช่น 12 V และ `current limit` หรือขีดจำกัดกระแส ซึ่งเป็นกระแสสูงสุดที่เครื่องยอมจ่าย คนที่ทำงานเป็นจะ **ตั้งทั้งสองค่าตอนที่ OUTPUT ยังปิดอยู่** ต่อสายให้ถูกขั้ว แล้วจึงกด OUTPUT และดูจอ A ไว้ตลอด',
      say: ['เครื่องตรงหน้านี้คือแหล่งจ่ายไฟตั้งโต๊ะ มันทำหน้าที่จ่ายไฟให้บอร์ดที่เรากำลังทดสอบบนโต๊ะ',
        'จอสีแดงด้านซ้ายบอกแรงดันเป็นโวลต์ ส่วนจอด้านขวาบอกกระแสเป็นแอมป์',
        'ตอนที่ปุ่ม OUTPUT ยังปิดอยู่ จอจะแสดงค่าที่เราตั้งไว้ ยังไม่มีไฟออกจากขั้ว',
        'ให้หมุนปุ่ม VOLTAGE ตั้งแรงดันก่อน ในตัวอย่างนี้ตั้ง 12 โวลต์',
        'จากนั้นหมุนปุ่ม CURRENT ตั้ง current limit คือกระแสสูงสุดที่เครื่องยอมจ่าย ตัวอย่างนี้ตั้ง 2 แอมป์ตามใบงาน',
        'แล้วจึงต่อสาย โดยสายแดงไปขั้วบวก และสายดำไปขั้วลบ',
        'พอกด OUTPUT จุดสีเหลืองที่วิ่งในสายคือกระแสที่ไหลไปบอร์ด จอขวาขึ้น 0.85 แอมป์แล้วนิ่ง',
        'สิ่งที่ต้องจำคือ ตั้งค่าและต่อสายตอนที่ OUTPUT ปิดอยู่เสมอ'],
      kv: [['จอซ้าย', 'แรงดันที่ขั้วตอนนี้'], ['จอขวา', 'กระแสที่จ่ายออกจริง'], ['ไฟ CV และ CC', 'บอกว่าเครื่องอยู่ในโหมดไหน'], ['ขั้ว', 'แดงคือขั้วบวก ดำคือขั้วลบ และเขียวคือสายดิน']],
      mis: ['ตั้งค่าหรือต่อสายตอนที่ **OUTPUT เปิดอยู่** จนเกิดประกายที่ขั้ว', 'หมุน current limit ไว้สุด พอบอร์ดลัด เครื่องจึง **ไม่ช่วยจำกัดกระแส**', 'คิดว่า 12 V หรือ 54 V ปลอดภัย ทั้งที่กระแสสูงทำให้ไหม้ เกิดประกาย และบาดเจ็บได้ จึงควรถอดแหวนและนาฬิกาก่อนทำงาน'],
      photos: [{f: 'bench_psu.jpg', t: 'เครื่องจริงรุ่นนี้วางจอ CURRENT ไว้ซ้ายและ VOLTAGE ไว้ขวา สลับกับในภาพวาด จึงต้องอ่านป้ายเหนือตัวเลขทุกครั้ง ส่วนขั้วด้านล่างคือดำ − เขียว GND และแดง +'}],
      q: {q: 'ก่อนต่อสายเข้าบอร์ด สิ่งแรกที่ต้องเช็กคืออะไร', o: ['ว่า OUTPUT ปิดอยู่', 'ว่าจอ A ขึ้นเลขอะไร', 'ว่าบอร์ดร้อนหรือไม่'], a: 0, w: 'ถ้า OUTPUT เปิดอยู่ตอนต่อสาย ไฟจะออกที่ขั้วทันทีและเกิดประกายได้ เราจึงต้องเช็กว่าปิดอยู่ก่อนทุกครั้ง'}},
    {t: 'CV คือปกติ CC คือกระแสชน limit',
      p: 'ในโหมด `CV` เครื่องรักษาแรงดันให้คงที่ และบอร์ดดึงกระแสเท่าที่ต้องใช้ ถ้ากระแสขึ้นไปถึง current limit เครื่องจะเข้าโหมด `CC` แล้ว **ลดแรงดันลงเพื่อกดกระแสไว้** จุดเปลี่ยนโหมดหาได้จากแรงดันที่ตั้งหารด้วย current limit',
      say: ['เครื่องจ่ายไฟทำงานได้สองแบบ แบบแรกเรียกว่า CV แปลว่าแรงดันคงที่',
        'ในโหมด CV เครื่องจะรักษาแรงดันไว้ที่ค่าที่ตั้ง และบอร์ดดึงกระแสเท่าที่มันต้องใช้ นี่คือสภาพปกติ',
        'ตอนนี้โหลดเป็น 24 โอห์ม บอร์ดดึงแค่ครึ่งแอมป์ ไฟเขียวข้างคำว่า CV จึงติด',
        'ดูที่โหลดบนบอร์ด เรากำลังลดความต้านทานลงเรื่อย ๆ จุดสีเหลืองในสายจะวิ่งถี่ขึ้นเพราะกระแสมากขึ้น',
        'เมื่อตั้ง 12 โวลต์กับ limit 2 แอมป์ จุดเปลี่ยนโหมดคือ 12 หารด้วย 2 ได้ 6 โอห์ม',
        'พอโหลดต่ำกว่า 6 โอห์ม กระแสอยากเกิน 2 แอมป์ เครื่องเลยเข้าโหมด CC และไฟแดงติด',
        'ในโหมด CC เครื่องลดแรงดันลงเพื่อกดกระแสไว้ เช่นโหลด 3 โอห์มจะได้ 2 แอมป์ที่ 6 โวลต์',
        'จำไว้ว่า CC ติดไม่ได้แปลว่าลัดเสมอ อาจเป็นโหลดมาก กระแสกระชากตอนเปิด หรือตั้ง limit ต่ำไป'],
      kv: [['จุดเปลี่ยนโหมด', 'แรงดันที่ตั้ง ÷ current limit'], ['ตั้ง 12 V และ 2 A', 'จุดเปลี่ยนอยู่ที่ 6 Ω'], ['โหลดมากกว่า 6 Ω', 'เครื่องอยู่ใน CV'], ['โหลดน้อยกว่า 6 Ω', 'เครื่องเข้า CC และแรงดันตกลง']],
      mis: ['เห็น CC ติดแล้วสรุปทันทีว่าบอร์ดลัด ทั้งที่ **อาจเป็นโหลดมาก** กระแสกระชากตอนเปิด หรือตั้ง limit ต่ำไป'],
      photos: [{f: 'bench_psu.jpg', t: 'ดูไฟเขียวข้างคำว่า C.V. ใต้จอ VOLTAGE ที่ติดอยู่ แปลว่าเครื่องอยู่โหมด CV ส่วนไฟ C.C. ระหว่างปุ่ม CURRENT ยังดับ'}],
      q: {q: 'ตั้ง 12 V และ limit 2 A แล้วต่อโหลด 4 Ω เครื่องจะเป็นอย่างไร', o: ['CV จ่าย 12 V 3 A', 'CC จ่าย 2 A ที่ 8 V', 'ตัดไฟทันที'], a: 1, w: 'โหลด 4 Ω ต่ำกว่าจุดเปลี่ยน 6 Ω กระแสจึงชน 2 A และเครื่องลดแรงดันเหลือ 2 A × 4 Ω = 8 V'}},
    {t: 'บอร์ดลัด limit ช่วยได้แค่ไหน',
      p: 'ถ้าบอร์ดลัด 0.05 Ω แล้วตั้ง limit 1.5 A แรงดันที่ขั้วจะเหลือแค่ 0.075 V และ **จุดลัดร้อนราว 0.11 W** แต่ถ้าตั้ง limit ไว้ 20 A จุดลัดจะร้อนถึง 20 W จนไหม้ได้ ถ้า CC ติดทันทีหลังกด OUTPUT ให้ปิด OUTPUT ถอดสาย วัด Ω จากรางลง GND แล้วถามพี่',
      say: ['คราวนี้สมมติว่าบอร์ดมีจุดลัด คือมีทางให้ไฟไหลลง GND ได้เกือบไม่มีอะไรกั้น ตัวอย่างนี้ลัด 0.05 โอห์ม',
        'พอกด OUTPUT กระแสพุ่งไปชน limit ทันที ไฟ CC ติด และจอแรงดันตกเหลือเกือบศูนย์',
        'ตั้ง limit ไว้ 1.5 แอมป์ แรงดันที่ขั้วเลยเหลือแค่ 1.5 คูณ 0.05 เท่ากับ 0.075 โวลต์',
        'ความร้อนที่จุดลัดคือกระแสคูณกระแสคูณความต้านทาน ได้ราว 0.11 วัตต์ ซึ่งยังไม่ทำให้ไหม้',
        'ดูวงสีส้มบนบอร์ด ถ้าหมุน limit ขึ้นไปถึง 20 แอมป์ จุดลัดจะร้อนถึง 20 วัตต์ จนไหม้ได้',
        'แต่ถ้าตั้ง limit ต่ำเกินไป กระแสกระชากตอนเปิดเครื่องที่เรียกว่า inrush ก็จะชน limit ทั้งที่บอร์ดดี',
        'ถ้า CC ติดทันทีหลังกด OUTPUT ให้ปิด OUTPUT ก่อน ถอดสาย วัดความต้านทานจากรางลง GND แล้วถามพี่',
        'สิ่งที่ต้องจำคือ current limit ที่ตั้งตามใบงานคือสิ่งที่ช่วยไม่ให้บอร์ดไหม้'],
      kv: [['limit 1.5 A', '1.5 × 0.05 = 0.075 V และร้อนราว 0.11 W'], ['limit 20 A', '20 × 0.05 = 1 V และร้อน 20 W'], ['limit สูงไป', 'ตอนบอร์ดลัด เครื่องไม่ช่วยอะไร'], ['limit ต่ำไป', 'กระแส `inrush` ตอนเปิดชน limit ทั้งที่บอร์ดดี']],
      mis: ['**หมุน current limit ไว้สุด** พอบอร์ดลัดก็ไหม้', 'CC ติดทันทีแล้วยังเปิด OUTPUT ค้างไว้เพื่อดูต่อ', 'มือใหม่แตะหรือวัดจุดที่มีไฟเอง ทั้งที่ควร **ปิด OUTPUT แล้วเรียกพี่เลี้ยง**'],
      photos: [{f: 'bench_psu.jpg', t: 'ปุ่ม CURRENT สองปุ่มด้านซ้ายใช้ตั้ง limit และไฟ C.C. ที่อยู่ระหว่างสองปุ่มนี้จะติดเมื่อกระแสชน limit'}],
      q: {q: 'กด OUTPUT แล้ว CC ติดทันที ควรทำอะไรก่อน', o: ['เพิ่ม limit ให้สูงขึ้น', 'ปิด OUTPUT แล้วหาสาเหตุ', 'รอให้กระแสลดลงเอง'], a: 1, w: 'CC ติดทันทีอาจแปลว่าบอร์ดลัด ถ้าปล่อยไว้หรือเพิ่ม limit จุดลัดจะร้อนขึ้น จึงต้องปิด OUTPUT ก่อนแล้วค่อยหาสาเหตุ'}},
    {t: 'สายยาว แรงดันหายในสาย',
      p: 'สายไฟมีความต้านทาน ยิ่งกระแสมาก **แรงดันก็ยิ่งหายในสายมาก** เช่น 8 A ผ่านสายรวม 0.1 Ω จะหายไป 0.8 V จอเครื่องจึงแสดง 12.00 V ทั้งที่บอร์ดได้แค่ 11.2 V เราต้องวัดที่บอร์ดเสมอ บางเครื่องมีขั้ว `remote sense` ที่วัดแรงดันที่บอร์ดแล้วเพิ่มแรงดันชดเชยให้ ซึ่งเป็นหลักเดียวกับการวัด 4 สาย',
      say: ['สายไฟที่ต่อจากเครื่องไปบอร์ดก็มีความต้านทานของมันเอง แม้จะน้อยมาก',
        'เมื่อกระแสไหลผ่านสาย แรงดันบางส่วนจะหายไปในสาย ยิ่งกระแสมากก็ยิ่งหายมาก',
        'ตอนนี้บอร์ดดึง 8 แอมป์ และสายไปกลับรวมกัน 0.1 โอห์ม',
        'จอเครื่องแสดง 12 โวลต์ แต่ดูที่มิเตอร์ซึ่งวัดตรงขั้วบอร์ด อ่านได้แค่ 11.2 โวลต์',
        'เพราะ 8 แอมป์คูณ 0.1 โอห์ม ได้ 0.8 โวลต์ที่หายไปในสาย',
        'บางเครื่องมีขั้ว remote sense ที่ต่อสายเส้นเล็กไปวัดที่บอร์ด แล้วเครื่องจะเพิ่มแรงดันชดเชยให้บอร์ดได้ครบ',
        'สายที่ใช้ก็ต้องทนกระแสได้ ถ้าใช้สาย banana เส้นเล็กจ่ายกระแสสูง สายจะร้อน',
        'สิ่งที่ต้องจำคือ แรงดันที่บอร์ดได้จริงต้องวัดที่บอร์ด อย่าเชื่อแค่จอของเครื่อง'],
      kv: [['banana', 'ปลั๊กกลมที่เสียบแหล่งจ่ายและมิเตอร์ แดงคือขั้วบวก ดำคือขั้วลบ'], ['ปากจระเข้', 'ใช้หนีบชั่วคราว หลุดง่าย จึงต้องระวังไม่ให้โดนขาข้าง ๆ'], ['พิกัดบนหัวสาย', 'คือค่าสูงสุดที่สายทนได้ ไม่ใช่กระแสที่เครื่องใช้'], ['หัวสายไฟเครื่อง', 'C13 รับได้ราว 10 A และ C19 ราว 16 A ห้ามแปลงหัว C19 ไปใช้สาย C13']],
      mis: ['เชื่อตัวเลขบนจอเครื่องอย่างเดียว **โดยไม่ได้วัดที่บอร์ด**', 'ใช้ **banana เส้นเล็ก** จ่ายกระแสสูง จนสายร้อน'],
      photos: [{f: 'banana_leads.jpg', t: 'สายทดสอบเส้นนี้มีปลั๊ก banana โลหะกลมที่ปลายหนึ่ง และปากจระเข้หุ้มฉนวนที่อีกปลาย สายเส้นเล็กแบบนี้ไม่เหมาะกับกระแสสูง'}, {f: 'alligator_clips.jpg', t: 'ปากจระเข้สีแดงและดำมีปากโลหะหยักไว้หนีบ และมีปลอกยางหุ้ม หนีบได้เร็วแต่หลุดง่าย ต้องระวังไม่ให้โดนขาข้าง ๆ'}],
      q: {q: 'จ่าย 8 A ผ่านสายรวม 0.1 Ω จอเครื่องแสดง 12.00 V บอร์ดได้กี่โวลต์', o: ['12.0 V', '11.2 V', '0.8 V'], a: 1, w: 'สายกินแรงดันไป 8 A × 0.1 Ω = 0.8 V บอร์ดจึงเหลือ 12 − 0.8 = 11.2 V'}}
  ],
  draw(api) {
    I = api.iso(K, 170, 178);
    const {box, text, P} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    F = (u, v) => P(u, FY, FZ - v);
    let s = I.grid(-2, 15, -4, 8, 2);
    s += box(0, 0, 0, 7.2, 3, 3.6, 'x7-case') + box(.25, 3, 0, .5, .15, .15, 'x7-foot') + box(6.45, 3, 0, .5, .15, .15, 'x7-foot');
    for (let k = 0; k < 4; k++) s += I.line([7.2, .5 + k * .6, 1], [7.2, .5 + k * .6, 3], 'gl');
    const [ox, oy] = P(0, FY, FZ);
    const kn = (id, x, y, r, lab) => `<circle class="x7-kb x7-rib" cx="${x}" cy="${y}" r="${r}"/><circle class="x7-kb" cx="${x}" cy="${y}" r="${r * .62}"/><g transform="translate(${x} ${y})"><line class="x7-kp" id="${id}" x1="0" y1="0" x2="0" y2="${-r * .85}"/></g>` + txt(x, y + r + .32, lab, 'x7-pl');
    let f = `<rect class="x7-win" x=".15" y=".15" width="4.8" height="1.25" rx=".06"/><rect class="x7-ctl" x=".15" y="1.72" width="6.9" height="1.75" rx=".06"/>` + txt(6.0, .45, 'DC POWER', 'x7-brand', 'start') + txt(6.0, .7, 'SUPPLY', 'x7-brand', 'start');
    f += `<rect class="x7-disp" x=".3" y=".3" width="2.15" height=".95" rx=".08"/><rect class="x7-disp" x="2.65" y=".3" width="2.15" height=".95" rx=".08"/>`;
    f += txt(2.0, 1.03, '12.00', 'x7-seg', 'end', 'x7-dv') + txt(2.32, 1.03, 'V', 'x7-u', 'end') + txt(4.35, 1.03, '2.00', 'x7-seg', 'end', 'x7-da') + txt(4.67, 1.03, 'A', 'x7-u', 'end');
    f += txt(2.55, 1.64, 'SET', 'x7-sm x7-tagt', 'middle', 'x7-tag');
    f += `<circle class="x7-lamp" id="x7-cv" cx="5.15" cy=".55" r=".12"/><circle class="x7-lamp" id="x7-cc" cx="5.15" cy="1.0" r=".12"/>` + txt(5.38, .62, 'CV', 'x7-pl', 'start') + txt(5.38, 1.07, 'CC', 'x7-pl', 'start');
    f += kn('x7-kv', .95, 2.35, .42, 'VOLTAGE') + kn('x7-ki', 2.35, 2.35, .42, 'CURRENT');
    f += `<rect class="x7-ob" x="3.35" y="2.1" width="1.25" height=".5" rx=".08"/>` + txt(3.975, 2.44, 'OUTPUT', 'x7-pl') + `<circle class="x7-ol" id="x7-ol" cx="3.975" cy="2.95" r=".1"/>`;
    f += `<circle class="x7-pr" cx="5.2" cy="2.55" r=".26"/><circle class="x7-pg" cx="5.85" cy="2.0" r=".2"/><circle class="x7-pb" cx="6.5" cy="2.55" r=".26"/>` + txt(5.2, 3.15, '+', 'x7-pl') + txt(6.5, 3.15, '−', 'x7-pl') + txt(5.85, 1.62, '⏚', 'x7-pl');
    f += `<circle class="x7-pr" cx="6.35" cy="1.3" r=".1"/><circle class="x7-pb" cx="6.8" cy="1.3" r=".1"/>` + txt(6.35, 1.08, 'S+', 'x7-sm') + txt(6.8, 1.08, 'S−', 'x7-sm');
    f += `<rect class="x7-hl" id="x7-hdisp" x=".2" y=".2" width="4.7" height="1.15"/><rect class="x7-hl" id="x7-hmode" x="4.95" y=".33" width=".8" height=".9"/><rect class="x7-hl" id="x7-hkv" x=".45" y="1.85" width="1" height="1.3"/><rect class="x7-hl" id="x7-hki" x="1.85" y="1.85" width="1" height="1.3"/><rect class="x7-hl" id="x7-hout" x="3.25" y="2.0" width="1.45" height="1.1"/><rect class="x7-hl" id="x7-hpost" x="4.85" y="2.2" width="2" height=".75"/><rect class="x7-hl" id="x7-hpsu" x=".08" y=".02" width="7.05" height="3.52"/><rect class="x7-hl" id="x7-hdv" x=".22" y=".22" width="2.3" height="1.1"/><rect class="x7-hl" id="x7-hda" x="2.57" y=".22" width="2.3" height="1.1"/><rect class="x7-hl" id="x7-hsen" x="6.15" y=".85" width=".9" height=".65"/>`;
    s += `<g class="x7-face" transform="matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${f}</g>`;
    s += text(3.6, 0, 3.6, 'แหล่งจ่ายไฟตั้งโต๊ะ', 'nm', -12);
    // board on the bench
    s += box(8.5, -2.5, 0, 3.2, 3, .2).replace(/class="(ft|fl|fr) "/g, 'class="x7-pcb"') + box(9.6, -1.9, .2, 1.2, 1.2, .3, 'x7-ic') + `<circle class="x7-pin1" cx="${P(9.8, -1.75, .5)[0].toFixed(1)}" cy="${P(9.8, -1.75, .5)[1].toFixed(1)}" r="2.6"/>`;
    s += box(11, -2.3, .2, .5, 1.4, .35, 'x7-res') + `<polygon class="x7-hl" id="x7-hload" points="${I.pts([[10.9, -2.4, .56], [11.6, -2.4, .56], [11.6, -.8, .56], [10.9, -.8, .56]])}"/>`;
    const pad = (x, y) => I.poly([[x - .2, y - .2, .21], [x + .2, y - .2, .21], [x + .2, y + .2, .21], [x - .2, y + .2, .21]], 'x7-term');
    s += pad(8.9, 0) + pad(8.9, -.75) + text(9.5, .1, .2, '+12V', 'sbw', 10) + text(8.6, -.9, .2, 'GND', 'sbw', 26) + text(10.1, -2.5, .2, 'บอร์ด', 'nm', -16);
    const [lx, ly] = P(11.6, -2.2, .2);
    s += `<text class="sb" id="x7-ld" x="${lx.toFixed(1)}" y="${(ly + 46).toFixed(1)}" text-anchor="middle"></text>`;
    const [zx, zy] = P(10.9, -.4, .25);
    s += `<circle id="x7-glow" cx="${zx.toFixed(1)}" cy="${zy.toFixed(1)}" r="10"/><path id="x7-zap" d="M${(zx - 14).toFixed(1)} ${(zy - 10).toFixed(1)} l8 8 l-6 4 l12 8"/>`;
    // leads: + to +12V pad, − to GND pad (and the reversed pair for the lab)
    const a = F(5.2, 2.55), b = F(6.5, 2.55), ta = P(8.9, 0, .25), tb = P(8.9, -.75, .25);
    LEADS.red = bez(a, [a[0] + 20, a[1] + 110], [ta[0] - 90, ta[1] + 40], ta); LEADS.black = bez(tb, [tb[0] - 70, tb[1] + 70], [b[0] + 30, b[1] + 120], b);
    LEADS.redP = bez(a, [a[0] + 20, a[1] + 110], [tb[0] - 90, tb[1] + 40], tb); LEADS.blackP = bez(ta, [ta[0] - 70, ta[1] + 70], [b[0] + 30, b[1] + 120], b);
    s += `<path class="x7-lead" id="x7-rd"/><path class="x7-lead" id="x7-bk"/>`;
    // banana plugs at the posts, crocodile clips at the board end (they follow the lead ends)
    s += [[a, 'x7-pr'], [b, 'x7-pb']].map(([q, c]) => `<rect class="${c}" x="${(q[0] - 5).toFixed(1)}" y="${q[1].toFixed(1)}" width="10" height="16" rx="3"/>`).join('');
    const clip = (id, c) => `<g class="x7-clip" id="${id}"><polygon class="${c}" points="-5,-26 5,-26 6,-9 2,-2 -2,-2 -6,-9"/><polygon class="x7-jaw" points="-2,-2 2,-2 1,2 -1,2"/></g>`;
    s += clip('x7-clr', 'x7-cl-r') + clip('x7-clb', 'x7-cl-b');
    // remote-sense wires: thin pair from S+ S− to the board pads
    const sa = F(6.35, 1.3), sb = F(6.8, 1.3);
    s += `<g id="x7-sense" style="opacity:0"><path class="x7-sw" d="${dpath(bez(sa, [sa[0] + 40, sa[1] + 60], [ta[0] - 40, ta[1] - 40], ta))}"/><path class="x7-sw" d="${dpath(bez(sb, [sb[0] + 50, sb[1] + 50], [tb[0] - 30, tb[1] - 50], tb))}"/></g>`;
    // handheld meter measuring at the board (step 4)
    const [mx, my] = P(13.8, -1.9, 0);
    s += `<g class="x7-dmm" id="x7-dmm" style="opacity:0"><polyline fill="none" stroke="#d23a3a" stroke-width="2" points="${mx - 12},${my + 4} ${ta[0] + 6},${ta[1] + 18} ${ta[0]},${ta[1]}"/><polyline fill="none" stroke="#222" stroke-width="2" points="${mx + 8},${my + 4} ${tb[0] + 30},${tb[1] + 30} ${tb[0]},${tb[1]}"/>
      <rect x="${mx - 34}" y="${my - 92}" width="68" height="96" rx="8" class="x7-hol"/><rect x="${mx - 29}" y="${my - 87}" width="58" height="86" rx="5" class="x7-dmmb"/><circle cx="${mx}" cy="${my - 30}" r="9" class="x7-dmmk"/><rect class="x7-dl" x="${mx - 26}" y="${my - 84}" width="52" height="26" rx="3"/><text class="x7-dt" id="x7-mv" x="${mx}" y="${my - 65}" text-anchor="middle">0.00</text><text class="x7-dmml" x="${mx}" y="${my - 8}" text-anchor="middle">มิเตอร์ V</text></g>`;
    s += `<rect class="x7-hl" id="x7-hdmm" x="${mx - 40}" y="${my - 98}" width="80" height="108" rx="10"/>`;
    s += `<polygon class="x7-hl" id="x7-hbrd" points="${I.pts([[8.4, -2.6, .22], [11.8, -2.6, .22], [11.8, .6, .22], [8.4, .6, .22]])}"/>`;
    for (let k = 0; k < 5; k++) s += `<circle class="x7-dot" id="x7-d${k}" r="5"/>`;
    return s;
  },
  init(api) { panel(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); CT++; DS++; SC.amb = 'flow';
    api.qa('.x7-lead').forEach(l => { l.classList.remove('hot'); l.style.strokeWidth = ''; l.style.strokeDasharray = ''; l.style.strokeDashoffset = ''; }); api.qa('.x7-hl').forEach(h => h.style.strokeWidth = '');
    api.q('#x7-dmm').style.opacity = k === 3 ? 1 : 0;
    Object.assign(PS, [{vset: 12, ilim: 2, r: 14.1, rl: .02, on: true, sense: false, wired: true, rev: false, short: false},
      {vset: 12, ilim: 2, r: 24, rl: .02, on: true, sense: false, wired: true, rev: false, short: false},
      {vset: 12, ilim: 1.5, r: 14.1, rl: .02, on: true, sense: false, wired: true, rev: false, short: true},
      {vset: 12, ilim: 10, r: 1.4, rl: .1, on: true, sense: false, wired: true, rev: false, short: false}][k]);
    if (k === 0) { done0 = ORDER.map(o => o[0]); warn0 = ''; }
    panel(api); readout(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    // keeps the scene moving the whole time the teacher talks; cue() below changes what moves at each sentence
    if (k === 0) { Object.assign(PS, {on: false, wired: false, vset: 0, ilim: 0}); done0 = []; panel(api); readout(api); card0(api); }
    const t0 = performance.now();
    do {
      const on = api.qa('.x7-hl.on'), lamp = api.q('.x7-lamp.on');
      const glow = (e, kk) => { const w = Math.sin(kk * Math.PI * 2); on.forEach(h => h.style.strokeWidth = (3 + 1.6 * w).toFixed(2)); if (lamp) lamp.setAttribute('r', (.12 + .03 * w).toFixed(3)); if (PS.short && PS.on) api.q('#x7-zap').style.opacity = (.6 + .4 * w).toFixed(2); };
      await lap(api, glow);
      // the last digit of the A display flickers like a live reading
      if (PS.on && PS.wired && SC.amb !== 'hold') { const o = op(); if (o.i) api.q('#x7-da').textContent = Math.max(0, o.i + (Math.random() - .5) * .02).toFixed(2); }
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null);
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = I.P(3.4, FY, FZ), chip = (t, c) => api.chip(cx - 80, cy - 26, t, c);
    const [bx, by] = I.P(10.1, -1, 1.6), bchip = (t, c) => api.chip(bx - 60, by - 30, t, c);
    const after = (ms, f) => go(async () => { await api.sleep(ms); if (live()) f(); });
    SC.amb = 'flow';
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x7-hbrd'); bchip('บอร์ดแผ่นใหม่ ยังไม่เคยจ่ายไฟ'); }
      if (i === 1) { hl(api, 'x7-hkv'); chip('ตั้งใหม่: 12 V แล้ว limit 1.5 A'); after(2200, () => hl(api, 'x7-hki')); }
      if (i === 2) { hl(api, 'x7-hpost'); chip('ต่อสายตอน OUTPUT ปิด แดง + ดำ −'); after(2200, () => hl(api, 'x7-hout')); }
      if (i === 3) { hl(api, 'x7-hdisp'); chip('ดูจอ A ใน 4 วินาทีแรก'); }
      if (i === 4) { hl(api, null); chip('ผิดลำดับหรือลืม limit ระบบจะบอก', 'may'); }
      return;
    }
    if (k === 0) {
      if (i === 0) { hl(api, 'x7-hpsu'); chip('แหล่งจ่ายไฟตั้งโต๊ะ'); after(2200, () => { hl(api, 'x7-hbrd'); bchip('จ่ายไฟให้บอร์ดที่ทดสอบ'); }); }
      if (i === 1) { hl(api, 'x7-hdv'); chip('จอซ้าย แรงดัน V'); after(2000, () => { hl(api, 'x7-hda'); chip('จอขวา กระแส A'); }); }
      if (i === 2) { hl(api, 'x7-hout'); if (!done0.includes('off')) done0.push('off'); card0(api); chip('OUTPUT ปิด จอแสดงค่าที่ตั้ง'); after(1800, () => hl(api, 'x7-hdisp')); }
      if (i === 3) go(async () => { hl(api, 'x7-hkv'); chip('หมุน VOLTAGE ตั้ง 12.00 V'); await turn(api, 'vset', 12, 2600); if (!live()) return; if (!done0.includes('v')) done0.push('v'); card0(api); readout(api); });
      if (i === 4) go(async () => { hl(api, 'x7-hki'); chip('หมุน CURRENT ตั้ง limit 2.00 A'); await turn(api, 'ilim', 2, 2600); if (!live()) return; if (!done0.includes('i')) done0.push('i'); card0(api); readout(api); });
      if (i === 5) go(async () => { hl(api, 'x7-hpost'); chip('ต่อสาย แดงไป + ดำไป −'); PS.wired = true; panel(api); await drawLeads(api, 1800); if (!live()) return; if (!done0.includes('wire')) done0.push('wire'); card0(api); });
      if (i === 6) go(async () => { hl(api, 'x7-hout'); chip('กด OUTPUT กระแสวิ่งไปบอร์ด'); PS.on = true; PS.wired = true; panel(api); if (!done0.includes('on')) done0.push('on'); card0(api); readout(api); SC.amb = 'hold'; await settle(api, '#x7-da', 0, op().i, 1600); if (!live()) return; SC.amb = 'flow'; hl(api, 'x7-hda'); chip('จอ A ขึ้น 0.85 A แล้วนิ่ง'); });
      if (i === 7) { hl(api, 'x7-hout'); chip('ตั้งค่าและต่อสายตอน OUTPUT ปิดเสมอ'); }
    }
    if (k === 1) {
      if (i === 0) { hl(api, 'x7-hmode'); chip('CV = แรงดันคงที่'); }
      if (i === 1) { hl(api, 'x7-hdv'); chip('V อยู่ที่ 12.00 บอร์ดดึงเท่าที่ใช้'); }
      if (i === 2) go(async () => { hl(api, 'x7-hmode'); await turn(api, 'r', 24, 600); if (!live()) return; readout(api); card1(api); chip('โหลด 24 Ω ดึง 0.5 A ไฟ CV ติด'); });
      if (i === 3) go(async () => { hl(api, 'x7-hload'); bchip('ลดความต้านทานโหลดลงเรื่อย ๆ'); await turn(api, 'r', 7, 4200); if (live()) { readout(api); card1(api); } });
      if (i === 4) go(async () => { hl(api, 'x7-hmode'); chip('12 ÷ 2 = 6 Ω คือจุดเปลี่ยนโหมด'); await turn(api, 'r', 6.05, 1800); if (live()) { readout(api); card1(api); } });
      if (i === 5) go(async () => { hl(api, 'x7-hload'); await turn(api, 'r', 3, 2600); if (!live()) return; hl(api, 'x7-hmode'); readout(api); card1(api); chip('ต่ำกว่า 6 Ω กระแสชน limit ไฟ CC ติด', 'bad'); });
      if (i === 6) { PS.r = 3; panel(api); readout(api); card1(api); hl(api, 'x7-hdisp'); chip('โหลด 3 Ω ได้ 2 A ที่ 6 V', 'bad'); }
      if (i === 7) { hl(api, 'x7-hmode'); chip('CC ติด ไม่ได้แปลว่าลัดเสมอ', 'may'); }
    }
    if (k === 2) {
      if (i === 0) { PS.on = false; PS.ilim = 1.5; panel(api); readout(api); card2(api); hl(api, 'x7-hbrd'); bchip('บอร์ดลัด 0.05 Ω', 'bad'); }
      if (i === 1) go(async () => { PS.on = true; panel(api); readout(api); hl(api, 'x7-hmode'); chip('CC ติดทันที แรงดันตกเกือบศูนย์', 'bad'); SC.amb = 'hold'; await settle(api, '#x7-dv', 12, op().vt, 1500); SC.amb = 'flow'; });
      if (i === 2) { hl(api, 'x7-hdv'); chip('1.5 A × 0.05 Ω = 0.075 V'); }
      if (i === 3) { hl(api, 'x7-hbrd'); bchip('ร้อนราว 0.11 W ยังไม่ไหม้'); }
      if (i === 4) go(async () => { hl(api, 'x7-hki'); chip('หมุน limit ไป 20 A จุดลัดร้อน 20 W', 'bad'); await turn(api, 'ilim', 20, 3200); if (!live()) return; readout(api); card2(api); hl(api, 'x7-hbrd'); });
      if (i === 5) go(async () => { hl(api, 'x7-hki'); chip('limit ต่ำไป inrush ชน limit ทั้งที่บอร์ดดี', 'may'); await turn(api, 'ilim', 1.5, 2000); if (live()) { readout(api); card2(api); } });
      if (i === 6) go(async () => { hl(api, 'x7-hout'); chip('ปิด OUTPUT ก่อน แล้วถอดสาย'); PS.on = false; panel(api); readout(api); await api.sleep(1800); if (!live()) return; PS.wired = false; panel(api); hl(api, 'x7-hbrd'); bchip('วัด Ω รางลง GND แล้วถามพี่', 'may'); });
      if (i === 7) { PS.on = false; PS.wired = false; PS.ilim = 1.5; panel(api); readout(api); card2(api); hl(api, 'x7-hki'); chip('limit ตามใบงาน ช่วยไม่ให้บอร์ดไหม้'); }
    }
    if (k === 3) {
      const leads = on => api.qa('.x7-lead').forEach(l => l.classList.toggle('hot', on));
      if (i === 0) { leads(false); hl(api, null); chip('สายไฟก็มีความต้านทาน'); go(async () => { const ls = api.qa('.x7-lead'); await api.tween(2400, (e, kk) => ls.forEach(l => l.style.strokeWidth = (4.5 + 3 * Math.sin(kk * Math.PI * 3) ** 2).toFixed(2))); ls.forEach(l => l.style.strokeWidth = ''); }); }
      if (i === 1) { leads(true); chip('กระแสมาก แรงดันหายในสายมาก', 'may'); }
      if (i === 2) { leads(false); hl(api, 'x7-hda'); chip('บอร์ดดึง 8 A สายไปกลับรวม 0.1 Ω'); }
      if (i === 3) go(async () => { hl(api, 'x7-hdv'); chip('จอเครื่อง 12.00 V'); await api.sleep(1600); if (!live()) return; hl(api, 'x7-hdmm'); bchip('มิเตอร์ที่บอร์ด 11.20 V', 'may'); await settle(api, '#x7-mv', 0, op().vb, 1400); });
      if (i === 4) { leads(true); hl(api, 'x7-hdmm'); bchip('8 A × 0.1 Ω = 0.8 V หายไปในสาย', 'may'); }
      if (i === 5) go(async () => { leads(false); hl(api, 'x7-hsen'); PS.sense = true; panel(api); readout(api); card3(api); chip('remote sense สายเส้นเล็กวัดที่บอร์ด'); SC.amb = 'hold'; await settle(api, '#x7-mv', 11.2, op().vb, 1400); if (!live()) return; SC.amb = 'flow'; hl(api, 'x7-hdmm'); bchip('บอร์ดได้ครบ 12.00 V'); });
      if (i === 6) { leads(true); hl(api, null); chip('สาย banana เส้นเล็ก จ่ายกระแสสูง สายร้อน', 'bad'); }
      if (i === 7) { leads(false); hl(api, 'x7-hdmm'); bchip('วัดที่บอร์ด อย่าเชื่อแค่จอเครื่อง'); }
    }
  },
  lab: {
    name: 'เปิดไฟบอร์ดครั้งแรก', run: 'กด OUTPUT แล้วดูกระแส',
    say: ['ในแล็บนี้เราจะเปิดไฟให้บอร์ดแผ่นใหม่เหมือนที่โต๊ะงานจริง',
      'เครื่องถูกทิ้งไว้แบบที่คนก่อนใช้ คือแรงดันศูนย์และ limit หมุนไว้สูง ให้ตั้งใหม่ตามใบงาน 12 โวลต์ และ limit 1.5 แอมป์',
      'ต่อสายให้ถูกขั้วตอนที่ OUTPUT ยังปิด แล้วกดปุ่มด้านล่างเพื่อเปิด OUTPUT',
      'จากนั้นดูเส้นกระแสในสี่วินาทีแรก แล้วเลือกว่าควรทำอะไรต่อ',
      'ถ้าทำผิดลำดับหรือลืมตั้ง limit ระบบจะบอกว่าพลาดตรงไหน'],
    photos: [{f: 'bench_psu.jpg', t: 'ที่โต๊ะจริง สาย banana สีดำเสียบขั้ว − และสีแดงเสียบขั้ว + ส่วนขั้วเขียวตรงกลางคือ GND ซึ่งไม่ได้ใช้ในงานนี้'}],
    enter(api) {
      api.chip(null); hl(api, null); hideDots(api); CT++; DS++; api.q('#x7-dmm').style.opacity = 0;
      api.qa('.x7-lead').forEach(l => { l.classList.remove('hot'); l.style.strokeWidth = ''; }); api.qa('.x7-hl').forEach(h => h.style.strokeWidth = '');
      Object.assign(PS, {vset: 0, ilim: 20, r: 14.1, rl: .02, on: false, sense: false, wired: false, rev: false, short: false});
      Object.assign(LAB, {c: Math.floor(Math.random() * CASES.length), trace: [], pick: null, flags: [], ran: false});
      panel(api); readout(api); labCard(api); api.side(labSide(api)); labWire(api);
    },
    async go(api) {
      if (LAB.ran && LAB.pick != null) Object.assign(LAB, {c: Math.floor(Math.random() * CASES.length), pick: null, flags: []});
      LAB.trace = []; LAB.ran = true;
      const c = CASES[LAB.c], [cx, cy] = I.P(3.4, FY, FZ);
      if (PS.on) { PS.on = false; panel(api); }
      if (!PS.wired) { api.chip(cx - 80, cy - 26, 'ยังไม่ได้ต่อสาย', 'may'); LAB.ran = false; return; }
      if (Math.abs(PS.vset - 12) > .26) LAB.flags.push(`ตั้งแรงดัน ${f2(PS.vset)} V ไม่ตรงกับใบงานที่ให้ 12.00 V`);
      if (PS.ilim > 5) LAB.flags.push(`current limit ${f2(PS.ilim)} A สูงกว่าใบงานมาก ถ้าบอร์ดลัด เครื่องจะไม่ช่วยจำกัดกระแส`);
      else if (Math.abs(PS.ilim - 1.5) > .15) LAB.flags.push(`current limit ${f2(PS.ilim)} A ไม่ตรงกับใบงานที่ให้ 1.5 A`);
      if (PS.rev) LAB.flags.push('ต่อสายกลับขั้ว แดงไปขั้วลบและดำไปขั้วบวก บอร์ดอาจเสียได้ทันที');
      PS.on = true; PS.short = !!c.short; labCard(api);
      api.chip(cx - 80, cy - 26, 'กด OUTPUT แล้วดูจอ A');
      const dots = flowDots(api, 3800); dots.catch(() => {});
      await api.tween(3800, (e, t) => {
        const tt = t * 4;
        if (!c.short) { const want = c.i(tt); PS.r = want > 0 ? PS.vset / want : 1e6; }
        panel(api); LAB.trace.push([tt, op().i]);
        if (LAB.trace.length % 6 === 0) readout(api, traceSvg());
      });
      await dots;
      readout(api, traceSvg());
      const o = op();
      if (PS.short && PS.ilim > 5) LAB.flags.push(`บอร์ดลัดตอนที่ตั้ง limit ${f2(PS.ilim)} A จุดลัดจึงร้อนถึง ${fW(o.pb)}`);
      api.chip(cx - 80, cy - 26, o.mode === 'CC' ? 'CC ติด' : 'ดูเส้นกระแสแล้วเลือกสิ่งที่ควรทำ', o.mode === 'CC' ? 'bad' : '');
      api.side(labSide(api)); labWire(api);
    }
  }
});
}
