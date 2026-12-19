import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

// Play flavour: no APK installer plugin, no REQUEST_INSTALL_PACKAGES, no USE_EXACT_ALARM (SCHEDULE_EXACT_ALARM stays).
// The voice-dictation mic pair stays in the store build (19 Dec 2026), added by scripts/play-mic-permissions.sh.
const MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <application>
        <provider android:name="androidx.core.content.FileProvider" android:authorities="\${applicationId}.fileprovider" android:exported="false" android:grantUriPermissions="true"><meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" /></provider>
        <service android:name="eg.rafeeq.app.RafeeqAudioService" android:exported="false" />
    </application>
</manifest>
`
const ACTIVITY = `public class MainActivity extends BridgeActivity {
  public void onCreate(Bundle b) {
    registerPlugin(ApkInstallerPlugin.class);
    registerPlugin(MediaNotifPlugin.class);
    super.onCreate(b);
  }
}
`
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-and-'))
  const main = path.join(root, 'app/src/main')
  fs.mkdirSync(path.join(main, 'java/eg/rafeeq/app'), { recursive: true })
  fs.writeFileSync(path.join(main, 'AndroidManifest.xml'), MANIFEST)
  fs.writeFileSync(path.join(main, 'java/eg/rafeeq/app/MainActivity.java'), ACTIVITY)
  fs.writeFileSync(path.join(main, 'java/eg/rafeeq/app/ApkInstallerPlugin.java'), 'class ApkInstallerPlugin {}\n')
  return { root, main }
}
const run = (root, mode) => execFileSync('bash', ['scripts/play-strip-installer.sh', mode], { env: { ...process.env, AND_ROOT: root }, stdio: 'pipe' })

test('apply removes installer, FileProvider and restricted permissions; restore brings them back', () => {
  const { root, main } = fixture()
  run(root, 'apply')
  const m = fs.readFileSync(path.join(main, 'AndroidManifest.xml'), 'utf8')
  assert.ok(!m.includes('REQUEST_INSTALL_PACKAGES') && !m.includes('USE_EXACT_ALARM') && !m.includes('FileProvider'))
  assert.ok(m.includes('android.permission.SCHEDULE_EXACT_ALARM') && m.includes('android.permission.INTERNET') && m.includes('RafeeqAudioService'))
  // The mic pair is not a restricted permission: the strip leaves it, and the verifier requires it.
  assert.ok(m.includes('android.permission.RECORD_AUDIO') && m.includes('android.permission.MODIFY_AUDIO_SETTINGS'))
  assert.ok(!fs.existsSync(path.join(main, 'java/eg/rafeeq/app/ApkInstallerPlugin.java')))
  const a = fs.readFileSync(path.join(main, 'java/eg/rafeeq/app/MainActivity.java'), 'utf8')
  assert.ok(!a.includes('ApkInstaller') && a.includes('MediaNotifPlugin'))
  assert.equal(spawnSync('bash', ['scripts/verify-play-manifest.sh', path.join(main, 'AndroidManifest.xml')]).status, 0)
  run(root, 'restore')
  assert.equal(fs.readFileSync(path.join(main, 'AndroidManifest.xml'), 'utf8'), MANIFEST)
  assert.equal(fs.readFileSync(path.join(main, 'java/eg/rafeeq/app/MainActivity.java'), 'utf8'), ACTIVITY)
  assert.ok(fs.existsSync(path.join(main, 'java/eg/rafeeq/app/ApkInstallerPlugin.java')))
})

test('manifest verifier rejects the direct-APK manifest', () => {
  const { main } = fixture()
  const r = spawnSync('bash', ['scripts/verify-play-manifest.sh', path.join(main, 'AndroidManifest.xml')], { encoding: 'utf8' })
  assert.notEqual(r.status, 0)
  assert.match(r.stderr, /REQUEST_INSTALL_PACKAGES/)
  assert.match(r.stderr, /USE_EXACT_ALARM/)
})

test('build paths strip the installer for Play only and keep the direct APK step', () => {
  const wf = fs.readFileSync('.github/workflows/android-apk.yml', 'utf8')
  const playStep = wf.slice(wf.indexOf('Build Play Store AAB'), wf.indexOf('Enable self-update permission'))
  assert.ok(playStep.includes('play-strip-installer.sh apply') && playStep.includes('play-strip-installer.sh restore') && playStep.includes('verify-play-manifest.sh'))
  assert.ok(playStep.includes('play-mic-permissions.sh'), 'the store manifest gets the mic pair before it is verified')
  assert.ok(wf.slice(wf.indexOf('Enable self-update permission')).includes('direct-apk-permissions.sh'))
  const sh = fs.readFileSync('scripts/build-play-aab.sh', 'utf8')
  assert.ok(sh.includes('play-strip-installer.sh apply') && sh.includes('verify-play-manifest.sh'))
  assert.ok(sh.includes('play-mic-permissions.sh'))
})

test('missing exact-alarm permission degrades to an in-app prompt, not a silent failure', () => {
  const health = fs.readFileSync('src/components/NotificationHealth.jsx', 'utf8')
  // 9 Dec: the card reads the shared verdict now, which carries exactAlarms, instead of the raw device info.
  assert.ok(health.includes('verdict.exactAlarms') || health.includes('v.exactAlarms') || health.includes('exactAlarms'), 'the exact-alarm state is still read')
  assert.ok(health.includes('openExactAlarmSettings'))
  const sys = fs.readFileSync('android-src/eg/rafeeq/app/RafeeqSystemPlugin.java', 'utf8')
  assert.ok(sys.includes('canScheduleExactAlarms') && sys.includes('ACTION_REQUEST_SCHEDULE_EXACT_ALARM'))
  const widget = fs.readFileSync('android-src/eg/rafeeq/app/PrayerWidgetProvider.java', 'utf8')
  assert.ok(widget.includes('canScheduleExactAlarms()') && widget.includes('catch (SecurityException'))
})

test('direct flavour manifest has both permissions after Play apply and restore', () => {
  const { root, main } = fixture()
  const manifest = path.join(main, 'AndroidManifest.xml')
  // Base tree as CI generates it before the direct step: neither restricted permission present.
  fs.writeFileSync(manifest, MANIFEST.replace(/ *<uses-permission android:name="android.permission.(USE_EXACT_ALARM|REQUEST_INSTALL_PACKAGES)" \/>\n/g, ''))
  run(root, 'apply')
  run(root, 'restore')
  const env = { ...process.env, SKIP_ACTIVITY_CHECK: '1' }
  execFileSync('bash', ['scripts/direct-apk-permissions.sh', manifest], { env, stdio: 'pipe' })
  execFileSync('bash', ['scripts/direct-apk-permissions.sh', manifest], { env, stdio: 'pipe' }) // idempotent
  const m = fs.readFileSync(manifest, 'utf8')
  for (const p of ['REQUEST_INSTALL_PACKAGES', 'USE_EXACT_ALARM', 'SCHEDULE_EXACT_ALARM']) assert.equal(m.split('android.permission.' + p + '"').length - 1, 1, p)
  assert.ok(fs.existsSync(path.join(main, 'java/eg/rafeeq/app/ApkInstallerPlugin.java')))
  assert.ok(fs.readFileSync(path.join(main, 'java/eg/rafeeq/app/MainActivity.java'), 'utf8').includes('registerPlugin(ApkInstallerPlugin.class)'))
})
