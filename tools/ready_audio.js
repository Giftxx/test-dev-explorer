// Prints the given lesson ids whose every teacher sentence has a recorded mp3.
// Usage: node tools/ready_audio.js b3-1 b3-2 ...
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ids = process.argv.slice(2);
const say = JSON.parse(execFileSync('node', [path.join(__dirname, 'dump_say.js'), ...ids.map(i => `lessons/${i}.js`)]));
const ok = [];
for (const id of ids) {
  let m = {}; global.TDX = {audio: (_, x) => (m = x)};
  try { eval(fs.readFileSync(`audio/${id}/map.js`, 'utf8')); } catch { continue; }
  const miss = [...new Set(say[id] || [])].filter(t => !m[t] || !fs.existsSync('audio/' + m[t]));
  if (!miss.length && (say[id] || []).length) ok.push(id);
}
console.log(ok.join(' '));
