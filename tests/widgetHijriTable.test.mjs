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

test('an unpublished month end is not guessed, in the app or in the widget', async () => {
  // The app stops claiming a day once the next month has no row: days up to 29 of a month whose next row
  // is not published are named, and day 30 is refused rather than guessed. The widget stops at the same place.
  const { egyptHijri } = await import('../src/utils/hijriEgypt.js')
  const only = [{ hy: 1448, hm: 7, start: '2026-12-10', sourceKind: 'manual', source: '', confirmedBy: 'admin@rafeeq.app', confirmedAt: '2026-12-10T21:00:00Z' }]
  assert.equal(egyptHijri('2026-12-12', only).resolved, true, 'day 3 is settled')
  assert.equal(egyptHijri('2027-01-07', only).resolved, true, 'day 29 is the last day the app will name with no next row')
  // كان بيرجع null (اليوم مش بيتقال خالص). بقى بيرجع تاريخ معلّم تقدير: التاريخ ما يختفيش من الشاشة،
  // لكنه مش بيتعامل كبيان — resolved:false يعني مفيش مناسبة بتتقال عليه.
  const after = egyptHijri('2027-01-08', only)
  assert.ok(after, 'day 30 with no next row still returns a date')
  assert.equal(after.estimated, true, 'and the date says it is an estimate')
  assert.equal(after.resolved, false, 'and it is not claimed as an announcement')

  const widget = readFileSync(new URL('../android-src/eg/rafeeq/app/PrayerWidgetProvider.java', import.meta.url), 'utf8')
  assert.match(widget, /int lastKnownDay = length > 0 \? length - 1 : 28;/, 'the widget uses the same last-known-day rule')
  assert.match(widget, /dayOfMonth <= 29/, 'and names day 29 but no further')
  assert.match(widget, /if \(offset < 0 \|\| offset > lastKnownDay\) return "";/, 'and falls back instead of inventing the day')
})
