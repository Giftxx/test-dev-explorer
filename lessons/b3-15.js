/* สรุป Linux หน้างาน · หน้า 15 ip, ping, route และ ethtool
   Facts: TestBench/handbook/summary4/p15_net.py (deeper: handbook-linux/src/L7.py 7.1-7.3); ssh error words from summary4/p04_sshfail.py
   Real computation: ip -br output from card state, six-layer check that stops at the first failing layer,
   longest-prefix route lookup (ip route get), 4-pair cable -> negotiated speed, copy time = size x 8 / speed. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = Math.max(0, Math.min(1, t)) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const ENO1 = [-3, 6.1, 1.9], ENO2 = [-3, 7.3, 1.9], SWP = [.9, 6.4, .3], ETH0 = [5.1, 3, .6], BMCP = [6.5, 3, .6];
const C1 = [ENO1, [-2.4, 6.1, .03], [.4, 6.1, .03], [.4, 6.4, .3]];
const C2 = [[1.4, 6.4, .3], [1.4, 6.1, .03], [5.1, 4.6, .03], [5.1, 3.2, .03], ETH0];
const C3 = [[1.9, 6.4, .3], [1.9, 5.8, .03], [6.5, 4.2, .03], [6.5, 3.2, .03], BMCP];
const CF = [ENO2, [-2.4, 7.3, .03], [-2.4, 12.2, .03], [-7.4, 12.2, .03], [-7.4, 12.2, .8]];
const TODUT = [...C1, [.9, 6.4, .3], ...C2], TOMES = CF;
const LAY = [['1 ลิงก์', 'ethtool eno1'], ['2 IP ของเรา', 'ip -br a'], ['3 ทางออก', 'ip route get'], ['4 MAC ของ DUT', 'ip neigh'], ['5 ping', 'ping -c 4'], ['6 บริการ', 'ssh / curl']];

/* ---------- terminal ---------- */
const TM = {x: 14, y: 12, w: 452, lh: 17, n: 9};
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x15t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x15-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
const push = l => { TL.push(l); if (TL.length > TM.n) TL.shift(); };
async function tType(api, cmd, out = [], cls = '', gap = 150) {
  const tok = ++tTok;
  push({t: '$ ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(gap); if (tok !== tTok) return; push(typeof l === 'string' ? {t: l, c: cls} : l); tRender(api); }
}

/* ---------- moving things ---------- */
const M = {flow: true, speed: 1000, mes: true, link: true, toMes: false};
let ph = 0, phM = 0, nDot = 0;
function dot(api, pt, cls) { const e = api.q('#x15d' + nDot++); if (!e) return; e.setAttribute('class', 'x15-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  const fast = M.speed >= 1000;
  ph += dt * (fast ? .00048 : .00012); phM += dt * .0003; nDot = 0;
  if (M.flow && M.link) { const S = P3(TODUT), n = fast ? 8 : 3; for (let j = 0; j < n; j++) dot(api, ptAt(S, (ph + j / n) % 1), 'y'); }
  if (M.mes) { const S = P3(TOMES); for (let j = 0; j < 3; j++) dot(api, ptAt(S, (phM + j / 3) % 1), 'v'); }
  if (M.toMes) { const S = P3([...C1.slice(0, 1), ...CF]); for (let j = 0; j < 3; j++) dot(api, ptAt(S, (ph * 1.4 + j / 3) % 1), 'r'); }
  for (let i = nDot; i < 18; i++) { const e = api.q('#x15d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x15-dot'); }
  const blink = Math.floor(ph * (fast ? 90 : 25)) % 2 === 0;
  api.qa('.x15-lnk').forEach(e => e.setAttribute('class', 'x15-lnk ' + (!M.link ? 'off' : blink ? 'act' : '')));
  const sp = api.q('#x15spd'); if (sp) { sp.textContent = M.link ? `Speed: ${M.speed}Mb/s` : 'ไม่มีลิงก์'; sp.setAttribute('class', 'x15-spd ' + (M.link && M.speed >= 1000 ? '' : 'bad')); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x15-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function rung(api, i, st) { const g = api.q('#x15r' + i); if (g) g.setAttribute('class', 'x15-rung ' + (st || '')); }
function rungs(api, st) { for (let i = 0; i < 6; i++) rung(api, i, st[i]); }
async function pkt(api, id, label, pts, back, ms = 1300, cls = '') {
  const g = api.q('#' + id); g.style.opacity = 1; g.querySelector('text').textContent = label; g.setAttribute('class', 'x15-pk ' + cls);
  await api.along(g, P3(pts), ms, true);
  if (back) { g.querySelector('text').textContent = back; await api.along(g, P3([...pts].reverse()), ms, true); }
  g.style.opacity = 0;
}

/* ---------- step cards ---------- */
let nic = {cable: true, admin: true, ip: 'static'};
function brLines() {
  const flags = `<${nic.cable && nic.admin ? 'BROADCAST,MULTICAST,UP,LOWER_UP' : nic.admin ? 'NO-CARRIER,BROADCAST,MULTICAST,UP' : 'BROADCAST,MULTICAST'}>`;
  const st = nic.admin && nic.cable ? 'UP' : 'DOWN', addr = nic.ip === 'static' ? '10.0.7.7/24' : nic.ip === 'll' ? '169.254.12.34/16' : '';
  return {a: `eno1    ${(st + '    ').slice(0, 6)}${nic.cable && nic.admin ? addr : ''}`, l: `eno1    ${(st + '    ').slice(0, 6)}${flags}`};
}
function nicMeaning() {
  if (!nic.admin) return ['ไม่มีคำว่า UP ในวงเล็บ แปลว่ามีคนปิดการ์ดไว้ ให้ถามพี่ อย่าเปิดเอง', 'bad'];
  if (!nic.cable) return ['DOWN และ NO-CARRIER แปลว่าไม่มีลิงก์ ให้ดูสาย พอร์ต และปลายอีกด้าน', 'bad'];
  if (nic.ip === 'none') return ['UP แต่ไม่มี IP แปลว่า DHCP ไม่ตอบ หรือยังไม่ได้ตั้งค่า', 'may'];
  if (nic.ip === 'll') return ['ได้ 169.254.x.x แปลว่า DHCP ไม่ตอบ การ์ดจึงตั้งเลขให้ตัวเอง', 'may'];
  return ['UP และ LOWER_UP แปลว่าเปิดการ์ดแล้วและสายมีลิงก์ มี IP ฝั่ง DUT แล้ว', 'ok'];
}
function cardNic(api) {
  const {a, l} = brLines(), [m, c] = nicMeaning();
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(nic[k]) === String(v)}">${t}</button>`;
  api.cardA('การ์ด eno1 ฝั่ง DUT', 'กดเปลี่ยนสภาพแล้วดูผล', `<div class="defs">${b('cable', true, 'สายมีลิงก์')}${b('cable', false, 'สายหลุด')}${b('admin', true, 'เปิดการ์ด')}${b('admin', false, 'มีคนปิดการ์ด')}</div>
   <div class="defs" style="padding-top:0">${b('ip', 'static', 'ตั้ง IP แล้ว')}${b('ip', 'none', 'ยังไม่มี IP')}${b('ip', 'll', 'DHCP ไม่ตอบ')}</div>
   <pre class="x15-pre">$ ip -br a\n${E(a)}\n$ ip -br link\n${E(l)}</pre>
   <p class="defnote">${api.res(c === 'ok' ? 'พร้อม' : 'ยังไม่พร้อม', c)} ${E(m)}</p>`);
  api.A.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const v = x.dataset.v; nic[x.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; M.link = nic.cable && nic.admin; cardNic(api); };
}
const FAULTS = [['ไม่มีปัญหา', -1], ['สายหลุด', 0], ['การ์ดยังไม่มี IP', 1], ['route ผิด ออกการ์ดโรงงาน', 2], ['DUT ยังไม่บูต ไม่มีใครตอบ ARP', 3], ['DUT บูตไม่เสร็จ ยังไม่มี sshd', 5]];
let fault = 4;
const OUT = [
  ok => ok ? 'Link detected: yes' : 'Link detected: no',
  ok => ok ? 'eno1  UP  10.0.7.7/24' : 'eno1  UP  (ไม่มี IP)',
  ok => ok ? '10.0.7.12 dev eno1 src 10.0.7.7' : '10.0.7.12 via 172.16.40.1 dev eno2',
  ok => ok ? '10.0.7.12 lladdr 3c:2c:99:aa:bb:cc REACHABLE' : '10.0.7.12 INCOMPLETE',
  ok => ok ? '4 received, 0% packet loss' : '0 received, 100% packet loss',
  ok => ok ? 'ได้ prompt admin@sw800' : 'Connection refused'];
function ladderRun(f) { const stop = FAULTS[f][1]; return LAY.map((_, i) => stop < 0 || i < stop ? 'ok' : i === stop ? 'bad' : 'skip'); }
function cardLadder(api) {
  const r = ladderRun(fault), stop = FAULTS[fault][1];
  api.cardA('ใส่อาการเสียแล้วไล่หกชั้น', 'เลือกอาการ', `<div class="defs">${FAULTS.map((x, i) => `<button data-f="${i}" aria-pressed="${fault === i}">${x[0]}</button>`).join('')}</div>
   <div class="mes"><table class="x15-lad"><thead><tr><th>ชั้น</th><th>ผล</th></tr></thead><tbody>${LAY.map(([n, c], i) => `<tr class="${r[i] === 'bad' ? 'bad' : ''}"><td>${n}</td><td>${r[i] === 'skip' ? '<span class="sample">ยังไม่ไล่ แก้ชั้นล่างก่อน</span>' : `${api.res(r[i] === 'ok' ? 'ผ่าน' : 'ไม่ผ่าน', r[i])} <span class="x15-mono">${E(OUT[i](r[i] === 'ok'))}</span>`}</td></tr>`).join('')}</tbody></table></div>
   <p class="defnote">${stop < 0 ? 'ผ่านครบหกชั้น ssh เข้าเครื่องได้' : `หยุดที่ชั้น ${stop + 1} บอกพี่ได้เลยว่าติดที่ชั้นนี้ และฝั่ง DUT ให้เช็กด้วย <code>ip -br a show eth0</code> ผ่าน console`}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; fault = +b.dataset.f; cardLadder(api); fire(walk(api, fault)); };
}
async function walk(api, f) {
  const r = ladderRun(f); rungs(api, []); M.link = f !== 1; M.toMes = f === 3;
  for (let i = 0; i < 6; i++) { rung(api, i, 'run'); await spin(api, 520); rung(api, i, r[i] === 'skip' ? 'skip' : r[i]); if (r[i] === 'bad') break; }
}
const ROUTES = [['10.0.7.0/24', 'eno1', '10.0.7.7'], ['172.16.40.0/22', 'eno2', '172.16.40.107'], ['default', 'eno2', '172.16.40.107']];
const ip2n = s => { const p = s.trim().split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x < 256) ? p.reduce((a, x) => a * 256 + +x, 0) : null; };
function lookup(dst) {
  const d = ip2n(dst); if (d == null) return null;
  let best = null;
  for (const [net, dev, src] of ROUTES) {
    const [n, len] = net === 'default' ? ['0.0.0.0', 0] : net.split('/');
    const L = +len, mask = L ? (2 ** 32 - 2 ** (32 - L)) : 0, nn = ip2n(n);
    const hit = L === 0 || Math.floor(d / 2 ** (32 - L)) === Math.floor(nn / 2 ** (32 - L));
    if (hit && (!best || L > best.L)) best = {net, dev, src, L, mask};
  }
  return best;
}
let dst = '10.0.7.12';
function cardRoute(api) {
  const r = lookup(dst);
  api.cardA('ip route get: ออกการ์ดไหน', 'พิมพ์ IP ปลายทาง', `<div class="fin"><label>IP ปลายทาง<input id="x15dst" value="${E(dst)}" inputmode="decimal" autocomplete="off"></label></div>
   <div class="mes"><table class="x15-rt"><thead><tr><th>ตาราง route (ตัวอย่าง)</th><th>การ์ด</th><th>ตรงกี่บิต</th></tr></thead><tbody>${ROUTES.map(x => { const L = x[0] === 'default' ? 0 : +x[0].split('/')[1]; const m = r && r.net === x[0]; return `<tr class="${m ? 'x15-hit' : ''}"><td>${x[0] === 'default' ? 'default via 172.16.40.1' : x[0]}</td><td>${x[1]}</td><td>${L}${m ? ' ' + api.res('ใช้ตัวนี้', 'ok') : ''}</td></tr>`; }).join('')}</tbody></table></div>
   <p class="defnote">${r ? `<code>${E(dst.trim())} ${r.net === 'default' ? 'via 172.16.40.1 ' : ''}dev ${r.dev} src ${r.src}</code><br>เลือกแถวที่ตรงยาวที่สุด ${r.dev === 'eno1' ? 'packet ออกการ์ดฝั่ง DUT ถูกแล้ว' : '<b class="x15-hot">packet ออกการ์ดโรงงาน ถ้าปลายทางคือ DUT แปลว่าตารางผิด packet จะหายเงียบ</b>'}` : '<b class="x15-hot">IP ต้องเป็นเลขสี่ชุด แต่ละชุด 0 ถึง 255</b>'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x15dst') return; dst = e.target.value; const pos = e.target.selectionStart; cardRoute(api); const el = document.getElementById('x15dst'); el.focus(); el.setSelectionRange(pos, pos); const rr = lookup(dst); M.toMes = !!rr && rr.dev === 'eno2'; };
}
let pair = -1, sizeGB = 1.2;
function cardEth(api) {
  const sp = pair < 0 ? 1000 : 100, t = sizeGB * 8e9 / (sp * 1e6);
  api.cardA('สาย 4 คู่กับความเร็ว', 'กดตัดคู่สายดู', `<div class="x15-pairs">${[0, 1, 2, 3].map(i => `<button data-p="${i}" class="${pair === i ? 'cut' : ''}" aria-pressed="${pair === i}"><i></i><i></i><span>คู่ที่ ${i + 1}${pair === i ? ' ขาด' : ''}</span></button>`).join('')}</div>
   <pre class="x15-pre">$ sudo ethtool eno1\n  Speed: ${sp}Mb/s\n  Duplex: Full\n  Link detected: yes</pre>
   <label class="sl">ขนาดไฟล์ image <input id="x15sz" type="range" min="0.2" max="4" step="0.1" value="${sizeGB}"> <b>${sizeGB.toFixed(1)} GB</b></label>
   <p class="defnote">ทฤษฎี อย่างเร็วที่สุดที่ ${sp}Mb/s: ${sizeGB.toFixed(1)} × 8 พันล้านบิต ÷ ${sp} ล้านบิตต่อวินาที = <b>${t.toFixed(t < 20 ? 1 : 0)} วินาที</b><br>ของจริงในเล่ม: copy 1.2 GB ตอน Speed 100Mb/s ใช้เกือบ 3 นาที<br>copy ช้า ให้ดู <b>Speed</b> ใน ethtool ก่อนอย่างอื่น ${pair < 0 ? '' : '<br><b class="x15-hot">คู่หนึ่งขาด ลิงก์ยังขึ้นแต่ตกไปใช้ 100Mb/s จึงไม่มีใครสังเกต สายเส้นนี้ต้องแยกออกและติดป้าย</b>'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; pair = pair === +b.dataset.p ? -1 : +b.dataset.p; M.speed = pair < 0 ? 1000 : 100; cardEth(api); ethB(api); };
  api.A.oninput = e => { if (e.target.id === 'x15sz') { sizeGB = +e.target.value; cardEth(api); document.getElementById('x15sz').focus(); } };
}
const CARDS = [cardNic, cardLadder, cardRoute, cardEth];

/* ---------- card B ---------- */
function brB(api) { api.cardB('อ่าน ip -br', 'จากหน้า 15', `<div class="mes"><table class="x15-t"><tbody><tr><td>UP + LOWER_UP</td><td>เปิดการ์ดแล้ว สายมีลิงก์</td></tr><tr><td>DOWN + NO-CARRIER</td><td>ไม่มีลิงก์ ดูสาย พอร์ต ปลายอีกด้าน</td></tr><tr><td>ไม่มี UP ในวงเล็บ</td><td>มีคนปิดการ์ดไว้ ถามพี่ อย่าเปิดเอง</td></tr><tr><td>UP แต่ไม่มี IP</td><td>DHCP ไม่ตอบ หรือยังไม่ได้ตั้งค่า</td></tr></tbody></table></div>`); }
function ladB(api) { api.cardB('ssh ไม่ได้: ข้อความบอกอะไร', 'จากหน้า 4 และ 15', `<div class="mes"><table class="x15-t"><tbody><tr><td>Connection refused</td><td>เครื่องตอบ แต่ไม่มี sshd รอที่พอร์ต ส่วนมากบูตยังไม่เสร็จ</td></tr><tr><td>Connection timed out</td><td>ส่งไปแล้วไม่มีใครตอบ</td></tr><tr><td>No route to host</td><td>tester หาทางไปไม่ได้</td></tr><tr><td>INCOMPLETE / FAILED</td><td>ถาม ARP แล้วไม่มีใครตอบ</td></tr></tbody></table></div>`); }
function neighB(api, rows) { api.cardB('ip neigh show dev eno1', 'ค่าตัวอย่าง', `<div class="mes"><table class="x15-t"><tbody>${(rows || [['10.0.7.12', '3c:2c:99:aa:bb:cc', 'REACHABLE', 'ok', 'DUT ตอบแล้ว'], ['10.0.7.13', '3c:2c:99:aa:bb:cd', 'STALE', 'done', 'ยังใช้ได้'], ['10.0.7.99', '', 'INCOMPLETE', 'bad', 'ไม่มีใครตอบ']]).map(r => `<tr><td>${r[0]}</td><td class="x15-mono">${r[1]}</td><td>${api.res(r[2], r[3])}</td><td>${r[4]}</td></tr>`).join('')}</tbody></table></div>`); }
function ethB(api) { api.cardB('sudo ethtool -i eno1', 'ค่าตัวอย่าง', `<div class="mes"><table class="x15-t"><tbody><tr><td>Speed</td><td>${api.res(M.speed + 'Mb/s', M.speed >= 1000 ? 'ok' : 'bad')} การ์ด gigabit ต้องได้ 1000Mb/s</td></tr><tr><td>driver</td><td>igb</td></tr><tr><td>firmware-version</td><td>3.25, 0x800005d0 เทียบ golden</td></tr><tr><td>bus-info</td><td>0000:03:00.0 ใช้ต่อกับ <code>lspci -s 03:00.0 -vv</code></td></tr></tbody></table></div>`); }

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x15hdut', 'x15htest']); M.flow = true; chipAt(a, [1, 5, .2], -40, -40, 'mgmt: ssh ส่งไฟล์ image และดึง log'); },
   a => { hp(a, ['x15heth0']); chipAt(a, ETH0, -40, 30, 'พอร์ต RJ45 ป้าย MGMT บน SONiC ชื่อ eth0'); },
   a => { hp(a, ['x15heno1', 'x15heno2']); M.mes = true; chipAt(a, ENO1, -60, -60, 'การ์ดสองใบ: eno1 ไป DUT, eno2 ไปโรงงาน'); },
   a => { hp(a, ['x15heno1']); fire(tType(a, 'ip -br a', ['eno1    UP    10.0.7.7/24', 'eno2    UP    172.16.40.107/22', 'enp3s0  DOWN'])); chipAt(a, ENO1, -60, -60, 'eno1 มี IP ฝั่ง DUT'); },
   a => { nic = {cable: false, admin: true, ip: 'static'}; M.link = false; cardNic(a); fire(tType(a, 'ip -br link', ['eno1    DOWN  <NO-CARRIER,...,UP>'], 'r')); chipAt(a, ENO1, -60, -60, 'NO-CARRIER: ไม่มีลิงก์ ไฟข้างช่องดับ', 'bad'); },
   a => { nic = {cable: true, admin: false, ip: 'static'}; cardNic(a); M.link = false; chipAt(a, ENO1, -60, -60, 'ไม่มี UP ในวงเล็บ: ถามพี่ อย่าเปิดเอง', 'may'); },
   a => { nic = {cable: true, admin: true, ip: 'none'}; cardNic(a); M.link = true; chipAt(a, ENO1, -60, -60, 'UP แต่ไม่มี IP: DHCP ไม่ตอบ', 'may'); },
   a => { nic = {cable: true, admin: true, ip: 'static'}; cardNic(a); hp(a, ['x15heno1', 'x15heth0']); chipAt(a, [1, 5, .2], -40, -40, 'รู้ก่อนว่าการ์ดไหนคือใบไหน แล้วค่อยพิมพ์'); }],
  [a => { rungs(a, []); hp(a, ['x15hlad']); a.chip(560, 220, 'ssh ไม่ได้ อย่าเดา ไล่ทีละชั้น'); },
   a => { fault = 0; cardLadder(a); fire(walk(a, 0)); hp(a, ['x15heno1', 'x15hlad']); a.chip(560, 220, 'ชั้น 1 ลิงก์ ถึงชั้น 6 บริการ'); },
   a => { fault = 1; cardLadder(a); fire(walk(a, 1)); hp(a, ['x15heno1']); chipAt(a, ENO1, -60, -60, 'สายหลุด: หยุดที่ชั้น 1', 'bad'); },
   a => { fault = 3; cardLadder(a); fire(walk(a, 3)); hp(a, ['x15heno2', 'x15hmes']); chipAt(a, ENO2, -60, -60, 'route ผิด: ออกการ์ดโรงงาน หายเงียบ', 'bad'); },
   a => { fault = 4; cardLadder(a); fire(walk(a, 4)); hp(a, ['x15hdut']); fire(pkt(a, 'x15arp', 'ใครมี 10.0.7.12', TODUT, 'ไม่มีใครตอบ', 1300, 'bad')); chipAt(a, [10, 1, 1.4], -80, -50, 'ARP ไม่มีใครตอบ: DUT บูตไหม', 'bad'); },
   a => { fault = 5; cardLadder(a); fire(walk(a, 5)); hp(a, ['x15hdut']); fire(tType(a, 'ssh admin@10.0.7.12', ['ssh: connect to host 10.0.7.12 port 22: Connection refused'], 'r')); chipAt(a, [10, 1, 1.4], -80, -50, 'ping ได้ แต่ refused: ยังไม่มี sshd'); },
   a => { hp(a, ['x15hlad']); a.chip(560, 220, 'บอกพี่ได้เลยว่าหยุดที่ชั้นไหน'); fire(tType(a, 'ip -br a show eth0     # ฝั่ง DUT ผ่าน console')); }],
  [a => { fault = 0; rungs(a, []); hp(a, ['x15heno1']); fire(tType(a, 'ping -c 4 10.0.7.12', [], '', 0)); fire((async () => { for (let k = 1; k <= 4; k++) { await pkt(a, 'x15pk', `ping ${k}`, TODUT, 'ตอบ', 650); } push({t: '4 packets transmitted, 4 received, 0% packet loss'}); push({t: 'rtt min/avg/max/mdev = 0.398/0.416/0.447/0.019 ms'}); tRender(a); })()); chipAt(a, ETH0, -40, 30, 'ping ไปแล้วได้คำตอบกลับ'); },
   a => { chipAt(a, [1, 5, .2], -40, -40, 'ในสคริปต์ใส่ -c 4 ทุกครั้ง ไม่งั้นค้าง', 'may'); },
   a => { dst = '10.0.7.12'; cardRoute(a); hp(a, ['x15heno1']); fire(tType(a, 'ip route get 10.0.7.12', ['10.0.7.12 dev eno1 src 10.0.7.7 uid 1000'])); chipAt(a, ENO1, -60, -60, 'ip route get: ออกการ์ดไหน'); },
   a => { M.toMes = true; dst = '10.0.7.12'; hp(a, ['x15heno2', 'x15hmes']); chipAt(a, ENO2, -60, -60, 'ตารางผิด: ออกทางโรงงานแล้วหายเงียบ', 'bad'); },
   a => { M.toMes = false; hp(a, ['x15hdut']); neighB(a); fire(pkt(a, 'x15arp', 'ARP: MAC ของ 10.0.7.12?', TODUT, '3c:2c:99:aa:bb:cc', 1200)); fire(tType(a, 'ip neigh show dev eno1', ['10.0.7.12 lladdr 3c:2c:99:aa:bb:cc REACHABLE'])); chipAt(a, ETH0, -40, 30, 'ARP ได้ MAC ของ DUT'); },
   a => { fire(tType(a, 'ping -c 4 10.0.7.99', ['From 10.0.7.7 icmp_seq=1 Destination Host Unreachable', '4 packets transmitted, 0 received, 100% packet loss'], 'r')); fire(pkt(a, 'x15arp', 'ใครมี 10.0.7.99', TODUT, 'ไม่มีใครตอบ', 1200, 'bad')); chipAt(a, ENO1, -60, -60, 'From IP ของเราเอง = ไม่มีใครตอบ ARP', 'bad'); },
   a => { fire(tType(a, 'sudo ip neigh flush dev eno1')); chipAt(a, ETH0, -40, 30, 'เปลี่ยน DUT ใช้ IP เดิม: ล้างตารางที่จำ MAC เก่า'); },
   a => { hp(a, ['x15heth0', 'x15hcon']); chipAt(a, ETH0, -40, 30, 'ช่อง console หน้าตาเหมือนช่อง MGMT เช็กว่าเสียบถูก', 'may'); }],
  [a => { M.speed = 1000; pair = -1; cardEth(a); ethB(a); hp(a, ['x15hc1']); fire(tType(a, 'sudo ethtool eno1', ['  Speed: 1000Mb/s', '  Duplex: Full', '  Link detected: yes'])); chipAt(a, [-1, 6.1, .2], -30, -30, 'ping ผ่านแล้วยังต้องดู Speed'); },
   a => { chipAt(a, [-1, 6.1, .2], -30, -30, 'gigabit ใช้สาย 4 คู่ครบ'); fire((async () => { for (const p of [0, 1, 2, 3, -1]) { pair = p; cardEth(a); await a.sleep(500); } })()); },
   a => { pair = 2; M.speed = 100; cardEth(a); ethB(a); fire(tType(a, 'sudo ethtool eno1', [{t: '  Speed: 100Mb/s', c: 'r'}, '  Duplex: Full', '  Link detected: yes'])); chipAt(a, [-1, 6.1, .2], -30, -30, 'คู่หนึ่งขาด: ยังมีลิงก์ แต่เหลือ 100Mb/s', 'bad'); },
   a => { sizeGB = 1.2; cardEth(a); chipAt(a, [-1, 6.1, .2], -30, -30, 'copy 1.2 GB ช้าเกือบ 3 นาที', 'may'); },
   a => { pair = -1; M.speed = 1000; cardEth(a); ethB(a); chipAt(a, [-1, 6.1, .2], -30, -30, 'เปลี่ยนสายใหม่ได้ 1000Mb/s ทันที'); },
   a => { fire(tType(a, 'ethtool -i eno1', ['driver: igb', 'firmware-version: 3.25, 0x800005d0', 'bus-info: 0000:03:00.0'])); hp(a, ['x15heno1']); chipAt(a, ENO1, -60, -60, 'bus-info ใช้ต่อกับ lspci'); },
   a => { hp(a, ['x15heno1']); chipAt(a, ENO1, -60, -60, 'อย่าใช้ ethtool -s หรือ -E บนเครื่องสถานี', 'bad'); }]
];

/* ---------- lab ---------- */
const LF = [{id: 'link', ans: 0}, {id: 'ip', ans: 1}, {id: 'route', ans: 2}, {id: 'arp', ans: 3}, {id: 'svc', ans: 5}];
let LB = {f: -1, ran: [], pick: -1, busy: false};
const LCMD = [
  ['ethtool eno1 | grep Link', 0], ['ip -br a show eno1', 1], ['ip route get 10.0.7.12', 2], ['ip neigh show dev eno1', 3], ['ping -c 4 10.0.7.12', 4], ['ssh admin@10.0.7.12', 5]];
function labOut(layer) {
  const f = LF[LB.f], bad = f.ans;
  if (layer > bad) return [{t: '# ชั้นล่างยังไม่ผ่าน ผลของชั้นนี้จึงยังเชื่อไม่ได้', c: 'c'}];
  const ok = layer < bad;
  if (layer === 0) return [ok ? 'Link detected: yes' : {t: 'Link detected: no', c: 'r'}];
  if (layer === 1) return [ok ? 'eno1    UP    10.0.7.7/24' : {t: 'eno1    UP', c: 'r'}];
  if (layer === 2) return [ok ? '10.0.7.12 dev eno1 src 10.0.7.7 uid 1000' : {t: '10.0.7.12 via 172.16.40.1 dev eno2 src 172.16.40.107', c: 'r'}];
  if (layer === 3) return [ok ? '10.0.7.12 lladdr 3c:2c:99:aa:bb:cc REACHABLE' : {t: '10.0.7.12 INCOMPLETE', c: 'r'}];
  if (layer === 4) return ['4 packets transmitted, 4 received, 0% packet loss'];
  return [ok ? 'admin@sw800:~$' : {t: 'ssh: connect to host 10.0.7.12 port 22: Connection refused', c: 'r'}];
}
async function labCmd(api, k) {
  if (LB.f < 0 || LB.busy) return; LB.busy = true;
  const [cmd, layer] = LCMD[k], f = LF[LB.f];
  if (!LB.ran.includes(layer)) LB.ran.push(layer);
  try {
    rung(api, layer, 'run');
    const goes = layer >= 2 && layer <= 5 && f.ans >= layer;
    const anim = layer === 2 && f.ans === 2 ? (M.toMes = true, spin(api, 1500)) : goes ? pkt(api, 'x15pk', layer === 3 ? 'ARP' : layer === 5 ? 'ssh' : 'ping', TODUT, f.ans === layer && layer !== 5 ? 'ไม่มีใครตอบ' : 'ตอบ', 700, f.ans === layer ? 'bad' : '') : spin(api, 900);
    await Promise.all([anim, tType(api, cmd, labOut(layer))]);
    rung(api, layer, layer > f.ans ? 'skip' : layer === f.ans ? 'bad' : 'ok');
  } finally { LB.busy = false; M.toMes = false; }
  api.side(labSide(api));
}
function labCard(api) {
  api.cardA('ssh เข้า DUT ไม่ได้ ไล่ทีละชั้น', LB.f < 0 ? 'กดสุ่มอาการก่อน' : 'สั่งจากชั้นล่างขึ้นบน', `<div class="defs">${LCMD.map(([c, l], k) => `<button data-c="${k}" ${LB.f < 0 ? 'disabled' : ''}><code>${E(c)}</code></button>`).join('')}</div>
   <p class="defnote">ติดที่ชั้นไหน</p><div class="defs" style="padding-top:0">${LAY.map((x, i) => `<button data-a="${i}" ${LB.f < 0 ? 'disabled' : ''} aria-pressed="${LB.pick === i}">${x[0]}</button>`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c],[data-a]'); if (!b || b.disabled) return; if (b.dataset.c) fire(labCmd(api, +b.dataset.c)); else { LB.pick = +b.dataset.a; labCard(api); api.side(labSide(api)); } };
}
function labSide(api) {
  if (LB.f < 0) return `<div class="blk stepc"><h3><i>?</i>หาชั้นที่ติด</h3><p>ssh เข้า SW-800 ไม่ได้ กด <b>สุ่มอาการ</b> แล้วไล่คำสั่งจากชั้น 1 ขึ้นไป</p></div>`;
  const f = LF[LB.f], order = LB.ran.every((l, i) => i === 0 || l >= LB.ran[i - 1]);
  const WHY = {link: 'ethtool บอก Link detected: no ให้ดูไฟข้างช่อง สาย และปลายอีกด้าน', ip: 'การ์ด UP แต่ไม่มี IP แปลว่า DHCP ไม่ตอบหรือยังไม่ได้ตั้งค่า', route: 'ip route get ตอบว่าออก eno2 ซึ่งเป็นการ์ดโรงงาน packet จึงหายเงียบ', arp: 'ip neigh ขึ้น INCOMPLETE ให้ดูว่า DUT บูตไหม eth0 มีลิงก์และ IP ถูกไหม', svc: 'ping ผ่านแต่ ssh ขึ้น Connection refused แปลว่าเครื่องตอบแต่ยังไม่มี sshd ให้ดู console ว่าบูตถึงไหน'}[f.id];
  const res = LB.pick < 0 ? '' : LB.pick === f.ans ? `<div class="blk stepc"><h3><i>✓</i>ถูก ติดที่${LAY[f.ans][0].slice(1)}</h3><p>${why(WHY)}</p></div>` : `<div class="blk miss"><h4>ยังไม่ใช่</h4><p>ดูว่าคำสั่งชั้นไหนเป็นตัวแรกที่ไม่ผ่าน ชั้นที่สูงกว่านั้นยังเชื่อไม่ได้</p></div>`;
  return `<div class="blk stepc"><h3><i>?</i>ssh เข้า SW-800 ไม่ได้</h3><p>ไล่จากลิงก์ขึ้นไปถึงบริการ ชั้นไหนไม่ผ่าน หยุดแก้ชั้นนั้นก่อน</p></div>
   <div class="blk"><p>สั่งไปแล้ว ${LB.ran.length} ชั้น ${LB.ran.length > 1 ? (order ? api.res('ไล่จากล่างขึ้นบน', 'ok') : api.res('ข้ามชั้นไปมา', 'may')) : ''}</p></div>${res}`;
}
const why = s => E(s);

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-15',
  title: 'ip, ping, route และ ethtool',
  sub: 'ก่อนจะทดสอบพอร์ตอะไร tester ต้องคุยกับ DUT ผ่านสาย LAN ได้ก่อน ถ้า ssh ไม่ได้ให้ **ไล่ทีละชั้นจากลิงก์ถึงบริการ** แล้วบอกพี่ได้ว่าติดที่ชั้นไหน',
  cap: 'ชื่อการ์ด IP MAC และตาราง route เป็นตัวอย่าง ของจริงดูป้ายสถานี',
  alt: 'tester-07 มีการ์ดแลนสองใบ eno1 ต่อสวิตช์ LAN บนโต๊ะไปที่ช่อง MGMT ของ SW-800 ส่วน eno2 ต่อเครือข่ายโรงงาน',
  view: [1040, 560],
  css: `
#scene .x15-tb{fill:#1d2328;stroke:#0d1013}#scene .x15-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x15-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x15-tl.p{fill:#9fe3b5!important}#scene .x15-tl.r{fill:#ff8a8a!important}#scene .x15-tl.c{fill:#8fd8ff!important}
#scene .x15-dot{opacity:0}#scene .x15-dot.on{opacity:1}
#scene .x15-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x15-dot.v{fill:#b28cf0;stroke:#4b2a8a;stroke-width:1}#scene .x15-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}
#scene .x15-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}#scene .x15-cabf{fill:none;stroke:#8a6fd0;stroke-width:3.4;stroke-linejoin:round}
#scene .x15-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x15-hl.on{opacity:1}
#scene .x15-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .nm{font:600 13.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x15-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x15-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}
#scene .x15-lnk{fill:#36d46f}#scene .x15-lnk.act{fill:#f0c23a}#scene .x15-lnk.off{fill:#3a3f45}
#scene .x15-pled{fill:#36d46f}
#scene .x15-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene .x15-spd{font:600 12.5px var(--mono);fill:var(--g)!important;paint-order:stroke;stroke:var(--pan);stroke-width:4px}#scene .x15-spd.bad{fill:var(--r)!important}
#scene .x15-rung rect{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x15-rung text{font:500 12.5px var(--sans)}#scene .x15-rung .c{font:500 12px var(--mono);fill:var(--ink2)}
#scene .x15-rung.run rect{fill:var(--ysoft);stroke:var(--y)}#scene .x15-rung.ok rect{fill:var(--gsoft);stroke:var(--g)}#scene .x15-rung.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x15-rung.skip{opacity:.45}
#scene .x15-rung circle{fill:var(--line)}#scene .x15-rung.ok circle{fill:var(--g)}#scene .x15-rung.bad circle{fill:var(--r)}#scene .x15-rung.run circle{fill:var(--y)}
#scene .x15-pk rect{fill:var(--y);stroke:#8a6200}#scene .x15-pk text{font:600 12px var(--sans);fill:#3a2900!important}
#scene .x15-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x15-pk.bad text{fill:#fff!important}
#scene .x15-ttl{font:600 13px var(--sans);fill:var(--blue)!important}
.x15-pre{margin:10px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere}
.x15-mono{font:500 12.5px var(--mono)}
.x15-hot{color:var(--r);font-weight:700}
.x15-lad td:first-child,.x15-t td:first-child,.x15-rt td:first-child{width:auto;white-space:nowrap}
.x15-hit td{background:var(--gsoft)}
.x15-pairs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:12px 16px 0}
.x15-pairs button{border:1px solid var(--line);background:var(--pan);padding:8px 6px;display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:13px}
.x15-pairs i{height:8px;background:repeating-linear-gradient(90deg,#d77a1b 0 8px,#f4efe6 8px 12px)}
.x15-pairs i:nth-child(2){background:#d77a1b}
.x15-pairs button:nth-child(2) i{background:#2c9a4a}.x15-pairs button:nth-child(2) i:first-child{background:repeating-linear-gradient(90deg,#2c9a4a 0 8px,#f4efe6 8px 12px)}
.x15-pairs button:nth-child(3) i{background:#2f6fd8}.x15-pairs button:nth-child(3) i:first-child{background:repeating-linear-gradient(90deg,#2f6fd8 0 8px,#f4efe6 8px 12px)}
.x15-pairs button:nth-child(4) i{background:#8a5a2b}.x15-pairs button:nth-child(4) i:first-child{background:repeating-linear-gradient(90deg,#8a5a2b 0 8px,#f4efe6 8px 12px)}
.x15-pairs button.cut i{opacity:.25}.x15-pairs button.cut{border-color:var(--r);color:var(--r)}
.x15-pairs span{grid-column:1/-1}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.fin{display:grid;gap:8px;padding:12px 16px 4px}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'เครือข่าย mgmt และ ip -br',
      say: ['เครือข่าย mgmt คือเครือข่ายที่ tester ใช้ ssh เข้า DUT ใช้ส่งไฟล์ image และใช้ดึง log กลับมา ดูจุดสีเหลืองที่วิ่งไปมาตามสายสีฟ้า',
        'ฝั่ง DUT ใช้ช่อง RJ45 ที่มีป้าย MGMT และบน SONiC ช่องนี้ชื่อ eth0',
        'เครื่อง tester มักมีการ์ดแลนสองใบ ใบหนึ่งเข้าเครือข่าย DUT อีกใบเข้าเครือข่ายโรงงานที่คุยกับ MES ซึ่งก็คือจุดสีม่วง เราต้องรู้ว่าใบไหนคือใบไหนก่อนพิมพ์คำสั่ง',
        'คำสั่ง ip -br a พิมพ์หนึ่งการ์ดต่อหนึ่งบรรทัด ตัวอย่างนี้ eno1 ขึ้นว่า UP และมี IP 10.0.7.7 ซึ่งเป็นฝั่ง DUT',
        'ถ้าสายหลุด ip -br link จะขึ้น DOWN และ NO-CARRIER ดูไฟข้างช่องที่ดับลงและจุดที่หยุดวิ่ง ให้ไล่ดูสาย พอร์ต และปลายอีกด้าน',
        'ถ้าในวงเล็บไม่มีคำว่า UP เลย แปลว่ามีคนปิดการ์ดไว้ ให้ถามพี่ อย่าเปิดเอง',
        'ถ้าการ์ดขึ้น UP แต่ไม่มี IP หรือได้เลข 169.254 แปลว่า DHCP ไม่ตอบ หรือยังไม่ได้ตั้งค่า',
        'จำไว้ว่าต้องรู้ก่อนว่าการ์ดไหนต่อไปไหน แล้วค่อยพิมพ์คำสั่งที่เปลี่ยนอะไรในเครื่อง'],
      p: '**mgmt** คือเครือข่ายสำหรับ ssh ส่งไฟล์ image และดึง log ช่อง RJ45 ป้าย MGMT บน SONiC ชื่อ `eth0` ส่วน tester มักมีการ์ดสองใบ **ต้องรู้ว่าใบไหนเข้าเครือข่ายไหน** แล้วใช้ `ip -br a` และ `ip -br link` ดูว่าการ์ดขึ้นไหมและมี IP ไหม',
      photos: [{f: 'rj45_ports.jpg', t: 'ช่อง RJ45 บนสวิตช์ พอร์ต mgmt ของ DUT ใช้ช่องแบบนี้หนึ่งช่อง วงกลมเล็กใต้ช่องคือไฟ LED บอกลิงก์'}],
      kv: [['UP + LOWER_UP', 'เปิดการ์ดแล้ว สายมีลิงก์'], ['DOWN + NO-CARRIER', 'ไม่มีลิงก์ ดูสาย พอร์ต ปลายอีกด้าน'], ['ไม่มี UP ในวงเล็บ', 'มีคนปิดการ์ดไว้ **ถามพี่ อย่าเปิดเอง**'], ['UP แต่ไม่มี IP / 169.254.x.x', 'DHCP ไม่ตอบ หรือยังไม่ได้ตั้งค่า']],
      mis: ['พิมพ์ `ip addr del`, `ip addr flush`, `ip route del default` หรือ `ip link set eno1 down` บนเครื่องสถานีเอง ถ้า ssh เข้าทางการ์ดนั้น **จอหลุดทันที** และสถานีอาจคุยกับ MES ไม่ได้'],
      q: {q: 'ip -br link ขึ้น eno1 DOWN <NO-CARRIER,...,UP> แปลว่าอะไร', o: ['มีคนปิดการ์ดไว้', 'การ์ดเปิดอยู่แต่ไม่มีลิงก์ ให้ดูสายและพอร์ต', 'DHCP ไม่ตอบ'], a: 1, w: 'มีคำว่า UP ในวงเล็บแปลว่าการ์ดเปิดอยู่ ส่วน NO-CARRIER แปลว่าสายไม่มีลิงก์'}},
    {t: 'ssh ไม่ได้ ไล่ทีละชั้น',
      say: ['เวลา ssh เข้า DUT ไม่ได้ อย่าเดา ให้ไล่ทีละชั้นจากล่างขึ้นบน ดูบันไดหกขั้นมุมขวาบน',
        'ชั้นแรกคือลิงก์ ชั้นที่สองคือ IP ของเรา ชั้นที่สามคือทางออก ชั้นที่สี่คือ MAC ของ DUT ชั้นที่ห้าคือ ping และชั้นที่หกคือบริการอย่าง ssh',
        'ถ้าสายหลุด บันไดจะหยุดตั้งแต่ชั้นแรก ไม่ต้องไปดูชั้นที่สูงกว่า',
        'ถ้า route ผิด packet จะออกการ์ดโรงงานแทน ดูจุดสีแดงที่วิ่งไปทางเครือข่ายโรงงาน แล้วหายไปเงียบ ๆ',
        'ถ้า DUT ยังไม่บูต tester จะถามหา MAC ด้วย ARP แล้วไม่มีใครตอบ บันไดจะหยุดที่ชั้นสี่',
        'ถ้า ping ได้แต่ ssh ขึ้น Connection refused แปลว่าเครื่องตอบแล้ว แต่ยังไม่มี sshd รออยู่ ส่วนมากเพราะบูตยังไม่เสร็จ',
        'ทุกครั้งให้บอกพี่ได้เลยว่าหยุดที่ชั้นไหน และฝั่ง DUT ให้เช็กด้วย ip -br a show eth0 ผ่าน console'],
      p: 'ไล่จาก **ลิงก์ → IP → route → ARP → ping → บริการ** ชั้นไหนไม่ผ่าน หยุดแก้ชั้นนั้นก่อน อย่าข้ามขึ้นไป แล้วบอกพี่ได้ว่าหยุดที่ชั้นไหน',
      photos: [{f: 'switch_leds_lit.jpg', t: 'ไฟดวงเล็กเหนือเลขพอร์ตบอกว่าพอร์ตไหนมีลิงก์ ดวงที่ดับคือพอร์ตที่ไม่มีลิงก์ นี่คือชั้นแรกของการไล่'}],
      kv: [['1 ลิงก์', '`ethtool eno1` ดู Link detected'], ['2 และ 3', '`ip -br a` และ `ip route get`'], ['4 ARP', '`ip neigh` ต้องได้ MAC ของ DUT'], ['6 บริการ', 'Connection refused = เครื่องตอบแต่ไม่มี sshd']],
      mis: ['ssh ไม่ได้แล้วเดาสาเหตุ หรือข้ามไปแก้ชั้นบนทั้งที่ชั้นล่างยังไม่ผ่าน'],
      q: {q: 'ping DUT ได้ แต่ ssh ขึ้น Connection refused ติดที่ชั้นไหน', o: ['ชั้น 1 ลิงก์', 'ชั้น 4 ARP', 'ชั้น 6 บริการ'], a: 2, w: 'ping ผ่านแปลว่าห้าชั้นล่างผ่านแล้ว refused แปลว่าเครื่องตอบแต่ยังไม่มี sshd'}},
    {t: 'ping, ip route และ ip neigh',
      say: ['คำสั่ง ping ส่ง packet ไปหา DUT แล้วรอคำตอบ ดูกล่องสีเหลืองสี่กล่องที่วิ่งไปแล้ววิ่งกลับ บนจอจะสรุปว่าส่งสี่ ได้คืนสี่ หายศูนย์เปอร์เซ็นต์',
        'ในสคริปต์ต้องใส่ -c 4 ทุกครั้ง เพราะถ้าไม่ใส่ ping จะวิ่งไปเรื่อย ๆ และสคริปต์จะค้าง',
        'คำสั่ง ip route get ตามด้วย IP ตอบคำเดียวว่า packet จะออกการ์ดไหน ตัวอย่างนี้ตอบว่าออก eno1 ซึ่งถูกต้อง',
        'ถ้าตารางผิด packet จะออกทางการ์ดโรงงานแล้วหายเงียบ ลองพิมพ์ IP อื่นในการ์ดแล้วดูว่าแถวไหนถูกเลือก',
        'ก่อนส่งในวงเดียวกัน tester จะถาม MAC ของ DUT ด้วย ARP แล้วจำไว้ในตาราง neighbour ดู ip neigh ที่ขึ้นว่า REACHABLE แปลว่า DUT ตอบแล้ว',
        'ถ้า ping แล้วขึ้น From ตามด้วย IP ของเราเอง และ Destination Host Unreachable แปลว่าถาม ARP แล้วไม่มีใครตอบ',
        'ถ้าเปลี่ยน DUT ตัวใหม่แต่ใช้ IP เดิม ตารางอาจยังจำ MAC ของตัวเก่าอยู่ ให้ล้างด้วย ip neigh flush',
        'และระวังช่อง console แบบ RJ45 ที่หน้าตาเหมือนช่อง MGMT ให้เช็กว่าเสียบถูกช่อง'],
      p: 'ใส่ `-c 4` ทุกครั้งในสคริปต์ `ip route get <IP>` บอกว่า packet **ออกการ์ดไหน** ตารางผิด packet จะออกทางโรงงานแล้วหายเงียบ ส่วน `ip neigh` ต้องได้ MAC ของ DUT ถ้าเป็น **INCOMPLETE / FAILED** แปลว่าถามแล้วไม่มีใครตอบ',
      photos: [{f: 'patch_cable_rj45.jpg', t: 'หัว RJ45 ของสาย LAN ถ้าเสียบผิดเข้าช่อง console ที่หน้าตาเหมือนกัน ARP จะไม่มีใครตอบ'}],
      kv: [['-I eno1', 'บังคับให้ออกการ์ดนั้น'], ['-c 100 -i 0.2', 'ดู loss ที่เป็น ๆ หาย ๆ'], ['-s 1472 -M do', 'เช็ก MTU 1500'], ['เปลี่ยน DUT ใช้ IP เดิม', '`sudo ip neigh flush dev eno1`']],
      mis: ['ping ไม่ใส่ `-c` ในสคริปต์ ทำให้ **สคริปต์ค้างไม่จบ**', 'ช่อง console RJ45 **หน้าตาเหมือนช่อง MGMT** เสียบผิดช่องแล้วนึกว่า DUT เสีย'],
      q: {q: 'ping ขึ้น From 10.0.7.7 icmp_seq=1 Destination Host Unreachable โดย 10.0.7.7 คือ IP ของ tester แปลว่าอะไร', o: ['DUT ตอบช้า', 'ถาม ARP แล้วไม่มีใครตอบ', 'สายหลุดฝั่ง tester'], a: 1, w: 'ข้อความมาจาก IP ของเราเอง แปลว่าไม่มีเครื่องไหนตอบ ARP ให้ดูว่า DUT บูตไหม และ eth0 มีลิงก์และ IP ถูกไหม'}},
    {t: 'ethtool: ลิงก์วิ่งที่ความเร็วเท่าไร',
      say: ['ping ผ่านแล้วยังไม่พอ ต้องดูความเร็วด้วย การ์ดและสายแบบ gigabit ต้องได้ Speed 1000Mb/s และ Duplex: Full',
        'สาย LAN มีสายทองแดงสี่คู่ ความเร็ว 1000 ใช้ครบทั้งสี่คู่ ส่วนความเร็ว 100 ใช้แค่สองคู่ ดูคู่สายในการ์ดที่ไล่ตัดทีละคู่',
        'ถ้าคู่หนึ่งขาด ลิงก์ยังขึ้นอยู่ แต่ตกไปใช้ 100Mb/s ดูจุดบนสายที่วิ่งช้าลงและบางลง และไฟลิงก์ยังติด จึงไม่มีใครสังเกต',
        'เคสในเล่มคือ ping ผ่าน แต่ copy ไฟล์ image ขนาด 1.2 GB ใช้เวลาเกือบสามนาที เพราะ ethtool ขึ้น Speed 100Mb/s',
        'พอเปลี่ยนสายเส้นใหม่ก็ได้ 1000Mb/s ทันที สายเส้นเก่าจึงเสีย ต้องแยกออกและติดป้าย อย่าวางคืนกอง',
        'คำสั่ง ethtool -i บอกชื่อ driver รุ่น firmware และ bus-info ซึ่งเอาไปใช้ต่อกับ lspci ได้',
        'ส่วน ethtool -s ที่เปลี่ยนความเร็ว และ ethtool -E ที่เขียน EEPROM ของการ์ด ห้ามใช้บนเครื่องสถานี เพราะลิงก์อาจหายหรือการ์ดใช้ไม่ได้อีกเลย'],
      p: 'ping ผ่านแล้วยังต้องดู **Speed** การ์ดและสาย gigabit ต้องได้ `1000Mb/s` และ `Duplex: Full` สายคู่หนึ่งขาด **ลิงก์ยังขึ้นแต่ตกไปใช้ 100Mb/s** ส่วน `ethtool -i` บอก driver, firmware และ `bus-info`',
      photos: [{f: 'patch_cable_rj45.jpg', t: 'หัว RJ45 มีขาทอง 8 ขา คือสาย 4 คู่ gigabit ใช้ครบทุกคู่'}],
      kv: [['1000BASE-T', 'ใช้สาย 4 คู่'], ['100BASE-TX', 'ใช้สาย 2 คู่'], ['ไม่มีลิงก์', 'Speed และ Duplex เป็น `Unknown!`'], ['ไม่ใส่ sudo', 'บางบรรทัดไม่ขึ้น']],
      mis: ['ใช้ `ethtool -s` เปลี่ยนความเร็ว หรือ `ethtool -E` เขียน EEPROM ของการ์ด ลิงก์หายหรือ **การ์ดใช้ไม่ได้อีกเลย** อ่านด้วย `ethtool` กับ `-i` พอ', 'เห็น `Duplex: Half` หรือ `Auto-negotiation: off` แล้วแก้เอง ให้แจ้งพี่'],
      q: {q: 'ping ผ่าน แต่ copy image ช้ามาก ควรดูอะไรเป็นอย่างแรก', o: ['Speed จาก ethtool', 'เปลี่ยน IP ของ tester', 'รีบูต DUT'], a: 0, w: 'สายคู่หนึ่งขาดทำให้ลิงก์ตกไปที่ 100Mb/s ทั้งที่ ping ยังผ่าน'}}
  ],
  draw(api) {
    I = api.iso(26, 560, 238);
    const {P, fy, fx, text, line, path, cbox, pts} = I;
    const hl = (id, a) => `<polygon class="x15-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const fxr = (xF, y0, y1, z0, z1) => [[xF, y0, z0], [xF, y1, z0], [xF, y1, z1], [xF, y0, z1]];
    let s = I.grid(-10, 18, -2, 12);
    // factory network server
    s += cbox(-10, 11, 0, 2.6, 2.4, 2.6, '#2b2f34');
    for (let k = 0; k < 4; k++) s += fy(13.4, -9.8, -7.6, .4 + k * .55, .7 + k * .55, 'x15-port');
    s += text(-6.4, 12.4, 0, 'เครือข่ายโรงงาน MES', 'nm', 20) + text(-6.4, 12.4, 0, '172.16.40.0/22', 'sb', 36);
    s += hl('x15hmes', rect3(-10.2, 10.8, -7.2, 13.6, 2.7));
    // cables
    s += path(CF, 'x15-cabf') + path(C1, 'x15-cab') + path(C2, 'x15-cab') + path(C3, 'x15-cab');
    // tester-07 tower with two NICs on its right face
    s += cbox(-6, 5, 0, 3, 3.4, 2.6, '#c9cdd2');
    s += fx(-3, 5.7, 6.5, 1.65, 2.15, 'x15-rj') + fx(-3, 6.9, 7.7, 1.65, 2.15, 'x15-rj');
    const led = (x, y, z, id) => { const [a, b] = P(x, y, z); return `<ellipse class="x15-lnk"${id ? ` id="${id}"` : ''} cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" rx="3" ry="2.2"/>`; };
    s += led(-3, 6.4, 2.3) + led(-3, 7.6, 2.3);
    s += text(-3, 6.1, 2.4, 'eno1', 'x15-lb', -6) + text(-3, 7.3, 2.4, 'eno2', 'x15-lb', -6);
    s += hl('x15heno1', fxr(-2.98, 5.6, 6.6, 1.55, 2.25)) + hl('x15heno2', fxr(-2.98, 6.8, 7.8, 1.55, 2.25));
    s += text(-4.5, 5, 2.6, 'tester-07', 'nm', -10);
    s += hl('x15htest', rect3(-6.2, 4.8, -2.8, 8.6, 2.7));
    // bench switch
    s += cbox(0, 5.2, 0, 2.6, 1.2, .45, '#d7dade');
    for (let k = 0; k < 4; k++) s += fy(6.4, .2 + k * .55, .6 + k * .55, .1, .32, 'x15-rj');
    s += text(1.3, 6.4, 0, 'สวิตช์ LAN บนโต๊ะ', 'sb', 18) + text(3.4, 5.2, 0, 'mgmt 10.0.7.0/24', 'x15-lb', 26);
    // DUT (closed lid)
    s += cbox(4, -1, 0, 13, 4, 1.3, '#3a3f45');
    s += fy(3, 4.6, 5.6, .35, .95, 'x15-rj') + fy(3, 6, 7, .35, .95, 'x15-rj') + fy(3, 7.4, 8.4, .35, .95, 'x15-rj');
    s += led(5.4, 3, 1.1) + led(6.8, 3, 1.1);
    for (let k = 0; k < 6; k++) { s += fy(3, 9 + k * 1.3, 10.1 + k * 1.3, .35, 1.0, 'x15-port'); const [a, b] = P(9.55 + k * 1.3, 3, 1.12); s += `<ellipse class="x15-pled" cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" rx="2.6" ry="1.8"/>`; }
    s += text(5.1, 3, .1, 'MGMT', 'x15-lb', 16) + text(6.5, 3, .1, 'BMC', 'x15-lb', 30) + text(7.9, 3, .1, 'CON', 'x15-lb', 16);
    s += hl('x15heth0', [[4.5, 3.02, .25], [5.7, 3.02, .25], [5.7, 3.02, 1.05], [4.5, 3.02, 1.05]]) + hl('x15hcon', [[5.9, 3.02, .25], [8.5, 3.02, .25], [8.5, 3.02, 1.05], [5.9, 3.02, 1.05]]);
    s += text(10.5, -1, 1.3, 'SW-800 (DUT) SONiC eth0 10.0.7.12', 'nm', -8);
    s += hl('x15hdut', rect3(3.9, -1.1, 17.1, 3.1, 1.35));
    s += hl('x15hc1', [[-2.9, 6.1, .05], [.5, 6.1, .05], [.5, 6.1, .5], [-2.9, 6.1, .5]]);
    const [sx, sy] = P(-1.2, 6.1, .2);
    s += `<text class="x15-spd" id="x15spd" x="${sx.toFixed(1)}" y="${(sy - 12).toFixed(1)}" text-anchor="middle">Speed: 1000Mb/s</text>`;
    for (let i = 0; i < 18; i++) s += `<circle class="x15-dot" id="x15d${i}" r="4.4"/>`;
    for (const id of ['x15pk', 'x15arp']) s += `<g class="x15-pk" id="${id}" style="opacity:0"><rect x="-74" y="-30" width="148" height="22" rx="4"/><text x="0" y="-14.5" text-anchor="middle">ping</text></g>`;
    // six-layer ladder
    const LX = 700, LY = 14;
    s += `<text class="x15-ttl" x="${LX}" y="${LY + 12}">ไล่หกชั้นจากสายถึงบริการ</text>`;
    LAY.forEach(([n, c], i) => { const y = LY + 22 + (5 - i) * 27; s += `<g class="x15-rung" id="x15r${i}"><rect x="${LX}" y="${y}" width="326" height="23" rx="4"/><circle cx="${LX + 13}" cy="${y + 11.5}" r="5"/><text x="${LX + 26}" y="${y + 16}">${n}</text><text class="c" x="${LX + 190}" y="${y + 16}">${c}</text></g>`; });
    s += hl('x15hlad', [[0, 0, 0]]).replace(/points="[^"]*"/, `points="${LX - 4},${LY + 18} ${LX + 330},${LY + 18} ${LX + 330},${LY + 186} ${LX - 4},${LY + 186}"`);
    // terminal
    const [mx, my] = P(-4.5, 5, 2.6);
    s += `<path class="x15-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 200},${TM.y + TM.n * TM.lh + 30}"/>`;
    s += `<g><rect class="x15-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x15-tt" x="${TM.x + 12}" y="${TM.y + 17}">tdev@tester-07 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x15-tl" id="x15t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    return s + '</g>';
  },
  before(api, k) {
    api.chip(null); hp(api, []); Object.assign(M, {flow: true, speed: 1000, mes: true, link: true, toMes: false}); rungs(api, []);
    api.qa('.x15-pk').forEach(g => { g.style.opacity = 0; });
    nic = {cable: true, admin: true, ip: 'static'}; fault = 4; dst = '10.0.7.12'; pair = -1; sizeGB = 1.2;
    nDot = 0; frame(api, 0); tSet(api, [{t: '$ ', c: 'p'}]);
    if (k === 0) brB(api); if (k === 1) ladB(api); if (k === 2) neighB(api); if (k === 3) ethB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    M.toMes = false; M.link = true; frame(api, 0); api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x15hdut']); chipAt(api, [10, 1, 1.4], -80, -50, 'ssh เข้า SW-800 ไม่ได้', 'bad'); fire(spin(api, 3500)); }
      if (i === 1) { hp(api, ['x15hlad', 'x15heno1']); fire((async () => { for (let r = 0; r < 6; r++) { rung(api, r, 'run'); await api.sleep(350); rung(api, r, ''); } })()); api.chip(560, 220, 'เริ่มจากชั้น 1 ลิงก์ แล้วไล่ขึ้น'); }
      if (i === 2) { hp(api, ['x15hlad']); api.chip(560, 220, 'ชั้นแรกที่ไม่ผ่านคือคำตอบ', 'may'); fire(spin(api, 3000)); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ไล่หาชั้นที่ติด', run: 'สุ่มอาการ',
    photos: [{f: 'switch_leds_lit.jpg', t: 'ถ้า ethtool บอกว่าไม่มีลิงก์ ให้ไปดูไฟดวงเล็กข้างช่องแบบนี้ที่ตัวเครื่องจริง'}],
    say: ['ในห้องทดลองนี้ ssh จาก tester เข้า SW-800 ไม่ได้ และเราไม่รู้ว่าเพราะอะไร',
      'กดสุ่มอาการ แล้วสั่งคำสั่งจากชั้นที่หนึ่งคือลิงก์ ไล่ขึ้นไปทีละชั้น และอ่านผลบนจอเทอร์มินัล',
      'ชั้นแรกที่ไม่ผ่านคือคำตอบ ให้เลือกชั้นนั้นแล้วอ่านคำอธิบายด้านข้าง ชั้นที่อยู่สูงกว่านั้นยังเชื่อผลไม่ได้'],
    enter(api) {
      api.chip(null); hp(api, []); Object.assign(M, {flow: true, speed: 1000, mes: true, link: true, toMes: false}); rungs(api, []); frame(api, 0);
      api.qa('.x15-pk').forEach(g => { g.style.opacity = 0; });
      LB = {f: -1, ran: [], pick: -1, busy: false}; tSet(api, [{t: '$ ssh admin@10.0.7.12', c: 'p'}, {t: '(เข้าไม่ได้)', c: 'r'}]);
      ladB(api); labCard(api); api.side(labSide(api));
    },
    async go(api) {
      LB = {f: Math.floor(Math.random() * LF.length), ran: [], pick: -1, busy: false};
      rungs(api, []); M.link = LF[LB.f].id !== 'link'; M.flow = LF[LB.f].id === 'svc';
      tSet(api, [{t: '# อาการใหม่: ssh admin@10.0.7.12 ไม่ได้ (ตัวอย่าง)', c: 'p'}, {t: '$ ', c: 'p'}]);
      labCard(api); api.side(labSide(api)); await spin(api, 2000);
    }
  }
});
}
