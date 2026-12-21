/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 29 Linux ลงลึก: process service ssh USB
   Facts: TestBench/handbook/summary/p29_linux3.py
   Real computation: load / cores, %CPU of 400, systemd loaded unit vs file on disk + ExecStart check,
   cron field parser, ttyUSB numbering by discovery order vs by-id, tar glob per lot. */
{
const CORE_CSS = `
#scene .x29-cab{fill:none;stroke-width:2.6;stroke-linejoin:round;opacity:.75}
#scene .x29-lan{stroke:var(--g)}#scene .x29-fix{stroke:var(--ink2);stroke-dasharray:2 4}
#scene .x29-usb{stroke:var(--fs);opacity:0;transition:opacity .3s}#scene .x29-usb.on{opacity:.85}#scene .x29-usb.hot{stroke:var(--y);opacity:1}
#scene .x29-lan.hot{stroke:var(--y);opacity:1}
#scene .x29-slab.ft{fill:var(--soft)}
#scene .x29-du{fill:var(--r);opacity:.85}
#scene .x29-con{fill:none;stroke:var(--fs);stroke-width:1.2;opacity:.55}
#scene .x29-t .ft{fill:var(--bsoft)}#scene .x29-root .ft{fill:var(--y)}
#scene .x29-t.on .ft,#scene .x29-t.on .fl,#scene .x29-t.on .fr{fill:var(--y);stroke:var(--yink)}
#scene .x29-t.hit .ft{fill:var(--r)}#scene .x29-t.ok .ft{fill:var(--g)}
#scene .nm{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x29-tl{font:600 11px var(--mono);fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
#scene .x29-sb{font:500 12.5px var(--sans);fill:var(--ink2);paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
#scene .x29-pin path{fill:var(--y);stroke:#8a6200;stroke-width:1.2}#scene .x29-pin circle{fill:#3a2900}
#scene .x29-pin.away path{fill:var(--line)}
#scene .x29-scr{fill:#1f2630!important;stroke:var(--fs)}
#scene .x29-mt text{font:500 9px var(--mono);fill:#d8dde2}
#scene .x29-mt .x29-mp{fill:#9fe3b5}#scene .x29-mt .x29-me{fill:#ff9b9b}#scene .x29-mt .x29-mn{fill:#ffd27a}
#scene .x29-key{fill:var(--line);stroke:var(--fs);stroke-width:.6}
#scene .x29-led{fill:var(--g)!important}
#scene .x29-unit .x29-uf{fill:var(--fl)}#scene .x29-unit.on .x29-uf{fill:var(--y);stroke:var(--yink);stroke-width:2}
#scene .x29-pcb{fill:#2f8a57;stroke:#165c35;stroke-width:1}
#scene .x29-ic{fill:#1d2433!important;stroke:#0d1018}
#scene .x29-plate.ft{fill:var(--bsoft);opacity:.9}
#scene .x29-tp{fill:#d9d9d9;stroke:#6b6b6b;stroke-width:1}#scene .x29-tp.bad{fill:var(--r)}#scene .x29-tp.may{fill:var(--y)}
#scene .x29-tpl{font:600 11px var(--mono);fill:#fff;paint-order:stroke;stroke:#0f2a1a;stroke-width:3px;stroke-linejoin:round}
#scene .x29-probe{stroke:#c98a00;stroke-width:3;stroke-linecap:round}
#scene .x29-lcd{fill:#c9d8b0!important}
#scene .x29-lcdt{font:600 10px var(--mono);fill:#1d2433}
#scene .x29-tag rect{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x29-tag text{font:600 11.5px var(--mono);fill:var(--blue)}
#scene .x29-tag{opacity:0;transition:opacity .3s}#scene .x29-tag.on{opacity:1}
#scene .x29-tag.bad rect{stroke:var(--r);fill:var(--rsoft)}#scene .x29-tag.bad text{fill:var(--r)}
#scene .x29-sheet path{fill:var(--pan);stroke:var(--blue);stroke-width:1.4}#scene .x29-sheet .fold{fill:none}
#scene .x29-sheet text{font:600 11px var(--mono);fill:var(--blue)}
#scene .x29-sheet.bad path{stroke:var(--r);fill:var(--rsoft)}#scene .x29-sheet.bad text{fill:var(--r)}
#scene .x29-pk rect{fill:var(--y);stroke:#8a6200}#scene .x29-pk text{font:600 11.5px var(--mono);fill:#3a2900}
#scene .x29-pk.bad rect{fill:var(--r);stroke:#7a1d1d}#scene .x29-pk.bad text{fill:#fff}
#scene .x29-pk.file rect{fill:var(--bsoft);stroke:var(--blue)}#scene .x29-pk.file text{fill:var(--blue)}
#scene .x29-pk.ok rect{fill:var(--g);stroke:#11603a}#scene .x29-pk.ok text{fill:#fff}
#scene .x29-pk,#scene .x29-sheet{transition:opacity .25s}
#scene .x29-core{fill:var(--bsoft)!important}#scene .x29-cfill{fill:var(--g);stroke:none}#scene .x29-cfill.bad{fill:var(--r)}
.x29-term{background:#1f2630;margin:12px 16px 0;display:flex;flex-direction:column;font:500 13px/1.45 var(--mono);color:#d8dde2}
.x29-out{flex:1;overflow:auto;padding:8px 10px 2px;white-space:pre-wrap;word-break:break-all}
.x29-ps{color:#9fe3b5}.x29-cm{color:#fff}.x29-e{color:#ff9b9b}.x29-n{color:#ffd27a;font-family:var(--sans)}
.x29-in{display:flex;align-items:center;gap:8px;padding:4px 10px 8px;border-top:1px solid #39424e}
.x29-in span{color:#9fe3b5;white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
.x29-in input{flex:1;background:none;border:0;outline:0;color:#fff;font:500 16px var(--mono);min-height:34px}
.x29-quick{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 14px}
.x29-quick button{border:1px solid var(--line);background:var(--soft);padding:6px 10px;min-height:38px;font:500 13px var(--mono);color:var(--blue);text-align:left}
.x29-quick .x29-cc{color:var(--ink2)}.x29-quick .x29-cc.on{background:var(--y);color:#3a2900;border-color:var(--y)}
.x29-note{margin:10px 16px 14px;font-size:13.5px;color:var(--ink2)}
.x29-mis{list-style:none;margin:0;padding:0}
.x29-mis li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line);font-size:14.5px}
.x29-mis li i{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;font:600 12px var(--mono);font-style:normal;background:var(--bsoft);color:var(--blue)}
.x29-mis li.ok i{background:var(--g);color:#fff}
.x29-mis small{display:block;color:var(--ink2);font-size:13px}
.x29-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px 0;font-size:14px}
.x29-row input,.x29-row select{height:40px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 15px var(--mono);color:var(--ink)}
.x29-chk{display:flex;align-items:center;gap:6px;font:500 14px var(--mono)}
.x29-code{margin:10px 16px 0;padding:8px 10px;background:var(--soft);border:1px solid var(--line2);font:500 13.5px var(--mono);white-space:pre-wrap;word-break:break-all}
.x29-code mark{background:var(--ysoft);color:var(--yink);padding:0 2px}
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
const txLine = t => t[0] === 'p' ? `<div><span class="x29-ps">${E(t[1])}</span> <span class="x29-cm">${E(t[2])}</span></div>` : `<div class="x29-${t[0]}">${E(t[1]) || '&nbsp;'}</div>`;
function termHTML(h = 210, quick = []) {
  return `<div class="x29-term" style="height:${h}px"><div class="x29-out" id="x29out">${TX.map(txLine).join('')}</div>
  <label class="x29-in"><span id="x29ps">${E(prompt())}</span><input id="x29cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="พิมพ์คำสั่ง"></label></div>
  ${quick.length ? `<div class="x29-quick">${quick.map(q => `<button data-cmd="${E(q)}">${E(q)}</button>`).join('')}<button data-cc="1" class="x29-cc">Ctrl+C</button></div>` : ''}`;
}
function termRender() {
  const o = document.getElementById('x29out'); if (!o) return;
  o.innerHTML = TX.map(txLine).join(''); o.scrollTop = o.scrollHeight;
  const p = document.getElementById('x29ps'); if (p) p.textContent = prompt();
  document.querySelectorAll('.x29-cc').forEach(b => b.classList.toggle('on', !!SH.follow));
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
    if (e.target.id !== 'x29cmd') return;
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
    const v = b.dataset.cmd, inp = document.getElementById('x29cmd'); SH.hist.push(v);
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
  s += `<polyline class="x29-cab x29-lan" id="x29lan" points="${pts(LAN)}"/><polyline class="x29-cab x29-lan" points="${pts(LAN_MES)}"/>`;
  s += `<polyline class="x29-cab x29-fix" id="x29fixc" points="${pts(FIXC)}"/>`;
  if (o.usb) s += `<polyline class="x29-cab x29-usb" id="x29u0" points="${pts(USB0)}"/><polyline class="x29-cab x29-usb" id="x29u1" points="${pts(USB1)}"/>`;
  // disk slab with folder tree
  s += box(-4.7, 4.5, 0, 8.0, 12.0, .55, 'x29-slab');
  s += `<polygon id="x29du" class="x29-du" points="${pts([[2.6, 4.7, .1], [2.6, 4.7, .1], [2.6, 4.7, .45], [2.6, 4.7, .45]])}"/>`;
  s += text(-.7, 16.5, 0, o.diskName || 'ดิสก์ของสถานี', 'x29-sb', 22);
  for (const [p, , d, r] of o.tiles) TILE[p] = [-3.7 + d * 2.0, 5.3 + r * 1.3];
  for (const [p] of o.tiles) if (p !== '/') {
    const [x, y] = TILE[p], [px, py] = TILE[tileOf(up(p))];
    s += `<polyline class="x29-con" points="${pts([[px, py, .56], [px, y, .56], [x - .7, y, .56]])}"/>`;
  }
  let tl = ''; // folder names go on top of every tile so the next tile does not hide them
  for (const [p, lab] of o.tiles) {
    const [x, y] = TILE[p];
    s += `<g class="x29-t ${p === '/' ? 'x29-root' : ''}" data-p="${E(p)}">${box(x - .72, y - .4, .55, 1.44, .8, .26, 'x29-tf')}</g>`;
    tl += text(x, y, .85, lab, 'x29-tl', -3);
  }
  s += tl;
  s += `<g id="x29pin" class="x29-pin"><path d="M0 0 L-7 -14 A8 8 0 1 1 7 -14 Z"/><circle cy="-17" r="3.2"/></g>`;
  // PC tower
  s += box(.6, 0, 0, 1.8, 3.2, 3.8, 'x29-pc');
  s += fy(3.2, .85, 2.15, 3.0, 3.25, 'dk') + fy(3.2, .85, 2.15, 2.6, 2.8, 'dk') + fy(3.2, 1.85, 2.1, .4, .6, 'x29-led');
  s += fx(2.4, 2.3, 2.7, .8, 1.0, 'dk') + fx(2.4, 2.75, 3.1, .8, 1.0, 'dk') + fx(2.4, .4, .9, 2.55, 2.95, 'dk');
  if (o.cores) for (let k = 0; k < 4; k++) s += fx(2.4, .35 + k * .6, .8 + k * .6, 1.5, 2.3, 'x29-core') + `<polygon class="x29-cfill" id="x29c${k}" points=""/>`;
  s += text(.9, 1.6, 3.8, 'ts-ict-03', 'nm', -12);
  // monitor + keyboard
  s += box(5.4, 1.0, 0, 2, 1, .12) + box(6.1, 1.25, .12, .6, .4, 1.2);
  s += box(2.9, .6, 1.3, 7.6, .3, 4.7, 'x29-mon') + fy(.9, 3.1, 10.3, 1.5, 5.8, 'x29-scr');
  const [mx, my] = P(...MON);
  s += `<g id="x29mon" class="x29-mt" transform="translate(${f(mx)},${f(my)}) skewY(30)"></g>`;
  s += box(3.6, 2.4, 0, 5.4, 1.5, .2, 'x29-kb');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s += top(.21, 3.8 + k * .51, 4.15 + k * .51, 2.55 + r * .42, 2.85 + r * .42, 'x29-key');
  // rack + MES
  s += box(8.6, -6.6, 0, 2.4, 2.6, 5.6, 'x29-rack');
  for (let k = 0; k < 4; k++) s += `<g class="x29-unit" id="x29unit${k}">${fy(-4, 8.8, 10.8, .4 + k * 1.3, 1.4 + k * 1.3, 'x29-uf')}${fy(-4, 10.3, 10.55, .8 + k * 1.3, 1.0 + k * 1.3, 'x29-led')}</g>`;
  s += text(9.8, -5.3, 5.6, 'rack-ts-01', 'nm', -12) + text(9.8, -5.3, 5.6, 'เครื่องในแร็ก', 'x29-sb', 4);
  s += box(12.2, -6.4, 0, 1.8, 2.2, 2.6, 'x29-mes') + fy(-4.2, 12.4, 13.8, 1.6, 2.2, 'dk');
  s += text(13.1, -5.3, 2.6, 'MES', 'nm', -12) + text(13.1, -5.3, 2.6, 'ระบบเก็บผล', 'x29-sb', 4);
  // ICT fixture + board
  s += box(12.6, -.2, 0, 3.4, 2.6, 1.0) + top(1.01, 12.9, 15.7, .1, 2.1, 'x29-pcb') + box(13.5, .5, 1.01, .9, .8, .16, 'x29-ic');
  for (const [a, b] of [[12.8, 0], [15.6, 0], [12.8, 2.0], [15.6, 2.0]]) s += box(a, b, 1.0, .2, .2, 1.5);
  s += `<line class="x29-probe" id="x29probe" x1="0" y1="0" x2="0" y2="0"/>`;
  s += box(12.7, -.1, 2.5, 3.2, 2.4, .22, 'x29-plate');
  const [tx, ty] = P(14.9, 1.5, 1.02);
  s += `<ellipse id="x29tp" class="x29-tp" cx="${f(tx)}" cy="${f(ty)}" rx="5" ry="3"/>` + text(14.9, 1.5, 1.02, 'TP17', 'x29-tpl', 15);
  s += text(16.6, .2, 0, 'fixture ICT', 'nm', 20) + text(16.6, .2, 0, 'บอร์ดที่ทดสอบ (DUT)', 'x29-sb', 36);
  if (o.usb) {
    s += box(9.6, 2.6, 0, 2.2, 1.4, 1.1, 'x29-dmm') + fy(4.0, 9.8, 11.1, .5, .95, 'x29-lcd') + fy(4.0, 11.25, 11.6, .45, .75, 'dk');
    const [dx, dy] = P(9.9, 4.0, .6); s += `<g transform="translate(${f(dx)},${f(dy)}) skewY(30)"><text id="x29dmmv" class="x29-lcdt" x="0" y="0"></text></g>`;
    s += text(10.7, 4.0, 0, 'DMM', 'nm', 20);
    s += box(12.3, 4.9, 0, .9, .95, .45, 'x29-scan') + box(12.4, 5.0, .45, .5, .6, .6, 'x29-scan') + text(12.75, 5.85, 0, 'สแกนเนอร์', 'x29-sb', 20);
    for (const k of [0, 1]) s += `<g class="x29-tag" id="x29tag${k}"><rect x="-48" y="-11" width="96" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  }
  s += `<g id="x29sheet" class="x29-sheet" style="opacity:0"><path d="M-9 -12 h12 l6 6 v18 h-18 z"/><path class="fold" d="M3 -12 v6 h6"/><text x="12" y="4"></text></g>`;
  for (let k = 0; k < 4; k++) s += `<g id="x29pk${k}" class="x29-pk" style="opacity:0"><rect x="-30" y="-11" width="60" height="20" rx="3"/><text y="4" text-anchor="middle"></text></g>`;
  return s;
}
function screen(api) {
  const g = api.q('#x29mon'); if (!g) return;
  const flat = TX.map(t => t[0] === 'p' ? [t[1] + ' ' + t[2], 'p'] : [t[1], t[0]]);
  if (TYPING != null && TYPING !== '') flat.push([prompt() + ' ' + TYPING + '▌', 'p']); else flat.push([prompt() + ' ▌', 'p']);
  const L = flat.slice(-6), cut = s => s.length > 28 ? s.slice(0, 27) + '…' : s;
  g.innerHTML = L.map(([s, c], i) => `<text y="${i * 12}" class="x29-m${c}">${E(cut(s))}</text>`).join('');
}
const pinXY = p => { const [x, y] = TILE[tileOf(p)]; return I.P(x + .6, y + .1, .82); };
function tilesOn(api, p, cls = 'on') { api.qa('.x29-t').forEach(t => t.classList.toggle(cls, p != null && (Array.isArray(p) ? p : [p]).map(tileOf).includes(t.dataset.p))); }
function token(api, id, label, cls = '') { const g = api.q(id); g.querySelector('text').textContent = label; g.setAttribute('class', (id === '#x29sheet' ? 'x29-sheet ' : 'x29-pk ') + cls); g.style.opacity = 1; return g; }
const arc = (a, b, h = 60) => { const n = 14, out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * h]); } return out; };
const monPt = () => I.P(6.7, .9, 3.6);
const ANIM = {
  async cd(api, e) { const pin = api.q('#x29pin'); tilesOn(api, e.to); api.pan(pinXY(e.to)[0]); await api.along(pin, arc(pinXY(e.from), pinXY(e.to), 40), 650); },
  async read(api, e) { if (!TILE['/'] || SH.stack.length) return; tilesOn(api, e.p); const g = token(api, '#x29sheet', base(e.p)); await api.along(g, arc(tilePt(e.p), monPt(), 70), 900); g.style.opacity = 0; },
  async write(api, e) { tilesOn(api, e.p); const g = token(api, '#x29sheet', base(e.p), e.over ? 'bad' : ''); await api.along(g, arc(monPt(), tilePt(e.p), 70), 900); g.style.opacity = 0; },
  async list(api, e) { if (SH.stack.length) return; tilesOn(api, e.p); await api.sleep(350); },
  async find(api, e) { tilesOn(api, e.hit.length ? e.hit : null, 'hit'); await api.sleep(700); },
  async ssh(api, e) { await lanTrip(api, 'ssh', false); },
  async exit(api, e) { await lanTrip(api, 'exit', true); },
  async scp(api, e) { await lanTrip(api, base(e.p).slice(0, 12), e.dir === 'in', 'file'); if (e.dir === 'in') { tilesOn(api, e.p); } },
  async sshbad(api) { await lanTrip(api, 'ssh', false, 'bad', true); }
};
async function lanTrip(api, label, back, cls = '', bounce) {
  const pts = P3(LAN), g = token(api, '#x29pk0', label, cls);
  api.pan(pts[3][0]);
  await api.along(g, back ? pts.slice().reverse() : pts, 1300, true);
  if (bounce) await api.along(g, pts.slice().reverse(), 900, true);
  g.style.opacity = 0;
}
async function animate(api, ev) { for (const e of ev) { const f = ANIM[e.k]; if (f) await f(api, e); } }
function syncCore(api) {
  const local = !SH.stack.length;
  api.at('#x29pin', pinXY(local ? SH.cwd : (SH.stack[0] || SH).cwd));
  api.q('#x29pin').classList.toggle('away', !local);
  api.q('#x29unit2').classList.toggle('on', SH.host === 'rack-ts-01');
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
  if (!api.q('.x29-flow')) api.qa('.x29-cab').forEach((c, i) => { const n = c.cloneNode(); n.removeAttribute('id'); n.setAttribute('class', 'x29-flow'); n.dataset.of = c.id === 'x29lan' ? 'rack' : c.id === 'x29fixc' ? 'fix' : c.id === 'x29u0' ? 'usb' : c.classList.contains('x29-lan') ? 'mes' : 'c' + i; c.after(n); });
  const pin = api.q('#x29pin'); if (pin && !pin.querySelector('.x29-ring')) pin.insertAdjacentHTML('afterbegin', '<circle class="x29-ring" cy="-17" r="8"/>');
}
function fxFrame(api, ph) {
  api.qa('.x29-flow').forEach(fl => { const cab = fl.previousElementSibling, on = LIVE.includes(fl.dataset.of) && (!cab || +getComputedStyle(cab).opacity > .1); fl.style.opacity = on ? 1 : 0; if (on) fl.style.strokeDashoffset = (-ph * 64).toFixed(1); });
  const r = api.q('.x29-ring'), q = ph % 1; if (r) { r.setAttribute('r', (8 + 12 * q).toFixed(1)); r.style.opacity = (1 - q).toFixed(2); }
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
  setFocus(api, ''); fxFrame(api, 0); api.qa('.x29-flow').forEach(fl => { fl.style.opacity = 0; });
}
function labPulse(api) {
  ensureFx(api);
  api.tween(3200, e => fxFrame(api, e * 3)).then(() => setFocus(api, ''), () => {});
}

/* ---------- b1-29 data (ตัวอย่างจากหน้า 29 ของเล่ม 1) ---------- */
const TILES = [['/', '/', 0, 3.5], ['/etc', 'etc', 1, 0], ['/etc/systemd/system', 'systemd', 2, 0], ['/etc/cron.d', 'cron.d', 2, 1], ['/usr', 'usr', 1, 2], ['/usr/bin', 'bin', 2, 2],
  ['/opt', 'opt', 1, 3], ['/opt/testexec', 'testexec', 2, 3], ['/opt/testexec/bin', 'bin', 3, 3], ['/var', 'var', 1, 4], ['/var/log', 'log', 2, 4],
  ['/dev', 'dev', 1, 5], ['/dev/serial/by-id', 'by-id', 2, 5], ['/data', 'data', 1, 6], ['/data/datalog', 'datalog', 2, 6], ['/home', 'home', 1, 7], ['/home/tdev', 'tdev', 2, 7]];
GID = {tdev: 1000, eng2: 1003};
const UNIT = '/etc/systemd/system/test-agent.service', BAD = '/usr/bin/pyhton3 /opt/testexec/bin/agent.py', GOOD = '/usr/bin/python3 /opt/testexec/bin/agent.py';
const DEV = {dmm: {id: 'usb-FTDI_DMM_A1B2C3-if00-port0', n: 'DMM', usb: 'ID 0403:6001 Future Technology Devices International, Ltd FT232 Serial (UART) IC'}, scan: {id: 'usb-Prolific_Scanner_X9-if00-port0', n: 'สแกนเนอร์', usb: 'ID 067b:2303 Prolific Technology, Inc. PL2303 Serial Port'}};
let API, BMODE, NB = 0, PSL, SVC, CLK, USB, DMESG, UPT, DEVNO, LD = 7.02, NP = 4, TOPC = 386, CRON = '30 2 * * *', PAT = '*/LOT2611-07*.csv', CONF = 'tty', SEEN = [], EVN = 0;
const ue = s => s.split(' ')[0];
SYS = {
  uptime: () => [' 09:12:44 up 12 days,  3:02,  2 users,  load average: 7.02, 6.85, 6.40'],
  nproc: () => ['4'],
  ps(a, s, c) { c.ev.push({k: 'cpu'}); const rows = a.join(' ').includes('--sort=-%cpu') ? PSL.slice().sort((x, y) => y[2] - x[2]) : PSL; return ['USER   PID   %CPU  COMMAND        # ตัดคอลัมน์อื่นออก', ...rows.map(r => `${r[0].padEnd(6)} ${String(r[1]).padEnd(5)} ${String(r[2]).padStart(4)}  ${r[3]}`)]; },
  kill(a, s, c) {
    const pid = +a.filter(x => /^\d+$/.test(x))[0], p = PSL.find(r => r[1] === pid);
    if (!p) { c.out.push(['e', `bash: kill: (${a[a.length - 1]}) - No such process`]); return; }
    if (c.user !== 'root' && p[0] !== c.user) { c.out.push(['e', `bash: kill: (${pid}) - Operation not permitted`]); return; }
    c.out.push(['n', `# ก่อนปิดต้องบอกเจ้าของคือ ${p[0]} ก่อน ${a.includes('-9') ? 'และ -9 ปิดทันที ไฟล์ที่เขียนค้างอาจเสีย' : ''}`]); PSL = PSL.filter(r => r !== p); c.ev.push({k: 'cpu'});
  },
  systemctl(a, s, c) {
    const [op, name] = a, unit = FS[UNIT], onDisk = (unit.body.find(l => l.startsWith('ExecStart=')) || '').slice(10);
    if (op === 'daemon-reload') { if (c.user !== 'root') { c.out.push(['e', 'Failed to reload daemon: Interactive authentication required.']); return; } SVC.loaded = onDisk; c.ev.push({k: 'reload'}); return; }
    if (name !== 'test-agent' && name !== 'test-agent.service') { c.out.push(['e', 'systemctl: ' + SIMNOTE + ' (systemctl status test-agent)']); return; }
    const warn = SVC.loaded !== onDisk ? ["Warning: The unit file, source configuration file or drop-ins of test-agent.service changed on disk. Run 'systemctl daemon-reload' to reload units."] : [];
    if (op === 'restart' || op === 'start') {
      if (c.user !== 'root') { c.out.push(['e', `Failed to ${op} test-agent.service: Interactive authentication required.`]); return; }
      warn.forEach(w => c.out.push(['e', w]));
      const bin = ue(SVC.loaded), ok = !!FS[bin]; SVC.pid += 7; SVC.state = ok ? 'active' : 'failed';
      SVC.journal.push(ok ? 'Started test-agent.service - Test agent.' : `test-agent.service: Failed at step EXEC spawning ${bin}: No such file or directory`);
      c.ev.push({k: 'svc', ok, bin}); return;
    }
    if (op === 'status') {
      c.ev.push({k: 'svcst'});
      return [...warn, ...(SVC.state === 'active' ? ['● test-agent.service - Test agent', '     Active: active (running)', `   Main PID: ${SVC.pid} (python3)`]
        : ['× test-agent.service - Test agent', '     Active: failed (Result: exit-code)', `    Process: ${SVC.pid} ExecStart=${SVC.loaded} (code=exited, status=203/EXEC)`])];
    }
    c.out.push(['e', 'systemctl: ' + SIMNOTE]);
  },
  journalctl(a) { const i = a.indexOf('-n'), n = i >= 0 ? +a[i + 1] : 10; return SVC.journal.slice(-n); },
  timedatectl(a, s, c) {
    if (a[0] === 'set-ntp') { if (c.user !== 'root') { c.out.push(['e', 'Failed to set ntp: Interactive authentication required.']); return; } CLK.ntp = CLK.sync = a[1] === 'true'; if (CLK.sync) CLK.day = '2026-11-12'; c.ev.push({k: 'clock'}); return; }
    c.ev.push({k: 'clock'});
    return [`               Local time: Thu ${CLK.day} 08:10:31 +07`, `System clock synchronized: ${CLK.sync ? 'yes' : 'no'}`, `              NTP service: ${CLK.ntp ? 'active' : 'inactive'}`];
  },
  date: () => [`Thu Nov ${CLK.day.slice(-2).replace(/^0/, ' ')} 08:10:31 +07 2026`],
  crontab: () => ['no crontab for tdev'],
  lsusb: () => Object.entries(USB).filter(([, d]) => d.on).map(([k, d], i) => `Bus 001 Device ${String(d.no).padStart(3, '0')}: ${DEV[k].usb}`),
  dmesg: (a, s, c) => { c.ev.push({k: 'usbdev'}); return DMESG.slice(); }
};
function reset() {
  HOSTS = {
    'ts-ict-03': mkfs([
      [UNIT, {body: ['[Unit]', 'Description=Test agent', '[Service]', 'ExecStart=' + BAD]}], ['/etc/cron.d/datalog-cleanup', {body: ['30 2 * * * tdev /opt/testexec/bin/cleanup.sh']}],
      ['/usr/bin/python3', {m: 'rwxr-xr-x'}], ['/opt/testexec/bin/agent.py'], ['/opt/testexec/bin/cleanup.sh', {m: 'rwxr-xr-x'}], ['/var/log/'],
      ['/data/datalog/2026-11-10/LOT2611-05.csv', {o: 'tdev', g: 'tdev'}], ['/data/datalog/2026-11-11/LOT2611-07.csv', {o: 'tdev', g: 'tdev'}], ['/data/datalog/2026-11-12/LOT2611-07.csv', {o: 'tdev', g: 'tdev'}], ['/data/datalog/2026-11-12/LOT2611-08.csv', {o: 'tdev', g: 'tdev'}],
      ['/home/tdev/', {o: 'tdev', g: 'tdev'}]
    ]),
    'rack-ts-01': mkfs([['/home/tdev/', {o: 'tdev', g: 'tdev'}], ['/var/log/burnin/SN2611120077.log', {body: ['13:58:02 INFO  SN2611120077 burn-in start', '14:02:11 FAIL fan_check FAN3 0 RPM']}]])
  };
  GROUPS = {tdev: ['tdev'], eng2: ['eng2']};
  FS = HOSTS['ts-ict-03'];
  SH = {user: 'tdev', host: 'ts-ict-03', cwd: '/home/tdev', home: '/home/tdev', stack: [], known: ['rack-ts-01'], hist: [], follow: null, ask: null};
  TX = []; TYPING = '';
  PSL = [['eng2', 4321, 386, 'python3 analyze.py'], ['tdev', 1187, 12, 'testexec-agent'], ['root', 642, 1, 'systemd-journald']];
  SVC = {loaded: BAD, state: 'failed', pid: 812, journal: ['test-agent.service: Failed at step EXEC spawning /usr/bin/pyhton3: No such file or directory']};
  CLK = {day: '2026-11-05', sync: false, ntp: false};
  USB = {dmm: {on: true, tty: 0, no: 10}, scan: {on: false, tty: null, no: 0}}; DEVNO = 10; UPT = 9311; SEEN = []; EVN = 0;
  DMESG = ['[ 8120.441022] usb 1-3: USB disconnect, device number 7', '[ 9311.025310] usb 1-3: USB disconnect, device number 9'];
  devFiles();
}
function devFiles() { // /dev/ttyUSBn and by-id links follow the plug state
  const H = HOSTS['ts-ict-03'];
  Object.keys(H).filter(k => /^\/dev\/(ttyUSB|serial\/by-id\/)/.test(k)).forEach(k => delete H[k]);
  H['/dev/serial/by-id'] = H['/dev/serial/by-id'] || {t: 'd', m: 'rwxr-xr-x', o: 'root', g: 'root'}; H['/dev/serial'] = H['/dev/serial'] || {t: 'd', m: 'rwxr-xr-x', o: 'root', g: 'root'};
  for (const [k, d] of Object.entries(USB)) if (d.on) { H['/dev/ttyUSB' + d.tty] = {t: 'c', m: 'rw-rw----', o: 'root', g: 'dialout', sz: '188, ' + d.tty}; H['/dev/serial/by-id/' + DEV[k].id] = {t: 'l', to: '../../ttyUSB' + d.tty}; }
}
function plug(k) { // the kernel gives the lowest free ttyUSB number, in the order it finds devices
  const d = USB[k]; if (d.on) return;
  const used = Object.values(USB).filter(x => x.on).map(x => x.tty); let n = 0; while (used.includes(n)) n++;
  d.on = true; d.tty = n; d.no = ++DEVNO; UPT += 40 + Math.floor(Math.random() * 900); devFiles(); return n;
}
function unplug(k) { const d = USB[k]; if (!d.on) return; UPT += 30 + Math.floor(Math.random() * 600); DMESG.push(`[ ${(UPT + .123456).toFixed(6).padStart(11)}] usb 1-3: USB disconnect, device number ${d.no}`); d.on = false; d.tty = null; devFiles(); }

/* ---------- scene extras ---------- */
function extras() {
  const {box, text} = I; let s = '';
  for (let k = 0; k < 4; k++) s += `<g class="x29-q" id="x29q${k}" style="opacity:0">${box(-.9 - k * .7, 2.4, 0, .5, .5, .5)}</g>`;
  s += `<text class="x29-ql" id="x29ql" text-anchor="middle"></text>`;
  s += `<g class="x29-x" id="x29x" style="opacity:0"><circle r="11"/><path d="M-5 -5 L5 5 M5 -5 L-5 5"/></g>`;
  return s;
}
function cores(api, f) { // f = fraction busy for 4 cores
  for (let k = 0; k < 4; k++) { const y0 = .35 + k * .6, z1 = 1.5 + .8 * Math.max(0, Math.min(1, f[k])); const el = api.q('#x29c' + k); el.setAttribute('points', I.pts([[2.41, y0, 1.5], [2.41, y0 + .45, 1.5], [2.41, y0 + .45, z1], [2.41, y0, z1]])); el.classList.toggle('bad', f[k] > .95); }
}
const busy = () => { let t = PSL.reduce((a, r) => a + r[2], 0) / 100; return [0, 1, 2, 3].map(() => { const v = Math.min(1, t); t -= v; return v; }); };
function queue(api, n) { for (let k = 0; k < 4; k++) api.q('#x29q' + k).style.opacity = k < n ? 1 : 0; const [x, y] = I.P(-2, 2.9, 0); const t = api.q('#x29ql'); t.setAttribute('x', x); t.setAttribute('y', y + 20); t.textContent = n ? `รอคิว ${n} งาน` : ''; }
function sync(api) {
  syncCore(api);
  const [x1, y1] = I.P(14.9, 1.5, 2.5), [x2, y2] = I.P(14.9, 1.5, 1.9), l = api.q('#x29probe'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
  cores(api, BMODE === 'ps' || api.step === 0 && api.mode === 'step' ? busy() : [0, 0, 0, 0]);
  api.q('#x29u0').classList.toggle('on', USB.dmm.on); api.q('#x29u1').classList.toggle('on', USB.scan.on);
  [['dmm', 0, [10.7, 3.3, 2.7]], ['scan', 1, [12.75, 5.4, 2.4]]].forEach(([k, i, p]) => { const t = api.q('#x29tag' + i); api.at(t, I.P(...p)); t.querySelector('text').textContent = USB[k].on ? '/dev/ttyUSB' + USB[k].tty : ''; t.setAttribute('class', 'x29-tag' + (USB[k].on ? ' on' : '')); });
  api.q('#x29dmmv').textContent = USB.dmm.on ? 'DC V' : '';
}
Object.assign(ANIM, {
  async cpu(api) { const f = busy(); await api.tween(900, e => cores(api, f.map(v => v * e))); },
  async usbdev(api) { ['#x29u0', '#x29u1'].forEach(s => api.q(s).classList.add('hot')); await api.sleep(700); ['#x29u0', '#x29u1'].forEach(s => api.q(s).classList.remove('hot')); },
  async reload(api) { tilesOn(api, '/etc/systemd/system'); const g = token(api, '#x29sheet', 'unit'); await api.along(g, arc(tilePt(UNIT), I.P(1.5, 1.6, 3.8), 50), 800); g.style.opacity = 0; },
  async svc(api, e) {
    const g = token(api, '#x29sheet', 'ExecStart'); tilesOn(api, '/usr/bin');
    await api.along(g, arc(I.P(1.5, 1.6, 3.8), tilePt('/usr/bin'), 60), 900); g.style.opacity = 0;
    const x = api.q('#x29x'); api.at(x, tilePt('/usr/bin', 1.6)); x.setAttribute('class', 'x29-x ' + (e.ok ? 'ok' : '')); x.querySelector('path').setAttribute('d', e.ok ? 'M-5 0 L-1 4 L6 -5' : 'M-5 -5 L5 5 M5 -5 L-5 5'); x.style.opacity = 1;
    await api.sleep(900);
  },
  async svcst(api) { tilesOn(api, '/etc/systemd/system'); await api.sleep(300); },
  async clock(api) { tilesOn(api, null); await api.sleep(200); }
});
async function mesSend(api) {
  const pts = P3([...LAN.slice(0, 4), ...LAN_MES.slice(1)]), g = token(api, '#x29pk3', 'datalog', 'file');
  api.pan(pts[4][0]);
  await api.along(g, pts, 1500, true);
  if (!CLK.sync) { g.setAttribute('class', 'x29-pk bad'); g.querySelector('text').textContent = 'reject'; await api.sleep(400); await api.along(g, pts.slice().reverse(), 1200, true); g.style.opacity = 0; return false; }
  g.setAttribute('class', 'x29-pk ok'); g.querySelector('text').textContent = 'รับแล้ว'; await api.sleep(700); g.style.opacity = 0; return true;
}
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
    else if (e.k === 'ssh') t.push('ข้าม LAN ไป ' + e.host); else if (e.k === 'exit') t.push('ออกจาก ' + e.host); else if (e.k === 'scp') t.push('คัดลอกไฟล์ข้าม LAN มาไว้ที่ ' + e.p);
    else if (e.k === 'tar') t.push(`รวม ${e.files.length} ไฟล์ลง ${e.p}`); else if (e.k === 'cpu') t.push('อ่านรายการ process'); else if (e.k === 'reload') t.push('systemd อ่านไฟล์ unit ใหม่');
    else if (e.k === 'svc') t.push(e.ok ? 'เปิด service สำเร็จ' : 'เปิด ' + e.bin + ' ไม่ได้'); else if (e.k === 'svcst') t.push('อ่านสถานะ service'); else if (e.k === 'clock') t.push('อ่านหรือตั้งนาฬิกาเครื่อง');
    else if (e.k === 'sudo') t.push('สั่งในนาม root'); else if (e.k === 'usbdev') t.push('อ่าน log ของ kernel เรื่อง USB'); else if (e.k === 'grep') t.push(`grep เลือกได้ ${e.n} บรรทัด`);
  }
  return [...new Set(t)].join(' แล้ว') || 'อ่านข้อมูลของระบบ';
}
function touchCard(api, empty) { BMODE = 'touch'; NB = 0; api.cardB('คำสั่งนี้แตะอะไร', 'ตัวอย่าง', api.logTable(['#', 'คำสั่ง', 'แตะอะไร', 'ผล'], empty || 'พิมพ์คำสั่ง หรือกด PLAY')); }
ONRUN = (line, r) => {
  if (BMODE === 'touch' && API && line.trim()) {
    const err = r.out.find(o => o[0] === 'e');
    API.log([++NB, `<code>${E(line.length > 34 ? line.slice(0, 33) + '…' : line)}</code>`, E(touched(r)), err ? API.res('error', 'bad') : API.res('ok', 'ok')], err ? 'bad' : '');
  }
  if (BMODE === 'ps' && API) psCard(API);
  if (API && document.getElementById('x29unit')) unitCard(API);
};

/* ---------- step cards ---------- */
function psCard(api) {
  BMODE = 'ps';
  const rows = PSL.slice().sort((x, y) => y[2] - x[2]), tot = PSL.reduce((a, r) => a + r[2], 0);
  api.cardB('ps aux --sort=-%cpu', 'เรียงจริงตาม %CPU', `<div class="mes"><table class="x29-ps"><thead><tr><th>USER</th><th>PID</th><th>%CPU</th><th>COMMAND</th></tr></thead><tbody>${rows.map(r => `<tr class="${r[2] > 100 ? 'bad' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><code>${E(r[3])}</code></td></tr>`).join('')}</tbody></table></div>
    <p class="x29-note">รวม %CPU ${tot} จากเต็ม ${NP * 100} (${NP} core × 100) ตัวบนสุดคือตัวที่กิน CPU มากที่สุด ก่อน kill ต้องบอกเจ้าของก่อนเสมอ</p>`);
}
function cardLoad(api) {
  const r = LD / NP, q = Math.max(0, Math.round(LD - NP)), pct = Math.min(TOPC, NP * 100), cpuLow = pct < NP * 100 * .5;
  api.cardA('load เทียบจำนวน core', 'คำนวณจริง', `<div class="x29-row"><label>load 1 นาที <input type="range" id="x29ld" min="0" max="12" step="0.01" value="${LD}"> <b>${LD.toFixed(2)}</b></label></div>
    <div class="x29-row">nproc ${[2, 4, 8].map(n => `<button class="x29-b" data-np="${n}" aria-pressed="${n === NP}">${n}</button>`).join('')}</div>
    <div class="x29-row"><label>%CPU รวม <input type="range" id="x29pc" min="0" max="${NP * 100}" value="${pct}"> <b>${pct}</b> จาก ${NP * 100}</label></div>
    <div class="big">${r.toFixed(2)} <small>load ÷ core</small></div>
    <p class="x29-note">${r > 1 ? `เกิน 1 แปลว่ามีงานมากกว่าจำนวน core มีงานรอคิวราว <b>${q}</b> งาน` : 'ไม่เกิน 1 แปลว่า core ยังรับงานได้ทัน'} ${r > 1 && cpuLow ? '<b class="hot">แต่ %CPU ต่ำ จึงสงสัยว่างานกำลังรอดิสก์ ไม่ใช่ CPU เต็ม</b>' : r > 1 ? 'และ %CPU สูงด้วย จึงเป็น CPU ที่ถูกแย่ง' : ''}</p>
    <div class="defs"><button data-ex="1">ค่าในเล่ม 7.02 ÷ 4 core</button><button data-ex="2">load สูง แต่ %CPU ต่ำ</button></div>`);
  api.A.oninput = e => { const id = e.target.id; if (id === 'x29ld') LD = +e.target.value; else if (id === 'x29pc') TOPC = +e.target.value; else return; cardLoad(api); document.getElementById(id).focus(); };
  api.A.onclick = e => { const b = e.target.closest('[data-np],[data-ex]'); if (!b) return; if (b.dataset.np) NP = +b.dataset.np; else if (b.dataset.ex === '1') { LD = 7.02; NP = 4; TOPC = 399; } else { LD = 6.5; NP = 4; TOPC = 60; } cardLoad(api); };
  api.A.onchange = api.A.onkeydown = null;
}
function unitCard(api) {
  const el = document.getElementById('x29unit'); if (!el) return;
  const disk = (FS[UNIT].body.find(l => l.startsWith('ExecStart=')) || '').slice(10), same = disk === SVC.loaded;
  el.innerHTML = `<div><small>ไฟล์ unit บนดิสก์</small><code>ExecStart=${E(disk)}</code> ${FS[ue(disk)] ? api.res('มีโปรแกรมนี้', 'ok') : api.res('ไม่มีไฟล์ ' + ue(disk), 'bad')}</div>
    <div><small>สำเนาที่ systemd โหลดไว้ใช้</small><code>ExecStart=${E(SVC.loaded)}</code> ${same ? api.res('ตรงกับไฟล์', 'ok') : api.res('ยังเป็นของเก่า ต้อง daemon-reload', 'may')}</div>
    <div><small>สถานะ</small>${SVC.state === 'active' ? api.res('active (running)', 'ok') : api.res('failed 203/EXEC', 'bad')}</div>`;
}
function cardUnit(api) {
  api.cardA('service test-agent', 'systemd จำลองตามจริง', `<div class="x29-unit" id="x29unit"></div>
    <div class="defs" style="padding-bottom:0"><button data-fix="1">แก้ pyhton3 เป็น python3 (เมื่อได้รับอนุญาต)</button><button data-fix="0">คืนค่าเดิมที่สะกดผิด</button></div>` + termHTML(130, ['systemctl status test-agent', 'journalctl -u test-agent -n 3', 'sudo systemctl daemon-reload', 'sudo systemctl restart test-agent']));
  unitCard(api);
  wireTerm(api, (v, e) => { const b = e && e.target.closest('[data-fix]'); if (!b) return; setExec(b.dataset.fix === '1' ? GOOD : BAD); unitCard(api); tilesOn(api, UNIT); });
}
const setExec = x => { const b = FS[UNIT].body; b[b.findIndex(l => l.startsWith('ExecStart='))] = 'ExecStart=' + x; };
function cronMean(line) {
  const f = line.trim().split(/\s+/);
  if (f.length < 5) return {err: 'ต้องมี 5 ช่อง: นาที ชั่วโมง วันที่ เดือน วันในสัปดาห์'};
  const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
  const RNG = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]], out = [];
  for (let i = 0; i < 5; i++) {
    const v = f[i]; let vals = [];
    for (const part of v.split(',')) {
      const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/); if (!m) return {err: `ช่องที่ ${i + 1} อ่านไม่ออก: ${v}`};
      const a = m[1] === '*' ? RNG[i][0] : +m[1], b = m[2] ? +m[2] : m[1] === '*' || m[3] ? RNG[i][1] : a, st = m[3] ? +m[3] : 1;
      if (a < RNG[i][0] || b > RNG[i][1]) return {err: `ช่องที่ ${i + 1} ต้องอยู่ระหว่าง ${RNG[i][0]} ถึง ${RNG[i][1]}`};
      for (let x = a; x <= b; x += st) vals.push(x);
    }
    out.push(v === '*' ? null : [...new Set(vals)]);
  }
  const [mi, hr, dom, mon, dow] = out, p2 = n => String(n).padStart(2, '0');
  const time = mi && hr ? 'เวลา ' + hr.flatMap(h => mi.map(m => `${p2(h)}:${p2(m)}`)).slice(0, 6).join(' ') : `${hr ? 'ชั่วโมงที่ ' + hr.join(',') : 'ทุกชั่วโมง'} ${mi ? 'ที่นาที ' + mi.join(',') : 'ทุกนาที'}`;
  const day = dow ? 'ทุกวัน' + [...new Set(dow.map(d => DOW[d]))].join(' ') : dom ? `วันที่ ${dom.join(',')} ของ${mon ? 'เดือน ' + mon.join(',') : 'ทุกเดือน'}` : mon ? `ทุกวันของเดือน ${mon.join(',')}` : 'ทุกวัน';
  return {txt: `${day} ${time}`, f};
}
function cardCron(api) {
  const r = cronMean(CRON), names = ['นาที', 'ชั่วโมง', 'วันที่', 'เดือน', 'วันในสัปดาห์'];
  api.cardA('อ่านบรรทัด cron', 'แปลจริงทีละช่อง', `<div class="x29-row"><label>5 ช่องแรก <input id="x29cr" value="${E(CRON)}" autocomplete="off" spellcheck="false" style="width:170px"></label></div>
    <div class="x29-cron">${(r.f || CRON.split(/\s+/)).slice(0, 5).map((v, i) => `<span><b>${E(v)}</b><small>${names[i]}</small></span>`).join('')}<span class="u"><b>tdev</b><small>user</small></span><span class="c"><b>/opt/testexec/bin/cleanup.sh</b><small>คำสั่ง</small></span></div>
    <div class="x29-code">${r.err ? `<b class="hot">${E(r.err)}</b>` : E(r.txt)}</div>
    <div class="defs"><button data-c="30 2 * * *">30 2 * * * ในเล่ม</button><button data-c="15 3 * * 1">ลองเอง 15 3 * * 1</button><button data-c="*/15 * * * *">*/15 * * * *</button></div>
    <p class="x29-note">* แปลว่าทุกค่า ไฟล์ใน <code>/etc/cron.d</code> มีชื่อ user แทรกอยู่ก่อนคำสั่ง ส่วน <code>crontab -l</code> ใช้ดูงานของเราเอง</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x29cr') return; CRON = e.target.value; const p = e.target.selectionStart; cardCron(api); const el = document.getElementById('x29cr'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onclick = e => { const b = e.target.closest('[data-c]'); if (b) { CRON = b.dataset.c; cardCron(api); } };
  api.A.onchange = api.A.onkeydown = null;
}
function cardTar(api) {
  const save = SH.cwd; SH.cwd = '/data/datalog'; const hit = glob(PAT).filter(p => FS[norm(p)]); SH.cwd = save;
  const all = Object.keys(FS).filter(k => k.startsWith('/data/datalog/') && FS[k].t === 'f').sort();
  const lots = [...new Set(hit.map(p => base(p).replace(/\.csv$/, '')))], other = lots.filter(l => l !== 'LOT2611-07'), miss = all.filter(k => base(k).startsWith('LOT2611-07') && !hit.map(norm2).includes(k));
  api.cardA('เลือกไฟล์ลง tar ด้วย pattern', 'จับคู่ glob จริง', `<div class="x29-row">tar czf ~/LOT2611-07.tar.gz <input id="x29pat" value="${E(PAT)}" autocomplete="off" spellcheck="false" style="width:200px"></div>
    <div class="mes"><table><thead><tr><th>ไฟล์ใน /data/datalog</th><th>เข้า tar ไหม</th></tr></thead><tbody>${all.map(k => { const rel = k.slice(14), inn = hit.includes(rel); return `<tr><td><code>${E(rel)}</code></td><td>${inn ? api.res(base(k).startsWith('LOT2611-07') ? 'เข้า' : 'เข้า ล็อตอื่นปน', base(k).startsWith('LOT2611-07') ? 'ok' : 'bad') : api.res('ไม่เข้า', base(k).startsWith('LOT2611-07') ? 'may' : 'done')}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="x29-note">${other.length ? `<b class="hot">มีล็อตอื่นปน (${E(other.join(' '))})</b> ห้ามส่งแบบนี้` : miss.length ? `<b class="hot">ขาดไฟล์ของล็อตนี้ ${miss.length} ไฟล์</b> เพราะล็อตทดสอบข้ามคืนจากวันที่ 11 ถึง 12` : hit.length ? 'ครบทุกโฟลเดอร์วันที่ และไม่มีล็อตอื่นปน เช็กด้วย tar tzf แล้วส่งผ่าน QA' : 'pattern นี้ไม่ตรงกับไฟล์ไหนเลย'}</p>
    <div class="defs"><button data-p="*/LOT2611-07*.csv">*/LOT2611-07*.csv</button><button data-p="2026-11-12/LOT2611-07*.csv">เฉพาะวันที่ 12</button><button data-p="*/LOT2611*.csv">*/LOT2611*.csv</button></div>`);
  api.A.oninput = e => { if (e.target.id !== 'x29pat') return; PAT = e.target.value; const p = e.target.selectionStart; cardTar(api); const el = document.getElementById('x29pat'); el.focus(); el.setSelectionRange(p, p); };
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (b) { PAT = b.dataset.p; cardTar(api); } };
  api.A.onchange = api.A.onkeydown = null;
}
const norm2 = rel => '/data/datalog/' + rel;

/* ---------- lab: USB numbering ---------- */
function usbEvent(api, what, res, cls) { api.log([++EVN, E(what), res, ''].slice(0, 3).concat([cls ? api.res(cls[0], cls[1]) : '']), cls && cls[1] === 'bad' ? 'bad' : ''); }
const CONFP = {tty: '/dev/ttyUSB0', byid: '/dev/serial/by-id/' + DEV.dmm.id};
function whoAt(p) { const n = FS[p]; if (!n) return null; const t = n.t === 'l' ? '/dev/' + base(n.to) : p; return Object.keys(USB).find(k => USB[k].on && '/dev/ttyUSB' + USB[k].tty === t) || null; }
function labCard(api) {
  api.cardA('เสียบ ถอด แล้วรันโปรแกรม', 'เลขแจกตามลำดับที่เครื่องเจอ', `<div class="x29-usb">${Object.entries(USB).map(([k, d]) => `<div><b>${DEV[k].n}</b> ${d.on ? `<code>/dev/ttyUSB${d.tty}</code>` : '<span class="sample">ไม่ได้เสียบ</span>'} <button data-u="${k}">${d.on ? 'ถอด' : 'เสียบ'}</button></div>`).join('')}</div>
    <div class="x29-row"><label>ไฟล์ตั้งค่าโปรแกรมเปิด <select id="x29conf"><option value="tty" ${CONF === 'tty' ? 'selected' : ''}>/dev/ttyUSB0</option><option value="byid" ${CONF === 'byid' ? 'selected' : ''}>/dev/serial/by-id/${DEV.dmm.id}</option></select></label></div>
    <div class="defs" style="padding-bottom:0"><button data-run="1">รันโปรแกรมทดสอบ</button><button data-reset="1">เริ่มใหม่</button></div>` + termHTML(120, ['ls -l /dev/serial/by-id/', 'dmesg | grep -i "usb disconnect"', 'lsusb']));
  wireTerm(api, (v, e) => {
    if (!e) return; const b = e.target.closest('[data-u],[data-run],[data-reset]'); if (!b) return;
    if (b.dataset.reset) { TDX.x29lab(api); return; }
    if (b.dataset.u) { const k = b.dataset.u; if (USB[k].on) { unplug(k); usbEvent(api, `ถอด ${DEV[k].n}`, 'kernel เขียน USB disconnect ลง dmesg'); } else { const n = plug(k); usbEvent(api, `เสียบ ${DEV[k].n}`, `ได้ชื่อ /dev/ttyUSB${n}`); if (k === 'scan' && n === 0) SEEN.push('scan0'); } sync(api); labCard(api); api.side(labSide()); return; }
    if (b.dataset.run) labRunProg(api).catch(() => {});
  });
  api.A.onchange = e => { if (e.target.id === 'x29conf') { CONF = e.target.value; api.side(labSide()); } };
}
async function labRunProg(api) {
  const p = CONFP[CONF], k = whoAt(p), g = token(api, '#x29pk2', 'open');
  const path = k === 'scan' ? USB1 : USB0;
  await api.along(g, P3(path), 900, true);
  if (k === 'dmm') { g.setAttribute('class', 'x29-pk ok'); g.querySelector('text').textContent = '5.002 V'; api.q('#x29dmmv').textContent = '5.002 V'; usbEvent(api, `เปิด ${p.length > 22 ? '…' + p.slice(-20) : p}`, 'อ่านค่าจาก DMM ได้', ['PASS', 'ok']); SEEN.push(CONF === 'byid' ? 'byid-ok' : 'tty-ok'); }
  else if (k === 'scan') { g.setAttribute('class', 'x29-pk bad'); g.querySelector('text').textContent = '??'; usbEvent(api, `เปิด ${p}`, 'ได้สแกนเนอร์แทน DMM จึงหา DMM ไม่เจอ', ['FAIL', 'bad']); SEEN.push('wrong'); }
  else { g.setAttribute('class', 'x29-pk bad'); g.querySelector('text').textContent = 'ไม่มี'; usbEvent(api, `เปิด ${p.length > 22 ? '…' + p.slice(-20) : p}`, 'No such file or directory', ['FAIL', 'bad']); }
  await api.along(g, P3(path).reverse(), 900, true); g.style.opacity = 0; api.side(labSide());
}
function labSide() {
  const T = [['เสียบสแกนเนอร์ให้ได้ ttyUSB0 (ถอด DMM ก่อน แล้วเสียบสแกนเนอร์ก่อน DMM)', 'scan0'], ['รันโปรแกรมที่เปิด /dev/ttyUSB0 แล้วเห็นว่าได้สแกนเนอร์แทน DMM', 'wrong'], ['เปลี่ยนไฟล์ตั้งค่าเป็น by-id แล้วรันอีกครั้งให้อ่าน DMM ได้', 'byid-ok']];
  return `<div class="blk stepc"><h3><i>${T.filter(t => SEEN.includes(t[1])).length}</i>เลข ttyUSB สลับได้</h3><p>เครื่องแจกเลข ttyUSB ตามลำดับที่เจออุปกรณ์ โดยให้เลขที่ว่างตัวเล็กที่สุด ถ้าลำดับการเสียบเปลี่ยน เลขก็เปลี่ยนตาม ส่วนชื่อใต้ <code>/dev/serial/by-id/</code> ผูกกับตัวอุปกรณ์ จึงไม่สลับ ถ้าอุปกรณ์มีเลขประจำตัวไม่ซ้ำกัน</p></div>
    <div class="blk"><ul class="x29-mis">${T.map(([t, k], i) => `<li class="${SEEN.includes(k) ? 'ok' : ''}"><i>${SEEN.includes(k) ? '✓' : i + 1}</i><span>${E(t)}</span></li>`).join('')}</ul></div>
    <div class="blk"><div class="kv"><div>DMM</div><div>${USB.dmm.on ? '<code>/dev/ttyUSB' + USB.dmm.tty + '</code>' : 'ไม่ได้เสียบ'}</div><div>สแกนเนอร์</div><div>${USB.scan.on ? '<code>/dev/ttyUSB' + USB.scan.tty + '</code>' : 'ไม่ได้เสียบ'}</div><div>โปรแกรมเปิด</div><div><code>${E(CONF === 'tty' ? '/dev/ttyUSB0' : 'by-id ของ DMM')}</code></div></div></div>
    <div class="blk miss"><h4>อาการที่ควรสงสัย</h4><ul><li>ตัวเลขใน <code>[ ]</code> ของ dmesg คือวินาทีนับจากเปิดเครื่อง ถ้าหลุดเป็น ๆ หาย ๆ ให้สงสัยสาย hub หรือไฟเลี้ยง</li><li>ถ้าตั้ง baud ผิด โปรแกรมจะอ่านไม่ออกตั้งแต่แรก</li></ul></div>`;
}

/* ---------- lesson ---------- */
const STEPS = [
  {t: 'process และเครื่องหนักแค่ไหน',
    say: ["process คือโปรแกรมที่กำลังรันอยู่ในเครื่อง แต่ละตัวมีเลขประจำตัวเรียกว่า PID และมีเจ้าของ", "เรื่องเริ่มจากบอร์ดที่ fixture ทางขวาฟ้อง TIMEOUT ที่ขั้น C33_BULK ใช้เวลาเจ็ดจุดแปดวินาที เกินเกณฑ์ห้าวินาที", "คำสั่ง uptime บอก load average ซึ่งคือจำนวนงานเฉลี่ยที่กำลังรันและที่รอคิวอยู่ ค่าหนึ่งนาทีล่าสุดคือเจ็ดจุดศูนย์สอง", "ตัวเลขนี้ยังสรุปอะไรไม่ได้ จนกว่าจะรู้จำนวน core คำสั่ง nproc บอกว่าเครื่องนี้มีสี่ core", "เจ็ดหารสี่ได้ประมาณหนึ่งจุดเจ็ดห้า เกินหนึ่ง แปลว่ามีงานมากกว่า core ให้ดูกล่องสีเหลืองข้างเครื่อง มีงานรอคิวอยู่สามงาน", "คำสั่ง ps เรียงตาม CPU บอกว่าตัวบนสุดคือ analyze.py ของ eng2 กินไปสามร้อยแปดสิบหกเปอร์เซ็นต์ จากเต็มสี่ร้อย", "ดูแถบสี่แถบข้างเครื่องที่เต็มเกือบหมด นั่นคือ core ทั้งสี่ตัวที่ถูกสคริปต์นี้แย่งไป โปรแกรมทดสอบจึงช้าจน TIMEOUT", "สิ่งที่ต้องจำคือ load ต้องหารด้วยจำนวน core ก่อนเสมอ และถ้าจะหยุดโปรแกรมของใคร ต้องบอกเจ้าของก่อน"], cmds: [['uptime', 'load 7.02 ในหนึ่งนาทีล่าสุด', '', 2], ['nproc', 'เครื่องนี้มี 4 core', '', 3], ['ps aux --sort=-%cpu | head -4', 'analyze.py ของ eng2 กิน 386%', 'bad', 5]],
    p: '`process` คือโปรแกรมที่กำลังรัน มีเลข `PID` และมีเจ้าของ `load average` คือจำนวนงานเฉลี่ยใน 1, 5 และ 15 นาที โดย**นับทั้งงานที่รันและงานที่รอคิว** รวมถึงงานที่รอดิสก์ เราจึงต้อง**หารด้วยจำนวน core ก่อน**สรุปว่าเครื่องหนัก',
    kv: [['load ÷ core', '7.02 ÷ 4 ≈ 1.75 เกิน 1 แปลว่ามีงานมากกว่า core'], ['%CPU เต็ม', '4 core × 100 = 400'], ['ในเล่ม', 'บอร์ด TIMEOUT ที่ขั้น C33_BULK ใช้ 7.8 วินาที เกินเกณฑ์ 5 วินาที'], ['ต้นเหตุ', 'สคริปต์อื่นแย่ง CPU ไม่ต้องแตะโปรแกรมทดสอบ']],
    mis: ['เห็น load สูงแล้วสรุปว่า CPU เต็มทันที ทั้งที่ต้อง**หารด้วยจำนวน core และดู %CPU ก่อน**', 'ถ้า %CPU ต่ำแต่ load สูง ให้สงสัยว่างานกำลังรอดิสก์', 'kill process ของคนอื่นโดยไม่บอก เราต้อง**บอกเจ้าของก่อน**เสมอ'],
    q: {q: 'load average 7.02 บนเครื่อง 4 core แปลว่าอะไร', o: ['CPU ใช้ไป 7 เปอร์เซ็นต์', 'มีงานมากกว่าจำนวน core มีงานรอคิว', 'เครื่องเสีย ต้องรีบูต'], a: 1, w: '7.02 ÷ 4 ≈ 1.75 ซึ่งเกิน 1 แปลว่ามีงานมากกว่าที่ core จะรับได้พร้อมกัน งานส่วนเกินจึงต้องรอคิว'}},
  {t: 'service กับ systemd',
    say: ["service คือโปรแกรมที่รันอยู่เบื้องหลังตลอดเวลา เช่นตัว test agent ที่คุยกับ MES", "ตัวที่คอยเปิดและดูแล service คือ systemd ซึ่งอ่านวิธีเปิดจากไฟล์ที่เรียกว่าไฟล์ unit", "ในไฟล์ unit มีบรรทัด ExecStart ซึ่งคือคำสั่งที่ใช้เปิดโปรแกรม", "พอพิมพ์ systemctl status ดูกระดาษที่วิ่งจากเครื่องไปที่โฟลเดอร์ usr bin แล้วเจอกากบาทสีแดง เพราะหาโปรแกรมไม่เจอ สถานะจึงเป็น failed และขึ้นรหัส 203/EXEC", "journalctl บอกต่อว่าหาไฟล์ pyhton3 ไม่เจอ แปลว่ามีคนสะกด python สลับตัวอักษร", "เมื่อได้รับอนุญาต เราแก้ไฟล์ unit แล้วต้องสั่ง daemon-reload ก่อน เพราะ systemd ยังจำสำเนาเก่าไว้", "จากนั้นสั่ง restart แล้วดู status อีกรอบ คราวนี้ขึ้น active running และกากบาทกลายเป็นเครื่องหมายถูกสีเขียว", "สิ่งที่ต้องจำคือ อ่าน status กับ journalctl ก่อน ส่วนใหญ่รู้สาเหตุเลย โดยไม่ต้องรีบูตทั้งเครื่อง"], cmds: [['systemctl status test-agent', 'failed 203/EXEC', 'bad', 3], ['journalctl -u test-agent -n 3', 'pyhton3 สะกดผิด หาไฟล์ไม่เจอ', 'bad', 4]],
    p: '`service` คือโปรแกรมที่รันอยู่เบื้องหลังตลอด `systemd` เปิดมันตามวิธีที่เขียนไว้ใน**ไฟล์ unit** บรรทัด `ExecStart` คือคำสั่งเปิด ถ้าเห็น `203/EXEC` แปลว่าเปิดตาม ExecStart ไม่ได้ อ่าน `status` กับ `journalctl` สองคำสั่งก็รู้สาเหตุ **ไม่ต้องรีบูตทั้งเครื่อง**',
    kv: [['ลำดับแก้', 'แก้ไฟล์ unit เมื่อได้รับอนุญาต แล้ว `daemon-reload` แล้ว `restart` แล้วดู `status` อีกรอบ'], ['daemon-reload', 'ให้ systemd อ่านไฟล์ unit ใหม่'], ['kill PID', 'ขอให้หยุดเอง ส่วน `kill -9` ปิดทันที ต้องบอกเจ้าของก่อน'], ['โปรแกรมที่เปิดเอง', 'systemd ไม่ได้ดูแลโปรแกรมที่ operator เปิดเอง']],
    mis: ['แก้ไฟล์ unit แล้ว restart ทันที ทำให้ systemd **ยังใช้ค่าเก่า** เพราะไม่ได้สั่ง `daemon-reload` ก่อน', 'โปรแกรมไม่ขึ้นแล้วรีบูตทั้งเครื่อง ทั้งที่อ่าน status กับ journalctl ก็รู้สาเหตุแล้ว'],
    q: {q: 'แก้ ExecStart ในไฟล์ unit แล้วสั่ง restart แต่ยัง error แบบเดิม เป็นเพราะอะไร', o: ['ต้องรีบูตเครื่อง', 'ยังไม่ได้สั่ง daemon-reload systemd จึงใช้ค่าเก่า', 'แก้ไฟล์ผิดที่'], a: 1, w: 'systemd ใช้สำเนาของไฟล์ unit ที่โหลดไว้ ต้องสั่ง daemon-reload ก่อน การแก้บนดิสก์จึงจะมีผล'}},
  {t: 'นาฬิกาเครื่อง กับ cron',
    say: ["ทุกแถวใน datalog มีเวลาที่มาจากนาฬิกาของเครื่องสถานีเอง", "ดูแถบไฟล์ที่วิ่งไปตามสายแลนไปหา MES ทางขวา MES ตีกลับพร้อมข้อความ timestamp out of window แปลว่าเวลาในไฟล์ไม่อยู่ในช่วงที่รับได้", "คำสั่ง timedatectl บอกว่าเครื่องคิดว่าวันนี้คือวันที่ห้า ทั้งที่จริงคือวันที่สิบสอง นาฬิกาช้าไปเจ็ดวัน และ NTP ไม่ทำงาน", "NTP คือบริการที่คอยตั้งเวลาให้ตรงกับเครื่องแม่ข่าย เราจึงสั่ง sudo timedatectl set-ntp true เพื่อเปิดมัน", "พอนาฬิกาซิงก์แล้ว ส่งไฟล์ใหม่อีกครั้ง MES ก็รับ และเราต้องแจ้ง QA เพราะผลที่บันทึกตอนนาฬิกาผิดมีเวลาผิดทั้งหมด", "ต่อมาคือ cron ซึ่งเป็นตัวตั้งเวลาให้งานรันเองตามเวลาที่กำหนด", "บรรทัด 30 2 ดาว ดาว ดาว แปลว่านาทีที่สามสิบของชั่วโมงที่สอง ทุกวัน ทุกเดือน ทุกวันในสัปดาห์ คือตีสองครึ่งทุกวัน", "สิ่งที่ต้องจำคือ ถ้ามีสถานีเดียวที่ MES ไม่รับไฟล์ ให้เช็กนาฬิกาเครื่องก่อน และแก้แล้วต้องแจ้ง QA"], cmds: [],
    p: 'MES ตอบ `timestamp_out_of_window` เพราะ**นาฬิกาเครื่องช้าไป 7 วัน** และ NTP ไม่ทำงาน ให้เช็กด้วย `timedatectl` แล้วแก้ด้วย `sudo timedatectl set-ntp true` ซึ่งได้ผลเมื่อเครื่องต่อถึง NTP server ได้ แก้แล้ว**ต้องแจ้ง QA** ส่วน `cron` คือตัวตั้งเวลาให้งานรันเอง',
    kv: [['synchronized', 'ต้องเป็น yes ถ้าเป็น no แปลว่านาฬิกาไม่ได้ซิงก์'], ['30 2 * * *', 'ตี 2 ครึ่งทุกวัน'], ['5 ช่อง', 'นาที ชั่วโมง วันที่ เดือน วันในสัปดาห์ และ * คือทุกค่า'], ['crontab -l', 'ดูงานตั้งเวลาของเราเอง']],
    mis: ['มีสถานีเดียวที่ MES ไม่รับไฟล์ แล้วไปไล่ที่ MES ก่อน ที่จริงควร**เช็กนาฬิกาเครื่องก่อน**', 'แก้นาฬิกาแล้วไม่แจ้ง QA ทั้งที่ผลที่บันทึกตอนนาฬิกาผิด**มีเวลาผิดทั้งหมด**'],
    q: {q: 'บรรทัด cron 15 3 * * 1 รันเมื่อไหร่', o: ['ทุกวันเวลา 15:03', 'ทุกวันจันทร์เวลา 03:15', 'วันที่ 1 ของทุกเดือน'], a: 1, w: 'ช่องแรกคือนาที 15 ช่องที่สองคือชั่วโมง 3 และช่องที่ห้าคือวันในสัปดาห์ 1 ซึ่งหมายถึงวันจันทร์'}},
  {t: 'ssh เข้าเครื่องในแร็ก แล้วส่ง datalog',
    photos: [{f: 'fan_module.jpg', t: 'พัดลมของเซิร์ฟเวอร์เรียงเป็นตลับ มีเลข 1 ถึง 4 กำกับแต่ละช่อง log ที่บอกว่า FAN3 0 RPM หมายถึงพัดลมช่องที่สามไม่หมุน'}, {f: 'server_rack.jpg', t: 'เครื่องในแร็กแบบนี้คือที่ที่เราเข้าไปด้วย ssh เครื่องแบน ๆ ซ้อนกันและต่อสาย LAN สีเขียว'}],
    say: ["ssh คือวิธีเข้าไปพิมพ์คำสั่งบนเครื่องอื่นผ่านสายแลน โดยไม่ต้องเดินไปที่เครื่องนั้น", "ในเล่ม เครื่อง burn-in ในแร็กหยุดกลางทาง ดูแถบที่วิ่งตามสายแลนสีเขียวไปหา rack-ts-01 และ prompt บนจอเปลี่ยนชื่อเครื่องตาม", "บนเครื่องนั้นเรา grep หาคำว่า FAIL ใน log ของบอร์ด แล้วเจอว่า FAN3 หมุนศูนย์รอบต่อนาที พัดลมตัวที่สามจึงไม่หมุน", "เสร็จแล้วพิมพ์ exit เพื่อกลับเครื่องตรงหน้า แล้วใช้ scp ดึงไฟล์ log กลับมาเก็บไว้ที่ home ของเรา", "ต่อมาเราต้องส่ง datalog ของล็อต LOT2611-07 ล็อตนี้ทดสอบข้ามคืน ไฟล์จึงอยู่ในโฟลเดอร์วันที่สิบเอ็ดและสิบสอง", "pattern ดาวทับ LOT2611-07 ดาว จึงเก็บไฟล์ของล็อตนี้จากทุกโฟลเดอร์วันที่ ไฟล์สองไฟล์จะลอยไปรวมกันเป็นไฟล์ tar", "แล้วใช้ tar tzf ดูรายชื่อข้างใน ว่าไม่มีล็อตอื่นหรือลูกค้ารายอื่นปน ก่อนส่งผ่าน QA", "สิ่งที่ต้องจำคือ ดูชื่อเครื่องใน prompt ก่อนพิมพ์ทุกครั้ง และห้ามแก้หรือลบ datalog เอง"], cmds: [['ssh tdev@rack-ts-01', 'ดูชื่อเครื่องใน prompt ตอนนี้คือ rack-ts-01', '', 1], ['grep FAIL /var/log/burnin/SN2611120077.log', 'FAN3 0 RPM', 'bad', 2], ['exit', 'exit กลับเครื่องตรงหน้า', '', 3], ['scp tdev@rack-ts-01:/var/log/burnin/SN2611120077.log ~/', 'scp ดึงไฟล์กลับมาที่ home'],
    ['cd /data/datalog', '', '', 4], ['tar czf ~/LOT2611-07.tar.gz */LOT2611-07*.csv', 'เก็บล็อตนี้จากทุกโฟลเดอร์วันที่', '', 5], ['tar tzf ~/LOT2611-07.tar.gz', 'เช็กว่าไม่มีล็อตอื่นปน', '', 6]],
    p: '`ssh` พาเราเข้าไปพิมพ์บนเครื่องในแร็ก ต้อง**ดูชื่อเครื่องใน prompt ก่อนพิมพ์**ทุกครั้ง เสร็จแล้ว `exit` และใช้ `scp` ดึงไฟล์กลับมา ส่วน datalog ให้รวมด้วย `tar czf` แล้วเช็กรายชื่อด้วย `tar tzf` ว่าไม่มีล็อตอื่นปน จากนั้น**ส่งผ่าน QA และห้ามแก้หรือลบ datalog เอง**',
    kv: [['ในเล่ม', 'เครื่อง burn-in หยุดกลางทาง log บอกว่า FAN3 0 RPM'], ['key', 'บางที่ใช้ไฟล์กุญแจแทนรหัสผ่าน ตามที่ IT กำหนด'], ['c z f t', 'c สร้าง z บีบอัด f ตั้งชื่อไฟล์ t แสดงรายชื่อ'], ['*/LOT2611-07*.csv', 'เก็บล็อตนี้จากทุกโฟลเดอร์วันที่']],
    mis: ['ยืมบัญชีคนอื่นเข้าเครื่อง ระบบจะจดชื่อเจ้าของบัญชีนั้น ไม่ใช่ชื่อเรา', 'เลือกไฟล์แค่โฟลเดอร์วันเดียว ทั้งที่ล็อตทดสอบข้ามคืนจากวันที่ 11 ถึง 12 ทำให้**ไฟล์ขาด**'],
    q: {q: 'หลัง ssh tdev@rack-ts-01 แล้ว prompt ขึ้นว่า tdev@rack-ts-01:~$ ถ้าพิมพ์คำสั่งต่อ คำสั่งจะรันที่ไหน', o: ['ที่เครื่องตรงหน้า ts-ict-03', 'ที่เครื่องในแร็ก rack-ts-01', 'รันทั้งสองเครื่อง'], a: 1, w: 'prompt บอกว่าเราอยู่บน rack-ts-01 คำสั่งทุกคำสั่งจะรันที่นั่นจนกว่าจะพิมพ์ exit'}}
];
function replay(k) {
  for (let s = 0; s < k; s++) {
    for (const [c] of STEPS[s].cmds) run(c);
    if (s === 1) { setExec(GOOD); run('sudo systemctl daemon-reload'); run('sudo systemctl restart test-agent'); run('systemctl status test-agent'); }
    if (s === 2) { run('timedatectl'); run('sudo timedatectl set-ntp true'); run('cat /etc/cron.d/datalog-cleanup'); }
  }
}
const DEF = [['fix'], ['mes'], ['mes'], ['rack']];
const CUES = [
  [X('process = โปรแกรมที่กำลังรัน มี PID และเจ้าของ', '', '#x29mon'), X('', '', '#x29probe, #x29tp', undefined, ['fix']), X('', '', '#x29mon'), X('', '', '#x29mon'),
   X('', '', '#x29ql'), X('', '', '#x29mon'), X('core ทั้งสี่ถูกสคริปต์แย่งไป', 'bad', '[id^="x29c"]'), X('load หารด้วยจำนวน core ก่อนเสมอ จะหยุดของใครต้องบอกเจ้าของก่อน', 'may', '#x29mon')],
  [X('service รันเบื้องหลังตลอด เช่น test agent ที่คุยกับ MES', '', '.x29-lan', undefined, ['mes']), X('systemd อ่านวิธีเปิดจากไฟล์ unit', '', '.x29-t.on', '/etc/systemd/system'),
   X('ExecStart = คำสั่งที่ใช้เปิดโปรแกรม', '', '.x29-t.on', '/etc/systemd/system'), X('', '', '.x29-t[data-p="/usr/bin"]'), X('', '', '#x29mon'),
   X('', '', '.x29-t.on', '/etc/systemd/system'), X('', '', '#x29mon'), X('อ่าน status กับ journalctl ก่อน ไม่ต้องรีบูต', 'may', '#x29mon')],
  [X('เวลาในทุกแถวของ datalog มาจากนาฬิกาเครื่องนี้', '', '#x29mon', '/data/datalog'), X('', '', '.x29-lan', undefined, ['mes']), X('', '', '#x29mon'), X('', '', '#x29mon'),
   X('', '', '.x29-lan', undefined, ['mes']), X('cron ตั้งเวลาให้งานรันเอง', '', '.x29-t.on', '/etc/cron.d'), X('', '', '.x29-t.on', '/etc/cron.d'), X('MES ไม่รับไฟล์ เช็กนาฬิกาก่อน แก้แล้วแจ้ง QA', 'may', '#x29mon')],
  [X('ssh = เข้าไปสั่งงานเครื่องอื่นผ่านสายแลน', '', '#x29lan', undefined, ['rack']), X('', '', '#x29lan', undefined, ['rack']), X('', '', '#x29mon', undefined, ['rack']),
   X('', '', '.x29-t.on', '/home/tdev', ['rack']), X('', '', '.x29-t.on', '/data/datalog', []), X('', '', '.x29-t.on', '/data/datalog'), X('', '', '#x29mon'),
   X('ดูชื่อเครื่องใน prompt ทุกครั้ง ห้ามแก้หรือลบ datalog เอง', 'bad', '#x29mon')],
  [X('เทอร์มินัลด้านล่างพิมพ์ได้จริง', '', '#x29mon'), X('ภารกิจอยู่ทางขวา', '', '#x29mon'), X('ดูหมุดเหลืองกับแถบที่วิ่งตามสาย', '', '.x29-t.on', undefined, ['rack', 'mes', 'fix']), X('ติดตรงไหน กด ดูเฉลย', 'may', '#x29mon')]
];

TDX.add({
  id: 'b1-29',
  title: 'Linux ลงลึก: process service ssh USB',
  sub: 'สถานีช้า โปรแกรมไม่ขึ้น MES ไม่รับไฟล์ หรือหาเครื่องวัดไม่เจอ ทุกเรื่อง**อ่านหลักฐานจากคำสั่งก่อน**แล้วค่อยแก้ ทำให้เราไม่ไปแก้ผิดจุด',
  cap: 'สถานี ts-ict-03 จำลอง ชื่อเครื่อง process ไฟล์ และค่าบน DMM เป็นตัวอย่างจากหนังสือ',
  alt: 'สถานีทดสอบ: PC 4 core จอ terminal ดิสก์ที่มีต้นไม้โฟลเดอร์ DMM กับสแกนเนอร์ต่อ USB สาย LAN ไปเครื่องในแร็กและ MES',
  view: [1040, 520],
  css: CORE_CSS + `
#scene .x29-pc,#scene .x29-rack,#scene .x29-mes{stroke:#15181b!important;stroke-width:1}
#scene .x29-pc.ft,#scene .x29-rack.ft,#scene .x29-mes.ft{fill:#4a4f57!important}#scene .x29-pc.fl,#scene .x29-rack.fl,#scene .x29-mes.fl{fill:#353a41!important}#scene .x29-pc.fr,#scene .x29-rack.fr,#scene .x29-mes.fr{fill:#2a2e34!important}
#scene .x29-unit:not(.on) .x29-uf{fill:#5d636c}
#scene text.nm,#scene text.x29-sb{paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}

#scene .x29-flow{fill:none;stroke:var(--y);stroke-width:2.6;stroke-dasharray:5 11;stroke-linecap:round;opacity:0;pointer-events:none}
#scene .x29-ring{fill:none;stroke:var(--y);stroke-width:2.2;pointer-events:none}

#scene .x29-q .ft,#scene .x29-q .fl,#scene .x29-q .fr{fill:var(--y);stroke:var(--yink)}
#scene .x29-ql{font:600 12px var(--sans);fill:var(--yink)}
#scene .x29-x circle{fill:var(--r);stroke:var(--pan);stroke-width:2}#scene .x29-x path{stroke:#fff;stroke-width:2.4;fill:none;stroke-linecap:round}
#scene .x29-x.ok circle{fill:var(--g)}#scene .x29-x{transition:opacity .25s}
.x29-b{width:44px;height:38px;border:1px solid var(--line);background:var(--pan);font:600 14px var(--mono)}
.x29-b[aria-pressed=true]{background:var(--blue);color:var(--onb);border-color:var(--blue)}
.x29-unit{display:grid;gap:6px;padding:12px 16px 4px;font-size:13.5px}
.x29-unit small{display:block;color:var(--ink2);font-size:12.5px}
.x29-cron{display:flex;flex-wrap:wrap;gap:4px;padding:10px 16px 0}
.x29-cron span{display:flex;flex-direction:column;align-items:center;padding:3px 8px;border:1.5px solid var(--y);background:var(--ysoft)}
.x29-cron b{font:600 15px var(--mono)}.x29-cron small{font-size:11.5px;color:var(--ink2)}
.x29-cron .u{border-color:var(--line);background:none}.x29-cron .c{border-color:var(--line);background:none}
.x29-ps td,.x29-ps th{font-family:var(--mono)}
.x29-usb{display:grid;gap:6px;padding:12px 16px 0;font-size:14px}
.x29-usb div{display:flex;align-items:center;gap:10px}
.x29-usb button{margin-left:auto;border:1px solid var(--line);background:var(--soft);padding:4px 14px;min-height:36px}
.big{font:600 30px/1.2 var(--mono);padding:10px 16px 0;color:var(--blue)}.big small{font:500 14px var(--sans);color:var(--ink2)}
b.hot{color:var(--r)}
`,
  steps: STEPS,
  draw(api) { return station(api, {tiles: TILES, usb: true, cores: true, diskName: 'ดิสก์ของ ts-ict-03'}) + extras(); },
  init(api) { API = api; reset(); },
  before(api, k) {
    NOW = -1; setFocus(api, ''); LIVE = DEF[k].slice();
    API = api; api.chip(null); reset(); replay(k); TX.length && TX.push(['n', '# ข้างบนคือคำสั่งจากขั้นก่อนหน้า']);
    tilesOn(api, null); api.q('#x29tp').setAttribute('class', 'x29-tp'); api.q('#x29x').style.opacity = 0; queue(api, 0);
    api.qa('.x29-pk,.x29-sheet').forEach(g => { g.style.opacity = 0; });
    if (k === 0) psCard(api); else touchCard(api);
    sync(api); if (k === 0) cores(api, [0, 0, 0, 0]);
  },
  step(api, k) { [cardLoad, cardUnit, cardCron, cardTar][k](api); },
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
    if (k === 0) {
      await waitSay(api, 1); const [fx, fy] = I.P(14.3, 1, 3); api.pan(fx); api.q('#x29tp').setAttribute('class', 'x29-tp may');
      api.chip(fx - 150, fy - 30, 'บอร์ด TIMEOUT ที่ C33_BULK 7.8 วินาที เกินเกณฑ์ 5', 'bad'); await api.sleep(1800);
      for (const [c, ch, cl, q] of STEPS[0].cmds) { if (q != null) await waitSay(api, q); await say(api, c, ch, cl); if (c === 'nproc') { await waitSay(api, 4); queue(api, 3); await api.sleep(900); } }
      psCard(api); await waitSay(api, 6); chipMon(api, 'สคริปต์อื่นแย่ง CPU ไม่ต้องแตะโปรแกรมทดสอบ'); await api.sleep(1800);
    } else if (k === 1) {
      for (const [c, ch, cl, q] of STEPS[1].cmds) { if (q != null) await waitSay(api, q); await say(api, c, ch, cl); }
      await waitSay(api, 5); tilesOn(api, UNIT); setExec(GOOD); unitCard(api); chipMon(api, 'แก้ไฟล์ unit เมื่อได้รับอนุญาต'); await api.sleep(1500);
      await say(api, 'sudo systemctl daemon-reload', 'ให้ systemd อ่านไฟล์ unit ใหม่');
      await waitSay(api, 6); await say(api, 'sudo systemctl restart test-agent');
      await say(api, 'systemctl status test-agent', 'active (running) แล้ว');
    } else if (k === 2) {
      await waitSay(api, 1); api.chip(...I.P(13.1, -4.2, 3.4), 'MES ตอบ timestamp_out_of_window', 'bad'); await mesSend(api); await api.sleep(600);
      await waitSay(api, 2); await say(api, 'timedatectl', 'นาฬิกาช้าไป 7 วัน และ NTP ไม่ทำงาน', 'bad');
      await waitSay(api, 3); await say(api, 'sudo timedatectl set-ntp true');
      await waitSay(api, 4); await say(api, 'timedatectl', 'synchronized: yes แล้ว แจ้ง QA ด้วย');
      await mesSend(api); api.chip(...I.P(13.1, -4.2, 3.4), 'MES รับไฟล์แล้ว'); await api.sleep(1200);
      await waitSay(api, 5); await say(api, 'cat /etc/cron.d/datalog-cleanup', 'ตี 2 ครึ่งทุกวัน');
      CRON = '30 2 * * *'; cardCron(api);
    } else {
      for (const [c, ch, cl, q] of STEPS[3].cmds) {
        if (q != null) await waitSay(api, q);
        if (c.startsWith('tar czf')) { tilesOn(api, '/data/datalog'); }
        await say(api, c, ch, cl);
      }
      PAT = '*/LOT2611-07*.csv'; cardTar(api);
    }
    api.chip(null); tilesOn(api, null);
  },
  lab: {
    name: 'เลข ttyUSB สลับ', run: 'ลองตามเล่ม',
    photos: [{f: 'uart_cable.jpg', t: 'สาย USB ไป UART แบบนี้ เสียบหลายเส้นพร้อมกันแล้วเลข ttyUSB จะเรียงตามลำดับที่เครื่องเจอ ชื่อใน /dev/serial/by-id จึงไม่สลับ'}],
    say: ["ในโหมดนี้ เราจะลองเสียบและถอด DMM กับสแกนเนอร์ แล้วดูว่าเครื่องตั้งชื่อ ttyUSB ให้แต่ละตัวอย่างไร", "เครื่องให้เลขที่ว่างและเล็กที่สุดกับอุปกรณ์ที่มันเจอก่อน ถ้าลำดับการเสียบเปลี่ยน เลขก็เปลี่ยนตาม", "ลองถอด DMM แล้วเสียบสแกนเนอร์ก่อน จากนั้นรันโปรแกรมที่ตั้งไว้ให้เปิด ttyUSB0 แล้วดูว่าได้อุปกรณ์ตัวไหน", "สุดท้ายเปลี่ยนไฟล์ตั้งค่าเป็นชื่อใต้ by-id แล้วรันอีกครั้ง ชื่อนี้ผูกกับตัว DMM จึงไม่สลับ"],
    enter(api) {
      API = api; api.chip(null); reset(); CONF = 'tty'; sync(api); cores(api, [0, 0, 0, 0]);
      BMODE = 'usb'; EVN = 0; api.cardB('เหตุการณ์ที่สถานี', 'ตัวอย่าง', api.logTable(['#', 'ทำอะไร', 'ผล', ''], 'กดเสียบหรือถอดอุปกรณ์ทางซ้าย'));
      labCard(api); api.side(labSide());
    },
    async go(api) {
      TDX.x29lab(api);
      const step = async (fn, t) => { fn(); sync(api); labCard(api); api.side(labSide()); api.chip(...I.P(11.5, 4, 3.6), t); await api.sleep(1500); };
      await step(() => { unplug('dmm'); usbEvent(api, 'ถอด DMM', 'kernel เขียน USB disconnect ลง dmesg'); }, 'ถอด DMM');
      await step(() => { plug('scan'); SEEN.push('scan0'); usbEvent(api, 'เสียบสแกนเนอร์', 'ได้ชื่อ /dev/ttyUSB0'); }, 'สแกนเนอร์ได้ ttyUSB0');
      await step(() => { plug('dmm'); usbEvent(api, 'เสียบ DMM', 'ได้ชื่อ /dev/ttyUSB1'); }, 'DMM ได้ ttyUSB1');
      CONF = 'tty'; labCard(api); await labRunProg(api); await api.sleep(800);
      CONF = 'byid'; labCard(api); await labRunProg(api);
      await say(api, 'ls -l /dev/serial/by-id/');
      api.chip(null); api.side(labSide());
    }
  }
});
TDX.x29lab = api => { reset(); CONF = 'tty'; sync(api); cores(api, [0, 0, 0, 0]); BMODE = 'usb'; EVN = 0; api.cardB('เหตุการณ์ที่สถานี', 'ตัวอย่าง', api.logTable(['#', 'ทำอะไร', 'ผล', ''], 'กดเสียบหรือถอดอุปกรณ์ทางซ้าย')); labCard(api); api.side(labSide()); };
}
