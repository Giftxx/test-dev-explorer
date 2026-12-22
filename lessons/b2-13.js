/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 13 Git ขั้นต้น
   Facts: TestBench/handbook/summary2/p13_git.py (4 areas, day-one commands, commit/branch/HEAD graph with a1f3c09 and
   7eb8958, git status and git diff outputs, commit message good/bad, the one-day workflow, merge conflict markers
   and git merge --abort, .gitignore with *.log datalog/ __pycache__/ secrets.ini and git rm --cached, พลาดบ่อย box).
   Real computation: a small Git model runs every command for real: status compares working tree, staging and HEAD;
   diff builds the hunk header and -/+ lines from the two versions; commit adds a node to the graph with the file stat;
   push/pull compare commit ancestry (fast-forward, rejected, new branch); merge does a 3-way compare per line and
   writes conflict markers; check-ignore matches the .gitignore patterns. Hashes after 7eb8958, the url, file contents
   and the teammate commit are samples. Output headers that the page trims are trimmed here too. */
{
const E = TDX.api.esc;
const quiet = p => Promise.resolve(p).catch(e => { if (e !== 'stop' && e !== 'cut') console.error(e); });
const talking = () => !!document.querySelector('#teach li.now');
const G = {cu: 0};
const cut = tok => { if (tok !== G.cu) throw 'cut'; };
const run = (api, fn) => { const tok = ++G.cu; return quiet(fn(tok)); };
const URL_ = 'https://git.example.com/td/fct.git';

/* ---------- layout ---------- */
let I;
const TM = {x: 540, y: 8, w: 490, lh: 17.4, n: 16};
const GP = {x: 10, y: 342, w: 600, h: 260};
const FP = {x: 620, y: 342, w: 410, lh: 19, n: 11};
const ZD = 2.4, ZS = 2.2;                                  // zone offset step and platform size (iso units)
const ZN = [['โฟลเดอร์งาน', 'working tree'], ['จุดพัก', 'staging'], ['ประวัติในเครื่อง', 'local repo'], ['เซิร์ฟเวอร์', 'remote']];
const zo = i => [ZD * i, -ZD * i];

/* ---------- a small, real Git model ---------- */
const HASH = ['a1f3c09', '7eb8958', 'c41d2a7', '5be90f3', 'e2a7c18', '93f0b6d', '0d8e4a2', 'b7c3f51', '4f19e8a', 'd82a6c0', '6e0b9d4', 'f3a51c7', '2c8d6b1', '8a4e0f2'];
const FCT0 = ['import csv', 'import time', '', 'PSU_TIMEOUT = 3  # s', 'STEP = "VOUT_3V3"'];
const LIM0 = ['step,low,high', 'VOUT_3V3,3.20,3.40'];
const cp = o => JSON.parse(JSON.stringify(o));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let R;
function repo() {
  R = {C: {}, hp: 0, work: {}, index: {}, br: {}, head: 'main', remote: {}, up: {}, local: [], ignore: [], merging: null, log: []};
  return R;
}
function mk(msg, tree, parents, lane, local = true) {
  const id = HASH[R.hp++ % HASH.length];
  R.C[id] = {id, msg, tree: cp(tree), parents, lane, col: local ? R.local.length : -1};
  if (local) R.local.push(id);
  return id;
}
function adopt(id) { const c = R.C[id]; if (R.local.includes(id)) return; for (const p of c.parents) adopt(p); c.col = R.local.length; R.local.push(id); }
const tip = (b = R.head) => R.br[b];
const htree = () => R.C[tip()]?.tree || {};
function anc(a, b) { // is a an ancestor of (or equal to) b
  const seen = new Set(), st = [b];
  while (st.length) { const x = st.pop(); if (x === a) return true; if (seen.has(x)) continue; seen.add(x); st.push(...(R.C[x]?.parents || [])); }
  return false;
}
function base(a, b) { const A = new Set(); const st = [a]; while (st.length) { const x = st.pop(); if (A.has(x)) continue; A.add(x); st.push(...R.C[x].parents); } const q = [b]; const s2 = new Set(); while (q.length) { const x = q.shift(); if (A.has(x)) return x; if (s2.has(x)) continue; s2.add(x); q.push(...R.C[x].parents); } return null; }
function ignored(path) {
  const parts = path.split('/'), name = parts[parts.length - 1];
  for (let i = 0; i < R.ignore.length; i++) {
    const p = R.ignore[i];
    if (!p || p.startsWith('#')) continue;
    if (p.endsWith('/')) { if (parts.slice(0, -1).includes(p.slice(0, -1))) return [i + 1, p]; continue; }
    const re = new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
    if (re.test(name)) return [i + 1, p];
  }
  return null;
}
function status() {
  const H = htree(), st = {staged: [], mod: [], un: []};
  for (const n of Object.keys({...H, ...R.index}).sort()) if (R.index[n] && !eq(R.index[n], H[n])) st.staged.push([H[n] ? 'modified' : 'new file', n]);
  for (const n of Object.keys(R.index).sort()) if (R.work[n] && !eq(R.work[n], R.index[n])) st.mod.push(n);
  const un = new Set();
  for (const n of Object.keys(R.work).sort()) if (!R.index[n] && !ignored(n)) un.add(n.includes('/') ? n.split('/')[0] + '/' : n);
  st.un = [...un];
  return st;
}
function statusOut() {
  const s = status(), o = [`On branch ${R.head}`];
  if (R.merging) o.push({t: 'You have unmerged paths.', c: 'e'});
  if (s.staged.length) { o.push('Changes to be committed:'); s.staged.forEach(([k, n]) => o.push({t: `    ${(k + ':').padEnd(12)}${n}`, c: 'g'})); }
  if (s.mod.length) { o.push('Changes not staged for commit:'); s.mod.forEach(n => o.push({t: `    modified:   ${n}`, c: 'e'})); }
  if (s.un.length) { o.push('Untracked files:'); s.un.forEach(n => o.push({t: `    ${n}`, c: 'e'})); }
  if (!s.staged.length && !s.mod.length && !s.un.length) o.push({t: 'nothing to commit, working tree clean', c: 'o'});
  return o;
}
function hunk(a = [], b = []) { // one changed region, 3 lines of context, like git diff
  let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
  const s = Math.max(0, p - 3), eA = Math.min(a.length, a.length - q + 3), nA = eA - s, nB = nA + b.length - a.length;
  const rng = (st, n) => n === 1 ? `${st}` : `${n ? st : st - 1},${n}`;
  const out = [{t: `@@ -${rng(s + 1, nA)} +${rng(s + 1, nB)} @@`, c: 'b'}];
  a.slice(s, p).forEach(l => out.push({t: ' ' + l, c: 'o'}));
  a.slice(p, a.length - q).forEach(l => out.push({t: '-' + l, c: 'e'}));
  b.slice(p, b.length - q).forEach(l => out.push({t: '+' + l, c: 'g'}));
  a.slice(a.length - q, eA).forEach(l => out.push({t: ' ' + l, c: 'o'}));
  return {out, ins: b.length - q - p, del: a.length - q - p};
}
function diffOut(from, to, names) {
  const o = [];
  for (const n of names) { if (eq(from[n], to[n]) || !to[n]) continue; if (names.length > 1) o.push({t: `diff --git a/${n} b/${n}`, c: 'w'}); o.push(...hunk(from[n] || [], to[n]).out); }
  return o;
}
function stat(from, to) {
  const ch = Object.keys(to).filter(n => !eq(from[n], to[n])).sort();
  if (!ch.length) return [];
  const w = Math.max(...ch.map(n => n.length)); let I = 0, D = 0;
  const o = ch.map(n => { const h = hunk(from[n] || [], to[n]); I += h.ins; D += h.del; return {t: ` ${n.padEnd(w)} | ${h.ins + h.del} ${'+'.repeat(h.ins)}${'-'.repeat(h.del)}`, c: 'o'}; });
  const pl = (k, s) => `${k} ${s}${k === 1 ? '' : 's'}`;
  o.push({t: ` ${pl(ch.length, 'file')} changed${I ? ', ' + (I === 1 ? '1 insertion(+)' : I + ' insertions(+)') : ''}${D ? ', ' + (D === 1 ? '1 deletion(-)' : D + ' deletions(-)') : ''}`, c: 'o'});
  ch.filter(n => !from[n]).forEach(n => o.push({t: ` create mode 100644 ${n}`, c: 'o'}));
  return o;
}
const G_ = {
  add(names) {
    const list = names === '.' ? Object.keys(R.work).filter(n => !ignored(n)) : names;
    for (const n of list) if (R.work[n]) R.index[n] = cp(R.work[n]);
    if (R.merging && !Object.values(R.work).some(l => l.some(x => x.startsWith('<<<<<<<')))) R.merging = {...R.merging, solved: true};
    return {out: [], list};
  },
  commit(msg) {
    const s = status();
    if (!s.staged.length && !(R.merging && R.merging.solved)) return {out: [{t: s.mod.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing to commit, working tree clean', c: 'e'}]};
    const H = htree(), parents = R.merging ? [tip(), R.merging.id] : [tip()];
    const id = mk(R.merging ? `Merge branch '${R.merging.name}'` : msg, R.index, parents, R.head === 'main' ? 0 : 1);
    R.br[R.head] = id; R.merging = null;
    return {id, out: [`[${R.head} ${id}] ${R.C[id].msg}`, ...stat(H, R.index)]};
  },
  switchC(name) { R.br[name] = tip(); R.head = name; return {out: [`Switched to a new branch '${name}'`]}; },
  switch(name) { const old = htree(); R.head = name; const T = htree(); for (const n of Object.keys(T)) if (eq(R.work[n], old[n])) { R.work[n] = cp(T[n]); R.index[n] = cp(T[n]); } return {out: [`Switched to branch '${name}'`]}; },
  merge(name, theirsId) {
    const ours = tip(), theirs = theirsId || tip(name);
    if (anc(theirs, ours)) return {out: ['Already up to date.']};
    const B = R.C[base(ours, theirs)].tree, O = R.C[ours].tree, T = R.C[theirs].tree;
    if (anc(ours, theirs)) { const H = htree(); R.br[R.head] = theirs; adopt(theirs); for (const n of Object.keys(T)) { R.work[n] = cp(T[n]); R.index[n] = cp(T[n]); } return {ff: true, out: [`Updating ${ours}..${theirs}`, 'Fast-forward', ...stat(H, T)]}; }
    const M = {}, bad = [];
    for (const n of Object.keys({...O, ...T})) {
      const b = B[n] || [], o = O[n] || [], t = T[n] || [];
      if (eq(o, t) || eq(t, b)) { M[n] = o; continue; }
      if (eq(o, b)) { M[n] = t; continue; }
      const L = []; let clash = false;
      for (let i = 0; i < Math.max(o.length, t.length); i++) {
        const x = o[i], y = t[i], z = b[i];
        if (x === y || y === z) L.push(x); else if (x === z) L.push(y);
        else { clash = true; L.push('<<<<<<< HEAD', x, '=======', y, `>>>>>>> ${name}`); }
      }
      M[n] = L; if (clash) bad.push(n);
    }
    adopt(theirs);
    if (bad.length) {
      for (const n of Object.keys(M)) R.work[n] = M[n];
      for (const n of Object.keys(M)) if (!bad.includes(n)) R.index[n] = cp(M[n]);
      R.merging = {name, id: theirs, ours: cp(O), solved: false};
      return {conflict: bad, out: bad.flatMap(n => [`Auto-merging ${n}`, {t: `CONFLICT (content): Merge conflict in ${n}`, c: 'e'}]).concat([{t: 'Automatic merge failed; fix conflicts and then commit the result.', c: 'e'}])};
    }
    for (const n of Object.keys(M)) { R.work[n] = cp(M[n]); R.index[n] = cp(M[n]); }
    R.merging = {name, id: theirs, solved: true};
    const r = G_.commit();
    return {id: r.id, out: ["Merge made by the 'ort' strategy.", ...stat(O, M)]};
  },
  abort() { if (!R.merging) return {out: [{t: 'fatal: There is no merge to abort (MERGE_HEAD missing).', c: 'e'}]}; const O = R.merging.ours; for (const n of Object.keys(O)) { R.work[n] = cp(O[n]); R.index[n] = cp(O[n]); } R.merging = null; return {out: []}; },
  push(newUp) {
    const b = R.head, mine = tip(), up = R.up[b] || (newUp && b);
    if (!up) return {out: [{t: `fatal: The current branch ${b} has no upstream branch.`, c: 'e'}]};
    const theirs = R.remote[up];
    if (theirs === mine) return {out: ['Everything up-to-date']};
    if (theirs && !anc(theirs, mine)) return {rej: true, out: [`To ${URL_}`, {t: ` ! [rejected]        ${b} -> ${up} (fetch first)`, c: 'e'}, {t: `error: failed to push some refs to '${URL_}'`, c: 'e'}]};
    R.remote[up] = mine; const o = [`To ${URL_}`, theirs ? `   ${theirs}..${mine}  ${b} -> ${up}` : ` * [new branch]      ${b} -> ${up}`];
    if (newUp) { R.up[b] = up; o.push(`branch '${b}' set up to track 'origin/${up}'.`); }
    return {ok: true, out: o};
  },
  pull() {
    const up = R.up[R.head];
    if (!up) return {out: [{t: 'There is no tracking information for the current branch.', c: 'e'}]};
    const theirs = R.remote[up], mine = tip();
    if (!theirs || anc(theirs, mine)) return {out: ['Already up to date.']};
    const r = G_.merge('origin/' + up, theirs);
    return {...r, out: [`From ${URL_.replace(/\.git$/, '')}`, `   ${mine}..${theirs}  ${up.padEnd(10)} -> origin/${up}`, ...r.out]};
  }
};

/* ---------- flat panels ---------- */
function fmt(t) {
  let pre = '', m = /^(\$ )/.exec(t);
  if (m) { pre = `<tspan class="p">$ </tspan>`; t = t.slice(2); }
  let cm = '', ci = t.search(/\s#\s/);
  if (pre && ci >= 0) { cm = `<tspan class="c">${E(t.slice(ci))}</tspan>`; t = t.slice(0, ci); }
  const body = t.split(/("[^"]*")/).map((s, i) => i % 2 ? `<tspan class="s">${E(s)}</tspan>` : E(s)).join('');
  return pre + body + cm;
}
const norm = ls => ls.map(l => typeof l === 'string' ? {t: l} : l);
function mkPanel(pfx, P) {
  const st = {L: [], hl: [-1, -1], tok: 0}, W = Math.floor((P.w - 24) / 8.15);
  const wrap = ls => norm(ls).flatMap(l => { if (l.t.length <= W) return [l]; const o = []; for (let i = 0; i < l.t.length; i += W) o.push({...l, t: l.t.slice(i, i + W)}); return o; });
  const render = api => {
    for (let i = 0; i < P.n; i++) { const e = api.q(`#${pfx}${i}`); if (!e) return; const l = st.L[i]; e.innerHTML = l ? (l.c ? E(l.t) : fmt(l.t)) : ''; e.setAttribute('class', 'x13-cl ' + (l?.c || '')); }
    const h = api.q(`#${pfx}hl`); const [a, b] = st.hl; h.style.opacity = a < 0 ? 0 : 1;
    if (a >= 0) { h.setAttribute('y', (P.y + 28 + a * P.lh).toFixed(1)); h.setAttribute('height', ((b - a + 1) * P.lh).toFixed(1)); }
  };
  return {
    st,
    set(api, title, lines, hl = -1) { st.tok++; st.L = wrap(lines).slice(-P.n); st.hl = Array.isArray(hl) ? hl : [hl, hl]; if (title != null) api.q(`#${pfx}t`).textContent = title; render(api); },
    hi(api, a, b = a, cls = '') { st.hl = [a, b]; api.q(`#${pfx}hl`).setAttribute('class', 'x13-hl2 ' + cls); render(api); },
    async type(api, lines, fast) {
      const tok = ++st.tok;
      for (const l of wrap(lines)) {
        if (st.L.length && st.L[st.L.length - 1].t === '$ ' && /^\$ /.test(l.t)) st.L.pop();
        if (st.L.length >= P.n) { st.L.shift(); if (st.hl[0] >= 0) st.hl = [st.hl[0] - 1, st.hl[1] - 1]; }
        st.L.push({t: '', c: l.c}); const k = st.L.length - 1;
        const step = l.c ? l.t.length || 1 : 3;
        for (let j = step; j < l.t.length + step; j += step) { if (tok !== st.tok) return; st.L[k].t = l.t.slice(0, j); render(api); await api.sleep(l.c ? (fast ? 30 : 90) : 22); }
        if (!l.t.length) render(api);
      }
    },
    draw(light) {
      let s = `<rect class="x13-pan" x="${P.x}" y="${P.y}" width="${P.w}" height="${P.n * P.lh + 36}" rx="6"/><text class="x13-pt" id="${pfx}t" x="${P.x + 12}" y="${P.y + 18}"></text>`;
      s += `<rect class="x13-hl2" id="${pfx}hl" x="${P.x + 4}" y="${P.y + 28}" width="${P.w - 8}" height="${P.lh}" rx="3" style="opacity:0"/>`;
      for (let i = 0; i < P.n; i++) s += `<text class="x13-cl" id="${pfx}${i}" x="${P.x + 12}" y="${P.y + 41 + i * P.lh}"></text>`;
      return s;
    }
  };
}
const TERM = mkPanel('x13t', TM), FILE = mkPanel('x13f', FP);
const sh = async (api, cmd, out, fast) => { await TERM.type(api, ['$ ' + cmd]); if (out?.length) await TERM.type(api, out, fast); };
const showFile = (api, n, title) => FILE.set(api, title || n, (R.work[n] || []).map(l => ({t: l, c: l.startsWith('<<<<<<<') ? 'e' : l.startsWith('=======') ? 'y' : l.startsWith('>>>>>>>') ? 'b' : 'w'})));

/* ---------- scene: zones, sheets, graph ---------- */
const FCOL = {'fct.py': '#3b6fd8', 'limits.csv': '#d39a12', 'notes.txt': '#8a8f96', 'secrets.ini': '#c62828', 'datalog/run_0001.csv': '#7a4fc0', 'run.log': '#5f6b76', '.gitignore': '#2e8b57'};
const short = n => n.startsWith('datalog/') ? 'datalog/' : n;
function zoneLists(api) {
  const s = status(), Lw = Object.keys(R.work).sort(), modS = new Set(s.mod), stg = new Set(s.staged.map(x => x[1]));
  const rows = [[], [], [], []];
  for (const n of Lw) {
    const ig = ignored(n), tracked = !!R.index[n] || !!htree()[n];
    const st = ig ? 'ig' : !tracked ? 'un' : modS.has(n) ? 'mod' : stg.has(n) ? 'stg' : 'ok';
    if (!rows[0].some(r => r.n === short(n))) rows[0].push({n: short(n), c: st, f: FCOL[n] || '#777'});
  }
  for (const [, n] of s.staged) rows[1].push({n: short(n), c: 'stg', f: FCOL[n] || '#777'});
  R.local.slice(-3).reverse().forEach(id => rows[2].push({n: id + (id === tip() ? ' ←HEAD' : ''), c: 'cm', f: R.C[id].lane ? '#d39a12' : '#3b6fd8'}));
  Object.entries(R.remote).forEach(([b, id]) => rows[3].push({n: `${b} ${id}`, c: 'rm', f: '#7a4fc0'}));
  rows.forEach((L, z) => {
    const g = api.q('#x13zl' + z); if (!g) return;
    const [cx] = I.P(zo(z)[0] + ZS, zo(z)[1] + ZS, 0);
    const hw = z === 3 ? 70 : 58, lx = cx - 58;
    g.innerHTML = L.slice(0, 4).map((r, i) => `<g class="x13-fr ${r.c}"><rect x="${lx.toFixed(1)}" y="${198 + i * 19}" width="${2 * hw}" height="17" rx="3"/><circle cx="${(lx + 9).toFixed(1)}" cy="${206.5 + i * 19}" r="3.6" style="fill:${r.f}"/><text x="${(lx + 17).toFixed(1)}" y="${211 + i * 19}">${E(r.n)}</text></g>`).join('') + (L.length > 4 ? `<text class="x13-more" x="${cx.toFixed(1)}" y="${290}" text-anchor="middle">และอีก ${L.length - 4}</text>` : '') + (!L.length ? `<text class="x13-more" x="${cx.toFixed(1)}" y="${211}" text-anchor="middle">(ว่าง)</text>` : '');
    // piles of paper on the platform
    const pile = api.q('#x13pile' + z); if (pile) pile.innerHTML = L.slice(0, 4).map((r, i) => sheetSvg(z, i, r.f, r.c)).join('');
  });
}
function sheetAt(z, i) { const [x0, y0] = zo(z); return z === 0 ? [x0 + .25 + i * .32, y0 + 1.05 + i * .05, .36] : z === 1 ? [x0 + .55 + i * .12, y0 + .75 + i * .1, .5 + i * .04] : z === 2 ? [x0 + .5, y0 + 1.75, .5 + i * .28] : [x0 + .9, y0 + 1.82, .55 + i * .3]; }
function paper(c, w = .8, d = .95) { const o = I.P(0, 0, 0); const q = (x, y) => I.P(x, y, 0).map((v, k) => (v - o[k]).toFixed(1)).join(','); return `<polygon class="x13-paper" points="${q(0, 0)} ${q(w, 0)} ${q(w, d)} ${q(0, d)}"/><polygon points="${q(0, 0)} ${q(w, 0)} ${q(w, .22)} ${q(0, .22)}" style="fill:${c}"/>`; }
function sheetSvg(z, i, col, c) {
  const [x, y, zz] = sheetAt(z, i), [a, b] = I.P(x, y, zz);
  if (z >= 2) return `<g transform="translate(${a.toFixed(1)},${b.toFixed(1)})"><rect class="x13-chipc" x="-3" y="-5" width="${z === 2 ? 30 : 22}" height="7" rx="1.5" style="fill:${col}"/></g>`;
  return `<g class="${c}" transform="translate(${a.toFixed(1)},${b.toFixed(1)})">${paper(col)}</g>`;
}
async function fly(api, z0, z1, col, ms = 1000) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = paper(col); g.setAttribute('class', 'x13-fly');
  api.q('#x13flyL').appendChild(g);
  const p0 = sheetAt(z0, 0), p1 = sheetAt(z1, 0), up = p => [p[0], p[1], p[2] + 2.2];
  const pts = [p0, up(p0), up(p1), p1].map(p => I.P(...p));
  try { await api.along(g, pts, ms); } finally { g.remove(); }
}
// commit graph
let gOff = 0;
function graph(api, fresh) {
  const ids = R.local, laneY = l => GP.y + (l ? 190 : 122), X0 = GP.x + 56, DX = 70;
  gOff = Math.max(0, ids.length - 8);
  const X = id => X0 + (R.C[id].col - gOff) * DX;
  let s = '';
  for (const id of ids) for (const p of R.C[id].parents) {
    if (!R.C[p] || R.C[p].col < 0) continue;
    const x1 = X(p), y1 = laneY(R.C[p].lane), x2 = X(id), y2 = laneY(R.C[id].lane), col = R.C[id].lane || R.C[p].lane ? 'y' : 'b';
    if (x2 < GP.x) continue;
    s += y1 === y2 ? `<line class="x13-ed ${col}" x1="${Math.max(GP.x + 8, x1)}" y1="${y1}" x2="${x2}" y2="${y2}"/>` : `<path class="x13-ed y" d="M${x1} ${y1} C ${x1 + DX * .5} ${y1}, ${x2 - DX * .5} ${y2}, ${x2} ${y2}"/>`;
  }
  const deco = {};
  for (const [b, id] of Object.entries(R.br)) (deco[id] ||= []).push(b === R.head ? `HEAD -> ${b}` : b);
  for (const [b, id] of Object.entries(R.remote)) if (R.local.includes(id)) (deco[id] ||= []).push('origin/' + b);
  const lastR = [null, null];
  for (const id of ids) {
    const c = R.C[id], x = X(id), y = laneY(c.lane); if (x < GP.x) continue;
    const isM = c.parents.length > 1, isH = id === tip();
    s += `<g class="x13-nd ${c.lane ? 'y' : 'b'} ${isM ? 'm' : ''} ${isH ? 'h' : ''} ${fresh === id ? 'new' : ''}" id="x13n${id}"><circle cx="${x}" cy="${y}" r="11"/>${isH ? `<circle class="ring" id="x13ring" cx="${x}" cy="${y}" r="15"/>` : ''}<text class="hs" x="${x}" y="${c.lane ? y + 30 : y - 19}" text-anchor="middle">${id}</text>${isM ? `<text class="mt" x="${x}" y="${y + 30}" text-anchor="middle">merge</text>` : ''}</g>`;
    if (deco[id]) { const t = deco[id].join(', '), w = t.length * 7.4 + 16; let py = c.lane ? y + 40 : y - 56; const L = lastR[c.lane]; if (L && x - w / 2 < L.r + 4) py = c.lane ? py : L.y - 22; lastR[c.lane] = {r: x + w / 2, y: py}; s += `<g class="x13-dec ${deco[id].some(d => d.startsWith('HEAD')) ? 'h' : ''}"><rect x="${(x - w / 2).toFixed(1)}" y="${py}" width="${w.toFixed(1)}" height="19" rx="9.5"/><text x="${x}" y="${py + 14}" text-anchor="middle">${E(t)}</text></g>`; }
  }
  api.q('#x13g').innerHTML = s;
  if (fresh) { const c = api.q('#x13n' + fresh + ' circle'); if (c) quiet(api.tween(600, (e, k) => c.setAttribute('r', (3 + 8 * k).toFixed(1)))); }
  const h = R.C[tip()]; api.q('#x13gm').textContent = h ? `HEAD = ${h.id}  ${h.msg}` : '';
}
function refresh(api, fresh) { zoneLists(api); graph(api, fresh); }
const hz = (api, zs) => api.qa('.x13-zh').forEach(e => e.classList.toggle('on', zs.includes(+e.dataset.z)));
const tchip = (a, t, c) => a.chip(TM.x + 168, TM.y + 14, t, c);
const gchip = (a, t, c) => a.chip(GP.x + 200, GP.y + 14, t, c);
const fchip = (a, t, c) => a.chip(FP.x + 150, FP.y + 14, t, c);
const zchip = (a, z, t, c) => { const [x] = I.P(zo(z)[0] + ZS, zo(z)[1] + ZS, 0); a.chip(Math.min(TM.x - 8 - t.length * 7.2, x - 50), 292, t, c); };

/* ---------- motion ---------- */
let blink = 0;
function frame(api, dt) {
  blink += dt;
  api.qa('.x13-led').forEach((e, i) => e.style.opacity = (Math.sin(blink / (140 + i * 23) + i * 1.7) > -.2 ? 1 : .25).toFixed(2));
  const r = api.q('#x13ring'); if (r) r.setAttribute('r', (15 + 3 * Math.sin(blink / 260)).toFixed(1));
  const cur = api.q('#x13cur'); if (cur) cur.style.opacity = Math.floor(blink / 450) % 2 ? 0 : 1;
  const ar = api.q('#x13pull'); if (ar) ar.style.strokeDashoffset = (-blink / 30 % 22).toFixed(1);
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { frame(api, (k - last) * 1500); last = k; }); } while (talking()); }

/* ---------- scenarios ---------- */
function start0() { // fresh clone at 7eb8958 (two commits from the page's graph)
  repo(); R.work = {'fct.py': cp(FCT0), 'limits.csv': cp(LIM0)};
  const a = mk('Add FCT limits', R.work, [], 0); const b = mk('Read limits from limits.csv', {...R.work, 'fct.py': FCT0.concat(['LIMITS = "limits.csv"'])}, [a], 0);
  R.work['fct.py'] = FCT0.concat(['LIMITS = "limits.csv"']); R.index = cp(R.work); R.br.main = b; R.remote.main = b; R.up.main = 'main';
}
const FCT1 = FCT0.concat(['LIMITS = "limits.csv"']);
const edit = (n, f) => { R.work[n] = f(cp(R.work[n] || [])); };
const lim = v => ['step,low,high', `VOUT_3V3,${v},3.40`];
function scenario(k) {
  start0();
  if (k === 1) { edit('fct.py', l => l.map(x => x.startsWith('PSU_TIMEOUT') ? 'PSU_TIMEOUT = 5  # s' : x)); G_.add(['fct.py']); R.work['limits.csv'] = lim('3.25'); R.work['notes.txt'] = ['ลองแก้ timeout ที่สถานี A']; }
  if (k === 3) { R.work['limits.csv'] = lim('3.25'); G_.add(['limits.csv']); G_.commit('Raise VOUT_3V3 low to 3.25'); }
}

/* ---------- cards ---------- */
function card0(api) {
  api.cardA('ลองเดินไฟล์เอง', 'กดตามลำดับ แล้วดูไฟล์ย้ายที่', `<div class="defs">
    <button data-c="edit">แก้ limits.csv</button><button data-c="add"><code>git add limits.csv</code></button><button data-c="commit"><code>git commit -m</code></button><button data-c="push"><code>git push</code></button><button data-c="status"><code>git status</code></button></div>
    <p class="defnote" id="x13n0">${E(c0note())}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; quiet(c0(api, b.dataset.c)); };
}
function c0note() { const s = status(); return s.mod.length ? 'limits.csv ถูกแก้แล้ว แต่ยังไม่ได้ add' : s.staged.length ? 'limits.csv อยู่ในจุดพักแล้ว รอ commit' : R.remote.main !== tip() ? 'มี commit ใหม่ในเครื่องที่ยังไม่ได้ push' : 'ทุกที่ตรงกันหมดแล้ว'; }
let busy = false;
async function c0(api, c) {
  if (busy) return; busy = true; G.cu++;
  try {
    if (c === 'edit') { const v = (+R.work['limits.csv'][1].split(',')[1] + .05).toFixed(2); R.work['limits.csv'] = lim(v); await sh(api, `# แก้ limits.csv: low เป็น ${v}`); showFile(api, 'limits.csv', 'limits.csv (ในโฟลเดอร์งาน)'); hz(api, [0]); refresh(api); }
    if (c === 'add') { hz(api, [0, 1]); const had = status().mod.includes('limits.csv'); G_.add(['limits.csv']); await sh(api, 'git add limits.csv'); if (had) await fly(api, 0, 1, FCOL['limits.csv']); refresh(api); }
    if (c === 'commit') { hz(api, [1, 2]); const msg = `Set VOUT_3V3 low to ${R.index['limits.csv'][1].split(',')[1]}`; const had = status().staged.length; const r = G_.commit(msg); await sh(api, `git commit -m "${msg}"`, r.out, true); if (had) await fly(api, 1, 2, FCOL['limits.csv']); refresh(api, r.id); }
    if (c === 'push') { hz(api, [2, 3]); const r = G_.push(); await sh(api, 'git push', r.out, true); if (r.ok) await fly(api, 2, 3, '#7a4fc0'); refresh(api); }
    if (c === 'status') { hz(api, [0, 1]); await sh(api, 'git status', statusOut(), true); }
  } finally { busy = false; }
  const n = document.getElementById('x13n0'); if (n) n.textContent = c0note();
}
function card1(api) {
  const s = status(), F = ['fct.py', 'limits.csv', 'notes.txt'];
  const where = n => s.staged.some(x => x[1] === n) ? (s.mod.includes(n) ? 'บางส่วน add แล้ว' : 'add แล้ว') : s.mod.includes(n) ? 'แก้แล้ว ยังไม่ add' : s.un.includes(n) ? 'Git ยังไม่รู้จัก' : 'ไม่เปลี่ยน';
  api.cardA('ลองเปลี่ยนสถานะไฟล์', 'git status คำนวณใหม่ทุกครั้งที่กด', `<div class="mes"><table><tbody>${F.map(n => `<tr><td><code>${n}</code></td><td>${where(n)}</td><td style="white-space:nowrap"><button class="x13-sb" data-e="${n}">แก้</button> <button class="x13-sb" data-a="${n}">add</button></td></tr>`).join('')}</tbody></table></div>
    <div class="defs" style="padding-top:6px"><button data-c="status"><code>git status</code></button><button data-c="diff"><code>git diff</code></button><button data-c="staged"><code>git diff --staged</code></button></div>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-e],[data-a],[data-c]'); if (!b || busy) return; G.cu++;
    if (b.dataset.e) { const n = b.dataset.e; if (n === 'limits.csv') R.work[n] = lim((+R.work[n][1].split(',')[1] + .05).toFixed(2)); else if (n === 'fct.py') edit(n, l => l.map(x => x.startsWith('PSU_TIMEOUT') ? `PSU_TIMEOUT = ${+x.split('=')[1].split('#')[0] + 1}  # s` : x)); else edit(n, l => l.concat([`บันทึกเพิ่มบรรทัดที่ ${l.length + 1}`])); refresh(api); card1(api); return; }
    if (b.dataset.a) { const n = b.dataset.a, was = status().mod.includes(n) || status().un.includes(n); G_.add([n]); refresh(api); card1(api); if (was) quiet(fly(api, 0, 1, FCOL[n])); return; }
    const c = b.dataset.c; busy = true;
    const out = c === 'status' ? statusOut() : c === 'diff' ? diffOut(R.index, R.work, Object.keys(R.index)) : diffOut(htree(), R.index, Object.keys(R.index));
    quiet(sh(api, c === 'status' ? 'git status' : c === 'diff' ? 'git diff' : 'git diff --staged', out.length ? out : [{t: '(ไม่มีผลลัพธ์ เพราะไม่มีส่วนที่ต่างกัน)', c: 'o'}], true).finally(() => { busy = false; }));
  };
}
const MSGS = ['update', 'fix', 'aaa', 'Raise VOUT_3V3 low to 3.25'];
let msgK = 0;
function card2(api) {
  const L = ['5be90f3 ' + MSGS[msgK], '7eb8958 Read limits from limits.csv', 'a1f3c09 Add FCT limits'];
  api.cardA('เขียนข้อความ commit', 'อีก 6 เดือนมาอ่าน git log รู้เรื่องไหม', `<div class="defs">${MSGS.map((m, i) => `<button data-m="${i}" aria-pressed="${msgK === i}"><code>"${E(m)}"</code></button>`).join('')}</div>
    <p class="defnote"><code>git log --oneline</code><br>${L.map(l => `<code>${E(l)}</code>`).join('<br>')}<br>${msgK === 3 ? api.res('ดี', 'ok') + ' บอกว่าเปลี่ยนอะไร อ่านแล้วรู้ทันทีว่าเกณฑ์ไหนขยับ' : api.res('แย่', 'bad') + ' อ่านแล้วไม่รู้ว่าเปลี่ยนอะไร ต้องเปิด diff ไล่ดูเอง'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; msgK = +b.dataset.m; card2(api); };
}
let igPath = 'datalog/run_0001.csv';
function card3(api) {
  const save = R; repo(); R.ignore = ['*.log', 'datalog/', '__pycache__/', 'secrets.ini']; const m = ignored(igPath.trim()); R = save;
  api.cardA('ลองถาม git check-ignore', 'พิมพ์ path ของไฟล์ในโปรเจกต์', `<div class="fin"><label>path<input id="x13ig" value="${E(igPath)}" autocomplete="off" spellcheck="false"></label></div>
    <div class="defs" style="padding-top:8px">${['run.log', 'datalog/run_0001.csv', 'secrets.ini', 'config/secrets.ini', 'limits.csv', '__pycache__/fct.cpython-312.pyc'].map(v => `<button data-p="${v}" aria-pressed="${igPath === v}"><code>${v}</code></button>`).join('')}</div>
    <p class="defnote"><code>$ git check-ignore -v ${E(igPath.trim())}</code><br>${m ? `<code>.gitignore:${m[0]}:${E(m[1])}\t${E(igPath.trim())}</code><br>${api.res('ไม่เข้า Git', 'ok')} ตรงกับบรรทัดที่ ${m[0]} ของ .gitignore` : `(ไม่มีผลลัพธ์)<br>${api.res('เข้า Git', 'may')} ไม่ตรงกับบรรทัดไหนเลย git add จะเก็บไฟล์นี้`}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x13ig') return; igPath = e.target.value; const pos = e.target.selectionStart; card3(api); const el = document.getElementById('x13ig'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; igPath = b.dataset.p; card3(api); };
}
function card3B(api) {
  api.cardB('แก้ conflict', 'เลือกค่าที่ถูก หรือยกเลิก', `<div class="defs"><button data-r="ours">เก็บของเรา 3.25</button><button data-r="theirs">เก็บของอีก branch 3.22</button><button data-r="abort"><code>git merge --abort</code></button></div>
    <p class="defnote">ไม่แน่ใจว่าค่าไหนถูก ให้ถามคนที่แก้อีกฝั่ง ตัวเลขในตัวอย่างนี้ไม่ได้บอกว่าค่าไหนถูก</p>`);
  api.B.onclick = e => { const b = e.target.closest('[data-r]'); if (!b || busy) return; quiet(resolve(api, b.dataset.r)); };
}
async function mkConflict(api, fast) {
  scenario(3); G_.switchC('fix-timeout');
  // fix-timeout was cut before the main commit, so rebuild: branch from 7eb8958
  R.br['fix-timeout'] = R.C[tip('main')].parents[0]; R.head = 'fix-timeout';
  R.work = cp(R.C[tip()].tree); R.index = cp(R.work); R.work['limits.csv'] = lim('3.22'); G_.add(['limits.csv']); G_.commit('Lower VOUT_3V3 low to 3.22');
  G_.switch('main'); R.work = cp(htree()); R.index = cp(R.work);
  refresh(api);
}
async function resolve(api, how) {
  if (!R.merging) { await mkConflict(api); const r = G_.merge('fix-timeout'); await sh(api, 'git merge fix-timeout', r.out, true); showFile(api, 'limits.csv', 'limits.csv (มี conflict)'); refresh(api); }
  busy = true;
  try {
    if (how === 'abort') { G_.abort(); await sh(api, 'git merge --abort'); await sh(api, 'git status', statusOut(), true); showFile(api, 'limits.csv', 'limits.csv (กลับเป็นก่อน merge)'); refresh(api); return; }
    R.work['limits.csv'] = lim(how === 'ours' ? '3.25' : '3.22'); showFile(api, 'limits.csv', 'limits.csv (แก้แล้ว ลบเครื่องหมายทิ้ง)');
    G_.add(['limits.csv']); await sh(api, 'git add limits.csv'); const r = G_.commit(); await sh(api, 'git commit', r.out, true); refresh(api, r.id);
  } finally { busy = false; }
}

/* ---------- cues ---------- */
const CUE = [
  [a => { hz(a, [2]); gchip(a, 'จุดกลม 1 จุด = 1 commit มีรหัสของมันเอง'); quiet(sh(a, 'git log --oneline', R.local.slice().reverse().map(id => ({t: `${id} ${R.C[id].msg}`, c: 'o'})), true)); },
   a => { run(a, async t => { for (const z of [0, 1, 2, 3]) { hz(a, [z]); zchip(a, z, `${ZN[z][0]} (${ZN[z][1]})`); await a.sleep(1100); cut(t); } hz(a, [0, 1, 2, 3]); }); },
   a => { hz(a, [0]); R.work['limits.csv'] = lim('3.25'); refresh(a); FILE.set(a, 'limits.csv (ในโฟลเดอร์งาน)', [{t: 'step,low,high', c: 'w'}, {t: 'VOUT_3V3,3.20,3.40', c: 'o'}]); run(a, async t => { await sh(a, '# แก้ limits.csv: low จาก 3.20 เป็น 3.25'); cut(t); showFile(a, 'limits.csv', 'limits.csv (ในโฟลเดอร์งาน)'); FILE.hi(a, 1, 1, 'bad'); }); zchip(a, 0, 'แก้แล้ว ยังไม่บันทึก', 'may'); },
   a => { hz(a, [0, 1]); run(a, async t => { await sh(a, 'git add limits.csv'); cut(t); G_.add(['limits.csv']); await fly(a, 0, 1, FCOL['limits.csv']); refresh(a); }); zchip(a, 1, 'git add: เข้าจุดพัก'); },
   a => { hz(a, [1, 2]); run(a, async t => { if (!status().staged.length) G_.add(['limits.csv']); const r = G_.commit('Raise VOUT_3V3 low to 3.25'); await sh(a, 'git commit -m "Raise VOUT_3V3 low to 3.25"', r.out, true); cut(t); await fly(a, 1, 2, FCOL['limits.csv']); refresh(a, r.id); }); zchip(a, 2, 'git commit: 1 commit ใหม่'); },
   a => { hz(a, [2, 3]); run(a, async t => { const r = G_.push(); await sh(a, 'git push', r.out, true); cut(t); if (r.ok) await fly(a, 2, 3, '#7a4fc0'); refresh(a); }); zchip(a, 3, 'git push: ส่งให้ทีมเห็น'); },
   a => { hz(a, [3, 0]); a.q('#x13pullg').classList.add('on'); run(a, async t => { await sh(a, `git clone ${URL_}`); cut(t); await fly(a, 3, 0, '#7a4fc0', 1400); cut(t); await sh(a, 'git pull', ['Already up to date.']); }); a.chip(150, 292, 'clone ครั้งแรก  pull ทุกเช้า: ดึงกลับลงเครื่อง'); }],
  [a => { hz(a, [0, 1]); refresh(a); run(a, async t => { await sh(a, 'git status', statusOut(), true); }); tchip(a, 'อ่าน status ก่อน commit ทุกครั้ง'); },
   a => { TERM.set(a, null, ['$ git status', ...statusOut()]); TERM.hi(a, 2, 3, 'g'); hz(a, [1]); zchip(a, 1, 'fct.py อยู่ในจุดพัก'); tchip(a, 'จะเข้า commit ถัดไป'); },
   a => { TERM.hi(a, 4, 5, 'bad'); hz(a, [0]); zchip(a, 0, 'limits.csv แก้แล้ว ยังไม่ add', 'may'); tchip(a, 'แก้แล้ว ยังไม่ add', 'bad'); },
   a => { TERM.hi(a, 6, 7, 'bad'); hz(a, [0]); tchip(a, 'Git ยังไม่รู้จัก', 'bad'); },
   a => { run(a, async t => { const o = diffOut(R.index, R.work, ['limits.csv']); await sh(a, 'git diff limits.csv', o, true); cut(t); FILE.set(a, 'git diff limits.csv', o); TERM.hi(a, TERM.st.L.length - 2, TERM.st.L.length - 1); }); tchip(a, '- บรรทัดเดิม  + บรรทัดใหม่'); },
   a => { FILE.set(a, 'git diff limits.csv', [...hunk(R.index['limits.csv'], R.work['limits.csv']).out, {t: ''}, {t: '3.25 - 3.20 = 0.05 V', c: 'y'}, {t: 'เขียนเหตุผลไว้ใน commit ด้วย', c: 'y'}]); FILE.hi(a, 2, 3); fchip(a, 'เกณฑ์ขยับ 0.05 V', 'may'); },
   a => { run(a, async t => { await sh(a, 'git diff --staged', diffOut(htree(), R.index, ['fct.py']), true); }); hz(a, [1]); tchip(a, '--staged: ส่วนที่ add แล้ว รอ commit'); }],
  [a => { hz(a, [2]); gchip(a, 'แต่ละ commit ชี้กลับไปหา commit ก่อนหน้า'); run(a, async t => { await sh(a, 'git log --oneline', R.local.slice().reverse().map(id => ({t: `${id} ${R.C[id].msg}`, c: 'o'})), true); }); },
   a => { run(a, async t => { R.work['limits.csv'] = lim('3.25'); G_.add(['limits.csv']); const r = G_.commit('Raise VOUT_3V3 low to 3.25'); await sh(a, 'git commit -m "Raise VOUT_3V3 low to 3.25"', r.out, true); cut(t); const p = G_.push(); await sh(a, 'git push', p.out, true); cut(t); refresh(a, r.id); for (let i = 0; i < 4; i++) { msgK = i; card2(a); await a.sleep(700); cut(t); } }); tchip(a, 'บอกว่าเปลี่ยนอะไร'); },
   a => { run(a, async t => { const r = G_.switchC('fix-timeout'); await sh(a, 'git switch -c fix-timeout', r.out); cut(t); refresh(a); }); gchip(a, 'HEAD ย้ายไปอยู่ fix-timeout  main ยังอยู่ที่เดิม'); },
   a => { run(a, async t => { for (const v of ['4', '5']) { edit('fct.py', l => l.map(x => x.startsWith('PSU_TIMEOUT') ? `PSU_TIMEOUT = ${v}  # s` : x)); G_.add(['fct.py']); const r = G_.commit(`Raise PSU timeout to ${v} s`); await sh(a, `git commit -am "Raise PSU timeout to ${v} s"`.replace(' -am', ' -m'), r.out, true); cut(t); refresh(a, r.id); await a.sleep(400); cut(t); } }); gchip(a, 'commit บน branch ต่อเส้นแยกออกไป'); },
   a => { run(a, async t => { let r = G_.switch('main'); await sh(a, 'git switch main', r.out); cut(t); refresh(a); if (anc(R.remote.main, tip())) R.remote.main = mk('Raise VOUT_3V3 high to 3.45', {...htree(), 'limits.csv': ['step,low,high', 'VOUT_3V3,3.25,3.45']}, [tip()], 0, false); r = G_.pull(); await sh(a, 'git pull', r.out, true); cut(t); refresh(a); r = G_.merge('fix-timeout'); await sh(a, 'git merge fix-timeout', r.out, true); cut(t); refresh(a, r.id); }); gchip(a, 'merge: รวมงานกลับเข้า main'); },
   a => { run(a, async t => { R.work['notes.txt'] = ['timeout 5 s ผ่านรีวิวแล้ว']; G_.add(['notes.txt']); const r = G_.commit('Add notes on PSU timeout'); await sh(a, 'git commit -m "Add notes on PSU timeout"', r.out, true); cut(t); refresh(a, r.id); }); gchip(a, 'HEAD = commit ที่เรายืนอยู่ตอนนี้'); },
   a => { gchip(a, 'อย่าแก้บน main ตรงๆ แยก branch ก่อนเสมอ', 'bad'); }],
  [a => { run(a, async t => { await mkConflict(a); cut(t); await sh(a, 'git log --oneline --all', R.local.slice().reverse().map(id => ({t: `${id} ${R.C[id].msg}`, c: 'o'})), true); }); gchip(a, 'สอง branch แก้บรรทัดเดียวกัน'); },
   a => { run(a, async t => { if (!R.br['fix-timeout']) await mkConflict(a); const r = G_.merge('fix-timeout'); await sh(a, 'git merge fix-timeout', r.out, true); cut(t); refresh(a); showFile(a, 'limits.csv', 'limits.csv (มี conflict)'); }); tchip(a, 'CONFLICT ใน limits.csv', 'bad'); },
   a => { if (!R.merging) { mkConflict(a); G_.merge('fix-timeout'); refresh(a); } showFile(a, 'limits.csv', 'limits.csv (มี conflict)'); run(a, async t => { FILE.hi(a, 1, 2, 'bad'); fchip(a, 'บน: ของเรา (HEAD)', 'bad'); await a.sleep(1800); cut(t); FILE.hi(a, 4, 5, 'b'); fchip(a, 'ล่าง: ของอีก branch'); }); },
   a => { run(a, async t => { await resolve(a, 'ours'); }); fchip(a, 'เลือกค่า ลบเครื่องหมาย 3 บรรทัด แล้ว add + commit'); },
   a => { busy = false; scenario(0); R.ignore = []; Object.assign(R.work, {'run.log': ['...'], 'datalog/run_0001.csv': ['...'], 'secrets.ini': ['password=...']}); refresh(a); hz(a, [0]); run(a, async t => { await sh(a, 'git status', statusOut(), true); }); tchip(a, 'ไฟล์พวกนี้ไม่ควรเข้า Git', 'bad'); },
   a => { R.ignore = ['*.log', 'datalog/', '__pycache__/', 'secrets.ini']; R.work['.gitignore'] = R.ignore.slice(); FILE.set(a, '.gitignore', R.ignore.map(t => ({t, c: 'w'})).concat([{t: ''}, {t: '* = ชื่ออะไรก็ได้', c: 'y'}, {t: '/ ท้ายชื่อ = ทั้งโฟลเดอร์', c: 'y'}])); refresh(a); run(a, async t => { await sh(a, 'git status', statusOut(), true); }); fchip(a, 'status ไม่แสดงไฟล์พวกนี้อีก'); },
   a => { run(a, async t => { await sh(a, 'git rm --cached secrets.ini  # ถ้าเคย commit ไปแล้ว'); }); fchip(a, 'commit ไปแล้ว .gitignore ไม่ช่วย', 'bad'); }]
];

/* ---------- lab: one working day ---------- */
const LCMD = [['pull', 'git pull'], ['branch', 'git switch -c fix-timeout'], ['edit', 'แก้ fct.py (timeout 3 เป็น 5)'], ['status', 'git status'], ['diff', 'git diff'], ['addn', 'git add fct.py'], ['addall', 'git add .'],
  ['staged', 'git diff --staged'], ['commit', 'git commit -m "Raise PSU timeout to 5 s"'], ['log', 'git log --oneline --graph'], ['push', 'git push -u origin fix-timeout'], ['pushm', 'git push']];
let LB = {did: [], bad: [], busy: false};
function labStart() {
  start0(); R.ignore = ['*.log', '__pycache__/'];
  // the team pushed a new commit while we were away (sample)
  const t = mk('Raise VOUT_3V3 low to 3.25', {...R.C[tip()].tree, 'limits.csv': lim('3.25')}, [tip()], 0, false); R.remote.main = t;
  Object.assign(R.work, {'datalog/run_0001.csv': ['SN,step,value'], 'secrets.ini': ['password=...'], 'run.log': ['...']});
  R.work['.gitignore'] = R.ignore.slice(); R.index['.gitignore'] = R.ignore.slice(); R.C[tip()].tree['.gitignore'] = R.ignore.slice(); R.C[R.C[tip()].parents[0]].tree['.gitignore'] = R.ignore.slice(); R.C[t].tree['.gitignore'] = R.ignore.slice();
  LB = {did: [], bad: [], busy: false};
}
async function labCmd(api, k) {
  if (LB.busy) return; LB.busy = true;
  const flag = t => { if (!LB.bad.includes(t)) LB.bad.push(t); };
  try {
    if (k === 'pull') { hz(api, [3, 0]); const r = G_.pull(); await sh(api, 'git pull', r.out, true); if (r.out.length > 2) await fly(api, 3, 2, '#7a4fc0'); }
    if (k === 'branch') { hz(api, [2]); if (R.br['fix-timeout']) { await sh(api, 'git switch -c fix-timeout', [{t: "fatal: a branch named 'fix-timeout' already exists", c: 'e'}]); } else { const r = G_.switchC('fix-timeout'); await sh(api, 'git switch -c fix-timeout', r.out); } }
    if (k === 'edit') { hz(api, [0]); edit('fct.py', l => l.map(x => x.startsWith('PSU_TIMEOUT') ? 'PSU_TIMEOUT = 5  # s' : x)); await sh(api, '# แก้ fct.py: PSU_TIMEOUT จาก 3 เป็น 5'); showFile(api, 'fct.py', 'fct.py (ในโฟลเดอร์งาน)'); }
    if (k === 'status') { hz(api, [0, 1]); await sh(api, 'git status', statusOut(), true); }
    if (k === 'diff') { const o = diffOut(R.index, R.work, Object.keys(R.index)); await sh(api, 'git diff', o.length ? o : [{t: '(ไม่มีผลลัพธ์)', c: 'o'}], true); }
    if (k === 'addn' || k === 'addall') {
      hz(api, [0, 1]); const r = G_.add(k === 'addn' ? ['fct.py'] : '.'); await sh(api, k === 'addn' ? 'git add fct.py' : 'git add .');
      for (const n of r.list.filter(n => status().staged.some(s => s[1] === n)).slice(0, 3)) await fly(api, 0, 1, FCOL[n] || '#777', 600);
      if (k === 'addall' && r.list.some(n => n.startsWith('datalog/') || n === 'secrets.ini')) { flag('add'); tchip(api, 'git add . เก็บ datalog และ secrets.ini ไปด้วย', 'bad'); }
    }
    if (k === 'staged') { hz(api, [1]); const o = diffOut(htree(), R.index, Object.keys(R.index)); await sh(api, 'git diff --staged', o.length ? o : [{t: '(ไม่มีผลลัพธ์)', c: 'o'}], true); }
    if (k === 'commit') {
      hz(api, [1, 2]); const had = status().staged.length; const r = G_.commit('Raise PSU timeout to 5 s'); await sh(api, 'git commit -m "Raise PSU timeout to 5 s"', r.out, true);
      if (r.id) { await fly(api, 1, 2, FCOL['fct.py']); if (R.head === 'main') { flag('main'); tchip(api, 'commit ลง main ตรงๆ', 'bad'); } if (R.C[r.id].tree['secrets.ini']) { flag('secret'); gchip(api, 'รหัสผ่านอยู่ในประวัติแล้ว ลบทีหลังก็ยังอยู่', 'bad'); } }
      if (!had && !r.id) tchip(api, 'ยังไม่มีอะไรในจุดพัก', 'may');
    }
    if (k === 'log') { hz(api, [2]); await sh(api, 'git log --oneline --graph', R.local.slice().reverse().filter(id => anc(id, tip())).slice(0, 5).map(id => { const d = [...Object.entries(R.br).filter(([, v]) => v === id).map(([b]) => b === R.head ? `HEAD -> ${b}` : b), ...Object.entries(R.remote).filter(([, v]) => v === id).map(([b]) => 'origin/' + b)]; return {t: `* ${id}${d.length ? ` (${d.join(', ')})` : ''} ${R.C[id].msg}`, c: 'o'}; }), true); }
    if (k === 'push' || k === 'pushm') {
      hz(api, [2, 3]);
      const r = k === 'push' ? (R.head === 'fix-timeout' ? G_.push(true) : {out: [{t: "error: src refspec fix-timeout does not match any", c: 'e'}]}) : G_.push();
      await sh(api, k === 'push' ? 'git push -u origin fix-timeout' : 'git push', r.out, true);
      if (r.ok) await fly(api, 2, 3, '#7a4fc0');
      if (r.ok && R.head === 'main') { flag('pushmain'); tchip(api, 'ขึ้น main ตรงๆ ยังไม่ผ่านรีวิว', 'bad'); }
      if (r.rej) tchip(api, 'เซิร์ฟเวอร์มีของใหม่ ต้อง pull ก่อน', 'may');
    }
    if (!LB.did.includes(k)) LB.did.push(k);
    refresh(api, k === 'commit' ? tip() : null);
  } finally { LB.busy = false; }
  api.log([LB.did.length, LCMD.find(c => c[0] === k)[1]]); api.side(labSide(api));
}
function labCard(api) {
  api.cardA('คำสั่งของวันนี้', 'กดตามลำดับที่คิดว่าถูก', `<div class="defs">${LCMD.map(([k, t]) => `<button data-l="${k}">${k === 'edit' ? t : `<code>${E(t)}</code>`}</button>`).join('')}</div>`);
  api.A.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; quiet(labCmd(api, b.dataset.l)); };
}
function labSide(api) {
  const pushed = R.remote['fix-timeout'], c = R.remote['fix-timeout'] && R.C[R.remote['fix-timeout']];
  const ck = (ok, t) => `<li>${api.res(ok ? 'ผ่าน' : 'ยัง', ok ? 'ok' : 'may')} ${t}</li>`;
  const pulledFirst = LB.did.indexOf('pull') >= 0 && (LB.did.indexOf('pull') < LB.did.indexOf('edit') || LB.did.indexOf('edit') < 0);
  const items = [ck(pulledFirst, 'pull ก่อนเริ่มแก้'), ck(!!R.br['fix-timeout'] && !LB.bad.includes('main'), 'แยก branch ก่อน commit'), ck(LB.did.includes('status') && LB.did.includes('diff'), 'ดู status กับ diff'),
    ck(LB.did.includes('addn') && !LB.bad.includes('add'), 'add โดยระบุชื่อไฟล์'), ck(LB.did.includes('staged'), 'ตรวจ git diff --staged อีกรอบ'), ck(!!pushed && !!c && c.tree['fct.py'].includes('PSU_TIMEOUT = 5  # s'), 'push branch ขึ้นไปให้พี่รีวิว')];
  const BAD = {add: '<code>git add .</code> เก็บ datalog ก้อนใหญ่และ secrets.ini ไปด้วย ให้ใส่ชื่อไว้ใน .gitignore', main: 'commit ลง <code>main</code> ตรงๆ ของที่ยังไม่ผ่านรีวิวหลุดเข้าไลน์ได้', secret: 'commit รหัสผ่านเข้าไปแล้ว ลบใน commit ถัดไปก็ยังอยู่ในประวัติ', pushmain: 'push ขึ้น main ตรงๆ โดยยังไม่ผ่านรีวิว'};
  const all = items.every(x => x.includes('res ok')) && !LB.bad.length;
  return `<div class="blk stepc"><h3><i>?</i>งานหนึ่งวัน ตั้งแต่ดึงจนส่ง</h3><p>วันนี้ต้องเพิ่ม timeout ของ PSU จาก 3 เป็น 5 วินาที แล้วส่งขึ้นไปให้พี่รีวิว เพื่อนในทีม push ของใหม่ไว้ตั้งแต่เมื่อวาน</p></div>
    <div class="blk"><ul class="x13-ck">${items.join('')}</ul></div>
    ${LB.bad.length ? `<div class="blk miss"><h3><i>!</i>พลาด</h3><ul class="x13-ck">${LB.bad.map(b => `<li>${BAD[b]}</li>`).join('')}</ul></div>` : ''}
    ${all ? '<div class="blk stepc"><h3><i>✓</i>ส่งงานเรียบร้อย</h3><p>branch fix-timeout อยู่บนเซิร์ฟเวอร์แล้ว ขั้นต่อไปคือขอให้พี่รีวิวก่อนรวมเข้า main</p></div>' : ''}`;
}

/* ---------- lesson ---------- */
function setup(api, k) {
  G.cu++; busy = false; api.chip(null); hz(api, []); api.q('#x13pullg').classList.remove('on');
  scenario(k);
  TERM.set(api, 'เทอร์มินัล (โฟลเดอร์ fct)', ['$ ']);
  if (k === 0) { FILE.set(api, 'limits.csv (ในโฟลเดอร์งาน)', R.work['limits.csv'].map(t => ({t, c: 'w'}))); }
  if (k === 1) FILE.set(api, 'ไฟล์ที่เปลี่ยน (ตัวอย่าง)', [{t: 'fct.py      PSU_TIMEOUT 3 เป็น 5  (add แล้ว)', c: 'g'}, {t: 'limits.csv  low 3.20 เป็น 3.25  (ยังไม่ add)', c: 'e'}, {t: 'notes.txt   ไฟล์ใหม่', c: 'o'}]);
  if (k === 2) FILE.set(api, 'commit ที่ดีบอกอะไร', [{t: 'แย่   "update"  "fix"  "aaa"', c: 'e'}, {t: 'ดี    "Raise VOUT_3V3 low to 3.25"', c: 'g'}, {t: ''}, {t: 'บอกว่าเปลี่ยนอะไร', c: 'w'}, {t: 'อีก 6 เดือนยังอ่านรู้เรื่อง', c: 'w'}]);
  if (k === 3) FILE.set(api, 'limits.csv บน main', R.work['limits.csv'].map(t => ({t, c: 'w'})));
  refresh(api);
}
TDX.add({
  id: 'b2-13',
  title: 'Git ขั้นต้น',
  sub: 'Git คือ **ตัวจำประวัติของโปรแกรมทดสอบ** บอกได้ว่าใครแก้อะไร เมื่อไร และย้อนกลับไปเวอร์ชันไหนก็ได้เสมอ',
  cap: 'url รหัส commit หลัง 7eb8958 ชื่อ branch และเนื้อไฟล์เป็นตัวอย่าง ผลของคำสั่งคำนวณจากโมเดล Git จำลองในหน้านี้ และตัดหัวบางบรรทัดออกให้สั้นลงแบบในเล่ม',
  alt: 'แท่นสี่แท่นเรียงจากซ้ายไปขวา คือโฟลเดอร์งานบน PC จุดพัก ตู้ประวัติในเครื่อง และเซิร์ฟเวอร์ ใต้แต่ละแท่นมีรายชื่อไฟล์หรือ commit ทางขวาเป็นเทอร์มินัล ด้านล่างเป็นกราฟ commit และกล่องแสดงไฟล์',
  view: [1040, 610],
  css: `
#scene .x13-pan{fill:#1d2328;stroke:#0d1013}#scene .x13-pt{font:600 13px var(--mono);fill:#9fb0bf!important}
#scene .x13-cl{font:500 13.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x13-cl.o{fill:#b9c3cc!important}#scene .x13-cl.e{fill:#ff8a8a!important}#scene .x13-cl.g{fill:#7fd39a!important}#scene .x13-cl.b{fill:#8fc4ff!important}#scene .x13-cl.y{fill:#f4c64e!important}#scene .x13-cl.w{fill:#e8ecef!important}
#scene .x13-cl .p{fill:#7fd39a}#scene .x13-cl .c{fill:#8fd8a8}#scene .x13-cl .s{fill:#f4c64e}
#scene .x13-hl2{fill:#f4c64e;fill-opacity:.16;stroke:#f4c64e;stroke-width:1.2;transition:y .25s,height .25s}
#scene .x13-hl2.bad{fill:#ff6b6b;stroke:#ff8a8a}#scene .x13-hl2.b{fill:#6fb6ff;stroke:#8fc4ff}#scene .x13-hl2.g{fill:#7fd39a;stroke:#7fd39a}
#scene .x13-gp{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x13-gt{font:700 14px var(--sans)}#scene .x13-gm{font:500 12.5px var(--mono);fill:var(--ink2)!important}
#scene .x13-lane{font:600 12px var(--mono);fill:var(--ink2)!important}
#scene .x13-ed{fill:none;stroke-width:3.4}#scene .x13-ed.b{stroke:var(--blue)}#scene .x13-ed.y{stroke:#d39a12}
#scene .x13-nd circle{fill:#fff;stroke:var(--blue);stroke-width:2.6}#scene .x13-nd.y circle{fill:#fff6d6;stroke:#d39a12}#scene .x13-nd.m circle{fill:#e3f1e7;stroke:var(--g)}
#scene .x13-nd .ring{fill:none!important;stroke:var(--r)!important;stroke-width:2!important}
#scene .x13-nd .hs{font:600 12px var(--mono);fill:var(--ink2)!important}#scene .x13-nd .mt{font:700 11.5px var(--sans);fill:var(--g)!important}
#scene .x13-dec rect{fill:var(--soft);stroke:var(--line)}#scene .x13-dec text{font:700 12px var(--mono)}#scene .x13-dec.h rect{fill:#ffe680;stroke:var(--r)}
#scene .x13-zl{font:700 13px var(--sans)}#scene .x13-ze{font:500 11.5px var(--mono);fill:var(--ink2)!important}
#scene .x13-fr rect{fill:var(--pan);stroke:var(--line)}#scene .x13-fr text{font:600 11.5px var(--mono)}
#scene .x13-fr.mod rect{stroke:var(--r);fill:var(--rsoft)}#scene .x13-fr.un rect{stroke-dasharray:3 2}#scene .x13-fr.un text{fill:var(--ink2)!important}
#scene .x13-fr.ig{opacity:.4}#scene .x13-fr.ig text{text-decoration:line-through}#scene .x13-fr.stg rect{stroke:#d39a12;fill:var(--ysoft)}
#scene .x13-fr.rm text{font-size:10.5px}#scene .x13-more{font:500 11.5px var(--sans);fill:var(--ink2)!important}
#scene .x13-paper{fill:#fbfbf6;stroke:#7a7f85;stroke-width:.8}#scene g.mod .x13-paper{stroke:var(--r);stroke-width:1.6}#scene g.ig{opacity:.35}#scene g.un .x13-paper{stroke-dasharray:2 2}
#scene .x13-zh{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x13-zh.on{opacity:1}
#scene .x13-cmd{font:700 12.5px var(--mono)}#scene .x13-cmdl{stroke:var(--ink2);stroke-width:1.6;fill:none}
#scene #x13pull{fill:none;stroke:var(--blue);stroke-width:2;stroke-dasharray:6 5}#scene #x13pullg text{font:600 12.5px var(--sans);fill:var(--blue)!important}
#scene #x13pullg{opacity:.45}#scene #x13pullg.on{opacity:1}
#scene .x13-led{fill:#36d46f}#scene .x13-scr{fill:#1d2328}#scene .x13-scrt{font:600 6px var(--mono);fill:#7fd39a!important}
.fin{display:grid;gap:8px;padding:12px 16px 0}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x13-sb{min-height:32px;padding:0 10px;border:1px solid var(--line);background:var(--pan);font:600 13px var(--sans);cursor:pointer}
.x13-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.mes td:first-child{width:auto;white-space:nowrap}
`,
  steps: [
    {t: 'ไฟล์เดินทางผ่าน 4 ที่',
      say: ['Git เก็บประวัติทุกครั้งที่ commit ของโปรแกรมและไฟล์เกณฑ์ ทำให้รู้ว่าใครแก้อะไร เมื่อไร และย้อนกลับได้ ดูจุดกลมสองจุดในกราฟด้านล่าง แต่ละจุดคือหนึ่ง commit',
        'ไฟล์ในโปรเจกต์เดินทางผ่านสี่ที่ ได้แก่ โฟลเดอร์งานในเครื่อง จุดพัก ประวัติในเครื่อง และเซิร์ฟเวอร์ ดูสี่แท่นในภาพจากซ้ายไปขวา',
        'เมื่อเราแก้ไฟล์ limits.csv ในโฟลเดอร์งาน Git จะรู้ว่าไฟล์เปลี่ยน แต่ยังไม่ได้บันทึกอะไรไว้',
        'คำสั่ง git add ย้ายการแก้เข้าจุดพัก เหมือนวางของรอไว้ก่อนบันทึก ดูแผ่นกระดาษที่บินไปวางบนถาด',
        'คำสั่ง git commit บันทึกของในจุดพักเป็นหนึ่ง commit ในประวัติในเครื่อง ดูจุดกลมใหม่ที่เพิ่มในกราฟด้านล่าง',
        'คำสั่ง git push ส่ง commit ขึ้นเซิร์ฟเวอร์ เพื่อให้คนอื่นในทีมเห็นด้วย',
        'ส่วน git clone ใช้คัดลอกโปรเจกต์ลงเครื่องครั้งแรก และ git pull ใช้ดึงของใหม่จากเซิร์ฟเวอร์มารวมกับ branch ที่เราอยู่ ดูเส้นประที่วิ่งกลับมาทางซ้าย'],
      p: 'แก้ไฟล์แล้วต้อง `git add` เข้า **จุดพัก** ก่อน แล้วค่อย `git commit` บันทึกเป็นประวัติในเครื่อง ส่วน `git push` คือส่งขึ้นเซิร์ฟเวอร์ให้ทีมเห็น และ `git pull` ดึงของใหม่กลับลงมา',
      kv: [['working tree', 'โฟลเดอร์งานที่เราแก้ไฟล์'], ['staging (index)', 'จุดพัก รอเข้า commit ถัดไป'], ['local repo', 'ประวัติ commit ในเครื่อง'], ['remote', 'เซิร์ฟเวอร์ที่ทีมใช้ร่วมกัน']],
      mis: ['ไม่ใช้ Git แต่ก๊อปโฟลเดอร์ `fct_v2_final_new` สุดท้าย **ไม่มีใครรู้ว่าตัวไหนรันอยู่ในไลน์**'],
      q: {q: 'แก้ limits.csv แล้วสั่ง git commit ทันทีโดยไม่ add การแก้นั้นจะเข้า commit ไหม', o: ['เข้า', 'ไม่เข้า เพราะยังไม่อยู่ในจุดพัก', 'เข้าเฉพาะบรรทัดแรก'], a: 1, w: 'commit บันทึกเฉพาะสิ่งที่อยู่ในจุดพัก ต้อง git add ก่อน'}},
    {t: 'อ่าน git status และ git diff',
      say: ['ก่อน commit ทุกครั้ง ให้พิมพ์ git status เพื่อดูว่าไฟล์ไหนแก้ และไฟล์ไหน add แล้ว',
        'หัวข้อ Changes to be committed คือไฟล์ที่ add แล้วและจะเข้า commit ถัดไป ในตัวอย่างคือ fct.py ซึ่งวางอยู่ในจุดพัก',
        'หัวข้อ Changes not staged for commit คือไฟล์ที่แก้แล้วแต่ยังไม่ add อย่าง limits.csv ถ้าสั่ง commit ตอนนี้ การแก้นี้จะไม่ติดไปด้วย',
        'หัวข้อ Untracked files คือไฟล์ที่ Git ยังไม่รู้จัก อย่าง notes.txt ซึ่งเพิ่งสร้างใหม่',
        'คำสั่ง git diff บอกว่าแก้บรรทัดไหน บรรทัดที่ขึ้นต้นด้วยเครื่องหมายลบคือบรรทัดเดิม และบรรทัดที่ขึ้นต้นด้วยเครื่องหมายบวกคือบรรทัดใหม่',
        'ในตัวอย่างนี้ เกณฑ์ low ของ VOUT_3V3 ขยับจาก 3.20 เป็น 3.25 ซึ่งต่างกัน 0.05 V จึงต้องเขียนเหตุผลไว้ใน commit ด้วย',
        'git diff ดูส่วนที่ยังไม่ add ส่วน git diff --staged ดูส่วนที่ add แล้วและรอ commit จึงควรดูทั้งสองแบบก่อน commit'],
      p: '`git status` แบ่งไฟล์เป็น **จะเข้า commit** แก้แล้วยังไม่ add และ Git ยังไม่รู้จัก ส่วน `git diff` บอกว่าแก้บรรทัดไหน โดย `-` คือบรรทัดเดิมและ `+` คือบรรทัดใหม่',
      kv: [['Changes to be committed', 'add แล้ว จะเข้า commit ถัดไป'], ['Changes not staged', 'แก้แล้ว ยังไม่ add'], ['Untracked files', 'Git ยังไม่รู้จัก'], ['git diff / --staged', 'ส่วนที่ยังไม่ add / ส่วนที่ add แล้ว']],
      mis: ['`git add .` เก็บไฟล์ที่ไม่ตั้งใจไปด้วย เช่น **datalog ก้อนใหญ่** ให้ดู status ก่อนทุกครั้ง'],
      q: {q: 'limits.csv อยู่ใต้หัวข้อ Changes not staged for commit แปลว่าอะไร', o: ['add แล้ว รอ commit', 'แก้แล้ว แต่ยังไม่ add', 'Git ยังไม่รู้จักไฟล์นี้'], a: 1, w: 'ต้อง git add limits.csv ก่อน การแก้นี้ถึงจะเข้า commit'}},
    {t: 'commit, branch และ HEAD',
      say: ['แต่ละ commit ชี้กลับไปหา commit ก่อนหน้า ต่อกันเป็นเส้น และแต่ละจุดมีรหัสของมันเอง เช่น a1f3c09 จึงย้อนกลับไปจุดไหนก็ได้',
        'ข้อความ commit ต้องบอกว่าเปลี่ยนอะไร เช่น Raise VOUT_3V3 low to 3.25 ไม่ใช่ update หรือ fix ที่อีกหกเดือนมาอ่านก็ไม่รู้เรื่อง',
        'branch คือเส้นแยกสำหรับลองแก้ คำสั่ง git switch ขีด c ตามด้วยชื่อ สร้าง branch ใหม่แล้วย้ายไปอยู่ โดย main ยังใช้งานได้ตามเดิม',
        'commit บน branch จะต่อเส้นแยกออกไป ดูจุดสีเหลืองสองจุดที่เพิ่มบนเส้นล่าง',
        'เมื่อแก้เสร็จและผ่านรีวิวแล้ว ก็กลับไปที่ main ดึงของใหม่ของเพื่อนด้วย git pull แล้ว merge เพื่อรวมงานกลับเข้าเส้นหลัก ดูจุด merge สีเขียว',
        'HEAD คือ commit ที่เรายืนอยู่ตอนนี้ ดูป้าย HEAD ที่ขยับตามทุกครั้งที่ commit หรือสลับ branch',
        'อย่าแก้บน main ตรง ๆ เพราะของที่ยังไม่ผ่านรีวิวจะหลุดเข้าไลน์ ให้แยก branch ก่อนแก้เสมอ'],
      p: 'แต่ละ commit ชี้กลับไปหา commit ก่อนหน้า **branch** คือเส้นแยกสำหรับลองแก้ โดย `main` ยังใช้งานได้ แก้เสร็จแล้วค่อย **merge** กลับ ส่วน `HEAD` คือ commit ที่เรายืนอยู่ตอนนี้',
      kv: [['commit', 'จุดบันทึก 1 จุด มีรหัสของมันเอง'], ['git switch -c ชื่อ', 'สร้าง branch ใหม่แล้วย้ายไปอยู่'], ['merge', 'รวม branch กลับเข้าเส้นหลัก'], ['ข้อความ commit ที่ดี', '"Raise VOUT_3V3 low to 3.25"']],
      mis: ['แก้บน `main` ตรงๆ ของที่ยังไม่ผ่านรีวิว **หลุดเข้าไลน์**'],
      q: {q: 'ข้อความ commit แบบไหนดีที่สุด', o: ['"update"', '"Raise VOUT_3V3 low to 3.25"', '"fix"'], a: 1, w: 'บอกว่าเปลี่ยนอะไร อีกหกเดือนมาอ่านก็ยังรู้เรื่อง'}},
    {t: 'merge conflict และ .gitignore',
      say: ['merge conflict เกิดเมื่อสอง branch แก้ตรงที่ทับกัน เช่น บรรทัดเดียวกัน ในตัวอย่างนี้ main ตั้ง low เป็น 3.25 แต่ fix-timeout ตั้งเป็น 3.22',
        'เมื่อสั่ง git merge fix-timeout Git รวมเองไม่ได้ จึงแจ้งว่าเกิด CONFLICT ในไฟล์ limits.csv',
        'Git ใส่ทั้งสองแบบไว้ในไฟล์ให้เราเลือก ส่วนบนหลังคำว่า HEAD คือของเรา และส่วนล่างคือของอีก branch',
        'ให้เลือกค่าที่ถูก ลบเครื่องหมายทั้งสามบรรทัดทิ้ง แล้ว add และ commit ถ้าไม่แน่ใจให้ถามคนที่แก้อีกฝั่ง หรือยกเลิกด้วย git merge --abort',
        'ไฟล์บางอย่างไม่ควรเข้า Git เช่น ไฟล์ log ข้อมูลวัดก้อนใหญ่ และไฟล์รหัสผ่าน ดูไฟล์เหล่านี้ที่ขึ้นใน git status',
        'ให้ใส่ชื่อไว้ในไฟล์ .gitignore เครื่องหมายดอกจันแทนชื่ออะไรก็ได้ และทับท้ายชื่อหมายถึงทั้งโฟลเดอร์ เมื่อใส่แล้ว git status จะไม่แสดงไฟล์พวกนี้อีก',
        'แต่ถ้า commit ไฟล์ไปแล้ว .gitignore จะไม่ช่วย ต้องเอาออกด้วย git rm --cached และถ้าเป็นรหัสผ่าน แม้ลบใน commit ถัดไปก็ยังอยู่ในประวัติ'],
      p: 'conflict เกิดเมื่อสอง branch แก้ **ตรงที่ทับกัน** ให้เลือกค่าที่ถูก ลบเครื่องหมายทิ้งทั้ง 3 บรรทัด แล้ว add และ commit ส่วนไฟล์ที่ไม่ควรเข้า Git ให้ใส่ชื่อไว้ใน `.gitignore`',
      kv: [['<<<<<<< HEAD', 'ของเรา'], ['>>>>>>> fix-timeout', 'ของอีก branch'], ['git merge --abort', 'ยกเลิก merge กลับไปเหมือนก่อน'], ['git rm --cached <file>', 'เอาไฟล์ที่ commit ไปแล้วออกจาก Git']],
      mis: ['commit **รหัสผ่าน** เข้าไป ลบใน commit ถัดไปก็ยังอยู่ในประวัติ', '`git add .` เก็บไฟล์ที่ไม่ตั้งใจไปด้วย ให้ใส่ชื่อไว้ใน `.gitignore`'],
      q: {q: 'ใน .gitignore บรรทัด datalog/ หมายถึงอะไร', o: ['ไฟล์ชื่อ datalog', 'ทั้งโฟลเดอร์ datalog', 'ไฟล์ที่ลงท้ายด้วย log'], a: 1, w: 'ทับท้ายชื่อหมายถึงทั้งโฟลเดอร์'}}
  ],
  draw(api) {
    I = api.iso(30, 75, 95);
    const {P, cbox, fy, pts, text} = I;
    let s = '';
    const r3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    for (let z = 0; z < 4; z++) {
      const [x, y] = zo(z);
      s += cbox(x, y, 0, ZS, ZS, .35, ['#c9d6e8', '#f0dfae', '#cfe3d4', '#ddd2ee'][z]);
      if (z === 0) { s += cbox(x + .3, y + .05, .35, 1.7, .15, 1.35, '#2a2e33') + fy(y + .2, x + .38, x + 1.92, .5, 1.6, 'x13-scr') + cbox(x + 1.0, y + .2, .35, .3, .3, .18, '#2a2e33'); const [a, b] = P(x + .55, y + .2, 1.35); s += `<text class="x13-scrt" transform="translate(${a.toFixed(1)},${b.toFixed(1)}) skewY(30)">$ git<tspan id="x13cur">_</tspan></text>`; }
      if (z === 1) s += cbox(x + .3, y + .5, .35, 1.6, 1.4, .1, '#b8953a');
      if (z === 2) { s += cbox(x + .3, y + .3, .35, 1.6, 1.4, 1.4, '#6b7b8c'); for (let d = 0; d < 3; d++) s += I.path([[x + .5, y + 1.7, .55 + d * .42], [x + 1.7, y + 1.7, .55 + d * .42]], 'x13-cmdl'); }
      if (z === 3) { s += cbox(x + .6, y + .3, .35, 1.1, 1.4, 2.3, '#2b2f34'); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const [a, b] = P(x + .75 + i * .32, y + 1.7, .7 + j * .5); s += `<circle class="x13-led" cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="2.2"/>`; } }
      s += `<g id="x13pile${z}"></g>`;
      s += `<polygon class="x13-zh" data-z="${z}" points="${pts(r3(x - .1, y - .1, x + ZS + .1, y + ZS + .1, .36))}"/>`;
      const [cx, cy] = P(x + ZS, y + ZS, 0);
      s += `<text class="x13-zl" x="${cx.toFixed(1)}" y="${(cy + 18).toFixed(1)}" text-anchor="middle">${ZN[z][0]}</text><text class="x13-ze" x="${cx.toFixed(1)}" y="${(cy + 33).toFixed(1)}" text-anchor="middle">${ZN[z][1]}</text><g id="x13zl${z}"></g>`;
    }
    // command labels across the top
    ['git add', 'git commit', 'git push'].forEach((c, i) => { const [x1] = P(zo(i)[0] + ZS, zo(i)[1] + ZS, 0), [x2] = P(zo(i + 1)[0] + ZS, zo(i + 1)[1] + ZS, 0), xm = (x1 + x2) / 2; s += `<text class="x13-cmd" x="${xm.toFixed(1)}" y="20" text-anchor="middle">${c}</text><path class="x13-cmdl" d="M${(xm - 34).toFixed(1)} 28 L${(xm + 34).toFixed(1)} 28 M${(xm + 28).toFixed(1)} 24 L${(xm + 34).toFixed(1)} 28 L${(xm + 28).toFixed(1)} 32"/>`; });
    { const [x0] = P(zo(0)[0] + ZS, zo(0)[1] + ZS, 0), [x3] = P(zo(3)[0] + ZS, zo(3)[1] + ZS, 0); s += `<g id="x13pullg"><path id="x13pull" d="M${x3.toFixed(1)} 306 C ${(x3 - 40).toFixed(1)} 326, ${(x0 + 40).toFixed(1)} 326, ${x0.toFixed(1)} 306"/><path d="M${(x0 - 4).toFixed(1)} 314 L${x0.toFixed(1)} 305 L${(x0 + 7).toFixed(1)} 311" style="fill:none;stroke:var(--blue);stroke-width:2"/><text x="${((x0 + x3) / 2).toFixed(1)}" y="336" text-anchor="middle" style="font-size:12px">git pull หรือ git clone ดึงกลับลงเครื่อง</text></g>`; }
    s += '<g id="x13flyL"></g>';
    // graph panel
    s += `<rect class="x13-gp" x="${GP.x}" y="${GP.y}" width="${GP.w}" height="${GP.h}" rx="6"/><text class="x13-gt" x="${GP.x + 14}" y="${GP.y + 22}">กราฟ commit</text>`;
    s += `<text class="x13-lane" x="${GP.x + 8}" y="${GP.y + 126}">main</text><text class="x13-lane" x="${GP.x + 8}" y="${GP.y + 194}">branch</text>`;
    s += `<g id="x13g"></g><text class="x13-gm" id="x13gm" x="${GP.x + GP.w - 14}" y="${GP.y + 22}" text-anchor="end"></text>`;
    s += TERM.draw() + FILE.draw();
    return s;
  },
  before(api, k) {
    setup(api, k); msgK = 0; igPath = 'datalog/run_0001.csv';
    if (k === 0) api.cardB('คำสั่งวันแรก', 'จากหน้า 13', `<div class="mes"><table><tbody>${[['clone <url>', 'คัดลอกโปรเจกต์ลงเครื่องครั้งแรก'], ['status', 'ดูว่าไฟล์ไหนแก้ ไฟล์ไหน add แล้ว'], ['add <file>', 'ย้ายการแก้เข้าจุดพัก'], ['commit -m', 'บันทึกจุดพักเป็น 1 commit'], ['log --oneline', 'ดูประวัติ บรรทัดละ commit'], ['diff', 'ดูว่าแก้บรรทัดไหน'], ['switch -c ชื่อ', 'สร้าง branch ใหม่แล้วย้ายไปอยู่'], ['push', 'ส่ง commit ขึ้นเซิร์ฟเวอร์'], ['pull', 'fetch ของใหม่ แล้วรวมเข้า branch ที่อยู่']].map(([a, b]) => `<tr><td><code>git ${E(a)}</code></td><td>${b}</td></tr>`).join('')}</tbody></table></div>`);
    if (k === 1) api.cardB('อ่าน git status', 'แต่ละหัวข้อหมายถึงอะไร', '<div class="mes"><table><tbody><tr><td>Changes to be committed</td><td>จะเข้า commit ถัดไป</td></tr><tr><td>Changes not staged for commit</td><td>แก้แล้ว ยังไม่ add</td></tr><tr><td>Untracked files</td><td>Git ยังไม่รู้จัก</td></tr></tbody></table></div>');
    if (k === 2) api.cardB('อ่านกราฟ', 'สีในกราฟด้านล่าง', '<div class="mes"><table><tbody><tr><td>จุดสีฟ้า</td><td>commit บน main</td></tr><tr><td>จุดสีเหลือง</td><td>commit บน branch fix-timeout</td></tr><tr><td>จุดสีเขียว</td><td>merge รวม branch กลับ</td></tr><tr><td>ป้ายเหลืองขอบแดง</td><td>HEAD คือที่ที่เรายืนอยู่</td></tr></tbody></table></div>');
    if (k === 3) card3B(api);
  },
  step(api, k) { api.A.onclick = api.A.oninput = null; if (k !== 3) api.B.onclick = null; [card0, card1, card2, card3][k](api); },
  async play(api) { await ambient(api); },
  cue(api, step, i) {
    if (step === 'lab') {
      const L = [a => { hz(a, [3]); zchip(a, 3, 'มี commit ใหม่ของเพื่อนรออยู่'); },
        a => { hz(a, [0, 1, 2, 3]); tchip(a, 'pull  branch  แก้  status  diff  add  commit  push'); },
        a => { hz(a, [0]); zchip(a, 0, 'datalog กับ secrets.ini อยู่ในโฟลเดอร์ด้วย', 'may'); },
        a => { hz(a, []); a.chip(null); }];
      L[i]?.(api); return;
    }
    CUE[step]?.[i]?.(api);
  },
  lab: {
    name: 'งานหนึ่งวัน', run: 'เริ่มวันใหม่',
    say: ['ห้องนี้ให้ทำงานหนึ่งวันเต็ม ๆ วันนี้ต้องเพิ่ม timeout ของ PSU จาก 3 เป็น 5 วินาที โดยเพื่อนในทีม push ของใหม่ไว้บนเซิร์ฟเวอร์ตั้งแต่เมื่อวาน',
      'กดคำสั่งในการ์ดตามลำดับที่คิดว่าถูก ทุกคำสั่งทำงานจริงกับโปรเจกต์จำลอง และผลจะขึ้นในเทอร์มินัล',
      'ระวังไฟล์ datalog และ secrets.ini ที่อยู่ในโฟลเดอร์เดียวกัน เพราะ .gitignore ของโปรเจกต์นี้ยังไม่มีชื่อสองไฟล์นี้',
      'ด้านขวาจะเช็กว่าเราทำครบทุกขั้นหรือยัง และแจ้งถ้าพลาดตรงไหน'],
    enter(api) {
      setup(api, 0); labStart(); refresh(api);
      TERM.set(api, 'เทอร์มินัล (โฟลเดอร์ fct)', [{t: '# clone ไว้แล้วตั้งแต่วันแรก วันนี้เช้าวันใหม่', c: 'o'}, '$ ']);
      FILE.set(api, '.gitignore ของโปรเจกต์นี้', R.ignore.map(t => ({t, c: 'w'})));
      api.cardB('คำสั่งที่สั่งไปแล้ว', 'เรียงตามลำดับ', api.logTable(['#', 'คำสั่ง'], 'ยังไม่ได้สั่ง'));
      labCard(api); api.side(labSide(api));
    },
    async go(api) {
      G.cu++; labStart(); refresh(api);
      TERM.set(api, 'เทอร์มินัล (โฟลเดอร์ fct)', [{t: '# เช้าวันใหม่ โปรเจกต์กลับไปเป็นแบบเมื่อวาน', c: 'o'}, '$ ']);
      FILE.set(api, '.gitignore ของโปรเจกต์นี้', R.ignore.map(t => ({t, c: 'w'})));
      api.cardB('คำสั่งที่สั่งไปแล้ว', 'เรียงตามลำดับ', api.logTable(['#', 'คำสั่ง'], 'ยังไม่ได้สั่ง'));
      labCard(api); api.side(labSide(api)); hz(api, [3]);
      await fly(api, 3, 3, '#7a4fc0', 600);
      zchip(api, 3, 'บนเซิร์ฟเวอร์มี commit ใหม่ของเพื่อน');
    }
  }
});
}
