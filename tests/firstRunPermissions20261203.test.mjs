import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const app = read('../src/App.jsx')
const first = read('../src/components/FirstRunPermissions.jsx')
const worship = read('../src/components/Worship.jsx')
const loc = read('../src/utils/location.js')

test('first-open permissions screen shows once, is skippable, and sets the once-forever flag', () => {
  assert.ok(app.includes("localStorage.getItem('rfq_perms_done')!=='1'"))
  assert.ok(app.includes("localStorage.setItem('rfq_perms_done','1')"))
  assert.ok(app.includes('<FirstRunPermissions onClose={closePermsIntro}/>'))
  assert.ok(app.includes('if(m.permsIntro){closePermsIntro();return true}'))
  assert.ok(first.includes('تخطي'))
})

test('battery exemption is a settings deep link only, never the direct system dialog (Play policy)', () => {
  assert.ok(first.includes('openAppSettings'))
  for (const f of ['../src/components/FirstRunPermissions.jsx', '../src/App.jsx']) {
    assert.ok(!read(f).includes('REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'), f)
  }
})

test('deny-state cards on the prayers screen re-request or deep-link to app settings', () => {
  assert.ok(worship.includes('data-testid="prayer-gps-denied"'))
  assert.ok(worship.includes('data-testid="prayer-notif-denied"'))
  assert.ok(worship.includes("locPerm === 'denied') { await openAppSettings(); return }"))
  assert.ok(worship.includes("notifPerm === 'denied') { await openNotificationSettings(); return }"))
  // the silent not-asked-yet fallback with «استخدم موقعي الحالي» stays for everyone else
  assert.ok(worship.includes("locPerm!=='denied'"))
})

test('getLocationPermissionState only reads state and never prompts', () => {
  const fn = loc.slice(loc.indexOf('export async function getLocationPermissionState'))
  const body = fn.slice(0, fn.indexOf('\n}\n'))
  assert.ok(!body.includes('requestPermissions') && !body.includes('getCurrentPosition'))
})
