/* เครื่องมือทดสอบ เล่ม 4 · หน้า 18 ตู้อุณหภูมิ: ramp, dwell, thermal cycling
   Facts: TestBench/handbook/summary5/p18_chamber.py (ramp °C/min measured over ~10–90 % of the range per JESD22-A104, dwell/soak,
   cycle time hot peak to hot peak, ramp depends on load; TI −55..+125 °C 36 °C/min soak 10 min = 30 min, 48 cycles/day;
   ESPEC dwell long enough for the inside, slow ramp hides mismatch; CALCE dwell from stabilisation and long enough to finish a test;
   air vs product control; thermocouple tip only, cold-junction compensation, K/T/J table; dew point table, purge; ESPEC Criterion
   three over-temperature layers, specimen power terminal; constant hot / cycling / shock comparison; พลาดบ่อย box).
   Real computation: leg = span ÷ ramp, cycle = 2 legs + 2 soaks, cycles/day = 1440 ÷ cycle, 10–90 % ramp window;
   product temperature lag (first-order model, time constants are samples); thermocouple voltage from the page's µV/°C at 0 °C
   (linear estimate), wrong logger type and missing cold-junction compensation; condensation when surface ≤ dew point (page table). */
{
const f1 = v => v.toFixed(1);
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- profile maths (page 18) ---------- */
const PRE = {ti: {lo: -55, hi: 125, ramp: 36, soak: 10}, mine: {lo: -20, hi: 80, ramp: 10, soak: 15}};
let PR = {...PRE.ti};
const legT = pr => (pr.hi - pr.lo) / pr.ramp;
const cycT = pr => 2 * legT(pr) + 2 * pr.soak;
const perDay = pr => 1440 / cycT(pr);
const fmt = v => Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1);
// segments: start at room 25 °C, then two full cycles (or one cycle + an ending for the lab)
function segsOf(pr, end) {
  const s = []; let t = 0;
  const add = (T0, T1, kind, dur) => { s.push({t0: t, t1: t + dur, T0, T1, kind}); t += dur; };
  add(25, pr.hi, 'up', Math.abs(pr.hi - 25) / pr.ramp);
  const cyc = () => { add(pr.hi, pr.hi, 'hot', pr.soak); add(pr.hi, pr.lo, 'down', legT(pr)); add(pr.lo, pr.lo, 'cold', pr.soak); };
  cyc();
  if (!end) { add(pr.lo, pr.hi, 'up', legT(pr)); cyc(); }
  if (end === 'wait') { add(pr.lo, 25, 'up', Math.max(.1, (25 - pr.lo) / pr.ramp)); add(25, 25, 'room', 3 * Math.max(...tauNow())); }
  return s;
}
const segAt = (segs, t) => segs.find(s => t <= s.t1) || segs[segs.length - 1];
const airAt = (segs, t) => { const s = segAt(segs, t); const k = s.t1 > s.t0 ? Math.max(0, Math.min(1, (t - s.t0) / (s.t1 - s.t0))) : 1; return s.T0 + (s.T1 - s.T0) * k; };

/* ---------- product lag: a first-order concept model (time constants are samples) ---------- */
const TAU = {spaced: [4, 5, 6], packed: [4, 12, 6]};
let packed = false;
const tauNow = () => packed ? TAU.packed : TAU.spaced;
let SIM = null;
function simulate(end) {
  const segs = segsOf(PR, end), tEnd = segs[segs.length - 1].t1, dt = .05, n = Math.ceil(tEnd / dt);
  const out = tauNow().map(tau => { const a = new Float32Array(n + 1); let T = 25; a[0] = T; for (let i = 1; i <= n; i++) { T += (airAt(segs, i * dt) - T) * (1 - Math.exp(-dt / tau)); a[i] = T; } return a; });
  SIM = {segs, tEnd, dt, n, out, end};
  return SIM;
}
const prodAt = (u, t) => { const i = Math.max(0, Math.min(SIM.n, Math.round(t / SIM.dt))); return SIM.out[u][i]; };
// gap to set point at the end of the first hot dwell
const hotEnd = () => SIM.segs.find(s => s.kind === 'hot').t1;
const coldEnd = () => SIM.segs.find(s => s.kind === 'cold').t1;

/* ---------- thermocouple (page table, µV/°C at 0 °C; linear estimate) ---------- */
const TCS = {K: {m: 'Chromel / Alumel', r: '−270 ถึง 1370', s: 39.48}, T: {m: 'Copper / Constantan', r: '−200 ถึง 400', s: 38.74}, J: {m: 'Iron / Constantan', r: '−210 ถึง 1200', s: 50.37}};
const CJ = 25;   // logger terminal temperature, sample
let tc = {wire: 'K', set: 'K', cjc: true, tip: 125};
const tcCalc = () => { const uv = TCS[tc.wire].s * (tc.tip - CJ); const rd = (tc.cjc ? CJ : 0) + uv / TCS[tc.set].s; return {uv, rd, err: rd - tc.tip}; };

/* ---------- dew point (page table) ---------- */
const DEW = [{a: 'ห้อง 23 °C 50 %RH', d: 12}, {a: 'ห้อง 23 °C 10 %RH', d: -10}, {a: 'ในตู้ 85 °C 85 %RH', d: 80.9}];
let dew = {row: 0, surf: 5};

/* ---------- scene geometry ---------- */
let I;
const UZ = [8.0, 5.0, 2.0];                  // U1 top shelf, U2 middle, U3 bottom
const AX = {x0: 628, x1: 1012, y0: 76, y1: 284, lo: -60, hi: 150};
const ty = T => AX.y1 - (Math.max(AX.lo, Math.min(AX.hi, T)) - AX.lo) / (AX.hi - AX.lo) * (AX.y1 - AX.y0);
const tx = t => AX.x0 + t / SIM.tEnd * (AX.x1 - AX.x0);
const TM = {x: 352, y: 340, w: 678, lh: 19, n: 7};
const HEAD = '  นาที      อากาศ     TC1     TC2     TC3   ช่วง';
let vt = 0, vtOn = true, vtSpeed = 1, fanA = 0, ph = 0, lastLog = -1, view = 'chart', showProd = false, door = 0, purge = false, limit = 135;
let TL = [];
const P3 = (x, y, z) => I.P(x, y, z);

function tRender(api) { const h = api.q('#x18th'); if (h) h.textContent = HEAD; for (let i = 0; i < TM.n; i++) { const e = api.q('#x18t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x18-tl ' + (l?.c || '')); } }
function tPush(api, t, c = '') { TL.push({t, c}); while (TL.length > TM.n) TL.shift(); tRender(api); }
function tClear(api) { TL = []; tRender(api); }
const pad = (s, n) => String(s).padStart(n);
const logLine = t => `${pad(t.toFixed(1), 6)}    ${pad(airAt(SIM.segs, t).toFixed(1), 6)}  ${pad(prodAt(0, t).toFixed(1), 6)}  ${pad(prodAt(1, t).toFixed(1), 6)}  ${pad(prodAt(2, t).toFixed(1), 6)}   ${phaseName(t)}`;
const phaseName = t => ({up: 'ขาขึ้น', hot: 'ค้างร้อน', down: 'ขาลง', cold: 'ค้างเย็น', room: 'กลับห้อง'})[segAt(SIM.segs, t).kind];

/* ---------- chart redraw ---------- */
function drawChart(api) {
  const S = SIM, step = Math.max(1, Math.round(S.n / 260));
  api.q('#x18air').setAttribute('points', [S.segs[0].t0, ...S.segs.map(s => s.t1)].map((t, i) => `${f1(tx(t))},${f1(ty(i ? S.segs[i - 1].T1 : 25))}`).join(' '));
  for (let u = 0; u < 3; u++) { let p = ''; for (let i = 0; i <= S.n; i += step) p += `${f1(tx(i * S.dt))},${f1(ty(S.out[u][i]))} `; api.q('#x18p' + u).setAttribute('points', p); }
  // ticks
  const tk = api.q('#x18tk'); let s = ''; const st = S.tEnd > 120 ? 30 : S.tEnd > 60 ? 15 : 10;
  for (let t = 0; t <= S.tEnd + .01; t += st) s += `<line x1="${f1(tx(t))}" y1="${AX.y1}" x2="${f1(tx(t))}" y2="${AX.y1 + 5}"/><text x="${f1(tx(t))}" y="${AX.y1 + 19}" text-anchor="middle">${t}</text>`;
  [PR.hi, 25, PR.lo].forEach(T => { s += `<text x="${AX.x0 - 6}" y="${f1(ty(T) + 4)}" text-anchor="end">${T}</text>`; });
  tk.innerHTML = s;
  // 10–90 % window on the second up ramp (or the first down ramp in the lab)
  const r = S.end ? S.segs.find(x => x.kind === 'down') : S.segs.filter(x => x.kind === 'up')[1];
  const span = PR.hi - PR.lo, a = PR.lo + .1 * span, b = PR.lo + .9 * span;
  const tA = r.t0 + (r.T1 > r.T0 ? (a - r.T0) : (r.T0 - b)) / PR.ramp, tB = r.t0 + (r.T1 > r.T0 ? (b - r.T0) : (r.T0 - a)) / PR.ramp;
  const bd = api.q('#x18band');
  bd.querySelector('rect').setAttribute('x', f1(tx(tA))); bd.querySelector('rect').setAttribute('width', f1(Math.max(2, tx(tB) - tx(tA))));
  bd.querySelectorAll('line')[0].setAttribute('y1', f1(ty(a))); bd.querySelectorAll('line')[0].setAttribute('y2', f1(ty(a)));
  bd.querySelectorAll('line')[1].setAttribute('y1', f1(ty(b))); bd.querySelectorAll('line')[1].setAttribute('y2', f1(ty(b)));
  bd.querySelectorAll('line').forEach(l => { l.setAttribute('x1', f1(tx(tA) - 26)); l.setAttribute('x2', f1(tx(tB) + 26)); });
  bd.querySelector('text').setAttribute('x', f1((tx(tA) + tx(tB)) / 2)); bd.querySelector('text').setAttribute('y', f1(AX.y0 + 10));
  bd.querySelector('text').textContent = `10–90 %: ${fmt(a)} ถึง ${fmt(b)} °C`;
  // dwell and cycle bracket
  const h1 = S.segs.find(x => x.kind === 'hot'), hs = S.segs.filter(x => x.kind === 'hot');
  const dw = api.q('#x18dw'); dw.querySelector('rect').setAttribute('x', f1(tx(h1.t0))); dw.querySelector('rect').setAttribute('width', f1(tx(h1.t1) - tx(h1.t0)));
  dw.querySelector('rect').setAttribute('y', f1(ty(PR.hi) - 6));
  dw.querySelector('text').setAttribute('x', f1((tx(h1.t0) + tx(h1.t1)) / 2)); dw.querySelector('text').setAttribute('y', f1(ty(PR.hi) - 12));
  const cy = api.q('#x18cy');
  if (hs[1]) {
    cy.style.display = '';
    const yb = AX.y1 + 36;
    cy.querySelector('line').setAttribute('x1', f1(tx(hs[0].t0))); cy.querySelector('line').setAttribute('x2', f1(tx(hs[1].t0)));
    cy.querySelector('line').setAttribute('y1', yb); cy.querySelector('line').setAttribute('y2', yb);
    cy.querySelector('text').setAttribute('x', f1((tx(hs[0].t0) + tx(hs[1].t0)) / 2)); cy.querySelector('text').setAttribute('y', yb - 5);
    cy.querySelector('text').textContent = `cycle time ${fmt(cycT(PR))} นาที`;
  } else cy.style.display = 'none';
}
function setView(api, v) {
  view = v;
  ['chart', 'tc', 'dew'].forEach(n => { api.q('#x18v' + n).style.opacity = n === v ? 1 : 0; api.q('#x18v' + n).style.pointerEvents = 'none'; });
}
const hl = (api, ...ids) => api.qa('.x18-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id.slice(5))));
const ann = (api, ...ids) => ['band', 'dw', 'cy'].forEach(n => { api.q('#x18' + n).style.opacity = ids.includes(n) ? 1 : 0; });
function prodVis(api, on) { showProd = on; api.qa('.x18-pl').forEach(e => { e.style.opacity = on ? 1 : 0; }); api.q('#x18cP').style.opacity = on ? 1 : 0; }
function setPacked(api, on) { packed = on; api.q('#x18fill').style.opacity = on ? 1 : 0; }
const glowCol = T => { const d = Math.max(-1, Math.min(1, (T - 25) / 90)); return d >= 0 ? `hsl(8 85% ${f1(62 - d * 18)}%)` : `hsl(212 85% ${f1(62 + d * 14)}%)`; };

/* ---------- animation frame ---------- */
function frame(api, dt) {
  ph += dt * .001; fanA += dt * .014;
  if (vtOn && SIM) { vt += dt * .001 * vtSpeed * SIM.tEnd / 34; if (vt > SIM.tEnd) { vt = SIM.end ? SIM.tEnd : 0; lastLog = -1; } }
  const S = SIM, t = vt, air = airAt(S.segs, t), sg = segAt(S.segs, t);
  // cursor
  const c = api.q('#x18cur'); c.querySelector('line').setAttribute('x1', f1(tx(t))); c.querySelector('line').setAttribute('x2', f1(tx(t)));
  api.q('#x18cA').setAttribute('cx', f1(tx(t))); api.q('#x18cA').setAttribute('cy', f1(ty(air)));
  api.q('#x18cP').setAttribute('cx', f1(tx(t))); api.q('#x18cP').setAttribute('cy', f1(ty(prodAt(1, t))));
  // readouts
  api.q('#x18sp').textContent = `${f1(air)} °C`; api.q('#x18ai').textContent = `${f1(air)} °C`; api.q('#x18lm').textContent = `${limit} °C`;
  for (let u = 0; u < 3; u++) api.q('#x18r' + u).textContent = `${f1(prodAt(u, t))} °C`;
  api.q('#x18ph').textContent = phaseName(t);
  // heater / coil / fan
  const heat = sg.T1 > sg.T0 || (sg.kind === 'hot' && sg.T0 > 25), cool = sg.T1 < sg.T0 || (sg.kind === 'cold' && sg.T0 < 25);
  api.q('#x18heat').setAttribute('class', 'x18-heat' + (heat ? ' on' : '')); api.q('#x18coil').setAttribute('class', 'x18-coil' + (cool ? ' on' : ''));
  const [fx, fy0] = [7.35, 7.6];
  for (let b = 0; b < 3; b++) {
    const a = fanA + b * 2.094, [x1, y1] = P3(fx, 2.98, fy0), [x2, y2] = P3(fx + .62 * Math.cos(a), 2.98, fy0 + .62 * Math.sin(a));
    const e = api.q('#x18fb' + b); e.setAttribute('x1', f1(x1)); e.setAttribute('y1', f1(y1)); e.setAttribute('x2', f1(x2)); e.setAttribute('y2', f1(y2));
  }
  // air dots across each shelf, right (duct) to left
  const col = heat ? 'h' : cool ? 'c' : 'n';
  api.qa('.x18-air').forEach((d, i) => {
    const s = i % 3, k = (ph * .32 + Math.floor(i / 3) / 6 + s * .13) % 1;
    const blocked = packed && s === 1 && k > .1;
    const [x, y] = P3(6.1 - k * 5.7, 1.7, UZ[s] + 1.35 + .12 * Math.sin(ph * 4 + i));
    d.setAttribute('cx', f1(x)); d.setAttribute('cy', f1(y)); d.setAttribute('class', `x18-air ${col}`); d.style.opacity = blocked ? 0 : f1(Math.min(1, (1 - k) * 4) * .95);
  });
  // unit glow follows each unit's own temperature
  for (let u = 0; u < 3; u++) api.q('#x18g' + u).style.stroke = glowCol(prodAt(u, t));
  // purge dots
  api.qa('.x18-n2').forEach((d, i) => { const k = (ph * .4 + i / 6) % 1; const [x, y] = P3(.6 + k * 4.6, 3.1, .9 + 1.4 * Math.sin(k * 3.1)); d.setAttribute('cx', f1(x)); d.setAttribute('cy', f1(y)); d.style.opacity = purge ? f1(1 - k) : 0; });
  // TC voltage dots (inset)
  if (view === 'tc') {
    const w = api.q('#x18w1'), L = w.getTotalLength();
    api.qa('.x18-uv').forEach((d, i) => { const p = w.getPointAtLength(((ph * .25 + i / 6) % 1) * L); d.setAttribute('cx', f1(p.x)); d.setAttribute('cy', f1(p.y)); });
    api.q('#x18bead').setAttribute('r', f1(5 + Math.sin(ph * 6)));
  }
  if (view === 'dew') {
    const wet = dew.surf <= DEW[dew.row].d;
    api.qa('#x18brd .x18-drop').forEach((d, i) => { const g = wet ? Math.min(1, (Math.sin(ph * 1.3 + i) + 1.4) / 2) : 0; d.setAttribute('r', f1(1 + g * (3 + i % 3))); d.style.opacity = wet ? .9 : 0; });
    api.q('#x18sf').setAttribute('cy', f1(dewY(dew.surf) + Math.sin(ph * 3)));
  }
  // chamber log rows (flat terminal)
  if (vtOn) { const k = Math.floor(t / (S.tEnd / 22)); if (k !== lastLog) { lastLog = k; tPush(api, logLine(t), sg.kind === 'hot' || sg.kind === 'cold' ? 'd' : ''); } }
  api.qa('.x18-hl.on').forEach(h => { h.style.strokeDashoffset = f1(-ph * 30); });
}
const dewY = T => 238 - (Math.max(-20, Math.min(90, T)) + 20) / 110 * 170;
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
async function motion(api) { do { await ambient(api, 1500); await api.sleep(10); } while (talking()); }

function reset(api) {
  PR = {...PRE.ti}; setPacked(api, false); simulate(); drawChart(api);
  vt = 0; vtOn = true; vtSpeed = 1; lastLog = -1; purge = false; limit = 135; door = 0;
  setView(api, 'chart'); ann(api); prodVis(api, false); hl(api); tClear(api); api.chip(null);
  api.q('#x18dr').style.opacity = 0; frame(api, 0);
}

/* ---------- cards ---------- */
function cardProfile(api) {
  const L = legT(PR), C = cycT(PR), span = PR.hi - PR.lo;
  api.cardA('คิดรอบต่อวัน (คำนวณจริง)', 'ลากค่าแล้วดูกราฟเปลี่ยน', `<div class="defs"><button data-p="ti" aria-pressed="${PR.lo === -55 && PR.hi === 125 && PR.ramp === 36 && PR.soak === 10}">รายงาน TI</button><button data-p="mine" aria-pressed="${PR.lo === -20 && PR.hi === 80 && PR.ramp === 10 && PR.soak === 15}">ลองเอง (ตัวอย่าง)</button></div>
    <label class="sl">เย็นสุด <input id="x18lo" type="range" min="-60" max="20" step="5" value="${PR.lo}"> <b>${PR.lo} °C</b></label>
    <label class="sl">ร้อนสุด <input id="x18hi" type="range" min="40" max="150" step="5" value="${PR.hi}"> <b>${PR.hi} °C</b></label>
    <label class="sl">ramp <input id="x18rp" type="range" min="2" max="40" step="1" value="${PR.ramp}"> <b>${PR.ramp} °C/นาที</b></label>
    <label class="sl">soak <input id="x18sk" type="range" min="2" max="30" step="1" value="${PR.soak}"> <b>${PR.soak} นาที</b></label>
    <div class="x18-f">ขาละ ${span} ÷ ${PR.ramp} = <b>${fmt(L)} นาที</b><br>หนึ่งรอบ ${fmt(L)} + ${PR.soak} + ${fmt(L)} + ${PR.soak} = <b>${fmt(C)} นาที</b><br>วันละ 1440 ÷ ${fmt(C)} = <b>${perDay(PR).toFixed(1)} รอบ</b></div>
    <p class="defnote">ramp วัดช่วงเส้นตรงจาก ${fmt(PR.lo + .1 * span)} ถึง ${fmt(PR.lo + .9 * span)} °C ตู้ที่มีเครื่องเต็มจะช้ากว่าตู้เปล่า ต้องวัดกับโหลดจริง</p>`);
  api.A.oninput = e => {
    const m = {x18lo: 'lo', x18hi: 'hi', x18rp: 'ramp', x18sk: 'soak'}[e.target.id]; if (!m) return;
    PR[m] = +e.target.value; simulate(); drawChart(api); cardProfile(api); document.getElementById(e.target.id).focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; PR = {...PRE[b.dataset.p]}; simulate(); vt = 0; drawChart(api); cardProfile(api); };
}
function gapRows() { const t = hotEnd(); return tauNow().map((tau, u) => ({u, T: prodAt(u, t), g: PR.hi - prodAt(u, t)})); }
function cardLag(api) {
  const rows = gapRows();
  api.cardA('ข้างในถึงหรือยัง', 'แบบจำลองแนวคิด ค่าเวลาตอบสนองเป็นตัวอย่าง', `<label class="sl">dwell <input id="x18dwl" type="range" min="2" max="30" step="1" value="${PR.soak}"> <b>${PR.soak} นาที</b></label>
    <div class="defs" style="padding-top:0"><button data-k="0" aria-pressed="${!packed}">เว้นทางลม</button><button data-k="1" aria-pressed="${packed}">วางชิดกัน (U2 ถูกบัง)</button></div>
    <div class="x18-pick">${rows.map(r => `<span>U${r.u + 1} ตอนจบค้างร้อน <b>${f1(r.T)} °C</b> ห่างค่าตั้ง ${f1(r.g)} °C ${r.g < 1 ? api.res('ถึงแล้ว', 'ok') : r.g < 5 ? api.res('ยังไม่ถึง', 'may') : api.res('ห่างมาก', 'bad')}</span>`).join('')}</div>
    <p class="defnote">จอตู้บอก ${PR.hi} °C ตั้งแต่ต้นช่วงค้าง แต่ตัวเครื่องยังตามไม่ทัน เกณฑ์ "ถึงแล้ว" ที่ห่างไม่เกิน 1 °C เป็นตัวอย่างในบทนี้ ค่าจริงดูเอกสารสถานี</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x18dwl') return; PR.soak = +e.target.value; simulate(); drawChart(api); cardLag(api); document.getElementById('x18dwl').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; setPacked(api, b.dataset.k === '1'); simulate(); drawChart(api); cardLag(api); };
}
function tcInset(api) {
  const c = tcCalc();
  api.q('#x18lcd').textContent = `${f1(c.rd)} °C`;
  api.q('#x18uvt').textContent = `แรงดันที่สาย ≈ ${(c.uv / 1000).toFixed(2)} mV`;
  api.q('#x18wt').textContent = `สาย type ${tc.wire}`; api.q('#x18st').textContent = `logger ตั้งไว้ type ${tc.set}`;
  api.q('#x18cjt').textContent = tc.cjc ? `${CJ.toFixed(1)} °C` : 'ไม่ได้ชดเชย';
  api.q('#x18tip').textContent = `ปลายจริง ${tc.tip} °C`;
  api.q('#x18lcd').setAttribute('class', Math.abs(c.err) >= 1 ? 'bad' : '');
}
function cardTC(api) {
  const c = tcCalc(), b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(tc[k]) === String(v)}">${t}</button>`;
  api.cardA('TC กับ logger (คำนวณจริง)', 'ประมาณเป็นเส้นตรงจากค่า µV/°C ที่ 0 °C', `<label class="sl">อุณหภูมิจริงที่ปลาย <input id="x18tp" type="range" min="-40" max="150" step="5" value="${tc.tip}"> <b>${tc.tip} °C</b></label>
    <div class="defs" style="padding-top:4px">สาย ${['K', 'T', 'J'].map(k => b('wire', k, 'type ' + k)).join('')}</div>
    <div class="defs" style="padding-top:0">logger ตั้งเป็น ${['K', 'T', 'J'].map(k => b('set', k, 'type ' + k)).join('')}</div>
    <div class="defs" style="padding-top:0">${b('cjc', true, 'ชดเชยจุดต่อเย็น')}${b('cjc', false, 'ไม่ชดเชย')}</div>
    <div class="x18-f">V ≈ ${TCS[tc.wire].s} µV/°C × (${tc.tip} − ${CJ}) = <b>${(c.uv / 1000).toFixed(2)} mV</b><br>logger อ่านได้ ${tc.cjc ? CJ + ' + ' : ''}${f1(c.uv)} ÷ ${TCS[tc.set].s} = <b>${f1(c.rd)} °C</b> ${Math.abs(c.err) < .5 ? api.res('ตรง', 'ok') : api.res(`เพี้ยน ${c.err > 0 ? '+' : ''}${f1(c.err)} °C`, 'bad')}</div>
    <p class="defnote">${TCS[tc.wire].m} ใช้ได้ ${TCS[tc.wire].r} °C จุดต่อเย็นที่ขั้ว logger สมมติว่า ${CJ} °C ของจริงเครื่องใช้ตารางมาตรฐานซึ่งไม่เป็นเส้นตรง ตัวเลขนี้จึงเป็นค่าประมาณ</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x18tp') return; tc.tip = +e.target.value; cardTC(api); tcInset(api); document.getElementById('x18tp').focus(); };
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; tc[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; cardTC(api); tcInset(api); };
}
function dewInset(api) {
  const r = DEW[dew.row], wet = dew.surf <= r.d;
  api.q('#x18room').textContent = r.a; api.q('#x18dpt').textContent = `dew point ${r.d} °C`;
  api.q('#x18dl').setAttribute('y1', f1(dewY(r.d))); api.q('#x18dl').setAttribute('y2', f1(dewY(r.d)));
  api.q('#x18dlt').setAttribute('y', f1(dewY(r.d) - 5)); api.q('#x18dlt').textContent = `dew ${r.d}`;
  api.q('#x18sft').textContent = `ผิวเครื่อง ${dew.surf} °C`;
  api.q('#x18sf').setAttribute('class', wet ? 'wet' : '');
  api.q('#x18dn').textContent = wet ? `ผิว ${dew.surf} °C ไม่สูงกว่า dew point ${r.d} °C จึงมีน้ำเกาะ` : `ผิว ${dew.surf} °C สูงกว่า dew point ${r.d} °C จึงไม่มีน้ำเกาะ`;
  api.q('#x18dn').setAttribute('class', wet ? 'bad' : 'ok');
}
function cardDew(api) {
  const r = DEW[dew.row], wet = dew.surf <= r.d;
  api.cardA('น้ำจะเกาะไหม', 'dew point จากตารางหน้า 18', `<div class="defs">${DEW.map((x, i) => `<button data-r="${i}" aria-pressed="${i === dew.row}">${x.a}</button>`).join('')}</div>
    <label class="sl">อุณหภูมิผิวเครื่อง <input id="x18sfi" type="range" min="-20" max="90" step="1" value="${dew.surf}"> <b>${dew.surf} °C</b></label>
    <div class="x18-pick"><span>dew point ของอากาศนี้ <b>${r.d} °C</b></span><span>${wet ? api.res('มีน้ำเกาะ', 'bad') : api.res('ไม่มีน้ำเกาะ', 'ok')} ผิว ${dew.surf} °C ${wet ? 'เท่ากับหรือต่ำกว่า' : 'สูงกว่า'} dew point</span></div>
    <p class="defnote">${dew.row === 2 ? 'ในการทดสอบความชื้น ให้เครื่องนิ่งที่อุณหภูมิก่อน แล้วค่อยเพิ่มความชื้น ไม่อย่างนั้นผิวที่ยังเย็นจะมีน้ำเกาะ' : 'ตอนอุ่นจากเย็นขึ้นร้อน ตัวเครื่องตามอากาศช้าเสมอ ช่วงนี้เสี่ยงที่สุด ตู้กันด้วยการเป่าลมแห้งหรือไนโตรเจน (purge)'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x18sfi') return; dew.surf = +e.target.value; cardDew(api); dewInset(api); document.getElementById('x18sfi').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; dew.row = +b.dataset.r; if (dew.row === 2 && dew.surf < 40) dew.surf = 75; if (dew.row !== 2 && dew.surf > 40) dew.surf = 5; cardDew(api); dewInset(api); };
}

/* ---------- lab ---------- */
const RATED = 85;  // what the sample unit tolerates, sample only
const LB = {lo: -20, hi: 80, ramp: 10, soak: 15, limit: 85, packed: false, end: 'now'};
let labRes = null;
function labCard(api) {
  const pr = LB, L = (pr.hi - pr.lo) / pr.ramp, C = 2 * L + 2 * pr.soak;
  const warn = pr.limit > RATED ? api.res('limit สูงกว่าที่เครื่องทน', 'bad') : pr.limit < pr.hi ? api.res('limit ต่ำกว่าค่าร้อนสุด', 'may') : api.res('limit เหมาะสม', 'ok');
  api.cardA('ตั้งตู้แล้วรันหนึ่งรอบ', 'ค่าทั้งหมดเป็นตัวอย่าง', `<label class="sl">เย็นสุด <input id="x18Llo" type="range" min="-40" max="20" step="5" value="${pr.lo}"> <b>${pr.lo} °C</b></label>
    <label class="sl">ร้อนสุด <input id="x18Lhi" type="range" min="40" max="100" step="5" value="${pr.hi}"> <b>${pr.hi} °C</b>${pr.hi > RATED ? ' ' + api.res('เกินที่เครื่องทน', 'bad') : ''}</label>
    <label class="sl">ramp <input id="x18Lrp" type="range" min="2" max="30" step="1" value="${pr.ramp}"> <b>${pr.ramp} °C/นาที</b></label>
    <label class="sl">soak <input id="x18Lsk" type="range" min="2" max="30" step="1" value="${pr.soak}"> <b>${pr.soak} นาที</b></label>
    <label class="sl">independent limit <input id="x18Llm" type="range" min="60" max="120" step="5" value="${pr.limit}"> <b>${pr.limit} °C</b> ${warn}</label>
    <div class="defs" style="padding-top:0"><button data-k="packed" data-v="0" aria-pressed="${!pr.packed}">เว้นทางลม</button><button data-k="packed" data-v="1" aria-pressed="${pr.packed}">วางชิดกัน</button></div>
    <div class="defs" style="padding-top:0"><button data-k="end" data-v="now" aria-pressed="${pr.end === 'now'}">จบขาเย็นแล้วเปิดประตูทันที</button><button data-k="end" data-v="wait" aria-pressed="${pr.end === 'wait'}">ให้ตู้กลับ 25 °C แล้วรอเครื่องนิ่งก่อนเปิด</button></div>
    <p class="defnote">หนึ่งรอบ ${fmt(C)} นาที วันละ ${(1440 / C).toFixed(1)} รอบ เครื่องในห้องทดลองนี้ทนได้ ${RATED} °C ห้องข้างนอก 23 °C 50 %RH มี dew point 12 °C</p>`);
  api.A.oninput = e => {
    const m = {x18Llo: 'lo', x18Lhi: 'hi', x18Lrp: 'ramp', x18Lsk: 'soak', x18Llm: 'limit'}[e.target.id]; if (!m) return;
    LB[m] = +e.target.value; labPrep(api); labCard(api); document.getElementById(e.target.id).focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; LB[b.dataset.k] = b.dataset.k === 'packed' ? b.dataset.v === '1' : b.dataset.v; labPrep(api); labCard(api); };
}
function labPrep(api) {
  PR = {lo: LB.lo, hi: LB.hi, ramp: LB.ramp, soak: LB.soak}; limit = LB.limit; setPacked(api, LB.packed);
  simulate(LB.end); drawChart(api); vt = 0; vtOn = false; frame(api, 0);
}
const labSide = api => `<div class="blk stepc"><h3><i>?</i>รันตู้หนึ่งรอบ</h3><p>ตู้เริ่มที่ 25 °C ขึ้นไปค้างร้อน ลงไปค้างเย็น แล้วจบตามที่เลือก เส้นแดงคือ TC ที่ติดเครื่อง U1 ถึง U3 ระหว่างรันให้ดูว่าเส้นแดงถึงค่าตั้งก่อนหมดช่วงค้างหรือไม่</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้เริ่ม'}</div></div>
  <div class="blk"><p class="sample">ค่าเวลาตอบสนองของเครื่องเป็นแบบจำลองเพื่อดูแนวคิด profile จริง independent limit และขั้นตอนเปิดตู้ ใช้ตามเอกสารสถานี ถามพี่ที่หน้างาน</p></div>`;
function labEnter(api) {
  reset(api); labRes = null; labPrep(api); prodVis(api, true); ann(api, 'dw'); labCard(api);
  api.cardB('ล็อกของตู้', 'ตัวอย่าง', api.logTable(['นาที', 'เหตุการณ์', 'ผล'], 'กด เริ่มรัน'));
  tClear(api);
  api.side(labSide(api));
}
async function labGo(api) {
  labPrep(api); prodVis(api, true); labRes = null; api.side(labSide(api)); api.q('#x18dr').style.opacity = 0;
  api.cardB('ล็อกของตู้', 'ตัวอย่าง', api.logTable(['นาที', 'เหตุการณ์', 'ผล'], ''));
  tClear(api);
  if (LB.limit > RATED || LB.hi > RATED || LB.limit < LB.hi) {
    hl(api, 'scr');
    const why = LB.hi > RATED ? `ร้อนสุด ${LB.hi} °C เกินที่เครื่องทนได้ (${RATED} °C)` : LB.limit > RATED ? `independent limit ${LB.limit} °C สูงกว่าที่เครื่องทนได้ (${RATED} °C) ถ้าตัวคุมเสีย ตู้จะไม่หยุดก่อนเครื่องเสีย` : `independent limit ${LB.limit} °C ต่ำกว่าค่าร้อนสุดของ profile (${LB.hi} °C) ตู้จะไปไม่ถึงค่าที่ตั้ง`;
    api.log(['0', 'ตรวจค่าก่อนเริ่ม', api.res('ไม่เริ่ม', 'bad')], 'bad'); tPush(api, 'ไม่เริ่มรัน: ' + why, 'r');
    api.chip(360, 160, 'ตั้ง limit ให้ไม่ต่ำกว่าค่าร้อนสุด และไม่เกินที่เครื่องทน', 'bad');
    await ambient(api, 2500);
    labRes = `<b class="bad">ไม่ควรเริ่มรัน</b> ${why} independent limit ต้องตั้งไว้ไม่เกินอุณหภูมิที่เครื่องทนได้ และห้ามยก limit ขึ้นเองเพื่อให้ตู้วิ่งต่อ`;
    api.side(labSide(api)); return;
  }
  vt = 0; vtOn = false; hl(api, 'chart'); lastLog = -1;
  const S = SIM, steps = 120, seen = new Set(); let gaps = {};
  for (let k = 0; k <= steps; k++) {
    vt = S.tEnd * k / steps;
    const g = Math.floor(k / 6); if (g !== lastLog) { lastLog = g; tPush(api, logLine(vt), ['hot', 'cold'].includes(segAt(S.segs, vt).kind) ? 'd' : ''); }
    for (const [name, tt] of [['hot', hotEnd()], ['cold', coldEnd()]]) if (!seen.has(name) && vt >= tt) {
      seen.add(name); const target = name === 'hot' ? PR.hi : PR.lo;
      gaps[name] = [0, 1, 2].map(u => Math.abs(target - prodAt(u, tt)));
      const worst = Math.max(...gaps[name]), wu = gaps[name].indexOf(worst);
      api.log([fmt(tt), `จบค้าง${name === 'hot' ? 'ร้อน' : 'เย็น'} U${wu + 1} ห่าง ${f1(worst)} °C`, worst < 1 ? api.res('ถึงแล้ว', 'ok') : api.res('ข้างในยังไม่ถึง', 'may')], worst < 1 ? '' : 'bad');
    }
    await ambient(api, 70);
  }
  const tEndP = prodAt(0, S.tEnd), minP = Math.min(prodAt(0, S.tEnd), prodAt(1, S.tEnd), prodAt(2, S.tEnd)), wet = minP <= 12;
  api.log([fmt(S.tEnd), `เปิดประตู ผิวเครื่องเย็นสุด ${f1(minP)} °C`, wet ? api.res('น้ำเกาะ', 'bad') : api.res('แห้ง', 'ok')], wet ? 'bad' : '');
  tPush(api, `เปิดประตู: ผิวเครื่อง ${f1(minP)} °C เทียบ dew point ห้อง 12 °C`, wet ? 'r' : 'p');
  api.q('#x18dr').style.opacity = wet ? 1 : 0;
  if (wet) { const [x, y] = P3(3, 3.4, 6); api.chip(x - 60, y, 'ผิวเย็นกว่า dew point: น้ำเกาะบอร์ด', 'bad'); }
  const late = g => g.every(v => v < 1) ? '<b class="ok">ถึงทุกเครื่อง</b>' : `<b class="may">ยังไม่ถึง</b> (ห่างสุด ${f1(Math.max(...g))} °C ที่ U${g.indexOf(Math.max(...g)) + 1})`;
  labRes = `หนึ่งรอบ <b>${fmt(cycT(PR))} นาที</b> วันละ <b>${perDay(PR).toFixed(1)} รอบ</b><br>
    ตอนจบค้างร้อน ${late(gaps.hot)}<br>ตอนจบค้างเย็น ${late(gaps.cold)}<br>
    ${wet ? `<b class="bad">น้ำเกาะเครื่อง</b> ผิวยังเย็น ${f1(minP)} °C ต่ำกว่า dew point 12 °C ของห้อง ต้องให้ตู้อุ่นกลับและเครื่องนิ่งก่อนเปิด` : `<b class="ok">เปิดประตูแล้วไม่มีน้ำเกาะ</b> ผิวเครื่อง ${f1(minP)} °C สูงกว่า dew point 12 °C`}
    ${Math.max(...gaps.hot, ...gaps.cold) >= 1 ? '<br>ช่วงค้างสั้นเกินไปสำหรับเครื่องที่ตามช้า ลองเพิ่ม soak หรือเว้นทางลม' : ''}`;
  api.side(labSide(api)); void tEndP;
}

/* ---------- cues ---------- */
const at3 = (x, y, z) => P3(x, y, z);
const chipAt = (api, p, t, c, dx = 0, dy = 0) => { const [x, y] = at3(...p); api.chip(x + dx, y + dy, t, c); };
const CUE = [
  [a => { hl(a, 'cab'); a.pan(180); chipAt(a, [4.5, 3.4, 11.4], 'ตู้: พัดลม ฮีตเตอร์ คอยล์เย็น และเครื่องบนชั้น', '', -120, -6); a.log(['ตู้', 'profile ตัวอย่าง TI', '−55 ถึง +125 °C']); },
   a => { hl(a, 'chart'); a.pan(820); a.chip(AX.x0 + 10, AX.y0 - 44, 'เส้นน้ำเงิน = อากาศในตู้ ช่วงเอียง = ramp (°C/นาที)'); },
   a => { ann(a, 'band'); a.chip(AX.x0 + 10, AX.y0 - 44, 'JESD22-A104: วัด ramp ช่วง 10–90 % ของช่วงอุณหภูมิ', 'may'); a.log(['ramp', '10–90 % ของช่วง', 'ช่วงเส้นตรง']); },
   a => { ann(a, 'band', 'dw', 'cy'); a.chip(AX.x0 + 10, AX.y0 - 44, 'dwell / soak ค้างร้อนสุดหรือเย็นสุด cycle time ร้อนสุดถึงร้อนสุด'); },
   a => { a.log(['ขาหนึ่ง', '180 ÷ 36', a.res('5 นาที', 'ok')]); a.chip(AX.x0 + 10, AX.y0 - 44, 'ช่วงห่าง 180 °C ÷ 36 °C/นาที = 5 นาทีต่อขา'); vt = 0; },
   a => { a.log(['หนึ่งรอบ', '5 + 10 + 5 + 10', a.res('30 นาที', 'ok')]); a.log(['ต่อวัน', '1440 ÷ 30', a.res('48 รอบ', 'ok')]); a.chip(AX.x0 + 10, AX.y0 - 44, '30 นาทีต่อรอบ = 48 รอบต่อวัน ตรงกับรายงาน TI', 'may'); },
   a => { hl(a, 'units'); a.pan(180); chipAt(a, [4.5, 3.4, 11.4], 'ตู้เปล่าเร็วกว่าตู้ที่มีเครื่องเต็ม วัด ramp กับโหลดจริง', 'may', -150, -6); },
   a => { hl(a, 'chart'); a.pan(820); a.log(['thermal shock', 'ย้ายโซนภายใน 1 นาที', 'ค้าง ≥ 10 นาที']); a.chip(AX.x0 + 10, AX.y0 - 44, 'cycling ขึ้นลงในตู้เดียว shock ย้ายโซน burn-in ค้างร้อนคงที่'); }],
  [a => { prodVis(a, true); hl(a, 'units'); a.pan(180); chipAt(a, [4.5, 3.4, 11.4], 'ตู้คุมอากาศ แต่ที่อยากเค้นคือตัวเครื่อง', '', -120, -6); },
   a => { hl(a, 'chart'); a.pan(820); a.chip(AX.x0 + 10, AX.y0 - 44, 'เส้นประแดง = TC ที่ติดเครื่อง U2 ตามอากาศช้ากว่า', 'bad'); vt = hotEnd() - PR.soak; },
   a => { const r = gapRows()[1]; a.log(['จบค้างร้อน', `U2 ${f1(r.T)} °C`, a.res(`ห่าง ${f1(r.g)} °C`, r.g < 1 ? 'ok' : 'may')]); a.chip(AX.x0 + 10, AX.y0 - 44, 'ESPEC: ค้างให้นานพอให้เนื้อข้างในถึง ไม่ใช่แค่ผิว', 'may'); },
   a => { a.log(['CALCE', 'dwell จากเวลาที่เครื่องนิ่ง', 'นานพอให้ทดสอบจบ']); a.chip(AX.x0 + 10, AX.y0 - 44, 'CALCE: ตั้ง dwell จากเวลาที่เครื่องนิ่ง'); },
   a => { a.chip(AX.x0 + 10, AX.y0 - 44, 'ramp ช้าไป: ชิ้นที่ยืดหดไม่เท่ากันไม่ออกอาการ', 'may'); },
   a => { setPacked(a, true); simulate(); drawChart(a); cardLag(a); hl(a, 'u2'); a.pan(180); const r = gapRows()[1]; a.log(['วางชิดกัน', `U2 ห่าง ${f1(r.g)} °C`, a.res('ลมผ่านไม่ได้', 'bad')], 'bad'); chipAt(a, [4.6, 3.0, 7.8], 'เครื่องชิดกัน ลมไปไม่ถึง U2', 'bad', -40, -4); },
   a => { hl(a, 'scr', 'lgr'); a.pan(460); a.chip(360, 312, 'คุมได้สองแบบ: ตามอากาศ หรือตาม TC ที่ติดเครื่อง (product control)'); },
   a => { setPacked(a, false); simulate(); drawChart(a); cardLag(a); hl(a, 'lgr'); a.chip(360, 312, 'บอกว่าเครื่องถึงแล้ว ให้ดู TC ไม่ใช่ตัวเลขบนจอตู้', 'may'); }],
  [a => { setView(a, 'tc'); tcInset(a); hl(a, 'tcv'); tPush(a, '» logger CH2: TC type K ติดบนชิปของ U2', 'p'); a.pan(820); a.chip(640, 36, 'thermocouple: โลหะสองชนิดต่อกันที่ปลาย ให้แรงดันตามอุณหภูมิ (Seebeck)'); },
   a => { hl(a, 'bead'); a.chip(640, 36, 'วัดได้เฉพาะจุดปลาย ติดเทปให้แนบชิ้นที่สนใจ', 'may'); },
   a => { hl(a, 'cj'); a.chip(640, 36, 'จุดต่อเย็นที่ขั้ว logger ต้องวัดไปชดเชย (CJC)'); },
   a => { tc = {wire: 'K', set: 'K', cjc: true, tip: 125}; cardTC(a); tcInset(a); hl(a, 'lcd'); a.log(['type K', '39.48 µV/°C × 100', a.res('≈ 3.95 mV', 'ok')]); tPush(a, '» CH2 type K  3.95 mV  จุดต่อเย็น 25.0  อ่านได้ 125.0 °C', 'p'); a.chip(640, 36, 'type K ราว 39 µV/°C ต่างกัน 100 °C ได้ราว 3.9 mV'); },
   a => { hl(a, 'conn'); a.chip(640, 36, 'ทุกจุดที่โลหะต่างชนิดต่อกัน = TC ตัวใหม่ ใช้ขั้วต่อชนิดเดียวกับสาย', 'may'); },
   a => { tc.set = 'T'; cardTC(a); tcInset(a); hl(a, 'lcd'); const c = tcCalc(); a.log(['K เข้า logger ตั้ง T', `อ่านได้ ${f1(c.rd)} °C`, a.res(`เพี้ยน +${f1(c.err)} °C`, 'bad')], 'bad'); tPush(a, `» CH2 สาย K แต่ตั้งเป็น T: อ่านได้ ${f1(c.rd)} °C ไม่มีอะไรเตือน`, 'r'); a.chip(640, 36, 'สาย K แต่ logger ตั้ง T: ค่าเพี้ยนเงียบ ๆ', 'bad'); },
   a => { tc.set = 'K'; cardTC(a); tcInset(a); hl(a, 'bead', 'lcd'); tPush(a, '» แก้ CH2 กลับเป็น type K แล้ว อ่านได้ 125.0 °C', 'p'); a.chip(640, 36, 'ติดให้แนบ และตั้งชนิดใน logger ให้ตรงกับสาย', 'may'); }],
  [a => { setView(a, 'dew'); dew = {row: 0, surf: 20}; cardDew(a); dewInset(a); hl(a, 'dewv'); a.pan(820); a.chip(640, 36, 'ผิวที่เย็นเท่ากับหรือต่ำกว่า dew point จะมีน้ำเกาะ'); },
   a => { fire((async () => { for (let s = 20; s >= 5; s--) { dew.surf = s; dewInset(a); await a.sleep(140); } cardDew(a); })()); hl(a, 'brd'); tPush(a, '» ยกเครื่องผิว 5 °C ออกมาในห้อง dew point 12 °C: น้ำเกาะ', 'r'); a.log(['ห้อง 23 °C 50 %RH', 'dew point 12 °C', a.res('เครื่อง 5 °C น้ำเกาะ', 'bad')], 'bad'); a.chip(640, 36, 'เครื่อง 5 °C ในห้อง dew point 12 °C: น้ำเกาะ (ค่าตัวอย่าง)', 'bad'); },
   a => { purge = true; hl(a, 'cab'); tPush(a, '» purge: เป่าลมแห้งหรือไนโตรเจนเข้าตู้ช่วงอุ่นขึ้น', 'p'); a.pan(180); chipAt(a, [4.5, 3.4, 11.4], 'อุ่นจากเย็นขึ้นร้อนเสี่ยงสุด ตู้เป่าลมแห้งหรือไนโตรเจน (purge)', 'may', -150, -6); },
   a => { dew = {row: 2, surf: 75}; cardDew(a); dewInset(a); a.pan(820); hl(a, 'dewv'); tPush(a, '» ทดสอบความชื้น: ให้เครื่องนิ่งที่อุณหภูมิก่อน แล้วค่อยเพิ่ม %RH', 'p'); a.log(['85 °C 85 %RH', 'dew point 80.9 °C', a.res('นิ่งก่อน แล้วเพิ่มความชื้น', 'may')]); a.chip(640, 36, 'ทดสอบความชื้น: ให้เครื่องนิ่งที่อุณหภูมิก่อน แล้วค่อยเพิ่มความชื้น', 'may'); },
   a => { purge = false; hl(a, 'lim'); a.pan(460); tPush(a, '» LIMIT 135 °C คือ independent limit (ค่าตัวอย่าง)', 'd'); a.log(['ESPEC Criterion', 'alarm, thermal fuse, independent limit', 'กันร้อนเกินสามชั้น']); a.chip(360, 312, 'กันร้อนเกินสามชั้น: alarm, thermal fuse, independent limit'); },
   a => { hl(a, 'lim'); tPush(a, '» ห้ามปิด alarm หรือยก limit ขึ้นเองให้ตู้วิ่งต่อ', 'r'); a.log(['independent limit', 'ไม่เกินที่เครื่องทน', a.res('ห้ามยกเอง', 'bad')]); a.chip(360, 312, 'limit ไม่เกินที่เครื่องทน ห้ามปิด alarm หรือยก limit เอง', 'bad'); },
   a => { hl(a, 'pwr'); a.pan(180); chipAt(a, [9, 1.6, 2.2], 'ไฟชิ้นงานต่อผ่าน specimen power terminal ผิวยังร้อน ใส่ถุงมือ', 'may', -230, 34); }]
];

TDX.add({
  id: 'b4-18',
  title: 'ตู้อุณหภูมิ: ramp, dwell, thermal cycling',
  sub: 'ตู้คุม **อากาศ** แต่สิ่งที่ต้องรู้คือ **ตัวเครื่อง** ต้องอ่าน profile ให้เป็น ดู TC ที่ติดเครื่อง รอให้เครื่องนิ่ง และอย่าให้ผิวเครื่องเย็นกว่า dew point',
  cap: 'ตู้และ profile วาดจากภาพร่างในหน้า 18 เส้น TC ของเครื่องเป็นแบบจำลองแนวคิด ค่าเวลาตอบสนอง limit และค่าที่อ่านได้เป็นตัวอย่าง',
  alt: 'ตู้อุณหภูมิที่มีประตูกระจก ข้างในมีเครื่องสามชั้น พัดลม ฮีตเตอร์ และคอยล์เย็น ข้างตู้มีจอตู้ จอ logger กราฟ profile และจอล็อก',
  view: [1040, 610],
  css: `
#scene .x18-wall{fill:#cfd3d7;stroke:#8d949b;stroke-width:.8}
#scene .x18-in{fill:#e9ecef;stroke:#aab1b8;stroke-width:.6}
#scene .x18-glass{fill:#9fc6e8;opacity:.16;stroke:#5d6d7c;stroke-width:1.4}
#scene .x18-shelf{fill:none;stroke:#8d949b;stroke-width:1.2}
#scene .x18-port{fill:#14171a;stroke:#6b7279;stroke-width:.6}
#scene .x18-led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.5}
#scene .x18-glow{fill:none;stroke-width:3;stroke-linejoin:round;opacity:.9}
#scene .x18-tcw{fill:none;stroke:#c0392b;stroke-width:1.8;stroke-linejoin:round}
#scene .x18-bd{fill:#c0392b;stroke:#fff;stroke-width:1}
#scene .x18-tape{fill:#f3cf5a;opacity:.75;stroke:#b58a1a;stroke-width:.6}
#scene .x18-fanr{fill:#1b1e21;stroke:#555;stroke-width:1}
#scene .x18-fb{stroke:#b8c0c8;stroke-width:3;stroke-linecap:round}
#scene .x18-heat{fill:#8c4a3a;stroke:#5a2a20;stroke-width:.6;transition:fill .3s}#scene .x18-heat.on{fill:#ff5a2a}
#scene .x18-coil{fill:#5a6f86;stroke:#2c3b4c;stroke-width:.6;transition:fill .3s}#scene .x18-coil.on{fill:#3fa0ff}
#scene .x18-fin{stroke:#dfe6ee;stroke-width:1;opacity:.8}
#scene .x18-air{r:4;stroke-width:1}
#scene .x18-air.h{fill:#ff8a3d;stroke:#9a3a0a}#scene .x18-air.c{fill:#64b5ff;stroke:#1b4f8a}#scene .x18-air.n{fill:#d6dbe0;stroke:#6b7279}
#scene .x18-n2{fill:#e8f4ff;stroke:#4d8ac6;stroke-width:1}
#scene .x18-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:8 6;opacity:0;transition:opacity .25s}#scene .x18-hl.on{opacity:1}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x18-in-t{font:600 11.5px var(--sans);fill:#2c3035;paint-order:normal;stroke:none}
#scene .x18-pan rect.b{fill:#1d2328;stroke:#0d1013}
#scene .x18-pan text{font:600 12px var(--sans);fill:#cfd6dc}
#scene .x18-pan text.v{font:700 19px var(--mono);fill:#ffd166}
#scene .x18-pan text.v.t{fill:#ff8a7a}
#scene .x18-pan text.k{font:600 13px var(--mono);fill:#9fb0bf}
#scene .x18-ax{stroke:var(--ink);stroke-width:1.6;fill:none}
#scene #x18tk line{stroke:var(--ink2);stroke-width:1}#scene #x18tk text{font:500 12px var(--mono);fill:var(--ink2)}
#scene #x18air{fill:none;stroke:var(--blue);stroke-width:3}
#scene .x18-pl{fill:none;stroke:var(--r);stroke-width:1.2;stroke-dasharray:5 4;opacity:0;transition:opacity .3s}
#scene #x18p1{stroke-width:2.8;stroke-dasharray:8 5}
#scene #x18band rect{fill:var(--ysoft);opacity:.9}#scene #x18band line{stroke:var(--yink);stroke-width:1.4;stroke-dasharray:4 3}#scene #x18band text{font:600 12px var(--sans);fill:var(--yink);text-anchor:middle;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene #x18dw rect{fill:none;stroke:var(--g);stroke-width:2.4;height:12px}#scene #x18dw text{font:600 12.5px var(--sans);fill:var(--g);text-anchor:middle}
#scene #x18cy line{stroke:var(--ink);stroke-width:1.6;marker-start:none}#scene #x18cy text{font:600 12.5px var(--sans);text-anchor:middle}
#scene #x18band,#scene #x18dw,#scene #x18cy{transition:opacity .3s}
#scene #x18cur line{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:3 3}
#scene #x18cA{fill:var(--blue);stroke:var(--pan);stroke-width:2}#scene #x18cP{fill:var(--r);stroke:var(--pan);stroke-width:2;transition:opacity .3s}
#scene .x18-lg{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x18-view{transition:opacity .35s}
#scene .x18-term rect.b{fill:#1f2427;stroke:#0d1013}#scene .x18-term rect.h{fill:#323a40}
#scene .x18-term text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x18-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x18-tl.p{fill:#9fe3b5!important}#scene .x18-tl.d{fill:#ffd166!important}#scene .x18-tl.r{fill:#ff8a8a!important}
#scene .x18-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1}
#scene .x18-pad{fill:#c9a23a}
#scene .x18-chip{fill:#202124;stroke:#000;stroke-width:1}
#scene .x18-ct{font:700 13px var(--mono);fill:#e8e8e8}
#scene .x18-wr{fill:none;stroke:#a8232c;stroke-width:3;stroke-linecap:round}#scene .x18-wb{fill:none;stroke:#1d3f8f;stroke-width:3;stroke-linecap:round}
#scene .x18-uv{fill:var(--y);stroke:#7a5200;stroke-width:1}
#scene .x18-box{fill:#f3f4f5;stroke:#6b7279;stroke-width:1.4}
#scene .x18-lcdb{fill:#1d2328}
#scene #x18lcd{font:700 17px var(--mono);fill:#8fe0b9}#scene #x18lcd.bad{fill:#ff8a8a}
#scene .x18-cjb{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.2}
#scene .x18-it{font:600 12.5px var(--sans);fill:var(--ink)}#scene .x18-it.s{font-weight:500;fill:var(--ink2)}#scene .x18-it.r{fill:var(--r)}#scene .x18-it.b{fill:var(--blue)}
#scene .x18-it.ok{fill:var(--g)}#scene .x18-it.bad{fill:var(--r)}
#scene .x18-cold{fill:#e5eefb;stroke:#3d6fb6;stroke-width:1.6}
#scene .x18-roomb{fill:var(--soft);stroke:var(--line);stroke-width:1.4}
#scene .x18-drop{fill:#6fb6ff;stroke:#1b4f8a;stroke-width:.8}
#scene .x18-thb{fill:var(--pan);stroke:var(--ink2);stroke-width:1.4}
#scene #x18dl{stroke:var(--r);stroke-width:2;stroke-dasharray:5 3}
#scene #x18sf{fill:var(--blue);stroke:var(--pan);stroke-width:2}#scene #x18sf.wet{fill:var(--r)}
#scene #x18dr{transition:opacity .4s}
.x18-f{margin:0 16px 10px;padding:8px 12px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px/1.7 var(--mono);overflow-wrap:anywhere}
.x18-f b{color:var(--blue)}
.x18-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:6px;font-size:14px}
.x18-pick b{font:600 15px var(--mono);color:var(--blue)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'อ่าน profile: ramp, dwell, cycle time',
      say: ['ตู้อุณหภูมิคือตู้ที่ทำให้อากาศข้างในร้อนหรือเย็นตามตารางที่เราตั้งไว้ ตารางนี้เรียกว่า profile ดูตู้ทางซ้าย ข้างในมีพัดลม ฮีตเตอร์ และคอยล์เย็นอยู่ในช่องด้านขวา และมีเครื่องวางอยู่บนชั้น',
        'ดูกราฟทางขวา เส้นสีน้ำเงินคืออุณหภูมิอากาศในตู้ ช่วงที่เส้นเอียงขึ้นหรือลงเรียกว่า ramp ซึ่งบอกความเร็วที่ตู้เปลี่ยนอุณหภูมิ มีหน่วยเป็นองศาต่อนาที',
        'มาตรฐาน JESD22-A104 วัด ramp จากช่วงที่เป็นเส้นตรง คือราวสิบถึงเก้าสิบเปอร์เซ็นต์ของช่วงอุณหภูมิ ดูแถบสีเหลืองที่ไฮไลต์ไว้บนขาขึ้น',
        'ช่วงที่เส้นค้างอยู่ที่ร้อนสุดหรือเย็นสุดเรียกว่า dwell หรือ soak ส่วน cycle time คือเวลาตั้งแต่ร้อนสุดครั้งหนึ่งจนถึงร้อนสุดของรอบถัดไป ดูกรอบสีเขียวและเส้นวัดใต้กราฟ',
        'ลองคิดจากรายงานของ TI ที่ตั้งไว้ลบห้าสิบห้าถึงบวกหนึ่งร้อยยี่สิบห้าองศา ช่วงห่างคือหนึ่งร้อยแปดสิบองศา และ ramp สามสิบหกองศาต่อนาที ขาหนึ่งจึงใช้ห้านาที',
        'หนึ่งรอบมีขาขึ้นห้านาที ค้างสิบนาที ขาลงห้านาที และค้างอีกสิบนาที รวมเป็นสามสิบนาที วันหนึ่งจึงได้สี่สิบแปดรอบ ซึ่งตรงกับตัวเลขในรายงาน',
        'มาตรฐานเตือนว่า ramp ขึ้นกับของที่ใส่ในตู้ ตู้เปล่าเปลี่ยนอุณหภูมิได้เร็วกว่าตู้ที่มีเครื่องเต็ม เราจึงต้องวัด ramp กับโหลดจริงเสมอ',
        'อย่าเรียกปนกัน thermal cycling คือขึ้นลงในตู้เดียวตาม ramp ส่วน thermal shock คือย้ายของระหว่างโซนร้อนกับโซนเย็นภายในหนึ่งนาที และ burn-in คือค้างร้อนคงที่โดยไม่มี ramp'],
      p: '**ramp** คือความเร็วที่ตู้เปลี่ยนอุณหภูมิ หน่วย °C/นาที วัดช่วงเส้นตรงราว 10–90 % ของช่วง **dwell หรือ soak** คือช่วงค้างที่ร้อนสุดหรือเย็นสุด และ **cycle time** นับจากร้อนสุดถึงร้อนสุดรอบถัดไป รายงาน TI ตั้ง −55 ถึง +125 °C ramp 36 °C/นาที soak 10 นาที ได้รอบละ 30 นาที วันละ 48 รอบ',
      photos: [{f: 'bga_package_section.jpg', t: 'ภาพตัดชิป BGA ตัวชิป ลูกบัดกรี และแผ่นวงจรยืดหดไม่เท่ากัน thermal cycling จึงเค้นจุดต่อแบบนี้'}],
      kv: [['ramp', '°C/นาที วัดช่วงราว 10–90 % ของช่วงอุณหภูมิ (JESD22-A104)'], ['dwell / soak', 'ค้างที่ร้อนสุดหรือเย็นสุด'], ['cycle time', 'ร้อนสุดถึงร้อนสุดรอบถัดไป'], ['thermal shock', 'ย้ายระหว่างโซนภายใน 1 นาที ค้าง ≥ 10 นาที (MIL-STD-883 แบบอากาศ)']],
      mis: ['ตั้ง dwell สั้นเพื่อประหยัดเวลา ทำให้ **ข้างใน** เครื่องยังไม่ถึงอุณหภูมิ'],
      q: {q: 'ตั้ง −20 ถึง +80 °C ramp 10 °C/นาที soak 15 นาที หนึ่งรอบใช้กี่นาที', o: ['30 นาที', '50 นาที', '40 นาที'], a: 1, w: 'ขาละ 100 ÷ 10 = 10 นาที สองขารวม 20 นาที บวกค้างสองครั้ง 30 นาที จึงได้ 50 นาที หรือวันละ 28.8 รอบ'}},
    {t: 'ตัวเครื่องตามอากาศไม่ทัน',
      say: ['สิ่งที่ตู้คุมได้คืออุณหภูมิอากาศ แต่สิ่งที่เราอยากเค้นคือตัวเครื่อง และตัวเครื่องร้อนหรือเย็นตามอากาศได้ช้ากว่าเสมอ ดูขอบสีรอบเครื่องแต่ละชั้นที่ค่อย ๆ เปลี่ยนสีช้ากว่าลม',
        'ดูเส้นประสีแดงบนกราฟ นี่คืออุณหภูมิที่วัดจาก thermocouple ที่ติดเครื่อง U2 เส้นแดงโค้งตามเส้นน้ำเงินช้า ๆ และไปถึงค่าตั้งทีหลัง',
        'ESPEC บอกว่าช่วงค้างต้องนานพอให้เนื้อข้างในของเครื่องถึงอุณหภูมิ ถ้าค้างสั้นเกินไป เราจะเค้นได้แค่ผิว',
        'CALCE แนะนำให้ตั้ง dwell จากเวลาที่เครื่องนิ่ง และถ้าต้องทดสอบระหว่างช่วงค้าง ช่วงค้างต้องนานพอให้การทดสอบจบด้วย',
        'ส่วน ramp ก็ช้าเกินไปไม่ได้ เพราะชิ้นส่วนที่ยืดหดไม่เท่ากันจะไม่แสดงอาการออกมา',
        'ดูจุดลมที่วิ่งจากช่องพัดลมผ่านเครื่องแต่ละชั้น ลมต้องผ่านเครื่องทุกเครื่อง ตอนนี้มีเครื่องอื่นวางชิดบังทางลมของ U2 จุดลมชั้นกลางจึงไปไม่ถึง และเส้นแดงของ U2 ตามช้ากว่าเดิมมาก',
        'ถ้าใส่เครื่องหลายเครื่องหรือเครื่องใหญ่ แต่ละตำแหน่งจะร้อนเย็นช้าเร็วไม่เท่ากัน ตู้จึงคุมได้สองแบบ คือคุมตามอากาศ หรือคุมตาม thermocouple ที่ติดเครื่องซึ่งเรียกว่า product control',
        'จำไว้ว่าตัวเลขบนจอตู้คืออุณหภูมิอากาศ ก่อนจะบอกว่าเครื่องถึงอุณหภูมิแล้ว ให้ดูค่า TC ที่ติดเครื่องบนจอ logger'],
      p: 'ตู้คุม **อากาศ** แต่ตัวเครื่องตามอากาศช้าเสมอ ESPEC: ช่วงค้างต้องนานพอให้ **เนื้อข้างใน** ถึงอุณหภูมิ CALCE: ตั้ง dwell จากเวลาที่เครื่อง **นิ่ง** ramp ช้าไปชิ้นส่วนที่ยืดหดไม่เท่ากันจะไม่ออกอาการ และลมต้องผ่านทุกเครื่อง',
      photos: [{f: 'switch_inside.jpg', t: 'ข้างในสวิตช์มีชิปใต้ฮีตซิงก์และแผ่นวงจรหลายชั้น เนื้อข้างในแบบนี้ร้อนเย็นช้ากว่าอากาศรอบตัวเครื่อง'}],
      kv: [['ตู้คุม', 'อากาศ หรือ TC ที่ติดเครื่อง (product control)'], ['dwell สั้นไป', 'เค้นได้แค่ผิว'], ['ramp ช้าไป', 'จุดที่ยืดหดไม่เท่ากันไม่ออกอาการ'], ['หลายเครื่อง', 'แต่ละตำแหน่งร้อนเย็นไม่เท่ากัน เลือกจุดวัดให้ดี']],
      mis: ['อ่านแค่อุณหภูมิอากาศบนจอตู้ แล้วคิดว่าเครื่องถึงแล้ว ต้องดู **TC ที่ติดเครื่อง**', 'วางเครื่องชิดกันหรือมีถุงคลุม ลมผ่านไม่ได้ เครื่องในสุดร้อนเกิน'],
      q: {q: 'จอตู้ขึ้น 125 °C ตั้งแต่ต้นช่วงค้าง แปลว่าอะไร', o: ['เครื่องถึง 125 °C แล้ว', 'อากาศถึง 125 °C แต่ตัวเครื่องอาจยังไม่ถึง', 'ramp เร็วเกินไป'], a: 1, w: 'จอตู้แสดงอุณหภูมิอากาศ ตัวเครื่องตามช้ากว่า ต้องดู TC ที่ติดเครื่องว่านิ่งแล้วหรือยัง'}},
    {t: 'thermocouple (TC) วัดตรงไหน',
      say: ['thermocouple หรือ TC คือสายวัดอุณหภูมิที่ทำจากโลหะสองชนิดต่อกันที่ปลาย จุดต่อนี้ให้แรงดันไฟฟ้าเล็ก ๆ ตามอุณหภูมิ ปรากฏการณ์นี้ชื่อ Seebeck',
        'TC วัดได้เฉพาะตรงจุดปลายเท่านั้น ดูจุดสีแดงใต้เทปทนร้อนบนชิป ต้องติดให้แนบกับชิ้นที่เราสนใจ',
        'ปลายสายอีกด้านที่เสียบเข้า logger เรียกว่าจุดต่อเย็น ดูกล่องสีฟ้าที่ขั้วของ logger เครื่องต้องวัดอุณหภูมิตรงนั้นแล้วเอาไปชดเชย ขั้นนี้ชื่อ cold-junction compensation',
        'TC แบบ type K ให้แรงดันราวสามสิบเก้าไมโครโวลต์ต่อองศา ถ้าปลายร้อนกว่าจุดต่อเย็นหนึ่งร้อยองศา แรงดันจะได้ราวสามจุดเก้ามิลลิโวลต์ ดูตัวเลขบนจอ logger',
        'แรงดันเล็กขนาดนี้ทำให้สายต้องดี และทุกจุดที่โลหะต่างชนิดมาต่อกันจะกลายเป็น TC ตัวใหม่ ขั้วต่อจึงต้องเป็นชนิดเดียวกับสาย',
        'ถ้าเสียบ TC type K เข้า logger ที่ตั้งเป็น type T หรือใช้ขั้วต่อทองแดงธรรมดา ค่าจะเพี้ยนไปเงียบ ๆ โดยไม่มีอะไรเตือน ดูตัวเลขบนจอ logger ที่เปลี่ยนเป็นสีแดง',
        'จำไว้ว่า TC บอกอุณหภูมิของจุดที่ปลายแตะอยู่เท่านั้น ให้ติดปลายให้แนบ และตั้งชนิดใน logger ให้ตรงกับสาย'],
      p: 'TC คือโลหะสองชนิดต่อกันที่ปลาย ให้แรงดันตามอุณหภูมิ (Seebeck) **วัดได้เฉพาะจุดปลาย** ปลายอีกด้านคือ **จุดต่อเย็น** ที่ logger ต้องวัดไปชดเชย (cold-junction compensation) type K ให้ราว **39 µV/°C** แรงดันเล็กมาก ขั้วต่อต้องเป็นชนิดเดียวกับสาย',
      photos: [{f: 'switch_asic.jpg', t: 'ชิปสีดำบนบอร์ดสวิตช์ ถ้าอยากรู้อุณหภูมิชิป ต้องติดปลาย TC ให้แนบบนตัวชิปแบบนี้ ไม่ใช่ปล่อยลอยในอากาศ'}],
      kv: [['type K', 'Chromel / Alumel, −270 ถึง 1370 °C, 39.48 µV/°C'], ['type T', 'Copper / Constantan, −200 ถึง 400 °C, 38.74 µV/°C'], ['type J', 'Iron / Constantan, −210 ถึง 1200 °C, 50.37 µV/°C'], ['จุดต่อเย็น', 'logger วัดแล้วชดเชย']],
      mis: ['ต่อ TC type K เข้า logger ที่ตั้งเป็น type T หรือใช้ขั้วต่อทองแดงธรรมดา ค่าเพี้ยน **เงียบ ๆ**', 'อ่านแค่อากาศบนจอตู้ ไม่ได้ติด TC ที่ตัวเครื่อง'],
      q: {q: 'TC type K ปลายร้อนกว่าจุดต่อเย็น 100 °C แรงดันราวเท่าไร', o: ['ราว 39 µV', 'ราว 3.9 mV', 'ราว 39 mV'], a: 1, w: 'type K ให้ราว 39 µV/°C คูณ 100 องศาได้ราว 3,900 µV หรือ 3.9 mV'}},
    {t: 'หยดน้ำ และความปลอดภัยของตู้',
      say: ['อากาศทุกแบบมีความชื้นอยู่ และมีอุณหภูมิหนึ่งที่เรียกว่า dew point ถ้าผิวของอะไรก็ตามเย็นเท่ากับหรือต่ำกว่า dew point น้ำจะเกาะที่ผิวนั้น',
        'ตัวอย่างเช่น ห้องที่ยี่สิบสามองศาและความชื้นห้าสิบเปอร์เซ็นต์มี dew point สิบสององศา ถ้ายกเครื่องที่เย็นห้าองศาออกจากตู้มาในห้องนี้ ดูหยดน้ำสีฟ้าที่เริ่มเกาะบนบอร์ด',
        'ช่วงที่เสี่ยงที่สุดคือตอนอุ่นจากเย็นขึ้นร้อน เพราะตัวเครื่องตามอากาศช้าเสมอ ผิวเครื่องจึงยังเย็นในขณะที่อากาศอุ่นแล้ว ตู้กันปัญหานี้ด้วยการเป่าลมแห้งหรือไนโตรเจนที่เรียกว่า purge ดูจุดสีขาวที่วิ่งในตู้',
        'ถ้าเป็นการทดสอบความชื้น เช่นที่แปดสิบห้าองศาและความชื้นแปดสิบห้าเปอร์เซ็นต์ dew point สูงถึงแปดสิบจุดเก้าองศา จึงต้องให้เครื่องนิ่งที่อุณหภูมิก่อน แล้วค่อยเพิ่มความชื้น',
        'เรื่องความปลอดภัย ตู้ ESPEC รุ่น Criterion กันร้อนเกินไว้สามชั้น คือ alarm ในตัวคุม thermal fuse และ independent limit ที่ผู้ใช้ตั้งเอง ดูค่า LIMIT บนจอตู้',
        'independent limit ต้องตั้งไม่เกินอุณหภูมิที่เครื่องทนได้ และห้ามปิด alarm หรือยก limit ขึ้นเองเพื่อให้ตู้วิ่งต่อ',
        'เครื่องที่เปิดไฟในตู้ต้องต่อไฟผ่านช่องจ่ายไฟสำหรับชิ้นงานที่ตู้ออกแบบไว้ หลังอบแล้วผิวด้านในกับตัวเครื่องยังร้อน ต้องใส่ถุงมือกันร้อน ส่วนขั้นตอนเปิดตู้ให้ถามพี่ที่หน้างาน'],
      p: 'ผิวไหนเย็น **เท่ากับหรือต่ำกว่า dew point** จะมีน้ำเกาะ ช่วงอุ่นจากเย็นขึ้นร้อนเสี่ยงสุด ตู้กันด้วย **purge** ทดสอบความชื้นให้เครื่องนิ่งก่อนเพิ่มความชื้น ตู้ ESPEC Criterion กันร้อนเกินสามชั้น และ **independent limit** ต้องไม่เกินที่เครื่องทนได้',
      photos: [{f: 'switch_inside.jpg', t: 'บอร์ดที่มีชิปและขั้วต่อเต็มแผ่นแบบนี้ ถ้ายกออกมาตอนยังเย็นกว่า dew point ของห้อง น้ำจะเกาะทั่วบอร์ด'}],
      kv: [['23 °C 50 %RH', 'dew point 12 °C'], ['23 °C 10 %RH', 'dew point −10 °C'], ['85 °C 85 %RH', 'dew point 80.9 °C'], ['กันร้อนเกิน', 'alarm ในตัวคุม, thermal fuse, independent limit']],
      mis: ['เปิดประตูตอนเครื่องยังเย็น หรือยกเครื่องเย็นออกมา **น้ำเกาะบอร์ด**', 'ปิด alarm หรือยก independent limit ขึ้นเองให้ตู้วิ่งต่อ'],
      q: {q: 'ห้อง 23 °C 50 %RH (dew point 12 °C) ยกเครื่องที่ผิว 8 °C ออกมา จะเกิดอะไร', o: ['ไม่มีอะไร เพราะห้องอุ่นกว่า', 'มีน้ำเกาะ เพราะผิวต่ำกว่า dew point', 'มีน้ำเกาะเฉพาะถ้าห้องเกิน 85 %RH'], a: 1, w: 'ผิว 8 °C ต่ำกว่า dew point 12 °C ของอากาศในห้อง น้ำจึงเกาะที่ผิวเครื่อง'}}
  ],
  draw(api) {
    I = api.iso(27, 122, 296);
    const {poly, fy, fx, top, text, cbox, P, pts} = I;
    const W = 9, D = 3.4, H = 11;
    let s = '';
    // interior: floor, back wall, left wall
    s += top(0, 0, W, 0, D, 'x18-in') + fy(0, 0, W, 0, H, 'x18-in') + fx(0, 0, D, 0, H, 'x18-in');
    // duct with fan, heater, cooling coil
    s += cbox(6.3, .3, .5, 2.2, 2.7, 10, '#c9cdd2');
    const circ = (cx, cz, r, yF) => Array.from({length: 24}, (_, i) => { const a = i / 24 * Math.PI * 2; return [cx + r * Math.cos(a), yF, cz + r * Math.sin(a)]; });
    s += `<polygon class="x18-fanr" points="${pts(circ(7.35, 7.6, .8, 2.99))}"/>`;
    for (let b = 0; b < 3; b++) s += `<line class="x18-fb" id="x18fb${b}"/>`;
    s += fy(3.0, 6.55, 8.25, 5.0, 5.7, 'x18-heat" id="x18heat');
    s += fy(3.0, 6.55, 8.25, 3.0, 4.1, 'x18-coil" id="x18coil');
    for (let k = 0; k < 7; k++) s += I.line([6.7 + k * .24, 3.0, 3.05], [6.7 + k * .24, 3.0, 4.05], 'x18-fin');
    s += text(7.4, 3.0, 8.75, 'พัดลม', 'x18-in-t') + text(7.4, 3.0, 5.85, 'ฮีตเตอร์', 'x18-in-t', -2) + text(7.4, 3.0, 2.4, 'คอยล์เย็น', 'x18-in-t');
    // shelves and three units (1U switches with QSFP cages)
    UZ.forEach((z, u) => {
      s += I.path([[.3, .3, z - .1], [6.1, .3, z - .1], [6.1, 3.1, z - .1], [.3, 3.1, z - .1], [.3, .3, z - .1]], 'x18-shelf');
      let g = cbox(.7, .5, z, 3.3, 2.3, .85, '#2c3035');
      for (let p = 0; p < 5; p++) g += fy(2.8, 1.0 + p * .56, 1.42 + p * .56, z + .18, z + .6, 'x18-port');
      const [lx, ly] = P(.85, 2.8, z + .42); g += `<circle class="x18-led" r="2.3" cx="${f1(lx)}" cy="${f1(ly)}"/>`;
      g += `<polygon class="x18-glow" id="x18g${u}" points="${pts([[.7, .5, z + .85], [4.0, .5, z + .85], [4.0, 2.8, z + .85], [.7, 2.8, z + .85]])}"/>`;
      g += top(z + .86, 1.6, 2.3, 1.2, 1.9, 'x18-tape');
      const [bx, by] = P(1.95, 1.55, z + .87); g += `<circle class="x18-bd" r="3.4" cx="${f1(bx)}" cy="${f1(by)}"/>`;
      s += g;
      s += I.path([[1.95, 1.55, z + .87], [.3, 1.55, z + .87], [.3, 3.25, z + .87], [.3, 3.25, .7]], 'x18-tcw');
      s += text(4.5, 2.9, z + .2, `U${u + 1}`, 'x18-in-t');
    });
    // packed filler units next to U2 (hidden until "วางชิดกัน")
    s += `<g id="x18fill" style="opacity:0;transition:opacity .4s">${cbox(4.25, .4, 5.0, 1.0, 2.5, 2.4, '#4a5058')}${cbox(.7, .5, 5.9, 3.3, 2.3, .8, '#3a4047')}</g>`;
    // air and purge dots
    for (let i = 0; i < 18; i++) s += `<circle class="x18-air n" r="4"/>`;
    for (let i = 0; i < 6; i++) s += `<circle class="x18-n2" r="4" style="opacity:0"/>`;
    // condensation on the bottom unit (lab)
    s += `<g id="x18dr" style="opacity:0">${[[1.2, 2.8, 2.3], [2.0, 2.8, 2.6], [2.8, 2.8, 2.2], [3.6, 2.8, 2.5], [1.8, 2.8, 5.3], [3.4, 2.8, 5.4], [2.6, 2.8, 8.3]].map(p => { const [x, y] = P(...p); return `<circle class="x18-drop" r="3.4" cx="${f1(x)}" cy="${f1(y)}"/>`; }).join('')}</g>`;
    // front frame around the glass door, right side, top
    const fr = (x0, x1, z0, z1) => fy(D, x0, x1, z0, z1, 'x18-wall');
    s += fr(0, W, 0, 1.0) + fr(0, W, 10.4, H) + fr(0, .35, 1.0, 10.4) + fr(8.65, W, 1.0, 10.4);
    s += fy(D, .35, 8.65, 1.0, 10.4, 'x18-glass');
    s += fx(W, 0, D, 0, H, 'x18-wall') + top(H, 0, W, 0, D, 'x18-wall');
    // controller touch screen and specimen power terminal on the right side
    s += fx(W, .5, 2.8, 8.0, 10.2, 'x18-port') + fx(W, .8, 1.5, 1.8, 2.6, 'x18-port');
    s += text(W, 1.6, 7.6, 'ตัวคุม', 'sb', 12);
    s += text(W + .2, 1.15, 1.5, 'ไฟชิ้นงาน', 'sb', 16);
    // TC cable port and the logger on the floor in front
    const [px, py] = P(.3, D, .7); s += `<circle cx="${f1(px)}" cy="${f1(py)}" r="5" style="fill:#3a3f45;stroke:#111"/>`;
    s += cbox(3.2, 4.6, 0, 2.6, 1.6, 1.3, '#e8e4dc') + fy(6.2, 3.5, 5.5, .45, 1.1, 'x18-port');
    s += `<polyline class="x18-tcw" points="${f1(px)},${f1(py)} ${f1(px - 10)},${f1(py + 40)} ${P(3.4, 6.2, .3).map(f1).join(',')}"/>`;
    s += text(4.5, 6.2, 0, 'logger', 'nm', 18);
    s += text(4.5, 0, H + .2, 'ตู้อุณหภูมิ (ภาพจำลอง)', 'nm', -14);
    // highlight frames
    const hp = (id, p) => `<polygon class="x18-hl" id="x18h-${id}" points="${p}"/>`;
    s += hp('cab', pts([[0, D, 0], [W, D, 0], [W, D, H], [0, D, H]]));
    s += hp('units', pts([[.6, D, 1.8], [4.2, D, 1.8], [4.2, D, 9.1], [.6, D, 9.1]]));
    s += hp('u2', pts([[.6, D, 4.8], [5.4, D, 4.8], [5.4, D, 7.6], [.6, D, 7.6]]));
    s += hp('pwr', pts([[W, .6, 1.6], [W, 1.7, 1.6], [W, 1.7, 2.8], [W, .6, 2.8]]));
    // flat panels: chamber screen and logger
    const pan = (x, y, w, h, title, rows, id) => `<g class="x18-pan"><rect class="b" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text x="${x + 10}" y="${y + 18}">${title}</text>${rows}</g>${hp(id, `${x - 4},${y - 4} ${x + w + 4},${y - 4} ${x + w + 4},${y + h + 4} ${x - 4},${y + h + 4}`)}`;
    s += pan(388, 22, 196, 128, 'จอตู้ (อากาศ)', `<text class="k" x="398" y="56">SP</text><text class="v" id="x18sp" x="574" y="57" text-anchor="end"></text><text class="k" x="398" y="86">AIR</text><text class="v" id="x18ai" x="574" y="87" text-anchor="end"></text><text class="k" x="398" y="116">LIMIT</text><text class="v t" id="x18lm" x="574" y="117" text-anchor="end"></text><text x="398" y="141" id="x18ph" style="fill:#9fe3b5"></text>`, 'scr');
    s += hp('lim', '392,98 580,98 580,124 392,124');
    s += pan(388, 166, 196, 136, 'logger: TC ติดเครื่อง', [0, 1, 2].map(u => `<text class="k" x="398" y="${200 + u * 32}">TC${u + 1} (U${u + 1})</text><text class="v t" id="x18r${u}" x="574" y="${201 + u * 32}" text-anchor="end"></text>`).join(''), 'lgr');
    s += `<line x1="${f1(P(W, 1.6, 9)[0])}" y1="${f1(P(W, 1.6, 9)[1])}" x2="386" y2="70" style="stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4"/>`;
    s += `<line x1="${f1(P(5.8, 5.4, 1.3)[0])}" y1="${f1(P(5.8, 5.4, 1.3)[1])}" x2="386" y2="250" style="stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4"/>`;
    // chart view
    let c = `<g id="x18vchart" class="x18-view">`;
    c += `<g id="x18band" style="opacity:0"><rect y="${AX.y0}" height="${AX.y1 - AX.y0}"/><line/><line/><text></text></g>`;
    c += `<polyline class="x18-ax" points="${AX.x0},${AX.y0 - 8} ${AX.x0},${AX.y1} ${AX.x1 + 6},${AX.y1}"/><g id="x18tk"></g>`;
    c += `<text class="x18-lg" x="${AX.x0 - 8}" y="${AX.y0 - 18}">°C</text><text class="x18-lg" x="${AX.x1}" y="${AX.y1 + 19}" text-anchor="end" dy="16">นาที</text>`;
    c += `<line x1="${AX.x0}" x2="${AX.x1}" y1="${f1(ty(25))}" y2="${f1(ty(25))}" style="stroke:var(--line);stroke-dasharray:3 4"/>`;
    c += `<polyline id="x18air"/>` + [0, 1, 2].map(u => `<polyline class="x18-pl" id="x18p${u}"/>`).join('');
    c += `<g id="x18dw" style="opacity:0"><rect/><text>dwell / soak</text></g><g id="x18cy" style="opacity:0"><line/><text></text></g>`;
    c += `<g id="x18cur"><line y1="${AX.y0}" y2="${AX.y1}"/></g><circle id="x18cA" r="6"/><circle id="x18cP" r="6" style="opacity:0"/>`;
    c += `<text class="x18-lg" x="${AX.x1}" y="${AX.y0 - 18}" text-anchor="end"><tspan style="fill:var(--blue);font-weight:600">── อากาศ</tspan>  <tspan style="fill:var(--r);font-weight:600">- - TC ที่เครื่อง</tspan></text>`;
    c += hp('chart', `${AX.x0 - 40},${AX.y0 - 30} ${AX.x1 + 14},${AX.y0 - 30} ${AX.x1 + 14},${AX.y1 + 44} ${AX.x0 - 40},${AX.y1 + 44}`) + `</g>`;
    s += c;
    // thermocouple inset
    let t = `<g id="x18vtc" class="x18-view" style="opacity:0">`;
    t += `<rect class="x18-pcb" x="604" y="72" width="250" height="190" rx="6"/>`;
    for (let i = 0; i < 9; i++) t += `<rect class="x18-pad" x="${616 + i * 26}" y="242" width="12" height="10"/>`;
    t += `<rect class="x18-chip" x="650" y="112" width="130" height="110" rx="4"/><circle cx="662" cy="124" r="3.5" style="fill:#d9d9d9"/><text class="x18-ct" x="715" y="210" text-anchor="middle">ASIC</text>`;
    t += `<rect class="x18-tape" x="684" y="138" width="64" height="38" rx="2"/><text class="x18-it" x="716" y="104" text-anchor="middle" style="fill:#fff6cc">เทปทนร้อน</text>`;
    t += `<path id="x18w1" class="x18-wr" d="M716,157 C770,120 820,138 880,150"/><path class="x18-wb" d="M718,160 C772,138 822,160 880,166"/>`;
    t += `<circle id="x18bead" class="x18-bd" cx="716" cy="157" r="5"/>`;
    for (let i = 0; i < 6; i++) t += `<circle class="x18-uv" r="3.6"/>`;
    t += `<rect class="x18-box" x="878" y="140" width="28" height="36" rx="3"/><text class="x18-it s" x="892" y="196" text-anchor="middle">ขั้วต่อ</text>`;
    t += `<path class="x18-wr" d="M906,150 L922,150"/><path class="x18-wb" d="M906,166 L922,166"/>`;
    t += `<rect class="x18-box" x="922" y="84" width="106" height="150" rx="6"/><text class="x18-it" x="975" y="104" text-anchor="middle">logger</text>`;
    t += `<rect class="x18-lcdb" x="928" y="112" width="94" height="40" rx="3"/><text id="x18lcd" x="1016" y="138" text-anchor="end"></text>`;
    t += `<rect class="x18-cjb" x="928" y="164" width="94" height="58" rx="3"/><text class="x18-it b" x="975" y="184" text-anchor="middle">จุดต่อเย็น</text><text class="x18-it b" id="x18cjt" x="975" y="206" text-anchor="middle"></text>`;
    t += `<text class="x18-it" id="x18wt" x="812" y="108" text-anchor="middle" style="fill:#fff6cc"></text>`;
    t += `<text class="x18-it s" x="1026" y="68" text-anchor="end">TC วัดได้เฉพาะจุดปลาย (ภาพร่าง)</text>`;
    t += `<text class="x18-it r" id="x18tip" x="604" y="292"></text><text class="x18-it" id="x18uvt" x="800" y="292" text-anchor="middle"></text><text class="x18-it s" id="x18st" x="1026" y="292" text-anchor="end"></text>`;
    t += hp('tcv', '598,62 1032,62 1032,300 598,300') + hp('bead', '680,134 752,134 752,180 680,180') + hp('cj', '924,160 1026,160 1026,226 924,226') + hp('lcd', '924,108 1026,108 1026,156 924,156') + hp('conn', '872,134 912,134 912,182 872,182');
    t += `</g>`;
    s += t;
    // dew inset
    let d = `<g id="x18vdew" class="x18-view" style="opacity:0">`;
    d += `<rect class="x18-cold" x="604" y="70" width="128" height="150" rx="8"/><text class="x18-it b" x="668" y="92" text-anchor="middle">ตู้เย็น 5 °C</text>`;
    d += `<rect x="622" y="132" width="92" height="34" rx="3" style="fill:#2c3035"/>`;
    d += `<path d="M740,150 L780,150" style="stroke:var(--ink);stroke-width:2"/><path d="M772,144 L782,150 L772,156" style="fill:none;stroke:var(--ink);stroke-width:2"/><text class="x18-it s" x="760" y="140" text-anchor="middle">เปิดตู้</text>`;
    d += `<rect class="x18-roomb" x="790" y="56" width="236" height="200" rx="8"/><text class="x18-it" id="x18room" x="804" y="78"></text><text class="x18-it r" id="x18dpt" x="804" y="98"></text>`;
    d += `<g id="x18brd"><rect class="x18-pcb" x="804" y="128" width="128" height="70" rx="4"/><rect class="x18-chip" x="842" y="142" width="52" height="42" rx="2"/>`;
    for (let i = 0; i < 12; i++) d += `<circle class="x18-drop" cx="${812 + (i * 37) % 114}" cy="${134 + (i * 23) % 58}" r="2" style="opacity:0"/>`;
    d += `</g><text class="x18-it s" id="x18sft" x="804" y="222"></text>`;
    d += `<rect class="x18-thb" x="992" y="64" width="20" height="178" rx="10"/><line id="x18dl" x1="986" x2="1018"/><text class="x18-it r" id="x18dlt" x="984" text-anchor="end"></text><circle id="x18sf" cx="1002" r="7"/>`;
    d += `<text id="x18dn" class="x18-it" x="604" y="290"></text>`;
    d += hp('dewv', '598,50 1032,50 1032,300 598,300') + hp('brd', '800,124 936,124 936,202 800,202');
    d += `</g>`;
    s += d;
    // flat chamber log terminal
    s += `<g class="x18-term"><rect class="b" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${(TM.n + 1) * TM.lh + 34}" rx="6"/><rect class="h" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="6"/><text class="t" x="${TM.x + 12}" y="${TM.y + 16}">chamber log ของสถานี (ค่าตัวอย่าง หน่วย °C)</text><text class="x18-tl p" id="x18th" x="${TM.x + 12}" y="${TM.y + 42}"></text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x18-tl" id="x18t${i}" x="${TM.x + 12}" y="${TM.y + 42 + (i + 1) * TM.lh}"></text>`;
    s += `</g>`;
    return s;
  },
  init(api) { simulate(); },
  before(api, k) {
    reset(api);
    if (k >= 1) prodVis(api, true);
    if (k === 2) { setView(api, 'tc'); tc = {wire: 'K', set: 'K', cjc: true, tip: 125}; tcInset(api); }
    if (k === 3) { setView(api, 'dew'); dew = {row: 0, surf: 20}; dewInset(api); }
    api.cardB(['ล็อกของตู้', 'TC ตอนจบค้าง', 'ค่าที่ logger อ่าน', 'น้ำเกาะและความปลอดภัย'][k], 'ตัวอย่าง', api.logTable([['หัวข้อ', 'คิดอย่างไร', 'ผล'], ['กรณี', 'ค่า', 'ผล'], ['กรณี', 'ค่า', 'ผล'], ['กรณี', 'ค่า', 'ผล']][k], 'กด PLAY แล้วดูทีละขั้น'));
    frame(api, 0);
  },
  step(api, k) {
    if (k === 0) cardProfile(api);
    if (k === 1) cardLag(api);
    if (k === 2) cardTC(api);
    if (k === 3) cardDew(api);
  },
  async play(api, k) {
    await motion(api);
    hl(api); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); hl(api, 'chart'); api.pan(820); api.chip(AX.x0 + 10, AX.y0 - 44, 'ตั้งเย็นสุด ร้อนสุด ramp และ soak'); }
      if (i === 1) { hl(api, 'lim'); api.pan(460); api.chip(360, 312, `independent limit ไม่เกินที่เครื่องทน (${RATED} °C ตัวอย่าง)`, 'may'); }
      if (i === 2) { hl(api, 'units', 'lgr'); api.pan(180); vtOn = true; api.chip(360, 312, 'ดูเส้นแดง TC ว่าถึงก่อนหมดช่วงค้างไหม'); }
      if (i === 3) { hl(api, 'cab'); api.q('#x18dr').style.opacity = 1; fire(api.sleep(2500).then(() => { api.q('#x18dr').style.opacity = 0; })); chipAt(api, [4.5, 3.4, 11.4], 'เปิดตอนเครื่องยังเย็น: น้ำเกาะ', 'bad', -120, -6); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) { try { f(api); } catch (e) { console.error(e); } }
  },
  lab: {
    name: 'ตั้งตู้แล้วรัน', run: 'เริ่มรัน',
    photos: [{f: 'switch_inside.jpg', t: 'เครื่องที่ใส่ตู้มีเนื้อข้างในหนาแบบนี้ เส้น TC จึงตามอากาศช้า ต้องตั้ง soak ให้นานพอ'}],
    say: ['ในห้องทดลองนี้ ให้ตั้ง profile เอง เลือกค่าเย็นสุด ร้อนสุด ramp และเวลาค้าง แล้วดูว่าหนึ่งรอบใช้กี่นาทีและวันหนึ่งได้กี่รอบ',
      'ตั้ง independent limit ให้ไม่ต่ำกว่าค่าร้อนสุดของ profile และไม่เกินอุณหภูมิที่เครื่องทนได้ ซึ่งในห้องทดลองนี้คือแปดสิบห้าองศา เป็นค่าตัวอย่าง',
      'กดเริ่มรัน แล้วดูเส้นแดงของ TC ว่าตามเส้นอากาศทันก่อนหมดช่วงค้างหรือไม่ ลองตั้ง soak สั้น ๆ หรือวางเครื่องชิดกันแล้วดูผล',
      'ตอนจบ ลองเลือกเปิดประตูทันทีที่ตู้ยังเย็นอยู่ แล้วดูว่าน้ำเกาะเครื่องหรือไม่ เทียบกับการรอให้ตู้กลับยี่สิบห้าองศาก่อน'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
