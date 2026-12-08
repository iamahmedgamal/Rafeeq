import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
test('the app settings fields lock and say why until the settings were read', () => {
  assert.match(src, /<fieldset disabled=\{!settingsReady\} className="min-w-0 space-y-3">/)
  assert.match(src, /الإعدادات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية/)
  const open = src.indexOf('<fieldset disabled={!settingsReady}')
  const close = src.indexOf('إعادة قراءة الإعدادات من الخادم</Button>', open)
  const block = src.slice(open, close)
  assert.ok(block.includes("setSub==='community'"), 'the community points inputs sit inside the locked block')
  assert.ok(block.includes("setSub==='app'"))
  assert.ok(block.includes('ptsCfg[k]===undefined'), 'the points rows sit inside the locked block, and a key the settings do not carry is named there instead of shown as 0')
})
