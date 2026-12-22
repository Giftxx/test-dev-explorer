/* เครื่องมือทดสอบสวิตช์ · หน้า 10 ทดสอบ PSU: ประสิทธิภาพ regulation ripple
   Facts: TestBench/handbook/summary5/p10_psu_eff.py (80 PLUS report of a 2200 W server PSU, Intel ATX PSU design guide,
   TI SLVA079, Teledyne LeCroy blog as cited there) + standard practice for any scope (AC coupling, V/div).
   Real computation: η = Pout ÷ Pin and heat = Pin − Pout from the 80 PLUS table, the +26 W from a 1 % drop,
   load regulation (ΔV ÷ 12 V) against the 11.20–12.60 V window, ripple p-p against 120 mV.
   The ripple pick-up numbers for a wrong scope setup are teaching samples (ตัวอย่าง). */
{
const E = TDX.api.esc;
let CT = 0, LIVE = false;
/* ---------- data from the page ---------- */
const R80 = [ // load %, Pin W, Pout W, η printed in the report, PF
  {p: 10, pin: 257, pout: 221, eta: 86.08, pf: .97}, {p: 20, pin: 482, pout: 442, eta: 91.78, pf: .99},
  {p: 50, pin: 1169, pout: 1105, eta: 94.55, pf: 1.0}, {p: 100, pin: 2367, pout: 2208, eta: 93.27, pf: 1.0}];
const VLO = 11.20, VHI = 12.60, RIP_MAX = 120;
/* ---------- state ---------- */
const S = {k: 2, pin: 1169, pout: 1105, at: 'conn', vlight: 12.10, vfull: 11.98, load: 50, bw: true, gnd: 'spring', caps: true, x10: false, ripple: 60, cust: false};
// sample model of what the scope shows (ตัวอย่าง): true ripple + pick-up from each wrong setting
const pick = (s = S) => ({bw: s.bw ? 0 : 70, gnd: s.gnd === 'long' ? 60 : 0, caps: s.caps ? 0 : 30, x10: s.x10 ? 35 : 0});
const reading = (s = S) => { const p = pick(s); return s.ripple + p.bw + p.gnd + p.caps + p.x10; };
const drop = load => .15 * load / 100;                                 // load-wire drop at the e-load posts, ตัวอย่าง
const vAt = (load, s = S) => { const v = s.vlight + (s.vfull - s.vlight) * (load - 10) / 90; return s.at === 'conn' ? v : v - drop(load); };
const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2);

/* ---------- scene ---------- */
let I, FP, SP;
const K = 44, X0 = 3, FY = 1.0, W = 6.5, H = 3.4, D0 = -2.4;
const LOOPS = {};
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;
const bez = (a, c1, c2, b, n = 26) => Array.from({length: n + 1}, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * b[j]); });
const dpath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
const ptAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const t = L[i] ? Math.min(1, d / L[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= L[i]; } return pts[0]; };
const hl = (api, id) => api.qa('.x410-hl').forEach(e => e.classList.toggle('on', !!id && (Array.isArray(id) ? id.includes(e.id) : e.id === id)));
const talking = () => !!document.querySelector('#teach li.now');
const hideDots = api => api.qa('.x410-dot').forEach(d => d.style.opacity = 0);

function panel(api) {
  api.q('#x410-pin').textContent = Math.round(S.pin) + ' W';
  api.q('#x410-pf').textContent = 'PF ' + (R80.find(r => r.p === S.load)?.pf ?? 1).toFixed(2);
  api.q('#x410-lv').textContent = f2(vAt(S.load)) + ' V';
  api.q('#x410-lw').textContent = Math.round(S.pout) + ' W';
  api.q('#x410-lm').textContent = `CC LOAD ${S.load}%`;
  api.q('#x410-dv').textContent = f2(vAt(S.load));
  api.q('#x410-dvl').textContent = S.at === 'conn' ? 'ที่ขั้วต่อ' : 'ที่ขั้วโหลด';
  // DMM red lead goes to the connector or to the e-load + post
  const d = LOOPS.dmm, tgt = S.at === 'conn' ? LOOPS.conn : LOOPS.post;
  api.q('#x410-dl').setAttribute('d', dpath(bez(d, [d[0] + 40, d[1] + 40], [tgt[0] - 60, tgt[1] + 60], tgt)));
  api.q('#x410-sbw').textContent = S.bw ? 'BW 20M' : 'BW FULL';
  api.q('#x410-sbw').classList.toggle('bad', !S.bw);
  api.q('#x410-spp').textContent = `p-p ${Math.round(reading())} mV`;
  api.q('#x410-spp').classList.toggle('bad', reading() > RIP_MAX);
  api.q('#x410-sx').textContent = S.x10 ? 'CH1 10X AC 20mV' : 'CH1 1X AC 20mV';
  api.q('#x410-glead').style.opacity = S.gnd === 'long' ? 1 : 0;
  api.q('#x410-gspr').style.opacity = S.gnd === 'long' ? 0 : 1;
  api.q('#x410-caps').style.opacity = S.caps ? 1 : .12;
  const heat = Math.min(1, (S.pin - S.pout) / 160);
  api.qa('.x410-heat').forEach(h => h.style.opacity = (.2 + .8 * heat).toFixed(2));
}
let PH = 0;
function trace(api) {                                                // scope trace in screen-local units: ripple + spikes + pick-up
  const p = pick(), amp = S.ripple / 20 * .22, n = 120, x0 = .25, x1 = 3.05, mid = 1.15;
  let pts = '';
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, ph = k / n * 6 * Math.PI + PH;
    let y = Math.sin(ph) * amp / 2;
    if (k % 20 === 3) y -= .18 * (1 + p.bw / 40); if (k % 20 === 4) y += .14 * (1 + p.bw / 40);
    y += (Math.random() - .5) * .02 * (p.bw / 10 + p.gnd / 12 + p.caps / 15 + p.x10 / 6);
    if (p.gnd) y += Math.sin(ph * 7.3) * .05;
    pts += `${x.toFixed(2)},${(mid + Math.max(-.85, Math.min(.85, y))).toFixed(3)} `;
  }
  api.q('#x410-tr').setAttribute('points', pts);
}
function lap(api, glow) {
  const ds = api.qa('.x410-dot'), ac = api.qa('.x410-acd'), waves = api.qa('.x410-heat'), fan = api.q('#x410-fan');
  const amps = S.pout / 2208, ms = Math.max(800, 2600 / Math.sqrt(amps + .1));
  ds.forEach(d => d.style.opacity = 1); ac.forEach(d => d.style.opacity = 1);
  return api.tween(ms, (e, k) => {
    ds.forEach((d, j) => api.at(d, ptAt(LOOPS.loop, (k + j / ds.length) % 1)));
    ac.forEach((d, j) => api.at(d, ptAt(LOOPS.ac, (k * 1.3 + j / ac.length) % 1)));
    PH += .12; trace(api);
    fan.setAttribute('transform', `translate(1.7 1.7) rotate(${(PH * 30 % 360).toFixed(1)})`);
    waves.forEach((w, j) => { const t = (PH * .05 + j / waves.length) % 1; w.setAttribute('transform', `translate(${(Math.sin(PH + j) * 3).toFixed(1)} ${(-t * 30).toFixed(1)})`); });
    glow?.(e, k);
  });
}
const KT = {};
async function turn(api, key, to, ms = 900, after) { const from = S[key], id = KT[key] = (KT[key] || 0) + 1; await api.tween(ms, e => { if (KT[key] === id) { S[key] = from + (to - from) * e; panel(api); after?.(); } }); if (KT[key] === id) { S[key] = to; panel(api); after?.(); } }
function setLoad(api, p) { const r = R80.find(x => x.p === p); S.load = p; if (r) { S.pin = r.pin; S.pout = r.pout; } panel(api); }
async function sweepTo(api, p, ms = 1500) { const r = R80.find(x => x.p === p); S.load = p; await Promise.all([turn(api, 'pin', r.pin, ms), turn(api, 'pout', r.pout, ms)]); }

/* ---------- card B: the PSU report being filled in ---------- */
let LOGGED = new Set();
function report(api) {
  LOGGED = new Set();
  api.cardB('ใบรายงาน PSU (รายงาน 80 PLUS)', 'วัดที่ 230 V', api.logTable(['โหลด', 'Pin', 'Pout', 'η', 'ร้อน'], 'ยังไม่มีจุดที่วัด'));
}
function logRow(api, r) { if (LOGGED.has(r.p)) return; LOGGED.add(r.p); api.log([r.p + '%', r.pin + ' W', r.pout + ' W', r.eta.toFixed(1) + '%', (r.pin - r.pout) + ' W']); }

/* ---------- card A per step ---------- */
const sl = (id, lab, min, max, step, val, show) => `<label class="x410-sl"><span>${lab}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><b>${show}</b></label>`;
const btns = (list, cur, attr) => list.map(([v, t]) => `<button data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('');
function card0(api) {
  const eta = S.pout / S.pin * 100, heat = S.pin - S.pout, p1 = 2208 / .923 - 2208 / .933;
  api.cardA('ประสิทธิภาพ η = Pout ÷ Pin', 'ลากค่าแล้วดูความร้อน', `${sl('x410-pi', 'Pin', 200, 2500, 1, S.pin, Math.round(S.pin) + ' W')}${sl('x410-po', 'Pout', 150, 2400, 1, Math.min(S.pout, S.pin), Math.round(S.pout) + ' W')}
    <div class="x410-ro"><div>η</div><div>${Math.round(S.pout)} ÷ ${Math.round(S.pin)} = <b>${eta.toFixed(1)}%</b></div><div>ความร้อนใน PSU</div><div>${Math.round(S.pin)} − ${Math.round(S.pout)} = <b>${Math.round(heat)} W</b></div></div>
    <div class="defs" style="padding-top:4px">${btns(R80.map(r => [r.p, `โหลด ${r.p}%`]), S.cust ? -1 : S.load, 'r0')}</div>
    <p class="defnote">ปุ่มด้านบนใส่ค่าจากรายงาน 80 PLUS จริง ถ้า η ตอนเต็มพิกัดตกจาก 93.3% เหลือ 92.3% Pin จะเพิ่มจาก ${(2208 / .933).toFixed(0)} เป็น ${(2208 / .923).toFixed(0)} W คือ<b>เพิ่มราว ${p1.toFixed(0)} W</b> ต่อ PSU หนึ่งตัว</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x410-pi') S.pin = Math.max(+e.target.value, S.pout); else if (id === 'x410-po') S.pout = Math.min(+e.target.value, S.pin); else return;
    S.cust = true; panel(api); card0(api); document.getElementById(id)?.focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-r0]'); if (!b) return; S.cust = false; setLoad(api, +b.dataset.r0); card0(api); };
}
function curve(sel) {
  const Wc = 300, Hc = 160, X = p => 40 + p * 2.4, Y = e => Hc - 24 - (e - 76) / 22 * (Hc - 40);
  let s = `<svg class="x410-ch" viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="กราฟประสิทธิภาพเทียบโหลด"><line class="ax" x1="40" y1="${Hc - 24}" x2="${Wc - 6}" y2="${Hc - 24}"/><line class="ax" x1="40" y1="${Hc - 24}" x2="40" y2="8"/>`;
  [80, 85, 90, 95].forEach(e => s += `<line class="gl" x1="40" y1="${Y(e)}" x2="${Wc - 6}" y2="${Y(e)}"/><text x="35" y="${Y(e) + 4}" text-anchor="end">${e}</text>`);
  s += `<line class="lim" x1="40" y1="${Y(80)}" x2="${Wc - 6}" y2="${Y(80)}"/><text x="${Wc - 8}" y="${Y(80) - 5}" text-anchor="end" class="r">เกณฑ์ 80 PLUS = 80%</text>`;
  s += `<polyline class="cv" points="${R80.map(r => `${X(r.p)},${Y(r.eta).toFixed(1)}`).join(' ')}"/>`;
  R80.forEach(r => s += `<circle class="pt ${r.p === sel ? 'on' : ''}" cx="${X(r.p)}" cy="${Y(r.eta).toFixed(1)}" r="${r.p === sel ? 7 : 4.5}"/><text x="${X(r.p)}" y="${Hc - 10}" text-anchor="middle">${r.p}%</text>`);
  return s + `<text x="44" y="14">η %</text></svg>`;
}
function card1(api) {
  const r = R80.find(x => x.p === S.load) || R80[2];
  api.cardA('อ่านรายงาน 80 PLUS', 'แตะจุดโหลดที่อยากดู', `${curve(r.p)}<div class="defs" style="padding-top:6px">${btns(R80.map(x => [x.p, `${x.p}%`]), r.p, 'r1')}</div>
    <div class="x410-ro"><div>Pin → Pout</div><div>${r.pin} → ${r.pout} W</div><div>η ที่รายงานพิมพ์</div><div><b>${r.eta.toFixed(2)}%</b> ${r.eta >= 80 ? api.res('ผ่าน 80%', 'ok') : api.res('ต่ำกว่า 80%', 'bad')}</div>
    <div>คิดจากตัวเลขในตาราง</div><div>${r.pout} ÷ ${r.pin} = ${(r.pout / r.pin * 100).toFixed(2)}%</div><div>power factor</div><div>${r.pf.toFixed(2)} ${r.pf >= .9 ? api.res('ตั้งแต่ 0.9', 'ok') : api.res('ต่ำกว่า 0.9', 'bad')}</div><div>ความร้อน</div><div><b>${r.pin - r.pout} W</b></div></div>
    <p class="defnote">ตัวเลขที่คิดเองอาจต่างจากรายงานเล็กน้อย เพราะรายงานคิดจากวัตต์ที่ยังไม่ปัดเศษ และไม่นับไฟของพัดลม</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-r1]'); if (!b) return; setLoad(api, +b.dataset.r1); card1(api); };
}
function card2(api) {
  const lo = vAt(10), hi = vAt(100), dv = Math.abs(lo - hi), pct = dv / 12 * 100, inWin = v => v >= VLO && v <= VHI;
  const ok = inWin(lo) && inWin(hi);
  const Wc = 300, Hc = 120, Y = v => 12 + (12.75 - v) / 1.7 * (Hc - 30), X = p => 40 + p * 2.4;
  const ch = `<svg class="x410-ch" viewBox="0 0 ${Wc} ${Hc}" role="img" aria-label="แรงดันที่ขั้วต่อเทียบกระแสโหลด"><rect class="win" x="40" y="${Y(VHI)}" width="${Wc - 46}" height="${Y(VLO) - Y(VHI)}"/>
    <text x="36" y="${Y(VHI) + 4}" text-anchor="end">12.60</text><text x="36" y="${Y(VLO) + 4}" text-anchor="end">11.20</text><text x="36" y="${Y(12) + 4}" text-anchor="end">12.00</text>
    <line class="cv" x1="${X(10)}" y1="${Y(lo)}" x2="${X(100)}" y2="${Y(hi)}"/><circle class="pt on" cx="${X(10)}" cy="${Y(lo)}" r="5"/><circle class="pt on" cx="${X(100)}" cy="${Y(hi)}" r="5"/>
    <text x="${X(10)}" y="${Hc - 4}" text-anchor="middle">10%</text><text x="${X(100)}" y="${Hc - 4}" text-anchor="middle">100%</text></svg>`;
  api.cardA('load regulation ที่ราง 12 V', 'ค่าแรงดันเป็นตัวอย่าง', `${ch}
    ${sl('x410-vl', 'V ที่ 10%', 11.0, 12.8, .01, S.vlight, f2(S.vlight) + ' V')}${sl('x410-vf', 'V ที่ 100%', 11.0, 12.8, .01, S.vfull, f2(S.vfull) + ' V')}
    <div class="defs" style="padding-top:2px">${btns([['conn', 'วัดที่ขั้วต่อ'], ['post', 'วัดที่ขั้ว e-load']], S.at, 'at')}</div>
    <div class="x410-ro"><div>ที่จุดวัดนี้</div><div>${f2(lo)} V → ${f2(hi)} V</div><div>ต่างกัน</div><div>${f2(dv)} V ÷ 12 V = <b>${pct.toFixed(1)}%</b></div><div>กรอบ Intel</div><div>${ok ? api.res('อยู่ใน 11.20–12.60 V', 'ok') : api.res('หลุดกรอบ', 'bad')}</div></div>
    <p class="defnote">${S.at === 'post' ? 'วัดที่ขั้ว e-load จึงมี<b>แรงดันตกในสายปนมา</b> (ตัวอย่าง 0.15 V ตอนเต็มพิกัด) ตัวเลขจึงดูแย่กว่าที่ PSU จ่ายจริง' : 'วัดที่ขั้วต่อตามแนวทางของ Intel ตัวเลขจึงเป็นของ PSU จริง ๆ แต่ละผู้ผลิตหารด้วยค่าต่างกัน ให้เทียบกับสูตรในสเปกของ DUT'}</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x410-vl') S.vlight = +e.target.value; else if (id === 'x410-vf') S.vfull = +e.target.value; else return; panel(api); card2(api); document.getElementById(id)?.focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-at]'); if (!b) return; S.at = b.dataset.at; panel(api); card2(api); };
}
function card3(api) {
  const p = pick(), r = reading(), parts = [['ripple จริงของ PSU', S.ripple], ['ไม่ได้เปิด BW limit', p.bw], ['สายกราวด์ยาว', p.gnd], ['ไม่ได้ใส่ตัวเก็บประจุ', p.caps], ['โพรบ 10:1 จมในสัญญาณรบกวน', p.x10]].filter(x => x[1]);
  api.cardA('ตั้งสโคปวัด ripple ราง 12 V', 'ค่าที่ปนเข้ามาเป็นตัวอย่าง', `<div class="x410-g"><span>BW limit</span><div class="defs">${btns([[1, '20 MHz'], [0, 'ปิด']], +S.bw, 'bw')}</div>
    <span>กราวด์</span><div class="defs">${btns([['spring', 'ground spring สั้น'], ['long', 'สายกราวด์ยาว']], S.gnd, 'gn')}</div>
    <span>ที่ขั้วต่อ</span><div class="defs">${btns([[1, '0.1 µF + 10 µF'], [0, 'ไม่ใส่']], +S.caps, 'cp')}</div>
    <span>โพรบ</span><div class="defs">${btns([[0, '1:1'], [1, '10:1']], +S.x10, 'xp')}</div></div>
    <div class="x410-stack">${parts.map(([n, v], i) => `<div class="${i ? 'add' : ''}"><span>${n}</span><b>${i ? '+' : ''}${v} mV</b></div>`).join('')}<div class="sum"><span>สโคปอ่านได้ p-p</span><b>${Math.round(r)} mV</b></div></div>
    <p class="defnote">เกณฑ์ราง 12 V คือไม่เกิน 120 mV p-p ${r > RIP_MAX ? (parts.length > 1 ? '<b class="x410-bad">ค่าเกินสเปกทั้งที่ PSU ดี</b> เพราะตั้งเครื่องวัดไม่ถูก' : '<b class="x410-bad">ค่าเกินสเปก</b>') : '<b>ผ่าน</b> และวัดด้วยวิธีที่ตัวเลขเชื่อได้'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.bw != null) S.bw = b.dataset.bw === '1'; else if (b.dataset.gn) S.gnd = b.dataset.gn; else if (b.dataset.cp != null) S.caps = b.dataset.cp === '1'; else if (b.dataset.xp != null) S.x10 = b.dataset.xp === '1'; else return;
    panel(api); card3(api);
  };
}
const CARDS = [card0, card1, card2, card3];
const B3 = api => api.cardB('จอสโคปตอนนี้', 'ราง 12 V ที่ขั้วต่อ', `<div class="x410-ro"><div>การตั้ง</div><div>${S.bw ? 'BW 20 MHz' : 'ไม่จำกัด BW'}, AC, ${S.x10 ? '10:1' : '1:1'}</div><div>กราวด์</div><div>${S.gnd === 'long' ? 'สายกราวด์ยาว' : 'ground spring สั้น'}</div><div>อ่านได้ p-p</div><div><b>${Math.round(reading())} mV</b> ${reading() > RIP_MAX ? api.res('เกิน 120 mV', 'bad') : api.res('ไม่เกิน 120 mV', 'ok')}</div></div>`);
const B2 = api => api.cardB('มิเตอร์ตอนนี้', S.at === 'conn' ? 'วัดที่ขั้วต่อ' : 'วัดที่ขั้ว e-load', `<div class="x410-ro"><div>โหลด</div><div>${S.load}%</div><div>แรงดันที่อ่านได้</div><div><b>${f2(vAt(S.load))} V</b></div><div>กรอบ</div><div>11.20–12.60 V</div></div>`);

/* ---------- lab: write the PSU report ---------- */
const TRUTH = [{n: 'ดี', vl: 12.10, vf: 11.98, rip: 60}, {n: 'ripple เกิน', vl: 12.08, vf: 11.96, rip: 150}, {n: 'แรงดันตกเกินกรอบ', vl: 12.05, vf: 11.10, rip: 70}];
const LAB = {c: 0, rows: [], pick: null, flags: [], ran: false, live: false};
function labCard(api) {
  api.cardA('ใบงาน: วัดราง 12 V ของ PSU แล้วตัดสินผ่านหรือไม่ผ่าน', 'PSU สุ่มมา ค่าเป็นตัวอย่าง', `<div class="x410-g">
    <span>จุดวัด V</span><div class="defs">${btns([['conn', 'ขั้วต่อ'], ['post', 'ขั้ว e-load']], S.at, 'at')}</div>
    <span>BW limit</span><div class="defs">${btns([[1, '20 MHz'], [0, 'ปิด']], +S.bw, 'bw')}</div>
    <span>กราวด์</span><div class="defs">${btns([['spring', 'spring สั้น'], ['long', 'สายยาว']], S.gnd, 'gn')}</div>
    <span>ตัวเก็บประจุ</span><div class="defs">${btns([[1, 'ใส่'], [0, 'ไม่ใส่']], +S.caps, 'cp')}</div>
    <span>โพรบ</span><div class="defs">${btns([[0, '1:1'], [1, '10:1']], +S.x10, 'xp')}</div></div>
    <p class="defnote">ตั้งเครื่องวัดให้ถูกก่อน แล้วกด <b>ไล่โหลด 10 ถึง 100%</b> ด้านล่าง ระบบจะจดแรงดันและ ripple ทุกจุดลงใบรายงาน จากนั้นตัดสินที่แผงด้านข้าง</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b || LAB.live) return;
    if (b.dataset.at) S.at = b.dataset.at; else if (b.dataset.bw != null) S.bw = b.dataset.bw === '1'; else if (b.dataset.gn) S.gnd = b.dataset.gn; else if (b.dataset.cp != null) S.caps = b.dataset.cp === '1'; else if (b.dataset.xp != null) S.x10 = b.dataset.xp === '1'; else return;
    panel(api); labCard(api);
  };
}
function labSide(api) {
  if (!LAB.ran) return `<div class="blk stepc"><h3><i>?</i>ทำใบรายงาน PSU</h3><p>PSU ตัวนี้สุ่มมาว่าดีหรือเสีย ให้ <b>ตั้งเครื่องวัดให้ถูกวิธี</b> แล้วไล่โหลด จากนั้นดูว่าแรงดันอยู่ในกรอบ 11.20–12.60 V และ ripple ไม่เกิน 120 mV p-p หรือไม่</p></div>
    <div class="blk"><div class="kv"><div>จุดวัด V</div><div>ที่ขั้วต่อ</div><div>สโคป</div><div>BW 20 MHz, ground spring, 0.1 µF + 10 µF</div></div></div>`;
  if (LAB.live) return '<div class="blk stepc"><h3><i>…</i>กำลังไล่โหลด</h3><p>ดูจอโหลด มิเตอร์ และสโคปไปพร้อมกัน</p></div>';
  const t = TRUTH[LAB.c], flags = LAB.flags.length ? `<div class="blk miss"><h4>วิธีวัดที่พลาดในรอบนี้</h4><ul>${LAB.flags.map(f => `<li>${E(f)}</li>`).join('')}</ul></div>` : '';
  if (LAB.pick == null) return `<div class="blk stepc"><h3><i>?</i>ตัดสินจากใบรายงาน</h3><p>ดูตารางในการ์ดด้านขวา แล้วเลือกผล</p></div>
    <div class="blk x410-pick">${['ผ่าน', 'ไม่ผ่าน: ripple เกิน', 'ไม่ผ่าน: แรงดันหลุดกรอบ'].map((x, i) => `<button data-pk="${i}">${x}</button>`).join('')}</div>`;
  const ok = LAB.pick === LAB.c;
  return `<div class="blk stepc"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตัดสินถูก' : 'ยังไม่ถูก'}</h3><p>PSU ตัวนี้ <b>${E(t.n)}</b> แรงดันจริงที่ขั้วต่อ ${f2(t.vl)} V ถึง ${f2(t.vf)} V และ ripple จริง ${t.rip} mV p-p${LAB.flags.length ? ' แต่วิธีวัดในรอบนี้ทำให้ตัวเลขในใบรายงานเชื่อไม่ได้' : ''}</p></div>${flags}
    <div class="blk"><p class="sample">กดปุ่ม <b>ไล่โหลด 10 ถึง 100%</b> อีกครั้งเพื่อทดสอบ PSU ตัวใหม่</p></div>`;
}
function labWire(api) {
  const s = document.getElementById('labside'); if (!s) return;
  s.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; LAB.pick = +b.dataset.pk; api.side(labSide(api)); labWire(api); };
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b4-10',
  title: 'ทดสอบ PSU: ประสิทธิภาพ regulation ripple',
  sub: 'ใบรายงาน PSU ต้องมีสามค่า คือประสิทธิภาพ regulation และ ripple ถ้า **วัดถูกวิธี** ตัวเลขจึงเชื่อได้',
  cap: 'ตัวเลข Pin Pout มาจากรายงาน 80 PLUS จริง ส่วนแรงดัน ripple และเครื่องมือในภาพเป็นตัวอย่าง',
  alt: 'ไฟ AC ผ่านเครื่องวัดกำลังเข้า PSU เซิร์ฟเวอร์ PSU จ่ายไฟให้โหลดอิเล็กทรอนิกส์ มิเตอร์วัดแรงดันที่ขั้วต่อ และสโคปแสดง ripple',
  view: [1040, 580],
  css: `
#scene .x410-face *{vector-effect:non-scaling-stroke}
#scene .x410-case.ft{fill:#4a5157}#scene .x410-case.fl{fill:#3a4045}#scene .x410-case.fr{fill:#2c3135}#scene .x410-case{stroke:#1b1f22}
#scene .x410-pnl{fill:#3a4045;stroke:#1b1f22}
#scene text.x410-brand{font:700 11px var(--mono);fill:#d9dee2}
#scene .x410-bez{fill:#1f2427;stroke:#111}#scene .x410-lcd{fill:#d7f0e3;stroke:#9cc9b5}
#scene text.x410-seg{font:700 24px var(--mono);fill:#1b3a2c}#scene text.x410-sm{font:600 12px var(--mono);fill:#1b3a2c}
#scene .x410-key{fill:#2a2f33;stroke:#111}#scene .x410-key.on{fill:#ffe680}#scene text.x410-kt{font:700 12px var(--mono);fill:#cfd6db}
#scene .x410-pad{fill:#5b636a;stroke:#222}#scene .x410-knob{fill:#c9ccd1;stroke:#555}
#scene .x410-slit{stroke:#16191b;stroke-width:3;stroke-linecap:round}
#scene .x410-inb{fill:#e8e2c9;stroke:#222}#scene text.x410-dk{font:700 11px var(--mono);fill:#1f2328}
#scene .x410-lamp{fill:#ffd23a;stroke:#111}#scene text.x410-lb{font:600 11px var(--mono);fill:#d9dee2}
#scene .x410-pr{fill:#d23a3a;stroke:#5a1010}#scene .x410-pb{fill:#202020;stroke:#000}#scene .x410-nut{fill:#c9a23a;stroke:#6a5210}
#scene .x410-psu.ft{fill:#d5d8dc}#scene .x410-psu.fl{fill:#b4b8bd}#scene .x410-psu.fr{fill:#9ca1a7}#scene .x410-psu{stroke:#5d6166}
#scene .x410-label{fill:#fbfbf8;stroke:#888}#scene text.x410-lt{font:700 10.5px var(--mono);fill:#222}
#scene .x410-pcb{fill:#1f6b3a;stroke:#0f3d20}
#scene .x410-wire{fill:none;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
#scene #x410-wr{stroke:#c42f2f}#scene #x410-wb{stroke:#1d1d1d}#scene .x410-acw{fill:none;stroke:#1d1d1d;stroke-width:4;stroke-linecap:round}
#scene .x410-dot{fill:var(--y);stroke:#8a6200;opacity:0}#scene .x410-acd{fill:#ff9a3a;stroke:#8a4a00;opacity:0}
#scene .x410-heat{fill:none;stroke:#ff7a2a;stroke-width:2.4;stroke-linecap:round}
#scene .x410-fanr{fill:#1b1f22;stroke:#000}#scene .x410-blade{fill:#59616a}
#scene .x410-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x410-hl.on{opacity:1}
#scene .x410-pm.ft{fill:#eceae4}#scene .x410-pm.fl{fill:#dcd9d1}#scene .x410-pm.fr{fill:#c4c0b6}#scene .x410-pm{stroke:#6d6a62}
#scene .x410-pmd{fill:#20262b;stroke:#111}#scene text.x410-pmt{font:700 17px var(--mono);fill:#f4c64e}#scene text.x410-pms{font:600 11px var(--mono);fill:#a8ecd0}
#scene text.x410-pml{font:700 10px var(--mono);fill:#3a3a3a}
#scene .x410-sc.ft{fill:#e9ebee}#scene .x410-sc.fl{fill:#d9dce1}#scene .x410-sc.fr{fill:#bfc3c9}#scene .x410-sc{stroke:#6b7079}
#scene .x410-scr{fill:#10181f;stroke:#333}#scene .x410-sgl{stroke:#2c3d36;stroke-width:1}
#scene #x410-tr{fill:none;stroke:#f4d03f;stroke-width:1.8;stroke-linejoin:round}
#scene .x410-lim{stroke:#ff8a8a;stroke-width:1.2;stroke-dasharray:4 3}
#scene text.x410-st{font:600 10px var(--mono);fill:#a8ecd0}#scene text.x410-st.bad{fill:#ff8a8a}#scene text.x410-sl{font:600 10px var(--mono);fill:#3a3f46}
#scene .x410-bnc{fill:#c9ccd1;stroke:#555}#scene .x410-sk{fill:#5d636b;stroke:#222}
#scene .x410-probe{fill:none;stroke:#222;stroke-width:3;stroke-linecap:round}
#scene .x410-gl{fill:none;stroke:#2a2a2a;stroke-width:2}
#scene .x410-hol{fill:#f2c230;stroke:#8a6a10;stroke-width:1.4}#scene .x410-dmmb{fill:#2b2f36}#scene .x410-dmmk{fill:#444;stroke:#111}
#scene .x410-dl{fill:#d7f0e3;stroke:#9cc9b5}#scene text.x410-dt{font:700 14px var(--mono);fill:#1b3a2c}#scene text.x410-dmml{font:600 10.5px var(--sans);fill:#e8e8e8}
#scene .x410-lead{fill:none;stroke:#d23a3a;stroke-width:2}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
#scene .x410-tag{font:600 12.5px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x410-ro{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 16px 10px;font-size:14px}
.x410-ro div{padding:6px 0;border-bottom:1px dashed var(--line2)}
.x410-ro div:nth-child(odd){font:500 12.5px var(--mono);color:var(--ink2)}
.x410-bad{color:var(--r)}
.x410-sl{display:grid;grid-template-columns:84px 1fr 84px;align-items:center;gap:10px;padding:6px 16px;font:500 13px var(--mono);color:var(--ink2)}
.x410-sl input{accent-color:var(--blue);width:100%}.x410-sl b{color:var(--ink);text-align:right;font:600 14px var(--mono)}
.x410-ch{display:block;width:calc(100% - 32px);margin:10px 16px 0;height:auto}
.x410-ch .ax{stroke:var(--ink2);stroke-width:1.2}.x410-ch text{font:500 11px var(--mono);fill:var(--ink2)}.x410-ch text.r{fill:var(--r)}
.x410-ch .gl{stroke:var(--line2);stroke-dasharray:3 4}.x410-ch .lim{stroke:var(--r);stroke-width:1.6;stroke-dasharray:6 4}
.x410-ch .cv{fill:none;stroke:var(--blue);stroke-width:3}.x410-ch .pt{fill:var(--blue);stroke:var(--pan);stroke-width:2}.x410-ch .pt.on{fill:var(--y)}
.x410-ch .win{fill:var(--gsoft);stroke:var(--g);stroke-dasharray:5 4}
.x410-g{display:grid;grid-template-columns:auto 1fr;align-items:center;padding:4px 0 0 16px;font:500 13px var(--mono);color:var(--ink2)}
.x410-g .defs{padding:5px 16px 5px 10px}
.x410-stack{margin:4px 16px 10px;border:1px solid var(--line)}
.x410-stack div{display:flex;justify-content:space-between;padding:6px 10px;font-size:14px;border-bottom:1px dashed var(--line2)}
.x410-stack div.add b{color:var(--r)}.x410-stack div.sum{background:var(--soft);border:0}.x410-stack b{font:600 14px var(--mono)}
.x410-pick{display:grid;gap:8px}
.x410-pick button{text-align:left;border:1px solid var(--line);background:var(--pan);padding:10px 12px;min-height:44px;font-size:14.5px}
.x410-pick button:hover{border-color:var(--blue)}
`,
  steps: [
    {t: 'ประสิทธิภาพ η = Pout ÷ Pin',
      p: 'ประสิทธิภาพ (`efficiency`) คือ **η = Pout ÷ Pin** วัดกำลัง AC ที่เข้า PSU และกำลัง DC ที่ออกทุกราง ส่วนต่างคือ **ความร้อนในตัว PSU** ตัวอย่างจากรายงาน 80 PLUS จริงของ PSU เซิร์ฟเวอร์ 2200 W ที่โหลด 50% คือ Pin 1169 W และ Pout 1105 W จึงได้ 94.5% และร้อน 64 W',
      say: ['บทนี้เราจะวัดสามค่าที่ใบรายงานของ PSU ต้องมี ค่าแรกคือประสิทธิภาพ หรือ efficiency',
        'ประสิทธิภาพบอกว่าไฟที่เข้า PSU ออกไปเป็นไฟที่ใช้งานได้กี่เปอร์เซ็นต์ เขียนเป็นสูตรว่าอีตาเท่ากับ Pout หารด้วย Pin',
        'ดูที่เครื่องวัดกำลังทางซ้าย มันวัดไฟ AC 230 โวลต์ที่เข้า PSU ได้ 1169 วัตต์ ค่านี้คือ Pin',
        'เราต้องใช้เครื่องวัดกำลัง เพราะไฟ AC มี power factor ถ้าเอาแรงดันคูณกระแสเฉย ๆ จะได้ค่าที่ไม่ถูก',
        'ส่วนจอของโหลดทางขวาบอกกำลัง DC ที่ออกจาก PSU ได้ 1105 วัตต์ ค่านี้คือ Pout',
        '1105 หารด้วย 1169 ได้ราว 94.5 เปอร์เซ็นต์ ส่วนที่หายไป 64 วัตต์กลายเป็นความร้อนในกล่อง PSU ดูไอร้อนที่ลอยออกมาจาก PSU',
        'ตัวเลขชุดนี้มาจากรายงาน 80 PLUS จริงของ PSU เซิร์ฟเวอร์ 2200 วัตต์ ที่วัดด้วยไฟ 230 โวลต์ และโหลดครึ่งหนึ่งของพิกัด',
        'สิ่งที่ต้องจำคือ ประสิทธิภาพเท่ากับ Pout หารด้วย Pin และไฟส่วนที่หายไปคือความร้อน'],
      kv: [['η', 'Pout ÷ Pin'], ['Pin', 'กำลัง AC ที่เข้า วัดด้วยเครื่องวัดกำลัง'], ['Pout', 'กำลัง DC ที่ออกรวมทุกราง'], ['โหลด 50%', '1105 ÷ 1169 = 94.5% และร้อน 64 W']],
      mis: ['วัด Pin ด้วยแค่ V × I ของไฟ AC ต้องใช้ **เครื่องวัดกำลัง** เพราะมี power factor', 'อ่านค่าก่อนที่ PSU และโหลดจะ **นิ่ง** ตัวเลขจึงแกว่ง'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'ป้ายของ PSU เซิร์ฟเวอร์ตัวนี้มีตรา 80 PLUS PLATINUM และตัวเลข 550W ตัวโตคือพิกัดกำลัง ซึ่งนับเป็นโหลด 100%'}],
      q: {q: 'Pin 1169 W และ Pout 1105 W ประสิทธิภาพเท่าไร', o: ['ราว 94.5%', 'ราว 105.8%', '64%'], a: 0, w: 'η = Pout ÷ Pin = 1105 ÷ 1169 ≈ 94.5% ส่วนต่าง 64 W คือความร้อนใน PSU'}},
    {t: 'อ่านรายงาน 80 PLUS',
      p: 'รายงาน 80 PLUS วัดที่โหลด 10, 20, 50 และ 100% **โหลดเบาประสิทธิภาพต่ำสุด** และโหลดกลางดีที่สุด 80 PLUS กำหนดว่าต้อง **ไม่ต่ำกว่า 80%** ทุกจุด และ power factor ตั้งแต่ 0.9 ตอนเต็มพิกัด PSU ตัวนี้ร้อนถึง 159 W',
      say: ['รายงาน 80 PLUS ไม่ได้วัดแค่จุดเดียว แต่วัดที่โหลด 10 20 50 และ 100 เปอร์เซ็นต์ของพิกัด',
        'ดูจอของโหลด เรากำลังไล่กำลังขึ้นทีละขั้น และใบรายงานด้านล่างจะเพิ่มแถวทีละจุด',
        'ที่โหลด 10 เปอร์เซ็นต์ Pin คือ 257 วัตต์ และ Pout คือ 221 วัตต์ ประสิทธิภาพจึงราว 86 เปอร์เซ็นต์ ซึ่งต่ำที่สุดในสี่จุด',
        'ที่โหลด 50 เปอร์เซ็นต์ได้ 94.5 เปอร์เซ็นต์ ซึ่งดีที่สุด ส่วนตอนเต็มพิกัดลดลงมาเหลือ 93.3 เปอร์เซ็นต์',
        'ตอนเต็มพิกัด ไฟหายไป 159 วัตต์ และกลายเป็นความร้อนในกล่องเล็ก ๆ พัดลมและ heatsink ของ PSU จึงสำคัญมาก',
        '80 PLUS กำหนดว่าประสิทธิภาพต้องไม่ต่ำกว่า 80 เปอร์เซ็นต์ทุกจุด และ power factor ต้องตั้งแต่ 0.9 ขึ้นไป',
        'ถ้าประสิทธิภาพตอนเต็มพิกัดตกจาก 93.3 เหลือ 92.3 เปอร์เซ็นต์ PSU ตัวเดียวจะกินไฟเพิ่มอีกราว 26 วัตต์',
        'สิ่งที่ต้องจำคือ โหลดเบาประสิทธิภาพแย่ที่สุด โหลดกลางดีที่สุด และทุกจุดต้องไม่ต่ำกว่าเกณฑ์'],
      kv: [['10%', '257 → 221 W และ η 86.1%'], ['50%', '1169 → 1105 W และ η 94.5%'], ['100%', '2367 → 2208 W, η 93.3% และร้อน 159 W'], ['เกณฑ์ 80 PLUS', 'η ไม่ต่ำกว่า 80% และ PF ตั้งแต่ 0.9']],
      mis: ['คิด η จากตัวเลขที่ปัดแล้วได้ไม่ตรงกับรายงานทุกหลัก เพราะรายงาน **คิดจากวัตต์ที่ยังไม่ปัดเศษ** และไม่นับไฟพัดลม'],
      photos: [{f: 'server_psu_pcb.jpg', t: 'แผ่น heatsink อะลูมิเนียมและขดลวดทองแดงบนบอร์ด PSU คือจุดที่ไฟส่วนที่หายไปกลายเป็นความร้อน ลมจากพัดลมจึงต้องเป่าผ่านตรงนี้'}],
      q: {q: 'ตามรายงานนี้ PSU มีประสิทธิภาพต่ำที่สุดที่โหลดเท่าไร', o: ['10%', '50%', '100%'], a: 0, w: 'ที่โหลด 10% η ราว 86.1% ต่ำกว่าทุกจุด เพราะโหลดเบาคือจุดที่ประสิทธิภาพแย่ที่สุด'}},
    {t: 'load regulation และ line regulation',
      p: '**load regulation** คือเปลี่ยนกระแสโหลดแล้วดูว่าแรงดันออกขยับเท่าไร (TI นิยามเป็น `ΔVo ÷ ΔIo`) ส่วน **line regulation** คือเปลี่ยนแรงดัน AC ขาเข้าแล้วดูแรงดันออก (`ΔVo ÷ ΔVi`) Intel ให้วัด **ที่ปลายขั้วต่อฝั่งโหลด** และราง 12 V ต้องอยู่ใน 11.20–12.60 V',
      say: ['ค่าที่สองคือ regulation หรือความนิ่งของแรงดันขาออก',
        'load regulation คือการเปลี่ยนกระแสของโหลด แล้วดูว่าแรงดันที่ PSU จ่ายออกมาขยับไปเท่าไร',
        'ส่วน line regulation คือการเปลี่ยนแรงดัน AC ที่เข้า PSU แล้วดูว่าแรงดันขาออกขยับไปเท่าไร',
        'ดูที่มิเตอร์ซึ่งวัดอยู่ที่ขั้วต่อของ PSU ตอนโหลด 10 เปอร์เซ็นต์อ่านได้ 12.10 โวลต์ ซึ่งเป็นค่าตัวอย่าง',
        'พอโหลดขึ้นไปถึง 100 เปอร์เซ็นต์ แรงดันลงมาที่ 11.98 โวลต์ ต่างกัน 0.12 โวลต์ หรือ 1 เปอร์เซ็นต์ของ 12 โวลต์',
        'คู่มือออกแบบ PSU ของ Intel ให้ราง 12 โวลต์อยู่ในช่วง 11.20 ถึง 12.60 โวลต์ ค่านี้จึงยังอยู่ในกรอบ',
        'Intel ให้วัดที่ปลายขั้วต่อฝั่งโหลด ถ้าย้ายสายมิเตอร์ไปวัดที่ขั้วของ e-load แบบที่เห็นตอนนี้ แรงดันที่ตกในสายจะปนมาด้วย ค่าที่อ่านจึงต่ำกว่าความจริง',
        'แต่ละผู้ผลิตคิดเปอร์เซ็นต์โดยหารด้วยค่าที่ต่างกัน จึงต้องเทียบกับสูตรในสเปกของ DUT ตัวนั้นเสมอ'],
      kv: [['load regulation', 'เปลี่ยนกระแสโหลด แล้วดู ΔVo ÷ ΔIo'], ['line regulation', 'เปลี่ยน V AC ขาเข้า แล้วดู ΔVo ÷ ΔVi'], ['ราง 12 V (Intel)', '11.20–12.60 V คือ +5% และ −7%'], ['ตัวอย่าง', '12.10 → 11.98 V ต่างกัน 0.12 V = 1.0%']],
      mis: ['วัดแรงดันที่ **ขั้ว e-load** แทนที่ขั้วต่อ จึงได้แรงดันตกในสายปนมาด้วย', 'สเปก PSU สวิตช์ของลูกค้าไม่ใช่ Intel ATX เสมอไป **ดูใบสเปกจริงและถามพี่ที่หน้างาน**'],
      photos: [{f: 'psu_module_pulled.jpg', t: 'ปลายด้านบนของ PSU คือขั้วต่อแผ่นทองที่ไฟออกไปหาระบบ จุดวัดแรงดันต้องอยู่ใกล้ขั้วต่อฝั่งนี้ ไม่ใช่ที่ขั้วของ e-load ซึ่งมีแรงดันตกในสายปนมา'}],
      q: {q: 'แรงดัน 12.10 V ที่โหลด 10% และ 11.98 V ที่ 100% ต่างกันกี่เปอร์เซ็นต์ของ 12 V', o: ['0.1%', '1.0%', '12%'], a: 1, w: 'ต่างกัน 0.12 V และ 0.12 ÷ 12 = 0.01 หรือ 1.0% ซึ่งยังอยู่ในกรอบ 11.20–12.60 V'}},
    {t: 'ripple และ noise วัดยังไง',
      p: 'Intel นิยาม ripple และ noise ว่าเป็นสัญญาณช่วง 10 Hz–20 MHz วัดด้วยสโคปที่ **จำกัดแบนด์วิดท์ 20 MHz** ใส่ตัวเก็บประจุ 0.1 µF กับ 10 µF ที่ขั้วต่อ และใช้ **ground spring สั้น** แทนสายกราวด์ยาว ราง 12 V ต้องไม่เกิน **120 mV p-p**',
      say: ['ค่าที่สามคือ ripple และ noise ซึ่งก็คือส่วนที่แรงดัน DC ไม่เรียบ แต่สั่นขึ้นลงอยู่ตลอดเวลา',
        'ดูที่จอสโคป ริ้วคลื่นช้า ๆ คือ ripple ส่วนเข็มแหลมที่โผล่ตอนวงจรสวิตช์คือ noise ค่าที่อ่านคือ p-p หรือจากยอดถึงก้น ซึ่งรวมทั้งสองอย่าง',
        'Intel นิยามว่าเป็นสัญญาณช่วง 10 เฮิรตซ์ถึง 20 เมกะเฮิรตซ์ เราจึงต้องเปิดการจำกัดแบนด์วิดท์ของสโคปไว้ที่ 20 เมกะเฮิรตซ์',
        'ตอนนี้ลองปิดการจำกัดแบนด์วิดท์ จะเห็นสัญญาณรบกวนความถี่สูงปนเข้ามา ค่าที่อ่านจึงโตขึ้นทั้งที่ PSU ยังเหมือนเดิม',
        'สายกราวด์ยาวของโพรบทำเป็นวงใหญ่ที่รับสัญญาณกวน วิธีใน Intel guide คือถอดออกแล้วใช้ ground spring สั้น ๆ ที่ขั้วต่อแทน',
        'ที่ขั้วต่อต้องใส่ตัวเก็บประจุเซรามิก 0.1 ไมโครฟารัด กับตัวเก็บประจุ 10 ไมโครฟารัด เพื่อแทนภาระของระบบจริง',
        'โพรบแบบ 10 ต่อ 1 ลดสัญญาณลง 10 เท่า ripple เล็ก ๆ จึงจมอยู่ในสัญญาณรบกวนของสโคปเอง',
        'เกณฑ์ของ Intel คือราง 12 โวลต์ต้องไม่เกิน 120 มิลลิโวลต์ p-p ส่วนราง 5 โวลต์และ 3.3 โวลต์ต้องไม่เกิน 50 มิลลิโวลต์'],
      kv: [['ช่วงที่วัด', '10 Hz–20 MHz จึงเปิด BW limit 20 MHz'], ['ที่ขั้วต่อ', '0.1 µF เซรามิก กับ 10 µF'], ['เกณฑ์ (Intel)', '12 V ไม่เกิน 120 mV p-p ส่วน 5 V และ 3.3 V ไม่เกิน 50 mV'], ['โพรบ 10:1', 'ลดสัญญาณ 10 เท่า ripple เล็กจึงจมในสัญญาณรบกวน']],
      mis: ['ลืมเปิด **BW limit 20 MHz** หรือใช้ **สายกราวด์ยาว** ripple จึงดูเกินสเปกทั้งที่ PSU ดี'],
      photos: [{f: 'scope_probe_x1x10.jpg', t: 'สายกราวด์ยาวกับปากคีบสีดำแบบในภาพไม่เหมาะกับการวัด ripple ต้องถอดออกแล้วใช้ ground spring สั้น ส่วนสวิตช์ X1 X10 บนด้ามคือตัวเลือกอัตราส่วนของโพรบ'},
        {f: 'scr_scope_digital.jpg', t: 'แถบด้านขวาของจอบอกการตั้งของแต่ละช่อง เช่น CH1 1X 1MΩ DC 2.00V/div ก่อนวัด ripple ต้องอ่านตรงนี้ว่าตั้งอัตราส่วนโพรบและ coupling ถูกแล้ว'}],
      q: {q: 'วัด ripple ราง 12 V ได้ 180 mV p-p โดยไม่ได้เปิด BW limit และใช้สายกราวด์ยาว ควรทำอะไร', o: ['สรุปว่า PSU เสีย', 'ตั้งสโคปและโพรบให้ถูกแล้ววัดใหม่', 'เพิ่ม V/div ให้ค่าดูเล็กลง'], a: 1, w: 'สองอย่างนี้ทำให้ค่าโตเกินจริง ต้องเปิด BW limit 20 MHz ใช้ ground spring แล้ววัดใหม่ก่อนตัดสิน'}}
  ],
  draw(api) {
    I = api.iso(K, 560, 168);
    const {box, text, P, cbox} = I, CX = K * .866, CY = K * .5, CZ = K * .72, M = (x, y) => `matrix(${CX.toFixed(3)} ${CY.toFixed(3)} 0 ${CZ.toFixed(3)} ${x.toFixed(1)} ${y.toFixed(1)})`;
    let s = I.grid(-8, 13, -4, 10, 2);
    /* e-load */
    s += box(X0, D0, 0, W, FY - D0, H, 'x410-case');
    const [rx, ry] = P(X0 + W, FY, H);
    s += `<g class="x410-face" transform="matrix(${CX.toFixed(3)} ${(-CY).toFixed(3)} 0 ${CZ.toFixed(3)} ${rx.toFixed(1)} ${ry.toFixed(1)})"><circle class="x410-fanr" cx="1.7" cy="1.7" r="1.15"/><g id="x410-fan" transform="translate(1.7 1.7)">${[0, 72, 144, 216, 288].map(a => `<path class="x410-blade" transform="rotate(${a})" d="M0 0 C .3 -.3 .9 -.4 1.0 -.1 C .8 .1 .4 .1 0 0"/>`).join('')}<circle r=".22" fill="#2b3035"/></g></g>`;
    const [ox, oy] = P(X0, FY, H);
    FP = (u, v) => P(X0 + u, FY, H - v);
    let f = `<rect class="x410-pnl" x="0" y="0" width="${W}" height="${H}"/>` + txt(.22, .3, 'DC ELECTRONIC LOAD', 'x410-brand', 'start');
    f += `<rect class="x410-bez" x=".2" y=".45" width="3.3" height="1.5" rx=".06"/><rect class="x410-lcd" x=".3" y=".55" width="3.1" height="1.3" rx=".04"/>`;
    f += txt(3.25, 1.0, '12.00 V', 'x410-seg', 'end', 'x410-lv') + txt(3.25, 1.48, '1105 W', 'x410-seg', 'end', 'x410-lw') + txt(.42, 1.75, 'CC LOAD 50%', 'x410-sm', 'start', 'x410-lm');
    ['CC', 'CV', 'CR', 'CP'].forEach((m, i) => { f += `<rect class="x410-key ${m === 'CC' ? 'on' : ''}" x="${3.75 + i * .66}" y=".52" width=".56" height=".42" rx=".05"/>` + txt(4.03 + i * .66, .8, m, 'x410-kt' + (m === 'CC' ? '" style="fill:#1f2328' : '')); });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) f += `<rect class="x410-pad" x="${3.75 + c * .44}" y="${1.15 + r * .38}" width=".36" height=".3" rx=".04"/>`;
    f += `<circle class="x410-knob" cx="5.75" cy="1.45" r=".36"/><circle class="x410-knob" cx="5.75" cy="1.45" r=".22"/>`;
    for (let k = 0; k < 8; k++) f += `<line class="x410-slit" x1=".35" y1="${2.2 + k * .14}" x2="3.35" y2="${2.2 + k * .14}"/>`;
    f += `<rect class="x410-inb" x="3.75" y="2.15" width="1.0" height=".46" rx=".06"/>` + txt(4.25, 2.46, 'INPUT', 'x410-dk') + `<circle class="x410-lamp" cx="4.25" cy="2.85" r=".1"/>` + txt(4.25, 3.2, 'ON', 'x410-lb');
    f += `<circle class="x410-pr" cx="5.3" cy="2.88" r=".27"/><circle class="x410-nut" cx="5.3" cy="2.88" r=".1"/><circle class="x410-pb" cx="6.05" cy="2.88" r=".27"/><circle class="x410-nut" cx="6.05" cy="2.88" r=".1"/>` + txt(5.68, 2.95, '+   −', 'x410-lb');
    f += `<rect class="x410-hl" id="x410-hlcd" x=".14" y=".4" width="3.42" height="1.6"/><rect class="x410-hl" id="x410-hpost" x="4.92" y="2.4" width="1.5" height=".9"/>`;
    s += `<g class="x410-face" transform="${M(ox, oy)}">${f}</g>`;
    for (let k = 0; k < 4; k++) { const [hx, hy] = P(X0 + 1.4 + k * 1.3, D0 + 1.6, H); s += `<path class="x410-heat" d="M${hx.toFixed(1)} ${(hy - 4).toFixed(1)} c -5 -5, 5 -9, 0 -14 c -5 -5, 5 -9, 0 -14"/>`; }
    s += text(X0 + W / 2, D0, H, 'e-load วัด Pout', 'nm', -40);
    /* power meter on the AC side */
    s += box(-6.2, 4.4, 0, 2.4, 1.5, 1.5, 'x410-pm');
    const [mx, my] = P(-6.2, 5.9, 1.5);
    s += `<g class="x410-face" transform="${M(mx, my)}"><rect class="x410-pmd" x=".15" y=".18" width="2.1" height=".86" rx=".05"/>${txt(2.1, .62, '1169 W', 'x410-pmt', 'end', 'x410-pin')}${txt(2.1, .94, 'PF 1.00', 'x410-pms', 'end', 'x410-pf')}${txt(.15, 1.36, 'POWER METER 230 V AC', 'x410-pml', 'start')}<rect class="x410-hl" id="x410-hpm" x=".05" y=".08" width="2.3" height="1.06"/></g>`;
    s += text(-5, 4.4, 1.5, 'เครื่องวัดกำลัง วัด Pin', 'nm', -16);
    /* PSU module on its adapter board */
    s += box(.7, 2.5, 0, 3.0, 2.6, .14, 'x410-pcb').replace(/class="(ft|fl|fr) x410-pcb"/g, 'class="x410-pcb"');
    s += box(-3.6, 3.0, .14, 4.4, 1.4, .9, 'x410-psu');
    for (let k = 0; k < 6; k++) s += I.line([-3.6, 3.15 + k * .2, .3], [-3.6, 3.15 + k * .2, .9], 'gl');
    s += cbox(-4.0, 3.4, .35, .4, .2, .35, '#e8eef4') + cbox(-3.9, 4.05, .3, .3, .12, .3, '#e2702a') + cbox(.8, 3.25, .14, .5, .9, .12, '#d4af37');
    s += I.poly([[-2.8, 3.2, 1.04], [-.4, 3.2, 1.04], [-.4, 4.2, 1.04], [-2.8, 4.2, 1.04]], 'x410-label') + text(-1.6, 3.7, 1.04, '12V 80 PLUS', 'x410-lt', 4);
    for (let k = 0; k < 3; k++) { const [hx, hy] = P(-1.2 + k * .9, 3.4, 1.04); s += `<path class="x410-heat" d="M${hx.toFixed(1)} ${(hy - 4).toFixed(1)} c -5 -5, 5 -9, 0 -14 c -5 -5, 5 -9, 0 -14"/>`; }
    const lug = (x, y) => cbox(x - .3, y - .3, .14, .6, .6, .22, '#d39b56');
    s += lug(3.1, 2.95) + lug(3.1, 4.4) + text(2.3, 2.55, .4, '+12V', 'x410-tag', -6) + text(2.2, 5.0, .3, 'GND', 'x410-tag', 12);
    // the two capacitors at the connector (0.1 µF ceramic + 10 µF)
    s += `<g id="x410-caps">${I.mlcc(1.7, 3.55, .14, {along: 'y', L: .7, W: .4, H: .3})}${cbox(2.3, 3.5, .14, .45, .45, .6, '#1d2433')}</g>`;
    s += text(-2.4, 3.0, 1.04, 'PSU ที่ทดสอบ', 'nm', -26);
    s += `<polygon class="x410-hl" id="x410-hpsu" points="${I.pts([[-3.8, 2.85, 1.1], [.9, 2.85, 1.1], [.9, 4.55, 1.1], [-3.8, 4.55, 1.1]])}"/>`;
    s += `<polygon class="x410-hl" id="x410-hconn" points="${I.pts([[1.5, 3.0, .2], [3.6, 3.0, .2], [3.6, 4.9, .2], [1.5, 4.9, .2]])}"/>`;
    /* AC cord: wall → meter → PSU inlet, DC load wires: + lug → + post, − post → GND lug */
    const wall = P(-8.5, 3.6, .1), mIn = P(-6.2, 5.0, .3), mOut = P(-3.8, 5.0, .3), inlet = P(-4.0, 3.5, .5);
    LOOPS.ac = [...bez(wall, [wall[0] + 30, wall[1] + 40], [mIn[0] - 30, mIn[1] + 10], mIn, 12), ...bez(mOut, [mOut[0] + 10, mOut[1] + 30], [inlet[0] - 20, inlet[1] + 30], inlet, 12)];
    s += `<path class="x410-acw" d="${dpath(LOOPS.ac.slice(0, 13))}"/><path class="x410-acw" d="${dpath(LOOPS.ac.slice(13))}"/>`;
    const a = P(3.1, 2.95, .36), b = P(3.1, 4.4, .36), pp = FP(5.3, 2.88), pn = FP(6.05, 2.88);
    LOOPS.red = bez(a, [a[0] + 60, a[1] + 40], [pp[0] - 80, pp[1] + 50], pp);
    LOOPS.black = bez(pn, [pn[0] - 30, pn[1] + 90], [b[0] + 120, b[1] + 50], b);
    LOOPS.loop = [...LOOPS.red, ...LOOPS.black];
    LOOPS.conn = P(2.75, 3.15, .36); LOOPS.post = [pp[0] - 4, pp[1] + 4];
    s += `<path class="x410-wire" id="x410-wr" d="${dpath(LOOPS.red)}"/><path class="x410-wire" id="x410-wb" d="${dpath(LOOPS.black)}"/>`;
    s += `<path class="x410-hl" id="x410-hwire" d="${dpath(LOOPS.red)}"/>`;
    /* oscilloscope in front */
    s += box(-2.8, 9.0, 0, 4.8, 1.6, 2.6, 'x410-sc');
    const [sx, sy] = P(-2.8, 10.6, 2.6);
    SP = (u, v) => P(-2.8 + u, 10.6, 2.6 - v);
    let g = `<rect class="x410-scr" x=".18" y=".18" width="3.0" height="1.98" rx=".04"/>`;
    for (let k = 1; k < 8; k++) g += `<line class="x410-sgl" x1="${(.25 + k * .35).toFixed(2)}" y1=".3" x2="${(.25 + k * .35).toFixed(2)}" y2="2.05"/>`;
    for (let k = 1; k < 6; k++) g += `<line class="x410-sgl" x1=".25" y1="${(.27 + k * .3).toFixed(2)}" x2="3.05" y2="${(.27 + k * .3).toFixed(2)}"/>`;
    g += `<line class="x410-lim" x1=".25" y1=".72" x2="3.05" y2=".72"/><line class="x410-lim" x1=".25" y1="1.58" x2="3.05" y2="1.58"/>`;
    g += `<polyline id="x410-tr" points=""/>` + txt(.28, .4, 'BW 20M', 'x410-st', 'start', 'x410-sbw') + txt(3.08, .4, 'p-p 60 mV', 'x410-st', 'end', 'x410-spp') + txt(.28, 2.02, 'CH1 1X AC 20mV', 'x410-st', 'start', 'x410-sx');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g += `<circle class="x410-sk" cx="${3.55 + c * .42}" cy="${.45 + r * .48}" r=".15"/>`;
    g += `<circle class="x410-bnc" cx="3.6" cy="2.2" r=".16"/><circle class="x410-bnc" cx="4.05" cy="2.2" r=".16"/>` + txt(3.6, 1.95, 'CH1', 'x410-sl') + txt(4.05, 1.95, 'CH2', 'x410-sl');
    g += `<rect class="x410-hl" id="x410-hscr" x=".1" y=".1" width="3.16" height="2.14"/><rect class="x410-hl" id="x410-hbw" x=".2" y=".2" width="1.0" height=".3"/>`;
    s += `<g class="x410-face" transform="${M(sx, sy)}">${g}</g>` + text(-.4, 10.6, 0, 'สโคปวัด ripple', 'nm', 22);
    // probe: from CH1 BNC to the connector, with spring or long ground lead
    const bnc = SP(3.6, 2.2), tip = P(2.95, 3.6, .36);
    s += `<path class="x410-probe" d="M${bnc[0].toFixed(1)} ${bnc[1].toFixed(1)} C ${(bnc[0] - 40).toFixed(1)} ${(bnc[1] + 50).toFixed(1)}, ${(tip[0] - 60).toFixed(1)} ${(tip[1] + 90).toFixed(1)}, ${tip[0].toFixed(1)} ${(tip[1] + 6).toFixed(1)}"/>`;
    s += `<path id="x410-glead" class="x410-gl" d="M${(tip[0] - 4).toFixed(1)} ${(tip[1] + 14).toFixed(1)} c -40 10, -50 60, -10 70 c 30 8, 50 -20, 40 -40"/><path id="x410-gspr" class="x410-gl" d="M${(tip[0] + 3).toFixed(1)} ${(tip[1] + 10).toFixed(1)} l 6 4 l -4 3 l 6 4"/>`;
    s += `<rect class="x410-hl" id="x410-hprobe" x="${(tip[0] - 60).toFixed(1)}" y="${(tip[1] - 10).toFixed(1)}" width="80" height="100" rx="8"/>`;
    /* handheld DMM measuring the 12 V rail */
    const [dx, dy] = P(7.6, 7.0, 0);
    LOOPS.dmm = [dx - 6, dy - 2];
    s += `<path id="x410-dl" class="x410-lead"/><polyline class="x410-lead" style="stroke:#222" points="${dx + 6},${dy - 2} ${(b[0] - 30).toFixed(1)},${(b[1] + 40).toFixed(1)} ${b[0].toFixed(1)},${(b[1] + 4).toFixed(1)}"/>`;
    s += `<g><rect x="${dx - 32}" y="${dy - 90}" width="64" height="92" rx="8" class="x410-hol"/><rect x="${dx - 27}" y="${dy - 85}" width="54" height="82" rx="5" class="x410-dmmb"/><circle cx="${dx}" cy="${dy - 30}" r="9" class="x410-dmmk"/><rect class="x410-dl" x="${dx - 24}" y="${dy - 82}" width="48" height="24" rx="3"/><text class="x410-dt" id="x410-dv" x="${dx}" y="${dy - 64}" text-anchor="middle">12.10</text><text class="x410-dmml" id="x410-dvl" x="${dx}" y="${dy - 8}" text-anchor="middle">ที่ขั้วต่อ</text></g>`;
    s += `<rect class="x410-hl" id="x410-hdmm" x="${dx - 38}" y="${dy - 96}" width="76" height="104" rx="10"/>`;
    for (let k = 0; k < 6; k++) s += `<circle class="x410-dot" r="5"/>`;
    for (let k = 0; k < 4; k++) s += `<circle class="x410-acd" r="4"/>`;
    return s;
  },
  init(api) { panel(api); trace(api); },
  before(api, k) {
    api.chip(null); hl(api, null); hideDots(api); Object.keys(KT).forEach(x => KT[x]++);
    Object.assign(S, {at: 'conn', vlight: 12.10, vfull: 11.98, bw: true, gnd: 'spring', caps: true, x10: false, ripple: 60, cust: false});
    setLoad(api, k === 2 ? 10 : k === 3 ? 100 : 50); trace(api);
    if (k === 0 || k === 1) { report(api); if (k === 0) logRow(api, R80[2]); }
    if (k === 2) B2(api); if (k === 3) B3(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const t0 = performance.now();
    do {
      const on = api.qa('.x410-hl.on');
      await lap(api, (e, kk) => { const w = Math.sin(kk * Math.PI * 2); on.forEach(h => h.style.strokeWidth = (3 + 1.6 * w).toFixed(2)); });
      if (!LIVE) api.q('#x410-pin').textContent = Math.round(S.pin + (Math.random() - .5) * 3) + ' W';
    } while (talking() || performance.now() - t0 < 2000);
    hideDots(api); api.qa('.x410-acd').forEach(d => d.style.opacity = 0); api.chip(null); hl(api, null);
    api.qa('.x410-hl').forEach(h => h.style.strokeWidth = '');
  },
  cue(api, k, i) {
    const tok = ++CT, live = () => tok === CT, go = f => f().catch(() => {});
    const [cx, cy] = FP(1.5, 0), chip = (t, c) => api.chip(cx - 90, cy - 26, t, c);
    const [mx, my] = I.P(-5, 5.9, 1.5), mchip = (t, c) => api.chip(mx - 60, my - 52, t, c);
    const [sx, sy] = SP(1.6, 0), schip = (t, c) => api.chip(sx - 80, sy - 22, t, c);
    const [px, py] = I.P(-1.4, 3, 1.1), pchip = (t, c) => api.chip(px - 70, py - 40, t, c);
    const after = (ms, f) => go(async () => { await api.sleep(ms); if (live()) f(); });
    if (k === 'lab') {
      if (i === 0) { hl(api, 'x410-hpsu'); pchip('PSU สุ่มมา ดีหรือเสีย'); go(async () => { while (api.mode === 'lab' && !LIVE) { await lap(api); if (!talking()) break; } }); }
      if (i === 1) { hl(api, ['x410-hdmm', 'x410-hscr']); schip('ตั้งจุดวัดและสโคปให้ถูกก่อน'); }
      if (i === 2) { hl(api, 'x410-hlcd'); chip('ไล่โหลด 10 ถึง 100%'); }
      if (i === 3) { hl(api, null); chip('ตัดสินผ่านหรือไม่ผ่านที่แผงด้านข้าง', 'may'); }
      return;
    }
    if (k === 0) {
      if (i === 0) { hl(api, 'x410-hpsu'); pchip('สามค่าในใบรายงาน PSU'); }
      if (i === 1) { hl(api, ['x410-hpm', 'x410-hlcd']); chip('η = Pout ÷ Pin'); }
      if (i === 2) go(async () => { hl(api, 'x410-hpm'); mchip('Pin 1169 W ที่ 230 V'); S.pin = 900; panel(api); await turn(api, 'pin', 1169, 1800); });
      if (i === 3) { hl(api, 'x410-hpm'); mchip('ไฟ AC มี power factor ใช้เครื่องวัดกำลัง', 'may'); }
      if (i === 4) go(async () => { hl(api, 'x410-hlcd'); chip('Pout 1105 W'); S.pout = 800; panel(api); await turn(api, 'pout', 1105, 1800); });
      if (i === 5) { hl(api, 'x410-hpsu'); pchip('1105 ÷ 1169 ≈ 94.5% ร้อน 64 W', 'may'); card0(api); }
      if (i === 6) { hl(api, ['x410-hpm', 'x410-hlcd']); chip('รายงาน 80 PLUS จริง PSU 2200 W โหลด 50%'); }
      if (i === 7) { hl(api, 'x410-hpsu'); pchip('ไฟที่หายไปคือความร้อน'); }
    }
    if (k === 1) {
      if (i >= 2) R80.forEach(r => logRow(api, r));
      if (i === 0) { hl(api, 'x410-hlcd'); chip('วัดที่ 10 20 50 100%'); report(api); setLoad(api, 10); }
      if (i === 1) go(async () => { report(api); for (const r of R80) { if (!live()) return; hl(api, 'x410-hlcd'); chip(`โหลด ${r.p}%`); await sweepTo(api, r.p, 1200); if (!live()) return; logRow(api, r); card1(api); await api.sleep(600); } });
      if (i === 2) go(async () => { hl(api, ['x410-hpm', 'x410-hlcd']); chip('10%: 221 ÷ 257 ≈ 86% ต่ำสุด', 'bad'); await sweepTo(api, 10, 1400); if (live()) card1(api); });
      if (i === 3) go(async () => { chip('50% ได้ 94.5% ดีที่สุด'); await sweepTo(api, 50, 1400); if (!live()) return; card1(api); await api.sleep(1400); if (!live()) return; chip('100% เหลือ 93.3%'); await sweepTo(api, 100, 1400); if (live()) card1(api); });
      if (i === 4) { setLoad(api, 100); card1(api); hl(api, 'x410-hpsu'); pchip('เต็มพิกัด ร้อน 159 W', 'bad'); }
      if (i === 5) { hl(api, 'x410-hpm'); mchip('η ไม่ต่ำกว่า 80% และ PF ตั้งแต่ 0.9'); }
      if (i === 6) go(async () => { hl(api, 'x410-hpm'); mchip('η 92.3% แทน 93.3% กินไฟเพิ่มราว 26 W', 'may'); await turn(api, 'pin', 2392, 1600); await api.sleep(1600); if (live()) await turn(api, 'pin', 2367, 1200); });
      if (i === 7) { hl(api, 'x410-hlcd'); chip('โหลดเบาแย่สุด โหลดกลางดีสุด'); }
    }
    if (k === 2) {
      if (i === 0) { hl(api, 'x410-hdmm'); chip('regulation คือความนิ่งของแรงดัน'); }
      if (i === 1) go(async () => { hl(api, 'x410-hlcd'); chip('load regulation เปลี่ยนกระแสโหลด'); await sweepTo(api, 100, 1600); if (!live()) return; await sweepTo(api, 10, 1600); B2(api); });
      if (i === 2) go(async () => { hl(api, 'x410-hpm'); mchip('line regulation เปลี่ยนแรงดัน AC ขาเข้า'); });
      if (i === 3) { setLoad(api, 10); B2(api); card2(api); hl(api, 'x410-hdmm'); chip('10%: 12.10 V ที่ขั้วต่อ'); }
      if (i === 4) go(async () => { hl(api, 'x410-hdmm'); await sweepTo(api, 100, 2200); if (!live()) return; B2(api); card2(api); chip('100%: 11.98 V ต่าง 0.12 V = 1.0%'); });
      if (i === 5) { hl(api, 'x410-hdmm'); chip('กรอบ Intel 11.20–12.60 V ยังอยู่ในกรอบ'); }
      if (i === 6) go(async () => { S.at = 'post'; panel(api); B2(api); card2(api); hl(api, ['x410-hdmm', 'x410-hpost']); chip('วัดที่ขั้ว e-load แรงดันตกในสายปนมา', 'bad'); await api.sleep(3400); if (!live()) return; S.at = 'conn'; panel(api); B2(api); card2(api); hl(api, ['x410-hdmm', 'x410-hconn']); chip('วัดที่ขั้วต่อตามแนวทาง Intel'); });
      if (i === 7) { S.at = 'conn'; panel(api); hl(api, 'x410-hconn'); chip('เทียบกับสูตรในสเปกของ DUT', 'may'); }
    }
    if (k === 3) {
      const upd = () => { panel(api); B3(api); card3(api); };
      if (i === 0) { hl(api, 'x410-hscr'); schip('แรงดัน DC ที่ไม่เรียบ'); }
      if (i === 1) { hl(api, 'x410-hscr'); schip('ripple คลื่นช้า noise เข็มแหลม อ่าน p-p'); }
      if (i === 2) { S.bw = true; upd(); hl(api, 'x410-hbw'); schip('10 Hz–20 MHz เปิด BW limit 20 MHz'); }
      if (i === 3) go(async () => { S.bw = false; upd(); hl(api, ['x410-hbw', 'x410-hscr']); schip('ปิด BW limit ค่าโตขึ้น PSU เหมือนเดิม', 'bad'); await api.sleep(3600); if (!live()) return; S.bw = true; upd(); });
      if (i === 4) go(async () => { S.gnd = 'long'; upd(); hl(api, 'x410-hprobe'); schip('สายกราวด์ยาวเป็นวงรับสัญญาณกวน', 'bad'); await api.sleep(3600); if (!live()) return; S.gnd = 'spring'; upd(); schip('ใช้ ground spring สั้นที่ขั้วต่อ'); });
      if (i === 5) go(async () => { S.caps = false; upd(); hl(api, 'x410-hconn'); await api.sleep(1200); if (!live()) return; S.caps = true; upd(); schip('0.1 µF กับ 10 µF ที่ขั้วต่อ'); });
      if (i === 6) go(async () => { S.x10 = true; upd(); hl(api, 'x410-hscr'); schip('โพรบ 10:1 ripple จมในสัญญาณรบกวน', 'may'); await api.sleep(3600); if (!live()) return; S.x10 = false; upd(); });
      if (i === 7) { Object.assign(S, {bw: true, gnd: 'spring', caps: true, x10: false}); upd(); hl(api, 'x410-hscr'); schip('12 V ไม่เกิน 120 mV p-p'); }
    }
  },
  lab: {
    name: 'ทำใบรายงาน PSU', run: 'ไล่โหลด 10 ถึง 100%',
    say: ['ในแล็บนี้มี PSU หนึ่งตัวที่สุ่มมาว่าดีหรือเสีย ให้ทำใบรายงานของราง 12 โวลต์',
      'ตั้งจุดวัดแรงดันของมิเตอร์ และตั้งสโคปกับโพรบให้ถูกวิธีก่อน',
      'จากนั้นกดไล่โหลดจาก 10 ถึง 100 เปอร์เซ็นต์ ระบบจะจดแรงดันและ ripple ทุกจุดลงใบรายงาน',
      'สุดท้ายให้ตัดสินว่าผ่านหรือไม่ผ่าน ถ้าวิธีวัดผิด ตัวเลขจะหลอกเรา และระบบจะบอกว่าพลาดตรงไหน'],
    photos: [{f: 'scope_probe_x1x10.jpg', t: 'โพรบสโคปมีสวิตช์ X1 X10 บนด้าม และสายกราวด์ยาวกับปากคีบสีดำ ก่อนวัด ripple ต้องเลือกให้ตรงกับที่ตั้งในสโคป และเปลี่ยนสายกราวด์เป็น ground spring'}],
    enter(api) {
      api.chip(null); hl(api, null); hideDots(api); CT++;
      Object.assign(LAB, {c: Math.floor(Math.random() * TRUTH.length), rows: [], pick: null, flags: [], ran: false, live: false});
      Object.assign(S, {at: 'post', bw: false, gnd: 'long', caps: false, x10: true, cust: false});
      const t = TRUTH[LAB.c]; Object.assign(S, {vlight: t.vl, vfull: t.vf, ripple: t.rip});
      setLoad(api, 10); trace(api); labCard(api);
      api.cardB('ใบรายงานราง 12 V', 'ยังไม่ได้วัด', api.logTable(['โหลด', 'V', 'ripple p-p'], 'กดไล่โหลดเพื่อเริ่มวัด'));
      api.side(labSide(api)); labWire(api);
    },
    async go(api) {
      if (LAB.ran && LAB.pick != null) { LAB.c = Math.floor(Math.random() * TRUTH.length); LAB.pick = null; const t = TRUTH[LAB.c]; Object.assign(S, {vlight: t.vl, vfull: t.vf, ripple: t.rip}); }
      LAB.ran = true; LAB.live = true; LIVE = true; LAB.flags = []; api.side(labSide(api));
      if (S.at !== 'conn') LAB.flags.push('วัดแรงดันที่ขั้ว e-load แรงดันที่ตกในสายจึงปนอยู่ในตัวเลข');
      if (!S.bw) LAB.flags.push('ไม่ได้เปิด BW limit 20 MHz สัญญาณรบกวนความถี่สูงจึงปนเข้ามาใน ripple');
      if (S.gnd === 'long') LAB.flags.push('ใช้สายกราวด์ยาว วงของสายรับสัญญาณกวน ripple จึงโตเกินจริง');
      if (!S.caps) LAB.flags.push('ไม่ได้ใส่ตัวเก็บประจุ 0.1 µF กับ 10 µF ที่ขั้วต่อ');
      if (S.x10) LAB.flags.push('ใช้โพรบ 10:1 ripple เล็ก ๆ จึงจมในสัญญาณรบกวนของสโคป');
      api.cardB('ใบรายงานราง 12 V', S.at === 'conn' ? 'วัด V ที่ขั้วต่อ' : 'วัด V ที่ขั้ว e-load', api.logTable(['โหลด', 'V', 'ripple p-p'], 'กำลังวัด'));
      const [cx, cy] = FP(1.5, 0), bg = (async () => { while (LAB.live) await lap(api); })(); bg.catch(() => {});
      try {
        for (const r of R80) {
          api.chip(cx - 90, cy - 26, `โหลด ${r.p}%`);
          await sweepTo(api, r.p, 1000); await api.sleep(500);
          const v = vAt(r.p), rp = Math.round(reading() + (Math.random() - .5) * 6), bad = v < VLO || v > VHI || rp > RIP_MAX;
          api.log([r.p + '%', f2(v) + ' V', rp + ' mV'], bad ? 'bad' : '');
        }
      } finally { LAB.live = false; LIVE = false; }
      api.chip(cx - 90, cy - 26, 'ดูใบรายงานแล้วตัดสิน', 'may');
      api.side(labSide(api)); labWire(api);
    },
    side: api => labSide(api)
  }
});
}
