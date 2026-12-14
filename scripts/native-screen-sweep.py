#!/usr/bin/env python3
"""Capture every screen the app will show, one picture per screen, and record what was on it.

Why this exists: the owner asked for a screen-by-screen review of the native app - every tab, every
screen inside a tab, every sheet - and a review needs pictures of what is actually rendered, not a
reading of the source. Paparazzi cannot run on this module, so the only honest pictures are of the app
running on a device.

What it does not claim: a screen it could not reach is recorded as unreachable with the text that was on
screen instead, never as a pass. Data-backed states (a populated feed, a saved vault) need an account the
emulator does not have; those are named in the report rather than faked.
"""
import json, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path

PKG = 'eg.rafeeq.app'
OUT = Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'native-screen-sweep'
OUT.mkdir(parents=True, exist_ok=True)
SERIAL = os.environ.get('ANDROID_SERIAL', 'emulator-5554')
BUDGET_S = int(os.environ.get('SWEEP_BUDGET_S', '540'))
# One focused pass instead of the whole walk. The full sweep takes longer than a job window sometimes allows, and a
# review that a time budget cut in half is worse than four short runs that each finish. Empty means the full sweep.
FOCUS = os.environ.get('SWEEP_FOCUS', '').strip()
# Captures that are not Rafeeq (launcher, another app, a dead process) and
# process deaths noticed between captures. Any entry here fails the run:
# on 2026-12-14 the trains screen crashed to the launcher, the sweep
# photographed the launcher as «07-trains», relaunched the app, and still
# reported success. A picture of anything that is not Rafeeq is a failure,
# never a captured screen.
FAILURES = []


def adb(*args, check=True, timeout=90):
    r = subprocess.run(['adb', '-s', SERIAL, *args], capture_output=True, timeout=timeout)
    if check and r.returncode != 0:
        raise RuntimeError('adb %s failed: %s' % (' '.join(args), r.stderr.decode('utf-8', 'replace')[:300]))
    return r.stdout.decode('utf-8', 'replace')


def alive():
    return adb('shell', 'pidof', PKG, check=False).strip() != ''


def parse_foreground(dumpsys_text):
    """Package of the focused window from `dumpsys window windows` /
    `dumpsys activity activities` output, or None when unreadable."""
    m = re.search(r'mCurrentFocus=Window\{[^}]*?\s([A-Za-z0-9_.]+)/', dumpsys_text or '')
    if m:
        return m.group(1)
    m = re.search(r'(?:topResumedActivity|mResumedActivity)[^\n]*?\s([A-Za-z0-9_.]+)/', dumpsys_text or '')
    if m:
        return m.group(1)
    return None


def foreground_package():
    fg = parse_foreground(adb('shell', 'dumpsys', 'window', 'windows', check=False))
    if fg:
        return fg
    return parse_foreground(adb('shell', 'dumpsys', 'activity', 'activities', check=False))


def dump_packages(root):
    if root is None:
        return set()
    return {node.get('package') for node in root.iter() if node.get('package')}


def screen_is_rafeeq(root):
    """(ok, why): the picture about to be taken is Rafeeq itself — process
    alive, Rafeeq in the accessibility tree, and no other app focused."""
    if not alive():
        return False, 'process dead (pidof %s empty)' % PKG
    packages = dump_packages(root)
    if packages and PKG not in packages:
        return False, 'accessibility tree belongs to %s, not %s' % (','.join(sorted(packages)), PKG)
    fg = foreground_package()
    if fg and fg != PKG:
        return False, 'foreground package is %s, not %s' % (fg, PKG)
    if not packages and not fg:
        return False, 'could not confirm Rafeeq is on screen (no dump, no foreground)'
    return True, ''


def dump():
    remote = '/sdcard/sweep.xml'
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


def find(root, label, exact=True):
    if root is None:
        return None
    for node in root.iter():
        text = (node.get('text') or '') + (node.get('content-desc') or '')
        if (exact and text == label) or (not exact and label in text):
            point = centre(node)
            if point:
                return point
    return None


def tap(point):
    adb('shell', 'input', 'tap', str(point[0]), str(point[1]))


def back():
    adb('shell', 'input', 'keyevent', '4', check=False)
    time.sleep(1.2)


def shot(name):
    with open(OUT / (name + '.png'), 'wb') as fh:
        fh.write(subprocess.run(['adb', '-s', SERIAL, 'exec-out', 'screencap', '-p'],
                                capture_output=True, timeout=60).stdout)


def texts(root):
    if root is None:
        return []
    out = []
    for node in root.iter():
        for value in (node.get('text'), node.get('content-desc')):
            if value and value.strip():
                out.append(value.strip())
    return out


def capture(name, record):
    """One picture plus the words on it, so the review reads the screen instead of guessing.
    A picture that is not Rafeeq (launcher after a crash, another app) is
    recorded as a failure and fails the whole run — it is evidence of the
    crash, never a captured screen."""
    root = dump()
    ok, why = screen_is_rafeeq(root)
    shot(name)
    words = texts(root)
    (OUT / (name + '.txt')).write_text('\n'.join(words), encoding='utf-8')
    entry = {'screen': name, 'texts': words[:40], 'alive': alive(), 'is_rafeeq': ok}
    if not ok:
        entry['why'] = why
        FAILURES.append({'screen': name, 'why': why})
        print('SWEEP FAILURE %s: %s' % (name, why), file=sys.stderr)
    record.append(entry)
    return root


def ensure_app():
    """Back can leave the app: the dump then shows the launcher, and every label after that is a lie.
    Returns True when the app is on screen."""
    if alive():
        root = dump()
        if root is not None and any(t in ('الرئيسية', 'حسابي') for t in texts(root)):
            return True
    if not alive():
        # Relaunching after a crash must not erase the crash: the death
        # itself fails the run even if every later picture is fine.
        FAILURES.append({'screen': 'ensure_app', 'why': 'process dead before relaunch (crash between captures)'})
        print('SWEEP FAILURE ensure_app: process dead before relaunch', file=sys.stderr)
    adb('shell', 'am', 'start', '-n', PKG + '/.MainActivity', check=False)
    time.sleep(5)
    dismiss_overlays()
    return alive()


def dismiss_overlays():
    """First-run permissions and the one-time section guides cover whatever is underneath them."""
    for _ in range(3):
        root = dump()
        moved = False
        for label in ('تخطى دلوقتي', 'فهمت', 'تمام', 'إغلاق', 'بعدين'):
            point = find(root, label)
            if point is not None:
                tap(point)
                time.sleep(1.4)
                moved = True
                break
        if not moved:
            return


def goto_tab(label):
    point = find(dump(), label)
    if point is None:
        return False
    tap(point)
    time.sleep(2.2)
    dismiss_overlays()
    return True


def open_row(label):
    """A row on «حسابي»: scroll until it is on screen, tap it, let the screen settle."""
    for _ in range(6):
        root = dump()
        point = find(root, label, exact=False)
        if point is not None:
            tap(point)
            time.sleep(2.4)
            dismiss_overlays()
            return True
        adb('shell', 'input', 'swipe', '360', '1700', '360', '1100', '220', check=False)
        time.sleep(0.9)
    return False


def run_focus(focus, record, unreachable):
    """One short, independent check. Each returns a verdict line the report can quote."""
    if focus == 'plans':
        if not goto_tab('حسابي'):
            unreachable.append({'screen': 'plans', 'why': '«حسابي» tab not found'})
            return
        if not open_row('الباقات'):
            unreachable.append({'screen': 'plans', 'why': 'no «الباقات» row on «حسابي»'})
            return
        capture('focus-plans', record)
        text = ' '.join(record[-1]['texts'])
        record.append({'screen': 'focus-plans-verdict', 'texts': [
            'manual payment visible: ' + ('yes' if ('InstaPay' in text or 'إنستاباي' in text or 'PayPal' in text) else 'no'),
            'price line: ' + ('; '.join([w for w in text.split() if any(c.isdigit() for c in w)][:8])),
        ]})
    elif focus == 'privacy':
        if not goto_tab('حسابي'):
            unreachable.append({'screen': 'privacy', 'why': '«حسابي» tab not found'})
            return
        if not open_row('سياسة الخصوصية'):
            unreachable.append({'screen': 'privacy', 'why': 'no privacy row'})
            return
        capture('focus-privacy', record)
        adb('shell', 'input', 'swipe', '360', '1700', '360', '800', '220', check=False)
        time.sleep(0.8)
        capture('focus-privacy-bottom', record)
    elif focus == 'family':
        if not goto_tab('الرئيسية'):
            unreachable.append({'screen': 'family', 'why': 'home tab not found'})
            return
        home = ' '.join(texts(dump()))
        record.append({'screen': 'focus-family-home', 'texts': ['بيتك tile on home: ' + ('yes' if 'بيتك' in home else 'no')]})
        capture('focus-family-home', record)
        if not goto_tab('حسابي'):
            return
        found = open_row('أفراد البيت')
        record.append({'screen': 'focus-family-profile', 'texts': ['أفراد البيت row on «حسابي»: ' + ('yes' if found else 'no')]})
        capture('focus-family-profile', record)
    elif focus == 'community':
        if not goto_tab('الرئيسية'):
            unreachable.append({'screen': 'community', 'why': 'home tab not found'})
            return
        root = dump()
        point = find(root, 'اسأل مجرب', exact=False) or find(root, 'مجتمع', exact=False)
        if point is None:
            unreachable.append({'screen': 'community', 'why': 'no community entry on home'})
            return
        tap(point)
        time.sleep(3.0)
        dismiss_overlays()
        capture('focus-community', record)
        text = ' '.join(record[-1]['texts'])
        record.append({'screen': 'focus-community-verdict', 'texts': ['بيتك room visible: ' + ('yes' if 'بيتك' in text else 'no')]})
    elif focus == 'tiles':
        if not goto_tab('الرئيسية'):
            unreachable.append({'screen': 'tiles', 'why': 'home tab not found'})
            return
        root = dump()
        tiles = []
        for node in root.iter() if root is not None else []:
            if node.get('clickable') == 'true':
                label = (node.get('text') or '').strip()
                if label and 2 <= len(label) <= 40 and label not in tiles and label not in (
                        'الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'رجوع', 'رتّب الأقسام'):
                    tiles.append(label)
        record.append({'screen': 'focus-tiles-list', 'texts': tiles})
        for label in tiles[:8]:
            if not ensure_app():
                unreachable.append({'screen': 'tile:' + label, 'why': 'the app left the screen'})
                continue
            goto_tab('الرئيسية')
            target = find(dump(), label)
            if target is None:
                unreachable.append({'screen': 'tile:' + label, 'why': 'not on the home screen'})
                continue
            tap(target)
            time.sleep(2.6)
            dismiss_overlays()
            capture('tile-' + re.sub(r'\s+', '-', label), record)
            back()
            time.sleep(0.8)
    else:
        unreachable.append({'screen': focus, 'why': 'unknown focus'})


def main():
    record, unreachable = [], []
    started = time.time()
    adb('logcat', '-c', check=False)
    adb('shell', 'am', 'force-stop', PKG, check=False)
    adb('shell', 'am', 'start', '-n', PKG + '/.MainActivity', '--ez', 'rfq_smoke', 'true', check=False)
    deadline = time.time() + 60
    while time.time() < deadline and not alive():
        time.sleep(2)
    time.sleep(6)
    dismiss_overlays()

    if FOCUS:
        try:
            run_focus(FOCUS, record, unreachable)
        finally:
            (OUT / 'sweep.json').write_text(json.dumps(
                {'focus': FOCUS, 'screens': record, 'unreachable': unreachable,
                 'failures': FAILURES, 'alive': alive()},
                ensure_ascii=False, indent=2), encoding='utf-8')
            (OUT / 'logcat.txt').write_text(adb('logcat', '-d', check=False), encoding='utf-8')
        return {'focus': FOCUS, 'captured': len(record), 'unreachable': unreachable,
                'failures': FAILURES}

    # The five tabs, each captured, then the screens the owner listed as the ones people open.
    tabs = [('01-home', 'الرئيسية'), ('02-vault', 'ورقك'), ('03-transit', 'مواصلات'),
            ('04-worship', 'صلاتك'), ('05-profile', 'حسابي')]
    for name, label in tabs:
        if time.time() - started > BUDGET_S:
            break
        point = find(dump(), label)
        if point is None:
            unreachable.append({'screen': name, 'why': 'tab label not found'})
            continue
        tap(point)
        time.sleep(2.6)
        dismiss_overlays()
        capture(name, record)
        # The bottom of every tab: a card cut off at the fold is a defect that a top-of-screen picture cannot show.
        adb('shell', 'input', 'swipe', '360', '1900', '360', '600', '220', check=False)
        time.sleep(0.8)
        capture(name + '-bottom', record)
        adb('shell', 'input', 'swipe', '360', '600', '360', '1900', '220', check=False)
        time.sleep(0.6)

    # Inside مواصلات: the four sub-tabs the app's own bar offers.
    point = find(dump(), 'مواصلات')
    if point is not None:
        tap(point)
        time.sleep(2.2)
        for name, label in [('06-metro', 'المترو'), ('07-trains', 'القطارات'),
                            ('08-superjet', 'سوبر جيت'), ('09-buses', 'النقل العام')]:
            if time.time() - started > BUDGET_S:
                break
            if not ensure_app():
                unreachable.append({'screen': name, 'why': 'the app left the screen'})
                continue
            anchor = find(dump(), 'مواصلات')
            if anchor is not None:
                tap(anchor)
                time.sleep(1.8)
            root = dump()
            point = find(root, label)
            if point is None:
                unreachable.append({'screen': name, 'why': 'label not found in مواصلات'})
                continue
            tap(point)
            time.sleep(2.4)
            dismiss_overlays()
            capture(name, record)
            # A picker or a sheet behind a row: open the first one and keep it.
            root = dump()
            for opener in ('اختر محطة', 'اختار المحطة', 'اختر الخط'):
                point = find(root, opener)
                if point is not None:
                    tap(point)
                    time.sleep(1.8)
                    capture(name + '-picker', record)
                    back()
                    break

    # «حسابي» → «رفيق برو»: the manual plans and the amounts a receipt is checked against. This is the screen the
    # owner reads a price on, so the sweep keeps it whether or not anything else in the run works.
    point = find(dump(), 'حسابي')
    if point is not None:
        tap(point)
        time.sleep(2.2)
        dismiss_overlays()
        root = dump()
        opener = (find(root, 'الباقات', exact=False) or find(root, 'رفيق برو', exact=False)
                  or find(root, 'اشترك', exact=False))
        if opener is not None:
            tap(opener)
            time.sleep(3.0)
            dismiss_overlays()
            capture('10-pro-plans', record)
            root = dump()
            for label in ('InstaPay', 'إنستاباي', 'حوّل'):
                step = find(root, label, exact=False)
                if step is not None:
                    tap(step)
                    time.sleep(2.0)
                    capture('10b-pro-manual', record)
                    break
        else:
            unreachable.append({'screen': '10-pro-plans', 'why': 'no Pro entry on «حسابي»'})

    # Every tile the home screen actually offers, read from the screen instead of guessed from a list. A tile the
    # build does not show (the Play build has no «بيتك») simply is not in the dump, so the sweep cannot claim it.
    if not ensure_app():
        unreachable.append({'screen': 'home-tiles', 'why': 'the app left the screen'})
    point = find(dump(), 'الرئيسية')
    if point is not None:
        tap(point)
        time.sleep(2.0)
    dismiss_overlays()
    root = dump()
    tiles = []
    if root is not None:
        for node in root.iter():
            if node.get('clickable') == 'true':
                label = (node.get('text') or '').strip()
                if label and 2 <= len(label) <= 40 and label not in tiles and label not in (
                        'الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'رجوع', 'رتّب الأقسام'):
                    tiles.append(label)
    for label in tiles[:14]:
        if time.time() - started > BUDGET_S:
            unreachable.append({'screen': 'tile:' + label, 'why': 'time budget'})
            continue
        if not ensure_app():
            unreachable.append({'screen': 'tile:' + label, 'why': 'the app left the screen'})
            continue
        point = find(dump(), 'الرئيسية')
        if point is not None:
            tap(point)
            time.sleep(1.6)
        root = dump()
        target = find(root, label)
        if target is None:
            unreachable.append({'screen': 'tile:' + label, 'why': 'tile not on the home screen'})
            continue
        tap(target)
        time.sleep(2.6)
        dismiss_overlays()
        capture('tile-' + re.sub(r'\s+', '-', label), record)
        back()
        time.sleep(0.9)

    if not alive():
        FAILURES.append({'screen': 'end-of-sweep', 'why': 'process dead at end of sweep'})
    (OUT / 'sweep.json').write_text(json.dumps(
        {'screens': record, 'unreachable': unreachable, 'failures': FAILURES,
         'alive': alive()}, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'logcat.txt').write_text(adb('logcat', '-d', check=False), encoding='utf-8')
    return {'captured': len(record), 'unreachable': unreachable, 'failures': FAILURES}


if __name__ == '__main__':
    try:
        result = main()
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except Exception as e:
        print(json.dumps({'error': str(e), 'failures': FAILURES}, ensure_ascii=False))
        sys.exit(1)
    # Any picture that was not Rafeeq, or a process death, fails the run.
    # Unreachable screens stay recorded-not-passed in sweep.json; they do
    # not by themselves turn the job red.
    sys.exit(1 if FAILURES else 0)
