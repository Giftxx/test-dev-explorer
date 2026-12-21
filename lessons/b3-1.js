/* สรุป Linux หน้างาน · หน้า 1 เครื่อง 3 เครื่องบนโต๊ะ และสายแต่ละเส้น
   Facts: TestBench/handbook/summary4/p01_bench.py (deeper: handbook-linux/src/L1.py 1.1-1.2)
   Real computation: what ip -br a, ls /dev/ttyUSB*, ping and the console show for a given cable state; which machine answers with power or CPU off. */
{
/* ===== bench core (same code in b3-1..b3-4, class prefix differs) =====
   The SW-800 test bench: tester-07 (Ubuntu) with its monitor, the bench LAN switch, the factory LAN,
   a USB-serial dongle and the SW-800 with its lid off (CPU and BMC on the board), plus the five cable groups.
   Names, IPs and serials are the book's samples (fictional). */
const E = TDX.api.esc;
let I, API;
const CORE_CSS = `
#scene .x31-cab{fill:none;stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round;opacity:.9;transition:opacity .25s}
#scene .x31-cab.mgmt{stroke:#2c9a4f}#scene .x31-cab.bmc{stroke:#8a4fc6}#scene .x31-cab.con{stroke:#6fc0dd;stroke-width:4.4}
#scene .x31-cab.front{stroke:#e2bd1c}#scene .x31-cab.fac{stroke:#8c939c}
#scene .x31-cab.off{opacity:.14;stroke-dasharray:3 6}
#scene .x31-cab.hot{stroke-width:5.4;opacity:1}
#scene .x31-flow{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:4 12;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x31-o.on .ft,#scene .x31-o.on .fl,#scene .x31-o.on .fr,#scene .x31-o.on polygon{stroke:var(--y)!important;stroke-width:2.4!important}
#scene .x31-scr{fill:#161b22;stroke:#000;stroke-width:1}
#scene .x31-mt text{font:500 8.6px var(--mono);fill:#d8dde2}
#scene .x31-mt .p{fill:#9fe3b5}#scene .x31-mt .e{fill:#ff9b9b}#scene .x31-mt .n{fill:#ffd27a}#scene .x31-mt .k{fill:#ffd27a}
#scene .x31-mt .tab{fill:#7f8a99}#scene .x31-mt .tab.on{fill:#fff;font-weight:700}
#scene .x31-mt rect.tb{fill:#2a313b}#scene .x31-mt rect.tb.on{fill:#3d4756}
#scene .x31-led{fill:#2fd06a}#scene .x31-led.off{fill:#3a3f46}#scene .x31-led.amb{fill:#f0ac18}#scene .x31-led.red{fill:#e04646}
#scene .x31-hole{fill:#0d0f12;stroke:#000;stroke-width:.5}
#scene .x31-cage{fill:#b9bec6;stroke:#6c727b;stroke-width:.6}
#scene .x31-lab{font:700 7.5px var(--mono);fill:#e8ecef}
#scene text.nm,#scene text.sb,#scene text.x31-tl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x31-tl{font:600 11px var(--mono)}
#scene .x31-pk rect{fill:var(--y);stroke:#8a6200}#scene .x31-pk text{font:600 11px var(--mono);fill:#3a2900}
#scene .x31-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x31-pk.bad text{fill:#fff}
#scene .x31-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x31-pk.ok text{fill:#fff}
#scene .x31-pk.key rect{fill:#e9f6ee;stroke:#1d9a57}#scene .x31-pk.key text{fill:#11603a}
#scene .x31-pk.sec rect{fill:#fde6e6;stroke:#d23a3a}#scene .x31-pk.sec text{fill:#a11d1d}
#scene .x31-pk{transition:opacity .2s}
#scene .x31-ring{fill:none;stroke:var(--y);stroke-width:2.4;pointer-events:none}
#scene .x31-fp .fr{fill:#12171d;stroke:#2a2e34;stroke-width:2}#scene .x31-fp .bar{fill:#2a2e34}
#scene .x31-fp .dot{fill:#5b636e}#scene .x31-fp .d0{fill:#e0665c}#scene .x31-fp .d1{fill:#e7b84a}#scene .x31-fp .d2{fill:#5fbf6a}
#scene .x31-fp .ttl{font:600 13px var(--sans);fill:#e8ecef}
#scene .x31-fp .tabs{fill:#1b2128}#scene .x31-fp rect.tb{fill:#232a33}#scene .x31-fp rect.tb.on{fill:#3d4756}
#scene .x31-fp text.tab{font:500 12.5px var(--mono);fill:#8b96a5}#scene .x31-fp text.tab.on{fill:#fff;font-weight:700}
#scene #x31fpl text{font:500 15px var(--mono);fill:#d8dde2;white-space:pre}
#scene #x31fpl .p{fill:#9fe3b5}#scene #x31fpl .c{fill:#fff}#scene #x31fpl .e{fill:#ff9b9b}#scene #x31fpl .n{fill:#ffd27a;font-family:var(--sans)}#scene #x31fpl .k{fill:#ffd27a}
#scene .x31-fp .hl{fill:none;stroke:var(--y);stroke-width:2.5;opacity:0;transition:opacity .35s;pointer-events:none}
#scene .x31-lead{fill:none;stroke:#8b96a5;stroke-width:1.2;stroke-dasharray:3 4}
#scene .x31-fan{stroke:#9aa1ab;stroke-width:1.4;fill:none}
.x31-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x31-tabs{display:flex;border-bottom:1px solid #39424e}
.x31-tabs button{border:0;background:none;color:#8b96a5;font:500 12.5px var(--mono);padding:6px 10px;min-height:34px}
.x31-tabs button.on{background:#2d3643;color:#fff}
.x31-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x31-p{color:#9fe3b5}.x31-c{color:#fff}.x31-e{color:#ff9b9b}.x31-n{color:#ffd27a;font-family:var(--sans)}.x31-k{color:#ffd27a}
.x31-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x31-in span{color:#9fe3b5;white-space:nowrap;max-width:55%;overflow:hidden;text-overflow:ellipsis}
.x31-in input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x31-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x31-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x31-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x31-code{margin:10px 16px 0;padding:8px 10px;background:#1f2630;color:#d8dde2;font:500 13px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all}
.x31-code .p{color:#9fe3b5}.x31-code .e{color:#ff9b9b}.x31-code .k{color:#ffd27a}.x31-code .n{color:#9aa4b2}
.x31-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 0;font-size:14px}
.x31-row select,.x31-row input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x31-mis{list-style:none;margin:0;padding:0}
.x31-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x31-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x31-mis li.ok i{background:var(--g);color:#fff}.x31-mis li.bad i{background:var(--r);color:#fff}
.x31-mis small{display:block;color:var(--ink2);font-size:13px}
.x31-sw{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 0}
.x31-sw button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:40px;font:500 13.5px var(--sans);display:flex;align-items:center;gap:7px}
.x31-sw button i{width:12px;height:12px;border-radius:50%;flex:none}
.x31-sw button[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 -3px 0 var(--blue)}
.x31-sw button.cut{text-decoration:line-through;color:var(--r);border-color:var(--r);background:var(--rsoft)}
`;
const KS = 16.5;
const COL = {mgmt: '#2c9a4f', bmc: '#8a4fc6', con: '#6fc0dd', front: '#e2bd1c', fac: '#8c939c'};
/* cables on the floor (iso points), from the tester side to the far end */
const CAB = {
  mgmt: [[-6.5, 10.2, 1.2], [-4.6, 10.2, .05], [-4.6, 4.0, .05], [1.4, 4.0, .05], [1.4, 3.2, .35]],
  mgmt2: [[2.6, 3.2, .35], [2.6, 4.6, .05], [6.6, 4.6, .05], [6.6, 10.7, .05], [8.25, 10.7, .05], [8.25, 10.0, .45]],
  bmc: [[3.6, 3.2, .35], [3.6, 4.1, .05], [7.0, 4.1, .05], [7.0, 11.1, .05], [9.05, 11.1, .05], [9.05, 10.0, .45]],
  con: [[-6.5, 11.0, .9], [-3.2, 11.0, .05], [-3.2, 13.6, .05], [-1.2, 13.6, .05]],
  con2: [[.4, 13.6, .05], [9.85, 13.6, .05], [9.85, 10.0, .45]],
  front: [[12.6, 10.0, .45], [12.6, 15.4, .05], [15.2, 15.4, .05], [15.2, 15.6, .4]],
  fac: [[-6.5, 11.6, .6], [-5.6, 11.6, .05], [-5.6, 16.2, .05], [-3.4, 16.2, .05], [-3.4, 16.6, 1.0]]
};
const P3 = a => a.map(p => I.P(...p));
const route = k => ({mgmt: P3(CAB.mgmt.concat(CAB.mgmt2)), bmc: P3(CAB.mgmt.concat(CAB.bmc)), con: P3(CAB.con.concat(CAB.con2)), front: P3(CAB.front), fac: P3(CAB.fac)})[k];
/* where labels and chips go */
const AT = {
  tester: [-7.3, 10, 4.2], mon: [-1.6, 7.7, 6.4], lan: [3, 2, 1.2], sw: [13.8, 5, 2.2], cpu: [11.2, 6.3, 1.7], bmc: [16.6, 6.4, 1.7],
  fac: [-3.4, 17.6, 2.6], dongle: [-.4, 13.6, .9], gen: [16, 16.2, 1.6], pmgmt: [8.25, 10, 1.4], pbmc: [9.05, 10, 1.4], pcon: [9.85, 10, 1.4], front: [15, 10, 1.4]
};
const sxy = k => I.P(...AT[k]);
function bench(api, o = {}) {
  I = api.iso(KS, 352, 222);
  const {fy, fx, top, text, pts, P, cbox} = I, f = v => v.toFixed(1);
  let s = I.grid(-10, 20, -2, 19, 2);
  // cables first so boxes sit on top of them
  for (const k of ['fac', 'mgmt', 'mgmt2', 'bmc', 'con', 'con2', 'front']) {
    const c = k.replace('2', '');
    s += `<polyline class="x31-cab ${c}" data-c="${c}" data-s="${k}" points="${pts(CAB[k])}"/><polyline class="x31-flow" data-c="${c}" points="${pts(CAB[k])}"/>`;
  }
  // factory LAN wall box
  s += `<g class="x31-o" data-k="fac">${cbox(-4.6, 16.6, 0, 2.4, 1.6, 2.4, '#5d636c')}`;
  for (let i = 0; i < 4; i++) s += fy(18.2, -4.4 + i * .55, -4.0 + i * .55, 1.5, 1.85, 'x31-hole');
  s += `</g>` + text(-1.4, 17.6, 0, 'แลนโรงงาน (MES)', 'sb', 24);
  // tester-07: tower, monitor, keyboard
  s += `<g class="x31-o" data-k="tester">${cbox(-8.4, 9.4, 0, 1.9, 3.2, 3.9, '#3a3f46')}`;
  s += fx(-6.5, 9.9, 10.5, 1.0, 1.35, 'x31-hole') + fx(-6.5, 10.75, 11.25, .75, 1.0, 'x31-hole') + fx(-6.5, 11.4, 11.9, .45, .7, 'x31-hole');
  s += `<polygon class="x31-led" id="x31pcled" points="${pts([[-6.49, 12.2, 3.3], [-6.49, 12.4, 3.3], [-6.49, 12.4, 3.45], [-6.49, 12.2, 3.45]])}"/></g>`;
  s += text(-6.5, 10.2, 1.2, 'eno1', 'x31-tl', -2) + text(-6.5, 11.6, .6, 'eno2', 'x31-tl', 14) + text(-6.5, 11.0, .9, 'USB', 'x31-tl', 4);
  s += `<g class="x31-o" data-k="mon">${cbox(-3.2, 6.0, 0, 2.2, 1.3, .15, '#2b2f35') + cbox(-2.45, 6.7, .15, .7, .5, 1.3, '#2b2f35')}`;
  s += cbox(-5.8, 7.5, 1.3, 8.4, .35, 5.2, '#202328') + fy(7.85, -5.6, 2.4, 1.5, 6.3, 'x31-scr') + '</g>';
  const [mx, my] = P(-5.45, 7.85, 6.05);
  s += `<g id="x31mon" class="x31-mt" transform="translate(${f(mx)},${f(my)}) skewY(30) scale(${(KS / 25).toFixed(3)})"></g>`;
  s += cbox(-4.4, 9.3, 0, 5.4, 1.5, .22, '#2b2f35');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.23, -4.2 + k * .51, -3.85 + k * .51, 9.45 + r * .42, 9.75 + r * .42, 'x31-key');
  s += text(-7.4, 9.4, 3.9, 'tester-07', 'nm', -16) + text(-7.4, 9.4, 3.9, 'คอมสถานี Ubuntu', 'sb', 0);
  // USB-serial dongle (black body, USB-A one side, RJ45 lead the other)
  s += `<g class="x31-o" data-k="dongle">${cbox(-1.2, 13.25, 0, 1.6, .7, .45, '#1c1c1e') + cbox(-1.5, 13.4, .08, .3, .4, .28, '#c9ced6')}</g>`;
  s += text(-.4, 13.6, .45, 'USB-serial', 'x31-tl', 22);
  // bench LAN switch
  s += `<g class="x31-o" data-k="lan">${cbox(0, .4, 0, 5.2, 2.8, .9, '#41464e')}`;
  for (let i = 0; i < 6; i++) {
    const x = .3 + i * .8;
    s += fy(3.2, x, x + .55, .2, .62, 'x31-hole') + `<polygon class="x31-led ${i < 4 ? '' : 'off'}" data-led="lan${i}" points="${pts([[x + .05, 3.2, .7], [x + .2, 3.2, .7], [x + .2, 3.2, .8], [x + .05, 3.2, .8]])}"/>`;
  }
  s += '</g>' + text(2.6, .6, .9, 'สวิตช์แลนของโต๊ะ', 'nm', -14) + text(2.6, .6, .9, '10.0.7.0/24 (ตัวอย่าง)', 'sb', 2);
  // SW-800 with the lid off: chassis walls, green board, CPU module, BMC, switch ASIC with heatsink, fans at the back
  s += `<g class="x31-o" data-k="sw">${cbox(7.6, 4.6, 0, 14.4, 5.4, .35, '#3a3f46')}`;
  s += top(.36, 7.8, 21.8, 4.8, 9.8, 'x31-pcb');
  s += cbox(7.6, 4.6, .35, 14.4, .2, .95, '#4a4f57') + cbox(21.8, 4.6, .35, .2, 5.4, .95, '#4a4f57');
  for (let i = 0; i < 5; i++) { const x = 8.4 + i * 2.7; s += cbox(x, 4.85, .36, 2.2, .7, .85, '#2a2e34'); }
  s += '</g>';
  s += `<g class="x31-o" data-k="cpu">${cbox(9.8, 6.0, .36, 2.6, 1.9, .12, '#1f6b3a') + I.ic(10.3, 6.4, 1.4, 1.1, 'CPU', {z: .48, pins: 0, fs: 8})}</g>`;
  s += `<g class="x31-o" data-k="bmc">${I.ic(15.9, 6.3, .95, .95, 'BMC', {z: .36, pins: 4, fs: 7})}</g>`;
  s += `<g class="x31-o" data-k="asic">${cbox(17.6, 6.2, .36, 2.6, 2.6, .3, '#202124')}`;
  for (let k = 0; k < 7; k++) s += cbox(17.65 + k * .37, 6.25, .66, .12, 2.5, .55, '#b9bec6');
  s += '</g>';
  // front panel: MGMT, BMC, CONSOLE RJ45 and a row of QSFP cages with LEDs
  s += `<g class="x31-o" data-k="front">${fy(10, 7.6, 22, .02, 1.3, 'x31-face')}`;
  for (const [x, k] of [[7.95, 'mgmt'], [8.75, 'bmc'], [9.55, 'con']]) {
    s += `<g class="x31-o" data-k="p${k}">${fy(10, x, x + .6, .3, .82, 'x31-hole')}</g>`;
    s += `<polygon class="x31-led ${k === 'con' ? 'off' : ''}" data-led="${k}" points="${pts([[x + .05, 10, .9], [x + .2, 10, .9], [x + .2, 10, 1.02], [x + .05, 10, 1.02]])}"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const x = 10.7 + i * 1.08;
    s += fy(10, x, x + .9, .18, .82, 'x31-cage') + fy(10, x + .1, x + .8, .3, .7, 'x31-hole');
    s += `<polygon class="x31-led" data-led="q${i}" points="${pts([[x + .1, 10, .92], [x + .8, 10, .92], [x + .8, 10, 1.05], [x + .1, 10, 1.05]])}"/>`;
  }
  s += '</g>';
  for (const [x, t] of [[8.25, 'MGMT'], [9.05, 'BMC'], [9.85, 'CONSOLE']]) s += text(x, 10, 0, t, 'x31-tl', 14 + (t === 'BMC' ? 13 : t === 'CONSOLE' ? 26 : 0));
  s += text(15.6, 10, 0, 'พอร์ตหน้า 1–64', 'x31-tl', 18);
  s += text(24.2, 8.2, 0, 'SW-800 ตัวที่ 12', 'nm', 4) + text(24.2, 8.2, 0, 'DUT เปิดฝาให้เห็นข้างใน', 'sb', 20);
  s += text(11.1, 7.6, .6, 'CPU x86', 'x31-tl', 22) + text(16.4, 6.8, .6, 'BMC (ARM)', 'x31-tl', -24) + text(18.9, 7.5, 1.3, 'ASIC', 'x31-tl', -14);
  // loopback / traffic generator
  s += `<g class="x31-o" data-k="gen">${cbox(14.2, 15.6, 0, 2.6, 1.4, 1.3, '#41464e') + fy(17, 14.4, 15.6, .55, 1.05, 'x31-scr')}</g>`;
  s += text(15.5, 17, 0, 'loopback / ยิง traffic', 'sb', 18);
  // tokens and the "you are here" ring
  for (let k = 0; k < 4; k++) s += `<g id="x31pk${k}" class="x31-pk" style="opacity:0"><rect x="-34" y="-11" width="68" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  s += `<circle id="x31ring" class="x31-ring" r="0" style="opacity:0"/>`;
  // flat, readable copy of the tester-07 screen (the tilted monitor is too small to read)
  const [lx, ly] = P(-2, 7.85, 4.6);
  s += `<polyline class="x31-lead" points="${f(lx)},${f(ly)} ${FPN.x - 14},${f(ly)} ${FPN.x - 14},${FPN.y + 15} ${FPN.x},${FPN.y + 15}"/>`;
  s += `<g id="x31flat" class="x31-fp"><rect class="fr" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="${FPN.h}" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="30" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y + 20}" width="${FPN.w}" height="10"/>
    ${[0, 1, 2].map(i => `<circle cx="${FPN.x + 14 + i * 14}" cy="${FPN.y + 15}" r="4.2" class="dot d${i}"/>`).join('')}<text class="ttl" x="${FPN.x + 58}" y="${FPN.y + 19.5}">จอของ tester-07 (ขยายให้อ่าน)</text>
    <g id="x31fpt"></g><g id="x31fpl"></g><rect id="x31fph" class="hl" x="${FPN.x - 3}" y="${FPN.y - 3}" width="${FPN.w + 6}" height="${FPN.h + 6}" rx="8"/></g>`;
  return s;
}
/* ---------- monitor text ---------- */
let MON = {tabs: ['tester-07'], cur: 0, lines: []};
const FPN = {x: 656, y: 14, w: 378, h: 582, lh: 21, cols: 39};
function flat(api) {
  const t = api.q('#x31fpt'), g = api.q('#x31fpl'); if (!t || !g) return;
  const multi = MON.tabs.length > 1, top = FPN.y + 30 + (multi ? 30 : 0);
  t.innerHTML = multi ? `<rect class="tabs" x="${FPN.x}" y="${FPN.y + 30}" width="${FPN.w}" height="30"/>` + MON.tabs.map((n, i) => { const w = (FPN.w - 16) / MON.tabs.length, x = FPN.x + 8 + i * w; return `<rect class="tb ${i === MON.cur ? 'on' : ''}" x="${x.toFixed(1)}" y="${FPN.y + 33}" width="${(w - 4).toFixed(1)}" height="25" rx="3"/><text class="tab ${i === MON.cur ? 'on' : ''}" x="${(x + 8).toFixed(1)}" y="${FPN.y + 50}">${E(n)}</text>`; }).join('') : '';
  const rows = [];
  for (const [c, s] of MON.lines) { const str = String(s || ''); if (!str) { rows.push([c, '']); continue; } for (let i = 0; i < str.length; i += FPN.cols) rows.push([c, str.slice(i, i + FPN.cols)]); }
  const fit = Math.floor((FPN.y + FPN.h - top - 12) / FPN.lh), show = rows.slice(-fit);
  g.innerHTML = show.map(([c, s], i) => { const ps = c === 'p' ? s.match(/^(\S+[$#])( .*)?$/) : null; return `<text class="${c}" x="${FPN.x + 12}" y="${(top + 20 + i * FPN.lh).toFixed(1)}">${ps ? `<tspan class="p">${E(ps[1])}</tspan><tspan class="c">${E(ps[2] || '')}</tspan>` : E(s)}</text>`; }).join('');
  const h = api.q('#x31fph'); if (h) { h.style.opacity = 1; clearTimeout(flat.t); flat.t = setTimeout(() => { h.style.opacity = 0; }, 700); }
}
function screen(api) {
  flat(api);
  const g = api.q('#x31mon'); if (!g) return;
  const cut = (s, n = 30) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  let h = '';
  MON.tabs.forEach((t, i) => { const x = i * 62; h += `<rect class="tb ${i === MON.cur ? 'on' : ''}" x="${x}" y="-9" width="58" height="12"/><text class="tab ${i === MON.cur ? 'on' : ''}" x="${x + 4}" y="0">${E(cut(t, 11))}</text>`; });
  MON.lines.slice(-6).forEach(([c, t], i) => { h += `<text class="${c}" y="${15 + i * 10.5}">${E(cut(t))}</text>`; });
  g.innerHTML = h;
}
const monLine = (api, c, t) => { MON.lines.push([c, t]); if (MON.lines.length > 60) MON.lines.splice(0, 20); screen(api); };
async function typeMon(api, ps, cmd, ms = 30) {
  MON.lines.push(['p', ps + ' ']);
  const L = MON.lines[MON.lines.length - 1];
  for (let i = 1; i <= cmd.length; i++) { L[1] = ps + ' ' + cmd.slice(0, i) + (i < cmd.length ? '▌' : ''); screen(api); await api.sleep(cmd.length > 24 ? ms * .6 : ms); }
}
/* ---------- scene helpers ---------- */
function glow(api, keys) { const ks = [].concat(keys || []); api.qa('.x31-o').forEach(g => g.classList.toggle('on', ks.includes(g.dataset.k))); }
function cabs(api, on, off = []) { api.qa('.x31-cab').forEach(c => { c.classList.toggle('hot', on.includes(c.dataset.c)); c.classList.toggle('off', off.includes(c.dataset.s)); }); }
function chipAt(api, k, t, cls) { const [x, y] = Array.isArray(k) ? I.P(...k) : sxy(k); api.chip(x - 40, y - 26, t, cls); }
function ring(api, k) { const r = api.q('#x31ring'); if (!k) { r.style.opacity = 0; RING = null; return; } RING = Array.isArray(k) ? I.P(...k) : sxy(k); r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); }
let RING = null;
function token(api, n, label, cls = '') { const g = api.q('#x31pk' + n); g.querySelector('text').textContent = label; g.setAttribute('class', 'x31-pk ' + cls); g.style.opacity = 1; const w = Math.max(56, label.length * 7.2 + 14); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); return g; }
function hideTokens(api) { api.qa('.x31-pk').forEach(g => { g.style.opacity = 0; }); }
/* send a token along a cable route; frac < 1 stops part way (then it turns red and comes back if bounce) */
async function trip(api, n, label, cab, o = {}) {
  let pts = route(cab).slice(); if (o.back) pts.reverse();
  if (o.frac != null && o.frac < 1) {
    const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    let want = tot * o.frac, out = [pts[0]];
    for (let i = 0; i < seg.length; i++) { if (want <= seg[i]) { const t = want / seg[i]; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]); break; } want -= seg[i]; out.push(pts[i + 1]); }
    pts = out;
  }
  const g = token(api, n, label, o.cls || '');
  api.pan(pts[Math.floor(pts.length / 2)][0]);
  await api.along(g, pts, o.ms || 1500, true);
  if (o.bounce) { g.setAttribute('class', 'x31-pk bad'); g.querySelector('text').textContent = o.bounce; await api.sleep(500); await api.along(g, pts.slice().reverse(), (o.ms || 1500) * .7, true); }
  if (!o.keep) g.style.opacity = 0;
  return g;
}
const fire = p => { p && p.catch && p.catch(() => {}); };
/* ---------- motion that follows the teacher ---------- */
let NOW = -1, FOCUS = [], LIVE = [], BLINK = [];
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function setFocus(api, ks) { api.qa('.x31-o').forEach(g => { g.style.opacity = ''; }); FOCUS = [].concat(ks || []); }
function fxFrame(api, ph) {
  api.qa('.x31-flow').forEach(fl => { const on = LIVE.includes(fl.dataset.c) && !fl.previousElementSibling.classList.contains('off'); fl.style.opacity = on ? .95 : 0; if (on) fl.style.strokeDashoffset = (-ph * 48).toFixed(1); });
  const q = ph % 1;
  api.qa('[data-led]').forEach((l, i) => { if (l.classList.contains('off') || l.classList.contains('red')) return; const b = BLINK.includes(l.dataset.led) ? Math.sin((ph * 6 + i * 1.7)) > 0 : Math.sin(ph * 2.2 + i * 2.1) > -.6; l.style.opacity = b ? 1 : .25; });
  const pc = api.q('#x31pcled'); if (pc) pc.style.opacity = q < .5 ? 1 : .4;
  const r = api.q('#x31ring'); if (r && RING) { r.setAttribute('r', (8 + 16 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
  if (FOCUS.length) api.qa('.x31-o').forEach(g => { if (FOCUS.includes(g.dataset.k)) g.style.opacity = (.45 + .55 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
}
async function ambient(api, st) {
  let n = 0;
  for (;;) { await api.tween(1000, e => fxFrame(api, n + e)); n++; if (st.done && !talking()) break; }
  setFocus(api, []); fxFrame(api, 0); api.qa('.x31-flow').forEach(fl => { fl.style.opacity = 0; }); ring(api, null);
}
/* a short loop for lab mode and cards (no teacher running) */
function pulse(api, ms = 3000) { fire(api.tween(ms, e => fxFrame(api, e * ms / 1000))); }
async function playWith(api, script) {
  const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
  try { await script(); } finally { st.done = true; }
  await amb;
}
/* ---------- terminal card ---------- */
const txLine = t => t[0] === 'p' ? `<div><span class="x31-p">${E(t[1])}</span> <span class="x31-c">${E(t[2])}</span></div>` : `<div class="x31-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(tx, ps, h = 200, quick = [], tabs) {
  return `<div class="x31-term" style="height:${h}px">${tabs ? `<div class="x31-tabs">${tabs.map((t, i) => `<button data-tab="${i}" class="${t.on ? 'on' : ''}">${E(t.n)}</button>`).join('')}</div>` : ''}<div class="x31-out" id="x31out">${tx.map(txLine).join('')}</div>
  <label class="x31-in"><span id="x31ps">${E(ps)}</span><input id="x31cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x31-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}</div>` : ''}`;
}
function termScroll() { const o = document.getElementById('x31out'); if (o) o.scrollTop = o.scrollHeight; }
function wireTerm(api, onCmd, onOther) {
  api.A.onkeydown = e => { if (e.target.id !== 'x31cmd' || e.key !== 'Enter') return; const v = e.target.value; e.target.value = ''; onCmd(v); };
  api.A.onclick = e => { const b = e.target.closest('[data-cmd]'); if (b) { onCmd(b.dataset.cmd); return; } onOther && onOther(e); };
  api.A.oninput = null; api.A.onchange = null;
}
const codeHTML = rows => `<div class="x31-code">${rows.map(([c, t]) => c ? `<span class="${c}">${E(t)}</span>` : E(t)).join('')}</div>`;

/* ---------- b3-1: the three machines and the cables (สรุป Linux หน้า 1) ---------- */
const PS = {t: 'tdev@tester-07:~$', c: 'admin@sw800:~$', b: 'root@sw800-bmc:~#'};
const FULL = () => ({eno1: true, mgmt: true, bmc: true, usb: true, rj: true, fac: true, pwr: true, cpu: true, swap: false, boot: true, dhcp: false});
let ST = FULL(), PICK = 'tester', CABK = 'mgmt', BSIT = 'ok', OUT = [], LAB = null, SCORE = {ok: 0, bad: 0};
/* real logic: what each check shows for a given cable state */
const ok12 = s => s.eno1 && s.mgmt && s.pwr && s.cpu && !s.swap;
const ok13 = s => s.eno1 && s.bmc && s.pwr && s.boot && !s.dhcp;
const conOk = s => s.usb && s.rj && s.pwr && !s.swap;
function ipbr(s) {
  return [['o', 'lo        UNKNOWN  127.0.0.1/8 ::1/128'],
    [s.eno1 ? 'o' : 'e', 'eno1      ' + (s.eno1 ? 'UP       10.0.7.7/24' : 'DOWN')],
    [s.fac ? 'o' : 'e', 'eno2      ' + (s.fac ? 'UP       172.16.40.107/22' : 'DOWN')]];
}
const lsusb = s => s.usb ? [['o', '/dev/ttyUSB0']] : [['e', "ls: cannot access '/dev/ttyUSB*': No such file or directory"]];
function ping(s, ip) {
  const ok = ip.endsWith('.12') ? ok12(s) : ok13(s);
  if (ok) return [['o', `64 bytes from ${ip}: icmp_seq=1 ttl=64 time=0.41 ms`], ['o', `64 bytes from ${ip}: icmp_seq=2 ttl=64 time=0.38 ms`], ['k', '2 packets transmitted, 2 received, 0% packet loss']];
  return (s.eno1 ? [['e', `From 10.0.7.7 icmp_seq=1 Destination Host Unreachable`]] : []).concat([['e', `2 packets transmitted, 0 received${s.eno1 ? ', +2 errors' : ''}, 100% packet loss`]]);
}
const conEnter = s => !s.usb ? [['n', '# ไม่มี /dev/ttyUSB0 ให้เปิด เพราะสาย USB ของ console ไม่ได้เสียบที่ tester']] : conOk(s) ? [['o', 'sw800 login:']] : [['n', '# จอ console ว่าง กด Enter แล้วไม่มีอะไรขึ้นเลย']];
const CHECKS = {
  ip: {c: 'ip -br a', f: ipbr}, ls: {c: 'ls /dev/ttyUSB*', f: lsusb}, p12: {c: 'ping -c 2 10.0.7.12', f: s => ping(s, '10.0.7.12')},
  p13: {c: 'ping -c 2 10.0.7.13', f: s => ping(s, '10.0.7.13')}, con: {c: 'กด Enter ที่หน้าต่าง console', f: conEnter}
};
function leds(api, s) {
  const set = (k, on) => api.qa(`[data-led="${k}"]`).forEach(l => l.classList.toggle('off', !on));
  set('mgmt', s.mgmt && s.pwr && !s.swap); set('bmc', s.bmc && s.pwr); set('lan0', s.eno1); set('lan1', s.mgmt); set('lan2', s.bmc);
  for (let i = 0; i < 10; i++) set('q' + i, s.pwr && s.cpu);
  cabs(api, [], [!s.eno1 && 'mgmt', !s.mgmt && 'mgmt2', !s.bmc && 'bmc', !s.usb && 'con', !s.fac && 'fac'].filter(Boolean));
}
/* animate one check on the bench, then print it on the monitor */
async function runCheck(api, k, s, quick) {
  const ck = CHECKS[k], out = ck.f(s);
  if (k !== 'con') { await typeMon(api, PS.t, ck.c, quick ? 14 : 26); }
  if (k === 'p12' || k === 'p13') {
    const cab = k === 'p12' ? 'mgmt' : 'bmc', ok = k === 'p12' ? ok12(s) : ok13(s);
    glow(api, [k === 'p12' ? 'cpu' : 'bmc']);
    await trip(api, 0, 'ping', cab, ok ? {ms: 1300} : {ms: 1300, frac: s.eno1 ? .97 : .12, bounce: 'ไม่ตอบ'});
    if (ok) await trip(api, 0, 'ตอบกลับ', cab, {back: true, cls: 'ok', ms: 1100});
  } else if (k === 'ls') { glow(api, ['dongle']); cabs(api, s.usb ? ['con'] : []); await api.sleep(500); leds(api, s); }
  else if (k === 'ip') { cabs(api, ['mgmt', 'fac'].filter(c => c === 'mgmt' ? s.eno1 : s.fac)); await api.sleep(500); leds(api, s); }
  else if (k === 'con') {
    MON.cur = 0; glow(api, ['pcon', 'dongle']);
    await trip(api, 0, 'Enter', 'con', conOk(s) ? {ms: 1300} : {ms: 1300, frac: s.usb ? .97 : .1, bounce: 'เงียบ'});
    if (conOk(s)) await trip(api, 0, 'login:', 'con', {back: true, cls: 'ok', ms: 1100});
  }
  out.forEach(([c, t]) => monLine(api, c === 'k' ? 'k' : c === 'e' ? 'e' : c === 'n' ? 'n' : '', t));
  return out;
}
/* ---------- cards ---------- */
const MACH = {
  tester: {n: 'tester-07', os: 'Ubuntu', ps: PS.t, d: 'คอมสถานีที่เรานั่ง ทุกงานเริ่มจากเครื่องนี้', alive: () => true},
  cpu: {n: 'CPU ของ SW-800', os: 'SONiC หรือ DIAG OS (ลงซอฟต์แวร์ใหม่ผ่าน ONIE)', ps: PS.c, d: 'คอมเล็กในตัวสวิตช์ ใช้รันซอฟต์แวร์ของสวิตช์', alive: s => s.pwr && s.cpu},
  bmc: {n: 'BMC ของ SW-800', os: 'OpenBMC', ps: PS.b, d: 'ดูแลไฟเลี้ยง พัดลม เซนเซอร์ และ log ฮาร์ดแวร์', alive: s => s.pwr}
};
function card0(api) {
  const m = MACH[PICK];
  api.cardA('Linux สามเครื่องบนโต๊ะ', 'กดเลือกเครื่อง', `<div class="x31-sw">${Object.entries(MACH).map(([k, v]) => `<button data-m="${k}" aria-pressed="${k === PICK}">${E(v.n)}</button>`).join('')}</div>
    <div class="x31-sw"><button data-t="pwr" aria-pressed="${ST.pwr}">SW-800 เสียบไฟ: ${ST.pwr ? 'เสียบ' : 'ถอด'}</button><button data-t="cpu" aria-pressed="${ST.cpu}">CPU: ${ST.cpu ? 'เปิด' : 'สั่งปิด'}</button></div>
    <div class="kv" style="padding:6px 16px 0"><div>เครื่อง</div><div><b>${E(m.n)}</b></div><div>ลงอะไร</div><div>${E(m.os)}</div><div>หน้าที่</div><div>${E(m.d)}</div><div>prompt (ตัวอย่าง)</div><div><code>${E(m.ps)}</code></div></div>
    <p class="x31-note">ลองถอดไฟ หรือสั่งปิด CPU แล้วดูตารางทางขวาว่าเครื่องไหนยังตอบ</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-m],[data-t]'); if (!b) return;
    if (b.dataset.m) { PICK = b.dataset.m; MON.cur = ['tester', 'cpu', 'bmc'].indexOf(PICK); screen(api); glow(api, [PICK === 'tester' ? 'tester' : PICK]); ring(api, PICK === 'tester' ? 'tester' : PICK); pulse(api, 2400); }
    else { ST[b.dataset.t] = !ST[b.dataset.t]; if (b.dataset.t === 'pwr' && ST.pwr) ST.cpu = true; leds(api, ST); pulse(api, 2400); }
    card0(api); aliveCard(api);
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function aliveCard(api) {
  api.cardB('เครื่องไหนตอบได้ตอนนี้', 'คำนวณจากไฟและ CPU', `<div class="mes"><table><thead><tr><th>#</th><th>เครื่อง</th><th>ลงอะไร</th><th>ตอบไหม</th></tr></thead><tbody>${Object.values(MACH).map((v, i) => `<tr><td>${i + 1}</td><td>${E(v.n)}</td><td>${E(v.os.split(' (')[0])}</td><td>${v.alive(ST) ? api.res('ตอบ', 'ok') : api.res('ไม่ตอบ', 'bad')}</td></tr>`).join('')}</tbody></table></div>
    <p class="x31-note">${!ST.pwr ? 'ถอดไฟแล้ว ทั้ง CPU และ BMC ของ SW-800 ดับหมด' : !ST.cpu ? 'CPU ปิดอยู่ แต่ BMC ยังตอบ เพราะ BMC ทำงานทันทีที่เสียบไฟ' : 'เสียบไฟและ CPU เปิดอยู่ ทั้งสามเครื่องตอบได้'}</p>`);
}
const CABS = {
  mgmt: {n: 'mgmt', from: 'eno1 → สวิตช์แลนของโต๊ะ → MGMT → eth0 ของ CPU', use: 'ssh, scp, โหลด image', chk: 'ping 10.0.7.12', off: 'ssh ค้าง ping ไม่ตอบ แต่ console ยังพิมพ์ได้', to: 'cpu'},
  con: {n: 'console', from: 'USB → ตัวแปลง USB-serial → RJ45 → CONSOLE', use: 'ดู boot log, เข้า GRUB หรือ ONIE, กู้เครื่อง', chk: '/dev/ttyUSB0 115200 8N1', off: 'จอว่าง พิมพ์แล้วไม่มีอะไรขึ้น', to: 'pcon'},
  bmc: {n: 'BMC LAN', from: 'สวิตช์แลนของโต๊ะ → พอร์ต BMC', use: 'เปิดปิดไฟเลี้ยง, เซนเซอร์, SEL, SOL', chk: 'ping 10.0.7.13', off: 'สั่งเปิดปิดเครื่องจาก tester ไม่ได้', to: 'bmc'},
  front: {n: 'พอร์ตหน้า', from: 'พอร์ต 1–64 → loopback หรือเครื่องยิง traffic', use: 'ทดสอบลิงก์และ traffic', chk: 'อ่านผ่าน CPU เท่านั้น', off: 'พอร์ตไม่ขึ้น (down)', to: 'gen'},
  fac: {n: 'แลนโรงงาน', from: 'eno2 ของ tester → เครือข่ายโรงงาน', use: 'ส่งผลเข้า MES, ดึงสคริปต์', chk: 'eno2 ใน ip -br a', off: 'ทดสอบได้ แต่ส่งผลไม่ออก', to: 'fac'}
};
function card1(api) {
  const c = CABS[CABK];
  api.cardA('สายแต่ละเส้น', 'กดเลือกสาย', `<div class="x31-sw">${Object.entries(CABS).map(([k, v]) => `<button data-c="${k}" aria-pressed="${k === CABK}"><i style="background:${COL[k]}"></i>${E(v.n)}</button>`).join('')}</div>
    <div class="kv" style="padding:6px 16px 0"><div>ต่อจาก → ถึง</div><div>${E(c.from)}</div><div>ใช้ทำอะไร</div><div>${E(c.use)}</div><div>บน tester เช็กด้วย</div><div><code>${E(c.chk)}</code></div><div>ถ้าสายนี้หลุด</div><div><b>${E(c.off)}</b></div></div>
    <p class="x31-note">ชื่อเครื่องและ IP ในบทนี้เป็นตัวอย่าง ของจริงดูจากใบงานและป้ายบนโต๊ะ บางรุ่นใช้พอร์ต MGMT ร่วมกับ BMC ให้ถามพี่ว่าโต๊ะเราต่อแบบไหน</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; CABK = b.dataset.c; card1(api); showCab(api, CABK); };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function showCab(api, k) {
  cabs(api, [k]); glow(api, [CABS[k].to]); LIVE = [k]; pulse(api, 3000);
  fire(trip(api, 1, CABS[k].n, k, {ms: 1500}));
  api.log([Object.keys(CABS).indexOf(k) + 1, `<b style="color:${COL[k]}">${E(CABS[k].n)}</b>`, E(CABS[k].off)]);
}
function cabTable(api) { api.cardB('ถ้าสายนี้หลุด จะเห็นอะไร', 'จากตารางหน้า 1', api.logTable(['#', 'สาย', 'อาการตอนหลุด'], 'กดเลือกสายในการ์ดซ้าย')); }
const TOG = [['eno1', 'สาย eno1 → สวิตช์โต๊ะ'], ['mgmt', 'สาย สวิตช์โต๊ะ → MGMT'], ['bmc', 'สาย BMC LAN'], ['usb', 'USB ของ console'], ['fac', 'สาย eno2 แลนโรงงาน']];
function card2(api) {
  api.cardA('เช็กทางออกจาก tester', 'กดถอดสาย แล้วสั่งเช็ก', `<div class="x31-sw">${TOG.map(([k, t]) => `<button data-x="${k}" class="${ST[k] ? '' : 'cut'}">${E(t)}: ${ST[k] ? 'เสียบ' : 'หลุด'}</button>`).join('')}</div>
    <div class="x31-quick"><button data-r="ip">ip -br a</button><button data-r="ls">ls /dev/ttyUSB*</button><button data-r="all">เสียบครบทุกเส้น</button></div>
    ${codeHTML(OUT.length ? OUT.map(([c, t]) => [c === 'p' ? 'p' : c === 'e' ? 'e' : c === 'k' ? 'k' : c === 'n' ? 'n' : '', t + '\n']) : [['n', '# กดคำสั่งด้านบน ผลจะขึ้นตรงนี้']])}
    <p class="x31-note">ผลคำนวณจากสายที่เสียบอยู่จริงในภาพ eno1 ขึ้น UP ได้แม้สายจากสวิตช์โต๊ะไป MGMT หลุด เพราะ eno1 เห็นแค่สายเส้นแรก</p>`);
  api.A.onclick = async e => {
    const b = e.target.closest('[data-x],[data-r]'); if (!b) return;
    if (b.dataset.x) { ST[b.dataset.x] = !ST[b.dataset.x]; leds(api, ST); card2(api); pulse(api, 2000); return; }
    if (b.dataset.r === 'all') { ST = FULL(); leds(api, ST); OUT = []; card2(api); return; }
    const k = b.dataset.r; OUT = [['p', PS.t + ' ' + CHECKS[k].c]].concat(CHECKS[k].f(ST)); card2(api); pulse(api, 2400);
    try { await runCheck(api, k, ST, true); } catch (x) {}
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
const BSITS = {
  ok: {t: 'BMC ปกติ', set: {}, stop: -1},
  link: {t: 'สาย BMC LAN หลุด', set: {bmc: false}, stop: 0},
  pwr: {t: 'ยังไม่ได้เสียบไฟ', set: {pwr: false}, stop: 1},
  boot: {t: 'BMC ยังบูตไม่เสร็จ', set: {boot: false}, stop: 2},
  dhcp: {t: 'BMC ได้ IP ใหม่จาก DHCP', set: {dhcp: true}, stop: 3}
};
const BSTEPS = ['ดูไฟ link ที่พอร์ต BMC', 'ดูว่าเสียบไฟ PSU แล้ว', 'รอให้ BMC บูตสักพัก', 'เทียบ IP กับป้ายบนโต๊ะ', 'ถามพี่ อย่าแก้ IP ของ tester เอง'];
function card3(api) {
  const s = Object.assign(FULL(), BSITS[BSIT].set), st = BSITS[BSIT].stop;
  api.cardA('ping ทีละเส้น', 'เลือกสถานการณ์', `<div class="x31-row"><label>สถานการณ์ <select id="x31bs">${Object.entries(BSITS).map(([k, v]) => `<option value="${k}" ${k === BSIT ? 'selected' : ''}>${E(v.t)}</option>`).join('')}</select></label></div>
    <div class="x31-quick"><button data-r="p12">ping -c 2 10.0.7.12</button><button data-r="p13">ping -c 2 10.0.7.13</button></div>
    ${codeHTML(OUT.length ? OUT.map(([c, t]) => [c === 'p' ? 'p' : c === 'e' ? 'e' : c === 'k' ? 'k' : '', t + '\n']) : [['n', '# ping สองเครื่องแยกกัน ผลจะขึ้นตรงนี้']])}`);
  api.A.onchange = e => { if (e.target.id !== 'x31bs') return; BSIT = e.target.value; ST = Object.assign(FULL(), BSITS[BSIT].set); leds(api, ST); OUT = []; card3(api); bmcCard(api); };
  api.A.onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) return; const k = b.dataset.r; OUT = [['p', PS.t + ' ' + CHECKS[k].c]].concat(CHECKS[k].f(s)); card3(api); pulse(api, 2600); try { await runCheck(api, k, s, true); } catch (x) {} };
  api.A.onkeydown = api.A.oninput = null;
  bmcCard(api);
}
function bmcCard(api) {
  const st = BSITS[BSIT].stop, s = Object.assign(FULL(), BSITS[BSIT].set);
  api.cardB('BMC ไม่ตอบ ไล่ตามลำดับ', ok13(s) ? 'BMC ตอบปกติ' : 'หยุดที่ขั้นที่เจอสาเหตุ', `<div style="padding:12px 16px"><ul class="x31-mis">${BSTEPS.map((t, i) => `<li class="${st < 0 ? '' : i < st ? 'ok' : i === st ? 'bad' : ''}"><i>${st >= 0 && i < st ? '✓' : i + 1}</i><span>${E(t)}${st === i ? `<small>เจอสาเหตุที่ขั้นนี้: ${E(BSITS[BSIT].t)}</small>` : ''}</span></li>`).join('')}</ul></div>
    <p class="x31-note">ping ไปที่ CPU ผ่าน ไม่ได้แปลว่า BMC ผ่านด้วย เพราะเป็นคนละสายและคนละ IP ส่วน BMC ใช้เวลาบูตนานแค่ไหนนั้นแล้วแต่รุ่น</p>`);
}
/* ---------- lab: one hidden fault, find the cable ---------- */
const FAULTS = [
  {k: 'eno1', t: 'สายจาก eno1 ไปสวิตช์แลนของโต๊ะหลุด', set: {eno1: false}},
  {k: 'mgmt', t: 'สายจากสวิตช์แลนของโต๊ะไปช่อง MGMT หลุด', set: {mgmt: false}},
  {k: 'bmc', t: 'สาย BMC LAN หลุด', set: {bmc: false}},
  {k: 'usb', t: 'สาย USB ของ console หลุดจาก tester', set: {usb: false}},
  {k: 'swap', t: 'สาย mgmt กับ console เสียบสลับช่องกัน', set: {swap: true}},
  {k: 'fac', t: 'สาย eno2 ไปแลนโรงงานหลุด', set: {fac: false}},
  {k: 'pwr', t: 'SW-800 ยังไม่ได้เสียบไฟ', set: {pwr: false}}
];
function newLab(api) {
  let f; do { f = FAULTS[Math.floor(Math.random() * FAULTS.length)]; } while (LAB && LAB.f === f);
  LAB = {f, s: Object.assign(FULL(), f.set), tx: [], used: [], ans: null};
  ST = FULL(); leds(api, ST); cabs(api, []); glow(api, []); MON.lines = [['n', '# โจทย์ใหม่: มีปัญหาหนึ่งอย่าง']]; MON.cur = 0; screen(api);
}
function labA(api) {
  api.cardA('เช็กจาก tester', 'จำลอง ผลคำนวณจากสายจริง', `<div class="x31-quick">${Object.entries(CHECKS).map(([k, v]) => `<button data-r="${k}" ${LAB.used.includes(k) ? 'style="border-color:var(--g)"' : ''}>${E(v.c)}</button>`).join('')}<button data-r="led">ดูไฟ link ที่ช่อง MGMT และ BMC</button></div>
    <div class="x31-term" style="height:190px"><div class="x31-out" id="x31out">${LAB.tx.map(txLine).join('') || '<div class="x31-n"># กดคำสั่งเช็กด้านบน</div>'}</div></div><div style="height:14px"></div>`);
  termScroll();
  api.A.onclick = async e => {
    const b = e.target.closest('[data-r]'); if (!b || BUSY) return;
    const k = b.dataset.r; if (!LAB.used.includes(k)) LAB.used.push(k);
    if (k === 'led') {
      const m = LAB.f.k !== 'mgmt' && LAB.f.k !== 'swap' && LAB.f.k !== 'pwr' && LAB.s.mgmt, bm = LAB.s.bmc && LAB.s.pwr;
      LAB.tx.push(['n', `# ไฟ link ช่อง MGMT: ${m ? 'ติด' : 'ดับ'}   ช่อง BMC: ${bm ? 'ติด' : 'ดับ'}`]);
      leds(api, LAB.s); glow(api, ['pmgmt', 'pbmc']); ring(api, 'pmgmt'); labA(api); pulse(api, 2600);
      api.chip(...sxy('pmgmt'), `MGMT ${m ? 'ติด' : 'ดับ'} BMC ${bm ? 'ติด' : 'ดับ'}`); return;
    }
    LAB.tx.push(['p', k === 'con' ? 'console' : PS.t, CHECKS[k].c]); CHECKS[k].f(LAB.s).forEach(o => LAB.tx.push([o[0] === 'k' ? 'k' : o[0], o[1]])); labA(api);
    BUSY = true; pulse(api, 4000);
    try { await runCheck(api, k, LAB.s, true); } catch (x) {} finally { BUSY = false; }
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
let BUSY = false;
function labB(api) {
  api.cardB('ปัญหาอยู่ที่ไหน', `ถูก ${SCORE.ok} ผิด ${SCORE.bad}`, `<div class="x31-sw" style="padding-bottom:12px">${FAULTS.map((f, i) => `<button data-a="${i}" ${LAB.ans != null && FAULTS[LAB.ans] === f ? `style="border-color:${f === LAB.f ? 'var(--g)' : 'var(--r)'}"` : ''}>${E(f.t)}</button>`).join('')}</div>
    ${LAB.ans != null ? `<p class="x31-note">${LAB.rev ? '<b>เฉลย</b> ' + E(LAB.f.t) + ' เพราะ' : FAULTS[LAB.ans] === LAB.f ? '<b style="color:var(--g)">ถูกต้อง</b>' : `<b style="color:var(--r)">ยังไม่ใช่</b> ที่ถูกคือ ${E(LAB.f.t)}`} ${E(why(LAB.f.k))}</p><div class="defs" style="padding-top:0"><button data-new="1">โจทย์ใหม่</button></div>` : '<p class="x31-note">เช็กอย่างน้อยสองคำสั่งก่อนตอบ เพราะอาการเดียวอาจมาจากหลายสาเหตุ</p>'}`);
  api.B.onclick = e => {
    const n = e.target.closest('[data-new]'); if (n) { newLab(api); labA(api); labB(api); api.side(labSide()); return; }
    const b = e.target.closest('[data-a]'); if (!b || LAB.ans != null) return;
    LAB.ans = +b.dataset.a; FAULTS[LAB.ans] === LAB.f ? SCORE.ok++ : SCORE.bad++;
    ST = LAB.s; leds(api, ST); labB(api); api.side(labSide());
    const ck = {eno1: 'tester', mgmt: 'pmgmt', bmc: 'pbmc', usb: 'dongle', swap: 'pcon', fac: 'fac', pwr: 'sw'}[LAB.f.k];
    glow(api, [ck]); ring(api, ck); chipAt(api, ck, LAB.f.t, FAULTS[LAB.ans] === LAB.f ? '' : 'bad'); pulse(api, 3000);
  };
}
function why(k) {
  return {eno1: 'ip -br a ขึ้น eno1 DOWN และ ping ไม่ได้ทั้งสองเครื่อง', mgmt: 'eno1 ยัง UP แต่ ping 10.0.7.12 ไม่ตอบ ส่วน BMC กับ console ยังปกติ และไฟ link ที่ MGMT ดับ',
    bmc: 'ทุกอย่างปกติยกเว้น ping 10.0.7.13 และไฟ link ที่ช่อง BMC ดับ', usb: 'ls /dev/ttyUSB* ไม่เจออะไรเลย ส่วนเครือข่ายปกติ',
    swap: 'ping CPU ไม่ตอบ และ console ก็ว่างพร้อมกัน แต่ BMC ยังตอบ เพราะสายแลนไปเสียบอยู่ในช่อง CONSOLE', fac: 'ip -br a ขึ้น eno2 DOWN ทดสอบได้แต่ส่งผลเข้า MES ไม่ได้',
    pwr: 'ทั้ง CPU และ BMC ไม่ตอบ console ว่าง แต่ eno1 ยัง UP และ /dev/ttyUSB0 ยังอยู่'}[k];
}
function labSide() {
  return `<div class="blk stepc"><h3><i>?</i>หาว่าปัญหาอยู่ที่สายไหน</h3><p>เครื่องแอบทำให้เกิดปัญหาหนึ่งอย่างบนโต๊ะ ให้กดคำสั่งเช็กจาก tester ทีละคำสั่ง อ่านผล แล้วเลือกคำตอบในการ์ดขวา ถ้าติดให้กด <b>ดูเฉลย</b></p></div>
    <div class="blk"><div class="kv"><div>เช็กไปแล้ว</div><div>${LAB.used.length ? LAB.used.map(k => k === 'led' ? 'ไฟ link' : `<code>${E(CHECKS[k].c)}</code>`).join(' ') : 'ยังไม่ได้เช็ก'}</div><div>คะแนน</div><div>ถูก ${SCORE.ok} ผิด ${SCORE.bad}</div></div></div>
    <div class="blk"><p class="sample">ลำดับที่ดีคือ ip -br a ก่อน แล้ว ls /dev/ttyUSB* แล้วจึง ping ทีละ IP เพราะไล่จากสายที่ใกล้ tester ที่สุดออกไป</p></div>`;
}

/* ---------- steps ---------- */
const STEPS = [
  {t: 'Linux สามเครื่องบนโต๊ะเดียว',
    say: ['บนโต๊ะทดสอบ SW-800 มีคอมพิวเตอร์ที่รัน Linux อยู่สามเครื่อง แม้ว่าเราจะเห็นจอกับคีย์บอร์ดแค่ชุดเดียว',
      'เครื่องแรกคือ tester-07 ทางซ้ายของภาพ เป็นคอมสถานีที่ลง Ubuntu และเป็นเครื่องที่เรานั่งอยู่ งานทุกอย่างจึงเริ่มจากเครื่องนี้',
      'เครื่องที่สองคือ CPU ของ SW-800 ดูที่ชิปที่เขียนว่า CPU บนบอร์ดสีเขียว มันคือคอมเครื่องเล็กในตัวสวิตช์ ที่ลง SONiC หรือ DIAG OS ของผู้ผลิต',
      'ตอนที่ต้องลงซอฟต์แวร์ใหม่ CPU ตัวนี้จะบูตเข้าโปรแกรมที่ชื่อ ONIE ซึ่งเราจะเรียนแยกในบทลำดับเปิดเครื่อง',
      'เครื่องที่สามคือ BMC ชิปตัวเล็กที่อยู่บนบอร์ดเดียวกัน มันลง OpenBMC และดูแลไฟเลี้ยง พัดลม เซนเซอร์ และ log ของฮาร์ดแวร์',
      'สิ่งที่ต้องจำคือ BMC ทำงานทันทีที่เสียบไฟ แม้ว่า CPU จะยังปิดอยู่ก็ตาม ดูไฟที่ BMC กะพริบอยู่ทั้งที่ CPU ดับ',
      'บนจอของ tester เราเปิดไว้สามแท็บ แต่ละแท็บคุยกับคนละเครื่อง เราจึงต้องดูชื่อหลังเครื่องหมาย at ใน prompt ก่อนพิมพ์ทุกครั้ง',
      'เราไม่ได้นั่งหน้า SW-800 เลย เราเข้าถึงมันได้ทางสายเท่านั้น ขั้นต่อไปจึงจะดูสายทีละเส้น'],
    p: 'บนโต๊ะมี Linux สามเครื่อง คือ `tester-07` ที่เรานั่ง, CPU ของ SW-800 ที่ลง SONiC หรือ DIAG OS และ BMC ที่ลง OpenBMC **BMC ทำงานทันทีที่เสียบไฟ แม้ CPU ยังปิดอยู่** ส่วน SW-800 นั้นเราเข้าได้ทางสายเท่านั้น',
    photos: [{f: 'bmc_chip.jpg', t: 'ชิปสีดำที่เขียนว่า ASPEED คือ BMC มันเป็นคอมทั้งเครื่องอยู่ในชิปตัวเดียว ภาพนี้มาจากบอร์ดเซิร์ฟเวอร์ รุ่น AST2400'}],
    kv: [['tester-07', 'คอมสถานี ลง Ubuntu ทุกงานเริ่มที่เครื่องนี้'], ['CPU ของ SW-800', 'ลง SONiC หรือ DIAG OS ตอนลงซอฟต์แวร์ใหม่จะบูตเข้า ONIE'], ['BMC ของ SW-800', 'ลง OpenBMC ดูแลไฟเลี้ยง พัดลม เซนเซอร์ และ log ฮาร์ดแวร์'], ['prompt ตัวอย่าง', '`tdev@tester-07:~$` `admin@sw800:~$` `root@sw800-bmc:~#`']],
    mis: ['พิมพ์คำสั่งในแท็บที่คิดว่าเป็น SW-800 แต่ที่จริงเป็น tester ต้อง **ดูชื่อหลัง @ ก่อนพิมพ์** ทุกครั้ง', 'คิดว่าสั่งปิด CPU แล้วทั้งเครื่องหยุดหมด ที่จริง **BMC ยังทำงานอยู่ตราบที่ยังเสียบไฟ**'],
    q: {q: 'SW-800 ยังเสียบไฟอยู่ แต่ CPU ถูกสั่งปิดไปแล้ว เครื่องไหนบน SW-800 ยังตอบอยู่', o: ['ไม่มีเครื่องไหนตอบเลย', 'BMC ยังตอบ เพราะทำงานทันทีที่เสียบไฟ', 'CPU ยังตอบ เพราะ SONiC ไม่เคยปิด'], a: 1, w: 'BMC ได้ไฟทันทีที่เสียบปลั๊กและไม่ต้องรอ CPU เราจึงยังคุยกับ BMC ได้แม้ CPU ปิดอยู่'}},
  {t: 'สายแต่ละเส้น ไปเครื่องไหน',
    say: ['เครื่องทั้งสามคุยกันผ่านสายหลายเส้น และสายแต่ละเส้นพาเราไปคนละเครื่อง',
      'ดูที่สายสีเขียว นี่คือสาย mgmt มันออกจากการ์ดแลน eno1 ของ tester ไปที่สวิตช์แลนของโต๊ะ แล้วต่อเข้าช่อง MGMT ของ SW-800 ซึ่งพาไปถึง CPU',
      'เราใช้สายเส้นนี้ ssh เข้าเครื่อง คัดลอกไฟล์ด้วย scp และโหลด image ในตัวอย่างของบทนี้ CPU ได้ IP 10.0.7.12',
      'สายสีม่วงคือสาย BMC LAN มันออกจากสวิตช์แลนของโต๊ะไปที่ช่อง BMC ใช้สั่งเปิดปิดไฟเลี้ยง อ่านเซนเซอร์ และอ่าน log ของ BMC ซึ่งในตัวอย่างได้ IP 10.0.7.13',
      'สายสีฟ้าเส้นแบนคือสาย console มันออกจากช่อง USB ของ tester ผ่านตัวแปลง USB-serial แล้วเสียบเข้าช่อง CONSOLE ใช้ดู boot log เข้า GRUB หรือ ONIE และกู้เครื่อง',
      'สายสีเหลืองที่พอร์ตหน้าใช้ต่อ loopback หรือเครื่องยิง traffic เพื่อทดสอบลิงก์ ส่วนสายสีเทาออกจาก eno2 ไปแลนโรงงาน เพื่อส่งผลเข้า MES และดึงสคริปต์',
      'ระวังช่อง MGMT กับช่อง CONSOLE ให้ดี เพราะเป็นหัว RJ45 หน้าตาเหมือนกัน ถ้าเสียบสายแลนเข้าช่อง CONSOLE จอจะว่างและไม่มีอะไรขึ้นเลย',
      'จำไว้ว่าถ้าดึงสายผิดเส้น ก็เท่ากับเราคุยผิดเครื่อง'],
    p: 'สายมีห้ากลุ่ม คือ mgmt ไปหา CPU, BMC LAN ไปหา BMC, console ไปช่อง CONSOLE, พอร์ตหน้าไป loopback และ eno2 ไปแลนโรงงาน **ช่อง MGMT กับ CONSOLE เป็นหัว RJ45 หน้าตาเหมือนกัน** จึงต้องอ่านป้ายบนตัวเครื่องก่อนเสียบ',
    photos: [{f: 'console_cable.jpg', t: 'สาย console ตัวจริงเป็นสายแบนสีฟ้า หัว RJ45 ทางขวาเสียบช่อง CONSOLE ของสวิตช์ ส่วนหัว DB9 ทางซ้ายต่อเข้าตัวแปลง USB-serial'}, {f: 'switch_in_rack_fibre.jpg', t: 'ช่อง RJ45 สองช่องที่ปลายขวาสุดของสวิตช์ตัวนี้คือช่องจัดการเครื่องกับช่อง console หน้าตาเหมือนช่องอื่น จึงต้องอ่านป้ายก่อนเสียบ'}],
    kv: [['mgmt', 'eno1 → สวิตช์แลนของโต๊ะ → MGMT ใช้ ssh, scp, โหลด image'], ['console', 'USB → USB-serial → CONSOLE เปิดที่ `/dev/ttyUSB0` 115200 8N1'], ['BMC LAN', 'สวิตช์แลนของโต๊ะ → พอร์ต BMC ใช้เปิดปิดไฟ เซนเซอร์ SEL SOL'], ['eno2', 'ไปแลนโรงงาน ใช้ส่งผลเข้า MES และดึงสคริปต์']],
    mis: ['เสียบสายแลนเข้าช่อง CONSOLE แทนช่อง MGMT ทำให้จอ console **ว่าง ไม่มีอะไรขึ้นเลย**', 'โต๊ะที่อยู่ติดกันมักใช้ **IP ชุดเดียวกัน** สายที่ลากข้ามโต๊ะจึงทำให้เราคุยกับสวิตช์ของโต๊ะข้าง ๆ เราจึงห้ามดึงหรือย้ายสายของโต๊ะอื่น'],
    q: {q: 'สาย mgmt หลุด แต่สาย console ยังเสียบอยู่ จะเห็นอาการอะไร', o: ['ssh ค้างและ ping ไม่ตอบ แต่ console ยังพิมพ์ได้', 'console ว่าง แต่ ssh ยังเข้าได้', 'ทุกทางใช้ไม่ได้หมด'], a: 0, w: 'สองสายนี้เป็นคนละทาง สาย mgmt หลุดทำให้ ssh และ ping ใช้ไม่ได้ แต่ console ยังพิมพ์ได้ตามปกติ'}},
  {t: 'เช็กทางออกจาก tester',
    say: ['ก่อนเริ่มงานทุกครั้ง ให้เช็กจาก tester ก่อนว่าทางที่ออกไปหาแต่ละเครื่องยังครบอยู่',
      'คำสั่งแรกคือ ip -br a ซึ่งแสดงการ์ดแลนทุกใบแบบสั้น ๆ บรรทัดละหนึ่งการ์ด',
      'ดูบรรทัด eno1 บนจอ มันต้องขึ้นคำว่า UP และมี IP 10.0.7.7 เพราะนี่คือการ์ดที่ไปสวิตช์แลนของโต๊ะ',
      'บรรทัด eno2 ก็ต้องขึ้น UP เช่นกัน เพราะเป็นการ์ดที่ไปแลนโรงงาน',
      'ทีนี้ดูสายสีเขียวที่จางลง ถ้าสายเส้นนี้หลุด eno1 จะขึ้นว่า DOWN และเราควรไปดูสายจาก tester ไปสวิตช์แลนของโต๊ะเป็นอย่างแรก',
      'คำสั่งที่สองคือ ls /dev/ttyUSB ตามด้วยเครื่องหมายดอกจัน ถ้าเห็นชื่อ /dev/ttyUSB0 แปลว่าสาย console เสียบอยู่ที่ tester แล้ว',
      'สองคำสั่งนี้บอกได้แค่สายฝั่ง tester ส่วนปลายอีกด้านของสายต้องเช็กด้วย ping ซึ่งเป็นขั้นถัดไป'],
    p: '`ip -br a` แสดงการ์ดแลนบรรทัดละใบ **eno1 ไปโต๊ะ และ eno2 ไปโรงงาน ต้องขึ้น UP** ถ้า eno1 ขึ้น DOWN ให้ดูสายจาก tester ไปสวิตช์แลนของโต๊ะก่อน ส่วน `ls /dev/ttyUSB*` ถ้าเห็นชื่อ แปลว่าสาย console เสียบอยู่',
    photos: [{f: 'patch_cable_rj45.jpg', t: 'หัว RJ45 ของสายแลน ดูหน้าสัมผัสสีทองแปดเส้นกับขาล็อกใสด้านล่าง ถ้า eno1 ขึ้น DOWN ให้กดหัวแบบนี้ให้แน่นทั้งสองปลายก่อน'}],
    kv: [['ip -br a', 'การ์ดแลนบรรทัดละใบ ดูคอลัมน์ UP หรือ DOWN'], ['eno1', 'ไปสวิตช์แลนของโต๊ะ ตัวอย่าง IP 10.0.7.7/24'], ['eno2', 'ไปแลนโรงงาน'], ['ls /dev/ttyUSB*', 'เห็นชื่อแปลว่าสาย console เสียบอยู่']],
    mis: ['เห็น eno1 ขึ้น UP แล้วสรุปว่าสายถึง SW-800 แล้ว ที่จริง eno1 เห็นแค่สายเส้นแรกที่ไปถึงสวิตช์แลนของโต๊ะ **ต้อง ping ต่อ**'],
    q: {q: 'ip -br a ขึ้น eno1 DOWN ควรไปดูสายเส้นไหนก่อน', o: ['สายจาก tester ไปสวิตช์แลนของโต๊ะ', 'สาย console', 'สายที่พอร์ตหน้า'], a: 0, w: 'eno1 คือการ์ดของ tester ที่ต่อไปสวิตช์แลนของโต๊ะ ถ้ามัน DOWN สายเส้นนี้จึงเป็นจุดแรกที่ควรดู'}},
  {t: 'ping ทีละเส้น และ BMC ไม่ตอบ',
    say: ['เมื่อการ์ดแลนขึ้นครบแล้ว ขั้นต่อไปคือ ping ไปหาแต่ละเครื่องทีละ IP',
      'ping -c 2 คือการส่งสองครั้งแล้วหยุดเอง ให้ดูบรรทัดท้ายว่าขึ้น 2 received และศูนย์เปอร์เซ็นต์ packet loss ซึ่งแปลว่าสายและ IP เส้นนั้นใช้ได้',
      'ดูตอนนี้ ping ไปที่ CPU คือ 10.0.7.12 ตอบกลับครบ แต่ ping ไปที่ BMC คือ 10.0.7.13 กลับขึ้นว่า Destination Host Unreachable และเสียหมดร้อยเปอร์เซ็นต์',
      'ข้อความ Unreachable นี้มาจากตัว tester เอง เพราะมันหาเครื่องปลายทางไม่เจอ',
      'CPU กับ BMC ใช้คนละสายและคนละ IP ดังนั้นการที่ ping CPU ผ่าน ไม่ได้แปลว่า BMC ผ่านด้วย',
      'ถ้า BMC ไม่ตอบ ให้ไล่ตามลำดับ เริ่มจากดูไฟ link ที่พอร์ต BMC แล้วดูว่าเสียบไฟ PSU แล้วหรือยัง จากนั้นรอให้ BMC บูตสักพัก',
      'ถ้ายังไม่ตอบ ให้เทียบ IP กับป้ายบนโต๊ะ เพราะบางโต๊ะให้ BMC รับ IP จาก DHCP เลข IP จึงเปลี่ยนได้',
      'ขั้นสุดท้ายคือถามพี่ที่หน้างาน และอย่าไปแก้ IP ของ tester เอง'],
    p: '`ping -c 2` ส่งสองครั้งแล้วหยุด ดูบรรทัดท้ายว่า **2 received, 0% packet loss** ต้อง ping CPU และ BMC แยกกัน เพราะเป็นคนละสายคนละ IP ถ้า BMC ไม่ตอบ ให้ไล่ไฟ link, ไฟ PSU, รอบูต, เทียบ IP กับป้าย แล้วจึงถามพี่',
    photos: [{f: 'switch_leds_lit.jpg', t: 'ไฟดวงเล็กเหนือหมายเลขพอร์ตบอกว่าพอร์ตไหนมีลิงก์ ดวงที่ติดคือมีสายและอีกฝั่งตอบ ดวงที่ดับคือไม่มีลิงก์ ไฟที่ช่อง BMC ก็อ่านแบบเดียวกัน'}],
    kv: [['ping -c 2', 'ส่งสองครั้งแล้วหยุดเอง'], ['ผ่าน', '`2 received, 0% packet loss`'], ['ไม่ผ่าน', '`Destination Host Unreachable` มาจาก tester เอง'], ['BMC บูตนานแค่ไหน', 'แล้วแต่รุ่น']],
    mis: ['ping SW-800 ผ่าน แล้วคิดว่า BMC ผ่านด้วย ทั้งที่เป็น **คนละสาย คนละ IP** ต้อง ping 10.0.7.13 แยก', 'BMC ไม่ตอบแล้วไปเปลี่ยน IP ของ tester เอง ที่ถูกคือ **ถามพี่** ก่อน'],
    q: {q: 'ping 10.0.7.12 ผ่าน แต่ 10.0.7.13 ขึ้น 100% packet loss ควรทำอะไรก่อน', o: ['เปลี่ยน IP ของ tester', 'ดูไฟ link ที่พอร์ต BMC', 'สั่งรีบูต CPU'], a: 1, w: 'CPU ตอบแล้ว ปัญหาจึงอยู่ที่ทางไป BMC ขั้นแรกของลำดับคือดูไฟ link ที่พอร์ต BMC ว่าสายมีลิงก์หรือไม่'}}
];
const CUES = [
  [a => { glow(a, ['tester', 'mon', 'sw']); setFocus(a, ['mon']); LIVE = []; }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'tester-07 = Ubuntu เรานั่งที่นี่'); MON.cur = 0; screen(a); },
    a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'CPU x86: SONiC หรือ DIAG OS'); MON.cur = 1; screen(a); }, a => { glow(a, ['cpu']); chipAt(a, 'cpu', 'ลงซอฟต์แวร์ใหม่ = บูตเข้า ONIE'); },
    a => { glow(a, ['bmc']); ring(a, 'bmc'); chipAt(a, 'bmc', 'BMC: OpenBMC ไฟ พัดลม เซนเซอร์ log'); MON.cur = 2; screen(a); },
    a => { ST.cpu = false; leds(a, ST); glow(a, ['bmc']); setFocus(a, ['bmc']); chipAt(a, 'bmc', 'เสียบไฟ = BMC ทำงาน แม้ CPU ปิด'); },
    a => { ST.cpu = true; leds(a, ST); glow(a, ['mon']); ring(a, 'mon'); setFocus(a, ['mon']); chipAt(a, 'mon', 'จอเดียว สามแท็บ สามเครื่อง'); },
    a => { glow(a, []); ring(a, null); setFocus(a, []); LIVE = ['mgmt', 'bmc', 'con']; chipAt(a, 'sw', 'เข้า SW-800 ได้ทางสายเท่านั้น', 'may'); }],
  [a => { LIVE = ['mgmt', 'bmc', 'con', 'front', 'fac']; cabs(a, []); glow(a, []); chipAt(a, 'lan', 'สายแต่ละเส้นพาไปคนละเครื่อง'); },
    a => { LIVE = ['mgmt']; cabs(a, ['mgmt']); glow(a, ['pmgmt', 'cpu']); ring(a, 'pmgmt'); }, a => { LIVE = ['mgmt']; glow(a, ['cpu']); chipAt(a, 'cpu', 'mgmt: ssh, scp, image ไป 10.0.7.12'); },
    a => { LIVE = ['bmc']; cabs(a, ['bmc']); glow(a, ['pbmc', 'bmc']); ring(a, 'pbmc'); }, a => { LIVE = ['con']; cabs(a, ['con']); glow(a, ['dongle', 'pcon']); ring(a, 'dongle'); },
    a => { LIVE = ['front', 'fac']; cabs(a, ['front', 'fac']); glow(a, ['gen', 'fac']); ring(a, 'gen'); },
    a => { LIVE = []; cabs(a, []); glow(a, ['pmgmt', 'pcon']); ring(a, 'pcon'); setFocus(a, ['pmgmt', 'pcon']); chipAt(a, 'pcon', 'MGMT กับ CONSOLE หน้าตาเหมือนกัน อ่านป้าย', 'may'); },
    a => { setFocus(a, []); LIVE = ['mgmt', 'bmc', 'con', 'front', 'fac']; glow(a, []); ring(a, null); chipAt(a, 'lan', 'ดึงผิดเส้น = คุยผิดเครื่อง', 'bad'); }],
  [a => { glow(a, ['tester']); ring(a, 'tester'); LIVE = []; }, a => { glow(a, ['mon']); ring(a, 'mon'); }, a => { LIVE = ['mgmt']; cabs(a, ['mgmt']); chipAt(a, 'tester', 'eno1 UP 10.0.7.7/24'); },
    a => { LIVE = ['fac']; cabs(a, ['fac']); glow(a, ['fac']); chipAt(a, 'fac', 'eno2 UP = ทางไปแลนโรงงาน'); },
    a => { LIVE = []; ST.eno1 = false; leds(a, ST); glow(a, ['tester', 'lan']); chipAt(a, 'lan', 'eno1 DOWN: ดูสาย tester ไปสวิตช์โต๊ะก่อน', 'bad'); },
    a => { ST.eno1 = true; leds(a, ST); LIVE = ['con']; cabs(a, ['con']); glow(a, ['dongle']); ring(a, 'dongle'); chipAt(a, 'dongle', '/dev/ttyUSB0 = สาย console เสียบอยู่'); },
    a => { LIVE = ['mgmt', 'bmc']; cabs(a, ['mgmt', 'bmc']); glow(a, ['sw']); ring(a, null); chipAt(a, 'sw', 'ปลายอีกด้าน: ping ในขั้นถัดไป', 'may'); }],
  [a => { LIVE = ['mgmt', 'bmc']; glow(a, ['tester']); }, a => { glow(a, ['mon']); ring(a, 'mon'); }, a => { glow(a, ['cpu', 'bmc']); ring(a, 'bmc'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'Unreachable มาจาก tester เอง', 'bad'); },
    a => { cabs(a, ['mgmt', 'bmc']); glow(a, ['pmgmt', 'pbmc']); chipAt(a, 'pbmc', 'คนละสาย คนละ IP ต้อง ping แยก', 'may'); },
    a => { glow(a, ['pbmc']); ring(a, 'pbmc'); setFocus(a, ['pbmc']); chipAt(a, 'pbmc', '1 ไฟ link  2 ไฟ PSU  3 รอบูต'); },
    a => { setFocus(a, []); glow(a, ['bmc']); ring(a, 'bmc'); chipAt(a, 'bmc', '4 เทียบ IP กับป้าย (DHCP เปลี่ยนได้)'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', '5 ถามพี่ อย่าแก้ IP ของ tester เอง', 'may'); }],
  [a => { LIVE = ['mgmt', 'bmc', 'con', 'fac']; chipAt(a, 'lan', 'มีปัญหาหนึ่งอย่างบนโต๊ะ'); }, a => { glow(a, ['tester']); ring(a, 'tester'); }, a => { glow(a, ['sw']); ring(a, 'sw'); }, a => { glow(a, []); ring(a, null); }]
];
async function script(api, k) {
  if (k === 0) {
    for (let i = 0; i < 8; i++) {
      await waitSay(api, i);
      if (i === 1) await typeMon(api, PS.t, 'hostname'), monLine(api, '', 'tester-07');
      if (i === 2) { await trip(api, 0, 'ssh', 'mgmt', {ms: 1600}); monLine(api, 'p', PS.c); }
      if (i === 4) { await trip(api, 0, 'ssh', 'bmc', {ms: 1600}); monLine(api, 'p', PS.b); }
      if (i === 6) for (let t = 0; t < 3; t++) { MON.cur = t; screen(api); await api.sleep(900); }
      if (i === 7) await Promise.all([trip(api, 0, 'ssh', 'mgmt', {ms: 1500}), trip(api, 1, 'ipmi', 'bmc', {ms: 1700}), trip(api, 2, 'console', 'con', {ms: 1900})]);
    }
  } else if (k === 1) {
    const tr = {1: ['mgmt', 'ssh'], 3: ['bmc', 'power'], 4: ['con', 'boot log'], 5: ['front', 'traffic']};
    for (let i = 0; i < 8; i++) {
      await waitSay(api, i);
      if (tr[i]) { await trip(api, 0, tr[i][1], tr[i][0], {ms: 1700}); if (i === 4) await trip(api, 0, 'login:', 'con', {back: true, cls: 'ok', ms: 1400}); if (i === 5) await trip(api, 1, 'ผล → MES', 'fac', {ms: 1200}); }
      if (i === 2) { await trip(api, 0, 'scp image', 'mgmt', {ms: 1700}); }
      if (i === 6) { await trip(api, 0, 'สายแลน', 'con', {ms: 1500, bounce: 'จอว่าง'}); }
    }
  } else if (k === 2) {
    MON.cur = 0; MON.lines = [];
    await waitSay(api, 1); for (const o of await runCheck(api, 'ip', ST)) {} await api.sleep(400);
    await waitSay(api, 4); MON.lines = []; screen(api); await runCheck(api, 'ip', ST);
    await waitSay(api, 5); MON.lines = []; screen(api); await runCheck(api, 'ls', ST);
    await waitSay(api, 6); await trip(api, 0, 'ping ?', 'mgmt', {ms: 1500});
  } else if (k === 3) {
    MON.cur = 0; MON.lines = [];
    const s = Object.assign(FULL(), {boot: false});
    await waitSay(api, 1); await runCheck(api, 'p12', ST);
    await waitSay(api, 2); MON.lines = []; screen(api); await runCheck(api, 'p12', s); await runCheck(api, 'p13', s);
    await waitSay(api, 5); ST = Object.assign(FULL(), {bmc: false}); leds(api, ST); await api.sleep(1200); ST = FULL(); leds(api, ST);
    await waitSay(api, 6); BSIT = 'dhcp'; card3(api);
  }
  await waitSay(api, 99);
}
const STEPCARD = [api => { card0(api); aliveCard(api); }, api => { card1(api); cabTable(api); }, api => { OUT = []; card2(api); api.cardB('ทางออกจาก tester', 'อ่านจากผลคำสั่ง', `<div style="padding:12px 16px"><ul class="x31-mis">${[['eno1 UP', 'สายไปสวิตช์แลนของโต๊ะมีลิงก์'], ['eno2 UP', 'สายไปแลนโรงงานมีลิงก์'], ['เห็น /dev/ttyUSB0', 'สาย console เสียบที่ tester แล้ว'], ['ปลายอีกด้าน', 'ยังไม่รู้ ต้อง ping ต่อ']].map(([a, b], i) => `<li><i>${i + 1}</i><span><code>${E(a)}</code><small>${E(b)}</small></span></li>`).join('')}</ul></div>`); }, api => { OUT = []; BSIT = 'ok'; card3(api); }];

TDX.add({
  id: 'b3-1',
  title: 'เครื่อง 3 เครื่องบนโต๊ะ และสายแต่ละเส้น',
  sub: 'คอมสถานี CPU ของสวิตช์ และ BMC ใช้จอกับคีย์บอร์ดชุดเดียวกัน แต่ต่อกันด้วยสายคนละเส้น ถ้ารู้ว่าสายไหนไปเครื่องไหน เราจะ **ไม่คุยผิดเครื่อง และหาสายที่หลุดได้เร็ว**',
  cap: 'โต๊ะทดสอบ SW-800 จำลอง ชื่อเครื่อง IP และซีเรียลเป็นตัวอย่างจากหนังสือ',
  alt: 'โต๊ะทดสอบ: tester-07 กับจอ สวิตช์แลนของโต๊ะ ตัวแปลง USB-serial และสวิตช์ SW-800 ที่เปิดฝาให้เห็น CPU และ BMC พร้อมสายห้ากลุ่ม',
  view: [1040, 610],
  css: CORE_CSS + `
#scene .x31-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1}
#scene .x31-face{fill:#2a2e34;stroke:#15181b;stroke-width:1}
#scene .x31-key{fill:#3d434b;stroke:#1c1f23;stroke-width:.5}
`,
  steps: STEPS,
  draw(api) { return bench(api); },
  init(api) { API = api; MON = {tabs: ['tester-07', 'sw800', 'sw800-bmc'], cur: 0, lines: []}; },
  before(api, k) {
    API = api; NOW = -1; setFocus(api, []); LIVE = []; BLINK = ['bmc']; ST = FULL(); OUT = []; PICK = 'tester'; CABK = 'mgmt';
    api.B.onclick = null; hideTokens(api); glow(api, []); cabs(api, []); ring(api, null); leds(api, ST);
    MON.cur = 0; MON.lines = k === 0 ? [['p', PS.t + ' ']] : [['p', PS.t + ' ']]; screen(api);
  },
  step(api, k) { STEPCARD[k](api); },
  async play(api, k) { await playWith(api, () => script(api, k)); hideTokens(api); api.chip(null); glow(api, []); },
  cue(api, k, i) { if (k !== 'lab') NOW = i; try { CUES[k === 'lab' ? 4 : k]?.[i]?.(api); } catch (e) { console.error(e); } if (k === 'lab') pulse(api, 5000); },
  lab: {
    name: 'หาสายที่มีปัญหา', run: 'ดูเฉลย',
    photos: [{f: 'console_cable.jpg', t: 'ถ้าคำตอบคือสาย console ให้ดูทั้งหัว RJ45 ที่ช่อง CONSOLE และตัวแปลงที่ต่อเข้า USB ของ tester'}],
    say: ['ในโหมดนี้ เครื่องจะแอบทำให้เกิดปัญหาหนึ่งอย่างบนโต๊ะ เช่นสายหลุด สายเสียบสลับช่อง หรือยังไม่ได้เสียบไฟ',
      'ให้กดคำสั่งเช็กในการ์ดซ้ายทีละคำสั่ง เหมือนที่เราพิมพ์บน tester จริง แล้วอ่านผลที่ขึ้นมา',
      'ดูภาพไปด้วย ป้ายที่วิ่งไปแล้วกลายเป็นสีแดงเด้งกลับ บอกว่าทางนั้นไม่มีใครตอบ',
      'เมื่อคิดว่ารู้แล้ว ให้เลือกคำตอบในการ์ดขวา ถ้าติดให้กดดูเฉลย เครื่องจะเช็กให้ดูครบทุกคำสั่ง'],
    enter(api) { API = api; hideTokens(api); api.chip(null); setFocus(api, []); LIVE = []; newLab(api); labA(api); labB(api); api.side(labSide()); pulse(api, 3000); },
    async go(api) {
      LAB.tx = []; LAB.used = []; labA(api);
      for (const k of ['ip', 'ls', 'p12', 'p13', 'con']) { LAB.used.push(k); LAB.tx.push(['p', k === 'con' ? 'console' : PS.t, CHECKS[k].c]); CHECKS[k].f(LAB.s).forEach(o => LAB.tx.push([o[0] === 'k' ? 'k' : o[0], o[1]])); labA(api); pulse(api, 3500); await runCheck(api, k, LAB.s, true); }
      if (LAB.ans == null) { LAB.ans = FAULTS.indexOf(LAB.f); LAB.rev = true; ST = LAB.s; leds(api, ST); labB(api); }
      const ck = {eno1: 'tester', mgmt: 'pmgmt', bmc: 'pbmc', usb: 'dongle', swap: 'pcon', fac: 'fac', pwr: 'sw'}[LAB.f.k];
      glow(api, [ck]); ring(api, ck); chipAt(api, ck, LAB.f.t, 'may'); api.side(labSide()); await api.tween(3000, e => fxFrame(api, e * 3));
    }
  }
});
}
