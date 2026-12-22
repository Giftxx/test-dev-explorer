/* สรุป Linux หน้างาน · หน้า 4 ssh เข้าไม่ได้ ไล่ตามข้อความ error
   Facts: TestBench/handbook/summary4/p04_sshfail.py (deeper: handbook-linux/src/L2.py 2.4)
   Real computation: text after the last colon, which gate each error stops at, ssh -v output from key/network state, boot timeline versus ping and ssh, ConnectTimeout wait. */
{
/* ===== bench core (same code in b3-1..b3-4, class prefix differs) =====
   The SW-800 test bench: tester-07 (Ubuntu) with its monitor, the bench LAN switch, the factory LAN,
   a USB-serial dongle and the SW-800 with its lid off (CPU and BMC on the board), plus the five cable groups.
   Names, IPs and serials are the book's samples (fictional). */
const E = TDX.api.esc;
let I, API;
const CORE_CSS = `
#scene .x34-cab{fill:none;stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round;opacity:.9;transition:opacity .25s}
#scene .x34-cab.mgmt{stroke:#2c9a4f}#scene .x34-cab.bmc{stroke:#8a4fc6}#scene .x34-cab.con{stroke:#6fc0dd;stroke-width:4.4}
#scene .x34-cab.front{stroke:#e2bd1c}#scene .x34-cab.fac{stroke:#8c939c}
#scene .x34-cab.off{opacity:.14;stroke-dasharray:3 6}
#scene .x34-cab.hot{stroke-width:5.4;opacity:1}
#scene .x34-flow{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:4 12;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x34-o.on .ft,#scene .x34-o.on .fl,#scene .x34-o.on .fr,#scene .x34-o.on polygon{stroke:var(--y)!important;stroke-width:2.4!important}
#scene .x34-scr{fill:#161b22;stroke:#000;stroke-width:1}
#scene .x34-mt text{font:500 8.6px var(--mono);fill:#d8dde2}
#scene .x34-mt .p{fill:#9fe3b5}#scene .x34-mt .e{fill:#ff9b9b}#scene .x34-mt .n{fill:#ffd27a}#scene .x34-mt .k{fill:#ffd27a}
#scene .x34-mt .tab{fill:#7f8a99}#scene .x34-mt .tab.on{fill:#fff;font-weight:700}
#scene .x34-mt rect.tb{fill:#2a313b}#scene .x34-mt rect.tb.on{fill:#3d4756}
#scene .x34-led{fill:#2fd06a}#scene .x34-led.off{fill:#3a3f46}#scene .x34-led.amb{fill:#f0ac18}#scene .x34-led.red{fill:#e04646}
#scene .x34-hole{fill:#0d0f12;stroke:#000;stroke-width:.5}
#scene .x34-cage{fill:#b9bec6;stroke:#6c727b;stroke-width:.6}
#scene .x34-lab{font:700 7.5px var(--mono);fill:#e8ecef}
#scene text.nm,#scene text.sb,#scene text.x34-tl{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x34-tl{font:600 11px var(--mono)}
#scene .x34-pk rect{fill:var(--y);stroke:#8a6200}#scene .x34-pk text{font:600 11px var(--mono);fill:#3a2900}
#scene .x34-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x34-pk.bad text{fill:#fff}
#scene .x34-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x34-pk.ok text{fill:#fff}
#scene .x34-pk.key rect{fill:#e9f6ee;stroke:#1d9a57}#scene .x34-pk.key text{fill:#11603a}
#scene .x34-pk.sec rect{fill:#fde6e6;stroke:#d23a3a}#scene .x34-pk.sec text{fill:#a11d1d}
#scene .x34-pk{transition:opacity .2s}
#scene .x34-ring{fill:none;stroke:var(--y);stroke-width:2.4;pointer-events:none}
#scene .x34-fp .fr{fill:#12171d;stroke:#2a2e34;stroke-width:2}#scene .x34-fp .bar{fill:#2a2e34}
#scene .x34-fp .dot{fill:#5b636e}#scene .x34-fp .d0{fill:#e0665c}#scene .x34-fp .d1{fill:#e7b84a}#scene .x34-fp .d2{fill:#5fbf6a}
#scene .x34-fp .ttl{font:600 13px var(--sans);fill:#e8ecef}
#scene .x34-fp .tabs{fill:#1b2128}#scene .x34-fp rect.tb{fill:#232a33}#scene .x34-fp rect.tb.on{fill:#3d4756}
#scene .x34-fp text.tab{font:500 12.5px var(--mono);fill:#8b96a5}#scene .x34-fp text.tab.on{fill:#fff;font-weight:700}
#scene #x34fpl text{font:500 15px var(--mono);fill:#d8dde2;white-space:pre}
#scene #x34fpl .p{fill:#9fe3b5}#scene #x34fpl .c{fill:#fff}#scene #x34fpl .e{fill:#ff9b9b}#scene #x34fpl .n{fill:#ffd27a;font-family:var(--sans)}#scene #x34fpl .k{fill:#ffd27a}
#scene .x34-fp .hl{fill:none;stroke:var(--y);stroke-width:2.5;opacity:0;transition:opacity .35s;pointer-events:none}
#scene .x34-lead{fill:none;stroke:#8b96a5;stroke-width:1.2;stroke-dasharray:3 4}
#scene .x34-fan{stroke:#9aa1ab;stroke-width:1.4;fill:none}
.x34-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x34-tabs{display:flex;border-bottom:1px solid #39424e}
.x34-tabs button{border:0;background:none;color:#8b96a5;font:500 12.5px var(--mono);padding:6px 10px;min-height:34px}
.x34-tabs button.on{background:#2d3643;color:#fff}
.x34-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x34-p{color:#9fe3b5}.x34-c{color:#fff}.x34-e{color:#ff9b9b}.x34-n{color:#ffd27a;font-family:var(--sans)}.x34-k{color:#ffd27a}
.x34-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x34-in span{color:#9fe3b5;white-space:nowrap;max-width:55%;overflow:hidden;text-overflow:ellipsis}
.x34-in input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x34-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x34-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x34-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x34-code{margin:10px 16px 0;padding:8px 10px;background:#1f2630;color:#d8dde2;font:500 13px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all}
.x34-code .p{color:#9fe3b5}.x34-code .e{color:#ff9b9b}.x34-code .k{color:#ffd27a}.x34-code .n{color:#9aa4b2}
.x34-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 0;font-size:14px}
.x34-row select,.x34-row input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x34-mis{list-style:none;margin:0;padding:0}
.x34-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x34-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x34-mis li.ok i{background:var(--g);color:#fff}.x34-mis li.bad i{background:var(--r);color:#fff}
.x34-mis small{display:block;color:var(--ink2);font-size:13px}
.x34-sw{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 0}
.x34-sw button{border:1px solid var(--line);background:var(--pan);padding:6px 10px;min-height:40px;font:500 13.5px var(--sans);display:flex;align-items:center;gap:7px}
.x34-sw button i{width:12px;height:12px;border-radius:50%;flex:none}
.x34-sw button[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 -3px 0 var(--blue)}
.x34-sw button.cut{text-decoration:line-through;color:var(--r);border-color:var(--r);background:var(--rsoft)}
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
    s += `<polyline class="x34-cab ${c}" data-c="${c}" data-s="${k}" points="${pts(CAB[k])}"/><polyline class="x34-flow" data-c="${c}" points="${pts(CAB[k])}"/>`;
  }
  // factory LAN wall box
  s += `<g class="x34-o" data-k="fac">${cbox(-4.6, 16.6, 0, 2.4, 1.6, 2.4, '#5d636c')}`;
  for (let i = 0; i < 4; i++) s += fy(18.2, -4.4 + i * .55, -4.0 + i * .55, 1.5, 1.85, 'x34-hole');
  s += `</g>` + text(-1.4, 17.6, 0, 'แลนโรงงาน (MES)', 'sb', 24);
  // tester-07: tower, monitor, keyboard
  s += `<g class="x34-o" data-k="tester">${cbox(-8.4, 9.4, 0, 1.9, 3.2, 3.9, '#3a3f46')}`;
  s += fx(-6.5, 9.9, 10.5, 1.0, 1.35, 'x34-hole') + fx(-6.5, 10.75, 11.25, .75, 1.0, 'x34-hole') + fx(-6.5, 11.4, 11.9, .45, .7, 'x34-hole');
  s += `<polygon class="x34-led" id="x34pcled" points="${pts([[-6.49, 12.2, 3.3], [-6.49, 12.4, 3.3], [-6.49, 12.4, 3.45], [-6.49, 12.2, 3.45]])}"/></g>`;
  s += text(-6.5, 10.2, 1.2, 'eno1', 'x34-tl', -2) + text(-6.5, 11.6, .6, 'eno2', 'x34-tl', 14) + text(-6.5, 11.0, .9, 'USB', 'x34-tl', 4);
  s += `<g class="x34-o" data-k="mon">${cbox(-3.2, 6.0, 0, 2.2, 1.3, .15, '#2b2f35') + cbox(-2.45, 6.7, .15, .7, .5, 1.3, '#2b2f35')}`;
  s += cbox(-5.8, 7.5, 1.3, 8.4, .35, 5.2, '#202328') + fy(7.85, -5.6, 2.4, 1.5, 6.3, 'x34-scr') + '</g>';
  const [mx, my] = P(-5.45, 7.85, 6.05);
  s += `<g id="x34mon" class="x34-mt" transform="translate(${f(mx)},${f(my)}) skewY(30) scale(${(KS / 25).toFixed(3)})"></g>`;
  s += cbox(-4.4, 9.3, 0, 5.4, 1.5, .22, '#2b2f35');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.23, -4.2 + k * .51, -3.85 + k * .51, 9.45 + r * .42, 9.75 + r * .42, 'x34-key');
  s += text(-7.4, 9.4, 3.9, 'tester-07', 'nm', -16) + text(-7.4, 9.4, 3.9, 'คอมสถานี Ubuntu', 'sb', 0);
  // USB-serial dongle (black body, USB-A one side, RJ45 lead the other)
  s += `<g class="x34-o" data-k="dongle">${cbox(-1.2, 13.25, 0, 1.6, .7, .45, '#1c1c1e') + cbox(-1.5, 13.4, .08, .3, .4, .28, '#c9ced6')}</g>`;
  s += text(-.4, 13.6, .45, 'USB-serial', 'x34-tl', 22);
  // bench LAN switch
  s += `<g class="x34-o" data-k="lan">${cbox(0, .4, 0, 5.2, 2.8, .9, '#41464e')}`;
  for (let i = 0; i < 6; i++) {
    const x = .3 + i * .8;
    s += fy(3.2, x, x + .55, .2, .62, 'x34-hole') + `<polygon class="x34-led ${i < 4 ? '' : 'off'}" data-led="lan${i}" points="${pts([[x + .05, 3.2, .7], [x + .2, 3.2, .7], [x + .2, 3.2, .8], [x + .05, 3.2, .8]])}"/>`;
  }
  s += '</g>' + text(2.6, .6, .9, 'สวิตช์แลนของโต๊ะ', 'nm', -14) + text(2.6, .6, .9, '10.0.7.0/24 (ตัวอย่าง)', 'sb', 2);
  // SW-800 with the lid off: chassis walls, green board, CPU module, BMC, switch ASIC with heatsink, fans at the back
  s += `<g class="x34-o" data-k="sw">${cbox(7.6, 4.6, 0, 14.4, 5.4, .35, '#3a3f46')}`;
  s += top(.36, 7.8, 21.8, 4.8, 9.8, 'x34-pcb');
  s += cbox(7.6, 4.6, .35, 14.4, .2, .95, '#4a4f57') + cbox(21.8, 4.6, .35, .2, 5.4, .95, '#4a4f57');
  for (let i = 0; i < 5; i++) { const x = 8.4 + i * 2.7; s += cbox(x, 4.85, .36, 2.2, .7, .85, '#2a2e34'); }
  s += '</g>';
  s += `<g class="x34-o" data-k="cpu">${cbox(9.8, 6.0, .36, 2.6, 1.9, .12, '#1f6b3a') + I.ic(10.3, 6.4, 1.4, 1.1, 'CPU', {z: .48, pins: 0, fs: 8})}</g>`;
  s += `<g class="x34-o" data-k="bmc">${I.ic(15.9, 6.3, .95, .95, 'BMC', {z: .36, pins: 4, fs: 7})}</g>`;
  s += `<g class="x34-o" data-k="asic">${cbox(17.6, 6.2, .36, 2.6, 2.6, .3, '#202124')}`;
  for (let k = 0; k < 7; k++) s += cbox(17.65 + k * .37, 6.25, .66, .12, 2.5, .55, '#b9bec6');
  s += '</g>';
  // front panel: MGMT, BMC, CONSOLE RJ45 and a row of QSFP cages with LEDs
  s += `<g class="x34-o" data-k="front">${fy(10, 7.6, 22, .02, 1.3, 'x34-face')}`;
  for (const [x, k] of [[7.95, 'mgmt'], [8.75, 'bmc'], [9.55, 'con']]) {
    s += `<g class="x34-o" data-k="p${k}">${fy(10, x, x + .6, .3, .82, 'x34-hole')}</g>`;
    s += `<polygon class="x34-led ${k === 'con' ? 'off' : ''}" data-led="${k}" points="${pts([[x + .05, 10, .9], [x + .2, 10, .9], [x + .2, 10, 1.02], [x + .05, 10, 1.02]])}"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const x = 10.7 + i * 1.08;
    s += fy(10, x, x + .9, .18, .82, 'x34-cage') + fy(10, x + .1, x + .8, .3, .7, 'x34-hole');
    s += `<polygon class="x34-led" data-led="q${i}" points="${pts([[x + .1, 10, .92], [x + .8, 10, .92], [x + .8, 10, 1.05], [x + .1, 10, 1.05]])}"/>`;
  }
  s += '</g>';
  for (const [x, t] of [[8.25, 'MGMT'], [9.05, 'BMC'], [9.85, 'CONSOLE']]) s += text(x, 10, 0, t, 'x34-tl', 14 + (t === 'BMC' ? 13 : t === 'CONSOLE' ? 26 : 0));
  s += text(15.6, 10, 0, 'พอร์ตหน้า 1–64', 'x34-tl', 18);
  s += text(24.2, 8.2, 0, 'SW-800 ตัวที่ 12', 'nm', 4) + text(24.2, 8.2, 0, 'DUT เปิดฝาให้เห็นข้างใน', 'sb', 20);
  s += text(11.1, 7.6, .6, 'CPU x86', 'x34-tl', 22) + text(16.4, 6.8, .6, 'BMC (ARM)', 'x34-tl', -24) + text(18.9, 7.5, 1.3, 'ASIC', 'x34-tl', -14);
  // loopback / traffic generator
  s += `<g class="x34-o" data-k="gen">${cbox(14.2, 15.6, 0, 2.6, 1.4, 1.3, '#41464e') + fy(17, 14.4, 15.6, .55, 1.05, 'x34-scr')}</g>`;
  s += text(15.5, 17, 0, 'loopback / ยิง traffic', 'sb', 18);
  // tokens and the "you are here" ring
  for (let k = 0; k < 4; k++) s += `<g id="x34pk${k}" class="x34-pk" style="opacity:0"><rect x="-34" y="-11" width="68" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  s += `<circle id="x34ring" class="x34-ring" r="0" style="opacity:0"/>`;
  // flat, readable copy of the tester-07 screen (the tilted monitor is too small to read)
  const [lx, ly] = P(-2, 7.85, 4.6);
  s += `<polyline class="x34-lead" points="${f(lx)},${f(ly)} ${FPN.x - 14},${f(ly)} ${FPN.x - 14},${FPN.y + 15} ${FPN.x},${FPN.y + 15}"/>`;
  s += `<g id="x34flat" class="x34-fp"><rect class="fr" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="${FPN.h}" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y}" width="${FPN.w}" height="30" rx="6"/><rect class="bar" x="${FPN.x}" y="${FPN.y + 20}" width="${FPN.w}" height="10"/>
    ${[0, 1, 2].map(i => `<circle cx="${FPN.x + 14 + i * 14}" cy="${FPN.y + 15}" r="4.2" class="dot d${i}"/>`).join('')}<text class="ttl" x="${FPN.x + 58}" y="${FPN.y + 19.5}">จอของ tester-07 (ขยายให้อ่าน)</text>
    <g id="x34fpt"></g><g id="x34fpl"></g><rect id="x34fph" class="hl" x="${FPN.x - 3}" y="${FPN.y - 3}" width="${FPN.w + 6}" height="${FPN.h + 6}" rx="8"/></g>`;
  return s;
}
/* ---------- monitor text ---------- */
let MON = {tabs: ['tester-07'], cur: 0, lines: []};
const FPN = {x: 656, y: 14, w: 378, h: 582, lh: 21, cols: 39};
function flat(api) {
  const t = api.q('#x34fpt'), g = api.q('#x34fpl'); if (!t || !g) return;
  const multi = MON.tabs.length > 1, top = FPN.y + 30 + (multi ? 30 : 0);
  t.innerHTML = multi ? `<rect class="tabs" x="${FPN.x}" y="${FPN.y + 30}" width="${FPN.w}" height="30"/>` + MON.tabs.map((n, i) => { const w = (FPN.w - 16) / MON.tabs.length, x = FPN.x + 8 + i * w; return `<rect class="tb ${i === MON.cur ? 'on' : ''}" x="${x.toFixed(1)}" y="${FPN.y + 33}" width="${(w - 4).toFixed(1)}" height="25" rx="3"/><text class="tab ${i === MON.cur ? 'on' : ''}" x="${(x + 8).toFixed(1)}" y="${FPN.y + 50}">${E(n)}</text>`; }).join('') : '';
  const rows = [];
  for (const [c, s] of MON.lines) { const str = String(s || ''); if (!str) { rows.push([c, '']); continue; } for (let i = 0; i < str.length; i += FPN.cols) rows.push([c, str.slice(i, i + FPN.cols)]); }
  const fit = Math.floor((FPN.y + FPN.h - top - 12) / FPN.lh), show = rows.slice(-fit);
  g.innerHTML = show.map(([c, s], i) => { const ps = c === 'p' ? s.match(/^(\S+[$#])( .*)?$/) : null; return `<text class="${c}" x="${FPN.x + 12}" y="${(top + 20 + i * FPN.lh).toFixed(1)}">${ps ? `<tspan class="p">${E(ps[1])}</tspan><tspan class="c">${E(ps[2] || '')}</tspan>` : E(s)}</text>`; }).join('');
  const h = api.q('#x34fph'); if (h) { h.style.opacity = 1; clearTimeout(flat.t); flat.t = setTimeout(() => { h.style.opacity = 0; }, 700); }
}
function screen(api) {
  flat(api);
  const g = api.q('#x34mon'); if (!g) return;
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
function glow(api, keys) { const ks = [].concat(keys || []); api.qa('.x34-o').forEach(g => g.classList.toggle('on', ks.includes(g.dataset.k))); }
function cabs(api, on, off = []) { api.qa('.x34-cab').forEach(c => { c.classList.toggle('hot', on.includes(c.dataset.c)); c.classList.toggle('off', off.includes(c.dataset.s)); }); }
function chipAt(api, k, t, cls) { const [x, y] = Array.isArray(k) ? I.P(...k) : sxy(k); api.chip(x - 40, y - 26, t, cls); }
function ring(api, k) { const r = api.q('#x34ring'); if (!k) { r.style.opacity = 0; RING = null; return; } RING = Array.isArray(k) ? I.P(...k) : sxy(k); r.setAttribute('cx', RING[0].toFixed(1)); r.setAttribute('cy', RING[1].toFixed(1)); }
let RING = null;
function token(api, n, label, cls = '') { const g = api.q('#x34pk' + n); g.querySelector('text').textContent = label; g.setAttribute('class', 'x34-pk ' + cls); g.style.opacity = 1; const w = Math.max(56, label.length * 7.2 + 14); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); return g; }
function hideTokens(api) { api.qa('.x34-pk').forEach(g => { g.style.opacity = 0; }); }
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
  if (o.bounce) { g.setAttribute('class', 'x34-pk bad'); g.querySelector('text').textContent = o.bounce; await api.sleep(500); await api.along(g, pts.slice().reverse(), (o.ms || 1500) * .7, true); }
  if (!o.keep) g.style.opacity = 0;
  return g;
}
const fire = p => { p && p.catch && p.catch(() => {}); };
/* ---------- motion that follows the teacher ---------- */
let NOW = -1, FOCUS = [], LIVE = [], BLINK = [];
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function setFocus(api, ks) { api.qa('.x34-o').forEach(g => { g.style.opacity = ''; }); FOCUS = [].concat(ks || []); }
function fxFrame(api, ph) {
  api.qa('.x34-flow').forEach(fl => { const on = LIVE.includes(fl.dataset.c) && !fl.previousElementSibling.classList.contains('off'); fl.style.opacity = on ? .95 : 0; if (on) fl.style.strokeDashoffset = (-ph * 48).toFixed(1); });
  const q = ph % 1;
  api.qa('[data-led]').forEach((l, i) => { if (l.classList.contains('off') || l.classList.contains('red')) return; const b = BLINK.includes(l.dataset.led) ? Math.sin((ph * 6 + i * 1.7)) > 0 : Math.sin(ph * 2.2 + i * 2.1) > -.6; l.style.opacity = b ? 1 : .25; });
  const pc = api.q('#x34pcled'); if (pc) pc.style.opacity = q < .5 ? 1 : .4;
  const r = api.q('#x34ring'); if (r && RING) { r.setAttribute('r', (8 + 16 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
  if (FOCUS.length) api.qa('.x34-o').forEach(g => { if (FOCUS.includes(g.dataset.k)) g.style.opacity = (.45 + .55 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
}
async function ambient(api, st) {
  let n = 0;
  for (;;) { await api.tween(1000, e => fxFrame(api, n + e)); n++; if (st.done && !talking()) break; }
  setFocus(api, []); fxFrame(api, 0); api.qa('.x34-flow').forEach(fl => { fl.style.opacity = 0; }); ring(api, null);
}
/* a short loop for lab mode and cards (no teacher running) */
function pulse(api, ms = 3000) { fire(api.tween(ms, e => fxFrame(api, e * ms / 1000))); }
async function playWith(api, script) {
  const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
  try { await script(); } finally { st.done = true; }
  await amb;
}
/* ---------- terminal card ---------- */
const txLine = t => t[0] === 'p' ? `<div><span class="x34-p">${E(t[1])}</span> <span class="x34-c">${E(t[2])}</span></div>` : `<div class="x34-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(tx, ps, h = 200, quick = [], tabs) {
  return `<div class="x34-term" style="height:${h}px">${tabs ? `<div class="x34-tabs">${tabs.map((t, i) => `<button data-tab="${i}" class="${t.on ? 'on' : ''}">${E(t.n)}</button>`).join('')}</div>` : ''}<div class="x34-out" id="x34out">${tx.map(txLine).join('')}</div>
  <label class="x34-in"><span id="x34ps">${E(ps)}</span><input id="x34cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x34-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}</div>` : ''}`;
}
function termScroll() { const o = document.getElementById('x34out'); if (o) o.scrollTop = o.scrollHeight; }
function wireTerm(api, onCmd, onOther) {
  api.A.onkeydown = e => { if (e.target.id !== 'x34cmd' || e.key !== 'Enter') return; const v = e.target.value; e.target.value = ''; onCmd(v); };
  api.A.onclick = e => { const b = e.target.closest('[data-cmd]'); if (b) { onCmd(b.dataset.cmd); return; } onOther && onOther(e); };
  api.A.oninput = null; api.A.onchange = null;
}
const codeHTML = rows => `<div class="x34-code">${rows.map(([c, t]) => c ? `<span class="${c}">${E(t)}</span>` : E(t)).join('')}</div>`;

/* ---------- b3-4: ssh won't connect, read the error (สรุป Linux หน้า 4) ---------- */
const PS = {t: 'tdev@tester-07:~$', c: 'admin@sw800:~$'};
/* the gates from tester-07 to sshd, and how far a token gets before each error */
const GATES = [['name', 'ชื่อ / route'], ['wire', 'สาย / IP'], ['sshd', 'sshd'], ['auth', 'user / กุญแจ'], ['in', 'เข้าได้']];
const ERR = {
  resolve: {cmd: 'ssh sw80', out: 'ssh: Could not resolve hostname sw80: Name or service not known', gate: 0, frac: .04, mean: 'ชื่อนี้ไม่มีใน config และหาจาก DNS ไม่เจอ', next: 'สะกดชื่อเล่นใหม่ แล้วเช็กด้วย ssh -G ชื่อ'},
  route: {cmd: 'ssh admin@10.0.8.12', out: 'ssh: connect to host 10.0.8.12 port 22: No route to host', gate: 0, frac: .1, mean: 'tester-07 หาทางไปไม่ได้ ไม่มี route หรือถามหาใน LAN แล้วไม่มีใครตอบ', next: 'ip -br a และ ip route บน tester ดู subnet'},
  timeout: {cmd: 'ssh admin@10.0.7.99', out: 'ssh: connect to host 10.0.7.99 port 22: Connection timed out', gate: 1, frac: .97, mean: 'ส่งไปแล้วไม่มีใครตอบ IP ผิด สายหลุด MGMT ไม่ขึ้น หรือ firewall ทิ้ง', next: 'ping -c 3 IP ดูไฟสายที่ MGMT แล้วเข้า console ดู ip -br a'},
  refused: {cmd: 'ssh sw800', out: 'ssh: connect to host 10.0.7.12 port 22: Connection refused', gate: 2, frac: 1, mean: 'เครื่องตอบกลับ แต่ไม่มี sshd รอที่พอร์ตนี้ ส่วนมากยังบูตไม่เสร็จ หรือ OS ที่รันไม่ได้เปิด sshd', next: 'ดู console ว่าบูตถึงไหน รอจนขึ้น login'},
  denied: {cmd: 'ssh root@10.0.7.12', out: 'root@10.0.7.12: Permission denied (publickey,password).', gate: 3, frac: 1, mean: 'ถึง sshd แล้ว แต่ยืนยันตัวไม่ผ่าน ในวงเล็บคือวิธีที่เครื่องยอมรับ', next: 'เช็ก user รหัส กุญแจ แล้วดู ssh -v'},
  hostkey: {cmd: 'ssh sw800', out: 'Host key verification failed.', gate: 3, frac: 1, mean: 'ลายนิ้วมือเครื่องไม่ตรงกับที่จดไว้', next: 'ดูบทกุญแจ ssh (ssh-keygen -R IP)'}
};
const SHORT = {resolve: 'Could not resolve hostname', route: 'No route to host', timeout: 'Connection timed out', refused: 'Connection refused', denied: 'Permission denied', hostkey: 'Host key verification failed'};
const lastPart = s => { const i = s.lastIndexOf(':'); return (i >= 0 ? s.slice(i + 1) : s).trim(); };
function classify(line) {
  const t = lastPart(line), all = line;
  if (/Could not resolve hostname/i.test(all)) return 'resolve';
  if (/No route to host/i.test(t)) return 'route';
  if (/timed out/i.test(t)) return 'timeout';
  if (/refused/i.test(t)) return 'refused';
  if (/Permission denied/i.test(all)) return 'denied';
  if (/Host key verification failed/i.test(all)) return 'hostkey';
  return null;
}
async function gateTrip(api, k) {
  const e = ERR[k], cls = '';
  glow(api, [['tester', 'lan', 'pmgmt', 'cpu', 'cpu'][e.gate]]);
  if (k === 'timeout') { await trip(api, 0, 'SYN', 'mgmt', {frac: .97, ms: 1500, keep: true}); const g = api.q('#x34pk0'); await api.tween(900, x => { g.style.opacity = (1 - x).toFixed(2); }); chipAt(api, 'pmgmt', 'ไม่มีใครตอบ: timed out', 'bad'); return; }
  if (e.frac < 1) { await trip(api, 0, 'ssh', 'mgmt', {frac: e.frac, ms: 700, bounce: k === 'resolve' ? 'หาชื่อไม่เจอ' : 'no route'}); chipAt(api, 'tester', k === 'resolve' ? 'ติดด่านชื่อ' : 'ติดด่าน route', 'bad'); return; }
  await trip(api, 0, 'ssh', 'mgmt', {ms: 1500, bounce: k === 'refused' ? 'refused' : k === 'denied' ? 'denied' : 'host key'}); chipAt(api, 'cpu', k === 'refused' ? 'เครื่องตอบ แต่ไม่มี sshd' : 'ถึง sshd แต่ยืนยันตัวไม่ผ่าน', 'bad');
}
function gateStrip(gate) {
  return `<div class="x34-gates">${GATES.map(([k, t], i) => `<span class="${gate == null ? '' : i < gate ? 'ok' : i === gate ? 'bad' : 'off'}">${E(t)}</span>`).join('<i>→</i>')}</div>`;
}
/* ---------- step 1 ---------- */
let PICK = 'refused';
function card0(api) {
  const e = ERR[PICK];
  api.cardA('ห้าข้อความที่เจอบ่อย', 'เลือกแล้วดูว่าติดด่านไหน', `<div class="x34-quick" style="padding-bottom:0">${['refused', 'timeout', 'route', 'denied', 'resolve'].map(k => `<button data-k="${k}" ${k === PICK ? 'style="border-color:var(--blue);background:var(--bsoft)"' : ''}>${E(ERR[k].cmd)}</button>`).join('')}</div>
    ${codeHTML([['p', PS.t + ' '], ['', e.cmd + '\n'], ['e', e.out]])}${gateStrip(e.gate)}
    <p class="x34-note">ข้อความบอกว่า ssh เดินไปถึงด่านไหนแล้วจึงติด ค่า IP และชื่อในตัวอย่างเป็นค่าสมมติ</p>`);
  api.A.onclick = e2 => { const b = e2.target.closest('[data-k]'); if (!b) return; PICK = b.dataset.k; card0(api); pulse(api, 3000); fire(gateTrip(api, PICK)); api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, `<code>${E(ERR[PICK].cmd)}</code>`, E(GATES[ERR[PICK].gate][1])]); };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
/* ---------- step 2: read the last part ---------- */
let LINE = ERR.refused.out;
function card1(api) {
  api.cardA('อ่านบรรทัดสุดท้าย', 'วางข้อความ error ได้', `<div class="x34-quick" style="padding-bottom:0">${Object.keys(ERR).map(k => `<button data-k="${k}">${E(SHORT[k])}</button>`).join('')}</div>
    <div class="x34-row"><input id="x34line" value="${E(LINE)}" style="flex:1;min-width:0;font-size:13.5px" autocomplete="off" spellcheck="false"></div><div id="x34cls">${clsHTML(api)}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; LINE = ERR[b.dataset.k].out; card1(api); pulse(api, 2500); const k = classify(LINE); if (k) fire(gateTrip(api, k)); };
  api.A.oninput = e => { if (e.target.id !== 'x34line') return; LINE = e.target.value; document.getElementById('x34cls').innerHTML = clsHTML(api); };
  api.A.onkeydown = api.A.onchange = null;
}
function clsHTML(api) {
  const k = classify(LINE), lp = lastPart(LINE), m = LINE.match(/Permission denied \(([^)]*)\)/), methods = m ? m[1].split(',').map(s => s.trim()) : null;
  if (!k) return `<p class="x34-note">ข้อความหลังเครื่องหมาย : ตัวสุดท้ายคือ <code>${E(lp)}</code> ซึ่งไม่ตรงกับห้าแบบในบทนี้ ให้ลอง <code>ssh -v</code> หรือถามพี่</p>`;
  const e = ERR[k];
  return `<div class="kv" style="padding:6px 16px 0"><div>หลัง : ตัวสุดท้าย</div><div><code>${E(lp)}</code></div><div>แปลว่า</div><div>${E(e.mean)}</div><div>ไล่ต่อ</div><div><b>${E(e.next)}</b></div>
    ${methods ? `<div>วิธีที่เครื่องรับ</div><div>${methods.map(x => `<code>${E(x)}</code>`).join(' ')} ${methods.includes('password') ? api.res('รับรหัสผ่าน', 'ok') : api.res('ไม่รับรหัสผ่าน', 'bad')}</div>` : ''}</div>${gateStrip(e.gate)}
    <p class="x34-note">ข้อความหลัง : ตัวสุดท้ายมาจากระบบปฏิบัติการ ข้อความเดียวกันจึงเจอในโปรแกรมอื่นได้ด้วย</p>`;
}
function tableCard(api) {
  api.cardB('แต่ละข้อความ ไล่ต่อยังไง', 'จากตารางหน้า 4', `<div class="mes"><table><thead><tr><th>#</th><th>ข้อความ</th><th>ไล่ต่อ</th></tr></thead><tbody>${Object.values(ERR).map((e, i) => `<tr><td>${i + 1}</td><td><code>${E(lastPart(e.out) || e.out)}</code></td><td>${E(e.next)}</td></tr>`).join('')}</tbody></table></div>`);
}
/* ---------- step 3: ssh -v ---------- */
let V = {net: true, key: false, cfg: true};
function vOut() {
  const o = [];
  o.push(['n', V.cfg ? 'debug1: /home/tdev/.ssh/config line 1: ' : 'debug1: Reading configuration data /etc/ssh/ssh_config']); if (V.cfg) o.push(['k', 'Applying options for sw800']);
  o.push(['', 'debug1: Connecting to 10.0.7.12 [10.0.7.12] port 22.']);
  if (!V.net) { o.push(['e', 'ssh: connect to host 10.0.7.12 port 22: Connection timed out']); return o; }
  o.push(['k', 'debug1: Connection established.']); o.push(['', 'debug1: Offering public key: /home/tdev/.ssh/id_ed25519 ED25519']);
  if (V.key) { o.push(['', 'debug1: Server accepts key: /home/tdev/.ssh/id_ed25519 ED25519']); o.push(['k', 'debug1: Authenticated to 10.0.7.12 ([10.0.7.12]:22) using "publickey".']); }
  else { o.push(['e', 'debug1: Authentications that can continue: publickey,password']); o.push(['', 'debug1: Next authentication method: password']); o.push(['k', "admin@10.0.7.12's password:"]); }
  return o;
}
function card2(api) {
  const verdict = !V.net ? 'ไม่มี Connection established แปลว่าติดเครือข่าย' : V.key ? 'ขึ้น Authenticated แปลว่าเข้าได้ด้วยกุญแจ' : 'หลัง Offering public key วนกลับมา can continue แปลว่าเครื่องไม่รับกุญแจนี้ กุญแจไม่อยู่ใน authorized_keys ของ admin';
  api.cardA('ssh -v เล่าทีละขั้น', 'สลับสถานการณ์แล้วดูสามจุด', `<div class="x34-sw"><button data-v="net" aria-pressed="${V.net}">เครือข่าย: ${V.net ? 'ถึง' : 'ไม่ถึง'}</button><button data-v="key" aria-pressed="${V.key}">กุญแจใน authorized_keys: ${V.key ? 'มี' : 'ไม่มี'}</button><button data-v="cfg" aria-pressed="${V.cfg}">ชื่อเล่นใน config: ${V.cfg ? 'มี' : 'ไม่มี'}</button></div>
    ${codeHTML([['p', PS.t + ' '], ['', 'ssh -v sw800\n']].concat(vOut().map(([c, t]) => [c, t + (c === 'n' && V.cfg && /line 1/.test(t) ? '' : '\n')])))}
    <p class="x34-note">${api.res(V.net && V.key ? 'เข้าได้' : 'ติด', V.net && V.key ? 'ok' : 'bad')} ${E(verdict)} ถ้ายังไม่พอให้ใช้ -vvv ข้อความต่างกันเล็กน้อยตามรุ่น OpenSSH แต่จุดที่ดูเหมือนเดิม</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; V[b.dataset.v] = !V[b.dataset.v]; card2(api); vCard(api); pulse(api, 2600);
    fire(V.net ? (V.key ? trip(api, 0, 'กุญแจ', 'mgmt', {cls: 'key'}).then(() => trip(api, 0, 'Authenticated', 'mgmt', {back: true, cls: 'ok'})) : trip(api, 0, 'กุญแจ', 'mgmt', {cls: 'key', bounce: 'can continue'})) : trip(api, 0, 'ssh', 'mgmt', {frac: .5, bounce: 'timed out'})); };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function vCard(api) {
  const pts = [['Applying options for …', 'ใช้บล็อกไหนใน config', V.cfg], ['Connection established.', 'เครือข่ายผ่าน', V.net], ['Offering public key → Authenticated', 'กุญแจผ่าน', V.net && V.key]];
  api.cardB('สามจุดที่ต้องหาใน ssh -v', 'เจอหรือไม่', `<div style="padding:12px 16px"><ul class="x34-mis">${pts.map(([a, b, ok], i) => `<li class="${ok ? 'ok' : 'bad'}"><i>${ok ? '✓' : i + 1}</i><span><code>${E(a)}</code><small>${E(b)} ${ok ? '' : '(ไม่เจอ)'}</small></span></li>`).join('')}</ul></div>`);
}
/* ---------- step 4: ping answers but ssh doesn't ---------- */
const NET_UP = 40, SSHD_UP = 75; // ตัวอย่าง: วินาทีหลังเปิดเครื่อง
let TS = 60, FW = false, CT = true;
function atTime(t, fw) {
  const ping = t >= NET_UP, ssh = t < NET_UP ? 'timeout' : fw ? 'timeout' : t < SSHD_UP ? 'refused' : 'in';
  return {ping, ssh};
}
function card3(api) {
  const r = atTime(TS, FW);
  api.cardA('ping ตอบ แต่ ssh ไม่ได้', 'เลื่อนเวลาหลังเปิดเครื่อง', `<div class="x34-row"><label style="flex:1">วินาทีหลังเปิดเครื่อง <b id="x34ts">${TS}</b><input type="range" id="x34t" min="0" max="120" value="${TS}" class="sl" style="width:100%"></label></div>
    <div class="x34-tl"><span style="left:0;width:${NET_UP / 1.2}%">บูต</span><span class="n" style="left:${NET_UP / 1.2}%;width:${(SSHD_UP - NET_UP) / 1.2}%">network ขึ้น</span><span class="s" style="left:${SSHD_UP / 1.2}%;width:${100 - SSHD_UP / 1.2}%">sshd เริ่ม → login</span><b style="left:${TS / 1.2}%"></b></div>
    <div class="x34-sw"><button data-f="fw" aria-pressed="${FW}">firewall ทิ้ง หรือ sshd ค้าง</button><button data-f="ct" aria-pressed="${CT}">ใส่ -o ConnectTimeout=5</button></div>
    ${codeHTML([['p', PS.t + ' '], ['', 'ping -c 3 10.0.7.12\n'], [r.ping ? 'k' : 'e', r.ping ? '3 packets transmitted, 3 received, 0% packet loss\n' : '3 packets transmitted, 0 received, 100% packet loss\n'], ['p', PS.t + ' '], ['', `ssh ${CT ? '-o ConnectTimeout=5 ' : ''}sw800\n`],
      r.ssh === 'in' ? ['p', PS.c] : ['e', `ssh: connect to host 10.0.7.12 port 22: ${r.ssh === 'refused' ? 'Connection refused' : 'Connection timed out'}`]])}
    <p class="x34-note">${E(r.ssh === 'timeout' ? (CT ? 'รอ 5 วินาทีแล้วบอก timed out สคริปต์จึงไปต่อได้' : 'ไม่ได้ใส่ ConnectTimeout ssh อาจรอเป็นนาทีกว่าจะบอก timed out') : r.ssh === 'refused' ? 'network ขึ้นแล้วแต่ sshd ยังไม่เริ่ม ถ้า console ยังพิมพ์ log บูตอยู่ แปลว่าต้องรอ ไม่ใช่เครื่องเสีย' : 'sshd พร้อมแล้ว เข้าได้')} ${r.ping && r.ssh === 'timeout' ? 'ping ตอบแต่ timed out ให้ถามพี่ก่อน อย่ารีบูตเอง' : ''}</p>
    <p class="x34-note">เวลา 40 และ 75 วินาทีเป็นตัวอย่าง ของจริงแล้วแต่รุ่น หนังสือบอกแค่ว่า network ขึ้นก่อน sshd</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x34t') return; TS = +e.target.value; const r2 = atTime(TS, FW); const keep = document.activeElement === e.target; card3(api); if (keep) document.getElementById('x34t').focus(); timeScene(api, r2); };
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; if (b.dataset.f === 'fw') FW = !FW; else CT = !CT; card3(api); timeScene(api, atTime(TS, FW)); fire(trip(api, 0, 'ssh', 'mgmt', atTime(TS, FW).ssh === 'in' ? {cls: 'ok'} : {bounce: atTime(TS, FW).ssh === 'refused' ? 'refused' : 'timed out', frac: atTime(TS, FW).ssh === 'refused' ? 1 : .97})); };
  api.A.onkeydown = api.A.onchange = null;
}
function timeScene(api, r) {
  api.qa('[data-led="mgmt"]').forEach(l => l.classList.toggle('off', !r.ping)); BLINK = r.ping ? ['mgmt'] : [];
  MON.lines = [['p', PS.t + ' ssh sw800'], r.ssh === 'in' ? ['p', PS.c] : ['e', r.ssh === 'refused' ? 'Connection refused' : 'Connection timed out']]; screen(api);
  chipAt(api, 'cpu', r.ssh === 'in' ? 'sshd พร้อม เข้าได้' : r.ssh === 'refused' ? 'network ขึ้นแล้ว sshd ยังไม่มา' : r.ping ? 'ping ตอบ แต่ timed out: ถามพี่' : 'ยังบูตอยู่ ไม่มีใครตอบ', r.ssh === 'in' ? '' : 'may'); pulse(api, 1600);
}
function treeCard(api) {
  api.cardB('ssh ไม่เข้า ไล่ตามลำดับ', 'จากหน้า 4', `<div style="padding:12px 16px"><ul class="x34-mis">${[['ping -c 3 IP ไม่ตอบ', 'ดูสายและไฟช่อง MGMT แล้วเข้า console พิมพ์ ip -br a ดู IP จริง'], ['ping ตอบ + refused', 'ดู console รอจนขึ้น login'], ['ping ตอบ + timed out', 'firewall หรือ sshd ค้าง ถามพี่ก่อนรีบูต'], ['ping ตอบ + Permission denied', 'เช็ก user รหัส กุญแจ ด้วย ssh -v']].map(([a, b], i) => `<li><i>${i + 1}</i><span><code>${E(a)}</code><small>${E(b)}</small></span></li>`).join('')}</ul></div>`);
}
/* ---------- lab: seven cases ---------- */
const CASES = [
  {k: 'boot', cmd: 'ssh sw800', err: 'refused', ping: true, con: 'boot', led: true, ans: 0},
  {k: 'ip', cmd: 'ssh admin@10.0.7.99', err: 'timeout', ping: false, con: 'login', led: true, ans: 1},
  {k: 'subnet', cmd: 'ssh admin@10.0.8.12', err: 'route', ping: false, con: 'login', led: true, ans: 2},
  {k: 'root', cmd: 'ssh root@10.0.7.12', err: 'denied', ping: true, con: 'login', led: true, ans: 3},
  {k: 'typo', cmd: 'ssh sw80', err: 'resolve', ping: null, con: 'login', led: true, ans: 4},
  {k: 'fw', cmd: 'ssh sw800', err: 'timeout', ping: true, con: 'login', led: true, ans: 5},
  {k: 'cable', cmd: 'ssh sw800', err: 'timeout', ping: false, con: 'login', led: false, ans: 6}
];
const ANS = ['รอดู console จนขึ้น login แล้ว ssh ใหม่', 'เทียบ IP กับป้ายบนโต๊ะแล้วใช้ IP ที่ถูก', 'ดู ip -br a และ ip route บน tester เรื่อง subnet', 'เช็ก user และกุญแจด้วย ssh -v', 'สะกดชื่อเล่นใหม่ แล้วเช็กด้วย ssh -G', 'ถามพี่ก่อน ไม่รีบูตเอง', 'ดูสายและไฟ link ที่ช่อง MGMT'];
let LAB = null, SCORE = {ok: 0, bad: 0}, BUSY = false;
function newLab(api) { let c; do { c = CASES[Math.floor(Math.random() * CASES.length)]; } while (LAB && LAB.c === c); LAB = {c, tx: [], used: new Set(), ans: null}; MON.lines = [['n', '# สคริปต์ ssh ไม่เข้า']]; screen(api); glow(api, []); ring(api, null); api.qa('[data-led="mgmt"]').forEach(l => l.classList.toggle('off', !c.led)); cabs(api, [], c.k === 'cable' ? ['mgmt2'] : []); }
const target = c => (c.cmd.match(/@([\d.]+)$/) || [])[1] || (c.k === 'typo' ? 'sw80' : '10.0.7.12');
function labRun(api, k) {
  const c = LAB.c, t = LAB.tx, ip = target(c); LAB.used.add(k);
  if (k === 'ssh') { t.push(['p', PS.t, c.cmd]); t.push(['e', ERR[c.err].out.replace(/10\.0\.7\.12|10\.0\.7\.99|10\.0\.8\.12/, ip)]); return gateTrip(api, c.err); }
  if (k === 'ping') {
    t.push(['p', PS.t, 'ping -c 3 ' + (c.k === 'typo' ? 'sw80' : ip)]);
    if (c.ping == null) { t.push(['e', 'ping: sw80: Name or service not known']); return api.sleep(400); }
    t.push(c.ping ? ['k', '3 packets transmitted, 3 received, 0% packet loss'] : ['e', '3 packets transmitted, 0 received, 100% packet loss']);
    return trip(api, 0, 'ping', 'mgmt', c.ping ? {ms: 1200} : {ms: 1200, frac: c.k === 'subnet' ? .1 : c.k === 'cable' ? .5 : .97, bounce: 'ไม่ตอบ'}).then(() => c.ping && trip(api, 0, 'ตอบ', 'mgmt', {back: true, cls: 'ok', ms: 1000}));
  }
  if (k === 'v') {
    t.push(['p', PS.t, c.cmd.replace('ssh', 'ssh -v')]);
    if (c.k === 'typo') { t.push(['e', 'ssh: Could not resolve hostname sw80: Name or service not known']); return api.sleep(300); }
    t.push(['o', `debug1: Connecting to ${ip} [${ip}] port 22.`]);
    if (c.err === 'refused') { t.push(['e', `ssh: connect to host ${ip} port 22: Connection refused`]); }
    else if (c.err === 'denied') { t.push(['k', 'debug1: Connection established.']); t.push(['o', 'debug1: Offering public key: /home/tdev/.ssh/id_ed25519 ED25519']); t.push(['e', 'debug1: Authentications that can continue: publickey,password']); t.push(['n', '# กุญแจฝากไว้ที่ admin แต่ ssh เข้าเป็น root']); }
    else t.push(['e', ERR[c.err].out.replace(/10\.0\.7\.12|10\.0\.7\.99|10\.0\.8\.12/, ip)]);
    return trip(api, 0, 'ssh -v', 'mgmt', {ms: 1200, frac: c.err === 'denied' || c.err === 'refused' ? 1 : .6, bounce: '?'});
  }
  if (k === 'con') {
    t.push(['p', 'console', 'กด Enter']);
    t.push(c.con === 'boot' ? ['n', '[   38.4] ... ข้อความบูตยังวิ่งอยู่ (ตัวอย่าง)'] : ['o', 'sw800 login:']);
    return trip(api, 0, 'Enter', 'con', {ms: 1300}).then(() => trip(api, 0, c.con === 'boot' ? 'boot log…' : 'login:', 'con', {back: true, cls: c.con === 'boot' ? '' : 'ok', ms: 1100}));
  }
  if (k === 'iproute') { t.push(['p', PS.t, 'ip -br a; ip route']); t.push(['o', 'eno1      UP       10.0.7.7/24']); t.push(['o', '10.0.7.0/24 dev eno1 proto kernel scope link src 10.0.7.7']); t.push(['n', '# ตัวอย่าง: tester อยู่ใน 10.0.7.0/24 เท่านั้น']); glow(api, ['tester']); return api.sleep(500); }
  if (k === 'led') { t.push(['n', `# ไฟ link ที่ช่อง MGMT: ${c.led ? 'ติด' : 'ดับ'}`]); glow(api, ['pmgmt']); ring(api, 'pmgmt'); chipAt(api, 'pmgmt', 'ไฟ MGMT ' + (c.led ? 'ติด' : 'ดับ'), c.led ? '' : 'bad'); return api.sleep(800); }
}
const LTOOLS = [['ssh', 'รันคำสั่งที่ไม่เข้า'], ['ping', 'ping -c 3'], ['v', 'ssh -v'], ['con', 'ดู console'], ['iproute', 'ip -br a; ip route'], ['led', 'ดูไฟ link ที่ MGMT']];
function labA(api) {
  api.cardA('ไล่จาก tester-07', `คำสั่งที่ไม่เข้า: ${LAB.c.cmd}`, `<div class="x34-quick">${LTOOLS.map(([k, t]) => `<button data-t="${k}" ${LAB.used.has(k) ? 'style="border-color:var(--g)"' : ''}>${E(t)}</button>`).join('')}</div>
    <div class="x34-term" style="height:210px"><div class="x34-out" id="x34out">${LAB.tx.map(txLine).join('') || '<div class="x34-n"># เริ่มจากรันคำสั่งที่ไม่เข้า แล้วอ่านบรรทัดสุดท้าย</div>'}</div></div><div style="height:14px"></div>`);
  termScroll();
  api.A.onclick = async e => {
    const b = e.target.closest('[data-t]'); if (!b || BUSY) return;
    BUSY = true; const p = labRun(api, b.dataset.t); labA(api); api.side(labSide()); MON.lines = LAB.tx.slice(-30).map(x => x[0] === 'p' ? ['p', x[1] + ' ' + x[2]] : [x[0] === 'o' ? '' : x[0], x[1]]); screen(api); pulse(api, 3000);
    try { await p; } catch (x) {} finally { BUSY = false; }
  };
  api.A.onkeydown = api.A.oninput = api.A.onchange = null;
}
function labB(api) {
  const a = LAB.ans;
  api.cardB('ทำอะไรต่อ', `ถูก ${SCORE.ok} ผิด ${SCORE.bad}`, `<div class="x34-sw" style="padding-bottom:12px">${ANS.map((t, i) => `<button data-a="${i}" ${a != null && (i === LAB.c.ans || i === a) ? `style="border-color:${i === LAB.c.ans ? 'var(--g)' : 'var(--r)'}"` : ''}>${E(t)}</button>`).join('')}</div>
    ${a != null ? `<p class="x34-note">${LAB.rev ? '<b>เฉลย</b>' : a === LAB.c.ans ? '<b style="color:var(--g)">ถูกต้อง</b>' : `<b style="color:var(--r)">ยังไม่ใช่</b> ที่ถูกคือ ${E(ANS[LAB.c.ans])}`} ${E(WHY[LAB.c.k])}</p><div class="defs" style="padding-top:0"><button data-new="1">เคสใหม่</button></div>` : '<p class="x34-note">อ่านบรรทัดสุดท้ายของ ssh ก่อน แล้วใช้ ping หรือ console ยืนยันอีกทางหนึ่ง</p>'}`);
  api.B.onclick = e => {
    if (e.target.closest('[data-new]')) { newLab(api); labA(api); labB(api); api.side(labSide()); return; }
    const b = e.target.closest('[data-a]'); if (!b || LAB.ans != null) return;
    LAB.ans = +b.dataset.a; LAB.ans === LAB.c.ans ? SCORE.ok++ : SCORE.bad++; labB(api); api.side(labSide()); pulse(api, 2000);
  };
}
const WHY = {boot: 'ping ตอบแต่ refused และ console ยังพิมพ์ log บูตอยู่ เครื่องยังไม่พร้อม ไม่ใช่เสีย', ip: 'timed out และ ping 10.0.7.99 ก็ไม่ตอบ ทั้งที่ไฟ MGMT ติดและ console ปกติ IP ที่ใช้จึงผิด',
  subnet: 'No route to host กับ 10.0.8.12 ซึ่งอยู่นอก 10.0.7.0/24 ที่ tester รู้จัก', root: 'Permission denied ถึง sshd แล้ว ssh -v แสดงว่ากุญแจถูกปฏิเสธเพราะเข้าเป็น root',
  typo: 'Could not resolve hostname sw80 ชื่อเล่นสะกดผิด ไม่มีใน config', fw: 'ping ตอบ console ปกติ แต่ ssh timed out แบบนี้อาจเป็น firewall หรือ sshd ค้าง ต้องถามพี่ก่อนรีบูต',
  cable: 'timed out และ ping ไม่ตอบ ไฟ link ที่ MGMT ดับ สายหรือพอร์ตจึงเป็นจุดแรกที่ต้องดู'};
function labSide() {
  return `<div class="blk stepc"><h3><i>?</i>ssh ไม่เข้า ไล่ให้ถึงสาเหตุ</h3><p>สคริปต์ ssh ไม่เข้า เราได้คำสั่งที่ไม่เข้ามาหนึ่งบรรทัด ให้รันแล้วอ่านบรรทัดสุดท้าย ใช้เครื่องมืออื่นยืนยัน แล้วเลือกว่าจะทำอะไรต่อ</p></div>
    <div class="blk"><div class="kv"><div>ใช้เครื่องมือไปแล้ว</div><div>${LAB.used.size} อย่าง</div><div>คะแนน</div><div>ถูก ${SCORE.ok} ผิด ${SCORE.bad}</div></div></div>`;
}
/* ---------- steps ---------- */
const STEPS = [
  {t: 'ห้าข้อความ ติดที่ด่านไหน',
    say: ['เวลา ssh เข้าไม่ได้ บรรทัดสุดท้ายที่ ssh พิมพ์ออกมาบอกได้เกือบหมดว่าติดอยู่ที่ไหน เราจึงอ่านบรรทัดนั้นก่อนเสมอ',
      'ให้นึกว่าทางจาก tester ไปถึงโปรแกรม sshd บน SW-800 มีสี่ด่าน คือชื่อกับ route สายกับ IP ตัวโปรแกรม sshd และ user กับกุญแจ',
      'ดูป้ายที่วิ่งออกจาก tester ถ้าพิมพ์ชื่อผิดเป็น sw80 ป้ายจะไปไม่ถึงไหนเลย และขึ้นว่า Could not resolve hostname',
      'ถ้า IP อยู่คนละ subnet เช่น 10.0.8.12 tester หาทางไปไม่ได้ และขึ้นว่า No route to host',
      'ถ้า IP ผิดหรือสายหลุด ป้ายจะวิ่งไปแล้วหายไปเฉย ๆ เพราะไม่มีใครตอบ ssh รอจนหมดเวลาแล้วขึ้นว่า Connection timed out',
      'ถ้าป้ายไปถึงเครื่องแต่ถูกตีกลับทันที แปลว่าเครื่องตอบ แต่ไม่มี sshd รออยู่ ข้อความคือ Connection refused',
      'ส่วน Permission denied แปลว่าเราผ่านมาถึง sshd แล้ว แต่ยืนยันตัวไม่ผ่าน',
      'ข้อความหลังเครื่องหมายโคลอนตัวสุดท้ายมาจากระบบปฏิบัติการ เราจึงเจอข้อความเดียวกันในโปรแกรมอื่นได้ด้วย'],
    p: 'อ่าน **บรรทัดสุดท้าย** ก่อน มันบอกว่า ssh ติดด่านไหน `Could not resolve` และ `No route to host` ติดที่ชื่อหรือ route, `timed out` ไม่มีใครตอบ, `refused` เครื่องตอบแต่ไม่มี sshd และ `Permission denied` ถึง sshd แล้วแต่ยืนยันตัวไม่ผ่าน',
    photos: [{f: 'switch_leds_lit.jpg', t: 'ดูแถวไฟ Link/Act บนสวิตช์ตัวบน ดวงที่ติดคือพอร์ตที่มีลิงก์ ดวงที่ดับคือไม่มีลิงก์ ตอนเจอ timed out ให้ไปดูไฟที่ช่อง MGMT แบบเดียวกันนี้'}],
    kv: [['Could not resolve hostname', 'ชื่อไม่มีใน config และ DNS'], ['No route to host', 'tester หาทางไปไม่ได้'], ['Connection timed out', 'ส่งไปแล้วไม่มีใครตอบ'], ['Connection refused', 'เครื่องตอบ แต่ไม่มี sshd']],
    mis: ['เห็น refused ตอนเพิ่งเปิดเครื่อง แล้วสรุปว่าเครื่องเสีย ควร **ดู console ก่อน**'],
    q: {q: 'ssh ขึ้น Connection refused แปลว่าอะไร', o: ['ไม่มีใครตอบเลย', 'เครื่องตอบกลับ แต่ไม่มี sshd รอที่พอร์ตนี้', 'รหัสผ่านผิด'], a: 1, w: 'refused แปลว่าเครื่องปลายทางมีชีวิตและตอบกลับมา แต่ไม่มีโปรแกรม sshd รอรับที่พอร์ต 22 ส่วนมากเพราะยังบูตไม่เสร็จ'}},
  {t: 'แต่ละข้อความ ไล่ต่อยังไง',
    say: ['เมื่อรู้ว่าติดด่านไหนแล้ว แต่ละข้อความก็มีวิธีไล่ต่อของตัวเอง',
      'ถ้าขึ้น Connection refused ให้ดู console ว่าเครื่องบูตถึงไหน และรอจนขึ้น login ก่อน',
      'ถ้าขึ้น Connection timed out ให้ ping -c 3 ไปที่ IP นั้น ดูไฟสายที่ช่อง MGMT แล้วเข้า console พิมพ์ ip -br a เพื่อดู IP จริงของเครื่อง',
      'ถ้าขึ้น No route to host ให้พิมพ์ ip -br a และ ip route บน tester เพื่อดูว่า IP ปลายทางอยู่ใน subnet ที่ tester รู้จักหรือไม่',
      'ถ้าขึ้น Permission denied ให้ดูในวงเล็บ ซึ่งบอกวิธีที่เครื่องยอมรับ ถ้ามีแค่คำว่า publickey แปลว่าเครื่องนี้ไม่รับรหัสผ่าน พิมพ์รหัสไปก็ไม่มีประโยชน์',
      'ถ้าขึ้น Host key verification failed ให้กลับไปดูบทกุญแจ ssh และถ้าขึ้น Could not resolve hostname ให้สะกดชื่อเล่นใหม่ แล้วเช็กด้วย ssh -G'],
    p: 'refused ให้ **ดู console**, timed out ให้ `ping -c 3` ดูไฟ MGMT แล้ว `ip -br a` ใน console, No route ให้ดู `ip route` บน tester, Permission denied ให้ดู **วิธีในวงเล็บ** ถ้ามีแค่ `(publickey)` แปลว่าไม่รับรหัสผ่าน',
    photos: [{f: 'console_cable.jpg', t: 'สาย console เป็นทางสำรองที่ไม่ผ่านเครือข่าย ตอน ssh ไม่เข้าเราใช้สายนี้ดูว่าเครื่องบูตถึงไหนและได้ IP อะไร'}],
    kv: [['refused', 'ดู console รอจนขึ้น login'], ['timed out', '`ping -c 3 IP` ดูไฟ MGMT แล้ว `ip -br a` ใน console'], ['No route to host', '`ip -br a` และ `ip route` บน tester'], ['(publickey)', 'เครื่องนี้ไม่รับรหัสผ่าน']],
    mis: ['ในวงเล็บมีแค่ `(publickey)` แต่ยังพยายามพิมพ์รหัส เครื่องนี้ **ไม่รับรหัสผ่าน**'],
    q: {q: 'ssh ขึ้น Permission denied (publickey). ควรทำอะไร', o: ['พิมพ์รหัสผ่านใหม่ช้า ๆ', 'เช็ก user และกุญแจ แล้วดู ssh -v', 'รีบูต SW-800'], a: 1, w: 'ในวงเล็บมีแค่ publickey แปลว่าเครื่องรับเฉพาะกุญแจ ต้องดูว่าเข้าถูก user และกุญแจอยู่ใน authorized_keys หรือไม่'}},
  {t: 'ssh -v หาแค่สามจุด',
    say: ['ถ้าข้อความบรรทัดสุดท้ายยังไม่ชัด ให้ใส่ -v เข้าไป ssh จะเล่าทุกขั้นที่ทำออกมาทีละบรรทัด',
      'จุดแรกที่ต้องหาคือ Applying options for ซึ่งบอกว่า ssh ใช้บล็อกไหนในไฟล์ config',
      'จุดที่สองคือ Connection established ดูบนจอ ถ้ามีบรรทัดนี้แปลว่าเครือข่ายผ่านแล้ว ถ้าไม่มีแปลว่าติดที่เครือข่าย',
      'จุดที่สามคือ Offering public key ถ้าหลังบรรทัดนี้วนกลับมาที่ Authentications that can continue แปลว่าเครื่องไม่รับกุญแจนี้',
      'ในตัวอย่าง ssh จึงถามรหัสผ่านของ admin เพราะกุญแจของเราไม่อยู่ใน authorized_keys ของ admin',
      'ถ้าเครื่องรับกุญแจ เราจะเห็นบรรทัด Authenticated to แทน',
      'ถ้ายังไม่พอให้ใช้ -vvv ข้อความ debug อาจต่างกันเล็กน้อยตามรุ่นของ OpenSSH แต่สามจุดที่ดูยังเหมือนเดิม'],
    p: '`ssh -v` หาแค่สามจุด คือ `Applying options for` ใช้บล็อกไหนใน config, `Connection established` **เครือข่ายผ่าน** และ `Offering public key` ถ้าวนกลับมา `can continue` แปลว่าเครื่องไม่รับกุญแจนี้',
    kv: [['Applying options for', 'ใช้บล็อกไหนใน config'], ['Connection established.', 'เครือข่ายผ่าน'], ['can continue หลัง Offering', 'เครื่องไม่รับกุญแจนี้'], ['-vvv', 'ละเอียดขึ้น ข้อความต่างกันตามรุ่น OpenSSH']],
    mis: ['อ่าน -v ทุกบรรทัดจนหลง ให้หา **แค่สามจุด** แล้วตัดสินจากตรงนั้น'],
    q: {q: 'ssh -v ไม่มีบรรทัด Connection established เลย ปัญหาอยู่ที่ไหน', o: ['เครือข่าย', 'กุญแจ', 'ไฟล์ config'], a: 0, w: 'Connection established แปลว่าต่อเครือข่ายถึงพอร์ตปลายทางได้ ถ้าไม่มีบรรทัดนี้ ssh ยังไปไม่ถึงขั้นกุญแจเลย'}},
  {t: 'ping ตอบ แต่ ssh ไม่ได้',
    say: ['บางครั้ง ping ตอบครบทุกครั้ง แต่ ssh กลับเข้าไม่ได้ ซึ่งมีสองแบบที่ต้องแยกให้ออก',
      'แบบแรกเกิดตอนเพิ่งเปิดเครื่อง ดูแถบเวลาในการ์ด network ของเครื่องขึ้นก่อน แล้ว sshd จึงเริ่มทีหลัง',
      'ในช่วงระหว่างนั้น ping จะตอบแล้ว แต่ ssh ขึ้นว่า refused เพราะ sshd ยังไม่มา ถ้า console ยังพิมพ์ log บูตอยู่แปลว่าต้องรอ ไม่ใช่เครื่องเสีย',
      'แบบที่สองคือ ping ตอบ แต่ ssh ขึ้นว่า timed out ซึ่งอาจเป็น firewall หรือ sshd ค้าง แบบนี้ให้ถามพี่ก่อน อย่ารีบูตเอง',
      'ในสคริปต์ให้ใส่ -o ConnectTimeout=5 ทุกครั้ง ถ้าไม่ใส่ ssh อาจรอเป็นนาทีกว่าจะบอกว่า timed out และสคริปต์ก็ค้างไปด้วย',
      'สรุปลำดับคือ ping ก่อน ถ้าไม่ตอบให้ดูสายกับไฟ MGMT และเข้า console ถ้าตอบให้ดูว่า ssh บอก refused timed out หรือ Permission denied แล้วไล่ตามนั้น'],
    p: 'เพิ่งเปิดเครื่อง **network ขึ้นก่อน sshd** ping จึงตอบแต่ ssh ขึ้น refused ให้ดู console แล้วรอ ส่วน ping ตอบแต่ timed out อาจเป็น firewall หรือ sshd ค้าง **ให้ถามพี่ก่อนรีบูต** และใส่ `-o ConnectTimeout=5` ในสคริปต์ทุกครั้ง',
    photos: [{f: 'rj45_ports.jpg', t: 'ช่อง RJ45 แถวนี้เป็นหัวแบบเดียวกับช่อง MGMT ของ SW-800 ถ้า ping ไม่ตอบ ให้ดูก่อนว่าสายเสียบแน่นถึงช่องและไฟ link ติดหรือไม่'}],
    kv: [['network ขึ้นก่อน sshd', 'ping ได้ แต่ refused ในช่วงบูต'], ['ping ตอบ + timed out', 'firewall หรือ sshd ค้าง ถามพี่'], ['-o ConnectTimeout=5', 'สคริปต์ไม่ค้างรอนาน'], ['console ยังพิมพ์ log', 'รอ ไม่ใช่เสีย']],
    mis: ['สคริปต์ไม่ใส่ `ConnectTimeout` ทำให้ **โปรแกรมค้างรอนาน**', 'ping ตอบแต่ timed out แล้วรีบูตเอง ที่ถูกคือ **ถามพี่ก่อน**'],
    q: {q: 'เพิ่งเปิด SW-800 ping ตอบแล้ว แต่ ssh ขึ้น Connection refused ควรทำอะไร', o: ['สรุปว่าเครื่องเสียแล้วส่งซ่อม', 'ดู console ถ้ายังบูตอยู่ให้รอจนขึ้น login', 'รีบูตเครื่องซ้ำ'], a: 1, w: 'network ขึ้นก่อน sshd ช่วงนี้ ping จึงตอบแต่ ssh ยัง refused ถ้า console ยังพิมพ์ log บูตอยู่ก็แค่ต้องรอ'}}
];
const CUES = [
  [a => { glow(a, ['mon']); ring(a, 'mon'); LIVE = ['mgmt']; chipAt(a, 'mon', 'อ่านบรรทัดสุดท้ายก่อน'); }, a => { glow(a, ['tester', 'lan', 'pmgmt', 'cpu']); ring(a, null); chipAt(a, 'lan', 'ชื่อ/route → สาย/IP → sshd → user/กุญแจ'); },
    a => { glow(a, ['tester']); ring(a, 'tester'); }, a => { glow(a, ['tester']); }, a => { glow(a, ['pmgmt']); ring(a, 'pmgmt'); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); }, a => { glow(a, ['cpu']); ring(a, 'cpu'); },
    a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', 'ข้อความหลัง : ตัวสุดท้าย มาจาก OS'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); LIVE = ['mgmt', 'con']; }, a => { cabs(a, ['con']); glow(a, ['pcon', 'dongle']); ring(a, 'pcon'); chipAt(a, 'pcon', 'refused: ดู console รอ login'); },
    a => { cabs(a, ['mgmt']); glow(a, ['pmgmt']); ring(a, 'pmgmt'); chipAt(a, 'pmgmt', 'timed out: ping ไฟ MGMT ip -br a'); }, a => { cabs(a, []); glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'No route: ip route บน tester'); },
    a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', '(publickey) = ไม่รับรหัสผ่าน', 'may'); }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', 'host key: บทกุญแจ  ชื่อผิด: ssh -G'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); LIVE = ['mgmt']; }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', '1 Applying options for sw800'); }, a => { cabs(a, ['mgmt']); glow(a, ['pmgmt']); ring(a, 'pmgmt'); chipAt(a, 'pmgmt', '2 Connection established'); },
    a => { glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', '3 Offering public key → can continue', 'bad'); }, a => { chipAt(a, 'cpu', 'กุญแจไม่อยู่ใน authorized_keys ของ admin', 'may'); }, a => { chipAt(a, 'cpu', 'รับกุญแจ = Authenticated to'); }, a => { glow(a, ['mon']); ring(a, 'mon'); chipAt(a, 'mon', '-vvv ละเอียดขึ้น จุดที่ดูเหมือนเดิม'); }],
  [a => { glow(a, ['cpu']); ring(a, 'cpu'); LIVE = ['mgmt']; }, a => { glow(a, ['sw']); ring(a, 'sw'); }, a => { LIVE = ['mgmt', 'con']; cabs(a, ['con']); glow(a, ['pcon']); ring(a, 'pcon'); },
    a => { cabs(a, ['mgmt']); glow(a, ['cpu']); ring(a, 'cpu'); chipAt(a, 'cpu', 'ping ตอบ + timed out = ถามพี่ อย่ารีบูต', 'bad'); }, a => { glow(a, ['tester']); ring(a, 'tester'); chipAt(a, 'tester', '-o ConnectTimeout=5 ทุกครั้ง'); },
    a => { glow(a, ['tester', 'pmgmt', 'cpu']); ring(a, 'pmgmt'); chipAt(a, 'pmgmt', 'ping ก่อน แล้วไล่ตามข้อความ'); }],
  [a => { glow(a, ['mon']); ring(a, 'mon'); LIVE = ['mgmt']; }, a => { glow(a, ['tester']); ring(a, 'tester'); }, a => { glow(a, ['pcon']); ring(a, 'pcon'); }, a => { glow(a, []); ring(a, null); }]
];
async function show(api, k, log) { const e = ERR[k]; await typeMon(api, PS.t, e.cmd); await gateTrip(api, k); monLine(api, 'e', lastPart(e.out) || e.out); if (log) api.log([api.B.querySelectorAll('tbody tr:not(.empty)').length + 1, `<code>${E(e.cmd)}</code>`, E(GATES[e.gate][1])]); }
async function script(api, k) {
  MON.lines = [['p', PS.t]]; screen(api);
  if (k === 0) {
    await waitSay(api, 2); PICK = 'resolve'; card0(api); await show(api, 'resolve', 1);
    await waitSay(api, 3); PICK = 'route'; card0(api); await show(api, 'route', 1);
    await waitSay(api, 4); PICK = 'timeout'; card0(api); await show(api, 'timeout', 1);
    await waitSay(api, 5); PICK = 'refused'; card0(api); await show(api, 'refused', 1);
    await waitSay(api, 6); PICK = 'denied'; card0(api); await show(api, 'denied', 1);
  } else if (k === 1) {
    await waitSay(api, 1); await show(api, 'refused'); await trip(api, 0, 'Enter', 'con'); await trip(api, 0, 'boot log…', 'con', {back: true});
    await waitSay(api, 2); await show(api, 'timeout'); await typeMon(api, PS.t, 'ping -c 3 10.0.7.99'); monLine(api, 'e', '100% packet loss');
    await waitSay(api, 3); await show(api, 'route'); await typeMon(api, PS.t, 'ip route'); monLine(api, '', '10.0.7.0/24 dev eno1 …');
    await waitSay(api, 4); LINE = 'admin@10.0.7.12: Permission denied (publickey).'; card1(api); await show(api, 'denied');
    await waitSay(api, 5); await show(api, 'resolve');
  } else if (k === 2) {
    V = {net: true, key: false, cfg: true}; card2(api); vCard(api);
    await waitSay(api, 1); await typeMon(api, PS.t, 'ssh -v sw800'); monLine(api, 'k', 'Applying options for sw800');
    await waitSay(api, 2); await trip(api, 0, 'TCP 22', 'mgmt', {ms: 1500}); monLine(api, 'k', 'Connection established.');
    await waitSay(api, 3); monLine(api, '', 'Offering public key: …ed25519'); await trip(api, 0, 'กุญแจ', 'mgmt', {cls: 'key', bounce: 'can continue'}); monLine(api, 'e', 'can continue: publickey,password');
    await waitSay(api, 4); monLine(api, 'k', "admin@10.0.7.12's password:");
    await waitSay(api, 5); V.key = true; card2(api); vCard(api); await trip(api, 0, 'กุญแจ', 'mgmt', {cls: 'key'}); await trip(api, 0, 'Authenticated', 'mgmt', {back: true, cls: 'ok'}); monLine(api, 'k', 'Authenticated to 10.0.7.12');
  } else if (k === 3) {
    TS = 0; FW = false; card3(api);
    await waitSay(api, 1); for (let t = 0; t <= 60; t += 4) { TS = t; card3(api); timeScene(api, atTime(t, false)); await api.sleep(260); }
    await waitSay(api, 2); await trip(api, 0, 'ping', 'mgmt'); await trip(api, 0, 'ssh', 'mgmt', {bounce: 'refused'}); for (let t = 60; t <= 90; t += 3) { TS = t; card3(api); timeScene(api, atTime(t, false)); await api.sleep(260); }
    await waitSay(api, 3); FW = true; card3(api); timeScene(api, atTime(TS, true)); await trip(api, 0, 'ping', 'mgmt'); await trip(api, 0, 'ssh', 'mgmt', {frac: .97, bounce: 'timed out'});
    await waitSay(api, 4); FW = false; CT = true; card3(api);
  }
  await waitSay(api, 99);
}
const STEPCARD = [api => { PICK = 'refused'; card0(api); api.cardB('ติดที่ด่านไหน', 'ตามลำดับที่กด', api.logTable(['#', 'คำสั่ง', 'ติดที่ด่าน'], 'กดเลือกข้อความในการ์ดซ้าย')); }, api => { LINE = ERR.refused.out; card1(api); tableCard(api); }, api => { V = {net: true, key: false, cfg: true}; card2(api); vCard(api); }, api => { TS = 60; FW = false; CT = true; card3(api); treeCard(api); }];

TDX.add({
  id: 'b3-4',
  title: 'ssh เข้าไม่ได้ ไล่ตามข้อความ error',
  sub: 'บรรทัดสุดท้ายที่ ssh พิมพ์บอกได้เกือบหมดว่าติดตรงไหน คือสาย IP เครื่องยังไม่พร้อม หรือ user กับกุญแจ **อ่านให้เป็นแล้วจะไม่รีบูตเครื่องโดยไม่จำเป็น**',
  cap: 'โต๊ะทดสอบ SW-800 จำลอง IP ชื่อเครื่อง และเวลาบูตเป็นตัวอย่าง',
  alt: 'โต๊ะทดสอบ: ป้ายคำสั่ง ssh วิ่งจาก tester-07 ไปตามสาย mgmt ถึง CPU ของ SW-800 และหยุดที่ด่านต่าง ๆ ตามข้อความ error',
  view: [1040, 610],
  css: CORE_CSS + `
#scene .x34-pcb{fill:#1f6b3a;stroke:#0f3d20;stroke-width:1}
#scene .x34-face{fill:#2a2e34;stroke:#15181b;stroke-width:1}
#scene .x34-key{fill:#3d434b;stroke:#1c1f23;stroke-width:.5}
.x34-gates{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:12px 16px 0;font:500 13px var(--sans)}
.x34-gates span{border:1.5px solid var(--line);padding:4px 8px}.x34-gates i{font-style:normal;color:var(--ink2)}
.x34-gates span.ok{border-color:var(--g);background:var(--gsoft);color:var(--g)}.x34-gates span.bad{border-color:var(--r);background:var(--rsoft);color:var(--r);font-weight:600}.x34-gates span.off{opacity:.45}
.x34-tl{position:relative;height:46px;margin:10px 16px 0;background:var(--soft);border:1px solid var(--line)}
.x34-tl span{position:absolute;top:0;height:28px;font:500 12px var(--sans);padding:6px 4px;box-sizing:border-box;overflow:hidden;white-space:nowrap;color:var(--ink2)}
.x34-tl span.n{background:var(--bsoft);color:var(--blue)}.x34-tl span.s{background:var(--gsoft);color:var(--g)}
.x34-tl b{position:absolute;top:0;bottom:0;width:3px;background:var(--y);margin-left:-1px}
`,
  steps: STEPS,
  draw(api) { return bench(api); },
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; setFocus(api, []); LIVE = []; BLINK = []; api.B.onclick = null; hideTokens(api); glow(api, []); cabs(api, []); ring(api, null);
    api.qa('[data-led="mgmt"]').forEach(l => l.classList.remove('off'));
    MON = {tabs: ['tester-07'], cur: 0, lines: [['p', PS.t]]}; screen(api);
  },
  step(api, k) { STEPCARD[k](api); },
  async play(api, k) { await playWith(api, () => script(api, k)); hideTokens(api); api.chip(null); glow(api, []); },
  cue(api, k, i) { if (k !== 'lab') NOW = i; try { CUES[k === 'lab' ? 4 : k]?.[i]?.(api); } catch (e) { console.error(e); } if (k === 'lab') pulse(api, 5000); },
  lab: {
    name: 'ไล่เคส ssh ไม่เข้า', run: 'ดูเฉลย',
    photos: [{f: 'switch_leds_lit.jpg', t: 'ในแถว Link/Act ดวงที่ดับคือพอร์ตที่ไม่มีลิงก์ ในเคสสายหลุด ไฟที่ช่อง MGMT จะดับแบบนี้'}],
    say: ['ในโหมดนี้ เราได้คำสั่ง ssh ที่เข้าไม่ได้มาหนึ่งบรรทัด โดยที่ยังไม่รู้สาเหตุ',
      'ให้กดรันคำสั่งนั้นก่อน แล้วอ่านบรรทัดสุดท้ายว่าติดด่านไหน',
      'จากนั้นใช้ ping, ssh -v, console หรือไฟ link ยืนยันอีกทาง แล้วเลือกว่าจะทำอะไรต่อในการ์ดขวา',
      'มีเจ็ดเคสที่สุ่มมา ถ้าติดให้กดดูเฉลย เครื่องจะไล่ให้ดูทุกเครื่องมือ'],
    enter(api) { API = api; hideTokens(api); api.chip(null); setFocus(api, []); LIVE = ['mgmt']; newLab(api); labA(api); labB(api); api.side(labSide()); pulse(api, 3000); },
    async go(api) {
      LAB.tx = []; LAB.used = new Set(); labA(api);
      for (const k of ['ssh', 'ping', 'v', 'con', 'led']) { const p = labRun(api, k); labA(api); MON.lines = LAB.tx.slice(-30).map(x => x[0] === 'p' ? ['p', x[1] + ' ' + x[2]] : [x[0] === 'o' ? '' : x[0], x[1]]); screen(api); pulse(api, 3000); await p; await api.sleep(400); }
      if (LAB.ans == null) { LAB.ans = LAB.c.ans; LAB.rev = true; } labB(api); api.side(labSide());
      await api.tween(2500, e => fxFrame(api, e * 2.5));
    }
  }
});
}
