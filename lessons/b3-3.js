/* สรุป Linux หน้างาน · หน้า 3 กุญแจ ssh, ~/.ssh/config และ host key
   Facts: TestBench/handbook/summary4/p03_sshkey.py (deeper: handbook-linux/src/L2.py 2.1-2.3)
   Real computation: key-file permission bits to number and whether ssh accepts the key, ssh config first-match resolution (ssh -G), known_hosts compare and StrictHostKeyChecking outcome. */
{
/* ===== bench core (same code in b3-1..b3-4, class prefix differs) =====
   The SW-800 test bench: tester-07 (Ubuntu) with its monitor, the bench LAN switch, the factory LAN,
   a USB-serial dongle and the SW-800 with its lid off (CPU and BMC on the board), plus the five cable groups.
   Names, IPs and serials are the book's samples (fictional). */
const E = TDX.api.esc;
let I, API;
const CORE_CSS = `
#scene .x33-cab{fill:none;stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round;opacity:.9;transition:opacity .25s}
#scene .x33-cab.mgmt{stroke:#2c9a4f}#scene .x33-cab.bmc{stroke:#8a4fc6}#scene .x33-cab.con{stroke:#6fc0dd;stroke-width:4.4}
#scene .x33-cab.front{stroke:#e2bd1c}#scene .x33-cab.fac{stroke:#8c939c}
#scene .x33-cab.off{opacity:.14;stroke-dasharray:3 6}
#scene .x33-cab.hot{stroke-width:5.4;opacity:1}
#scene .x33-flow{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:4 12;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x33-o.on .ft,#scene .x33-o.on .fl,#scene .x33-o.on .fr,#scene .x33-o.on polygon{stroke:var(--y)!important;stroke-width:2.4!important}
#scene .x33-scr{fill:#161b22;stroke:#000;stroke-width:1}
#scene .x33-mt text{font:500 8.6px var(--mono);fill:#d8dde2}
#scene .x33-mt .p{fill:#9fe3b5}#scene .x33-mt .e{fill:#ff9b9b}#scene .x33-mt .n{fill:#ffd27a}#scene .x33-mt .k{fill:#ffd27a}
#scene .x33-mt .tab{fill:#7f8a99}#scene .x33-mt .tab.on{fill:#fff;font-weight:700}
#scene .x33-mt rect.tb{fill:#2a313b}#scene .x33-mt rect.tb.on{fill:#3d4756}
#scene .x33-led{fill:#2fd06a}#scene .x33-led.off{fill:#3a3f46}#scene .x33-led.amb{fill:#f0ac18}#scene .x33-led.red{fill:#e04646}
#scene .x33-hole{fill:#0d0f12;stroke:#000;stroke-width:.5}
#scene .x33-cage{fill:#b9bec6;stroke:#6c727b;stroke-width:.6}
#scene .x33-lab{font:700 7.5px var(--mono);fill:#e8ecef}
#scene text.nm,#scene text.sb,#scene text.x33-tl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x33-tl{font:600 11px var(--mono)}
#scene .x33-pk rect{fill:var(--y);stroke:#8a6200}#scene .x33-pk text{font:600 11px var(--mono);fill:#3a2900}
#scene .x33-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x33-pk.bad text{fill:#fff}
#scene .x33-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x33-pk.ok text{fill:#fff}
#scene .x33-pk.key rect{fill:#e9f6ee;stroke:#1d9a57}#scene .x33-pk.key text{fill:#11603a}
#scene .x33-pk.sec rect{fill:#fde6e6;stroke:#d23a3a}#scene .x33-pk.sec text{fill:#a11d1d}
#scene .x33-pk{transition:opacity .2s}
#scene .x33-ring{fill:none;stroke:var(--y);stroke-width:2.4;pointer-events:none}
#scene .x33-fp .fr{fill:#12171d;stroke:#2a2e34;stroke-width:2}#scene .x33-fp .bar{fill:#2a2e34}
#scene .x33-fp .dot{fill:#5b636e}#scene .x33-fp .d0{fill:#e0665c}#scene .x33-fp .d1{fill:#e7b84a}#scene .x33-fp .d2{fill:#5fbf6a}
#scene .x33-fp .ttl{font:600 13px var(--sans);fill:#e8ecef}
#scene .x33-fp .tabs{fill:#1b2128}#scene .x33-fp rect.tb{fill:#232a33}#scene .x33-fp rect.tb.on{fill:#3d4756}
#scene .x33-fp text.tab{font:500 12.5px var(--mono);fill:#8b96a5}#scene .x33-fp text.tab.on{fill:#fff;font-weight:700}
#scene #x33fpl text{font:500 15px var(--mono);fill:#d8dde2;white-space:pre}
#scene #x33fpl .p{fill:#9fe3b5}#scene #x33fpl .c{fill:#fff}#scene #x33fpl .e{fill:#ff9b9b}#scene #x33fpl .n{fill:#ffd27a;font-family:var(--sans)}#scene #x33fpl .k{fill:#ffd27a}
#scene .x33-fp .hl{fill:none;stroke:var(--y);stroke-width:2.5;opacity:0;transition:opacity .35s;pointer-events:none}
#scene .x33-lead{fill:none;stroke:#8b96a5;stroke-width:1.2;stroke-dasharray:3 4}
#scene .x33-fan{stroke:#9aa1ab;stroke-width:1.4;fill:none}
.x33-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x33-tabs{display:flex;border-bottom:1px solid #39424e}
.x33-tabs button{border:0;background:none;color:#8b96a5;font:500 12.5px var(--mono);padding:6px 10px;min-height:34px}
.x33-tabs button.on{background:#2d3643;color:#fff}
.x33-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x33-p{color:#9fe3b5}.x33-c{color:#fff}.x33-e{color:#ff9b9b}.x33-n{color:#ffd27a;font-family:var(--sans)}.x33-k{color:#ffd27a}
.x33-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x33-in span{color:#9fe3b5;white-space:nowrap;max-width:55%;overflow:hidden;text-overflow:ellipsis}
.x33-in input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x33-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x33-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x33-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x33-code{margin:10px 16px 0;padding:8px 10px;background:#1f2630;color:#d8dde2;font:500 13px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all}
.x33-code .p{color:#9fe3b5}.x33-code .e{color:#ff9b9b}.x33-code .k{color:#ffd27a}.x33-code .n{color:#9aa4b2}
.x33-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 0;font-size:14px}
.x33-row select,.x33-row input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x33-mis{list-style:none;margin:0;padding:0}
.x33-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x33-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x33-mis li.ok i{background:var(--g);color:#fff}.x33-mis li.bad i{background:var(--r);color:#fff}
.x33-mis small{display:block;color:var(--ink2);font-size:13px}
.x33-sw{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 0}
.x33-sw button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:40px;font:500 13.5px var(--sans);display:flex;align-items:center;gap:7px}
.x33-sw button i{width:12px;height:12px;border-radius:50%;flex:none}
.x33-sw button[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 -3px 0 var(--blue)}
.x33-sw button.cut{text-decoration:line-through;color:var(--r);border-color:var(--r);background:var(--rsoft)}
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
    s += `<polyline class="x33-cab ${c}" data-c="${c}" data-s="${k}" points="${pts(CAB[k])}"/><polyline class="x33-flow" data-c="${c}" points="${pts(CAB[k])}"/>`;
  }
  // factory LAN wall box
  s += `<g class="x33-o" data-k="fac">${cbox(-4.6, 16.6, 0, 2.4, 1.6, 2.4, '#5d636c')}`;
  for (let i = 0; i < 4; i++) s += fy(18.2, -4.4 + i * .55, -4.0 + i * .55, 1.5, 1.85, 'x33-hole');
  s += `</g>` + text(-1.4, 17.6, 0, 'แลนโรงงาน (MES)', 'sb', 24);
  // tester-07: tower, monitor, keyboard
  s += `<g class="x33-o" data-k="tester">${cbox(-8.4, 9.4, 0, 1.9, 3.2, 3.9, '#3a3f46')}`;
  s += fx(-6.5, 9.9, 10.5, 1.0, 1.35, 'x33-hole') + fx(-6.5, 10.75, 11.25, .75, 1.0, 'x33-hole') + fx(-6.5, 11.4, 11.9, .45, .7, 'x33-hole');
  s += `<polygon class="x33-led" id="x33pcled" points="${pts([[-6.49, 12.2, 3.3], [-6.49, 12.4, 3.3], [-6.49, 12.4, 3.45], [-6.49, 12.2, 3.45]])}"/></g>`;
  s += text(-6.5, 10.2, 1.2, 'eno1', 'x33-tl', -2) + text(-6.5, 11.6, .6, 'eno2', 'x33-tl', 14) + text(-6.5, 11.0, .9, 'USB', 'x33-tl', 4);
  s += `<g class="x33-o" data-k="mon">${cbox(-3.2, 6.0, 0, 2.2, 1.3, .15, '#2b2f35') + cbox(-2.45, 6.7, .15, .7, .5, 1.3, '#2b2f35')}`;
  s += cbox(-5.8, 7.5, 1.3, 8.4, .35, 5.2, '#202328') + fy(7.85, -5.6, 2.4, 1.5, 6.3, 'x33-scr') + '</g>';
  const [mx, my] = P(-5.45, 7.85, 6.05);
  s += `<g id="x33mon" class="x33-mt" transform="translate(${f(mx)},${f(my)}) skewY(30) scale(${(KS / 25).toFixed(3)})"></g>`;
  s += cbox(-4.4, 9.3, 0, 5.4, 1.5, .22, '#2b2f35');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.23, -4.2 + k * .51, -3.85 + k * .51, 9.45 + r * .42, 9.75 + r * .42, 'x33-key');
  s += text(-7.4, 9.4, 3.9, 'tester-07', 'nm', -16) + text(-7.4, 9.4, 3.9, 'คอมสถานี Ubuntu', 'sb', 0);
  // USB-serial dongle (black body, USB-A one side, RJ45 lead the other)
  s += `<g class="x33-o" data-k="dongle">${cbox(-1.2, 13.25, 0, 1.6, .7, .45, '#1c1c1e') + cbox(-1.5, 13.4, .08, .3, .4, .28, '#c9ced6')}</g>`;
  s += text(-.4, 13.6, .45, 'USB-serial', 'x33-tl', 22);
  // bench LAN switch
  s += `<g class="x33-o" data-k="lan">${cbox(0, .4, 0, 5.2, 2.8, .9, '#41464e')}`;
  for (let i = 0; i < 6; i++) {
    const x = .3 + i * .8;
    s += fy(3.2, x, x + .55, .2, .62, 'x33-hole') + `<polygon class="x33-led ${i < 4 ? '' : 'off'}" data-led="lan${i}" points="${pts([[x + .05, 3.2, .7], [x + .2, 3.2, .7], [x + .2, 3.2, .8], [x + .05, 3.2, .8]])}"/>`;
  }
  s += '</g>' + text(2.6, .6, .9, 'สวิตช์แลนของโต๊ะ', 'nm', -14) + text(2.6, .6, .9, '10.0.7.0/24 (ตัวอย่าง)', 'sb', 2);
  // SW-800 with the lid off: chassis walls, green board, CPU module, BMC, switch ASIC with heatsink, fans at the back
  s += `<g class="x33-o" data-k="sw">${cbox(7.6, 4.6, 0, 14.4, 5.4, .35, '#3a3f46')}`;
  s += top(.36, 7.8, 21.8, 4.8, 9.8, 'x33-pcb');
  s += cbox(7.6, 4.6, .35, 14.4, .2, .95, '#4a4f57') + cbox(21.8, 4.6, .35, .2, 5.4, .95, '#4a4f57');
  for (let i = 0; i < 5; i++) { const x = 8.4 + i * 2.7; s += cbox(x, 4.85, .36, 2.2, .7, .85, '#2a2e34'); }
  s += '</g>';
  s += `<g class="x33-o" data-k="cpu">${cbox(9.8, 6.0, .36, 2.6, 1.9, .12, '#1f6b3a') + I.ic(10.3, 6.4, 1.4, 1.1, 'CPU', {z: .48, pins: 0, fs: 8})}</g>`;
  s += `<g class="x33-o" data-k="bmc">${I.ic(15.9, 6.3, .95, .95, 'BMC', {z: .36, pins: 4, fs: 7})}</g>`;
  s += `<g class="x33-o" data-k="asic">${cbox(17.6, 6.2, .36, 2.6, 2.6, .3, '#202124')}`;
  for (let k = 0; k < 7; k++) s += cbox(17.65 + k * .37, 6.25, .66, .12, 2.5, .55, '#b9bec6');
  s += '</g>';
  // front panel: MGMT, BMC, CONSOLE RJ45 and a row of QSFP cages with LEDs
  s += `<g class="x33-o" data-k="front">${fy(10, 7.6, 22, .02, 1.3, 'x33-face')}`;
  for (const [x, k] of [[7.95, 'mgmt'], [8.75, 'bmc'], [9.55, 'con']]) {
    s += `<g class="x33-o" data-k="p${k}">${fy(10, x, x + .6, .3, .82, 'x33-hole')}</g>`;
    s += `<polygon class="x33-led ${k === 'con' ? 'off' : ''}" data-led="${k}" points="${pts([[x + .05, 10, .9], [x + .2, 10, .9], [x + .2, 10, 1.02], [x + .05, 10, 1.02]])}"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const x = 10.7 + i * 1.08;
    s += fy(10, x, x + .9, .18, .82, 'x33-cage') + fy(10, x + .1, x + .8, .3, .7, 'x33-hole');
    s += `<polygon class="x33-led" data-led="q${i}" points="${pts([[x + .1, 10, .92], [x + .8, 10, .92], [x + .8, 10, 1.05], [x + .1, 10, 1.05]])}"/>`;
  }
  s += '</g>';
  for (const [x, t] of [[8.25, 'MGMT'], [9.05, 'BMC'], [9.85, 'CONSOLE']]) s += text(x, 10, 0, t, 'x33-tl', 14 + (t === 'BMC' ? 13 : t === 'CONSOLE' ? 26 : 0));
  s += text(15.6, 10, 0, 'พอร์ตหน้า 1–64', 'x33-tl', 18);
  s += text(24.2, 8.2, 0, 'SW-800 ตัวที่ 12', 'nm', 4) + text(24.2, 8.2, 0, 'DUT เปิดฝาให้เห็นข้างใน', 'sb', 20);
  s += text(11.1, 7.6, .6, 'CPU x86', 'x33-tl', 22) + text(16.4, 6.8, .6, 'BMC (ARM)', 'x33-tl', -24) + text(18.9, 7.5, 1.3, 'ASIC', 'x33-tl', -14);
  // loopback / traffic generator
  s += `<g class="x33-o" data-k="gen">${cbox(14.2, 15.6, 0, 2.6, 1.4, 1.3, '#41464e') + fy(17, 14.4, 15.6, .55, 1.05, 'x33-scr')}</g>`;
  s += text(15.5, 17, 0, 'loopback / ยิง traffic', 'sb', 18);
  // tokens and the "you are here" ring
  for (let k = 0; k < 4; k++) s += `<g id="x33pk${k}" class="x33-pk" style="opacity:0"><rect x="-34" y="-11" width="68" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  s += `<circle id="x33ring" class="x33-ring" r="0" style="opacity:0"/>`;
  // flat, readable copy of the tester-07 screen (the tilted monitor is too small to read)
  const [lx, ly] = P(-2, 7.85, 4.6);
  s += `<polyline class="x33-lead" points="${f(lx)},${f(ly)} ${FPN.x - 14},${f(ly)} ${FPN.x - 14},${FPN.y + 15} ${FPN.x},${FPN.y + 15}"/>`;
  s += `<g id="x33flat" class="x33-fp"><rect class="fr" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="${FPN.h}" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="30" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y + 20}" width="${FPN.w}" height="10"/>
    ${[0, 1, 2].map(i => `<circle cx="${FPN.x + 14 + i * 14}" cy="${FPN.y + 15}" r="4.2" class="dot d${i}"/>`).join('')}<text class="ttl" x="${FPN.x + 58}" y="${FPN.y + 19.5}">จอของ tester-07 (ขยายให้อ่าน)</text>
    <g id="x33fpt"></g><g id="x33fpl"></g><rect id="x33fph" class="hl" x="${FPN.x - 3}" y="${FPN.y - 3}" width="${FPN.w + 6}" height="${FPN.h + 6}" rx="8"/></g>`;
  return s;
}
/* ---------- monitor text ---------- */
let MON = {tabs: ['tester-07'], cur: 0, lines: []};
const FPN = {x: 656, y: 14, w: 378, h: 582, lh: 21, cols: 39};
function flat(api) {
  const t = api.q('#x33fpt'), g = api.q('#x33fpl'); if (!t || !g) return;
  const multi = MON.tabs.length > 1, top = FPN.y + 30 + (multi ? 30 : 0);
  t.innerHTML = multi ? `<rect class="tabs" x="${FPN.x}" y="${FPN.y + 30}" width="${FPN.w}" height="30"/>` + MON.tabs.map((n, i) => { const w = (FPN.w - 16) / MON.tabs.length, x = FPN.x + 8 + i * w; return `<rect class="tb ${i === MON.cur ? 'on' : ''}" x="${x.toFixed(1)}" y="${FPN.y + 33}" width="${(w - 4).toFixed(1)}" height="25" rx="3"/><text class="tab ${i === MON.cur ? 'on' : ''}" x="${(x + 8).toFixed(1)}" y="${FPN.y + 50}">${E(n)}</text>`; }).join('') : '';
  const rows = [];
  for (const [c, s] of MON.lines) { const str = String(s || ''); if (!str) { rows.push([c, '']); continue; } for (let i = 0; i < str.length; i += FPN.cols) rows.push([c, str.slice(i, i + FPN.cols)]); }
  const fit = Math.floor((FPN.y + FPN.h - top - 12) / FPN.lh), show = rows.slice(-fit);
  g.innerHTML = show.map(([c, s], i) => { const ps = c === 'p' ? s.match(/^(\S+[$#])( .*)?$/) : null; return `<text class="${c}" x="${FPN.x + 12}" y="${(top + 20 + i * FPN.lh).toFixed(1)}">${ps ? `<tspan class="p">${E(ps[1])}</tspan><tspan class="c">${E(ps[2] || '')}</tspan>` : E(s)}</text>`; }).join('');
  const h = api.q('#x33fph'); if (h) { h.style.opacity = 1; clearTimeout(flat.t); flat.t = setTimeout(() => { h.style.opacity = 0; }, 700); }
}
function screen(api) {
  flat(api);
  const g = api.q('#x33mon'); if (!g) return;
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
function glow(api, keys) { const ks = [].concat(keys || []); api.qa('.x33-o').forEach(g => g.classList.toggle('on', ks.includes(g.dataset.k))); }
function cabs(api, on, off = []) { api.qa('.x33-cab').forEach(c => { c.classList.toggle('hot', on.includes(c.dataset.c)); c.classList.toggle('off', off.includes(c.dataset.s)); }); }
function chipAt(api, k, t, cls) { const [x, y] = Array.isArray(k) ? I.P(...k) : sxy(k); api.chip(x - 40, y - 26, t, cls); }
function ring(api, k) { const r = api.q('#x33ring'); if (!k) { r.style.opacity = 0; RING = null; return; } RING = Array.isArray(k) ? I.P(...k) : sxy(k); r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); }
let RING = null;
function token(api, n, label, cls = '') { const g = api.q('#x33pk' + n); g.querySelector('text').textContent = label; g.setAttribute('class', 'x33-pk ' + cls); g.style.opacity = 1; const w = Math.max(56, label.length * 7.2 + 14); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); return g; }
function hideTokens(api) { api.qa('.x33-pk').forEach(g => { g.style.opacity = 0; }); }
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
  if (o.bounce) { g.setAttribute('class', 'x33-pk bad'); g.querySelector('text').textContent = o.bounce; await api.sleep(500); await api.along(g, pts.slice().reverse(), (o.ms || 1500) * .7, true); }
  if (!o.keep) g.style.opacity = 0;
  return g;
}
const fire = p => { p && p.catch && p.catch(() => {}); };
/* ---------- motion that follows the teacher ---------- */
let NOW = -1, FOCUS = [], LIVE = [], BLINK = [];
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function setFocus(api, ks) { api.qa('.x33-o').forEach(g => { g.style.opacity = ''; }); FOCUS = [].concat(ks || []); }
function fxFrame(api, ph) {
  api.qa('.x33-flow').forEach(fl => { const on = LIVE.includes(fl.dataset.c) && !fl.previousElementSibling.classList.contains('off'); fl.style.opacity = on ? .95 : 0; if (on) fl.style.strokeDashoffset = (-ph * 48).toFixed(1); });
  const q = ph % 1;
  api.qa('[data-led]').forEach((l, i) => { if (l.classList.contains('off') || l.classList.contains('red')) return; const b = BLINK.includes(l.dataset.led) ? Math.sin((ph * 6 + i * 1.7)) > 0 : Math.sin(ph * 2.2 + i * 2.1) > -.6; l.style.opacity = b ? 1 : .25; });
  const pc = api.q('#x33pcled'); if (pc) pc.style.opacity = q < .5 ? 1 : .4;
  const r = api.q('#x33ring'); if (r && RING) { r.setAttribute('r', (8 + 16 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
  if (FOCUS.length) api.qa('.x33-o').forEach(g => { if (FOCUS.includes(g.dataset.k)) g.style.opacity = (.45 + .55 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
}
async function ambient(api, st) {
  let n = 0;
  for (;;) { await api.tween(1000, e => fxFrame(api, n + e)); n++; if (st.done && !talking()) break; }
  setFocus(api, []); fxFrame(api, 0); api.qa('.x33-flow').forEach(fl => { fl.style.opacity = 0; }); ring(api, null);
}
/* a short loop for lab mode and cards (no teacher running) */
function pulse(api, ms = 3000) { fire(api.tween(ms, e => fxFrame(api, e * ms / 1000))); }
async function playWith(api, script) {
  const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
  try { await script(); } finally { st.done = true; }
  await amb;
}
/* ---------- terminal card ---------- */
const txLine = t => t[0] === 'p' ? `<div><span class="x33-p">${E(t[1])}</span> <span class="x33-c">${E(t[2])}</span></div>` : `<div class="x33-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(tx, ps, h = 200, quick = [], tabs) {
  return `<div class="x33-term" style="height:${h}px">${tabs ? `<div class="x33-tabs">${tabs.map((t, i) => `<button data-tab="${i}" class="${t.on ? 'on' : ''}">${E(t.n)}</button>`).join('')}</div>` : ''}<div class="x33-out" id="x33out">${tx.map(txLine).join('')}</div>
  <label class="x33-in"><span id="x33ps">${E(ps)}</span><input id="x33cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x33-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}</div>` : ''}`;
}
function termScroll() { const o = document.getElementById('x33out'); if (o) o.scrollTop = o.scrollHeight; }
function wireTerm(api, onCmd, onOther) {
  api.A.onkeydown = e => { if (e.target.id !== 'x33cmd' || e.key !== 'Enter') return; const v = e.target.value; e.target.value = ''; onCmd(v); };
  api.A.onclick = e => { const b = e.target.closest('[data-cmd]'); if (b) { onCmd(b.dataset.cmd); return; } onOther && onOther(e); };
  api.A.oninput = null; api.A.onchange = null;
}
const codeHTML = rows => `<div class="x33-code">${rows.map(([c, t]) => c ? `<span class="${c}">${E(t)}</span>` : E(t)).join('')}</div>`;

/* ---------- b3-3: ssh keys, ~/.ssh/config and the host key (สรุป Linux หน้า 3) ---------- */
const PS = {t: 'tdev@tester-07:~$', c: 'admin@sw800:~$'};
const CFG0 = 'Host sw800\n  HostName 10.0.7.12\n  User admin\n  ServerAliveInterval 15\nHost sw800-bmc\n  HostName 10.0.7.13\n  User root\nHost *\n  ConnectTimeout 5';
const CFG_STAR = 'Host *\n  User root\nHost sw800\n  HostName 10.0.7.12\n  User admin\nHost sw800-bmc\n  HostName 10.0.7.13\n  User root';
const CFG_TYPO = 'Host sw800\n  HostName 10.0.7.12\n  hostnme 10.0.7.12\n  User admin\nHost *\n  ConnectTimeout 5';
/* real ssh config resolution: read top to bottom, the first value found for each option wins, an unknown option stops ssh */
const KNOWN = ['host', 'hostname', 'user', 'port', 'serveraliveinterval', 'connecttimeout', 'identityfile', 'stricthostkeychecking', 'userknownhostsfile'];
const gmatch = (p, s) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(s);
function sshG(text, alias) {
  const lines = text.split('\n'), out = {}, from = {}; let on = true;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim(); if (!l || l.startsWith('#')) continue;
    const m = l.match(/^(\S+?)(?:\s*=\s*|\s+)(.*)$/); const kw = (m ? m[1] : l).toLowerCase(), val = m ? m[2].trim() : '';
    if (!KNOWN.includes(kw)) return {err: `/home/tdev/.ssh/config: line ${i + 1}: Bad configuration option: ${kw}`};
    if (kw === 'host') { on = val.split(/\s+/).some(p => gmatch(p, alias)); continue; }
    if (on && !(kw in out)) { out[kw] = val; from[kw] = i + 1; }
  }
  return {user: out.user || 'tdev', hostname: out.hostname || alias, port: out.port || '22', connecttimeout: out.connecttimeout || 'none', from};
}
/* real permission arithmetic: r=4 w=2 x=1 for owner, group, other; ssh refuses a private key that group or other can touch */
const BITS = ['r', 'w', 'x'];
let PERM = [6, 4, 4];
const permStr = p => p.map(d => BITS.map((b, i) => d & (4 >> i) ? b : '-').join('')).join('');
const keyOk = p => p[1] === 0 && p[2] === 0 && (p[0] & 4);
/* ---------- step 1: make and copy the key ---------- */
let K = {made: false, copied: false, pass: false, lost: false, ask: false, tx: []};
function k1Run(api, c) {
  const t = K.tx;
  if (c === 'keygen') {
    t.push(['p', PS.t, 'ssh-keygen -t ed25519 -C tester-07']);
    if (K.made) { t.push(['k', '/home/tdev/.ssh/id_ed25519 already exists.']); t.push(['k', 'Overwrite (y/n)?']); K.ask = true; }
    else { K.made = true; t.push(['o', 'Generating public/private ed25519 key pair.']); t.push(['o', 'Enter passphrase (empty for no passphrase): ' + (K.pass ? '****' : '')]); t.push(['o', 'The key fingerprint is:']); t.push(['o', 'SHA256:Qm3v8kR0bZ7pYx2nT4wL9cJ1eH6uA5sD0fG8iK2oP4E tester-07']); fire(keyAnim(api, 'make')); }
  } else if (c === 'y' || c === 'n') {
    if (!K.ask) return; K.ask = false; t.push(['p', '', c]);
    if (c === 'y') { K.lost = true; K.copied = false; t.push(['e', '# กุญแจเก่าหายแล้ว ทุกเครื่องที่เคยฝาก .pub เก่าไว้จะไม่รับกุญแจใหม่ สถานีที่ใช้กุญแจนี้ล้มทั้งไลน์']); fire(keyAnim(api, 'lost')); }
    else t.push(['n', '# ตอบ n กุญแจเดิมยังอยู่ ถูกต้องแล้ว']);
  } else if (c === 'copy') {
    t.push(['p', PS.t, 'ssh-copy-id admin@10.0.7.12']);
    if (!K.made) { t.push(['e', '/usr/bin/ssh-copy-id: ERROR: No identities found']); return; }
    t.push(['o', "admin@10.0.7.12's password:"]); t.push(['k', 'Number of key(s) added: 1']); K.copied = true; K.lost = false; fire(keyAnim(api, 'copy'));
  } else if (c === 'ssh') {
    t.push(['p', PS.t, 'ssh admin@10.0.7.12']);
    if (K.copied && K.pass) { t.push(['k', "Enter passphrase for key '/home/tdev/.ssh/id_ed25519':"]); t.push(['n', '# สคริปต์ติดอยู่ตรงนี้ เพราะไม่มีใครพิมพ์ passphrase ให้']); fire(trip(api, 0, 'ssh', 'mgmt', {frac: .1, bounce: 'ติดถามรหัส'})); }
    else if (K.copied) { t.push(['p', PS.c, '']); t.push(['n', '# เข้าได้เลย ไม่ถามรหัส']); fire(keyAnim(api, 'login')); }
    else { t.push(['o', "admin@10.0.7.12's password:"]); t.push(['n', '# ยังถามรหัสอยู่ เพราะ SW-800 ยังไม่มี .pub ของเรา']); fire(trip(api, 0, 'ssh', 'mgmt', {bounce: 'password:'})); }
  }
}
async function keyAnim(api, w) {
  if (w === 'make') { glow(api, ['tester']); ring(api, 'tester'); chipAt(api, 'tester', 'id_ed25519 (ลับ 600) + id_ed25519.pub'); const g = token(api, 1, 'กุญแจลับ', 'sec'); api.at(g, sxy('tester')); await api.sleep(1600); g.style.opacity = 0; }
  if (w === 'copy') { LIVE = ['mgmt']; cabs(api, ['mgmt']); await trip(api, 0, 'id_ed25519.pub', 'mgmt', {cls: 'key', ms: 1800}); glow(api, ['cpu']); ring(api, 'cpu'); chipAt(api, 'cpu', 'authorized_keys มีป้าย tester-07'); }
  if (w === 'login') { await trip(api, 0, 'ssh + กุญแจ', 'mgmt', {cls: 'key', ms: 1400}); await trip(api, 0, 'admin@sw800', 'mgmt', {cls: 'ok', back: true, ms: 1200}); }
  if (w === 'lost') { glow(api, ['tester']); ring(api, 'tester'); chipAt(api, 'tester', 'ตอบ y = กุญแจเก่าหาย สถานีล้ม', 'bad'); }
}
function card0(api) {
  api.cardA('สร้างกุญแจแล้วฝากไว้', 'กดตามลำดับ', `<div class="x33-term" style="height:200px"><div class="x33-out" id="x33out">${K.tx.map(txLine).join('') || `<div><span class="x33-p">${E(PS.t)}</span></div>`}</div></div>
    <div class="x33-quick"><button data-c="keygen">ssh-keygen -t ed25519 -C tester-07</button><button data-c="copy">ssh-copy-id admin@10.0.7.12</button><button data-c="ssh">ssh admin@10.0.7.12</button>${K.ask ? '<button data-c="y">y</button><button data-c="n">n</button>' : ''}
    <label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" id="x33pass" ${K.pass ? 'checked' : ''}>ตั้ง passphrase</label><button data-c="r">เริ่มใหม่</button></div>`);
  termScroll();
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; if (b.dataset.c === 'r') { K = {made: false, copied: false, pass: false, lost: false, ask: false, tx: []}; } else k1Run(api, b.dataset.c); card0(api); fileCard(api); pulse(api, 2600); };
  api.A.onchange = e => { if (e.target.id === 'x33pass') { K.pass = e.target.checked; fileCard(api); } };
  api.A.onkeydown = api.A.oninput = null;
}
function fileCard(api) {
  const row = (f, w, p, has) => `<tr><td><code>${E(f)}</code></td><td>${E(w)}</td><td>${E(p)}</td><td>${has ? api.res('มี', 'ok') : api.res('ยังไม่มี', 'may')}</td></tr>`;
  api.cardB('ไฟล์กุญแจอยู่ที่ไหน', K.copied ? 'ssh ด้วยกุญแจได้' : 'ยังต้องพิมพ์รหัส', `<div class="mes"><table><thead><tr><th>ไฟล์</th><th>อยู่ที่</th><th>สิทธิ์</th><th>ตอนนี้</th></tr></thead><tbody>
    ${row('id_ed25519', 'tester-07', '600 ห้ามออกจากเครื่อง', K.made)}${row('id_ed25519.pub', 'tester-07', '644 แจกได้', K.made)}${row('authorized_keys', 'SW-800 (admin)', '600', K.copied)}${row('known_hosts', 'tester-07', '644', true)}</tbody></table></div>
    <p class="x33-note">${K.pass ? 'ตั้ง passphrase ไว้ สคริปต์จะติดถามรหัส กุญแจของสถานีจึงมักเว้นว่าง แต่จะยอมให้ว่างหรือไม่เป็นนโยบายของไลน์ ให้ถามพี่' : 'ป้าย -C tester-07 ทำให้คนที่เปิด authorized_keys รู้ว่ากุญแจนี้มาจากเครื่องไหน'}</p>`);
}
/* ---------- step 2: why the key is refused ---------- */
let WHO = 'admin', WIPE = false;
function card1(api) {
  const ok = keyOk(PERM), num = PERM.join(''), acc = ok && WHO === 'admin' && !WIPE;
  api.cardA('สิทธิ์ของ id_ed25519', 'ติ๊กแล้วดูว่า ssh ยอมไหม', `<div class="x33-perm">${['เจ้าของ', 'กลุ่ม', 'คนอื่น'].map((n, s) => `<span><b>${BITS.map((b, i) => `<label><input type="checkbox" data-s="${s}" data-b="${4 >> i}" ${PERM[s] & (4 >> i) ? 'checked' : ''}>${b}</label>`).join('')}</b><small>${n} = ${PERM[s]}</small></span>`).join('')}</div>
    <div class="x33-row"><label>ssh เข้าเป็น <select id="x33who"><option ${WHO === 'admin' ? 'selected' : ''}>admin</option><option ${WHO === 'root' ? 'selected' : ''}>root</option></select></label>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="x33wipe" ${WIPE ? 'checked' : ''}>เพิ่งลง SONiC ใหม่</label></div>
    ${codeHTML([['p', PS.t + ' '], ['', 'ls -l ~/.ssh/id_ed25519\n'], ['', `-${permStr(PERM)} 1 tdev tdev 411 Dec  3 08:00 id_ed25519\n`], ['p', PS.t + ' '], ['', 'ssh sw800\n'],
      ...(ok ? [] : [['e', `Permissions 0${num} for '/home/tdev/.ssh/id_ed25519' are too open.\n`], ['e', 'This private key will be ignored.\n']]),
      acc ? ['p', PS.c + '\n'] : ['k', `${WHO}@10.0.7.12's password:\n`]])}
    <p class="x33-note">${api.res(acc ? 'เข้าได้ด้วยกุญแจ' : 'ยังถามรหัส', acc ? 'ok' : 'bad')} ${E(!ok ? `สิทธิ์ ${num} ทำให้${PERM[1] || PERM[2] ? 'คนอื่นเปิดไฟล์ลับได้' : 'เจ้าของอ่านไฟล์ไม่ได้'} ssh จึงไม่ใช้กุญแจนี้ แก้ด้วย chmod 600` : WHO !== 'admin' ? 'กุญแจฝากไว้ที่ admin แต่เข้าเป็น root ซึ่ง authorized_keys ไม่มีกุญแจเรา' : WIPE ? 'ลงระบบใหม่แล้วโฟลเดอร์ home มักหาย กุญแจที่ฝากไว้จึงหายตาม ต้อง ssh-copy-id ใหม่' : 'สิทธิ์ 600 ถูกต้อง ฝากไว้ถูก user และกุญแจยังอยู่')}</p>`);
  api.A.onchange = e => {
    const t = e.target;
    if (t.dataset.s != null) { const s = +t.dataset.s, b = +t.dataset.b; PERM[s] = t.checked ? PERM[s] | b : PERM[s] & ~b; }
    else if (t.id === 'x33who') WHO = t.value; else if (t.id === 'x33wipe') WIPE = t.checked; else return;
    card1(api); const acc2 = keyOk(PERM) && WHO === 'admin' && !WIPE;
    fire(trip(api, 0, 'ssh + กุญแจ', 'mgmt', acc2 ? {cls: 'key', ms: 1300} : {cls: 'key', ms: 1300, frac: keyOk(PERM) ? .97 : .08, bounce: 'password:'})); pulse(api, 2400);
  };
  api.A.onclick = api.A.onkeydown = api.A.oninput = null;
}
function permCard(api) {
  api.cardB('ไฟล์และสิทธิ์ที่ควรเป็น', 'ตามหนังสือ', `<div class="mes"><table><thead><tr><th>ไฟล์</th><th>อยู่ที่</th><th>สิทธิ์</th></tr></thead><tbody>
    <tr><td><code>id_ed25519</code></td><td>tester-07</td><td>600</td></tr><tr><td><code>id_ed25519.pub</code></td><td>tester-07</td><td>644</td></tr>
    <tr><td><code>authorized_keys</code></td><td>SW-800, BMC</td><td>600</td></tr><tr><td><code>known_hosts</code></td><td>tester-07</td><td>644</td></tr></tbody></table></div>
    <p class="x33-note">r = 4, w = 2, x = 1 รวมกันเป็นเลขหนึ่งหลักต่อหนึ่งชุด เช่น rw- = 6 และ r-- = 4 จึงได้ 644 หรือ 600</p>`);
}
/* ---------- step 3: ~/.ssh/config ---------- */
let CFG = CFG0, ALIAS = 'sw800';
function card2(api) {
  const g = sshG(CFG, ALIAS);
  api.cardA('~/.ssh/config บน tester-07', 'แก้ไฟล์แล้วดู ssh -G', `<div class="x33-quick" style="padding-bottom:0"><button data-p="ok">ตามหนังสือ</button><button data-p="star">Host * ไว้บนสุด</button><button data-p="typo">พิมพ์ผิด hostnme</button></div>
    <div class="x33-cfg"><textarea id="x33cfg" rows="9" spellcheck="false" autocapitalize="off">${E(CFG)}</textarea></div>
    <div class="x33-row"><label>ssh -G <select id="x33al">${['sw800', 'sw800-bmc', 'sw80'].map(a => `<option ${a === ALIAS ? 'selected' : ''}>${a}</option>`).join('')}</select></label></div>
    <div id="x33go">${gOut(api, g)}</div>`);
  api.A.oninput = e => { if (e.target.id !== 'x33cfg') return; CFG = e.target.value; document.getElementById('x33go').innerHTML = gOut(api, sshG(CFG, ALIAS)); cfgShow(api); };
  api.A.onchange = e => { if (e.target.id === 'x33al') { ALIAS = e.target.value; document.getElementById('x33go').innerHTML = gOut(api, sshG(CFG, ALIAS)); cfgShow(api); } };
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; CFG = {ok: CFG0, star: CFG_STAR, typo: CFG_TYPO}[b.dataset.p]; card2(api); cfgShow(api); };
  api.A.onkeydown = null;
}
function gOut(api, g) {
  if (g.err) return codeHTML([['p', PS.t + ' '], ['', `ssh -G ${ALIAS} | grep -E '^(user|hostname) '\n`], ['e', g.err + '\n'], ['e', '/home/tdev/.ssh/config: terminating, 1 bad configuration options\n']]) + `<p class="x33-note">${api.res('ssh หยุดทุกเครื่อง', 'bad')} ผิดหนึ่งคำ ssh ไม่ทำงานกับเครื่องไหนเลย</p>`;
  const bad = ALIAS === 'sw800' && g.user !== 'admin';
  return codeHTML([['p', PS.t + ' '], ['', `ssh -G ${ALIAS} | grep -E '^(user|hostname) '\n`], [bad ? 'e' : 'k', `user ${g.user}\n`], ['k', `hostname ${g.hostname}\n`]]) +
    `<p class="x33-note">${bad ? `${api.res('เข้าผิด user', 'bad')} ค่า User ${E(g.user)} มาจากบรรทัด ${g.from.user} ซึ่งเจอก่อน ค่าแรกที่เจอชนะ Host * จึงต้องอยู่ท้ายไฟล์` : g.hostname === ALIAS ? `${api.res('ไม่มีชื่อเล่นนี้', 'may')} ssh จะลองหาชื่อ ${E(ALIAS)} จาก DNS ซึ่งมักหาไม่เจอ` : `${api.res('ชี้ถูกเครื่อง', 'ok')} user มาจากบรรทัด ${g.from.user || '-'} และ hostname มาจากบรรทัด ${g.from.hostname}`}</p>`;
}
function cfgShow(api) {
  const g = sshG(CFG, ALIAS);
  if (g.err) { glow(api, ['tester']); ring(api, 'tester'); chipAt(api, 'tester', 'config ผิด ssh หยุดทุกเครื่อง', 'bad'); }
  else { const k = g.hostname === '10.0.7.13' ? 'bmc' : g.hostname === '10.0.7.12' ? 'cpu' : 'tester'; glow(api, [k]); ring(api, k); chipAt(api, k, `${g.user}@${g.hostname}`, g.user === 'root' && ALIAS === 'sw800' ? 'bad' : ''); }
  pulse(api, 2000);
}
function cfgCard(api) {
  api.cardB('แต่ละบรรทัดทำอะไร', 'ตัวอย่างจากหนังสือ', `<div class="mes"><table><thead><tr><th>#</th><th>บรรทัด</th><th>ความหมาย</th></tr></thead><tbody>${[['Host sw800', 'ชื่อเล่นที่เราพิมพ์'], ['HostName 10.0.7.12', 'IP จริงของช่อง MGMT'], ['User admin', 'ไม่ต้องพิมพ์ admin@ อีก'], ['ServerAliveInterval 15', 'กันหลุดตอนรอนาน'], ['Host sw800-bmc', 'BMC คนละ IP คนละ user'], ['Host *', 'ค่ากลางทุกเครื่อง ไว้ท้ายไฟล์'], ['ConnectTimeout 5', 'สคริปต์ไม่ค้าง']].map((r, i) => `<tr><td>${i + 1}</td><td><code>${E(r[0])}</code></td><td>${E(r[1])}</td></tr>`).join('')}</tbody></table></div>`);
}
/* ---------- step 4: host key ---------- */
const FP = {A: 'SHA256:7hK2pQx9…', B: 'SHA256:Xp4cV7nB…', C: 'SHA256:Lm8sQ2wD…'};
let HK = {kh: 'A', dut: 'A', shk: 'ask', tx: [], unit: 11};
const SHK = {ask: ['ถาม yes/no', 'ไม่ยอมเข้า'], 'accept-new': ['จดให้เอง', 'ไม่ยอมเข้า'], yes: ['ไม่ยอมเข้า', 'ไม่ยอมเข้า'], no: ['จดให้เอง', 'ยอมเข้า']};
function hkSsh(api) {
  const t = HK.tx; t.push(['p', PS.t, 'ssh sw800']);
  const fresh = !HK.kh, same = HK.kh === HK.dut;
  if (same) { t.push(['p', PS.c, '']); fire(trip(api, 0, 'key ' + HK.dut, 'mgmt', {cls: 'ok', back: true, ms: 1300})); return 'in'; }
  if (fresh) {
    if (HK.shk === 'ask') { t.push(['o', "The authenticity of host '10.0.7.12 (10.0.7.12)' can't be established."]); t.push(['o', 'ED25519 key fingerprint is: ' + FP[HK.dut]]); t.push(['k', 'Are you sure you want to continue connecting (yes/no/[fingerprint])?']); HK.ask = true; fire(trip(api, 0, 'key ' + HK.dut, 'mgmt', {back: true, cls: 'key', ms: 1300})); return 'ask'; }
    if (HK.shk === 'yes') { t.push(['e', 'No ED25519 host key is known for 10.0.7.12 and you have requested strict checking.']); t.push(['e', 'Host key verification failed.']); fire(trip(api, 0, 'key ' + HK.dut, 'mgmt', {back: true, cls: 'bad', ms: 1300})); return 'fail'; }
    t.push(['o', "Warning: Permanently added '10.0.7.12' (ED25519) to the list of known hosts."]); HK.kh = HK.dut; t.push(['p', PS.c, '']); fire(trip(api, 0, 'key ' + HK.dut, 'mgmt', {back: true, cls: 'ok', ms: 1300})); return 'in';
  }
  if (HK.shk === 'no') { t.push(['k', '# StrictHostKeyChecking no ยอมเข้าแม้ลายนิ้วมือเปลี่ยน การกันคนดักกลางทางถูกปิดไปแล้ว']); t.push(['p', PS.c, '']); fire(trip(api, 0, 'key ' + HK.dut, 'mgmt', {back: true, cls: 'ok', ms: 1300})); return 'in'; }
  ['@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@', '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @', '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@'].forEach(l => t.push(['e', l]));
  t.push(['o', 'It is also possible that a host key has just been changed.']); t.push(['o', 'Offending ED25519 key in /home/tdev/.ssh/known_hosts:12']); t.push(['e', 'Host key verification failed.']);
  fire(trip(api, 0, 'key ' + HK.dut + ' ≠ ' + HK.kh, 'mgmt', {back: true, cls: 'bad', ms: 1400})); return 'warn';
}
function card3(api) {
  api.cardA('known_hosts กับ DUT ที่เปลี่ยน', 'กดตามลำดับ', `<div class="x33-term" style="height:200px"><div class="x33-out" id="x33out">${HK.tx.map(txLine).join('') || `<div><span class="x33-p">${E(PS.t)}</span></div>`}</div></div>
    <div class="x33-quick"><button data-c="swap">เปลี่ยน DUT เป็นตัวที่ ${HK.unit === 11 ? 12 : 11}</button><button data-c="re">ลง SONiC ใหม่บนตัวเดิม</button><button data-c="ssh">ssh sw800</button>${HK.ask ? '<button data-c="yes">yes</button>' : ''}<button data-c="R">ssh-keygen -R 10.0.7.12</button>
    <label style="font-size:14px">StrictHostKeyChecking <select id="x33shk">${Object.keys(SHK).map(k => `<option ${k === HK.shk ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>`);
  termScroll();
  api.A.onclick = e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c, t = HK.tx;
    if (c === 'swap') { HK.unit = HK.unit === 11 ? 12 : 11; HK.dut = HK.dut === 'B' ? 'A' : 'B'; t.push(['n', `# ถอดตัวเดิมออก ใส่ SW-800 ตัวที่ ${HK.unit} ได้ IP 10.0.7.12 เหมือนเดิม แต่ host key เป็น ${HK.dut}`]); fire(swapDut(api, HK.unit)); }
    if (c === 're') { HK.dut = HK.dut === 'C' ? 'A' : 'C'; t.push(['n', `# ลง SONiC ใหม่ host key ถูกสร้างใหม่เป็น ${HK.dut}`]); fire(swapDut(api, HK.unit)); }
    if (c === 'ssh') hkSsh(api);
    if (c === 'yes' && HK.ask) { HK.ask = false; t.push(['p', '', 'yes']); t.push(['o', "Warning: Permanently added '10.0.7.12' (ED25519) to the list of known hosts."]); HK.kh = HK.dut; t.push(['p', PS.c, '']); }
    if (c === 'R') { t.push(['p', PS.t, 'ssh-keygen -R 10.0.7.12']); if (HK.kh) { t.push(['o', '# Host 10.0.7.12 found: line 12']); t.push(['o', '/home/tdev/.ssh/known_hosts updated.']); HK.kh = null; } else t.push(['n', '# ไม่มีบรรทัดของ 10.0.7.12 ให้ลบแล้ว']); glow(api, ['tester']); ring(api, 'tester'); }
    if (t.length > 40) t.splice(0, t.length - 40);
    card3(api); hkCard(api); pulse(api, 2600);
  };
  api.A.onchange = e => { if (e.target.id === 'x33shk') { HK.shk = e.target.value; hkCard(api); } };
  api.A.onkeydown = api.A.oninput = null;
}
async function swapDut(api, unit) {
  const els = api.qa('.x33-o[data-k="sw"],.x33-o[data-k="cpu"],.x33-o[data-k="bmc"],.x33-o[data-k="asic"],.x33-o[data-k="front"]');
  await api.tween(500, e => els.forEach(g => { g.style.opacity = (1 - e * .85).toFixed(2); }));
  api.qa('#scene text').forEach(t => { if (/^SW-800 ตัวที่/.test(t.textContent)) t.textContent = 'SW-800 ตัวที่ ' + unit; });
  await api.tween(600, e => els.forEach(g => { g.style.opacity = (.15 + e * .85).toFixed(2); }));
  els.forEach(g => { g.style.opacity = ''; }); chipAt(api, 'sw', `host key = ${HK.dut}`, 'may');
}
function hkCard(api) {
  api.cardB('known_hosts ตอนนี้', HK.kh ? (HK.kh === HK.dut ? 'ตรงกับเครื่อง' : 'ไม่ตรงกับเครื่อง') : 'ยังไม่ได้จด', `<div class="kv" style="padding:8px 16px 0"><div>จดไว้ (บรรทัด 12)</div><div>${HK.kh ? `<code>10.0.7.12 ssh-ed25519 ${E(FP[HK.kh])}</code>` : 'ไม่มี'}</div><div>เครื่องส่งมา</div><div><code>${E(FP[HK.dut])}</code> ${HK.kh && HK.kh !== HK.dut ? api.res('ไม่ตรง', 'bad') : HK.kh ? api.res('ตรง', 'ok') : ''}</div></div>
    <div class="mes"><table><thead><tr><th>ค่า</th><th>เครื่องใหม่</th><th>ลายนิ้วมือเปลี่ยน</th></tr></thead><tbody>${Object.entries(SHK).map(([k, v]) => `<tr class="${k === HK.shk ? 'x33-hit' : ''}"><td><code>${k}</code></td><td>${E(v[0])}</td><td>${E(v[1])}</td></tr>`).join('')}</tbody></table></div>
    <p class="x33-note">ค่า no คู่กับ known_hosts เป็น /dev/null ปิดการกันคนดักกลางทาง ใช้ได้แค่ subnet ของ DUT และเป็นนโยบายของสถานี ให้ถามพี่</p>`);
}
/* ---------- lab: get the script in without a password ---------- */
let LS = null, BUSY = false;
const MISS = [['config', 'แก้คำที่พิมพ์ผิดใน config', 'ssh หยุดทุกเครื่องถ้า config ผิดหนึ่งคำ'], ['star', 'ให้ ssh sw800 เข้าเป็น admin', 'ค่าแรกที่เจอชนะ Host * ต้องอยู่ท้ายไฟล์'], ['hk', 'แก้คำเตือน host key ให้ถูกวิธี', 'ลบเฉพาะบรรทัดของ IP นี้ด้วย -R'], ['perm', 'ให้ ssh ยอมใช้กุญแจลับ', 'กุญแจลับต้องเป็น 600'], ['in', 'ssh sw800 เข้าได้โดยไม่ถามรหัส', 'ผลสุดท้ายที่สคริปต์ต้องการ']];
function labCfg() { return LS.star ? 'Host *\n  User root\n' + (LS.typo ? 'Host sw800\n  hostnme 10.0.7.12\n  User admin' : 'Host sw800\n  HostName 10.0.7.12\n  User admin') + '\nHost sw800-bmc\n  HostName 10.0.7.13\n  User root' : (LS.typo ? 'Host sw800\n  hostnme 10.0.7.12\n  User admin' : 'Host sw800\n  HostName 10.0.7.12\n  User admin') + '\nHost sw800-bmc\n  HostName 10.0.7.13\n  User root\nHost *\n  User root'; }
function labReset() { LS = {typo: true, star: true, kh: 'A', dut: 'B', perm: [6, 4, 4], ask: false, tx: [], done: [], nuked: false}; }
function labExec(api, line) {
  const t = LS.tx, s = line.trim(); if (!s) return; t.push(['p', PS.t, s]);
  const g = sshG(labCfg(), 'sw800');
  if (LS.ask) { LS.ask = false; if (s === 'yes') { LS.kh = LS.dut; t.push(['o', "Warning: Permanently added '10.0.7.12' (ED25519) to the list of known hosts."]); return labAuth(api, g); } t.push(['e', 'Host key verification failed.']); return; }
  if (/^ssh -G sw800/.test(s)) { if (g.err) { t.push(['e', g.err]); t.push(['e', '/home/tdev/.ssh/config: terminating, 1 bad configuration options']); } else { t.push(['k', 'user ' + g.user]); t.push(['k', 'hostname ' + g.hostname]); } return; }
  if (s === 'ssh sw800') {
    if (g.err) { t.push(['e', g.err]); t.push(['e', '/home/tdev/.ssh/config: terminating, 1 bad configuration options']); fire(trip(api, 0, 'ssh', 'mgmt', {frac: .05, bounce: 'config ผิด'})); return; }
    if (LS.kh && LS.kh !== LS.dut) { ['@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@', '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @', '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@'].forEach(l => t.push(['e', l])); t.push(['o', 'Offending ED25519 key in /home/tdev/.ssh/known_hosts:12']); t.push(['e', 'Host key verification failed.']); fire(trip(api, 0, 'key B ≠ A', 'mgmt', {back: true, cls: 'bad'})); return; }
    if (!LS.kh) { t.push(['o', "The authenticity of host '10.0.7.12 (10.0.7.12)' can't be established."]); t.push(['k', 'Are you sure you want to continue connecting (yes/no/[fingerprint])?']); LS.ask = true; fire(trip(api, 0, 'key B', 'mgmt', {back: true, cls: 'key'})); return; }
    return labAuth(api, g);
  }
  let m;
  if ((m = s.match(/^chmod ([0-7]{3}) ~?\/?(?:home\/tdev\/)?\.ssh\/id_ed25519$/))) { LS.perm = [...m[1]].map(Number); return; }
  if (s === 'ls -l ~/.ssh') { t.push(['o', `-${permStr(LS.perm)} 1 tdev tdev  411 id_ed25519`]); t.push(['o', '-rw-r--r-- 1 tdev tdev   97 id_ed25519.pub']); t.push(['o', '-rw-r--r-- 1 tdev tdev 2210 known_hosts']); t.push(['o', '-rw-r--r-- 1 tdev tdev  160 config']); return; }
  if (s === 'cat ~/.ssh/config') { labCfg().split('\n').forEach((l, i) => t.push([/hostnme/.test(l) || (LS.star && i < 2) ? 'k' : 'o', l])); return; }
  if (s === 'ssh-keygen -R 10.0.7.12') { if (LS.kh) { t.push(['o', '# Host 10.0.7.12 found: line 12']); t.push(['o', '/home/tdev/.ssh/known_hosts updated.']); LS.kh = null; } else t.push(['n', '# ไม่มีบรรทัดของ 10.0.7.12 แล้ว']); return; }
  if (s === 'rm ~/.ssh/known_hosts') { LS.kh = null; LS.nuked = true; t.push(['n', '# ลบทั้งไฟล์แล้ว ลายนิ้วมือของ file server และเครื่องอื่นหายไปด้วย ที่ถูกคือลบเฉพาะ IP ของ DUT ด้วย ssh-keygen -R']); return; }
  if (s === 'fix-typo') { LS.typo = false; t.push(['n', '# แก้ hostnme เป็น HostName แล้วบันทึก']); return; }
  if (s === 'fix-star') { LS.star = false; t.push(['n', '# ย้าย Host * ไปท้ายไฟล์แล้วบันทึก']); return; }
  t.push(['e', s.split(' ')[0] + ': บทเรียนนี้จำลองเฉพาะคำสั่งในปุ่มด้านล่าง']);
}
function labAuth(api, g) {
  const t = LS.tx;
  if (!keyOk(LS.perm)) { t.push(['e', `Permissions 0${LS.perm.join('')} for '/home/tdev/.ssh/id_ed25519' are too open.`]); t.push(['e', 'This private key will be ignored.']); t.push(['k', `${g.user}@10.0.7.12's password:`]); t.push(['n', '# สคริปต์ค้างตรงนี้ เพราะไม่มีใครพิมพ์รหัส']); fire(trip(api, 0, 'ssh', 'mgmt', {frac: .97, bounce: 'password:'})); return; }
  if (g.user !== 'admin') { t.push(['k', `${g.user}@10.0.7.12's password:`]); t.push(['n', `# เข้าเป็น ${g.user} แต่กุญแจฝากไว้ที่ admin จึงยังถามรหัส`]); fire(trip(api, 0, 'ssh ' + g.user, 'mgmt', {frac: .97, bounce: 'password:'})); return; }
  t.push(['p', PS.c, '']); t.push(['n', '# เข้าได้เลยโดยไม่ถามรหัส']); LS.inOK = true; fire(trip(api, 0, 'admin@sw800', 'mgmt', {cls: 'ok', ms: 1300}));
}
function labState() {
  const d = []; if (!LS.typo) d.push('config'); if (!LS.star) d.push('star'); if (LS.kh === LS.dut && !LS.nuked) d.push('hk'); if (keyOk(LS.perm)) d.push('perm'); if (LS.inOK) d.push('in'); return d;
}
const LQ = ['ssh sw800', "ssh -G sw800 | grep -E '^(user|hostname) '", 'cat ~/.ssh/config', 'ls -l ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519', 'ssh-keygen -R 10.0.7.12', 'yes', 'rm ~/.ssh/known_hosts'];
function labA(api) {
  api.cardA('เทอร์มินัล tester-07', 'พิมพ์ได้ หรือกดปุ่ม', termHTML(LS.tx, PS.t, 250, LQ) + '<div class="defs" style="padding-top:0"><button data-fix="typo">แก้ config: hostnme เป็น HostName</button><button data-fix="star">แก้ config: ย้าย Host * ไปท้ายไฟล์</button><button data-fix="reset">เริ่มใหม่</button></div>');
  termScroll();
  const go = v => { labExec(api, v); if (LS.tx.length > 80) LS.tx.splice(0, LS.tx.length - 80); labA(api); api.side(labSide()); labMon(api); pulse(api, 2400); const inp = document.getElementById('x33cmd'); inp && inp.focus({preventScroll: true}); };
  wireTerm(api, go, e => { const b = e.target.closest('[data-fix]'); if (!b) return; if (b.dataset.fix === 'reset') { labReset(); labA(api); api.side(labSide()); return; } go('fix-' + b.dataset.fix); });
}
function labMon(api) { MON.lines = LS.tx.slice(-30).map(t => t[0] === 'p' ? ['p', t[1] + ' ' + t[2]] : [t[0] === 'o' ? '' : t[0], t[1]]); screen(api); }
function labSide() {
  const d = labState();
  return `<div class="blk stepc"><h3><i>${d.length}</i>ให้สคริปต์ ssh เข้า SW-800 ได้เอง</h3><p>สถานีนี้มีปัญหาซ่อนอยู่หลายจุด ลองสั่ง <code>ssh sw800</code> แล้วอ่านข้อความทีละบรรทัด แก้ทีละจุดจนเข้าได้โดยไม่ถามรหัส</p></div>
    <div class="blk"><ul class="x33-mis">${MISS.map(([k, t, h], i) => `<li class="${d.includes(k) ? 'ok' : ''}"><i>${d.includes(k) ? '✓' : i + 1}</i><span>${E(t)}<small>${E(h)}</small></span></li>`).join('')}</ul></div>
    ${LS.nuked ? '<div class="blk miss"><h4>ระวัง</h4><ul><li>ลบ <code>known_hosts</code> <b>ทั้งไฟล์</b> ทำให้ลายนิ้วมือของ server อื่นหายด้วย ข้อนี้จึงยังไม่ผ่าน ให้กดเริ่มใหม่แล้วใช้ <code>ssh-keygen -R</code></li></ul></div>' : ''}`;
}
/* ---------- steps ---------- */
const STEPS = [
  {t: 'กุญแจคู่แทนรหัสผ่าน',
    say: ['สคริปต์ทดสอบต้อง ssh เข้า SW-800 วันละหลายร้อยครั้ง และไม่มีใครนั่งพิมพ์รหัสให้ทุกครั้ง เราจึงใช้กุญแจแทนรหัสผ่าน',
      'กุญแจของ ssh มาเป็นคู่ เราสร้างครั้งเดียวบน tester ด้วยคำสั่ง ssh-keygen -t ed25519 และใส่ -C tester-07 เป็นป้ายชื่อ เพื่อให้รู้ว่ากุญแจนี้มาจากเครื่องไหน',
      'ดูที่ tester ไฟล์ id_ed25519 คือกุญแจลับ มีสิทธิ์ 600 และต้องไม่ออกจากเครื่องนี้เลย ส่วนไฟล์ที่ลงท้ายด้วย .pub คือกุญแจสาธารณะซึ่งแจกให้เครื่องอื่นได้',
      'จากนั้นเราสั่ง ssh-copy-id admin แอท 10.0.7.12 ดูป้ายสีเขียวที่วิ่งไปตามสาย mgmt มันคือสำเนาของไฟล์ .pub ที่ไปต่อท้ายไฟล์ authorized_keys บน SW-800',
      'ตอนนี้เราต้องพิมพ์รหัสผ่านอีกครั้งเดียว และนี่คือครั้งสุดท้าย เครื่องจะตอบว่า Number of key(s) added: 1',
      'ครั้งต่อไปที่ ssh เข้าไป เครื่องจะพิสูจน์ตัวเราด้วยกุญแจลับ และให้เข้าได้เลยโดยไม่ถามรหัส',
      'ถ้าตั้ง passphrase ไว้ สคริปต์จะติดอยู่ที่หน้าถามรหัส กุญแจของสถานีจึงมักเว้นว่างไว้ แต่จะยอมให้ว่างหรือไม่เป็นนโยบายของไลน์ ให้ถามพี่',
      'และถ้า ssh-keygen ถามว่า Overwrite ให้ตอบ n เสมอ เพราะถ้าตอบ y กุญแจเก่าจะหาย และสถานีที่ใช้กุญแจนั้นจะล้มทั้งไลน์'],
    p: 'สร้างกุญแจครั้งเดียวด้วย `ssh-keygen -t ed25519 -C tester-07` แล้ว `ssh-copy-id` เอา **.pub ไปต่อท้าย authorized_keys** ของเครื่องปลายทาง หลังจากนั้นสคริปต์ ssh เข้าได้เองโดยไม่ถามรหัส **กุญแจลับ id_ed25519 ห้ามออกจากเครื่อง**',
    photos: [{f: 'patch_cable_rj45.jpg', t: 'สำเนา .pub เดินทางไป SW-800 ผ่านสายแลนเส้นเดียวกับที่ใช้ ssh คือสาย mgmt ที่มีหัว RJ45 แบบนี้'}],
    kv: [['id_ed25519', 'กุญแจลับ สิทธิ์ 600 อยู่บน tester-07 เท่านั้น'], ['id_ed25519.pub', 'กุญแจสาธารณะ สิทธิ์ 644 แจกได้'], ['ssh-copy-id', 'ต่อ .pub ท้าย `authorized_keys` ปลายทาง'], ['passphrase', 'สคริปต์จะติดถามรหัส นโยบายของไลน์ ถามพี่']],
    mis: ['ssh-keygen ถาม `Overwrite (y/n)?` แล้วตอบ y กุญแจเก่าหายและ **สถานีล้มทั้งไลน์** ต้องตอบ **n**', 'ส่งไฟล์ `id_ed25519` (ตัวที่ไม่มี .pub) ทางอีเมล แชต หรือ git ทำให้ **ใครได้ไปก็เข้าได้ทุกเครื่องที่เราเข้าได้**'],
    q: {q: 'ไฟล์ไหนที่ ssh-copy-id ส่งไปไว้บน SW-800', o: ['id_ed25519', 'id_ed25519.pub', 'known_hosts'], a: 1, w: 'ssh-copy-id ส่งเฉพาะกุญแจสาธารณะไปต่อท้าย authorized_keys ส่วนกุญแจลับต้องอยู่บน tester-07 เท่านั้น'}},
  {t: 'กุญแจไม่ผ่าน ดูจากอะไร',
    say: ['บางครั้งเราฝากกุญแจไปแล้ว แต่ ssh ยังถามรหัสผ่านอยู่ แปลว่ากุญแจไม่ผ่าน ซึ่งมีสาเหตุที่เจอบ่อยสามอย่าง',
      'อย่างแรกคือสิทธิ์ของไฟล์กุญแจลับ ดูบนจอ ssh บอกว่า Permissions 0644 are too open และ This private key will be ignored',
      'เลข 644 แปลว่าคนอื่นในเครื่องอ่านไฟล์ลับนี้ได้ ssh จึงไม่ยอมใช้กุญแจนี้เลย วิธีแก้คือ chmod 600 ให้อ่านและเขียนได้แค่เจ้าของ',
      'อย่างที่สองคือฝากกุญแจไว้คนละ user เช่นฝากไว้ที่ admin แต่ ssh เข้าเป็น root เครื่องจึงถามรหัสผ่าน เพราะ authorized_keys ของ root ไม่มีกุญแจของเรา',
      'อย่างที่สามคือเพิ่งลง SONiC หรือ DIAG ใหม่ ซึ่งโฟลเดอร์ home มักหายไป กุญแจที่ฝากไว้จึงหายตามไปด้วย',
      'วิธีเช็กว่ากุญแจไปถึงจริงคือเปิดไฟล์ authorized_keys บนเครื่องปลายทาง แล้วดูว่ามีป้าย tester-07 อยู่หรือไม่'],
    p: 'ssh ยังถาม `password:` แปลว่ากุญแจไม่ผ่าน ให้ดูสามอย่าง คือ **สิทธิ์ของกุญแจลับต้องเป็น 600**, ฝากไว้ถูก user หรือไม่ และเพิ่งลงระบบใหม่จน home หายหรือไม่ แล้วเช็กใน authorized_keys ว่ามีป้าย tester-07',
    kv: [['too open', 'คนอื่นอ่านไฟล์ลับได้ ssh ไม่ใช้กุญแจนี้'], ['แก้', '`chmod 600 ~/.ssh/id_ed25519`'], ['ถาม password ทั้งที่ฝากแล้ว', 'อาจฝากไว้ที่ admin แต่เข้าเป็น root'], ['ลง SONiC หรือ DIAG ใหม่', 'home มักหาย ต้องฝากกุญแจใหม่']],
    mis: ['ส่งไฟล์ `id_ed25519` ตัวที่ไม่มี .pub ให้คนอื่น ทำให้ **ใครได้ไปก็เข้าได้ทุกเครื่องที่เราเข้าได้**', 'เห็น `password:` แล้วพิมพ์รหัสไปเรื่อย ๆ ทั้งที่ควรดู **ข้อความบรรทัดก่อนหน้า** ว่ากุญแจถูกปฏิเสธเพราะอะไร'],
    q: {q: 'ls -l ขึ้นว่า -rw-r--r-- id_ed25519 แล้ว ssh ยังถามรหัส ควรทำอะไร', o: ['chmod 600 ~/.ssh/id_ed25519', 'สร้างกุญแจใหม่ทับ', 'chmod 777 ~/.ssh/id_ed25519'], a: 0, w: 'rw-r--r-- คือ 644 ซึ่งคนอื่นอ่านไฟล์ลับได้ ssh จึงไม่ใช้กุญแจนี้ chmod 600 ทำให้อ่านและเขียนได้แค่เจ้าของ'}},
  {t: '~/.ssh/config ตั้งชื่อเล่น',
    say: ['การพิมพ์ ssh admin แอท 10.0.7.12 ทุกครั้งทั้งยาวและพิมพ์ผิดง่าย เราจึงตั้งชื่อเล่นไว้ในไฟล์ ~/.ssh/config',
      'ดูไฟล์ตัวอย่างในการ์ด บรรทัด Host sw800 คือชื่อเล่นที่เราพิมพ์ HostName คือ IP จริงของช่อง MGMT และ User คือชื่อ user ที่จะใช้ เราจึงพิมพ์แค่ ssh sw800 ก็พอ',
      'บล็อก Host sw800-bmc ชี้ไปที่ BMC ซึ่งมีคนละ IP และคนละ user ส่วน ServerAliveInterval ช่วยกันหลุดตอนรอนาน และ ConnectTimeout ช่วยไม่ให้สคริปต์ค้าง',
      'คำสั่ง scp rsync และ paramiko ที่อ่านไฟล์ config ก็ใช้ชื่อเล่นนี้ได้เหมือนกัน',
      'กฎสำคัญคือ ssh อ่านไฟล์จากบนลงล่าง และค่าแต่ละตัวจะใช้ค่าแรกที่เจอ ถ้าวาง Host ดอกจันที่มี User root ไว้บนสุด ssh sw800 จะเข้าเป็น root ทันที',
      'Host ดอกจันจึงต้องอยู่ท้ายไฟล์เสมอ',
      'ถ้าพิมพ์ผิดแม้แต่คำเดียว เช่นเขียนว่า hostnme ssh จะหยุดทำงานกับทุกเครื่อง ไม่ใช่แค่เครื่องนั้น',
      'แก้ไฟล์เสร็จทุกครั้ง ให้สั่ง ssh -G sw800 ก่อน คำสั่งนี้พิมพ์ค่าที่จะใช้จริงออกมาโดยไม่เชื่อมต่อ เราจึงเช็กได้ว่าชื่อเล่นชี้ถูกเครื่อง'],
    p: '`~/.ssh/config` ตั้งชื่อเล่นให้ DUT และ BMC ssh อ่านจากบนลงล่าง **ค่าแรกที่เจอชนะ** `Host *` จึงต้องอยู่ท้ายไฟล์ ถ้าพิมพ์ผิดหนึ่งคำ ssh หยุดทุกเครื่อง แก้เสร็จให้เช็กด้วย `ssh -G sw800` ซึ่งไม่ได้เชื่อมต่อจริง',
    kv: [['Host', 'ชื่อเล่นที่เราพิมพ์'], ['HostName', 'IP จริง ตัวอย่าง 10.0.7.12'], ['User', 'ไม่ต้องพิมพ์ admin@ อีก'], ['ssh -G ชื่อ', 'พิมพ์ค่าที่จะใช้จริง ไม่เชื่อมต่อ']],
    mis: ['วาง `Host *` ที่มี `User root` ไว้บนสุด ทำให้ **ssh sw800 เข้าเป็น root**', 'แก้ config แล้วปล่อยสถานีรันเลย ถ้าผิดหนึ่งคำ **ssh หยุดทุกเครื่อง** ต้องลอง `ssh -G` ก่อน'],
    q: {q: 'ไฟล์มี Host * กับ User root อยู่บนสุด แล้วตามด้วย Host sw800 กับ User admin ssh sw800 จะเข้าเป็นใคร', o: ['admin', 'root', 'tdev'], a: 1, w: 'ssh ใช้ค่าแรกที่เจอ บรรทัด User root ใต้ Host * ตรงกับทุกชื่อและอยู่ก่อน จึงชนะ User admin ที่อยู่ข้างล่าง'}},
  {t: 'เปลี่ยน DUT แล้ว host key เตือน',
    say: ['ทุกเครื่องที่รัน ssh มีลายนิ้วมือของตัวเองเรียกว่า host key ครั้งแรกที่เรา ssh เข้าไป tester จะจดลายนิ้วมือนี้ไว้ในไฟล์ known_hosts',
      'ดูภาพ ตอนเช้า SW-800 ตัวที่ 11 อยู่บนโต๊ะ เรา ssh เข้า 10.0.7.12 และตอบ yes ทำให้ known_hosts จดไว้ว่า IP นี้มีลายนิ้วมือ A',
      'IP ของช่อง MGMT ผูกกับตำแหน่งบนสถานี ไม่ได้ผูกกับตัวเครื่อง ตอนบ่ายเราเปลี่ยนเป็นตัวที่ 12 ซึ่งได้ IP เดิม แต่ส่งลายนิ้วมือ B มา',
      'A ไม่ตรงกับ B ssh จึงขึ้นกรอบเครื่องหมายแอทยาว ๆ ว่า REMOTE HOST IDENTIFICATION HAS CHANGED แล้วไม่ยอมเข้า โดยยังไม่ได้ส่งรหัสอะไรไปเลย',
      'บรรทัด Offending key บอกเลขบรรทัดใน known_hosts ที่ไม่ตรง ในตัวอย่างคือบรรทัด 12',
      'วิธีแก้คือ ssh-keygen -R 10.0.7.12 ซึ่งลบเฉพาะบรรทัดของ IP นี้ แล้ว ssh ใหม่และตอบ yes เพื่อจดลายนิ้วมือ B',
      'host key ยังถูกสร้างใหม่ทุกครั้งที่ลง SONiC หรือ DIAG ดังนั้นเครื่องเดิมที่เพิ่งลงใหม่ก็จะเจอคำเตือนนี้เหมือนกัน',
      'แต่ถ้าคำเตือนนี้ขึ้นกับเครื่องที่ไม่มีใครเปลี่ยน เช่น file server ของไลน์ อย่าลบเอง เพราะอาจเป็นการดักกลางทางจริง ให้แจ้งพี่หรือ IT'],
    p: 'IP ของช่อง MGMT **ผูกกับตำแหน่งบนสถานี ไม่ใช่ตัวเครื่อง** เปลี่ยน DUT หรือลงระบบใหม่จึงได้ host key ใหม่ และ ssh ขึ้นเตือน @@@ ให้แก้ด้วย `ssh-keygen -R 10.0.7.12` แล้วตอบ yes ใหม่ แต่ถ้าเตือนกับเครื่องที่ไม่มีใครเปลี่ยน ให้แจ้งพี่หรือ IT',
    photos: [{f: 'server_rack.jpg', t: 'เครื่องในแร็กแบบนี้ เช่น file server ของไลน์ ไม่ได้ถูกถอดเปลี่ยนบ่อย ถ้า ssh เตือนว่า host key เปลี่ยน อย่าลบบรรทัดเอง ให้แจ้งพี่หรือ IT'}],
    kv: [['known_hosts', 'ลายนิ้วมือของเครื่องที่เคยเข้า อยู่บน tester-07'], ['ssh-keygen -R IP', 'ลบเฉพาะบรรทัดของ IP นั้น'], ['พอร์ตอื่นที่ไม่ใช่ 22', '`ssh-keygen -R "[10.0.7.250]:2012"`'], ['StrictHostKeyChecking', 'ค่าเริ่มต้น `ask` ถามเครื่องใหม่ ไม่ยอมเข้าถ้าเปลี่ยน']],
    mis: ['ลบ `known_hosts` **ทั้งไฟล์** ทำให้ลายนิ้วมือของ server อื่นหายด้วย ให้ลบเฉพาะ IP ของ DUT ด้วย `-R`', 'เข้าผ่านพอร์ตที่ไม่ใช่ 22 แต่ลบด้วย IP เปล่า ๆ ต้องเขียน `ssh-keygen -R "[10.0.7.250]:2012"`'],
    q: {q: 'เปลี่ยน DUT บนโต๊ะเดิมแล้ว ssh ขึ้น REMOTE HOST IDENTIFICATION HAS CHANGED ควรทำอะไร', o: ['ลบ known_hosts ทั้งไฟล์', 'ssh-keygen -R 10.0.7.12 แล้ว ssh ใหม่และตอบ yes', 'ตั้ง StrictHostKeyChecking no ทุกเครื่อง'], a: 1, w: 'DUT ตัวใหม่ได้ IP เดิมแต่ host key ใหม่ เราจึงลบเฉพาะบรรทัดของ IP นี้แล้วจดลายนิ้วมือใหม่ โดยไม่แตะของเครื่องอื่น'}}
];
const CUES = [
  [a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'สคริปต์ ssh วันละหลายร้อยครั้ง'); }, a => { chipAt(a, 'mon', 'ssh-keygen -t ed25519 -C tester-07'); glow(a, ['mon']); },
    a => { glow(a, ['tester']); ring(a, 'tester'); setFocus(a, ['tester']); chipAt(a, 'tester', 'id_ed25519 ลับ ห้ามออกจากเครื่อง', 'bad'); }, a => { setFocus(a, []); LIVE = ['mgmt']; cabs(a, ['mgmt']); glow(a, ['cpu']); ring(a, 'cpu'); },
    a => { chipAt(a, 'cpu', 'Number of key(s) added: 1'); }, a => { glow(a, ['cpu']); chipAt(a, 'cpu', 'ครั้งต่อไปเข้าได้ ไม่ถามรหัส'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'passphrase = สคริปต์ติดถามรหัส', 'may'); }, a => { chipAt(a, 'tester', 'Overwrite? ตอบ n เสมอ', 'bad'); }],
  [a => { LIVE = ['mgmt']; glow(a, ['tester']); ring(a, 'tester'); }, a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', 'Permissions 0644 are too open', 'bad'); },
    a => { chipAt(a, 'tester', 'chmod 600 = อ่านเขียนได้แค่เจ้าของ'); glow(a, ['tester']); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ฝากที่ admin แต่เข้าเป็น root', 'may'); },
    a => { glow(a, ['cpu']); setFocus(a, ['cpu']); chipAt(a, 'cpu', 'ลง SONiC ใหม่ home หาย กุญแจหายตาม', 'may'); }, a => { setFocus(a, []); chipAt(a, 'cpu', 'authorized_keys ต้องมีป้าย tester-07'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); LIVE = ['mgmt']; cabs(a, ['mgmt']); chipAt(a, 'cpu', 'sw800 = admin@10.0.7.12'); },
    a => { glow(a, ['bmc']); ring(a, 'bmc'); LIVE = ['bmc']; cabs(a, ['bmc']); chipAt(a, 'bmc', 'sw800-bmc = root@10.0.7.13'); }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'scp rsync paramiko ใช้ชื่อเล่นได้'); },
    a => { LIVE = ['mgmt']; cabs(a, ['mgmt']); glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'Host * บนสุด = เข้าเป็น root!', 'bad'); }, a => { chipAt(a, 'tester', 'Host * ไว้ท้ายไฟล์'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'ผิดหนึ่งคำ ssh หยุดทุกเครื่อง', 'bad'); }, a => { chipAt(a, 'mon', 'ssh -G sw800 เช็กก่อนเสมอ'); glow(a, ['mon']); }],
  [a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'known_hosts จดลายนิ้วมือ'); }, a => { LIVE = ['mgmt']; cabs(a, ['mgmt']); glow(a, ['sw']); ring(a, 'sw'); },
    a => { glow(a, ['pmgmt']); ring(a, 'pmgmt'); chipAt(a, 'pmgmt', 'IP ผูกกับตำแหน่งบนโต๊ะ ไม่ใช่ตัวเครื่อง', 'may'); }, a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', 'A ≠ B → @@@ ไม่ยอมเข้า', 'bad'); },
    a => { chipAt(a, 'mon', 'Offending key ... known_hosts:12'); }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'ssh-keygen -R 10.0.7.12 แล้วตอบ yes'); },
    a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ลง SONiC ใหม่ = host key ใหม่'); }, a => { glow(a, ['fac']); ring(a, 'fac'); LIVE = ['fac']; cabs(a, ['fac']); chipAt(a, 'fac', 'server เตือน = อย่าลบเอง แจ้งพี่หรือ IT', 'bad'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); LIVE = ['mgmt']; }, a => { glow(a, ['tester']); ring(a, 'tester'); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); }, a => { glow(a, []); ring(a, null); }]
];
async function cmd(api, ps, c, out, cab) { await typeMon(api, ps, c); if (cab) await trip(api, 0, cab[0], 'mgmt', cab[1]); out.forEach(([k, t]) => monLine(api, k, t)); }
async function script(api, k) {
  if (k === 0) {
    MON.lines = [['p', PS.t]]; screen(api); K = {made: false, copied: false, pass: false, lost: false, ask: false, tx: []};
    await waitSay(api, 1); await cmd(api, PS.t, 'ssh-keygen -t ed25519 -C tester-07', [['', 'Generating public/private ed25519 key pair.'], ['', 'SHA256:Qm3v8kR0… tester-07']]); k1Run(api, 'keygen'); card0(api); fileCard(api);
    await waitSay(api, 3); await typeMon(api, PS.t, 'ssh-copy-id admin@10.0.7.12'); await keyAnim(api, 'copy');
    await waitSay(api, 4); monLine(api, '', "admin@10.0.7.12's password:"); monLine(api, 'k', 'Number of key(s) added: 1'); K.tx.push(['p', PS.t, 'ssh-copy-id admin@10.0.7.12'], ['k', 'Number of key(s) added: 1']); K.copied = true; card0(api); fileCard(api);
    await waitSay(api, 5); await typeMon(api, PS.t, 'ssh admin@10.0.7.12'); await keyAnim(api, 'login'); monLine(api, 'p', PS.c);
    await waitSay(api, 6); await trip(api, 0, 'ssh', 'mgmt', {frac: .1, bounce: 'passphrase?'});
    await waitSay(api, 7); monLine(api, 'k', 'Overwrite (y/n)? n');
  } else if (k === 1) {
    MON.lines = []; screen(api);
    await waitSay(api, 1); await cmd(api, PS.t, 'ssh sw800', [['e', "Permissions 0644 for '…/id_ed25519'"], ['e', '  are too open.'], ['e', 'This private key will be ignored.']]); await trip(api, 0, 'ssh + กุญแจ', 'mgmt', {cls: 'key', frac: .08, bounce: 'ignored'});
    await waitSay(api, 2); await cmd(api, PS.t, 'chmod 600 ~/.ssh/id_ed25519', []); PERM = [6, 0, 0]; card1(api); await trip(api, 0, 'ssh + กุญแจ', 'mgmt', {cls: 'key', ms: 1500}); await trip(api, 0, 'admin@sw800', 'mgmt', {back: true, cls: 'ok'});
    await waitSay(api, 3); WHO = 'root'; card1(api); await cmd(api, PS.t, 'ssh root@10.0.7.12', [['k', "root@10.0.7.12's password:"]]); await trip(api, 0, 'ssh root', 'mgmt', {cls: 'key', bounce: 'password:'});
    await waitSay(api, 4); WHO = 'admin'; WIPE = true; card1(api); fire(swapDut(api, 12)); await trip(api, 0, 'ssh + กุญแจ', 'mgmt', {cls: 'key', bounce: 'home หาย'});
    await waitSay(api, 5); WIPE = false; card1(api); await cmd(api, PS.c, 'grep tester-07 ~/.ssh/authorized_keys', [['k', 'ssh-ed25519 AAAA… tester-07']]);
  } else if (k === 2) {
    MON.lines = []; screen(api);
    await waitSay(api, 1); await cmd(api, PS.t, 'ssh sw800', [['p', PS.c]], ['ssh sw800', {ms: 1500}]);
    await waitSay(api, 2); await trip(api, 0, 'ssh sw800-bmc', 'bmc', {ms: 1600});
    await waitSay(api, 4); CFG = CFG_STAR; card2(api); await cmd(api, PS.t, 'ssh -G sw800 | grep user', [['e', 'user root']]); await trip(api, 0, 'ssh root', 'mgmt', {bounce: 'root!'});
    await waitSay(api, 5); CFG = CFG0; card2(api);
    await waitSay(api, 6); CFG = CFG_TYPO; card2(api); await cmd(api, PS.t, 'ssh sw800', [['e', 'config: line 3: Bad configuration'], ['e', '  option: hostnme']]); await Promise.all([trip(api, 0, 'ssh', 'mgmt', {frac: .06, bounce: 'หยุด'}), trip(api, 1, 'ssh', 'bmc', {frac: .06, bounce: 'หยุด'})]);
    await waitSay(api, 7); CFG = CFG0; card2(api); await cmd(api, PS.t, 'ssh -G sw800', [['k', 'user admin'], ['k', 'hostname 10.0.7.12']]);
  } else if (k === 3) {
    MON.lines = []; screen(api); HK = {kh: null, dut: 'A', shk: 'ask', tx: [], unit: 11}; await swapDut(api, 11);
    await waitSay(api, 1); await cmd(api, PS.t, 'ssh sw800', [['k', 'fingerprint is SHA256:7hK2… (A)'], ['', 'yes']]); await trip(api, 0, 'key A', 'mgmt', {back: true, cls: 'key'}); HK.kh = 'A'; hkCard(api);
    await waitSay(api, 2); HK.dut = 'B'; HK.unit = 12; await swapDut(api, 12); hkCard(api);
    await waitSay(api, 3); await cmd(api, PS.t, 'ssh sw800', [['e', '@@@@@@@@@@@@@@@@@@@@@@@@@@'], ['e', 'REMOTE HOST IDENTIFICATION'], ['e', '  HAS CHANGED!'], ['e', 'Host key verification failed.']]); await trip(api, 0, 'key B ≠ A', 'mgmt', {back: true, cls: 'bad'});
    await waitSay(api, 5); await cmd(api, PS.t, 'ssh-keygen -R 10.0.7.12', [['', '# Host 10.0.7.12 found: line 12']]); HK.kh = null; hkCard(api); await cmd(api, PS.t, 'ssh sw800', [['', 'yes'], ['p', PS.c]]); await trip(api, 0, 'key B', 'mgmt', {back: true, cls: 'ok'}); HK.kh = 'B'; hkCard(api);
    await waitSay(api, 6); HK.dut = 'C'; await swapDut(api, 12); hkCard(api);
    await waitSay(api, 7); await trip(api, 0, 'host key ?', 'fac', {back: true, cls: 'bad', ms: 1500});
  }
  await waitSay(api, 99);
}
const STEPCARD = [api => { K = {made: false, copied: false, pass: false, lost: false, ask: false, tx: []}; card0(api); fileCard(api); }, api => { PERM = [6, 4, 4]; WHO = 'admin'; WIPE = false; card1(api); permCard(api); },
  api => { CFG = CFG0; ALIAS = 'sw800'; card2(api); cfgCard(api); }, api => { HK = {kh: 'A', dut: 'A', shk: 'ask', tx: [], unit: 11}; card3(api); hkCard(api); }];

TDX.add({
  id: 'b3-3',
  title: 'กุญแจ ssh, ~/.ssh/config และ host key',
  sub: 'สคริปต์ ssh เข้า SW-800 วันละหลายร้อยครั้ง จึงใช้กุญแจแทนรหัสผ่าน ตั้งชื่อเล่นไว้ใน config และต้อง **รับมือคำเตือน host key ทุกครั้งที่เปลี่ยน DUT**',
  cap: 'โต๊ะทดสอบ SW-800 จำลอง ชื่อเครื่อง IP ลายนิ้วมือ และผลคำสั่งเป็นตัวอย่างจากหนังสือ',
  alt: 'โต๊ะทดสอบ: กุญแจสาธารณะวิ่งจาก tester-07 ไปตามสาย mgmt ถึง CPU ของ SW-800 และ DUT ถูกเปลี่ยนตัวบนตำแหน่งเดิม',
  view: [1040, 610],
  css: CORE_CSS + `
#scene .x33-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1}
#scene .x33-face{fill:#2a2e34;stroke:#15181b;stroke-width:1}
#scene .x33-key{fill:#3d434b;stroke:#1c1f23;stroke-width:.5}
.x33-perm{display:flex;gap:6px;padding:12px 16px 4px;flex-wrap:wrap}
.x33-perm span{display:flex;flex-direction:column;align-items:center;padding:4px 8px;border:1.5px solid var(--line)}
.x33-perm b{display:flex;gap:4px;font:600 16px var(--mono)}.x33-perm label{display:flex;align-items:center;gap:2px}
.x33-perm small{font:500 12px var(--sans);color:var(--ink2)}
.x33-cfg{padding:10px 16px 0}.x33-cfg textarea{width:100%;box-sizing:border-box;background:#1f2630;color:#e8ecef;border:0;font:500 13.5px/1.5 var(--mono);padding:8px 10px;resize:vertical}
.x33-hit td{background:var(--ysoft)}
`,
  steps: STEPS,
  draw(api) { return bench(api); },
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; setFocus(api, []); LIVE = []; BLINK = []; api.B.onclick = null; hideTokens(api); glow(api, []); cabs(api, []); ring(api, null);
    api.qa('#scene text').forEach(t => { if (/^SW-800 ตัวที่/.test(t.textContent)) t.textContent = 'SW-800 ตัวที่ 12'; });
    MON = {tabs: ['tester-07'], cur: 0, lines: [['p', PS.t]]}; screen(api);
  },
  step(api, k) { STEPCARD[k](api); },
  async play(api, k) { await playWith(api, () => script(api, k)); hideTokens(api); api.chip(null); glow(api, []); },
  cue(api, k, i) { if (k !== 'lab') NOW = i; try { CUES[k === 'lab' ? 4 : k]?.[i]?.(api); } catch (e) { console.error(e); } if (k === 'lab') pulse(api, 5000); },
  lab: {
    name: 'ให้สคริปต์เข้าเองได้', run: 'ดูเฉลย',
    photos: [{f: 'bmc_chip.jpg', t: 'BMC ก็รับ ssh ด้วยกุญแจได้เหมือน CPU ของสวิตช์ แต่ใช้คนละ IP และคนละ user จึงต้องมีบล็อก Host ของตัวเองใน config'}],
    say: ['ในโหมดนี้ สถานี tester-07 มีปัญหาซ่อนอยู่หลายจุด ทำให้สคริปต์ ssh เข้า SW-800 เองไม่ได้',
      'ให้เริ่มจากพิมพ์ ssh sw800 แล้วอ่านข้อความบรรทัดสุดท้ายทีละครั้ง ข้อความจะบอกว่าติดที่จุดไหน',
      'แก้ทีละจุดด้วยคำสั่งหรือปุ่มแก้ config แล้วลอง ssh ใหม่ ภารกิจทางขวาจะขึ้นเครื่องหมายถูกเมื่อแก้ได้',
      'ระวังอย่าลบ known_hosts ทั้งไฟล์ เพราะลายนิ้วมือของเครื่องอื่นจะหายไปด้วย'],
    enter(api) { API = api; hideTokens(api); api.chip(null); setFocus(api, []); LIVE = ['mgmt']; labReset(); labA(api); api.cardB('ไฟล์ ~/.ssh บนสถานี', 'ปัญหาซ่อนอยู่', `<div style="padding:12px 16px"><ul class="x33-mis">${[['config', 'มีบางบรรทัดผิด'], ['known_hosts', 'จดลายนิ้วมือของ DUT ตัวเก่าไว้'], ['id_ed25519', 'สิทธิ์ไม่ถูก'], ['DUT', 'เพิ่งเปลี่ยนเป็นตัวที่ 12']].map(([a, b], i) => `<li><i>${i + 1}</i><span><code>${a}</code><small>${b}</small></span></li>`).join('')}</ul></div>`); api.B.onclick = null; api.side(labSide()); labMon(api); pulse(api, 3000); },
    async go(api) {
      labReset(); labA(api);
      for (const c of ['ssh sw800', 'cat ~/.ssh/config', 'fix-typo', 'fix-star', "ssh -G sw800 | grep -E '^(user|hostname) '", 'ssh sw800', 'ssh-keygen -R 10.0.7.12', 'ssh sw800', 'yes', 'ls -l ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519', 'ssh sw800']) {
        labExec(api, c); labA(api); labMon(api); api.side(labSide()); await api.tween(1500, e => fxFrame(api, e * 1.5));
      }
    }
  }
});
}
