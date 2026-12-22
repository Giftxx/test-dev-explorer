/* สรุป Linux หน้างาน · หน้า 2 อ่าน prompt รู้ว่าอยู่เครื่องไหน
   Facts: TestBench/handbook/summary4/p02_where.py (deeper: handbook-linux/src/L1.py 1.3-1.6)
   Real computation: prompt parsing (user, host, $ or #), ssh layer stack with tty and SSH_CONNECTION, uname field split, serial guard and uptime versus soak time. */
{
/* ===== bench core (same code in b3-1..b3-4, class prefix differs) =====
   The SW-800 test bench: tester-07 (Ubuntu) with its monitor, the bench LAN switch, the factory LAN,
   a USB-serial dongle and the SW-800 with its lid off (CPU and BMC on the board), plus the five cable groups.
   Names, IPs and serials are the book's samples (fictional). */
const E = TDX.api.esc;
let I, API;
const CORE_CSS = `
#scene .x32-cab{fill:none;stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round;opacity:.9;transition:opacity .25s}
#scene .x32-cab.mgmt{stroke:#2c9a4f}#scene .x32-cab.bmc{stroke:#8a4fc6}#scene .x32-cab.con{stroke:#6fc0dd;stroke-width:4.4}
#scene .x32-cab.front{stroke:#e2bd1c}#scene .x32-cab.fac{stroke:#8c939c}
#scene .x32-cab.off{opacity:.14;stroke-dasharray:3 6}
#scene .x32-cab.hot{stroke-width:5.4;opacity:1}
#scene .x32-flow{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:4 12;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x32-o.on .ft,#scene .x32-o.on .fl,#scene .x32-o.on .fr,#scene .x32-o.on polygon{stroke:var(--y)!important;stroke-width:2.4!important}
#scene .x32-scr{fill:#161b22;stroke:#000;stroke-width:1}
#scene .x32-mt text{font:500 8.6px var(--mono);fill:#d8dde2}
#scene .x32-mt .p{fill:#9fe3b5}#scene .x32-mt .e{fill:#ff9b9b}#scene .x32-mt .n{fill:#ffd27a}#scene .x32-mt .k{fill:#ffd27a}
#scene .x32-mt .tab{fill:#7f8a99}#scene .x32-mt .tab.on{fill:#fff;font-weight:700}
#scene .x32-mt rect.tb{fill:#2a313b}#scene .x32-mt rect.tb.on{fill:#3d4756}
#scene .x32-led{fill:#2fd06a}#scene .x32-led.off{fill:#3a3f46}#scene .x32-led.amb{fill:#f0ac18}#scene .x32-led.red{fill:#e04646}
#scene .x32-hole{fill:#0d0f12;stroke:#000;stroke-width:.5}
#scene .x32-cage{fill:#b9bec6;stroke:#6c727b;stroke-width:.6}
#scene .x32-lab{font:700 7.5px var(--mono);fill:#e8ecef}
#scene text.nm,#scene text.sb,#scene text.x32-tl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x32-tl{font:600 11px var(--mono)}
#scene .x32-pk rect{fill:var(--y);stroke:#8a6200}#scene .x32-pk text{font:600 11px var(--mono);fill:#3a2900}
#scene .x32-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x32-pk.bad text{fill:#fff}
#scene .x32-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x32-pk.ok text{fill:#fff}
#scene .x32-pk.key rect{fill:#e9f6ee;stroke:#1d9a57}#scene .x32-pk.key text{fill:#11603a}
#scene .x32-pk.sec rect{fill:#fde6e6;stroke:#d23a3a}#scene .x32-pk.sec text{fill:#a11d1d}
#scene .x32-pk{transition:opacity .2s}
#scene .x32-ring{fill:none;stroke:var(--y);stroke-width:2.4;pointer-events:none}
#scene .x32-fp .fr{fill:#12171d;stroke:#2a2e34;stroke-width:2}#scene .x32-fp .bar{fill:#2a2e34}
#scene .x32-fp .dot{fill:#5b636e}#scene .x32-fp .d0{fill:#e0665c}#scene .x32-fp .d1{fill:#e7b84a}#scene .x32-fp .d2{fill:#5fbf6a}
#scene .x32-fp .ttl{font:600 13px var(--sans);fill:#e8ecef}
#scene .x32-fp .tabs{fill:#1b2128}#scene .x32-fp rect.tb{fill:#232a33}#scene .x32-fp rect.tb.on{fill:#3d4756}
#scene .x32-fp text.tab{font:500 12.5px var(--mono);fill:#8b96a5}#scene .x32-fp text.tab.on{fill:#fff;font-weight:700}
#scene #x32fpl text{font:500 15px var(--mono);fill:#d8dde2;white-space:pre}
#scene #x32fpl .p{fill:#9fe3b5}#scene #x32fpl .c{fill:#fff}#scene #x32fpl .e{fill:#ff9b9b}#scene #x32fpl .n{fill:#ffd27a;font-family:var(--sans)}#scene #x32fpl .k{fill:#ffd27a}
#scene .x32-fp .hl{fill:none;stroke:var(--y);stroke-width:2.5;opacity:0;transition:opacity .35s;pointer-events:none}
#scene .x32-lead{fill:none;stroke:#8b96a5;stroke-width:1.2;stroke-dasharray:3 4}
#scene .x32-fan{stroke:#9aa1ab;stroke-width:1.4;fill:none}
.x32-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x32-tabs{display:flex;border-bottom:1px solid #39424e}
.x32-tabs button{border:0;background:none;color:#8b96a5;font:500 12.5px var(--mono);padding:6px 10px;min-height:34px}
.x32-tabs button.on{background:#2d3643;color:#fff}
.x32-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x32-p{color:#9fe3b5}.x32-c{color:#fff}.x32-e{color:#ff9b9b}.x32-n{color:#ffd27a;font-family:var(--sans)}.x32-k{color:#ffd27a}
.x32-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x32-in span{color:#9fe3b5;white-space:nowrap;max-width:55%;overflow:hidden;text-overflow:ellipsis}
.x32-in input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x32-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x32-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x32-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x32-code{margin:10px 16px 0;padding:8px 10px;background:#1f2630;color:#d8dde2;font:500 13px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all}
.x32-code .p{color:#9fe3b5}.x32-code .e{color:#ff9b9b}.x32-code .k{color:#ffd27a}.x32-code .n{color:#9aa4b2}
.x32-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 0;font-size:14px}
.x32-row select,.x32-row input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x32-mis{list-style:none;margin:0;padding:0}
.x32-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x32-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x32-mis li.ok i{background:var(--g);color:#fff}.x32-mis li.bad i{background:var(--r);color:#fff}
.x32-mis small{display:block;color:var(--ink2);font-size:13px}
.x32-sw{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 0}
.x32-sw button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:40px;font:500 13.5px var(--sans);display:flex;align-items:center;gap:7px}
.x32-sw button i{width:12px;height:12px;border-radius:50%;flex:none}
.x32-sw button[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 -3px 0 var(--blue)}
.x32-sw button.cut{text-decoration:line-through;color:var(--r);border-color:var(--r);background:var(--rsoft)}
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
    s += `<polyline class="x32-cab ${c}" data-c="${c}" data-s="${k}" points="${pts(CAB[k])}"/><polyline class="x32-flow" data-c="${c}" points="${pts(CAB[k])}"/>`;
  }
  // factory LAN wall box
  s += `<g class="x32-o" data-k="fac">${cbox(-4.6, 16.6, 0, 2.4, 1.6, 2.4, '#5d636c')}`;
  for (let i = 0; i < 4; i++) s += fy(18.2, -4.4 + i * .55, -4.0 + i * .55, 1.5, 1.85, 'x32-hole');
  s += `</g>` + text(-1.4, 17.6, 0, 'แลนโรงงาน (MES)', 'sb', 24);
  // tester-07: tower, monitor, keyboard
  s += `<g class="x32-o" data-k="tester">${cbox(-8.4, 9.4, 0, 1.9, 3.2, 3.9, '#3a3f46')}`;
  s += fx(-6.5, 9.9, 10.5, 1.0, 1.35, 'x32-hole') + fx(-6.5, 10.75, 11.25, .75, 1.0, 'x32-hole') + fx(-6.5, 11.4, 11.9, .45, .7, 'x32-hole');
  s += `<polygon class="x32-led" id="x32pcled" points="${pts([[-6.49, 12.2, 3.3], [-6.49, 12.4, 3.3], [-6.49, 12.4, 3.45], [-6.49, 12.2, 3.45]])}"/></g>`;
  s += text(-6.5, 10.2, 1.2, 'eno1', 'x32-tl', -2) + text(-6.5, 11.6, .6, 'eno2', 'x32-tl', 14) + text(-6.5, 11.0, .9, 'USB', 'x32-tl', 4);
  s += `<g class="x32-o" data-k="mon">${cbox(-3.2, 6.0, 0, 2.2, 1.3, .15, '#2b2f35') + cbox(-2.45, 6.7, .15, .7, .5, 1.3, '#2b2f35')}`;
  s += cbox(-5.8, 7.5, 1.3, 8.4, .35, 5.2, '#202328') + fy(7.85, -5.6, 2.4, 1.5, 6.3, 'x32-scr') + '</g>';
  const [mx, my] = P(-5.45, 7.85, 6.05);
  s += `<g id="x32mon" class="x32-mt" transform="translate(${f(mx)},${f(my)}) skewY(30) scale(${(KS / 25).toFixed(3)})"></g>`;
  s += cbox(-4.4, 9.3, 0, 5.4, 1.5, .22, '#2b2f35');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.23, -4.2 + k * .51, -3.85 + k * .51, 9.45 + r * .42, 9.75 + r * .42, 'x32-key');
  s += text(-7.4, 9.4, 3.9, 'tester-07', 'nm', -16) + text(-7.4, 9.4, 3.9, 'คอมสถานี Ubuntu', 'sb', 0);
  // USB-serial dongle (black body, USB-A one side, RJ45 lead the other)
  s += `<g class="x32-o" data-k="dongle">${cbox(-1.2, 13.25, 0, 1.6, .7, .45, '#1c1c1e') + cbox(-1.5, 13.4, .08, .3, .4, .28, '#c9ced6')}</g>`;
  s += text(-.4, 13.6, .45, 'USB-serial', 'x32-tl', 22);
  // bench LAN switch
  s += `<g class="x32-o" data-k="lan">${cbox(0, .4, 0, 5.2, 2.8, .9, '#41464e')}`;
  for (let i = 0; i < 6; i++) {
    const x = .3 + i * .8;
    s += fy(3.2, x, x + .55, .2, .62, 'x32-hole') + `<polygon class="x32-led ${i < 4 ? '' : 'off'}" data-led="lan${i}" points="${pts([[x + .05, 3.2, .7], [x + .2, 3.2, .7], [x + .2, 3.2, .8], [x + .05, 3.2, .8]])}"/>`;
  }
  s += '</g>' + text(2.6, .6, .9, 'สวิตช์แลนของโต๊ะ', 'nm', -14) + text(2.6, .6, .9, '10.0.7.0/24 (ตัวอย่าง)', 'sb', 2);
  // SW-800 with the lid off: chassis walls, green board, CPU module, BMC, switch ASIC with heatsink, fans at the back
  s += `<g class="x32-o" data-k="sw">${cbox(7.6, 4.6, 0, 14.4, 5.4, .35, '#3a3f46')}`;
  s += top(.36, 7.8, 21.8, 4.8, 9.8, 'x32-pcb');
  s += cbox(7.6, 4.6, .35, 14.4, .2, .95, '#4a4f57') + cbox(21.8, 4.6, .35, .2, 5.4, .95, '#4a4f57');
  for (let i = 0; i < 5; i++) { const x = 8.4 + i * 2.7; s += cbox(x, 4.85, .36, 2.2, .7, .85, '#2a2e34'); }
  s += '</g>';
  s += `<g class="x32-o" data-k="cpu">${cbox(9.8, 6.0, .36, 2.6, 1.9, .12, '#1f6b3a') + I.ic(10.3, 6.4, 1.4, 1.1, 'CPU', {z: .48, pins: 0, fs: 8})}</g>`;
  s += `<g class="x32-o" data-k="bmc">${I.ic(15.9, 6.3, .95, .95, 'BMC', {z: .36, pins: 4, fs: 7})}</g>`;
  s += `<g class="x32-o" data-k="asic">${cbox(17.6, 6.2, .36, 2.6, 2.6, .3, '#202124')}`;
  for (let k = 0; k < 7; k++) s += cbox(17.65 + k * .37, 6.25, .66, .12, 2.5, .55, '#b9bec6');
  s += '</g>';
  // front panel: MGMT, BMC, CONSOLE RJ45 and a row of QSFP cages with LEDs
  s += `<g class="x32-o" data-k="front">${fy(10, 7.6, 22, .02, 1.3, 'x32-face')}`;
  for (const [x, k] of [[7.95, 'mgmt'], [8.75, 'bmc'], [9.55, 'con']]) {
    s += `<g class="x32-o" data-k="p${k}">${fy(10, x, x + .6, .3, .82, 'x32-hole')}</g>`;
    s += `<polygon class="x32-led ${k === 'con' ? 'off' : ''}" data-led="${k}" points="${pts([[x + .05, 10, .9], [x + .2, 10, .9], [x + .2, 10, 1.02], [x + .05, 10, 1.02]])}"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const x = 10.7 + i * 1.08;
    s += fy(10, x, x + .9, .18, .82, 'x32-cage') + fy(10, x + .1, x + .8, .3, .7, 'x32-hole');
    s += `<polygon class="x32-led" data-led="q${i}" points="${pts([[x + .1, 10, .92], [x + .8, 10, .92], [x + .8, 10, 1.05], [x + .1, 10, 1.05]])}"/>`;
  }
  s += '</g>';
  for (const [x, t] of [[8.25, 'MGMT'], [9.05, 'BMC'], [9.85, 'CONSOLE']]) s += text(x, 10, 0, t, 'x32-tl', 14 + (t === 'BMC' ? 13 : t === 'CONSOLE' ? 26 : 0));
  s += text(15.6, 10, 0, 'พอร์ตหน้า 1–64', 'x32-tl', 18);
  s += text(24.2, 8.2, 0, 'SW-800 ตัวที่ 12', 'nm', 4) + text(24.2, 8.2, 0, 'DUT เปิดฝาให้เห็นข้างใน', 'sb', 20);
  s += text(11.1, 7.6, .6, 'CPU x86', 'x32-tl', 22) + text(16.4, 6.8, .6, 'BMC (ARM)', 'x32-tl', -24) + text(18.9, 7.5, 1.3, 'ASIC', 'x32-tl', -14);
  // loopback / traffic generator
  s += `<g class="x32-o" data-k="gen">${cbox(14.2, 15.6, 0, 2.6, 1.4, 1.3, '#41464e') + fy(17, 14.4, 15.6, .55, 1.05, 'x32-scr')}</g>`;
  s += text(15.5, 17, 0, 'loopback / ยิง traffic', 'sb', 18);
  // tokens and the "you are here" ring
  for (let k = 0; k < 4; k++) s += `<g id="x32pk${k}" class="x32-pk" style="opacity:0"><rect x="-34" y="-11" width="68" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  s += `<circle id="x32ring" class="x32-ring" r="0" style="opacity:0"/>`;
  // flat, readable copy of the tester-07 screen (the tilted monitor is too small to read)
  const [lx, ly] = P(-2, 7.85, 4.6);
  s += `<polyline class="x32-lead" points="${f(lx)},${f(ly)} ${FPN.x - 14},${f(ly)} ${FPN.x - 14},${FPN.y + 15} ${FPN.x},${FPN.y + 15}"/>`;
  s += `<g id="x32flat" class="x32-fp"><rect class="fr" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="${FPN.h}" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="30" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y + 20}" width="${FPN.w}" height="10"/>
    ${[0, 1, 2].map(i => `<circle cx="${FPN.x + 14 + i * 14}" cy="${FPN.y + 15}" r="4.2" class="dot d${i}"/>`).join('')}<text class="ttl" x="${FPN.x + 58}" y="${FPN.y + 19.5}">จอของ tester-07 (ขยายให้อ่าน)</text>
    <g id="x32fpt"></g><g id="x32fpl"></g><rect id="x32fph" class="hl" x="${FPN.x - 3}" y="${FPN.y - 3}" width="${FPN.w + 6}" height="${FPN.h + 6}" rx="8"/></g>`;
  return s;
}
/* ---------- monitor text ---------- */
let MON = {tabs: ['tester-07'], cur: 0, lines: []};
const FPN = {x: 656, y: 14, w: 378, h: 582, lh: 21, cols: 39};
function flat(api) {
  const t = api.q('#x32fpt'), g = api.q('#x32fpl'); if (!t || !g) return;
  const multi = MON.tabs.length > 1, top = FPN.y + 30 + (multi ? 30 : 0);
  t.innerHTML = multi ? `<rect class="tabs" x="${FPN.x}" y="${FPN.y + 30}" width="${FPN.w}" height="30"/>` + MON.tabs.map((n, i) => { const w = (FPN.w - 16) / MON.tabs.length, x = FPN.x + 8 + i * w; return `<rect class="tb ${i === MON.cur ? 'on' : ''}" x="${x.toFixed(1)}" y="${FPN.y + 33}" width="${(w - 4).toFixed(1)}" height="25" rx="3"/><text class="tab ${i === MON.cur ? 'on' : ''}" x="${(x + 8).toFixed(1)}" y="${FPN.y + 50}">${E(n)}</text>`; }).join('') : '';
  const rows = [];
  for (const [c, s] of MON.lines) { const str = String(s || ''); if (!str) { rows.push([c, '']); continue; } for (let i = 0; i < str.length; i += FPN.cols) rows.push([c, str.slice(i, i + FPN.cols)]); }
  const fit = Math.floor((FPN.y + FPN.h - top - 12) / FPN.lh), show = rows.slice(-fit);
  g.innerHTML = show.map(([c, s], i) => { const ps = c === 'p' ? s.match(/^(\S+[$#])( .*)?$/) : null; return `<text class="${c}" x="${FPN.x + 12}" y="${(top + 20 + i * FPN.lh).toFixed(1)}">${ps ? `<tspan class="p">${E(ps[1])}</tspan><tspan class="c">${E(ps[2] || '')}</tspan>` : E(s)}</text>`; }).join('');
  const h = api.q('#x32fph'); if (h) { h.style.opacity = 1; clearTimeout(flat.t); flat.t = setTimeout(() => { h.style.opacity = 0; }, 700); }
}
function screen(api) {
  flat(api);
  const g = api.q('#x32mon'); if (!g) return;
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
function glow(api, keys) { const ks = [].concat(keys || []); api.qa('.x32-o').forEach(g => g.classList.toggle('on', ks.includes(g.dataset.k))); }
function cabs(api, on, off = []) { api.qa('.x32-cab').forEach(c => { c.classList.toggle('hot', on.includes(c.dataset.c)); c.classList.toggle('off', off.includes(c.dataset.s)); }); }
function chipAt(api, k, t, cls) { const [x, y] = Array.isArray(k) ? I.P(...k) : sxy(k); api.chip(x - 40, y - 26, t, cls); }
function ring(api, k) { const r = api.q('#x32ring'); if (!k) { r.style.opacity = 0; RING = null; return; } RING = Array.isArray(k) ? I.P(...k) : sxy(k); r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); }
let RING = null;
function token(api, n, label, cls = '') { const g = api.q('#x32pk' + n); g.querySelector('text').textContent = label; g.setAttribute('class', 'x32-pk ' + cls); g.style.opacity = 1; const w = Math.max(56, label.length * 7.2 + 14); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); return g; }
function hideTokens(api) { api.qa('.x32-pk').forEach(g => { g.style.opacity = 0; }); }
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
  if (o.bounce) { g.setAttribute('class', 'x32-pk bad'); g.querySelector('text').textContent = o.bounce; await api.sleep(500); await api.along(g, pts.slice().reverse(), (o.ms || 1500) * .7, true); }
  if (!o.keep) g.style.opacity = 0;
  return g;
}
const fire = p => { p && p.catch && p.catch(() => {}); };
/* ---------- motion that follows the teacher ---------- */
let NOW = -1, FOCUS = [], LIVE = [], BLINK = [];
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function setFocus(api, ks) { api.qa('.x32-o').forEach(g => { g.style.opacity = ''; }); FOCUS = [].concat(ks || []); }
function fxFrame(api, ph) {
  api.qa('.x32-flow').forEach(fl => { const on = LIVE.includes(fl.dataset.c) && !fl.previousElementSibling.classList.contains('off'); fl.style.opacity = on ? .95 : 0; if (on) fl.style.strokeDashoffset = (-ph * 48).toFixed(1); });
  const q = ph % 1;
  api.qa('[data-led]').forEach((l, i) => { if (l.classList.contains('off') || l.classList.contains('red')) return; const b = BLINK.includes(l.dataset.led) ? Math.sin((ph * 6 + i * 1.7)) > 0 : Math.sin(ph * 2.2 + i * 2.1) > -.6; l.style.opacity = b ? 1 : .25; });
  const pc = api.q('#x32pcled'); if (pc) pc.style.opacity = q < .5 ? 1 : .4;
  const r = api.q('#x32ring'); if (r && RING) { r.setAttribute('r', (8 + 16 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
  if (FOCUS.length) api.qa('.x32-o').forEach(g => { if (FOCUS.includes(g.dataset.k)) g.style.opacity = (.45 + .55 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
}
async function ambient(api, st) {
  let n = 0;
  for (;;) { await api.tween(1000, e => fxFrame(api, n + e)); n++; if (st.done && !talking()) break; }
  setFocus(api, []); fxFrame(api, 0); api.qa('.x32-flow').forEach(fl => { fl.style.opacity = 0; }); ring(api, null);
}
/* a short loop for lab mode and cards (no teacher running) */
function pulse(api, ms = 3000) { fire(api.tween(ms, e => fxFrame(api, e * ms / 1000))); }
async function playWith(api, script) {
  const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
  try { await script(); } finally { st.done = true; }
  await amb;
}
/* ---------- terminal card ---------- */
const txLine = t => t[0] === 'p' ? `<div><span class="x32-p">${E(t[1])}</span> <span class="x32-c">${E(t[2])}</span></div>` : `<div class="x32-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(tx, ps, h = 200, quick = [], tabs) {
  return `<div class="x32-term" style="height:${h}px">${tabs ? `<div class="x32-tabs">${tabs.map((t, i) => `<button data-tab="${i}" class="${t.on ? 'on' : ''}">${E(t.n)}</button>`).join('')}</div>` : ''}<div class="x32-out" id="x32out">${tx.map(txLine).join('')}</div>
  <label class="x32-in"><span id="x32ps">${E(ps)}</span><input id="x32cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x32-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}</div>` : ''}`;
}
function termScroll() { const o = document.getElementById('x32out'); if (o) o.scrollTop = o.scrollHeight; }
function wireTerm(api, onCmd, onOther) {
  api.A.onkeydown = e => { if (e.target.id !== 'x32cmd' || e.key !== 'Enter') return; const v = e.target.value; e.target.value = ''; onCmd(v); };
  api.A.onclick = e => { const b = e.target.closest('[data-cmd]'); if (b) { onCmd(b.dataset.cmd); return; } onOther && onOther(e); };
  api.A.oninput = null; api.A.onchange = null;
}
const codeHTML = rows => `<div class="x32-code">${rows.map(([c, t]) => c ? `<span class="${c}">${E(t)}</span>` : E(t)).join('')}</div>`;

/* ---------- b3-2: read the prompt, ask the machine (สรุป Linux หน้า 2) ---------- */
const PS = {t: 'tdev@tester-07:~$', c: 'admin@sw800:~$', b: 'root@sw800-bmc:~#', o: 'ONIE:/ #', d: 'admin@sw800-diag:~$'};
const ROLE = {
  'tester-07': {m: 'tester-07 คอมสถานีที่เรานั่ง', k: 'tester', os: 'Ubuntu'},
  sw800: {m: 'CPU ของสวิตช์ ใน SONiC', k: 'cpu', os: 'SONiC'},
  'sw800-bmc': {m: 'BMC ของสวิตช์ (OpenBMC)', k: 'bmc', os: 'OpenBMC'},
  'sw800-diag': {m: 'CPU ของสวิตช์ ใน DIAG OS (หน้าตาแล้วแต่ผู้ผลิต)', k: 'cpu', os: 'DIAG OS'},
  ONIE: {m: 'CPU ของสวิตช์ ใน ONIE', k: 'cpu', os: 'ONIE'}
};
/* real parsing of a prompt line */
function parse(s) {
  s = s.trim();
  let m = s.match(/^ONIE:(\S*)\s*#$/);
  if (m) return {user: 'root', host: 'ONIE', dir: m[1], root: true};
  m = s.match(/^([A-Za-z0-9_.-]+)@([A-Za-z0-9_.-]+):(\S*?)\s*([$#])$/);
  if (!m) return null;
  return {user: m[1], host: m[2], dir: m[3], root: m[4] === '#' || m[1] === 'root'};
}
let PIN = PS.t, LAYER = [], VIA = 'ssh', GUARD = {want: 'SW8A1234567', have: 'SW8A1234567', up: 26, soak: 24, other: false}, MACH = 'tester-07', MOUT = [];
/* ---------- step 1: prompt parser ---------- */
function card0(api) {
  const r = parse(PIN), role = r && (ROLE[r.host] || null);
  api.cardA('แยก prompt ออกเป็นส่วน', 'พิมพ์หรือเลือก prompt', `<div class="x32-quick" style="padding-bottom:0">${Object.values(PS).map(p => `<button data-p="${E(p)}">${E(p)}</button>`).join('')}</div>
    <div class="x32-row"><label>prompt <input id="x32pin" value="${E(PIN)}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:240px"></label></div>
    ${r ? `<div class="x32-anat"><span class="u"><b>${E(r.user)}</b><small>user</small></span><span class="a">@</span><span class="h"><b>${E(r.host)}</b><small>ชื่อเครื่อง</small></span><span class="a">:</span><span class="d"><b>${E(r.dir || '/')}</b><small>โฟลเดอร์</small></span><span class="s ${r.root ? 'root' : ''}"><b>${r.root ? '#' : '$'}</b><small>${r.root ? 'root ไม่มีอะไรถามยืนยัน' : 'user ธรรมดา'}</small></span></div>
    <p class="x32-note">${role ? `เครื่องนี้คือ <b>${E(role.m)}</b>` : 'ชื่อเครื่องนี้ไม่ใช่เครื่องบนโต๊ะเรา ให้ถามพี่ก่อนพิมพ์อะไรต่อ'} แต่ prompt บอกแค่รุ่นและบทบาท ไม่ได้บอกว่าเป็นตัวที่เท่าไร SW-800 ทุกตัวในล็อตชื่อ sw800 เหมือนกัน</p>` : '<p class="x32-note">อ่านไม่ออก prompt ปกติมีรูปแบบ user@เครื่อง:โฟลเดอร์ แล้วตามด้วย $ หรือ #</p>'}`);
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; PIN = b.dataset.p; card0(api); showPrompt(api); };
  api.A.oninput = e => { if (e.target.id !== 'x32pin') return; PIN = e.target.value; const p = e.target.selectionStart; card0(api); const el = document.getElementById('x32pin'); el.focus(); el.setSelectionRange(p, p); showPrompt(api); };
  api.A.onkeydown = api.A.onchange = null;
}
function showPrompt(api) {
  const r = parse(PIN), role = r && ROLE[r.host];
  glow(api, role ? [role.k] : []); ring(api, role ? role.k : null); MON.lines.push(['p', PIN]); screen(api); pulse(api, 2400);
}
const CONWIN = [['จอว่าง ไม่มีอะไรเลย', 'รออยู่เฉย ๆ หรือสายหรือ baud ผิด', 'กด Enter หนึ่งครั้งก่อน'], ['sw800 login:', 'บูตเสร็จ รอ login', 'ใส่ user และรหัสของสถานี'], ['ONIE:/ #', 'อยู่ใน ONIE', 'เช็กใบงาน ถ้าไม่ได้ตั้งใจ ดูบทลำดับเปิดเครื่อง'], ['ตัวอักษรเพี้ยน', 'baud ไม่ตรง', 'ตั้ง 115200 8N1 ใหม่'], ['ข้อความวิ่งไม่หยุด', 'กำลังบูต', 'รอจนขึ้น login อย่าเพิ่งพิมพ์']];
function conCard(api) {
  api.cardB('หน้าต่าง console ขึ้นแบบนี้', 'จากตารางหน้า 2', `<div class="mes"><table><thead><tr><th>#</th><th>จอขึ้นว่า</th><th>เครื่องอยู่ไหน</th><th>ทำอะไรต่อ</th></tr></thead><tbody>${CONWIN.map((r, i) => `<tr><td>${i + 1}</td><td><code>${E(r[0])}</code></td><td>${E(r[1])}</td><td>${E(r[2])}</td></tr>`).join('')}</tbody></table></div>`);
}
/* ---------- step 2: layers and tty ---------- */
const lay = () => LAYER.length ? LAYER[LAYER.length - 1] : 'tester-07';
const psOf = h => ({'tester-07': PS.t, sw800: PS.c, 'sw800-bmc': PS.b})[h];
function card1(api) {
  const h = lay(), ttyv = h === 'tester-07' ? '/dev/pts/2' : VIA === 'console' && LAYER.length === 1 ? '/dev/ttyS0' : '/dev/pts/0';
  const sc = h === 'tester-07' || (VIA === 'console' && LAYER.length === 1) ? '' : `10.0.7.7 51234 ${h === 'sw800' ? '10.0.7.12' : '10.0.7.13'} 22`;
  api.cardA('ssh ซ้อนกันเป็นชั้น', 'กดคำสั่ง ดูชั้นที่อยู่', `<div class="x32-row"><label>เข้า SW-800 ทาง <select id="x32via"><option value="ssh" ${VIA === 'ssh' ? 'selected' : ''}>ssh ผ่านสาย mgmt</option><option value="console" ${VIA === 'console' ? 'selected' : ''}>serial console</option></select></label></div>
    <div class="x32-quick" style="padding-bottom:0"><button data-x="sw">${VIA === 'ssh' ? 'ssh admin@10.0.7.12' : 'เปิด console แล้ว login'}</button><button data-x="bmc">ssh root@10.0.7.13</button><button data-x="exit">exit</button><button data-x="r">เริ่มใหม่</button></div>
    <div class="x32-stack">${['tester-07'].concat(LAYER).map((x, i) => `<div style="margin-left:${i * 22}px" class="${i === LAYER.length ? 'on' : ''}"><code>${E(psOf(x))}</code><small>ชั้นที่ ${i + 1}${i === LAYER.length ? ' ตอนนี้อยู่ตรงนี้' : ''}</small></div>`).join('')}</div>
    ${codeHTML([['p', psOf(h) + ' '], ['', 'tty\n' + ttyv + '\n'], ['p', psOf(h) + ' '], ['', 'echo $SSH_CONNECTION\n'], [sc ? 'k' : 'n', (sc || '(ว่าง ไม่ได้มาทาง ssh)') + '\n']])}
    <p class="x32-note">พอร์ตต้นทางในตัวอย่างเป็นเลขสมมติ ส่วนชั้นของ console บน SW-800 อาจเป็น ttyS0 หรือ ttyS1 แล้วแต่รุ่น</p>`);
  api.A.onchange = e => { if (e.target.id === 'x32via') { VIA = e.target.value; LAYER = []; card1(api); layerLog(api, 'เลือกทาง ' + VIA); } };
  api.A.onclick = e => {
    const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
    if (x === 'r') { LAYER = []; MON.lines = [['p', PS.t]]; screen(api); card1(api); return; }
    if (x === 'exit') { if (!LAYER.length) { layerLog(api, 'อยู่บน tester-07 อยู่แล้ว ไม่มีชั้นให้ถอย'); return; } const from = LAYER.pop(); layerLog(api, `exit ออกจาก ${from} กลับมา ${lay()}`); fire(trip(api, 0, 'exit', from === 'sw800' ? (VIA === 'console' ? 'con' : 'mgmt') : 'bmc', {back: true})); }
    if (x === 'sw') { if (LAYER.length) { layerLog(api, 'ตอนนี้ไม่ได้อยู่บน tester แล้ว ให้ exit ก่อน'); return; } LAYER.push('sw800'); layerLog(api, VIA === 'ssh' ? 'ssh เข้า sw800 ผ่านสาย mgmt' : 'login ที่ console ของ sw800'); fire(trip(api, 0, VIA === 'ssh' ? 'ssh' : 'console', VIA === 'ssh' ? 'mgmt' : 'con')); }
    if (x === 'bmc') { if (LAYER.length) { layerLog(api, 'ตอนนี้ไม่ได้อยู่บน tester แล้ว ให้ exit ก่อน'); return; } LAYER.push('sw800-bmc'); layerLog(api, 'ssh เข้า sw800-bmc ผ่านสาย BMC LAN'); fire(trip(api, 0, 'ssh', 'bmc')); }
    MON.lines.push(['p', psOf(lay())]); screen(api); glow(api, [ROLE[lay()].k]); ring(api, ROLE[lay()].k); pulse(api, 2600); card1(api);
  };
  api.A.onkeydown = api.A.oninput = null;
}
let NL = 0;
function layerLog(api, t) { api.log([++NL, E(t), `<code>${E(psOf(lay()))}</code>`]); }
function layerCard(api) { NL = 0; api.cardB('ชั้นที่เปลี่ยนไป', 'ตามลำดับที่กด', api.logTable(['#', 'เกิดอะไรขึ้น', 'prompt ตอนนี้'], 'กดคำสั่งในการ์ดซ้าย')); }
/* ---------- step 3: ask the machine ---------- */
const UN = {
  'tester-07': {a: 'Linux tester-07 6.8.0-48-generic #48-Ubuntu SMP x86_64 GNU/Linux', r: '6.8.0-48-generic', m: 'x86_64', id: 'ubuntu', who: 'uid=1000(tdev) gid=1000(tdev) groups=1000(tdev),20(dialout),27(sudo)'},
  sw800: {a: 'Linux sw800 6.1.0-22-2-amd64 #1 SMP Debian x86_64 GNU/Linux', r: '6.1.0-22-2-amd64', m: 'x86_64', id: 'debian', who: 'uid=1000(admin) gid=1000(admin) groups=1000(admin),27(sudo)'},
  'sw800-bmc': {a: 'Linux sw800-bmc 6.6.58 #1 armv7l GNU/Linux', r: '6.6.58', m: 'armv7l', id: 'openbmc-phosphor', who: 'uid=0(root) gid=0(root) groups=0(root)'},
  ONIE: {a: '', r: '', m: '', id: null, sn: 'SW8A1234567'}
};
function askOut(h, c) {
  const u = UN[h];
  if (h === 'ONIE') return c === 'os' ? [['e', 'cat: can\'t open \'/etc/os-release\': No such file or directory'], ['n', '# ONIE ไม่มีไฟล์นี้ ให้ใช้ onie-sysinfo -s']] : c === 'sn' ? [['k', u.sn]] : [['n', '# บทเรียนนี้จำลองบน ONIE แค่ cat /etc/os-release กับ onie-sysinfo -s']];
  if (c === 'nrm') return [['', `${h} ${u.r} `], ['k', u.m]];
  if (c === 'a') return [['', u.a]];
  if (c === 'os') return [['', 'NAME=...'], ['k', 'ID=' + u.id], ['', 'VERSION_ID=...']];
  if (c === 'id') return [['', u.who]];
  return [['n', '# onie-sysinfo มีเฉพาะใน ONIE']];
}
const ASKC = {nrm: 'uname -nrm', a: 'uname -a', os: 'cat /etc/os-release', id: 'id', sn: 'onie-sysinfo -s'};
function card2(api) {
  const u = UN[MACH], f = MACH !== 'ONIE' ? u.a.split(' ') : [];
  api.cardA('ถามเครื่องตรง ๆ', 'เลือกแท็บแล้วสั่ง', `<div class="x32-term" style="height:auto;min-height:150px"><div class="x32-tabs">${Object.keys(UN).map(h => `<button data-h="${E(h)}" class="${h === MACH ? 'on' : ''}">${E(h)}</button>`).join('')}</div>
    <div class="x32-out">${MOUT.map(t => t[0] === 'p' ? txLine(t) : `<div class="x32-${t[0] || 'c'}">${E(t[1])}</div>`).join('') || '<div class="x32-n"># กดคำสั่งด้านล่าง</div>'}</div></div>
    <div class="x32-quick">${Object.entries(ASKC).map(([k, c]) => `<button data-c="${k}">${E(c)}</button>`).join('')}</div>
    ${MACH !== 'ONIE' ? `<div class="x32-uname">${f.map((w, i) => `<span class="${i === 1 ? 'h' : i === 2 ? 'r' : w === u.m ? 'm' : ''}">${E(w)}${i === 1 ? '<small>ชื่อเครื่อง</small>' : i === 2 ? '<small>รุ่น kernel เทียบใบงาน</small>' : w === u.m ? `<small>${u.m === 'armv7l' ? 'ARM = BMC' : 'x86 = tester หรือ CPU สวิตช์'}</small>` : ''}</span>`).join(' ')}</div>` : ''}`);
  api.A.onclick = e => {
    const h = e.target.closest('[data-h]'), c = e.target.closest('[data-c]');
    if (h) { MACH = h.dataset.h; MOUT = []; card2(api); const k = ROLE[MACH].k; glow(api, [k]); ring(api, k); MON.cur = MACH === 'tester-07' ? 0 : MACH === 'sw800-bmc' ? 2 : 1; screen(api); pulse(api, 2000); return; }
    if (!c) return;
    const ps = MACH === 'ONIE' ? PS.o : psOf(MACH);
    MOUT.push(['p', ps, ASKC[c.dataset.c]]); MOUT.push(...askOut(MACH, c.dataset.c)); if (MOUT.length > 14) MOUT.splice(0, MOUT.length - 14);
    card2(api); monLine(api, 'p', ps + ' ' + ASKC[c.dataset.c]); askOut(MACH, c.dataset.c).forEach(([k, t]) => monLine(api, k, t)); pulse(api, 2000);
    if (c.dataset.c === 'nrm' || c.dataset.c === 'a') chipAt(api, ROLE[MACH].k, UN[MACH].m === 'armv7l' ? 'armv7l = อยู่บน BMC' : 'x86_64 = tester หรือ CPU สวิตช์', UN[MACH].m === 'armv7l' ? 'may' : '');
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function idCard(api) {
  api.cardB('บรรทัด ID ใน /etc/os-release', 'ตามหนังสือ', `<div class="mes"><table><thead><tr><th>#</th><th>เครื่อง</th><th>ID</th><th>ดูรุ่นจริงจาก</th></tr></thead><tbody>
    <tr><td>1</td><td>tester-07</td><td><code>ubuntu</code></td><td>VERSION_ID</td></tr><tr><td>2</td><td>SONiC</td><td><code>debian</code></td><td><code>show version</code></td></tr>
    <tr><td>3</td><td>OpenBMC</td><td><code>openbmc-phosphor</code></td><td>VERSION_ID</td></tr><tr><td>4</td><td>ONIE</td><td>ไม่มีไฟล์นี้</td><td><code>onie-sysinfo -s</code> ได้ซีเรียล</td></tr></tbody></table></div>
    <p class="x32-note">id: uid 0 คือ root เสมอ กลุ่ม dialout เปิด serial ได้ กลุ่ม sudo ใช้ sudo ได้ (ค่า uid ในการ์ดซ้ายเป็นตัวอย่าง)</p>`);
}
/* ---------- step 4: guard before a dangerous command ---------- */
function verdict(g) {
  if (g.want !== g.have) return {ok: false, t: `ผิดเครื่อง: sw800 ${g.have} สคริปต์ exit 1 และไม่สั่งต่อ`, c: 'bad'};
  if (g.other) return {ok: false, t: 'who เจอ IP 10.0.7.99 มีคนอื่นใช้อยู่ ห้ามรีบูตหรือแก้ค่า ให้ถามพี่หรือเจ้าของโต๊ะก่อน', c: 'bad'};
  if (g.up < g.soak) return {ok: false, t: `uptime ${g.up} ชั่วโมง สั้นกว่าเวลา soak ${g.soak} ชั่วโมง แปลว่าเครื่องรีบูตกลางทาง ต้องรายงานก่อน`, c: 'may'};
  return {ok: true, t: 'ซีเรียลตรง ไม่มีคนอื่นใช้ และไม่ได้รีบูตกลางทาง จึงสั่งต่อได้ทีละคำสั่ง', c: 'ok'};
}
function card3(api) {
  const g = GUARD, v = verdict(g), dd = h => h >= 24 ? `${Math.floor(h / 24)} day${h >= 48 ? 's' : ''}, ${String(h % 24).padStart(2)}:05` : `${h}:05`;
  api.cardA('เช็กก่อนสั่งคำสั่งอันตราย', 'แก้ค่าแล้วดูผล', `<div class="x32-row"><label>ฉลากบนเครื่อง <input id="x32want" value="${E(g.want)}" style="width:150px" maxlength="14"></label>
    <label>show version ตอบ <select id="x32have">${['SW8A1234567', 'SW8A1234568'].map(s => `<option ${s === g.have ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
    <div class="x32-row"><label>uptime (ชั่วโมง) <input id="x32up" type="number" min="0" max="200" value="${g.up}" style="width:90px"></label><label>soak มาแล้ว (ชั่วโมง) <input id="x32soak" type="number" min="0" max="200" value="${g.soak}" style="width:90px"></label>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="x32oth" ${g.other ? 'checked' : ''}>who มีคนอื่น</label></div>
    ${codeHTML([['p', PS.c + ' '], ['', 'uptime\n'], ['', ` 09:41:12 up ${dd(g.up)},  ${g.other ? 2 : 1} users\n`], ['p', PS.c + ' '], ['', 'who\n'], ['', 'admin  pts/0  2026-12-03 08:12 (10.0.7.7)\n'], g.other ? ['k', 'admin  pts/1  2026-12-03 09:30 (10.0.7.99)\n'] : ['n', ''],
      ['n', '# ตัวอย่างสคริปต์ต้นไฟล์\n'], ['', `want=${g.want}\nsn=$(show version | awk '/Serial/{print $3}')\nif [ "$sn" != "$want" ]; then\n  echo "ผิดเครื่อง: $(hostname) $sn"; exit 1\nfi\nsudo config reload -y`]])}
    <p class="x32-note">${api.res(v.ok ? 'สั่งต่อได้' : 'หยุดก่อน', v.c)} ${E(v.t)}</p>`);
  api.A.oninput = e => { const t = e.target; if (t.id === 'x32want') GUARD.want = t.value.trim(); else if (t.id === 'x32up') GUARD.up = Math.max(0, +t.value || 0); else if (t.id === 'x32soak') GUARD.soak = Math.max(0, +t.value || 0); else return; guardLive(api); };
  api.A.onchange = e => { const t = e.target; if (t.id === 'x32have') GUARD.have = t.value; else if (t.id === 'x32oth') GUARD.other = t.checked; else return; card3(api); guardLive(api); };
  api.A.onclick = api.A.onkeydown = null;
}
function guardLive(api) {
  const v = verdict(GUARD), n = document.querySelector('#aB .x32-note:last-child'); if (n) n.innerHTML = `${api.res(v.ok ? 'สั่งต่อได้' : 'หยุดก่อน', v.c)} ${E(v.t)}`;
  checkCard(api); chipAt(api, 'cpu', v.ok ? 'ผ่านการเช็ก สั่งได้ทีละคำสั่ง' : 'หยุด: ' + v.t.slice(0, 34), v.ok ? '' : 'bad'); pulse(api, 2000);
}
const CHK5 = [['prompt', 'ชื่อหลัง @'], ['hostname; tty', 'เครื่องและทางที่เข้ามา'], ['ซีเรียล', 'ตรงกับฉลาก'], ['uptime; who', 'มีใครใช้อยู่ไหม รีบูตกลางทางไหม'], ['สั่งทีละคำสั่ง', 'ไม่วางหลายบรรทัด']];
function checkCard(api) {
  const g = GUARD, fail = g.want !== g.have ? 2 : (g.other || g.up < g.soak) ? 3 : -1;
  api.cardB('ห้าขั้นก่อนกด Enter', fail < 0 ? 'ผ่านครบ' : 'หยุดที่ขั้น ' + (fail + 1), `<div style="padding:12px 16px"><ul class="x32-mis">${CHK5.map(([a, b], i) => `<li class="${fail < 0 || i < fail ? 'ok' : i === fail ? 'bad' : ''}"><i>${fail < 0 || i < fail ? '✓' : i + 1}</i><span><code>${E(a)}</code><small>${E(b)}</small></span></li>`).join('')}</ul></div>
    <p class="x32-note">ต้องเช็กซีเรียล ไม่ใช่ hostname เพราะ SW-800 ทุกตัวชื่อ sw800 เหมือนกัน</p>`);
}
/* ---------- lab: reboot the right machine ---------- */
let LAB = null, SCORE = {ok: 0, bad: 0}, BUSY = false;
const LMACH = {
  tester: {h: 'tester-07', ps: PS.t, tty: '/dev/pts/2', sn: null, who: ['tdev   :0     2026-12-03 07:55'], up: ' 09:41:12 up 6 days,  1:12,  1 user'},
  ours: {h: 'sw800', ps: PS.c, tty: '/dev/pts/0', sn: 'SW8A1234567', who: ['admin  pts/0  2026-12-03 08:12 (10.0.7.7)'], up: ' 09:41:12 up 1 day,  2:05,  1 user'},
  next: {h: 'sw800', ps: PS.c, tty: '/dev/pts/1', sn: 'SW8A1234568', who: ['admin  pts/0  2026-12-03 07:40 (10.0.7.31)', 'admin  pts/1  2026-12-03 08:20 (10.0.7.7)'], up: ' 09:41:12 up 3 days,  4:40,  2 users'}
};
function newLab(api) {
  const order = ['tester', 'ours', 'next'].sort(() => Math.random() - .5), busy = Math.random() < .35;
  LAB = {order, busy, tab: 0, tx: [[], [], []], used: new Set(), done: null};
  MON.tabs = ['แท็บ 1', 'แท็บ 2', 'แท็บ 3']; MON.cur = 0; MON.lines = [['n', '# งาน: รีบูต SW-800 ซีเรียล SW8A1234567']]; screen(api); glow(api, []); ring(api, null);
}
function lm(i) { const m = Object.assign({}, LMACH[LAB.order[i]]); if (LAB.order[i] === 'ours' && LAB.busy) { m.who = m.who.concat(['admin  pts/1  2026-12-03 09:30 (10.0.7.99)']); m.up = ' 09:41:12 up 1 day,  2:05,  2 users'; } return m; }
const LCMD = {
  host: {c: 'hostname; tty', f: m => [m.h, m.tty]},
  sn: {c: "show version | grep Serial", f: m => m.sn ? ['Serial Number: ' + m.sn] : ['show: command not found']},
  up: {c: 'uptime; who', f: m => [m.up].concat(m.who)}
};
function labA(api) {
  const m = lm(LAB.tab);
  api.cardA('สามแท็บบนจอเดียว', 'งาน: รีบูตตัวซีเรียล SW8A1234567', `<div class="x32-term" style="height:250px"><div class="x32-tabs">${[0, 1, 2].map(i => `<button data-tab="${i}" class="${i === LAB.tab ? 'on' : ''}">แท็บ ${i + 1}</button>`).join('')}</div>
    <div class="x32-out" id="x32out">${LAB.tx[LAB.tab].map(txLine).join('') || `<div><span class="x32-p">${E(m.ps)}</span></div>`}</div></div>
    <div class="x32-quick">${Object.entries(LCMD).map(([k, v]) => `<button data-c="${k}">${E(v.c)}</button>`).join('')}<button data-c="reboot" style="color:var(--r);border-color:var(--r)">sudo reboot ในแท็บนี้</button><button data-c="ask">ยังไม่สั่ง ถามพี่ก่อน</button></div>`);
  termScroll();
  api.A.onclick = async e => {
    const t = e.target.closest('[data-tab]'), c = e.target.closest('[data-c]');
    if (t) { LAB.tab = +t.dataset.tab; MON.cur = LAB.tab; screen(api); labA(api); return; }
    if (!c || BUSY || LAB.done) return;
    const k = c.dataset.c, mm = lm(LAB.tab);
    if (k === 'reboot' || k === 'ask') { finish(api, k); return; }
    LAB.used.add(LAB.tab + k);
    LAB.tx[LAB.tab].push(['p', mm.ps, LCMD[k].c]); LCMD[k].f(mm).forEach(l => LAB.tx[LAB.tab].push([l.includes('10.0.7.99') ? 'k' : l.includes('not found') ? 'e' : 'o', l]));
    MON.cur = LAB.tab; monLine(api, 'p', mm.ps + ' ' + LCMD[k].c); LCMD[k].f(mm).forEach(l => monLine(api, '', l)); labA(api); api.side(labSide());
    const who = LAB.order[LAB.tab]; BUSY = true; pulse(api, 3000);
    try { if (who === 'tester') { glow(api, ['tester']); ring(api, 'tester'); await api.sleep(900); } else await trip(api, 0, LCMD[k].c.split(' ')[0], 'mgmt', {ms: 1300, frac: who === 'next' ? .55 : 1}); } catch (x) {} finally { BUSY = false; }
    if (who === 'next') chipAt(api, 'lan', 'แท็บนี้ไปที่สวิตช์ของโต๊ะข้าง ๆ', 'may');
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function finish(api, k) {
  const who = LAB.order[LAB.tab];
  let ok, t;
  if (k === 'ask') { ok = LAB.busy; t = LAB.busy ? 'ถูกต้อง ตัวที่ถูกมีคนอื่นจาก 10.0.7.99 ใช้อยู่ จึงต้องถามพี่หรือเจ้าของโต๊ะก่อนรีบูต' : 'ตัวที่ถูกไม่มีคนอื่นใช้อยู่ งานนี้สั่งได้เลย ลองหาแท็บที่ซีเรียลตรงแล้วรีบูตในแท็บนั้น'; if (!LAB.busy) { SCORE.bad++; api.side(labSide(t)); labB(api, false, t); return; } }
  else if (who === 'tester') { ok = false; t = 'แท็บนี้คือ tester-07 คำสั่ง reboot มีทุกเครื่องจึงไม่มีอะไรเตือน สถานีดับทั้งเครื่องและสคริปต์ที่รันอยู่หายหมด'; }
  else if (who === 'next') { ok = false; t = 'แท็บนี้คือ SW-800 ของโต๊ะข้าง ๆ ซีเรียล SW8A1234568 ไม่ตรงฉลาก และมีคนอื่นใช้อยู่ งาน soak ของเขาหายไปทันที'; }
  else if (LAB.busy) { ok = false; t = 'ซีเรียลตรงก็จริง แต่ who มี 10.0.7.99 ใช้อยู่ ต้องถามพี่หรือเจ้าของโต๊ะก่อนรีบูต'; }
  else { ok = true; t = 'ถูกเครื่อง ซีเรียลตรงฉลากและไม่มีคนอื่นใช้อยู่'; }
  LAB.done = {ok, t}; ok ? SCORE.ok++ : SCORE.bad++;
  if (k === 'reboot') {
    MON.lines.push(['e', 'Broadcast message from root@' + lm(LAB.tab).h + ':']); MON.lines.push(['e', 'The system will reboot now!']); screen(api);
    const key = who === 'tester' ? 'tester' : who === 'ours' ? 'cpu' : 'lan'; glow(api, [key]); ring(api, key); chipAt(api, key, ok ? 'รีบูตถูกเครื่อง' : 'รีบูตผิด', ok ? '' : 'bad');
    if (who === 'ours') { api.qa('[data-led^="q"]').forEach(l => l.classList.add('off')); setTimeout(() => api.qa('[data-led^="q"]').forEach(l => l.classList.remove('off')), 2500); }
  }
  pulse(api, 3000); labB(api, ok, t); api.side(labSide(t));
}
function labB(api, ok, t) {
  api.cardB('ผลของการตัดสินใจ', `ถูก ${SCORE.ok} ผิด ${SCORE.bad}`, `<div style="padding:12px 16px">${t ? `<p class="result"><b class="${ok == null ? 'may' : ok ? 'ok' : 'bad'}">${ok == null ? 'เฉลย' : ok ? 'ถูกต้อง' : 'ยังไม่ถูก'}</b> ${E(t)}</p>` : '<p class="x32-note" style="margin:0">ในแต่ละแท็บ ให้สั่ง hostname; tty แล้วดูซีเรียลกับ uptime; who ก่อนตัดสินใจ prompt ของแท็บที่เป็นสวิตช์จะเหมือนกันทุกตัว</p>'}</div>
    ${LAB.done ? '<div class="defs" style="padding-top:0"><button data-new="1">โจทย์ใหม่</button></div>' : ''}`);
  api.B.onclick = e => { if (e.target.closest('[data-new]')) { newLab(api); labA(api); labB(api); api.side(labSide()); } };
}
function labSide(t) {
  return `<div class="blk stepc"><h3><i>?</i>รีบูต SW-800 ให้ถูกตัว</h3><p>งานคือรีบูต SW-800 ที่ฉลากเขียนว่า <b>SW8A1234567</b> บนจอมีสามแท็บ และเราไม่รู้ว่าแท็บไหนต่อกับเครื่องไหน ให้เช็กในแต่ละแท็บก่อน แล้วจึงตัดสินใจ</p></div>
    <div class="blk"><div class="kv"><div>เช็กไปแล้ว</div><div>${LAB.used.size} ครั้ง</div><div>คะแนน</div><div>ถูก ${SCORE.ok} ผิด ${SCORE.bad}</div></div></div>
    ${t ? `<div class="blk"><p class="sample">${E(t)}</p></div>` : ''}`;
}
/* ---------- steps ---------- */
const STEPS = [
  {t: 'อ่าน prompt ห้าแบบ',
    say: ['prompt คือข้อความที่ขึ้นต้นบรรทัดในหน้าต่างเทอร์มินัล มันบอกว่าเราเป็นใครและกำลังอยู่บนเครื่องไหน',
      'ดูที่จอของ tester บรรทัดแรกเขียนว่า tdev แอท tester-07 คำหน้าเครื่องหมายแอทคือชื่อ user และคำหลังเครื่องหมายแอทคือชื่อเครื่อง',
      'ตัวท้ายสุดก็สำคัญ ถ้าเป็นเครื่องหมายดอลลาร์แปลว่าเป็น user ธรรมดา แต่ถ้าเป็นเครื่องหมายชาร์ปแปลว่าเป็น root ซึ่งจะไม่มีอะไรถามยืนยันก่อนทำ',
      'บนโต๊ะสวิตช์ prompt มีห้าหน้าตา คือ tester-07, CPU ของสวิตช์ใน SONiC, BMC ที่เข้าเป็น root, ONIE และ DIAG OS ซึ่งหน้าตาแล้วแต่ผู้ผลิต',
      'ถ้าเห็น ONIE โคลอน ทับ ชาร์ป แต่ใบงานบอกว่าเครื่องต้องอยู่ใน SONiC แปลว่าเครื่องบูตผิดทาง',
      'ระวังเรื่องหนึ่ง prompt บอกได้แค่รุ่นและบทบาทของเครื่อง ไม่ได้บอกว่าเป็นตัวที่เท่าไร เพราะ SW-800 ทุกตัวในล็อตชื่อ sw800 เหมือนกันหมด',
      'หน้าต่าง console ก็อ่านได้แบบเดียวกัน ถ้าจอว่างให้กด Enter หนึ่งครั้งก่อน และถ้าตัวอักษรเพี้ยนแปลว่า baud ไม่ตรง ให้ตั้ง 115200 8N1 ใหม่',
      'ถ้าข้อความวิ่งไม่หยุดแปลว่าเครื่องกำลังบูต ให้รอจนขึ้นคำว่า login ก่อนแล้วค่อยพิมพ์'],
    p: 'prompt บอกว่า **user คือคำหน้า @ และเครื่องคือคำหลัง @** ส่วน `$` คือ user ธรรมดา และ `#` คือ root ซึ่งไม่มีอะไรถามยืนยัน prompt บอกรุ่นและบทบาท แต่ไม่ได้บอกว่าเป็นตัวที่เท่าไร',
    photos: [{f: 'console_cable.jpg', t: 'หน้าต่าง console ที่ว่าง อาจเกิดจากหัว RJ45 ของสายนี้ไม่ได้เสียบช่อง CONSOLE หรือ baud ตั้งไม่ตรง ให้กด Enter หนึ่งครั้งก่อน'}],
    kv: [['tdev@tester-07:~$', 'tester-07 เข้าเป็น user ของสถานี'], ['admin@sw800:~$', 'CPU ของสวิตช์ ใน SONiC'], ['root@sw800-bmc:~#', 'BMC (OpenBMC) เป็น root'], ['ONIE:/ #', 'CPU ของสวิตช์ ใน ONIE']],
    mis: ['เห็น `ONIE:/ #` แต่ใบงานบอกว่าต้องอยู่ใน SONiC แล้วทำงานต่อ ที่จริงแปลว่า **เครื่องบูตผิดทาง**', 'ใช้ชื่อใน prompt ยืนยันว่าเป็นตัวที่ต้องการ ทั้งที่ **SW-800 ทุกตัวชื่อ sw800 เหมือนกัน**'],
    q: {q: 'prompt ขึ้นว่า root@sw800-bmc:~# เราอยู่ที่ไหน', o: ['CPU ของสวิตช์ เป็น user ธรรมดา', 'BMC ของสวิตช์ เป็น root', 'tester-07 เป็น root'], a: 1, w: 'คำหลัง @ คือ sw800-bmc ซึ่งเป็น BMC และคำหน้า @ คือ root เครื่องหมาย # ก็ยืนยันว่าเป็น root'}},
  {t: 'ssh ซ้อนเป็นชั้น และเข้ามาทางไหน',
    say: ['เวลาเรา ssh จาก tester เข้า SW-800 หน้าต่างเดิมจะกลายเป็นหน้าต่างของ SW-800 เหมือนเปิดกล่องซ้อนเข้าไปอีกชั้นหนึ่ง',
      'ดูที่จอ เราพิมพ์ ssh admin แอท 10.0.7.12 แล้ว prompt เปลี่ยนเป็น admin แอท sw800 คำสั่งทุกคำสั่งหลังจากนี้จะไปทำงานบนสวิตช์',
      'พอพิมพ์ exit หนึ่งครั้ง เราจะถอยออกมาหนึ่งชั้น และเครื่องจะบอกว่า Connection to 10.0.7.12 closed',
      'ถ้า exit แล้ว prompt ยังไม่ใช่ tester-07 แปลว่ายังซ้อนอยู่อีกชั้น เราจึงต้องอ่าน prompt ทุกครั้งหลังพิมพ์ exit',
      'อีกเรื่องที่ควรรู้คือเราเข้าเครื่องมาทางไหน คำสั่ง tty จะตอบว่า /dev/pts ตามด้วยตัวเลขถ้าเข้ามาทาง ssh และตอบว่า /dev/ttyS ถ้าเข้ามาทาง serial console',
      'ตัวแปร SSH_CONNECTION ก็ช่วยได้ มันเก็บ IP และพอร์ตของต้นทางกับปลายทางไว้ ถ้าตัวแปรนี้ว่างแปลว่าเราไม่ได้เข้ามาทาง ssh',
      'เรื่องนี้สำคัญตอนสั่งรีบูต ถ้าสั่งผ่าน ssh หน้าจอจะหลุดทันที แต่ถ้าสั่งผ่าน console เราจะเห็น boot log ตั้งแต่ต้น'],
    p: 'ssh ซ้อนกันเป็นชั้น **exit หนึ่งครั้งถอยออกหนึ่งชั้น** แล้วต้องอ่าน prompt อีกครั้ง `tty` ตอบ `/dev/pts/…` ถ้ามาทาง ssh และ `/dev/ttyS…` ถ้ามาทาง serial console ส่วน `$SSH_CONNECTION` ที่ว่างแปลว่าไม่ได้มาทาง ssh',
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB ไป serial แบบนี้คือทางเข้าที่ไม่ผ่านเครือข่าย ถ้าเข้ามาทางนี้ tty จะตอบเป็น /dev/ttyS ไม่ใช่ /dev/pts'}],
    kv: [['exit', 'ถอยออกหนึ่งชั้น'], ['tty = /dev/pts/0', 'เข้ามาทาง ssh'], ['tty = /dev/ttyS0', 'เข้ามาทาง serial console (ttyS0 หรือ ttyS1 แล้วแต่รุ่น)'], ['$SSH_CONNECTION', 'IP ต้นทาง พอร์ต IP ปลายทาง พอร์ต']],
    mis: ['exit แล้วไม่ดู prompt จึงไม่รู้ว่า **ยังซ้อนอยู่อีกชั้น**', 'สั่งรีบูตผ่าน ssh แล้วรอดู boot log ทั้งที่จอหลุดทันที ถ้าต้องการเห็น boot log ต้องสั่งผ่าน console'],
    q: {q: 'tty ตอบว่า /dev/ttyS0 แปลว่าอะไร', o: ['เข้ามาทาง ssh', 'เข้ามาทาง serial console', 'อยู่บน tester-07'], a: 1, w: '/dev/ttyS คือพอร์ต serial ของเครื่อง เราจึงเข้ามาทางสาย console ไม่ใช่ทางเครือข่าย'}},
  {t: 'ถามเครื่องตรง ๆ',
    say: ['prompt เป็นแค่ข้อความ วิธีที่ปลอดภัยกว่าคือถามเครื่องตรง ๆ ด้วยคำสั่ง',
      'คำสั่งแรกคือ uname เราใช้ uname -a เก็บลง log ใช้ uname -r ดูรุ่น kernel เพื่อเทียบกับใบงาน และใช้ uname -m ดูชนิดของ CPU',
      'ดูผลบนจอ เราสั่ง uname -nrm ทั้งสามแท็บ tester-07 กับ sw800 ตอบว่า x86_64 แต่ sw800-bmc ตอบว่า armv7l',
      'armv7l คือ CPU แบบ ARM ซึ่งในโต๊ะนี้มีแค่ BMC ถ้าเห็นคำนี้แปลว่าเราอยู่บน BMC',
      'คำสั่งที่สองคือ cat /etc/os-release ให้ดูบรรทัด ID ซึ่ง tester-07 ขึ้น ubuntu, SONiC ขึ้น debian และ OpenBMC ขึ้น openbmc-phosphor',
      'บน SONiC บรรทัด ID ขึ้นว่า debian ถ้าอยากรู้รุ่นของ SONiC ต้องใช้คำสั่ง show version แทน ส่วน ONIE ไม่มีไฟล์นี้ ให้ใช้ onie-sysinfo -s ซึ่งตอบเลขซีเรียล',
      'สุดท้ายคือคำสั่ง id ซึ่งบอก uid ถ้า uid เป็นศูนย์แปลว่าเป็น root เสมอ และบอกกลุ่ม ถ้ามีกลุ่ม dialout แปลว่าเปิด serial ได้ ถ้ามีกลุ่ม sudo แปลว่าใช้ sudo ได้'],
    p: '`uname -nrm` บอกชื่อเครื่อง รุ่น kernel และชนิด CPU **armv7l แปลว่าอยู่บน BMC** ส่วน `cat /etc/os-release` ดูบรรทัด ID และ `id` บอก uid กับกลุ่ม ใน ONIE ใช้ `onie-sysinfo -s` ได้เลขซีเรียล',
    photos: [{f: 'bmc_chip.jpg', t: 'ชิป ASPEED บนบอร์ดเซิร์ฟเวอร์คือ BMC ที่รัน OpenBMC บนแกน ARM ของจริงที่ uname -m ตอบว่า armv7l มีหน้าตาแบบนี้'}],
    kv: [['uname -a', 'เก็บลง log'], ['uname -r', 'รุ่น kernel เทียบใบงาน'], ['uname -m', '`x86_64` คือ tester หรือ CPU สวิตช์ `armv7l` คือ BMC'], ['id', 'uid 0 คือ root เสมอ กลุ่ม `dialout` และ `sudo`']],
    mis: ['ดูรุ่น SONiC จาก os-release แล้วเห็นแค่ debian ที่ถูกต้องคือใช้ **`show version`**', 'หา os-release ใน ONIE ไม่เจอแล้วงง ONIE **ไม่มีไฟล์นี้** ให้ใช้ `onie-sysinfo -s`'],
    q: {q: 'uname -m ตอบว่า armv7l เราอยู่บนเครื่องไหน', o: ['tester-07', 'CPU ของสวิตช์', 'BMC ของสวิตช์'], a: 2, w: 'ในโต๊ะนี้มีแค่ BMC ที่ใช้ CPU แบบ ARM ส่วน tester กับ CPU ของสวิตช์เป็น x86_64'}},
  {t: 'ก่อนสั่งคำสั่งอันตราย',
    say: ['คำสั่งอย่าง reboot, config reload, sel clear หรือ rm ทำของพังได้ทันทีและย้อนคืนไม่ได้ ก่อนกด Enter เราจึงต้องเช็กห้าขั้น',
      'ขั้นแรกดูชื่อหลังเครื่องหมายแอทใน prompt ขั้นที่สองสั่ง hostname กับ tty เพื่อยืนยันชื่อเครื่องและทางที่เข้ามา',
      'ขั้นที่สามคือเทียบเลขซีเรียลกับฉลากบนตัวเครื่อง ในตัวอย่าง ฉลากของตัวที่ 12 คือ SW8A1234567 เราต้องเช็กซีเรียลไม่ใช่ hostname เพราะ SW-800 ทุกตัวชื่อ sw800 เหมือนกัน',
      'ขั้นที่สี่สั่ง uptime กับ who ถ้า uptime สั้นกว่าเวลาที่ soak มาแปลว่าเครื่องรีบูตกลางทาง และช่องท้ายของ who คือ IP ที่ login เข้ามา',
      'ดูบนจอตอนนี้ who มีสองบรรทัด บรรทัดแรกมาจาก 10.0.7.7 ซึ่งคือเรา แต่บรรทัดที่สองมาจาก 10.0.7.99 ซึ่งเป็นคนอื่น ถ้าเจอแบบนี้ห้ามรีบูตหรือแก้ค่า ให้ถามพี่หรือเจ้าของโต๊ะก่อน',
      'ขั้นที่ห้าคือสั่งทีละคำสั่ง ไม่วางหลายบรรทัดพร้อมกัน',
      'ตัวอย่างที่เกิดได้ง่ายคือพิมพ์ sudo reboot โดยตั้งใจสั่ง SW-800 แต่อยู่ผิดแท็บ คำสั่ง reboot มีทุกเครื่องจึงไม่มีอะไรเตือน สถานีดับทั้งเครื่องและสคริปต์ที่รันอยู่หายหมด',
      'ในสคริปต์ เราจึงเขียนให้เช็กซีเรียลก่อนเสมอ ถ้าไม่ตรงก็หยุดทันที'],
    p: 'ก่อนสั่ง reboot, config, clear หรือ rm ให้ **ดู prompt, `hostname; tty`, ซีเรียลเทียบฉลาก, `uptime; who`** แล้วสั่งทีละคำสั่ง ถ้า who มี IP ของคนอื่น ห้ามรีบูตหรือแก้ค่า ให้ถามพี่ก่อน',
    kv: [['ซีเรียล', 'เทียบกับฉลาก ไม่ใช้ hostname'], ['uptime สั้นกว่า soak', 'เครื่องรีบูตกลางทาง'], ['who', 'ช่องท้ายคือ IP ที่ login เข้ามา'], ['สคริปต์', 'ซีเรียลไม่ตรงให้ `exit 1` ทันที']],
    mis: ['`ipmitool -H` **ใส่ IP ผิด** แล้วปิดไฟสวิตช์ของโต๊ะข้าง ๆ ที่กำลัง soak', '`sudo config reload -y` บน SONiC **ผิดตัว** ล้างค่าที่คนอื่นเตรียมไว้', '`ipmitool sel clear` ก่อนเก็บ log ทำให้หลักฐานหายถาวร'],
    q: {q: 'who บน sw800 มีบรรทัดจาก 10.0.7.99 ซึ่งไม่ใช่ IP ของเรา ควรทำอะไร', o: ['รีบูตได้เลยเพราะซีเรียลตรง', 'ยังไม่รีบูต ถามพี่หรือเจ้าของโต๊ะก่อน', 'kill session นั้นทิ้งก่อนรีบูต'], a: 1, w: 'มีคนอื่นกำลังใช้เครื่องนี้อยู่ ถ้ารีบูตหรือแก้ค่า งานของเขาจะหายไป จึงต้องถามก่อน'}}
];
const CUES = [
  [a => { glow(a, ['mon']); ring(a, 'mon'); MON.cur = 0; screen(a); }, a => { glow(a, ['tester']); chipAt(a, 'mon', 'หน้า @ = user  หลัง @ = ชื่อเครื่อง'); },
    a => { chipAt(a, 'mon', '$ = user ธรรมดา  # = root ไม่ถามยืนยัน', 'may'); }, a => { glow(a, ['tester', 'cpu', 'bmc']); ring(a, null); chipAt(a, 'sw', 'ห้าหน้าตาของ prompt'); },
    a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ONIE:/ # แต่ใบงานบอก SONiC = บูตผิดทาง', 'bad'); },
    a => { glow(a, ['sw']); ring(a, 'sw'); chipAt(a, 'sw', 'ทุกตัวชื่อ sw800 เหมือนกัน', 'may'); },
    a => { LIVE = ['con']; cabs(a, ['con']); glow(a, ['dongle', 'pcon']); ring(a, 'pcon'); chipAt(a, 'pcon', 'จอว่าง: กด Enter  เพี้ยน: 115200 8N1'); },
    a => { glow(a, ['cpu']); chipAt(a, 'cpu', 'ข้อความวิ่ง = กำลังบูต รอ login'); }],
  [a => { LIVE = ['mgmt']; glow(a, ['tester']); ring(a, 'tester'); }, a => { cabs(a, ['mgmt']); glow(a, ['cpu']); ring(a, 'cpu'); }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'exit 1 ครั้ง = ถอยออก 1 ชั้น'); },
    a => { chipAt(a, 'mon', 'exit แล้วยังไม่ใช่ tester-07 = ยังซ้อนอยู่', 'may'); glow(a, ['mon']); }, a => { LIVE = ['mgmt', 'con']; cabs(a, ['mgmt', 'con']); glow(a, ['pmgmt', 'pcon']); ring(a, 'pcon'); chipAt(a, 'pcon', 'ssh = /dev/pts  console = /dev/ttyS'); },
    a => { LIVE = ['mgmt']; cabs(a, ['mgmt']); glow(a, ['lan']); ring(a, 'lan'); chipAt(a, 'lan', 'SSH_CONNECTION = IP พอร์ต ต้นทาง ปลายทาง'); },
    a => { LIVE = ['con']; cabs(a, ['con']); glow(a, ['cpu', 'pcon']); chipAt(a, 'cpu', 'รีบูตผ่าน console เห็น boot log ตั้งแต่ต้น'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); }, a => { chipAt(a, 'mon', 'uname -a  -r  -m'); }, a => { glow(a, ['tester', 'cpu', 'bmc']); }, a => { glow(a, ['bmc']); ring(a, 'bmc'); setFocus(a, ['bmc']); chipAt(a, 'bmc', 'armv7l = ARM = BMC', 'may'); },
    a => { setFocus(a, []); glow(a, ['tester', 'cpu', 'bmc']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ID: ubuntu  debian  openbmc-phosphor'); }, a => { glow(a, ['cpu']); chipAt(a, 'cpu', 'SONiC: show version  ONIE: onie-sysinfo -s'); },
    a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', 'uid 0 = root  dialout  sudo'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', 'reboot config clear rm ย้อนคืนไม่ได้', 'bad'); }, a => { glow(a, ['mon']); chipAt(a, 'mon', '1 prompt  2 hostname; tty'); },
    a => { glow(a, ['sw']); ring(a, 'sw'); chipAt(a, 'sw', '3 ซีเรียลต้องตรงฉลาก SW8A1234567'); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', '4 uptime; who'); },
    a => { LIVE = ['mgmt']; glow(a, ['lan']); ring(a, 'lan'); chipAt(a, 'lan', 'who: 10.0.7.99 คนอื่นใช้อยู่ ห้ามรีบูต', 'bad'); }, a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', '5 สั่งทีละคำสั่ง'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); setFocus(a, ['tester']); chipAt(a, 'tester', 'sudo reboot ผิดแท็บ = สถานีดับ', 'bad'); }, a => { setFocus(a, []); glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ซีเรียลไม่ตรง = exit 1'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); }, a => { glow(a, ['tester', 'cpu']); }, a => { glow(a, ['sw']); ring(a, 'sw'); }, a => { glow(a, []); ring(a, null); }]
];
async function cmd(api, tab, ps, c, out) { MON.cur = tab; await typeMon(api, ps, c); out.forEach(([k, t]) => monLine(api, k, t)); }
async function script(api, k) {
  if (k === 0) {
    await waitSay(api, 1); await cmd(api, 0, PS.t, 'whoami', [['', 'tdev']]);
    await waitSay(api, 3); for (const p of [PS.t, PS.c, PS.b, PS.o, PS.d]) { monLine(api, 'p', p); const r = ROLE[parse(p).host]; glow(api, [r.k]); ring(api, r.k); await api.sleep(1300); }
    await waitSay(api, 4); monLine(api, 'p', PS.o); glow(api, ['cpu']);
    await waitSay(api, 6); MON.lines = []; screen(api); await trip(api, 0, 'Enter', 'con', {ms: 1500}); await trip(api, 0, 'sw800 login:', 'con', {back: true, cls: 'ok', ms: 1400}); monLine(api, '', 'sw800 login:');
    await waitSay(api, 7); for (let i = 0; i < 6; i++) { monLine(api, 'n', `[  ${(i * 1.7).toFixed(2)}] boot ...`); await api.sleep(500); }
  } else if (k === 1) {
    MON.lines = [['p', PS.t]]; screen(api);
    await waitSay(api, 1); await typeMon(api, PS.t, 'ssh admin@10.0.7.12'); await trip(api, 0, 'ssh', 'mgmt', {ms: 1600}); monLine(api, 'p', PS.c); await cmd(api, 0, PS.c, 'hostname', [['', 'sw800']]);
    await waitSay(api, 2); await typeMon(api, PS.c, 'exit'); await trip(api, 0, 'exit', 'mgmt', {back: true, ms: 1400}); monLine(api, '', 'Connection to 10.0.7.12 closed.'); monLine(api, 'p', PS.t);
    await waitSay(api, 4); await cmd(api, 0, PS.c, 'tty', [['', '/dev/pts/0']]); await trip(api, 0, 'console', 'con', {ms: 1500}); monLine(api, 'n', 'console: tty → /dev/ttyS0');
    await waitSay(api, 5); await cmd(api, 0, PS.c, 'echo $SSH_CONNECTION', [['k', '10.0.7.7 51234 10.0.7.12 22']]);
    await waitSay(api, 6); await trip(api, 0, 'boot log', 'con', {back: true, ms: 1800});
  } else if (k === 2) {
    MON.lines = []; screen(api);
    await waitSay(api, 2);
    for (const [t, h] of [[0, 'tester-07'], [1, 'sw800'], [2, 'sw800-bmc']]) { const r = ROLE[h]; glow(api, [r.k]); ring(api, r.k); if (t) await trip(api, 0, 'uname', t === 1 ? 'mgmt' : 'bmc', {ms: 1100}); await cmd(api, t, psOf(h), 'uname -nrm', [['', `${h} ${UN[h].r} ${UN[h].m}`]]); await api.sleep(500); }
    await waitSay(api, 4); for (const [t, h] of [[0, 'tester-07'], [1, 'sw800'], [2, 'sw800-bmc']]) { await cmd(api, t, psOf(h), "grep ^ID= /etc/os-release", [['k', 'ID=' + UN[h].id]]); await api.sleep(600); }
    await waitSay(api, 5); await cmd(api, 1, PS.o, 'onie-sysinfo -s', [['k', 'SW8A1234567']]);
    await waitSay(api, 6); await cmd(api, 0, PS.t, 'id', [['', UN['tester-07'].who]]);
  } else if (k === 3) {
    MON.lines = []; MON.cur = 1; screen(api);
    await waitSay(api, 1); await cmd(api, 1, PS.c, 'hostname; tty', [['', 'sw800'], ['', '/dev/pts/0']]);
    await waitSay(api, 2); await cmd(api, 1, PS.c, 'show version | grep Serial', [['k', 'Serial Number: SW8A1234567']]);
    await waitSay(api, 3); await cmd(api, 1, PS.c, 'uptime', [['', ' 09:41:12 up 2 days,  3:05,  2 users']]);
    await waitSay(api, 4); await cmd(api, 1, PS.c, 'who', [['', 'admin pts/0 (10.0.7.7)'], ['k', 'admin pts/1 (10.0.7.99)']]); GUARD.other = true; card3(api); checkCard(api);
    await trip(api, 1, '10.0.7.99', 'mgmt', {ms: 1500, back: true});
    await waitSay(api, 6); MON.cur = 0; await typeMon(api, PS.t, 'sudo reboot'); monLine(api, 'e', 'Broadcast message from root@tester-07:'); monLine(api, 'e', 'The system will reboot now!');
    api.q('#x32pcled') && (api.q('#x32pcled').style.fill = '#e04646'); await api.sleep(2500); api.q('#x32pcled') && (api.q('#x32pcled').style.fill = '');
    await waitSay(api, 7); GUARD.have = 'SW8A1234568'; GUARD.other = false; card3(api); checkCard(api);
  }
  await waitSay(api, 99);
}
const STEPCARD = [api => { card0(api); conCard(api); }, api => { LAYER = []; card1(api); layerCard(api); }, api => { MOUT = []; card2(api); idCard(api); }, api => { GUARD = {want: 'SW8A1234567', have: 'SW8A1234567', up: 26, soak: 24, other: false}; card3(api); checkCard(api); }];

TDX.add({
  id: 'b3-2',
  title: 'อ่าน prompt รู้ว่าอยู่เครื่องไหน',
  sub: 'prompt เป็นแค่ข้อความ เราต้องถามเครื่องตรง ๆ ว่าเป็นเครื่องไหนและมีใครใช้อยู่ **ก่อนพิมพ์คำสั่งที่ทำของพังได้ทันที**',
  cap: 'โต๊ะทดสอบ SW-800 จำลอง ชื่อเครื่อง IP ซีเรียล และผลคำสั่งเป็นตัวอย่างจากหนังสือ',
  alt: 'โต๊ะทดสอบ: จอของ tester-07 ที่มีสามแท็บ สาย mgmt BMC และ console ไปยัง CPU และ BMC บน SW-800',
  view: [1040, 610],
  css: CORE_CSS + `
#scene .x32-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1}
#scene .x32-face{fill:#2a2e34;stroke:#15181b;stroke-width:1}
#scene .x32-key{fill:#3d434b;stroke:#1c1f23;stroke-width:.5}
.x32-anat{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start;padding:12px 16px 0;font:600 14px var(--mono)}
.x32-anat span{display:flex;flex-direction:column;padding:4px 8px;border:1.5px solid var(--line)}
.x32-anat small{font:500 11.5px var(--sans);color:var(--ink2)}
.x32-anat .u{border-color:var(--g);color:var(--g)}.x32-anat .h{border-color:var(--y);color:var(--yink)}.x32-anat .d{border-color:var(--blue);color:var(--blue)}
.x32-anat .s{border-color:var(--ink2)}.x32-anat .s.root{border-color:var(--r);color:var(--r);background:var(--rsoft)}
.x32-anat .a{border:0;padding:4px 0;color:var(--ink2)}
.x32-stack{padding:12px 16px 0}
.x32-stack div{border:1.5px solid var(--line);padding:5px 8px;margin-bottom:4px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.x32-stack div.on{border-color:var(--y);background:var(--ysoft)}
.x32-stack small{font-size:12.5px;color:var(--ink2)}
.x32-uname{display:flex;flex-wrap:wrap;gap:4px;padding:0 16px 14px;font:500 13px var(--mono)}
.x32-uname span{display:flex;flex-direction:column;padding:2px 6px;border:1px solid var(--line2)}
.x32-uname span small{font:500 11px var(--sans);color:var(--ink2)}
.x32-uname .h{border-color:var(--blue);color:var(--blue)}.x32-uname .r{border-color:var(--r);color:var(--r)}.x32-uname .m{border-color:var(--g);color:var(--g)}
`,
  steps: STEPS,
  draw(api) { return bench(api); },
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; setFocus(api, []); LIVE = []; BLINK = ['bmc']; api.B.onclick = null; hideTokens(api); glow(api, []); cabs(api, []); ring(api, null);
    MON = {tabs: ['tester-07', 'sw800', 'sw800-bmc'], cur: 0, lines: [['p', PS.t]]}; screen(api); PIN = PS.t; VIA = 'ssh'; MACH = 'tester-07';
  },
  step(api, k) { STEPCARD[k](api); },
  async play(api, k) { await playWith(api, () => script(api, k)); hideTokens(api); api.chip(null); glow(api, []); },
  cue(api, k, i) { if (k !== 'lab') NOW = i; try { CUES[k === 'lab' ? 4 : k]?.[i]?.(api); } catch (e) { console.error(e); } if (k === 'lab') pulse(api, 5000); },
  lab: {
    name: 'รีบูตให้ถูกตัว', run: 'ดูเฉลย',
    photos: [{f: 'switch_front.jpg', t: 'สวิตช์ในล็อตเดียวกันหน้าตาเหมือนกันทุกตัว ชื่อใน prompt ก็เหมือนกัน สิ่งที่แยกตัวได้คือซีเรียลบนฉลาก'}],
    say: ['ในโหมดนี้ งานของเราคือรีบูต SW-800 ที่ฉลากเขียนว่า SW8A1234567',
      'บนจอมีสามแท็บ แท็บหนึ่งเป็น tester-07 แท็บหนึ่งเป็นตัวที่ถูก และอีกแท็บเป็นสวิตช์ของโต๊ะข้าง ๆ โดยที่เราไม่รู้ว่าแท็บไหนเป็นอะไร',
      'ให้สั่ง hostname กับ tty ดูซีเรียล และดู uptime กับ who ในแต่ละแท็บก่อน เพราะ prompt ของสวิตช์ทั้งสองตัวเหมือนกัน',
      'ถ้าตัวที่ถูกมีคนอื่น login อยู่ ให้เลือกถามพี่ก่อน ถ้าไม่มี ให้รีบูตในแท็บที่ถูก'],
    enter(api) { API = api; hideTokens(api); api.chip(null); setFocus(api, []); LIVE = ['mgmt']; newLab(api); labA(api); labB(api); api.side(labSide()); pulse(api, 3000); },
    async go(api) {
      for (let i = 0; i < 3; i++) for (const k of ['host', 'sn', 'up']) {
        LAB.tab = i; const mm = lm(i); LAB.used.add(i + k);
        LAB.tx[i].push(['p', mm.ps, LCMD[k].c]); LCMD[k].f(mm).forEach(l => LAB.tx[i].push([l.includes('10.0.7.99') ? 'k' : 'o', l])); MON.cur = i; monLine(api, 'p', mm.ps + ' ' + LCMD[k].c); labA(api);
        await api.tween(700, e => fxFrame(api, e));
      }
      const right = LAB.order.indexOf('ours'); LAB.tab = right; labA(api);
      if (!LAB.done) { LAB.done = {ok: true, t: ''}; labB(api, null, LAB.busy ? `แท็บ ${right + 1} คือตัวที่ถูก แต่มีคนอื่นจาก 10.0.7.99 ใช้อยู่ จึงต้องถามพี่ก่อน ไม่รีบูตเอง` : `แท็บ ${right + 1} คือตัวที่ถูก ซีเรียลตรงฉลากและไม่มีคนอื่นใช้ จึงรีบูตในแท็บนี้ได้`); }
      glow(api, ['cpu']); ring(api, 'cpu'); chipAt(api, 'cpu', `ตัวที่ถูกอยู่แท็บ ${right + 1}`); api.side(labSide()); await api.tween(2500, e => fxFrame(api, e * 2.5));
    }
  }
});
}
