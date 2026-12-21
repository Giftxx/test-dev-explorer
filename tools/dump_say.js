// Prints {lessonId: [every sentence the teacher reads]} for the given lesson files, as JSON.
// Used by make_audio.py. Usage: node tools/dump_say.js lessons/b1-16.js lessons/b1-18.js
const path = require('path');
const out = {};
global.window = {};
// Lessons may grab helpers from TDX.api at load time; give them harmless stand-ins.
const stub = () => new Proxy(function () {}, {get: (t, k) => k === Symbol.toPrimitive ? () => '' : stub(), apply: () => stub()});
global.TDX = {
  api: stub(),
  add(l) {
    const lines = [];
    for (const s of l.steps || []) for (const t of s.say || []) lines.push(t);
    for (const t of (l.lab && l.lab.say) || []) lines.push(t);
    out[l.id] = lines;
  }
};
for (const f of process.argv.slice(2)) require(path.resolve(f));
process.stdout.write(JSON.stringify(out));
