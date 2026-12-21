/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 20 structural test กับ functional test
   Facts: TestBench/handbook/summary/p20_structural.py
   Real computation: PCOLA/SOQ coverage score (full 1.0, partial 0.5, none 0, weighted),
   coverage matrix where switching a station off empties rows, and a board that escapes when its row is empty. */
{
let I;
const F = 1, H = .5, N = 0;
const COL = ['AOI', 'AXI', 'ICT', 'BScan', 'FCT'];
const KIND = ['s', 's', 's', 's', 'f'];
const MX = [ // coverage matrix ตัวอย่าง จากหน้า 20
  ['P', 'มีชิ้นไหม', [F, H, F, H, H]],
  ['C', 'ถูกตัว ถูกค่าไหม', [H, N, F, H, H]],
  ['O', 'หันถูกไหม', [F, N, H, N, H]],
  ['L', 'ทำงานไหม', [N, N, N, H, F]],
  ['A', 'วางตรงไหม', [F, H, N, N, N]],
  ['S', 'ขาลัดกันไหม', [H, F, F, F, H]],
  ['O', 'ขาลอยไหม', [H, H, F, F, H]],
  ['Q', 'บัดกรีดีไหม', [H, F, N, N, N]]
];
const DEFN = ['ชิ้นส่วนหายไป', 'ใส่ชิ้นผิดค่า', 'ไดโอดกลับขั้ว', 'ชิปไม่ทำงาน', 'ชิ้นวางเบี้ยว', 'ขาลัดกัน', 'ขาลอย', 'บัดกรีไม่ดี'];
const ST = [
  {n: 'AOI', sub: 'กล้องดูผิวบอร์ด', how: 'กล้องถ่ายผิวบอร์ด ไม่สัมผัสบอร์ด', good: 'ชิ้นหาย กลับขั้ว เบี้ยว ตะกั่วเชื่อมขา ตะกั่วน้อยหรือมาก', miss: 'ขาใต้ BGA'},
  {n: 'AXI', sub: 'เอกซเรย์ส่องทะลุ', how: 'เอกซเรย์ทะลุชิ้นส่วน', good: 'ขาใต้ BGA ที่ลอย ลัด หรือตะกั่วน้อย', miss: 'ค่าของชิ้นส่วน'},
  {n: 'ICT', sub: 'เข็มแตะ test pad', how: 'เข็มแตะ test pad ส่วนใหญ่วัดตอนไม่จ่ายไฟ', good: 'ขาลอย ขาลัด ค่า R C ขั้วไดโอดและทรานซิสเตอร์', miss: 'จุดที่ไม่มี test pad'},
  {n: 'BScan', sub: 'ชิปตรวจขาตัวเอง', how: 'ชิปขับและอ่านขาตัวเอง (boundary scan)', good: 'ขาลอยขาลัดบนเส้นที่เข็มแตะไม่ถึง', miss: 'เส้นที่ไม่ผ่านชิป JTAG'},
  {n: 'FCT', sub: 'จ่ายไฟ ให้ทำงานจริง', how: 'จ่ายไฟ คุยกับชิป วัดราง', good: 'รางไฟ ชิปตอบไหม บูตได้ไหม', miss: 'ชี้ชิ้นที่เสียไม่ได้ตรง ๆ'}
];
const MORE = [
  {n: 'system test', how: 'ประกอบทั้งเครื่อง รัน traffic', good: 'พอร์ตทำงานที่ความเร็วจริง', miss: 'ของเสียที่ยังไม่แสดงอาการ'},
  {n: 'burn-in', how: 'เปิดเครื่องต่อเนื่องนาน ๆ มักให้ร้อนกว่าปกติ', good: 'ชิ้นที่พังเร็วกว่าปกติ', miss: 'ต้องมีสถานีอื่นชี้สาเหตุ'}
];
const VENN = [ // ภาพวงกลมตัวอย่างในหน้า 20
  ['R ผิดค่า', 's'], ['C หาย 1 ตัว', 's'], ['ลัดวงจร', 'b'], ['ชิปหาย', 'b'], ['เฟิร์มแวร์', 'f'], ['พอร์ตช้า', 'f']
];

/* ---------- state + maths ---------- */
let on = [true, true, true, true, true], wt = [1, 1, 1, 1, 1, 1, 1, 1], colPick = 2, venn = 0, row = 7;
const best = r => Math.max(0, ...MX[r][2].filter((_, j) => on[j]));
const cover = (score) => { const tw = wt.reduce((a, b) => a + b, 0); return tw ? MX.reduce((a, _, r) => a + wt[r] * score(r), 0) / tw : 0; };
const pct = v => (v * 100).toFixed(0) + '%';

/* ---------- scene ---------- */
const SX = j => 2.2 + j * 4.6;
const sym = v => v === F ? '●' : v === H ? '◐' : '○';
function machine(j) {
  const {box, fy, poly} = I, x = SX(j), x0 = x - 1.4, w = 2.8, y0 = -3.2, d = 2.3, X = x0 + w, Y = y0 + d;
  let s = poly([[x0 - .4, y0 - .4, 0], [X + .4, y0 - .4, 0], [X + .4, Y + .4, 0], [x0 - .4, Y + .4, 0]], 'hl');
  switch (j) {
    case 0: s += box(x0, y0, 0, w, d, 1.3, 'x20-mc') + fy(Y, x0 + .35, X - .35, .45, 1.05, 'x20-win') + box(x - .35, y0 + .75, 1.3, .7, .7, .6, 'x20-cam') + fy(y0 + 1.45, x - .2, x + .2, 1.55, 1.8, 'x20-lens'); break;
    case 1: s += box(x0, y0, 0, w, d, 1.9, 'x20-mc') + fy(Y, x0 + .4, X - .4, .5, 1.45, 'x20-dkp') + fy(Y, x0 + .55, X - .55, .62, 1.32, 'x20-win') + fy(Y, x0 + .2, x0 + .32, .2, 1.7, 'x20-warn') + box(X - .55, y0 + .3, 1.9, .3, .3, .35).replace(/class="(ft|fl|fr) "/g, 'class="lamp x20-xl"'); break;
    case 2: s += box(x0, y0, 0, w, d, .7, 'x20-fxb'); for (const [a, b] of [[x0 + .15, y0 + .15], [X - .35, y0 + .15], [x0 + .15, Y - .35], [X - .35, Y - .35]]) s += box(a, b, .7, .2, .2, .8, 'x20-post'); s += `<g id="x20press">${box(x0 - .05, y0 - .05, 1.5, w + .1, d + .1, .3, 'x20-plate')}${box(x - .5, y0 + .6, 1.8, 1, .9, .4, 'x20-plate')}</g>`; break;
    case 3: s += box(x0 + .1, y0 + .2, 0, w - .2, d - .4, .55, 'x20-mat') + box(x0 + .4, y0 + .5, .55, .9, .8, .3, 'x20-jt') + fy(y0 + 1.3, x0 + .5, x0 + 1.2, .62, .8, 'scr') + box(x + .2, y0 + .5, .55, 1.0, .7, .08, 'x20-pcb') + box(x + .5, y0 + .7, .63, .4, .3, .08, 'x20-chip') + fy(y0 + .5, x + .2, x + 1.2, .63, 1.4, 'x20-mon') + fy(y0 + .5, x + .3, x + 1.1, .72, 1.32, 'scr') + I.path([[x0 + 1.3, y0 + .9, .7], [x + .2, y0 + .9, .62]], 'x20-rib'); break;
    case 4: s += box(x0 + .1, y0, 0, w - .2, d, 2.5, 'x20-rack'); for (let k = 0; k < 4; k++) s += fy(Y, x0 + .3, X - .3, .25 + k * .55, .65 + k * .55, 'x20-unit') + fy(Y, X - .95, X - .45, .33 + k * .55, .57 + k * .55, 'scr'); s += box(x0 + .7, y0 + .7, 2.5, .3, .3, .3).replace(/class="(ft|fl|fr) "/g, 'class="lamp x20-pw"'); break;
  }
  WORK[j] = [
    [[x - .9, Y, 1.0], [x + .9, Y, 1.0], [x + .9, Y, .55], [x - .9, Y, .55]],
    [[X - .4, y0 + .45, 2.3], [X - .4, y0 + .45, 1.9], [x, y0 + 1.1, .5]],
    null,
    [[x0 + 1.3, y0 + .9, .7], [x + .2, y0 + .9, .62], [x + .7, y0 + .85, .66]],
    null
  ][j];
  const [bx, by] = I.P(x, y0 + d / 2, j === 4 ? 3.3 : 2.6), [lx, ly] = I.P(x, 1.5), f = v => v.toFixed(1);
  s += `<g class="bd" id="bd${j}"><circle cx="${f(bx)}" cy="${f(by)}" r="13"/><text x="${f(bx)}" y="${f(by + 4.5)}" text-anchor="middle"></text></g>`;
  s += `<text class="nm" x="${f(lx)}" y="${f(ly)}" text-anchor="middle">${COL[j]}</text><text class="sb" x="${f(lx)}" y="${f(ly + 17)}" text-anchor="middle">${ST[j].sub}</text><text class="x20-kd ${KIND[j]}" x="${f(lx)}" y="${f(ly + 34)}" text-anchor="middle">${KIND[j] === 's' ? 'structural' : 'functional'}</text>`;
  return `<g class="st" id="st${j}" data-j="${j}">${s}</g>`;
}
function mxDraw(api, opt = {}) {
  const g = api.q('#x20mx'); if (!g) return;
  const x0 = 120, cw = 44, rh = 22, hiCol = opt.col ?? -1, hiRow = opt.row ?? -1;
  let s = `<rect class="x20-card" x="-6" y="-24" width="${x0 + 5 * cw + 74}" height="${8 * rh + 94}" rx="4"/><text class="x20-mt" x="4" y="-6">coverage matrix (ตัวอย่าง)</text>`;
  COL.forEach((c, j) => { s += `<text class="x20-ch ${on[j] ? '' : 'off'} ${j === hiCol ? 'hi' : ''}" x="${x0 + j * cw + cw / 2}" y="14" text-anchor="middle">${c}</text>`; });
  s += `<text class="x20-ch" x="${x0 + 5 * cw + 30}" y="14" text-anchor="middle">ได้</text>`;
  MX.forEach(([L, q, cells], r) => {
    const y = 22 + r * rh, b = best(r), empty = b === 0;
    s += `<g class="x20-row ${empty ? 'empty' : ''} ${r === hiRow ? 'hi' : ''}"><rect x="-2" y="${y}" width="${x0 + 5 * cw + 66}" height="${rh}"/><text class="x20-rl" x="4" y="${y + 15}">${L} ${q}</text>`;
    cells.forEach((v, j) => {
      const cx = x0 + j * cw + cw / 2, cy = y + rh / 2, cls = on[j] ? '' : 'off';
      s += v === F ? `<circle class="x20-f ${cls}" cx="${cx}" cy="${cy}" r="7"/>` : v === H ? `<circle class="x20-h ${cls}" cx="${cx}" cy="${cy}" r="7"/><path class="x20-hf ${cls}" d="M${cx} ${cy - 7} A7 7 0 0 1 ${cx} ${cy + 7}Z"/>` : `<circle class="x20-n ${cls}" cx="${cx}" cy="${cy}" r="7"/>`;
    });
    s += `<text class="x20-sc" x="${x0 + 5 * cw + 30}" y="${y + 15}" text-anchor="middle">${empty ? 'หลุด' : b.toFixed(1)}</text></g>`;
  });
  const c = cover(best), yb = 22 + 8 * rh + 10;
  s += `<rect class="x20-bar0" x="4" y="${yb}" width="${x0 + 5 * cw + 54}" height="10"/><rect class="x20-bar" x="4" y="${yb}" width="${((x0 + 5 * cw + 54) * c).toFixed(1)}" height="10"/><text class="x20-mt" x="4" y="${yb + 26}">coverage รวม ${pct(c)}</text>`;
  g.innerHTML = s;
}
function stState(api) { api.qa('.st').forEach((g, j) => g.classList.toggle('off', !on[j])); mxDraw(api); }
function stOn(api, j) { api.qa('.st').forEach((g, k) => g.classList.toggle('on', k === j)); if (j >= 0) api.pan(I.P(SX(j), -1)[0]); }
function badge(api, j, cls) { const b = api.q('#bd' + j); b.setAttribute('class', 'bd ' + (cls || '')); b.querySelector('text').textContent = {ok: '✓', bad: '✕', may: '?'}[cls] || ''; }
function chipAt(api, j, t, cls) { const [x, y] = I.P(SX(j) + 1.3, -2, 2.6); api.chip(x, y, t, cls); }
let curX = -1;

/* ---------- motion that follows the teacher ---------- */
const WORK = [];
let FOCUS = 'board', SCAN = null, TOK = 0;   // SCAN: {rows: [...]} or {col: j} highlights the matrix while the loop runs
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
  if (f === 'board') { const [x, y] = I.P(curX, 0); return [x, y - 4]; }
  if (f === 'cust') return I.P(25, -.2, 1.4);
  if (f === 'bar') return [190, 517];
  if (typeof f === 'number') return I.P(SX(f), -2.05, 2.6);
  return null;
}
// one frame: rail flows, ring pulses on what the teacher names, the station in focus does its job
// (AOI camera scans, AXI lamp shoots down, ICT presses, boundary scan sends bits, FCT pushes traffic), matrix scan bar moves
function frame(api, f, t, k) {
  k = Math.max(0, Math.min(1, k));   // the first animation frame can land just before the tween's start time
  const rail = api.q('.rail'); if (rail) rail.style.strokeDashoffset = (-(t + k) * 36).toFixed(1);
  const ring = api.q('#x20ring'), xy = focusXY(f);
  if (xy) { ring.setAttribute('cx', xy[0].toFixed(1)); ring.setAttribute('cy', xy[1].toFixed(1)); ring.setAttribute('r', (14 + k * 26).toFixed(1)); ring.style.opacity = (1 - k).toFixed(2); } else ring.style.opacity = 0;
  const dot = api.q('#x20dot'), wp = typeof f === 'number' && WORK[f];
  if (wp) { dot.style.opacity = 1; api.at(dot, alongPts(wp.map(p => I.P(...p)), k)); } else dot.style.opacity = 0;
  api.q('#x20press').setAttribute('transform', `translate(0,${f === 2 ? (Math.sin(k * Math.PI) * 14).toFixed(1) : 0})`);
  api.q('#st1').classList.toggle('blink', f === 1 && k % .5 < .25);
  const pw = f === 4; api.q('#st4').classList.toggle('pwr', pw);
  const a = I.P(SX(4) + 1.4, -1, 1.2), b = I.P(SX(4) + 4.2, -1, 1.2);
  for (let q = 0; q < 4; q++) {
    const e = api.q('#x20t' + q), u = (k * 2 + q / 4) % 1;
    if (pw) { e.style.opacity = 1; api.at(e, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + q * 9]); } else if (e.style.opacity !== '0') e.style.opacity = 0;
  }
  const sc = api.q('#x20scan');
  if (SCAN?.rows) { const r = SCAN.rows[Math.min(SCAN.rows.length - 1, Math.floor(k * SCAN.rows.length))]; sc.setAttribute('x', -2); sc.setAttribute('width', 120 + 5 * 44 + 66); sc.setAttribute('y', 22 + r * 22); sc.setAttribute('height', 22); sc.style.opacity = (.9 - .5 * ((k * SCAN.rows.length) % 1)).toFixed(2); }
  else if (SCAN?.col != null) { sc.setAttribute('x', 120 + SCAN.col * 44 + 2); sc.setAttribute('width', 40); sc.setAttribute('y', 22); sc.setAttribute('height', 8 * 22); sc.style.opacity = (.55 + .35 * Math.sin(k * Math.PI)).toFixed(2); }
  else sc.style.opacity = 0;
}
async function ambient(api) {
  let t = 0;
  do { const f = FOCUS; await Promise.all([api.tween(1500, (e, k) => frame(api, f, t, k)), api.sleep(1500)]); t++; } while (talking());
  calm(api);
}
function calm(api) {
  const r = api.q('#x20ring'); if (!r) return;
  r.style.opacity = 0; api.q('#x20dot').style.opacity = 0; api.q('#x20scan').style.opacity = 0; api.q('#x20press').setAttribute('transform', '');
  api.q('#st1').classList.remove('blink'); api.q('#st4').classList.remove('pwr'); api.qa('.x20-tr').forEach(e => { e.style.opacity = 0; });
}
function burst(api, f, ms = 6000) {
  const tok = ++TOK;
  quiet(api.tween(ms, (e, k) => { if (tok !== TOK) return; const c = k * ms / 1500, t = Math.floor(c); frame(api, f, t, c - t); if (k >= 1) calm(api); }));
}
function sweep(api, ids, ms) {
  quiet(api.tween(ms, (e, k) => { const n = Math.min(ids.length - 1, Math.floor(k * ids.length)); api.qa('.st').forEach((g, j) => g.classList.toggle('pick', k < 1 && j === ids[n])); }));
}
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const place = (api, x) => { curX = x; api.at('#board', I.P(x, 0)); };
const moveTo = (api, x1) => { const x0 = curX; return api.tween(Math.max(420, Math.abs(x1 - x0) * 150), e => place(api, x0 + (x1 - x0) * e)); };
function tag(api, t, cls) { api.q('#board .tag text').textContent = t; api.q('#board').classList.toggle('bad', cls === 'bad'); }
async function press(api) { const g = api.q('#x20press'); await api.tween(500, e => g.setAttribute('transform', `translate(0,${(e * 14).toFixed(1)})`)); await api.sleep(500); await api.tween(400, e => g.setAttribute('transform', `translate(0,${((1 - e) * 14).toFixed(1)})`)); }
async function power(api, ms) {
  api.q('#st4').classList.add('pwr');
  const pts = [I.P(SX(4) + 1.4, -1, 1.2), I.P(SX(4) + 4.2, -1, 1.2)];
  await Promise.all([0, 1, 2, 3].map(async k => { const e = api.q('#x20t' + k); await api.sleep(k * 220); e.style.opacity = 1; await api.along(e, [[pts[0][0], pts[0][1] + k * 9], [pts[1][0], pts[1][1] + k * 9]], ms, true); e.style.opacity = 0; }));
  api.q('#st4').classList.remove('pwr');
}

/* ---------- cards ---------- */
function cardVenn(api) {
  const [n, k] = VENN[venn];
  const who = k === 's' ? 'structural จับได้ functional อาจไม่เห็น' : k === 'f' ? 'functional จับได้ structural ไม่ได้ถามเรื่องนี้' : 'จับได้ทั้งสองแบบ';
  api.cardA('ของเสียนี้ ใครจับ', 'ภาพวงกลมตัวอย่างจากหน้า 20', `<div class="defs">${VENN.map((v, i) => `<button data-v="${i}" aria-pressed="${i === venn}">${v[0]}</button>`).join('')}</div>
    <div class="x20-venn"><span class="s ${k === 's' || k === 'b' ? 'on' : ''}">structural<br><small>ประกอบถูกไหม</small></span><span class="f ${k === 'f' || k === 'b' ? 'on' : ''}">functional<br><small>ทำงานไหม</small></span></div>
    <p class="defnote"><b>${api.esc(n)}</b>: ${who}${k === 's' ? '<br>functional test ผ่านได้ทั้งที่ชิ้นบางตัวผิดค่าหรือหายไป เพราะวงจรยังพอทำงาน' : k === 'f' ? '<br>structural test บอกไม่ได้ว่าเครื่องที่ประกอบเสร็จทำงานตามสเปกหรือไม่' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { venn = +b.dataset.v; cardVenn(api); } };
}
let tab = 0;
function cardTable(api) {
  const all = [...ST, ...MORE], s = all[tab], kind = tab === 4 || tab > 4 ? 'f' : 's';
  api.cardA('สถานีไหนเป็นแบบไหน', 'ตารางจากหน้า 20', `<div class="tabs">${all.map((t, k) => `<button data-t="${k}" aria-pressed="${k === tab}">${t.n}</button>`).join('')}</div>
    <div class="sdet"><h4>${s.n} <span class="kind ${kind}">${kind === 's' ? 'structural' : 'functional'}</span></h4><dl><dt>ดูยังไง</dt><dd>${s.how}</dd><dt>จับได้ดี</dt><dd>${s.good}</dd><dt>มองไม่เห็น</dt><dd>${s.miss}</dd></dl></div>
    <p class="defnote">เรียงตามลำดับที่โรงงานทั่วไปมักวางไลน์ ของจริงแต่ละรุ่นใช้สถานีไม่ครบทุกแบบ ให้ถามพี่ที่หน้างาน</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = +b.dataset.t; cardTable(api); if (tab < 5) stOn(api, tab); } };
}
function cardScore(api) {
  const col = MX.map(r => r[2][colPick]), sc = cover(r => col[r]);
  api.cardA('คะแนน PCOLA/SOQ ของสถานีเดียว', 'แก้น้ำหนักได้ ค่าตัวอย่าง', `<div class="defs">${COL.map((c, j) => `<button data-c="${j}" aria-pressed="${j === colPick}">${c}</button>`).join('')}</div>
    <div class="mes"><table class="x20-w"><thead><tr><th>คำถาม</th><th>ได้</th><th>น้ำหนัก</th></tr></thead><tbody>${MX.map(([L, q], r) => `<tr><td>${L} ${q}</td><td>${sym(col[r])} ${col[r].toFixed(1)}</td><td><input type="number" min="0" max="5" step="1" data-w="${r}" value="${wt[r]}"></td></tr>`).join('')}</tbody></table></div>
    <div class="x20-big">${pct(sc)} <small>= Σ(คะแนน × น้ำหนัก) ÷ Σน้ำหนัก ของ ${COL[colPick]} สถานีเดียว</small></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (b) { colPick = +b.dataset.c; cardScore(api); mxDraw(api, {col: colPick}); stOn(api, colPick); } };
  api.A.onchange = e => { const r = e.target.dataset.w; if (r == null) return; wt[+r] = Math.max(0, Math.min(5, +e.target.value || 0)); cardScore(api); mxDraw(api, {col: colPick}); };
}
function cardMatrix(api) {
  const empty = MX.map((_, r) => r).filter(r => best(r) === 0);
  api.cardA('ตัดสถานีออก แล้วดูแถวว่าง', 'กดเปิดปิดสถานี', `<div class="defs">${COL.map((c, j) => `<button data-o="${j}" aria-pressed="${on[j]}">${on[j] ? 'มี' : 'ตัด'} ${c}</button>`).join('')}</div>
    <div class="x20-big">${pct(cover(best))} <small>coverage รวม (แต่ละแถวใช้ช่องที่ดีที่สุดของสถานีที่ยังมีอยู่)</small></div>
    <p class="defnote">${empty.length ? `<b class="x20-hot">แถวว่าง ${empty.length} แถว:</b> ${empty.map(r => `${MX[r][0]} ${MX[r][1]}`).join(', ')} ของเสียแบบนี้จะหลุดไปถึงลูกค้า` : 'ไม่มีแถวว่าง ทุกคำถามยังมีสถานีตอบได้อย่างน้อยบางส่วน'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const j = +b.dataset.o; on[j] = !on[j]; stState(api); cardMatrix(api); covB(api); };
}
function covB(api) {
  api.cardB('ผลต่อแต่ละแถว', 'คำนวณจาก matrix ตัวอย่าง', `<div class="mes"><table><thead><tr><th>คำถาม</th><th>สถานีที่ตอบได้ดีสุด</th><th>ได้</th></tr></thead><tbody>${MX.map(([L, q, c], r) => { const b = best(r), who = COL.filter((_, j) => on[j] && c[j] === b && b > 0); return `<tr class="${b ? '' : 'bad'}"><td>${L} ${q}</td><td>${b ? who.join(' ') : '<b class="x20-hot">ไม่มี</b>'}</td><td>${b ? b.toFixed(1) : 'หลุด'}</td></tr>`; }).join('')}</tbody></table></div>`);
}
const CARDS = [cardVenn, cardTable, cardScore, cardMatrix];
function logReset(api, empty) { api.cardB('บันทึกที่สถานี', 'ผลเป็นตัวอย่าง', api.logTable(['สถานี', 'คำถาม', 'ผล'], empty)); }

/* ---------- lab ---------- */
function labCard(api) {
  api.cardA('เลือกของเสีย และสถานีที่มี', 'แล้วกดปล่อยบอร์ด', `<div class="defs">${DEFN.map((d, r) => `<button data-r="${r}" aria-pressed="${r === row}">${d}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${COL.map((c, j) => `<button data-o="${j}" aria-pressed="${on[j]}">${on[j] ? 'มี' : 'ตัด'} ${c}</button>`).join('')}</div>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) row = +b.dataset.r; else if (b.dataset.o) { on[+b.dataset.o] = !on[+b.dataset.o]; stState(api); }
    labCard(api); mxDraw(api, {row}); api.side(labSide(api));
  };
}
const labSide = (api, r) => `<div class="blk stepc"><h3><i>?</i>ตัดสถานีแล้วของเสียหลุดไหม</h3><p>เลือกของเสียหนึ่งแบบ แล้วเปิดหรือตัดสถานี บอร์ดจะหยุดที่สถานีแรกที่จับได้เต็ม (●) สถานีที่จับได้บางส่วน (◐) ขึ้นเครื่องหมาย ? ถ้าทั้งแถวว่าง บอร์ดเสียจะหลุดไปถึงลูกค้า</p></div>
  <div class="blk"><div class="result">${r || `ของเสีย: <b>${DEFN[row]}</b> อยู่ในแถว <b>${MX[row][0]} ${MX[row][1]}</b>`}</div></div>`;
function clear(api) { COL.forEach((_, j) => badge(api, j, '')); stOn(api, -1); api.chip(null); tag(api, 'บอร์ด'); place(api, -1); api.qa('.x20-tr').forEach(e => { e.style.opacity = 0; }); api.q('#st4').classList.remove('pwr'); }
function labEnter(api) { clear(api); calm(api); stState(api); mxDraw(api, {row}); labCard(api); logReset(api, 'กดปล่อยบอร์ด'); api.side(labSide(api)); }

TDX.add({
  id: 'b1-20',
  title: 'structural test กับ functional test',
  sub: 'ทุกสถานีตอบหนึ่งในสองคำถาม คือประกอบถูกไหม หรือทำงานไหม ถ้าดู coverage matrix เป็น ก็จะรู้ว่า **ของเสียแบบไหนยังไม่มีสถานีไหนจับ** ก่อนที่มันจะหลุดไปถึงลูกค้า',
  cap: 'ไลน์ห้าสถานีกับ coverage matrix ตัวอย่างจากหน้า 20 ของจริงต้องคิดจากบอร์ดจริง',
  alt: 'ห้าสถานี AOI AXI ICT BScan FCT บนสายพาน และ coverage matrix 8 แถว 5 คอลัมน์',
  view: [1040, 600],
  css: `
#scene .st.off{opacity:.28}
#scene .x20-rib{fill:none;stroke:var(--fs);stroke-width:2}
#scene .x20-kd{font:600 12px var(--mono)}#scene .x20-kd.s{fill:var(--g)}#scene .x20-kd.f{fill:var(--yink)}
#scene .st.pwr .x20-pw{fill:var(--r)}
#scene .x20-tr{fill:var(--g);opacity:0}
#scene .x20-card{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x20-mt{font:600 13px var(--sans);fill:var(--ink2)}
#scene .x20-ch{font:600 12.5px var(--mono);fill:var(--blue)}#scene .x20-ch.off{fill:var(--line);text-decoration:line-through}#scene .x20-ch.hi{fill:var(--yink)}
#scene .x20-row rect{fill:transparent}#scene .x20-row.hi rect{fill:var(--ysoft)}#scene .x20-row.empty rect{fill:var(--rsoft)}
#scene .x20-rl{font:500 12.5px var(--sans)}#scene .x20-row.empty .x20-rl,#scene .x20-row.empty .x20-sc{fill:var(--r);font-weight:700}
#scene .x20-sc{font:600 12.5px var(--mono)}
#scene .x20-f{fill:var(--g);stroke:var(--g)}#scene .x20-h{fill:var(--pan);stroke:var(--y);stroke-width:1.6}#scene .x20-hf{fill:var(--y)}#scene .x20-n{fill:var(--pan);stroke:var(--line);stroke-width:1.4}
#scene .x20-f.off,#scene .x20-h.off,#scene .x20-hf.off,#scene .x20-n.off{opacity:.15}
#scene .x20-bar0{fill:var(--line2)}#scene .x20-bar{fill:var(--blue);transition:width .3s}
#scene .x20-cust{font:600 13px var(--sans);fill:var(--r)}
#scene .x20-mc.ft{fill:light-dark(#eef0f1,#545a62)}#scene .x20-mc.fl{fill:light-dark(#dadde0,#464b52)}#scene .x20-mc.fr{fill:light-dark(#c5c9ce,#3a3e44)}#scene .x20-mc{stroke:#5d636b}
#scene .x20-win{fill:#1b2530;stroke:#3a4550;stroke-width:1.2;opacity:.9}
#scene .x20-dkp{fill:#3b4048;stroke:#24282d}
#scene .x20-warn{fill:var(--y);stroke:#1c1e22;stroke-width:1}
#scene .x20-cam.ft,#scene .x20-cam.fl,#scene .x20-cam.fr{fill:#2b2e34;stroke:#121417}
#scene .x20-lens{fill:#4a90c8;stroke:#121417}
#scene .st.blink .x20-xl{fill:#ff6a3d}
#scene .x20-fxb.ft{fill:light-dark(#5a5e66,#4b4f57)}#scene .x20-fxb.fl{fill:#3f434a}#scene .x20-fxb.fr{fill:#33363c}#scene .x20-fxb{stroke:#1c1e22}
#scene .x20-post.ft,#scene .x20-post.fl,#scene .x20-post.fr{fill:#c9ced4;stroke:#6b7078}
#scene .x20-plate.ft{fill:#45484f}#scene .x20-plate.fl{fill:#33363c}#scene .x20-plate.fr{fill:#2a2c31}#scene .x20-plate{stroke:#16181b}
#scene .x20-mat.ft{fill:light-dark(#9fb3c1,#3d505d)}#scene .x20-mat.fl{fill:light-dark(#d9dde2,#2f353c)}#scene .x20-mat.fr{fill:light-dark(#c3c8cf,#262b31)}
#scene .x20-jt.ft,#scene .x20-jt.fl,#scene .x20-jt.fr{fill:#2b2e34;stroke:#121417}
#scene .x20-pcb.ft{fill:#2f8a57;stroke:#165c35}#scene .x20-pcb.fl,#scene .x20-pcb.fr{fill:#1f5a3a;stroke:#165c35}
#scene .x20-chip.ft,#scene .x20-chip.fl,#scene .x20-chip.fr{fill:#1d2433;stroke:#0d1018}
#scene .x20-mon{fill:#26292f;stroke:#111317}
#scene .x20-rib{stroke:#9aa1a9;stroke-width:3}
#scene .x20-rack.ft{fill:#3b3f46}#scene .x20-rack.fl{fill:#2c2f35}#scene .x20-rack.fr{fill:#23262b}#scene .x20-rack{stroke:#121417}
#scene .x20-unit{fill:#4b5058;stroke:#1a1c20;stroke-width:1}
#scene .x20-boxc.ft{fill:#d8b07a}#scene .x20-boxc.fl{fill:#c69a5e}#scene .x20-boxc.fr{fill:#b0854c}#scene .x20-boxc{stroke:#7a5524}
#scene .x20-pad{fill:#d9a93a;stroke:#8a6a12;stroke-width:.6}
#scene .x20-silk{fill:none;stroke:#f4f4ef;stroke-width:1}
#scene .x20-pin1{fill:#f4f4ef}
#scene .x20-ring{fill:none;stroke:var(--y);stroke-width:3;pointer-events:none}
#scene .x20-dot{fill:var(--y);stroke:#8a6200;stroke-width:1.2;pointer-events:none}
#scene .x20-scan{fill:none;stroke:var(--y);stroke-width:3;pointer-events:none}
.x20-venn{display:flex;justify-content:center;padding:4px 16px 10px}
.x20-venn span{width:150px;height:110px;border-radius:50%;border:2px solid;display:grid;place-items:center;text-align:center;font:600 14px var(--mono);line-height:1.3}
.x20-venn span small{font:400 12.5px var(--sans);color:var(--ink2)}
.x20-venn .s{border-color:var(--blue);margin-right:-30px}.x20-venn .f{border-color:var(--yink)}
.x20-venn .s.on{background:color-mix(in srgb,var(--blue) 16%,transparent)}.x20-venn .f.on{background:color-mix(in srgb,var(--y) 22%,transparent)}
.x20-w input{width:56px;height:34px;border:1px solid var(--line);background:var(--soft);padding:0 6px;font:500 14px var(--mono);color:var(--ink)}
.x20-w td:first-child{width:auto!important;color:var(--ink)!important;font-family:var(--sans)!important}
.x20-big{font:600 28px/1.25 var(--mono);padding:8px 16px 6px;color:var(--blue)}
.x20-big small{display:block;font:500 13px var(--sans);color:var(--ink2)}
.x20-hot{color:var(--r)}
`,
  steps: [
    {t: 'สองคำถามของการทดสอบ',
      photos: [{f: 'pcb_test_fixture.jpg', t: 'ภาพวาดของ fixture แบบ ICT แผ่นสีเข้มด้านบนกดบอร์ดสีเขียวลงบนเข็มสีทองแถวล่าง ตอนนี้บอร์ดยังไม่ได้จ่ายไฟ'}, {f: 'test_pad.jpg', t: 'ดูวงแดงที่ลูกศรชี้ จุดกลมสีเงินนี้คือ test pad ที่เข็มของ ICT ลงมาแตะ'}],
      say: [
        "ทุกสถานีทดสอบในโรงงานพยายามตอบหนึ่งในสองคำถาม คำถามแรกคือ บอร์ดประกอบถูกไหม คำถามที่สองคือ บอร์ดทำงานไหม",
        "การทดสอบที่ถามว่าประกอบถูกไหม เรียกว่า structural test มันหาของเสียจากการผลิต เช่น ชิ้นหาย ใส่ชิ้นผิดค่า กลับขั้ว ขาลัดกัน หรือขาลอย",
        "ดูบอร์ดที่วิ่งไปหยุดที่สถานี ICT แผ่นกดด้านบนกำลังกดลง ให้เข็มแตะจุดทดสอบบนบอร์ด ตอนนี้บอร์ดยังไม่ได้จ่ายไฟ",
        "ICT วัดแล้วบอกได้ตรง ๆ ว่าตัวต้านทาน R45 ผิดค่า ช่างจึงรู้ทันทีว่าต้องเปลี่ยนชิ้นไหน",
        "การทดสอบที่ถามว่าทำงานไหม เรียกว่า functional test มันจ่ายไฟจริง ให้บอร์ดทำงานจริง แล้วดูว่าตรงสเปกไหม",
        "ดูที่สถานี FCT ไฟสีแดงด้านบนติด แปลว่าจ่ายไฟ 12 โวลต์แล้ว จุดสีเขียวที่วิ่งออกไปคือข้อมูลที่ยิงผ่านพอร์ต",
        "FCT บอกได้ว่าพอร์ต 3 ไม่ผ่าน แต่บอกไม่ได้ว่าชิ้นไหนบนบอร์ดเป็นต้นเหตุ ต้องไล่หาต่อเอง",
        "สิ่งที่ต้องจำคือ structural ถามว่าประกอบถูกไหมและมักชี้ชิ้นได้ ส่วน functional ถามว่าทำงานไหมแต่มักบอกได้แค่อาการ"],
      p: '`structural test` ถามว่า **ประกอบถูกไหม** มักตรวจตอนยังไม่จ่ายไฟ และมักชี้ได้ถึงชิ้นหรือเส้นที่ผิด ส่วน `functional test` ถามว่า **บอร์ดทำงานไหม** จ่ายไฟจริง รันจริง แต่มักบอกได้แค่อาการ ไม่รู้ว่าชิ้นไหนเสีย',
      kv: [['structural จับ', 'ชิ้นหาย ผิดค่า กลับขั้ว ขาลัด ขาลอย'], ['functional บอก', 'อาการ หรือขั้นที่ล้มเหลว'], ['ประกาศงาน', 'งาน TD ของ Celestica มักระบุงานวาง test strategy แบบ structural หรือ functional ตามตำแหน่งงาน']],
      mis: ['FCT ผ่านแล้วคิดว่า **บอร์ดไม่มีของเสีย** ทั้งที่ตัวเก็บประจุหายไปหนึ่งตัวก็ยังผ่าน FCT ได้ แล้วไปพังที่ลูกค้า'],
      q: {q: 'บอร์ดไม่จ่ายไฟ แต่สถานีบอกได้ว่า R45 ผิดค่า นี่คือการทดสอบแบบไหน', o: ['structural test', 'functional test', 'burn-in'], a: 0, w: 'structural test ถามว่าประกอบถูกไหม มักวัดตอนไม่จ่ายไฟ และชี้ได้ถึงชิ้นที่ผิด'}},
    {t: 'สถานีไหนเป็นแบบไหน',
      photos: [{f: 'aoi_machine.jpg', t: 'ภาพวาดของเครื่อง AOI แถวกล้อง CCD เรียงอยู่เหนือสายพาน ส่วนกล้อง Review Camera ด้านซ้ายใช้ถ่ายซ้ำจุดที่สงสัย'}, {f: 'jtag_header.jpg', t: 'ดูหัวต่อเข็มสีดำที่มีป้าย JTAG1 มุมซ้ายล่างของบอร์ด สาย boundary scan เสียบตรงนี้เพื่อสั่งให้ชิปขับและอ่านขาตัวเอง'}],
      say: [
        "ในไลน์ผลิตมีหลายสถานี บอร์ดจะเดินผ่านจากซ้ายไปขวาตามลำดับที่โรงงานทั่วไปมักวาง",
        "สถานีแรกคือ AOI ใช้กล้องถ่ายผิวบอร์ดแล้วเทียบกับแบบ มันไม่แตะบอร์ดเลย แต่มองไม่เห็นขาที่อยู่ใต้ชิป BGA เพราะตัวชิปบังไว้",
        "สถานีที่สองคือ AXI ใช้เอกซเรย์ส่องทะลุ จึงเห็นลูกบัดกรีใต้ BGA ได้ แต่ไม่รู้ว่าชิ้นส่วนมีค่าถูกหรือผิด",
        "สถานีที่สามคือ ICT ใช้เข็มแตะจุดทดสอบ วัดค่า R และ C และหาขาลัดขาลอย แต่จุดไหนไม่มีที่ให้เข็มแตะก็วัดไม่ได้",
        "สถานีที่สี่คือ boundary scan ให้ชิปขับและอ่านขาของตัวเอง ใช้ตรวจเส้นที่เข็มแตะไม่ถึง",
        "สี่สถานีแรกเป็นแบบ structural สังเกตป้ายสีเขียวใต้ชื่อ ส่วนสถานีสุดท้ายคือ FCT เป็นแบบ functional มีป้ายสีเหลือง",
        "สิ่งที่ต้องจำคือ ทุกสถานีมีสิ่งที่มองไม่เห็น โรงงานจึงต้องใช้หลายสถานีช่วยกัน"],
      p: '`AOI` `AXI` `ICT` และ `boundary scan` เป็น structural เพราะดูว่าชิ้นส่วนและจุดต่อถูกไหม ส่วน `FCT` system test และ burn-in เป็น functional **แต่ละสถานีมีสิ่งที่มองไม่เห็น** จึงต้องมีหลายสถานีช่วยกัน',
      kv: [['AOI', 'กล้องดูผิวบอร์ด มองไม่เห็นขาใต้ BGA'], ['AXI', 'เอกซเรย์ส่องใต้ BGA แต่ไม่รู้ค่าของชิ้น'], ['ICT', 'เข็มแตะ test pad จุดไหนไม่มี pad ก็วัดไม่ได้'], ['FCT', 'จ่ายไฟให้ทำงานจริง แต่ชี้ชิ้นที่เสียไม่ได้ตรง ๆ']],
      mis: ['ICT fail แล้วเอาไปรัน FCT ต่อ ทำให้ **หาสาเหตุยากขึ้น** เพราะ FCT ชี้ชิ้นไม่ได้'],
      q: {q: 'ขาใต้ชิป BGA ลอย สถานีไหนมองไม่เห็นแน่ ๆ', o: ['AOI', 'AXI', 'boundary scan'], a: 0, w: 'AOI ใช้กล้องดูผิวบอร์ด ขาใต้ BGA ถูกตัวชิปบังอยู่ จึงต้องใช้ AXI หรือ boundary scan'}},
    {t: 'test coverage วัดด้วย PCOLA/SOQ',
      photos: [{f: 'pcb_silkscreen_designators.jpg', t: 'บอร์ดเปล่าที่ยังไม่ใส่ชิ้น ดูกรอบสีขาวของ U3 U4 U5 ที่มีรอยบากด้านซ้าย และชื่อ C R D ทุกตัว นี่คือสิ่งที่ข้อ P C และ O เอาไว้เทียบ'}],
      say: [
        "test coverage คือคำตอบของคำถามว่า ของเสียทั้งหมดที่อาจเกิดบนบอร์ด เราจับได้กี่ส่วน",
        "เพื่อให้ทุกสถานีเทียบกันได้ เราใช้คำถามชุดเดียวกันแปดข้อ ห้าข้อแรกถามเรื่องชิ้นส่วน เรียกว่า PCOLA",
        "P คือมีชิ้นไหม C คือถูกตัวถูกค่าไหม O คือหันถูกทางไหม L คือทำงานไหม และ A คือวางตรงตำแหน่งไหม",
        "อีกสามข้อถามเรื่องจุดต่อ เรียกว่า SOQ คือขาลัดกันไหม ขาลอยไหม และบัดกรีดีไหม",
        "ดูตารางมุมซ้ายล่าง คอลัมน์ที่ไฮไลต์คือสถานีที่กำลังคิดคะแนน วงกลมเต็มได้หนึ่งคะแนน ครึ่งวงได้ครึ่งคะแนน วงว่างได้ศูนย์",
        "ตัวอย่างเช่น ถ้าสถานีหนึ่งจับข้อ P ได้เต็ม และจับข้อ C ได้ครึ่งเดียว สองข้อนี้รวมกันได้ 1.5 คะแนน ถ้าน้ำหนักเท่ากันก็เฉลี่ยได้ 0.75",
        "เราใส่น้ำหนักให้แต่ละข้อได้ แล้วรวมเป็นเปอร์เซ็นต์ของทั้งบอร์ด ลองแก้น้ำหนักในการ์ดซ้ายล่างแล้วดูตัวเลขเปลี่ยน",
        "สิ่งที่ต้องจำคือ coverage นับจากของเสียทั้งหมดที่อาจเกิด ไม่ใช่นับเฉพาะสิ่งที่เครื่องตรวจได้"],
      p: '`test coverage` คือของเสียที่ **อาจเกิดได้ทั้งหมด** บนบอร์ด ถูกจับได้กี่ส่วน PCOLA ถามเรื่องชิ้นส่วนห้าข้อ และ SOQ ถามเรื่องจุดต่อสามข้อ **แต่ละข้อได้ 1.0 ถ้าจับได้ 0.5 ถ้าจับได้บางส่วน และ 0 ถ้าจับไม่ได้** แล้วถ่วงน้ำหนักรวมเป็นทั้งบอร์ด',
      kv: [['PCOLA', 'Presence Correctness Orientation Live Alignment'], ['SOQ', 'Shorts Opens Quality'], ['ภาษาเดียวกัน', 'ทุกสถานีใช้แปดคำถามเดียวกัน จึงเอามาเทียบกันได้'], ['ประกาศงาน DFT ของ Celestica', 'ระบุให้ทำ coverage model ทั้ง structural และ functional เทียบกับ `MTRS` และยืนยัน coverage จริงบน fixture ตัวแรก']],
      mis: ['เห็น coverage 95% แล้วไม่ถามว่า **อีก 5% คืออะไร** และมีสถานีไหนจับแทน'],
      q: {q: 'สถานีหนึ่งจับข้อ P ได้เต็ม และจับข้อ C ได้บางส่วน ถ้าน้ำหนักเท่ากัน สองข้อนี้ได้คะแนนเฉลี่ยเท่าไร', o: ['0.5', '0.75', '1.0'], a: 1, w: 'P ได้ 1.0 และ C ได้ 0.5 รวมเป็น 1.5 หารสองข้อได้ 0.75'}},
    {t: 'coverage matrix',
      photos: [{f: 'xray_bga_joint.jpg', t: 'ภาพเอกซเรย์จาก AXI จุดสีเทาแต่ละจุดคือลูกบัดกรีใต้ชิป BGA ที่ดีต้องกลม ขนาดเท่ากัน และห่างเท่ากัน ถ้าตัด AXI ออกก็ไม่มีใครเห็นภาพนี้'}],
      say: [
        "เมื่อเอาคะแนนของทุกสถานีมาวางรวมกัน จะได้ตารางที่เรียกว่า coverage matrix แถวคือคำถาม คอลัมน์คือสถานี",
        "สำหรับแต่ละแถว เราดูว่ามีสถานีไหนตอบได้ดีที่สุด ตอนนี้ครบห้าสถานี ทุกแถวยังมีคนตอบ",
        "ดูสถานี AXI ที่จางลง เราตัดมันออก แถว Q ที่ถามว่าบัดกรีดีไหม เหลือแค่ AOI ที่ตอบได้ครึ่งเดียว",
        "ต่อมาตัด AOI ออกด้วย ดูแถว A ที่ถามว่าวางตรงไหม ตอนนี้กลายเป็นสีแดงและเขียนว่าหลุด เพราะไม่มีสถานีไหนเหลือที่ตอบคำถามนี้ได้",
        "บอร์ดที่มีชิ้นวางเบี้ยวจึงเดินผ่านทุกสถานีที่เหลือได้หมด แล้วไปถึงกล่องลูกค้าที่ปลายสายพาน",
        "ตัวเลข coverage รวมอาจยังดูสูง แต่แถวที่ว่างแถวเดียวก็พอให้ของเสียแบบนั้นหลุดได้",
        "สิ่งที่ต้องจำคือ ก่อนตัดสถานีเพื่อลดเวลา ต้องดู matrix ทีละแถวว่าแถวไหนจะว่าง"],
      p: 'coverage matrix ใช้แถวเป็นคำถาม และคอลัมน์เป็นสถานี **ถ้าแถวไหนว่างทั้งแถว แปลว่าของเสียแบบนั้นหลุดได้** เวลาจะตัดสถานีออกเพื่อลดเวลา จึงต้องดู matrix ก่อนว่าแถวไหนจะว่าง',
      kv: [['●', 'จับได้ 1.0'], ['◐', 'จับได้บางส่วน 0.5'], ['○', 'จับไม่ได้ 0'], ['ทั้งสองแบบ', 'ต้องมีทั้ง structural และ functional เพื่อตรวจแต่ละช่วงของการประกอบ']],
      mis: ['ตัดสถานีออกเพื่อลดเวลา **โดยไม่ดู matrix** ว่าแถวไหนจะว่าง', 'เห็น coverage รวมยังสูง แล้วไม่ดูทีละแถว ทั้งที่แถวว่างแถวเดียวก็ทำให้ของเสียแบบนั้นหลุดได้'],
      q: {q: 'ถ้าตัด AOI กับ AXI ออก แถว A วางตรงไหม จะเป็นอย่างไร', o: ['ยังจับได้เต็มที่ ICT', 'ว่างทั้งแถว ชิ้นที่วางเบี้ยวหลุดได้', 'FCT จับแทนได้เต็ม'], a: 1, w: 'ใน matrix ตัวอย่าง มีแค่ AOI กับ AXI ที่ตอบคำถามนี้ได้ ตัดทั้งคู่แล้วแถวนี้ก็ว่าง'}}
  ],
  draw(api) {
    I = api.iso(26, 330, 104);
    const {poly, pts, P, box} = I, w = .45, f = v => v.toFixed(1);
    let s = I.grid(-3, 27, -5, 4);
    s += poly([[-2, -w, 0], [25, -w, 0], [25, w, 0], [-2, w, 0]], 'belt') + `<polyline class="rail" points="${pts([[-2, 0], [25, 0]])}"/>`;
    s += COL.map((_, j) => machine(j)).join('');
    // customer box at the end of the line
    s += box(24.2, -1.0, 0, 1.6, 1.6, 1.2, 'x20-boxc') + I.text(25, 0, 1.6, 'ลูกค้า', 'x20-cust', -18);
    for (let k = 0; k < 4; k++) s += `<circle class="x20-tr" id="x20t${k}" r="4.5"/>`;
    s += `<g id="x20mx" transform="translate(30,268)"></g><g transform="translate(30,268)"><rect id="x20scan" class="x20-scan" x="-2" y="22" width="40" height="22" style="opacity:0"/></g>`;
    const rel = a => pts(a).replace(/(-?\d+\.\d),(-?\d+\.\d)/g, (m, x, y) => `${f(+x - 330)},${f(+y - 104)}`);
    const sq = (x, y, r, z = .13) => [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]];
    const pads = [[-.6, -.3], [-.6, 0], [-.6, .3], [.6, -.3], [.6, 0], [.6, .3], [0, -.34], [0, .34]].map(([x, y]) => `<polygon class="x20-pad" points="${rel(sq(x, y, .045))}"/>`).join('');
    const [p1x, p1y] = P(-.17, -.12, .16);
    s += `<g id="board"><polygon class="pcb" points="${rel([[-.75, -.42, .12], [.75, -.42, .12], [.75, .42, .12], [-.75, .42, .12]])}"/><polygon class="x20-silk" points="${rel(sq(0, 0, .3))}"/>${pads}<polygon class="ic" points="${rel([[-.25, -.2, .14], [.25, -.2, .14], [.25, .2, .14], [-.25, .2, .14]])}"/><circle class="x20-pin1" cx="${f(p1x - 330)}" cy="${f(p1y - 104)}" r="1.8"/><g class="tag"><rect x="-34" y="-46" width="68" height="22" rx="4"/><text x="0" y="-30.5" text-anchor="middle">บอร์ด</text></g></g>`;
    s += '<circle id="x20ring" class="x20-ring" r="14" style="opacity:0"/><circle id="x20dot" class="x20-dot" r="4.5" style="opacity:0"/>';
    return s;
  },
  before(api, k) {
    clear(api); calm(api); FOCUS = 'board'; SCAN = null; TOK++; logReset(api, 'กด PLAY ให้บอร์ดเริ่มเดิน');
    on = [true, true, true, true, true]; stState(api);
    if (k === 2) mxDraw(api, {col: colPick});
    if (k === 3) covB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const at = async (i, fn) => { await waitLine(api, i); await fn(); };
    const arrive = async j => { await moveTo(api, SX(j)); stOn(api, j); };
    const pass = j => { badge(api, j, 'ok'); api.log([COL[j], KIND[j] === 's' ? 'ประกอบถูกไหม' : 'ทำงานไหม', api.res('PASS', 'ok')]); };
    const script = async () => {
      if (k === 0) {
        await at(2, async () => { tag(api, 'R45 ผิด', 'bad'); await arrive(2); chipAt(api, 2, 'ไม่จ่ายไฟ เข็มแตะแล้ววัด R45'); });
        await at(3, async () => { badge(api, 2, 'bad'); api.log(['ICT', 'ประกอบถูกไหม', api.res('FAIL R45 ผิดค่า', 'bad')]); chipAt(api, 2, 'structural ชี้ได้ว่า R45 ผิด', 'bad'); });
        await at(4, async () => { tag(api, 'พอร์ต 3', 'bad'); await arrive(4); chipAt(api, 4, 'จ่ายไฟ 12 V แล้วรัน traffic'); });
        await at(6, async () => { badge(api, 4, 'bad'); api.log(['FCT', 'ทำงานไหม', api.res('FAIL พอร์ต 3', 'bad')]); chipAt(api, 4, 'functional บอกว่าพอร์ต 3 ไม่ผ่าน แต่ไม่รู้ว่าชิ้นไหนเสีย', 'may'); });
      }
      if (k === 1) {
        for (let j = 0; j < 5; j++) await at(j + 1, async () => { if (j) pass(j - 1); await arrive(j); tab = j; cardTable(api); chipAt(api, j, ST[j].how); });
        await at(6, async () => { pass(4); await moveTo(api, 25.5); });
      }
      if (k === 2) {
        const col = j => { colPick = j; cardScore(api); mxDraw(api, {col: j}); stOn(api, j); chipAt(api, j, `${COL[j]} สถานีเดียวได้ ${pct(cover(r => MX[r][2][j]))}`); };
        await at(4, async () => col(0));
        await at(6, async () => { col(2); await api.sleep(2600); col(4); });
      }
      if (k === 3) {
        on = [true, true, true, true, true]; stState(api); cardMatrix(api); covB(api);
        await at(0, async () => chipAt(api, 1, 'ครบห้าสถานี ไม่มีแถวว่าง'));
        await at(2, async () => { on[1] = false; stState(api); cardMatrix(api); covB(api); chipAt(api, 1, 'ตัด AXI แถว Q บัดกรีดีไหม เหลือแค่บางส่วน', 'may'); });
        await at(3, async () => { on[0] = false; stState(api); cardMatrix(api); covB(api); mxDraw(api, {row: 4}); chipAt(api, 0, 'ตัด AOI ด้วย แถว A วางตรงไหม ว่างทั้งแถว', 'bad'); tag(api, 'วางเบี้ยว', 'bad'); });
        await at(4, async () => {
          for (let j = 0; j < 5; j++) { await moveTo(api, SX(j)); if (on[j]) { stOn(api, j); badge(api, j, 'ok'); } }
          await moveTo(api, 25); chipAt(api, 4, 'ชิ้นเบี้ยวหลุดถึงลูกค้า', 'bad');
        });
      }
    };
    await Promise.all([script(), ambient(api)]);
    stOn(api, -1); api.chip(null);
  },
  // each sentence: the thing it names lights up or starts working at that moment
  cue(api, step, i) {
    const F = {
      0: ['board', 'board', 2, 2, 'board', 4, 4, 'board'],
      1: ['board', 0, 1, 2, 3, 4, 'board'],
      2: ['bar', null, null, null, null, null, 'bar', 'bar'],
      3: [null, null, 1, 0, 'board', 'bar', null],
      lab: ['board', 'cust', 0, null]
    }[step];
    if (!F) return;
    FOCUS = F[i] === undefined ? FOCUS : F[i];
    const S = {
      2: [{rows: ALL}, {rows: [0, 1, 2, 3, 4]}, {rows: [0, 1, 2, 3, 4]}, {rows: [5, 6, 7]}, {col: 0}, {rows: [0, 1]}, {col: 2}, {rows: ALL}],
      3: [{rows: ALL}, {rows: ALL}, {rows: [7]}, {rows: [4]}, {rows: [4]}, null, {rows: ALL}],
      lab: [{rows: [row]}, null, {rows: [4]}, {rows: [row]}]
    }[step];
    SCAN = S ? S[i] : null;
    if (step === 0 && i === 0) sweep(api, [0, 1, 2, 3, 4], 2600);
    if (step === 0 && i === 1) sweep(api, [0, 1, 2, 3], 2600);
    if (step === 0 && i === 7) sweep(api, [2, 4], 1800);
    if (step === 1 && i === 0) sweep(api, [0, 1, 2, 3, 4], 2600);
    if (step === 1 && i === 5) sweep(api, [0, 1, 2, 3, 4], 3000);
    if (step === 2 && i === 5) chipAt(api, 0, 'P ได้ 1.0 + C ได้ 0.5 = 1.5 เฉลี่ย 0.75');
    if (step === 3 && i === 1) sweep(api, [0, 1, 2, 3, 4], 2600);
    if (step === 3 && i === 6) sweep(api, [0, 1, 2, 3, 4], 2600);
    if (step === 'lab') { if (i === 2) sweep(api, [0, 1], 1800); burst(api, FOCUS); }
  },
  lab: {
    say: [
      "ในโหมดนี้ คุณเลือกของเสียให้บอร์ดหนึ่งแบบ แล้วเลือกว่าจะเปิดหรือตัดสถานีไหน",
      "กดปล่อยบอร์ด แล้วดูว่าบอร์ดหยุดที่สถานีไหน หรือหลุดไปถึงลูกค้า",
      "ลองเลือกชิ้นวางเบี้ยว แล้วตัด AOI กับ AXI ออก จากนั้นลองเปิดกลับมาทีละตัว",
      "ดูแถวที่ไฮไลต์ใน coverage matrix ไปพร้อมกัน แถวไหนว่าง ของเสียแบบนั้นหลุด"],
    name: 'ตัดสถานีเอง', run: 'ปล่อยบอร์ด',
    photos: [{f: 'aoi_machine.jpg', t: 'ชิ้นที่วางเบี้ยวมักถูกจับที่เครื่องแบบนี้ กล้อง CCD เรียงแถวเหนือสายพานถ่ายผิวบอร์ดทั้งแผ่น ถ้าตัด AOI ออกก็ไม่มีกล้องดูเรื่องนี้'}],
    enter: labEnter,
    async go(api) {
      TOK++; calm(api); clear(api); stState(api); mxDraw(api, {row}); logReset(api, ''); api.side(labSide(api));
      tag(api, DEFN[row], 'bad');
      const cells = MX[row][2], may = [];
      let caught = -1;
      for (let j = 0; j < 5; j++) {
        await moveTo(api, SX(j));
        if (!on[j]) { api.log([COL[j], 'ตัดออกแล้ว', api.res('ไม่ได้ตรวจ', 'done')]); continue; }
        stOn(api, j);
        if (j === 2) await press(api); else if (j === 4) await power(api, 900); else await api.sleep(700);
        if (cells[j] === F) { caught = j; badge(api, j, 'bad'); api.log([COL[j], `${MX[row][0]} ${MX[row][1]}`, api.res('FAIL', 'bad')]); chipAt(api, j, `${COL[j]} จับได้: ${DEFN[row]}`, 'bad'); break; }
        if (cells[j] === H) { may.push(COL[j]); badge(api, j, 'may'); api.log([COL[j], `${MX[row][0]} ${MX[row][1]}`, api.res('อาจจับได้', 'may')]); chipAt(api, j, 'จับได้บางกรณี', 'may'); await api.sleep(900); }
        else { badge(api, j, 'ok'); api.log([COL[j], `${MX[row][0]} ${MX[row][1]}`, api.res('PASS', 'ok')]); }
      }
      if (caught < 0) { await moveTo(api, 25); chipAt(api, 4, may.length ? 'อาจหลุดถึงลูกค้า' : 'หลุดถึงลูกค้า', 'bad'); }
      await api.sleep(300); stOn(api, -1);
      const r = caught >= 0
        ? `<b class="bad">จับได้ที่ ${COL[caught]}</b>${KIND[caught] === 's' ? ' เป็นสถานี structural จึงชี้ได้ถึงชิ้นหรือเส้นที่ผิด' : ' เป็นสถานี functional จึงเห็นอาการ แต่ต้องไล่ต่อว่าชิ้นไหนเสีย'}`
        : may.length ? `<b class="may">อาจหลุด</b> มีแค่ ${may.join(' ')} ที่จับได้บางกรณี ไม่มีสถานีไหนจับได้เต็มในแถว ${MX[row][0]} ${MX[row][1]}`
        : `<b class="bad">หลุดถึงลูกค้า</b> แถว ${MX[row][0]} ${MX[row][1]} ว่างทั้งแถว เพราะสถานีที่ตอบคำถามนี้ถูกตัดออก`;
      api.side(labSide(api, r));
    }
  }
});
}
