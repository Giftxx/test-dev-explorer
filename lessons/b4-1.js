/* เครื่องมือทดสอบ เล่ม 4 · หน้า 1 pytest พื้นฐาน: test, assert, fixture
   Facts: TestBench/handbook/summary5/p01_pytest.py (discovery test_*.py / *_test.py, functions starting with test, Test classes
   without __init__; plain assert; pytest.approx default rel=1e-6 or abs=1e-12 whichever is wider; pytest.raises; @pytest.fixture
   requested by name, code before yield = setup, after yield = teardown and still runs when the test fails; scopes function/module/
   session (5/2/1 setups); -q symbols . F E s x; -v -x -k -s file::test; exit codes 0–5; the page's test_psu.py and its real pytest 9.2
   output; พลาดบ่อย box).
   Real computation: name -> collected or not (+ exit code 5), approx tolerance check, setups per scope, a small runner that
   applies -k (substring of "file::name", so -k psu matches every test in test_psu.py), -x, exit code, and teardown placement. */
{
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');
const f1 = v => v.toFixed(1);

/* ---------- the page's test file (blank lines removed to fit) ---------- */
const CODE = [
  '# test_psu.py',
  'import pytest',
  'from station import read_voltage  # ฟังก์ชันอ่านค่า (ตัวอย่าง)',
  'def test_p3v3_in_limit():',
  '    v = read_voltage("P3V3")',
  '    assert 3.135 <= v <= 3.465  # 3.3 V ±5%',
  'def test_p12v_nominal():',
  '    assert read_voltage("P12V") == pytest.approx(12.0, abs=0.1)',
  'def test_unknown_rail():',
  '    with pytest.raises(ValueError, match="unknown rail"):',
  '        read_voltage("P5V")  # ต้องแจ้ง error จึงผ่าน',
  '@pytest.fixture',
  'def psu():',
  '    print("OUTP ON")  # เตรียม',
  '    yield "psu-1"  # ค่าที่ส่งให้เทสต์',
  '    print("OUTP OFF")  # เก็บกวาด รันเสมอ',
  'def test_with_psu(psu):  # ขอ fixture ด้วยชื่อ',
  '    assert psu == "psu-1"',
  'def test_p12v_strict():  # ตั้งใจให้ fail',
  '    assert read_voltage("P12V") < 12.0'
];
const DEFS = {3: 1, 6: 1, 8: 1, 16: 1, 18: 1, 12: 0};   // def lines: 1 = collected, 0 = not a test (fixture)
const CM = {x: 10, y: 10, w: 532, lh: 16.4};
const TM = {x: 10, y: 396, w: 1020, lh: 18, n: 9};

/* ---------- runner (readings are samples; 12.04 is the page's) ---------- */
const READ = {P3V3: 3.31, P12V: 12.04};
const TESTS = [
  {n: 'test_p3v3_in_limit', l: 3, rail: 'P3V3', run: c => READ.P3V3 >= c.lo && READ.P3V3 <= c.hi ? null : `assert ${c.lo} <= ${READ.P3V3} <= ${c.hi}`},
  {n: 'test_p12v_nominal', l: 6, rail: 'P12V', run: c => Math.abs(READ.P12V - 12) <= c.abs + 1e-12 ? null : `assert ${READ.P12V} == 12.0 ± ${c.abs}`},
  {n: 'test_unknown_rail', l: 8, rail: 'P5V', run: () => null},
  {n: 'test_with_psu', l: 16, fix: true, run: c => c.inTest ? 'assert 12.04 < 12.0' : null},
  {n: 'test_p12v_strict', l: 18, rail: 'P12V', run: c => c.strict ? 'assert 12.04 < 12.0' : null}
];
const DEF = {lo: 3.135, hi: 3.465, abs: .1, file: 'test_psu.py', k: '', x: false, v: true, inTest: false, strict: true};
function runAll(c) {
  const fileOk = /^test_.*\.py$/.test(c.file) || /_test\.py$/.test(c.file);
  if (!fileOk) return {code: 5, rows: [], sum: 'no tests ran in 0.01s', psuLeftOn: false};
  let rows = [], stop = false, psuLeftOn = false;
  const sel = TESTS.filter(t => !c.k || `${c.file}::${t.n}`.includes(c.k));
  if (!sel.length) return {code: 5, rows: [], sum: `5 deselected in 0.01s`, psuLeftOn: false};
  sel.forEach((t, i) => {
    if (stop) return;
    if (t.n === 'test_p12v_strict' && !c.strict) return;
    const e = t.run(c); rows.push({t, e, pct: 0});
    if (t.fix && c.inTest && e) psuLeftOn = true;
    if (e && c.x) stop = true;
  });
  rows.forEach((r, i) => { r.pct = Math.round((i + 1) / rows.length * 100); });
  const nf = rows.filter(r => r.e).length, np = rows.length - nf;
  return {code: rows.length ? (nf ? 1 : 0) : 5, rows, nf, np, sum: `${nf ? nf + ' failed, ' : ''}${np} passed in 0.02s`, psuLeftOn};
}
function outLines(c, res) {
  const L = [];
  if (!res.rows.length) { L.push({t: res.sum, c: 'd'}); return L; }
  if (c.v) res.rows.forEach(r => L.push({t: `${c.file}::${r.t.n} ${r.e ? 'FAILED' : 'PASSED'}`.padEnd(48) + `[${String(r.pct).padStart(3)}%]`, c: r.e ? 'r' : 'g'}));
  else L.push({t: `${c.file} ` + res.rows.map(r => r.e ? 'F' : '.').join('') + `   [100%]`, c: res.nf ? 'r' : 'g'});
  res.rows.filter(r => r.e).forEach(r => L.push({t: `E       ${r.e}`, c: 'r'}));
  L.push({t: res.sum, c: res.nf ? 'r' : 'g'});
  return L;
}

/* ---------- scene state ---------- */
let I, ph = 0, psuOn = false, probe = 'P3V3', cur = -1, view = 'tree', scan = true, tokOn = false, tok = 0;
let TL = [], tTok = 0;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x1t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x1-tl ' + (l?.c || '')); } }
function tPush(api, t, c = '') { TL.push({t, c}); while (TL.length > TM.n) TL.shift(); tRender(api); }
function tClear(api) { tTok++; TL = []; tRender(api); }
async function tType(api, cmd, out = []) {
  const tk = ++tTok; tPush(api, '$ ', 'p');
  for (let k = 1; k <= cmd.length; k += 2) { if (tk !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tk !== tTok) return; TL[TL.length - 1].t = '$ ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(220); if (tk !== tTok) return; typeof l === 'string' ? tPush(api, l) : tPush(api, l.t, l.c); }
}
function setLine(api, l) { cur = l; const r = api.q('#x1cur'); r.style.opacity = l < 0 ? 0 : 1; if (l >= 0) r.setAttribute('y', CM.y + 30 + l * CM.lh - 12); }
function marks(api, on) { Object.entries(DEFS).forEach(([l, ok]) => { const m = api.q('#x1m' + l); m.textContent = on ? (ok ? '✓' : '✗') : ''; m.setAttribute('class', 'x1-mk ' + (ok ? 'g' : 'r')); }); }
function setPsu(api, on) { psuOn = on; api.q('#x1out').setAttribute('class', 'x1-outl' + (on ? ' on' : '')); const b = api.q('#x1ps'); b.querySelector('text').textContent = on ? 'OUTP ON' : 'OUTP OFF'; b.setAttribute('class', 'x1-badge ' + (on ? 'on' : '')); api.q('#x1lcdv').textContent = on ? '12.00' : ' 0.00'; }
function setView(api, v) { view = v; api.q('#x1vtree').style.opacity = v === 'tree' ? 1 : 0; api.q('#x1vbench').style.opacity = v === 'tree' ? 0 : 1; api.q('#x1flow').style.opacity = v === 'flow' ? 1 : 0; api.q('#x1sym').style.opacity = v === 'sym' ? 1 : 0; }
const TP = {P3V3: [9.9, 1.2], P12V: [9.9, 2.7], P5V: [8.4, 3.7], home: [11.6, 4.6]};
function probeTo(api, rail, ms = 900) {
  probe = rail; const [x, y] = I.P(...TP[rail], .3), g = api.q('#x1prb'), m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(g.getAttribute('transform') || '') || [0, x, y];
  fire(api.along(g, [[+m[1], +m[2]], [x, y]], ms));
  const rd = api.q('#x1rd'); rd.querySelector('text').textContent = rail === 'home' ? 'read_voltage(...)' : rail === 'P5V' ? 'read_voltage("P5V") → ValueError: unknown rail' : `read_voltage("${rail}") → ${READ[rail].toFixed(2)} V (ตัวอย่าง)`;
  rd.setAttribute('class', 'x1-badge ' + (rail === 'P5V' ? 'bad' : rail === 'home' ? '' : 'on'));
}
const hl = (api, ...ids) => api.qa('.x1-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id.slice(4))));

/* ---------- frame ---------- */
function frame(api, dt) {
  ph += dt * .001;
  api.qa('.x1-cd').forEach((d, i) => {
    const w = api.q(i % 2 ? '#x1wb' : '#x1wr'), L = w.getTotalLength(), k = (ph * .45 + Math.floor(i / 2) / 4) % 1, p = w.getPointAtLength((i % 2 ? 1 - k : k) * L);
    d.setAttribute('cx', f1(p.x)); d.setAttribute('cy', f1(p.y)); d.style.opacity = psuOn ? 1 : 0;
  });
  api.q('#x1outled').style.opacity = psuOn ? (.7 + .3 * Math.sin(ph * 6)) : .15;
  if (cur >= 0) api.q('#x1cur').style.opacity = f1(.55 + .45 * Math.abs(Math.sin(ph * 3)));
  if (view === 'tree' && scan) { const k = (ph * .35) % 1; api.q('#x1scan').setAttribute('transform', `translate(0,${f1(k * 150)})`); }
  if (view === 'flow' && tokOn) { tok = (tok + dt * .00035) % 4; const x = 568 + tok * 116; api.q('#x1tok').setAttribute('cx', f1(x)); api.qa('.x1-fb').forEach((b, i) => b.classList.toggle('on', Math.floor(tok) === i)); }
  if (view === 'sym') api.qa('.x1-sy').forEach((s, i) => { s.style.opacity = f1(.55 + .45 * Math.max(0, Math.sin(ph * 2 - i * .8))); });
  const bob = Math.sin(ph * 4) * 1.5; api.q('#x1tip').setAttribute('cy', f1(bob));
  api.qa('.x1-hl.on').forEach(h => { h.style.strokeDashoffset = f1(-ph * 30); });
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
async function motion(api) { do { await ambient(api, 1500); await api.sleep(10); } while (talking()); }
function reset(api) { tClear(api); setLine(api, -1); marks(api, false); setPsu(api, false); hl(api); api.chip(null); tokOn = false; scan = true; setView(api, 'bench'); probeTo(api, 'home', 10); frame(api, 0); }

/* ---------- cards ---------- */
let nm = {file: 'test_psu.py', fn: 'test_p3v3', cls: '', init: false};
function cardNames(api) {
  const E = api.esc, fileOk = /^test_.*\.py$/.test(nm.file.trim()) || /_test\.py$/.test(nm.file.trim());
  const clsOk = !nm.cls.trim() || (/^Test/.test(nm.cls.trim()) && !nm.init), fnOk = /^test/.test(nm.fn.trim());
  const ok = fileOk && clsOk && fnOk;
  const why = !fileOk ? 'ชื่อไฟล์ต้องเป็น test_*.py หรือ *_test.py' : !clsOk ? (nm.init ? 'class ที่มี __init__ จะไม่ถูกเก็บ' : 'ชื่อ class ต้องขึ้นต้นด้วย Test') : !fnOk ? 'ชื่อฟังก์ชันหรือเมธอดต้องขึ้นต้นด้วย test' : 'ชื่อถูกทุกชั้น pytest จะเก็บไปรัน';
  api.cardA('pytest จะหาเจอไหม', 'พิมพ์ชื่อลองดู', `<div class="x1-fin"><label>ไฟล์<input id="x1nf" value="${E(nm.file)}" autocomplete="off" spellcheck="false"></label><label>class (เว้นว่างได้)<input id="x1nc" value="${E(nm.cls)}" autocomplete="off" spellcheck="false"></label><label>ฟังก์ชันหรือเมธอด<input id="x1nn" value="${E(nm.fn)}" autocomplete="off" spellcheck="false"></label></div>
    <div class="defs" style="padding-top:0"><button id="x1ni" aria-pressed="${nm.init}">class นี้มี __init__</button></div>
    <div class="x1-pick"><span><code>${E(nm.file.trim())}::${nm.cls.trim() ? E(nm.cls.trim()) + '::' : ''}${E(nm.fn.trim())}</code></span><span>${ok ? api.res('เก็บไปรัน', 'ok') : api.res('มองข้าม', 'bad')} ${E(why)}</span>${ok ? '' : '<span>ถ้าทั้งโฟลเดอร์ไม่มีเทสต์ที่เก็บได้เลย pytest จบด้วย exit code <b>5</b> ทั้งที่ไม่มีอะไรรันจริง</span>'}</div>`);
  api.A.oninput = e => { const m = {x1nf: 'file', x1nc: 'cls', x1nn: 'fn'}[e.target.id]; if (!m) return; nm[m] = e.target.value; const pos = e.target.selectionStart; cardNames(api); const el = document.getElementById(e.target.id); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { if (e.target.closest('#x1ni')) { nm.init = !nm.init; cardNames(api); } };
}
let ap = {exp: 12.0, act: 12.04, mode: 'abs', abs: .1};
function cardApprox(api) {
  const tol = ap.mode === 'abs' ? ap.abs : Math.max(1e-6 * Math.abs(ap.exp), 1e-12), d = Math.abs(ap.act - ap.exp), ok = d <= tol + 1e-15;
  const sci = v => v === 0 ? '0' : Math.abs(v) < .001 ? v.toExponential(1) : String(+v.toPrecision(4));
  api.cardA('pytest.approx (คำนวณจริง)', 'แก้ค่าแล้วดูผล', `<div class="x1-fin"><label>ค่าที่อ่านได้<input id="x1aa" type="number" step="0.01" value="${ap.act}"></label><label>ค่าที่คาด<input id="x1ae" type="number" step="0.1" value="${ap.exp}"></label></div>
    <div class="defs" style="padding-top:0"><button data-m="def" aria-pressed="${ap.mode === 'def'}">ค่าเริ่มต้น rel=1e-6</button><button data-m="abs" aria-pressed="${ap.mode === 'abs'}">abs=${ap.abs}</button><button data-m="float">ลอง 0.1 + 0.2 กับ 0.3</button></div>
    ${ap.mode === 'abs' ? `<label class="sl">abs <input id="x1ab" type="range" min="0.01" max="0.5" step="0.01" value="${ap.abs}"> <b>${ap.abs}</b></label>` : ''}
    <div class="x1-f">|${sci(ap.act)} − ${sci(ap.exp)}| = ${sci(d)} ${ok ? '≤' : '>'} ยอมคลาด ${sci(tol)} ${ok ? api.res('PASS', 'ok') : api.res('FAIL', 'bad')}</div>
    <p class="defnote">${ap.mode === 'def' ? 'ค่าเริ่มต้นยอมคลาด 1 ในล้านส่วนของค่าที่คาด (rel=1e-6) หรือ 1e-12 แล้วแต่ค่าไหนกว้างกว่า ค่าที่วัดจากเครื่องจริงจึงควรตั้ง abs เอง' : 'ตั้ง abs เอง ยอมให้คลาดได้ตามจำนวนที่เขียน หน่วยเดียวกับค่าที่วัด'} ส่วนการเทียบทศนิยมด้วย == ตรง ๆ เช่น 0.1 + 0.2 == 0.3 ให้ผลเป็นเท็จ</p>`);
  api.A.oninput = e => {
    const id = e.target.id; if (id === 'x1aa') ap.act = +e.target.value || 0; else if (id === 'x1ae') ap.exp = +e.target.value || 0; else if (id === 'x1ab') ap.abs = +e.target.value; else return;
    cardApprox(api); const el = document.getElementById(id); el.focus();
  };
  api.A.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; if (b.dataset.m === 'float') { ap = {exp: .3, act: .1 + .2, mode: 'def', abs: ap.abs}; } else ap.mode = b.dataset.m; cardApprox(api); };
}
let sc = {scope: 'function', where: 'yield', fail: true};
function cardScope(api) {
  const files = [['test_psu.py', 3], ['test_fan.py', 2]], n = sc.scope === 'function' ? 5 : sc.scope === 'module' ? 2 : 1;
  const left = sc.where === 'test' && sc.fail;
  api.cardA('scope และที่วางโค้ดปิดไฟ', 'นับจำนวนครั้งที่ fixture เตรียมของ', `<div class="defs">${['function', 'module', 'session'].map(s => `<button data-s="${s}" aria-pressed="${sc.scope === s}">scope="${s}"</button>`).join('')}</div>
    <div class="x1-pick"><span>${files.map(([f, k]) => `${f} มี ${k} เทสต์`).join(' และ ')} ทุกเทสต์ขอ fixture เดียวกัน</span><span>fixture เตรียมของ <b>${n} ครั้ง</b> ${sc.scope === 'function' ? '(ใหม่ทุกเทสต์ ค่าเริ่มต้น)' : sc.scope === 'module' ? '(ครั้งเดียวต่อไฟล์)' : '(ครั้งเดียวทั้งรอบ)'}</span></div>
    <div class="defs" style="padding-top:0"><button data-w="yield" aria-pressed="${sc.where === 'yield'}">ปิดไฟหลัง yield</button><button data-w="test" aria-pressed="${sc.where === 'test'}">ปิดไฟบรรทัดท้ายเทสต์</button><button data-f="1" aria-pressed="${sc.fail}">assert ในเทสต์ fail</button></div>
    <p class="defnote">${left ? api.res('ไฟยังเปิดค้าง', 'bad') + ' assert fail ก่อนถึงบรรทัดปิดไฟ บรรทัดนั้นจึงไม่ถูกรัน' : api.res('ไฟถูกปิด', 'ok') + (sc.where === 'yield' ? ' โค้ดหลัง yield รันเสมอ แม้เทสต์จะ fail' : ' เทสต์ผ่านจึงรันถึงบรรทัดปิดไฟ')} เปิดคอนโซลช้าใช้ session ค่าที่เทสต์แก้ใช้ function</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) sc.scope = b.dataset.s; if (b.dataset.w) sc.where = b.dataset.w; if (b.dataset.f) sc.fail = !sc.fail;
    cardScope(api); setPsu(api, sc.where === 'test' && sc.fail);
  };
}
let op = {v: true, x: false, k: ''};
function cardRun(api) {
  const c = {...DEF, ...op}, res = runAll(c), L = outLines(c, res);
  api.cardA('ลองสั่ง pytest (คำนวณจริง)', 'ผลจากไฟล์ test_psu.py', `<div class="defs"><button data-o="v" aria-pressed="${op.v}">-v</button><button data-o="x" aria-pressed="${op.x}">-x</button></div>
    <div class="x1-fin"><label>-k<input id="x1k" value="${api.esc(op.k)}" placeholder="เช่น p12v หรือ psu" autocomplete="off" spellcheck="false"></label></div>
    <pre class="x1-out">$ pytest${op.v ? ' -v' : ' -q'}${op.x ? ' -x' : ''}${op.k ? ` -k ${api.esc(op.k)}` : ''}\n${L.map(l => api.esc(l.t)).join('\n')}\n$ echo $?\n${res.code}</pre>
    <p class="defnote">exit code <b>${res.code}</b> ${['เก็บเทสต์ได้และผ่านหมด', 'มีเทสต์ไม่ผ่าน', '', '', '', 'ไม่เจอเทสต์เลย'][res.code]} ${op.k && 'test_psu.py'.includes(op.k) ? 'คำค้น -k เทียบกับชื่อไฟล์ด้วย จึงจับทุกเทสต์ในไฟล์นี้' : ''}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; op[b.dataset.o] = !op[b.dataset.o]; cardRun(api); };
  api.A.oninput = e => { if (e.target.id !== 'x1k') return; op.k = e.target.value.trim(); const pos = e.target.selectionStart; cardRun(api); const el = document.getElementById('x1k'); el.focus(); el.setSelectionRange(pos, pos); };
}

/* ---------- lab ---------- */
const LB = {...DEF};
function labCard(api) {
  const E = api.esc;
  api.cardA('เขียนเกณฑ์แล้วรัน', 'ค่าวัด P3V3 3.31 V และ P12V 12.04 V (ตัวอย่าง)', `<div class="x1-fin"><label>ชื่อไฟล์<select id="x1lf"><option ${LB.file === 'test_psu.py' ? 'selected' : ''}>test_psu.py</option><option ${LB.file === 'check_psu.py' ? 'selected' : ''}>check_psu.py</option></select></label><label>P3V3 ต่ำสุด<input id="x1llo" type="number" step="0.005" value="${LB.lo}"></label><label>P3V3 สูงสุด<input id="x1lhi" type="number" step="0.005" value="${LB.hi}"></label><label>-k<input id="x1lk" value="${E(LB.k)}" autocomplete="off" spellcheck="false"></label></div>
    <label class="sl">P12V abs <input id="x1lab" type="range" min="0.01" max="0.3" step="0.01" value="${LB.abs}"> <b>${LB.abs} V</b></label>
    <div class="defs" style="padding-top:0"><button data-k="strict" aria-pressed="${LB.strict}">มี test_p12v_strict</button><button data-k="x" aria-pressed="${LB.x}">-x</button><button data-k="inTest" aria-pressed="${LB.inTest}">ปิดไฟในเทสต์แทน yield</button></div>`);
  api.A.oninput = e => { const m = {x1llo: 'lo', x1lhi: 'hi', x1lab: 'abs'}[e.target.id]; if (m) { LB[m] = +e.target.value; if (m === 'abs') { labCard(api); document.getElementById('x1lab').focus(); } } if (e.target.id === 'x1lk') LB.k = e.target.value.trim(); };
  api.A.onchange = e => { if (e.target.id === 'x1lf') LB.file = e.target.value; };
  api.A.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; LB[b.dataset.k] = !LB[b.dataset.k]; labCard(api); };
}
let labRes = null;
const labSide = api => `<div class="blk stepc"><h3><i>?</i>รัน pytest กับสถานีจำลอง</h3><p>แก้เกณฑ์หรือชื่อไฟล์ แล้วกด รัน pytest ดูบรรทัดโค้ดที่กำลังรัน หัววัดที่จิ้มรางไฟ ไฟของแหล่งจ่าย และผลใน terminal</p></div>
  <div class="blk"><div class="result">${labRes || 'ยังไม่ได้รัน'}</div></div>
  <div class="blk"><p class="sample">ค่าวัด P3V3 เป็นตัวอย่าง ค่า 12.04 V และหน้าตาผลมาจากการรันจริงในหน้า 1 (pytest 9.2) บรรทัด E ของกรณีอื่นย่อให้สั้น</p></div>`;
function labEnter(api) { reset(api); labRes = null; labCard(api); api.cardB('ผลแต่ละเทสต์', 'ตัวอย่าง', api.logTable(['ลำดับ', 'เทสต์', 'ผล'], 'กด รัน pytest')); tPush(api, '# แก้เกณฑ์ในการ์ด แล้วกด รัน pytest', 'p'); api.side(labSide(api)); }
async function labGo(api) {
  const c = {...LB, v: true}, res = runAll(c); labRes = null; api.side(labSide(api)); tClear(api); setPsu(api, false);
  api.cardB('ผลแต่ละเทสต์', 'ตัวอย่าง', api.logTable(['ลำดับ', 'เทสต์', 'ผล'], ''));
  await tType(api, `pytest -v${c.x ? ' -x' : ''}${c.k ? ' -k ' + c.k : ''}`);
  if (!res.rows.length) {
    hl(api, 'term'); tPush(api, res.sum, 'd'); await tType(api, 'echo $?', ['5']);
    api.log(['-', 'ไม่มีเทสต์ถูกเก็บ', api.res('exit 5', 'may')]);
    labRes = `<b class="may">exit code 5 ไม่เจอเทสต์เลย</b> ${c.file !== 'test_psu.py' ? `ไฟล์ ${api.esc(c.file)} ไม่ตรงรูปแบบ test_*.py หรือ *_test.py pytest จึงมองข้าม` : 'คำค้น -k ไม่ตรงกับชื่อเทสต์ใด'} สคริปต์สถานีที่ดูแค่ว่า "ไม่มี FAIL" จะเข้าใจผิดว่าผ่าน`;
    api.side(labSide(api)); return;
  }
  const L = outLines(c, res);
  for (let i = 0; i < res.rows.length; i++) {
    const r = res.rows[i]; setLine(api, r.t.l); hl(api, 'code');
    if (r.t.fix) { setPsu(api, true); tPush(api, '# fixture psu: OUTP ON', 'p'); }
    if (r.t.rail) probeTo(api, r.t.rail, 600);
    await ambient(api, 1100);
    tPush(api, L[i].t, L[i].c); api.log([String(i + 1), r.t.n, r.e ? api.res('FAILED', 'bad') : api.res('PASSED', 'ok')], r.e ? 'bad' : '');
    if (r.t.fix) { if (!c.inTest) { setPsu(api, false); tPush(api, '# fixture psu: OUTP OFF (หลัง yield)', 'p'); } else if (r.e) tPush(api, '# assert fail ก่อนบรรทัดปิดไฟ: OUTP ยัง ON', 'r'); else setPsu(api, false); }
    await ambient(api, 400);
  }
  for (const l of L.slice(res.rows.length)) tPush(api, l.t, l.c);
  await tType(api, 'echo $?', [String(res.code)]); setLine(api, -1); probeTo(api, 'home', 500);
  labRes = `<b class="${res.nf ? 'bad' : 'ok'}">${res.sum}</b> exit code <b>${res.code}</b><br>${res.rows.filter(r => r.e).map(r => `${r.t.n}: <code>${api.esc(r.e)}</code>`).join('<br>')}
    ${res.psuLeftOn ? '<br><b class="bad">แหล่งจ่ายยังเปิดค้าง</b> โค้ดปิดไฟอยู่หลัง assert ที่ fail จึงไม่ถูกรัน ให้ย้ายไปไว้หลัง yield ใน fixture' : '<br><b class="ok">แหล่งจ่ายถูกปิดแล้ว</b>'}${c.x && res.nf ? '<br>-x หยุดทันทีที่ fail ตัวแรก เทสต์ที่เหลือไม่ได้รัน' : ''}`;
  api.side(labSide(api));
}

/* ---------- cues ---------- */
const chipR = (a, t, c) => a.chip(560, view === 'tree' ? 22 : 84, t, c);
const CUE = [
  [a => { hl(a, 'code'); chipR(a, 'pytest: ตัวรันเทสต์ของ Python'); tPush(a, '# ทุกฟังก์ชัน def test_... คือหนึ่งเทสต์', 'p'); },
   a => { setView(a, 'tree'); hl(a, 'tree'); chipR(a, 'หาไฟล์ test_*.py หรือ *_test.py รวมโฟลเดอร์ย่อย'); fire(tType(a, 'ls tests/', ['test_psu.py  fan_test.py  station.py  check_psu.py'])); },
   a => { a.q('#x1fm').style.opacity = 1; a.log(['test_psu.py', 'fan_test.py', a.res('เก็บ', 'ok')]); a.log(['station.py', 'check_psu.py', a.res('มองข้าม', 'bad')], 'bad'); chipR(a, 'station.py และ check_psu.py ไม่ตรงรูปแบบ', 'bad'); },
   a => { hl(a, 'fn'); a.q('#x1gm').style.opacity = 1; marks(a, true); chipR(a, 'ฟังก์ชัน test... และเมธอด test... ใน class Test...'); },
   a => { hl(a, 'init'); chipR(a, 'class ที่ขึ้นต้นด้วย Test ห้ามมี __init__', 'bad'); a.log(['class TestFan', 'มี __init__', a.res('ไม่ถูกเก็บ', 'bad')], 'bad'); },
   a => { hl(a, 'term'); fire(tType(a, 'pytest   # ในโฟลเดอร์ที่มีแต่ check_psu.py', [{t: 'no tests ran in 0.01s', c: 'd'}]).then(() => tType(a, 'echo $?', [{t: '5', c: 'r'}]))); chipR(a, 'ชื่อผิด: pytest ไม่รันอะไร จบด้วย exit code 5', 'bad'); },
   a => { setView(a, 'tree'); hl(a, 'tree'); chipR(a, 'ตั้งชื่อให้ถูกก็พอ ไม่ต้องเขียนตัวสั่งรันเอง', 'may'); }],
  [a => { setView(a, 'bench'); setLine(a, 5); hl(a, 'code'); chipR(a, 'assert เงื่อนไขเป็นจริง = ผ่าน'); },
   a => { probeTo(a, 'P3V3'); hl(a, 'rd'); fire(a.sleep(900).then(() => { tPush(a, 'test_psu.py::test_p3v3_in_limit PASSED', 'g'); a.log(['P3V3', '3.135 ≤ 3.31 ≤ 3.465', a.res('PASS', 'ok')]); })); chipR(a, 'อ่าน P3V3 ได้ 3.31 V (ตัวอย่าง) อยู่ในช่วง ±5%'); },
   a => { setLine(a, 18); probeTo(a, 'P12V'); hl(a, 'code'); fire(a.sleep(900).then(() => { tPush(a, 'test_psu.py::test_p12v_strict FAILED', 'r'); tPush(a, 'E       assert 12.04 < 12.0', 'r'); a.log(['P12V', '12.04 < 12.0', a.res('FAIL', 'bad')], 'bad'); })); chipR(a, 'FAIL แล้ว pytest แสดงค่าจริงให้ ไม่ต้อง print เอง', 'bad'); },
   a => { setLine(a, 7); hl(a, 'code'); ap = {exp: 12, act: 12.04, mode: 'abs', abs: .1}; cardApprox(a); fire(a.sleep(900).then(() => { tPush(a, 'test_psu.py::test_p12v_nominal PASSED', 'g'); a.log(['P12V', 'approx(12.0, abs=0.1)', a.res('PASS', 'ok')]); })); chipR(a, 'ทศนิยมใช้ pytest.approx ตั้ง abs เอง'); },
   a => { ap = {exp: .3, act: .1 + .2, mode: 'def', abs: .1}; cardApprox(a); tPush(a, '>>> 0.1 + 0.2 == 0.3', 'p'); tPush(a, 'False', 'r'); chipR(a, 'ค่าเริ่มต้น rel=1e-6 หรือ abs=1e-12 0.1 + 0.2 == 0.3 เป็นเท็จ', 'may'); },
   a => { setLine(a, 9); probeTo(a, 'P5V'); hl(a, 'rd'); fire(a.sleep(900).then(() => { tPush(a, 'test_psu.py::test_unknown_rail PASSED', 'g'); a.log(['P5V', 'ValueError ตามที่คาด', a.res('PASS', 'ok')]); })); chipR(a, 'pytest.raises: ต้องแจ้ง error จึงผ่าน'); },
   a => { setLine(a, 5); probeTo(a, 'home'); hl(a, 'code'); chipR(a, 'assert คือเกณฑ์ผ่าน เขียนให้ตรงกับสเปก', 'may'); }],
  [a => { setView(a, 'flow'); setLine(a, 11); hl(a, 'code'); chipR(a, 'fixture: เตรียมของให้เทสต์ แล้วเก็บกวาด'); tPush(a, '$ pytest -s -q test_psu.py::test_with_psu', 'p'); },
   a => { setLine(a, 16); hl(a, 'code'); chipR(a, 'ใส่ชื่อ psu เป็นพารามิเตอร์ pytest ส่งค่าให้เอง'); a.log(['test_with_psu(psu)', 'ขอด้วยชื่อ', 'ไม่ต้องเรียกเอง']); },
   a => { setLine(a, 13); tokOn = true; tok = 0; setPsu(a, true); hl(a, 'psu', 'flow'); tPush(a, 'OUTP ON', 'd'); a.log(['ก่อน yield', 'print("OUTP ON")', a.res('ไฟเปิด', 'ok')]); chipR(a, 'ก่อน yield: เตรียม OUTP ON'); },
   a => { setLine(a, 14); tok = 1; chipR(a, 'yield "psu-1": ส่งค่าให้เทสต์ แล้วเทสต์รัน'); fire(a.sleep(1200).then(() => { setLine(a, 17); tok = 2; })); },
   a => { setLine(a, 15); tok = 3; setPsu(a, false); hl(a, 'psu'); tPush(a, '.OUTP OFF', 'd'); tPush(a, '1 passed in 0.01s', 'g'); a.log(['หลัง yield', 'print("OUTP OFF")', a.res('ไฟปิด', 'ok')]); chipR(a, 'หลัง yield: เก็บกวาด รันเสมอแม้เทสต์ fail', 'may'); },
   a => { sc = {scope: 'session', where: 'yield', fail: true}; cardScope(a); a.log(['scope', 'function / module / session', '5 / 2 / 1 ครั้ง']); chipR(a, 'scope: function ทุกเทสต์ module ต่อไฟล์ session ครั้งเดียว'); },
   a => { sc = {scope: 'function', where: 'test', fail: true}; cardScope(a); setPsu(a, true); hl(a, 'psu'); tPush(a, '# ปิดไฟไว้ท้ายเทสต์ แล้ว assert fail ก่อน: ไฟเปิดค้าง', 'r'); chipR(a, 'ปิดไฟในเทสต์: assert fail ก่อน ไฟเปิดค้าง', 'bad'); }],
  [a => { setView(a, 'sym'); hl(a, 'term'); tClear(a); fire(tType(a, 'pytest -v', [{t: 'test_psu.py::test_p3v3_in_limit PASSED    [ 20%]', c: 'g'}, {t: 'test_psu.py::test_p12v_nominal PASSED     [ 40%]', c: 'g'}, {t: 'test_psu.py::test_unknown_rail PASSED     [ 60%]', c: 'g'}, {t: 'test_psu.py::test_with_psu PASSED         [ 80%]', c: 'g'}, {t: 'test_psu.py::test_p12v_strict FAILED      [100%]', c: 'r'}])); chipR(a, 'pytest -v: ผลทีละเทสต์ (ผลจริง pytest 9.2)'); },
   a => { tPush(a, 'E       assert 12.04 < 12.0', 'r'); tPush(a, '1 failed, 4 passed in 0.02s', 'r'); a.log(['สรุป', '1 failed, 4 passed', a.res('ตัวที่ 5 ตั้งใจให้ fail', 'may')]); chipR(a, 'บรรทัด E บอกค่าจริงที่ทำให้ fail', 'bad'); },
   a => { hl(a, 'sym'); chipR(a, 'โหมด -q: . ผ่าน F ไม่ผ่าน E พังตอนเตรียม s ข้าม x รู้อยู่ว่าพัง'); a.log(['-q', '. F E s x', 'อ่านทีละตัว']); },
   a => { hl(a, 'symE'); chipR(a, 'E ไม่ใช่ F: มักเป็นปัญหาสถานี ไม่ใช่บอร์ด', 'bad'); a.log(['E', 'พังตอนเตรียม fixture', a.res('เช็กสถานีก่อน', 'may')]); },
   a => { op = {v: true, x: false, k: 'psu'}; cardRun(a); fire(tType(a, 'pytest -k psu   # จับครบทั้ง 5 ตัว', [{t: '# เพราะคำค้นเทียบกับชื่อไฟล์ test_psu.py ด้วย', c: 'd'}])); chipR(a, '-k psu จับทุกเทสต์ในไฟล์ test_psu.py', 'may'); },
   a => { hl(a, 'term'); fire(tType(a, 'echo $?', [{t: '1', c: 'r'}])); a.log(['exit code', '0 ผ่านหมด 1 มี fail 5 ไม่เจอเทสต์', 'สคริปต์สถานีอ่าน']); chipR(a, 'exit code: 0 ผ่านหมด 1 มี fail 5 ไม่เจอเทสต์'); },
   a => { op = {v: true, x: false, k: ''}; cardRun(a); hl(a, 'term'); chipR(a, 'ดู exit code 0 ก่อนเชื่อว่าผ่าน', 'may'); }]
];

/* ---------- tiny syntax colouring ---------- */
function hlCode(line, E) {
  const ci = line.indexOf('#'), code = ci >= 0 ? line.slice(0, ci) : line, cm = ci >= 0 ? line.slice(ci) : '';
  const parts = code.split(/("[^"]*")/).map((p, i) => i % 2 ? `<tspan class="s">${E(p)}</tspan>` : E(p).replace(/\b(def|import|from|assert|with|yield|class)\b/g, '<tspan class="k">$1</tspan>').replace(/(@pytest\.fixture)/, '<tspan class="d">$1</tspan>'));
  return parts.join('') + (cm ? `<tspan class="c">${E(cm)}</tspan>` : '');
}

TDX.add({
  id: 'b4-1',
  title: 'pytest พื้นฐาน: test, assert, fixture',
  sub: 'pytest เป็นตัวรันเทสต์ของ Python ตั้งชื่อ **test_** ให้มันหาเจอ ใช้ **assert** เป็นเกณฑ์ ของที่ต้องเปิดแล้วปิดใส่ **fixture** แบบ yield และดู **exit code 0** ก่อนเชื่อว่าผ่าน',
  cap: 'โค้ดและผล pytest -v มาจากหน้า 1 ซึ่งรันจริงด้วย pytest 9.2 ค่าวัด P3V3 แหล่งจ่าย และบอร์ดเป็นตัวอย่าง',
  alt: 'ไฟล์ test_psu.py ด้านซ้ายบน แหล่งจ่ายไฟตั้งโต๊ะต่อสายไปบอร์ดพร้อมหัววัดด้านขวา และหน้าต่าง terminal ด้านล่าง',
  view: [1040, 610],
  css: `
#scene .x1-code rect.b{fill:#1f2427;stroke:#0d1013}#scene .x1-code rect.h{fill:#323a40}#scene .x1-code text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x1-cl{font:500 12px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x1-cl .k{fill:#8fb8ff}#scene .x1-cl .s{fill:#f4c64e}#scene .x1-cl .c{fill:#9fe3b5}#scene .x1-cl .d{fill:#e5a3ff}
#scene .x1-ln{font:500 11px var(--mono);fill:#6b7781!important}
#scene #x1cur{fill:#3a4a5c;opacity:0}
#scene .x1-mk{font:700 15px var(--mono)}#scene .x1-mk.g{fill:#5fe08f!important}#scene .x1-mk.r{fill:#ff8a8a!important}
#scene .x1-term rect.b{fill:#1f2427;stroke:#0d1013}#scene .x1-term rect.h{fill:#323a40}#scene .x1-term text.t{font:600 12.5px var(--sans);fill:#cfd6dc}
#scene .x1-tl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x1-tl.p{fill:#9fe3b5!important}#scene .x1-tl.g{fill:#8fe0a8!important}#scene .x1-tl.r{fill:#ff9b9b!important}#scene .x1-tl.d{fill:#ffd166!important}
#scene .x1-hl{fill:none;stroke:var(--y);stroke-width:2.8;stroke-dasharray:8 6;opacity:0;transition:opacity .25s}#scene .x1-hl.on{opacity:1}
#scene .nm,#scene .sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x1-view{transition:opacity .35s}
#scene .x1-fold{fill:light-dark(#f3ede2,#2a2618);stroke:var(--ink2);stroke-width:1.4}
#scene .x1-fn{font:500 13.5px var(--mono)}#scene .x1-fn.g{fill:var(--g)}#scene .x1-fn.x{fill:var(--ink2)}#scene .x1-fn.b{fill:var(--blue)}
#scene .x1-ok{font:700 15px var(--mono);fill:var(--g)}#scene .x1-no{font:700 15px var(--mono);fill:var(--r)}
#scene .x1-it{font:600 13px var(--sans);fill:var(--ink)}#scene .x1-it.r{fill:var(--r)}#scene .x1-it.s{font-weight:500;fill:var(--ink2)}
#scene #x1scan{fill:var(--y);opacity:.25}
#scene .x1-lcd{fill:#1d1f22;stroke:#000;stroke-width:.6}
#scene .x1-lcdt{font:700 15px var(--mono);fill:#ff4a3a}
#scene .x1-knob{fill:#f4f4f2;stroke:#8d949b;stroke-width:1}
#scene .x1-outl{fill:#3a3f45;stroke:#111;stroke-width:.6}#scene .x1-outl.on{fill:#2f9d4b}
#scene #x1outled{fill:#3ddc84}
#scene .x1-wr{fill:none;stroke:#d23a3a;stroke-width:3;stroke-linecap:round}#scene .x1-wb{fill:none;stroke:#1a1a1a;stroke-width:3;stroke-linecap:round}
#scene .x1-cd{fill:var(--y);stroke:#7a5200;stroke-width:1}
#scene .x1-tp{fill:#d9b44a;stroke:#7a5a10;stroke-width:1}
#scene .x1-silk{font:700 11px var(--mono);fill:#f4f4f0;paint-order:normal;stroke:none}
#scene .x1-badge rect{fill:var(--soft);stroke:var(--line);stroke-width:1.4}#scene .x1-badge text{font:600 13px var(--mono);fill:var(--ink2)}
#scene .x1-badge.on rect{fill:var(--gsoft);stroke:var(--g)}#scene .x1-badge.on text{fill:var(--g)}
#scene .x1-badge.bad rect{fill:var(--rsoft);stroke:var(--r)}#scene .x1-badge.bad text{fill:var(--r)}
#scene .x1-prbb{stroke:#c0392b;stroke-width:7;stroke-linecap:round}#scene .x1-prbc{fill:none;stroke:#c0392b;stroke-width:2}#scene #x1tip{fill:#d9d9d9;stroke:#555}
#scene .x1-fb rect{fill:var(--pan);stroke:var(--line);stroke-width:1.6;transition:fill .2s}#scene .x1-fb.on rect{fill:var(--ysoft);stroke:var(--y)}
#scene .x1-fb text{font:600 12.5px var(--sans);text-anchor:middle;fill:var(--ink)}#scene .x1-fb text.m{font:500 12px var(--mono);fill:var(--ink2)}
#scene #x1tok{fill:var(--blue)}
#scene .x1-sy{font:700 15px var(--mono)}
.x1-fin{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px 12px;padding:10px 16px}
.x1-fin label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink2)}
.x1-fin input,.x1-fin select{font:500 15px var(--mono);padding:7px 9px;border:1px solid var(--line);background:var(--pan);color:var(--ink);min-width:0}
.x1-pick{margin:0 16px 12px;padding:10px 12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:6px;font-size:14px}
.x1-pick b{color:var(--blue);font-family:var(--mono)}
.x1-f{margin:0 16px 10px;padding:8px 12px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px/1.8 var(--mono);overflow-wrap:anywhere}
.x1-out{margin:0 16px 10px;padding:10px 12px;background:#1f2427;color:#e8ecef;font:500 12.5px/1.55 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 16px;font-size:14px}
.sl input{flex:1;min-width:140px;accent-color:var(--blue)}
`,
  steps: [
    {t: 'pytest หาเทสต์เองจากชื่อ',
      say: ['pytest คือโปรแกรมรันเทสต์ของภาษา Python เราเขียนฟังก์ชันสั้น ๆ ใส่เกณฑ์ผ่านไว้ แล้วให้ pytest รันและสรุปผลให้ ดูไฟล์ test_psu.py ทางซ้าย',
        'เมื่อพิมพ์คำสั่ง pytest ในโฟลเดอร์ มันจะไล่หาไฟล์ที่ชื่อขึ้นต้นด้วย test ขีดล่าง หรือลงท้ายด้วย ขีดล่าง test จุด py รวมถึงในโฟลเดอร์ย่อยด้วย ดูรายชื่อไฟล์ในโฟลเดอร์ tests ทางขวา',
        'ไฟล์ test_psu.py กับ fan_test.py จึงถูกเก็บ แต่ station.py กับ check_psu.py ถูกมองข้าม เพราะชื่อไม่ตรงรูปแบบ',
        'ในไฟล์ที่เก็บได้ pytest เก็บเฉพาะฟังก์ชันที่ชื่อขึ้นต้นด้วย test และเมธอดที่ขึ้นต้นด้วย test ใน class ที่ชื่อขึ้นต้นด้วย Test ดูเครื่องหมายถูกที่ขึ้นข้างบรรทัด def ในโค้ด ฟังก์ชัน psu ไม่ได้เป็นเทสต์ เพราะเป็น fixture',
        'class ที่ขึ้นต้นด้วย Test ต้องไม่มีเมธอด __init__ ไม่อย่างนั้น pytest จะไม่เก็บ class นั้น',
        'ถ้าตั้งชื่อผิดทั้งหมด pytest จะไม่รันอะไรเลย และจบด้วย exit code ห้า ดูใน terminal ซึ่งอันตรายเพราะไม่มีบรรทัด FAIL ให้เห็น',
        'สรุปคือเราไม่ต้องเขียนตัวสั่งรันเอง แค่ตั้งชื่อไฟล์และชื่อฟังก์ชันให้ถูกก็พอ'],
      p: 'รัน `pytest` ในโฟลเดอร์ มันจะไล่หาไฟล์ **`test_*.py` หรือ `*_test.py`** รวมโฟลเดอร์ย่อย ในไฟล์เก็บเฉพาะฟังก์ชันที่ขึ้นต้นด้วย `test` และเมธอด `test...` ใน class ที่ขึ้นต้นด้วย `Test` (ห้ามมี `__init__`) ชื่อผิดหมดได้ exit code **5** โดยไม่มีอะไรรัน',
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายตั้งโต๊ะแบบนี้คือของจริงที่ fixture ในไฟล์ test_psu.py สั่งเปิดไฟก่อนเทสต์และปิดหลังเทสต์'}],
      kv: [['ไฟล์', '`test_*.py` หรือ `*_test.py`'], ['ฟังก์ชัน', 'ขึ้นต้นด้วย `test`'], ['class', 'ขึ้นต้นด้วย `Test` ห้ามมี `__init__`'], ['exit code 5', 'ไม่เจอเทสต์เลย']],
      mis: ['ตั้งชื่อไฟล์ `check_psu.py` หรือฟังก์ชัน `psu_test()` pytest มองข้าม ได้ code `5` แต่ **ไม่มีอะไรรันจริง**'],
      q: {q: 'ไฟล์ไหนที่ pytest จะเก็บไปรันเอง', o: ['check_psu.py', 'fan_test.py', 'station.py'], a: 1, w: 'pytest เก็บไฟล์ test_*.py หรือ *_test.py ชื่อ fan_test.py ลงท้ายด้วย _test.py จึงถูกเก็บ'}},
    {t: 'assert คือเกณฑ์ผ่าน',
      say: ['เกณฑ์ผ่านใน pytest เขียนด้วยคำสั่ง assert ธรรมดาของ Python ถ้าเงื่อนไขเป็นจริง เทสต์ก็ผ่าน ดูบรรทัดที่ไฮไลต์ในโค้ด',
        'เทสต์แรกอ่านแรงดันราง P3V3 แล้วเช็กว่าอยู่ระหว่าง 3.135 ถึง 3.465 โวลต์ ซึ่งคือ 3.3 โวลต์บวกลบห้าเปอร์เซ็นต์ ดูหัววัดที่จิ้มราง P3V3 และค่า 3.31 โวลต์ที่เป็นค่าตัวอย่าง',
        'ถ้า assert ไม่ผ่าน pytest จะแสดงค่าจริงให้เลยโดยเราไม่ต้อง print เอง เช่นเทสต์ตัวสุดท้ายเขียนเกณฑ์ว่าต้องน้อยกว่า 12.0 แต่อ่านได้ 12.04 ดูบรรทัด E ใน terminal',
        'ค่าทศนิยมไม่ควรเทียบด้วยเครื่องหมายเท่ากับตรง ๆ ให้ใช้ pytest.approx แทน เทสต์ที่สองตั้ง abs เท่ากับ 0.1 จึงยอมให้ 12.04 ผ่าน',
        'ค่าเริ่มต้นของ approx ยอมคลาดหนึ่งในล้านส่วน หรือ 1e-12 แล้วแต่ค่าไหนกว้างกว่า และตัวอย่างที่คนพลาดบ่อยคือ 0.1 บวก 0.2 เท่ากับ 0.3 ซึ่ง Python ตอบว่าเป็นเท็จ',
        'ถ้าอยากเช็กว่าโค้ดต้องแจ้ง error ให้ใช้ pytest.raises เทสต์ที่สามขออ่านราง P5V ที่ไม่มีอยู่จริง ต้องได้ ValueError เทสต์จึงผ่าน',
        'จำไว้ว่า assert คือเกณฑ์ผ่าน ตัวเลขในเกณฑ์ต้องมาจากสเปก ไม่ใช่ตัวเลขที่ทำให้เทสต์ผ่าน'],
      p: 'ใช้ **`assert`** ธรรมดา เงื่อนไขเป็นจริงคือผ่าน FAIL แล้ว pytest แสดงค่าจริงให้ ค่าทศนิยมใช้ **`pytest.approx`** ค่าเริ่มต้นยอมคลาด `rel=1e-6` หรือ `abs=1e-12` แล้วแต่ค่าไหนกว้างกว่า ตั้งเองได้ ส่วนโค้ดที่ **ต้อง** แจ้ง error ใช้ `pytest.raises`',
      photos: [{f: 'test_pad.jpg', t: 'จุดทดสอบบนบอร์ดแบบนี้คือที่ที่ฟังก์ชันอ่านค่าของสถานีวัดแรงดันราง ก่อนส่งค่าให้ assert ตัดสิน'}],
      kv: [['assert 3.135 <= v <= 3.465', '3.3 V ±5%'], ['approx(12.0, abs=0.1)', '12.04 ผ่าน'], ['ค่าเริ่มต้น approx', 'rel=1e-6 หรือ abs=1e-12'], ['pytest.raises', 'ต้องแจ้ง error จึงผ่าน']],
      mis: ['เทียบทศนิยมด้วย `==` ตรง ๆ `0.1 + 0.2 == 0.3` เป็น **เท็จ** ใช้ `pytest.approx`'],
      q: {q: 'assert read_voltage("P12V") == pytest.approx(12.0, abs=0.1) อ่านได้ 12.04 ผลคืออะไร', o: ['ผ่าน เพราะคลาด 0.04 ไม่เกิน 0.1', 'ไม่ผ่าน เพราะไม่เท่ากับ 12.0 พอดี', 'error เพราะใช้ approx กับแรงดันไม่ได้'], a: 0, w: 'approx ยอมให้คลาดได้ตาม abs คือ 0.1 ส่วนต่าง 0.04 จึงผ่าน'}},
    {t: 'fixture เตรียมของให้เทสต์',
      say: ['fixture คือฟังก์ชันที่เตรียมของให้เทสต์ เช่นเปิดแหล่งจ่ายไฟก่อนวัด แล้วปิดเมื่อวัดเสร็จ เราเขียนโดยใส่ @pytest.fixture ไว้บนฟังก์ชัน',
        'เทสต์ที่อยากใช้ fixture แค่ใส่ชื่อ fixture เป็นพารามิเตอร์ pytest จะส่งค่าให้เอง เราไม่ต้องเรียกฟังก์ชันนั้นเอง ดูบรรทัด test_with_psu ที่ใส่คำว่า psu ไว้ในวงเล็บ',
        'โค้ดก่อนคำว่า yield คือการเตรียม ดูแหล่งจ่ายทางขวาที่ไฟ output ติด และจุดไฟวิ่งไปตามสายสู่บอร์ด',
        'คำว่า yield ส่งค่า psu-1 ให้เทสต์ แล้ว pytest ก็รันตัวเทสต์ ดูตัวชี้สีน้ำเงินที่เลื่อนไปทีละกล่องด้านบน',
        'เมื่อเทสต์จบ โค้ดหลัง yield จะรันเพื่อเก็บกวาด แหล่งจ่ายจึงปิด และส่วนนี้รันเสมอแม้เทสต์จะ fail',
        'fixture มี scope บอกว่าอยู่นานแค่ไหน ค่าเริ่มต้นคือ function ซึ่งเตรียมใหม่ทุกเทสต์ module เตรียมครั้งเดียวต่อไฟล์ และ session เตรียมครั้งเดียวทั้งรอบ ของที่เปิดช้าเช่นคอนโซลใช้ session แต่ค่าที่เทสต์แก้ได้ควรใช้ function',
        'ข้อผิดพลาดที่พบบ่อยคือเขียนบรรทัดปิดไฟไว้ท้ายเทสต์ ถ้า assert ก่อนหน้า fail บรรทัดปิดไฟจะไม่ถูกรัน และไฟจะเปิดค้าง จึงต้องย้ายไปไว้หลัง yield ใน fixture'],
      p: 'เขียน **`@pytest.fixture`** แล้วใส่ชื่อ fixture เป็นพารามิเตอร์ของเทสต์ pytest ส่งค่าให้เอง โค้ด **ก่อน `yield` คือเตรียม** และ **หลัง `yield` คือเก็บกวาด** ซึ่งรันแม้เทสต์ fail ส่วน scope บอกว่าเตรียมใหม่ทุกเทสต์ ต่อไฟล์ หรือครั้งเดียวทั้งรอบ',
      photos: [{f: 'bench_psu.jpg', t: 'ไฟ C.V. สีเขียวบนแหล่งจ่ายและตัวเลขแรงดันบนจอ คือสิ่งที่ควรเห็นหลัง fixture สั่ง OUTP ON'}],
      kv: [['ก่อน yield', 'เตรียม เช่น OUTP ON'], ['หลัง yield', 'เก็บกวาด รันเสมอ'], ['function', 'ใหม่ทุกเทสต์ (ค่าเริ่มต้น)'], ['module / session', 'ครั้งเดียวต่อไฟล์ / ครั้งเดียวทั้งรอบ']],
      mis: ['ปิดไฟไว้ในเทสต์ ถ้า assert ก่อนหน้า fail บรรทัดปิดไฟไม่ถูกรัน ให้ใส่ **หลัง `yield`** ใน fixture'],
      q: {q: 'เทสต์ที่ใช้ fixture psu แบบ yield เกิด FAIL โค้ด print("OUTP OFF") หลัง yield จะเป็นอย่างไร', o: ['ไม่ถูกรัน', 'ยังถูกรัน ไฟจึงถูกปิด', 'รันเฉพาะเมื่อใส่ -s'], a: 1, w: 'โค้ดหลัง yield คือส่วนเก็บกวาดซึ่งรันเสมอแม้เทสต์จะ fail'}},
    {t: 'อ่านผลและ exit code',
      say: ['เมื่อสั่ง pytest ขีด v จะเห็นผลทีละเทสต์ ดูใน terminal ซึ่งเป็นผลจริงของไฟล์นี้จากการรันด้วย pytest 9.2 สี่ตัวแรกขึ้นว่า PASSED',
        'ตัวที่ห้าตั้งใจเขียนให้ fail จึงขึ้นว่า FAILED มีบรรทัด E บอกว่า assert 12.04 น้อยกว่า 12.0 ไม่จริง และบรรทัดสรุปบอกว่า fail หนึ่ง ผ่านสี่',
        'ถ้ารันแบบ ขีด q หน้าจอจะสั้นลงเหลือจุดและตัวอักษร ดูแถวสัญลักษณ์ด้านบนขวา จุดคือผ่าน F คือ assert ไม่ผ่าน E คือพังตอนเตรียม fixture s คือข้าม และ x คือรู้อยู่แล้วว่าพัง',
        'E ไม่ใช่ F เพราะ E มักเป็นปัญหาของสถานี ไม่ใช่ของบอร์ด ถ้าเห็น E อย่ารีบบอกว่าบอร์ดเสีย ให้เช็กสาย เครื่องวัด และ fixture ก่อน',
        'ตัวเลือกที่ใช้บ่อยมี ขีด x หยุดทันทีที่ fail ตัวแรก ขีด k รันเฉพาะชื่อที่มีคำนั้น และขีด s ให้ print ขึ้นจอ แต่ระวังว่า ขีด k psu จะจับทุกเทสต์ในไฟล์ test_psu.py เพราะคำค้นเทียบกับชื่อไฟล์ด้วย',
        'สคริปต์ของสถานีอ่าน exit code ของ pytest ศูนย์แปลว่าเก็บเทสต์ได้และผ่านหมด หนึ่งแปลว่ามีเทสต์ไม่ผ่าน และห้าแปลว่าไม่เจอเทสต์เลย ดูคำสั่ง echo ใน terminal',
        'จำไว้ว่าก่อนเชื่อว่าผ่าน ให้ดูว่า exit code เป็นศูนย์ ไม่ใช่แค่ดูว่าไม่มีคำว่า FAILED'],
      p: '`pytest -v` บอกผลทีละเทสต์ `-q` เหลือสัญลักษณ์ **. F E s x** โดย **E ไม่ใช่ F** มักเป็นปัญหาสถานี ตัวเลือก `-x` `-k` `-s` และ **exit code**: 0 ผ่านหมด 1 มี fail 2 ผู้ใช้หยุด 3 error ภายใน 4 คำสั่งผิดหรือ conftest.py import ไม่ได้ 5 ไม่เจอเทสต์',
      photos: [{f: 'bench_psu.jpg', t: 'ถ้าผลขึ้น E ตอนเตรียม fixture ให้เช็กแหล่งจ่ายและสายแบบนี้ก่อนจะสรุปว่าบอร์ดเสีย'}],
      kv: [['0', 'เก็บเทสต์ได้และผ่านหมด'], ['1', 'มีเทสต์ไม่ผ่าน'], ['4', 'พิมพ์คำสั่งผิด หรือ conftest.py import ไม่ได้'], ['5', 'ไม่เจอเทสต์เลย']],
      mis: ['`-k psu` จับทุกเทสต์ในไฟล์ `test_psu.py` เพราะคำค้น **เทียบกับชื่อไฟล์ด้วย**', 'เห็น `E` อย่ารีบบอกว่าบอร์ดเสีย เช็กสาย เครื่องวัด และ fixture ก่อน'],
      q: {q: 'pytest จบด้วย exit code 5 แปลว่าอะไร', o: ['ผ่านหมด', 'มีเทสต์ไม่ผ่าน 5 ตัว', 'ไม่เจอเทสต์เลย'], a: 2, w: 'exit code 5 คือไม่เจอเทสต์ให้รัน มักมาจากตั้งชื่อไฟล์หรือฟังก์ชันผิด'}}
  ],
  draw(api) {
    const E = api.esc;
    let s = '';
    // code panel
    s += `<g class="x1-code"><rect class="b" x="${CM.x}" y="${CM.y}" width="${CM.w}" height="${CODE.length * CM.lh + 32}" rx="6"/><rect class="h" x="${CM.x}" y="${CM.y}" width="${CM.w}" height="22" rx="6"/><text class="t" x="${CM.x + 12}" y="${CM.y + 16}">test_psu.py (โค้ดจากหน้า 1)</text>`;
    s += `<rect id="x1cur" x="${CM.x + 4}" width="${CM.w - 8}" height="${CM.lh}" rx="3"/>`;
    CODE.forEach((l, i) => { const y = CM.y + 30 + i * CM.lh; s += `<text class="x1-ln" x="${CM.x + 26}" y="${y}" text-anchor="end">${i + 1}</text><text class="x1-cl" x="${CM.x + 34}" y="${y}">${hlCode(l, E)}</text>`; });
    Object.keys(DEFS).forEach(l => { s += `<text class="x1-mk" id="x1m${l}" x="${CM.x + CM.w - 14}" y="${CM.y + 30 + l * CM.lh}" text-anchor="end"></text>`; });
    s += `</g>`;
    const ch = CODE.length * CM.lh + 32;
    s += `<polygon class="x1-hl" id="x1h-code" points="${CM.x - 4},${CM.y - 4} ${CM.x + CM.w + 4},${CM.y - 4} ${CM.x + CM.w + 4},${CM.y + ch + 4} ${CM.x - 4},${CM.y + ch + 4}"/>`;
    s += `<polygon class="x1-hl" id="x1h-fn" points="${CM.x + CM.w - 30},${CM.y + 24} ${CM.x + CM.w},${CM.y + 24} ${CM.x + CM.w},${CM.y + ch - 4} ${CM.x + CM.w - 30},${CM.y + ch - 4}"/>`;
    // tree view (step 0)
    let t = `<g id="x1vtree" class="x1-view">`;
    t += `<rect class="x1-fold" x="556" y="60" width="210" height="190" rx="8"/><text class="x1-it" x="572" y="84">tests/</text><rect id="x1scan" x="560" y="94" width="202" height="24" rx="3"/>`;
    [['test_psu.py', 1], ['fan_test.py', 1], ['station.py', 0], ['check_psu.py', 0]].forEach(([f, ok], i) => { t += `<text class="x1-fn ${ok ? 'g' : 'x'}" x="572" y="${112 + i * 32}">${f}</text>`; });
    t += `<g id="x1fm" style="opacity:0;transition:opacity .4s">${[1, 1, 0, 0].map((ok, i) => `<text class="${ok ? 'x1-ok' : 'x1-no'}" x="752" y="${112 + i * 32}" text-anchor="end">${ok ? '✓' : '✗'}</text>`).join('')}</g>`;
    t += `<text class="x1-it s" x="572" y="240">เก็บ test_*.py หรือ *_test.py</text>`;
    t += `<line x1="772" y1="150" x2="800" y2="150" style="stroke:var(--ink2);stroke-width:2"/><path d="M794,145 L802,150 L794,155" style="fill:none;stroke:var(--ink2);stroke-width:2"/>`;
    t += `<rect x="806" y="60" width="220" height="190" rx="8" style="fill:var(--bsoft);stroke:var(--blue);stroke-width:1.4"/><text class="x1-it" x="820" y="84">ข้างในไฟล์</text>`;
    t += `<g id="x1gm" style="opacity:.35;transition:opacity .4s">${[['def test_p3v3():', 1, 0], ['def helper():', 0, 0], ['class TestFan:', 1, 0], ['def test_rpm(self):', 1, 1]].map(([f, ok, ind], i) => `<text class="x1-fn ${ok ? 'b' : 'x'}" x="${820 + ind * 18}" y="${114 + i * 30}">${f}</text><text class="${ok ? 'x1-ok' : 'x1-no'}" x="1014" y="${114 + i * 30}" text-anchor="end">${ok ? '✓' : '✗'}</text>`).join('')}</g>`;
    t += `<text class="x1-it r" x="820" y="236">class ห้ามมี __init__</text>`;
    t += `<polygon class="x1-hl" id="x1h-tree" points="550,54 1032,54 1032,256 550,256"/><polygon class="x1-hl" id="x1h-init" points="812,186 1022,186 1022,246 812,246"/>`;
    t += `<text class="x1-it s" x="556" y="290">pytest ไล่หาเองทั้งโฟลเดอร์ รวมโฟลเดอร์ย่อย</text></g>`;
    s += t;
    // bench view: PSU and board
    I = api.iso(22, 800, 155);
    const {fy, cbox, P, text, top} = I;
    let b = `<g id="x1vbench" class="x1-view" style="opacity:0">`;
    b += cbox(0, 0, 0, 5, 3, 3.2, '#d9dcdf');
    b += fy(3, .3, 3.0, 1.9, 2.9, 'x1-lcd');
    { const [x, y] = P(1.65, 3, 2.4); b += `<text class="x1-lcdt" id="x1lcdv" x="${f1(x)}" y="${f1(y + 4)}" text-anchor="middle"></text>`; }
    [[3.75, 2.6], [4.45, 2.6], [3.75, 1.7], [4.45, 1.7]].forEach(([x, z]) => { const [a, c] = P(x, 3, z); b += `<ellipse class="x1-knob" cx="${f1(a)}" cy="${f1(c)}" rx="6.5" ry="7.5"/>`; });
    b += fy(3, 2.2, 3.0, .45, 1.05, 'x1-outl" id="x1out');
    { const [x, y] = P(2.6, 3, 1.3); b += `<circle id="x1outled" cx="${f1(x)}" cy="${f1(y)}" r="3"/>`; }
    const [rx, ry] = P(.6, 3, .75), [bx, by] = P(1.4, 3, .75);
    b += `<circle cx="${f1(rx)}" cy="${f1(ry)}" r="6" style="fill:#d22f2a;stroke:#7a1010"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="6" style="fill:#1a1a1a;stroke:#000"/>`;
    b += text(1.2, 3, 3.2, 'แหล่งจ่ายไฟ', 'sb', -30);
    // board
    b += cbox(6, .4, 0, 5, 3.6, .28, '#1f6b3a');
    b += I.ic(7.0, 1.2, 1.5, 1.5, 'ASIC', {z: .28, pins: 6, quad: true});
    b += I.smdR(9.0, 3.4, .28, '102', {along: 'x'}) + I.mlcc(7.6, 3.3, .28, {});
    b += cbox(6.2, 3.3, .28, .8, .5, .5, '#e8e4dc');
    Object.entries({P3V3: TP.P3V3, P12V: TP.P12V}).forEach(([n, [x, y]]) => { const [a, c] = P(x, y, .3); b += `<ellipse class="x1-tp" cx="${f1(a)}" cy="${f1(c)}" rx="6" ry="3.6"/>`; const [la, lc] = P(x + .25, y + .55, .3); b += `<text class="x1-silk" x="${f1(la)}" y="${f1(lc + 4)}">${n}</text>`; });
    const [ca, cc] = P(6.4, 3.8, .6), [cb, cd] = P(6.75, 3.8, .6);
    b += `<path id="x1wr" class="x1-wr" d="M${f1(rx)},${f1(ry)} C${f1(rx - 10)},${f1(ry + 70)} ${f1(ca - 40)},${f1(cc + 60)} ${f1(ca)},${f1(cc)}"/>`;
    b += `<path id="x1wb" class="x1-wb" d="M${f1(bx)},${f1(by)} C${f1(bx - 4)},${f1(by + 56)} ${f1(cb - 30)},${f1(cd + 50)} ${f1(cb)},${f1(cd)}"/>`;
    for (let i = 0; i < 8; i++) b += `<circle class="x1-cd" r="3.4" style="opacity:0"/>`;
    b += `<text class="sb" x="936" y="236" text-anchor="middle">บอร์ดที่ทดสอบ</text>`;
    // probe
    b += `<g id="x1prb"><path class="x1-prbc" d="M14,-46 C40,-70 70,-60 90,-90"/><line class="x1-prbb" x1="4" y1="-12" x2="14" y2="-46"/><circle id="x1tip" cx="0" cy="0" r="3"/></g>`;
    // badges
    b += `<g class="x1-badge" id="x1ps" transform="translate(556,236)"><rect width="104" height="28" rx="5"/><text x="52" y="19" text-anchor="middle">OUTP OFF</text></g>`;
    b += `<g class="x1-badge" id="x1rd" transform="translate(600,330)"><rect width="420" height="28" rx="5"/><text x="12" y="19"></text></g>`;
    b += `<polygon class="x1-hl" id="x1h-psu" points="550,230 666,230 666,270 550,270"/><polygon class="x1-hl" id="x1h-rd" points="594,324 1026,324 1026,364 594,364"/>`;
    // flow strip (step 2)
    b += `<g id="x1flow" style="opacity:0;transition:opacity .35s">${[['ก่อน yield', 'OUTP ON'], ['yield', 'ส่งค่าให้เทสต์'], ['เทสต์รัน', 'assert ...'], ['หลัง yield', 'OUTP OFF']].map(([a, m], i) => `<g class="x1-fb"><rect x="${562 + i * 116}" y="10" width="106" height="48" rx="10"/><text x="${615 + i * 116}" y="30">${a}</text><text class="m" x="${615 + i * 116}" y="49">${m}</text></g>`).join('')}<circle id="x1tok" cy="62" r="5" cx="568"/></g>`;
    b += `<polygon class="x1-hl" id="x1h-flow" points="556,4 1030,4 1030,70 556,70"/>`;
    // -q symbols (step 3)
    b += `<g id="x1sym" style="opacity:0;transition:opacity .35s"><rect x="556" y="8" width="470" height="54" rx="6" style="fill:#1f2427"/>${[['.', 'ผ่าน', '#8fe0a8'], ['F', 'ไม่ผ่าน', '#ff9b9b'], ['E', 'พังตอนเตรียม', '#ffd166'], ['s', 'ข้าม', '#b8c0c8'], ['x', 'รู้ว่าพัง', '#e5a3ff']].map(([c, t, col], i) => `<g class="x1-sy"><text x="${[562, 640, 738, 874, 950][i]}" y="42" style="fill:${col};font:700 20px var(--mono)">${c}</text><text x="${[562, 640, 738, 874, 950][i] + 16}" y="40" style="fill:#cfd6dc;font:500 12px var(--sans)">${t}</text></g>`).join('')}</g>`;
    b += `<polygon class="x1-hl" id="x1h-sym" points="550,2 1032,2 1032,68 550,68"/><polygon class="x1-hl" id="x1h-symE" points="732,10 866,10 866,60 732,60"/>`;
    b += `</g>`;
    s += b;
    // terminal
    s += `<g class="x1-term"><rect class="b" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><rect class="h" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="22" rx="6"/><text class="t" x="${TM.x + 12}" y="${TM.y + 16}">tdev@station-03: ~/tests (ตัวอย่าง)</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x1-tl" id="x1t${i}" x="${TM.x + 12}" y="${TM.y + 40 + i * TM.lh}"></text>`;
    s += `</g><polygon class="x1-hl" id="x1h-term" points="${TM.x - 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y - 4} ${TM.x + TM.w + 4},${TM.y + TM.n * TM.lh + 36} ${TM.x - 4},${TM.y + TM.n * TM.lh + 36}"/>`;
    return s;
  },
  before(api, k) {
    reset(api);
    if (k === 0) { setView(api, 'tree'); api.q('#x1fm').style.opacity = 0; api.q('#x1gm').style.opacity = .35; }
    if (k === 2) setView(api, 'flow');
    if (k === 3) setView(api, 'sym');
    api.cardB(['ไฟล์และชื่อที่ pytest เห็น', 'ผลของแต่ละเกณฑ์', 'ลำดับของ fixture', 'อ่านผล'][k], 'ตัวอย่าง', api.logTable([['ชื่อ', 'ชื่อ', 'ผล'], ['ราง', 'เกณฑ์', 'ผล'], ['ช่วง', 'โค้ด', 'ผล'], ['ส่วน', 'ค่า', 'ความหมาย']][k], 'กด PLAY แล้วดูทีละขั้น'));
    frame(api, 0);
  },
  step(api, k) {
    if (k === 0) { nm = {file: 'test_psu.py', fn: 'test_p3v3', cls: '', init: false}; cardNames(api); }
    if (k === 1) { ap = {exp: 12, act: 12.04, mode: 'abs', abs: .1}; cardApprox(api); }
    if (k === 2) { sc = {scope: 'function', where: 'yield', fail: true}; cardScope(api); }
    if (k === 3) { op = {v: true, x: false, k: ''}; cardRun(api); }
  },
  async play(api, k) { await motion(api); hl(api); api.chip(null); },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { fire(motion(api)); setView(api, 'bench'); hl(api, 'code'); chipR(api, 'แก้เกณฑ์และชื่อไฟล์ในการ์ด'); }
      if (i === 1) { hl(api, 'term'); probeTo(api, 'P3V3'); chipR(api, 'กด รัน pytest แล้วดูผลใน terminal'); }
      if (i === 2) { hl(api, 'psu'); setPsu(api, true); fire(api.sleep(2500).then(() => setPsu(api, false))); chipR(api, 'ปิดไฟในเทสต์แทน yield: ดูว่าไฟค้างไหม', 'may'); }
      if (i === 3) { hl(api, 'term'); probeTo(api, 'home'); chipR(api, 'ดู exit code ท้ายสุดเสมอ', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) { try { f(api); } catch (e) { console.error(e); } }
  },
  lab: {
    name: 'เขียนเกณฑ์แล้วรัน', run: 'รัน pytest',
    photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายแบบนี้ควรกลับไปที่ไฟ output ดับหลังรันจบ ถ้ายังเปิดค้าง แปลว่าโค้ดปิดไฟไม่ได้อยู่หลัง yield'}],
    say: ['ในห้องทดลองนี้ ไฟล์ test_psu.py ต่อกับสถานีจำลอง ค่าที่อ่านได้คือ P3V3 3.31 โวลต์ซึ่งเป็นค่าตัวอย่าง และ P12V 12.04 โวลต์ตามหน้า 1',
      'ลองแก้เกณฑ์ของ P3V3 หรือค่า abs ของ P12V แล้วกดรัน pytest ดูว่าบรรทัดไหนผ่านหรือไม่ผ่าน และ exit code เป็นเท่าไร',
      'ลองเปลี่ยนชื่อไฟล์เป็น check_psu.py หรือเลือกปิดไฟในเทสต์แทน yield แล้วดูว่าเกิดอะไรกับผลและแหล่งจ่าย',
      'ทุกครั้งให้ดูบรรทัดสุดท้ายของ terminal ว่า exit code เป็นศูนย์หรือไม่ ก่อนจะสรุปว่าผ่าน'],
    enter: labEnter,
    go: labGo,
    side: labSide
  }
});
}
