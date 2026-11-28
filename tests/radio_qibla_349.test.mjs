import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('Qibla card is not shipped (no live compass proven on a device)', () => {
  assert.ok(!fs.existsSync(new URL('../src/components/QiblaCard.jsx', import.meta.url)))
  assert.ok(!read('src/components/Worship.jsx').includes('QiblaCard'))
})

test('radio: native start resets the shared state and the page ignores a stale failed read', () => {
  const plugin = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')
  assert.match(plugin, /radioStatus = "loading"/)
  assert.match(plugin, /state\.put\("detail"/)
  const w = read('src/components/Worship.jsx')
  assert.match(w, /sawActive/)
  assert.match(w, /radioDetailRef/)
  const svc = read('android-src/eg/rafeeq/app/RafeeqAudioService.java')
  for (const k of ['prepare_timeout', 'mp_error:', 'resolve:', '"stall"']) assert.ok(svc.includes(k), k)
})
