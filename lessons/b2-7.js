/* หนังสือ 2 · หน้า 07 สั่งงานข้ามเครื่องผ่าน ssh (มุมของโปรแกรมทดสอบ)
   Facts: TestBench/handbook/summary2/p07_ssh.py  (keys and ssh errors are taught in b3-3 / b3-4; here only a reminder)
   Real computation: exit code -> meaning (0 / 1-254 / 255), rsync trailing-slash destination path,
   scp vs rsync files sent on a repeat sync, paramiko read-order rule, a secret scanner over code the learner edits. */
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
const CAB = [[3.6, 8.3, 1.5], [4.3, 8.3, .02], [4.3, 5.4, .02], [7.3, 5.4, .02], [7.3, 3.25, .55]];
const PC_AT = [1.6, 8.6, 3.4], DUT_AT = [10.5, 1.6, 1.2];
const HOME_SRC = k => [56 + k * 42, 500];
const HOME_DST = k => { const [x, y] = I.P(12.6 + k * 1.0, .9, 1.1); return [x, y - 6]; };

/* ---------- terminal (flat, readable) ---------- */
const TM = {x: 14, y: 12, w: 500, lh: 18, n: 11};
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x7t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x7-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
async function tType(api, cmd, out = [], cls = '') {
  const tok = ++tTok, push = l => { TL.push(l); if (TL.length > TM.n) TL.shift(); };
  push({t: '$ ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; push(typeof l === 'string' ? {t: l, c: cls} : l); tRender(api); }
}

/* ---------- right panel (flat window, content per step) ---------- */
const RP = {x: 528, y: 12, w: 498, h: 262};
const win = (title, body, dark) => `<rect class="${dark ? 'x7-wd' : 'x7-wl'}" x="${RP.x}" y="${RP.y}" width="${RP.w}" height="${RP.h}" rx="6"/><rect class="x7-wbar" x="${RP.x}" y="${RP.y}" width="${RP.w}" height="24" rx="6"/><rect class="x7-wbar" x="${RP.x}" y="${RP.y + 14}" width="${RP.w}" height="10"/><text class="x7-wt" x="${RP.x + 12}" y="${RP.y + 17}">${E(title)}</text>${body}`;
const tx = (x, y, s, c = '', extra = '') => `<text class="${c}" x="${x}" y="${y}" ${extra}>${E(s)}</text>`;
function rpExit() {
  const rows = [['0', 'คำสั่งสำเร็จ', 'ok'], ['1 ถึง 254', 'คำสั่งบนบอร์ดทำงานแล้ว fail', 'may'], ['255', 'ssh เองมีปัญหา เช่น สายหลุด', 'bad']];
  let b = tx(RP.x + 16, RP.y + 50, 'ssh คืน exit code ของคำสั่งปลายทาง', 'x7-h');
  rows.forEach(([a, m, c], i) => {
    const y = RP.y + 68 + i * 44;
    b += `<rect class="x7-row ${c}" id="x7rc${i}" x="${RP.x + 14}" y="${y}" width="${RP.w - 28}" height="36" rx="4"/>` + tx(RP.x + 28, y + 24, a, 'x7-code ' + c) + tx(RP.x + 150, y + 24, m, 'x7-b');
  });
  b += tx(RP.x + 16, RP.y + 218, 'ใช้เลขนี้แยก "บอร์ด fail" ออกจาก "สายหลุด"', 'x7-n');
  b += tx(RP.x + 16, RP.y + 242, 'ที่อยู่ 10.0.0.5 และชื่อเครื่องเป็นตัวอย่าง', 'x7-s');
  return win('exit code บอกอะไร', b);
}
function rpSync() {
  let b = tx(RP.x + 16, RP.y + 48, 'ต้นทางบน PC: logs/ มี a.csv b.csv c.csv', 'x7-b');
  b += `<rect class="x7-cmd" id="x7s0" x="${RP.x + 14}" y="${RP.y + 60}" width="${RP.w - 28}" height="30" rx="4"/>` + tx(RP.x + 24, RP.y + 80, 'rsync -av logs/  box:/data/', 'x7-code w', 'style="white-space:pre"');
  b += tx(RP.x + 24, RP.y + 112, '-> /data/a.csv  (ก๊อปของข้างใน)', 'x7-code ok', 'id="x7s0r"');
  b += `<rect class="x7-cmd" id="x7s1" x="${RP.x + 14}" y="${RP.y + 124}" width="${RP.w - 28}" height="30" rx="4"/>` + tx(RP.x + 24, RP.y + 144, 'rsync -av logs   box:/data/', 'x7-code w', 'style="white-space:pre"');
  b += tx(RP.x + 24, RP.y + 176, '-> /data/logs/a.csv  (ก๊อปทั้งโฟลเดอร์)', 'x7-code may', 'id="x7s1r"');
  b += `<circle class="x7-ring" id="x7slash" cx="${RP.x + 129}" cy="${RP.y + 75}" r="10"/>`;
  b += tx(RP.x + 16, RP.y + 210, 'ไม่แน่ใจให้เติม -n ดูก่อนว่าจะก๊อปอะไร โดยยังไม่ก๊อปจริง', 'x7-n');
  b += tx(RP.x + 16, RP.y + 236, 'พอร์ต 2222:  scp -P 2222   rsync -e \'ssh -p 2222\'', 'x7-code', 'id="x7port" style="white-space:pre"');
  return win('เครื่องหมาย / ท้ายต้นทางของ rsync', b);
}
const PYL = [
  ['import os, paramiko', ''],
  ["HOST = os.environ['DUT_HOST']", '# ตัวอย่าง'],
  ["KEY = os.path.expanduser('~/.ssh/id_ed25519')", ''],
  ['with paramiko.SSHClient() as cli:', ''],
  ['    cli.load_system_host_keys()', '# known_hosts'],
  ["    cli.connect(HOST, username='admin',", ''],
  ['                key_filename=KEY, timeout=10)', ''],
  ["    _, stdout, stderr = cli.exec_command('uname -a')", ''],
  ['    out = stdout.read().decode()', '# อ่านให้หมดก่อน'],
  ['    rc = stdout.channel.recv_exit_status()', ''],
  ['    if rc != 0:', ''],
  ["        raise RuntimeError(f'rc={rc}')", ''],
  ['    sftp = cli.open_sftp()', ''],
  ["    sftp.get('/var/log/test.log', 'test.log')", ''],
  ['    sftp.close()', '']];
function rpCode() {
  let b = `<rect class="x7-cur" id="x7cur" x="${RP.x + 4}" y="${RP.y + 30}" width="${RP.w - 8}" height="15" opacity="0"/>`;
  PYL.forEach(([c, m], i) => { const y = RP.y + 42 + i * 14.6; b += `<text class="x7-py" x="${RP.x + 34}" y="${y}">${E(c)}${m ? `<tspan class="x7-cm">  ${E(m)}</tspan>` : ''}</text><text class="x7-ln" x="${RP.x + 24}" y="${y}" text-anchor="end">${i + 1}</text>`; });
  return win('pull_log.py  (ตัวอย่าง)', b, true);
}
function rpSecret() {
  let b = `<rect class="x7-bad" x="${RP.x + 14}" y="${RP.y + 36}" width="${RP.w - 28}" height="30" rx="4"/>` + tx(RP.x + 24, RP.y + 56, "cli.connect(h, password='1234')", 'x7-code r');
  b += `<line class="x7-strike" id="x7strike" x1="${RP.x + 20}" y1="${RP.y + 52}" x2="${RP.x + 20}" y2="${RP.y + 52}"/>`;
  b += `<g id="x7push" opacity=".25"><rect class="x7-git" x="${RP.x + 180}" y="${RP.y + 80}" width="120" height="30" rx="6"/>` + tx(RP.x + 240, RP.y + 100, 'git push', 'x7-code', 'text-anchor="middle"') + '</g>';
  for (let i = 0; i < 5; i++) { const cx = RP.x + 70 + i * 90; b += `<g class="x7-man" id="x7man${i}" opacity="0"><circle cx="${cx}" cy="${RP.y + 136}" r="10"/><path d="M${cx - 14} ${RP.y + 162} q14 -18 28 0"/></g>`; }
  b += tx(RP.x + 16, RP.y + 190, 'ทุกคนที่เปิด repo เห็นรหัส และลบออกจากประวัติได้ยาก', 'x7-n r');
  b += `<g id="x7good" opacity=".25"><rect class="x7-okb" x="${RP.x + 14}" y="${RP.y + 204}" width="${RP.w - 28}" height="44" rx="4"/>` + tx(RP.x + 24, RP.y + 222, 'ใช้กุญแจแทนรหัส ถ้าจำเป็นต้องมีรหัส', 'x7-b') + tx(RP.x + 24, RP.y + 241, 'ให้อ่านจากตัวแปรหรือไฟล์ที่ไม่ขึ้น git', 'x7-b') + '</g>';
  return win('ห้ามเขียนรหัสผ่านในโค้ด', b);
}
const RPS = [rpExit, rpSync, rpCode, rpSecret];
function rpSet(api, k) { const g = api.q('#x7rp'); if (g) g.innerHTML = (typeof k === 'number' ? RPS[k] : k)(); }
function lbls(api, srcT, dst) { const a = api.q('#x7lsrc'), b = api.q('#x7ldst'); if (a) { a.textContent = srcT; } if (b) b.setAttribute('opacity', dst ? 1 : 0); }
const rcHot = (api, i) => api.qa('#x7rp .x7-row').forEach((e, j) => e.classList.toggle('on', j === i));
function codeLine(api, i) { const c = api.q('#x7cur'); if (!c) return; c.setAttribute('opacity', i < 0 ? 0 : 1); if (i >= 0) c.setAttribute('y', (RP.y + 31 + i * 14.6).toFixed(1)); }

/* ---------- moving things ---------- */
const M = {link: true, cut: false, hang: false};
let ph = 0, nDot = 0, blink = 0;
function dot(api, pt, cls) { const e = api.q('#x7d' + nDot++); if (!e) return; e.setAttribute('class', 'x7-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .00035; nDot = 0; blink += dt;
  const S = P3(CAB);
  if (M.link && !M.cut) { for (let j = 0; j < 3; j++) { dot(api, ptAt(S, (ph + j / 3) % 1), 'y'); dot(api, ptAt(S, 1 - (ph * 1.15 + j / 3 + .17) % 1), 'g'); } }
  if (M.cut) { for (let j = 0; j < 2; j++) dot(api, ptAt(S, Math.min(.86, (ph * 1.3 + j / 2) % 1)), 'r'); }
  for (let i = nDot; i < 8; i++) { const e = api.q('#x7d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x7-dot'); }
  const on = !M.cut && (Math.floor(blink / 180) % 3 !== 0);
  api.q('#x7led')?.setAttribute('class', 'x7-led ' + (M.cut ? 'off' : on ? '' : 'dim'));
  const cur = api.q('#x7caret'); if (cur) cur.setAttribute('opacity', Math.floor(blink / 450) % 2 ? 0 : 1);
  if (M.hang) { const h = api.q('#x7hang'); if (h) h.setAttribute('opacity', .4 + .4 * Math.sin(blink / 200)); }
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x7-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function cut(api, out) { M.cut = out; const g = api.q('#x7plug'); if (g) g.style.transform = out ? 'translate(-30px,26px)' : ''; }
function pkt(api, n, dir, cls, label) { // one labelled packet along the cable
  const g = api.q('#x7pk' + n); if (!g) return Promise.resolve();
  g.setAttribute('class', 'x7-pk ' + cls); g.querySelector('text').textContent = label || '';
  const S = P3(CAB), pts = dir > 0 ? S : [...S].reverse();
  return api.along(g, pts, 1700).then(() => g.setAttribute('class', 'x7-pk'));
}
function filesHome(api, where = ['s', 's', 's']) { for (let k = 0; k < 3; k++) { const g = api.q('#x7f' + k); if (!g) continue; api.at(g, where[k] === 's' ? HOME_SRC(k) : HOME_DST(k)); g.setAttribute('opacity', where[k] === 'x' ? 0 : 1); } }
function fileGo(api, k, dir, ms = 1500) {
  const g = api.q('#x7f' + k); if (!g) return Promise.resolve();
  g.setAttribute('opacity', 1);
  const S = P3(CAB), a = dir > 0 ? HOME_SRC(k) : HOME_DST(k), b = dir > 0 ? HOME_DST(k) : HOME_SRC(k);
  const pts = dir > 0 ? [a, S[0], ...S.slice(1), b] : [a, ...[...S].reverse(), b];
  return api.along(g, pts, ms);
}
function logFile(api, name, dir = -1) { // test.log glyph that travels board -> PC
  const g = api.q('#x7lg'); if (!g) return Promise.resolve();
  g.setAttribute('opacity', 1);
  const S = P3(CAB), a = HOME_DST(1), b = HOME_SRC(1);
  g.querySelector('text').textContent = name;
  return api.along(g, dir < 0 ? [a, ...[...S].reverse(), b] : [b, ...S, a], 1800);
}

/* ---------- step cards ---------- */
const rcMean = n => n === 0 ? ['สำเร็จ', 'ok', 'คำสั่งบนบอร์ดทำงานจบและสำเร็จ อ่านผลต่อได้'] : n >= 1 && n <= 254 ? ['คำสั่งบนบอร์ด fail', 'may', 'ssh ต่อได้ และคำสั่งได้รันแล้ว แต่ไม่สำเร็จ จึงเป็นเรื่องของบอร์ดหรือคำสั่ง'] : n === 255 ? ['ssh เองมีปัญหา', 'bad', 'ยังไม่ได้รันคำสั่งบนบอร์ดเลย ให้ดูสาย เครือข่าย และบอร์ดว่าบูตแล้วหรือยัง ก่อนตัดสินบอร์ด'] : null;
let rcIn = '0';
function cardExit(api) {
  const n = /^\d{1,3}$/.test(rcIn.trim()) ? +rcIn.trim() : NaN, m = rcMean(n);
  api.cardA('exit code นี้แปลว่าอะไร', 'พิมพ์เลข หรือกดลองสามแบบ', `<div class="defs"><button data-r="ok">สั่ง uname -a</button><button data-r="fail">สั่ง test -f ไฟล์ที่ไม่มี</button><button data-r="cut">ถอดสาย LAN แล้วสั่ง</button></div>
   <label class="sl">echo $? ได้ <input id="x7rc" class="x7-in" value="${E(rcIn)}" inputmode="numeric" autocomplete="off" maxlength="3"> ${m ? api.res(m[0], m[1]) : api.res('ใส่เลข 0 ถึง 255', 'may')}</label>
   <p class="defnote">${m ? E(m[2]) : 'exit code เป็นเลขตั้งแต่ 0 ถึง 255'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x7rc') return; rcIn = e.target.value; const pos = e.target.selectionStart; cardExit(api); const el = document.getElementById('x7rc'); el.focus(); el.setSelectionRange(pos, pos); const v = +rcIn; rcHot(api, v === 0 ? 0 : v >= 1 && v <= 254 ? 1 : v === 255 ? 2 : -1); };
  api.A.onclick = e => { const b = e.target.closest('[data-r]'); if (b) fire(runExit(api, b.dataset.r)); };
}
async function runExit(api, r) {
  cut(api, r === 'cut'); M.link = r !== 'cut';
  const cmd = r === 'ok' ? "ssh admin@10.0.0.5 'uname -a'" : r === 'fail' ? "ssh admin@10.0.0.5 'test -f /var/log/test.log'" : "ssh admin@10.0.0.5 'uname -a'";
  const out = r === 'ok' ? ['Linux dut 5.10.0 aarch64 GNU/Linux   # ตัวอย่าง'] : r === 'cut' ? [{t: 'ssh: connect to host 10.0.0.5 port 22:', c: 'r'}, {t: '     Connection timed out', c: 'r'}] : [];
  const n = r === 'ok' ? 0 : r === 'fail' ? 1 : 255;
  fire(pkt(api, 0, 1, 'y', 'cmd'));
  await tType(api, cmd, out);
  if (r !== 'cut') await pkt(api, 1, -1, 'a', 'rc ' + n);
  await tType(api, 'echo $?', [{t: String(n), c: n === 0 ? 'g' : n === 255 ? 'r' : 'a'}]);
  rcHot(api, n === 0 ? 0 : n === 255 ? 2 : 1); rcIn = String(n); cardExit(api);
  api.log([E(cmd.replace('ssh admin@10.0.0.5 ', '')), String(n), api.res(rcMean(n)[0], rcMean(n)[1])], n === 255 ? 'bad' : '');
}
let sy = {slash: true, n: false, port: 22, tool: 'rsync'};
function cardSync(api) {
  const t = sy.tool === 'rsync', src = sy.slash ? 'logs/' : 'logs', p = sy.port === 2222;
  const cmd = t ? `rsync -av${sy.n ? 'n' : ''}z ${p ? "-e 'ssh -p 2222' " : ''}${src} admin@10.0.0.5:/data/` : `scp -r ${p ? '-P 2222 ' : ''}${src} admin@10.0.0.5:/data/`;
  const dest = t ? (sy.slash ? '/data/a.csv, /data/b.csv, /data/c.csv' : '/data/logs/a.csv, /data/logs/b.csv, /data/logs/c.csv') : '/data/logs/ ทั้งโฟลเดอร์';
  const btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(sy[k]) === String(v)}">${s}</button>`;
  api.cardA('ประกอบคำสั่งก๊อปโฟลเดอร์ log', 'กดเปลี่ยนแล้วดูผล', `<div class="defs">${btn('tool', 'rsync', 'rsync')}${btn('tool', 'scp', 'scp')}${t ? btn('slash', true, 'logs/ มีทับ') + btn('slash', false, 'logs ไม่มีทับ') + btn('n', true, 'ใส่ -n ลองก่อน') + btn('n', false, 'ก๊อปจริง') : ''}${btn('port', 22, 'พอร์ต 22')}${btn('port', 2222, 'พอร์ต 2222')}</div>
   <p class="defnote"><code>${E(cmd)}</code><br>${t && sy.n ? api.res('ยังไม่ก๊อปจริง', 'done') + ' rsync แค่แสดงว่าจะก๊อปอะไรบ้าง' : `ไฟล์ไปอยู่ที่ <b>${E(dest)}</b>`}${t ? '' : '<br>scp ใช้ <code>-r</code> ก๊อปโฟลเดอร์ และส่งทั้งไฟล์ทุกครั้ง'}${p ? `<br>${t ? 'rsync ระบุพอร์ตผ่าน <code>-e \'ssh -p 2222\'</code>' : 'scp ใช้ <code>-P</code> ตัวใหญ่ ถ้าเขียน <code>-p</code> ตัวเล็กจะกลายเป็นเก็บเวลาไฟล์ ไม่ใช่พอร์ต'}` : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; sy[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; cardSync(api); syncHot(api); };
}
function syncHot(api) {
  api.q('#x7s0')?.classList.toggle('on', sy.tool === 'rsync' && sy.slash); api.q('#x7s1')?.classList.toggle('on', sy.tool === 'rsync' && !sy.slash);
  api.q('#x7port')?.classList.toggle('hot', sy.port === 2222);
}
let rd = {order: 'read', size: 'short', err: false, merge: false};
const rdResult = () => {
  if (rd.order === 'rc' && rd.size === 'long') return ['ค้างได้', 'bad', 'เรียก recv_exit_status() ก่อนอ่านผลยาว ๆ คู่มือ paramiko เตือนว่าโปรแกรมค้างได้ ให้อ่าน stdout ให้หมดก่อน'];
  if (rd.err && !rd.merge) return ['ค้างได้', 'bad', 'ปลายทางเขียน stderr เยอะ การอ่าน stdout ให้หมดก่อนก็ค้างได้ ให้รวมเป็นทางเดียวด้วย 2>&1'];
  return ['จบปกติ', 'ok', rd.merge ? 'รวม stderr เข้า stdout ด้วย 2>&1 แล้ว อ่านทางเดียวจนหมด แล้วค่อยถาม exit code' : 'อ่าน stdout จนหมดแล้วค่อยถาม exit code ตามลำดับที่หน้า 07 แนะนำ'];
};
function cardRead(api) {
  const [r, c, why] = rdResult(), btn = (k, v, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(rd[k]) === String(v)}">${s}</button>`;
  const cmd = `exec_command('uname -a${rd.merge ? ' 2>&1' : ''}')`;
  api.cardA('ลำดับการอ่านผลใน paramiko', 'กดเปลี่ยนแล้วดูผล', `<div class="defs">${btn('order', 'read', 'อ่าน stdout ก่อน แล้วถาม rc')}${btn('order', 'rc', 'ถาม rc ก่อน แล้วอ่าน')}</div>
   <div class="defs" style="padding-top:0">${btn('size', 'short', 'ผลสั้น')}${btn('size', 'long', 'ผลยาวมาก')}${btn('err', false, 'stderr น้อย')}${btn('err', true, 'stderr เยอะ')}${btn('merge', true, 'รวมด้วย 2>&1')}</div>
   <p class="defnote"><code>${E(cmd)}</code><br>${api.res(r, c)} ${E(why)}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const v = b.dataset.v; if (b.dataset.k === 'merge') rd.merge = !rd.merge; else rd[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; cardRead(api); M.hang = rdResult()[1] === 'bad'; api.q('#x7hang')?.setAttribute('opacity', M.hang ? .7 : 0); readB(api); };
}
let src = "cli.connect('10.0.0.5', username='admin',\n            password='1234')";
function scan(s) {
  const f = [];
  if (/password\s*=\s*['"][^'"]+['"]/.test(s)) f.push(['bad', 'มีรหัสผ่านเขียนไว้ในโค้ด ทุกคนที่เปิด repo จะเห็น']);
  if (/AutoAddPolicy/.test(s)) f.push(['may', 'AutoAddPolicy เชื่อทุกเครื่องตั้งแต่ครั้งแรก ถามพี่ก่อนใช้']);
  if (/connect\s*\(/.test(s) && !/timeout\s*=/.test(s)) f.push(['may', 'connect ไม่มี timeout ถ้าบอร์ดไม่บูต โปรแกรมจะรอนาน']);
  if (/key_filename\s*=/.test(s)) f.push(['ok', 'ใช้ไฟล์กุญแจแทนรหัส']);
  if (/os\.environ/.test(s)) f.push(['ok', 'อ่านค่าจากตัวแปรแวดล้อม ไม่ได้ฝังในโค้ด']);
  return f;
}
function cardScan(api) {
  const f = scan(src), bad = f.some(x => x[0] !== 'ok');
  api.cardA('ตรวจโค้ดก่อน commit', 'แก้โค้ดในกล่องได้', `<div class="x7-ta"><textarea id="x7src" spellcheck="false" rows="4">${E(src)}</textarea></div>
   <div class="defs" style="padding-top:6px"><button id="x7fix">แก้ให้ถูกแบบหน้า 07</button><button id="x7bad">กลับไปแบบเสีย</button></div>
   <ul class="x7-ck">${f.map(([c, t]) => `<li>${api.res(c === 'ok' ? 'ดี' : c === 'bad' ? 'ห้าม' : 'ระวัง', c)} ${E(t)}</li>`).join('') || '<li>ยังไม่เห็นการ connect</li>'}</ul>
   <p class="defnote">${bad ? 'ยังไม่ควร commit โค้ดนี้' : f.length ? 'ไม่พบรหัสผ่านหรือจุดเสี่ยงในโค้ดนี้' : ''}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x7src') return; src = e.target.value; const pos = e.target.selectionStart; cardScan(api); const el = document.getElementById('x7src'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => {
    if (e.target.closest('#x7fix')) src = "HOST = os.environ['DUT_HOST']\ncli.connect(HOST, username='admin',\n            key_filename=KEY, timeout=10)";
    else if (e.target.closest('#x7bad')) src = "cli.connect('10.0.0.5', username='admin',\n            password='1234')";
    else return;
    cardScan(api);
  };
}
const CARDS = [cardExit, cardSync, cardRead, cardScan];

/* ---------- card B ---------- */
const exitB = api => api.cardB('ผลที่ได้จากแต่ละคำสั่ง', 'ค่าตัวอย่าง', api.logTable(['คำสั่งบนบอร์ด', 'rc', 'แปลว่า'], 'ยังไม่ได้สั่ง'));
let rounds = [];
function syncB(api) {
  api.cardB('ซิงก์ซ้ำ ส่งกี่ไฟล์', 'ขนาดไฟล์ตัวอย่าง', `<div class="mes"><table><thead><tr><th>รอบ</th><th>เปลี่ยน</th><th>scp ส่ง</th><th>rsync ส่ง</th></tr></thead><tbody>${rounds.map(r => `<tr class="new"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><b>${r[3]}</b></td></tr>`).join('') || '<tr class="empty"><td colspan="4">ยังไม่ได้ซิงก์</td></tr>'}</tbody></table></div>`);
}
let got = {out: '', rc: '', file: ''};
function readB(api) {
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, [r, c] = rdResult();
  api.cardB('ค่าที่ Python ได้', 'ค่าตัวอย่าง', `<div class="mes"><table><tbody>${row('out', got.out ? `<code>${E(got.out)}</code>` : '-')}${row('rc', got.rc !== '' ? `<code>${got.rc}</code>` : '-')}${row('ไฟล์', got.file ? `<code>${E(got.file)}</code>` : '-')}${row('ลำดับที่เลือก', api.res(r, c))}</tbody></table></div>`);
}
let seen = 0;
const seenB = api => api.cardB('คนที่เห็นรหัส 1234', 'หลัง git push', `<div class="mes"><table><tbody><tr><td>คน</td><td><b class="big">${seen}</b> ${seen ? 'คนเปิด repo แล้วเห็นรหัสนี้' : 'ยังไม่มีใครเห็น'}</td></tr><tr><td>ลบได้ไหม</td><td>${seen ? 'ยาก เพราะรหัสค้างอยู่ในประวัติของ git' : '-'}</td></tr></tbody></table></div>`);

/* ---------- cues ---------- */
const CUE = [
  [a => { hp(a, ['x7hpc', 'x7hdut']); M.link = true; chipAt(a, CAB[2], -60, 40, 'PC สถานีต่อ LAN ไปหาบอร์ดที่รัน Linux'); },
   a => { hp(a, ['x7hpc']); fire(pkt(a, 0, 1, 'y', 'uname -a')); fire(tType(a, "ssh admin@10.0.0.5 'uname -a'")); chipAt(a, PC_AT, -40, -30, 'ใส่คำสั่งต่อท้าย ssh บอร์ดรันแทนการเปิด shell'); },
   a => { hp(a, ['x7hdut']); fire(pkt(a, 1, -1, 'g', 'ผลลัพธ์').then(() => { TL.push({t: 'Linux dut 5.10.0 aarch64 GNU/Linux   # ตัวอย่าง'}); tRender(a); })); chipAt(a, DUT_AT, -80, -50, 'ข้อความผลลัพธ์วิ่งกลับมาทางสายเดิม'); },
   a => { fire(pkt(a, 2, -1, 'a', 'rc 0')); fire(tType(a, 'echo $?', [{t: '0', c: 'g'}])); rcHot(a, 0); a.log(['uname -a', '0', a.res('สำเร็จ', 'ok')]); chipAt(a, PC_AT, -40, -30, 'exit code 0 = สำเร็จ'); },
   a => { fire((async () => { await tType(a, "ssh admin@10.0.0.5 'test -f /var/log/test.log'"); await pkt(a, 2, -1, 'a', 'rc 1'); await tType(a, 'echo $?', [{t: '1', c: 'a'}]); })()); fire(pkt(a, 0, 1, 'y', 'test -f')); rcHot(a, 1); a.log(['test -f /var/log/test.log', '1', a.res('คำสั่งบนบอร์ด fail', 'may')], ''); chipAt(a, DUT_AT, -80, -50, 'ไม่มีไฟล์: คำสั่งได้รันแต่ fail ได้ 1', 'may'); },
   a => { cut(a, true); hp(a, ['x7hcab']); fire((async () => { await tType(a, "ssh admin@10.0.0.5 'uname -a'", [{t: 'ssh: connect to host 10.0.0.5 port 22:', c: 'r'}, {t: '     Connection timed out', c: 'r'}]); await tType(a, 'echo $?', [{t: '255', c: 'r'}]); })()); rcHot(a, 2); a.log(['uname -a (สายหลุด)', '255', a.res('ssh เองมีปัญหา', 'bad')], 'bad'); chipAt(a, CAB[3], -60, 30, 'สายหลุด: ssh ต่อไม่ได้ คืน 255', 'bad'); },
   a => { fire((async () => { for (const i of [1, 2, 1, 2]) { rcHot(a, i); await a.sleep(700); } })()); chipAt(a, CAB[2], -80, 40, '1 ถึง 254 = บอร์ด fail   255 = สายหรือ ssh', 'may'); },
   a => { cut(a, false); hp(a, []); rcHot(a, -1); chipAt(a, CAB[2], -80, 40, 'เช็ก exit code ทุกคำสั่ง'); }],
  [a => { hp(a, ['x7hpc', 'x7hdut']); chipAt(a, CAB[2], -60, 40, 'ก๊อปไฟล์ข้ามเครื่อง: scp และ rsync'); },
   a => { fire(tType(a, 'scp admin@10.0.0.5:/var/log/test.log .')); fire(logFile(a, 'test.log', -1)); hp(a, ['x7hdut']); chipAt(a, DUT_AT, -80, -50, 'scp: ก๊อปไฟล์ทีละครั้ง ส่งทั้งไฟล์'); },
   a => { a.q('#x7lg')?.setAttribute('opacity', 0); filesHome(a, ['s', 's', 's']); fire(tType(a, 'rsync -avz logs/ admin@10.0.0.5:/data/', ['a.csv', 'b.csv', 'c.csv'])); fire((async () => { for (let k = 0; k < 3; k++) { fire(fileGo(a, k, 1)); await a.sleep(450); } })()); rounds = [['1', 'ไฟล์ใหม่ 3 ไฟล์', '3 ไฟล์', '3 ไฟล์']]; syncB(a); hp(a, ['x7hpc']); chipAt(a, PC_AT, -40, -30, 'rsync รอบแรก: ส่งครบสามไฟล์'); },
   a => { filesHome(a, ['d', 'd', 's']); a.q('#x7f2 text').textContent = 'c.csv *'; fire(tType(a, 'rsync -avz logs/ admin@10.0.0.5:/data/', ['c.csv'])); fire(fileGo(a, 2, 1)); rounds.push(['2', 'c.csv เพิ่มบรรทัด', '3 ไฟล์ทั้งหมด', 'ส่วนที่ต่างของ c.csv']); syncB(a); chipAt(a, PC_AT, -40, -30, 'รอบสอง: rsync ส่งเฉพาะส่วนที่ต่าง'); },
   a => { fire((async () => { for (const s of [true, false, true, false]) { sy.slash = s; syncHot(a); a.q('#x7slash')?.classList.toggle('on', s); await a.sleep(900); } sy.slash = true; syncHot(a); cardSync(a); })()); chipAt(a, CAB[2], -80, 40, 'logs/ = ของข้างใน   logs = ทั้งโฟลเดอร์', 'may'); },
   a => { sy.n = true; cardSync(a); fire(tType(a, 'rsync -avn logs/ admin@10.0.0.5:/data/', ['c.csv', '(dry run: ยังไม่ก๊อปจริง)'])); chipAt(a, PC_AT, -40, -30, '-n: ดูก่อนว่าจะก๊อปอะไร'); },
   a => { sy.n = false; sy.port = 2222; cardSync(a); syncHot(a); fire(tType(a, 'scp -P 2222 admin@10.0.0.5:/var/log/test.log .')); chipAt(a, DUT_AT, -120, -50, 'พอร์ตใช้ -P ตัวใหญ่ -p ตัวเล็กคือเก็บเวลาไฟล์', 'may'); },
   a => { sy.port = 22; cardSync(a); syncHot(a); hp(a, []); chipAt(a, CAB[2], -80, 40, 'ครั้งเดียวใช้ scp ซิงก์ประจำใช้ rsync'); }],
  [a => { codeLine(a, 0); hp(a, ['x7hpc']); chipAt(a, PC_AT, -40, -30, 'Python สั่ง ssh แทนเราด้วย paramiko'); tSet(a, [{t: '$ python3 pull_log.py', c: 'p'}]); },
   a => { fire((async () => { for (const i of [1, 2]) { codeLine(a, i); await a.sleep(1400); } })()); chipAt(a, PC_AT, -40, -30, 'ที่อยู่จากตัวแปร กุญแจจากไฟล์ ไม่มีรหัสในโค้ด'); },
   a => { fire((async () => { for (const i of [3, 4, 5, 6]) { codeLine(a, i); await a.sleep(900); } })()); fire(pkt(a, 0, 1, 'y', 'connect')); hp(a, ['x7hdut']); chipAt(a, DUT_AT, -80, -50, 'connect มี timeout=10 ไม่รอนาน'); },
   a => { codeLine(a, 7); fire(pkt(a, 0, 1, 'y', 'uname -a')); fire((async () => { await a.sleep(1600); codeLine(a, 8); await pkt(a, 1, -1, 'g', 'stdout'); got.out = 'Linux dut 5.10.0 aarch64'; readB(a); })()); chipAt(a, DUT_AT, -80, -50, 'อ่าน stdout ให้หมดก่อน'); },
   a => { codeLine(a, 9); fire(pkt(a, 2, -1, 'a', 'rc 0').then(() => { got.rc = '0'; readB(a); codeLine(a, 10); })); chipAt(a, PC_AT, -40, -30, 'แล้วค่อยถาม exit code'); },
   a => { rd.order = 'rc'; rd.size = 'long'; cardRead(a); M.hang = true; readB(a); chipAt(a, PC_AT, -40, -30, 'ถาม rc ก่อนอ่านผลยาว = ค้างได้', 'bad'); fire((async () => { await a.sleep(3200); rd.order = 'read'; rd.size = 'short'; rd.err = true; rd.merge = false; cardRead(a); readB(a); await a.sleep(3200); rd.merge = true; cardRead(a); M.hang = false; a.q('#x7hang')?.setAttribute('opacity', 0); readB(a); })()); },
   a => { M.hang = false; a.q('#x7hang')?.setAttribute('opacity', 0); codeLine(a, 12); fire((async () => { await a.sleep(900); codeLine(a, 13); await logFile(a, 'test.log', -1); got.file = 'test.log'; readB(a); codeLine(a, 14); })()); chipAt(a, DUT_AT, -80, -50, 'open_sftp ดึงไฟล์กลับมา'); },
   a => { codeLine(a, 4); hp(a, ['x7hdut']); chipAt(a, DUT_AT, -120, -50, 'AutoAddPolicy เชื่อทุกเครื่อง ถามพี่ก่อน', 'may'); }],
  [a => { hp(a, ['x7hpc']); chipAt(a, PC_AT, -40, -30, "password='1234' อยู่ในโค้ด", 'bad'); },
   a => { a.q('#x7push')?.setAttribute('opacity', 1); fire(tType(a, 'git push', ['To repo  main -> main   # ตัวอย่าง'])); fire((async () => { for (let i = 0; i < 5; i++) { await a.sleep(700); a.q('#x7man' + i)?.setAttribute('opacity', 1); seen = i + 1; seenB(a); } })()); chipAt(a, PC_AT, -40, -30, 'ขึ้น repo แล้วทุกคนเห็นรหัส', 'bad'); },
   a => { chipAt(a, PC_AT, -40, -30, 'ลบทีหลังก็ยังค้างในประวัติ git', 'bad'); fire(a.tween(1600, e => { const l = a.q('#x7strike'); if (l) l.setAttribute('x2', (RP.x + 20 + e * 300).toFixed(1)); })); },
   a => { fire(tType(a, 'ls -l ~/.ssh/', ['-rw------- id_ed25519        # อ่านได้แค่เจ้าของ', '-rw-r--r-- id_ed25519.pub    # แจกได้'])); a.q('#x7good')?.setAttribute('opacity', 1); chipAt(a, PC_AT, -40, -30, 'ใช้กุญแจแทนรหัส'); },
   a => { fire(tType(a, "export DUT_HOST=10.0.0.5   # ตัวอย่าง")); src = "HOST = os.environ['DUT_HOST']\ncli.connect(HOST, username='admin',\n            key_filename=KEY, timeout=10)"; cardScan(a); chipAt(a, PC_AT, -40, -30, 'รหัสหรือค่าลับอ่านจากตัวแปรหรือไฟล์ที่ไม่ขึ้น git'); },
   a => { chipAt(a, PC_AT, -40, -30, 'กุญแจลับหลุดในแชต = ต้องทำกุญแจใหม่', 'bad'); },
   a => { hp(a, ['x7hdut']); fire(pkt(a, 1, -1, 'a', 'host key')); chipAt(a, DUT_AT, -120, -50, 'host key ไม่ตรง: ssh เตือน อย่าลบเอง ถามพี่', 'may'); },
   a => { hp(a, []); src = "cli.connect('10.0.0.5', username='admin',\n            password='1234')"; cardScan(a); chipAt(a, PC_AT, -40, -30, 'ลองแก้โค้ดในการ์ดด้านล่าง'); }]
];

/* ---------- lab ---------- */
const CASES = [
  {id: 'ok', port: 22, out: [], rc: 0},
  {id: 'ok', port: 2222, out: [], rc: 0},
  {id: 'fail', port: 22, out: [], rc: 1},
  {id: 'cut', port: 22, out: [{t: 'ssh: connect to host 10.0.0.5 port 22:', c: 'r'}, {t: '     Connection timed out', c: 'r'}], rc: 255},
  {id: 'cut', port: 2222, out: [{t: 'ssh: connect to host 10.0.0.5 port 2222:', c: 'r'}, {t: '     Connection timed out', c: 'r'}], rc: 255}];
const VERD = [['ok', 'สำเร็จ มีไฟล์ log ให้ดึงกลับมา'], ['fail', 'ssh ต่อได้ แต่คำสั่งบนบอร์ด fail'], ['cut', 'ssh เองต่อไม่ได้ ดูสายก่อน อย่าตัดสินบอร์ด']];
const COPY = [['P', 'scp -P {p} admin@10.0.0.5:/var/log/test.log .'], ['p', 'scp -p {p} admin@10.0.0.5:/var/log/test.log .'], ['e', "rsync -av -e 'ssh -p {p}' admin@10.0.0.5:/var/log/test.log ."]];
let LB = {c: -1, ran: false, rc: null, v: -1, cp: -1, busy: false, n: 0, right: 0};
const sshp = c => c.port === 22 ? 'ssh' : `ssh -p ${c.port}`;
async function labRun(api) {
  if (LB.c < 0 || LB.busy) return; LB.busy = true;
  const c = CASES[LB.c];
  try {
    cut(api, c.id === 'cut'); M.link = c.id !== 'cut';
    fire(pkt(api, 0, 1, 'y', 'test -f'));
    await Promise.all([spin(api, 1600), tType(api, `${sshp(c)} admin@10.0.0.5 'test -f /var/log/test.log'`, c.out)]);
    if (c.id !== 'cut') await Promise.all([spin(api, 900), pkt(api, 2, -1, 'a', 'rc ' + c.rc)]);
    await tType(api, 'echo $?', [{t: String(c.rc), c: c.rc === 0 ? 'g' : c.rc === 255 ? 'r' : 'a'}]);
    LB.ran = true; LB.rc = c.rc;
    rcHot(api, c.rc === 0 ? 0 : c.rc === 255 ? 2 : 1);
    api.log([`test -f (พอร์ต ${c.port})`, String(c.rc), api.res(rcMean(c.rc)[0], rcMean(c.rc)[1])], c.rc === 255 ? 'bad' : '');
  } finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
async function labCopy(api, k) {
  if (LB.busy) return; LB.busy = true; LB.cp = k;
  const c = CASES[LB.c], cmd = COPY[k][1].replace('{p}', c.port);
  try {
    await tType(api, cmd, k === 1 ? [{t: '# -p ตัวเล็ก = เก็บเวลาไฟล์ ไม่ใช่พอร์ต', c: 'r'}] : []);
    if (k !== 1) await Promise.all([spin(api, 1800), logFile(api, 'test.log', -1)]);
  } finally { LB.busy = false; }
  labCard(api); api.side(labSide(api));
}
function labCard(api) {
  const c = LB.c >= 0 ? CASES[LB.c] : null, ok = LB.v >= 0 && c && VERD[LB.v][0] === c.id;
  api.cardA('ดึง log จาก DUT', c ? `บอร์ดเปิด ssh ที่พอร์ต ${c.port} (ตัวอย่าง)` : 'กดสุ่มบอร์ดก่อน', `<div class="defs"><button data-a="run" ${!c ? 'disabled' : ''}><code>${E(c ? sshp(c) : 'ssh')} admin@10.0.0.5 'test -f /var/log/test.log'</code></button></div>
   <p class="defnote">ดู exit code แล้วสรุปว่าเกิดอะไรขึ้น</p><div class="defs" style="padding-top:0">${VERD.map(([id, t], k) => `<button data-v="${k}" ${!LB.ran ? 'disabled' : ''} aria-pressed="${LB.v === k}">${t}</button>`).join('')}</div>
   ${ok && c.id === 'ok' ? `<p class="defnote">เลือกคำสั่งดึงไฟล์ที่ถูกพอร์ต</p><div class="defs" style="padding-top:0">${COPY.map(([id, t], k) => `<button data-c="${k}" aria-pressed="${LB.cp === k}"><code>${E(t.replace('{p}', c.port))}</code></button>`).join('')}</div>` : ''}`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-a],[data-v],[data-c]'); if (!b || b.disabled) return;
    if (b.dataset.a) fire(labRun(api));
    else if (b.dataset.v) { LB.v = +b.dataset.v; labCard(api); api.side(labSide(api)); }
    else fire(labCopy(api, +b.dataset.c));
  };
}
function labSide(api) {
  if (LB.c < 0) return '<div class="blk stepc"><h3><i>?</i>ดึง log หลังทดสอบ</h3><p>กด <b>สุ่มบอร์ด</b> แล้วสั่ง ssh ให้บอร์ดเช็กว่ามีไฟล์ log ไหม จากนั้นอ่าน exit code แล้วตัดสินใจ</p></div>';
  const c = CASES[LB.c];
  let res = '';
  if (LB.v >= 0) {
    const ok = VERD[LB.v][0] === c.id;
    const why = {ok: 'exit code 0 แปลว่าคำสั่งบนบอร์ดสำเร็จ จึงมีไฟล์ test.log ให้ดึง', fail: 'exit code 1 อยู่ในช่วง 1 ถึง 254 แปลว่า ssh ต่อได้และคำสั่งได้รันแล้ว แต่ไม่พบไฟล์ เป็นเรื่องฝั่งบอร์ด', cut: 'exit code 255 แปลว่า ssh เองต่อไม่ได้ ยังไม่ได้รันอะไรบนบอร์ดเลย ให้ดูสายและเครือข่ายก่อน'}[c.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'ตอบถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : `ดูเลขที่ echo แสดงอีกครั้ง ได้ ${LB.rc} ซึ่งอยู่ในกลุ่มไหน`}</p></div>`;
  }
  if (LB.cp >= 0) res += `<div class="blk ${LB.cp === 1 ? 'miss' : 'stepc'}"><h3><i>${LB.cp === 1 ? '✕' : '✓'}</i>${LB.cp === 1 ? '-p ตัวเล็กไม่ใช่พอร์ต' : 'ดึงไฟล์ได้'}</h3><p>${LB.cp === 1 ? 'scp ใช้ -p ตัวเล็กเพื่อเก็บเวลาไฟล์ จึงไม่ได้เปลี่ยนพอร์ต ต้องใช้ -P ตัวใหญ่' : LB.cp === 0 ? 'scp ใช้ -P ตัวใหญ่ระบุพอร์ต' : 'rsync ระบุพอร์ตผ่าน -e \'ssh -p ...\''}</p></div>`;
  return `<div class="blk stepc"><h3><i>?</i>บอร์ดตัวนี้เป็นอย่างไร</h3><p>สั่งคำสั่งในการ์ด แล้วเลือกคำตอบจาก exit code</p></div>${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b2-7',
  title: 'สั่งงานข้ามเครื่องผ่าน ssh',
  sub: 'โปรแกรมทดสอบบน PC สถานีสั่งคำสั่งบนบอร์ดที่รัน Linux แล้วดึงไฟล์ log กลับมา จึงต้องอ่าน **exit code** ให้เป็น ก๊อปไฟล์ให้ถูก และ **ไม่มีรหัสผ่านในโค้ด**',
  cap: 'PC สถานีต่อสาย LAN เข้าพอร์ต MGMT ของบอร์ด ที่อยู่ 10.0.0.5 ชื่อผู้ใช้ admin ชื่อไฟล์ และข้อความผลลัพธ์เป็นตัวอย่าง',
  alt: 'PC สถานีบนโต๊ะต่อสาย LAN สีฟ้าไปที่พอร์ต MGMT ของบอร์ด DUT มีเทอร์มินัลด้านซ้ายบนและหน้าต่างอธิบายด้านขวาบน',
  view: [1040, 610],
  css: `
#scene .x7-tb{fill:#1d2328;stroke:#0d1013}#scene .x7-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x7-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x7-tl.p{fill:#9fe3b5!important}#scene .x7-tl.r{fill:#ff8a8a!important}#scene .x7-tl.g{fill:#5fe08f!important}#scene .x7-tl.a{fill:#f4c64e!important}
#scene .x7-wl{fill:#f7f8fa;stroke:#9aa3ad}#scene .x7-wd{fill:#1d2328;stroke:#0d1013}#scene .x7-wbar{fill:#d9dee6}
#scene .x7-wt{font:600 12.5px var(--mono);fill:#2a3038!important}
#scene .x7-h{font:600 14px var(--sans);fill:#1d2328!important}#scene .x7-b{font:500 13.5px var(--sans);fill:#1d2328!important}
#scene .x7-n{font:600 13.5px var(--sans);fill:#a33!important}#scene .x7-n.r{fill:#b42318!important}#scene .x7-s{font:500 12px var(--sans);fill:#5b6570!important}
#scene .x7-code{font:600 13.5px var(--mono);fill:#1d2328!important}#scene .x7-code.ok{fill:#17803d!important}#scene .x7-code.may{fill:#9a5b00!important}#scene .x7-code.bad,#scene .x7-code.r{fill:#b42318!important}#scene .x7-code.w{fill:#f4c64e!important}
#scene .x7-code.hot{fill:#2440c4!important}
#scene .x7-row{fill:#fff;stroke:#c9cfd6;stroke-width:1;transition:fill .25s,stroke .25s}#scene .x7-row.on.ok{fill:#dff3e6;stroke:#17803d;stroke-width:2.4}#scene .x7-row.on.may{fill:#fff1cf;stroke:#c98a00;stroke-width:2.4}#scene .x7-row.on.bad{fill:#fde2e0;stroke:#b42318;stroke-width:2.4}
#scene .x7-cmd{fill:#20262b;stroke:#20262b;stroke-width:2}#scene .x7-cmd.on{stroke:#f0ac18;stroke-width:3}
#scene .x7-ring{fill:none;stroke:#b42318;stroke-width:2.4;opacity:.35;transition:opacity .2s}#scene .x7-ring.on{opacity:1}
#scene .x7-py{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}#scene .x7-cm{fill:#9fe3b5}#scene .x7-ln{font:500 11px var(--mono);fill:#6b7682!important}
#scene .x7-cur{fill:#f0ac18;opacity:.28;transition:y .25s}
#scene .x7-bad{fill:#20262b}#scene .x7-strike{stroke:#e5484d;stroke-width:3}
#scene .x7-git{fill:#fff;stroke:#1d2328;stroke-width:1.6}#scene .x7-okb{fill:#dff3e6;stroke:#17803d;stroke-width:1.4}
#scene .x7-man circle{fill:#fff;stroke:#5b6570;stroke-width:1.8}#scene .x7-man path{fill:none;stroke:#5b6570;stroke-width:1.8}#scene .x7-man{transition:opacity .3s}
#scene #x7push,#scene #x7good{transition:opacity .4s}
#scene .x7-dot{opacity:0}#scene .x7-dot.on{opacity:1}
#scene .x7-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x7-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}#scene .x7-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}
#scene .x7-pk{opacity:0}#scene .x7-pk.y,#scene .x7-pk.g,#scene .x7-pk.a{opacity:1}
#scene .x7-pk rect{stroke-width:1.4}#scene .x7-pk.y rect{fill:#fff3d3;stroke:#c98a00}#scene .x7-pk.g rect{fill:#dff3e6;stroke:#17803d}#scene .x7-pk.a rect{fill:#ffe8c2;stroke:#b45309}
#scene .x7-pk text{font:600 12px var(--mono);fill:#1d2328!important}
#scene .x7-cab{fill:none;stroke:#2f8fd8;stroke-width:3.6;stroke-linejoin:round;stroke-linecap:round}
#scene #x7plug{transition:transform .5s}
#scene .x7-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}#scene .x7-port{fill:#14171a;stroke:#7d848b;stroke-width:1}
#scene .x7-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x7-scrl{stroke:#9fe3b5;stroke-width:1.6;opacity:.85}
#scene .x7-led{fill:#36d46f;stroke:#0c3a1d;stroke-width:.8}#scene .x7-led.dim{fill:#1d6b3a}#scene .x7-led.off{fill:#3a3f45}
#scene .x7-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x7-hl.on{opacity:1}
#scene .x7-lb{font:600 12.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x7-file rect{fill:#fff;stroke:#5b6570;stroke-width:1.4}#scene .x7-file path{fill:#d9dee6;stroke:#5b6570;stroke-width:1}#scene .x7-file text{font:600 11.5px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:3px}
#scene .x7-file.log rect{fill:#fff3d3;stroke:#b45309}
#scene .x7-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene #x7hang{fill:var(--r)}
#scene .nm{font:600 13.5px var(--mono)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
.x7-in{width:84px;height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:600 16px var(--mono);color:var(--ink)}
.x7-ta{padding:12px 16px 0}.x7-ta textarea{width:100%;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px/1.5 var(--mono);padding:8px 10px;resize:vertical}
.x7-ck{margin:0;padding:4px 16px 10px;list-style:none;display:grid;gap:8px;font-size:14px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'สั่งคำสั่งเดียวแล้วอ่าน exit code',
      say: ['บางครั้งเราไม่ต้องเข้าไปพิมพ์ใน shell ของบอร์ด เราแค่อยากให้บอร์ดรันคำสั่งเดียวแล้วส่งผลกลับมา ดูที่ PC สถานีทางซ้ายที่ต่อสาย LAN สีฟ้าไปหาบอร์ดทางขวา',
        'วิธีทำคือใส่คำสั่งต่อท้าย ssh เช่น ssh admin@10.0.0.5 แล้วตามด้วย uname -a ในเครื่องหมายคำพูด บอร์ดจะรันคำสั่งนั้นแทนการเปิด shell ให้เรา ดูกล่องสีเหลืองที่วิ่งไปตามสาย',
        'ข้อความผลลัพธ์วิ่งกลับมาทางสายเดิม แล้วไปโผล่บนจอเทอร์มินัลทางซ้ายบน ดูบรรทัดที่ขึ้นต้นด้วยคำว่า Linux',
        'สิ่งที่สำคัญกว่าข้อความคือ exit code ซึ่ง ssh ส่งต่อมาจากคำสั่งปลายทาง เราดูได้ด้วยคำสั่ง echo ตามด้วยดอลลาร์และเครื่องหมายคำถาม ตอนนี้ได้ 0 แปลว่าสำเร็จ ดูแถวสีเขียวในหน้าต่างทางขวา',
        'ถ้าคำสั่งบนบอร์ดได้รันแล้วแต่ไม่สำเร็จ เช่นสั่ง test -f เพื่อเช็กว่ามีไฟล์ log ไหม แล้วไฟล์ไม่มี exit code จะเป็นเลขตั้งแต่ 1 ถึง 254 ในตัวอย่างนี้ได้ 1',
        'แต่ถ้าสายหลุดหรือ ssh ต่อไปไม่ถึง ssh เองจะคืนเลข 255 ดูสายที่หลุดออกจากพอร์ต MGMT และข้อความ Connection timed out บนจอ',
        'เลข 255 นี่เองที่ทำให้โปรแกรมทดสอบแยกได้ว่าบอร์ด fail จริง หรือแค่สายหลุด ถ้าไม่แยกสองกรณีนี้ออกจากกัน เราจะตัดสินบอร์ดผิด',
        'จำไว้ว่าต้องเช็ก exit code ทุกคำสั่ง 0 คือสำเร็จ 1 ถึง 254 คือคำสั่งบนบอร์ด fail และ 255 คือ ssh เองมีปัญหา'],
      p: 'ใส่คำสั่งต่อท้าย `ssh` บอร์ดจะรันคำสั่งนั้นแล้วจบ และ ssh คืน exit code ของคำสั่งปลายทาง หรือ **255 ถ้า ssh เองต่อไม่ได้** เราจึงแยก "บอร์ด fail" ออกจาก "สายหลุด" ได้',
      photos: [{f: 'server_rack.jpg', t: 'ด้านหลังแร็กเซิร์ฟเวอร์ สายแลนสีเขียวต่อทุกเครื่อง จึงสั่งงานผ่านเครือข่ายได้โดยไม่ต้องเดินไปหน้าเครื่อง'}],
      kv: [['คำสั่ง', "`ssh admin@10.0.0.5 'uname -a'` (ที่อยู่ตัวอย่าง)"], ['0', 'คำสั่งสำเร็จ'], ['1 ถึง 254', 'คำสั่งบนบอร์ดได้รันแต่ fail'], ['255', 'ssh เองมีปัญหา เช่น สายหลุด']],
      mis: ['ดูแค่ข้อความผลลัพธ์แล้วไม่เช็ก exit code จึงแยกไม่ออกว่าบอร์ด fail หรือสายหลุด', 'ไม่ใส่ `timeout` ตอนต่อ ถ้าบอร์ดไม่บูต โปรแกรมจะรอนาน'],
      q: {q: 'สั่ง ssh แล้ว echo $? ได้ 255 แปลว่าอะไร', o: ['คำสั่งบนบอร์ด fail', 'ssh เองต่อไม่ได้ เช่นสายหลุด', 'คำสั่งสำเร็จ'], a: 1, w: 'ssh คืน 255 เมื่อตัวมันเองมีปัญหา ส่วน 1 ถึง 254 มาจากคำสั่งบนบอร์ด'}},
    {t: 'ก๊อปไฟล์ด้วย scp และ rsync',
      say: ['นอกจากสั่งคำสั่งแล้ว เรายังต้องก๊อปไฟล์ข้ามเครื่องบ่อย เช่นดึงไฟล์ log จากบอร์ดกลับมาที่ PC เครื่องมือที่ใช้มีสองตัว คือ scp กับ rsync',
        'scp เหมาะกับการก๊อปไฟล์ทีละครั้ง ดูคำสั่งบนจอที่ดึงไฟล์ test.log จากบอร์ดมาไว้ในโฟลเดอร์ปัจจุบัน ซึ่งเขียนแทนด้วยจุดตัวเดียว แล้วดูไฟล์สีเหลืองที่วิ่งกลับมาที่ PC',
        'rsync เหมาะกับการซิงก์โฟลเดอร์ log เป็นประจำ ครั้งแรกมันส่งไฟล์ครบทั้งสามไฟล์ไปที่บอร์ด ดูไฟล์ a b และ c ที่วิ่งไปตามสาย',
        'พอรันซ้ำ rsync จะส่งเฉพาะส่วนที่ต่าง รอบนี้มีแค่ไฟล์ c.csv ที่เพิ่งเปลี่ยนวิ่งไป ส่วน scp จะส่งทั้งไฟล์ทุกครั้ง ดูตารางในการ์ดด้านล่างที่เทียบสองรอบนี้',
        'ระวังเครื่องหมายทับท้ายชื่อโฟลเดอร์ต้นทาง ถ้าเขียน logs ตามด้วยทับ rsync จะก๊อปของข้างในไปไว้ใน /data ตรง ๆ แต่ถ้าไม่มีทับ มันจะก๊อปทั้งโฟลเดอร์ไปเป็น /data/logs ดูกรอบที่สลับกันในหน้าต่างทางขวา',
        'ผลสุดท้ายขึ้นกับปลายทางด้วย ก่อนซิงก์จริงจึงควรลองด้วย -n ก่อน rsync จะบอกว่าจะก๊อปอะไรบ้าง โดยยังไม่ก๊อปจริง',
        'อีกจุดที่พลาดบ่อยคือพอร์ต ถ้าบอร์ดเปิด ssh ที่พอร์ต 2222 คำสั่ง scp ต้องใช้ -P ตัวใหญ่ เพราะ -p ตัวเล็กแปลว่าเก็บเวลาของไฟล์ ส่วน rsync ใช้ -e แล้วตามด้วย ssh -p 2222',
        'จำไว้ว่าก๊อปครั้งเดียวใช้ scp ซิงก์เป็นประจำใช้ rsync และลอง -n ก่อนทุกครั้งที่ไม่แน่ใจ'],
      p: '`scp` ก๊อปไฟล์ทีละครั้งและส่งทั้งไฟล์ `rsync` ซิงก์โฟลเดอร์และส่ง **เฉพาะส่วนที่ต่าง** ระวัง `/` ท้ายต้นทาง: `logs/` ก๊อปของข้างใน `logs` ก๊อปทั้งโฟลเดอร์ ไม่แน่ใจให้ลอง `-n` ก่อน',
      photos: [{f: 'patch_cable_rj45.jpg', t: 'หัว RJ45 ของสาย LAN มีขาทองแปดเส้นและเขี้ยวล็อก ถ้าเขี้ยวหักสายจะหลุดง่าย แล้ว ssh จะคืน 255'}],
      kv: [['โฟลเดอร์', 'scp ใช้ `-r` ส่วน rsync ใช้ `-a` (รวม -r และเก็บเวลา สิทธิ์)'], ['พอร์ต', "scp `-P 2222` ตัวใหญ่ rsync `-e 'ssh -p 2222'`"], ['ลองก่อน', 'rsync `-n` ดูว่าจะก๊อปอะไร ไม่ก๊อปจริง'], ['/ ท้ายต้นทาง', '`logs/` ของข้างใน `logs` ทั้งโฟลเดอร์']],
      mis: ['ใช้ `scp -p 2222` ตัวเล็ก ซึ่งแปลว่าเก็บเวลาไฟล์ ไม่ใช่พอร์ต', 'สับสน `/` ท้ายต้นทางใน rsync ผลสุดท้ายขึ้นกับปลายทางด้วย ลอง `-n` ก่อน'],
      q: {q: 'rsync -av logs box:/data/ (ไม่มีทับท้าย logs) ไฟล์ a.csv จะไปอยู่ที่ไหน', o: ['/data/a.csv', '/data/logs/a.csv', 'ไม่ก๊อปอะไรเลย'], a: 1, w: 'ไม่มีทับท้ายต้นทาง rsync ก๊อปทั้งโฟลเดอร์ logs ไปไว้ใต้ /data'}},
    {t: 'สั่งจาก Python ด้วย paramiko',
      say: ['ในโปรแกรมทดสอบ เราไม่พิมพ์ ssh เองทีละคำสั่ง แต่ให้ Python สั่งแทนด้วยไลบรารีชื่อ paramiko ดูโค้ดในหน้าต่างทางขวา แถบสีเหลืองจะเลื่อนตามบรรทัดที่กำลังทำงาน',
        'บรรทัดแรก ๆ อ่านที่อยู่ของบอร์ดจากตัวแปรแวดล้อม และชี้ไปที่ไฟล์กุญแจ จะเห็นว่าไม่มีรหัสผ่านอยู่ในโค้ดเลย',
        'load_system_host_keys ใช้รายชื่อเครื่องที่รู้จักจาก known_hosts ของเครื่อง จากนั้น connect ต่อไปที่บอร์ดโดยตั้ง timeout ไว้สิบวินาที ถ้าบอร์ดไม่บูต โปรแกรมก็จะไม่รอนาน',
        'exec_command ส่งคำสั่ง uname -a ไปรันที่บอร์ด แล้วเราอ่าน stdout ให้หมดก่อน ดูกล่องสีเขียวที่วิ่งกลับมา แล้วค่า out ในการ์ดด้านล่างก็มีข้อความแล้ว',
        'จากนั้นจึงถาม exit code ด้วย recv_exit_status ถ้าไม่ใช่ 0 โปรแกรมจะโยน error ออกมาพร้อมเลขนั้น',
        'คู่มือของ paramiko เตือนว่า ถ้าเรียก recv_exit_status ก่อนอ่านผลยาว ๆ โปรแกรมค้างได้ และถ้าปลายทางเขียน stderr เยอะ การอ่าน stdout ให้หมดก่อนก็ค้างได้เหมือนกัน วิธีเลี่ยงคือใช้กับคำสั่งที่ผลสั้น หรือรวม stderr เข้าไปใน stdout ให้เป็นทางเดียว ดูการ์ดที่เปลี่ยนจากค้างเป็นจบปกติ',
        'ต่อมา open_sftp ดึงไฟล์ test.log กลับมาที่ PC และเมื่อออกจากบล็อก with แล้ว การเชื่อมต่อจะปิดเอง',
        'ค่าเริ่มต้นของ paramiko จะปฏิเสธเครื่องที่ไม่อยู่ใน known_hosts ถ้าเห็นโค้ดที่ใช้ AutoAddPolicy ซึ่งเชื่อทุกเครื่องตั้งแต่ครั้งแรก ให้ถามพี่ก่อนใช้'],
      p: 'paramiko ทำแบบเดียวกับคำสั่ง ssh จาก Python: `connect` พร้อม `timeout` แล้ว `exec_command` **อ่าน stdout ให้หมดก่อน แล้วค่อยถาม `recv_exit_status()`** ดึงไฟล์ด้วย `open_sftp` ค่าเริ่มต้นปฏิเสธเครื่องที่ไม่อยู่ใน known_hosts',
      kv: [['with', 'ออกจากบล็อกแล้วปิดการเชื่อมต่อเอง'], ['load_system_host_keys', 'ใช้ known_hosts ของเครื่อง'], ['ลำดับ', 'อ่านผลก่อน แล้วถาม exit code'], ['2>&1', 'รวม stderr เข้า stdout เป็นทางเดียว']],
      mis: ['เรียก `recv_exit_status()` ก่อนอ่านผลยาว ๆ **โปรแกรมค้างได้**', 'ใช้ `AutoAddPolicy` ซึ่งเชื่อทุกเครื่องตั้งแต่ครั้งแรก โดยไม่ถามพี่ก่อน', 'ไม่ใส่ `timeout` ใน connect บอร์ดไม่บูตแล้วโปรแกรมรอนาน'],
      q: {q: 'ใน paramiko ควรทำอะไรก่อน', o: ['ถาม recv_exit_status() แล้วค่อยอ่าน stdout', 'อ่าน stdout ให้หมด แล้วค่อยถาม recv_exit_status()', 'ไม่ต้องอ่าน exit code'], a: 1, w: 'คู่มือเตือนว่าเรียก recv_exit_status() ก่อนอ่านผลยาว ๆ โปรแกรมค้างได้'}},
    {t: 'ห้ามเขียนรหัสผ่านในโค้ด',
      say: ['เรื่องสุดท้ายคือรหัสผ่าน ดูโค้ดในหน้าต่างทางขวาที่เขียน password เท่ากับ 1234 ไว้ใน connect ตรง ๆ',
        'พอสั่ง git push โค้ดนี้ก็ขึ้นไปอยู่ใน repo และทุกคนที่เปิด repo จะเห็นรหัสนี้ ดูรูปคนที่ขึ้นมาทีละคน และตัวเลขในการ์ดด้านล่างที่นับเพิ่มขึ้น',
        'การลบออกทีหลังก็ทำได้ยาก เพราะรหัสยังค้างอยู่ในประวัติของ git',
        'ทางที่ถูกคือใช้กุญแจแทนรหัส ไฟล์ .pub แจกให้คนอื่นได้ ส่วนไฟล์กุญแจลับต้องอ่านได้แค่เจ้าของเท่านั้น ดูสิทธิ์ของไฟล์ที่ขึ้นบนจอเทอร์มินัล',
        'ถ้าจำเป็นต้องมีรหัสจริง ๆ ให้อ่านจากตัวแปรแวดล้อม หรือจากไฟล์ที่ไม่ขึ้น git ดูโค้ดในการ์ดที่เปลี่ยนเป็นแบบนี้แล้ว',
        'ถ้าไฟล์กุญแจลับเคยให้คนอื่นอ่านได้ หรือเคยส่งต่อในแชต ต้องถือว่าใช้ไม่ได้แล้ว และต้องทำกุญแจใหม่',
        'อีกเรื่องคือ host key ซึ่งเป็นเหมือนบัตรประจำเครื่องของบอร์ด ถ้าลายนิ้วมือไม่ตรงกับที่ known_hosts จำไว้ ssh จะเตือนและปิดการใช้รหัสผ่าน อย่าลบบรรทัดเก่าทิ้งเอง ให้ถามพี่ที่หน้างานก่อน',
        'ลองแก้โค้ดในการ์ดด้านล่างดู ตัวตรวจจะบอกว่ายังมีรหัสผ่านหรือจุดเสี่ยงเหลืออยู่ไหม'],
      p: '**ไม่มีรหัสผ่านในโค้ด** เพราะ git push แล้วทุกคนที่เปิด repo เห็น และลบออกจากประวัติได้ยาก ใช้กุญแจแทน ถ้าจำเป็นต้องมีรหัสให้อ่านจากตัวแปรหรือไฟล์ที่ไม่ขึ้น git',
      kv: [['กุญแจลับ', 'อ่านได้แค่เจ้าของ ห้ามส่งให้ใคร'], ['.pub', 'แจกได้ ไปอยู่ใน authorized_keys ของปลายทาง'], ['รหัสที่จำเป็น', 'อ่านจากตัวแปรหรือไฟล์ที่ไม่ขึ้น git'], ['host key ไม่ตรง', 'ssh เตือน ถามพี่ก่อนลบบรรทัดเก่า']],
      mis: ['ไฟล์กุญแจลับให้คนอื่นอ่านได้ หรือส่งต่อในแชต ต้องทำกุญแจใหม่', 'เห็นคำเตือน host key เปลี่ยนแล้วลบทิ้งทันทีโดยไม่ถาม **ถามพี่ที่หน้างาน** ก่อน'],
      q: {q: 'โค้ดต้องใช้รหัสผ่านจริง ๆ ควรเก็บรหัสไว้ที่ไหน', o: ["เขียนใน connect(password='...') ตรง ๆ", 'ตัวแปรแวดล้อมหรือไฟล์ที่ไม่ขึ้น git', 'ใส่ใน comment ของโค้ด'], a: 1, w: 'อะไรที่อยู่ในโค้ดจะขึ้น repo ไปให้ทุกคนเห็น และลบออกจากประวัติได้ยาก'}}
  ],
  draw(api) {
    I = api.iso(38, 530, 222);
    const {P, fy, fx, text, line, path, cbox, pts, top} = I;
    const hl = (id, a) => `<polygon class="x7-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-3, 17, -1, 12);
    // DUT (switch / board running Linux)
    s += cbox(6, 0, 0, 9, 3.2, 1.1, '#3a3f45') + top(1.1, 6.3, 14.7, .3, 2.9, 'x7-scr');
    s += fy(3.21, 6.8, 7.8, .3, .8, 'x7-rj') + `<ellipse class="x7-led" id="x7led" cx="${P(8.1, 3.21, .7)[0].toFixed(1)}" cy="${P(8.1, 3.21, .7)[1].toFixed(1)}" rx="3.6" ry="2.4"/>`;
    for (let k = 0; k < 7; k++) s += fy(3.21, 8.8 + k * .85, 9.45 + k * .85, .3, .85, 'x7-port');
    s += text(7.3, 3.2, 0, 'MGMT', 'x7-lb', 16) + text(11.8, 3.2, 0, 'พอร์ตข้อมูล', 'sb', 32);
    s += text(8.9, 1.6, 1.1, 'บอร์ด DUT (Linux)', 'x7-lb', -4) + text(8.9, 1.6, 1.1, 'admin@10.0.0.5', 'x7-lb', 14);
    { const [x, y] = I.P(13.6, .9, 1.1); s += `<text class="x7-lb" x="${(x + 4).toFixed(1)}" y="${(y - 52).toFixed(1)}" text-anchor="middle" id="x7ldst">/data/ บนบอร์ด</text>`; }
    s += `<text class="x7-lb" x="98" y="452" text-anchor="middle" id="x7lsrc">logs/ บน PC</text>`;
    s += `<polygon id="x7hang" opacity="0" points="${pts(rect3(-1.3, 7.3, 3.9, 10.2, 1.02))}"/>`;
    s += hl('x7hdut', rect3(5.9, -.1, 15.1, 3.3, 1.15));
    // station desk with tower and monitor
    s += cbox(-1.4, 7.2, 0, 5.4, 3.2, .95, '#9aa3ad');
    s += cbox(2.5, 7.5, .95, 1.1, 2.3, 2.1, '#d5d8dc') + fy(9.81, 2.7, 3.4, 2.4, 2.8, 'x7-rj');
    s += cbox(.2, 9.0, .95, .5, .35, .6, '#2a2e33') + cbox(-1.1, 9.1, 1.55, 3.2, .22, 1.9, '#2a2e33') + fy(9.33, -.95, 1.95, 1.7, 3.3, 'x7-scr');
    for (let k = 0; k < 4; k++) s += line([-.7, 9.34, 3.05 - k * .32], [.2 + (k % 2) * .9, 9.34, 3.05 - k * .32], 'x7-scrl');
    s += `<rect id="x7caret" x="${P(.45, 9.34, 2.0)[0].toFixed(1)}" y="${(P(.45, 9.34, 2.0)[1] - 6).toFixed(1)}" width="5" height="8" fill="#9fe3b5"/>`;
    s += cbox(-.9, 9.7, .95, 2.4, .5, .08, '#3a3f45');
    s += text(1.3, 10.4, 0, 'PC สถานี', 'nm', 24) + text(1.3, 10.4, 0, 'station-07 (ตัวอย่าง)', 'sb', 40);
    s += hl('x7hpc', rect3(-1.5, 7.1, 4.1, 10.5, 1.0));
    // LAN cable
    s += `<g id="x7plug">${path(CAB, 'x7-cab')}</g>`;
    s += hl('x7hcab', rect3(6.7, 3.25, 7.9, 3.6, .2));
    // data dots and packets
    for (let i = 0; i < 8; i++) s += `<circle class="x7-dot" id="x7d${i}" r="4.4"/>`;
    for (let n = 0; n < 3; n++) s += `<g class="x7-pk" id="x7pk${n}"><rect x="-32" y="-24" width="64" height="20" rx="4"/><text x="0" y="-9" text-anchor="middle"></text></g>`;
    const file = (id, name, cls = '') => `<g class="x7-file ${cls}" id="${id}"><rect x="-11" y="-30" width="22" height="27" rx="2"/><path d="M5 -30 L11 -24 L5 -24 Z"/><text x="0" y="12" text-anchor="middle">${name}</text></g>`;
    ['a.csv', 'b.csv', 'c.csv'].forEach((n, k) => { s += file('x7f' + k, n); });
    s += file('x7lg', 'test.log', 'log');
    // terminal
    const [mx, my] = P(.4, 9.34, 3.3);
    s += `<path class="x7-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 180},${TM.y + TM.n * TM.lh + 30}"/>`;
    s += `<rect class="x7-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x7-tt" x="${TM.x + 12}" y="${TM.y + 17}">tdev@station-07 (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x7-tl" id="x7t${i}" x="${TM.x + 12}" y="${TM.y + 40 + i * TM.lh}"></text>`;
    s += '<g id="x7rp"></g>';
    return s;
  },
  before(api, k) {
    api.chip(null); hp(api, []); Object.assign(M, {link: true, cut: false, hang: false}); cut(api, false);
    api.q('#x7hang')?.setAttribute('opacity', 0);
    for (let n = 0; n < 3; n++) api.q('#x7pk' + n)?.setAttribute('class', 'x7-pk');
    rpSet(api, k); codeLine(api, -1);
    const lg = api.q('#x7lg'); if (lg) { api.at(lg, HOME_SRC(1)); lg.setAttribute('opacity', 0); }
    api.q('#x7f2 text') && (api.q('#x7f2 text').textContent = 'c.csv');
    filesHome(api, k === 1 ? ['s', 's', 's'] : ['x', 'x', 'x']);
    lbls(api, k === 1 ? 'logs/ บน PC' : k === 2 ? 'ไฟล์บน PC' : '', k === 1);
    frame(api, 0);
    tSet(api, [{t: '$ ', c: 'p'}]);
    rcIn = '0'; sy = {slash: true, n: false, port: 22, tool: 'rsync'}; rd = {order: 'read', size: 'short', err: false, merge: false};
    got = {out: '', rc: '', file: ''}; rounds = []; seen = 0;
    src = "cli.connect('10.0.0.5', username='admin',\n            password='1234')";
    if (k === 0) exitB(api); if (k === 1) { syncB(api); syncHot(api); } if (k === 2) readB(api); if (k === 3) seenB(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    await ambient(api);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x7hpc', 'x7hdut']); chipAt(api, CAB[2], -60, 40, 'ทดสอบจบ ต้องดึง log กลับมา'); fire(spin(api, 3000)); }
      if (i === 1) { hp(api, ['x7hpc']); chipAt(api, PC_AT, -40, -30, 'สั่ง ssh ให้บอร์ดเช็กไฟล์ แล้วดู echo $?'); fire(pkt(api, 0, 1, 'y', 'test -f')); }
      if (i === 2) { hp(api, ['x7hcab']); chipAt(api, CAB[3], -60, 30, '255 = ดูสายก่อน อย่าตัดสินบอร์ด', 'may'); fire(spin(api, 3000)); }
      if (i === 3) { hp(api, ['x7hdut']); chipAt(api, DUT_AT, -120, -50, 'พอร์ต 2222: scp ใช้ -P ตัวใหญ่', 'may'); fire(pkt(api, 1, -1, 'g', 'test.log')); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ดึง log จากบอร์ด', run: 'สุ่มบอร์ด',
    photos: [{f: 'server_rack.jpg', t: 'เครื่องในแร็กต่อแลนครบทุกตัว เราจึงสั่งงานจาก PC สถานีได้ แต่ถ้าสายเส้นไหนหลวม ssh จะคืน 255'}],
    say: ['ในห้องทดลองนี้ บอร์ดเพิ่งทดสอบจบ และเราต้องดึงไฟล์ log กลับมาที่ PC สถานี',
      'กดสุ่มบอร์ด แล้วกดคำสั่ง ssh ที่ให้บอร์ดเช็กว่ามีไฟล์ test.log ไหม จากนั้นดูเลขที่ echo แสดง',
      'ถ้าได้ 255 ให้สงสัยสายหรือเครือข่ายก่อน อย่าเพิ่งตัดสินว่าบอร์ดเสีย',
      'ถ้าสำเร็จ ให้เลือกคำสั่งดึงไฟล์ที่ระบุพอร์ตถูก บอร์ดบางตัวในห้องทดลองนี้เปิด ssh ที่พอร์ต 2222 ซึ่ง scp ต้องใช้ -P ตัวใหญ่'],
    enter(api) {
      api.chip(null); hp(api, []); Object.assign(M, {link: true, cut: false, hang: false}); cut(api, false);
      rpSet(api, 0); rcHot(api, -1); lbls(api, 'ไฟล์บน PC', false); filesHome(api, ['x', 'x', 'x']); api.q('#x7lg')?.setAttribute('opacity', 0); frame(api, 0);
      LB = {c: -1, ran: false, rc: null, v: -1, cp: -1, busy: false};
      tSet(api, [{t: '$ ', c: 'p'}]);
      api.cardB('ผลที่ได้', 'ค่าตัวอย่าง', api.logTable(['คำสั่ง', 'rc', 'แปลว่า'], 'ยังไม่ได้สั่ง'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); hp(api, []); cut(api, false); M.link = true; rcHot(api, -1); api.q('#x7lg')?.setAttribute('opacity', 0);
      LB = {c: Math.floor(Math.random() * CASES.length), ran: false, rc: null, v: -1, cp: -1, busy: false};
      tSet(api, [{t: `# บอร์ดใหม่: ssh เปิดที่พอร์ต ${CASES[LB.c].port} (ตัวอย่าง)`, c: 'p'}, {t: '$ ', c: 'p'}]);
      labCard(api); api.side(labSide(api));
      api.chip(560, 590, 'บอร์ดกำลังทดสอบ');
      await spin(api, 2500);
      api.chip(560, 590, 'ทดสอบจบ ลองสั่ง ssh จากการ์ดด้านล่าง');
    }
  }
});
}
