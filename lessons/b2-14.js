/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 14 ออกเวอร์ชันและให้คนอื่นรีวิว
   Facts: TestBench/handbook/summary2/p14_release.py (MAJOR.MINOR.PATCH, VERSION in every datalog row, git tag -a / push origin tag /
   git tag / git show, PR loop push > PR > review > fix > approve > merge, reviewer table, release checklist, rollback with
   switch --detach and revert, ECO flow, release note FCT v1.3.0 2026-11-28, พลาดบ่อย box).
   Real computation: next version from the change type; review score over a sample diff; checklist results from simulated runs
   (an "always PASS" build is caught only by the known-bad board) and test-time increase vs an agreed limit; rollback choice and
   release-note completeness. Lab: a candidate build with a hidden problem, the learner runs the checks and decides. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}

/* ---------- iso layout: dev laptop, Git server, reviewer, test bench (golden + known-bad), three line stations ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const NET = {
  push: [[1.5, 11.6, .05], [1.5, 9.5, .05], [5.6, 9.5, .05], [5.6, 8.2, .05]],
  pr: [[7.2, 7, .05], [10, 7, .05], [10, 2.4, .05], [12.4, 2.4, .05]],
  bench: [[6.6, 8.2, .05], [6.6, 10.5, .05], [9, 10.5, .05], [9, 11.6, .05]],
  line: [[7.2, 7.6, .05], [14.6, 7.6, .05], [14.6, 7.8, .05], [15, 7.8, .05]]
};
const ST = [0, 1, 2].map(i => 15 + i * 2.5);

/* ---------- flat terminal ---------- */
const TM = {x: 14, y: 12, w: 500, lh: 17, n: 10};
let TL = [], tTok = 0;
const cut = s => s.length > 64 ? s.slice(0, 63) + '…' : s;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x214t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? cut(l.t) : ''; e.setAttribute('class', 'x214-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
function tPush(api, l) { TL.push(typeof l === 'string' ? {t: l} : l); while (TL.length > TM.n) TL.shift(); tRender(api); }
async function tType(api, cmd, out = [], cls = '') {
  const tok = ++tTok, pr = 'dev$';
  tPush(api, {t: pr + ' ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd.slice(0, k); tRender(api); await api.sleep(24); }
  if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; tPush(api, typeof l === 'string' ? {t: l, c: cls} : l); }
}

/* ---------- flat panel on the right ---------- */
const FP = {x: 528, y: 12, w: 498, h: 202};
const PN = {mode: 'none', ver: [1, 2, 0], bump: -1, commits: 4, tags: [[1, 'v1.2.0']], branch: 0, merged: false, prStep: -1, cm: [], ck: [0, 0, 0, 0, 0, 0], roll: -1, eco: -1};
const SEMV = [['MAJOR', 'เปลี่ยนแบบใช้ร่วมของเดิมไม่ได้', 'r'], ['MINOR', 'เพิ่มความสามารถ ของเดิมยังใช้ได้', 'b'], ['PATCH', 'แก้บั๊ก ของเดิมยังใช้ได้', 'g']];
const PRS = ['push', 'เปิด PR', 'พี่รีวิว', 'แก้ตาม', 'อนุมัติ', 'merge'];
const CKL = ['รันกับ golden unit ผ่าน', 'รันกับบอร์ดที่รู้ว่าเสีย ต้อง FAIL', 'datalog เทียบเวอร์ชันเก่า ค่าเท่าเดิม', 'เวลาทดสอบไม่เพิ่มเกินที่ตกลง', 'ผ่านรีวิวและเอกสารอนุมัติ', 'ติด tag แล้ว push tag'];
const ECO = [['ขอเปลี่ยน', 'เหตุผล + ผลกระทบ'], ['ทดสอบ', 'หลักฐานตามเช็กลิสต์'], ['อนุมัติ', 'วิศวกร QA ลูกค้า'], ['ปล่อย', 'เข้าไลน์ แจ้งทุกกะ']];
const DIFF = [
  [40, ' ', 'def test_vout(psu, dmm, sn):', ''],
  [41, '+', '    psu.write("OUTP ON")', 'safe'],
  [42, '+', '    psu.write("CURR 2.0")', 'safe'],
  [43, ' ', '    v = dmm.read_volt()', ''],
  [44, '+', '    while v < 3.20:', 'retry'],
  [45, '+', '        v = dmm.read_volt()', ''],
  [46, '+', '    HI = 3.50   # เดิม 3.47', 'limit'],
  [47, '+', '    LOG = "C:/Users/somchai/log.csv"', 'hard'],
  [48, '+', '    try: save(LOG, sn, v)', ''],
  [49, '+', '    except: pass', 'swallow'],
  [50, ' ', '    psu.write("OUTP OFF")', 'fin']
];
const BUG = {safe: ['ความปลอดภัย', 'เปิดไฟก่อนตั้งขีดจำกัดกระแส ให้ตั้ง CURR ก่อน OUTP ON'], retry: ['การดักผิด', 'retry ไม่มีเพดาน ถ้าไฟไม่ขึ้นจะวนไม่จบ'], limit: ['เกณฑ์', 'เปลี่ยนเกณฑ์จาก 3.47 เป็น 3.50 มีเอกสารรองรับไหม'], hard: ['ค่าตายตัว', 'path ของเครื่องคนเขียนฝังในโค้ด'], swallow: ['การดักผิด', 'error ถูกกลืนเงียบ บันทึกไม่ได้ก็ไม่มีใครรู้'], fin: ['ความปลอดภัย', 'OUTP OFF ไม่อยู่ใน finally ถ้ามี error ไฟจะค้าง']};
function pRender(api) {
  const g = api.q('#x214pn'); if (!g) return;
  const X = FP.x, Y = FP.y; let s = '';
  const tt = t => `<text class="x214-ph" x="${X + 14}" y="${Y + 24}">${t}</text>`;
  if (PN.mode === 'semver') {
    s += tt('เลขเวอร์ชัน MAJOR.MINOR.PATCH');
    s += `<text class="x214-big" x="${X + 30}" y="${Y + 98}">v</text>`;
    PN.ver.forEach((n, i) => { const x = X + 56 + i * 140, on = PN.bump === i; s += `<rect class="x214-vb ${SEMV[i][2]} ${on ? 'on' : ''}" id="x214vb${i}" x="${x}" y="${Y + 46}" width="70" height="66" rx="8"/><text class="x214-big ${SEMV[i][2]}" x="${x + 35}" y="${Y + 94}" text-anchor="middle">${n}</text>${i < 2 ? `<circle cx="${x + 94}" cy="${Y + 100}" r="5" class="x214-dotk"/>` : ''}<text class="x214-ps ${SEMV[i][2]}" x="${x + 35}" y="${Y + 132}" text-anchor="middle">${SEMV[i][0]}</text><text class="x214-ps" x="${x + 35}" y="${Y + 150}" text-anchor="middle">${SEMV[i][1].split(' ')[0]}</text><text class="x214-ps d" x="${x + 35}" y="${Y + 166}" text-anchor="middle">${SEMV[i][1].split(' ').slice(1).join(' ')}</text>`; });
    s += `<text class="x214-ps d" x="${X + 14}" y="${Y + 190}">กฎนี้มาจาก semver.org โรงงานอาจตั้งเลขแบบอื่น ถามพี่</text>`;
  } else if (PN.mode === 'tl') {
    s += tt('ประวัติ commit บน main และ tag');
    const y = Y + 120, x0 = X + 30, dx = 52;
    s += `<line class="x214-main" x1="${x0 - 14}" y1="${y}" x2="${X + FP.w - 16}" y2="${y}"/>`;
    for (let i = 0; i < PN.commits; i++) s += `<circle class="x214-cm" cx="${x0 + i * dx}" cy="${y}" r="9"/>`;
    if (PN.branch) { const bx = x0 + 3 * dx; s += `<path class="x214-br" d="M${bx},${y} C${bx + 20},${y + 40} ${bx + 40},${y + 44} ${bx + 60},${y + 44} L${bx + 60 + (PN.branch - 1) * 46},${y + 44}${PN.merged ? ` C${bx + 80 + (PN.branch - 1) * 46},${y + 44} ${bx + 90 + (PN.branch - 1) * 46},${y} ${bx + 104 + (PN.branch - 1) * 46},${y}` : ''}"/>`; for (let j = 0; j < PN.branch; j++) s += `<circle class="x214-cm br" cx="${bx + 60 + j * 46}" cy="${y + 44}" r="8"/>`; s += `<text class="x214-ps b" x="${bx + 60}" y="${y + 68}">branch ของเรา</text>`; }
    PN.tags.forEach(([i, t]) => { const x = x0 + i * dx, w = 14 + t.length * 8.2; s += `<line class="x214-pole" x1="${x}" y1="${y - 10}" x2="${x}" y2="${y - 56}"/><path class="x214-flag" d="M${x},${y - 56} h${w} l-8,10 l8,10 h-${w}z"/><text class="x214-ft" x="${x + w / 2 - 3}" y="${y - 41}" text-anchor="middle">${t}</text>`; });
    s += `<text class="x214-ps d" x="${X + 14}" y="${Y + 190}">tag คือป้ายชื่อที่ commit ที่ปล่อย ปล่อยแล้วไม่ย้าย</text>`;
  } else if (PN.mode === 'pr') {
    PRS.forEach((t, i) => { const x = X + 10 + i * 81; s += `<rect class="x214-eb ${i === PN.prStep ? 'on' : i < PN.prStep ? 'ok' : ''}" x="${x}" y="${Y + 10}" width="74" height="26" rx="4"/><text class="x214-ps" x="${x + 37}" y="${Y + 28}" text-anchor="middle">${i + 1} ${t}</text>`; });
    DIFF.forEach(([n, m, code, b], i) => { const y = Y + 56 + i * 13.4, c = PN.cm.includes(i); s += `<rect class="x214-dl ${m === '+' ? 'add' : ''} ${c ? 'cm' : ''}" x="${X + 10}" y="${y - 10}" width="${FP.w - 20}" height="13"/><text class="x214-dt d" x="${X + 16}" y="${y}">${n}</text><text class="x214-dt ${m === '+' ? 'g' : ''}" x="${X + 42}" y="${y}">${m} ${E(code)}</text>${c && b ? `<text class="x214-dt r" x="${X + FP.w - 16}" y="${y}" text-anchor="end">${BUG[b][0]}</text>` : ''}`; });
  } else if (PN.mode === 'check') {
    s += tt('เช็กลิสต์ก่อนปล่อย');
    CKL.forEach((t, i) => { const y = Y + 46 + i * 25, v = PN.ck[i]; s += `<rect class="x214-cb ${v > 0 ? 'ok' : v < 0 ? 'bad' : ''}" x="${X + 16}" y="${y}" width="18" height="18" rx="3"/>${v > 0 ? `<path class="x214-tick" d="M${X + 20},${y + 9} l4,5 l7,-10"/>` : v < 0 ? `<path class="x214-x" d="M${X + 20},${y + 4} l10,10 M${X + 30},${y + 4} l-10,10"/>` : ''}<text class="x214-ck ${v < 0 ? 'r' : ''}" x="${X + 44}" y="${y + 14}">${t}</text>`; });
    const all = PN.ck.every(v => v > 0), bad = PN.ck.some(v => v < 0);
    s += `<text class="x214-ph ${all ? 'g' : bad ? 'r' : ''}" x="${X + FP.w - 14}" y="${Y + 24}" text-anchor="end">${all ? 'ครบ ปล่อยได้' : bad ? 'มีข้อไม่ผ่าน ห้ามปล่อย' : 'ครบทุกข้อค่อยปล่อย'}</text>`;
  } else if (PN.mode === 'roll') {
    s += tt('ถอยกลับ แล้วออกเวอร์ชันใหม่');
    const bx = (x, v, t, c, on) => `<rect class="x214-eb ${c} ${on ? 'on2' : ''}" x="${x}" y="${Y + 40}" width="120" height="50" rx="8"/><text class="x214-et ${c === 'bad' ? 'r' : c === 'ok' ? 'g' : 'b'}" x="${x + 60}" y="${Y + 62}" text-anchor="middle">${v}</text><text class="x214-ps" x="${x + 60}" y="${Y + 80}" text-anchor="middle">${t}</text>`;
    s += bx(X + 14, 'v1.2.0', 'ใช้ได้ดี', 'ok', PN.roll === 1) + bx(X + 188, 'v1.3.0', 'ไลน์ fail เพิ่ม', 'bad', PN.roll === 0) + (PN.roll >= 2 ? bx(X + 362, 'v1.3.1', 'revert แล้ว', 'bl', PN.roll === 2) : '');
    s += `<line class="x214-ar" x1="${X + 136}" y1="${Y + 65}" x2="${X + 184}" y2="${Y + 65}"/>`;
    if (PN.roll >= 1) s += `<path class="x214-back" d="M${X + 248},${Y + 92} C${X + 248},${Y + 120} ${X + 74},${Y + 120} ${X + 74},${Y + 94}"/><text class="x214-ps r" x="${X + 161}" y="${Y + 128}" text-anchor="middle">1 วาง v1.2.0 กลับลงสถานี (deploy)</text>`;
    if (PN.roll >= 2) s += `<line class="x214-ar b" x1="${X + 310}" y1="${Y + 65}" x2="${X + 358}" y2="${Y + 65}"/><text class="x214-ps b" x="${X + 422}" y="${Y + 112}" text-anchor="middle">2 แก้ให้ถูก แล้วออกใหม่</text>`;
    ECO.forEach(([h], i) => { const x = X + 14 + i * 120; s += `<rect class="x214-eb ${i === PN.eco ? 'on' : i < PN.eco ? 'ok' : ''}" x="${x}" y="${Y + 150}" width="104" height="34" rx="5"/><text class="x214-ps" x="${x + 52}" y="${Y + 172}" text-anchor="middle">ECO ${i + 1} ${h}</text>${i < 3 ? `<line class="x214-ar" x1="${x + 106}" y1="${Y + 167}" x2="${x + 118}" y2="${Y + 167}"/>` : ''}`; });
  } else s += `<text class="x214-ps d" x="${X + FP.w / 2}" y="${Y + 106}" text-anchor="middle">สิ่งที่เปลี่ยนจะขึ้นตรงนี้</text>`;
  g.innerHTML = s;
}
const setP = (api, o) => { Object.assign(PN, o); pRender(api); };

/* ---------- moving things ---------- */
const M = {push: 0, pr: 0, prBack: 0, bench: 0, line: 0, lineVer: ['v1.2.0', 'v1.2.0', 'v1.2.0'], lamp: ['', ''], lineBad: false};
let ph = 0, nDot = 0;
function dot(api, pt, cls) { const e = api.q('#x214d' + nDot++); if (!e) return; e.setAttribute('class', 'x214-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .0004; nDot = 0;
  const flow = (k, cls, rev) => { const S = P3(NET[k]); for (let j = 0; j < 3; j++) { const t = (ph * 1.5 + j / 3) % 1; dot(api, ptAt(S, rev ? 1 - t : t), cls); } };
  if (M.push) flow('push', 'b');
  if (M.pr) flow('pr', 'y');
  if (M.prBack) flow('pr', 'g', true);
  if (M.bench) flow('bench', 'b');
  if (M.line) flow('line', M.lineBad ? 'r' : 'g');
  for (let i = nDot; i < 18; i++) { const e = api.q('#x214d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x214-dot'); }
  // dev laptop: code lines scroll; reviewer screen cursor; line station status lights blink; Git server LEDs
  for (let i = 0; i < 4; i++) { const e = api.q('#x214cl' + i); if (e) e.style.opacity = (.35 + .65 * Math.abs(Math.sin(ph * 6 + i * .9))).toFixed(2); }
  for (let i = 0; i < 3; i++) { const e = api.q('#x214sl' + i); if (e) e.style.opacity = Math.sin(ph * 30 + i * 2) > 0 ? 1 : .3; }
  for (let i = 0; i < 3; i++) { const e = api.q('#x214led' + i); if (e) e.style.opacity = Math.sin(ph * (23 + i * 7)) > 0 ? 1 : .2; }
  const cur = api.q('#x214cur'); if (cur) cur.style.opacity = Math.sin(ph * 40) > 0 ? 1 : 0;
  const on = api.q('.x214-vb.on, .x214-eb.on, .x214-eb.on2'); if (on) on.style.opacity = (.6 + .4 * Math.abs(Math.cos(ph * 9))).toFixed(2);
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x214-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); api.pan(x); };
const burst = (api, k, ms = 3500) => { M[k] = 1; fire(api.sleep(ms).then(() => { M[k] = 0; })); };
function lamp(api, i, v) { M.lamp[i] = v; const e = api.q('#x214lp' + i), t = api.q('#x214lt' + i); if (e) e.setAttribute('class', 'x214-lamp ' + (v === 'PASS' ? 'ok' : v === 'FAIL' ? 'bad' : '')); if (t) t.textContent = v || '...'; }
function lineVer(api, v, bad) { M.lineVer = [v, v, v]; M.lineBad = !!bad; for (let i = 0; i < 3; i++) { const t = api.q('#x214sv' + i); if (t) t.textContent = v; const l = api.q('#x214sl' + i); if (l) l.setAttribute('class', 'x214-sled ' + (bad ? 'bad' : 'ok')); } }
function resetScene(api) { Object.assign(M, {push: 0, pr: 0, prBack: 0, bench: 0, line: 0}); lamp(api, 0, ''); lamp(api, 1, ''); lineVer(api, 'v1.2.0', false); hp(api, []); api.chip(null); }

/* ---------- card B per step ---------- */
function datalogB(api, ver, n) {
  const rows = [['SW8A1234567', 'VOUT_3V3', '3.301'], ['SW8A1234568', 'VOUT_3V3', '3.298'], ['SW8A1234569', 'VOUT_3V3', '3.305']];
  api.cardB('datalog ทุกแถวมี sw_ver', 'ชื่อคอลัมน์และค่าเป็นตัวอย่าง', `<div class="mes"><table><thead><tr><th>serial</th><th>step</th><th>value</th><th>sw_ver</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${i === n - 1 ? 'new' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${i < n ? `<b>${E(ver)}</b>` : '<span class="x214-dim">ยังไม่เขียน</span>'}</td></tr>`).join('')}</tbody></table></div><p class="defnote" style="margin:10px 16px">บอร์ดเสียทีหลังจะรู้ว่าทดสอบด้วยเวอร์ชันไหน</p>`);
}
const RVT = [['เกณฑ์', 'เปลี่ยนค่าไหน มีเอกสารรองรับไหม หน่วยถูกไหม'], ['ความปลอดภัย', 'ตั้งขีดจำกัดกระแสก่อนเปิดไฟ ปิดไฟใน finally'], ['การดักผิด', 'retry มีเพดาน error ไม่ถูกกลืนเงียบ'], ['ค่าตายตัว', 'ชื่อเครื่อง path รหัสผ่าน ไม่ฝังในโค้ด'], ['หลักฐาน', 'รันจริงแล้ว แนบ datalog หรือ log'], ['ขนาด', 'PR เล็ก อ่านจบใน 15 นาที รีวิวได้ละเอียดกว่า']];
function reviewB(api, on) {
  api.cardB('ผู้รีวิวมักดูอะไร', 'จากหน้าในเล่ม', `<div class="mes"><table><tbody>${RVT.map(r => `<tr class="${on === r[0] ? 'new' : ''}"><td class="x214-k">${r[0]}</td><td>${E(r[1])}</td></tr>`).join('')}</tbody></table></div>`);
}
function checkB(api) {
  api.cardB('ผลเช็กลิสต์', 'ตัวอย่าง', `<div class="mes"><table><tbody>${CKL.map((t, i) => `<tr class="${PN.ck[i] < 0 ? 'bad' : ''}"><td class="x214-k">${PN.ck[i] > 0 ? api.res('ผ่าน', 'ok') : PN.ck[i] < 0 ? api.res('ไม่ผ่าน', 'bad') : api.res('ยัง', 'may')}</td><td>${E(t)}</td></tr>`).join('')}</tbody></table></div>`);
}
const NOTE = [['เปลี่ยน', 'PSU timeout 2 s เป็น 5 s'], ['เหตุผล', 'ไลน์ timeout บ่อยตอนเช้า'], ['ผลกับเกณฑ์', 'ไม่มี'], ['ทดสอบกับ', 'golden 2 ตัว บอร์ดเสีย 1 ตัว'], ['เอกสาร', 'ECO-xxxx'], ['ถอยกลับไป', 'v1.2.0']];
let nf = [true, true, true, true, true, true];
function noteB(api, n = 6) {
  api.cardB('บันทึกการปล่อย FCT v1.3.0 2026-11-28', 'ค่าทั้งหมดเป็นตัวอย่าง', `<div class="mes"><table><tbody>${NOTE.map((r, i) => `<tr class="${i === n - 1 ? 'new' : ''} ${i < n && !nf[i] ? 'bad' : ''}"><td class="x214-k">${r[0]}</td><td>${i >= n ? '<span class="x214-dim">ยังไม่เขียน</span>' : nf[i] ? E(r[1]) : api.res('เว้นว่าง', 'bad')}</td></tr>`).join('')}</tbody></table></div><p class="defnote" style="margin:10px 16px">เขียนสั้น ๆ ทุกครั้งที่ปล่อย คนกะดึกอ่านแล้วรู้ว่าอะไรเปลี่ยน</p>`);
}

/* ---------- step cards (real computation) ---------- */
let sv = {cur: '1.2.0', kind: 1, used: false};
const KINDS = ['เปลี่ยนแบบใช้ร่วมของเดิมไม่ได้', 'เพิ่มความสามารถ ของเดิมยังใช้ได้', 'แก้บั๊ก ของเดิมยังใช้ได้'];
function nextVer(cur, kind) { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(cur.trim()); if (!m) return null; let [a, b, c] = [+m[1], +m[2], +m[3]]; if (kind === 0) { a++; b = 0; c = 0; } else if (kind === 1) { b++; c = 0; } else c++; return [a, b, c]; }
function cardVer(api) {
  const nv = nextVer(sv.cur, sv.kind), vs = nv ? 'v' + nv.join('.') : '';
  api.cardA('เวอร์ชันถัดไปคืออะไร', 'แก้เลขเดิมหรือกดชนิดการเปลี่ยน', `<div class="fin"><label>เวอร์ชันที่ปล่อยล่าสุด<input id="x214cur" value="${E(sv.cur)}" autocomplete="off"></label></div>
   <div class="defs">${KINDS.map((k, i) => `<button data-k="${i}" aria-pressed="${sv.kind === i}">${E(k)}</button>`).join('')}</div>
   ${nv ? `<p class="defnote">เลขถัดไปคือ <b>${vs}</b> เพราะ${['MAJOR ขึ้น MINOR กับ PATCH กลับเป็น 0', 'MINOR ขึ้น PATCH กลับเป็น 0', 'PATCH ขึ้นหนึ่ง'][sv.kind]}</p>
   <div class="x214-code">git tag -a ${vs} -m "FCT release ${vs.slice(1)}"<br>git push origin ${vs}<br><span class="c"># push ปกติไม่ส่ง tag ต้องสั่งเอง</span><br>VERSION = "${vs.slice(1)}"  <span class="c"># ให้ตรงกับ tag ที่ปล่อย</span></div>
   <div class="defs" style="padding-top:0"><button data-u="1" aria-pressed="${sv.used}">มี tag ${vs} อยู่แล้ว ชี้ commit เก่า</button></div>
   <p class="defnote">${sv.used ? api.res('ห้ามย้าย tag', 'bad') + ' คนที่ดึงไปแล้วได้โค้ดคนละตัวกับเรา ให้ออกเลขใหม่แทน' : 'tag แบบ -a เก็บชื่อคนติด วันที่ และข้อความ เอกสาร Git บอกว่าแบบนี้ไว้ใช้ตอนปล่อย'}</p>` : '<p class="defnote"><b class="x214-hot">เขียนแบบ 1.2.0 สามส่วนคั่นด้วยจุด</b></p>'}`);
  if (nv) setP(api, {mode: 'semver', ver: nv, bump: sv.kind});
  api.A.onclick = e => { const t = e.target.closest('[data-k],[data-u]'); if (!t) return; if (t.dataset.k) sv.kind = +t.dataset.k; else sv.used = !sv.used; cardVer(api); };
  api.A.oninput = e => { if (e.target.id !== 'x214cur') return; sv.cur = e.target.value; const pos = e.target.selectionStart; cardVer(api); const el = document.getElementById('x214cur'); el.focus(); el.setSelectionRange(pos, pos); };
}
let rv = [];
function cardRev(api) {
  const bugs = DIFF.map((d, i) => d[3] ? i : -1).filter(i => i >= 0), hit = rv.filter(i => DIFF[i][3]).length, miss = rv.filter(i => !DIFF[i][3]).length;
  const last = rv.length ? DIFF[rv[rv.length - 1]] : null;
  api.cardA('ลองเป็นผู้รีวิว', `เจอ ${hit} จาก ${bugs.length}`, `<p class="defnote" style="margin:12px 16px 0">กดบรรทัดใน diff ที่ควรคอมเมนต์ (โค้ดตัวอย่าง)</p><div class="x214-diff">${DIFF.map(([n, m, code, b], i) => `<button data-i="${i}" aria-pressed="${rv.includes(i)}" class="${m === '+' ? 'add' : ''}"><span>${n}</span>${m} ${E(code)}</button>`).join('')}</div>
   <p class="defnote">${last ? (last[3] ? `${api.res(BUG[last[3]][0], 'bad')} ${E(BUG[last[3]][1])}` : `${api.res('บรรทัดนี้ปกติ', 'may')} ไม่ต้องคอมเมนต์`) : 'ยังไม่ได้คอมเมนต์'}${miss ? ` คอมเมนต์เกิน ${miss} บรรทัด` : ''}</p>
   <p class="defnote">${hit === bugs.length ? api.res('เจอครบ', 'ok') + ' แก้ตามแล้ว push เพิ่ม PR จะอัปเดตเอง แล้วรอพี่อนุมัติ' : 'ถูกคอมเมนต์เยอะไม่ใช่เรื่องเสียหน้า รีวิวมีไว้จับบั๊กก่อนถึงไลน์'}</p>`);
  setP(api, {mode: 'pr', cm: rv.slice()});
  if (last && last[3]) reviewB(api, BUG[last[3]][0]);
  api.A.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; const i = +t.dataset.i; rv = rv.includes(i) ? rv.filter(x => x !== i) : rv.concat(i); cardRev(api); };
  api.A.oninput = null;
}
let ck = {build: 'ok', old: 42, nw: 47, lim: 3};
const OLDV = [3.301, 3.298, 3.305];
function ckRuns(b) { return {golden: 'PASS', bad: b === 'pass' ? 'PASS' : 'FAIL', vals: b === 'unit' ? OLDV.map(v => Math.round(v * 1000)) : OLDV.slice()}; }
function cardCheck(api) {
  const r = ckRuns(ck.build), same = r.vals.every((v, i) => Math.abs(v - OLDV[i]) < 1e-9), inc = ck.nw - ck.old, slow = !(inc <= ck.lim);
  PN.ck = [1, r.bad === 'FAIL' ? 1 : -1, same ? 1 : -1, slow ? -1 : 1, PN.ck[4], PN.ck[5]];
  const n = (id, v, l) => `<label>${l}<input id="${id}" type="number" step="1" value="${v}"></label>`;
  api.cardA('ลองรันเช็กลิสต์', 'เลือกเวอร์ชันที่จะปล่อย แล้วแก้เวลา', `<div class="defs">${[['ok', 'โปรแกรมปกติ'], ['pass', 'บั๊ก: ตอบ PASS ตลอด'], ['unit', 'บั๊ก: บันทึกเป็น mV']].map(([k, t]) => `<button data-b="${k}" aria-pressed="${ck.build === k}">${t}</button>`).join('')}</div>
   <div class="mes" style="margin:0 16px"><table><tbody><tr><td>golden unit</td><td>${api.res(r.golden, 'ok')}</td></tr><tr><td>บอร์ดที่รู้ว่าเสีย</td><td>${api.res(r.bad, r.bad === 'FAIL' ? 'ok' : 'bad')} ${r.bad === 'PASS' ? 'ต้อง FAIL แต่ได้ PASS' : 'จับได้ตามที่ควร'}</td></tr><tr><td>VOUT_3V3 เทียบ v1.2.0</td><td>${r.vals.join(', ')} ${same ? api.res('เท่าเดิม', 'ok') : api.res('ไม่เท่าเดิม', 'bad')}</td></tr></tbody></table></div>
   <div class="fin x214-3">${n('x214o', ck.old, 'เวลาเดิม (s)')}${n('x214n', ck.nw, 'เวลาใหม่ (s)')}${n('x214l', ck.lim, 'เพิ่มได้ไม่เกิน (s)')}</div>
   <p class="defnote">เวลาเพิ่ม <b>${isFinite(inc) ? inc : '?'} s</b> ${slow ? api.res('เกินที่ตกลง', 'bad') : api.res('ไม่เกิน', 'ok')} ค่าเวลาเป็นตัวอย่าง ตัวเลขที่ตกลงจริงถามพี่</p>
   <p class="defnote">${ck.build === 'pass' ? 'golden unit ผ่านทั้งที่โปรแกรมพัง มีแต่บอร์ดที่รู้ว่าเสียที่จับได้' : ck.build === 'unit' ? 'PASS และ FAIL ถูกทุกตัว แต่ค่าใน datalog เปลี่ยนหน่วย การเทียบกับเวอร์ชันเก่าจึงจับได้' : 'ข้อห้าและข้อหกยังต้องทำ คือรีวิวกับเอกสารอนุมัติ แล้วติด tag และ push tag'}</p>`);
  pRender(api); checkB(api);
  api.A.onclick = e => { const t = e.target.closest('[data-b]'); if (!t) return; ck.build = t.dataset.b; cardCheck(api); };
  api.A.oninput = e => { const k = {x214o: 'old', x214n: 'nw', x214l: 'lim'}[e.target.id]; if (!k) return; ck[k] = parseFloat(e.target.value); cardCheck(api); const el = document.getElementById(e.target.id); el.focus(); };
}
let rb = -1;
const RB = [['แก้ไฟล์บนสถานีในไลน์ตรง ๆ', 'bad', 'สถานีแต่ละตัวจะรันโค้ดไม่เหมือนกัน และไม่มีประวัติใน Git'], ['deploy v1.2.0 กลับ แล้ว git revert ออก v1.3.1', 'ok', 'ไลน์กลับไปใช้ตัวที่ดี ประวัติไม่หาย ทุกขั้นยังดูย้อนหลังได้'], ['ย้าย tag v1.3.0 ไปชี้ commit ที่แก้แล้ว', 'bad', 'คนที่ดึงไปแล้วได้โค้ดคนละตัวกับเรา ให้ออกเลขใหม่แทน'], ['git switch --detach v1.2.0 บนเครื่องเรา', 'may', 'แค่ดูโค้ดเก่าในเครื่องเรา ไลน์ไม่เปลี่ยน']];
function cardRoll(api) {
  const miss = NOTE.filter((_, i) => !nf[i]).map(r => r[0]);
  api.cardA('v1.3.0 ทำให้ไลน์ fail เพิ่ม ทำอะไร', 'กดตัวเลือก', `<div class="defs">${RB.map((r, i) => `<button data-r="${i}" aria-pressed="${rb === i}">${E(r[0])}</button>`).join('')}</div>
   <p class="defnote">${rb >= 0 ? `${api.res(RB[rb][1] === 'ok' ? 'ทางที่ถูก' : RB[rb][1] === 'bad' ? 'ห้ามทำ' : 'ยังไม่ได้แก้ไลน์', RB[rb][1])} ${E(RB[rb][2])}` : 'เลือกสิ่งที่จะทำก่อน'}</p>
   <p class="defnote" style="margin-top:4px"><b>บันทึกการปล่อย</b> กดเพื่อลองเว้นช่อง</p><div class="defs" style="padding-top:0">${NOTE.map((r, i) => `<button data-n="${i}" aria-pressed="${nf[i]}">${r[0]}</button>`).join('')}</div>
   <p class="defnote">${miss.length ? api.res(`ขาด ${miss.length} ช่อง`, 'bad') + ' ' + E(miss.join(', ')) + (miss.includes('ถอยกลับไป') ? ' ถ้าไม่เขียนทางถอย คนกะดึกไม่รู้ว่าต้องถอยไปเวอร์ชันไหน' : '') : api.res('ครบหกช่อง', 'ok') + ' ทั้งเหตุผล ผลกับเกณฑ์ หลักฐาน เอกสาร และทางถอย'}</p>`);
  api.A.onclick = e => { const t = e.target.closest('[data-r],[data-n]'); if (!t) return; if (t.dataset.r) { rb = +t.dataset.r; setP(api, {mode: 'roll', roll: rb === 1 ? 2 : rb === 3 ? 1 : 0}); if (rb === 1) lineVer(api, 'v1.2.0', false); } else { nf[+t.dataset.n] = !nf[+t.dataset.n]; noteB(api); } cardRoll(api); };
  api.A.oninput = null;
}
const CARDS = [cardVer, cardRev, cardCheck, cardRoll];

/* ---------- cues ---------- */
const CUE = [
  [a => { setP(a, {mode: 'semver', ver: [1, 2, 0], bump: -1}); hp(a, ['x214hdev']); fire((async () => { for (let i = 0; i < 3; i++) { await a.sleep(700); setP(a, {bump: i}); } })()); chipAt(a, [1.5, 13, 1.6], 0, -40, 'เลขเวอร์ชันสามส่วน'); },
   a => { setP(a, {bump: 0}); fire((async () => { await a.sleep(900); setP(a, {ver: [2, 0, 0]}); await a.sleep(1500); setP(a, {ver: [1, 2, 0], bump: -1}); })()); a.chip(780, 230, 'MAJOR ขึ้น = ใช้แทนของเดิมไม่ได้', 'bad'); },
   a => { fire((async () => { setP(a, {bump: 1}); await a.sleep(1100); setP(a, {ver: [1, 3, 0]}); await a.sleep(1300); setP(a, {bump: 2}); await a.sleep(1100); setP(a, {ver: [1, 3, 1]}); await a.sleep(1300); setP(a, {ver: [1, 3, 0], bump: 1}); })()); a.chip(780, 230, 'เพิ่มความสามารถ MINOR, แก้บั๊ก PATCH'); },
   a => { burst(a, 'line', 5000); hp(a, ['x214hline']); fire(tType(a, 'grep -n VERSION fct.py', ['12:VERSION = "1.3.0"  # ให้ตรงกับ tag ที่ปล่อย', '88:       "sw_ver": VERSION}'])); fire((async () => { for (let n = 1; n <= 3; n++) { await a.sleep(800); datalogB(a, '1.3.0', n); } })()); chipAt(a, [ST[1] + 1, 8.6, 2], 0, -30, 'sw_ver ลง datalog ทุกแถว'); },
   a => { setP(a, {mode: 'tl', commits: 6, tags: [[1, 'v1.2.0']], branch: 0}); hp(a, ['x214hgit']); burst(a, 'push', 4000); fire(tType(a, 'git tag -a v1.3.0 -m "FCT release 1.3.0"').then(() => setP(a, {tags: [[1, 'v1.2.0'], [5, 'v1.3.0']]}))); chipAt(a, [6, 7, 3.4], 0, -30, 'tag ติดที่ commit ที่ปล่อย'); },
   a => { M.push = 1; fire(tType(a, 'git push origin v1.3.0', ['To git.example:fct.git', {t: ' * [new tag]         v1.3.0 -> v1.3.0', c: 'g'}]).then(() => tType(a, 'git tag', ['v1.2.0', 'v1.3.0']))); fire(a.sleep(4500).then(() => { M.push = 0; })); chipAt(a, [5.6, 9.5, .2], 0, -20, 'push ปกติไม่ส่ง tag ต้องสั่งเอง', 'may'); },
   a => { fire(tType(a, 'git show v1.3.0 | head -4', ['tag v1.3.0', 'Tagger: Somchai <somchai@example>', 'Date:   Fri Nov 28 09:12 2026', 'FCT release 1.3.0'])); hp(a, ['x214hgit']); a.chip(780, 230, 'ใคร ติดเมื่อไร ที่ commit ไหน'); },
   a => { setP(a, {mode: 'tl'}); fire((async () => { for (let i = 0; i < 2; i++) { setP(a, {tags: [[1, 'v1.2.0'], [5, 'v1.3.0']]}); await a.sleep(900); setP(a, {tags: [[1, 'v1.2.0'], [5, 'v1.3.0'], [5, 'v1.3.0']]}); await a.sleep(600); } })()); a.chip(780, 230, 'ปล่อยแล้ว ห้ามย้าย tag ออกเลขใหม่แทน', 'bad'); }],
  [a => { setP(a, {mode: 'tl', commits: 4, tags: [[1, 'v1.2.0']], branch: 0, merged: false}); fire((async () => { for (let b = 1; b <= 3; b++) { setP(a, {branch: b}); await a.sleep(700); } })()); hp(a, ['x214hdev', 'x214hgit']); burst(a, 'push', 4500); fire(tType(a, 'git switch -c fix/psu-timeout', ["Switched to a new branch 'fix/psu-timeout'"]).then(() => tType(a, 'git commit -am "PSU timeout 2 s เป็น 5 s"', ['[fix/psu-timeout 4c7e2a1] PSU timeout 2 s เป็น 5 s'])).then(() => tType(a, 'git push -u origin fix/psu-timeout', ['remote: Create a pull request for fix/psu-timeout', {t: ' * [new branch]      fix/psu-timeout', c: 'g'}]))); chipAt(a, [1.5, 13, 1.6], 0, -40, 'PR คือคำขอรวม branch เข้า main'); },
   a => { setP(a, {mode: 'pr', prStep: 1, cm: []}); burst(a, 'pr', 4000); hp(a, ['x214hrev']); chipAt(a, [14, 2.4, 1.6], 0, -40, 'พี่อ่าน diff บนเว็บ GitHub หรือ GitLab'); },
   a => { setP(a, {prStep: 2}); fire((async () => { for (const i of [1, 2, 10]) { await a.sleep(1000); setP(a, {cm: PN.cm.concat(i)}); } })()); reviewB(a, 'ความปลอดภัย'); hp(a, ['x214hrev', 'x214hpsu']); a.chip(780, 230, 'ตั้งขีดจำกัดกระแสก่อนเปิดไฟ ปิดไฟใน finally', 'bad'); },
   a => { fire((async () => { for (const i of [4, 9]) { await a.sleep(1000); setP(a, {cm: PN.cm.concat(i)}); } })()); reviewB(a, 'การดักผิด'); a.chip(780, 230, 'retry มีเพดาน error ไม่ถูกกลืนเงียบ', 'may'); },
   a => { fire((async () => { await a.sleep(800); setP(a, {cm: PN.cm.concat(6)}); reviewB(a, 'เกณฑ์'); await a.sleep(1600); setP(a, {cm: PN.cm.concat(7)}); reviewB(a, 'ค่าตายตัว'); })()); a.chip(780, 230, 'เกณฑ์มีเอกสารไหม ค่าตายตัวไม่ฝังในโค้ด'); },
   a => { reviewB(a, 'ขนาด'); setP(a, {prStep: 3}); burst(a, 'push', 4000); fire(tType(a, 'git commit -am "ตั้ง CURR ก่อน OUTP ON, OUTP OFF ใน finally" && git push')); a.chip(780, 230, 'แก้ แล้ว push เพิ่ม PR อัปเดตเอง'); },
   a => { fire((async () => { setP(a, {prStep: 4}); M.prBack = 1; await a.sleep(1800); setP(a, {prStep: 5, mode: 'tl', branch: 3, merged: true, commits: 6}); M.prBack = 0; })()); hp(a, ['x214hgit']); a.chip(780, 230, 'รวมเข้า main ได้หลังอนุมัติเท่านั้น', 'may'); },
   a => { hp(a, []); setP(a, {mode: 'pr', prStep: 5, cm: [1, 2, 4, 6, 7, 9, 10]}); a.chip(780, 230, 'ถูกคอมเมนต์เยอะไม่ใช่เรื่องเสียหน้า'); }],
  [a => { setP(a, {mode: 'check', ck: [0, 0, 0, 0, 0, 0]}); checkB(a); hp(a, ['x214hbench']); burst(a, 'bench', 4000); chipAt(a, [9.5, 12, 1.2], 0, -40, 'ครบทุกข้อค่อยปล่อย'); },
   a => { fire((async () => { lamp(a, 0, '...'); await spin(a, 1200); lamp(a, 0, 'PASS'); PN.ck[0] = 1; pRender(a); checkB(a); })()); fire(tType(a, 'python fct.py --sn GOLDEN-01', [{t: 'RESULT SN=GOLDEN-01 PASS', c: 'g'}])); chipAt(a, [9.2, 12.6, 1.2], 0, -40, 'golden unit ต้องผ่าน', ''); },
   a => { fire((async () => { lamp(a, 1, '...'); await spin(a, 1200); lamp(a, 1, 'FAIL'); PN.ck[1] = 1; pRender(a); checkB(a); })()); fire(tType(a, 'python fct.py --sn BAD-07', [{t: 'RESULT SN=BAD-07 FAIL VOUT_3V3', c: 'r'}])); chipAt(a, [12, 12.6, 1.2], 0, -40, 'บอร์ดที่รู้ว่าเสีย ต้อง FAIL', 'may'); },
   a => { fire((async () => { lamp(a, 1, '...'); await a.sleep(900); lamp(a, 1, 'PASS'); PN.ck[1] = -1; pRender(a); checkB(a); await a.sleep(3000); lamp(a, 1, 'FAIL'); PN.ck[1] = 1; pRender(a); checkB(a); })()); chipAt(a, [12, 12.6, 1.2], 0, -40, 'โปรแกรมที่ตอบ PASS ตลอดก็ผ่าน golden ได้', 'bad'); },
   a => { fire(tType(a, 'python compare.py v1.2.0.csv v1.3.0.csv', ['VOUT_3V3  3 แถว  ต่างกัน 0 แถว', {t: 'same', c: 'g'}]).then(() => { PN.ck[2] = 1; pRender(a); checkB(a); })); a.chip(780, 230, 'datalog เทียบเวอร์ชันเก่า ค่าเท่าเดิม'); },
   a => { fire(tType(a, 'python fct.py --sn GOLDEN-01 --time', ['test time 42 s เป็น 44 s (ตัวอย่าง)']).then(() => { PN.ck[3] = 1; pRender(a); checkB(a); })); a.chip(780, 230, 'เวลาไม่เพิ่มเกินที่ตกลง'); },
   a => { fire((async () => { PN.ck[4] = 1; pRender(a); checkB(a); await a.sleep(1400); PN.ck[5] = 1; pRender(a); checkB(a); burst(a, 'push', 3000); })()); hp(a, ['x214hgit', 'x214hrev']); a.chip(780, 230, 'รีวิว อนุมัติ แล้วติด tag และ push tag'); },
   a => { burst(a, 'line', 5000); fire(a.sleep(1500).then(() => lineVer(a, 'v1.3.0', false))); hp(a, ['x214hline']); chipAt(a, [ST[1] + 1, 8.6, 2], 0, -30, 'ครบแล้วจึงปล่อยเข้าไลน์'); }],
  [a => { lineVer(a, 'v1.3.0', true); burst(a, 'line', 5000); setP(a, {mode: 'roll', roll: 0, eco: -1}); hp(a, ['x214hline']); chipAt(a, [ST[1] + 1, 8.6, 2], 0, -30, 'v1.3.0 ไลน์ fail เพิ่ม', 'bad'); },
   a => { setP(a, {roll: 1}); fire((async () => { await a.sleep(1400); M.line = 1; lineVer(a, 'v1.3.0', true); await a.sleep(1800); lineVer(a, 'v1.2.0', false); await a.sleep(1500); M.line = 0; })()); chipAt(a, [ST[1] + 1, 8.6, 2], 0, -30, 'วาง v1.2.0 กลับลงสถานี (deploy)'); },
   a => { setP(a, {roll: 2}); fire(tType(a, 'git switch --detach v1.2.0', ['HEAD is now at 9b1f0d3 ...  # ดูโค้ดเก่าในเครื่องเรา']).then(() => tType(a, 'git switch main && git revert 4c7e2a1', [{t: '[main 7d22c90] Revert "PSU timeout 5 s" (ตัวอย่าง)', c: 'g'}]))); hp(a, ['x214hdev']); a.chip(780, 230, 'revert ไม่ลบประวัติ เพิ่ม commit ที่หักล้าง'); },
   a => { hp(a, ['x214hline', 'x214hgit']); a.chip(780, 230, 'ถอยในไลน์ = deploy ของโรงงาน แยกจาก Git', 'may'); burst(a, 'push', 3500); },
   a => { fire((async () => { for (let i = 0; i < 4; i++) { setP(a, {eco: i}); await a.sleep(1100); } })()); hp(a, []); a.chip(780, 230, 'Git บอกว่าแก้อะไร ECO บอกว่าใครอนุมัติให้ใช้'); },
   a => { setP(a, {eco: 3}); a.chip(780, 230, 'ชื่อเอกสารและคนเซ็นแต่ละโรงงานไม่เหมือนกัน', 'may'); fire((async () => { for (let i = 0; i < 4; i++) { setP(a, {eco: i}); await a.sleep(700); } })()); },
   a => { fire((async () => { for (let n = 1; n <= 6; n++) { noteB(a, n); await a.sleep(650); } })()); fire(tType(a, 'cat RELEASE_NOTES.md | head -3', ['FCT v1.3.0   2026-11-28', 'เปลี่ยน: PSU timeout 2 s เป็น 5 s', 'ถอยกลับไป: v1.2.0'])); a.chip(780, 230, 'บันทึกการปล่อยต้องมีทางถอย'); },
   a => { setP(a, {roll: 2}); hp(a, []); a.chip(780, 230, 'มี tag ผ่านรีวิว เช็กลิสต์ อนุมัติ และมีทางถอยกลับ'); burst(a, 'line', 4000); }]
];

/* ---------- lab: release a candidate build ---------- */
const VAR = [{id: 'ok', t: 'ไม่มีปัญหา'}, {id: 'pass', t: 'ตอบ PASS ตลอด'}, {id: 'fin', t: 'OUTP OFF ไม่อยู่ใน finally'}, {id: 'slow', t: 'เวลาทดสอบเพิ่มเกินที่ตกลง'}, {id: 'unit', t: 'datalog เปลี่ยนหน่วยเป็น mV'}];
const ACT = [['golden', 'รันกับ golden unit'], ['bad', 'รันกับบอร์ดที่รู้ว่าเสีย'], ['cmp', 'เทียบ datalog กับ v1.2.0'], ['time', 'จับเวลาทดสอบ'], ['review', 'เปิด PR ให้พี่รีวิว'], ['eco', 'ส่งเอกสาร ECO ขออนุมัติ'], ['tag', 'git tag -a v1.3.0'], ['ptag', 'git push origin v1.3.0']];
let LB;
function labRun(id) {
  const v = LB.v.id;
  switch (id) {
    case 'golden': return [[{t: 'RESULT SN=GOLDEN-01 PASS', c: 'g'}], 0, 1, 'golden unit ผ่าน'];
    case 'bad': return v === 'pass' ? [[{t: 'RESULT SN=BAD-07 PASS', c: 'r'}], 1, -1, 'บอร์ดเสียได้ PASS โปรแกรมพัง'] : [[{t: 'RESULT SN=BAD-07 FAIL VOUT_3V3', c: 'g'}], 1, 1, 'บอร์ดเสีย FAIL ตามที่ควร'];
    case 'cmp': return v === 'unit' ? [['VOUT_3V3 v1.2.0: 3.301 3.298 3.305', {t: 'VOUT_3V3 v1.3.0: 3301 3298 3305', c: 'r'}], 2, -1, 'ค่าใน datalog ไม่เท่าเดิม หน่วยเปลี่ยน'] : [['VOUT_3V3  3 แถว  ต่างกัน 0 แถว', {t: 'same', c: 'g'}], 2, 1, 'datalog เท่าเดิม'];
    case 'time': return v === 'slow' ? [[{t: 'test time 42 s เป็น 51 s (ตกลงไว้เพิ่มได้ไม่เกิน 3 s)', c: 'r'}], 3, -1, 'เวลาเพิ่ม 9 s เกินที่ตกลง'] : [[{t: 'test time 42 s เป็น 44 s (ตกลงไว้เพิ่มได้ไม่เกิน 3 s)', c: 'g'}], 3, 1, 'เวลาเพิ่ม 2 s ไม่เกิน'];
    case 'review': return v === 'fin' ? [[{t: 'review: บรรทัด 50 "ลืมใส่ OUTP OFF ใน finally"', c: 'r'}], 4, -1, 'พี่คอมเมนต์ OUTP OFF ไม่อยู่ใน finally'] : [[{t: 'review: Approved', c: 'g'}], 4, LB.eco ? 1 : 0, 'พี่อนุมัติ PR'];
    case 'eco': return [[{t: 'ECO-xxxx: อนุมัติ (ตัวอย่าง)', c: 'g'}], 4, LB.rev ? 1 : 0, 'ECO อนุมัติ'];
    case 'tag': return [['(ติด tag v1.3.0 ที่ commit ที่จะปล่อย)'], 5, 0, 'ติด tag แล้ว ยังไม่ได้ push'];
    case 'ptag': return LB.tag ? [[{t: ' * [new tag]         v1.3.0 -> v1.3.0', c: 'g'}], 5, 1, 'push tag แล้ว'] : [[{t: "error: src refspec v1.3.0 does not match any", c: 'r'}], 5, 0, 'ยังไม่ได้ติด tag'];
  }
}
const LCMD = {golden: 'python fct.py --sn GOLDEN-01', bad: 'python fct.py --sn BAD-07', cmp: 'python compare.py v1.2.0.csv v1.3.0.csv', time: 'python fct.py --sn GOLDEN-01 --time', review: 'gh pr create --fill   # เปิด PR', eco: '# ส่ง ECO-xxxx พร้อมหลักฐาน', tag: 'git tag -a v1.3.0 -m "FCT release 1.3.0"', ptag: 'git push origin v1.3.0'};
async function labDo(api, id) {
  if (!LB || LB.busy || LB.done) return; LB.busy = true;
  try {
    if (!LB.did.includes(id)) LB.did.push(id);
    if (id === 'tag' && LB.did.filter(x => ['golden', 'bad', 'cmp', 'time'].includes(x)).length < 4) LB.early = true;
    if (id === 'golden' || id === 'bad' || id === 'time') { M.bench = 1; hp(api, ['x214hbench']); if (id !== 'time') lamp(api, id === 'golden' ? 0 : 1, '...'); }
    if (id === 'review' || id === 'eco') { M.pr = 1; hp(api, ['x214hrev']); }
    if (id === 'tag' || id === 'ptag') { M.push = 1; hp(api, ['x214hgit']); }
    const [out, k, val, msg] = labRun(id);
    await Promise.all([spin(api, 1400), tType(api, LCMD[id], out)]);
    M.bench = 0; M.pr = 0; M.push = 0;
    if (id === 'golden') lamp(api, 0, 'PASS'); if (id === 'bad') lamp(api, 1, LB.v.id === 'pass' ? 'PASS' : 'FAIL');
    if (id === 'review') LB.rev = LB.v.id === 'fin' ? -1 : 1; if (id === 'eco') LB.eco = 1; if (id === 'tag') LB.tag = 1; if (id === 'ptag' && LB.tag) LB.ptag = 1;
    if (id === 'eco' && LB.rev === 1) PN.ck[4] = 1; else if (id === 'review' && LB.rev === -1) PN.ck[4] = -1; else if (id === 'review' && LB.eco) PN.ck[4] = 1;
    if (k !== 4) PN.ck[k] = val; if (k === 5 && !val && LB.tag && !LB.ptag) PN.ck[5] = 0;
    setP(api, {mode: 'check'}); checkB(api); api.chip(780, 230, msg, val < 0 ? 'bad' : val > 0 ? '' : 'may');
  } finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
async function labDecide(api, kind, v) {
  if (!LB || LB.busy || LB.done) return; LB.busy = true;
  try {
    LB.done = kind; LB.pick = v;
    if (kind === 'ship') {
      M.line = 1; hp(api, ['x214hline']); await spin(api, 1500);
      const bad = LB.v.id !== 'ok'; lineVer(api, 'v1.3.0', bad); await spin(api, 1500);
      api.chip(780, 230, bad ? 'ปัญหาไปโผล่ในไลน์ ต้องถอยกลับ v1.2.0' : 'ปล่อยเข้าไลน์แล้ว', bad ? 'bad' : '');
      if (bad) { setP(api, {mode: 'roll', roll: 1, eco: -1}); await spin(api, 1800); lineVer(api, 'v1.2.0', false); }
      M.line = 0;
    } else { api.chip(780, 230, 'ส่งกลับให้แก้ ไลน์ยังใช้ v1.2.0', 'may'); await spin(api, 1500); }
  } finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  const off = !LB;
  api.cardA('ปล่อย v1.3.0 เอง', off ? 'กดเตรียมเวอร์ชันใหม่ก่อน' : 'ทำเช็กลิสต์ แล้วตัดสินใจ', `<p class="defnote" style="margin:12px 16px 0"><b>ทำทีละขั้น</b></p><div class="defs">${ACT.map(([id, t]) => `<button data-a="${id}" ${off || LB.done ? 'disabled' : ''} aria-pressed="${!off && LB.did.includes(id)}"><span class="x214-mono">${E(t)}</span></button>`).join('')}</div>
   <p class="defnote" style="margin:0 16px"><b>ตัดสินใจ</b></p><div class="defs"><button data-s="1" ${off || LB.done ? 'disabled' : ''} aria-pressed="${!off && LB.done === 'ship'}">ปล่อยเข้าไลน์</button>${VAR.slice(1).map((x, i) => `<button data-f="${i + 1}" ${off || LB.done ? 'disabled' : ''} aria-pressed="${!off && LB.done === 'back' && LB.pick === i + 1}">ส่งกลับแก้: ${E(x.t)}</button>`).join('')}</div>`);
  api.A.onclick = e => { const t = e.target.closest('[data-a],[data-s],[data-f]'); if (!t || t.disabled) return; if (t.dataset.a) fire(labDo(api, t.dataset.a)); else if (t.dataset.s) fire(labDecide(api, 'ship', 0)); else fire(labDecide(api, 'back', +t.dataset.f)); };
  api.A.oninput = null;
}
function labSide(api) {
  if (!LB) return `<div class="blk stepc"><h3><i>?</i>ปล่อยเวอร์ชันเอง</h3><p>กด <b>เตรียมเวอร์ชันใหม่</b> แล้วจะได้ v1.3.0 หนึ่งชุด ซึ่งอาจมีปัญหาซ่อนอยู่หรือไม่มีก็ได้ ให้ทำเช็กลิสต์แล้วตัดสินใจว่าจะปล่อยหรือส่งกลับแก้</p></div>`;
  const ck = (ok, t, bad) => `<li>${api.res(ok ? 'ทำแล้ว' : bad ? 'พลาด' : 'ยัง', ok ? 'ok' : bad ? 'bad' : 'may')} ${t}</li>`;
  const d = id => LB.did.includes(id), shipped = LB.done === 'ship';
  let res = '';
  if (LB.done) {
    const vid = LB.v.id, ok = shipped ? vid === 'ok' && PN.ck.every(x => x > 0) : vid !== 'ok' && VAR[LB.pick].id === vid;
    const why = {ok: 'เวอร์ชันนี้ไม่มีปัญหา ถ้าทำเช็กลิสต์ครบทั้งหกข้อก็ปล่อยได้', pass: 'golden unit ผ่านทั้งที่โปรแกรมพัง บอร์ดที่รู้ว่าเสียได้ PASS จึงจับได้', fin: 'ทุกการรันผ่าน มีแต่การรีวิวที่เห็นว่า OUTP OFF ไม่อยู่ใน finally', slow: 'PASS และ FAIL ถูก แต่เวลาทดสอบเพิ่มเกินที่ตกลง', unit: 'PASS และ FAIL ถูก แต่ค่าใน datalog เปลี่ยนหน่วย การเทียบกับเวอร์ชันเก่าจึงจับได้'}[vid];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตัดสินใจถูก' : 'ยังไม่ใช่'}</h3><p>ปัญหาที่ซ่อนอยู่คือ <b>${E(LB.v.t)}</b> ${E(why)}${shipped && vid === 'ok' && !PN.ck.every(x => x > 0) ? ' แต่เช็กลิสต์ยังไม่ครบ ครบทุกข้อค่อยปล่อย' : ''}${!shipped && vid !== 'ok' ? ' ส่งกลับแก้ แล้วรอบหน้าออกเลขใหม่ เพราะ tag ที่ปล่อยแล้วห้ามย้าย' : ''}</p></div>`;
  }
  const traps = [LB.early && 'ติด tag ก่อนรันเช็กลิสต์ครบ', shipped && !LB.ptag && 'ปล่อยโดยไม่ได้ push tag คนอื่นหาเวอร์ชันที่ปล่อยไม่เจอ', shipped && !d('bad') && 'ปล่อยโดยไม่ลองกับบอร์ดเสีย'].filter(Boolean);
  return `<div class="blk stepc"><h3><i>1</i>เช็กลิสต์ก่อนปล่อย</h3><ul class="x214-ck">${ck(d('golden') && d('bad'), 'golden ต้องผ่าน บอร์ดเสียต้อง FAIL')}${ck(d('cmp') && d('time'), 'เทียบ datalog และเวลาทดสอบ')}${ck(LB.rev === 1 && LB.eco, 'รีวิวและเอกสารอนุมัติ', LB.rev === -1)}${ck(LB.ptag, 'ติด tag แล้ว push tag')}</ul></div>
   ${traps.length ? `<div class="blk miss"><h4>พลาดแล้ว</h4><ul>${traps.map(t => `<li>${E(t)}</li>`).join('')}</ul></div>` : ''}${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b2-14',
  title: 'ออกเวอร์ชันและให้คนอื่นรีวิว',
  sub: 'โค้ดที่เขียนเสร็จยังไม่ใช่ของที่ใช้ในไลน์ได้ ต้องผ่าน **รีวิว ทดสอบ อนุมัติ** แล้วติดเลขเวอร์ชันก่อน และต้อง **มีทางถอยกลับ**',
  cap: 'ชื่อไฟล์ โค้ดใน diff ค่าใน datalog เวลาทดสอบ และเลขเอกสารเป็นตัวอย่าง ขั้นตอนปล่อยและถอยกลับจริงให้ถามพี่ที่หน้างาน',
  alt: 'โน้ตบุ๊กของเรา เซิร์ฟเวอร์ Git โน้ตบุ๊กของพี่ผู้รีวิว โต๊ะทดสอบที่มีแหล่งจ่ายไฟ golden unit และบอร์ดที่รู้ว่าเสีย กับสถานีในไลน์สามตัวที่แสดงเลขเวอร์ชัน มีจอเทอร์มินัลด้านซ้ายบนและแผงเวอร์ชันด้านขวาบน',
  view: [1040, 610],
  css: `
#scene .x214-tb{fill:#1d2328;stroke:#0d1013}#scene .x214-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x214-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x214-tl.p{fill:#9fe3b5!important}#scene .x214-tl.r{fill:#ff8a8a!important}#scene .x214-tl.g{fill:#7ee0a0!important}#scene .x214-tl.y{fill:#f4c64e!important}
#scene .x214-pb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x214-ph{font:700 13px var(--sans)}#scene .x214-ph.g{fill:var(--g)!important}#scene .x214-ph.r{fill:var(--r)!important}
#scene .x214-ps{font:600 11.5px var(--sans)}#scene .x214-ps.d{fill:var(--ink2)!important;font-weight:500}#scene .x214-ps.r{fill:var(--r)!important}#scene .x214-ps.g{fill:var(--g)!important}#scene .x214-ps.b{fill:var(--blue)!important}
#scene .x214-big{font:700 40px var(--mono)}#scene .x214-big.r,#scene .x214-ps.r{fill:var(--r)!important}#scene .x214-big.b{fill:var(--blue)!important}#scene .x214-big.g{fill:var(--g)!important}
#scene .x214-vb{fill:var(--pan);stroke-width:2.4}#scene .x214-vb.r{stroke:var(--r)}#scene .x214-vb.b{stroke:var(--blue)}#scene .x214-vb.g{stroke:var(--g)}#scene .x214-vb.on{fill:var(--ysoft)}
#scene .x214-dotk{fill:var(--ink)}
#scene .x214-main{stroke:var(--blue);stroke-width:3}#scene .x214-cm{fill:var(--pan);stroke:var(--blue);stroke-width:2.4}#scene .x214-cm.br{stroke:#8a5cd0}
#scene .x214-br{fill:none;stroke:#8a5cd0;stroke-width:2.6}
#scene .x214-pole{stroke:var(--ink);stroke-width:2}#scene .x214-flag{fill:var(--ysoft);stroke:var(--y);stroke-width:2}#scene .x214-ft{font:700 11px var(--mono);fill:var(--yink)!important}
#scene .x214-eb{fill:var(--soft);stroke:var(--line);stroke-width:1.2}#scene .x214-eb.ok{fill:var(--gsoft);stroke:var(--g)}#scene .x214-eb.bad{fill:var(--rsoft);stroke:var(--r)}#scene .x214-eb.bl{fill:var(--bsoft);stroke:var(--blue)}#scene .x214-eb.on{fill:var(--y);stroke:var(--y)}#scene .x214-eb.on2{stroke-width:3}
#scene .x214-et{font:700 13px var(--mono)}#scene .x214-et.r{fill:var(--r)!important}#scene .x214-et.g{fill:var(--g)!important}#scene .x214-et.b{fill:var(--blue)!important}
#scene .x214-ar{stroke:var(--ink2);stroke-width:2}#scene .x214-ar.b{stroke:var(--blue)}#scene .x214-back{fill:none;stroke:var(--r);stroke-width:2.4;stroke-dasharray:6 4}
#scene .x214-dl{fill:transparent}#scene .x214-dl.add{fill:var(--gsoft)}#scene .x214-dl.cm{fill:var(--rsoft)}
#scene .x214-dt{font:500 11.5px var(--mono);white-space:pre}#scene .x214-dt.d{fill:var(--ink2)!important}#scene .x214-dt.g{fill:var(--g)!important}#scene .x214-dt.r{fill:var(--r)!important;font-weight:700;font-family:var(--sans)}
#scene .x214-cb{fill:var(--pan);stroke:var(--ink);stroke-width:1.6}#scene .x214-cb.ok{stroke:var(--g)}#scene .x214-cb.bad{stroke:var(--r);fill:var(--rsoft)}
#scene .x214-tick{fill:none;stroke:var(--g);stroke-width:2.8}#scene .x214-x{fill:none;stroke:var(--r);stroke-width:2.6}
#scene .x214-ck{font:500 13px var(--sans)}#scene .x214-ck.r{fill:var(--r)!important}
#scene .x214-dot{opacity:0}#scene .x214-dot.on{opacity:1}
#scene .x214-dot.b{fill:#7fb2ff;stroke:#1b4f8a;stroke-width:1}#scene .x214-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x214-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}#scene .x214-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}
#scene .x214-net{fill:none;stroke:#7d848b;stroke-width:2;stroke-dasharray:5 4;opacity:.7}
#scene .x214-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x214-cl{stroke:#9fe3b5;stroke-width:1.6}#scene .x214-cl.y{stroke:#f4c64e}
#scene .x214-lamp{fill:#555}#scene .x214-lamp.ok{fill:#36d46f}#scene .x214-lamp.bad{fill:#e04848}
#scene .x214-lt{font:700 11px var(--mono)}
#scene .x214-sv{font:700 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x214-sled{fill:#36d46f}#scene .x214-sled.bad{fill:#e04848}
#scene .x214-led{fill:#36d46f}
#scene .x214-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x214-hl.on{opacity:1}
#scene .nm{font:600 13px var(--sans)}#scene .x214-lb{font:600 12px var(--sans);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x214-hot{color:var(--r);font-weight:700}.x214-dim{color:var(--ink2)}.x214-k{white-space:nowrap}.x214-mono{font:500 13px var(--mono)}
.x214-code{margin:4px 16px 10px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.6 var(--mono);border-radius:6px;overflow-x:auto;white-space:nowrap}.x214-code .c{color:#9fe3b5}
.x214-diff{display:flex;flex-direction:column;gap:2px;padding:8px 16px}.x214-diff button{all:unset;cursor:pointer;font:500 13px var(--mono);padding:3px 8px;border:1px solid transparent;white-space:pre;overflow:hidden;text-overflow:ellipsis}
.x214-diff button.add{background:var(--gsoft)}.x214-diff button[aria-pressed=true]{background:var(--rsoft);border-color:var(--r)}.x214-diff button:focus-visible{outline:2px solid var(--blue)}.x214-diff span{display:inline-block;width:2.4em;color:var(--ink2)}
.fin{display:grid;gap:8px;padding:12px 16px 0}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink);min-width:0}
.fin.x214-3{grid-template-columns:repeat(3,1fr)}
.x214-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'เลขเวอร์ชันและ tag',
      say: ['เลขเวอร์ชันมีสามส่วน คือ MAJOR, MINOR และ PATCH ดูกล่องสามกล่องที่มุมขวาบน เลขนี้บอกว่าเวอร์ชันใหม่ใช้แทนของเดิมได้หรือไม่',
        'ถ้า MAJOR ขึ้น แปลว่ามีการเปลี่ยนแปลงที่ใช้ร่วมกับของเดิมไม่ได้',
        'ถ้าเพิ่มความสามารถโดยที่ของเดิมยังใช้ได้ ให้ขึ้น MINOR และถ้าแก้บั๊กอย่างเดียวให้ขึ้น PATCH กฎนี้มาจาก semver.org ส่วนโรงงานอาจตั้งเลขแบบอื่น ให้ถามพี่',
        'โปรแกรมควรเขียนเลขเวอร์ชันลงใน datalog ทุกแถว ดูตาราง datalog ด้านล่างที่มีคอลัมน์ sw_ver เพราะถ้าบอร์ดเสียทีหลัง เราจะรู้ว่าทดสอบด้วยเวอร์ชันไหน',
        'เมื่อจะปล่อย ให้ติด tag ที่ commit ที่ปล่อย ด้วยคำสั่ง git tag -a ซึ่งเก็บชื่อคนติด วันที่ และข้อความ เอกสาร Git บอกว่าแบบนี้ไว้ใช้ตอนปล่อย',
        'คำสั่ง push ปกติไม่ส่ง tag ไปด้วย เราจึงต้องสั่ง git push origin ตามด้วยชื่อ tag เอง แล้วใช้ git tag ดูรายชื่อ tag ทั้งหมด',
        'คำสั่ง git show ตามด้วยชื่อ tag บอกว่าใครติด ติดเมื่อไร และติดที่ commit ไหน',
        'ควรถือว่า tag ที่ปล่อยแล้วไม่เปลี่ยน ถึง Git จะย้าย tag ได้ แต่คนที่ดึงไปแล้วจะได้โค้ดคนละตัวกับเรา จึงให้ออกเลขใหม่แทน'],
      p: 'เลข `MAJOR.MINOR.PATCH` บอกว่าเวอร์ชันใหม่ **ใช้แทนของเดิมได้ไหม** เขียนเลขเวอร์ชันลง datalog ทุกแถว ติด tag แบบ `-a` ที่ commit ที่ปล่อย แล้ว `git push origin v1.3.0` เพราะ push ปกติไม่ส่ง tag',
      photos: [],
      kv: [['MAJOR ขึ้น', 'เปลี่ยนแบบใช้ร่วมของเดิมไม่ได้'], ['MINOR ขึ้น', 'เพิ่มความสามารถ ของเดิมยังใช้ได้'], ['PATCH ขึ้น', 'แก้บั๊ก ของเดิมยังใช้ได้'], ['git push origin v1.3.0', 'push ปกติไม่ส่ง tag ต้องสั่งเอง']],
      mis: ['ย้าย tag ที่ปล่อยแล้วไปชี้ commit ใหม่ (Git ทำได้) คนที่ดึงไปแล้วได้โค้ดคนละตัวกับเรา ให้ออกเลขใหม่แทน', 'ลืม push tag คนอื่นหาเวอร์ชันที่ปล่อยไม่เจอ'],
      q: {q: 'ปล่อย v1.2.0 แล้ว รอบนี้แก้บั๊กอย่างเดียว ของเดิมยังใช้ได้ เลขถัดไปคืออะไร', o: ['v2.0.0', 'v1.3.0', 'v1.2.1'], a: 2, w: 'แก้บั๊กอย่างเดียวขึ้น PATCH'}},
    {t: 'pull request และ code review',
      say: ['pull request หรือ PR คือคำขอรวม branch ของเราเข้า main ดูเส้น branch สีม่วงที่แยกออกจาก main ที่มุมขวาบน เราเปิด PR บนเว็บของเซิร์ฟเวอร์ Git เช่น GitHub หรือ GitLab',
        'จากนั้นพี่ในทีมจะอ่าน diff ซึ่งเป็นบรรทัดที่เราเปลี่ยน และคอมเมนต์ที่บรรทัดนั้นโดยตรง',
        'เรื่องแรกที่ผู้รีวิวมักดูคือความปลอดภัย ต้องตั้งขีดจำกัดกระแสก่อนเปิดไฟ และต้องปิดไฟใน finally ใน diff ตัวอย่างนี้เปิดไฟก่อนตั้งกระแส และ OUTP OFF ไม่อยู่ใน finally',
        'เรื่องต่อมาคือการดักผิด retry ต้องมีเพดาน และ error ต้องไม่ถูกกลืนเงียบ เช่น except แล้ว pass',
        'ผู้รีวิวยังดูว่าเปลี่ยนเกณฑ์ค่าไหน มีเอกสารรองรับไหม หน่วยถูกไหม และดูว่าไม่มีชื่อเครื่อง path หรือรหัสผ่านฝังอยู่ในโค้ด',
        'เราแก้ตามคอมเมนต์แล้ว push เพิ่ม PR จะอัปเดตเอง และควรทำ PR ให้เล็กจนอ่านจบในสิบห้านาที เพราะรีวิวได้ละเอียดกว่า และควรแนบ datalog หรือ log เป็นหลักฐานว่ารันจริงแล้ว',
        'เมื่อพี่อนุมัติแล้วจึงรวมเข้า main ได้ ห้ามรวมก่อนอนุมัติ',
        'ถูกคอมเมนต์เยอะไม่ใช่เรื่องเสียหน้า เพราะรีวิวมีไว้จับบั๊กก่อนถึงไลน์'],
      p: 'PR คือคำขอรวม branch ของเราเข้า `main` พี่อ่าน `diff` แล้วคอมเมนต์ที่บรรทัด เราแก้แล้ว push เพิ่ม และรวมได้ **หลังอนุมัติเท่านั้น** ถูกคอมเมนต์เยอะไม่ใช่เรื่องเสียหน้า **รีวิวมีไว้จับบั๊กก่อนถึงไลน์**',
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายไฟมีปุ่ม CURRENT สำหรับขีดจำกัดกระแส ผู้รีวิวดูว่าโค้ดตั้งค่านี้ก่อนเปิดไฟ'}],
      kv: [['ความปลอดภัย', 'ตั้งขีดจำกัดกระแสก่อนเปิดไฟ ปิดไฟใน finally'], ['การดักผิด', 'retry มีเพดาน error ไม่ถูกกลืนเงียบ'], ['ค่าตายตัว', 'ชื่อเครื่อง path รหัสผ่าน ไม่ฝังในโค้ด'], ['ขนาด', 'PR เล็ก อ่านจบใน 15 นาที']],
      mis: ['แก้ไฟล์บนสถานีในไลน์ตรง ๆ ไม่ผ่าน Git สถานีแต่ละตัวรันโค้ดไม่เหมือนกัน'],
      q: {q: 'รวม branch เข้า main ได้เมื่อไร', o: ['ทันทีที่ push', 'หลังพี่อนุมัติ PR', 'เมื่อไม่มีใครคอมเมนต์ภายในหนึ่งชั่วโมง'], a: 1, w: 'รวมเข้า main ได้หลังอนุมัติเท่านั้น'}},
    {t: 'เช็กลิสต์ก่อนปล่อย',
      say: ['ก่อนปล่อยเวอร์ชันใหม่เข้าไลน์ ต้องผ่านเช็กลิสต์ โรงงานทั่วไปมีเช็กลิสต์ของตัวเอง และข้อที่เห็นที่มุมขวาบนคือข้อที่เจอบ่อย',
        'ข้อแรกคือรันกับ golden unit ซึ่งเป็นบอร์ดดีที่รู้ผลแล้ว ต้องได้ PASS ดูไฟที่โต๊ะทดสอบซึ่งขึ้นสีเขียว',
        'ข้อที่สองคือรันกับบอร์ดที่รู้ว่าเสีย ซึ่งต้องได้ FAIL',
        'ข้อนี้สำคัญ เพราะโปรแกรมที่ตอบ PASS ตลอดก็ผ่าน golden unit ได้ ถ้าบอร์ดเสียจับไม่ได้ โปรแกรมอาจปล่อยของเสียผ่าน',
        'ข้อที่สามคือเทียบ datalog กับเวอร์ชันเก่า ค่าต้องเท่าเดิม',
        'ข้อที่สี่คือเวลาทดสอบต้องไม่เพิ่มเกินที่ตกลงไว้',
        'ข้อที่ห้าคือผ่านรีวิวและเอกสารอนุมัติ และข้อที่หกคือติด tag แล้ว push tag',
        'เมื่อครบทุกข้อแล้วจึงปล่อย ดูสถานีในไลน์ทั้งสามตัวที่เปลี่ยนเลขเป็น v1.3.0'],
      p: 'ครบทุกข้อค่อยปล่อย golden unit ต้องผ่าน **บอร์ดที่รู้ว่าเสียต้อง FAIL** datalog ต้องเท่าเดิม เวลาต้องไม่เพิ่มเกินที่ตกลง ผ่านรีวิวและอนุมัติ แล้วติด tag และ push tag',
      photos: [],
      kv: [['golden unit', 'ต้องผ่าน'], ['บอร์ดที่รู้ว่าเสีย', 'ต้อง FAIL'], ['datalog เทียบเวอร์ชันเก่า', 'ค่าเท่าเดิม'], ['เวลาทดสอบ', 'ไม่เพิ่มเกินที่ตกลง']],
      mis: ['ปล่อยโดยไม่ลองกับบอร์ดเสีย โปรแกรมที่ตอบ PASS ตลอดก็ผ่าน golden unit ได้'],
      q: {q: 'โปรแกรมใหม่ผ่าน golden unit แล้ว ทำไมยังต้องรันกับบอร์ดที่รู้ว่าเสีย', o: ['เพื่อจับเวลา', 'เพราะโปรแกรมที่ตอบ PASS ตลอดก็ผ่าน golden ได้', 'เพื่อให้บอร์ดเสียผ่าน'], a: 1, w: 'บอร์ดเสียต้องจับได้ ไม่งั้นโปรแกรมอาจปล่อยของเสียผ่าน'}},
    {t: 'ถอยกลับ ECO และบันทึกการปล่อย',
      say: ['สมมุติว่าปล่อย v1.3.0 แล้ว ไลน์ fail เพิ่ม ดูสถานีในไลน์ที่ไฟเป็นสีแดง',
        'ขั้นแรกคือวาง v1.2.0 ซึ่งใช้ได้ดีกลับลงสถานี การถอยโปรแกรมในไลน์คือขั้นตอน deploy ของโรงงาน',
        'ส่วนใน Git เราใช้ git switch --detach เพื่อดูโค้ดเก่าในเครื่องเรา โดยที่ไลน์ไม่เปลี่ยน และใช้ git revert ซึ่งไม่ลบประวัติ แต่สร้าง commit ใหม่ที่หักล้างของที่แก้ไว้ แล้วออกเป็น v1.3.1',
        'การ deploy แยกจาก Git เพราะ revert แก้ประวัติใน Git เพื่อออกเวอร์ชันถัดไป ส่วนขั้นตอนถอยจริงให้ถามพี่ที่หน้างาน',
        'ในโรงงาน การแก้โปรแกรมหรือเกณฑ์ที่มีผลกับผลทดสอบมักต้องผ่านเอกสารเปลี่ยนแปลง เช่น ECO หรือ ECN ก่อนใช้ในไลน์ ลำดับคือขอเปลี่ยน ทดสอบ อนุมัติ แล้วจึงปล่อย Git บอกว่าแก้อะไร ส่วน ECO บอกว่าใครอนุมัติให้ใช้',
        'ชื่อเอกสารและคนเซ็นของแต่ละโรงงานไม่เหมือนกัน ให้ถามพี่ที่หน้างาน',
        'ทุกครั้งที่ปล่อยให้เขียนบันทึกการปล่อยสั้น ๆ ดูตารางด้านล่างที่มีสิ่งที่เปลี่ยน เหตุผล ผลกับเกณฑ์ สิ่งที่ใช้ทดสอบ เลขเอกสาร และเวอร์ชันที่จะถอยกลับไป คนกะดึกอ่านแล้วจะรู้ว่าอะไรเปลี่ยน',
        'สรุปว่าเวอร์ชันที่ปล่อยแล้วควรมี tag ผ่านรีวิว เช็กลิสต์ และเอกสารอนุมัติ และต้องมีทางถอยกลับ'],
      p: 'ถ้าเวอร์ชันใหม่ทำให้ไลน์ fail เพิ่ม ให้ **deploy เวอร์ชันเก่ากลับ** ก่อน แล้วใช้ `git revert` ซึ่ง **ไม่ลบประวัติ** เพื่อออกเวอร์ชันถัดไป Git บอกว่าแก้อะไร ส่วน ECO บอกว่าใครอนุมัติให้ใช้',
      photos: [],
      kv: [['deploy v1.2.0 กลับ', 'ถอยโปรแกรมในไลน์ ขั้นตอนของโรงงาน'], ['git switch --detach v1.2.0', 'ดูโค้ดเก่าในเครื่องเรา ไลน์ไม่เปลี่ยน'], ['git revert', 'สร้าง commit ใหม่ที่หักล้าง ไม่ลบประวัติ'], ['ECO หรือ ECN', 'ขอเปลี่ยน ทดสอบ อนุมัติ ปล่อย']],
      mis: ['แก้ไฟล์บนสถานีในไลน์ตรง ๆ ไม่ผ่าน Git สถานีแต่ละตัวรันโค้ดไม่เหมือนกัน', 'ย้าย tag ที่ปล่อยแล้วไปชี้ commit ใหม่ ให้ออกเลขใหม่แทน'],
      q: {q: 'git revert ทำอะไรกับประวัติ', o: ['ลบ commit ที่ผิดทิ้ง', 'สร้าง commit ใหม่ที่กลับค่าที่แก้ไว้ ประวัติไม่หาย', 'ย้าย tag กลับไป v1.2.0'], a: 1, w: 'revert ไม่ลบประวัติ แต่เพิ่ม commit ที่กลับค่าที่แก้ไว้'}}
  ],
  draw(api) {
    I = api.iso(27, 520, 175);
    const {P, fy, fx, text, line, path, cbox, ic, pts} = I;
    const hl = (id, a) => `<polygon class="x214-hl" id="${id}" points="${pts(a)}"/>`;
    const r3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-1, 22, 0, 15);
    for (const k in NET) s += path(NET[k], 'x214-net');
    // our laptop
    const lap = (x, y, id) => { let o = cbox(x, y, 0, 3, 2, .12, '#9aa3ab') + cbox(x + .1, y + .1, .12, 2.8, 1.8, .02, '#3a3f45') + fx(x, y, y + 2, .14, 1.9, 'x214-scr'); for (let i = 0; i < 4; i++) o += `<line class="x214-cl ${i % 2 ? 'y' : ''}" id="${id}${i}" ${(() => { const [a1, b1] = P(x - .01, y + .3, 1.6 - i * .33), [a2, b2] = P(x - .01, y + .9 + (i % 3) * .3, 1.6 - i * .33); return `x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a2.toFixed(1)}" y2="${b2.toFixed(1)}"`; })()}/>`; return o; };
    s += cbox(-.4, 11.6, 0, 3.8, 2.8, .02, '#d9dde1') + lap(0, 12, 'x214cl') + text(1.5, 14.4, 0, 'โน้ตบุ๊กของเรา', 'x214-lb', 18) + hl('x214hdev', r3(-.4, 11.6, 3.4, 14.4, .1));
    // Git server
    s += cbox(5, 6, 0, 2.2, 2.2, 3.2, '#3a3f45');
    for (let i = 0; i < 4; i++) s += fy(8.2, 5.15, 7.05, .3 + i * .72, .82 + i * .72, '') .replace('class=""', 'style="fill:#262a2f;stroke:#555"');
    for (let i = 0; i < 3; i++) { const [x, y] = P(6.7, 8.2, .55 + i * .72); s += `<circle class="x214-led" id="x214led${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`; }
    s += text(6.1, 7.1, 3.3, 'เซิร์ฟเวอร์ Git', 'x214-lb', -10) + hl('x214hgit', r3(4.8, 5.8, 7.4, 8.4, 3.3));
    // reviewer
    s += cbox(12, 1, 0, 3.8, 2.8, .02, '#d9dde1');
    { const x = 12.4, y = 1.4; s += cbox(x, y, 0, 3, 2, .12, '#9aa3ab') + cbox(x + .1, y + .1, .12, 2.8, 1.8, .02, '#3a3f45') + fx(x, y, y + 2, .14, 1.9, 'x214-scr'); const [a, b] = P(x - .01, y + 1, 1.2); s += `<rect id="x214cur" x="${(a - 2).toFixed(1)}" y="${(b - 6).toFixed(1)}" width="4" height="10" style="fill:#f4c64e"/>`; }
    s += text(13.9, 3.8, 0, 'พี่ผู้รีวิว', 'x214-lb', 18) + hl('x214hrev', r3(12, 1, 15.8, 3.8, .1));
    // test bench: bench PSU, golden unit, known-bad board
    s += cbox(6, 11, 0, 7.4, 3.4, .25, '#c3c8cc');
    s += cbox(6.3, 11.3, .25, 1.6, 1.6, 1.1, '#e3e5e8') + fy(12.9, 6.4, 7.8, .45, 1.2, '').replace('class=""', 'style="fill:#2a1212;stroke:#555"');
    s += text(7.1, 12.9, .85, '3.30', 'x214-lt', 4).replace('class="x214-lt"', 'class="x214-lt" style="fill:#ff6b5b"') + hl('x214hpsu', r3(6.2, 11.2, 8, 13, 1.4));
    const brd = (x, i, t) => { let o = cbox(x, 11.6, .25, 1.7, 1.3, .08, '#1f6b3a') + ic(x + .5, 11.9, .7, .6, '', {z: .33, pins: 3}); const [lx, ly] = P(x + .85, 13.2, .5); o += `<circle class="x214-lamp" id="x214lp${i}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5"/><text class="x214-lt" id="x214lt${i}" x="${lx.toFixed(1)}" y="${(ly + 20).toFixed(1)}" text-anchor="middle">...</text>`; o += text(x + .85, 14.4, .25, t, 'x214-lb', 18); return o; };
    s += brd(8.4, 0, 'golden unit') + brd(11.2, 1, 'บอร์ดที่รู้ว่าเสีย');
    s += hl('x214hbench', r3(6, 11, 13.4, 14.4, .3));
    // three line stations
    ST.forEach((x, i) => { s += cbox(x, 7, 0, 2.1, 1.6, 1.6, '#c9cdd2') + fy(8.6, x + .12, x + 1.98, .7, 1.4, 'x214-scr'); const [a, b] = P(x + 1.05, 7.8, 1.6); s += `<text class="x214-sv" id="x214sv${i}" x="${a.toFixed(1)}" y="${(b + 4).toFixed(1)}" text-anchor="middle">v1.2.0</text>`; const [c, d] = P(x + 1.8, 8.6, .35); s += `<circle class="x214-sled ok" id="x214sl${i}" cx="${c.toFixed(1)}" cy="${d.toFixed(1)}" r="3.4"/>`; s += text(x + 1.05, 8.6, 0, 'สถานี ' + (i + 1), 'x214-lb', 18); });
    s += hl('x214hline', r3(14.8, 6.8, 22.3, 8.8, 1.7));
    for (let i = 0; i < 18; i++) s += `<circle class="x214-dot" id="x214d${i}" r="4.6"/>`;
    // terminal + panel
    s += `<rect class="x214-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x214-tt" x="${TM.x + 12}" y="${TM.y + 17}">โน้ตบุ๊กของเรา (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x214-tl" id="x214t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    s += `<rect class="x214-pb" x="${FP.x}" y="${FP.y}" width="${FP.w}" height="${FP.h}" rx="6"/><g id="x214pn"></g>`;
    return s;
  },
  init(api) { pRender(api); },
  before(api, k) {
    resetScene(api); frame(api, 0);
    tSet(api, [{t: 'dev$ ', c: 'p'}]);
    sv = {cur: '1.2.0', kind: 1, used: false}; rv = []; ck = {build: 'ok', old: 42, nw: 47, lim: 3}; rb = -1; nf = [true, true, true, true, true, true];
    Object.assign(PN, {mode: 'none', ver: [1, 2, 0], bump: -1, commits: 4, tags: [[1, 'v1.2.0']], branch: 0, merged: false, prStep: -1, cm: [], ck: [0, 0, 0, 0, 0, 0], roll: -1, eco: -1}); pRender(api);
    [() => datalogB(api, '1.3.0', 0), () => reviewB(api, ''), () => checkB(api), () => noteB(api, 0)][k]();
  },
  step(api, k) { setP(api, {mode: 'none', ck: [0, 0, 0, 0, 0, 0]}); CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    Object.assign(M, {push: 0, pr: 0, prBack: 0, bench: 0, line: 0}); frame(api, 0); api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x214hdev']); api.chip(780, 230, 'กดเตรียมเวอร์ชันใหม่'); fire((async () => { M.push = 1; await spin(api, 4000); M.push = 0; frame(api, 0); })()); }
      if (i === 1) { hp(api, ['x214hbench']); api.chip(780, 230, 'ทำเช็กลิสต์ทีละข้อ'); fire((async () => { M.bench = 1; await spin(api, 4000); M.bench = 0; frame(api, 0); })()); }
      if (i === 2) { hp(api, ['x214hrev', 'x214hgit']); api.chip(780, 230, 'รีวิว อนุมัติ ติด tag แล้ว push tag'); fire(spin(api, 4000)); }
      if (i === 3) { hp(api, ['x214hline']); api.chip(780, 230, 'ปล่อย หรือส่งกลับแก้'); fire((async () => { M.line = 1; await spin(api, 3500); M.line = 0; frame(api, 0); })()); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ปล่อยเวอร์ชันเอง', run: 'เตรียมเวอร์ชันใหม่',
    photos: [{f: 'bench_psu.jpg', t: 'ตอนรันกับ golden unit และบอร์ดเสีย ดูว่าแหล่งจ่ายไฟตั้งขีดจำกัดกระแสไว้ก่อนเปิดไฟ'}],
    say: ['ในห้องทดลองนี้ ให้กดเตรียมเวอร์ชันใหม่ แล้วเราจะได้ v1.3.0 หนึ่งชุด ซึ่งอาจมีปัญหาซ่อนอยู่หรือไม่มีก็ได้',
      'ให้ทำเช็กลิสต์ทีละข้อ คือรันกับ golden unit รันกับบอร์ดที่รู้ว่าเสีย เทียบ datalog และจับเวลา แล้วดูผลที่มุมขวาบน',
      'จากนั้นเปิด PR ให้พี่รีวิว ส่งเอกสารขออนุมัติ แล้วติด tag และ push tag',
      'สุดท้ายตัดสินใจว่าจะปล่อยเข้าไลน์ หรือส่งกลับแก้พร้อมบอกปัญหา ด้านขวาจะบอกว่าเราพลาดตรงไหน'],
    enter(api) {
      resetScene(api); frame(api, 0); LB = null;
      tSet(api, [{t: 'dev$ ', c: 'p'}]); Object.assign(PN, {ck: [0, 0, 0, 0, 0, 0]}); setP(api, {mode: 'check'}); checkB(api);
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      resetScene(api);
      LB = {v: VAR[Math.floor(Math.random() * VAR.length)], did: [], busy: false, done: null, pick: 0, rev: 0, eco: 0, tag: 0, ptag: 0, early: false};
      PN.ck = [0, 0, 0, 0, 0, 0]; setP(api, {mode: 'check'}); checkB(api); labCard(api); api.side(labSide(api));
      M.push = 1; hp(api, ['x214hdev', 'x214hgit']);
      tSet(api, [{t: '# เวอร์ชันใหม่ (ตัวอย่าง)', c: 'p'}]);
      await Promise.all([spin(api, 1800), tType(api, 'git log --oneline -1', ['4c7e2a1 PSU timeout 2 s เป็น 5 s'])]);
      M.push = 0; hp(api, []); api.chip(780, 230, 'ทำเช็กลิสต์ก่อนตัดสินใจ');
      await spin(api, 2000);
    }
  }
});
}
