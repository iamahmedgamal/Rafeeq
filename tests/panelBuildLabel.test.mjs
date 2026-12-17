// The line above the build field read "الإصدار الحالي في التطبيق" while printing the web build of the dashboard
// itself, which made a correct number look like a broken one. The label now names what the number actually is.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the build line names the panel build, not the app build', () => {
  assert.ok(!admin.includes('الإصدار الحالي في التطبيق'), 'the build line still claims to be the app version')
  assert.ok(admin.includes("{at('بناء اللوحة اللي بتقرا منها:')} v{APP_VERSION} (Build {APP_BUILD})"), 'the build line does not name the panel build')
})
