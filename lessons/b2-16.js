/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 16 เขียน bash script
   Facts: TestBench/handbook/summary2/p16_bash.py (top of script, chmod +x, ./, $?, quoting, exit codes, collect.sh,
   set -euo pipefail and the -e exceptions, [[ ]], for over "$src"/*.csv, bash -x, the four common mistakes).
   Real computation: a small bash model runs the page's collect.sh against the files in the scene. It expands the glob,
   splits words when "$f" has no quotes, copies files, counts ',FAIL' lines like grep -c, applies set -e / pipefail /
   || true, and prints the bash -x trace, stdout, stderr and the exit code. Traces and outputs were checked by running
   the same script with bash. Quote expansion and the pipeline exit code are computed from what the learner types. */
{
const NS = 'x216';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); }); };
const talking = () => !!document.querySelector('#teach li.now');

/* ---------- the page's script ---------- */
const CODE = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'src="${1:?usage: collect.sh <folder>}"  # โฟลเดอร์ datalog',
  'dest="$HOME/collect/$(date +%F)"  # เช่น .../collect/2026-11-28',
  'mkdir -p "$dest"  # -p มีอยู่แล้วก็ไม่ error',
  '',
  'count=0',
  'for f in "$src"/*.csv; do  # วนทีละไฟล์',
  '  [[ -e "$f" ]] || continue  # ไม่มีไฟล์ตรงชื่อ ข้าม',
  '  cp -- "$f" "$dest/"',
  '  count=$((count + 1))',
  'done',
  '',
  'if [[ $count -eq 0 ]]; then',
  '  echo "no CSV in $src" >&2  # ข้อความ error ส่งไป stderr',
  '  exit 1  # บอกคนเรียกว่าไม่สำเร็จ',
  'fi',
  '',
  "fails=$(cat \"$dest\"/*.csv | grep -c ',FAIL' || true)  # ไม่เจอก็ได้ 0",
  'echo "copied $count files, FAIL rows: $fails"'];
const DEST = '/home/td/collect/2026-11-28';   // the page's sample path

/* ---------- a small model of bash running collect.sh ---------- */
// files: [{name, fail}] in the source folder; o: {arg, chmod, quote, orTrue, trace, bare}
const sq = s => /[\s'"*$]/.test(s) ? `'${s}'` : s;   // how bash -x quotes a word
function runCollect(o, files) {
  const ev = [], T = (s, hi) => { if (o.trace) ev.push({t: 'tr', s, hi}); };
  const out = (s, hi) => ev.push({t: 'out', s, hi}), err = (s, hi) => ev.push({t: 'err', s, hi});
  const end = rc => ({ev, rc});
  const cmd = `${o.trace ? 'bash -x ' : ''}${o.bare ? '' : './'}collect.sh${o.arg ? ' ' + o.arg : ''}`;
  ev.push({t: 'cmd', s: cmd});
  if (o.bare && !o.trace) { err('bash: collect.sh: command not found'); return end(127); }
  if (!o.chmod && !o.trace) { err('bash: ./collect.sh: Permission denied'); return end(126); }
  T('+ set -euo pipefail', 1);
  if (!o.arg) { err('./collect.sh: line 4: 1: usage: collect.sh <folder>', 3); return end(1); }
  const src = o.arg, list = src === 'logs' ? files.slice().sort((a, b) => a.name < b.name ? -1 : 1) : [];
  T(`+ src=${src}`, 3); T('++ date +%F', 4); T(`+ dest=${DEST}`, 4); T(`+ mkdir -p ${DEST}`, 5); T('+ count=0', 7);
  let count = 0; const copied = [];
  ev.push({t: 'loop', files: list.map(f => f.name)});
  if (!list.length) { T(`+ [[ -e ${src}/*.csv ]]`, 9); T('+ continue', 9); }
  for (const f of list) {
    const p = `${src}/${f.name}`;
    ev.push({t: 'round', name: f.name, hi: 8});
    T(`+ [[ -e ${p} ]]`, 9);
    if (o.quote) { T(`+ cp -- ${sq(p)} ${DEST}/`, 10); ev.push({t: 'cp', name: f.name, hi: 10}); copied.push(f); }
    else {
      const words = p.split(/\s+/);
      T(`+ cp -- ${words.join(' ')} ${DEST}/`, 10);
      if (words.length > 1) { words.forEach(w => err(`cp: cannot stat '${w}': No such file or directory`, 10)); ev.push({t: 'stop', why: 'cp'}); return end(1); }
      ev.push({t: 'cp', name: f.name, hi: 10}); copied.push(f);
    }
    count++; T(`+ count=${count}`, 11);
  }
  T(`+ [[ ${count} -eq 0 ]]`, 14);
  if (!count) { T(`+ echo 'no CSV in ${src}'`, 15); err(`no CSV in ${src}`, 15); T('+ exit 1', 16); return end(1); }
  const fails = copied.filter(f => f.fail).length;   // one ',FAIL' row per file that has one (sample data)
  T(`++ cat ${copied.map(f => sq(`${DEST}/${f.name}`)).join(' ')}`, 19); T('++ grep -c ,FAIL', 19);
  if (!fails && !o.orTrue) { T('+ fails=0', 19); ev.push({t: 'stop', why: 'grep'}); return end(1); }
  if (!fails) T('++ true', 19);
  T(`+ fails=${fails}`, 19);
  T(`+ echo 'copied ${count} files, FAIL rows: ${fails}'`, 20);
  out(`copied ${count} files, FAIL rows: ${fails}`, 20);
  return end(0);
}
const RCMEAN = rc => rc === 0 ? 'สำเร็จ' : rc === 126 ? 'เจอไฟล์ แต่ไม่มีสิทธิ์รัน' : rc === 127 ? 'หาคำสั่งไม่เจอ' : rc > 128 ? 'ถูกสัญญาณหยุด' : 'พลาด';
const RCROW = rc => rc === 0 ? 0 : rc <= 125 ? 1 : rc === 126 ? 2 : rc === 127 ? 3 : 4;

/* quote expansion for card 1 */
function expandWord(s, vars, setU) {
  // returns {out, err}; handles '...' (no expansion) and "..." / bare ($VAR, ${VAR})
  let outS = '', i = 0, error = null;
  const sub = t => t.replace(/\$\{(\w+)\}|\$(\w+)/g, (m, a, b) => { const n = a || b; if (n in vars) return vars[n]; if (setU && !error) error = `bash: ${n}: unbound variable`; return ''; });
  while (i < s.length) {
    if (s[i] === "'") { const j = s.indexOf("'", i + 1); outS += s.slice(i + 1, j < 0 ? s.length : j); i = j < 0 ? s.length : j + 1; }
    else if (s[i] === '"') { const j = s.indexOf('"', i + 1); outS += sub(s.slice(i + 1, j < 0 ? s.length : j)); i = j < 0 ? s.length : j + 1; }
    else { let j = i; while (j < s.length && s[j] !== "'" && s[j] !== '"') j++; outS += sub(s.slice(i, j)); i = j; }
  }
  return {out: outS, err: error};
}

/* pipeline cat a.log | grep FAIL | wc -l (card 2) */
function pipeRun(p) {
  const r = [p.exists ? 0 : 1, p.exists && p.nfail > 0 ? 0 : 1, 0];
  const last = r[2], pf = r.slice().reverse().find(x => x !== 0) ?? 0;
  return {r, wc: p.exists ? p.nfail : 0, noPF: last, PF: pf};
}

/* ---------- panes ---------- */
const PN = {};
function hlLine(s) {
  let o = '', i = 0, buf = '';
  const flush = () => { if (buf) { o += esc(buf); buf = ''; } };
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') { let j = i + 1; while (j < s.length && s[j] !== c) j++; flush(); o += `<tspan class="${NS}-s">${esc(s.slice(i, j + 1))}</tspan>`; i = j + 1; continue; }
    if (c === '#' && i > 0 && /\s/.test(s[i - 1])) { flush(); o += `<tspan class="${NS}-c">${esc(s.slice(i))}</tspan>`; break; }
    buf += c; i++;
  }
  flush(); return o;
}
function lineHTML(L) {
  if (!L) return '';
  if (L.k === 'code') return `<tspan class="${NS}-ln">${String(L.n).padStart(2)}  </tspan>` + (L.n === 1 ? `<tspan class="${NS}-y">${esc(L.t)}</tspan>` : hlLine(L.t));
  if (L.k === 'cmd') return `<tspan class="${NS}-pr">$ </tspan><tspan class="${NS}-o">${esc(L.t)}</tspan>`;
  return `<tspan class="${NS}-${L.k || 'o'}">${esc(L.t)}</tspan>`;
}
function paneSVG(key, x, y, w, h, title, lh = 18, fs = 13) {
  const n = Math.floor((h - 34) / lh); PN[key] = {x, y, w, h, lh, n, lines: [], off: 0, hi: -1, tok: 0, cw: fs * .6};
  let s = `<g class="${NS}-pane"><rect class="${NS}-pb" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><line class="${NS}-pl" x1="${x}" y1="${y + 25}" x2="${x + w}" y2="${y + 25}"/>`;
  s += ['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${x + 14 + i * 13}" cy="${y + 12.5}" r="4.2" style="fill:${c}"/>`).join('');
  s += `<text class="${NS}-pt" id="${NS}-${key}-t" x="${x + 58}" y="${y + 17}">${esc(title)}</text>`;
  s += `<rect class="${NS}-hi" id="${NS}-${key}-hi" x="${x + 4}" y="${y + 30}" width="${w - 8}" height="${lh}" rx="3" style="opacity:0"/>`;
  for (let i = 0; i < n; i++) s += `<text class="${NS}-tl" style="font-size:${fs}px" id="${NS}-${key}-${i}" x="${x + 12}" y="${y + 30 + lh * i + lh * .72}"></text>`;
  return s + '</g>';
}
function wrapL(p, lines) {
  const max = Math.floor((p.w - 22) / p.cw), out = [];
  lines.forEach(l => { const L = typeof l === 'string' ? {t: l} : l; const pre = L.k === 'cmd' ? 2 : 0; if (L.k === 'code' || L.t.length + pre <= max) { out.push(L); return; } for (let i = 0; i < L.t.length; i += max - pre) out.push({...L, k: i ? (L.k === 'cmd' ? 'o' : L.k) : L.k, t: L.t.slice(i, i + max - pre)}); });
  return out;
}
function paneDraw(api, key) { const p = PN[key]; for (let i = 0; i < p.n; i++) { const e = api.q(`#${NS}-${key}-${i}`); if (e) e.innerHTML = lineHTML(p.lines[p.off + i]); } }
function paneTitle(api, key, t) { const e = api.q(`#${NS}-${key}-t`); if (e) e.textContent = t; }
function paneSet(api, key, lines, off = 0) { const p = PN[key]; p.tok++; p.lines = wrapL(p, lines); p.off = off; paneDraw(api, key); paneHi(api, key, -1); }
function paneHi(api, key, i, moveMs = 300) {
  const p = PN[key], el = api.q(`#${NS}-${key}-hi`); if (!el) return;
  p.hi = i; if (i < 0) { el.style.opacity = 0; return; }
  if (i < p.off || i >= p.off + p.n) { p.off = Math.max(0, Math.min(i - 3, p.lines.length - p.n)); paneDraw(api, key); }
  const ty = p.y + 30 + (i - p.off) * p.lh, y0 = +el.getAttribute('y');
  el.style.opacity = 1;
  fire(api.tween(moveMs, e => el.setAttribute('y', (y0 + (ty - y0) * e).toFixed(1))));
}
const codeLines = (L = CODE) => L.map((t, i) => ({k: 'code', t, n: i + 1}));
function termPush(api, L) { const p = PN.term; wrapL(p, [L]).forEach(l => p.lines.push(l)); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n; paneDraw(api, 'term'); }
async function termType(api, txt, tok) {
  const p = PN.term; p.lines.push({k: 'cmd', t: ''}); if (p.lines.length - p.off > p.n) p.off = p.lines.length - p.n;
  const at = p.lines.length - 1;
  for (let k = 0; k <= txt.length; k += 2) { if (tok !== G.cu) return false; p.lines[at].t = txt.slice(0, k); paneDraw(api, 'term'); await api.sleep(28); }
  p.lines[at].t = txt; paneDraw(api, 'term'); return true;
}

/* ---------- scene: desk with the tester PC, logs/ and collect/2026-11-28/ ---------- */
let I, P0;
const TR = {logs: [5.2, 0], col: [8.6, 0]};
const slot = (tr, i) => [TR[tr][0] + .35, TR[tr][1] + .4 + i * 1.3, .3];
function fileShape(name, id) {
  const {cbox, P} = I, f = v => v.toFixed(1), [x, y] = P(.45, 0, 1.3);
  const ln = (z, c = '') => { const a = P(.12, .1, z), b = P(.78, .1, z); return `<line class="${NS}-fl ${c}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`; };
  return `<g id="${id}" style="opacity:0">${cbox(0, 0, 0, .9, .1, 1.15, '#f3f1ea')}${ln(.9)}${ln(.65)}${ln(.4)}<text class="${NS}-fn" x="${f(x)}" y="${f(y - 4)}" text-anchor="middle">${esc(name)}</text></g>`;
}
function sceneSVG() {
  const {cbox, P, fy, top} = I, f = v => v.toFixed(1);
  let s = I.grid(-1, 11, -1, 7);
  // desk, monitor, keyboard
  s += cbox(0, 0, 0, 4, 3, 1.4, '#9c7650');
  s += cbox(1.7, .7, 1.4, .6, .4, .55, '#2a2d31') + cbox(.5, .5, 1.95, 3, .22, 1.9, '#1b1e22');
  s += fy(.72, .62, 3.38, 2.08, 3.72, `${NS}-scr`);
  for (let r = 0; r < 6; r++) { const z = 3.5 - r * .25; s += `<polyline class="${NS}-sl" id="${NS}-sl${r}" points="${[[.8, .72, z], [.8 + .6 + ((r * 7) % 5) * .35, .72, z]].map(p => P(...p).map(f).join(',')).join(' ')}"/>`; }
  s += cbox(.8, 1.7, 1.4, 2.4, .8, .12, '#34383d');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) s += top(1.53, .9 + c * .25, 1.08 + c * .25, 1.78 + r * .24, 1.95 + r * .24, `${NS}-key`);
  const [lx, ly] = P(3.3, .72, 2.0); s += `<circle class="${NS}-led" id="${NS}-led" cx="${f(lx)}" cy="${f(ly)}" r="2.6"/>`;
  const [dx, dy] = P(2, .5, 3.9); s += `<text class="${NS}-dir sm" x="${f(dx)}" y="${f(dy - 18)}" text-anchor="middle">เครื่องทดสอบ (ตัวอย่าง)</text>`;
  // two folders as long open trays; files stand in them like cards in a drawer
  for (const k of ['logs', 'col']) {
    const [x, y] = TR[k];
    s += `<polygon class="${NS}-sel" id="${NS}-h${k}" points="${I.pts([[x - .3, y - .3, 0], [x + 1.9, y - .3, 0], [x + 1.9, y + 5.1, 0], [x - .3, y + 5.1, 0]])}"/>`;
    s += cbox(x, y, 0, 1.6, 4.8, .3, '#d9a94e') + fy(y, x, x + 1.6, .3, 1.8, `${NS}-flap`) + fy(y, x + .1, x + .8, 1.8, 2.1, `${NS}-flap`);
  }
  const lab = (k, t) => { const [a, b] = P(TR[k][0] + .8, TR[k][1] + 4.8, 0); return `<text class="${NS}-dir" x="${f(a)}" y="${f(b + 17)}" text-anchor="middle">${t}</text>`; };
  s += lab('logs', 'logs/') + lab('col', 'collect/2026-11-28/');
  for (let i = 0; i < 4; i++) s += fileShape('', `${NS}-fl${i}`) + fileShape('', `${NS}-fc${i}`);
  s += fileShape('', `${NS}-fly`);
  return s;
}
const FS = {logs: [{name: 'a.csv', fail: true}, {name: 'b.csv', fail: false}], col: []};
function fileSet(api, id, name, fail, pos, op = 1) {
  const g = api.q(`#${NS}-${id}`); if (!g) return;
  g.querySelector('text').textContent = name;
  g.querySelectorAll(`.${NS}-fl`)[1]?.classList.toggle('bad', !!fail);
  const [x, y] = I.P(...pos); api.at(g, [x - P0[0], y - P0[1]]); g.style.opacity = op;
}
function drawFiles(api) {
  for (let i = 0; i < 4; i++) {
    const a = FS.logs[i], b = FS.col[i];
    if (a) fileSet(api, `fl${i}`, a.name, a.fail, slot('logs', i)); else { const g = api.q(`#${NS}-fl${i}`); if (g) g.style.opacity = 0; }
    if (b) fileSet(api, `fc${i}`, b.name, b.fail, slot('col', i)); else { const g = api.q(`#${NS}-fc${i}`); if (g) g.style.opacity = 0; }
  }
}
async function flyCopy(api, name) {
  const i = FS.logs.findIndex(f => f.name === name), j = FS.col.length; if (i < 0) return;
  const f = FS.logs[i], g = api.q(`#${NS}-fly`); if (!g) return;
  fileSet(api, 'fly', f.name, f.fail, slot('logs', i));
  const a = I.P(...slot('logs', i)), b = I.P(...slot('col', Math.min(j, 3))), up = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 50];
  await api.along(g, [a, up, b].map(p => [p[0] - P0[0], p[1] - P0[1]]), 700);
  g.style.opacity = 0; FS.col.push({...f}); drawFiles(api);
}
function hl(api, ks) { ['logs', 'col'].forEach(k => api.q(`#${NS}-h${k}`)?.classList.toggle('on', ks.includes(k))); }

/* ---------- light board (bottom left) ---------- */
const BD = {x: 10, y: 318, w: 352, h: 284};
let B = {mode: 'rc', rc: null, cmd: '', rows: [], hi: -1, pipe: null, loop: null, opt: -1};
const RCT = [['0', 'สำเร็จ', 'ok'], ['1-125', 'พลาด ความหมายแล้วแต่โปรแกรม', 'bad'], ['126', 'เจอไฟล์ แต่ไม่มีสิทธิ์รัน', 'may'], ['127', 'หาคำสั่งไม่เจอ', 'vio'], ['128+N', 'ถูกสัญญาณ N หยุด', 'gr']];
function bdDraw(api) {
  const g = api.q(`#${NS}-bd`); if (!g) return;
  const X = BD.x + 14, Y = BD.y; let s = '';
  const T = (x, y, t, c = '', a = 'start') => `<text class="${NS}-bt ${c}" x="${x}" y="${y}" text-anchor="${a}">${esc(t)}</text>`;
  if (B.mode === 'rc') {
    s += T(X, Y + 24, 'exit code ของคำสั่งล่าสุด อยู่ใน $?', 'h');
    s += `<rect class="${NS}-bx ${B.rc == null ? '' : RCT[RCROW(B.rc)][2]}" x="${X}" y="${Y + 40}" width="92" height="70" rx="8"/>` + T(X + 46, Y + 62, '$?', 'm', 'middle') + T(X + 46, Y + 96, B.rc == null ? '-' : String(B.rc), 'big', 'middle');
    if (B.cmd) s += T(X + 106, Y + 62, 'คำสั่งล่าสุด', 'sm') + T(X + 106, Y + 82, B.cmd.length > 30 ? B.cmd.slice(0, 29) + '…' : B.cmd, 'mono') + (B.rc != null ? T(X + 106, Y + 102, RCMEAN(B.rc), RCT[RCROW(B.rc)][2]) : '');
    RCT.forEach(([c, m, k], i) => { const y = Y + 128 + i * 29, on = B.rc != null ? RCROW(B.rc) === i : B.hi === i; s += `<rect class="${NS}-rr ${on ? 'on' : ''}" x="${X - 4}" y="${y}" width="${BD.w - 20}" height="25" rx="5"/><rect class="${NS}-bx ${k}" x="${X}" y="${y + 3}" width="58" height="19" rx="4"/>` + T(X + 29, y + 17, c, 'mono ' + k, 'middle') + T(X + 70, y + 17, m); });
  }
  if (B.mode === 'quote') {
    s += T(X, Y + 24, 'ตั้งตัวแปรแล้ว echo ด้วยเครื่องหมายคำพูดต่างกัน', 'h') + T(X, Y + 50, 'SN=A123', 'mono b') + T(X + 82, Y + 50, '← ห้ามมีช่องว่างรอบ =', 'bad');
    B.rows.forEach((r, i) => { const y = Y + 66 + i * 44, on = B.hi === i; s += `<rect class="${NS}-rr ${on ? 'on' : ''}" x="${X - 4}" y="${y - 4}" width="${BD.w - 20}" height="40" rx="6"/><rect class="${NS}-dk" x="${X}" y="${y}" width="140" height="30" rx="5"/><text class="${NS}-dkt" x="${X + 8}" y="${y + 20}">${esc(r[0])}</text>` + `<line class="${NS}-ar" x1="${X + 146}" y1="${y + 15}" x2="${X + 162}" y2="${y + 15}"/>` + `<rect class="${NS}-bx ${r[2]}" x="${X + 168}" y="${y}" width="${BD.w - 200}" height="30" rx="5"/>` + T(X + 176, y + 20, r[1], 'mono ' + r[2]); });
  }
  if (B.mode === 'opt') {
    s += T(X, Y + 24, 'set -euo pipefail', 'h mono');
    [['-e', 'คำสั่งพลาด หยุดสคริปต์ (มีข้อยกเว้น)'], ['-u', 'ใช้ตัวแปรที่ไม่ได้ตั้ง ถือว่า error'], ['-o pipefail', 'ท่อ a | b พลาดตัวไหนก็นับว่าพลาด']].forEach(([a, b], i) => { const y = Y + 40 + i * 34, on = B.opt === i; s += `<rect class="${NS}-rr ${on ? 'on' : ''}" x="${X - 4}" y="${y}" width="${BD.w - 20}" height="30" rx="5"/>` + T(X + 4, y + 20, a, 'mono b') + T(X + 96, y + 20, b); });
    const y = Y + 152, on = B.opt === 3;
    s += `<rect class="${NS}-rr ${on ? 'on' : ''}" x="${X - 4}" y="${y}" width="${BD.w - 20}" height="112" rx="5"/>` + T(X + 4, y + 22, '-e ไม่หยุด เมื่อพลาดใน', 'b');
    ['เงื่อนไขของ if while until', 'ใน && || ที่ไม่ใช่ตัวท้าย', 'ในท่อที่ไม่ใช่ตัวท้าย', 'คำสั่งที่มี ! นำหน้า'].forEach((t, i) => { s += T(X + 14, y + 44 + i * 19, '• ' + t); });
  }
  if (B.mode === 'pipe' && B.pipe) {
    const p = B.pipe, R = pipeRun(p);
    s += T(X, Y + 24, `a.log ${p.exists ? `มี ${p.nfail} แถว FAIL` : 'ไม่มีไฟล์'}`, 'h');
    const st = [['cat a.log', 80], ['grep FAIL', 96], ['wc -l', 66]]; let x = X;
    st.forEach(([c, w], i) => {
      const on = B.hi >= i; s += `<rect class="${NS}-bx ${on ? (R.r[i] ? 'bad' : 'ok') : ''}" x="${x}" y="${Y + 40}" width="${w}" height="30" rx="5"/>` + T(x + w / 2, Y + 60, c, 'mono', 'middle');
      if (on) s += T(x + w / 2, Y + 90, R.r[i] ? (i === 0 ? 'ไม่มีไฟล์ (1)' : 'ไม่เจอ (1)') : `สำเร็จ (0)`, R.r[i] ? 'bad' : 'ok', 'middle');
      if (i < 2) s += T(x + w + 11, Y + 61, '|', 'big2', 'middle');
      x += w + 22;
    });
    if (B.hi >= 2) s += T(X, Y + 116, `wc -l พิมพ์ ${R.wc}`, 'mono');
    const box = (bx, t1, rc, on, show) => `<rect class="${NS}-bx ${show ? (rc ? 'bad' : 'ok') : ''} ${on ? '' : 'dim'}" x="${bx}" y="${Y + 132}" width="158" height="60" rx="7"/>` + T(bx + 79, Y + 154, t1, 'b', 'middle') + (show ? T(bx + 79, Y + 178, rc ? `ได้ ${rc} สคริปต์หยุด` : `ได้ 0 ดูเหมือนสำเร็จ`, '', 'middle') : '');
    s += box(X, 'ไม่มี pipefail', R.noPF, !p.pf, B.hi >= 3) + box(X + 166, 'มี pipefail', R.PF, p.pf, B.hi >= 4);
    if (B.hi >= 4) s += T(X, Y + 218, p.pf ? (R.PF ? (p.orTrue ? 'ต่อท้าย || true จึงได้ 0 และทำงานต่อ' : 'มี set -e สคริปต์จะหยุดตรงนี้') : 'ทุกตัวสำเร็จ ท่อได้ 0') : 'ไม่มี pipefail ท่อดูแค่ wc ตัวท้าย', R.PF && p.pf && !p.orTrue ? 'bad' : '');
  }
  if (B.mode === 'loop' && B.loop) {
    const L = B.loop;
    s += T(X, Y + 24, 'for วนทีละไฟล์', 'h') + `<rect class="${NS}-dk" x="${X}" y="${Y + 40}" width="120" height="30" rx="5"/><text class="${NS}-dkt s" x="${X + 60}" y="${Y + 60}" text-anchor="middle">"$src"/*.csv</text>`;
    s += `<line class="${NS}-ar" x1="${X + 124}" y1="${Y + 55}" x2="${X + 140}" y2="${Y + 55}"/>`;
    const items = L.files.length ? L.files : [`${L.src}/*.csv`];
    items.slice(0, 4).forEach((n, i) => { const y = Y + 40 + i * 38, on = L.cur === i, done = L.cur > i || L.done; s += `<rect class="${NS}-bx ${L.files.length ? (L.bad === i ? 'bad' : done || on ? 'ok' : 'bl') : 'may'}" x="${X + 146}" y="${y}" width="${BD.w - 180}" height="30" rx="6"/>` + T(X + 156, y + 20, L.files.length ? `รอบ ${i + 1}: f=${L.src}/${n}` : `f=${n} (ไม่ถูกขยาย)`, 'mono') + (on ? `<circle class="${NS}-dot" cx="${X + 138}" cy="${y + 15}" r="5"/>` : ''); });
    s += T(X, Y + 214, L.note || (L.files.length ? 'bash ขยาย * เป็นชื่อไฟล์จริง' : 'ไม่มีไฟล์ตรงเลย * ไม่ถูกขยาย'), L.bad != null || !L.files.length ? 'bad' : '');
    s += T(X, Y + 238, `count = ${L.count ?? 0}`, 'mono b');
  }
  g.innerHTML = s;
}

/* ---------- running the script in the scene ---------- */
const G = {cu: 0};
const OPT0 = () => ({arg: 'logs', chmod: true, quote: true, orTrue: true, trace: false, bare: false});
async function play(api, o, files, {gap = 260, code = null, echo = true} = {}) {
  const c = G.cu, res = runCollect(o, files);
  FS.logs = files.map(f => ({...f})).sort((a, b) => a.name < b.name ? -1 : 1); FS.col = []; drawFiles(api);
  if (code) { paneSet(api, 'code', codeLines(code)); }
  const L = {src: o.arg, files: [], cur: -1, count: 0};
  for (const e of res.ev) {
    if (c !== G.cu) return res;
    if (e.t === 'cmd') { if (!await termType(api, e.s, c)) return res; await api.sleep(gap); continue; }
    if (e.t === 'loop') { L.files = e.files; L.cur = -1; B.mode = 'loop'; B.loop = L; bdDraw(api); hl(api, ['logs']); continue; }
    if (e.t === 'round') { L.cur = L.files.indexOf(e.name); bdDraw(api); paneHi(api, 'code', 8); await api.sleep(gap); continue; }
    if (e.t === 'cp') { hl(api, ['logs', 'col']); paneHi(api, 'code', 10); await flyCopy(api, e.name); L.count++; bdDraw(api); continue; }
    if (e.t === 'stop') { if (e.why === 'cp') { L.bad = L.cur; L.note = 'ชื่อแตกเป็นสองคำ cp หาไฟล์ไม่เจอ'; } bdDraw(api); continue; }
    if (e.hi != null) paneHi(api, 'code', e.hi);
    termPush(api, {k: e.t, t: e.s});
    await api.sleep(e.t === 'tr' ? gap * .6 : gap);
  }
  if (c !== G.cu) return res;
  L.done = true; if (B.mode === 'loop') bdDraw(api);
  if (echo) { await api.sleep(gap); if (!await termType(api, 'echo $?', c)) return res; termPush(api, {k: res.rc ? 'err' : 'o', t: String(res.rc)}); }
  return res;
}
function showRC(api, rc, cmd) { B = {...B, mode: 'rc', rc, cmd, hi: -1}; bdDraw(api); }

/* ---------- ambient ---------- */
const AM = {t: 0};
function frame(api, dt) {
  AM.t += dt;
  for (let r = 0; r < 6; r++) { const e = api.q(`#${NS}-sl${r}`); if (e) e.style.opacity = ((Math.floor(AM.t / 260) + r) % 6 < 5 ? .9 : .15).toFixed(2); }
  const l = api.q(`#${NS}-led`); if (l) l.style.opacity = (.35 + .65 * Math.abs(Math.sin(AM.t / 300))).toFixed(2);
  const h = api.q(`#${NS}-code-hi`); if (h) h.style.fillOpacity = (.55 + .45 * Math.abs(Math.sin(AM.t / 500))).toFixed(2);
  const d = api.q(`.${NS}-dot`); if (d) d.setAttribute('r', (4 + 2 * Math.abs(Math.sin(AM.t / 220))).toFixed(1));
}
async function ambient(api) { do { let last = 0; await api.tween(1600, (e, k) => { frame(api, (k - last) * 1600); last = k; }); } while (talking()); }

/* ---------- cues ---------- */
const CH = [10, 300];
const QROWS = [["echo '$SN'", '$SN', 'may'], ['echo "$SN"', 'A123', 'ok'], ['echo "${SN}_log"', 'A123_log', 'bl']];
const FILES0 = () => [{name: 'a.csv', fail: true}, {name: 'b.csv', fail: false}];
const say = (a, ...l) => { const c = G.cu; fire((async () => { for (const L of l) { if (c !== G.cu) return; if (L.k === 'cmd') { if (!await termType(a, L.t, c)) return; } else termPush(a, L); await a.sleep(260); } })()); };
const CUE = [
  [
    a => { paneSet(a, 'code', codeLines()); hl(a, ['logs']); FS.logs = FILES0(); FS.col = []; drawFiles(a); a.chip(...CH, 'collect.sh: เก็บ datalog ของวันนี้ไว้ที่เดียว'); },
    a => { paneHi(a, 'code', 0); a.chip(...CH, '#!/usr/bin/env bash: ให้ bash เป็นคนรัน'); },
    a => { paneHi(a, 'code', 1); a.chip(...CH, 'set -euo pipefail: เจอปัญหาให้หยุดทันที', 'bad'); },
    a => { paneHi(a, 'code', 3); a.chip(...CH, '$1 = ค่าแรกที่พิมพ์ตามหลัง   :? = ไม่ใส่มาก็หยุด'); },
    a => { paneHi(a, 'code', 4); hl(a, ['col']); a.chip(...CH, '$(date +%F) = เอาผลคำสั่งมาใช้ ได้ 2026-11-28'); },
    a => { paneHi(a, 'code', -1); paneSet(a, 'term', []); say(a, {k: 'cmd', t: 'chmod +x collect.sh'}); a.chip(...CH, 'chmod +x: ให้สิทธิ์รัน ทำครั้งเดียว', 'may'); },
    a => { a.chip(...CH, './ = ไฟล์ในโฟลเดอร์นี้'); B = {...B, mode: 'loop'}; fire(play(a, OPT0(), FILES0(), {echo: false})); },
    a => { const c = G.cu; fire((async () => { if (!await termType(a, 'echo $?', c)) return; termPush(a, {k: 'o', t: '0'}); showRC(a, 0, './collect.sh logs'); await a.sleep(2200); if (c !== G.cu) return; const r = await play(a, {...OPT0(), arg: ''}, FILES0()); if (c === G.cu) showRC(a, r.rc, './collect.sh'); })()); a.chip(...CH, 'echo $? ได้ 0 = สำเร็จ'); }
  ],
  [
    a => { paneSet(a, 'term', []); B = {...B, mode: 'quote', rows: [], hi: -1}; bdDraw(a); say(a, {k: 'cmd', t: 'SN=A123'}); a.chip(...CH, 'SN=A123: ห้ามมีช่องว่างรอบ ='); },
    a => { B.rows = QROWS.slice(0, 1); B.hi = 0; bdDraw(a); say(a, {k: 'cmd', t: "echo '$SN'"}, {t: '$SN'}); a.chip(...CH, "single quote ไม่แปลงอะไรเลย", 'may'); },
    a => { B.rows = QROWS.slice(0, 2); B.hi = 1; bdDraw(a); say(a, {k: 'cmd', t: 'echo "$SN"'}, {t: 'A123'}); a.chip(...CH, 'double quote แปลง $ ให้'); },
    a => { B.rows = QROWS.slice(); B.hi = 2; bdDraw(a); say(a, {k: 'cmd', t: 'echo "${SN}_log"'}, {t: 'A123_log'}, {k: 'cmd', t: 'set -u; echo "$SN_log"'}, {k: 'err', t: 'bash: SN_log: unbound variable'}); a.chip(...CH, '{} บอกว่าชื่อจบตรงไหน'); },
    a => { say(a, {k: 'cmd', t: 'SN = A123'}, {k: 'err', t: 'bash: SN: command not found'}, {k: 'cmd', t: 'echo $?'}, {t: '127'}); a.chip(...CH, 'SN = A123: bash คิดว่า SN เป็นชื่อคำสั่ง', 'bad'); },
    a => { B = {...B, mode: 'rc', rc: null, cmd: '', hi: 0}; bdDraw(a); const c = G.cu; fire((async () => { await a.sleep(1600); if (c === G.cu) { B.hi = 1; bdDraw(a); } })()); a.chip(...CH, '0 = สำเร็จ   เลขอื่น = พลาด'); },
    a => { const c = G.cu; fire((async () => { for (const h of [2, 3, 4]) { if (c !== G.cu) return; B.hi = h; bdDraw(a); await a.sleep(1500); } })()); a.chip(...CH, '126 ไม่มีสิทธิ์รัน   127 หาคำสั่งไม่เจอ   128+N ถูกสัญญาณหยุด'); },
    a => { paneSet(a, 'code', codeLines()); paneHi(a, 'code', 16); B.hi = 1; bdDraw(a); a.chip(...CH, 'if และ && ดูเลขนี้ ไม่ได้ดูข้อความบนจอ'); }
  ],
  [
    a => { B = {...B, mode: 'opt', opt: 0}; bdDraw(a); paneSet(a, 'code', codeLines()); paneHi(a, 'code', 1); a.chip(...CH, '-e: คำสั่งพลาด หยุดสคริปต์'); },
    a => { B.opt = 1; bdDraw(a); a.chip(...CH, '-u: ใช้ตัวแปรที่ไม่ได้ตั้ง ถือว่า error'); },
    a => { B = {...B, mode: 'pipe', pipe: {exists: false, nfail: 0, pf: false, orTrue: false}, hi: -1}; bdDraw(a); paneSet(a, 'term', []); const c = G.cu; fire((async () => { if (!await termType(a, 'cat a.log | grep FAIL | wc -l', c)) return; termPush(a, {k: 'err', t: 'cat: a.log: No such file or directory'}); termPush(a, {t: '0'}); for (let h = 0; h < 3; h++) { if (c !== G.cu) return; B.hi = h; bdDraw(a); await a.sleep(700); } })()); a.chip(...CH, '-o pipefail: ดูท่อ cat | grep | wc'); },
    a => { B.hi = 3; bdDraw(a); say(a, {k: 'cmd', t: 'echo $?'}, {t: '0'}); a.chip(...CH, 'ไม่มี pipefail: ได้ 0 ดูเหมือนสำเร็จ', 'may'); },
    a => { B.pipe.pf = true; B.hi = 4; bdDraw(a); say(a, {k: 'cmd', t: 'set -o pipefail'}, {k: 'cmd', t: 'cat a.log | grep FAIL | wc -l'}, {k: 'err', t: 'cat: a.log: No such file or directory'}, {t: '0'}, {k: 'cmd', t: 'echo $?'}, {k: 'err', t: '1'}); a.chip(...CH, 'มี pipefail: ได้ 1 สคริปต์หยุด', 'bad'); },
    a => { B = {...B, mode: 'opt', opt: 3}; bdDraw(a); paneHi(a, 'code', 9); a.chip(...CH, '[[ -e "$f" ]] || continue พลาดได้ ไม่หยุด'); },
    a => { paneSet(a, 'term', []); const code = CODE.slice(); code[19] = "fails=$(cat \"$dest\"/*.csv | grep -c ',FAIL')  # ลืม || true"; const c = G.cu; fire((async () => { const r = await play(a, {...OPT0(), orTrue: false}, [{name: 'a.csv', fail: false}, {name: 'b.csv', fail: false}], {code, gap: 200}); if (c === G.cu) showRC(a, r.rc, './collect.sh logs'); })()); a.chip(...CH, 'ไม่มีแถว FAIL + ลืม || true = หยุดเงียบ ๆ', 'bad'); }
    ,
    a => { paneSet(a, 'term', []); const c = G.cu; fire((async () => { const r = await play(a, OPT0(), [{name: 'a.csv', fail: false}, {name: 'b.csv', fail: false}], {code: CODE, gap: 200}); if (c === G.cu) { paneHi(a, 'code', 19); showRC(a, r.rc, './collect.sh logs'); } })()); a.chip(...CH, '|| true: ไม่เจอก็ได้ 0 แล้วทำงานต่อ'); }
  ],
  [
    a => { paneSet(a, 'code', codeLines()); paneHi(a, 'code', 8); FS.logs = FILES0(); FS.col = []; drawFiles(a); B = {...B, mode: 'loop', loop: {src: 'logs', files: [], cur: -1, count: 0, note: 'for f in ...; do ... done'}}; bdDraw(a); a.chip(...CH, 'for: หนึ่งรอบต่อหนึ่งชื่อ'); },
    a => { hl(a, ['logs']); const c = G.cu; fire((async () => { for (let n = 1; n <= 2; n++) { await a.sleep(500); if (c !== G.cu) return; B.loop.files = ['a.csv', 'b.csv'].slice(0, n); B.loop.note = ''; bdDraw(a); } })()); a.chip(...CH, '"$src"/*.csv → logs/a.csv logs/b.csv'); },
    a => { paneSet(a, 'term', []); fire(play(a, {...OPT0(), trace: true}, FILES0(), {gap: 420, echo: false})); a.chip(...CH, 'แต่ละรอบ: [[ -e ]] แล้ว cp แล้ว count+1'); },
    a => { a.chip(...CH, 'bash -x: + = บรรทัดที่รันจริง ตัวแปรแทนค่าแล้ว'); },
    a => { paneSet(a, 'term', []); fire(play(a, {...OPT0(), arg: 'empty', trace: true}, [], {gap: 300})); a.chip(...CH, 'ไม่มีไฟล์: * ไม่ถูกขยาย → no CSV → exit 1', 'may'); },
    a => { paneSet(a, 'term', []); const code = CODE.slice(); code[10] = '  cp -- $f "$dest/"  # ลืมฟันหนู'; fire(play(a, {...OPT0(), quote: false, trace: true}, [...FILES0(), {name: 'day 1.csv', fail: false}], {code, gap: 260})); a.chip(...CH, 'ไม่มีฟันหนู: day 1.csv แตกเป็นสองคำ', 'bad'); },
    a => { paneSet(a, 'term', []); fire(play(a, OPT0(), [...FILES0(), {name: 'day 1.csv', fail: false}], {code: CODE, gap: 300})); a.chip(...CH, '"$f": ชื่อที่มีช่องว่างยังเป็นชื่อเดียว'); },
    a => { paneHi(a, 'code', 0); const c = G.cu; fire((async () => { await a.sleep(1200); if (c === G.cu) paneHi(a, 'code', 1); await a.sleep(1200); if (c === G.cu) paneHi(a, 'code', 16); })()); a.chip(...CH, '#!/usr/bin/env bash + set -euo pipefail + "$ตัวแปร" + exit 1'); }
  ]
];

/* ---------- cards ---------- */
const C0 = {chmod: true};
function card0(api) {
  const cmds = [['logs', './collect.sh logs'], ['noarg', './collect.sh'], ['bare', 'collect.sh logs']];
  api.cardA('ลองสั่งรัน', 'ดูผลในหน้าต่าง terminal และ $? ทางซ้าย', `<div class="defs">${cmds.map(([k, t]) => `<button data-run="${k}" class="${NS}-mono">${esc(t)}</button>`).join('')}</div>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-chm" ${C0.chmod ? 'checked' : ''}> สั่ง chmod +x แล้ว</label>
   <p class="defnote">ลองเอาเครื่องหมายถูกออกแล้วรัน หรือรันโดยไม่ใส่ชื่อโฟลเดอร์ แล้วดูว่า exit code เปลี่ยนเป็นเท่าไร</p>`);
  api.A.onchange = e => { if (e.target.id === NS + '-chm') C0.chmod = e.target.checked; };
  api.A.onclick = e => {
    const b = e.target.closest('[data-run]'); if (!b) return;
    G.cu++; paneSet(api, 'term', []); const k = b.dataset.run, o = {...OPT0(), chmod: C0.chmod, arg: k === 'noarg' ? '' : 'logs', bare: k === 'bare'};
    const c = G.cu; fire((async () => { const r = await play(api, o, FILES0(), {gap: 160}); if (c === G.cu) showRC(api, r.rc, b.textContent); })());
  };
}
const C1 = {sn: 'A123', u: true, cmd: 'echo "${SN}_log"'};
function q1() {
  if (C1.cmd === 'SN = A123') return {out: null, er: 'bash: SN: command not found', rc: 127};
  // echo prints its words joined by one space; unquoted $SN is split on spaces
  const arg = C1.cmd.slice(5), r = expandWord(arg, {SN: C1.sn}, C1.u);
  if (r.err) return {out: null, er: r.err, rc: 1};
  const out = /^\$\w+$/.test(arg) ? r.out.split(/\s+/).filter(Boolean).join(' ') : r.out;
  return {out, er: null, rc: 0};
}
function card1(api) {
  const cmds = ["echo '$SN'", 'echo "$SN"', 'echo "${SN}_log"', 'echo "$SN_log"', 'echo $SN', 'SN = A123'];
  const {out, er, rc} = q1();
  api.cardA('ลองเครื่องหมายคำพูด', 'แก้ค่าของ SN ได้', `<div class="${NS}-row"><span class="${NS}-mono">SN=</span><input id="${NS}-sn" type="text" value="${esc(C1.sn)}" maxlength="20"><label class="${NS}-ck" style="padding:0 0 0 10px"><input type="checkbox" id="${NS}-u" ${C1.u ? 'checked' : ''}> set -u</label></div>
   <div class="defs">${cmds.map(c => `<button data-c="${esc(c)}" aria-pressed="${C1.cmd === c}" class="${NS}-mono">${esc(c)}</button>`).join('')}</div>
   <pre class="${NS}-pre">$ ${esc(C1.cmd)}\n${out != null ? esc(out) : `<span style="color:#ff8a8a">${esc(er)}</span>`}\n$ echo $?\n${rc}</pre>
   <p class="defnote">${C1.cmd === 'echo "$SN_log"' ? 'ไม่มีวงเล็บปีกกา bash จึงหาตัวแปรชื่อ SN_log ซึ่งไม่มี' + (C1.u ? ' และ set -u ถือว่าเป็น error' : ' จึงได้ข้อความว่าง') : C1.cmd === 'SN = A123' ? 'มีช่องว่างรอบเครื่องหมายเท่ากับ bash จึงคิดว่า SN เป็นชื่อคำสั่ง' : C1.cmd === 'echo $SN' && /\s\s/.test(C1.sn) ? 'ไม่มีฟันหนู ค่าแตกเป็นหลายคำ ช่องว่างหลายตัวจึงเหลือตัวเดียว' : 'ใส่ "$ตัวแปร" เสมอ ลองใส่ค่าที่มีช่องว่างหลายตัวแล้วกด echo $SN'}</p>`);
  const show = () => { G.cu++; const r = q1(); paneSet(api, 'term', [{k: 'cmd', t: 'SN=' + (/\s/.test(C1.sn) ? `'${C1.sn}'` : C1.sn)}, {k: 'cmd', t: C1.cmd}, r.out != null ? {t: r.out} : {k: 'err', t: r.er}, {k: 'cmd', t: 'echo $?'}, {t: String(r.rc)}]); showRC(api, r.rc, C1.cmd); };
  api.A.onchange = e => { if (e.target.id === NS + '-sn') C1.sn = e.target.value.slice(0, 20); else if (e.target.id === NS + '-u') C1.u = e.target.checked; else return; card1(api); show(); };
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; C1.cmd = b.dataset.c; card1(api); show(); };
}
const C2 = {exists: false, nfail: 0, pf: true, orTrue: false};
function card2(api) {
  const R = pipeRun(C2), rc = C2.pf ? R.PF : R.noPF, final = C2.orTrue ? 0 : rc;
  api.cardA('ลองท่อคำสั่ง', 'cat a.log | grep FAIL | wc -l', `<label class="${NS}-ck"><input type="checkbox" id="${NS}-ex" ${C2.exists ? 'checked' : ''}> มีไฟล์ a.log</label>
   <div class="${NS}-row">แถว FAIL ในไฟล์ <input id="${NS}-nf" type="range" min="0" max="5" value="${C2.nfail}" ${C2.exists ? '' : 'disabled'}><b>${C2.nfail}</b></div>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-pf" ${C2.pf ? 'checked' : ''}> set -o pipefail</label>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-ot" ${C2.orTrue ? 'checked' : ''}> ต่อท้าย || true</label>
   <pre class="${NS}-pre">exit code: cat ${R.r[0]}  grep ${R.r[1]}  wc ${R.r[2]}\nท่อทั้งท่อ: ${rc}${C2.orTrue ? '\nหลัง || true: 0' : ''}\nwc -l พิมพ์: ${R.wc}</pre>
   <p class="defnote">${api.res(final ? 'สคริปต์ที่มี set -e หยุดตรงนี้' : 'สคริปต์ทำงานต่อ', final ? 'bad' : 'ok')} ${!C2.pf && (R.r[0] || R.r[1]) ? 'ไม่มี pipefail ความผิดพลาดของ cat หรือ grep จึงถูกซ่อนไว้' : ''}</p>`);
  const upd = () => { card2(api); B = {...B, mode: 'pipe', pipe: {...C2}, hi: 4}; bdDraw(api); };
  api.A.onchange = api.A.oninput = e => { const id = e.target.id; if (id === NS + '-ex') C2.exists = e.target.checked; else if (id === NS + '-nf') C2.nfail = +e.target.value; else if (id === NS + '-pf') C2.pf = e.target.checked; else if (id === NS + '-ot') C2.orTrue = e.target.checked; else return; if (e.type === 'input' && id !== NS + '-nf') return; upd(); };
}
const C3 = {files: {'a.csv': true, 'b.csv': true, 'day 1.csv': false, 'c.csv': false}, fail: true, quote: true};
function card3(api) {
  api.cardA('จัดไฟล์ในโฟลเดอร์ logs แล้วรันด้วย bash -x', 'ชื่อไฟล์และเนื้อหาเป็นตัวอย่าง', `<div class="defs">${Object.keys(C3.files).map(n => `<button data-f="${esc(n)}" aria-pressed="${C3.files[n]}" class="${NS}-mono">${esc(n)}</button>`).join('')}</div>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-fl" ${C3.fail ? 'checked' : ''}> a.csv มีแถว FAIL</label>
   <label class="${NS}-ck"><input type="checkbox" id="${NS}-q" ${C3.quote ? 'checked' : ''}> ใส่ฟันหนู cp -- "$f"</label>
   <div class="defs" style="padding-top:6px"><button data-go="1">รัน bash -x ./collect.sh logs</button></div>`);
  api.A.onchange = e => { if (e.target.id === NS + '-fl') C3.fail = e.target.checked; if (e.target.id === NS + '-q') C3.quote = e.target.checked; };
  api.A.onclick = e => {
    const f = e.target.closest('[data-f]'); if (f) { C3.files[f.dataset.f] = !C3.files[f.dataset.f]; card3(api); return; }
    if (!e.target.closest('[data-go]')) return;
    G.cu++; paneSet(api, 'term', []);
    const files = Object.keys(C3.files).filter(n => C3.files[n]).map(n => ({name: n, fail: n === 'a.csv' && C3.fail}));
    const code = CODE.slice(); if (!C3.quote) code[10] = '  cp -- $f "$dest/"  # ไม่มีฟันหนู';
    const c = G.cu; fire((async () => { const r = await play(api, {...OPT0(), quote: C3.quote, trace: true}, files, {code, gap: 200}); if (c === G.cu) api.chip(...CH, `จบด้วย exit code ${r.rc} (${RCMEAN(r.rc)})`, r.rc ? 'bad' : ''); })());
  };
}
const CARDS = [card0, card1, card2, card3];
function cardB(api, k) {
  const kv = [
    [['#!/usr/bin/env bash', 'ให้ bash เป็นคนรัน'], ['set -euo pipefail', 'เจอปัญหาให้หยุด'], ['chmod +x', 'ให้สิทธิ์รัน ครั้งเดียว'], ['$?', 'exit code ของคำสั่งล่าสุด']],
    [['0', 'สำเร็จ'], ['1-125', 'พลาด ความหมายแล้วแต่โปรแกรม'], ['126', 'เจอไฟล์ แต่ไม่มีสิทธิ์รัน'], ['127', 'หาคำสั่งไม่เจอ'], ['128+N', 'ถูกสัญญาณ N หยุด']],
    [['[[ -e f ]]', 'มีไฟล์หรือโฟลเดอร์ชื่อนี้'], ['[[ -f f ]] / [[ -d f ]]', 'เป็นไฟล์ / เป็นโฟลเดอร์'], ['[[ -z s ]] / a == b', 'ข้อความว่าง / ข้อความเท่ากัน'], ['a -eq b', 'ตัวเลขเท่ากัน (-ne -lt -gt ด้วย)']],
    [['for f in ...; do ... done', 'หนึ่งรอบต่อหนึ่งชื่อ'], ['$((count + 1))', 'คิดเลข'], ['>&2', 'ส่งข้อความไป stderr'], ['bash -x', 'พิมพ์ทุกคำสั่งก่อนรัน']]][k];
  api.cardB(['จำไว้', 'exit code', 'เงื่อนไขใน [[ ]]', 'จำไว้'][k], '', `<div class="kv ${NS}-kvm" style="padding:4px 16px 12px">${kv.map(([a, b]) => `<div>${esc(a)}</div><div>${esc(b)}</div>`).join('')}</div>`);
}

/* ---------- lab ---------- */
const LB = {arg: 'logs', chmod: true, trace: false, quote: true, orTrue: true, files: {'a.csv': true, 'b.csv': true, 'day 1.csv': false}, fail: true, seen: {}};
function labCode() {
  const L = CODE.slice();
  if (!LB.quote) L[10] = '  cp -- $f "$dest/"';
  if (!LB.orTrue) L[19] = "fails=$(cat \"$dest\"/*.csv | grep -c ',FAIL')";
  return L;
}
function labFiles() { return Object.keys(LB.files).filter(n => LB.files[n]).map(n => ({name: n, fail: n === 'a.csv' && LB.fail})); }
function labCard(api) {
  const tg = (k, t) => `<label class="${NS}-ck"><input type="checkbox" data-k="${k}" ${LB[k] ? 'checked' : ''}> ${t}</label>`;
  api.cardA('ตั้งค่าแล้วสั่งรัน', 'แก้ทีละอย่างแล้วดู $?', `<div class="${NS}-row">รันกับ <select id="${NS}-arg"><option value="logs" ${LB.arg === 'logs' ? 'selected' : ''}>logs</option><option value="empty" ${LB.arg === 'empty' ? 'selected' : ''}>empty (โฟลเดอร์ว่าง)</option><option value="" ${LB.arg === '' ? 'selected' : ''}>ไม่ใส่ชื่อโฟลเดอร์</option></select></div>
   <div class="defs">${Object.keys(LB.files).map(n => `<button data-f="${esc(n)}" aria-pressed="${LB.files[n]}" class="${NS}-mono">${esc(n)}</button>`).join('')}</div>
   ${tg('fail', 'a.csv มีแถว FAIL')}${tg('chmod', 'chmod +x แล้ว')}${tg('quote', 'cp -- "$f" มีฟันหนู')}${tg('orTrue', 'ต่อท้าย || true ที่ grep')}${tg('trace', 'รันด้วย bash -x')}
   <p class="defnote">กด <b>รัน</b> ด้านบน</p>`);
  api.A.onchange = e => { if (e.target.id === NS + '-arg') LB.arg = e.target.value; else if (e.target.dataset.k) LB[e.target.dataset.k] = e.target.checked; else return; paneSet(api, 'code', codeLines(labCode())); api.side(labSide()); };
  api.A.onclick = e => { const f = e.target.closest('[data-f]'); if (!f) return; LB.files[f.dataset.f] = !LB.files[f.dataset.f]; labCard(api); FS.logs = labFiles().sort((a, b) => a.name < b.name ? -1 : 1); FS.col = []; drawFiles(api); };
}
const GOALS = [['ok', 'รันให้จบด้วย $? = 0'], ['126', 'ทำให้ได้ 126 (ไม่มีสิทธิ์รัน)'], ['usage', 'ลืมใส่ชื่อโฟลเดอร์ แล้วดูข้อความ usage'], ['silent', 'ทำให้สคริปต์หยุดเงียบ ๆ ที่ grep'], ['split', 'ทำให้ชื่อไฟล์แตกเป็นสองคำ']];
function labSide() {
  let h = `<div class="blk stepc"><h3><i>sh</i>รัน collect.sh ในสถานการณ์ต่าง ๆ</h3><p>สคริปต์ในหน้านี้ <b>บอกผลผ่าน exit code</b> ลองทำให้ครบทุกข้อด้านล่าง แล้วสังเกตว่าเลขที่ได้บอกอะไร</p></div>`;
  h += `<div class="blk"><div class="kv">${GOALS.map(([k, t]) => `<div>${TDXres(LB.seen[k])}</div><div>${t}</div>`).join('')}</div></div>`;
  h += `<div class="blk miss"><h4>จำไว้</h4><ul><li>ไฟล์ที่แก้บน Windows มีท้ายบรรทัดแบบ CRLF <b>รันบน Linux แล้วพังแปลก ๆ</b></li><li>ชื่อโฟลเดอร์และคอลัมน์ FAIL เป็นตัวอย่าง รูปแบบ datalog จริง <b>ถามพี่ที่หน้างาน</b></li></ul></div>`;
  return h;
}
let TDXres = v => v ? '<span class="res ok">ทำแล้ว</span>' : '<span class="res">ยัง</span>';
async function labGo(api) {
  G.cu++; const c = G.cu; paneSet(api, 'term', []);
  const o = {...OPT0(), arg: LB.arg, chmod: LB.chmod, quote: LB.quote, orTrue: LB.orTrue, trace: LB.trace};
  const r = await play(api, o, labFiles(), {code: labCode(), gap: LB.trace ? 180 : 260});
  if (c !== G.cu) return;
  showRC(api, r.rc, (LB.trace ? 'bash -x ' : '') + './collect.sh' + (LB.arg ? ' ' + LB.arg : ''));
  const ev = r.ev;
  if (r.rc === 0) LB.seen.ok = 1; if (r.rc === 126) LB.seen['126'] = 1;
  if (ev.some(e => /usage:/.test(e.s || ''))) LB.seen.usage = 1;
  if (ev.some(e => e.t === 'stop' && e.why === 'grep')) LB.seen.silent = 1;
  if (ev.some(e => e.t === 'stop' && e.why === 'cp')) LB.seen.split = 1;
  api.side(labSide());
  const why = r.rc === 0 ? 'สำเร็จ' : ev.some(e => e.t === 'stop' && e.why === 'grep') ? 'grep ไม่เจอแถว FAIL ได้ 1 และไม่มี || true สคริปต์จึงหยุดเงียบ ๆ' : ev.some(e => e.t === 'stop' && e.why === 'cp') ? 'ชื่อไฟล์แตกเป็นสองคำ cp หาไฟล์ไม่เจอ set -e จึงหยุด' : RCMEAN(r.rc);
  api.chip(...CH, `$? = ${r.rc}: ${why.length > 40 ? RCMEAN(r.rc) : why}`, r.rc ? 'bad' : '');
  api.cardB('ผลการรัน', `$? = ${r.rc}`, `<p class="defnote" style="margin:12px 16px">${esc(why)}</p>`);
}

TDX.add({
  id: 'b2-16',
  title: 'เขียน bash script',
  sub: 'รวมคำสั่ง Linux ที่พิมพ์ซ้ำทุกวันไว้ในไฟล์เดียว **รันทีเดียวจบ และบอกได้ว่าสำเร็จหรือไม่** ผ่าน exit code',
  cap: 'สคริปต์ collect.sh มาจากในหน้า ชื่อโฟลเดอร์ ไฟล์ และแถว FAIL เป็นตัวอย่าง รูปแบบ datalog จริงถามพี่ที่หน้างาน',
  alt: 'โต๊ะที่มีเครื่องทดสอบ โฟลเดอร์ logs และโฟลเดอร์ของวันนี้ ไฟล์ถูกก๊อปข้ามไปเมื่อรันสคริปต์ พร้อมโค้ด terminal และตาราง exit code',
  view: [1040, 610],
  css: `
#scene .${NS}-pb{fill:#1d2328;stroke:#0d1013;stroke-width:1}
#scene .${NS}-pl{stroke:#3a434b;stroke-width:1}
#scene .${NS}-pt{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .${NS}-tl{font:500 13px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .${NS}-tl tspan{white-space:pre}
#scene .${NS}-s{fill:#f4c64e!important}#scene .${NS}-c{fill:#9fe3b5!important}#scene .${NS}-ln{fill:#6b7883!important}#scene .${NS}-y{fill:#f4c64e!important}
#scene .${NS}-pr{fill:#7fd39a!important}#scene .${NS}-err{fill:#ff8a8a!important}#scene .${NS}-tr{fill:#9aa7b3!important}#scene .${NS}-o{fill:#e8ecef!important}
#scene .${NS}-hi{fill:rgba(244,198,78,.2);stroke:#f4c64e;stroke-width:1}
#scene .${NS}-frame{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .${NS}-bt{font:500 13px var(--sans);fill:var(--ink)}
#scene .${NS}-bt.h{font-weight:700;font-size:13.5px}#scene .${NS}-bt.b{font-weight:700}#scene .${NS}-bt.sm{font-size:12px;fill:var(--ink2)}
#scene .${NS}-bt.mono{font-family:var(--mono);font-size:12.5px}#scene .${NS}-bt.m{font:700 14px var(--mono);fill:var(--ink2)}
#scene .${NS}-bt.big{font:700 30px var(--mono)}#scene .${NS}-bt.big2{font:700 18px var(--mono);fill:var(--ink2)}
#scene .${NS}-bt.ok{fill:var(--g)}#scene .${NS}-bt.bad{fill:var(--r)}#scene .${NS}-bt.may{fill:var(--yink)}#scene .${NS}-bt.bl{fill:var(--blue)}#scene .${NS}-bt.vio{fill:#7a4fc4}#scene .${NS}-bt.gr{fill:var(--ink2)}
#scene .${NS}-bx{fill:var(--soft);stroke:var(--line);stroke-width:1.6}
#scene .${NS}-bx.ok{fill:var(--gsoft);stroke:var(--g)}#scene .${NS}-bx.bad{fill:var(--rsoft);stroke:var(--r)}#scene .${NS}-bx.may{fill:var(--ysoft);stroke:var(--y)}#scene .${NS}-bx.bl{fill:var(--bsoft);stroke:var(--blue)}#scene .${NS}-bx.vio{fill:var(--soft);stroke:#7a4fc4}#scene .${NS}-bx.gr{stroke:var(--ink2)}
#scene .${NS}-bx.dim{opacity:.45}
#scene .${NS}-rr{fill:transparent}#scene .${NS}-rr.on{fill:var(--ysoft);stroke:var(--y);stroke-width:1.6}
#scene .${NS}-dk{fill:#1d2328}#scene .${NS}-dkt{font:500 12.5px var(--mono);fill:#e8ecef}#scene .${NS}-dkt.s{fill:#f4c64e}
#scene .${NS}-ar{stroke:var(--ink2);stroke-width:2}
#scene .${NS}-dot{fill:var(--y)}
#scene .${NS}-sel{fill:var(--ysoft);stroke:var(--y);stroke-width:2;stroke-dasharray:7 5;opacity:0;transition:opacity .25s}#scene .${NS}-sel.on{opacity:1}
#scene .${NS}-scr{fill:#0f1a14;stroke:#000;stroke-width:.6}
#scene .${NS}-sl{stroke:#7fd39a;stroke-width:1.6}
#scene .${NS}-key{fill:#4a4e54;stroke:#24272b;stroke-width:.4}
#scene .${NS}-led{fill:#3ad16b}
#scene .${NS}-flap{fill:#e7bd63;stroke:#a57b2c;stroke-width:.8}
#scene .${NS}-fl{stroke:#9aa0a6;stroke-width:1.2}#scene .${NS}-fl.bad{stroke:#d33}
#scene .${NS}-fn{font:700 10.5px var(--mono);fill:#2a2d31;paint-order:stroke;stroke:#fff;stroke-width:3px}
#scene .${NS}-dir{font:700 12.5px var(--mono);fill:var(--ink)}#scene .${NS}-dir.sm{font:600 12px var(--sans);fill:var(--ink2)}
.${NS}-pre{margin:8px 16px;padding:10px 12px;background:#1d2328;color:#e8ecef;font:500 13px/1.5 var(--mono);white-space:pre;overflow:auto;border-radius:6px}
.${NS}-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 16px 4px;font-size:14px}
.${NS}-row input[type=text]{height:36px;width:120px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--mono);padding:0 8px}
.${NS}-row select{height:36px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:500 14px var(--sans);padding:0 6px}
.${NS}-ck{display:flex;align-items:center;gap:8px;padding:6px 16px 0;font-size:14px}
.${NS}-mono{font-family:var(--mono)!important}
.${NS}-kvm>div:nth-child(odd){font-family:var(--mono);white-space:nowrap}
`,
  steps: [
    {t: 'ส่วนบนของสคริปต์และสั่งรัน',
      p: 'bash script คือไฟล์ที่รวมคำสั่ง Linux ไว้รันต่อกัน เช่นเก็บ log หรือก๊อปไฟล์ **ทุกสคริปต์ขึ้นต้นด้วย `#!/usr/bin/env bash` และ `set -euo pipefail`** ครั้งแรกต้องสั่ง `chmod +x` แล้วรันด้วย `./ชื่อ.sh` หลังทุกคำสั่ง `$?` จะเก็บ exit code ของคำสั่งล่าสุด',
      kv: [['`#!/usr/bin/env bash`', 'บรรทัดแรก ให้ bash เป็นคนรัน'], ['`$1` และ `:?`', '`$1` คือค่าแรกที่พิมพ์ตามหลังชื่อสคริปต์ ถ้าไม่ใส่มา `:?` จะพิมพ์ข้อความแล้วหยุด'], ['`$(...)`', 'เอาผลของคำสั่งมาใช้ เช่น `$(date +%F)` ได้วันที่'], ['`./`', 'ไฟล์ในโฟลเดอร์นี้']],
      mis: ['ไฟล์ที่แก้บน Windows มีท้ายบรรทัดแบบ CRLF **รันบน Linux แล้วพังแปลก ๆ**'],
      q: {q: 'รัน ./collect.sh logs แล้วพิมพ์ echo $? ได้ 0 แปลว่าอะไร', o: ['สคริปต์ทำงานสำเร็จ', 'สคริปต์ก๊อปไฟล์ได้ 0 ไฟล์', 'สคริปต์ยังไม่ได้รัน'], a: 0, w: '$? เก็บ exit code ของคำสั่งล่าสุด และ 0 แปลว่าสำเร็จ'},
      say: ['bash script คือไฟล์ที่รวมคำสั่ง Linux ที่เราพิมพ์ซ้ำทุกวันไว้ด้วยกัน รันทีเดียวจบ ตัวอย่างนี้คือสคริปต์ collect.sh ที่เก็บ datalog ของวันนี้ไปไว้ในโฟลเดอร์เดียว',
        'บรรทัดแรกขึ้นต้นด้วยเครื่องหมาย #! ตามด้วย /usr/bin/env bash บรรทัดนี้บอกเครื่องว่าให้ bash เป็นคนรันไฟล์นี้',
        'บรรทัดที่สอง set -euo pipefail สั่งให้สคริปต์หยุดทันทีเมื่อเจอปัญหา เราจะดูรายละเอียดในขั้นที่สาม',
        'บรรทัดที่สี่เก็บค่าแรกที่พิมพ์ตามหลังชื่อสคริปต์ไว้ในตัวแปร src ถ้าไม่ใส่ค่ามา เครื่องหมายโคลอนกับเครื่องหมายคำถามจะพิมพ์ข้อความ usage แล้วหยุด',
        'บรรทัดที่ห้าใช้ $(date +%F) เอาผลของคำสั่ง date มาเป็นชื่อโฟลเดอร์ปลายทาง จึงได้โฟลเดอร์ของวันที่ 2026-11-28 ดูโฟลเดอร์ด้านล่างในภาพ',
        'ก่อนรันครั้งแรก เราสั่ง chmod +x เพื่อให้สิทธิ์รันไฟล์นี้ และทำครั้งเดียวพอ',
        'จากนั้นรันด้วย ./collect.sh logs จุดกับทับข้างหน้าแปลว่าไฟล์ในโฟลเดอร์นี้ ดูไฟล์สองไฟล์ที่ถูกก๊อปไปโฟลเดอร์ของวันนี้',
        'หลังคำสั่งจบ เราพิมพ์ echo $? เพื่อดู exit code ของคำสั่งล่าสุด ได้ศูนย์แปลว่าสำเร็จ ถ้าลืมใส่ชื่อโฟลเดอร์ จะได้ข้อความ usage และ exit code เป็นหนึ่ง']},
    {t: 'ตัวแปร เครื่องหมายคำพูด และ exit code',
      p: 'ตั้งตัวแปรด้วย `SN=A123` โดย **ห้ามมีช่องว่างรอบเครื่องหมายเท่ากับ** single quote ไม่แปลงอะไรเลย ส่วน double quote แปลง `$` ให้ คำสั่งทุกตัวจบด้วยตัวเลขที่เรียกว่า exit code โดย 0 แปลว่าสำเร็จ และเลขอื่นแปลว่าพลาด',
      kv: [["`echo '$SN'`", 'ได้ `$SN` ตามตัว'], ['`echo "$SN"`', 'ได้ `A123`'], ['`echo "${SN}_log"`', 'ได้ `A123_log` เพราะวงเล็บปีกกาบอกว่าชื่อตัวแปรจบตรงไหน'], ['`if` และ `&&`', 'ดู exit code ไม่ได้ดูข้อความที่พิมพ์ออกจอ']],
      mis: ['เขียน `SN = A123` มีช่องว่าง bash จะคิดว่า `SN` เป็น **ชื่อคำสั่ง**', 'ไม่ใส่ฟันหนูรอบตัวแปร ค่าที่มีช่องว่างจะ **แตกเป็นหลายคำ**'],
      q: {q: 'ตั้ง SN=A123 แล้วสั่ง echo "${SN}_log" จะได้อะไร', o: ['$SN_log', 'A123_log', 'A123'], a: 1, w: 'double quote แปลง $ ให้ และวงเล็บปีกกาบอกว่าชื่อตัวแปรคือ SN จึงได้ A123 ตามด้วย _log'},
      say: ['ตั้งตัวแปรด้วยการเขียนชื่อ เครื่องหมายเท่ากับ แล้วตามด้วยค่า เช่น SN=A123 และห้ามมีช่องว่างรอบเครื่องหมายเท่ากับ',
        'ถ้าใส่ใน single quote bash จะไม่แปลงอะไรเลย สั่ง echo แล้วจึงได้ $SN ออกมาตามตัว',
        'ถ้าใส่ใน double quote bash จะแปลงเครื่องหมาย $ เป็นค่าของตัวแปร จึงได้ A123',
        'ถ้าจะต่อข้อความหลังชื่อตัวแปร ให้ใส่วงเล็บปีกกาบอกว่าชื่อจบตรงไหน จึงได้ A123_log ถ้าไม่ใส่ bash จะหาตัวแปรชื่อ SN_log ซึ่งไม่มี และ set -u จะถือว่าเป็น error',
        'ถ้าเผลอเขียน SN เว้นวรรค เท่ากับ เว้นวรรค A123 bash จะคิดว่า SN เป็นชื่อคำสั่ง แล้วตอบว่าหาคำสั่งไม่เจอ',
        'คำสั่งทุกตัวจบด้วยตัวเลขที่เรียกว่า exit code ศูนย์แปลว่าสำเร็จ ส่วนหนึ่งถึงหนึ่งร้อยยี่สิบห้าแปลว่าพลาด และความหมายแล้วแต่โปรแกรม',
        'หนึ่งร้อยยี่สิบหกแปลว่าเจอไฟล์แต่ไม่มีสิทธิ์รัน หนึ่งร้อยยี่สิบเจ็ดแปลว่าหาคำสั่งไม่เจอ และหนึ่งร้อยยี่สิบแปดบวก N แปลว่าถูกสัญญาณหมายเลข N หยุด',
        'คำสั่ง if และเครื่องหมาย && ดูตัวเลขนี้ ไม่ได้ดูข้อความที่พิมพ์ออกจอ สคริปต์ของเราจึงควรจบด้วย exit 1 เมื่อทำงานไม่สำเร็จ']},
    {t: 'set -euo pipefail และ grep ที่หาไม่เจอ',
      p: '`-e` หยุดสคริปต์เมื่อคำสั่งพลาด `-u` ถือว่าการใช้ตัวแปรที่ไม่ได้ตั้งเป็น error และ `-o pipefail` นับท่อ `a | b` ว่าพลาดถ้าตัวไหนพลาด ระวังว่า **grep ที่หาไม่เจอก็ได้ exit code 1** สคริปต์จึงหยุดเงียบ ๆ ถ้าไม่ต่อท้ายด้วย `|| true`',
      kv: [['`-e` ไม่หยุดเมื่อ', 'พลาดในเงื่อนไข `if` `while` `until` ใน `&&` `||` ที่ไม่ใช่ตัวท้าย ในท่อที่ไม่ใช่ตัวท้าย หรือมี `!` นำหน้า'], ['ไม่มี pipefail', 'ท่อได้ exit code ของคำสั่งตัวท้าย'], ['มี pipefail', 'ตัวไหนในท่อพลาด ท่อก็พลาด'], ['`|| true`', 'ไม่เจอก็ได้ 0 แล้วทำงานต่อ']],
      mis: ['`grep` ที่หาไม่เจอให้ exit code 1 พอมี `set -e` กับ `pipefail` สคริปต์ **หยุดเงียบ ๆ** ให้ต่อท้าย `|| true`'],
      q: {q: 'ท่อ cat a.log | grep FAIL | wc -l ตอนไม่มีไฟล์ a.log และไม่ได้ตั้ง pipefail จะได้ exit code เท่าไร', o: ['0 เพราะดูแค่คำสั่งตัวท้าย', '1', '127'], a: 0, w: 'ไม่มี pipefail ท่อได้ exit code ของ wc ซึ่งสำเร็จ จึงได้ 0 ทั้งที่ cat หาไฟล์ไม่เจอ'},
      say: ['บรรทัด set -euo pipefail มีสามตัวเลือก ตัวแรกคือ -e ซึ่งหยุดสคริปต์ทันทีเมื่อคำสั่งพลาด',
        'ตัวที่สองคือ -u ซึ่งถือว่าการใช้ตัวแปรที่ยังไม่ได้ตั้งค่าเป็น error',
        'ตัวที่สามคือ -o pipefail ลองดูท่อคำสั่ง cat a.log ส่งต่อให้ grep FAIL แล้วส่งต่อให้ wc -l ในตอนที่ไม่มีไฟล์ a.log',
        'cat หาไฟล์ไม่เจอจึงได้หนึ่ง grep ไม่เจอคำว่า FAIL จึงได้หนึ่ง แต่ wc นับได้ศูนย์บรรทัดและสำเร็จ ถ้าไม่มี pipefail ท่อทั้งท่อจึงได้ศูนย์และดูเหมือนสำเร็จ',
        'ถ้ามี pipefail ท่อจะได้หนึ่งเพราะมีตัวที่พลาด และสคริปต์ที่มี -e ก็จะหยุด',
        'ระวังว่า -e ไม่หยุดเมื่อคำสั่งพลาดในเงื่อนไขของ if while หรือ until ใน && หรือ || ที่ไม่ใช่ตัวท้าย ในท่อที่ไม่ใช่ตัวท้าย หรือมีเครื่องหมาย ! นำหน้า เช่นบรรทัด [[ -e ]] || continue ในสคริปต์ของเรา',
        'จุดที่พลาดบ่อยคือ grep ที่หาไม่เจอให้ exit code หนึ่ง ถ้าทุกไฟล์ไม่มีแถว FAIL และเราลืม || true สคริปต์จะหยุดเงียบ ๆ โดยไม่พิมพ์อะไรเลย',
        'วิธีแก้คือต่อท้ายด้วย || true เหมือนในบรรทัดที่ยี่สิบ ถ้าไม่เจอก็จะได้ศูนย์แถว และสคริปต์ทำงานต่อจนจบ']},
    {t: 'for วนทีละไฟล์ และไล่ดูด้วย bash -x',
      p: '`for f in "$src"/*.csv; do ... done` ทำคำสั่งข้างในหนึ่งรอบต่อหนึ่งไฟล์ เพราะ bash ขยาย `*` เป็นชื่อไฟล์จริง ถ้าไม่มีไฟล์ตรงเลย `*` จะไม่ถูกขยาย จึงต้องมี `[[ -e ]]` เช็ก และ **ถ้าสคริปต์ทำงานไม่ตรงที่คิด ให้รันด้วย `bash -x`** ซึ่งพิมพ์ทุกคำสั่งก่อนรัน',
      kv: [['`"$src"/*.csv`', 'bash ขยายเป็น `logs/a.csv logs/b.csv`'], ['`$((count + 1))`', 'คิดเลข'], ['`echo ... >&2`', 'ส่งข้อความ error ไปที่ stderr'], ['`+` ใน bash -x', 'บรรทัดที่รันจริง ตัวแปรแทนค่าแล้ว']],
      mis: ['ไม่ใส่ฟันหนูรอบ `$f` ชื่อไฟล์มีช่องว่างแล้ว **แตกเป็นหลายไฟล์**'],
      q: {q: 'โฟลเดอร์ empty ไม่มีไฟล์ .csv เลย รัน ./collect.sh empty จะเกิดอะไร', o: ['สคริปต์ก๊อปไฟล์ชื่อ *.csv', 'พิมพ์ no CSV in empty ไปที่ stderr แล้วจบด้วย exit 1', 'สคริปต์ค้าง'], a: 1, w: 'ไม่มีไฟล์ตรง * จึงไม่ถูกขยาย [[ -e ]] ข้ามไป count เป็น 0 สคริปต์จึงพิมพ์ข้อความ error แล้ว exit 1'},
      say: ['ส่วนกลางของสคริปต์คือ for ซึ่งทำคำสั่งข้างในหนึ่งรอบต่อหนึ่งชื่อไฟล์',
        'bash ขยายเครื่องหมายดอกจันเป็นชื่อไฟล์จริงในโฟลเดอร์ logs จึงได้ a.csv กับ b.csv และวนสองรอบ',
        'ในแต่ละรอบ บรรทัด [[ -e ]] เช็กว่ามีไฟล์จริง แล้ว cp ก๊อปไฟล์ไปโฟลเดอร์ของวันนี้ และ count เพิ่มขึ้นทีละหนึ่งด้วยวงเล็บสองชั้นที่ใช้คิดเลข',
        'เราสั่งรันรอบนี้ด้วย bash -x ซึ่งพิมพ์ทุกคำสั่งก่อนรัน บรรทัดที่ขึ้นต้นด้วยเครื่องหมายบวกคือคำสั่งที่รันจริงหลังแทนค่าตัวแปรแล้ว',
        'ถ้าโฟลเดอร์ไม่มีไฟล์ .csv เลย ดอกจันจะไม่ถูกขยาย บรรทัด [[ -e ]] จึงข้ามไป แล้วสคริปต์พิมพ์ no CSV in empty และจบด้วย exit 1',
        'ทีนี้ใส่ไฟล์ชื่อ day 1.csv ที่มีช่องว่างลงไป ถ้าเขียน cp โดยไม่มีฟันหนูรอบ $f ชื่อไฟล์จะแตกเป็นสองคำ cp จึงหาไฟล์ไม่เจอและสคริปต์หยุด',
        'เมื่อใส่ฟันหนูรอบ $f ชื่อไฟล์ที่มีช่องว่างก็ยังเป็นชื่อเดียว และสคริปต์ก๊อปได้ครบทั้งสามไฟล์',
        'สรุปคือขึ้นต้นด้วย #!/usr/bin/env bash และ set -euo pipefail ใส่ฟันหนูรอบตัวแปร แล้วจบด้วย exit 1 เมื่อทำงานไม่สำเร็จ']}
  ],
  draw(api) {
    I = api.iso(24, 105, 91); P0 = I.P(0, 0, 0);
    let s = sceneSVG();
    s += `<rect class="${NS}-frame" x="${BD.x}" y="${BD.y}" width="${BD.w}" height="${BD.h}" rx="7"/><g id="${NS}-bd"></g>`;
    s += paneSVG('code', 372, 10, 658, 364, 'collect.sh', 16, 13);
    s += paneSVG('term', 372, 384, 658, 218, 'terminal', 17, 13);
    return s;
  },
  before(api, k) {
    G.cu++; api.chip(null); hl(api, []);
    FS.logs = FILES0(); FS.col = []; drawFiles(api);
    paneSet(api, 'code', codeLines()); paneSet(api, 'term', []);
    B = {mode: k === 2 ? 'opt' : k === 3 ? 'loop' : k === 1 ? 'quote' : 'rc', rc: null, cmd: '', rows: [], hi: -1, pipe: null, loop: {src: 'logs', files: [], cur: -1, count: 0}, opt: -1};
    bdDraw(api); cardB(api, k);
  },
  step(api, k) { api.A.onclick = api.A.oninput = api.A.onchange = null; CARDS[k](api); },
  async play(api, k) { api.pan(700); await ambient(api); },
  cue(api, k, i) {
    G.cu++;
    if (k === 'lab') {
      if (i === 0) { hl(api, ['logs']); api.chip(...CH, 'logs/ มี a.csv กับ b.csv (ตัวอย่าง)'); }
      if (i === 1) { paneHi(api, 'code', 3); api.chip(...CH, 'ตั้งค่าในการ์ด แล้วกด รัน'); }
      if (i === 2) { showRC(api, null, ''); api.chip(...CH, 'ดู $? ทางซ้ายล่างทุกครั้ง', 'may'); }
      if (i === 3) { hl(api, ['logs', 'col']); api.chip(...CH, 'ทำให้ครบทุกข้อในรายการทางขวา'); }
      fire((async () => { let last = 0; await api.tween(5000, (e, k2) => { frame(api, (k2 - last) * 5000); last = k2; }); })());
      return;
    }
    CUE[k]?.[i]?.(api);
  },
  lab: {
    name: 'รัน collect.sh', run: 'รัน',
    say: ['ห้องนี้ให้รันสคริปต์ collect.sh จากในหน้ากับโฟลเดอร์ logs ที่มีไฟล์ตัวอย่างอยู่สองไฟล์',
      'ในการ์ดด้านล่าง เลือกโฟลเดอร์ที่จะรัน เลือกไฟล์ และแก้สคริปต์ได้ เช่นเอาฟันหนูรอบ $f ออก หรือเอา || true ออก แล้วกดปุ่มรัน',
      'ทุกครั้งที่รันจบ ให้ดูเลข exit code ทางซ้ายล่าง ศูนย์แปลว่าสำเร็จ เลขอื่นแปลว่าพลาด',
      'ลองทำให้ครบทุกข้อในรายการทางขวา แล้วสังเกตว่าแต่ละแบบได้ exit code เท่าไร'],
    enter(api) {
      G.cu++; api.A.onclick = api.A.oninput = api.A.onchange = null; api.chip(null); hl(api, []);
      FS.logs = labFiles().sort((a, b) => a.name < b.name ? -1 : 1); FS.col = []; drawFiles(api);
      paneSet(api, 'code', codeLines(labCode())); paneSet(api, 'term', []);
      B = {...B, mode: 'rc', rc: null, cmd: '', hi: -1}; bdDraw(api);
      TDXres = v => v ? api.res('ทำแล้ว', 'ok') : api.res('ยัง', '');
      labCard(api); api.side(labSide());
      api.cardB('ผลการรัน', '', '<p class="defnote" style="margin:14px 16px">กด รัน แล้วผลจะขึ้นที่นี่</p>');
    },
    async go(api) {
      await labGo(api);
      const c = G.cu;
      fire((async () => { for (let n = 0; n < 40 && c === G.cu && api.q(`#${NS}-bd`); n++) { let last = 0; await api.tween(1600, (e, k) => { frame(api, (k - last) * 1600); last = k; }); } })());
    }
  }
});
}
