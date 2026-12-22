/* เครื่องมือทดสอบ เล่ม 4 · หน้า 17 burn-in: ทำไมต้องเปิดนาน และ bathtub
   Facts: TestBench/handbook/summary5/p17_burnin.py (NIST e-Handbook period names, early failures last weeks to a few months at the
   customer, Weibull hazard is a power of gamma-1, Arrhenius AF with k = 8.617e-5 eV/K and Kelvin, 0.7 eV 25->55 C ~ 12x, 25->45 ~ 5.5x,
   NIST 0.5 eV -> 133x / 1.0 eV -> 17,597x 25->125 C at chip level, rack burn-in, JESD22-A108 qualification vs burn-in screen, ESPEC ESS).
   Real computation: Arrhenius AF and equivalent hours, Weibull hazard h(t) = (g/eta)(t/eta)^(g-1) and h(2t)/h(t) = 2^(g-1),
   a sample lot screened by equivalent hours (weak units with a sample Weibull g = 0.5, eta = 150 h, marked as a sample). */
{
const f1 = v => v.toFixed(1);
const K_EV = 8.617e-5;
const AF = (dH, t2, t1 = 25, kel = true) => Math.exp(dH / K_EV * (1 / (t1 + (kel ? 273.15 : 0)) - 1 / (t2 + (kel ? 273.15 : 0))));
const fmtAF = v => !isFinite(v) ? 'ไม่มีความหมาย' : v >= 1000 ? Math.round(v / 100) * 100 >= 1e6 ? v.toExponential(2) : (Math.round(v / 100) * 100).toLocaleString() : v >= 100 ? Math.round(v).toLocaleString() : v >= 10 ? v.toFixed(1) : v.toFixed(2);

/* ---------- the bathtub (concept picture, period names from NIST) ---------- */
const CH = {x0: 600, x1: 1020, y0: 86, y1: 296};   // chart box
const BI = .07;                                    // burn-in window as a share of the axis (concept)
const tub = t => Math.min(1.75, .085 / Math.sqrt(t + .002) + .3 + 1.3 * t ** 8);
const cx = t => CH.x0 + t * (CH.x1 - CH.x0), cy = h => CH.y1 - h / 1.85 * (CH.y1 - CH.y0);
const wb = (g, t) => g * Math.pow(Math.max(t, .015), g - 1);       // Weibull hazard with eta = 1
const wbY = (g, t) => CH.y1 - Math.min(3, wb(g, t)) / 3.1 * (CH.y1 - CH.y0);
const tubPts = () => Array.from({length: 121}, (_, i) => i / 120).map(t => `${f1(cx(t))},${f1(cy(tub(t)))}`).join(' ');
const wbPts = g => Array.from({length: 121}, (_, i) => .015 + i / 120 * .985).map(t => `${f1(cx(t))},${f1(wbY(g, t))}`).join(' ');

/* ---------- sample lot (ตัวอย่าง): 100 units, 6 weak ones with Weibull g = 0.5, eta = 150 h at 25 C ---------- */
const WEAK = [7, 23, 41, 58, 72, 96];
const LIFE = [.1, .25, .4, .55, .7, .85].map(u => 150 * Math.pow(-Math.log(1 - u), 1 / .5));   // equivalent field hours at 25 C
const LIMIT = 55;   // station document limit, sample only

/* ---------- scene ---------- */
let I;
const SP = (x, y, z = 0) => I.P(x, y, z);
const UNITS = [1.0, 2.7, 4.4, 6.1];   // z of each 1U box in the rack
let ph = 0, cur = 0, curOn = 0, curSpeed = .05, curMax = 1, gam = .5, showWb = 0, temp = 45, dH = .7, fans = 1, failU = -1, traffic = 1, hlOn = new Set(), lot = [];
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const hl = (...ids) => { hlOn = new Set(ids.map(i => 'x17h' + i)); };
const freshLot = () => Array.from({length: 100}, (_, i) => ({w: WEAK.includes(i), s: ''}));
function lotUI(api) { api.qa('.x17-u').forEach((r, i) => r.setAttribute('class', 'x17-u ' + (lot[i]?.s || ''))); }
function setWb(api, on) {
  showWb = on; api.q('#x17wb').style.opacity = on ? 1 : 0; api.q('#x17tub').style.opacity = on ? .18 : 1;
  api.q('#x17wb').setAttribute('points', wbPts(gam));
  api.q('#x17gl').textContent = on ? `Weibull γ = ${gam.toFixed(2)}: ${gam < .97 ? 'ลดลง' : gam > 1.03 ? 'เพิ่มขึ้น' : 'คงที่'}` : '';
  api.qa('.x17-zone').forEach(z => { z.style.opacity = on ? 0 : 1; });
}
function frame(api, dt) {
  ph += dt * .001;
  // time cursor rides the curve
  if (curOn) { cur += dt * .001 * curSpeed; if (cur > curMax) cur = curOn === 2 ? curMax : 0; }
  const g = api.q('#x17cur');
  g.style.opacity = curOn ? 1 : 0;
  const y = showWb ? wbY(gam, cur) : cy(tub(cur));
  g.querySelector('line').setAttribute('x1', f1(cx(cur))); g.querySelector('line').setAttribute('x2', f1(cx(cur)));
  g.querySelector('circle').setAttribute('cx', f1(cx(cur))); g.querySelector('circle').setAttribute('cy', f1(y));
  // fans on each unit spin
  api.qa('.x17-fan').forEach((f, i) => {
    const a = ph * 12 * fans + i, x = +f.dataset.x, yy = +f.dataset.y;
    f.setAttribute('x1', f1(x + 6 * Math.cos(a))); f.setAttribute('y1', f1(yy + 8 * Math.sin(a)));
    f.setAttribute('x2', f1(x - 6 * Math.cos(a))); f.setAttribute('y2', f1(yy - 8 * Math.sin(a)));
  });
  // traffic dots on the loopback cables
  api.qa('.x17-pk').forEach((d, i) => {
    const u = i % 4; if (!traffic || u === failU) { d.style.opacity = 0; return; }
    const path = api.q('#x17lb' + u), L = path.getTotalLength(), t = (ph * .5 + Math.floor(i / 4) * .5) % 1, p = path.getPointAtLength(t * L);
    api.at(d, [p.x, p.y]); d.style.opacity = 1;
  });
  // heat shimmer rising over the rack
  const hot = Math.max(0, Math.min(1, (temp - 25) / 40));
  api.qa('.x17-heat').forEach((w, i) => {
    const k = (ph * .35 + i / 3) % 1, x0 = +w.dataset.x, y0 = 70 - k * 50;
    w.setAttribute('points', Array.from({length: 9}, (_, j) => `${f1(x0 + j * 9)},${f1(y0 + 4 * Math.sin(ph * 5 + j + i))}`).join(' '));
    w.style.opacity = f1(hot * (1 - k));
  });
  // two clocks: one hour in the oven vs equivalent hours at 25 C (AF faster)
  const af = AF(dH, temp), hrs = ph * .5;
  rot(api.q('#x17hA'), hrs * 360 / 12); rot(api.q('#x17hB'), Math.min(af, 60) * hrs * 360 / 12);
  api.q('#x17afl').textContent = `เร็วกว่า ${fmtAF(af)} เท่า`;
  api.q('#x17tmp').textContent = `ในตู้ ${temp} °C`;
  api.qa('.x17-pl').forEach((l, i) => { l.style.opacity = Math.sin(ph * 6 + i) > -.3 ? 1 : .35; });
  api.qa('.x17-hl').forEach(h => { const on = hlOn.has(h.id); h.classList.toggle('on', on); if (on) h.style.strokeDashoffset = f1(-ph * 30); });
}
function rot(el, deg) { const c = el.dataset.c.split(','); el.setAttribute('transform', `rotate(${f1(deg % 360)},${c[0]},${c[1]})`); }
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const dt = (k - last) * ms; last = k; frame(api, dt); }); }
async function motion(api, cond = talking) { do { await ambient(api, 1500); await api.sleep(10); } while (cond()); }
function log2(api, lines) { api.qa('.x17-tl').forEach((t, i) => { t.textContent = lines[i] || ''; t.setAttribute('class', 'x17-tl' + (/FAIL|ตก/.test(lines[i] || '') ? ' bad' : '')); }); }
function unitFail(api, u) { failU = u; api.qa('.x17-unit').forEach((g, i) => g.classList.toggle('bad', i === u)); }
function reset(api) {
  cur = 0; curOn = 0; curSpeed = .05; curMax = 1; gam = .5; temp = 45; dH = .7; fans = 1; traffic = 1; hl(); lot = freshLot();
  unitFail(api, -1); setWb(api, 0); lotUI(api); log2(api, ['burn-in: 4 เครื่อง ทำงานจริง', '']); api.q('#x17ship').style.opacity = 1; frame(api, 0); api.chip(null);
}

/* ---------- cards ---------- */
let tSel = .03;
const zone = t => t < BI ? ['Early Failure (infant mortality)', 'อัตราเสียสูงแต่ลดลงเร็ว ช่วงที่ burn-in ตั้งใจให้จบในโรงงาน', 'bad'] : t < .72 ? ['Intrinsic', 'อัตราเสียราบ ๆ เครื่องส่วนใหญ่อยู่ช่วงนี้เกือบทั้งชีวิต', 'ok'] : ['Wearout', 'ของเริ่มสึก อัตราเสียเพิ่มขึ้น', 'may'];
function cardTub(api) {
  const z = zone(tSel);
  api.cardA('อ่าน bathtub', 'เลื่อนอายุของเครื่อง (ภาพแนวคิด)', `<label class="sl">อายุ <input id="x17t" type="range" min="0" max="1" step="0.005" value="${tSel}"> <b>${Math.round(tSel * 100)}% ของแกน</b></label>
    <div class="x17-pick"><b>${z[0]}</b><span>${z[1]}</span><span>${tSel < BI ? 'ยังอยู่ในหน้าต่าง burn-in ของโรงงาน' : 'หลังจุดส่งลูกค้า'} ${api.res(tSel < BI ? 'ในโรงงาน' : 'ที่ลูกค้า', tSel < BI ? 'may' : 'done')}</span></div>
    <p class="defnote">ที่ลูกค้า ช่วง Early Failure กินเวลาหลายสัปดาห์ถึงไม่กี่เดือน ส่วน burn-in ในโรงงานใช้ไม่กี่ชั่วโมง ชื่อช่วงตาม NIST</p>`);
  api.A.oninput = e => { if (e.target.id === 'x17t') { tSel = +e.target.value; cur = tSel; curOn = 0; api.q('#x17cur').style.opacity = 1; frame(api, 0); api.q('#x17cur').style.opacity = 1; cardTub(api); document.getElementById('x17t').focus(); } };
}
function miniWb(g) {
  const W = 300, H = 90, pts = Array.from({length: 61}, (_, i) => .02 + i / 60 * .98).map(t => `${f1(8 + t * (W - 16))},${f1(H - 6 - Math.min(3, wb(g, t)) / 3.1 * (H - 14))}`).join(' ');
  return `<svg class="x17-mini" viewBox="0 0 ${W} ${H}" role="img" aria-label="h(t) ของ Weibull"><line x1="8" y1="${H - 6}" x2="${W - 6}" y2="${H - 6}"/><line x1="8" y1="6" x2="8" y2="${H - 6}"/><polyline points="${pts}"/><text x="${W - 8}" y="${H - 10}" text-anchor="end">เวลา</text><text x="14" y="16">h(t)</text></svg>`;
}
function cardWb(api) {
  const r = Math.pow(2, gam - 1), v = gam < .97 ? ['ลดลง: ยังอยู่ช่วงเสียง่าย burn-in ช่วยได้', 'may'] : gam > 1.03 ? ['เพิ่มขึ้น: ของสึก อบเพิ่มยิ่งกินอายุ', 'bad'] : ['คงที่: แบบ exponential', 'ok'];
  api.cardA('Weibull γ (คำนวณจริง)', 'h(t) = γ t^(γ−1) เมื่อ η = 1', `<label class="sl">γ <input id="x17g" type="range" min="0.3" max="4" step="0.05" value="${gam}"> <b>${gam.toFixed(2)}</b></label>
    ${miniWb(gam)}
    <div class="x17-pick"><span>เวลาผ่านไปสองเท่า อัตราเสียเป็น 2^(γ−1) = <b>${r.toFixed(2)} เท่า</b></span><span>${api.res(v[0], v[1])}</span></div>`);
  api.A.oninput = e => { if (e.target.id === 'x17g') { gam = +e.target.value; setWb(api, 1); cardWb(api); document.getElementById('x17g').focus(); } };
}
let hrs = 8, kelvin = true;
function cardArr(api) {
  const af = AF(dH, temp, 25, kelvin), eq = hrs * af;
  api.cardA('Arrhenius (คำนวณจริง)', 'เทียบกับใช้งานที่ 25 °C', `<label class="sl">ΔH <input id="x17d" type="range" min="0.3" max="1.2" step="0.05" value="${dH}"> <b>${dH.toFixed(2)} eV</b></label>
    <label class="sl">อุณหภูมิอบ <input id="x17T" type="range" min="25" max="125" step="5" value="${temp}"> <b>${temp} °C</b></label>
    <label class="sl">ชั่วโมงที่อบ <input id="x17h" type="range" min="1" max="48" step="1" value="${hrs}"> <b>${hrs} ชม.</b></label>
    <div class="big">AF ≈ ${fmtAF(af)}<small> เท่า</small></div>
    <p class="defnote">อบ ${hrs} ชม. ที่ ${temp} °C ≈ ใช้งาน ${isFinite(eq) ? fmtAF(eq) : '-'} ชม. ที่ 25 °C${kelvin ? '' : ' (ผลนี้ผิด เพราะไม่ได้แปลงเป็นเคลวิน)'}</p>
    <div class="x17-f">AF = exp[(${dH.toFixed(2)} ÷ 8.617e-5) × (1/${kelvin ? '298.15' : '25'} − 1/${kelvin ? (temp + 273.15).toFixed(2) : temp})]</div>
    <div class="defs"><button data-k="1" aria-pressed="${kelvin}">แปลงเป็นเคลวินแล้ว</button><button data-k="0" aria-pressed="${!kelvin}">ลืมแปลง (ใช้ °C)</button>${temp > LIMIT ? api.res('เกินค่าในเอกสารสถานี (ตัวอย่าง)', 'bad') : ''}</div>`);
  api.A.oninput = e => {
    const id = e.target.id; if (!['x17d', 'x17T', 'x17h'].includes(id)) return;
    if (id === 'x17d') dH = +e.target.value; if (id === 'x17T') temp = +e.target.value; if (id === 'x17h') hrs = +e.target.value;
    cardArr(api); document.getElementById(id).focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { kelvin = b.dataset.k === '1'; cardArr(api); } };
}
const CMP = {cols: ['burn-in', 'ทดสอบ qualification', 'thermal cycling'], rows: [['ทำกับ', 'ทุกเครื่อง', 'ตัวอย่างจำนวนหนึ่ง', 'ทุกเครื่องหรือตัวอย่าง'], ['เป้า', 'คัดตัวอ่อนออก', 'พิสูจน์ว่าแบบทนพอ', 'เค้นจุดที่ยืดหดไม่เท่ากัน'], ['ส่งลูกค้า', 'ตัวที่ผ่าน', 'ไม่ส่ง', 'แล้วแต่แผน ถามพี่'], ['อ่านต่อ', 'หน้า 17', 'หน้า 17', 'หน้า 18']]};
let cSel = 0;
function cardCmp(api) {
  api.cardA('burn-in ไม่ใช่ qualification', 'กดเลือกงาน', `<div class="defs">${CMP.cols.map((c, i) => `<button data-c="${i}" aria-pressed="${i === cSel}">${c}</button>`).join('')}</div>
    <div class="x17-pick">${CMP.rows.map(r => `<span><small>${r[0]}</small> <b>${api.esc(r[cSel + 1])}</b></span>`).join('')}</div>
    <p class="defnote">${cSel === 1 ? 'JESD22-A108 ใช้ไฟกับความร้อนตามเวลาแบบเร่ง เพื่อรับรองชิปและเฝ้าความน่าเชื่อถือ' : cSel === 0 ? 'มาตรฐานเดียวกันบอกว่า stress ร้อนแบบสั้นที่เรียกว่า burn-in ใช้คัดของเสียช่วงแรกได้' : 'รายละเอียดอยู่หน้า 18'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cSel = +b.dataset.c; cardCmp(api); } };
}

/* ---------- lab: screen a sample lot ---------- */
const LO = {temp: 55, hrs: 8, dH: .7};
let labRes = null;
function labCard(api) {
  const af = AF(LO.dH, LO.temp), eq = LO.hrs * af;
  api.cardA('ตั้งตู้ burn-in', 'ค่าทั้งหมดเป็นตัวอย่าง', `<label class="sl">อุณหภูมิ <input id="x17lT" type="range" min="25" max="80" step="5" value="${LO.temp}"> <b>${LO.temp} °C</b>${LO.temp > LIMIT ? ' ' + api.res('เกินเอกสารสถานี', 'bad') : ''}</label>
    <label class="sl">ชั่วโมง <input id="x17lh" type="range" min="1" max="72" step="1" value="${LO.hrs}"> <b>${LO.hrs} ชม.</b></label>
    <div class="defs">${[.5, .7, 1.0].map(v => `<button data-d="${v}" aria-pressed="${LO.dH === v}">ΔH ${v.toFixed(1)} eV</button>`).join('')}</div>
    <p class="defnote">AF ≈ ${fmtAF(af)} เท่า อบ ${LO.hrs} ชม. ≈ ใช้งาน ${fmtAF(eq)} ชม. ที่ 25 °C ค่าในเอกสารสถานีของห้องทดลองนี้คือ ${LIMIT} °C (ตัวอย่าง)</p>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x17lT') LO.temp = +e.target.value; else if (id === 'x17lh') LO.hrs = +e.target.value; else return; temp = LO.temp; labCard(api); document.getElementById(id).focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-d]'); if (b) { LO.dH = +b.dataset.d; dH = LO.dH; labCard(api); } };
}
const labSide = api => `<div class="blk stepc"><h3><i>?</i>คัดล็อตตัวอย่าง 100 เครื่อง</h3><p>ล็อตนี้มีเครื่องอ่อน 6 เครื่องที่จะเสียเมื่อใช้งานเทียบเท่า ${LIFE.map(v => Math.round(v)).join(', ')} ชั่วโมงที่ 25 °C (สุ่มจาก Weibull γ = 0.5 ซึ่งเป็นค่าสมมติ) เครื่องอ่อนที่ชั่วโมงเทียบเท่าของการอบถึงก่อนจะเสียในโรงงาน</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้เริ่ม'}</div></div>
  <div class="blk"><p class="sample">ตัวเลขของล็อตเป็นแบบจำลองเพื่อดูแนวคิด อุณหภูมิ ชั่วโมง และจำนวนรอบจริง ทีมสินค้าเป็นคนกำหนด ถามพี่ที่หน้างาน</p></div>`;
function labEnter(api) {
  reset(api); temp = LO.temp; dH = LO.dH; labRes = null; labCard(api);
  api.cardB('log ของสถานี burn-in', 'ตัวอย่าง', api.logTable(['ชม. ที่อบ', 'ชม. เทียบเท่า', 'เหตุการณ์'], 'กด เริ่มอบ'));
  api.side(labSide(api));
}
async function labGo(api) {
  reset(api); temp = LO.temp; dH = LO.dH; labRes = null; api.side(labSide(api));
  api.cardB('log ของสถานี burn-in', 'ตัวอย่าง', api.logTable(['ชม. ที่อบ', 'ชม. เทียบเท่า', 'เหตุการณ์'], ''));
  const af = AF(LO.dH, LO.temp), eq = LO.hrs * af;
  if (LO.temp > LIMIT) {
    hl('rack'); log2(api, [`ตั้ง ${LO.temp} °C เกินเอกสาร (${LIMIT} °C)`, 'หยุด ไม่เริ่มอบ']); api.log(['0', '-', api.res('เกินค่าในเอกสารสถานี', 'bad')], 'bad');
    const [x, y] = SP(2.2, 1.5, 8.6); api.chip(x, y, 'เกินที่เครื่องรับได้: ของดีอาจเสียเอง', 'bad');
    await ambient(api, 2000);
    labRes = `<b class="bad">ไม่ควรเริ่มอบ</b> ${LO.temp} °C เกินค่าในเอกสารสถานีของห้องทดลองนี้ (${LIMIT} °C) การอบร้อนเกินที่เครื่องรับได้ทำให้ของดีเสียเอง ใช้ค่าจากเอกสารสถานีเท่านั้น`;
    api.side(labSide(api)); return;
  }
  curOn = 2; cur = 0; curMax = BI; curSpeed = 0; hl('rack');
  const steps = 60, caught = [];
  for (let k = 1; k <= steps; k++) {
    const h = LO.hrs * k / steps, e = h * af;
    cur = BI * k / steps;
    log2(api, [`อบแล้ว ${h.toFixed(1)} ชม. ที่ ${LO.temp} °C`, `เทียบเท่า ${fmtAF(e)} ชม. ที่ 25 °C`]);
    WEAK.forEach((u, j) => { if (!caught.includes(j) && LIFE[j] <= e) { caught.push(j); lot[u].s = 'bad'; lotUI(api); unitFail(api, j % 4); api.log([h.toFixed(1), fmtAF(e), api.res(`เครื่อง #${u + 1} เสีย`, 'bad')], 'bad'); log2(api, [`U${(j % 4) + 1} FAIL ชั่วโมง ${h.toFixed(1)}`, `เทียบเท่า ${fmtAF(e)} ชม.`]); } });
    await ambient(api, 110);
  }
  unitFail(api, -1);
  const esc = WEAK.map((u, j) => [u, j]).filter(([, j]) => !caught.includes(j));
  for (const [u] of esc) lot[u].s = 'esc';
  for (const l of lot) if (!l.s) l.s = 'ok';
  lotUI(api); curOn = 0;
  api.log([String(LO.hrs), fmtAF(eq), api.res(`ผ่าน ${100 - caught.length} ส่งลูกค้า`, 'ok')]);
  const escH = esc.map(([, j]) => Math.round(LIFE[j]));
  labRes = `AF ≈ <b>${fmtAF(af)}</b> เท่า อบ ${LO.hrs} ชม. เท่ากับใช้งานราว <b>${fmtAF(eq)} ชม.</b> ที่ 25 °C<br>
    <b class="ok">คัดออกในโรงงาน ${caught.length} เครื่อง</b> yield ล็อตนี้เหลือ ${100 - caught.length}%<br>
    ${esc.length ? `<b class="bad">หลุดไปเสียที่ลูกค้า ${esc.length} เครื่อง</b> ราวชั่วโมงใช้งานที่ ${escH.join(', ')} (${escH.map(v => (v / 24).toFixed(0)).join(', ')} วัน)` : '<b class="ok">ไม่มีเครื่องอ่อนหลุดไปถึงลูกค้า</b>'}<br>
    เครื่องดีทุกเครื่องถูกใช้อายุไปราว ${fmtAF(eq)} ชม. เทียบเท่า${eq > 2000 ? ' <b class="may">อบนานเกินช่วงเสียง่ายแล้ว ส่วนที่เกินคือการกินอายุที่ลูกค้าควรได้</b>' : ''}`;
  api.side(labSide(api));
}

/* ---------- cues ---------- */
const CUE = [
  [a => { curOn = 1; curSpeed = .06; hl('chart'); },
   a => { cur = 0; curOn = 1; curSpeed = .018; curMax = .2; hl('early'); a.chip(cx(.02), cy(1.5) - 8, 'Early Failure: สูงแต่ลดลงเร็ว', 'bad'); },
   a => { curMax = 1; curSpeed = .06; a.chip(cx(.1), cy(1.2), 'ถ้าไม่อบ: ช่วงนี้ไปเกิดที่ลูกค้า หลายสัปดาห์ถึงไม่กี่เดือน', 'may'); },
   a => { hl('bi', 'rack'); cur = 0; curMax = BI; curSpeed = .02; curOn = 1; a.chip(cx(0), cy(1.5) - 40, 'burn-in: ไม่กี่ชั่วโมงในโรงงาน', 'may'); },
   a => { curMax = 1; hl('ship'); WEAK.slice(0, 4).forEach(u => { lot[u].s = 'bad'; }); lotUI(a); a.chip(cx(BI) + 130, CH.y1 + 30, 'ส่งลูกค้าหลังหน้าต่าง burn-in'); a.log(['Early Failure', '4 เครื่องอ่อนเสียออก (ตัวอย่าง)', a.res('ในโรงงาน', 'ok')]); },
   a => { hl('mid'); cur = .3; curSpeed = .05; a.chip(cx(.35), cy(.3) - 30, 'Intrinsic ราบ ๆ / ขวาสุด Wearout สึก'); },
   a => { hl('bi', 'rack'); a.chip(cx(.3), CH.y0 + 6, 'เวลาและอุณหภูมิตั้งตามกลไกการเสียและสเปกลูกค้า', 'may'); }],
  [a => { gam = .5; setWb(a, 1); cardWb(a); curOn = 1; curSpeed = .08; a.chip(cx(.3), CH.y0 + 6, 'Weibull: γ บอกรูปร่างของอัตราเสีย'); },
   a => { fire((async () => { for (const g of [.5, .8, 1, 1.5, 2.5, 3.5, .5]) { gam = g; setWb(a, 1); cardWb(a); await a.sleep(700); } })()); a.log(['h(t)', 'พหุนามกำลัง γ − 1', 'NIST']); },
   a => { gam = .5; setWb(a, 1); cardWb(a); a.log(['γ = 0.5', 'ลดลง', a.res('burn-in ช่วยได้', 'may')]); a.chip(cx(.3), CH.y0 + 6, 'γ < 1 ลดลง: ช่วงเสียง่าย', 'may'); },
   a => { gam = 1; setWb(a, 1); cardWb(a); a.log(['γ = 1', 'คงที่', 'exponential']); a.chip(cx(.3), CH.y0 + 6, 'γ = 1 คงที่ (exponential)'); },
   a => { gam = 3; setWb(a, 1); cardWb(a); a.log(['γ = 3', 'เพิ่ม', a.res('ของสึก', 'bad')], 'bad'); a.chip(cx(.3), CH.y0 + 6, 'γ > 1 เพิ่ม: ของสึก อบเพิ่มยิ่งกินอายุ', 'bad'); },
   a => { gam = .5; setWb(a, 1); cardWb(a); a.log(['γ = 0.5, 2t', '2^(−0.5)', '0.71 เท่า']); cur = .2; curOn = 0; frame(a, 0); fire((async () => { for (let i = 0; i < 12; i++) { cur = i % 2 ? .4 : .2; frame(a, 0); await a.sleep(600); } })()); a.chip(cx(.3), CH.y0 + 6, 'เวลา 2 เท่า: อัตราเสียเหลือ 0.71 เท่า'); },
   a => { curOn = 1; a.chip(cx(.3), CH.y0 + 6, 'ทีม reliability ฟิต γ จากข้อมูลจริง'); }],
  [a => { hl('rack', 'clk'); temp = 45; dH = .7; cardArr(a); const [x, y] = SP(2.2, 1.5, 8.6); a.chip(x, y, 'ร้อนขึ้น: เวลาของกลไกการเสียเดินเร็วขึ้น'); },
   a => { hl('clk'); a.log(['สูตร', 'AF = exp[(ΔH ÷ k)(1/T1 − 1/T2)]', 'k = 8.617e-5']); },
   a => { kelvin = false; cardArr(a); a.log(['ใช้ °C', '1/25 − 1/55', a.res('ผิดมาก', 'bad')], 'bad'); fire(a.sleep(3500).then(() => { kelvin = true; cardArr(a); })); },
   a => { kelvin = true; temp = 55; dH = .7; hrs = 1; cardArr(a); hl('clk'); a.log(['55 °C', `0.7 eV: AF ≈ ${fmtAF(AF(.7, 55))}`, a.res('≈ 12 เท่า', 'ok')]); },
   a => { hrs = 1; cardArr(a); fire(a.sleep(2600).then(() => { temp = 45; cardArr(a); a.log(['45 °C', `0.7 eV: AF ≈ ${fmtAF(AF(.7, 45))}`, a.res('≈ 5.5 เท่า', 'ok')]); })); a.log(['1 ชม.', 'ที่ 55 °C ≈ 12 ชม. ที่ 25 °C', '']); },
   a => { temp = 125; dH = .5; cardArr(a); a.log(['125 °C', `0.5 eV: AF ≈ ${fmtAF(AF(.5, 125))}`, 'NIST ระดับชิป']); fire(a.sleep(2800).then(() => { dH = 1.0; cardArr(a); a.log(['125 °C', `1.0 eV: AF ≈ ${fmtAF(AF(1, 125))}`, a.res('ระดับชิป', 'may')]); })); },
   a => { temp = 55; dH = .7; cardArr(a); const [x, y] = SP(2.2, 1.5, 8.6); a.chip(x, y, 'ใช้ได้กับการเสียที่เร่งด้วยความร้อนเท่านั้น', 'may'); }],
  [a => { hl('rack'); traffic = 1; fans = 1; const [x, y] = SP(2.2, 1.5, 8.6); a.chip(x, y, 'ห้องหรือตู้ burn-in (อุ่น) เครื่องทำงานจริง'); },
   a => { hl('lb'); log2(a, ['traffic ผ่าน loopback ทุกเครื่อง', 'อ่านเซนเซอร์ พัดลมหมุน']); a.log(['U1–U4', 'traffic + เซนเซอร์ + พัดลม', 'ตลอดเวลาที่อบ']); },
   a => { hl('scr'); unitFail(a, 2); log2(a, ['U3 FAIL ชั่วโมง 6.2', 'port 2 FEC เพิ่ม']); a.log(['U3', 'ชั่วโมง 6.2', a.res('FAIL port 2 FEC เพิ่ม', 'bad')], 'bad'); },
   a => { hl('pop'); lot = freshLot(); WEAK.forEach(u => { lot[u].s = 'bad'; }); lot.forEach(l => { if (!l.s) l.s = 'ok'; }); lotUI(a); cSel = 0; cardCmp(a); a.chip(CH.x0 + 60, 474, 'ทุกเครื่อง: ผ่านส่งลูกค้า ตกไป debug'); },
   a => { cSel = 1; cardCmp(a); a.log(['qualification', 'ตัวอย่างจำนวนหนึ่ง', a.res('ไม่ส่งขาย', 'may')]); a.chip(cx(.3), CH.y0 + 20, 'JESD22-A108: รับรองชิป ไม่ใช่การคัด', 'may'); },
   a => { cSel = 0; cardCmp(a); a.log(['burn-in', 'stress ร้อนแบบสั้น', 'คัดของเสียช่วงแรก']); a.chip(cx(.3), CH.y0 + 20, 'ESPEC: ตู้ ESS ใช้ตัด infant mortality'); },
   a => { hl('rack'); unitFail(a, -1); const [x, y] = SP(2.2, 1.5, 8.6); a.chip(x, y, 'องศา ชั่วโมง รอบจริง: เอกสารสถานี ถามพี่', 'may'); }]
];

TDX.add({
  id: 'b4-17',
  title: 'burn-in: ทำไมต้องเปิดนาน และ bathtub',
  sub: 'เครื่องที่อ่อนมักเสียช่วงแรกของอายุ burn-in **ให้ช่วงเสียง่ายจบในโรงงาน** แทนที่จะไปเกิดที่ลูกค้า แต่ถ้าอบเกินหรือร้อนเกิน ก็กินอายุหรือทำของดีเสียเอง',
  cap: 'กราฟเป็นภาพแนวคิด ชื่อช่วงตาม NIST ล็อตและอุณหภูมิเป็นตัวอย่าง',
  alt: 'rack burn-in สี่เครื่องในห้องอุ่น มีสาย loopback พัดลม และจอ log ข้างกราฟ bathtub กับนาฬิกาสองเรือน',
  view: [1040, 580],
  css: `
#scene .x17-room{fill:light-dark(#fdf3df,#3a3216);stroke:var(--y);stroke-width:2;stroke-dasharray:8 6;opacity:.9}
#scene .x17-unit .p{fill:#101214;stroke:#555;stroke-width:.6}
#scene .x17-unit .led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.6}
#scene .x17-unit.bad .led{fill:#ff3b3b}
#scene .x17-unit .ring{fill:none;stroke:transparent;stroke-width:2.5}
#scene .x17-unit.bad .ring{stroke:var(--r);stroke-dasharray:6 4}
#scene .x17-lb{fill:none;stroke:#2e8fd8;stroke-width:3;stroke-linecap:round}
#scene .x17-pk{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x17-fanr{fill:#15181b;stroke:#666;stroke-width:1}
#scene .x17-fan{stroke:#9aa0a6;stroke-width:2.4;stroke-linecap:round}
#scene .x17-heat{fill:none;stroke:#e8772a;stroke-width:2;stroke-linecap:round}
#scene .x17-pl{fill:#3ddc84}
#scene .x17-hl{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x17-hl.on{opacity:1}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x17-ax{stroke:var(--ink);stroke-width:2;fill:none}
#scene #x17tub{fill:none;stroke:var(--r);stroke-width:3.2;transition:opacity .3s}
#scene #x17wb{fill:none;stroke:var(--blue);stroke-width:3.2;opacity:0}
#scene .x17-bi{fill:var(--ysoft);stroke:none}
#scene .x17-bil{stroke:var(--y);stroke-width:2;stroke-dasharray:6 5}
#scene #x17ship line{stroke:var(--g);stroke-width:2}#scene #x17ship text{fill:var(--g);font:600 12.5px var(--sans)}
#scene .x17-zone{font:600 12.5px var(--sans)}
#scene #x17cur line{stroke:var(--ink2);stroke-width:1.4;stroke-dasharray:3 3}
#scene #x17cur circle{fill:var(--y);stroke:#8a6200;stroke-width:1.5}
#scene #x17gl{font:600 13px var(--mono);fill:var(--blue)}
#scene .x17-u{fill:var(--soft);stroke:var(--line);stroke-width:1}
#scene .x17-u.ok{fill:var(--gsoft);stroke:var(--g)}#scene .x17-u.bad{fill:var(--r);stroke:var(--r)}#scene .x17-u.esc{fill:var(--y);stroke:#8a6200}
#scene .x17-clk circle{fill:var(--pan);stroke:var(--ink);stroke-width:2}
#scene .x17-clk line{stroke:var(--r);stroke-width:3;stroke-linecap:round}
#scene .x17-clk text{font:600 12px var(--sans)}
#scene #x17afl{font:600 13px var(--mono);fill:var(--r)}
#scene #x17tmp{font:700 14px var(--mono);fill:#c25a10;paint-order:stroke;stroke:var(--pan);stroke-width:4px}
#scene .x17-term rect.b{fill:#1f2427;stroke:#0d1013}#scene .x17-term rect.h{fill:#3a4045}
#scene .x17-term text{font:500 12.5px var(--mono);fill:#8fe0b9}#scene .x17-term text.bad{fill:#ff8080}#scene .x17-term text.t{font:600 12px var(--sans);fill:#cfd6dc}
#scene .x17-lg{font:500 12px var(--sans);fill:var(--ink2)}
.x17-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:4px;font-size:14px}
.x17-pick b{font:600 15px var(--sans);color:var(--blue)}.x17-pick small{color:var(--ink2);display:inline-block;min-width:64px}
.x17-mini{display:block;width:calc(100% - 32px);margin:0 16px 8px;height:auto;border:1px solid var(--line2);background:var(--soft)}
.x17-mini line{stroke:var(--ink2);stroke-width:1.2}.x17-mini polyline{fill:none;stroke:var(--blue);stroke-width:2.4}.x17-mini text{font:500 11px var(--sans);fill:var(--ink2)}
.x17-f{margin:0 16px 4px;padding:6px 10px;background:var(--soft);border:1px solid var(--line2);font:500 12.5px var(--mono);overflow-wrap:anywhere}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.big{font:600 28px/1.2 var(--mono);padding:6px 16px 0;color:var(--blue)}
.big small{font:500 14px var(--sans);color:var(--ink2)}
`,
  steps: [
    {t: 'bathtub แบบมีชื่อและเวลา',
      say: ['กราฟ bathtub หรือกราฟรูปอ่างอาบน้ำ บอกว่าอัตราการเสียของเครื่องเปลี่ยนไปอย่างไรตลอดอายุ ดูเส้นสีแดงทางขวา แกนนอนคืออายุ แกนตั้งคืออัตราเสีย',
        'ช่วงซ้ายสุด NIST เรียกว่า Early Failure Period หรือ infant mortality อัตราเสียสูงตอนเริ่ม แต่ลดลงเร็ว ดูจุดสีเหลืองที่ไหลลงตามเส้นช่วงต้น',
        'ถ้าปล่อยเครื่องออกไปทั้งอย่างนั้น ช่วงเสียง่ายนี้จะไปเกิดที่ลูกค้า และกินเวลาหลายสัปดาห์ถึงไม่กี่เดือน',
        'burn-in คือการเปิดไฟและให้ความร้อนกับเครื่องในโรงงานเป็นเวลาไม่กี่ชั่วโมง เพื่อให้เครื่องที่อ่อนเสียออกมาก่อน ดูแถบสีเหลืองทางซ้ายของกราฟ และ rack ทางซ้ายที่กำลังอบเครื่องอยู่',
        'เราส่งเครื่องให้ลูกค้าตรงเส้นสีเขียว ซึ่งอยู่หลังหน้าต่าง burn-in ดูสี่เหลี่ยมเล็กสีแดงในกลุ่มเครื่องตัวอย่าง นี่คือเครื่องอ่อนที่ถูกคัดออกในโรงงาน',
        'ช่วงกลางชื่อ Intrinsic อัตราเสียราบเกือบทั้งชีวิต เครื่องส่วนใหญ่อยู่ช่วงนี้ ส่วนช่วงขวาชื่อ Wearout คือช่วงที่ของเริ่มสึก อัตราเสียจึงเพิ่มขึ้น',
        'จำไว้ว่าเวลาและอุณหภูมิของ burn-in ต้องตั้งตามกลไกการเสียและสเปกของลูกค้า ไม่ใช่ตั้งตามความรู้สึก'],
      p: 'ช่วงซ้ายของ bathtub ชื่อ **Early Failure Period** หรือ infant mortality อัตราเสีย **สูงแต่ลดลงเร็ว** และที่ลูกค้ากินเวลา **หลายสัปดาห์ถึงไม่กี่เดือน** burn-in ใช้ไฟและความร้อนคัดเครื่องที่อ่อนให้เสียออกมาในโรงงาน ช่วงกลางชื่อ **Intrinsic** ช่วงขวาชื่อ **Wearout**',
      photos: [{f: 'bga_package_section.jpg', t: 'ภาพตัดชิป BGA ลูกบัดกรีกลมที่เรียงอยู่ใต้ตัวชิปคือจุดที่ความร้อนกับการใช้งานไปเค้น'}],
      kv: [['Early Failure', 'สูงแต่ลดลงเร็ว ที่ลูกค้ากินเวลาหลายสัปดาห์ถึงไม่กี่เดือน'], ['Intrinsic', 'ราบ ๆ เกือบทั้งอายุใช้งาน'], ['Wearout', 'ของเริ่มสึก อัตราเสียเพิ่ม'], ['burn-in ในโรงงาน', 'ไม่กี่ชั่วโมง แล้วส่งลูกค้า']],
      mis: ['คิดว่าอบนานขึ้นดีเสมอ ถ้าเลยช่วงเสียง่ายไปแล้ว อบต่อคือ **กินอายุ** ที่ลูกค้าควรได้'],
      q: {q: 'burn-in ตั้งใจให้เครื่องที่อ่อนเสียในช่วงไหนของ bathtub', o: ['Early Failure', 'Intrinsic', 'Wearout'], a: 0, w: 'ช่วง Early Failure อัตราเสียสูงแต่ลดลงเร็ว burn-in จึงเร่งให้ช่วงนี้จบในโรงงาน'}},
    {t: 'Weibull γ บอกว่าอยู่ช่วงไหน',
      say: ['ทีม reliability อธิบายรูปร่างของอัตราเสียด้วยการกระจายแบบ Weibull ซึ่งมีค่าหนึ่งชื่อ γ ที่บอกว่าเส้นลดลง คงที่ หรือเพิ่มขึ้น',
        'NIST บอกว่าอัตราเสียของ Weibull เป็นพหุนามกำลัง γ ลบหนึ่ง ดูเส้นสีน้ำเงินบนกราฟที่เปลี่ยนรูปตามค่า γ',
        'ถ้า γ น้อยกว่าหนึ่ง อัตราเสียลดลงตามเวลา แปลว่ายังอยู่ช่วงเสียง่าย และ burn-in ช่วยได้',
        'ถ้า γ เท่ากับหนึ่ง อัตราเสียคงที่ ซึ่งคือแบบ exponential เหมือนช่วงกลางของอ่าง',
        'ถ้า γ มากกว่าหนึ่ง อัตราเสียเพิ่มขึ้น แปลว่าของกำลังสึก การอบเพิ่มยิ่งกินอายุ',
        'ลองคิดเป็นตัวเลข ถ้า γ เท่ากับ 0.5 พอเวลาผ่านไปเป็นสองเท่า อัตราเสียจะเหลือราว 0.71 เท่าของเดิม เพราะสองยกกำลังลบครึ่งเท่ากับ 0.71',
        'ค่า γ จริงต้องฟิตจากข้อมูลจริง ซึ่งเป็นงานของทีม reliability หน้าที่ของเราคืออ่านความหมายของมันให้ออก'],
      p: 'NIST: อัตราเสียของ Weibull เป็นพหุนามกำลัง **γ − 1** ค่า **γ < 1 อัตราเสียลดลง** แปลว่ายังอยู่ช่วงเสียง่าย burn-in ช่วยได้ γ = 1 คงที่ (exponential) และ γ > 1 อัตราเสียเพิ่ม คือของสึก',
      kv: [['γ < 1', 'ลดลง: ช่วงเสียง่าย'], ['γ = 1', 'คงที่: exponential'], ['γ > 1', 'เพิ่ม: ของสึก อบเพิ่มยิ่งกินอายุ'], ['ใครฟิต γ', 'ทีม reliability จากข้อมูลจริง']],
      mis: ['เห็น γ > 1 แล้วยังเพิ่มชั่วโมงอบ ทั้งที่ของกำลัง **สึก**'],
      q: {q: 'ฟิตข้อมูลได้ γ = 0.6 แปลว่าอะไร', o: ['อัตราเสียลดลง ยังอยู่ช่วงเสียง่าย', 'อัตราเสียคงที่', 'ของสึกแล้ว'], a: 0, w: 'γ น้อยกว่า 1 ทำให้กำลัง γ − 1 ติดลบ อัตราเสียจึงลดลงตามเวลา'}},
    {t: 'Arrhenius: ร้อนแล้วเวลาเดินเร็วขึ้น',
      say: ['ความร้อนทำให้กลไกการเสียหลายแบบเกิดเร็วขึ้น เหมือนเวลาของเครื่องเดินเร็วขึ้น สูตรที่ใช้คำนวณว่าเร็วขึ้นกี่เท่าชื่อ Arrhenius',
        'ตัวเลขที่ได้เรียกว่า AF หรือ acceleration factor คำนวณจาก ΔH ซึ่งเป็นพลังงานของกลไกการเสียในหน่วยอิเล็กตรอนโวลต์ หารด้วยค่าคงที่ k แล้วคูณกับผลต่างของหนึ่งส่วนอุณหภูมิทั้งสองค่า',
        'อุณหภูมิในสูตรต้องเป็นเคลวินเสมอ คือองศาเซลเซียสบวก 273 ถ้าลืมแปลง ผลจะผิดไปมาก ดูตัวเลขในการ์ดตอนที่ลืมแปลง',
        'ตัวอย่างจากหน้า 17 คือ ΔH 0.7 อิเล็กตรอนโวลต์ จาก 25 ไป 55 องศา ได้ประมาณ 12 เท่า ดูนาฬิกาสองเรือนใต้ rack เข็มของเรือนขวาหมุนเร็วกว่าเรือนซ้ายราว 12 เท่า',
        'แปลว่าอบหนึ่งชั่วโมงที่ 55 องศา เท่ากับใช้งานสิบสองชั่วโมงที่ 25 องศา และถ้าอบที่ 45 องศาจะได้ราว 5.5 เท่า',
        'NIST ยกตัวอย่างว่าจาก 25 ไป 125 องศา กลไกที่ ΔH 0.5 เร็วขึ้น 133 เท่า และถ้า ΔH 1.0 จะเร็วขึ้นราวหนึ่งหมื่นเจ็ดพันหกร้อยเท่า แต่ตัวเลขนี้คิดที่ระดับชิป เครื่องทั้งตัวอบได้ไม่ร้อนขนาดนั้น',
        'สูตรนี้ใช้ได้กับการเสียที่เร่งด้วยความร้อนเท่านั้น อาการอื่นอย่างสายหลวมไม่เป็นไปตามสูตรนี้ และ ΔH ต่างกันตามกลไกการเสีย จึงใช้เลขเดียวกับทุกอาการไม่ได้'],
      p: '**AF = exp[(ΔH ÷ k) × (1/T1 − 1/T2)]** โดย k = 8.617e-5 eV/K และอุณหภูมิเป็น **เคลวิน** ตัวอย่าง ΔH 0.7 eV จาก 25 ไป 55 °C ได้ราว **12 เท่า** คืออบ 1 ชั่วโมงเท่ากับใช้งาน 12 ชั่วโมง สูตรนี้ใช้ได้กับการเสียที่เร่งด้วยความร้อนเท่านั้น',
      photos: [{f: 'bga_package_section.jpg', t: 'ความร้อนเร่งกลไกการเสียที่ระดับชิปและลูกบัดกรีแบบนี้ ตัวเลขหลักร้อยหลักหมื่นของ NIST จึงคิดที่ระดับชิป'}],
      kv: [['k', '8.617e-5 eV/K'], ['เคลวิน', '°C + 273'], ['0.7 eV, 25 → 55 °C', 'ราว 12 เท่า'], ['NIST 25 → 125 °C', '0.5 eV = 133 เท่า, 1.0 eV = 17,597 เท่า (ระดับชิป)']],
      mis: ['ลืมแปลง °C เป็น **เคลวิน** ในสูตร Arrhenius', 'เอา AF ระดับชิป (133 เท่า, 17,597 เท่า) มาพูดกับเครื่องทั้งตัว'],
      q: {q: 'ΔH 0.7 eV อบที่ 55 °C นาน 2 ชั่วโมง เท่ากับใช้งานที่ 25 °C ราวกี่ชั่วโมง', o: ['2 ชั่วโมง', '12 ชั่วโมง', '24 ชั่วโมง'], a: 2, w: 'AF ราว 12 เท่า อบ 2 ชั่วโมงจึงเท่ากับ 2 × 12 = 24 ชั่วโมง'}},
    {t: 'burn-in ทั้งเครื่อง และการคัด',
      say: ['burn-in ระดับทั้งเครื่องทำใน rack ที่อยู่ในห้องหรือตู้ที่อุ่น เครื่องเปิดไฟและทำงานจริงตลอดเวลาที่อบ',
        'ดูสายสีฟ้าที่วนจากพอร์ตหนึ่งไปอีกพอร์ตหนึ่ง นี่คือสาย loopback เครื่องวิ่ง traffic ผ่านสายนี้ อ่านเซนเซอร์ และพัดลมหมุนตลอด',
        'สถานีเก็บ log ของทุกเครื่องพร้อมกัน ดูจอทางซ้ายล่าง จอบอกว่าเครื่อง U3 ตกที่ชั่วโมง 6.2 และพอร์ต 2 มีค่า FEC เพิ่มขึ้น',
        'burn-in ทำกับทุกเครื่อง เครื่องที่ผ่านจึงส่งลูกค้า ส่วนเครื่องที่ตกไป debug แปลว่า yield ลดลงบ้าง แต่แลกกับการไม่ไปเสียที่ลูกค้า',
        'อย่าสับสนกับการทดสอบ qualification ตามมาตรฐาน JESD22-A108 ซึ่งใช้ไฟกับความร้อนแบบเร่งเพื่อรับรองชิปและเฝ้าความน่าเชื่อถือ ทำกับตัวอย่างจำนวนหนึ่ง และของที่ผ่าน qualification ไม่ได้ส่งขาย',
        'มาตรฐานเดียวกันบอกว่า stress ร้อนแบบสั้นที่เรียกกันว่า burn-in ใช้คัดของเสียช่วงแรกได้ และ ESPEC เขียนว่าตู้ ESS ใช้ตัด infant mortality ของสินค้า',
        'ส่วนอุณหภูมิ จำนวนชั่วโมง และจำนวนรอบจริง ทีมสินค้าเป็นคนกำหนด ให้ใช้ค่าจากเอกสารสถานีและถามพี่ที่หน้างาน'],
      p: 'burn-in ระดับทั้งเครื่องเปิดไฟ วิ่ง traffic ผ่าน loopback อ่านเซนเซอร์ และพัดลมหมุน **ตลอดเวลาที่อบ** โดยทำกับ **ทุกเครื่อง** เพื่อคัดตัวอ่อนออก ต่างจาก qualification ตาม JESD22-A108 ที่ทำกับตัวอย่างเพื่อพิสูจน์ว่าแบบทนพอ',
      photos: [{f: 'server_rack.jpg', t: 'ตู้ rack วางเครื่องซ้อนหลายชั้น ต่อไฟและสายข้อมูลทุกเครื่อง ภาพนี้เป็นห้อง server ไม่ใช่ตู้ burn-in'}],
      kv: [['burn-in', 'ทุกเครื่อง คัดตัวอ่อน ตัวที่ผ่านส่งลูกค้า'], ['qualification', 'ตัวอย่างจำนวนหนึ่ง พิสูจน์แบบ ไม่ส่งขาย'], ['thermal cycling', 'เค้นจุดที่ยืดหดไม่เท่ากัน (หน้า 18)'], ['ค่าจริง', 'ทีมสินค้ากำหนด **ถามพี่ที่หน้างาน**']],
      mis: ['เรียก qualification ว่า burn-in ทั้งที่ของที่ผ่าน qualification **ไม่ได้ส่งขาย**', 'ตั้งอุณหภูมิเกินที่เครื่องรับได้ ทำของดีให้เสียเอง ใช้ค่าจากเอกสารสถานีเท่านั้น', 'ซ่อมเครื่องที่ตกแล้วส่งต่อเลย ต้องอบซ้ำไหม **ถามพี่ที่หน้างาน**'],
      q: {q: 'ข้อไหนถูกเกี่ยวกับ burn-in', o: ['ทำกับตัวอย่างไม่กี่เครื่อง', 'ทำกับทุกเครื่อง และเครื่องที่ผ่านส่งลูกค้า', 'ของที่ผ่านไม่ได้ส่งขาย'], a: 1, w: 'burn-in คือการคัดทุกเครื่อง ส่วนการทำกับตัวอย่างแล้วไม่ส่งขายคือ qualification'}}
  ],
  draw(api) {
    I = api.iso(26, 236, 226);
    const {poly, fy, fx, text, path, cbox, P} = I;
    let s = I.grid(-6, 12, -4, 10);
    const hlp = (id, pts) => `<polygon class="x17-hl" id="x17h${id}" points="${pts}"/>`;
    // warm room outline on the floor
    s += poly([[-2.2, -1.6, 0], [6.6, -1.6, 0], [6.6, 5.2, 0], [-2.2, 5.2, 0]], 'x17-room');
    s += text(2.2, 5.4, 0, 'ห้องหรือตู้ burn-in (อุ่น)', 'sb', 22);
    // rack frame
    s += cbox(0, 0, 0, .25, .25, 8, '#3a3f45') + cbox(4.2, 0, 0, .25, .25, 8, '#3a3f45') + cbox(0, 2.75, 0, .25, .25, 8, '#3a3f45') + cbox(4.2, 2.75, 0, .25, .25, 8, '#3a3f45');
    s += cbox(0, 0, 7.8, 4.45, 3, .2, '#3a3f45');
    // PDU strip
    s += cbox(-.5, 2.2, .4, .3, .5, 6.6, '#e8e4dc');
    for (let k = 0; k < 4; k++) { const [x, y] = P(-.5, 2.7, 1.5 + k * 1.7); s += `<circle class="x17-pl" r="2.6" cx="${f1(x)}" cy="${f1(y)}"/>`; }
    s += text(-.4, 2.7, 7.4, 'PDU', 'sb', -6);
    // four 1U switches with QSFP ports on the front (y = 3), fans on the side, loopback cables
    UNITS.forEach((z, u) => {
      let g = cbox(.25, .3, z, 3.95, 2.7, .9, '#2c3035');
      for (let p = 0; p < 6; p++) g += fy(3.0, .7 + p * .55, 1.1 + p * .55, z + .2, z + .62, 'p');
      g += `<circle class="led" r="2.4" cx="${f1(P(.45, 3, z + .45)[0])}" cy="${f1(P(.45, 3, z + .45)[1])}"/>`;
      for (let f = 0; f < 3; f++) { const [x, y] = P(4.2, .7 + f * .8, z + .45); g += `<ellipse class="x17-fanr" cx="${f1(x)}" cy="${f1(y)}" rx="6.5" ry="9"/><line class="x17-fan" data-x="${f1(x)}" data-y="${f1(y)}"/>`; }
      g += `<polygon class="ring" points="${I.pts([[.25, 3, z], [4.2, 3, z], [4.2, 3, z + .9], [.25, 3, z + .9]])}"/>`;
      s += `<g class="x17-unit" id="x17u${u}">${g}</g>`;
      const [ax, ay] = P(1.15, 3.0, z + .25), [bx, by] = P(2.25, 3.0, z + .25);
      s += `<path class="x17-lb" id="x17lb${u}" d="M${f1(ax)},${f1(ay)} C${f1(ax - 4)},${f1(ay + 26)} ${f1(bx - 4)},${f1(by + 26)} ${f1(bx)},${f1(by)}"/>`;
      s += text(-.2, 3.2, z + .5, `U${u + 1}`, 'nm', 4);
    });
    s += hlp('rack', I.pts([[-.6, -.4, 0], [4.9, -.4, 0], [4.9, 3.4, 0], [-.6, 3.4, 0]]));
    s += hlp('lb', I.pts([[.4, 3.05, 1], [2.6, 3.05, 1], [2.6, 3.05, 7], [.4, 3.05, 7]]));
    s += text(4.4, 1.6, 7.4, 'พัดลม', 'sb', -10);
    for (let k = 0; k < 3; k++) s += `<polyline class="x17-heat" data-x="${f1(190 + k * 40)}" points=""/>`;
    s += `<text id="x17tmp" x="425" y="372" text-anchor="middle"></text>`;
    // station log screen
    s += `<g class="x17-term" transform="translate(10,446)"><rect class="b" width="300" height="76" rx="6"/><rect class="h" width="300" height="22" rx="6"/><text class="t" x="10" y="15">จอสถานีเก็บ log</text>${[0, 1].map(i => `<text class="x17-tl" x="12" y="${44 + i * 20}"></text>`).join('')}</g>`;
    s += hlp('scr', '6,442 314,442 314,526 6,526');
    // two clocks: oven hour vs equivalent field hours
    const clk = (id, x, y, t) => `<g class="x17-clk"><circle cx="${x}" cy="${y}" r="30"/>${[0, 1, 2, 3].map(k => `<line x1="${x}" y1="${y - 26}" x2="${x}" y2="${y - 22}" style="stroke:var(--ink);stroke-width:2" transform="rotate(${k * 90},${x},${y})"/>`).join('')}<line id="${id}" data-c="${x},${y}" x1="${x}" y1="${y}" x2="${x}" y2="${y - 24}"/><text x="${x}" y="${y + 48}" text-anchor="middle">${t}</text></g>`;
    s += clk('x17hA', 380, 440, 'ในตู้') + clk('x17hB', 470, 440, 'เทียบที่ 25 °C');
    s += `<text id="x17afl" x="425" y="394" text-anchor="middle"></text>`;
    s += hlp('clk', '340,354 510,354 510,500 340,500');
    // bathtub chart
    s += `<rect class="x17-bi" x="${CH.x0}" y="${CH.y0}" width="${f1(cx(BI) - CH.x0)}" height="${CH.y1 - CH.y0}"/><line class="x17-bil" x1="${f1(cx(BI))}" y1="${CH.y0}" x2="${f1(cx(BI))}" y2="${CH.y1}"/>`;
    s += `<text class="x17-lg" x="${CH.x0 + 4}" y="${CH.y0 + 14}">burn-in</text>`;
    s += `<polyline class="x17-ax" points="${CH.x0},${CH.y0 - 10} ${CH.x0},${CH.y1} ${CH.x1 + 6},${CH.y1}"/>`;
    s += `<text class="x17-lg" x="${CH.x0 - 8}" y="${CH.y0 - 16}" text-anchor="start">อัตราเสีย</text><text class="x17-lg" x="${CH.x1}" y="${CH.y1 + 18}" text-anchor="end">อายุ</text>`;
    s += `<polyline id="x17tub" points="${tubPts()}"/><polyline id="x17wb" points=""/>`;
    s += `<text class="x17-zone" x="${f1(cx(.1))}" y="${f1(cy(1.1))}" style="fill:var(--r)">Early Failure</text><text class="x17-zone" x="${f1(cx(.4))}" y="${f1(cy(.3) - 12)}" text-anchor="middle" style="fill:var(--ink2)">Intrinsic</text><text class="x17-zone" x="${f1(cx(.9))}" y="${f1(cy(1.45))}" text-anchor="end" style="fill:var(--ink2)">Wearout</text>`;
    s += `<g id="x17ship"><line x1="${f1(cx(BI))}" y1="${CH.y1}" x2="${f1(cx(BI))}" y2="${CH.y1 + 16}"/><text x="${f1(cx(BI) + 4)}" y="${CH.y1 + 30}">ส่งลูกค้าตรงนี้</text></g>`;
    s += `<text id="x17gl" x="${CH.x1}" y="${CH.y1 + 36}" text-anchor="end"></text>`;
    s += `<g id="x17cur" style="opacity:0"><line y1="${CH.y0}" y2="${CH.y1}"/><circle r="6"/></g>`;
    s += hlp('chart', `${CH.x0 - 6},${CH.y0 - 20} ${CH.x1 + 10},${CH.y0 - 20} ${CH.x1 + 10},${CH.y1 + 6} ${CH.x0 - 6},${CH.y1 + 6}`);
    s += hlp('early', `${CH.x0 - 4},${CH.y0 - 4} ${f1(cx(.2))},${CH.y0 - 4} ${f1(cx(.2))},${CH.y1 + 4} ${CH.x0 - 4},${CH.y1 + 4}`);
    s += hlp('bi', `${CH.x0 - 3},${CH.y0 - 3} ${f1(cx(BI) + 3)},${CH.y0 - 3} ${f1(cx(BI) + 3)},${CH.y1 + 3} ${CH.x0 - 3},${CH.y1 + 3}`);
    s += hlp('mid', `${f1(cx(.1))},${f1(cy(.3) - 30)} ${f1(cx(.72))},${f1(cy(.3) - 30)} ${f1(cx(.72))},${f1(cy(.3) + 14)} ${f1(cx(.1))},${f1(cy(.3) + 14)}`);
    s += hlp('ship', `${f1(cx(BI) - 6)},${CH.y1 + 2} ${f1(cx(BI) + 110)},${CH.y1 + 2} ${f1(cx(BI) + 110)},${CH.y1 + 36} ${f1(cx(BI) - 6)},${CH.y1 + 36}`);
    // sample lot 100 units
    s += `<text class="x17-lg" x="${CH.x0}" y="352">ล็อตตัวอย่าง 100 เครื่อง</text><text class="x17-lg" x="${CH.x0}" y="370">เขียวคือผ่าน แดงคือเสียในโรงงาน เหลืองคือหลุดไปเสียที่ลูกค้า</text>`;
    for (let i = 0; i < 100; i++) s += `<rect class="x17-u" x="${CH.x0 + (i % 25) * 16.6}" y="${378 + Math.floor(i / 25) * 16}" width="13" height="13" rx="2"/>`;
    s += hlp('pop', `${CH.x0 - 4},338 ${CH.x0 + 420},338 ${CH.x0 + 420},446 ${CH.x0 - 4},446`);
    for (let k = 0; k < 8; k++) s += `<circle class="x17-pk" r="4" style="opacity:0"/>`;
    return s;
  },
  init(api) { lot = freshLot(); },
  before(api, k) {
    reset(api);
    if (k === 1) { setWb(api, 1); }
    if (k === 2) { temp = 55; }
    api.cardB(['ช่วงของ bathtub', 'ค่า γ ที่ลอง', 'ผล Arrhenius', 'log ของ rack'][k], 'ตัวอย่าง', api.logTable([['ช่วง', 'ลักษณะ', 'ที่ไหน'], ['γ', 'อัตราเสีย', 'ความหมาย'], ['กรณี', 'ค่า', 'ผล'], ['เครื่อง', 'เหตุการณ์', 'ผล']][k], 'กด PLAY แล้วดูทีละขั้น'));
  },
  step(api, k) {
    if (k === 0) { tSel = .03; cardTub(api); }
    if (k === 1) { gam = .5; cardWb(api); }
    if (k === 2) { dH = .7; temp = 55; hrs = 8; kelvin = true; cardArr(api); }
    if (k === 3) { cSel = 0; cardCmp(api); }
  },
  async play(api, k) {
    curOn = 1; curSpeed = .05;
    await motion(api);
    hl(); api.chip(null); frame(api, 0);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); hl('rack', 'clk'); const [x, y] = SP(2.2, 1.5, 8.6); api.chip(x, y, 'เลือกอุณหภูมิ ชั่วโมง และ ΔH'); }
      if (i === 1) { hl('pop'); lot = freshLot(); WEAK.forEach(u => { lot[u].s = 'esc'; }); lotUI(api); api.chip(CH.x0 + 60, 474, 'เครื่องอ่อน 6 เครื่อง (ค่าสมมติ)', 'may'); }
      if (i === 2) { hl('bi'); curOn = 1; cur = 0; curMax = BI; curSpeed = .02; lot = freshLot(); lotUI(api); api.chip(cx(0), cy(1.5) - 40, 'อบ: ดูว่าใครเสียในโรงงาน', 'may'); }
      if (i === 3) { hl('clk'); curMax = 1; api.chip(340, 530, 'ร้อนเกินหรืออบนาน: กินอายุเครื่องดี', 'bad'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลองตั้งตู้ burn-in', run: 'เริ่มอบ',
    photos: [{f: 'server_rack.jpg', t: 'เครื่องในล็อตจริงจะถูกวางซ้อนใน rack ต่อไฟและสายข้อมูลทุกเครื่องแบบนี้ระหว่างอบ'}],
    say: ['ในห้องทดลองนี้ เราตั้งตู้ burn-in เอง ให้เลือกอุณหภูมิ จำนวนชั่วโมง และ ΔH ของกลไกการเสีย',
      'ล็อตตัวอย่างนี้มีเครื่องหนึ่งร้อยเครื่อง และมีเครื่องอ่อนหกเครื่องที่อัตราเสียแบบ γ น้อยกว่าหนึ่ง ซึ่งเป็นค่าสมมติ',
      'กดเริ่มอบ แล้วดูว่าเครื่องอ่อนเสียออกมาในโรงงานกี่เครื่อง และหลุดไปเสียที่ลูกค้ากี่เครื่อง',
      'ลองตั้งอุณหภูมิเกินค่าในเอกสารสถานี หรืออบนานมาก ๆ แล้วดูว่าเครื่องดีถูกใช้อายุไปเท่าไร'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
