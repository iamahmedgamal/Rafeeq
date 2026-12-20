#!/usr/bin/env python3
"""Measure every logo in the 20 Dec 2026 batch: size, and the contrast its artwork reaches on a white plate.

Why: every file in this batch is `color-on-light` - drawn for a light surface - so the app draws it on a light plate in
both themes. A mark that cannot reach 3:1 against white would be printed faint, and a file below the 120px floor the
manifest claims is not artwork at all (one delivered file was a 1x1 transparent pixel). The app reads this table, not
the images: a brand measured as too light gets a dark plate, and a file measured as too small is dropped and the brand
falls back to its letter square.

Usage: python3 scripts/measure-brand-logos.py [--check]
Writes docs/data/brand-logos-2026-12-20.measured.tsv.
"""
import csv, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'docs/data/brand-logos-2026-12-20.tsv')
OUT = os.path.join(ROOT, 'docs/data/brand-logos-2026-12-20.measured.tsv')
DIR = os.path.join(ROOT, 'public/brand-logos')
FLOOR = 3.0
MIN_PX = 120


def lum(px):
    def f(c):
        c = c / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(px[0]) + 0.7152 * f(px[1]) + 0.0722 * f(px[2])


def measure(path):
    im = Image.open(path)
    w, h = im.size
    if w < MIN_PX or h < MIN_PX:
        return w, h, '', 'drop', f'{w}x{h} under {MIN_PX}px'
    rgba = im.convert('RGBA')
    px = rgba.load()
    darkest = 1.0
    for y in range(0, h, max(1, h // 40)):
        for x in range(0, w, max(1, w // 40)):
            r, g, b, a = px[x, y]
            if a < 200:
                continue
            l = lum((r, g, b))
            if l < darkest:
                darkest = l
    contrast = 1.05 / (darkest + 0.05)
    plate = 'light' if contrast >= FLOOR else 'dark'
    return w, h, f'{contrast:.2f}', plate, ''


rows = list(csv.DictReader(open(MANIFEST), delimiter='\t'))
out = []
for row in rows:
    path = os.path.join(DIR, row['file'])
    if not os.path.exists(path):
        out.append({'brand': row['brand'], 'file': row['file'], 'width': '', 'height': '', 'contrast_on_white': '', 'plate': 'drop', 'why': 'missing'})
        continue
    if row['file'].lower().endswith('.svg'):
        out.append({'brand': row['brand'], 'file': row['file'], 'width': '', 'height': '', 'contrast_on_white': '', 'plate': 'light', 'why': 'svg: not measured'})
        continue
    w, h, contrast, plate, why = measure(path)
    out.append({'brand': row['brand'], 'file': row['file'], 'width': w, 'height': h, 'contrast_on_white': contrast, 'plate': plate, 'why': why})

fields = ['brand', 'file', 'width', 'height', 'contrast_on_white', 'plate', 'why']
text = '\t'.join(fields) + '\n' + ''.join('\t'.join(str(r[f]) for f in fields) + '\n' for r in out)
if '--check' in sys.argv:
    current = open(OUT).read() if os.path.exists(OUT) else ''
    if current != text:
        print('brand logo measurements are stale; run python3 scripts/measure-brand-logos.py')
        sys.exit(1)
    print(f'brand logo measurements ok: {len(out)} rows')
    sys.exit(0)
open(OUT, 'w').write(text)
drops = [r for r in out if r['plate'] == 'drop']
dark = [r for r in out if r['plate'] == 'dark']
print(f'measured {len(out)} · dropped {len(drops)} · dark plate {len(dark)}')
for r in drops: print('  drop', r['file'], r['why'])
for r in dark: print('  dark plate', r['file'], r['contrast_on_white'])
