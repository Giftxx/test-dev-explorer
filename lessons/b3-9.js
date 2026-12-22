/* สรุป Linux หน้างาน (เล่ม 3) · หน้า 09 dmidecode, RAM, SSD และเทียบ golden
   Facts: TestBench/handbook/summary4/p09_inventory.py (deeper: handbook-linux/src/L4.py 4.4-4.7)
   Real computation: exact string compare against golden, DIMM count from dmidecode vs free total,
   smartctl exit-code bitmask (rc & 8 ...), LCS line diff with exit code (diff -u style). */
{
const E = TDX.api.esc;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let I;
const K = 36, Z = .35;

/* ---------- maths ---------- */
// line diff (longest common subsequence), like diff -u without context trimming
function diffLines(a, b) {
  const n = a.length, m = b.length, L = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', a[i++]]);
    else out.push(['+', b[j++]]);
  }
  while (i < n) out.push(['-', a[i++]]);
  while (j < m) out.push(['+', b[j++]]);
  return out;
}
const SMART_BITS = {1: 'เปิดอุปกรณ์ไม่ได้ (ชื่อผิด หรือลืม sudo) ยังไม่ใช่ผลสุขภาพ', 2: 'คำสั่ง SMART หรือ ATA บางคำสั่งล้มเหลว', 3: 'DISK FAILING ดิสก์กำลังเสีย', 6: 'error log มีรายการ'};
const KERNEL_KEEP = .95; // card assumption so 16 GB -> about 15Gi and 8 GB -> 7.6Gi, the book's sample numbers

/* ---------- sample data ---------- */
const GOLD = {
  'bios.txt': ['SW800.1.07'],
  'mem.txt': ['DIMM0 8 GB', 'DIMM1 8 GB'],
  'pci.txt': ['0108: 144d:a808', '0200: 14e4:f900', '0200: 8086:1533'],
  'disk.txt': ['nvme0n1 238.5G SAMSUNG MZ1LB256HAJQ-000']
};
const FILES = Object.keys(GOLD);
const FAULTS = [
  {k: 'dimm', t: 'DIMM1 หลุด ไม่มีแผง RAM'},
  {k: 'bios', t: 'BIOS เป็นเวอร์ชัน 1.05'},
  {k: 'asic', t: 'ASIC หายจากรายการ PCIe'},
  {k: 'ssd', t: 'SSD มี media_errors'}
];
function collect(F) {
  return {
    'bios.txt': [F.bios ? 'SW800.1.05' : 'SW800.1.07'],
    'mem.txt': ['DIMM0 8 GB', F.dimm ? 'DIMM1 No Module Installed' : 'DIMM1 8 GB'],
    'pci.txt': GOLD['pci.txt'].filter(l => !(F.asic && l.includes('f900'))),
    'disk.txt': GOLD['disk.txt'].slice()
  };
}
const SMART = {
  ok: {t: 'ของใหม่ปกติ', v: {critical_warning: 0, available_spare: 100, available_spare_threshold: 10, percentage_used: 1, power_on_hours: 31, media_errors: 0}},
  old: {t: 'ชั่วโมงใช้งานหลายพัน', v: {critical_warning: 0, available_spare: 100, available_spare_threshold: 10, percentage_used: 9, power_on_hours: 6120, media_errors: 0}},
  bad: {t: 'media_errors ขึ้น', v: {critical_warning: 0, available_spare: 100, available_spare_threshold: 10, percentage_used: 1, power_on_hours: 31, media_errors: 12}}
};
const smartFlag = (k, v, all) => {
  if (k === 'critical_warning' || k === 'media_errors') return v === 0 ? ['ต้องเป็น 0', 'ok'] : ['ไม่ใช่ 0', 'bad'];
  if (k === 'available_spare') return v > all.available_spare_threshold ? ['เกิน threshold', 'ok'] : ['ไม่เกิน threshold', 'bad'];
  if (k === 'percentage_used') return v <= 5 ? ['ของใหม่ควรต่ำ', 'ok'] : ['สูงสำหรับของใหม่', 'may'];
  if (k === 'power_on_hours') return v < 1000 ? ['ปกติของใหม่', 'ok'] : ['หลายพัน อาจเป็นของเก่า', 'may'];
  return ['', ''];
};

/* ---------- state ---------- */
let dimm = [true, false], bv = 'SW800.1.07', dtype = 1, rc = 72, smartKey = 'ok', dfile = 'bios.txt';
let nowTxt = {'bios.txt': 'SW800.1.05', 'mem.txt': 'DIMM0 8 GB\nDIMM1 8 GB', 'pci.txt': '0108: 144d:a808\n0200: 8086:1533', 'disk.txt': GOLD['disk.txt'][0]};
let LF = {dimm: true, bios: true, asic: false, ssd: false}, labRes = null;

/* ---------- motion ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
let R = {}, FLOWS = [], DOTS = [], ph = 0, blinkSSD = false;
function ptAt(pts, t) {
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let d = t * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[0];
}
function frame(api, dt) {
  ph += dt * .00042;
  let u = 0;
  for (const [r, n, sp, c] of FLOWS) {
    const pts = R[r]; if (!pts) continue;
    for (let k = 0; k < n && u < DOTS.length; k++) { const e = DOTS[u++]; e.setAttribute('class', 'x309-dot ' + (c || '')); api.at(e, ptAt(pts, (ph * sp + k / n) % 1)); }
  }
  for (; u < DOTS.length; u++) DOTS[u].setAttribute('class', 'x309-dot off');
  const cur = api.q('#tcur'); if (cur) cur.style.opacity = (ph * 9) % 1 < .5 ? 1 : 0;
  const led = api.q('#ssdled'); if (led) led.style.opacity = blinkSSD ? ((ph * 13) % 1 < .5 ? 1 : .25) : .9;
}
async function ambient(api) {
  do {
    let last = 0;
    await api.tween(1400, (e, k) => { const d = (k - last) * 1400; last = k; frame(api, d); });
    if (reduced()) await api.sleep(700);
  } while (talking());
}
async function runFor(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }

/* ---------- terminal ---------- */
const TX = 668, TY = 14, TW = 366, LH = 17.5, NL = 16, T0 = TY + 46;
let tTok = 0, tLines = [];
function tShow(api, i, s, c) { const e = api.q('#tl' + i); if (!e) return; e.textContent = s; e.setAttribute('class', 'x309-tl ' + (c || '')); }
function tCur(api, i, n) { const c = api.q('#tcur'); if (c) { c.setAttribute('x', (TX + 12 + n * 7.53).toFixed(1)); c.setAttribute('y', (T0 + i * LH - 11).toFixed(1)); } }
// lines: [[text, cls]] cls 'cmd' is typed
function term(api, lines, type = true) {
  const tok = ++tTok; tLines = lines.slice(-NL);
  for (let i = 0; i < NL; i++) tShow(api, i, '', '');
  if (!type || reduced()) { tLines.forEach((l, i) => tShow(api, i, l[0], l[1])); tCur(api, tLines.length, 0); return Promise.resolve(); }
  return (async () => {
    for (let i = 0; i < tLines.length; i++) {
      const [s, c] = tLines[i];
      if (c === 'cmd') {
        for (let k = 1; k <= s.length; k += 2) { if (tok !== tTok) return; tShow(api, i, s.slice(0, k), c); tCur(api, i, k); await api.sleep(26); }
        tShow(api, i, s, c); await api.sleep(240);
      } else { if (tok !== tTok) return; tShow(api, i, s, c); tCur(api, i + 1, 0); await api.sleep(80); }
    }
    if (tok === tTok) tCur(api, tLines.length, 0);
  })();
}
const tMark = (api, i, c) => { const e = api.q('#tl' + i); if (e && tLines[i]) e.setAttribute('class', 'x309-tl ' + (tLines[i][1] || '') + ' ' + c); };
const cmd = s => ['$ ' + s, 'cmd'];
const OUT = {
  t0: [cmd('sudo dmidecode -t 0'), ['Handle 0x0000, DMI type 0, 26 bytes'], ['BIOS Information'], ['  Version: SW800.1.07']],
  t1: [cmd('sudo dmidecode -t system'), ['Handle 0x0001, DMI type 1, 27 bytes'], ['System Information'], ['  Manufacturer: To be filled by O.E.M.'], ['  Product Name: SW-800-CPU'], ['  Serial Number: C8CPU2612A0012']],
  bios: [cmd('sudo dmidecode -s bios-version'), ['SW800.1.07']],
  t17: d => [cmd('sudo dmidecode -t 17 | grep -E ...'), ...d.flatMap((x, i) => [[`    Size: ${x ? '8 GB' : 'No Module Installed'}`, x ? '' : 'bad'], [`    Locator: DIMM${i}`]])],
  free: d => { const gb = d.filter(Boolean).length * 8, t = gb * KERNEL_KEEP; return [cmd('free -h'), ['        total   used   free  available'], [`Mem:   ${(t >= 10 ? Math.round(t) + 'Gi' : t.toFixed(1) + 'Gi').padStart(6)}   1.2Gi  ...   ...`, gb < 16 ? 'bad' : 'ok']]; },
  smart: v => [cmd('sudo nvme smart-log /dev/nvme0'), ...Object.entries(v).map(([k, x]) => [`${k.padEnd(26)}: ${x}${/spare|used/.test(k) ? '%' : ''}`, smartFlag(k, x, v)[1] === 'ok' ? '' : smartFlag(k, x, v)[1]])],
  rc: r => [cmd('sudo smartctl -H /dev/nvme0; echo $?'), ['...'], [String(r), r & 8 ? 'bad' : r ? 'may' : 'ok']]
};

/* ---------- scene helpers ---------- */
const on = (api, ids) => { api.qa('.x309-h').forEach(e => e.classList.remove('on')); ids.forEach(i => api.q('#h' + i)?.classList.add('on')); };
const chipP = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); };
function showDimm(api) { [0, 1].forEach(i => { const g = api.q('#stick' + i); if (g) g.style.opacity = dimm[i] ? 1 : 0; api.q('#hD' + i)?.classList.toggle('miss', !dimm[i]); }); }
function panel(api, which) { api.q('#bom').style.display = which === 'bom' ? '' : 'none'; api.q('#dg').style.display = which === 'dg' ? '' : 'none'; }
function bomMark(api, i, txt, c) { const e = api.q('#bm' + i); if (e) { e.textContent = txt; e.setAttribute('class', 'x309-bm ' + (c || '')); } }
function nowFiles(api, n, bad = []) {
  FILES.forEach((f, i) => { const e = api.q('#nf' + i); if (e) { e.style.opacity = i < n ? 1 : .15; e.classList.toggle('bad', bad.includes(f)); } });
  const t = api.q('#fnt'); if (t) t.textContent = n ? `เก็บแล้ว ${n} ไฟล์` : 'collect.sh บน DUT';
}
function verdict(api, st, code) {
  const g = api.q('#dres'); if (!g) return;
  g.setAttribute('class', 'x309-res ' + (st || ''));
  api.q('#dresT').textContent = code == null ? 'exit ?' : 'exit ' + code;
  api.q('#dresS').textContent = st === 'ok' ? 'PASS' : st === 'bad' ? 'FAIL' : 'รอผล';
}
const logT = api => (api.B.onclick = null, api.cardB('ผลที่เช็กแล้ว', 'ค่าตัวอย่าง', api.logTable(['เช็ก', 'ได้', 'เทียบกับ', 'ผล'], 'ยังไม่ได้เช็ก')));

/* ---------- cards ---------- */
function cardDmi(api) {
  const out = dtype === 0 ? OUT.t0 : dtype === 1 ? OUT.t1 : OUT.t17([true, true]);
  const g = 'SW800.1.07', same = bv === g;
  const chars = Array.from({length: Math.max(g.length, bv.length)}, (_, i) => `<i class="${bv[i] === g[i] ? '' : 'bad'}">${E(bv[i] ?? '·')}</i>`).join('');
  api.cardA('dmidecode อ่านตาราง SMBIOS', 'กดเลือก type แล้วลองแก้ค่าที่อ่านได้', `<div class="defs">${[[0, 'type 0 BIOS'], [1, 'type 1 System'], [17, 'type 17 ช่อง RAM']].map(([t, n]) => `<button data-t="${t}" aria-pressed="${t === dtype}">${n}</button>`).join('')}</div>
   <pre class="x309-pre">${out.map(l => E(l[0])).join('\n')}</pre>
   <label class="x309-in"><span>ค่าที่ <code>dmidecode -s bios-version</code> ตอบกลับ</span><input id="bv" value="${E(bv)}" autocomplete="off" spellcheck="false"></label>
   <div class="x309-cmp"><span>golden</span><code>${g}</code><span>ที่ได้</span><code class="x309-ch">${chars}</code></div>
   <p class="defnote">${same ? api.res('ตรงทุกตัวอักษร', 'ok') + ' ผลคือ PASS' : api.res('ไม่ตรง', 'bad') + ' ช่องสีแดงคือตัวอักษรที่ต่างจาก golden ผลคือ FAIL และห้ามอัปเดต BIOS เอง ให้ดูขั้นตอนของสายการผลิต'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; dtype = +b.dataset.t; cardDmi(api); fire(term(api, dtype === 0 ? OUT.t0 : dtype === 1 ? OUT.t1 : OUT.t17(dimm))); on(api, [dtype === 0 ? 'BIOS' : dtype === 1 ? 'LBL' : 'D0']); };
  api.A.oninput = e => { if (e.target.id !== 'bv') return; bv = e.target.value; const p = e.target.selectionStart; cardDmi(api); const el = document.getElementById('bv'); el.focus(); el.setSelectionRange(p, p); };
}
function cardRam(api) {
  const n = dimm.filter(Boolean).length, gb = n * 8, tot = gb * KERNEL_KEEP, seen = Math.round(tot / (8 * KERNEL_KEEP)), ok = n === 2;
  api.cardA('RAM: BIOS เห็นกี่แผง และ kernel ใช้ได้เท่าไร', 'กดใส่หรือถอดแผง RAM', `<div class="x309-slots">${[0, 1].map(i => `<div><b>DIMM${i}</b><span class="defs" style="padding:0">${[[true, '8 GB'], [false, 'ว่าง']].map(([v, t]) => `<button data-d="${i}" data-v="${v ? 1 : 0}" aria-pressed="${dimm[i] === v}">${t}</button>`).join('')}</span></div>`).join('')}</div>
   <pre class="x309-pre">${OUT.t17(dimm).slice(1).map(l => E(l[0])).join('\n')}</pre>
   <div class="x309-bars"><div><span>BOM</span><i><b style="width:100%"></b></i><em>16 GB</em></div><div><span>free total</span><i><b class="${ok ? 'ok' : 'bad'}" style="width:${tot / 16 * 100}%"></b></i><em>${tot >= 10 ? Math.round(tot) : tot.toFixed(1)}Gi</em></div></div>
   <p class="defnote">ใส่ RAM ${gb} GB แล้ว kernel ใช้ได้ราว ${gb} × ${KERNEL_KEEP} = <b>${tot.toFixed(1)}Gi</b> จึงเห็นราว <b>${seen}</b> แผงจาก BOM 2 แผง ${ok ? api.res('ครบตาม BOM', 'ok') : api.res('FAIL RAM หาย ' + (2 - n) + ' แผง', 'bad')}<br>การ์ดนี้สมมติว่า kernel กันไว้ราว 5 % เพื่อให้ตรงกับตัวอย่างในหนังสือ (15Gi และ 7.6Gi)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; dimm[+b.dataset.d] = b.dataset.v === '1'; showDimm(api); setFlows(api, 1); cardRam(api); fire(term(api, [...OUT.t17(dimm), ...OUT.free(dimm)], false)); };
}
function cardRc(api) {
  const bits = [7, 6, 5, 4, 3, 2, 1, 0];
  const set = bits.filter(b => rc >> b & 1).reverse();
  api.cardA('exit code ของ smartctl เป็น bitmask', 'พิมพ์ตัวเลข 0 ถึง 255 หรือกดตัวอย่าง', `<div class="defs">${[0, 2, 8, 64, 72].map(v => `<button data-r="${v}" aria-pressed="${v === rc}">${v}</button>`).join('')}<label class="x309-in" style="padding:0;flex-direction:row;align-items:center">rc <input id="rc" type="number" min="0" max="255" value="${rc}" style="width:90px"></label></div>
   <div class="x309-bits">${bits.map(b => `<span class="${rc >> b & 1 ? 'on' : ''}" data-b="${b}"><b>${rc >> b & 1}</b><small>bit ${b}</small><small>${1 << b}</small></span>`).join('')}</div>
   <ul class="x309-ul">${set.length ? set.map(b => `<li class="${b === 3 ? 'bad' : ''}"><code>bit ${b} (${1 << b})</code> ${E(SMART_BITS[b] || 'ความหมายของ bit นี้ไม่ได้อยู่ในตารางของหน้านี้')}</li>`).join('') : '<li>ไม่มี bit ไหนตั้ง สุขภาพผ่าน</li>'}</ul>
   <p class="defnote"><code>rc != 0</code> ได้ <b>${rc !== 0}</b> ซึ่งบอกแค่ว่ามีอะไรสักอย่าง<br><code>rc &amp; 8</code> = ${rc & 8} ${rc & 8 ? api.res('ดิสก์กำลังเสีย', 'bad') : api.res('ไม่ใช่ DISK FAILING', 'ok')} ${rc & 2 ? api.res('เปิดอุปกรณ์ไม่ได้ ยังไม่รู้ผลสุขภาพ', 'may') : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-r]'), s = e.target.closest('[data-b]');
    if (b) rc = +b.dataset.r; else if (s) rc ^= 1 << +s.dataset.b; else return;
    cardRc(api); fire(term(api, OUT.rc(rc), false));
  };
  api.A.oninput = e => { if (e.target.id !== 'rc') return; const v = Math.max(0, Math.min(255, Math.floor(+e.target.value || 0))); rc = v; cardRc(api); const el = document.getElementById('rc'); el.focus(); };
}
function cardSmart(api) {
  const v = SMART[smartKey].v;
  api.cardB('nvme smart-log', 'เลือกสถานการณ์ ค่าตัวอย่าง', `<div class="defs">${Object.entries(SMART).map(([k, s]) => `<button data-s="${k}" aria-pressed="${k === smartKey}">${s.t}</button>`).join('')}</div>
   <div class="mes"><table><thead><tr><th>ช่อง</th><th>ค่า</th><th>ดูว่า</th></tr></thead><tbody>${Object.entries(v).map(([k, x]) => { const [t, c] = smartFlag(k, x, v); return `<tr class="${c === 'bad' ? 'bad' : ''}"><td class="x309-k">${k}</td><td>${x}${/spare|used/.test(k) ? '%' : ''}</td><td>${t ? api.res(t, c) : ''}</td></tr>`; }).join('')}</tbody></table></div>
   <p class="defnote">เกณฑ์ตัวเลขจริงอยู่ในสเปกของสายการผลิต การ์ดนี้บอกแค่ทิศทาง</p>`);
  api.B.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; smartKey = b.dataset.s; cardSmart(api); fire(term(api, OUT.smart(SMART[smartKey].v), false)); };
}
function diffHTML(a, b) { return diffLines(a, b).map(([t, s]) => `<span class="${t === '-' ? 'm' : t === '+' ? 'p' : ''}">${t}${E(s)}</span>`).join('\n'); }
function cardDiff(api) {
  const a = GOLD[dfile], b = nowTxt[dfile].split('\n').filter(l => l.length), d = diffLines(a, b), ch = d.some(x => x[0] !== ' ');
  api.cardA('diff กับ golden', 'แก้ไฟล์ฝั่ง now ได้ ผลคำนวณสด', `<div class="defs">${FILES.map(f => `<button data-f="${f}" aria-pressed="${f === dfile}">${f}</button>`).join('')}</div>
   <div class="x309-two"><div><small>golden/${dfile} (อ่านอย่างเดียว)</small><pre class="x309-pre g">${E(a.join('\n'))}</pre></div>
   <div><small>now/${dfile} (แก้ได้)</small><textarea id="nowt" rows="${Math.max(3, b.length + 1)}" spellcheck="false">${E(nowTxt[dfile])}</textarea></div></div>
   <div class="defs" style="padding-top:0"><button id="dsort">sort ฝั่ง now</button><button id="d12">ใส่ค่าของเครื่องที่เสีย</button><button id="dgood">ใส่ค่าของเครื่องดี</button></div>
   <pre class="x309-pre x309-diff">${ch ? `--- golden/${dfile}\n+++ now/${dfile}\n` + diffHTML(a, b) : '(ไม่มีอะไรออก)'}</pre>
   <p class="defnote">exit code = <b>${ch ? 1 : 0}</b> ${ch ? api.res('FAIL แนบ diff.txt ไปกับผล', 'bad') : api.res('PASS', 'ok')} บรรทัด <code>-</code> คือสิ่งที่ golden มีแต่เครื่องนี้ไม่มี บรรทัด <code>+</code> คือสิ่งที่เครื่องนี้มีเกินมา ลองสลับลำดับบรรทัด แล้วกด sort</p>`);
  api.A.onclick = e => {
    const f = e.target.closest('[data-f]');
    if (f) dfile = f.dataset.f;
    else if (e.target.closest('#dsort')) nowTxt[dfile] = nowTxt[dfile].split('\n').filter(Boolean).sort().join('\n');
    else if (e.target.closest('#d12')) nowTxt[dfile] = collect({dimm: true, bios: true, asic: true})[dfile].join('\n');
    else if (e.target.closest('#dgood')) nowTxt[dfile] = GOLD[dfile].join('\n');
    else return;
    cardDiff(api);
  };
  api.A.oninput = e => {
    if (e.target.id !== 'nowt') return; nowTxt[dfile] = e.target.value; const p = e.target.selectionStart;
    cardDiff(api); const el = document.getElementById('nowt'); el.focus(); el.setSelectionRange(p, p);
  };
}
const CARDS = [api => { cardDmi(api); logT(api); }, api => { cardRam(api); logT(api); }, api => { cardRc(api); cardSmart(api); }, api => { cardDiff(api); logT(api); }];

/* ---------- flows per step ---------- */
function setFlows(api, k) {
  FLOWS = k === 0 ? [['bios', 4, 1]]
    : k === 1 ? [dimm[0] && ['d0', 4, 1], dimm[1] && ['d1', 4, 1]].filter(Boolean)
    : k === 2 ? [['ssd', 4, 1.2]]
    : [['biosN', 2, 1], ['d0N', 2, 1], ['conN', 2, 1], ['ssdN', 2, 1]];
}

/* ---------- cues ---------- */
const BIOSP = [8.75, 1.4, Z + .4], SSDP = [9.4, 5, Z + .3], D1P = [3.6, 6.9, Z + 1.9], D0P = [3.6, 5.7, Z + 1.9], CONP = [11.6, 6.9, Z + .7];
const CUE = [
  [a => { on(a, ['BIOS']); FLOWS = [['biosC', 3, 1]]; chipP(a, BIOSP, -60, -54, 'BIOS สำรวจบอร์ดแล้วเขียนตาราง SMBIOS'); },
   a => { on(a, ['BIOS']); FLOWS = [['bios', 4, 1]]; fire(term(a, OUT.t1)); a.pan(860); chipP(a, BIOSP, -60, -54, 'dmidecode อ่านตารางออกมาที่ terminal'); },
   a => { fire((async () => { for (const [t, h, txt] of [[0, 'BIOS', 'type 0 = BIOS'], [1, 'LBL', 'type 1 = System'], [17, 'D0', 'type 17 = ช่อง RAM']]) { on(a, [h]); dtype = t; cardDmi(a); a.chip(20, 34, txt); await a.sleep(1500); } })()); },
   a => { on(a, []); tMark(a, 3, 'em'); a.chip(20, 34, 'To be filled by O.E.M. เจอบ่อย ไม่ได้แปลว่าเสีย', 'may'); },
   a => { on(a, ['LBL']); tMark(a, 5, 'em'); bomMark(a, 3, 'ตรงป้าย', 'ok'); a.log(['Serial ของ CPU module', 'C8CPU2612A0012', 'ป้ายบนบอร์ดและ MES', a.res('ตรง', 'ok')]); chipP(a, [6.5, .9, Z], -40, -40, 'serial ต้องตรงป้ายและ MES'); },
   a => { on(a, ['BIOS']); fire(term(a, OUT.bios)); bomMark(a, 1, 'ตรง', 'ok'); a.log(['bios-version', 'SW800.1.07', 'golden SW800.1.07', a.res('PASS', 'ok')]); chipP(a, BIOSP, -60, -54, '-s bios-version ได้ค่าเดียว'); },
   a => { on(a, ['BIOS']); chipP(a, BIOSP, -60, -54, 'ไม่ตรง: ห้ามอัปเดต BIOS เอง ดูขั้นตอนของสาย', 'bad'); }],
  [a => { fire((async () => { for (const h of ['D0', 'D1', 'D0', 'D1']) { on(a, [h]); await a.sleep(500); } on(a, ['D0', 'D1']); })()); chipP(a, D0P, -40, -40, 'ช่องเสียบ RAM เรียกว่า DIMM'); },
   a => { on(a, []); a.q('#bom').classList.add('hot'); bomMark(a, 0, 'ต้องมี 2 แผง', 'may'); a.chip(740, 340, 'BOM: RAM 2 × 8 GB = 16 GB'); },
   a => { a.q('#bom').classList.remove('hot'); on(a, ['D1']); dimm = [true, false]; showDimm(a); setFlows(a, 1); cardRam(a); fire(term(a, OUT.t17(dimm))); a.pan(860); chipP(a, D1P, -30, -50, 'DIMM1: No Module Installed', 'bad'); },
   a => { on(a, ['D0']); fire(term(a, [...OUT.t17(dimm), ...OUT.free(dimm)])); chipP(a, D0P, -40, -40, 'free -h: kernel ใช้ได้จริงเท่าไร'); },
   a => { tMark(a, 7, 'em'); a.chip(20, 34, 'ครบควรได้ราว 15Gi แต่ได้ 7.6Gi', 'bad'); },
   a => { on(a, ['D1']); bomMark(a, 0, 'ไม่ครบ', 'bad'); a.log(['RAM', 'DIMM0 8 GB, DIMM1 ว่าง', 'BOM 2 × 8 GB', a.res('FAIL', 'bad')], 'bad'); chipP(a, D1P, -30, -50, 'สองฝั่งตรงกัน: RAM หาย 1 แผง = FAIL', 'bad'); },
   a => { on(a, []); a.chip(20, 34, 'ดูช่อง available อย่าดูช่อง free', 'may'); }],
  [a => { on(a, ['SSD']); blinkSSD = true; chipP(a, SSDP, -40, -46, 'SSD แบบ NVMe จดสุขภาพตัวเองไว้ใน SMART log'); },
   a => { on(a, ['SSD']); FLOWS = [['ssd', 5, 1.2]]; fire(term(a, OUT.smart(SMART[smartKey].v))); a.pan(860); chipP(a, SSDP, -40, -46, 'nvme smart-log /dev/nvme0'); },
   a => { tMark(a, 1, 'em'); tMark(a, 2, 'em'); tMark(a, 6, 'em'); a.chip(20, 34, 'critical_warning และ media_errors ต้องเป็น 0'); },
   a => { smartKey = 'old'; cardSmart(a); fire(term(a, OUT.smart(SMART.old.v), false).then(() => tMark(a, 5, 'em'))); a.chip(20, 34, 'power_on_hours หลายพันบนเครื่องใหม่: แจ้งพี่', 'may'); },
   a => { smartKey = 'ok'; cardSmart(a); fire(term(a, OUT.smart(SMART.ok.v), false)); a.chip(20, 34, 'เกณฑ์จริงอยู่ในสเปกของสายการผลิต'); },
   a => { fire((async () => { for (const v of [1, 2, 4, 8, 16, 32, 64, 128, 0]) { rc = v; cardRc(a); await a.sleep(320); } })()); a.chip(20, 34, 'exit code ของ smartctl: แต่ละ bit มีความหมาย'); },
   a => { rc = 72; cardRc(a); fire(term(a, OUT.rc(72))); a.chip(20, 34, '72 = 64 + 8 = bit 6 และ bit 3', 'bad'); },
   a => { fire((async () => { rc = 2; cardRc(a); a.chip(20, 34, 'rc 2: เปิดดิสก์ไม่ได้ ยังไม่รู้สุขภาพ', 'may'); await a.sleep(2200); rc = 8; cardRc(a); a.chip(20, 34, 'rc 8: ดิสก์กำลังเสีย ต้องเช็ก rc & 8', 'bad'); })()); }],
  [a => { panel(a, 'dg'); on(a, ['BIOS', 'D0', 'D1', 'SSD', 'CON']); a.pan(860); a.chip(20, 34, 'เทียบทั้งเครื่องในทีเดียวกับ golden'); },
   a => { on(a, []); a.q('#fg').classList.add('hot'); FLOWS = [['gold', 3, 1.4]]; a.chip(20, 34, 'golden/ = ผลจากเครื่องดีที่อนุมัติแล้ว'); },
   a => { a.q('#fg').classList.remove('hot'); on(a, ['BIOS', 'D0', 'CON', 'SSD']); setFlows(a, 3); fire((async () => { for (let n = 1; n <= 4; n++) { nowFiles(a, n); await a.sleep(700); } })()); a.chip(20, 34, 'collect.sh เก็บผลแบบเดียวกันลง now/'); },
   a => { on(a, []); FLOWS = [['gold', 2, 1.4], ['now', 2, 1.4], ['res', 2, 1.4]]; verdict(a, 'ok', 0); fire(term(a, [cmd('diff -ru golden/ now/ > diff.txt; echo $?'), ['0', 'ok']])); a.chip(20, 34, 'ไม่มีอะไรออก exit 0 = PASS'); },
   a => { nowFiles(a, 4, ['bios.txt', 'pci.txt']); verdict(a, 'bad', 1); on(a, ['BIOS']); fire(term(a, [cmd('diff -ru golden/ now/ > diff.txt; echo $?'), ['1', 'bad'], cmd('cat diff.txt'), ['--- golden/bios.txt'], ['+++ now/bios.txt'], ['@@ -1 +1 @@'], ['-SW800.1.07', 'm'], ['+SW800.1.05', 'p'], ['--- golden/pci.txt'], ['+++ now/pci.txt'], [' 0108: 144d:a808'], ['-0200: 14e4:f900', 'm'], [' 0200: 8086:1533']])); a.chip(20, 34, '- = golden มี เครื่องนี้ไม่มี  + = มีเกิน', 'bad'); },
   a => { on(a, ['CON']); tMark(a, 11, 'em'); chipP(a, CONP, -60, -50, '14e4:f900 หาย = ASIC หายจาก PCIe', 'bad'); },
   a => { on(a, ['LBL']); chipP(a, [6.5, .9, Z], -40, -40, 'ห้ามใส่ serial MAC UUID เวลา และ BDF ลง golden', 'may'); },
   a => { on(a, []); a.q('#fg').classList.add('hot'); a.chip(20, 34, 'golden มาจากเครื่องที่อนุมัติเท่านั้น chmod -R a-w golden/', 'bad'); }]
];

/* ---------- lab ---------- */
function labCard(api) {
  api.cardA('เลือกว่าเครื่องนี้มีอะไรผิด', 'ติ๊กได้หลายข้อ หรือไม่ติ๊กเลยก็ได้', `<div class="x309-chk">${FAULTS.map(f => `<label><input type="checkbox" data-k="${f.k}" ${LF[f.k] ? 'checked' : ''}> ${E(f.t)}</label>`).join('')}</div>
   <p class="defnote">กดปุ่ม <b>เก็บผลและ diff</b> ด้านบน สคริปต์จะอ่านทีละชิ้น เก็บลง now/ แล้วเทียบกับ golden/ จากนั้นเช็กสุขภาพ SSD แยกอีกครั้ง</p>`);
  api.A.onchange = e => { const k = e.target.dataset?.k; if (!k) return; LF[k] = e.target.checked; applyFaults(api); };
  api.A.onclick = null; api.A.oninput = null;
}
function applyFaults(api) { dimm = [true, !LF.dimm]; showDimm(api); }
function labSide(api) {
  const r = labRes;
  if (!r) return `<div class="blk stepc"><h3><i>1</i>ตรวจเครื่องหนึ่งเครื่องให้ครบ</h3><p>สคริปต์ <code>collect.sh</code> เก็บค่าที่ต้องเหมือนกันทุกเครื่องลง <code>now/</code> แล้วสั่ง <code>diff -ru golden/ now/</code> ส่วนสุขภาพ SSD เช็กกับเกณฑ์แยกต่างหาก</p></div><div class="blk"><p>เลือกข้อผิดพลาดในการ์ดด้านล่าง แล้วกด <b>เก็บผลและ diff</b></p></div>`;
  const lines = r.diff.length ? r.diff.map(([f, d]) => `<b>${E(f)}</b>\n` + d.filter(x => x[0] !== ' ').map(([t, s]) => `<span class="${t === '-' ? 'm' : 'p'}">${t}${E(s)}</span>`).join('\n')).join('\n') : '(ไม่มีอะไรออก)';
  const pass = !r.diff.length && !r.ssdBad;
  return `<div class="blk stepc"><h3><i>${pass ? '✓' : '✕'}</i>${pass ? 'PASS เหมือนเครื่องดีทุกอย่าง' : 'FAIL พบจุดต่าง'}</h3><p>diff จบด้วย exit <b>${r.diff.length ? 1 : 0}</b> และ SMART log ${r.ssdBad ? '<b class="x309-hot">มี media_errors 12</b>' : 'ผ่าน'}</p></div>
   <div class="blk"><pre class="x309-pre x309-diff">${lines}</pre></div>
   ${pass ? '' : `<div class="blk miss"><h4>อ่านผลอย่างไร</h4><ul>${r.diff.map(([f]) => `<li>${{'bios.txt': 'BIOS ไม่ตรง golden ห้ามอัปเดตเอง ให้ดูขั้นตอนของสายการผลิต', 'mem.txt': 'DIMM1 ไม่มีแผง RAM ซึ่งตรงกับ free -h ที่เหลือราวครึ่ง', 'pci.txt': 'บรรทัดลบของ 14e4:f900 คือ ASIC หายไปจากรายการ PCIe'}[f] || f}</li>`).join('')}${r.ssdBad ? '<li>media_errors ต้องเป็น 0 แจ้งพี่ และแนบผล smart-log</li>' : ''}<li>แนบ <code>diff.txt</code> ไปกับผล และห้ามสร้าง golden ใหม่จากเครื่องนี้</li></ul></div>`}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-9',
  title: 'dmidecode, RAM, SSD และเทียบ golden',
  sub: 'เครื่องบูตขึ้นได้ไม่ได้แปลว่าฮาร์ดแวร์ครบ เราต้องเช็กป้ายชื่อที่ BIOS เขียนไว้ เช็ก RAM และดิสก์ แล้วให้ `diff` บอกว่าเครื่องนี้ต่างจากเครื่องดีตรงไหน',
  cap: 'CPU module ของสวิตช์ SW-800 กับจอ terminal ชื่อรุ่น serial ขนาด และเวอร์ชันทั้งหมดเป็นค่าตัวอย่าง',
  alt: 'บอร์ด CPU module มีชิป BIOS ช่อง RAM สองช่อง SSD และจอ terminal ที่แสดงผลคำสั่ง',
  view: [1040, 600],
  css: `
#scene .x309-tw{fill:#20262b;stroke:#3a4249;stroke-width:1}
#scene .x309-tb{fill:#2c343a}
#scene .x309-tt{font:600 12px var(--mono);fill:#aab4bc}
#scene .x309-tl{font:500 12.5px var(--mono);fill:#e8ecef;white-space:pre}
#scene .x309-tl.cmd{fill:#f4c64e}#scene .x309-tl.ok{fill:#9fe3b5}#scene .x309-tl.bad,#scene .x309-tl.m{fill:#ff8f85}#scene .x309-tl.may{fill:#ffd166}#scene .x309-tl.p{fill:#9fe3b5}
#scene .x309-tl.em{text-decoration:underline;font-weight:700;fill:#fff3b0}
#scene #tcur{fill:#e8ecef}
#scene .silk{font:600 12px var(--mono);fill:#f2f2f2}
#scene .silk.x309-out{paint-order:stroke;stroke:#14462a;stroke-width:3px}
#scene .x309-lbl{font:600 10px var(--mono);fill:#1c1c1e}
#scene .x309-cpu{font:700 13px var(--mono);fill:#3a3f45}
#scene .x309-ram{fill:#1c1c1e;stroke:#000;stroke-width:.5}
#scene .x309-gold{fill:#d4a72c;stroke:#8a6a10;stroke-width:.5}
#scene .x309-h{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}
#scene .x309-h.on{opacity:1}
#scene .x309-h.miss{stroke:var(--r);stroke-dasharray:7 5;opacity:1}
#scene .x309-dot{fill:var(--y);stroke:#8a6200;stroke-width:1}
#scene .x309-dot.off{opacity:0}
#scene #ssdled{fill:#38d16a}
#scene .x309-note{fill:var(--ysoft);stroke:var(--y);stroke-width:1.5}
#scene #bom.hot .x309-note{stroke-width:3.5}
#scene .x309-nt{font:500 14px var(--sans);fill:var(--ink)}
#scene .x309-nt.b{font-weight:700}
#scene .x309-bm{font:700 13px var(--sans);fill:var(--ink2)}
#scene .x309-bm.ok{fill:var(--g)}#scene .x309-bm.bad{fill:var(--r)}#scene .x309-bm.may{fill:var(--yink)}
#scene .x309-fold{stroke-width:1.8}
#scene #fg .x309-fold{fill:var(--gsoft);stroke:var(--g)}
#scene #fg.hot .x309-fold,#scene #fn.hot .x309-fold{stroke-width:4}
#scene #fn .x309-fold{fill:var(--bsoft);stroke:var(--blue)}
#scene .x309-ft{font:600 14px var(--mono);fill:var(--ink)}
#scene .x309-fs{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x309-file{fill:var(--pan);stroke:var(--line);stroke-width:1;transition:opacity .3s}
#scene .x309-file.bad{stroke:var(--r);stroke-width:2}
#scene .x309-fx{font:500 10px var(--mono);fill:var(--ink)}
#scene .x309-dbox{fill:#20262b}
#scene .x309-dt{font:600 13px var(--mono);fill:#9fe3b5}
#scene .x309-res rect{fill:var(--soft);stroke:var(--line);stroke-width:1.8}
#scene .x309-res.ok rect{fill:var(--gsoft);stroke:var(--g)}
#scene .x309-res.bad rect{fill:var(--rsoft);stroke:var(--r)}
#scene .x309-res text{font:700 15px var(--mono);fill:var(--ink)}
#scene .x309-arr{stroke:var(--ink2);stroke-width:1.6;fill:none}
.x309-pre{margin:8px 16px;padding:8px 10px;background:#20262b;color:#e8ecef;font:500 12.5px/1.45 var(--mono);white-space:pre-wrap;overflow-x:auto}
.x309-pre.g{border-left:4px solid var(--g)}
.x309-diff .m{color:#ff8f85}.x309-diff .p{color:#9fe3b5}.x309-diff b{color:#f4c64e}
.blk .x309-pre{margin:0}
.x309-in{display:flex;flex-direction:column;gap:4px;padding:6px 16px;font-size:13px;color:var(--ink2)}
.x309-in input{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x309-cmp{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;padding:4px 16px;font-size:13px;align-items:center}
.x309-ch i{font-style:normal;padding:0 1px}.x309-ch i.bad{background:var(--rsoft);color:var(--r);outline:1px solid var(--r)}
.x309-slots{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px 0}
.x309-slots div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.x309-slots b{font:600 13px var(--mono)}
.x309-bars{padding:4px 16px;display:grid;gap:6px}
.x309-bars div{display:grid;grid-template-columns:72px 1fr 56px;gap:8px;align-items:center;font-size:13px}
.x309-bars i{height:14px;background:var(--line2);position:relative}.x309-bars i b{position:absolute;inset:0 auto 0 0;background:var(--blue)}
.x309-bars i b.ok{background:var(--g)}.x309-bars i b.bad{background:var(--r)}.x309-bars em{font:600 13px var(--mono);font-style:normal;text-align:right}
.x309-bits{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;padding:8px 16px}
.x309-bits span{border:1.5px solid var(--line);display:flex;flex-direction:column;align-items:center;padding:4px 0;cursor:pointer}
.x309-bits span.on{border-color:var(--r);background:var(--rsoft)}
.x309-bits b{font:700 16px var(--mono)}.x309-bits span.on b{color:var(--r)}.x309-bits small{font:500 11px var(--mono);color:var(--ink2)}
.x309-ul{margin:0;padding:2px 16px 2px 34px;font-size:13.5px}.x309-ul li.bad{color:var(--r);font-weight:600}
.x309-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 16px 0}
.x309-two small{font-size:12px;color:var(--ink2)}.x309-two .x309-pre{margin:4px 0}
.x309-two textarea{width:100%;box-sizing:border-box;margin-top:4px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 12.5px/1.45 var(--mono);padding:8px 10px;resize:vertical}
.x309-k{font:500 12px var(--mono);word-break:break-all}
.x309-chk{display:grid;gap:6px;padding:12px 16px 0}.x309-chk label{display:flex;gap:8px;align-items:center;font-size:14px;min-height:36px}
.x309-chk input{width:20px;height:20px;accent-color:var(--blue)}
b.x309-hot{color:var(--r)}
`,
  steps: [
    {t: 'dmidecode อ่านป้ายชื่อที่ BIOS เขียนไว้',
      p: 'ตอนบูต BIOS สร้างตาราง **SMBIOS** ที่บอกว่าเครื่องนี้คืออะไรและมีชิ้นส่วนอะไร `dmidecode` อ่านตารางนี้ออกมาเป็นหมวด (type) ในสคริปต์ให้ใช้ `-s bios-version` ซึ่งได้ค่าเดียว แล้วเทียบกับ golden แบบตรงทุกตัวอักษร',
      say: ['ตอนเปิดเครื่อง BIOS จะสำรวจชิ้นส่วนบนบอร์ด แล้วเขียนผลไว้เป็นตารางชื่อ SMBIOS ตารางนี้เหมือนป้ายชื่อที่ติดอยู่ในเครื่อง',
        'คำสั่ง `dmidecode` อ่านตารางนี้ออกมาให้เราดู ดูจุดสีเหลืองที่วิ่งจากชิป BIOS ไปที่จอ terminal ทางขวา',
        'ตารางแบ่งเป็นหมวดที่เรียกว่า type เช่น type 0 คือข้อมูลของ BIOS type 1 คือข้อมูลของเครื่อง และ type 17 คือช่องเสียบ RAM แต่ละช่อง',
        'บรรทัด Manufacturer ขึ้นว่า To be filled by O.E.M. ซึ่งเจอบ่อยบนบอร์ดสวิตช์และไม่ได้แปลว่าเครื่องเสีย เพราะตัวตนจริงของสวิตช์ เช่น serial และ MAC มักเก็บอยู่ใน ONIE EEPROM',
        'บรรทัด Serial Number คือ serial ของ CPU module ซึ่งต้องเอาไปเทียบกับป้ายบนบอร์ดและข้อมูลใน MES ถ้าไม่ตรงให้หยุดแล้วแจ้งพี่ เพราะบอร์ดอาจถูกสลับตัวกัน',
        'ในสคริปต์ให้ใช้ `dmidecode -s bios-version` ซึ่งตอบกลับมาค่าเดียว เช่น SW800.1.07 จึงไม่ต้อง grep และเอาไปเทียบกับ golden ได้ทันที',
        'ถ้าเวอร์ชันไม่ตรงกับ golden อย่าอัปเดต BIOS เอง ให้ดูขั้นตอนของสายการผลิตว่าต้องทำอย่างไร'],
      kv: [['type 0', 'ข้อมูลของ BIOS'], ['type 1', 'ข้อมูลของเครื่อง (System)'], ['type 17', 'ช่องเสียบ RAM แต่ละช่อง'], ['ในสคริปต์', '`sudo dmidecode -s bios-version` ได้ค่าเดียว']],
      mis: ['BIOS ไม่ตรง golden แล้ว **อัปเดตเอง** ที่ถูกคือดูขั้นตอนของสายการผลิต', 'serial ไม่ตรงป้ายแล้วทดสอบต่อ ที่ถูกคือ **หยุดแล้วแจ้งพี่** เพราะอาจเป็นบอร์ดที่สลับตัวกัน'],
      q: {q: 'dmidecode ขึ้นว่า Manufacturer: To be filled by O.E.M. ควรสรุปอย่างไร', o: ['BIOS เสีย ต้องเปลี่ยนบอร์ด', 'เจอบ่อยบนบอร์ดสวิตช์ ตัวตนจริงของสวิตช์ให้ดูจาก ONIE EEPROM', 'ต้องแก้ค่าในตาราง SMBIOS เอง'], a: 1, w: 'บอร์ดสวิตช์มักไม่ได้กรอกช่องนี้ ส่วน serial และ MAC ของสวิตช์มักเก็บอยู่ใน ONIE EEPROM'}},
    {t: 'RAM ครบไหม ดูสองฝั่งให้ตรงกัน',
      p: '`dmidecode -t 17` บอกว่า **BIOS เห็นอะไรในแต่ละช่อง** ส่วน `free -h` บอกว่า **kernel ใช้ RAM ได้จริงเท่าไร** total ที่น้อยกว่า RAM ที่เสียบนิดหน่อยเป็นเรื่องปกติ แต่ถ้าหายไปราวครึ่ง แปลว่าแผง RAM หายไปหนึ่งแผง',
      say: ['RAM บนบอร์ดเป็นแผงที่เสียบอยู่ในช่องที่เรียกว่า DIMM ในภาพนี้มีสองช่อง คือ DIMM0 และ DIMM1',
        'BOM ของ CPU module ตัวนี้กำหนดให้ใส่ RAM สองแผง แผงละ 8 GB รวมเป็น 16 GB ตัวเลขนี้เป็นตัวอย่าง',
        'ฝั่งแรกให้ดูจาก `dmidecode -t 17` ซึ่งบอกว่า BIOS เห็นอะไรในแต่ละช่อง ดูที่ช่อง DIMM1 ซึ่งไม่มีแผง RAM และ terminal ขึ้นว่า No Module Installed',
        'ฝั่งที่สองให้ดูจาก `free -h` ซึ่งบอกว่า kernel ใช้ RAM ได้จริงเท่าไร',
        'ถ้า RAM ครบ total ควรได้ราว 15Gi แต่เครื่องนี้ได้ 7.6Gi ซึ่งใกล้กับ 8 GB ลบส่วนที่ kernel กันไว้ แปลว่าเครื่องเห็น RAM แค่แผงเดียว',
        'เมื่อสองฝั่งบอกตรงกันว่าหายไปหนึ่งแผง เราจึงสรุปได้ว่าเครื่องนี้ FAIL เพราะ RAM ไม่ครบตาม BOM',
        'อีกเรื่องที่ต้องระวังคือ ถ้าจะดูว่า RAM เหลือพอใช้หรือไม่ ให้ดูช่อง available เพราะถ้าดูช่อง free แล้วสรุปว่า RAM เต็ม จะสรุปผิด'],
      kv: [['BIOS เห็น', '`sudo dmidecode -t 17` ช่องที่ว่างขึ้น `No Module Installed`'], ['kernel ใช้ได้', '`free -h` ดูที่ total'], ['ครบ 2 × 8 GB', 'total ราว **15Gi** (ตัวอย่าง)'], ['หายหนึ่งแผง', 'total ราว **7.6Gi** (ตัวอย่าง)']],
      mis: ['ดูช่อง free แล้วบอกว่า RAM เต็ม ที่ถูกคือดูช่อง **available**'],
      q: {q: 'BOM คือ RAM 2 × 8 GB แต่ free -h ได้ total 7.6Gi ควรทำอะไรต่อ', o: ['ปล่อยผ่าน เพราะ total น้อยกว่า RAM ที่เสียบเป็นเรื่องปกติ', 'ดู dmidecode -t 17 หาช่องที่ขึ้น No Module Installed', 'รีบูตไปเรื่อย ๆ จนกว่าจะได้ 15Gi'], a: 1, w: '7.6Gi หายไปราวครึ่ง ซึ่งมากกว่าส่วนที่ kernel กันไว้มาก จึงต้องดูว่าช่องไหนที่ BIOS ไม่เห็นแผง RAM'}},
    {t: 'สุขภาพ SSD และ exit code แบบ bitmask',
      p: 'SSD จดสุขภาพตัวเองไว้ใน **SMART log** อ่านได้ด้วย `nvme smart-log` หรือ `smartctl -H` (ผลสรุป PASSED หรือ FAILED!) exit code ของ `smartctl` เป็น **bitmask** แต่ละ bit บอกเรื่องต่างกัน จึงต้องเช็กทีละ bit เช่น `rc & 8`',
      say: ['SSD ในเครื่องนี้เป็นแบบ NVMe ที่เสียบอยู่บนบอร์ด มันจดบันทึกสุขภาพของตัวเองไว้ตลอดเวลา บันทึกนี้เรียกว่า SMART log',
        'คำสั่ง `nvme smart-log` อ่านบันทึกนี้ออกมา ดูจุดสีเหลืองที่วิ่งจาก SSD ไปที่ terminal',
        'บรรทัด critical_warning และ media_errors ต้องเป็นศูนย์ ส่วน available_spare ต้องสูงกว่าค่า threshold',
        'percentage_used ของเครื่องใหม่ควรต่ำ และถ้า power_on_hours ขึ้นเป็นหลายพันชั่วโมงบนเครื่องใหม่ แปลว่าอาจเป็นของเก่า ให้แจ้งพี่',
        'เกณฑ์ตัวเลขจริงอยู่ในสเปกของสายการผลิต ค่าที่เราพูดถึงตรงนี้บอกแค่ว่าควรไปทางไหน',
        'ถ้าใช้ `smartctl` ต้องระวัง exit code เพราะมันเป็น bitmask คือแต่ละ bit มีความหมายของตัวเอง',
        'ตัวอย่างเช่น exit code 72 แยกได้เป็น 64 บวก 8 คือ bit 6 บอกว่า error log มีรายการ และ bit 3 บอกว่าดิสก์กำลังเสีย',
        'ถ้าเช็กแค่ว่าไม่เท่ากับศูนย์ เราจะแยกไม่ออกว่าเปิดดิสก์ไม่ได้เพราะพิมพ์ชื่อผิด หรือดิสก์กำลังเสียจริง จึงต้องเช็กทีละ bit'],
      kv: [['ต้องเป็น 0', '`critical_warning` และ `media_errors`'], ['available_spare', 'ต้องสูงกว่า threshold'], ['bit 1 (ค่า 2)', 'เปิดอุปกรณ์ไม่ได้ ยังไม่ใช่ผลสุขภาพ'], ['bit 3 (ค่า 8)', '**DISK FAILING** ดิสก์กำลังเสีย']],
      mis: ['เช็ก smartctl แค่ `!= 0` ทำให้แยกไม่ออกว่า **เปิดดิสก์ไม่ได้** หรือ **ดิสก์กำลังเสีย**', 'เห็น `power_on_hours` หลายพันบนเครื่องใหม่แล้วปล่อยผ่าน ที่ถูกคือ **แจ้งพี่**'],
      q: {q: 'smartctl จบด้วย exit code 2 หมายความว่าอะไร', o: ['ดิสก์กำลังเสีย', 'เปิดอุปกรณ์ไม่ได้ เช่นชื่อผิดหรือลืม sudo ซึ่งยังไม่ใช่ผลสุขภาพ', 'ดิสก์ปกติดี'], a: 1, w: 'ค่า 2 คือ bit 1 ซึ่งบอกว่าเปิดอุปกรณ์ไม่ได้ ส่วนดิสก์กำลังเสียคือ bit 3 ที่มีค่า 8'}},
    {t: 'เทียบทั้งเครื่องกับ golden ด้วย diff',
      p: '**golden** คือผลจากเครื่องดีที่ทีมอนุมัติแล้ว ทุกเครื่องเก็บผลแบบเดียวกันแล้วสั่ง `diff -ru golden/ now/` ถ้าไม่มีอะไรออกและ exit 0 คือ PASS ถ้ามีบรรทัด `-` หรือ `+` และ exit 1 คือ FAIL ใส่แต่ค่าที่ต้องเหมือนกันทุกเครื่อง และ `sort` ก่อนเก็บเสมอ',
      say: ['เมื่อเช็กทีละชิ้นเสร็จแล้ว เราต้องมีวิธีเทียบทั้งเครื่องในทีเดียว วิธีที่ใช้คือเทียบกับ golden',
        'golden คือชุดไฟล์ผลที่เก็บจากเครื่องดีที่ทีมอนุมัติแล้ว ดูโฟลเดอร์สีเขียวชื่อ golden ทางขวาล่าง',
        'บนเครื่องที่กำลังทดสอบ สคริปต์ collect เก็บผลแบบเดียวกันลงโฟลเดอร์ now ดูจุดที่วิ่งจากชิ้นส่วนต่าง ๆ ไปรวมที่โฟลเดอร์นี้',
        'จากนั้นสั่ง `diff -ru golden/ now/` ถ้าไม่มีอะไรออกมาและ exit code เป็นศูนย์ แปลว่าเหมือนเครื่องดีทุกอย่าง ผลจึงเป็น PASS',
        'เครื่องในตัวอย่างนี้มีบรรทัดลบ SW800.1.07 และบรรทัดบวก SW800.1.05 เครื่องหมายลบคือสิ่งที่ golden มีแต่เครื่องนี้ไม่มี ส่วนเครื่องหมายบวกคือสิ่งที่เครื่องนี้มีเกินมา',
        'บรรทัดลบของ 14e4:f900 ในไฟล์ pci บอกว่าชิป ASIC หายไปจากรายการ PCIe ของเครื่องนี้',
        'ในไฟล์ golden ห้ามใส่ serial, MAC, UUID และเวลา เพราะต่างกันทุกเครื่อง และห้ามใส่ BDF เพราะถ้าอุปกรณ์หายไปตัวเดียว เลข bus ของตัวถัดไปจะเลื่อนตามไปด้วย',
        'สิ่งสำคัญที่สุดคือ golden ต้องมาจากเครื่องที่อนุมัติแล้วเท่านั้น ห้ามสร้าง golden ใหม่จากเครื่องที่กำลัง FAIL เพื่อให้ diff ว่าง'],
      kv: [['exit 0', 'ไม่มีจุดต่าง ผลคือ PASS'], ['exit 1', 'มีจุดต่าง ผลคือ FAIL แนบ `diff.txt` ไปกับผล'], ['exit 2', 'diff ทำงานไม่ได้ ถือว่า FAIL ด้วย'], ['กัน golden ถูกแก้', '`chmod -R a-w golden/` ตั้งเป็น read-only']],
      mis: ['**สร้าง golden ใหม่จากเครื่องที่กำลัง FAIL** เพื่อให้ diff ว่าง golden ต้องมาจากเครื่องที่อนุมัติแล้ว', 'ใส่ serial, MAC, UUID, เวลา หรือ BDF ลงใน golden ทั้งที่ต้องใส่แต่ค่าที่เหมือนกันทุกเครื่อง'],
      q: {q: 'diff -ru golden/ now/ จบด้วย exit 2 ควรสรุปว่าอะไร', o: ['PASS เพราะไม่ใช่ 1', 'FAIL เพราะ diff ทำงานไม่ได้', 'ไม่ต้องสรุป ให้รันใหม่จนได้ 0'], a: 1, w: 'exit 2 แปลว่า diff ทำงานไม่ได้ ซึ่งถือว่า FAIL ด้วย'}}
  ],
  draw(api) {
    I = api.iso(K, 272, 120);
    const {text, P, pts, cbox, fy} = I;
    const f = v => v.toFixed(1);
    let s = I.grid(-2, 13, -2, 10);
    s += cbox(0, 0, 0, 12, 8, Z, '#1f6b3a');
    s += text(6.2, 3.2, Z, 'CPU module', 'silk', 4);
    const hl = (id, x0, y0, x1, y1, z = Z) => `<polygon class="x309-h" id="h${id}" points="${pts([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])}"/>`;
    // CPU with heat spreader
    s += I.ic(1.2, 1.0, 3.2, 3.2, '', {z: Z, quad: true, pins: 10, H: .35});
    s += cbox(1.6, 1.4, Z + .35, 2.4, 2.4, .12, '#b8bec5') + text(2.8, 2.6, Z + .47, 'CPU', 'x309-cpu', 5);
    for (let k = 0; k < 4; k++) s += I.mlcc(1.3 + k * .8, 4.55, Z, {L: .5, W: .28, H: .22});
    // BIOS flash + resistors
    s += I.ic(8.2, 1.0, 1.1, .8, '', {z: Z, pins: 4, H: .3}) + text(8.75, 2.15, Z, 'BIOS flash', 'silk', 14);
    s += I.smdR(9.7, 1.0, Z, '102', {along: 'y', L: .8, W: .4, H: .2, fs: 6}) + I.smdR(10.3, 1.0, Z, '102', {along: 'y', L: .8, W: .4, H: .2, fs: 6});
    // serial label
    s += cbox(5.2, .5, Z, 2.6, .9, .03, '#f4f4f0');
    { const [lx, ly] = P(6.5, .95, Z + .03); s += `<text class="x309-lbl" x="${f(lx)}" y="${f(ly + 3)}" text-anchor="middle">S/N C8CPU2612A0012</text>`; }
    // M.2 NVMe SSD
    s += cbox(6.9, 4.45, Z, .4, 1.0, .35, '#202124');
    s += cbox(7.3, 4.5, Z + .15, 4.3, .9, .08, '#1d6a3f');
    s += I.ic(7.6, 4.6, 1.0, .7, '', {z: Z + .23, pins: 0, H: .18}) + I.ic(8.9, 4.6, 1.1, .7, '', {z: Z + .23, pins: 0, H: .2}) + I.ic(10.2, 4.6, 1.1, .7, '', {z: Z + .23, pins: 0, H: .2});
    s += cbox(11.35, 4.8, Z + .23, .25, .3, .05, '#c9ced6');
    { const [lx, ly] = P(7.4, 5.35, Z + .3); s += `<circle id="ssdled" cx="${f(lx)}" cy="${f(ly)}" r="3.5"/>`; }
    s += text(9.6, 4.1, Z, 'NVMe SSD', 'silk', 4);
    // connector to the ASIC board
    s += cbox(11.3, 6.0, Z, .7, 1.8, .6, '#d9dadc');
    for (let k = 0; k < 6; k++) s += cbox(11.32, 6.1 + k * .28, Z + .6, .66, .14, .02, '#b08a2a');
    s += text(9.2, 7.75, Z, 'ไปบอร์ด ASIC (PCIe)', 'silk x309-out', 4);
    // DIMM slots and sticks
    for (const [i, y] of [[0, 5.6], [1, 6.8]]) {
      s += cbox(.6, y, Z, 6, .4, .35, '#202124') + cbox(.35, y, Z, .25, .4, .7, '#e6e6e6') + cbox(6.6, y, Z, .25, .4, .7, '#e6e6e6');
      let st = cbox(.8, y + .12, Z + .35, 5.6, .16, 1.5, '#1d6a3f');
      for (let c = 0; c < 6; c++) st += fy(y + .28, 1.0 + c * .9, 1.65 + c * .9, Z + .75, Z + 1.35, 'x309-ram');
      st += fy(y + .28, .85, 6.35, Z + .35, Z + .5, 'x309-gold') + fy(y + .28, 4.6, 6.2, Z + 1.5, Z + 1.75, 'x309-ram');
      s += `<g id="stick${i}" style="transition:opacity .4s">${st}</g>` + text(7.5, y + .6, Z, 'DIMM' + i, 'silk', 4);
    }
    s += hl('BIOS', 8.0, .8, 9.5, 2.0) + hl('CPU', 1.0, .8, 4.6, 4.4) + hl('D0', .3, 5.5, 6.9, 6.1) + hl('D1', .3, 6.7, 6.9, 7.3) + hl('SSD', 6.8, 4.35, 11.7, 5.5) + hl('CON', 11.2, 5.9, 12.1, 7.9) + hl('LBL', 5.1, .4, 7.9, 1.5);
    // terminal
    s += `<g id="term"><rect class="x309-tw" x="${TX}" y="${TY}" width="${TW}" height="${T0 + NL * LH - 6 - TY}" rx="8"/><rect class="x309-tb" x="${TX + 1}" y="${TY + 1}" width="${TW - 2}" height="24" rx="7"/>
      <circle cx="${TX + 16}" cy="${TY + 13}" r="4.5" fill="#ff6159"/><circle cx="${TX + 30}" cy="${TY + 13}" r="4.5" fill="#ffbd2e"/><circle cx="${TX + 44}" cy="${TY + 13}" r="4.5" fill="#28c941"/>
      <text class="x309-tt" x="${TX + 60}" y="${TY + 17}">admin@sw800: ~ (ตัวอย่าง)</text>`;
    for (let i = 0; i < NL; i++) s += `<text class="x309-tl" id="tl${i}" x="${TX + 12}" y="${T0 + i * LH}"></text>`;
    s += `<rect id="tcur" width="7" height="13" x="${TX + 12}" y="${T0 - 11}"/></g>`;
    // BOM note
    s += `<g id="bom"><rect class="x309-note" x="${TX}" y="350" width="${TW}" height="196" rx="6"/>
      <text class="x309-nt b" x="${TX + 16}" y="378">BOM ของ CPU module (ตัวอย่าง)</text>`;
    [['RAM 2 × 8 GB = 16 GB', 0], ['BIOS SW800.1.07', 1], ['SSD NVMe 238.5G', 2], ['S/N ตรงป้ายและ MES', 3]].forEach(([t, i]) => {
      s += `<text class="x309-nt" x="${TX + 16}" y="${412 + i * 36}">${t}</text><text class="x309-bm" id="bm${i}" x="${TX + TW - 16}" y="${412 + i * 36}" text-anchor="end"></text>`;
    });
    s += `</g>`;
    // golden / now / diff
    const fold = (id, x, y, w, h, t1, t2, idT) => `<g id="${id}"><path class="x309-fold" d="M${x} ${y + 8}h44l8 -8h${w - 52}v${h}h-${w}z"/><text class="x309-ft" x="${x + 12}" y="${y + 30}">${t1}</text><text class="x309-fs" ${idT ? `id="${idT}"` : ''} x="${x + 12}" y="${y + 48}">${t2}</text>
      ${FILES.map((n, i) => `<g class="x309-file" ${id === 'fn' ? `id="nf${i}"` : ''}><rect x="${x + 8 + i * 35}" y="${y + h - 26}" width="32" height="18" rx="2"/><text class="x309-fx" x="${x + 24 + i * 35}" y="${y + h - 13}" text-anchor="middle">${n.split('.')[0]}</text></g>`).join('')}</g>`;
    s += `<g id="dg" style="display:none">` + fold('fg', TX + 8, 350, 150, 90, 'golden/', 'เครื่องดีที่อนุมัติ') + fold('fn', TX + 8, 454, 150, 92, 'now/', 'collect.sh บน DUT', 'fnt')
      + `<path class="x309-arr" d="M${TX + 160} 396 L862 438 M${TX + 160} 500 L862 452 M934 445 L954 445"/><rect class="x309-dbox" x="862" y="424" width="72" height="42" rx="6"/><text class="x309-dt" x="898" y="450" text-anchor="middle">diff -ru</text>
      <g class="x309-res" id="dres"><rect x="954" y="400" width="76" height="90" rx="8"/><text id="dresT" x="992" y="438" text-anchor="middle">exit ?</text><text id="dresS" x="992" y="466" text-anchor="middle">รอผล</text></g></g>`;
    for (let k = 0; k < 14; k++) s += `<circle class="x309-dot off" r="4.5"/>`;
    return s;
  },
  init(api) {
    DOTS = api.qa('.x309-dot');
    const T = [TX, 180], N = [TX + 60, 506], P = I.P;
    const via = (x, y, z, end) => [P(x, y, z), P(12, y, Z), end];
    R = {bios: via(8.75, 1.4, Z + .3, T), biosC: [P(8.75, 1.4, Z + .3), P(6, 1.4, Z), P(2.8, 2.6, Z + .5)],
      d0: via(3.6, 5.75, Z + 1.85, T), d1: via(3.6, 6.95, Z + 1.85, T), ssd: via(9.4, 4.95, Z + .3, T),
      biosN: via(8.75, 1.4, Z + .3, N), d0N: via(3.6, 5.75, Z + 1.85, N), d1N: via(3.6, 6.95, Z + 1.85, N), ssdN: via(9.4, 4.95, Z + .3, N), conN: [P(11.65, 6.9, Z + .6), N],
      gold: [[TX + 160, 396], [862, 438]], now: [[TX + 160, 500], [862, 452]], res: [[934, 445], [992, 445]]};
  },
  before(api, k) {
    api.chip(null); on(api, []); tTok++; blinkSSD = k === 2;
    dimm = k === 1 ? [true, false] : [true, true]; showDimm(api);
    panel(api, k === 3 ? 'dg' : 'bom'); [0, 1, 2, 3].forEach(i => bomMark(api, i, '', ''));
    api.q('#bom').classList.remove('hot'); api.q('#fg').classList.remove('hot'); api.q('#fn').classList.remove('hot');
    nowFiles(api, 0); verdict(api, '', null);
    if (k === 0) { dtype = 1; bv = 'SW800.1.07'; }
    if (k === 2) { rc = 72; smartKey = 'ok'; }
    setFlows(api, k); frame(api, 0);
    term(api, k === 0 ? OUT.t1 : k === 1 ? [...OUT.t17(dimm), ...OUT.free(dimm)] : k === 2 ? OUT.smart(SMART.ok.v) : [cmd('ls golden/ now/')], false);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    setFlows(api, k);
    await ambient(api);
    api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      fire(runFor(api, 5500));
      if (i === 0) { on(api, ['D1', 'BIOS', 'CON', 'SSD']); FLOWS = [['biosN', 2, 1], ['d0N', 2, 1], ['conN', 2, 1], ['ssdN', 2, 1]]; api.chip(20, 34, 'เลือกข้อผิดพลาดในการ์ดด้านล่าง'); }
      if (i === 1) { on(api, ['BIOS', 'D0', 'D1', 'CON', 'SSD']); api.chip(20, 34, 'สคริปต์อ่าน BIOS, RAM, PCIe และ SSD ทีละชิ้น'); }
      if (i === 2) { on(api, []); api.q('#fn').classList.add('hot'); FLOWS = [['gold', 2, 1.4], ['now', 2, 1.4]]; api.chip(20, 34, 'ดูไฟล์ใน now/ แล้วดูว่า diff ออกที่ไฟล์ไหน'); }
      if (i === 3) { on(api, ['SSD']); FLOWS = [['ssd', 4, 1.2]]; api.chip(20, 34, 'สุขภาพ SSD เช็กกับเกณฑ์แยกต่างหาก'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ตรวจทั้งเครื่อง', run: 'เก็บผลและ diff',
    say: ['ในห้องทดลองนี้ ให้เลือกก่อนว่าเครื่องที่จะทดสอบมีอะไรผิดบ้าง หรือจะไม่เลือกอะไรเลยก็ได้',
      'จากนั้นกดปุ่มเก็บผลและ diff แล้วดูสคริปต์อ่านทีละชิ้น คือ BIOS, RAM, PCIe และ SSD',
      'ดูไฟล์ในโฟลเดอร์ now ที่ถูกเติมทีละไฟล์ แล้วดูว่า diff ออกบรรทัดลบหรือบรรทัดบวกที่ไฟล์ไหน',
      'สุขภาพ SSD เช็กกับเกณฑ์ของมันแยกต่างหาก ส่วน golden เก็บแต่ค่าที่ต้องเหมือนกันทุกเครื่อง เช่นรุ่นดิสก์และขนาด'],
    enter(api) {
      api.chip(null); on(api, []); tTok++; labRes = null; blinkSSD = false; panel(api, 'dg'); nowFiles(api, 0); verdict(api, '', null);
      api.q('#fg').classList.remove('hot'); api.q('#fn').classList.remove('hot'); applyFaults(api); FLOWS = []; frame(api, 0);
      term(api, [cmd('ls'), ['collect.sh  golden/  now/']], false);
      labCard(api); api.cardB('ผลที่เช็กแล้ว', 'ค่าตัวอย่าง', api.logTable(['ไฟล์', 'ได้', 'ผล'], 'ยังไม่ได้รัน')); api.side(labSide(api));
    },
    async go(api) {
      labRes = null; api.side(labSide(api)); applyFaults(api); nowFiles(api, 0); verdict(api, '', null);
      api.cardB('ผลที่เช็กแล้ว', 'ค่าตัวอย่าง', api.logTable(['ไฟล์', 'ได้', 'ผล'], 'กำลังเก็บผล'));
      const now = collect(LF), diffs = [];
      let going = true;
      fire((async () => { while (going) await runFor(api, 1500); })());
      const steps = [['bios.txt', 'BIOS', 'biosN', cmd('sudo dmidecode -s bios-version')], ['mem.txt', 'D0', 'd0N', cmd('sudo dmidecode -t 17 | ...')], ['pci.txt', 'CON', 'conN', cmd('lspci -n | ... | sort')], ['disk.txt', 'SSD', 'ssdN', cmd('lsblk -dno NAME,SIZE,MODEL')]];
      try {
        for (let n = 0; n < steps.length; n++) {
          const [file, h, r, c] = steps[n];
          on(api, n === 1 ? ['D0', 'D1'] : [h]);
          FLOWS = n !== 1 ? [[r, 4, 1.3]] : LF.dimm ? [['d0N', 4, 1.3]] : [['d0N', 3, 1.3], ['d1N', 3, 1.3]];
          await term(api, [c, ...now[file].map(l => [l, ''])]);
          await api.sleep(500);
          const d = diffLines(GOLD[file], now[file]); const bad = d.some(x => x[0] !== ' ');
          if (bad) diffs.push([file, d]);
          nowFiles(api, n + 1, diffs.map(x => x[0]));
          api.log([file, E(now[file].join(', ')), bad ? api.res('ต่างจาก golden', 'bad') : api.res('ตรง', 'ok')], bad ? 'bad' : '');
        }
        on(api, []); FLOWS = [['gold', 2, 1.4], ['now', 2, 1.4], ['res', 2, 1.4]];
        await term(api, [cmd('diff -ru golden/ now/ > diff.txt; echo $?'), [String(diffs.length ? 1 : 0), diffs.length ? 'bad' : 'ok']]);
        verdict(api, diffs.length ? 'bad' : 'ok', diffs.length ? 1 : 0);
        await api.sleep(700);
        on(api, ['SSD']); FLOWS = [['ssd', 4, 1.3]]; blinkSSD = true;
        const sv = LF.ssd ? SMART.bad.v : SMART.ok.v;
        await term(api, OUT.smart(sv));
        api.log(['smart-log', 'media_errors ' + sv.media_errors, sv.media_errors ? api.res('ต้องเป็น 0', 'bad') : api.res('ผ่าน', 'ok')], sv.media_errors ? 'bad' : '');
        labRes = {diff: diffs, ssdBad: !!sv.media_errors};
        api.side(labSide(api)); blinkSSD = false; FLOWS = [];
        api.chip(20, 34, diffs.length || sv.media_errors ? 'FAIL ดูรายละเอียดทางขวา' : 'PASS ทั้งเครื่อง', diffs.length || sv.media_errors ? 'bad' : '');
      } finally { going = false; }
    }
  }
});
}
