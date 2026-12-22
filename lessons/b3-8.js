/* สรุป Linux หน้างาน · หน้า 08 lspci, LnkCap กับ LnkSta และ AER
   Facts: TestBench/handbook/summary4/p08_pcie.py (deeper: handbook-linux/src/L4.py)
   Real computation: golden compare by vendor:device + count (wc -l); BDF hex decode; LnkSta vs slot spec verdict,
   GT/s -> Gen and bandwidth GT/s x lanes x 128/130; AER counter diff before/after on both ends vs a criterion.
   Lab: four sample units, decide PASS/FAIL with the right evidence. */
{
const E = TDX.api.esc;
let I, API;
/* ---------- motion core ---------- */
let NOW = -1, LIVE = [], PH = 0;
const PATHS = {}, SPD = {};
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) { for (let t = 0; t < 900; t++) { if (NOW >= i) return; if (!talking() && t > 3) return; await api.sleep(100); } }
function ptAlong(pts, k) {
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = k * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= seg[i]; }
  return pts[0];
}
const dots = (name, n, cls = '') => Array.from({length: n}, (_, j) => `<circle class="x308-dot ${cls}" data-p="${name}" data-k="${(j / n).toFixed(3)}" r="3.6" cx="-20" cy="-20"/>`).join('');
function setFocus(api, ids) { api.qa('.x308-hl').forEach(h => { const on = ids.includes(h.id.slice(8)); h.classList.toggle('on', on); if (!on) h.style.opacity = ''; }); }
function frame(api, ph) {
  PH = ph;
  api.qa('.x308-dot').forEach(d => {
    const p = d.dataset.p, on = LIVE.includes(p.slice(0, 1)) && PATHS[p] && laneOn(p);
    d.style.opacity = on ? 1 : 0;
    if (on) { const [x, y] = ptAlong(PATHS[p], (ph * (SPD[p] || .5) + +d.dataset.k) % 1); d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); }
  });
  api.qa('.x308-hl.on').forEach(h => { h.style.opacity = (.4 + .6 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
  api.qa('.x308-spk').forEach((s, i) => { const on = ERR.includes(s.dataset.d) && Math.sin(ph * 9 + i * 2.3) > .2; s.style.opacity = on ? 1 : 0; s.setAttribute('r', on ? (5 + 4 * Math.abs(Math.sin(ph * 7))).toFixed(1) : 0); });
  api.qa('.x308-led').forEach((l, i) => { l.style.opacity = Math.sin(ph * 5 + i * 1.7) > -.3 ? 1 : .3; });
  const cur = api.q('#x308-cur'); if (cur) cur.style.opacity = (ph % 1) < .5 ? 1 : 0;
}
async function ambient(api, st) { let n = 0; for (;;) { await api.tween(1000, e => frame(api, n + e)); n++; if (st.done && !talking()) break; } }
function pulse(api, ms = 6000) { const n0 = PH; api.tween(ms, e => frame(api, n0 + e * ms / 1000)).catch(() => {}); }

/* ---------- terminal ---------- */
let TL = [];
const ROWS = 24, TX0 = 671, TY0 = 60, LH = 19.5;
const cut = s => s.length > 49 ? s.slice(0, 48) + '…' : s;
function tDraw(api) {
  const g = api.q('#x308-tl'); if (!g) return;
  const L = TL.slice(-ROWS);
  g.innerHTML = L.map((l, i) => `<text x="${TX0}" y="${TY0 + i * LH}" class="x308-t ${l[1] || ''}">${E(cut(l[0]))}</text>`).join('');
  const last = L[L.length - 1], c = api.q('#x308-cur');
  if (c) { c.setAttribute('y', TY0 + Math.max(0, L.length - 1) * LH - 12); c.setAttribute('x', TX0 + Math.min(48, last ? last[0].length : 0) * 7.22 + 2); }
}
const tSet = (api, lines) => { TL = lines.map(l => Array.isArray(l) ? l.slice() : [l, '']); tDraw(api); };
const tPush = (api, s, c = '') => { TL.push([s, c]); if (TL.length > 300) TL.splice(0, TL.length - 300); tDraw(api); };
let PROMPT = 'admin@sw800-31:~$';
async function tType(api, cmd) {
  TL.push([PROMPT + ' ', 'p']);
  for (let i = 1; i <= cmd.length; i++) { TL[TL.length - 1][0] = PROMPT + ' ' + cmd.slice(0, i); tDraw(api); await api.sleep(cmd.length > 30 ? 16 : 30); }
  await api.sleep(250);
}
async function tOut(api, lines, gap = 180) { for (const l of lines) { Array.isArray(l) ? tPush(api, l[0], l[1]) : tPush(api, l); await api.sleep(gap); } }

/* ---------- facts (page 08 figure "ต้นไม้ PCIe ของ SW-800") ---------- */
const DEV = {
  a: {bdf: '01:00.0', rp: '00:09.0', id: '14e4:f900', cls: 'Ethernet controller [0200]', name: 'Broadcom ... BCM78900 Switch ASIC [Tomahawk5]', short: 'ASIC Tomahawk5', drv: 'linux-kernel-bde', w: 4},
  n: {bdf: '02:00.0', rp: '00:0b.0', id: '144d:a808', cls: 'Non-Volatile memory controller [0108]', name: 'Samsung ... NVMe SSD Controller', short: 'NVMe SSD', drv: 'nvme', w: 4},
  e: {bdf: '03:00.0', rp: '00:0e.0', id: '8086:1533', cls: 'Ethernet controller [0200]', name: 'Intel ... I210 Gigabit Network Connection', short: 'I210 (eth0)', drv: 'igb', w: 1}
};
const GOLD = ['14e4:f900', '144d:a808', '8086:1533'];
let MISS = {a: false, n: false, e: false};
let LINK = {a: {sp: 16, w: 4}, n: {sp: 16, w: 4}, e: {sp: 2.5, w: 1}};
let ERR = [];
const laneOn = p => { const d = p[0], i = +p[1]; return !MISS[d] && i < LINK[d].w; };
const GEN = {2.5: 'Gen1', 5: 'Gen2', 8: 'Gen3', 16: 'Gen4', 32: 'Gen5', 64: 'Gen6'};
const bw = (gt, w) => gt * w * 128 / 130; // Gb/s, 128b/130b encoding (Gen3 to Gen5)

/* ---------- scene ---------- */
function draw(api) {
  I = api.iso(30, 250, 150);
  const {P, cbox, text, top} = I, f = v => v.toFixed(1);
  const face = (yF, x0, x1, z0, z1, col, cls = '') => `<polygon class="${cls}" points="${[[x0, yF, z0], [x1, yF, z0], [x1, yF, z1], [x0, yF, z1]].map(p => P(...p).map(f).join(',')).join(' ')}" style="fill:${col};stroke:#00000066;stroke-width:.6"/>`;
  let s = I.grid(-3, 15, -2, 9, 2);
  s += cbox(0, 0, 0, 11, 6, .3, '#1f6b3a') + top(.31, .1, 10.9, .1, 5.9, 'x308-pcb');
  // CPU package = root complex
  s += cbox(.7, 1.9, .31, 2.4, 2.4, .12, '#2f5f3b') + cbox(1.0, 2.2, .43, 1.8, 1.8, .22, '#b9bec6') + text(1.9, 3.1, .65, 'CPU', 'x308-sl', -2) + text(1.9, 3.1, .65, 'root complex', 'x308-sm', 12);
  // lanes: 4 to ASIC, 4 to NVMe, 1 to I210
  const lane = (d, i, pts) => { PATHS[d + i] = pts.map(p => P(...p)); SPD[d + i] = .5; return `<polyline class="x308-ln" id="x308-ln-${d}${i}" points="${I.pts(pts)}"/>`; };
  for (let i = 0; i < 4; i++) { const o = i * .14; s += lane('a', i, [[3.1, 2.2 + o, .32], [4.6, 2.2 + o, .32], [5.6, 1.4 + o, .32], [6.6, 1.4 + o, .32]]); }
  for (let i = 0; i < 4; i++) { const o = i * .14; s += lane('n', i, [[2.2 + o, 4.3, .32], [2.2 + o, 4.6, .32], [3.2 + o, 4.9 - o * 0, .32], [4.2, 4.9 + o, .32]]); }
  s += lane('e', 0, [[3.1, 3.9, .32], [7.4, 3.9, .32], [7.4, 4.6, .32]]);
  // ASIC (big BGA package, lid)
  s += cbox(6.6, .6, .31, 3.4, 3.0, .1, '#2c2f34') + cbox(7.0, 1.0, .41, 2.6, 2.2, .2, '#c4c9d0') + text(8.3, 2.1, .62, 'ASIC', 'x308-sl', -2) + text(8.3, 2.1, .62, '01:00.0', 'x308-sm', 12);
  s += `<g id="x308-xa" class="x308-x" style="opacity:0">${(() => { const [x, y] = P(8.3, 2.1, .7); return `<path d="M${f(x - 22)} ${f(y - 22)} L${f(x + 22)} ${f(y + 22)} M${f(x + 22)} ${f(y - 22)} L${f(x - 22)} ${f(y + 22)}"/>`; })()}</g>`;
  // NVMe M.2 card
  s += cbox(4.2, 4.6, .31, 3.0, .9, .08, '#1a1d22') + cbox(4.5, 4.7, .39, .9, .7, .08, '#2e3238') + cbox(5.6, 4.7, .39, .7, .7, .08, '#2e3238') + text(5.7, 5.0, .5, 'NVMe 02:00.0', 'x308-sl', 16);
  // I210 + RJ45 at front
  s += I.ic(7.2, 4.6, .8, .8, 'I210', {z: .31, pins: 6, quad: true, H: .12, fs: 9});
  s += cbox(8.6, 5.0, .31, .9, 1.0, .75, '#c9ced6') + face(6.002, 8.7, 9.4, .38, .95, '#15171a') + face(6.004, 8.72, 8.86, .99, 1.04, '#4fd18b', 'x308-led');
  s += text(9.6, 6.3, 0, 'eth0', 'x308-sm', 10);
  // sparks on the ASIC link (AER)
  const [sx, sy] = P(5.1, 1.7, .4), [nx, ny] = P(3.3, 4.8, .4);
  s += `<circle class="x308-spk" data-d="a" cx="${f(sx)}" cy="${f(sy)}" r="0"/><circle class="x308-spk" data-d="a" cx="${f(sx + 18)}" cy="${f(sy - 6)}" r="0"/><circle class="x308-spk" data-d="n" cx="${f(nx)}" cy="${f(ny)}" r="0"/>`;
  // root port labels at the CPU edge
  s += text(3.5, 2.0, .3, '00:09.0', 'x308-rp', -8) + text(2.3, 4.6, .3, '00:0b.0', 'x308-rp', 18) + text(3.6, 3.9, .3, '00:0e.0', 'x308-rp', 14);
  s += text(10.9, 6, 0, 'บอร์ด SW-800 (ตัวอย่าง)', 'nm', 26);
  const hlTop = (id, x0, x1, y0, y1, z) => `<polygon id="x308-hl-${id}" class="x308-hl" points="${I.pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
  s += hlTop('cpu', .5, 3.3, 1.7, 4.5, .7) + hlTop('asic', 6.4, 10.2, .4, 3.8, .7) + hlTop('lnk', 3.0, 6.7, 1.2, 2.8, .4) + hlTop('nvme', 4.0, 7.4, 4.4, 5.7, .5) + hlTop('i210', 7.0, 9.7, 4.4, 6.1, .5);
  s += dots('a0', 2) + dots('a1', 2) + dots('a2', 2) + dots('a3', 2) + dots('n0', 2) + dots('n1', 2) + dots('n2', 2) + dots('n3', 2) + dots('e0', 3);
  // tree (top-left)
  const box = (id, x, y, w, t1, t2) => `<g id="x308-tb-${id}" class="x308-tb"><rect x="${x}" y="${y}" width="${w}" height="34" rx="5"/><text class="x308-tb1" x="${x + 8}" y="${y + 14}">${E(t1)}</text><text class="x308-tb2" x="${x + 8}" y="${y + 28}">${E(t2)}</text></g>`;
  s += `<g id="x308-tree"><rect class="x308-box" x="14" y="8" width="620" height="108" rx="6"/><text class="x308-it" x="24" y="28">ต้นไม้ PCIe ที่ lspci -t เห็น</text>
    ${box('rc', 24, 40, 120, 'bus 00', 'CPU root complex')}
    <path class="x308-tw" d="M144 57 H164 M164 44 V96 M164 44 H176 M164 70 H176 M164 96 H176"/>
    <text class="x308-tr" x="180" y="48">00:09.0</text><text class="x308-tr" x="180" y="74">00:0b.0</text><text class="x308-tr" x="180" y="100">00:0e.0</text>
    <path class="x308-tw" d="M238 44 H262 M238 70 H262 M238 96 H262"/>
    ${box('a', 262, 30, 180, '01:00.0  14e4:f900', 'ASIC Tomahawk5')}${box('n', 448, 30, 178, '02:00.0  144d:a808', 'NVMe SSD')}
    <g id="x308-tb-e" class="x308-tb"><rect x="262" y="78" width="364" height="30" rx="5"/><text class="x308-tb1" x="270" y="98">03:00.0  8086:1533  I210 → eth0</text></g></g>
    <rect id="x308-hl-tree" class="x308-hl" x="10" y="4" width="628" height="116" rx="8"/>`;
  // link panel + AER panel (bottom)
  s += `<g id="x308-lk"><rect class="x308-box" x="14" y="448" width="384" height="98" rx="6"/><text id="x308-lkt" class="x308-it" x="24" y="468">ลิงก์ของ 01:00.0</text>
    ${['LnkCap', 'LnkSta', 'สเปกช่อง'].map((n, i) => `<text class="x308-mr" x="24" y="${490 + i * 22}">${n}</text><rect class="x308-bar0" x="96" y="${480 + i * 22}" width="200" height="13" rx="3"/><rect id="x308-bar${i}" class="x308-bar b${i}" x="96" y="${480 + i * 22}" width="0" height="13" rx="3"/><text id="x308-bt${i}" class="x308-bt" x="304" y="${491 + i * 22}"></text>`).join('')}</g>
    <rect id="x308-hl-lk" class="x308-hl" x="10" y="444" width="392" height="106" rx="8"/>
    <g id="x308-ae"><rect class="x308-box" x="410" y="448" width="226" height="98" rx="6"/><text class="x308-it" x="420" y="468">AER corrected (สะสม)</text>
    <text class="x308-mr" x="420" y="494">01:00.0 ASIC</text><text id="x308-cep" class="x308-cnt" x="626" y="494" text-anchor="end">0</text>
    <text class="x308-mr" x="420" y="518">00:09.0 root port</text><text id="x308-crp" class="x308-cnt" x="626" y="518" text-anchor="end">0</text>
    <text id="x308-aen" class="x308-fs" x="420" y="538">อ่านก่อนและหลังเทสทั้งสองฝั่ง</text></g>
    <rect id="x308-hl-ae" class="x308-hl" x="406" y="444" width="234" height="106" rx="8"/>`;
  // terminal
  s += `<rect x="655" y="8" width="375" height="538" rx="8" style="fill:#2a2e34;stroke:#15181b"/><text id="x308-tt" class="x308-mt" x="668" y="28">ssh เข้า SW-800 (ตัวอย่าง)</text>
    <rect x="663" y="38" width="359" height="500" rx="3" style="fill:#12171d"/><g id="x308-tl"></g><rect id="x308-cur" width="8" height="15" style="fill:#9fe3b5"/>
    <rect id="x308-hl-term" class="x308-hl" x="650" y="4" width="385" height="546" rx="10"/>`;
  return s;
}
function setMiss(api, m) {
  MISS = Object.assign({a: false, n: false, e: false}, m);
  for (const d of 'ane') api.q('#x308-tb-' + d).classList.toggle('miss', MISS[d]);
  api.q('#x308-xa').style.opacity = MISS.a ? 1 : 0;
  api.qa('.x308-ln').forEach(l => l.classList.toggle('off', !laneOn(l.id.slice(8))));
}
function setLink(api, d, sp, w, spec) {
  LINK[d] = {sp, w}; const D = DEV[d];
  for (let i = 0; i < 4; i++) if (PATHS[d + i]) SPD[d + i] = .12 + sp / 32;
  api.qa('.x308-ln').forEach(l => l.classList.toggle('off', !laneOn(l.id.slice(8))));
  api.q('#x308-lkt').textContent = `ลิงก์ของ ${D.bdf} ${D.short}`;
  const cap = {a: [16, 4], n: [16, 4], e: [2.5, 1]}[d], sp0 = spec || cap;
  [[cap[0], cap[1]], [sp, w], sp0].forEach(([g, n], i) => {
    api.q('#x308-bar' + i).setAttribute('width', (200 * Math.min(1, bw(g, n) / bw(16, 4))).toFixed(1));
    api.q('#x308-bt' + i).textContent = `${g}GT/s x${n}`;
  });
  api.q('#x308-bar1').classList.toggle('dn', sp < sp0[0] || w < sp0[1]);
}
function setAer(api, ep, rp, note) { api.q('#x308-cep').textContent = ep; api.q('#x308-crp').textContent = rp; if (note != null) api.q('#x308-aen').textContent = note; }
async function countUp(api, from, to) { await api.tween(1800, e => { setAer(api, Math.round(from[0] + (to[0] - from[0]) * e), Math.round(from[1] + (to[1] - from[1]) * e)); frame(api, PH + e * 1.8); }); }
const chipAt = (api, pt, t, c) => { const [x, y] = I.P(...pt); api.chip(x - 60, y, t, c); };

/* ---------- card B ---------- */
let NB = 0;
const logCard = (api, t = 'สิ่งที่อ่านได้') => { NB = 0; api.cardB(t, 'ตัวอย่าง', api.logTable(['#', 'เห็นอะไร', 'สรุป'], 'กด PLAY หรือลองเล่นการ์ดทางซ้าย')); };
const row = (api, what, res, cls = 'ok') => api.log([++NB, E(what), api.res(res, cls)], cls === 'bad' ? 'bad' : '');

/* ---------- lspci output ---------- */
const lsLine = (d, nn = true) => { const D = DEV[d]; return nn ? `${D.bdf} ${D.cls}: ${D.name} [${D.id}]` : `${D.bdf} ${D.cls.replace(/ \[.*/, '')}: ${D.name}`; };
function lspciNN(miss) { return Object.keys(DEV).filter(d => !miss[d]).map(d => lsLine(d)); }

/* ---------- step cards ---------- */
function cardGolden(api) {
  const out = lspciNN(MISS), ids = out.map(l => l.match(/\[([0-9a-f]{4}:[0-9a-f]{4})\]$/)[1]);
  const miss = GOLD.filter(g => !ids.includes(g)), asicN = ids.filter(x => x.startsWith('14e4:')).length;
  api.cardA('เทียบ lspci กับ golden', 'เทียบด้วย ID จริง', `<div class="x308-row">${Object.keys(DEV).map(d => `<label class="x308-chk"><input type="checkbox" data-m="${d}" ${MISS[d] ? 'checked' : ''}> ไม่เจอ ${E(DEV[d].short)}</label>`).join('')}</div>
    <div class="mes"><table><thead><tr><th>golden</th><th>ในเครื่อง</th></tr></thead><tbody>${GOLD.map(g => `<tr class="${ids.includes(g) ? '' : 'bad'}"><td><code>${g}</code></td><td>${ids.includes(g) ? api.res('เจอ', 'ok') : api.res('ไม่เจอ', 'bad')}</td></tr>`).join('')}</tbody></table></div>
    <div class="kv" style="padding:4px 16px 14px"><div><code>lspci -d 14e4: | wc -l</code></div><div><b class="x308-num">${asicN}</b> (ต้องเป็น 1)</div><div>สรุป</div><div>${miss.length ? api.res('FAIL ของหายไป ' + miss.length + ' ตัว', 'bad') + (MISS.a ? ' ใต้ 00:09.0 ว่าง แปลว่าเป็นเรื่องฮาร์ดแวร์หรือไฟเลี้ยง ไม่ใช่ซอฟต์แวร์' : '') : api.res('ครบตาม golden', 'ok')}</div></div>`);
  api.A.onchange = e => { const d = e.target.dataset.m; if (!d) return; MISS[d] = e.target.checked; setMiss(api, MISS); tSet(api, [['$ lspci -nn', 'p'], ...lspciNN(MISS)]); setFocus(api, ['tree', 'term']); pulse(api, 2500); cardGolden(api); };
  api.A.onclick = api.A.oninput = null;
}
let BDF = '0a:1f.3', SUDO = true, OPT = '-nn';
function decode(s) { const m = String(s).trim().match(/^(?:([0-9a-fA-F]{4}):)?([0-9a-fA-F]{2}):([0-9a-fA-F]{2})\.([0-7])$/); if (!m) return null; return {bus: parseInt(m[2], 16), dev: parseInt(m[3], 16), fn: +m[4]}; }
function optOut(o, sudo) {
  if (o === '-nn') return lspciNN({}).map(l => [l, '']);
  if (o === '-n') return Object.values(DEV).map(D => [`${D.bdf} ${D.cls.match(/\[(\d+)\]/)[1]}: ${D.id} (rev ..)`, '']);
  if (o === '-k') return [[lsLine('a', false), ''], ['        Kernel driver in use: linux-kernel-bde', 'g'], ['# ถ้าไม่มีบรรทัดนี้ = ยังไม่มี driver จับ', 'n']];
  if (o === '-tv') return [['-[0000:00]-+-09.0-[01]----00.0  ASIC Tomahawk5', ''], ['           +-0b.0-[02]----00.0  NVMe SSD', ''], ['           \\-0e.0-[03]----00.0  I210', '']];
  return sudo ? [['        LnkCap: Port #0, Speed 16GT/s, Width x4, ...', 'g'], ['        LnkSta: Speed 16GT/s, Width x4', 'g']] : [['        Capabilities: <access denied>', 'r'], ['# ไม่ได้ใส่ sudo จึงไม่เห็น LnkCap LnkSta', 'n']];
}
function cardBdf(api) {
  const d = decode(BDF);
  api.cardA('อ่าน BDF และตัวเลือกของ lspci', 'แปลงเลขฐานสิบหกจริง', `<div class="x308-row"><label>BDF <input id="x308-bdf" value="${E(BDF)}" style="width:140px" autocomplete="off" spellcheck="false"></label></div>
    <div class="kv" style="padding:8px 16px 0"><div>bus</div><div>${d ? `<b class="x308-num">${d.bus}</b> (เลขฐานสิบหก ${BDF.trim().split(':').slice(-2)[0]})` : '<span class="x308-hot">รูปแบบคือ bus:device.function เช่น 01:00.0</span>'}</div><div>device</div><div>${d ? d.dev : '-'}</div><div>function</div><div>${d ? d.fn : '-'}</div></div>
    <div class="defs">${['-nn', '-n', '-k', '-tv', '-vv'].map(o => `<button data-o="${o}" aria-pressed="${OPT === o}"><code>lspci ${o}</code></button>`).join('')}</div>
    <div class="x308-row" style="padding-top:0"><label class="x308-chk"><input type="checkbox" id="x308-sudo" ${SUDO ? 'checked' : ''}> ใส่ sudo หน้า -vv</label></div>
    <p class="defnote">ชื่อที่ lspci แสดงมาจากไฟล์ pci.ids ซึ่งแต่ละเครื่องอาจไม่เหมือนกัน จึงเทียบ golden ด้วยเลข ID</p>`);
  const run = () => { tSet(api, [[`$ ${OPT === '-vv' && SUDO ? 'sudo ' : ''}lspci ${OPT}${OPT === '-vv' ? ' -s 01:00.0 | grep Lnk' : ''}`, 'p'], ...optOut(OPT, SUDO)]); setFocus(api, ['term']); pulse(api, 2000); };
  api.A.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; OPT = b.dataset.o; run(); cardBdf(api); };
  api.A.onchange = e => { if (e.target.id !== 'x308-sudo') return; SUDO = e.target.checked; OPT = '-vv'; run(); cardBdf(api); };
  api.A.oninput = e => { if (e.target.id !== 'x308-bdf') return; BDF = e.target.value; const p = e.target.selectionStart; cardBdf(api); const el = document.getElementById('x308-bdf'); el.focus(); el.setSelectionRange(p, p); };
}
let LK = {cs: 16, cw: 4, ss: 8, sw: 4, ps: 16, pw: 4, side: 'ep'};
function linkVerdict(L) {
  const ok = L.ss >= L.ps && L.sw >= L.pw;
  return ok ? ['PASS ตรงสเปก', 'ok'] : ['FAIL ต่ำกว่าสเปกของช่อง', 'bad'];
}
function cardLink(api) {
  const L = LK, v = linkVerdict(L), dn = (a, b) => a < b ? ' (downgraded)' : '';
  const sel = (k, arr, suf = '') => `<select data-k="${k}">${arr.map(x => `<option value="${x}" ${L[k] == x ? 'selected' : ''}>${suf === 'x' ? 'x' + x : x + 'GT/s ' + GEN[x]}</option>`).join('')}</select>`;
  const showDn = L.side === 'ep';
  api.cardA('LnkCap LnkSta และสเปกของช่อง', 'คำนวณจริง', `<div class="mes"><table><thead><tr><th></th><th>Speed</th><th>Width</th></tr></thead><tbody>
    <tr><td>LnkCap (ทำได้สูงสุด)</td><td>${sel('cs', [8, 16, 32])}</td><td>${sel('cw', [1, 2, 4], 'x')}</td></tr>
    <tr><td>LnkSta (ตกลงกันได้ตอนนี้)</td><td>${sel('ss', [8, 16, 32])}</td><td>${sel('sw', [1, 2, 4], 'x')}</td></tr>
    <tr><td>สเปกของช่อง</td><td>${sel('ps', [8, 16, 32])}</td><td>${sel('pw', [1, 2, 4], 'x')}</td></tr></tbody></table></div>
    <div class="defs">${[['ep', 'อ่านฝั่ง 01:00.0 (endpoint)'], ['rp', 'อ่านฝั่ง 00:09.0 (root port)']].map(([k, t]) => `<button data-s="${k}" aria-pressed="${L.side === k}">${t}</button>`).join('')}</div>
    <div class="x308-code">LnkSta: Speed ${L.ss}GT/s${showDn ? dn(L.ss, L.cs) : ''}, Width x${L.sw}${showDn ? dn(L.sw, L.cw) : ''}</div>
    <div class="kv" style="padding:8px 16px 14px"><div>ผล</div><div>${api.res(v[0], v[1])}</div>
    <div>แบนด์วิดท์ตอนนี้</div><div><b class="x308-num">${bw(L.ss, L.sw).toFixed(1)}</b> Gb/s (${L.ss} x ${L.sw} x 128/130)</div>
    <div>ตามสเปก</div><div>${bw(L.ps, L.pw).toFixed(1)} Gb/s</div></div>
    ${!showDn && (L.ss < L.cs || L.sw < L.cw) ? '<p class="defnote"><b class="x308-hot">ฝั่ง root port ไม่ขึ้นคำว่า (downgraded)</b> ถึงลิงก์จะต่ำลงก็ตาม ต้องเทียบตัวเลขเอง</p>' : ''}`);
  api.A.onchange = e => { const k = e.target.dataset.k; if (!k) return; LK[k] = +e.target.value; setLink(api, 'a', LK.ss, LK.sw, [LK.ps, LK.pw]); setFocus(api, ['lk', 'lnk']); pulse(api, 2500); cardLink(api); };
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; LK.side = b.dataset.s; cardLink(api); };
  api.A.oninput = null;
}
let AE = {eb: 2, ea: 57, rb: 0, ra: 120, lvl: 'cor', lim: 10};
function aerVerdict(A) {
  const de = A.ea - A.eb, dr = A.ra - A.rb, mx = Math.max(de, dr);
  if (A.lvl === 'fat') return [mx > 0 ? 'FAIL ทันที' : 'ไม่เพิ่ม', mx > 0 ? 'bad' : 'ok'];
  if (A.lvl === 'nf') return [mx > 0 ? 'โดยทั่วไป FAIL ถามเกณฑ์จากพี่' : 'ไม่เพิ่ม', mx > 0 ? 'bad' : 'ok'];
  return mx > A.lim ? ['FAIL เกินเกณฑ์', 'bad'] : ['PASS อยู่ในเกณฑ์', 'ok'];
}
function cardAer(api) {
  const A = AE, v = aerVerdict(A), de = A.ea - A.eb, dr = A.ra - A.rb;
  const inp = k => `<input data-k="${k}" value="${A[k]}" inputmode="numeric" style="width:76px">`;
  api.cardA('AER อ่านก่อนและหลัง ทั้งสองฝั่ง', 'คำนวณจริง', `<div class="mes"><table><thead><tr><th>ฝั่ง</th><th>ก่อน</th><th>หลัง</th><th>เพิ่ม</th></tr></thead><tbody>
    <tr><td>01:00.0 ASIC</td><td>${inp('eb')}</td><td>${inp('ea')}</td><td><b>${de}</b></td></tr>
    <tr><td>00:09.0 root port</td><td>${inp('rb')}</td><td>${inp('ra')}</td><td><b>${dr}</b></td></tr></tbody></table></div>
    <div class="defs">${[['cor', 'Corrected'], ['nf', 'Non-Fatal'], ['fat', 'Fatal']].map(([k, t]) => `<button data-l="${k}" aria-pressed="${A.lvl === k}">${t}</button>`).join('')}</div>
    ${A.lvl === 'cor' ? `<div class="x308-row" style="padding-top:0"><label>เกณฑ์ในใบงาน (ตัวอย่าง) เพิ่มไม่เกิน ${inp('lim')} ครั้ง</label></div>` : ''}
    <div class="kv" style="padding:8px 16px 14px"><div>ผล</div><div>${api.res(v[0], v[1])}</div><div>ถ้าดูแค่ฝั่ง ASIC</div><div>เพิ่ม ${de} ครั้ง ${A.lvl === 'cor' && de <= A.lim && dr > A.lim ? '<b class="x308-hot">จะปล่อยผ่านผิด</b>' : ''}</div></div>`);
  api.A.oninput = e => { const k = e.target.dataset.k; if (!k) return; const n = parseInt(e.target.value, 10); if (isNaN(n)) return; AE[k] = n; const p = e.target.selectionStart; setAer(api, AE.ea, AE.ra); cardAer(api); const el = api.A.querySelector(`[data-k="${k}"]`); el.focus(); el.setSelectionRange(p, p); };
  api.A.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; AE.lvl = b.dataset.l; cardAer(api); };
  api.A.onchange = null;
}

/* ---------- lab: four units ---------- */
const UNITS = {
  31: {why: 'pass', sta: [16, 4], aer: [[3, 5], [0, 0]], miss: false},
  32: {why: 'fail', sta: [8, 4], aer: [[1, 2], [0, 1]], miss: false},
  33: {why: 'fail', sta: [16, 4], aer: [[0, 0], [0, 120]], miss: false},
  34: {why: 'fail', sta: null, aer: null, miss: true}
};
let LS;
function labReset() { LS = {u: 31, ran: {}, ans: {}, nosudo: false, oneside: false}; for (const u in UNITS) LS.ran[u] = {}; }
const done = u => { const r = LS.ran[u]; return UNITS[u].miss ? !!r.ls : !!(r.ls && r.lnk && r.ep && r.rp); };
function labSide() {
  const ids = Object.keys(UNITS), ok = ids.filter(u => LS.ans[u] === UNITS[u].why && done(u)).length;
  return `<div class="blk stepc"><h3><i>${ok}</i>ตรวจลิงก์ PCIe สี่ตัว</h3><p>ใบงาน (ตัวอย่าง): ASIC ต้องอยู่ครบ ลิงก์ต้องเป็น 16GT/s x4 และ AER corrected เพิ่มระหว่างเทสได้ไม่เกิน 10 ครั้งในทุกฝั่ง ให้เก็บหลักฐานให้ครบก่อนตัดสิน</p></div>
    <div class="blk"><ul class="x308-mis">${ids.map(u => { const a = LS.ans[u], r = a === UNITS[u].why && done(u); return `<li class="${a ? (r ? 'ok' : 'bad') : ''}"><i>${a ? (r ? '✓' : '!') : u}</i><span>SW-800 ตัวที่ ${u}: ${a ? (a === 'pass' ? 'PASS' : 'FAIL') + (r ? '' : done(u) ? ' ยังไม่ถูก' : ' หลักฐานยังไม่ครบ') : 'ยังไม่ตัดสิน'}</span></li>`; }).join('')}</ul></div>
    ${LS.nosudo || LS.oneside ? `<div class="blk miss"><h4>พลาดแล้ว</h4><ul>${LS.nosudo ? '<li>สั่ง <code>lspci -vv</code> โดยไม่ใส่ sudo จึงเห็นแค่ <code>&lt;access denied&gt;</code></li>' : ''}${LS.oneside ? '<li>ตัดสิน PASS จาก AER ฝั่งเดียว ฝั่ง root port อาจเป็นฝั่งที่ error ขึ้น</li>' : ''}</ul></div>` : ''}`;
}
function labCard(api) {
  const u = LS.u, cmd = (a, t) => `<button data-a="${a}">${E(t)}</button>`;
  api.cardA('เก็บหลักฐานแล้วตัดสิน', 'ตัวอย่าง', `<div class="defs">${Object.keys(UNITS).map(x => `<button data-u="${x}" aria-pressed="${+x === u}">ตัวที่ ${x}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0">${cmd('ls', 'lspci -nn -d 14e4:')}${cmd('vv0', 'lspci -vv (ไม่ใส่ sudo)')}${cmd('lnk', 'sudo lspci -vv | grep Lnk')}${cmd('ep', 'AER ฝั่ง 01:00.0 ก่อนและหลังเทส')}${cmd('rp', 'AER ฝั่ง 00:09.0 ก่อนและหลังเทส')}</div>
    <div class="defs" style="padding-top:0"><button data-v="pass" class="x308-v ${LS.ans[u] === 'pass' ? (UNITS[u].why === 'pass' ? 'ok' : 'bad') : ''}">PASS</button><button data-v="fail" class="x308-v ${LS.ans[u] === 'fail' ? (UNITS[u].why === 'fail' ? 'ok' : 'bad') : ''}">FAIL</button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-u],[data-a],[data-v]'); if (!b) return;
    if (b.dataset.u) { labUnit(api, +b.dataset.u); return; }
    if (b.dataset.v) { labVerdict(api, b.dataset.v); return; }
    labCmd(api, b.dataset.a).catch(() => {});
  };
  api.A.oninput = api.A.onchange = null;
}
function labUnit(api, u) {
  LS.u = u; const U = UNITS[u]; PROMPT = `admin@sw800-${u}:~$`;
  setMiss(api, {a: U.miss}); ERR = []; if (U.sta) setLink(api, 'a', U.sta[0], U.sta[1], [16, 4]); setAer(api, 0, 0, 'ยังไม่ได้อ่าน');
  tSet(api, [[`# ssh เข้า SW-800 ตัวที่ ${u}`, 'n']]); api.q('#x308-tt').textContent = `ssh เข้า SW-800 ตัวที่ ${u} (ตัวอย่าง)`; labCard(api); pulse(api, 2000);
}
function labVerdict(api, v) {
  const u = LS.u, U = UNITS[u], r = LS.ran[u];
  if (v === 'pass' && u === 33 && r.ep && !r.rp) LS.oneside = true;
  LS.ans[u] = v; const good = v === U.why && done(u);
  row(api, `ตัดสินตัวที่ ${u}: ${v.toUpperCase()}`, good ? 'ถูกและหลักฐานครบ' : done(u) ? 'ยังไม่ถูก' : 'เก็บหลักฐานยังไม่ครบ', good ? 'ok' : 'bad');
  labCard(api); api.side(labSide());
}
async function labCmd(api, a) {
  const u = LS.u, U = UNITS[u], r = LS.ran[u];
  if (a === 'ls') {
    await tType(api, 'lspci -nn -d 14e4:'); setFocus(api, ['tree']); r.ls = true;
    if (U.miss) { tPush(api, '(ว่าง)', 'r'); await tType(api, 'lspci -d 14e4: | wc -l'); tPush(api, '0', 'r'); tPush(api, '# ต้องเป็น 1 เก็บ lspci -nn กับ dmesg ไว้ แล้วไล่ไฟเลี้ยงกับ reset', 'n'); row(api, `ตัวที่ ${u} ไม่เจอ ASIC`, 'ฮาร์ดแวร์หรือไฟเลี้ยง', 'bad'); }
    else { tPush(api, lsLine('a')); row(api, `ตัวที่ ${u} เจอ ASIC 14e4:f900`, 'ครบ', 'ok'); }
  } else if (a === 'vv0') {
    await tType(api, 'lspci -vv -s 01:00.0 | grep -E "Lnk|Cap"'); tPush(api, '        Capabilities: <access denied>', 'r'); LS.nosudo = true; api.side(labSide());
  } else if (U.miss) { tPush(api, '# ไม่มีอุปกรณ์ 01:00.0 ให้อ่าน', 'n'); r.lnk = r.ep = r.rp = true; }
  else if (a === 'lnk') {
    await tType(api, 'sudo lspci -vv -s 01:00.0 | grep Lnk'); setFocus(api, ['lk', 'lnk']); r.lnk = true;
    const [sp, w] = U.sta, dn = sp < 16 ? ' (downgraded)' : '';
    await tOut(api, [['        LnkCap: Port #0, Speed 16GT/s, Width x4, ...', ''], [`        LnkSta: Speed ${sp}GT/s${dn}, Width x${w}`, dn ? 'r' : 'g']]);
    row(api, `ตัวที่ ${u} LnkSta ${sp}GT/s x${w}`, sp < 16 ? `${GEN[sp]} ต่ำกว่าสเปก Gen4` : 'ตรงสเปก', sp < 16 ? 'bad' : 'ok');
  } else {
    const ep = a === 'ep', bdf = ep ? '0000:01:00.0' : '0000:00:09.0', [b, af] = U.aer[ep ? 0 : 1];
    await tType(api, `cat /sys/bus/pci/devices/${bdf}/aer_dev_correctable`); tPush(api, `TOTAL_ERR_COR ${b}`); tPush(api, '# รันเทส แล้วอ่านซ้ำ', 'n');
    ERR = af - b > 10 ? ['a'] : []; setFocus(api, ['ae', 'lnk']);
    const cur = [+api.q('#x308-cep').textContent || 0, +api.q('#x308-crp').textContent || 0];
    await countUp(api, ep ? [b, cur[1]] : [cur[0], b], ep ? [af, cur[1]] : [cur[0], af]);
    tPush(api, `TOTAL_ERR_COR ${af}`, af - b > 10 ? 'r' : 'g'); r[a] = true; api.q('#x308-aen').textContent = 'หลังเทส';
    row(api, `ตัวที่ ${u} AER ${ep ? '01:00.0' : '00:09.0'} ${b} → ${af}`, `เพิ่ม ${af - b}`, af - b > 10 ? 'bad' : 'ok');
  }
  pulse(api, 2500); labCard(api);
}

/* ---------- steps ---------- */
const STEPS = [
  {t: 'lspci ต้องเห็นของครบตาม golden',
    photos: [{f: 'switch_asic.jpg', t: 'ชิป Broadcom บนบอร์ดสวิตช์แบบนี้ต่ออยู่บน PCIe ถ้า lspci มองไม่เห็นชิปที่ควรมี ให้สงสัยฮาร์ดแวร์หรือไฟเลี้ยงก่อน'}],
    say: ['ใน SW-800 ตัวชิปสำคัญคุยกับ CPU ผ่าน PCIe เริ่มจาก root complex ใน CPU ซึ่งเป็น bus ศูนย์',
      'จาก bus ศูนย์แยกเป็น root port สามช่อง และแต่ละช่องต่อไปยังอุปกรณ์หนึ่งตัว คือ ASIC, NVMe SSD และ I210 ที่เป็น eth0',
      'lspci -nn จะแสดงทุกอุปกรณ์พร้อมเลข vendor กับ device ในวงเล็บ เช่น ASIC Tomahawk5 คือ 14e4 โคลอน f900',
      'งานแรกคือเทียบรายการนี้กับ golden ทีละ ID ว่าครบหรือไม่ ไม่ใช่เทียบด้วยชื่อ เพราะชื่อมาจากไฟล์ pci.ids ที่แต่ละเครื่องอาจต่างกัน',
      'ถ้า ASIC หายไป lspci -d 14e4 ต่อด้วย wc -l จะได้ศูนย์ ทั้งที่ต้องได้หนึ่ง และใต้ root port 09.0 ใน lspci -t จะว่าง',
      'แบบนี้คือเรื่องฮาร์ดแวร์หรือไฟเลี้ยง ไม่ใช่ซอฟต์แวร์ ให้เก็บ lspci -nn กับ dmesg ไว้ แล้วไปดูไฟเลี้ยงกับสัญญาณ reset',
      'โรงงานทั่วไปมักให้ลอง power cycle จริงด้วยการตัดไฟ AC หนึ่งครั้ง แต่ห้ามรีบูตซ้ำไปเรื่อย ๆ',
      'สิ่งที่ต้องจำคือ เทียบ lspci กับ golden ด้วย ID และถ้าของหาย ให้สงสัยฮาร์ดแวร์ก่อน'],
    p: 'เทียบผลของ `lspci -nn` กับ golden **ด้วยเลข vendor:device** ไม่ใช่ชื่อ ถ้า ASIC หาย `lspci -d 14e4: | wc -l` จะได้ 0 และใต้ 00:09.0 ใน `lspci -t` จะว่าง แปลว่าเป็นเรื่อง**ฮาร์ดแวร์หรือไฟเลี้ยง**',
    kv: [['ASIC', '01:00.0 `14e4:f900` Tomahawk5'], ['NVMe SSD', '02:00.0 `144d:a808`'], ['I210 (eth0)', '03:00.0 `8086:1533`'], ['ASIC หาย', 'เก็บ `lspci -nn` กับ `dmesg` ดูไฟเลี้ยงและ reset']],
    mis: ['รีบูตซ้ำหลายรอบเพื่อให้ ASIC กลับมา ให้ power cycle จริงครั้งเดียวตามที่โรงงานกำหนด'],
    q: {q: '`lspci -d 14e4: | wc -l` ได้ 0 ทั้งที่ golden มี ASIC หนึ่งตัว ควรสงสัยอะไรก่อน', o: ['driver ยังไม่โหลด', 'ฮาร์ดแวร์หรือไฟเลี้ยง', 'ไฟล์ pci.ids เก่า'], a: 1, w: 'อุปกรณ์ไม่โผล่บนบัสเลย จึงไม่เกี่ยวกับ driver ต้องดูไฟเลี้ยงและ reset'}},
  {t: 'อ่าน BDF และเลือกตัวเลือกของ lspci',
    say: ['เลขหน้าบรรทัดของ lspci เช่น 01 โคลอน 00 จุด 0 เรียกว่า BDF ย่อมาจาก bus, device และ function',
      'ตัวเลขทั้งหมดเป็นเลขฐานสิบหก ลองพิมพ์ในการ์ด ถ้า bus เป็น 0a จะหมายถึง bus สิบ',
      'ตัวเลือกที่ใช้บ่อยคือ -nn ที่แสดงทั้งชื่อและ ID, -n ที่แสดงแค่ตัวเลข และ -t หรือ -tv ที่วาดเป็นต้นไม้',
      'lspci -k บอกว่า driver ไหนจับอุปกรณ์อยู่ ถ้าไม่มีบรรทัด Kernel driver in use แปลว่ายังไม่มี driver',
      'lspci -vv แสดงรายละเอียดทั้งหมดรวมถึงลิงก์ แต่ต้องใส่ sudo ไม่อย่างนั้นจะเห็นแค่ access denied',
      'สิ่งที่ต้องจำคือ BDF เป็นเลขฐานสิบหก และ -vv ต้องใส่ sudo ทุกครั้ง'],
    p: 'BDF คือ **bus:device.function เป็นเลขฐานสิบหก** `-nn` แสดงชื่อพร้อม ID `-k` บอก driver ที่จับอยู่ ส่วน `-vv` ต้อง**ใส่ sudo** ไม่อย่างนั้นจะเห็นแค่ `<access denied>`',
    kv: [['`-n`', 'แสดงแค่ตัวเลข'], ['`-t` / `-tv`', 'วาดเป็นต้นไม้'], ['`-k`', 'ไม่มี `Kernel driver in use` = ยังไม่มี driver'], ['ชื่อ', 'มาจาก pci.ids แต่ละเครื่องอาจต่างกัน']],
    mis: ['ลืม `sudo` กับ `-vv` แล้วคิดว่าอุปกรณ์ไม่มีข้อมูลลิงก์'],
    q: {q: 'BDF `0a:1f.3` คือ bus อะไร', o: ['bus 0', 'bus 10', 'bus 31'], a: 1, w: 'ตัวเลขเป็นฐานสิบหก 0a เท่ากับสิบ ส่วน 1f คือ device 31'}},
  {t: 'LnkCap กับ LnkSta ต้องเทียบกับสเปกของช่อง',
    photos: [{f: 'pcie_card.jpg', t: 'ขาทองที่ขอบการ์ดคือ lane ของ PCIe จำนวนคู่ขาที่ใช้งานจริงคือ Width ที่ LnkSta บอก'}],
    say: ['ใน lspci -vv มีสองบรรทัดที่ต้องอ่าน คือ LnkCap ที่บอกว่าทำได้สูงสุดเท่าไร และ LnkSta ที่บอกว่าตอนนี้ตกลงกันได้เท่าไร',
      'Speed บอก Gen ของลิงก์ แปด GT/s คือ Gen3 สิบหกคือ Gen4 สามสิบสองคือ Gen5 ส่วน Width คือจำนวน lane',
      'ดูภาพนี้ LnkCap ของ ASIC คือ 16 GT/s x4 แต่ LnkSta เหลือ 8 GT/s ลิงก์จึงวิ่งช้าลง และจุดเคลื่อนที่บนเส้นก็ช้าลงตาม',
      'ตัวที่ต้องเทียบคือ LnkSta กับสเปกของช่องในใบงาน ถ้าสเปกคือ Gen4 x4 แต่ LnkSta เป็น 8 GT/s x4 ก็ตัดสินว่า FAIL',
      'แบนด์วิดท์คิดได้จาก GT/s คูณจำนวน lane คูณ 128 ส่วน 130 Gen4 x4 ได้ประมาณ 63 Gb/s ส่วน Gen3 x4 ได้ประมาณ 31.5 Gb/s คือครึ่งเดียว',
      'ระวังว่าคำว่า downgraded จะขึ้นเฉพาะฝั่ง endpoint ฝั่ง root port ไม่ขึ้นถึงลิงก์จะต่ำลง จึงต้องเทียบตัวเลขเองเสมอ',
      'ค่า LnkSta ยังอ่านได้จาก current_link_speed และ current_link_width ใน sysfs ส่วน max_link คือค่าเดียวกับ LnkCap',
      'สิ่งที่ต้องจำคือ เทียบ LnkSta กับสเปกของช่อง ไม่ใช่เทียบแค่กับ LnkCap'],
    p: '**LnkCap** คือทำได้สูงสุด **LnkSta** คือที่ตกลงกันได้ตอนนี้ Speed บอก Gen (8 = Gen3, 16 = Gen4, 32 = Gen5, 64 = Gen6) Width คือจำนวน lane ให้**เทียบ LnkSta กับสเปกของช่อง**',
    kv: [['ตัวอย่าง', 'สเปก Gen4 x4 แต่ LnkSta 8GT/s x4 = FAIL'], ['แบนด์วิดท์', 'GT/s x lane x 128/130 Gen4 x4 ≈ 63 Gb/s'], ['sysfs', '`current_link_speed` `current_link_width` = LnkSta'], ['`(downgraded)`', 'ขึ้นเฉพาะฝั่ง **endpoint**']],
    mis: ['ดูฝั่ง root port แล้วไม่เห็น `(downgraded)` จึงคิดว่าลิงก์ปกติ', 'เทียบแค่ LnkSta กับ LnkCap โดยไม่ดูสเปกของช่อง'],
    q: {q: 'สเปกของช่องคือ Gen4 x4 แต่ LnkSta เป็น 8GT/s x4 ผลคืออะไร', o: ['PASS เพราะ width ครบ', 'FAIL เพราะความเร็วเหลือ Gen3', 'ต้องดู LnkCap ก่อน'], a: 1, w: '8GT/s คือ Gen3 ต่ำกว่าสเปก Gen4 ของช่อง แบนด์วิดท์เหลือครึ่งเดียว'}},
  {t: 'AER นับ error อ่านก่อนและหลัง ทั้งสองฝั่ง',
    say: ['AER คือตัวนับ error ของ PCIe อยู่ในไฟล์ aer_dev ของแต่ละอุปกรณ์ใต้ sys bus pci devices',
      'ตัวนับเป็นค่าสะสมตั้งแต่บูต จึงต้องอ่านก่อนเทสและหลังเทส แล้วเอามาลบกันเพื่อดูว่าเพิ่มขึ้นเท่าไร',
      'error มีสามระดับ Corrected คือฮาร์ดแวร์แก้ให้เองแล้ว ให้นับจำนวนแล้วเทียบเกณฑ์ Non-Fatal โดยทั่วไปถือว่า FAIL แต่ให้ถามเกณฑ์จากพี่ ส่วน Fatal คือ FAIL ทันที',
      'ดูตัวอย่างนี้ ฝั่ง ASIC 01:00.0 เพิ่มไม่มาก แต่ฝั่ง root port 00:09.0 เพิ่มจากศูนย์เป็น 120',
      'ถ้าอ่านแค่ฝั่ง ASIC เราจะปล่อยผ่านผิด จึงต้องอ่านทั้งสองฝั่งของลิงก์ทุกครั้ง',
      'ใน dmesg ให้ค้นด้วย grep -E ว่า AER หรือ Bus Error เพราะ kernel 6.8 ขึ้นไปพิมพ์ว่า Correctable แทน Corrected ให้ดู uname -r ด้วย',
      'สิ่งที่ต้องจำคือ อ่านก่อนและหลัง ลบกัน และอ่านทั้งสองฝั่งของลิงก์'],
    p: 'ตัวนับ `aer_dev_*` ใน `/sys/bus/pci/devices/<BDF>/` เป็น**ค่าสะสมตั้งแต่บูต** จึงต้องอ่านก่อนและหลังเทสแล้วลบกัน และต้องอ่าน**ทั้งสองฝั่งของลิงก์** Corrected เทียบเกณฑ์ Non-Fatal โดยทั่วไป FAIL Fatal คือ FAIL ทันที',
    kv: [['ตัวอย่าง', 'Receiver Error 2 → 57'], ['สองฝั่ง', '01:00.0 ไม่เพิ่ม แต่ 00:09.0 จาก 0 เป็น 120'], ['dmesg', '`grep -E "AER|Bus Error"` ดู `uname -r` ด้วย'], ['Corrected', 'ขึ้นเป็น warning `dmesg -l err` ไม่เห็น']],
    mis: ['grep หาแค่คำว่า "Corrected" kernel 6.8 ขึ้นไปพิมพ์ว่า "Correctable"', 'อ่าน AER ฝั่งเดียวของลิงก์', 'ใช้ `dmesg -l err` แล้วไม่เห็น corrected'],
    q: {q: 'ก่อนเทส aer ฝั่ง 00:09.0 เป็น 0 หลังเทสเป็น 120 ส่วนฝั่ง 01:00.0 ไม่เพิ่ม ควรทำอย่างไร', o: ['ปล่อยผ่าน เพราะฝั่ง ASIC ไม่เพิ่ม', 'นับว่าเพิ่ม 120 แล้วเทียบเกณฑ์', 'รีบูตแล้ววัดใหม่'], a: 1, w: 'error ขึ้นได้ที่ฝั่งใดฝั่งหนึ่งของลิงก์ ต้องนับทั้งสองฝั่ง'}}
];

/* ---------- cues ---------- */
const C = (f, live, chip, fn) => ({f, live, chip, fn});
const CUES = [
  [C(['cpu', 'tree'], ['a', 'n', 'e']), C(['tree', 'asic', 'nvme', 'i210'], ['a', 'n', 'e']), C(['term', 'tree'], ['a']), C(['tree'], ['a', 'n', 'e'], [[8.3, 2.1, 1.6], 'เทียบด้วย ID', 'may']),
    C(['tree', 'asic'], ['n', 'e'], [[8.3, 2.1, 1.6], 'ASIC หาย', 'bad'], api => setMiss(api, {a: true})), C(['asic', 'cpu'], ['n', 'e'], [[8.3, 2.1, 1.6], 'ฮาร์ดแวร์หรือไฟเลี้ยง', 'bad']), C(['asic'], ['n', 'e'], [[8.3, 2.1, 1.6], 'power cycle ครั้งเดียว', 'may']), C(['tree'], ['a', 'n', 'e'], null, api => setMiss(api, {}))],
  [C(['tree'], ['a', 'n', 'e']), C(['tree'], ['a']), C(['term'], ['a', 'n', 'e']), C(['term'], ['a']), C(['term'], ['a'], [[5.1, 1.7, 1.5], 'sudo lspci -vv', 'may']), C(['tree', 'term'], ['a', 'n', 'e'])],
  [C(['lk', 'asic'], ['a']), C(['lk', 'lnk'], ['a']), C(['lnk', 'lk'], ['a'], [[5.1, 1.7, 1.5], '8GT/s = Gen3', 'bad'], api => setLink(api, 'a', 8, 4, [16, 4])), C(['lk'], ['a'], [[5.1, 1.7, 1.5], 'FAIL ต่ำกว่าสเปก', 'bad']),
    C(['lk'], ['a']), C(['cpu', 'term'], ['a'], [[3.5, 2.0, 1.4], 'ฝั่งนี้ไม่ขึ้น downgraded', 'may']), C(['term'], ['a']), C(['lk'], ['a'])],
  [C(['ae', 'asic'], ['a']), C(['ae'], ['a']), C(['ae', 'lnk'], ['a']), C(['ae', 'cpu'], ['a'], [[3.5, 2.0, 1.4], '00:09.0 เพิ่ม 120', 'bad']), C(['ae'], ['a'], [[8.3, 2.1, 1.6], 'ฝั่งนี้ดูปกติ', 'may']), C(['term'], ['a']), C(['ae', 'lnk'], ['a'])],
  [C(['tree'], ['a', 'n', 'e']), C(['tree', 'term'], ['a']), C(['lk', 'ae'], ['a']), C(['ae'], ['a'])]
];
async function script(api, k) {
  PROMPT = 'admin@sw800-31:~$'; tSet(api, [[PROMPT + ' ', 'p']]);
  if (k === 0) {
    await waitSay(api, 2); await tType(api, 'lspci -nn'); await tOut(api, lspciNN({}), 400); row(api, 'เทียบกับ golden 3 ID', 'ครบ', 'ok');
    await waitSay(api, 4); await tType(api, 'lspci -d 14e4: | wc -l'); tPush(api, '0', 'r'); await tType(api, 'lspci -t'); await tOut(api, [['-[0000:00]-+-09.0-[01]--', 'r'], '           +-0b.0-[02]----00.0', '           \\-0e.0-[03]----00.0']);
    row(api, 'ASIC หาย wc -l ได้ 0', 'FAIL ฮาร์ดแวร์หรือไฟเลี้ยง', 'bad'); cardGolden(api);
  } else if (k === 1) {
    await waitSay(api, 1); BDF = '0a:1f.3'; cardBdf(api); row(api, 'BDF 0a:1f.3', 'bus 10 device 31 function 3', 'ok');
    await waitSay(api, 2); await tType(api, 'lspci -tv'); await tOut(api, optOut('-tv'));
    await waitSay(api, 3); await tType(api, 'lspci -k -s 01:00.0'); await tOut(api, optOut('-k').slice(0, 2));
    await waitSay(api, 4); await tType(api, 'lspci -vv -s 01:00.0 | grep Cap'); tPush(api, '        Capabilities: <access denied>', 'r'); row(api, 'ไม่ใส่ sudo', 'access denied', 'bad');
  } else if (k === 2) {
    setLink(api, 'a', 16, 4, [16, 4]);
    await waitSay(api, 0); await tType(api, 'sudo lspci -vv -s 01:00.0 | grep Lnk');
    await waitSay(api, 2); await tOut(api, [['        LnkCap: Port #0, Speed 16GT/s, Width x4, ...', ''], ['        LnkSta: Speed 8GT/s (downgraded), Width x4', 'r']], 500);
    await waitSay(api, 3); row(api, 'สเปก Gen4 x4 แต่ LnkSta 8GT/s x4', 'FAIL', 'bad');
    await waitSay(api, 4); row(api, 'Gen4 x4 ≈ 63 Gb/s และ Gen3 x4 ≈ 31.5 Gb/s', 'เหลือครึ่งเดียว', 'may');
    await waitSay(api, 5); await tType(api, 'sudo lspci -vv -s 00:09.0 | grep LnkSta'); tPush(api, '        LnkSta: Speed 8GT/s, Width x4', 'y');
    await waitSay(api, 6); await tType(api, 'cat /sys/bus/pci/devices/0000:01:00.0/current_link_speed'); tPush(api, '8.0 GT/s PCIe', 'r');
  } else {
    setLink(api, 'a', 16, 4, [16, 4]); setAer(api, 0, 0, 'ก่อนเทส'); AE = {eb: 2, ea: 57, rb: 0, ra: 120, lvl: 'cor', lim: 10}; cardAer(api);
    await waitSay(api, 0); await tType(api, 'ls /sys/bus/pci/devices/0000:01:00.0/ | grep aer'); await tOut(api, ['aer_dev_correctable', 'aer_dev_fatal', 'aer_dev_nonfatal']);
    await waitSay(api, 1); setAer(api, 2, 0, 'ก่อนเทส'); row(api, 'ก่อนเทส 01:00.0 = 2 และ 00:09.0 = 0', 'จดไว้', 'ok');
    await waitSay(api, 3); ERR = ['a']; setAer(api, 2, 0, 'ระหว่างเทส'); await countUp(api, [2, 0], [2, 120]); setAer(api, 2, 120, 'หลังเทส');
    row(api, 'หลังเทส 01:00.0 = 2 และ 00:09.0 = 120', 'root port เพิ่ม 120', 'bad'); AE = {eb: 2, ea: 2, rb: 0, ra: 120, lvl: 'cor', lim: 10}; cardAer(api);
    await waitSay(api, 5); await tType(api, 'sudo dmesg -T | grep -E "AER|Bus Error" | tail -n 2'); tPush(api, '... pcieport 0000:00:09.0: AER: Correctable error ...', 'y'); await tType(api, 'uname -r'); tPush(api, '6.8.0-... (ตัวอย่าง)');
  }
}

TDX.add({
  id: 'b3-8',
  title: 'lspci, LnkCap กับ LnkSta และ AER',
  sub: 'ชิปสำคัญใน SW-800 คุยกับ CPU ผ่าน PCIe ต้องตรวจให้ได้ว่า**ชิปอยู่ครบ ลิงก์วิ่งเต็มสเปก และไม่มี error เพิ่มระหว่างเทส**',
  cap: 'บอร์ด SW-800 ตัวอย่าง เส้นทองคือ lane ของ PCIe เลขเครื่องและตัวเลขนับเป็นตัวอย่าง',
  alt: 'บอร์ดสวิตช์ CPU ต่อ lane PCIe ไป ASIC NVMe และ I210 มีต้นไม้ PCIe ด้านบน แถบ LnkCap LnkSta สเปก และตัวนับ AER สองฝั่งด้านล่าง จอ ssh ด้านขวา',
  view: [1040, 600],
  css: `
#scene .nm{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x308-sl{paint-order:stroke;stroke:#22262b;stroke-width:3px;font:700 12px var(--mono);fill:#fff}
#scene .x308-sm{paint-order:stroke;stroke:#22262b;stroke-width:3px;font:500 10.5px var(--mono);fill:#e8ebef}
#scene .x308-rp{paint-order:stroke;stroke:#103b22;stroke-width:3px;font:600 10.5px var(--mono);fill:#f4c64e}
#scene .x308-pcb{fill:#1f6b3a;stroke:#103b22;stroke-width:1}
#scene .x308-ln{fill:none;stroke:#d9b45a;stroke-width:2.2;stroke-linejoin:round}
#scene .x308-ln.off{stroke:#5d7f68;stroke-dasharray:4 4}
#scene .x308-x path{stroke:var(--r);stroke-width:5;stroke-linecap:round}
#scene .x308-spk{fill:#ff5a4a;stroke:#fff;stroke-width:1.2}
#scene .x308-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0}
#scene .x308-hl.on{opacity:1}
#scene .x308-dot{fill:#fff4c2;stroke:#7a5200;stroke-width:1;opacity:0}
#scene .x308-box{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x308-it{font:600 13px var(--sans);fill:var(--ink)}
#scene .x308-mr{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x308-fs{font:500 11.5px var(--sans);fill:var(--ink2)}
#scene .x308-tb rect{fill:var(--gsoft);stroke:var(--g);stroke-width:1.4}
#scene .x308-tb1{font:600 11.5px var(--mono);fill:var(--ink)}#scene .x308-tb2{font:500 11px var(--sans);fill:var(--ink2)}
#scene .x308-tb.miss rect{fill:var(--rsoft);stroke:var(--r);stroke-dasharray:5 3}#scene .x308-tb.miss text{fill:var(--r)}
#scene .x308-tw{fill:none;stroke:var(--ink2);stroke-width:1.4}
#scene .x308-tr{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x308-bar0{fill:var(--soft);stroke:var(--line)}
#scene .x308-bar{transition:width .4s}#scene .x308-bar.b0{fill:#9aa6b2}#scene .x308-bar.b1{fill:var(--g)}#scene .x308-bar.b1.dn{fill:var(--r)}#scene .x308-bar.b2{fill:var(--blue)}
#scene .x308-bt{font:600 11.5px var(--mono);fill:var(--ink)}
#scene .x308-cnt{font:700 17px var(--mono);fill:var(--ink)}
#scene .x308-mt{font:500 12px var(--sans);fill:#c9ced6}
#scene .x308-t{font:500 12px var(--mono);fill:#d8dde2;white-space:pre}
#scene .x308-t.p{fill:#8fe0b9}#scene .x308-t.r{fill:#ff9b9b}#scene .x308-t.y{fill:#f4c64e}#scene .x308-t.g{fill:#9fe3b5}#scene .x308-t.n{fill:#9aa6b2;font-family:var(--sans)}
.x308-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px 0;font-size:14px}
.x308-row input:not([type=checkbox]),.mes input{height:36px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 14px var(--mono);color:var(--ink)}
.mes select{height:36px;border:1px solid var(--line);background:var(--soft);font:500 13px var(--mono)}
.x308-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--sans)}
.x308-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13px var(--mono);white-space:pre-wrap;word-break:break-all}
.x308-hot{color:var(--r)}.x308-num{font:700 18px var(--mono);color:var(--blue)}
.x308-v{min-width:90px}.x308-v.ok{background:var(--gsoft);border-color:var(--g)!important}.x308-v.bad{background:var(--rsoft);border-color:var(--r)!important}
.x308-mis{list-style:none;margin:0;padding:0}
.x308-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x308-mis li i{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 11px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x308-mis li.ok i{background:var(--g);color:#fff}.x308-mis li.bad i{background:var(--r);color:#fff}
`,
  steps: STEPS,
  draw,
  init(api) { API = api; },
  before(api, k) {
    API = api; NOW = -1; LIVE = ['a', 'n', 'e']; ERR = []; api.chip(null); setFocus(api, []);
    setMiss(api, {}); setLink(api, 'n', 16, 4); setLink(api, 'e', 2.5, 1); setLink(api, 'a', k === 2 ? 8 : 16, 4, [16, 4]); setAer(api, 0, 0, 'อ่านก่อนและหลังเทสทั้งสองฝั่ง');
    BDF = '0a:1f.3'; SUDO = true; OPT = '-nn'; LK = {cs: 16, cw: 4, ss: 8, sw: 4, ps: 16, pw: 4, side: 'ep'}; AE = {eb: 2, ea: 57, rb: 0, ra: 120, lvl: 'cor', lim: 10};
    PROMPT = 'admin@sw800-31:~$'; api.q('#x308-tt').textContent = 'ssh เข้า SW-800 (ตัวอย่าง)';
    logCard(api); tSet(api, [[PROMPT + ' ', 'p']]); frame(api, 0);
  },
  step(api, k) { [cardGolden, cardBdf, cardLink, cardAer][k](api); },
  async play(api, k) {
    const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
    try { await script(api, k); } finally { st.done = true; }
    await amb;
  },
  cue(api, k, i) {
    if (k !== 'lab') NOW = i;
    const c = CUES[k === 'lab' ? 4 : k]?.[i]; if (!c) return;
    setFocus(api, c.f || []); if (c.live) LIVE = c.live;
    if (c.chip) chipAt(api, ...c.chip); else api.chip(null);
    try { c.fn?.(api); } catch (e) { console.error(e); }
    if (k === 'lab') pulse(api, 7000);
  },
  lab: {
    name: 'ตรวจลิงก์ PCIe สี่ตัว', run: 'ดูตัวอย่างหนึ่งตัว',
    photos: [{f: 'pcie_card.jpg', t: 'ลิงก์บนบอร์ด SW-800 เป็น lane แบบเดียวกับขาทองของการ์ดนี้ เพียงแต่เดินเป็นลายทองแดงบนบอร์ดแทน'}],
    say: ['ในโหมดนี้ มี SW-800 สี่ตัว ให้เลือกทีละตัว แล้วเก็บหลักฐานด้วยปุ่มคำสั่งในการ์ด',
      'เริ่มจาก lspci ว่า ASIC อยู่ครบหรือไม่ แล้วอ่าน LnkSta ด้วย sudo เทียบกับสเปก 16 GT/s x4',
      'จากนั้นอ่าน AER ก่อนและหลังเทสทั้งฝั่ง ASIC และฝั่ง root port แล้วเทียบกับเกณฑ์สิบครั้ง',
      'เมื่อหลักฐานครบแล้วจึงกด PASS หรือ FAIL ระวังตัวที่ error ขึ้นแค่ฝั่งเดียว'],
    enter(api) {
      API = api; api.chip(null); setFocus(api, []); LIVE = ['a', 'n', 'e']; ERR = []; labReset();
      setLink(api, 'n', 16, 4); setLink(api, 'e', 2.5, 1); logCard(api, 'สิ่งที่ตรวจไป'); labUnit(api, 31); api.side(labSide()); frame(api, 0);
    },
    async go(api) {
      labUnit(api, 33); api.chip(700, 560, 'ตัวอย่าง: ตัวที่ 33');
      for (const a of ['ls', 'lnk', 'ep', 'rp']) { await labCmd(api, a); await api.sleep(1000); }
      labVerdict(api, 'fail'); api.chip(null);
    }
  }
});
}
