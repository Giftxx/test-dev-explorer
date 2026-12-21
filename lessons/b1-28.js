/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 28 Linux ลงลึก: ไฟล์ log สิทธิ์ ดิสก์
   Facts: TestBench/handbook/summary/p28_linux2.py
   Real computation: absolute/relative path, text pipe stage by stage, chmod number <-> rwx and access check,
   df Use% and reserved space, find -mtime whole-day rounding. */
{
const CORE_CSS = `
#scene .x28-cab{fill:none;stroke-width:2.6;stroke-linejoin:round;opacity:.75}
#scene .x28-lan{stroke:var(--g)}#scene .x28-fix{stroke:var(--ink2);stroke-dasharray:2 4}
#scene .x28-usb{stroke:var(--fs);opacity:0;transition:opacity .3s}#scene .x28-usb.on{opacity:.85}#scene .x28-usb.hot{stroke:var(--y);opacity:1}
#scene .x28-lan.hot{stroke:var(--y);opacity:1}
#scene .x28-slab.ft{fill:var(--soft)}
#scene .x28-du{fill:var(--r);opacity:.85}
#scene .x28-con{fill:none;stroke:var(--fs);stroke-width:1.2;opacity:.55}
#scene .x28-t .ft{fill:var(--bsoft)}#scene .x28-root .ft{fill:var(--y)}
#scene .x28-t.on .ft,#scene .x28-t.on .fl,#scene .x28-t.on .fr{fill:var(--y);stroke:var(--yink)}
#scene .x28-t.hit .ft{fill:var(--r)}#scene .x28-t.ok .ft{fill:var(--g)}
#scene .nm{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x28-tl{font:600 11px var(--mono);fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
#scene .x28-sb{font:500 12.5px var(--sans);fill:var(--ink2);paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x28-pin path{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x28-pin circle{fill:#3a2900}
#scene .x28-pin.away path{fill:var(--line)}
#scene .x28-scr{fill:#1f2630!important;stroke:var(--fs)}
#scene .x28-mt text{font:500 9px var(--mono);fill:#d8dde2}
#scene .x28-mt .x28-mp{fill:#9fe3b5}#scene .x28-mt .x28-me{fill:#ff9b9b}#scene .x28-mt .x28-mn{fill:#ffd27a}
#scene .x28-key{fill:var(--line);stroke:var(--fs);stroke-width:.6}
#scene .x28-led{fill:var(--g)!important}
#scene .x28-unit .x28-uf{fill:var(--fl)}#scene .x28-unit.on .x28-uf{fill:var(--y);stroke:var(--yink);stroke-width:2}
#scene .x28-pcb{fill:#2f8a57;stroke:#165c35;stroke-width:1}
#scene .x28-ic{fill:#1d2433!important;stroke:#0d1018}
#scene .x28-plate.ft{fill:var(--bsoft);opacity:.9}
#scene .x28-tp{fill:#d9d9d9;stroke:#6b6b6b;stroke-width:1}#scene .x28-tp.bad{fill:var(--r)}#scene .x28-tp.may{fill:var(--y)}
#scene .x28-tpl{font:600 11px var(--mono);fill:#fff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round}
#scene .x28-probe{stroke:#c98a00;stroke-width:3;stroke-linecap:round}
#scene .x28-lcd{fill:#c9d8b0!important}
#scene .x28-lcdt{font:600 10px var(--mono);fill:#1d2433}
#scene .x28-tag rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x28-tag text{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x28-tag{opacity:0;transition:opacity .3s}#scene .x28-tag.on{opacity:1}
#scene .x28-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x28-tag.bad text{fill:var(--r)}
#scene .x28-sheet path{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x28-sheet .fold{fill:none}
#scene .x28-sheet text{font:600 11px var(--mono);fill:var(--blue)}
#scene .x28-sheet.bad path{stroke:var(--r);fill:var(--rsoft)}#scene .x28-sheet.bad text{fill:var(--r)}
#scene .x28-pk rect{fill:var(--y);stroke:#8a6200}#scene .x28-pk text{font:600 11.5px var(--mono);fill:#3a2900}
#scene .x28-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x28-pk.bad text{fill:#fff}
#scene .x28-pk.file rect{fill:var(--bsoft);stroke:var(--blue)}#scene .x28-pk.file text{fill:var(--blue)}
#scene .x28-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x28-pk.ok text{fill:#fff}
#scene .x28-pk,#scene .x28-sheet{transition:opacity .25s}
#scene .x28-core{fill:var(--bsoft)!important}#scene .x28-cfill{fill:var(--g);stroke:none}#scene .x28-cfill.bad{fill:var(--r)}
.x28-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x28-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x28-ps{color:#9fe3b5}.x28-cm{color:#fff}.x28-e{color:#ff9b9b}.x28-n{color:#ffd27a;font-family:var(--sans)}
.x28-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x28-in span{color:#9fe3b5;white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
.x28-in input{flex:1;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x28-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x28-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x28-quick .x28-cc{color:var(--ink2)}.x28-quick .x28-cc.on{background:var(--y);color:#3a2900;border-color:var(--y)}
.x28-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x28-mis{list-style:none;margin:0;padding:0}
.x28-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x28-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x28-mis li.ok i{background:var(--g);color:#fff}
.x28-mis small{display:block;color:var(--ink2);font-size:13px}
.x28-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px 0;font-size:14px}
.x28-row input,.x28-row select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x28-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--mono)}
.x28-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px var(--mono);white-space:pre-wrap;word-break:break-all}
.x28-code mark{background:var(--ysoft);color:var(--yink);padding:0 2px}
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
const txLine = t => t[0] === 'p' ? `<div><span class="x28-ps">${E(t[1])}</span> <span class="x28-cm">${E(t[2])}</span></div>` : `<div class="x28-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(h = 210, quick = []) {
  return `<div class="x28-term" style="height:${h}px"><div class="x28-out" id="x28out">${TX.map(txLine).join('')}</div>
  <label class="x28-in"><span id="x28ps">${E(prompt())}</span><input id="x28cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x28-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}<button data-cc="1" class="x28-cc">Ctrl+C</button></div>` : ''}`;
}
function termRender() {
  const o = document.getElementById('x28out'); if (!o) return;
  o.innerHTML = TX.map(txLine).join(''); o.scrollTop = o.scrollHeight;
  const p = document.getElementById('x28ps'); if (p) p.textContent = prompt();
  document.querySelectorAll('.x28-cc').forEach(b => b.classList.toggle('on', !!SH.follow));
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
    if (e.target.id !== 'x28cmd') return;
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
    const v = b.dataset.cmd, inp = document.getElementById('x28cmd'); SH.hist.push(v);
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
  s += `<polyline class="x28-cab x28-lan" id="x28lan" points="${pts(LAN)}"/><polyline class="x28-cab x28-lan" points="${pts(LAN_MES)}"/>`;
  s += `<polyline class="x28-cab x28-fix" id="x28fixc" points="${pts(FIXC)}"/>`;
  if (o.usb) s += `<polyline class="x28-cab x28-usb" id="x28u0" points="${pts(USB0)}"/><polyline class="x28-cab x28-usb" id="x28u1" points="${pts(USB1)}"/>`;
  // disk slab with folder tree
  s += box(-4.7, 4.5, 0, 8.0, 12.0, .55, 'x28-slab');
  s += `<polygon id="x28du" class="x28-du" points="${pts([[2.6, 4.7, .1], [2.6, 4.7, .1], [2.6, 4.7, .45], [2.6, 4.7, .45]])}"/>`;
  s += text(-.7, 16.5, 0, o.diskName || 'ดิสก์ของสถานี', 'x28-sb', 22);
  for (const [p, , d, r] of o.tiles) TILE[p] = [-3.7 + d * 2.0, 5.3 + r * 1.3];
  for (const [p] of o.tiles) if (p !== '/') {
    const [x, y] = TILE[p], [px, py] = TILE[tileOf(up(p))];
    s += `<polyline class="x28-con" points="${pts([[px, py, .56], [px, y, .56], [x - .7, y, .56]])}"/>`;
  }
  let tl = ''; // folder names go on top of every tile so the next tile does not hide them
  for (const [p, lab] of o.tiles) {
    const [x, y] = TILE[p];
    s += `<g class="x28-t ${p === '/' ? 'x28-root' : ''}" data-p="${E(p)}">${box(x - .72, y - .4, .55, 1.44, .8, .26, 'x28-tf')}</g>`;
    tl += text(x, y, .85, lab, 'x28-tl', -3);
  }
  s += tl;
  s += `<g id="x28pin" class="x28-pin"><path d="M0 0 L-7 -14 A8 8 0 1 1 7 -14 Z"/><circle cy="-17" r="3.2"/></g>`;
  // PC tower
  s += box(.6, 0, 0, 1.8, 3.2, 3.8, 'x28-pc');
  s += fy(3.2, .85, 2.15, 3.0, 3.25, 'dk') + fy(3.2, .85, 2.15, 2.6, 2.8, 'dk') + fy(3.2, 1.85, 2.1, .4, .6, 'x28-led');
  s += fx(2.4, 2.3, 2.7, .8, 1.0, 'dk') + fx(2.4, 2.75, 3.1, .8, 1.0, 'dk') + fx(2.4, .4, .9, 2.55, 2.95, 'dk');
  if (o.cores) for (let k = 0; k < 4; k++) s += fx(2.4, .35 + k * .6, .8 + k * .6, 1.5, 2.3, 'x28-core') + `<polygon class="x28-cfill" id="x28c${k}" points=""/>`;
  s += text(.9, 1.6, 3.8, 'ts-ict-03', 'nm', -12);
  // monitor + keyboard
  s += box(5.4, 1.0, 0, 2, 1, .12) + box(6.1, 1.25, .12, .6, .4, 1.2);
  s += box(2.9, .6, 1.3, 7.6, .3, 4.7, 'x28-mon') + fy(.9, 3.1, 10.3, 1.5, 5.8, 'x28-scr');
  const [mx, my] = P(...MON);
  s += `<g id="x28mon" class="x28-mt" transform="translate(${f(mx)},${f(my)}) skewY(30)"></g>`;
  s += box(3.6, 2.4, 0, 5.4, 1.5, .2, 'x28-kb');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.21, 3.8 + k * .51, 4.15 + k * .51, 2.55 + r * .42, 2.85 + r * .42, 'x28-key');
  // rack + MES
  s += box(8.6, -6.6, 0, 2.4, 2.6, 5.6, 'x28-rack');
  for (let k = 0; k < 4; k++) s += `<g class="x28-unit" id="x28unit${k}">${fy(-4, 8.8, 10.8, .4 + k * 1.3, 1.4 + k * 1.3, 'x28-uf')}${fy(-4, 10.3, 10.55, .8 + k * 1.3, 1.0 + k * 1.3, 'x28-led')}</g>`;
  s += text(9.8, -5.3, 5.6, 'rack-ts-01', 'nm', -12) + text(9.8, -5.3, 5.6, 'เครื่องในแร็ก', 'x28-sb', 4);
  s += box(12.2, -6.4, 0, 1.8, 2.2, 2.6, 'x28-mes') + fy(-4.2, 12.4, 13.8, 1.6, 2.2, 'dk');
  s += text(13.1, -5.3, 2.6, 'MES', 'nm', -12) + text(13.1, -5.3, 2.6, 'ระบบเก็บผล', 'x28-sb', 4);
  // ICT fixture + board
  s += box(12.6, -.2, 0, 3.4, 2.6, 1.0) + top(1.01, 12.9, 15.7, .1, 2.1, 'x28-pcb') + box(13.5, .5, 1.01, .9, .8, .16, 'x28-ic');
  for (const [a, b] of [[12.8, 0], [15.6, 0], [12.8, 2.0], [15.6, 2.0]]) s += box(a, b, 1.0, .2, .2, 1.5);
  s += `<line class="x28-probe" id="x28probe" x1="0" y1="0" x2="0" y2="0"/>`;
  s += box(12.7, -.1, 2.5, 3.2, 2.4, .22, 'x28-plate');
  const [tx, ty] = P(14.9, 1.5, 1.02);
  s += `<ellipse id="x28tp" class="x28-tp" cx="${f(tx)}" cy="${f(ty)}" rx="5" ry="3"/>` + text(14.9, 1.5, 1.02, 'TP17', 'x28-tpl', 15);
  s += text(16.6, .2, 0, 'fixture ICT', 'nm', 20) + text(16.6, .2, 0, 'บอร์ดที่ทดสอบ (DUT)', 'x28-sb', 36);
  if (o.usb) {
    s += box(9.6, 2.6, 0, 2.2, 1.4, 1.1, 'x28-dmm') + fy(4.0, 9.8, 11.1, .5, .95, 'x28-lcd') + fy(4.0, 11.25, 11.6, .45, .75, 'dk');
    const [dx, dy] = P(9.9, 4.0, .6); s += `<g transform="translate(${f(dx)},${f(dy)}) skewY(30)"><text id="x28dmmv" class="x28-lcdt" x="0" y="0"></text></g>`;
    s += text(10.7, 4.0, 0, 'DMM', 'nm', 20);
    s += box(12.3, 4.9, 0, .9, .95, .45, 'x28-scan') + box(12.4, 5.0, .45, .5, .6, .6, 'x28-scan') + text(12.75, 5.85, 0, 'สแกนเนอร์', 'x28-sb', 20);
    for (const k of [0, 1]) s += `<g class="x28-tag" id="x28tag${k}"><rect x="-48" y="-11" width="96" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  }
  s += `<g id="x28sheet" class="x28-sheet" style="opacity:0"><path d="M-9 -12 h12 l6 6 v18 h-18 z"/><path class="fold" d="M3 -12 v6 h6"/><text x="12" y="4"></text></g>`;
  for (let k = 0; k < 4; k++) s += `<g id="x28pk${k}" class="x28-pk" style="opacity:0"><rect x="-30" y="-11" width="60" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  return s;
}
function screen(api) {
  const g = api.q('#x28mon'); if (!g) return;
  const flat = TX.map(t => t[0] === 'p' ? [t[1] + ' ' + t[2], 'p'] : [t[1], t[0]]);
  if (TYPING != null && TYPING !== '') flat.push([prompt() + ' ' + TYPING + '▌', 'p']); else flat.push([prompt() + ' ▌', 'p']);
  const L = flat.slice(-6), cut = s => s.length > 28 ? s.slice(0, 27) + '…' : s;
  g.innerHTML = L.map(([s, c], i) => `<text y="${i * 12}" class="x28-m${c}">${E(cut(s))}</text>`).join('');
}
const pinXY = p => { const [x, y] = TILE[tileOf(p)]; return I.P(x + .6, y + .1, .82); };
function tilesOn(api, p, cls = 'on') { api.qa('.x28-t').forEach(t => t.classList.toggle(cls, p != null && (Array.isArray(p) ? p : [p]).map(tileOf).includes(t.dataset.p))); }
function token(api, id, label, cls = '') { const g = api.q(id); g.querySelector('text').textContent = label; g.setAttribute('class', (id === '#x28sheet' ? 'x28-sheet ' : 'x28-pk ') + cls); g.style.opacity = 1; return g; }
const arc = (a, b, h = 60) => { const n = 14, out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * h]); } return out; };
const monPt = () => I.P(6.7, .9, 3.6);
const ANIM = {
  async cd(api, e) { const pin = api.q('#x28pin'); tilesOn(api, e.to); api.pan(pinXY(e.to)[0]); await api.along(pin, arc(pinXY(e.from), pinXY(e.to), 40), 650); },
  async read(api, e) { if (!TILE['/'] || SH.stack.length) return; tilesOn(api, e.p); const g = token(api, '#x28sheet', base(e.p)); await api.along(g, arc(tilePt(e.p), monPt(), 70), 900); g.style.opacity = 0; },
  async write(api, e) { tilesOn(api, e.p); const g = token(api, '#x28sheet', base(e.p), e.over ? 'bad' : ''); await api.along(g, arc(monPt(), tilePt(e.p), 70), 900); g.style.opacity = 0; },
  async list(api, e) { if (SH.stack.length) return; tilesOn(api, e.p); await api.sleep(350); },
  async find(api, e) { tilesOn(api, e.hit.length ? e.hit : null, 'hit'); await api.sleep(700); },
  async ssh(api, e) { await lanTrip(api, 'ssh', false); },
  async exit(api, e) { await lanTrip(api, 'exit', true); },
  async scp(api, e) { await lanTrip(api, base(e.p).slice(0, 12), e.dir === 'in', 'file'); if (e.dir === 'in') { tilesOn(api, e.p); } },
  async sshbad(api) { await lanTrip(api, 'ssh', false, 'bad', true); }
};
async function lanTrip(api, label, back, cls = '', bounce) {
  const pts = P3(LAN), g = token(api, '#x28pk0', label, cls);
  api.pan(pts[3][0]);
  await api.along(g, back ? pts.slice().reverse() : pts, 1300, true);
  if (bounce) await api.along(g, pts.slice().reverse(), 900, true);
  g.style.opacity = 0;
}
async function animate(api, ev) { for (const e of ev) { const f = ANIM[e.k]; if (f) await f(api, e); } }
function syncCore(api) {
  const local = !SH.stack.length;
  api.at('#x28pin', pinXY(local ? SH.cwd : (SH.stack[0] || SH).cwd));
  api.q('#x28pin').classList.toggle('away', !local);
  api.q('#x28unit2').classList.toggle('on', SH.host === 'rack-ts-01');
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
  if (!api.q('.x28-flow')) api.qa('.x28-cab').forEach((c, i) => { const n = c.cloneNode(); n.removeAttribute('id'); n.setAttribute('class', 'x28-flow'); n.dataset.of = c.id === 'x28lan' ? 'rack' : c.id === 'x28fixc' ? 'fix' : c.id === 'x28u0' ? 'usb' : c.classList.contains('x28-lan') ? 'mes' : 'c' + i; c.after(n); });
  const pin = api.q('#x28pin'); if (pin && !pin.querySelector('.x28-ring')) pin.insertAdjacentHTML('afterbegin', '<circle class="x28-ring" cy="-17" r="8"/>');
}
function fxFrame(api, ph) {
  api.qa('.x28-flow').forEach(fl => { const cab = fl.previousElementSibling, on = LIVE.includes(fl.dataset.of) && (!cab || +getComputedStyle(cab).opacity > .1); fl.style.opacity = on ? 1 : 0; if (on) fl.style.strokeDashoffset = (-ph * 64).toFixed(1); });
  const r = api.q('.x28-ring'), q = ph % 1; if (r) { r.setAttribute('r', (8 + 12 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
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
  setFocus(api, ''); fxFrame(api, 0); api.qa('.x28-flow').forEach(fl => { fl.style.opacity = 0; });
}
function labPulse(api) {
  ensureFx(api);
  api.tween(3200, e => fxFrame(api, e * 3)).then(() => setFocus(api, ''), () => {});
}

/* ---------- b1-28 data (ตัวอย่างจากหน้า 28 ของเล่ม 1) ---------- */
const TILES = [['/', '/', 0, 4], ['/etc', 'etc', 1, 0], ['/etc/cron.d', 'cron.d', 2, 0], ['/opt', 'opt', 1, 1], ['/opt/testexec', 'testexec', 2, 1], ['/opt/testexec/bin', 'bin', 3, 1], ['/opt/testexec/config', 'config', 3, 2], ['/opt/testexec/limits', 'limits', 3, 3],
  ['/var', 'var', 1, 4], ['/var/log', 'log', 2, 4], ['/var/log/testexec', 'testexec', 3, 4], ['/data', 'data', 1, 5], ['/data/datalog', 'datalog', 2, 5], ['/data/outbox', 'outbox', 2, 6],
  ['/tmp', 'tmp', 1, 7], ['/home', 'home', 1, 8], ['/home/tdev', 'tdev', 2, 8]];
GID = {tdev: 1000, eng2: 1003, testdev: 1002};
const hhmmss = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
function mkLog() { // 30 earlier boards; 6 of them needed two retries -> 36 WARN lines, board 31 adds the 37th
  const L = []; let t = 8 * 3600 + 41 * 60 + 2 - 30 * 142;
  for (let i = 1; i <= 30; i++) {
    const sn = 'SN26111200' + String(i).padStart(2, '0'), two = [3, 8, 12, 17, 21, 26].includes(i);
    L.push(`${hhmmss(t)} INFO  ${sn} start`, `${hhmmss(t + 7)} WARN  probe TP17 no contact, retry 1`);
    if (two) L.push(`${hhmmss(t + 11)} WARN  probe TP17 no contact, retry 2`);
    L.push(`${hhmmss(t + (two ? 15 : 11))} INFO  ${sn} PASS ${two ? '23.2' : '19.2'} s`);
    t += 142;
  }
  return L;
}
const LOGN = ['08:41:02 INFO  SN2611120031 start', '08:41:09 WARN  probe TP17 no contact, retry 1', '08:41:13 INFO  SN2611120031 PASS 19.2 s'];
const CSVR = [['01', 'PASS', '10.1'], ['04', 'FAIL', '11.2'], ['05', 'PASS', '9.9'], ['09', 'FAIL', '8.7'], ['04', 'FAIL', '11.4'], ['10', 'PASS', '10.2'], ['11', 'FAIL', '11.0'], ['04', 'FAIL', '11.3'], ['12', 'PASS', '10.0'], ['09', 'FAIL', '8.9']]
  .map(([n, r, v], i) => `SN26111200${n},ts-ict-03,2026-11-12T08:${String(15 + i * 2).padStart(2, '0')}:02,R_SENSE,${v},9.5-10.5,mΩ,${r}`);
const DAYDIRS = [['2026-10-20', 'LOT2610-03', 23.4], ['2026-10-28', 'LOT2610-09', 15.2], ['2026-10-29', 'LOT2610-10', 14.6], ['2026-11-11', 'LOT2611-07', 1.4], ['2026-11-12', 'LOT2611-07', 0.3]];
let API, BMODE, DISKV, PROBE = 1.9, NB = 0, DONE = [], CWD0 = '/var/log', PIN = 'testexec/agent.log', VIEW = 'tail', STG = [1, 1, 1, 1, 1], UNIQ = false, CH = '666', MTN = 14;
SYS = {
  df(a, s, c) {
    c.ev.push({k: 'disk'});
    const {size, used, res} = DISKV, av = Math.max(0, Math.round(size - used - res)), pct = used + av ? Math.ceil(used / (used + av) * 100) : 0;
    return ['Filesystem      Size  Used Avail Use% Mounted on', `/dev/sdb1       ${size}G  ${used}G ${String(av).padStart(5)} ${String(pct).padStart(3)}% /data`];
  },
  crontab: () => ['no crontab for tdev']
};
function reset() {
  HOSTS = {
    'ts-ict-03': mkfs([
      ['/etc/cron.d/datalog-cleanup', {body: ['#30 2 * * * tdev /opt/testexec/bin/cleanup.sh'], mt: 'Oct 21 16:40'}],
      ['/opt/testexec/bin/'], ['/opt/testexec/config/station.yaml', {body: ['station: ts-ict-03', 'datalog_dir: /data/datalog']}], ['/opt/testexec/README.txt', {body: ['README ของโปรแกรมทดสอบ (ตัวอย่าง)']}],
      ['/opt/testexec/limits/MB-A12_rev3.csv', {m: 'rw-rw-rw-', o: 'root', g: 'testdev', sz: 18234, mt: 'Nov 12 09:14', body: ['step,limit,unit', 'R12_PULLUP,5200,ohm']}],
      ['/var/log/testexec/agent.log', {o: 'tdev', g: 'testdev', m: 'rw-rw-r--', body: mkLog()}],
      ['/data/datalog/', {du: '859G'}], ['/data/outbox/', {du: '11G'}], ['/tmp/', {m: 'rwxrwxrwt'}], ['/home/tdev/', {o: 'tdev', g: 'tdev'}],
      ...DAYDIRS.map(([d, l, age]) => [`/data/datalog/${d}/${l}.csv`, {o: 'tdev', g: 'testdev', age, body: d === '2026-11-12' ? CSVR : []}])
    ])
  };
  GROUPS = {tdev: ['tdev', 'testdev'], eng2: ['eng2']};
  FS = HOSTS['ts-ict-03'];
  SH = {user: 'tdev', host: 'ts-ict-03', cwd: '/home/tdev', home: '/home/tdev', stack: [], known: [], hist: [], follow: null, ask: null};
  TX = []; TYPING = ''; DISKV = {size: 916, used: 870, res: 46}; DONE = [];
}
const FILE = '/data/datalog/2026-11-12/LOT2611-07.csv', LIM = '/opt/testexec/limits/MB-A12_rev3.csv', LOGF = '/var/log/testexec/agent.log';

/* ---------- scene extras: pipe belt ---------- */
const SX = [6, 8.6, 11.2, 13.8, 16.4], BY = 7.8, SN = ['grep FAIL', 'cut -d, -f1', 'sort', 'uniq -c', 'sort -rn'];
function belt() {
  const {box, poly, text} = I;
  let s = poly([[4.8, BY - .5, 0], [17.6, BY - .5, 0], [17.6, BY + .5, 0], [4.8, BY + .5, 0]], 'belt');
  s += `<polyline class="rail" points="${I.pts([[4.9, BY, .02], [17.5, BY, .02]])}"/>`;
  SX.forEach((x, i) => { s += `<g class="x28-st" id="x28s${i}">${box(x - .6, BY - .55, 0, 1.2, 1.1, .8)}</g>` + text(x, BY + .55, 0, SN[i], 'x28-sl', 17) + `<text class="x28-cnt" id="x28n${i}" text-anchor="middle"></text>`; });
  for (let j = 0; j < 6; j++) s += `<g class="x28-row" id="x28r${j}" style="opacity:0"><rect x="-40" y="-9" width="80" height="16" rx="3"/><text y="3.5" text-anchor="middle"></text></g>`;
  return s;
}
const stagePt = (i, j, n = 1) => { const [x, y] = I.P(SX[i], BY, .8); return [x, y - 24 - (n - 1 - j) * 17]; };
const shortRow = l => l.trim().replace(/^(\d+) /, '$1× ').replace(/SN26111200(\d\d)/, 'SN…$1').replace(/,.*$/, ',…FAIL');
function pipeOuts(on = STG, uq = UNIQ) {
  const cmds = SN.map((c, i) => i === 0 ? `grep FAIL ${FILE}` : c).filter((c, i) => on[i]);
  if (uq) cmds.push('sort -u', 'wc -l');
  const outs = []; const save = TX.slice();
  for (let i = 1; i <= cmds.length; i++) { const r = exec(cmds.slice(0, i).join(' | ')); outs.push([cmds[i - 1], r.out.filter(o => o[0] === 'o').map(o => o[1])]); }
  TX = save; return outs;
}
async function pipeAnim(api) {
  const outs = pipeOuts([1, 1, 1, 1, 1], false), rows = api.qa('.x28-row');
  api.pan(I.P(11.2, BY, 0)[0]);
  rows.forEach(r => { r.style.opacity = 0; }); api.qa('.x28-cnt').forEach(t => { t.textContent = ''; });
  const src = tilePt(FILE);
  for (let i = 0; i < 5; i++) {
    await waitSay(api, 2 + i); const L = outs[i][1], st = api.q('#x28s' + i);
    st.classList.add('on');
    await Promise.all(L.map((l, j) => { const g = rows[j]; g.querySelector('text').textContent = shortRow(l); g.style.opacity = 1; const pn = i ? outs[i - 1][1].length : 1, from = i ? stagePt(i - 1, Math.min(j, pn - 1), pn) : src; return api.along(g, i ? [from, stagePt(i, j, L.length)] : arc(from, stagePt(i, j, L.length), 40), i ? 700 : 1000); }));
    rows.forEach((g, j) => { if (j >= L.length) g.style.opacity = 0; });
    const [nx, ny] = I.P(SX[i], BY + .55, 0), t = api.q('#x28n' + i); t.setAttribute('x', nx); t.setAttribute('y', ny + 32); t.textContent = `${L.length} บรรทัด`;
    if (BMODE === 'pipe') API.log([i + 1, `<code>${E(SN[i])}</code>`, L.length, `<code>${E(L[0] || '')}</code>`]);
    await api.sleep(900); st.classList.remove('on');
  }
}

/* ---------- sync, typing, card B ---------- */
function probe(api, z) { const [x1, y1] = I.P(14.9, 1.5, 2.5), [x2, y2] = I.P(14.9, 1.5, z), l = api.q('#x28probe'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); }
function du(api, k) { const y1 = 4.7 + 11.6 * k; api.q('#x28du').setAttribute('points', I.pts([[3.3, 4.7, .08], [3.3, y1, .08], [3.3, y1, .47], [3.3, 4.7, .47]])); }
const diskK = () => { const {size, used, res} = DISKV, av = Math.max(0, size - used - res); return used / (used + av || 1); };
function sync(api) { syncCore(api); probe(api, 1.9); du(api, diskK()); }
Object.assign(ANIM, {
  async disk(api) { api.pan(I.P(3.3, 10, 0)[0]); const k = diskK(); await api.tween(1000, e => du(api, e * k)); },
  async meta(api, e) { tilesOn(api, e.p, 'ok'); await api.sleep(700); tilesOn(api, null, 'ok'); }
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
function touched(r) {
  const t = [];
  for (const e of r.ev) {
    if (e.k === 'cd') t.push('ย้ายไป ' + e.to); else if (e.k === 'read') t.push('อ่านไฟล์ ' + e.p); else if (e.k === 'list') t.push('ดูรายชื่อใน ' + e.p);
    else if (e.k === 'write') t.push((e.app ? 'เขียนต่อท้าย ' : e.over ? 'เขียนทับของเดิมใน ' : 'สร้างไฟล์ ') + e.p); else if (e.k === 'meta') t.push('เปลี่ยนสิทธิ์ของ ' + e.p);
    else if (e.k === 'disk') t.push('อ่านพื้นที่ดิสก์ /data'); else if (e.k === 'sudo') t.push('สั่งในนาม root'); else if (e.k === 'follow') t.push('ตามดูบรรทัดใหม่ของ ' + e.p);
    else if (e.k === 'find') t.push(`ค้นเจอ ${e.hit.length} ไฟล์`); else if (e.k === 'grep') t.push(`grep เลือกได้ ${e.n} บรรทัด`);
  }
  return [...new Set(t)].join(' แล้ว') || 'แปลงข้อความที่ส่งต่อมาทาง pipe';
}
function touchCard(api, empty) { BMODE = 'touch'; NB = 0; api.cardB('คำสั่งนี้แตะอะไร', 'ตัวอย่าง', api.logTable(['#', 'คำสั่ง', 'แตะอะไร', 'ผล'], empty || 'พิมพ์คำสั่ง หรือกด PLAY')); }
ONRUN = (line, r) => {
  if (BMODE === 'touch' && API && line.trim()) {
    const err = r.out.find(o => o[0] === 'e');
    API.log([++NB, `<code>${E(line.length > 34 ? line.slice(0, 33) + '…' : line)}</code>`, E(touched(r)), err ? API.res('error', 'bad') : API.res('ok', 'ok')], err ? 'bad' : '');
  }
  if (API && API.mode === 'lab') { mission(line, r); diskCard(API); }
};

/* ---------- step cards ---------- */
const CWDS = ['/home/tdev', '/opt/testexec', '/opt/testexec/config', '/var/log', '/data/datalog'];
function trace(cwd, p) {
  const steps = [], start = p.startsWith('/') ? '/' : p.startsWith('~') ? '/home/tdev' : cwd; let cur = start;
  for (const s of p.replace(/^~/, '').split('/').filter(Boolean)) { if (s === '.') continue; cur = s === '..' ? up(cur) : join(cur, s); steps.push([s, cur]); }
  return {start, steps, abs: cur};
}
function cardPath(api) {
  const t = trace(CWD0, PIN), n = FS[t.abs];
  api.cardA('path เต็ม กับ path นับต่อ', 'คำนวณจริงทีละช่วง', `<div class="x28-row"><label>อยู่ที่ <select id="x28cwd">${CWDS.map(c => `<option ${c === CWD0 ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>พิมพ์ <input id="x28p" value="${E(PIN)}" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:210px"></label></div>
    <div class="x28-trace"><span class="st">${PIN.startsWith('/') ? 'ขึ้นต้นด้วย / เริ่มจากราก' : PIN.startsWith('~') ? '~ เริ่มจาก home' : 'ไม่ขึ้นต้นด้วย / เริ่มจากที่อยู่ตอนนี้'} <code>${E(t.start)}</code></span>${t.steps.map(([s, c]) => `<span><b>${E(s)}</b>${s === '..' ? ' ขึ้นหนึ่งชั้น' : ''} → <code>${E(c)}</code></span>`).join('')}</div>
    <div class="x28-code">${E(t.abs)}  ${n ? api.res(n.t === 'd' ? 'โฟลเดอร์' : 'ไฟล์', 'ok') : api.res('No such file or directory', 'bad')}</div>
    <div class="defs"><button data-ex="0">ลองเอง 1: อยู่ /var/log พิมพ์ testexec/agent.log</button><button data-ex="1">ลองเอง 2: อยู่ /opt/testexec/config พิมพ์ ../bin</button><button data-go="1">ให้สถานีพิมพ์คำสั่งนี้</button></div>`);
  tilesOn(api, n ? t.abs : null);
  api.A.onchange = e => { if (e.target.id === 'x28cwd') { CWD0 = e.target.value; cardPath(api); } };
  api.A.oninput = e => { if (e.target.id === 'x28p') { PIN = e.target.value; const p = e.target.selectionStart; cardPath(api); const el = document.getElementById('x28p'); el.focus(); el.setSelectionRange(p, p); } };
  api.A.onkeydown = null;
  api.A.onclick = e => {
    const b = e.target.closest('[data-ex],[data-go]'); if (!b) return;
    if (b.dataset.ex) { [CWD0, PIN] = [['/var/log', 'testexec/agent.log'], ['/opt/testexec/config', '../bin']][+b.dataset.ex]; cardPath(api); }
    else { const t2 = trace(CWD0, PIN), dir = FS[t2.abs] && FS[t2.abs].t === 'd'; userRun(api, 'cd ' + CWD0); userRun(api, (dir ? 'cd ' : 'cat ') + PIN); }
  };
}
function cardLog(api) {
  const L = FS[LOGF].body, cnt = L.filter(l => l.includes('TP17 no contact')).length;
  const view = VIEW === 'head' ? L.slice(0, 10) : VIEW === 'tail' ? L.slice(-10) : L.filter(l => l.includes('TP17 no contact')).slice(-6);
  const extra = cnt * 4;
  api.cardA('อ่าน agent.log', `${L.length} บรรทัด log ตัวอย่าง`, `<div class="defs" style="padding-bottom:0">${[['head', 'head (10 บรรทัดแรก)'], ['tail', 'tail (10 บรรทัดสุดท้าย)'], ['grep', 'grep "TP17 no contact"']].map(([k, t]) => `<button data-v="${k}" aria-pressed="${VIEW === k}">${t}</button>`).join('')}</div>
    <div class="x28-code x28-log">${view.map(l => { const lv = l.slice(9, 14).trim(); return `<span class="${lv}">${E(l)}</span>`; }).join('\n')}</div>
    <div class="x28-bars"><div><span>ปกติ</span><i style="width:${15 / 23 * 100}%">15 s PASS</i></div><div><span>วันนี้</span><i style="width:${15 / 23 * 100}%">ทดสอบเท่าเดิม</i><i class="w" style="width:${4 / 23 * 100}%">+4 s</i></div></div>
    <p class="x28-note"><code>grep -c "TP17 no contact"</code> = <b>${cnt}</b> ครั้ง ถ้าแต่ละครั้งเสียเวลาราว 4 วินาที ล็อตนี้ช้าลงรวมราว ${cnt} × 4 = <b>${extra} วินาที</b> หรือประมาณ ${(extra / 60).toFixed(1)} นาที บอร์ดยังผ่านทุกแผ่น แต่ควรแจ้งช่างให้เช็กเข็ม TP17</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { VIEW = b.dataset.v; cardLog(api); } };
  api.A.oninput = api.A.onchange = api.A.onkeydown = null;
}
function pipeTable(api) { BMODE = 'pipe'; api.cardB('ข้อมูลหลังแต่ละขั้น', 'ข้อมูลตัวอย่าง', api.logTable(['ขั้น', 'คำสั่ง', 'บรรทัด', 'บรรทัดแรก'], 'กด PLAY ดูข้อมูลไหลผ่านสายพาน')); }
function cardPipe(api) {
  const outs = pipeOuts(), last = outs[outs.length - 1];
  const cmd = outs.map(o => o[0]).join(' | ').replace(FILE, 'LOT2611-07.csv');
  api.cardA('ต่อ pipe ทีละขั้น', 'รันจริงกับไฟล์ตัวอย่าง', `<div class="defs" style="padding-bottom:0">${SN.map((c, i) => `<button data-s="${i}" aria-pressed="${!!STG[i]}" ${i === 0 ? 'disabled' : ''}>${E(c)}</button>`).join('')}<button data-u="1" aria-pressed="${UNIQ}">| sort -u | wc -l</button></div>
    <div class="x28-code">${E(cmd)}</div>
    <div class="x28-flow">${outs.map(([c, L]) => `<div><b>${E(c.replace(FILE, 'LOT2611-07.csv'))}</b><small>${L.length} บรรทัด</small><pre>${E(L.join('\n'))}</pre></div>`).join('')}</div>
    <p class="x28-note">${!STG[2] && STG[3] ? '<b class="hot">ปิด sort ก่อน uniq -c แล้วนับผิด</b> เพราะ uniq นับเฉพาะบรรทัดซ้ำที่อยู่ติดกัน' : UNIQ ? `ได้ ${E(last[1][0] || '')} คือจำนวนบอร์ดที่ fail ไม่ใช่จำนวนบรรทัด` : 'grep นับบรรทัด ไม่ได้นับบอร์ด ลองกดปุ่มสุดท้ายเพื่อนับจำนวนบอร์ด'}</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-s],[data-u]'); if (!b || b.disabled) return; if (b.dataset.u) UNIQ = !UNIQ; else STG[+b.dataset.s] = STG[+b.dataset.s] ? 0 : 1; cardPipe(api); };
  api.A.oninput = api.A.onchange = api.A.onkeydown = null;
}
const USERS = [['root', 'เจ้าของไฟล์'], ['tdev', 'อยู่กลุ่ม testdev'], ['eng2', 'ไม่อยู่กลุ่ม testdev']];
function cardPerm(api) {
  const m = rwx(CH), n = FS[LIM], line = longLs('MB-A12_rev3.csv', Object.assign({}, n, {m}));
  api.cardA('สิทธิ์ไฟล์เกณฑ์ MB-A12_rev3.csv', 'แปลงเลข ↔ rwx จริง', `<div class="x28-bits">${[0, 1, 2].map(g => `<div><small>${['เจ้าของ', 'กลุ่ม', 'คนอื่น'][g]}</small>${[0, 1, 2].map(b => `<button data-b="${g * 3 + b}" aria-pressed="${m[g * 3 + b] !== '-'}">${'rwx'[b]}</button>`).join('')}<em>${CH[g]}</em></div>`).join('')}
    <label>เลข <input id="x28ch" value="${CH}" maxlength="3" inputmode="numeric" style="width:70px"></label></div>
    <div class="x28-code">${E(line)}</div>
    <div class="kv" style="padding:4px 16px 0">${USERS.map(([u, d]) => { const nn = Object.assign({}, n, {m}); return `<div>${u} (${d})</div><div>อ่าน ${can(nn, 0, u) ? api.res('ได้', 'ok') : api.res('ไม่ได้', 'bad')} เขียน ${can(nn, 1, u) ? api.res('ได้', u === 'eng2' ? 'bad' : 'ok') : api.res('ไม่ได้', 'done')}</div>`; }).join('')}</div>
    <div class="defs"><button data-c="666">666 แบบในเล่ม</button><button data-c="664">664 หลังแก้</button><button data-c="750">750</button><button data-run="1">ให้สถานีสั่ง sudo chmod ${CH}</button></div>
    <p class="x28-note">r = 4 w = 2 x = 1 รวมกันทีละชุด ${[0, 1, 2].map(g => `${m.slice(g * 3, g * 3 + 3)} = ${CH[g]}`).join(' ')} ${m[7] === 'w' ? '<b class="hot">ชุดสุดท้ายมี w แปลว่าใครก็เขียนทับไฟล์เกณฑ์ได้</b>' : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-b],[data-c],[data-run]'); if (!b) return;
    if (b.dataset.b) { const a = [...m]; const i = +b.dataset.b; a[i] = a[i] === '-' ? 'rwx'[i % 3] : '-'; CH = num(a.join('')); }
    if (b.dataset.c) CH = b.dataset.c;
    if (b.dataset.run) { userRun(api, 'cd /opt/testexec/limits'); userRun(api, `sudo chmod ${CH} MB-A12_rev3.csv`); userRun(api, 'ls -l MB-A12_rev3.csv'); }
    cardPerm(api);
  };
  api.A.oninput = e => { if (e.target.id === 'x28ch' && /^[0-7]{3}$/.test(e.target.value)) { CH = e.target.value; cardPerm(api); const el = document.getElementById('x28ch'); el.focus(); el.setSelectionRange(3, 3); } };
  api.A.onchange = api.A.onkeydown = null;
}

/* ---------- lab: disk full ---------- */
function diskCard(api) {
  const {size, used, res} = DISKV, av = Math.max(0, Math.round(size - used - res)), pct = used + av ? Math.ceil(used / (used + av) * 100) : 0;
  const files = DAYDIRS.map(([d, l, age]) => [d, l, age, Math.floor(age) > MTN]);
  BMODE = 'disk';
  api.cardB('ดิสก์ /data', 'คำนวณจริง ค่าตัวอย่าง', `<div class="x28-df"><i class="u" style="width:${used / size * 100}%">Used ${used}G</i><i class="r" style="width:${res / size * 100}%"></i></div>
    <div class="x28-row"><label>Used <input type="range" id="x28u" min="700" max="${size}" value="${used}"></label><label>กันไว้ให้ root <input type="range" id="x28r" min="0" max="10" step="1" value="${Math.round(res / size * 100)}"> ${Math.round(res / size * 100)}%</label></div>
    <div class="x28-code">Size ${size}G  Used ${used}G  Avail ${av}G  Use% ${pct}%</div>
    <p class="x28-note">Use% คิดจาก Used ÷ (Used + Avail) ไม่ได้หารด้วย Size เพราะราว 5% ของดิสก์กันไว้ให้ root ทำให้ Avail เป็น 0 ได้ทั้งที่ Used ยังน้อยกว่า Size</p>
    <div class="x28-row">find -mtime +<input id="x28m" type="number" min="0" max="30" value="${MTN}" style="width:70px"> นับเป็นวันเต็ม ปัดเศษทิ้ง</div>
    <div class="mes"><table><thead><tr><th>โฟลเดอร์</th><th>อายุจริง</th><th>นับเป็น</th><th>ตรงไหม</th></tr></thead><tbody>${files.map(([d, l, age, hit]) => `<tr><td><code>${d}/${l}.csv</code></td><td>${age} วัน</td><td>${Math.floor(age)} วัน</td><td>${hit ? api.res('ตรง', 'bad') : api.res('ไม่ตรง', 'ok')}</td></tr>`).join('')}</tbody></table></div>`);
  api.B.oninput = e => {
    if (e.target.id === 'x28u') DISKV.used = +e.target.value; else if (e.target.id === 'x28r') DISKV.res = Math.round(+e.target.value / 100 * size); else if (e.target.id === 'x28m') MTN = Math.max(0, +e.target.value || 0); else return;
    const id = e.target.id; diskCard(api); du(api, diskK()); const el = document.getElementById(id); el && el.focus();
  };
}
const MIS = [
  {t: 'ดูว่า /data เต็มแค่ไหน', h: 'df -h /data', ok: (l, r) => /^df\b/.test(l.trim()) && r.ok},
  {t: 'หาว่าโฟลเดอร์ไหนใน /data ใช้ที่มากที่สุด', h: 'du -sh /data/*', ok: (l, r) => /^du\b/.test(l.trim()) && /\/data/.test(l) && r.ok},
  {t: 'ดูรายชื่อ csv ที่เก่ากว่า 14 วัน โดยยังไม่ลบ', h: 'find /data/datalog -name "*.csv" -mtime +14', ok: (l, r) => /^find\b/.test(l.trim()) && /-mtime \+14/.test(l) && !/-delete/.test(l) && r.ok},
  {t: 'หาว่าทำไมไฟล์เก่าไม่ถูกลบตามปกติ', h: 'ดูงาน cron ใน /etc/cron.d/datalog-cleanup', ok: (l, r) => /datalog-cleanup/.test(l) && r.ok && r.ev.some(e => e.k === 'read')}
];
function mission(line, r) { MIS.forEach((m, i) => { if (!DONE.includes(i) && m.ok(line, r)) DONE.push(i); }); if (API) API.side(labSide()); }
function labSide() {
  return `<div class="blk stepc"><h3><i>${DONE.length}</i>ดิสก์เต็ม ไล่ให้ถึงต้นเหตุ</h3><p>สถานีฟ้องว่าเขียน datalog ไม่ได้ ให้ใช้เทอร์มินัลไล่หาว่าอะไรกินที่ และทำไมไฟล์เก่าไม่ถูกลบ ภาพจะแสดงว่าคำสั่งไปแตะโฟลเดอร์ไหน</p></div>
    <div class="blk"><ul class="x28-mis">${MIS.map((m, i) => `<li class="${DONE.includes(i) ? 'ok' : ''}"><i>${DONE.includes(i) ? '✓' : i + 1}</i><span>${E(m.t)}<small>${E(m.h)}</small></span></li>`).join('')}</ul></div>
    ${DONE.includes(3) ? '<div class="blk stepc"><h3><i>!</i>เจอต้นเหตุแล้ว</h3><p>บรรทัด cron ขึ้นต้นด้วย <code>#</code> แปลว่ามีคนปิดงานลบไฟล์เก่าไว้ ถ้าเราลบไฟล์อย่างเดียวแล้วจบงาน อีกไม่กี่สัปดาห์ดิสก์ก็จะเต็มอีก จึงต้องแจ้งพี่เลี้ยงให้แก้ที่งาน cron ด้วย</p></div>' : ''}
    <div class="blk miss"><h4>ระวัง</h4><ul><li>อย่าลบ <code>/data/outbox</code> เพราะเป็นไฟล์ที่รอส่ง MES</li><li>ลบ datalog ได้เมื่อพี่เลี้ยงหรือ QA อนุมัติแล้วเท่านั้น</li></ul></div>`;
}
const SOLVE = ['df -h /data', 'du -sh /data/*', 'find /data/datalog -name "*.csv" -mtime +14', 'cat /etc/cron.d/datalog-cleanup'];

/* ---------- lesson ---------- */
const STEPS = [
  {t: 'path เต็ม กับ path นับต่อ',
    say: ["path คือที่อยู่ของไฟล์ เหมือนบ้านเลขที่ ที่บอกทางจากโฟลเดอร์หนึ่งไปอีกโฟลเดอร์หนึ่ง", "ถ้า path ขึ้นต้นด้วยเครื่องหมายทับ เครื่องจะเริ่มนับจากรากของดิสก์เสมอ เราเรียกว่า absolute path", "ถ้าไม่ขึ้นต้นด้วยทับ เครื่องจะนับต่อจากโฟลเดอร์ที่เรายืนอยู่ตอนนี้ เราเรียกว่า relative path", "ดูหมุดสีเหลืองบนดิสก์ ตอนนี้เราอยู่ที่ /opt/testexec พอพิมพ์ cat config/station.yaml เครื่องจะต่อเป็น /opt/testexec/config/station.yaml ให้เอง", "ไฟล์นี้บอกว่า datalog_dir คือ /data/datalog แปลว่าผลวัดเก็บอยู่ที่นั่น เราจึงไม่ต้องเดา", "ต่อมาย้ายไปอยู่ที่ /var/log แล้วพิมพ์ testexec/agent.log เครื่องก็เปิด /var/log/testexec/agent.log", "จุดสองจุดแปลว่าขึ้นไปหนึ่งชั้น อยู่ใน config แล้วพิมพ์ cd ../bin จะขึ้นไปที่ testexec ก่อน แล้วจึงเข้า bin", "สิ่งที่ต้องจำคือ ต้องรู้ก่อนว่าตัวเองอยู่ไหน แล้วค่อยใช้ relative path ไม่อย่างนั้นคำสั่งจะไปทำกับไฟล์ผิดตัว"],
    cmds: [['cd /opt/testexec', 'path ขึ้นต้นด้วย / นับจากราก', '', 1], ['ls'], ['cat config/station.yaml', 'path นับต่อจาก /opt/testexec', '', 3], ['cd /var/log', '', '', 5], ['tail -n 3 testexec/agent.log', 'เปิด /var/log/testexec/agent.log'], ['cd /opt/testexec/config', '', '', 6], ['cd ../bin', '.. ขึ้นหนึ่งชั้นก่อน แล้วเข้า bin'], ['pwd']],
    p: '`absolute path` ขึ้นต้นด้วย `/` และนับจากราก ส่วน `relative path` ไม่ขึ้นต้นด้วย / และ**นับต่อจากโฟลเดอร์ที่เราอยู่ตอนนี้** ถ้าอยู่ที่ `/opt/testexec` แล้วพิมพ์ `config/station.yaml` เครื่องจะเปิด `/opt/testexec/config/station.yaml`',
    kv: [['..', 'ขึ้นไปหนึ่งชั้น'], ['~', 'home ของเรา ในตัวอย่างคือ `/home/tdev`'], ['datalog_dir', 'ไฟล์ตั้งค่าบอกว่าผลวัดเก็บที่ไหน ไม่ต้องเดา'], ['/tmp', 'ที่เก็บชั่วคราว รีบูตแล้วอาจหาย']],
    mis: ['อยู่ผิดโฟลเดอร์แล้วใช้ relative path ทำให้คำสั่งไปทำกับ**ไฟล์ผิดตัว** ควรดู prompt หรือพิมพ์ `pwd` ก่อนทุกครั้ง', 'เก็บไฟล์สำคัญไว้ใน `/tmp` แล้วรีบูต ไฟล์อาจหายไปแล้ว'],
    q: {q: 'อยู่ที่ /opt/testexec/config แล้วพิมพ์ cd ../bin ตามด้วย pwd จะได้อะไร', o: ['/opt/testexec/config/bin', '/opt/testexec/bin', '/bin'], a: 1, w: '.. พาขึ้นจาก config ไปที่ /opt/testexec ก่อน แล้วจึงเข้า bin จึงได้ /opt/testexec/bin'}},
  {t: 'อ่าน log ให้รู้เรื่อง',
    photos: [{f: 'pogo_pins.jpg', t: 'เข็มสีทองแบบนี้คือสิ่งที่แตะจุด TP17 ปลายเล็ก ๆ ยุบได้เพราะมีสปริง ถ้าปลายสกปรกหรือค้าง จะแตะไม่ติดแล้วขึ้น WARN'}, {f: 'test_pad.jpg', t: 'วงกลมสีแดงคือ test pad จุดที่ปลายเข็มต้องแตะลงพอดี'}],
    say: ["ไฟล์ agent.log คือบันทึกที่โปรแกรมทดสอบเขียนไว้ทุกครั้งที่ทดสอบบอร์ด บรรทัดละเหตุการณ์", "head แสดงสิบบรรทัดแรกซึ่งเป็นเรื่องเก่า ส่วน tail แสดงสิบบรรทัดสุดท้ายซึ่งเป็นเรื่องล่าสุด", "คำที่สองของแต่ละบรรทัดคือระดับ INFO คือเล่าเฉย ๆ WARN คือมีอะไรผิดปกติ และ ERROR คือพัง", "ดูที่ fixture ทางขวา บอร์ด SN2611120031 เริ่มทดสอบ แล้วเข็มแตะ TP17 ไม่ติด จึงขึ้น WARN และลองใหม่อีกครั้ง", "บอร์ดแผ่นนี้ยังผ่าน แต่ใช้เวลาสิบเก้าจุดสองวินาที ช้ากว่าปกติที่ราวสิบห้าวินาที เพราะเสียเวลาไปกับการลองใหม่", "พอกด Ctrl+C แล้วใช้ grep -c นับคำว่า TP17 no contact ทั้งไฟล์ ได้สามสิบเจ็ดครั้ง", "แปลว่าเข็ม TP17 แตะไม่ดีมาหลายบอร์ดแล้ว ถ้าปล่อยไว้ อีกไม่นานบอร์ดจะเริ่ม fail จริง", "สิ่งที่ต้องจำคือ บอร์ดที่ยังผ่านไม่ได้แปลว่าไม่มีปัญหา WARN ที่ขึ้นซ้ำ ๆ ต้องแจ้งช่างให้เช็กเข็ม"], cmds: [],
    p: '`head` แสดง 10 บรรทัดแรก ส่วน `tail` แสดง 10 บรรทัดสุดท้ายซึ่งเป็น**เรื่องล่าสุด** คำที่สองของแต่ละบรรทัดบอกระดับ `INFO` คือเล่าเฉย ๆ `WARN` คือผิดปกติ และ `ERROR` คือพัง ถ้า **WARN ขึ้นซ้ำ ๆ ก็เป็นสัญญาณเตือนก่อนจะ fail จริง**',
    kv: [['tail -f', 'ตามดูบรรทัดใหม่แบบสด กด Ctrl+C เพื่อหยุด'], ['grep -c "คำ"', 'นับว่ามีกี่บรรทัดที่มีคำนั้น'], ['ในเล่ม', 'เข็มแตะ TP17 ไม่ติด โปรแกรมลองใหม่ บอร์ดยังผ่านแต่ช้าลงราว 4 วินาที'], ['grep -c ได้ 37', 'ควรแจ้งช่างให้เช็กเข็ม TP17']],
    mis: ['เห็นว่าบอร์ดยัง PASS เลยไม่สนใจ WARN ทั้งที่ **WARN ซ้ำ ๆ คือสัญญาณเตือนก่อน fail จริง**', 'เปิด log ด้วย `cat` ทั้งไฟล์แล้วไล่อ่านจากบน ทำให้เสียเวลา เพราะเรื่องล่าสุดอยู่ท้ายไฟล์'],
    q: {q: 'บอร์ดยังผ่านทุกแผ่น แต่ grep -c "TP17 no contact" ได้ 37 ควรทำอะไร', o: ['ไม่ต้องทำอะไร เพราะยังผ่าน', 'แจ้งช่างให้เช็กเข็ม TP17', 'ลบ log ทิ้งเพื่อเริ่มใหม่'], a: 1, w: 'retry ที่ขึ้นซ้ำ ๆ แปลว่าเข็มแตะไม่ดีและกำลังจะทำให้บอร์ด fail จริง จึงควรแจ้งช่างก่อน'}},
  {t: 'pipe ทีละขั้น ข้อมูลเปลี่ยนยังไง',
    say: ["pipe คือเครื่องหมายขีดตั้ง ที่ส่งผลของคำสั่งทางซ้ายไปให้คำสั่งทางขวาทำต่อ เหมือนสายพานในโรงงาน", "งานนี้เราอยากรู้ว่าในล็อต LOT2611-07 บอร์ดไหน fail กี่ครั้ง", "ดูสายพานด้านหน้าภาพ ขั้นแรก grep FAIL เลือกบรรทัดที่ fail ได้หกบรรทัด", "ขั้นที่สอง cut ตัดเหลือแค่คอลัมน์แรกคือหมายเลขซีเรียล โดยใช้จุลภาคเป็นตัวแบ่ง", "ขั้นที่สาม sort เรียงให้ซีเรียลที่ซ้ำกันมาอยู่ติดกัน เพราะ uniq นับได้เฉพาะบรรทัดซ้ำที่อยู่ติดกัน", "ขั้นที่สี่ uniq -c รวมบรรทัดซ้ำแล้วนับ หกบรรทัดจึงเหลือสามบรรทัด คือบอร์ด 04 สามครั้ง บอร์ด 09 สองครั้ง และบอร์ด 11 หนึ่งครั้ง", "ขั้นสุดท้าย sort -rn เรียงจากมากไปน้อย บอร์ดที่ fail บ่อยที่สุดจึงขึ้นมาอยู่บนสุด", "สิ่งที่ต้องจำคือ grep นับบรรทัด ไม่ได้นับบอร์ด หกบรรทัดในล็อตนี้มาจากแค่สามบอร์ด"], cmds: [],
    p: '`|` ส่งผลของคำสั่งทางซ้ายให้คำสั่งทางขวาทำต่อเหมือนสายพาน ในล็อตตัวอย่าง `grep FAIL` ได้ 6 บรรทัด แต่**มาจากแค่ 3 บอร์ด** เพราะ grep นับบรรทัด ไม่ได้นับบอร์ด ต้อง `sort` ก่อน `uniq -c` เสมอ เพราะ uniq นับเฉพาะบรรทัดซ้ำที่อยู่ติดกัน',
    kv: [['cut -d, -f1', 'ตัดเอาคอลัมน์ที่ 1 (serial) โดยใช้จุลภาคเป็นตัวคั่น'], ['uniq -c', 'นับบรรทัดซ้ำที่อยู่ติดกัน'], ['sort -rn', 'เรียงตามตัวเลขจากมากไปน้อย'], ['| sort -u | wc -l', 'นับจำนวนบอร์ดที่ไม่ซ้ำ ได้ 3']],
    mis: ['รายงานว่า fail 6 บอร์ด ทั้งที่ 6 คือจำนวนบรรทัด ที่จริง**มีแค่ 3 บอร์ด**', 'ใช้ `> fail.txt` กับชื่อไฟล์เดิม ทำให้**ของเก่าถูกเขียนทับหมด** ถ้าต้องการต่อท้ายต้องใช้ `>>`'],
    q: {q: 'ถ้าตัด sort ออก เหลือ cut แล้วต่อ uniq -c ทันที จะเกิดอะไร', o: ['ผลเหมือนเดิม', 'นับผิด เพราะบรรทัดซ้ำไม่ได้อยู่ติดกัน', 'คำสั่ง error'], a: 1, w: 'uniq นับเฉพาะบรรทัดซ้ำที่อยู่ติดกัน ถ้าไม่ sort ก่อน serial เดียวกันที่อยู่ห่างกันจะถูกนับแยกเป็นหลายกลุ่ม'}},
  {t: 'สิทธิ์ไฟล์ ใช้จริง',
    say: ["ทุกไฟล์ใน Linux มีเจ้าของ มีกลุ่ม และมีสิทธิ์สามชุด คือของเจ้าของ ของกลุ่ม และของคนอื่น", "แต่ละชุดมีสามตัว r คืออ่านได้ w คือเขียนได้ และ x คือรันได้ ถ้าเป็นขีดแปลว่าไม่มีสิทธิ์นั้น", "ดูไฟล์เกณฑ์ MB-A12_rev3.csv ที่กระพริบบนดิสก์ ls -l บอกว่าสิทธิ์เป็น rw-rw-rw- ชุดสุดท้ายมี w แปลว่าใครก็เขียนทับได้", "ในเล่ม มีคนแก้เกณฑ์ R12_PULLUP จากสี่พันเก้าร้อยสามสิบห้าโอห์ม เป็นห้าพันสองร้อยโอห์ม เพราะไฟล์เปิดให้ทุกคนเขียน", "สิ่งแรกที่ต้องทำไม่ใช่แก้สิทธิ์ แต่คือแจ้ง QA ให้ตรวจผลทดสอบตั้งแต่วันที่ค่าเปลี่ยน", "พอได้รับอนุญาตแล้ว เราสั่ง sudo chmod 664 ตัวเลขแต่ละหลักคือผลบวกของ r เท่ากับสี่ w เท่ากับสอง และ x เท่ากับหนึ่ง", "หกคือ rw เหมือนเดิมสำหรับเจ้าของและกลุ่ม ส่วนสี่คือ r อย่างเดียว คนอื่นจึงอ่านได้แต่เขียนไม่ได้แล้ว", "สิ่งที่ต้องจำคือ ไฟล์เกณฑ์ที่ใครก็เขียนได้เป็นเรื่องที่ต้องแจ้ง ไม่ใช่เรื่องที่เราแก้เงียบ ๆ เอง"],
    cmds: [['cd /opt/testexec/limits', '', '', 1], ['ls -l MB-A12_rev3.csv', 'ชุดสุดท้ายมี w ใครก็เขียนทับได้', 'bad', 2], ['sudo chmod 664 MB-A12_rev3.csv', 'ได้รับอนุญาตแล้วจึงแก้สิทธิ์', '', 5], ['ls -l MB-A12_rev3.csv', 'rw-rw-r-- คนอื่นอ่านได้อย่างเดียว', '', 6]],
    p: '`ls -l` แสดงชนิดไฟล์ สิทธิ์ 3 ชุด (เจ้าของ กลุ่ม คนอื่น) เจ้าของ และกลุ่ม ในเล่มไฟล์เกณฑ์เปิดให้ทุกคนเขียนได้ จนมีคนแก้เกณฑ์ `R12_PULLUP` จาก 4935 Ω เป็น 5200 Ω สิ่งแรกที่ต้องทำคือ**แจ้ง QA ให้ตรวจผลตั้งแต่วันที่ค่าเปลี่ยน** แล้วจึงแก้สิทธิ์เมื่อได้รับอนุญาต',
    kv: [['ชนิด', '`-` ไฟล์ `d` โฟลเดอร์ `c` อุปกรณ์'], ['chmod 664', '`rw-rw-r--` คนอื่นอ่านได้อย่างเดียว'], ['chmod 750', '`rwxr-x---` เพราะ 7 = 4+2+1 และ 5 = 4+1'], ['Errno 13 กับ 2', '13 คือสิทธิ์ไม่พอ ส่วน 2 คือหาไฟล์ไม่เจอ']],
    mis: ['เจอไฟล์ที่ใครก็เขียนได้แล้วแก้สิทธิ์เงียบ ๆ ทั้งที่ควรแจ้งพี่และ QA ก่อน เพราะผลที่วัดตั้งแต่ค่าเปลี่ยนอาจผิดทั้งหมด', 'เห็น `Errno 13` แล้วคิดว่าไฟล์หาย ที่จริงไฟล์อยู่ แต่สิทธิ์ไม่พอ'],
    q: {q: 'chmod 750 ให้สิทธิ์แบบไหน', o: ['rwxr-x---', 'rwxrwx---', 'rw-r-----'], a: 0, w: '7 = 4+2+1 คือ rwx 5 = 4+1 คือ r-x และ 0 คือไม่มีสิทธิ์เลย'}}
];
function replay(k) {
  for (let s = 0; s < k; s++) {
    for (const [c] of STEPS[s].cmds) run(c);
    if (s === 1) { run(`tail -f ${LOGF}`); LOGN.forEach(l => { FS[LOGF].body.push(l); TX.push(['o', l]); }); ctrlC(); run(`grep -c "TP17 no contact" ${LOGF}`); }
    if (s === 2) { run('cd /data/datalog/2026-11-12'); run('grep FAIL LOT2611-07.csv | cut -d, -f1 | sort | uniq -c | sort -rn'); }
  }
}
async function logLine(api, line) {
  const lv = line.slice(9, 14).trim(), tp = api.q('#x28tp');
  api.pan(I.P(14, 1, 1)[0]);
  await api.tween(380, e => probe(api, 1.9 - .82 * e));
  tp.setAttribute('class', 'x28-tp ' + (lv === 'WARN' ? 'may' : ''));
  await api.tween(300, e => probe(api, 1.08 + .82 * e));
  const g = token(api, '#x28pk1', lv, lv === 'WARN' ? '' : 'file');
  await api.along(g, P3(FIXC), 1300, true); g.style.opacity = 0;
  const s = token(api, '#x28sheet', 'agent.log'); tilesOn(api, '/var/log/testexec');
  await api.along(s, arc(I.P(1.5, 1.6, 3.8), tilePt('/var/log/testexec'), 50), 700); s.style.opacity = 0;
  FS[LOGF].body.push(line); if (SH.follow) TX.push(['o', line]); termRender(); screen(api); cardLog(api);
  await api.sleep(400);
}
const DEF = [[], ['fix'], [], ['mes']];
const CUES = [
  [X('path = ที่อยู่ของไฟล์ เหมือนบ้านเลขที่', '', '.x28-t.on', '/home/tdev'), X('ขึ้นต้นด้วย / = absolute เริ่มจากราก', '', '.x28-t[data-p="/"]'), X('ไม่ขึ้นต้นด้วย / = relative นับจากที่ยืนอยู่', '', '.x28-t.on'),
   X('', '', '.x28-t[data-p="/opt/testexec/config"]'), X('datalog_dir: /data/datalog', '', '.x28-t.on', '/data/datalog'), X('', '', '.x28-t[data-p="/var/log/testexec"]'),
   X('', '', '.x28-t[data-p="/opt/testexec/bin"]'), X('รู้ก่อนว่าอยู่ไหน แล้วค่อยใช้ relative path', 'may', '#x28mon')],
  [X('agent.log: บรรทัดละเหตุการณ์', '', '.x28-t.on', '/var/log/testexec'), X('head = สิบบรรทัดแรก tail = สิบบรรทัดสุดท้าย', '', '#x28mon'), X('INFO เล่า WARN ผิดปกติ ERROR พัง', '', '#x28mon'),
   X('', '', '#x28probe, #x28tp', undefined, ['fix']), X('ผ่าน แต่ใช้ 19.2 วินาที ช้ากว่าปกติราว 15', 'may', '#x28tp'), X('', '', '#x28mon'),
   X('เข็ม TP17 แตะไม่ดีมาหลายบอร์ดแล้ว', 'bad', '#x28probe, #x28tp'), X('WARN ซ้ำ ๆ ต้องแจ้งช่างเช็กเข็ม', 'may', '#x28tp')],
  [X('pipe | ส่งผลไปให้คำสั่งถัดไป เหมือนสายพาน', '', '.x28-st'), X('LOT2611-07 บอร์ดไหน fail กี่ครั้ง', '', '.x28-t.on', '/data/datalog'), X('', '', '#x28s0'), X('', '', '#x28s1'),
   X('', '', '#x28s2'), X('', '', '#x28s3'), X('', '', '#x28s4'), X('grep นับบรรทัด ไม่ได้นับบอร์ด', 'may', '.x28-st')],
  [X('ทุกไฟล์มีเจ้าของ กลุ่ม และสิทธิ์สามชุด', '', '.x28-t.on', '/opt/testexec/limits'), X('r อ่าน w เขียน x รัน', '', '#x28mon'), X('', '', '.x28-t.on', '/opt/testexec/limits'),
   X('R12_PULLUP ถูกแก้จาก 4935 เป็น 5200 โอห์ม', 'bad', '.x28-t.on', '/opt/testexec/limits'), X('แจ้ง QA ก่อน ไม่ใช่แก้สิทธิ์ก่อน', 'may', '.x28-lan', undefined, ['mes']),
   X('', '', '#x28mon'), X('664: เจ้าของกับกลุ่ม rw คนอื่น r', '', '#x28mon'), X('ไฟล์เกณฑ์ที่ใครก็เขียนได้ ต้องแจ้ง ไม่แก้เงียบ ๆ', 'bad', '.x28-t.on')],
  [X('เทอร์มินัลด้านล่างพิมพ์ได้จริง', '', '#x28mon'), X('ภารกิจอยู่ทางขวา', '', '#x28mon'), X('ดูหมุดเหลืองกับแถบที่วิ่งตามสาย', '', '.x28-t.on', undefined, ['rack', 'mes', 'fix']), X('ติดตรงไหน กด ดูเฉลย', 'may', '#x28mon')]
];

TDX.add({
  id: 'b1-28',
  title: 'Linux ลงลึก: ไฟล์ log สิทธิ์ ดิสก์',
  sub: 'ถ้าเราหาไฟล์ถูกที่ อ่าน log รู้เรื่อง และสรุปข้อมูลได้ถูก เราจะ**ไม่รายงานผิด**และไม่ลบของที่ห้ามลบ',
  cap: 'สถานี ts-ict-03 จำลอง ชื่อเครื่อง ไฟล์ log และข้อมูลในล็อตเป็นตัวอย่าง',
  alt: 'สถานีทดสอบ: ดิสก์ที่มีต้นไม้โฟลเดอร์ จอ terminal fixture ICT และสายพาน pipe 5 ขั้น',
  view: [1040, 540],
  css: CORE_CSS + `
#scene .x28-pc,#scene .x28-rack,#scene .x28-mes{stroke:#15181b!important;stroke-width:1}
#scene .x28-pc.ft,#scene .x28-rack.ft,#scene .x28-mes.ft{fill:#4a4f57!important}#scene .x28-pc.fl,#scene .x28-rack.fl,#scene .x28-mes.fl{fill:#353a41!important}#scene .x28-pc.fr,#scene .x28-rack.fr,#scene .x28-mes.fr{fill:#2a2e34!important}
#scene .x28-unit:not(.on) .x28-uf{fill:#5d636c}
#scene text.nm,#scene text.x28-sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}

#scene .x28-flow{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:5 11;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x28-ring{fill:none;stroke:var(--y);stroke-width:2.2;pointer-events:none}

#scene .x28-st .ft,#scene .x28-st .fl,#scene .x28-st .fr{fill:var(--bsoft)}
#scene .x28-st.on .ft,#scene .x28-st.on .fl,#scene .x28-st.on .fr{fill:var(--y);stroke:var(--yink)}
#scene .x28-sl{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x28-cnt{font:600 12px var(--sans);fill:var(--ink2)}
#scene .x28-row rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.2}#scene .x28-row text{font:600 10px var(--mono);fill:var(--blue)}
#scene .x28-row{transition:opacity .25s}
.x28-trace{display:flex;flex-direction:column;gap:2px;padding:10px 16px 0;font-size:14px}
.x28-trace .st{color:var(--ink2)}
.x28-log{max-height:170px;overflow:auto;font-size:12.5px}
.x28-log .WARN{color:var(--yink);background:var(--ysoft)}.x28-log .ERROR{color:var(--r)}
.x28-bars{padding:10px 16px 0;display:grid;gap:6px;font-size:13px}
.x28-bars div{display:flex;align-items:center;gap:6px}.x28-bars span{width:44px;color:var(--ink2)}
.x28-bars i{font-style:normal;background:var(--gsoft);border:1px solid var(--g);color:var(--g);padding:1px 6px;white-space:nowrap;overflow:hidden}
.x28-bars i.w{background:var(--ysoft);border-color:var(--y);color:var(--yink)}
.x28-flow{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:10px 16px 0}
.x28-flow div{border:1px solid var(--line);padding:6px 8px;font-size:12.5px}
.x28-flow b{font:600 12.5px var(--mono);color:var(--blue)}.x28-flow small{display:block;color:var(--ink2)}
.x28-flow pre{margin:4px 0 0;font:500 11.5px var(--mono);white-space:pre;overflow:auto;max-height:120px}
.x28-bits{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;padding:12px 16px 0}
.x28-bits div{display:flex;align-items:center;gap:3px}.x28-bits small{display:block;width:100%;font-size:12px;color:var(--ink2)}
.x28-bits div{flex-wrap:wrap;width:auto}
.x28-bits button{width:36px;height:38px;border:1px solid var(--line);background:var(--pan);font:600 15px var(--mono);color:var(--ink2)}
.x28-bits button[aria-pressed=true]{background:var(--blue);color:var(--onb);border-color:var(--blue)}
.x28-bits em{font:700 18px var(--mono);font-style:normal;color:var(--blue);margin-left:4px}
.x28-bits input{height:38px;border:1px solid var(--line);background:var(--soft);font:600 16px var(--mono);padding:0 8px;color:var(--ink)}
.x28-df{display:flex;margin:12px 16px 0;height:24px;background:var(--line2);border:1px solid var(--line)}
.x28-df i{font:600 12px/24px var(--mono);font-style:normal;white-space:nowrap;overflow:hidden;padding-left:6px}
.x28-df .u{background:var(--rsoft);color:var(--r)}.x28-df .r{background:var(--ysoft);margin-left:auto}
b.hot{color:var(--r)}
`,
  steps: STEPS,
  draw(api) { return station(api, {tiles: TILES, diskName: 'ดิสก์ /data ของ ts-ict-03'}) + belt(); },
  init(api) { API = api; reset(); },
  before(api, k) {
    NOW = -1; setFocus(api, ''); LIVE = DEF[k].slice();
    API = api; api.chip(null); reset(); replay(k); TX.length && TX.push(['n', '# ข้างบนคือคำสั่งจากขั้นก่อนหน้า']);
    tilesOn(api, null); tilesOn(api, null, 'hit'); api.q('#x28tp').setAttribute('class', 'x28-tp');
    api.qa('.x28-pk,.x28-sheet,.x28-row').forEach(g => { g.style.opacity = 0; }); api.qa('.x28-cnt').forEach(t => { t.textContent = ''; });
    if (k === 2) pipeTable(api); else touchCard(api);
    sync(api);
  },
  step(api, k) { [cardPath, cardLog, cardPipe, cardPerm][k](api); },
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
      FS[LOGF].body = FS[LOGF].body.filter(l => !LOGN.includes(l)); VIEW = 'tail'; cardLog(api);
      await waitSay(api, 1); VIEW = 'head'; cardLog(api); await waitSay(api, 2); VIEW = 'tail'; cardLog(api);
      await say(api, `tail -f ${LOGF}`, 'tail -f แสดงท้ายไฟล์ แล้วรอบรรทัดใหม่');
      for (const [i, l] of LOGN.entries()) { await waitSay(api, [3, 3, 4][i]); await logLine(api, l); }
      await waitSay(api, 5); ctrlC(); chipMon(api, 'Ctrl+C หยุดตามดู'); screen(api); await api.sleep(900);
      await say(api, `grep -c "TP17 no contact" ${LOGF}`, '37 ครั้ง แจ้งช่างให้เช็กเข็ม TP17', 'may');
      VIEW = 'grep'; cardLog(api);
    } else if (k === 2) {
      await waitSay(api, 1); await say(api, 'cd /data/datalog/2026-11-12');
      await say(api, 'grep FAIL LOT2611-07.csv | cut -d, -f1 | sort | uniq -c | sort -rn');
      pipeTable(api); await pipeAnim(api);
      const [x, y] = I.P(16.4, BY, 3); api.chip(x - 200, y - 90, '6 บรรทัด แต่มาจาก 3 บอร์ด');
      await api.sleep(1800);
    } else {
      for (const [c, ch, cl, q] of STEPS[k].cmds) { if (q != null) await waitSay(api, q); await say(api, c, ch, cl); }
      if (k === 3) cardPerm(api);
    }
    api.chip(null); tilesOn(api, null);
  },
  lab: {
    name: 'ไล่ดิสก์เต็ม', run: 'ดูเฉลย',
    say: ["ในโหมดนี้ สถานีฟ้องว่าเขียน datalog ไม่ได้ และเราต้องไล่หาว่าทำไมดิสก์เต็ม", "ให้พิมพ์คำสั่งในเทอร์มินัลตามภารกิจทางขวาทีละข้อ แล้วดูแถบสีแดงที่ขอบดิสก์กับโฟลเดอร์ที่สว่างขึ้น", "การ์ดดิสก์ด้านล่างให้ลองเลื่อนค่า Used และส่วนที่กันไว้ให้ root แล้วดูว่า Use เปอร์เซ็นต์คิดอย่างไร", "ห้ามเติม -delete เอง เพราะการลบ datalog ต้องได้รับอนุมัติก่อน และให้หาต้นเหตุจริงในงาน cron ด้วย"],
    enter(api) {
      API = api; api.chip(null); reset(); MTN = 14; sync(api);
      api.cardA('เทอร์มินัลสถานี ts-ict-03', 'จำลอง พิมพ์ได้จริง', termHTML(250, ['df -h /data', 'du -sh /data/*', 'ls /data/datalog', 'find /data/datalog -name "*.csv" -mtime +14', 'ls /etc/cron.d', 'cat /etc/cron.d/datalog-cleanup']) + '<div class="defs"><button data-reset="1">เริ่มใหม่</button></div>');
      wireTerm(api, (v, e) => { if (e && e.target.closest('[data-reset]')) TDX.x28lab(api); });
      diskCard(api); api.side(labSide());
    },
    async go(api) { TDX.x28lab(api); for (const c of SOLVE) await say(api, c); api.side(labSide()); }
  }
});
TDX.x28lab = api => { reset(); sync(api); diskCard(api); termRender(); api.side(labSide()); };
}
