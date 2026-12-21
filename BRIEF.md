# Brief: writing lessons for Test Dev Explorer

**The reader:** Gale, a new Associate Engineer in Test Development at Celestica Laem Chabang, which builds network switches for AI data centers. Gale is a beginner and reads Thai.

**The product:** an animated course in the style of protocolexplorer.org. A lesson has:
- 4 steps;
- an animated isometric scene where everything moves together with the step being explained;
- live cards under the scene that compute real things;
- a side panel with the explanation, key facts, common mistakes and one question per step.

**The instruction from Gale:** "เอาเนื้อๆ อย่าไร้สาระแต่ก็สอนให้รู้เรื่อง". Keep it dense and to the point, and teach it so it is understood.

## Read first

1. `engine.js`: the API your lesson gets (`api`).
   - It provides `iso()` helpers, `tween`, `along`, `sleep`, `chip`, `pan`, `cardA`, `cardB`, `log`, `logTable` and `res`.
2. `lessons/b1-18.js`: the best example.
   - Real computation: CRC-32 and IP checksum, dBm→mW, the FEC 15-symbol rule, frames per second.
   - Interactive step cards, a lab mode, and counters that update while things move.
3. `lessons/b1-16.js`: a second example. It uses a station line, a MES log and a defect lab.
4. `style.css`: shared classes you can reuse.
   - `.defs` button rows, `.defnote`, `.sl` sliders, `.kv`, `.res ok|bad|may|done`, `.mes` tables, `.big`.
   - Scene classes: `.ft .fl .fr` faces, `.scr .dk .lt .lamp .hl .belt .rail .gl`.

## Facts

- **Facts come only from Gale's books.**
  - Book 1 page NN is `TestBench/handbook/summary/pNN_*.py`. It is Python that builds an A4 sheet; read the Thai text, tables and figure labels in it.
  - Book 2 (`b2-NN`) page NN is `TestBench/handbook/summary2/pNN_*.py`.
  - Book 3 / สรุป Linux (`b3-NN`) page NN is `TestBench/handbook/summary4/pNN_*.py`; the full Linux book `TestBench/handbook-linux/src/` is the deeper source for it.
  - Book 4 / เครื่องมือทดสอบ (`b4-NN`) page NN is `TestBench/handbook/summary5/pNN_*.py`.
  - Each folder also has a `BRIEF-vol*.md` that says what that book covers.
  - Where a page cites the main book (`../src/ch*.py`), you may read that to understand a point. Do not add facts that are not in the summary page.
- **Celestica-specific claims:** only what the page says, worded the same way, for example "ประกาศงาน TD ของ Celestica มักระบุ".
  - General practice stays "โรงงานทั่วไปมักทำ" or "ถามพี่ที่หน้างาน".
- **Sample numbers** (readings, serials, port names) are fine but marked once with ตัวอย่าง.
- **If you are unsure about a fact, leave it out.** List it under FLAG in your report.

## Writing (Thai)

- **Write the way a good Thai senior engineer explains it out loud to a new hire: normal, complete Thai sentences.** The user rejected clipped, note-style Thai as "ไม่ใช่ภาษาคนปกติ".
  - Every sentence has its subject and a clear link between cause and result (ทำให้, จน, เพราะ, เลย, ถ้า…ก็, ควร). Do not chain bare phrases separated by spaces.
  - No slang or casual shorthand: รวด ๆ, ภาพสวย, เป๊ะ, ชัวร์, ฟิกซ์. Say what it means: กดยืนยันผ่านเร็วเกินไป, ภาพที่ดูปกติ.
  - Use English floor terms (`AOI`, `false call`, `FEC`) in backticks the first time, and explain them in Thai if the learner hasn't met them yet.
  - Skip stiff filler: ทำการ, ดำเนินการ, "มีความ" + adjective. Plain connectors (ทำให้, เพราะ, แต่, ถ้า) are fine and needed.
  - Before and after:
    - ✗ `AOI ทักผิด (false call) บ่อย เลยกดผ่านรวด ๆ ของเสียจริงหลุดไปด้วย`
    - ✓ `AOI แจ้งผิด (false call) บ่อย คนตรวจเลยกดยืนยันผ่านเร็วเกินไป จนของเสียจริงหลุดไปด้วย`
    - ✗ `ภาพ X-ray สวย ไม่ได้พิสูจน์ว่าต่อถึง ต้องให้ JTAG หรือ FCT ยืนยัน`
    - ✓ `ภาพ X-ray ที่ดูปกติยังไม่ได้ยืนยันว่าขาต่อถึงกันจริง ต้องให้ JTAG หรือ FCT ตรวจยืนยันอีกครั้ง`
  - Read every sentence back once: would a Thai engineer say it this way to a colleague? If it sounds like a note or a translation, rewrite it.
  - No " · " separators inside sentences.
- **Each step has these parts:**
  - `t`: a short title.
  - `p`: 2–3 sentences with `**bold**` on the one thing to remember.
  - `kv`: 3–4 key facts.
  - `mis`: 1–3 items from the page's พลาดบ่อย box.
  - `q`: one question with 3 options, `a` the right index, and `w` the reason in one sentence.
- **`sub`:** one line saying why this matters on the job.
- **`cap`:** what the scene shows, and ตัวอย่าง if values are samples.

## Scene and motion

- **Draw the real objects of the topic, recognisably,** with `api.iso(K, OX, OY)`: boxes with inner edges and details (screens, ports, probes, pins, LEDs), labelled in place with `nm`/`sb` text.
  - Use the whole `view` (usually `[1040, 560..610]`) and keep labels inside it.
- **`play(api, k)` animates step k:**
  - things move (packets, current dots, probes, boards, needles, waveforms);
  - the active object is highlighted;
  - a `chip` names the action;
  - card B (log or readout) updates in the same moment.
- **`before(api, k)` sets the static state for step k:** steps before k are finished, and nothing is mid-animation.
- **`step(api, k)` renders card A for step k.** Usually this is a different interactive per step.
- **Every lesson has at least one real computation the learner can poke,** taken from the page's own maths or logic. Examples:
  - Ohm's law and power, a divider, an RC time constant;
  - a resistor colour code to a value;
  - Cpk from numbers they edit, RTY from station yields;
  - a limit check with a guard band;
  - a decision tree for "board, fixture or station?".
- **Add a `lab` mode when the topic has a "try it yourself" experiment.** Most do.
- **Pan:** call `api.pan(x)` when the focus moves, so phones scroll the scene.
- **Respect `api.sleep`/`api.tween` (they reject with 'stop').** Never use raw `setTimeout` for animation.
- **No emoji, no gradients, no SVG filters, no external images.** Colours come from CSS variables, so dark mode works.

## Code rules

- **One file per lesson:** `lessons/b<book>-<n>.js`, wrapped in `{ ... }`, ending in `TDX.add({...})`. The id is the book and page number with no leading zero, for example `b1-7`.
- **Lesson CSS:**
  - goes in the `css` string;
  - prefix lesson-only HTML classes with `x<n>-` (for example `.x7-meter`) so lessons don't collide;
  - put scene rules under `#scene`.
- **Card events:** assign `api.A.onclick`, `api.A.oninput`, `api.A.onchange` (properties, not addEventListener), so they don't pile up across lessons.
- **Escaping:** escape any user-typed text with `api.esc`.
- **Don't edit** `engine.js`, `style.css`, `catalog.js`, `index.html` or other agents' lesson files. If the engine lacks something, implement it inside your lesson and mention it in the report.
- **Before reporting, run `node --check` on each file you wrote.**

## Report (short)

For each lesson:
- its id;
- what the scene shows and what moves;
- the real computation(s);
- whether it has a lab;
- the source page used;
- FLAG lines.

## Instrument lessons (multimeter, scope, PSU, electronic load, chambers, traffic generators)

The learner will use these at work and must handle them like a professional before day one. For these lessons:

- Draw the instrument as a real-looking front panel: dial, jacks, knobs, displays, lamps, output button, binding posts. No abstract boxes.
- The lab is operating the instrument for a realistic bench task. Readings are computed from the circuit.
- Show what each real mistake does: wrong jack, wrong range, a probe ratio that doesn't match the channel, no current limit set, a long ground lead.
- Include the pro habits: check the meter on a known source, set limits with the output off, compensate the probe.
- Where the page is thin, standard practice that is true for any instrument of that kind is allowed. Never invent model-specific numbers. Mark example values ตัวอย่าง.

## Learning path

Lessons are listed in `TDX_PATH` (catalog.js), ordered for a learner starting from zero, not in book order. Check where your lesson sits and don't assume a later-numbered lesson was learned first. Book 5 (Linux เล่มเต็ม, `TestBench/handbook-linux`) has no lessons of its own: use it as the deeper source for the สรุป Linux (b3-*) lessons.

## Teacher script (`say`) — required on every step and on the lab

The learner knows nothing yet and said a picture alone doesn't teach them. Every step has `say`, an array of 5–8 Thai sentences. They show in a "ครูอธิบาย" box under the scene and the device's Thai voice reads them aloud, one sentence at a time, while the step animates. `lab.say` (3–5 sentences) tells the learner what to try in the lab and what to watch for.

- **This is the main teaching.** Write it as a patient senior engineer talking to a new hire who has never seen this before:
  1. Say what the thing is in everyday words.
  2. Say why it matters at work.
  3. Point at the screen: "ดูที่จุดสีเหลืองที่วิ่งออกจาก…", "ตัวเลขบนจอมิเตอร์ตอนนี้…".
  4. Walk through one concrete example with numbers.
  5. End with the one thing to remember.
- **Never assume an earlier step taught a term.** If a term is new in this lesson, explain it the first time.
- **It is read aloud,** so write for the ear:
  - one idea per sentence, no tables;
  - no symbols the voice can't read (write "มิลลิแอมป์" or "mA" rather than unusual signs);
  - numbers written plainly;
  - backticks and `**bold**` are allowed (they are stripped before speaking).
- **`p` stays as a short summary** for the side panel. `say` is the full explanation and must not just repeat `p`.
- **Keep the order of sentences in step with what `play()` shows.** Play takes about as long as the speech (roughly 5–7 seconds per sentence at 1×), so animations can run longer or loop; the engine waits for both to finish.

## Browser checks must be silent

Always open the app as `index.html?mute#<id>` in any test browser. The page is then silent even when `navigator.webdriver` is false. Never call `speechSynthesis` or play audio yourself, and close the browser when a check ends. Headless test runs once spoke through the user's speakers on top of each other.

## Motion that follows the teacher (`cue`) — required

The learner said a lesson must move so they can see it happen: a still picture with text doesn't teach them. Two rules.

1. **The scene never stands still while a step plays.** Something relevant keeps moving for the whole time the teacher talks, about 40–60 s per step at 1×: current dots flowing, packets travelling, a needle settling, a trace scrolling, fans spinning. `play()` runs alongside the speech. Loop a short motion with `api.sleep` until it is stopped; a `'stop'` rejection is the normal end.
2. **`cue(api, step, i)` reacts to each sentence.** The engine calls `L.cue(api, step, i)` right before sentence `i` of `say` is read; `step` is the step index, or `'lab'` for `lab.say`. It is also called when the voice is off, at reading pace.
   - **Make the thing the sentence talks about visibly happen at that moment:** highlight it, move the probe to it, change the value, run the flow.
   - **It must return quickly:** start the motion with `api.tween`/`api.along` and don't await it, or set state that the running `play` loop picks up.
   - **"ดูที่…" sentences must point at something real that lights up when the sentence is read.**

How motion is measured: open `index.html?mute#<id>` and set speed 2×. For each step, click its button and count `MutationObserver` changes on `#scene` (attributes, childList, subtree) over 5 s. A step under about 150 changes looks frozen to the learner. Aim for several hundred spread over the whole step, not one burst at the start.

## Look like the real thing, and show real photos — required

The learner wants scenes that look like what they will see on the job, so they recognise it on day one: "อยากให้ทำมาคล้ายภาพจริงมาก… อันไหนมีรูปจริงก็เอามาใส่".

- **Real photos:** `photos/` holds 101 free-licensed photos. `photos/CATALOG.md` lists each one with its subject and what to notice.
  - Add `photos: [{f: 'bench_psu.jpg', t: '…'}]` to every step where a matching photo exists, and `lab.photos` too.
  - Give one or two photos per step. The engine shows them beside the teacher's text and can enlarge them, with the credit line added automatically.
  - Look at each photo with the Read tool before using it.
  - `t` is one Thai sentence that points at what is really visible in that photo, for example "ดูปุ่ม CV/CC มุมขวาบน ไฟติดดวงไหนบอกว่าเครื่องอยู่โหมดไหน".
  - Never invent a photo or reuse one for the wrong part.
- **Drawn objects should look like the photos:** keep the iso style, but match real colours, proportions and the details people recognise.
  - The PCB is green with gold pads and white silkscreen.
  - Chips are black with pin-1 dots. Electrolytic caps are cylinders with a stripe.
  - The DMM has a yellow holster. Probes are red and black. Fibre is yellow or aqua with LC/MPO ends.
  - The switch front is a row of QSFP cages with LEDs. The PSU and fan modules have handles.
  - Use the iso face shading (`fl`/`fr`/`ft`) with these colours instead of plain blue boxes when the object has a well-known real colour. Lesson CSS can add classes such as `.x5-pcb{fill:#1f6b3a}`. Keep labels readable in light and dark mode.

- Never use `id="chip"` in a lesson: the engine already adds `<g id="chip">` to every scene.

## Real parts on boards: use the shared helpers
Every resistor, small capacitor and IC drawn on a board must use the engine helpers on the `iso()` object (`const I = api.iso(...)`), never a plain cream/grey `box`:
- `I.smdR(x, y, z, '221', {along:'x'|'y', L, W, H, id, c})`: SMD chip resistor. Black body, tinned ends, white 3-digit code (221 = 220 Ω, 102 = 1 kΩ, 4R7 = 4.7 Ω, R010 = 10 mΩ shunt). Default size 1.6×0.8; scale L/W to the scene.
- `I.axialR(x, y, z, I.bandsFor(560), {along, L, D, lead})`: through-hole resistor with real colour bands. `bandsFor(ohms, tol='gold', fiveBand=false)`; five bands get a blue 1 % body automatically.
- `I.mlcc(x, y, z, {along})`: ceramic capacitor, brown with silver ends and no marking.
- `I.ic(x, y, w, d, 'LM358', {z, pins, quad})`: black IC with leads and a pin-1 dot.
- `I.cbox(x, y, z, w, d, h, '#hex')`: a box in a fixed real colour (PCB green `#1f6b3a`, solder mask, metal).
The code printed on the part must match the value the lesson talks about. Keep the reference designator (R1, R45) as a silk label next to the part, not on it. Sample: samples/parts.html.

## Lessons from wave 1 review (read before writing)
- **Terminals must be readable.** Any command, prompt, log or error the teacher talks about goes in a flat (not isometric) dark terminal panel inside the scene, about 13–15px mono, typed in sync with `cue`. Text on a tilted isometric monitor is decoration only. b3-2, b3-7 and b3-13 show the pattern.
- **Fill the terminal while the teacher talks.** A big empty terminal through a whole step wastes the scene.
- **Nothing beyond the page.** Don't invent states, codes, menu entries or thresholds the page doesn't show (wave 1 invented obmcutil states and had to remove them). If an example needs a value the page lacks, use the page's example instead.
- **Theory vs the book's number.** If your calculation gives a different number from the page's real case (96 s in theory vs "เกือบ 3 นาที" in the book), show both and label them: ทฤษฎี / ของจริงในเล่ม.
- **Don't contradict yourself.** The `say` text, the side panel and the cards must agree (one lesson said "หลายพันเท่า" while its card showed 2^32).
- **The caption (#cap) now sits below the scene,** so the full 1040×610 viewBox is yours.
- **Browsers:** use only your own headless script, one browser at a time, and close it. Never drive or close the shared Playwright MCP browser; other agents are using it. Too many parallel browsers make the local server drop connections.
- New lessons are not in `TDX_READY` yet; to open one in your test, add its id at runtime (e.g. route catalog.js and append `TDX_READY.push(id)`). Don't edit catalog.js.
