#!/usr/bin/env python3
"""Prove the in-app update end to end on a real emulator: an older build finds the published one,
downloads it, the fingerprint is checked, the system installer runs, and the app's data survives.

Why this exists: `UpdateCard` decides from a manifest, and a unit test can only prove the decision. The
half that can go wrong silently is the install itself - a refused intent, a signature mismatch, a
versionCode that does not move, a package manager that treats the update as a fresh install. Only a
device shows that, so this runs on the emulator next to the APK that was built to be one version behind.

The verdict is in result.json. Nothing here fails the pipeline: a refused install is the finding.
"""
import json, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path

PKG = 'eg.rafeeq.app'
OUT = Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'native-update-test'
OUT.mkdir(parents=True, exist_ok=True)
SERIAL = os.environ.get('ANDROID_SERIAL', 'emulator-5554')
TARGET_BUILD = int(os.environ.get('TARGET_BUILD', '0') or 0)


def adb(*args, check=True, timeout=120):
    r = subprocess.run(['adb', '-s', SERIAL, *args], capture_output=True, timeout=timeout)
    if check and r.returncode != 0:
        raise RuntimeError('adb %s failed: %s' % (' '.join(args), r.stderr.decode('utf-8', 'replace')[:400]))
    return r.stdout.decode('utf-8', 'replace')


def dump():
    remote = '/sdcard/update.xml'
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
        if label in (node.get('text') or '') + (node.get('content-desc') or ''):
            point = centre(node)
            if point:
                return point
    return None


def tap(point):
    adb('shell', 'input', 'tap', str(point[0]), str(point[1]))


def shot(name):
    with open(OUT / name, 'wb') as fh:
        fh.write(subprocess.run(['adb', '-s', SERIAL, 'exec-out', 'screencap', '-p'],
                                capture_output=True, timeout=60).stdout)


def screen_text():
    root = dump()
    if root is None:
        return ''
    return '\n'.join((n.get('text') or '') + '|' + (n.get('content-desc') or '') for n in root.iter())


def installed():
    """versionCode and firstInstallTime straight from the package manager."""
    out = adb('shell', 'dumpsys', 'package', PKG, check=False)
    code = None
    m = re.search(r'versionCode=(\d+)', out)
    if m:
        code = int(m.group(1))
    first = None
    m = re.search(r'firstInstallTime=(.+)', out)
    if m:
        first = m.group(1).strip()
    return {'versionCode': code, 'firstInstallTime': first}


def prefs():
    """What the app has written. Root is available on this image; without it the list is empty, not a claim."""
    adb('root', check=False)
    time.sleep(1.0)
    listing = adb('shell', 'ls', '/data/data/%s/shared_prefs' % PKG, check=False).strip()
    return [line for line in listing.splitlines() if line.endswith('.xml')]


def main():
    result = {'package': PKG, 'targetBuild': TARGET_BUILD, 'steps': [], 'installedBefore': None,
              'installedAfter': None, 'prefsBefore': [], 'prefsAfter': [], 'updated': False, 'note': ''}
    adb('logcat', '-c', check=False)
    result['installedBefore'] = installed()
    result['prefsBefore'] = prefs()
    shot('00-before.png')

    adb('shell', 'am', 'force-stop', PKG, check=False)
    adb('shell', 'am', 'start', '-n', PKG + '/.MainActivity', '--ez', 'rfq_smoke', 'true', check=False)
    deadline = time.time() + 60
    while time.time() < deadline and adb('shell', 'pidof', PKG, check=False).strip() == '':
        time.sleep(2)
    time.sleep(6)

    # First run: the permissions screen, then a section guide. Both cover what we are looking for.
    for label in ('تخطى دلوقتي', 'فهمت', 'تمام', 'إغلاق'):
        point = find(dump() or ET.fromstring('<hierarchy/>'), label)
        if point is not None:
            tap(point)
            time.sleep(1.5)

    # The home banner is the primary entry: if it is up, this is the path a person actually takes.
    home_banner = False
    for _ in range(6):
        if 'فيه تحديث جديد' in screen_text():
            home_banner = True
            break
        time.sleep(2.0)
    if home_banner:
        shot('02-update-banner.png')
        result['steps'].append({'step': '02-update-banner', 'state': 'found'})
        root = dump()
        point = find(root, 'حدّث') if root is not None else None
        if point is None:
            result['steps'].append({'step': '03-download-button', 'state': 'label-not-found'})
            (OUT / '03-home-screen.txt').write_text(screen_text(), encoding='utf-8')
            return result
        tap(point)
        result['steps'].append({'step': '03-download-button', 'label': 'حدّث', 'state': 'tapped'})
        time.sleep(3.0)
        shot('03-downloading.png')
        return _finish_install(result)

    # «حسابي» is the second entry, and the card there has its own button.
    root = dump()
    point = find(root, 'حسابي') if root is not None else None
    if point is None:
        result['steps'].append({'step': '01-profile', 'state': 'label-not-found'})
        shot('01-profile-label-not-found.png')
        (OUT / '01-profile-screen.txt').write_text(screen_text(), encoding='utf-8')
        return result
    tap(point)
    time.sleep(3.0)
    for label in ('فهمت', 'تمام', 'إغلاق'):
        p = find(dump() or ET.fromstring('<hierarchy/>'), label)
        if p is not None:
            tap(p)
            time.sleep(1.5)

    # The card checks the manifest when the screen opens; give the request room, then scroll to it.
    found = False
    for _ in range(12):
        if 'تحديث جاهز' in screen_text():
            found = True
            break
        adb('shell', 'input', 'swipe', '360', '1600', '360', '900', '250', check=False)
        time.sleep(2.0)
    shot('02-update-card.png')
    result['steps'].append({'step': '02-update-card', 'state': 'found' if found else 'card-not-shown'})
    if not found:
        (OUT / '02-profile-screen.txt').write_text(screen_text(), encoding='utf-8')
        return result

    root = dump()
    point = find(root, 'نزّل وثبّت') if root is not None else None
    if point is None:
        for _ in range(4):
            adb('shell', 'input', 'swipe', '360', '1600', '360', '1000', '220', check=False)
            time.sleep(1.0)
            root = dump()
            point = find(root, 'نزّل وثبّت') if root is not None else None
            if point is not None:
                break
    if point is None:
        result['steps'].append({'step': '03-download-button', 'state': 'label-not-found'})
        (OUT / '03-profile-screen.txt').write_text(screen_text(), encoding='utf-8')
        return result
    tap(point)
    result['steps'].append({'step': '03-download-button', 'state': 'tapped'})
    time.sleep(3.0)
    shot('03-downloading.png')
    return _finish_install(result)


def _finish_install(result):
    """From a pressed download button to a package manager answer, shared by both entries."""

    # 18.8 MB on a cold emulator, then the fingerprint check, then the installer activity.
    installer_seen = False
    for _ in range(60):
        text = screen_text()
        # The installer is a system dialog: a confirm word next to a cancel word. Matching a bare «تثبيت» also
        # matched the app's own notice («كمّل التثبيت من شاشة أندرويد»), which is not an installer.
        confirm = ('تثبيت' in text or 'تحديث' in text or 'Install' in text or 'Update' in text)
        cancel = ('إلغاء' in text or 'Cancel' in text)
        if 'unknown apps' in text or (confirm and cancel):
            installer_seen = True
            break
        if 'مش مطابقة' in text:
            result['steps'].append({'step': '04-fingerprint', 'state': 'mismatch-refused'})
            shot('04-fingerprint-mismatch.png')
            return result
        time.sleep(3.0)
    shot('04-installer.png')
    result['steps'].append({'step': '04-installer', 'state': 'shown' if installer_seen else 'never-appeared'})
    if not installer_seen:
        (OUT / '04-screen.txt').write_text(screen_text(), encoding='utf-8')
        return result

    # The first install from this app lands on the unknown-sources screen, in the device's own language: the
    # emulator answers in English ("isn't allowed to install unknown apps from this source") with a Settings button.
    for _ in range(3):
        text = screen_text()
        if 'unknown apps' in text:
            shot('04a-unknown-sources.png')
            # The app's own permission check lands on the per-app «Install unknown apps» page, so there is no
            # «Settings» button to press - the switch is already on screen. Tap it, then read it back: a tap that
            # misses looks exactly like a switch that refused, and the next step depends on which it was.
            root = dump()
            point = find(root, 'Settings') if root is not None else None
            if point is not None:
                tap(point)
                time.sleep(3.0)
            enabled = False
            for attempt in range(3):
                root = dump()
                switch = None
                for node in (root.iter() if root is not None else []):
                    if node.get('checkable') == 'true' or node.get('class', '').endswith('Switch'):
                        switch = node
                        break
                if switch is None:
                    break
                if switch.get('checked') == 'true':
                    enabled = True
                    break
                p = centre(switch)
                if p is not None:
                    tap(p)
                    time.sleep(1.5)
            shot('04b-allowed.png')
            result['steps'].append({'step': '05-allow-unknown-sources', 'state': 'allowed' if enabled else 'switch-not-set'})
            if enabled:
                adb('shell', 'input', 'keyevent', '4', check=False)
                time.sleep(2.5)
            # Back in the app, the button has to be pressed again: the download is already on disk.
            root = dump()
            point = find(root, 'حدّث') if root is not None else None
            if point is not None:
                tap(point)
                time.sleep(6.0)
            continue
        if 'السماح من هذا المصدر' in text or 'Allow from this source' in text:
            root = dump()
            for node in (root.iter() if root is not None else []):
                if node.get('class', '').endswith('Switch') or (node.get('checkable') == 'true'):
                    point = centre(node)
                    if point is not None:
                        tap(point)
                        time.sleep(1.0)
                        break
            shot('05-allow-source.png')
            adb('shell', 'input', 'keyevent', '4', check=False)  # back to the installer
            time.sleep(2.5)

    root = dump()
    for label in ('تثبيت', 'تحديث', 'Install', 'Update'):
        point = find(root, label) if root is not None else None
        if point is not None:
            tap(point)
            result['steps'].append({'step': '06-confirm', 'label': label, 'state': 'tapped'})
            break
    time.sleep(10.0)
    shot('06-installing.png')

    # Play Protect may ask about an unknown app. «تثبيت على أي حال» is the only way past it.
    for label in ('تثبيت على أي حال', 'Install anyway', 'فتح', 'Open', 'تم', 'Done'):
        root = dump()
        point = find(root, label) if root is not None else None
        if point is not None:
            tap(point)
            result['steps'].append({'step': '07-after-install', 'label': label, 'state': 'tapped'})
            time.sleep(3.0)
            break
    shot('07-done.png')

    for _ in range(20):
        after = installed()
        if TARGET_BUILD and after['versionCode'] == TARGET_BUILD:
            break
        time.sleep(3.0)
    result['installedAfter'] = installed()
    result['prefsAfter'] = prefs()
    before, after = result['installedBefore'] or {}, result['installedAfter'] or {}
    result['updated'] = bool(TARGET_BUILD) and after.get('versionCode') == TARGET_BUILD
    result['note'] = (
        'updated in place' if result['updated'] and before.get('firstInstallTime') == after.get('firstInstallTime')
        else 'updated, but firstInstallTime moved (a fresh install, not an update)' if result['updated']
        else 'versionCode did not reach the target'
    )
    (OUT / 'logcat.txt').write_text(adb('logcat', '-d', check=False), encoding='utf-8')
    return result


if __name__ == '__main__':
    try:
        outcome = main()
    except Exception as e:  # a broken step is a finding, not a crashed pipeline
        outcome = {'package': PKG, 'error': str(e), 'updated': False}
        shot('error.png')
    (OUT / 'result.json').write_text(json.dumps(outcome, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(outcome, ensure_ascii=False, indent=2))
    sys.exit(0)
