#!/usr/bin/env python3
"""Offline renderer: Playwright + Chromium + ffmpeg (all preinstalled). Resumable for short tool-call limits.

build.py <spec.json> [--snap 1,2.5] [--draft] [--audio file] [--budget 240]
Exit code 3 = not finished yet: run the SAME command again until it prints "done".
"""
import base64, hashlib, json, mimetypes, shutil, subprocess, sys, time
from pathlib import Path

KIT = Path(__file__).resolve().parent
FPS, W, H = 30, 1080, 1920


def run(cmd):
    subprocess.run([str(c) for c in cmd], check=True)


def opt(args, name, default=None):
    return args[args.index(name) + 1] if name in args else default


def sheet(images, out):
    from PIL import Image, ImageDraw
    ims = [Image.open(p).convert('RGB').resize((270, 480)) for p in images]
    cv = Image.new('RGB', (270 * len(ims), 480))
    for i, im in enumerate(ims):
        ImageDraw.Draw(im).rectangle([25, 55, 245, 375], outline=(255, 0, 0), width=2)   # Instagram safe area
        cv.paste(im, (270 * i, 0))
    cv.save(out, quality=90)


def render(root, out, dur, mode='hf', draft=False, snap=None, audio=None, budget=240, size=(W, H), page_path='index.html'):
    """mode: hf (timeline / hf-seek), canvas (renderFrame+grab), renderat (window.renderAt)"""
    from playwright.sync_api import sync_playwright
    t0 = time.time()
    root, out = Path(root).resolve(), Path(out).resolve()
    stamp = hashlib.md5()
    for f in sorted(root.rglob('*')):
        if f.is_file() and f.suffix in ('.html', '.js', '.json') and not {'frames', 'seg'} & set(f.parts):
            stamp.update(f.read_bytes())
    stamp.update(f'{dur:.3f}{draft}'.encode())
    frames = out.parent / '.work' / (out.stem + '.frames')
    if frames.exists() and (not (frames / 'stamp').exists() or (frames / 'stamp').read_text() != stamp.hexdigest()):
        shutil.rmtree(frames)
    frames.mkdir(parents=True, exist_ok=True)
    (frames / 'stamp').write_text(stamp.hexdigest())
    total = round(dur * FPS)
    todo = [round(t * FPS) for t in snap] if snap else [i for i in range(total) if not (frames / f'f_{i:05d}.jpg').exists()]
    snaps, errors = [], []
    if todo:
        def serve(route):
            rel = route.request.url.split('http://app.local/', 1)[1].split('?')[0]
            f = root / rel
            if not f.is_file():
                return route.fulfill(status=404, body='')
            kind = 'text/javascript' if f.suffix in ('.js', '.mjs') else mimetypes.guess_type(f.name)[0]
            route.fulfill(path=str(f), content_type=kind or 'application/octet-stream')
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = b.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=.5 if draft else 1)
            pg.set_default_timeout(280000)
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
            pg.route('http://app.local/**', serve)
            pg.goto('http://app.local/' + page_path)
            try:
                ready = {'hf': "!('__built' in window) || window.__built", 'canvas': '!!window.renderFrame', 'renderat': '!!window.renderAt'}[mode]
                pg.wait_for_function(ready, timeout=120000)
                pg.evaluate('async () => { await Promise.all([...document.fonts].map(f => f.load())); await window.ready; }')
                for i in todo:
                    if not snap and time.time() - t0 > budget:
                        break
                    if mode == 'canvas':
                        data = base64.b64decode(pg.evaluate('f => { renderFrame(f); return grab(.95); }', i).split(',')[1])
                    else:
                        js = 't => window.renderAt(t)' if mode == 'renderat' else \
                             "t => { const l = window.__timelines; if (l && l.main) l.main.seek(t); window.dispatchEvent(new CustomEvent('hf-seek', {detail: {time: t}})); }"
                        pg.evaluate(js, i / FPS)
                        data = pg.screenshot(type='jpeg', quality=95)
                    if errors:
                        raise RuntimeError('page error')
                    f = frames / (f'snap_{i:05d}.jpg' if snap else f'f_{i:05d}.jpg')
                    f.write_bytes(data)
                    snaps.append(f)
            except Exception as e:
                sys.exit(f'render failed: {e}\n' + '\n'.join(errors[:8]))
            b.close()
    if snap:
        sheet(snaps, out.with_suffix('.sheet.jpg'))
        print(f'stills sheet: {out.with_suffix(".sheet.jpg")} ({time.time() - t0:.0f}s)')
        return
    have = len(list(frames.glob('f_*.jpg')))
    if have < total:
        print(f'LANJUT: {have}/{total} frames. Run the same command again.')
        sys.exit(3)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-framerate', FPS, '-i', frames / 'f_%05d.jpg']
    if audio:
        cmd += ['-i', audio, '-map', '0:v', '-map', '1:a', '-af', 'apad,loudnorm=I=-14:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest']
    if size != (W, H) and not draft:
        cmd += ['-vf', f'scale={W}:{H}:flags=lanczos']
    cmd += ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-t', f'{total / FPS:.3f}', '-movflags', '+faststart', out]
    run(cmd)
    sheet([frames / f'f_{int((k + .5) * total / 6):05d}.jpg' for k in range(6)], out.with_suffix('.sheet.jpg'))
    print(f'done: {out}\nsheet: {out.with_suffix(".sheet.jpg")}')


def load_spec(path, defaults):
    spec = json.loads(Path(path).read_text(encoding='utf-8'))
    for k, v in defaults.items():
        spec.setdefault(k, v)
    return spec


def prepare(template, spec, dur, work, three):
    shutil.rmtree(work, ignore_errors=True)
    (work / 'vendor').mkdir(parents=True)
    html = Path(template).read_text(encoding='utf-8')
    if 'vendor/gsap.min.js' in html:       # run the scene only after fonts load, so text measurements are right
        a, b = '(function () {\nconst SPEC', '})();\n</script>'
        if a in html and b in html:
            html = html.replace(a, 'window.__built = false;\nPromise.all([...document.fonts].map(f => f.load())).then(function () {\nconst SPEC', 1)
            i = html.rindex(b)
            html = html[:i] + 'window.__built = true;\n});\n</script>' + html[i + len(b):]
    data = json.dumps(spec, ensure_ascii=False).replace('</', '<\\/')
    (work / 'index.html').write_text(html.replace('__SPEC__', data).replace('__DURATION__', f'{dur:.3f}'), encoding='utf-8')
    shutil.copytree(KIT / 'fonts', work / 'fonts', copy_function=shutil.copyfile)
    shutil.copyfile(KIT / 'vendor' / 'gsap.min.js', work / 'vendor' / 'gsap.min.js')
    if three:
        shutil.copytree(KIT / 'vendor' / 'three', work / 'vendor' / 'three', copy_function=shutil.copyfile)


def build(template, defaults, duration=lambda spec: 4.0, three=False, check=None):
    args = sys.argv[1:]
    if not args or args[0] in ('-h', '--help'):
        sys.exit(__doc__)
    if three and not (KIT / 'vendor' / 'three' / 'three.module.js').exists():
        sys.exit('This 3D style is not active in this package (three.js is not bundled). Offer a 2D style instead.')
    spec_path = Path(args[0]).resolve()
    snap = [float(x) for x in opt(args, '--snap').split(',')] if '--snap' in args else None
    spec = load_spec(spec_path, defaults)
    if check:
        check(spec)
    dur = duration(spec) + float(spec.get('hold', 0))
    out = Path(spec['out']) if spec.get('out') else spec_path.with_suffix('.mp4')
    out = out if out.is_absolute() else spec_path.parent / out
    if spec.get('template'):
        template = (spec_path.parent / spec['template']).resolve()
    work = spec_path.parent / '.work' / out.stem
    prepare(template, spec, dur, work, three)
    render(work, out, dur, draft='--draft' in args, snap=snap, audio=opt(args, '--audio'), budget=float(opt(args, '--budget', 240)))
