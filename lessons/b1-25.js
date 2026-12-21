/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 25 หาสาเหตุบอร์ดเสีย และรายงาน fail
   Facts: TestBench/handbook/summary/p25_debug.py (Pareto numbers also from p23_fixture.py)
   Real computation: debug decision path (board / station / intermittent), BER = error bits / total bits,
   bits and time needed for a zero-error claim (3 / BER), Pareto share and cumulative %, Poisson error count
   in the lab, and checks on the six-field English fail report. */
{
/* ---------- maths ---------- */
const sci = (n, d = 1) => { if (!n) return '0'; const e = Math.floor(Math.log10(n)); return `${(n / 10 ** e).toFixed(d)}e${e}`; };
const human = s => s < 1 ? (s * 1000).toFixed(0) + ' มิลลิวินาที' : s < 120 ? s.toFixed(s < 10 ? 1 : 0) + ' วินาที' : s < 7200 ? (s / 60).toFixed(1) + ' นาที' : (s / 3600).toFixed(1) + ' ชั่วโมง';
function poisson(lam) {   // error count for a run
  if (lam > 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())));
  let L = Math.exp(-lam), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1;
}

/* ---------- state ---------- */
const DQ = [{q: 'ทดสอบซ้ำบนสถานีเดิม', o: ['fail ซ้ำ', 'ผ่าน']}, {q: 'ย้ายบอร์ดไปอีกสถานี', o: ['fail ตามบอร์ดไป', 'ผ่าน']}, {q: 'ลอง golden บนสถานีเดิม', o: ['ผ่าน', 'fail']}];
let dA = [0, 0, 0];
const PR = {gbps: 100, sec: 60, err: 1200, target: 1e-12};
let PAR = [['I2C_0x4C', 40], ['P3V3', 16], ['PORT_BER', 10], ['FAN_RPM', 8], ['อื่น ๆ', 6]];
const RP = {what: '6 boards failed I2C_0x4C_NOT_FOUND.', where: 'Line 2, station FCT-02, fixture #2.', when: '12 Jan 2027, 08:30 to 10:15.',
  many: '6 of 48 boards on FCT-02.', tried: 'Swapped fixtures: the fail follows fixture #2.', next: 'Fixture #2 SCL pin suspected stuck.', proved: false};
const RF = [['what', 'What', 'fail code ตาม log'], ['where', 'Where', 'ไลน์ สถานี fixture'], ['when', 'When', 'วันและช่วงเวลา'], ['many', 'How many', 'ใช้ตัวเลข'], ['tried', 'What I tried', 'ลองอะไร ได้ผลอะไร'], ['next', 'Next', 'ขอให้ใครทำอะไร']];
const LK = [['ลิงก์ดี', 2e-13], ['ลิงก์ใกล้ขอบ', 3e-12], ['หัวต่อไม่แน่น', 2e-10]];   // ตัวอย่าง
const LB = {link: 0, gbps: 100, sec: 10, res: null};

/* ---------- layout ---------- */
let I;
let IF = [], IS, IP;   // one iso frame per flow object, the switch and the Pareto floor
const FN = ['FCT-02', 'FCT-01', 'golden', 'มิเตอร์ + แบบวงจร', 'FA'];
const FS = ['ทดสอบซ้ำ', 'ย้ายบอร์ด', 'ลองบนสถานีเดิม', 'ไล่รางไฟ', 'ส่งดูลึก'];
const SW = {x: 0, y: 0};   // switch for PRBS (in its own frame)
const RPX = 712, RPY = 26, RPW = 318;
const fP = (i, ...a) => IF[i].P(...a), sP = (...a) => IS.P(...a), pP = (...a) => IP.P(...a);

/* ---------- motion that follows the teacher ----------
   ep changes when a step starts, cu with every teacher sentence; stale motion stops instead of fighting. */
const G = {ep: 0, cu: 0};
const talking = () => !!document.querySelector('#teach li.now');
const D = {err: 0, sent: 0, errs: 0, count: true, rate: 1, caret: 0};
function tw(api, ms, fn, cue) {
  const e0 = G.ep, c0 = G.cu, ok = () => e0 === G.ep && (!cue || c0 === G.cu);
  return api.tween(ms, (e, k) => { if (ok()) fn(e, k); }).then(() => { if (!ok()) throw 'cut'; });
}
const zz = (api, ms, cue) => { const e0 = G.ep, c0 = G.cu; return api.sleep(ms).then(() => { if (e0 !== G.ep || (cue && c0 !== G.cu)) throw 'cut'; }); };
function go(api, el, pts, ms, cue, lin = true) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  const at = d => { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; } return pts[0]; };
  return tw(api, ms ?? Math.max(380, tot * 2.4), (e, k) => api.at(el, at((lin ? k : e) * tot)), cue);
}
const quiet = p => p.catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
function fire(api, fn) { G.cu++; quiet(fn()); }
function pulse(api, sel, n = 3) {
  const els = api.qa(sel); if (!els.length) return Promise.resolve();
  const back = () => els.forEach(el => el.style.opacity = '');
  return tw(api, 600 * n, e => els.forEach(el => el.style.opacity = (.3 + .7 * Math.abs(Math.cos(e * Math.PI * n))).toFixed(2)), true).then(back, x => { back(); throw x; });
}

/* ---------- scene helpers ---------- */
function fOn(api, i) { api.qa('.x25-f').forEach((g, k) => g.classList.toggle('on', k === i)); if (i >= 0) api.pan(fP(i, 1, -1)[0]); }
function badge(api, i, c) { const b = api.q('#fb' + i); b.setAttribute('class', 'x25-bd ' + (c || '')); b.querySelector('text').textContent = {ok: '✓', bad: '✕', may: '?'}[c] || ''; }
const brdAt = i => fP(i, 1.1, 1.1, 1.2);
async function brdTo(api, i, cue = true) {
  const el = api.q('#x25-brd'), t = el.transform.baseVal.consolidate()?.matrix, from = t ? [t.e, t.f] : brdAt(0), to = brdAt(i);
  await go(api, el, [from, [from[0], from[1] - 40], [to[0], to[1] - 40], to], null, cue, false);
}
function chipF(api, i, t, c) { const [x, y] = fP(i, 2.2, -1.6, 3.4); api.chip(x - 40, y, t, c); }
function parBars(api, upTo) {
  const sorted = PAR.slice(0, -1).map((r, i) => [r[0], r[1], i]).sort((a, b) => b[1] - a[1]);
  const rows = [...sorted, [PAR.at(-1)[0], PAR.at(-1)[1]]], tot = rows.reduce((a, r) => a + r[1], 0) || 1, mx = Math.max(...rows.map(r => r[1]), 1);
  const {box, P} = IP, f = v => v.toFixed(1);
  let s = '', lb = '', cum = 0, pts = [];
  rows.forEach((r, i) => {
    const x = i * 2.1, h = (upTo == null || i < upTo ? r[1] : 0) / mx * 3.2;
    if (h > 0) s += box(x, 0, 0, 1.3, 1.1, h, i === 0 ? 'x25-b1' : i === rows.length - 1 ? 'x25-bo' : 'x25-bb');
    const [lx, ly] = P(x + .65, 1.1, 0), [tx, ty] = P(x + .65, .55, h);
    lb += `<text class="x25-pl x25-h" x="${f(lx)}" y="${f(ly + 16)}" text-anchor="middle">${api.esc(r[0])}</text>`;
    if (h > 0) { cum += r[1]; lb += `<text class="x25-pv x25-h" x="${f(tx)}" y="${f(ty - 6)}" text-anchor="middle">${r[1]}</text>`; pts.push([P(x + .65, 0, 3.2 * cum / tot + .9), Math.round(cum / tot * 1000) / 10]); }
  });
  s += lb;
  if (pts.length) s += `<polyline class="x25-cum" points="${pts.map(p => p[0].map(f).join(',')).join(' ')}"/>` + pts.map(([p, v]) => `<circle class="x25-cd" cx="${f(p[0])}" cy="${f(p[1])}" r="4.5"/><text class="x25-cv" x="${f(p[0] + 8)}" y="${f(p[1] - 12)}">${v}%</text>`).join('');
  api.q('#x25-par').innerHTML = s;
  return {rows, tot};
}
function reportPanel(api, upTo, cut) {   // cut = characters shown of the last field (typing)
  const wrap = t => { const out = ['']; for (const w of t.split(' ')) { if ((out.at(-1) + ' ' + w).trim().length > 38) out.push(w); else out[out.length - 1] = (out.at(-1) + ' ' + w).trim(); } return out.slice(0, 2); };
  let y = 62, s = '';
  RF.forEach(([k, n], i) => {
    if (upTo != null && i >= upTo) return;
    s += `<text class="x25-rk" x="14" y="${y}">${n}</text>`; y += 19;
    const v = cut != null && i === upTo - 1 ? RP[k].slice(0, cut) : RP[k];
    for (const l of wrap(v)) { s += `<text class="x25-rv" x="14" y="${y}">${api.esc(l)}</text>`; y += 18; }
    if (cut != null && i === upTo - 1) s += `<rect id="x25-caret" class="x25-caret" x="14" y="${y - 14}" width="9" height="3"/>`;
    y += 14;
  });
  api.q('#x25-rpt').innerHTML = s;
}
function bitsReset(api) { api.qa('.x25-bit').forEach(b => { b.style.opacity = 0; }); api.q('#x25-ec').textContent = ''; api.q('#x25-tx').textContent = ''; }
async function bitStream(api, n, errAt, onErr, onSent) {
  const {x, y} = SW, P3 = sP, path = [P3(x + 3, y + 1.4, .95), P3(x + 6.2, y + 1.4, .95), P3(x + 6.2, y + 3.1, .5), P3(x + 7.6, y + 3.1, .5), P3(x + 7.6, y + 2.6, .5), P3(x + 5.2, y + 2.6, .95), P3(x + 3, y + 2, .95)];
  await Promise.all(Array.from({length: n}, async (_, i) => {
    await zz(api, i * 160);
    const b = api.q('#bt' + (i % 16)); b.textContent = (i * 7919 % 3) ? '1' : '0'; b.setAttribute('class', 'x25-bit'); b.style.opacity = 1; onSent?.(i + 1);
    await go(api, b, path.slice(0, 4), 900);
    if (errAt.has(i)) { b.textContent = b.textContent === '1' ? '0' : '1'; b.setAttribute('class', 'x25-bit bad'); }
    await go(api, b, path.slice(3), 900);
    if (errAt.has(i)) onErr?.();
    b.style.opacity = 0;
  }));
}

/* ---------- cards ---------- */
function verdict() {
  if (dA[0] === 1) return {stop: 0, t: 'เป็น ๆ หาย ๆ', c: 'may', w: 'ทดสอบซ้ำแล้วผ่าน อย่าเพิ่งปิดงานว่าไม่พบปัญหา ให้จดอาการไว้ เพราะอาการที่เป็น ๆ หาย ๆ คือเบาะแส'};
  if (dA[1] === 0 && dA[2] === 0) return {stop: 4, t: 'ชี้ไปที่บอร์ด', c: 'bad', w: 'fail ตามบอร์ดไป และ golden ผ่านบนสถานีเดิม ขั้นต่อไปคือไล่รางไฟด้วยมิเตอร์กับแบบวงจร ถ้ายังไม่เจอก็ส่ง FA'};
  if (dA[1] === 1 && dA[2] === 1) return {stop: 2, t: 'ชี้ไปที่สถานีหรือ fixture เดิม', c: 'bad', w: 'บอร์ดผ่านที่อื่น แต่ golden ตกบนสถานีเดิม ขั้นต่อไปคือสลับสถานีกับ fixture ทีละอย่าง (DOE) เพื่อดูว่า fail ตามอะไร'};
  return {stop: 2, t: 'ผลยังชี้ไม่ชัด', c: 'may', w: 'ผลสองข้อชี้คนละทาง ควรทดสอบซ้ำเพื่อยืนยันทีละอย่าง แล้วปรึกษาพี่ที่หน้างาน'};
}
function cardDebug(api) {
  const v = verdict();
  api.cardA('ไล่ทีละขั้น', 'เลือกผลของแต่ละขั้น แล้วกด PLAY', DQ.map((d, i) => `<div class="x25-row ${i && dA[0] === 1 ? 'off' : ''}"><b>${i + 1}. ${d.q}</b><div class="defs">${d.o.map((o, j) => `<button data-q="${i}${j}" aria-pressed="${dA[i] === j}">${o}</button>`).join('')}</div></div>`).join('') +
    `<p class="defnote">${api.res(v.t, v.c)} ${api.esc(v.w)}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; dA[+b.dataset.q[0]] = +b.dataset.q[1]; cardDebug(api); };
}
function cardBer(api) {
  const bits = PR.gbps * 1e9 * PR.sec, ber = PR.err / bits, need = 3 / PR.target, t = need / (PR.gbps * 1e9);
  api.cardA('คำนวณ BER', 'แก้ตัวเลขได้', `<div class="x25-in"><label>ความเร็ว (Gb/s)<input id="b-g" type="number" min="1" value="${PR.gbps}"></label><label>เวลาที่วิ่ง (วินาที)<input id="b-s" type="number" min="1" value="${PR.sec}"></label><label>บิตที่ผิด<input id="b-e" type="number" min="0" value="${PR.err}"></label></div>
   <div class="x25-res"><div><span>บิตทั้งหมด</span><b>${sci(bits, 2)}</b><small>${PR.gbps} × 10⁹ × ${PR.sec}</small></div><div><span>BER</span><b class="v">${sci(ber)}</b><small>${PR.err.toLocaleString()} ÷ ${sci(bits, 2)}</small></div></div>
   <div class="x25-row"><b>ถ้าอยากพูดว่าผ่านที่ BER</b><div class="defs">${[1e-10, 1e-12, 1e-15].map(v => `<button data-t="${v}" aria-pressed="${v === PR.target}">${sci(v, 0)}</button>`).join('')}</div></div>
   <p class="defnote">ต้องส่งให้ได้ราว 3 ÷ ${sci(PR.target, 0)} = <b>${sci(need, 0)} บิต</b> โดยไม่มีบิตผิดเลย ที่ ${PR.gbps} Gb/s ต้องวิ่งราว <b>${human(t)}</b></p>`);
  api.A.onchange = e => { const k = {'b-g': 'gbps', 'b-s': 'sec', 'b-e': 'err'}[e.target.id]; if (!k) return; PR[k] = Math.max(k === 'err' ? 0 : 1, +e.target.value || 0); cardBer(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { PR.target = +b.dataset.t; cardBer(api); } };
}
function cardPareto(api) {
  const {rows, tot} = parBars(api);
  let cum = 0;
  api.cardA('นับ fail code ทั้งสัปดาห์', 'กด + หรือ − เพื่อแก้จำนวน', `<table class="x25-pt"><thead><tr><th>fail code</th><th>ครั้ง</th><th>สัดส่วน</th><th>สะสม</th></tr></thead><tbody>${rows.map(r => { cum += r[1]; const i = PAR.findIndex(p => p[0] === r[0]); return `<tr><td>${api.esc(r[0])}</td><td><button data-d="${i},-1" aria-label="ลด">−</button><b>${r[1]}</b><button data-d="${i},1" aria-label="เพิ่ม">+</button></td><td>${(r[1] / tot * 100).toFixed(1)}%</td><td>${(cum / tot * 100).toFixed(1)}%</td></tr>`; }).join('')}</tbody></table>
   <p class="defnote">รวม ${tot} ครั้ง แท่งแรก ${rows[0][1]} ÷ ${tot} = <b>${(rows[0][1] / tot * 100).toFixed(1)}%</b> สองแท่งแรกรวมกัน ${(rows[0][1] + rows[1][1])} ÷ ${tot} = <b>${((rows[0][1] + rows[1][1]) / tot * 100).toFixed(1)}%</b> จึงควรเริ่มแก้ที่ ${api.esc(rows[0][0])} ก่อน ไม่ใช่เรื่องที่เราถนัด กลุ่ม อื่น ๆ วางไว้ท้ายเสมอ</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const [i, d] = b.dataset.d.split(',').map(Number); PAR[i][1] = Math.max(0, PAR[i][1] + d); cardPareto(api); };
}
function reportChecks() {
  const all = Object.values(RP).filter(v => typeof v === 'string').join(' '), out = [];
  out.push(/\d/.test(RP.many) ? ['ok', 'How many ใช้ตัวเลขแล้ว'] : ['bad', 'How many ต้องเป็นตัวเลข เช่น 6 of 48 boards']);
  out.push(RP.tried.trim().length > 8 ? ['ok', 'มี What I tried ซึ่งเป็นช่องที่สำคัญที่สุด'] : ['bad', 'What I tried ว่างอยู่ ช่องนี้สำคัญที่สุด']);
  if (/root cause/i.test(all) && !RP.proved) out.push(['bad', 'เขียนว่า root cause ทั้งที่ยังไม่ได้พิสูจน์ ควรใช้ suspected']);
  else if (/suspect/i.test(all)) out.push(['ok', 'ใช้คำว่า suspected กับสิ่งที่ยังสงสัยอยู่']);
  const empty = RF.filter(([k]) => !RP[k].trim()).map(r => r[1]);
  if (empty.length) out.push(['bad', 'ยังว่าง: ' + empty.join(', ')]);
  return out;
}
function cardReport(api) {
  const ch = reportChecks();
  api.cardA('รายงาน fail หกช่อง', 'แก้ข้อความได้', `<div class="x25-rf">${RF.map(([k, n, h]) => `<label><span>${n} <small>${h}</small></span><input data-f="${k}" value="${api.esc(RP[k])}" autocomplete="off"></label>`).join('')}</div>
   <label class="x25-chk"><input type="checkbox" id="r-pr" ${RP.proved ? 'checked' : ''}> แก้แล้ว fail หาย และใส่ของเดิมกลับแล้ว fail กลับมา (พิสูจน์แล้ว)</label>
   <ul class="x25-ck">${ch.map(([c, t]) => `<li class="${c}">${api.esc(t)}</li>`).join('')}</ul>`);
  api.A.oninput = e => { const k = e.target.dataset.f; if (!k) return; RP[k] = e.target.value; reportPanel(api); const ul = api.A.querySelector('.x25-ck'); if (ul) ul.innerHTML = reportChecks().map(([c, t]) => `<li class="${c}">${api.esc(t)}</li>`).join(''); };
  api.A.onchange = e => { if (e.target.id === 'r-pr') { RP.proved = e.target.checked; cardReport(api); } };
}
const CARDS = [cardDebug, cardBer, cardPareto, cardReport];

/* ---------- lab ---------- */
function labCard(api) {
  const bits = LB.gbps * 1e9 * LB.sec;
  api.cardA('ตั้งค่าการวิ่ง PRBS', 'คุณภาพลิงก์เป็นค่าตัวอย่างที่เราไม่รู้ล่วงหน้า', `<div class="x25-row"><b>ลิงก์ที่ทดสอบ</b><div class="defs">${LK.map((l, i) => `<button data-l="${i}" aria-pressed="${i === LB.link}">${l[0]}</button>`).join('')}</div></div>
   <div class="x25-row"><b>ความเร็ว</b><div class="defs">${[25, 100].map(g => `<button data-g="${g}" aria-pressed="${g === LB.gbps}">${g} Gb/s</button>`).join('')}</div></div>
   <div class="x25-row"><b>เวลาที่วิ่ง</b><div class="defs">${[1, 10, 30, 60, 300].map(s => `<button data-s="${s}" aria-pressed="${s === LB.sec}">${human(s)}</button>`).join('')}</div></div>
   <p class="defnote">จะส่งทั้งหมด ${sci(bits, 1)} บิต ถ้าไม่มีบิตผิดเลย จะพูดได้ว่า BER ต่ำกว่าราว 3 ÷ ${sci(bits, 1)} = <b>${sci(3 / bits, 1)}</b></p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-l],[data-g],[data-s]'); if (!b) return; if (b.dataset.l) LB.link = +b.dataset.l; if (b.dataset.g) LB.gbps = +b.dataset.g; if (b.dataset.s) LB.sec = +b.dataset.s; LB.res = null; labCard(api); api.side(labSide(api)); };
}
function labSide(api) {
  let s = `<div class="blk stepc"><h3><i>0</i>วิ่งนานพอหรือยัง</h3><p>เกณฑ์ตัวอย่างของห้องนี้คือ <b>BER 1e-12</b> ลองเลือกลิงก์และเวลา แล้วกด <b>วิ่ง PRBS</b> จากนั้นดูว่าผลที่ได้พอจะพูดว่าผ่านหรือยัง</p></div>`;
  const r = LB.res;
  if (r) {
    const pass = r.err === 0 && r.bits >= 3 / 1e-12, fail = r.err > 0 && r.err / r.bits > 1e-12;
    s += `<div class="blk"><div class="kv"><div>บิตที่ส่ง</div><div>${sci(r.bits, 2)}</div><div>บิตที่ผิด</div><div><b>${r.err.toLocaleString()}</b></div><div>BER ที่วัดได้</div><div>${r.err ? sci(r.err / r.bits) : `ต่ำกว่าราว ${sci(3 / r.bits)}`}</div></div></div>
     <div class="blk"><div class="result">${pass ? '<b class="ok">ผ่านที่ 1e-12</b> ไม่มีบิตผิดเลย และส่งไปมากกว่า 3e12 บิตแล้ว' : fail ? `<b class="bad">ไม่ผ่าน</b> BER ที่วัดได้ ${sci(r.err / r.bits)} สูงกว่า 1e-12` : r.err === 0 ? `<b class="may">ยังพูดไม่ได้</b> ถึงจะไม่มีบิตผิด แต่ส่งไปแค่ ${sci(r.bits, 1)} บิต ซึ่งยังไม่ถึง 3e12 บิต ต้องวิ่งให้นานกว่านี้` : `<b class="may">ยังสรุปไม่ได้</b> มีบิตผิด ${r.err} บิต แต่ BER ยังไม่เกินเกณฑ์ ควรวิ่งต่อให้นานขึ้น`}<br>ค่าจริงของลิงก์นี้ (ตัวอย่าง) คือ ${sci(LK[r.link][1])}</div></div>`;
  }
  return s;
}

/* ---------- scene ---------- */
function flowObj(i) {
  const x = 0, I = IF[i], {box, fy, top, P} = I, f = v => v.toFixed(1);
  let g = `<polygon class="x25-hl" points="${I.pts([[x - .4, -2.6, 0], [x + 3, -2.6, 0], [x + 3, 2.4, 0], [x - .4, 2.4, 0]])}"/>`;
  if (i < 2) { g += box(x, -2.2, 0, 2.4, 1.4, 2.6) + fy(-.8, x + .3, x + 2.1, 1.5, 2.3, 'scr') + box(x, -.6, 0, 2.4, 2.4, .8) + box(x + .2, -.4, .8, 2, 2, .15, 'lt'); }
  if (i === 2) { g += box(x + .1, -.4, 0, 2.2, 2.4, .9) + box(x + .4, -.1, .9, 1.6, 1.8, .2, 'x25-bag'); }
  if (i === 3) { g += box(x - .2, -1.4, 0, 2.8, 3.4, 1.0) + top(1.0, x + .1, x + 1.4, -1.1, .6, 'lt') + box(x + 1.5, -.2, 1, .8, 1.1, .6) + fy(.9, x + 1.6, x + 2.2, 1.2, 1.5, 'scr'); }
  if (i === 4) { g += box(x + .2, -.6, 0, 2, 2.2, .35) + box(x + 1.4, -.4, .35, .5, .5, 2.2) + box(x + .5, -.4, 2.0, 1.4, .6, .5) + box(x + .9, -.3, 1.4, .3, .3, .6, 'dk'); }
  const [lx, ly] = P(x + 1.2, 2.4, 0), [bx, by] = P(x + 1.2, -.2, i < 2 ? 3.4 : 2.6);
  g += `<text class="nm" x="${f(lx)}" y="${f(ly + 18 + (i % 2) * 34)}" text-anchor="middle">${i + 1}. ${FS[i]}</text><text class="sb" x="${f(lx)}" y="${f(ly + 36 + (i % 2) * 34)}" text-anchor="middle">${FN[i]}</text>`;
  g += `<g class="x25-bd" id="fb${i}"><circle cx="${f(bx)}" cy="${f(by)}" r="12"/><text x="${f(bx)}" y="${f(by + 4.5)}" text-anchor="middle"></text></g>`;
  return `<g class="x25-f">${g}</g>`;
}
function switchG() {
  const {x, y} = SW, I = IS, {box, fy, path, P} = I, f = v => v.toFixed(1);
  let g = box(x, y, 0, 8, 3.4, .9, 'x25-sw') + box(x + 2.2, y + .8, .9, 1.6, 1.6, .25, 'x25-asic');
  g += path([[x + 3.8, y + 1.4, .95], [x + 6.2, y + 1.4, .95], [x + 6.2, y + 3.1, .95]], 'x25-tr') + path([[x + 6.6, y + 3.1, .95], [x + 6.6, y + 2.6, .95], [x + 3.8, y + 2.0, .95]], 'x25-tr g');
  g += fy(y + 3.4, x + 5.8, x + 7.2, .2, .7, 'dk') + box(x + 5.9, y + 3.4, .25, 1.2, 1.0, .4, 'x25-lb');
  const [cx, cy] = P(x + 3, y + 1.6, 1.15), [lx, ly] = P(x + 6.5, y + 4.4, .4), [nx, ny] = P(x, y + 3.4, 0);
  g += `<text class="x25-at" x="${f(cx)}" y="${f(cy + 4)}" text-anchor="middle">ชิปสวิตช์</text><text class="x25-pl x25-h" x="${f(lx + 30)}" y="${f(ly + 6)}">loopback</text>`;
  g += `<text class="nm" x="${f(nx - 54)}" y="${f(ny + 72)}" text-anchor="start">PRBS ผ่าน loopback</text><text class="x25-ec" id="x25-tx" x="${f(nx - 54)}" y="${f(ny + 90)}" text-anchor="start"></text><text class="x25-ec bad" id="x25-ec" x="${f(nx - 54)}" y="${f(ny + 108)}" text-anchor="start"></text>`;
  for (let k = 0; k < 16; k++) g += `<text class="x25-bit" id="bt${k}" style="opacity:0" text-anchor="middle">1</text>`;
  return g;
}

/* ---------- what keeps moving, and what each teacher sentence shows ---------- */
const bitPath = () => { const {x, y} = SW, P3 = sP; return [P3(x + 3, y + 1.4, .95), P3(x + 6.2, y + 1.4, .95), P3(x + 6.2, y + 3.1, .5), P3(x + 7.6, y + 3.1, .5), P3(x + 7.6, y + 2.6, .5), P3(x + 5.2, y + 2.6, .95), P3(x + 3, y + 2, .95)]; };
let bI = 0, tI = 0;
const bitShow = api => { if (!D.count) return; api.q('#x25-tx').textContent = `ส่งแล้ว ${D.sent} บิต`; api.q('#x25-ec').textContent = `ผิด ${D.errs} บิต`; };
async function oneBit(api) {
  const path = bitPath(), i = bI++, b = api.q('#bt' + (i % 16));
  b.textContent = (i * 7919 % 3) ? '1' : '0'; b.setAttribute('class', 'x25-bit'); b.style.opacity = 1;
  await go(api, b, path.slice(0, 4), 900);
  const bad = D.err > 0; if (bad) { D.err--; b.textContent = b.textContent === '1' ? '0' : '1'; b.setAttribute('class', 'x25-bit bad'); }
  await go(api, b, path.slice(3), 900);
  D.sent++; if (bad) D.errs++; bitShow(api);
  b.style.opacity = 0;
}
const sortedAt = code => { const r = PAR.slice(0, -1).map(p => p).sort((a, b) => b[1] - a[1]).map(p => p[0]); const i = r.indexOf(code); return i < 0 ? PAR.length - 1 : i; };
async function oneTag(api) {
  const tot = PAR.reduce((a, p) => a + p[1], 0) || 1; let r = Math.random() * tot, code = PAR[0][0];
  for (const p of PAR) { r -= p[1]; if (r <= 0) { code = p[0]; break; } }
  const t = api.q('#tg' + (tI++ % 10)), i = sortedAt(code), [s0x, s0y] = fP(0, 1, -1, 3), [tx, ty] = pP(i * 2.1 + .65, .5, 3.6);
  t.querySelector('text').textContent = code; t.style.opacity = 1;
  await go(api, t, [[s0x, s0y], [tx, ty - 30], [tx, ty]], 1200, false, false);
  t.style.opacity = 0;
}
function ants(api, ph) { const h = api.q('.x25-f.on .x25-hl'); if (h) h.style.strokeDashoffset = (-ph * 48).toFixed(1); }
async function typeField(api, i, ms = 1300) {
  const k = RF[i][0], n = RP[k].length;
  await tw(api, ms, e => reportPanel(api, i + 1, Math.ceil(n * e)), true);
  reportPanel(api, i + 1, n); api.log([i + 1, RF[i][1], api.esc(RP[k])]);
}
const hop = api => { const el = api.q('#x25-brd'), t = el.transform.baseVal.consolidate()?.matrix, x = t ? t.e : 0, y = t ? t.f : 0; return tw(api, 900, e => api.at(el, [x, y - 14 * Math.sin(e * Math.PI)]), true); };
const RES = () => { const v = verdict(); return [[0, dA[0] === 0 ? 'fail ซ้ำ' : 'ผ่าน', dA[0] === 0 ? 'bad' : 'may'], [1, DQ[1].o[dA[1]], dA[1] === 0 ? 'bad' : 'ok'], [2, DQ[2].o[dA[2]], dA[2] === 0 ? 'ok' : 'bad'], [3, 'ไล่รางไฟ ยังไม่เจอ', 'may'], [4, 'ส่ง FA', 'done']].map(r => [...r, r[0] <= v.stop]); };
async function doStage(api, i) {
  const [, t, c, on] = RES()[i];
  fOn(api, i);
  const lbl = api.q('#x25-brd text');
  if (i === 2) { lbl.textContent = 'golden'; api.at('#x25-brd', brdAt(2)); await brdTo(api, 0); }
  else { lbl.textContent = 'SN 0137'; await brdTo(api, i); }
  await hop(api);
  chipF(api, i, on ? `${FS[i]}: ${t}` : `${FS[i]}: ยังไม่ต้องทำ (${verdict().t})`, !on ? 'may' : c === 'bad' ? 'bad' : c === 'may' ? 'may' : '');
  badge(api, i, !on ? '' : c === 'done' ? 'may' : c);
  if (on) api.log([i + 1, api.esc(FS[i]), api.res(t, c)]);
}
const CUE = [
  [ // step 0
    async api => { fOn(api, 0); api.q('#x25-brd text').textContent = 'SN 0137'; chipF(api, 0, 'ผู้ต้องสงสัย: บอร์ด · fixture · สถานี', 'may'); await hop(api); await hop(api); },
    async api => { chipF(api, 0, 'ชี้ผิดตัว = ซ่อมของดี ปัญหาจริงยังอยู่', 'bad'); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { fOn(api, i); await zz(api, 260, true); } fOn(api, 0); },
    async api => { await doStage(api, 0); },
    async api => { await doStage(api, 1); },
    async api => { await doStage(api, 2); },
    async api => { await doStage(api, 3); await zz(api, 700, true); await doStage(api, 4); },
    async api => { const v = verdict(); chipF(api, Math.min(v.stop, 4), 'ง่ายไปยาก · เปลี่ยนทีละอย่าง · จดทุกครั้ง', 'may'); for (let i = 0; i < 5; i++) { fOn(api, i); await zz(api, 380, true); } fOn(api, Math.min(v.stop, 4)); }
  ],
  [ // step 1
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, '400G 800G: ส่งข้อมูลจริง แล้วนับบิตที่ผิด'); await pulse(api, '.x25-asic', 3); },
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'PRBS: ชุด 0 กับ 1 ที่สองฝั่งรู้ล่วงหน้า'); await pulse(api, '.x25-bit', 3); },
    async api => { const [cx, cy] = sP(6, 4, 1.4); api.chip(cx - 60, cy + 40, 'ชิป → ลายวงจร → loopback → กลับมาให้ชิปนับ'); await pulse(api, '.x25-lb', 4); },
    async api => { D.err = 2; const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'ตัวเลขสีแดง = บิตที่ผิด ตัวนับเพิ่ม', 'bad'); await pulse(api, '#x25-ec', 4); },
    async api => {
      const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'BER = 1,200 ÷ 6e12 = 2e-10');
      api.cardB('ตัวนับที่ปลายทาง', 'ตัวอย่างในหน้า', `<div class="kv" style="padding:4px 16px 12px"><div>ความเร็ว</div><div>100 Gb/s</div><div>เวลา</div><div>60 วินาที</div><div>บิตทั้งหมด</div><div>6e12</div><div>บิตที่ผิด</div><div>1,200</div><div>BER</div><div><b>2e-10</b></div></div>`);
      D.count = false; await tw(api, 2200, e => { api.q('#x25-tx').textContent = `ส่งแล้ว ${(6 * e).toFixed(2)}e12 บิต`; api.q('#x25-ec').textContent = `ผิด ${Math.round(1200 * e)} บิต`; }, true);
    },
    async api => { D.err = 0; D.count = true; D.errs = 0; D.sent = 0; const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'ไม่มีบิตผิด ยังไม่ใช่ผ่าน ต้องส่งให้ถึง 3 ÷ BER บิต', 'may'); await pulse(api, '#x25-tx', 4); },
    async api => {
      D.count = false; const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'BER 1e-12: 3e12 บิต = 100 Gb/s ราว 30 วินาที');
      await tw(api, 3000, e => { api.q('#x25-tx').textContent = `${Math.round(30 * e)} วินาที ส่งแล้ว ${(3 * e).toFixed(2)}e12 บิต`; api.q('#x25-ec').textContent = 'ผิด 0 บิต'; }, true);
    },
    async api => { D.count = true; const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'ศูนย์ error มีความหมายเมื่อวิ่งนานพอ', 'may'); await pulse(api, '#x25-tx, #x25-ec', 4); }
  ],
  [ // step 2
    async api => { fOn(api, 0); chipF(api, 0, 'fail หลายแบบ แก้พร้อมกันไม่ได้', 'may'); parBars(api, 0); await zz(api, 400, true); },
    async api => { const [bx, by] = pP(1, 0, 4.6); api.chip(bx, by, 'นับแต่ละ fail code แล้วเรียงมากไปน้อย'); for (let u = 1; u <= PAR.length; u++) { parBars(api, u); await zz(api, 450, true); } },
    async api => { parBars(api); D.rate = 3; fOn(api, 0); chipF(api, 0, 'ป้าย fail ตกลงแท่งของ code ตัวเอง'); await zz(api, 2500, true); D.rate = 1; },
    async api => { parBars(api); const [bx, by] = pP(1, 0, 4.6); api.chip(bx, by, 'I2C_0x4C 40 ÷ 80 = 50%', 'may'); await pulse(api, '.x25-b1', 4); },
    async api => { parBars(api); const [bx, by] = pP(3, 0, 4.9); api.chip(bx, by, 'เส้นสะสม: สองแท่งแรก 56 ÷ 80 = 70%', 'may'); await pulse(api, '.x25-cum, .x25-cd, .x25-cv', 4); },
    async api => { parBars(api); const [bx, by] = pP(3, 0, 4.9); api.chip(bx, by, 'แก้สองเรื่องแรก fail หายไปเกือบสามในสี่', 'may'); await pulse(api, '.x25-b1, .x25-cd', 4); },
    async api => { parBars(api); const [bx, by] = pP(1, 0, 4.6); api.chip(bx, by, 'เริ่มที่แท่งแรก ไม่ใช่เรื่องที่ถนัด'); await pulse(api, '.x25-b1', 5); }
  ],
  [ // step 3
    async api => { api.pan(RPX); reportPanel(api, 0); api.chip(RPX + 10, RPY + 60, 'เล่าให้ทีมรู้ เป็นภาษาอังกฤษ'); await pulse(api, '.x25-paper', 3); },
    async api => { api.chip(RPX + 10, RPY + 400, 'หกช่อง เติมทีละช่อง ของที่เป็นหลักฐานจะสว่าง'); fOn(api, 0); await typeField(api, 0, 1600); },
    async api => { for (const i of [0, 1, 2]) { fOn(api, 0); chipF(api, 0, ['What: fail code ตาม log', 'Where: ไลน์ สถานี fixture', 'When: วันและช่วงเวลา'][i]); await typeField(api, i, 900); } },
    async api => { reportPanel(api, 3); fOn(api, 0); chipF(api, 0, 'How many: ใช้ตัวเลข 6 จาก 48'); await typeField(api, 3); },
    async api => { reportPanel(api, 4); fOn(api, 1); chipF(api, 1, 'What I tried: สำคัญที่สุด'); await typeField(api, 4, 1600); },
    async api => { reportPanel(api, 5); fOn(api, 4); chipF(api, 4, 'Next: ขอให้ใครทำอะไร ใช้ suspected'); await typeField(api, 5, 1600); },
    async api => { reportPanel(api, 6); fOn(api, -1); api.chip(RPX + 10, RPY + 400, 'ยังไม่พิสูจน์ ห้ามเขียน root cause', 'bad'); await pulse(api, '.x25-rv:last-of-type', 5); }
  ],
  [ // lab
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'วิ่ง PRBS เอง ไม่รู้ล่วงหน้าว่าลิงก์ดีแค่ไหน'); for (let r = 0; r < 6; r++) { quiet(oneBit(api)); await zz(api, 200, true); } },
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'ลิงก์ดี 1 วินาที: ไม่มีบิตผิด แต่ยังพูดไม่ได้ว่าผ่าน', 'may'); for (let r = 0; r < 6; r++) { quiet(oneBit(api)); await zz(api, 200, true); } },
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'วิ่ง 30 วินาทีขึ้นไป แล้วดูผลอีกครั้ง'); D.count = false; await tw(api, 2400, e => { api.q('#x25-tx').textContent = `${Math.round(30 * e)} วินาที`; }, true); D.count = true; },
    async api => { const [cx, cy] = sP(3, 0, 2.4); api.chip(cx, cy, 'หัวต่อไม่แน่น: บิตผิดจำนวนมาก', 'bad'); D.err = 4; for (let r = 0; r < 6; r++) { quiet(oneBit(api)); await zz(api, 200, true); } }
  ]
];

const STEPS = [
  {t: 'ไล่ทีละขั้น จากง่ายไปยาก',
    p: 'บอร์ดที่ fail มีผู้ต้องสงสัยสามตัว คือ **บอร์ด fixture และสถานี** ให้ไล่จากขั้นที่ง่ายไปยาก เปลี่ยนทีละอย่าง และจดทุกครั้ง จะเรียกว่าเจอ `root cause` ได้ก็ต่อเมื่อแก้แล้ว fail หาย และใส่ของเดิมกลับแล้ว fail กลับมา',
    kv: [['fixture', 'อาจมีเข็มสึก เข็มค้าง หรือสายหลวม'], ['สถานี', 'อาจเสียที่เครื่องวัด แหล่งจ่าย PC หรือโปรแกรม'], ['ห้าขั้น', 'fail ซ้ำได้ไหม ย้ายบอร์ดไปอีกสถานี ลอง golden บนสถานีเดิม ไล่รางไฟกับแบบวงจร แล้วส่ง FA'], ['ชื่อบนบอร์ด', '`R` ตัวต้านทาน `C` ตัวเก็บประจุ `L` ตัวเหนี่ยวนำ `U` ชิป `J` ขั้วต่อ `TP` จุดทดสอบ']],
    mis: ['ถ้า **สลับสองอย่างพร้อมกัน** แล้ว fail หาย เราจะไม่รู้ว่าอะไรทำให้หาย', 'ทดสอบซ้ำแล้วผ่าน ก็ปิดงานว่า "ไม่พบปัญหา" ทั้งที่อาการเป็น ๆ หาย ๆ คือเบาะแส'],
    q: {q: 'บอร์ดย้ายไปอีกสถานีแล้วยัง fail และ golden ผ่านบนสถานีเดิม ควรสงสัยอะไร', o: ['สถานีเดิม', 'บอร์ดแผ่นนั้น', 'golden'], a: 1, w: 'fail ตามบอร์ดไป ขณะที่สถานีเดิมวัด golden ผ่าน ปัญหาจึงอยู่ที่บอร์ด'},
    say: ['เวลาบอร์ด fail หนึ่งแผ่น มีผู้ต้องสงสัยสามตัว คือ ตัวบอร์ดเอง fixture ที่จับบอร์ด และสถานีทดสอบ',
      'งานของเราคือหาให้ได้ว่าตัวไหนเสียจริง เพราะถ้าชี้ผิดตัว เราจะซ่อมของดี แล้วปัญหาจริงก็ยังอยู่ที่เดิม',
      'ดูที่บอร์ดสีเหลืองในภาพ ขั้นแรกมันถูกทดสอบซ้ำบนสถานีเดิม FCT-02 เพื่อดูว่า fail ซ้ำได้จริงหรือเปล่า',
      'ถ้า fail ซ้ำ ขั้นที่สองคือย้ายบอร์ดไปที่ FCT-01 ถ้ายัง fail อยู่ แปลว่าปัญหาตามบอร์ดไป',
      'ขั้นที่สามเอา golden ซึ่งเป็นบอร์ดที่รู้แน่ว่าดี มาลองบนสถานีเดิม ถ้า golden ผ่าน แปลว่าสถานียังดีอยู่',
      'พอรู้ว่าปัญหาอยู่ที่บอร์ด ขั้นที่สี่คือใช้มิเตอร์ไล่รางไฟเทียบกับแบบวงจร ถ้ายังไม่เจอ ขั้นสุดท้ายคือส่งให้ทีม FA ดูลึกกว่านี้',
      'สิ่งที่ต้องจำคือไล่จากง่ายไปยาก เปลี่ยนทีละอย่าง และจดทุกครั้งว่าทำอะไรไปแล้วได้ผลอะไร'],
    photos: [{f: 'dmm.jpg', t: 'มิเตอร์ที่ใช้ไล่รางไฟในขั้นที่สี่: หมุนปุ่มกลางไปที่ V แล้วเสียบสายที่ช่อง COM กับช่อง V ด้านล่างขวา'}]},
  {t: 'PRBS และ BER',
    p: '`PRBS` คือชุดเลข 0 กับ 1 ที่ทั้งต้นทางและปลายทางรู้ล่วงหน้า ปลายทางจึงนับได้ว่ามีบิตผิดกี่บิต `BER` คือจำนวนบิตที่ผิดหารด้วยจำนวนบิตทั้งหมด ถ้าไม่มีบิตผิดเลย ต้องส่งให้ได้ราว **3 ÷ BER บิต** ก่อน ถึงจะพูดได้ว่าผ่าน',
    kv: [['ตัวอย่างในหน้า', 'ที่ 100 Gb/s วิ่ง 60 วินาที ผิด 1,200 บิต ได้ BER เท่ากับ `2e-10`'], ['eye diagram', 'ตาที่สูงแปลว่าเหลือ margin ด้านแรงดัน ตาที่กว้างแปลว่าเหลือ margin ด้านเวลา สัญญาณ `PAM4` มีสี่ระดับจึงเห็นสามตา'], ['FEC', '`pre-FEC BER` บอก margin ส่วน `uncorrectable` ต้องเป็น 0 ตามเกณฑ์สินค้า ค่า 2.4e-4 เป็นแค่ค่าอ้างอิง **ห้ามตั้งเกณฑ์เอง**'], ['burn-in', 'อบร้อนพร้อมให้เครื่องทำงานจริง ชิปกับแผ่นวงจรร้อนแล้วยืดไม่เท่ากัน ลูกบัดกรีที่ร้าวจึงออกอาการ ส่วนกี่ชั่วโมงกี่องศาให้ถามพี่ที่หน้างาน']],
    mis: ['burn-in ตกตอนร้อน แล้ว **พักให้เย็นจนรันซ้ำผ่าน** ก็ปิดงาน ทั้งที่จุดอ่อนยังอยู่'],
    q: {q: 'ที่ 100 Gb/s วิ่ง 10 วินาทีโดยไม่มีบิตผิดเลย พูดได้ไหมว่าผ่านที่ BER 1e-12', o: ['ได้ เพราะไม่มีบิตผิด', 'ยังไม่ได้ เพราะส่งไปแค่ 1e12 บิต ยังไม่ถึง 3e12 บิต', 'ได้ ถ้าวิ่งซ้ำอีกรอบ'], a: 1, w: 'ต้องส่งให้ได้ราว 3 ÷ 1e-12 = 3e12 บิต ซึ่งที่ 100 Gb/s ต้องใช้เวลาราว 30 วินาที'},
    say: ['สัญญาณ 400G และ 800G เร็วมาก เราจึงใช้วิธีส่งข้อมูลจริงแล้วนับว่ามีบิตที่ผิดกี่บิต',
      'ชุดข้อมูลที่ใช้เรียกว่า PRBS เป็นชุดเลขศูนย์กับหนึ่งที่ทั้งสองฝั่งรู้ล่วงหน้า ปลายทางจึงรู้ว่าบิตไหนผิด',
      'ดูที่ตัวเลขที่วิ่งออกจากชิปสวิตช์ มันวิ่งไปตามลายวงจรบนบอร์ด เข้าไปในตัว loopback ที่เสียบแทนโมดูลแสง แล้ววิ่งกลับมาให้ชิปนับ',
      'ตัวเลขที่กลายเป็นสีแดงคือบิตที่ผิดระหว่างทาง และตัวนับใต้ภาพจะเพิ่มขึ้นทุกครั้งที่เจอ',
      'ค่า BER คือจำนวนบิตที่ผิดหารด้วยจำนวนบิตทั้งหมด เช่นที่ร้อยกิกะบิตต่อวินาที วิ่งหกสิบวินาที แล้วผิดหนึ่งพันสองร้อยบิต จะได้ BER สองคูณสิบยกกำลังลบสิบ',
      'ถ้าไม่เจอบิตผิดเลย ก็ยังพูดไม่ได้ทันทีว่าผ่าน เพราะต้องส่งให้ได้ประมาณสามหารด้วย BER ที่ต้องการก่อน',
      'ถ้าต้องการ BER สิบยกกำลังลบสิบสอง ที่ร้อยกิกะบิตต่อวินาทีต้องวิ่งประมาณสามสิบวินาทีโดยไม่มีบิตผิดเลย',
      'จำไว้ว่าศูนย์ error จะมีความหมายก็ต่อเมื่อวิ่งนานพอ'],
    photos: [{f: 'switch_asic.jpg', t: 'ชิปสีดำสี่เหลี่ยมบนบอร์ดสีเขียวคือชิปของสวิตช์ ขาของมันซ่อนอยู่ข้างใต้ และลายทองแดงบนบอร์ดคือทางที่บิตวิ่ง'},
      {f: 'scr_eye_diagram.jpg', t: 'eye diagram: ดูช่องว่างสีดำตรงกลางระหว่างแถบแดงบนกับล่าง ตายิ่งเปิดกว้างและสูง ยิ่งเหลือ margin'}]},
  {t: 'Pareto แก้อะไรก่อน',
    p: '`Pareto` คือการนับ `fail code` ทั้งสัปดาห์ แล้วเรียงจากมากไปน้อย โดยวางกลุ่ม อื่น ๆ ไว้ท้าย แท่งแรก ๆ มักเป็นส่วนใหญ่ของ fail ทั้งหมด จึงควร **เริ่มแก้ที่แท่งแรก** ไม่ใช่เรื่องที่เราถนัด',
    kv: [['ตัวอย่างในหน้า', 'fail รวม 80 ครั้ง เป็น I2C_0x4C 40 ครั้ง'], ['แท่งแรก', '40 ÷ 80 = 50%'], ['สองแท่งแรก', '56 ÷ 80 = 70%'], ['เส้นสะสม', 'บอกว่าถ้าแก้ถึงแท่งนั้นแล้ว จะลด fail ได้กี่ % ของทั้งหมด']],
    mis: ['เลือกแก้เรื่องที่ตัวเองถนัดก่อน ทั้งที่ **แท่งแรกคือ fail ส่วนใหญ่**'],
    q: {q: 'fail 80 ครั้ง แท่งแรก 40 ครั้ง แท่งที่สอง 16 ครั้ง สองแท่งแรกรวมกันคิดเป็นกี่ %', o: ['50%', '70%', '56%'], a: 1, w: '(40 + 16) ÷ 80 = 56 ÷ 80 = 70%'},
    say: ['ทุกสัปดาห์ ไลน์จะมี fail หลายแบบ และเราไม่มีเวลาแก้ทุกเรื่องพร้อมกัน',
      'Pareto คือวิธีเลือกว่าจะแก้อะไรก่อน โดยนับ fail code แต่ละแบบ แล้วเรียงจากมากไปน้อย',
      'ดูที่ป้าย fail ที่ลอยออกจากสถานีทดสอบ แต่ละใบจะตกลงไปในแท่งของ fail code ตัวเอง แท่งจึงสูงขึ้นเรื่อย ๆ',
      'ในตัวอย่างนี้ fail รวมแปดสิบครั้ง เป็น I2C ศูนย์เอ็กซ์สี่ซี ถึงสี่สิบครั้ง หรือครึ่งหนึ่งของทั้งหมด',
      'เส้นสีส้มที่อยู่ด้านบนคือเปอร์เซ็นต์สะสม สองแท่งแรกรวมกันได้เจ็ดสิบเปอร์เซ็นต์',
      'แปลว่าถ้าเราแก้สองเรื่องแรกได้ fail ของทั้งไลน์จะหายไปเกือบสามในสี่',
      'สิ่งที่ต้องจำคือเริ่มที่แท่งแรก ไม่ใช่เริ่มที่เรื่องที่เราถนัด']},
  {t: 'รายงาน fail ภาษาอังกฤษ',
    p: 'รายงาน fail ที่ดีมีหกช่อง คือ What, Where, When, How many, What I tried และ Next ช่อง How many ต้อง **ใช้ตัวเลข** ช่อง What I tried สำคัญที่สุด และถ้ายังไม่ได้พิสูจน์ ให้เขียนว่า `suspected` ไม่ใช่ `root cause`',
    kv: [['What', 'fail code ตามที่อยู่ใน log'], ['Where', 'ไลน์ สถานี และ fixture'], ['When', 'วันที่และช่วงเวลา'], ['What I tried', 'ลองทำอะไรไปแล้ว และได้ผลอะไร เป็นช่องที่สำคัญที่สุด']],
    mis: ['เขียนว่า `root cause` ทั้งที่ยังแค่สงสัย คนอ่านจะ **หยุดหาสาเหตุ** จึงควรใช้ `suspected` จนกว่าจะพิสูจน์ได้'],
    q: {q: 'สลับ fixture แล้ว fail ตาม fixture #2 แต่ยังไม่ได้แก้เข็ม ควรเขียนช่อง Next ว่าอย่างไร', o: ['Root cause: fixture #2 SCL pin.', 'Fixture #2 SCL pin suspected stuck.', 'Some boards failed.'], a: 1, w: 'ยังไม่ได้พิสูจน์ด้วยการแก้แล้วหายและใส่กลับแล้วเป็นอีก จึงต้องใช้คำว่า suspected'},
    say: ['หลังหาสาเหตุเสร็จ เราต้องเล่าให้ทีมรู้ และทีมส่วนใหญ่อ่านเป็นภาษาอังกฤษ',
      'รายงานที่ดีมีหกช่อง ดูที่กระดาษทางขวา แต่ละบรรทัดจะเติมขึ้นมาทีละช่อง และของในภาพที่เป็นหลักฐานของช่องนั้นจะสว่างขึ้น',
      'ช่อง What บอก fail code ตามที่อยู่ใน log ช่อง Where บอกไลน์ สถานี และ fixture ส่วนช่อง When บอกวันที่และช่วงเวลา',
      'ช่อง How many ต้องเป็นตัวเลข เช่น หกจากสี่สิบแปดบอร์ด เพราะคำว่าหลายบอร์ดไม่ได้บอกอะไรเลย',
      'ช่อง What I tried สำคัญที่สุด เพราะบอกว่าเราลองอะไรไปแล้ว เช่น สลับ fixture แล้ว fail ตาม fixture หมายเลขสองไป',
      'ช่อง Next บอกว่าขอให้ใครทำอะไรต่อ และถ้ายังไม่ได้พิสูจน์ ให้ใช้คำว่า suspected',
      'ถ้าเราเขียนว่า root cause ทั้งที่ยังแค่สงสัย คนอ่านจะหยุดหาสาเหตุ แล้วปัญหาจริงอาจหลุดไปได้']}
];

TDX.add({
  id: 'b1-25',
  title: 'หาสาเหตุบอร์ดเสีย และรายงาน fail',
  sub: 'งานประจำวันของ TD คือ **แยกให้ได้ว่าเสียที่บอร์ด fixture หรือสถานี** แล้วเล่าให้ทีมเข้าใจด้วยตัวเลข',
  cap: 'ชื่อสถานี จำนวน fail และค่า BER ในภาพเป็นตัวอย่าง',
  alt: 'ห้าจุดของการไล่หาสาเหตุ สวิตช์ที่วิ่ง PRBS ผ่าน loopback แท่ง Pareto และกระดาษรายงาน',
  view: [1040, 520],
  css: `
#scene .x25-hl{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x25-f.on .x25-hl{opacity:1}
#scene .x25-f.on .ft,#scene .x25-f.on .fl,#scene .x25-f.on .fr{stroke:var(--y);stroke-width:2}
#scene .x25-bd{opacity:0;transition:opacity .25s}
#scene .x25-bd circle{stroke:var(--pan);stroke-width:2}#scene .x25-bd text{font:700 13px var(--mono);fill:#fff}
#scene .x25-bd.ok,#scene .x25-bd.bad,#scene .x25-bd.may{opacity:1}
#scene .x25-bd.ok circle{fill:var(--g)}#scene .x25-bd.bad circle{fill:var(--r)}#scene .x25-bd.may circle{fill:var(--y)}
#scene .x25-bag{fill:var(--y)!important}
#scene .x25-sw{stroke:#0d3019!important;stroke-width:1}
#scene .x25-sw.ft{fill:#1f6b3a!important}#scene .x25-sw.fl{fill:#17532d!important}#scene .x25-sw.fr{fill:#124424!important}
#scene .x25-asic{stroke:#000!important}
#scene .x25-asic.ft{fill:#2a2b2e!important}#scene .x25-asic.fl{fill:#18191b!important}#scene .x25-asic.fr{fill:#101112!important}
#scene .x25-at{font:600 12px var(--sans);fill:#f2f2f2}
#scene .x25-tr{fill:none;stroke:#d9a92e;stroke-width:2.6}#scene .x25-tr.g{stroke:#e8c66a}
#scene .x25-lb{stroke:#6b7078!important}
#scene .x25-lb.ft,#scene .x25-lb.fl{fill:#cfd2d7!important}#scene .x25-lb.fr{fill:#a9adb4!important}
#scene .x25-bit{font:700 14px var(--mono);fill:#fff;stroke:#0d3019;stroke-width:3;paint-order:stroke}#scene .x25-bit.bad{fill:#ff5a5a;font-size:17px}
#scene .x25-ec{font:600 13px var(--mono);fill:var(--ink)}#scene .x25-ec.bad{fill:var(--r)}
#scene .x25-pl{font:500 11.5px var(--mono);fill:var(--ink2)}
#scene .x25-pv{font:600 13px var(--mono);fill:var(--ink)}#scene .x25-h{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x25-b1{fill:var(--blue)!important;opacity:.85}#scene .x25-bb{fill:var(--bsoft)!important}#scene .x25-bo{fill:var(--line2)!important}
#scene .x25-cum{fill:none;stroke:var(--y);stroke-width:2.4}#scene .x25-cd{fill:var(--y)}
#scene .x25-cv{font:600 12px var(--mono);fill:var(--yink)}
#scene .x25-tag rect{fill:var(--rsoft);stroke:var(--r)}#scene .x25-tag text{font:600 11px var(--mono);fill:var(--r)}
#scene #x25-brd rect{fill:var(--y);stroke:#8a6200}#scene #x25-brd text{font:600 12px var(--mono);fill:#3a2900}
#scene .x25-caret{fill:var(--blue)}
#scene .x25-paper{fill:var(--pan);stroke:var(--line);stroke-width:1.4}
#scene .x25-rh{font:600 14px var(--sans);fill:var(--ink)}
#scene .x25-rk{font:600 12.5px var(--mono);fill:var(--blue)}#scene .x25-rv{font:500 12.5px var(--mono);fill:var(--ink)}
.x25-row{padding:10px 16px 0}.x25-row>b{font:500 13.5px var(--sans);color:var(--ink2)}.x25-row .defs{padding:6px 0 4px}.x25-row.off{opacity:.4}
.x25-in,.x25-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:12px 16px 4px}
.x25-in label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x25-in input,.x25-rf input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x25-res div{border:1px solid var(--line2);padding:8px 10px;display:flex;flex-direction:column}
.x25-res span{font:500 12.5px var(--mono);color:var(--ink2)}.x25-res b{font:700 22px var(--mono)}.x25-res b.v{color:var(--blue)}.x25-res small{font:400 12.5px var(--mono);color:var(--ink2)}
.x25-pt{border-collapse:collapse;margin:10px 16px;width:calc(100% - 32px);font:500 13.5px var(--mono)}
.x25-pt th{font:500 12.5px var(--mono);color:var(--ink2);text-align:left;padding:6px}.x25-pt td{padding:4px 6px;border-bottom:1px solid var(--line2)}
.x25-pt button{width:30px;height:30px;border:1px solid var(--line);background:var(--pan);font:600 15px var(--mono)}
.x25-pt td b{display:inline-block;min-width:34px;text-align:center}
.x25-rf{display:grid;gap:8px;padding:12px 16px 4px}
.x25-rf label{display:flex;flex-direction:column;gap:4px}.x25-rf span{font:600 13px var(--mono);color:var(--blue)}.x25-rf small{font:400 12.5px var(--sans);color:var(--ink2)}
.x25-chk{display:flex;gap:8px;align-items:center;padding:8px 16px;font-size:14px}
.x25-ck{margin:0 16px 14px;padding-left:20px;font-size:14px}.x25-ck .ok{color:var(--g)}.x25-ck .bad{color:var(--r)}
`,
  steps: STEPS,
  draw(api) {
    I = api.iso(20, 300, 128);
    IF = [0, 1, 2, 3, 4].map(i => api.iso(20, 96 + i * 112, 96)); IS = api.iso(22, 150, 292); IP = api.iso(22, 386, 286);
    const {P} = I, f = v => v.toFixed(1);
    let s = IS.grid(-3, 10, -2, 6) + IP.grid(-2, 11, -2, 4);
    s += [0, 1, 2, 3, 4].map(flowObj).join('');
    s += switchG();
    s += `<g id="x25-par"></g>`;
    const [sx, sy] = IP.P(5.4, 1.1, 0);
    s += `<text class="nm" x="${f(sx)}" y="442" text-anchor="middle">Pareto ของ fail code ทั้งสัปดาห์</text>`;
    s += `<g id="x25-tags">${Array.from({length: 10}, (_, k) => `<g class="x25-tag" id="tg${k}" style="opacity:0"><rect x="-34" y="-11" width="68" height="18" rx="3"/><text x="0" y="2.5" text-anchor="middle"></text></g>`).join('')}</g>`;
    s += `<g id="x25-brd"><rect x="-34" y="-36" width="68" height="22" rx="4"/><text x="0" y="-20.5" text-anchor="middle">SN 0137</text></g>`;
    s += `<g transform="translate(${RPX},${RPY})"><rect class="x25-paper" x="0" y="0" width="${RPW}" height="468"/><text class="x25-rh" x="14" y="28">Fail report</text><g id="x25-rpt"></g></g>`;
    return s;
  },
  before(api, k) {
    G.ep++; G.cu++; Object.assign(D, {err: 0, sent: 0, errs: 0, count: true, rate: 1});
    api.q('#x25-brd text').textContent = 'SN 0137';
    api.chip(null); fOn(api, -1); [0, 1, 2, 3, 4].forEach(i => badge(api, i, ''));
    api.at('#x25-brd', brdAt(0)); bitsReset(api); api.qa('.x25-tag').forEach(t => { t.style.opacity = 0; });
    parBars(api, k >= 2 ? null : 0); reportPanel(api, k === 3 ? 0 : null);
    api.cardB('บันทึก', 'ตัวอย่าง', api.logTable(['#', 'ขั้น', 'ผล'], 'กด PLAY'));
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  // play keeps the step's own motion running while the teacher talks: the active stop's frame marches (step 1),
  // bits loop through the switch (step 2), fail tags fall into the Pareto (step 3), the report caret blinks (step 4).
  async play(api, k) {
    if (k === 1) { api.pan(sP(4, 0)[0]); api.cardB('ตัวนับที่ปลายทาง', 'ภาพแบบง่าย ตัวเลขจริงมากกว่านี้มาก', '<p class="defnote" style="margin-top:14px">กำลังนับ…</p>'); }
    if (k === 2) parBars(api);
    let n = 0;
    for (;;) {
      if (k === 1) quiet(oneBit(api));
      if (k === 2) for (let r = 0; r < D.rate; r++) quiet(oneTag(api));
      const ms = k === 1 ? 170 : k === 2 ? 420 : 900;
      await api.tween(ms, e => {
        ants(api, n + e);
        if (k === 3) { const c = api.q('#x25-caret'); if (c) c.style.opacity = e < .5 ? 1 : 0; }
      });
      n++;
      if (!talking() && n > 4) break;
    }
    await api.sleep(900);
  },
  cue(api, k, i) {
    const act = CUE[k === 'lab' ? 4 : k]?.[i]; if (act) fire(api, () => act(api));
  },
  lab: {
    name: 'วิ่ง PRBS เอง', run: 'วิ่ง PRBS',
    say: ['ห้องนี้ให้ลองวิ่ง PRBS เอง โดยที่เราไม่รู้ล่วงหน้าว่าลิงก์ดีแค่ไหน',
      'ลองเลือกลิงก์ดี แล้ววิ่งแค่หนึ่งวินาที จะเห็นว่าไม่มีบิตผิดเลย แต่ยังพูดไม่ได้ว่าผ่าน',
      'จากนั้นลองวิ่งสามสิบวินาทีขึ้นไป แล้วดูว่าผลเปลี่ยนเป็นผ่านหรือยัง',
      'สุดท้ายลองลิงก์ที่หัวต่อไม่แน่น จะเห็นบิตผิดจำนวนมาก และค่า BER ที่คำนวณได้สูงกว่าเกณฑ์'],
    photos: [{f: 'qsfp28_sr4.jpg', t: 'โมดูลแสง QSFP28 ตัวเงินที่มีห่วงดึงสีส้ม loopback เสียบลงช่องเดียวกันนี้แทนโมดูลแสง ปลายด้านขวาคือด้านที่เสียบเข้าไปในสวิตช์'}],
    enter(api) {
      api.A.onclick = api.A.oninput = api.A.onchange = null;
      G.ep++; G.cu++; Object.assign(D, {err: 0, sent: 0, errs: 0, count: true, rate: 1});
      api.chip(null); fOn(api, -1); bitsReset(api); parBars(api); reportPanel(api);
      api.pan(sP(4, 0)[0]);
      LB.res = null; labCard(api); api.side(labSide(api));
      api.cardB('ตัวนับที่ปลายทาง', '', '<p class="defnote" style="margin-top:14px">กด วิ่ง PRBS</p>');
    },
    async go(api) {
      const bits = LB.gbps * 1e9 * LB.sec, err = poisson(bits * LK[LB.link][1]);
      G.ep++; G.cu++; D.count = false; bitsReset(api); LB.res = null; api.side(labSide(api));
      const shown = Math.min(err, 4), errAt = new Set(Array.from({length: shown}, (_, i) => 4 + i * 6));
      let e = 0;
      api.q('#x25-tx').textContent = `กำลังส่ง ${sci(bits, 1)} บิต`;
      await bitStream(api, 28, errAt, () => { e++; api.q('#x25-ec').textContent = `ผิด ${Math.round(err * e / shown).toLocaleString()} บิต`; });
      api.q('#x25-ec').textContent = `ผิด ${err.toLocaleString()} บิต`;
      LB.res = {bits, err, link: LB.link};
      api.cardB('ตัวนับที่ปลายทาง', 'ผลสุ่มตามคุณภาพลิงก์', `<div class="kv" style="padding:4px 16px 12px"><div>บิตที่ส่ง</div><div>${sci(bits, 2)}</div><div>บิตที่ผิด</div><div>${err.toLocaleString()}</div><div>BER</div><div><b>${err ? sci(err / bits) : 'ไม่มีบิตผิด'}</b></div></div>`);
      api.side(labSide(api));
    }
  }
});
}
