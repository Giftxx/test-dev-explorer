/* สรุป Linux (เล่ม 3) · หน้า 17 tcpdump และส่งไฟล์ image
   Facts: TestBench/handbook/summary4/p17_xfer.py (deeper: handbook-linux/src/L7.py 7.6-7.7)
   Real computation: a tcpdump filter matcher over a sample capture, a tcpdump line parser,
   http.server / curl -f outcome logic, SHA-256 (real, in JS) of a sample image, MB/s -> link speed. */
{
const E = TDX.api.esc;
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- SHA-256 (real) ---------- */
function sha256(bytes) {
  const rr = (v, n) => (v >>> n) | (v << (32 - n)), H = [], K = [];
  const prime = c => { for (let d = 2; d * d <= c; d++) if (c % d === 0) return false; return true; };
  for (let c = 2, n = 0; n < 64; c++) if (prime(c)) { if (n < 8) H[n] = (Math.pow(c, .5) % 1) * 4294967296 | 0; K[n++] = (Math.pow(c, 1 / 3) % 1) * 4294967296 | 0; }
  const l = bytes.length, m = new Uint8Array(((l + 9 + 63) >> 6) << 6); m.set(bytes); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(m.length - 4, (l * 8) >>> 0); dv.setUint32(m.length - 8, Math.floor(l * 8 / 4294967296));
  const w = new Int32Array(64);
  for (let i = 0; i < m.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getInt32(i + j * 4);
    for (let j = 16; j < 64; j++) { const a = w[j - 15], b = w[j - 2]; w[j] = (w[j - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + w[j - 7] + (rr(b, 17) ^ rr(b, 19) ^ (b >>> 10))) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let j = 0; j < 64; j++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, k) => { H[k] = (H[k] + v) | 0; });
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
// a small stand-in for the image (the real one is 1180 MB): 64 KB of fixed pseudo-random bytes
const IMG = (() => { const b = new Uint8Array(65536); let s = 0x2545F491; for (let i = 0; i < b.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; b[i] = s & 255; } return b; })();
const flipped = (bit) => { const b = IMG.slice(); b[bit >> 3] ^= 1 << (bit & 7); return b; };
const HASH_OK = sha256(IMG);
const short = h => h.slice(0, 4) + '…' + h.slice(-4);

/* ---------- tcpdump: sample capture and a real filter matcher ---------- */
const DUT = '10.0.7.12', TST = '10.0.7.7';
const CAP = [
  {t: '10:20:01', s: '0.0.0.0', sp: 68, d: '255.255.255.255', dp: 67, p: 'udp', x: 'BOOTP/DHCP, Request from 3c:2c:99:aa:bb:cc'},
  {t: '10:20:03', arp: true, s: DUT, d: TST, x: 'ARP, Request who-has 10.0.7.7 tell 10.0.7.12'},
  {t: '10:20:04', s: TST, sp: 40122, d: DUT, dp: 22, p: 'tcp', x: 'Flags [P.], length 36'},
  {t: '10:20:04', s: DUT, sp: 22, d: TST, dp: 40122, p: 'tcp', x: 'Flags [.], length 0'},
  {t: '10:20:05', s: TST, d: DUT, p: 'icmp', x: 'ICMP echo request'},
  {t: '10:20:05', s: DUT, d: TST, p: 'icmp', x: 'ICMP echo reply'},
  {t: '10:20:06', s: DUT, sp: 49152, d: TST, dp: 69, p: 'udp', x: 'RRQ "onie-installer"'},
  {t: '10:20:08', s: DUT, sp: 51200, d: TST, dp: 8080, p: 'tcp', x: 'HTTP: GET /sonic-broadcom.bin'}
];
const inNet = ip => ip.startsWith('10.0.7.');
const hasPort = (k, n) => !k.arp && (k.sp === n || k.dp === n);
const hasHost = (k, h) => k.s === h || k.d === h;
const FILT = [
  ['host 10.0.7.12', k => hasHost(k, DUT), 'ไปหรือมาจาก DUT'],
  ['port 67 or port 68', k => hasPort(k, 67) || hasPort(k, 68), 'DHCP'],
  ['port 69', k => hasPort(k, 69), 'TFTP'],
  ['arp', k => !!k.arp, 'ARP'],
  ['icmp', k => k.p === 'icmp', 'ping'],
  ['net 10.0.7.0/24', k => inNet(k.s) || inNet(k.d), 'ทั้งวง mgmt'],
  ['host 10.0.7.12 and not port 22', k => hasHost(k, DUT) && !hasPort(k, 22), 'ทุกอย่างของ DUT ยกเว้น ssh']
];
const fmt = k => k.arp ? `${k.t} ${k.x}` : k.sp != null ? `${k.t} IP ${k.s}.${k.sp} > ${k.d}.${k.dp}: ${k.x}` : `${k.t} IP ${k.s} > ${k.d}: ${k.x}`;
const SVC = {22: 'ssh', 67: 'DHCP (ฝั่ง server)', 68: 'DHCP (ฝั่ง client)', 69: 'TFTP', 8000: 'http.server ค่าเริ่มต้น', 8080: 'http.server ที่เราเปิด'};
function parseLine(s) {
  const m = s.match(/IP\s+(\d+\.\d+\.\d+\.\d+)(?:\.(\d+))?\s+>\s+(\d+\.\d+\.\d+\.\d+)(?:\.(\d+))?:\s*(.*)$/);
  if (!m) return null;
  return {s: m[1], sp: m[2], d: m[3], dp: m[4], rest: m[5]};
}

/* ---------- layout ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const CABLE = [[6.5, 8.9, .7], [9.4, 8.9, .05], [9.4, 4.6, .05], [5.9, 4.6, .05], [5.9, 2, .6]]; // tester eno1 -> DUT MGMT
const LENS = [9.4, 7.2, .05];
const TL = 7;
const TERM = {t: {x: 10, y: 8, w: 505, title: 'tester-07 (10.0.7.7)'}, d: {x: 525, y: 8, w: 505, title: 'SW-800 console (ONIE)'}};
const TB = {t: [], d: []};

function termSVG(id) {
  const {x, y, w, title} = TERM[id], h = 40 + TL * 21;
  let s = `<g class="x317-term" id="tm${id}"><rect class="tbg" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>
    <rect class="tbar" x="${x}" y="${y}" width="${w}" height="24" rx="8"/><rect class="tbar" x="${x}" y="${y + 14}" width="${w}" height="10"/>
    <circle cx="${x + 14}" cy="${y + 12}" r="4" class="d1"/><circle cx="${x + 28}" cy="${y + 12}" r="4" class="d2"/><circle cx="${x + 42}" cy="${y + 12}" r="4" class="d3"/>
    <text class="ttl" x="${x + 58}" y="${y + 16.5}">${E(title)}</text>`;
  for (let i = 0; i < TL; i++) s += `<text class="tl" id="tl${id}${i}" x="${x + 12}" y="${y + 44 + i * 21}"></text>`;
  return s + `<rect class="tfr" id="tf${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/></g>`;
}
// a line is a string, or {t, c} with a colour class, or an array of [text, class] segments
function trender(api, id) {
  const L = TB[id].slice(-TL);
  for (let i = 0; i < TL; i++) {
    const el = api.q(`#tl${id}${i}`), ln = L[i];
    if (!el) continue;
    if (ln == null) { el.textContent = ''; el.setAttribute('class', 'tl'); continue; }
    if (Array.isArray(ln)) { el.setAttribute('class', 'tl'); el.innerHTML = ln.map(([t, c]) => `<tspan class="${c || ''}">${E(t)}</tspan>`).join(''); }
    else { const t = typeof ln === 'string' ? ln : ln.t; el.textContent = t; el.setAttribute('class', 'tl ' + (ln.c || (t.startsWith('$') || t.startsWith('ONIE:/') ? 'cmd' : ''))); }
  }
}
const tset = (api, id, lines) => { TB[id] = lines.slice(); trender(api, id); };
const tadd = (api, id, ln) => { TB[id].push(ln); trender(api, id); };
async function ttype(api, id, text, ms = 1400) {
  TB[id].push({t: '', c: 'cmd'}); const k = TB[id].length - 1;
  await api.tween(ms, (e, q) => { TB[id][k] = {t: text.slice(0, Math.ceil(q * text.length)), c: 'cmd'}; trender(api, id); });
}
const tfocus = (api, id) => { ['t', 'd'].forEach(j => api.q('#tf' + j).classList.toggle('on', j === id)); };

/* ---------- packets on the mgmt cable ---------- */
const PK = 6;
function pkt(api, k, label, cls) { const g = api.q('#pk' + k); g.setAttribute('class', 'x317-pk ' + cls); g.querySelector('text').textContent = label; const w = Math.max(54, label.length * 7.4 + 16); const r = g.querySelector('rect'); r.setAttribute('width', w); r.setAttribute('x', -w / 2); g.style.opacity = 1; return g; }
const hidePk = api => api.qa('.x317-pk').forEach(g => { g.style.opacity = 0; });
const toTester = () => P3(CABLE).reverse(), toDut = () => P3(CABLE);
let lensHits = 0;
function lensFlash(api) { const l = api.q('#lens'); l.classList.add('hit'); lensHits++; fire(api.sleep(260).then(() => l.classList.remove('hit'))); }
async function travel(api, k, label, cls, toT, ms = 2200) {
  const g = pkt(api, k, label, cls), pts = toT ? toTester() : toDut();
  await api.along(g, pts, ms, true);
  lensFlash(api); g.style.opacity = 0;
}
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function hl(api, ids) { api.qa('.x317-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id))); }

/* ---------- live readout (card B) ---------- */
const R = {cap: 0, drop: 0, last: '-', http: '-', exit: '-', bytes: 0, rate: 0, shaT: '-', shaD: '-'};
function readout(api, k) {
  if (k <= 1) api.cardB('สิ่งที่ tcpdump นับได้', 'ตัวอย่าง', `<div class="kv x317-kv"><div>packets captured</div><div><b>${R.cap}</b></div><div>dropped by kernel</div><div>${R.drop} ${api.res(R.drop ? 'ต้องเป็น 0' : 'ปกติ', R.drop ? 'bad' : 'ok')}</div><div>บรรทัดล่าสุด</div><div><code>${E(R.last)}</code></div></div>`);
  else api.cardB('การส่งไฟล์ image', 'ตัวอย่าง', `<div class="kv x317-kv"><div>HTTP status</div><div><b>${R.http}</b></div><div>curl exit code</div><div>${R.exit}</div><div>ได้มาแล้ว</div><div>${R.bytes} MB จาก 1180 MB${R.rate ? ` ที่ ${R.rate} MB/s` : ''}</div><div>sha256 tester</div><div><code>${R.shaT}</code></div><div>sha256 DUT</div><div><code>${R.shaD}</code> ${R.shaD !== '-' ? api.res(R.shaD === R.shaT ? 'ตรงกัน' : 'ไม่ตรง', R.shaD === R.shaT ? 'ok' : 'bad') : ''}</div></div>`);
}

/* ---------- step cards ---------- */
let fsel = 1, fcount = 6;
function cardFilter(api) {
  const [f, fn, what] = FILT[fsel], hits = CAP.filter(fn), shown = fcount ? hits.slice(0, fcount) : hits;
  api.cardA('ลองเลือก filter', 'ทดสอบกับ packet ตัวอย่าง 8 ตัว', `<div class="defs">${FILT.map((x, i) => `<button data-f="${i}" aria-pressed="${i === fsel}"><code>${E(x[0])}</code></button>`).join('')}</div>
   <div class="defs" style="padding-top:0"><button data-c="3" aria-pressed="${fcount === 3}">-c 3</button><button data-c="6" aria-pressed="${fcount === 6}">-c 6</button><button data-c="0" aria-pressed="${fcount === 0}">ไม่ใส่ -c</button></div>
   <p class="defnote"><code>sudo tcpdump -i eno1 -nn${fcount ? ' -c ' + fcount : ''} '${E(f)}'</code> ใช้ดู ${E(what)}</p>
   <div class="x317-out">${shown.length ? shown.map(k => `<div>${E(fmt(k))}</div>`).join('') : '<div class="dim">ไม่มี packet ไหนตรง filter นี้</div>'}
   <div class="dim">${fcount ? (hits.length >= fcount ? `${fcount} packets captured แล้วหยุดเอง` : `จับได้ ${hits.length} ตัว ยังไม่ครบ ${fcount} จึงยังรอต่อ`) : `${hits.length} packets ... ดักต่อไปเรื่อย ๆ จนกว่าจะกด Ctrl+C`}</div></div>
   <p class="defnote">${fsel === 0 ? 'สังเกตว่าคำขอ DHCP ไม่ติดมาด้วย เพราะตอนนั้น DUT ยังไม่มี IP ต้นทางจึงเป็น 0.0.0.0' : fcount === 0 ? '<b class="x317-hot">ไม่ใส่ -c แล้วลืมปิด ไฟล์ pcap จะโตจนดิสก์เต็ม</b> ให้ดู <code>df -h /tmp</code> ก่อนดักนาน ๆ' : hits.length >= fcount ? 'จับครบตามจำนวนแล้ว tcpdump จึงหยุดเอง' : 'ถ้าจับยังไม่ครบตามจำนวน tcpdump จะยังไม่หยุด ต้องกด Ctrl+C เอง'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-f],[data-c]'); if (!b) return; if (b.dataset.f) fsel = +b.dataset.f; else fcount = +b.dataset.c; cardFilter(api); };
}
const SAMPLES = ['10.0.7.12.49152 > 10.0.7.7.69: RRQ "onie-installer"', '0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request', '10.0.7.7.40122 > 10.0.7.12.22: Flags [P.]'];
const SYM = [['0 packets captured', 'DUT ไม่ส่งอะไรออกมาเลย ให้เช็กสาย เช็กว่าเสียบช่อง MGMT และดู console ว่าอยู่ใน ONIE จริงไหม'], ['DHCP Request ซ้ำ ไม่มี Reply', 'ไม่มี DHCP server ตอบ ให้ถามพี่ว่าสถานีนี้ใช้ DHCP หรือตั้ง IP เอง'], ['เห็น RRQ แต่ไม่มีใครตอบ', 'tester ไม่ได้เปิด TFTP หรือไม่มีไฟล์ชื่อนั้น'], ['permission error', 'การดักต้องใช้ sudo แต่การอ่านไฟล์ที่ดักไว้แล้วไม่ต้องใช้'], ['จอเต็มไปด้วยพอร์ต 22', 'นั่นคือ ssh ของเราเอง ให้เติม and not port 22']];
let lineTxt = 'IP ' + SAMPLES[0], sym = 2;
function cardParse(api) {
  const r = parseLine(lineTxt), who = ip => ip === DUT ? 'DUT' : ip === TST ? 'tester-07' : ip === '0.0.0.0' ? 'เครื่องที่ยังไม่มี IP' : ip === '255.255.255.255' ? 'ทุกเครื่องในวง (broadcast)' : 'เครื่องอื่น';
  const port = p => p ? `${p}${SVC[p] ? ' = ' + SVC[p] : ''}` : 'ไม่มีพอร์ต';
  api.cardA('แยกส่วนบรรทัด tcpdump', 'แก้บรรทัดเองได้', `<div class="x317-in"><input id="pline" value="${E(lineTxt)}" autocomplete="off" spellcheck="false"></div>
   <div class="defs" style="padding-top:6px">${SAMPLES.map((s, i) => `<button data-s="${i}">ตัวอย่าง ${i + 1}</button>`).join('')}</div>
   ${r ? `<div class="kv x317-kv"><div>ต้นทาง</div><div><b class="c1">${E(r.s)}</b> (${who(r.s)}) พอร์ต ${E(port(r.sp))}</div><div>ปลายทาง</div><div><b class="c2">${E(r.d)}</b> (${who(r.d)}) พอร์ต ${E(port(r.dp))}</div><div>ข้อความ</div><div><code>${E(r.rest)}</code></div></div>
   <p class="defnote">ซ้ายของ <code>&gt;</code> คือฝ่ายที่ส่ง ขวาคือฝ่ายที่รับ ตัวเลขหลัง IP ตัวสุดท้ายคือพอร์ต</p>` : '<p class="defnote"><b class="x317-hot">อ่านบรรทัดนี้ไม่ได้</b> รูปแบบต้องเป็น IP ต้นทาง.พอร์ต &gt; ปลายทาง.พอร์ต: ข้อความ</p>'}
   <label class="x317-sl">อาการที่เห็น <select id="psym">${SYM.map((s, i) => `<option value="${i}" ${i === sym ? 'selected' : ''}>${E(s[0])}</option>`).join('')}</select></label>
   <p class="defnote">${E(SYM[sym][1])}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'pline') return; lineTxt = e.target.value; const pos = e.target.selectionStart; cardParse(api); const el = document.getElementById('pline'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onchange = e => { if (e.target.id === 'psym') { sym = +e.target.value; cardParse(api); } };
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { lineTxt = 'IP ' + SAMPLES[+b.dataset.s]; cardParse(api); } };
}
const H = {b: true, d: true, name: 0, f: true};
const NAMES = ['sonic-broadcom.bin', 'sonic.bin'];
function httpOutcome(o) {
  const ok = o.name === 0, url = `http://10.0.7.7:8080/${NAMES[o.name]}`;
  return {
    url, status: ok ? 200 : 404,
    exit: ok ? 0 : o.f ? 22 : 0,
    saved: ok ? 'ไฟล์ image จริง' : o.f ? 'ไม่เก็บไฟล์' : `หน้า error ชื่อ ${NAMES[o.name]}`,
    reach: o.b ? 'เฉพาะวงที่ต่อกับ DUT (10.0.7.7)' : 'ทุกการ์ดของ tester รวมถึงเครือข่ายโรงงาน',
    share: o.d ? 'เฉพาะโฟลเดอร์ images' : 'ทุกไฟล์ในโฟลเดอร์ที่รันอยู่ รวมถึง ssh key ถ้ารันใน home'
  };
}
function cardHttp(api) {
  const r = httpOutcome(H), tg = (k, t) => `<button data-h="${k}" aria-pressed="${H[k]}">${t}</button>`;
  api.A.innerHTML = '';
  api.cardA('ลองส่งไฟล์ด้วย http.server และ curl', 'กดเปิดปิดแต่ละตัว', `<div class="defs">${tg('b', '-b 10.0.7.7')}${tg('d', '-d images')}${tg('f', 'curl -f')}<button data-n="1" aria-pressed="${H.name === 1}">DUT ขอชื่อผิด</button></div>
   <div class="x317-out"><div>$ python3 -m http.server 8080${H.b ? ' -b 10.0.7.7' : ''}${H.d ? ' -d images' : ''}</div><div>$ curl -${H.f ? 'f' : ''}O ${E(r.url)}</div><div class="${r.status === 200 ? 'ok' : 'bad'}">"GET /${E(NAMES[H.name])} HTTP/1.1" ${r.status} -</div></div>
   <div class="kv x317-kv"><div>curl จบด้วย</div><div>exit code <b>${r.exit}</b> ${r.status !== 200 && !H.f ? api.res('ดูเหมือนสำเร็จ แต่ไม่ใช่', 'bad') : r.exit ? api.res('รู้ทันทีว่าพลาด', 'may') : api.res('สำเร็จ', 'ok')}</div><div>ไฟล์ที่ได้</div><div>${E(r.saved)}</div>
   <div>ใครเข้าถึงได้</div><div>${H.b ? E(r.reach) : `<b class="x317-hot">${E(r.reach)}</b>`}</div><div>แจกอะไรบ้าง</div><div>${H.d ? E(r.share) : `<b class="x317-hot">${E(r.share)}</b>`}</div></div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-h],[data-n]'); if (!b) return; if (b.dataset.h) H[b.dataset.h] = !H[b.dataset.h]; else H.name = H.name ? 0 : 1; cardHttp(api); };
}
let flip = true, secs = 10.7;
function cardSha(api) {
  const got = flip ? sha256(flipped(4242 * 8 + 3)) : HASH_OK, same = got === HASH_OK;
  const mbs = 1180 / secs, mbit = mbs * 8, link = mbit > 300 ? 1000 : 100;
  api.cardA('เทียบ sha256 และอ่านความเร็ว', 'SHA-256 จริง ไฟล์ตัวอย่าง 64 KB', `<div class="x317-out"><div>tester $ sha256sum sonic-broadcom.bin</div><div class="ok">${HASH_OK}</div><div>DUT    $ sha256sum sonic-broadcom.bin</div><div class="${same ? 'ok' : 'bad'}">${got}</div></div>
   <div class="defs" style="padding-top:4px"><button id="sflip" aria-pressed="${flip}">ให้บิตเพี้ยน 1 บิตระหว่างทาง</button></div>
   <p class="defnote">ขนาดไฟล์สองฝั่งเท่ากัน ${same ? api.res('sha ตรงกัน ติดตั้งได้', 'ok') : api.res('sha ไม่ตรง ห้ามติดตั้ง ลบแล้วโหลดใหม่', 'bad')}</p>
   <label class="x317-sl">เวลาโหลด 1180 MB <input id="ssec" type="range" min="8" max="130" step="0.1" value="${secs}"> <b>${secs.toFixed(1)} วินาที</b></label>
   <p class="defnote">1180 ÷ ${secs.toFixed(1)} = <b>${mbs.toFixed(0)} MB/s</b> คูณ 8 ได้ราว ${mbit.toFixed(0)} Mb/s ${link === 1000 ? api.res('ลิงก์ 1000 Mb/s ปกติ', 'ok') : api.res('ลิงก์ตกเหลือ 100 ไปดู ethtool', 'may')}</p>`);
  api.A.onclick = e => { if (e.target.closest('#sflip')) { flip = !flip; cardSha(api); } };
  api.A.oninput = e => { if (e.target.id === 'ssec') { secs = +e.target.value; cardSha(api); document.getElementById('ssec').focus(); } };
}
const CARDS = [cardFilter, cardParse, cardHttp, cardSha];

/* ---------- motion ---------- */
let ledOn = false;
async function blink(api) { do { ledOn = !ledOn; api.qa('.x317-act').forEach(l => l.classList.toggle('lit', ledOn)); await api.sleep(140 + Math.random() * 160); } while (talking()); }
let dhcpN = 0;
const DHCP_T = ['10:20:01', '10:20:05', '10:20:09', '10:20:13', '10:20:17', '10:20:21'];
async function dhcpLoop(api) {
  do {
    const t = DHCP_T[dhcpN % 6];
    await travel(api, 0, 'DHCP Request', 'blu', true, 2400);
    R.cap++; R.last = `${t} IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request`; readout(api, 0);
    tadd(api, 't', [[t + ' IP ', ''], ['0.0.0.0.68', 'c1'], [' > 255.255.255.255.67: ', ''], ['BOOTP/DHCP, Request', 'c3']]);
    dhcpN++;
    if (dhcpN % 6 === 0) { tadd(api, 't', {t: '6 packets captured', c: 'dim'}); tadd(api, 't', {t: '0 packets dropped by kernel', c: 'ok'}); await api.sleep(1200); if (!talking()) break; tset(api, 't', [{t: "$ sudo tcpdump -i eno1 -nn -c 6 'port 67 or port 68'"}]); R.cap = 0; }
    chipAt(api, [5.9, 2, 1.3], 10, -30, 'ไม่มีใครตอบ DUT จึงขอซ้ำ', 'may');
    await api.sleep(900);
  } while (talking());
}
async function rrqLoop(api) {
  let n = 0;
  do {
    await travel(api, 1, 'RRQ "onie-installer"', 'vio', true, 2600);
    R.cap++; R.last = '10.0.7.12.49152 > 10.0.7.7.69: RRQ "onie-installer"'; readout(api, 1);
    n++;
    await api.sleep(1200);
  } while (talking());
}
const RRQ_LINE = [['10.0.7.12', 'c1'], ['.49152', 'dim'], [' > ', ''], ['10.0.7.7', 'c2'], ['.69', 'c4'], [': RRQ ', 'c5'], ['"onie-installer"', 'c3']];
let xferStop = false;
async function download(api, o = {}) {
  const ok = (o.name ?? 0) === 0, f = o.f ?? true, rate = o.rate ?? 111, bad = o.bad ?? false;
  R.http = '-'; R.exit = '-'; R.bytes = 0; R.rate = 0; R.shaT = '-'; R.shaD = '-'; readout(api, 2);
  await travel(api, 2, 'GET /' + NAMES[o.name ?? 0], 'blu', true, 1800);
  R.http = ok ? 200 : 404; readout(api, 2);
  tadd(api, 't', {t: `"GET /${NAMES[o.name ?? 0]} HTTP/1.1" ${ok ? 200 : 404} -`, c: ok ? 'ok' : 'bad'});
  if (!ok) {
    await travel(api, 3, '404', 'red', false, 1500);
    R.exit = f ? '22' : '0'; readout(api, 2);
    TB.d[TB.d.length - 1] = ({t: f ? 'curl: (22) The requested URL returned error: 404' : '(ไม่มี error) แต่ไฟล์ที่ได้คือหน้า 404', c: f ? 'warn' : 'bad'}); trender(api, 'd');
    return {ok: false};
  }
  const total = 1180, chunks = 8;
  for (let c = 1; c <= chunks; c++) {
    fire(travel(api, 3 + (c % 3), 'image', 'grn', false, 1500));
    await api.sleep(rate > 50 ? 420 : 1100);
    R.bytes = Math.round(total * c / chunks); R.rate = rate; readout(api, 2);
    const pct = Math.round(c / chunks * 100), bar = '#'.repeat(Math.round(pct / 5)).padEnd(20, '.');
    TB.d[TB.d.length - 1] = {t: `${String(pct).padStart(3)}% [${bar}] ${R.bytes}M ${rate}M/s`, c: 'dim'}; trender(api, 'd');
  }
  await api.sleep(1500);
  R.exit = '0'; readout(api, 2);
  return {ok: true, bad};
}

/* ---------- cues ---------- */
const S0 = ["$ sudo tcpdump -i eno1 -nn -c 6 'port 67 or port 68'"];
const CUE = [
  [a => { hl(a, ['hlLens']); chipAt(a, LENS, 14, -26, 'tcpdump ดักที่การ์ด eno1 ของ tester'); a.pan(360); },
   a => { hl(a, ['hlDut']); tfocus(a, 'd'); tset(a, 'd', [{t: 'ONIE:/ #'}, {t: '(ONIE ขอ IP แล้วหาไฟล์ติดตั้งทางสาย mgmt)', c: 'dim'}]); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'DUT อยู่ใน ONIE แต่ไม่โหลด image'); a.pan(700); },
   a => { hl(a, ['hlLens']); tfocus(a, 't'); tset(a, 't', []); fire(ttype(a, 't', S0[0], 2200)); chipAt(a, LENS, 14, -26, 'port 67 กับ 68 คือ DHCP'); },
   a => { hl(a, ['hlMg']); chipAt(a, [5.9, 2, 1.3], 10, -30, 'ต้นทาง 0.0.0.0 เพราะยังไม่มี IP'); },
   a => { hl(a, ['hlTag']); tadd(a, 't', [['      from ', 'dim'], ['3c:2c:99:aa:bb:cc', 'c5'], [', length 300', 'dim']]); chipAt(a, [7.9, -2.7, 1.3], -40, -24, 'MAC บนจอต้องตรงกับป้ายบนเครื่อง'); },
   a => { hl(a, ['hlMg']); chipAt(a, [5.9, 2, 1.3], 10, -30, 'ขอซ้ำ = ไม่มี DHCP server ตอบ', 'may'); },
   a => { hl(a, ['hlCab']); chipAt(a, [9.4, 6, .05], 14, -26, 'ไม่เห็น packet จาก DUT เลย = สายหรือ DUT', 'bad'); },
   a => { hl(a, ['hlLens']); chipAt(a, LENS, 14, -26, '-c 6 ครบแล้วหยุดเอง และต้องไม่มี dropped'); }],
  [a => { hl(a, ['hlLens']); tfocus(a, 't'); tset(a, 't', [{t: '-i eno1   ดักที่การ์ดนี้', c: 'dim'}, {t: '-nn       แสดง IP และพอร์ตเป็นเลข', c: 'dim'}]); chipAt(a, LENS, 14, -26, '-i เลือกการ์ด  -nn ไม่แปลงเป็นชื่อ'); },
   a => { tadd(a, 't', {t: '-c 20     ครบ 20 packet แล้วหยุด', c: 'dim'}); tadd(a, 't', {t: '-w f.pcap เขียนลงไฟล์  -r f.pcap อ่านกลับ', c: 'dim'}); chipAt(a, LENS, 14, -26, 'ไฟล์ pcap เปิดใน Wireshark ได้'); },
   a => { hl(a, ['hlMg']); tset(a, 't', [{t: "$ tcpdump -nn -r /tmp/dut12.pcap 'port 69'"}]); chipAt(a, [5.9, 2, 1.3], 10, -30, 'RRQ = ขออ่านไฟล์ทาง TFTP'); },
   a => { tadd(a, 't', RRQ_LINE); tadd(a, 't', [['^ DUT ', 'c1'], ['พอร์ตต้นทาง 49152', 'dim']]); hl(a, ['hlDut']); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'ซ้ายของ > คือ DUT ที่ขอ'); },
   a => { tadd(a, 't', [['            ^ tester ', 'c2'], ['พอร์ต 69 = TFTP ', 'c4'], ['ชื่อไฟล์', 'c3']]); hl(a, ['hlTst']); chipAt(a, [3.2, 7.5, 1.4], 0, -20, 'ขวาของ > คือ tester ที่ต้องมีไฟล์'); },
   a => { hl(a, ['hlTst']); chipAt(a, [3.2, 7.5, 1.4], 0, -20, 'มี RRQ แต่ไม่มีใครตอบ: TFTP ไม่ได้เปิด หรือไม่มีไฟล์', 'bad'); },
   a => { tadd(a, 't', {t: "$ sudo tcpdump -i eno1 -nn 'host 10.0.7.12 and not port 22'"}); chipAt(a, LENS, 14, -26, 'ตัด ssh ของเราเองออก'); },
   a => { tadd(a, 't', {t: 'tcpdump: eno1: You don\'t have permission ... (ลืม sudo)', c: 'warn'}); chipAt(a, LENS, 14, -26, 'ดักต้อง sudo  อ่านไฟล์ไม่ต้อง', 'may'); }],
  [a => { hl(a, ['hlTst']); tfocus(a, 't'); tset(a, 't', [{t: 'tdev@tester-07:~$ ls images/', c: 'cmd'}, {t: 'sonic-broadcom.bin', c: 'dim'}]); chipAt(a, [3.2, 7.5, 1.4], 0, -20, 'tester เป็นฝ่ายแจกไฟล์'); a.pan(300); },
   a => { fire(ttype(a, 't', '$ python3 -m http.server 8080 -b 10.0.7.7 -d images', 2000)); chipAt(a, [3.2, 7.5, 1.4], 0, -20, '-b รับเฉพาะ IP ฝั่ง DUT'); },
   a => { hl(a, ['hlTst']); chipAt(a, [3.2, 7.5, 1.4], 0, -20, '-d แจกเฉพาะโฟลเดอร์ images', 'may'); },
   a => { hl(a, ['hlCab']); tfocus(a, 'd'); chipAt(a, [9.4, 6, .05], 14, -26, 'GET ขอไฟล์  แล้วไฟล์ไหลกลับ'); },
   a => { tfocus(a, 't'); hl(a, ['hlTst']); chipAt(a, [3.2, 7.5, 1.4], 0, -20, '200 = ส่งได้  404 = ชื่อผิด'); },
   a => { tfocus(a, 'd'); hl(a, ['hlDut']); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'curl -f เจอ 404 จะจบด้วย exit code 22'); },
   a => { hl(a, ['hlDut']); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'ไม่มี -f: เก็บหน้า error เป็นชื่อ image', 'bad'); },
   a => { tfocus(a, 't'); tadd(a, 't', {t: '^C  Keyboard interrupt received, exiting.', c: 'dim'}); chipAt(a, [3.2, 7.5, 1.4], 0, -20, 'ส่งเสร็จกด Ctrl+C ปิดทันที'); }],
  [a => { hl(a, ['hlTst', 'hlDut']); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'มาถึงแล้ว แต่ใช่ไฟล์เดียวกันไหม'); },
   a => { tfocus(a, 't'); tadd(a, 't', {t: '$ sha256sum images/sonic-broadcom.bin'}); tadd(a, 't', {t: HASH_OK.slice(0, 58) + '…', c: 'ok'}); R.shaT = short(HASH_OK); readout(a, 3); chipAt(a, [3.2, 7.5, 1.4], 0, -20, 'ค่ายาว 64 ตัวอักษร'); },
   a => { tfocus(a, 'd'); const h = sha256(flipped(4242 * 8 + 3)); tadd(a, 'd', {t: '$ sha256sum sonic-broadcom.bin'}); tadd(a, 'd', {t: h.slice(0, 58) + '…', c: 'bad'}); R.shaD = short(h); readout(a, 3); hl(a, ['hlDut']); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'ขนาดเท่ากัน แต่ sha ต่าง', 'bad'); },
   a => { tadd(a, 'd', {t: '$ rm sonic-broadcom.bin   (ห้ามติดตั้ง โหลดใหม่)', c: 'warn'}); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'ไม่ตรง ห้ามติดตั้ง ลบแล้วโหลดใหม่', 'bad'); },
   a => { hl(a, ['hlCab']); spd = 111; chipAt(a, [9.4, 6, .05], 14, -26, '1180 MB ที่ราว 110 MB/s = ลิงก์ 1000'); },
   a => { hl(a, ['hlCab']); spd = 11; chipAt(a, [9.4, 6, .05], 14, -26, 'ราว 11 MB/s = ลิงก์ตกเหลือ 100 ดู ethtool', 'may'); },
   a => { spd = 111; tfocus(a, 'd'); tset(a, 'd', [{t: 'ONIE:/ # onie-nos-install http://10.0.7.7:8080/sonic-broadcom.bin'}]); R.shaD = short(HASH_OK); readout(a, 3); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'sha ตรงแล้วจึงติดตั้ง'); },
   a => { tadd(a, 'd', {t: '# tftp: ใช้เมื่อไม่มีทางอื่น ONIE แนะนำ HTTP', c: 'dim'}); chipAt(a, [11.6, -.5, 1.3], 0, -20, 'tftp ใช้เมื่อไม่มีทางอื่น'); }]
];
let spd = 111;
async function streamLoop(api) {
  do {
    await Promise.all([travel(api, 3, 'image', 'grn', false, spd > 50 ? 1400 : 4200), api.sleep(spd > 50 ? 500 : 1500).then(() => travel(api, 4, 'image', 'grn', false, spd > 50 ? 1400 : 4200))]);
  } while (talking());
}
async function httpLoop(api) {
  let n = 0;
  do {
    const bad = n % 3 === 2;
    TB.d.push({t: `$ curl -fO http://10.0.7.7:8080/${bad ? 'sonic.bin' : 'sonic-broadcom.bin'}`, c: 'cmd'}); trender(api, 'd');
    TB.d.push({t: '', c: 'dim'});
    await download(api, {name: bad ? 1 : 0});
    n++; await api.sleep(900);
  } while (talking());
}

/* ---------- lab ---------- */
const LB = {b: true, d: true, f: true, name: 0, link: 1000, bad: false};
let labRes = null;
function labCard(api) {
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(([val, t]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${E(t)}</option>`).join('')}</select>`;
  api.cardA('ตั้งค่าการส่ง image', 'ตัวอย่าง', `<div class="x317-grid">
    <label>server ฝั่ง tester ${sel('lsrv', [['bd', 'ใส่ -b และ -d'], ['b', 'ใส่แค่ -b'], ['d', 'ใส่แค่ -d'], ['', 'ไม่ใส่ทั้งคู่']], (LB.b ? 'b' : '') + (LB.d ? 'd' : ''))}</label>
    <label>DUT ขอไฟล์ชื่อ ${sel('lname', [[0, 'sonic-broadcom.bin'], [1, 'sonic.bin']], LB.name)}</label>
    <label>คำสั่งฝั่ง DUT ${sel('lf', [[1, 'curl -fO'], [0, 'curl -O']], LB.f ? 1 : 0)}</label>
    <label>ลิงก์ mgmt ${sel('llink', [[1000, '1000 Mb/s'], [100, '100 Mb/s (ตก)']], LB.link)}</label>
    <label>ระหว่างทาง ${sel('lbad', [[0, 'ไฟล์ครบ'], [1, 'บิตเพี้ยน 1 บิต']], LB.bad ? 1 : 0)}</label></div>
    <p class="defnote">ตั้งค่าแล้วกด <b>ส่งไฟล์</b> แล้วดูว่า sha ตรงไหมและควรติดตั้งหรือไม่</p>`);
  api.A.onchange = e => {
    const v = e.target.value, id = e.target.id;
    if (id === 'lsrv') { LB.b = v.includes('b'); LB.d = v.includes('d'); }
    if (id === 'lname') LB.name = +v; if (id === 'lf') LB.f = v === '1'; if (id === 'llink') LB.link = +v; if (id === 'lbad') LB.bad = v === '1';
  };
}
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>⚡</i>ส่ง image ให้ DUT ด้วยตัวเอง</h3><p>เลือกค่าทางซ้ายแล้วกด <b>ส่งไฟล์</b> ห้องทดลองนี้คำนวณ <b>SHA-256 จริง</b> ของไฟล์ตัวอย่างทั้งสองฝั่ง และคำนวณความเร็วจากลิงก์ที่เลือก</p></div>`;
  const items = [];
  if (!LB.b) items.push('ไม่ใส่ <code>-b</code> ทำให้เครือข่ายโรงงานเข้าถึง server นี้ได้ด้วย');
  if (!LB.d) items.push('ไม่ใส่ <code>-d</code> ทำให้ทุกไฟล์ในโฟลเดอร์ที่รันอยู่ถูกแจก รวมถึง ssh key ถ้ารันใน home');
  if (r.status === 404) items.push(LB.f ? 'curl จบด้วย exit code 22 และไม่เก็บไฟล์ จึงรู้ทันทีว่าชื่อไฟล์ผิด' : '<b>ไม่มี -f</b> curl เก็บหน้า 404 ไว้เป็นชื่อเดียวกับ image แล้วจบแบบไม่มี error');
  if (r.status === 200 && LB.link === 100) items.push(`ความเร็วราว ${r.rate} MB/s แปลว่าลิงก์ตกเหลือ 100 ให้ไปดู <code>ethtool</code>`);
  const verdict = r.status !== 200 ? (LB.f ? ['แก้ชื่อไฟล์แล้วโหลดใหม่', 'may'] : ['ไฟล์ที่ได้เป็นหน้า error ห้ามติดตั้ง', 'bad']) : r.same ? ['sha ตรงกัน ติดตั้งได้', 'ok'] : ['sha ไม่ตรง ห้ามติดตั้ง ลบแล้วโหลดใหม่', 'bad'];
  return `<div class="blk stepc"><h3><i>${verdict[1] === 'ok' ? '✓' : '✕'}</i>${E(verdict[0])}</h3><p>HTTP ${r.status}, curl exit code ${r.exit}${r.status === 200 ? `, โหลด 1180 MB ใช้เวลาราว ${(1180 / r.rate).toFixed(0)} วินาที` : ''}</p></div>
   ${r.status === 200 ? `<div class="blk"><div class="kv"><div>tester</div><div><code>${short(r.t)}</code></div><div>DUT</div><div><code>${short(r.d)}</code> ${api.res(r.same ? 'ตรง' : 'ไม่ตรง', r.same ? 'ok' : 'bad')}</div></div></div>` : ''}
   ${items.length ? `<div class="blk miss"><h4>สิ่งที่ควรแก้</h4><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-17',
  title: 'tcpdump และส่งไฟล์ image',
  sub: 'บางครั้งต้องเห็นกับตาว่า DUT ส่งอะไรออกมาทางสาย mgmt และงานที่ใช้สาย mgmt บ่อยที่สุดคือการส่งไฟล์ image ให้ DUT อย่างปลอดภัยและได้ไฟล์ที่ถูกต้อง',
  cap: 'tester-07 ต่อสาย mgmt เข้า SW-800 ที่อยู่ใน ONIE ชื่อเครื่อง IP MAC และค่าในจอเป็นตัวอย่าง',
  alt: 'เครื่อง tester ต่อสาย LAN เข้าพอร์ต MGMT ของสวิตช์ มีหน้าจอ terminal สองฝั่ง',
  view: [1040, 600],
  css: `
#scene .x317-term .tbg{fill:#1d2227;stroke:#0d1013;stroke-width:1.2}
#scene .x317-term .tbar{fill:#2f363d}
#scene .x317-term .d1{fill:#e0605a}#scene .x317-term .d2{fill:#e2b33f}#scene .x317-term .d3{fill:#5fbf6a}
#scene .x317-term .ttl{font:600 12.5px var(--mono);fill:#c9d1d9}
#scene .x317-term .tl{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}
#scene .x317-term .tfr{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .3s}
#scene .x317-term .tfr.on{opacity:1}
#scene .tl.cmd{fill:#8fe0b9}#scene .tl.ok,#scene tspan.ok{fill:#8fe0b9}#scene .tl.bad{fill:#ff8a8a}#scene .tl.warn{fill:#f4c64e}#scene .tl.dim,#scene tspan.dim{fill:#9aa5b1}
#scene tspan.c1{fill:#9cc4ff}#scene tspan.c2{fill:#8fe0b9}#scene tspan.c3{fill:#f4c64e}#scene tspan.c4{fill:#ff8a8a}#scene tspan.c5{fill:#d0b3ff}
#scene .x317-cab{fill:none;stroke:#2f6fd8;stroke-width:5;stroke-linejoin:round;stroke-linecap:round}
#scene .x317-cab2{fill:none;stroke:#8fb8ff;stroke-width:1.5;stroke-linejoin:round;opacity:.7}
#scene .x317-hole{fill:#101316;stroke:#6b7279;stroke-width:.8}
#scene .x317-act{fill:#3b4a3f}#scene .x317-act.lit{fill:#6bff8f}
#scene .x317-link{fill:#3ad16a}
#scene .x317-lens circle{fill:var(--ysoft);fill-opacity:.45;stroke:var(--fs);stroke-width:3}
#scene .x317-lens line{stroke:var(--fs);stroke-width:5;stroke-linecap:round}
#scene .x317-lens.hit circle{fill:var(--y);fill-opacity:.8}
#scene .x317-lens text{font:600 12px var(--mono);fill:var(--ink)}
#scene .x317-pk{transition:opacity .25s}
#scene .x317-pk rect{stroke-width:1.2;rx:4}
#scene .x317-pk text{font:600 12px var(--mono)}
#scene .x317-pk.blu rect{fill:#dbe7ff;stroke:#2440c4}#scene .x317-pk.blu text{fill:#1b2a7a}
#scene .x317-pk.vio rect{fill:#ece2ff;stroke:#6b3fc4}#scene .x317-pk.vio text{fill:#3d1d80}
#scene .x317-pk.grn rect{fill:#dff5e8;stroke:#1d9a57}#scene .x317-pk.grn text{fill:#0f5a33}
#scene .x317-pk.red rect{fill:#d23a3a;stroke:#7a1d1d}#scene .x317-pk.red text{fill:#fff}
#scene .x317-hl{fill:none;stroke:var(--y);stroke-width:3;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}
#scene .x317-hl.on{opacity:1}
#scene .x317-tag{font:600 9px var(--mono);fill:#333}
#scene .x317-w{font:600 12px var(--mono);fill:#f2f2f2}
#scene .x317-lbl{font:600 13.5px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x317-sb{font:500 12px var(--mono);fill:var(--ink2);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
.x317-kv{padding:6px 16px 12px}
.x317-kv code{font-size:12.5px;word-break:break-all}
.x317-out{margin:0 16px 10px;padding:8px 10px;background:#1d2227;color:#e8ecef;font:500 12.5px/1.6 var(--mono);overflow-x:auto}
.x317-out div{white-space:pre-wrap;word-break:break-all}.x317-out .dim{color:#9aa5b1}.x317-out .ok{color:#8fe0b9}.x317-out .bad{color:#ff8a8a}
.x317-in{padding:12px 16px 0}.x317-in input{width:100%;height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 14px var(--mono);color:var(--ink)}
.x317-kv b.c1{color:var(--blue)}.x317-kv b.c2{color:var(--g)}
b.x317-hot{color:var(--r)}
.x317-sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 16px;font-size:14px}
.x317-sl input{flex:1;min-width:140px;accent-color:var(--blue)}
.x317-sl select,.x317-grid select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 14px var(--sans);color:var(--ink)}
.x317-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 16px}
.x317-grid label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
@media (max-width:520px){.x317-grid{grid-template-columns:1fr}}
`,
  steps: [
    {t: 'tcpdump: มี packet ในสายจริงไหม',
      say: ['tcpdump คือโปรแกรมที่ดักดู packet ที่วิ่งผ่านการ์ดแลนของเครื่อง ทำให้เราเห็นกับตาว่ามีข้อมูลวิ่งอยู่ในสายจริงหรือไม่',
        'เคสในเล่มคือ DUT ค้างอยู่ใน ONIE ซึ่งเป็นตัวติดตั้งระบบของสวิตช์ แต่ไม่ยอมโหลด image ปกติ ONIE จะขอ IP ก่อน แล้วจึงหาไฟล์ติดตั้งผ่านสาย mgmt',
        'ที่เครื่อง tester-07 เราพิมพ์ sudo tcpdump -i eno1 -nn -c 6 แล้วตามด้วย filter port 67 or port 68 ซึ่งเป็นพอร์ตของ DHCP',
        'ดูกล่องสีฟ้าที่วิ่งออกจากพอร์ต MGMT ของ DUT มาที่ tester นี่คือคำขอ DHCP และต้นทางเป็น 0.0.0.0 เพราะ DUT ยังไม่มี IP',
        'บรรทัดถัดมาบอก MAC ของ DUT ซึ่งเราเอาไปเทียบกับป้ายบนเครื่อง เพื่อยืนยันว่าเป็นเครื่องที่เราคิดจริง',
        'เมื่อไม่มีใครตอบ DUT ก็ขอซ้ำอีก ถ้าเห็นคำขอซ้ำแบบนี้แต่ไม่มีคำตอบ แปลว่าไม่มี DHCP server ตอบ',
        'ถ้าดักแล้วไม่เห็น packet จาก DUT เลยสักตัว ปัญหาอยู่ที่สายหรือตัว DUT ไม่ใช่ที่ server',
        'ตัวเลือก -c 6 ทำให้ดักครบหกตัวแล้วหยุดเอง และบรรทัดท้ายต้องบอกว่า 0 packets dropped by kernel'],
      p: '`tcpdump` ดัก packet ที่วิ่งผ่านการ์ดของ tester ใช้ **ดักดูว่า DUT ขออะไร** ก่อนเปลี่ยนอะไร ถ้าไม่เห็น packet จาก DUT สักตัว ปัญหาอยู่ที่ **สายหรือ DUT** ไม่ใช่ server',
      photos: [{f: 'switch_in_rack_fibre.jpg', t: 'ช่อง RJ45 สองช่องที่ปลายขวาสุดของสวิตช์คือ mgmt และ console สาย mgmt ที่เราดักต่ออยู่ที่ช่องแบบนี้'}, {f: 'patch_cable_rj45.jpg', t: 'สาย LAN หัว RJ45 แบบที่ใช้ต่อ tester เข้าช่อง MGMT ดูหน้าสัมผัสสีทองแปดเส้นในหัวใส'}],
      kv: [['คำสั่ง', "`sudo tcpdump -i eno1 -nn -c 6 'port 67 or port 68'`"], ['ต้นทาง 0.0.0.0', 'DUT ยังไม่มี IP จึงขอ DHCP'], ['ขอซ้ำ ไม่มีคำตอบ', 'ไม่มี DHCP server ตอบ'], ['dropped by kernel', 'ต้องเป็น 0']],
      mis: ['ดักโดยไม่ใส่ `-c` แล้วลืมปิด ไฟล์ pcap โตจน **ดิสก์เต็ม** และสถานีหยุดเขียน log ให้ดู `df -h /tmp` ก่อนดักนาน ๆ', 'ส่งไฟล์ pcap ออกนอกทีม ทั้งที่ไฟล์อาจมีรหัสผ่านของ telnet หรือ HTTP แบบ basic ใช้เสร็จแล้วให้ลบ'],
      q: {q: 'ดัก DHCP ที่ tester แล้วไม่เห็น packet จาก DUT เลยสักตัว ควรสงสัยอะไรก่อน', o: ['DHCP server ตั้งค่าผิด', 'สายหรือตัว DUT', 'ไฟล์ image เสีย'], a: 1, w: 'ถ้า DUT ไม่ส่งอะไรออกมาเลย คำขอยังไม่ถึง server ด้วยซ้ำ ปัญหาจึงอยู่ที่สาย ช่องที่เสียบ หรือตัว DUT'}},
    {t: 'filter และการอ่านบรรทัด TFTP',
      say: ['tcpdump มีตัวเลือกไม่กี่ตัวที่ใช้บ่อย -i บอกว่าจะดักที่การ์ดไหน ส่วน -nn ทำให้แสดง IP และเลขพอร์ตตรง ๆ โดยไม่ต้องแปลงเป็นชื่อซึ่งช้า',
        '-c ตามด้วยตัวเลขทำให้ครบจำนวนแล้วหยุดเอง -w เขียนสิ่งที่ดักลงไฟล์ pcap ซึ่งเปิดใน Wireshark ได้ และ -r อ่านไฟล์นั้นกลับมาดู',
        'ดูกล่องสีม่วงที่ DUT ส่งมาหา tester นี่คือคำขออ่านไฟล์ทาง TFTP ซึ่งในบรรทัดจะเขียนว่า RRQ',
        'บนจอ ตัวเลขหลัง IP ตัวสุดท้ายคือพอร์ต ฝั่งซ้ายของเครื่องหมายมากกว่าคือ DUT ที่เป็นฝ่ายขอ คือ 10.0.7.12 พอร์ต 49152',
        'ฝั่งขวาคือ tester ที่ 10.0.7.7 พอร์ต 69 ซึ่งเป็นพอร์ตของ TFTP และข้อความในเครื่องหมายคำพูดคือชื่อไฟล์ที่ DUT ขอ',
        'ถ้าเห็น RRQ แต่ไม่มีใครตอบ แปลว่า tester ไม่ได้เปิด TFTP หรือไม่มีไฟล์ชื่อนั้น จึงต้องแก้ที่ฝั่ง tester',
        'ถ้าจอเต็มไปด้วยพอร์ต 22 นั่นคือ ssh ของเราเองที่ต่อเข้า DUT อยู่ ให้เติม and not port 22 ต่อท้าย filter',
        'การดักต้องใช้ sudo ถ้าลืมจะเจอ permission error แต่การอ่านไฟล์ที่ดักไว้แล้วไม่ต้องใช้ sudo'],
      p: 'อ่านบรรทัดจากซ้ายไปขวา **ซ้ายของ `>` คือฝ่ายที่ส่ง** ขวาคือฝ่ายที่รับ และตัวเลขหลัง IP ตัวสุดท้ายคือพอร์ต พอร์ต 67 กับ 68 คือ DHCP ส่วนพอร์ต 69 คือ TFTP',
      kv: [['`-i eno1`', 'ดักที่การ์ดนี้'], ['`-nn`', 'แสดง IP และพอร์ตเป็นเลข ไม่แปลงเป็นชื่อ'], ['`-w` / `-r`', 'เขียนลงไฟล์ pcap และอ่านกลับ (เปิดใน Wireshark ได้)'], ['`-e`', 'แสดง MAC ด้วย']],
      mis: ['ลืม `sudo` ตอนดัก แล้วเจอ permission error (อ่านไฟล์ไม่ต้องใช้ sudo)', 'ดักแล้วจอเต็มไปด้วยพอร์ต 22 ของ ssh ตัวเอง ให้ใส่ `and not port 22`'],
      q: {q: 'บรรทัด 10.0.7.12.49152 > 10.0.7.7.69: RRQ "onie-installer" แปลว่าอะไร', o: ['tester ส่งไฟล์ให้ DUT แล้ว', 'DUT ขออ่านไฟล์ onie-installer จาก tester ทาง TFTP', 'DUT ขอ IP จาก DHCP'], a: 1, w: 'ซ้ายของ > คือ DUT ที่ส่งคำขอ พอร์ตปลายทาง 69 คือ TFTP และ RRQ คือคำขออ่านไฟล์'}},
    {t: 'ส่ง image ด้วย http.server และ curl -fO',
      say: ['งานที่ใช้สาย mgmt บ่อยที่สุดคือส่งไฟล์ image ให้ DUT วิธีที่ง่ายคือให้ tester เปิดตัวแจกไฟล์ด้วย Python ที่มีอยู่แล้วในเครื่อง',
        'คำสั่งคือ python3 -m http.server 8080 แล้วใส่ -b 10.0.7.7 เพื่อรับเฉพาะฝั่งที่ต่อกับ DUT เครือข่ายโรงงานจึงเข้ามาไม่ได้',
        'ส่วน -d images ทำให้แจกเฉพาะไฟล์ในโฟลเดอร์ images ถ้าไม่ใส่แล้วรันใน home ทุกไฟล์รวมถึง ssh key จะถูกเปิดให้ใครก็โหลดได้',
        'ดูกล่องสีฟ้าที่วิ่งจาก DUT มาที่ tester นี่คือคำขอ GET พร้อมชื่อไฟล์ จากนั้นไฟล์จะไหลกลับไปเป็นก้อนสีเขียว',
        'ที่จอของ tester จะขึ้นหนึ่งบรรทัดต่อหนึ่งคำขอ เลข 200 แปลว่าส่งได้ ส่วน 404 แปลว่าชื่อไฟล์ผิด',
        'ฝั่ง DUT ใช้ curl -fO ตัว O เก็บไฟล์ด้วยชื่อเดิม ส่วนตัว f สำคัญมาก เพราะเมื่อเจอ 404 curl จะไม่เก็บไฟล์และจบด้วย exit code 22',
        'ถ้าลืม -f curl จะเก็บหน้า error ไว้ในชื่อเดียวกับ image แล้วจบแบบไม่มี error ทำให้เราเข้าใจผิดว่าได้ไฟล์แล้ว',
        'เมื่อส่งเสร็จ ให้กด Ctrl+C ปิด server ทันที'],
      p: 'tester เปิด `python3 -m http.server 8080 -b 10.0.7.7 -d images` แล้ว DUT เป็นฝ่ายมาขอไฟล์ด้วย `curl -fO` ตัว `-f` ทำให้ **เจอ 404 แล้ว curl ไม่เก็บไฟล์และจบด้วย exit code 22** ส่งเสร็จต้องกด Ctrl+C ปิดทันที',
      photos: [{f: 'switch_in_rack_fibre.jpg', t: 'ไฟล์ image วิ่งผ่านช่อง mgmt RJ45 ที่ปลายขวาของสวิตช์ ไม่ได้วิ่งผ่านพอร์ตข้อมูลที่มีไฟเบอร์สีเหลือง'}],
      kv: [['`-b 10.0.7.7`', 'รับเฉพาะ IP ฝั่ง DUT'], ['`-d images`', 'แจกเฉพาะโฟลเดอร์นี้'], ['ไม่ใส่พอร์ต', 'ใช้ 8000'], ['`curl -O` เจอ 404', 'เก็บหน้า error เป็นชื่อ image และจบแบบไม่ error']],
      mis: ['รัน `http.server` ใน home หรือ `/` โดยไม่ใส่ `-d` ทำให้ **ทุกไฟล์รวมถึง ssh key** เปิดให้ใครก็โหลดได้ เอกสาร Python เองบอกว่าตัวนี้ไม่เหมาะกับงาน production', 'ใช้ `curl -O` โดยไม่มี `-f` แล้วได้หน้า 404 มาในชื่อของ image'],
      q: {q: 'DUT สั่ง curl -fO แต่ชื่อไฟล์ผิด จะเกิดอะไร', o: ['ได้ไฟล์หน้า error ชื่อเดียวกับ image', 'curl ไม่เก็บไฟล์และจบด้วย exit code 22', 'tester ส่งไฟล์อื่นมาแทน'], a: 1, w: 'ตัว -f ทำให้ curl ถือว่า 404 เป็นความผิดพลาด จึงไม่เก็บไฟล์และจบด้วย exit code 22'}},
    {t: 'เทียบ sha256 และอ่านความเร็ว',
      say: ['ไฟล์ที่มาถึงแล้วยังไม่ได้แปลว่าเป็นไฟล์เดียวกับต้นทาง เราจึงต้องคำนวณ sha256 ทั้งสองฝั่งแล้วเทียบกัน',
        'sha256sum อ่านทุกไบต์ของไฟล์แล้วสรุปออกมาเป็นตัวอักษรยาว 64 ตัว ดูบรรทัดสีเขียวบนจอของ tester นี่คือค่าของไฟล์ต้นทาง',
        'ดูจอของ DUT ไฟล์มีขนาดเท่ากัน แต่ค่า sha ต่างกันเกือบทั้งหมด เพราะแค่บิตเดียวที่เพี้ยนก็ทำให้ค่านี้เปลี่ยน',
        'เมื่อค่าไม่ตรง ห้ามติดตั้ง เพราะติดตั้งไปแล้วเครื่องอาจบูตไม่ขึ้น ให้ลบไฟล์แล้วโหลดใหม่',
        'ความเร็วตอนโหลดก็บอกอะไรได้ ตัวอย่างเช่นไฟล์ 1180 MB โหลดได้ราว 110 MB ต่อวินาที ซึ่งตรงกับลิงก์ 1000 Mb/s',
        'ถ้าความเร็วเหลือราว 11 MB ต่อวินาที แปลว่าลิงก์ตกเหลือ 100 ให้ไปดูด้วย ethtool',
        'เมื่อ sha ตรงกันแล้ว ใน ONIE จะใช้คำสั่ง onie-nos-install ตามด้วย URL ของไฟล์เพื่อติดตั้ง',
        'ส่วน tftp ให้ใช้เมื่อไม่มีทางอื่นเท่านั้น เพราะ ONIE แนะนำ HTTP มากกว่า'],
      p: 'คำนวณ `sha256sum` **ทั้งสองฝั่งแล้วต้องตรงกัน** ต่างกันแม้ตัวเดียวคือคนละไฟล์ ห้ามติดตั้ง ความเร็วตอนโหลดราว 110 MB/s ตรงกับลิงก์ 1000 ถ้าเหลือราว 11 MB/s แปลว่าลิงก์ตกเหลือ 100',
      kv: [['sha256', 'ยาว 64 ตัวอักษร'], ['~110 MB/s', 'ลิงก์ 1000 Mb/s'], ['~11 MB/s', 'ลิงก์ตกเหลือ 100 ไปดู `ethtool`'], ['tftp', '`tftp 10.0.7.7 -m binary -c get sonic.bin` (tftp-hpa) หรือ `tftp -g -r sonic.bin 10.0.7.7` (busybox)']],
      mis: ['ติดตั้ง image ที่ **sha256 ไม่ตรง** ติดตั้งไปแล้วเครื่องอาจบูตไม่ขึ้น', 'ดูแค่ขนาดไฟล์ว่าเท่ากันแล้วถือว่าใช้ได้ ทั้งที่ขนาดเท่ากันยังเป็นคนละไฟล์ได้'],
      q: {q: 'ขนาดไฟล์สองฝั่งเท่ากัน แต่ sha256 ต่างกัน ควรทำอย่างไร', o: ['ติดตั้งได้เพราะขนาดเท่ากัน', 'ลบไฟล์แล้วโหลดใหม่ ห้ามติดตั้ง', 'แก้ค่า sha ให้ตรง'], a: 1, w: 'sha ต่างกันแม้ตัวเดียวแปลว่าเนื้อไฟล์ต่างกัน ติดตั้งไปอาจบูตไม่ขึ้น จึงต้องลบแล้วโหลดใหม่'}}
  ],
  draw(api) {
    I = api.iso(28, 450, 262);
    const {P, fy, fx, text, poly, pts} = I, c = I.cbox;
    let s = I.grid(-2, 20, -4, 13) + termSVG('t') + termSVG('d');
    // tester-07: light grey 1U server
    s += c(0, 7.5, 0, 6.5, 3.6, 1.4, '#c4c9cf');
    for (let k = 0; k < 6; k++) s += fy(11.1, .4 + k * .5, .7 + k * .5, .35, 1.05, 'x317-hole');
    s += fy(11.1, 4.9, 6.1, .55, .85, 'x317-hole') + `<circle cx="${P(5.9, 11.1, 1.12)[0].toFixed(1)}" cy="${P(5.9, 11.1, 1.12)[1].toFixed(1)}" r="2.6" class="x317-link"/>`;
    s += fx(6.5, 8.5, 9.3, .35, 1.0, 'x317-hole') + fx(6.5, 8.55, 8.75, 1.05, 1.2, 'x317-act') + fx(6.5, 9.05, 9.25, 1.05, 1.2, 'x317-link');
    s += text(6.5, 8.9, 1.25, 'eno1', 'x317-sb', -6);
    s += text(3.2, 9.3, 1.4, 'tester-07', 'x317-lbl', -26) + text(3.2, 9.3, 1.4, '10.0.7.7', 'x317-sb', -10);
    // SW-800: dark 1U switch, front face at y = 2
    s += c(5, -3, 0, 13.2, 5, 1.3, '#2c3036');
    s += fy(2, 5.4, 6.3, .3, .9, 'x317-hole') + fy(2, 5.45, 5.7, .95, 1.1, 'x317-act') + fy(2, 6.0, 6.25, .95, 1.1, 'x317-link');
    s += fy(2, 6.6, 7.4, .3, .9, 'x317-hole');
    for (let k = 0; k < 8; k++) { const x = 8 + k * 1.2; s += fy(2, x, x + .95, .25, .85, 'x317-qs') + fy(2, x + .1, x + .85, .35, .75, 'x317-hole') + fy(2, x + .3, x + .65, .92, 1.05, 'x317-off'); }
    s += text(5.85, 2, 0, 'MGMT', 'x317-sb', 15) + text(7, 2, 0, 'CON', 'x317-sb', 30);
    s += text(11.6, -.5, 1.3, 'SW-800 (DUT)', 'x317-lbl', -16) + text(11.6, -.5, 1.3, '10.0.7.12', 'x317-sb', 0);
    // serial / MAC label on the lid
    s += c(6.0, -2.7, 1.3, 3.8, 1.5, .02, '#eef0f2') + text(7.9, -1.95, 1.32, 'S/N SW8A1234567', 'x317-tag', -2) + text(7.9, -1.95, 1.32, '3c:2c:99:aa:bb:cc', 'x317-tag', 9);
    // cable
    s += `<polyline class="x317-cab" points="${pts(CABLE)}"/><polyline class="x317-cab2" points="${pts(CABLE)}"/>`;
    // lens (tcpdump)
    const [lx, ly] = P(...LENS);
    s += `<g class="x317-lens" id="lens"><line x1="${lx + 14}" y1="${ly + 14}" x2="${lx + 30}" y2="${ly + 30}"/><circle cx="${lx}" cy="${ly}" r="18"/><text x="${lx + 34}" y="${ly + 46}">tcpdump</text></g>`;
    // highlights
    const hb = (id, a) => `<polygon class="x317-hl" id="${id}" points="${pts(a)}"/>`;
    s += hb('hlTst', [[-.3, 7.2, 1.4], [6.8, 7.2, 1.4], [6.8, 11.4, 1.4], [-.3, 11.4, 1.4]]);
    s += hb('hlDut', [[4.7, -3.3, 1.3], [18.5, -3.3, 1.3], [18.5, 2.3, 1.3], [4.7, 2.3, 1.3]]);
    s += hb('hlMg', [[5.2, 2.05, .1], [6.5, 2.05, .1], [6.5, 2.05, 1.25], [5.2, 2.05, 1.25]]);
    s += hb('hlTag', [[5.8, -2.9, 1.33], [10, -2.9, 1.33], [10, -1, 1.33], [5.8, -1, 1.33]]);
    s += `<polyline class="x317-hl" id="hlCab" points="${pts(CABLE)}"/>`;
    s += `<circle class="x317-hl" id="hlLens" cx="${lx}" cy="${ly}" r="25"/>`;
    for (let k = 0; k < PK; k++) s += `<g class="x317-pk" id="pk${k}" style="opacity:0"><rect x="-30" y="-30" width="60" height="22"/><text x="0" y="-14.5" text-anchor="middle"></text></g>`;
    return s;
  },
  before(api, k) {
    api.chip(null); hidePk(api); hl(api, []); tfocus(api, null); spd = 111; dhcpN = 0;
    Object.assign(R, {cap: 0, drop: 0, last: '-', http: '-', exit: '-', bytes: 0, rate: 0, shaT: '-', shaD: '-'});
    if (k === 0) { tset(api, 't', [{t: 'tdev@tester-07:~$', c: 'cmd'}]); tset(api, 'd', [{t: 'ONIE:/ #'}]); }
    if (k === 1) { tset(api, 't', [{t: 'tdev@tester-07:~$', c: 'cmd'}]); tset(api, 'd', [{t: 'ONIE:/ #'}]); }
    if (k === 2) { tset(api, 't', [{t: 'tdev@tester-07:~$', c: 'cmd'}]); tset(api, 'd', [{t: 'ONIE:/ # (ได้ IP 10.0.7.12 แล้ว)', c: 'dim'}]); }
    if (k === 3) { tset(api, 't', [{t: '"GET /sonic-broadcom.bin HTTP/1.1" 200 -', c: 'ok'}]); tset(api, 'd', [{t: '$ curl -fO http://10.0.7.7:8080/sonic-broadcom.bin'}, {t: '100% [####################] 1180M 111M/s', c: 'dim'}]); R.http = 200; R.exit = '0'; R.bytes = 1180; R.rate = 111; }
    readout(api, k);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    const t = [blink(api)];
    if (k === 0) t.push(dhcpLoop(api));
    if (k === 1) t.push(rrqLoop(api));
    if (k === 2) t.push(httpLoop(api));
    if (k === 3) t.push(streamLoop(api));
    await Promise.all(t);
    hidePk(api); api.chip(null); hl(api, []); tfocus(api, null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hl(api, ['hlTst']); tfocus(api, 't'); api.chip(null); }
      if (i === 1) { hl(api, ['hlDut']); tfocus(api, 'd'); }
      if (i === 2) { hl(api, ['hlCab']); fire(travel(api, 3, 'image', 'grn', false, 1800)); }
      if (i === 3) { hl(api, ['hlDut', 'hlTst']); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ส่ง image เอง', run: 'ส่งไฟล์',
    photos: [{f: 'patch_cable_rj45.jpg', t: 'ถ้าความเร็วตกเหลือราว 11 MB/s ให้ลองดูสาย LAN ที่ต่อช่อง MGMT และหัว RJ45 แบบนี้ แล้วเช็กด้วย ethtool'}],
    say: ['ในห้องทดลองนี้ เราจะส่งไฟล์ image จาก tester ไปให้ DUT ด้วยตัวเอง',
      'เลือกว่าจะเปิด server แบบไหน DUT ขอไฟล์ชื่ออะไร ใช้ curl แบบมี f หรือไม่ และลิงก์ mgmt วิ่งที่ความเร็วเท่าไร',
      'จากนั้นกดส่งไฟล์ แล้วดูก้อนสีเขียวที่ไหลไปหา DUT พร้อมความเร็วในการ์ดด้านล่าง',
      'เมื่อโหลดเสร็จ ห้องทดลองจะคำนวณ sha256 จริงทั้งสองฝั่ง ให้ตัดสินว่าติดตั้งได้หรือต้องโหลดใหม่'],
    enter(api) {
      api.chip(null); hidePk(api); hl(api, []); labRes = null;
      tset(api, 't', [{t: 'tdev@tester-07:~$', c: 'cmd'}]); tset(api, 'd', [{t: 'ONIE:/ #'}]);
      Object.assign(R, {http: '-', exit: '-', bytes: 0, rate: 0, shaT: '-', shaD: '-'}); readout(api, 2);
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      api.chip(null); labRes = null; api.side(labSide(api));
      tset(api, 't', [{t: `$ python3 -m http.server 8080${LB.b ? ' -b 10.0.7.7' : ''}${LB.d ? ' -d images' : ''}`, c: 'cmd'}, {t: `Serving HTTP on ${LB.b ? '10.0.7.7' : '0.0.0.0'} port 8080 ...`, c: LB.b ? 'dim' : 'warn'}]);
      tset(api, 'd', [{t: `$ curl -${LB.f ? 'f' : ''}O http://10.0.7.7:8080/${NAMES[LB.name]}`, c: 'cmd'}, {t: '', c: 'dim'}]);
      hl(api, ['hlCab']); tfocus(api, 'd');
      const rate = LB.link === 1000 ? 111 : 11;
      const r = await download(api, {name: LB.name, f: LB.f, rate, bad: LB.bad});
      const res = {status: r.ok ? 200 : 404, exit: r.ok ? 0 : LB.f ? 22 : 0, rate};
      if (r.ok) {
        const d = LB.bad ? sha256(flipped(4242 * 8 + 3)) : HASH_OK;
        tadd(api, 't', {t: '$ sha256sum images/sonic-broadcom.bin', c: 'cmd'}); tadd(api, 't', {t: HASH_OK.slice(0, 58) + '…', c: 'ok'});
        tadd(api, 'd', {t: '$ sha256sum sonic-broadcom.bin', c: 'cmd'}); tadd(api, 'd', {t: d.slice(0, 58) + '…', c: d === HASH_OK ? 'ok' : 'bad'});
        R.shaT = short(HASH_OK); R.shaD = short(d); readout(api, 2);
        Object.assign(res, {t: HASH_OK, d, same: d === HASH_OK});
        const [x, y] = I.P(11.6, -.5, 1.3); api.chip(x, y - 20, res.same ? 'sha ตรงกัน ติดตั้งได้' : 'sha ไม่ตรง ห้ามติดตั้ง', res.same ? '' : 'bad');
      } else { const [x, y] = I.P(11.6, -.5, 1.3); api.chip(x, y - 20, LB.f ? 'curl exit 22: ชื่อไฟล์ผิด' : 'ได้หน้า 404 มาในชื่อ image', LB.f ? 'may' : 'bad'); }
      hl(api, []); tfocus(api, null); labRes = res; api.side(labSide(api));
    }
  }
});
}
