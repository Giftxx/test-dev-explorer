/* สรุปก่อนเริ่มงาน เล่ม 2 · หน้า 03 ภาษา SCPI
   Facts: TestBench/handbook/summary2/p03_scpi.py (Keysight E36300 programming guide as cited there)
   Real computation: a small SCPI parser and a simulated three-channel supply. Header matching against the command tree
   (short form = the capital letters, long form, optional [ ] levels), separators and parameters, channel lists (@1,2) (@1:3),
   compound messages with ; and ;: (prefix rule), a FIFO error queue of 20 with -350 overflow, *RST vs *CLS, *OPC?. */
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

/* ================= SCPI simulator (the page's rules) ================= */
const SPEC = s => s.match(/\[?:?[A-Za-z]+\??\]?/g).map(t => { const name = t.replace(/[\[\]:?]/g, ''); return {name, short: name.replace(/[a-z]/g, ''), opt: t.startsWith('[')}; });
const DEFS = [
  {id: 'volt', spec: SPEC('[SOURce:]VOLTage[:LEVel][:IMMediate][:AMPLitude]'), q: 1, arg: 'num', max: 20},
  {id: 'curr', spec: SPEC('[SOURce:]CURRent[:LEVel][:IMMediate][:AMPLitude]'), q: 1, arg: 'num', max: 2},
  {id: 'outp', spec: SPEC('OUTPut[:STATe]'), q: 1, arg: 'bool'},
  {id: 'measv', spec: SPEC('MEASure:VOLTage[:DC]'), q: 2},
  {id: 'measc', spec: SPEC('MEASure:CURRent[:DC]'), q: 2},
  {id: 'err', spec: SPEC('SYSTem:ERRor'), q: 2},
  {id: 'disp', spec: SPEC('DISPlay:TEXT:CLEar'), q: 0}];
const ERRS = {'-103': 'Invalid separator', '-109': 'Missing parameter', '-113': 'Undefined header', '-222': 'Data out of range', '-350': 'Queue overflow'};
const errStr = c => `${c},"${ERRS[c]}"`;
const IDN = 'Keysight Technologies,E36311A,MY...,X.X.X';
function matchSpec(toks, spec) {
  const used = [];
  const m = (i, j) => {
    if (j === spec.length) return i === toks.length;
    const T = (toks[i] || '').toUpperCase();
    if (i < toks.length && (T === spec[j].short.toUpperCase() || T === spec[j].name.toUpperCase())) { used.push([j, i]); if (m(i + 1, j + 1)) return true; used.pop(); }
    return spec[j].opt && m(i, j + 1);
  };
  return m(0, 0) ? used.slice() : null;
}
const findDef = toks => { for (const d of DEFS) { const u = matchSpec(toks, d.spec); if (u) return {d, u}; } return null; };
const longOf = (d, u) => d.spec.map((s, j) => u.some(x => x[0] === j) ? s.name : null).filter(Boolean).join(':');
function splitTop(s) { const out = []; let dep = 0, cur = ''; for (const c of s) { if (c === '(') dep++; if (c === ')') dep--; if (c === ',' && !dep) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }
function chans(s) {
  const m = /^\(@\s*([0-9,:\s]+)\)$/.exec(s.trim()); if (!m) return null;
  const out = [];
  for (const part of m[1].split(',')) {
    const r = part.trim().split(':').map(x => x.trim() === '' ? NaN : +x);
    if (r.length > 2 || r.some(x => !Number.isInteger(x))) return null;
    if (r.some(x => x < 1 || x > 3)) return {range: true};
    if (r.length === 1) out.push(r[0]); else { const [a, b] = r, st = a <= b ? 1 : -1; for (let c = a; c !== b + st; c += st) out.push(c); }
  }
  return out;
}
const fmt = v => { const [mm, ee] = Math.abs(v).toExponential(6).split('e'); return `${v < 0 ? '-' : '+'}${mm}E${+ee < 0 ? '-' : '+'}${String(Math.abs(+ee)).padStart(2, '0')}`; };
const NUMRE = /^[+-]?(\d+\.?\d*|\.\d+)(E[+-]?\d+)?$/i;
const fresh = () => ({ch: [null, {v: 0, i: 0, on: false}, {v: 0, i: 0, on: false}, {v: 0, i: 0, on: false}], q: [], esr: 0});
let ST = fresh();
const qpush = (st, c) => { if (st.q.length < 20) st.q.push(c); else st.q[19] = '-350'; };
/* run one program message; returns [{raw, full, err, reply, note, id, chs}] */
function runLine(st, line) {
  const res = []; let prefix = [];
  for (const piece of line.split(';')) {
    const p = piece.trim(); if (!p) continue;
    const r = {raw: p, full: '', err: null, reply: null, note: ''};
    res.push(r);
    if (p[0] === '*') {
      const h = p.toUpperCase().replace(/\s.*$/, '');
      r.full = h;
      if (h === '*IDN?') r.reply = IDN;
      else if (h === '*RST') { st.ch = fresh().ch; r.note = 'ค่ากลับเป็นค่าเริ่มต้น ทุกช่องปิดไฟ'; }
      else if (h === '*CLS') { st.q = []; st.esr = 0; r.note = 'คิว error ว่างแล้ว'; }
      else if (h === '*OPC?') r.reply = '1';
      else if (h === '*OPC') { st.esr |= 1; }
      else if (h === '*ESR?') { r.reply = String(st.esr); st.esr = 0; }
      else r.err = '-113';
      if (r.err) qpush(st, r.err);
      continue;
    }
    const root = p[0] === ':';
    const m = /^:?([A-Za-z][A-Za-z0-9]*(?::[A-Za-z][A-Za-z0-9]*)*)(\?)?/.exec(p);
    if (!m) { r.err = '-113'; qpush(st, r.err); continue; }
    const rest = p.slice(m[0].length), query = !!m[2];
    const toks = (root ? [] : prefix).concat(m[1].split(':'));
    r.full = toks.join(':') + (query ? '?' : '');
    prefix = toks.slice(0, -1);
    if (rest && !/^\s/.test(rest)) { r.err = '-103'; qpush(st, r.err); continue; }
    const f = findDef(toks);
    if (!f || (query && f.d.q === 0) || (!query && f.d.q === 2)) { r.err = '-113'; qpush(st, r.err); continue; }
    const d = f.d; r.id = d.id; r.full = longOf(d, f.u) + (query ? '?' : '');
    const ps = splitTop(rest.trim());
    const listArg = ps.find(x => x.startsWith('('));
    let cl = [1];
    if (listArg) { const c = chans(listArg); if (!c) { r.note = 'เครื่องจำลองอ่านรายการช่องนี้ไม่ออก'; continue; } if (c.range) { r.err = '-222'; qpush(st, r.err); continue; } cl = c; }
    r.chs = cl;
    const val = ps.find(x => !x.startsWith('('));
    if (d.id === 'err') { r.reply = st.q.length ? errStr(st.q.shift()) : '+0,"No error"'; continue; }
    if (d.id === 'disp') { r.note = 'ล้างข้อความบนจอ'; continue; }
    if (d.id === 'measv' || d.id === 'measc') { r.reply = cl.map(c => fmt(d.id === 'measv' ? (st.ch[c].on ? st.ch[c].v : 0) : 0)).join(','); continue; }
    if (query) {
      if (d.id === 'outp') r.reply = cl.map(c => st.ch[c].on ? '1' : '0').join(',');
      else r.reply = cl.map(c => fmt(st.ch[c][d.id === 'volt' ? 'v' : 'i'])).join(',');
      continue;
    }
    if (val == null) { r.err = '-109'; qpush(st, r.err); continue; }
    if (d.arg === 'bool') {
      const U = val.toUpperCase(), on = U === 'ON' || U === '1' ? true : U === 'OFF' || U === '0' ? false : null;
      if (on == null) { r.note = 'OUTP รับ ON OFF 1 หรือ 0'; continue; }
      cl.forEach(c => { st.ch[c].on = on; });
      continue;
    }
    const U = val.toUpperCase();
    let v = /^MIN(IMUM)?$/.test(U) || /^DEF(AULT)?$/.test(U) ? 0 : /^MAX(IMUM)?$/.test(U) ? d.max : NUMRE.test(val) ? +val : null;
    if (v == null) { r.note = `เครื่องจำลองไม่รู้จักค่า ${val}`; continue; }
    if (v < 0 || v > d.max) { r.err = '-222'; qpush(st, r.err); continue; }
    cl.forEach(c => { st.ch[c][d.id === 'volt' ? 'v' : 'i'] = v; });
  }
  return res;
}

/* ================= scene layout ================= */
let I;
const K = 44, OX = 640, OY = 330, FY = 3, FZ = 3.3, PW = 7.4;
const CP = {x: 12, y: 12, w: 492, lh: 19, n: 14}, IO = {x: 12, y: 326, w: 492, lh: 19, n: 12};
const CAB = [[506, 318], [516, 318], [518, 246], [530, 226], [580, 214], [640, 222], [680, 232]];
const txt = (x, y, s, c, a = 'middle', id = '') => `<text ${id ? `id="${id}"` : ''} class="${c}" transform="translate(${x} ${y}) scale(.02)" text-anchor="${a}">${s}</text>`;

/* front-view bench supply: box with top and side faces, readable display (3 rows), output keys, binding posts */
const PX = 530, PY = 262, PWID = 456, PHT = 236, DX = 36, DY = -26;
function psuSVG(x0, y0) {
  const w = PWID, h = PHT, R = (x, y, ww, hh, c, ex = '') => `<rect class="${c}" x="${x}" y="${y}" width="${ww}" height="${hh}" ${ex}/>`;
  let s = `<polygon class="x3-top" points="${x0},${y0} ${x0 + w},${y0} ${x0 + w + DX},${y0 + DY} ${x0 + DX},${y0 + DY}"/>`;
  s += `<polygon class="x3-side" points="${x0 + w},${y0} ${x0 + w + DX},${y0 + DY} ${x0 + w + DX},${y0 + h + DY} ${x0 + w},${y0 + h}"/>`;
  for (let k = 0; k < 6; k++) s += `<line class="x3-vent" x1="${x0 + w + 8}" y1="${y0 + 40 + k * 26}" x2="${x0 + w + DX - 8}" y2="${y0 + 40 + k * 26 + DY * .7}"/>`;
  s += R(x0, y0, w, h, 'x3-front', 'rx="4"');
  const wx = x0 + 16, wy = y0 + 16;
  s += R(wx, wy, 288, 116, 'x3-win', 'rx="4"');
  for (let c = 1; c <= 3; c++) {
    const y = wy + 34 + (c - 1) * 34;
    s += `<text class="x3-chl" x="${wx + 10}" y="${y - 1}">CH${c}</text><text class="x3-seg" id="x3v${c}" x="${wx + 140}" y="${y}" text-anchor="end">0.000</text><text class="x3-u" x="${wx + 144}" y="${y}">V</text>`;
    s += `<text class="x3-seg" id="x3a${c}" x="${wx + 238}" y="${y}" text-anchor="end">0.000</text><text class="x3-u" x="${wx + 242}" y="${y}">A</text><text class="x3-ost" id="x3st${c}" x="${wx + 282}" y="${y - 1}" text-anchor="end">OFF</text>`;
    s += R(wx + 3, y - 25, 282, 32, 'x3-hl', `id="x3hrow${c}" rx="4"`);
  }
  s += R(wx - 5, wy - 5, 298, 126, 'x3-hl', 'id="x3hdisp" rx="6"');
  s += `<text class="x3-brand" x="${x0 + 322}" y="${y0 + 34}">DC POWER SUPPLY</text><text class="x3-brand" x="${x0 + 322}" y="${y0 + 50}">3 CHANNELS</text>`;
  for (let c = 1; c <= 3; c++) { const x = x0 + 322 + (c - 1) * 42; s += `<circle class="x3-led" id="x3led${c}" cx="${x + 16}" cy="${y0 + 74}" r="5"/>` + R(x, y0 + 84, 32, 24, 'x3-btn', 'rx="3"') + `<text class="x3-pl" x="${x + 16}" y="${y0 + 101}" text-anchor="middle">${c}</text>`; }
  s += `<text class="x3-pl" x="${x0 + 380}" y="${y0 + 126}" text-anchor="middle">OUTPUT ON/OFF</text>` + R(x0 + 314, y0 + 62, 132, 54, 'x3-hl', 'id="x3hout" rx="6"');
  s += R(x0 + 10, y0 + 146, w - 20, 80, 'x3-ctl', 'rx="4"');
  s += R(x0 + 22, y0 + 166, 46, 30, 'x3-btn', 'rx="3"') + `<text class="x3-pl" x="${x0 + 45}" y="${y0 + 214}" text-anchor="middle">POWER</text>`;
  s += `<circle class="x3-kb" cx="${x0 + 110}" cy="${y0 + 186}" r="25"/><circle class="x3-kb" cx="${x0 + 110}" cy="${y0 + 186}" r="14"/><line class="x3-kp" id="x3knob" x1="${x0 + 110}" y1="${y0 + 186}" x2="${x0 + 110}" y2="${y0 + 164}"/>`;
  for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) s += R(x0 + 148 + q * 24, y0 + 164 + r * 26, 19, 19, 'x3-btn', 'rx="3"');
  for (let c = 1; c <= 3; c++) { const x = x0 + 250 + (c - 1) * 66; s += `<text class="x3-pl" x="${x + 13}" y="${y0 + 166}" text-anchor="middle">CH${c}</text><circle class="x3-pr" cx="${x}" cy="${y0 + 190}" r="10"/><circle class="x3-pb" cx="${x + 26}" cy="${y0 + 190}" r="10"/><text class="x3-pl" x="${x}" y="${y0 + 216}" text-anchor="middle">+</text><text class="x3-pl" x="${x + 26}" y="${y0 + 216}" text-anchor="middle">−</text>`; }
  return s;
}
const KWS = new Set(['def', 'for', 'in', 'if', 'return', 'import', 'with', 'as', 'try', 'finally', 'break', 'print', 'range', 'int', 'float']);
function hlPy(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '#') { out += `<tspan class="x3-cm">${E(s.slice(i))}</tspan>`; break; }
    if (c === "'" || c === '"') { const j = s.indexOf(c, i + 1), k = j < 0 ? s.length : j + 1; out += `<tspan class="x3-str">${E(s.slice(i, k))}</tspan>`; i = k; continue; }
    const m = /^[A-Za-z_]+/.exec(s.slice(i));
    if (m) { out += KWS.has(m[0]) ? `<tspan class="x3-kw">${m[0]}</tspan>` : E(m[0]); i += m[0].length; continue; }
    out += E(c); i++;
  }
  return out;
}
/* ---- code panel ---- */
let CODE = [], HL = [];
function codeSet(api, lines, title) {
  CODE = lines; HL = [];
  const t = api.q('#x3ctitle'); if (t) t.textContent = title;
  for (let i = 0; i < CP.n; i++) { const e = api.q('#x3c' + i), n = api.q('#x3n' + i); if (!e) return; e.innerHTML = lines[i] != null ? hlPy(lines[i]) : ''; n.textContent = lines[i] != null ? i + 1 : ''; }
  hl(api, []);
}
function hl(api, lines) {
  HL = lines;
  const b = api.q('#x3hlbar'); if (!b) return;
  if (!lines.length) { b.style.opacity = 0; return; }
  const a = Math.min(...lines), z = Math.max(...lines);
  b.style.opacity = 1; b.setAttribute('y', CP.y + 30 + a * CP.lh - 14); b.setAttribute('height', (z - a + 1) * CP.lh);
}
/* ---- I/O panel ---- */
let IOL = [];
function ioRender(api) {
  for (let i = 0; i < IO.n; i++) { const e = api.q('#x3o' + i); if (!e) return; const l = IOL[i]; e.textContent = l ? l.t : ''; e.setAttribute('class', 'x3-io ' + (l?.c || '')); }
  const c = api.q('#x3cur'); if (c) { const n = Math.min(IOL.length, IO.n - 1); c.setAttribute('y', IO.y + 40 + n * IO.lh - 13); }
}
function ioSet(api, lines) { IOL = lines.slice(-IO.n); ioRender(api); }
function ioPush(api, t, c) { IOL.push({t, c}); if (IOL.length > IO.n) IOL.shift(); ioRender(api); }

/* ---- PSU display and queue ---- */
const f3 = v => v.toFixed(3);
function psuRender(api, st = ST) {
  for (let c = 1; c <= 3; c++) {
    const ch = st.ch[c];
    const v = api.q('#x3v' + c), a = api.q('#x3a' + c), o = api.q('#x3st' + c), led = api.q('#x3led' + c);
    if (!v) return;
    v.textContent = f3(ch.v); a.textContent = f3(ch.on ? 0 : ch.i); o.textContent = ch.on ? 'ON' : 'OFF';
    o.setAttribute('class', 'x3-ost' + (ch.on ? ' on' : '')); led.setAttribute('class', 'x3-led' + (ch.on ? ' on' : ''));
  }
  qRender(api, st);
  bState(api, st);
}
function qRender(api, st = ST) {
  for (let j = 0; j < 6; j++) {
    const g = api.q('#x3qb' + j); if (!g) return;
    const c = st.q[j];
    g.style.opacity = c ? 1 : 0;
    if (c) { g.querySelector('text').textContent = c; g.setAttribute('class', 'x3-qb ' + (c === '-350' ? 'ov' : '')); }
  }
  const n = api.q('#x3qn'); if (n) n.textContent = st.q.length > 6 ? `+${st.q.length - 6}` : '';
  const c = api.q('#x3qc'); if (c) c.textContent = `ในคิว ${st.q.length} / 20`;
}
function bState(api, st = ST) {
  if (S.lab || S.k == null) return;
  api.cardB('สถานะในแหล่งจ่ายตอนนี้', 'อัปเดตเมื่อข้อความไปถึง', `<div class="mes"><table><thead><tr><th>ช่อง</th><th>VOLT</th><th>CURR</th><th>OUTP</th></tr></thead><tbody>${[1, 2, 3].map(c => `<tr><td>${c}</td><td>${f3(st.ch[c].v)} V</td><td>${f3(st.ch[c].i)} A</td><td>${st.ch[c].on ? api.res('ON', 'ok') : api.res('OFF', 'done')}</td></tr>`).join('')}<tr><td>คิว</td><td colspan="3">${st.q.length ? st.q.map(c => api.res(c, 'bad')).join(' ') : api.res('ว่าง', 'ok')}</td></tr></tbody></table></div>`);
}
const S = {k: 0, lab: false};

/* ---- packets on the cable ---- */
function pill(api, id, s, cls) {
  const g = api.q('#' + id); if (!g) return 0;
  const t = g.querySelector('text'); t.textContent = s;
  const w = Math.max(40, t.getComputedTextLength() + 20);
  g.querySelector('rect').setAttribute('width', w); g.setAttribute('class', 'x3-pk ' + cls); g.dataset.w = w;
  return w;
}
const placeAt = (g, [x, y], o = 1) => { const w = +g.dataset.w || 60; g.setAttribute('transform', `translate(${(x - w / 2).toFixed(1)},${(y - 13).toFixed(1)})`); g.style.opacity = o; };
async function travel(api, id, pts, ms) {
  const g = api.q('#' + id); if (!g) return;
  await api.tween(ms, (e, k) => placeAt(g, ptAt(pts, k), k > .9 ? (1 - k) * 10 : Math.min(1, k * 8)));
  g.style.opacity = 0;
}
const BACK = CAB.slice().reverse();
/* error ball drops from the PSU into the small queue tube */
async function dropBall(api, code) {
  const g = api.q('#x3fall'); if (!g) return;
  g.querySelector('text').textContent = code;
  const n = Math.min(ST.q.length, 6) - 1, end = [853 + Math.max(0, n) * 31, 566], st = [680, 330];
  await api.tween(650, (e, k) => { const x = st[0] + (end[0] - st[0]) * e, y = st[1] + (end[1] - st[1]) * k * k; g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); g.style.opacity = 1; });
  g.style.opacity = 0;
}

/* ---- the transmit loop: cues queue transmissions, play() runs them, then replays the last one ---- */
const M = {q: [], cur: null, walk: null, busy: false};
const tx = (line, hlines, opt = {}) => ({line, hlines, ...opt});
async function xmit(api, t, first) {
  const isQ = /\?/.test(t.line.replace(/\(.*\)/g, ''));
  if (first) { hl(api, t.hlines || []); ioPush(api, '>> ' + t.line, 's'); }
  pill(api, 'x3pk', t.line, 's');
  if (t.walk) fire(walk(api, t.walk, t.skip || []));
  await travel(api, 'x3pk', CAB, 760);
  let res = t.res;
  if (first) {
    res = t.res = runLine(ST, t.line);
    psuRender(api);
    flash(api, '#x3hdisp');
    const errs = res.filter(r => r.err);
    for (const r of errs) { chipPsu(api, `เครื่องไม่รู้จัก ${r.raw.slice(0, 26)} จึงเก็บ ${r.err} ไว้ในคิว`, 'bad'); await dropBall(api, r.err); qRender(api); }
    if (!errs.length && t.chip) chipPsu(api, t.chip, t.chipc || '');
    if (t.after) t.after(api, res);
  }
  if (t.wait) { chipPsu(api, 'เครื่องกำลังทำงาน โปรแกรมรอคำตอบอยู่', 'may'); await pulse(api, t.wait); }
  const replies = (res || []).filter(r => r.reply != null).map(r => r.reply);
  if (replies.length) {
    const s = replies.join(';');
    pill(api, 'x3rp', s.length > 46 ? s.slice(0, 44) + '…' : s, 'r');
    await travel(api, 'x3rp', BACK, 760);
    if (first) { ioPush(api, '<< ' + s, 'r'); if (t.onReply) t.onReply(api, s); }
  } else if (first && isQ) { ioPush(api, '   (ไม่มีคำตอบกลับมา)', 'n'); }
  await idle(api, 420);
}
async function pulse(api, ms) { const h = api.q('#x3hdisp'); await api.tween(ms, (e, k) => { h.style.opacity = .35 + .65 * Math.abs(Math.sin(k * 9)); }); h.style.opacity = ''; }
async function idle(api, ms) {
  const c = api.q('#x3cur'), d = api.q('#x3flow'), balls = api.qa('.x3-qb circle');
  await api.tween(ms, () => {
    const t = performance.now();
    if (c) c.style.opacity = Math.sin(t / 160) > 0 ? 1 : 0;
    if (d) d.style.strokeDashoffset = (-(t / 22) % 40).toFixed(1);
    balls.forEach((b, j) => b.setAttribute('r', (14 + .8 * Math.sin(t / 180 + j)).toFixed(2)));
  });
}
async function loopStep(api) {
  if (M.q.length) { M.cur = M.q.shift(); await xmit(api, M.cur, true); }
  else if (M.cur && !M.cur.once) await xmit(api, M.cur, false);
  else if (M.walk) await walk(api, M.walk, []);
  else await idle(api, 900);
}
const flash = (api, sel) => { const e = api.q(sel); if (!e) return; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 700); };
const hp = (api, ids) => api.qa('.x3-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipPsu = (api, t, c) => api.chip(620, 216, t, c);

/* ---- right-top flat diagrams ---- */
const TREE = {
  root: [524, 92, 42, 'ราก'], sys: [578, 26, 80, 'SYSTem'], sour: [578, 92, 80, '[SOURce]', 1], meas: [578, 158, 80, 'MEASure'],
  err: [670, 26, 74, 'ERRor?'], volt: [670, 74, 74, 'VOLTage'], curr: [670, 116, 74, 'CURRent'], mvolt: [670, 158, 80, 'VOLTage?'],
  lev: [754, 74, 72, '[LEVel]', 1], imm: [834, 74, 94, '[IMMediate]', 1], ampl: [934, 74, 92, '[AMPLitude]', 1]};
const TEDGE = [['root', 'sys'], ['root', 'sour'], ['root', 'meas'], ['sys', 'err'], ['sour', 'volt'], ['sour', 'curr'], ['meas', 'mvolt'], ['volt', 'lev'], ['lev', 'imm'], ['imm', 'ampl']];
const tc = (n, side) => { const [x, y, w] = TREE[n]; return [side ? x + w : x, y + 14]; };
async function walk(api, ids, skip) {
  api.qa('.x3-tn').forEach(e => e.classList.remove('on', 'skip'));
  const dot = api.q('#x3wdot');
  for (let i = 0; i < ids.length; i++) {
    const n = ids[i], el = api.q('#x3tn-' + n);
    if (i) {
      const a = tc(ids[i - 1], 1), b = tc(n, 0);
      await api.tween(260, (e) => { dot.setAttribute('cx', a[0] + (b[0] - a[0]) * e); dot.setAttribute('cy', a[1] + (b[1] - a[1]) * e); dot.style.opacity = 1; });
    }
    el?.classList.add(skip.includes(n) ? 'skip' : 'on');
    await api.sleep(120);
  }
  dot.style.opacity = 0;
}
function treeReset(api) { api.qa('.x3-tn').forEach(e => e.classList.remove('on', 'skip')); }
function diag(api, k) { for (let j = 0; j < 4; j++) { const g = api.q('#x3d' + j); if (g) g.style.display = j === k ? '' : 'none'; } }
/* d1: one command split into parts + channel boxes */
function d1Show(api, cmd, cl) {
  const g = api.q('#x3d1cmd'); if (!g) return;
  const m = /^([^\s(?]+\??)(\s*)([^,(]*)(,?\s*)(\(.*\))?$/.exec(cmd) || [cmd, cmd, '', '', '', ''];
  g.innerHTML = `<tspan class="x3-d1h">${E(m[1])}</tspan><tspan class="x3-d1s">${m[2] ? '␣' : ''}</tspan><tspan class="x3-d1v">${E(m[3].trim())}</tspan><tspan class="x3-d1c">${E((m[4] || '').trim())}</tspan><tspan class="x3-d1l">${E(m[5] || '')}</tspan>`;
  for (let c = 1; c <= 3; c++) api.q('#x3d1ch' + c)?.setAttribute('class', 'x3-chb' + (cl && cl.includes(c) ? ' on' : ''));
  const o = api.q('#x3d1ord'); if (o) o.textContent = cl ? 'ลำดับในรายการ ' + cl.join(' แล้ว ') : '';
}
/* d2: compound message resolved */
function d2Show(api, line) {
  const g = api.q('#x3d2'); if (!g) return;
  const res = runLine(clone(ST), line);
  api.q('#x3d2line').textContent = line;
  for (let j = 0; j < 3; j++) {
    const r = res[j], t = api.q('#x3d2r' + j), b = api.q('#x3d2b' + j);
    t.textContent = r ? `${r.full} ${r.raw.replace(/^:?[^\s]+\s*/, '')}` : '';
    b.textContent = r ? (r.err ? r.err + ' หาไม่เจอ' : 'ทำได้') : '';
    b.setAttribute('class', 'x3-d2b ' + (r ? (r.err ? 'bad' : 'ok') : ''));
    api.q('#x3d2n' + j).style.opacity = r ? 1 : 0;
  }
}
const clone = st => JSON.parse(JSON.stringify(st));
/* d3: 20-slot queue grid */
let G20 = [];
function d3Render(api) {
  for (let j = 0; j < 20; j++) {
    const c = G20[j], r = api.q('#x3g' + j), t = api.q('#x3gt' + j); if (!r) return;
    r.setAttribute('class', 'x3-gs' + (c ? (c === '-350' ? ' ov' : ' on') : ''));
    t.textContent = c || ''; t.setAttribute('class', 'x3-gt' + (c === '-350' ? ' ov' : ''));
  }
  const n = api.q('#x3gn'); if (n) n.textContent = `ส่งคำสั่งผิดไปแล้ว ${G20.sent || 0} ครั้ง ในคิวมี ${G20.length} ตัว`;
}

/* ================= step content ================= */
const CODES = [
  ['import pyvisa', 'rm = pyvisa.ResourceManager()', "inst = rm.open_resource('USB0::...::INSTR')", '# คู่มือ: [SOURce:]VOLTage[:LEVel][:IMMediate]', '#        [:AMPLitude] <ค่า>',
    "inst.write('SOUR:VOLT:LEV:IMM:AMPL 1.8')", "inst.write('VOLT 3.3')      # ข้ามชั้นใน [ ]", "inst.write('VOLTAGE 5')     # คำเต็มก็ได้", "inst.write('volt 2.5')      # ตัวเล็กก็ได้",
    "inst.write('VOL 12')        # ผิด", "inst.write('VOLTA 12')      # ผิด"],
  ['# ค่าอยู่หลังเว้นวรรค 1 ที หลายค่าคั่นด้วย ,', "inst.write('VOLT 3.3,(@1)')", "inst.write('VOLT 5,(@2,3)')    # , ทีละช่อง", "inst.write('CURR 0.5,(@1:3)')  # : เป็นช่วง", '',
    '# ต่อ ? ท้ายคำสั่ง = ถามค่ากลับ', "print(inst.query('VOLT? (@1:3)'))", '', '# ลืมเว้นวรรคก่อน (@', "print(inst.query('VOLT?(@1)'))", '', '# คู่มือ: CURRent <current>|MINimum|MAXimum'],
  ['# ; = คำสั่งถัดไปอยู่กลุ่มเดิม', "inst.write('SOUR:VOLT 3.3;CURR 0.5')", '#   = SOUR:VOLT 3.3 และ SOUR:CURR 0.5', '', '# ;: = กลับไปเริ่มที่ราก', "inst.write('DISP:TEXT:CLE;:SOUR:CURR 0.2')", '',
    '# ลืม : หลัง ;', "inst.write('DISP:TEXT:CLE;SOUR:CURR 0.2')", '#   เครื่องหา DISP:TEXT:SOUR:CURR ไม่เจอ', '', '# แบบที่ใช้บ่อย', "inst.write('VOLT 3.3,(@1);:CURR 0.5,(@1)')"],
  ['def read_errors(inst):', '    errs = []', '    for _ in range(25):  # กันวนไม่จบ', "        e = inst.query('SYST:ERR?').strip()", "        if int(e.split(',')[0]) == 0:", '            break        # +0 = หมดคิว', '        errs.append(e)', '    return errs', '',
    "inst.write('*CLS')           # เริ่มจากคิวว่าง", "inst.write('VOLT 3.3,(@1);:CURR 0.5,(@1)')", 'print(read_errors(inst))     # [] = ผ่านหมด', "inst.write('*RST')", "print(inst.query('*OPC?'))   # 1 เมื่อเสร็จ"]];
const TITLES = ['PC: scpi_tree.py', 'PC: scpi_param.py', 'PC: scpi_semi.py', 'PC: scpi_errors.py'];
/* transmissions each step really sends (also used to rebuild the state for before()) */
const SENT = [
  ['SOUR:VOLT:LEV:IMM:AMPL 1.8', 'VOLT 3.3', 'VOLTAGE 5', 'volt 2.5', 'VOL 12', 'VOLTA 12'],
  ['VOLT 3.3,(@1)', 'VOLT 5,(@2,3)', 'CURR 0.5,(@1:3)', 'VOLT? (@1:3)', 'VOLT?(@1)'],
  ['SOUR:VOLT 3.3;CURR 0.5', 'DISP:TEXT:CLE;:SOUR:CURR 0.2', 'DISP:TEXT:CLE;SOUR:CURR 0.2', 'VOLT 3.3,(@1);:CURR 0.5,(@1)'],
  []];
function stateAt(k) { const st = fresh(); for (let j = 0; j < k; j++) SENT[j].forEach(l => runLine(st, l)); return st; }

/* ---- cues ---- */
const W_FULL = ['root', 'sour', 'volt', 'lev', 'imm', 'ampl'];
const CUE = [
  [a => { hl(a, [2]); M.walk = null; chipPsu(a, 'สาย USB จาก PC ไปที่แหล่งจ่าย ข้อความวิ่งผ่านสายนี้'); hp(a, ['x3hcab']); a.pan(500); fire(flowCable(a)); },
   a => { hl(a, [3, 4]); hp(a, ['x3htree']); M.walk = ['root', 'sys', 'sour', 'meas']; a.pan(780); a.chip(560, 214, 'ต้นไม้คำสั่ง เริ่มที่ราก แล้วแตกกิ่ง'); },
   a => { M.walk = null; hp(a, []); M.q.push(tx('SOUR:VOLT:LEV:IMM:AMPL 1.8', [5], {walk: W_FULL, chip: 'ไล่ครบทุกชั้น ช่อง 1 ตั้งเป็น 1.800 V'})); },
   a => { M.q.push(tx('VOLT 3.3', [6], {walk: W_FULL, skip: ['sour', 'lev', 'imm', 'ampl'], chip: 'กรอบประข้ามได้ ปลายกิ่งเดียวกัน ได้ 3.300 V'})); hp(a, ['x3hrow1']); a.pan(760); },
   a => { M.q.push(tx('VOLTAGE 5', [7], {walk: W_FULL, skip: ['sour', 'lev', 'imm', 'ampl'], chip: 'คำเต็ม VOLTAGE ใช้ได้'}), tx('volt 2.5', [8], {walk: W_FULL, skip: ['sour', 'lev', 'imm', 'ampl'], chip: 'ตัวเล็ก volt ก็ใช้ได้'})); },
   a => { M.q.push(tx('VOL 12', [9]), tx('VOLTA 12', [10], {once: true})); hp(a, ['x3hrow1', 'x3hq']); },
   a => { hl(a, [6, 7, 8]); hp(a, []); M.walk = W_FULL; a.chip(560, 214, 'ส่งได้แค่ตัวย่อตรงตัว หรือคำเต็ม'); }],
  [a => { hl(a, [0, 1]); d1Show(a, 'VOLT 3.3,(@1)', [1]); M.q.push(tx('VOLT 3.3,(@1)', [1], {chip: 'เว้นวรรค แล้วค่า แล้วจุลภาค แล้วรายการช่อง'})); a.pan(500); },
   a => { d1Show(a, 'VOLT 3.3,(@1)', [1]); hp(a, ['x3hrow1', 'x3hd1']); a.pan(760); a.chip(560, 214, '(@1) แปลว่าช่อง 1'); },
   a => { d1Show(a, 'VOLT 5,(@2,3)', [2, 3]); hp(a, ['x3hrow2', 'x3hrow3']); M.q.push(tx('VOLT 5,(@2,3)', [2], {chip: '(@2,3) เลือกช่อง 2 และช่อง 3'})); },
   a => { d1Show(a, 'CURR 0.5,(@1:3)', [1, 2, 3]); hp(a, ['x3hrow1', 'x3hrow2', 'x3hrow3']); M.q.push(tx('CURR 0.5,(@1:3)', [3], {chip: '(@1:3) ตั้งแต่ช่อง 1 ถึงช่อง 3'})); },
   a => { d1Show(a, 'VOLT? (@1:3)', [1, 2, 3]); hp(a, ['x3hio']); M.q.push(tx('VOLT? (@1:3)', [5, 6], {chip: 'ถามค่ากลับ ได้สามค่าเรียงตามรายการ'})); a.pan(250); },
   a => { d1Show(a, 'VOLT?(@1)', null); hp(a, ['x3hq']); M.q.push(tx('VOLT?(@1)', [8, 9], {once: true})); },
   a => { hl(a, [11]); hp(a, ['x3hsyn']); a.pan(780); a.chip(560, 214, '< > ใส่ค่าเอง  | เลือกอย่างหนึ่ง'); },
   a => { hl(a, [1, 2, 3]); hp(a, []); d1Show(a, 'VOLT 3.3,(@1)', [1]); a.chip(560, 214, 'เว้นวรรค 1 ทีก่อนค่าและก่อนรายการช่องเสมอ'); }],
  [a => { hl(a, [0]); d2Show(a, 'SOUR:VOLT 3.3;CURR 0.5'); hp(a, ['x3hd2']); a.pan(780); a.chip(560, 214, 'หลายคำสั่งในข้อความเดียว คั่นด้วย ;'); },
   a => { hl(a, [1]); d2Show(a, 'SOUR:VOLT 3.3;CURR 0.5'); M.q.push(tx('SOUR:VOLT 3.3;CURR 0.5', [1], {chip: 'CURR อยู่ใต้ SOUR เหมือนคำสั่งก่อนหน้า'})); },
   a => { hl(a, [1, 2]); hp(a, ['x3hd2', 'x3hrow1']); a.chip(560, 214, 'แยกได้สองคำสั่งเต็ม'); },
   a => { hl(a, [4, 5]); d2Show(a, 'DISP:TEXT:CLE;:SOUR:CURR 0.2'); M.q.push(tx('DISP:TEXT:CLE;:SOUR:CURR 0.2', [5], {chip: ';: กลับไปเริ่มที่ราก แล้วตั้งกระแส 0.2 A'})); },
   a => { hl(a, [7, 8, 9]); d2Show(a, 'DISP:TEXT:CLE;SOUR:CURR 0.2'); hp(a, ['x3hd2', 'x3hq']); M.q.push(tx('DISP:TEXT:CLE;SOUR:CURR 0.2', [8], {once: true})); },
   a => { hl(a, [11, 12]); d2Show(a, 'VOLT 3.3,(@1);:CURR 0.5,(@1)'); hp(a, ['x3hrow1']); M.q.push(tx('VOLT 3.3,(@1);:CURR 0.5,(@1)', [12], {chip: 'ตั้งแรงดันและขีดจำกัดกระแสของช่อง 1 ในข้อความเดียว'})); },
   a => { hp(a, []); a.chip(560, 214, '; อยู่กลุ่มเดิม  ;: กลับไปเริ่มที่ราก'); }],
  [a => { hl(a, []); hp(a, ['x3hq']); a.pan(900); chipPsu(a, `มี error ค้างในคิว ${ST.q.length} ตัว เครื่องไม่ได้บอกใคร`, 'may'); },
   a => { hl(a, [3]); hp(a, ['x3hq']); const n = ST.q.length; for (let j = 0; j < Math.max(1, n); j++) M.q.push(tx('SYST:ERR?', [3], {once: j < n - 1})); },
   a => { hl(a, [4, 5]); M.q.push(tx('SYST:ERR?', [3, 4, 5], {chip: 'คิวว่าง ตอบ +0 No error แล้วออกจากลูป'})); },
   a => { hl(a, []); hp(a, ['x3hd3']); a.pan(780); fire(fillGrid(a)); },
   a => { hl(a, [9]); hp(a, ['x3hq']); M.q.push(tx('VOL 1', [], {once: true}), tx('*RST', [12], {once: true, chip: '*RST ไม่ล้างคิว ลูกบอลยังอยู่', chipc: 'may'}), tx('*CLS', [9], {chip: '*CLS ล้างคิวแล้ว'})); },
   a => { hl(a, [12, 13]); hp(a, ['x3hdisp']); M.q.push(tx('*RST', [12], {once: true}), tx('*OPC?', [13], {wait: 1400, chip: 'ตอบ 1 เมื่อคำสั่งก่อนหน้าทำเสร็จ'})); },
   a => { hl(a, []); M.q.push(tx('VOL 3.3', [], {once: true}), tx('MEAS:VOLT? (@1)', [], {chip: 'ผลวัดยังออกมา ทั้งที่คำสั่งก่อนหน้าผิด', chipc: 'bad'})); a.pan(500); },
   a => { hl(a, [9, 10, 11]); hp(a, ['x3hq']); M.q.push(tx('*CLS', [9], {once: true}), tx('VOLT 3.3,(@1);:CURR 0.5,(@1)', [10], {once: true}), tx('SYST:ERR?', [11], {chip: 'อ่านจนเจอ +0 ทุกครั้ง'})); }]];
async function flowCable(api) { pill(api, 'x3pk', '...', 's'); await travel(api, 'x3pk', CAB, 900); }
async function fillGrid(api) {
  G20 = []; G20.sent = 0; d3Render(api);
  for (let n = 0; n < 25; n++) {
    G20.sent = n + 1; if (G20.length < 20) G20.push(['-113', '-222', '-109', '-103'][n % 4]); else G20[19] = '-350';
    d3Render(api); await api.sleep(n < 19 ? 150 : 420);
  }
  api.chip(560, 214, 'เกิน 20 ตัว ตัวสุดท้ายกลายเป็น -350 Queue overflow', 'bad');
}

/* ================= cards ================= */
let hdr = 'VOLT';
function cardTree(api) {
  const toks = hdr.trim().replace(/^:/, '').replace(/\?$/, '').split(':').filter(Boolean), f = toks.length ? findDef(toks) : null;
  let why = '', c = 'bad', path = '';
  if (f) {
    c = 'ok';
    path = f.d.spec.map((s, j) => { const u = f.u.find(x => x[0] === j); return u ? `<b>${E(toks[u[1]])}</b> = ${E(s.name)}${toks[u[1]].toUpperCase() === s.short.toUpperCase() ? ' (ตัวย่อ)' : ' (คำเต็ม)'}` : `<s>${E(s.name)}</s> ข้าม`; }).join('<br>');
    why = `ถึงปลายกิ่ง ${E(longOf(f.d, f.u))}`;
  } else {
    const bad = toks.map(t => { const T = t.toUpperCase(); for (const d of DEFS) for (const s of d.spec) { if (T === s.short.toUpperCase() || T === s.name.toUpperCase()) return null; } for (const d of DEFS) for (const s of d.spec) { if (s.name.toUpperCase().startsWith(T) || T.startsWith(s.short.toUpperCase())) return `${E(t)} ไม่ใช่ตัวย่อ ${s.short} และไม่ใช่คำเต็ม ${s.name.toUpperCase()}`; } return `ไม่มีคำว่า ${E(t)} ในต้นไม้นี้`; }).filter(Boolean);
    why = bad.length ? bad.join('<br>') : 'แต่ละคำถูก แต่เรียงชั้นแล้วไม่ตรงกิ่งไหนในต้นไม้';
  }
  const ex = ['VOLT', 'VOLTAGE', 'volt', 'SOUR:VOLT:LEV', 'VOL', 'VOLTA', 'CURREN', 'SYST:ERR'];
  api.cardA('ตรวจชื่อคำสั่งกับต้นไม้', 'พิมพ์ชื่อคำสั่งดู', `<div class="x3-in"><input id="x3hin" value="${E(hdr)}" autocomplete="off" spellcheck="false" aria-label="ชื่อคำสั่ง"></div>
   <div class="defs" style="padding-top:0">${ex.map(x => `<button data-x="${E(x)}" aria-pressed="${x === hdr}">${E(x)}</button>`).join('')}</div>
   <p class="defnote">${api.res(f ? 'เครื่องรู้จัก' : 'เครื่องไม่รู้จัก ได้ -113', c)} ${why}${f ? `<br><span class="x3-path">${path}</span>` : ''}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x3hin') return; hdr = e.target.value; const pos = e.target.selectionStart; cardTree(api); const el = document.getElementById('x3hin'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; hdr = b.dataset.x; cardTree(api); };
  if (f) { const ids = ['root'].concat(f.d.spec.map((s, j) => TREEID[f.d.id]?.[j]).filter(Boolean)); const skip = f.d.spec.map((s, j) => f.u.some(x => x[0] === j) ? null : TREEID[f.d.id]?.[j]).filter(Boolean); treeMark(api, ids, skip); } else treeReset(api);
}
const TREEID = {volt: ['sour', 'volt', 'lev', 'imm', 'ampl'], curr: ['sour', 'curr'], err: ['sys', 'err'], measv: ['meas', 'mvolt']};
function treeMark(api, ids, skip) { treeReset(api); ids.forEach(n => api.q('#x3tn-' + n)?.classList.add(skip.includes(n) ? 'skip' : 'on')); }
let cl = '(@1:3)', sp = true;
function cardChan(api) {
  const c = chans(cl), cmd = `VOLT?${sp ? ' ' : ''}${cl}`, st = stateAt(2), r = runLine(clone(st), cmd)[0];
  const okList = Array.isArray(c);
  api.cardA('รายการช่องและการถามค่า', 'แก้รายการช่องได้', `<div class="x3-in"><input id="x3clin" value="${E(cl)}" autocomplete="off" spellcheck="false" aria-label="รายการช่อง"></div>
   <div class="defs" style="padding-top:0">${['(@1)', '(@1,2)', '(@1:3)', '(@3,1)', '(@2:3)', '(@4)'].map(x => `<button data-c="${x}" aria-pressed="${x === cl}">${x}</button>`).join('')}<button data-sp="1" aria-pressed="${sp}">${sp ? 'มีเว้นวรรคก่อน (@' : 'ไม่มีเว้นวรรค'}</button></div>
   <div class="x3-chs">${[1, 2, 3].map(n => `<span class="${okList && c.includes(n) ? 'on' : ''}">CH${n}</span>`).join('')}</div>
   <p class="defnote"><code>${E(cmd)}</code><br>${r.err ? `${api.res(r.err, 'bad')} ${E(ERRS[r.err])} ${r.err === '-103' ? 'เพราะไม่มีเว้นวรรคก่อนรายการช่อง' : 'เพราะเครื่องนี้มีแค่ช่อง 1 ถึง 3'}` : !okList ? 'เขียนรายการช่องให้ขึ้นต้นด้วย (@ และปิดด้วย )' : `${api.res('ตอบ', 'ok')} <code>${E(r.reply)}</code><br>เรียงตามลำดับ ${c.map(n => 'ช่อง ' + n).join(' แล้ว ')} (ค่าเป็นตัวอย่าง)`}</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x3clin') return; cl = e.target.value; const pos = e.target.selectionStart; cardChan(api); const el = document.getElementById('x3clin'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-c],[data-sp]'); if (!b) return; if (b.dataset.sp) sp = !sp; else cl = b.dataset.c; cardChan(api); };
  d1Show(api, cmd, okList ? c : null);
}
let semi = 'SOUR:VOLT MIN;CURR MAX';
function cardSemi(api) {
  const res = runLine(clone(stateAt(2)), semi);
  api.cardA('แยกข้อความที่มี ; ออกเป็นคำสั่งเต็ม', 'พิมพ์แก้ได้', `<div class="x3-in"><input id="x3sin" value="${E(semi)}" autocomplete="off" spellcheck="false" aria-label="ข้อความ SCPI"></div>
   <div class="defs" style="padding-top:0">${['SOUR:VOLT MIN;CURR MAX', 'DISP:TEXT:CLE;:SOUR:CURR MIN', 'DISP:TEXT:CLE;SOUR:CURR MIN', 'VOLT 3.3,(@1);:CURR 0.5,(@1)'].map(x => `<button data-s="${E(x)}" aria-pressed="${x === semi}">${E(x)}</button>`).join('')}</div>
   <div class="mes"><table><thead><tr><th>#</th><th>ส่วนที่พิมพ์</th><th>เครื่องอ่านเป็น</th><th>ผล</th></tr></thead><tbody>${res.map((r, i) => `<tr><td>${i + 1}</td><td><code>${E(r.raw)}</code></td><td><code>${E(r.full)}</code></td><td>${r.err ? api.res(r.err, 'bad') : r.note && !r.id && r.raw[0] !== '*' ? api.res('?', 'may') : api.res('ทำได้', 'ok')}</td></tr>`).join('') || '<tr class="empty"><td colspan="4">ยังไม่มีคำสั่ง</td></tr>'}</tbody></table></div>
   <p class="defnote">หลัง <code>;</code> เครื่องเติมชั้นบนของคำสั่งก่อนหน้าให้เอง ส่วน <code>;:</code> เริ่มที่รากใหม่</p>`);
  api.A.oninput = e => { if (e.target.id !== 'x3sin') return; semi = e.target.value; const pos = e.target.selectionStart; cardSemi(api); const el = document.getElementById('x3sin'); el.focus(); el.setSelectionRange(pos, pos); };
  api.A.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; semi = b.dataset.s; cardSemi(api); };
  d2Show(api, semi);
}
let qLast = '';
function cardQueue(api) {
  api.cardA('คิว error ในแหล่งจ่าย', 'กดส่งแล้วดูคิว', `<div class="defs">${[['bad', 'ส่ง VOL 3.3 (ผิด)'], ['bad25', 'ส่งผิด 25 ครั้ง'], ['err', 'SYST:ERR?'], ['rst', '*RST'], ['cls', '*CLS'], ['all', 'read_errors()']].map(([k, t]) => `<button data-q="${k}">${t}</button>`).join('')}</div>
   <div class="x3-qv">${ST.q.length ? ST.q.map((c, i) => `<span class="${c === '-350' ? 'ov' : ''}">${i + 1}. ${c}</span>`).join('') : '<em>คิวว่าง</em>'}</div>
   <p class="defnote">ในคิว <b>${ST.q.length}</b> จาก 20 ตัว ${qLast ? '<br>' + qLast : ''}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const k = b.dataset.q, send = l => { const r = runLine(ST, l); ioPush(api, '>> ' + l, 's'); r.filter(x => x.reply != null).forEach(x => ioPush(api, '<< ' + x.reply, 'r')); return r; };
    if (k === 'bad') { send('VOL 3.3'); qLast = 'เครื่องไม่ตอบอะไรกลับมา แต่เก็บ -113 ไว้ในคิว'; }
    if (k === 'bad25') { for (let n = 0; n < 25; n++) runLine(ST, 'VOL 3.3'); ioPush(api, '>> VOL 3.3   (25 ครั้ง)', 's'); qLast = 'คิวเก็บได้ 20 ตัว ตัวที่ 20 กลายเป็น -350 Queue overflow'; }
    if (k === 'err') { const r = send('SYST:ERR?')[0]; qLast = `ได้ <code>${E(r.reply)}</code> ตัวที่เกิดก่อนออกก่อน และหายจากคิว`; }
    if (k === 'rst') { send('*RST'); qLast = ST.q.length ? '*RST กลับค่าเริ่มต้นและปิดไฟ แต่ <b>error ยังอยู่ในคิว</b>' : '*RST กลับค่าเริ่มต้นและปิดไฟ'; }
    if (k === 'cls') { send('*CLS'); qLast = '*CLS ล้างคิวแล้ว'; }
    if (k === 'all') { const got = []; for (let n = 0; n < 25; n++) { const r = send('SYST:ERR?')[0].reply; if (+r.split(',')[0] === 0) break; got.push(r); } qLast = `read_errors() คืน ${got.length ? got.length + ' ตัว' : '[] แปลว่าทุกคำสั่งผ่าน'}`; }
    psuRender(api); cardQueue(api);
  };
}
const CARDS = [cardTree, cardChan, cardSemi, cardQueue];

/* ================= lab ================= */
let LB = {line: 'VOLT 3.3,(@1)', log: [], did: {}, last: null};
function labCheck() {
  const ch = ST.ch[1], d = LB.did;
  return [
    [Math.abs(ch.v - 3.3) < 1e-9, 'ช่อง 1 ตั้งเป็น 3.3 V'],
    [!!d.limitFirst, 'ตั้งขีดจำกัดกระแส 0.5 A ก่อนเปิดไฟ'],
    [ch.on, 'เปิดไฟช่อง 1'],
    [!!d.cleanAfter, 'อ่าน SYST:ERR? จนได้ +0 หลังคำสั่งสุดท้าย']];
}
function labCard(api) {
  api.cardA('พิมพ์ข้อความ SCPI แล้วส่ง', 'write หรือ query', `<div class="x3-in"><input id="x3lin" value="${E(LB.line)}" autocomplete="off" spellcheck="false" aria-label="ข้อความ SCPI"></div>
   <div class="defs" style="padding-top:0"><button data-l="w">inst.write()</button><button data-l="q">inst.query()</button></div>
   <div class="defs" style="padding-top:0">${['VOLT 3.3,(@1)', 'CURR 0.5,(@1)', 'OUTP ON,(@1)', 'SYST:ERR?', 'VOL 3.3', 'VOLT?(@1)', 'VOLT 50', '*RST', '*CLS'].map(x => `<button data-p="${E(x)}">${E(x)}</button>`).join('')}</div>
   <p class="defnote">${LB.last ? LB.last : 'เครื่องจำลองนี้รับแรงดัน 0 ถึง 20 V และกระแส 0 ถึง 2 A ทุกช่อง ถ้าไม่ใส่รายการช่องจะใช้ช่อง 1 (ตัวอย่าง)'}</p>`);
  api.A.oninput = e => { if (e.target.id === 'x3lin') LB.line = e.target.value; };
  api.A.onclick = e => {
    const p = e.target.closest('[data-p]'); if (p) { LB.line = p.dataset.p; labCard(api); return; }
    const l = e.target.closest('[data-l]'); if (l) fire(labSend(api, l.dataset.l === 'q'));
  };
  api.A.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'x3lin') { e.preventDefault(); fire(labSend(api, /\?/.test(LB.line))); } };
}
async function labSend(api, asQuery) {
  if (LB.busy || !LB.line.trim()) return; LB.busy = true;
  const line = LB.line.trim();
  try {
    const before = clone(ST);
    const t = tx(line, []);
    await xmit(api, t, true);
    const res = t.res, errs = res.filter(r => r.err), reps = res.filter(r => r.reply != null);
    if (/^(SOUR(CE)?:)?CURR/i.test(line.replace(/^:/, '')) && Math.abs(ST.ch[1].i - .5) < 1e-9 && !ST.ch[1].on) LB.did.limitFirst = true;
    if (ST.ch[1].on && !before.ch[1].on && !LB.did.limitFirst) LB.did.onEarly = true;
    if (ST.ch[1].on && !before.ch[1].on) LB.did.cleanAfter = false;
    if (errs.length || (!reps.length && !/ERR/i.test(line))) LB.did.cleanAfter = false;
    if (/SYST(EM)?:ERR(OR)?\?/i.test(line) && reps[0] && +reps[0].reply.split(',')[0] === 0 && ST.ch[1].on) LB.did.cleanAfter = true;
    LB.last = errs.length ? `${api.res(errs[0].err, 'bad')} ${E(ERRS[errs[0].err])} เครื่องไม่ฟ้อง ต้องถาม SYST:ERR? เองจึงจะรู้` :
      reps.length ? (asQuery ? `${api.res('ได้คำตอบ', 'ok')} <code>${E(reps.map(r => r.reply).join(';'))}</code>` : `${api.res('ควรแก้', 'may')} คำสั่งนี้มีคำตอบ ควรใช้ inst.query() ไม่งั้นคำตอบค้างรอให้ read()`) :
      asQuery ? `${api.res('ควรแก้', 'may')} คำสั่งนี้ไม่มีคำตอบกลับ ถ้าใช้ query() โปรแกรมจะรออยู่จนหมดเวลา` : res.find(r => r.note) ? `${api.res('ไม่ได้ทำ', 'may')} ${E(res.find(r => r.note).note)}` : `${api.res('ส่งแล้ว', 'done')} ดูตัวเลขบนจอแหล่งจ่าย`;
    labCard(api); api.side(labSide(api));
  } finally { LB.busy = false; }
}
function labSide(api) {
  const ck = labCheck(), done = ck.every(x => x[0]);
  return `<div class="blk"><h4 style="margin:0 0 8px">โจทย์</h4><ul class="x3-ck">${ck.map(([ok, t]) => `<li>${api.res(ok ? 'ผ่าน' : 'ยัง', ok ? 'ok' : 'done')} ${t}</li>`).join('')}${LB.did.onEarly ? `<li>${api.res('พลาด', 'bad')} เปิดไฟก่อนตั้งขีดจำกัดกระแส</li>` : ''}</ul></div>
   <div class="blk"><p class="result">${done ? '<b class="ok">ครบแล้ว</b> ช่อง 1 จ่าย 3.3 V โดยมีขีดจำกัด 0.5 A และคิว error ว่าง' : 'ทำตามโจทย์ทีละข้อ แล้วดูตัวเลขบนจอกับลูกบอลในคิว'}</p></div>`;
}

/* ================= lesson ================= */
TDX.add({
  id: 'b2-3',
  title: 'ภาษา SCPI',
  sub: 'ภาษาคำสั่งที่เครื่องวัดหลายยี่ห้อใช้ ถ้าอ่านคู่มือคำสั่งเป็น **จะเปิดคู่มือรุ่นไหนก็เข้าใจ** และรู้ว่าคำสั่งไหนที่เครื่องไม่รับ',
  cap: 'แหล่งจ่ายสามช่องเป็นเครื่องจำลอง ค่าแรงดัน กระแส และรูปแบบตัวเลขในคำตอบเป็นตัวอย่าง คำสั่งที่มีจริงขึ้นกับรุ่น ให้เปิดคู่มือของเครื่องบนโต๊ะ',
  alt: 'หน้าต่างโค้ด Python ส่งข้อความ SCPI ผ่านสาย USB ไปที่แหล่งจ่ายสามช่อง มีต้นไม้คำสั่ง คิว error และหน้าต่างข้อความบนสาย',
  view: [1040, 610],
  css: `
#scene .x3-pan{fill:#1d2328;stroke:#0d1013}#scene .x3-ttl{font:600 12.5px var(--mono);fill:#9fb0bf!important}
#scene .x3-code{font:500 14px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x3-ln{font:500 12px var(--mono);fill:#5f6b76!important}
#scene .x3-cm{fill:#9fe3b5}#scene .x3-str{fill:#f4c64e}#scene .x3-kw{fill:#8fb8ff}
#scene .x3-hlbar{fill:#f4c64e;fill-opacity:.2;stroke:#f4c64e;stroke-opacity:.7;stroke-width:1.2}
#scene .x3-io{font:500 14px var(--mono);fill:#d7dde2!important;white-space:pre}
#scene .x3-io.s{fill:#f4c64e!important}#scene .x3-io.r{fill:#9fe3b5!important}#scene .x3-io.n{fill:#8d99a6!important}
#scene .x3-cur{fill:#e8ecef}
#scene .x3-cable{fill:none;stroke:#2b2f36;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
#scene .x3-cable2{fill:none;stroke:#5a6270;stroke-width:1.6;stroke-linecap:round;opacity:.7}
#scene .x3-plug{fill:#8a929c;stroke:#3a3f45}
#scene .x3-pk rect{stroke-width:1.6}#scene .x3-pk text{font:600 13px var(--mono)}
#scene .x3-pk.s rect{fill:#fff6d6;stroke:#c48a00}#scene .x3-pk.s text{fill:#5a3e00!important}
#scene .x3-pk.r rect{fill:#e2f6ea;stroke:#1d9a57}#scene .x3-pk.r text{fill:#0f5a31!important}
#scene .x3-top{fill:#eeece6;stroke:#6d6a62}#scene .x3-side{fill:#c9c5bb;stroke:#6d6a62}#scene .x3-front{fill:#e2dfd7;stroke:#6d6a62;stroke-width:1.4}#scene .x3-vent{stroke:#8f8a7e;stroke-width:2}
#scene .x3-kp{stroke:#333;stroke-width:3;stroke-linecap:round}
#scene .x3-win{fill:#121a16;stroke:#555}#scene .x3-ctl{fill:#b5b9bf;stroke:#777}
#scene text.x3-seg{font:700 26px var(--mono);fill:#7cf0a8}#scene text.x3-u{font:700 15px var(--mono);fill:#5fbf86}
#scene text.x3-chl{font:700 13px var(--mono);fill:#9fd8b8}
#scene text.x3-ost{font:700 13px var(--mono);fill:#6b7d73}#scene text.x3-ost.on{fill:#ffd23a}
#scene text.x3-brand{font:700 12px var(--mono);fill:#3a3a3a}#scene text.x3-pl{font:600 11.5px var(--mono);fill:#1f2328}
#scene .x3-btn{fill:#f4f3ef;stroke:#7d7d7d;stroke-width:1.2}#scene .x3-led{fill:#4a4a3a;stroke:#333}#scene .x3-led.on{fill:#3ddc84}
#scene .x3-kb{fill:#f4f3ef;stroke:#7d7d7d;stroke-width:1.4}
#scene .x3-pr{fill:#d23a3a;stroke:#5a1010}#scene .x3-pb{fill:#222;stroke:#000}
#scene .x3-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x3-hl.on{opacity:1}
#scene #x3hdisp.on{opacity:1}
#scene .x3-dpan{fill:var(--soft);stroke:var(--line)}
#scene .x3-tn rect{fill:var(--pan);stroke:var(--ink2);stroke-width:1.6;transition:fill .2s,stroke .2s}
#scene .x3-tn.opt rect{stroke-dasharray:5 4}
#scene .x3-tn text{font:600 12.5px var(--mono);fill:var(--ink2)}
#scene .x3-tn.on rect{fill:var(--ysoft);stroke:var(--y);stroke-width:2.4}#scene .x3-tn.on text{fill:var(--ink)}
#scene .x3-tn.skip{opacity:.38}
#scene .x3-te{stroke:var(--ink2);stroke-width:1.4;opacity:.6}
#scene #x3wdot{fill:var(--y);stroke:#7a5200}
#scene .x3-dt{font:600 12.5px var(--sans);fill:var(--ink2)}#scene .x3-dtb{font:600 13px var(--sans);fill:var(--ink)}
#scene .x3-strip{fill:#1d2328}
#scene .x3-d1{font:600 17px var(--mono);white-space:pre}
#scene .x3-d1h{fill:#f4c64e}#scene .x3-d1s{fill:#ff9a8e}#scene .x3-d1v{fill:#9fe3b5}#scene .x3-d1c{fill:#ff9a8e}#scene .x3-d1l{fill:#b9d3ff}
#scene .x3-chb rect{fill:var(--pan);stroke:var(--line);stroke-width:1.8;transition:fill .2s}#scene .x3-chb text{font:600 13px var(--mono);fill:var(--ink2)}
#scene .x3-chb.on rect{fill:var(--gsoft);stroke:var(--g)}#scene .x3-chb.on text{fill:var(--g)}
#scene .x3-syn{font:600 13.5px var(--mono);fill:var(--ink)}
#scene .x3-d2l{font:600 14px var(--mono);fill:#f4c64e!important;white-space:pre}
#scene .x3-d2r{font:600 13.5px var(--mono);fill:var(--ink)}
#scene .x3-d2b{font:600 12.5px var(--sans)}#scene .x3-d2b.ok{fill:var(--g)}#scene .x3-d2b.bad{fill:var(--r)}
#scene .x3-gs{fill:var(--pan);stroke:var(--line);stroke-width:1.4}#scene .x3-gs.on{fill:var(--rsoft);stroke:var(--r)}#scene .x3-gs.ov{fill:var(--r);stroke:var(--r)}
#scene .x3-gt{font:600 11px var(--mono);fill:var(--r)}#scene .x3-gt.ov{fill:#fff}
#scene .x3-tube{fill:var(--pan);stroke:var(--ink2);stroke-width:1.6}
#scene .x3-qb circle{fill:var(--rsoft);stroke:var(--r);stroke-width:1.8}#scene .x3-qb text{font:700 10px var(--mono);fill:var(--r)}
#scene .x3-qb.ov circle{fill:var(--r)}#scene .x3-qb.ov text{fill:#fff}
#scene .x3-qb{transition:opacity .25s}
#scene .nm{font:600 14px var(--sans)}#scene .sb{font:500 12.5px var(--sans);fill:var(--ink2)}
.x3-in{padding:12px 16px 8px}.x3-in input{width:100%;height:44px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x3-path{font:500 13px var(--mono);color:var(--ink)}.x3-path s{color:var(--ink2)}
.x3-chs{display:flex;gap:8px;padding:0 16px 10px}.x3-chs span{flex:1;text-align:center;padding:8px 0;border:1px solid var(--line);font:600 13px var(--mono);color:var(--ink2)}
.x3-chs span.on{background:var(--gsoft);border-color:var(--g);color:var(--g)}
.x3-qv{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 10px;font:600 12.5px var(--mono);min-height:30px}
.x3-qv span{background:var(--rsoft);color:var(--r);padding:3px 7px}.x3-qv span.ov{background:var(--r);color:#fff}.x3-qv em{color:var(--g);font-style:normal}
.x3-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
`,
  draw(api) {
    I = api.iso(K, OX, OY);
    const {box, P} = I, CX = K * .866, CY = K * .5, CZ = K * .72;
    let s = '';
    /* code panel */
    s += `<rect class="x3-pan" x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.n * CP.lh + 40}" rx="6"/><text class="x3-ttl" id="x3ctitle" x="${CP.x + 12}" y="${CP.y + 18}"></text>`;
    s += `<rect class="x3-hlbar" id="x3hlbar" x="${CP.x + 4}" y="0" width="${CP.w - 8}" height="${CP.lh}" style="opacity:0"/>`;
    for (let i = 0; i < CP.n; i++) s += `<text class="x3-ln" id="x3n${i}" x="${CP.x + 26}" y="${CP.y + 30 + i * CP.lh + 4}" text-anchor="end"></text><text class="x3-code" id="x3c${i}" x="${CP.x + 34}" y="${CP.y + 30 + i * CP.lh + 4}"></text>`;
    /* I/O panel */
    s += `<rect class="x3-pan" x="${IO.x}" y="${IO.y}" width="${IO.w}" height="${IO.n * IO.lh + 36}" rx="6"/><text class="x3-ttl" x="${IO.x + 12}" y="${IO.y + 18}">ข้อความบนสาย USB   &gt;&gt; ส่งไป   &lt;&lt; ตอบกลับ</text>`;
    for (let i = 0; i < IO.n; i++) s += `<text class="x3-io" id="x3o${i}" x="${IO.x + 12}" y="${IO.y + 40 + i * IO.lh}"></text>`;
    s += `<rect class="x3-cur" id="x3cur" x="${IO.x + 12}" y="${IO.y + 27}" width="8" height="16"/>`;
    s += `<rect class="x3-hl" id="x3hio" x="${IO.x - 3}" y="${IO.y - 3}" width="${IO.w + 6}" height="${IO.n * IO.lh + 42}" rx="8"/>`;
    /* cable from PC (left panels) to the back of the PSU */
    const cd = 'M' + CAB.map(p => p.join(',')).join(' L') + ` L690,240`;
    s += `<path class="x3-cable" d="${cd}"/><path class="x3-cable2" id="x3flow" d="${cd}" style="stroke-dasharray:6 34"/><rect class="x3-plug" x="${CAB[0][0] - 4}" y="${CAB[0][1] - 7}" width="16" height="14" rx="2"/>`;
    s += `<path class="x3-hl" id="x3hcab" d="${cd}"/>`;
    /* PSU, drawn front-on so the display can be read */
    s += psuSVG(PX, PY);
    s += `<text class="nm" x="530" y="528">แหล่งจ่าย 3 ช่อง</text><text class="sb" x="530" y="547">เครื่องจำลอง (ตัวอย่าง)</text>`;
    /* error queue tube inside the instrument */
    s += `<text class="x3-dtb" x="838" y="532">คิว error ในเครื่อง</text><text class="x3-dt" id="x3qc" x="1026" y="532" text-anchor="end"></text>`;
    s += `<rect class="x3-tube" x="836" y="546" width="190" height="40" rx="20"/>`;
    for (let j = 0; j < 6; j++) s += `<g class="x3-qb" id="x3qb${j}" style="opacity:0" transform="translate(${853 + j * 31},566)"><circle r="14"/><text y="4" text-anchor="middle"></text></g>`;
    s += `<text class="x3-dt" id="x3qn" x="1026" y="604" text-anchor="end"></text>`;
    s += `<rect class="x3-hl" id="x3hq" x="830" y="516" width="202" height="76" rx="10"/>`;
    s += `<g class="x3-qb" id="x3fall" style="opacity:0"><circle r="14"/><text y="4" text-anchor="middle"></text></g>`;
    /* right-top diagrams */
    s += `<rect class="x3-dpan" x="516" y="10" width="514" height="190" rx="6"/>`;
    // d0 tree
    let d = TEDGE.map(([a, b]) => { const p = tc(a, 1), q = tc(b, 0); return `<line class="x3-te" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }).join('');
    for (const [n, [x, y, w, t, o]] of Object.entries(TREE)) d += `<g class="x3-tn${o ? ' opt' : ''}" id="x3tn-${n}"><rect x="${x}" y="${y}" width="${w}" height="28" rx="6"/><text x="${x + w / 2}" y="${y + 19}" text-anchor="middle">${E(t)}</text></g>`;
    d += `<text class="x3-dt" x="770" y="134">กรอบประ = อยู่ใน [ ] ข้ามได้</text><text class="x3-dt" x="770" y="156">: พาลงไปอีกชั้นของต้นไม้</text><text class="x3-dt" x="770" y="178">ตัวพิมพ์ใหญ่ = ตัวย่อ VOLT CURR SOUR</text>`;
    d += `<circle id="x3wdot" r="6" style="opacity:0"/><rect class="x3-hl" id="x3htree" x="520" y="14" width="506" height="182" rx="6"/>`;
    s += `<g id="x3d0">${d}</g>`;
    // d1 parts + channels + syntax line
    d = `<rect class="x3-strip" x="530" y="22" width="486" height="40" rx="5"/><text class="x3-d1" id="x3d1cmd" x="546" y="49"></text>`;
    d += `<text class="x3-dt" x="530" y="84">เหลือง ชื่อคำสั่ง   แดง เว้นวรรคและจุลภาค   เขียว ค่า   ฟ้า รายการช่อง</text>`;
    for (let c = 1; c <= 3; c++) d += `<g class="x3-chb" id="x3d1ch${c}"><rect x="${530 + (c - 1) * 62}" y="96" width="54" height="34" rx="6"/><text x="${557 + (c - 1) * 62}" y="118" text-anchor="middle">CH${c}</text></g>`;
    d += `<text class="x3-dtb" id="x3d1ord" x="726" y="118"></text><rect class="x3-hl" id="x3hd1" x="524" y="90" width="186" height="46" rx="8"/>`;
    d += `<text class="x3-syn" x="530" y="164">CURRent &lt;current&gt;|MINimum|MAXimum</text><text class="x3-dt" x="530" y="188">&lt; &gt; ใส่ค่าเอง   | เลือกอย่างหนึ่ง   [ ] ในช่องค่า = ไม่ใส่ก็ได้</text><rect class="x3-hl" id="x3hsyn" x="524" y="146" width="500" height="50" rx="8"/>`;
    s += `<g id="x3d1" style="display:none">${d}</g>`;
    // d2 compound
    d = `<rect class="x3-strip" x="530" y="22" width="486" height="36" rx="5"/><text class="x3-d2l" id="x3d2line" x="544" y="46"></text><text class="x3-dt" x="530" y="80">เครื่องแยกเป็นคำสั่งเต็มแบบนี้</text>`;
    for (let j = 0; j < 3; j++) d += `<text class="x3-d2r" id="x3d2r${j}" x="548" y="${108 + j * 30}"></text><text class="x3-d2b" id="x3d2b${j}" x="1016" y="${108 + j * 30}" text-anchor="end"></text><text class="x3-dt" id="x3d2n${j}" x="532" y="${108 + j * 30}">${j + 1}</text>`;
    d += `<rect class="x3-hl" id="x3hd2" x="522" y="88" width="504" height="100" rx="8"/>`;
    s += `<g id="x3d2" style="display:none">${d}</g>`;
    // d3 20 slots
    d = `<text class="x3-dtb" x="530" y="34">คิวของ E36300 เก็บได้ 20 ตัว เข้าก่อนออกก่อน</text>`;
    for (let j = 0; j < 20; j++) { const x = 530 + (j % 10) * 49, y = 48 + Math.floor(j / 10) * 46; d += `<rect class="x3-gs" id="x3g${j}" x="${x}" y="${y}" width="44" height="38" rx="5"/><text class="x3-gt" id="x3gt${j}" x="${x + 22}" y="${y + 24}" text-anchor="middle"></text>`; }
    d += `<text class="x3-dt" id="x3gn" x="530" y="164"></text><text class="x3-dt" x="530" y="188">SYST:ERR? ดึงช่องซ้ายสุดออกก่อน  ว่างแล้วตอบ +0,"No error"</text><rect class="x3-hl" id="x3hd3" x="522" y="40" width="504" height="102" rx="8"/>`;
    s += `<g id="x3d3" style="display:none">${d}</g>`;
    /* packets on top */
    s += `<g class="x3-pk s" id="x3pk" style="opacity:0"><rect height="26" rx="6"/><text x="10" y="18"></text></g><g class="x3-pk r" id="x3rp" style="opacity:0"><rect height="26" rx="6"/><text x="10" y="18"></text></g>`;
    return s;
  },
  before(api, k) {
    S.k = k; S.lab = false;
    api.chip(null); hp(api, []); M.q = []; M.cur = null; M.walk = null; treeReset(api);
    ST = stateAt(k); if (k === 3) ST.ch[1] = {v: 3.3, i: .5, on: false};
    codeSet(api, CODES[k], TITLES[k]); ioSet(api, []); diag(api, k);
    api.qa('.x3-pk').forEach(g => { g.style.opacity = 0; });
    if (k === 1) d1Show(api, 'VOLT 3.3,(@1)', [1]);
    if (k === 2) d2Show(api, 'SOUR:VOLT 3.3;CURR 0.5');
    if (k === 3) { G20 = []; G20.sent = 0; d3Render(api); }
    psuRender(api);
  },
  step(api, k) { CARDS[k](api); },
  async play(api, k) {
    do { await loopStep(api); } while (talking() || M.q.length);
    hl(api, []); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x3hio']); api.chip(560, 214, 'พิมพ์ข้อความในการ์ด แล้วกด write หรือ query'); }
      if (i === 1) { hp(api, ['x3hrow1']); chipPsu(api, 'ช่อง 1: 3.3 V ขีดจำกัด 0.5 A แล้วค่อยเปิดไฟ'); }
      if (i === 2) { hp(api, ['x3hq']); chipPsu(api, 'อ่าน SYST:ERR? จนได้ +0', 'may'); }
      if (i === 3) { hp(api, ['x3hq']); chipPsu(api, 'พิมพ์ผิดดู แล้วดูลูกบอลที่ตกลงคิว', 'may'); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  steps: [
    {t: 'ต้นไม้คำสั่งกับตัวย่อ',
      say: ['SCPI คือภาษาคำสั่งที่เครื่องวัดหลายยี่ห้อใช้ร่วมกัน โปรแกรมบน PC ส่งข้อความสั้น ๆ ผ่านสายไปบอกแหล่งจ่ายว่าให้ทำอะไร แทนการใช้มือหมุนปุ่มเอง',
        'คำสั่ง SCPI เรียงเป็นชั้นเหมือนโฟลเดอร์ในคอมพิวเตอร์ ดูต้นไม้ด้านขวาบนที่เริ่มจากราก แล้วแตกกิ่งเป็น SYSTem SOURce และ MEASure',
        'คู่มือ Keysight E36300 เขียนคำสั่งตั้งแรงดันเต็ม ๆ ห้าชั้น คือ SOURce VOLTage LEVel IMMediate และ AMPLitude โดยมีโคลอนคั่นระหว่างชั้น ดูจุดสีเหลืองที่ไล่ลงไปทีละชั้นจนถึงปลายกิ่ง แล้วช่อง 1 บนจอเปลี่ยนเป็น 1.800',
        'ชั้นที่อยู่ในวงเล็บเหลี่ยมเป็นชั้นที่ข้ามได้ คำสั่งยาวทั้งบรรทัดจึงเหลือแค่ VOLT 3.3 ดูกรอบประที่จางลงเพราะถูกข้าม แต่ข้อความยังไปถึงปลายกิ่งเดียวกัน และจอเปลี่ยนเป็น 3.300',
        'ตัวพิมพ์ใหญ่ในคู่มือคือตัวย่อ คำว่า VOLTage จึงพิมพ์ได้สองแบบ คือ VOLT หรือ VOLTAGE และจะพิมพ์ด้วยตัวเล็กก็ได้ ดูสองบรรทัดที่ส่งตามกันไป',
        'แต่ถ้าพิมพ์ครึ่ง ๆ กลาง ๆ อย่าง VOL หรือ VOLTA เครื่องจะไม่รู้จัก ตัวเลขบนจอจึงไม่เปลี่ยน และมี error รหัสลบ 113 ตกลงไปในคิวของเครื่องเงียบ ๆ โดยโปรแกรมไม่รู้เลย',
        'จำไว้ว่าส่งได้แค่ตัวย่อที่ตรงตัวหรือคำเต็มเท่านั้น และเวลาเปิดคู่มือ ให้ดูว่าชั้นไหนอยู่ในวงเล็บเหลี่ยมซึ่งข้ามได้'],
      p: 'คำสั่ง SCPI เรียงเป็นชั้นเหมือนโฟลเดอร์ ส่วนใน `[ ]` คือ **ชั้นที่ข้ามได้** จึงเหลือแค่ `VOLT 3.3` ตัวพิมพ์ใหญ่ในคู่มือคือตัวย่อ ส่งได้ทั้งตัวย่อและคำเต็ม แต่ครึ่ง ๆ กลาง ๆ อย่าง `VOL` ผิด',
      photos: [{f: 'bench_psu.jpg', t: 'แหล่งจ่ายตั้งโต๊ะมีปุ่มหมุน CURRENT และ VOLTAGE คำสั่ง `VOLT` และ `CURR` ที่โปรแกรมส่งไปทำงานเดียวกับการหมุนปุ่มสองชุดนี้'}],
      kv: [['ต้นไม้', '`[SOURce:]VOLTage[:LEVel][:IMMediate][:AMPLitude]`'], ['`:`', 'พาลงไปอีกชั้นของต้นไม้'], ['ใช้ได้', '`VOLT` `VOLTAGE` `volt`'], ['ผิด', '`VOL` `VOLTA` `CUR` `CURREN`']],
      mis: ['ลอกคำสั่งจากเครื่องยี่ห้ออื่น ชื่อคำสั่งต่างกันได้ **เปิดคู่มือรุ่นที่ใช้จริง**', 'คำสั่งไหนไม่แน่ใจ ลองส่งทีละคำสั่งใน Keysight Connection Expert หรือ NI MAX ก่อนใส่ในโปรแกรม'],
      q: {q: 'คำสั่งไหนที่แหล่งจ่ายไม่รู้จัก', o: ['`VOLTAGE 3.3`', '`volt 3.3`', '`VOLTA 3.3`'], a: 2, w: 'ส่งได้เฉพาะตัวย่อที่ตรงตัว (VOLT) หรือคำเต็ม (VOLTAGE) ส่วน VOLTA อยู่ระหว่างกลางจึงผิด'}},
    {t: 'ค่า, เครื่องหมาย ? และรายการช่อง',
      say: ['คำสั่งที่ต้องมีค่าให้เว้นวรรคหนึ่งครั้งหลังชื่อคำสั่ง แล้วตามด้วยค่า ถ้ามีหลายค่าให้คั่นด้วยจุลภาค ดูบรรทัดแรกที่ส่ง VOLT เว้นวรรค 3.3 จุลภาค แล้วตามด้วยวงเล็บ',
        'วงเล็บที่ขึ้นต้นด้วยเครื่องหมาย at คือรายการช่อง ใช้กับเครื่องที่มีหลายช่องอย่างแหล่งจ่ายสามช่องตัวนี้ วงเล็บ at 1 แปลว่าช่อง 1 ดูแถว CH1 บนจอที่เปลี่ยนเป็น 3.300',
        'ถ้าใส่จุลภาคในวงเล็บ เช่น at 2 จุลภาค 3 แปลว่าเลือกทีละช่อง ดูช่อง 2 และช่อง 3 ที่เปลี่ยนเป็น 5.000 พร้อมกัน',
        'ถ้าใส่โคลอน เช่น at 1 โคลอน 3 แปลว่าเลือกเป็นช่วงต่อเนื่องตั้งแต่ช่อง 1 ถึงช่อง 3 บรรทัดนี้ตั้งขีดจำกัดกระแส 0.5 แอมป์ให้ทั้งสามช่องในคำสั่งเดียว',
        'ถ้าต่อเครื่องหมายคำถามท้ายชื่อคำสั่ง เครื่องจะตอบค่าที่ตั้งไว้กลับมา ดูคำตอบสีเขียวที่วิ่งกลับมาตามสาย มีสามค่าเรียงตามลำดับช่องในรายการ',
        'จุดที่พลาดบ่อยคือพิมพ์ VOLT เครื่องหมายคำถาม ติดกับวงเล็บโดยไม่เว้นวรรค เครื่องจะเก็บ error รหัสลบ 103 ซึ่งแปลว่าตัวคั่นผิด และไม่มีคำตอบกลับมา',
        'เวลาอ่านบรรทัด syntax ในคู่มือ คำในวงเล็บแหลมคือค่าที่เราใส่เอง ขีดตั้งคือให้เลือกอย่างใดอย่างหนึ่ง จึงใส่ตัวเลข หรือใส่คำว่า MIN หรือ MAX แทนก็ได้',
        'จำไว้ว่าต้องเว้นวรรคหนึ่งครั้งก่อนค่า และก่อนรายการช่องเสมอ'],
      p: 'เว้นวรรคหนึ่งครั้งระหว่างคำสั่งกับค่า หลายค่าคั่นด้วย `,` และต่อ `?` เพื่อถามค่ากลับ รายการช่อง `(@2,3)` เลือกทีละช่อง `(@1:3)` เป็นช่วง และคำตอบเรียงตามรายการ **ลืมเว้นวรรคก่อน `(@` ได้ -103**',
      photos: [{f: 'bench_psu.jpg', t: 'เครื่องในรูปมีช่องจ่ายไฟช่องเดียว เครื่องที่มีหลายช่องจะมีขั้วบวกลบหลายชุด และใช้รายการช่องอย่าง `(@1)` บอกว่าคำสั่งนี้หมายถึงช่องไหน'}],
      kv: [['`VOLT 3.3,(@1)`', 'เว้นวรรค 1 ที แล้วคั่นค่าด้วยจุลภาค'], ['`(@2,3)` / `(@1:3)`', 'เลือกทีละช่อง / ช่วงต่อเนื่อง คำตอบเรียงตามรายการ'], ['`MIN` `MAX` `DEF`', 'ใส่แทนตัวเลขได้ในหลายคำสั่ง'], ['`< >` `|` `[ ]`', 'ใส่ค่าเอง / เลือกอย่างหนึ่ง / ในช่องค่าไม่ใส่ก็ได้ เครื่องเลือกค่าเริ่มต้นให้']],
      mis: ['ถามค่าแบบ `VOLT?(@1)` ติดกัน ได้ **-103** ต้องเว้นวรรคก่อนรายการช่อง', 'ลอกจากเครื่องยี่ห้ออื่น บางรุ่นเขียน `MEAS:CURR? CH1` แทน `(@1)` **เปิดคู่มือรุ่นที่ใช้จริง**'],
      q: {q: 'ส่ง `VOLT? (@3,1)` คำตอบจะเรียงอย่างไร', o: ['ช่อง 1 ก่อน แล้วช่อง 3', 'ช่อง 3 ก่อน แล้วช่อง 1', 'ตอบแค่ช่องแรกในรายการ'], a: 1, w: 'คำตอบเรียงตามลำดับในรายการช่องที่ส่งไป'}},
    {t: 'รวมหลายคำสั่งด้วย ; และ ;:',
      say: ['ถ้าต้องส่งหลายคำสั่ง เราเขียนรวมไว้ในข้อความเดียวได้ โดยคั่นด้วยเครื่องหมายเซมิโคลอน ดูกรอบด้านขวาบนที่แสดงข้อความนี้',
        'หลังเซมิโคลอน เครื่องยังอยู่ชั้นเดิมของต้นไม้ ในบรรทัด SOUR:VOLT 3.3 เซมิโคลอน CURR 0.5 เครื่องจึงอ่านคำว่า CURR ว่าอยู่ใต้ SOUR เหมือนคำสั่งก่อนหน้า',
        'ดูกรอบด้านขวาบนที่แยกข้อความออกเป็นสองคำสั่งเต็ม คือ SOURce VOLTage 3.3 และ SOURce CURRent 0.5 ทั้งสองคำสั่งทำได้ จอช่อง 1 จึงเปลี่ยนทั้งแรงดันและกระแส',
        'ถ้าคำสั่งถัดไปอยู่คนละกลุ่ม ให้ใส่เซมิโคลอนแล้วตามด้วยโคลอน เครื่องจะกลับไปเริ่มที่รากของต้นไม้ก่อน ดูบรรทัดที่ล้างข้อความบนจอแล้วตั้งกระแส 0.2 แอมป์ต่อ',
        'ถ้าลืมโคลอน เครื่องจะไปหา SOUR ใต้กลุ่ม DISP TEXT ซึ่งไม่มีอยู่จริง จึงเก็บ error รหัสลบ 113 ไว้ในคิว และกระแสก็ไม่ถูกตั้ง ดูลูกบอลสีแดงที่ตกลงไปในคิว',
        'บรรทัดสุดท้ายเป็นแบบที่ใช้บ่อยในโปรแกรมจริง คือตั้งแรงดันและขีดจำกัดกระแสของช่อง 1 ในข้อความเดียว',
        'จำไว้ว่าเซมิโคลอนเฉย ๆ คืออยู่กลุ่มเดิม ส่วนเซมิโคลอนตามด้วยโคลอนคือกลับไปเริ่มที่ราก'],
      p: '`;` คั่นคำสั่งใน **กลุ่มเดียวกัน** โดยไม่ต้องพิมพ์ชั้นบนซ้ำ ถ้าข้ามไปกลุ่มอื่นให้ใส่ `;:` เพื่อกลับไปเริ่มที่ราก ไม่งั้นเครื่องหาคำสั่งไม่เจอ',
      photos: [{f: 'bench_psu.jpg', t: 'ข้อความเดียวที่มี `;` ทำงานเหมือนการหมุนปุ่ม VOLTAGE แล้วหมุนปุ่ม CURRENT ต่อกันในครั้งเดียว'}],
      kv: [['`SOUR:VOLT MIN;CURR MAX`', '= `SOUR:VOLT MIN` และ `SOUR:CURR MAX`'], ['`;`', 'หลัง `;` ยังอยู่ชั้นเดิม (ใต้ `SOUR`)'], ['`;:`', 'กลับไปเริ่มที่ราก ใช้ตอนข้ามกลุ่มคำสั่ง'], ['ใช้บ่อย', '`VOLT 3.3,(@1);:CURR 0.5,(@1)`']],
      mis: ['ข้ามไปกลุ่มอื่นด้วย `;` เฉย ๆ เครื่องหาคำสั่งไม่เจอ แล้วเก็บ error ไว้เงียบ ๆ'],
      q: {q: '`DISP:TEXT:CLE;SOUR:CURR 0.2` เกิดอะไรขึ้น', o: ['ล้างจอแล้วตั้งกระแส 0.2 A', 'ล้างจอ แต่คำสั่งที่สองหาไม่เจอจึงเกิด error', 'ไม่ทำอะไรเลยทั้งสองคำสั่ง'], a: 1, w: 'หลัง ; เครื่องยังอยู่ใต้ DISP:TEXT จึงหา SOUR:CURR ไม่เจอ ต้องใช้ ;: เพื่อกลับไปเริ่มที่ราก'}},
    {t: 'คิว error และรอด้วย *OPC?',
      say: ['เวลาเราส่งคำสั่งผิด เครื่องจะไม่ฟ้องโปรแกรมทันที แต่เก็บ error ไว้ในคิวของมันเอง ดูท่อคิวมุมขวาล่างที่มีลูกบอล error จากขั้นก่อน ๆ ค้างอยู่ เพราะยังไม่มีใครถาม',
        'โปรแกรมต้องถามเองด้วย SYST:ERR? ซึ่งจะได้ error ตัวที่เกิดก่อนออกมาก่อน และตัวที่อ่านแล้วจะหายไปจากคิว ดูลูกบอลที่หายไปทีละลูกทุกครั้งที่ถาม',
        'เมื่อคิวว่าง เครื่องจะตอบว่า บวกศูนย์ No error ฟังก์ชัน read_errors จึงวนถามจนตัวเลขหน้าจุลภาคเป็นศูนย์ และวนไม่เกิน 25 รอบเพื่อกันไม่ให้วนไม่จบ',
        'คิวของ E36300 เก็บได้ 20 ตัว ดูตารางด้านขวาบนที่เราส่งคำสั่งผิดไป 25 ครั้งโดยไม่อ่านเลย พอเกิน 20 ตัว ช่องสุดท้ายกลายเป็นรหัสลบ 350 ซึ่งแปลว่าคิวล้น',
        'คำสั่ง *CLS หรือการปิดเปิดเครื่องจะล้างคิว แต่ *RST ไม่ล้าง ดูลูกบอลที่ยังค้างอยู่หลังส่ง *RST และหายไปหลังส่ง *CLS',
        'บางคำสั่งใช้เวลาทำงาน ถ้าเราถาม *OPC? เครื่องจะตอบเลข 1 หลังคำสั่งก่อนหน้าทำเสร็จ โปรแกรมจึงรอตรงนั้นได้โดยไม่ต้องเดาเวลา sleep',
        'ถ้าส่งคำสั่งแล้วไม่อ่าน SYST:ERR? คำสั่งผิดจะเงียบไป แต่ผลวัดยังออกมาตามปกติ ดูบรรทัด VOL ที่ผิดแล้วตามด้วย MEAS ซึ่งยังได้ตัวเลขกลับมา จึงดูเหมือนผ่านทั้งที่เครื่องไม่ได้ทำตามที่สั่ง',
        'จำไว้ว่าหลังส่งชุดคำสั่ง ให้อ่าน SYST:ERR? จนได้ศูนย์ทุกครั้ง และเริ่มจากคิวว่างด้วย *CLS'],
      p: 'คำสั่งผิดเครื่อง **ไม่ฟ้อง** โปรแกรมเอง ต้องถาม `SYST:ERR?` จนได้ `+0,"No error"` คิวเป็นแบบเข้าก่อนออกก่อน E36300 เก็บได้ 20 ตัว `*CLS` ล้างคิว แต่ `*RST` ไม่ล้าง และ `*OPC?` ตอบ `1` เมื่อคำสั่งก่อนหน้าเสร็จ',
      photos: [{f: 'bench_psu.jpg', t: 'หน้าจอแหล่งจ่ายไม่ได้บอกว่าคำสั่งที่ส่งมาผิด ตัวเลขแค่ไม่เปลี่ยน โปรแกรมจึงต้องถาม `SYST:ERR?` เองทุกครั้ง'}],
      kv: [['`-103` `-109`', 'ตัวคั่นผิดหรือลืมเว้นวรรค / ต้องมีค่าแต่ไม่ได้ใส่'], ['`-113` `-222`', 'พิมพ์คำสั่งผิดหรือรุ่นนี้ไม่มี / ค่าเกินช่วงที่เครื่องรับได้'], ['`-350`', 'Queue overflow ไม่ได้อ่านคิวนานจนเต็ม'], ['`*OPC` กับ `*OPC?`', '`*OPC?` ตอบ 1 เมื่อเสร็จ ส่วน `*OPC` ตั้งบิต 0 ใน Standard Event อ่านด้วย `*ESR?`']],
      mis: ['ส่งคำสั่งแล้วไม่อ่าน `SYST:ERR?` คำสั่งผิดเงียบ ๆ แต่ผลวัดยังออกมา **เลยดูเหมือนผ่าน**', 'คิดว่า `*RST` ล้าง error แล้ว ต้องส่ง `*CLS` ด้วย'],
      q: {q: 'ส่ง `*RST` แล้วถาม `SYST:ERR?` ได้ `-113` แปลว่าอะไร', o: ['*RST ทำงานผิด', 'เป็น error เก่าที่ค้างในคิว เพราะ *RST ไม่ล้างคิว', 'คิวล้น'], a: 1, w: '*RST ไม่ล้างคิว error ที่ค้างจากก่อนหน้าจึงยังอยู่ ต้องใช้ *CLS'}}],
  lab: {
    name: 'สั่งแหล่งจ่ายเอง', run: 'ส่งข้อความ',
    photos: [{f: 'bench_psu.jpg', t: 'งานที่ห้องทดลองนี้ให้ทำ เท่ากับหมุนปุ่ม VOLTAGE ไปที่ 3.3 V ตั้งปุ่ม CURRENT เป็นขีดจำกัด แล้วค่อยกดเปิดไฟ แต่ทำด้วยข้อความ SCPI'}],
    say: ['ในห้องทดลองนี้ เราพิมพ์ข้อความ SCPI เองแล้วส่งไปที่แหล่งจ่ายจำลองสามช่อง ด้วย inst.write หรือ inst.query',
      'โจทย์คือตั้งช่อง 1 เป็น 3.3 โวลต์ ตั้งขีดจำกัดกระแส 0.5 แอมป์ แล้วค่อยเปิดไฟช่อง 1 ดูตัวเลขบนจอทุกครั้งที่ข้อความไปถึง',
      'หลังส่งครบ ให้ถาม SYST:ERR? ซ้ำจนกว่าจะได้บวกศูนย์ No error ถ้าเจอ error ให้ดูรหัสแล้วแก้คำสั่ง',
      'ลองพิมพ์ผิดดูบ้าง เช่น VOL 3.3 หรือ VOLT? ติดวงเล็บ แล้วสังเกตว่าเครื่องไม่ฟ้อง แต่มีลูกบอลตกลงไปในคิว'],
    enter(api) {
      S.lab = true; S.k = null;
      api.chip(null); hp(api, []); M.q = []; M.cur = null; M.walk = null; treeReset(api);
      ST = fresh(); LB = {line: 'VOLT 3.3,(@1)', did: {}, last: null, busy: false};
      codeSet(api, ['import pyvisa', 'rm = pyvisa.ResourceManager()', "inst = rm.open_resource('USB0::...::INSTR')", '', '# ข้อความที่พิมพ์ในการ์ดจะถูกส่งด้วย', '# inst.write(ข้อความ) หรือ', '# print(inst.query(ข้อความ))', '', '# โจทย์', '#  1 ช่อง 1 = 3.3 V', '#  2 ขีดจำกัดกระแส 0.5 A ก่อนเปิดไฟ', '#  3 เปิดไฟช่อง 1', '#  4 SYST:ERR? จนได้ +0'], 'PC: lab.py');
      ioSet(api, []); diag(api, 0); psuRender(api);
      api.cardB('ข้อความที่ใช้บ่อย', 'จากหน้า 03', '<div class="mes"><table><tbody><tr><td>VOLT</td><td><code>VOLT 3.3,(@1)</code></td></tr><tr><td>CURR</td><td><code>CURR 0.5,(@1)</code></td></tr><tr><td>OUTP</td><td><code>OUTP ON,(@1)</code></td></tr><tr><td>ERR</td><td><code>SYST:ERR?</code> จนได้ <code>+0,"No error"</code></td></tr><tr><td>รวม</td><td><code>VOLT 3.3,(@1);:CURR 0.5,(@1)</code></td></tr></tbody></table></div>');
      labCard(api); api.side(labSide(api));
    },
    async go(api) { await labSend(api, /\?/.test(LB.line)); }
  }
});
}
