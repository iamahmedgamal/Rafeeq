// The widget used to compute its own Umm al-Qura date, which differs from Egypt's announced month by a day in
// some months, so the widget and the app could disagree on the same day. The chain is: the app's month table ->
// the widget snapshot -> the bridge -> the prefs the widget reads. This pins every link and the Java read.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the widget snapshot carries the same month table the app dates from', async () => {
  const store = new Map([['rfq_hijri_egypt', JSON.stringify([
    { hy: 1448, hm: 7, start: '2026-12-10', sourceKind: 'manual', source: '', confirmedBy: 'admin@rafeeq.app', confirmedAt: '2026-12-10T21:00:00Z' }
  ])]])
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  }
  try {
    const { widgetHijriRows } = await import('../src/utils/hijriEgypt.js')
    const rows = widgetHijriRows()
    const saved = rows.find(row => Number(row.hy) === 1448 && Number(row.hm) === 7)
    assert.ok(saved, 'the hand-set month is in the table the widget receives')
    assert.equal(saved.start, '2026-12-10')
    for (const row of rows) assert.deepEqual(Object.keys(row).sort(), ['hm', 'hy', 'start'], 'only what the widget reads travels')
  } finally {
    delete globalThis.localStorage
  }
})

test('the bridge passes the table through and the widget reads it first', () => {
  const bridge = readFileSync(new URL('../android-src/eg/rafeeq/app/WidgetBridgePlugin.java', import.meta.url), 'utf8')
  assert.match(bridge, /"hijriMonths"/, 'the key is in the list the bridge copies into the prefs')

  const widget = readFileSync(new URL('../android-src/eg/rafeeq/app/PrayerWidgetProvider.java', import.meta.url), 'utf8')
  assert.match(widget, /getString\("hijriMonths", null\)/, 'the widget reads the synced table')
  assert.match(widget, /hijriLabel\(context, cal\)/, 'and is called with the context it needs to read the prefs')
  const table = widget.indexOf('hijriFromTable(context, cal)')
  const icu = widget.indexOf('setCalculationType')
  assert.ok(table > 0, 'the stored table is consulted')
  assert.ok(icu > table, 'Umm al-Qura is only the fallback, after the stored table')
})
