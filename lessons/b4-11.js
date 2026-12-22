/* เครื่องมือทดสอบสวิตช์ · หน้า 11 โหลดกระชาก และ OCP OVP
   Facts: TestBench/handbook/summary5/p11_psu_dyn.py (B&K 8600 manual, Intel ATX PSU design guide, Chroma 63600, Keysight N3300A as cited there).
   Real computation: 40 % step of the rated current, ramp time = ΔI ÷ slew, 10–90 % time, frequency = 1 ÷ (AWID + BWID) and duty,
   Intel limits (window 11.20–12.60 V, 50 Hz–10 kHz, 2.5 / 5.0 A/µs), OCP staircase (steps × dwell, resolution),
   hold-up ≥ 12 ms at 100 % and PWR_OK lead ≥ 1 ms. Dip/overshoot sizes, OCP trip point and hold-up times are samples (ตัวอย่าง). */
{
const E = TDX.api.esc;
let CT = 0, LIVE = false;
const RATED = 45.8, VLO = 11.20, VHI = 12.60;
/* ---------- state ---------- */
const T = {alev: 45.8, blev: 27.48, slew: 2.5, awid: 500, bwid: 500, mode: 'CONT', cable: 'short', psu: 'good'};
const O = {step: 1, dwell: 1, trip: 54, i: RATED, tripped: false};
const Hd = {load: 100, hold: 14, lead: 1.5, acOff: false, t: 0};
const S = {view: 'tran', i: 27.48, v: 12, ac: true, out: true};
const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2);
const stepA = (t = T) => Math.abs(t.alev - t.blev);
const rampUs = (t = T) => stepA(t) / t.slew;
const freq = (t = T) => 1e6 / (t.awid + t.bwid);
const duty = (t = T) => t.awid / (t.awid + t.bwid) * 100;
// sample response of the PSU output to the step (ตัวอย่าง): bigger step / faster slew → deeper dip; long loose cable adds its own dip
function resp(t = T) {
  const base = .013 * stepA(t) * Math.pow(t.slew / 2.5, .25) * (t.psu === 'bad' ? 3.5 : 1), cab = t.cable === 'long' ? .035 * stepA(t) : 0;
  const dip = base + cab, over = .9 * dip;
  return {dip, over, vmin: 12 - dip, vmax: 12 + over, ok: 12 - dip >= VLO && 12 + over <= VHI};
}
const ocpSteps = (o = O) => Math.ceil((o.trip - RATED) / o.step - 1e-9);
const ocpFound = (o = O) => RATED + ocpSteps(o) * o.step;

/* ---------- scene ---------- */
let I, FP, SP;
const K = 44, X0 = 3, FY = 1.0, W = 6.5, H = 3.4, D0 = -2.4;
const LOOPS = {};
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 26) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
const hl = (api, id) => api.qa('.x411-hl').forEach(e => e.classList.toggle('on', !!id && (Array.isArray(id) ? id.includes(e.id) : e.id === id)));
const talking = () => !!document.querySelector('#teach li.now');
const hideDots = api => api.qa('.x411-dot').forEach(d => d.style.opacity = 0);
const U0 = .25, U1 = 3.95, VY = v => 1.95 - (v - 12) * .5;          // CH1 volts → screen-local y (window 12.60 → 1.65, 11.20 → 2.35)
const IY = i => 1.15 - i / 50 * .7;                                  // CH2 amps → screen-local y

let PH = 0;
function traces(api) {
  const n = 160, pI = [], pV = [], pA = [], pK = [];
  for (let k = 0; k <= n; k++) {
    const x = U0 + (U1 - U0) * k / n, fr = k / n;
    let i = 0, v = 12, ac = null, ok = null;
    if (S.view === 'tran') {
      const per = .34, ph = ((fr + PH * .02) % per) / per, r = resp(), rise = Math.min(.08, rampUs() / 60);
      if (T.mode === 'CONT') {
        const inA = ph < .5;
        i = inA ? (ph < rise ? T.blev + (T.alev - T.blev) * ph / rise : T.alev) : (ph - .5 < rise ? T.alev - (T.alev - T.blev) * (ph - .5) / rise : T.blev);
        const tt = inA ? ph : ph - .5, ring = Math.exp(-tt * 18) * Math.cos(tt * 70);
        v = 12 + (inA ? -r.dip * ring : r.over * ring);
      } else {                                                      // PULSE / TOGGLE: one event per trigger, shown as an isolated edge
        const trig = T.mode === 'PULSE' ? (ph > .2 && ph < .42) : ph > .2;
        i = trig ? T.alev : T.blev; const tt = ph > .2 ? ph - .2 : 9, ring = Math.exp(-tt * 18) * Math.cos(tt * 70);
        v = 12 - r.dip * (ph > .2 ? ring : 0) + (T.mode === 'PULSE' && ph > .42 ? r.over * Math.exp(-(ph - .42) * 18) * Math.cos((ph - .42) * 70) : 0);
      }
      v += (Math.random() - .5) * .02;
    } else if (S.view === 'ocp') {
      i = S.i; v = O.tripped ? 0 : 12 + (Math.random() - .5) * .02;
      const st = Math.floor(fr * 8); i = O.tripped ? (fr < .75 ? RATED + st * 1.1 : 0) : Math.min(S.i, RATED + st * 1.1);
      if (O.tripped && fr >= .75) v = 0; else if (O.tripped) v = 12;
    } else {                                                         // hold-up: AC sine, 12 V rail, PWR_OK
      const tOff = .3, ms = (fr - tOff) * 40;                        // 40 ms across the screen after AC drops
      ac = fr < tOff || !Hd.acOff ? Math.sin(fr * 60 + PH) * .22 : 0;
      v = !Hd.acOff || ms < Hd.hold ? 12 : Math.max(0, 12 - (ms - Hd.hold) * 1.4);
      ok = !Hd.acOff || ms < Hd.hold - Hd.lead ? 1 : 0;
      i = Hd.load / 100 * RATED;
    }
    pI.push(`${x.toFixed(2)},${IY(i).toFixed(3)}`); pV.push(`${x.toFixed(2)},${Math.min(2.6, VY(v)).toFixed(3)}`);
    if (ac != null) { pA.push(`${x.toFixed(2)},${(.62 + ac).toFixed(3)}`); pK.push(`${x.toFixed(2)},${(ok ? 1.12 : 1.32).toFixed(3)}`); }
  }
  api.q('#x411-ti').setAttribute('points', S.view === 'hold' ? '' : pI.join(' '));
  api.q('#x411-tv').setAttribute('points', pV.join(' '));
  api.q('#x411-ta').setAttribute('points', pA.join(' '));
  api.q('#x411-tk').setAttribute('points', pK.join(' '));
}
function panel(api) {
  const r = resp();
  const dead = !S.out || (S.view === 'hold' && Hd.acOff);
  api.q('#x411-lv').textContent = (dead ? '0.00' : f2(S.v)) + ' V';
  api.q('#x411-li').textContent = f2(dead ? 0 : S.i) + ' A';
  api.q('#x411-lm').textContent = S.view === 'tran' ? `TRAN ${T.mode}` : S.view === 'ocp' ? `OCP STEP ${f1(O.step)}A` : 'CC';
  api.q('#x411-c2').textContent = S.view === 'hold' ? 'AC IN  PWR_OK' : 'CH2 I 10A/div';
  api.q('#x411-meas').textContent = S.view === 'tran' ? `${f2(r.vmin)}–${f2(r.vmax)} V` : S.view === 'ocp' ? (O.tripped ? `TRIP ${f1(ocpFound())} A` : `I ${f1(S.i)} A`) : `hold ${f1(Hd.hold)} ms`;
  api.q('#x411-meas').classList.toggle('bad', S.view === 'tran' ? !r.ok : S.view === 'hold' ? Hd.hold < 12 : false);
  api.q('#x411-aclamp').classList.toggle('on', S.ac);
  api.q('#x411-lever').setAttribute('transform', S.ac ? '' : 'rotate(180 .9 .62)');
  api.q('#x411-psuled').style.fill = S.out && S.ac ? '#3ddc84' : O.tripped ? '#f0a020' : '#555';
  api.q('#x411-cab').style.opacity = T.cable === 'long' ? 1 : 0;
  api.qa('.x411-wire').forEach(w => w.style.strokeDasharray = T.cable === 'long' ? '1 0' : '');
}
function lap(api, glow) {
  const ds = api.qa('.x411-dot'), fan = api.q('#x411-fan'), on = S.out && (S.view !== 'hold' || !Hd.acOff);
  const ms = 900;
  ds.forEach(d => d.style.opacity = on ? 1 : 0);
  return api.tween(ms, (e, k) => {
    if (on) ds.forEach((d, j) => api.at(d, ptAt(LOOPS.loop, (k + j / ds.length) % 1)));
    PH += 1; traces(api);
    fan.setAttribute('transform', `translate(1.7 1.7) rotate(${(PH * 9 % 360).toFixed(1)})`);
    glow?.(e, k);
  });
}
const KT = {};
async function turn(api, obj, key, to, ms = 900, after) { const from = obj[key], id = KT[key] = (KT[key] || 0) + 1; await api.tween(ms, e => { if (KT[key] === id) { obj[key] = from + (to - from) * e; panel(api); after?.(); } }); if (KT[key] === id) { obj[key] = to; panel(api); after?.(); } }

/* ---------- card B ---------- */
function B0(api) {
  const r = resp();
  api.cardB('จอสโคปตอนนี้', 'ราง 12 V และกระแสโหลด', `<div class="x411-ro"><div>ขั้นกระชาก</div><div>${f2(T.blev)} → ${f2(T.alev)} A = ${f2(stepA())} A (${(stepA() / RATED * 100).toFixed(0)}% ของ ${RATED} A)</div>
    <div>เวลาขึ้น</div><div>${f2(stepA())} ÷ ${f1(T.slew)} = <b>${f1(rampUs())} µs</b></div><div>ยอดจุ่ม / ยอดพุ่ง</div><div>${f2(r.vmin)} V / ${f2(r.vmax)} V (ตัวอย่าง)</div>
    <div>กรอบ 11.20–12.60 V</div><div>${r.ok ? api.res('อยู่ในกรอบ', 'ok') : api.res('หลุดกรอบ', 'bad')}</div></div>`);
}
function B2(api) {
  api.cardB('บันทึกการไล่ OCP', 'จุดตัดเป็นตัวอย่าง', api.logTable(['ขั้น', 'กระแส', 'V ขาออก'], 'ยังไม่เริ่มไล่'));
}
function B3(api) {
  const ok = Hd.hold >= 12, lead = Hd.lead >= 1;
  api.cardB('ผล hold-up ตอนนี้', 'ค่าเป็นตัวอย่าง', `<div class="x411-ro"><div>โหลด</div><div>${Hd.load}%</div><div>ราง 12 V อยู่ในกรอบหลัง AC ดับ</div><div><b>${f1(Hd.hold)} ms</b> ${Hd.load === 100 ? (ok ? api.res('ไม่น้อยกว่า 12 ms', 'ok') : api.res('น้อยกว่า 12 ms', 'bad')) : (Hd.hold >= 17 ? api.res('ถึง 17 ms ที่แนะนำ', 'ok') : api.res('ต่ำกว่า 17 ms ที่แนะนำ', 'may'))}</div>
    <div>PWR_OK ลงก่อน</div><div><b>${f1(Hd.lead)} ms</b> ${lead ? api.res('อย่างน้อย 1 ms', 'ok') : api.res('น้อยกว่า 1 ms', 'bad')}</div></div>`);
}

/* ---------- card A per step ---------- */
const sl = (id, lab, min, max, step, val, show) => `<label class="x411-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
function card0(api) {
  const pct = stepA() / RATED * 100, r = resp();
  api.cardA('ขั้นกระชาก 40% ของพิกัด', `PSU พิกัด ${RATED} A`, `${sl('x411-pc', 'ขั้น', 10, 60, 1, Math.round(pct), pct.toFixed(0) + '%')}${sl('x411-sw', 'slew', .5, 5, .1, T.slew, f1(T.slew) + ' A/µs')}
    <div class="x411-ro"><div>ระดับ A</div><div>${f2(T.alev)} A</div><div>ระดับ B</div><div>${f2(T.alev)} − ${f2(stepA())} = <b>${f2(T.blev)} A</b></div><div>เวลาขึ้น</div><div>${f2(stepA())} ÷ ${f1(T.slew)} = <b>${f1(rampUs())} µs</b></div>
    <div>แรงดัน (ตัวอย่าง)</div><div>${f2(r.vmin)} ถึง ${f2(r.vmax)} V ${r.ok ? api.res('ในกรอบ', 'ok') : api.res('หลุดกรอบ', 'bad')}</div></div>
    <p class="defnote">Intel ใช้ขั้น <b>40%</b> ที่ slew 2.5 A/µs สำหรับ PSU ทั่วไป ${Math.round(pct) === 40 && Math.abs(T.slew - 2.5) < .05 ? 'ตอนนี้ตั้งตรงตามนั้นแล้ว' : 'ลองตั้งกลับเป็น 40% และ 2.5 A/µs'} ขั้นยิ่งใหญ่หรือชันยิ่งมาก ยอดจุ่มก็ยิ่งลึก</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x411-pc') T.blev = +(RATED * (1 - e.target.value / 100)).toFixed(2); else if (id === 'x411-sw') T.slew = +e.target.value; else return;
    panel(api); B0(api); card0(api); document.getElementById(id)?.focus();
  };
}
function card1(api) {
  const f = freq(), ok = f >= 50 && f <= 1e4, t1090 = .8 * stepA() / T.slew;
  const cmd = ['FUNC CURR', 'TRIG:SOUR BUS', `CURR:SLEW:POS ${T.slew}`, `CURR:SLEW:NEG ${T.slew}`, `CURR:TRAN:MODE ${T.mode}`, `CURR:TRAN:ALEV ${T.alev}`, `CURR:TRAN:BLEV ${T.blev}`, `CURR:TRAN:AWID ${T.awid} uS`, `CURR:TRAN:BWID ${T.bwid} uS`, 'TRAN 1', 'INP 1', '*TRG'];
  api.cardA('สร้างคำสั่งโหลดกระชาก (คู่มือ B&K 8600)', 'ค่าเป็นตัวอย่าง', `<div class="defs" style="padding-bottom:0">${btns([['CONT', 'Continuous'], ['PULSE', 'Pulse'], ['TOGG', 'Toggle']], T.mode, 'md')}</div>
    ${sl('x411-aw', 'AWID', 50, 10000, 50, T.awid, T.awid + ' µs')}${sl('x411-bw', 'BWID', 50, 10000, 50, T.bwid, T.bwid + ' µs')}
    <div class="x411-ro"><div>ความถี่</div><div>1 ÷ (${T.awid} + ${T.bwid}) µs = <b>${f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(0) + ' Hz'}</b> ${ok ? api.res('อยู่ใน 50 Hz–10 kHz', 'ok') : api.res('นอกช่วง Intel', 'bad')}</div><div>duty</div><div>${duty().toFixed(0)}%</div>
    <div>เวลา 10% ถึง 90%</div><div>0.8 × ${f2(stepA())} ÷ ${f1(T.slew)} = ${f1(t1090)} µs</div></div>
    <pre class="x411-pre">${cmd.map(E).join('\n')}</pre>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x411-aw') T.awid = +e.target.value; else if (id === 'x411-bw') T.bwid = +e.target.value; else return; panel(api); card1(api); document.getElementById(id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-md]'); if (!b) return; T.mode = b.dataset.md === 'TOGG' ? 'TOGG' : b.dataset.md; panel(api); card1(api); };
}
function card2(api) {
  const n = ocpSteps(), found = ocpFound(), tsec = n * O.dwell;
  const Wc = 300, Hc = 120, X = t => 34 + t / Math.max(tsec + O.dwell, 1) * (Wc - 44), Y = i => Hc - 20 - (i - 40) / 20 * (Hc - 34);
  let pts = `${X(0)},${Y(RATED)}`;
  for (let k = 1; k <= n; k++) pts += ` ${X(k * O.dwell)},${Y(RATED + (k - 1) * O.step)} ${X(k * O.dwell)},${Y(RATED + k * O.step)}`;
  pts += ` ${X((n + .4) * O.dwell)},${Y(found)}`;
  api.cardA('ไล่หาจุด OCP', 'จุดตัดจริงของ DUT นี้ไม่รู้ล่วงหน้า', `<svg class="x411-ch" viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="กระแสโหลดไต่ขึ้นเป็นขั้นจน PSU ตัด"><line class="ax" x1="34" y1="${Hc - 20}" x2="${Wc - 6}" y2="${Hc - 20}"/><line class="ax" x1="34" y1="${Hc - 20}" x2="34" y2="6"/>
      <line class="g" x1="34" y1="${Y(RATED)}" x2="${Wc - 6}" y2="${Y(RATED)}"/><text x="38" y="${Y(RATED) + 13}">พิกัด 100%</text><polyline class="tr" points="${pts}"/><circle class="trip" cx="${X((n + .4) * O.dwell)}" cy="${Y(found)}" r="5"/><text x="${Wc - 8}" y="${Hc - 6}" text-anchor="end">เวลา</text><text x="30" y="14" text-anchor="end">A</text></svg>
    ${sl('x411-st', 'ขั้นละ', .2, 4, .1, O.step, f1(O.step) + ' A')}${sl('x411-dw', 'dwell', .2, 5, .1, O.dwell, f1(O.dwell) + ' s')}
    <div class="x411-ro"><div>จำนวนขั้น</div><div>${n} ขั้น ใช้เวลา ${n} × ${f1(O.dwell)} = <b>${f1(tsec)} s</b></div><div>จุดตัดที่จับได้</div><div><b>${f1(found)} A</b> (${(found / RATED * 100).toFixed(0)}% ของพิกัด) ละเอียดได้แค่ขั้นละ ${f1(O.step)} A</div></div>
    <p class="defnote">ขั้นใหญ่ไล่เสร็จเร็วแต่จุดตัดหยาบ ขั้นเล็กได้ค่าละเอียดแต่สายและขั้วต่อต้องทนกระแสสูงนานขึ้น และต้อง<b>ไม่ละลายก่อนถึงจุดตัด</b></p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x411-st') O.step = +e.target.value; else if (id === 'x411-dw') O.dwell = +e.target.value; else return; panel(api); card2(api); document.getElementById(id)?.focus(); };
}
function card3(api) {
  const rows = [['OCP', 'กระแสเกิน PSU ตัด', 'แนะนำให้ตัดแล้วค้าง'], ['OVP', 'แรงดันเกิน ตัดแล้วค้าง', '12 V ตัดที่ 13.4–15.6 V'], ['SCP', 'ลัดวงจร ตัดแล้วค้าง ไม่เสียหาย', 'ลัดคือต่ำกว่า 0.1 Ω']];
  api.cardA('การป้องกัน และ hold-up', 'ค่า hold-up ที่วัดได้เป็นตัวอย่าง', `<div class="mes" style="padding-top:6px"><table><thead><tr><th>ป้องกัน</th><th>ทำอะไร</th><th>Intel ATX guide</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>
    <div class="defs" style="padding:4px 16px 0">${btns([[100, 'โหลด 100%'], [80, 'โหลด 80%']], Hd.load, 'ld')}</div>
    ${sl('x411-ho', 'hold-up', 4, 25, .5, Hd.hold, f1(Hd.hold) + ' ms')}${sl('x411-le', 'PWR_OK', 0, 3, .1, Hd.lead, f1(Hd.lead) + ' ms')}
    <p class="defnote">${Hd.load === 100 ? `ที่โหลด 100% ต้องอยู่ในกรอบอย่างน้อย 12 ms ตอนนี้ ${f1(Hd.hold)} ms ${Hd.hold >= 12 ? '<b>ผ่าน</b>' : '<b class="x411-bad">ไม่ผ่าน</b>'}` : `ที่โหลด 80% Intel แนะนำ 17 ms ตอนนี้ ${f1(Hd.hold)} ms ${Hd.hold >= 17 ? '<b>ถึงค่าแนะนำ</b>' : '<b>ยังไม่ถึงค่าแนะนำ</b>'}`} และ PWR_OK ลงก่อน ${f1(Hd.lead)} ms ${Hd.lead >= 1 ? 'ซึ่งไม่น้อยกว่า 1 ms' : '<b class="x411-bad">ซึ่งน้อยกว่า 1 ms</b>'}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x411-ho') Hd.hold = +e.target.value; else if (id === 'x411-le') Hd.lead = +e.target.value; else return; panel(api); B3(api); card3(api); document.getElementById(id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-ld]'); if (!b) return; Hd.load = +b.dataset.ld; Hd.hold = Hd.load === 100 ? 14 : 19; panel(api); B3(api); card3(api); };
}
const CARDS = [card0, card1, card2, card3];

/* ---------- lab ---------- */
const LAB = {ran: false, pick: null, flags: [], live: false};
function labCard(api) {
  const pct = stepA() / RATED * 100, f = freq();
  api.cardA('ใบงาน: ทดสอบโหลดกระชาก PSU พิกัด 45.8 A', 'ตามแนว Intel ATX guide', `${sl('x411-lp', 'ขั้น', 10, 60, 1, Math.round(pct), pct.toFixed(0) + '%')}${sl('x411-ls', 'slew', .5, 5, .1, T.slew, f1(T.slew) + ' A/µs')}${sl('x411-lf', 'AWID=BWID', 25, 20000, 25, T.awid, T.awid + ' µs')}
    <div class="x411-ro"><div>A / B</div><div>${f2(T.alev)} / ${f2(T.blev)} A</div><div>ความถี่</div><div>${f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(0) + ' Hz'}</div></div>
    <div class="x411-g"><span>สายโหลด</span><div class="defs">${btns([['short', 'สั้น ขันแน่น'], ['long', 'ยาว ขั้วหลวม']], T.cable, 'cb')}</div></div>
    <p class="defnote">ตั้งค่าแล้วกด <b>เริ่มสลับ</b> ด้านล่าง ดูยอดจุ่มและยอดพุ่งบนจอสโคป แล้วตัดสินที่แผงด้านข้าง PSU แต่ละตัวสุ่มมาไม่เหมือนกัน</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (LAB.live) return;
    if (id === 'x411-lp') T.blev = +(RATED * (1 - e.target.value / 100)).toFixed(2); else if (id === 'x411-ls') T.slew = +e.target.value; else if (id === 'x411-lf') { T.awid = T.bwid = +e.target.value; } else return;
    panel(api); labCard(api); document.getElementById(id)?.focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-cb]'); if (!b || LAB.live) return; T.cable = b.dataset.cb; panel(api); labCard(api); };
}
function labSide(api) {
  if (!LAB.ran) return `<div class="blk stepc"><h3><i>?</i>โหลดกระชากตามแนว Intel</h3><p>ตั้งขั้น <b>40%</b> ของ 45.8 A, slew <b>2.5 A/µs</b>, ความถี่ในช่วง <b>50 Hz–10 kHz</b> และใช้สายสั้นที่ขันแน่น แล้วดูว่าแรงดันอยู่ใน 11.20–12.60 V หรือไม่</p></div>`;
  if (LAB.live) return '<div class="blk stepc"><h3><i>…</i>กำลังสลับโหลด</h3><p>ดูเส้นแรงดันด้านล่างของจอสโคป</p></div>';
  const r = resp(), truth = resp({...T, cable: 'short', blev: +(RATED * .6).toFixed(2), slew: 2.5}).ok, flags = LAB.flags.length ? `<div class="blk miss"><h4>สิ่งที่พลาดในรอบนี้</h4><ul>${LAB.flags.map(f => `<li>${E(f)}</li>`).join('')}</ul></div>` : '';
  if (LAB.pick == null) return `<div class="blk stepc"><h3><i>?</i>PSU ตัวนี้ผ่านไหม</h3><p>สโคปอ่านได้ต่ำสุด ${f2(r.vmin)} V และสูงสุด ${f2(r.vmax)} V</p></div><div class="blk x411-pick"><button data-pk="1">ผ่าน</button><button data-pk="0">ไม่ผ่าน</button></div>${flags}`;
  const ok = LAB.pick === +truth && !LAB.flags.length;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตัดสินถูกและวัดถูกวิธี' : 'ยังไม่ถูก'}</h3><p>ถ้าวัดตามแนว Intel (ขั้น 40% slew 2.5 A/µs สายสั้น) PSU ตัวนี้ <b>${truth ? 'ผ่าน' : 'ไม่ผ่าน'}</b> ${T.cable === 'long' ? 'แต่รอบนี้ใช้สายยาวและขั้วหลวม แรงดันที่จุ่มเพิ่มจึงมาจากสาย ไม่ใช่จาก PSU' : ''}</p></div>${flags}
    <div class="blk"><p class="sample">กด <b>เริ่มสลับ</b> อีกครั้งเพื่อทดสอบ PSU ตัวใหม่</p></div>`;
}
function labWire(api) { const s = document.getElementById('labside'); if (!s) return; s.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; LAB.pick = +b.dataset.pk; api.side(labSide(api)); labWire(api); }; }

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-11',
  title: 'โหลดกระชาก และ OCP OVP',
  sub: 'PSU ที่ดีต้อง **นิ่งตอนโหลดเปลี่ยนเร็ว** และ **ตัดไฟเองเมื่อมีอะไรผิด** บทนี้คือวิธีทดสอบทั้งสองเรื่องด้วย e-load และสโคป',
  cap: 'PSU เครื่องมือ และรูปคลื่นในภาพเป็นตัวอย่าง ตัวเลขเกณฑ์มาจาก Intel ATX guide และคำสั่งจากคู่มือ B&K 8600',
  alt: 'PSU เซิร์ฟเวอร์ต่อสายเข้า e-load สโคปแสดงกระแสโหลดที่สลับขึ้นลงคู่กับแรงดันของ PSU ภายในกรอบสีเขียว และมีสวิตช์ไฟ AC ทางซ้าย',
  view: [1040, 580],
  css: `
#scene .x411-face *{vector-effect:non-scaling-stroke}
#scene .x411-case.ft{fill:#4a5157}#scene .x411-case.fl{fill:#3a4045}#scene .x411-case.fr{fill:#2c3135}#scene .x411-case{stroke:#1b1f22}
#scene .x411-pnl{fill:#3a4045;stroke:#1b1f22}#scene text.x411-brand{font:700 11px var(--mono);fill:#d9dee2}
#scene .x411-bez{fill:#1f2427;stroke:#111}#scene .x411-lcd{fill:#d7f0e3;stroke:#9cc9b5}
#scene text.x411-seg{font:700 24px var(--mono);fill:#1b3a2c}#scene text.x411-sm{font:600 10.5px var(--mono);fill:#1b3a2c}
#scene .x411-key{fill:#2a2f33;stroke:#111}#scene .x411-key.on{fill:#ffe680}#scene text.x411-kt{font:700 12px var(--mono);fill:#cfd6db}
#scene .x411-pad{fill:#5b636a;stroke:#222}#scene .x411-knob{fill:#c9ccd1;stroke:#555}
#scene .x411-slit{stroke:#16191b;stroke-width:3;stroke-linecap:round}
#scene .x411-inb{fill:#e8e2c9;stroke:#222}#scene text.x411-dk{font:700 11px var(--mono);fill:#1f2328}
#scene .x411-lamp{fill:#ffd23a;stroke:#111}#scene text.x411-lb{font:600 11px var(--mono);fill:#d9dee2}
#scene .x411-pr{fill:#d23a3a;stroke:#5a1010}#scene .x411-pb{fill:#202020;stroke:#000}#scene .x411-nut{fill:#c9a23a;stroke:#6a5210}
#scene .x411-psu.ft{fill:#d5d8dc}#scene .x411-psu.fl{fill:#b4b8bd}#scene .x411-psu.fr{fill:#9ca1a7}#scene .x411-psu{stroke:#5d6166}
#scene .x411-label{fill:#fbfbf8;stroke:#888}#scene text.x411-lt{font:700 10.5px var(--mono);fill:#222}
#scene .x411-pcb{fill:#1f6b3a;stroke:#0f3d20}
#scene .x411-wire{fill:none;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
#scene #x411-wr{stroke:#c42f2f}#scene #x411-wb{stroke:#1d1d1d}#scene .x411-acw{fill:none;stroke:#1d1d1d;stroke-width:4;stroke-linecap:round}
#scene #x411-cab{fill:none;stroke:#ff7a2a;stroke-width:3;stroke-dasharray:3 4;opacity:0}
#scene .x411-dot{fill:var(--y);stroke:#8a6200;opacity:0}
#scene .x411-fanr{fill:#1b1f22;stroke:#000}#scene .x411-blade{fill:#59616a}
#scene .x411-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x411-hl.on{opacity:1}
#scene .x411-ac.ft{fill:#eceae4}#scene .x411-ac.fl{fill:#dcd9d1}#scene .x411-ac.fr{fill:#c4c0b6}#scene .x411-ac{stroke:#6d6a62}
#scene .x411-sw{fill:#2b2f33;stroke:#111}#scene .x411-lev{fill:#d23a3a;stroke:#5a1010}
#scene .x411-acl{fill:#4a3a1a;stroke:#111}#scene .x411-acl.on{fill:#ff5a4e}#scene text.x411-acs{font:700 10.5px var(--mono);fill:#3a3a3a}
#scene .x411-sc.ft{fill:#e9ebee}#scene .x411-sc.fl{fill:#d9dce1}#scene .x411-sc.fr{fill:#bfc3c9}#scene .x411-sc{stroke:#6b7079}
#scene .x411-scr{fill:#10181f;stroke:#333}#scene .x411-sgl{stroke:#2c3d36;stroke-width:1}
#scene .x411-win{fill:#1d9a57;opacity:.16}#scene .x411-wl{stroke:#4fd18b;stroke-width:1.2;stroke-dasharray:4 3}
#scene #x411-ti{fill:none;stroke:#5ab0ff;stroke-width:1.8;stroke-linejoin:round}#scene #x411-tv{fill:none;stroke:#f4d03f;stroke-width:1.8;stroke-linejoin:round}
#scene #x411-ta{fill:none;stroke:#ff9a3a;stroke-width:1.6}#scene #x411-tk{fill:none;stroke:#c38bff;stroke-width:1.8}
#scene text.x411-st{font:600 10px var(--mono);fill:#a8ecd0}#scene text.x411-st.bad{fill:#ff8a8a}#scene text.x411-sl{font:600 10px var(--mono);fill:#3a3f46}
#scene text.x411-c1{font:600 10px var(--mono);fill:#f4d03f}#scene text.x411-c2{font:600 10px var(--mono);fill:#5ab0ff}
#scene .x411-bnc{fill:#c9ccd1;stroke:#555}#scene .x411-sk{fill:#5d636b;stroke:#222}
#scene .x411-probe{fill:none;stroke:#222;stroke-width:3;stroke-linecap:round}#scene .x411-probe.b{stroke:#3a6fd8}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x411-tag{font:600 12.5px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x411-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x411-ro div{padding:6px 0;border-bottom:1px dashed var(--line2)}
.x411-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x411-bad{color:var(--r)}
.x411-sl{display:grid;grid-template-columns:84px 1fr 96px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x411-sl input{accent-color:var(--blue);width:100%}.x411-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x411-ch{display:block;width:calc(100% - 32px);margin:10px 16px 0;height:auto}
.x411-ch .ax{stroke:var(--ink2);stroke-width:1.2}.x411-ch text{font:500 11px var(--mono);fill:var(--ink2)}
.x411-ch .g{stroke:var(--g);stroke-dasharray:5 4}.x411-ch .tr{fill:none;stroke:var(--blue);stroke-width:2.4}.x411-ch .trip{fill:var(--r)}
.x411-pre{margin:8px 16px 14px;padding:8px 12px;background:#20262b;color:#9fe3b5;font:500 12.5px/1.5 var(--mono);white-space:pre-wrap}
.x411-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:2px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x411-g .defs{padding:6px 16px 6px 10px}
.x411-pick{display:grid;gap:8px}
.x411-pick button{text-align:left;border:1px solid var(--line);background:var(--pan);padding:10px 12px;min-height:44px;font-size:14.5px}
.x411-pick button:hover{border-color:var(--blue)}
`,
  steps: [
    {t: 'โหลดกระชาก: ระดับ A และ B',
      p: 'โหลดกระชาก (`dynamic` หรือ `transient`) คือให้ e-load สลับกระแสไปมาระหว่าง **ระดับ A และ B** ตามความชัน (`slew`) และเวลาที่ตั้ง เพื่อจำลองตอนที่ ASIC หรือ GPU เปลี่ยนงานกะทันหัน แล้วใช้สโคปดูว่า **ยอดจุ่มและยอดพุ่ง** ของแรงดันยังอยู่ในกรอบสเปก',
      say: ['ชิปใหญ่อย่าง ASIC ในสวิตช์หรือ GPU เปลี่ยนงานได้กะทันหัน กระแสที่ดึงจาก PSU จึงกระโดดขึ้นลงเร็วมาก',
        'การทดสอบโหลดกระชากคือให้ e-load จำลองเหตุการณ์นี้ โดยสลับกระแสไปมาระหว่างสองระดับ ที่เรียกว่าระดับ A และระดับ B',
        'ดูที่จอสโคป เส้นสีฟ้าด้านบนคือกระแสที่ e-load ดึง มันกระโดดจาก 27.48 แอมป์ขึ้นไป 45.8 แอมป์ แล้วกลับลงมาซ้ำไปเรื่อย ๆ',
        'เส้นสีเหลืองด้านล่างคือแรงดันขาออกของ PSU ตอนกระแสขึ้น แรงดันจะจุ่มลงนิดหนึ่ง และตอนกระแสลง แรงดันจะพุ่งขึ้นนิดหนึ่ง',
        'สิ่งที่เราดูคือยอดจุ่มและยอดพุ่งต้องไม่หลุดกรอบสีเขียว ซึ่งสำหรับราง 12 โวลต์คือ 11.20 ถึง 12.60 โวลต์',
        'Intel ATX guide ให้ขั้นกระชากของราง 12 โวลต์เป็น 40 เปอร์เซ็นต์ของกระแสพิกัด PSU พิกัด 45.8 แอมป์จึงกระชาก 18.32 แอมป์',
        'ความชันหรือ slew ทั่วไปคือ 2.5 แอมป์ต่อไมโครวินาที การขึ้นจาก 27.48 ไป 45.8 แอมป์จึงใช้เวลาราว 7.3 ไมโครวินาที',
        'สิ่งที่ต้องจำคือ โหลดกระชากดูยอดจุ่มและยอดพุ่งของแรงดันว่ายังอยู่ในกรอบหรือไม่'],
      kv: [['ระดับ A และ B', '45.8 A และ 27.48 A ต่างกัน 40% (ตัวอย่าง)'], ['slew (Intel)', '2.5 A/µs ทั่วไป และ 5.0 A/µs สำหรับ PSU ที่มีหัว 12V-2x6 และเกิน 450 W'], ['สลับซ้ำ', '50 Hz–10 kHz'], ['ดูอะไร', 'ยอดจุ่มและยอดพุ่งต้องอยู่ใน 11.20–12.60 V']],
      mis: ['สายโหลดยาวและหลวม **แรงดันจุ่มเพราะสาย** ไม่ใช่เพราะ PSU'],
      photos: [{f: 'scr_scope_digital.jpg', t: 'สโคป 4 ช่องแบบนี้แสดงสองสัญญาณพร้อมกันได้ เราจึงดูกระแสโหลดคู่กับแรงดันของ PSU บนจอเดียว'}],
      q: {q: 'PSU พิกัด 45.8 A ทดสอบโหลดกระชาก 40% ตามแนว Intel ขั้นกระชากกี่แอมป์', o: ['18.32 A', '45.8 A', '4.58 A'], a: 0, w: '40% × 45.8 A = 18.32 A โหลดจึงสลับระหว่าง 27.48 A กับ 45.8 A'}},
    {t: 'สามโหมด slew และคำสั่ง',
      p: 'B&K 8600 มีสามโหมด คือ `Continuous` สลับเองต่อเนื่อง `Pulse` ไประดับ A ครั้งเดียวต่อหนึ่ง trigger และ `Toggle` สลับทุก trigger ความชัน slew วัด **จาก 10% ถึง 90%** ของขั้น ความถี่คือ **1 ÷ (AWID + BWID)** และ **คำสั่งไม่เหมือนกันข้ามยี่ห้อ**',
      say: ['e-load ของ B&K สลับกระแสได้สามแบบ ดูเส้นกระแสบนจอสโคปที่เปลี่ยนไปตามโหมด',
        'โหมด Continuous สลับไปมาระหว่าง A กับ B เองต่อเนื่อง หลังจากได้ trigger ครั้งแรก',
        'โหมด Pulse จะไปที่ระดับ A ครั้งเดียวต่อหนึ่ง trigger แล้วกลับมาที่ระดับ B',
        'โหมด Toggle จะสลับระดับหนึ่งครั้งทุกครั้งที่ได้ trigger เช่นคำสั่ง *TRG จากโปรแกรม',
        'ความชัน slew มีหน่วยเป็นแอมป์ต่อไมโครวินาที B&K วัดเวลาที่กระแสเปลี่ยนจาก 10 เปอร์เซ็นต์ถึง 90 เปอร์เซ็นต์ของขั้น',
        'ถ้าขั้นใหญ่มาก จะใช้เวลานานกว่าที่ตั้ง ส่วนขั้นที่เล็กมากจะโดนแบนด์วิดท์ของโหลดจำกัด',
        'ถ้าระดับ A ค้าง 500 ไมโครวินาที และระดับ B ค้างอีก 500 ไมโครวินาที หนึ่งรอบจะยาว 1 มิลลิวินาที โหลดจึงสลับที่ 1 กิโลเฮิรตซ์ และ duty 50 เปอร์เซ็นต์',
        'คำสั่งในการ์ดด้านล่างมาจากคู่มือ B&K 8600 ส่วน Keysight N3300A เขียนอีกแบบ จึงต้องเปิดคู่มือของรุ่นที่อยู่บนโต๊ะเสมอ'],
      kv: [['Continuous', 'สลับเองต่อเนื่อง'], ['Pulse', 'ไป A ครั้งเดียวต่อ trigger'], ['Toggle', 'สลับทุก trigger'], ['ความถี่', '1 ÷ (AWID + BWID) เช่น 1 ÷ 1 ms = 1 kHz']],
      mis: ['ระดับ A กับ B **อยู่คนละช่วงกระแส** (range) ทั้งที่ B&K ให้ใช้ช่วงเดียวกัน', 'คิดว่าคำสั่งเหมือนกันทุกยี่ห้อ Keysight N3300A ใช้ `CURR:TLEV` `TRAN:FREQ` `TRAN:DCYC` แทน'],
      q: {q: 'ตั้ง AWID 500 µs และ BWID 500 µs โหลดสลับที่ความถี่เท่าไร', o: ['500 Hz', '1 kHz', '2 kHz'], a: 1, w: 'หนึ่งรอบยาว 500 + 500 = 1000 µs หรือ 1 ms ความถี่จึงเท่ากับ 1 ÷ 1 ms = 1 kHz'}},
    {t: 'ไล่หาจุด OCP',
      p: 'เพิ่มกระแสโหลดทีละขั้น และค้างแต่ละขั้นไว้ (`dwell`) จน PSU ตัดไฟ ค่าสุดท้ายคือ **จุดตัด OCP** Intel แนะนำให้ PSU **ตัดแล้วค้าง (latch)** และสายกับขั้วต่อต้องไม่ละลายก่อนถึงจุดตัด ส่วน `CURR:PROT` ของ e-load **ไม่ใช่** การทดสอบ OCP ของ PSU',
      say: ['OCP ย่อมาจาก over current protection คือวงจรใน PSU ที่ตัดไฟเองเมื่อกระแสเกิน',
        'วิธีหาจุดตัดคือเพิ่มกระแสของโหลดทีละขั้น แล้วค้างแต่ละขั้นไว้ช่วงหนึ่ง ซึ่งเรียกว่า dwell',
        'ดูจอของโหลดและเส้นกระแสบนสโคป กระแสไต่ขึ้นเป็นขั้นบันไดเริ่มจากพิกัด 45.8 แอมป์',
        'พอถึงราว 54 แอมป์ ซึ่งเป็นค่าตัวอย่าง PSU ก็ตัดไฟ แรงดันหายเป็นศูนย์ ค่ากระแสขั้นสุดท้ายคือจุดตัด OCP',
        'Intel แนะนำให้ PSU ตัดแล้วค้างไว้ หรือที่เรียกว่า latch ไฟจะไม่กลับมาเองจนกว่าจะรีเซ็ตตามขั้นตอนของ DUT',
        'ระหว่างไล่กระแส สายและขั้วต่อต้องไม่ละลายก่อนที่ PSU จะถึงจุดตัด',
        'e-load บางรุ่นอย่าง Chroma 63600 มีฟังก์ชันนี้ในเครื่อง เราตั้งขั้นและ dwell แล้วเครื่องตัดสินผ่านหรือไม่ผ่านให้',
        'ระวังอย่าสับสน คำสั่ง CURR:PROT ของ e-load คือขีดป้องกันของตัวโหลดเอง ไม่ใช่การทดสอบ OCP ของ PSU'],
      kv: [['วิธีหา', 'เพิ่มทีละขั้น ค้าง dwell จน PSU ตัด'], ['จุดตัด OCP', 'ค่ากระแสขั้นสุดท้ายก่อนตัด'], ['Intel แนะนำ', 'ตัดแล้วค้าง (latch)'], ['Chroma 63600', 'มีฟังก์ชันหา OCP และตัดสินผ่านไม่ผ่านในเครื่อง']],
      mis: ['คิดว่า `CURR:PROT` ของ e-load คือการทดสอบ OCP ของ PSU **ไม่ใช่** มันคือขีดป้องกันของโหลดเอง', 'PSU ตัดแล้วค้าง ต้องรีเซ็ตตามขั้นตอนของ DUT และ **ห้ามดึงขั้วต่อออกตอนยังมีกระแส**'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'ตาราง LED STATES บนป้ายบอกว่าไฟสีอำพันกะพริบคือ FAULT หลังจาก PSU ตัดไฟ ให้ดูไฟสถานะนี้ประกอบด้วย'}],
      q: {q: 'ข้อไหนคือการทดสอบ OCP ของ PSU', o: ['ตั้ง CURR:PROT ของ e-load', 'เพิ่มกระแสโหลดทีละขั้นจน PSU ตัดไฟ', 'เปิด INP:SHOR 1 ค้างไว้'], a: 1, w: 'จุดตัด OCP หาได้จากการไล่กระแสทีละขั้นจน PSU ตัด ส่วน CURR:PROT เป็นขีดป้องกันของโหลดเอง'}},
    {t: 'OVP ลัดวงจร และ hold-up',
      p: '`OVP` ตัดเมื่อแรงดันเกิน ราง 12 V ตัดที่ **13.4–15.6 V** และต้องตัดแล้วค้าง `SCP` คือลัดวงจรต่ำกว่า 0.1 Ω ต้องตัดแล้วค้างโดยไม่เสียหาย ส่วน hold-up คือหลังไฟ AC หาย ราง 12 V ต้องอยู่ในกรอบ **อย่างน้อย 12 ms** ที่โหลด 100% และ `PWR_OK` ต้องลงก่อนไฟ DC หลุดอย่างน้อย 1 ms',
      say: ['นอกจาก OCP แล้ว PSU ยังมีการป้องกันอีกสองแบบ แบบแรกคือ OVP ซึ่งตัดไฟเมื่อแรงดันเกิน',
        'Intel ATX guide ให้ราง 12 โวลต์ตัดในช่วง 13.4 ถึง 15.6 โวลต์ แล้วค้างไว้ การบังคับให้แรงดันเกินต้องใช้วิธีเฉพาะของ DUT จึงต้องถามพี่ที่หน้างาน',
        'แบบที่สองคือ SCP หรือการป้องกันลัดวงจร Intel นับว่าลัดเมื่อความต้านทานต่ำกว่า 0.1 โอห์ม PSU ต้องตัดแล้วค้างโดยไม่เสียหาย และ e-load จำลองลัดได้ด้วยคำสั่ง INP:SHOR 1',
        'ต่อไปคือ hold-up time ดูที่สวิตช์ไฟ AC ทางซ้ายและเส้นสีส้มบนจอสโคป ตอนนี้เราตัดไฟ AC แล้ว',
        'ราง 12 โวลต์ไม่ได้ดับทันที เพราะตัวเก็บประจุตัวใหญ่ใน PSU ยังจ่ายไฟต่อได้อีกช่วงหนึ่ง',
        'Intel กำหนดว่าราง 12 โวลต์ต้องอยู่ในกรอบอย่างน้อย 12 มิลลิวินาทีที่โหลดเต็ม และแนะนำ 17 มิลลิวินาทีที่โหลด 80 เปอร์เซ็นต์',
        'ดูเส้นสีม่วงคือ PWR_OK มันต้องลงก่อนที่ไฟ DC จะหลุดกรอบอย่างน้อย 1 มิลลิวินาที เพื่อบอกระบบให้รู้ตัวก่อนไฟดับ',
        'สิ่งที่ต้องจำคือ PSU ที่ดีต้องตัดไฟเองเมื่อมีอะไรผิด และต้องไม่ล่มเพราะไฟดับแวบเดียว'],
      kv: [['OVP ราง 12 V', 'ตัดที่ 13.4–15.6 V แล้วค้าง'], ['SCP', 'ลัดต่ำกว่า 0.1 Ω ต้องตัดแล้วค้างโดยไม่เสียหาย'], ['hold-up', 'อย่างน้อย 12 ms ที่โหลด 100% และแนะนำ 17 ms ที่ 80%'], ['PWR_OK', 'ลงก่อนไฟ DC หลุดอย่างน้อย 1 ms']],
      mis: ['พยายามทดสอบ OVP เองทั้งที่ไม่รู้วิธีบังคับแรงดันของ DUT ต้อง **ถามพี่ที่หน้างาน**'],
      photos: [{f: 'server_psu_pcb.jpg', t: 'ตัวเก็บประจุทรงกระบอกสีดำตัวใหญ่ด้านบนเก็บพลังงานไว้จ่ายต่อในช่วงที่ไฟ AC ดับสั้น ๆ ส่วน heatsink อะลูมิเนียมช่วยระบายความร้อน'}],
      q: {q: 'ตัดไฟ AC ที่โหลด 100% แล้วราง 12 V อยู่ในกรอบได้ 10 ms ผลเป็นอย่างไร', o: ['ผ่าน', 'ไม่ผ่าน เพราะต้องอย่างน้อย 12 ms', 'ผ่าน ถ้า PWR_OK ลงก่อน'], a: 1, w: 'Intel กำหนด hold-up อย่างน้อย 12 ms ที่โหลด 100% ค่า 10 ms จึงไม่ผ่าน'}}
  ],
  draw(api) {
    I = api.iso(K, 600, 168);
    const {box, text, P, cbox} = I, CX = K * .866, CY = K * .5, CZ = K * .72, M = (x, y) => `matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${x.toFixed(1)} ${y.toFixed(1)})`;
    let s = I.grid(-8, 13, -4, 12, 2);
    /* e-load */
    s += box(X0, D0, 0, W, FY - D0, H, 'x411-case');
    const [rx, ry] = P(X0 + W, FY, H);
    s += `<g class="x411-face" transform="matrix(${CX.toFixed(3)} ${(-CY).toFixed(3)} 0 ${CZ.toFixed(3)} ${rx.toFixed(1)} ${ry.toFixed(1)})"><circle class="x411-fanr" cx="1.7" cy="1.7" r="1.15"/><g id="x411-fan" transform="translate(1.7 1.7)">${[0, 72, 144, 216, 288].map(a => `<path class="x411-blade" transform="rotate(${a})" d="M0 0 C .3 -.3 .9 -.4 1.0 -.1 C .8 .1 .4 .1 0 0"/>`).join('')}<circle r=".22" fill="#2b3035"/></g></g>`;
    const [ox, oy] = P(X0, FY, H);
    FP = (u, v) => P(X0 + u, FY, H - v);
    let f = `<rect class="x411-pnl" x="0" y="0" width="${W}" height="${H}"/>` + txt(.22, .3, 'DC ELECTRONIC LOAD', 'x411-brand', 'start');
    f += `<rect class="x411-bez" x=".2" y=".45" width="3.3" height="1.5" rx=".06"/><rect class="x411-lcd" x=".3" y=".55" width="3.1" height="1.3" rx=".04"/>`;
    f += txt(3.25, 1.0, '12.00 V', 'x411-seg', 'end', 'x411-lv') + txt(3.25, 1.48, '45.80 A', 'x411-seg', 'end', 'x411-li') + txt(.38, 1.76, 'TRAN', 'x411-sm', 'start', 'x411-lm');
    ['CC', 'CV', 'CR', 'CP'].forEach((m, i) => { f += `<rect class="x411-key ${m === 'CC' ? 'on' : ''}" x="${3.75 + i * .66}" y=".52" width=".56" height=".42" rx=".05"/>` + txt(4.03 + i * .66, .8, m, 'x411-kt' + (m === 'CC' ? '" style="fill:#1f2328' : '')); });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) f += `<rect class="x411-pad" x="${3.75 + c * .44}" y="${1.15 + r * .38}" width=".36" height=".3" rx=".04"/>`;
    f += `<circle class="x411-knob" cx="5.75" cy="1.45" r=".36"/><circle class="x411-knob" cx="5.75" cy="1.45" r=".22"/>`;
    for (let k = 0; k < 8; k++) f += `<line class="x411-slit" x1=".35" y1="${2.2 + k * .14}" x2="3.35" y2="${2.2 + k * .14}"/>`;
    f += `<rect class="x411-inb" x="3.75" y="2.15" width="1.0" height=".46" rx=".06"/>` + txt(4.25, 2.46, 'INPUT', 'x411-dk') + `<circle class="x411-lamp" cx="4.25" cy="2.85" r=".1"/>` + txt(4.25, 3.2, 'ON', 'x411-lb');
    f += `<circle class="x411-pr" cx="5.3" cy="2.88" r=".27"/><circle class="x411-nut" cx="5.3" cy="2.88" r=".1"/><circle class="x411-pb" cx="6.05" cy="2.88" r=".27"/><circle class="x411-nut" cx="6.05" cy="2.88" r=".1"/>` + txt(5.68, 2.95, '+   −', 'x411-lb');
    f += `<rect class="x411-hl" id="x411-hlcd" x=".14" y=".4" width="3.42" height="1.6"/><rect class="x411-hl" id="x411-hpost" x="4.92" y="2.4" width="1.5" height=".9"/>`;
    s += `<g class="x411-face" transform="${M(ox, oy)}">${f}</g>` + text(X0 + W / 2, D0, H, 'e-load สลับกระแส', 'nm', -40);
    /* AC source switch */
    s += box(-6.6, 3.6, 0, 2.0, 1.4, 1.3, 'x411-ac');
    const [ax, ay] = P(-6.6, 5.0, 1.3);
    s += `<g class="x411-face" transform="${M(ax, ay)}"><rect class="x411-sw" x=".55" y=".3" width=".7" height=".64" rx=".06"/><g id="x411-lever"><rect class="x411-lev" x=".8" y=".34" width=".2" height=".3" rx=".04"/></g>${txt(.25, 1.16, 'AC 230 V', 'x411-acs', 'start')}<circle class="x411-acl" id="x411-aclamp" cx="1.6" cy=".62" r=".12"/><rect class="x411-hl" id="x411-hac" x=".05" y=".1" width="1.9" height="1.15"/></g>`;
    s += text(-5.6, 3.6, 1.3, 'สวิตช์ไฟ AC', 'nm', -14);
    /* PSU on adapter */
    s += box(.7, 2.5, 0, 3.0, 2.6, .14, 'x411-pcb').replace(/class="(ft|fl|fr) x411-pcb"/g, 'class="x411-pcb"');
    s += box(-3.6, 3.0, .14, 4.4, 1.4, .9, 'x411-psu');
    for (let k = 0; k < 6; k++) s += I.line([-3.6, 3.15 + k * .2, .3], [-3.6, 3.15 + k * .2, .9], 'gl');
    s += cbox(-4.0, 3.4, .35, .4, .2, .35, '#e8eef4') + cbox(-3.9, 4.05, .3, .3, .12, .3, '#e2702a') + cbox(.8, 3.25, .14, .5, .9, .12, '#d4af37');
    s += I.poly([[-2.8, 3.2, 1.04], [-.4, 3.2, 1.04], [-.4, 4.2, 1.04], [-2.8, 4.2, 1.04]], 'x411-label') + text(-1.6, 3.7, 1.04, '+12V 45.8A', 'x411-lt', 4);
    const [lx, ly] = P(-3.3, 4.4, .7); s += `<circle id="x411-psuled" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" style="fill:#3ddc84;stroke:#111"/>`;
    const lug = (x, y) => cbox(x - .3, y - .3, .14, .6, .6, .22, '#d39b56');
    s += lug(3.1, 2.95) + lug(3.1, 4.4) + text(2.3, 2.55, .4, '+12V', 'x411-tag', -6) + text(2.2, 5.0, .3, 'GND', 'x411-tag', 12);
    s += text(-2.4, 3.0, 1.04, 'PSU ที่ทดสอบ', 'nm', -26);
    s += `<polygon class="x411-hl" id="x411-hpsu" points="${I.pts([[-3.8, 2.85, 1.1], [.9, 2.85, 1.1], [.9, 4.55, 1.1], [-3.8, 4.55, 1.1]])}"/>`;
    const acA = P(-4.6, 4.2, .4), inlet = P(-4.0, 3.5, .5);
    s += `<path class="x411-acw" d="${dpath(bez(acA, [acA[0] + 20, acA[1] + 20], [inlet[0] - 20, inlet[1] + 20], inlet, 10))}"/><path class="x411-acw" d="M${P(-6.6, 4.2, .3).map(v => v.toFixed(1)).join(' ')} l -40 20"/>`;
    const a = P(3.1, 2.95, .36), b = P(3.1, 4.4, .36), pp = FP(5.3, 2.88), pn = FP(6.05, 2.88);
    LOOPS.red = bez(a, [a[0] + 60, a[1] + 40], [pp[0] - 80, pp[1] + 50], pp);
    LOOPS.black = bez(pn, [pn[0] - 30, pn[1] + 90], [b[0] + 120, b[1] + 50], b);
    LOOPS.loop = [...LOOPS.red, ...LOOPS.black];
    s += `<path class="x411-wire" id="x411-wr" d="${dpath(LOOPS.red)}"/><path class="x411-wire" id="x411-wb" d="${dpath(LOOPS.black)}"/>`;
    // long loose cable: extra loop drawn in orange dashes when chosen
    s += `<path id="x411-cab" d="M${(a[0] + 40).toFixed(1)} ${(a[1] + 30).toFixed(1)} c 40 60, 140 80, 200 40 M${(b[0] + 50).toFixed(1)} ${(b[1] + 30).toFixed(1)} c 40 70, 160 90, 230 40"/>`;
    s += `<path class="x411-hl" id="x411-hwire" d="${dpath(LOOPS.red)} ${dpath(LOOPS.black)}"/>`;
    /* oscilloscope */
    s += box(-3.4, 9.0, 0, 5.6, 1.6, 3.0, 'x411-sc');
    const [sx, sy] = P(-3.4, 10.6, 3.0);
    SP = (u, v) => P(-3.4 + u, 10.6, 3.0 - v);
    let g = `<rect class="x411-scr" x=".15" y=".15" width="3.95" height="2.6" rx=".04"/>`;
    for (let k = 1; k < 10; k++) g += `<line class="x411-sgl" x1="${(U0 + k * .37).toFixed(2)}" y1=".3" x2="${(U0 + k * .37).toFixed(2)}" y2="2.6"/>`;
    for (let k = 1; k < 8; k++) g += `<line class="x411-sgl" x1="${U0}" y1="${(.28 + k * .29).toFixed(2)}" x2="${U1}" y2="${(.28 + k * .29).toFixed(2)}"/>`;
    g += `<rect class="x411-win" x="${U0}" y="${VY(VHI)}" width="${U1 - U0}" height="${VY(VLO) - VY(VHI)}"/><line class="x411-wl" x1="${U0}" y1="${VY(VHI)}" x2="${U1}" y2="${VY(VHI)}"/><line class="x411-wl" x1="${U0}" y1="${VY(VLO)}" x2="${U1}" y2="${VY(VLO)}"/>`;
    g += `<polyline id="x411-ta" points=""/><polyline id="x411-tk" points=""/><polyline id="x411-ti" points=""/><polyline id="x411-tv" points=""/>`;
    g += txt(.3, .34, 'CH1 12V', 'x411-c1', 'start') + txt(.3, 2.68, 'CH2 I 10A/div', 'x411-c2', 'start', 'x411-c2') + txt(4.0, .34, '11.76–12.21 V', 'x411-st', 'end', 'x411-meas');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g += `<circle class="x411-sk" cx="${4.45 + c * .5}" cy="${.5 + r * .55}" r=".17"/>`;
    g += `<circle class="x411-bnc" cx="4.45" cy="2.4" r=".17"/><circle class="x411-bnc" cx="4.95" cy="2.4" r=".17"/>` + txt(4.45, 2.14, 'CH1', 'x411-sl') + txt(4.95, 2.14, 'CH2', 'x411-sl');
    g += `<rect class="x411-hl" id="x411-hscr" x=".08" y=".08" width="4.1" height="2.75"/><rect class="x411-hl" id="x411-hwin" x="${U0 - .05}" y="${VY(VHI) - .08}" width="${U1 - U0 + .1}" height="${VY(VLO) - VY(VHI) + .16}"/>`;
    s += `<g class="x411-face" transform="${M(sx, sy)}">${g}</g>` + text(-1.6, 9.0, 3.0, 'สโคป: แรงดัน PSU กับกระแสโหลด', 'nm', -16);
    const b1 = SP(4.45, 2.4), b2 = SP(4.95, 2.4), tip = P(2.95, 3.6, .36), cl = P(4.2, 2.6, .3);
    s += `<path class="x411-probe" d="M${b1[0].toFixed(1)} ${b1[1].toFixed(1)} C ${(b1[0] + 10).toFixed(1)} ${(b1[1] + 60).toFixed(1)}, ${(tip[0] - 40).toFixed(1)} ${(tip[1] + 90).toFixed(1)}, ${tip[0].toFixed(1)} ${(tip[1] + 6).toFixed(1)}"/>`;
    s += `<path class="x411-probe b" d="M${b2[0].toFixed(1)} ${b2[1].toFixed(1)} C ${(b2[0] + 40).toFixed(1)} ${(b2[1] + 40).toFixed(1)}, ${(cl[0] + 20).toFixed(1)} ${(cl[1] + 120).toFixed(1)}, ${cl[0].toFixed(1)} ${(cl[1] + 6).toFixed(1)}"/><circle cx="${cl[0].toFixed(1)}" cy="${(cl[1] + 4).toFixed(1)}" r="7" style="fill:none;stroke:#3a6fd8;stroke-width:4"/>`;
    s += text(4.6, 2.6, .3, 'โพรบกระแส', 'x411-tag', -24);
    for (let k = 0; k < 6; k++) s += `<circle class="x411-dot" r="5"/>`;
    return s;
  },
  init(api) { panel(api); traces(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); Object.keys(KT).forEach(x => KT[x]++);
    Object.assign(T, {alev: 45.8, blev: 27.48, slew: 2.5, awid: 500, bwid: 500, mode: 'CONT', cable: 'short', psu: 'good'});
    Object.assign(O, {step: 1, dwell: 1, trip: 54, tripped: false});
    Object.assign(Hd, {load: 100, hold: 14, lead: 1.5, acOff: false});
    Object.assign(S, {view: ['tran', 'tran', 'ocp', 'hold'][k], i: k === 2 ? RATED : 45.8, v: 12, ac: true, out: true});
    if (k === 3) S.view = 'tran';
    panel(api); traces(api);
    if (k < 2) B0(api); if (k === 2) B2(api); if (k === 3) B3(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const t0 = performance.now();
    do {
      const on = api.qa('.x411-hl.on');
      await lap(api, (e, kk) => { const w = Math.sin(kk * Math.PI * 2); on.forEach(h => h.style.strokeWidth = (3 + 1.6 * w).toFixed(2)); if (S.view === 'tran' && S.out) { const r = resp(); S.i = kk < .5 ? T.alev : T.blev; S.v = kk < .5 ? 12 - r.dip * .3 : 12 + r.over * .2; api.q('#x411-li').textContent = f2(S.i) + ' A'; api.q('#x411-lv').textContent = f2(S.v) + ' V'; } });
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.chip(null); hl(api, null);
    api.qa('.x411-hl').forEach(h => h.style.strokeWidth = '');
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = FP(1.5, 0), chip = (t, c) => api.chip(cx - 90, cy - 26, t, c);
    const [sx, sy] = SP(.4, 3.0), schip = (t, c) => api.chip(sx - 20, sy + 14, t, c);
    const [px, py] = I.P(-1.4, 3, 1.1), pchip = (t, c) => api.chip(px - 70, py - 44, t, c);
    const [ax, ay] = I.P(-5.6, 3.6, 1.3), achip = (t, c) => api.chip(ax - 50, ay - 44, t, c);
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x411-hpsu'); pchip('PSU พิกัด 45.8 A'); go(async () => { while (api.mode === 'lab' && !LIVE) { await lap(api); if (!talking()) break; } }); }
      if (i === 1) { hl(api, ['x411-hlcd', 'x411-hwire']); chip('ขั้น 40% slew 2.5 A/µs สายสั้น'); }
      if (i === 2) { hl(api, 'x411-hwin'); schip('ดูยอดจุ่มและยอดพุ่งในกรอบ'); }
      if (i === 3) { hl(api, null); chip('ตั้งผิดหรือสายหลวม ระบบจะบอก', 'may'); }
      return;
    }
    const re = () => { panel(api); traces(api); };
    if (k === 0) {
      if (i === 0) { hl(api, 'x411-hpsu'); pchip('ASIC หรือ GPU เปลี่ยนงานกะทันหัน'); }
      if (i === 1) { hl(api, 'x411-hlcd'); chip('e-load สลับระดับ A และ B'); }
      if (i === 2) { hl(api, 'x411-hscr'); schip('สีฟ้า: กระแส 27.48 ↔ 45.8 A'); }
      if (i === 3) { hl(api, 'x411-hscr'); schip('สีเหลือง: แรงดันจุ่มตอนขึ้น พุ่งตอนลง', 'may'); }
      if (i === 4) { hl(api, 'x411-hwin'); schip('ต้องอยู่ในกรอบ 11.20–12.60 V'); }
      if (i === 5) go(async () => { hl(api, 'x411-hlcd'); chip('40% × 45.8 = 18.32 A'); T.blev = 40; re(); card0(api); await turn(api, T, 'blev', 27.48, 2000, () => traces(api)); if (live()) { B0(api); card0(api); } });
      if (i === 6) go(async () => { hl(api, 'x411-hscr'); schip('18.32 ÷ 2.5 ≈ 7.3 µs'); T.slew = 5; re(); await turn(api, T, 'slew', 2.5, 2000, () => traces(api)); if (live()) { B0(api); card0(api); } });
      if (i === 7) { hl(api, 'x411-hwin'); schip('ยอดจุ่ม ยอดพุ่ง ต้องอยู่ในกรอบ'); }
    }
    if (k === 1) {
      if (i === 0) { hl(api, 'x411-hscr'); schip('สามโหมดของ B&K'); }
      if (i === 1) { T.mode = 'CONT'; re(); card1(api); hl(api, 'x411-hscr'); schip('Continuous สลับเองต่อเนื่อง'); }
      if (i === 2) { T.mode = 'PULSE'; re(); card1(api); hl(api, 'x411-hscr'); schip('Pulse ไป A ครั้งเดียวต่อ trigger'); }
      if (i === 3) { T.mode = 'TOGG'; re(); card1(api); hl(api, 'x411-hscr'); schip('Toggle สลับทุก *TRG'); }
      if (i === 4) go(async () => { T.mode = 'CONT'; re(); card1(api); hl(api, 'x411-hscr'); schip('slew วัด 10% ถึง 90% ของขั้น'); T.slew = 1; re(); await turn(api, T, 'slew', 2.5, 2600, () => traces(api)); });
      if (i === 5) { hl(api, 'x411-hscr'); schip('ขั้นใหญ่ใช้เวลานานกว่าที่ตั้ง', 'may'); }
      if (i === 6) { T.awid = T.bwid = 500; re(); card1(api); hl(api, 'x411-hlcd'); chip('500 + 500 µs = 1 ms คือ 1 kHz duty 50%'); }
      if (i === 7) { hl(api, null); chip('คำสั่งต่างยี่ห้อ เปิดคู่มือรุ่นบนโต๊ะ', 'may'); }
    }
    if (k === 2) {
      if (i === 0) { hl(api, 'x411-hpsu'); pchip('OCP ตัดไฟเมื่อกระแสเกิน'); }
      if (i === 1) { hl(api, 'x411-hlcd'); chip('เพิ่มทีละขั้น ค้างไว้ (dwell)'); }
      if (i === 2) go(async () => { B2(api); O.tripped = false; S.out = true; S.i = RATED; re(); hl(api, ['x411-hlcd', 'x411-hscr']); for (let n = 0; n <= 7; n++) { if (!live()) return; S.i = RATED + n * O.step; re(); api.log([String(n), f1(S.i) + ' A', '12.00 V']); chip(`ขั้น ${n}: ${f1(S.i)} A`); await api.sleep(650); } });
      if (i === 3) go(async () => { hl(api, ['x411-hlcd', 'x411-hscr']); S.i = 54; O.tripped = true; S.out = false; re(); api.log(['8', '54.0 A', '0.00 V'], 'bad'); chip('54 A PSU ตัดไฟ คือจุดตัด OCP (ตัวอย่าง)', 'bad'); });
      if (i === 4) { O.tripped = true; S.out = false; re(); hl(api, 'x411-hpsu'); pchip('ตัดแล้วค้าง (latch) รีเซ็ตตามขั้นตอน DUT', 'may'); }
      if (i === 5) { hl(api, 'x411-hwire'); chip('สายและขั้วต่อต้องไม่ละลายก่อนถึงจุดตัด', 'may'); }
      if (i === 6) { hl(api, 'x411-hlcd'); chip('Chroma 63600 มีฟังก์ชัน OCP ในเครื่อง'); }
      if (i === 7) { hl(api, 'x411-hlcd'); chip('CURR:PROT ไม่ใช่การทดสอบ OCP', 'bad'); }
    }
    if (k === 3) {
      if (i === 0) { S.view = 'tran'; re(); hl(api, 'x411-hpsu'); pchip('OVP ตัดเมื่อแรงดันเกิน'); }
      if (i === 1) { hl(api, 'x411-hpsu'); pchip('12 V ตัดที่ 13.4–15.6 V แล้วค้าง'); }
      if (i === 2) go(async () => { hl(api, 'x411-hpost'); chip('SCP: ลัดต่ำกว่า 0.1 Ω (INP:SHOR 1)', 'bad'); S.out = false; O.tripped = true; S.i = 0; re(); });
      if (i === 3) go(async () => { S.view = 'hold'; S.out = true; O.tripped = false; S.i = Hd.load / 100 * RATED; Hd.acOff = false; S.ac = true; re(); B3(api); hl(api, 'x411-hac'); achip('ตัดไฟ AC'); await api.sleep(900); if (!live()) return; S.ac = false; Hd.acOff = true; re(); hl(api, ['x411-hac', 'x411-hscr']); });
      if (i === 4) { S.view = 'hold'; S.out = true; O.tripped = false; Hd.acOff = true; S.ac = false; re(); hl(api, 'x411-hscr'); schip('ตัวเก็บประจุใน PSU จ่ายต่ออีกช่วง'); }
      if (i === 5) go(async () => { hl(api, 'x411-hscr'); schip('อย่างน้อย 12 ms ที่โหลด 100%'); Hd.hold = 8; re(); await turn(api, Hd, 'hold', 14, 2400, () => traces(api)); if (live()) { B3(api); card3(api); } });
      if (i === 6) { hl(api, 'x411-hscr'); schip('PWR_OK (สีม่วง) ลงก่อนอย่างน้อย 1 ms'); }
      if (i === 7) { S.ac = true; Hd.acOff = false; re(); hl(api, 'x411-hpsu'); pchip('ตัดเองเมื่อผิด และไม่ล่มเพราะไฟดับแวบเดียว'); }
    }
  },
  lab: {
    name: 'ทดสอบโหลดกระชาก', run: 'เริ่มสลับ',
    say: ['ในแล็บนี้ให้ทดสอบโหลดกระชากของ PSU พิกัด 45.8 แอมป์ ตามแนวทางของ Intel',
      'ตั้งขั้นกระชากให้เป็น 40 เปอร์เซ็นต์ ตั้ง slew และความถี่ให้อยู่ในช่วงที่กำหนด แล้วเลือกสายโหลด',
      'กดปุ่มเริ่มสลับ แล้วดูยอดจุ่มและยอดพุ่งของแรงดันบนจอสโคป จากนั้นตัดสินว่าผ่านหรือไม่ผ่าน',
      'ถ้าตั้งค่าผิดหรือใช้สายยาวที่ขั้วหลวม ระบบจะบอกว่าพลาดตรงไหน'],
    photos: [{f: 'scr_scope_digital.jpg', t: 'สโคปจริงแสดงสองช่องพร้อมกัน ช่องหนึ่งใช้ดูแรงดันของ PSU อีกช่องใช้ดูกระแสโหลด แล้วเทียบจังหวะกัน'}],
    enter(api) {
      api.chip(null); hl(api, null); hideDots(api); CT++;
      Object.assign(LAB, {ran: false, pick: null, flags: [], live: false});
      Object.assign(T, {alev: 45.8, blev: 36.64, slew: 1, awid: 50, bwid: 50, mode: 'CONT', cable: 'long', psu: Math.random() < .5 ? 'good' : 'bad'});
      Object.assign(S, {view: 'tran', i: 45.8, v: 12, ac: true, out: true}); O.tripped = false;
      panel(api); traces(api); labCard(api); B0(api); api.side(labSide(api)); labWire(api);
    },
    async go(api) {
      if (LAB.ran && LAB.pick != null) { T.psu = Math.random() < .5 ? 'good' : 'bad'; LAB.pick = null; }
      LAB.ran = true; LAB.live = true; LIVE = true; LAB.flags = []; api.side(labSide(api));
      const pct = Math.round(stepA() / RATED * 100), f = freq();
      if (pct !== 40) LAB.flags.push(`ตั้งขั้นกระชาก ${pct}% แต่ Intel ใช้ 40% ของกระแสพิกัด`);
      if (Math.abs(T.slew - 2.5) > .05) LAB.flags.push(`ตั้ง slew ${f1(T.slew)} A/µs แต่ PSU ทั่วไปใช้ 2.5 A/µs`);
      if (f < 50 || f > 1e4) LAB.flags.push(`ความถี่ ${f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : f.toFixed(0) + ' Hz'} อยู่นอกช่วง 50 Hz–10 kHz`);
      if (T.cable === 'long') LAB.flags.push('ใช้สายโหลดยาวและขั้วหลวม แรงดันที่จุ่มเพิ่มมาจากสาย ไม่ใช่จาก PSU');
      const [cx, cy] = FP(1.5, 0); api.chip(cx - 90, cy - 26, 'TRAN 1 แล้ว *TRG');
      try { for (let n = 0; n < 5; n++) { await lap(api); B0(api); } } finally { LAB.live = false; LIVE = false; }
      const r = resp(); api.chip(cx - 90, cy - 26, `ต่ำสุด ${f2(r.vmin)} V สูงสุด ${f2(r.vmax)} V`, r.ok ? '' : 'bad');
      api.side(labSide(api)); labWire(api);
    },
    side: api => labSide(api)
  }
});
}
