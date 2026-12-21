/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 27 คำสั่ง Linux ที่สถานีทดสอบ
   Facts: TestBench/handbook/summary/p27_linux.py (+ sample outputs from p28_linux2.py, p29_linux3.py)
   Real computation: path resolution, glob, owner/group/other permission check, group add vs replace (usermod -aG / -G),
   grep -c/-i filtering, text pipe. */
{
const CORE_CSS = `
#scene .x27-cab{fill:none;stroke-width:2.6;stroke-linejoin:round;opacity:.75}
#scene .x27-lan{stroke:var(--g)}#scene .x27-fix{stroke:var(--ink2);stroke-dasharray:2 4}
#scene .x27-usb{stroke:var(--fs);opacity:0;transition:opacity .3s}#scene .x27-usb.on{opacity:.85}#scene .x27-usb.hot{stroke:var(--y);opacity:1}
#scene .x27-lan.hot{stroke:var(--y);opacity:1}
#scene .x27-slab.ft{fill:var(--soft)}
#scene .x27-du{fill:var(--r);opacity:.85}
#scene .x27-con{fill:none;stroke:var(--fs);stroke-width:1.2;opacity:.55}
#scene .x27-t .ft{fill:var(--bsoft)}#scene .x27-root .ft{fill:var(--y)}
#scene .x27-t.on .ft,#scene .x27-t.on .fl,#scene .x27-t.on .fr{fill:var(--y);stroke:var(--yink)}
#scene .x27-t.hit .ft{fill:var(--r)}#scene .x27-t.ok .ft{fill:var(--g)}
#scene .nm{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x27-tl{font:600 11px var(--mono);fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
#scene .x27-sb{font:500 12.5px var(--sans);fill:var(--ink2);paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x27-pin path{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x27-pin circle{fill:#3a2900}
#scene .x27-pin.away path{fill:var(--line)}
#scene .x27-scr{fill:#1f2630!important;stroke:var(--fs)}
#scene .x27-mt text{font:500 9px var(--mono);fill:#d8dde2}
#scene .x27-mt .x27-mp{fill:#9fe3b5}#scene .x27-mt .x27-me{fill:#ff9b9b}#scene .x27-mt .x27-mn{fill:#ffd27a}
#scene .x27-key{fill:var(--line);stroke:var(--fs);stroke-width:.6}
#scene .x27-led{fill:var(--g)!important}
#scene .x27-unit .x27-uf{fill:var(--fl)}#scene .x27-unit.on .x27-uf{fill:var(--y);stroke:var(--yink);stroke-width:2}
#scene .x27-pcb{fill:#2f8a57;stroke:#165c35;stroke-width:1}
#scene .x27-ic{fill:#1d2433!important;stroke:#0d1018}
#scene .x27-plate.ft{fill:var(--bsoft);opacity:.9}
#scene .x27-tp{fill:#d9d9d9;stroke:#6b6b6b;stroke-width:1}#scene .x27-tp.bad{fill:var(--r)}#scene .x27-tp.may{fill:var(--y)}
#scene .x27-tpl{font:600 11px var(--mono);fill:#fff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round}
#scene .x27-probe{stroke:#c98a00;stroke-width:3;stroke-linecap:round}
#scene .x27-lcd{fill:#c9d8b0!important}
#scene .x27-lcdt{font:600 10px var(--mono);fill:#1d2433}
#scene .x27-tag rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x27-tag text{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x27-tag{opacity:0;transition:opacity .3s}#scene .x27-tag.on{opacity:1}
#scene .x27-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x27-tag.bad text{fill:var(--r)}
#scene .x27-sheet path{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x27-sheet .fold{fill:none}
#scene .x27-sheet text{font:600 11px var(--mono);fill:var(--blue)}
#scene .x27-sheet.bad path{stroke:var(--r);fill:var(--rsoft)}#scene .x27-sheet.bad text{fill:var(--r)}
#scene .x27-pk rect{fill:var(--y);stroke:#8a6200}#scene .x27-pk text{font:600 11.5px var(--mono);fill:#3a2900}
#scene .x27-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x27-pk.bad text{fill:#fff}
#scene .x27-pk.file rect{fill:var(--bsoft);stroke:var(--blue)}#scene .x27-pk.file text{fill:var(--blue)}
#scene .x27-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x27-pk.ok text{fill:#fff}
#scene .x27-pk,#scene .x27-sheet{transition:opacity .25s}
#scene .x27-core{fill:var(--bsoft)!important}#scene .x27-cfill{fill:var(--g);stroke:none}#scene .x27-cfill.bad{fill:var(--r)}
.x27-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x27-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x27-ps{color:#9fe3b5}.x27-cm{color:#fff}.x27-e{color:#ff9b9b}.x27-n{color:#ffd27a;font-family:var(--sans)}
.x27-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x27-in span{color:#9fe3b5;white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
.x27-in input{flex:1;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x27-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x27-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x27-quick .x27-cc{color:var(--ink2)}.x27-quick .x27-cc.on{background:var(--y);color:#3a2900;border-color:var(--y)}
.x27-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x27-mis{list-style:none;margin:0;padding:0}
.x27-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x27-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x27-mis li.ok i{background:var(--g);color:#fff}
.x27-mis small{display:block;color:var(--ink2);font-size:13px}
.x27-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px 0;font-size:14px}
.x27-row input,.x27-row select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x27-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--mono)}
.x27-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px var(--mono);white-space:pre-wrap;word-break:break-all}
.x27-code mark{background:var(--ysoft);color:var(--yink);padding:0 2px}
`;
/* ===== shared core (same code in b1-27/28/29, class prefix differs) =====
   A small simulated shell: real path resolution (. .. ~ absolute/relative, case-sensitive),
   real glob, real owner/group/other permission check, real text pipe (grep cut sort uniq wc head tail),
   real find -mtime rounding. Outputs of system commands come from the book pages (sample). */
const E = TDX.api.esc;
let SYS = {}, I, FS, SH, TX = [], HOSTS = {}, GROUPS = {}, GID = {}, BUSY = false, ONRUN = null, TYPING = '';
const SIMNOTE = 'บทเรียนนี้จำลองไว้เฉพาะคำสั่งที่อยู่ในหน้าหนังสือ';
const up = p => p.slice(0, p.lastIndexOf('/')) || '/';
const base = p => p.slice(p.lastIndexOf('/') + 1);
const join = (d, n) => d === '/' ? '/' + n : d + '/' + n;
function mkfs(list) {
  const fs = {};
  const dir = p => { if (!fs[p]) { fs[p] = {t: 'd', m: 'rwxr-xr-x', o: 'root', g: 'root'}; if (p !== '/') dir(up(p)); } };
  dir('/');
  for (const [p, o = {}] of list) {
    if (p.endsWith('/')) { const q = p.slice(0, -1) || '/'; dir(q); Object.assign(fs[q], o); }
    else { dir(up(p)); fs[p] = Object.assign({t: 'f', m: 'rw-r--r--', o: 'root', g: 'root', body: []}, o); }
  }
  return fs;
}
function norm(p) {
  if (p === '~' || p.startsWith('~/')) p = SH.home + p.slice(1);
  const out = [];
  for (const s of (p.startsWith('/') ? p : SH.cwd + '/' + p).split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
  return '/' + out.join('/');
}
const kids = d => Object.keys(FS).filter(k => k !== '/' && k !== d && up(k) === d).map(base).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);
function glob(pat) {
  const rx = s => new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
  const abs = pat.startsWith('/'), sep = sh => sh && !sh.endsWith('/') ? '/' : '';
  let cur = [[abs ? '/' : norm(pat.startsWith('~') ? '~' : '.'), abs ? '/' : pat.startsWith('~') ? '~' : '']];
  for (const s of pat.split('/').filter(Boolean)) {
    if (s === '~') continue;
    const nx = [];
    for (const [r, sh] of cur) {
      if (/[*?]/.test(s)) { const R = rx(s); for (const n of kids(r)) if (R.test(n)) nx.push([join(r, n), sh + sep(sh) + n]); }
      else nx.push([s === '..' ? up(r) : join(r, s), sh + sep(sh) + s]);
    }
    cur = nx;
  }
  const hit = cur.filter(([r]) => FS[r]).map(([, s]) => s);
  return hit.length ? hit : [pat];
}
/* permissions: r=4 w=2 x=1, three sets owner group other */
const rwx = n => [...String(n).padStart(3, '0')].map(d => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-')).join('');
const num = s => [0, 3, 6].map(i => (s[i] !== '-') * 4 + (s[i + 1] !== '-') * 2 + (s[i + 2] !== '-') * 1).join('');
const grp = u => GROUPS[u] || [u];
const who = (n, user, groups) => n.o === user ? 0 : groups.includes(n.g) ? 1 : 2;
function can(n, bit, user, groups = grp(user)) { return user === 'root' || n.m[who(n, user, groups) * 3 + bit] !== '-'; }
function words(s) {
  const out = []; let cur = '', q = '', has = false, quoted = false;
  for (const c of s) {
    if (q) { if (c === q) q = ''; else cur += c; }
    else if (c === '"' || c === "'") { q = c; has = quoted = true; }
    else if (c === ' ' || c === '\t') { if (has) out.push({s: cur, q: quoted}); cur = ''; has = quoted = false; }
    else { cur += c; has = true; }
  }
  if (has) out.push({s: cur, q: quoted});
  return out;
}
function splitTop(s, ch) { const out = []; let cur = '', q = ''; for (const c of s) { if (q) { if (c === q) q = ''; cur += c; } else if (c === '"' || c === "'") { q = c; cur += c; } else if (c === ch) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; }
const flags = a => { const f = new Set(), rest = []; for (const x of a) if (/^-[a-zA-Z]+$/.test(x)) [...x.slice(1)].forEach(c => f.add(c)); else rest.push(x); return [f, rest]; };
function readFiles(a, stdin, c) {
  if (!a.length) return stdin || [];
  let all = [];
  for (const x of a) {
    const p = norm(x), n = FS[p];
    if (!n) { c.out.push(['e', `${c.name}: ${x}: No such file or directory`]); continue; }
    if (n.t === 'd') { c.out.push(['e', `${c.name}: ${x}: Is a directory`]); continue; }
    if (!can(n, 0, c.user)) { c.out.push(['e', `${c.name}: ${x}: Permission denied`]); continue; }
    c.ev.push({k: 'read', p}); all = all.concat(n.body || []);
  }
  return all;
}
const nOpt = (a, def) => { let n = def, rest = []; for (let i = 0; i < a.length; i++) { if (a[i] === '-n') n = +a[++i]; else if (/^-\d+$/.test(a[i])) n = +a[i].slice(1); else rest.push(a[i]); } return [n, rest]; };
const longLs = (name, n) => n.t === 'l' ? `${name} -> ${n.to}` : `${n.t === 'd' ? 'd' : n.t === 'c' ? 'c' : '-'}${n.m} 1 ${n.o} ${n.g} ${n.sz ?? (n.t === 'd' ? 4096 : (n.body || []).join('\n').length)} ${n.mt || 'Nov 12 08:00'} ${name}`;
const CMD = {
  pwd: () => [SH.cwd],
  cd(a, s, c) {
    const t = a[0] ?? '~', p = norm(t), n = FS[p];
    if (!n) { c.out.push(['e', `bash: cd: ${t}: No such file or directory`]); return; }
    if (n.t !== 'd') { c.out.push(['e', `bash: cd: ${t}: Not a directory`]); return; }
    c.ev.push({k: 'cd', from: SH.cwd, to: p}); SH.cwd = p;
  },
  ls(a, s, c) {
    const [f, rest] = flags(a), out = [], paths = rest.length ? rest : ['.'];
    for (const x of paths) {
      const p = norm(x), n = FS[p];
      if (!n) { c.out.push(['e', `ls: cannot access '${x}': No such file or directory`]); continue; }
      c.ev.push({k: 'list', p});
      if (n.t === 'd') { const k = kids(p); if (f.has('l')) k.forEach(m => out.push(longLs(m, FS[join(p, m)]))); else if (k.length) out.push(k.join('  ')); }
      else out.push(f.has('l') ? longLs(x, n) : x);
    }
    return out;
  },
  cat: (a, s, c) => readFiles(a, s, c),
  head(a, s, c) { const [n, r] = nOpt(a, 10); return readFiles(r, s, c).slice(0, n); },
  tail(a, s, c) {
    const fo = a.includes('-f'), [n, r] = nOpt(a.filter(x => x !== '-f'), 10), L = readFiles(r, s, c);
    if (fo && r.length && FS[norm(r[0])]) { SH.follow = norm(r[0]); c.ev.push({k: 'follow', p: SH.follow}); }
    return L.slice(Math.max(0, L.length - n));
  },
  grep(a, s, c) {
    const [f, r] = flags(a); if (!r.length) { c.out.push(['e', 'Usage: grep [OPTION]... PATTERNS [FILE]...']); return; }
    const pat = r[0], L = readFiles(r.slice(1), s, c), ci = f.has('i');
    const hit = L.filter(l => ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat));
    c.ev.push({k: 'grep', pat, n: hit.length});
    return f.has('c') ? [String(hit.length)] : hit;
  },
  cut(a, s) {
    let d = '\t', fl = 1;
    for (let i = 0; i < a.length; i++) { if (a[i] === '-d') d = a[++i]; else if (a[i].startsWith('-d')) d = a[i].slice(2); else if (a[i] === '-f') fl = +a[++i]; else if (a[i].startsWith('-f')) fl = +a[i].slice(2); }
    return (s || []).map(l => l.split(d)[fl - 1] ?? l);
  },
  sort(a, s) {
    const [f] = flags(a), lead = l => parseFloat(l.trim()) || 0;
    let L = (s || []).slice().sort((x, y) => f.has('n') ? lead(x) - lead(y) || (x < y ? -1 : x > y) : x < y ? -1 : x > y ? 1 : 0);
    if (f.has('r')) L.reverse();
    if (f.has('u')) L = L.filter((l, i) => i === 0 || l !== L[i - 1]);
    return L;
  },
  uniq(a, s) {
    const out = []; for (const l of s || []) { const last = out[out.length - 1]; if (last && last[1] === l) last[0]++; else out.push([1, l]); }
    return a.includes('-c') ? out.map(([n, l]) => String(n).padStart(7) + ' ' + l) : out.map(x => x[1]);
  },
  wc(a, s, c) { const r = a.filter(x => x !== '-l'), L = r.length ? readFiles(r, null, c) : s || []; return [String(L.length) + (r.length ? ' ' + r[0] : '')]; },
  chmod(a, s, c) {
    const [m, x] = a, p = norm(x || ''), n = FS[p];
    if (!/^[0-7]{3}$/.test(m || '')) { c.out.push(['e', 'chmod: บทเรียนนี้จำลองเฉพาะแบบตัวเลข 3 หลัก เช่น chmod 664 ชื่อไฟล์']); return; }
    if (!n) { c.out.push(['e', `chmod: cannot access '${x}': No such file or directory`]); return; }
    if (c.user !== 'root' && n.o !== c.user) { c.out.push(['e', `chmod: changing permissions of '${x}': Operation not permitted`]); return; }
    n.m = rwx(m); c.ev.push({k: 'meta', p});
  },
  chown(a, s, c) {
    const [og, x] = a, p = norm(x || ''), n = FS[p];
    if (!n) { c.out.push(['e', `chown: cannot access '${x}': No such file or directory`]); return; }
    if (c.user !== 'root') { c.out.push(['e', `chown: changing ownership of '${x}': Operation not permitted`]); return; }
    const [o, g] = (og || '').split(':'); if (o) n.o = o; if (g) n.g = g; c.ev.push({k: 'meta', p});
  },
  id(a, s, c) {
    const u = a[0] || SH.user; if (!GROUPS[u]) { c.out.push(['e', `id: '${u}': no such user`]); return; }
    const g = GROUPS[u], f = x => `${GID[x] ?? 1000}(${x})`;
    c.ev.push({k: 'id', u}); return [`uid=${GID[u] ?? 1000}(${u}) gid=${f(g[0])} groups=${g.map(f).join(',')}`];
  },
  usermod(a, s, c) {
    if (c.user !== 'root') { c.out.push(['e', 'usermod: Permission denied.']); return; }
    const u = a[a.length - 1], gi = a.findIndex(x => x === '-aG' || x === '-G' || x === '-Ga'), g = a[gi + 1];
    if (!GROUPS[u] || gi < 0 || !g) { c.out.push(['e', 'usermod: ' + SIMNOTE + ' (sudo usermod -aG กลุ่ม user)']); return; }
    const add = a[gi] !== '-G', before = GROUPS[u].slice();
    GROUPS[u] = add ? [...new Set([...GROUPS[u], ...g.split(',')])] : [GROUPS[u][0], ...g.split(',')];
    c.ev.push({k: 'usermod', u, add, lost: before.filter(x => !GROUPS[u].includes(x))});
  },
  du(a, s, c) {
    const [, r] = flags(a);
    return r.map(x => { const n = FS[norm(x)]; if (!n) { c.out.push(['e', `du: cannot access '${x}': No such file or directory`]); return null; } c.ev.push({k: 'list', p: norm(x)}); return `${n.du || '4.0K'}\t${x}`; }).filter(Boolean);
  },
  find(a, s, c) {
    const d = a[0], root = norm(d || '.'); let name = null, mt = null, del = false;
    for (let i = 1; i < a.length; i++) { if (a[i] === '-name') name = a[++i]; else if (a[i] === '-mtime') mt = a[++i]; else if (a[i] === '-delete') del = true; }
    if (!FS[root]) { c.out.push(['e', `find: '${d}': No such file or directory`]); return; }
    const R = name && new RegExp('^' + name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const hit = Object.keys(FS).filter(k => k.startsWith(root === '/' ? '/' : root + '/') && FS[k].t === 'f').sort().filter(k => {
      if (R && !R.test(base(k))) return false;
      if (mt) { const days = Math.floor(FS[k].age ?? 0), n = +mt.replace(/^[+-]/, ''); return mt[0] === '+' ? days > n : mt[0] === '-' ? days < n : days === n; }
      return true;
    });
    const show = hit.map(k => (d.startsWith('/') ? k : k.replace(root, d.replace(/\/$/, ''))));
    c.ev.push({k: 'find', hit});
    if (del) { c.out.push(['n', '# บทเรียนนี้จะไม่ลบให้จริง เพราะการลบ datalog ต้องได้รับอนุมัติจากพี่เลี้ยงหรือ QA ก่อน และลบแล้วไม่มีถังขยะให้กู้คืน']); return show; }
    return show;
  },
  tar(a, s, c) {
    const op = a[0] || '', name = a[1], files = a.slice(2);
    if (/c/.test(op) && /f/.test(op)) {
      const ok = files.filter(x => FS[norm(x)]);
      files.filter(x => !FS[norm(x)]).forEach(x => c.out.push(['e', `tar: ${x}: Cannot stat: No such file or directory`]));
      const p = norm(name); FS[p] = {t: 'f', m: 'rw-r--r--', o: SH.user, g: SH.user, tar: ok, body: [], sz: ok.length * 4096};
      c.ev.push({k: 'tar', p, files: ok.map(norm)}); return;
    }
    if (/t/.test(op)) { const n = FS[norm(name || '')]; if (!n || !n.tar) { c.out.push(['e', `tar: ${name}: Cannot open: No such file or directory`]); return; } c.ev.push({k: 'read', p: norm(name)}); return n.tar.slice(); }
    c.out.push(['e', 'tar: ' + SIMNOTE + ' (czf สร้าง tzf ดูรายชื่อ)']);
  },
  ssh(a, s, c) {
    const m = (a[0] || '').match(/^(?:([\w.-]+)@)?([\w.-]+)$/);
    if (!m) { c.out.push(['e', 'usage: ssh user@เครื่อง']); return; }
    const user = m[1] || SH.user, host = m[2];
    if (!HOSTS[host]) { c.out.push(['e', `ssh: Could not resolve hostname ${host}: Name or service not known`]); return; }
    if (SH.changed && SH.changed === host) {
      ['@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@', '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @', '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@'].forEach(l => c.out.push(['e', l]));
      c.out.push(['n', '# ห้ามกดผ่านเอง ให้แจ้ง IT ก่อน เพราะเครื่องปลายทางอาจไม่ใช่เครื่องเดิมแล้ว']); c.ev.push({k: 'sshbad', host}); return;
    }
    if (!SH.known.includes(host)) { SH.ask = {host, user}; c.out.push(['n', `# นี่เป็นครั้งแรกที่เข้า ${host} ระบบจึงขอให้ยืนยัน fingerprint ของเครื่องก่อน`]); c.out.push(['o', 'Are you sure you want to continue connecting (yes/no)?']); return; }
    sshIn(host, user, c);
  },
  exit(a, s, c) {
    const top = SH.stack.pop();
    if (!top) { c.out.push(['n', '# ตอนนี้เราอยู่บนเครื่องตรงหน้าอยู่แล้ว ไม่มี ssh ค้างให้ออก']); return; }
    const from = SH.host; Object.assign(SH, top); FS = HOSTS[SH.host];
    c.out.push(['o', 'logout']); c.out.push(['o', `Connection to ${from} closed.`]); c.ev.push({k: 'exit', host: from});
  },
  scp(a, s, c) {
    const [src, dst] = a, rem = x => (x || '').match(/^(?:([\w.-]+)@)?([\w.-]+):(.*)$/);
    const rs = rem(src), rd = rem(dst);
    if (!src || !dst || (!rs && !rd)) { c.out.push(['e', 'usage: scp ต้นทาง ปลายทาง (ฝั่งเครื่องอื่นเขียน user@เครื่อง:path)']); return; }
    const host = (rs || rd)[2]; if (!HOSTS[host]) { c.out.push(['e', `ssh: Could not resolve hostname ${host}: Name or service not known`]); return; }
    const save = {FS, cwd: SH.cwd, home: SH.home};
    const at = (h, p) => { FS = HOSTS[h]; if (h !== SH.host) { SH.cwd = SH.home = '/home/' + (rs || rd)[1]; } const r = norm(p || '.'); FS = save.FS; SH.cwd = save.cwd; SH.home = save.home; return r; };
    const sp = rs ? at(host, rs[3]) : norm(src), sfs = rs ? HOSTS[host] : FS, node = sfs[sp];
    if (!node || node.t !== 'f') { c.out.push(['e', `scp: ${rs ? rs[3] : src}: No such file or directory`]); return; }
    let dp = rd ? at(host, rd[3]) : norm(dst); const dfs = rd ? HOSTS[host] : FS;
    if (dfs[dp] && dfs[dp].t === 'd') dp = join(dp, base(sp));
    dfs[dp] = JSON.parse(JSON.stringify(node)); dfs[dp].o = SH.user; dfs[dp].g = SH.user;
    c.out.push(['o', `${base(sp)}                         100%   ${(node.body || []).join('\n').length || 4}     1.2MB/s   00:00`]);
    c.ev.push({k: 'scp', host, dir: rs ? 'in' : 'out', p: rs ? dp : sp});
  },
  clear() { TX = []; }
};
function sshIn(host, user, c) {
  SH.stack.push({host: SH.host, user: SH.user, cwd: SH.cwd, home: SH.home});
  SH.host = host; SH.user = user; SH.home = SH.cwd = '/home/' + user; FS = HOSTS[host];
  if (!FS[SH.home]) FS[SH.home] = {t: 'd', m: 'rwxr-xr-x', o: user, g: user};
  c.ev.push({k: 'ssh', host});
}
const prompt = () => `${SH.user}@${SH.host}:${SH.cwd === SH.home ? '~' : SH.cwd.startsWith(SH.home + '/') ? '~' + SH.cwd.slice(SH.home.length) : SH.cwd}${SH.user === 'root' ? '#' : '$'}`;
function exec(line) {
  const ev = [], out = [];
  let s = line.trim(); if (!s) return {ev, out, ok: true};
  if (SH.ask) {
    const {host, user} = SH.ask; SH.ask = null;
    if (s === 'yes') { SH.known.push(host); out.push(['o', `Warning: Permanently added '${host}' to the list of known hosts.`]); sshIn(host, user, {ev, out}); }
    else out.push(['e', 'Host key verification failed.']);
    return {ev, out, ok: s === 'yes'};
  }
  let red = null; const m = s.match(/\s(>>?)\s*([^\s|>]+)\s*$/);
  if (m) { red = {app: m[1] === '>>', a: m[2]}; s = s.slice(0, m.index); }
  let data = null, ok = true;
  for (const st of splitTop(s, '|')) {
    let w = words(st.trim()), user = SH.user;
    if (!w.length) { out.push(['e', "bash: syntax error near unexpected token `|'"]); ok = false; break; }
    if (w[0].s === 'sudo') { w = w.slice(1); user = 'root'; ev.push({k: 'sudo'}); if (!w.length) break; }
    const name = w[0].s, f = CMD[name] || SYS[name];
    if (!f) { out.push(['e', `${name}: ${SIMNOTE}`]); ok = false; data = null; break; }
    const a = w.slice(1).flatMap(x => !x.q && /[*?]/.test(x.s) ? glob(x.s) : [x.s]);
    data = f(a, data, {user, ev, out, name}) || [];
  }
  if (red && ok && data) {
    const p = norm(red.a), n = FS[p];
    if (n && !can(n, 1, SH.user)) out.push(['e', `bash: ${red.a}: Permission denied`]);
    else { const old = n && red.app ? n.body : []; FS[p] = Object.assign(n || {t: 'f', m: 'rw-r--r--', o: SH.user, g: SH.user}, {body: old.concat(data)}); ev.push({k: 'write', p, app: red.app, n: data.length, over: !!n && !red.app}); }
  } else if (data) data.forEach(l => out.push(['o', l]));
  return {ev, out, ok: ok && !out.some(o => o[0] === 'e')};
}
function run(line) {
  TX.push(['p', prompt(), line]);
  const r = exec(line);
  r.out.forEach(o => TX.push(o));
  if (SH.follow && r.ev.some(e => e.k === 'follow')) TX.push(['n', '# tail -f กำลังตามดูบรรทัดใหม่อยู่ ถ้าจะหยุดให้กด Ctrl+C']);
  if (TX.length > 300) TX.splice(0, TX.length - 300);
  termRender(); ONRUN && ONRUN(line, r);
  return r;
}
function ctrlC() { if (!SH.follow) return false; SH.follow = null; TX.push(['o', '^C']); termRender(); return true; }

/* ---------- terminal in a card ---------- */
const txLine = t => t[0] === 'p' ? `<div><span class="x27-ps">${E(t[1])}</span> <span class="x27-cm">${E(t[2])}</span></div>` : `<div class="x27-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(h = 210, quick = []) {
  return `<div class="x27-term" style="height:${h}px"><div class="x27-out" id="x27out">${TX.map(txLine).join('')}</div>
  <label class="x27-in"><span id="x27ps">${E(prompt())}</span><input id="x27cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x27-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}<button data-cc="1" class="x27-cc">Ctrl+C</button></div>` : ''}`;
}
function termRender() {
  const o = document.getElementById('x27out'); if (!o) return;
  o.innerHTML = TX.map(txLine).join(''); o.scrollTop = o.scrollHeight;
  const p = document.getElementById('x27ps'); if (p) p.textContent = prompt();
  document.querySelectorAll('.x27-cc').forEach(b => b.classList.toggle('on', !!SH.follow));
}
function userRun(api, line) {
  if (SH.follow && line.trim() === '') return;
  if (SH.follow) ctrlC();
  const r = run(line);
  if (BUSY) { sync(api); return r; }
  BUSY = true; animate(api, r.ev).catch(() => {}).finally(() => { BUSY = false; sync(api); });
  return r;
}
function wireTerm(api, extra) {
  const hist = SH.hist; let hi = hist.length;
  api.A.onkeydown = e => {
    if (e.target.id !== 'x27cmd') return;
    if (e.key === 'c' && e.ctrlKey) { if (ctrlC()) { e.preventDefault(); sync(api); } return; }
    if (e.key === 'ArrowUp' && hist.length) { hi = Math.max(0, hi - 1); e.target.value = hist[hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); e.target.value = hist[hi] || ''; e.preventDefault(); }
    if (e.key !== 'Enter') return;
    const v = e.target.value; e.target.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; }
    userRun(api, v); extra && extra(v);
  };
  api.A.onclick = e => {
    const b = e.target.closest('[data-cmd],[data-cc]'); if (!b) return extra && extra(null, e);
    if (b.dataset.cc) { ctrlC(); sync(api); return; }
    const v = b.dataset.cmd, inp = document.getElementById('x27cmd'); SH.hist.push(v);
    userRun(api, v); extra && extra(v); inp && inp.focus({preventScroll: true});
  };
}

/* ---------- station scene ---------- */
const TILE = {}; // path -> [x, y]
const tileOf = p => { for (let q = p; ; q = up(q)) { if (TILE[q]) return q; if (q === '/') return '/'; } };
const tilePt = (p, z = .9) => { const [x, y] = TILE[tileOf(p)]; return I.P(x, y, z); };
const MON = [3.35, .9, 5.35];
const LAN = [[2.4, .65, 2.8], [2.9, .65, .04], [2.9, -1.4, .04], [9.8, -1.4, .04], [9.8, -4, .04], [9.8, -4, 3.3]];
const LAN_MES = [[9.8, -1.4, .04], [13.1, -1.4, .04], [13.1, -4.2, .04], [13.1, -4.2, 1.3]];
const FIXC = [[12.6, 1.2, .5], [11.8, 1.2, .04], [11.8, 2.0, .04], [2.9, 2.0, .04], [2.4, 2.0, 1.5]];
const USB0 = [[2.4, 2.5, .9], [2.9, 2.5, .04], [2.9, 4.1, .04], [9.2, 4.1, .04], [9.2, 3.3, .04], [9.6, 3.3, .45]];
const USB1 = [[2.4, 2.85, .9], [3.15, 2.85, .04], [3.15, 4.3, .04], [12.75, 4.3, .04], [12.75, 4.9, .25]];
const P3 = a => a.map(p => I.P(...p));
function station(api, o) {
  I = api.iso(27, 520, 150);
  const {box, fy, fx, top, text, line, poly, pts, P} = I, f = v => v.toFixed(1);
  let s = I.grid(-6, 18, -8, 17, 2);
  // network + fixture cables (floor, drawn first)
  s += `<polyline class="x27-cab x27-lan" id="x27lan" points="${pts(LAN)}"/><polyline class="x27-cab x27-lan" points="${pts(LAN_MES)}"/>`;
  s += `<polyline class="x27-cab x27-fix" id="x27fixc" points="${pts(FIXC)}"/>`;
  if (o.usb) s += `<polyline class="x27-cab x27-usb" id="x27u0" points="${pts(USB0)}"/><polyline class="x27-cab x27-usb" id="x27u1" points="${pts(USB1)}"/>`;
  // disk slab with folder tree
  s += box(-4.7, 4.5, 0, 8.0, 12.0, .55, 'x27-slab');
  s += `<polygon id="x27du" class="x27-du" points="${pts([[2.6, 4.7, .1], [2.6, 4.7, .1], [2.6, 4.7, .45], [2.6, 4.7, .45]])}"/>`;
  s += text(-.7, 16.5, 0, o.diskName || 'ดิสก์ของสถานี', 'x27-sb', 22);
  for (const [p, , d, r] of o.tiles) TILE[p] = [-3.7 + d * 2.0, 5.3 + r * 1.3];
  for (const [p] of o.tiles) if (p !== '/') {
    const [x, y] = TILE[p], [px, py] = TILE[tileOf(up(p))];
    s += `<polyline class="x27-con" points="${pts([[px, py, .56], [px, y, .56], [x - .7, y, .56]])}"/>`;
  }
  let tl = ''; // folder names go on top of every tile so the next tile does not hide them
  for (const [p, lab] of o.tiles) {
    const [x, y] = TILE[p];
    s += `<g class="x27-t ${p === '/' ? 'x27-root' : ''}" data-p="${E(p)}">${box(x - .72, y - .4, .55, 1.44, .8, .26, 'x27-tf')}</g>`;
    tl += text(x, y, .85, lab, 'x27-tl', -3);
  }
  s += tl;
  s += `<g id="x27pin" class="x27-pin"><path d="M0 0 L-7 -14 A8 8 0 1 1 7 -14 Z"/><circle cy="-17" r="3.2"/></g>`;
  // PC tower
  s += box(.6, 0, 0, 1.8, 3.2, 3.8, 'x27-pc');
  s += fy(3.2, .85, 2.15, 3.0, 3.25, 'dk') + fy(3.2, .85, 2.15, 2.6, 2.8, 'dk') + fy(3.2, 1.85, 2.1, .4, .6, 'x27-led');
  s += fx(2.4, 2.3, 2.7, .8, 1.0, 'dk') + fx(2.4, 2.75, 3.1, .8, 1.0, 'dk') + fx(2.4, .4, .9, 2.55, 2.95, 'dk');
  if (o.cores) for (let k = 0; k < 4; k++) s += fx(2.4, .35 + k * .6, .8 + k * .6, 1.5, 2.3, 'x27-core') + `<polygon class="x27-cfill" id="x27c${k}" points=""/>`;
  s += text(.9, 1.6, 3.8, 'ts-ict-03', 'nm', -12);
  // monitor + keyboard
  s += box(5.4, 1.0, 0, 2, 1, .12) + box(6.1, 1.25, .12, .6, .4, 1.2);
  s += box(2.9, .6, 1.3, 7.6, .3, 4.7, 'x27-mon') + fy(.9, 3.1, 10.3, 1.5, 5.8, 'x27-scr');
  const [mx, my] = P(...MON);
  s += `<g id="x27mon" class="x27-mt" transform="translate(${f(mx)},${f(my)}) skewY(30)"></g>`;
  s += box(3.6, 2.4, 0, 5.4, 1.5, .2, 'x27-kb');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.21, 3.8 + k * .51, 4.15 + k * .51, 2.55 + r * .42, 2.85 + r * .42, 'x27-key');
  // rack + MES
  s += box(8.6, -6.6, 0, 2.4, 2.6, 5.6, 'x27-rack');
  for (let k = 0; k < 4; k++) s += `<g class="x27-unit" id="x27unit${k}">${fy(-4, 8.8, 10.8, .4 + k * 1.3, 1.4 + k * 1.3, 'x27-uf')}${fy(-4, 10.3, 10.55, .8 + k * 1.3, 1.0 + k * 1.3, 'x27-led')}</g>`;
  s += text(9.8, -5.3, 5.6, 'rack-ts-01', 'nm', -12) + text(9.8, -5.3, 5.6, 'เครื่องในแร็ก', 'x27-sb', 4);
  s += box(12.2, -6.4, 0, 1.8, 2.2, 2.6, 'x27-mes') + fy(-4.2, 12.4, 13.8, 1.6, 2.2, 'dk');
  s += text(13.1, -5.3, 2.6, 'MES', 'nm', -12) + text(13.1, -5.3, 2.6, 'ระบบเก็บผล', 'x27-sb', 4);
  // ICT fixture + board
  s += box(12.6, -.2, 0, 3.4, 2.6, 1.0) + top(1.01, 12.9, 15.7, .1, 2.1, 'x27-pcb') + box(13.5, .5, 1.01, .9, .8, .16, 'x27-ic');
  for (const [a, b] of [[12.8, 0], [15.6, 0], [12.8, 2.0], [15.6, 2.0]]) s += box(a, b, 1.0, .2, .2, 1.5);
  s += `<line class="x27-probe" id="x27probe" x1="0" y1="0" x2="0" y2="0"/>`;
  s += box(12.7, -.1, 2.5, 3.2, 2.4, .22, 'x27-plate');
  const [tx, ty] = P(14.9, 1.5, 1.02);
  s += `<ellipse id="x27tp" class="x27-tp" cx="${f(tx)}" cy="${f(ty)}" rx="5" ry="3"/>` + text(14.9, 1.5, 1.02, 'TP17', 'x27-tpl', 15);
  s += text(16.6, .2, 0, 'fixture ICT', 'nm', 20) + text(16.6, .2, 0, 'บอร์ดที่ทดสอบ (DUT)', 'x27-sb', 36);
  if (o.usb) {
    s += box(9.6, 2.6, 0, 2.2, 1.4, 1.1, 'x27-dmm') + fy(4.0, 9.8, 11.1, .5, .95, 'x27-lcd') + fy(4.0, 11.25, 11.6, .45, .75, 'dk');
    const [dx, dy] = P(9.9, 4.0, .6); s += `<g transform="translate(${f(dx)},${f(dy)}) skewY(30)"><text id="x27dmmv" class="x27-lcdt" x="0" y="0"></text></g>`;
    s += text(10.7, 4.0, 0, 'DMM', 'nm', 20);
    s += box(12.3, 4.9, 0, .9, .95, .45, 'x27-scan') + box(12.4, 5.0, .45, .5, .6, .6, 'x27-scan') + text(12.75, 5.85, 0, 'สแกนเนอร์', 'x27-sb', 20);
    for (const k of [0, 1]) s += `<g class="x27-tag" id="x27tag${k}"><rect x="-48" y="-11" width="96" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  }
  s += `<g id="x27sheet" class="x27-sheet" style="opacity:0"><path d="M-9 -12 h12 l6 6 v18 h-18 z"/><path class="fold" d="M3 -12 v6 h6"/><text x="12" y="4"></text></g>`;
  for (let k = 0; k < 4; k++) s += `<g id="x27pk${k}" class="x27-pk" style="opacity:0"><rect x="-30" y="-11" width="60" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  return s;
}
function screen(api) {
  const g = api.q('#x27mon'); if (!g) return;
  const flat = TX.map(t => t[0] === 'p' ? [t[1] + ' ' + t[2], 'p'] : [t[1], t[0]]);
  if (TYPING != null && TYPING !== '') flat.push([prompt() + ' ' + TYPING + '▌', 'p']); else flat.push([prompt() + ' ▌', 'p']);
  const L = flat.slice(-6), cut = s => s.length > 28 ? s.slice(0, 27) + '…' : s;
  g.innerHTML = L.map(([s, c], i) => `<text y="${i * 12}" class="x27-m${c}">${E(cut(s))}</text>`).join('');
}
const pinXY = p => { const [x, y] = TILE[tileOf(p)]; return I.P(x + .6, y + .1, .82); };
function tilesOn(api, p, cls = 'on') { api.qa('.x27-t').forEach(t => t.classList.toggle(cls, p != null && (Array.isArray(p) ? p : [p]).map(tileOf).includes(t.dataset.p))); }
function token(api, id, label, cls = '') { const g = api.q(id); g.querySelector('text').textContent = label; g.setAttribute('class', (id === '#x27sheet' ? 'x27-sheet ' : 'x27-pk ') + cls); g.style.opacity = 1; return g; }
const arc = (a, b, h = 60) => { const n = 14, out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * h]); } return out; };
const monPt = () => I.P(6.7, .9, 3.6);
const ANIM = {
  async cd(api, e) { const pin = api.q('#x27pin'); tilesOn(api, e.to); api.pan(pinXY(e.to)[0]); await api.along(pin, arc(pinXY(e.from), pinXY(e.to), 40), 650); },
  async read(api, e) { if (!TILE['/'] || SH.stack.length) return; tilesOn(api, e.p); const g = token(api, '#x27sheet', base(e.p)); await api.along(g, arc(tilePt(e.p), monPt(), 70), 900); g.style.opacity = 0; },
  async write(api, e) { tilesOn(api, e.p); const g = token(api, '#x27sheet', base(e.p), e.over ? 'bad' : ''); await api.along(g, arc(monPt(), tilePt(e.p), 70), 900); g.style.opacity = 0; },
  async list(api, e) { if (SH.stack.length) return; tilesOn(api, e.p); await api.sleep(350); },
  async find(api, e) { tilesOn(api, e.hit.length ? e.hit : null, 'hit'); await api.sleep(700); },
  async ssh(api, e) { await lanTrip(api, 'ssh', false); },
  async exit(api, e) { await lanTrip(api, 'exit', true); },
  async scp(api, e) { await lanTrip(api, base(e.p).slice(0, 12), e.dir === 'in', 'file'); if (e.dir === 'in') { tilesOn(api, e.p); } },
  async sshbad(api) { await lanTrip(api, 'ssh', false, 'bad', true); }
};
async function lanTrip(api, label, back, cls = '', bounce) {
  const pts = P3(LAN), g = token(api, '#x27pk0', label, cls);
  api.pan(pts[3][0]);
  await api.along(g, back ? pts.slice().reverse() : pts, 1300, true);
  if (bounce) await api.along(g, pts.slice().reverse(), 900, true);
  g.style.opacity = 0;
}
async function animate(api, ev) { for (const e of ev) { const f = ANIM[e.k]; if (f) await f(api, e); } }
function syncCore(api) {
  const local = !SH.stack.length;
  api.at('#x27pin', pinXY(local ? SH.cwd : (SH.stack[0] || SH).cwd));
  api.q('#x27pin').classList.toggle('away', !local);
  api.q('#x27unit2').classList.toggle('on', SH.host === 'rack-ts-01');
  screen(api);
}
/* ---------- motion that follows the teacher ----------
   The engine calls cue(api, step, i) before each sentence, voice on or off. cue() lights what the sentence names
   (CUES table) and moves NOW forward; the step script below waits for NOW with waitSay(), which also gives up as soon
   as the teacher has finished, so nothing waits forever. While the step plays, the ambient loop keeps data flowing
   on the cables in LIVE, rings the "you are here" pin and pulses whatever FOCUS points at. */
let NOW = -1, FOCUS = '', LIVE = [];
const talking = () => !!document.querySelector('#teach li.now');
async function waitSay(api, i) {
  for (let t = 0; t < 600; t++) {
    if (NOW >= i) return;
    if (!talking() && t > 3) return;
    await api.sleep(100);
  }
}
function setFocus(api, sel) {
  if (FOCUS) try { api.qa(FOCUS).forEach(el => { el.style.opacity = ''; }); } catch (e) {}
  FOCUS = sel || '';
}
const X = (t, c, f, p, w) => api => { if (p !== undefined) tilesOn(api, p); if (t) chipMon(api, t, c); setFocus(api, f); if (w) LIVE = w; };
function ensureFx(api) {
  if (!api.q('.x27-flow')) api.qa('.x27-cab').forEach((c, i) => { const n = c.cloneNode(); n.removeAttribute('id'); n.setAttribute('class', 'x27-flow'); n.dataset.of = c.id === 'x27lan' ? 'rack' : c.id === 'x27fixc' ? 'fix' : c.id === 'x27u0' ? 'usb' : c.classList.contains('x27-lan') ? 'mes' : 'c' + i; c.after(n); });
  const pin = api.q('#x27pin'); if (pin && !pin.querySelector('.x27-ring')) pin.insertAdjacentHTML('afterbegin', '<circle class="x27-ring" cy="-17" r="8"/>');
}
function fxFrame(api, ph) {
  api.qa('.x27-flow').forEach(fl => { const cab = fl.previousElementSibling, on = LIVE.includes(fl.dataset.of) && (!cab || +getComputedStyle(cab).opacity > .1); fl.style.opacity = on ? 1 : 0; if (on) fl.style.strokeDashoffset = (-ph * 64).toFixed(1); });
  const r = api.q('.x27-ring'), q = ph % 1; if (r) { r.setAttribute('r', (8 + 12 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
  if (FOCUS) api.qa(FOCUS).forEach(el => { el.style.opacity = (.35 + .65 * Math.abs(Math.cos(ph * Math.PI))).toFixed(2); });
}
async function ambient(api, st) {
  ensureFx(api);
  let n = 0;
  for (;;) {
    await api.tween(1000, e => fxFrame(api, n + e));
    n++;
    if (st.done && !talking()) break;
  }
  setFocus(api, ''); fxFrame(api, 0); api.qa('.x27-flow').forEach(fl => { fl.style.opacity = 0; });
}
function labPulse(api) {
  ensureFx(api);
  api.tween(3200, e => fxFrame(api, e * 3)).then(() => setFocus(api, ''), () => {});
}

/* ---------- b1-27 data (ตัวอย่างจากหน้า 27 และหน้า 28–29 ของเล่ม 1) ---------- */
const LOG0 = ['08:30 INFO  board SN2611 start'];
const LOGN = ['08:31 WARN  TP17 no contact, retry', '08:32 WARN  TP17 no contact, retry', '08:33 ERROR TP17 FAIL'];
const TILES = [['/', '/', 0, 4], ['/etc', 'etc', 1, 0], ['/opt', 'opt', 1, 1], ['/opt/testexec', 'testexec', 2, 1], ['/opt/testexec/bin', 'bin', 3, 1], ['/opt/testexec/config', 'config', 3, 2],
  ['/var', 'var', 1, 3], ['/var/log', 'log', 2, 3], ['/var/log/testexec', 'testexec', 3, 3], ['/dev', 'dev', 1, 4], ['/data', 'data', 1, 5], ['/data/datalog', 'datalog', 2, 5], ['/data/outbox', 'outbox', 2, 6],
  ['/tmp', 'tmp', 1, 7], ['/home', 'home', 1, 8], ['/home/tdev', 'tdev', 2, 8]];
GID = {tdev: 1000, operator: 1001, testdev: 1002, dialout: 20};
let API, SESS, PLUG, TTY, DISK, VISITED, BMODE, GPAT = 'WARN', GI = false, GC = false, GTAIL = 0, SYM = 0, DONE = [];
const PS = [['eng2', 4321, 386, 'python3 analyze.py'], ['tdev', 1187, 12, 'testexec-agent'], ['root', 642, 1, 'systemd-journald']];
SYS = {
  uptime: () => [' 09:12:44 up 12 days,  3:02,  2 users,  load average: 7.02, 6.85, 6.40'],
  nproc: () => ['4'],
  ps(a) { const rows = a.join(' ').includes('--sort=-%cpu') ? PS.slice().sort((x, y) => y[2] - x[2]) : PS; return ['USER   PID   %CPU  COMMAND        # ตัดคอลัมน์อื่นออก', ...rows.map(r => `${r[0].padEnd(6)} ${String(r[1]).padEnd(5)} ${String(r[2]).padStart(4)}  ${r[3]}`)]; },
  df(a, s, c) { c.ev.push({k: 'disk'}); return ['Filesystem      Size  Used Avail Use% Mounted on', '/dev/sdb1       916G  870G     0 100% /data']; },
  lsusb: () => ['Bus 001 Device 009: ID 0403:6001 Future Technology Devices International, Ltd FT232 Serial (UART) IC'],
  dmesg: (a, s, c) => { c.ev.push({k: 'usbdev'}); return ['[ 8120.441022] usb 1-3: USB disconnect, device number 7', '[ 9311.025310] usb 1-3: USB disconnect, device number 9']; },
  systemctl: (a, s, c) => a[0] === 'status' && a[1] === 'test-agent' ? ['× test-agent.service - Test agent', '     Active: failed (Result: exit-code)', '    Process: 812 ExecStart=/usr/bin/pyhton3 /opt/testexec/bin/agent.py (code=exited, status=203/EXEC)'] : (c.out.push(['e', 'systemctl: ' + SIMNOTE + ' (systemctl status test-agent)']), []),
  journalctl: () => ['test-agent.service: Failed at step EXEC spawning /usr/bin/pyhton3: No such file or directory'],
  date: () => ['Thu Nov  5 08:10:31 +07 2026'],
  timedatectl: () => ['               Local time: Thu 2026-11-05 08:10:31 +07', 'System clock synchronized: no', '              NTP service: inactive'],
  kill: (a, s, c) => { c.out.push(['n', '# บทเรียนนี้ไม่ปิดโปรแกรมให้จริง ก่อน kill ต้องบอกเจ้าของโปรแกรมก่อน และห้าม kill ระหว่างที่บอร์ดกำลังทดสอบ']); }
};
function reset() {
  HOSTS = {
    'ts-ict-03': mkfs([
      ['/etc/'], ['/opt/testexec/bin/'], ['/opt/testexec/config/station.yaml', {body: ['station: ts-ict-03', 'datalog_dir: /data/datalog']}],
      ['/opt/testexec/README.txt', {body: ['README ของโปรแกรมทดสอบ (ตัวอย่าง)']}],
      ['/var/log/testexec/agent.log', {o: 'tdev', g: 'testdev', m: 'rw-rw-r--', body: LOG0.slice()}],
      ['/dev/ttyUSB0', {t: 'c', m: 'rw-rw----', o: 'root', g: 'dialout', sz: '188, 0'}],
      ['/dev/serial/by-id/usb-FTDI_DMM_A1B2C3-if00-port0', {t: 'l', to: '../../ttyUSB0'}],
      ['/home/tdev/', {o: 'tdev', g: 'tdev'}], ['/home/operator/', {o: 'operator', g: 'operator'}],
      ['/data/datalog/', {du: '859G'}], ['/data/datalog/2026-11-12/LOT2611-07.csv', {o: 'tdev', g: 'testdev'}], ['/data/outbox/', {du: '11G'}], ['/tmp/', {m: 'rwxrwxrwt'}]
    ]),
    'rack-ts-01': mkfs([['/home/tdev/', {o: 'tdev', g: 'tdev'}], ['/var/log/']])
  };
  GROUPS = {tdev: ['tdev', 'testdev'], operator: ['operator', 'testdev']};
  SESS = GROUPS.operator.slice();
  FS = HOSTS['ts-ict-03'];
  SH = {user: 'tdev', host: 'ts-ict-03', cwd: '/home/tdev', home: '/home/tdev', stack: [], known: ['rack-ts-01'], hist: [], follow: null, ask: null};
  TX = []; TYPING = ''; PLUG = false; TTY = ''; DISK = 0; VISITED = false; DONE = [];
}
const logBody = () => HOSTS['ts-ict-03']['/var/log/testexec/agent.log'].body;

/* ---------- scene sync and lesson animations ---------- */
const PROBE_UP = [14.9, 1.5, 2.5], PROBE_DN = [14.9, 1.5, 1.08];
function probe(api, z) { const [x1, y1] = I.P(...PROBE_UP), [x2, y2] = I.P(14.9, 1.5, z); const l = api.q('#x27probe'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); }
function sync(api) {
  syncCore(api);
  probe(api, 1.9);
  api.q('#x27u0').classList.toggle('on', PLUG);
  const t = api.q('#x27tag0'); api.at(t, I.P(10.7, 3.3, 2.7)); t.querySelector('text').textContent = TTY === 'bad' ? 'Permission denied' : '/dev/ttyUSB0';
  t.setAttribute('class', 'x27-tag' + (PLUG ? ' on' : '') + (TTY === 'bad' ? ' bad' : ''));
  api.q('#x27tag1').setAttribute('class', 'x27-tag');
  api.q('#x27dmmv').textContent = PLUG ? (TTY === 'ok' ? '5.002 V' : 'DC V') : '';
  du(api, DISK);
}
function du(api, k) { const y1 = 4.7 + 10.3 * k; api.q('#x27du').setAttribute('points', I.pts([[2.6, 4.7, .08], [2.6, y1, .08], [2.6, y1, .47], [2.6, 4.7, .47]])); }
Object.assign(ANIM, {
  async disk(api) { api.pan(I.P(2.6, 10, 0)[0]); await api.tween(1100, e => du(api, e)); DISK = 1; },
  async usbdev(api) { const c = api.q('#x27u0'); c.classList.add('hot'); await api.sleep(700); c.classList.remove('hot'); },
  async id(api, e) { tilesOn(api, '/home'); await api.sleep(300); }
});
const chipMon = (api, t, cls) => { const [x, y] = I.P(3.2, .9, 6.5); api.chip(x, y, t, cls); };
async function say(api, cmd, chip, cls) {
  api.pan(I.P(6, 1, 3)[0]);
  for (let i = 1; i <= cmd.length; i++) { TYPING = cmd.slice(0, i); screen(api); await api.sleep(cmd.length > 28 ? 20 : 34); }
  TYPING = ''; await api.sleep(160);
  const r = run(cmd); screen(api);
  if (chip) chipMon(api, chip, cls);
  await animate(api, r.ev); sync(api);
  await api.sleep(chip ? 1300 : 450);
  return r;
}
async function logLine(api, line) {
  const lv = line.slice(6, 11).trim(), tp = api.q('#x27tp');
  api.pan(I.P(14, 1, 1)[0]);
  await api.tween(380, e => probe(api, 1.9 - (1.9 - 1.08) * e));
  tp.setAttribute('class', 'x27-tp ' + (lv === 'ERROR' ? 'bad' : lv === 'WARN' ? 'may' : ''));
  await api.tween(300, e => probe(api, 1.08 + (1.9 - 1.08) * e));
  const g = token(api, '#x27pk1', lv, lv === 'ERROR' ? 'bad' : '');
  await api.along(g, P3(FIXC), 1300, true); g.style.opacity = 0;
  const s = token(api, '#x27sheet', 'agent.log'); tilesOn(api, '/var/log/testexec');
  await api.along(s, arc(I.P(1.5, 1.6, 3.8), tilePt('/var/log/testexec'), 50), 700); s.style.opacity = 0;
  logBody().push(line); if (SH.follow) TX.push(['o', line]); termRender(); screen(api); if (BMODE === 'log') logCard(api);
  await api.sleep(350);
}
async function openTTY(api) {
  const n = HOSTS['ts-ict-03']['/dev/ttyUSB0'], ok = can(n, 0, 'operator', SESS) && can(n, 1, 'operator', SESS);
  const g = token(api, '#x27pk2', 'open', '');
  await api.along(g, P3(USB0), 1000, true);
  if (!ok) { g.setAttribute('class', 'x27-pk bad'); g.querySelector('text').textContent = 'denied'; TTY = 'bad'; sync(api); await api.along(g, P3(USB0).reverse(), 800, true); g.style.opacity = 0; return false; }
  TTY = 'ok'; sync(api); g.setAttribute('class', 'x27-pk ok'); g.querySelector('text').textContent = '5.002 V';
  await api.along(g, P3(USB0).reverse(), 1000, true); g.style.opacity = 0; return true;
}

/* ---------- card B: what each command touched ---------- */
function touched(r) {
  const t = [];
  for (const e of r.ev) {
    if (e.k === 'cd') t.push('ย้ายไป ' + e.to); else if (e.k === 'read') t.push('อ่านไฟล์ ' + e.p); else if (e.k === 'list') t.push('ดูรายชื่อใน ' + e.p);
    else if (e.k === 'write') t.push((e.app ? 'เขียนต่อท้าย ' : 'เขียนทับ ') + e.p); else if (e.k === 'ssh') t.push('ข้าม LAN ไป ' + e.host); else if (e.k === 'exit') t.push('ออกจาก ' + e.host + ' กลับเครื่องตรงหน้า');
    else if (e.k === 'id') t.push('อ่านรายชื่อกลุ่มของ ' + e.u); else if (e.k === 'usermod') t.push((e.add ? 'เพิ่มกลุ่มให้ ' : 'แทนที่กลุ่มของ ') + e.u + (e.lost.length ? ' หลุดกลุ่ม ' + e.lost.join(' ') : ''));
    else if (e.k === 'disk') t.push('อ่านพื้นที่ดิสก์ /data'); else if (e.k === 'sudo') t.push('สั่งในนาม root'); else if (e.k === 'follow') t.push('ตามดูบรรทัดใหม่ของ ' + e.p);
    else if (e.k === 'usbdev') t.push('อ่าน log ของ kernel เรื่อง USB'); else if (e.k === 'scp') t.push('คัดลอกไฟล์ข้าม LAN');
  }
  return [...new Set(t)].join(' แล้ว') || 'อ่านข้อมูลของระบบ';
}
let NB = 0;
function touchCard(api, empty) { BMODE = 'touch'; NB = 0; api.cardB('คำสั่งนี้แตะอะไร', 'ตัวอย่าง', api.logTable(['#', 'คำสั่ง', 'แตะอะไร', 'ผล'], empty || 'พิมพ์คำสั่ง หรือกด PLAY')); }
ONRUN = (line, r) => {
  if (BMODE === 'touch' && API && line.trim()) {
    const err = r.out.find(o => o[0] === 'e');
    API.log([++NB, `<code>${E(line.length > 34 ? line.slice(0, 33) + '…' : line)}</code>`, E(touched(r)), err ? API.res('error', 'bad') : API.res('ok', 'ok')], err ? 'bad' : '');
  }
  if (API && document.getElementById('x27anat')) anat();
  if (API && API.mode === 'lab') { if (r.ev.some(e => e.k === 'ssh')) VISITED = true; mission(line, r); }
};

/* ---------- step cards ---------- */
function anat() {
  const el = document.getElementById('x27anat'); if (!el) return;
  const m = prompt().match(/^([^@]+)@([^:]+):(.*)([$#])$/), root = m[4] === '#';
  el.innerHTML = `<span class="u"><b>${E(m[1])}</b><small>user</small></span><span class="a">@</span><span class="h"><b>${E(m[2])}</b><small>เครื่อง</small></span><span class="a">:</span><span class="d"><b>${E(m[3])}</b><small>${m[3].startsWith('~') ? '~ คือ home ของเรา' : 'โฟลเดอร์'}</small></span><span class="s ${root ? 'root' : ''}"><b>${m[4]}</b><small>${root ? 'root ระวัง' : 'user ปกติ'}</small></span>`;
}
function cardPrompt(api) {
  api.cardA('เทอร์มินัลจำลอง', 'ลองพิมพ์เอง', `<div class="x27-anat" id="x27anat"></div>` + termHTML(170, ['pwd', 'ls', 'cd /opt/testexec', 'cd Config', 'cd config', 'cat station.yaml', 'cd ..', 'cd ~']));
  anat(); wireTerm(api);
}
function grepRun() {
  const L = logBody(), base = GTAIL ? L.slice(-GTAIL) : L;
  const hit = base.map((l, i) => [l, GI ? l.toLowerCase().includes(GPAT.toLowerCase()) : l.includes(GPAT)]);
  const cmd = GTAIL ? `tail -n ${GTAIL} /var/log/testexec/agent.log | grep ${GC ? '-c ' : ''}${GI ? '-i ' : ''}${GPAT}` : `grep ${GC ? '-c ' : ''}${GI ? '-i ' : ''}${GPAT} /var/log/testexec/agent.log`;
  return {hit, cmd, n: hit.filter(h => h[1]).length};
}
function cardGrep(api) {
  const g = grepRun();
  api.cardA('ค้น log ด้วย grep', 'กรองจริงทีละบรรทัด', `<div class="x27-row"><label>คำที่หา <input id="x27pat" value="${E(GPAT)}" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:150px"></label>
    <label class="x27-chk"><input type="checkbox" id="x27i" ${GI ? 'checked' : ''}>-i</label><label class="x27-chk"><input type="checkbox" id="x27c" ${GC ? 'checked' : ''}>-c</label>
    <label>ก่อนหน้านั้น <select id="x27tail"><option value="0">ทั้งไฟล์</option>${[2, 3].map(n => `<option value="${n}" ${GTAIL === n ? 'selected' : ''}>tail -n ${n}</option>`).join('')}</select></label></div>
    <div class="x27-code">${E(g.cmd)}</div>
    <div class="x27-code">${GC ? E(String(g.n)) : g.hit.filter(h => h[1]).map(h => E(h[0])).join('\n') || '(ไม่มีบรรทัดที่ตรง)'}</div>
    <div class="defs" style="padding-bottom:4px"><button id="x27send">พิมพ์คำสั่งนี้ในสถานี</button></div>
    <p class="x27-note">ลองหา <code>tp17</code> โดยไม่ติ๊ก -i จะได้ 0 บรรทัด เพราะ grep ถือว่าตัวเล็กกับตัวใหญ่เป็นคนละคำ</p>`);
  api.A.oninput = e => {
    if (e.target.id === 'x27pat') { GPAT = e.target.value || 'WARN'; const p = e.target.selectionStart; cardGrep(api); const el = document.getElementById('x27pat'); el.focus(); el.setSelectionRange(p, p); }
    logCard(api);
  };
  api.A.onchange = e => { if (e.target.id === 'x27i') GI = e.target.checked; if (e.target.id === 'x27c') GC = e.target.checked; if (e.target.id === 'x27tail') GTAIL = +e.target.value; cardGrep(api); logCard(api); };
  api.A.onclick = e => { if (e.target.id === 'x27send') { const r = userRun(api, grepRun().cmd); } };
  api.A.onkeydown = null;
}
function logCard(api) {
  BMODE = 'log';
  const g = grepRun(), L = logBody(), off = GTAIL ? L.length - GTAIL : 0;
  api.cardB('ไฟล์ agent.log', 'log ตัวอย่าง ไม่ใช่ของจริง', `<div class="mes"><table><thead><tr><th>#</th><th>เวลา</th><th>ระดับ</th><th>ข้อความ</th></tr></thead><tbody>${L.map((l, i) => {
    const h = i >= off && g.hit[i - off] && g.hit[i - off][1], lv = l.slice(6, 11).trim();
    return `<tr class="${h ? 'x27-hit' : ''} ${i >= off ? '' : 'x27-dim'}"><td>${i + 1}</td><td>${E(l.slice(0, 5))}</td><td>${api.res(lv, lv === 'ERROR' ? 'bad' : lv === 'WARN' ? 'may' : 'done')}</td><td><code>${E(l.slice(12))}</code></td></tr>`;
  }).join('')}</tbody></table></div><p class="x27-note">บรรทัดล่างสุดคือเรื่องล่าสุด แถวที่เน้นคือบรรทัดที่ grep เลือก</p>`);
}
function cardGroups(api) {
  const n = HOSTS['ts-ict-03']['/dev/ttyUSB0'], set = who(n, 'operator', SESS), okNow = can(n, 0, 'operator', SESS);
  const chips = (L, other) => L.map(g => `<span class="x27-g ${other && !other.includes(g) ? 'new' : ''} ${g === 'dialout' ? 'dl' : ''}">${E(g)}</span>`).join('');
  const seg = ['rw-', 'rw-', '---'].map((s, i) => `<span class="${i === set ? 'me' : ''}">${n.m.slice(i * 3, i * 3 + 3)}<small>${['เจ้าของ root', 'กลุ่ม dialout', 'คนอื่น'][i]}</small></span>`).join('');
  api.cardA('สิทธิ์ของ operator กับ /dev/ttyUSB0', 'คำนวณสิทธิ์จริง', `<div class="x27-perm">c${seg}</div>
    <div class="kv" style="padding:6px 16px 0"><div>กลุ่มในระบบ</div><div>${chips(GROUPS.operator, null)}</div><div>กลุ่มของ session ที่รันอยู่</div><div>${chips(SESS, null)}</div>
    <div>operator ใช้สิทธิ์ชุด</div><div><b>${['เจ้าของ', 'กลุ่ม', 'คนอื่น'][set]}</b> ${okNow ? api.res('เปิดได้', 'ok') : api.res('Permission denied', 'bad')}</div></div>
    <div class="defs"><button data-x="a">sudo usermod -aG dialout operator</button><button data-x="g">sudo usermod -G dialout operator</button><button data-x="l">operator login ใหม่</button><button data-x="o">ให้โปรแกรมเปิด ttyUSB0</button><button data-x="r">เริ่มใหม่</button></div>
    <p class="x27-note">${GROUPS.operator.includes('testdev') ? (GROUPS.operator.includes('dialout') && !SESS.includes('dialout') ? 'เพิ่มกลุ่มแล้ว แต่ session ที่รันอยู่ยังเป็นชุดเดิม ต้อง login ใหม่ก่อนสิทธิ์จึงจะมีผล' : 'Linux ดูว่า user เป็นเจ้าของไฟล์ไหม ถ้าไม่ใช่ก็ดูว่าอยู่ในกลุ่มของไฟล์ไหม ถ้าไม่อยู่ก็ใช้สิทธิ์ชุดคนอื่น') : '<b class="hot">ใช้ -G โดยไม่มี -a ทำให้ operator หลุดกลุ่ม testdev ไปแล้ว</b> ต้องให้ผู้ดูแลเพิ่มกลับให้'}</p>`);
  api.A.onkeydown = null; api.A.oninput = null; api.A.onchange = null;
  api.A.onclick = e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const x = b.dataset.x, go = c => { const r = run(c); animate(api, r.ev).catch(() => {}).finally(() => sync(api)); };
    if (x === 'a') go('sudo usermod -aG dialout operator');
    if (x === 'g') go('sudo usermod -G dialout operator');
    if (x === 'l') { SESS = GROUPS.operator.slice(); TTY = ''; sync(api); }
    if (x === 'r') { GROUPS.operator = ['operator', 'testdev']; SESS = GROUPS.operator.slice(); TTY = ''; sync(api); }
    if (x === 'o') { PLUG = true; openTTY(api).catch(() => {}).finally(() => { cardGroups(api); sync(api); }); }
    cardGroups(api);
  };
}
const SYMS = [
  ['สถานีช้า TIMEOUT', ['tail -f /var/log/testexec/agent.log', 'uptime', 'ps aux --sort=-%cpu | head -4'], 'ดูว่า log ค้างอยู่ที่ขั้นไหน แล้วเทียบ load กับจำนวน core เพราะต้นเหตุอาจเป็นโปรแกรมอื่นที่แย่ง CPU'],
  ['DATALOG WRITE ERROR', ['df -h /data', 'du -sh /data/*'], 'ดูว่าดิสก์เต็มแค่ไหน แล้วดูว่าโฟลเดอร์ไหนใช้ที่มาก ก่อนลบอะไรต้องดูรายชื่อก่อนและได้รับอนุมัติ'],
  ['Permission denied', ['ls -l /dev/ttyUSB0', 'id operator'], 'ดูว่าไฟล์เป็นของใครและของกลุ่มไหน แล้วดูว่า user ที่รันโปรแกรมอยู่ในกลุ่มนั้นหรือเปล่า'],
  ['MES ไม่รับไฟล์ เวลาเพี้ยน', ['date', 'timedatectl'], 'ดูนาฬิกาของเครื่อง ถ้า synchronized ขึ้นเป็น no แปลว่านาฬิกาไม่ได้ซิงก์กับ NTP'],
  ['โปรแกรมไม่ขึ้น', ['systemctl status test-agent', 'journalctl -u test-agent -n 20'], 'ดูสถานะของ service และ log ของมัน ถ้าเห็น 203/EXEC แปลว่าเปิดโปรแกรมตามบรรทัด ExecStart ไม่ได้'],
  ['หา DMM ไม่เจอ', ['ls /dev/serial/by-id', 'dmesg | grep -i usb'], 'ดูชื่ออุปกรณ์ใต้ by-id ซึ่งไม่สลับเลข และดูใน dmesg ว่า USB เคยหลุดเมื่อไหร่']
];
function cardSym(api) {
  const [n, cmds, why] = SYMS[SYM];
  api.cardA('อาการที่สถานี → คำสั่งแรก', 'จากตารางในหน้า 27', `<div class="defs" style="padding-bottom:0">${SYMS.map((s, i) => `<button data-s="${i}" aria-pressed="${i === SYM}">${E(s[0])}</button>`).join('')}</div>
    <p class="x27-note" style="margin-bottom:0"><b>${E(n)}</b> ${E(why)}</p>` + termHTML(150, cmds));
  wireTerm(api, (v, e) => { const b = e && e.target.closest('[data-s]'); if (b) { SYM = +b.dataset.s; cardSym(api); } });
}

/* ---------- lab: missions ---------- */
const MIS = [
  {t: 'ไปที่โฟลเดอร์ที่เก็บ log ของโปรแกรมทดสอบ', h: 'log อยู่ใต้ /var/log/testexec ลองใช้ cd แล้ว pwd', ok: () => SH.host === 'ts-ict-03' && SH.cwd === '/var/log/testexec'},
  {t: 'นับบรรทัดที่มี TP17 โดยไม่สนว่าพิมพ์ตัวเล็กหรือตัวใหญ่', h: 'ใช้ grep คู่กับ -c และ -i', ok: (l, r) => r.ok && /^grep\b/.test(l.trim()) && /-\w*c/.test(l) && /-\w*i/.test(l) && /tp17/i.test(l)},
  {t: 'ให้ operator อยู่ในกลุ่ม dialout โดยไม่หลุดกลุ่มเดิม', h: 'ใช้ sudo usermod -aG แล้วเช็กด้วย id operator', ok: () => GROUPS.operator.includes('dialout') && GROUPS.operator.includes('testdev')},
  {t: 'เข้า rack-ts-01 ด้วย ssh แล้วกลับมาที่เครื่องตรงหน้า', h: 'ssh tdev@rack-ts-01 แล้วพิมพ์ exit', ok: l => l.trim() === 'exit' && VISITED && SH.host === 'ts-ict-03'}
];
function mission(line, r) { MIS.forEach((m, i) => { if (!DONE.includes(i) && m.ok(line, r)) DONE.push(i); }); if (API) API.side(labSide()); }
function labSide() {
  const lost = !GROUPS.operator.includes('testdev');
  return `<div class="blk stepc"><h3><i>${DONE.length}</i>ภารกิจที่สถานี ts-ict-03</h3><p>พิมพ์คำสั่งในเทอร์มินัลด้านล่างภาพ แล้วดูว่าคำสั่งแต่ละตัวไปแตะอะไรในสถานี ถ้าติดตรงไหนให้กด <b>ดูเฉลย</b> เครื่องจะพิมพ์ให้ดูทีละคำสั่ง</p></div>
    <div class="blk"><ul class="x27-mis">${MIS.map((m, i) => `<li class="${DONE.includes(i) ? 'ok' : ''}"><i>${DONE.includes(i) ? '✓' : i + 1}</i><span>${E(m.t)}<small>${E(m.h)}</small></span></li>`).join('')}</ul></div>
    ${lost ? '<div class="blk miss"><h4>ระวัง</h4><ul><li>ใช้ <code>-G</code> โดยไม่มี <code>-a</code> ทำให้ operator <b>หลุดกลุ่ม testdev</b> กดปุ่มเริ่มใหม่ด้านล่างเพื่อลองอีกรอบ</li></ul></div>' : ''}
    <div class="blk"><p class="sample">คำสั่งที่จำลองไว้: pwd ls cd cat head tail grep cut sort uniq wc ls -l chmod id usermod lsusb dmesg df du find uptime nproc ps systemctl journalctl date timedatectl ssh exit scp</p></div>`;
}
const SOLVE = ['cd /var/log/testexec', 'pwd', 'grep -ci tp17 agent.log', 'sudo usermod -aG dialout operator', 'id operator', 'ssh tdev@rack-ts-01', 'exit'];

/* ---------- lesson ---------- */
const STEPS = [
  {t: 'อ่าน prompt ก่อนกด Enter',
    say: ["terminal คือหน้าจอดำที่เราใช้พิมพ์คำสั่งสั่งงานเครื่อง Linux ของสถานีทดสอบ แทนการคลิกเมาส์", "ทุกบรรทัดจะขึ้นต้นด้วยข้อความที่เรียกว่า prompt ซึ่งบอกว่าเราเป็นใคร อยู่บนเครื่องไหน และอยู่ในโฟลเดอร์ไหน", "ดูที่จอในภาพ prompt ตอนนี้คือ tdev แอท ts-ict-03 แปลว่า user ชื่อ tdev กำลังใช้เครื่อง ts-ict-03", "ทางซ้ายของภาพคือดิสก์ของเครื่อง โฟลเดอร์เรียงกันเป็นต้นไม้ และหมุดสีเหลืองบอกว่าตอนนี้เรายืนอยู่ตรงไหน", "พอพิมพ์ cd /opt/testexec หมุดจะกระโดดไปที่โฟลเดอร์นั้น และ prompt บนจอก็เปลี่ยนตาม", "ถ้าพิมพ์ Config ด้วยตัว C ใหญ่ เครื่องจะหาไม่เจอ เพราะ Linux ถือว่าตัวเล็กกับตัวใหญ่เป็นคนละชื่อ", "คำสั่ง cat เปิดไฟล์ทั้งไฟล์ ให้ดูกระดาษที่ลอยจากดิสก์ขึ้นไปที่จอ นั่นคือไฟล์ station.yaml ที่ถูกอ่าน", "สิ่งที่ต้องจำคือ ให้อ่าน prompt ทุกครั้งก่อนกด Enter เพราะ Linux ไม่ถามยืนยันและไม่มีถังขยะ"], cmds: [['pwd', 'pwd บอกว่าตอนนี้อยู่โฟลเดอร์ไหน', '', 2], ['cd /opt/testexec', 'cd ย้ายไปโฟลเดอร์ใหม่ prompt เปลี่ยนตาม', '', 4], ['ls', 'ls บอกว่าในโฟลเดอร์นี้มีอะไร'], ['cd Config', 'Config กับ config เป็นคนละชื่อ', 'bad', 5], ['cd config'], ['cat station.yaml', 'cat แสดงไฟล์ทั้งไฟล์', '', 6], ['cd ..', 'cd .. ขึ้นไปหนึ่งชั้น', '', 7]],
    p: 'ก่อนกด Enter ทุกครั้ง ให้อ่าน prompt ก่อน เพราะมันบอกว่าเราเป็นใคร อยู่บนเครื่องไหน และอยู่ในโฟลเดอร์ไหน ถ้าเราอยู่ผิดโฟลเดอร์ คำสั่งก็อาจไปทำกับไฟล์ผิดตัว **โดยที่เครื่องไม่เตือนอะไรเลย** คำสั่งพื้นฐานมี `pwd` ดูว่าอยู่ไหน `ls` ดูว่ามีอะไร `cd` ย้ายโฟลเดอร์ และ `cat` แสดงไฟล์ทั้งไฟล์',
    kv: [['tdev@ts-ict-03', 'user ชื่อ tdev กำลังใช้เครื่อง ts-ict-03'], ['$ กับ #', '`$` คือ user ปกติ ส่วน `#` คือ root ซึ่งต้องระวังเป็นพิเศษ'], ['~', 'home directory ของเรา ในตัวอย่างคือ `/home/tdev`'], ['/ นำหน้า', 'path ที่ขึ้นต้นด้วย / นับจากราก ถ้าไม่ขึ้นต้นด้วย / จะนับต่อจากที่อยู่ตอนนี้']],
    mis: ['พิมพ์ `Config` แทน `config` แล้วหาไม่เจอ เพราะ Linux **ถือว่าตัวเล็กกับตัวใหญ่เป็นคนละชื่อ** และเวลาคำสั่งทำสำเร็จ มันมักไม่แสดงอะไรเลย', 'คิดว่าลบผิดแล้วกู้คืนได้ แต่ Linux **ไม่ถามยืนยันและไม่มีถังขยะ** สั่งลบแล้วไฟล์หายทันที', 'เดาว่า datalog อยู่ที่ `/data` เพราะเห็นในตัวอย่าง ที่จริงควรเปิดไฟล์ตั้งค่าของสถานีดูก่อน ไม่ควรเดา'],
    q: {q: 'prompt ขึ้นว่า root@ts-ict-03:/opt/testexec# ตอนนี้เราอยู่ในสถานะไหน', o: ['user ปกติ อยู่ใน home ของตัวเอง', 'root อยู่ในโฟลเดอร์ /opt/testexec', 'user tdev อยู่บนเครื่องชื่อ root'], a: 1, w: 'คำหน้า @ คือ user ซึ่งในที่นี้คือ root คำหลัง : คือโฟลเดอร์ และเครื่องหมาย # ก็ยืนยันว่าเป็น root เราจึงต้องระวังทุกคำสั่งเป็นพิเศษ'}},
  {t: 'อ่าน log ให้เจอเร็ว',
    photos: [{f: 'test_pad.jpg', t: 'วงกลมสีแดงคือ test pad จุดเงินโล่ง ๆ ที่เข็มต้องแตะ จุดแบบนี้เองที่ log เรียกว่า TP17 ถ้าแตะไม่ติดจะขึ้น WARN'}],
    say: ["log คือไฟล์ที่โปรแกรมทดสอบเขียนเล่าไว้ทีละบรรทัด ว่าตอนไหนเกิดอะไรขึ้น", "บรรทัดใหม่จะต่อท้ายไฟล์เสมอ เรื่องล่าสุดจึงอยู่ล่างสุด เราเลยใช้คำสั่ง tail เพื่อดูท้ายไฟล์", "ตอนนี้บนจอพิมพ์ tail -f ไว้ คำสั่งนี้จะรอ และแสดงบรรทัดใหม่ทันทีที่โปรแกรมเขียนลงไฟล์", "ดูที่เข็มบน fixture ทางขวา เข็มกดลงไปแตะจุด TP17 แต่แตะไม่ติด โปรแกรมจึงเขียน WARN แล้วลองใหม่", "แถบสีเหลืองวิ่งจาก fixture มาที่เครื่อง แล้วไฟล์ agent.log ในดิสก์ก็ได้บรรทัดใหม่เพิ่มทีละบรรทัด", "WARN ขึ้นสองครั้ง แล้วบรรทัดที่สามเป็น ERROR TP17 FAIL แปลว่า WARN ที่ขึ้นซ้ำ ๆ คือสัญญาณเตือนก่อนจะ fail จริง", "พอดูพอแล้วให้กด Ctrl+C เพื่อหยุดตามดู แล้วใช้ grep -c WARN นับ จะได้ว่ามี WARN สองบรรทัด", "สิ่งที่ต้องจำคือ เรื่องล่าสุดอยู่ท้ายไฟล์ และถ้าเห็น WARN ซ้ำที่จุดเดิม ให้รีบแจ้งก่อนที่บอร์ดจะตกจริง"], cmds: [],
    p: 'เรื่องล่าสุดจะอยู่ท้ายไฟล์ log เราจึงใช้ `tail -n 50` ดูท้ายไฟล์ หรือใช้ `tail -f` ตามดูบรรทัดใหม่แบบสด แล้วกด **Ctrl+C** เมื่อต้องการหยุด ถ้าอยากหาคำใดคำหนึ่งให้ใช้ `grep` และถ้าเห็น **WARN ขึ้นซ้ำ ๆ ก็แปลว่ากำลังจะ fail** เราควรแจ้งก่อนที่บอร์ดจะตกจริง',
    kv: [['grep คำ ไฟล์', 'แสดงเฉพาะบรรทัดที่มีคำนั้น'], ['grep -c', 'นับว่ามีกี่บรรทัดที่ตรง'], ['grep -i', 'หาโดยไม่สนตัวเล็กตัวใหญ่'], ['log กับ datalog', '`log` ใช้ไล่ปัญหาของสถานี ส่วน `datalog` คือผลวัดของบอร์ดและใช้เป็นหลักฐาน']],
    mis: ['ใช้ `> fail.txt` กับไฟล์ที่มีอยู่แล้ว ทำให้**ของเดิมถูกเขียนทับทั้งไฟล์** ถ้าต้องการต่อท้ายต้องใช้ `>>`', 'ใช้ `uniq -c` โดยไม่ได้ `sort` ก่อน ทำให้นับผิด เพราะ uniq นับเฉพาะบรรทัดซ้ำที่อยู่ติดกัน'],
    q: {q: 'grep -c tp17 ได้ 0 ทั้งที่ในไฟล์มีคำว่า TP17 หลายบรรทัด เป็นเพราะอะไร', o: ['ไฟล์ log เสีย', 'grep แยกตัวเล็กกับตัวใหญ่ ต้องเติม -i', 'ต้องใช้ tail ก่อนทุกครั้ง'], a: 1, w: 'grep ถือว่า tp17 กับ TP17 เป็นคนละคำ ถ้าเติม -i มันจะไม่สนตัวเล็กตัวใหญ่และนับเจอทุกบรรทัด'}},
  {t: 'Permission denied ที่ /dev/ttyUSB0',
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB ไป UART ของ FTDI แบบนี้ พอเสียบ เครื่อง Linux จะเห็นเป็นไฟล์ /dev/ttyUSB0 และ lsusb จะขึ้นชื่อ FT232'}],
    say: ["Linux มองอุปกรณ์ที่เสียบเข้ามาเป็นไฟล์ไฟล์หนึ่ง ซึ่งอยู่ในโฟลเดอร์ชื่อ dev", "ดูที่สาย USB ที่วิ่งจากเครื่องไปหา DMM พอเสียบ เครื่องจะสร้างไฟล์ชื่อ ttyUSB0 ขึ้นมาแทนตัว DMM", "โปรแกรมทดสอบที่รันในชื่อ operator พยายามเปิดไฟล์นี้ แต่ถูกตีกลับด้วยข้อความ Permission denied", "คำสั่ง ls -l บอกว่าไฟล์นี้ให้เจ้าของคือ root และคนในกลุ่ม dialout อ่านและเขียนได้ ส่วนคนอื่นทำอะไรไม่ได้เลย", "คำสั่ง id operator บอกว่า operator อยู่แค่กลุ่ม operator กับ testdev และยังไม่อยู่ในกลุ่ม dialout", "เราจึงสั่ง sudo usermod -aG dialout operator ตัว a แปลว่าเพิ่มเข้าไป ถ้าลืมตัว a operator จะหลุดจากกลุ่มเดิมทั้งหมด", "สิทธิ์ใหม่ยังไม่มีผลจนกว่า operator จะ login ใหม่ พอ login แล้ว ค่าห้าจุดศูนย์ศูนย์สองโวลต์ก็วิ่งกลับมาจาก DMM ได้", "สิ่งที่ต้องจำคือ ถ้าเจอ Permission denied ที่ ttyUSB ให้ดูกลุ่ม dialout ก่อน เพิ่มด้วย -aG แล้วให้ login ใหม่"], cmds: [['ls -l /dev/ttyUSB0', 'ไฟล์นี้เป็นของกลุ่ม dialout', '', 3], ['id operator', 'operator ยังไม่อยู่ในกลุ่ม dialout', 'bad', 4], ['sudo usermod -aG dialout operator', '-aG เพิ่มกลุ่มโดยไม่ลบกลุ่มเดิม', '', 5], ['id operator', 'ตอนนี้มี dialout แล้ว']],
    p: 'Linux มองอุปกรณ์เป็นไฟล์ใต้ `/dev` DMM ที่ต่อผ่านสาย USB-serial จึงมักโผล่เป็น `/dev/ttyUSB0` ถ้าโปรแกรมฟ้อง `Permission denied` แปลว่า user ที่รันโปรแกรมยังไม่อยู่ในกลุ่ม `dialout` เราต้องเพิ่มกลุ่มด้วย `sudo usermod -aG dialout operator` แล้วให้ **login ใหม่** สิทธิ์ใหม่จึงจะมีผล',
    kv: [['r w x', 'อ่าน = 4 เขียน = 2 รัน = 1 เช่น `rw-` = 6 และ `r--` = 4'], ['ls -l', 'บอกเจ้าของ กลุ่ม และสิทธิ์ 3 ชุดของไฟล์'], ['id ชื่อuser', 'ดูว่า user อยู่กลุ่มไหนบ้าง'], ['sudo', 'สั่งในนาม root ใช้เมื่อได้รับอนุญาตเท่านั้น']],
    mis: ['ลืม `-a` ใน `usermod -aG` ทำให้ user **หลุดจากกลุ่มเดิมทั้งหมด** เหลือแค่กลุ่มที่เพิ่งใส่', 'เพิ่มกลุ่มแล้วรันโปรแกรมต่อทันทีแล้วยังเปิดไม่ได้ เพราะสิทธิ์ใหม่จะมีผลก็ต่อเมื่อ login ใหม่', 'เจอไฟล์ที่ใครก็เขียนได้แล้วแก้เงียบ ๆ เอง ที่จริงควรแจ้งพี่ก่อน'],
    q: {q: 'รัน sudo usermod -aG dialout operator แล้ว แต่โปรแกรมยังฟ้อง Permission denied ควรทำอะไรต่อ', o: ['รันคำสั่งเดิมซ้ำอีกครั้ง', 'ให้ operator login ใหม่ แล้วเช็กด้วย id', 'สั่ง chmod 777 /dev/ttyUSB0'], a: 1, w: 'กลุ่มใหม่จะติดไปกับ session ที่ login หลังจากเพิ่มกลุ่มแล้วเท่านั้น เราจึงต้องให้ login ใหม่และใช้ id ยืนยันว่ามี dialout แล้ว'}},
  {t: 'อาการที่สถานี → คำสั่งแรก',
    photos: [{f: 'server_rack.jpg', t: 'เครื่องในแร็กหน้าตาแบบนี้ เครื่องแบน ๆ ซ้อนกันและต่อสาย LAN สีเขียว ssh คือการพิมพ์คำสั่งไปรันบนเครื่องพวกนี้โดยไม่ต้องเดินไป'}],
    say: ["เวลาสถานีมีปัญหา คนใหม่มักอยากแก้ทันที แต่วิธีที่ถูกคือดูหลักฐานก่อน ด้วยคำสั่งที่ตรงกับอาการ", "ตัวอย่างแรก สถานีฟ้อง DATALOG WRITE ERROR เราจึงพิมพ์ df -h /data เพื่อดูว่าดิสก์เต็มแค่ไหน", "ดูแถบสีแดงที่ขอบดิสก์ทางซ้าย ตัวเลขบอกว่าใช้ไปแปดร้อยเจ็ดสิบจากเก้าร้อยสิบหกกิกะไบต์ เหลือศูนย์ คิดเป็นหนึ่งร้อยเปอร์เซ็นต์", "ตัวอย่างที่สอง หา DMM ไม่เจอ เราดูในโฟลเดอร์ serial/by-id เพราะชื่อในนั้นไม่สลับเลขเหมือน ttyUSB", "ถ้าต้องเข้าไปดูเครื่องในแร็ก เราใช้ ssh ให้ดูแถบที่วิ่งไปตามสายแลนสีเขียวไปหาเครื่อง rack-ts-01", "พอเข้าได้ prompt บนจอจะเปลี่ยนเป็น rack-ts-01 ตอนนี้ทุกคำสั่งจะไปรันบนเครื่องโน้น ไม่ใช่เครื่องตรงหน้า", "เสร็จงานแล้วต้องพิมพ์ exit ทุกครั้ง แถบจะวิ่งกลับ และ prompt ก็กลับมาเป็น ts-ict-03", "สิ่งที่ต้องจำคือ อ่านหลักฐานก่อนแก้เสมอ และ datalog ห้ามแก้หรือลบเอง ทุกอย่างต้องผ่าน QA"], cmds: [['df -h /data', 'ดิสก์ /data เต็ม 100%', 'bad', 1], ['ls /dev/serial/by-id', 'ชื่อใต้ by-id ไม่สลับเลข', '', 3], ['ssh tdev@rack-ts-01', 'prompt เปลี่ยนเป็น rack-ts-01 แล้ว', '', 4], ['exit', 'exit กลับมาที่ ts-ict-03', '', 6]],
    p: 'เวลาสถานีมีปัญหา อย่าเพิ่งแก้อะไร ให้ **อ่านหลักฐานก่อน** ด้วยคำสั่งที่ตรงกับอาการ เช่น ถ้า datalog เขียนไม่ได้ให้ดู `df -h` ก่อน หรือถ้าหา DMM ไม่เจอให้ดู `ls /dev/serial/by-id` ถ้าต้องเข้าไปดูเครื่องในแร็กก็ใช้ `ssh` และต้องพิมพ์ **`exit` ทุกครั้งเมื่อเสร็จงาน**',
    kv: [['ssh user@เครื่อง', 'เข้าไปพิมพ์คำสั่งบนอีกเครื่องหนึ่ง'], ['scp ต้นทาง ปลายทาง', 'คัดลอกไฟล์ข้ามเครื่อง ฝั่งเครื่องอื่นเขียนเป็น `user@เครื่อง:path`'], ['kill PID', 'ขอให้โปรแกรมหยุดเอง ส่วน `kill -9` บังคับปิดทันทีและไฟล์อาจเสีย'], ['datalog', 'ห้ามแก้หรือลบเอง ทุกอย่างต้องผ่าน QA']],
    mis: ['ลืม `exit` หลัง ssh ทำให้คำสั่งถัดไป**ไปรันบนเครื่องในแร็ก**แทนเครื่องตรงหน้า', 'เห็น **REMOTE HOST IDENTIFICATION HAS CHANGED** แล้วกดผ่านเอง ที่ถูกต้องคือหยุดแล้วแจ้ง IT', 'kill โปรแกรมระหว่างที่บอร์ดกำลังทดสอบ เราต้อง**บอกเจ้าของโปรแกรมก่อน**เสมอ'],
    q: {q: 'สถานีขึ้น DATALOG WRITE ERROR ควรพิมพ์อะไรเป็นอย่างแรก', o: ['ลบไฟล์ใน /data ทิ้งก่อน', 'df -h แล้วตามด้วย du -sh /data/*', 'สั่งรีบูตเครื่อง'], a: 1, w: 'df -h บอกว่าดิสก์เต็มแค่ไหน และ du -sh บอกว่าโฟลเดอร์ไหนใช้ที่มาก เราจึงรู้ต้นเหตุก่อนลงมือแก้'}}
];
function replay(k) {
  for (let s = 0; s < k; s++) {
    for (const [c] of STEPS[s].cmds) run(c);
    if (s === 1) { run('tail -f /var/log/testexec/agent.log'); LOGN.forEach(l => { logBody().push(l); TX.push(['o', l]); }); ctrlC(); run('grep -c WARN /var/log/testexec/agent.log'); }
    if (s === 2) { PLUG = true; SESS = GROUPS.operator.slice(); TTY = 'ok'; }
    if (s === 3) DISK = 1;
  }
}
const DEF = [[], ['fix'], ['usb'], []];
const CUES = [
  [X('terminal: พิมพ์คำสั่งแทนคลิกเมาส์', '', '#x27mon'), X('prompt บอกว่า ใคร @ เครื่องไหน : โฟลเดอร์ไหน', '', '#x27mon'), X('', '', '#x27mon'),
   X('ดิสก์เป็นต้นไม้ หมุดเหลือง = เรายืนอยู่ตรงนี้', '', '.x27-t.on', '/home/tdev'), X('', '', '.x27-t[data-p="/opt/testexec"]'), X('', '', '.x27-t[data-p="/opt/testexec/config"]'),
   X('', '', '.x27-t[data-p="/opt/testexec/config"]'), X('อ่าน prompt ก่อนกด Enter ทุกครั้ง', 'may', '#x27mon')],
  [X('log: โปรแกรมเขียนเล่าไว้ทีละบรรทัด', '', '.x27-t.on', '/var/log/testexec'), X('บรรทัดใหม่ต่อท้ายไฟล์ tail ดูท้ายไฟล์', '', '.x27-t.on', '/var/log/testexec'), X('', '', '#x27mon'),
   X('', '', '#x27probe, #x27tp', undefined, ['fix']), X('', '', '.x27-t.on', '/var/log/testexec', ['fix']), X('', '', '#x27tp'), X('', '', '#x27mon'), X('WARN ซ้ำที่จุดเดิม แจ้งก่อนบอร์ดตกจริง', 'may', '#x27tp')],
  [X('Linux มองอุปกรณ์เป็นไฟล์ใน /dev', '', '.x27-t.on', '/dev'), X('', '', '#x27u0', '/dev', ['usb']), X('', '', '#x27tag0', '/dev'), X('', '', '.x27-t.on', '/dev'),
   X('', '', '#x27mon'), X('', '', '#x27mon'), X('', '', '#x27u0, #x27dmmv', undefined, ['usb']), X('Permission denied ที่ ttyUSB: ดูกลุ่ม dialout เพิ่มด้วย -aG แล้ว login ใหม่', 'may', '#x27tag0')],
  [X('ดูหลักฐานก่อนแก้ ด้วยคำสั่งที่ตรงกับอาการ', '', '#x27mon'), X('', '', '#x27du', '/data'), X('', '', '#x27du', '/data'), X('', '', '.x27-t.on', '/dev', ['usb']),
   X('', '', '#x27lan', undefined, ['rack']), X('', '', '#x27mon', undefined, ['rack']), X('', '', '#x27mon', undefined, ['rack']), X('อ่านหลักฐานก่อนแก้ datalog ห้ามแก้หรือลบเอง', 'bad', '.x27-t.on', '/data/datalog', [])],
  [X('เทอร์มินัลด้านล่างพิมพ์ได้จริง', '', '#x27mon'), X('ภารกิจสี่ข้ออยู่ทางขวา', '', '#x27mon'), X('ดูหมุดเหลืองกับแถบที่วิ่งตามสาย', '', '.x27-t.on', undefined, ['rack', 'mes', 'fix', 'usb']), X('ติดตรงไหน กด ดูเฉลย', 'may', '#x27mon')]
];

TDX.add({
  id: 'b1-27',
  title: 'คำสั่ง Linux ที่สถานีทดสอบ',
  sub: 'งานแก้ปัญหาที่สถานีทดสอบเริ่มจากหน้าจอ terminal เสมอ ถ้าเราอ่าน prompt เป็นและเลือกคำสั่งแรกถูก เราก็หาสาเหตุได้ **โดยไม่ทำของพัง**',
  cap: 'สถานี ts-ict-03 จำลอง ชื่อเครื่อง ไฟล์ และค่าทั้งหมดเป็นตัวอย่างจากหนังสือ',
  alt: 'สถานีทดสอบ: เครื่อง PC กับจอ terminal ดิสก์ที่มีต้นไม้โฟลเดอร์ fixture ICT กับบอร์ด DMM ต่อ USB และสาย LAN ไปเครื่องในแร็ก',
  view: [1040, 520],
  css: CORE_CSS + `
#scene .x27-pc,#scene .x27-rack,#scene .x27-mes{stroke:#15181b!important;stroke-width:1}
#scene .x27-pc.ft,#scene .x27-rack.ft,#scene .x27-mes.ft{fill:#4a4f57!important}#scene .x27-pc.fl,#scene .x27-rack.fl,#scene .x27-mes.fl{fill:#353a41!important}#scene .x27-pc.fr,#scene .x27-rack.fr,#scene .x27-mes.fr{fill:#2a2e34!important}
#scene .x27-unit:not(.on) .x27-uf{fill:#5d636c}
#scene text.nm,#scene text.x27-sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}

#scene .x27-flow{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:5 11;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x27-ring{fill:none;stroke:var(--y);stroke-width:2.2;pointer-events:none}

.x27-anat{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start;padding:12px 16px 0;font:600 14px var(--mono)}
.x27-anat span{display:flex;flex-direction:column;padding:4px 8px;border:1.5px solid var(--line)}
.x27-anat small{font:500 11.5px var(--sans);color:var(--ink2)}
.x27-anat .u{border-color:var(--g);color:var(--g)}.x27-anat .h{border-color:var(--y);color:var(--yink)}.x27-anat .d{border-color:var(--blue);color:var(--blue)}
.x27-anat .s{border-color:var(--ink2)}.x27-anat .s.root{border-color:var(--r);color:var(--r);background:var(--rsoft)}
.x27-anat .a{border:0;padding:4px 0;color:var(--ink2)}
.x27-hit td{background:var(--ysoft)}.x27-dim td{opacity:.45}
.x27-perm{display:flex;gap:6px;padding:12px 16px 4px;font:600 18px var(--mono);align-items:flex-start}
.x27-perm span{display:flex;flex-direction:column;align-items:center;padding:2px 8px;border:1.5px solid var(--line)}
.x27-perm span.me{border-color:var(--blue);background:var(--bsoft);color:var(--blue)}
.x27-perm small{font:500 11.5px var(--sans);color:var(--ink2)}
.x27-g{display:inline-block;font:500 13px var(--mono);padding:1px 7px;margin:2px 4px 2px 0;border:1px solid var(--line)}
.x27-g.dl{border-color:var(--g);color:var(--g);background:var(--gsoft)}
b.hot{color:var(--r)}
`,
  steps: STEPS,
  draw(api) { return station(api, {tiles: TILES, usb: true, diskName: 'ดิสก์ของ ts-ict-03'}); },
  init(api) { API = api; reset(); },
  before(api, k) {
    NOW = -1; setFocus(api, ''); LIVE = DEF[k].slice();
    API = api; api.chip(null); reset(); replay(k); TX.length && TX.push(['n', '# ข้างบนคือคำสั่งจากขั้นก่อนหน้า']);
    tilesOn(api, null); tilesOn(api, null, 'hit'); api.q('#x27tp').setAttribute('class', 'x27-tp');
    api.qa('.x27-pk,.x27-sheet').forEach(g => { g.style.opacity = 0; });
    if (k === 1) { GPAT = 'WARN'; GI = GC = false; GTAIL = 0; logCard(api); } else touchCard(api);
    sync(api);
  },
  step(api, k) { [cardPrompt, cardGrep, cardGroups, cardSym][k](api); },
  async play(api, k) {
    const st = {done: false}, amb = ambient(api, st); amb.catch(() => {});
    try { await this.script(api, k); } finally { st.done = true; }
    await amb;
  },
  cue(api, k, i) {
    if (k !== 'lab') NOW = i;
    try { CUES[k === 'lab' ? 4 : k]?.[i]?.(api); } catch (e) { console.error(e); }
    if (k === 'lab') labPulse(api);
  },
  async script(api, k) {
    if (k === 1) {
      await waitSay(api, 2); await say(api, 'tail -f /var/log/testexec/agent.log', 'tail -f รอบรรทัดใหม่จากโปรแกรมทดสอบ');
      for (const [i, l] of LOGN.entries()) { await waitSay(api, [3, 4, 5][i]); await logLine(api, l); }
      await waitSay(api, 6); ctrlC(); chipMon(api, 'Ctrl+C หยุดตามดู'); screen(api); await api.sleep(800);
      await say(api, 'grep -c WARN /var/log/testexec/agent.log', 'WARN ซ้ำ 2 ครั้งก่อน FAIL', 'may');
      GPAT = 'WARN'; GC = true; cardGrep(api); logCard(api);
    } else if (k === 2) {
      await waitSay(api, 1); api.pan(I.P(11, 4, 1)[0]); PLUG = true; TTY = ''; sync(api);
      const c = api.q('#x27u0'); c.classList.add('hot'); tilesOn(api, '/dev'); api.chip(...I.P(10.2, 3.3, 3.8), 'เสียบ DMM เครื่องเห็นเป็น /dev/ttyUSB0'); await api.sleep(1300); c.classList.remove('hot');
      await waitSay(api, 2); await openTTY(api); api.chip(...I.P(10.2, 3.3, 3.8), "Permission denied: '/dev/ttyUSB0'", 'bad'); await api.sleep(1300);
      for (const [c2, ch, cl, q] of STEPS[2].cmds) { if (q != null) await waitSay(api, q); await say(api, c2, ch, cl); }
      await waitSay(api, 6); SESS = GROUPS.operator.slice(); cardGroups(api); chipMon(api, 'operator login ใหม่ สิทธิ์จึงมีผล'); await api.sleep(1100);
      await openTTY(api); api.chip(...I.P(10.2, 3.3, 3.8), 'เปิดได้ อ่านค่าจาก DMM ได้แล้ว'); cardGroups(api); await api.sleep(1300);
    } else {
      for (const [c, ch, cl, q] of STEPS[k].cmds) { if (q != null) await waitSay(api, q); await say(api, c, ch, cl); }
    }
    api.chip(null); tilesOn(api, null);
  },
  lab: {
    name: 'ภารกิจที่สถานี', run: 'ดูเฉลย',
    photos: [{f: 'rj45_ports.jpg', t: 'ช่อง RJ45 เรียงเป็นแถวบนสวิตช์ สาย LAN จากสถานีไปเครื่องในแร็กและ MES เสียบที่ช่องแบบนี้'}],
    say: ["ในโหมดนี้ เทอร์มินัลด้านล่างภาพพิมพ์ได้จริง ให้ลองพิมพ์คำสั่งเองทีละคำสั่ง", "ภารกิจมีสี่ข้ออยู่ในแผงด้านขวา ทำข้อไหนสำเร็จ ข้อนั้นจะขึ้นเครื่องหมายถูก", "ระหว่างพิมพ์ให้ดูหมุดสีเหลืองบนดิสก์และแถบที่วิ่งตามสาย เพราะมันบอกว่าคำสั่งไปแตะอะไรในสถานี", "ถ้าติดตรงไหน ให้กดปุ่มดูเฉลย เครื่องจะพิมพ์คำสั่งให้ดูทีละคำสั่ง"],
    enter(api) {
      API = api; api.chip(null); reset(); logBody().push(...LOGN); PLUG = true; sync(api); touchCard(api, 'พิมพ์คำสั่งในเทอร์มินัลด้านซ้าย');
      api.cardA('เทอร์มินัลสถานี ts-ict-03', 'จำลอง พิมพ์ได้จริง', termHTML(250, ['pwd', 'ls', 'cd /var/log/testexec', 'cat agent.log', 'id operator', 'ls -l /dev/ttyUSB0', 'df -h /data', 'ssh tdev@rack-ts-01', 'exit']) + '<div class="defs"><button data-reset="1">เริ่มใหม่</button></div>');
      wireTerm(api, (v, e) => { if (e && e.target.closest('[data-reset]')) TDX.x27lab(api); });
      api.side(labSide());
    },
    async go(api) {
      TDX.x27lab(api);
      for (const c of SOLVE) { await say(api, c); }
      api.side(labSide());
    }
  }
});
TDX.x27lab = api => { reset(); logBody().push(...LOGN); PLUG = true; sync(api); touchCard(api, 'พิมพ์คำสั่งในเทอร์มินัลด้านซ้าย'); termRender(); api.side(labSide()); };
}
