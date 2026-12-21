// Adds lesson ids to window.TDX_READY in catalog.js (keeps order, skips ones already there).
// Usage: node tools/add_ready.js b3-1 b3-11
const fs = require('fs');
const p = require('path').join(__dirname, '..', 'catalog.js');
let s = fs.readFileSync(p, 'utf8');
const m = s.match(/window\.TDX_READY = \[([^\]]*)\];/);
const have = m[1].split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean);
const add = process.argv.slice(2).filter(id => !have.includes(id) && fs.existsSync(`lessons/${id}.js`));
const all = [...have, ...add];
s = s.replace(m[0], `window.TDX_READY = [${all.map(x => `'${x}'`).join(', ')}];`);
fs.writeFileSync(p, s);
console.log('added:', add.join(' ') || '(none)', '| total', all.length);
