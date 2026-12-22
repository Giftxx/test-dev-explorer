/* สรุป Linux (เล่ม 3) · หน้า 19 ตัวนับก่อนหลัง soak, container, log และ DIAG
   Facts: TestBench/handbook/summary4/p19_soak.py (deeper: handbook-linux/src/L8.py 8.4-8.7)
   Real computation: counter delta post - pre and the page's pass rules, the poll wait (60 s example),
   the awk/grep "all six columns zero" filter, container Up time vs uptime, BER = errors / (rate x time),
   which blocks each loopback point covers, and the six-step order in the lab. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const n0 = v => Math.round(v).toLocaleString('en-US');
const sci = (v, d = 1) => { if (!isFinite(v) || v <= 0) return '0'; const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(d)}e${e}`; };

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const PORTS = [0, 8, 16, 24, 32, 40, 48, 56].map(n => 'Ethernet' + n);
const CX = i => 1 + i * 1.55;
const LOOP = j => { const a = CX(2 * j) + .55, b = CX(2 * j + 1) + .55, y = 6.2 + (j % 2) * .5; return [[a, 5, .55], [a, y, .05], [b, y, .05], [b, 5, .55]]; };
// containers are placed by screen position (sx, sy of the box centre); world coords are filled in by draw()
const DBS = [810, 392], CTS = {swss: [690, 300], pmon: [935, 300], syncd: [690, 470], show: [935, 470]};
const DB = [0, 0], CT = {swss: [0, 0], pmon: [0, 0], syncd: [0, 0], show: [0, 0]};
const ISO = {K: 22, OX: 270, OY: 262};
const W = (sx, sy) => { const cx = ISO.K * .866, cy = ISO.K * .5, a = (sx - ISO.OX) / cx, b = (sy - ISO.OY) / cy; return [(a + b) / 2, (b - a) / 2]; };
const CTD = {swss: 'ค่าตั้ง → ตาราง', pmon: 'PSU พัดลม โมดูล', syncd: 'ส่งค่าลงชิป ASIC', show: 'อ่านจาก database'};
const TL = 8, TB = [];
const TX = 470, TY = 8, TW = 560, PX = 10, PY = 8, PW = 450, PH = 208;

function termSVG() {
  const h = 40 + TL * 21;
  let s = `<g class="x319-term"><rect class="tbg" x="${TX}" y="${TY}" width="${TW}" height="${h}" rx="8"/>
    <rect class="tbar" x="${TX}" y="${TY}" width="${TW}" height="24" rx="8"/><rect class="tbar" x="${TX}" y="${TY + 14}" width="${TW}" height="10"/>
    <circle cx="${TX + 14}" cy="${TY + 12}" r="4" class="d1"/><circle cx="${TX + 28}" cy="${TY + 12}" r="4" class="d2"/><circle cx="${TX + 42}" cy="${TY + 12}" r="4" class="d3"/>
    <text class="ttl" id="ttl" x="${TX + 58}" y="${TY + 16.5}">admin@sw800 (SONiC)</text>`;
  for (let i = 0; i < TL; i++) s += `<text class="tl" id="tl${i}" x="${TX + 12}" y="${TY + 44 + i * 21}"></text>`;
  return s + '</g>';
}
function trender(api) {
  const L = TB.slice(-TL);
  for (let i = 0; i < TL; i++) {
    const el = api.q('#tl' + i), ln = L[i];
    if (ln == null) { el.textContent = ''; el.setAttribute('class', 'tl'); continue; }
    const t = typeof ln === 'string' ? ln : ln.t; el.textContent = t; el.setAttribute('class', 'tl ' + (ln.c || (/^(\$|admin@|tdev@)/.test(t) ? 'cmd' : '')));
  }
}
const tset = (api, lines) => { TB.length = 0; TB.push(...lines); trender(api); };
const tadd = (api, ln) => { TB.push(ln); trender(api); };
async function ttype(api, text, ms = 1100) {
  TB.push({t: '', c: 'cmd'}); const k = TB.length - 1;
  await api.tween(ms, (e, q) => { TB[k] = {t: text.slice(0, Math.ceil(q * text.length)), c: 'cmd'}; trender(api); });
}
async function runCmd(api, cmd, out = [], gap = 240) { api.log([`<code>${E(cmd.replace(/^(admin@sw800|tdev@tester-07):~\$ /, ''))}</code>`]); await ttype(api, cmd); for (const l of out) { await api.sleep(gap); tadd(api, l); } }
const ttl = (api, t) => { api.q('#ttl').textContent = t; };

const pnl = (api, title, body) => { api.q('#pnl').innerHTML = `<rect class="pbg" x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="8"/><text class="pt" x="${PX + 14}" y="${PY + 22}">${E(title)}</text>${body}`; };
const ptx = (x, y, s, c = '', a = 'start') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${E(s)}</text>`;

/* ---------- counters (sample) ---------- */
let C, stage = -1, files = [];
const zero = () => { C = {}; PORTS.slice(0, 4).forEach(p => { C[p] = {rx: 0, corr: 0, unc: 0}; }); };
const preVals = () => { zero(); C.Ethernet16.rx = 37; C.Ethernet0.corr = 120; C.Ethernet8.corr = 95; C.Ethernet16.corr = 210; C.Ethernet24.corr = 88; };
preVals();
const STG = [['1 เก็บค่าเดิม', 'save ลงไฟล์'], ['2 ล้างตัวนับ', 'sonic-clear'], ['3 soak', 'วิ่ง traffic'], ['4 รอ 1 รอบ', 'ให้ตัวนับทัน'], ['5 save หลัง', 'errors fec'], ['6 ตัดสิน', 'เทียบเกณฑ์']];
function pnlSoak(api, mk) {
  let b = '';
  STG.forEach(([h, s], i) => {
    const x = PX + 12 + i * 72, on = i === stage, done = i < stage;
    b += `<rect class="stg ${on ? 'on' : done ? 'done' : ''}" x="${x}" y="${PY + 34}" width="66" height="44" rx="6"/>` + ptx(x + 33, PY + 52, h, 'sh', 'middle') + ptx(x + 33, PY + 69, s, 'ss', 'middle');
  });
  if (stage >= 0) { const x = PX + 12 + stage * 72 + 33; b += `<polygon class="mkr" id="mkr" points="${x - 7},${PY + 92} ${x + 7},${PY + 92} ${x},${PY + 83}"/>`; }
  b += ptx(PX + 14, PY + 112, 'พอร์ต', 'ph') + ptx(PX + 170, PY + 112, 'RX_ERR', 'ph', 'end') + ptx(PX + 270, PY + 112, 'FEC_CORR', 'ph', 'end') + ptx(PX + 380, PY + 112, 'FEC_UNCORR', 'ph', 'end');
  PORTS.slice(0, 4).forEach((p, i) => {
    const y = PY + 132 + i * 19, c = C[p];
    b += ptx(PX + 14, y, p, 'pk' + (p === mk ? ' hot' : '')) + ptx(PX + 170, y, n0(c.rx), c.rx ? 'pv bad' : 'pv', 'end') + ptx(PX + 270, y, n0(c.corr), 'pv', 'end') + ptx(PX + 380, y, n0(c.unc), c.unc ? 'pv bad' : 'pv', 'end');
  });
  b += ptx(PX + 400, PY + 112, 'ไฟล์', 'ph') + files.slice(-4).map((f, i) => `<rect class="file" x="${PX + 398}" y="${PY + 120 + i * 20}" width="44" height="16" rx="2"/>` + ptx(PX + 420, PY + 132 + i * 20, f, 'fn', 'middle')).join('');
  pnl(api, 'หกขั้นเก็บตัวนับรอบ soak (ค่าตัวอย่าง)', b);
}
function pnlAfter(api, hl) {
  const rows = [['Ethernet0', 'U', 0, 0, 0, 0, 0, 0], ['Ethernet8', 'U', 0, 0, 0, 0, 0, 0], ['Ethernet16', 'U', 0, 0, 0, 0, 0, 0], ['Ethernet24', 'U', 1284, 0, 0, 0, 0, 0]];
  let b = ptx(PX + 14, PY + 46, 'IFACE', 'ph') + ['RX_ERR', 'RX_DRP', 'RX_OVR', 'TX_ERR', 'TX_DRP', 'TX_OVR'].map((h, i) => ptx(PX + 150 + i * 50, PY + 46, h, 'ph sm', 'end')).join('');
  rows.forEach((r, i) => {
    const y = PY + 70 + i * 24, bad = r.slice(2).some(v => v), show = !hl || bad;
    b += `<rect class="row ${bad ? 'bad' : ''} ${hl && !bad ? 'cut' : ''}" x="${PX + 8}" y="${y - 16}" width="${PW - 16}" height="22" rx="3"/>`;
    b += ptx(PX + 14, y, r[0], show ? 'pk' : 'pk cut') + r.slice(2).map((v, k) => ptx(PX + 150 + k * 50, y, n0(v), v ? 'pv bad' : show ? 'pv' : 'pv cut', 'end')).join('');
  });
  b += ptx(PX + 14, PY + 180, hl ? 'awk + grep ตัดบรรทัดที่เป็น 0 ครบหกช่องออก เหลือแค่ Ethernet24' : 'หลัง soak 12 ชั่วโมง (ตัดบางคอลัมน์)', hl ? 'pv' : 'ps');
  b += ptx(PX + 14, PY + 199, 'ดูส่วนต่างก่อนกับหลัง ไม่ใช่ค่ารวม', 'ps');
  pnl(api, 'show interfaces counters errors (ตัวอย่าง)', b);
}
let CS = {swss: 'Up 2 days', pmon: 'Up 2 days', syncd: 'Up 2 days', database: 'Up 2 days'};
function pnlDocker(api) {
  let b = ptx(PX + 14, PY + 46, 'NAMES', 'ph') + ptx(PX + 160, PY + 46, 'STATUS', 'ph');
  Object.entries(CS).forEach(([k, v], i) => { const y = PY + 72 + i * 24, bad = !/days/.test(v); b += ptx(PX + 14, y, k, 'pk') + ptx(PX + 160, y, v, bad ? 'pv bad' : 'pv'); });
  b += ptx(PX + 14, PY + 176, 'Uptime ของเครื่อง: up 2 days', 'ps') + ptx(PX + 14, PY + 196, 'ล้มแล้วหายจาก docker ps ต้องใช้ docker ps -a', 'ps');
  pnl(api, 'docker ps -a (ตัวอย่าง)', b);
}
const LB = [['ชิป', 'SerDes'], ['ลายวงจร', 'บนบอร์ด'], ['ช่องเสียบ', 'cage'], ['โมดูล', 'ฝั่ง host'], ['โมดูล', 'ฝั่งแสง']];
const LOOPS = [['วนในชิป', 0, 'ไม่ผ่านลายวงจร'], ['loopback module', 2, 'ใช้มากในไลน์'], ['host-side (CMIS)', 3, 'วนที่โมดูลฝั่ง host'], ['media-side (CMIS)', 4, 'วนที่โมดูลฝั่งแสง']];
let loopSel = 1;
function pnlLoop(api) {
  let b = '';
  LB.forEach(([a, s], i) => { const x = PX + 14 + i * 86, cov = i <= LOOPS[loopSel][1]; b += `<rect class="lb ${cov ? 'cov' : ''} ${i >= 3 ? 'mod' : ''}" x="${x}" y="${PY + 36}" width="76" height="44" rx="6"/>` + ptx(x + 38, PY + 54, a, 'sh', 'middle') + ptx(x + 38, PY + 71, s, 'ss', 'middle'); if (i < 4) b += `<line class="lk" x1="${x + 76}" x2="${x + 86}" y1="${PY + 58}" y2="${PY + 58}"/>`; });
  const xe = PX + 14 + LOOPS[loopSel][1] * 86 + 60;
  b += `<path class="lp" d="M${PX + 30} ${PY + 84} V${PY + 100} H${xe} V${PY + 84}"/><circle id="lpdot" class="lpd" r="5" cx="${PX + 30}" cy="${PY + 100}"/>`;
  b += ptx(PX + 14, PY + 124, `${LOOPS[loopSel][0]}: ${LOOPS[loopSel][2]}`, 'pv');
  b += ptx(PX + 14, PY + 150, 'BER = บิตผิด ÷ (ความเร็ว × เวลา)', 'pv') + ptx(PX + 14, PY + 172, '51 ÷ (106.25e9 × 120) = 51 ÷ 1.275e13 = 4.0e-12', 'ps') + ptx(PX + 14, PY + 194, 'lane 5 ได้ 1e-5 จึงแย่กว่าราว 2.5 ล้านเท่า (ค่าตัวอย่าง)', 'ps');
  pnl(api, 'loopback และ BER', b);
}

/* ---------- step cards ---------- */
let D = {pre: {rx: 37, unc: 0}, post: {rx: 37, unc: 0}, cleared: false, wait: 30};
function cardDelta(api) {
  const poll = 60, dRx = D.cleared ? D.post.rx : D.post.rx - D.pre.rx, dUnc = D.cleared ? D.post.unc : D.post.unc - D.pre.unc;
  const pass = dRx === 0 && dUnc === 0, early = D.wait < poll;
  const inp = (id, v) => `<input id="${id}" type="number" min="0" value="${v}" inputmode="numeric">`;
  api.cardA('คิดส่วนต่างของ Ethernet16', 'ใส่ตัวเลขเองได้', `<div class="x319-tbl"><div></div><div>ก่อน soak</div><div>หลัง soak</div><div>ส่วนต่าง</div>
     <div>RX_ERR</div><div>${inp('prx', D.pre.rx)}</div><div>${inp('qrx', D.post.rx)}</div><div class="${dRx ? 'bad' : 'ok'}">${dRx}</div>
     <div>FEC_UNCORR</div><div>${inp('punc', D.pre.unc)}</div><div>${inp('qunc', D.post.unc)}</div><div class="${dUnc ? 'bad' : 'ok'}">${dUnc}</div></div>
   <div class="defs" style="padding-top:2px"><button id="dclr" aria-pressed="${D.cleared}">ล้างตัวนับหลัง save ค่าเดิมแล้ว</button></div>
   <p class="defnote">${D.cleared ? 'ล้างแล้ว ค่าหลัง soak จึงเป็นส่วนต่างอยู่แล้ว' : 'ไม่ได้ล้าง จึงต้องเอาค่าหลังลบค่าก่อน'} ${pass ? api.res('ระหว่าง soak ไม่มี error เพิ่ม', 'ok') : api.res('มี error เพิ่มระหว่าง soak', 'bad')}${D.pre.rx && !D.cleared ? '<br>ค่าเดิม ' + D.pre.rx + ' คือหลักฐานว่าพอร์ตนี้มี error มาก่อนเริ่ม soak' : ''}</p>
   <label class="x319-sl">หยุด traffic แล้วรอ <input id="dwait" type="range" min="0" max="120" step="5" value="${D.wait}"> <b>${D.wait} วินาที</b> ${early ? api.res('ยังไม่ครบรอบ ตัวนับอาจยังไม่ทัน', 'may') : api.res('ครบหนึ่งรอบแล้ว save ได้', 'ok')}</label>
   <p class="defnote">เอกสารยกตัวอย่างว่าตัวนับบางตัวอ่านจากชิปทุก 60 วินาที</p>`);
  api.A.oninput = e => {
    const id = e.target.id, v = Math.max(0, Math.floor(+e.target.value || 0));
    if (id === 'prx') D.pre.rx = v; else if (id === 'qrx') D.post.rx = v; else if (id === 'punc') D.pre.unc = v; else if (id === 'qunc') D.post.unc = v; else if (id === 'dwait') D.wait = +e.target.value; else return;
    cardDelta(api); const el = document.getElementById(id); el.focus();
  };
  api.A.onclick = e => { if (e.target.closest('#dclr')) { D.cleared = !D.cleared; if (D.cleared) { D.post.rx = Math.max(0, D.post.rx - D.pre.rx); } else D.post.rx += D.pre.rx; cardDelta(api); } };
}
const RULES = [['RX_ERR', 0, 'ดู DOM ทีละ lane และ fec-stats'], ['TX_ERR', 0, 'ดู DOM ทีละ lane และ fec-stats'], ['FEC_UNCORR', 0, 'หา lane ที่แสงอ่อนหรือ BER โดด'], ['FEC_CORR', null, 'มีได้ ถ้า pre-FEC BER ต่ำกว่าเกณฑ์ของสินค้า'], ['RX_DRP', 'x', 'traffic เกินความเร็วพอร์ตไหม ถามพี่']];
let R = {RX_ERR: 1284, TX_ERR: 0, FEC_UNCORR: 0, FEC_CORR: 3120, RX_DRP: 0};
function cardJudge(api) {
  const res = RULES.map(([k, want, act]) => { const v = R[k]; return want === 0 ? (v ? ['bad', 'ไม่เป็น 0: ' + act] : ['ok', 'เป็น 0']) : want === null ? ['ok', act] : (v ? ['may', 'ต้องอธิบายได้: ' + act] : ['ok', 'เป็น 0']); });
  const bad = res.some(r => r[0] === 'bad');
  api.cardA('ตัดสินตัวนับของ Ethernet24 หลัง soak', 'แก้ตัวเลขเองได้', `<div class="x319-j">${RULES.map(([k], i) => `<label>${k}<input data-k="${k}" type="number" min="0" value="${R[k]}" inputmode="numeric"></label><span>${api.res(res[i][0] === 'ok' ? 'ผ่าน' : res[i][0] === 'may' ? 'ถามพี่' : 'ไม่ผ่าน', res[i][0])} ${E(res[i][1])}</span>`).join('')}</div>
   <p class="defnote">${bad ? '<b class="x319-hot">พอร์ตนี้ไม่ผ่าน</b> ให้เก็บค่าไว้เป็นหลักฐานก่อน แล้วไล่ดู DOM กับ fec-stats' : 'ตัวนับที่ต้องเป็นศูนย์เป็นศูนย์ครบ'}</p>
   <p class="defnote">บรรทัดนี้ ${RULES.filter(r => r[0] !== 'FEC_CORR').every(r => !R[r[0]]) ? 'จะถูก awk กับ grep ตัดทิ้ง เพราะเป็น 0 ทุกช่อง' : 'จะยังเหลืออยู่หลังกรองด้วย awk กับ grep เพราะมีช่องที่ไม่เป็น 0'}</p>`);
  api.A.oninput = e => { const k = e.target.dataset.k; if (!k) return; R[k] = Math.max(0, Math.floor(+e.target.value || 0)); cardJudge(api); const el = api.A.querySelector(`[data-k="${k}"]`); el.focus(); };
}
const CNAMES = ['swss', 'pmon', 'syncd', 'database'], CST = ['Up 2 days', 'Up 6 minutes', 'Exited (1) 3 minutes ago'];
function cardDocker(api) {
  const notes = [];
  CNAMES.forEach(k => {
    const v = CS[k];
    if (/Exited/.test(v)) notes.push(`${k} ล้ม: ${k === 'pmon' ? 'show platform จะว่าง ทั้งที่พัดลมยังหมุน' : 'ค่าที่ container นี้ดูแลจะไม่อัปเดต'} และไม่ขึ้นใน docker ps ต้องใช้ docker ps -a`);
    else if (/minutes/.test(v)) notes.push(`${k} Up 6 minutes แต่เครื่อง up 2 days: เพิ่งเริ่มใหม่ระหว่าง soak ตัวนับอาจนับใหม่`);
  });
  api.cardA('สถานะ container เทียบกับ Uptime', 'เลือกสถานะของแต่ละตัว', `<div class="x319-c">${CNAMES.map(k => `<label>${k}<select data-c="${k}">${CST.map(s => `<option ${s === CS[k] ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`).join('')}</div>
   <div class="x319-out"><div>$ docker ps --format "{{.Names}} {{.Status}}"</div>${CNAMES.filter(k => !/Exited/.test(CS[k])).map(k => `<div class="${/minutes/.test(CS[k]) ? 'warn' : ''}">${k} ${CS[k]}</div>`).join('')}</div>
   <p class="defnote">${notes.length ? notes.map(E).join('<br>') : 'ทุกตัว Up ใกล้กับ Uptime ของเครื่อง'}${notes.length ? '<br><b>เก็บ docker ps -a กับ syslog แล้วแจ้งพี่</b> อย่า restart เอง' : ''}</p>`);
  api.A.onchange = e => { const k = e.target.dataset.c; if (!k) return; CS[k] = e.target.value; cardDocker(api); pnlDocker(api); drawCont(api); };
}
let B = {err: 51, rate: 106.25, sec: 120};
function cardBer(api) {
  const bits = B.rate * 1e9 * B.sec, ber = B.err / bits;
  api.cardA('คิด BER เองจากผล PRBS', 'ค่าตัวอย่างจาก DIAG', `<div class="x319-j x319-b3"><label>บิตผิด<input data-b="err" type="number" min="0" value="${B.err}"></label><label>ความเร็ว Gb/s<input data-b="rate" type="number" min="1" step="0.01" value="${B.rate}"></label><label>เวลา วินาที<input data-b="sec" type="number" min="1" value="${B.sec}"></label></div>
   <p class="defnote">บิตทั้งหมด = ${B.rate} × 10<sup>9</sup> × ${B.sec} = <b>${sci(bits, 3)}</b><br>BER = ${B.err} ÷ ${sci(bits, 3)} = <b class="x319-big">${B.err ? sci(ber) : '0'}</b>${B.err ? `<br>lane 5 ที่ได้ 1e-5 แย่กว่าค่านี้ราว ${n0(1e-5 / ber)} เท่า` : ''}<br>แล้วเทียบกับเกณฑ์ของสินค้าและ lane อื่น</p>
   <div class="defs" style="padding-top:0">${LOOPS.map((l, i) => `<button data-l="${i}" aria-pressed="${i === loopSel}">${E(l[0])}</button>`).join('')}</div>
   <p class="defnote">loopback แบบนี้ตรวจผ่าน: ${LB.slice(0, LOOPS[loopSel][1] + 1).map(x => x.join(' ')).join(' → ')}</p>`);
  api.A.oninput = e => { const k = e.target.dataset.b; if (!k) return; const v = +e.target.value; if (!(v >= 0)) return; B[k] = k === 'err' ? Math.floor(v) : Math.max(.01, v); cardBer(api); api.A.querySelector(`[data-b="${k}"]`).focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; loopSel = +b.dataset.l; cardBer(api); pnlLoop(api); };
}
const CARDS = [cardDelta, cardJudge, cardDocker, cardBer];

/* ---------- scene motion ---------- */
const hl = (api, ids) => api.qa('.x319-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
const setC = (e, c) => { if (e.getAttribute('class') !== c) e.setAttribute('class', c); };
function ptOn(pts, t) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; } let d = t * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; } return pts[0]; }
let M = {traffic: false, data: false, loop: false, badLoop: -1}, ph = 0;
function drawTraffic(api) {
  for (let j = 0; j < 4; j++) {
    const pts = P3(LOOP(j));
    for (let k = 0; k < 3; k++) { const e = api.q(`#tf${j}${k}`); if (!M.traffic) { e.style.opacity = 0; continue; } const [x, y] = ptOn(pts, (ph * 1.4 + k / 3) % 1); e.style.opacity = 1; e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); setC(e, 'x319-tf' + (j === M.badLoop && k === 1 ? ' bad' : '')); }
  }
  for (let i = 0; i < 8; i++) setC(api.q('#led' + i), 'x319-led ' + (M.traffic && (Math.floor(ph * 9) + i) % 3 === 0 ? 'act' : 'up'));
}
const CPT = k => { const [x, y] = CT[k]; return I.P(x + 1.1, y + .9, 1.1); };
function drawData(api) {
  const db = I.P(DB[0], DB[1], .9);
  Object.keys(CT).forEach((k, n) => {
    const e = api.q('#dd' + k), dead = k !== 'show' && /Exited/.test(CS[k]);
    if (!M.data || dead) { e.style.opacity = 0; return; }
    const a = CPT(k), t = (ph * 1.2 + n * .25) % 1, [x0, y0] = k === 'show' ? db : a, [x1, y1] = k === 'show' ? a : db;
    e.style.opacity = 1; e.setAttribute('cx', (x0 + (x1 - x0) * t).toFixed(1)); e.setAttribute('cy', (y0 + (y1 - y0) * t).toFixed(1));
  });
  const d = api.q('#lpdot');
  if (M.loop && d) { const xe = PX + 14 + LOOPS[loopSel][1] * 86 + 60, t = (ph * .8) % 1, L1 = 16, L2 = xe - PX - 30, tot = 2 * L1 + L2; let s = t * tot, x, y; if (s < L1) { x = PX + 30; y = PY + 84 + s; } else if (s < L1 + L2) { x = PX + 30 + (s - L1); y = PY + 100; } else { x = xe; y = PY + 100 - (s - L1 - L2); } d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); }
}
function drawCont(api) { Object.keys(CT).forEach(k => { const g = api.q('#ct' + k); if (g) g.classList.toggle('dead', k !== 'show' && /Exited/.test(CS[k])); }); }
// marching dashes on whatever is highlighted, and a bobbing stage marker, so the scene never stands still
function march(api) {
  api.qa('.x319-hl.on').forEach(e => { e.style.strokeDashoffset = (-ph * 120).toFixed(1); });
  const m = api.q('#mkr'); if (m) m.setAttribute('transform', `translate(0,${(Math.sin(ph * 25) * 3).toFixed(1)})`);
}
async function ambient(api) {
  do { let last = 0; await api.tween(1600, (e, k) => { const dt = (k - last) * 1600; last = k; ph += dt * .0005; drawTraffic(api); drawData(api); march(api); }); } while (talking());
}
// step 0: counters tick while soak traffic runs
async function soakTick(api) {
  do { await api.sleep(700); if (stage === 2) { C.Ethernet0.corr += 3 + Math.floor(Math.random() * 6); C.Ethernet8.corr += 2 + Math.floor(Math.random() * 5); C.Ethernet16.corr += 4 + Math.floor(Math.random() * 6); C.Ethernet24.corr += 2 + Math.floor(Math.random() * 4); if (M.badLoop === 1) C.Ethernet24.rx += 17 + Math.floor(Math.random() * 20); pnlSoak(api); } } while (talking());
}
async function flyFile(api, label, from, to) {
  const g = api.q('#ffile'); g.querySelector('text').textContent = label; g.style.opacity = 1;
  await api.along(g, [from, to], 1400); await api.sleep(300); g.style.opacity = 0;
}

/* ---------- cues ---------- */
const SW = [7, 2.5, 1.3];
const CUE = [
  [a => { M.traffic = false; stage = -1; preVals(); files = []; pnlSoak(a); hl(a, ['hlFront']); chipAt(a, SW, 0, -40, 'soak: วิ่งงานยาวแล้วดู error ที่เพิ่ม'); },
   a => { stage = 0; pnlSoak(a); tset(a, []); fire(runCmd(a, 'admin@sw800:~$ show interfaces counters errors > err_pre_$F.txt', [])); fire(a.sleep(1300).then(() => { files.push('err_pre'); pnlSoak(a, 'Ethernet16'); })); chipAt(a, SW, 0, -40, 'save ค่าเดิมก่อนล้าง Ethernet16 มี RX_ERR 37 อยู่ก่อนแล้ว', 'may'); },
   a => { tset(a, []); fire(runCmd(a, 'admin@sw800:~$ F=$(sudo decode-syseeprom -s)_$(date +%Y%m%d_%H%M)', [{t: '# F เช่น SW8A1234567_20261203_0800 (ตัวอย่าง)', c: 'dim'}])); chipAt(a, SW, 0, -40, 'ชื่อไฟล์ = serial + วันเวลา'); },
   a => { stage = 1; tset(a, []); fire(runCmd(a, 'admin@sw800:~$ sonic-clear counters', [{t: 'Cleared counters', c: 'ok'}]).then(() => { zero(); files.push('fec_pre'); pnlSoak(a); })); pnlSoak(a); chipAt(a, SW, 0, -40, 'ล้างตัวนับพอร์ตและ FEC histogram'); },
   a => { stage = 2; M.traffic = true; M.badLoop = 1; pnlSoak(a); hl(a, ['hlLoops']); chipAt(a, SW, 0, -40, 'soak: traffic วิ่งวนผ่านทุกพอร์ต'); },
   a => { stage = 3; M.traffic = false; pnlSoak(a); hl(a, []); fire(pollWait(a)); },
   a => { stage = 4; pnlSoak(a); tset(a, []); fire(runCmd(a, 'admin@sw800:~$ show interfaces counters errors > err_post_$F.txt', [{t: 'admin@sw800:~$ show interfaces counters fec-stats > fec_post_$F.txt', c: 'cmd'}]).then(() => { files.push('err_post', 'fec_post'); stage = 5; pnlSoak(a, 'Ethernet24'); })); chipAt(a, SW, 0, -40, 'save หลัง แล้วตัดสินจากส่วนต่าง'); },
   a => { chipAt(a, SW, 0, -40, 'ล้างตัวนับกลาง soak = ปลอมผล', 'bad'); }],
  [a => { pnlAfter(a); M.traffic = false; chipAt(a, SW, 0, -40, 'ดูส่วนต่างก่อนกับหลัง'); },
   a => { hl(a, ['hlP3']); fire(fin4(a)); chipAt(a, [CX(3) + .55, 5, .9], 0, -26, 'Ethernet24 (พอร์ต 4) RX_ERR 1,284', 'bad'); },
   a => { tset(a, []); fire(runCmd(a, 'admin@sw800:~$ show interfaces transceiver eeprom --dom Ethernet24', [{t: '... RX1Power ... RX8Power   (ดูทีละ lane)', c: 'dim'}])); chipAt(a, [CX(3) + .55, 5, .9], 0, -26, 'RX_ERR TX_ERR ต้องเป็น 0'); },
   a => { tadd(a, {t: 'admin@sw800:~$ show interfaces counters fec-stats', c: 'cmd'}); chipAt(a, [CX(3) + .55, 5, .9], 0, -26, 'FEC_UNCORR ต้องเป็น 0'); },
   a => { chipAt(a, SW, 0, -40, 'FEC_CORR มีได้ ถ้า pre-FEC BER ต่ำกว่าเกณฑ์'); },
   a => { chipAt(a, SW, 0, -40, 'RX_DRP TX_DRP: 0 หรืออธิบายได้', 'may'); },
   a => { pnlAfter(a, true); tset(a, []); fire(runCmd(a, `admin@sw800:~$ awk 'NR>2' err_post_$F.txt | grep -vE "( +0){6}$"`, [{t: ' Ethernet24      U   1,284       0 ...', c: 'bad'}])); hl(a, ['hlP3']); chipAt(a, SW, 0, -40, 'ไม่มีอะไรออกมา = ทุกพอร์ตเป็น 0'); }],
  [a => { M.data = true; hl(a, ['hlCont']); CS = {swss: 'Up 2 days', pmon: 'Up 2 days', syncd: 'Up 2 days', database: 'Up 2 days'}; drawCont(a); pnlDocker(a); chipAt(a, DB, 0, -50, 'container เขียนสถานะลง database กลาง'); },
   a => { hl(a, ['hlswss', 'hlsyncd', 'hlpmon']); chipAt(a, DB, 0, -50, 'swss ตาราง  syncd ลงชิป  pmon PSU พัดลม'); },
   a => { hl(a, ['hlshow']); chipAt(a, CT.show, 30, -30, 'show อ่านจาก database ไม่ได้ถามฮาร์ดแวร์'); },
   a => { CS.pmon = 'Exited (1) 3 minutes ago'; drawCont(a); pnlDocker(a); hl(a, ['hlpmon']); tset(a, []); fire(runCmd(a, 'admin@sw800:~$ show platform fan', [{t: '(ว่าง)', c: 'bad'}])); chipAt(a, CT.pmon, 30, -30, 'pmon ล้ม = show platform ว่าง', 'bad'); },
   a => { fire(runCmd(a, '$ docker ps -a --format "{{.Names}} {{.Status}}" | grep pmon', [{t: 'pmon Exited (1) 3 minutes ago', c: 'bad'}])); chipAt(a, CT.pmon, 30, -30, 'ใช้ docker ps -a จึงเห็นตัวที่ล้ม'); },
   a => { CS.pmon = 'Up 2 days'; CS.swss = 'Up 6 minutes'; drawCont(a); pnlDocker(a); hl(a, ['hlswss']); chipAt(a, CT.swss, 30, -30, 'Up 6 minutes กลาง soak = เพิ่งเริ่มใหม่', 'may'); },
   a => { tset(a, []); fire(runCmd(a, 'admin@sw800:~$ sudo zgrep -h Ethernet128 /var/log/syslog*', [{t: 'Dec  3 10:22:47.512 sw800 NOTICE swss#orchagent: ... Ethernet128 ...'}, {t: '^ เวลาถึงมิลลิวินาที         ^ container#โปรแกรม', c: 'dim'}])); hl(a, []); chipAt(a, SW, 0, -40, 'syslog เก่าหมุนเป็น syslog.1 และ .gz'); },
   a => { tset(a, []); fire(runCmd(a, 'admin@sw800:~$ show techsupport --since="2 hours ago"', [{t: '/var/dump/sw800_...tar.gz', c: 'ok'}, {t: 'tdev@tester-07:~$ scp admin@10.0.7.12:/var/dump/sw800_*.tar.gz \\', c: 'cmd'}, {t: '      ~/logs/SW8A1234567/', c: 'cmd'}])); fire(a.sleep(1500).then(() => flyFile(a, 'tar.gz', I.P(...SW), [1000, 590]))); chipAt(a, SW, 0, -40, 'scp จาก tester-07 ดึงไฟล์มา'); }],
  [a => { M.data = false; M.loop = true; pnlLoop(a); ttl(a, 'DIAG OS (ชื่อเครื่องมือจริงต่างทุกผู้ผลิต)'); tset(a, [{t: '# ขอคู่มือสถานีจากพี่ ชื่อคำสั่งต่างกันทุกเจ้า', c: 'dim'}]); hl(a, ['hlFront']); chipAt(a, SW, 0, -40, 'DIAG OS = Linux + เครื่องมือทดสอบของผู้ผลิต'); },
   a => { tset(a, []); fire(runCmd(a, '$ <diag-tool> run i2c pcie psu', [{t: '[I2C ] scan bus 0-24 ......... PASS', c: 'ok'}, {t: '[PCIE] 0000:01:00.0 Gen5 x4 .. FAIL', c: 'bad'}, {t: '       expect 32GT/s, got 16GT/s', c: 'bad'}, {t: 'RESULT: FAIL (1 of 3)', c: 'bad'}])); chipAt(a, SW, 0, -40, 'กลุ่ม PCIe FAIL: ได้ 16 แทน 32 GT/s', 'bad'); },
   a => { tadd(a, {t: '$ sudo lspci -vv -s 0000:01:00.0 | grep LnkSta', c: 'cmd'}); chipAt(a, SW, 0, -40, 'ข้อความไม่พอ เปิด lspci -vv ดูเอง'); },
   a => { hl(a, ['hlP0']); chipAt(a, [CX(0) + .55, 5, .9], 0, -26, 'PRBS = บิตสุ่มบน lane นับบิตผิด'); },
   a => { fire(berCount(a)); chipAt(a, [CX(0) + .55, 5, .9], 0, -26, '51 ÷ (106.25e9 × 120) = 4.0e-12'); },
   a => { hl(a, []); fire(cycleLoops(a)); chipAt(a, SW, 0, -40, 'สัญญาณวนกลับได้หลายจุด'); },
   a => { loopSel = 1; pnlLoop(a); ttl(a, 'admin@sw800 (SONiC)'); tset(a, [{t: '$ sudo sfputil debug loopback Ethernet128 host-side-input enable', c: 'cmd'}]); hl(a, ['hlP0']); chipAt(a, SW, 0, -40, 'loopback module ตรวจได้ถึงช่องเสียบ'); },
   a => { tadd(a, {t: '$ sudo sfputil debug loopback Ethernet128 host-side-input disable', c: 'ok'}); chipAt(a, SW, 0, -40, 'เสร็จแล้วต้อง disable ทุกครั้ง', 'bad'); }]
];
async function pollWait(api) {
  for (let s = 0; s <= 60; s += 5) { chipAt(api, SW, 0, -40, `หยุด traffic แล้ว รอรอบอ่านตัวนับ ${s} / 60 วินาที`); if (s === 60) { C.Ethernet24.rx += 64; pnlSoak(api, 'Ethernet24'); } await api.sleep(260); }
}
async function fin4(api) { for (let k = 0; k < 6; k++) { M.badLoop = 1; M.traffic = k % 2 === 0; await api.sleep(500); } M.traffic = false; }
async function berCount(api) { tset(api, [{t: '$ <diag-tool> prbs lane 3 PRBS31 120s 106.25G', c: 'cmd'}, {t: '', c: ''}]); const k = TB.length - 1; await api.tween(3000, e => { TB[k] = {t: `elapsed ${(120 * e).toFixed(0).padStart(3)} s   errors ${Math.round(51 * e)}`, c: 'dim'}; trender(api); }); tadd(api, {t: 'BER = 51 / (106.25e9 x 120) = 4.0e-12', c: 'ok'}); }
async function cycleLoops(api) { for (const s of [0, 1, 2, 3, 1]) { loopSel = s; pnlLoop(api); await api.sleep(1100); } }

/* ---------- lab: six steps in the right order ---------- */
const ACT = [['save', 'save ค่าเดิม'], ['clear', 'sonic-clear counters'], ['soak', 'เริ่ม soak'], ['wait', 'หยุด traffic แล้วรอ 1 รอบ'], ['post', 'save ค่าหลัง'], ['judge', 'ตัดสิน']];
let L = null;
function labNew() { L = {done: [], pre: null, lost: false, early: false, midClear: false, bad: Math.random() < .6, soaked: false, waited: false, post: null}; zero(); C.Ethernet16.rx = 37; C.Ethernet0.corr = 120; stage = -1; files = []; }
labNew();
async function labAct(api, k) {
  const has = x => L.done.includes(x);
  L.done.push(k);
  if (k === 'save') { L.pre = JSON.parse(JSON.stringify(C)); files.push('err_pre'); stage = 0; tadd(api, {t: 'admin@sw800:~$ show interfaces counters errors > err_pre_$F.txt', c: 'cmd'}); }
  if (k === 'clear') { if (!L.pre) L.lost = true; if (L.soaked && !L.post) L.midClear = true; zero(); stage = 1; tadd(api, {t: 'admin@sw800:~$ sonic-clear counters', c: 'cmd'}); tadd(api, {t: 'Cleared counters', c: 'ok'}); }
  if (k === 'soak') {
    stage = 2; L.soaked = true; M.traffic = true; M.badLoop = L.bad ? 1 : -1; tadd(api, {t: '# soak 12 ชั่วโมง (ย่อเวลา)', c: 'dim'}); pnlSoak(api);
    for (let t = 0; t < 8; t++) { await api.sleep(450); C.Ethernet0.corr += 30; C.Ethernet8.corr += 25; C.Ethernet16.corr += 40; C.Ethernet24.corr += 20; if (L.bad) C.Ethernet24.rx += 150; pnlSoak(api); }
    M.traffic = false;
  }
  if (k === 'wait') { stage = 3; L.waited = true; for (let s = 0; s <= 60; s += 10) { chipAt(api, SW, 0, -40, `รอรอบอ่านตัวนับ ${s} / 60 วินาที`); await api.sleep(220); } if (L.bad) C.Ethernet24.rx += 84; api.chip(null); }
  if (k === 'post') { if (L.soaked && !L.waited) L.early = true; L.post = JSON.parse(JSON.stringify(C)); if (L.early && L.bad) L.post.Ethernet24.rx -= 84; files.push('err_post'); stage = 4; tadd(api, {t: 'admin@sw800:~$ show interfaces counters errors > err_post_$F.txt', c: 'cmd'}); }
  if (k === 'judge') stage = 5;
  pnlSoak(api, L.bad ? 'Ethernet24' : null); labCard(api); api.side(labSide(api));
}
function labCard(api) {
  api.cardA('ลำดับที่คุณทำ', 'กดตามลำดับที่คิดว่าถูก', `<div class="defs">${ACT.map(([k, t]) => `<button data-a="${k}" ${L.done.includes(k) ? 'aria-pressed="true"' : ''}>${E(t)}</button>`).join('')}</div>
   <p class="defnote">ทำไปแล้ว: ${L.done.length ? L.done.map(k => ACT.find(a => a[0] === k)[1]).map(E).join(' → ') : 'ยังไม่ได้ทำ'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || L.busy) return; L.busy = true; fire(labAct(api, b.dataset.a).finally(() => { L.busy = false; })); };
}
function labSide(api) {
  if (!L.done.includes('judge')) return `<div class="blk stepc"><h3><i>⚡</i>เก็บตัวนับรอบ soak เอง</h3><p>กดหกปุ่มในการ์ดตามลำดับที่คิดว่าถูก ห้องทดลองนี้นับตัวเลขจริงระหว่าง soak แล้วตัดสินทั้ง <b>ผลของพอร์ต</b> และ <b>ลำดับที่คุณทำ</b></p></div>`;
  const probs = [];
  if (L.lost || !L.pre) probs.push('ล้างตัวนับก่อน save ค่าเดิม ทำให้ RX_ERR 37 ของ Ethernet16 ที่มีมาก่อน soak หายไป เอาคืนไม่ได้');
  if (L.midClear) probs.push('ล้างตัวนับกลาง soak ถือเป็นการปลอมผล');
  if (L.early) probs.push('save ค่าหลังก่อนรอหนึ่งรอบ ตัวนับรอบสุดท้ายจึงยังไม่ทัน');
  if (!L.post) probs.push('ยังไม่ได้ save ค่าหลัง จึงไม่มีหลักฐานของรอบนี้');
  if (!L.soaked) probs.push('ยังไม่ได้ soak');
  const post = L.post || C, d = L.pre && !L.done.includes('clear') ? post.Ethernet24.rx - L.pre.Ethernet24.rx : post.Ethernet24.rx;
  const verdict = d > 0 ? ['Ethernet24 มี RX_ERR เพิ่ม ' + n0(d) + ' ไม่ผ่าน', 'bad'] : ['ทุกพอร์ต RX_ERR ไม่เพิ่ม', 'ok'];
  return `<div class="blk stepc"><h3><i>${probs.length ? '✕' : '✓'}</i>${probs.length ? 'ลำดับยังไม่ถูก' : 'ลำดับถูกต้องครบหกขั้น'}</h3><p>ผลของพอร์ต: ${api.res(verdict[0], verdict[1])}${L.early && L.bad ? ' (ค่าที่ save ไว้ขาดไป 84 เพราะยังไม่ถึงรอบอ่าน)' : ''}</p></div>
    ${probs.length ? `<div class="blk miss"><h4>สิ่งที่พลาด</h4><ul>${probs.map(p => `<li>${E(p)}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><p>ลำดับที่ถูกคือ save ค่าเดิม → sonic-clear counters → soak → หยุดแล้วรอ 1 รอบ → save ค่าหลัง → ตัดสิน กด <b>รอบใหม่</b> เพื่อลองอีกครั้ง</p></div>`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-19',
  title: 'ตัวนับก่อนหลัง soak, container, log และ DIAG',
  sub: 'soak คือการให้เครื่องวิ่งงานยาวแล้วดู error ที่เพิ่มขึ้น ถ้าเก็บตัวนับผิดลำดับหรือหา log ไม่เป็น ผลของทั้งรอบก็ใช้เป็นหลักฐานไม่ได้',
  cap: 'SW-800 แสดง 8 พอร์ตที่ต่อสายวนเป็นคู่ และ container หลักของ SONiC ชื่อไฟล์ ตัวเลข และหน้าจอ DIAG เป็นตัวอย่าง',
  alt: 'สวิตช์ต่อสายวน พร้อมกล่อง container swss pmon syncd และ database และหน้าจอ terminal',
  view: [1040, 600],
  css: `
#scene .x319-term .tbg{fill:#1d2227;stroke:#0d1013;stroke-width:1.2}
#scene .x319-term .tbar{fill:#2f363d}
#scene .x319-term .d1{fill:#e0605a}#scene .x319-term .d2{fill:#e2b33f}#scene .x319-term .d3{fill:#5fbf6a}
#scene .x319-term .ttl{font:600 12.5px var(--mono);fill:#c9d1d9}
#scene .x319-term .tl{font:500 12px var(--mono);fill:#e8ecef;white-space:pre}
#scene .tl.cmd{fill:#8fe0b9}#scene .tl.ok{fill:#8fe0b9}#scene .tl.bad{fill:#ff8a8a}#scene .tl.dim{fill:#9aa5b1}
#scene #pnl .pbg{fill:var(--soft);stroke:var(--line);stroke-width:1.2}
#scene #pnl .pt{font:600 13.5px var(--sans);fill:var(--ink)}
#scene #pnl .ph{font:500 11.5px var(--mono);fill:var(--ink2)}#scene #pnl .ph.sm{font-size:10px}
#scene #pnl .pk{font:600 12px var(--mono);fill:var(--ink2)}#scene #pnl .pk.hot{fill:var(--r)}
#scene #pnl .pv{font:600 12.5px var(--mono);fill:var(--ink)}
#scene #pnl .ps{font:500 12px var(--sans);fill:var(--ink2)}
#scene #pnl .bad{fill:var(--r)}#scene #pnl .cut{opacity:.35}
#scene #pnl .sh{font:600 11px var(--sans);fill:var(--ink)}#scene #pnl .ss{font:500 9.5px var(--sans);fill:var(--ink2)}
#scene #pnl .stg{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene #pnl .stg.done{fill:var(--gsoft);stroke:var(--g)}#scene #pnl .stg.on{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}
#scene #pnl .mkr{fill:var(--y)}
#scene #pnl .file{fill:var(--pan);stroke:var(--blue)}#scene #pnl .fn{font:500 9px var(--mono);fill:var(--blue)}
#scene #pnl .row{fill:none}#scene #pnl .row.bad{fill:var(--rsoft)}
#scene #pnl .lb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene #pnl .lb.mod{fill:var(--bsoft)}
#scene #pnl .lb.cov{stroke:var(--g);stroke-width:2.4}
#scene #pnl .lk{stroke:var(--ink2);stroke-width:2}
#scene #pnl .lp{fill:none;stroke:var(--blue);stroke-width:2.4}
#scene #pnl .lpd{fill:var(--y);stroke:#8a6200}
#scene .x319-hole{fill:#101316;stroke:#5c6167;stroke-width:.6}
#scene .x319-cage{fill:#a9b0b8;stroke:#5c6167;stroke-width:.8}
#scene .x319-dac{fill:none;stroke:#1b1d20;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
#scene .x319-plug{fill:#c9ced4;stroke:#5c6167;stroke-width:.8}
#scene .x319-led.up{fill:#3ad16a}#scene .x319-led.act{fill:#c8ffd6}
#scene .x319-tf{fill:#f0ac18;stroke:#8a6200;stroke-width:1}#scene .x319-tf.bad{fill:#d23a3a;stroke:#7a1d1d}
#scene .x319-ct .ctl{font:700 13px var(--mono);fill:#fff}
#scene .x319-ct .ctd{font:500 11px var(--sans);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x319-ct{transition:opacity .4s}
#scene .x319-ct.dead{opacity:.35}
#scene .x319-ln{stroke:var(--blue);stroke-width:2;opacity:.6}#scene .x319-ln.dash{stroke-dasharray:6 5;stroke:var(--ink2)}
#scene .x319-db{fill:#e9e2d4;stroke:#6b5a3a;stroke-width:1.6}
#scene .x319-dbt{font:700 13px var(--mono);fill:#3d3220}
#scene .x319-dd{fill:var(--y);stroke:#8a6200}
#scene .x319-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x319-hl.on{opacity:1}
#scene .x319-sb{font:500 11.5px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x319-lbl{font:600 13px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene #ffile rect{fill:#fff;stroke:var(--blue);stroke-width:1.5}#scene #ffile text{font:600 11px var(--mono);fill:var(--blue)}
.x319-tbl{display:grid;grid-template-columns:auto 1fr 1fr auto;gap:6px 10px;align-items:center;padding:12px 16px 6px;font:500 13px var(--mono);color:var(--ink2)}
.x319-tbl input,.x319-j input{width:100%;height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono);color:var(--ink)}
.x319-tbl .ok{color:var(--g);font-weight:700}.x319-tbl .bad{color:var(--r);font-weight:700}
.x319-j{display:grid;grid-template-columns:150px 1fr;gap:8px 12px;align-items:center;padding:12px 16px 6px}
.x319-j.x319-b3{grid-template-columns:1fr 1fr 1fr}
.x319-j label{display:flex;flex-direction:column;gap:3px;font:500 12.5px var(--mono);color:var(--ink2)}
.x319-j span{font-size:13px;color:var(--ink2)}
.x319-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:6px 16px 10px;font-size:14px}
.x319-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x319-c{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 16px 8px}
.x319-c label{display:flex;flex-direction:column;gap:3px;font:500 13px var(--mono);color:var(--ink2)}
.x319-c select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 6px;font:500 13px var(--mono);color:var(--ink)}
.x319-out{margin:0 16px 10px;padding:8px 10px;background:#1d2227;color:#e8ecef;font:500 12.5px/1.6 var(--mono);overflow-x:auto}
.x319-out div{white-space:pre}.x319-out .warn{color:#f4c64e}
b.x319-hot{color:var(--r)}b.x319-big{font-size:17px;color:var(--blue)}
@media (max-width:520px){.x319-j{grid-template-columns:1fr}.x319-c{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'หกขั้นเก็บตัวนับรอบ soak',
      say: ['soak คือการให้เครื่องวิ่งงานยาว ๆ แล้วดูว่ามี error เพิ่มขึ้นเท่าไร เราจึงต้องเก็บตัวนับของพอร์ตทั้งก่อนและหลังให้ถูกลำดับ',
        'ขั้นแรกคือ save ค่าเดิมลงไฟล์ก่อนล้าง เพราะถ้ามีพอร์ตเสียมาตั้งแต่ก่อนเริ่ม เราจะมีหลักฐาน ดูแถว Ethernet16 ที่มี RX_ERR 37 อยู่ก่อนแล้ว',
        'ชื่อไฟล์ใช้ serial ต่อด้วยวันและเวลา ซึ่งได้จาก decode-syseeprom -s และคำสั่ง date ทำให้รู้ว่าไฟล์นี้เป็นของเครื่องไหนและรอบไหน',
        'ขั้นที่สองคือ sonic-clear counters ซึ่งล้างตัวนับพอร์ตและ FEC histogram ดูตัวเลขในตารางที่กลับเป็นศูนย์',
        'ขั้นที่สามคือ soak ดูจุดสีเหลืองที่วิ่งวนผ่านสายที่ต่อพอร์ตเป็นคู่ ระหว่างนี้ตัวนับจะค่อย ๆ ขึ้น และจุดสีแดงคือเฟรมเสียที่พอร์ต 4',
        'SONiC อ่านตัวนับจากชิปเป็นรอบ เอกสารยกตัวอย่างว่าบางตัวอ่านทุก 60 วินาที เมื่อหยุด traffic แล้วจึงต้องรอหนึ่งรอบก่อน save',
        'ขั้นที่ห้าคือ save ค่า errors และ fec-stats ลงไฟล์ post แล้วขั้นสุดท้ายจึงตัดสินโดยเทียบกับเกณฑ์',
        'ห้ามล้างตัวนับกลาง soak เพื่อให้พอร์ตดูผ่าน เพราะถือเป็นการปลอมผล'],
      p: '**save ค่าเดิมก่อนล้าง** แล้วจึง `sonic-clear counters` ซึ่งล้างตัวนับพอร์ตและ FEC histogram หลัง soak ให้หยุด traffic แล้ว **รอหนึ่งรอบ** ที่ SONiC อ่านตัวนับจากชิป ก่อน save ค่าหลัง',
      photos: [{f: 'qsfp_cables_plugged.jpg', t: 'สายเสียบเข้าพอร์ตเรียงกันแบบที่ใช้วนพอร์ตระหว่าง soak มีไฟเขียวที่ด้านซ้ายและช่องว่างทางขวา'}],
      kv: [['ชื่อไฟล์', '`F=$(sudo decode-syseeprom -s)_$(date +%Y%m%d_%H%M)`'], ['ก่อนล้าง', '`show interfaces counters errors > err_pre_$F.txt`'], ['ล้าง', '`sonic-clear counters` (`portstat -c` ล้างแบบเดียวกัน)'], ['รอบอ่านตัวนับ', 'เอกสารยกตัวอย่างบางตัวทุก 60 วินาที']],
      mis: ['ล้างตัวนับก่อน save ค่าเดิม ค่าที่ล้างไปแล้ว **เอาคืนไม่ได้**', 'ล้างตัวนับกลาง soak ให้พอร์ตดูผ่าน **ถือเป็นการปลอมผล**'],
      q: {q: 'ขั้นไหนต้องทำก่อน sonic-clear counters', o: ['เริ่ม soak', 'save ค่าเดิมลงไฟล์', 'ตัดสินผล'], a: 1, w: 'ค่าที่ล้างไปแล้วเอาคืนไม่ได้ จึงต้อง save ค่าเดิมไว้เป็นหลักฐานก่อนเสมอ'}},
    {t: 'อ่านตัวนับหลัง soak',
      say: ['หลัง soak สิ่งที่ต้องดูคือส่วนต่างระหว่างก่อนกับหลัง ไม่ใช่ค่ารวม',
        'ดูตารางตัวอย่างหลัง soak 12 ชั่วโมง Ethernet0 มี RX_ERR เป็นศูนย์ซึ่งปกติ แต่ Ethernet24 หรือพอร์ต 4 มี RX_ERR 1,284 แปลว่ามีเฟรมเสีย',
        'RX_ERR และ TX_ERR ต้องเป็นศูนย์ ถ้าไม่เป็นศูนย์ให้ดู DOM ทีละ lane และ fec-stats ต่อ',
        'FEC_UNCORR ต้องเป็นศูนย์ ถ้าไม่เป็นให้หา lane ที่แสงอ่อนหรือมี BER โดดจากเพื่อน',
        'FEC_CORR มีได้ ถ้า pre-FEC BER ซึ่งคืออัตราบิตผิดก่อน FEC ซ่อม ยังต่ำกว่าเกณฑ์ของสินค้า',
        'RX_DRP และ TX_DRP ควรเป็นศูนย์หรืออธิบายได้ เช่นส่ง traffic เกินความเร็วพอร์ต ถ้าไม่แน่ใจให้ถามพี่',
        'เมื่อพอร์ตมีมาก ให้ใช้ awk กับ grep ตัดบรรทัดที่เป็นศูนย์ครบหกช่องออก ถ้าไม่มีอะไรออกมาเลย แปลว่าทุกพอร์ตเป็นศูนย์'],
      p: 'ดู **ส่วนต่างก่อนกับหลัง** ไม่ใช่ค่ารวม `RX_ERR` `TX_ERR` และ `FEC_UNCORR` ต้องเป็น 0 ส่วน `FEC_CORR` มีได้ถ้า pre-FEC BER ต่ำกว่าเกณฑ์ของสินค้า',
      photos: [{f: 'qsfp28_sr4.jpg', t: 'โมดูลแสงของพอร์ตที่ RX_ERR ขึ้น ขั้นต่อไปคือดู DOM ทีละ lane ของโมดูลแบบนี้'}],
      kv: [['RX_ERR, TX_ERR', 'ต้องเป็น 0'], ['FEC_UNCORR', 'ต้องเป็น 0'], ['FEC_CORR', 'มีได้ ถ้า pre-FEC BER ต่ำกว่าเกณฑ์'], ['RX_DRP, TX_DRP', '0 หรืออธิบายได้']],
      mis: ['ดูค่ารวมแทนส่วนต่าง ทำให้ error ที่มีมาก่อน soak ถูกนับเป็นของรอบนี้', 'เห็น FEC_CORR ไม่เป็นศูนย์แล้วตัดสินว่าไม่ผ่าน ทั้งที่ค่านี้มีได้'],
      q: {q: 'หลัง soak FEC_CORR ขึ้นหลายพัน แต่ RX_ERR และ FEC_UNCORR เป็น 0 ควรทำอย่างไร', o: ['ไม่ผ่านทันที', 'ดูว่า pre-FEC BER ต่ำกว่าเกณฑ์ของสินค้าหรือไม่', 'ล้างตัวนับแล้วรันใหม่'], a: 1, w: 'FEC_CORR มีได้ สิ่งที่ตัดสินคือ pre-FEC BER เทียบกับเกณฑ์ของสินค้า'}},
    {t: 'show ว่าง ดู container ก่อน แล้วเก็บ log',
      say: ['SONiC แบ่งงานเป็นหลาย container ซึ่งคือโปรแกรมที่แยกกันทำงานคนละกล่อง แต่ละตัวเขียนสถานะลงฐานข้อมูลกลางที่ชื่อ database',
        'swss แปลงค่าตั้งเป็นตาราง syncd ส่งค่าลงชิป ASIC ส่วน pmon ดูแล PSU พัดลม และโมดูล',
        'คำสั่ง show ไม่ได้ถามฮาร์ดแวร์ตรง ๆ แต่อ่านค่าที่ container เขียนไว้ใน database',
        'ดู pmon ที่กลายเป็นสีจาง เมื่อ pmon ล้ม show platform จะว่างเปล่า ทั้งที่พัดลมยังหมุนอยู่',
        'container ที่ล้มจะหายไปจาก docker ps จึงต้องดูด้วย docker ps -a ซึ่งจะขึ้นว่า Exited',
        'เวลา Up ของ container ต้องใกล้กับ Uptime ของเครื่อง ถ้าระหว่าง soak เห็น Up 6 minutes แปลว่าเพิ่งเริ่มใหม่ และตัวนับอาจนับใหม่ด้วย',
        'จากนั้นหาบรรทัดใน syslog ซึ่งบอกเวลาถึงมิลลิวินาที และบอกว่ามาจาก container กับโปรแกรมไหน เช่น swss#orchagent',
        'สุดท้ายสั่ง show techsupport เพื่อรวม log ไว้ใน /var/dump แล้วสั่ง scp จาก tester-07 ดึงไฟล์มาเก็บ'],
      p: '`show` อ่านค่าที่ container เขียนไว้ใน database **ไม่ได้ถามฮาร์ดแวร์ตรง** ตัวที่ล้มต้องดูด้วย `docker ps -a` และเวลา **Up** ต้องใกล้ Uptime ของเครื่อง',
      kv: [['container ล้ม', '`docker ps -a` ขึ้น Exited'], ['syslog เก่า', '`sudo zgrep -h Ethernet128 /var/log/syslog*`'], ['techsupport', '`show techsupport --since="2 hours ago"` ได้ไฟล์ใน /var/dump'], ['ดึงไฟล์', 'สั่ง `scp` จาก tester-07']],
      mis: ['`systemctl restart swss` หรือ `docker restart syncd` เอง ทำให้พอร์ตทั้งเครื่องลงแล้วขึ้นใหม่ ให้เก็บ `docker ps -a` กับ syslog แล้วแจ้งพี่', '`sudo config reload -y` ทำให้พอร์ตลงหมด และ `sudo config save -y` เขียนค่าชั่วคราวทับ config_db.json ติดไปถึงลูกค้า'],
      q: {q: 'show platform fan ว่างเปล่าทั้งที่พัดลมยังหมุน ควรดูอะไรก่อน', o: ['เปลี่ยนพัดลม', 'docker ps -a ดูว่า pmon ล้มไหม', 'restart syncd'], a: 1, w: 'show อ่านจาก database ที่ pmon เขียนไว้ ถ้า pmon ล้มค่าจะว่าง จึงต้องดู container ก่อน'}},
    {t: 'DIAG OS, BER และ loopback',
      say: ['DIAG OS คือ Linux ที่มาพร้อมเครื่องมือทดสอบของผู้ผลิต ชื่อคำสั่งต่างกันทุกเจ้า จึงต้องขอคู่มือสถานีจากพี่',
        'ดูหน้าจอ DIAG ตัวอย่าง กลุ่ม I2C ผ่าน แต่กลุ่ม PCIe ไม่ผ่าน เพราะคาดว่าจะได้ 32 GT/s แต่ได้แค่ 16 GT/s',
        'เมื่อข้อความของ DIAG ไม่พอ ให้เปิดคำสั่ง Linux ตัวเดียวกันดูเอง เช่น lspci -vv',
        'DIAG อาจให้ PRBS ซึ่งเป็นบิตสุ่มวิ่งบน lane แล้วนับบิตที่ผิด เราคิด BER เองได้จากบิตผิดหารด้วยความเร็วคูณเวลา',
        'ตัวอย่าง lane 3 วิ่ง 106.25 กิกะบิตต่อวินาทีนาน 120 วินาที บิตทั้งหมดคือ 1.275 คูณสิบยกกำลังสิบสาม เมื่อบิตผิด 51 ตัว BER จึงเป็น 4.0 คูณสิบยกกำลังลบสิบสอง',
        'ดูจุดที่วิ่งวนในแผงด้านบน loopback คือการให้สัญญาณวนกลับได้หลายจุด ตั้งแต่ในชิป ไปจนถึงโมดูลฝั่ง host และฝั่งแสง',
        'loopback module ที่เสียบแทนโมดูลจริงใช้มากในไลน์ เพราะตรวจได้ถึงช่องเสียบ และก่อนใช้แบบ CMIS ให้ดู loopback-capability ก่อน',
        'ทดสอบเสร็จต้องสั่ง disable ทุกครั้ง ถ้าค้างไว้ สถานีถัดไปจะเห็นพอร์ต Oper down ทั้งที่สายและโมดูลดี'],
      p: '**DIAG OS** คือ Linux พร้อมเครื่องมือทดสอบของผู้ผลิต **ชื่อคำสั่งต่างกันทุกเจ้า** ข้อความไม่พอให้เปิดคำสั่ง Linux ดูเอง BER = บิตผิด ÷ (ความเร็ว × เวลา) และ loopback ต้อง **disable ทุกครั้ง**',
      photos: [{f: 'switch_asic.jpg', t: 'ชิป Broadcom บนบอร์ดสวิตช์ (รุ่นเล็ก) ASIC shell คุยกับชิปแบบนี้โดยตรง และใช้แค่อ่าน'}, {f: 'qsfp28_sr4.jpg', t: 'โมดูลแสง ด้านหูดึงคือช่องไฟเบอร์ (ฝั่งแสง) ปลายด้านขวาสุดคือขอบที่เสียบเข้าบอร์ด (ฝั่ง host)'}],
      kv: [['BER', 'บิตผิด ÷ (ความเร็ว × เวลา)'], ['`bcmcmd "ps"`', 'ใช้กับชิป Broadcom เท่านั้น ส่งเข้า container syncd ใช้แค่อ่าน'], ['loopback', '`sudo sfputil debug loopback Ethernet128 host-side-input enable` แล้วต้อง `disable`'], ['loopback module', 'เสียบแทนโมดูลจริง ตรวจได้ถึงช่องเสียบ']],
      mis: ['ลองคำสั่งเขียนใน ASIC shell ทำให้ชิปเปลี่ยนแต่ SONiC ไม่รู้', 'ลืม `loopback ... disable` ทำให้พอร์ต Oper down ทั้งที่สายและโมดูลดี'],
      q: {q: 'PRBS วิ่ง 106.25 Gb/s นาน 120 วินาที นับบิตผิดได้ 51 BER เท่าไร', o: ['4.0e-12', '4.0e-10', '51e-9'], a: 0, w: 'บิตทั้งหมด 106.25e9 × 120 = 1.275e13 และ 51 ÷ 1.275e13 = 4.0e-12'}}
  ],
  draw(api) {
    I = api.iso(ISO.K, ISO.OX, ISO.OY);
    DB.splice(0, 2, ...W(...DBS)); Object.keys(CTS).forEach(k => { const [x, y] = W(...CTS[k]); CT[k] = [x - 1.1, y - .9]; });
    const {P, fy, text, pts} = I, c = I.cbox;
    let s = I.grid(-2, 30, -9, 9) + termSVG() + '<g id="pnl"></g>';
    // switch (closed lid) with 8 cages and DAC loops
    s += c(0, 0, 0, 13, 5, 1.3, '#2c3036');
    for (let k = 0; k < 6; k++) s += c(1 + k * 1.9, .6, 1.3, 1.4, 3.6, .02, '#363b41');
    s += text(6.5, 2.5, 1.3, 'SW-800', 'x319-lbl', -2);
    for (let i = 0; i < 8; i++) {
      const x = CX(i);
      s += fy(5, x, x + 1.1, .25, .9, 'x319-cage') + fy(5, x + .1, x + 1.0, .32, .82, 'x319-hole') + `<polygon id="led${i}" class="x319-led up" points="${pts([[x + .3, 5, .98], [x + .8, 5, .98], [x + .8, 5, 1.12], [x + .3, 5, 1.12]])}"/>`;
      s += text(x + .55, 5, 1.3, PORTS[i].replace('Ethernet', 'Eth'), 'x319-sb', -5);
      s += `<polygon class="x319-hl" id="hlP${i}" points="${pts([[x - .1, 5, .15], [x + 1.2, 5, .15], [x + 1.2, 5, 1.2], [x - .1, 5, 1.2]])}"/>`;
    }
    for (let j = 0; j < 4; j++) { const L = LOOP(j); s += `<polyline class="x319-dac" points="${pts(L)}"/>` + c(L[0][0] - .35, 5, .35, .7, .5, .4, '#c9ced4') + c(L[3][0] - .35, 5, .35, .7, .5, .4, '#c9ced4'); }
    s += `<polyline class="x319-hl" id="hlLoops" points="${pts([[0, 5.3, .05], [13, 5.3, .05], [13, 7.2, .05], [0, 7.2, .05], [0, 5.3, .05]])}"/>`;
    s += `<polygon class="x319-hl" id="hlFront" points="${pts([[0, 5, 0], [13, 5, 0], [13, 5, 1.3], [0, 5, 1.3]])}"/>`;
    for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) s += `<circle class="x319-tf" id="tf${j}${k}" r="4" style="opacity:0"/>`;
    // containers around the database
    const [dx, dy] = P(DB[0], DB[1], 0);
    Object.keys(CT).forEach(k => { const [x1, y1] = CPT(k); s += `<line class="x319-ln ${k === 'show' ? 'dash' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${dx.toFixed(1)}" y2="${(dy - 24).toFixed(1)}"/>`; });
    const [ax, ay] = P(...SW), [sx, sy] = CPT('syncd');
    s += `<line class="x319-ln dash" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>`;
    s += `<g><rect class="x319-db" x="${dx - 46}" y="${dy - 44}" width="92" height="44" style="stroke:none"/><ellipse class="x319-db" cx="${dx}" cy="${dy}" rx="46" ry="15"/><rect class="x319-db" x="${dx - 46}" y="${dy - 44}" width="92" height="44" style="stroke:none"/><line x1="${dx - 46}" x2="${dx - 46}" y1="${dy - 44}" y2="${dy}" style="stroke:#6b5a3a;stroke-width:1.6"/><line x1="${dx + 46}" x2="${dx + 46}" y1="${dy - 44}" y2="${dy}" style="stroke:#6b5a3a;stroke-width:1.6"/><ellipse class="x319-db" cx="${dx}" cy="${dy - 44}" rx="46" ry="15"/><text class="x319-dbt" x="${dx}" y="${dy - 14}" text-anchor="middle">database</text><text class="x319-sb" x="${dx}" y="${dy + 30}" text-anchor="middle">Redis สถานะกลาง</text></g>`;
    Object.entries(CT).forEach(([k, [x, y]]) => {
      const col = k === 'show' ? '#5b6470' : '#2f6fb6';
      s += `<g class="x319-ct" id="ct${k}">` + c(x, y, 0, 2.2, 1.8, 1.0, col) + text(x + 1.1, y + .9, 1.0, k === 'show' ? 'show' : k, 'ctl', 4) + text(x + 1.1, y + 1.8, 0, CTD[k], 'ctd', 16) + '</g>';
      s += `<polygon class="x319-hl" id="hl${k}" points="${pts([[x - .2, y - .2, 1.0], [x + 2.4, y - .2, 1.0], [x + 2.4, y + 2.0, 1.0], [x - .2, y + 2.0, 1.0]])}"/>`;
      s += `<circle class="x319-dd" id="dd${k}" r="4" style="opacity:0"/>`;
    });
    s += `<rect class="x319-hl" id="hlCont" x="612" y="250" width="402" height="262" rx="10"/>`;
    s += `<g id="ffile" style="opacity:0"><rect x="-26" y="-12" width="52" height="22" rx="3"/><text x="0" y="4" text-anchor="middle">tar.gz</text></g>`;
    s += `<text class="x319-sb" x="1030" y="592" text-anchor="end">→ tester-07 ~/logs/</text>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hl(api, []); M = {traffic: false, data: k === 2, loop: k === 3, badLoop: -1};
    CS = {swss: 'Up 2 days', pmon: 'Up 2 days', syncd: 'Up 2 days', database: 'Up 2 days'}; drawCont(api); api.q('#ffile').style.opacity = 0;
    ttl(api, 'admin@sw800 (SONiC)'); tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]);
    if (k === 0) { stage = -1; preVals(); files = []; pnlSoak(api); }
    if (k === 1) pnlAfter(api);
    if (k === 2) pnlDocker(api);
    if (k === 3) { loopSel = 1; pnlLoop(api); }
    drawTraffic(api); drawData(api);
    api.cardB('คำสั่งที่พิมพ์ในขั้นนี้', 'ตัวอย่าง', api.logTable(['คำสั่ง'], 'กด PLAY แล้วคำสั่งจะขึ้นที่นี่'));
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const t = [ambient(api)];
    if (k === 0) t.push(soakTick(api));
    await Promise.all(t);
    api.chip(null); hl(api, []); M.traffic = false;
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(ambient(api)); hl(api, ['hlFront']); }
      if (i === 1) { hl(api, ['hlLoops']); M.traffic = true; }
      if (i === 2) { M.traffic = false; hl(api, []); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'เก็บตัวนับเอง', run: 'รอบใหม่',
    photos: [{f: 'qsfp_cables_plugged.jpg', t: 'ถ้าห้องทดลองบอกว่าพอร์ตหนึ่งมี RX_ERR เพิ่ม งานต่อไปคือไปดูสายและโมดูลของพอร์ตนั้นที่หน้าเครื่อง'}],
    say: ['ในห้องทดลองนี้ คุณเป็นคนเก็บตัวนับของรอบ soak เอง',
      'กดหกปุ่มในการ์ดตามลำดับที่คิดว่าถูก แล้วดูตัวเลขในตารางด้านบนเปลี่ยนไปตามสิ่งที่ทำ',
      'ระวังสองเรื่อง คือห้ามล้างก่อน save ค่าเดิม และต้องรอหนึ่งรอบหลังหยุด traffic ก่อน save ค่าหลัง',
      'เมื่อกดตัดสิน ห้องทดลองจะบอกทั้งผลของพอร์ตและสิ่งที่คุณทำพลาด'],
    enter(api) {
      labNew(); api.chip(null); hl(api, []); M = {traffic: false, data: false, loop: false, badLoop: -1};
      ttl(api, 'admin@sw800 (SONiC)'); tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]); pnlSoak(api); drawTraffic(api);
      api.cardB('ตัวนับระหว่างรอบ', 'ค่าตัวอย่าง', '<p class="defnote" style="margin-top:14px">ตารางตัวนับอยู่ที่แผงซ้ายบนของภาพ ส่วนคำสั่งที่ใช้ขึ้นในจอ terminal ด้านขวาบน</p>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      labNew(); tset(api, [{t: 'admin@sw800:~$', c: 'cmd'}]); pnlSoak(api); labCard(api); api.side(labSide(api));
      api.chip(410, 240, 'รอบใหม่ เริ่มกดลำดับในการ์ดได้');
      hl(api, ['hlFront']);
      for (let n = 0; n < 40; n++) { let last = 0; await api.tween(1500, (e, k) => { const dt = (k - last) * 1500; last = k; ph += dt * .0005; drawTraffic(api); march(api); }); }
    }
  }
});
}
