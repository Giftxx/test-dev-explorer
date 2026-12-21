/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 17 ข้างในสวิตช์ AI
   Facts: TestBench/handbook/summary/p17_inside.py
   Real computation: capacity = ports × speed (b ↔ B), I = P ÷ V at each power stage,
   chip = inlet + P × θ, BMC threshold check (warning / critical). */
{
let I;
const P3 = a => a.map(p => I.P(...p));
const f0 = v => Math.round(v).toLocaleString('en-US');

/* ---------- layout (iso units): x 0 = back (fans) → 20 = front (ports), y 0..8 ---------- */
const PY = i => 0.55 + i * 0.95;
const TY = i => 2.5 + i * 0.43;
const A = {x: 11, y: 2.2, w: 4.2, d: 3.6};
const AC = [13.1, 4.0, 1.75];
const FAN = j => ({y0: 0.2 + j * 1.95, yc: 1.1 + j * 1.95, zc: .95});
const PSUY = i => 0.3 + i * 1.9;
const PWR = i => [[-1.2, PSUY(i) + .85, .6], [2.1, PSUY(i) + .85, .6], [6.3, PSUY(i) + .85, .6], [6.9, PSUY(i) + .85, .4], [6.9, 3.7, .4], [9.0, 3.7, .4], [10.3, 3.7, .4], [10.3, 6.45, .4], [12.5, 6.45, .5], [AC[0], 5.6, .9], AC];
const STBY = [[6.3, 3.05, .6], [6.6, 3.05, .4], [6.6, 6.45, .4], [7.4, 6.45, .4]];
const BUS = {
  inlet: [[8.25, 7.1, .4], [8.25, 7.65, .4], [19.0, 7.65, .4], [19.0, 7.3, .5]],
  asic: [[8.25, 7.1, .4], [8.25, 7.65, .4], [14.6, 7.65, .4], [14.6, 5.4, 1.75]],
  psu: [[8.25, 7.1, .4], [8.25, 7.65, .4], [4.2, 7.65, .4], [4.2, 4.0, .6]],
  fan3: [[8.25, 7.1, .4], [8.25, 7.65, .4], [1.0, 7.65, .4], [1.0, 5.6, 1.55]]
};
const pkPath = (a, b) => [[21.2, PY(a), .8], [19.7, PY(a), .4], [15.2, TY(a), .4], AC, [15.2, TY(b), .4], [19.7, PY(b), .4], [21.2, PY(b), .8]];
const FWD = {A: 0, B: 6, C: 1};

/* ---------- state ---------- */
let nPorts = 64, gbps = 800, chipW = 180, psuOut = [false, false];
let tIn = 25, pW = 160, th = 0.30, blank = true;
const TH = [ // from the page's BMC table
  {k: 'inlet', n: 'Inlet Temp', u: '°C', w: 40, c: 45, hi: true},
  {k: 'asic', n: 'ASIC Temp', u: '°C', w: 95, c: 105, hi: true},
  {k: 'fan3', n: 'Fan 3', u: 'RPM', w: 3000, c: 1500, hi: false}
];
let sens = {inlet: 27, asic: 88, fan3: 2100};
const stat = (t, v) => t.hi ? (v > t.c ? ['วิกฤต', 'bad'] : v > t.w ? ['เตือน', 'may'] : ['ok', 'ok']) : (v < t.c ? ['วิกฤต', 'bad'] : v < t.w ? ['เตือน', 'may'] : ['ok', 'ok']);
const chipT = () => tIn + pW * th + (blank ? 0 : 10);
let fanAng = 0, fanRate = [1, 1, 1, 1], clock = 0, pkN = 0;
const hhmm = () => { const s = 10 * 3600 + clock; return `${String(s / 3600 | 0).padStart(2, '0')}:${String(s / 60 % 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- scene helpers ---------- */
function fans(api) {
  for (let j = 0; j < 4; j++) {
    const {yc, zc} = FAN(j), a = fanAng * fanRate[j], c = I.P(1.62, yc, zc);
    let pts = [];
    for (let b = 0; b < 3; b++) { const t = a + b * 2.094; pts.push(c, I.P(1.62, yc + .62 * Math.cos(t), zc + .62 * Math.sin(t) * 1.1)); }
    api.q('#x17bl' + j).setAttribute('points', pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '));
  }
}
const N_AIR = 26;
const AIR = Array.from({length: N_AIR}, (_, k) => ({y: 0.4 + (k * 7 % 26) * 0.29, z: .8 + (k % 3) * .35, ph: k / N_AIR}));
const fanOf = y => Math.max(0, Math.min(3, Math.floor((y - .2) / 1.95)));
let airPos = AIR.map(a => a.ph * 22);
function airAt(api, k, x) {
  const a = AIR[k], e = api.q('#x17a' + k), leak = !blank && k % 5 === 0 && x < 19.5 && x > 16.5;
  const y = leak ? a.y + (19.5 - x) * .6 : a.y;
  api.at(e, I.P(x, y, a.z));
  e.setAttribute('class', 'x17-air ' + (x < A.x + A.w ? 'hot' : '') + (leak ? ' leak' : ''));
  e.style.opacity = x > 21 || x < -1 ? 0 : 1;
}
// airflow + spinning fans in one clock, so they always move together
function airflow(api, ms) {
  let last = 0;
  return api.tween(ms, (e, k) => {
    const dt = (k - last) * ms; last = k;
    fanAng += dt * 0.012;
    fans(api);
    for (let i = 0; i < N_AIR; i++) {
      airPos[i] = (airPos[i] + dt * 0.0048 * fanRate[fanOf(AIR[i].y)]) % 22;
      airAt(api, i, 21 - airPos[i]);
    }
  });
}
function airOff(api) { api.qa('.x17-air').forEach(e => { e.style.opacity = 0; }); }
const on = (api, sel, v) => api.qa(sel).forEach(e => e.classList.toggle('on', v));
function hl(api, ids) { on(api, '.x17-hl', false); ids.forEach(i => api.q('#x17h-' + i)?.classList.add('on')); }
function setT(api, id, s) { const e = api.q('#' + id); if (e) e.textContent = s; }
function temps(api) {
  setT(api, 'x17tin', `อากาศเข้า ${f0(tIn)} °C`);
  setT(api, 'x17tch', `ชิป ${chipT().toFixed(0)} °C`);
  api.q('#x17blank').classList.toggle('open', !blank);
}
function psuSlide(api, i, out) {
  const g = api.q('#x17psu' + i), [x0, y0] = I.P(0, 0), [x1, y1] = I.P(-2.6, 0);
  const from = psuOut[i] ? 1 : 0, to = out ? 1 : 0; psuOut[i] = out;
  return api.tween(600, e => { const t = from + (to - from) * e; g.setAttribute('transform', `translate(${((x1 - x0) * t).toFixed(1)},${((y1 - y0) * t).toFixed(1)})`); });
}
function psuSet(api) {
  [0, 1].forEach(i => { api.q('#x17psu' + i).setAttribute('transform', psuOut[i] ? (() => { const [x0, y0] = I.P(0, 0), [x1, y1] = I.P(-2.6, 0); return `translate(${(x1 - x0).toFixed(1)},${(y1 - y0).toFixed(1)})`; })() : ''); api.q('#x17pw' + i).classList.toggle('off', psuOut[i]); });
}
async function pkt(api, id, a, b, label, bad) {
  const g = api.q('#x17pk' + id), pts = P3(pkPath(a, b));
  g.querySelector('text').textContent = label; g.classList.toggle('bad', !!bad); g.style.opacity = 1;
  await api.along(g, pts.slice(0, 4), 1300);
  return {g, rest: () => api.along(g, pts.slice(3), 1300).then(() => { g.style.opacity = 0; })};
}
function lamp(api, k, cls) { const e = api.q('#x17l-' + k); if (e) e.setAttribute('class', 'x17-lamp ' + (cls || '')); }
async function poll(api, k) {
  const d = api.q('#x17poll'); d.style.opacity = 1;
  await api.along(d, P3(BUS[k]), 700, true);
  await api.along(d, P3([...BUS[k]].reverse()), 500, true);
  d.style.opacity = 0;
}
function fwdRow(api, who) {
  api.qa('.x17-fr').forEach(r => r.classList.toggle('on', r.dataset.k === who));
}

/* ---------- cards ---------- */
function cardFwd(api) {
  const tb = nPorts * gbps / 1000;
  api.cardA('ความจุรวม และส่งแพ็กเก็ต', 'กดเลือก', `<div class="defs">${[32, 64].map(n => `<button data-n="${n}" aria-pressed="${n === nPorts}">${n} พอร์ต</button>`).join('')}${[400, 800].map(g => `<button data-g="${g}" aria-pressed="${g === gbps}">${g}G</button>`).join('')}</div>
   <div class="x17-big">${tb.toFixed(1)} Tb/s <small>= ${(tb / 8).toFixed(1)} TB/s ต่อทิศทาง</small></div>
   <p class="defnote">${nPorts} × ${gbps}G = ${f0(nPorts * gbps)} Gb/s ถ้าจะคิดเป็นไบต์ให้หารด้วย 8 เพราะ 1 B = 8 b${gbps === 800 ? `<br>พอร์ต 800G มี 8 lane lane ละ 100G และแต่ละ lane มีคู่ส่งกับคู่รับ พอร์ตหนึ่งจึงมี 16 คู่ รวมทั้งเครื่อง <b>${f0(nPorts * 16)} คู่</b>` : ''}</p>
   <div class="defs" style="padding-top:0"><button data-s="A,B">ส่งจาก A ถึง B</button><button data-s="B,C">จาก B ถึง C</button><button data-s="C,A">จาก C ถึง A</button></div>`);
  api.A.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.n) nPorts = +b.dataset.n; else if (b.dataset.g) gbps = +b.dataset.g;
    else if (b.dataset.s) { const [s, d] = b.dataset.s.split(','); try { await sendFwd(api, s, d, 3); } catch (x) { if (x !== 'stop') throw x; } return; }
    cardFwd(api);
  };
}
function fwdLog(api) { pkN = 0; api.cardB('ชิปสวิตช์ส่งต่อ', 'ตารางและพอร์ตเป็นตัวอย่าง', api.logTable(['#', 'หัว (ปลายทาง)', 'เข้าพอร์ต', 'ออกพอร์ต'], 'กด PLAY หรือกดส่งแพ็กเก็ต')); }
async function sendFwd(api, s, d, id) {
  const a = FWD[s], b = FWD[d];
  const p = await pkt(api, id, a, b, 'ถึง ' + d);
  fwdRow(api, d); api.q('#x17ft').classList.add('on');
  const [cx, cy] = I.P(...AC); api.chip(cx + 40, cy - 92, `อ่านหัว ${d} → เปิดตาราง → พอร์ต ${b + 1}`);
  await api.sleep(700);
  api.log([++pkN, d, `${a + 1} (${s})`, `<b>${b + 1}</b>`]);
  await p.rest();
}
function cardPower(api) {
  const st = [['PSU', 54], ['IBC', 12], ['VRM', 0.8]], n = psuOut.filter(x => !x).length;
  const row = ([s, v]) => { const i = chipW / v, w = Math.min(100, i / (chipW / 0.8) * 100); return `<div><span>${s} ${v} V</span><i><b style="width:${Math.max(1.5, w)}%"></b></i><em>${i < 10 ? i.toFixed(1) : f0(i)} A</em></div>`; };
  api.cardA('กระแสแต่ละขั้น I = P ÷ V', 'กำลังชิปเป็นค่าตัวอย่าง', `<label class="x17-sl">ชิปกินไฟ <input id="x17w" type="range" min="50" max="400" step="10" value="${chipW}"> <b>${chipW} W</b></label>
   <div class="x17-bars">${st.map(row).join('')}</div>
   <div class="defs" style="padding-top:4px">${[0, 1].map(i => `<button data-p="${i}" aria-pressed="${psuOut[i]}">${psuOut[i] ? 'เสียบ' : 'ถอด'} PSU ${i + 1}</button>`).join('')}</div>
   <p class="defnote">${n ? `ตอนนี้มี PSU จ่ายอยู่ ${n} ตัว แต่ละตัวจ่าย ${(chipW / 54 / n).toFixed(1)} A ที่ 54 V` : '<b class="x17-hot">ถอดครบสองตัวแล้ว เครื่องจึงไม่มีไฟเข้าเลย</b>'}<br>ที่ 0.8 V กระแสสูงกว่าที่ 54 V ถึง ${(54 / 0.8).toFixed(1)} เท่า ช่วงนี้จึงต้องสั้นที่สุด (ตัวเลขนี้ยังไม่รวมการสูญเสียในตัวแปลง)</p>`);
  api.A.oninput = e => { if (e.target.id === 'x17w') { chipW = +e.target.value; cardPower(api); powerB(api); document.getElementById('x17w').focus(); } };
  api.A.onclick = async e => { const b = e.target.closest('[data-p]'); if (!b) return; const i = +b.dataset.p; try { const t = psuSlide(api, i, !psuOut[i]); api.q('#x17pw' + i).classList.toggle('off', psuOut[i]); cardPower(api); powerB(api); await t; } catch (x) { if (x !== 'stop') throw x; } };
}
function powerB(api) {
  const n = psuOut.filter(x => !x).length;
  api.cardB('ทางไฟ', 'คิดจากกำลังชิปอย่างเดียว', `<div class="mes"><table><thead><tr><th>ขั้น</th><th>แรงดัน</th><th>กระแส</th></tr></thead><tbody>
   <tr><td>AC</td><td>ไฟแร็ก</td><td>-</td></tr>
   ${[0, 1].map(i => `<tr class="${psuOut[i] ? 'bad' : ''}"><td>PSU ${i + 1}</td><td>54 V</td><td>${psuOut[i] ? 'ถอดอยู่' : n ? (chipW / 54 / n).toFixed(1) + ' A' : '-'}</td></tr>`).join('')}
   <tr><td>IBC</td><td>12 V</td><td>${n ? (chipW / 12).toFixed(1) + ' A' : '-'}</td></tr>
   <tr><td>VRM</td><td>0.8 V</td><td>${n ? f0(chipW / 0.8) + ' A' : '-'}</td></tr>
   <tr><td>BMC</td><td>standby</td><td>${n ? api.res('ทำงาน', 'ok') : api.res('ไม่มีไฟ', 'bad')}</td></tr></tbody></table></div>`);
}
function cardHeat(api) {
  const d = pW * th, c = chipT();
  api.cardA('ชิป = อากาศเข้า + P × θ', 'ค่าตัวอย่าง', `<label class="x17-sl">อากาศเข้า <input id="x17ti" type="range" min="15" max="45" value="${tIn}"> <b>${tIn} °C</b></label>
   <label class="x17-sl">P กำลังชิป <input id="x17p" type="range" min="40" max="300" step="5" value="${pW}"> <b>${pW} W</b></label>
   <label class="x17-sl">θ รวม <input id="x17th" type="range" min="0.10" max="0.60" step="0.01" value="${th}"> <b>${th.toFixed(2)} °C/W</b></label>
   <label class="x17-sl"><input id="x17bk" type="checkbox" ${blank ? 'checked' : ''} style="flex:none"> ปิดฝาช่องที่ว่าง (blank)</label>
   <div class="x17-big">${c.toFixed(1)} °C <small>${tIn} + ${pW} × ${th.toFixed(2)} = ${tIn} + ${d.toFixed(1)}${blank ? '' : ' + ราว 10 (ลมรั่ว)'}</small></div>
   <p class="defnote">ส่วนต่าง P × θ ไม่ขึ้นกับอุณหภูมิห้อง ถ้าอากาศเข้าร้อนขึ้นเท่าไร ชิปก็ร้อนขึ้นเท่านั้น จึงต้อง <b>จดอากาศเข้าทุกครั้ง</b></p>`);
  api.A.oninput = e => {
    const id = e.target.id;
    if (id === 'x17ti') tIn = +e.target.value; else if (id === 'x17p') pW = +e.target.value; else if (id === 'x17th') th = +e.target.value; else if (id === 'x17bk') blank = e.target.checked; else return;
    cardHeat(api); temps(api); document.getElementById(id).focus();
  };
}
function heatLog(api) { api.cardB('จดทุกครั้งที่วัด', 'ตัวอย่าง', api.logTable(['อากาศเข้า', 'P × θ', 'ชิป', 'blank'], 'กด PLAY หรือกดจดค่า')); }
function cardBmc(api) {
  api.cardA('ตารางเซนเซอร์ใน BMC', 'แก้ค่าได้ เกณฑ์จากหน้า 17', `<div class="mes"><table class="x17-sens"><thead><tr><th>เซนเซอร์</th><th>ค่า</th><th>เตือน</th><th>วิกฤต</th><th>สถานะ</th></tr></thead><tbody>
   ${TH.map(t => { const [s, c] = stat(t, sens[t.k]); return `<tr><td>${t.n}</td><td><input data-k="${t.k}" type="number" value="${sens[t.k]}" step="${t.u === 'RPM' ? 100 : 1}"> ${t.u}</td><td>${t.hi ? 'เกิน ' : '< '}${f0(t.w)}</td><td>${t.hi ? 'เกิน ' : '< '}${f0(t.c)}</td><td>${api.res(s, c)}</td></tr>`; }).join('')}</tbody></table></div>
   <p class="defnote">อุณหภูมิยิ่งสูงยิ่งแย่ ส่วนพัดลมยิ่งหมุนช้ายิ่งแย่ BMC ตัดสินตามเกณฑ์ที่ตั้งไว้ ถ้า <b>ตั้งเกณฑ์ผิด มันก็ทำผิดตาม</b> ตัวเลขเป็นค่าสมมติจากหน้า 17</p>`);
  api.A.onchange = e => { const k = e.target.dataset.k; if (!k) return; sens[k] = +e.target.value || 0; cardBmc(api); TH.forEach(t => lamp(api, t.k, stat(t, sens[t.k])[1])); };
}
function evLog(api) { clock = 0; api.cardB('event log ของ BMC', 'เวลาเป็นตัวอย่าง', api.logTable(['เวลา', 'จาก', 'เหตุการณ์'], 'ยังไม่มีเหตุการณ์')); }
const ev = (api, who, s, cls) => { clock += 7; api.log([hhmm(), who, cls ? api.res(s, cls) : s], cls === 'bad' ? 'bad' : ''); };
const CARDS = [cardFwd, cardPower, cardHeat, cardBmc];

/* ---------- lab ---------- */
const FAULTS = [
  {id: 'none', n: 'ไม่มีอาการ'},
  {id: 'psu', n: 'PSU 1 ไม่จ่ายไฟ', path: 'ไฟเข้า'},
  {id: 'fan', n: 'พัดลม 3 หมุนช้า', path: 'ความร้อนออก'},
  {id: 'blank', n: 'ลืมปิดฝาช่องที่ว่าง', path: 'ความร้อนออก'},
  {id: 'cpu', n: 'ซีพียูหลักค้าง', path: 'ไม่ใช่สามเส้นทาง'}
];
let fault = 2;
function labCard(api) {
  api.cardA('ใส่อาการให้เครื่อง', 'เลือก 1 แบบ แล้วกดเปิดเครื่อง', `<div class="defs">${FAULTS.map((f, i) => `<button data-f="${i}" aria-pressed="${i === fault}">${f.n}</button>`).join('')}</div>
   <p class="defnote">เมื่อเปิดเครื่อง ไฟ ลม และแพ็กเก็ตจะวิ่งพร้อมกัน แล้ว BMC จะไล่อ่านเซนเซอร์และจด event log ให้อ่าน log แล้วตอบว่าเส้นทางไหนพัง</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { fault = +b.dataset.f; labEnter(api); } };
}
const labSide = (api, r) => `<div class="blk stepc"><h3><i>?</i>เส้นทางไหนพัง</h3><p>เครื่องมีสามเส้นทางคือไฟเข้า ข้อมูลออก และความร้อนออก โดยมี <b>BMC เฝ้าทั้งสามทาง</b> ให้เลือกอาการ กด <b>เปิดเครื่อง</b> แล้วอ่าน event log</p></div>
  <div class="blk"><div class="result">${r || `อาการตอนนี้: <b>${api.esc(FAULTS[fault].n)}</b>`}</div></div>`;
function reset(api) {
  api.chip(null); hl(api, []); airOff(api); on(api, '.x17-fr', false); api.q('#x17ft').classList.remove('on');
  api.qa('.x17-pk').forEach(p => { p.style.opacity = 0; }); api.q('#x17poll').style.opacity = 0;
  psuOut = [false, false]; psuSet(api); fanRate = [1, 1, 1, 1]; fans(api);
  api.q('#x17cpu').classList.remove('hang'); on(api, '.x17-dot', false);
  TH.forEach(t => lamp(api, t.k, '')); temps(api);
}
function labEnter(api) {
  reset(api); blank = true; tIn = 25; temps(api); labCard(api); evLog(api); api.side(labSide(api));
}
async function powerDots(api, ms) {
  const live = [0, 1].filter(i => !psuOut[i]);
  await Promise.all(live.map(async (i, j) => {
    const d = api.q('#x17d' + i); d.classList.add('on');
    await api.sleep(j * 250);
    await api.along(d, P3(PWR(i)), ms, true); d.classList.remove('on');
  }).concat(live.length ? [(async () => { const d = api.q('#x17d2'); d.classList.add('on'); await api.along(d, P3(STBY), ms * .5, true); d.classList.remove('on'); })()] : []));
}

/* ---------- motion that runs while the teacher talks ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
let AIRON = false, TRAF = false, PWRON = false, POLL = false, STBYON = false, BURST = 0, HELD = null;
// fans always spin; air dots flow when AIRON
function spinFor(api, ms, air) {
  let last = 0;
  return api.tween(ms, (e, k) => {
    const dt = (k - last) * ms; last = k;
    fanAng += dt * 0.012; fans(api);
    if (air) for (let i = 0; i < N_AIR; i++) { airPos[i] = (airPos[i] + dt * 0.0048 * fanRate[fanOf(AIR[i].y)]) % 22; airAt(api, i, 21 - airPos[i]); }
  });
}
async function spin(api) { do { await spinFor(api, 1500, AIRON); } while (talking()); }
async function traffic(api) {
  const pairs = [[0, 6], [6, 1], [1, 0], [3, 5], [5, 2], [7, 4], [2, 7], [4, 3]]; let n = 0;
  do {
    const many = BURST > 0; if (many) BURST = 0;
    const set = many ? [3, 4, 5].map(j => [j, pairs[(n + j) % 8]]) : [[3 + n % 3, pairs[n % 8]]];
    await Promise.all(set.map(async ([slot, [a, b]], j) => { await api.sleep(j * 140); const p = await pkt(api, slot, a, b, `→ ${b + 1}`); await p.rest(); }));
    n++; await api.sleep(250);
  } while (talking());
}
async function powerLoop(api) {
  do {
    await Promise.all([powerDots(api, 2200), STBYON ? (async () => { const d = api.q('#x17d2'); d.classList.add('on'); await api.along(d, P3(STBY), 1100, true); d.classList.remove('on'); })() : api.sleep(10)]);
  } while (talking());
}
async function pollLoop(api) {
  let n = 0;
  do {
    const t = TH[n++ % TH.length];
    await Promise.all([poll(api, t.k), STBYON ? (async () => { const d = api.q('#x17d2'); d.classList.add('on'); await api.along(d, P3(STBY), 900, true); d.classList.remove('on'); })() : api.sleep(10)]);
    await api.sleep(200);
  } while (talking());
}
async function heatRise(api) {
  const d = api.q('#x17heat'), pts = P3([[13.1, 4.0, .85], [13.1, 4.0, 1.6], [13.1, 1.4, 1.6], [12.0, 1.4, 1.6]]);
  d.style.opacity = 1; await api.along(d, pts, 1600, true); d.style.opacity = 0;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b1-17',
  title: 'ข้างในสวิตช์ AI',
  sub: 'เวลาเครื่องมีอาการ ให้ถามก่อนว่า **เส้นทางไหนพัง** ระหว่างไฟเข้า ข้อมูลออก และความร้อนออก แล้วเปิด BMC ดู เพราะ BMC เฝ้าทั้งสามทาง',
  cap: 'มองสวิตช์ที่เปิดฝาจากด้านบน แสดง 8 จาก 64 พอร์ต ผังและตัวเลขเป็นตัวอย่าง',
  alt: 'สวิตช์เปิดฝา ชิปสวิตช์ ซีพียู BMC PSU สองตัว พัดลมสี่ตัว และพอร์ตด้านหน้า',
  view: [1040, 610],
  css: `
#scene .x17-tray.ft{fill:var(--soft)}#scene .x17-tray.fl,#scene .x17-tray.fr{fill:var(--fl)}
#scene .x17-pcb.ft{fill:#2f7a4f;stroke:#1f5a3a}#scene .x17-pcb.fl,#scene .x17-pcb.fr{fill:#1f5a3a;stroke:#1f5a3a}
#scene .x17-chip.ft{fill:#3a4045;stroke:#15181b}#scene .x17-chip.fl,#scene .x17-chip.fr{fill:#262a2e;stroke:#15181b}
#scene .x17-fin.ft,#scene .x17-fin.fl,#scene .x17-fin.fr{fill:#c9cdd2;stroke:#7d848c;stroke-width:.8}
#scene .x17-bmc.ft{fill:var(--gsoft);stroke:var(--g)}#scene .x17-bmc.fl,#scene .x17-bmc.fr{fill:var(--g);stroke:var(--g)}
#scene .x17-psu.ft{fill:#d5d9de;stroke:#6b7279}#scene .x17-psu.fl{fill:#b9bfc6;stroke:#6b7279}#scene .x17-psu.fr{fill:#a3aab2;stroke:#6b7279}
#scene .x17-grille{fill:#3a3f45;stroke:#22262a;stroke-width:1}
#scene .x17-latch{fill:#e8742a;stroke:#9a4510;stroke-width:1}
#scene .x17-handle{fill:none;stroke:#e9eef3;stroke-width:3;stroke-linecap:round;opacity:.9}
#scene .x17-dkl{fill:#1c2330!important}
#scene .x17-fan.ft{fill:#33373c;stroke:#15181b}#scene .x17-fan.fl{fill:#26292d;stroke:#15181b}#scene .x17-fan.fr{fill:#1e2124;stroke:#15181b}
#scene .x17-fanh.ft{fill:#6f93e0;stroke:#2f4f9a}#scene .x17-fanh.fl,#scene .x17-fanh.fr{fill:#4f74c8;stroke:#2f4f9a}
#scene .x17-fanc{fill:#16181b;stroke:#5c6167;stroke-width:1.2}
#scene .x17-bl{fill:none;stroke:#c9cdd2;stroke-width:2.4;stroke-linecap:round}
#scene .x17-vrm.ft{fill:#3a3f45;stroke:#15181b}#scene .x17-vrm.fl,#scene .x17-vrm.fr{fill:#26292d;stroke:#15181b}
#scene .x17-ibc.ft{fill:#b8bdc3;stroke:#5c6167}#scene .x17-ibc.fl,#scene .x17-ibc.fr{fill:#8f959c;stroke:#5c6167}
#scene .x17-cage.ft{fill:#c3c8ce;stroke:#5c6167}#scene .x17-cage.fl,#scene .x17-cage.fr{fill:#9aa1a9;stroke:#5c6167}
#scene .x17-sock{fill:#14171a;stroke:#5c6167;stroke-width:1}
#scene .x17-pin1{fill:#e8ecef}
#scene .x17-heat{fill:var(--r);opacity:0}
#scene .x17-pw.hot{stroke:var(--r);stroke-width:4}
#scene .x17-tr{fill:none;stroke:#e8c46a;stroke-width:1.6;opacity:.85}
#scene .x17-pw{fill:none;stroke:var(--y);stroke-width:2.6;stroke-linejoin:round;opacity:.85}
#scene .x17-pw.off{stroke:var(--line);stroke-dasharray:4 4}
#scene .x17-sb{fill:none;stroke:var(--g);stroke-width:2;stroke-dasharray:5 4}
#scene .x17-i2c{fill:none;stroke:var(--g);stroke-width:1.4;stroke-dasharray:2 3;opacity:.8}
#scene .x17-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x17-hl.on{opacity:1}
#scene .x17-air{fill:var(--blue);transition:fill .3s}#scene .x17-air.hot{fill:var(--r)}#scene .x17-air.leak{fill:var(--yink)}
#scene .x17-dot{fill:var(--y);stroke:#8a6200;opacity:0}#scene .x17-dot.on{opacity:1}#scene #x17d2{fill:var(--g);stroke:#11603a}
#scene #x17poll{fill:var(--g);stroke:#fff;stroke-width:1.5}
#scene .x17-pk rect{fill:var(--y);stroke:#8a6200}#scene .x17-pk text{font:600 12.5px var(--sans);fill:#3a2900}
#scene .x17-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x17-pk.bad text{fill:#fff}
#scene .x17-ft{opacity:0;transition:opacity .3s}#scene .x17-ft.on{opacity:1}
#scene .x17-ft>rect{fill:var(--pan);stroke:var(--fs);stroke-width:1.3}
#scene .x17-fr rect{fill:transparent}#scene .x17-fr.on rect{fill:var(--ysoft)}#scene .x17-fr text{font:500 12.5px var(--mono)}
#scene .x17-lamp{fill:var(--line);stroke:var(--pan);stroke-width:1.5}#scene .x17-lamp.ok{fill:var(--g)}#scene .x17-lamp.may{fill:var(--y)}#scene .x17-lamp.bad{fill:var(--r)}
#scene .x17-t{font:600 13px var(--mono)}#scene .x17-t.cold{fill:var(--blue)}#scene .x17-t.warm{fill:var(--r)}
#scene .x17-pl{font:500 12px var(--mono);fill:var(--ink2)}
#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}#scene .x17-onchip{fill:#e8ecf2;font-weight:600}
#scene #x17cpu.hang .ft{fill:var(--r)}#scene #x17cpu .hx{opacity:0}#scene #x17cpu.hang .hx{opacity:1}
#scene #x17blank{fill:var(--fs)}#scene #x17blank.open{fill:var(--bg);stroke:var(--r);stroke-width:2;stroke-dasharray:4 3}
.x17-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.x17-sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.x17-big{font:600 28px/1.25 var(--mono);padding:8px 16px 4px;color:var(--blue)}
.x17-big small{display:block;font:500 13.5px var(--mono);color:var(--ink2)}
.x17-bars{padding:4px 16px 6px;display:grid;gap:6px}
.x17-bars div{display:grid;grid-template-columns:86px 1fr 70px;gap:8px;align-items:center;font:500 13px var(--mono)}
.x17-bars i{height:12px;background:var(--line2);position:relative}.x17-bars i b{position:absolute;inset:0 auto 0 0;background:var(--y)}
.x17-bars em{font-style:normal;text-align:right}
.x17-hot{color:var(--r)}
.x17-sens input{width:78px;height:36px;border:1px solid var(--line);background:var(--soft);padding:0 6px;font:500 14px var(--mono);color:var(--ink)}
.x17-sens td:first-child{width:auto!important;color:var(--ink)!important}
`,
  steps: [
    {t: 'สวิตช์ส่งต่อแพ็กเก็ต',
      say: [
        "ภาพนี้คือสวิตช์ที่เปิดฝาออก เรากำลังมองจากด้านบน พอร์ตเสียบสายอยู่ด้านหน้าทางขวาล่าง ส่วนพัดลมอยู่ด้านหลังทางซ้ายบน",
        "งาน AI ใช้เซิร์ฟเวอร์หลายเครื่องช่วยกันคำนวณ และแต่ละเครื่องต้องส่งผลให้กันตลอดเวลา สวิตช์มีหน้าที่ส่งข้อมูลระหว่างเครื่องเหล่านี้ แต่ไม่ได้คำนวณงาน AI เอง",
        "ข้อมูลถูกแบ่งเป็นก้อนเรียกว่าแพ็กเก็ต หัวของแพ็กเก็ตบอกว่าปลายทางคือเครื่องไหน",
        "ดูกล่องสีเหลืองที่วิ่งเข้ามาทางพอร์ต 1 หัวของมันเขียนว่าถึง B มันวิ่งไปที่ชิปสวิตช์ตัวใหญ่ตรงกลางที่มีครีบระบายความร้อน",
        "ชิปเปิดตารางที่มุมขวาบน เจอว่า B อยู่พอร์ต 7 จึงส่งแพ็กเก็ตออกพอร์ต 7 และชิปทำแบบนี้กับทุกพอร์ตพร้อมกัน",
        "ความจุรวมของสวิตช์คิดจากจำนวนพอร์ตคูณความเร็ว ถ้ามี 64 พอร์ต พอร์ตละ 800 กิกะบิตต่อวินาที ก็จะได้ 51.2 เทราบิตต่อวินาที",
        "ระวังหน่วย b ตัวเล็กคือบิต B ตัวใหญ่คือไบต์ และหนึ่งไบต์เท่ากับแปดบิต ถ้าอ่านสลับกัน ตัวเลขจะผิดไปแปดเท่า",
        "สิ่งที่ต้องจำคือ สวิตช์เป็นคนส่งของ มันอ่านหัวแพ็กเก็ต แล้วส่งออกพอร์ตที่ถูก"],
      p: 'งาน AI ถูกแบ่งให้เซิร์ฟเวอร์หลายเครื่องคำนวณพร้อมกัน แล้วแต่ละเครื่องต้องส่งผลให้กันตลอดเวลา **สวิตช์มีหน้าที่ส่งต่อข้อมูล ไม่ได้คำนวณงาน AI เอง** ชิปสวิตช์จะอ่านหัวของ `แพ็กเก็ต` เปิดตารางดูว่าปลายทางอยู่พอร์ตไหน แล้วส่งออกพอร์ตนั้น และทำแบบนี้กับทุกพอร์ตพร้อมกัน',
      photos: [{f: 'switch_inside.jpg', t: 'ดูชิปสวิตช์ใต้ฮีตซิงก์สีดำตัวใหญ่ตรงกลางบอร์ด และพอร์ต RJ45 แถวหน้าที่ลายทองแดงวิ่งไปหาชิป'}, {f: 'switch_asic.jpg', t: 'ชิปสวิตช์ของจริงเป็นก้อนสีดำแบบ BGA ไม่มีขาให้เห็น เพราะลูกบัดกรีอยู่ข้างใต้'}],
      kv: [['ความจุรวม', 'เท่ากับจำนวนพอร์ตคูณความเร็ว เช่น `64 × 800G = 51.2 Tb/s`'], ['หน่วย', '`b` คือบิต `B` คือไบต์ และ **1 B = 8 b**'], ['ชิปสวิตช์', 'ย้ายข้อมูลระหว่างพอร์ต จึงกินไฟและร้อนที่สุดในเครื่อง'], ['CPU', 'รันระบบปฏิบัติการของสวิตช์']],
      mis: ['ถ้าพอร์ตวิ่งได้ 400G แต่ไม่ได้ 800G อย่าเพิ่งโทษพอร์ต ควร **ย้ายโมดูลไปเสียบพอร์ตอื่นก่อน** ถ้าอาการตามไปด้วยแปลว่าโมดูลเสีย ถ้าอาการยังอยู่ที่พอร์ตเดิม ให้ดูตัวเลขของแต่ละ lane', 'อ่าน `Gb/s` สลับกับ `GB/s` ทำให้ตัวเลขผิดไป 8 เท่า'],
      q: {q: 'สวิตช์ AI ทำอะไรกับข้อมูล', o: ['คำนวณงาน AI แทนเซิร์ฟเวอร์', 'อ่านหัวแพ็กเก็ต แล้วส่งออกพอร์ตที่ถูก', 'เก็บข้อมูลไว้ให้เซิร์ฟเวอร์มาอ่านทีหลัง'], a: 1, w: 'สวิตช์เป็นคนส่งของ ไม่ได้คิดงาน AI เอง ชิปจะอ่านที่อยู่ปลายทางในหัวแพ็กเก็ต แล้วเปิดตารางหาพอร์ตที่ต้องส่งออก'}},
    {t: 'ทางไฟ จากแร็กถึงชิป',
      say: [
        "ต่อไปเราตามเส้นทางของไฟ ไฟจากแร็กเป็นไฟสลับ เข้ามาทางด้านหลังที่ PSU สองตัว",
        "PSU คือตัวจ่ายไฟของเครื่อง มันแปลงไฟจากแร็กเป็นไฟตรง 54 โวลต์ ดูจุดสีเหลืองที่วิ่งออกจาก PSU ตามเส้นสีเหลือง",
        "ไฟ 54 โวลต์ไปที่ IBC ซึ่งลดเหลือ 12 โวลต์ แล้วไปที่ VRM ตัวเล็ก ๆ ข้างชิป ซึ่งลดเหลือประมาณ 0.8 โวลต์ให้ชิปใช้",
        "ทำไม VRM ต้องอยู่ชิดชิป เพราะกำลังไฟเท่ากัน ถ้าแรงดันต่ำ กระแสก็ต้องสูง ถ้าชิปกิน 180 วัตต์ ที่ 54 โวลต์ใช้กระแสแค่ประมาณ 3.3 แอมป์ แต่ที่ 0.8 โวลต์ต้องใช้ถึง 225 แอมป์",
        "กระแสสูงขนาดนั้นทำให้สายและลายวงจรร้อนและเสียแรงดัน ช่วงที่กระแสสูงจึงควรสั้นที่สุด",
        "ดูเส้นประสีเขียว นั่นคือไฟ standby ที่เลี้ยง BMC ไฟเส้นนี้มีทันทีที่เสียบปลั๊ก แม้ยังไม่ได้กดเปิดเครื่อง",
        "ตอนนี้ PSU 1 ถูกดึงออก จะเห็นว่าไฟยังวิ่งจาก PSU 2 เครื่องจึงยังทำงานต่อได้ เพราะเครื่องมักมี PSU สองตัวไว้สำรองกัน",
        "สิ่งที่ต้องจำคือ ไฟถูกลดแรงดันเป็นขั้น และ VRM ต้องอยู่ชิดชิปเพราะช่วงนั้นกระแสสูงที่สุด"],
      p: 'ไฟจากแร็กถูกลดแรงดันเป็นขั้น คือ AC จากแร็ก เข้า `PSU` ได้ 54 V แล้ว `IBC` ลดเหลือ 12 V และ `VRM` ลดเหลือ 0.8 V ป้อนให้ชิป **VRM ต้องวางชิดชิป เพราะช่วงนี้กระแสสูงที่สุด จึงควรสั้นที่สุด** เครื่องมักมี PSU สองตัว ถ้าตัวหนึ่งเสีย อีกตัวก็จ่ายแทนได้',
      photos: [{f: 'psu_module_pulled.jpg', t: 'PSU ของเซิร์ฟเวอร์ที่ถอดออกมา ดูหน้าสัมผัสสีทองด้านบนที่เสียบเข้าเครื่อง และคันโยกสีส้มกับมือจับใสด้านล่างที่ใช้ดึงออก'}],
      kv: [['ไฟ standby', 'มีทันทีที่เสียบปลั๊ก และเลี้ยง `BMC` ไว้ตลอด'], ['ตัวแปลงอื่น', 'แปลงเป็น 3.3 V และ 1.8 V ให้ซีพียู หน่วยความจำ และโมดูล'], ['ลำดับราง', 'แต่ละรางขึ้นตามสัญญาณ `PG` (รายละเอียดในหน้า 13)'], ['FRU', 'ชิ้นที่ถอดเปลี่ยนที่หน้างานได้ เช่นโมดูล PSU และพัดลม']],
      mis: ['บอร์ดผ่านการทดสอบระดับ PCBA แล้วคิดว่าครบ ทั้งที่พัดลมกับ PSU **ยังไม่มีให้ทดสอบที่ระดับบอร์ด** ต้องไปตรวจตอนประกอบทั้งเครื่อง', 'อาการร้อนเกินตอนทุกพอร์ตทำงานเต็มที่ มักไม่เห็นตอนทดสอบระดับบอร์ด เพราะแต่ละระดับเจอของเสียคนละแบบ จึง **ข้ามระดับไหนไม่ได้**'],
      q: {q: 'ทำไม VRM ต้องวางชิดชิป', o: ['เพื่อให้ช่วงที่กระแสสูงสั้นที่สุด', 'เพื่อให้ BMC อ่านค่าได้', 'เพื่อให้ลมเย็นผ่านก่อน'], a: 0, w: 'ถ้ากำลังเท่ากัน กระแสที่ 0.8 V จะสูงกว่าที่ 54 V ราว 67 เท่า ช่วงนี้จึงยิ่งสั้นยิ่งดี'}},
    {t: 'ทางความร้อน และทางลม',
      say: [
        "ชิปสวิตช์กินไฟมากที่สุดในเครื่อง ไฟที่กินเข้าไปกลายเป็นความร้อนเกือบทั้งหมด",
        "ความร้อนต้องไหลออกจากชิป ผ่านฝาชิป ผ่านสารนำความร้อนที่เรียกว่า TIM ผ่านครีบฮีตซิงก์ แล้วถูกลมพาออกไป",
        "ดูจุดสีน้ำเงินที่วิ่งเข้ามาทางด้านหน้า นั่นคือลมเย็น พอผ่านฮีตซิงก์แล้วจุดเปลี่ยนเป็นสีแดง เพราะลมรับความร้อนไป แล้วพัดลมด้านหลังดูดออก",
        "แต่ละชั้นที่ความร้อนผ่านจะต้านไว้บ้าง ค่าความต้านทานนี้เรียกว่า ทีตา มีหน่วยเป็นองศาต่อวัตต์",
        "สูตรที่ใช้คือ อุณหภูมิชิป เท่ากับ อุณหภูมิอากาศเข้า บวก กำลังไฟคูณทีตา",
        "ตัวอย่างในเล่ม อากาศเข้า 25 องศา ชิปวัดได้ 73 องศา ส่วนต่างคือ 48 องศา ถ้าห้องร้อนขึ้นจนอากาศเข้าเป็น 40 องศา ชิปจะขึ้นไปราว 88 องศา เพราะส่วนต่างยังเท่าเดิม",
        "เวลาเทียบอุณหภูมิชิปสองครั้ง จึงต้องจดอุณหภูมิอากาศเข้าทุกครั้ง ไม่อย่างนั้นจะแยกไม่ออกว่าชิปร้อนขึ้นเพราะเครื่องหรือเพราะห้อง",
        "และช่องที่ว่างด้านหน้าต้องปิดฝาเสมอ ถ้าลืม ลมจะรั่วออก จนชิปร้อนกว่าเครื่องอื่นราว 10 องศา"],
      p: 'ความร้อนจากชิปไหลผ่านฝาชิป `TIM` (สารนำความร้อน) และฮีตซิงก์ แล้วถูกลมพาออกไป แต่ละชั้นต้านความร้อนไว้บ้าง ค่านี้เรียกว่า `θ` มีหน่วยเป็น °C ต่อ W **อุณหภูมิชิป = อากาศเข้า + P × θ รวม** เพราะอย่างนี้จึงต้องจดอุณหภูมิอากาศเข้าทุกครั้งที่วัด',
      photos: [{f: 'fan_module.jpg', t: 'พัดลมของเซิร์ฟเวอร์แยกเป็นตัว ๆ มีมือจับสีฟ้าและเลขช่องกำกับ ถอดเปลี่ยนทีละตัวได้'}],
      kv: [['ตัวอย่างในเล่ม', 'อากาศเข้า 25 °C ชิป 73 °C ต่างกัน 48 °C'], ['ถ้าอากาศเข้า 40 °C', 'ชิปจะอยู่ราว 88 °C'], ['ทิศลม', 'ต้องตรงกับทิศลมของแร็ก'], ['ช่องที่ว่าง', 'ต้อง **ปิดฝา** (blank) ทุกช่อง']],
      mis: ['ลืมปิดฝาช่องที่ว่าง ทำให้ลมรั่ว จนชิปของเครื่องนั้น **ร้อนกว่าเครื่องอื่นราว 10 °C**', 'เทียบอุณหภูมิชิปสองครั้ง **โดยไม่ได้จดอากาศเข้า** ถ้าห้องร้อนขึ้นเท่าไร ชิปก็ร้อนขึ้นเท่านั้น จึงสรุปผิดได้ง่าย'],
      q: {q: 'อากาศเข้า 25 °C ชิป 73 °C ถ้าอากาศเข้าเป็น 40 °C โดยกำลังไฟเท่าเดิม ชิปจะร้อนราวกี่องศา', o: ['73 °C', '88 °C', '113 °C'], a: 1, w: 'ส่วนต่าง P × θ ยังเท่าเดิมคือ 48 °C ชิปจึงอยู่ราว 40 + 48 = 88 °C'}},
    {t: 'BMC ตัวเฝ้าเครื่อง',
      say: [
        "BMC คือคอมพิวเตอร์เล็ก ๆ บนบอร์ด แยกจากซีพียูหลัก ดูกล่องสีเขียวที่เขียนว่า BMC",
        "BMC ใช้ไฟ standby จึงทำงานตั้งแต่เสียบปลั๊ก และยังทำงานต่อได้แม้ซีพียูหลักจะค้าง",
        "ตอนนี้ซีพียูหลักกลายเป็นสีแดง แปลว่าค้าง แต่ดูจุดสีเขียวที่วิ่งไปตามเส้นประ นั่นคือ BMC กำลังถามเซนเซอร์ทีละตัวผ่านสาย I2C",
        "BMC อ่านอุณหภูมิ แรงดัน กระแส และรอบพัดลม แล้วเทียบกับเกณฑ์สองระดับ คือระดับเตือนกับระดับวิกฤต",
        "ตัวอย่างเช่น พัดลมตัวที่ 3 หมุนได้ 2,100 รอบต่อนาที เกณฑ์เตือนคือต่ำกว่า 3,000 และวิกฤตคือต่ำกว่า 1,500 พัดลมตัวนี้จึงอยู่ในช่วงเตือน ไฟที่พัดลมเปลี่ยนเป็นสีเหลือง",
        "ทุกครั้งที่มีเรื่อง BMC จะจดลงใน event log พร้อมเวลา ดูตารางทางขวาล่างที่มีแถวใหม่ขึ้นมา",
        "ถ้าเจอเครื่องค้าง อย่ารีบถอดปลั๊ก ควรอ่านค่าใน BMC และ event log ก่อน เพราะหลักฐานว่าเกิดอะไรขึ้นอยู่ในนั้น",
        "สิ่งที่ต้องจำคือ BMC เฝ้าทั้งไฟ ความร้อน และพัดลม และมันทำตามเกณฑ์ที่ตั้งไว้ ถ้าตั้งเกณฑ์ผิด มันก็ทำผิดตาม"],
      p: '`BMC` เป็นคอมพิวเตอร์เล็ก ๆ ที่แยกจากซีพียูหลักและใช้ไฟ standby มันอ่านอุณหภูมิ แรงดัน กระแส และรอบพัดลม สั่งพัดลมให้แรงขึ้นเองได้ และจด `event log` พร้อมเวลาไว้ **ถึงซีพียูหลักจะค้าง BMC ก็ยังทำงานอยู่**',
      photos: [{f: 'bmc_chip.jpg', t: 'ชิป BMC ของจริง ดูชิปสีดำที่เขียนว่า ASPEED AST2400 ซึ่งเป็นคอมพิวเตอร์เล็ก ๆ ที่เฝ้าเครื่อง'}],
      kv: [['สายที่ใช้', '`I2C` สองเส้นคือ `SDA` กับ `SCL` อุปกรณ์แต่ละตัวมีที่อยู่ของตัวเอง และห้ามซ้ำกันในสายเดียว'], ['PMBus', 'ใช้ถามเรื่องไฟจาก PSU และ VRM'], ['เกณฑ์', 'มีระดับเตือนกับวิกฤต ตั้งไว้ใน BMC'], ['สามเส้นทาง', 'ไฟเข้า ข้อมูลออก และความร้อนออก โดยมี BMC เฝ้าทั้งสามทาง']],
      mis: ['ซีพียูค้างแล้วรีบถอดปลั๊กทันที ควร **อ่านค่าใน BMC และ event log ก่อน** เพราะหลักฐานอยู่ในนั้น', 'BMC ทำตาม **เกณฑ์ที่ตั้งไว้** ถ้าตั้งเกณฑ์ผิด มันก็จะทำงานผิดตามไปด้วย', 'บอร์ดผ่านทุกสถานี แต่พอประกอบทั้งเครื่องแล้วพอร์ตมุมหนึ่งมี error ในเล่มต้นเหตุคือ **พัดลมหมุนช้า** จึงควรดูความร้อนกับพัดลมก่อนโทษพอร์ต'],
      q: {q: 'Fan 3 อ่านได้ 2,100 RPM เกณฑ์เตือนคือต่ำกว่า 3,000 และวิกฤตคือต่ำกว่า 1,500 สถานะคืออะไร', o: ['ok', 'เตือน', 'วิกฤต'], a: 1, w: '2,100 ต่ำกว่า 3,000 แต่ยังไม่ต่ำกว่า 1,500 จึงอยู่ในช่วงเตือน'}}
  ],
  draw(api) {
    I = api.iso(34, 272, 92);
    const {box, fx, top, text, poly, pts, P} = I, f = v => v.toFixed(1);
    const hlp = (id, x0, y0, x1, y1, z) => `<polygon class="x17-hl" id="x17h-${id}" points="${pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    const lab = (x, y, z, a, b, dy = 0) => text(x, y, z, a, 'nm', dy) + (b ? text(x, y, z, b, 'sb', dy + 16) : '');
    let s = I.grid(-3, 23, -2, 10);
    s += box(-0.3, -0.3, 0, 20.6, 8.6, .25, 'x17-tray') + box(0, 0, .25, 19.6, 8, .08, 'x17-pcb');
    // traces port -> ASIC
    for (let i = 0; i < 8; i++) s += `<polyline class="x17-tr" points="${pts([[19.6, PY(i), .34], [17.4, PY(i), .34], [15.2, TY(i), .34]])}"/>`;
    // power path, standby, I2C bus
    for (const i of [0, 1]) s += `<polyline class="x17-pw" id="x17pw${i}" points="${pts(PWR(i).slice(0, -2))}"/>`;
    s += `<polyline class="x17-sb" points="${pts(STBY)}"/>`;
    s += `<polyline class="x17-i2c" points="${pts([[1.0, 7.65, .36], [19.0, 7.65, .36]])}"/>` + ['inlet', 'asic', 'psu', 'fan3'].map(k => `<polyline class="x17-i2c" points="${pts(BUS[k].slice(2))}"/>`).join('') + `<polyline class="x17-i2c" points="${pts(BUS.inlet.slice(0, 2))}"/>`;
    // fans (FRU, dashed)
    for (let j = 3; j >= 0; j--) {
      const {y0, yc, zc} = FAN(j);
      s += box(.2, y0, .33, 1.4, 1.8, 1.25, 'x17-fan') + box(.35, y0 + .55, 1.58, .5, .7, .12, 'x17-fanh');
      s += `<polygon class="x17-fanc" points="${pts(Array.from({length: 20}, (_, k) => [1.6, yc + .7 * Math.cos(k / 20 * 6.283), zc + .7 * Math.sin(k / 20 * 6.283) * 1.1]))}"/><polyline class="x17-bl" id="x17bl${j}"/>`;
    }
    s += hlp('fans', 0, -.1, 1.9, 8.1, .3);
    s += text(.9, -.2, 2.5, 'พัดลม 4 ตัว', 'nm', -10) + text(.9, -.2, 2.5, 'ลมร้อนออกทางหลัง', 'sb', 6);
    s += `<circle class="x17-lamp" id="x17l-fan3" r="5" cx="${f(P(.9, 4.9, 1.6)[0])}" cy="${f(P(.9, 4.9, 1.6)[1])}"/>`;
    // PSUs (slide out as FRU)
    for (const i of [1, 0]) {
      const y = PSUY(i);
      s += `<g id="x17psu${i}">${box(2.1, y, .33, 4.2, 1.7, 1.0, 'x17-psu')}${fx(6.3, y + .3, y + 1.4, .55, 1.1, 'dk')}${I.fy(y + 1.7, 2.75, 3.9, .45, 1.2, 'x17-grille')}${I.fy(y + 1.7, 2.2, 2.5, .45, 1.0, 'x17-latch')}${I.line([2.05, y + .35, 1.5], [2.05, y + 1.35, 1.5], 'x17-handle')}${text(4.9, y + .85, 1.33, 'PSU ' + (i + 1), 'nm x17-dkl', 5)}</g>`;
    }
    s += hlp('psu', 1.9, .1, 6.6, 4.1, .3);
    s += text(-1.2, 2.1, .6, 'AC แร็ก', 'nm', -14) + text(4.2, 0, 1.4, 'PSU 54 V', 'sb', -6);
    // CPU, IBC, BMC
    s += `<g id="x17cpu">${box(7.4, .5, .33, 2, 1.8, .3, 'x17-chip')}<circle class="x17-pin1" r="2.5" cx="${f(P(7.6, .7, .63)[0])}" cy="${f(P(7.6, .7, .63)[1])}"/>${text(8.4, 1.4, .63, 'CPU', 'x17-pl x17-onchip', 4)}<polyline class="hx" points="${pts([[7.6, .7, .64], [9.2, 2.1, .64]])}" style="stroke:#fff;stroke-width:2.5"/></g>`;
    s += text(9.2, .3, .63, 'ซีพียู รัน OS', 'sb', -14);
    s += box(7.6, 3.0, .33, 1.4, 1.4, .5, 'x17-ibc') + text(8.3, 3.7, .83, 'IBC', 'x17-pl x17-dkl', 4) + text(8.3, 3.0, .83, '12 V', 'sb', -8);
    s += box(7.4, 5.8, .33, 1.7, 1.3, .3, 'x17-bmc') + text(8.25, 6.45, .63, 'BMC', 'nm', 5);
    s += hlp('bmc', 7.2, 5.6, 9.3, 7.3, .3) + hlp('cpu', 7.2, .3, 9.6, 2.5, .3) + hlp('ibc', 7.4, 2.8, 9.2, 4.6, .3) + hlp('vrm', 11.1, 5.9, 15.0, 7.0, .3) + hlp('inlet', 18.5, 6.9, 19.4, 7.7, .3);
    // VRMs + ASIC with heatsink fins along the airflow
    for (let k = 0; k < 3; k++) s += box(11.3 + k * 1.3, 6.1, .33, .9, .7, .35, 'x17-vrm');
    s += text(12.6, 6.8, .3, 'VRM 0.8 V ชิดชิป', 'sb', 18);
    s += box(A.x, A.y, .33, A.w, A.d, .5, 'x17-chip');
    for (let k = 0; k < 8; k++) s += box(A.x + .2, A.y + .2 + k * .44, .83, A.w - .4, .1, .75, 'x17-fin');
    s += hlp('asic', A.x - .3, A.y - .3, A.x + A.w + .3, A.y + A.d + .3, .3);
    s += text(15.2, -.6, .5, 'ชิปสวิตช์ (ASIC)', 'nm', -16) + `<text class="x17-t warm" id="x17tch" x="${f(P(15.2, -.6, .5)[0])}" y="${f(P(15.2, -.6, .5)[1] + 2)}" text-anchor="middle"></text>`;
    s += `<circle class="x17-lamp" id="x17l-asic" r="5" cx="${f(P(14.6, 5.4, 1.75)[0])}" cy="${f(P(14.6, 5.4, 1.75)[1])}"/>`;
    // front panel with ports, a blank slot and the inlet sensor
    s += box(19.6, -.3, .25, .4, 8.6, 1.15, 'x17-cage');
    for (let i = 0; i < 8; i++) {
      s += fx(20, PY(i) - .36, PY(i) + .36, .45, 1.05, 'x17-sock') + `<polygon class="x17-hl" id="x17h-p${i}" points="${pts([[20, PY(i) - .45, .38], [20, PY(i) + .45, .38], [20, PY(i) + .45, 1.12], [20, PY(i) - .45, 1.12]])}"/>`;
      s += text(20.3, PY(i), .1, String(i + 1), 'x17-pl', 16);
    }
    s += `<polygon id="x17blank" points="${pts([[20, 7.95, .45], [20, 8.25, .45], [20, 8.25, 1.05], [20, 7.95, 1.05]])}"/>`;
    s += text(20.6, -.6, 1.3, 'พอร์ตด้านหน้า', 'nm', -6);
    s += box(18.8, 7.2, .33, .35, .25, .2) + `<circle class="x17-lamp" id="x17l-inlet" r="5" cx="${f(P(19.0, 7.3, .7)[0])}" cy="${f(P(19.0, 7.3, .7)[1])}"/>`;
    s += `<text class="x17-t cold" id="x17tin" x="${f(P(20.6, -.6, 1.3)[0])}" y="${f(P(20.6, -.6, 1.3)[1] + 12)}" text-anchor="middle"></text>`;
    s += Object.entries(FWD).map(([k, i]) => text(21.7, PY(i), .2, 'เซิร์ฟเวอร์ ' + k, 'x17-pl', -2)).join('');
    // forwarding table callout above the ASIC
    s += `<g class="x17-ft" id="x17ft" transform="translate(860,150)"><rect width="156" height="84" rx="4"/><text x="10" y="18" style="font:600 12px var(--sans);fill:var(--ink2)">ตารางในชิป (ตัวอย่าง)</text>
      ${[['A', 1], ['B', 7], ['C', 2]].map(([k, p], r) => `<g class="x17-fr" data-k="${k}"><rect x="4" y="${25 + r * 19}" width="148" height="18"/><text x="12" y="${38 + r * 19}">${k} → พอร์ต ${p}</text></g>`).join('')}</g>`;
    // moving things
    for (let k = 0; k < N_AIR; k++) s += `<circle class="x17-air" id="x17a${k}" r="4.6" style="opacity:0"/>`;
    for (let k = 0; k < 3; k++) s += `<circle class="x17-dot" id="x17d${k}" r="5"/>`;
    s += `<circle id="x17poll" r="5.5" style="opacity:0"/><circle class="x17-heat" id="x17heat" r="6"/>`;
    for (let k = 0; k < 6; k++) s += `<g class="x17-pk" id="x17pk${k}" style="opacity:0"><rect x="-34" y="-30" width="68" height="22" rx="4"/><text x="0" y="-14.5" text-anchor="middle"></text></g>`;
    return s;
  },
  init(api) { fans(api); },
  before(api, k) {
    reset(api); STBYON = false; HELD = null; BURST = 0;
    tIn = 25; pW = 160; th = 0.30; blank = true; temps(api);
    sens = {inlet: 27, asic: 88, fan3: 2100};
    [fwdLog, powerB, heatLog, evLog][k](api);
    if (k === 3) TH.forEach(t => lamp(api, t.k, ''));
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    AIRON = k >= 2; TRAF = k === 0; PWRON = k === 1; POLL = k === 3;
    const tasks = [spin(api)];
    if (k === 0) tasks.push(traffic(api));
    if (k === 1) tasks.push(powerLoop(api));
    if (k === 3) tasks.push(pollLoop(api));
    await Promise.all(tasks);
    api.chip(null); hl(api, []); airOff(api);
  },
  cue(api, step, i) {
    const chipAt = (p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
    const PSUC = [4.2, 0, 1.4], ASC = [13.1, 2.2, 1.6], BMCC = [8.25, 6.45, .6], FANC = [.9, 4.9, 1.6];
    if (step === 0) {
      if (i === 0) { hl(api, ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']); chipAt([20.3, 4, 1.2], -190, -60, 'พอร์ตด้านหน้า'); fire(api.sleep(1800).then(() => { hl(api, ['fans']); chipAt(FANC, 20, -60, 'พัดลมด้านหลัง'); })); }
      if (i === 1) { hl(api, ['asic']); chipAt(AC, 40, -92, 'สวิตช์ส่งข้อมูลระหว่างเซิร์ฟเวอร์'); }
      if (i === 2) { hl(api, ['p0']); chipAt([20.3, PY(0), 1.2], -170, -50, 'หัวแพ็กเก็ตบอกปลายทาง'); fire(pkt(api, 0, 0, 6, 'ถึง B').then(p => p.rest())); }
      if (i === 3) { hl(api, ['p0', 'asic']); api.chip(null); fire(pkt(api, 1, 0, 6, 'ถึง B').then(p => { HELD = p; })); }
      if (i === 4) { hl(api, ['asic', 'p6']); fwdRow(api, 'B'); api.q('#x17ft').classList.add('on'); chipAt(AC, 40, -92, 'อ่านหัว B → เปิดตาราง → พอร์ต 7'); api.log([++pkN, 'B', '1 (A)', '<b>7</b>']); const p = HELD; HELD = null; if (p) fire(p.rest()); else fire(pkt(api, 1, 0, 6, 'ถึง B').then(q => q.rest())); }
      if (i === 5) { hl(api, ['asic', 'p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']); fwdRow(api, ''); api.q('#x17ft').classList.remove('on'); chipAt(AC, 40, -92, `${nPorts} × ${gbps}G = ${(nPorts * gbps / 1000).toFixed(1)} Tb/s`); BURST = 6; }
      if (i === 6) { hl(api, ['asic']); chipAt(AC, 40, -92, `b คือบิต B คือไบต์ 1 B = 8 b ดังนั้น ${(nPorts * gbps / 1000).toFixed(1)} Tb/s = ${(nPorts * gbps / 8000).toFixed(1)} TB/s`); }
      if (i === 7) { hl(api, ['asic']); chipAt(AC, 40, -92, 'อ่านหัวแพ็กเก็ต แล้วส่งออกพอร์ตที่ถูก'); fire(sendFwd(api, 'B', 'C', 2)); }
    }
    if (step === 1) {
      if (i === 0) { hl(api, ['psu']); chipAt(PSUC, -20, -40, 'AC จากแร็ก → PSU 1 และ PSU 2'); }
      if (i === 1) { hl(api, ['psu']); chipAt(PSUC, -20, -40, 'PSU แปลง AC เป็น 54 V'); }
      if (i === 2) { hl(api, ['ibc']); chipAt([8.3, 3.7, .83], 30, -50, '54 V → IBC → 12 V'); fire(api.sleep(1800).then(() => { hl(api, ['vrm', 'asic']); chipAt([12.6, 6.4, .7], -60, 50, '12 V → VRM → 0.8 V ให้ชิป'); })); }
      if (i === 3) { hl(api, ['vrm', 'asic']); chipAt([12.6, 6.4, .7], -120, 50, `${chipW} W: ที่ 54 V = ${(chipW / 54).toFixed(1)} A แต่ที่ 0.8 V = ${f0(chipW / 0.8)} A`); }
      if (i === 4) { hl(api, ['vrm']); api.qa('.x17-pw').forEach(e => e.classList.add('hot')); chipAt([12.6, 6.4, .7], -60, 50, 'กระแสสูง สายร้อน ช่วงนี้ต้องสั้นที่สุด', 'may'); fire(api.sleep(2600).then(() => api.qa('.x17-pw').forEach(e => e.classList.remove('hot')))); }
      if (i === 5) { hl(api, ['bmc']); STBYON = true; chipAt(BMCC, -60, 46, 'ไฟ standby เลี้ยง BMC ทันทีที่เสียบปลั๊ก'); }
      if (i === 6) { hl(api, ['psu']); chipAt(PSUC, -20, -40, 'ถอด PSU 1 ออก PSU 2 จึงจ่ายแทน', 'may'); fire(psuSlide(api, 0, true)); api.q('#x17pw0').classList.add('off'); cardPower(api); powerB(api); }
      if (i === 7) { hl(api, ['psu', 'ibc', 'vrm']); chipAt(PSUC, -20, -40, 'เสียบคืนแล้ว AC → 54 V → 12 V → 0.8 V'); fire(psuSlide(api, 0, false)); api.q('#x17pw0').classList.remove('off'); cardPower(api); powerB(api); }
    }
    if (step === 2) {
      if (i === 0) { hl(api, ['asic']); chipAt(ASC, 70, -40, `ชิปกิน ${pW} W ไฟกลายเป็นความร้อน`); fire(heatRise(api)); }
      if (i === 1) { hl(api, ['asic']); chipAt(ASC, 70, -40, 'ชิป → ฝาชิป → TIM → ครีบฮีตซิงก์ → ลม'); fire(heatRise(api).then(() => heatRise(api))); }
      if (i === 2) { hl(api, ['asic', 'fans']); chipAt(ASC, 70, -40, 'ลมเย็นเข้าทางหน้า ผ่านฮีตซิงก์ แล้วออกทางหลังเป็นลมร้อน'); }
      if (i === 3) { hl(api, ['asic']); chipAt(ASC, 70, -40, `θ รวม ${th.toFixed(2)} °C ต่อ W`); }
      if (i === 4) { hl(api, ['asic', 'inlet']); chipAt(ASC, 70, -40, `ชิป = อากาศเข้า + P × θ = ${tIn} + ${pW} × ${th.toFixed(2)}`); }
      if (i === 5) {
        tIn = 25; cardHeat(api); temps(api); hl(api, ['inlet', 'asic']);
        chipAt(ASC, 70, -40, `อากาศเข้า 25 °C ชิป ${chipT().toFixed(0)} °C`); api.log([`${tIn} °C`, `${(pW * th).toFixed(0)} °C`, `<b>${chipT().toFixed(0)} °C</b>`, 'ปิด']);
        fire(api.sleep(2600).then(() => { tIn = 40; cardHeat(api); temps(api); chipAt(ASC, 70, -40, `อากาศเข้า 40 °C ชิปขึ้นเป็น ${chipT().toFixed(0)} °C ส่วนต่างยัง ${(pW * th).toFixed(0)} °C`, 'may'); api.log([`${tIn} °C`, `${(pW * th).toFixed(0)} °C`, `<b>${chipT().toFixed(0)} °C</b>`, 'ปิด']); }));
      }
      if (i === 6) { hl(api, ['inlet']); chipAt([19, 7.3, .7], -230, -40, 'จดอุณหภูมิอากาศเข้าทุกครั้งที่วัด'); }
      if (i === 7) { blank = false; cardHeat(api); temps(api); const [x, y] = I.P(20, 8.1, 1.1); api.chip(x - 150, y - 40, 'ลืมปิดฝาช่องว่าง ลมรั่ว ชิปร้อนขึ้นราว 10 °C', 'may'); api.log([`${tIn} °C`, `${(pW * th).toFixed(0)} °C`, `<b>${chipT().toFixed(0)} °C</b>`, 'เปิด']); }
    }
    if (step === 3) {
      if (i === 0) { hl(api, ['bmc']); chipAt(BMCC, -60, 46, 'BMC คอมพิวเตอร์เล็กแยกจากซีพียูหลัก'); }
      if (i === 1) { hl(api, ['bmc']); STBYON = true; chipAt(BMCC, -60, 46, 'ใช้ไฟ standby ทำงานตั้งแต่เสียบปลั๊ก'); }
      if (i === 2) { api.q('#x17cpu').classList.add('hang'); hl(api, ['cpu', 'bmc']); chipAt([8.4, .5, .63], 20, -40, 'ซีพียูหลักค้าง แต่ BMC ยังถามเซนเซอร์ผ่าน I2C', 'bad'); ev(api, 'CPU', 'ซีพียูหลักไม่ตอบ', 'bad'); }
      if (i === 3) { hl(api, ['bmc', 'asic', 'inlet']); chipAt(BMCC, -60, 46, 'เทียบกับเกณฑ์ เตือน และ วิกฤต'); for (const t of TH.slice(0, 2)) lamp(api, t.k, stat(t, sens[t.k])[1]); }
      if (i === 4) { hl(api, ['fans']); fanRate = [1, 1, .45, 1]; const t = TH[2]; lamp(api, 'fan3', stat(t, sens.fan3)[1]); chipAt(FANC, 20, -30, 'Fan 3 2,100 RPM ต่ำกว่า 3,000 = เตือน', 'may'); }
      if (i === 5) { hl(api, ['bmc']); for (const t of TH) { const [st, c] = stat(t, sens[t.k]); lamp(api, t.k, c); ev(api, 'BMC', `${t.n} ${f0(sens[t.k])} ${t.u} ${st}`, c === 'ok' ? '' : c); } chipAt(BMCC, -60, 46, 'BMC จดลง event log พร้อมเวลา'); }
      if (i === 6) { hl(api, ['bmc', 'cpu']); chipAt(BMCC, -60, 46, 'อ่าน BMC และ event log ก่อนถอดปลั๊ก'); }
      if (i === 7) { hl(api, ['bmc', 'psu', 'asic', 'fans']); chipAt(BMCC, -60, 46, 'BMC เฝ้าไฟ ความร้อน และพัดลม ตามเกณฑ์ที่ตั้งไว้'); }
    }
    if (step === 'lab') {
      if (i === 0) { hl(api, ['psu', 'asic', 'fans']); fire(Promise.all([powerDots(api, 1800), spinFor(api, 4000, true)])); }
      if (i === 1) { hl(api, ['psu']); fire(powerDots(api, 2000).then(() => powerDots(api, 2000))); }
      if (i === 2) { hl(api, ['fans', 'p7']); fanRate = [1, 1, .25, 1]; fire(spinFor(api, 6000, true).finally(() => { fanRate = [1, 1, 1, 1]; airOff(api); })); }
      if (i === 3) { hl(api, ['psu', 'asic', 'fans', 'bmc']); fire(Promise.all([powerDots(api, 1800), poll(api, 'fan3')])); }
    }
  },
  lab: {
    say: [
      "ในโหมดนี้ เราจะใส่อาการเสียให้เครื่องหนึ่งแบบ แล้วเปิดเครื่องดู",
      "ลองเลือก PSU 1 ไม่จ่ายไฟ แล้วกดเปิดเครื่อง ดูว่าเครื่องยังทำงานได้ไหม และ event log จดอะไรไว้",
      "จากนั้นลองพัดลมตัวที่ 3 หมุนช้า สังเกตว่าอาการไปโผล่ที่พอร์ตมุมหนึ่ง ทั้งที่ต้นเหตุอยู่ที่พัดลม",
      "ทุกครั้งให้ถามตัวเองก่อนว่า เส้นทางไหนพัง ไฟเข้า ข้อมูลออก หรือความร้อนออก แล้วค่อยอ่านเฉลยด้านข้าง"],
    name: 'หาเส้นทางที่พัง', run: 'เปิดเครื่อง',
    photos: [{f: 'fan_module.jpg', t: 'พัดลมแต่ละตัวมีมือจับสีฟ้าและเลขช่อง ถ้า BMC บอกว่า Fan 3 ช้า ให้ดูเลขช่องนี้ก่อนเปลี่ยน'}, {f: 'psu_module_pulled.jpg', t: 'ตารางบน PSU บอกว่าไฟเขียวติดค้างคือปกติ ไฟส้มกะพริบคือเสีย'}],
    enter: labEnter,
    async go(api) {
      reset(api); evLog(api); api.side(labSide(api));
      const F = FAULTS[fault].id;
      blank = F !== 'blank'; tIn = 25; temps(api);
      const s = {inlet: 25, asic: Math.round(tIn + pW * th + (blank ? 0 : 10)), fan3: F === 'fan' ? 2100 : 9000};
      if (F === 'psu') { await psuSlide(api, 0, true); api.q('#x17pw0').classList.add('off'); }
      if (F === 'fan') fanRate = [1, 1, .25, 1];
      if (F === 'cpu') api.q('#x17cpu').classList.add('hang');
      ev(api, 'BMC', 'เปิดเครื่อง');
      const flow = airflow(api, 6200); flow.catch(() => {});
      await powerDots(api, 1800);
      if (F === 'psu') ev(api, 'PSU 1', 'ไม่มีไฟออก PSU 2 จ่ายแทน', 'may');
      if (F === 'cpu') ev(api, 'CPU', 'ซีพียูหลักไม่ตอบ', 'bad');
      const pairs = F === 'fan' ? [[0, 6], [6, 7], [7, 1]] : [[0, 6], [6, 1], [1, 0]];
      await Promise.all(pairs.map(async ([a, b], j) => {
        await api.sleep(j * 200);
        const bad = F === 'fan' && b === 7;
        const p = await pkt(api, j, a, b, bad ? 'error' : `→ ${b + 1}`, bad);
        await p.rest();
      }));
      if (F === 'fan') { hl(api, ['p7']); ev(api, 'พอร์ต 8', 'มี error พอร์ตมุมนี้', 'bad'); }
      if (F === 'blank') { const [x, y] = I.P(20, 8.1, 1.1); api.chip(x - 150, y - 40, 'ช่องที่ว่างไม่ได้ปิดฝา ลมจึงรั่วออก', 'may'); }
      for (const t of TH) {
        await poll(api, t.k);
        const [st, c] = stat(t, s[t.k]); lamp(api, t.k, c);
        ev(api, 'BMC', `${t.n} ${f0(s[t.k])} ${t.u} ${st}`, c === 'ok' ? '' : c);
      }
      await flow;
      airOff(api); hl(api, []); api.chip(null);
      const R = {
        none: '<b class="ok">ทุกเส้นทางปกติ</b> PSU จ่ายไฟครบสองตัว ลมผ่านได้ครบ และเซนเซอร์ทุกตัวอยู่ในเกณฑ์',
        psu: '<b class="may">เส้นทางไฟเข้าพัง</b> PSU 1 ไม่จ่ายไฟ แต่ <b>PSU 2 จ่ายแทน</b> เครื่องจึงยังทำงานได้ PSU เป็น FRU ที่ถอดเปลี่ยนที่หน้างานได้ และ BMC จดเหตุการณ์นี้ไว้ใน event log แล้ว',
        fan: '<b class="bad">เส้นทางความร้อนออกพัง</b> อาการที่เห็นคือพอร์ตมุมหนึ่งมี error แต่ต้นเหตุคือ <b>พัดลมหมุนช้า</b> (Fan 3 อยู่ในช่วงเตือน) จึงควรดูความร้อนกับพัดลมก่อนโทษพอร์ต',
        blank: `<b class="bad">เส้นทางความร้อนออกพัง</b> ช่องที่ว่างไม่ได้ปิดฝา ทำให้ลมรั่ว ชิปจึงขึ้นไปถึง ${s.asic} °C <b>ร้อนกว่าเครื่องอื่นราว 10 °C</b> ทั้งที่อากาศเข้าเท่ากัน`,
        cpu: '<b class="may">สามเส้นทางยังปกติ</b> ซีพียูหลักค้าง แต่ BMC ใช้ไฟ standby จึงยังอ่านเซนเซอร์และจด log ได้ ควร <b>อ่าน BMC และ event log ก่อนถอดปลั๊ก</b>'
      };
      api.side(labSide(api, R[F]));
    }
  }
});
}
