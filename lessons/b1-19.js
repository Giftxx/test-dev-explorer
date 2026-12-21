/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 19 Test Dev อยู่ตรงไหนในงานบอร์ดใหม่
   Facts: TestBench/handbook/summary/p19_tdflow.py
   Real logic: job-ad duty -> phase mapping, release gate (golden + GR&R + correlation),
   ECO impact (test pad -> fixture, part -> limits, firmware -> program) and what happens if nobody checks. */
{
let I;
const P3 = a => a.map(p => I.P(...p));
const ST = [
  {n: 'DFT review', sub: 'ดูแบบก่อนสร้าง', q: 'มี test pad พอไหม', x: 1.5, row: 0,
    what: 'TD ดูแบบวงจรตั้งแต่ก่อนสร้างบอร์ด ว่ามีจุดให้เข็มแตะ (`test pad`) พอสำหรับการทดสอบไหม',
    out: 'ความเห็นเรื่อง testability และ test coverage ให้ทีมออกแบบ', src: 'ประกาศงาน'},
  {n: 'strategy', sub: 'วางแผนทดสอบ', q: 'สถานีไหน จับอะไร', x: 6.5, row: 0,
    what: 'TD วางแผนว่าจะใช้สถานีไหน และแต่ละสถานีต้องจับของเสียแบบไหน โดยเริ่มจากสเปกของสินค้า',
    out: 'test strategy, `test plan` และข้อเสนอพร้อม BOM กับชั่วโมงงาน', src: 'ประกาศงาน'},
  {n: 'สร้าง', sub: 'fixture และโปรแกรม', q: 'ฮาร์ดแวร์ + ซอฟต์แวร์', x: 11.5, row: 0,
    what: 'TD สร้างทั้งฮาร์ดแวร์ (fixture) และซอฟต์แวร์ (โปรแกรมทดสอบ) แล้วเลือกเครื่องวัดจาก datasheet',
    out: 'fixture โปรแกรมทดสอบ และรายการเครื่องวัด', src: 'ประกาศงาน'},
  {n: 'debug', sub: 'บอร์ดชุดแรก', q: 'fail เพราะอะไร', x: 16.5, row: 0,
    what: 'บอร์ดชุดแรกมาถึง TD ต้องหาว่าแต่ละ fail มาจากบอร์ด fixture หรือโปรแกรม โดยใช้ design of experiments และวิธีวิเคราะห์ fail',
    out: 'สาเหตุของ fail และสถานีที่แก้แล้ว', src: 'ประกาศงาน'},
  {n: 'validation', sub: 'พิสูจน์ว่าเชื่อได้', q: 'golden unit + GR&R', x: 16.5, row: 1,
    what: 'ก่อนส่งให้ไลน์ TD ต้องพิสูจน์ด้วยสถิติว่าสถานีวัดได้น่าเชื่อถือ',
    out: 'ผล Cpk GR&R และ MSA', src: 'ประกาศงาน'},
  {n: 'release', sub: 'ส่งให้ไลน์ผลิต', q: 'ใบงาน เกณฑ์', x: 11.5, row: 1,
    what: 'TD ส่งสถานีให้ไลน์ผลิตพร้อมเอกสารที่คนหน้าไลน์ต้องใช้',
    out: 'ใบงานสถานี ไฟล์เกณฑ์ และเวอร์ชันโปรแกรม', src: 'โรงงานทั่วไป'},
  {n: 'sustaining', sub: 'ดูแลต่อ', q: 'yield ECO', x: 6.5, row: 1,
    what: 'หลังผลิตจริง TD ดู `yield` และ `false fail` แก้สถานีให้นิ่ง และเช็กผลกระทบทุกครั้งที่มี ECO',
    out: 'รายงาน yield, Pareto ของ fail และผลเช็กหลัง ECO', src: 'โรงงานทั่วไป'}
];
const DUTY = [ // ประกาศงาน TD ของ Celestica มักระบุ (หน้า 19)
  ['วาง structural / functional test strategy และ test plan จากสเปกของสินค้า', [1]],
  ['ออกแบบ test solution ทั้งฮาร์ดแวร์ (fixture) และซอฟต์แวร์', [2]],
  ['debug ปัญหาของ tester ด้วย design of experiments และวิธีวิเคราะห์ fail', [3]],
  ['validation ด้วยสถิติ เช่น Cpk GR&R MSA', [4]],
  ['ทำให้สถานีนิ่งร่วมกับทีม process เรื่อง cycle time และ yield', [6]],
  ['ให้ feedback ทีมออกแบบเรื่อง testability และ test coverage', [0]]
];
const VAL = [['golden', 'บอร์ดดีที่รู้ค่า และผ่านทุกสถานี'], ['GR&R', 'วัดซ้ำหลายรอบหลายคน แล้วเครื่องวัดยังนิ่งพอ'], ['correlation', 'ทุกสถานีวัดได้เลขใกล้กัน']];
const ECO = [['pad', 'test pad ย้ายที่', 'fixture'], ['part', 'ชิ้นส่วนเปลี่ยน', 'เกณฑ์'], ['fw', 'เฟิร์มแวร์ใหม่', 'โปรแกรม']];

/* ---------- track ---------- */
const TR = [[-0.8, 0], [20, 0], [20, 8], [1, 8]];
const SEG = [20.8, 8, 19];
const dOf = i => ST[i].row ? 28.8 + (20 - ST[i].x) : ST[i].x + 0.8;
const ptAt = d => d <= 20.8 ? [-0.8 + d, 0] : d <= 28.8 ? [20, d - 20.8] : [20 - (d - 28.8), 8];
const GATE_D = 28.8 + 6; // between validation (x16.5) and release (x11.5)
const ECO_PATH = [[6.5, 8], [3, 8], [3, 4], [11.5, 4], [11.5, 0]];
let curD = 0;
const place = (api, d) => { curD = d; api.at('#board', I.P(...ptAt(d))); };
const moveTo = (api, d1) => { const d0 = curD; return api.tween(Math.max(420, Math.abs(d1 - d0) * 140), e => place(api, d0 + (d1 - d0) * e)); };
const sy = r => r ? 8.8 : -2.9;

/* ---------- motion that follows the teacher ---------- */
const WORK = [];             // per station: 3D path the "work" dot traces (pen, probe, trace) while that station is in focus
let FOCUS = 'board', TOK = 0;
const talking = () => !!document.querySelector('#teach li.now');
const nowLine = () => [...document.querySelectorAll('#teach li')].findIndex(e => e.classList.contains('now'));
async function waitLine(api, i) { await api.sleep(40); for (;;) { const n = nowLine(); if (n < 0 || n >= i) return; await api.sleep(120); } }
const quiet = p => { p?.catch?.(() => {}); return p; };
function alongPts(pts, k) {
  const seg = []; let tot = 0;
  for (let j = 1; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(d); tot += d; }
  let d = k * tot;
  for (let j = 0; j < seg.length; j++) { if (d <= seg[j] || j === seg.length - 1) { const t = seg[j] ? Math.min(1, d / seg[j]) : 1; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]; } d -= seg[j]; }
  return pts[0];
}
function focusXY(f) {
  if (f === 'board') { const [x, y] = I.P(...ptAt(curD)); return [x, y - 4]; }
  if (f === 'gate') return GT.s;
  if (f === 'eco') return [933, 446];
  const s = ST[f]; return I.P(s.x, sy(s.row) + 1.05, 2.6);
}
// one frame of the ambient motion: belt rail flows, a ring pulses on what the teacher is talking about,
// and the station in focus does its job (pen writes, probe traces the scope wave, fixture presses, lamp blinks)
function frame(api, f, t, k) {
  k = Math.max(0, Math.min(1, k));   // the first animation frame can land just before the tween's start time
  const rail = api.q('.rail'); if (rail) rail.style.strokeDashoffset = (-(t + k) * 36).toFixed(1);
  const [rx, ry] = focusXY(f), ring = api.q('#x19ring');
  ring.setAttribute('cx', rx.toFixed(1)); ring.setAttribute('cy', ry.toFixed(1));
  ring.setAttribute('r', (14 + k * 26).toFixed(1)); ring.style.opacity = (1 - k).toFixed(2);
  const dot = api.q('#x19dot'), wp = typeof f === 'number' && WORK[f];
  if (wp) { dot.style.opacity = 1; api.at(dot, alongPts(wp.map(p => I.P(...p)), k)); } else dot.style.opacity = 0;
  api.q('#x19press').setAttribute('transform', `translate(0,${f === 2 ? (Math.sin(k * Math.PI) * 11).toFixed(1) : 0})`);
  api.q('#st5').classList.toggle('blink', f === 5 && k % .5 < .25);
}
async function ambient(api) {
  let t = 0;
  do { const f = FOCUS; await Promise.all([api.tween(1500, (e, k) => frame(api, f, t, k)), api.sleep(1500)]); t++; } while (talking());
  calm(api);
}
function calm(api) { const r = api.q('#x19ring'); if (!r) return; r.style.opacity = 0; api.q('#x19dot').style.opacity = 0; api.q('#x19press').setAttribute('transform', ''); api.q('#st5').classList.remove('blink'); }
// lab: no play loop, so each sentence gets its own short burst of the same motion
function burst(api, f, ms = 6000) {
  const tok = ++TOK; let t = 0;
  quiet(api.tween(ms, (e, k) => { if (tok !== TOK) return; const c = k * ms / 1500; t = Math.floor(c); frame(api, f, t, c - t); if (k >= 1) calm(api); }));
}
function sweep(api, ids, ms) {
  quiet(api.tween(ms, (e, k) => { const n = Math.min(ids.length - 1, Math.floor(k * ids.length)); api.qa('.st').forEach((g, j) => g.classList.toggle('pick', k < 1 && j === ids[n])); }));
}

/* ---------- scene pieces ---------- */
function station(i) {
  const {box, fy, poly, P, text} = I, s0 = ST[i], x0 = s0.x - 1.3, y0 = sy(s0.row), w = 2.6, d = 2.1, X = x0 + w, Y = y0 + d, f = v => v.toFixed(1);
  let s = poly([[x0 - .4, y0 - .4, 0], [X + .4, y0 - .4, 0], [X + .4, Y + .4, 0], [x0 - .4, Y + .4, 0]], 'hl');
  const desk = () => box(x0, y0, 0, w, d, .8, 'x19-desk');
  const mon = (a, b, z = .8, h = 1.1) => box(a, y0 + .35, z, b - a, .15, h, 'x19-mon') + fy(y0 + .5, a + .1, b - .1, z + .1, z + h - .1, 'scr');
  WORK[i] = [
    [[x0 + .5, y0 + .5, 1.2], [x0 + .9, y0 + .5, 1.2], [x0 + .9, y0 + .5, 1.55], [x0 + 1.4, y0 + .5, 1.55], [x0 + 1.4, y0 + .5, 1.3], [x0 + 1.75, y0 + .5, 1.3]],
    [[x0 + 1.55, y0 + .3, 1.9], [x0 + 2.25, y0 + .3, 1.9], [x0 + 1.55, y0 + .3, 1.6], [x0 + 2.1, y0 + .3, 1.6]],
    null,
    [[x0 + 1.62, y0 + 1.2, 1.1], [x0 + 1.75, y0 + 1.2, 1.1], [x0 + 1.75, y0 + 1.2, 1.3], [x0 + 1.9, y0 + 1.2, 1.3], [x0 + 1.9, y0 + 1.2, 1.1], [x0 + 2.05, y0 + 1.2, 1.1], [x0 + 2.05, y0 + 1.2, 1.3], [x0 + 2.18, y0 + 1.2, 1.3]],
    [[x0 + 1.74, y0 + .52, 1.2], [x0 + 1.96, y0 + .52, 1.42], [x0 + 2.18, y0 + .52, 1.64]],
    [[x0 + .45, Y, 1.75], [x0 + 1.35, Y, 1.75], [x0 + 1.35, Y, 1.35], [x0 + .45, Y, 1.35]],
    [[x0 + .45, y0 + .5, 1.3], [x0 + .9, y0 + .5, 1.55], [x0 + 1.3, y0 + .5, 1.45], [x0 + 1.7, y0 + .5, 1.75], [x0 + 2.15, y0 + .5, 1.8]]
  ][i];
  switch (i) {
    case 0: s += desk() + mon(x0 + .3, x0 + 1.9) + I.path([[x0 + .5, y0 + .5, 1.2], [x0 + .9, y0 + .5, 1.2], [x0 + .9, y0 + .5, 1.55], [x0 + 1.4, y0 + .5, 1.55], [x0 + 1.4, y0 + .5, 1.3], [x0 + 1.75, y0 + .5, 1.3]], 'x19-sch') + box(x0 + 1.6, y0 + 1.1, .8, .9, .7, .03, 'x19-paper'); break;
    case 1: s += desk() + box(x0 + .3, y0 + .9, .8, .9, .8, .25, 'x19-paper') + box(x0 + .35, y0 + .95, 1.05, .8, .7, .04, 'x19-paper') + box(x0 + 1.4, y0 + .2, .8, 1.0, .1, 1.4, 'x19-wb') + I.path([[x0 + 1.55, y0 + .3, 1.9], [x0 + 2.25, y0 + .3, 1.9]], 'x19-ink') + I.path([[x0 + 1.55, y0 + .3, 1.6], [x0 + 2.1, y0 + .3, 1.6]], 'x19-ink'); break;
    case 2: s += box(x0, y0, 0, w, d, .7, 'x19-fxb'); for (const [a, b] of [[x0 + .15, y0 + .15], [X - .35, y0 + .15], [x0 + .15, Y - .35], [X - .35, Y - .35]]) s += box(a, b, .7, .2, .2, .75, 'x19-post'); s += box(x0 + .4, y0 + .5, .7, 1.4, .9, .06, 'x19-pcb') + `<g id="x19press">${box(x0 - .05, y0 - .05, 1.45, w + .1, d + .1, .3, 'x19-plate')}</g>`; break;
    case 3: s += desk() + box(x0 + .2, y0 + 1.0, .8, 1.2, .8, .06, 'x19-pcb') + box(x0 + .55, y0 + 1.2, .86, .45, .4, .1, 'x19-ic') + box(x0 + 1.5, y0 + .3, .8, 1.0, .9, .8, 'x19-scope') + fy(y0 + 1.2, x0 + 1.6, x0 + 2.2, .95, 1.45, 'x19-glass') + I.path([[x0 + 1.62, y0 + 1.2, 1.1], [x0 + 1.75, y0 + 1.2, 1.1], [x0 + 1.75, y0 + 1.2, 1.3], [x0 + 1.9, y0 + 1.2, 1.3], [x0 + 1.9, y0 + 1.2, 1.1], [x0 + 2.05, y0 + 1.2, 1.1], [x0 + 2.05, y0 + 1.2, 1.3], [x0 + 2.18, y0 + 1.2, 1.3]], 'x19-wave'); break;
    case 4: s += desk() + box(x0 + .25, y0 + .9, .8, 1.2, .9, .06, 'x19-pcb') + box(x0 + .55, y0 + 1.15, .86, .5, .4, .12, 'x19-ic') + mon(x0 + 1.5, x0 + 2.4) + [0, 1, 2].map(k => box(x0 + 1.68 + k * .22, y0 + .52, .95, .12, .02, .25 + k * .22, 'x19-bar')).join(''); break;
    case 5: s += box(x0 + .2, y0, 0, 1.4, d, 2.2, 'x19-cab') + fy(Y, x0 + .35, x0 + 1.45, 1.2, 1.9, 'scr') + fy(Y, x0 + .35, x0 + 1.45, .3, .9, 'lt') + box(x0 + .8, y0 + .6, 2.2, .2, .2, .4).replace(/class="(ft|fl|fr) "/g, 'class="lamp"') + box(x0 + 1.8, y0 + .6, 0, .6, 1.2, .8, 'x19-paper'); break;
    case 6: s += desk() + mon(x0 + .25, x0 + 2.35, .8, 1.3) + I.path([[x0 + .45, y0 + .5, 1.3], [x0 + .9, y0 + .5, 1.55], [x0 + 1.3, y0 + .5, 1.45], [x0 + 1.7, y0 + .5, 1.75], [x0 + 2.15, y0 + .5, 1.8]], 'x19-trend'); break;
  }
  const [bx, by] = P(s0.x, y0 + d / 2, 2.6), [lx, ly] = P(s0.x, s0.row ? 11.4 : 1.45);
  s += `<g class="bd" id="bd${i}"><circle cx="${f(bx)}" cy="${f(by)}" r="13"/><text x="${f(bx)}" y="${f(by + 4.5)}" text-anchor="middle"></text></g>`;
  s += `<text class="nm" x="${f(lx)}" y="${f(ly)}" text-anchor="middle">${i + 1} ${s0.n}</text><text class="sb" x="${f(lx)}" y="${f(ly + 17)}" text-anchor="middle">${s0.sub}</text>`;
  return `<g class="st" id="st${i}" data-i="${i}" tabindex="0" role="button" aria-label="${s0.n}">${s}</g>`;
}
function stOn(api, ids) { api.qa('.st').forEach((g, k) => g.classList.toggle('on', ids.includes(k))); if (ids.length) api.pan(I.P(ST[ids[0]].x, ST[ids[0]].row ? 8 : 0)[0]); }
function badge(api, i, cls) { const b = api.q('#bd' + i); b.setAttribute('class', 'bd ' + (cls || '')); b.querySelector('text').textContent = {ok: '✓', bad: '✕', may: '!'}[cls] || ''; }
function chipAt(api, i, t, cls) { const s = ST[i], [x, y] = I.P(s.x + 1.4, sy(s.row) + 1, 2.4); api.chip(x, y - 8, t, cls); }
function tag(api, t, bad) { api.q('#board .tag text').textContent = t; api.q('#board').classList.toggle('bad', !!bad); }
let GT = null;
function gate(api, open) { const g = api.q('#x19gate'); g.classList.toggle('open', open); const [x, y] = open ? GT.o : GT.s, l = g.querySelector('line'); l.setAttribute('x2', x.toFixed(1)); l.setAttribute('y2', y.toFixed(1)); }
function ecoDoc(api, show, ticks = {}, title) {
  const g = api.q('#x19eco'); g.classList.toggle('on', show);
  if (title) g.querySelector('.x19-et').textContent = title;
  ECO.forEach(([k]) => { const r = g.querySelector(`[data-k="${k}"]`); r.setAttribute('class', 'x19-er ' + (ticks[k] || '')); r.querySelector('.x19-box').textContent = ticks[k] === 'ok' ? '✓' : ticks[k] === 'bad' ? '✕' : ''; });
}
function ecoPathOn(api, v) { api.q('#x19ecop').classList.toggle('on', v); }

/* ---------- cards ---------- */
let pick = 0, duty = -1, val = {golden: true, 'GR&R': true, correlation: false}, eco = {pad: true, part: false, fw: false}, check = true;
function cardStage(api) {
  const s = ST[pick];
  api.cardA('ช่วงงานของ TD', 'แตะช่วงในภาพก็ได้', `<div class="tabs">${ST.map((t, k) => `<button data-i="${k}" aria-pressed="${k === pick}">${k + 1} ${api.esc(t.n)}</button>`).join('')}</div>
    <div class="sdet"><h4>${pick + 1} ${api.esc(s.n)} <span class="kind o">${api.esc(s.q)}</span></h4>
    <dl><dt>TD ทำอะไร</dt><dd>${api.md(s.what)}</dd><dt>ส่งอะไร</dt><dd>${api.md(s.out)}</dd><dt>ที่มา</dt><dd>${s.src === 'ประกาศงาน' ? 'ประกาศงาน TD ของ Celestica' : 'แบบที่โรงงานทั่วไปมักทำ ของจริงให้ถามพี่ที่หน้างาน'}</dd></dl></div>`);
  api.A.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { pick = +b.dataset.i; cardStage(api); stOn(api, [pick]); } };
}
function cardDuty(api) {
  const hit = duty >= 0 ? DUTY[duty][1] : [];
  api.cardA('ประกาศงาน TD ของ Celestica มักระบุ', 'แตะงานเพื่อดูว่าอยู่ช่วงไหน', `<div class="x19-duty">${DUTY.map((d, k) => `<button data-d="${k}" aria-pressed="${k === duty}">${api.esc(d[0])}</button>`).join('')}</div>
    <p class="defnote">${duty < 0 ? 'แตะงานหนึ่งข้อ แล้วดูในภาพว่าอยู่ช่วงไหนของงานบอร์ดใหม่' : `งานนี้อยู่ในช่วง <b>${hit.map(i => `${i + 1} ${api.esc(ST[i].n)}`).join(' และ ')}</b>`}<br>ประกาศงานให้น้ำหนักกับ fixture สถิติ และการประสานงานพอ ๆ กับการเขียนโปรแกรม</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; duty = +b.dataset.d; cardDuty(api); stOn(api, DUTY[duty][1]); };
}
const gateOK = () => VAL.every(([k]) => val[k]);
function cardGate(api) {
  const ok = gateOK(), miss = VAL.filter(([k]) => !val[k]).map(([k]) => k);
  api.cardA('ประตูก่อน release', 'ติ๊กสิ่งที่ทำเสร็จแล้ว', `<div class="x19-chk">${VAL.map(([k, d]) => `<label><input type="checkbox" data-v="${k}" ${val[k] ? 'checked' : ''}><b>${k}</b><span>${d}</span></label>`).join('')}</div>
    <p class="defnote">${ok ? api.res('ส่งให้ไลน์ได้', 'ok') + ' ครบทั้งสามข้อ ประตูจึงเปิดให้ release' : api.res('ยังไม่ควร release', 'bad') + ` ยังขาด <b>${miss.join(' และ ')}</b> ถ้าปล่อยสถานีให้ไลน์ตอนนี้ false fail มักจะท่วมไลน์`}<br>โรงงานทั่วไปมักขอครบสามข้อนี้ก่อน release ส่วนประกาศงานของ Celestica ระบุให้ validate ด้วยสถิติ (Cpk GR&R MSA)</p>`);
  api.A.onchange = e => { const k = e.target.dataset.v; if (!k) return; val[k] = e.target.checked; cardGate(api); gate(api, gateOK()); };
}
function ecoHits() { return ECO.filter(([k]) => eco[k]); }
function cardEco(api) {
  const h = ecoHits();
  api.cardA('ECO มาแล้ว ต้องเช็กอะไร', 'เลือกสิ่งที่ ECO แก้', `<div class="x19-chk">${ECO.map(([k, n, t]) => `<label><input type="checkbox" data-e="${k}" ${eco[k] ? 'checked' : ''}><b>${n}</b><span>ต้องเช็ก <b>${t}</b></span></label>`).join('')}</div>
    <p class="defnote">${h.length ? `ECO นี้กระทบ <b>${h.map(x => x[2]).join(' ')}</b> TD ต้องวนกลับไปเช็กในช่วง 3 สร้าง ก่อนให้ไลน์ใช้ rev B` : 'ECO ที่ไม่แตะสามเรื่องนี้ ก็ยังควรอ่านดูว่าระบุฝ่ายไหนที่ได้รับผลกระทบ'}<br>ECO (engineering change order) คือเอกสารอนุมัติการแก้แบบ ในนั้นระบุเอกสาร ฝ่ายที่ได้รับผลกระทบ และวันที่เริ่มใช้</p>`);
  api.A.onchange = e => { const k = e.target.dataset.e; if (!k) return; eco[k] = e.target.checked; cardEco(api); ecoDoc(api, true, {}, 'ECO rev A → rev B'); };
}
const CARDS = [cardStage, cardDuty, cardGate, cardEco];
function outReset(api, empty) { api.cardB('ของที่ TD ส่ง', 'ช่วง ผลงาน และที่มา', api.logTable(['ช่วง', 'ผลงาน', 'ที่มา'], empty)); }
const out = (api, i) => api.log([`${i + 1} ${api.esc(ST[i].n)}`, api.md(ST[i].out), ST[i].src === 'ประกาศงาน' ? api.res('ประกาศงาน', 'done') : api.res('โรงงานทั่วไป', 'may')]);

function clear(api) {
  ST.forEach((_, i) => badge(api, i, '')); stOn(api, []); api.chip(null); tag(api, 'rev A'); gate(api, false); ecoDoc(api, false); ecoPathOn(api, false);
}
const STEPS_ST = [[0, 1], [2, 3], [4, 5], [6]];

/* ---------- lab ---------- */
const labSide = (api, r) => `<div class="blk stepc"><h3><i>?</i>ECO มาแล้ว ใครต้องเช็ก</h3><p>เลือกสิ่งที่ ECO แก้ และเลือกว่า TD เช็กผลกระทบก่อนหรือไม่ แล้วกด <b>ปล่อย rev B</b> ดูว่าบอร์ดรุ่นใหม่ผ่านสถานีบนไลน์ได้ไหม</p></div>
  <div class="blk"><div class="result">${r || `ECO แก้: <b>${ecoHits().map(x => api.esc(x[1])).join(' ') || 'ยังไม่ได้เลือก'}</b><br>TD ${check ? 'เช็กผลกระทบก่อน' : '<b class="bad">ไม่ได้เช็ก</b>'}`}</div></div>`;
function labCard(api) {
  api.cardA('ตั้งค่า ECO', 'เลือก แล้วกดปล่อย rev B', `<div class="x19-chk">${ECO.map(([k, n, t]) => `<label><input type="checkbox" data-e="${k}" ${eco[k] ? 'checked' : ''}><b>${n}</b><span>กระทบ ${t}</span></label>`).join('')}</div>
    <div class="defs"><button data-c="1" aria-pressed="${check}">TD เช็กผลกระทบก่อน</button><button data-c="0" aria-pressed="${!check}">ไม่เช็ก ปล่อยเลย</button></div>`);
  api.A.onchange = e => { const k = e.target.dataset.e; if (k) { eco[k] = e.target.checked; api.side(labSide(api)); } };
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (b) { check = b.dataset.c === '1'; labCard(api); api.side(labSide(api)); } };
}
function labEnter(api) {
  clear(api); calm(api); for (let i = 0; i < 6; i++) badge(api, i, 'ok'); gate(api, true); place(api, dOf(6)); stOn(api, [6]);
  labCard(api); api.cardB('ไลน์ผลิต', 'SN และผลเป็นตัวอย่าง', api.logTable(['บอร์ด', 'สถานีบนไลน์', 'ผล'], 'กดปล่อย rev B'));
  api.side(labSide(api));
}

TDX.add({
  id: 'b1-19',
  title: 'Test Dev อยู่ตรงไหนในงานบอร์ดใหม่',
  sub: 'งาน TD ไม่ได้มีแค่เขียนโปรแกรม แต่เริ่มตั้งแต่ **ดูแบบวงจร ไปจนถึงดูแลไลน์หลังผลิตจริง** ถ้ารู้ว่าตอนนี้อยู่ช่วงไหน ก็จะรู้ว่าต้องส่งอะไรและต้องคุยกับใคร',
  cap: 'เจ็ดช่วงงานของ TD ตามภาพรวมทั่วไป ชื่อช่วงและเอกสารจริงของแต่ละโปรเจกต์ให้ถามพี่ที่หน้างาน',
  alt: 'เจ็ดช่วงงานของ TD เรียงเป็นรูปตัว U บอร์ดวิ่งผ่านทีละช่วง และมีเส้น ECO วนกลับ',
  view: [1040, 600],
  css: `#scene .st .nm,#scene .st .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}

#scene .x19-sch{fill:none;stroke:#fff;stroke-width:1.6}
#scene .x19-paper.ft{fill:#fff}#scene .x19-paper.fl,#scene .x19-paper.fr{fill:#e9e5da}#scene .x19-paper{stroke:var(--fs)}
#scene .x19-wb.ft,#scene .x19-wb.fl,#scene .x19-wb.fr{fill:#fff}
#scene .x19-ink{fill:none;stroke:var(--blue);stroke-width:2}
#scene .x19-pcb.ft{fill:#2f8a57;stroke:#165c35}#scene .x19-pcb.fl,#scene .x19-pcb.fr{fill:#1f5a3a;stroke:#165c35}
#scene .x19-ic.ft,#scene .x19-ic.fl,#scene .x19-ic.fr{fill:#1d2433;stroke:#0d1018}
#scene .x19-wave{fill:none;stroke:var(--y);stroke-width:1.6}
#scene .x19-bar.ft,#scene .x19-bar.fl,#scene .x19-bar.fr{fill:var(--g);stroke:none}
#scene .x19-trend{fill:none;stroke:var(--y);stroke-width:2.2}
#scene .x19-ecop{fill:none;stroke:#e8892b;stroke-width:2.4;stroke-dasharray:7 5;opacity:.35;transition:opacity .3s}
#scene .x19-ecop.on{opacity:1}
#scene .x19-ecol{font:600 13px var(--sans);fill:#c46a12}
#scene #x19gate line{stroke:var(--r);stroke-width:5;stroke-linecap:round;transition:transform .5s}
#scene #x19gate.open line{stroke:var(--g)}
#scene #x19gate circle{fill:var(--fs)}
#scene .x19-eco{opacity:0;transition:opacity .3s}#scene .x19-eco.on{opacity:1}
#scene .x19-eco>rect{fill:#fffdf6;stroke:#c46a12;stroke-width:1.5}
#scene .x19-et{font:600 14px var(--mono);fill:#8a4a08!important}
#scene .x19-er text{font:500 13px var(--sans);fill:#3a2900!important}
#scene .x19-er rect{fill:#fff;stroke:#8a6200}
#scene .x19-er .x19-box{font:700 13px var(--mono)}
#scene .x19-er.ok rect{fill:var(--gsoft);stroke:var(--g)}#scene .x19-er.ok .x19-box{fill:var(--g)!important}
#scene .x19-er.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x19-er.bad .x19-box{fill:var(--r)!important}
#scene .x19-npi{font:600 13px var(--sans);fill:var(--blue)}
#scene .x19-desk.ft{fill:light-dark(#9fb3c1,#3d505d)}#scene .x19-desk.fl{fill:light-dark(#d9dde2,#2f353c)}#scene .x19-desk.fr{fill:light-dark(#c3c8cf,#262b31)}
#scene .x19-mon.ft,#scene .x19-mon.fl,#scene .x19-mon.fr{fill:#26292f;stroke:#111317}
#scene .x19-fxb.ft{fill:light-dark(#5a5e66,#4b4f57)}#scene .x19-fxb.fl{fill:#3f434a}#scene .x19-fxb.fr{fill:#33363c}#scene .x19-fxb{stroke:#1c1e22}
#scene .x19-post.ft,#scene .x19-post.fl,#scene .x19-post.fr{fill:#c9ced4;stroke:#6b7078}
#scene .x19-plate.ft{fill:#45484f}#scene .x19-plate.fl{fill:#33363c}#scene .x19-plate.fr{fill:#2a2c31}#scene .x19-plate{stroke:#16181b}
#scene .x19-scope.ft{fill:light-dark(#eceeef,#555a62)}#scene .x19-scope.fl{fill:light-dark(#d9dcdf,#464a51)}#scene .x19-scope.fr{fill:light-dark(#c6cacf,#3b3f45)}#scene .x19-scope{stroke:#5a5f66}
#scene .x19-glass{fill:#101418;stroke:#2a2e33;stroke-width:1.2}
#scene .x19-cab.ft{fill:light-dark(#e4e6e8,#4a4f57)}#scene .x19-cab.fl{fill:light-dark(#cfd3d7,#3d4148)}#scene .x19-cab.fr{fill:light-dark(#b9bec4,#33373d)}#scene .x19-cab{stroke:#5a5f66}
#scene .st.blink .lamp{fill:var(--g)}
#scene .x19-pad{fill:#d9a93a;stroke:#8a6a12;stroke-width:.6}
#scene .x19-silk{fill:none;stroke:#f4f4ef;stroke-width:1}
#scene .x19-pin1{fill:#f4f4ef}
#board.x19-padhi .x19-pad{fill:var(--y);stroke:#fff;stroke-width:1.6}
#scene .x19-ring{fill:none;stroke:var(--y);stroke-width:3;pointer-events:none}
#scene .x19-dot{fill:var(--y);stroke:#8a6200;stroke-width:1.2;pointer-events:none}
.x19-duty{display:flex;flex-direction:column;gap:6px;padding:12px 16px}
.x19-duty button{border:1px solid var(--line);background:var(--pan);padding:8px 12px;text-align:left;font-size:14px;min-height:40px}
.x19-duty button[aria-pressed=true]{border-color:var(--blue);background:var(--bsoft)}
.x19-chk{display:grid;gap:6px;padding:12px 16px}
.x19-chk label{display:grid;grid-template-columns:24px 110px 1fr;gap:8px;align-items:center;font-size:14px;border:1px solid var(--line2);padding:8px 10px;cursor:pointer}
.x19-chk input{width:20px;height:20px;accent-color:var(--blue)}
.x19-chk span{color:var(--ink2)}
`,
  steps: [
    {t: 'ดูแบบ แล้ววางแผน',
      photos: [{f: 'test_pad.jpg', t: 'ดูวงแดงที่ลูกศรชี้ จุดกลมสีเงินที่ไม่มีชิ้นส่วนวางอยู่คือ test pad ที่เปิดไว้ให้เข็มแตะ เทียบกับรูเล็ก ๆ สีทองแดงรอบ ๆ ที่เป็นแค่ via'}],
      say: [
        "Test Dev หรือ TD คือทีมที่ทำให้โรงงานทดสอบบอร์ดได้ เราไม่ได้ออกแบบบอร์ด แต่เราต้องทำให้รู้ได้ว่าบอร์ดแต่ละแผ่นที่ผลิตออกมาดีหรือเสีย",
        "ช่วงที่พาบอร์ดรุ่นใหม่เข้าไลน์ผลิตเรียกว่า NPI ภาพนี้แสดงงานของ TD เจ็ดช่วง เรียงเป็นรูปตัวยู บอร์ดสีเขียวจะเดินไปทีละช่วง",
        "ดูบอร์ดที่หยุดอยู่ที่ช่วงแรก คือ DFT review ตรงนี้เราดูแบบวงจรตั้งแต่ก่อนสร้างบอร์ดจริง",
        "คำถามหลักคือ บอร์ดมี test pad พอไหม test pad คือแผ่นทองแดงเล็ก ๆ ที่เปิดไว้ให้เข็มของเครื่องทดสอบแตะ ถ้าไม่มี จุดนั้นก็ทดสอบด้วยเข็มไม่ได้",
        "Celestica มีตำแหน่ง DFT แยกต่างหาก และประกาศงานระบุว่าต้องรีวิวแบบวงจรก่อนที่ layout จะถูกล็อก",
        "ช่วงที่สองคือ strategy ตรงนี้ TD วางแผนว่าจะใช้สถานีไหน และแต่ละสถานีต้องจับของเสียแบบไหน ผลงานคือ test strategy และ test plan",
        "ดูตารางทางขวาล่าง ทุกครั้งที่บอร์ดผ่านช่วงหนึ่ง จะมีแถวใหม่บอกว่า TD ส่งอะไร และข้อมูลนั้นมาจากประกาศงานหรือจากแบบโรงงานทั่วไป",
        "สิ่งที่ต้องจำคือ งาน TD เริ่มตั้งแต่ตอนออกแบบ ไม่ใช่รอให้บอร์ดเสร็จก่อน"],
      p: '`NPI` (new product introduction) คือช่วงที่พาบอร์ดใหม่เข้าไลน์ผลิต TD มีหน้าที่เตรียมการทดสอบให้พร้อมก่อนผลิตจริง งานเริ่มตั้งแต่ **ดูแบบวงจรก่อนสร้างบอร์ด ว่ามี test pad พอให้ทดสอบไหม** แล้วจึงวางแผนว่าจะใช้สถานีไหนจับของเสียแบบไหน',
      kv: [['ตำแหน่ง DFT', 'Celestica มีตำแหน่ง DFT แยกต่างหาก ประกาศงาน DFT ระบุว่าต้องรีวิว schematic และ layout ตาม DFT rule ก่อน layout freeze'], ['strategy', 'ประกาศงาน TD ของ Celestica มักระบุว่าต้องวาง test strategy และ test plan จากสเปกของสินค้า'], ['คุยกับใคร', 'ทีมออกแบบ ลูกค้า process quality ไลน์ผลิต และ supply chain'], ['ภาษา', 'ประชุมเทคนิคกับลูกค้า และสื่อสารทั้งไทยและอังกฤษ']],
      mis: ['คิดว่า TD **แค่เขียนโปรแกรม** ทั้งที่ประกาศงานให้น้ำหนักกับ fixture สถิติ และการประสานงานพอ ๆ กัน'],
      q: {q: 'ทำไม TD ต้องดูแบบวงจรตั้งแต่ก่อนสร้างบอร์ด', o: ['เพื่อเลือกสีของบอร์ด', 'เพื่อดูว่ามี test pad พอให้ทดสอบไหม', 'เพื่อเขียนรายงาน yield'], a: 1, w: 'ถ้าบอร์ดสร้างเสร็จแล้วไม่มีจุดให้เข็มแตะ สถานีทดสอบก็จับของเสียตรงนั้นไม่ได้ จึงต้องเช็กตั้งแต่ตอนออกแบบ'}},
    {t: 'สร้าง แล้ว debug',
      photos: [{f: 'pcb_test_fixture.jpg', t: 'ภาพวาดของ fixture แผ่นสีเข้มด้านบนกดบอร์ดสีเขียวลงมา ให้เข็มสีทองด้านล่างแตะจุดทดสอบใต้บอร์ด'}, {f: 'scr_scope_digital.jpg', t: 'ออสซิลโลสโคปบนโต๊ะ debug ดูคลื่นสี่เหลี่ยมสีเหลืองกับคลื่นไซน์สีม่วงบนจอ ปุ่มหมุนทางขวาใช้ตั้งสเกลแต่ละช่อง'}],
      say: [
        "เมื่อแผนพร้อมแล้ว บอร์ดเดินมาที่ช่วงที่สามคือการสร้าง",
        "ดูเครื่องที่มีเสาสี่ต้นและแผ่นกดด้านบน นั่นคือ fixture ซึ่งเป็นฮาร์ดแวร์ที่ยึดบอร์ดและพาเข็มไปแตะจุดทดสอบ",
        "TD ต้องสร้างทั้ง fixture และโปรแกรมทดสอบ และต้องเลือกเครื่องวัดที่เหมาะโดยอ่านจาก datasheet",
        "ดูการ์ดซ้ายล่าง นี่คืองานที่ประกาศงาน TD ของ Celestica มักระบุ ข้อที่ไฮไลต์อยู่คืองานของช่วงที่บอร์ดกำลังอยู่",
        "จากนั้นบอร์ดชุดแรกมาถึงช่วง debug ตรงนี้มีบอร์ดกับออสซิลโลสโคปบนโต๊ะ",
        "บอร์ดชุดแรกมักมี fail ที่ยังไม่รู้สาเหตุ TD ต้องแยกให้ได้ว่า fail มาจากบอร์ด จาก fixture หรือจากโปรแกรม โดยใช้วิธีทดลองอย่างเป็นระบบที่เรียกว่า design of experiments",
        "สิ่งที่ต้องจำคือ TD ทำทั้งฮาร์ดแวร์และซอฟต์แวร์ ไม่ได้เขียนโปรแกรมอย่างเดียว"],
      p: 'ในช่วงสร้าง TD ทำทั้ง **ฮาร์ดแวร์ (fixture) และซอฟต์แวร์ (โปรแกรมทดสอบ)** แล้วเลือกเครื่องวัดจาก datasheet พอบอร์ดชุดแรกมาถึง TD ต้องไล่ว่าแต่ละ fail เกิดจากอะไร',
      kv: [['สร้าง', 'fixture โปรแกรมทดสอบ และเครื่องวัด'], ['debug', 'ใช้ design of experiments และวิธีวิเคราะห์ fail'], ['เขียนให้คนอื่นอ่าน', 'เรื่องเดียวกันมักต้องอธิบายให้หลายฝ่ายเข้าใจ จึงควรเขียนสั้นและมีตัวเลข']],
      mis: ['แก้เกณฑ์หรือโปรแกรมบนไลน์เอง **โดยไม่ผ่านขั้นตอนอนุมัติ**'],
      q: {q: 'งาน debug ของ TD ในช่วงบอร์ดชุดแรกคืออะไร', o: ['หาว่าแต่ละ fail เกิดจากอะไร', 'สั่งชิ้นส่วนจาก supply chain', 'แพ็กบอร์ดส่งลูกค้า'], a: 0, w: 'บอร์ดชุดแรกมักมี fail ที่ยังไม่รู้สาเหตุ TD ต้องแยกให้ได้ว่ามาจากบอร์ด fixture หรือโปรแกรม'}},
    {t: 'validation แล้ว release',
      photos: [{f: 'scr_control_chart.jpg', t: 'กราฟควบคุมแบบที่ใช้ตอน validate ด้วยสถิติ จุดส่วนใหญ่อยู่ในแถบเขียว ส่วนจุดสีแดงด้านบนหลุดเกินเส้นขอบ ต้องหาสาเหตุก่อน release'}],
      say: [
        "ก่อนส่งสถานีให้ไลน์ผลิตใช้จริง TD ต้องพิสูจน์ก่อนว่าสถานีวัดได้น่าเชื่อถือ ขั้นนี้เรียกว่า validation",
        "โรงงานทั่วไปมักขอสามเรื่อง เรื่องแรกคือ golden unit ซึ่งเป็นบอร์ดดีที่รู้ค่าอยู่แล้ว และต้องผ่านทุกสถานี",
        "เรื่องที่สองคือ GR&R คือให้หลายคนวัดซ้ำหลายรอบ แล้วดูว่าเครื่องวัดยังได้ค่านิ่งพอ",
        "เรื่องที่สามคือ correlation คือทุกสถานีต้องวัดบอร์ดเดียวกันได้เลขใกล้กัน",
        "ดูขีดสีแดงที่ขวางสายพานอยู่ นั่นคือประตูก่อน release มันจะเปิดก็ต่อเมื่อครบทั้งสามข้อ ตอนนี้ติ๊กครบแล้ว ประตูจึงยกขึ้นและเป็นสีเขียว",
        "ประกาศงานของ Celestica ระบุให้ validate ด้วยสถิติ เช่น Cpk GR&R และ MSA ซึ่งจะเรียนละเอียดในบทหลัง",
        "เมื่อผ่านแล้ว TD ส่งสถานีให้ไลน์พร้อมใบงาน ไฟล์เกณฑ์ และเวอร์ชันโปรแกรม",
        "สิ่งที่ต้องจำคือ ถ้าปล่อยสถานีก่อน validation ครบ บอร์ดดีจะถูกตัดสินว่าเสียจำนวนมาก ซึ่งเรียกว่า false fail ท่วมไลน์"],
      p: 'ก่อนส่งสถานีให้ไลน์ TD ต้องพิสูจน์ว่าสถานีเชื่อได้ **โรงงานทั่วไปมักขอให้ครบสามเรื่อง คือ golden unit, GR&R และ correlation** ถ้าครบแล้วจึง release พร้อมใบงาน ไฟล์เกณฑ์ และเวอร์ชันโปรแกรม',
      kv: [['ประกาศงานระบุ', 'ให้ validate ด้วยสถิติ เช่น Cpk GR&R MSA'], ['golden unit', 'บอร์ดดีที่รู้ค่า และผ่านทุกสถานี'], ['GR&R', 'วัดซ้ำหลายคน แล้วเครื่องวัดยังนิ่งพอ'], ['รายละเอียด', 'อยู่ในหน้า 23 และ 24']],
      mis: ['ปล่อยสถานีให้ไลน์ **ก่อน validation ครบ** ทำให้ false fail ท่วมไลน์'],
      q: {q: 'ถ้าทำ golden unit กับ GR&R เสร็จแล้ว แต่ยังไม่ได้ทำ correlation ควรทำอย่างไร', o: ['release ได้เลย', 'ทำ correlation ให้ครบก่อน release', 'ข้าม correlation เพราะไม่สำคัญ'], a: 1, w: 'ถ้าแต่ละสถานีวัดได้เลขไม่ใกล้กัน บอร์ดเดียวกันอาจผ่านที่หนึ่งแต่ตกอีกที่หนึ่ง จึงควรทำให้ครบก่อน'}},
    {t: 'ดูแลต่อ และ ECO',
      photos: [{f: 'jtag_header.jpg', t: 'ดูข้อความ REV:1.01 สีขาวกลางบอร์ด เลข rev แบบนี้บอกรุ่นของบอร์ด และเปลี่ยนทุกครั้งที่ ECO แก้แบบ'}, {f: 'pogo_pins.jpg', t: 'เข็มสปริงสีทองแบบนี้ถูกยึดไว้ใน fixture ตรงตำแหน่ง pad เดิม ถ้า ECO ย้าย pad เข็มก็ไม่ย้ายตามเอง'}],
      say: [
        "หลังไลน์ผลิตจริงแล้ว งานของ TD ยังไม่จบ ช่วงนี้เรียกว่า sustaining",
        "TD ดูตัวเลข yield คือสัดส่วนบอร์ดที่ผ่าน และดู false fail แล้วแก้สถานีให้นิ่ง",
        "บางครั้งทีมออกแบบต้องแก้บอร์ด เอกสารที่อนุมัติการแก้นี้เรียกว่า ECO ย่อมาจาก engineering change order",
        "ดูกระดาษสีครีมทางขวา นั่นคือใบ ECO ที่เปลี่ยนบอร์ดจาก rev A เป็น rev B ในใบจะระบุว่าแก้อะไร ฝ่ายไหนได้รับผลกระทบ และเริ่มใช้วันไหน",
        "ดูบอร์ดที่วิ่งตามเส้นประสีส้มกลับไปที่ช่วงสร้าง เพราะทุก ECO ต้องเช็กว่ากระทบสถานีหรือไม่",
        "ถ้า test pad ย้ายที่ ต้องเช็ก fixture ถ้าชิ้นส่วนเปลี่ยน ต้องเช็กเกณฑ์ และถ้ามีเฟิร์มแวร์ใหม่ ต้องเช็กโปรแกรม",
        "ตัวอย่างเช่น ECO ย้าย test pad ไปสองมิลลิเมตร ถ้าไม่แก้ fixture เข็มจะยังแตะตำแหน่งเดิม และบอร์ดดีทุกแผ่นจะ fail",
        "สิ่งที่ต้องจำคือ ECO มาเมื่อไร ต้องเช็กผลกระทบก่อนให้ไลน์ใช้บอร์ดรุ่นใหม่เสมอ"],
      p: 'หลังผลิตจริง TD ดู `yield` และ `false fail` แล้วแก้สถานีให้นิ่ง ส่วน `ECO` (engineering change order) คือเอกสารอนุมัติการแก้แบบ ทุกครั้งที่มี ECO **TD ต้องวนกลับไปเช็กว่ากระทบ fixture เกณฑ์ หรือโปรแกรม**',
      kv: [['test pad ย้าย', 'ต้องเช็ก fixture'], ['ชิ้นส่วนเปลี่ยน', 'ต้องเช็กเกณฑ์'], ['เฟิร์มแวร์ใหม่', 'ต้องเช็กโปรแกรม'], ['ในใบ ECO', 'ระบุเอกสาร ฝ่ายที่ได้รับผลกระทบ และวันที่เริ่มใช้']],
      mis: ['ECO มาแล้ว **ไม่เช็กว่ากระทบสถานีไหน** จน fixture ไปแตะ pad ที่ย้ายไปแล้ว', 'แก้เกณฑ์หรือโปรแกรมบนไลน์เองโดยไม่ผ่านขั้นตอนอนุมัติ'],
      q: {q: 'ECO ย้ายตำแหน่ง test pad สิ่งแรกที่ TD ต้องเช็กคืออะไร', o: ['fixture', 'สีของบอร์ด', 'รายงาน yield เดือนก่อน'], a: 0, w: 'เข็มบน fixture ถูกวางตรงกับ pad เดิม ถ้า pad ย้ายแล้วไม่แก้ fixture เข็มจะแตะไม่โดน'}}
  ],
  draw(api) {
    I = api.iso(29, 300, 104);
    const {poly, P, pts} = I, w = .42, f = v => v.toFixed(1);
    let belt = poly([[-0.8, -w, 0], [20 + w, -w, 0], [20 + w, w, 0], [-0.8, w, 0]], 'belt') + poly([[20 - w, -w, 0], [20 + w, -w, 0], [20 + w, 8 + w, 0], [20 - w, 8 + w, 0]], 'belt') + poly([[1, 8 - w, 0], [20 + w, 8 - w, 0], [20 + w, 8 + w, 0], [1, 8 + w, 0]], 'belt');
    belt += `<polyline class="rail" points="${pts(TR)}"/>`;
    const eco = `<polyline class="x19-ecop" id="x19ecop" points="${pts(ECO_PATH)}"/>` + I.text(3, 5.6, 0, 'ECO แก้บอร์ด → วนกลับไปเช็ก', 'x19-ecol', -6);
    const gX = 20 - (GATE_D - 28.8), [gx, gy] = P(gX, 7.1, .6), [gx2, gy2] = P(gX, 9.0, .6);
    GT = {s: [gx2, gy2], o: P(gX, 7.1, 2.4)};
    const gateS = `<g id="x19gate"><circle cx="${f(gx)}" cy="${f(gy)}" r="5"/><line x1="${f(gx)}" y1="${f(gy)}" x2="${f(gx2)}" y2="${f(gy2)}"/></g>`;
    const rel = a => pts(a).replace(/(-?\d+\.\d),(-?\d+\.\d)/g, (m, x, y) => `${f(+x - 300)},${f(+y - 122)}`);
    const sq = (x, y, r, z = .13) => [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]];
    const pads = [[-.6, -.3], [-.6, 0], [-.6, .3], [.6, -.3], [.6, 0], [.6, .3], [0, -.34], [0, .34]].map(([x, y]) => `<polygon class="x19-pad" points="${rel(sq(x, y, .045))}"/>`).join('');
    const [p1x, p1y] = I.P(-.17, -.12, .16);
    const board = `<g id="board"><polygon class="pcb" points="${rel([[-.75, -.42, .12], [.75, -.42, .12], [.75, .42, .12], [-.75, .42, .12]])}"/><polygon class="x19-silk" points="${rel(sq(0, 0, .3))}"/>${pads}<polygon class="ic" points="${rel([[-.25, -.2, .14], [.25, -.2, .14], [.25, .2, .14], [-.25, .2, .14]])}"/><circle class="x19-pin1" cx="${f(p1x - 300)}" cy="${f(p1y - 122)}" r="1.8"/><g class="tag"><rect x="-34" y="-46" width="68" height="22" rx="4"/><text x="0" y="-30.5" text-anchor="middle">rev A</text></g></g>`;
    const ecoDocS = `<g class="x19-eco" id="x19eco" transform="translate(838,380)"><rect width="190" height="132" rx="3"/><text class="x19-et" x="12" y="24">ECO rev A → rev B</text>
      ${ECO.map(([k, n, t], r) => `<g class="x19-er" data-k="${k}"><rect x="12" y="${40 + r * 30}" width="18" height="18" rx="2"/><text class="x19-box" x="21" y="${54 + r * 30}" text-anchor="middle"></text><text x="38" y="${54 + r * 30}">${n} → ${t}</text></g>`).join('')}</g>`;
    const npi = I.text(10, 4, 0, 'ช่วง NPI (บอร์ดใหม่)', 'x19-npi', 24);
    return I.grid(-3, 23, -4, 13) + `<g>${belt}</g>` + [0, 1, 2, 3].map(station).join('') + eco + npi + gateS + [4, 5, 6].map(station).join('') + ecoDocS + board + '<circle id="x19ring" class="x19-ring" r="14" style="opacity:0"/><circle id="x19dot" class="x19-dot" r="4.5" style="opacity:0"/>';
  },
  init(api) {
    const sel = e => { const g = e.target.closest('.st'); if (g && api.mode === 'step') { pick = +g.dataset.i; cardStage(api); stOn(api, [pick]); } };
    api.svg.onclick = sel;
    api.svg.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.st')) { e.preventDefault(); e.stopPropagation(); sel(e); } };
  },
  before(api, k) {
    clear(api); calm(api); FOCUS = 'board'; TOK++; api.q('#board').classList.remove('x19-padhi'); outReset(api, 'กด PLAY ให้บอร์ดเริ่มเดิน');
    for (let s = 0; s < k; s++) for (const i of STEPS_ST[s]) { badge(api, i, 'ok'); out(api, i); }
    if (k >= 3) gate(api, true);
    place(api, k ? dOf(STEPS_ST[k - 1].at(-1)) : 0);
    pick = STEPS_ST[k][0]; duty = -1;
    if (k === 2) val = {golden: true, 'GR&R': true, correlation: false};
    if (k === 3) { eco = {pad: true, part: false, fw: false}; ecoDoc(api, true, {}, 'ECO rev A → rev B'); }
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const at = async (i, fn) => { await waitLine(api, i); await fn(); };
    const arrive = async i => { await moveTo(api, dOf(i)); stOn(api, [i]); chipAt(api, i, ST[i].q); pick = i; };
    const done = i => { badge(api, i, 'ok'); out(api, i); };
    const script = async () => {
      if (k === 0) {
        await at(2, async () => { await arrive(0); cardStage(api); });
        await at(5, async () => { done(0); await arrive(1); cardStage(api); });
        await at(6, async () => done(1));
      }
      if (k === 1) {
        await at(0, async () => { await arrive(2); duty = 1; cardDuty(api); });
        await at(4, async () => { done(2); await arrive(3); duty = 2; cardDuty(api); });
        await at(6, async () => done(3));
      }
      if (k === 2) {
        val = {golden: false, 'GR&R': false, correlation: false}; cardGate(api);
        await at(0, () => arrive(4));
        for (const [n, [v]] of VAL.entries()) await at(n + 1, async () => { val[v] = true; cardGate(api); chipAt(api, 4, `${v} ผ่าน`); });
        await at(4, async () => { gate(api, true); chipAt(api, 4, 'ครบสามข้อ ประตูเปิด'); });
        await at(5, async () => done(4));
        await at(6, () => arrive(5));
        await at(7, async () => done(5));
      }
      if (k === 3) {
        await at(0, () => arrive(6));
        await at(2, async () => { ecoDoc(api, true, {}, 'ECO rev A → rev B'); chipAt(api, 6, 'ECO: test pad ย้ายที่', 'may'); });
        await at(3, async () => tag(api, 'rev B'));
        await at(4, async () => {
          ecoPathOn(api, true);
          await api.along('#board', P3(ECO_PATH), 2600);
          curD = dOf(2); stOn(api, [2]); badge(api, 2, 'may');
          chipAt(api, 2, 'วนกลับมาเช็ก fixture เกณฑ์ และโปรแกรม', 'may');
        });
        const tk = {};
        await at(5, async () => { for (const [key, , t] of ECO) { await api.sleep(650); tk[key] = eco[key] ? 'ok' : ''; ecoDoc(api, true, tk); if (eco[key]) api.log(['3 สร้าง', `แก้ ${t} ให้ตรงกับ rev B`, api.res('หลัง ECO', 'may')]); } });
        await at(7, async () => { for (const [key] of ECO) if (!eco[key]) tk[key] = 'ok'; ecoDoc(api, true, tk); badge(api, 2, 'ok'); chipAt(api, 2, 'เช็กครบ ไลน์ใช้ rev B ได้'); });
      }
    };
    await Promise.all([script(), ambient(api)]);
    stOn(api, []); api.chip(null); api.q('#board').classList.remove('x19-padhi');
  },
  // what each sentence points at lights up or starts working the moment it is read
  cue(api, step, i) {
    const F = {
      0: ['board', 'board', 0, 'board', 0, 1, 1, 'board'],
      1: [2, 2, 2, 2, 3, 3, 'board'],
      2: [4, 4, 4, 4, 'gate', 4, 5, 5],
      3: [6, 6, 'eco', 'eco', 2, 'eco', 2, 2],
      lab: ['board', 'eco', 6, 2]
    }[step];
    if (!F) return;
    FOCUS = F[i] ?? FOCUS;
    const B = api.q('#board');
    if (step === 0) {
      if (i === 1) sweep(api, [0, 1, 2, 3, 4, 5, 6], 3200);
      B.classList.toggle('x19-padhi', i === 3);
      if (i === 3) { const [x, y] = I.P(...ptAt(curD)); api.chip(x + 20, y - 52, 'test pad คือจุดทองแดงที่ให้เข็มแตะ'); }
      if (i === 7) sweep(api, [0, 1], 1600);
    }
    if (step === 1 && i === 5) chipAt(api, 3, 'fail มาจากบอร์ด fixture หรือโปรแกรม', 'may');
    if (step === 1 && i === 6) sweep(api, [2, 3], 1600);
    if (step === 2 && i === 7) sweep(api, [4, 5], 1600);
    if (step === 3 && i === 1) chipAt(api, 6, 'ดู yield และ false fail');
    if (step === 3 && i === 6) chipAt(api, 2, 'pad ย้าย แต่เข็มยังแตะตำแหน่งเดิม', 'bad');
    if (step === 'lab') {
      if (i === 0) tag(api, 'rev B');
      if (i === 3) { ecoPathOn(api, true); quiet(api.sleep(2500).then(() => ecoPathOn(api, false))); }
      burst(api, FOCUS);
    }
  },
  lab: {
    say: [
      "ในโหมดนี้ เราจะลองปล่อยบอร์ดรุ่นใหม่ rev B เข้าไลน์หลังมี ECO",
      "เลือกก่อนว่า ECO แก้อะไร เช่น test pad ย้ายที่ แล้วเลือกว่า TD เช็กผลกระทบก่อนหรือไม่",
      "ลองกดไม่เช็กแล้วปล่อยเลยก่อน ดูว่าสถานีบนไลน์ทำอะไรกับบอร์ดที่ดีอยู่",
      "จากนั้นลองให้ TD เช็กก่อน แล้วเทียบผลในตารางทางขวา"],
    name: 'ปล่อย ECO', run: 'ปล่อย rev B',
    photos: [{f: 'pogo_pins.jpg', t: 'ปลายเข็มสปริงสีทองคือส่วนที่กดลงบน test pad ถ้า pad ย้ายไปแล้ว ปลายเข็มจะแตะแผ่นบอร์ดเปล่าแทน'}],
    enter: labEnter,
    async go(api) {
      labEnter(api);
      const h = ecoHits();
      ecoDoc(api, true, {}, 'ECO rev A → rev B'); tag(api, 'rev B');
      chipAt(api, 6, `ECO: ${h.map(x => x[1]).join(' ') || 'ไม่ได้เลือก'}`, 'may'); await api.sleep(900);
      const tk = {};
      if (check && h.length) {
        ecoPathOn(api, true);
        await api.along('#board', P3(ECO_PATH), 2400); stOn(api, [2]);
        for (const [key, , t] of ECO) { if (!eco[key]) continue; chipAt(api, 2, `แก้ ${t} ให้ตรงกับ rev B`); tk[key] = 'ok'; ecoDoc(api, true, tk); await api.sleep(800); }
        await api.along('#board', P3([...ECO_PATH].reverse()), 2000); ecoPathOn(api, false);
      }
      place(api, dOf(6)); stOn(api, [5]);
      await moveTo(api, dOf(5)); await moveTo(api, dOf(6));
      // the line runs rev B on its stations
      const sn = 'TB25-0412';
      let bad = false;
      for (const [key, n, t] of ECO) {
        if (!eco[key]) continue;
        if (tk[key]) { api.log([sn, t, api.res('PASS', 'ok')]); continue; }
        if (key === 'pad') { bad = true; tk[key] = 'bad'; api.log([sn, 'fixture (ICT)', api.res('FAIL', 'bad')]); chipAt(api, 6, 'เข็มแตะ pad ที่ย้ายไปแล้ว ทำให้ fail ทั้งที่บอร์ดดี', 'bad'); }
        else { tk[key] = 'bad'; api.log([sn, t, api.res('ยังไม่ได้เช็ก', 'may')]); }
        ecoDoc(api, true, tk); await api.sleep(900);
      }
      if (!h.length) api.log([sn, 'ทุกสถานี', api.res('PASS', 'ok')]);
      badge(api, 6, bad ? 'bad' : h.some(([k]) => tk[k] === 'bad') ? 'may' : 'ok'); tag(api, bad ? 'FAIL' : 'rev B', bad);
      await api.sleep(400); api.chip(null); stOn(api, []);
      const r = !h.length ? 'ยังไม่ได้เลือกว่า ECO แก้อะไร ไลน์จึงรัน rev B เหมือน rev A'
        : check ? `<b class="ok">ไลน์รัน rev B ได้</b> เพราะ TD วนกลับไปแก้ <b>${h.map(x => x[2]).join(' ')}</b> ก่อนปล่อย ผลเช็กหลัง ECO ก็เป็นของที่ TD ต้องส่งในช่วง sustaining`
        : `<b class="bad">ไม่ได้เช็กก่อนปล่อย</b>${eco.pad ? ' fixture ยังวางเข็มตรง pad ตำแหน่งเดิม <b>เข็มจึงแตะ pad ที่ย้ายไปแล้วไม่โดน</b> บอร์ดดีก็ fail' : ''}${eco.part || eco.fw ? ` ส่วน${[eco.part && 'เกณฑ์', eco.fw && 'โปรแกรม'].filter(Boolean).join('และ')}ยังไม่มีใครเช็กว่าตรงกับ rev B ไหม` : ''} ทุก ECO ต้องเช็กว่ากระทบสถานีไหนก่อนให้ไลน์ใช้`;
      api.side(labSide(api, r));
    }
  }
});
}
