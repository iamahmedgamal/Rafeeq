import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the radio widget is registered in the APK manifest template and listed in the app', () => {
  const wf = read('.github/workflows/android-apk.yml')
  assert.match(wf, /eg\.rafeeq\.app\.RadioWidgetProvider/)
  assert.match(wf, /eg\.rafeeq\.app\.RADIO_STATE/)
  assert.match(wf, /@xml\/widget_radio_info/)
  const widgets = read('src/utils/widgets.js')
  assert.match(widgets, /\{ id: 'radio',/)
  assert.match(widgets, /\.\.\.radioWidgetData\(\)/)
})

test('the stream the app plays reaches the widget through the bridge', () => {
  const widgets = read('src/utils/widgets.js')
  assert.match(widgets, /WORSHIP_META\.radioStream/)
  for (const k of ['radioTitle', 'radioUrl', 'radioAlts']) assert.ok(widgets.includes(k), 'widget data misses ' + k)
  const bridge = read('android-src/eg/rafeeq/app/WidgetBridgePlugin.java')
  for (const k of ['"radioTitle"', '"radioUrl"', '"radioAlts"']) assert.ok(bridge.includes(k), 'the bridge drops ' + k)
  assert.match(bridge, /RadioWidgetProvider\.class/)
  assert.match(read('android-src/eg/rafeeq/app/RafeeqAudioService.java'), /RadioWidgetProvider\.class/)
})

test('the provider drives the same service the app uses, and both layouts exist', () => {
  const p = read('android-src/eg/rafeeq/app/RadioWidgetProvider.java')
  assert.match(p, /RafeeqAudioService\.ACT_PLAY/)
  assert.match(p, /RafeeqAudioService\.ACT_PAUSE_ONLY/)
  assert.match(p, /RafeeqAudioService\.ACT_RADIO_STATE/)
  assert.match(p, /wg_radio_full/)
  assert.match(p, /wg_radio_compact/)
  assert.match(read('android-src/res/layout/wg_radio_full.xml'), /@\+id\/wr_btn/)
  assert.match(read('android-src/res/layout/wg_radio_compact.xml'), /@\+id\/wr_main/)
  assert.match(read('android-src/res/xml/widget_radio_info.xml'), /wg_radio_full/)
})
