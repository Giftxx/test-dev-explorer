/* เครื่องมือทดสอบ เล่ม 4 · หน้า 15 JTAG ลงโปรแกรม CPLD และ FPGA
   Facts: TestBench/handbook/summary5/p15_jtag_prog.py (chain, IDCODE 32 bit first bit 1, BYPASS, file types svf/xsvf/jed/bit/mcs/stapl,
   OpenOCD svf -tap -nil -ignore_error, adapter speed kHz, machxo3.cfg 0x612b3043 2100E vs 0x612b4043 4300E, SRAM vs flash, CPLD power cycle).
   Real computation: IDCODE hex <-> 32-bit compare, N x 32 bits for a chain, shift time = bits / TCK, OpenOCD command built from settings. */
{
/* real station PC: dark tower (front panel, drive bays, vents, power button + LED) and a monitor on a stand */
const stationPC = (I, x, y, w, d, h, mx, my, ledId) => {
  const F = (a, col, sw = .6) => `<polygon points="${I.pts(a)}" style="fill:${col};stroke:#00000066;stroke-width:${sw}"/>`;
  const L = (a, b, col, sw) => { const [x1, y1] = I.P(...a), [x2, y2] = I.P(...b); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="stroke:${col};stroke-width:${sw}"/>`; };
  const Y = y + d, R = (x0, x1, z0, z1, col) => F([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]], col);
  let s = I.cbox(mx + .7, my, 0, 1.0, .9, .08, '#1d1f22') + I.cbox(mx + 1.1, my + .3, .08, .22, .22, 1.0, '#2a2d31');
  s += I.cbox(mx, my + .45, 1.0, 2.4, .14, 1.75, '#16181b');
  const SY = my + .59; s += F([[mx + .1, SY, 1.1], [mx + 2.3, SY, 1.1], [mx + 2.3, SY, 2.65], [mx + .1, SY, 2.65]], '#0e2233');
  for (let k = 0; k < 4; k++) s += L([mx + .25, SY, 2.45 - k * .3], [mx + .9 + (k % 3) * .4, SY, 2.45 - k * .3], '#3ddc84', 1.4);
  s += I.cbox(x, y, 0, w, d, h, '#2b2e33') + R(x + .12, x + w - .12, .12, h - .12, '#1c1e21');
  s += R(x + .25, x + w - .25, h - .6, h - .3, '#3a3e44') + R(x + .25, x + w - .25, h - 1.0, h - .7, '#3a3e44');
  s += L([x + .5, Y, h - .45], [x + w - .5, Y, h - .45], '#0b0c0e', 1.2) + L([x + .5, Y, h - .85], [x + w - .5, Y, h - .85], '#0b0c0e', 1.2);
  for (let k = 0; k < 6; k++) s += L([x + .35, Y, .35 + k * .17], [x + w - .35, Y, .35 + k * .17], '#3d4146', 1);
  const [bx, by] = I.P(x + w / 2 - .2, Y, h - 1.4), [lx, ly] = I.P(x + w / 2 + .35, Y, h - 1.4);
  s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" style="fill:#3d4146;stroke:#0b0c0e;stroke-width:1"/>`;
  s += `<circle id="${ledId}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.4" style="fill:#3ddc84;stroke:#0d5a2c;stroke-width:.6"/>`;
  return s;
};
const f1 = v => v.toFixed(1);
const hex8 = n => '0x' + (n >>> 0).toString(16).padStart(8, '0');
const bits32 = n => [...Array(32)].map((_, i) => (n >>> (31 - i)) & 1);   // MSB first
const ID21 = 0x612b3043, ID43 = 0x612b4043;
const IDNAME = {[ID21]: 'MachXO3LF-2100E', [ID43]: 'MachXO3LF-4300E'};

/* ---------- scene ---------- */
let I, CHAIN = [], PTS = {};
const SP = (x, y, z = 0) => I.P(x, y, z);
const HDR = [1.2, 6.6], CP = {x: 4, y: 2.2, w: 2.3}, FP = {x: 9.2, y: 1.4, w: 3.4}, FL = {x: 13.6, y: 2.6};
function buildPts() {
  const pc = SP(-3, 9.6, 1.6), pod = SP(-.7, 11.1, .8), hdr = SP(HDR[0] + .5, HDR[1] + .3, .6);
  const z = .3;
  PTS = {
    usb: [pc, [pc[0] + 40, pc[1] + 40], pod],
    rib: [pod, [pod[0] + 20, pod[1] - 30], hdr],
    tdi: [hdr, SP(1.7, 3.3, z), SP(CP.x, 3.3, z), SP(CP.x + CP.w / 2, CP.y + CP.w / 2, .8)],
    mid: [SP(CP.x + CP.w / 2, CP.y + CP.w / 2, .8), SP(CP.x + CP.w + .3, 3.1, z), SP(FP.x, 3.1, z), SP(FP.x + FP.w / 2, FP.y + FP.w / 2, .9)],
    tdo: [SP(FP.x + FP.w / 2, FP.y + FP.w / 2, .9), SP(FP.x + FP.w / 2, FP.y + FP.w + .6, z), SP(2.4, FP.y + FP.w + .6, z), SP(2.4, HDR[1], z), hdr],
    cfg: [SP(FL.x + .6, FL.y + .5, .6), SP(FL.x - .2, FL.y + .5, z), SP(FP.x + FP.w / 2, FP.y + FP.w / 2, .9)],
    toC: [pc, [pc[0] + 40, pc[1] + 40], pod, [pod[0] + 20, pod[1] - 30], hdr, SP(1.7, 3.3, z), SP(CP.x, 3.3, z), SP(CP.x + CP.w / 2, CP.y + CP.w / 2, .8)],
    toF: [pc, [pc[0] + 40, pc[1] + 40], pod, [pod[0] + 20, pod[1] - 30], hdr, SP(1.7, 3.3, z), SP(CP.x, 3.3, z), SP(CP.x + CP.w / 2, CP.y + CP.w / 2, .8), SP(CP.x + CP.w + .3, 3.1, z), SP(FP.x, 3.1, z), SP(FP.x + FP.w / 2, FP.y + FP.w / 2, .9)],
    toFl: [pc, [pc[0] + 40, pc[1] + 40], pod, [pod[0] + 20, pod[1] - 30], hdr, SP(1.7, 3.3, z), SP(CP.x, 3.3, z), SP(CP.x + CP.w / 2, CP.y + CP.w / 2, .8), SP(CP.x + CP.w + .3, 3.1, z), SP(FP.x, 3.1, z), SP(FP.x + FP.w / 2, FP.y + FP.w / 2, .9), SP(FL.x - .2, FL.y + .5, z), SP(FL.x + .6, FL.y + .5, .6)]
  };
  CHAIN = [...PTS.tdi, ...PTS.mid.slice(1), ...PTS.tdo.slice(1)];
}
function along(pts, t) {
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; } d -= seg[i]; }
  return pts[0];
}

/* ---------- state + motion ---------- */
// S: power on, fpga SRAM loaded?, flash has image?, cpld running version, cpld stored version
let S, ph = 0, BITS = 0, rate = 1, shiftOut = -1, shiftId = ID21, hlOn = new Set(), tok = null, cfgLoad = 0, mode = 'chain', badTdo = 0;
const fresh = () => ({pwr: 1, fpga: 0, flash: 0, cRun: 'v1.2', cStore: 'v1.2', fpwr: 1});
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const hl = (...ids) => { hlOn = new Set(ids.map(i => 'x15h' + i)); };
function cells(api) {
  api.qa('.x15-fc').forEach((c, i) => c.classList.toggle('on', S.pwr && (S.fpga || (cfgLoad > i / 16)) ? true : false));
  api.qa('.x15-cc').forEach(c => c.classList.toggle('on', !!S.cStore));
  api.q('#x15flb').setAttribute('width', S.flash ? 60 : 0);
  api.q('#x15flt').textContent = S.flash ? 'มี .mcs' : 'ว่าง';
  api.q('#x15cv').textContent = `CPLD รัน ${S.pwr ? S.cRun : '-'} / เก็บไว้ ${S.cStore}`;
  api.q('#x15fv').textContent = `FPGA: ${!S.pwr ? 'ไม่มีไฟ' : S.fpga ? (S.fpga === 2 ? 'รันค่าจาก flash' : 'รันค่าจาก .bit (SRAM)') : 'ยังไม่มีค่า'}`;
  api.q('#x15dim').style.opacity = S.pwr ? 0 : .45;
  api.q('#x15pwr').style.opacity = S.pwr ? 1 : .15;
  api.q('#x15fdim').style.opacity = S.fpwr ? 0 : .5;
}
function strip(api, id, upto = 32) {
  const b = bits32(id);
  api.qa('.x15-b').forEach((g, i) => {
    const bit = 31 - i, shown = bit < upto;
    g.querySelector('text').textContent = shown ? b[i] : '';
    g.setAttribute('class', 'x15-b' + (shown ? ' on' : '') + (bit === 0 && shown ? ' b0' : '') + (shown && ((id ^ ID21) >>> bit) & 1 && id !== ID21 ? ' diff' : ''));
  });
  api.q('#x15idt').textContent = upto >= 32 ? `IDCODE ${hex8(id)}${IDNAME[id] ? ' = ' + IDNAME[id] : ''}` : `กำลังเลื่อนออกทาง TDO … ${upto} / 32 บิต`;
}
function frame(api, dt) {
  ph += dt * .001;
  const sp = .18 * rate;
  // bits along the chain (TDI -> CPLD -> FPGA -> TDO), or a file token to its target
  const dots = api.qa('.x15-bit');
  dots.forEach((d, i) => {
    if (mode === 'off' || !S.pwr) { d.style.opacity = 0; return; }
    const t = (ph * sp + i / dots.length) % 1;
    api.at(d, along(CHAIN, t)); d.style.opacity = 1;
    d.classList.toggle('bad', !!badTdo && t > .7 && i % 3 === 0);
  });
  api.qa('.x15-clk').forEach((c, i) => { c.style.strokeDashoffset = f1(-ph * 60 * rate); });
  if (tok) {
    tok.t = Math.min(1, tok.t + dt * .00045);
    const g = api.q('#x15tok'); g.style.opacity = 1; api.at(g, along(PTS[tok.path], tok.t)); g.querySelector('text').textContent = tok.label;
    if (tok.t >= 1) { const d = tok.done; tok = null; g.style.opacity = 0; d && d(); }
  }
  if (cfgLoad > 0 && cfgLoad < 1) { cfgLoad = Math.min(1, cfgLoad + dt * .0005); const g = api.q('#x15cfg'); g.style.opacity = 1; api.at(g, along(PTS.cfg, (ph * 1.4) % 1)); if (cfgLoad >= 1) { S.fpga = 2; g.style.opacity = 0; } cells(api); }
  if (shiftOut >= 0 && shiftOut < 32) { shiftOut = Math.min(32, shiftOut + dt * .006 * rate); strip(api, shiftId, Math.floor(shiftOut)); }
  api.q('#x15usb').style.opacity = Math.sin(ph * 18) > 0 ? 1 : .25;
  api.qa('.x15-hl').forEach(h => { const on = hlOn.has(h.id); h.classList.toggle('on', on); if (on) h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const dt = (k - last) * ms; last = k; frame(api, dt); }); }
async function motion(api, cond = talking) { do { await ambient(api, 1500); await api.sleep(10); } while (cond()); }
function send(api, path, label, done) { tok = {path, label, t: 0, done}; }
function setT(api, lines) { api.qa('.x15-tl').forEach((t, i) => { t.textContent = lines[i] || ''; }); }
function term(api, lines) { tyTok++; setT(api, lines); }
let tyTok = 0;
function typeTerm(api, lines, done) {
  const my = ++tyTok; setT(api, []);
  fire((async () => {
    for (let i = 0; i < lines.length; i++) {
      const ch = Array.from(lines[i]);
      for (let n = 2; n < ch.length; n += 2) { if (my !== tyTok) return; setT(api, lines.slice(0, i).concat(ch.slice(0, n).join('') + '▌')); await api.sleep(22); }
      if (my !== tyTok) return; setT(api, lines.slice(0, i + 1)); await api.sleep(260);
    }
    if (done && my === tyTok) done();
  })());
}
function chipXY(api, x, y, z, text, cls) { const [a, b] = SP(x, y, z); api.chip(a, b, text, cls); }
function shift(api, id) { shiftId = id; shiftOut = 0; strip(api, id, 0); }
function reset(api) {
  S = fresh(); rate = 1; shiftOut = -1; tok = null; cfgLoad = 0; mode = 'chain'; badTdo = 0; hl();
  api.q('#x15tok').style.opacity = 0; api.q('#x15cfg').style.opacity = 0;
  strip(api, ID21); cells(api); term(api, ['$ openocd …', '', '']); frame(api, 0); api.chip(null);
}

/* ---------- cards ---------- */
let readId = ID43, nDev = 2;
function cardId(api) {
  const want = bits32(ID21), got = bits32(readId), diff = want.filter((b, i) => b !== got[i]).length;
  const hw = hex8(ID21), hg = hex8(readId);
  const ok = readId === ID21, b0 = (readId & 1) === 1;
  api.cardA('เทียบ IDCODE', 'ค่าที่คาดจาก machxo3.cfg', `<div class="defs"><button data-id="${ID21}" aria-pressed="${readId === ID21}">อ่านได้ 0x612b3043</button><button data-id="${ID43}" aria-pressed="${readId === ID43}">อ่านได้ 0x612b4043</button></div>
    <label class="sl">พิมพ์ค่าที่อ่านได้ <input id="x15in" type="text" value="${hg}" maxlength="10" style="flex:0 0 130px;height:36px;font:500 15px var(--mono)"></label>
    <div class="x15-cmp"><div><small>คาด</small><code>${[...hw].map((c, i) => c === hg[i] ? c : `<em>${c}</em>`).join('')}</code></div><div><small>อ่านได้</small><code>${[...hg].map((c, i) => c === hw[i] ? c : `<em>${c}</em>`).join('')}</code></div>
    <div class="x15-bits">${got.map((b, i) => `<i class="${b !== want[i] ? 'd' : ''}${i === 31 ? ' z' : ''}">${b}</i>`).join('')}</div></div>
    <div class="x15-pick">${ok ? api.res('ตรง ลงโปรแกรมต่อได้', 'ok') : api.res(`ต่างกัน ${diff} บิต หยุดก่อน`, 'bad')} ${b0 ? '' : api.res('บิตแรกไม่เป็น 1 ไม่ใช่ IDCODE', 'bad')}<span>${IDNAME[readId] ? `ตามรายการของ OpenOCD คือ ${IDNAME[readId]}` : 'ไม่มีในรายการของไฟล์นี้'}</span></div>
    <label class="sl">ชิปใน chain <input id="x15n" type="range" min="1" max="6" value="${nDev}"> <b>${nDev} ตัว × 32 = ${nDev * 32} บิต</b></label>`);
  api.A.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { readId = +b.dataset.id >>> 0; cardId(api); shift(api, readId); } };
  api.A.onchange = e => { if (e.target.id === 'x15in') { const v = parseInt(e.target.value.replace(/^0x/i, ''), 16); if (!isNaN(v)) { readId = v >>> 0; cardId(api); shift(api, readId); } } };
  api.A.oninput = e => { if (e.target.id === 'x15n') { nDev = +e.target.value; cardId(api); document.getElementById('x15n').focus(); } };
}
const FILES = [
  {e: '.svf', w: 'ข้อความคำสั่ง JTAG ทีละขั้น อ่านด้วยตาได้', u: 'เครื่องมือกลาง เช่น OpenOCD `svf` และเครื่องทดสอบ boundary scan', to: 'toC', d: 'สั่งตามขั้นในไฟล์ ไปลงที่ชิปที่ไฟล์ทำมาให้'},
  {e: '.xsvf', w: 'SVF แบบ binary ของ Xilinx', u: 'OpenOCD `xsvf` (ไม่ครบทุกคำสั่ง)', to: 'toC', d: 'เหมือน SVF แต่เป็น binary'},
  {e: '.jed', w: 'ไฟล์ JEDEC ของ Lattice', u: 'ชิปที่มี flash ในตัว เช่น CPLD และ MachXO ลงด้วย Diamond Programmer (เดิม ispVM)', to: 'toC', d: 'flash ในตัว CPLD อยู่ครบหลังปิดไฟ'},
  {e: '.bit', w: 'bitstream ของ FPGA', u: 'ลง SRAM ตรง ๆ (Lattice ใช้ลง SPI flash ข้างนอกได้ด้วย) Vivado `PROGRAM.FILE`', to: 'toF', d: 'SRAM ใน FPGA ปิดไฟแล้วหาย'},
  {e: '.mcs', w: 'ไฟล์ PROM สำหรับ flash ข้างนอก', u: 'Vivado สร้างด้วย `write_cfgmem` ลงด้วย `program_hw_cfgmem`', to: 'toFl', d: 'flash ข้าง FPGA ใช้โหลดตอนเปิดเครื่อง'},
  {e: '.stapl .jam', w: 'ภาษา STAPL (JEDEC JESD-71)', u: 'ลงโปรแกรม PLD ผ่าน JTAG', to: 'toC', d: 'ลง PLD ผ่าน JTAG'}
];
let fSel = 3;
function cardFiles(api) {
  const f = FILES[fSel];
  api.cardA('ไฟล์แบบไหน ไปลงที่ไหน', 'กดชนิดไฟล์', `<div class="defs">${FILES.map((x, i) => `<button data-f="${i}" aria-pressed="${i === fSel}">${x.e}</button>`).join('')}</div>
    <div class="x15-pick"><b>${api.esc(f.e)}</b><span>${api.md(f.w)}</span><span>ใช้กับ ${api.md(f.u)}</span><span>ไปลงที่: <b class="to">${api.esc(f.d)}</b></span></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; fSel = +b.dataset.f; cardFiles(api); fileGo(api, fSel); fire(ambient(api, 3200)); };
}
function fileGo(api, i, done) {
  const f = FILES[i];
  hl(f.to === 'toC' ? 'cp' : f.to === 'toF' ? 'fp' : 'fl');
  send(api, f.to, f.e.split(' ')[0], () => {
    if (f.e === '.bit') { S.fpga = 1; } if (f.e === '.mcs') { S.flash = 1; } if (f.e === '.jed') { S.cStore = 'v1.3'; }
    cells(api); done && done();
  });
}
let kHz = 1000, nBits = 1000000, optTap = true, optNil = false, optIgn = false;
const fmtT = s => s >= 1 ? `${s.toFixed(s >= 10 ? 0 : 2)} วินาที` : `${(s * 1000).toFixed(s * 1000 >= 10 ? 0 : 2)} มิลลิวินาที`;
function cardOcd(api) {
  const t = nBits / (kHz * 1000);
  const cmd = `openocd -f interface/ftdi/xxx.cfg -c "transport select jtag" -c "adapter speed ${kHz}" -c "jtag newtap cpld tap -irlen 8 -expected-id 0x612b3043" -c "init" -c "scan_chain" -c "svf cpld_v1_3.svf${optTap ? ' -tap cpld.tap' : ''}${optNil ? ' -nil' : ''}${optIgn ? ' -ignore_error' : ''} -progress" -c "shutdown"`;
  api.cardA('OpenOCD เล่นไฟล์ SVF', 'คำสั่งประกอบจากค่าที่ตั้ง', `<label class="sl">adapter speed <input id="x15k" type="range" min="0" max="5" step="1" value="${[100, 500, 1000, 2000, 5000, 10000].indexOf(kHz)}"> <b>${kHz} kHz = ${kHz / 1000} MHz</b></label>
    <div class="big">${fmtT(t)}<small> อย่างน้อย สำหรับเลื่อน ${nBits.toLocaleString()} บิต (ตัวอย่าง)</small></div>
    <p class="defnote">1 บิตต่อ 1 รอบ TCK ที่ ${kHz} kHz หนึ่งบิตใช้ ${(1000 / kHz).toFixed(kHz > 1000 ? 2 : 1)} ไมโครวินาที</p>
    <div class="defs"><button data-o="tap" aria-pressed="${optTap}">-tap</button><button data-o="nil" aria-pressed="${optNil}">-nil</button><button data-o="ign" aria-pressed="${optIgn}">-ignore_error</button></div>
    <div class="x15-cmd">${api.esc(cmd)}</div>
    ${optIgn ? `<p class="defnote" style="color:var(--r)">-ignore_error ข้ามจุดที่ TDO ไม่ตรง ห้ามใช้ตอนลงจริง</p>` : optNil ? '<p class="defnote">-nil รันโดยไม่แตะสายจริง ใช้ลองไฟล์เท่านั้น</p>' : ''}`);
  api.A.oninput = e => { if (e.target.id === 'x15k') { kHz = [100, 500, 1000, 2000, 5000, 10000][+e.target.value]; rate = Math.max(.3, Math.log10(kHz) - 2); cardOcd(api); document.getElementById('x15k').focus(); } };
  api.A.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === 'tap') optTap = !optTap; if (b.dataset.o === 'nil') optNil = !optNil; if (b.dataset.o === 'ign') optIgn = !optIgn; cardOcd(api); };
}
function cardMem(api, note) {
  api.cardA('ลงที่ไหน แล้วปิดไฟเป็นยังไง', 'กดตามลำดับที่อยากลอง', `<div class="defs"><button data-a="bit">ลง .bit เข้า SRAM</button><button data-a="mcs">ลง .mcs เข้า flash</button><button data-a="jed">ลง .jed เข้า CPLD</button><button data-a="off">ปิดไฟ</button><button data-a="on">เปิดไฟ</button></div>
    <div class="x15-pick"><span>FPGA: <b class="to">${!S.pwr ? 'ไม่มีไฟ' : S.fpga === 1 ? 'รันค่าจาก .bit ใน SRAM' : S.fpga === 2 ? 'รันค่าที่โหลดจาก flash' : 'ยังไม่มีค่า'}</b></span><span>flash ข้าง FPGA: ${S.flash ? 'มีไฟล์ .mcs' : 'ว่าง'}</span><span>CPLD: เก็บไว้ ${S.cStore} รันอยู่ ${S.pwr ? S.cRun : '-'}${S.pwr && S.cRun !== S.cStore ? ' ' + api.res('ยังไม่ปิดเปิดไฟ', 'may') : ''}</span>${note ? `<span>${api.md(note)}</span>` : ''}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (b) memAct(api, b.dataset.a); };
}
function memAct(api, a) {
  if (a === 'bit' || a === 'mcs' || a === 'jed') { if (!S.pwr) { cardMem(api, 'ต้องเปิดไฟก่อนจึงลงได้'); return; } fileGo(api, a === 'bit' ? 3 : a === 'mcs' ? 4 : 2, () => cardMem(api)); fire(ambient(api, 3200)); }
  if (a === 'off') { S.pwr = 0; S.fpga = 0; cfgLoad = 0; cells(api); cardMem(api, 'ไฟดับ: ค่าใน SRAM หายหมด'); }
  if (a === 'on') { S.pwr = 1; S.cRun = S.cStore; if (S.flash) { cfgLoad = .01; fire(ambient(api, 2600)); } cells(api); cardMem(api, S.flash ? 'เปิดไฟ: FPGA โหลดค่าจาก flash เอง' : 'เปิดไฟ: flash ว่าง FPGA จึงไม่มีค่าให้โหลด'); }
}

/* ---------- lab ---------- */
const LO = {chip: 'e21', fpwr: true, spd: 'ok', opt: 'none', cyc: true};
const LOPT = [
  ['chip', 'ชิป CPLD บนบอร์ด (ตัวอย่าง)', [['e21', '2100E ตรงกับไฟล์'], ['e43', '4300E ใส่ผิดรุ่น']]],
  ['fpwr', 'FPGA ใน chain', [[true, 'มีไฟเลี้ยง'], [false, 'ยังไม่มีไฟเลี้ยง']]],
  ['spd', 'adapter speed กับสายยาว', [['ok', '1000 kHz'], ['hi', 'เร็วเกินไป']]],
  ['opt', 'ตัวเลือก svf', [['none', '-tap ปกติ'], ['ign', 'เพิ่ม -ignore_error']]],
  ['cyc', 'หลังลง', [[true, 'ปิดเปิดไฟแล้วอ่านเวอร์ชัน'], [false, 'อ่านเวอร์ชันเลย']]]
];
let labRes = null, ln = 0;
function labCard(api) {
  api.cardA('สภาพบอร์ดและค่าที่ตั้ง', 'เลือกแต่ละแถว แล้วกด ลงโปรแกรม', LOPT.map(([k, t, os]) => `<div class="x15-row"><small>${t}</small><div class="defs">${os.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${LO[k] === v}">${n}</button>`).join('')}</div></div>`).join(''));
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; LO[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; labCard(api); S.fpwr = LO.fpwr ? 1 : 0; cells(api); };
}
const labSide = api => `<div class="blk stepc"><h3><i>?</i>ลงโปรแกรม CPLD ด้วย SVF</h3><p>สถานีทำตามลำดับ scan_chain เทียบ IDCODE เล่นไฟล์ SVF แล้วอ่านเวอร์ชัน ดูว่าแต่ละค่าที่เลือกทำให้หยุดหรือหลุดตรงไหน</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้เริ่ม'}</div></div>
  <div class="blk"><p class="sample">IDCODE สองค่ามาจากรายการของ OpenOCD เลขเวอร์ชันและชื่อไฟล์เป็นตัวอย่าง ส่วน "เร็วเกินไป" เป็นสถานการณ์ตัวอย่าง ไม่ใช่ตัวเลขของสายรุ่นใด</p></div>`;
function labEnter(api) {
  reset(api); labRes = null; S.fpwr = LO.fpwr ? 1 : 0; cells(api); labCard(api);
  api.cardB('log ของสถานี', 'ตัวอย่าง', api.logTable(['#', 'ขั้น', 'ผล'], 'กด ลงโปรแกรม'));
  api.side(labSide(api));
}
const LG = (api, a, r, c) => api.log([++ln, a, api.res(r, c)], c === 'bad' ? 'bad' : '');
async function labGo(api) {
  reset(api); ln = 0; labRes = null; S.fpwr = LO.fpwr ? 1 : 0; cells(api); api.side(labSide(api));
  api.cardB('log ของสถานี', 'ตัวอย่าง', api.logTable(['#', 'ขั้น', 'ผล'], ''));
  const end = html => { labRes = html; api.side(labSide(api)); hl(); mode = 'chain'; badTdo = 0; frame(api, 0); };
  const id = LO.chip === 'e21' ? ID21 : ID43;
  term(api, ['$ openocd … -c "init" -c "scan_chain"', 'อ่าน IDCODE ทุกตัวใน chain']);
  hl('cp', 'fp');
  if (!LO.fpwr) {
    mode = 'chain'; badTdo = 1; await ambient(api, 2600);
    term(api, ['scan_chain: อ่านไม่ครบทุกตัว', 'FPGA ยังไม่มีไฟเลี้ยง']); LG(api, 'scan_chain', 'chain ไม่ครบ', 'bad');
    chipXY(api, FP.x + 1.7, FP.y, 2.6, 'FPGA ไม่มีไฟเลี้ยง chain จึงไม่ครบ', 'bad');
    return end('<b class="bad">หยุดที่ scan_chain</b> FPGA ในวงยังไม่มีไฟเลี้ยง chain จึงไม่ครบ ต้องจ่ายไฟให้ครบทุกตัวแล้วอ่าน IDCODE ใหม่ก่อนลงอะไร');
  }
  shift(api, id); await new Promise(ok => { const w = () => shiftOut >= 32 ? ok() : ambient(api, 300).then(w, ok); w(); });
  term(api, [' 0 cpld.tap  Y  ' + hex8(id) + ' 0x612b3043  8', id === ID21 ? 'IdCode ตรงกับ Expected' : 'IdCode ไม่ตรงกับ Expected']);
  if (id !== ID21) { LG(api, 'IDCODE', hex8(id), 'bad'); chipXY(api, CP.x + 1, CP.y, 2.4, '0x612b4043 = 4300E ไม่ใช่ 2100E', 'bad'); return end('<b class="bad">หยุดที่ IDCODE</b> อ่านได้ 0x612b4043 ซึ่งในรายการของ OpenOCD คือ MachXO3LF-4300E แต่ไฟล์ทำมาสำหรับ 2100E อย่าแก้ค่า expected ให้ผ่าน ให้แจ้งพี่ เพราะอาจใส่ชิปผิดรุ่นหรือหยิบไฟล์ผิดรุ่นบอร์ด'); }
  LG(api, 'IDCODE', '0x612b3043 ตรง', 'ok');
  term(api, ['$ … -c "svf cpld_v1_3.svf -tap cpld.tap' + (LO.opt === 'ign' ? ' -ignore_error' : '') + '"', 'erase + program …']);
  hl('cp'); rate = LO.spd === 'hi' ? 3 : 1; badTdo = LO.spd === 'hi' ? 1 : 0;
  await new Promise(ok => { send(api, 'toC', '.svf', ok); fire(motion(api, () => !!tok)); }); await ambient(api, 1600);
  if (LO.spd === 'hi' && LO.opt !== 'ign') { LG(api, 'svf', 'TDO ไม่ตรง หยุด', 'bad'); chipXY(api, CP.x + 1, CP.y, 2.4, 'TDO ไม่ตรง: ลด adapter speed ก่อน', 'bad'); return end('<b class="bad">หยุดระหว่างเล่น SVF</b> TDO อ่านได้ไม่ตรงกับที่ไฟล์คาด ซึ่งพบได้เมื่อ TCK เร็วเกินกับสายยาวหรือ chain ยาว ให้ <b class="ok">ลด adapter speed</b> แล้วลองใหม่ ก่อนจะสงสัยว่าบอร์ดเสีย'); }
  if (LO.spd === 'hi') { S.cStore = 'v1.3?'; LG(api, 'svf -ignore_error', 'จบ แต่ข้าม error', 'bad'); }
  else { S.cStore = 'v1.3'; LG(api, 'svf', 'ผ่าน', 'ok'); }
  cells(api); badTdo = 0; rate = 1;
  if (LO.cyc) { S.pwr = 0; cells(api); term(api, ['# ปิดไฟ แล้วเปิดใหม่', '']); chipXY(api, 14, 8, 1, 'ปิดเปิดไฟ ค่าใหม่จึงเริ่มทำงาน'); await ambient(api, 1600); S.pwr = 1; S.cRun = S.cStore; cells(api); LG(api, 'ปิดเปิดไฟ', 'ทำแล้ว', 'done'); }
  await ambient(api, 900);
  term(api, ['# อ่านเวอร์ชัน CPLD จาก register ของบอร์ด', `CPLD version: ${S.cRun}`]);
  if (LO.spd === 'hi') { LG(api, 'อ่านเวอร์ชัน', S.cRun, 'may'); return end('<b class="bad">ผลเชื่อไม่ได้</b> -ignore_error ทำให้คำสั่งจบโดยข้ามจุดที่ TDO ไม่ตรง ข้อมูลในชิปอาจไม่ครบ ห้ามใช้ตัวเลือกนี้ตอนลงจริง ให้ลด adapter speed แล้วลงใหม่'); }
  if (!LO.cyc) { LG(api, 'อ่านเวอร์ชัน', 'v1.2 (เก่า)', 'bad'); chipXY(api, CP.x + 1, CP.y, 2.4, 'ยังรันค่าเดิม เพราะไม่ได้ปิดเปิดไฟ', 'may'); return end('<b class="may">ลงสำเร็จแต่ยังรันค่าเดิม</b> CPLD หลายรุ่นต้องปิดเปิดไฟก่อน ค่าใหม่จึงทำงาน เวอร์ชันที่อ่านได้จึงยังเป็นเวอร์ชันเก่า ถ้าส่งต่อแบบนี้ สถานีถัดไปจะเจอบอร์ดที่ยังรันค่าเดิม'); }
  LG(api, 'อ่านเวอร์ชัน', 'v1.3 ตรง', 'ok'); chipXY(api, CP.x + 1, CP.y, 2.4, 'IDCODE ตรง ลงผ่าน ปิดเปิดไฟแล้วอ่านได้ v1.3');
  return end('<b class="ok">ผ่าน</b> IDCODE ครบและตรง ไฟล์ตรงรุ่น ลงผ่านโดยไม่ข้าม error แล้วปิดเปิดไฟและอ่านเวอร์ชันได้ตรง');
}

/* ---------- cues ---------- */
const CUE = [
  [a => { hl('hdr'); chipXY(a, HDR[0], HDR[1], 1.5, 'หัว JTAG: TCK TMS TDI TDO'); },
   a => { hl('cp', 'fp'); chipXY(a, 6.5, 5.4, .5, 'TDI → CPLD → FPGA → TDO = chain'); },
   a => { hl('hdr'); a.qa('.x15-clk').forEach(c => c.classList.add('on')); chipXY(a, 3, 9.6, .3, 'TCK กับ TMS ต่อร่วมทุกตัว'); },
   a => { a.qa('.x15-clk').forEach(c => c.classList.remove('on')); hl('cp'); readId = ID21; cardId(a); strip(a, ID21); a.log(['1', 'IDCODE 32 บิต', 'บิตแรก = 1']); chipXY(a, CP.x + 1, CP.y, 2.4, 'IDCODE: ผู้ผลิต รุ่น เวอร์ชัน'); },
   a => { shift(a, ID21); hl('cp'); a.log(['2', 'cpld', '0x612b3043 = 2100E']); },
   a => { nDev = 2; cardId(a); hl('cp', 'fp'); a.log(['3', '2 ชิป', '2 × 32 = 64 บิต']); chipXY(a, 3, 9.6, .3, 'chain 2 ตัว: เลื่อนอ่าน 64 บิต'); },
   a => { readId = ID43; cardId(a); shift(a, ID43); a.log(['4', 'ไม่ตรง', 'หยุด แก้ก่อน']); chipXY(a, CP.x + 1, CP.y, 2.4, 'ไม่ครบหรือไม่ตรง: หยุด', 'bad'); }],
  [a => { hl('cp', 'fp', 'fl'); chipXY(a, 3, 9.6, .3, 'ไฟล์แต่ละแบบไปลงคนละที่'); },
   a => { fSel = 0; cardFiles(a); fileGo(a, 0); a.log(['.svf', 'คำสั่ง JTAG อ่านได้', 'OpenOCD, boundary scan']); },
   a => { fSel = 2; cardFiles(a); fileGo(a, 2); a.log(['.jed', 'JEDEC ของ Lattice', 'CPLD flash ในตัว']); },
   a => { fSel = 3; cardFiles(a); fileGo(a, 3); a.log(['.bit', 'bitstream', 'SRAM ใน FPGA']); },
   a => { fSel = 4; cardFiles(a); fileGo(a, 4); a.log(['.mcs', 'PROM', 'flash ข้างนอก']); },
   a => { fSel = 5; cardFiles(a); fileGo(a, 5); a.log(['.stapl .jam', 'STAPL JESD-71', 'PLD ผ่าน JTAG']); },
   a => { hl('cp', 'fp', 'fl'); chipXY(a, 3, 9.6, .3, 'ไฟล์ต้องตรงรุ่นบอร์ดและชนิดไฟล์', 'may'); }],
  [a => { hl('pod'); term(a, ['$ openocd -f interface/ftdi/xxx.cfg', '  -c "transport select jtag"']); chipXY(a, -.5, 11, 1.4, 'PC → USB → สาย JTAG'); },
   a => { kHz = 1000; rate = 1; cardOcd(a); term(a, ['  -c "adapter speed 1000"', '1000 kHz = 1 MHz: 1 บิตต่อไมโครวินาที']); a.log(['1', 'adapter speed 1000', '1 MHz']); },
   a => { hl('cp'); term(a, ['  -c "jtag newtap cpld tap -irlen 8', '      -expected-id 0x612b3043"']); a.log(['2', 'newtap cpld', 'irlen 8, 0x612b3043']); },
   a => { shift(a, ID21); term(a, [' 0 cpld.tap  Y  0x612b3043 0x612b3043  8', 'IdCode ตรงกับ Expected']); a.log(['3', 'scan_chain', a.res('ตรง', 'ok')]); },
   a => { hl('cp'); send(a, 'toC', '.svf'); term(a, ['  -c "svf cpld_v1_3.svf -tap cpld.tap', '      -progress"']); a.log(['4', 'svf … -tap', 'ตัวอื่นคิดให้เอง']); },
   a => { optIgn = true; cardOcd(a); badTdo = 1; chipXY(a, CP.x + 1, CP.y, 2.4, '-ignore_error ข้ามจุดที่ TDO ไม่ตรง', 'bad'); a.log(['5', '-nil / -ignore_error', 'ลองได้ / ห้ามใช้จริง']); },
   a => { optIgn = false; badTdo = 0; kHz = 500; rate = .6; cardOcd(a); chipXY(a, -.5, 11, 1.4, 'สายยาว: ลด adapter speed ก่อน', 'may'); }],
  [a => { hl('fp', 'fl', 'cp'); S = fresh(); cells(a); cardMem(a); typeTerm(a, ['# ค่าอยู่ที่ไหน: SRAM หรือ flash', 'FPGA: SRAM ว่าง', `CPLD: รัน ${S.cRun}`]); chipXY(a, 3, 9.6, .3, 'ค่าอยู่ที่ไหน มีผลตอนปิดไฟ'); },
   a => { hl('fp'); fileGo(a, 3, () => cardMem(a)); typeTerm(a, ['# Vivado: PROGRAM.FILE = fpga.bit', 'ลง .bit เข้า SRAM ของ FPGA', 'FPGA รันทันที']); a.log(['1', 'ลง .bit', 'SRAM: FPGA รันทันที']); },
   a => { S.fpga = 1; S.pwr = 0; cells(a); cardMem(a, 'ไฟดับ: ค่าใน SRAM หายหมด'); typeTerm(a, ['# ปิดไฟ', 'FPGA: ไม่มีไฟ', 'ค่าใน SRAM หายหมด']); a.log(['2', 'ปิดไฟ', a.res('SRAM ว่าง', 'bad')]); chipXY(a, FP.x + 1.7, FP.y, 2.6, 'ปิดไฟ: SRAM หายหมด', 'bad'); },
   a => { S.pwr = 1; S.fpga = 0; cells(a); hl('fl', 'fp'); fileGo(a, 4, () => { S.pwr = 0; cells(a); fire(a.sleep(900).then(() => { S.pwr = 1; cfgLoad = .01; cells(a); cardMem(a, 'เปิดไฟ: FPGA โหลดค่าจาก flash เอง'); typeTerm(a, ['# ปิดไฟ แล้วเปิดใหม่', 'FPGA: โหลดค่าจาก flash เอง', 'ค่ายังอยู่ ไม่หายตอนปิดไฟ']); })); }); typeTerm(a, ['# Vivado: write_cfgmem ได้ fpga.mcs', '# program_hw_cfgmem ลง flash ข้างนอก', 'flash: เขียนแล้ว']); a.log(['3', 'ลง .mcs แล้วปิดเปิดไฟ', a.res('โหลดจาก flash', 'ok')]); },
   a => { hl('cp'); fileGo(a, 2, () => cardMem(a)); typeTerm(a, ['# Diamond Programmer: cpld_v1_3.jed', 'CPLD: เก็บ v1.3 ลง flash ในตัวแล้ว', `CPLD: ยังรัน ${S.cRun}`]); a.log(['4', 'ลง .jed', 'เก็บ v1.3 รันยัง v1.2']); chipXY(a, CP.x + 1, CP.y, 2.4, 'เก็บค่าใหม่แล้ว แต่ยังรันค่าเดิม', 'may'); },
   a => { typeTerm(a, ['# อ่านเวอร์ชัน CPLD จาก register', `CPLD version: ${S.cRun}`, 'ยังไม่ได้ปิดเปิดไฟ จึงเป็นค่าเดิม']); cardMem(a, 'ยังไม่ได้ปิดเปิดไฟ จึงอ่านได้เวอร์ชันเก่า'); a.log(['5', 'อ่านเวอร์ชันทันที', a.res('v1.2 เก่า', 'bad')]); },
   a => { S.pwr = 0; cells(a); typeTerm(a, ['# ปิดไฟ แล้วเปิดใหม่']); fire(a.sleep(1000).then(() => { S.pwr = 1; S.cRun = S.cStore; if (S.flash) cfgLoad = .01; cells(a); cardMem(a, 'ปิดเปิดไฟแล้ว CPLD รันค่าใหม่'); typeTerm(a, ['# ปิดเปิดไฟแล้ว อ่านเวอร์ชันอีกครั้ง', `CPLD version: ${S.cRun}`, 'ค่าใหม่ทำงานแล้ว']); a.log(['6', 'ปิดเปิดไฟ แล้วอ่าน', a.res('v1.3', 'ok')]); })); chipXY(a, 14, 8, 1, 'ของจริงอยู่ใน flash แล้วปิดเปิดไฟเช็ก'); }]
];

TDX.add({
  id: 'b4-15',
  title: 'JTAG ลงโปรแกรม CPLD และ FPGA',
  sub: 'บนสวิตช์มี CPLD และ FPGA ที่ต้องลงโปรแกรมผ่าน JTAG ถ้า **IDCODE ไม่ตรง ไฟล์ผิดชนิด หรือลืมปิดเปิดไฟ** บอร์ดจะออกจากสถานีไปพร้อมค่าที่ผิด',
  cap: 'บอร์ดแบบย่อ ชื่อไฟล์และเลขเวอร์ชันเป็นตัวอย่าง',
  alt: 'PC ต่อสาย USB-JTAG เข้าหัว JTAG บนบอร์ด ข้อมูลวิ่งผ่าน CPLD แล้ว FPGA กลับออก TDO มีชิป flash ข้าง FPGA',
  view: [1040, 580],
  css: `
#scene .x15-pcbs{fill:#165530;stroke:#0f3d20}
#scene .x15-tr{fill:none;stroke:#4f8fe0;stroke-width:2.4;opacity:.9}
#scene .x15-clk{fill:none;stroke:#8a4fc6;stroke-width:1.8;stroke-dasharray:5 4;opacity:.75}
#scene .x15-clk.on{stroke-width:3;opacity:1}
#scene .x15-usb{fill:none;stroke:#3a3f45;stroke-width:4;stroke-linecap:round}
#scene .x15-rib{fill:none;stroke:#9a9ea4;stroke-width:6;stroke-linecap:round;opacity:.9}
#scene .x15-bit{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x15-bit.bad{fill:#d22f2a;stroke:#6e151b}
#scene .x15-fc{fill:#2a2d31;stroke:#55595e;stroke-width:.5}
#scene .x15-fc.on{fill:#f0ac18}
#scene .x15-cc{fill:#2a2d31;stroke:#55595e;stroke-width:.5}
#scene .x15-cc.on{fill:#3ddc84}
#scene .x15-hl{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x15-hl.on{opacity:1}
#scene .x15-stat rect.bg{fill:var(--pan);stroke:var(--line);stroke-width:1}
#scene .x15-lead{fill:none;stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:3 3}
#scene .x15-silk{font:600 11px var(--mono);fill:#f2f2ea}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x15-st{font:600 12.5px var(--mono);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x15-b rect{fill:var(--soft);stroke:var(--line);stroke-width:1}
#scene .x15-b text{font:600 12px var(--mono);fill:var(--ink2)}
#scene .x15-b.on rect{fill:var(--bsoft);stroke:var(--blue)}#scene .x15-b.on text{fill:var(--blue)}
#scene .x15-b.b0 rect{fill:var(--gsoft);stroke:var(--g)}#scene .x15-b.b0 text{fill:var(--g)}
#scene .x15-b.diff rect{fill:var(--rsoft);stroke:var(--r)}#scene .x15-b.diff text{fill:var(--r)}
#scene #x15idt{font:600 13px var(--mono)}
#scene .x15-term rect.b{fill:#20262b;stroke:#0d1013}#scene .x15-term rect.h{fill:#3a4045}
#scene .x15-term text{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}#scene .x15-term text.t{font:600 12px var(--sans);fill:#cfd6dc}
#scene #x15tok rect{fill:#fff1cc;stroke:#8a6200;stroke-width:1.4}#scene #x15tok text{font:700 12.5px var(--mono);fill:#6b4a00}
#scene #x15cfg{fill:#3ddc84;stroke:#0d5a2c}
#scene .x15-led{fill:#3ddc84;stroke:#0d5a2c;stroke-width:.8}
#scene .x15-ledb{fill:#ffb020;stroke:#7a5200;stroke-width:.8}
#scene #x15flb{fill:#2f6fd8}
#scene .x15-dim{fill:#000;pointer-events:none;transition:opacity .3s}
.x15-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:3px;font-size:14px}
.x15-pick b{font:600 16px var(--mono);color:var(--blue)}.x15-pick b.to{font:600 14px var(--sans);color:var(--g)}
.x15-cmp{margin:0 16px 10px;display:grid;gap:4px}
.x15-cmp small{font-size:12px;color:var(--ink2);margin-right:8px}
.x15-cmp code{font:600 16px var(--mono)}
.x15-cmp em{font-style:normal;background:var(--rsoft);color:var(--r)}
.x15-bits{display:grid;grid-template-columns:repeat(32,minmax(0,1fr));gap:1px;margin-top:4px}
.x15-bits i{font:500 11px var(--mono);font-style:normal;text-align:center;background:var(--soft);border:1px solid var(--line2)}
.x15-bits i.d{background:var(--rsoft);color:var(--r);border-color:var(--r)}.x15-bits i.z{background:var(--gsoft);color:var(--g)}
.x15-cmd{margin:0 16px 10px;padding:8px 10px;background:#20262b;color:#e8ecef;font:500 12px/1.5 var(--mono);overflow-wrap:anywhere}
.x15-row{padding:6px 0 0}.x15-row small{display:block;padding:0 16px;font-size:12.5px;color:var(--ink2)}.x15-row .defs{padding:4px 16px 6px}

.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.big{font:600 28px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}
.big small{font:500 14px var(--sans);color:var(--ink2)}
`,
  steps: [
    {t: 'chain และ IDCODE',
      say: ['JTAG คือสายสัญญาณสี่เส้นที่ใช้คุยกับชิปบนบอร์ด ได้แก่ TCK TMS TDI และ TDO เราใช้มันลงโปรแกรมให้ CPLD และ FPGA ได้เกือบทุกตัว',
        'ดูเส้นสีฟ้าบนบอร์ด ข้อมูลเข้าทาง TDI ผ่าน CPLD ต่อไปที่ FPGA แล้วออกทาง TDO กลับมาที่หัวต่อ ชิปที่ต่อเรียงกันแบบนี้เรียกว่า chain',
        'ส่วน TCK กับ TMS ซึ่งเป็นเส้นประสีม่วง ต่อร่วมไปที่ทุกตัวใน chain โดย TCK เป็นสัญญาณนาฬิกาที่กำหนดจังหวะการเลื่อนบิต',
        'ก่อนลงโปรแกรม เครื่องมือจะอ่าน IDCODE ของทุกตัวก่อน IDCODE คือเลขยาว 32 บิตที่มีรหัสผู้ผลิต รุ่น และเวอร์ชันอยู่ในนั้น และบิตแรกเป็น 1 เสมอ',
        'ดูแถบสามสิบสองช่องที่มุมขวาบน บิตของ CPLD กำลังถูกเลื่อนออกมาทาง TDO ทีละบิต ค่าที่ได้คือ 0x612b3043 ซึ่งในรายการของ OpenOCD คือ MachXO3LF-2100E',
        'ถ้า chain มีชิปสองตัว ต้องเลื่อนอ่านสองคูณสามสิบสอง เท่ากับหกสิบสี่บิต จึงจะได้ IDCODE ครบทั้งสองตัว',
        'ถ้าอ่านได้ไม่ครบหรือไม่ตรงกับที่คาดไว้ ให้หยุดแล้วแก้ chain ก่อน ห้ามลงโปรแกรมต่อ'],
      p: 'CPLD และ FPGA เกือบทุกตัวลงโปรแกรมผ่าน JTAG ได้ ชิปต่อเรียงกันเป็น **chain** จาก TDI ไป TDO ส่วน TCK กับ TMS ต่อร่วมทุกตัว เครื่องมือต้องอ่าน **IDCODE** (32 บิต บิตแรกเป็น 1) ของทุกตัวให้ครบและตรงก่อน ถ้าไม่ครบให้หยุดแก้ chain',
      photos: [{f: 'jtag_header.jpg', t: 'ขาโลหะสองแถวมุมซ้ายล่างที่มีป้าย JTAG1 คือหัว JTAG ของบอร์ดนี้ สาย JTAG เสียบตรงนี้'}, {f: 'fpga_chip.jpg', t: 'ชิป FTDI ทางซ้ายแปลง USB เป็น JTAG ส่วนชิปใหญ่ตรงกลางคือ FPGA'}],
      kv: [['IDCODE', '32 บิต มีรหัสผู้ผลิต รุ่น เวอร์ชัน'], ['บิตแรก', 'เป็น 1 เสมอ'], ['`0x612b3043`', 'MachXO3LF-2100E (ไฟล์ `machxo3.cfg`)'], ['ตัวอื่นใน chain', 'ถูกสั่ง BYPASS ให้บิตผ่านไปเฉย ๆ']],
      mis: ['ชิปบางตัวใน chain **ยังไม่มีไฟเลี้ยง** ทำให้ chain ไม่ครบ'],
      q: {q: 'อ่าน IDCODE ได้ไม่ครบทุกตัวใน chain ควรทำอะไร', o: ['ลงโปรแกรมตัวที่อ่านได้ไปก่อน', 'หยุดแล้วแก้ chain ก่อน', 'แก้ค่าที่คาดไว้ให้ตรง'], a: 1, w: 'ถ้า chain ไม่ครบ เครื่องมือจะเลื่อนบิตผิดตำแหน่ง ต้องแก้ chain ให้อ่านได้ครบและตรงก่อน'}},
    {t: 'ไฟล์แบบไหนใช้กับอะไร',
      say: ['ไฟล์ที่ใช้ลงโปรแกรมมีหลายแบบ และแต่ละแบบไปลงคนละที่ ถ้าหยิบผิดแบบ งานก็ไม่สำเร็จ',
        'ไฟล์ .svf เป็นข้อความคำสั่ง JTAG ทีละขั้นที่อ่านด้วยตาได้ ใช้กับเครื่องมือกลางอย่าง OpenOCD และเครื่องทดสอบ boundary scan ดูป้ายไฟล์ที่วิ่งจากเครื่องสถานีเข้าไปที่ CPLD',
        'ไฟล์ .jed เป็นไฟล์ JEDEC ของ Lattice ใช้กับชิปที่มี flash อยู่ในตัวอย่าง CPLD จึงเก็บค่าไว้ได้แม้ปิดไฟ',
        'ไฟล์ .bit คือ bitstream ของ FPGA ดูไฟล์ที่วิ่งไปถึง FPGA แล้วช่องสี่เหลี่ยมบนชิปสว่างขึ้น นี่คือการลงเข้า SRAM ตรง ๆ ซึ่งเร็ว แต่ปิดไฟแล้วหาย',
        'ไฟล์ .mcs คือไฟล์ PROM สำหรับ flash ข้างนอก Vivado สร้างด้วยคำสั่ง write_cfgmem แล้วลงด้วย program_hw_cfgmem ดูไฟล์ที่วิ่งต่อไปที่ชิป flash ข้าง FPGA',
        'ส่วน .stapl หรือ .jam เป็นภาษา STAPL ตามมาตรฐาน JEDEC JESD-71 ที่ใช้ลงโปรแกรม PLD ผ่าน JTAG',
        'ลองกดไฟล์แต่ละแบบในการ์ดแล้วดูว่าไปลงที่ไหน สิ่งที่ต้องจำคือไฟล์ต้องตรงทั้งรุ่นบอร์ดและชนิดไฟล์'],
      p: 'ไฟล์แต่ละแบบไปลงคนละที่ `.svf` เป็นข้อความคำสั่ง JTAG ใช้กับเครื่องมือกลาง `.jed` ลงชิปที่มี flash ในตัว `.bit` ลงเข้า **SRAM** ของ FPGA และ `.mcs` ลง **flash ข้างนอก** ไฟล์ต้อง **ตรงรุ่นและตรงชนิด**',
      photos: [{f: 'fpga_chip.jpg', t: 'ชิป 8 ขาขวาบนที่เขียนว่า EPCQ16A คือ flash ที่เก็บ config ของ FPGA ตัวนี้ ไฟล์สำหรับ flash ข้างนอกไปลงที่ชิปแบบนี้'}, {f: 'cpld_chip.jpg', t: 'CPLD รุ่นเก่า Altera MAX EPM7128 ขาโผล่รอบตัว ส่วนบนสวิตช์มักเป็น BGA ที่ขาซ่อนอยู่ใต้ชิป'}],
      kv: [['Vivado SVF target', 'ทำ SVF ได้โดยไม่ต่อสาย แต่ **ไม่รองรับ Versal และ Spartan UltraScale+**'], ['iMPACT', 'เครื่องมือรุ่นเก่าของ ISE งานใหม่ใช้ Vivado Hardware Manager'], ['`.jed` ของ Lattice', 'ลงด้วย Diamond Programmer (เดิม ispVM)'], ['`.xsvf` ใน OpenOCD', 'ใช้คำสั่ง `xsvf` แต่ไม่ครบทุกคำสั่ง']],
      mis: ['ใช้ไฟล์ของบอร์ดรุ่นอื่นหรือ **revision อื่น**'],
      q: {q: 'อยากให้ FPGA โหลดค่าเองทุกครั้งที่เปิดเครื่อง ต้องลงไฟล์แบบไหน', o: ['.bit เข้า SRAM', '.mcs เข้า flash', '.svf อย่างเดียวพอ'], a: 1, w: '.bit ใน SRAM หายเมื่อปิดไฟ ส่วน .mcs อยู่ใน flash ที่ FPGA ใช้โหลดค่าตอนเปิดเครื่อง'}},
    {t: 'OpenOCD เล่นไฟล์ SVF',
      say: ['OpenOCD เป็นโปรแกรมที่สั่งสาย JTAG ได้ ดูหน้าจอเครื่องสถานี บรรทัดแรกบอกไฟล์ตั้งค่าของสาย แล้วเลือกให้ส่งแบบ jtag',
        'adapter speed 1000 หมายถึงความถี่ของ TCK หนึ่งพันกิโลเฮิรตซ์ หรือหนึ่งเมกะเฮิรตซ์ แปลว่าเลื่อนข้อมูลได้หนึ่งบิตทุกหนึ่งไมโครวินาที',
        'คำสั่ง jtag newtap บอกว่าใน chain มีชิปชื่อ cpld ที่มีความยาว IR แปดบิต และ IDCODE ที่คาดไว้คือ 0x612b3043 ค่าเหล่านี้มาจากไฟล์ machxo3.cfg ของ OpenOCD',
        'จากนั้น init กับ scan_chain อ่าน IDCODE จริงมาเทียบ ดูแถบบิตที่มุมขวาบนและบรรทัดบนหน้าจอ ถ้า IdCode ตรงกับ Expected ก็ไปต่อได้',
        'คำสั่ง svf เล่นไฟล์ทีละขั้น ดูป้ายไฟล์ที่วิ่งเข้า CPLD ตัวเลือก -tap ทำให้ OpenOCD คำนวณบิตของชิปตัวอื่นใน chain ให้เอง ใช้เมื่อไฟล์ SVF ทำมาสำหรับชิปตัวเดียว',
        'ตัวเลือก -nil ใช้ลองรันโดยไม่แตะสายจริง แต่อย่าใช้ -ignore_error ตอนลงจริง เพราะมันข้ามจุดที่ TDO อ่านได้ไม่ตรงกับที่ไฟล์คาด ดูจุดสีแดงที่ไหลผ่านไปเฉย ๆ',
        'ถ้าใช้สายยาวหรือ chain ยาวแล้วลงไม่ผ่าน ให้ลด adapter speed ก่อนจะสงสัยว่าบอร์ดเสีย ลองเลื่อนความเร็วในการ์ดแล้วดูเวลาที่ต้องใช้'],
      p: 'OpenOCD ตั้ง `adapter speed` เป็น kHz (1000 = 1 MHz) บอกชิปใน chain ด้วย `jtag newtap` พร้อม `-irlen` และ `-expected-id` แล้ว `scan_chain` ก่อนเล่น `svf` ตัวเลือก `-tap` คำนวณบิตของตัวอื่นให้ `-nil` ลองโดยไม่แตะสาย และ **อย่าใช้ `-ignore_error`** ตอนลงจริง',
      photos: [{f: 'jtag_header.jpg', t: 'สาย JTAG จากเครื่องสถานีมาเสียบที่หัว JTAG1 มุมซ้ายล่าง สายยิ่งยาว TCK ยิ่งควรช้าลง'}],
      kv: [['`-irlen 8`', 'ความยาว IR ของ MachXO3LF (จาก `machxo3.cfg`)'], ['`-tap cpld.tap`', 'ให้ OpenOCD คิดบิตของตัวอื่นใน chain'], ['`-nil`', 'ลองรันโดยไม่แตะสายจริง'], ['`-ignore_error`', 'ข้ามจุดที่ TDO ไม่ตรง ห้ามใช้ตอนลงจริง']],
      mis: ['TCK เร็วเกินกับสายยาวหรือ chain ยาว ให้ **ลด adapter speed ก่อนสงสัยบอร์ด**', 'ดึงสายหรือปิดไฟระหว่าง erase หรือ program'],
      q: {q: 'ลงผ่านสายยาวแล้ว TDO ไม่ตรงบ่อย ควรทำอะไรก่อน', o: ['เปลี่ยนบอร์ด', 'ลด adapter speed', 'ใส่ -ignore_error'], a: 1, w: 'TCK ที่เร็วเกินกับสายยาวทำให้อ่านบิตผิดได้ จึงลดความเร็วก่อนจะสงสัยบอร์ด'}},
    {t: 'SRAM หรือ flash',
      say: ['ลงโปรแกรมเสร็จแล้วยังต้องถามต่อว่าค่าที่ลงไปอยู่ที่ไหน เพราะมันมีผลตอนปิดไฟ',
        'ถ้าลง .bit เข้า SRAM ของ FPGA ดูช่องสี่เหลี่ยมบน FPGA ที่สว่างขึ้น ค่าอยู่ในเซลล์ config ของชิปและทำงานทันที เหมาะกับการทดสอบเร็ว ๆ',
        'แต่พอปิดไฟ ดูช่องบน FPGA ที่ดับหมด เอกสารของ AMD บอกว่า bitstream อยู่ในเซลล์ config ปิดไฟแล้วต้องโหลดใหม่ทุกครั้ง',
        'FPGA จึงต้องมี flash ข้างนอกเก็บค่าไว้ ถ้าลง .mcs เข้า flash แล้ว ตอนเปิดเครื่อง FPGA จะโหลดค่าจาก flash เอง ดูจุดสีเขียวที่วิ่งจากชิป flash เข้า FPGA',
        'CPLD มี flash อยู่ในตัว ลง .jed แล้วค่าอยู่ครบแม้ปิดไฟ แต่หลายรุ่นต้องปิดเปิดไฟก่อน ค่าใหม่จึงเริ่มทำงาน ดูป้ายใต้ CPLD ที่บอกว่าเก็บค่าใหม่แล้วแต่ยังรันค่าเดิม',
        'ถ้าลืมปิดเปิดไฟหลังลง CPLD บอร์ดจะยังรันค่าเดิม และเวอร์ชันที่อ่านได้ก็ยังเป็นเวอร์ชันเก่า',
        'สิ่งที่ต้องจำคือ ของที่ส่งลูกค้าต้องอยู่ใน flash แล้วปิดเปิดไฟเช็กเวอร์ชันอีกรอบทุกครั้ง'],
      p: '`.bit` ลงเข้า **SRAM** ใน FPGA ทดสอบได้เร็วแต่ **ปิดไฟแล้วหาย** ส่วน `.mcs` และ `.jed` ลงใน **flash** อยู่ครบหลังปิดไฟ FPGA โหลดจาก flash เองตอนเปิดเครื่อง และ CPLD หลายรุ่นต้อง **ปิดเปิดไฟ** ค่าใหม่จึงทำงาน',
      photos: [{f: 'fpga_chip.jpg', t: 'FPGA ตรงกลางโหลดค่าจากชิป flash 8 ขาที่อยู่ขวาบนทุกครั้งที่เปิดเครื่อง'}, {f: 'cpld_chip.jpg', t: 'CPLD เก็บค่าไว้ใน flash ของตัวเอง ลงเสร็จแล้วหลายรุ่นต้องปิดเปิดไฟก่อนค่าใหม่จึงทำงาน'}],
      kv: [['`.bit` → SRAM', 'ไฟดับแล้วหายหมด'], ['`.mcs` / `.jed` → flash', 'อยู่ครบ เปิดเครื่องแล้วโหลดเอง'], ['ของที่ส่งลูกค้า', 'ต้องอยู่ใน flash'], ['หลังลง CPLD', 'ปิดเปิดไฟแล้วเช็กเวอร์ชัน']],
      mis: ['ลง `.bit` เข้า SRAM แล้วคิดว่าเสร็จ **ปิดไฟแล้วหาย**', 'ลืมปิดเปิดไฟหลังลง CPLD แล้วอ่านได้เวอร์ชันเก่า'],
      q: {q: 'ลง .bit เข้า FPGA แล้วปิดเปิดไฟ FPGA จะรันอะไร', o: ['ค่าจาก .bit ที่เพิ่งลง', 'ค่าที่โหลดจาก flash', 'ค่าจาก .bit ตลอดไป'], a: 1, w: 'ค่าใน SRAM หายตอนปิดไฟ พอเปิดใหม่ FPGA โหลดค่าจาก flash เอง'}}
  ],
  draw(api) {
    I = api.iso(34, 482, 96); buildPts();
    const {poly, fy, fx, text, path, cbox, P, top} = I;
    let s = I.grid(-8, 20, -3, 15);
    // PC
    s += stationPC(I, -4, 8, 2, 3.2, 3.0, -3.8, 6.2, 'x15pcled');
    s += text(-3, 9.6, 3.0, 'เครื่องสถานี', 'nm', -10) + text(-3, 9.6, 3.0, 'OpenOCD', 'sb', 6);
    s += `<polyline class="x15-usb" points="${PTS.usb.map(p => p.map(f1).join(',')).join(' ')}"/>`;
    // USB-JTAG pod
    const hlp = (id, x0, y0, x1, y1, z = .27) => `<polygon class="x15-hl" id="x15h${id}" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    s += hlp('pod', -2, 10.2, .6, 12.2, 0) + cbox(-1.6, 10.5, 0, 1.8, 1.3, .8, '#1d3f8f');
    s += `<circle id="x15usb" class="x15-led" r="2.6" cx="${f1(P(-.5, 11.8, .5)[0])}" cy="${f1(P(-.5, 11.8, .5)[1])}"/>` + text(-.7, 12.6, 0, 'สาย USB-JTAG', 'sb', 12);
    s += `<polyline class="x15-rib" points="${PTS.rib.map(p => p.map(f1).join(',')).join(' ')}"/>`;
    // board
    s += poly([[0, 0, 0], [16, 0, 0], [16, 9, 0], [0, 9, 0]], 'x15-pcbs') + cbox(0, 0, 0, 16, 9, .25, '#1f6b3a');
    // traces: TDI->CPLD->FPGA->TDO, TCK/TMS bus
    s += `<polyline class="x15-tr" points="${CHAIN.map(p => p.map(f1).join(',')).join(' ')}"/>`;
    s += path([[1.0, 6.2, .26], [1.0, 1.0, .26], [CP.x + 1, 1.0, .26], [CP.x + 1, CP.y, .26]], 'x15-clk') + path([[CP.x + 1, 1.0, .26], [FP.x + 1.5, 1.0, .26], [FP.x + 1.5, FP.y, .26]], 'x15-clk');
    s += path([[.7, 6.2, .26], [.7, .6, .26], [FP.x + 2.2, .6, .26], [FP.x + 2.2, FP.y, .26]], 'x15-clk');
    s += text(7.6, .55, .26, 'TCK TMS', 'x15-silk', 4);
    s += path(PTS.cfg ? [[FL.x - .2, FL.y + .5, .26], [FP.x + FP.w, FL.y + .5, .26]] : [], 'x15-tr');
    // header 2x5
    s += hlp('hdr', HDR[0] - .5, HDR[1] - .5, HDR[0] + 1.6, HDR[1] + 1.2) + cbox(HDR[0], HDR[1], .25, 1.1, .7, .3, '#202124');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) s += cbox(HDR[0] + .1 + c * .2, HDR[1] + .12 + r * .3, .55, .08, .08, .45, '#d9a93a');
    s += text(HDR[0] + .5, HDR[1] + 1.7, .25, 'JTAG1', 'x15-silk', 0);
    // CPLD
    s += hlp('cp', CP.x - .6, CP.y - .6, CP.x + CP.w + .6, CP.y + CP.w + .6) + I.ic(CP.x, CP.y, CP.w, CP.w, '', {z: .25, quad: true, pins: 6});
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s += top(.71, CP.x + .4 + c * .55, CP.x + .8 + c * .55, CP.y + .4 + r * .55, CP.y + .8 + r * .55, 'x15-cc');
    s += text(-1.6, CP.y + 1.1, 0, 'CPLD', 'nm', -14) + text(-1.6, CP.y + 1.1, 0, 'MachXO3 มี flash ในตัว', 'sb', 2) + path([[-1.0, CP.y + 1.1, 0], [CP.x - .2, CP.y + 1.1, .3]], 'x15-lead');
    // FPGA + config flash
    s += hlp('fp', FP.x - .6, FP.y - .6, FP.x + FP.w + .6, FP.y + FP.w + .6) + I.ic(FP.x, FP.y, FP.w, FP.w, '', {z: .25, quad: true, pins: 9});
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += top(.71, FP.x + .45 + c * .65, FP.x + .95 + c * .65, FP.y + .45 + r * .65, FP.y + .95 + r * .65, 'x15-fc');
    s += `<polygon id="x15fdim" class="x15-dim" style="opacity:0" points="${I.pts([[FP.x, FP.y, .72], [FP.x + FP.w, FP.y, .72], [FP.x + FP.w, FP.y + FP.w, .72], [FP.x, FP.y + FP.w, .72]])}"/>`;
    s += text(FP.x + FP.w / 2, 10.4, 0, 'FPGA', 'nm', 10) + text(FP.x + FP.w / 2, 10.4, 0, 'ช่องเหลือง = เซลล์ config (SRAM)', 'sb', 26) + path([[FP.x + FP.w / 2, 10.0, 0], [FP.x + FP.w / 2, 9, .25], [FP.x + FP.w / 2, FP.y + FP.w + .2, .3]], 'x15-lead');
    s += hlp('fl', FL.x - .5, FL.y - .5, FL.x + 1.8, FL.y + 1.5) + I.ic(FL.x, FL.y, 1.3, 1.0, '', {z: .25, pins: 4});
    s += text(FL.x + .6, FL.y + 2.4, .25, 'flash config', 'sb', 8);
    s += `<g class="x15-stat" transform="translate(620,84)"><rect class="bg" width="400" height="74" rx="6"/><text id="x15cv" class="x15-st" x="12" y="22"></text><text id="x15fv" class="x15-st" x="12" y="43"></text><text class="x15-st" x="12" y="64">flash config:</text><rect x="128" y="55" width="60" height="10" style="fill:#9aa0a6;stroke:var(--fs)"/><rect id="x15flb" x="128" y="55" width="0" height="10"/><text id="x15flt" class="x15-st" x="198" y="64"></text></g>`;
    // decoupling parts near the chips
    s += I.mlcc(CP.x + CP.w + .2, CP.y + .2, .25, {along: 'y'}) + I.smdR(CP.x - .5, CP.y + CP.w + .1, .25, '102', {fs: 6}) + I.mlcc(FP.x - .6, FP.y + 2.4, .25, {along: 'y'}) + I.smdR(FL.x + 1.5, FL.y + .1, .25, '103', {along: 'y', fs: 6});
    // power
    s += cbox(14.2, 7.4, .25, 1.4, 1.0, .6, '#e8e4dc') + `<circle id="x15pwr" class="x15-led" r="3" cx="${f1(P(15.8, 8.6, .3)[0])}" cy="${f1(P(15.8, 8.6, .3)[1])}"/>` + text(14.9, 9.6, 0, 'ไฟเลี้ยง', 'sb', 10);
    s += `<polygon id="x15dim" class="x15-dim" style="opacity:0" points="${I.pts([[0, 0, .26], [16, 0, .26], [16, 9, .26], [0, 9, .26]])}"/>`;
    // IDCODE strip
    s += `<g transform="translate(620,18)"><text id="x15idt" x="0" y="12"></text>${[...Array(32)].map((_, i) => `<g class="x15-b" transform="translate(${i * 12.4},22)"><rect width="11" height="18" rx="2"/><text x="5.5" y="13.5" text-anchor="middle"></text></g>`).join('')}<text class="x15-st" x="0" y="58" style="font-size:11px">บิต 31</text><text class="x15-st" x="386" y="58" text-anchor="end" style="font-size:11px">บิต 0 = 1</text></g>`;
    // terminal
    s += `<g class="x15-term" transform="translate(10,420)"><rect class="b" width="350" height="96" rx="6"/><rect class="h" width="350" height="22" rx="6"/><text class="t" x="10" y="15">หน้าจอเครื่องสถานี</text>${[0, 1, 2].map(i => `<text class="x15-tl" x="12" y="${44 + i * 20}"></text>`).join('')}</g>`;
    // moving things
    for (let k = 0; k < 9; k++) s += `<circle class="x15-bit" r="4.5" style="opacity:0"/>`;
    s += `<circle id="x15cfg" r="5" style="opacity:0"/>`;
    s += `<g id="x15tok" style="opacity:0"><rect x="-22" y="-30" width="44" height="20" rx="4"/><text x="0" y="-15.5" text-anchor="middle"></text></g>`;
    return s;
  },
  init(api) { S = fresh(); },
  before(api, k) {
    reset(api);
    api.cardB(['chain ที่อ่านได้', 'ไฟล์และที่ลง', 'คำสั่ง OpenOCD', 'ลง แล้วปิดไฟ'][k], 'ตัวอย่าง', api.logTable([['#', 'ชิ้น', 'ค่า'], ['ไฟล์', 'คืออะไร', 'ไปลงที่'], ['#', 'คำสั่ง', 'ผล'], ['#', 'ทำอะไร', 'ผล']][k], 'กด PLAY แล้วดูทีละขั้น'));
  },
  step(api, k) {
    if (k === 0) { readId = ID21; nDev = 2; cardId(api); }
    if (k === 1) { fSel = 3; cardFiles(api); }
    if (k === 2) { kHz = 1000; optTap = true; optNil = false; optIgn = false; cardOcd(api); }
    if (k === 3) cardMem(api);
  },
  async play(api, k) {
    await motion(api);
    tok = null; api.q('#x15tok').style.opacity = 0; badTdo = 0; hl(); api.qa('.x15-clk').forEach(c => c.classList.remove('on')); frame(api, 0); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hl('pod', 'cp'); fire(motion(api)); chipXY(api, -.5, 11, 1.4, 'OpenOCD ลงไฟล์ SVF ให้ CPLD'); }
      if (i === 1) { hl('cp', 'fp'); chipXY(api, 3, 9.6, .3, 'ชิปรุ่นไหน FPGA มีไฟเลี้ยงไหม'); }
      if (i === 2) { hl('pod'); chipXY(api, -.5, 11, 1.4, 'ความเร็ว TCK ตัวเลือก และปิดเปิดไฟ'); }
      if (i === 3) { shift(api, ID43); chipXY(api, CP.x + 1, CP.y, 2.4, 'ต่างหลักเดียวก็หยุด แจ้งพี่', 'bad'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลองลงโปรแกรม CPLD', run: 'ลงโปรแกรม',
    photos: [{f: 'jtag_header.jpg', t: 'สถานีต่อสาย JTAG เข้าหัวแบบนี้ก่อนกดลงโปรแกรม ห้องทดลองนี้จำลองสิ่งที่เกิดหลังเสียบสายแล้ว'}],
    say: ['ในห้องทดลองนี้ เราจะลงไฟล์ SVF ให้ CPLD ด้วย OpenOCD แบบเดียวกับที่สถานีทำ',
      'ให้เลือกสภาพของบอร์ดก่อน เช่น ชิปที่ใส่มาเป็นรุ่นไหน และ FPGA ใน chain มีไฟเลี้ยงแล้วหรือยัง',
      'จากนั้นเลือกความเร็วของ TCK ตัวเลือกของคำสั่ง และเลือกว่าจะปิดเปิดไฟหลังลงหรือไม่ แล้วกดลงโปรแกรม',
      'ดูแถบ IDCODE ที่มุมขวาบน ถ้าค่าที่อ่านได้ต่างจากที่คาดแม้หลักเดียว ให้หยุดแล้วแจ้งพี่ อย่าแก้ค่าให้ผ่าน'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
