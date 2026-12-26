#!/usr/bin/env python3
"""build.py <folder>/story.json [--audio rekaman.mp3] [--snap 1,5,9] [--draft] [--budget 240] [--timing] [--cek]
Exit code 3 / LANJUT = jalankan lagi perintah yang sama persis sampai "done"."""
import json, re, shutil, subprocess, sys
from functools import lru_cache
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
KIT = HERE / 'kit'
sys.path.insert(0, str(KIT))
import anim  # noqa: E402

FPS = 30
# (warna label nama, warna sorot subtitle)
PALETTE = [['#cf861c', '#ffcb5c'], ['#86329a', '#e29cff'], ['#2f6fd0', '#6cc4ff'], ['#26232e', '#ff6170'], ['#2f7a4a', '#7fe0a0']]
def check(spec):
    err = []
    cast, lines = spec.get('cast') or {}, spec.get('lines') or []
    if not cast or not lines:
        sys.exit('story.json butuh "cast" dan "lines"')
    for n, (cid, c) in enumerate(cast.items()):
        c.setdefault('name', cid.upper())
        c.setdefault('colors', PALETTE[n % len(PALETTE)])
    for n, l in enumerate(lines, 1):
        if l.get('who') not in cast or not str(l.get('text', '')).strip():
            err.append(f'baris {n}: "who" harus ada di cast dan "text" tidak boleh kosong')
    if err:
        sys.exit('\n'.join(err))


def decode(path, sr):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def syllables(text):
    return sum(len(re.findall('[aiueo]', w.lower())) or 1 for w in text.split()) + 1.2 * len(re.findall(r'[.?!,]', text))


def silences(path):
    out = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'silencedetect=noise=-35dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    a = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', out)]
    b = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    return list(zip(a, b))


def align(texts, sil, dur):
    """batas tiap dialog = jeda rekaman yang paling cocok dengan panjang kalimat"""
    w = [syllables(t) for t in texts]
    lead = sil[0][1] if sil and sil[0][0] <= .1 else 0.0
    end = sil[-1][0] if sil and sil[-1][1] >= dur - .2 else dur
    sil = [(s, e) for s, e in sil if s > lead + .2 and e < end - .2]

    def speech(a, b):
        return b - a - sum(max(0, min(e, b) - max(s, a)) for s, e in sil)
    rate = speech(lead, end) / sum(w)

    @lru_cache(None)
    def best(i, start):
        if i == len(w) - 1:
            return (speech(start, end) - w[i] * rate) ** 2 / w[i], ()
        res = (1e18, ())
        for k, (s, e) in enumerate(sil):
            if s <= start + .4:
                continue
            d = speech(start, s)
            if d > w[i] * rate * 2.2 + 1.5:
                break
            cost, path = best(i + 1, e)
            cost += (d - w[i] * rate) ** 2 / w[i] - .25 * min(e - s, 1.2)
            if cost < res[0]:
                res = (cost, (k,) + path)
        return res
    cost, path = best(0, lead)
    if len(path) != len(w) - 1:
        print('PERINGATAN: jeda rekaman kurang jelas; waktu dibagi menurut panjang kalimat. Cek sinkronisasinya.')
        cum = np.cumsum([0] + w) / sum(w) * (end - lead) + lead
        return [(float(a), float(b)) for a, b in zip(cum[:-1], cum[1:])]
    out, t = [], lead
    for k in path:
        out.append((t, sil[k][0]))
        t = sil[k][1]
    return out + [(t, end)]


def word_times(lines, sil):
    out = []
    for n, l in enumerate(lines):
        a, b = l['start'], l['end']
        gaps = [(s, e) for s, e in sil if s > a and e < b]
        total = b - a - sum(e - s for s, e in gaps)

        def at(p):
            v = a + p * total
            for s, e in gaps:
                if v > s:
                    v += e - s
            return v
        words = l['text'].split()
        w = [syllables(x) for x in words]
        c = np.cumsum([0] + w) / sum(w)
        out += [{'w': x, 'line': n, 's': round(float(at(c[k])), 3), 'e': round(float(at(c[k + 1])), 3)} for k, x in enumerate(words)]
    return out


def cek(root, total, step=.25):
    """jalankan semua adegan tiap 0,25 detik dan laporkan benda/tokoh yang saling menembus"""
    from playwright.sync_api import sync_playwright
    errors, hits = [], {}

    def serve(route):
        f = root / route.request.url.split('http://app.local/', 1)[1].split('?')[0]
        if not f.is_file():
            return route.fulfill(status=404, body='')
        route.fulfill(path=str(f), content_type='text/javascript' if f.suffix == '.js' else 'text/html' if f.suffix == '.html' else 'application/octet-stream')
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('http://app.local/**', serve)
        data = (root / 'data.js').read_text(encoding='utf-8')
        (root / 'data.js').write_text(data.replace('"scale": 1', '"scale": 0.25').replace('"scale": 0.5', '"scale": 0.25'), encoding='utf-8')
        pg.goto('http://app.local/index.html')
        try:
            pg.wait_for_function('!!window.checkFrame', timeout=60000)
            for i in range(int(total / step)):
                for msg, d in pg.evaluate(f'checkFrame({round(i * step * FPS)})'):
                    h = hits.setdefault(msg, [i * step, i * step, d])
                    h[1], h[2] = i * step, max(h[2], d)
        except Exception as e:
            sys.exit(f'cek gagal: {e}\n' + '\n'.join(errors[:8]))
        b.close()
    if not hits:
        print('CEK BERSIH: tidak ada yang menembus.')
        return
    print(f'CEK: {len(hits)} masalah (perbaiki posisi di scene.js, lalu cek lagi)')
    for msg, (a, z, d) in sorted(hits.items(), key=lambda x: x[1][0])[:40]:
        print(f'  {a:5.1f}-{z:5.1f} dtk  {msg}  [{d * 100:.0f} cm]')
    sys.exit(2)


def main():
    args = sys.argv[1:]
    if not args or args[0] in ('-h', '--help'):
        sys.exit(__doc__)
    path = Path(args[0]).resolve()
    if not (path.parent / 'scene.js').exists():
        sys.exit('scene.js belum ada di folder yang sama dengan story.json (lihat GUIDE.md)')
    spec = json.loads(path.read_text(encoding='utf-8'))
    check(spec)
    lines = spec['lines']
    audio = anim.opt(args, '--audio')
    audio = str(Path(audio).resolve()) if audio else None
    sil, env = [], []
    timed = all('start' in l and 'end' in l for l in lines)
    if audio:
        x = decode(audio, 30000)
        dur = len(x) / 30000
        r = np.sqrt((x[:len(x) // 1000 * 1000].reshape(-1, 1000) ** 2).mean(1))
        r = np.clip(r / max(np.percentile(r, 92), 1e-6), 0, 1)
        r[r < .1] = 0
        env = [round(float(v), 2) for v in r]
        sil = silences(audio)
        if not timed:
            for l, (a, b) in zip(lines, align([l['text'] for l in lines], sil, dur)):
                l['start'], l['end'] = round(a, 2), round(b, 2)
    elif not timed:
        t = .3
        for l in lines:
            d = max(1.4, syllables(l['text']) * .19)
            l['start'], l['end'] = round(t, 2), round(t + d, 2)
            t += d + .45
    total = (dur if audio else lines[-1]['end']) + (2.2 if spec.get('ending') else .8)
    if '--timing' in args:
        for n, l in enumerate(lines, 1):
            print(f"{n:2} {l['start']:6.2f}-{l['end']:6.2f}  {l['who']}: {l['text'][:60]}")
        return
    if not env:   # tanpa rekaman: mulut tetap bergerak
        env = [round(float(abs(np.sin(i * .9)) * .8), 2) for i in range(int(total * FPS) + 1)]
    words = json.loads((path.parent / spec['words']).read_text()) if spec.get('words') else word_times(lines, sil)
    draft = '--draft' in args
    data = {'title': spec.get('title', ''), 'badge': spec.get('badge', ''), 'ending': spec.get('ending'), 'cards': spec.get('cards', []),
            'cast': spec['cast'], 'lines': lines, 'words': words, 'env': env, 'dur': round(total, 3), 'scale': .5 if draft else 1}
    out = path.parent / (spec.get('file', 'video') + '.mp4')
    work = path.parent / '.work' / out.stem
    shutil.rmtree(work, ignore_errors=True)
    shutil.copytree(HERE / 'engine', work, copy_function=shutil.copyfile)
    shutil.copyfile(path.parent / 'scene.js', work / 'scene.js')
    shutil.copytree(KIT / 'vendor' / 'three', work / 'three', copy_function=shutil.copyfile)
    for src, dst in (('inter-tight-latin-800-normal', 'it'), ('inter-700-normal', 'inter-700-normal'), ('Newsreader-500-normal', 'nr')):
        shutil.copyfile(KIT / 'fonts' / f'{src}.woff2', work / f'{dst}.woff2')
    (work / 'data.js').write_text('const DATA=' + json.dumps(data, ensure_ascii=False), encoding='utf-8')
    snap = [float(v) for v in anim.opt(args, '--snap').split(',')] if '--snap' in args else None
    if '--cek' in args:
        return cek(work, total)
    anim.render(work, out, total, mode='canvas', draft=draft, snap=snap, audio=audio, budget=float(anim.opt(args, '--budget', 240)))


if __name__ == '__main__':
    main()
