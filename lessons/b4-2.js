/* เครื่องมือทดสอบ เล่ม 4 · หน้า 2 pytest บนสถานีทดสอบ
   Facts: TestBench/handbook/summary5/p02_pytest_station.py (parametrize "rail,nominal,tol" over RAILS with ids like
   [P3V3-3.3-0.05]; MEASURED 0.812/1.79/3.48/12.04; abs(v-nominal) <= nominal*tol; markers smoke/slow registered in pytest.ini with
   addopts --strict-markers -ra; -m smoke / -m "not slow"; a typo without strict only warns and the test silently drops out of -m smoke;
   conftest.py fixtures shared by every file in the folder; pytest_addoption --serial default SN-DEMO-001; dut scope="session" connect once;
   record_testsuite_property("serial"); --junitxml; the page's real run "..F.s", E lines, SKIPPED line, FAILED id,
   "1 failed, 3 passed, 1 skipped in 0.01s"; XML errors=0 failures=1 skipped=1 tests=5 + property serial; flow scan -> pytest ->
   report.xml -> factory system (ask on site); --lf / --ff; พลาดบ่อย box).
   Real computation: per-row pass/fail and margin, marker selection, connect count per scope, XML counts, --lf/--ff order. */
{
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const f1 = v => v.toFixed(1);
const py = n => Number.isInteger(n) ? n.toFixed(1) : String(n);   // Python float repr for these values

/* ---------- the page's files ---------- */
const INI = ['# pytest.ini', '[pytest]', 'addopts = --strict-markers -ra', 'markers =', '    smoke: เทสต์สั้น รันทุกเครื่อง', '    slow: เทสต์นาน เช่น burn-in'];
const CONF = ['# conftest.py', 'import pytest', 'def pytest_addoption(parser):', '    parser.addoption("--serial", action="store",', '                     default="SN-DEMO-001")',
  '@pytest.fixture(scope="session")', 'def dut(request):', '    sn = request.config.getoption("--serial")', '    print(f"connect {sn}")  # ต่อคอนโซลครั้งเดียว',
  '    yield {"serial": sn}', '    print(f"disconnect {sn}")', '@pytest.fixture(scope="session", autouse=True)', 'def log_serial(record_testsuite_property, dut):',
  '    record_testsuite_property("serial", dut["serial"])'];
const RAILSF = mk => ['# test_rails.py', 'import pytest', 'MEASURED = {"P0V8": 0.812, "P1V8": 1.79,', '            "P3V3": 3.48, "P12V": 12.04}  # ตัวอย่าง',
  'RAILS = [("P0V8", 0.80, 0.03), ("P1V8", 1.80, 0.05),', '         ("P3V3", 3.30, 0.05), ("P12V", 12.0, 0.05)]', `@pytest.mark.${mk}`,
  '@pytest.mark.parametrize("rail,nominal,tol", RAILS)', 'def test_rail(dut, rail, nominal, tol):', '    v = MEASURED[rail]',
  '    assert abs(v - nominal) <= nominal * tol, f"{rail}={v} V"', '@pytest.mark.slow', 'def test_burnin(dut):', '    pytest.skip("ตัวอย่าง: ข้ามในรอบสั้น")'];
const RAILS = [['P0V8', .80, .03], ['P1V8', 1.80, .05], ['P3V3', 3.30, .05], ['P12V', 12.0, .05]];
const MEAS0 = {P0V8: .812, P1V8: 1.79, P3V3: 3.48, P12V: 12.04};

/* ---------- runner ---------- */
function runSt(c) {
  const meas = {...MEAS0, P3V3: c.p3 ?? 3.48}, mk = c.typo ? 'smok' : 'smoke';
  if (c.typo && c.strict) return {stop: true};
  let items = RAILS.map(([r, n, t]) => {
    const v = meas[r], d = Math.abs(v - n), lim = n * t;
    return {id: `test_rail[${r}-${py(n)}-${t}]`, r, n, t, v, d, lim, mk, res: d <= lim ? 'P' : 'F'};
  });
  items.push({id: 'test_burnin', mk: 'slow', res: 's'});
  const sel = i => !c.m ? true : c.m === 'smoke' ? i.mk === 'smoke' : c.m === 'slow' ? i.mk === 'slow' : i.mk !== 'slow';
  let run = items.filter(sel); const desel = items.length - run.length;
  if (c.lf && c.prevFail?.length) run = run.filter(i => c.prevFail.includes(i.id));
  if (c.ff && c.prevFail?.length) run = [...run.filter(i => c.prevFail.includes(i.id)), ...run.filter(i => !c.prevFail.includes(i.id))];
  const nf = run.filter(i => i.res === 'F').length, np = run.filter(i => i.res === 'P').length, ns = run.filter(i => i.res === 's').length;
  const parts = []; if (nf) parts.push(`${nf} failed`); if (np) parts.push(`${np} passed`); if (ns) parts.push(`${ns} skipped`); if (desel) parts.push(`${desel} deselected`); if (c.typo) parts.push('1 warning');
  return {run, nf, np, ns, desel, sum: parts.join(', ') + ' in 0.01s', code: !run.length ? 5 : nf ? 1 : 0, fails: run.filter(i => i.res === 'F').map(i => i.id)};
}
function outLines(c, R) {
  if (R.stop) return [{t: 'ERROR collecting test_rails.py', c: 'r'}, {t: '# --strict-markers: ป้าย smok ไม่ได้ลงทะเบียนใน pytest.ini จึงหยุดก่อนรัน', c: 'r'}];
  const L = [];
  if (!R.run.length) { L.push({t: R.sum, c: 'd'}); return L; }
  L.push({t: R.run.map(i => i.res === 'P' ? '.' : i.res === 'F' ? 'F' : 's').join(''), c: R.nf ? 'r' : 'g'});
  R.run.filter(i => i.res === 'F').forEach(i => { L.push({t: `E   AssertionError: ${i.r}=${i.v} V`, c: 'r'}); L.push({t: `E   assert ${i.d} <= (${py(i.n)} * ${i.t})`, c: 'r'}); });
  if (R.ns) L.push({t: 'SKIPPED [1] test_rails.py:20: ตัวอย่าง: ข้ามในรอบสั้น', c: 'd'});
  R.run.filter(i => i.res === 'F').forEach(i => L.push({t: `FAILED test_rails.py::${i.id}`, c: 'r'}));
  L.push({t: R.sum, c: R.nf ? 'r' : 'g'});
  return L;
}
function xmlLines(R, sn) {
  if (R.stop || !R.run.length) return ['<!-- ไม่มีเทสต์ถูกรัน ไม่มีผลให้ส่ง -->'];
  const L = [`<testsuite name="pytest" errors="0" failures="${R.nf}"`, `           skipped="${R.ns}" tests="${R.run.length}" ...>`, '  <properties>', `    <property name="serial" value="${sn}"/>`, '  </properties>'];
  R.run.slice(0, 5).forEach(i => {
    const cls = i.id === 'test_burnin' ? 'test_rails' : 'test_rails';
    L.push(`  <testcase classname="${cls}"`);
    if (i.res === 'F') L.push(`            name="${i.id}">`, `    <failure message="AssertionError: ${i.r}=${i.v} V ...">`);
    else L.push(`            name="${i.id}"${i.res === 's' ? '>' : '/>'}`);
    if (i.res === 's') L.push('    <skipped .../>');
  });
  return L.slice(0, 19);
}

/* ---------- scene state ---------- */
const CM = {x: 10, y: 10, w: 494, lh: 17.4, n: 19};
const TM = {x: 10, y: 396, w: 1020, lh: 18, n: 9};
let I, ph = 0, cur = -1, view = 'param', conn = false, scanOn = false, tokOn = false, tok = 0, sel = [1, 1, 1, 1, 1], connects = 0;
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x2t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x2-tl ' + (l?.c || '')); } }
function tPush(api, t, c = '') { TL.push({t, c}); while (TL.length > TM.n) TL.shift(); tRender(api); }
function tClear(api) { tTok++; TL = []; tRender(api); }
async function tType(api, cmd, out = []) {
  const tk = ++tTok; tPush(api, '$ ', 'p');
  for (let k = 1; k <= cmd.length; k += 2) { if (tk !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(22); }
  if (tk !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(200); if (tk !== tTok) return; typeof l === 'string' ? tPush(api, l) : tPush(api, l.t, l.c); }
}
function hlCode(line, E) {
  const ci = line.indexOf('# '), code = ci >= 0 ? line.slice(0, ci) : line, cm = ci >= 0 ? line.slice(ci) : '';
  const parts = code.split(/("[^"]*")/).map((p, i) => i % 2 ? `<tspan class="s">${E(p)}</tspan>` : E(p).replace(/\b(def|import|yield|print|assert)\b/g, '<tspan class="k">$1</tspan>').replace(/(@pytest\.[\w.]+)/, '<tspan class="d">$1</tspan>').replace(/^(\[pytest\]|addopts|markers)/, '<tspan class="k">$1</tspan>').replace(/(&lt;\/?[\w]+)/g, '<tspan class="k">$1</tspan>'));
  return parts.join('') + (cm ? `<tspan class="c">${E(cm)}</tspan>` : '');
}
let FILE = [], FNAME = '';
function setFile(api, name, lines) {
  FNAME = name; FILE = lines; api.q('#x2fn').textContent = name;
  for (let i = 0; i < CM.n; i++) { const e = api.q('#x2c' + i), n = api.q('#x2n' + i); e.innerHTML = lines[i] != null ? hlCode(lines[i], api.esc) : ''; n.textContent = lines[i] != null ? i + 1 : ''; }
  setLine(api, -1);
}
function setLine(api, ...ls) { cur = ls[0] ?? -1; api.qa('.x2-cur').forEach((r, k) => { const l = ls[k]; r.style.display = l == null || l < 0 ? 'none' : ''; if (l >= 0) r.setAttribute('y', CM.y + 32 + l * CM.lh - 12.5); }); }
function setView(api, v) { view = v; ['param', 'mark', 'conf', 'xml'].forEach(k => { api.q('#x2v' + k).style.opacity = v === k ? 1 : 0; }); }
function setConn(api, on) { conn = on; api.q('#x2led').setAttribute('class', 'x2-led' + (on ? ' on' : '')); }
function setSerial(api, sn) { api.q('#x2sn').textContent = sn; api.q('#x2snb').textContent = '--serial ' + sn; }
const hl = (api, ...ids) => api.qa('.x2-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id.slice(4))));
function paramRows(api, R) {
  R.run.filter(i => i.r).forEach((i, k) => {
    const g = api.q('#x2pr' + k); if (!g) return;
    g.querySelector('.id').textContent = `[${i.r}-${py(i.n)}-${i.t}]`;
    g.querySelector('.m').textContent = `|${i.v} − ${py(i.n)}| = ${i.d.toFixed(3)}  ≤ ${i.lim.toFixed(3)} ?`;
    const r = g.querySelector('.r'); r.textContent = i.res === 'P' ? 'PASS' : 'FAIL'; g.setAttribute('class', 'x2-pr ' + (i.res === 'P' ? 'ok' : 'bad'));
  });
}
function markPills(api, mk, expr) {
  const tags = [mk, mk, mk, mk, 'slow'];
  const ok = t => !expr ? true : expr === 'smoke' ? t === 'smoke' : expr === 'slow' ? t === 'slow' : t !== 'slow';
  sel = tags.map(t => ok(t) ? 1 : 0);
  tags.forEach((t, i) => { const g = api.q('#x2mp' + i); g.querySelector('text.t').textContent = t; g.setAttribute('class', 'x2-mp ' + (t === 'slow' ? 'slow' : t === 'smok' ? 'typo' : 'smoke') + (sel[i] ? '' : ' off')); });
  api.q('#x2mexp').textContent = expr ? `-m "${expr}"` : '(ไม่ใส่ -m)';
  api.q('#x2mres').textContent = `รัน ${sel.reduce((a, b) => a + b, 0)} ตัว`;
}
function confCount(api, scope) {
  const files = [5, 2, 3], n = scope === 'session' ? 1 : scope === 'module' ? 3 : 10;
  api.q('#x2cc').textContent = `connect ${n} ครั้ง (scope="${scope}")`;
  return n;
}

/* ---------- frame ---------- */
function frame(api, dt) {
  ph += dt * .001;
  const cab = api.q('#x2cab'), L = cab.getTotalLength();
  api.qa('.x2-cd').forEach((d, i) => { const k = (ph * .4 + i / 6) % 1, p = cab.getPointAtLength((i % 2 ? k : 1 - k) * L); d.setAttribute('cx', f1(p.x)); d.setAttribute('cy', f1(p.y)); d.style.opacity = conn ? 1 : 0; });
  api.q('#x2led').style.opacity = conn ? f1(.6 + .4 * Math.abs(Math.sin(ph * 5))) : 1;
  api.qa('.x2-pled').forEach((e, i) => { e.style.opacity = f1(.45 + .55 * Math.max(0, Math.sin(ph * 3 + i * 1.3))); });
  const bm = api.q('#x2beam'); bm.style.opacity = scanOn ? f1(.55 + .35 * Math.sin(ph * 9)) : 0;
  if (scanOn) { const s = Math.sin(ph * 2.4) * 16; bm.setAttribute('points', `${f1(SCN[0])},${f1(SCN[1])} ${f1(LBL[0] - 22 + s)},${f1(LBL[1] - 4)} ${f1(LBL[0] + 22 + s)},${f1(LBL[1] + 6)}`); }
  if (view === 'param') api.qa('.x2-ptk').forEach((d, i) => { const p = api.q('#x2pa' + i), Lp = p.getTotalLength(), q = p.getPointAtLength(((ph * .5 + i * .17) % 1) * Lp); d.setAttribute('cx', f1(q.x)); d.setAttribute('cy', f1(q.y)); });
  if (view === 'mark') api.qa('.x2-mtk').forEach((d, i) => {
    const k = (ph * .35 + i * .2) % 1, y0 = 206 + i * 32, x = 614 + k * 290, pass = sel[i];
    const y = x < 760 ? y0 + (292 - y0) * ((x - 614) / 146) : 292; d.setAttribute('cx', f1(x)); d.setAttribute('cy', f1(y)); d.style.opacity = pass ? 1 : (x < 700 ? 1 : 0);
  });
  if (view === 'conf') api.qa('.x2-ctk').forEach((d, i) => { const p = api.q('#x2ca' + i), Lp = p.getTotalLength(), q = p.getPointAtLength(((ph * .45 + i * .3) % 1) * Lp); d.setAttribute('cx', f1(q.x)); d.setAttribute('cy', f1(q.y)); });
  if (view === 'xml' && tokOn) { tok = (tok + dt * .0004) % 4; api.q('#x2tok').setAttribute('cx', f1(566 + tok * 116)); api.qa('.x2-fb').forEach((b, i) => b.classList.toggle('on', Math.floor(tok) === i)); }
  if (cur >= 0) api.qa('.x2-cur').forEach(r => { r.style.opacity = f1(.6 + .4 * Math.abs(Math.sin(ph * 3))); });
  api.qa('.x2-hl.on').forEach(h => { h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
async function motion(api) { do { await ambient(api, 1500); await api.sleep(10); } while (talking()); }
let SCN = [0, 0], LBL = [0, 0];
function reset(api) {
  tClear(api); setConn(api, false); scanOn = false; tokOn = false; hl(api); api.chip(null); setSerial(api, 'SN-DEMO-042');
  setView(api, 'param'); setFile(api, 'test_rails.py', RAILSF('smoke')); paramRows(api, runSt({})); markPills(api, 'smoke', ''); confCount(api, 'session'); frame(api, 0);
}

/* ---------- cards ---------- */
let pm = {meas: {...MEAS0}, volts: false};
function cardParam(api) {
  const rows = RAILS.map(([r, n, t]) => { const v = pm.meas[r], d = Math.abs(v - n), lim = pm.volts ? t : n * t; return {r, n, t, v, d, lim, ok: d <= lim}; });
  api.cardA('ตาราง RAILS (คำนวณจริง)', 'แก้ค่าที่วัดได้แล้วดูผลทีละแถว', `<div class="mes"><table><thead><tr><th>ชื่อเทสต์</th><th>วัดได้ V</th><th>|v − nominal|</th><th>ยอมได้</th><th>ผล</th></tr></thead><tbody>${rows.map(o => `<tr class="${o.ok ? '' : 'bad'}"><td><code>[${o.r}-${py(o.n)}-${o.t}]</code></td><td><input class="x2-in" data-r="${o.r}" type="number" step="0.01" value="${o.v}"></td><td>${o.d.toFixed(3)}</td><td>${o.lim.toFixed(3)}</td><td>${o.ok ? api.res('PASS', 'ok') : api.res('FAIL', 'bad')}</td></tr>`).join('')}</tbody></table></div>
    <div class="defs"><button id="x2tv" aria-pressed="${pm.volts}">อ่าน tol เป็นโวลต์ (ผิด)</button><button id="x2rs">ค่าตามหน้า 1–2</button></div>
    <p class="defnote">${pm.volts ? api.res('ตีความผิด', 'bad') + ' tol 0.05 กลายเป็น ±0.05 V ทุกราง ราง P12V ยอมได้แค่ 0.05 V แทนที่จะเป็น 0.6 V' : 'ยอมได้ = nominal × tol เช่น P3V3 ยอมได้ 3.3 × 0.05 = 0.165 V แต่คลาด 0.18 V จึง FAIL'} เพิ่มรางใหม่ทำได้ด้วยการเพิ่มแถวในตาราง</p>`);
  api.A.oninput = e => { const r = e.target.dataset.r; if (!r) return; pm.meas[r] = +e.target.value || 0; cardParam(api); const el = api.A.querySelector(`[data-r="${r}"]`); el.focus(); };
  api.A.onclick = e => { if (e.target.closest('#x2tv')) { pm.volts = !pm.volts; cardParam(api); } if (e.target.closest('#x2rs')) { pm = {meas: {...MEAS0}, volts: false}; cardParam(api); } };
}
let mkc = {m: 'smoke', typo: false, strict: true};
function cardMark(api) {
  const R = runSt({m: mkc.m, typo: mkc.typo, strict: mkc.strict});
  api.cardA('เลือกรันด้วยป้าย (คำนวณจริง)', 'ไฟล์ test_rails.py มี 5 เทสต์', `<div class="defs">${[['', 'ไม่ใส่ -m'], ['smoke', '-m smoke'], ['not slow', '-m "not slow"'], ['slow', '-m slow']].map(([v, t]) => `<button data-m="${v}" aria-pressed="${mkc.m === v}">${t}</button>`).join('')}</div>
    <div class="defs" style="padding-top:0"><button id="x2ty" aria-pressed="${mkc.typo}">สะกดผิดเป็น smok</button><button id="x2st" aria-pressed="${mkc.strict}">--strict-markers</button></div>
    <div class="x2-pick">${R.stop ? `<span>${api.res('หยุดทันที', 'may')} ป้าย smok ไม่ได้ลงทะเบียนใน pytest.ini pytest จึงไม่ยอมรันจนกว่าจะแก้ชื่อ</span>` : `<span>รัน <b>${R.run.length}</b> ตัว ข้ามเพราะไม่ตรงป้าย <b>${R.desel}</b> ตัว ${R.run.length ? '' : '(exit code 5 ไม่มีเทสต์ถูกรัน)'}</span>${mkc.typo ? `<span>${api.res('หลุดเงียบ', 'bad')} ไม่มี --strict-markers pytest แค่เตือน และเทสต์ราง 4 ตัวหลุดจาก -m smoke ไปเฉย ๆ</span>` : ''}`}</div>`);
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m != null) mkc.m = b.dataset.m; if (b.id === 'x2ty') mkc.typo = !mkc.typo; if (b.id === 'x2st') mkc.strict = !mkc.strict; cardMark(api); markPills(api, mkc.typo ? 'smok' : 'smoke', mkc.m); };
}
let cf = {scope: 'session', sn: 'SN-DEMO-042', keep: false};
function cardConf(api) {
  const n = cf.scope === 'session' ? 1 : cf.scope === 'module' ? 3 : 10, sn = cf.sn.trim() || 'SN-DEMO-001';
  api.cardA('conftest.py และ --serial', 'สามไฟล์ใช้ fixture dut ร่วมกัน', `<div class="x2-fin"><label>--serial (เว้นว่าง = ใช้ค่าเริ่มต้น)<input id="x2sni" value="${api.esc(cf.sn)}" autocomplete="off" spellcheck="false"></label></div>
    <div class="defs" style="padding-top:0">${['session', 'module', 'function'].map(s => `<button data-s="${s}" aria-pressed="${cf.scope === s}">scope="${s}"</button>`).join('')}</div>
    <div class="x2-pick"><span>test_rails.py 5 เทสต์ test_fans.py 2 เทสต์ test_ports.py 3 เทสต์ (จำนวนในสองไฟล์หลังเป็นตัวอย่าง)</span><span>ต่อคอนโซล <b>${n} ครั้ง</b> เลขเครื่องในรายงานคือ <b>${api.esc(sn)}</b></span></div>
    <div class="defs" style="padding-top:0"><button id="x2kp" aria-pressed="${cf.keep}">เทสต์แรกแก้ค่าใน dut</button></div>
    <p class="defnote">${cf.keep && cf.scope === 'session' ? api.res('ค่าค้าง', 'bad') + ' fixture แบบ session ใช้ของชิ้นเดียวทั้งรอบ เทสต์ถัดไปจึงได้ค่าที่ถูกแก้แล้ว' : 'ของที่เปิดช้าอย่างคอนโซลใช้ session ส่วนค่าที่เทสต์แก้ได้ให้แยกเป็น fixture scope function'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x2sni') return; cf.sn = e.target.value; setSerial(api, cf.sn.trim() || 'SN-DEMO-001'); const pos = e.target.selectionStart; cardConf(api); const el = document.getElementById('x2sni'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { cf.scope = b.dataset.s; confCount(api, cf.scope); } if (b.id === 'x2kp') cf.keep = !cf.keep; cardConf(api); };
}
let xr = {mode: 'full', p3: 3.48, prop: 'suite'};
function cardXml(api) {
  const first = runSt({p3: 3.48}), c = {p3: xr.p3, prevFail: first.fails, lf: xr.mode === 'lf', ff: xr.mode === 'ff'}, R = runSt(c);
  api.cardA('รายงานและรันซ้ำ (คำนวณจริง)', 'รอบแรก ..F.s', `<label class="sl">P3V3 หลังแก้ <input id="x2p3" type="range" min="3.20" max="3.50" step="0.01" value="${xr.p3}"> <b>${xr.p3.toFixed(2)} V</b></label>
    <div class="defs" style="padding-top:0"><button data-x="full" aria-pressed="${xr.mode === 'full'}">รันเต็ม</button><button data-x="lf" aria-pressed="${xr.mode === 'lf'}">--lf</button><button data-x="ff" aria-pressed="${xr.mode === 'ff'}">--ff</button></div>
    <div class="x2-pick"><span>ลำดับที่รัน: <code>${R.run.map(i => i.r || 'burnin').join(' → ')}</code></span><span>XML: tests=<b>${R.run.length}</b> failures=<b>${R.nf}</b> skipped=<b>${R.ns}</b> errors=<b>0</b></span></div>
    <p class="defnote">${xr.mode === 'lf' ? '--lf รันเฉพาะตัวที่ fail รอบก่อน ใช้ตอนแก้ แต่ก่อนปล่อยใช้ต้องรันเต็มอีกรอบ' : xr.mode === 'ff' ? '--ff รันตัวที่ fail รอบก่อนขึ้นก่อน แล้วรันที่เหลือต่อ' : 'รันเต็มทุกตัว ผลนี้คือผลที่ส่งเข้าระบบได้'}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x2p3') return; xr.p3 = +e.target.value; cardXml(api); document.getElementById('x2p3').focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; xr.mode = b.dataset.x; cardXml(api); };
}

/* ---------- lab ---------- */
const LB = {sn: 'SN-DEMO-042', m: '', typo: false, strict: true, p3: 3.48};
function labCard(api) {
  api.cardA('ตั้งสถานีแล้วรัน', 'ค่าวัดเป็นตัวอย่างตามหน้า 2', `<div class="x2-fin"><label>เลขเครื่องที่สแกน<input id="x2lsn" value="${api.esc(LB.sn)}" autocomplete="off" spellcheck="false"></label><label>-m<select id="x2lm">${[['', '(ไม่ใส่)'], ['smoke', 'smoke'], ['not slow', '"not slow"'], ['slow', 'slow']].map(([v, t]) => `<option value="${v}" ${LB.m === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <label class="sl">P3V3 วัดได้ <input id="x2lp3" type="range" min="3.10" max="3.55" step="0.01" value="${LB.p3}"> <b>${LB.p3.toFixed(2)} V</b></label>
    <div class="defs" style="padding-top:0"><button data-k="typo" aria-pressed="${LB.typo}">ป้ายสะกดผิด smok</button><button data-k="strict" aria-pressed="${LB.strict}">--strict-markers</button></div>`);
  api.A.oninput = e => { if (e.target.id === 'x2lsn') LB.sn = e.target.value; if (e.target.id === 'x2lp3') { LB.p3 = +e.target.value; labCard(api); document.getElementById('x2lp3').focus(); } };
  api.A.onchange = e => { if (e.target.id === 'x2lm') LB.m = e.target.value; };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; LB[b.dataset.k] = !LB[b.dataset.k]; labCard(api); };
}
let labRes = null;
const labSide = api => `<div class="blk stepc"><h3><i>?</i>รันสถานีหนึ่งรอบ</h3><p>ใส่เลขเครื่อง เลือกป้าย แก้ค่า P3V3 แล้วกด รันสถานี ดูการสแกน การต่อคอนโซลครั้งเดียว ผลใน terminal และไฟล์ report.xml ที่ได้</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้รัน'}</div></div>
  <div class="blk"><p class="sample">ค่าวัดและเลขเครื่องเป็นตัวอย่าง หน้าตาผลและ XML ตามการรันจริงในหน้า 2 (pytest 9.2) ปลายทางของไฟล์ผลต่างกันแต่ละโรงงาน ถามพี่ที่หน้างาน</p></div>`;
function labEnter(api) { reset(api); labRes = null; labCard(api); setView(api, 'xml'); api.cardB('report.xml', 'สร้างจากผลรอบนี้', '<pre class="x2-out">กด รันสถานี</pre>'); tPush(api, '# สแกนเลขเครื่อง แล้วกด รันสถานี', 'p'); api.side(labSide(api)); }
async function labGo(api) {
  const sn = LB.sn.trim() || 'SN-DEMO-001', c = {...LB}, R = runSt(c); labRes = null; api.side(labSide(api)); tClear(api); setConn(api, false);
  setView(api, 'xml'); tokOn = true; tok = 0; setSerial(api, sn); scanOn = true; hl(api, 'lbl');
  await ambient(api, 1400); scanOn = false;
  setFile(api, 'test_rails.py', RAILSF(c.typo ? 'smok' : 'smoke')); setLine(api, 6);
  await tType(api, `pytest --serial ${sn}${c.m ? ` -m ${c.m.includes(' ') ? `"${c.m}"` : c.m}` : ''} --junitxml=results/report.xml`);
  const L = outLines(c, R);
  if (R.stop) {
    for (const l of L) { tPush(api, l.t, l.c); await ambient(api, 300); }
    api.cardB('report.xml', 'ไม่มีไฟล์ผล', '<pre class="x2-out">ไม่มีผล เพราะหยุดตั้งแต่ตอนเก็บเทสต์</pre>');
    labRes = `<b class="may">หยุดก่อนรัน</b> --strict-markers เจอป้าย smok ที่ไม่ได้ลงทะเบียน จึงหยุดทันทีและบอกชื่อป้าย ดีกว่าปล่อยให้เทสต์หลุดไปเงียบ ๆ`; api.side(labSide(api)); return;
  }
  if (R.run.length) { setConn(api, true); connects = 1; tPush(api, `# dut: connect ${sn} (scope session ครั้งเดียว)`, 'd'); hl(api, 'cab'); }
  for (const i of R.run) { if (i.r) { setLine(api, 10); } else setLine(api, 13); await ambient(api, 500); }
  for (const l of L) { tPush(api, l.t, l.c); await ambient(api, 160); }
  if (R.run.length) { tPush(api, `# dut: disconnect ${sn}`, 'd'); setConn(api, false); }
  const X = xmlLines(R, sn); setFile(api, 'results/report.xml', X); hl(api, 'flow');
  api.cardB('report.xml', `tests=${R.run.length} failures=${R.nf}`, `<pre class="x2-out">${api.esc(X.join('\n'))}</pre>`);
  await tType(api, 'echo $?', [{t: String(R.code), c: R.code ? 'r' : 'g'}]);
  labRes = `<b class="${R.nf ? 'bad' : R.run.length ? 'ok' : 'may'}">${R.sum}</b> exit code <b>${R.code}</b><br>เลขเครื่องในรายงาน <code>${api.esc(sn)}</code>${R.fails.length ? `<br>ราง fail: ${R.run.filter(i => i.res === 'F').map(i => `${i.r} ${i.v} V คลาด ${i.d.toFixed(3)} เกิน ${i.lim.toFixed(3)}`).join(', ')}` : ''}${c.typo && !c.strict ? '<br><b class="bad">เทสต์ราง 4 ตัวหลุดจาก -m smoke</b> เพราะไม่มี --strict-markers pytest จึงแค่เตือน' : ''}${!R.run.length ? '<br>ไม่มีเทสต์ถูกรัน ระบบที่ดูแค่ว่าไม่มี FAIL จะเข้าใจผิดว่าผ่าน' : ''}`;
  api.side(labSide(api));
}

/* ---------- cues ---------- */
const chipR = (a, t, c) => a.chip(660, 172, t, c);
const PAGE_OUT = [{t: '..F.s', c: 'r'}, {t: 'E   AssertionError: P3V3=3.48 V', c: 'r'}, {t: 'E   assert 0.18000000000000016 <= (3.3 * 0.05)', c: 'r'}, {t: 'SKIPPED [1] test_rails.py:20: ตัวอย่าง: ข้ามในรอบสั้น', c: 'd'}, {t: 'FAILED test_rails.py::test_rail[P3V3-3.3-0.05]', c: 'r'}, {t: '1 failed, 3 passed, 1 skipped in 0.01s', c: 'r'}];
const CUE = [
  [a => { setView(a, 'param'); setLine(a, 7); chipR(a, 'parametrize: ฟังก์ชันเดียว รันครั้งละแถว'); a.log(['test_rail', '1 ฟังก์ชัน', '4 แถว = 4 เทสต์']); tPush(a, '# ฟังก์ชัน test_rail หนึ่งตัว ได้ 4 เทสต์ ตามแถวใน RAILS', 'p'); },
   a => { setLine(a, 4, 5); hl(a, 'param'); chipR(a, 'แต่ละแถวคือ rail, nominal, tol'); },
   a => { setLine(a, 10); chipR(a, 'ผ่านเมื่อ |v − nominal| ≤ nominal × tol'); a.log(['P0V8', '|0.812 − 0.8| = 0.012 ≤ 0.024', a.res('PASS', 'ok')]); tPush(a, '# P0V8: |0.812 - 0.80| = 0.012 <= 0.80 * 0.03 = 0.024  ผ่าน', 'g'); },
   a => { a.log(['P3V3', '|3.48 − 3.3| = 0.180 > 0.165', a.res('FAIL', 'bad')], 'bad'); chipR(a, 'P3V3: 3.3 × 0.05 = 0.165 แต่คลาด 0.18', 'bad'); a.q('#x2pr2').classList.add('pulse'); tPush(a, '# P3V3: |3.48 - 3.30| = 0.180 >  3.30 * 0.05 = 0.165  fail', 'r'); },
   a => { fire(tType(a, 'pytest -q test_rails.py -m smoke', [{t: '..F.', c: 'r'}, {t: 'FAILED test_rails.py::test_rail[P3V3-3.3-0.05]', c: 'r'}])); chipR(a, 'ชื่อเทสต์มีค่าใน [ ] รู้ทันทีว่ารางไหน fail'); },
   a => { setLine(a, 4, 5); chipR(a, 'เพิ่มรางใหม่ = เพิ่มแถว ไม่ต้องก๊อปฟังก์ชัน', 'may'); a.log(['เพิ่มราง', 'เพิ่มแถวใน RAILS', 'ไม่แก้ฟังก์ชัน']); },
   a => { pm.volts = true; cardParam(a); chipR(a, 'tol เป็นสัดส่วน ไม่ใช่โวลต์ เขียนหน่วยกำกับไว้', 'bad'); }],
  [a => { setView(a, 'mark'); setFile(a, 'test_rails.py', RAILSF('smoke')); setLine(a, 6, 11); markPills(a, 'smoke', ''); chipR(a, 'marker: ติดป้าย smoke หรือ slow ให้เทสต์'); },
   a => { markPills(a, 'smoke', 'smoke'); hl(a, 'mark'); fire(tType(a, 'pytest -m smoke', [{t: '..F.', c: 'r'}, {t: '1 failed, 3 passed, 1 deselected in 0.01s', c: 'r'}])); chipR(a, '-m smoke รันเฉพาะป้าย smoke'); a.log(['-m smoke', 'รัน 4', 'ข้าม burnin']); },
   a => { markPills(a, 'smoke', 'not slow'); chipR(a, '-m "not slow" ข้ามตัวที่ติด slow'); a.log(['-m "not slow"', 'รัน 4', 'ข้าม slow']); },
   a => { setFile(a, 'pytest.ini', INI); setLine(a, 2, 3); hl(a, 'code'); chipR(a, 'ป้ายต้องลงทะเบียนใน pytest.ini'); },
   a => { setFile(a, 'test_rails.py', RAILSF('smok')); setLine(a, 6); markPills(a, 'smok', 'smoke'); hl(a, 'mark'); mkc = {m: 'smoke', typo: true, strict: false}; cardMark(a); tClear(a); fire(tType(a, 'pytest -m smoke   # ไม่มี --strict-markers', [{t: '5 deselected, 1 warning in 0.01s', c: 'd'}])); chipR(a, 'สะกดผิด smok: เทสต์หลุดจาก -m smoke เงียบ ๆ', 'bad'); },
   a => { mkc = {m: 'smoke', typo: true, strict: true}; cardMark(a); fire(tType(a, 'pytest -m smoke   # เปิด --strict-markers', [{t: 'ERROR collecting test_rails.py', c: 'r'}, {t: '# ป้าย smok ไม่ได้ลงทะเบียน หยุดทันที', c: 'r'}])); chipR(a, '--strict-markers: ป้ายผิดหยุดทันที', 'may'); },
   a => { setFile(a, 'test_rails.py', RAILSF('smoke')); markPills(a, 'smoke', 'smoke'); setLine(a, 6); chipR(a, 'ลงทะเบียนป้าย แล้วเปิด --strict-markers ไว้เสมอ', 'may'); }],
  [a => { setView(a, 'conf'); setFile(a, 'conftest.py', CONF); setLine(a, 0); hl(a, 'conf'); chipR(a, 'conftest.py: fixture กลางของทั้งโฟลเดอร์'); a.log(['conftest.py', 'test_rails / fans / ports', 'ใช้ได้ไม่ต้อง import']); },
   a => { setLine(a, 2, 3); scanOn = true; hl(a, 'lbl'); chipR(a, 'pytest_addoption เพิ่มตัวเลือก --serial'); fire(a.sleep(2400).then(() => { scanOn = false; })); },
   a => { setLine(a, 4); fire(tType(a, 'pytest   # ไม่ใส่ --serial', [{t: '# dut ได้ serial = SN-DEMO-001 (ค่าเริ่มต้น)', c: 'd'}])); chipR(a, 'ไม่ใส่ --serial ใช้ค่าเริ่มต้น SN-DEMO-001', 'may'); },
   a => { setLine(a, 5, 8); setConn(a, true); hl(a, 'cab'); confCount(a, 'session'); fire(tType(a, 'pytest -s --serial SN-DEMO-042', [{t: 'connect SN-DEMO-042', c: 'd'}])); a.log(['dut', 'scope="session"', 'connect 1 ครั้ง']); chipR(a, 'scope session: ต่อคอนโซลครั้งเดียวทั้งรอบ'); },
   a => { setLine(a, 9, 10); fire(a.sleep(1800).then(() => { setConn(a, false); tPush(a, 'disconnect SN-DEMO-042', 'd'); })); chipR(a, 'yield ส่งเลขเครื่องให้เทสต์ หลังจบทุกเทสต์จึง disconnect'); },
   a => { setLine(a, 11, 12, 13); hl(a, 'code'); chipR(a, 'autouse: ใส่เลขเครื่องลงรายงานทุกรอบเอง'); a.log(['log_serial', 'record_testsuite_property', 'serial ระดับรอบ']); },
   a => { cf = {scope: 'session', sn: 'SN-DEMO-042', keep: true}; cardConf(a); chipR(a, 'session เก็บค่าที่เทสต์แก้: เทสต์ถัดไปได้ค่าที่ถูกแก้', 'bad'); }],
  [a => { setView(a, 'xml'); tokOn = true; tok = 0; tClear(a); setConn(a, true); scanOn = true; fire(a.sleep(1500).then(() => { scanOn = false; })); fire(tType(a, 'pytest --serial SN-DEMO-042 --junitxml=results/report.xml', PAGE_OUT)); chipR(a, 'ผลจริงจากหน้า 2: ..F.s'); },
   a => { setConn(a, false); hl(a, 'term'); chipR(a, 'บรรทัด E บอกค่าจริง บรรทัด SKIPPED มาจาก -ra', 'may'); a.log(['-ra', 'สรุปทุกอย่างยกเว้นตัวผ่าน', 'SKIPPED / FAILED']); },
   a => { setFile(a, 'results/report.xml', xmlLines(runSt({}), 'SN-DEMO-042')); setLine(a, 0, 1); hl(a, 'code'); chipR(a, 'report.xml: tests=5 failures=1 skipped=1'); a.log(['XML', 'errors=0 failures=1 skipped=1 tests=5', 'ตามหน้า 2']); },
   a => { setLine(a, 3); chipR(a, 'property serial: เลขเครื่องติดไปกับไฟล์ผล'); a.log(['property', 'serial = SN-DEMO-042', 'record_testsuite_property']); },
   a => { hl(a, 'flow'); chipR(a, 'สแกน → pytest → report.xml → ระบบโรงงาน (ถามพี่)'); },
   a => { xr = {mode: 'lf', p3: 3.30, prop: 'suite'}; cardXml(a); tClear(a); fire(tType(a, 'pytest --lf', [{t: '.', c: 'g'}, {t: '1 passed, 4 deselected in 0.01s', c: 'g'}])); chipR(a, '--lf รันเฉพาะตัวที่ fail รอบก่อน', 'may'); },
   a => { xr = {mode: 'full', p3: 3.30, prop: 'suite'}; cardXml(a); fire(tType(a, 'pytest --serial SN-DEMO-042 --junitxml=results/report.xml', [{t: '....s', c: 'g'}, {t: '4 passed, 1 skipped in 0.01s', c: 'g'}])); chipR(a, 'แก้แล้วรันเต็มอีกรอบก่อนปล่อยใช้', 'may'); }]
];

TDX.add({
  id: 'b4-2',
  title: 'pytest บนสถานีทดสอบ',
  sub: 'เกณฑ์ใส่ตารางแล้ว **parametrize** ติดป้ายด้วย **marker** ของกลางไว้ใน **conftest.py** และเก็บผลเป็น **JUnit XML** พร้อมเลขเครื่อง',
  cap: 'ไฟล์ pytest.ini, conftest.py, test_rails.py ผลรันและ XML มาจากหน้า 2 ซึ่งรันจริงด้วย pytest 9.2 ค่าวัดและเลขเครื่องเป็นตัวอย่าง',
  alt: 'แผงโค้ดด้านซ้าย สวิตช์ 1U ที่มีป้ายบาร์โค้ด เครื่องสแกน และสาย console สีฟ้าต่อไปที่สถานีด้านขวาบน แผนภาพเปลี่ยนตามขั้นด้านขวา และ terminal ด้านล่าง',
  view: [1040, 610],
  css: `
#scene .x2-code rect.b{fill:#1f2427;stroke:#0d1013}#scene .x2-code rect.h{fill:#323a40}#scene .x2-code text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x2-cl{font:500 12px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x2-cl .k{fill:#8fb8ff}#scene .x2-cl .s{fill:#f4c64e}#scene .x2-cl .c{fill:#9fe3b5}#scene .x2-cl .d{fill:#e5a3ff}
#scene .x2-ln{font:500 11px var(--mono);fill:#6b7781!important}
#scene .x2-cur{fill:#3a4a5c}
#scene .x2-term rect.b{fill:#1f2427;stroke:#0d1013}#scene .x2-term rect.h{fill:#323a40}#scene .x2-term text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x2-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x2-tl.p{fill:#9fe3b5!important}#scene .x2-tl.g{fill:#8fe0a8!important}#scene .x2-tl.r{fill:#ff9b9b!important}#scene .x2-tl.d{fill:#ffd166!important}
#scene .x2-hl{fill:none;stroke:var(--y);stroke-width:2.8;stroke-dasharray:8 6;opacity:0;transition:opacity .25s}#scene .x2-hl.on{opacity:1}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .sb{font:600 12.5px var(--sans);fill:var(--ink)}
#scene .x2-view{transition:opacity .35s}
#scene .x2-lbl{fill:#fbfbf7;stroke:#888;stroke-width:.6}#scene .x2-bar{fill:#111}#scene #x2sn{display:none}
#scene #x2beam{fill:#ff3030;opacity:0}
#scene .x2-scn{fill:#2b2f33;stroke:#000;stroke-width:.8}#scene .x2-scnw{fill:#f2c230}
#scene #x2cab{fill:none;stroke:#7fc4ea;stroke-width:4;stroke-linecap:round}
#scene .x2-cd{fill:#fff;stroke:#1d6fa0;stroke-width:1.2}
#scene .x2-led{fill:#555}#scene .x2-led.on{fill:#3ddc84}
#scene .x2-pled{fill:#3ddc84}
#scene .x2-st rect.o{fill:#d9dcdf;stroke:#777}#scene .x2-st rect.s{fill:#1f2427}#scene .x2-st text{font:500 10.5px var(--mono);fill:#9fe3b5}
#scene .x2-badge rect{fill:var(--bsoft);stroke:var(--blue);stroke-width:1.4}#scene .x2-badge text{font:600 12.5px var(--mono);fill:var(--blue)}
#scene .x2-box{fill:var(--pan);stroke:var(--line);stroke-width:1.6}
#scene .x2-fnb{fill:var(--bsoft);stroke:var(--blue);stroke-width:2}
#scene .x2-t{font:600 13px var(--sans);fill:var(--ink)}#scene .x2-t.m{font:500 12.5px var(--mono)}#scene .x2-t.s{font-weight:500;font-size:12px;fill:var(--ink2)}#scene .x2-t.b{fill:var(--blue)}
#scene .x2-arr{fill:none;stroke:var(--ink2);stroke-width:1.6}
#scene .x2-pr rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6}#scene .x2-pr .id{font:600 12.5px var(--mono);fill:var(--ink)}#scene .x2-pr .m{font:500 11.5px var(--mono);fill:var(--ink2)}#scene .x2-pr .r{font:700 13px var(--mono)}
#scene .x2-pr.ok rect{stroke:var(--g)}#scene .x2-pr.ok .r{fill:var(--g)}#scene .x2-pr.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x2-pr.bad .r{fill:var(--r)}
#scene .x2-ptk,#scene .x2-ctk{fill:var(--blue)}#scene .x2-mtk{fill:var(--blue)}
#scene .x2-mp rect{stroke-width:1.8;fill:var(--pan)}#scene .x2-mp text{font:600 12.5px var(--mono);text-anchor:middle}
#scene .x2-mp.smoke rect{stroke:var(--blue)}#scene .x2-mp.smoke text{fill:var(--blue)}#scene .x2-mp.slow rect{stroke:#b7791f}#scene .x2-mp.slow text{fill:#b7791f}
#scene .x2-mp.typo rect{stroke:var(--r);fill:var(--rsoft)}#scene .x2-mp.typo text{fill:var(--r)}#scene .x2-mp.off{opacity:.4}
#scene .x2-fun{fill:var(--ysoft);stroke:var(--ink);stroke-width:1.8}
#scene .x2-fb rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6;transition:fill .2s}#scene .x2-fb.on rect{fill:var(--ysoft);stroke:var(--y)}
#scene .x2-fb text{font:600 12.5px var(--sans);text-anchor:middle;fill:var(--ink)}#scene .x2-fb text.m{font:500 11.5px var(--mono);fill:var(--ink2)}
#scene #x2tok{fill:var(--blue)}
#scene .x2-cfb{fill:var(--ysoft);stroke:#b7791f;stroke-width:2}#scene .x2-tfb{fill:var(--pan);stroke:var(--blue);stroke-width:1.6}
#scene .pulse rect{animation:x2p 1s ease-in-out infinite}@keyframes x2p{50%{stroke-width:3.5}}
.x2-fin{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 12px;padding:10px 16px}
.x2-fin label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x2-fin input,.x2-fin select,.x2-in{font:500 15px var(--mono);padding:6px 8px;border:1px solid var(--line);background:var(--pan);color:var(--ink);min-width:0}
.x2-in{width:86px}
.x2-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:6px;font-size:14px}
.x2-pick b{color:var(--blue);font-family:var(--mono)}
.x2-out{margin:10px 16px;padding:10px 12px;background:#1f2427;color:#e8ecef;font:500 12.5px/1.55 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'parametrize: เกณฑ์อยู่ในตาราง',
      say: ['บนสถานีจริง เราต้องเช็กแรงดันหลายราง ถ้าเขียนฟังก์ชันแยกทีละราง โค้ดจะซ้ำกันเต็มไปหมด pytest จึงมี parametrize ให้ใช้ฟังก์ชันเดียวแล้วรันครั้งละแถว ดูบรรทัดที่ไฮไลต์ในไฟล์ test_rails.py',
        'ตาราง RAILS มีสี่แถว แต่ละแถวบอกชื่อราง แรงดันที่ควรได้ และสัดส่วนที่ยอมให้คลาด ดูแผนภาพด้านขวาที่ฟังก์ชันเดียวแตกออกเป็นสี่เทสต์',
        'เกณฑ์ผ่านคือ ค่าที่วัดลบค่าที่ควรได้ แล้วไม่สนเครื่องหมาย ต้องไม่เกินค่าที่ควรได้คูณสัดส่วน ราง P0V8 วัดได้ 0.812 คลาด 0.012 ซึ่งไม่เกิน 0.024 จึงผ่าน',
        'ราง P3V3 วัดได้ 3.48 โวลต์ คลาด 0.18 แต่ยอมได้แค่ 3.3 คูณ 0.05 เท่ากับ 0.165 โวลต์ เทสต์ของรางนี้จึง fail ดูแถวสีแดงด้านขวา',
        'ชื่อของแต่ละเทสต์จะมีค่าของแถวนั้นอยู่ในวงเล็บเหลี่ยม เช่น P3V3-3.3-0.05 เมื่ออ่าน log จึงรู้ทันทีว่ารางไหน fail ดูบรรทัด FAILED ใน terminal',
        'ถ้าจะเพิ่มรางใหม่ เราแค่เพิ่มแถวในตาราง ไม่ต้องคัดลอกฟังก์ชัน',
        'ระวังเรื่องหน่วยของ tol ด้วย ในไฟล์นี้ tol เป็นสัดส่วน ไม่ใช่โวลต์ ถ้าอ่านผิดเป็นโวลต์ เกณฑ์ของราง 12 โวลต์จะแคบลงมาก จึงควรเขียนหน่วยไว้ในชื่อหรือคอมเมนต์'],
      p: '**`@pytest.mark.parametrize("rail,nominal,tol", RAILS)`** รันฟังก์ชันเดียวครั้งละแถว ชื่อเทสต์มีค่าใน `[ ]` เช่น `[P3V3-3.3-0.05]` เกณฑ์ `abs(v - nominal) <= nominal * tol` เพิ่มรางใหม่ทำได้ด้วยการเพิ่มแถว',
      photos: [{f: 'vrm.jpg', t: 'แถวขดลวดสี่เหลี่ยมและตัวเก็บประจุทรงกระบอกรอบซ็อกเก็ต CPU คือวงจรจ่ายไฟ แต่ละรางแรงดันในตาราง RAILS มาจากวงจรแบบนี้บนบอร์ด'}],
      kv: [['P0V8', '0.812 V คลาด 0.012 ≤ 0.024 ผ่าน'], ['P1V8', '1.79 V คลาด 0.010 ≤ 0.090 ผ่าน'], ['P3V3', '3.48 V คลาด 0.180 > 0.165 fail'], ['P12V', '12.04 V คลาด 0.040 ≤ 0.600 ผ่าน']],
      mis: ['สับสน `tol` เป็นสัดส่วนกับเป็นโวลต์ เขียนหน่วยไว้ในชื่อหรือคอมเมนต์'],
      q: {q: 'ราง P3V3 nominal 3.30 tol 0.05 วัดได้ 3.48 V ผลคืออะไร', o: ['ผ่าน เพราะคลาดไม่ถึง 0.2 V', 'fail เพราะคลาด 0.18 V เกิน 0.165 V', 'fail เพราะคลาดเกิน 0.05 V'], a: 1, w: 'ยอมได้ 3.3 × 0.05 = 0.165 V แต่คลาด 0.18 V จึง fail ส่วน 0.05 เป็นสัดส่วน ไม่ใช่โวลต์'}},
    {t: 'marker: ติดป้ายแล้วเลือกรัน',
      say: ['บางเทสต์สั้นและต้องรันทุกเครื่อง บางเทสต์นานอย่าง burn-in เราจึงติดป้ายให้เทสต์ด้วย marker ดูบรรทัด @pytest.mark.smoke และ @pytest.mark.slow ในโค้ด',
        'เมื่อสั่ง pytest ขีด m smoke ระบบจะรันเฉพาะเทสต์ที่ติดป้าย smoke ดูแผนภาพด้านขวาที่เทสต์ slow ถูกกันไว้ ไม่ผ่านกรวย',
        'ถ้าสั่ง ขีด m not slow ก็จะรันทุกตัวยกเว้นตัวที่ติดป้าย slow ซึ่งในไฟล์นี้ได้สี่ตัวเท่ากัน',
        'ป้ายทุกตัวต้องลงทะเบียนไว้ในไฟล์ pytest.ini และในไฟล์นี้เปิด strict markers ไว้ใน addopts ดูบรรทัดที่ไฮไลต์',
        'ถ้าไม่เปิด strict markers แล้วพิมพ์ป้ายผิดเป็น smok pytest จะแค่เตือน และเมื่อสั่ง ขีด m smoke เทสต์รางทั้งสี่ตัวจะหลุดไปเงียบ ๆ ดูใน terminal ที่ไม่มีเทสต์ถูกรันเลย',
        'ถ้าเปิด strict markers ไว้ ป้ายที่สะกดผิดจะทำให้ pytest หยุดทันทีพร้อมบอกชื่อป้าย เราจึงรู้และแก้ได้ก่อนส่งผลออกไป',
        'ดังนั้นให้ลงทะเบียนป้ายทุกตัวในไฟล์ pytest.ini และเปิด strict markers ไว้เสมอ'],
      p: '**`@pytest.mark.smoke`** ติดป้ายให้เทสต์ แล้ว `pytest -m smoke` รันเฉพาะป้ายนั้น `-m "not slow"` ข้ามตัวที่ติด slow ป้ายต้องลงทะเบียนใน `pytest.ini` และเปิด **`--strict-markers`** ป้ายที่สะกดผิดจะหยุดทันที',
      photos: [{f: 'switch_leds_lit.jpg', t: 'สวิตช์หลายเครื่องในแร็กแบบนี้ต้องผ่านเทสต์ smoke ทุกเครื่อง ส่วนเทสต์ slow อย่าง burn-in ใช้เวลานานกว่ามาก จึงแยกป้ายไว้เลือกรัน'}],
      kv: [['-m smoke', 'รันเฉพาะป้าย smoke'], ['-m "not slow"', 'ข้ามตัวที่ติด slow'], ['pytest.ini', 'ลงทะเบียน smoke และ slow'], ['--strict-markers', 'ป้ายที่ไม่ได้ลงทะเบียน = error']],
      mis: ['ไม่เปิด `--strict-markers` แล้วพิมพ์ `@pytest.mark.smok` pytest แค่เตือน พอรัน `-m smoke` เทสต์นั้น **หลุดไปเงียบ ๆ**'],
      q: {q: 'เปิด --strict-markers ไว้ แล้วมีเทสต์ติดป้าย smok ที่ไม่ได้ลงทะเบียน จะเกิดอะไร', o: ['pytest แค่เตือนแล้วรันต่อ', 'pytest หยุดทันทีและบอกว่าป้ายผิด', 'pytest เปลี่ยนเป็น smoke ให้เอง'], a: 1, w: '--strict-markers ทำให้ป้ายที่ไม่ได้ลงทะเบียนเป็น error จึงหยุดทันที ไม่ปล่อยผ่านเงียบ ๆ'}},
    {t: 'conftest.py: ของกลางของสถานี',
      say: ['ไฟล์ชื่อ conftest.py เป็นที่เก็บ fixture กลาง ทุกไฟล์เทสต์ในโฟลเดอร์เดียวกันใช้ได้เลยโดยไม่ต้อง import ดูแผนภาพด้านขวาที่ conftest.py ส่งของไปให้สามไฟล์',
        'ฟังก์ชัน pytest_addoption ใช้เพิ่มตัวเลือกบรรทัดคำสั่งเอง ในที่นี้คือ ขีดขีด serial สำหรับรับเลขเครื่องที่สแกนจากป้ายบาร์โค้ด ดูเครื่องสแกนที่ยิงแสงไปที่ป้ายบนสวิตช์',
        'ถ้าไม่ได้ใส่ ขีดขีด serial มา ระบบจะใช้ค่าเริ่มต้นคือ SN-DEMO-001',
        'fixture ชื่อ dut ตั้ง scope เป็น session จึงต่อคอนโซลครั้งเดียวแล้วใช้ทั้งรอบ ดูสาย console สีฟ้าที่มีจุดข้อมูลวิ่ง และตัวนับที่บอกว่าต่อหนึ่งครั้ง',
        'บรรทัด yield ส่งเลขเครื่องให้ทุกเทสต์ และเมื่อทุกเทสต์จบแล้ว บรรทัดหลัง yield จึงสั่ง disconnect',
        'fixture ชื่อ log_serial ตั้ง autouse ไว้ จึงทำงานเองทุกรอบ และใช้ record_testsuite_property ใส่เลขเครื่องลงรายงานในระดับทั้งรอบ',
        'ข้อควรระวังคือ fixture แบบ session ใช้ของชิ้นเดียวทั้งรอบ ถ้าเทสต์หนึ่งแก้ค่าในนั้น เทสต์ถัดไปจะได้ค่าที่ถูกแก้แล้ว'],
      p: 'fixture ใน **`conftest.py`** ใช้ได้กับทุกไฟล์เทสต์ในโฟลเดอร์ `pytest_addoption` เพิ่มตัวเลือกเอง เช่น **`--serial`** (ค่าเริ่มต้น `SN-DEMO-001`) และ **`scope="session"`** ต่อคอนโซลครั้งเดียว ปิดเมื่อจบทุกเทสต์',
      photos: [{f: 'console_cable.jpg', t: 'สาย console หัว RJ45 ไป DB9 แบบนี้ต่อคอนโซลสวิตช์ fixture แบบ session ต่อครั้งเดียวแล้วใช้ทั้งรอบ'}, {f: 'tor_switch_cabled.jpg', t: 'ป้ายบาร์โค้ดบนตัวเครื่องกลางภาพ สถานีมักสแกนค่าแบบนี้แล้วส่งให้ตัวเลือก --serial'}],
      kv: [['conftest.py', 'fixture กลางของทั้งโฟลเดอร์'], ['--serial', 'ค่าเริ่มต้น SN-DEMO-001'], ['scope="session"', 'connect ครั้งเดียวทั้งรอบ'], ['autouse=True', 'ทำงานเองไม่ต้องขอ']],
      mis: ['fixture แบบ `session` เก็บค่าที่เทสต์แก้ได้ เทสต์ถัดไปได้ค่าที่ถูกแก้แล้ว'],
      q: {q: 'fixture dut ตั้ง scope="session" รันเทสต์ 5 ตัว จะ connect คอนโซลกี่ครั้ง', o: ['1 ครั้ง', '5 ครั้ง', 'ไม่ connect จนกว่าจะเรียกเอง'], a: 0, w: 'scope session เตรียมครั้งเดียวทั้งรอบ ทุกเทสต์ใช้ของชิ้นเดียวกัน'}},
    {t: 'ผลรันและรายงาน JUnit XML',
      say: ['เมื่อสั่งรันพร้อมเลขเครื่องและตัวเลือก junitxml จะได้ผลหน้าตาแบบนี้ ดูใน terminal ซึ่งเป็นผลจริงจากหน้า 2 จุดคือผ่าน F คือ fail และ s คือข้าม',
        'บรรทัด E บอกว่า P3V3 วัดได้ 3.48 โวลต์ และบรรทัด SKIPPED กับ FAILED ด้านล่างมาจากตัวเลือก ขีด ra ที่สรุปทุกอย่างยกเว้นตัวที่ผ่าน',
        'ไฟล์ report.xml ที่ได้บอกว่ามีเทสต์ห้าตัว fail หนึ่ง ข้ามหนึ่ง และ error ศูนย์ ดูไฟล์ทางซ้าย',
        'ในไฟล์มี property ชื่อ serial ที่ fixture log_serial ใส่ไว้ เลขเครื่องจึงติดไปกับไฟล์ผลเสมอ',
        'ไฟล์ JUnit XML เป็นรูปแบบกลางที่ระบบหลายตัวอ่านได้ ลำดับคือสแกนเลขเครื่อง รัน pytest ได้ report.xml แล้วส่งเข้าระบบโรงงาน ส่วนปลายทางจริงต้องถามพี่ที่หน้างาน',
        'ตอนแก้ปัญหา ใช้ ขีดขีด lf เพื่อรันเฉพาะตัวที่ fail รอบก่อน หรือ ขีดขีด ff เพื่อรันตัวที่ fail ก่อนแล้วรันที่เหลือต่อ',
        'แต่เมื่อแก้เสร็จแล้ว ต้องรันเต็มอีกรอบก่อนปล่อยใช้ และผลรอบเต็มนั้นคือผลที่ส่งเข้าระบบ'],
      p: '`--junitxml=results/report.xml` เขียนผลเป็น **JUnit XML** (`tests=5 failures=1 skipped=1 errors=0` และ property `serial`) `-ra` สรุปทุกอย่างยกเว้นตัวที่ผ่าน `--lf` รันเฉพาะตัวที่ fail `--ff` รันตัวที่ fail ก่อน แก้แล้ว **รันเต็มอีกรอบ** ก่อนปล่อยใช้',
      photos: [{f: 'tor_switch_cabled.jpg', t: 'ป้ายบาร์โค้ดกลางภาพคือเลขเครื่องที่ต้องไปโผล่ใน property serial ของ report.xml'}],
      kv: [['..F.s', '3 ผ่าน 1 fail 1 ข้าม'], ['report.xml', 'tests=5 failures=1 skipped=1'], ['property serial', 'SN-DEMO-042'], ['--lf / --ff', 'เฉพาะตัวที่ fail / ตัวที่ fail ก่อน']],
      mis: ['ใช้ `record_property` ใส่เลขเครื่องรายเทสต์ เอกสารเตือนว่าทำให้ XML ไม่ผ่าน schema JUnit รุ่นล่าสุด ค่าระดับรอบใช้ `record_testsuite_property`'],
      q: {q: 'แก้ P3V3 แล้วรัน pytest --lf ผ่าน ขั้นต่อไปควรทำอะไร', o: ['ส่งผลเข้าระบบได้เลย', 'รันเต็มอีกรอบก่อนปล่อยใช้', 'ลบ report.xml เก่าแล้วจบ'], a: 1, w: '--lf รันเฉพาะตัวที่ fail รอบก่อน หลังแก้แล้วต้องรันเต็มอีกรอบก่อนปล่อยใช้'}}
  ],
  draw(api) {
    const E = api.esc;
    let s = '';
    // code panel
    s += `<g class="x2-code"><rect class="b" x="${CM.x}" y="${CM.y}" width="${CM.w}" height="${CM.n * CM.lh + 34}" rx="6"/><rect class="h" x="${CM.x}" y="${CM.y}" width="${CM.w}" height="22" rx="6"/><text class="t" id="x2fn" x="${CM.x + 12}" y="${CM.y + 16}"></text>`;
    for (let k = 0; k < 3; k++) s += `<rect class="x2-cur" x="${CM.x + 4}" width="${CM.w - 8}" height="${CM.lh}" rx="3" style="display:none"/>`;
    for (let i = 0; i < CM.n; i++) { const y = CM.y + 32 + i * CM.lh; s += `<text class="x2-ln" id="x2n${i}" x="${CM.x + 26}" y="${y}" text-anchor="end"></text><text class="x2-cl" id="x2c${i}" x="${CM.x + 34}" y="${y}"></text>`; }
    s += `</g>`;
    const ch = CM.n * CM.lh + 34;
    s += `<polygon class="x2-hl" id="x2h-code" points="${CM.x - 4},${CM.y - 4} ${CM.x + CM.w + 4},${CM.y - 4} ${CM.x + CM.w + 4},${CM.y + ch + 4} ${CM.x - 4},${CM.y + ch + 4}"/>`;
    // station: 1U switch, label, scanner, console cable, station PC
    I = api.iso(12, 591, 30);
    const {cbox, fy, top, P} = I;
    let b = cbox(0, 0, 0, 12, 3, 1.1, '#3b4046');
    for (let i = 0; i < 8; i++) { const x0 = 2.6 + i * 1.1; b += fy(3, x0, x0 + .85, .25, .8, '" style="fill:#9aa1a8;stroke:#222;stroke-width:.4'); const [lx, ly] = P(x0 + .42, 3, .95); b += `<circle class="x2-pled" cx="${f1(lx)}" cy="${f1(ly)}" r="1.4"/>`; }
    b += fy(3, .4, 1.1, .3, .8, '" style="fill:#e6e6e6;stroke:#222;stroke-width:.4');
    { const [x, y] = P(1.7, 3, .55); b += `<circle class="x2-led" id="x2led" cx="${f1(x)}" cy="${f1(y)}" r="2.6"/>`; }
    b += top(1.1, 4, 9, .5, 2.5, 'x2-lbl');
    for (let i = 0; i < 20; i++) { const x0 = 4.3 + i * .2, w = i % 3 === 0 ? .1 : .05; b += top(1.1, x0, x0 + w, .7, 1.6, 'x2-bar'); }
    { const [x, y] = P(6.5, 2.15, 1.1); LBL = P(6.5, 1.2, 1.1); b += `<text id="x2sn" x="${f1(x)}" y="${f1(y + 2)}" text-anchor="middle"></text>`; }
    b += `<text class="sb" x="640" y="150" text-anchor="middle">สวิตช์ที่ทดสอบ (ตัวอย่าง)</text>`;
    SCN = [776, 30];
    b += `<polygon id="x2beam" points=""/><g transform="translate(818,8) scale(-1,1)"><path class="x2-scn" d="M0,20 L22,4 Q30,0 36,6 L44,16 Q46,22 40,24 L26,30 L34,58 Q35,64 28,64 L22,64 Q18,64 17,58 L10,34 Z"/><rect class="x2-scnw" x="26" y="16" width="10" height="4" rx="1" transform="rotate(-30 31 18)"/></g>`;
    b += `<text class="sb" x="800" y="92" text-anchor="middle">เครื่องสแกน</text>`;
    b += `<g class="x2-st"><rect class="o" x="904" y="20" width="122" height="64" rx="4"/><rect class="s" x="910" y="26" width="110" height="44" rx="2"/><text x="918" y="44">station-03</text><text x="918" y="60" id="x2stp">pytest</text></g>`;
    { const [x, y] = P(.75, 3, .55); b += `<path id="x2cab" d="M${f1(x)},${f1(y)} C${f1(x - 6)},${f1(y + 40)} 860,140 906,74"/>`; }
    for (let i = 0; i < 6; i++) b += `<circle class="x2-cd" r="3"/>`;
    b += `<g class="x2-badge" transform="translate(852,102)"><rect width="176" height="26" rx="5"/><text id="x2snb" x="10" y="18"></text></g>`;
    b += `<polygon class="x2-hl" id="x2h-lbl" points="${pts4(P(3.8, .3, 1.1), P(9.2, .3, 1.1), P(9.2, 2.7, 1.1), P(3.8, 2.7, 1.1))}"/>`;
    b += `<polygon class="x2-hl" id="x2h-cab" points="548,4 1032,4 1032,134 548,134"/>`;
    s += b;
    // views y 200..370 at x 520..1030
    let v = '';
    // param
    v += `<g id="x2vparam" class="x2-view"><rect class="x2-fnb" x="522" y="248" width="110" height="56" rx="10"/><text class="x2-t m b" x="577" y="272" text-anchor="middle">test_rail</text><text class="x2-t s" x="577" y="292" text-anchor="middle">1 ฟังก์ชัน</text>`;
    for (let i = 0; i < 4; i++) { const y = 214 + i * 40; v += `<path class="x2-arr" id="x2pa${i}" d="M632,276 C650,276 650,${y + 15} 668,${y + 15}"/><circle class="x2-ptk" r="3.5"/><g class="x2-pr" id="x2pr${i}"><rect x="670" y="${y}" width="356" height="34" rx="6"/><text class="id" x="680" y="${y + 14}"></text><text class="m" x="680" y="${y + 28}"></text><text class="r" x="1016" y="${y + 22}" text-anchor="end"></text></g>`; }
    v += `<polygon class="x2-hl" id="x2h-param" points="664,208 1032,208 1032,374 664,374"/></g>`;
    // mark
    v += `<g id="x2vmark" class="x2-view" style="opacity:0">`;
    for (let i = 0; i < 5; i++) { const y = 194 + i * 32; v += `<g class="x2-mp smoke" id="x2mp${i}"><rect x="524" y="${y}" width="86" height="24" rx="12"/><text class="t" x="567" y="${y + 17}">smoke</text></g>`; }
        v += `<text class="x2-t m" x="760" y="206" text-anchor="middle" id="x2mexp"></text><polygon class="x2-fun" points="700,214 820,214 778,270 778,310 742,310 742,270"/>`;
    for (let i = 0; i < 5; i++) v += `<circle class="x2-mtk" r="4"/>`;
    v += `<text class="x2-t" x="850" y="286" id="x2mres" style="fill:var(--g)"></text><text class="x2-t s" x="850" y="306">ตัวที่ไม่ตรงป้ายถูกกันไว้</text>`;
    v += `<text class="x2-t s" x="700" y="346">ป้ายต้องลงทะเบียนใน pytest.ini</text>`;
    v += `<polygon class="x2-hl" id="x2h-mark" points="518,188 1032,188 1032,356 518,356"/></g>`;
    // conf
    v += `<g id="x2vconf" class="x2-view" style="opacity:0"><rect class="x2-box" x="522" y="196" width="506" height="170" rx="10"/><text class="x2-t" x="536" y="216">tests/</text>`;
    v += `<rect class="x2-cfb" x="540" y="232" width="170" height="66" rx="8"/><text class="x2-t m" x="625" y="256" text-anchor="middle" style="fill:#b7791f">conftest.py</text><text class="x2-t s" x="625" y="276" text-anchor="middle">--serial, dut, log_serial</text>`;
    ['test_rails.py', 'test_fans.py', 'test_ports.py'].forEach((f, i) => { const y = 218 + i * 44; v += `<path class="x2-arr" id="x2ca${i}" d="M710,265 C750,265 750,${y + 15} 790,${y + 15}"/><circle class="x2-ctk" r="3.5"/><rect class="x2-tfb" x="792" y="${y}" width="160" height="30" rx="6"/><text class="x2-t m b" x="872" y="${y + 20}" text-anchor="middle">${f}</text>`; });
    v += `<text class="x2-t" x="540" y="324" id="x2cc" style="fill:var(--g)"></text><text class="x2-t s" x="540" y="348">ทุกไฟล์ใช้ dut ได้โดยไม่ต้อง import</text>`;
    v += `<polygon class="x2-hl" id="x2h-conf" points="534,226 716,226 716,304 534,304"/></g>`;
    // xml flow
    v += `<g id="x2vxml" class="x2-view" style="opacity:0">${[['สแกน', 'เลขเครื่อง'], ['pytest', '--serial ...'], ['report.xml', 'JUnit XML'], ['ระบบโรงงาน', 'ถามพี่']].map(([a, m], i) => `<g class="x2-fb"><rect x="${524 + i * 126}" y="214" width="112" height="52" rx="10"/><text x="${580 + i * 126}" y="236">${a}</text><text class="m" x="${580 + i * 126}" y="255">${m}</text></g>${i < 3 ? `<path class="x2-arr" d="M${637 + i * 126},240 L${649 + i * 126},240"/>` : ''}`).join('')}<circle id="x2tok" cy="274" r="5" cx="566"/>`;
    v += `<text class="x2-t s" x="524" y="304">ภาพร่าง: ปลายทางของไฟล์ผลต่างกันแต่ละโรงงาน</text><text class="x2-t s" x="524" y="326">-ra สรุปทุกอย่างยกเว้นตัวที่ผ่าน · --lf รันเฉพาะตัวที่ fail · --ff รันตัวที่ fail ก่อน</text>`;
    v += `<polygon class="x2-hl" id="x2h-flow" points="518,206 1030,206 1030,284 518,284"/></g>`;
    s += v;
    // terminal
    s += `<g class="x2-term"><rect class="b" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><rect class="h" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="6"/><text class="t" x="${TM.x + 12}" y="${TM.y + 16}">tdev@station-03: ~/tests (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x2-tl" id="x2t${i}" x="${TM.x + 12}" y="${TM.y + 40 + i * TM.lh}"></text>`;
    s += `</g><polygon class="x2-hl" id="x2h-term" points="${TM.x - 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y + TM.n * TM.lh + 36} ${TM.x - 4},${TM.y + TM.n * TM.lh + 36}"/>`;
    return s;
    function pts4(...a) { return a.map(p => p.map(f1).join(',')).join(' '); }
  },
  before(api, k) {
    reset(api);
    if (k === 1) { setView(api, 'mark'); }
    if (k === 2) { setView(api, 'conf'); setFile(api, 'conftest.py', CONF); }
    if (k === 3) { setView(api, 'xml'); }
    api.cardB(['ผลแต่ละแถว', 'ป้ายที่เลือก', 'ของกลางใน conftest.py', 'อ่านผลและรายงาน'][k], 'ตัวอย่าง', api.logTable([['ราง', 'คำนวณ', 'ผล'], ['คำสั่ง', 'รัน', 'ข้าม'], ['ชื่อ', 'ค่า', 'ผล'], ['ส่วน', 'ค่า', 'มาจาก']][k], 'กด PLAY แล้วดูทีละขั้น'));
    frame(api, 0);
  },
  step(api, k) {
    if (k === 0) { pm = {meas: {...MEAS0}, volts: false}; cardParam(api); }
    if (k === 1) { mkc = {m: 'smoke', typo: false, strict: true}; cardMark(api); }
    if (k === 2) { cf = {scope: 'session', sn: 'SN-DEMO-042', keep: false}; cardConf(api); }
    if (k === 3) { xr = {mode: 'full', p3: 3.48, prop: 'suite'}; cardXml(api); }
  },
  async play(api, k) { await motion(api); hl(api); api.chip(null); },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); setView(api, 'xml'); scanOn = true; hl(api, 'lbl'); chipR(api, 'สแกนเลขเครื่องแล้วส่งให้ --serial'); fire(api.sleep(2500).then(() => { scanOn = false; })); }
      if (i === 1) { hl(api, 'code'); chipR(api, 'เลือก -m หรือแก้ค่า P3V3 ในการ์ด'); }
      if (i === 2) { hl(api, 'term'); chipR(api, 'ลองป้ายสะกดผิด กับและไม่มี --strict-markers', 'may'); }
      if (i === 3) { hl(api, 'flow'); tokOn = true; chipR(api, 'ดูเลขเครื่องและจำนวนใน report.xml', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) { try { f(api); } catch (e) { console.error(e); } }
  },
  lab: {
    name: 'รันสถานีหนึ่งรอบ', run: 'รันสถานี',
    photos: [{f: 'tor_switch_cabled.jpg', t: 'ป้ายบาร์โค้ดกลางภาพคือค่าที่สแกนแล้วส่งให้ --serial และไปโผล่ใน report.xml'}, {f: 'console_cable.jpg', t: 'สาย console ที่ fixture dut ต่อครั้งเดียวต่อรอบ'}],
    say: ['ในห้องทดลองนี้ เราจะรันสถานีหนึ่งรอบ เริ่มจากสแกนเลขเครื่องบนป้าย แล้วส่งให้ตัวเลือก ขีดขีด serial',
      'ลองเลือก ขีด m เป็น smoke หรือ not slow และลองแก้ค่า P3V3 ที่วัดได้ให้อยู่ในเกณฑ์ แล้วดูว่าผลเปลี่ยนอย่างไร',
      'ลองเปิดป้ายสะกดผิดเป็น smok ทั้งแบบมีและไม่มี strict markers แล้วเทียบกันว่าแบบไหนบอกปัญหาให้เรารู้',
      'ทุกครั้งให้ดู report.xml ว่าจำนวนเทสต์ จำนวนที่ fail และเลขเครื่องตรงกับเครื่องที่ทดสอบจริงหรือไม่'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
