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
# Captures that are not Rafeeq (launcher, another app, a dead process) and process deaths noticed
# between captures. Any entry here fails the run: on 2026-12-14 the trains screen crashed to the
# launcher, the sweep photographed the launcher as a trains screen, relaunched, and still reported
# success. A picture of anything that is not Rafeeq is a failure, never a captured screen.
FAILURES = []


def adb(*args, check=True, timeout=90):
    r = subprocess.run(['adb', '-s', SERIAL, *args], capture_output=True, timeout=timeout)
    if check and r.returncode != 0:
        raise RuntimeError('adb %s failed: %s' % (' '.join(args), r.stderr.decode('utf-8', 'replace')[:300]))
    return r.stdout.decode('utf-8', 'replace')



def screen_size():
    """The device's own resolution. The swipe calls used fixed pixel numbers that sat off the
    bottom of a 728x1578 screen, so every "bottom" picture was the top picture again."""
    out = adb('shell', 'wm', 'size', check=False)
    for token in out.replace('Override size:', ' ').replace('Physical size:', ' ').split():
        if 'x' in token:
            try:
                w, h = token.strip().split('x')[:2]
                return int(w), int(h)
            except ValueError:
                continue
    return 1080, 2340


def swipe(points, ms=220):
    w, h = screen_size()
    x1, y1, x2, y2 = points
    adb('shell', 'input', 'swipe',
        str(int(w * x1)), str(int(h * y1)), str(int(w * x2)), str(int(h * y2)), str(ms), check=False)


def clickable_labels(root):
    """Labels of the clickable things on screen. A Compose card usually carries clickable=true on
    the container and the words on a child, so a node with no text falls back to its first
    descendant's text. Without this the home grid looked empty and no tile was ever opened."""
    out = []
    if root is None:
        return out
    for node in root.iter():
        if node.get('clickable') != 'true':
            continue
        label = (node.get('text') or '').strip()
        if not label:
            for d in node.iter():
                t = (d.get('text') or '').strip()
                if t:
                    label = t
                    break
        if label:
            out.append(label)
    return out

def alive():
    return adb('shell', 'pidof', PKG, check=False).strip() != ''


def parse_foreground(dumpsys_text):
    m = re.search(r'mCurrentFocus=Window\{[^}]*?\s([A-Za-z0-9_.]+)/', dumpsys_text or '')
    if m:
        return m.group(1)
    m = re.search(r'(?:topResumedActivity|mResumedActivity)[^\n]*?\s([A-Za-z0-9_.]+)/', dumpsys_text or '')
    return m.group(1) if m else None


def foreground_package():
    fg = parse_foreground(adb('shell', 'dumpsys', 'window', 'windows', check=False))
    if fg:
        return fg
    return parse_foreground(adb('shell', 'dumpsys', 'activity', 'activities', check=False))


def screen_is_rafeeq(root):
    if not alive():
        return False, 'process dead (pidof %s empty)' % PKG
    packages = {node.get('package') for node in root.iter() if node.get('package')} if root is not None else set()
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
    """One picture plus the words on it. A picture that is not Rafeeq (launcher after a crash,
    another app) is recorded as a failure and fails the whole run."""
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
        # Relaunching after a crash must not erase the crash.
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
        swipe((0.5, 0.70, 0.5, 0.45))
        time.sleep(0.9)
    return False


def set_device_clock(date_key):
    """A line that only exists on one weekday cannot be photographed on any other day, so the clock is the input.

    adbd has to be root for `date` to be accepted; the emulator images the sweep runs on allow it. Auto-time is
    turned off first or the network puts the real date straight back.
    """
    stamp = time.strftime('%m%d%H%M%Y.00', time.strptime(date_key + ' 12:00:00', '%Y-%m-%d %H:%M:%S'))
    adb('root', check=False)
    time.sleep(3)
    adb('wait-for-device', check=False)
    adb('shell', 'settings', 'put', 'global', 'auto_time', '0', check=False)
    adb('shell', 'date', stamp, check=False)
    return adb('shell', 'date', '+%Y-%m-%d', check=False).strip()


def run_focus(focus, record, unreachable):
    """One short, independent check. Each returns a verdict line the report can quote."""
    if focus == 'plans':
        if not goto_tab('حسابي'):
            unreachable.append({'screen': 'plans', 'why': '«حسابي» tab not found'})
            return
        if not open_row('باقات'):
            unreachable.append({'screen': 'plans', 'why': 'no «باقات» row on «حسابي»'})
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
        swipe((0.5, 0.70, 0.5, 0.30))
        time.sleep(0.8)
        capture('focus-privacy-bottom', record)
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
        record.append({'screen': 'focus-community-verdict', 'texts': ['community screen captured: ' + ('yes' if text else 'no')]})
    elif focus == 'tiles':
        if not goto_tab('الرئيسية'):
            unreachable.append({'screen': 'tiles', 'why': 'home tab not found'})
            return
        root = dump()
        tiles = []
        for label in clickable_labels(root):
            if label and 2 <= len(label) <= 40 and label not in tiles and label not in (
                    'الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'رجوع', 'رتّب الأقسام',
                    'الأقسام الرئيسية', 'اضغط مطولًا للترتيب'):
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
    elif focus == 'transit':
        # Proof that the transit tab actually scrolls to its end. A swipe that
        # lands on a list inside the list, or a screen with no scroll container,
        # both leave the picture identical - so the verdict compares the text on
        # screen before and after three long, slow drags instead of trusting one.
        if not goto_tab('مواصلات'):
            unreachable.append({'screen': 'transit', 'why': '«مواصلات» tab not found'})
            return
        capture('focus-transit-top', record)
        before = list(record[-1]['texts'])
        for _ in range(3):
            swipe((0.5, 0.62, 0.5, 0.18), ms=900)
            time.sleep(1.2)
        capture('focus-transit-scrolled', record)
        after = list(record[-1]['texts'])
        record.append({'screen': 'focus-transit-verdict', 'texts': [
            'scrolled: ' + ('yes' if after != before else 'no'),
            'items before: ' + str(len(before)) + ', after: ' + str(len(after)),
            'top of screen after: ' + ' | '.join(after[:5]),
            'bottom of screen after: ' + ' | '.join(after[-5:]),
        ]})
    elif focus == 'launcher':
        # The launcher icon is drawn by the system, not by any app screen, so the
        # only honest picture of it is the home screen and the app drawer.
        adb('shell', 'input', 'keyevent', '3', check=False)
        time.sleep(3.0)
        capture('focus-launcher-home', record)
        swipe((0.5, 0.92, 0.5, 0.45), ms=500)
        time.sleep(2.0)
        capture('focus-launcher-drawer', record)
        record.append({'screen': 'focus-launcher-verdict', 'texts': [
            'home captured: yes',
            'drawer texts: ' + str(len(record[-1]['texts'])),
        ]})
    elif focus == 'video':
        # Animations (the tab fade, the card press settle) exist only in motion, so the evidence is a
        # recording rather than a still. screenrecord runs on the device; the file is pulled into the
        # artifact afterwards.
        remote = '/sdcard/rafeeq-anim.mp4'
        local = OUT / 'rafeeq-animations.mp4'
        # First-run intro sheets cover a tab the first time it opens, and in the first take they
        # filled the whole recording. Walk the tabs once, dismiss whatever each one shows, and
        # only then start the recorder - the recording has to be of the app, not of its intros.
        for label in ['ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'الرئيسية']:
            point = find(dump(), label)
            if point is not None:
                tap(point)
                time.sleep(1.8)
                dismiss_overlays()
        time.sleep(0.5)
        adb('shell', 'rm', '-f', remote, check=False)
        subprocess.Popen(['adb', '-s', SERIAL, 'shell', 'screenrecord', '--size', '720x1560',
                          '--bit-rate', '4000000', '--time-limit', '26', remote],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(2.0)
        for label in ['ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'الرئيسية']:
            point = find(dump(), label)
            if point is not None:
                tap(point)
                time.sleep(1.7)
                dismiss_overlays()
        # one card press, so the press settle is in the recording too
        root = dump()
        for label in clickable_labels(root):
            if label and 2 <= len(label) <= 30 and label not in (
                    'الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'رجوع'):
                p = find(root, label)
                if p is not None:
                    tap(p)
                    time.sleep(2.2)
                    back()
                    break
        time.sleep(22)
        adb('pull', remote, str(local), check=False)
        record.append({'screen': 'focus-video-verdict', 'texts': [
            'video written: ' + ('yes' if local.exists() else 'no'),
            'size: ' + str(local.stat().st_size if local.exists() else 0),
        ]})
    elif focus == 'friday':
        # The Friday line («جمعة مباركة · لا تنسَ سورة الكهف») exists only on a Friday, so this pass moves the
        # device clock to the next one and photographs the home card there. The app is restarted afterwards so
        # nothing it computed on the old date survives into the picture.
        ahead = (4 - time.gmtime().tm_wday) % 7 or 7
        target = time.strftime('%Y-%m-%d', time.gmtime(time.time() + ahead * 86400))
        said = set_device_clock(target)
        record.append({'screen': 'focus-friday-clock', 'texts': ['device date: ' + said, 'asked for: ' + target]})
        if said != target:
            unreachable.append({'screen': 'friday', 'why': 'the device clock did not take: ' + said})
            return
        adb('shell', 'am', 'force-stop', PKG, check=False)
        time.sleep(1.0)
        adb('shell', 'am', 'start', '-n', PKG + '/.MainActivity', check=False)
        time.sleep(6.0)
        dismiss_overlays()
        if not goto_tab('الرئيسية'):
            unreachable.append({'screen': 'friday', 'why': 'home tab not found'})
            return
        capture('focus-friday', record)
        text = ' '.join(record[-1]['texts'])
        record.append({'screen': 'focus-friday-verdict', 'texts': [
            'friday line present: ' + ('yes' if 'جمعة مباركة' in text else 'no'),
            'kahf clause present: ' + ('yes' if 'الكهف' in text else 'no'),
            'device date: ' + said,
        ]})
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
        return {'focus': FOCUS, 'captured': len(record), 'unreachable': unreachable, 'failures': FAILURES}

    # The five tabs, each captured, then the screens the owner listed as the ones people open.
    tabs = [('01-home', 'الرئيسية'), ('02-vault', 'ورقك'), ('03-transit', 'مواصلات'),
            ('04-worship', 'صلاتك'), ('05-profile', 'حسابي')]
    for name, label in tabs:
        if time.time() - started > BUDGET_S:
            break
        # A sheet, a first-run card or a slow start can hide the tab bar for a moment. Back out and
        # look again before calling a whole tab unreachable.
        point = None
        for attempt in range(3):
            point = find(dump(), label)
            if point is not None:
                break
            dismiss_overlays()
            if attempt == 0:
                adb('shell', 'input', 'keyevent', '4', check=False)
            time.sleep(1.8)
        if point is None:
            unreachable.append({'screen': name, 'why': 'tab label not found after 3 tries'})
            continue
        tap(point)
        time.sleep(2.6)
        dismiss_overlays()
        capture(name, record)
        # The bottom of every tab: a card cut off at the fold is a defect that a top-of-screen picture cannot show.
        # One short 220ms swipe left «مواصلات» exactly where it was (sweep 26: 03-transit and
        # 03-transit-bottom identical, and a card cut at the fold), so the drag is long and slow
        # and happens twice - a gesture a nested list can swallow still moves the page.
        swipe((0.5, 0.62, 0.5, 0.18), ms=900)
        time.sleep(1.0)
        swipe((0.5, 0.62, 0.5, 0.18), ms=900)
        time.sleep(1.0)
        capture(name + '-bottom', record)
        swipe((0.5, 0.18, 0.5, 0.62), ms=900)
        time.sleep(0.8)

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
        opener = (find(root, 'الباقات', exact=False) or find(root, 'باقات', exact=False)
                  or find(root, 'رفيق برو', exact=False) or find(root, 'اشترك', exact=False))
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

    # Every tile the home screen actually offers, read from the screen instead of guessed from a list.
    if not ensure_app():
        unreachable.append({'screen': 'home-tiles', 'why': 'the app left the screen'})
    point = find(dump(), 'الرئيسية')
    if point is not None:
        tap(point)
        time.sleep(2.0)
    dismiss_overlays()
    root = dump()
    tiles = []
    for label in clickable_labels(root):
        if label and 2 <= len(label) <= 40 and label not in tiles and label not in (
                'الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'حسابي', 'رجوع', 'رتّب الأقسام',
                'الأقسام الرئيسية', 'اضغط مطولًا للترتيب'):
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
        before = set(texts(dump()))
        tap(target)
        time.sleep(2.6)
        dismiss_overlays()
        after = set(texts(dump()))
        # A heading is clickable too. If the screen did not change, this is not a tile: record it
        # as unreachable instead of saving a picture of the home screen and calling it a tile.
        if before and after and len(after - before) <= 1:
            unreachable.append({'screen': 'tile:' + label, 'why': 'tapping it did not change the screen'})
            back()
            time.sleep(0.7)
            continue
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
    # Any picture that was not Rafeeq, or a process death, fails the run. Unreachable screens stay
    # recorded-not-passed in sweep.json; they do not by themselves turn the job red.
    sys.exit(1 if FAILURES else 0)
