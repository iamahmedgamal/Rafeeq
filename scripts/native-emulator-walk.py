#!/usr/bin/env python3
"""Walk the native app on a real emulator, capture every screen, and keep the crash log.

Why this exists: Paparazzi cannot start on this module (its 1.3.4 SDK fails to initialise against AGP 8.5.2 /
compileSdk 36, and 1.3.5 needs Kotlin 2.0), so the only honest pictures of the app are pictures of it running. This
walks the path the owner walked when the app closed itself - home, transit, trains, Super Jet, stands, buses, Super
Jet again - and stops the moment the process dies, keeping the logcat that says why.

Nothing here asserts a screen's content: it records what was on screen and whether the app survived the tap. A
missing label is recorded as skipped, never as a pass.
"""
import json, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path

PKG = 'eg.rafeeq.app'
OUT = Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'native-emulator-walk'
OUT.mkdir(parents=True, exist_ok=True)
SERIAL = os.environ.get('ANDROID_SERIAL', 'emulator-5554')

def adb(*args, check=True, timeout=90):
    r = subprocess.run(['adb', '-s', SERIAL, *args], capture_output=True, timeout=timeout)
    if check and r.returncode != 0:
        raise RuntimeError('adb %s failed: %s' % (' '.join(args), r.stderr.decode('utf-8', 'replace')[:400]))
    return r.stdout.decode('utf-8', 'replace')

def alive():
    return adb('shell', 'pidof', PKG, check=False).strip() != ''

def dump():
    remote = '/sdcard/walk.xml'
    adb('shell', 'rm', '-f', remote, check=False)
    adb('shell', 'uiautomator', 'dump', remote, check=False, timeout=60)
    xml = adb('shell', 'cat', remote, check=False)
    if '<hierarchy' not in xml:
        return None
    try:
        return ET.fromstring(xml)
    except ET.ParseError:
        return None

def centre(node):
    m = re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.get('bounds', ''))
    if not m:
        return None
    x1, y1, x2, y2 = map(int, m.groups())
    if x2 <= x1 or y2 <= y1:
        return None
    return (x1 + x2) // 2, (y1 + y2) // 2

def find(root, label):
    for node in root.iter():
        if (node.get('text') or '') == label or (node.get('content-desc') or '') == label:
            point = centre(node)
            if point:
                return point
    for node in root.iter():
        text = (node.get('text') or '') + (node.get('content-desc') or '')
        if label in text:
            point = centre(node)
            if point:
                return point
    return None

def shot(name):
    path = OUT / name
    with open(path, 'wb') as fh:
        fh.write(subprocess.run(['adb', '-s', SERIAL, 'exec-out', 'screencap', '-p'],
                                capture_output=True, timeout=60).stdout)
    return path

def tap(point):
    adb('shell', 'input', 'tap', str(point[0]), str(point[1]))

steps = [
    ('01-home', None),
    ('02-transit', 'مواصلات'),
    ('03-trains', 'القطارات'),
    ('04-superjet', 'سوبر جيت'),
    ('05-stands', 'المواقف'),
    ('06-buses', 'الأتوبيسات'),
    ('07-superjet-again', 'سوبر جيت'),
]

result = {'package': PKG, 'steps': [], 'crashed': False, 'crashAt': None}
try:
    adb('logcat', '-c', check=False)
    adb('shell', 'am', 'force-stop', PKG, check=False)
    adb('shell', 'am', 'start', '-n', PKG + '/.MainActivity', '--ez', 'rfq_smoke', 'true', check=False)
    deadline = time.time() + 60
    while time.time() < deadline and not alive():
        time.sleep(2)
    time.sleep(6)  # let the first frame settle before the first capture

    for name, label in steps:
        if not alive():
            result['crashed'] = True
            result['crashAt'] = name + ' (before the tap)'
            break
        if label:
            root = dump()
            point = find(root, label) if root is not None else None
            if point is None:
                result['steps'].append({'step': name, 'label': label, 'state': 'label-not-found'})
                shot(name + '-label-not-found.png')
                continue
            tap(point)
            time.sleep(2.5)
        shot(name + '.png')
        still = alive()
        result['steps'].append({'step': name, 'label': label, 'state': 'ok' if still else 'process-died'})
        if not still:
            result['crashed'] = True
            result['crashAt'] = name
            break
finally:
    (OUT / 'crash.log').write_text(adb('logcat', '-b', 'crash', '-d', check=False), encoding='utf-8')
    (OUT / 'logcat.txt').write_text(adb('logcat', '-d', check=False), encoding='utf-8')
    (OUT / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False, indent=2))

# The walk itself always "passes": a crash is evidence, not a broken pipeline. The verdict is in result.json.
sys.exit(0)
