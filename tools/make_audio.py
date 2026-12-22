"""Records the teacher's voice for every lesson, so the app speaks offline on any computer.

    uv run --with edge-tts python tools/make_audio.py                 # every lesson file
    uv run --with edge-tts python tools/make_audio.py b1-16 b1-18     # only these
    RATE=-15% (default) and VOICE=th-TH-PremwadeeNeural (default) can be changed, e.g.
    VOICE=th-TH-NiwatNeural uv run --with edge-tts python tools/make_audio.py

Each sentence becomes audio/<id>/<hash>.mp3. The hash covers the voice and the spoken text, so an edited
sentence gets a new file and an unchanged one is never recorded twice. audio/<id>/map.js tells the app
which file belongs to which sentence; a sentence with no file is read by the computer's own voice.
Needs the network (Microsoft's read-aloud service, free, no account). Run it outside the sandbox.
"""
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = os.environ.get('VOICE', 'th-TH-PremwadeeNeural')
RATE = os.environ.get('RATE', '-15%')  # the learner asked for a slightly slower teacher (2026-12-21)
PARALLEL = int(os.environ.get('PARALLEL', '2'))  # the service drops requests when pushed harder


def spoken(t: str) -> str:
    """The same clean-up the app does before speaking (engine.js `spoken`)."""
    t = re.sub(r'<[^>]+>', '', t).replace('**', '').replace('`', '')
    for a, b in (('×', ' คูณ '), ('≈', ' ประมาณ '), ('≤', ' ไม่เกิน '), ('≥', ' อย่างน้อย '), ('→', ' ไปที่ ')):
        t = t.replace(a, b)
    return re.sub(r'\s+', ' ', t).strip()


def file_for(lesson: str, text: str) -> str:
    h = hashlib.sha1(f'{VOICE}|{RATE}|{spoken(text)}'.encode()).hexdigest()[:12]
    return f'{lesson}/{h}.mp3'


async def record(text: str, dest: str, sem: asyncio.Semaphore) -> bool:
    async with sem:
        for attempt in range(12):
            try:
                tmp = dest + '.part'
                await edge_tts.Communicate(spoken(text), VOICE, rate=RATE).save(tmp)
                if os.path.getsize(tmp) > 1000:
                    os.replace(tmp, dest)
                    return True
            except Exception as e:  # the service drops connections now and then
                print(f'  retry {attempt + 1}: {type(e).__name__}', file=sys.stderr)
            await asyncio.sleep(min(3 + attempt * 3, 20))
        return False


async def main() -> None:
    want = set(sys.argv[1:])
    files = sorted(f for f in os.listdir(os.path.join(ROOT, 'lessons')) if f.endswith('.js'))
    files = [os.path.join('lessons', f) for f in files if not want or f[:-3] in want]
    says = json.loads(subprocess.check_output(['node', 'tools/dump_say.js', *files], cwd=ROOT))
    sem = asyncio.Semaphore(PARALLEL)
    for lesson, lines in says.items():
        if not lines:
            print(f'{lesson}: no teacher script, skipped')
            continue
        os.makedirs(os.path.join(ROOT, 'audio', lesson), exist_ok=True)
        jobs, mapping = [], {}
        for t in lines:
            rel = file_for(lesson, t)
            mapping[t] = rel
            dest = os.path.join(ROOT, 'audio', rel)
            if not os.path.exists(dest):
                jobs.append((t, dest))
        ok = await asyncio.gather(*(record(t, d, sem) for t, d in jobs))
        missing = {t for (t, _), good in zip(jobs, ok) if not good}
        mapping = {t: f for t, f in mapping.items() if t not in missing}
        with open(os.path.join(ROOT, 'audio', lesson, 'map.js'), 'w') as fh:
            fh.write(f'TDX.audio({json.dumps(lesson)}, {json.dumps(mapping, ensure_ascii=False)});\n')
        keep = {os.path.basename(f) for f in mapping.values()} | {'map.js'}
        for old in os.listdir(os.path.join(ROOT, 'audio', lesson)):  # recordings of edited sentences or an old voice/rate
            if old not in keep:
                os.remove(os.path.join(ROOT, 'audio', lesson, old))
        print(f'{lesson}: {len(lines)} sentences, {len(jobs) - len(missing)} recorded now, {len(missing)} failed')


asyncio.run(main())
