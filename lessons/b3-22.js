/* สรุป Linux หน้างาน · หน้า 22 ไล่ของเสีย เคส 1–3 (พอร์ต, PSU, PCIe)
   Facts: TestBench/handbook/summary4/p22_case1.py (deeper: handbook-linux/src/L10.py 10.1-10.3: fail lines, outputs, repair notes)
   Reuses the bench of b3-13/b3-8: tester-07 on the left, SW-800 with the lid off, flat terminal, plus a flat evidence panel
   with the six investigation stages.
   Real computation: dBm -> mW per lane and the lane-pattern verdict against RxPowerLowAlarm; swap tracking (does the
   symptom follow the cable / module / stay in the slot); STATUS_WORD hex -> bits -> meaning with vin; LnkSta vs spec
   -> Gen and share of bandwidth; AER counter difference over 60 s. Lab: random case, learner picks the next command. */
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

/* ---------- layout (iso units): switch x 0..16, y 0 rear .. 8 front ---------- */
let I;
const P3 = a => a.map(p => I.P(...p));
const K = 26, OX = 610, OY = 252;
const UX = [K * .866, K * .5], UY = [-K * .866, K * .5];        // screen shift of +1 iso x / +1 iso y
const cage = k => 5.2 + k * 1.3;                                  // left x of cage k (k 4 = port 17, k 5 = port 18)
const PC = {17: cage(4) + .55, 18: cage(5) + .55};
const fibPath = x => [[x - .4, 12.6, 0], [x - .4, 11.2, 0], [x, 9.8, .4], [x, 8.9, .75]];
const LAN_IN = [[-3, 12.4, .5], [-1, 12.4, .03], [1.4, 9.6, .03], [1.4, 8, .6], [1.4, 7.2, .6], [1.75, 6.4, .75]];
const I2C = [[2.5, 2.6, .5], [2.5, 2.3, .42], [14.2, 2.3, .42], [15.05, 2.6, 1.36]];
const ACP = j => { const x = 13.35 + j * 1.7; return [[x, -3.0, .45], [x, -1.6, .3], [x, .2, .7]]; };
const LANE = i => [[4.2, 3.25 + i * .48, .42], [6.6, 3.25 + i * .48, .42]];
const fanC = i => [1.55 + i * 2.6, 1.05, 1.55];

/* ---------- flat terminal ---------- */
const TM = {x: 14, y: 12, w: 566, lh: 17, n: 12};
let TL = [], tTok = 0;
const cut = s => s.length > 72 ? s.slice(0, 71) + '…' : s;
function tRender(api) { for (let i = 0; i < TM.n; i++) { const e = api.q('#x22t' + i); if (!e) return; const l = TL[i]; e.textContent = l ? cut(l.t) : ''; e.setAttribute('class', 'x22-tl ' + (l?.c || '')); } }
function tSet(api, lines) { tTok++; TL = lines.map(l => typeof l === 'string' ? {t: l} : l).slice(-TM.n); tRender(api); }
function tPush(api, l) { TL.push(typeof l === 'string' ? {t: l} : l); while (TL.length > TM.n) TL.shift(); tRender(api); }
async function tType(api, pr, cmd, out = [], cls = '') {
  const tok = ++tTok;
  tPush(api, {t: pr + ' ', c: 'p'});
  for (let k = 1; k <= cmd.length; k += 2) { if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd.slice(0, k); tRender(api); await api.sleep(26); }
  if (tok !== tTok) return; TL[TL.length - 1].t = pr + ' ' + cmd; tRender(api);
  for (const l of out) { await api.sleep(170); if (tok !== tTok) return; tPush(api, typeof l === 'string' ? {t: l, c: cls} : l); }
}
const SW = 'sw800$', TS = 'tester-07$';

/* ---------- the six stages + evidence panel (flat, top right) ---------- */
const STG = ['1 อาการ', '2 สามคำสั่ง', '3 สิ่งที่เห็น', '4 บีบวง', '5 สาเหตุ', '6 ใบซ่อม'];
const EVB = {x: 598, y: 12, w: 430, h: 196};
function stage(api, k) { STG.forEach((_, i) => { const g = api.q('#x22st' + i); if (g) g.setAttribute('class', 'x22-stg ' + (i < k ? 'done' : i === k ? 'on' : '')); }); }
const DUST = [-2.05, -1.91, -2.20, -1.98, -Infinity, -2.11, -1.87, -2.02];
const WEAK = [-12.4, -12.6, -12.9, -12.5, -12.7, -12.4, -12.8, -12.6];
const GOOD = [-2.05, -1.91, -2.20, -1.98, -2.10, -2.11, -1.87, -2.02];
const LOWA = -10.4;
const EV = {mode: 'none', lanes: DUST.slice(), show: 8, word: 0x2848, nbit: 16, vin: 0, vout: 0, sp: 16, w: 2, aer: 1873, aerOn: false, note: ''};
const yDb = d => 92 + Math.min(16, -d) / 16 * 82;            // 0 dBm at y 92, -16 dBm at y 174
const BITN = {15: 'VOUT', 13: 'INPUT', 11: 'POWER_GOOD#', 10: 'FANS', 6: 'OFF', 3: 'VIN_UV', 2: 'TEMPERATURE', 1: 'CML'};
function evRender(api) {
  const g = api.q('#x22ev'); if (!g) return;
  let s = '';
  const X = EVB.x, Y = EVB.y;
  if (EV.mode === 'dom') {
    s += `<text class="x22-et" x="${X + 12}" y="${Y + 60}">RX Power ทีละ lane (dBm)</text><line class="x22-alarm" x1="${X + 250}" x2="${X + 274}" y1="${Y + 56}" y2="${Y + 56}"/><text class="x22-es r" x="${X + 280}" y="${Y + 60}">RxPowerLowAlarm -10.4</text>`;
    s += `<line class="x22-alarm" x1="${X + 40}" x2="${X + EVB.w - 10}" y1="${yDb(LOWA)}" y2="${yDb(LOWA)}"/>`;
    for (const d of [0, -5, -10, -15]) s += `<text class="x22-es" x="${X + 34}" y="${yDb(d) + 4}" text-anchor="end">${d}</text>`;
    EV.lanes.forEach((d, i) => {
      const x = X + 48 + i * 46, on = i < EV.show, inf = d === -Infinity, low = d < LOWA;
      s += `<rect class="x22-bar ${low ? 'low' : ''}" id="x22bar${i}" x="${x}" y="${on && !inf ? yDb(d) : 174}" width="26" height="${on && !inf ? 174 - yDb(d) : 0}"/>`;
      s += `<text class="x22-es" x="${x + 13}" y="${Y + 182}" text-anchor="middle">RX${i + 1}</text>`;
      s += `<text class="x22-ev ${inf || low ? 'r' : ''}" id="x22bv${i}" x="${x + 13}" y="${on && !inf ? yDb(d) - 4 : 168}" text-anchor="middle">${on ? (inf ? '-inf' : d.toFixed(1)) : ''}</text>`;
    });
  } else if (EV.mode === 'bits') {
    const w = EV.word;
    s += `<text class="x22-et" x="${X + 12}" y="${Y + 62}">STATUS_WORD ${'0x' + w.toString(16).padStart(4, '0')}</text><text class="x22-es" x="${X + EVB.w - 12}" y="${Y + 62}" text-anchor="end">vin ${EV.vin.toFixed(2)} V   vout1 ${EV.vout.toFixed(2)} V</text>`;
    for (let k = 0; k < 16; k++) {
      const bit = 15 - k, x = X + 12 + k * 25 + Math.floor(k / 4) * 4, on = k < EV.nbit && (w >> bit & 1);
      s += `<rect class="x22-bit ${on ? 'on' : ''}" id="x22b${bit}" x="${x}" y="${Y + 72}" width="22" height="24" rx="3"/><text class="x22-bt ${on ? 'on' : ''}" x="${x + 11}" y="${Y + 89}" text-anchor="middle">${k < EV.nbit ? (w >> bit & 1) : ''}</text><text class="x22-es" x="${x + 11}" y="${Y + 110}" text-anchor="middle">${bit}</text>`;
      if (on) s += `<text class="x22-bn" x="${x + 11}" y="${Y + 128 + (bit === 13 || bit === 6 || bit === 15 ? 0 : 15)}" text-anchor="middle">${BITN[bit] || 'บิต ' + bit}</text>`;
    }
    if (EV.note) s += `<text class="x22-et r" x="${X + 12}" y="${Y + 178}">${E(EV.note)}</text>`;
  } else if (EV.mode === 'pcie') {
    s += `<rect class="x22-pbox" x="${X + 12}" y="${Y + 66}" width="92" height="70" rx="6"/><text class="x22-et" x="${X + 58}" y="${Y + 96}" text-anchor="middle">CPU</text><text class="x22-es" x="${X + 58}" y="${Y + 114}" text-anchor="middle">00:01.0</text>`;
    s += `<rect class="x22-pbox" x="${X + EVB.w - 112}" y="${Y + 66}" width="100" height="70" rx="6"/><text class="x22-et" x="${X + EVB.w - 62}" y="${Y + 96}" text-anchor="middle">ชิปสวิตช์</text><text class="x22-es" x="${X + EVB.w - 62}" y="${Y + 114}" text-anchor="middle">01:00.0</text>`;
    for (let i = 0; i < 4; i++) { const y = Y + 78 + i * 15, dead = i >= EV.w; s += `<line class="x22-pl ${dead ? 'dead' : ''}" x1="${X + 106}" x2="${X + EVB.w - 114}" y1="${y}" y2="${y}"/><text class="x22-es" x="${X + 112}" y="${y - 3}">lane ${i}</text>`; }
    s += `<text class="x22-et ${EV.sp * EV.w < 128 ? 'r' : 'g'}" x="${X + 12}" y="${Y + 160}">LnkSta ${EV.sp}GT/s x${EV.w}   สเปก 32GT/s x4</text>`;
    s += `<text class="x22-et" id="x22aer" x="${X + 12}" y="${Y + 182}">aer_dev_correctable: Receiver Error ${EV.aer}</text>`;
  } else {
    s += `<text class="x22-es" x="${X + EVB.w / 2}" y="${Y + 128}" text-anchor="middle">หลักฐานจะขึ้นตรงนี้เมื่อพิมพ์คำสั่ง</text>`;
  }
  g.innerHTML = s;
}
const setEv = (api, o) => { Object.assign(EV, o); evRender(api); };

/* ---------- close-up (flat, bottom left): the part being handled, drawn large ---------- */
const IN = {x: 14, y: 426, w: 372, h: 176};
let INM = 'none';
function inRender(api, mode) {
  INM = mode; const g = api.q('#x22in'); if (!g) return;
  const X = IN.x, Y = IN.y;
  let s = `<rect class="x22-inb" x="${X}" y="${Y}" width="${IN.w}" height="${IN.h}" rx="6"/>`;
  const title = t => `<text class="x22-et" x="${X + 12}" y="${Y + 20}">${t}</text>`;
  if (mode === 'port') {
    s += title('ภาพขยาย: หน้าพอร์ต 17 และ 18');
    for (const p of [17, 18]) { const cx = X + (p === 17 ? 110 : 260); s += `<rect class="x22-icage" x="${cx - 56}" y="${Y + 38}" width="112" height="46" rx="3"/><rect class="x22-pled on" id="x22iled${p}" x="${cx - 22}" y="${Y + 29}" width="44" height="5"/><text class="x22-es" x="${cx + 34}" y="${Y + 34}">พอร์ต ${p}</text>`; }
    const mod = (cx, id, t) => `<g id="${id}"><rect class="x22-imod" x="${cx - 49}" y="${Y + 42}" width="98" height="38" rx="2"/><rect style="fill:#202326" x="${cx - 17}" y="${Y + 54}" width="34" height="16" rx="2"/><text class="x22-tag" x="${cx - 34}" y="${Y + 66}" text-anchor="middle">${t}</text></g>`;
    s += mod(X + 110, 'x22iM1', 'M1') + mod(X + 260, 'x22iM2', 'M2');
    const cab = (cx, id, t) => `<g id="${id}"><line class="x22-ifib" x1="${cx}" y1="${Y + 78}" x2="${cx}" y2="${Y + IN.h - 2}"/><rect style="fill:#16707c" x="${cx - 13}" y="${Y + 60}" width="26" height="24" rx="3"/><rect class="x22-tagb" x="${cx + 10}" y="${Y + 104}" width="18" height="15" rx="2"/><text class="x22-tag" x="${cx + 19}" y="${Y + 115}" text-anchor="middle">${t}</text>${t === 'A' ? `<circle id="x22idust" cx="${cx}" cy="${Y + 62}" r="5" style="fill:var(--r);opacity:${M.dust ? 1 : 0}"/>` : ''}</g>`;
    s += cab(X + 260, 'x22iB', 'B') + cab(X + 110, 'x22iA', 'A');
    s += `<g id="x22iscope" style="opacity:0"><rect x="${X + 150}" y="${Y + 112}" width="110" height="18" rx="8" style="fill:#b9bec4;stroke:#555"/><rect x="${X + 258}" y="${Y + 110}" width="16" height="22" rx="5" style="fill:#222"/><rect x="${X + 138}" y="${Y + 114}" width="14" height="14" rx="2" style="fill:#8a8f95"/><text x="${X + 205}" y="${Y + 125}" text-anchor="middle" style="font:700 10px var(--mono);fill:#333">400X</text><text class="x22-es" x="${X + 205}" y="${Y + 146}" text-anchor="middle">กล้องส่องหัวไฟเบอร์</text></g>`;
  } else if (mode === 'psu') {
    s += title('ภาพขยาย: ด้านหลัง PSU1 และ PSU2');
    s += `<rect style="fill:#2b2f34" x="${X + 20}" y="${Y + IN.h - 30}" width="330" height="20" rx="3"/><text class="x22-es" x="${X + 340}" y="${Y + IN.h - 36}" text-anchor="end">PDU</text>`;
    for (let j = 0; j < 2; j++) {
      const px = X + 40 + j * 170;
      s += `<rect style="fill:#b3b9c0;stroke:#6b7178" x="${px}" y="${Y + 32}" width="140" height="62" rx="3"/><circle cx="${px + 112}" cy="${Y + 63}" r="21" style="fill:#2b2f34"/><circle cx="${px + 112}" cy="${Y + 63}" r="15" style="fill:none;stroke:#6b7178;stroke-width:2"/>`;
      s += `<rect style="fill:#111" x="${px + 18}" y="${Y + 44}" width="44" height="32" rx="3"/><circle class="x22-led" id="x22iled${j}" cx="${px + 80}" cy="${Y + 44}" r="5"/><text class="x22-es" x="${px + 4}" y="${Y + 106}">PSU${j + 1}</text>`;
      s += `<rect style="fill:#555" x="${px + 30}" y="${Y + IN.h - 27}" width="20" height="14" rx="2"/>`;
      const plug = `<line class="x22-icord" x1="${px + 40}" y1="${Y + 78}" x2="${px + 40}" y2="${Y + IN.h - 26}"/><rect style="fill:#1a1a1a" x="${px + 24}" y="${Y + 48}" width="32" height="30" rx="3"/>`;
      s += j ? `<g id="x22iCord">${plug}</g><text class="x22-es r" id="x22igap" x="${px + 50}" y="${Y + 122}" style="opacity:0">หัวสายเสียบไม่สุด</text>` : plug;
    }
  } else if (mode === 'pcie') {
    s += title('ภาพขยาย: CPU module กับขั้วต่อ (มองด้านข้าง)');
    s += `<rect style="fill:#1f6b3a" x="${X + 10}" y="${Y + 132}" width="352" height="10"/><rect style="fill:#202124" x="${X + 40}" y="${Y + 106}" width="124" height="26" rx="2"/><text class="x22-es" x="${X + 102}" y="${Y + 158}" text-anchor="middle">ขั้วต่อบนบอร์ดหลัก</text>`;
    s += `<g id="x22iMod"><rect style="fill:#17572f" x="${X + 30}" y="${Y + 86}" width="150" height="12"/><rect style="fill:#c9a23a" x="${X + 44}" y="${Y + 98}" width="116" height="7"/><rect style="fill:#202124" x="${X + 74}" y="${Y + 72}" width="52" height="14" rx="2"/><text x="${X + 100}" y="${Y + 83}" text-anchor="middle" style="font:700 9px var(--mono);fill:#e8e8e8">CPU</text><text class="x22-es" x="${X + 30}" y="${Y + 66}">CPU module</text></g>`;
    s += `<rect style="fill:#2b2f34" x="${X + 250}" y="${Y + 66}" width="104" height="58" rx="3"/><text x="${X + 302}" y="${Y + 100}" text-anchor="middle" style="font:600 12px var(--sans);fill:#e8e8e8">ชิปสวิตช์</text>`;
    for (let i = 0; i < 4; i++) s += `<line class="x22-lane ${i >= M.lanes ? 'dead' : ''}" id="x22il${i}" x1="${X + 160}" y1="${Y + 106 + i * 5}" x2="${X + 250}" y2="${Y + 78 + i * 11}"/>`;
  } else s += title('ภาพขยาย') + `<text class="x22-es" x="${X + IN.w / 2}" y="${Y + 96}" text-anchor="middle">ชิ้นที่กำลังไล่จะขึ้นตรงนี้</text>`;
  g.innerHTML = s; applyPos(api);
}

/* ---------- moving things ---------- */
const M = {lan: false, i2c: false, fib: {17: 'ok', 18: 'ok'}, ac: [true, true], lanes: 4, slow: false, dust: false};
let fanAng = [0, .5, 1, 1.5], ph = 0, nDot = 0;
function dot(api, pt, cls) { const e = api.q('#x22d' + nDot++); if (!e) return; e.setAttribute('class', 'x22-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
const T = {A: 0, B: 0, M1: 0, M2: 0, pull: 0, cord: 0, mod: 0};      // swap / pull / reseat progress, shared by the iso scene and the close-up
const offA = () => [PORTD[0] * T.A + OUT[0] * T.pull, PORTD[1] * T.A + OUT[1] * T.pull];
const offCord = () => [10 * T.cord, -6 * T.cord];
const shiftPts = (pts, d) => pts.map(([x, y]) => [x + d[0], y + d[1]]);
let nI = 0;
function idot(api, pt, cls) { const e = api.q('#x22i' + nI++); if (!e) return; e.setAttribute('class', 'x22-dot on ' + cls); e.setAttribute('transform', `translate(${pt[0].toFixed(1)},${pt[1].toFixed(1)})`); }
function frame(api, dt) {
  ph += dt * .0004; nDot = 0; nI = 0;
  for (let i = 0; i < 4; i++) {
    fanAng[i] += dt * .012;
    const [cx, cy, cz] = fanC(i);
    for (let b = 0; b < 3; b++) {
      const a = fanAng[i] + b * 2.094, e = api.q(`#x22f${i}${b}`); if (!e) continue;
      const [x1, y1] = I.P(cx, cy, cz), [x2, y2] = I.P(cx + .62 * Math.cos(a), cy + .62 * Math.sin(a), cz);
      e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1));
    }
  }
  // light arriving on the fibres (from the far end into the module); drawn per port, paused while cables move
  const still = [T.A, T.B].every(v => v === 0 || v === 1);
  for (const p of [17, 18]) {
    const st = M.fib[p]; if (st === 'out' || !still || (p === 17 && T.pull > 0 && T.A === 0)) continue;
    const S = P3(fibPath(PC[p])), xi = IN.x + (p === 17 ? 110 : 260), Si = [[xi, IN.y + IN.h - 6], [xi, IN.y + 72]];
    for (let j = 0; j < 3; j++) {
      const t = (ph * 1.3 + j / 3) % 1, stuck = st === 'lane' && j === 0, cl = stuck ? 'r' : st === 'weak' ? 'dim' : 'aq', tt = stuck ? Math.min(t, .86) : t;
      dot(api, ptAt(S, tt), cl); if (INM === 'port') idot(api, ptAt(Si, stuck ? Math.min(t, .9) : t), cl);
    }
  }
  if (M.lan) { const S = P3(LAN_IN); for (let j = 0; j < 3; j++) { dot(api, ptAt(S, (ph * 1.6 + j / 3) % 1), 'y'); } }
  if (M.i2c) { const S = P3(I2C), t = (ph * 1.4) % 1; dot(api, ptAt(S, t < .5 ? t * 2 : 2 - t * 2), 'g'); }
  for (let j = 0; j < 2; j++) if (M.ac[j]) {
    const S = j === 1 ? shiftPts(P3(ACP(1)), offCord()) : P3(ACP(0)), px = IN.x + 40 + j * 170, Si = [[px + 40, IN.y + IN.h - 30], [px + 40, IN.y + 80 + (j ? 16 * T.cord : 0)]];
    for (let q = 0; q < 2; q++) { const t = (ph * 1.1 + q / 2 + j * .25) % 1; dot(api, ptAt(S, t), 'o'); if (INM === 'psu') idot(api, ptAt(Si, t), 'o'); }
  }
  for (let i = 0; i < M.lanes; i++) {
    const S = P3(LANE(i)).map(([x, y]) => [x, y - T.mod]), Si = [[IN.x + 160, IN.y + 106 + i * 5], [IN.x + 250, IN.y + 78 + i * 11]];
    for (let q = 0; q < 2; q++) { const t = (ph * (M.slow ? 1.2 : 2.4) + q / 2 + i * .13) % 1; dot(api, ptAt(S, t), 'b'); if (INM === 'pcie') idot(api, ptAt(Si, t), 'b'); }
  }
  for (let i = nDot; i < 30; i++) { const e = api.q('#x22d' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x22-dot'); }
  for (let i = nI; i < 14; i++) { const e = api.q('#x22i' + i); if (e && e.classList.contains('on')) e.setAttribute('class', 'x22-dot'); }
  // evidence panel shimmer
  if (EV.mode === 'dom') EV.lanes.forEach((d, i) => { const r = api.q('#x22bar' + i); if (!r || d === -Infinity || i >= EV.show) return; const j = Math.sin(ph * 40 + i * 1.7) * .08, y = yDb(d + j); r.setAttribute('y', y.toFixed(1)); r.setAttribute('height', (174 - y).toFixed(1)); });
  if (EV.mode === 'bits') api.qa('.x22-bit.on').forEach((r, i) => r.style.opacity = (.55 + .45 * Math.abs(Math.sin(ph * 12 + i))).toFixed(2));
  if (EV.mode === 'pcie' && EV.aerOn) { EV.aer += Math.random() < .5 ? 1 : 0; const t = api.q('#x22aer'); if (t) t.textContent = 'aer_dev_correctable: Receiver Error ' + EV.aer; }
  const on = api.q('.x22-stg.on rect'); if (on) on.style.opacity = (.6 + .4 * Math.abs(Math.cos(ph * 9))).toFixed(2);
  const l2 = api.q('#x22led1'); if (l2 && l2.classList.contains('amb')) l2.style.opacity = Math.sin(ph * 30) > 0 ? 1 : .3; else if (l2) l2.style.opacity = 1;
}
async function ambient(api) { do { let last = 0; await api.tween(1500, (e, k) => { const d = (k - last) * 1500; last = k; frame(api, d); }); } while (talking()); }
async function spin(api, ms) { let last = 0; await api.tween(ms, (e, k) => { const d = (k - last) * ms; last = k; frame(api, d); }); }
const hp = (api, ids) => api.qa('.x22-hl').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const chipAt = (api, p, dx, dy, t, c) => { const [x, y] = I.P(...p); api.chip(x + dx, y + dy, t, c); api.pan(x); };
function place(api, id, d) { const g = api.q('#' + id); if (g) g.setAttribute('transform', `translate(${d[0].toFixed(1)},${d[1].toFixed(1)})`); }
function applyPos(api) {
  place(api, 'x22fibA', offA()); place(api, 'x22fibB', [-PORTD[0] * T.B, -PORTD[1] * T.B]);
  place(api, 'x22m1', [PORTD[0] * T.M1, PORTD[1] * T.M1]); place(api, 'x22m2', [-PORTD[0] * T.M2, -PORTD[1] * T.M2]);
  place(api, 'x22cord2', offCord()); place(api, 'x22mod', [0, -T.mod]);
  place(api, 'x22iA', [150 * T.A, 30 * T.pull]); place(api, 'x22iB', [-150 * T.B, 0]); place(api, 'x22iM1', [150 * T.M1, 0]); place(api, 'x22iM2', [-150 * T.M2, 0]);
  place(api, 'x22iCord', [0, 16 * T.cord]); const gp = api.q('#x22igap'); if (gp) gp.style.opacity = T.cord > .5 ? 1 : 0;
  const m = api.q('#x22iMod'); if (m) m.setAttribute('transform', `translate(0,${(-Math.max(0, T.mod - 4) * 1.4).toFixed(1)}) rotate(${(-Math.min(T.mod, 4) * .9).toFixed(2)} ${IN.x + 30} ${IN.y + 98})`);
}
function move(api, key, to, ms = 900) { const from = T[key]; return api.tween(ms, e => { T[key] = from + (to - from) * e; applyPos(api); }); }
const PORTD = [1.3 * UX[0], 1.3 * UX[1]];                 // one cage to the right
const OUT = [.9 * UY[0], .9 * UY[1]];                      // pulled out toward the front
const neg = d => [-d[0], -d[1]];
function modLift(api, px) { T.mod = px; applyPos(api); }
function led(api, id, c) { for (const x of [id, id.replace('x22led', 'x22iled')]) { const e = api.q('#' + x); if (e) e.setAttribute('class', 'x22-led ' + c); } }
function portLed(api, p, on) { for (const x of ['#x22pl', '#x22iled']) { const e = api.q(x + p); if (e) e.setAttribute('class', 'x22-pled ' + (on ? 'on' : '')); } }
function lanes(api, n, slow) { M.lanes = n; M.slow = slow; for (let i = 0; i < 4; i++) for (const id of ['#x22ln', '#x22il']) { const e = api.q(id + i); if (e) e.setAttribute('class', 'x22-lane ' + (i >= n ? 'dead' : '')); } }
function dust(api, on) { M.dust = on; for (const x of ['#x22dust', '#x22idust']) { const e = api.q(x); if (e) e.style.opacity = on ? 1 : 0; } }
function scope(api, on) { for (const x of ['#x22scope', '#x22iscope']) { const e = api.q(x); if (e) e.style.opacity = on ? 1 : 0; } }
function resetScene(api) {
  Object.assign(M, {lan: false, i2c: false, fib: {17: 'ok', 18: 'ok'}, ac: [true, true]});
  for (const k in T) T[k] = 0; applyPos(api);
  modLift(api, 0); lanes(api, 4, false); dust(api, false); scope(api, false);
  led(api, 'x22led0', ''); led(api, 'x22led1', ''); portLed(api, 17, true); portLed(api, 18, true);
  hp(api, []); stage(api, -1); api.chip(null);
}

/* ---------- repair note (card B) ---------- */
const REP = {
  1: [['SN และขั้น', 'SW8A1234567, tester-07, port_link'], ['อาการ', 'Ethernet128 (พอร์ต 17) Admin up, Oper down ขึ้น 63 จาก 64 พอร์ต'], ['ข้อมูลที่เก็บ', 'Present, RX5Power -inf, lane อื่น -1.9 ถึง -2.2 dBm, ไฟล์ dom_Ethernet128.txt'],
    ['สิ่งที่ทำ', 'ส่องหัว MPO ฝั่งพอร์ต 17 เจอฝุ่น เช็ดแล้วส่องผ่าน ไม่ได้สลับโมดูล'], ['ผลหลังแก้', 'RX5Power -2.10 dBm, Oper up, FEC_UNCORR 0 หลัง 10 นาที'], ['สาเหตุ', 'สายของสถานีสกปรก ไม่ใช่ของเสียใน DUT']],
  2: [['SN และขั้น', 'SW8A1234567, tester-07, psu_check'], ['อาการ', 'PSU2 status WARNING, vout 0.00 V'], ['ข้อมูลที่เก็บ', 'SEL: PSU2 AC lost Asserted 10:58:41 (sel_SW8A1234567.txt), vin 0 V, STATUS_WORD 0x2848'],
    ['สิ่งที่ทำ', 'เสียบหัวสาย AC ที่ PSU2 ใหม่ ไม่ได้เปลี่ยน PSU'], ['ผลหลังแก้', 'AC lost Deasserted, status0 0x0000, vin 231 V'], ['สาเหตุ', 'สาย AC ของสถานีหลุด ไม่ใช่ PSU เสีย']],
  3: [['SN และขั้น', 'SW8A1234580, tester-07, pcie_link'], ['อาการ', '01:00.0 LnkSta 16GT/s x2 (สเปก 32GT/s x4)'], ['ข้อมูลที่เก็บ', 'lspci -vv ทั้ง 00:01.0 และ 01:00.0, AER Corrected, Receiver Error เพิ่ม 337 ใน 60 วินาที'],
    ['สิ่งที่ทำ', 'ปิดเปิดเครื่องหนึ่งครั้ง อาการเดิม แล้วเสียบ CPU module ใหม่'], ['ผลหลังแก้', 'LnkSta 32GT/s x4, AER ไม่เพิ่มใน 10 นาที'], ['สาเหตุ', 'CPU module เสียบไม่สุด']]
};
function repB(api, c, n) {
  api.cardB('ใบซ่อม เคส ' + c, 'ค่าตัวอย่าง เติมตามที่ไล่', `<div class="mes"><table><tbody>${REP[c].map((r, i) => `<tr class="${i === n - 1 ? 'new' : ''}"><td class="x22-k">${r[0]}</td><td>${i < n ? E(r[1]) : '<span class="x22-dim">ยังไม่ได้เขียน</span>'}</td></tr>`).join('')}</tbody></table></div>`);
}

/* ---------- step cards ---------- */
const mw = d => d === -Infinity ? 0 : 10 ** (d / 10);
let dom = {pat: 'dust', l5: -Infinity};
function domLanes() { const b = (dom.pat === 'weak' ? WEAK : GOOD).slice(); b[4] = dom.l5; return b; }
function domVerdict(ls) {
  const low = ls.map((d, i) => d < LOWA ? i : -1).filter(i => i >= 0);
  if (!low.length) return ['ok', 'ทุก lane อยู่เหนือเส้น LowAlarm ถ้าลิงก์ยังไม่ขึ้น ปัญหาไม่ได้อยู่ที่แสง ให้เทียบความเร็วและ FEC ของสองฝั่ง'];
  if (low.length >= 6) return ['bad', `ต่ำกว่าเกณฑ์ ${low.length} จาก 8 lane และต่ำพอ ๆ กัน จึงไม่ใช่ฝุ่นเส้นเดียว ให้ไล่ตัวส่งของอีกฝั่งและทางเดินทั้งเส้น`];
  return ['may', `ตกเฉพาะ ${low.map(i => 'lane ' + (i + 1)).join(', ')} ส่วน lane อื่นปกติ ทางแสงเส้นนั้นมีปัญหา ให้ถอดสาย ส่อง และเช็ดหัวไฟเบอร์ก่อน`];
}
function cardDom(api) {
  const ls = domLanes(), [c, why] = domVerdict(ls);
  const sv = dom.l5 === -Infinity ? -17 : dom.l5;
  const btn = (v, t) => `<button data-p="${v}" aria-pressed="${dom.pat === v}">${t}</button>`;
  api.cardA('อ่านค่าแสงทีละ lane', 'เลือกรูปแบบ แล้วเลื่อนค่า lane 5', `<div class="defs">${btn('dust', 'lane อื่นปกติ')}${btn('weak', 'ทุก lane ต่ำ')}</div>
   <label class="sl">RX5Power <input id="x22l5" type="range" min="-17" max="0" step="0.1" value="${sv}"> <b>${dom.l5 === -Infinity ? '-inf' : dom.l5.toFixed(1)} dBm</b></label>
   <div class="x22-lt">${ls.map((d, i) => `<span class="${d < LOWA ? 'low' : ''}"><b>RX${i + 1}</b>${d === -Infinity ? '-inf' : d.toFixed(1)}<small>${mw(d).toFixed(3)} mW</small></span>`).join('')}</div>
   <p class="defnote">${api.res(c === 'ok' ? 'แสงพอ' : c === 'bad' ? 'แสงอ่อนทั้งเส้น' : 'lane เดียวตก', c)} ${E(why)}<br>แปลงด้วย mW = 10 ยกกำลัง (dBm หาร 10) ดังนั้น -inf คือ 0 mW และ -2 dBm ประมาณ 0.63 mW (เกณฑ์ -10.4 dBm มาจากตัวโมดูล ค่าทั้งหมดเป็นตัวอย่าง)</p>`);
  api.A.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; dom.pat = b.dataset.p; dom.l5 = dom.pat === 'weak' ? -12.7 : -Infinity; cardDom(api); syncDom(api); };
  api.A.oninput = e => { if (e.target.id !== 'x22l5') return; const v = +e.target.value; dom.l5 = v <= -16.95 ? -Infinity : v; cardDom(api); syncDom(api); document.getElementById('x22l5').focus(); };
}
function syncDom(api) { const ls = domLanes(); setEv(api, {mode: 'dom', lanes: ls, show: 8}); M.fib[17] = ls.filter(d => d < LOWA).length >= 6 ? 'weak' : ls[4] < LOWA ? 'lane' : 'ok'; }

let sw = {fault: 'cab', cab: 17, mod: 17, rows: [], fec: '0'};
const where = () => sw.fault === 'cab' ? sw.cab : sw.fault === 'mod' ? sw.mod : 17;
function cardSwap(api) {
  const both = sw.cab !== 17 && sw.mod !== 17, p = where();
  let concl;
  if (both) concl = '<b class="x22-hot">ตอนนี้สลับทั้งสายและโมดูลอยู่ ถ้าอาการย้ายไป เราจะไม่รู้ว่าเป็นเพราะชิ้นไหน ให้คืนที่เดิมแล้วสลับทีละอย่าง</b>';
  else if (sw.cab !== 17) concl = p === 18 ? 'อาการตามสายไปอยู่พอร์ต 18 แปลว่า <b>สายเสีย</b>' : 'อาการไม่ตามสาย ยังอยู่พอร์ต 17 ให้คืนสาย แล้วลองสลับโมดูลต่อ';
  else if (sw.mod !== 17) concl = p === 18 ? 'อาการตามโมดูลไปอยู่พอร์ต 18 แปลว่า <b>โมดูลเสีย</b>' : 'อาการค้างที่พอร์ต 17 ทั้งที่สลับสายและโมดูลแล้ว ให้ดู TX ของอีกฝั่ง แล้วค่อยสงสัยช่องเสียบหรือบอร์ด';
  else concl = 'ยังไม่ได้สลับ อาการอยู่ที่พอร์ต 17 ให้กดสลับทีละอย่าง';
  const f = (v, t) => `<button data-f="${v}" aria-pressed="${sw.fault === v}">${t}</button>`;
  const fecN = parseInt(String(sw.fec).replace(/,/g, ''), 10);
  api.cardA('สลับทีละอย่าง แล้วดูว่าอาการตามไปไหม', 'สมมติตัวเสียแล้วลองสลับ', `<div class="defs"><span class="x22-lab">สมมติว่าตัวเสียคือ</span>${f('cab', 'สาย A')}${f('mod', 'โมดูล M1')}${f('slot', 'ช่องพอร์ต 17')}</div>
   <div class="defs" style="padding-top:0"><button data-a="cab">สลับสาย 17 กับ 18</button><button data-a="mod">สลับโมดูล 17 กับ 18</button><button data-a="back">คืนที่เดิม</button></div>
   <p class="defnote">สาย A อยู่พอร์ต <b>${sw.cab}</b>, โมดูล M1 อยู่พอร์ต <b>${sw.mod}</b>, -inf ขึ้นที่พอร์ต <b class="x22-hot">${p}</b><br>${concl}</p>
   <label class="sl">FEC_UNCORR หลังวิ่ง traffic <input id="x22fec" value="${E(sw.fec)}" autocomplete="off" style="flex:0 0 110px;height:38px;border:1px solid var(--line);background:var(--soft);padding:0 8px;font:500 15px var(--mono)"> ${isNaN(fecN) ? '' : fecN === 0 ? api.res('ผ่าน', 'ok') : api.res('ไม่ผ่าน', 'bad')}</label>
   <p class="defnote">${isNaN(fecN) ? 'ใส่ตัวเลข' : fecN === 0 ? 'FEC แก้ได้หมด ลิงก์ใช้งานได้' : 'มีข้อมูลที่ FEC แก้ไม่ได้ ลิงก์ขึ้นอย่างเดียวไม่พอ ต้องไล่ทีละ lane ต่อ'}</p>`);
  api.A.onclick = e => {
    const b = e.target.closest('[data-f],[data-a]'); if (!b) return;
    if (b.dataset.f) sw.fault = b.dataset.f;
    else if (b.dataset.a === 'cab') { sw.cab = sw.cab === 17 ? 18 : 17; fire(move(api, 'A', sw.cab === 18 ? 1 : 0)); fire(move(api, 'B', sw.cab === 18 ? 1 : 0)); }
    else if (b.dataset.a === 'mod') { sw.mod = sw.mod === 17 ? 18 : 17; fire(move(api, 'M1', sw.mod === 18 ? 1 : 0)); fire(move(api, 'M2', sw.mod === 18 ? 1 : 0)); }
    else { sw.cab = 17; sw.mod = 17; for (const k of ['A', 'B', 'M1', 'M2']) fire(move(api, k, 0)); }
    swapScene(api); cardSwap(api);
  };
  api.A.oninput = e => { if (e.target.id !== 'x22fec') return; sw.fec = e.target.value; const pos = e.target.selectionStart; cardSwap(api); const el = document.getElementById('x22fec'); el.focus(); el.setSelectionRange(pos, pos); };
}
function swapScene(api) { const p = where(); portLed(api, 17, p !== 17); portLed(api, 18, p !== 18); M.fib[17] = p === 17 ? 'lane' : 'ok'; M.fib[18] = p === 18 ? 'lane' : 'ok'; }

let bw = {hex: '2848', vin: '0'};
function decode(w, vin) {
  const set = []; for (let b = 15; b >= 0; b--) if (w >> b & 1) set.push(b);
  if (!set.length) return ['ok', 'ค่า 0x0000 คือไม่มีอะไรผิดปกติ'];
  const unk = set.filter(b => !BITN[b]);
  if (unk.length) return ['may', `บิต ${unk.join(', ')} ไม่อยู่ในตารางของเล่ม ให้เปิดเอกสารของ PSU รุ่นนั้นหรือถามพี่ที่หน้างาน`];
  if (set.includes(13) || set.includes(3)) return ['bad', `ไฟขาเข้าผิดปกติ${vin < 100 ? ' และ vin อ่านได้ต่ำตรงกัน' : ''} ให้ไล่สาย AC และ PDU ก่อน ยังไม่ต้องสงสัยตัว PSU`];
  if ((set.includes(15) || set.includes(6) || set.includes(11)) && vin >= 200) return ['bad', 'ไฟเข้าปกติแต่ไม่มีไฟออก แปลว่า PSU เสียเอง'];
  if (set.length === 1 && set[0] === 10) return ['may', 'พัดลมของ PSU ผิดปกติ ไฟเข้าและไฟออกยังดี ให้ดูค่าพัดลมใน sensors ดูว่ามีอะไรบังช่องลม แล้วสลับ PSU'];
  return ['may', 'อ่านความหมายทีละบิตตามตาราง แล้วดู vin ประกอบ'];
}
function cardBits(api) {
  const w = parseInt(bw.hex, 16), vin = parseFloat(bw.vin), okw = /^[0-9a-fA-F]{1,4}$/.test(bw.hex) && !isNaN(w);
  const set = okw ? [...Array(16).keys()].filter(b => w >> b & 1) : [];
  const bin = okw ? w.toString(2).padStart(16, '0').match(/..../g).join(' ') : '';
  const [c, why] = okw ? decode(w, isNaN(vin) ? 0 : vin) : ['may', ''];
  const pre = (h, v, t) => `<button data-h="${h}" data-v="${v}" aria-pressed="${bw.hex.toLowerCase() === h && String(bw.vin) === String(v)}">${t}</button>`;
  api.cardA('แปลง STATUS_WORD เป็นบิต', 'พิมพ์ค่า hex หรือกดตัวอย่าง', `<div class="defs">${pre('2848', 0, '0x2848, vin 0 V')}${pre('8840', 229, '0x8840, vin 229 V')}${pre('0400', 230, '0x0400, vin 230 V')}${pre('0000', 231, '0x0000')}</div>
   <div class="fin x22-fin"><label>STATUS_WORD (hex)<input id="x22hex" value="${E(bw.hex)}" maxlength="4" autocomplete="off"></label><label>vin (V)<input id="x22vin" value="${E(bw.vin)}" autocomplete="off"></label></div>
   ${okw ? `<p class="defnote" style="margin-top:10px"><code>0x${E(bw.hex.toUpperCase().padStart(4, '0'))}</code> = <code>${bin}</code><br>บิตที่เป็น 1: <b>${set.length ? set.join(', ') : 'ไม่มี'}</b>${set.length ? ' คือ ' + set.slice().reverse().map(b => BITN[b] ? `${b} ${BITN[b]}` : `${b} (ไม่อยู่ในตาราง)`).join(', ') : ''}</p><p class="defnote">${api.res(c === 'ok' ? 'ปกติ' : c === 'bad' ? 'ไม่ผ่าน' : 'ต้องดูต่อ', c)} ${E(why)}</p>` : '<p class="defnote" style="margin-top:10px"><b class="x22-hot">ใส่เลขฐานสิบหกไม่เกินสี่หลัก เช่น 2848</b></p>'}`);
  const sync = () => { if (okw) setEv(api, {mode: 'bits', word: w, nbit: 16, vin: isNaN(vin) ? 0 : vin, vout: w === 0 || (set.length === 1 && set[0] === 10) ? 12.04 : 0, note: ''}); };
  sync();
  api.A.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; bw = {hex: b.dataset.h, vin: b.dataset.v}; cardBits(api); };
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x22hex' && id !== 'x22vin') return; bw[id === 'x22hex' ? 'hex' : 'vin'] = e.target.value.trim().replace(/^0x/i, ''); const pos = e.target.selectionStart; cardBits(api); const el = document.getElementById(id); el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) {} };
}

const GEN = {2.5: 'Gen1', 5: 'Gen2', 8: 'Gen3', 16: 'Gen4', 32: 'Gen5'};
let pc = {sp: 16, w: 2, sev: 'Corrected', a: '1873', b: '2210'};
function cardPcie(api) {
  const share = pc.sp * pc.w / (32 * 4), okL = pc.sp === 32 && pc.w === 4;
  const a = parseInt(pc.a, 10), b = parseInt(pc.b, 10), d = b - a, okN = !isNaN(a) && !isNaN(b);
  const sp = v => `<button data-s="${v}" aria-pressed="${pc.sp === v}">${v}GT/s</button>`, wd = v => `<button data-w="${v}" aria-pressed="${pc.w === v}">x${v}</button>`;
  api.cardA('LnkSta เทียบสเปก 32GT/s x4', 'เลือกค่าที่อ่านได้', `<div class="defs">${[2.5, 5, 8, 16, 32].map(sp).join('')}</div><div class="defs" style="padding-top:0">${[1, 2, 4].map(wd).join('')}<button data-v="Corrected" aria-pressed="${pc.sev === 'Corrected'}">AER Corrected</button><button data-v="Uncorrected" aria-pressed="${pc.sev === 'Uncorrected'}">AER Uncorrected</button></div>
   <p class="defnote">${GEN[pc.sp]} x${pc.w} ได้แบนด์วิดท์ราว <b>${Math.round(share * 100)}%</b> ของสเปก (${pc.sp} คูณ ${pc.w} เทียบกับ 32 คูณ 4) ${okL ? api.res('ตรงสเปก', 'ok') : api.res('ต่ำกว่าสเปก FAIL', 'bad')}${pc.sev === 'Uncorrected' ? '<br><b class="x22-hot">Uncorrected หรือ Uncorrectable แปลว่าข้อมูลเสีย FAIL ทันที ไม่ว่าลิงก์จะได้เท่าไร</b>' : ''}</p>
   <div class="fin x22-fin"><label>Receiver Error ครั้งแรก<input id="x22a" value="${E(pc.a)}" autocomplete="off"></label><label>อีก 60 วินาทีต่อมา<input id="x22b" value="${E(pc.b)}" autocomplete="off"></label></div>
   <p class="defnote" style="margin-top:10px">${!okN ? 'ใส่ตัวเลขทั้งสองช่อง' : d > 0 ? `เพิ่มขึ้น <b>${d}</b> ครั้งใน 60 วินาที ${api.res('ยังเพิ่ม', 'bad')} ลิงก์มีปัญหาอยู่ตอนนี้ ไม่ใช่ของค้างจากตอนบูต` : d === 0 ? `ไม่เพิ่ม ${api.res('นิ่ง', 'ok')} ค่าที่ค้างอยู่ให้ดูเกณฑ์ของขั้นตอนว่ายอมรับได้ไหม` : '<b class="x22-hot">ค่าครั้งหลังน้อยกว่าครั้งแรก ตรวจว่าอ่านถูกไฟล์ และมีการรีบูตคั่นไหม</b>'}</p>`);
  setEv(api, {mode: 'pcie', sp: pc.sp, w: pc.w, aer: okN ? b : 0, aerOn: false}); lanes(api, pc.w, pc.sp < 32);
  api.A.onclick = e => { const t = e.target.closest('[data-s],[data-w],[data-v]'); if (!t) return; if (t.dataset.s) pc.sp = +t.dataset.s; if (t.dataset.w) pc.w = +t.dataset.w; if (t.dataset.v) pc.sev = t.dataset.v; cardPcie(api); };
  api.A.oninput = e => { const id = e.target.id; if (id !== 'x22a' && id !== 'x22b') return; pc[id === 'x22a' ? 'a' : 'b'] = e.target.value; const pos = e.target.selectionStart; cardPcie(api); const el = document.getElementById(id); el.focus(); el.setSelectionRange(pos, pos); };
}
const CARDS = [cardDom, cardSwap, cardBits, cardPcie];

/* ---------- cues (one per teacher sentence) ---------- */
const FAIL = {
  1: [{t: '10:41:07 INFO  [port_link] wait 64 ports up, 120 s', c: 'd'}, {t: '10:43:07 ERROR [port_link] 63/64 up, down: Ethernet128', c: 'r'}, {t: 'RESULT SN=SW8A1234567 TEST=port_link FAIL 120.4s', c: 'r'}],
  2: [{t: '11:02:10 INFO  [psu_check] read PSU1, PSU2 (platform API)', c: 'd'}, {t: '11:02:12 ERROR [psu_check] PSU2 status=WARNING vout=0.00', c: 'r'}, {t: 'RESULT SN=SW8A1234567 TEST=psu_check FAIL 2.1s', c: 'r'}],
  3: [{t: '13:20:05 INFO  [pcie_link] 01:00.0 expect 32GT/s x4', c: 'd'}, {t: '13:20:05 ERROR [pcie_link] 01:00.0 got 16GT/s x2', c: 'r'}, {t: 'RESULT SN=SW8A1234580 TEST=pcie_link FAIL 0.4s', c: 'r'}]
};
const failLog = (api, c) => tSet(api, [{t: '# log ของสถานี tester-07 (ตัวอย่าง)', c: 'p'}, ...FAIL[c]]);
const lanBurst = (api, ms = 3500) => { M.lan = true; fire(api.sleep(ms).then(() => { M.lan = false; })); };
const OUT_ST = ['  Interface  Lanes        Speed  MTU   Alias  Oper  Admin', 'Ethernet128  128,...,135   800G  9100  etp17  down     up'];
const OUT_DOM = ['        RX4Power: -1.98dBm', {t: '        RX5Power: -infdBm', c: 'r'}, '        RX6Power: -2.11dBm', '        RxPowerLowAlarm  : -10.4dBm'];
const CUE = [
  [a => { fire((async () => { for (let k = 0; k < 6; k++) { stage(a, k); await a.sleep(900); } stage(a, 0); })()); a.chip(600, 232, 'หกขั้นเดียวกันทุกเคส'); },
   a => { stage(a, 0); failLog(a, 1); hp(a, ['x22h17']); portLed(a, 17, false); M.fib[17] = 'lane'; chipAt(a, [PC[17], 9.4, 1.4], -40, -30, 'พอร์ต 17 = Ethernet128 ไฟลิงก์ดับ', 'bad'); },
   a => { stage(a, 1); lanBurst(a); fire(tType(a, SW, 'show interfaces status Ethernet128', OUT_ST)); chipAt(a, [-3, 12.4, .6], -20, -24, 'Admin up, Oper down: ไม่ใช่ค่าตั้ง', 'may'); },
   a => { lanBurst(a); fire(tType(a, SW, 'show interfaces transceiver presence Ethernet128', ['Port         Presence', {t: 'Ethernet128  Present', c: 'g'}])); hp(a, ['x22hm17']); chipAt(a, [PC[17], 9, 1.2], -30, -30, 'Present: เครื่องเห็นโมดูล'); },
   a => { stage(a, 2); lanBurst(a); setEv(a, {mode: 'dom', lanes: DUST.slice(), show: 0}); fire((async () => { for (let n = 1; n <= 8; n++) { await a.sleep(380); setEv(a, {show: n}); } })()); fire(tType(a, SW, 'show interfaces transceiver eeprom --dom Ethernet128 | grep -E "RX[1-8]Power|RxPowerLow"', OUT_DOM)); hp(a, ['x22hev']); a.chip(600, 232, 'lane อื่นราว -2 dBm แต่ lane 5 เป็น -inf', 'bad'); },
   a => { hp(a, ['x22hev', 'x22hA']); a.chip(600, 232, '-inf = 0 mW ไม่มีแสงถึง lane 5', 'bad'); fire((async () => { for (let k = 0; k < 6; k++) { const l = a.q('.x22-alarm'); if (l) l.style.strokeWidth = k % 2 ? 2 : 4; await a.sleep(400); } })()); },
   a => { fire((async () => { const from = DUST.slice(); await a.tween(1400, e => setEv(a, {lanes: from.map((d, i) => d === -Infinity ? (e > .5 ? WEAK[i] : -Infinity) : d + (WEAK[i] - d) * e)})); M.fib[17] = 'weak'; a.chip(600, 232, 'ถ้าเป็นแบบนี้: แสงอ่อนทุก lane ไล่ตัวส่งและทางทั้งเส้น', 'may'); await a.sleep(4200); setEv(a, {lanes: DUST.slice()}); M.fib[17] = 'lane'; a.chip(600, 232, 'เคสนี้ตก lane เดียว: ไล่หัวไฟเบอร์ก่อน'); })()); },
   a => { repB(a, 1, 3); hp(a, []); a.chip(600, 232, 'status, presence แล้วจึง DOM และเก็บหลักฐานก่อนแตะ'); }],
  [a => { stage(a, 3); fire(tType(a, SW, 'show interfaces transceiver eeprom --dom Ethernet128 > dom_Ethernet128.txt')); lanBurst(a); a.chip(600, 232, 'save หน้าจอ DOM ลงไฟล์ก่อนแตะ'); },
   a => { hp(a, ['x22hA']); M.fib[17] = 'out'; portLed(a, 17, false); fire(move(a, 'pull', 1, 1100)); chipAt(a, [PC[17], 10.5, .6], -30, -10, 'ถอดสายออกจากโมดูลก่อนส่อง', 'may'); },
   a => { scope(a, true); dust(a, true); chipAt(a, [PC[17], 10.5, .6], -30, -10, 'ส่องเห็นฝุ่นตรงเส้นของ lane 5', 'bad'); fire((async () => { await a.sleep(3200); dust(a, false); chipAt(a, [PC[17], 10.5, .6], -30, -10, 'เช็ดแล้วส่องซ้ำจนสะอาด'); })()); },
   a => { scope(a, false); fire((async () => { await move(a, 'pull', 0, 700); M.fib[17] = 'lane'; a.chip(600, 232, 'ถ้ายัง -inf: สลับสาย A กับสาย B', 'may'); hp(a, ['x22hA', 'x22hB']); await Promise.all([move(a, 'A', 1), move(a, 'B', 1)]); M.fib[18] = 'lane'; M.fib[17] = 'ok'; portLed(a, 17, true); portLed(a, 18, false); a.chip(600, 232, 'อาการตามสายไปพอร์ต 18 = สายเสีย', 'bad'); })()); },
   a => { fire((async () => { await Promise.all([move(a, 'A', 0), move(a, 'B', 0)]); M.fib[18] = 'ok'; M.fib[17] = 'lane'; portLed(a, 18, true); portLed(a, 17, false); hp(a, ['x22hm17', 'x22hm18']); a.chip(600, 232, 'ไม่ตามสาย: สลับโมดูล M1 กับ M2', 'may'); await Promise.all([move(a, 'M1', 1), move(a, 'M2', 1)]); await a.sleep(2200); a.chip(600, 232, 'ยังค้างที่พอร์ต 17: ดู TX อีกฝั่ง แล้วค่อยสงสัยช่องหรือบอร์ด', 'may'); await Promise.all([move(a, 'M1', 0), move(a, 'M2', 0)]); })()); },
   a => { stage(a, 4); hp(a, ['x22h17']); setEv(a, {mode: 'dom', lanes: DUST.slice(), show: 8}); fire((async () => { await a.tween(1600, e => setEv(a, {lanes: DUST.map((d, i) => i === 4 ? (e < .05 ? -Infinity : -16 + 13.9 * e) : d)})); setEv(a, {lanes: GOOD.slice()}); })()); M.fib[17] = 'ok'; portLed(a, 17, true); chipAt(a, [PC[17], 9.4, 1.4], -40, -30, 'RX5Power -2.10 dBm ลิงก์ขึ้น'); },
   a => { lanBurst(a, 5000); fire(tType(a, SW, 'sonic-clear counters').then(() => tType(a, SW, 'show interfaces counters fec-stats | grep -E "IFACE|Ethernet128 "', ['      IFACE  STATE  FEC_CORR  FEC_UNCORR  FEC_PRE_BER', {t: 'Ethernet128      U   812,664           0      4.1e-09', c: 'g'}]))); a.chip(600, 232, 'ลิงก์ขึ้นแล้วยังต้องดู FEC_UNCORR = 0', 'may'); },
   a => { stage(a, 5); repB(a, 1, 6); hp(a, []); a.chip(600, 232, 'FEC_UNCORR 1,204 และเพิ่ม = ไม่ผ่าน, เคสนี้ได้ 0'); }],
  [a => { stage(a, 0); failLog(a, 2); hp(a, ['x22hpsu2']); led(a, 'x22led1', 'off'); M.ac[1] = false; fire(move(a, 'cord', 1, 700)); chipAt(a, [15.05, 2.4, 1.4], -170, -36, 'PSU2 ไม่มีไฟออก ไฟด้านหลังดับ', 'bad'); },
   a => { stage(a, 1); hp(a, ['x22htest', 'x22hbmc']); lanBurst(a, 5000); fire(tType(a, TS, 'B="ipmitool -I lanplus -H 10.0.7.13 -U admin -E"')); chipAt(a, [1.75, 6.4, .8], -40, -40, 'อย่าเพิ่งดึง PSU: save SEL ก่อน', 'may'); },
   a => { stage(a, 2); lanBurst(a, 4000); fire(tType(a, TS, '$B sel elist | tee sel_SW8A1234567.txt | tail -2', [{t: '   b | 10:58:41 | PSU2 | Power Supply AC lost | Asserted', c: 'r'}, '   c | 10:58:43 | FAN_PSU2 | Lower Critical going low | Asserted', {t: '# (ตัดคอลัมน์วันที่ออก) ยังไม่มี Deasserted = ยังไม่หาย', c: 'p'}])); hp(a, ['x22hbmc']); chipAt(a, [1.75, 6.4, .8], -40, -40, 'AC lost Asserted 10:58:41'); },
   a => { M.i2c = true; hp(a, ['x22hpsu2', 'x22hcpu']); setEv(a, {mode: 'bits', word: 0x2848, nbit: 0, vin: 0, vout: 0, note: ''}); fire(tType(a, SW, 'sensors pmbus-i2c-10-58', [{t: 'vin:      0.00 V  ALARM (LCRIT)', c: 'r'}, {t: 'vout1:    0.00 V  ALARM (LCRIT)', c: 'r'}])); chipAt(a, [15.05, 2.4, 1.4], -170, -36, 'vin ปกติราว 230 V, vout1 ราว 12 V', 'may'); },
   a => { fire(tType(a, SW, 'sudo cat /sys/kernel/debug/pmbus/hwmon6/status0', [{t: '0x2848', c: 'r'}])); hp(a, ['x22hev']); fire((async () => { for (let n = 1; n <= 16; n++) { setEv(a, {nbit: n}); await a.sleep(260); } })()); a.chip(600, 232, '0x2848 = บิต 3, 6, 11, 13'); },
   a => { stage(a, 3); M.i2c = false; setEv(a, {nbit: 16, note: 'ไฟขาเข้าต่ำจน PSU ปิดตัวเอง: ไล่สาย AC และ PDU ก่อน'}); hp(a, ['x22hcord', 'x22hpdu']); chipAt(a, [14.2, -2.4, .8], -150, -30, 'INPUT + VIN_UV: ไล่ทางไฟเข้าก่อน', 'bad'); },
   a => { hp(a, ['x22hcord', 'x22hpsu2']); chipAt(a, [14.2, -2.4, .8], -190, -30, 'ย้ายช่อง PDU, ยังไม่มีไฟ ใส่ PSU ดี, จดเวลาทุกครั้ง', 'may'); fire((async () => { for (let k = 0; k < 3; k++) { await move(a, 'cord', 1.5, 600); await move(a, 'cord', 1, 600); } })()); },
   a => { stage(a, 4); fire((async () => { await move(a, 'cord', 0, 900); M.ac[1] = true; led(a, 'x22led1', ''); M.i2c = true; await tType(a, SW, 'sudo cat /sys/kernel/debug/pmbus/hwmon6/status0', [{t: '0x0000', c: 'g'}]); M.i2c = false; setEv(a, {word: 0, vin: 231, vout: 12.04, note: ''}); stage(a, 5); repB(a, 2, 6); })()); hp(a, ['x22hpsu']); chipAt(a, [13.35, 2.4, 1.4], -190, -36, 'เสียบหัวสายใหม่: 0x0000, vin 231 V ห้ามดึง PSU1', 'may'); }],
  [a => { stage(a, 0); failLog(a, 3); lanes(a, 2, true); modLift(a, 4); hp(a, ['x22hlane']); chipAt(a, [5.4, 4, .6], -60, -50, '01:00.0 ได้ 16GT/s x2 สเปก 32GT/s x4', 'bad'); },
   a => { setEv(a, {mode: 'pcie', sp: 16, w: 2, aer: 1873, aerOn: false}); hp(a, ['x22hlane', 'x22hev']); a.chip(600, 232, 'วิ่งได้ 2 lane และช้าลงครึ่งหนึ่ง: เหลือราว 1 ใน 4'); },
   a => { stage(a, 1); lanBurst(a); fire(tType(a, SW, 'sudo lspci -s 01:00.0 -vv | grep -E "LnkCap:|LnkSta:"', ['  LnkCap: Port #0, Speed 32GT/s, Width x4, ASPM not supported', {t: '  LnkSta: Speed 16GT/s (downgraded), Width x2 (downgraded)', c: 'r'}])); hp(a, ['x22hasic']); chipAt(a, [8.7, 4.6, 1.2], -40, -40, 'เทียบ LnkSta กับสเปกสินค้า'); },
   a => { lanBurst(a); fire(tType(a, SW, 'sudo lspci -s 00:01.0 -vv | grep LnkSta:', ['  LnkSta: Speed 16GT/s, Width x2'])); hp(a, ['x22hcpu']); chipAt(a, [2.5, 3.9, .8], -40, -50, 'ฝั่ง root port ไม่มีคำว่า downgraded', 'may'); },
   a => { stage(a, 2); lanBurst(a); fire(tType(a, SW, 'sudo dmesg -t | grep -o "AER: .*" | tail -2', [{t: 'AER: PCIe Bus Error: severity=Corrected, type=Physical Layer', c: 'y'}, 'AER:    [ 0] RxErr                  (First)'])); hp(a, ['x22hlane']); a.chip(600, 232, 'Corrected แก้เองได้, Uncorrected = FAIL ทันที', 'may'); },
   a => { setEv(a, {aer: 1873}); fire(tType(a, SW, 'cat $P/aer_dev_correctable; sleep 60; cat $P/aer_dev_correctable', ['Receiver Error 1873', {t: 'Receiver Error 2210', c: 'r'}])); hp(a, ['x22hev']); fire(a.tween(4000, e => setEv(a, {aer: Math.round(1873 + 337 * e)}))); a.chip(600, 232, '1873 เป็น 2210 ใน 60 วินาที: ยังเพิ่ม', 'bad'); },
   a => { stage(a, 3); hp(a, ['x22hcpu']); chipAt(a, [2.5, 3.9, .8], -60, -50, 'ปิดเปิดครั้งเดียว แล้วถอดเสียบ CPU module (ใส่สายรัดข้อมือ)', 'may'); fire((async () => { await a.sleep(1200); await a.tween(900, e => modLift(a, 4 + 16 * e)); await a.sleep(800); await a.tween(900, e => modLift(a, 20 - 20 * e)); })()); },
   a => { stage(a, 4); modLift(a, 0); lanes(a, 4, false); setEv(a, {sp: 32, w: 4, aer: 0}); fire(tType(a, SW, 'sudo lspci -s 01:00.0 -vv | grep LnkSta:', [{t: '  LnkSta: Speed 32GT/s, Width x4', c: 'g'}])); fire(a.sleep(2500).then(() => { stage(a, 5); repB(a, 3, 6); })); hp(a, ['x22hlane']); chipAt(a, [5.4, 4, .6], -60, -50, 'เสียบใหม่: 32GT/s x4, AER ไม่เพิ่ม'); }]
];

/* ---------- lab ---------- */
const SCN = [
  {id: 'dust', c: 1, v: 0}, {id: 'weak', c: 1, v: 1}, {id: 'cord', c: 2, v: 2}, {id: 'psu', c: 2, v: 3}, {id: 'seat', c: 3, v: 4}];
const VERD = ['หัวไฟเบอร์สกปรก lane เดียวไม่มีแสง', 'แสงอ่อนทั้งเส้น ไล่ตัวส่งอีกฝั่งและทางเดินทั้งเส้น', 'ไฟขาเข้าหาย สาย AC หรือ PDU', 'PSU2 เสียเอง', 'CPU module เสียบไม่สุด'];
const RIGHT = {1: ['st', 'pr', 'dom'], 2: ['sel', 'sen', 'sw'], 3: ['ls', 'aer', 'cnt']};
let LB;
const LOOK = [
  ['st', 'show interfaces status'], ['pr', 'transceiver presence'], ['dom', 'eeprom --dom'], ['fec', 'fec-stats หลังวิ่ง traffic'],
  ['sel', '$B sel elist | tee ไฟล์'], ['sen', 'sensors pmbus-i2c-10-58'], ['sw', 'cat .../status0'],
  ['ls', 'lspci -vv | grep Lnk'], ['aer', 'dmesg | grep AER'], ['cnt', 'aer_dev_correctable สองครั้ง']];
const TOUCH = [
  ['clean', 'ถอดสาย ส่อง และเช็ดหัวไฟเบอร์'], ['swc', 'สลับสายกับพอร์ต 18'], ['swm', 'สลับโมดูลกับพอร์ต 18'],
  ['cord', 'เสียบสาย AC ของ PSU2 ใหม่ / ย้ายช่อง PDU'], ['gpsu', 'ใส่ PSU ที่ดีในช่อง 2'], ['pull1', 'ดึง PSU1 ออก'], ['clr', '$B sel clear'],
  ['pc', 'chassis power cycle หนึ่งครั้ง'], ['seat', 'ถอดเสียบ CPU module (ใส่สายรัดข้อมือ)']];
function labOut(id) {
  const s = LB.s.id, fx = LB.fixed;
  const lanesNow = s === 'weak' ? WEAK : s === 'dust' && !fx ? DUST : GOOD;
  switch (id) {
    case 'st': return [OUT_ST[0], (s === 'dust' || s === 'weak') && !fx ? {t: OUT_ST[1], c: 'r'} : 'Ethernet128  128,...,135   800G  9100  etp17    up     up'];
    case 'pr': return ['Port         Presence', 'Ethernet128  Present'];
    case 'dom': return lanesNow.filter((_, i) => i >= 3 && i <= 5).map((d, i) => ({t: `        RX${i + 4}Power: ${d === -Infinity ? '-inf' : d.toFixed(2)}dBm`, c: d < LOWA ? 'r' : ''})).concat(['        RxPowerLowAlarm  : -10.4dBm']);
    case 'fec': return (s === 'dust' || s === 'weak') && !fx ? [{t: '# พอร์ตยังไม่ขึ้น วิ่ง traffic ไม่ได้', c: 'p'}] : ['      IFACE  STATE  FEC_CORR  FEC_UNCORR  FEC_PRE_BER', {t: 'Ethernet128      U   812,664           0      4.1e-09', c: 'g'}];
    case 'sel': return LB.cleared ? [{t: '# SEL ว่าง หลักฐานถูกล้างไปแล้ว', c: 'r'}] : s === 'cord' ? [{t: '   b | 10:58:41 | PSU2 | Power Supply AC lost | Asserted', c: 'r'}, '   c | 10:58:43 | FAN_PSU2 | Lower Critical going low | Asserted'].concat(fx ? [{t: '   d | 11:20:05 | PSU2 | Power Supply AC lost | Deasserted', c: 'g'}] : []) : ['   9 | 09:14:02 | PSU1 | Presence detected | Asserted', '   a | 09:14:02 | PSU2 | Presence detected | Asserted'];
    case 'sen': return s === 'cord' && !fx ? [{t: 'vin:      0.00 V  ALARM (LCRIT)', c: 'r'}, {t: 'vout1:    0.00 V  ALARM (LCRIT)', c: 'r'}] : s === 'psu' && !fx ? ['vin:    229.00 V', {t: 'vout1:    0.00 V  ALARM (LCRIT)', c: 'r'}] : ['vin:    230.00 V', 'vout1:   12.04 V'];
    case 'sw': return [{t: s === 'cord' && !fx ? '0x2848' : s === 'psu' && !fx ? '0x8840' : '0x0000', c: (s === 'cord' || s === 'psu') && !fx ? 'r' : 'g'}];
    case 'ls': return s === 'seat' && !fx ? ['  LnkCap: Port #0, Speed 32GT/s, Width x4, ASPM not supported', {t: '  LnkSta: Speed 16GT/s (downgraded), Width x2 (downgraded)', c: 'r'}] : ['  LnkCap: Port #0, Speed 32GT/s, Width x4, ASPM not supported', {t: '  LnkSta: Speed 32GT/s, Width x4', c: 'g'}];
    case 'aer': return s === 'seat' && !fx ? [{t: 'AER: PCIe Bus Error: severity=Corrected, type=Physical Layer', c: 'y'}] : [{t: '# ไม่มีบรรทัด AER ใหม่', c: 'p'}];
    case 'cnt': return s === 'seat' && !fx ? ['Receiver Error 1873', {t: 'Receiver Error 2210   # อีก 60 วินาที', c: 'r'}] : ['Receiver Error 0', 'Receiver Error 0   # อีก 60 วินาที ไม่เพิ่ม'];
  }
  return [];
}
const LCMD = {st: [SW, 'show interfaces status Ethernet128'], pr: [SW, 'show interfaces transceiver presence Ethernet128'], dom: [SW, 'show interfaces transceiver eeprom --dom Ethernet128 | grep Power'],
  fec: [SW, 'show interfaces counters fec-stats | grep Ethernet128'], sel: [TS, '$B sel elist | tee sel_SW8A1234567.txt | tail -2'], sen: [SW, 'sensors pmbus-i2c-10-58'],
  sw: [SW, 'sudo cat /sys/kernel/debug/pmbus/hwmon6/status0'], ls: [SW, 'sudo lspci -s 01:00.0 -vv | grep -E "LnkCap:|LnkSta:"'], aer: [SW, 'sudo dmesg -t | grep -o "AER: .*" | tail -1'],
  cnt: [SW, 'cat $P/aer_dev_correctable; sleep 60; cat $P/aer_dev_correctable']};
function labEvidence(api, id) {
  const s = LB.s.id, fx = LB.fixed;
  if (id === 'dom') setEv(api, {mode: 'dom', lanes: (s === 'weak' ? WEAK : s === 'dust' && !fx ? DUST : GOOD).slice(), show: 8});
  if (id === 'sw' || id === 'sen') { const w = s === 'cord' && !fx ? 0x2848 : s === 'psu' && !fx ? 0x8840 : 0; setEv(api, {mode: 'bits', word: w, nbit: 16, vin: s === 'cord' && !fx ? 0 : s === 'psu' && !fx ? 229 : 230, vout: w ? 0 : 12.04, note: ''}); }
  if (id === 'ls' || id === 'cnt') setEv(api, {mode: 'pcie', sp: s === 'seat' && !fx ? 16 : 32, w: s === 'seat' && !fx ? 2 : 4, aer: s === 'seat' && !fx ? 2210 : 0, aerOn: false});
}
function labApplyScene(api) {
  const s = LB.s.id, fx = LB.fixed;
  portLed(api, 17, !((s === 'dust' || s === 'weak') && !fx)); M.fib[17] = s === 'weak' ? 'weak' : s === 'dust' && !fx ? 'lane' : 'ok';
  const psuBad = (s === 'cord' || s === 'psu') && !fx; led(api, 'x22led1', psuBad ? (s === 'psu' ? 'amb' : 'off') : ''); M.ac[1] = !(s === 'cord' && !fx);
  if (s === 'cord') { T.cord = fx ? 0 : 1; applyPos(api); }
  lanes(api, s === 'seat' && !fx ? 2 : 4, s === 'seat' && !fx); modLift(api, s === 'seat' && !fx ? 4 : 0);
  if (LB.pulled) { led(api, 'x22led0', 'off'); M.ac[0] = false; }
}
async function labDo(api, kind, id) {
  if (!LB || !LB.s || LB.busy) return; LB.busy = true;
  try {
    if (kind === 'look') {
      if (!LB.looked.includes(id)) LB.looked.push(id);
      if (LB.touched.length && LB.lastTouch && !LB.measured) LB.measured = true;
      const [pr, cmd] = LCMD[id];
      M.lan = true; hp(api, pr === TS ? ['x22htest', 'x22hbmc'] : ['x22htest']);
      if (id === 'sen' || id === 'sw') M.i2c = true;
      await Promise.all([spin(api, 1600), tType(api, pr, cmd, labOut(id))]);
      M.lan = false; M.i2c = false; labEvidence(api, id);
      if (id === 'sel' && !LB.cleared) LB.saved = true;
      LB.log.push(id);
    } else {
      const s = LB.s.id;
      if (!LB.touched.length) LB.touchedBeforeRead = !RIGHT[LB.s.c].every(c => LB.looked.includes(c));
      if (LB.lastTouch && !LB.measured) LB.twoAtOnce = true;
      LB.touched.push(id); LB.lastTouch = id; LB.measured = false;
      let msg = '', cls = '';
      if (id === 'clean') { scope(api, true); M.fib[17] = 'out'; await move(api, 'pull', 1, 700); await spin(api, 1400); if (s === 'dust') { LB.fixed = true; msg = 'ส่องเจอฝุ่นตรงเส้นของ lane 5 เช็ดแล้วส่องผ่าน'; } else msg = 'หัวไฟเบอร์สะอาดทั้งสองปลาย เสียบกลับแล้ว'; await move(api, 'pull', 0, 700); scope(api, false); }
      else if (id === 'swc') { await Promise.all([move(api, 'A', 1), move(api, 'B', 1)]); await spin(api, 900); msg = s === 'dust' && !LB.fixed ? 'อาการตามสายไปพอร์ต 18 แปลว่าสายหรือหัวสายมีปัญหา' : s === 'weak' ? 'อาการไม่ตามสาย พอร์ต 17 ยังต่ำทุก lane' : 'ไม่มีอะไรเปลี่ยน อาการนี้ไม่เกี่ยวกับสายไฟเบอร์'; await Promise.all([move(api, 'A', 0), move(api, 'B', 0)]); }
      else if (id === 'swm') { await Promise.all([move(api, 'M1', 1), move(api, 'M2', 1)]); await spin(api, 900); msg = s === 'weak' ? 'อาการไม่ตามโมดูล ยังค้างที่พอร์ต 17 ให้ดู TX ของอีกฝั่ง' : s === 'dust' && !LB.fixed ? 'อาการไม่ตามโมดูล ยังอยู่ที่พอร์ต 17' : 'ไม่มีอะไรเปลี่ยน อาการนี้ไม่เกี่ยวกับโมดูลแสง'; await Promise.all([move(api, 'M1', 0), move(api, 'M2', 0)]); }
      else if (id === 'cord') { await move(api, 'cord', 0, 800); await spin(api, 800); if (s === 'cord') { LB.fixed = true; msg = 'หัวสาย AC เสียบไม่สุด เสียบใหม่แล้วไฟเข้า (จดเวลาไว้แยกใน SEL)'; } else msg = s === 'psu' ? 'ย้ายช่อง PDU แล้ว PSU2 ก็ยังไม่มีไฟออก' : 'ไม่มีอะไรเปลี่ยน'; }
      else if (id === 'gpsu') { if (s === 'cord' && !LB.fixed) LB.psuFirst = true; await spin(api, 1400); if (s === 'psu' || s === 'cord') { LB.fixed = true; msg = s === 'psu' ? 'PSU ตัวที่ดีในช่อง 2 มีไฟออก แปลว่า PSU ตัวเดิมเสีย' : 'มีไฟแล้ว แต่ยังไม่รู้ว่าเสียที่สายหรือที่ PSU เพราะเปลี่ยนก่อนไล่ทางไฟเข้า'; } else msg = 'ไม่มีอะไรเปลี่ยน'; }
      else if (id === 'pull1') { const dead = (s === 'cord' || s === 'psu') && !LB.fixed; LB.pulled = dead; if (dead) { LB.trap = 'pull'; M.ac = [false, false]; led(api, 'x22led0', 'off'); lanes(api, 0, true); msg = 'PSU2 ยังไม่มีไฟ ดึง PSU1 แล้วเครื่องดับกลางการทดสอบ'; cls = 'bad'; } else msg = 'เครื่องยังมีไฟจาก PSU2 แต่การดึง PSU ทำให้ SEL มีเหตุการณ์ใหม่ปนเข้ามา'; await spin(api, 900); }
      else if (id === 'clr') { if (!LB.saved) { LB.cleared = true; LB.trap = LB.trap || 'clear'; msg = 'ล้าง SEL ก่อน save ลงไฟล์ เหตุการณ์ที่ลบเอาคืนไม่ได้'; cls = 'bad'; } else msg = 'ล้างแล้ว แต่หลักฐานยังอยู่ในไฟล์ ควรล้างเฉพาะเมื่อขั้นตอนบอก'; await spin(api, 700); }
      else if (id === 'pc') { LB.pc = (LB.pc || 0) + 1; if (LB.pc > 1) LB.loop = true; await api.tween(1200, e => { lanes(api, e < .5 ? 0 : (s === 'seat' && !LB.fixed ? 2 : 4), true); }); msg = LB.pc > 1 ? 'ปิดเปิดซ้ำอีกรอบ ห้ามวนรีบูตจนกว่าจะผ่าน' : s === 'seat' && !LB.fixed ? 'ปิดเปิดหนึ่งครั้งแล้ว อาการเดิม 16GT/s x2' : 'ปิดเปิดแล้ว อาการเดิม'; if (LB.pc > 1) cls = 'bad'; }
      else if (id === 'seat') { await api.tween(800, e => modLift(api, 4 + 16 * e)); await spin(api, 600); await api.tween(800, e => modLift(api, 20 - 20 * e)); if (s === 'seat') { LB.fixed = true; msg = 'ขอบด้านหนึ่งของ CPU module ลอยอยู่ เสียบใหม่ให้สุดแล้ว'; } else msg = 'เสียบใหม่แล้ว ไม่มีอะไรเปลี่ยน'; }
      labApplyScene(api);
      tPush(api, {t: '# ' + msg, c: cls === 'bad' ? 'r' : 'p'}); api.chip(600, 232, msg, cls || '');
      LB.acts.push(TOUCH.find(t => t[0] === id)[1] + ': ' + msg);
    }
  } finally { LB.busy = false; }
  labStage(api); labCard(api); labB(api); api.side(labSide(api));
}
function labStage(api) { if (!LB || !LB.s) return; const r3 = RIGHT[LB.s.c].every(c => LB.looked.includes(c)); stage(api, LB.verdict >= 0 ? 5 : LB.fixed ? 4 : LB.touched.length ? 3 : r3 ? 2 : LB.looked.length ? 1 : 0); }
function labCard(api) {
  const off = !LB || !LB.s;
  const b = (k, id, t) => `<button data-${k}="${id}" ${off ? 'disabled' : ''} aria-pressed="${!off && (k === 'l' ? LB.looked.includes(id) : k === 't' ? LB.touched.includes(id) : LB.verdict === +id)}">${t}</button>`;
  api.cardA('เลือกคำสั่งถัดไปเอง', off ? 'กดสุ่มเคสใหม่ก่อน' : 'ดูก่อน แตะทีละอย่าง แล้ววัดซ้ำ', `<p class="defnote" style="margin:12px 16px 0"><b>ดู (ยังไม่แตะของ)</b></p><div class="defs">${LOOK.map(([id, t]) => b('l', id, `<span class="x22-mono">${E(t)}</span>`)).join('')}</div>
   <p class="defnote" style="margin:0 16px"><b>แตะของ</b></p><div class="defs">${TOUCH.map(([id, t]) => b('t', id, E(t))).join('')}</div>
   <p class="defnote" style="margin:0 16px"><b>สาเหตุคือ</b></p><div class="defs">${VERD.map((t, k) => b('v', k, E(t))).join('')}</div>`);
  api.A.onclick = e => { const t = e.target.closest('[data-l],[data-t],[data-v]'); if (!t || t.disabled) return; if (t.dataset.l) fire(labDo(api, 'look', t.dataset.l)); else if (t.dataset.t) fire(labDo(api, 'touch', t.dataset.t)); else { LB.verdict = +t.dataset.v; labStage(api); labCard(api); labB(api); api.side(labSide(api)); } };
  api.A.oninput = null;
}
function labB(api) {
  if (!LB || !LB.s) { api.cardB('ใบซ่อม (เขียนเองระหว่างไล่)', 'ตัวอย่าง', '<div class="mes"><table><tbody><tr class="empty"><td colspan="2">ยังไม่มีเคส กดสุ่มเคสใหม่</td></tr></tbody></table></div>'); return; }
  const f = FAIL[LB.s.c][1].t, ev = LB.log.map(id => LOOK.find(x => x[0] === id)[1]);
  const row = (k, v) => `<tr><td class="x22-k">${k}</td><td>${v}</td></tr>`;
  api.cardB('ใบซ่อม (เขียนเองระหว่างไล่)', 'ตัวอย่าง', `<div class="mes"><table><tbody>${row('อาการ', E(f.slice(9)))}${row('ข้อมูลที่เก็บ', ev.length ? E([...new Set(ev)].join(', ')) : '<span class="x22-dim">ยังไม่ได้เก็บ</span>')}${row('สิ่งที่ทำ', LB.acts.length ? LB.acts.map(E).join('<br>') : '<span class="x22-dim">ยังไม่ได้แตะของ</span>')}${row('สาเหตุ', LB.verdict >= 0 ? E(VERD[LB.verdict]) : '<span class="x22-dim">ยังไม่สรุป</span>')}</tbody></table></div>`);
}
function labSide(api) {
  if (!LB || !LB.s) return `<div class="blk stepc"><h3><i>?</i>ไล่เคสเอง</h3><p>กด <b>สุ่มเคสใหม่</b> แล้วจะได้บรรทัด FAIL หนึ่งบรรทัดจากสถานี ให้เลือกคำสั่งถัดไปเองจนชี้ได้ว่าชิ้นไหนเสีย</p></div>`;
  const ck = (ok, t, bad) => `<li>${api.res(ok ? 'ทำแล้ว' : bad ? 'พลาด' : 'ยัง', ok ? 'ok' : bad ? 'bad' : 'may')} ${t}</li>`;
  const r3 = RIGHT[LB.s.c], read3 = r3.every(c => LB.looked.includes(c));
  let res = '';
  if (LB.verdict >= 0) {
    const ok = LB.verdict === LB.s.v;
    const why = {dust: 'lane 5 เป็น -inf ขณะที่ lane อื่นราว -2 dBm หลังเช็ดหัวไฟเบอร์แล้วลิงก์ขึ้น ต้องดู FEC_UNCORR ให้เป็น 0 ก่อนปล่อย', weak: 'ทุก lane ต่ำพอ ๆ กันใต้ LowAlarm เช็ดแล้วยังเท่าเดิม สลับสายและโมดูลแล้วอาการไม่ตาม จึงไล่ TX ของอีกฝั่งและทางเดินทั้งเส้น', cord: 'SEL มี AC lost Asserted, vin 0 V และ STATUS_WORD 0x2848 มีบิต INPUT กับ VIN_UV เสียบหัวสาย AC ใหม่แล้วไฟกลับมา', psu: 'vin 229 V ไฟเข้าปกติ แต่ 0x8840 คือบิต VOUT, POWER_GOOD# และ OFF ไม่มีไฟออก ใส่ PSU ที่ดีแล้วมีไฟ จึงเป็นที่ตัว PSU', seat: 'LnkSta 16GT/s x2 ต่ำกว่าสเปก ตัวนับ AER ยังเพิ่ม ปิดเปิดหนึ่งครั้งอาการเดิม เสียบ CPU module ใหม่แล้วได้ 32GT/s x4'}[LB.s.id];
    res = `<div class="blk ${ok ? 'stepc' : 'miss'}"><h3><i>${ok ? '✓' : '✕'}</i>${ok ? 'สรุปถูก' : 'ยังไม่ใช่'}</h3><p>${ok ? why : 'กลับไปดูหลักฐานบนจอและแผงมุมขวาบนอีกครั้ง อาการตามของไปไหน หรือบิตไหนเป็นหนึ่ง'}</p></div>`;
  }
  const traps = [LB.touchedBeforeRead && 'แตะของก่อนอ่านครบสามคำสั่ง', LB.twoAtOnce && 'แตะสองอย่างติดกันโดยไม่วัดซ้ำ จึงไม่รู้ว่าอะไรแก้', LB.trap === 'pull' && 'ดึง PSU1 ตอน PSU2 ยังไม่มีไฟ เครื่องดับ', LB.cleared && 'สั่ง sel clear ก่อน save หลักฐานหายถาวร', LB.loop && 'ปิดเปิดเครื่องมากกว่าหนึ่งครั้ง', LB.psuFirst && 'เปลี่ยน PSU ก่อนไล่สาย AC และ PDU'].filter(Boolean);
  return `<div class="blk stepc"><h3><i>${LB.s.c}</i>เคสนี้: ${E(FAIL[LB.s.c][1].t.slice(15))}</h3><p>อ่านก่อนแตะ แตะทีละอย่าง วัดซ้ำ แล้วเลือกสาเหตุใต้การ์ด</p></div>
   <div class="blk"><ul class="x22-ck">${ck(read3, 'สามคำสั่งแรกของเคสนี้: ' + r3.map(c => LOOK.find(x => x[0] === c)[1]).join(', '))}${LB.s.c === 2 ? ck(LB.saved, 'save SEL ลงไฟล์ก่อนแตะ PSU', LB.cleared) : ''}${ck(LB.fixed && LB.measured, 'วัดซ้ำหลังแก้', false)}</ul></div>
   ${traps.length ? `<div class="blk miss"><h4>พลาดแล้ว</h4><ul>${traps.map(t => `<li>${E(t)}</li>`).join('')}</ul></div>` : ''}${res}`;
}

/* ---------- lesson ---------- */
TDX.add({
  id: 'b3-22',
  title: 'ไล่ของเสีย เคส 1–3 (พอร์ต, PSU, PCIe)',
  sub: 'บรรทัด FAIL จากสถานียังไม่ใช่คำตอบ ต้องไล่ด้วยคำสั่งจากทุกบทจน **ชี้ได้ว่าชิ้นไหนเสียและเพราะอะไร** แล้วเขียนใบซ่อมที่คนถัดไปตรวจซ้ำได้',
  cap: 'SW-800 ซีเรียล IP ค่าแสง ค่าตัวนับ และเวลาทั้งหมดเป็นตัวอย่าง แบบฟอร์มใบซ่อมจริงให้ถามพี่ที่หน้างาน',
  alt: 'tester-07 ต่อสาย LAN เข้าสวิตช์ SW-800 ที่เปิดฝา เห็นพอร์ต 17 และ 18 พร้อมโมดูลและสายไฟเบอร์ PSU สองตัวต่อสาย AC เข้า PDU CPU module ต่อ lane PCIe สี่เส้นไปชิปสวิตช์ มีจอเทอร์มินัลและแผงหลักฐานหกขั้นอยู่ด้านบน',
  view: [1040, 610],
  css: `
#scene .x22-tb{fill:#1d2328;stroke:#0d1013}#scene .x22-tt{font:600 12px var(--mono);fill:#9fb0bf!important}
#scene .x22-tl{font:500 12.5px var(--mono);fill:#e8ecef!important;white-space:pre}
#scene .x22-tl.p{fill:#9fe3b5!important}#scene .x22-tl.r{fill:#ff8a8a!important}#scene .x22-tl.g{fill:#7ee0a0!important}#scene .x22-tl.y{fill:#f4c64e!important}#scene .x22-tl.d{fill:#9fb0bf!important}
#scene .x22-evb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}
#scene .x22-stg rect{fill:var(--soft);stroke:var(--line);stroke-width:1}#scene .x22-stg text{font:600 11.5px var(--sans);fill:var(--ink2)!important}
#scene .x22-stg.done rect{fill:var(--gsoft);stroke:var(--g)}#scene .x22-stg.done text{fill:var(--g)!important}
#scene .x22-stg.on rect{fill:var(--y);stroke:var(--y)}#scene .x22-stg.on text{fill:#3a2900!important}
#scene .x22-et{font:600 12.5px var(--mono)}#scene .x22-et.r{fill:var(--r)!important}#scene .x22-et.g{fill:var(--g)!important}
#scene .x22-es{font:500 11px var(--mono);fill:var(--ink2)!important}#scene .x22-es.r{fill:var(--r)!important}
#scene .x22-ev{font:600 11px var(--mono)}#scene .x22-ev.r{fill:var(--r)!important}
#scene .x22-bar{fill:#2ab3c6}#scene .x22-bar.low{fill:var(--r)}
#scene .x22-alarm{stroke:var(--r);stroke-width:2;stroke-dasharray:6 4}
#scene .x22-bit{fill:var(--soft);stroke:var(--line);stroke-width:1}#scene .x22-bit.on{fill:var(--rsoft);stroke:var(--r);stroke-width:1.8}
#scene .x22-bt{font:700 12.5px var(--mono);fill:var(--ink2)!important}#scene .x22-bt.on{fill:var(--r)!important}
#scene .x22-bn{font:600 10.5px var(--mono);fill:var(--r)!important}
#scene .x22-pbox{fill:var(--soft);stroke:var(--fs);stroke-width:1.2}
#scene .x22-pl{stroke:#2e6fd8;stroke-width:3}#scene .x22-pl.dead{stroke:var(--r);stroke-dasharray:5 5;stroke-width:2}
#scene .x22-dot{opacity:0}#scene .x22-dot.on{opacity:1}
#scene .x22-dot.y{fill:var(--y);stroke:#7a5200;stroke-width:1}#scene .x22-dot.aq{fill:#4fd6e8;stroke:#0d5560;stroke-width:1}#scene .x22-dot.dim{fill:#4fd6e8;opacity:.35}
#scene .x22-dot.r{fill:var(--r);stroke:#7a1d1d;stroke-width:1}#scene .x22-dot.g{fill:#5fe08f;stroke:#0e5a2c;stroke-width:1}
#scene .x22-dot.o{fill:#ffb03a;stroke:#7a4b00;stroke-width:1}#scene .x22-dot.b{fill:#7fb2ff;stroke:#1b4f8a;stroke-width:1}
#scene .x22-blade{stroke:#aab2ba;stroke-width:3.2;stroke-linecap:round}#scene .x22-ring{fill:#15181b;stroke:#5c6167;stroke-width:1}
#scene .x22-trace{fill:none;stroke:#d8b45a;stroke-width:1.4;stroke-dasharray:3 3;opacity:.75}
#scene .x22-lane{stroke:#d8b45a;stroke-width:2.2}#scene .x22-lane.dead{stroke:var(--r);stroke-dasharray:4 4}
#scene .x22-cab{fill:none;stroke:#2f8fd8;stroke-width:3.4;stroke-linejoin:round}
#scene .x22-fib{fill:none;stroke:#2ab3c6;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
#scene .x22-cord{fill:none;stroke:#1a1a1a;stroke-width:3.6;stroke-linejoin:round}
#scene .x22-led{fill:#36d46f;stroke:#0c3a1d;stroke-width:.8}#scene .x22-led.off{fill:#4a4f55}#scene .x22-led.amb{fill:#f39a1e;stroke:#6b3d00}
#scene .x22-pled{fill:#3a3f45}#scene .x22-pled.on{fill:#36d46f}
#scene .x22-hl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x22-hl.on{opacity:1}
#scene .x22-ehl{fill:none;stroke:var(--y);stroke-width:3;opacity:0;transition:opacity .25s}#scene .x22-ehl.on{opacity:1}
#scene .nm{font:600 13.5px var(--mono)}#scene .sb{font:500 12px var(--sans);fill:var(--ink2)}
#scene .x22-lb{font:600 12px var(--mono);paint-order:stroke;stroke:var(--pan);stroke-width:4px;stroke-linejoin:round}
#scene .x22-port{fill:#14171a;stroke:#7d848b;stroke-width:1}#scene .x22-rj{fill:#0d0f11;stroke:#b8bec4;stroke-width:1}
#scene .x22-scr{fill:#1d2328;stroke:#0d1013;stroke-width:1}#scene .x22-scrl{stroke:#9fe3b5;stroke-width:1.4;opacity:.8}
#scene .x22-lead{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4;fill:none}
#scene #x22scope,#scene #x22dust,#scene #x22iscope,#scene #x22idust,#scene #x22igap{transition:opacity .4s}
#scene .x22-inb{fill:var(--pan);stroke:var(--line);stroke-width:1.2}#scene .x22-icage{fill:#14171a;stroke:#7d848b;stroke-width:2}#scene .x22-imod{fill:#c4c9cf;stroke:#7d848b}
#scene .x22-ifib{stroke:#2ab3c6;stroke-width:9;stroke-linecap:round}#scene .x22-icord{stroke:#1a1a1a;stroke-width:7}
#scene .x22-tag{font:700 10px var(--mono);fill:#14171a!important}#scene .x22-tagb{fill:#f4f4f0;stroke:#555;stroke-width:.7}
.x22-hot{color:var(--r);font-weight:700}.x22-mono{font:500 13px var(--mono)}.x22-dim{color:var(--ink2)}.x22-k{white-space:nowrap}
.x22-lab{align-self:center;font-size:13.5px;color:var(--ink2)}
.x22-lt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 16px 10px;font:500 13px var(--mono)}
.x22-lt span{border:1px solid var(--line2);padding:4px 6px;display:flex;flex-direction:column}.x22-lt span.low{border-color:var(--r);background:var(--rsoft);color:var(--r)}
.x22-lt b{font-weight:600;font-size:12px;color:var(--ink2)}.x22-lt small{font-size:11.5px;color:var(--ink2)}
.sl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 16px 10px;font-size:14px}.sl input[type=range]{flex:1;min-width:140px;accent-color:var(--blue)}
.fin{display:grid;gap:8px;padding:4px 16px 0}.fin label{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);gap:4px}
.fin input{height:42px;border:1px solid var(--line);background:var(--soft);padding:0 10px;font:500 16px var(--mono);color:var(--ink)}
.x22-fin{grid-template-columns:1fr 1fr}
.x22-ck{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px}
.defs button:disabled{opacity:.45}
`,
  steps: [
    {t: 'เคส 1 พอร์ต 17: อ่านก่อนแตะ',
      say: ['บทนี้เราจะไล่ของเสียจริงสามเคส ทุกเคสเดินหกขั้นเหมือนกัน คืออ่านอาการ พิมพ์สามคำสั่งแรก ดูสิ่งที่เห็น บีบวงหาตัวเสีย สรุปสาเหตุ แล้วเขียนใบซ่อม ดูแถบหกขั้นที่มุมขวาบนซึ่งจะเลื่อนไปตามที่ครูพูด',
        'เคสแรกเริ่มจากบรรทัด FAIL ของสถานี ขั้น port_link รอให้พอร์ตขึ้นครบหกสิบสี่พอร์ต แต่ขึ้นแค่หกสิบสาม และพอร์ตที่ขาดคือ Ethernet128 ซึ่งก็คือพอร์ต 17 ดูบรรทัดสีแดงบนจอเทอร์มินัล',
        'ก่อนจะแตะสายหรือโมดูล เราพิมพ์คำสั่งแรกคือ show interfaces status ซึ่งได้ Admin เป็น up แต่ Oper เป็น down แปลว่าพอร์ตเปิดอยู่แต่ลิงก์ไม่ขึ้น ปัญหาจึงไม่ใช่เรื่องค่าตั้ง',
        'คำสั่งที่สองคือ transceiver presence ซึ่งได้คำว่า Present แปลว่าเครื่องเห็นโมดูลที่เสียบอยู่ในพอร์ต 17 ดูโมดูลที่มีกรอบสีเหลือง',
        'คำสั่งที่สามคือ eeprom --dom ซึ่งอ่านกำลังแสงขาเข้าทีละ lane ดูแท่งแปดแท่งที่มุมขวาบน lane อื่นอยู่ราวลบสอง dBm แต่ lane 5 ไม่มีแท่งเลยและขึ้นว่า -inf',
        '-inf หมายถึงศูนย์มิลลิวัตต์ คือไม่มีแสงมาถึง lane นั้นเลย ส่วนเส้นประสีแดงที่ลบสิบจุดสี่คือ RxPowerLowAlarm ซึ่งเป็นเกณฑ์ที่โมดูลเก็บไว้ในตัวเอง',
        'ถ้าทุก lane ต่ำพอ ๆ กันจนอยู่ใต้เส้นนี้ อาการแบบนั้นไม่ใช่ฝุ่นเส้นเดียว แต่ต้องไล่ตัวส่งของอีกฝั่งและทางเดินทั้งเส้น ส่วนเคสนี้ตกแค่ lane เดียว เราจึงไล่หัวไฟเบอร์ก่อน',
        'จำลำดับไว้ว่า status แล้ว presence แล้วจึง DOM และต้องเก็บหลักฐานก่อนแตะของทุกครั้ง เพราะค่าที่ล้างไปแล้วหรือเหตุการณ์ที่ปนกันแล้วเอากลับมาไม่ได้'],
      p: 'ทุกเคสเดินหกขั้นเดียวกัน เคสพอร์ต 17 ลิงก์ไม่ขึ้นให้พิมพ์สามคำสั่งก่อนแตะของ คือ **status, presence แล้วจึง DOM** ถ้า lane เดียวเป็น `-inf` แปลว่าทางแสงเส้นนั้นไม่มีแสง ให้ไล่หัวไฟเบอร์ก่อน',
      photos: [{f: 'mpo_connector.jpg', t: 'หัว MPO ปลายสีดำคือหน้าที่ต้องส่องและเช็ด ไฟเบอร์หลายเส้นเรียงอยู่ในหัวเดียว แต่ละเส้นคือหนึ่ง lane'}, {f: 'qsfp28_sr4.jpg', t: 'โมดูลแบบนี้เสียบอยู่ในช่องพอร์ต ช่องสีดำด้านซ้ายคือที่เสียบหัวไฟเบอร์'}],
      kv: [['Admin up, Oper down', 'พอร์ตเปิดอยู่แต่ลิงก์ไม่ขึ้น ไม่ใช่เรื่องค่าตั้ง'], ['Present', 'เครื่องเห็นโมดูลในช่อง'], ['-inf dBm', '0 mW ไม่มีแสงมาถึง lane นั้น'], ['ทุก lane ต่ำพอ ๆ กันใต้ LowAlarm', 'ไม่ใช่ฝุ่นเส้นเดียว ไล่ตัวส่งและทางเดินทั้งเส้น']],
      mis: ['เปลี่ยนหลายอย่างพร้อมกัน แล้วไม่รู้ว่าอะไรแก้'],
      q: {q: 'พอร์ต 17 ขึ้น Present, lane อื่นราว -2 dBm แต่ RX5Power เป็น -inf ควรไล่อะไรก่อน', o: ['เปลี่ยนบอร์ดหลัก', 'ถอดสาย ส่อง และเช็ดหัวไฟเบอร์', 'แก้ค่าตั้งความเร็วของพอร์ต'], a: 1, w: 'lane เดียวไม่มีแสงขณะที่ lane อื่นปกติ แปลว่าทางแสงเส้นนั้นมีปัญหา จึงไล่หัวไฟเบอร์ก่อน'}},
    {t: 'เคส 1 บีบวง: สลับทีละอย่าง',
      say: ['ขั้นที่สี่คือบีบวงหาตัวเสีย ก่อนแตะอะไร ให้ save หน้าจอ DOM ลงไฟล์ไว้เป็นหลักฐานก่อน ดูคำสั่งบนจอที่ส่งผลลงไฟล์ dom_Ethernet128.txt',
        'จากนั้นถอดสายไฟเบอร์ออกจากโมดูลก่อนส่อง เพราะห้ามส่องหัวที่อีกปลายยังมีแสงอยู่ ดูสาย A ที่ถูกดึงออกจากพอร์ต 17',
        'ใช้กล้องส่องหัวไฟเบอร์ส่องทั้งสองปลาย ถ้าเห็นฝุ่นให้เช็ด แล้วส่องซ้ำจนสะอาด ในตัวอย่างนี้หัว MPO มีฝุ่นตรงเส้นของ lane 5',
        'ถ้าเช็ดแล้วยังเป็น -inf ให้สลับสายกับพอร์ต 18 ถ้าอาการตามสายไปอยู่พอร์ต 18 แปลว่าสายเสีย ดูสาย A กับสาย B ที่สลับช่องกัน',
        'ถ้าอาการไม่ตามสาย ให้สลับโมดูลต่อ ถ้าตามโมดูลไปแปลว่าโมดูลเสีย แต่ถ้ายังค้างที่พอร์ต 17 ให้ดู TX ของอีกฝั่ง แล้วค่อยสงสัยช่องเสียบหรือบอร์ด',
        'เคสนี้เช็ดแล้วเสียบกลับ RX5Power กลับมาเป็นลบสองจุดหนึ่งศูนย์ dBm และลิงก์ขึ้น ดูแท่งของ lane 5 ที่โผล่ขึ้นมา และไฟของพอร์ต 17 ที่ติดเขียว',
        'แต่ลิงก์ขึ้นยังไม่ได้แปลว่าสัญญาณดี ต้องล้างตัวนับด้วย sonic-clear counters วิ่ง traffic แล้วดู FEC อีกรอบ ซึ่ง FEC_UNCORR ต้องเป็นศูนย์',
        'ถ้า FEC_UNCORR ได้หนึ่งพันสองร้อยสี่ และเพิ่มขึ้นทุกครั้งที่ดู พอร์ตนี้ไม่ผ่าน และต้องไล่ทีละ lane ต่อ ส่วนเคสนี้ได้ศูนย์ จึงเขียนใบซ่อมได้ครบ ดูการ์ดใบซ่อมด้านล่าง'],
      p: 'ถอดสายออกจากโมดูลก่อนส่อง ส่องทั้งสองปลาย เช็ด แล้วส่องซ้ำ ถ้ายัง `-inf` ให้สลับ **สาย** ก่อน แล้วจึงสลับ **โมดูล** ทีละอย่าง ลิงก์ขึ้นแล้วยังต้องดู **FEC_UNCORR = 0**',
      photos: [{f: 'fibre_inspection_scope.jpg', t: 'กล้องส่องหัวไฟเบอร์ 400 เท่า เสียบหัวไฟเบอร์ทางขวา แล้วส่องที่ยางรองตาทางซ้าย'}],
      kv: [['อาการตามสายไป', 'สายเสีย'], ['ไม่ตามสาย แต่ตามโมดูลไป', 'โมดูลเสีย'], ['ค้างที่พอร์ต 17', 'ดู TX อีกฝั่ง แล้วค่อยสงสัยช่องเสียบหรือบอร์ด'], ['FEC_UNCORR 1,204 และเพิ่ม', 'ไม่ผ่าน (ค่าตัวอย่าง)']],
      mis: ['ส่องหัวไฟเบอร์ที่อีกปลายยังมีแสง ต้องถอดสายออกจากโมดูลก่อน', 'เปลี่ยนหลายอย่างพร้อมกัน แล้วไม่รู้ว่าอะไรแก้'],
      q: {q: 'สลับสายระหว่างพอร์ต 17 กับ 18 แล้ว -inf ย้ายไปอยู่พอร์ต 18 แปลว่าอะไร', o: ['สายเสีย', 'โมดูลพอร์ต 17 เสีย', 'บอร์ดเสีย'], a: 0, w: 'อาการตามของที่สลับไป ของชิ้นนั้นจึงเป็นตัวเสีย'}},
    {t: 'เคส 2 PSU2 ไม่จ่ายไฟ',
      say: ['เคสที่สอง สถานี FAIL ขั้น psu_check เพราะ PSU2 ไม่มีไฟออก ดูไฟบน PSU2 ด้านหลังเครื่องที่ดับอยู่',
        'อย่าเพิ่งดึง PSU ออก เพราะถ้าดึงเมื่อไร SEL ใน BMC จะมีเหตุการณ์ใหม่ปนเข้ามา ให้เก็บ SEL ลงไฟล์ก่อน โดยสั่งจากเครื่อง tester ผ่าน LAN',
        'คำสั่งแรกคือ sel elist ต่อด้วย tee ซึ่งเก็บลงไฟล์ไปพร้อมกัน SEL บอกว่า Power Supply AC lost ของ PSU2 ขึ้น Asserted ตอนสิบนาฬิกาห้าสิบแปดนาที และยังไม่มี Deasserted แปลว่ายังไม่หาย',
        'คำสั่งที่สองคือ sensors ของชิป PSU2 ค่า vin คือไฟ AC ที่เข้า PSU ปกติราวสองร้อยสามสิบโวลต์ ส่วน vout1 คือไฟขาออก ปกติราวสิบสองโวลต์ แต่ตอนนี้ทั้งสองค่าเป็นศูนย์',
        'คำสั่งที่สามคืออ่าน STATUS_WORD ซึ่งเป็น register สิบหกบิตของ PMBus ได้ค่า 0x2848 ดูช่องสิบหกช่องที่มุมขวาบน บิตที่เป็นหนึ่งคือบิต 3, 6, 11 และ 13',
        'บิต 13 ชื่อ INPUT และบิต 3 ชื่อ VIN_UV บอกว่าไฟขาเข้าต่ำจน PSU ปิดตัวเอง บิต 6 กับ 11 จึงตามมาว่าไม่มีไฟออก เราจึงไล่สาย AC และ PDU ก่อนสงสัยตัว PSU',
        'ย้ายสาย AC ไปช่อง PDU ที่ดี ถ้ายังไม่มีไฟ ให้ใส่ PSU ที่รู้ว่าดีในช่องสอง ถ้า vin ขึ้นแปลว่า PSU ตัวเดิมเสีย และทุกครั้งที่ถอดเสียบให้จดเวลาไว้ จะได้แยกเหตุการณ์ใน SEL ออก',
        'ในตัวอย่างนี้หัวสาย AC เสียบไม่สุด เสียบใหม่แล้ว STATUS_WORD กลับเป็น 0x0000 และ vin ขึ้นเป็นสองร้อยสามสิบเอ็ดโวลต์ ระหว่างไล่ห้ามดึง PSU1 ออกเด็ดขาด เพราะเครื่องจะดับกลางการทดสอบ'],
      p: '**อย่าเพิ่งดึง PSU** เก็บ SEL ลงไฟล์ก่อน แล้วอ่าน `sensors` (vin ปกติราว 230 V, vout1 ราว 12 V) กับ STATUS_WORD ซึ่ง `0x0000` เท่านั้นที่แปลว่าปกติ ถ้ามีบิต INPUT หรือ VIN_UV ให้ไล่สาย AC และ PDU ก่อน',
      photos: [{f: 'switch_rear_psu.jpg', t: 'ด้านหลังสวิตช์ ช่องเสียบสาย AC ของ PSU มีลวดคล้องกันหัวสายหลุด ถ้าหัวสายเสียบไม่สุด PSU จะไม่มีไฟเข้า'}, {f: 'psu_module_pulled.jpg', t: 'PSU แบบถอดเปลี่ยนได้ ตาราง LED STATES บนฉลากบอกว่าไฟเขียวคือปกติ และไฟส้มกะพริบคือเสีย'}],
      kv: [['STATUS_WORD', 'register 16 บิตของ PMBus (คำสั่ง 0x79)'], ['0x2848', 'บิต 13 INPUT, 11 POWER_GOOD#, 6 OFF, 3 VIN_UV'], ['มี driver จับอยู่ (เห็น UU)', 'อ่าน `status0` ใต้ /sys/kernel/debug/pmbus/ อย่าใช้ `i2cget -f`'], ['0x8840 กับ vin 229 V', 'ไฟเข้าปกติแต่ไม่มีไฟออก PSU เสียเอง']],
      mis: ['`ipmitool sel clear` ก่อน save `sel elist` ลงไฟล์ เหตุการณ์ที่ลบเอาคืนไม่ได้', '`i2cset` เข้า PSU โดยเฉพาะ OPERATION (0x01) ค่าผิดค่าเดียวปิดไฟขาออกทันที', 'ดึง PSU1 ออกตอน PSU2 ยังไม่มีไฟ เครื่องดับกลางการทดสอบ'],
      q: {q: 'STATUS_WORD อ่านได้ 0x2848 และ vin 0 V ควรไล่อะไรก่อน', o: ['เปลี่ยน PSU2 ทันที', 'สาย AC และ PDU', 'ล้าง SEL แล้วอ่านใหม่'], a: 1, w: 'บิต INPUT และ VIN_UV บอกว่าไฟขาเข้าต่ำจน PSU ปิดตัวเอง จึงไล่ทางไฟเข้าก่อน'}},
    {t: 'เคส 3 PCIe ตกเหลือ Gen4 x2',
      say: ['เคสที่สาม สถานี FAIL ขั้น pcie_link เพราะลิงก์ระหว่าง CPU กับชิปสวิตช์ที่อยู่ 01:00.0 ควรได้ 32GT/s x4 แต่ได้แค่ 16GT/s x2',
        'เครื่องยังบูตได้และดูเหมือนปกติ แต่แบนด์วิดท์เหลือราวหนึ่งในสี่ ดูจุดข้อมูลที่วิ่งได้แค่สอง lane และช้าลงครึ่งหนึ่ง',
        'คำสั่งแรกคือ lspci -vv เพื่อเทียบ LnkCap ซึ่งบอกว่าชิปทำได้สูงสุดเท่าไร กับ LnkSta ซึ่งบอกว่าตอนนี้ได้เท่าไร และต้องเทียบกับสเปกของสินค้าด้วย ไม่ใช่เทียบกับ LnkCap อย่างเดียว',
        'คำว่า downgraded จะขึ้นเฉพาะฝั่ง endpoint คือชิปสวิตช์ ส่วนฝั่ง root port ของ CPU ไม่มีคำนี้ เราจึงต้องเทียบตัวเลขเอง',
        'คำสั่งที่สองคือหาบรรทัด AER ใน dmesg ซึ่งได้ severity เป็น Corrected แปลว่าฮาร์ดแวร์แก้เองได้ แต่ถ้าเห็น Uncorrected หรือ Uncorrectable แปลว่าข้อมูลเสียและ FAIL ทันที',
        'คำสั่งที่สามคืออ่านตัวนับ aer_dev_correctable สองครั้งห่างกันหกสิบวินาที ครั้งแรกได้หนึ่งพันแปดร้อยเจ็ดสิบสาม ครั้งที่สองได้สองพันสองร้อยสิบ เพิ่มขึ้นสามร้อยสามสิบเจ็ด แปลว่าลิงก์มีปัญหาอยู่ตอนนี้',
        'บีบวงโดย save lspci ของทั้งสองฝั่งก่อน แล้วปิดเปิดเครื่องหนึ่งครั้งเท่านั้น ถ้ายังตกให้ถอดเสียบ CPU module โดยใส่สายรัดข้อมือก่อนจับ และถ้ายังตกอีกจึงสลับกับตัวที่รู้ว่าดี',
        'ในตัวอย่างนี้ CPU module เสียบไม่สุด เสียบใหม่แล้วได้ 32GT/s x4 และตัวนับ AER ไม่เพิ่มเลยในสิบนาที จึงเขียนลงใบซ่อมได้ว่าสาเหตุคือ module เสียบไม่สุด'],
      p: 'เทียบ **LnkSta กับสเปกของสินค้า** ไม่ใช่กับ LnkCap อย่างเดียว AER `Corrected` ฮาร์ดแวร์แก้เองได้ แต่ `Uncorrected` หรือ `Uncorrectable` แปลว่าข้อมูลเสียและ **FAIL ทันที** ตัวนับที่อ่านห่างกัน 60 วินาทีแล้วยังเพิ่ม แปลว่าลิงก์มีปัญหาอยู่ตอนนี้',
      photos: [{f: 'pcie_card.jpg', t: 'การ์ด PCIe มีขาทองด้านล่าง (ในภาพมีฝาสีฟ้าครอบอยู่) จุดที่ถอดเสียบได้แบบนี้คือจุดที่ต้องสงสัยก่อน'}, {f: 'esd_wrist_strap.jpg', t: 'สายรัดข้อมือกันไฟฟ้าสถิต หนีบคลิปลงจุดต่อดินก่อนจับ CPU module'}],
      kv: [['สเปก', '32GT/s x4 (Gen5 x4)'], ['LnkSta ที่ได้', '16GT/s x2 (Gen4 x2) แบนด์วิดท์เหลือราวหนึ่งในสี่'], ['(downgraded)', 'ขึ้นเฉพาะฝั่ง endpoint ฝั่ง root port ต้องเทียบเลขเอง'], ['1873 เป็น 2210 ใน 60 วินาที', 'ยังเพิ่ม ลิงก์มีปัญหาตอนนี้ (ค่าตัวอย่าง)']],
      mis: ['รีบูตวนจนลิงก์ผ่าน ที่ถูกคือปิดเปิดได้ครั้งเดียวแล้ววัด', 'เปลี่ยนหลายอย่างพร้อมกัน แล้วไม่รู้ว่าอะไรแก้'],
      q: {q: 'LnkSta ได้ 16GT/s x2 (downgraded) และตัวนับ AER ยังเพิ่ม ขั้นต่อไปที่ถูกคืออะไร', o: ['รีบูตไปเรื่อย ๆ จนกว่าจะได้ x4', 'save lspci ทั้งสองฝั่ง ปิดเปิดหนึ่งครั้ง แล้วถอดเสียบ CPU module', 'ปล่อยผ่านเพราะเครื่องยังบูตได้'], a: 1, w: 'เก็บหลักฐานก่อน ปิดเปิดได้ครั้งเดียวแล้ววัด จากนั้นจึงแตะจุดที่ถอดเสียบได้ทีละอย่าง'}}
  ],
  draw(api) {
    I = api.iso(K, OX, OY);
    const {P, fy, fx, text, line, path, cbox, ic, pts, top} = I;
    const hl = (id, a) => `<polygon class="x22-hl" id="${id}" points="${pts(a)}"/>`;
    const rect3 = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    let s = I.grid(-8, 18, -4, 14);
    // PDU behind the switch
    s += cbox(11.6, -3.6, 0, 3.8, .6, .45, '#2b2f34');
    for (const x of [12.1, 13.35, 14.4, 15.05 - .05]) s += top(.46, x - .2, x + .2, -3.45, -3.15, 'x22-port');
    s += text(11.8, -3.6, .5, 'PDU', 'x22-lb', -6) + hl('x22hpdu', rect3(11.5, -3.7, 15.5, -2.9, .5));
    // tester-07
    s += cbox(-6, 11, 0, 3, 3, 1, '#c9cdd2') + fy(14, -5.7, -4.2, .35, .55, 'x22-rj');
    s += cbox(-5.5, 11.3, 1, .35, 2.4, 1.9, '#2a2e33') + fx(-5.15, 11.45, 13.55, 1.15, 2.75, 'x22-scr');
    for (let k = 0; k < 4; k++) s += line([-5.14, 11.7, 2.5 - k * .35], [-5.14, 12.6 + (k % 2) * .6, 2.5 - k * .35], 'x22-scrl');
    s += text(-4.5, 14, 0, 'tester-07', 'nm', 20) + text(-4.5, 14, 0, '10.0.7.7', 'sb', 36);
    s += hl('x22htest', rect3(-6.2, 10.8, -2.8, 14.2, 1.05));
    // chassis + board
    s += cbox(0, 0, 0, 16, 8, .3, '#4a5058') + cbox(.25, .2, .3, 15.5, 7.4, .06, '#1f6b3a');
    for (let i = 0; i < 4; i++) {
      const x = .4 + i * 2.6;
      s += cbox(x, .2, .3, 2.3, 1.7, 1.25, '#2b2f34');
      const [cx, cy, cz] = fanC(i), ring = Array.from({length: 18}, (_, k) => [cx + .74 * Math.cos(k / 18 * 6.283), cy + .74 * Math.sin(k / 18 * 6.283), cz]);
      s += `<polygon class="x22-ring" points="${pts(ring)}"/>`;
      for (let b = 0; b < 3; b++) s += `<line class="x22-blade" id="x22f${i}${b}"/>`;
    }
    // AC cords (drawn before the PSUs)
    s += path(ACP(0), 'x22-cord') + `<g id="x22cord2">${path(ACP(1), 'x22-cord')}</g>` + hl('x22hcord', rect3(14.6, -3.2, 15.5, .3, .5));
    for (let j = 0; j < 2; j++) {
      const x = 12.6 + j * 1.7;
      s += cbox(x, .2, .3, 1.5, 4.6, 1.05, '#a9b0b7') + top(1.35, x + .2, x + 1.3, 1.6, 3.2, 'x22-port');
      const [lx, ly] = P(x + .75, .7, 1.36);
      s += `<ellipse class="x22-led" id="x22led${j}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="4.4" ry="2.6"/>`;
      s += text(x + .75, 4.8, 1.35, 'PSU' + (j + 1), 'x22-lb', 14);
    }
    s += hl('x22hpsu', rect3(12.5, .1, 14.2, 4.9, 1.4)) + hl('x22hpsu2', rect3(14.2, .1, 15.9, 4.9, 1.4));
    // traces
    s += path(I2C, 'x22-trace') + path([[1.75, 6.4, .4], [2.4, 6.9, .4], [4.6, 6.9, .4]], 'x22-trace');
    // CPU module (lifts when unseated)
    s += cbox(.8, 2.45, .3, 3.4, .25, .22, '#202124');
    s += `<g id="x22mod">${cbox(.8, 2.6, .52, 3.4, 2.6, .1, '#17572f')}${ic(1.7, 3.1, 1.7, 1.5, 'CPU', {z: .62, pins: 8, quad: true})}${I.smdR(3.5, 3.0, .62, '102', {along: 'y', L: .8, W: .4})}${I.mlcc(3.5, 4.2, .62, {along: 'y', L: .7, W: .35})}</g>`;
    s += text(.9, 3.9, .7, 'CPU module 00:01.0', 'x22-lb', -14).replace('text-anchor="middle"', 'text-anchor="end"');
    s += hl('x22hcpu', rect3(.7, 2.4, 4.3, 5.3, .65));
    // PCIe lanes
    for (let i = 0; i < 4; i++) s += `<line class="x22-lane" id="x22ln${i}" x1="${P(...LANE(i)[0])[0].toFixed(1)}" y1="${P(...LANE(i)[0])[1].toFixed(1)}" x2="${P(...LANE(i)[1])[0].toFixed(1)}" y2="${P(...LANE(i)[1])[1].toFixed(1)}"/>`;
    s += hl('x22hlane', rect3(4.1, 3.0, 6.7, 5.0, .45));
    // ASIC with heatsink
    s += cbox(6.6, 2.9, .36, 4.2, 3.4, .2, '#2b2f34');
    for (let k = 0; k < 9; k++) s += cbox(6.8 + k * .44, 3.05, .56, .12, 3.1, .55, '#b9bfc6');
    s += text(8.7, 4.6, 1.2, 'ชิปสวิตช์ 01:00.0', 'x22-lb', -6) + hl('x22hasic', rect3(6.5, 2.8, 10.9, 6.4, 1.15));
    // BMC
    s += ic(1.2, 5.8, 1.1, 1.1, 'BMC', {z: .36, pins: 6, quad: true, fs: 8}) + hl('x22hbmc', rect3(1, 5.6, 2.5, 7.1, .6));
    // front panel
    s += cbox(0, 7.7, .3, 16, .3, .95, '#3a3f45');
    s += fy(8, .9, 1.9, .45, 1.05, 'x22-rj') + fy(8, 2.3, 3.3, .45, 1.05, 'x22-rj');
    s += text(1.4, 8, .2, 'MGMT', 'x22-lb', 16) + text(2.8, 8, .2, 'CON', 'x22-lb', 16);
    for (let k = 0; k < 8; k++) {
      const x0 = cage(k);
      s += fy(8, x0, x0 + 1.1, .45, 1.08, 'x22-port') + `<polygon class="x22-pled ${k === 4 || k === 5 ? 'on' : 'on'}" ${k === 4 ? 'id="x22pl17"' : k === 5 ? 'id="x22pl18"' : ''} points="${pts([[x0 + .35, 8, 1.12], [x0 + .75, 8, 1.12], [x0 + .75, 8, 1.2], [x0 + .35, 8, 1.2]])}"/>`;
    }
    s += text(PC[17] + .25, 8, 1.3, '17', 'x22-lb', -4) + text(PC[18] + .25, 8, 1.3, '18', 'x22-lb', -4) + text(cage(0) + .55, 8, 1.3, '13', 'x22-lb', -4) + text(cage(7) + .55, 8, 1.3, '20', 'x22-lb', -4);
    s += hl('x22h17', rect3(cage(4) - .1, 7.9, cage(4) + 1.2, 9.6, .4));
    // fibres (behind modules), each with a tag
    const fib = (p, tag, id) => { const pp = fibPath(PC[p]); const [tx, ty] = P(pp[1][0] + .2, pp[1][1], .3); return `<g id="${id}">${path(pp, 'x22-fib')}<rect class="x22-tagb" x="${(tx - 8).toFixed(1)}" y="${(ty - 8).toFixed(1)}" width="16" height="13" rx="2"/><text class="x22-tag" x="${tx.toFixed(1)}" y="${(ty + 2).toFixed(1)}" text-anchor="middle">${tag}</text>${p === 17 ? `<circle id="x22dust" cx="${P(PC[p], 8.95, .75)[0].toFixed(1)}" cy="${P(PC[p], 8.95, .75)[1].toFixed(1)}" r="5" style="fill:var(--r);opacity:0"/>` : ''}</g>`; };
    s += fib(18, 'B', 'x22fibB') + fib(17, 'A', 'x22fibA');
    s += hl('x22hA', rect3(PC[17] - .9, 8.8, PC[17] + .4, 12.4, .1)) + hl('x22hB', rect3(PC[18] - .9, 8.8, PC[18] + .4, 12.4, .1));
    // modules in cages 17 and 18
    const mod = (p, tag, id) => { const x0 = PC[p] - .45; const [tx, ty] = P(PC[p], 8.9, 1.1); return `<g id="${id}">${cbox(x0, 7.9, .5, .9, 1, .5, '#b9bfc6')}${fy(8.9, x0 + .15, x0 + .75, .58, .9, 'x22-port')}<text class="x22-lb" x="${tx.toFixed(1)}" y="${(ty - 6).toFixed(1)}" text-anchor="middle" style="font-size:10.5px">${tag}</text></g>`; };
    s += mod(17, 'M1', 'x22m1') + mod(18, 'M2', 'x22m2');
    s += hl('x22hm17', rect3(PC[17] - .6, 7.8, PC[17] + .6, 9.0, 1.05)) + hl('x22hm18', rect3(PC[18] - .6, 7.8, PC[18] + .6, 9.0, 1.05));
    s += text(PC[17] + .5, 12.6, 0, 'สายไฟเบอร์ไปอีกฝั่ง', 'sb', 18);
    // fibre inspection scope (appears when cleaning)
    { const [a, b] = P(PC[17] - .2, 10.6, .3); s += `<g id="x22scope" style="opacity:0" transform="translate(${(a + 16).toFixed(1)},${(b + 4).toFixed(1)}) rotate(-28)"><rect x="0" y="-7" width="74" height="14" rx="6" style="fill:#b9bec4;stroke:#555;stroke-width:1"/><rect x="-10" y="-8" width="12" height="16" rx="4" style="fill:#222"/><rect x="72" y="-6" width="9" height="12" rx="2" style="fill:#8a8f95"/><text x="37" y="4" text-anchor="middle" style="font:700 8px var(--mono);fill:#333">400X</text></g>`; }
    // label
    s += `<text class="nm" x="1030" y="596" text-anchor="end">SW-800 (DUT)</text><text class="sb" x="1030" y="578" text-anchor="end">BMC 10.0.7.13</text>`;
    // LAN tester -> MGMT
    s += path([[-3, 12.4, .5], [-1, 12.4, .03], [1.4, 9.6, .03], [1.4, 8, .6]], 'x22-cab');
    s += `<g id="x22in"></g>`;
    for (let i = 0; i < 30; i++) s += `<circle class="x22-dot" id="x22d${i}" r="4.4"/>`;
    for (let i = 0; i < 14; i++) s += `<circle class="x22-dot" id="x22i${i}" r="5"/>`;
    // flat terminal
    const [mx, my] = P(-5.15, 12.5, 2.8);
    s += `<path class="x22-lead" d="M${mx.toFixed(1)},${my.toFixed(1)} L${TM.x + 200},${TM.y + TM.n * TM.lh + 32}"/>`;
    s += `<rect class="x22-tb" x="${TM.x}" y="${TM.y}" width="${TM.w}" height="${TM.n * TM.lh + 32}" rx="6"/><text class="x22-tt" x="${TM.x + 12}" y="${TM.y + 17}">tester-07 (ssh เข้า sw800 ได้ทั้งสองหน้าต่าง) ตัวอย่าง</text>`;
    for (let i = 0; i < TM.n; i++) s += `<text class="x22-tl" id="x22t${i}" x="${TM.x + 12}" y="${TM.y + 38 + i * TM.lh}"></text>`;
    // evidence panel with the six stages
    s += `<rect class="x22-evb" x="${EVB.x}" y="${EVB.y}" width="${EVB.w}" height="${EVB.h}" rx="6"/><rect class="x22-ehl" id="x22hev" x="${EVB.x - 3}" y="${EVB.y - 3}" width="${EVB.w + 6}" height="${EVB.h + 6}" rx="8"/>`;
    STG.forEach((t, i) => { const x = EVB.x + 7 + i * 70; s += `<g class="x22-stg" id="x22st${i}"><rect x="${x}" y="${EVB.y + 8}" width="66" height="28" rx="4"/><text x="${x + 33}" y="${EVB.y + 27}" text-anchor="middle">${t}</text></g>`; });
    s += `<g id="x22ev"></g>`;
    return s;
  },
  init(api) { evRender(api); },
  before(api, k) {
    resetScene(api); inRender(api, ['port', 'port', 'psu', 'pcie'][k]); frame(api, 0);
    tSet(api, [{t: TS + ' ', c: 'p'}]);
    dom = {pat: 'dust', l5: -Infinity}; sw = {fault: 'cab', cab: 17, mod: 17, rows: [], fec: '0'}; bw = {hex: '2848', vin: '0'}; pc = {sp: 16, w: 2, sev: 'Corrected', a: '1873', b: '2210'};
    setEv(api, {mode: 'none', aerOn: false, note: ''});
    if (k === 0) { repB(api, 1, 0); }
    if (k === 1) { failLog(api, 1); repB(api, 1, 3); stage(api, 3); portLed(api, 17, false); M.fib[17] = 'lane'; setEv(api, {mode: 'dom', lanes: DUST.slice(), show: 8}); }
    if (k === 2) { repB(api, 2, 0); }
    if (k === 3) { repB(api, 3, 0); }
  },
  step(api, k) {
    CARDS[k](api);
    if (k === 0) setEv(api, {mode: 'none'});
    if (k === 2) setEv(api, {mode: 'none'});
    if (k === 3) { setEv(api, {mode: 'none'}); lanes(api, 4, false); }
  },
  async play(api, k) {
    await ambient(api);
    M.lan = false; M.i2c = false; frame(api, 0); api.chip(null); hp(api, []);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      if (i === 0) { hp(api, ['x22htest']); api.chip(600, 232, 'กดสุ่มเคสใหม่ แล้วอ่านบรรทัด FAIL'); fire((async () => { M.lan = true; await spin(api, 4500); M.lan = false; frame(api, 0); })()); }
      if (i === 1) { hp(api, ['x22hev']); api.chip(600, 232, 'ดูก่อน: สามคำสั่งที่ตรงกับอาการ'); fire(spin(api, 4500)); }
      if (i === 2) { hp(api, ['x22h17', 'x22hpsu2', 'x22hcpu']); api.chip(600, 232, 'แตะทีละอย่าง แล้ววัดซ้ำ', 'may'); fire(spin(api, 4500)); }
      if (i === 3) { hp(api, []); api.chip(600, 232, 'เลือกสาเหตุ แล้วดูผลด้านขวา'); fire(spin(api, 3500)); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ไล่เคสเอง', run: 'สุ่มเคสใหม่',
    photos: [{f: 'fibre_inspection_scope.jpg', t: 'ถ้าเคสเป็นพอร์ต ให้ถอดสายออกจากโมดูลก่อน แล้วจึงส่องหัวไฟเบอร์ด้วยกล้องแบบนี้'}, {f: 'switch_rear_psu.jpg', t: 'ถ้าเคสเป็น PSU ให้ดูหัวสาย AC และลวดคล้องที่ช่องเสียบด้านหลังแบบนี้'}],
    say: ['ในห้องทดลองนี้ ให้กดสุ่มเคสใหม่ แล้วเราจะได้บรรทัด FAIL หนึ่งบรรทัดจากสถานี ซึ่งอาจเป็นเรื่องพอร์ต PSU หรือ PCIe',
      'เริ่มจากกดคำสั่งในกลุ่มดูก่อน อย่างน้อยสามคำสั่งที่ตรงกับอาการ แล้วอ่านผลบนจอเทอร์มินัลและแผงหลักฐานที่มุมขวาบน',
      'จากนั้นจึงแตะของทีละอย่างในกลุ่มแตะของ และหลังแตะทุกครั้งให้วัดซ้ำด้วยคำสั่งเดิม เพื่อดูว่าอาการหายหรือตามของไป',
      'สุดท้ายเลือกสาเหตุ ด้านขวาจะบอกว่าเราอ่านก่อนแตะหรือไม่ เก็บหลักฐานหรือไม่ และพลาดตรงไหน'],
    enter(api) {
      resetScene(api); inRender(api, 'none'); frame(api, 0); LB = null;
      tSet(api, [{t: TS + ' ', c: 'p'}]); setEv(api, {mode: 'none', aerOn: false, note: ''});
      labCard(api); labB(api); api.side(labSide(api));
    },
    async go(api) {
      resetScene(api);
      const s = SCN[Math.floor(Math.random() * SCN.length)];
      LB = {s, looked: [], touched: [], acts: [], log: [], verdict: -1, fixed: false, saved: false, cleared: false, measured: false, lastTouch: null, busy: false, pc: 0};
      setEv(api, {mode: 'none', aerOn: false, note: ''}); inRender(api, ['', 'port', 'psu', 'pcie'][s.c]);
      labApplyScene(api); labCard(api); labB(api); api.side(labSide(api));
      tSet(api, [{t: '# เคสใหม่ (ตัวอย่าง) สถานีรันจบแล้ว', c: 'p'}]);
      for (const l of FAIL[s.c]) { await spin(api, 600); tPush(api, l); }
      stage(api, 0);
      api.chip(600, 232, 'อ่านบรรทัด FAIL แล้วเลือกคำสั่งในการ์ด');
      await spin(api, 2500);
    }
  }
});
}
