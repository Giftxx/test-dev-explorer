/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 12 ลดเวลาทดสอบ
   Facts: TestBench/handbook/summary2/p12_testtime.py (1 s x volume, measure with perf_counter, Pareto of step times,
   fixed sleep vs wait_until, *OPC?, NPLC/aperture table for Keysight Truevolt, parallel slots with a Lock, TestStand
   Parallel/Batch, พลาดบ่อย box). Sample numbers are the page's own (100 s Pareto, 2,000 boards x 300 days, 240 s vs ~92 s).
   Real computation: hours returned per year, Pareto sort and what halving each step returns, fixed sleep vs polling time,
   NPLC x 20 ms per reading and mains rejection, sequential vs parallel time with a shared DMM (W + n*M),
   and a lab that runs a station timeline with the learner's changes. */
{
const E = TDX.api.esc;
const quiet = p => Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
const talking = () => !!document.querySelector('#teach li.now');
const G = {cu: 0};
const cut = tok => { if (tok !== G.cu) throw 'cut'; };
const run = (api, fn) => { const tok = ++G.cu; quiet(fn(tok)); };
const f1 = v => (Math.round(v * 10) / 10).toLocaleString('en-US', {maximumFractionDigits: 1});
const fmtN = v => Math.round(v).toLocaleString('en-US');

/* ---------- the page's sample numbers ---------- */
const PARETO = [['รอบูต', 45, 'boot'], ['PRBS', 30, 'prbs'], ['sleep รวม', 12, 'sleep'], ['วัดไฟ DMM', 8, 'dmm'], ['อ่าน EEPROM', 3, 'eep'], ['อื่นๆ', 2, 'oth']];
// one board in run order (the 12 s of sleeps are spread over three places: ตัวอย่าง)
const ORDER = [['boot', 45], ['eep', 3], ['sleep', 4], ['dmm', 8], ['sleep', 4], ['prbs', 30], ['sleep', 4], ['oth', 2]];
const NAME = {boot: 'รอบูต', eep: 'EEPROM', sleep: 'sleep', dmm: 'DMM', prbs: 'PRBS', oth: 'อื่นๆ', wait: 'รอคิว', meas: 'วัด', poll: 'วนเช็ก'};
const NPLC = [[0.02, false], [0.2, false], [1, true], [10, true], [100, true]];   // [NPLC, rejects mains]
const msOf = n => n * 20;                                                          // 50 Hz: one power-line cycle = 20 ms

/* ---------- layout ---------- */
let I;
const CP = {x: 540, y: 8, w: 490, lh: 17.6, n: 16};          // code panel (flat)
const TP = {x: 10, y: 336, w: 1020, h: 266};                  // timeline panel (flat)
const TL0 = 182, TL1 = 1004;                                  // bar area x range
const SLOTX = i => .4 + i * 1.75;
const M = {ph: 0, belt: false, boot: [0, 0, 0, 0], probe: -1, prbs: false, dmmBusy: false, play: null, lock: false};
let tlCfg = null, beltT = 0, blink = 0, ph = 0;

/* ---------- flat code panel ---------- */
let CL = [], cTok = 0, cHL = [-1, -1];
function fmt(t) {
  let pre = '', m = /^(\$ )/.exec(t);
  if (m) { pre = `<tspan class="p">${E(m[1])}</tspan>`; t = t.slice(m[1].length); }
  let cm = '', ci = t.search(/(^|\s)# /);
  if (ci >= 0) { const k = t[ci] === ' ' ? ci + 1 : ci; cm = `<tspan class="c">${E(t.slice(k))}</tspan>`; t = t.slice(0, k); }
  const body = t.split(/('[^']*'|"[^"]*")/).map((s, i) => i % 2 ? `<tspan class="s">${E(s)}</tspan>` : E(s).replace(/\b(import|from|def|return|with|as|for|in|while|if|try|finally|yield|lambda|True|False)\b/g, '<tspan class="k">$1</tspan>')).join('');
  return pre + body + cm;
}
const norm = ls => ls.map(l => typeof l === 'string' ? {t: l} : l);
function cRender(api) {
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x12c' + i); if (!e) return; const l = CL[i]; e.innerHTML = l ? (l.c ? E(l.t) : fmt(l.t)) : ''; e.setAttribute('class', 'x12-cl ' + (l?.c || '')); }
  const h = api.q('#x12chl'); if (!h) return;
  const [a, b] = cHL; h.style.opacity = a < 0 ? 0 : 1;
  if (a >= 0) { h.setAttribute('y', (CP.y + 28 + a * CP.lh).toFixed(1)); h.setAttribute('height', ((b - a + 1) * CP.lh).toFixed(1)); }
}
function cSet(api, title, lines, hl = -1) { cTok++; CL = norm(lines).slice(0, CP.n); cHL = Array.isArray(hl) ? hl : [hl, hl]; api.q('#x12ct').textContent = title; cRender(api); }
function cHi(api, a, b = a) { cHL = [a, b]; cRender(api); }
async function cType(api, lines) {
  const tok = ++cTok;
  for (const l of norm(lines)) {
    if (CL.length >= CP.n) CL.shift();
    CL.push({t: '', c: l.c}); const k = CL.length - 1; cHL = [k, k];
    const step = l.c ? l.t.length : 3;
    for (let j = step; j < l.t.length + step; j += step) { if (tok !== cTok) return; CL[k].t = l.t.slice(0, j); cRender(api); await api.sleep(l.c ? 80 : 22); }
  }
}

/* ---------- flat timeline panel ----------
   cfg = {title, max (s), lanes: [{y, label, h, segs: [[t0, t1, cls, text]]}], extra: svg string, axis: true, ticks} */
const sx = (cfg, t) => TL0 + (TL1 - TL0) * t / cfg.max;
function tlSet(api, cfg) {
  tlCfg = cfg; api.q('#x12tt').textContent = cfg.title || '';
  let s = '';
  if (cfg.axis !== false && cfg.lanes?.length) {
    const yA = Math.max(...cfg.lanes.map(l => l.y + (l.h || 22))) + 6, st = cfg.tick || cfg.max / 10;
    s += `<line class="x12-ax" x1="${TL0}" y1="${yA}" x2="${TL1}" y2="${yA}"/>`;
    for (let t = 0; t <= cfg.max + 1e-9; t += st) s += `<line class="x12-ax" x1="${sx(cfg, t).toFixed(1)}" y1="${yA}" x2="${sx(cfg, t).toFixed(1)}" y2="${yA + 5}"/><text class="x12-at" x="${sx(cfg, t).toFixed(1)}" y="${yA + 18}" text-anchor="middle">${f1(t)}${t + st > cfg.max + 1e-9 ? ' ' + (cfg.unit || 's') : ''}</text>`;
  }
  (cfg.lanes || []).forEach((l, i) => {
    const h = l.h || 22;
    s += `<text class="x12-ll ${l.c || ''}" x="${TL0 - 10}" y="${l.y + h * .5 + 5}" text-anchor="end">${E(l.label)}</text>`;
    l.segs.forEach(([a, b, c, t], j) => {
      const x = sx(cfg, a), w = Math.max(1.5, sx(cfg, b) - x);
      s += `<g class="x12-sg ${c}" id="x12s${i}_${j}"><rect x="${x.toFixed(1)}" y="${l.y}" width="${w.toFixed(1)}" height="${h}" rx="2"/>${t && w > t.length * 6.5 ? `<text x="${(x + w / 2).toFixed(1)}" y="${l.y + h * .5 + 5}" text-anchor="middle">${E(t)}</text>` : ''}</g>`;
    });
  });
  api.q('#x12tlg').innerHTML = s + (cfg.extra || '');
  const p = api.q('#x12ph'), lanes = cfg.lanes || [];
  if (cfg.playhead === false || !lanes.length) { p.style.opacity = 0; api.q('#x12pt').textContent = ''; return; }
  p.style.opacity = 1; p.setAttribute('y1', Math.min(...lanes.map(l => l.y)) - 8); p.setAttribute('y2', Math.max(...lanes.map(l => l.y + (l.h || 22))) + 4);
  setPH(api, 0);
}
function setPH(api, t) {
  if (!tlCfg) return; M.ph = t;
  const x = sx(tlCfg, Math.min(t, tlCfg.max)), p = api.q('#x12ph');
  p.setAttribute('x1', x.toFixed(1)); p.setAttribute('x2', x.toFixed(1));
  const pt = api.q('#x12pt'); pt.setAttribute('x', Math.min(TL1 - 30, x + 6).toFixed(1)); pt.setAttribute('y', (+p.getAttribute('y1') + 2).toFixed(1)); pt.textContent = tlCfg.lanes?.length && tlCfg.playhead !== false ? f1(Math.min(t, tlCfg.max)) + ' ' + (tlCfg.unit || 's') : '';
  // light the segment under the playhead
  (tlCfg.lanes || []).forEach((l, i) => l.segs.forEach(([a, b], j) => { const g = api.q(`#x12s${i}_${j}`); if (g) g.classList.toggle('now', t >= a && t < b); }));
}
// what the station is doing at time t on lane li (drives the scene)
const phaseAt = (t, li = 0) => { const l = tlCfg?.lanes?.[li]; if (!l) return ''; const s = l.segs.find(([a, b]) => t >= a && t < b); return s ? s[2].split(' ')[0] : ''; };

/* ---------- scene helpers ---------- */
const hp = (api, ids) => api.qa('.x12-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => {
  const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c);
  const ch = api.svg.querySelector('#chip'), w = +(ch?.querySelector('rect')?.getAttribute('width') || 0);   // keep scene chips off the code panel
  if (w && x + dx + w > CP.x - 8) ch.setAttribute('transform', `translate(${Math.max(4, CP.x - 8 - w).toFixed(1)},${(y + dy - 14).toFixed(1)})`);
};
function probeTo(api, i) {
  M.probe = i; const e = api.q('#x12probe');
  if (i < 0) { e.style.opacity = 0; return; }
  const pts = [[8, 1.7, .8], [7.6, 1.7, 1.4], [SLOTX(i) + .8, 1.6, 1.4], [SLOTX(i) + .8, 1.6, .9]].map(p => I.P(...p).map(v => v.toFixed(1)).join(','));
  e.setAttribute('points', pts.join(' ')); e.style.opacity = 1;
}
function dmmShow(api, t) { api.q('#x12dmm').textContent = t; }
function lock(api, on) { M.lock = on; api.q('#x12lock').style.opacity = on ? 1 : 0; }
function nplcShow(api, n) { api.q('#x12nplc').textContent = n == null ? '' : `NPLC ${n}`; }
let nTok = 0;
function tok(api, pt, cls) { const e = api.q('#x12d' + nTok++); if (!e) return; e.setAttribute('class', 'x12-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
const PRBSW = [[-1.1, 1.2, .9], [-.4, 1.2, .9], [-.4, 2.2, .9], [SLOTX(0) + .2, 2.2, .9]];
function frame(api, dt) {
  ph += dt * .0005; blink += dt; nTok = 0;
  // playhead: M.play = {rate (s of timeline per ms), loop, onEnd}
  if (M.play && tlCfg) {
    let t = M.ph + dt * M.play.rate;
    if (t >= tlCfg.max) { if (M.play.loop) { t = 0; M.play.lap = (M.play.lap || 0) + 1; M.play.onLap?.(); } else { t = tlCfg.max; const f = M.play.onEnd; M.play = null; f?.(); } }
    setPH(api, t);
    if (M.play?.drive) M.play.drive(t);
  }
  // board LEDs: booting = blinking amber, ready = green, idle = dark
  for (let i = 0; i < 4; i++) { const e = api.q('#x12led' + i); if (!e) continue; const st = M.boot[i]; e.setAttribute('class', 'x12-led ' + (st === 1 ? (Math.floor(blink / 220 + i) % 2 ? 'amb' : '') : st === 2 ? 'grn' : st === 3 ? 'red' : '')); }
  // DMM digits flicker while it measures
  if (M.dmmBusy) { if (Math.floor(blink / 120) !== Math.floor((blink - dt) / 120)) dmmShow(api, (3.298 + Math.random() * .006).toFixed(4) + ' V'); }
  api.q('#x12dlamp').setAttribute('class', 'x12-dl' + (M.dmmBusy ? ' on' : ''));
  // PRBS traffic between the PC and slot 1
  if (M.prbs) { const S = PRBSW.map(p => I.P(...p)); for (let j = 0; j < 3; j++) tok(api, ptAt(S, (ph * 2 + j / 3) % 1), j % 2 ? 'b' : 'y'); }
  for (let i = nTok; i < 4; i++) { const e = api.q('#x12d' + i); if (e) e.setAttribute('class', 'x12-dot'); }
  // conveyor: boards come in, wait on the station, leave
  if (M.belt) {
    beltT += dt * .00025;
    for (let j = 0; j < 3; j++) {
      const u = (beltT + j / 3) % 1, x = -3.2 + u * 14, e = api.q('#x12cb' + j);
      const [a, b] = I.P(x, 4.35, .25), [a0, b0] = I.P(0, 4.35, .25);
      e.setAttribute('transform', `translate(${(a - a0).toFixed(1)},${(b - b0).toFixed(1)})`); e.style.opacity = 1;
    }
  }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
function belt(api, on) { M.belt = on; api.qa('.x12-cb').forEach(e => { e.style.opacity = on ? 1 : 0; }); }

/* ---------- timelines for each step ---------- */
const TY = TP.y + 42;
function seqLane(y, label, order = ORDER, c = '') { let t = 0; return {y, label, c, segs: order.map(([k, s]) => { const g = [t, t + s, k, NAME[k]]; t += s; return g; })}; }
function tl0(api, n = 0) {
  const box = (x, w, a, b, c) => `<rect class="x12-cb2 ${c}" x="${x}" y="${TY + 70}" width="${w}" height="62" rx="8"/><text class="x12-cv ${c}" x="${x + w / 2}" y="${TY + 98}" text-anchor="middle">${a}</text><text class="x12-cs" x="${x + w / 2}" y="${TY + 120}" text-anchor="middle">${b}</text>`;
  const ex = box(TL0 - 160, 150, '1 วินาที', 'ลดได้ต่อบอร์ด', 'y') + `<text class="x12-x" x="${TL0 + 10}" y="${TY + 110}">×</text>` + box(TL0 + 36, 180, '2,000 บอร์ด', 'ต่อวัน', 'b') + `<text class="x12-x" x="${TL0 + 236}" y="${TY + 110}">×</text>` + box(TL0 + 262, 140, '300 วัน', 'ต่อปี', 'b')
    + `<text class="x12-x" x="${TL0 + 420}" y="${TY + 110}">=</text><rect class="x12-cb2 g" x="${TL0 + 448}" y="${TY + 70}" width="370" height="62" rx="8"/><text class="x12-cv g" id="x12tot" x="${TL0 + 633}" y="${TY + 98}" text-anchor="middle"></text><text class="x12-cs" id="x12hr" x="${TL0 + 633}" y="${TY + 120}" text-anchor="middle"></text>`
    + `<text class="x12-cs" x="${TL0 - 160}" y="${TY + 162}">ตัวเลขทั้งหมดเป็นตัวอย่างจากหน้า 12 ใช้ยอดผลิตจริงจากพี่ บอร์ดที่ผ่านสถานีในภาพ: </text><text class="x12-cv" id="x12cnt" x="${TL0 + 400}" y="${TY + 163}">${n}</text>`;
  tlSet(api, {title: 'เวลาบอร์ดหนึ่งแผ่นบนสถานี (ตัวอย่าง 100 s) และเวลาที่ได้คืนต่อปี', max: 100, tick: 10, lanes: [seqLane(TY, 'บอร์ด 1 แผ่น')], extra: ex});
}
function costShow(api, k) { // k: 0..1 counting up
  const tot = 600000 * k; api.q('#x12tot').textContent = fmtN(tot) + ' วินาที'; api.q('#x12hr').textContent = k >= 1 ? '≈ 167 ชั่วโมงสถานีต่อปี' : '≈ ' + fmtN(tot / 3600) + ' ชั่วโมง';
}
let pareto = false, halved = '';
function tl1(api) {
  const lanes = [seqLane(TY, 'ลำดับจริง')];
  let ex = '';
  if (pareto) {
    PARETO.forEach(([n, s, k], i) => { const y = TY + 46 + i * 25, sv = halved === k ? s / 2 : s; lanes.push({y, label: n, h: 19, segs: [[0, sv, k, `${f1(sv)} s`]].concat(halved === k ? [[sv, s, 'gone', '']] : [])}); });
    ex = `<text class="x12-cs" x="${sx({max: 100}, 47)}" y="${TY + 60}">← แท่งยาวสุด เริ่มแก้ที่นี่</text>`;
  }
  tlSet(api, {title: pareto ? 'เวลาแต่ละขั้น เรียงจากยาวไปสั้น (ตัวอย่างหน้า 12)' : 'จับเวลาทุกขั้นของบอร์ดหนึ่งแผ่น (ตัวอย่าง)', max: 100, tick: 10, lanes, extra: ex, playhead: !pareto});
}
let s2 = {ready: 1.2, sleep: 5, timeout: 5, nplc: 1, n: 40};
function tl2(api, showN = true) {
  const r = s2.ready, polled = Math.ceil(r / .05 - 1e-9) * .05, okPoll = r <= s2.timeout;
  const lanes = [
    {y: TY, label: `sleep(${s2.sleep}) ตายตัว`, segs: [[0, Math.min(r, s2.sleep), 'busy', r <= s2.sleep ? 'บอร์ดเตรียมตัว' : 'ยังไม่พร้อม'], ...(s2.sleep > r ? [[r, s2.sleep, 'waste', `รอเปล่า ${f1(s2.sleep - r)} s`]] : [])]},
    {y: TY + 34, label: 'วนเช็กจนพร้อม', segs: [[0, okPoll ? polled : s2.timeout, okPoll ? 'poll' : 'waste', okPoll ? `${f1(polled)} s` : 'หมดเวลา = fail']]}];
  let ex = `<line class="x12-ready" x1="${sx({max: 6}, r)}" y1="${TY - 8}" x2="${sx({max: 6}, r)}" y2="${TY + 60}"/><text class="x12-cs" x="${sx({max: 6}, r) + 4}" y="${TY - 10}">บอร์ดพร้อมจริง ${f1(r)} s (ตัวอย่าง)</text>`;
  for (let t = .05; t < Math.min(okPoll ? polled : s2.timeout, 6) - 1e-9; t += .05) ex += `<line class="x12-tick" x1="${sx({max: 6}, t).toFixed(1)}" y1="${TY + 56}" x2="${sx({max: 6}, t).toFixed(1)}" y2="${TY + 62}"/>`;
  if (showN) ex += nplcSvg();
  tlSet(api, {title: 'รอตายตัวกับวนเช็ก และ NPLC', max: 6, tick: .5, lanes, extra: ex});
}
function nplcSvg() {
  // 50 Hz mains over 0..240 ms; green window = one reading at the chosen NPLC
  const y0 = TY + 150, amp = 26, X = ms => TL0 + (TL1 - TL0) * ms / 240;
  let d = '';
  for (let ms = 0; ms <= 240; ms += 1) d += (ms ? ' L' : 'M') + X(ms).toFixed(1) + ',' + (y0 - amp * Math.sin(ms / 20 * 2 * Math.PI)).toFixed(1);
  const w = msOf(s2.nplc), rej = NPLC.find(x => x[0] === s2.nplc)?.[1];
  let s = `<text class="x12-ll" x="${TL0 - 10}" y="${y0 + 5}" text-anchor="end">ไฟบ้าน 50 Hz</text><path class="x12-sine" d="${d}"/>`;
  s += `<rect class="x12-win ${rej ? 'ok' : 'bad'}" id="x12win" x="${X(0)}" y="${y0 - amp - 8}" width="${Math.max(2, X(Math.min(w, 240)) - X(0)).toFixed(1)}" height="${amp * 2 + 16}"/>`;
  s += `<text class="x12-cs" x="${X(0)}" y="${y0 + amp + 26}">NPLC ${s2.nplc} = ${f1(w)} ms ต่อการอ่านหนึ่งครั้ง${w > 240 ? ' (ยาวเกินกรอบนี้)' : ''}  ${rej ? 'เฉลี่ยครบรอบ จึงตัดไฟบ้านได้' : 'ไม่ครบรอบ จึงไม่ตัดไฟบ้าน'}</text>`;
  for (let ms = 0; ms <= 240; ms += 40) s += `<text class="x12-at" x="${X(ms)}" y="${y0 + amp + 44}" text-anchor="middle">${ms}${ms === 240 ? ' ms' : ''}</text>`;
  return s;
}
let s3 = {boot: 49, meas: 11, slots: 4};
const parT = s => s.boot + s.slots * s.meas, seqT = s => s.slots * (s.boot + s.meas);
function tl3(api) {
  const S = s3, cols = ['c1', 'c2', 'c3', 'c4'];
  const lanes = [{y: TY, label: 'ทีละช่อง', segs: Array.from({length: S.slots}, (_, i) => [i * (S.boot + S.meas), (i + 1) * (S.boot + S.meas), cols[i], `ช่อง ${i + 1}`])}];
  for (let i = 0; i < S.slots; i++) lanes.push({y: TY + 40 + i * 25, h: 19, label: `ขนาน ช่อง ${i + 1}`, segs: [[0, S.boot, cols[i], 'บูต'], ...(i ? [[S.boot, S.boot + i * S.meas, 'wait', 'รอคิว']] : []), [S.boot + i * S.meas, S.boot + (i + 1) * S.meas, 'meas', 'วัด']]});
  const mx = Math.max(seqT(S), 60);
  const ex = `<text class="x12-tot r" x="${sx({max: mx}, seqT(S))}" y="${TY - 5}" text-anchor="end">${f1(seqT(S))} s</text><text class="x12-tot g" x="${sx({max: mx}, parT(S)) + 8}" y="${TY + 40 + (S.slots - 1) * 25 + 15}">${f1(parT(S))} s${S.boot === 49 && S.meas === 11 && S.slots === 4 ? '  (ทฤษฎี; รูปในเล่ม ≈ 92 s)' : ''}</text>`;
  tlSet(api, {title: 'ทีละช่องกับขนาน: ช่วงสีขาว = รอคิว DMM ช่วงสีดำ = วัด (ตัวอย่าง)', max: mx, tick: mx > 150 ? 20 : 10, lanes, extra: ex});
}

/* ---------- code ---------- */
const CODE0 = ['# เวลาที่ได้คืนต่อปี (ตัวเลขทั้งหมดเป็นตัวอย่าง)', 'saved_s = 1        # ลดได้ต่อบอร์ด', 'boards  = 2000     # บอร์ดต่อวัน', 'days    = 300      # วันต่อปี',
  'total_s = saved_s * boards * days', "print(total_s, 'วินาที')", "print(round(total_s / 3600), 'ชั่วโมงสถานี')", '', '$ python3 cost.py', {t: '600000 วินาที', c: 'o'}, {t: '167 ชั่วโมงสถานี', c: 'o'}];
const CODE1 = ['import time', 'from contextlib import contextmanager', 'times = {}', '@contextmanager', 'def step(name):  # ครอบขั้นตอนที่อยากรู้เวลา', '    t0 = time.perf_counter()', '    try:', '        yield',
  '    finally:  # fail กลางทางก็ยังได้เวลา', '        times[name] = time.perf_counter() - t0', "with step('boot'):", '    wait_for_prompt()  # ฟังก์ชันของสถานีเรา', "with step('vout'):", '    read_vout()',
  'for name, s in sorted(times.items(), key=lambda x: -x[1]):', "    print(f'{name:10s} {s:7.2f} s')  # ยาวสุดขึ้นก่อน"];
const CODE2 = ['time.sleep(5)  # แบบเดิม รอ 5 s ทุกบอร์ด', 'def wait_until(ok, timeout=5.0, every=0.05):', '    end = time.monotonic() + timeout', '    while time.monotonic() < end:', '        if ok():  # เช่น อ่านแรงดันแล้วอยู่ในช่วง', '            return True',
  '        time.sleep(every)', '    return False  # หมดเวลา = fail ไม่ใช่ผ่าน', "dmm.write('CONF:VOLT:DC 10')  # ช่วง 10 V ตายตัว", "dmm.write('VOLT:DC:NPLC 1')  # 20 ms ยังตัดไฟบ้าน", '# 34465A/70A: VOLT:DC:APER 0.02 (วินาที) แทนได้', '# NPLC กับ APER ทับกัน ตัวที่ส่งทีหลังชนะ',
  "dmm.write('VOLT:DC:ZERO:AUTO OFF')  # เร็วขึ้น แม่นลดลง", "v = float(dmm.query('READ?'))"];
const CODE3 = ['from concurrent.futures import ThreadPoolExecutor', 'import threading', 'dmm_lock = threading.Lock()  # DMM ตัวเดียว ใช้ทีละช่อง', '', 'def test_slot(slot):', '    boot(slot)  # รอพร้อมกันได้', '    with dmm_lock:', '        return measure(slot)', '',
  'with ThreadPoolExecutor(max_workers=4) as ex:', '    results = list(ex.map(test_slot, [1, 2, 3, 4]))', '', '# ทีละช่อง: 4 x (49 + 11) = 240 s', '# ขนาน: 49 + 4 x 11 = 93 s (รูปในเล่ม ≈ 92 s)'];

/* ---------- step setups ---------- */
function setup(api, k) {
  G.cu++; Object.assign(M, {belt: false, boot: [2, 2, 2, 2], probe: -1, prbs: false, dmmBusy: false, play: null}); lock(api, false);
  api.chip(null); hp(api, []); belt(api, false); probeTo(api, -1); dmmShow(api, '3.3012 V'); nplcShow(api, k === 2 ? 10 : null); frame(api, 0);
  pareto = false; halved = ''; s2 = {ready: 1.2, sleep: 5, timeout: 5, nplc: 1, n: 40}; s3 = {boot: 49, meas: 11, slots: 4};
  if (k === 0) { cSet(api, 'cost.py', CODE0.slice(0, 7)); tl0(api); costShow(api, 0); }
  if (k === 1) { cSet(api, 'timing.py (จับเวลาทุกขั้นตอน)', CODE1); tl1(api); }
  if (k === 2) { cSet(api, 'wait.py และตั้งค่า DMM', CODE2); s2.nplc = 10; tl2(api); }
  if (k === 3) { cSet(api, 'parallel.py (4 ช่องพร้อมกัน)', CODE3); tl3(api); lock(api, true); }
}
// a board goes through the run-order lane; the scene follows the phase under the playhead
function driveOne(api, slot = 0) {
  return t => {
    const p = phaseAt(t, 0);
    M.boot = [2, 2, 2, 2]; M.boot[slot] = p === 'boot' ? 1 : 2;
    M.dmmBusy = p === 'dmm'; probeTo(api, p === 'dmm' ? slot : -1); M.prbs = p === 'prbs';
  };
}
function driveParallel(api) {
  return t => {
    const S = s3; let busy = -1;
    for (let i = 0; i < S.slots; i++) {
      const m0 = S.boot + i * S.meas, m1 = m0 + S.meas;
      M.boot[i] = t < S.boot ? 1 : t < m1 ? (t >= m0 ? 2 : 2) : 2;
      if (t >= m0 && t < m1) busy = i;
    }
    for (let i = S.slots; i < 4; i++) M.boot[i] = 0;
    M.dmmBusy = busy >= 0; probeTo(api, busy);
  };
}

/* ---------- step cards ---------- */
let c0 = {s: 1, b: 2000, d: 300, neck: true};
function card0(api) {
  const tot = c0.s * c0.b * c0.d, hr = tot / 3600;
  const sl = (k, min, max, st, lab, u) => `<label class="sl">${lab} <input data-k="${k}" type="range" min="${min}" max="${max}" step="${st}" value="${c0[k]}"> <b>${f1(c0[k])} ${u}</b></label>`;
  api.cardA('เวลาที่ได้คืนต่อปี', 'ตัวเลขตัวอย่าง แก้ได้', `${sl('s', .5, 10, .5, 'ลดได้ต่อบอร์ด', 's')}${sl('b', 200, 4000, 100, 'บอร์ดต่อวัน', 'แผ่น')}${sl('d', 100, 365, 5, 'วันต่อปี', 'วัน')}
    <div class="defs" style="padding-top:0"><button data-n="1" aria-pressed="${c0.neck}">สถานีนี้เป็นคอขวด</button><button data-n="0" aria-pressed="${!c0.neck}">ไม่ใช่คอขวด</button></div>
    <p class="defnote">${c0.neck ? `${f1(c0.s)} × ${fmtN(c0.b)} × ${c0.d} = <b>${fmtN(tot)} วินาที</b> ≈ <b>${fmtN(hr)} ชั่วโมงสถานี</b> ต่อปี` : `<b class="x12-hot">ลดไปก็ไม่ได้ของเพิ่ม</b> เพราะเวลาที่บอร์ดอยู่บนสถานีนี้ไม่ได้เป็นตัวกำหนดว่าไลน์ออกของได้เท่าไร ให้ถามพี่ก่อนว่าสถานีไหนเป็นคอขวดจริง`}</p>`);
  api.A.oninput = e => { const k = e.target.dataset?.k; if (!k) return; c0[k] = +e.target.value; card0(api); const el = api.A.querySelector(`[data-k="${k}"]`); el?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; c0.neck = b.dataset.n === '1'; card0(api); };
}
function card1(api) {
  const tot = PARETO.reduce((a, b) => a + b[1], 0);
  api.cardA('ลดขั้นไหนดี', 'กดเพื่อลองลดขั้นนั้นลงครึ่งหนึ่ง', `<div class="defs">${PARETO.map(([n, s, k]) => `<button data-h="${k}" aria-pressed="${halved === k}">${n} ${s} s</button>`).join('')}</div>
    <p class="defnote">${halved ? (() => { const s = PARETO.find(p => p[2] === halved)[1]; return `ลด${E(PARETO.find(p => p[2] === halved)[0])}ลงครึ่งหนึ่ง ได้คืน <b>${f1(s / 2)} s</b> ต่อบอร์ด รวมเหลือ ${f1(tot - s / 2)} s จาก ${tot} s (${f1(100 * s / 2 / tot)}%)`; })() : `รวม ${tot} s ขั้นที่ยาวสุดคือรอบูต ${f1(100 * 45 / tot)}% ของเวลาทั้งหมด`}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; halved = halved === b.dataset.h ? '' : b.dataset.h; pareto = true; card1(api); tl1(api); };
}
function card2(api) {
  const r = s2.ready, polled = Math.ceil(r / .05 - 1e-9) * .05;
  const fixedOk = r <= s2.sleep, pollOk = r <= s2.timeout;
  api.cardA('sleep ตายตัวกับวนเช็ก', 'เลื่อนเวลาที่บอร์ดพร้อมจริง', `<label class="sl">บอร์ดพร้อมจริงที่ <input data-k="ready" type="range" min="0.2" max="7" step="0.1" value="${r}"> <b>${f1(r)} s</b></label>
    <label class="sl">sleep ตายตัว <input data-k="sleep" type="range" min="0.5" max="8" step="0.5" value="${s2.sleep}"> <b>${f1(s2.sleep)} s</b></label>
    <p class="defnote">sleep(${f1(s2.sleep)}): ใช้ <b>${f1(s2.sleep)} s</b> ${fixedOk ? `รอเปล่า ${f1(s2.sleep - r)} s` : `<b class="x12-hot">วัดก่อนบอร์ดพร้อม ผลกลายเป็นผ่านบ้างตกบ้าง</b>`}<br>
    wait_until(timeout=5): ${pollOk ? `ใช้ราว <b>${f1(polled)} s</b> แล้วไปต่อทันที` : `<b class="x12-hot">หมดเวลา 5 s คืน False ต้องถือว่า fail ไม่ใช่ผ่าน</b>`}</p>`);
  api.A.oninput = e => { const k = e.target.dataset?.k; if (!k) return; s2[k] = +e.target.value; card2(api); tl2(api); api.A.querySelector(`[data-k="${k}"]`)?.focus(); };
}
function cardN(api) {   // card B in step 2: NPLC table
  const t = msOf(s2.nplc), rej = NPLC.find(x => x[0] === s2.nplc)[1];
  api.cardB('ตั้ง NPLC ของมิเตอร์', 'ไฟ 50 Hz', `<div class="defs">${NPLC.map(([n]) => `<button data-p="${n}" aria-pressed="${s2.nplc === n}">${n}${n === 10 ? ' (ค่าเริ่มต้น)' : ''}</button>`).join('')}</div>
    <label class="sl">อ่านกี่ครั้งต่อบอร์ด (ตัวอย่าง) <input data-k="n" type="range" min="1" max="100" step="1" value="${s2.n}"> <b>${s2.n}</b></label>
    <p class="defnote">${s2.nplc} × 20 ms = <b>${f1(t)} ms</b> ต่อครั้ง × ${s2.n} ครั้ง = <b>${f1(t * s2.n / 1000)} s</b> ${rej ? api.res('ตัดไฟบ้าน', 'ok') : api.res('ไม่ตัดไฟบ้าน', 'may')}${!rej ? '<br><b class="x12-hot">เร็วขึ้นแต่ต้องเช็กความแม่นก่อน ความแปรปรวนอาจเพิ่มจน Cpk ลดลง</b>' : ''}</p>`);
  api.B.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; s2.nplc = +b.dataset.p; cardN(api); tl2(api); nplcShow(api, s2.nplc); };
  api.B.oninput = e => { if (e.target.dataset?.k !== 'n') return; s2.n = +e.target.value; cardN(api); api.B.querySelector('[data-k="n"]')?.focus(); };
}
function card3(api) {
  const S = s3, sl = (k, min, max, lab) => `<label class="sl">${lab} <input data-k="${k}" type="range" min="${min}" max="${max}" step="1" value="${S[k]}"> <b>${S[k]}${k === 'slots' ? ' ช่อง' : ' s'}</b></label>`;
  api.cardA('ทีละช่องกับขนาน', 'แก้ตัวเลขแล้วดูแถบเวลา', `${sl('slots', 1, 4, 'จำนวนช่อง')}${sl('boot', 5, 90, 'บูต (รอ I/O) ต่อช่อง')}${sl('meas', 1, 40, 'วัดด้วย DMM ต่อช่อง')}
    <p class="defnote">ทีละช่อง: ${S.slots} × (${S.boot} + ${S.meas}) = <b>${seqT(S)} s</b><br>ขนาน: ${S.boot} + ${S.slots} × ${S.meas} = <b>${parT(S)} s</b>${S.boot < (S.slots - 1) * S.meas ? '<br><b class="x12-hot">ช่วงวัดยาวกว่าช่วงรอ ช่องท้าย ๆ ต้องรอคิว DMM นาน ขนานจึงได้ผลน้อยลง</b>' : ''}</p>`);
  api.A.oninput = e => { const k = e.target.dataset?.k; if (!k) return; s3[k] = +e.target.value; card3(api); tl3(api); api.A.querySelector(`[data-k="${k}"]`)?.focus(); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- cues ---------- */
const playTL = (api, rate, drive, loop = true, onLap) => { M.play = {rate, drive, loop, onLap}; };
let boards = 0;
const CUE = [
  [a => { belt(a, true); hp(a, ['x12hfix']); chipAt(a, [3.5, 4.6, .4], -40, 30, 'บอร์ดมาตามสายพาน แล้วจอดบนสถานีทีละแผ่น'); boards = 0; playTL(a, .03, driveOne(a, 0), true, () => { boards++; const e = a.q('#x12cnt'); if (e) e.textContent = boards; a.log([boards, 'ผ่านสถานี', '100 s']); }); },
   a => { hp(a, ['x12hfix']); chipAt(a, [3.5, 4.6, .4], -40, 30, 'แผ่นถัดไปต้องรอ: เวลาบนสถานีคือคอขวด', 'may'); },
   a => { cHi(a, 1, 3); a.chip(470, TY - 14, '1 s × 2,000 บอร์ด × 300 วัน (ตัวอย่าง)'); },
   a => { run(a, async t => { cHi(a, 4); await cType(a, CODE0.slice(7)); cut(t); cHi(a, 9, 10); await a.tween(2600, e => costShow(a, e)); cut(t); costShow(a, 1); }); a.chip(470, TY - 14, '600,000 วินาที ≈ 167 ชั่วโมงสถานีต่อปี'); },
   a => { hp(a, []); a.chip(470, TY - 14, 'ถามพี่ก่อน: สถานีนี้เป็นคอขวดจริงไหม', 'may'); },
   a => { cHi(a, 1, 3); a.chip(470, TY - 14, 'ใส่ยอดผลิตจริงในการ์ดด้านล่าง'); },
   a => { cSet(a, 'cost.py', CODE0); costShow(a, 1); cHi(a, 9, 10); a.chip(470, TY - 14, 'เวลาเล็กน้อย × ยอดทั้งปี = เวลาสถานีมาก'); }],
  [a => { hp(a, ['x12hfix']); playTL(a, .012, driveOne(a, 0)); a.chip(470, TY - 14, 'อย่าเดา ให้วัดก่อนว่าเวลาหายไปไหน', 'may'); },
   a => { cHi(a, 5); a.chip(CP.x + 150, CP.y + 30 + 6 * CP.lh + 10, 'perf_counter: ใช้ได้แต่ผลต่างของสองครั้ง'); },
   a => { run(a, async t => { for (const k of [4, 5, 9]) { cHi(a, k); await a.sleep(1500); cut(t); } }); },
   a => { cHi(a, 8, 9); a.chip(CP.x + 150, CP.y + 30 + 10 * CP.lh + 10, 'finally: fail กลางทางก็ยังได้เวลา'); },
   a => { cHi(a, 10, 13); M.play = null; setPH(a, 0); playTL(a, .03, driveOne(a, 0)); a.chip(470, TY - 14, 'บอร์ดหนึ่งแผ่น รวม 100 s (ตัวอย่าง)'); },
   a => { cHi(a, 14, 15); pareto = true; tl1(a); M.play = null; a.cardB('ผลที่พิมพ์ออกมา', 'เรียงยาวไปสั้น', a.logTable(['ขั้น', 'วินาที'], '')); run(a, async t => { for (const [n, s] of PARETO) { a.log([n, s.toFixed(2) + ' s']); await a.sleep(350); cut(t); } }); a.chip(640, TY + 80, 'รอบูต 45  PRBS 30  sleep รวม 12'); },
   a => { run(a, async t => { for (let k = 0; k < 6; k++) { halved = k % 2 ? 'eep' : 'boot'; tl1(a); card1(a); await a.sleep(1800); cut(t); } }); a.chip(640, TY + 80, 'ลดรอบูตครึ่งหนึ่งได้คืน 22.5 s  EEPROM ได้แค่ 1.5 s'); },
   a => { halved = ''; tl1(a); card1(a); a.chip(640, TY + 80, 'เก็บเวลาทุกขั้นลง datalog ทุกบอร์ด'); }],
  [a => { cHi(a, 0); s2.ready = 1.2; tl2(a); M.boot = [1, 2, 2, 2]; playTL(a, .0012, t => { M.boot[0] = t < s2.ready ? 1 : 2; }); a.chip(480, TY - 26, 'sleep(5) รอเปล่า 3.8 s ทุกบอร์ด', 'bad'); },
   a => { cHi(a, 1, 6); a.chip(480, TY - 26, 'เช็กทุก 0.05 s พร้อมแล้วไปต่อทันที'); run(a, async t => { for (let k = 0; k < 4; k++) { const g = a.q('#x12s1_0'); g?.classList.add('flash'); await a.sleep(700); cut(t); g?.classList.remove('flash'); await a.sleep(500); cut(t); } }); },
   a => { cHi(a, 7); run(a, async t => { s2.ready = 6.2; tl2(a); card2(a); await a.sleep(3200); cut(t); s2.ready = 1.2; tl2(a); card2(a); }); a.chip(480, TY - 26, 'หมดเวลา คืน False = fail ไม่ใช่ผ่าน เครื่องวัดใช้ *OPC? รอ', 'bad'); },
   a => { cHi(a, 8, 9); M.play = null; M.dmmBusy = true; probeTo(a, 0); nplcShow(a, 10); hp(a, ['x12hdmm']); chipAt(a, [9.3, 1.7, 1.4], -60, -40, 'Keysight Truevolt: เฉลี่ยเป็นจำนวนรอบไฟบ้าน (NPLC)'); },
   a => { s2.nplc = 1; tl2(a); cardN(a); nplcShow(a, 1); run(a, async t => { for (let k = 0; k < 6; k++) { const w = a.q('#x12win'); if (w) w.classList.toggle('pulse'); await a.sleep(600); cut(t); } }); a.chip(TL0, TY + 104, '1 PLC = 20 ms เฉลี่ยครบรอบ สัญญาณรบกวนหักล้างกัน'); },
   a => { cHi(a, 9); run(a, async t => { for (const n of [10, 1, 10, 1]) { s2.nplc = n; tl2(a); cardN(a); nplcShow(a, n); await a.sleep(1500); cut(t); } }); a.chip(TL0, TY + 104, '10 PLC = 200 ms (ค่าเริ่มต้น)  1 PLC = 20 ms ยังตัดไฟบ้าน'); },
   a => { cHi(a, 12); run(a, async t => { for (const n of [0.2, 0.02, 0.2, 0.02]) { s2.nplc = n; tl2(a); cardN(a); nplcShow(a, n); await a.sleep(1500); cut(t); } s2.nplc = 1; tl2(a); cardN(a); nplcShow(a, 1); }); a.chip(TL0, TY + 104, 'ช่วงสั้นกว่า 1 PLC เร็วแต่ไม่ตัดไฟบ้าน เช็กความแม่นก่อน', 'may'); },
   a => { cHi(a, 1, 7); M.dmmBusy = false; probeTo(a, -1); hp(a, []); a.chip(480, TY - 26, 'รอจนพร้อมจริง และตั้ง NPLC ให้พอดีกับเกณฑ์'); }],
  [a => { hp(a, ['x12hfix']); playTL(a, .012, t => { const i = Math.min(3, Math.floor(t / 60)); M.boot = [0, 0, 0, 0].map((_, j) => j < i ? 2 : j === i ? (t - i * 60 < 49 ? 1 : 2) : 0); M.dmmBusy = t - i * 60 >= 49; probeTo(a, M.dmmBusy ? i : -1); }); a.chip(TL0 + 300, TY - 14, 'ทีละช่อง: 4 × 60 = 240 s (ตัวอย่าง)', 'may'); },
   a => { cHi(a, 5); a.chip(TL0 + 300, TY - 14, 'ช่องหนึ่งรอบูต อีกช่องวัดได้'); },
   a => { cHi(a, 9, 10); setPH(a, 0); playTL(a, .012, driveParallel(a)); a.chip(TL0 + 300, TY - 14, 'ThreadPoolExecutor: 4 ช่องบูตพร้อมกัน'); },
   a => { cHi(a, 2); cHi(a, 6, 7); lock(a, true); hp(a, ['x12hdmm']); chipAt(a, [9.3, 1.7, 1.4], -80, -46, 'dmm_lock: DMM ใช้ทีละช่อง'); },
   a => { hp(a, []); a.chip(TL0 + 300, TY - 14, 'สีขาว = รอคิว DMM  สีดำ = ช่วงวัด'); run(a, async t => { for (let k = 0; k < 5; k++) { a.qa('.x12-sg.wait').forEach(g => g.classList.toggle('flash')); await a.sleep(700); cut(t); } a.qa('.x12-sg.wait').forEach(g => g.classList.remove('flash')); }); },
   a => { cHi(a, 12, 13); a.chip(TL0 + 300, TY - 14, '49 + 4 × 11 = 93 s (ทฤษฎี)  รูปในเล่ม ≈ 92 s'); },
   a => { a.chip(TL0 + 300, TY - 14, 'TestStand: process model แบบ Parallel และ Batch'); },
   a => { cHi(a, 2); a.chip(TL0 + 300, TY - 14, 'ขนานได้ผลเมื่อรอ I/O  เครื่องวัดร่วมใช้ทีละช่อง'); }]
];

/* ---------- lab: make this station faster ---------- */
let LB = {sleep: 'fixed', nplc: 10, slots: 1, ran: false, res: null, busy: false};
const LR = {sleepEach: 4, ready: 1.2, n: 40};   // ตัวอย่าง: three sleep(4) calls, board ready after 1.2 s, 40 DMM readings
function labCalc() {
  const sl = LB.sleep === 'fixed' ? LR.sleepEach : LB.sleep === 'poll' ? LR.ready : 0;
  const dmm = msOf(LB.nplc) * LR.n / 1000;
  const W = 45 + 3 + 30 + 2 + 3 * sl, n = LB.slots, total = W + n * dmm, per = total / n;
  return {sl, dmm, W, total, per, flaky: LB.sleep === 'cut', noisy: LB.nplc < 1, saved: 100 - per};
}
function labTL(api, c) {
  const order = [['boot', 45], ['eep', 3], ['sleep', c.sl], ['dmm', c.dmm], ['sleep', c.sl], ['prbs', 30], ['sleep', c.sl], ['oth', 2]].filter(x => x[1] > 0);
  const lanes = [];
  if (LB.slots === 1) lanes.push(seqLane(TY, 'บอร์ด 1 แผ่น', order));
  else {
    // shared DMM: each slot waits for the lock before its DMM part
    const pre = 45 + 3 + c.sl;
    for (let i = 0; i < LB.slots; i++) {
      const m0 = pre + i * c.dmm, after = c.W - pre;
      lanes.push({y: TY + i * 27, h: 21, label: `ช่อง ${i + 1}`, segs: [[0, 45, 'boot', 'รอบูต'], [45, 48, 'eep', ''], [48, pre, 'sleep', ''], ...(i ? [[pre, m0, 'wait', 'รอคิว']] : []), [m0, m0 + c.dmm, 'dmm', ''], [m0 + c.dmm, m0 + c.dmm + after, 'prbs', 'PRBS และอื่นๆ']]});
    }
  }
  const mx = Math.max(100, ...lanes.map(l => l.segs[l.segs.length - 1][1]));
  tlSet(api, {title: `สถานีตัวอย่าง: ${LB.slots} ช่อง  ${f1(c.per)} s ต่อบอร์ด`, max: Math.ceil(mx / 10) * 10, tick: 10, lanes});
}
function labCard(api) {
  const c = labCalc(), b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(LB[k]) === String(v)}">${t}</button>`;
  api.cardA('ปรับสถานีตัวอย่าง', 'เดิม 100 s ต่อบอร์ด', `<div class="x12-lab">
    <div><span>sleep 3 จุด (จุดละ 4 s บอร์ดพร้อมจริง 1.2 s)</span>${b('sleep', 'fixed', 'sleep ตายตัว')}${b('sleep', 'poll', 'วนเช็กจนพร้อม')}${b('sleep', 'cut', 'ตัด sleep ทิ้ง')}</div>
    <div><span>NPLC ของ DMM (อ่าน 40 ครั้ง)</span>${NPLC.slice(0, 4).map(([n]) => b('nplc', n, String(n))).join('')}</div>
    <div><span>จำนวนช่องที่ทดสอบพร้อมกัน (DMM ตัวเดียว มี Lock)</span>${[1, 2, 4].map(n => b('slots', n, `${n} ช่อง`)).join('')}</div></div>
    <p class="defnote">คาดว่า <b>${f1(c.per)} s ต่อบอร์ด</b> (เดิม 100 s) ได้คืน ${f1(c.saved)} s ต่อบอร์ด ≈ <b>${fmtN(c.saved * 2000 * 300 / 3600)} ชั่วโมงสถานีต่อปี</b> ที่ 2,000 บอร์ดต่อวัน 300 วัน (ตัวอย่าง)</p>`);
  api.A.onclick = e => { const bt = e.target.closest('[data-k]'); if (!bt) return; const v = bt.dataset.v; LB[bt.dataset.k] = isNaN(+v) ? v : +v; LB.ran = false; labCard(api); labTL(api, labCalc()); api.side(labSide(api)); };
}
async function labGo(api) {
  if (LB.busy) return; LB.busy = true;
  try {
    const c = labCalc(); labTL(api, c); M.play = null; setPH(api, 0);
    api.cardB('ผลทดสอบรอบนี้', 'ตัวอย่าง', api.logTable(['ช่อง', 'เวลา', 'ผล'], ''));
    const slots = LB.slots, mx = tlCfg.max;
    M.play = {rate: mx / 4200, loop: false, drive: t => {
      const lanes = tlCfg.lanes; let busy = -1;
      lanes.forEach((l, i) => { const p = phaseAt(t, i); M.boot[i] = p === 'boot' ? 1 : t >= l.segs[l.segs.length - 1][1] ? (c.flaky && i % 2 === 0 ? 3 : 2) : 2; if (p === 'dmm') busy = i; });
      for (let i = slots; i < 4; i++) M.boot[i] = 0;
      M.dmmBusy = busy >= 0; probeTo(api, busy); M.prbs = lanes.some((l, i) => phaseAt(t, i) === 'prbs');
    }};
    while (M.play) await spin(api, 400);
    M.dmmBusy = false; M.prbs = false; probeTo(api, -1);
    for (let i = 0; i < slots; i++) { const bad = c.flaky && i % 2 === 0; M.boot[i] = bad ? 3 : 2; api.log([`ช่อง ${i + 1}`, f1(tlCfg.lanes[i].segs.at(-1)[1]) + ' s', bad ? api.res('FAIL', 'bad') : api.res('PASS', 'ok')], bad ? 'bad' : ''); }
    frame(api, 0);
    api.chip(470, TY - 14, c.flaky ? 'บอร์ดยังไม่พร้อมตอนวัด ผลผ่านบ้างตกบ้าง' : `${f1(c.per)} s ต่อบอร์ด`, c.flaky ? 'bad' : c.noisy ? 'may' : '');
    LB.ran = true; LB.res = c; api.side(labSide(api));
  } finally { LB.busy = false; }
}
function labSide(api) {
  const c = labCalc();
  const li = (ok, t, cls) => `<li>${api.res(ok ? 'ดี' : 'ระวัง', cls || (ok ? 'ok' : 'may'))} ${t}</li>`;
  return `<div class="blk stepc"><h3><i>?</i>ลดเวลาสถานีนี้</h3><p>สถานีตัวอย่างใช้ 100 s ต่อบอร์ด ลองหาชุดที่เร็วขึ้นโดยผลยังเชื่อถือได้ แล้วกด <b>รันทดสอบ</b></p></div>
    <div class="blk"><ul class="x12-ck">${li(LB.sleep === 'poll', LB.sleep === 'poll' ? 'วนเช็กจนพร้อม ไม่รอเปล่า' : LB.sleep === 'cut' ? 'ตัด sleep ที่บอร์ดต้องใช้จริง ผลจะผ่านบ้างตกบ้าง' : 'sleep ตายตัวรอเปล่าจุดละ 2.8 s', LB.sleep === 'cut' ? 'bad' : '')}
    ${li(!c.noisy, c.noisy ? `NPLC ${LB.nplc} ไม่ตัดไฟบ้าน ต้องเช็กความแม่นและ Cpk ก่อน` : `NPLC ${LB.nplc} ยังตัดไฟบ้าน`)}
    ${li(LB.slots > 1, LB.slots > 1 ? `ทดสอบ ${LB.slots} ช่องพร้อมกัน DMM ใช้ทีละช่องด้วย Lock` : 'ทดสอบทีละช่อง')}
    <li>${api.res('เสมอ', 'done')} ทุกการเปลี่ยน ถามพี่ที่หน้างานก่อนปล่อยใช้</li></ul></div>
    ${LB.ran ? `<div class="blk ${c.flaky ? 'miss' : 'stepc'}"><h3><i>${c.flaky ? '✕' : '✓'}</i>${f1(c.per)} s ต่อบอร์ด</h3><p>${c.flaky ? 'เร็วขึ้นก็จริง แต่บางช่อง fail เพราะวัดตอนบอร์ดยังไม่พร้อม ผลแบบนี้ใช้ไม่ได้' : `ได้คืน ${f1(c.saved)} s ต่อบอร์ด`}</p></div>` : ''}`;
}

TDX.add({
  id: 'b2-12',
  title: 'ลดเวลาทดสอบ',
  sub: 'เวลาต่อบอร์ดเพียงเล็กน้อย คูณยอดผลิตทั้งปีแล้วเป็นเวลาสถานีจำนวนมาก ต้อง **วัดให้รู้ก่อน** ว่าเวลาหายไปตรงไหน แล้วค่อยแก้',
  cap: 'เวลาแต่ละขั้น ยอดผลิต จำนวนครั้งที่อ่านมิเตอร์ และเวลาบูตเป็นตัวอย่างจากหน้า 12 ใช้ตัวเลขจริงของสถานีจากพี่ที่หน้างาน',
  alt: 'สถานีทดสอบมี fixture สี่ช่อง มิเตอร์ตั้งโต๊ะ และเครื่อง PC ด้านหน้าเป็นสายพาน ทางขวาเป็นโค้ด Python ด้านล่างเป็นแถบเวลาของการทดสอบ',
  view: [1040, 610],
  css: `
#scene .x12-pan{fill:#1d2328;stroke:#0d1013}#scene .x12-pt{font:600 13px var(--mono);fill:#9fb0bf!important}
#scene .x12-cl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x12-cl.o{fill:#b9c3cc!important}
#scene .x12-cl .p{fill:#7fd39a}#scene .x12-cl .c{fill:#8fd8a8}#scene .x12-cl .s{fill:#f4c64e}#scene .x12-cl .k{fill:#8fb8ff}
#scene #x12chl{fill:#f4c64e;fill-opacity:.16;stroke:#f4c64e;stroke-width:1.2;opacity:0;transition:y .25s,height .25s}
#scene .x12-tp{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x12-tt{font:700 14px var(--sans)}
#scene .x12-ax{stroke:var(--ink2);stroke-width:1}#scene .x12-at{font:500 11.5px var(--mono);fill:var(--ink2)!important}
#scene .x12-ll{font:600 13px var(--sans)}#scene .x12-ll.r{fill:var(--r)!important}
#scene .x12-sg rect{stroke:var(--pan);stroke-width:1.2;transition:opacity .2s}#scene .x12-sg text{font:600 12px var(--sans);fill:#fff!important;pointer-events:none}
#scene .x12-sg.now rect{stroke:var(--y);stroke-width:3}
#scene .x12-sg.boot rect{fill:#d0453b}#scene .x12-sg.prbs rect{fill:#d48a12}#scene .x12-sg.sleep rect{fill:#7a4fc0}#scene .x12-sg.dmm rect{fill:#2f6fd8}#scene .x12-sg.eep rect{fill:#6b7680}#scene .x12-sg.oth rect{fill:#9aa3ab}
#scene .x12-sg.gone rect{fill:none;stroke:var(--g);stroke-dasharray:5 4;stroke-width:1.6}
#scene .x12-sg.busy rect{fill:#6b7680}#scene .x12-sg.waste rect{fill:var(--rsoft);stroke:var(--r);stroke-width:1.4}#scene .x12-sg.waste text{fill:var(--r)!important}
#scene .x12-sg.poll rect{fill:var(--g)}#scene .x12-sg.flash rect{opacity:.45}
#scene .x12-sg.c1 rect{fill:#2f6fd8}#scene .x12-sg.c2 rect{fill:#1d9a57}#scene .x12-sg.c3 rect{fill:#d48a12}#scene .x12-sg.c4 rect{fill:#7a4fc0}
#scene .x12-sg.wait rect{fill:var(--pan);stroke:var(--ink2);stroke-width:1.2}#scene .x12-sg.wait text{fill:var(--ink2)!important}
#scene .x12-sg.meas rect{fill:#1b1f24}
#scene #x12ph{stroke:var(--y);stroke-width:3}#scene #x12pt{font:700 12.5px var(--mono);fill:var(--yink)!important}
#scene .x12-ready{stroke:var(--g);stroke-width:2;stroke-dasharray:4 3}#scene .x12-tick{stroke:var(--g);stroke-width:1.4}
#scene .x12-sine{fill:none;stroke:var(--ink2);stroke-width:1.8}
#scene .x12-win{stroke-width:2.2;transition:width .4s}#scene .x12-win.ok{fill:var(--gsoft);fill-opacity:.55;stroke:var(--g)}#scene .x12-win.bad{fill:var(--rsoft);stroke:var(--r)}#scene .x12-win.pulse{stroke-width:4}
#scene .x12-cs{font:500 13px var(--sans);fill:var(--ink2)!important}
#scene .x12-cb2{stroke-width:2}#scene .x12-cb2.y{fill:var(--ysoft);stroke:var(--y)}#scene .x12-cb2.b{fill:var(--bsoft);stroke:var(--blue)}#scene .x12-cb2.g{fill:var(--gsoft);stroke:var(--g)}
#scene .x12-cv{font:700 17px var(--sans)}#scene .x12-cv.g{fill:var(--g)!important}#scene .x12-cv.y{fill:var(--yink)!important}#scene .x12-cv.b{fill:var(--blue)!important}
#scene .x12-x{font:700 24px var(--sans)}
#scene .x12-tot{font:700 14px var(--mono)}#scene .x12-tot.r{fill:var(--r)!important}#scene .x12-tot.g{fill:var(--g)!important}
#scene .x12-lcd{fill:#1b2a22;stroke:#0d1013;stroke-width:1}#scene .x12-dig{font:700 8.5px var(--mono);fill:#8ff0b0!important}#scene .x12-nplc{font:600 7px var(--mono);fill:#8ff0b0!important}
#scene .x12-btn{fill:#5b6168;stroke:#2a2e33;stroke-width:.6}
#scene .x12-dl{fill:#3a3f45}#scene .x12-dl.on{fill:#4cf08a}
#scene .x12-led{fill:#2c3330;stroke:#0c1a12;stroke-width:.8}#scene .x12-led.amb{fill:#f39a1e}#scene .x12-led.grn{fill:#36d46f}#scene .x12-led.red{fill:#ff5050}
#scene #x12probe{fill:none;stroke:#d22f2a;stroke-width:2.6;stroke-linejoin:round;transition:opacity .2s}
#scene .x12-wire{fill:none;stroke:#2f8fd8;stroke-width:2.6}
#scene .x12-roll{stroke:#5b6168;stroke-width:1.2}
#scene .x12-dot{opacity:0}#scene .x12-dot.on{opacity:1}#scene .x12-dot.y{fill:var(--y);stroke:#7a5200}#scene .x12-dot.b{fill:#6fb6ff;stroke:#1b4f8a}
#scene .x12-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x12-sb{font:500 12px var(--sans);fill:var(--ink2)!important;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x12-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x12-hl.on{opacity:1}
#scene #x12lock rect{fill:var(--y);stroke:#7a5200}#scene #x12lock path{fill:none;stroke:#7a5200;stroke-width:2.2}#scene #x12lock text{font:700 11px var(--sans);fill:#3a2900!important}
.x12-hot{color:var(--r);font-weight:700}
.mes td:first-child{width:auto;white-space:nowrap}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px 0;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x12-lab{display:grid;gap:8px;padding:12px 16px}
.x12-lab>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.x12-lab span{font:600 12.5px var(--sans);color:var(--ink2);width:100%}
.x12-lab button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:38px;font:500 13.5px var(--mono)}
.x12-lab button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:var(--onb)}
.x12-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
`,
  steps: [
    {t: '1 วินาทีคูณจำนวนบอร์ด',
      say: ['บอร์ดทุกแผ่นต้องมาจอดบนสถานีทดสอบนี้ ดูบอร์ดที่วิ่งมาตามสายพานด้านหน้า แล้วเข้าไปทดสอบใน fixture',
        'ระหว่างที่บอร์ดแผ่นหนึ่งอยู่บนสถานี บอร์ดแผ่นถัดไปต้องรอ เวลาที่บอร์ดอยู่บนสถานีจึงเป็นคอขวดของไลน์',
        'ลองคิดว่าถ้าเราลดเวลาได้แค่หนึ่งวินาทีต่อบอร์ด และไลน์ผลิตวันละสองพันบอร์ด ปีละสามร้อยวัน ตัวเลขทั้งหมดนี้เป็นตัวอย่าง',
        'หนึ่งวินาทีคูณสองพันคูณสามร้อย ได้หกแสนวินาที หรือประมาณหนึ่งร้อยหกสิบเจ็ดชั่วโมงของสถานีที่ได้คืนมาในหนึ่งปี ดูตัวเลขที่นับขึ้นในแผงด้านล่าง',
        'แต่ก่อนลงมือ ให้ถามพี่ก่อนว่าสถานีนี้เป็นคอขวดจริงไหม ถ้าไม่ใช่ ลดเวลาไปก็ไม่ได้ของเพิ่ม',
        'ส่วนยอดผลิตต่อวันและจำนวนวันทำงานจริง ให้ขอตัวเลขจากพี่ แล้วลองใส่ในการ์ดด้านล่างเพื่อคำนวณใหม่',
        'จำไว้ว่าเวลาเล็กน้อยต่อบอร์ด เมื่อคูณยอดผลิตทั้งปี จะกลายเป็นเวลาสถานีจำนวนมาก'],
      p: 'เวลาที่บอร์ดอยู่บนสถานีคือ **คอขวดของไลน์** ลด 1 วินาทีต่อบอร์ด × 2,000 บอร์ดต่อวัน × 300 วัน = 600,000 วินาที หรือราว 167 ชั่วโมงสถานีต่อปี (ตัวอย่าง) แต่ต้องถามพี่ก่อนว่าสถานีนี้เป็นคอขวดจริงไหม',
      kv: [['1 s × 2,000 × 300', '600,000 วินาที ≈ 167 ชั่วโมงสถานี (ตัวอย่าง)'], ['คอขวด', 'บอร์ดอยู่บนสถานี แผ่นถัดไปต้องรอ'], ['ไม่ใช่คอขวด', 'ลดไปก็ไม่ได้ของเพิ่ม'], ['ยอดผลิตจริง', 'ขอตัวเลขจากพี่ที่หน้างาน']],
      mis: ['ทุกการเปลี่ยน **ถามพี่ที่หน้างาน** ก่อนปล่อยใช้'],
      q: {q: 'สถานีนี้ไม่ใช่คอขวดของไลน์ ลดเวลาไป 5 วินาทีจะได้อะไร', o: ['ไลน์ออกของได้มากขึ้น', 'ไลน์ไม่ได้ของเพิ่ม', 'yield ดีขึ้น'], a: 1, w: 'หน้า 12 บอกว่าถ้าสถานีนี้ไม่ใช่คอขวด ลดไปก็ไม่ได้ของเพิ่ม'}},
    {t: 'วัดก่อนว่าเวลาหายไปไหน',
      say: ['ก่อนแก้อะไร ต้องรู้ก่อนว่าเวลาหายไปตรงไหน ถ้าเดาเอาเอง มักจะไปแก้ขั้นตอนที่ไม่ได้กินเวลาจริง',
        'เราจับเวลาทุกขั้นตอนด้วย time.perf_counter ซึ่งเป็นนาฬิกาความละเอียดสูงสำหรับวัดช่วงเวลาสั้น ค่าที่มันคืนมาใช้ได้แค่เอาสองครั้งมาลบกันเท่านั้น',
        'ฟังก์ชัน step ในโค้ดใช้ครอบขั้นตอนที่อยากรู้เวลา มันจดเวลาตอนเริ่ม แล้วพอขั้นตอนจบก็เอาเวลาตอนจบมาลบ',
        'ส่วน finally ทำให้ถึงขั้นตอนนั้นจะ fail กลางทาง เราก็ยังได้เวลาของมันอยู่ดี',
        'ดูเส้นสีเหลืองที่วิ่งไปตามแถบเวลาของบอร์ดหนึ่งแผ่น แต่ละช่วงสีคือหนึ่งขั้นตอน รวมทั้งหมดหนึ่งร้อยวินาที ซึ่งเป็นตัวเลขตัวอย่าง',
        'เมื่อเรียงจากยาวไปสั้น จะเห็นว่ารอบูตกินเวลาสี่สิบห้าวินาที PRBS สามสิบวินาที และ sleep ที่กระจายอยู่หลายจุดรวมกันได้สิบสองวินาที',
        'ให้เริ่มแก้จากแท่งที่ยาวที่สุด ถ้าลดรอบูตได้ครึ่งหนึ่งจะได้คืนยี่สิบสองวินาทีครึ่ง แต่ถ้าลดการอ่าน EEPROM ได้ครึ่งหนึ่งจะได้คืนแค่หนึ่งวินาทีครึ่ง',
        'และควรเก็บเวลาของแต่ละขั้นตอนลง datalog ทุกบอร์ด จะได้เห็นว่าขั้นตอนไหนช้าลงเมื่อเวลาผ่านไป'],
      p: 'จับเวลาทุกขั้นตอนด้วย `time.perf_counter()` แล้ว **เรียงจากยาวไปสั้น** เริ่มแก้จากแท่งยาวสุด ในตัวอย่าง รอบูต 45 s จาก 100 s ลดครึ่งหนึ่งได้คืน 22.5 s',
      kv: [['time.perf_counter()', 'นาฬิกาความละเอียดสูง ใช้ได้แต่ผลต่างของสองครั้ง'], ['finally', 'fail กลางทางก็ยังได้เวลา'], ['ตัวอย่าง 100 s', 'รอบูต 45, PRBS 30, sleep รวม 12, วัดไฟ DMM 8, EEPROM 3, อื่นๆ 2'], ['datalog', 'เก็บเวลาทุกบอร์ด เห็นขั้นที่ช้าลงเมื่อเวลาผ่านไป']],
      mis: ['ทุกการเปลี่ยน **ถามพี่ที่หน้างาน** ก่อนปล่อยใช้'],
      q: {q: 'ลดขั้นไหนลงครึ่งหนึ่งแล้วได้เวลาคืนมากที่สุด', o: ['อ่าน EEPROM 3 s', 'รอบูต 45 s', 'วัดไฟ DMM 8 s'], a: 1, w: 'ลดรอบูตครึ่งหนึ่งได้คืน 22.5 s ส่วน EEPROM ได้แค่ 1.5 s'}},
    {t: 'เลิก sleep ตายตัว และตั้ง NPLC',
      say: ['คำสั่ง sleep ห้าวินาทีแบบตายตัวจะรอห้าวินาทีทุกบอร์ด ถึงแม้บอร์ดจะพร้อมตั้งแต่วินาทีแรกแล้วก็ตาม ดูแถบสีแดงอ่อนด้านบนที่รอเปล่าไปสามจุดแปดวินาที',
        'วิธีที่ดีกว่าคือวนเช็กจนพร้อม ฟังก์ชัน wait_until ถามทุกศูนย์จุดศูนย์ห้าวินาทีว่าพร้อมหรือยัง พอพร้อมก็ไปต่อทันที ดูขีดสีเขียวถี่ ๆ ที่เช็กไปจนถึงหนึ่งจุดสองวินาที',
        'ต้องมีเวลาสูงสุดกันค้างไว้เสมอ ถ้าหมดเวลาแล้วยังไม่พร้อม ฟังก์ชันจะคืนค่า False ซึ่งต้องถือว่า fail ไม่ใช่ผ่าน ส่วนเครื่องวัดให้ใช้คำสั่ง star OPC ถาม เพื่อรอแทนการเดาเวลา',
        'อีกที่ที่เวลาซ่อนอยู่คือมิเตอร์ มิเตอร์ Keysight Truevolt เฉลี่ยสัญญาณเป็นช่วงเวลา นับเป็นจำนวนรอบของไฟบ้านที่เรียกว่า NPLC ไฟบ้านไทยห้าสิบเฮิรตซ์ หนึ่งรอบยาวยี่สิบมิลลิวินาที',
        'ดูกรอบสีเขียวบนคลื่นไฟบ้าน หนึ่ง PLC คือเฉลี่ยครบหนึ่งรอบพอดี สัญญาณรบกวนจากไฟบ้านจึงหักล้างกันจนเหลือราวศูนย์',
        'ค่าเริ่มต้นคือสิบ PLC หรือสองร้อยมิลลิวินาทีต่อการอ่านหนึ่งครั้ง ถ้าตั้งเป็นหนึ่ง PLC จะเหลือยี่สิบมิลลิวินาที และยังตัดไฟบ้านได้ เพราะหนึ่ง สิบ และหนึ่งร้อย PLC เท่านั้นที่ตัดได้',
        'คู่มือบอกว่าช่วงที่ยาวจะละเอียดกว่าแต่ช้ากว่า ถ้าลด NPLC หรือปิด autozero โดยไม่เช็กความแม่น ความแปรปรวนอาจเพิ่มขึ้นจน Cpk ลดลง',
        'จำไว้ว่าอย่าเดาเวลารอ ให้รอจนพร้อมจริง และตั้ง NPLC ให้พอดีกับเกณฑ์ ไม่ใช่ตั้งให้เร็วที่สุด'],
      p: 'เลิก `sleep(5)` ตายตัว ให้ **วนเช็กจนพร้อม** แล้วไปต่อทันที มีเวลาสูงสุดกันค้าง และหมดเวลาแปลว่า fail ส่วนมิเตอร์ตั้ง `NPLC` ให้พอดี 1 PLC ที่ 50 Hz = 20 ms และยังตัดสัญญาณรบกวนจากไฟบ้าน',
      kv: [['sleep(5) ตายตัว', 'รอเปล่า 3.8 s ถ้าบอร์ดพร้อมที่ 1.2 s (ตัวอย่าง)'], ['wait_until', 'เช็กทุก 0.05 s หมดเวลา = fail'], ['NPLC ที่ 50 Hz', '0.02 = 0.4 ms, 0.2 = 4 ms, 1 = 20 ms, 10 (ค่าเริ่มต้น) = 200 ms, 100 = 2 s'], ['ตัดไฟบ้าน', 'เฉพาะ 1, 10, 100 PLC']],
      mis: ['ลด NPLC หรือปิด autozero โดยไม่เช็กความแม่น อาจทำให้ความแปรปรวนเพิ่มและ **Cpk ลดลง** หากความแม่นไม่พอ', 'ตัด sleep ที่บอร์ดต้องใช้จริง ผลกลายเป็น **ผ่านบ้างตกบ้าง**'],
      q: {q: 'ตั้ง NPLC 1 ที่ไฟ 50 Hz อ่านหนึ่งครั้งใช้เวลาเท่าไร และตัดไฟบ้านไหม', o: ['0.4 ms ไม่ตัด', '20 ms ตัด', '200 ms ไม่ตัด'], a: 1, w: '1 PLC = หนึ่งรอบไฟบ้าน 20 ms เฉลี่ยครบรอบจึงตัดไฟบ้านได้'}},
    {t: 'ทดสอบหลายช่องพร้อมกัน',
      say: ['fixture นี้มีสี่ช่อง ถ้าทดสอบทีละช่อง ช่องละหกสิบวินาที สี่ช่องจะใช้สองร้อยสี่สิบวินาที ดูแถบสี่สีที่ต่อกันเป็นแถวยาวด้านบน ตัวเลขเป็นตัวอย่าง',
        'แต่เวลาส่วนใหญ่ของแต่ละช่องคือรอบูต ระหว่างที่ช่องหนึ่งรอ อีกช่องก็วัดได้ เราจึงใช้ thread ให้หลายช่องรอ I/O ไปพร้อมกัน',
        'ในโค้ด ThreadPoolExecutor ที่ตั้ง max_workers เป็นสี่ สั่งให้ฟังก์ชัน test_slot ทำงานพร้อมกันสี่ช่อง ดูไฟบนบอร์ดทั้งสี่แผ่นที่กระพริบพร้อมกันตอนบูต',
        'แต่ DMM มีตัวเดียว เครื่องวัดที่ใช้ร่วมกันต้องมี Lock เพื่อให้ใช้ได้ทีละช่อง ดูป้ายกุญแจบน DMM และสายวัดสีแดงที่ย้ายไปทีละช่อง',
        'ช่องที่บูตเสร็จแล้วแต่ DMM ยังไม่ว่างต้องรอคิว ดูช่วงสีขาวในแถบด้านล่าง ส่วนช่วงสีดำคือช่วงที่วัดจริง',
        'ตามตัวเลขในการ์ด บูตสี่สิบเก้าวินาที วัดสิบเอ็ดวินาที แบบขนานจะใช้สี่สิบเก้าบวกสิบเอ็ดคูณสี่ เท่ากับเก้าสิบสามวินาที ส่วนรูปในเล่มเขียนไว้ประมาณเก้าสิบสองวินาที',
        'ถ้าใช้ TestStand ก็มี process model แบบ Parallel และ Batch สำหรับทดสอบหลายช่องแบบนี้',
        'จำไว้ว่าการทดสอบขนานได้ผลเมื่อมีการรอ I/O และเครื่องวัดที่ใช้ร่วมกันต้องใช้ทีละช่องเสมอ'],
      p: 'ขณะช่องหนึ่งรอบูต อีกช่องวัดได้ ใช้ thread **รอ I/O พร้อมกัน** และใส่ `Lock` ให้เครื่องวัดที่ใช้ร่วมทำงานทีละช่อง ตัวอย่างในเล่ม ทีละช่อง 240 s ขนานราว 92 s',
      kv: [['ทีละช่อง', '4 × 60 s = 240 s (ตัวอย่าง)'], ['ขนาน', 'ทฤษฎีในการ์ด 49 + 4 × 11 = 93 s รูปในเล่ม ≈ 92 s'], ['dmm_lock', 'DMM ตัวเดียว ใช้ทีละช่อง'], ['TestStand', 'process model แบบ Parallel และ Batch']],
      mis: ['ทุกการเปลี่ยน **ถามพี่ที่หน้างาน** ก่อนปล่อยใช้'],
      q: {q: '4 ช่องใช้ DMM ตัวเดียวกัน ต้องทำอะไรในโค้ด', o: ['ไม่ต้องทำอะไร thread จัดการเอง', 'ใส่ Lock ให้ใช้ DMM ทีละช่อง', 'เพิ่ม sleep ระหว่างช่อง'], a: 1, w: 'เครื่องวัดที่ใช้ร่วมต้องมี Lock ให้ใช้ทีละช่อง'}}
  ],
  draw(api) {
    I = api.iso(28, 218, 96);
    const {P, fy, fx, text, line, path, cbox, pts} = I;
    const hl = (id, a) => `<polygon class="x12-hl" id="${id}" points="${pts(a)}"/>`;
    const r3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-4, 12, -1, 6);
    // conveyor in front of the bench
    s += cbox(-3.6, 4.1, 0, 15, 1.0, .22, '#2b2f34');
    for (let x = -3.3; x < 11.4; x += .6) s += line([x, 4.1, .22], [x, 5.1, .22], 'x12-roll');
    for (let j = 0; j < 3; j++) s += `<g class="x12-cb" id="x12cb${j}" style="opacity:0">${cbox(0, 4.2, .25, 1.3, .8, .08, '#1f6b3a')}${I.ic(.35, 4.35, .5, .4, '', {z: .33, pins: 3})}</g>`;
    // bench
    s += cbox(-3.6, -1, 0, 15, 4.8, .3, '#c3c8cc');
    // PC on the left
    s += cbox(-3.2, 0, .3, 2.4, .2, 1.7, '#2a2e33') + fy(.2, -3.05, -.95, .5, 1.85, 'x12-lcd');
    for (let k = 0; k < 4; k++) s += line([-2.8, .21, 1.6 - k * .3], [-2.2 + (k % 2) * .6, .21, 1.6 - k * .3], 'x12-roll');
    s += cbox(-3, .9, .3, 2, .7, .07, '#d9dce0') + text(-2, 1.9, .3, 'PC สถานี', 'x12-lb', 22);
    s += path(PRBSW, 'x12-wire');
    // 4-slot fixture with boards
    s += cbox(0, .4, .3, 7.4, 2.9, .5, '#3d4248');
    for (let i = 0; i < 4; i++) {
      const x = SLOTX(i);
      s += cbox(x - .1, .6, .8, 1.6, 2.4, .04, '#23272c');
      s += cbox(x, .7, .84, 1.4, 2.2, .08, '#1f6b3a') + I.ic(x + .35, 1.1, .7, .6, '', {z: .92, pins: 4}) + I.smdR(x + .2, 2.2, .92, '102', {L: .6, W: .3, fs: 6});
      const [lx, ly] = P(x + 1.1, 2.6, .95); s += `<ellipse class="x12-led" id="x12led${i}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="4" ry="2.4"/>`;
      s += text(x + .7, 3.7, .3, `ช่อง ${i + 1}`, 'x12-lb', 6);
    }
    s += hl('x12hfix', r3(-.1, .3, 7.5, 3.4, .95));
    // bench DMM (light grey front, dark display, buttons)
    s += cbox(8, .5, .3, 3, 2.3, 1.2, '#d6d9dc');
    s += fy(2.8, 8.15, 10, .8, 1.38, 'x12-lcd');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) s += fy(2.81, 10.1 + k * .28, 10.32 + k * .28, .5 + r * .35, .7 + r * .35, 'x12-btn');
    // text on the display follows the panel's iso slant (skewY 30)
    { const [x, y] = P(9.05, 2.8, 1.02); s += `<text class="x12-dig" id="x12dmm" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) skewY(30)" x="0" y="3" text-anchor="middle"></text>`; }
    { const [x, y] = P(8.9, 2.8, .6); s += `<text class="x12-nplc" id="x12nplc" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) skewY(30)" x="0" y="2" text-anchor="middle"></text>`; }
    { const [x, y] = P(10.7, 2.8, 1.38); s += `<circle class="x12-dl" id="x12dlamp" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`; }
    s += text(9.5, 2.8, .3, 'DMM ตั้งโต๊ะ', 'x12-lb', 20);
    s += hl('x12hdmm', r3(7.9, .4, 11.1, 2.9, 1.55));
    { const [x, y] = P(9.5, 1.6, 1.5); s += `<g id="x12lock" style="opacity:0" transform="translate(${(x - 30).toFixed(1)},${(y - 34).toFixed(1)})"><path d="M8,10 v-5 a6,6 0 0 1 12,0 v5"/><rect x="3" y="10" width="22" height="16" rx="3"/><text x="32" y="22">Lock</text></g>`; }
    s += `<polyline id="x12probe" style="opacity:0"/>`;
    for (let i = 0; i < 4; i++) s += `<circle class="x12-dot" id="x12d${i}" r="4.5"/>`;
    // code panel
    s += `<rect class="x12-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 36}" rx="6"/><text class="x12-pt" id="x12ct" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect id="x12chl" x="${CP.x + 4}" y="${CP.y + 28}" width="${CP.w - 8}" height="${CP.lh}" rx="3"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x12-cl" id="x12c${i}" x="${CP.x + 12}" y="${CP.y + 41 + i * CP.lh}"></text>`;
    // timeline panel
    s += `<rect class="x12-tp" x="${TP.x}" y="${TP.y}" width="${TP.w}" height="${TP.h}" rx="6"/><text class="x12-tt" id="x12tt" x="${TP.x + 14}" y="${TP.y + 22}"></text><g id="x12tlg"></g>`;
    s += `<line id="x12ph" x1="${TL0}" x2="${TL0}" y1="0" y2="0" style="opacity:0"/><text id="x12pt" x="${TL0}" y="0"></text>`;
    return s;
  },
  before(api, k) {
    setup(api, k);
    c0 = {s: 1, b: 2000, d: 300, neck: true};
    if (k === 0) api.cardB('บอร์ดที่ผ่านสถานี', 'ตัวอย่าง', api.logTable(['#', 'สถานะ', 'เวลา'], 'กด PLAY'));
    if (k === 1) api.cardB('ผลที่พิมพ์ออกมา', 'เรียงยาวไปสั้น', api.logTable(['ขั้น', 'วินาที'], 'กด PLAY'));
    if (k === 2) cardN(api);
    if (k === 3) api.cardB('สรุปเวลา', 'ตัวอย่างจากหน้า 12', '<div class="mes"><table><tbody><tr><td>ทีละช่อง</td><td>4 × 60 = <b>240 s</b></td></tr><tr><td>ขนาน (ทฤษฎี)</td><td>49 + 4 × 11 = <b>93 s</b></td></tr><tr><td>รูปในเล่ม</td><td>≈ <b>92 s</b></td></tr></tbody></table></div>');
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; if (k !== 2) { api.B.onclick = api.B.oninput = null; } CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    M.play = null; belt(api, false); M.prbs = false; M.dmmBusy = false; frame(api, 0); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      const L = [a => { hp(a, ['x12hfix']); a.chip(470, TY - 14, 'สถานีตัวอย่าง 100 s ต่อบอร์ด'); labTL(a, labCalc()); setPH(a, 0); M.play = {rate: .012, loop: true, drive: driveOne(a, 0)}; quiet(spin(a, 6000)); },
        a => { a.chip(470, TY - 14, 'ลองทีละอย่าง แล้วดูแถบเวลากับชั่วโมงต่อปี'); quiet(spin(a, 5000)); },
        a => { a.chip(470, TY - 14, 'ตัด sleep ทิ้ง: เร็วแต่ผลผ่านบ้างตกบ้าง', 'bad'); quiet(spin(a, 5000)); },
        a => { a.chip(470, TY - 14, 'NPLC ต่ำกว่า 1 ไม่ตัดไฟบ้าน ถามพี่ก่อนปล่อยใช้', 'may'); quiet(spin(a, 5000).then(() => { M.play = null; })); }];
      L[i]?.(api); return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลดเวลาสถานีนี้', run: 'รันทดสอบ',
    say: ['ห้องนี้ให้ลองลดเวลาของสถานีตัวอย่างที่ใช้หนึ่งร้อยวินาทีต่อบอร์ด โดยเลือกวิธีในการ์ดแล้วกดรันทดสอบ',
      'ลองเปลี่ยน sleep ตายตัวเป็นวนเช็กจนพร้อม ลด NPLC และเปิดการทดสอบหลายช่อง แล้วดูแถบเวลากับชั่วโมงสถานีต่อปีที่เปลี่ยนไป',
      'ลองกดตัด sleep ทิ้งทั้งหมดด้วย แล้วสังเกตว่าผลการทดสอบกลายเป็นผ่านบ้างตกบ้าง',
      'ถ้าเลือก NPLC ที่ไม่ตัดไฟบ้าน ให้อ่านคำเตือนเรื่องความแม่น และทุกการเปลี่ยนต้องถามพี่ที่หน้างานก่อนปล่อยใช้'],
    enter(api) {
      setup(api, 1); M.boot = [2, 0, 0, 0];
      LB = {sleep: 'fixed', nplc: 10, slots: 1, ran: false, res: null, busy: false};
      cSet(api, 'สมมติฐานของสถานีตัวอย่าง', ['# เวลาต่อบอร์ดเดิม 100 s (ตัวอย่างหน้า 12)', '# รอบูต 45  PRBS 30  EEPROM 3  อื่นๆ 2', '# sleep 3 จุด จุดละ 4 s = 12 s', '#   บอร์ดพร้อมจริงหลัง 1.2 s (ตัวอย่าง)', '# วัดไฟ DMM 8 s = อ่าน 40 ครั้ง × 200 ms', '#   (NPLC 10 ที่ 50 Hz, ตัวอย่าง)', '', '# ขนานหลายช่อง: DMM ตัวเดียว มี Lock', '#   รวม = ส่วนที่รอ + จำนวนช่อง × เวลาวัด', '', 'def wait_until(ok, timeout=5.0, every=0.05): ...', "dmm.write('VOLT:DC:NPLC 1')", 'dmm_lock = threading.Lock()']);
      labTL(api, labCalc());
      api.cardB('ผลทดสอบรอบนี้', 'ตัวอย่าง', api.logTable(['ช่อง', 'เวลา', 'ผล'], 'กด รันทดสอบ'));
      api.B.onclick = api.B.oninput = null;
      labCard(api); api.side(labSide(api));
    },
    async go(api) { await labGo(api); }
  }
});
}
