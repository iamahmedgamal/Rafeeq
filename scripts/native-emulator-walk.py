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

# The path the owner walked, plus the metro stop the code review named as the first suspect: a metro line whose
# station list is empty indexes [0] without a guard, so the walk opens the metro, picks a station, and comes back to it
# at the end. Each entry is (name, labels to try in order); the first one found on screen is tapped.
STATIONS = ['الشهداء', 'العتبة', 'السادات', 'جمال عبد الناصر', 'كلية البنات', 'الأهرام', 'الجيزة']
steps = [
    ('01-home', None),
    ('02-transit', ['مواصلات']),
    ('03-metro', ['المترو']),
    # The picker has to be opened: looking for station names on the metro screen found nothing, because they live
    # behind «اختر محطة». A missing label there said nothing about the app and everything about this list.
    ('04a-metro-picker-open', ['اختر محطة', 'محطة الركوب']),
    ('04-metro-station', STATIONS),
    ('05-superjet', ['بين المدن', 'سوبر جيت']),
    ('05b-superjet', ['سوبر جيت']),
    ('06-buses', ['الأتوبيسات', 'خطوط الأتوبيس', 'بين المدن']),
    ('07-metro-again', ['المترو']),
    ('08-metro-station-again', STATIONS),
    ('09-home-again', ['الرئيسية']),
    ('10-products', ['بدّل منتجك', 'بدل منتجك']),
    ('11-profile', ['حسابي']),
    # The last card of «حسابي» was reported cut. A screenshot of the top of the screen cannot show that, so the walk
    # scrolls to the end and keeps what the bottom actually looks like.
    ('12-profile-bottom', None),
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

    # First run shows the permissions screen before anything else, and a walk that never dismisses it would report
    # every later screen as "label not found" while the app sat on one screen the whole time.
    root = dump()
    if root is not None:
        skip = find(root, 'تخطى دلوقتي')
        if skip is not None:
            tap(skip)
            time.sleep(2.0)
            result['steps'].append({'step': '00-first-run', 'label': 'تخطى دلوقتي', 'state': 'dismissed'})

    # Every section shows its guide once on the first visit, and it covers the screen until it is closed. The walk
    # therefore closes a guide whenever one is on screen before it looks for anything else.
    def close_guide():
        r = dump()
        if r is None:
            return None
        for label in ('فهمت', 'تمام', 'إغلاق'):
            point = find(r, label)
            if point is not None:
                tap(point)
                time.sleep(1.5)
                return label
        return None

    for name, labels in steps:
        if name == '12-profile-bottom':
            for _ in range(6):
                adb('shell', 'input', 'swipe', '360', '1900', '360', '500', '250', check=False)
                time.sleep(0.7)
        if not alive():
            result['crashed'] = True
            result['crashAt'] = name + ' (before the tap)'
            break
        closed = close_guide()
        if closed:
            result['steps'].append({'step': name + '-guide', 'label': closed, 'state': 'dismissed'})
        if labels:
            root = dump()
            point, used = None, None
            if root is not None:
                for label in labels:
                    point = find(root, label)
                    if point is not None:
                        used = label
                        break
            if point is None:
                result['steps'].append({'step': name, 'label': '/'.join(labels), 'state': 'label-not-found'})
                shot(name + '-label-not-found.png')
                # What was actually on the screen, so a missing label is evidence instead of a dead end.
                if root is not None:
                    texts = [(n.get('text') or '') + '|' + (n.get('content-desc') or '') for n in root.iter()]
                    (OUT / (name + '-screen.txt')).write_text('\n'.join(t for t in texts if t.strip('|')), encoding='utf-8')
                continue
            tap(point)
            time.sleep(2.5)
        else:
            used = None
        shot(name + '.png')
        still = alive()
        result['steps'].append({'step': name, 'label': used, 'state': 'ok' if still else 'process-died'})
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
