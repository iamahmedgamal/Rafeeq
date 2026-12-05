import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// The flavour builds are not in this file. They are step two of the gate, scripts/gate-flavour-builds.mjs,
// because the full-flavour build needs the box's memory to itself: run in the same process as these tests it
// was killed by the kernel and the gate failed on a memory collision rather than on a defect. The numbers
// behind that split are in docs/BUILD-MEMORY.md and in the header of the build script.
// What stays here needs no build child and finishes in seconds.

test('play-strip-health.sh removes the medication widget and restores it exactly', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-strip-'))
  const main = path.join(root, 'android/app/src/main')
  const w = (rel, body) => { const f = path.join(main, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body) }
  const med = ['java/eg/rafeeq/app/MedWidgetProvider.java', 'res/xml/widget_med_info.xml', 'res/layout/wg_med_card.xml', 'res/layout/wg_med_compact.xml', 'res/drawable/wg_bg_med.xml']
  for (const f of med) w(f, 'x ' + f)
  w('java/eg/rafeeq/app/WidgetBridgePlugin.java', 'new Class<?>[]{PrayerWidgetProvider.class, DhikrWidgetProvider.class, MedWidgetProvider.class, QuickWidgetProvider.class}')
  w('AndroidManifest.xml', '<application><receiver android:name="eg.rafeeq.app.PrayerWidgetProvider"></receiver><receiver android:name="eg.rafeeq.app.MedWidgetProvider" android:exported="true"><intent-filter><action android:name="a"/></intent-filter><meta-data android:name="m" android:resource="@xml/widget_med_info"/></receiver><receiver android:name="eg.rafeeq.app.QuickWidgetProvider"></receiver></application>')
  const snap = () => { const o = {}; const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : (o[path.relative(root, p)] = fs.readFileSync(p, 'utf8')) }); walk(root); return o }
  const before = snap()
  const script = path.resolve('scripts/play-strip-health.sh')
  try {
    execFileSync('bash', [script, 'apply'], { cwd: root, stdio: 'pipe' })
    for (const f of med) assert.ok(!fs.existsSync(path.join(main, f)), f + ' still present')
    const manifest = fs.readFileSync(path.join(main, 'AndroidManifest.xml'), 'utf8')
    assert.ok(!manifest.includes('MedWidgetProvider') && !manifest.includes('widget_med_info'))
    assert.ok(manifest.includes('PrayerWidgetProvider') && manifest.includes('QuickWidgetProvider'))
    assert.ok(!fs.readFileSync(path.join(main, 'java/eg/rafeeq/app/WidgetBridgePlugin.java'), 'utf8').includes('MedWidgetProvider'))
    execFileSync('bash', [script, 'restore'], { cwd: root, stdio: 'pipe' })
    assert.deepEqual(snap(), before)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('both Play build entry points strip health after the SDK bump and restore it afterwards', () => {
  const wf = fs.readFileSync('.github/workflows/android-apk.yml', 'utf8')
  assert.ok(wf.indexOf('play-sdk-bump.sh apply') < wf.indexOf('play-strip-health.sh apply'))
  assert.ok(wf.indexOf('play-strip-health.sh apply') < wf.indexOf('bundleRelease'))
  assert.ok(wf.indexOf('bundleRelease') < wf.indexOf('play-strip-health.sh restore'))
  const sh = fs.readFileSync('scripts/build-play-aab.sh', 'utf8')
  assert.ok(sh.indexOf('play-sdk-bump.sh apply') < sh.indexOf('play-strip-health.sh apply'))
  assert.ok(sh.indexOf('play-strip-health.sh apply') < sh.indexOf('bundleRelease'))
})

test('Play privacy page carries no health wording and matches the in-app Play policy text', async () => {
  const html = fs.readFileSync('public/privacy-play.html', 'utf8')
  for (const w of ['الأسرة', 'الأدوية', 'أدوية', 'تطعيم', 'طبية', 'صحية']) assert.ok(!html.includes(w), w)
  const { privacySectionsPlay, privacyIdentity } = await import('../src/privacyCopy.js')
  const text = html.replace(/<[^>]+>/g, '')
  assert.ok(html.includes(privacyIdentity))
  for (const s of privacySectionsPlay) { assert.ok(html.includes(s.title)); for (const p of s.paragraphs) assert.ok(text.includes(p), p.slice(0, 40)) }
  const vc = fs.readFileSync('vercel.json', 'utf8')
  assert.equal(JSON.parse(vc).redirects[0].destination, 'https://rafeeq-eg.pages.dev/:path*')
})
